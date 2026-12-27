/* Boston University, Charles River Campus, at its real place in the Boston real-earth frame (Dec 5 2026: "[tennis] courts indoor
   and outdoor so I can see them in VR when I'm at Walker - look across the Charles River and see exactly where the tennis complex is",
   then "build out the entire BU campus").
   Stage 2: the whole Charles River Campus (see the campus section; data /raynham/vr/w3d/bu/bu-campus.json). Stage 1: BU tennis.
   - Track & Tennis Center (indoor): OSM way 29930171, 100 Ashford St, Boston MA 02215 (goterriers.com: opened 2002, 200 m banked
     6-lane oval, four doubles courts on the infield with motorized netting, 1,500 fixed seats). Footprint ~106 x 72 m; height estimated.
   - Outdoor courts: OSM ways 619598470/1/2 (three lit courts on the north side of Nickerson Field, West Campus).
   Coordinates from OSM, placed through RE.anchors.boston exactly like walker.js. Google tiles are cut out under our pieces with a second
   mask texture (realearth.js jfMask2 / jfM2B); the TTC footprint is also cut from tile collision so you can walk inside.
   Pins with distance labels show both from far away (e.g. from Walker across the Charles). ?spot=bu-tennis (outdoor courts),
   bu-tennis-indoor, bu-tennis-view (Walker Memorial steps looking across the river at them). Sky/lighting untouched: night windows
   follow W3D.clipU.jfNi (daynight). */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent);
const SPOT_IDS = ['bu-campus', 'bu-campus-overview', 'bu-gsu', 'bu-student-center', 'bu-marsh-chapel', 'marsh-plaza', 'bu-marsh-plaza', 'bu-agganis', 'bu-fitrec', 'bu-nickerson', 'bu-case-gym', 'bu-cas', 'bu-mugar', 'bu-cds', 'bu-tennis', 'bu-tennis-outdoor', 'bu-tennis-indoor', 'bu-tennis-center', 'bu-tennis-view', 'walker-bu-tennis', 'bu-tennis-complex', 'boston-university-tennis'];
window.FP_BU_SPOTS = window.FP_BU_SPOTS || {}; SPOT_IDS.forEach(k => { window.FP_BU_SPOTS[k] = 1; });
const TTC_LL = [[42.354157, -71.1229818], [42.3543159, -71.1242537], [42.3549512, -71.1241115], [42.3547972, -71.1228501]];   // p0-p1 = south side on Ashford St
const COURT_LL = [[[42.3540672, -71.119836], [42.3542708, -71.1197461], [42.3542407, -71.119621], [42.3540371, -71.1197109]],
  [[42.3542303, -71.119578], [42.3542, -71.1194524], [42.3539964, -71.1195422], [42.3540267, -71.1196679]],
  [[42.3542043, -71.1194036], [42.3541739, -71.1192776], [42.3539703, -71.1193674], [42.3540006, -71.1194934]]];
const H_TTC = 13.5, H_ROOF = 5.5;

/* ---------- frame (same as walker.js) ---------- */
function kxy(lat) { const p = lat * Math.PI / 180; return {kx: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), ky: 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p)}; }
let A = null;
function anchor() {
  const RE = W3D.realEarth, D = W3D.cities && W3D.cities.DEFS && W3D.cities.DEFS.boston; if (!D) return null; let a = null;
  if (RE && RE.anchors && RE.anchors.boston) a = RE.anchors.boston; else if (RE && RE.anchor === 'boston' && RE.A) a = RE.A;
  else if (D.lat !== undefined) a = {lat: D.lat, lon: D.lon, x: D.x, z: D.z}; else a = {lat: 42.3594, lon: -71.0664, x: D.x, z: D.z};
  const k = kxy(a.lat); return {lat: a.lat, lon: a.lon, x: a.x !== undefined ? a.x : D.x, z: a.z !== undefined ? a.z : D.z, kx: a.kx || k.kx, ky: a.ky || k.ky};
}
const ll = (lat, lon) => [A.x + (lon - A.lon) * A.kx, A.z - (lat - A.lat) * A.ky];

/* ---------- geometry helpers: buckets of non-indexed triangles per material ---------- */
function Bag() { const b = {}; return {
  tri(m, P, N, U) { const o = b[m] || (b[m] = {p: [], n: [], u: []}); o.p.push(...P); o.n.push(...N); o.u.push(...U); },
  geo(m, g) { g = g.index ? g.toNonIndexed() : g; const o = b[m] || (b[m] = {p: [], n: [], u: []}); const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : new Float32Array(p.length / 3 * 2);
    for (let i = 0; i < p.length; i++) o.p.push(p[i]); for (let i = 0; i < n.length; i++) o.n.push(n[i]); for (let i = 0; i < u.length; i++) o.u.push(u[i]); g.dispose(); },
  flush(grp, M, name) { let t = 0; for (const k of Object.keys(b)) { const o = b[k]; if (!o.p.length) continue; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, M[k]); m.name = name + '-' + k; m.matrixAutoUpdate = false; m.updateMatrix(); grp.add(m); t += o.p.length / 9; delete b[k]; } return t; } }; }
// quad a,b,c,d (counter-clockwise seen from the front), uv rect
function quad(bag, m, a, b, c, d, u0, v0, u1, v1) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
  bag.tri(m, [...a, ...b, ...c, ...a, ...c, ...d], [...n, ...n, ...n, ...n, ...n, ...n], [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1]);
}
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
function canvasTex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c);
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = QUEST ? 2 : 4; t.colorSpace = THREE.SRGBColorSpace; return t; }   // canvas colours are sRGB: without this they were read as linear and BU rendered washed-out / too bright

/* ---------- textures + materials (made once) ---------- */
let M = null;
function mats() {
  if (M) return M; M = {};
  const lamb = (o) => new THREE.MeshLambertMaterial(o);
  const court = canvasTex(256, 512, (g, w, h) => {   // one doubles court with its surround: 18.3 x 36.6 m -> canvas
    const s = w / 18.3; g.fillStyle = '#3f7a4a'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2;
    g.fillStyle = '#2f5f9e'; g.fillRect(cx - 5.485 * s, cy - 11.885 * s, 10.97 * s, 23.77 * s); g.strokeStyle = '#f4f4f4'; g.lineWidth = Math.max(2, 0.05 * s);
    g.strokeRect(cx - 5.485 * s, cy - 11.885 * s, 10.97 * s, 23.77 * s); g.strokeRect(cx - 4.115 * s, cy - 11.885 * s, 8.23 * s, 23.77 * s);
    g.beginPath(); g.moveTo(cx - 4.115 * s, cy - 6.4 * s); g.lineTo(cx + 4.115 * s, cy - 6.4 * s); g.moveTo(cx - 4.115 * s, cy + 6.4 * s); g.lineTo(cx + 4.115 * s, cy + 6.4 * s);
    g.moveTo(cx, cy - 6.4 * s); g.lineTo(cx, cy + 6.4 * s); g.moveTo(cx, cy - 11.885 * s); g.lineTo(cx, cy - 11.6 * s); g.moveTo(cx, cy + 11.885 * s); g.lineTo(cx, cy + 11.6 * s); g.stroke(); });
  const track = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#b5482c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1e6dc'; for (let i = 0; i <= 6; i++) g.fillRect(Math.round(i * (w - 2) / 6), 0, 2, h); }, true);
  const panel = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#b9b4a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#a8a397'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h); }, true);
  const brick = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8a4a36'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a3e2d'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } }, true);
  const net = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(20,30,25,0.95)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, true);
  M.court = lamb({side: THREE.DoubleSide, map: court, emissive: 0xffffff, emissiveMap: court, emissiveIntensity: 0});
  M.courtIn = lamb({side: THREE.DoubleSide, map: court, emissive: 0xffffff, emissiveMap: court, emissiveIntensity: 0.55});
  M.track = lamb({side: THREE.DoubleSide, map: track, emissive: 0xffffff, emissiveMap: track, emissiveIntensity: 0.5});
  M.floor = lamb({color: 0x55606a, emissive: 0x2a3036, side: THREE.DoubleSide}); M.slab = lamb({color: 0x4f6b52, side: THREE.DoubleSide}); M.apron = lamb({color: 0x8f8d86, side: THREE.DoubleSide});
  M.panel = lamb({map: panel, side: THREE.DoubleSide}); M.brick = lamb({map: brick, side: THREE.DoubleSide});
  M.roof = lamb({color: 0xc9ccd0, side: THREE.DoubleSide, emissive: 0x000000}); M.trim = lamb({color: 0xe8e4da});
  M.glass = lamb({color: 0x2c3c4c, emissive: 0xffd9a0, emissiveIntensity: 0.15, side: THREE.DoubleSide});
  M.seat = lamb({color: 0xcc0000, emissive: 0x550000}); M.conc = lamb({color: 0x9a978f, emissive: 0x3a3936, side: THREE.DoubleSide});
  M.ilining = lamb({color: 0xb8b4a8, emissive: 0x77736a, side: THREE.DoubleSide}); M.conc.emissive = new THREE.Color(0x66645e); M.floor.emissive = new THREE.Color(0x4a525a); M.track.emissiveIntensity = 0.95; M.courtIn.emissiveIntensity = 0.95;   // the hall is lit inside, day or night
  M.steel = lamb({color: 0x5c6670, emissive: 0x2c3238}); M.dark = lamb({color: 0x1d2228, emissive: 0x0a0c0e});
  M.lamp = new THREE.MeshBasicMaterial({color: 0xfff4d8}); M.netIn = lamb({map: net, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, emissive: 0x111111});
  M.fence = lamb({map: net.clone(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide}); M.fence.map.needsUpdate = true; M.fence.map.repeat.set(1, 1);
  M.pin = new THREE.MeshBasicMaterial({color: 0xcc0000, transparent: true, opacity: 0.55, fog: false, depthWrite: false});
  return M;
}
function label(lines, o) {   // canvas plane (two-sided), unlit
  o = o || {}; const w = o.w || 512, h = o.h || 128;
  const t = canvasTex(w, h, (g) => { g.fillStyle = o.bg || '#7a0000'; g.fillRect(0, 0, w, h); g.strokeStyle = o.fg || '#ffffff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = o.fg || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length;
    lines.forEach((s, i) => { g.font = (i === 0 ? '700 ' : '500 ') + Math.round((o.fs || 44) * (i === 0 ? 1 : 0.7)) + 'px Georgia, serif'; g.fillText(s, w / 2, h * (i + 0.5) / n + (n > 1 ? (i === 0 ? 4 : -4) : 0)); }); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.mw || 8, (o.mw || 8) * h / w), new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, fog: o.fog !== false}));
  m.userData.tex = t; return m;
}

