/* Easy moving + guide button (Nov 30 2026: "a way to move faster by clicking on an object in the distance and then get transported there
   automatically", "especially for guests who dont know how to navigate", "should be a button to call the guide or make the guide leave").
   1. Point-and-go. Desktop/phone: click (or tap) anything in the world - ground, a building, a tree - and you glide there in about a second, landing on the
      ground just in front of it at normal eye height. A gold ring shows where you will land while you point. Quest: point the right controller and pull
      the trigger (replaces the old hold-trigger teleport). Buttons, menus, panels, doors and people keep their own clicks; dragging still looks around.
      Closed zones (FP_PRIVATE keep-outs) are never a target.
   2. First-visit hint (once per device, localStorage).
   3. FP_GUIDE: call the guide to you (she then follows) / send her back to her post. On-screen "Guide" button + the menu entries (menutabs.js). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, JFVR = window.JFVR = window.JFVR || {};
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const scene = () => document.querySelector('a-scene');
  const inXR = () => { const sc = scene(); return !!(sc && (sc.is('vr-mode') || (sc.renderer && sc.renderer.xr && sc.renderer.xr.isPresenting))); };
  const hud = m => { if (JFVR.hud) JFVR.hud(m); };
  const isOwner = () => false;
  const isPriv = (x, z) => { try { return !isOwner() && !!(window.FP_PRIVATE && FP_PRIVATE.isPrivate && FP_PRIVATE.isPrivate(x, z)); } catch (e) { return false; } };
  const EYE = 1.6, V = () => new THREE.Vector3();

  /* ---------- what the pointer is on ---------- */
  const RC = new THREE.Raycaster(); let cand = [], candT = 0;
  const SKIP = /^(sky|fog|grass|jfpg-)|realearth|tiles|cloud|starfield|sun-?disc|hud/i;
  function shown(o) { for (; o; o = o.parent) if (o.visible === false) return false; return true; }
  function candidates() {   // world meshes worth hitting (refreshed every 1.5 s); the terrain itself is handled by the cheap ground march
    const now = performance.now(); if (now - candT < 1500 && cand.length) return cand; candT = now; cand = [];
    const root = W3D.root; if (!root) return cand;
    root.traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || o.isSkinnedMesh) return; if (SKIP.test(o.name || '') || o.name === 'terrain') return;
      const m = o.material; if (m && !Array.isArray(m) && (m.visible === false || (m.transparent && m.opacity < 0.15))) return; cand.push(o); });
    grid = null;
    return cand;
  }
  /* Dec 6 2026 (load speed: clearAbove was ~3 s of raycasts per minute in the headset): a 32 m grid of the candidates' world bounding
     spheres, so the short head-room ray only tests the meshes that can reach that spot. Big meshes (radius > 96 m) are always tested. */
  let grid = null; const CELL = 32, _s = new THREE.Sphere();
  function near(x, z) {
    const list = candidates();
    if (!grid) { grid = {m: new Map(), big: []};
      for (const o of list) { let bs = null; try { if (o.isInstancedMesh) { if (!o.boundingSphere && o.computeBoundingSphere) o.computeBoundingSphere(); bs = o.boundingSphere; } else { const g = o.geometry; if (g && !g.boundingSphere) g.computeBoundingSphere(); bs = g && g.boundingSphere; } } catch (e) {}
        if (!bs) { grid.big.push(o); continue; } _s.copy(bs).applyMatrix4(o.matrixWorld); const r = _s.radius + 1;
        if (!isFinite(r) || r > 96) { grid.big.push(o); continue; }
        const i0 = Math.floor((_s.center.x - r) / CELL), i1 = Math.floor((_s.center.x + r) / CELL), j0 = Math.floor((_s.center.z - r) / CELL), j1 = Math.floor((_s.center.z + r) / CELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 100003 + j; let a = grid.m.get(k); if (!a) grid.m.set(k, a = []); a.push(o); } } }
    const a = grid.m.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)); return a ? (grid.big.length ? a.concat(grid.big) : a) : grid.big;
  }
  function personAt(o) { for (; o; o = o.parent) { if (o.userData && (o.userData.fpc || o.userData.npc)) return true; if (o.el && o.el.id === 'fp-companions') return true; } return false; }
  function aim(origin, dir) {   // -> {point, normal, obj, dist} or null
    const GA = W3D.groundAt; if (!GA) return null; let best = null;
    // ground (incl. floors): march along the ray
    const p = origin.clone(); let d = 0;
    for (let s = 0; s < 900 && d < 14000; s++) { const st = d < 30 ? 0.5 : d < 200 ? 2 : d < 1500 ? 4 : 30; p.addScaledVector(dir, st); d += st; if (dir.y >= 0 && p.y > 600) break; const g = GA(p.x, p.z, p.y); if (p.y <= g) { best = {point: new THREE.Vector3(p.x, g, p.z), normal: new THREE.Vector3(0, 1, 0), obj: null, dist: d, ground: true}; break; } }
    // objects
    RC.set(origin, dir); RC.far = best ? best.dist + 1 : 14000; RC.camera = (scene() || {}).camera || null;
    let hs = []; try { hs = RC.intersectObjects(candidates(), false); } catch (e) { hs = []; }
    for (const h of hs) { if (!shown(h.object)) continue; if (h.object.isSprite) continue; if (best && h.distance >= best.dist) break;
      const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0); if (n.dot(dir) > 0) n.negate();
      best = {point: h.point.clone(), normal: n, obj: h.object, dist: h.distance, ground: false}; break; }
    // a person (the guide, family) in front: hands off
    const sc = scene(), fc = sc && sc.querySelector('#fp-companions');
    if (fc && fc.object3D) { try { RC.far = best ? best.dist : 200; const ph = RC.intersectObject(fc.object3D, true).filter(h => shown(h.object)); if (ph.length) return {person: true}; } catch (e) {} }
    return best;
  }
  function clearAbove(x, y, z) {   // nothing solid between the floor and head height here
    const B = W3D.blocked; if (B && B(x, z, y)) return false;
    RC.set(new THREE.Vector3(x, y + 0.25, z), new THREE.Vector3(0, 1, 0)); RC.far = 2.1;
    try { const hs = RC.intersectObjects(near(x, z), false); for (const h of hs) if (shown(h.object)) return false; } catch (e) {}
    return true;
  }
  function landing(hit, from) {   // where to stand for this hit: on that floor, or on the ground just in front of the object, never inside or under it
    const GA = W3D.groundAt, cx = from.x, cz = from.z; let x = hit.point.x, z = hit.point.z, y;
    const walk = hit.ground || hit.normal.y > 0.7;
    const lm = !walk && lmAt(x, z);   // a known landmark: stand on its own good viewing spot (8-15 m out, facing it)
    if (lm && lm.sx !== undefined && !isPriv(lm.sx, lm.sz) && Math.hypot(lm.sx - cx, lm.sz - cz) > 3) { const ly = lm.sy !== undefined ? lm.sy : GA(lm.sx, lm.sz, 999); if (isFinite(ly)) return {x: lm.sx, y: ly, z: lm.sz, yaw: lm.yaw, name: lm.n}; }
    if (walk) { y = GA(x, z, hit.point.y + 0.6); if (y < hit.point.y - 0.6) y = null; }   // a table, roof or ledge that is not a floor: stand in front of it instead
    if (!walk || y == null || !clearAbove(x, y, z)) {
      let dx = cx - x, dz = cz - z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; y = null;
      const b0 = L > 80 ? 11 : 1.6, kq = L > 80 ? 1.2 : 0; for (let k = 0; k < 26; k++) { const back = b0 + k + k * k * kq; if (back > L - 0.5) break; const tx = x + dx * back, tz = z + dz * back, gy = GA(tx, tz, Math.min(hit.point.y + 0.6, from.y));
        if (isFinite(gy) && clearAbove(tx, gy, tz)) { x = tx; z = tz; y = gy; break; } }
      if (y == null) return null;
    }
    if (W3D.terrainH && !W3D.roomPhys) { const t = W3D.terrainH(x, z); if (isFinite(t) && y < t - 0.6) { const under = GA(x, z, y + 0.3); if (!(under > t - 6)) y = t; } }   // never below the surface (basements keep their floor)
    const o = {x, y, z}; if (!walk) o.yaw = Math.atan2(-(hit.point.x - x), -(hit.point.z - z)) * 180 / Math.PI; return o;
  }

  /* ---------- the glide ---------- */
  let glide = null;
  function go(dst) {
    const sc = scene(), rig = document.getElementById('rig'), cam = sc && sc.camera; if (!rig || !cam) return false;
    if (isPriv(dst.x, dst.z)) { hud('That area is private'); return false; }
    const cw = cam.getWorldPosition(V()), rp = rig.object3D.position, dist = Math.hypot(dst.x - cw.x, dst.z - cw.z);
    if (dist < 1.2) return false;
    const to = new THREE.Vector3(rp.x + dst.x - cw.x, dst.y, rp.z + dst.z - cw.z);
    const far = Math.max(0, dist - 300), dur = Math.max(450, Math.min(1250, 350 + dist * 3)) + 1750 * (1 - Math.exp(-far / 2500));   // 0.5-1.2 s near, ~3 s for a 9 km flight
    const arc = dist < 150 ? Math.min(8, 0.6 + dist * 0.06) : Math.min(180, 8 + (dist - 150) * 0.03);
    glide = {from: rp.clone(), to, dst, t0: performance.now(), dur, arc};
    if (dst.yaw !== undefined && !inXR()) { const lc = cam.el && cam.el.components && cam.el.components['look-controls'], loc = lc && lc.yawObject ? lc.yawObject.rotation.y : 0, cur = rig.object3D.rotation.y;
      let dy = THREE.MathUtils.degToRad(dst.yaw) - loc - cur; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); glide.ry0 = cur; glide.dry = dy; }
    lsSet('fp_pointgo_used', '1'); hideHint(); showLabel(null); showRing(null); return true;
  }
  W3D.pointGo = {aim, landing, go, busy: () => !!glide, lm: lmAt, target};
  AFRAME.registerComponent('jf-glide', {
    tick: function () { if (!glide) return; const p = this.el.object3D.position, u = Math.min(1, (performance.now() - glide.t0) / glide.dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      p.x = glide.from.x + (glide.to.x - glide.from.x) * e; p.z = glide.from.z + (glide.to.z - glide.from.z) * e;
      p.y = glide.from.y + (glide.to.y - glide.from.y) * e + Math.sin(Math.PI * u) * glide.arc;
      if (glide.dry !== undefined) this.el.object3D.rotation.y = glide.ry0 + glide.dry * e;
      const ph = this.el.components['w3d-physics']; if (ph) { ph.prev.copy(p); ph.vy = 0; }
      if (u >= 1) { const d = glide.dst; glide = null; if (W3D.teleportTo) W3D.teleportTo(d.x, d.y, d.z); } }
  });


  /* ---------- landmark names (w3d/landmarks.js: W3D.landmarks = [{n, x, z, r, sx, sz, sy, yaw}]; loaded on demand) ---------- */
  let lmLoading = false;
  function lmAt(x, z) { const L = W3D.landmarks; if (!L) { if (!lmLoading) { lmLoading = true; const sc = document.createElement('script'); sc.src = '/raynham/vr/w3d/landmarks.js?v=4'; document.head.appendChild(sc); } return null; }
    if (!L.prep) { L.prep = 1; const GA = W3D.groundAt; for (const m of L) { if (m.sx === undefined) continue; try { const y = m.sy !== undefined ? m.sy : GA(m.sx, m.sz, 999), t = W3D.terrainH ? W3D.terrainH(m.sx, m.sz) : y; m.skip = !isFinite(y) || (isFinite(t) && y - t > 12) || overhead({x: m.sx, y, z: m.sz}); } catch (e) { m.skip = true; } } }
    let best = null, bs = 1; for (const m of L) { if (m.skip) continue; const s = Math.hypot(x - m.x, z - m.z) / m.r; if (s < bs) { bs = s; best = m; } } return best; }
  const OBJ_NAMES = [[/bank|vault|wampum/i, 'Bank complex'], [/vesta|vestals/i, 'Round temple'], [/zoo/i, 'Zoo'], [/houseboat/i, 'Houseboat'], [/pharos/i, 'Pharos lighthouse'], [/debhotel/i, 'Debutante Hotel'],
    [/depot/i, 'Old Colony depot'], [/argentinosaurus|dinosaur/i, 'Argentinosaurus'], [/bridge/i, 'Bridge'], [/legion|post-405/i, 'American Legion Post 405'], [/shore/i, 'Shore'], [/palais|palace|chateau/i, 'Palace'], [/pyramid/i, 'Pyramid park'], [/rocket|launch/i, 'Launch pad'], [/saucer/i, 'Flying saucer pad']];
  function labelFor(h, lm) { if (lm && lm.n) return lm.n; for (let o = h && h.obj; o; o = o.parent) { const nm = o.name || ''; if (nm) for (const [re, t] of OBJ_NAMES) if (re.test(nm)) return t; } return ''; }
  let lab = null, labTxt = '';
  function showLabel(txt, hit) { const sc = scene(); if (!sc) return; if (!txt || !hit) { if (lab) lab.visible = false; return; }
    if (!lab) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const tx = new THREE.CanvasTexture(cv); lab = new THREE.Sprite(new THREE.SpriteMaterial({map: tx, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false}));
      lab.name = 'jfpg-label'; lab.renderOrder = 9991; lab.userData.cv = cv; lab.userData.tx = tx; lab.visible = false; }
    if (lab.parent !== sc.object3D) sc.object3D.add(lab);
    if (txt !== labTxt) { labTxt = txt; const cv = lab.userData.cv, c = cv.getContext('2d'); c.clearRect(0, 0, 512, 96); c.fillStyle = 'rgba(16,24,30,.88)'; c.strokeStyle = '#ffd700'; c.lineWidth = 4;
      c.beginPath(); c.roundRect ? c.roundRect(6, 6, 500, 84, 22) : c.rect(6, 6, 500, 84); c.fill(); c.stroke(); c.fillStyle = '#fff3c4'; c.font = '600 40px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt.slice(0, 30), 256, 50); lab.userData.tx.needsUpdate = true; }
    const cam = sc.camera, d = cam ? cam.getWorldPosition(V()).distanceTo(hit.point) : 20, w = Math.max(2.2, d * 0.14); lab.scale.set(w, w * 96 / 512, 1);
    lab.position.set(hit.point.x, hit.point.y + Math.max(2.2, w * 0.35), hit.point.z); lab.visible = true; }
  function overhead(p) { const GA = W3D.groundAt; if (!GA) return false; const g = GA(p.x, p.z, p.y + 0.3); return GA(p.x, p.z, p.y + 30) > g + 0.5; }

  /* ---------- the aim ring ---------- */
  let ring = null;
  function mkRing() { if (ring) return ring; const g = new THREE.Group(); g.name = 'jfpg-ring';
    const m1 = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 40), new THREE.MeshBasicMaterial({color: 0xffd700, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false}));
    const m2 = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false}));
    m1.rotation.x = m2.rotation.x = -Math.PI / 2; m1.renderOrder = m2.renderOrder = 9990; m1.name = 'jfpg-r1'; m2.name = 'jfpg-r2'; g.add(m1, m2); g.visible = false; ring = g; return g; }
  function showRing(p, ok) { const sc = scene(); if (!sc) return; const r = mkRing(); if (r.parent !== sc.object3D) sc.object3D.add(r);
    if (!p) { r.visible = false; return; } r.position.set(p.x, p.y + 0.06, p.z); const cam = sc.camera, d = cam ? cam.getWorldPosition(V()).distanceTo(r.position) : 5;
    r.scale.setScalar(Math.max(1, d / 18)); r.children[0].material.color.set(ok ? 0xffd700 : 0xff5544); r.children[0].material.opacity = 0.75 + 0.2 * Math.sin(performance.now() / 160); r.visible = true; }
  /* Dec 2 (the owner t1238u, Keys building): a straight glide must never pass through a wall - it was landing you outside the building or beside a display.
     The path from your feet to the landing spot is checked against the walls (first 60 m, 0.3 m steps); a target behind a wall gets no ring. */
  function wallBetween(from, l) { const B = W3D.blocked; if (!B) return false; const fy = from.y - EYE, dx = l.x - from.x, dz = l.z - from.z, L = Math.hypot(dx, dz);
    if (Math.abs(l.y - fy) > 2.5) return false;   // another level (stairs, lifts): the wall test does not apply
    const lim = Math.min(L - 0.35, 60); for (let t = 0.45; t <= lim; t += 0.3) { const x = from.x + dx * t / L, z = from.z + dz * t / L; if (B(x, z, fy) && B(x, z, Math.max(fy, l.y))) return true; } return false; }
  /* Dec 2 (the owner t1250u: "click on something and it brings you to it ... everywhere"): outdoors, ANY building / monument / pad you point at is a target
     (Quest too), with its name shown. Indoors (inside a W3D.slowZones room, or under a roof in the headset) only floors are targets, so a display or wall
     never pulls you (t1238u). */
  function target(origin, dir, from, walkOnly) { const h = aim(origin, dir); if (!h || h.person) return null; const solid = !(h.ground || h.normal.y > 0.7);
    const fp = {x: from.x, y: from.y - EYE, z: from.z}, inRoom = !!zoneMax(fp) || (inXR() && overhead(fp));
    if (inRoom && h.dist > 40) return null;   // in a room you only glide around the room: never out of a doorway and across the map by a stray click
    if (solid) { if (walkOnly || inRoom || zoneMax(h.point)) return null; }
    const l = landing(h, from); if (!l || wallBetween(from, l)) return null; const lm = l.name ? {n: l.name} : (!h.ground && lmAt(h.point.x, h.point.z));
    return {l, ok: !isPriv(l.x, l.z), hit: h, label: solid || lm ? labelFor(h, lm) : ''}; }

  /* ---------- desktop / phone pointer ---------- */
  const NDC = new THREE.Vector2();
  function rayFromEvent(ev) { const sc = scene(), cv = sc && sc.canvas, cam = sc && sc.camera; if (!cv || !cam) return null; const r = cv.getBoundingClientRect();
    NDC.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); RC.setFromCamera(NDC, cam); return {o: RC.ray.origin.clone(), d: RC.ray.direction.clone(), from: cam.getWorldPosition(V())}; }
  function overButton() { const ce = document.querySelector('[cursor]'), rc = ce && ce.components.raycaster; return !!(rc && rc.intersectedEls && rc.intersectedEls.length); }
  function blockedNow() { return !W3D.active || inXR() || (W3D.builder && W3D.builder.on) || W3D.launchFlight || W3D.spaceView; }
  let down = null, hoverT = 0, lastMove = null;
  function hookCanvas() { const sc = scene(), cv = sc && sc.canvas; if (!cv) return setTimeout(hookCanvas, 500); if (cv._jfpg) return; cv._jfpg = 1;
    cv.addEventListener('pointerdown', ev => { if (ev.button !== 0 && ev.pointerType === 'mouse') return; down = {x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId}; });
    cv.addEventListener('pointermove', ev => { lastMove = ev; if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 7) down.drag = true; });
    cv.addEventListener('pointerleave', () => { lastMove = null; showRing(null); showLabel(null); });
    cv.addEventListener('pointerup', ev => { const d = down; down = null; if (!d || d.drag || d.id !== ev.pointerId || performance.now() - d.t > 600) return;
      if (blockedNow()) return; setTimeout(() => { if (overButton() || glide) return; const r = rayFromEvent(ev); if (!r) return; const tg = target(r.o, r.d, r.from);
        if (!tg) return; if (!tg.ok) { hud('That area is private'); return; } go(tg.l); }, 0); });
  }
  function hoverTick() { requestAnimationFrame(hoverTick); const now = performance.now(); if (now - hoverT < 110) return; hoverT = now;
    if (!lastMove || down || glide || blockedNow() || lastMove.pointerType === 'touch') { if (!glide && ring && ring.visible && !inXR()) { showRing(null); showLabel(null); } return; }
    if (overButton()) { showRing(null); showLabel(null); return; } const r = rayFromEvent(lastMove); if (!r) return; const tg = target(r.o, r.d, r.from); showRing(tg && tg.l, tg && tg.ok); showLabel(tg && tg.label, tg && tg.hit); }

  /* ---------- Quest: right controller laser + trigger ---------- */
  AFRAME.registerComponent('jf-pointgo', {
    /* Dec 2 (the owner t1238u): the ring now follows the exact laser ray (the Touch Plus aim ray is ~37 deg below the grip axis, so the old grip-axis ring
       landed somewhere you were not pointing), only a floor or the ground is a target (pointing at a display, wall or table never moves you), and the
       glide fires only if the ring was already showing when you pulled the trigger and the trigger was not held to look around (< 1.2 s). */
    init: function () { this.t = 0; this.tg = null; this.armed = false; this.downT = 0;
      this.el.addEventListener('triggerdown', () => { if (!inXR() || !W3D.active) return; const rc = this.el.components.raycaster, jp = this.el.components['jf-pointer'];
        this.armed = !!this.tg && !(rc && rc.intersectedEls && rc.intersectedEls.length) && !(jp && jp.st && jp.st.kind === 'btn'); this.downT = performance.now(); });
      this.el.addEventListener('triggerup', () => { if (!this.armed) return; this.armed = false; if (glide || performance.now() - this.downT > 1200) return; const tg = this.tg; if (!tg) return; if (!tg.ok) { hud('That area is private'); return; } go(tg.l); }); },
    tick: function (t) { if (!inXR() || !W3D.active || glide) { if (inXR() && ring && !glide) { showRing(null); showLabel(null); } return; } if (t - this.t < 150) return; this.t = t;   /* Dec 6 2026: 150 ms (was 90) */
      const rc = this.el.components.raycaster; if (rc && rc.intersectedEls && rc.intersectedEls.length) { this.tg = null; this._lo = null; showRing(null); showLabel(null); return; }
      let org, dir; if (rc && rc.raycaster) { rc.updateOriginDirection(); org = rc.raycaster.ray.origin.clone(); dir = rc.raycaster.ray.direction.clone().normalize(); }
      else { const o = this.el.object3D; org = o.getWorldPosition(V()); dir = new THREE.Vector3(0, 0, -1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())).normalize(); }
      /* Dec 6 2026 (load speed: the aim + head-room raycasts were ~7 s per minute in the headset): a steady hand (ray moved < 2 cm and < 0.6 deg)
         keeps the current ring for up to 1 s instead of re-casting into the whole world */
      if (this._lo && this._lo.distanceToSquared(org) < 0.0004 && this._ld.dot(dir) > 0.99995 && t - this._lt < 1000) return;
      this._lo = org.clone(); this._ld = dir.clone(); this._lt = t;
      const cam = scene().camera; this.tg = target(org, dir, cam ? cam.getWorldPosition(V()) : org, false); showRing(this.tg && this.tg.l, this.tg && this.tg.ok); showLabel(this.tg && this.tg.label, this.tg && this.tg.hit); }
  });
  function hookXR() { const r = document.querySelector('[laser-controls*="right"]'); if (!r) return setTimeout(hookXR, 600);
    if (r.hasAttribute('w3d-teleport')) { const c = r.components['w3d-teleport']; if (c) { c.aim = false; c.hit = null; if (c.ring) c.ring.setAttribute('visible', false); } r.removeAttribute('w3d-teleport'); }
    if (!r.hasAttribute('jf-pointgo')) r.setAttribute('jf-pointgo', ''); }

  /* ---------- first-visit hint ---------- */
  let hintEl = null;
  function hideHint() { if (hintEl) { hintEl.remove(); hintEl = null; } lsSet('fp_pointgo_hint', '1'); }
  function showHint() { if (lsGet('fp_pointgo_hint') || inXR()) return; lsSet('fp_pointgo_hint', '1'); const touch = matchMedia && matchMedia('(pointer:coarse)').matches;
    const d = document.createElement('div'); d.id = 'jf-pg-hint';
    d.style.cssText = 'position:fixed;z-index:30;left:50%;top:14px;transform:translateX(-50%);max-width:min(560px,92vw);background:rgba(16,24,30,.9);color:#fff3c4;border:1px solid #c9a24a;border-radius:12px;padding:10px 40px 10px 14px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.4)';
    d.innerHTML = '<b style="color:#ffd700">' + (touch ? 'Tap anything to go there.' : 'Click anything to go there.') + '</b> ' + (touch ? 'Drag to look around; the joystick walks.' : 'Drag to look around. Hold W or &uarr; to walk - the longer you hold, the faster you go.') + ' The <b>Guide</b> button calls your guide.' +
      '<button type="button" aria-label="Close" style="position:absolute;right:6px;top:6px;border:0;background:transparent;color:#ffe9a8;font-size:20px;cursor:pointer">&times;</button>';
    d.querySelector('button').addEventListener('click', ev => { ev.stopPropagation(); hideHint(); }); document.body.appendChild(d); hintEl = d; setTimeout(() => { if (hintEl === d) { d.remove(); hintEl = null; } }, 15000); }
  function xrHint() { if (lsGet('fp_pointgo_hint_vr')) return; lsSet('fp_pointgo_hint_vr', '1'); const cam = document.querySelector('[camera]'); if (!cam) return;
    const t = document.createElement('a-text'); t.setAttribute('value', 'Point at anything and pull the trigger to go there.\nY or left stick: menu (Guide button under People).'); t.setAttribute('align', 'center'); t.setAttribute('width', '1.3'); t.setAttribute('color', '#ffe9a8'); t.setAttribute('position', '0 -0.12 -1');
    cam.appendChild(t); setTimeout(() => t.remove(), 7000); }

  /* ---------- the guide button ---------- */
  const fpc = () => window.FPC || window.FP_COMPANION;
  const gname = () => { try { const a = fpc(), c = a && a.current && a.current(); return (c && c.name) || 'guide'; } catch (e) { return 'guide'; } };
  const following = () => { try { const a = fpc(); return !!(a && a.following && a.following()); } catch (e) { return false; } };
  window.FP_GUIDE = {
    following,
    label: () => following() ? 'Guide: send ' + gname() + ' away' : 'Guide: call ' + gname(),
    call: () => { const a = fpc(); if (!a) { hud('The guide is still on her way'); return; } if (a.callHere) a.callHere(); else if (a.comeHere) a.comeHere(); hud(gname() + ' is coming'); relabel(); },
    send: () => { const a = fpc(); if (!a) return; if (a.sendHome) a.sendHome(); relabel(); },
    toggle: () => { following() ? FP_GUIDE.send() : FP_GUIDE.call(); }
  };
  function relabel() { const l = FP_GUIDE.label(); const b = document.getElementById('jf-guidebtn'); if (b && b.textContent !== l) b.textContent = l;
    const m = document.getElementById('jf-fpc-come'); if (m && m.textContent !== l) m.textContent = l;
    const v = document.getElementById('jfv-fpc-come'), vt = v && v.querySelector('a-text'); if (vt && vt.getAttribute('value') !== l) vt.setAttribute('value', l); }
  function guideBtn() { const show = !!fpc() && !inXR() && W3D.active !== false; let b = document.getElementById('jf-guidebtn');
    if (!b && show) { b = document.createElement('button'); b.id = 'jf-guidebtn'; b.type = 'button'; b.title = 'Call your guide to you, or send her back to her post';
      b.style.cssText = 'position:fixed;z-index:21;left:10px;bottom:64px;padding:9px 13px;border-radius:10px;border:1px solid #c9a24a;background:rgba(20,30,36,.85);color:#ffe9a8;font:600 14px system-ui,sans-serif;cursor:pointer';
      b.addEventListener('click', ev => { ev.stopPropagation(); FP_GUIDE.toggle(); }); document.body.appendChild(b); }
    if (b) { b.style.display = show ? '' : 'none'; const ui = document.getElementById('ui'), h = ui && ui.style.display !== 'none' && ui.offsetHeight ? ui.offsetHeight : 0; b.style.bottom = Math.max(64, h + 12) + 'px'; }
    relabel(); }

  function start() { const sc = scene(); if (!sc) return setTimeout(start, 300);
    const go2 = () => { const rig = document.getElementById('rig'); if (rig && !rig.hasAttribute('jf-glide')) rig.setAttribute('jf-glide', ''); hookCanvas(); hookXR(); requestAnimationFrame(hoverTick);
      (function wait(n) { if (window.W3D_READY) setTimeout(showHint, 2500); else if (n < 7200) setTimeout(() => wait(n + 1), 500); })(0);
      sc.addEventListener('enter-vr', () => { hideHintOnly(); setTimeout(xrHint, 1500); }); setInterval(guideBtn, 1000); };
    if (sc.hasLoaded) go2(); else sc.addEventListener('loaded', go2); }
  W3D.pointGo.dbg = () => { const sc = scene(), cv = sc && sc.canvas; return {hooked: !!(cv && cv._jfpg), move: !!lastMove, down: !!down, over: overButton(), blocked: blockedNow(), glide: !!glide, ring: !!(ring && ring.visible)}; };
  /* ---------- walking guards (Dec 2, the owner t1238u: "when I press the joystick it often brings me outside of the building") ----------
     - thumbstick-move used the raw frame time: one 300 ms headset hitch at the ramped 8 m/s = a 2.4 m jump, straight through a 1 m wall band
       (w3d-physics only tested where you ended up). Frame time is now capped at 50 ms, and any walking step is swept against the walls.
     - inside W3D.slowZones (e.g. the Keys building) walking speed is capped (no 8-14 m/s ramp in small rooms). */
  function zoneMax(p) { const Z = W3D.slowZones; if (!Z) return 0; for (const z of Z) if (p.x > z.x0 && p.x < z.x1 && p.z > z.z0 && p.z < z.z1 && (z.y0 === undefined || (p.y > z.y0 && p.y < z.y1))) return z.max; return 0; }
  (function guards() {
    const TM = AFRAME.components['thumbstick-move'] && AFRAME.components['thumbstick-move'].Component, PH = AFRAME.components['w3d-physics'] && AFRAME.components['w3d-physics'].Component;
    if (!TM || !PH) return setTimeout(guards, 400);
    if (!TM.prototype._jfGuard) { TM.prototype._jfGuard = true; const ot = TM.prototype.tick, b0 = new THREE.Vector3();
      TM.prototype.tick = function (t, dt) { const rig = this.data && this.data.rig; if (!rig || !dt) return ot.call(this, t, dt); const p = rig.object3D.position; b0.copy(p);
        const d = Math.min(dt, 50), r = ot.call(this, t, d);
        if (!(window.JFVR && JFVR.fly)) { const mx = zoneMax(b0) || (overhead(b0) ? 2.4 : 0); if (mx) { const dx = p.x - b0.x, dz = p.z - b0.z, L = Math.hypot(dx, dz), lim = mx * d / 1000; if (L > lim) { p.x = b0.x + dx * lim / L; p.z = b0.z + dz * lim / L; } } }
        return r; }; }
    if (!PH.prototype._jfSweep) { PH.prototype._jfSweep = true; const oc = PH.prototype.tock;
      PH.prototype.tock = function (t, dt) {
        const B = W3D.blocked, p = this.el.object3D.position, q = this.prev;
        if (B && q && W3D.active && !(window.JFVR && JFVR.fly) && !glide) { const dx = p.x - q.x, dz = p.z - q.z, L = Math.hypot(dx, dz);
          if (L > 0.12 && L < 3 && !B(q.x, q.z, q.y)) { const n = Math.ceil(L / 0.1); for (let i = 1; i <= n; i++) { const x = q.x + dx * i / n, z = q.z + dz * i / n;
              if (B(x, z, q.y)) { const k = (i - 1) / n; q.x += dx * k; q.z += dz * k; p.x = x; p.z = z; break; } } } }   // last free point becomes 'prev', the first blocked one 'now': the original tock then slides along the wall from there
        return oc.call(this, t, dt); }; }
  })();
  W3D.walkGuard = {zoneMax, wallBetween, overhead};
  function hideHintOnly() { if (hintEl) { hintEl.remove(); hintEl = null; } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
