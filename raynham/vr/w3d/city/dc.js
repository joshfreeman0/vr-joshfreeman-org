/* Washington DC room (Dec 4 2026: "We could build Washington DC next but make it the original 10 miles square." and
   "make the train from Fall River to Washington DC. Build Union station in dc."). A cities.js city module (only in memory while you are
   there). The full 1791 District: the ten-mile square turned 45 degrees (a diamond), with the Virginia side (Arlington and Alexandria,
   returned to Virginia in 1846). Real data: terrain from open elevation tiles (AWS Terrain Tiles / USGS 3DEP), ground from Sentinel-2
   cloudless 2016 by EOX IT Services (CC BY 4.0, modified Copernicus Sentinel data), building footprints, roads, rail, water and trees
   from OpenStreetMap (ODbL). Landmarks are modelled from their real footprints and published dimensions. Boundary stones are placed at
   one-mile intervals on the true 1791 lines from the four corner stones (Jones Point, East, North, West).
   Local frame: origin = Washington Monument, x east, z south (metres). Fall River Depot and the train-ride car sit far off in the same
   group (they only show while you are in them). Tiers: desktop / Quest / lite (triangle caps ~950k / ~300k / ~110k). */
(function () {
'use strict';
const QS = new URLSearchParams(location.search);
const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || QS.get('quest') === '1';
const BASE = '/raynham/vr/w3d/city/dc/';
const AV = '1';
const LAT0 = 38.889484, LON0 = -77.035278;
const KX = (() => { const p = LAT0 * Math.PI / 180; return 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p); })();
const KY = (() => { const p = LAT0 * Math.PI / 180; return 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p); })();
const loc = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KY];
const CORN = {S: [38.79028, -77.04028], E: [38.89300, -76.90939], N: [38.99561, -77.04100], W: [38.89325, -77.17206]};
const FR0 = [-30000, 0], RIDE0 = [30000, 0];   // Fall River Depot and the ride car (local)
W3D.cityModules = W3D.cityModules || {};
W3D.cityModules.dc = (grp, K) => {
  const LITE = !!(K.LITE || /lite=1/.test(location.search) || (/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) && !QUEST));
  const TIER = LITE ? 'lite' : QUEST ? 'q' : 'hi', HI = TIER === 'hi';
  const R = 12000, SEG = HI ? 10 : 6;
  const out = {R: 45000, fog: LITE ? [0xc9d5e0, 500, 4200] : QUEST ? [0xc9d5e0, 700, 6000] : [0xc9d5e0, 900, 11000], sky: 0xc9d5e0, tier: TIER};
  const st = {t0: performance.now(), tris: {}};
  const fetchBin = f => fetch(BASE + f + '?v=' + AV).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); });
  const texP = f => new Promise((res, rej) => new THREE.TextureLoader().load(BASE + f + '?v=' + AV, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE ? 2 : 8; res(t); }, undefined, rej));
  return Promise.all([fetchBin('dc-terrain-' + TIER + '.bin'), fetchBin('dc-bld-' + TIER + '.bin'), fetch(BASE + 'dc-extra.json?v=' + AV).then(r => r.json()),
    texP('dc-ground-' + (HI ? '4k' : LITE ? '1k' : '2k') + '.jpg')]).then(([tb, bb, EX, gtex]) => build(tb, bb, EX, gtex));