/* ---------- sites ---------- */
const S = {ttc: {grp: null, int: null, y: 3, fitN: 0, fitT: 0}, crt: {grp: null, y: 3, fitN: 0, fitT: 0}};
let pins = null, mask = null;
function rectFrame(LL) {   // centre, unit axes (u along p0->p1), lengths, local converter
  const P = LL.map(p => ll(p[0], p[1])); const c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  const ux = P[1][0] - P[0][0], uz = P[1][1] - P[0][1], L = Math.hypot(ux, uz), vx = P[3][0] - P[0][0], vz = P[3][1] - P[0][1], W = Math.hypot(vx, vz);
  const u = [ux / L, uz / L]; const s = Math.sign(vx * -u[1] + vz * u[0]) || 1;   // v = s * (-uz, ux)
  return {c, u, L, W, s, P, rot: Math.atan2(-u[1], u[0]),
    toW: (a, b) => [c[0] + u[0] * a - s * u[1] * b, c[1] + u[1] * a + s * u[0] * b],
    toL: (x, z) => { const dx = x - c[0], dz = z - c[1]; return [dx * u[0] + dz * u[1], s * (-dx * u[1] + dz * u[0])]; }};
}
// local frame of a rect group: x = a (along u), z = b * s'  (we place the group with rotation.y = rot, so local +z = (-uz, ux) = s * v)
function placeRect(g, F, y) { g.position.set(F.c[0], y, F.c[1]); g.rotation.set(0, F.rot, 0); g.updateMatrixWorld(true); }

