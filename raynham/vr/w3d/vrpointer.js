/* VR laser pointing that stops where you aim (Nov 26; v2 Dec 1: the beam no longer passes through walls, boards or terrain).
   1. Lasers ignore anything invisible (hidden menu tabs, hidden wrist panel): three.js raycasts hit invisible meshes.
   2. 'jf-pointer' on BOTH controllers: every frame the ray is cast against the nearest solid scene geometry (merged room shells, boards,
      floors, furniture, terrain by height-march). Skipped: sky domes, sprites/particles/glow/transparent helper volumes, instanced
      foliage, huge terrain tiles, the controllers and the camera. The visible beam is drawn by us and clipped to the nearest hit, a
      crisp glowing dot sits on the hit point (nudged 1.8 cm toward you along the surface so it never z-fights), brighter and green over
      a button. Over open sky the beam is a short fading beam and the dot is hidden.
   3. Buttons are never blocked by the wall/board they sit on: button meshes are not solids, and a button hit is only dropped when a solid
      surface is more than 35 cm in front of it (a real wall between you and it). v3 (Dec 2): ray and beam both use the raycaster's aim
      ray (Quest Touch Plus aims ~37 deg below the grip; v2 drew the beam along the grip so you aimed with the wrong line), scene scan
      is time-sliced (1.2 ms/frame) instead of a full walk every second.
   4. The button under the dot lights up (brighter + slightly bigger). Trigger clicks it through A-Frame's cursor.
      Panels marked data-blocker stop the ray but do nothing when clicked. Debug: FP_LASER.state(hand).
   v4 (Dec 2 2026, the owner: "the laser pointers are screwed up again"): what made the beam pass through things after a while or after a jump:
   - the triangle-index budget (900k) was never given back, so after walking/teleporting around for a while new boards, rooms and
     buildings got no index and (over 3,000 triangles) were skipped: the beam went straight through them. Indexes of meshes that are no
     longer near you (or disposed) are now freed, the budget is 1.5M, and a mesh still waiting for its index is hit-tested directly
     (up to 12k triangles) and moved to the front of the queue as soon as you point at it.
   - after a teleport or ?spot= jump the solid list still described the place you left for 2-4 s: a jump now rescans at once.
   - the quick sphere test used where a mesh was at scan time: doors, lifts, boats and moved boards are now tested where they are now.
   - mirrored meshes (negative scale, used for left/right wings) had their front faces treated as back faces and were missed.
   - meshes over 60k triangles (palace hill, big merged halls) were never solid; the limit is 200k.
   - the index traversal stack was 96 entries; deep indexes overflowed it and skipped whole branches. It is 2048 now.
   - inside rooms built far off the map the ground test still ran and stopped the beam on invisible terrain; it now runs only over the drawn terrain.
   - the beam eased back out over ~5 frames when you swept to a farther surface, so it ended short of the dot; it now always ends on the dot. */
