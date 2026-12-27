/* Raynham - Open Cambridge MIT & Memorial Drive corridor (Dec 26 2026). Additive module.
   Places the real Open Cambridge city data (City of Cambridge GIS building footprints + heights, roads, sidewalks, lawns,
   parking, street trees, street lights) for the corridor from the BU Bridge past Walker Memorial through MIT to
   Kendall / Stata (~2.4 km x 0.85 km) at its real Cambridge, MA location inside the Boston saucer city.
   Coordinates: EPSG:2249 -> WGS84 done at build time; the asset stores metres east (x) / south (z) of the Walker Memorial
   footprint centre (42.3593657, -71.0883014), placed through RE.anchors.boston exactly like walker.js. Zero runtime GIS.
   Walker Memorial (Cambridge building 668-50) is left out so w3d/walker.js stays intact. Loaded on demand when Boston is loaded.
   Google photorealistic tiles are hidden under our building footprints (shared jfMask2 cut mask, combined with bu-campus.js's mask)
   so the Open Cambridge buildings replace them without z-fighting.
   Spots: ?spot=mit-corridor (aliases memorial-drive, mit-memorial-drive, open-cambridge-corridor, cambridge-corridor, mit-cambridge-corridor). */
(function () {
  'use strict';
  if (window.__fpMitCorridor) return; window.__fpMitCorridor = 1;
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent);
  const URL_ = '/raynham/vr/w3d/opencambridge/mit-corridor.json?v=1';
  const REF = {lat: 42.3593657, lon: -71.0883014};
  const FALLBACK_PAD = {lat: 42.36055, lon: -71.05035};
  const SKIRT = 1.6;
  const hud = t => { try { if (W3D.toast) W3D.toast(t, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(t); } catch (e) {} };

  function kxy(lat) { const p = lat * Math.PI / 180; return {kx: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), ky: 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p)}; }
  function anchor() {
    const RE = W3D.realEarth, D = W3D.cities && W3D.cities.DEFS && W3D.cities.DEFS.boston; if (!D) return null; let a = null;
    if (RE && RE.anchors && RE.anchors.boston) a = RE.anchors.boston; else if (RE && RE.anchor === 'boston' && RE.A) a = RE.A;
    else if (D.lat !== undefined && D.lon !== undefined) a = {lat: D.lat, lon: D.lon, x: D.x, z: D.z}; else a = {lat: FALLBACK_PAD.lat, lon: FALLBACK_PAD.lon, x: D.x, z: D.z};
    const k = kxy(a.lat); return {x: (a.x !== undefined ? a.x : D.x) + (REF.lon - a.lon) * (a.kx || k.kx), z: (a.z !== undefined ? a.z : D.z) - (REF.lat - a.lat) * (a.ky || k.ky)};
  }

  let fails = 0, data = null, dataP = null, grp = null, A = null, baseY = 0, fitN = 0, fitT = 0;
  const layers = {buildings: null, streets: null, trees: null};
  const state = {buildings: true, streets: true, trees: true};
  try { const s = JSON.parse(localStorage.getItem('jfvr.mitcorridor.layers') || 'null'); if (s) Object.assign(state, s); } catch (e) {}
  let stats = {buildings: 0, roads: 0, walks: 0, lawns: 0, parking: 0, trees: 0, lights: 0, tris: 0, meshes: 0};

  function loadData() { if (data) return Promise.resolve(data); if (dataP) return dataP;
    return (dataP = fetch(URL_).then(r => { if (!r.ok) throw new Error('corridor ' + r.status); return r.json(); }).then(d => (data = d)).catch(e => { dataP = null; fails++; console.warn('mit-corridor', e); return null; })); }

  /* ---------- geometry helpers ---------- */
  const WALL = [[0.60, 0.36, 0.28], [0.80, 0.76, 0.68], [0.84, 0.81, 0.74], [0.56, 0.54, 0.50], [0.50, 0.58, 0.64], [0.58, 0.59, 0.60]];
  const ROOF = [[0.30, 0.29, 0.28], [0.40, 0.40, 0.39], [0.36, 0.35, 0.34], [0.33, 0.32, 0.31], [0.42, 0.45, 0.47], [0.40, 0.40, 0.41]];
  function hash(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }
  function area2(p) { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; } return a / 2; }

  function buildBuildings(D) {
    const xs = D.buildings.map(b => b.p[0]); const xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), span = (xmax - xmin) / 4 + 1e-6;
    const bins = [[], [], [], []];
    D.buildings.forEach(b => { let cx = 0; for (let i = 0; i < b.p.length; i += 2) cx += b.p[i]; cx /= b.p.length / 2; bins[Math.min(3, Math.max(0, Math.floor((cx - xmin) / span)))].push(b); });
    const g = new THREE.Group(); g.name = 'mit-corridor-buildings';
    const mat = new THREE.MeshLambertMaterial({vertexColors: true});
    bins.forEach((list, bi) => {
      const pos = [], col = [], nor = [];
      const push = (x, y, z, nx, ny, nz, c) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(c[0], c[1], c[2]); };
      list.forEach(b => {
        let p = b.p.slice(); if (area2(p) < 0) { const qq = []; for (let i = p.length - 2; i >= 0; i -= 2) qq.push(p[i], p[i + 1]); p = qq; }
        const h = Math.max(2.2, b.h), yb = -SKIRT, yt = h;
        const v = 0.92 + 0.16 * hash(p[0], p[1]);
        const wc = WALL[b.c] || WALL[0], rc = ROOF[b.c] || ROOF[0];
        const cw = [wc[0] * v, wc[1] * v, wc[2] * v], cr = [rc[0] * v, rc[1] * v, rc[2] * v];
        const n = p.length / 2;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, x0 = p[2 * i], z0 = p[2 * i + 1], x1 = p[2 * j], z1 = p[2 * j + 1];
          const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.01) continue;
          const nx = dz / L, nz = -dx / L;
          const shade = 0.86 + 0.14 * Math.max(0, nx * 0.6 - nz * 0.8);
          const c = [cw[0] * shade, cw[1] * shade, cw[2] * shade];
          push(x0, yb, z0, nx, 0, nz, c); push(x1, yb, z1, nx, 0, nz, c); push(x1, yt, z1, nx, 0, nz, c);
          push(x0, yb, z0, nx, 0, nz, c); push(x1, yt, z1, nx, 0, nz, c); push(x0, yt, z0, nx, 0, nz, c);
        }
        const contour = []; for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(p[2 * i], p[2 * i + 1]));
        const holes = (b.holes || []).map(hh => { const a = []; for (let i = 0; i < hh.length; i += 2) a.push(new THREE.Vector2(hh[i], hh[i + 1])); return a; });
        let tris = [];
        try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch (e) { tris = []; }
        const all = contour.concat.apply(contour, holes);
        tris.forEach(t => { for (const k of [0, 2, 1]) { const q = all[t[k]]; push(q.x, yt, q.y, 0, 1, 0, cr); } });
        holes.forEach(hh => { const m = hh.length; for (let i = 0; i < m; i++) { const a = hh[i], bq = hh[(i + 1) % m];
          push(a.x, yb, a.y, 0, 0, 1, cw); push(bq.x, yt, bq.y, 0, 0, 1, cw); push(bq.x, yb, bq.y, 0, 0, 1, cw);
          push(a.x, yb, a.y, 0, 0, 1, cw); push(a.x, yt, a.y, 0, 0, 1, cw); push(bq.x, yt, bq.y, 0, 0, 1, cw); } });
      });
      if (!pos.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, mat); m.name = 'mit-corridor-b' + bi; g.add(m);
      stats.tris += pos.length / 9; stats.meshes++;
    });
    stats.buildings = D.buildings.length;
    return g;
  }

  function surfaceMesh(list, y, color, name) {
    const pos = [];
    list.forEach(item => {
      const r = item[0]; if (!r || r.length < 6) return;
      const contour = []; for (let i = 0; i < r.length; i += 2) contour.push(new THREE.Vector2(r[i], r[i + 1]));
      const holes = item.slice(1).filter(h => h && h.length >= 6).map(h => { const a = []; for (let i = 0; i < h.length; i += 2) a.push(new THREE.Vector2(h[i], h[i + 1])); return a; });
      let tris = []; try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch (e) { return; }
      const all = contour.concat.apply(contour, holes);
      tris.forEach(t => { for (const k of [0, 2, 1]) { const q = all[t[k]]; if (q) pos.push(q.x, y, q.y); } });
    });
    if (!pos.length) return null;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
    m.name = name; stats.tris += pos.length / 9; stats.meshes++; return m;
  }

  function buildStreets(D) {
    const g = new THREE.Group(); g.name = 'mit-corridor-streets';
    [[D.lawns, 0.05, 0x6f7f55, 'mit-corridor-lawns', 'lawns'], [D.parking, 0.07, 0x5d5c59, 'mit-corridor-parking', 'parking'],
     [D.walks, 0.09, 0xb9b2a4, 'mit-corridor-walks', 'walks'], [D.roads, 0.11, 0x4a4a4c, 'mit-corridor-roads', 'roads']].forEach(e => {
      const list = e[0]; if (!list) return; const m = surfaceMesh(list, e[1], e[2], e[3]); if (m) g.add(m); stats[e[4]] = list.length;
    });
    return g;
  }

  function buildTrees(D) {
    const g = new THREE.Group(); g.name = 'mit-corridor-trees';
    const T = D.trees || [], Lp = D.lights || [];
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), col = new THREE.Color();
    if (T.length) {
      const trunkG = new THREE.CylinderGeometry(0.14, 0.22, 3.0, 6); trunkG.translate(0, 1.5, 0);
      const crownG = new THREE.IcosahedronGeometry(1, LITE || QUEST ? 0 : 1);
      const SK = W3D.seasonKit;
      const tMat = SK && SK.snowTop ? SK.snowTop(new THREE.MeshLambertMaterial({color: 0x5a4636}), {up0: 0.35, up1: 0.7, k: 0.85}) : new THREE.MeshLambertMaterial({color: 0x5a4636});
      const cMat = SK && SK.decid ? SK.decid(new THREE.MeshLambertMaterial({color: 0xffffff, flatShading: true}), {pivot: 0.0}) : new THREE.MeshLambertMaterial({color: 0xffffff, flatShading: true});
      const trunk = new THREE.InstancedMesh(trunkG, tMat, T.length);
      const crown = new THREE.InstancedMesh(crownG, cMat, T.length);
      trunk.name = 'mit-corridor-trunks'; crown.name = 'mit-corridor-crowns';
      const greens = [0x4f6b34, 0x5b7638, 0x46612f, 0x667d3c, 0x556a3a];
      T.forEach((t, i) => {
        const h = Math.max(4, Math.min(24, t[2] || 9)), cr = Math.max(1.8, Math.min(6.5, h * 0.32)), ch = Math.max(3, h - 2.2);
        const ts = Math.max(0.7, Math.min(1.6, h / 10));
        m4.compose(new THREE.Vector3(t[0], 0, t[1]), qq, new THREE.Vector3(ts, Math.max(0.8, (h - ch * 0.5) / 3.0), ts)); trunk.setMatrixAt(i, m4);
        m4.compose(new THREE.Vector3(t[0], 2.2 + ch * 0.5 - 0.4, t[1]), qq, new THREE.Vector3(cr, ch * 0.55, cr)); crown.setMatrixAt(i, m4);
        const hv = hash(t[0], t[1]); col.setHex(greens[Math.floor(hv * greens.length)]); col.offsetHSL(0, 0, (hv - 0.5) * 0.08); crown.setColorAt(i, col);
      });
      trunk.instanceMatrix.needsUpdate = true; crown.instanceMatrix.needsUpdate = true; if (crown.instanceColor) crown.instanceColor.needsUpdate = true;
      g.add(trunk); g.add(crown); stats.meshes += 2;
    }
    if (Lp.length) {
      const poleG = new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6); poleG.translate(0, 2.6, 0);
      const headG = new THREE.SphereGeometry(0.26, 8, 6);
      const poles = new THREE.InstancedMesh(poleG, new THREE.MeshLambertMaterial({color: 0x2d3134}), Lp.length);
      const heads = new THREE.InstancedMesh(headG, new THREE.MeshLambertMaterial({color: 0xf1ead2, emissive: 0x3a3520}), Lp.length);
      poles.name = 'mit-corridor-lamp-poles'; heads.name = 'mit-corridor-lamp-heads';
      Lp.forEach((p, i) => { m4.compose(new THREE.Vector3(p[0], 0, p[1]), qq, new THREE.Vector3(1, 1, 1)); poles.setMatrixAt(i, m4);
        m4.compose(new THREE.Vector3(p[0], 5.3, p[1]), qq, new THREE.Vector3(1, 1, 1)); heads.setMatrixAt(i, m4); });
      poles.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; g.add(poles); g.add(heads); stats.meshes += 2;
    }
    stats.trees = T.length; stats.lights = Lp.length;
    return g;
  }

  /* ---------- Google tile cut mask under our footprints (shared jfMask2 with bu-campus.js) ---------- */
  let maskTex = null, maskBox = null, bu = null, maskDirty = true;
  function captureBU() {
    const U = W3D.clipU; if (!U || !U.jfM2B) return;
    const t = U.jfMask2.value;
    if (t === maskTex) return;
    const b = U.jfM2B.value;
    if (b.z > 0 && t && t.image && t.image.width > 1) bu = {tex: t, img: t.image, x0: b.x, z0: b.y, size: b.z};
    else bu = null;
    maskDirty = true;
  }
  function applyMask() {
    const U = W3D.clipU; if (!U || !U.jfM2B || !grp || !data || !A) return;
    captureBU();
    if (!maskDirty && U.jfMask2.value === maskTex) return;
    maskDirty = false;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    data.buildings.forEach(b => { for (let i = 0; i < b.p.length; i += 2) { const x = A.x + b.p[i], z = A.z + b.p[i + 1]; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } });
    x0 -= 20; z0 -= 20; x1 += 20; z1 += 20;
    if (bu) { x0 = Math.min(x0, bu.x0); z0 = Math.min(z0, bu.z0); x1 = Math.max(x1, bu.x0 + bu.size); z1 = Math.max(z1, bu.z0 + bu.size); }
    const size = Math.max(x1 - x0, z1 - z0), N = QUEST || LITE ? 1024 : 2048, k = N / size;
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    if (bu) { try { g.drawImage(bu.img, (bu.x0 - x0) * k, (bu.z0 - z0) * k, bu.size * k, bu.size * k); } catch (e) {} }
    g.fillStyle = '#ff0000'; g.strokeStyle = '#ff0000'; g.lineJoin = 'round'; g.lineWidth = Math.max(1, 0.6 * k);
    data.buildings.forEach(b => { g.beginPath(); for (let i = 0; i < b.p.length; i += 2) { const X = (A.x + b.p[i] - x0) * k, Y = (A.z + b.p[i + 1] - z0) * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.fill(); g.stroke(); });
    if (maskTex) maskTex.dispose();
    const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false;
    maskTex = t; maskBox = {x0: +x0.toFixed(1), z0: +z0.toFixed(1), size: +size.toFixed(1)};
    U.jfMask2.value = t; U.jfM2B.value.set(x0, z0, size, 0);
  }
  function releaseMask() {
    const U = W3D.clipU; if (!U || !U.jfM2B) return;
    if (maskTex && U.jfMask2.value === maskTex) {
      if (bu) { U.jfMask2.value = bu.tex; U.jfM2B.value.set(bu.x0, bu.z0, bu.size, 0); }
      else U.jfM2B.value.set(0, 0, -1, 0);
    }
    if (maskTex) maskTex.dispose(); maskTex = null; maskDirty = true;
  }

  /* ---------- build / lifecycle ---------- */
  function build(D) {
    A = anchor(); if (!A) return false;
    const h = W3D.cityH ? W3D.cityH(A.x, A.z) : null; baseY = h !== null && h !== undefined ? h : 0;
    if (W3D.walker && W3D.walker.P && W3D.walker.P.ok && isFinite(W3D.walker.P.y)) baseY = W3D.walker.P.y;
    grp = new THREE.Group(); grp.name = 'mit-corridor';
    layers.buildings = buildBuildings(D); layers.streets = buildStreets(D); layers.trees = buildTrees(D);
    Object.keys(layers).forEach(k => { layers[k].visible = state[k] !== false; grp.add(layers[k]); });
    grp.position.set(A.x, baseY, A.z);
    document.querySelector('a-scene').object3D.add(grp);
    fitN = 0; maskDirty = true;
    return true;
  }
  function drop() { if (!grp) return; releaseMask(); if (grp.parent) grp.parent.remove(grp);
    grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
    grp = null; layers.buildings = layers.streets = layers.trees = null; }

  const _rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0);
  function fitGrade() {
    const RE = W3D.realEarth; if (!grp || !RE || !RE.tiles || !RE.tiles.group.visible || fitN >= 8) return;
    if (W3D.walker && W3D.walker.P && W3D.walker.P.fitN > 0 && isFinite(W3D.walker.P.y)) { fitN++; if (Math.abs(W3D.walker.P.y - grp.position.y) > 0.05) grp.position.y = W3D.walker.P.y; return; }
    const hs = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; _rc.set(_o.set(A.x + Math.cos(a) * 60, baseY + 400, A.z + 40 + Math.sin(a) * 60), _d); _rc.far = 800; const hit = _rc.intersectObject(RE.tiles.group, true)[0]; if (hit) hs.push(hit.point.y); }
    if (hs.length < 8) return; hs.sort((a, b) => a - b); fitN++;
    const gy = hs[Math.floor(hs.length * 0.3)]; if (Math.abs(gy - grp.position.y) > 0.05) grp.position.y = gy;
  }

  let pending = false;
  function ensure() {
    if (grp) return true; if (!window.THREE || !W3D.cities) return false;
    if (!data) { if (fails > 4) return false; if (!pending) { pending = true; loadData().then(() => { pending = false; }); } return false; }
    return build(data);
  }
  AFRAME.registerSystem('w3d-mit-corridor', {tick: function (t) {
    if (t - (this.lt || 0) < 500) return; this.lt = t; const C = W3D.cities; if (!C || !this.el.camera) return;
    const city = C.current && C.current();
    if (city === 'boston' && C.isReady('boston')) {
      if (!ensure()) return;
      const a = anchor(); if (a && A && (Math.abs(a.x - A.x) > 0.5 || Math.abs(a.z - A.z) > 0.5)) { drop(); return; }
      if (t - fitT > 3000) { fitT = t; fitGrade(); }
      applyMask();
    } else if (grp && city !== 'boston') drop();
  }});

  function setLayer(k, on) { if (!(k in state)) return; state[k] = on === undefined ? !state[k] : !!on; if (layers[k]) layers[k].visible = state[k];
    try { localStorage.setItem('jfvr.mitcorridor.layers', JSON.stringify(state)); } catch (e) {} return state[k]; }

  /* ---------- spots ---------- */
  function go() {
    const C = W3D.cities; if (!C) return;
    C.enter('boston');
    C.load('boston').then(() => loadData()).then(() => {
      let n = 0; (function w() {
        if (ensure() || ++n > 80) {
          const a = anchor(); if (!a) return;
          const y = (grp ? grp.position.y : 0) + 0.15;
          const x = a.x - 14, z = a.z + 50;   // on Memorial Drive, clear of the street trees
          const yaw = Math.atan2(-(x - (a.x - 1780)), -(z - (a.z + 740))) * 180 / Math.PI;   // face WSW along Memorial Drive toward the BU Bridge
          W3D.teleportTo(x, y, z, yaw);
          hud('Open Cambridge: MIT & Memorial Drive corridor (BU Bridge to Kendall)');
        } else setTimeout(w, 250);
      })();
    });
  }
  const IDS = ['mit-corridor', 'memorial-drive', 'mit-memorial-drive', 'open-cambridge-corridor', 'cambridge-corridor', 'mit-cambridge-corridor', 'opencambridge-corridor'];
  (function addSpots() { if (!W3D.spots) return setTimeout(addSpots, 50); IDS.forEach(id => { W3D.spots[id] = go; }); })();

  window.FP_MIT_CORRIDOR = {go, setLayer, state, drop, stats: () => Object.assign({}, stats, {built: !!grp, y: grp ? +grp.position.y.toFixed(2) : null, A: A && {x: +A.x.toFixed(1), z: +A.z.toFixed(1)}, fitN,
    mask: maskBox, maskActive: !!(maskTex && W3D.clipU && W3D.clipU.jfMask2.value === maskTex), bu: !!bu, visible: Object.fromEntries(Object.keys(layers).map(k => [k, !!(layers[k] && layers[k].visible)]))})};
})();