/* Track & Tennis Center exterior: brick base, metal panel walls, clerestory glazing band, shallow barrel roof, entrance canopy on Ashford St */
function buildTTC() {
  const F = S.ttc.F = rectFrame(TTC_LL), M = mats(), bag = Bag(), g = new THREE.Group(); g.name = 'bu-ttc';
  const hl = F.L / 2, hw = F.W / 2, z = b => F.s * b;   // b < 0 = south (Ashford St) side
  const C = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const w = (y0, y1, m, vs) => { const a = [p[0], y0, z(p[1])], b = [q[0], y0, z(q[1])], c = [q[0], y1, z(q[1])], d = [p[0], y1, z(p[1])];
      if (F.s > 0) quad(bag, m, b, a, d, c, len / 6, y0 / vs, 0, y1 / vs); else quad(bag, m, a, b, c, d, 0, y0 / vs, len / 6, y1 / vs); };
    w(-4, 4.2, 'brick', 4); w(4.2, H_TTC, 'panel', 6);
    // glazing band (slightly proud) all round, broken at the corners
    const o = 0.12, nx = (q[1] - p[1]) / len, nz = -(q[0] - p[0]) / len;   // outward normal in (a,b)
    const pa = [p[0] + (q[0] - p[0]) * 0.04 + nx * o, p[1] + (q[1] - p[1]) * 0.04 + nz * o], qa = [p[0] + (q[0] - p[0]) * 0.96 + nx * o, p[1] + (q[1] - p[1]) * 0.96 + nz * o];
    const A1 = [pa[0], 9.4, z(pa[1])], B1 = [qa[0], 9.4, z(qa[1])], C1 = [qa[0], 12.2, z(qa[1])], D1 = [pa[0], 12.2, z(pa[1])];
    if (F.s > 0) quad(bag, 'glass', B1, A1, D1, C1, 0, 0, 1, 1); else quad(bag, 'glass', A1, B1, C1, D1, 0, 0, 1, 1); }
  // barrel roof across the short side, ribs along the long side
  const N = 14; for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, b0 = -hw + F.W * t0, b1 = -hw + F.W * t1, y0 = H_TTC + H_ROOF * Math.sin(Math.PI * t0), y1 = H_TTC + H_ROOF * Math.sin(Math.PI * t1);
    const a = [-hl, y0, z(b0)], b = [hl, y0, z(b0)], c = [hl, y1, z(b1)], d = [-hl, y1, z(b1)]; if (F.s > 0) quad(bag, 'roof', a, b, c, d, 0, 0, 1, 1); else quad(bag, 'roof', b, a, d, c, 0, 0, 1, 1);
    for (const e of [-hl, hl]) { const sh = [[e, H_TTC, z(b0)], [e, y0, z(b0)], [e, y1, z(b1)], [e, H_TTC, z(b1)]]; quad(bag, 'panel', sh[0], sh[3], sh[2], sh[1], 0, 0, 1, 1); } }
  // entrance: canopy + glass doors in the middle of the Ashford St side
  { const za = z(-hw + 0.2), zb = z(-hw - 6); bag.geo('trim', box(-14, 14, 5.0, 5.6, Math.min(za, zb), Math.max(za, zb))); }
  bag.geo('glass', box(-9, 9, 0, 4.6, z(-hw) - 0.18, z(-hw) + 0.18));
  for (const x of [-13.5, 13.5]) bag.geo('steel', box(x - 0.2, x + 0.2, 0, 5.0, z(-hw - 5.6) - 0.2, z(-hw - 5.6) + 0.2));
  // apron (covers the tile cut ring), sidewalk-coloured
  { const e = 3.2; const a = [-hl - e, 0.12, z(-hw - e)], b = [hl + e, 0.12, z(-hw - e)], c = [hl + e, 0.12, z(hw + e)], d = [-hl - e, 0.12, z(hw + e)]; if (F.s > 0) quad(bag, 'apron', d, c, b, a, 0, 0, 1, 1); else quad(bag, 'apron', a, b, c, d, 0, 0, 1, 1); }
  g.userData.tris = bag.flush(g, M, 'bu-ttc');
  const sg = label(['BOSTON UNIVERSITY', 'TRACK & TENNIS CENTER'], {w: 1024, h: 192, mw: 22, fs: 64}); sg.position.set(0, 7.4, z(-hw) + (F.s > 0 ? -0.25 : 0.25)); sg.rotation.y = F.s > 0 ? Math.PI : 0; sg.name = 'bu-ttc-sign'; g.add(sg);
  return g;
}
/* interior: 200 m banked oval (6 lanes), four doubles courts on the infield with netting between, north grandstand, lights, scoreboard */
function buildTTCInt() {
  const F = S.ttc.F, M = mats(), bag = Bag(), g = new THREE.Group(); g.name = 'bu-ttc-int'; const hl = F.L / 2, hw = F.W / 2, z = b => F.s * b;
  { const a = [-hl + 0.3, 0.04, z(-hw + 0.3)], b = [hl - 0.3, 0.04, z(-hw + 0.3)], c = [hl - 0.3, 0.04, z(hw - 0.3)], d = [-hl + 0.3, 0.04, z(hw - 0.3)]; if (F.s > 0) quad(bag, 'floor', d, c, b, a, 0, 0, 1, 1); else quad(bag, 'floor', a, b, c, d, 0, 0, 1, 1); }
  const bc = -hw + (F.W - 13) / 2 + 0.5, R0 = 16, LW = 7.3, ST = 48, NS = QUEST || LITE ? 24 : 40;
  // centre line of lane 1 inner edge: two straights (|a| <= ST/2) + two semicircles
  const pts = []; const per = 2 * ST + 2 * Math.PI * R0;
  const at = (s) => { s = ((s % per) + per) % per; if (s < ST) return {a: -ST / 2 + s, b: -R0, nx: 0, nb: -1, turn: 0};
    s -= ST; if (s < Math.PI * R0) { const th = -Math.PI / 2 + s / R0; return {a: ST / 2 + R0 * Math.cos(th), b: R0 * Math.sin(th), nx: Math.cos(th), nb: Math.sin(th), turn: 1}; }
    s -= Math.PI * R0; if (s < ST) return {a: ST / 2 - s, b: R0, nx: 0, nb: 1, turn: 0};
    s -= ST; const th = Math.PI / 2 + s / R0; return {a: -ST / 2 + R0 * Math.cos(th), b: R0 * Math.sin(th), nx: Math.cos(th), nb: Math.sin(th), turn: 1}; };
  const bank = (s) => { s = ((s % per) + per) % per; const e = [ST, ST + Math.PI * R0, 2 * ST + Math.PI * R0, per]; const ramp = 9;   // full bank in the turns, eased on the straights
    let d = Infinity; const segs = [[ST, ST + Math.PI * R0], [2 * ST + Math.PI * R0, per]]; for (const [s0, s1] of segs) { if (s >= s0 && s <= s1) return 1; d = Math.min(d, Math.abs(s - s0), Math.abs(s - s1), Math.abs(s + per - s0), Math.abs(s - per - s1)); } void e; return Math.max(0, 1 - d / ramp); };
  const n = Math.round(per / 2.5); for (let i = 0; i <= n; i++) { const s = i / n * per, p = at(s); pts.push({s, p, h: 2.44 * bank(s)}); }
  for (let i = 0; i < n; i++) { const A0 = pts[i], B0 = pts[i + 1];
    const iA = [A0.p.a, 0.32, z(bc + A0.p.b)], iB = [B0.p.a, 0.32, z(bc + B0.p.b)], oA = [A0.p.a + A0.p.nx * LW, 0.32 + A0.h, z(bc + A0.p.b + A0.p.nb * LW)], oB = [B0.p.a + B0.p.nx * LW, 0.32 + B0.h, z(bc + B0.p.b + B0.p.nb * LW)];
    const v0 = A0.s / 10, v1 = B0.s / 10; if (F.s > 0) quad(bag, 'track', iA, oA, oB, iB, 0, v0, 1, v1); else quad(bag, 'track', oA, iA, iB, oB, 1, v0, 0, v1);
    const gA = [oA[0], 0.04, oA[2]], gB = [oB[0], 0.04, oB[2]]; quad(bag, 'conc', gA, gB, oB, oA, 0, 0, 1, 1); quad(bag, 'conc', gB, gA, oA, oB, 0, 0, 1, 1);
    const kA = [iA[0], 0.04, iA[2]], kB = [iB[0], 0.04, iB[2]]; quad(bag, 'conc', kA, kB, iB, iA, 0, 0, 1, 1); quad(bag, 'conc', kB, kA, iA, iB, 0, 0, 1, 1); }
  // four doubles courts on the infield: long axis across the building, side by side along it
  for (let i = 0; i < 4; i++) { const ca = (i - 1.5) * 13.2, w2 = 6.6, l2 = 15.5; const a = [ca - w2, 0.08, z(bc - l2)], b = [ca + w2, 0.08, z(bc - l2)], c = [ca + w2, 0.08, z(bc + l2)], d = [ca - w2, 0.08, z(bc + l2)];
    const uL = (18.3 - 13.2) / 2 / 18.3, vL = (36.6 - 31) / 2 / 36.6; if (F.s > 0) quad(bag, 'courtIn', d, c, b, a, uL, 1 - vL, 1 - uL, vL); else quad(bag, 'courtIn', a, b, c, d, uL, vL, 1 - uL, 1 - vL);
    bag.geo('dark', box(ca - 6.4, ca + 6.4, 0.08, 1.0, z(bc) - 0.02, z(bc) + 0.02)); for (const s of [-6.4, 6.4]) bag.geo('steel', box(ca + s - 0.05, ca + s + 0.05, 0, 1.07, z(bc) - 0.05, z(bc) + 0.05));
    if (i < 3) { const xa = ca + 6.6; quad(bag, 'netIn', [xa, 0.1, z(bc - l2)], [xa, 0.1, z(bc + l2)], [xa, 4.2, z(bc + l2)], [xa, 4.2, z(bc - l2)], 0, 0, 31, 4.1); } }
  // north grandstand (1,500 seats): 11 stepped rows of scarlet seats
  for (let r = 0; r < 11; r++) { const b0 = hw - 12.6 + r * 1.05, y = 0.6 + r * 0.5; bag.geo('conc', box(-hl + 8, hl - 8, 0, y, z(b0) - 0.53, z(b0) + 0.53)); bag.geo('seat', box(-hl + 8.4, hl - 8.4, y, y + 0.42, z(b0 + 0.15) - 0.2, z(b0 + 0.15) + 0.2)); }
  bag.geo('steel', box(-hl + 8, hl - 8, 0.6, 1.6, z(hw - 13.2) - 0.04, z(hw - 13.2) + 0.04));
  // lights + scoreboard + trusses
  for (let a = -hl + 8; a <= hl - 8; a += QUEST ? 16 : 11) { bag.geo('steel', box(a - 0.25, a + 0.25, H_TTC - 0.2, H_TTC + 0.4, z(-hw + 1), z(hw - 1)).translate(0, 0, 0)); for (let b = -hw + 8; b <= hw - 8; b += 14) bag.geo('lamp', box(a - 0.7, a + 0.7, H_TTC - 0.45, H_TTC - 0.25, z(b) - 0.7, z(b) + 0.7)); }
  bag.geo('dark', box(-7, 7, 7.5, 11.5, z(-hw + 0.8) - 0.3, z(-hw + 0.8) + 0.3));
  // inner lining: walls to the roof line + the barrel ceiling, a little inside the exterior skin (lit, so the hall reads bright day or night)
  { const Ci = [[-hl + 0.12, -hw + 0.12], [hl - 0.12, -hw + 0.12], [hl - 0.12, hw - 0.12], [-hl + 0.12, hw - 0.12]];
    for (let i = 0; i < 4; i++) { const p = Ci[i], q = Ci[(i + 1) % 4]; quad(bag, 'ilining', [p[0], 0.04, z(p[1])], [q[0], 0.04, z(q[1])], [q[0], H_TTC - 0.1, z(q[1])], [p[0], H_TTC - 0.1, z(p[1])], 0, 0, 1, 1); }
    const N2 = 14; for (let k = 0; k < N2; k++) { const t0 = k / N2, t1 = (k + 1) / N2, b0 = -hw + 0.12 + (F.W - 0.24) * t0, b1 = -hw + 0.12 + (F.W - 0.24) * t1, y0 = H_TTC - 0.1 + (H_ROOF - 0.25) * Math.sin(Math.PI * t0), y1 = H_TTC - 0.1 + (H_ROOF - 0.25) * Math.sin(Math.PI * t1);
      quad(bag, 'ilining', [-hl + 0.12, y0, z(b0)], [hl - 0.12, y0, z(b0)], [hl - 0.12, y1, z(b1)], [-hl + 0.12, y1, z(b1)], 0, 0, 1, 1); } }
  g.userData.tris = bag.flush(g, M, 'bu-ttc-int');
  const sb = label(['TERRIERS', 'TRACK & TENNIS'], {w: 512, h: 160, mw: 12, bg: '#111', fg: '#ffcc33'}); sb.position.set(0, 9.5, z(-hw + 0.8) + (F.s > 0 ? 0.35 : -0.35)); sb.rotation.y = F.s > 0 ? 0 : Math.PI; g.add(sb);
  return g;
}
/* outdoor courts: slab over the tile cut, three lit courts, nets, fence, six light poles */
function buildCourts() {
  const P = COURT_LL.map(rectFrame), F = S.crt.F = P[1], M = mats(), bag = Bag(), g = new THREE.Group(); g.name = 'bu-courts';
  // each court in F's local frame (all three are parallel); OSM rect = the playing lines (23.8 x 10.9 m)
  const loc = P.map(f => F.toL(f.c[0], f.c[1])); const longU = F.L > F.W;   // u is the long axis?
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; const hx = (longU ? 18.3 : 10.97 + 7.3) / 2, hz = (longU ? 10.97 + 7.3 : 18.3) / 2;
  let gap = 18.3; for (let i = 1; i < loc.length; i++) gap = Math.min(gap, Math.hypot(loc[i][0] - loc[i - 1][0], loc[i][1] - loc[i - 1][1])); const HW = Math.min(9.15, gap / 2), HL = 15.5;
  for (const [a, b] of loc) { const ha = longU ? HL : HW, hb = longU ? HW : HL; a0 = Math.min(a0, a - ha); a1 = Math.max(a1, a + ha); b0 = Math.min(b0, b - hb); b1 = Math.max(b1, b + hb); }
  void hx; void hz; const zz = b => F.s * b; S.crt.box = [a0, a1, b0, b1];
  const slab = (e, y, m) => { const a = [a0 - e, y, zz(b0 - e)], b = [a1 + e, y, zz(b0 - e)], c = [a1 + e, y, zz(b1 + e)], d = [a0 - e, y, zz(b1 + e)]; if (F.s > 0) quad(bag, m, d, c, b, a, 0, 0, 1, 1); else quad(bag, m, a, b, c, d, 0, 0, 1, 1); };
  slab(2.2, 0.14, 'apron'); slab(0, 0.2, 'slab');
  for (const [a, b] of loc) { const ha = longU ? HL : HW, hb = longU ? HW : HL, cu = HW / 18.3, cv = HL / 36.6; const A0 = [a - ha, 0.25, zz(b - hb)], B0 = [a + ha, 0.25, zz(b - hb)], C0 = [a + ha, 0.25, zz(b + hb)], D0 = [a - ha, 0.25, zz(b + hb)];
    // texture is portrait (long axis = v)
    if (longU) { if (F.s > 0) { bag.tri('court', [...D0, ...C0, ...B0, ...D0, ...B0, ...A0], Array(18).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), [0.5 + cu, 0.5 - cv, 0.5 + cu, 0.5 + cv, 0.5 - cu, 0.5 + cv, 0.5 + cu, 0.5 - cv, 0.5 - cu, 0.5 + cv, 0.5 - cu, 0.5 - cv]); } else { bag.tri('court', [...A0, ...B0, ...C0, ...A0, ...C0, ...D0], Array(18).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), [0.5 - cu, 0.5 - cv, 0.5 - cu, 0.5 + cv, 0.5 + cu, 0.5 + cv, 0.5 - cu, 0.5 - cv, 0.5 + cu, 0.5 + cv, 0.5 + cu, 0.5 - cv]); } }
    else { if (F.s > 0) quad(bag, 'court', D0, C0, B0, A0, 0.5 - cu, 0.5 + cv, 0.5 + cu, 0.5 - cv); else quad(bag, 'court', A0, B0, C0, D0, 0.5 - cu, 0.5 - cv, 0.5 + cu, 0.5 + cv); }
    // net across the middle of the long axis
    if (longU) { bag.geo('dark', box(a - 0.02, a + 0.02, 0.15, 1.05, zz(b) - 6.4, zz(b) + 6.4)); for (const s of [-6.4, 6.4]) bag.geo('steel', box(a - 0.05, a + 0.05, 0.12, 1.07, zz(b + s) - 0.05, zz(b + s) + 0.05)); }
    else { bag.geo('dark', box(a - 6.4, a + 6.4, 0.15, 1.05, zz(b) - 0.02, zz(b) + 0.02)); for (const s of [-6.4, 6.4]) bag.geo('steel', box(a + s - 0.05, a + s + 0.05, 0.12, 1.07, zz(b) - 0.05, zz(b) + 0.05)); } }
  // fence (3.6 m chain link) + posts; light poles at the corners and middles of the long sides
  const C = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    quad(bag, 'fence', [p[0], 0.1, zz(p[1])], [q[0], 0.1, zz(q[1])], [q[0], 3.7, zz(q[1])], [p[0], 3.7, zz(p[1])], 0, 0, len / 0.6, 3.6 / 0.6);
    for (let t = 0; t <= len; t += 3.05) { const x = p[0] + (q[0] - p[0]) * t / len, b = p[1] + (q[1] - p[1]) * t / len; bag.geo('steel', box(x - 0.04, x + 0.04, 0.1, 3.8, zz(b) - 0.04, zz(b) + 0.04)); } }
  const longA = (a1 - a0) > (b1 - b0), poles = [];
  for (const t of [0, 0.5, 1]) for (const side of [0, 1]) { if (longA) poles.push([a0 + (a1 - a0) * t, side ? b1 + 0.6 : b0 - 0.6]); else poles.push([side ? a1 + 0.6 : a0 - 0.6, b0 + (b1 - b0) * t]); }
  for (const [a, b] of poles) { bag.geo('steel', new THREE.CylinderGeometry(0.11, 0.16, 12, 6).translate(a, 6, zz(b))); bag.geo('lamp', box(a - 0.7, a + 0.7, 11.6, 12.1, zz(b) - 0.35, zz(b) + 0.35)); }
  g.userData.tris = bag.flush(g, M, 'bu-courts');
  const sg = label(['BU OUTDOOR TENNIS COURTS', 'West Campus - Nickerson Field'], {w: 768, h: 160, mw: 7}); const sp = longA ? [(a0 + a1) / 2, b1 + 1.5] : [a1 + 1.5, (b0 + b1) / 2];
  sg.position.set(sp[0], 2.4, zz(sp[1])); sg.rotation.y = longA ? (F.s > 0 ? 0 : Math.PI) : Math.PI / 2; g.add(sg);
  return g;
}
/* pins: slim scarlet mast + a distance label that keeps a readable size; only from >300 m away */
function makePin(text) {
  const g = new THREE.Group(); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true).translate(0, 0.5, 0), M.pin); mast.name = 'bu-pin-mast'; g.add(mast);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, fog: false, transparent: true, depthWrite: false, depthTest: false, opacity: 0.92})); sp.renderOrder = 20; sp.name = 'bu-pin-label'; g.add(sp);   // a locator: shows through buildings in between
  g.userData = {mast, sp, c, t, text, km: -1}; return g;
}
function drawPin(pn, km) { const u = pn.userData; if (Math.abs(u.km - km) < 0.05) return; u.km = km; const g = u.c.getContext('2d'); g.clearRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(122,0,0,0.78)'; g.beginPath(); g.moveTo(16, 8); g.lineTo(496, 8); g.lineTo(496, 96); g.lineTo(276, 96); g.lineTo(256, 122); g.lineTo(236, 96); g.lineTo(16, 96); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 34px Georgia, serif'; g.fillText(u.text, 256, 46); g.font = '600 30px system-ui, sans-serif'; g.fillText(km.toFixed(1) + ' km', 256, 84); u.t.needsUpdate = true; }