(function () {
  'use strict';
  const T = THREE, FAR = 60, SKY_LEN = 8, SLACK = 0.35, MAX_TRIS = 200000, NEAR_R = 140, BVH_BUDGET = 1500000, DIRECT_TRIS = 12000;
  const RC = AFRAME.components.raycaster && AFRAME.components.raycaster.Component;
  const shown = o => { for (; o; o = o.parent) if (o.visible === false) return false; return true; };
  if (RC && !RC.prototype._jfVis) { RC.prototype._jfVis = true; const orig = RC.prototype.checkIntersections;
    RC.prototype.checkIntersections = function () {
      const r = this.raycaster, comp = this;
      if (r && !r._jfVis) { r._jfVis = true; const io = r.intersectObjects.bind(r);
        r.intersectObjects = function (objs, rec, out) { out = io(objs, rec, out); const ds = comp._jfDs; let j = 0;
          for (let i = 0; i < out.length; i++) if (shown(out[i].object) && !(ds !== undefined && out[i].distance > ds + SLACK)) out[j++] = out[i]; out.length = j; return out; }; }
      return orig.call(this);
    }; }

  /* ---- solid scene geometry for the lasers (rebuilt about once a second while in VR) ---- */
  const RX = /(^|[^a-z])(sky|clouds?|stars?|particles?|halo|glow|rain|snow|smoke|steam|flame|fog|aurora|lensflare|godray)/i;
  let solids = []; const ex = new Set(), queue = []; let builtAt = -1e9, sceneRef = null, building = null, builtTris = 0, scan = null;
  const _s = new T.Sphere();
  /* v6 (Dec 4 2026, the owner: "my pointers are messed up again"): the Washington DC room (and any city/room ground) is one huge mesh (radius over 2.5 km), which the
     laser skipped as 'huge terrain tile' - so pointing at the DC ground, water or the platform floor made the beam fly through it and stop on the invisible
     Earth-globe imagery tile 40 m below (m.raycast is a no-op on those tiles; the dot ended up under the ground). Now: (1) the globe tiles / globe shell are never solids
     (NOHIT: they are not hittable by design), (2) big meshes may be solid when they are named ground/terrain/water for a room or city (dc-terrain, dc-water, fr-ground,
     dubai-ground, ...) or carry userData.jfSolid; the world's own 'terrain' is still done by height-march. */
  const NOHIT = /^globe-/, BIGOK = /^[a-z0-9]+-(terrain|ground|water)$/i;
  const bigSolid = o => !!(o.userData && o.userData.jfSolid) || (BIGOK.test(o.name || '') && o.name !== 'terrain');
  // the solid list is re-scanned every 2 s, at most ~1.2 ms of scene walking per frame (never a frame drop on the headset)
  function scanStart(sc, cp) {
    ex.clear(); sc.querySelectorAll('[laser-controls],[hand-controls],[tracked-controls],[oculus-touch-controls],[meta-touch-controls],[hand-tracking-controls],[camera]').forEach(e => e.object3D && ex.add(e.object3D));
    scan = {stack: [sc.object3D], list: [], q: [], cp: cp.clone()}; }
  function scanStep(ms) {
    const t0 = performance.now(), S = scan; let n = 0;
    while (S.stack.length) { const o = S.stack.pop();
      if (o.visible === false || ex.has(o) || (o.userData && (o.userData.noRay || o.userData.jfLaser))) continue;
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && !(o.el && btnOf(o.el))) {
        const g = o.geometry, m = Array.isArray(o.material) ? o.material[0] : o.material, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
        let ok = !!m && m.visible !== false && tris <= MAX_TRIS && m.depthWrite !== false && m.colorWrite !== false && m.blending !== T.AdditiveBlending
          && !(m.transparent && m.opacity < 0.35) && !RX.test(o.name || '') && !RX.test(m.name || '') && !NOHIT.test(o.name || '');
        if (ok) { if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
          if ((_s.radius > 2500 && !bigSolid(o)) || (m.side === T.BackSide && _s.radius > 300) || _s.center.distanceTo(S.cp) > NEAR_R + _s.radius) ok = false; }
        if (ok) { const q = {m: o, cx: _s.center.x, cy: _s.center.y, cz: _s.center.z, r: _s.radius + 2, side: m.side === T.DoubleSide ? 2 : m.side === T.BackSide ? 1 : 0, tris, g, d: _s.center.distanceTo(S.cp), bs: g.boundingSphere};
          S.list.push(q); if (!g.userData.jfBvh && !g.userData.jfBvhBuilding && tris > 400) S.q.push(q); }
      }
      for (let i = 0, ch = o.children; i < ch.length; i++) S.stack.push(ch[i]);
      if ((++n & 63) === 0 && performance.now() - t0 > ms) return false; }
    solids = S.list; queue.length = 0; S.q.sort((a, b2) => a.d - b2.d); for (const q of S.q) queue.push(q); scan = null; reclaim(); return true; }
  /* free the indexes of geometry that is no longer in the solid list (far away / removed) so the budget never runs out */
  const bvhG = new Set();
  function freeBvh(g) { const B = g.userData.jfBvh; if (B) { builtTris -= B.tris || 0; delete g.userData.jfBvh; } bvhG.delete(g); }
  function reclaim() { if (builtTris < BVH_BUDGET * 0.6) return; const live = new Set(); for (const q of solids) live.add(q.g); for (const g of Array.from(bvhG)) if (!live.has(g)) freeBvh(g); }
  function rebuild(sc, cp) { scanStart(sc, cp); scanStep(1e9); }

  // spend about 2.5 ms per frame building the next BVH (never a hitch)
  let pumpT = -1, scanTick = -1, lastScanP = null, jumpScan = false;
  function pump(time, budget) { if (time === pumpT) return; pumpT = time; if (!building) { while (queue.length) { const q = queue.shift(); if (q.g.userData.jfBvh || q.g.userData.jfBvhBuilding) continue; if (builtTris + q.tris > BVH_BUDGET) { reclaimAll(); if (builtTris + q.tris > BVH_BUDGET) continue; } q.g.userData.jfBvhBuilding = true; builtTris += q.tris; try { building = new Job(q.g); } catch (e) { q.g.userData.jfBvhBuilding = false; building = null; } break; } }
    if (building) { try { if (building.step(budget || 1.5)) building = null; } catch (e) { building.g.userData.jfBvhBuilding = false; building = null; } } }

  function reclaimAll() { const live = new Set(); for (const q of solids) live.add(q.g); for (const g of Array.from(bvhG)) if (!live.has(g)) freeBvh(g); }
  /* ---- tiny triangle BVH per static geometry, built a few ms at a time (three's own Mesh.raycast walks every triangle: ~0.15 ms per 1k tris) ---- */
  const LEAF = 6;
  function Job(g) {
    const pos = g.attributes.position, idx = g.index, n = pos.count, tc = idx ? idx.count / 3 | 0 : n / 3 | 0;
    this.g = g; this.tc = tc; this.pa = new Float32Array(n * 3); this.ia = new Uint32Array(tc * 3);
    for (let i = 0; i < n; i++) { this.pa[i * 3] = pos.getX(i); this.pa[i * 3 + 1] = pos.getY(i); this.pa[i * 3 + 2] = pos.getZ(i); }
    for (let i = 0; i < tc * 3; i++) this.ia[i] = idx ? idx.getX(i) : i;
    this.cen = new Float32Array(tc * 3); this.order = new Uint32Array(tc);
    for (let t = 0; t < tc; t++) { this.order[t] = t; for (let a = 0; a < 3; a++) this.cen[t * 3 + a] = (this.pa[this.ia[t * 3] * 3 + a] + this.pa[this.ia[t * 3 + 1] * 3 + a] + this.pa[this.ia[t * 3 + 2] * 3 + a]) / 3; }
    this.nodes = []; this.stack = [[0, tc, -1, 0]]; this.done = false;
  }
  Job.prototype.bounds = function (s, e, out) { const pa = this.pa, ia = this.ia, o = this.order; let x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30;
    for (let k = s; k < e; k++) { const t = o[k]; for (let v = 0; v < 3; v++) { const i = ia[t * 3 + v] * 3, x = pa[i], y = pa[i + 1], z = pa[i + 2]; if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; } }
    out[0] = x0; out[1] = y0; out[2] = z0; out[3] = x1; out[4] = y1; out[5] = z1; };
  Job.prototype.step = function (ms) {
    const t0 = performance.now(), cen = this.cen, o = this.order, bb = [0, 0, 0, 0, 0, 0];
    while (this.stack.length && performance.now() - t0 < ms) {
      const [s, e, parent, side] = this.stack.pop(); this.bounds(s, e, bb); const id = this.nodes.length;
      const node = {b: bb.slice(), s, c: e - s, l: -1, r: -1}; this.nodes.push(node); if (parent >= 0) { if (side === 0) this.nodes[parent].l = id; else this.nodes[parent].r = id; }
      if (e - s <= LEAF) continue;
      let cx0 = 1e30, cy0 = 1e30, cz0 = 1e30, cx1 = -1e30, cy1 = -1e30, cz1 = -1e30;
      for (let k = s; k < e; k++) { const t = o[k] * 3, x = cen[t], y = cen[t + 1], z = cen[t + 2]; if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; if (z < cz0) cz0 = z; if (z > cz1) cz1 = z; }
      const ex = cx1 - cx0, ey = cy1 - cy0, ez = cz1 - cz0, ax = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2, mid = ([cx0 + ex / 2, cy0 + ey / 2, cz0 + ez / 2])[ax];
      let i = s, j = e - 1; while (i <= j) { if (cen[o[i] * 3 + ax] < mid) i++; else { const tmp = o[i]; o[i] = o[j]; o[j] = tmp; j--; } }
      let m = i; if (m === s || m === e) m = (s + e) >> 1;
      node.c = 0; this.stack.push([m, e, id, 1], [s, m, id, 0]);
    }
    if (!this.stack.length) { this.finish(); return true; } return false; };
  Job.prototype.finish = function () {
    const N = this.nodes.length, bb = new Float32Array(N * 6), ch = new Int32Array(N * 4);
    for (let i = 0; i < N; i++) { const n = this.nodes[i]; bb.set(n.b, i * 6); ch[i * 4] = n.l; ch[i * 4 + 1] = n.r; ch[i * 4 + 2] = n.s; ch[i * 4 + 3] = n.c; }
    const g = this.g; g.userData.jfBvh = {bb, ch, pa: this.pa, ia: this.ia, order: this.order, tris: this.tc}; g.userData.jfBvhBuilding = false; bvhG.add(g);
    if (!g.userData.jfBvhDisp) { g.userData.jfBvhDisp = 1; g.addEventListener('dispose', () => freeBvh(g)); } this.nodes = this.cen = null; this.done = true; };
  const _st = new Int32Array(2048);
  // ray (local) vs BVH: returns t of nearest hit (0 if none) and fills hitTri; side: 0 front, 1 back, 2 double
  function bvhCast(B, ox, oy, oz, dx, dy, dz, tmax, side, out) {
    const bb = B.bb, ch = B.ch, pa = B.pa, ia = B.ia, order = B.order, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, best = tmax, hit = -1; _st[sp++] = 0;
    while (sp) { const n = _st[--sp], b = n * 6; if (sp > 2040) break;
      let t0 = ((ix >= 0 ? bb[b] : bb[b + 3]) - ox) * ix, t1 = ((ix >= 0 ? bb[b + 3] : bb[b]) - ox) * ix;
      const ty0 = ((iy >= 0 ? bb[b + 1] : bb[b + 4]) - oy) * iy, ty1 = ((iy >= 0 ? bb[b + 4] : bb[b + 1]) - oy) * iy; if (ty0 > t0) t0 = ty0; if (ty1 < t1) t1 = ty1;
      const tz0 = ((iz >= 0 ? bb[b + 2] : bb[b + 5]) - oz) * iz, tz1 = ((iz >= 0 ? bb[b + 5] : bb[b + 2]) - oz) * iz; if (tz0 > t0) t0 = tz0; if (tz1 < t1) t1 = tz1;
      if (t0 > t1 || t1 < 0 || t0 > best) continue;
      const c = ch[n * 4 + 3];
      if (c === 0) { _st[sp++] = ch[n * 4 + 1]; _st[sp++] = ch[n * 4]; continue; }
      for (let k = ch[n * 4 + 2], e = k + c; k < e; k++) { const t = order[k] * 3, a = ia[t] * 3, bI = ia[t + 1] * 3, cI = ia[t + 2] * 3;
        const e1x = pa[bI] - pa[a], e1y = pa[bI + 1] - pa[a + 1], e1z = pa[bI + 2] - pa[a + 2], e2x = pa[cI] - pa[a], e2y = pa[cI + 1] - pa[a + 1], e2z = pa[cI + 2] - pa[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue;
        if (side === 0 && det < 0 || side === 1 && det > 0) continue;     // a face hit from its front (normal toward the ray) has det > 0
        const inv = 1 / det, tx = ox - pa[a], ty = oy - pa[a + 1], tz = oz - pa[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv; if (tt > 1e-4 && tt < best) { best = tt; hit = k; out.nx = e1y * e2z - e1z * e2y; out.ny = e1z * e2x - e1x * e2z; out.nz = e1x * e2y - e1y * e2x; } }
    }
    return hit >= 0 ? best : 0; }

  const WHITE = new T.Color(1, 1, 1);
  const _fz = new T.Vector3(0, 0, -1), _bd = new T.Vector3(), _inv = new T.Matrix4(), _lo = new T.Vector3(), _ld = new T.Vector3(), _nl = new T.Vector3(), _o = new T.Vector3(), _d = new T.Vector3(), _p = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3(), _rc = new T.Raycaster(), _cp = new T.Vector3(), _hit = [];
  _rc.near = 0; _rc.far = FAR;
  function haloTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, 'rgba(255,240,190,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  let HALO = null;
  let _tm = null; const _tb = new T.Box3();
  function terrainMesh() { const W = window.W3D; if (_tm && _tm.parent) return _tm; _tm = null; if (W && W.root) for (const c of W.root.children) if (c.name === 'terrain' && c.isMesh) { _tm = c; break; } return _tm; }
  function inTerrain(tm, o, dir) { const g = tm.geometry; if (!g.boundingBox) g.computeBoundingBox(); _tb.copy(g.boundingBox).applyMatrix4(tm.matrixWorld);
    const x1 = o.x + dir.x * FAR, z1 = o.z + dir.z * FAR; return !((o.x < _tb.min.x && x1 < _tb.min.x) || (o.x > _tb.max.x && x1 > _tb.max.x) || (o.z < _tb.min.z && z1 < _tb.min.z) || (o.z > _tb.max.z && z1 > _tb.max.z)); }
  function btnOf(el) { for (let e = el; e && e.tagName !== 'A-SCENE'; e = e.parentNode) if (e.classList && e.classList.contains('btn')) return e; return null; }
  function meshOf(el) { const m = el.getObject3D && el.getObject3D('mesh'); return m && m.material && m.material.color ? m : null; }

  AFRAME.registerComponent('jf-pointer', {
    init: function () {
      HALO = HALO || haloTex();
      const mk = (geo, mat) => { const m = new T.Mesh(geo, mat); m.renderOrder = 9999; m.frustumCulled = false; m.userData.jfLaser = 1; return m; };
      const dot = this.dot = mk(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false}));
      this.halo = mk(new T.PlaneGeometry(5, 5), new T.MeshBasicMaterial({map: HALO, color: 0xffe6a0, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, fog: false, toneMapped: false}));
      this.halo.renderOrder = 9998; this.ring = mk(new T.RingGeometry(1.3, 1.9, 24), new T.MeshBasicMaterial({color: 0x111111, depthTest: false, depthWrite: false, transparent: true, opacity: 0.75, side: T.DoubleSide, fog: false, toneMapped: false}));
      this.ring.renderOrder = 9997; dot.add(this.halo); dot.add(this.ring); dot.visible = false;
      this.beam = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, -1)]), new T.LineBasicMaterial({color: 0x9fd8ff, transparent: true, opacity: 0.95, depthWrite: false, fog: false, toneMapped: false}));
      this.beam.frustumCulled = false; this.beam.userData.jfLaser = 1; this.beam.visible = false; this.beam.renderOrder = 9990;
      this.el.object3D.add(this.beam); this.el.sceneEl.object3D.add(dot);
      this.hand = (this.el.getAttribute('laser-controls') || {}).hand; this.hot = null; this.len = SKY_LEN; this.frame = 0; this.st = {kind: 'none', dist: null, name: ''}; this.last = null;
      (window.FP_LASER = window.FP_LASER || {hands: {}}).hands[(this.el.getAttribute('laser-controls') || {}).hand || 'x'] = this;
      window.FP_LASER.state = h => { const c = window.FP_LASER.hands[h]; return c ? Object.assign({}, c.st) : null; };
      window.FP_LASER.list = () => solids; window.FP_LASER.warm = sc2 => { rebuild(sc2, new T.Vector3(sc2.camera.getWorldPosition(new T.Vector3()))); let n = 0; while ((queue.length || building) && n++ < 5000) pump(-n, 50); }; window.FP_LASER.solids = () => ({n: solids.length, bvh: solids.filter(q => q.g.userData.jfBvh).length, queued: queue.length, building: !!building});
    },
    remove: function () { this.unhover(); this.el.sceneEl.object3D.remove(this.dot); this.el.object3D.remove(this.beam); const rc = this.el.components.raycaster; if (rc) rc._jfDs = undefined; },
    hover: function (b) {
      if (b === this.hot) return; this.unhover(); if (!b || b.dataset.blocker) return; this.hot = b;
      const m = meshOf(b); if (m) { b._jfCol = m.material.color.clone(); m.material.color.lerp(WHITE, 0.45); b._jfSet = m.material.color.clone(); }
      b._jfScale = b.object3D.scale.clone(); b.object3D.scale.multiplyScalar(1.08); },
    unhover: function () { const b = this.hot; if (!b) return; this.hot = null;
      const m = meshOf(b); if (m && b._jfCol && b._jfSet && m.material.color.equals(b._jfSet)) m.material.color.copy(b._jfCol);   // someone recoloured it meanwhile: keep theirs
      if (b._jfScale) b.object3D.scale.copy(b._jfScale); b._jfCol = b._jfSet = b._jfScale = null; },
    // nearest solid hit along the controller ray: {dist, point, normal, name} or null
    cast: function (sc, o, dir) {
      let bd = FAR, bs = null, bn = null; const out = this._out || (this._out = {nx: 0, ny: 1, nz: 0}), R = _rc; R.set(o, dir); R.far = FAR;
      for (let i = 0; i < solids.length; i++) { const q = solids[i];
        if (q.m.visible === false || !q.m.parent) continue;
        // ray vs padded world sphere first (where the mesh is NOW: doors, lifts and boats move)
        const mw = q.m.matrixWorld;
        if (q.bs && q.bs === q.g.boundingSphere) { _s.copy(q.bs).applyMatrix4(mw); q.cx = _s.center.x; q.cy = _s.center.y; q.cz = _s.center.z; q.r = _s.radius + 2; }
        const lx = q.cx - o.x, ly = q.cy - o.y, lz = q.cz - o.z, tc = lx * dir.x + ly * dir.y + lz * dir.z; if (tc < -q.r) continue; const d2 = lx * lx + ly * ly + lz * lz - tc * tc; if (d2 > q.r * q.r) continue;
        if (tc - q.r > bd) continue;   // wholly behind a nearer hit
        const B = q.g.userData.jfBvh;
        if (B) { _inv.copy(mw).invert(); _lo.copy(o).applyMatrix4(_inv); _ld.copy(o).addScaledVector(dir, 1).applyMatrix4(_inv).sub(_lo);
          const side = q.side === 2 ? 2 : (mw.determinant() < 0 ? 1 - q.side : q.side);   // mirrored mesh: its winding is flipped
          const t = bvhCast(B, _lo.x, _lo.y, _lo.z, _ld.x, _ld.y, _ld.z, bd, side, out); if (t > 0.03 && t < bd) { bd = t; bs = q; bn = _nl.set(out.nx, out.ny, out.nz).clone(); } }
        else {
          if (q.tris > 400 && !q.g.userData.jfBvhBuilding) { const k = queue.indexOf(q); if (k > 0) { queue.splice(k, 1); queue.unshift(q); } else if (k < 0) queue.unshift(q); }   // pointed at: index it next
          if (q.tris <= DIRECT_TRIS) { _hit.length = 0; q.m.raycast(R, _hit); for (let k = 0; k < _hit.length; k++) if (_hit[k].distance < bd && _hit[k].distance > 0.03) { bd = _hit[k].distance; bs = q; bn = _hit[k].face ? _hit[k].face.normal.clone() : null; } } }
      }
      let res = null;
      if (bs) { res = {dist: bd, point: new T.Vector3(o.x + dir.x * bd, o.y + dir.y * bd, o.z + dir.z * bd), name: bs.m.name || '', normal: new T.Vector3(0, 1, 0)};
        if (bn) { _nm.getNormalMatrix(bs.m.matrixWorld); res.normal.copy(bn).applyMatrix3(_nm).normalize(); } }
      const th = window.W3D && window.W3D.terrainH;   // ground by height-march (the big terrain tiles are not in the solid list)
      const tm = terrainMesh();   // v4: only where the terrain is actually drawn (rooms far off the map and hidden worlds have none: the beam stopped on invisible ground)
      if (th && tm && shown(tm) && tm.layers.mask !== (1 << 31) && inTerrain(tm, o, dir)) { const lim = Math.min(bd, FAR); let t0 = 0.3, prev = false;
        for (let t = 0.3; t <= lim; t += (t < 12 ? 0.5 : 1.5)) { const x = o.x + dir.x * t, y = o.y + dir.y * t, z = o.z + dir.z * t, below = y < th(x, z);
          if (below) { let a = prev ? t0 : Math.max(0.03, t - 1.5), b = t; for (let k = 0; k < 7; k++) { const mid = (a + b) / 2; if (o.y + dir.y * mid < th(o.x + dir.x * mid, o.z + dir.z * mid)) b = mid; else a = mid; }
              if (b < bd) { bd = b; res = {dist: b, point: new T.Vector3(o.x + dir.x * b, o.y + dir.y * b, o.z + dir.z * b), name: 'terrain', normal: new T.Vector3(0, 1, 0)}; } break; }
          prev = true; t0 = t; } }
      return res;
    },
    tick: function (time, dt) {
      const sc = this.el.sceneEl, rc = this.el.components.raycaster, e3 = this.el.object3D, force = window.JF_LASER_FORCE;
      const on = (force || (sc.is('vr-mode') && rc && rc.data && rc.data.showLine)) && e3.visible && rc && rc.data;
      const line = this.el.getObject3D('line');
      if (!on) { if (line && this._hid) { line.visible = true; this._hid = false; } this.beam.visible = false; this.dot.visible = false; this.unhover(); if (rc) rc._jfDs = undefined; this.st.kind = 'none'; return; }
      if (line) { line.visible = false; this._hid = true; }   // our clipped beam replaces A-Frame's (which only clips to buttons)
      const cam = sc.camera; if (cam) cam.getWorldPosition(_cp);
      const jumped = cam && lastScanP && lastScanP.distanceToSquared(_cp) > 25 * 25;   // teleport / ?spot= / room door: the old list is for the place you left
      if (jumped && scan) scan = null;
      if (!scan && (jumped || time - builtAt > 2000 || sceneRef !== sc)) { builtAt = time; sceneRef = sc; scanStart(sc, cam ? _cp : _o.set(0, 0, 0)); (lastScanP || (lastScanP = new T.Vector3())).copy(cam ? _cp : _o); if (jumped) jumpScan = true; }
      if (scan && scanTick !== time) { scanTick = time; if (scanStep(jumpScan || !solids.length ? 3 : 1.2)) jumpScan = false; }
      if (!this.t0) this.t0 = time; pump(time, 1.5); e3.updateWorldMatrix(true, false);
      rc.updateOriginDirection(); _o.copy(rc.raycaster.ray.origin); _d.copy(rc.raycaster.ray.direction).normalize();   // the exact ray A-Frame clicks with (Touch Plus aim ray is tilted ~37 deg down from the grip)
      // cast whenever the pose changed (so the beam never pokes through for even one frame); a still pose is re-checked every 16 frames for moving scenery
      this.frame++; const moved = !this.last || this.last.o.distanceToSquared(_o) > 1e-8 || this.last.d.distanceToSquared(_d) > 1e-9;
      if (!this.last) this.last = {o: new T.Vector3(), d: new T.Vector3(), res: null};
      if (moved || ((this.frame + (this.hand === 'left' ? 8 : 0)) & 15) === 0) { const t0 = performance.now(); this.last.res = this.cast(sc, _o, _d); this.st.castMs = +(performance.now() - t0).toFixed(2); this.last.o.copy(_o); this.last.d.copy(_d); }
      const sres = this.last && this.last.res; rc._jfDs = sres ? sres.dist : undefined;
      // first interactive hit (already filtered to be no farther than the solid)
      const bh = rc.intersections && rc.intersections[0]; let kind = 'none', dist = 0, pt = null, nrm = null, name = '', btn = null;
      if (sres) { kind = 'solid'; dist = sres.dist; pt = sres.point; nrm = sres.normal; name = sres.name; }
      if (bh && bh.object && bh.object.el && (!sres || bh.distance <= sres.dist + SLACK)) { const b = btnOf(bh.object.el); if (b || !sres) { kind = b ? 'btn' : 'solid'; btn = b; dist = bh.distance; pt = bh.point; name = (bh.object.el.id || bh.object.name || ''); if (bh.face) { _nm.getNormalMatrix(bh.object.matrixWorld); nrm = bh.face.normal.clone().applyMatrix3(_nm).normalize(); } } }
      const L = kind === 'none' ? SKY_LEN : dist;
      if (kind !== 'none' || L < this.len) this.len = L; else this.len += (L - this.len) * Math.min(1, dt * 0.02 + 0.2);   // v4: always ends exactly on the dot; only the open-sky beam eases out
      this.beam.position.copy(rc.data.origin); _bd.copy(rc.data.direction).normalize(); this.beam.quaternion.setFromUnitVectors(_fz, _bd);   // beam follows the aim ray (was the grip's -Z: ~37 deg off on Quest Touch Plus)
      this.beam.visible = true; this.beam.scale.z = Math.max(0.02, this.len);
      const hotCol = kind === 'btn' && btn && !btn.dataset.blocker;
      this.beam.material.color.setHex(hotCol ? 0x7dffb0 : 0x9fd8ff); this.beam.material.opacity = kind === 'none' ? 0.45 : 0.95;
      this.st.kind = kind; this.st.dist = kind === 'none' ? null : dist; this.st.name = name;
      if (kind === 'none') { this.dot.visible = false; this.unhover(); return; }
      if (!nrm) nrm = _n.copy(_d).negate();
      _n.copy(nrm); if (_n.dot(_d) > 0) _n.negate();                     // face the controller
      _p.copy(pt).addScaledVector(_n, 0.018);                            // lift off the surface: no z-fight
      const d = cam ? _cp.distanceTo(pt) : dist, s = Math.max(0.0035, d * 0.0055);
      this.dot.position.copy(_p); this.dot.scale.setScalar(s); this.dot.visible = true; if (cam) this.dot.lookAt(_cp);
      this.dot.material.color.setHex(hotCol ? 0xb8ffd0 : 0xffffff); this.halo.material.color.setHex(hotCol ? 0x39ff88 : 0xffe6a0); this.halo.scale.setScalar(hotCol ? 1.35 : 1);
      this.hover(btn);
    }
  });
  function attach() { document.querySelectorAll('[laser-controls]').forEach(r => { if (!r.hasAttribute('jf-pointer')) r.setAttribute('jf-pointer', ''); }); }
  const sc = document.querySelector('a-scene'); if (sc && sc.hasLoaded) attach(); else if (sc) sc.addEventListener('loaded', attach); else document.addEventListener('DOMContentLoaded', attach);
})();