function build(tb, bb, EX, gtex) {
  /* ---------- materials ---------- */
  const lamb = o => new THREE.MeshLambertMaterial(o);
  const noiseTex = (base, amt, seed) => K.ctex(LITE ? 128 : 256, LITE ? 128 : 256, (g, w, h) => { const r = K.rnd(seed || 5); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 6; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (amt * r()) + ')' : 'rgba(255,255,255,' + (amt * r() * 0.7) + ')'; g.fillRect(r() * w, r() * h, 2, 2); } });
  const marbleT = noiseTex('#efece5', 0.07, 3); marbleT.repeat.set(0.25, 0.25);
  const M = {
    marble: lamb({color: 0xffffff, map: marbleT}), lime: lamb({color: 0xe6dccb, map: marbleT}), granite: lamb({color: 0xd9d6cf, map: marbleT}), pink: lamb({color: 0xead8cc, map: marbleT}),
    sand: lamb({color: 0x9c5444, map: marbleT}), buff: lamb({color: 0xdcc69e, map: marbleT}), slate: lamb({color: 0x5f6468}), copper: lamb({color: 0x77a592}), bronze: lamb({color: 0x4f4232}),
    gold: lamb({color: 0xd7b04a, emissive: 0x3a2a00}), dark: lamb({color: 0x26282b}), iron: lamb({color: 0x1d1f22}), glassD: lamb({color: 0x2a3540}), paving: lamb({color: 0xc9c2b4, map: marbleT}),
    grass: lamb({color: 0xffffff, map: K.tex.grass(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2}),
    gravel: lamb({color: 0xd8cdb4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}),
    road: lamb({color: 0x55585c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}),
    water: new THREE.MeshPhongMaterial({color: 0x86a6b8, specular: 0x8a9fb0, shininess: 60, map: K.tex.water('#7d9fb3', 'rgba(230,240,248,0.14)')}),
    redPaint: lamb({color: 0xa3262a}), bluePaint: lamb({color: 0x1d3f7a}), white: lamb({color: 0xf4f4f0}), steel: lamb({color: 0xb9bec4}), seat: lamb({color: 0x2c4a7c}), wood: lamb({color: 0x6b4a2e})
  };
  M.water.map.repeat.set(400, 400);
  // classical stone facade with window openings (one tile = one bay x one storey: su x sv metres)
  const facade = (wall, win, o) => { o = o || {}; const t = K.ctex(LITE ? 128 : 256, LITE ? 128 : 256, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); const r = K.rnd(o.seed || 9);
      for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * 0.05 + ')'; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, h * 0.92, w, h * 0.08);
      const ww = w * (o.ww || 0.36), wh = h * (o.wh || 0.5), x0 = (w - ww) / 2, y0 = h * (o.wy || 0.22);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 - w * 0.05, y0 - h * 0.05, ww + w * 0.1, wh + h * 0.08);
      g.fillStyle = win; g.fillRect(x0, y0, ww, wh); if (o.arch) { g.beginPath(); g.arc(w / 2, y0, ww / 2, Math.PI, 0); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0 + ww / 2 - 1, y0, 2, wh); g.fillRect(x0, y0 + wh * 0.45, ww, 2);
      if (o.pil) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, w * 0.07, h); g.fillRect(w * 0.93, 0, w * 0.07, h); } }); t.anisotropy = LITE ? 2 : 4; return t; };
  const FAC = {
    marble: lamb({map: facade('#ece8df', '#3b4148', {pil: 1})}), lime: lamb({map: facade('#e2d7c4', '#3a4046', {pil: 1})}), wh: lamb({map: facade('#f3f1ea', '#40464c', {ww: 0.3, wh: 0.55})}),
    sand: lamb({map: facade('#94503f', '#2c2a2a', {arch: 1, ww: 0.28})}), arch: lamb({map: facade('#ece6da', '#3a3f45', {arch: 1, ww: 0.42, wh: 0.55, wy: 0.3})}),
    pink: lamb({map: facade('#e6d2c6', '#5a5e63', {ww: 0.25, wh: 0.4})}), granite: lamb({map: facade('#dcd8ce', '#3c4248', {pil: 1, ww: 0.32})}), buff: lamb({map: facade('#d8c29b', '#2f3134', {ww: 0.3})})
  };
  /* ---------- terrain ---------- */
  const dvT = new DataView(tb), TN = dvT.getUint16(0, true), TS = dvT.getUint16(2, true), TH = new Float32Array(TN * TN);
  for (let i = 0; i < TN * TN; i++) TH[i] = dvT.getInt16(4 + i * 2, true) / 10;
  const terr = (x, z) => { let fx = (x + R) / TS, fz = (z + R) / TS; fx = Math.max(0, Math.min(TN - 1.001, fx)); fz = Math.max(0, Math.min(TN - 1.001, fz));
    const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * TN + i;
    // same triangle split as the mesh (k-NX-1, k-1, k-NX | k-NX, k-1, k): diagonal from (i+1, j) to (i, j+1)
    if (a + b <= 1) return TH[k] + (TH[k + 1] - TH[k]) * a + (TH[k + TN] - TH[k]) * b;
    return TH[k + TN + 1] + (TH[k + TN] - TH[k + TN + 1]) * (1 - a) + (TH[k + 1] - TH[k + TN + 1]) * (1 - b); };
  const WL = 0.35;   // tidal Potomac / Anacostia surface
  { const n = TN, p = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), ix = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = -R + i * TS, z = -R + j * TS; p[k * 3] = x; p[k * 3 + 1] = TH[k]; p[k * 3 + 2] = z; uv[k * 2] = (x + R) / (2 * R); uv[k * 2 + 1] = 1 - (z + R) / (2 * R);
      if (i && j) ix.push(k - n - 1, k - 1, k - n, k - n, k - 1, k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    gtex.wrapS = gtex.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(g, lamb({map: gtex, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4})); m.name = 'dc-terrain'; m.userData.noCull = true; grp.add(m); st.tris.terrain = ix.length / 3;
    // water: only cells that touch carved (tidal) ground
    const wp = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; if (TH[k] < -1 || TH[k + 1] < -1 || TH[k + n] < -1 || TH[k + n + 1] < -1) {
      const x = -R + i * TS, z = -R + j * TS; wp.push(x, WL, z, x, WL, z + TS, x + TS, WL, z, x + TS, WL, z, x, WL, z + TS, x + TS, WL, z + TS); } }
    const wg = new THREE.BufferGeometry(); const wa = new Float32Array(wp); wg.setAttribute('position', new THREE.BufferAttribute(wa, 3));
    const wuv = new Float32Array(wa.length / 3 * 2); for (let i = 0; i < wa.length / 3; i++) { wuv[i * 2] = (wa[i * 3] + R) / (2 * R); wuv[i * 2 + 1] = (wa[i * 3 + 2] + R) / (2 * R); } wg.setAttribute('uv', new THREE.BufferAttribute(wuv, 2));
    const wn = new Float32Array(wa.length); for (let i = 1; i < wn.length; i += 3) wn[i] = 1; wg.setAttribute('normal', new THREE.BufferAttribute(wn, 3));
    const wm = new THREE.Mesh(wg, M.water); wm.name = 'dc-water'; grp.add(wm); st.tris.water = wa.length / 9; out._water = M.water.map; }
  /* ---------- ground overrides (platforms, floors, plinths): rects in a rotated frame ---------- */
  const PADS = [];   // {cx, cz, c, s, hw, hd, y, y1 (ramp along local z: y at -hd .. y1 at +hd)}
  const pad = (cx, cz, ry, hw, hd, y, y1) => { PADS.push({cx, cz, c: Math.cos(ry), s: Math.sin(ry), hw, hd, y, y1}); };
  const SOL = [];    // collision polygons {p, y0, top}
  const solid = (cx, cz, ry, hw, hd, y0, top) => { const c = Math.cos(ry), s = Math.sin(ry), p = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * c + v * s, cz - u * s + v * c]); SOL.push({p, y0, top}); };
  out.ground = (x, z) => {
    let g = (Math.abs(x) < R && Math.abs(z) < R) ? terr(x, z) : 0, best = null;
    for (const P of PADS) { const dx = x - P.cx, dz = z - P.cz, u = dx * P.c - dz * P.s, v = dx * P.s + dz * P.c;
      if (Math.abs(u) <= P.hw && Math.abs(v) <= P.hd) { const y = P.y1 === undefined ? P.y : P.y + (P.y1 - P.y) * (v + P.hd) / (2 * P.hd); if (best === null || y > best) best = y; } }
    if (best !== null) return best;
    if (g < WL - 0.2 && Math.abs(x) < R && Math.abs(z) < R) g = WL - 0.2;
    return g; };
  const W2L = (cx, cz, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (u, v) => [cx + u * c + v * s, cz - u * s + v * c]; };
  /* ---------- buildings (OSM footprints, one extruded block each, merged per 1 km chunk: walls + roofs) ---------- */
  const PAL = [[[0.55, 0.30, 0.24], [0.62, 0.37, 0.29], [0.49, 0.27, 0.22], [0.66, 0.46, 0.37], [0.72, 0.62, 0.52]], [[0.86, 0.84, 0.78], [0.78, 0.72, 0.62], [0.70, 0.74, 0.76], [0.88, 0.82, 0.66], [0.60, 0.35, 0.28]],
    [[0.80, 0.76, 0.68], [0.74, 0.70, 0.63], [0.85, 0.82, 0.75], [0.70, 0.66, 0.60]], [[0.46, 0.53, 0.59], [0.39, 0.46, 0.53], [0.55, 0.60, 0.64]], [[0.91, 0.89, 0.84], [0.86, 0.84, 0.79]], [[0.62, 0.62, 0.60], [0.55, 0.55, 0.54]]];
  const winT = K.ctex(LITE ? 64 : 128, LITE ? 64 : 128, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a5058'; g.fillRect(w * 0.26, h * 0.24, w * 0.48, h * 0.5); g.fillStyle = '#d8d8d8'; g.fillRect(0, h * 0.9, w, h * 0.1); });
  winT.anisotropy = LITE ? 2 : 4;
  const wallMat = lamb({map: winT, vertexColors: true}), roofMat = lamb({vertexColors: true});
  const EXCL = [[...loc(38.88927, -77.05018), 70], [...loc(38.88140, -77.03650), 70], [...loc(38.88986, -77.00905), 150], [...loc(38.89768, -77.03655), 55], [...loc(38.889484, -77.035278), 60]];
  const CH = 1000, chunks = new Map(); let nb = 0, btris = 0;
  { const dv = new DataView(bb), n = dv.getUint32(0, true); let o = 4; const rnd = K.rnd(77);
    for (let i = 0; i < n; i++) {
      const np = dv.getUint8(o), cl = dv.getUint8(o + 1), h = dv.getInt16(o + 2, true) / 10, mh = dv.getInt16(o + 4, true) / 10, rr = dv.getUint8(o + 8), rg = dv.getUint8(o + 9), rb2 = dv.getUint8(o + 10); o += 12;
      let P = []; for (let k = 0; k < np; k++) { P.push([dv.getInt16(o, true) / 2, dv.getInt16(o + 2, true) / 2]); o += 4; }
      if (K.area(P) < 0) P = P.reverse();   // ccw in (x, z): outward normal (dz, -dx)
      let gmin = 1e9, cx = 0, cz = 0; for (const p of P) { gmin = Math.min(gmin, terr(p[0], p[1])); cx += p[0]; cz += p[1]; } cx /= np; cz /= np;
      { const dx = cx - 2508.2, dz = cz + 842.7, cu = Math.cos(-0.2884), su = Math.sin(-0.2884), u = dx * cu - dz * su, v = dx * su + dz * cu; if (Math.abs(u) < 112 && v > -440 && v < 112) continue; }   // Union Station is built by hand
      { let hit = false; for (const e of EXCL) if (Math.hypot(cx - e[0], cz - e[1]) < e[2]) { hit = true; break; } if (hit) continue; }   // hand-built landmarks
      const top = gmin + h, base = mh > 0 ? gmin + mh : gmin - 2;
      const key = Math.floor(cx / CH) + ',' + Math.floor(cz / CH); let C = chunks.get(key);
      if (!C) { C = {wp: [], wn: [], wu: [], wc: [], rp: [], rc: [], cx: (Math.floor(cx / CH) + 0.5) * CH, cz: (Math.floor(cz / CH) + 0.5) * CH, top: 0}; chunks.set(key, C); }
      C.top = Math.max(C.top, top);
      const pal = PAL[cl] || PAL[2], wc = pal[(rnd() * pal.length) | 0], k2 = 0.9 + rnd() * 0.18, col = [wc[0] * k2, wc[1] * k2, wc[2] * k2].map(v => Math.pow(Math.min(1, v), 2.2));
      let u = 0;
      for (let k = 0; k < np; k++) { const a = P[k], b = P[(k + 1) % np], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        const q = [[a[0], base, a[1], u, base - gmin], [b[0], base, b[1], u + L, base - gmin], [b[0], top, b[1], u + L, h], [a[0], top, a[1], u, h]];
        for (const t of [0, 2, 1, 0, 3, 2]) { C.wp.push(q[t][0], q[t][1], q[t][2]); C.wn.push(nx, 0, nz); C.wu.push(q[t][3] / 3.6, q[t][4] / 3.3); C.wc.push(col[0], col[1], col[2]); } u += L; btris += 2; }
      // roof colour: the satellite pixel over the roof, pulled toward a neutral grey
      const rc = [rr, rg, rb2].map(v => Math.pow(Math.min(1, (v / 255) * 0.55 + 0.30), 2.2));
      const tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []);
      for (const t of tri) for (const kk of [t[0], t[2], t[1]]) { C.rp.push(P[kk][0], top, P[kk][1]); C.rc.push(rc[0], rc[1], rc[2]); } btris += tri.length;
      SOL.push({p: P, y0: base, top: top + 1}); nb++;
    }
    for (const C of chunks.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(C.wp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(C.wn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(C.wu, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C.wc, 3));
      const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(C.rp, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(C.rc, 3));
      const rn = new Float32Array(C.rp.length); for (let i = 1; i < rn.length; i += 3) rn[i] = 1; r.setAttribute('normal', new THREE.BufferAttribute(rn, 3));
      const cg = new THREE.Group(); cg.name = 'dc-chunk'; cg.add(new THREE.Mesh(g, wallMat), new THREE.Mesh(r, roofMat)); grp.add(cg); C.g = cg; C.wp = C.wn = C.wu = C.wc = C.rp = C.rc = null; }
    st.tris.buildings = btris; st.buildings = nb; }
  /* ---------- landmark kit: geometry bags per material, instanced columns ---------- */
  const BAG = {}, COLS = {}; let SCOPE = 'dc'; const SG = {fr: new THREE.Group(), ride: new THREE.Group()}; SG.fr.name = 'dc-fallriver'; SG.ride.name = 'dc-ride'; grp.add(SG.fr, SG.ride);
  const bag = (m, g) => { const k = SCOPE + '|' + m; (BAG[k] = BAG[k] || []).push(g); return g; };
  const T = (g, cx, cy, cz, ry) => { if (ry) g.rotateY(ry); g.translate(cx, cy, cz); return g; };
  const bx = (w, h, d, x, y, z) => K.box(w, h, d, x, y, z);   // y = bottom
  const cyl = (rt, rb, h, seg, x, y, z, open) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open); g.translate(x, y + h / 2, z); return g; };
  const dome = (r, h, seg, x, y, z, ring) => { const pts = []; const N = HI ? 12 : 7; for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.01, r * Math.cos(t)), h * Math.sin(t))); }
    const g = new THREE.LatheGeometry(pts, seg); g.translate(x, y, z); return g; };
  const prismTri = (w, h, d) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); return g; };
  const pedi = (w, h, d, x, y, z, alongX) => { const g = prismTri(w, h, d); if (alongX) g.rotateY(Math.PI / 2); g.translate(x, y, z); return g; };
  const steps = (w, n, rise, run, x, y, z, dir) => { const L = []; for (let i = 0; i < n; i++) L.push(bx(w, rise * (n - i), run, x, y, z + (dir || 1) * (i + 0.5) * run)); return K.merge(L); };
  const ext = (P, y0, h, su, sv) => { const g = K.prism(P, y0, h, {su: su || 4, sv: sv || 4}); return g; };   // OSM footprint walls
  const capP = (P, y) => K.cap(P, y, 6);
  // columns: instanced unit column (shaft + base + capital), per material
  const colG = (() => { const sh = new THREE.CylinderGeometry(1, 1.1, 1, SEG, 1, true); sh.translate(0, 0.5, 0); const b = new THREE.BoxGeometry(2.5, 0.05, 2.5); b.translate(0, 0.025, 0); const c = new THREE.BoxGeometry(2.6, 0.06, 2.6); c.translate(0, 0.97, 0); return K.merge([sh, b, c]); })();
  const col = (m, x, y, z, r, h) => { const k = SCOPE + '|' + m; (COLS[k] = COLS[k] || []).push([x, y, z, r, h]); };
  const colsW = (m, f, list) => list.forEach(([u, v, y, r, h]) => { const p = f(u, v); col(m, p[0], y, p[1], r, h); });
  // all landmark parts are built in a local frame (front = +z) then turned by ry and moved to (cx, cy, cz)
  const LM = {};
  const frame = (name, cx, cz, ry, y) => { const cy = y === undefined ? terr(cx, cz) : y; const f = W2L(cx, cz, ry); const F = {cx, cz, ry, cy, f, add: (m, g) => bag(m, T(g, cx, cy, cz, ry)),
      col: (m, u, y2, v, r, h) => { const p = f(u, v); col(m, p[0], cy + y2, p[1], r, h); }, pad: (u, v, hw, hd, y2, y3) => { const p = f(u, v); pad(p[0], p[1], ry, hw, hd, cy + y2, y3 === undefined ? undefined : cy + y3); },
      solid: (u, v, hw, hd, y2, top) => { const p = f(u, v); solid(p[0], p[1], ry, hw, hd, cy + y2, cy + top); }, w: (u, v) => f(u, v)}; LM[name] = F; return F; };
  const fpCentre = P => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };
  const fpBox = P => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return {x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2}; };
  const FP = EX.fp || {};

  /* ---------- United States Capitol (east front +z = east; local x = north) ---------- */
  { const c = loc(38.88986, -77.00905), F = frame('capitol', c[0], c[1], Math.PI / 2, terr(c[0] + 60, c[1]));
    const fa = FAC.marble;
    F.add('fmarble', ext([[-50, -40], [50, -40], [50, 35], [-50, 35]], -10, 36, 4.6, 4.2)); F.add('marble', capP([[-50, -40], [50, -40], [50, 35], [-50, 35]], 26));
    for (const sx of [-1, 1]) { F.add('fmarble', ext([[sx * 50, -12], [sx * 62, -12], [sx * 62, 25], [sx * 50, 25]].map(p => sx < 0 ? p : p), -10, 32, 4.6, 4.2)); F.add('marble', capP([[50 * sx, -12], [62 * sx, -12], [62 * sx, 25], [50 * sx, 25]], 22));
      const W = [[62 * sx, -35], [114 * sx, -35], [114 * sx, 30], [62 * sx, 30]]; F.add('fmarble', ext(W, -10, 32, 4.6, 4.2)); F.add('marble', capP(W, 22));
      F.add('marble', bx(52, 1.4, 65, 88 * sx, 22, -2.5));   // balustrade band
      // wing east porticoes: 8 columns + pediment
      for (let i = 0; i < 8; i++) F.col('cmarble', 88 * sx - 17.5 + i * 5, 8, 37, 0.75, 11);
      F.add('marble', bx(40, 2.2, 5, 88 * sx, 19, 37)); F.add('marble', pedi(40, 6, 5, 88 * sx, 21.2, 37)); F.add('marble', bx(40, 8, 8, 88 * sx, 0, 36)); F.add('marble', steps(30, 8, 1, 1.3, 88 * sx, 0, 40, 1));
      F.solid(88 * sx, -2.5, 26, 32.5, -10, 30); F.solid(56 * sx, 6.5, 6, 18.5, -10, 30); }
    F.solid(0, -2.5, 50, 37.5, -10, 30);
    // central east portico: 12 columns, pediment, the great steps
    for (let i = 0; i < 12; i++) F.col('cmarble', -27.5 + i * 5, 8, 44, 0.8, 12.5); for (let i = 0; i < 6; i++) F.col('cmarble', -12.5 + i * 5, 8, 39, 0.8, 12.5);
    F.add('marble', bx(60, 9, 12, 0, 0, 41)); F.add('marble', bx(60, 2.5, 10, 0, 20.5, 41)); F.add('marble', pedi(46, 7, 8, 0, 23, 42)); F.add('marble', steps(40, 8, 1.1, 1.6, 0, 0, 47, 1));
    // west front: centre projection and the terraces down Capitol Hill
    F.add('fmarble', ext([[-35, -62], [35, -62], [35, -40], [-35, -40]], -14, 36, 4.6, 4.2)); F.add('marble', capP([[-35, -62], [35, -62], [35, -40], [-35, -40]], 22));
    for (let i = 0; i < 10; i++) F.col('cmarble', -22.5 + i * 5, 9, -64, 0.7, 11);
    const ty = terr(c[0] - 130, c[1]) - F.cy; F.add('farch', ext([[-75, -102], [75, -102], [75, -62], [-75, -62]], ty - 1, 9 - ty, 4.6, 4.2)); F.add('granite', capP([[-75, -102], [75, -102], [75, -62], [-75, -62]], 8)); F.add('marble', bx(150, 1.1, 1, 0, 8, -102)); F.add('farch', ext([[-55, -127], [55, -127], [55, -97], [-55, -97]], ty - 1, 5 - ty, 4.6, 4.2)); F.add('granite', capP([[-55, -127], [55, -127], [55, -97], [-55, -97]], 4)); F.add('marble', bx(110, 1.0, 0.8, 0, 4, -127)); F.solid(0, -82, 75, 20, ty - 1, 7); F.pad(0, -82, 75, 20, 7.2); F.pad(0, -112, 55, 15, 3.2);
    F.add('marble', steps(30, 12, 0.6, 1.2, 0, ty, -128, -1));
    // rotunda, peristyle, attic, dome, lantern, Statue of Freedom
    F.add('marble', cyl(22.5, 23.5, 4, 24, 0, 26, -2)); F.add('marble', cyl(19, 19, 11.5, 24, 0, 30, -2));
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; F.col('cmarble', Math.sin(a) * 21.4, 30, -2 + Math.cos(a) * 21.4, 0.62, 9.5); }
    F.add('marble', cyl(22.6, 22.6, 2.2, 36, 0, 39.5, -2)); F.add('fmarble', cyl(17.6, 17.6, 7, 24, 0, 41.7, -2, true)); F.add('marble', cyl(18.2, 18.2, 1, 24, 0, 48.4, -2));
    F.add('marble', dome(17.2, 20.5, HI ? 32 : 16, 0, 49.2, -2)); F.add('marble', cyl(4.2, 4.6, 1.2, 12, 0, 68.6, -2));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; F.col('cmarble', Math.sin(a) * 3.6, 69.8, -2 + Math.cos(a) * 3.6, 0.22, 4.6); }
    F.add('marble', cyl(3.0, 3.0, 4.6, 12, 0, 69.8, -2)); F.add('marble', cyl(4.0, 4.0, 0.8, 12, 0, 74.4, -2)); F.add('marble', dome(3.9, 2.6, 12, 0, 75.2, -2));
    F.add('bronze', cyl(0.9, 1.2, 2.6, 8, 0, 77.6, -2)); F.add('bronze', cyl(0.55, 0.9, 5.6, 8, 0, 80.2, -2)); F.add('bronze', K.xform(new THREE.SphereGeometry(0.5, 8, 6), 0, 86.2, -2));
    F.pad(0, 41, 30, 8, 9); F.pad(0, 53.4, 20, 6.4, 8.8, 0.2);
    // Capitol grounds: east plaza paving
    F.add('paving', capP([[-110, 52], [110, 52], [110, 140], [-110, 140]], terr(c[0] + 100, c[1]) - F.cy + 0.15)); }

  /* ---------- the White House (north front +z = north) ---------- */
  { const P = FP.wh; const c = P ? fpCentre(P) : loc(38.89768, -77.03653); const F = frame('whitehouse', c[0], c[1], Math.PI);
    const B = [[-26, -13], [26, -13], [26, 13], [-26, 13]]; F.add('fwh', ext(B, -4, 21, 4.3, 4.4)); F.add('white', capP(B, 17)); F.add('white', bx(53, 1.2, 27, 0, 17, 0)); F.add('slate', pedi(26, 3, 51, 0, 18.2, 0, true));
    F.solid(0, 0, 26, 13, -4, 21);
    for (const u of [-9, -3, 3, 9]) F.col('cwhite', u, 0.6, 21, 0.62, 11.5); for (const u of [-9, 9]) F.col('cwhite', u, 0.6, 16, 0.62, 11.5);
    F.add('white', bx(22, 0.6, 9, 0, 0, 17.5)); F.add('white', bx(22, 2, 9, 0, 12.1, 17.5)); F.add('white', pedi(22, 3.6, 9, 0, 14.1, 17.5)); F.pad(0, 17.5, 11, 4.5, 0.6);
    // south portico: bowed, six columns, Truman balcony
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i + 0.5) / 6 * Math.PI; F.col('cwhite', Math.sin(a) * 9, -3.5, -13 - Math.cos(a) * 9, 0.6, 15.6); }
    F.add('white', T(new THREE.CylinderGeometry(10, 10, 0.4, 16, 1, false, Math.PI / 2, Math.PI), 0, 4.2, -13)); F.add('white', T(new THREE.CylinderGeometry(10, 10, 1.6, 16, 1, false, Math.PI / 2, Math.PI), 0, 12.9, -13));
    F.add('fwh', ext([[26, -20], [80, -20], [80, 12], [26, 12]], -4, 11, 4.3, 4.4)); F.add('white', capP([[26, -20], [80, -20], [80, 12], [26, 12]], 7)); F.solid(53, -4, 27, 16, -4, 7);
    F.add('fwh', ext([[-72, -10], [-26, -10], [-26, 10], [-72, 10]], -4, 10, 4.3, 4.4)); F.add('white', capP([[-72, -10], [-26, -10], [-26, 10], [-72, 10]], 6)); F.solid(-49, 0, 23, 10, -4, 6);
    // north lawn fountain + the fence line
    F.add('white', cyl(5, 5.2, 0.6, 20, 0, 0, 62)); F.add('water', cyl(4.6, 4.6, 0.05, 20, 0, 0.6, 62)); }

  /* ---------- Washington Monument (local origin) ---------- */
  { const F = frame('monument', 0, 0, Math.PI / 4); const y0 = F.cy;
    F.add('marble', cyl(10.59, 11.95, 46, 4, 0, -2, 0)); F.add('wmon', cyl(7.42, 10.59, 108.4, 4, 0, 44, 0)); F.add('wmon', K.xform(new THREE.ConeGeometry(7.42, 16.9, 4, 1), 0, 152.4 + 8.45, 0));
    F.solid(0, 0, 8.4, 8.4, -2, 170);
    F.add('paving', cyl(26, 27, 1.0, 32, 0, -0.6, 0)); F.pad(0, 0, 18, 18, 0.4);
    for (let i = 0; i < (LITE ? 16 : 50); i++) { const a = i / (LITE ? 16 : 50) * Math.PI * 2; const x = Math.sin(a) * 38, z = Math.cos(a) * 38; F.add('steel', cyl(0.06, 0.08, 9, 5, x, terr(x, z) - y0, z)); }
    const flagT = K.ctex(64, 40, (g, w, h) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); });
    const fg = []; for (let i = 0; i < (LITE ? 16 : 50); i++) { const a = i / (LITE ? 16 : 50) * Math.PI * 2; const x = Math.sin(a) * 38, z = Math.cos(a) * 38; const p = new THREE.PlaneGeometry(2.2, 1.2); p.translate(1.1, 0, 0); p.rotateY(Math.PI / 2 - a + Math.PI / 4); p.translate(x, terr(x, z) - y0 + 8.2, z); fg.push(p); }
    const fm = new THREE.Mesh(T(K.merge(fg), 0, y0, 0, Math.PI / 4), lamb({map: flagT, side: THREE.DoubleSide})); grp.add(fm); }

  /* ---------- Lincoln Memorial (front +z = east, local x = north-south) ---------- */
  { const P = FP.lincoln; const c = P ? fpCentre(P) : loc(38.88927, -77.05018); const F = frame('lincoln', c[0], c[1], Math.PI / 2);
    F.add('granite', bx(84, 6, 66, 0, -4, 0)); F.add('granite', steps(46, 8, 0.75, 1.5, 0, -4, 33, 1)); F.pad(0, 0, 42, 33, 2); F.pad(0, 39, 23, 6, 2, -4);
    F.add('marble', bx(60, 3, 38, 0, 2, 0)); F.add('marble', steps(40, 4, 0.75, 1.3, 0, 2, 19, 1)); F.pad(0, 0, 30, 19, 5); F.pad(0, 21.6, 20, 2.6, 5, 2);
    const ux = i => -26.5 + i * (53 / 11), vz = i => -16.5 + i * (33 / 7);
    for (let i = 0; i < 12; i++) { F.col('cmarble', ux(i), 5, 16.5, 1.1, 13.4); F.col('cmarble', ux(i), 5, -16.5, 1.1, 13.4); }
    for (let i = 1; i < 7; i++) { F.col('cmarble', -26.5, 5, vz(i), 1.1, 13.4); F.col('cmarble', 26.5, 5, vz(i), 1.1, 13.4); }
    F.add('marble', bx(58, 3.4, 37, 0, 18.4, 0)); F.add('marble', bx(50, 5.4, 28, 0, 21.8, 0)); F.add('marble', bx(51, 0.6, 29, 0, 27.2, 0));
    // cella walls with the open east front, so the statue shows
    F.add('marble', bx(44, 13.4, 1.2, 0, 5, -11)); F.add('marble', bx(1.2, 13.4, 22, -22, 5, 0)); F.add('marble', bx(1.2, 13.4, 22, 22, 5, 0)); F.add('marble', bx(16, 13.4, 1.2, -14, 5, 11)); F.add('marble', bx(16, 13.4, 1.2, 14, 5, 11));
    F.add('marble', bx(44, 0.6, 22, 0, 18, 0));
    F.solid(0, -11, 22, 0.6, 5, 18.4); F.solid(-22, 0, 0.6, 11, 5, 18.4); F.solid(22, 0, 0.6, 11, 5, 18.4); F.solid(-14, 11, 8, 0.6, 5, 18.4); F.solid(14, 11, 8, 0.6, 5, 18.4);
    // the seated Lincoln (Daniel Chester French), white Georgia marble, on its pedestal
    F.add('marble', bx(5, 3, 4, 0, 5, -7)); F.add('marble', bx(4.6, 3.2, 3.4, 0, 8, -7.4)); F.add('marble', bx(4.4, 3.6, 0.9, 0, 8, -9)); F.add('marble', bx(2.6, 2.6, 2.2, 0, 11, -7.6));
    F.add('marble', bx(1.2, 1.4, 3, -1.2, 9.6, -5.6)); F.add('marble', bx(1.2, 1.4, 3, 1.2, 9.6, -5.6)); F.add('marble', bx(0.9, 3, 0.9, -1.2, 6.8, -4.4)); F.add('marble', bx(0.9, 3, 0.9, 1.2, 6.8, -4.4));
    F.add('marble', K.xform(new THREE.SphereGeometry(0.75, 10, 8), 0, 14.1, -7.4)); F.solid(0, -7, 2.5, 2, 5, 15);
    st.lincolnF = F; }

  /* ---------- Thomas Jefferson Memorial (front +z = north, toward the Tidal Basin) ---------- */
  { const c = loc(38.88140, -77.03650); const F = frame('jefferson', c[0], c[1], Math.PI);
    F.add('granite', cyl(44, 46, 2, 40, 0, -1, 0)); F.add('marble', cyl(31, 33, 2, 40, 0, 1, 0)); F.add('marble', cyl(27, 28, 3, 40, 0, 3, 0)); F.pad(0, 0, 28, 28, 6);
    F.add('marble', steps(34, 6, 0.6, 1.4, 0, 1, 33, 1)); F.pad(0, 37.2, 17, 4.2, 6, 1);
    for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * Math.PI * 2; F.col('cmarble', Math.sin(a) * 24, 6, Math.cos(a) * 24, 0.72, 12.6); }
    F.add('marble', cyl(25.6, 25.6, 3.2, 40, 0, 18.6, 0, true)); F.add('marble', cyl(20.5, 20.5, 12.6, 32, 0, 6, 0, true)); F.add('marble', cyl(25.6, 25.6, 0.4, 40, 0, 21.4, 0)); F.add('marble', cyl(23, 24, 2.4, 40, 0, 21.8, 0));
    F.add('marble', dome(22.5, 14.8, HI ? 40 : 18, 0, 24.2, 0));
    for (let i = 0; i < 8; i++) F.col('cmarble', -14 + i * 4, 6, 32, 0.72, 12.6); for (const u of [-14, 14]) for (const v of [28, 24.5]) F.col('cmarble', u, 6, v, 0.72, 12.6);
    F.add('marble', bx(32, 3.2, 10, 0, 18.6, 29)); F.add('marble', pedi(32, 5.6, 10, 0, 21.8, 29)); F.add('marble', bx(32, 6, 10, 0, 0, 29));
    F.add('bronze', bx(1.8, 1.8, 1.8, 0, 6, 0)); F.add('bronze', cyl(0.55, 0.85, 4.6, 8, 0, 7.8, 0)); F.add('bronze', K.xform(new THREE.SphereGeometry(0.35, 8, 6), 0, 12.7, 0)); F.solid(0, 0, 1, 1, 6, 12); }
  /* ---------- footprint-based museums and courts (real OSM outlines, stone, modelled domes and porticoes) ---------- */
  const fpExt = (key, P, h, roofKey, extraDown) => { if (!P) return null; let g0 = 1e9; for (const p of P) g0 = Math.min(g0, terr(p[0], p[1])); bag(key, K.prism(P, g0 - (extraDown || 2), h + (extraDown || 2), {su: 4.4, sv: 4.2})); bag(roofKey || 'slate', K.cap(P, g0 + h, 6)); SOL.push({p: P, y0: g0 - 2, top: g0 + h + 1}); return {g0, b: fpBox(P)}; };
  // National Museum of Natural History: granite, octagonal rotunda + dome, south portico on the Mall
  { const r = fpExt('fgranite', FP.nmnh, 24, 'granite'); if (r) { const b = r.b, F = frame('nmnh', b.cx, b.z1, 0, r.g0);
      F.add('granite', cyl(17.5, 17.5, 9, 8, 0, 24, -36)); F.add('slate', dome(17, 13, 16, 0, 33, -36)); F.add('granite', cyl(2.5, 2.5, 3, 8, 0, 45.5, -36));
      for (let i = 0; i < 6; i++) F.col('cgranite', -12.5 + i * 5, 3, 4, 0.75, 14); F.add('granite', bx(32, 3, 8, 0, 17, 3)); F.add('granite', pedi(32, 5, 8, 0, 20, 3)); F.add('granite', bx(32, 3, 9, 0, 0, 3)); F.add('granite', steps(26, 4, 0.75, 1.2, 0, 0, 7.5, 1)); } }
  // National Gallery of Art (West Building): pink Tennessee marble, central dome, Mall portico
  { const r = fpExt('fpink', FP.nga, 21, 'pink'); if (r) { const b = r.b, F = frame('nga', b.cx, b.z1, 0, r.g0);
      F.add('pink', cyl(15, 15, 6, 24, 0, 21, -48)); F.add('pink', dome(15, 9, 24, 0, 27, -48)); F.add('pink', cyl(3, 3, 2.5, 12, 0, 35.6, -48));
      for (let i = 0; i < 6; i++) F.col('cpink', -12.5 + i * 5, 4, 5, 0.75, 12.5); F.add('pink', bx(32, 3, 8, 0, 16.5, 4)); F.add('pink', pedi(32, 4.5, 8, 0, 19.5, 4)); F.add('pink', bx(32, 4, 9, 0, 0, 4)); F.add('pink', steps(26, 5, 0.8, 1.2, 0, 0, 8.5, 1)); } }
  fpExt('fpink', FP.nasm, 25, 'pink');   // National Air and Space Museum (Tennessee marble blocks, glass bays)
  // Smithsonian Institution Building ("the Castle"): red Seneca sandstone, towers with pyramid roofs
  { const r = fpExt('fsand', FP.castle, 16, 'slate'); if (r) { const b = r.b, cx = b.cx, cz = (b.z0 + b.z1) / 2, F = frame('castle', cx, cz, 0, r.g0);
      F.add('slate', pedi(19, 7, b.x1 - b.x0 - 24, 0, 16, 0, true));
      for (const [u, v, w, h, oct] of [[0, -(b.z1 - b.z0) / 2 + 4, 9, 44, 0], [-24, -(b.z1 - b.z0) / 2 + 5, 7, 34, 1], [26, -(b.z1 - b.z0) / 2 + 4, 6, 30, 0], [-(b.x1 - b.x0) / 2 + 6, 0, 8, 24, 0], [(b.x1 - b.x0) / 2 - 6, 0, 9, 26, 0], [10, (b.z1 - b.z0) / 2 - 4, 7, 27, 1]]) {
        F.add('fsand', oct ? cyl(w / 2, w / 2, h, 8, u, -2, v) : ext([[u - w / 2, v - w / 2], [u + w / 2, v - w / 2], [u + w / 2, v + w / 2], [u - w / 2, v + w / 2]], -2, h + 2, 3.2, 4));
        F.add('slate', T(new THREE.ConeGeometry(w * (oct ? 0.55 : 0.75), w * 1.1, oct ? 8 : 4), u, h + w * 0.55, v, oct ? 0 : Math.PI / 4)); } } }
  // Library of Congress, Thomas Jefferson Building: granite, copper-green dome with the gilded Torch of Learning (front west)
  { const r = fpExt('flime', FP.loc, 22, 'slate'); if (r) { const b = r.b, F = frame('loc', b.cx, (b.z0 + b.z1) / 2, -Math.PI / 2, r.g0);
      F.add('lime', cyl(17, 18, 11, 8, 0, 22, 0)); F.add('copper', dome(16.5, 15, 24, 0, 33, 0)); F.add('copper', cyl(3, 3.6, 5, 8, 0, 47.4, 0)); F.add('copper', dome(3, 2.6, 8, 0, 52.4, 0)); F.add('gold', K.xform(new THREE.ConeGeometry(0.9, 4.4, 8), 0, 57, 0));
      const fz = (b.x1 - b.x0) / 2; for (let i = 0; i < 8; i++) F.col('clime', -21 + i * 6, 9, fz + 1.5, 0.6, 10); F.add('lime', bx(48, 9, 8, 0, 0, fz - 1)); F.add('lime', pedi(30, 4, 6, 0, 22, fz - 2)); F.add('lime', steps(20, 9, 1, 1.4, 0, 0, fz + 3.5, 1)); } }
  // Supreme Court: marble temple on its plaza, 16 Corinthian columns in two rows, pediment (front west)
  { const P = FP.scotus; const c = P ? fpBox(P) : null; if (c) { const g0 = Math.min(...P.map(p => terr(p[0], p[1]))); bag('fmarble', K.prism(P, g0 - 2, 22, {su: 4.4, sv: 4.2})); bag('marble', K.cap(P, g0 + 20, 6)); SOL.push({p: P, y0: g0 - 2, top: g0 + 21});
      const F = frame('scotus', c.cx, c.cz, -Math.PI / 2, g0); const fz = (c.x1 - c.x0) / 2;
      F.add('fmarble', ext([[-23, -40], [23, -40], [23, fz - 6], [-23, fz - 6]], 0, 28, 4.4, 4.2)); F.add('marble', pedi(46, 6, fz + 34, 0, 28, (fz - 40) / 2 - 3, false));
      F.add('marble', bx(46, 6, 14, 0, 0, fz)); for (let i = 0; i < 8; i++) { F.col('cmarble', -19.25 + i * 5.5, 6, fz + 4, 0.8, 10); F.col('cmarble', -19.25 + i * 5.5, 6, fz - 1.5, 0.8, 10); }
      F.add('marble', bx(46, 3.2, 10, 0, 16, fz + 1.5)); F.add('marble', pedi(46, 6, 10, 0, 19.2, fz + 1.5)); F.add('marble', steps(30, 8, 0.75, 1.3, 0, 0, fz + 7, 1)); F.pad(0, fz + 1, 23, 6, 6); F.pad(0, fz + 12.2, 15, 5.2, 6, 0.1);
      F.add('paving', capP([[-50, fz + 17], [50, fz + 17], [50, fz + 60], [-50, fz + 60]], 0.12)); } }
  /* ---------- the Pentagon: five concentric rings, light wells, central courtyard ---------- */
  { const P = FP.pent; if (P) { const c = fpCentre(P); let far = 0, fa = 0; for (const p of P) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d > far) { far = d; fa = Math.atan2(p[1] - c[1], p[0] - c[0]); } }
      const g0 = terr(c[0], c[1]); const pent = r => { const o = []; for (let i = 0; i < 5; i++) { const a = fa + i * Math.PI * 2 / 5; o.push(new THREE.Vector2(c[0] + Math.cos(a) * r, -(c[1] + Math.sin(a) * r))); } return o; };
      const pentWall = lamb({map: (() => { const t = FAC.lime.map.clone(); t.needsUpdate = true; t.repeat.set(1 / 4.4, 1 / 4.2); return t; })()}); const rings = [[1.0, 0.905], [0.86, 0.765], [0.72, 0.625], [0.58, 0.485], [0.44, 0.37]];
      for (const [ro, ri] of rings) { const s = new THREE.Shape(pent(far * ro)); s.holes.push(new THREE.Path(pent(far * ri).reverse())); const h = ro === 1 ? 24 : 22;
        const g = new THREE.ExtrudeGeometry(s, {depth: h + 3, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, g0 - 3, 0); const pm = new THREE.Mesh(g, [M.slate, pentWall]); pm.name = 'dc-pentagon'; grp.add(pm); st.tris.pentagon = (st.tris.pentagon || 0) + (g.index ? g.index.count / 3 : g.attributes.position.count / 3); }
      // ten corridors joining the rings
      for (let i = 0; i < 5; i++) for (const off of [-0.18, 0.18]) { const a = fa + Math.PI / 5 + i * Math.PI * 2 / 5; const r0 = far * 0.4, r1 = far * 0.95; const ca = Math.cos(a), sa = Math.sin(a);
        const pp = [[r0, off * far - 6], [r1, off * far * 2.2 - 6], [r1, off * far * 2.2 + 6], [r0, off * far + 6]].map(([u, v]) => [c[0] + u * ca - v * sa, c[1] + u * sa + v * ca]);
        bag('lime', K.prism(pp, g0 - 1, 21)); bag('slate', K.cap(pp, g0 + 20, 6)); }
      const ip = pent(far * 0.365).map(v => [v.x, -v.y]); bag('grass', K.cap(ip, g0 + 0.15, 6));
      const out5 = pent(far).map(v => [v.x, -v.y]); SOL.push({p: out5, y0: g0 - 3, top: g0 + 25});
      LM.pentagon = {cx: c[0], cz: c[1], cy: g0, far}; } }
  /* ---------- the National Mall: greensward, gravel walks, elm rows; pools; roads ---------- */
  const roads = EX.roads || [];
  const lineFit = name => { const pts = []; roads.forEach(r => { if (r.n === name) r.p.forEach(p => { if (p[0] > 120 && p[0] < 2000) pts.push(p); }); }); if (pts.length < 2) return null;
    let sx = 0, sz = 0, sxx = 0, sxz = 0; for (const p of pts) { sx += p[0]; sz += p[1]; sxx += p[0] * p[0]; sxz += p[0] * p[1]; } const n = pts.length, b = (n * sxz - sx * sz) / (n * sxx - sx * sx || 1), a = (sz - b * sx) / n; return x => a + b * x; };
  const zM = lineFit('Madison Drive Northwest') || (x => -120), zJ = lineFit('Jefferson Drive Southwest') || (x => 72);
  const drape = (pts, w, yo, key) => { const g = K.ribbon(pts, w, (x, z) => terr(x, z), {y: yo, su: 6}); bag(key, g); return g; };
  const sub = (P, step) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } o.push(P[P.length - 1]); return o; };
  { const X0 = 175, X1 = 1960, N = Math.ceil((X1 - X0) / 25);
    // greensward as a draped strip (cells 25 m) between the walks
    const a = [], b = []; for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N; a.push([x, (zM(x) + 46 + zJ(x) - 46) / 2]); }
    const wid = x => (zJ(x) - 46) - (zM(x) + 46); const lw = wid((X0 + X1) / 2);
    drape(a, lw, 0.1, 'grass');
    for (const side of [-1, 1]) { const w = []; for (let i = 0; i <= N; i++) { const x = X0 + (X1 - X0) * i / N; w.push([x, side < 0 ? zM(x) + 40 : zJ(x) - 40]); } drape(w, 11, 0.12, 'gravel'); }
    st.mall = {zM: zM(1000), zJ: zJ(1000)}; }
  // pools: coping + water just below the rim
  for (const pl of (EX.pools || [])) { const P = pl.p; if (P.length < 3) continue; const c = fpCentre(P); const g0 = terr(c[0], c[1]);
    bag('granite', K.prism(P, g0 - 0.5, 1.0, {su: 2, sv: 1})); bag('water', K.cap(P, g0 + 0.32, 20)); }
  // roads (OSM centre lines, draped; bridges level between their ends)
  { const RW = {1: 22, 2: 17, 3: 13, 4: 11, 5: 8, 6: 8}; const keep = r => HI ? true : QUEST ? (r.c <= 4 && Math.hypot(r.p[0][0] - 600, r.p[0][1] + 300) < 2400) || r.c <= 2 : r.c <= 2 && Math.hypot(r.p[0][0] - 600, r.p[0][1] + 300) < 1800;
    const L = []; let rt = 0;
    for (const r of roads) { if (!keep(r) || r.n === 'Arlington Memorial Bridge' || r.c > 6) continue; const P = sub(r.p, 25); if (P.length < 2) continue; const w = RW[r.c] || 8;
      let hy = (x, z) => terr(x, z);
      if (r.br) { const ya = Math.max(terr(P[0][0], P[0][1]), WL + 6), yb = Math.max(terr(P[P.length - 1][0], P[P.length - 1][1]), WL + 6), x0 = P[0][0], z0 = P[0][1], tot = Math.hypot(P[P.length - 1][0] - x0, P[P.length - 1][1] - z0) || 1;
        hy = (x, z) => ya + (yb - ya) * Math.min(1, Math.hypot(x - x0, z - z0) / tot); }
      const g = K.ribbon(P, w, hy, {y: r.br ? 0.6 : 0.14, su: 8}); L.push(g); rt += g.attributes.position.count / 3; }
    if (L.length) { const m = new THREE.Mesh(K.merge(L), M.road); m.name = 'dc-roads'; grp.add(m); } st.tris.roads = rt; }
  /* ---------- trees: billboard impostors (two crossed cards + a top card), OSM street trees, Mall elms, Tidal Basin cherries ---------- */
  const TREES = [];   // [x, z, scale, kind 0 green / 1 cherry / 2 dark]
  { const near = (x, z) => { for (const r of roads) { if (r.c > 6) continue; const p = r.p; if (Math.abs(p[0][0] - x) > 900 || Math.abs(p[0][1] - z) > 900) continue; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 9) return true; } } return false; };
    for (let x = 190; x < 1950; x += 12) for (const dz of [-8, 8, 20, 32]) { const zA = zM(x) + dz, zB = zJ(x) - dz; if (!near(x, zA)) TREES.push([x, zA, 1.15, 0]); if (!near(x, zB)) TREES.push([x, zB, 1.15, 0]); }
    const tb = EX.tidal; if (tb) { const c = fpCentre(tb); const per = sub(tb.concat([tb[0]]), HI ? 9 : 16); per.forEach(p => { const dx = p[0] - c[0], dz = p[1] - c[1], L = Math.hypot(dx, dz) || 1; TREES.push([p[0] + dx / L * 8, p[1] + dz / L * 8, 0.8, 1]); }); }
    // Constitution Gardens / Ellipse / Lafayette groves (OSM street & park trees)
    const osm = (EX.trees || []).slice(); const cap = HI ? 26000 : QUEST ? 4500 : 900;
    if (!HI) osm.sort((a, b) => Math.hypot(a[0] - 600, a[1] + 300) - Math.hypot(b[0] - 600, b[1] + 300));
    for (let i = 0; i < Math.min(cap, osm.length); i++) TREES.push([osm[i][0], osm[i][1], 0.85 + ((i * 7919) % 100) / 220, (i % 7) ? 0 : 2]); }
  const treeTex = K.ctex(128, 128, (g, w, h) => { const r = K.rnd(41); g.clearRect(0, 0, w, h); g.fillStyle = '#5b4632'; g.fillRect(w * 0.47, h * 0.55, w * 0.06, h * 0.45);
    for (let i = 0; i < 170; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * w * 0.36, x = w / 2 + Math.cos(a) * d, y = h * 0.4 + Math.sin(a) * d * 0.85; const v = 0.75 + r() * 0.5; g.fillStyle = 'rgba(' + (200 * v | 0) + ',' + (210 * v | 0) + ',' + (200 * v | 0) + ',0.95)'; g.beginPath(); g.arc(x, y, w * (0.05 + r() * 0.05), 0, 7); g.fill(); } });
  treeTex.wrapS = treeTex.wrapT = THREE.ClampToEdgeWrapping;
  const topTex = K.ctex(64, 64, (g, w, h) => { const r = K.rnd(43); g.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * w * 0.42; const v = 0.75 + r() * 0.5; g.fillStyle = 'rgba(' + (200 * v | 0) + ',' + (210 * v | 0) + ',' + (200 * v | 0) + ',0.95)'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, w * 0.09, 0, 7); g.fill(); } });
  const treeCards = (() => { const a = new THREE.PlaneGeometry(9, 11); a.translate(0, 5.5, 0); const b = a.clone().rotateY(Math.PI / 2); return K.merge([a, b]); })();
  const treeTop = (() => { const t = new THREE.PlaneGeometry(8, 8); t.rotateX(-Math.PI / 2); t.translate(0, 7.2, 0); return t; })();
  const tm1 = lamb({map: treeTex, alphaTest: 0.5, side: THREE.DoubleSide}), tm2 = lamb({map: topTex, alphaTest: 0.5, side: THREE.DoubleSide});
  const TCOL = [[0x6f8f4f, 0x5f8045, 0x7b9a55], [0xf2b8c8, 0xf6c9d4, 0xeeaabf], [0x4c6a38, 0x55703e]];
  const instTrees = (list, name, parent) => { const n = list.length; if (!n) return null; const A = new THREE.InstancedMesh(treeCards, tm1, n), B = new THREE.InstancedMesh(treeTop, tm2, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), cc = new THREE.Color(), r = K.rnd(5);
    list.forEach((t, i) => { q.setFromAxisAngle(up, r() * 3.14); const k = t[2]; m4.compose(v.set(t[0], (Math.abs(t[0]) < R && Math.abs(t[1]) < R ? terr(t[0], t[1]) : 0) - 0.2, t[1]), q, s.set(k, k * (0.85 + r() * 0.3), k)); A.setMatrixAt(i, m4); B.setMatrixAt(i, m4); const L = TCOL[t[3]]; cc.setHex(L[i % L.length]); A.setColorAt(i, cc); B.setColorAt(i, cc); });
    A.name = B.name = name; (parent || grp).add(A, B); return [A, B]; };
  // split into 2 km cells so far groves can be culled
  const TCELL = new Map(); TREES.forEach(t => { const k = Math.floor(t[0] / 2000) + ',' + Math.floor(t[1] / 2000); if (!TCELL.has(k)) TCELL.set(k, []); TCELL.get(k).push(t); });
  const treeCells = []; for (const [k, l] of TCELL) { const [a, b] = k.split(',').map(Number); const ms = instTrees(l, 'dc-trees'); treeCells.push({ms, cx: (a + 0.5) * 2000, cz: (b + 0.5) * 2000}); }
  st.tris.trees = TREES.length * 6; st.trees = TREES.length;
  /* ---------- Arlington: Arlington House, the Memorial Amphitheater, headstones ---------- */
  { const P = FP.ah; const c = P ? fpCentre(P) : loc(38.88219, -77.07365); const F = frame('arlhouse', c[0], c[1], Math.PI / 2);
    F.add('fbuff', ext([[-22, -8], [22, -8], [22, 7], [-22, 7]], -2, 13, 4, 4)); F.add('slate', pedi(16, 4, 44, 0, 11, -0.5, true)); F.solid(0, -0.5, 22, 7.5, -2, 12);
    for (const sx of [-1, 1]) { F.add('fbuff', ext([[sx * 22, -6], [sx * 36, -6], [sx * 36, 5], [sx * 22, 5]].map(p => p), -2, 9, 4, 4)); F.add('slate', capP([[sx * 22, -6], [sx * 36, -6], [sx * 36, 5], [sx * 22, 5]], 7)); }
    for (let i = 0; i < 8; i++) F.col('cbuff', -10.5 + i * 3, 0.6, 15.5, 0.85, 8.6); F.add('buff', bx(23, 0.6, 10, 0, 0, 12)); F.add('buff', bx(23, 1.6, 10, 0, 9.2, 12)); F.add('buff', pedi(23, 4.4, 10, 0, 10.8, 12)); F.pad(0, 12, 11.5, 5, 0.6);
    st.ahF = F; }
  { const c = loc(38.87641, -77.07209), F = frame('amphi', c[0], c[1], Math.PI / 2); const n = HI ? 44 : 26;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; F.col('cmarble', Math.sin(a) * 44, 1, Math.cos(a) * 30, 0.5, 6); }
    F.add('marble', T(new THREE.CylinderGeometry(44.6, 44.6, 1.2, 40, 1, true).scale(1, 1, 30 / 44), 0, 7.6, 0)); F.add('marble', T(new THREE.CylinderGeometry(46, 46, 1, 40).scale(1, 1, 31.5 / 46), 0, 0, 0)); F.pad(0, 0, 30, 20, 1);
    F.add('fmarble', ext([[-16, -40], [16, -40], [16, -28], [-16, -28]], -1, 12, 4.4, 4.2)); F.add('marble', capP([[-16, -40], [16, -40], [16, -28], [-16, -28]], 11));
    F.add('marble', bx(3.4, 1.6, 2.1, 0, 1, 36)); F.add('paving', capP([[-12, 31], [12, 31], [12, 44], [-12, 44]], 1.02)); }
  { const C = EX.cem; const N = HI ? 6500 : QUEST ? 1600 : 0; if (C && N) { const b = fpBox(C), ah = loc(38.88219, -77.07365), am = loc(38.87641, -77.07209), list = [];
      for (let x = b.x0; x < b.x1; x += 3.4) for (let z = b.z0; z < b.z1; z += 6) { if (!K.inPoly(x, z, C)) continue; const d = Math.min(Math.hypot(x - ah[0], z - ah[1]), Math.hypot(x - am[0], z - am[1])); if (d < 70) continue; list.push([x, z, d]); }
      list.sort((p, q) => p[2] - q[2]); const L = list.slice(0, N), g = new THREE.BoxGeometry(0.33, 1.07, 0.1); g.translate(0, 0.42, 0); const im = new THREE.InstancedMesh(g, M.white, L.length), m4 = new THREE.Matrix4();
      L.forEach((p, i) => { m4.makeTranslation(p[0], terr(p[0], p[1]), p[1]); im.setMatrixAt(i, m4); }); im.name = 'dc-headstones'; grp.add(im); st.tris.headstones = L.length * 12; st.headstones = {im, cx: ah[0], cz: ah[1]}; } }
  /* ---------- Arlington Memorial Bridge (granite arches, gilded "Arts of War" at the Lincoln end) ---------- */
  { const pts = []; roads.forEach(r => { if (r.n === 'Arlington Memorial Bridge') r.p.forEach(p => pts.push(p)); });
    let A = loc(38.88792, -77.05432), B = loc(38.88433, -77.06056);
    if (pts.length > 1) { let best = 0; for (const p of pts) for (const q of pts) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > best) { best = d; A = p[0] > q[0] ? p : q; B = p[0] > q[0] ? q : p; } } }
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), y = WL + 7.2; const F = frame('bridge', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, ry, y);
    F.add('granite', bx(27, 1.4, L, 0, -1.4, 0)); F.add('granite', bx(0.6, 1.1, L, -13.2, 0, 0)); F.add('granite', bx(0.6, 1.1, L, 13.2, 0, 0)); F.add('road', bx(19, 0.05, L, 0, 0.01, 0));
    pad(F.cx, F.cz, ry, 13.5, L / 2, y);
    const n = 9, span = L / (n + 1);
    for (let i = 0; i <= n; i++) { const v = -L / 2 + span * (i + 0.5); F.add('granite', bx(28, 9, 6, 0, -9.6 - 0.4, v)); }
    for (let i = 0; i < n; i++) { const v = -L / 2 + span * (i + 1); const g = new THREE.CylinderGeometry(span * 0.42, span * 0.42, 27, 16, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI); g.scale(1, 0.55, 1); g.translate(0, -2.2, v); F.add('granite', g); }
    for (const sx of [-1, 1]) { const v = L / 2 + 30; F.add('granite', bx(7, 6, 10, sx * 22, -WL - 7.2 + terr(...F.w(sx * 22, v)), v)); F.add('gold', bx(3, 5, 6, sx * 22, -WL - 1.2 + terr(...F.w(sx * 22, v)), v)); }
    st.bridgeF = F; st.bridgeL = L; }
  /* ---------- George Washington Masonic National Memorial (Shooter's Hill, Alexandria) ---------- */
  { const P = FP.gwm; const c = P ? fpCentre(P) : loc(38.80736, -77.06612); const F = frame('masonic', c[0], c[1], Math.PI / 2);
    F.add('fgranite', ext([[-30, -24], [30, -24], [30, 20], [-30, 20]], -3, 21, 4.4, 4.2)); F.add('granite', capP([[-30, -24], [30, -24], [30, 20], [-30, 20]], 18));
    for (let i = 0; i < 8; i++) F.col('cgranite', -17.5 + i * 5, 4, 25, 0.8, 12); F.add('granite', bx(40, 4, 10, 0, 0, 23)); F.add('granite', bx(40, 2.6, 8, 0, 16, 24)); F.add('granite', pedi(40, 5.4, 8, 0, 18.6, 24)); F.add('granite', steps(36, 6, 0.67, 1.4, 0, 0, 28, 1));
    F.add('fgranite', ext([[-13, -13], [13, -13], [13, 13], [-13, 13]], 18, 22, 4.4, 4.2)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { F.col('cgranite', -9 + i * 6, 40, s * 11.5, 0.7, 14); F.col('cgranite', s * 11.5, 40, -9 + i * 6, 0.7, 14); }
    F.add('fgranite', ext([[-10, -10], [10, -10], [10, 10], [-10, 10]], 40, 14, 4, 4)); F.add('granite', bx(26, 2.6, 26, 0, 54, 0)); F.add('fgranite', ext([[-8.5, -8.5], [8.5, -8.5], [8.5, 8.5], [-8.5, 8.5]], 56.6, 16, 4, 4));
    F.add('granite', bx(19, 2, 19, 0, 72.6, 0)); F.add('granite', cyl(5, 8.5, 6, 8, 0, 74.6, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; F.col('cgranite', Math.sin(a) * 6.6, 74.6, Math.cos(a) * 6.6, 0.4, 7); }
    F.add('granite', T(new THREE.ConeGeometry(8.6, 16, 4), 0, 89.6, 0, Math.PI / 4)); F.add('granite', bx(1.4, 3, 1.4, 0, 97.6, 0)); F.solid(0, 0, 30, 24, -3, 101); st.gwmF = F; }
  /* ---------- Jones Point: the 1855 lighthouse and the south corner stone of the 1791 District ---------- */
  const STONES = [];   // {x, z, id, name}
  { const SC = ['S', 'W', 'N', 'E'], SIDE = ['SW', 'NW', 'NE', 'SE'];
    for (let s = 0; s < 4; s++) { const a = loc(...CORN[SC[s]]), b = loc(...CORN[SC[(s + 1) % 4]]);
      STONES.push({x: a[0], z: a[1], id: SC[s] === 'S' ? 'South Corner (Jones Point)' : SC[s] === 'W' ? 'West Corner' : SC[s] === 'N' ? 'North Corner' : 'East Corner', corner: 1});
      for (let i = 1; i <= 9; i++) STONES.push({x: a[0] + (b[0] - a[0]) * i / 10, z: a[1] + (b[1] - a[1]) * i / 10, id: SIDE[s] + ' ' + i}); } }
  { const s0 = STONES[0], F = frame('jonespoint', s0.x + 26, s0.z - 18, -Math.PI / 4);
    F.add('white', bx(7, 4.2, 6, 0, 0, 0)); F.add('dark', pedi(7.4, 2, 6.4, 0, 4.2, 0, true)); F.add('dark', cyl(1.3, 1.3, 1.6, 8, 0, 6, 0)); F.add('gold', cyl(1.0, 1.0, 1.2, 8, 0, 6.2, 0)); F.add('dark', K.xform(new THREE.ConeGeometry(1.5, 1.2, 8), 0, 8.2, 0)); F.solid(0, 0, 3.5, 3, 0, 8);
    st.jpF = F; }
  // the 40 stones: sandstone markers with pyramidal tops, DAR iron fences, a light pillar so you can find them from the air
  { const sg = K.merge([K.box(0.6, 0.62, 0.6, 0, -0.1, 0), K.xform(new THREE.ConeGeometry(0.43, 0.25, 4), 0, 0.64, 0, Math.PI / 4)]);
    const fg = K.merge([K.box(0.05, 1.1, 0.05, 1.1, 0, 1.1), K.box(0.05, 1.1, 0.05, -1.1, 0, 1.1), K.box(0.05, 1.1, 0.05, 1.1, 0, -1.1), K.box(0.05, 1.1, 0.05, -1.1, 0, -1.1), K.box(2.25, 0.05, 0.05, 0, 1.0, 1.1), K.box(2.25, 0.05, 0.05, 0, 1.0, -1.1), K.box(0.05, 0.05, 2.25, 1.1, 1.0, 0), K.box(0.05, 0.05, 2.25, -1.1, 1.0, 0), K.box(2.25, 0.05, 0.05, 0, 0.45, 1.1), K.box(2.25, 0.05, 0.05, 0, 0.45, -1.1), K.box(0.05, 0.05, 2.25, 1.1, 0.45, 0), K.box(0.05, 0.05, 2.25, -1.1, 0.45, 0)]);
    const pg = new THREE.CylinderGeometry(0.45, 0.45, 1, 8, 1, true); pg.translate(0, 0.5, 0);
    const si = new THREE.InstancedMesh(sg, lamb({color: 0xc9b79a, map: marbleT}), STONES.length), fi = new THREE.InstancedMesh(fg, M.iron, STONES.length), pi = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({color: 0xffd36b, transparent: true, opacity: 0.45, depthWrite: false, fog: false}), STONES.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    STONES.forEach((S, i) => { const y = Math.max(terr(S.x, S.z), WL + 0.3); S.y = y; q.setFromAxisAngle(up, Math.PI / 4); m4.compose(v.set(S.x, y, S.z), q, s.set(1, 1, 1)); si.setMatrixAt(i, m4); fi.setMatrixAt(i, m4); m4.compose(v.set(S.x, y + 1.5, S.z), q, s.set(S.corner ? 3 : 1.6, S.corner ? 260 : 70, S.corner ? 3 : 1.6)); pi.setMatrixAt(i, m4);
      pad(S.x, S.z, 0, 0.3, 0.3, y + 0.8); });
    si.name = 'dc-stones'; fi.name = 'dc-stone-fences'; pi.name = 'dc-stone-pillars'; pi.renderOrder = 5; grp.add(si, fi, pi); st.stones = STONES.length; out._pillars = pi; }
  // the 1791 boundary lines, draped on the ground (gold band), plus faint lines for today's DC border is left to the satellite ground
  { const L = []; const SC = ['S', 'W', 'N', 'E']; for (let s = 0; s < 4; s++) { const a = loc(...CORN[SC[s]]), b = loc(...CORN[SC[(s + 1) % 4]]); const P = sub([a, b], 40);
      L.push(K.ribbon(P, LITE ? 14 : 10, (x, z) => Math.max(terr(x, z), WL + 0.05), {y: 0.5, su: 10})); }
    const bm = new THREE.Mesh(K.merge(L), new THREE.MeshBasicMaterial({color: 0xffc94a, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false}));
    bm.name = 'dc-boundary-1791'; bm.renderOrder = 4; grp.add(bm);
    const L2 = []; for (let s = 0; s < 4; s++) { const a = loc(...CORN[SC[s]]), b = loc(...CORN[SC[(s + 1) % 4]]); L2.push(K.ribbon(sub([a, b], 40), 110, (x, z) => Math.max(terr(x, z), WL + 0.05), {y: 6, su: 100})); }
    const ba = new THREE.Mesh(K.merge(L2), new THREE.MeshBasicMaterial({color: 0xffc94a, transparent: true, opacity: 0.85, depthWrite: false, fog: false})); ba.name = 'dc-boundary-1791-air'; ba.renderOrder = 5; ba.visible = false; grp.add(ba); out._bAir = ba; }
  /* ---------- Washington Union Station (1907, Daniel Burnham): white granite front with three great arches, colonnaded wings, the barrel-vaulted
     Main Hall, the Columbus Fountain plaza, and the platforms and tracks behind (front faces south-southwest, local +z) ---------- */
  const US = frame('union', 2508.2, -842.7, -0.2884, terr(2508.2 - 0.2839 * 60, -842.7 + 0.9588 * 60) + 0.2);
  const cofT = K.ctex(256, 256, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * w / 4, y = j * h / 4; g.fillStyle = '#c9b48a'; g.fillRect(x + 6, y + 6, w / 4 - 12, h / 4 - 12); g.fillStyle = '#f7f0de'; g.fillRect(x + 14, y + 14, w / 4 - 28, h / 4 - 28); g.fillStyle = '#d4af5a'; g.beginPath(); g.arc(x + w / 8, y + h / 8, 6, 0, 7); g.fill(); } });
  cofT.repeat.set(12, 6); const vaultIn = lamb({map: cofT, side: THREE.BackSide, emissive: 0x2a2418});
  const floorT = K.ctex(256, 256, (g, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#d9d0bf' : '#b9a98d'; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } g.strokeStyle = '#8a7a60'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }); floorT.repeat.set(16, 10);
  const usFloor = lamb({map: floorT}); M.vaultin = vaultIn; M.usfloor = usFloor; M.lunette = M.lime; M.wmon = lamb({color: 0xe8e1d4, map: M.marble.map || null});
  { const F = US, GR = 'granite';
    // centre pavilion: front wall with three arches (extruded shape), attic, six Ionic columns with the six statues above
    const s = new THREE.Shape([new THREE.Vector2(-30, 0), new THREE.Vector2(30, 0), new THREE.Vector2(30, 27), new THREE.Vector2(-30, 27)]);
    for (const ax of [-18, 0, 18]) { const p = new THREE.Path(); p.moveTo(ax - 6, 0); p.lineTo(ax + 6, 0); p.lineTo(ax + 6, 12); p.absarc(ax, 12, 6, 0, Math.PI, false); p.lineTo(ax - 6, 0); s.holes.push(p); }
    const fw = new THREE.ExtrudeGeometry(s, {depth: 3, bevelEnabled: false, curveSegments: HI ? 10 : 5}); fw.translate(0, 0, -3); F.add(GR, fw);
    F.add(GR, bx(62, 1.2, 4.4, 0, 21.5, -1.5)); F.add(GR, bx(60, 6.5, 3.6, 0, 27, -1.6)); F.add(GR, bx(61, 0.8, 4, 0, 33.5, -1.6));
    for (const u of [-27, -9, 9, 27, -29.4, 29.4].slice(0, 6)) { F.col('cgranite', u, 1.6, 1.1, 0.65, 11.6); F.add(GR, bx(2.2, 1.6, 2.2, u, 0, 1.1)); }
    for (const u of [-27, -9, 9, 27, -15.5, 15.5]) { F.add(GR, bx(1.6, 1.2, 1.4, u, 34.3, -1.2)); F.add(GR, cyl(0.45, 0.6, 3.6, 8, u, 35.5, -1.2)); F.add(GR, K.xform(new THREE.SphereGeometry(0.4, 8, 6), u, 39.5, -1.2)); }
    F.solid(-24, -1.5, 0.01 + 6, 1.5, 0, 27); F.solid(-9, -1.5, 3, 1.5, 0, 27); F.solid(9, -1.5, 3, 1.5, 0, 27); F.solid(24, -1.5, 6, 1.5, 0, 27);
    // vestibule behind the arches
    F.add('usfloor', capP([[-30, -14], [30, -14], [30, 0], [-30, 0]], 0.15)); F.add(GR, bx(60, 1, 11, 0, 18.5, -8.5)); F.pad(0, -7, 30, 7.5, 0.15);
    // Main Hall: barrel vault (coffered, gilded), lunette end walls, floor, legionnaire statues on the ledge
    const hz = -34, HL = 68, HR = 20, HS = 14;
    const v = new THREE.CylinderGeometry(HR, HR, HL, HI ? 32 : 18, 1, true, 0, Math.PI); v.rotateZ(Math.PI / 2); v.translate(0, HS, hz); F.add('vaultin', v);
    const vo = new THREE.CylinderGeometry(HR + 0.9, HR + 0.9, HL + 2, HI ? 32 : 18, 1, true, 0, Math.PI); vo.rotateZ(Math.PI / 2); vo.translate(0, HS, hz); F.add('slate', vo);
    for (const sx of [-1, 1]) { const lw = new THREE.CircleGeometry(HR + 0.9, HI ? 24 : 12, 0, Math.PI); lw.rotateZ(sx > 0 ? -Math.PI / 2 : Math.PI / 2); lw.rotateY(Math.PI / 2); lw.rotateZ(0); lw.translate(sx * (HL / 2 + 0.5), HS, hz); F.add('lunette', lw);
      F.add(GR, bx(1.4, HS, HR * 2 + 2, sx * (HL / 2 + 0.7), 0, hz)); F.solid(sx * (HL / 2 + 0.7), hz, 0.7, HR + 1, 0, HS + HR); }
    F.add('usfloor', capP([[-HL / 2, hz - HR], [HL / 2, hz - HR], [HL / 2, hz + HR], [-HL / 2, hz + HR]], 0.15)); F.pad(0, hz, HL / 2, HR, 0.15);
    // hall front and back walls (doors through to the vestibule and to the concourse/platforms)
    const hw = new THREE.Shape([new THREE.Vector2(-HL / 2, 0), new THREE.Vector2(HL / 2, 0), new THREE.Vector2(HL / 2, HS + HR), new THREE.Vector2(-HL / 2, HS + HR)]);
    for (const ax of [-18, 0, 18]) { const p = new THREE.Path(); p.moveTo(ax - 4, 0); p.lineTo(ax + 4, 0); p.lineTo(ax + 4, 9); p.absarc(ax, 9, 4, 0, Math.PI, false); p.lineTo(ax - 4, 0); hw.holes.push(p); }
    const fwall = new THREE.ExtrudeGeometry(hw, {depth: 1.2, bevelEnabled: false, curveSegments: 6}); const bwall = fwall.clone();
    fwall.translate(0, 0, hz + HR - 0.6); bwall.translate(0, 0, hz - HR - 0.6); F.add('lunette', fwall); F.add('lunette', bwall);
    for (const zz of [hz + HR, hz - HR]) { F.solid(-27, zz, 5, 0.6, 0, 34); F.solid(-9, zz, 5, 0.6, 0, 34); F.solid(9, zz, 5, 0.6, 0, 34); F.solid(27, zz, 5, 0.6, 0, 34); }
    for (let i = 0; i < (HI ? 12 : 6); i++) { const u = -HL / 2 + 6 + i * (HL - 12) / ((HI ? 12 : 6) - 1); for (const zz of [hz + HR - 1.6, hz - HR + 1.6]) { F.add('marble', bx(1.4, 0.8, 1.2, u, HS - 0.3, zz)); F.add('marble', cyl(0.35, 0.5, 2.6, 8, u, HS + 0.5, zz)); F.add('marble', K.xform(new THREE.SphereGeometry(0.3, 8, 6), u, HS + 3.3, zz)); } }
    F.add('dark', bx(7, 1.1, 2.4, 0, 0.15, hz + 6)); F.add('gold', cyl(0.12, 0.12, 3.4, 6, 0, 1.25, hz + 6)); F.add('gold', K.xform(new THREE.SphereGeometry(0.6, 10, 8), 0, 4.9, hz + 6));   // centre kiosk and clock
    // wings with arcades and end pavilions
    for (const sx of [-1, 1]) { const W = [[sx * 30, -26], [sx * 96, -26], [sx * 96, -3], [sx * 30, -3]]; F.add('farch', ext(W, -2, 18, 6, 9)); F.add('slate', capP(W, 16)); F.add(GR, bx(66, 1.4, 24, sx * 63, 16, -14.5));
      for (let i = 0; i < 11; i++) F.col('cgranite', sx * (33 + i * 6), 0.4, -1.6, 0.42, 8.6); F.add(GR, bx(66, 1.6, 3, sx * 63, 9, -1.8)); F.solid(sx * 63, -14.5, 33, 11.5, -2, 17);
      const E = [[sx * 96, -30], [sx * 108, -30], [sx * 108, 1], [sx * 96, 1]]; F.add('farch', ext(E, -2, 23, 12, 21)); F.add(GR, capP(E, 21)); F.solid(sx * 102, -14.5, 6, 15.5, -2, 22); }
    // concourse (now the shopping concourse), then the train shed: three island platforms with canopies and six tracks
    F.add('flime', ext([[-96, -100], [96, -100], [96, -54], [-96, -54]], -2, 13, 6, 6)); F.add('slate', capP([[-96, -100], [96, -100], [96, -54], [-96, -54]], 11));
    F.solid(-56, -77, 40, 23, -2, 12); F.solid(56, -77, 40, 23, -2, 12);
    F.add('usfloor', capP([[-16, -100], [16, -100], [16, -54], [-16, -54]], 0.15)); F.add('slate', bx(32, 1, 46, 0, 9, -77)); F.pad(0, -77, 16, 23, 0.15);
    F.solid(-16.5, -77, 0.5, 23, 0, 9); F.solid(16.5, -77, 0.5, 23, 0, 9);
    const PL = [[-17, 'A'], [3, 'B'], [23, 'C']], PZ0 = -100, PZ1 = -400;
    for (const [px] of PL) { F.add('paving', bx(10, 1.25, PZ0 - PZ1, px, 0, (PZ0 + PZ1) / 2)); F.add('gold', bx(0.35, 0.02, PZ0 - PZ1, px - 4.8, 1.25, (PZ0 + PZ1) / 2)); F.add('gold', bx(0.35, 0.02, PZ0 - PZ1, px + 4.8, 1.25, (PZ0 + PZ1) / 2));
      F.pad(px, (PZ0 + PZ1) / 2, 5, (PZ0 - PZ1) / 2, 1.25);
      for (let z = PZ0 - 10; z > PZ0 - 230; z -= 15) F.add('steel', bx(0.3, 5.6, 0.3, px, 1.25, z)); F.add('steel', bx(12, 0.25, 222, px, 6.85, PZ0 - 120)); }
    F.pad(-7, -102, 26, 4, 0.15, 1.25);   // ramp from the concourse door up to the platforms
    const tieT = K.ctex(64, 256, (g, w, h) => { g.fillStyle = '#6b665e'; g.fillRect(0, 0, w, h); const r = K.rnd(3); for (let i = 0; i < 900; i++) { const v = 70 + r() * 60 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')'; g.fillRect(r() * w, r() * h, 2, 2); } g.fillStyle = '#4a3a2c'; for (let i = 0; i < 6; i++) g.fillRect(w * 0.08, i * h / 6 + 6, w * 0.84, h / 6 * 0.3); });
    tieT.repeat.set(1, (PZ0 - PZ1) / 4); out._tie = tieT; M.ties = lamb({map: tieT});
    for (const tx of [-23.7, -10.3, -3.7, 9.7, 16.3, 29.7]) { F.add('ties', T(new THREE.PlaneGeometry(2.8, PZ0 - PZ1).rotateX(-Math.PI / 2), tx, 0.06, (PZ0 + PZ1) / 2)); for (const rx of [-0.72, 0.72]) F.add('steel', bx(0.08, 0.16, PZ0 - PZ1, tx + rx, 0.06, (PZ0 + PZ1) / 2)); }
    // Columbus Fountain (Lorado Taft, 1912) on the plaza, facing the Capitol
    const cz = 78; F.add('paving', T(new THREE.CircleGeometry(62, 40).rotateX(-Math.PI / 2), 0, 0.08, cz));
    F.add(GR, T(new THREE.CylinderGeometry(11, 11, 1.1, 24, 1, false, -Math.PI / 2, Math.PI), 0, 0.55, cz)); F.add('water', T(new THREE.CircleGeometry(10.4, 20, -Math.PI / 2 + Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 0, 0.95, cz));
    F.add(GR, bx(3, 2.4, 3, 0, 0, cz - 1)); F.add(GR, bx(2.2, 13, 2.2, 0, 2.4, cz - 1)); F.add(GR, bx(3, 1, 3, 0, 15.4, cz - 1)); F.add(GR, K.xform(new THREE.SphereGeometry(1.7, 14, 10), 0, 18.1, cz - 1));
    F.add(GR, bx(3.2, 1.8, 4.8, 0, 0.6, cz + 2.2)); F.add(GR, T(new THREE.ConeGeometry(1.6, 3, 4).rotateX(Math.PI / 2), 0, 1.8, cz + 5.4)); F.add('marble', cyl(0.5, 0.7, 3.4, 8, 0, 2.4, cz + 2.6)); F.add('marble', K.xform(new THREE.SphereGeometry(0.42, 8, 6), 0, 6.2, cz + 2.6));
    F.solid(0, cz, 11, 3, 0, 18);
    for (const u of [-14, 0, 14]) F.add('steel', cyl(0.12, 0.16, 24, 6, u, 0, cz - 16));
    US.platform = {x: -17, y: 1.25, z: -150, tx: -23.7}; }
  /* ---------- trains: Amtrak Northeast Regional style (ACS-64 electric + Amfleet I coaches) ---------- */
  const carSideT = K.ctex(1024, 128, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#d9dde2'); grd.addColorStop(1, '#a9afb6'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (let x = 0; x < w; x += 4) g.fillRect(x, h * 0.62, 1, h * 0.38);
    g.fillStyle = '#1d2a3a'; for (let i = 0; i < 13; i++) { const x = w * 0.09 + i * w * 0.064; g.beginPath(); g.roundRect ? g.roundRect(x, h * 0.2, w * 0.042, h * 0.3, 6) : g.rect(x, h * 0.2, w * 0.042, h * 0.3); g.fill(); }
    g.fillStyle = '#a3a9b0'; g.fillRect(w * 0.015, h * 0.12, w * 0.05, h * 0.82); g.fillRect(w * 0.935, h * 0.12, w * 0.05, h * 0.82); g.strokeStyle = '#6f757c'; g.lineWidth = 2; g.strokeRect(w * 0.015, h * 0.12, w * 0.05, h * 0.82); g.strokeRect(w * 0.935, h * 0.12, w * 0.05, h * 0.82);
    g.fillStyle = '#1f3c78'; g.fillRect(0, h * 0.55, w, h * 0.05); g.fillStyle = '#c0242c'; g.fillRect(0, h * 0.61, w, h * 0.025); g.fillStyle = '#1f3c78'; g.font = 'bold 15px Arial'; g.fillText('NORTHEAST REGIONAL', w * 0.42, h * 0.8); });
  carSideT.anisotropy = 4; carSideT.wrapS = carSideT.wrapT = THREE.ClampToEdgeWrapping;
  const locoT = K.ctex(512, 128, (g, w, h) => { g.fillStyle = '#c7ccd2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3c78'; g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.3); g.lineTo(w, h * 0.42); g.lineTo(0, h * 0.62); g.fill();
    g.fillStyle = '#c0242c'; g.beginPath(); g.moveTo(0, h * 0.66); g.lineTo(w, h * 0.46); g.lineTo(w, h * 0.52); g.lineTo(0, h * 0.72); g.fill(); g.fillStyle = '#1d2a3a'; g.fillRect(w * 0.03, h * 0.18, w * 0.08, h * 0.22); g.fillRect(w * 0.89, h * 0.18, w * 0.08, h * 0.22); });
  const carMat = [lamb({map: carSideT}), lamb({map: carSideT}), M.steel, lamb({color: 0x2b2d30}), lamb({color: 0x9aa0a6}), lamb({color: 0x9aa0a6})];
  const locoMat = [lamb({map: locoT}), lamb({map: locoT}), M.steel, lamb({color: 0x2b2d30}), lamb({color: 0x1d2a3a}), lamb({color: 0x1d2a3a})];
  function train(parent, x, y0, z0, dirZ, cars) {   // along local z; dirZ = -1 runs toward -z; returns door positions (platform side +x)
    const g = new THREE.Group(); g.position.set(x, y0, z0); if (dirZ < 0) g.rotation.y = Math.PI; parent.add(g); const doors = [];
    const lb = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.6, 20), locoMat); lb.position.set(0, 0.9 + 1.8, 10); g.add(lb);
    const nose = new THREE.Mesh(K.merge([K.xform(prismTri(3.0, 1.4, 3.6).rotateX(Math.PI / 2).rotateZ(0), 0, 3.6 + 0.9, 20.5)]), lamb({color: 0x1d2a3a})); g.add(nose);
    g.add(new THREE.Mesh(K.merge([K.box(0.08, 1.0, 1.6, 0, 4.5, 6), K.box(1.6, 0.06, 0.4, 0, 5.4, 6)]), M.dark));
    for (let i = 0; i < cars; i++) { const zc = -4 - i * 26.8; const cb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 25.9), carMat); cb.position.set(0, 0.9 + 1.7, zc); g.add(cb);
      const rf = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 25.9, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.3, 1), M.steel); rf.position.set(0, 4.3, zc); g.add(rf);
      for (const e of [-1, 1]) { const tr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 2.8), M.dark); tr.position.set(0, 0.5, zc + e * 9.5); g.add(tr); }
      doors.push(zc + 11.6, zc - 11.6); }
    return {g, doors: doors.map(z => dirZ < 0 ? -z : z)}; }
  { const F = US, P = US.platform; const tg = new THREE.Group(); tg.position.set(F.cx, F.cy, F.cz); tg.rotation.y = F.ry; grp.add(tg);
    const t = train(tg, P.tx, 0.06, -112, 1, 3); US.train = t; }
  /* ---------- Fall River Depot (South Coast Rail): high-level platform, canopy, the granite mills behind ---------- */
  SCOPE = 'fr'; const FRF = frame('fallriver', FR0[0], FR0[1], 0, 0);
  { const F = FRF, g0 = new THREE.PlaneGeometry(1400, 1400, 1, 1); g0.rotateX(-Math.PI / 2); const gt = K.tex.grass(); gt.repeat.set(140, 140); const gm = new THREE.Mesh(g0, lamb({map: gt})); gm.position.set(F.cx, 0, F.cz); gm.name = 'fr-ground'; SG.fr.add(gm); F.ground = gm;
    F.add('road', bx(60, 0.05, 140, 40, 0.02, 0)); F.add('paving', bx(9, 1.25, 240, 5.7, 0, 0)); F.add('gold', bx(0.35, 0.02, 240, 1.5, 1.25, 0)); F.pad(5.7, 0, 4.5, 120, 1.25);
    F.add('ties', T(new THREE.PlaneGeometry(2.8, 400).rotateX(-Math.PI / 2), 0, 0.06, 0)); for (const rx of [-0.72, 0.72]) F.add('steel', bx(0.08, 0.16, 400, rx, 0.06, 0));
    for (let z = -36; z <= 36; z += 12) F.add('steel', bx(0.25, 4.6, 0.25, 8.2, 1.25, z)); F.add('steel', bx(8.4, 0.25, 80, 5.6, 5.85, 0)); F.add('glassD', bx(8.2, 0.08, 78, 5.6, 6.1, 0));
    F.add('fbuff', ext([[14, -14], [30, -14], [30, 14], [14, 14]], 0, 6.5, 4, 4)); F.add('slate', capP([[14, -14], [30, -14], [30, 14], [14, 14]], 6.5)); F.solid(22, 0, 8, 14, 0, 7);
    F.pad(11.5, -60, 1.6, 10, 1.25, 0.05); F.add('paving', T(new THREE.PlaneGeometry(3.2, 20).rotateX(-Math.PI / 2 + 0.06), 11.5, 0.65, -60));
    // Fall River's granite textile mills on the hill behind the station, and a church spire
    for (const [x, z, L, h] of [[90, -120, 140, 24], [110, 40, 160, 22], [210, -40, 120, 26], [240, 150, 130, 20]]) { const P = [[x - 15, z - L / 2], [x + 15, z - L / 2], [x + 15, z + L / 2], [x - 15, z + L / 2]]; F.add('fgranite', ext(P, 0, h, 3.6, 3.4)); F.add('slate', pedi(30, 6, L, x, h, z));
      F.add('fgranite', ext([[x - 5, z - 5], [x + 5, z - 5], [x + 5, z + 5], [x - 5, z + 5]].map(p => [p[0] - 18, p[1]]), 0, h + 14, 3.6, 3.4)); F.add('slate', T(new THREE.ConeGeometry(7, 8, 4), x - 18, h + 18, z, Math.PI / 4)); }
    F.add('fsand', ext([[300, -10], [340, -10], [340, 20], [300, 20]], 0, 22, 4, 4)); F.add('fsand', ext([[296, -2], [306, -2], [306, 8], [296, 8]], 0, 48, 3, 4)); F.add('slate', T(new THREE.ConeGeometry(6, 22, 4), 301, 59, 3, Math.PI / 4));
    const wg = new THREE.PlaneGeometry(800, 1400).rotateX(-Math.PI / 2); const wm = new THREE.Mesh(wg, M.water); wm.position.set(F.cx - 560, 0.12, F.cz); SG.fr.add(wm);
    const t = train(SG.fr, F.cx + 0, 0.06, F.cz + 30, 1, 3); FRF.train = t;
    const trl = []; const r = K.rnd(91); for (let i = 0; i < (LITE ? 80 : 260); i++) { const x = 40 + r() * 500, z = -600 + r() * 1200; if (x < 60 && Math.abs(z) < 140) continue; trl.push([F.cx + x, F.cz + z, 0.8 + r() * 0.5, i % 5 ? 0 : 2]); }
    instTrees(trl, 'fr-trees', SG.fr); SCOPE = 'dc'; }
  /* ---------- the train ride car (Amfleet I coach interior) and the scenery that slides past the windows ---------- */
  SCOPE = 'ride'; const RF = frame('ride', RIDE0[0], RIDE0[1], 0, 0); const RIDE = {on: false};
  M.wallIn = lamb({color: 0xddd6c8, side: THREE.DoubleSide}); M.ceil = lamb({color: 0xf0ece2, side: THREE.DoubleSide}); M.lightStrip = new THREE.MeshBasicMaterial({color: 0xfffbe8});
  { const F = RF, FL = 1.3, HL = 12.8;
    F.add('dark', bx(3.1, 0.1, HL * 2, 0, FL - 0.1, 0)); F.pad(0, 0, 1.45, HL - 0.3, FL);
    for (const sx of [-1, 1]) { const s = new THREE.Shape([new THREE.Vector2(-HL, FL), new THREE.Vector2(HL, FL), new THREE.Vector2(HL, 3.5), new THREE.Vector2(-HL, 3.5)]);
      for (let i = 0; i < 13; i++) { const zc = -11.4 + i * 1.9, w = 0.46, y0 = 2.1, y1 = 3.12, r = 0.14; const p = new THREE.Path(); p.moveTo(zc - w + r, y0); p.lineTo(zc + w - r, y0); p.quadraticCurveTo(zc + w, y0, zc + w, y0 + r); p.lineTo(zc + w, y1 - r); p.quadraticCurveTo(zc + w, y1, zc + w - r, y1); p.lineTo(zc - w + r, y1); p.quadraticCurveTo(zc - w, y1, zc - w, y1 - r); p.lineTo(zc - w, y0 + r); p.quadraticCurveTo(zc - w, y0, zc - w + r, y0); s.holes.push(p); }
      const g = new THREE.ExtrudeGeometry(s, {depth: 0.08, bevelEnabled: false, curveSegments: 3}); g.rotateY(-Math.PI / 2); g.translate(sx * 1.6 + (sx > 0 ? 0.08 : 0), 0, 0); F.add('wallIn', g); F.solid(sx * 1.6, 0, 0.1, HL, 0, 4); }
    F.add('ceil', T(new THREE.CylinderGeometry(1.62, 1.62, HL * 2, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.42, 1), 0, 3.48, 0));
    for (const sz of [-1, 1]) { F.add('wallIn', bx(3.3, 2.5, 0.12, 0, FL, sz * HL)); F.solid(0, sz * HL, 1.6, 0.1, 0, 4); F.add('dark', bx(0.9, 2.0, 0.14, 0, FL, sz * (HL - 0.02))); }
    for (const sx of [-1, 1]) { F.add('steel', bx(0.36, 0.05, HL * 2 - 0.4, sx * 1.36, 3.3, 0)); F.add('lightStrip', bx(0.14, 0.03, HL * 2 - 1, sx * 0.55, 3.62, 0)); }
    const seatG = K.merge([K.box(0.48, 0.16, 0.5, 0, 0.42, 0.05), K.xform(new THREE.BoxGeometry(0.48, 0.7, 0.12), 0, 0.95, -0.22)]), headG = K.box(0.44, 0.16, 0.14, 0, 1.22, -0.25);
    const pos = []; for (let i = 0; i < 12; i++) for (const x of [-1.07, -0.58, 0.58, 1.07]) pos.push([x, FL, -10.5 + i * 1.9]);
    const si = new THREE.InstancedMesh(seatG, M.seat, pos.length), hi = new THREE.InstancedMesh(headG, M.white, pos.length), m4 = new THREE.Matrix4();
    pos.forEach((p, i) => { m4.makeTranslation(F.cx + p[0], p[1], F.cz + p[2]); si.setMatrixAt(i, m4); hi.setMatrixAt(i, m4); }); SG.ride.add(si, hi);
    for (const p of pos) solid(F.cx + p[0], F.cz + p[2] - 0.1, 0, 0.24, 0.3, FL, FL + 0.6);
    // scenery (moves past the car)
    const S = RIDE.s = {}; const gt = K.tex.grass(); gt.repeat.set(240, 240); const gm = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), lamb({map: gt})); gm.position.set(F.cx, 0, F.cz); SG.ride.add(gm); S.grass = gt;
    const tt = M.ties.map.clone(); tt.needsUpdate = true; tt.repeat.set(1, 600); S.ties = tt; const tm = lamb({map: tt});
    for (const tx of [0, 4.6]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2400).rotateX(-Math.PI / 2), tm); p.position.set(F.cx + tx, 0.05, F.cz); SG.ride.add(p); for (const rx of [-0.72, 0.72]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 2400), M.steel); r.position.set(F.cx + tx + rx, 0.13, F.cz); SG.ride.add(r); } }
    for (const wx of [0, 4.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2400), M.dark); w.position.set(F.cx + wx, 5.6, F.cz); SG.ride.add(w); }
    const poleG = K.merge([K.box(0.25, 7, 0.25, -3.2, 0, 0), K.box(8.6, 0.15, 0.15, 1.2, 6.2, 0)]); const NP = 40; S.poles = new THREE.InstancedMesh(poleG, M.steel, NP); S.poleZ = []; for (let i = 0; i < NP; i++) S.poleZ.push(-1200 + i * 60); SG.ride.add(S.poles);
    const r = K.rnd(17), NT = LITE ? 160 : 520, tl = []; S.treeZ = []; for (let i = 0; i < NT; i++) { const side = r() < 0.5 ? -1 : 1, x = side * (14 + Math.pow(r(), 1.6) * 600), z = -1200 + r() * 2400; tl.push([F.cx + x, F.cz + z, 0.7 + r() * 0.6, i % 6 ? 0 : 2]); }
    const T2 = instTrees(tl, 'ride-trees', SG.ride); S.trees = T2; S.tl = tl;
    const NH = LITE ? 30 : 90; const hg = K.merge([K.box(8, 6, 10, 0, 0, 0)]); S.houses = new THREE.InstancedMesh(hg, lamb({color: 0xffffff}), NH); S.hl = []; const cc = new THREE.Color();
    for (let i = 0; i < NH; i++) { const side = r() < 0.5 ? -1 : 1; S.hl.push([side * (45 + r() * 420), -1200 + r() * 2400, 0.8 + r() * 1.4]); cc.setHSL(0.08 + r() * 0.08, 0.25, 0.55 + r() * 0.3); S.houses.setColorAt(i, cc); } SG.ride.add(S.houses);
    const hillT = K.ctex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const rr = K.rnd(5); g.fillStyle = '#6f8a74'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.35 + 0.25 * Math.sin(x / 90) * Math.sin(x / 37) + rr() * 0.05)); g.lineTo(w, h); g.fill(); });
    hillT.repeat.set(3, 1); hillT.wrapT = THREE.ClampToEdgeWrapping; S.hill = hillT; for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2400, 220), new THREE.MeshBasicMaterial({map: hillT, transparent: true, alphaTest: 0.3, fog: true})); p.rotation.y = sx * Math.PI / 2; p.position.set(F.cx - sx * 1100, 100, F.cz); SG.ride.add(p); }
    // a station that slides past (name boards repainted for each one)
    const sg = new THREE.Group(); sg.position.set(F.cx, 0, F.cz + 3000); sg.visible = false; SG.ride.add(sg); S.st = sg;
    for (const [px, w] of [[-7, 9], [11, 8]]) { const pm = new THREE.Mesh(K.box(w, 1.2, 300, px, 0, 0), M.paving); sg.add(pm); const cm = new THREE.Mesh(K.merge([K.box(w + 1, 0.25, 120, px, 5.6, 0)]), M.steel); sg.add(cm); for (let z = -55; z <= 55; z += 15) sg.add(new THREE.Mesh(K.box(0.25, 4.4, 0.25, px, 1.2, z), M.steel)); }
    S.boards = []; for (const z of [-90, -30, 30, 90]) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), new THREE.MeshBasicMaterial({map: t})); b.position.set(-3.2, 3.6, z); b.rotation.y = Math.PI / 2; sg.add(b); S.boards.push({c, t}); }
    // next-stop sign on the front end wall
    { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({map: t})); b.position.set(F.cx, 3.15, F.cz + HL - 0.1); b.rotation.y = Math.PI; SG.ride.add(b); RIDE.sign = {c, t}; } }
  SCOPE = 'dc';
  /* ---------- merge the bags; instanced columns ---------- */
  { const MAT = k => M[k] || FAC[k.slice(1)] || M.marble; let lt = 0;
    for (const key in BAG) { const [sc, k] = key.split('|'); const g = K.merge(BAG[key]); const m = new THREE.Mesh(g, MAT(k)); m.name = 'dc-' + sc + '-' + k; (sc === 'dc' ? grp : SG[sc]).add(m); lt += g.attributes.position.count / 3; }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const key in COLS) { const [sc, k] = key.split('|'); const L = COLS[key]; const im = new THREE.InstancedMesh(colG, M[k.slice(1)] || M.marble, L.length); L.forEach((c, i) => { m4.compose(v.set(c[0], c[1], c[2]), q, s.set(c[3], c[4], c[3])); im.setMatrixAt(i, m4); }); im.name = 'dc-cols-' + k; (sc === 'dc' ? grp : SG[sc]).add(im); lt += L.length * colG.attributes.position.count / 3; }
    st.tris.landmarks = Math.round(lt); }
  /* ---------- signs: the museum plaque at Jones Point, Union Station board, big place names seen from the air ---------- */
  const wrap = (g, t, x, y, w, lh) => { const words = t.split(' '); let line = ''; for (const wd of words) { const tl = line ? line + ' ' + wd : wd; if (g.measureText(tl).width > w && line) { g.fillText(line, x, y); y += lh; line = wd; } else line = tl; } if (line) g.fillText(line, x, y); return y + lh; };
  const plank = (parent, x, y, z, ry, W, H, draw, px) => { const cw = px || 1024, ch = Math.round(cw * H / W), c = document.createElement('canvas'); c.width = cw; c.height = ch; draw(c.getContext('2d'), cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lamb({map: t, emissive: 0x222222})); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
    const fr = new THREE.Mesh(K.box(W + 0.16, H + 0.16, 0.08, 0, -H / 2 - 0.08, -0.06), M.wood); fr.position.copy(m.position); fr.rotation.y = ry; parent.add(fr); return m; };
  const S0 = STONES[0];
  { const ry = -Math.PI * 0.75, bxp = S0.x + 9, bzp = S0.z - 9, gy = Math.max(terr(bxp, bzp), WL + 0.3); pad(bxp, bzp, ry, 3, 4.5, gy); st.plaqueAt = [bxp, bzp, ry, gy];
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(K.box(0.12, 2.9, 0.12, 0, 0, 0), M.dark); p.position.set(bxp + Math.cos(ry) * sx * 1.1 - Math.sin(ry) * 0.14, gy, bzp - Math.sin(ry) * sx * 1.1 - Math.cos(ry) * 0.14); grp.add(p); }
    st.plaque = plank(grp, bxp, gy + 2.85, bzp, ry, 2.6, 3.4, (g, w, h) => { g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a2a'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#5a3a14'; g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.fillText('The Ten Miles Square \u00b7 1791', w / 2, 100); g.font = 'italic 30px Georgia, serif'; g.fillText('South Corner Stone of the District of Columbia \u00b7 Jones Point', w / 2, 146);
      // the diamond on the real ground image
      const mx = 140, my = 175, ms = w - 280; try { const im = gtex.image; g.save(); g.beginPath(); g.rect(mx, my, ms, ms); g.clip(); g.drawImage(im, mx, my, ms, ms); g.restore(); } catch (e) {}
      const mp = (lat, lon) => { const p = loc(lat, lon); return [mx + (p[0] + R) / (2 * R) * ms, my + (p[1] + R) / (2 * R) * ms]; };
      g.strokeStyle = '#ffd24a'; g.lineWidth = 5; g.beginPath(); ['S', 'W', 'N', 'E', 'S'].forEach((k, i) => { const p = mp(...CORN[k]); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke();
      g.fillStyle = '#ffffff'; g.font = 'bold 24px Arial'; g.textAlign = 'left'; const lab = (t, lat, lon) => { const p = mp(lat, lon); g.fillText(t, p[0], p[1]); };
      lab('Jones Point \u25B2', 38.7930, -77.0390); lab('Georgetown', 38.9100, -77.0700); lab('City of Washington', 38.9050, -77.0250); lab('Alexandria County', 38.8800, -77.1300); lab('(to Virginia, 1846)', 38.8720, -77.1300); lab('Alexandria', 38.8150, -77.0700);
      g.strokeStyle = '#7a5a2a'; g.lineWidth = 3; g.strokeRect(mx, my, ms, ms);
      g.fillStyle = '#2b2116'; g.textAlign = 'left'; g.font = '29px Georgia, serif'; let y = my + ms + 58; const X = 70, Wd = w - 140, LH = 38;
      y = wrap(g, 'In 1790 Congress chose a site on the Potomac River for the new national capital. President George Washington fixed the exact place: a square ten miles on each side, turned like a diamond, with its south corner here at Jones Point.', X, y, Wd, LH) + 8;
      y = wrap(g, 'Major Andrew Ellicott led the survey of the boundary in 1791. Benjamin Banneker, a free Black astronomer and mathematician from Maryland, worked beside him that spring, making the star sightings that fixed this starting point and the lines of the square.', X, y, Wd, LH) + 8;
      y = wrap(g, 'The first stone was set here on April 15, 1791. Forty stones were placed in 1791 and 1792, one at every mile along the four sides. Most still stand, many inside small iron fences put up by the Daughters of the American Revolution.', X, y, Wd, LH) + 8;
      y = wrap(g, 'In 1846 Congress returned the land south of the Potomac (Alexandria County, today Arlington County and part of the City of Alexandria) to Virginia. This is called the retrocession, and it took effect in 1847. The old stones on the Virginia side still mark the original line.', X, y, Wd, LH) + 8;
      g.font = 'italic 26px Georgia, serif'; g.fillStyle = '#5a3a14'; wrap(g, 'In Raynham the whole original diamond is built. Follow the gold line and the light pillars to find all 40 stones.', X, y, Wd, 34); }, 1024); }
  { const F = US, p = F.w(-40, 30); plank(grp, p[0], F.cy + 2.2, p[1], F.ry + 0.0, 2.2, 1.7, (g, w, h) => { g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3a14'; g.textAlign = 'center'; g.font = 'bold 56px Georgia, serif'; g.fillText('Washington Union Station', w / 2, 82);
      g.font = '30px Georgia, serif'; g.textAlign = 'left'; g.fillStyle = '#2b2116'; let y = 140; y = wrap(g, 'Opened in 1907 and designed by Daniel H. Burnham, Union Station is faced in white Bethel granite. Its central arches recall the triumphal Arch of Constantine in Rome, and the barrel-vaulted Main Hall rises 96 feet under a gilded, coffered ceiling.', 50, y, w - 100, 40) + 10;
      wrap(g, 'In Raynham the Northeast Regional waits on the platforms behind the station to take you to Fall River Depot, Massachusetts, and back.', 50, y, w - 100, 40); }, 1024); }
  const LAB = new THREE.Group(); LAB.name = 'dc-air-labels'; LAB.visible = false; grp.add(LAB);
  for (const [t, lat, lon, w] of [['THE TEN MILES SQUARE \u00b7 1791', 38.9450, -77.0400, 5200], ['City of Washington', 38.9050, -77.0150, 2600], ['Georgetown', 38.9150, -77.0650, 1800], ['Washington County', 38.9650, -76.9800, 2600],
      ['Alexandria County (to Virginia, 1846)', 38.8780, -77.1150, 4200], ['Alexandria', 38.8150, -77.0650, 1800], ['Potomac River', 38.8450, -77.0300, 1800], ['Anacostia River', 38.8720, -76.9750, 1800]]) {
    const p = loc(lat, lon); const m = K.label3d(LAB, t, p[0], 0, p[1], 0, w, '#ffffff', 'rgba(20,30,45,0.55)'); m.position.y = terr(p[0], p[1]) + 120 + w * 0.08; m.material.depthWrite = false; m.renderOrder = 6; }
  { const ST = new THREE.Group(); ST.name = 'dc-stone-labels'; grp.add(ST); out._slab = [];
    STONES.forEach(S => { const m = K.label3d(ST, (S.corner ? S.id.replace(' (Jones Point)', '') : 'Stone ' + S.id) + ' \u00b7 1791', S.x, S.y + 2.3, S.z, Math.atan2(-S.x, -S.z), S.corner ? 3.6 : 2.8, '#ffe9a8', 'rgba(20,20,20,0.6)'); m.visible = false; out._slab.push(m); }); }
  /* ---------- sky + light ---------- */
  K.sky(grp, {top: 0x4f86c2, horizon: 0xc9d5e0, below: 0x9aa595, sun: [-0.4, 0.55, 0.7], sunCol: 0xfff4dc, glow: 0.6});
  K.lights(grp, {sky: 0xeaf2fb, ground: 0x5c6152, hi: 1.15, si: 0.95, dx: -150, dy: 220, dz: 160, sun: 0xfff1dd});
  out.blocked = K.polyIndex(SOL, 40);
  /* ---------- regroup: everything of the District into one group, so the Fall River and ride scenes can hide it ---------- */
  const DCG = new THREE.Group(); DCG.name = 'dc-district';
  for (const o of grp.children.slice()) { if (o === SG.fr || o === SG.ride || o.isLight || (o.isMesh && o.renderOrder === -10) || (o.target && o.isObject3D && o.type === 'Object3D')) continue; DCG.add(o); }
  grp.add(DCG);
  /* ---------- buttons you can click/laser (visible canvas plane + invisible DOM hit plane made when you are near) ---------- */
  const SIGNS = [], HITS = new Map(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const faceRy = (dx, dz) => Math.atan2(dx, dz), yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 180 / Math.PI;
  const button = (parent, label, x, y, z, ry, fn, col, w) => { w = w || 2.4; const h = 0.42; const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
    g.fillStyle = col || '#0b3b4a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#ffe08a'; g.lineWidth = 6; g.strokeRect(3, 3, c.width - 6, c.height - 6); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 54; g.font = 'bold ' + fs + 'px Arial, sans-serif'; while (g.measureText(label).width > c.width - 30 && fs > 20) { fs -= 2; g.font = 'bold ' + fs + 'px Arial, sans-serif'; } g.fillText(label, c.width / 2, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, toneMapped: false})); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); SIGNS.push({m, w, h, fn}); return m; };
  const post = (parent, x, z, gy, dx, dz, items) => { const ry = faceRy(dx, dz); const p = new THREE.Mesh(K.box(0.1, 0.5 + items.length * 0.5, 0.1, x - dx * 0.16, gy, z - dz * 0.16), M.dark); parent.add(p);
    items.forEach(([l, fn, col], i) => button(parent, l, x, gy + 0.3 + (items.length - i) * 0.5, z, ry, fn, col)); };
  const visibleChain = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
  const sc = () => document.querySelector('a-scene');
  function syncHits(cam, force) { let changed = false; const S3 = sc(); if (!S3) return;
    for (const s of SIGNS) { const want = !force && visibleChain(s.m) && s.m.getWorldPosition(_v).distanceTo(cam) < 24; const h = HITS.get(s);
      if (want && !h) { s.m.getWorldQuaternion(_q); _e.setFromQuaternion(_q); const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', s.w); e.setAttribute('height', s.h);
        e.setAttribute('material', 'shader:flat;transparent:true;opacity:0;side:double;depthWrite:false'); e.setAttribute('position', _v.x + ' ' + _v.y + ' ' + _v.z); e.setAttribute('rotation', '0 ' + (_e.y * 180 / Math.PI) + ' 0');
        e.addEventListener('click', ev => { ev.stopPropagation && ev.stopPropagation(); s.fn(); }); S3.appendChild(e); HITS.set(s, e); changed = true; }
      else if (!want && h) { h.parentNode && h.parentNode.removeChild(h); HITS.delete(s); changed = true; } }
    if (changed) setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 60); }
  const hud = t => { if (window.JFVR && JFVR.hud) JFVR.hud(t); };
  const home = () => { hud('Back to Raynham'); if (typeof window.goWorld === 'function') window.goWorld('terrace'); else if (W3D.spots && W3D.spots.terrace) { W3D.cities.leave(); W3D.spots.terrace(); } };
  /* ---------- spots (local x, z, look-at x, z, y or undefined for the ground, desktop pitch, hud) ---------- */
  const D = W3D.cities && W3D.cities.DEFS && W3D.cities.DEFS.dc ? W3D.cities.DEFS.dc : {x: grp.position.x, z: grp.position.z};
  const ON = (Fr, u, v, lu, lv, yo, pitch, msg) => () => { const p = Fr.w(u, v), q = Fr.w(lu, lv); return [p[0], p[1], q[0], q[1], yo === undefined ? undefined : Fr.cy + yo, pitch || 0, msg]; };
  const dryish = (x, z, tx, tz) => { for (let i = 0; i < 40; i++) { if (terr(x, z) > WL + 0.6 || out.ground(x, z) > WL + 0.6) return [x, z]; x += (tx - x) * 0.08; z += (tz - z) * 0.08; } return [x, z]; };
  const STONE = id => () => { const S = STONES.find(s => s.id === id) || STONES[0]; const dx = -S.x, dz = -S.z, L = Math.hypot(dx, dz) || 1; const p = dryish(S.x + dx / L * 7, S.z + dz / L * 7, 0, 0); return [p[0], p[1], S.x, S.z, undefined, -0.25, 'Boundary stone ' + S.id + ' \u00b7 set 1791\u201392'] };
  const BR = st.bridgeF, PL = st.plaqueAt, PG = LM.pentagon, USP = US.platform, USd = US.train.doors[0], FRd = FRF.train.doors[0];
  const SPOTS = {
    'aerial': () => [0, 15500, 0, 0, 8000, -0.5, 'The Ten Miles Square, 1791 \u00b7 the gold line is the original boundary'],
    'mall': ON(LM.monument, 0, 0, 0, 0) && (() => { const c = LM.capitol; return [1150, -40, c.cx, c.cz, undefined, 0.02, 'The National Mall \u00b7 Capitol ahead, Smithsonian museums both sides']; }),
    'mall-aerial': () => { const c = LM.capitol; return [-950, 160, c.cx, c.cz, 300, -0.2, 'The National Mall from above the Reflecting Pool']; },
    'capitol': ON(LM.capitol, 0, -240, 0, 0, undefined, 0.08, 'U.S. Capitol \u00b7 west front'),
    'capitol-east': ON(LM.capitol, 0, 150, 0, 0, undefined, 0.1, 'U.S. Capitol \u00b7 east front'),
    'white-house': ON(LM.whitehouse, 0, -150, 0, 0, undefined, 0, 'The White House \u00b7 south lawn'),
    'white-house-north': ON(LM.whitehouse, 0, 110, 0, 0, undefined, 0, 'The White House \u00b7 north portico from Pennsylvania Avenue'),
    'monument': () => [150, 40, 0, 0, undefined, 0.35, 'Washington Monument \u00b7 555 feet of marble'],
    'lincoln': ON(LM.lincoln, 0, 95, 0, 0, undefined, 0.05, 'Lincoln Memorial'),
    'lincoln-inside': ON(LM.lincoln, 0, 9, 0, -7, undefined, 0.15, 'Inside the Lincoln Memorial'),
    'jefferson': () => { const F = LM.jefferson, a = F.w(0, 160), c = F.w(0, 0); const p = dryish(a[0], a[1], c[0], c[1]); return [p[0], p[1], c[0], c[1], undefined, 0.04, 'Jefferson Memorial across the Tidal Basin']; },
    'smithsonian': ON(LM.nmnh, 0, 120, 0, -20, undefined, 0.05, 'Smithsonian National Museum of Natural History'),
    'library-of-congress': ON(LM.loc, 0, 140, 0, 0, undefined, 0.1, 'Library of Congress \u00b7 Thomas Jefferson Building'),
    'supreme-court': ON(LM.scotus, 0, 110, 0, 0, undefined, 0.05, 'Supreme Court of the United States'),
    'pentagon': () => [PG.cx - PG.far * 1.4, PG.cz + PG.far * 1.4, PG.cx, PG.cz, PG.cy + 420, -0.42, 'The Pentagon (Arlington, Virginia)'],
    'arlington': ON(LM.arlhouse, 0, 70, 0, 0, undefined, 0.05, 'Arlington House above Arlington National Cemetery'),
    'arlington-cemetery': ON(LM.amphi, 0, 90, 0, 0, undefined, 0, 'Arlington National Cemetery \u00b7 Memorial Amphitheater'),
    'memorial-bridge': () => { const L = st.bridgeL || 600, p = BR.w(0, -L / 2 + 12), q = BR.w(0, L / 2); return [p[0], p[1], q[0], q[1], undefined, 0.03, 'Arlington Memorial Bridge toward Arlington House']; },
    'alexandria': () => { const p = loc(38.80466, -77.04602), q = loc(38.80466, -77.0390); return [p[0], p[1], q[0], q[1], undefined, 0, 'Old Town Alexandria \u00b7 King Street']; },
    'masonic': ON(LM.masonic, 0, 160, 0, 0, undefined, 0.15, 'George Washington Masonic National Memorial'),
    'jones-point': () => { const n = [Math.sin(PL[2]), Math.cos(PL[2])]; return [PL[0] + n[0] * 6, PL[1] + n[1] * 6 + 0, PL[0], PL[1], PL[3], -0.05, 'Jones Point \u00b7 the 1791 survey began here']; },
    'boundary-stone': STONE('SW 5'), 'north-corner': STONE('North Corner'), 'east-corner': STONE('East Corner'), 'west-corner': STONE('West Corner'), 'south-corner': STONE('South Corner (Jones Point)'),
    'union-station': ON(US, 0, 165, 0, 0, undefined, 0.08, 'Washington Union Station \u00b7 1907'),
    'union-station-hall': ON(US, -27, -34, 10, -34, 0.15, 0.12, 'Union Station \u00b7 the Main Hall'),
    'union-station-platform': () => { const p = US.w(USP.x + 1.2, -112 + USd + 8), q = US.w(USP.x - 1.5, -112 + USd - 40); return [p[0], p[1], q[0], q[1], US.cy + USP.y, 0, 'Union Station platforms \u00b7 Northeast Regional to Fall River']; },
    'fall-river-depot': () => [FRF.cx + 5.5, FRF.cz + 30 + FRd + 9, FRF.cx + 1, FRF.cz + 30 + FRd - 10, 1.25, 0, 'Fall River Depot \u00b7 Northeast Regional to Washington, D.C.'],
  };
  const goLocal = (id) => { const f = SPOTS[id]; if (!f) return false; const s = f(); if (RIDE.on) endRide(true);
    const y = s[4] === undefined ? undefined : s[4]; W3D.teleportTo(D.x + s[0], y, D.z + s[1], yawTo(s[2] - s[0], s[3] - s[1]));
    const air = y !== undefined && y > out.ground(s[0], s[1]) + 30; if (window.JFVR) { JFVR.fly = air; if (air) setTimeout(() => { JFVR.fly = true; }, 60); }
    const lc = document.querySelector('[camera]'); const L = lc && lc.components && lc.components['look-controls']; if (L && L.pitchObject && !(sc() && sc().is('vr-mode'))) L.pitchObject.rotation.x = s[5] || 0;
    if (s[6]) hud(s[6]); return true; };
  out.go = goLocal; out.spots = Object.keys(SPOTS);
  /* ---------- the train ride: board, ride with scenery passing the windows, arrive ---------- */
  const STOPS_DC = [['Fall River Depot', 0], ['Taunton', 8], ['Mansfield', 15], ['Providence', 22], ['New London', 29], ['New Haven', 36], ['Stamford', 42], ['New York Penn Station', 48], ['Newark', 53], ['Philadelphia 30th Street', 58], ['Wilmington', 63], ['Baltimore Penn Station', 68], ['Washington Union Station', 76]];
  const TOTAL = 76;
  const stops = dir => dir === 'dc' ? STOPS_DC : STOPS_DC.map(([n, t]) => [n, TOTAL - t]).reverse();
  const paintSign = (txt, sub) => { const {c, t} = RIDE.sign, g = c.getContext('2d'); g.fillStyle = '#081420'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ffb43a'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText(sub || 'NEXT STOP', c.width / 2, 40); g.font = 'bold 40px Arial'; g.fillText(txt, c.width / 2, 92); t.needsUpdate = true; };
  const paintBoards = name => { for (const {c, t} of RIDE.s.boards) { const g = c.getContext('2d'); g.fillStyle = '#103a5c'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = 'bold 48px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 48; while (g.measureText(name).width > c.width - 24 && fs > 22) { fs -= 2; g.font = 'bold ' + fs + 'px Arial'; } g.fillText(name, c.width / 2, c.height / 2); t.needsUpdate = true; } };
  // holders that wrap: the trees/poles/houses are laid out on a 2400 m tile and a copy follows it
  { const S = RIDE.s, A = new THREE.Group(); S.trees.forEach(m => { m.parent.remove(m); A.add(m); }); A.add(S.poles); A.add(S.houses);
    const m4 = new THREE.Matrix4(); S.poleZ.forEach((z, i) => { m4.makeTranslation(RF.cx, 0, RF.cz + z); S.poles.setMatrixAt(i, m4); }); S.hl.forEach((h, i) => { m4.makeScale(1, h[2], 1).setPosition(RF.cx + h[0], 0, RF.cz + h[1]); S.houses.setMatrixAt(i, m4); });
    S.houses.instanceMatrix.needsUpdate = true; S.poles.instanceMatrix.needsUpdate = true; const B = A.clone(); B.position.z = 2400; SG.ride.add(A, B); S.hold = [A, B]; S.off = 0; }
  function board(dir) { const S = RIDE.s; Object.assign(RIDE, {on: true, dir, t: 0, si: 1, act: -1, list: stops(dir)}); RIDE.v = 0; S.st.visible = false;
    W3D.teleportTo(D.x + RF.cx - 0.15, RF.cy + 1.3, D.z + RF.cz - 2.5, yawTo(0.9, 0.45)); if (window.JFVR) JFVR.fly = false;
    const lc = document.querySelector('[camera]'); const L = lc && lc.components && lc.components['look-controls']; if (L && L.pitchObject && !(sc() && sc().is('vr-mode'))) L.pitchObject.rotation.x = -0.05;
    paintSign(RIDE.list[1][0]); hud(dir === 'dc' ? 'All aboard! Northeast Regional to Washington, D.C. \u00b7 about a minute and a quarter' : 'All aboard! Northeast Regional to Fall River, Massachusetts'); }
  function endRide(silent) { const dir = RIDE.dir; RIDE.on = false; if (silent) return; if (dir === 'dc') { goLocal('union-station-platform'); hud('Washington Union Station \u00b7 welcome to D.C.!'); } else { goLocal('fall-river-depot'); hud('Fall River Depot \u00b7 welcome back to Massachusetts'); } }
  out.board = board; out.ride = RIDE;
  function rideTick(dt) { const S = RIDE.s, s = dt / 1000; RIDE.t += s; const t = RIDE.t, VM = 52;
    let act = false; for (let i = 1; i < RIDE.list.length - 1; i++) { const ts = RIDE.list[i][1]; if (t > ts - 3.5 && t < ts + 4.5) act = i; }
    const target = VM * Math.min(1, t / 6) * Math.min(1, Math.max(0, (TOTAL - t) / 7)) * (act ? 0.38 : 1); RIDE.v += (target - RIDE.v) * Math.min(1, s * 1.5); const d = RIDE.v * s;
    S.grass.offset.y -= d / 10; S.ties.offset.y -= d / 4; S.hill.offset.x += d / 9000;
    S.off -= d; if (S.off < -2400) S.off += 2400; S.hold[0].position.z = S.off; S.hold[1].position.z = S.off + 2400;
    if (act && act !== RIDE.act) { RIDE.act = act; paintBoards(RIDE.list[act][0]); S.st.position.z = RF.cz + 115; S.st.visible = true; paintSign(RIDE.list[act][0], 'NOW PASSING'); hud('Now passing ' + RIDE.list[act][0]); }
    if (S.st.visible) { S.st.position.z -= d; if (S.st.position.z < RF.cz - 320) { S.st.visible = false; paintSign(RIDE.list[Math.min(RIDE.list.length - 1, RIDE.act + 1)][0]); } }
    if (t >= TOTAL) endRide(); }
  /* buttons */
  { const F = US, P = USP; const bp = F.w(P.tx + 3.4, -112 + USd); button(DCG, 'Board \u00b7 train to Fall River \u203a', bp[0], F.cy + P.y + 1.7, bp[1], F.ry + Math.PI / 2, () => board('fr'), '#14506a', 2.8);
    const p2 = F.w(P.x + 3.2, -112 + USd + 5); post(DCG, p2[0], p2[1], F.cy + P.y, -Math.sin(F.ry + Math.PI / 2), -Math.cos(F.ry + Math.PI / 2), [['Main Hall', () => goLocal('union-station-hall')], ['Columbus Plaza (front)', () => goLocal('union-station')], ['The National Mall', () => goLocal('mall'), '#2c5a2c'], ['Raynham', home, '#5a3a14']]);
    const p3 = F.w(-27, -40); post(DCG, p3[0], p3[1], F.cy + 0.15, Math.sin(F.ry + Math.PI / 2), Math.cos(F.ry + Math.PI / 2), [['Trains \u00b7 platforms', () => goLocal('union-station-platform'), '#14506a'], ['Out to Columbus Plaza', () => goLocal('union-station')], ['Raynham', home, '#5a3a14']]);
    const p4 = F.w(-12, 120); const gy = out.ground(p4[0], p4[1]); post(DCG, p4[0], p4[1], gy, Math.sin(F.ry), Math.cos(F.ry), [['Into the Main Hall', () => goLocal('union-station-hall')], ['Train to Fall River', () => goLocal('union-station-platform'), '#14506a'], ['Capitol', () => goLocal('capitol')]]); }
  { const F = FRF; button(SG.fr, 'Board \u00b7 train to Washington, D.C. \u203a', F.cx + 3.4, 1.25 + 1.7, F.cz + 30 + FRd, Math.PI / 2, () => board('dc'), '#14506a', 2.8);
    post(SG.fr, F.cx + 7.5, F.cz + 30 + FRd - 5, 1.25, -1, 0, [['Raynham', home, '#5a3a14']]); }
  { const S = 'ride'; button(SG.ride, 'Skip to arrival \u203a', RF.cx, 2.25, RF.cz + 12.62, Math.PI, () => { RIDE.t = TOTAL; }, '#14506a', 1.6);
    button(SG.ride, '\u2039 Back to the platform', RF.cx, 2.25, RF.cz - 12.62, 0, () => { const d = RIDE.dir; RIDE.on = false; goLocal(d === 'dc' ? 'fall-river-depot' : 'union-station-platform'); }, '#5a3a14', 1.8); }
  { const p = PL; const n = [Math.sin(p[2]), Math.cos(p[2])], r = [Math.cos(p[2]), -Math.sin(p[2])]; post(DCG, p[0] + r[0] * 2.2 + n[0] * 0.6, p[1] + r[1] * 2.2 + n[1] * 0.6, p[3], n[0], n[1], [['Aerial view of the square', () => goLocal('aerial'), '#5a3a14'], ['Next stone: SW 1 \u203a', () => goLocal('boundary-stone')], ['Old Town Alexandria', () => goLocal('alexandria')]]); }
  { const c = LM.monument; post(DCG, 140, 34, out.ground(140, 34), -0.97, -0.26, [['Capitol', () => goLocal('capitol')], ['White House', () => goLocal('white-house')], ['Lincoln Memorial', () => goLocal('lincoln')], ['Union Station', () => goLocal('union-station'), '#14506a'], ['Aerial view', () => goLocal('aerial'), '#5a3a14']]); }
  /* ---------- per-frame: LOD by distance, which scene is shown, the ride ---------- */
  const _c = new THREE.Vector3(); let lt = 0, lastScene = '';
  out.tick = (t, dt) => { const cam = document.querySelector('[camera]'); if (!cam) return; cam.object3D.getWorldPosition(_c); const lx = _c.x - D.x, lz = _c.z - D.z;
    if (RIDE.on) rideTick(dt);
    if (out._water && out._water.map) out._water.map.offset.x += dt * 0.000004;
    if (t - lt < 250) return; lt = t;
    const scene = Math.hypot(lx - FR0[0], lz - FR0[1]) < 4000 ? 'fr' : Math.hypot(lx - RIDE0[0], lz - RIDE0[1]) < 4000 ? 'ride' : 'dc';
    if (scene !== lastScene) { lastScene = scene; SG.fr.visible = scene === 'fr'; SG.ride.visible = scene === 'ride'; DCG.visible = scene === 'dc'; if (scene !== 'ride' && RIDE.on) RIDE.on = false; }
    if (scene === 'dc') { const alt = Math.max(0, _c.y - (out.ground(lx, lz) || 0));
      const dCh = Math.min((LITE ? 1800 : QUEST ? 3000 : 6500) + alt * 3, LITE ? 4000 : QUEST ? 7000 : 40000), dTr = (LITE ? 900 : QUEST ? 1800 : 4500) + alt * 2;
      for (const C of chunks.values()) if (C.g) C.g.visible = Math.hypot(C.cx - lx, C.cz - lz) < dCh + 700;
      for (const c of treeCells) { const v = Math.hypot(c.cx - lx, c.cz - lz) < dTr + 1400; c.ms.forEach(m => m.visible = v); }
      if (st.headstones) st.headstones.im.visible = Math.hypot(st.headstones.cx - lx, st.headstones.cz - lz) < 1600 && alt < 400;
      { const s3 = sc().object3D; if (alt > 1200) { if (!out._af) out._af = new THREE.Fog(0xc9d5e0, 1, 2); if (s3.fog !== out._af) { out._of = s3.fog; s3.fog = out._af; } out._af.near = alt * 2.2; out._af.far = alt * 6 + 24000; } else if (s3.fog === out._af && out._of) s3.fog = out._of; }
      LAB.visible = alt > 450; if (out._bAir) out._bAir.visible = alt > 900; if (out._slab) for (let i = 0; i < STONES.length; i++) out._slab[i].visible = alt < 300 && Math.hypot(STONES[i].x - lx, STONES[i].z - lz) < 60; }
    syncHits(_c); };
  out.stats = () => { let tris = 0, draws = 0; grp.traverse(o => { if (o.isMesh && visibleChain(o)) { draws++; const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; tris += n / 3 * (o.isInstancedMesh ? o.count : 1); } }); return {tris: Math.round(tris), draws, built: st.tris, ms: Math.round(performance.now() - st.t0), tier: TIER}; };
  out.dispose = () => syncHits(_c, true);
  W3D.dcCity = out;
  return out;
}
};
})();