/* ---------- tile cut mask (jfMask2): R = hide Google tiles (visual), G = also no tile collision (walk inside) ---------- */
function buildMask() {
  const RE = W3D.realEarth, U = W3D.clipU; if (!U || !U.jfM2B) return; const ttc = S.ttc.F, crt = S.crt.F; if (!ttc || !crt) return;
  const xs = [...ttc.P.map(p => p[0]), crt.c[0]], zs = [...ttc.P.map(p => p[1]), crt.c[1]];
  if (CAMPUS.data && CAMPUS.F) { const D = CAMPUS.data, F = CAMPUS.F; for (const o of D.b) for (let i = 0; i < o.f.length; i += 8) { xs.push(F.ox + o.f[i] * F.sx); zs.push(F.oz + o.f[i + 1] * F.sz); } }
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 200, x0 = cx - size / 2, z0 = cz - size / 2, N = CAMPUS.grp ? (QUEST || LITE ? 1536 : 2048) : (QUEST || LITE ? 512 : 1024), k = N / size;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  const poly = (F, a0, a1, b0, b1, col) => { g.fillStyle = col; g.beginPath(); [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].forEach((p, i) => { const w = F.toW(p[0], p[1]); const X = (w[0] - x0) * k, Y = (w[1] - z0) * k; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); g.fill(); };
  poly(ttc, -ttc.L / 2 - 1.6, ttc.L / 2 + 1.6, -ttc.W / 2 - 1.6, ttc.W / 2 + 1.6, '#ff0000');           // tiles hidden out to 1.6 m (apron covers 3.2 m)
  poly(ttc, -ttc.L / 2 + 0.5, ttc.L / 2 - 0.5, -ttc.W / 2 + 0.5, ttc.W / 2 - 0.5, '#ffff00');           // inside: no tile collision either
  const bx = S.crt.box; if (bx) poly(crt, bx[0] - 1.0, bx[1] + 1.0, bx[2] - 1.0, bx[3] + 1.0, '#ff0000');
  if (CAMPUS.grp) campusMask(g, x0, z0, k);
  if (mask && mask.tex) mask.tex.dispose();
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false;
  mask = {tex: t, x0, z0, size, px: g.getImageData(0, 0, N, N).data, N};
  U.jfMask2.value = t; U.jfM2B.value.set(x0, z0, size, 0);
  if (RE) RE.mask2At = (x, z) => { if (!mask) return 0; const u = (x - mask.x0) / mask.size, v = (z - mask.z0) / mask.size; if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return 0; return mask.px[(Math.floor(v * mask.N) * mask.N + Math.floor(u * mask.N)) * 4 + 1] / 255; };
}
function clearMask() { const U = W3D.clipU, RE = W3D.realEarth; if (U && U.jfM2B) U.jfM2B.value.set(0, 0, -1, 0); if (RE) RE.mask2At = null; if (mask && mask.tex) mask.tex.dispose(); mask = null; }

/* ---------- Stage 2: the whole Charles River Campus (Kenmore Square -> West Campus) from OSM footprints + heights ----------
   /raynham/vr/w3d/bu/bu-campus.json (build_campus.py): 485 footprints (BU campus multipolygon + the Kenmore-BU Bridge strip between the Pike and
   Storrow Drive), walls 1.2 m proud of the OSM outline, heights from height / building:levels / min_height (CDS stacked parts), style keys,
   labels, road sample points for the grade, Nickerson pitch, Marsh Plaza. Loaded only in the Boston scene within 9 km. Cells of 320 m each
   sit on their own fitted grade; one merged mesh per material per cell. */
const CAMPUS = {data: null, loading: false, cells: [], grp: null, labels: [], extra: null, failed: false};
const CELL = 320;
function campusMats() {
  const M = mats(); if (M.cw) return M;
  const lamb = (o) => new THREE.MeshLambertMaterial(o);
  // facade atlas tile = 4 bays x 4 floors; lit windows (emissive) drawn into a separate map with ~35% of windows on
  const facade = (wall, frame, glass, opt) => { opt = opt || {}; const W = 256, H = 256, bw = W / 4, fh = H / 4;
    const map = canvasTex(W, H, (g) => { g.fillStyle = wall; g.fillRect(0, 0, W, H);
      if (opt.mortar) { g.fillStyle = opt.mortar; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1); }
      if (opt.band) { g.fillStyle = opt.band; for (let f = 0; f < 4; f++) g.fillRect(0, f * fh + fh - 6, W, 5); }
      for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) { const x = b * bw + bw * (opt.ww ? (1 - opt.ww) / 2 : 0.24), y = f * fh + fh * 0.2, w = bw * (opt.ww || 0.52), h = fh * (opt.wh || 0.56);
        g.fillStyle = frame; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = glass; g.fillRect(x, y, w, h); if (opt.arch) { g.beginPath(); g.arc(x + w / 2, y + 1, w / 2, Math.PI, 0); g.fill(); } } }, true);
    const emi = canvasTex(W, H, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); let s = opt.seed || 7;
      for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) { s = (s * 9301 + 49297) % 233280; if (s / 233280 > 0.15) continue; const x = b * bw + bw * (opt.ww ? (1 - opt.ww) / 2 : 0.24), y = f * fh + fh * 0.2, w = bw * (opt.ww || 0.52), h = fh * (opt.wh || 0.56);
        g.fillStyle = s % 3 ? '#d8b67c' : '#c8aa80'; g.fillRect(x, y, w, h); } }, true);
    return lamb({map, emissive: 0xffffff, emissiveMap: emi, emissiveIntensity: 0, side: THREE.DoubleSide}); };
  M.cw = {brick: facade('#8b4636', '#e9e1d0', '#2f3a44', {mortar: '#7c3d2f', seed: 11}), brown: facade('#6e4a36', '#d9cdb5', '#2b3036', {mortar: '#634232', arch: 1, seed: 5}),
    lime: facade('#d8cbae', '#bfb293', '#2e3742', {band: '#c7b995', arch: 1, ww: 0.42, wh: 0.62, seed: 3}), dark: facade('#5a3a2e', '#3b2a22', '#2a3038', {ww: 0.7, wh: 0.5, seed: 17}),
    glass: facade('#33454f', '#1e2a31', '#4f6f80', {ww: 0.92, wh: 0.78, seed: 23}), conc: facade('#a9a49a', '#8f8a80', '#303840', {ww: 0.6, seed: 29})};
  const SK = W3D.seasonKit;
  M.croof = lamb({color: 0x6d6d6b, side: THREE.DoubleSide}); M.croofG = lamb({color: 0x55606a, side: THREE.DoubleSide}); M.slate = lamb({color: 0x4a4f57, side: THREE.DoubleSide});
  M.turf = lamb({color: 0x3e8a3e, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0});
  if (SK && SK.snowTop) { SK.snowTop(M.croof, {up0: 0.4, up1: 0.8, k: 0.78}); SK.snowTop(M.croofG, {up0: 0.4, up1: 0.8, k: 0.78}); SK.snowTop(M.slate, {up0: 0.35, up1: 0.75, k: 0.75}); SK.snowTop(M.turf, {up0: 0.5, up1: 0.85, k: 0.72}); } M.granite = lamb({color: 0xa8a49c, side: THREE.DoubleSide}); M.bronze = lamb({color: 0x6b5235, emissive: 0x1a1208});
  return M;
}
function loadCampus() {
  if (CAMPUS.data || CAMPUS.loading || CAMPUS.failed) return; CAMPUS.loading = true;
  fetch('/raynham/vr/w3d/bu/bu-campus.json?v=1').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => { CAMPUS.data = j; CAMPUS.loading = false; }).catch(() => { CAMPUS.loading = false; CAMPUS.failed = true; });
}
// data-local metres -> world (exact through the live anchor; the file's frame is LAT0/LON0 with its own kx/ky)
function cFrame() { const D = CAMPUS.data, o = ll(D.lat0, D.lon0); return {ox: o[0], oz: o[1], sx: A.kx / D.kx, sz: A.ky / D.ky}; }
function wallsRoof(bag, f, b, h, st, sx, sz, roof) {
  const n = f.length / 2; let run = 0; const pts = []; for (let i = 0; i < n; i++) pts.push([f[2 * i] * sx, f[2 * i + 1] * sz]);
  const skirt = b > 0.5 ? b : -6;   // parts that start high (CDS stack) have no skirt
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 0.05) continue;
    const u0 = run / 12.8, u1 = (run + len) / 12.8; run += len; const y0 = skirt, y1 = h;
    quad(bag, st, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], u0, (y0 - b) / 14, u1, (y1 - b) / 14); }
  // roof
  const v2 = pts.map(p => new THREE.Vector2(p[0], p[1])); let tris; try { tris = THREE.ShapeUtils.triangulateShape(v2, []); } catch (e) { tris = []; }
  const P = [], N = [], U = []; for (const t of tris) for (const k of [t[0], t[2], t[1]]) { P.push(pts[k][0], h, pts[k][1]); N.push(0, 1, 0); U.push(0, 0); }
  if (P.length) bag.tri(roof || 'croof', P, N, U);
}
function gableRoof(bag, obb, h, rise, sx, sz, ox) {   // obb in data-local metres: [cx, cz, ux, uz, L, W]
  const [cx, cz, ux, uz, L, W] = obb, vx = -uz, vz = ux, hl = L / 2 + 0.6, hw = W / 2 + 0.6, P = (a, b, y) => [(cx + ux * a + vx * b) * sx - (ox ? ox[0] : 0), y, (cz + uz * a + vz * b) * sz - (ox ? ox[1] : 0)];
  quad(bag, 'slate', P(-hl, -hw, h), P(hl, -hw, h), P(hl, 0, h + rise), P(-hl, 0, h + rise), 0, 0, 1, 1); quad(bag, 'slate', P(hl, hw, h), P(-hl, hw, h), P(-hl, 0, h + rise), P(hl, 0, h + rise), 0, 0, 1, 1);
  for (const s of [-1, 1]) { const a = P(s * hl, -hw, h), b = P(s * hl, hw, h), c = P(s * hl, 0, h + rise); bag.tri('cw_lime', [...a, ...b, ...c], [0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0.5, 1]); }
}
function archRoof(bag, obb, h, rise, sx, sz) {
  const [cx, cz, ux, uz, L, W] = obb, vx = -uz, vz = ux, hl = L / 2 - 3, hw = W / 2 - 3, P = (a, b, y) => [(cx + ux * a + vx * b) * sx, y, (cz + uz * a + vz * b) * sz], K = 12;
  for (let k = 0; k < K; k++) { const t0 = k / K, t1 = (k + 1) / K, b0 = -hw + 2 * hw * t0, b1 = -hw + 2 * hw * t1, y0 = h + rise * Math.sin(Math.PI * t0), y1 = h + rise * Math.sin(Math.PI * t1);
    quad(bag, 'croofG', P(-hl, b0, y0), P(hl, b0, y0), P(hl, b1, y1), P(-hl, b1, y1), 0, 0, 1, 1);
    for (const s of [-1, 1]) quad(bag, 'brick', P(s * hl, b0, h), P(s * hl, b1, h), P(s * hl, b1, y1), P(s * hl, b0, y0), 0, 0, 0.5, 0.3); }
}
function buildCampus() {
  const D = CAMPUS.data, F = cFrame(), M = campusMats(), s3 = sc().object3D, cells = new Map();
  const cellOf = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  for (const o of D.b) { let cx = 0, cz = 0; const n = o.f.length / 2; for (let i = 0; i < n; i++) { cx += o.f[2 * i]; cz += o.f[2 * i + 1]; } cx /= n; cz /= n; const k = cellOf(cx, cz); if (!cells.has(k)) cells.set(k, {b: [], g: [], y: 3, n: 0, k}); cells.get(k).b.push(o); }
  for (const p of D.g) { const k = cellOf(p[0], p[1]); if (cells.has(k)) cells.get(k).g.push(p); }
  const root = new THREE.Group(); root.name = 'bu-campus'; s3.add(root); CAMPUS.grp = root; CAMPUS.F = F;
  for (const c of cells.values()) { const bag = Bag(), g = new THREE.Group(); g.name = 'bu-cell-' + c.k;
    for (const o of c.b) { const st = M.cw[o.s] ? 'cw_' + o.s : 'cw_brick'; wallsRoof(bag, o.f, o.b, o.h, st, F.sx, F.sz, o.k === 'cds' ? 'croofG' : null);
      if (o.k === 'marsh' && D.x.marsh) gableRoof(bag, D.x.marsh.obb, o.h, 9, F.sx, F.sz);
      if (o.k === 'agganis' && D.x.agganis && o.n) archRoof(bag, D.x.agganis.obb, o.h, 7, F.sx, F.sz); }
    const MM = Object.assign({}, M); for (const k of Object.keys(M.cw)) MM['cw_' + k] = M.cw[k];
    g.userData.tris = bag.flush(g, MM, 'bu-campus'); g.position.set(F.ox, c.y, F.oz); root.add(g); c.grp = g; CAMPUS.cells.push(c); }
  buildExtras(F, M, root); buildLabels(F, root);
}
/* Marsh Plaza + "Free at Last" (Sergio Castillo, 1975: 50 bronze doves rising from a granite base, in memory of Dr. Martin Luther King Jr.),
   Marsh Chapel fleche, CAS tower, Nickerson Field turf + stands */
function buildExtras(F, M, root) {
  const D = CAMPUS.data, bag = Bag(), g = new THREE.Group(); g.name = 'bu-extras'; const W = (x, z) => [x * F.sx, z * F.sz];
  const mp = D.marsh; { const c = W(mp[0], mp[1]), R = 17, K = 40; const P = [], N = [], U = [];
    for (let k = 0; k < K; k++) { const a0 = k / K * Math.PI * 2, a1 = (k + 1) / K * Math.PI * 2; P.push(c[0], 0.22, c[1], c[0] + Math.cos(a1) * R, 0.22, c[1] + Math.sin(a1) * R, c[0] + Math.cos(a0) * R, 0.22, c[1] + Math.sin(a0) * R); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); U.push(0, 0, 0, 0, 0, 0); }
    bag.tri('granite', P, N, U); bag.geo('granite', new THREE.CylinderGeometry(2.4, 2.8, 1.0, 20).scale(1.6, 1, 1).translate(c[0], 0.6, c[1]));
    const dove = new THREE.ConeGeometry(0.22, 0.75, 4).rotateZ(Math.PI / 2); const wing = new THREE.BoxGeometry(0.2, 0.04, 1.2);
    for (let i = 0; i < 50; i++) { const t = i / 49, a = t * 2.4 - 1.2, x = c[0] + Math.sin(a) * 3.2 * (1 - t * 0.4), y = 1.3 + t * 5.6 + Math.sin(i * 1.7) * 0.25, z = c[1] + Math.cos(a) * 1.4 + Math.cos(i * 2.3) * 0.4, r = a + Math.PI / 2;
      bag.geo('bronze', dove.clone().rotateY(r).translate(x, y, z)); bag.geo('bronze', wing.clone().rotateZ(0.3 * Math.sin(i)).rotateY(r).translate(x, y + 0.05, z)); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; bag.geo('cw_lime', new THREE.BoxGeometry(2.4, 0.45, 0.6).rotateY(-a).translate(c[0] + Math.cos(a) * 11, 0.45, c[1] + Math.sin(a) * 11)); } }
  if (D.x.marsh) { const o = D.x.marsh, c = W(o.obb[0], o.obb[1]); bag.geo('slate', new THREE.ConeGeometry(1.3, 13, 6).translate(c[0], o.h + 9 + 6.5, c[1])); bag.geo('cw_lime', new THREE.CylinderGeometry(1.4, 1.6, 3, 6).translate(c[0], o.h + 8, c[1])); }
  if (D.x.cas) { const o = D.x.cas, c = W(o.front[0] + (o.c[0] - o.front[0]) * 0.55, o.front[1] + (o.c[1] - o.front[1]) * 0.55), ang = Math.atan2(o.obb[3], o.obb[2]);
    bag.geo('cw_lime', new THREE.BoxGeometry(11, 42, 11).rotateY(-ang).translate(c[0], 15, c[1])); bag.geo('slate', new THREE.ConeGeometry(6.6, 9, 4).rotateY(Math.PI / 4 - ang).translate(c[0], 40.5, c[1])); }
  if (D.pitch) { const p = []; for (let i = 0; i < D.pitch.length; i += 2) p.push(W(D.pitch[i], D.pitch[i + 1])); const v2 = p.map(q => new THREE.Vector2(q[0], q[1])); const t = THREE.ShapeUtils.triangulateShape(v2, []);
    const P = [], N = [], U = []; for (const tr of t) for (const k of [tr[0], tr[2], tr[1]]) { P.push(p[k][0], 0.2, p[k][1]); N.push(0, 1, 0); U.push(0, 0); } bag.tri('turf', P, N, U);
    // stands along the two long sides of the pitch (10 rows)
    for (const [i0, i1] of [[0, 1], [2, 3]]) { const a = p[i0], b = p[i1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      const mx = p.reduce((s, q) => s + q[0], 0) / p.length, mz = p.reduce((s, q) => s + q[1], 0) / p.length, sgn = ((cx - mx) * nx + (cz - mz) * nz) > 0 ? 1 : -1;
      for (let r = 0; r < 10; r++) { const off = 4 + r * 0.9; bag.geo('conc', new THREE.BoxGeometry(L * 0.8, 0.5 + r * 0.45, 0.9).rotateY(-Math.atan2(dz, dx)).translate(cx + nx * sgn * off, (0.5 + r * 0.45) / 2, cz + nz * sgn * off)); } } }
  const MM = Object.assign({}, M); MM.cw_lime = M.cw.lime; g.userData.tris = bag.flush(g, MM, 'bu-extras');
  // extras share the Marsh Plaza cell grade (re-placed with it)
  g.position.set(F.ox, 3, F.oz); root.add(g); CAMPUS.extra = g;
}
function buildLabels(F, root) {
  const D = CAMPUS.data, top = {}; for (const o of D.b) if (o.k) top[o.k] = Math.max(top[o.k] || 0, o.h);
  for (const o of D.b) { if (!o.n) continue; let cx = 0, cz = 0; const n = o.f.length / 2; for (let i = 0; i < n; i++) { cx += o.f[2 * i]; cz += o.f[2 * i + 1]; } cx /= n; cz /= n;
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(122,0,0,0.82)'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(3, 3, 506, 90);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 40; g.font = '700 ' + fs + 'px Georgia, serif'; while (g.measureText(o.n).width > 480 && fs > 20) { fs -= 2; g.font = '700 ' + fs + 'px Georgia, serif'; } g.fillText(o.n, 256, 50);
    const t = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false})); sp.name = 'bu-label'; sp.scale.set(16, 3, 1);
    sp.userData = {x: F.ox + cx * F.sx, z: F.oz + cz * F.sz, h: (top[o.k] || o.h) + (o.k === 'cas' ? 30 : o.k === 'marsh' ? 26 : 5), cx, cz, tex: t}; root.add(sp); CAMPUS.labels.push(sp); }
}
function dropCampus() { if (CAMPUS.grp) dispose(CAMPUS.grp); CAMPUS.grp = null; CAMPUS.cells = []; CAMPUS.labels.forEach(l => { if (l.userData.tex) l.userData.tex.dispose(); l.material.dispose(); }); CAMPUS.labels = []; CAMPUS.extra = null; }
function fitCampus() {
  const F = CAMPUS.F; if (!F) return; let any = false;
  for (const c of CAMPUS.cells) { const hs = []; const src = c.g.length ? c.g : c.b.slice(0, 6).map(o => [o.f[0], o.f[1]]);
    for (const p of src.slice(0, 24)) { const y = groundY(F.ox + p[0] * F.sx, F.oz + p[1] * F.sz); if (y !== null) hs.push(y); }
    if (hs.length < 2) continue; hs.sort((a, b) => a - b); const y = hs[Math.floor(hs.length * 0.3)]; if (Math.abs(y - c.y) > 0.08) { c.y = y; c.grp.position.y = y; c.grp.updateMatrixWorld(true); any = true; } }
  if (CAMPUS.extra && CAMPUS.data) { const m = CAMPUS.data.marsh, y = groundY(F.ox + m[0] * F.sx, F.oz + (m[1] + 22) * F.sz); if (y !== null && Math.abs(y - CAMPUS.extra.position.y) > 0.08) { CAMPUS.extra.position.y = y; any = true; } }
  return any;
}
function campusTick(cam, ni) {
  const M = mats(); if (M.cw) { const e = 0.42 * ni; for (const k in M.cw) M.cw[k].emissiveIntensity = e; M.turf.emissiveIntensity = 0.0; }
  for (const sp of CAMPUS.labels) { const u = sp.userData, d = Math.hypot(cam.x - u.x, cam.z - u.z); sp.visible = d < 1100; if (!sp.visible) continue;
    const s = Math.max(14, Math.min(60, d * 0.045)); sp.scale.set(s, s * 96 / 512, 1); const c = CAMPUS.cells.find(c => Math.floor(u.cx / CELL) + ',' + Math.floor(u.cz / CELL) === c.k); sp.position.set(u.x, (c ? c.y : 3) + u.h + s * 0.1, u.z); }
}
function campusMask(g, x0, z0, k) {   // draw campus footprints (R: hide Google tiles) into the shared jfMask2 canvas
  const D = CAMPUS.data, F = CAMPUS.F; if (!D || !F) return; g.fillStyle = '#ff0000';
  for (const r of D.m) { g.beginPath(); for (let i = 0; i < r.length; i += 2) { const X = (F.ox + r[i] * F.sx - x0) * k, Y = (F.oz + r[i + 1] * F.sz - z0) * k; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); g.fill(); }
  if (D.pitch) { g.beginPath(); for (let i = 0; i < D.pitch.length; i += 2) { const X = (F.ox + D.pitch[i] * F.sx - x0) * k, Y = (F.oz + D.pitch[i + 1] * F.sz - z0) * k; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); g.fill(); }
  const m = D.marsh; g.beginPath(); g.arc((F.ox + m[0] * F.sx - x0) * k, (F.oz + m[1] * F.sz - z0) * k, 16 * k, 0, 7); g.fill();
}

/* ---------- lifecycle ---------- */
const sc = () => document.querySelector('a-scene');
function dispose(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData && o.userData.tex) o.userData.tex.dispose(); if (o.material && o.material.map && o.material.map !== (M && M.court) && o.isSprite) o.material.map.dispose(); }); }
function ensure() {
  if (S.ttc.grp) return true; if (!window.THREE || !W3D.cities) return false; A = anchor(); if (!A) return false; mats();
  S.ttc.grp = buildTTC(); S.crt.grp = buildCourts(); const s3 = sc().object3D; placeRect(S.ttc.grp, S.ttc.F, S.ttc.y); placeRect(S.crt.grp, S.crt.F, S.crt.y); s3.add(S.ttc.grp); s3.add(S.crt.grp);
  pins = [makePin('BU Track & Tennis Center (indoor)'), makePin('BU outdoor tennis courts')]; pins.forEach(p => s3.add(p)); buildMask(); return true;
}
function dropAll() { dispose(S.ttc.int); S.ttc.int = null; dispose(S.ttc.grp); dispose(S.crt.grp); S.ttc.grp = S.crt.grp = null; if (pins) pins.forEach(dispose); pins = null; dropCampus(); clearMask(); S.ttc.fitN = S.crt.fitN = 0; }
// fit our grade to the Google ground: ring of downward rays just outside the site, 30th percentile (like walker.js)
const _rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0);
function groundY(x, z) {   // Google tiles (the legacy site) or W3D.groundAt (globe terrain / city ground, vr.joshfreeman.org/raynham)
  const RE = W3D.realEarth; if (RE && RE.tiles && RE.tiles.group.visible) { _rc.set(_o.set(x, 600, z), _d); _rc.far = 1200; const h = _rc.intersectObject(RE.tiles.group, true)[0]; return h ? h.point.y : null; }
  if (W3D.groundAt) { const v = W3D.groundAt(x, z, 999); return isFinite(v) && v > -60 && v < 400 ? v : null; } return null;
}
// floor sits on the high side of the ground ring (85th percentile + 0.35 m) so the terrain never shows through the floor
function fit(site, rA, rB, near) {
  const F = site.F, hs = [];
  for (let k = 0; k < 20; k++) { const t = k / 20 * Math.PI * 2, w = F.toW(Math.cos(t) * rA, Math.sin(t) * rB); const y = groundY(w[0], w[1]); if (y !== null) hs.push(y); }
  if (hs.length < 8) return false; hs.sort((a, b) => a - b); const RE = W3D.realEarth, tl = !!(RE && RE.tiles && RE.tiles.group.visible), y = tl ? hs[Math.floor(hs.length * 0.3)] + 0.05 : hs[Math.min(hs.length - 1, Math.floor(hs.length * 0.85))] + 0.35; site.fitN += near ? 1 : 0.34; if (Math.abs(y - site.y) < 0.08) return false; site.y = y; return true;   // tiles: low side (ring rays can land on roofs; tiles are cut under us)
}
function fitAll() { if (!S.ttc.grp) return; if (fit(S.ttc, S.ttc.F.L / 2 + 26, S.ttc.F.W / 2 + 22, true)) { placeRect(S.ttc.grp, S.ttc.F, S.ttc.y); if (S.ttc.int) placeRect(S.ttc.int, S.ttc.F, S.ttc.y); } if (fit(S.crt, 48, 40, true)) placeRect(S.crt.grp, S.crt.F, S.crt.y); }
function gHook(x, z, y) { const F = S.ttc.F; if (!S.ttc.grp || !F) return null; const l = F.toL(x, z); if (Math.abs(l[0]) > F.L / 2 - 0.3 || Math.abs(l[1]) > F.W / 2 - 0.3) return null; return y > S.ttc.y - 3 ? S.ttc.y + 0.05 : null; }
(function hooks() { W3D.gHooks = W3D.gHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); })();
const _c = new THREE.Vector3();
AFRAME.registerSystem('w3d-bu', { tick: function (t) {
  if (t - (this.lt || 0) < 400) return; this.lt = t; const C = W3D.cities; if (!C || !this.el.camera) return;
  this.el.camera.getWorldPosition(_c); const city = C.current && C.current();
  if (city !== 'boston' || !C.isReady('boston')) { if (S.ttc.grp) dropAll(); return; }
  const a = anchor(); if (S.ttc.grp && a && A && (Math.abs(a.x - A.x) > 0.5 || Math.abs(a.lat - A.lat) > 1e-7)) dropAll();   // anchor moved: rebuild
  if (!S.ttc.grp) { const c0 = a ? [a.x + (-71.1236 - a.lon) * kxy(a.lat).kx, a.z - (42.3545 - a.lat) * kxy(a.lat).ky] : null; if (!c0 || Math.hypot(_c.x - c0[0], _c.z - c0[1]) > 9000) return; if (!ensure()) return; }
  const dT = Math.hypot(_c.x - S.ttc.F.c[0], _c.z - S.ttc.F.c[1]), dC = Math.hypot(_c.x - S.crt.F.c[0], _c.z - S.crt.F.c[1]);
  if (dT > 9500) { dropAll(); return; }
  if (dT < 220 && !S.ttc.int) { S.ttc.int = buildTTCInt(); placeRect(S.ttc.int, S.ttc.F, S.ttc.y); sc().object3D.add(S.ttc.int); } else if (dT > 300 && S.ttc.int) { dispose(S.ttc.int); S.ttc.int = null; }
  // grade fit while tiles refine (every 2.5 s; finer when near)
  if (t - (this.ft || 0) > 2500) { this.ft = t; const inT = dT < 60, inC = dC < 40;
    if (!inT && fit(S.ttc, S.ttc.F.L / 2 + 26, S.ttc.F.W / 2 + 22, dT < 1200)) { placeRect(S.ttc.grp, S.ttc.F, S.ttc.y); if (S.ttc.int) placeRect(S.ttc.int, S.ttc.F, S.ttc.y); }
    if (!inC && fit(S.crt, 48, 40, dC < 1200)) placeRect(S.crt.grp, S.crt.F, S.crt.y); }
  // night: glazing + court floodlights follow daynight (W3D.clipU.jfNi); sky/lights are not touched here
  const ni = W3D.clipU ? W3D.clipU.jfNi.value || 0 : 0; M.glass.emissiveIntensity = 0.08 + 0.38 * ni; M.court.emissiveIntensity = 0.36 * ni;
  // pins
  if (pins) { const sites = [[S.ttc, H_TTC + H_ROOF], [S.crt, 12]]; pins.forEach((p, i) => { const s = sites[i][0], c = s.F.c, d = Math.hypot(_c.x - c[0], _c.z - c[1]); const on = d > 300; p.visible = on; if (!on) return;
    const top = Math.max(110, Math.min(520, d * 0.11 + 60)); p.position.set(c[0], s.y + sites[i][1], c[1]); p.userData.mast.scale.set(Math.max(1, d / 900), top - sites[i][1], Math.max(1, d / 900));
    const sz = Math.max(16, d * 0.12); p.userData.sp.scale.set(sz, sz / 4, 1); p.userData.sp.position.set(0, top - sites[i][1] + sz / 8, 0); drawPin(p, d / 1000); }); }
  // campus: fetch + build on demand (Boston scene, within 9 km), grade refit every 3 s, labels + night windows
  if (!CAMPUS.grp) { loadCampus(); if (CAMPUS.data) { buildCampus(); buildMask(); fitCampus(); } }
  else { if (t - (this.cft || 0) > 3000) { this.cft = t; fitCampus(); } campusTick(_c, ni); }
} });

/* ---------- spots ---------- */
const hud = m => { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
function inBoston(fn) { const C = W3D.cities; if (!C) return; C.enter('boston'); C.load('boston').then(() => { let n = 0; (function w() { if (ensure()) return fn(); if (++n < 60) setTimeout(w, 250); })(); }); }
const yawTo = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz)) * 180 / Math.PI;
function goOutdoor() { inBoston(() => { fitAll(); const F = S.crt.F, bx = S.crt.box, longA = (bx[1] - bx[0]) > (bx[3] - bx[2]); const p = longA ? F.toW(bx[1] + 7, (bx[2] + bx[3]) / 2) : F.toW((bx[0] + bx[1]) / 2, bx[3] + 7);
  W3D.teleportTo(p[0], undefined, p[1], yawTo(p[0], p[1], F.c[0], F.c[1])); hud('BU outdoor tennis courts, West Campus (Nickerson Field). The Track & Tennis Center is behind them, on Ashford St.'); }); }
function goIndoor() { inBoston(() => { fitAll(); const F = S.ttc.F, w = F.toW(0, F.W / 2 - 14.5), c = F.toW(0, -6); W3D.teleportTo(w[0], S.ttc.y + 0.1, w[1], yawTo(w[0], w[1], c[0], c[1]));
  hud('BU Track & Tennis Center, 100 Ashford St: 200 m banked track, four indoor tennis courts.'); }); }
function goView() {   // out by the river in front of Walker Memorial (clear of the building), turned toward the tennis complex across the Charles
  const Wk = W3D.walker; if (!Wk || !Wk.go) return goOutdoor(); Wk.go(); let n = 0;
  (function w() { if (!(Wk.P && Wk.P.ok && ensure())) { if (++n < 80) setTimeout(w, 250); return; } fitAll(); const f = Wk.front(), c = S.ttc.F.c, k = S.crt.F.c, mx = (c[0] + k[0]) / 2, mz = (c[1] + k[1]) / 2;
    const ow = Wk.toW(0, 36.5 + 28), g = groundY(ow[0], ow[1]);   // 28 m out from the front steps, 12 m up (about the portico roofline) so the view clears the street trees
    setTimeout(() => { W3D.teleportTo(ow[0], (g !== null ? g : f.y) + 12, ow[1], yawTo(ow[0], ow[1], mx, mz)); hud('From Walker Memorial: BU tennis is ' + (Math.hypot(mx - ow[0], mz - ow[1]) / 1000).toFixed(1) + ' km across the Charles, dead ahead - follow the two red pins.'); }, 600); })();
}
function withCampus(fn) { inBoston(() => { let n = 0; (function w() { if (!CAMPUS.grp) { loadCampus(); if (CAMPUS.data) { buildCampus(); buildMask(); } else if (CAMPUS.failed || ++n > 120) return hud('The BU campus could not load - try again'); return setTimeout(w, 250); } fitCampus(); fn(CAMPUS.data, CAMPUS.F); })(); }); }
const CW = (F, p) => [F.ox + p[0] * F.sx, F.oz + p[1] * F.sz];
function goFront(key, msg) { withCampus((D, F) => { const x = D.x[key]; if (!x) return; const p = CW(F, x.front), c = CW(F, x.c); W3D.teleportTo(p[0], undefined, p[1], yawTo(p[0], p[1], c[0], c[1])); hud(msg); }); }
function goMarsh() { withCampus((D, F) => { const x = D.x.marsh, m = CW(F, D.marsh), c = CW(F, x.c), dx = m[0] - c[0], dz = m[1] - c[1], L = Math.hypot(dx, dz) || 1, p = [m[0] + dx / L * 9, m[1] + dz / L * 9];
  W3D.teleportTo(p[0], undefined, p[1], yawTo(p[0], p[1], c[0], c[1])); hud('Marsh Plaza and Marsh Chapel (1949-50). In front of you: "Free at Last" by Sergio Castillo (1975), 50 bronze doves in memory of Dr. Martin Luther King Jr.'); }); }
function goNick() { withCampus((D, F) => { const p = []; for (let i = 0; i < D.pitch.length; i += 2) p.push(CW(F, [D.pitch[i], D.pitch[i + 1]])); const c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const e = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], q = [c[0] + (e[0] - c[0]) * 1.12, c[1] + (e[1] - c[1]) * 1.12]; W3D.teleportTo(q[0], undefined, q[1], yawTo(q[0], q[1], c[0], c[1])); hud('Nickerson Field (once Braves Field, home of the Boston Braves 1915-1952), BU West Campus.'); }); }
function goOverview() { withCampus((D, F) => { const p = CW(F, [700, 330]), c = CW(F, [-700, -160]); const g = groundY(p[0], p[1]); if (window.JFVR) { JFVR.fly = true; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ON'); }
  W3D.teleportTo(p[0], (g !== null ? g : 3) + 140, p[1], yawTo(p[0], p[1], c[0], c[1])); hud('Boston University, Charles River Campus: Commonwealth Ave from Kenmore Square (behind you) to West Campus. Fly mode is on.'); }); }
const GO = {'bu-campus': goOverview, 'bu-campus-overview': goOverview, 'bu-gsu': () => goFront('gsu', 'George Sherman Union - the BU student center, 775 Commonwealth Ave.'), 'bu-student-center': () => goFront('gsu', 'George Sherman Union - the BU student center, 775 Commonwealth Ave.'),
  'bu-marsh-chapel': goMarsh, 'marsh-plaza': goMarsh, 'bu-marsh-plaza': goMarsh, 'bu-agganis': () => goFront('agganis', 'Agganis Arena, 925 Commonwealth Ave (opened 2005) - BU hockey.'),
  'bu-fitrec': () => goFront('fitrec', 'Fitness & Recreation Center (FitRec), 915 Commonwealth Ave.'), 'bu-nickerson': goNick, 'bu-case-gym': () => goFront('case', 'Case Center: Case Gym and Walter Brown Arena, 285 Babcock St.'),
  'bu-cas': () => goFront('cas', 'College of Arts & Sciences, 725 Commonwealth Ave.'), 'bu-mugar': () => goFront('mugar', 'Mugar Memorial Library, 771 Commonwealth Ave.'), 'bu-cds': () => goFront('cds', 'Center for Computing & Data Sciences, 665 Commonwealth Ave (opened 2022) - the stacked tower.'),
  'bu-tennis': goOutdoor, 'bu-tennis-outdoor': goOutdoor, 'bu-tennis-complex': goOutdoor, 'boston-university-tennis': goOutdoor, 'bu-tennis-indoor': goIndoor, 'bu-tennis-center': goIndoor, 'bu-tennis-view': goView, 'walker-bu-tennis': goView};
window.FP_BU = {fitAll, groundY, go: id => { const f = GO[id]; if (f) { f(); return true; } return false; }, has: id => !!GO[id], S, stats: () => { let tr = 0; [S.ttc.grp, S.ttc.int, S.crt.grp].forEach(g => g && g.traverse(o => { if (o.isMesh) tr += o.geometry.attributes.position.count / 3; })); return {built: !!S.ttc.grp, interior: !!S.ttc.int, tris: tr, ttc: S.ttc.F && {c: S.ttc.F.c, y: S.ttc.y, fitN: S.ttc.fitN, L: S.ttc.F.L, W: S.ttc.F.W}, courts: S.crt.F && {c: S.crt.F.c, y: S.crt.y, fitN: S.crt.fitN}, mask: !!mask, anchor: A, campus: CAMPUS.grp ? {cells: CAMPUS.cells.length, labels: CAMPUS.labels.length, tris: CAMPUS.cells.reduce((s, c) => s + (c.grp.userData.tris || 0), 0), ys: CAMPUS.cells.map(c => +c.y.toFixed(2))} : {loading: CAMPUS.loading, failed: CAMPUS.failed}}; }};
(function addSpots() { if (!W3D.spots) return setTimeout(addSpots, 50); for (const k of Object.keys(GO)) W3D.spots[k] = GO[k]; })();
})();
