/* Catholic churches (Nov 30 2026: "Add in the main Catholic archdiocese Cathedral in South Boston" + "St. Mary's in Taunton and St. Jude in Taunton").
   Three walkable churches on their real OpenStreetMap footprints, simple geometry + canvas textures (no photos, no logos, no people, no names on plaques).
   - Cathedral of the Holy Cross, 1400 Washington St, South End, Boston (OSM way 29612019): Mother Church of the Archdiocese of Boston, Gothic Revival
     by Patrick C. Keely, 1866-1875, Roxbury puddingstone with gray limestone trim. Front on Washington St: tall south tower and a lower north tower
     (the planned spires were never built), central gable with the rose window, three pointed portals; buttressed aisles + clerestory, transepts,
     chancel. Inside: clustered white columns and pointed arcades, the dark timber vault with ribs, stained-glass lancets and rose, marble
     sanctuary with high altar, baldachin over the altar, cathedra, organ loft. Placed in the Boston city frame (the same frame as bosnight.js /
     walker.js: RE.anchors.boston, data anchor Christopher Columbus Park); the group sits at the church origin so vertex coordinates stay small (no jitter).
   - St. Mary's Church, 114 St. Mary's Square, Taunton (OSM way 216337154): Keely, 1868, NRHP St. Mary's Complex. Dark granite Late Gothic Revival
     with buttressed walls and quoined corners, a square front tower with corner pinnacles and cross, gabled nave with clerestory over lean-to aisles.
   - St. Jude the Apostle, 249 Whittenton St, Taunton (OSM way 216340576): the former St. Jacques church (1906, MHC: Lombard Romanesque), brick
     with limestone trim: gabled front with a rose window and arched corbel table, entrance porch with three round-arched doors, transepts,
     round stair turret; single-span nave inside with pews, stained glass and sanctuary.
   Taunton churches: home geo frame (same projection as tauntonlib.js), exterior built within 1000 m, interior within 180 m.
   Holy Cross: built when the Boston city is loaded, interior within 200 m. Floors / walls collide through world.js gHooks / bHooks.
   Spots: holy-cross (+ -nave, -sanctuary; cathedral-of-the-holy-cross, bos-holycross), st-marys-taunton (+ -nave; st-marys), st-jude-taunton (+ -nave; st-jude). */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
const LON0 = -71.06797286566898, LAT0 = 41.928658149882345, KX = 82938.7775, KY = 111071.9356;   // home geo frame (tauntonlib.js)
const BA0 = {lat: 42.36055, lon: -71.05035};   // Boston data frame (= bosnight.js A0)
function kxy(lat) { const p = lat * Math.PI / 180; return {kx: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), ky: 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p)}; }
const sceneEl = () => document.querySelector('a-scene');

/* ---------- textures ---------- */
function rnd(seed) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function noise(g, w, h, n, a, seed) { const r = rnd(seed || 5); for (let i = 0; i < n; i++) { const v = r() - 0.5; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * a + ')' : 'rgba(0,0,0,' + (-v * a) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
function tx(c, tw, th) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = QUEST ? 2 : 8; t.repeat.set(1 / tw, 1 / (th || tw)); return t; }
const TS = LITE || QUEST ? 256 : 512;
function ashlar(base, joint, cw, ch, seed, mottle, pebbles) { return cv(TS, TS, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, w * 26, 0.08, seed);
  const r = rnd(seed + 3);
  for (let j = 0; j < ch; j++) for (let i = -1; i < cw; i++) { const x = (i + (j % 2) * 0.5) * w / cw, y = j * h / ch; const m = mottle || 0.08; g.fillStyle = 'rgba(' + (r() > 0.5 ? '255,248,236,' : '60,52,44,') + (r() * m) + ')'; g.fillRect(x, y, w / cw, h / ch); }
  if (pebbles) for (let i = 0; i < w * 3; i++) { const k = r(); g.fillStyle = k < 0.3 ? 'rgba(120,96,80,0.55)' : k < 0.6 ? 'rgba(70,72,74,0.5)' : k < 0.8 ? 'rgba(200,190,170,0.5)' : 'rgba(150,110,90,0.5)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * w / 90, 0, 6.3); g.fill(); }
  g.strokeStyle = joint; g.lineWidth = Math.max(1, w / 200);
  for (let j = 0; j <= ch; j++) { const y = j * h / ch; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let i = 0; i <= cw; i++) { const x = (i + (j % 2) * 0.5) * w / cw; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / ch); g.stroke(); } } }); }
function brickTex(r0, g0, b0, seed) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, w, h); const bw = w / 6, bh = h / 18;
  for (let j = 0; j < 18; j++) for (let i = -1; i < 7; i++) { const k = 0.8 + r() * 0.3, x = i * bw + (j % 2) * bw / 2; g.fillStyle = 'rgb(' + (r0 * k | 0) + ',' + (g0 * k | 0) + ',' + (b0 * k | 0) + ')'; g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3); } noise(g, w, h, w * 20, 0.08, seed + 2); }); }
function slate(base, seed) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); const n = 10;
  for (let j = 0; j < n; j++) for (let i = -1; i < 8; i++) { const k = 0.85 + r() * 0.25; g.fillStyle = 'rgba(' + (k > 1 ? '255,255,255,' : '0,0,0,') + Math.abs(k - 1) * 0.6 + ')'; g.fillRect((i + (j % 2) * 0.5) * w / 8, j * h / n, w / 8 - 2, h / n - 2); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let j = 0; j < n; j++) g.fillRect(0, j * h / n, w, 2); noise(g, w, h, w * 10, 0.08, seed + 1); }); }
function planks(base, n, seed, line) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const k = 0.86 + r() * 0.22; g.fillStyle = 'rgb(' + (base[0] * k | 0) + ',' + (base[1] * k | 0) + ',' + (base[2] * k | 0) + ')'; g.fillRect(0, i * h / n, w, h / n);
  g.fillStyle = line; g.fillRect(0, i * h / n, w, 1.5); } noise(g, w, h, w * 25, 0.05, seed + 1); }); }
function solidT(col, n, a, seed) { return cv(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); noise(g, w, h, n, a, seed); }); }
function checker(a, b, seed) { return cv(TS, TS, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } noise(g, w, h, w * 30, 0.08, seed); }); }
// stained glass: a lancet of small leaded panes in jewel colours (abstract pattern only: no figures)
function stained(seed, warm) { const c = cv(256, 512, (g, w, h) => { const r = rnd(seed), P = warm ? ['#b8322a', '#d9a531', '#2f5fa8', '#3c8a4a', '#7a3a8c', '#e9d6a0'] : ['#2f5fa8', '#1f3f7a', '#b8322a', '#d9a531', '#3c8a4a', '#9fc1e0'];
  g.fillStyle = '#20232a'; g.fillRect(0, 0, w, h); const cs = 32;
  for (let y = 0; y < h; y += cs) for (let x = 0; x < w; x += cs) { g.fillStyle = P[(r() * P.length) | 0]; g.fillRect(x + 2, y + 2, cs - 4, cs - 4); }
  for (let k = 0; k < 3; k++) { const cy = h * (0.22 + k * 0.28); g.fillStyle = '#20232a'; g.beginPath(); g.arc(w / 2, cy, w * 0.36, 0, 6.3); g.fill(); g.fillStyle = P[(k + seed) % P.length]; g.beginPath(); g.arc(w / 2, cy, w * 0.32, 0, 6.3); g.fill();
    g.fillStyle = '#e9d6a0'; g.beginPath(); g.arc(w / 2, cy, w * 0.12, 0, 6.3); g.fill(); g.strokeStyle = '#20232a'; g.lineWidth = 4; for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(w / 2, cy); g.lineTo(w / 2 + Math.cos(a * 0.785) * w * 0.32, cy + Math.sin(a * 0.785) * w * 0.32); g.stroke(); } }
  noise(g, w, h, 3000, 0.15, seed + 9); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function roseTex(seed) { const c = cv(512, 512, (g, w, h) => { const P = ['#2f5fa8', '#b8322a', '#d9a531', '#3c8a4a', '#7a3a8c', '#9fc1e0'], cx = w / 2, R = w / 2;
  g.fillStyle = '#20232a'; g.fillRect(0, 0, w, h);
  for (let ring = 0; ring < 4; ring++) { const r0 = R * (0.18 + ring * 0.2), r1 = r0 + R * 0.18, n = 8 * (ring + 1);
    for (let i = 0; i < n; i++) { const a0 = i / n * 6.283 + 0.02, a1 = (i + 1) / n * 6.283 - 0.02; g.fillStyle = P[(i + ring * 2 + seed) % P.length]; g.beginPath(); g.arc(cx, cx, r1 - 2, a0, a1); g.arc(cx, cx, r0 + 2, a1, a0, true); g.fill(); } }
  g.fillStyle = '#e9d6a0'; g.beginPath(); g.arc(cx, cx, R * 0.15, 0, 6.3); g.fill(); noise(g, w, h, 4000, 0.15, seed); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function pipesTex() { const c = cv(256, 256, (g, w, h) => { g.fillStyle = '#4a3420'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = 4 + i * 15.6, top = 30 + Math.abs(8 - i) * 9;
  const gr = g.createLinearGradient(x, 0, x + 12, 0); gr.addColorStop(0, '#8d8a80'); gr.addColorStop(0.5, '#e6e2d6'); gr.addColorStop(1, '#7b776c'); g.fillStyle = gr; g.fillRect(x, top, 12, h - top - 30); g.fillStyle = '#20180f'; g.fillRect(x + 3, h - 60, 6, 8); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let TX = null;
function texes() { if (TX) return TX; TX = {};
  TX.pudding = tx(ashlar('#8f8579', 'rgba(205,196,178,0.75)', 3, 5, 31, 0.14, true), 2.6);   // Roxbury puddingstone (conglomerate) in coursed rubble
  TX.lime = tx(ashlar('#cfc8b8', 'rgba(120,110,95,0.5)', 2, 4, 33, 0.05), 2.2);              // gray limestone trim
  TX.granite = tx(ashlar('#6f6c68', 'rgba(170,165,155,0.6)', 3, 5, 35, 0.16), 2.4);          // dark Taunton-area granite rubble
  TX.brick = tx(brickTex(150, 66, 48, 37), 1.2); TX.slate = tx(slate('#4a5058', 39), 2.2); TX.slateR = tx(slate('#5b4a46', 41), 2.2);
  TX.plaster = tx(solidT('#ece4d2', 1200, 0.04, 43), 3); TX.white = tx(solidT('#f1eee6', 600, 0.03, 45), 2);
  TX.wood = tx(planks([96, 62, 34], 8, 47, 'rgba(30,18,8,0.55)'), 1.4); TX.woodD = tx(planks([70, 44, 26], 10, 49, 'rgba(20,12,5,0.6)'), 2.0);
  TX.floorM = tx(checker('#e9e3d6', '#8f8a82', 51), 1.6); TX.floorS = tx(checker('#d8d0c0', '#b9ae9a', 53), 1.8); TX.marble = tx(solidT('#f3efe6', 900, 0.05, 55), 1.5);
  TX.paving = tx(ashlar('#b9b2a6', 'rgba(90,85,78,0.45)', 3, 3, 57, 0.04), 2.0); TX.asphalt = tx(solidT('#4b4d50', 3000, 0.12, 59), 4); TX.lawn = tx(solidT('#6f8f4a', 3000, 0.18, 61), 3);
  TX.carpet = tx(solidT('#8a2a2a', 2000, 0.12, 63), 1); TX.gold = tx(solidT('#c9a24a', 800, 0.12, 65), 1);
  TX.sg = [stained(3, true), stained(7, false), stained(11, true), stained(13, false)]; TX.rose = roseTex(2); TX.rose2 = roseTex(5); TX.pipes = pipesTex();
  return TX; }
let M = null;
function clip(m) { if (W3D.realEarth && W3D.realEarth.clipOurs) W3D.realEarth.clipOurs(m); return m; }
function mats() { if (M) return M; const T = texes(); M = {};
  const L = (map, o) => { o = o || {}; const m = new THREE.MeshLambertMaterial({map: map || null, color: o.c !== undefined ? o.c : 0xffffff, side: THREE.DoubleSide, transparent: !!o.tr, opacity: o.op !== undefined ? o.op : 1, depthWrite: o.dw !== false});
    if (o.em) { m.emissive = new THREE.Color(o.emc || 0xffffff).multiplyScalar(o.em); if (map) m.emissiveMap = map; } return clip(m); };
  Object.assign(M, {pudding: L(T.pudding, {em: 0.04}), lime: L(T.lime, {em: 0.05}), granite: L(T.granite, {em: 0.05}), brick: L(T.brick, {em: 0.04}), slate: L(T.slate), slateR: L(T.slateR),
    plaster: L(T.plaster, {em: 0.32}), whiteI: L(T.white, {em: 0.35}), wood: L(T.wood, {em: 0.2}), woodD: L(T.woodD, {em: 0.22}), floorM: L(T.floorM, {em: 0.25}), floorS: L(T.floorS, {em: 0.25}),
    marble: L(T.marble, {em: 0.35}), paving: L(T.paving), asphalt: L(T.asphalt), lawn: L(T.lawn), carpet: L(T.carpet, {em: 0.2}), gold: L(T.gold, {em: 0.35}),
    glassO: L(null, {c: 0x2a3440}), dark: L(null, {c: 0x2a2420}), iron: L(null, {c: 0x2b2d30}), lamp: L(null, {c: 0xfff3d0, em: 1.0, emc: 0xfff0c8}),
    sg0: L(T.sg[0], {em: 0.95}), sg1: L(T.sg[1], {em: 0.95}), sg2: L(T.sg[2], {em: 0.95}), sg3: L(T.sg[3], {em: 0.95}), rose: L(T.rose, {em: 0.95}), rose2: L(T.rose2, {em: 0.95}), pipes: L(T.pipes, {em: 0.3})});
  return M; }

/* ---------- geometry bag (local frame, one mesh per material) ---------- */
function Bag() { this.b = {}; }
Bag.prototype.g = function (k) { return this.b[k] || (this.b[k] = {p: [], n: [], u: []}); };
Bag.prototype.tri = function (k, a, b, c, n, ua, ub, uc) { const g = this.g(k);   // wind each face to agree with its normal so two-sided lighting stays lit
  { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const t = b; b = c; c = t; const tu = ub; ub = uc; uc = tu; } }
  for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { g.p.push(p[0], p[1], p[2]); g.n.push(n[0], n[1], n[2]); g.u.push(u[0], u[1]); } };
function puv(p, n) { const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]); if (ay >= ax && ay >= az) return [p[0], -p[2]]; if (ax >= az) return [n[0] > 0 ? -p[2] : p[2], p[1]]; return [n[2] > 0 ? p[0] : -p[0], p[1]]; }
Bag.prototype.quad = function (k, a, b, c, d, n, uv) { if (!uv) uv = [a, b, c, d].map(p => puv(p, n)); this.tri(k, a, b, c, n, uv[0], uv[1], uv[2]); this.tri(k, a, c, d, n, uv[0], uv[2], uv[3]); };
Bag.prototype.box = function (k, x0, x1, y0, y1, z0, z1, skip) { skip = skip || '';
  if (skip.indexOf('s') < 0) this.quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  if (skip.indexOf('n') < 0) this.quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
  if (skip.indexOf('e') < 0) this.quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
  if (skip.indexOf('w') < 0) this.quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  if (skip.indexOf('t') < 0) this.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  if (skip.indexOf('b') < 0) this.quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]); };
Bag.prototype.cyl = function (k, x, z, r0, r1, y0, y1, seg, cap) { const C = 2 * Math.PI * r0 / seg; for (let i = 0; i < seg; i++) { const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, am = (a0 + a1) / 2;
  this.quad(k, [x + r0 * Math.cos(a1), y0, z + r0 * Math.sin(a1)], [x + r0 * Math.cos(a0), y0, z + r0 * Math.sin(a0)], [x + r1 * Math.cos(a0), y1, z + r1 * Math.sin(a0)], [x + r1 * Math.cos(a1), y1, z + r1 * Math.sin(a1)], [Math.cos(am), 0, Math.sin(am)], [[(i + 1) * C, y0], [i * C, y0], [i * C, y1], [(i + 1) * C, y1]]);
  if (cap && r1 > 0) this.tri(k, [x, y1, z], [x + r1 * Math.cos(a1), y1, z + r1 * Math.sin(a1)], [x + r1 * Math.cos(a0), y1, z + r1 * Math.sin(a0)], [0, 1, 0], [0.5, 0.5], [0, 0], [1, 0]); } };
Bag.prototype.pyr = function (k, x0, x1, z0, z1, y0, y1) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = [cx, y1, cz], C = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
  for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], mx = (a[0] + b[0]) / 2 - cx, mz = (a[2] + b[2]) / 2 - cz, l = Math.hypot(mx, mz, y1 - y0) || 1; this.tri(k, a, b, t, [mx / l, (y1 - y0) / l * 0.5, mz / l], [0, 0], [1, 0], [0.5, 1]); } };
Bag.prototype.flush = function (grp, Mm, name) { let n = 0; for (const k in this.b) { const d = this.b[k]; if (!d.p.length || !Mm[k]) continue; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, Mm[k]); m.name = name + '-' + k; m.matrixAutoUpdate = false; m.updateMatrix(); grp.add(m); n += d.p.length / 9; } return n; };
// vertical plane: point(a, v, off): axis 'w' plane at z = c (normal sz = +-1 along z), axis 'x' plane at x = c
function pl(ax, c, s) { return ax === 'w' ? {ax, c, s, P: (a, v, o) => [a, v, c + s * o], n: [0, 0, s]} : {ax, c, s, P: (a, v, o) => [c + s * o, v, a], n: [s, 0, 0]}; }
function pquad(B, k, F, a0, a1, v0, v1, o, uv) { B.quad(k, F.P(a0, v0, o), F.P(a1, v0, o), F.P(a1, v1, o), F.P(a0, v1, o), F.n, uv || null); }
function pbox(B, k, F, a0, a1, v0, v1, o0, o1) { const p = F.P(a0, v0, o0), q = F.P(a1, v1, o1); B.box(k, Math.min(p[0], q[0]), Math.max(p[0], q[0]), v0, v1, Math.min(p[2], q[2]), Math.max(p[2], q[2])); }
// window outline in (a, v): 'pt' pointed (equilateral) lancet, 'rd' round arch, 'sq' square
function outline(cu, w, v0, v1, type) { const hw = w / 2;
  if (type === 'sq') return [[cu - hw, v0], [cu + hw, v0], [cu + hw, v1], [cu - hw, v1]];
  if (type === 'rd') { const vs = v1 - hw, pts = [[cu - hw, v0], [cu + hw, v0]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([cu + hw * Math.cos(a), vs + hw * Math.sin(a)]); } return pts; }
  const vs = v1 - w * 0.866, pts = [[cu - hw, v0], [cu + hw, v0], [cu + hw, vs]]; for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI / 3; pts.push([cu - hw + w * Math.cos(a), vs + w * Math.sin(a)]); }
  for (let i = 1; i <= 3; i++) { const a = Math.PI * 2 / 3 + i / 4 * Math.PI / 3; pts.push([cu + hw + w * Math.cos(a), vs + w * Math.sin(a)]); } pts.push([cu - hw, vs]); return pts; }
function pfan(B, k, F, pts, o, uvBox) { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  const uv = p => uvBox ? [(p[0] - uvBox[0]) / (uvBox[1] - uvBox[0]), (p[1] - uvBox[2]) / (uvBox[3] - uvBox[2])] : [p[0], p[1]];
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; B.tri(k, F.P(c[0], c[1], o), F.P(p[0], p[1], o), F.P(q[0], q[1], o), F.n, uv(c), uv(p), uv(q)); } }
// a window: dark glass + limestone surround outside, stained glass inside (Fi = the inner face plane)
let SGN = 0;
function win(Bo, Bi, Fo, Fi, cu, w, v0, v1, type, trim) { const pts = outline(cu, w, v0, v1, type), box = [cu - w / 2, cu + w / 2, v0, v1];
  pfan(Bo, 'glassO', Fo, pts, 0.04); if (Bi) pfan(Bi, 'sg' + (SGN++ % 4), Fi, pts, 0.04, box);
  if (trim) { const f = Math.min(0.3, w * 0.16); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (i === 0) continue; const dx = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(dx, dv) || 1, nx = dv / l * f, nv = -dx / l * f;
      Bo.quad(trim, Fo.P(p[0], p[1], 0.02), Fo.P(q[0], q[1], 0.02), Fo.P(q[0] - nx, q[1] - nv, 0.12), Fo.P(p[0] - nx, p[1] - nv, 0.12), Fo.n); }
    pbox(Bo, trim, Fo, cu - w / 2 - f, cu + w / 2 + f, v0 - 0.22, v0, 0, 0.2); } }
function rose(Bo, Bi, Fo, Fi, cu, cv0, R, tex, trim) { const seg = 20, n = Fo.n; for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    Bo.tri('glassO', Fo.P(cu, cv0, 0.04), Fo.P(cu + R * c0, cv0 + R * s0, 0.04), Fo.P(cu + R * c1, cv0 + R * s1, 0.04), n, [0, 0], [0, 0], [0, 0]);
    if (Bi) Bi.tri(tex, Fi.P(cu, cv0, 0.04), Fi.P(cu + R * c0, cv0 + R * s0, 0.04), Fi.P(cu + R * c1, cv0 + R * s1, 0.04), Fi.n, [0.5, 0.5], [0.5 + 0.5 * c0, 0.5 + 0.5 * s0], [0.5 + 0.5 * c1, 0.5 + 0.5 * s1]);
    const r1 = R + 0.45; Bo.quad(trim, Fo.P(cu + R * c0, cv0 + R * s0, 0.04), Fo.P(cu + r1 * c0, cv0 + r1 * s0, 0.16), Fo.P(cu + r1 * c1, cv0 + r1 * s1, 0.16), Fo.P(cu + R * c1, cv0 + R * s1, 0.04), n);
    if (i % (seg / 10) === 0) Bo.quad(trim, Fo.P(cu + 0.4 * c0, cv0 + 0.4 * s0, 0.08), Fo.P(cu + R * c0, cv0 + R * s0, 0.08), Fo.P(cu + R * c0 - 0.08 * s0, cv0 + R * s0 + 0.08 * c0, 0.08), Fo.P(cu + 0.4 * c0 - 0.08 * s0, cv0 + 0.4 * s0 + 0.08 * c0, 0.08), n); }
  for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.2832, a1 = (i + 1) / 10 * 6.2832; Bo.quad(trim, Fo.P(cu + 0.4 * Math.cos(a0), cv0 + 0.4 * Math.sin(a0), 0.1), Fo.P(cu + 0.4 * Math.cos(a1), cv0 + 0.4 * Math.sin(a1), 0.1), Fo.P(cu + 0.7 * Math.cos(a1), cv0 + 0.7 * Math.sin(a1), 0.1), Fo.P(cu + 0.7 * Math.cos(a0), cv0 + 0.7 * Math.sin(a0), 0.1), n); } }
// pointed / round arch spandrel between two column centres (fills from the arch up to `top`)
function spandrel(B, k, F, a0, a1, vs, top, type, o) { const w = a1 - a0, hw = w / 2, cu = a0 + hw, pts = [];
  if (type === 'rd') for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI; pts.push([cu + hw * Math.cos(a), vs + hw * Math.sin(a)]); }
  else {
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 3; pts.push([a1 - w * Math.cos(a), vs + w * Math.sin(a)]); }
    for (let i = 3; i >= 0; i--) { const a = i / 4 * Math.PI / 3; pts.push([a0 + w * Math.cos(a), vs + w * Math.sin(a)]); } }
  // pts runs from the left springer over the apex to the right springer; fill each strip up to `top`
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; B.quad(k, F.P(p[0], p[1], o), F.P(q[0], q[1], o), F.P(q[0], top, o), F.P(p[0], top, o), F.n); }
  return pts; }

/* ---------- generic church massing: blocks -> outer walls, clerestories, roofs, ceilings, floors, collision ---------- */
// block: {x0, x1, z0, z1, h, roof: {t: 'w'|'x'|'lean'|'flat'|'none', ridge, hi: +1|-1 (lean high side), g0, g1 (gable ends)}, ceil: {t: 'vault'|'flat'|'barrel', y, rise, ax}, cap, win, butt, fl}
function inB(b, x, z) { return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; }
function edges(b) { return [{ax: 'w', c: b.z0, s: -1, a0: b.x0, a1: b.x1}, {ax: 'w', c: b.z1, s: 1, a0: b.x0, a1: b.x1}, {ax: 'x', c: b.x0, s: -1, a0: b.z0, a1: b.z1}, {ax: 'x', c: b.x1, s: 1, a0: b.z0, a1: b.z1}]; }
function segs(C) {   // -> [{b, ax, c, s, a0, a1, lo (neighbour height or null), hi}]
  const out = [];
  C.blocks.forEach((b, bi) => edges(b).forEach(e => { const cut = new Set([e.a0, e.a1]);
    C.blocks.forEach((o, oi) => { if (oi === bi) return; (e.ax === 'w' ? [o.x0, o.x1] : [o.z0, o.z1]).forEach(v => { if (v > e.a0 + 0.01 && v < e.a1 - 0.01) cut.add(v); }); });
    const A = [...cut].sort((p, q) => p - q);
    for (let i = 0; i < A.length - 1; i++) { const m = (A[i] + A[i + 1]) / 2, px = e.ax === 'w' ? m : e.c + e.s * 0.05, pz = e.ax === 'w' ? e.c + e.s * 0.05 : m; let hn = null;
      C.blocks.forEach((o, oi) => { if (oi !== bi && inB(o, px, pz)) hn = Math.max(hn === null ? -1e9 : hn, o.h); });
      if (hn !== null && hn >= b.h - 0.01) { if (b.cap !== undefined && hn > b.cap) out.push({b, ax: e.ax, c: e.c, s: e.s, a0: A[i], a1: A[i + 1], part: true, y0: b.cap, y1: Math.min(b.h, hn)}); continue; }
      out.push({b, ax: e.ax, c: e.c, s: e.s, a0: A[i], a1: A[i + 1], lo: hn}); if (hn !== null && b.cap !== undefined && hn > b.cap) out.push({b, ax: e.ax, c: e.c, s: e.s, a0: A[i], a1: A[i + 1], part: true, y0: b.cap, y1: hn}); } }));
  return out; }
function holesOn(C, sg) { return (C.doors || []).filter(d => d.ax === sg.ax && Math.abs(d.c - sg.c) < 0.1 && d.a1 > sg.a0 && d.a0 < sg.a1); }
function wallPieces(sg, y0, y1, H) {   // rect minus door holes [a0,a1,yTop]
  const out = []; let a = sg.a0; H.slice().sort((p, q) => p.a0 - q.a0).forEach(h => { const h0 = Math.max(h.a0, sg.a0), h1 = Math.min(h.a1, sg.a1); if (h0 > a) out.push([a, h0, y0, y1]); if (h.y1 < y1) out.push([h0, h1, Math.max(h.y1, y0), y1]); a = h1; });
  if (a < sg.a1) out.push([a, sg.a1, y0, y1]); return out.filter(p => p[1] > p[0] + 0.01 && p[3] > p[2] + 0.01); }
function buildShell(C, Bo, Bi) {
  const T = C.wallT || 0.7, YB = C.yb, WL = C.WL, wm = C.wallMat, im = C.intMat, trim = C.trimMat;
  const S = segs(C); C._segs = S;
  for (const sg of S) { const F = pl(sg.ax, sg.c, sg.s), Fi = pl(sg.ax, sg.c - sg.s * T, -sg.s), b = sg.b;
    if (sg.part) { pquad(Bi, im, Fi, sg.a0, sg.a1, sg.y0, sg.y1, 0.02); continue; }
    const ext = sg.lo === null, y0 = ext ? YB : sg.lo, H = ext ? holesOn(C, sg) : [];
    for (const p of wallPieces(sg, y0, b.h, H)) { pquad(Bo, wm, F, p[0], p[1], p[2], p[3], 0); pquad(Bi, im, Fi, p[0], p[1], Math.max(p[2], ext ? C.FL : p[2]), p[3], 0);
      const q0 = F.P(p[0], 0, 0), q1 = F.P(p[1], 0, -T); WL.push({x0: Math.min(q0[0], q1[0]), x1: Math.max(q0[0], q1[0]), z0: Math.min(q0[2], q1[2]), z1: Math.max(q0[2], q1[2]), y0: p[2], y1: p[3]}); }
    // door reveals + pointed / round heads in limestone
    for (const h of H) { const h0 = Math.max(h.a0, sg.a0), h1 = Math.min(h.a1, sg.a1);
      for (const a of [h0, h1]) { const q = F.P(a, 0, 0), q2 = F.P(a, 0, -T); Bo.quad(trim, [q[0], YB, q[2]], [q2[0], YB, q2[2]], [q2[0], h.y1, q2[2]], [q[0], h.y1, q[2]], sg.ax === 'w' ? [1, 0, 0] : [0, 0, 1]); }
      { const q = F.P(h0, h.y1, 0), q2 = F.P(h1, h.y1, -T); Bo.box(trim, Math.min(q[0], q2[0]), Math.max(q[0], q2[0]), h.y1 - 0.02, h.y1 + 0.02, Math.min(q[2], q2[2]), Math.max(q[2], q2[2])); }
      const w = h1 - h0; if (h.arch) { const top = h.y1 + (h.arch === 'rd' ? w / 2 : w * 0.87) + 0.5; spandrel(Bo, trim, F, h0, h1, h.y1, top, h.arch, 0.06); pfan(Bo, 'dark', F, outline((h0 + h1) / 2, w, h.y1 - 0.01, h.y1 + (h.arch === 'rd' ? w / 2 : w * 0.866), h.arch), 0.03);
        pbox(Bo, trim, F, h0 - 0.45, h0, YB, h.y1, 0, 0.3); pbox(Bo, trim, F, h1, h1 + 0.45, YB, h.y1, 0, 0.3);
        for (const lf of [-1, 1]) { const ax = lf < 0 ? h0 : h1; pbox(Bo, 'woodD', F, ax - (lf < 0 ? 0 : 0.08), ax + (lf < 0 ? 0.08 : 0), C.FL, h.y1 - 0.05, -T - 0.05, -T - 0.05 - w / 2 * 0.95); } } }
    // windows + buttresses by bay
    const W = b.win; if (W && !(W.skip && W.skip(sg))) { const band = ext ? W.lo : W.hi; if (band) { const bay = W.bay, off = W.off || 0;
        for (let a = Math.ceil((sg.a0 - off) / bay) * bay + off + bay / 2; a < sg.a1 - band[2] / 2 - 0.4; a += bay) { if (a < sg.a0 + band[2] / 2 + 0.4) continue; if (H.some(h => a + band[2] / 2 > h.a0 - 0.6 && a - band[2] / 2 < h.a1 + 0.6)) continue;
          if (W.only && !W.only(sg, a)) continue; win(Bo, Bi, F, Fi, a, band[2], band[0], band[1], band[3], trim); if (band[4]) win(Bo, Bi, F, Fi, a, band[2], band[4], band[5], band[3], trim); } } }
    const Bt = b.butt; if (Bt && ext && !(Bt.skip && Bt.skip(sg))) { const bay = b.win ? b.win.bay : 5, off = b.win ? (b.win.off || 0) : 0;
      for (let a = Math.ceil((sg.a0 - off) / bay) * bay + off; a <= sg.a1 + 0.01; a += bay) { if (a < sg.a0 - 0.01) continue; if (H.some(h => a > h.a0 - 1.0 && a < h.a1 + 1.0)) continue; const hw = Bt.w / 2, ht = b.h * (Bt.f || 0.85);
        pbox(Bo, wm, F, a - hw, a + hw, YB, ht * 0.55, 0, Bt.d); pbox(Bo, wm, F, a - hw, a + hw, ht * 0.55, ht, 0, Bt.d * 0.6); pbox(Bo, trim, F, a - hw - 0.04, a + hw + 0.04, ht * 0.55 - 0.15, ht * 0.55, 0, Bt.d + 0.05); pbox(Bo, trim, F, a - hw - 0.04, a + hw + 0.04, ht - 0.15, ht + 0.25, 0, Bt.d * 0.6 + 0.05);
        if (Bt.pin) { const q = F.P(a, 0, Bt.d * 0.3); Bo.pyr(trim, q[0] - hw * 0.7, q[0] + hw * 0.7, q[2] - hw * 0.7, q[2] + hw * 0.7, Math.max(ht + 0.25, b.h), Math.max(ht + 0.25, b.h) + Bt.pin); } } }
    // string course + eave cornice
    if (ext) { pbox(Bo, trim, F, sg.a0, sg.a1, C.FL - 0.25, C.FL + 0.05, 0, 0.12); }
    pbox(Bo, trim, F, sg.a0, sg.a1, b.h - 0.35, b.h, 0, 0.22); }
  // roofs + gables
  for (const b of C.blocks) { const R = b.roof; if (!R || R.t === 'none') continue; const ov = 0.45, rm = R.mat || C.roofMat;
    if (R.t === 'flat') { Bo.box(rm, b.x0, b.x1, b.h - 0.05, b.h + 0.05, b.z0, b.z1, 'b'); continue; }
    if (R.t === 'w' || R.t === 'x') { const al = R.t === 'w', c0 = al ? b.x0 : b.z0, c1 = al ? b.x1 : b.z1, l0 = (al ? b.z0 : b.x0) - (R.g0 === false ? 0 : ov), l1 = (al ? b.z1 : b.x1) + (R.g1 === false ? 0 : ov), cm = (c0 + c1) / 2;
      const P = (c, l, y) => al ? [c, y, l] : [l, y, c], sl = Math.hypot((c1 - c0) / 2, R.ridge - b.h);
      for (const [ca, cb] of [[c0 - ov, cm], [c1 + ov, cm]]) { const ya = b.h - ov * (R.ridge - b.h) / ((c1 - c0) / 2), nn = al ? [Math.sign(ca - cm) * (R.ridge - b.h) / sl, (c1 - c0) / 2 / sl, 0] : [0, (c1 - c0) / 2 / sl, Math.sign(ca - cm) * (R.ridge - b.h) / sl];
        Bo.quad(rm, P(ca, l0, ya), P(ca, l1, ya), P(cb, l1, R.ridge), P(cb, l0, R.ridge), nn, [[0, 0], [l1 - l0, 0], [l1 - l0, sl + ov], [0, sl + ov]]); }
      Bo.box(trim, ...(al ? [cm - 0.12, cm + 0.12, R.ridge - 0.05, R.ridge + 0.2, l0, l1] : [l0, l1, R.ridge - 0.05, R.ridge + 0.2, cm - 0.12, cm + 0.12]));
      for (const [g, l, s] of [[R.g0, al ? b.z0 : b.x0, -1], [R.g1, al ? b.z1 : b.x1, 1]]) { if (g === false) continue; const F = pl(al ? 'w' : 'x', l, s), Fi = pl(al ? 'w' : 'x', l - s * (C.wallT || 0.7), -s);
        Bo.tri(C.wallMat, F.P(c0, b.h, 0), F.P(c1, b.h, 0), F.P(cm, R.ridge, 0), F.n, [c0, b.h], [c1, b.h], [cm, R.ridge]); Bi.tri(C.intMat, Fi.P(c0, b.h, 0), Fi.P(c1, b.h, 0), Fi.P(cm, R.ridge, 0), Fi.n, [c0, b.h], [c1, b.h], [cm, R.ridge]);
        // raking coping
        const cp = (a, b2, ya, yb) => Bo.quad(trim, F.P(a, ya, 0.05), F.P(b2, yb, 0.05), F.P(b2, yb + 0.45, 0.05), F.P(a, ya + 0.45, 0.05), F.n); cp(c0 - 0.2, cm, b.h, R.ridge); cp(cm, c1 + 0.2, R.ridge, b.h);
        if (R.cross && s === R.cross) { const q = F.P(cm, R.ridge, 0.1); Bo.box(trim, q[0] - 0.12, q[0] + 0.12, R.ridge, R.ridge + 2.4, q[2] - 0.12, q[2] + 0.12); Bo.box(trim, ...(al ? [q[0] - 0.7, q[0] + 0.7] : [q[0] - 0.12, q[0] + 0.12]), R.ridge + 1.4, R.ridge + 1.65, ...(al ? [q[2] - 0.12, q[2] + 0.12] : [q[2] - 0.7, q[2] + 0.7])); } } continue; }
    if (R.t === 'lean') { const hiX = R.hi > 0 ? b.x1 : b.x0, loX = R.hi > 0 ? b.x0 - ov : b.x1 + ov, sl = Math.hypot(b.x1 - b.x0, R.ridge - b.h), nn = [-R.hi * (R.ridge - b.h) / sl, (b.x1 - b.x0) / sl, 0];
      Bo.quad(rm, [loX, b.h - 0.12, b.z0], [loX, b.h - 0.12, b.z1], [hiX, R.ridge, b.z1], [hiX, R.ridge, b.z0], nn, [[0, 0], [b.z1 - b.z0, 0], [b.z1 - b.z0, sl], [0, sl]]);
      for (const z of [b.z0, b.z1]) Bo.tri(C.wallMat, [loX + R.hi * ov, b.h, z], [hiX, b.h, z], [hiX, R.ridge, z], [0, 0, 1], [loX, b.h], [hiX, b.h], [hiX, R.ridge]); } }
}
function buildInside(C, B) { const im = C.ceilMat || C.intMat;
  for (const b of C.blocks) { if (b.int === false) continue; B.quad(b.fl || C.floorMat, [b.x0, C.FL, b.z1], [b.x1, C.FL, b.z1], [b.x1, C.FL, b.z0], [b.x0, C.FL, b.z0], [0, 1, 0]);
    const c = b.ceil || {t: 'flat', y: b.h}, cm = c.mat || im;
    if (c.t === 'flat') { B.quad(cm, [b.x0, c.y, b.z0], [b.x1, c.y, b.z0], [b.x1, c.y, b.z1], [b.x0, c.y, b.z1], [0, -1, 0]); continue; }
    const al = c.ax === 'w', c0 = al ? b.x0 : b.z0, c1 = al ? b.x1 : b.z1, l0 = al ? b.z0 : b.x0, l1 = al ? b.z1 : b.x1, span = c1 - c0;
    const prof = c.t === 'barrel' ? [0, 0.1, 0.25, 0.4, 0.5].map(f => [f, Math.sin(Math.acos(1 - 2 * f))]) : [[0, 0], [0.12, 0.5], [0.3, 0.84], [0.5, 1]];
    const R = b.roof, same = R && ((R.t === 'w' && al) || (R.t === 'x' && !al)), cl = (f, y) => same ? Math.min(y, b.h + (R.ridge - b.h) * 2 * f - 0.3) : y;   // keep the vault under the roof planes
    const pts = prof.map(([f, k]) => [c0 + f * span, cl(f, c.y + k * c.rise)]).concat(prof.slice(0, -1).reverse().map(([f, k]) => [c1 - f * span, cl(f, c.y + k * c.rise)]));
    const P = (cc, l, y) => al ? [cc, y, l] : [l, y, cc];
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; B.quad(cm, P(p[0], l0, p[1]), P(q[0], l0, q[1]), P(q[0], l1, q[1]), P(p[0], l1, p[1]), [0, -1, 0], [[l0, p[0]], [l0, q[0]], [l1, q[0]], [l1, p[0]]].map(u => [u[0] / 2, u[1] / 2]));
      if (c.rib) for (let l = l0 + c.rib; l < l1 - 0.3; l += c.rib) for (const d of [-0.18, 0.18]) B.quad(c.ribMat || C.trimInt || 'whiteI', P(p[0], l + d, p[1] - 0.2), P(q[0], l + d, q[1] - 0.2), P(q[0], l + d, q[1] + 0.01), P(p[0], l + d, p[1] + 0.01), al ? [0, 0, 1] : [1, 0, 0]); }
    // vault end walls (lunettes) where the block ends at an outer wall
    for (const [l, sgn] of [[l0, -1], [l1, 1]]) { const F = pl(al ? 'w' : 'x', l - sgn * (C.wallT || 0.7) + sgn * 0.0, -sgn); for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; B.quad(im, F.P(p[0], c.y - 0.02, 0.01), F.P(q[0], c.y - 0.02, 0.01), F.P(q[0], q[1], 0.01), F.P(p[0], p[1], 0.01), F.n); } } } }
// collision floors: flat rects / ramps in the local frame (y above the site datum)
function fl(C, x0, x1, z0, z1, y) { C.S.push({x0, x1, z0, z1, y}); }
function ramp(C, x0, x1, z0, z1, ya, yb) { C.S.push({x0, x1, z0, z1, ax: 'z', ya, yb}); }
function steps(C, B, x0, x1, z0, z1, ya, yb, n, k) {   // visual treads + collision ramp, rising from z0 (ya) to z1 (yb)
  ramp(C, x0, x1, z0, z1, ya, yb); for (let i = 0; i < n; i++) { const t0 = z0 + (z1 - z0) * i / n, y = ya + (yb - ya) * (i + 1) / n; B.box(k, x0, x1, Math.min(ya, yb) - 0.4, y, Math.min(t0, z1), Math.max(t0, z1)); } }
function pews(B, k, x0, x1, z0, z1, step) { let n = 0; for (let z = z0; z <= z1 + 0.01; z += step) { B.box(k, x0, x1, 0, 0.45, z, z + 0.42, 'b'); B.box(k, x0, x1, 0.45, 1.0, z + 0.42, z + 0.5, 'b'); B.box(k, x0 - 0.05, x0 + 0.03, 0, 0.95, z - 0.02, z + 0.55, 'b'); B.box(k, x1 - 0.03, x1 + 0.05, 0, 0.95, z - 0.02, z + 0.55, 'b'); n++; } return n; }
function colm(B, k, x, z, y0, y1, r, capK, cluster) { B.cyl(k, x, z, r, r, y0, y1, QUEST ? 8 : 10);
  if (cluster) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.cyl(k, x + Math.cos(a) * r * 0.95, z + Math.sin(a) * r * 0.95, r * 0.32, r * 0.32, y0, y1, 6); }
  B.box(capK || k, x - r * 1.35, x + r * 1.35, y1 - 0.05, y1 + 0.4, z - r * 1.35, z + r * 1.35); B.box(k, x - r * 1.3, x + r * 1.3, y0, y0 + 0.45, z - r * 1.3, z + r * 1.3); }
function arcade(C, B, k, ax, c, a0, a1, bay, y0, spring, top, r, type, capK, cluster) {   // columns + arches along a nave / aisle line
  const F = pl(ax, c, 1); let n = 0;
  for (let a = a0; a <= a1 + 0.01; a += bay) { const x = ax === 'w' ? a : c, z = ax === 'w' ? c : a; if (a > a0 + 0.01 && a < a1 - 0.01) { colm(B, k, x, z, y0, spring, r, capK, cluster); C.WL.push({x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1: spring}); n++; }
    if (a + bay <= a1 + 0.01) { spandrel(B, k, F, a, a + bay, spring, top, type, -0.12); spandrel(B, k, F, a, a + bay, spring, top, type, 0.12);
      const pts = outline(a + bay / 2, bay, spring, spring + (type === 'rd' ? bay / 2 : bay * 0.866), type).slice(2); for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; B.quad(k, F.P(p[0], p[1], -0.12), F.P(q[0], q[1], -0.12), F.P(q[0], q[1], 0.12), F.P(p[0], p[1], 0.12), [0, -1, 0]); } } }
  return n; }

/* ---------- shared details ---------- */
function tower(C, Bo, Bi, x0, x1, z0, z1, h, o) {   // corner buttresses, belfry lancets on 4 faces, parapet + corner pinnacles (or turret caps)
  const tm = C.trimMat, wm = C.wallMat, bw = o.bw || 1.1, bd = o.bd || 0.9;
  for (const [x, z, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x1, z1, 1, 1], [x0, z1, -1, 1]]) { if (o.skipZ1 && z === z1) continue;
    const hh = h - (o.pinH ? 0 : 1.5); Bo.box(wm, Math.min(x, x + sx * bd), Math.max(x, x + sx * bd), C.yb, hh * 0.6, Math.min(z, z - sz * bw), Math.max(z, z - sz * bw));
    Bo.box(wm, Math.min(x, x + sx * bd * 0.55), Math.max(x, x + sx * bd * 0.55), hh * 0.6, hh, Math.min(z, z - sz * bw), Math.max(z, z - sz * bw));
    Bo.box(wm, Math.min(x, x - sx * bw), Math.max(x, x - sx * bw), C.yb, hh * 0.6, Math.min(z, z + sz * bd), Math.max(z, z + sz * bd));
    Bo.box(wm, Math.min(x, x - sx * bw), Math.max(x, x - sx * bw), hh * 0.6, hh, Math.min(z, z + sz * bd * 0.55), Math.max(z, z + sz * bd * 0.55));
    for (const y of [hh * 0.3, hh * 0.6]) Bo.box(tm, Math.min(x, x + sx * (bd + 0.05)) - 0.02, Math.max(x, x + sx * (bd + 0.05)) + 0.02, y - 0.25, y, Math.min(z, z - sz * bw) - 0.02, Math.max(z, z - sz * bw) + 0.02);
    const px = x + sx * 0.35, pz = z + sz * 0.35;
    if (o.pinH) { Bo.box(tm, px - 0.55, px + 0.55, h, h + 1.6, pz - 0.55, pz + 0.55); Bo.pyr(tm, px - 0.6, px + 0.6, pz - 0.6, pz + 0.6, h + 1.6, h + 1.6 + o.pinH); }
    if (o.turret) { Bo.cyl(wm, px, pz, 0.9, 0.9, h - 6, h + 1.2, 8); Bo.cyl(o.turretMat || C.roofMat, px, pz, 1.05, 0.02, h + 1.2, h + 1.2 + o.turret, 8); } }
  // parapet
  if (!o.noParapet) { Bo.box(tm, x0 - 0.1, x1 + 0.1, h - 0.4, h + 0.15, z0 - 0.1, z1 + 0.1, 'b'); for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.35], [x0, x1, z1 - 0.35, z1], [x0, x0 + 0.35, z0, z1], [x1 - 0.35, x1, z0, z1]]) Bo.box(tm, a, b, h + 0.15, h + 1.1, c, d, 'b'); }
  else Bo.box(tm, x0 - 0.1, x1 + 0.1, h - 0.3, h + 0.1, z0 - 0.1, z1 + 0.1, 'b');
  if (o.cap) Bo.pyr(o.capMat || C.roofMat, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, h + 0.1, h + 0.1 + o.cap);
  Bo.box(C.roofMat, x0, x1, h - 0.45, h - 0.35, z0, z1);
  // belfry: paired lancets with louvres on every face, plus one or two lower stages
  const F4 = [pl('w', z0, -1), pl('w', z1, 1), pl('x', x0, -1), pl('x', x1, 1)], ext = [[x0, x1], [x0, x1], [z0, z1], [z0, z1]];
  F4.forEach((F, i) => { if (o.skipZ1 && i === 1) return; const [a0, a1] = ext[i], m = (a0 + a1) / 2, w = (a1 - a0);
    for (const [v0, v1, n, ww] of o.stages) { if (n === 2) { win(Bo, null, F, null, m - w * 0.18, ww, v0, v1, o.type || 'pt', tm); win(Bo, null, F, null, m + w * 0.18, ww, v0, v1, o.type || 'pt', tm); } else win(Bo, null, F, null, m, ww, v0, v1, o.type || 'pt', tm); }
    pbox(Bo, tm, F, a0, a1, o.stages[0][0] - 0.6, o.stages[0][0] - 0.3, 0, 0.18); }); }
function crossOn(B, k, x, y, z, s, ax) { B.box(k, x - 0.1 * s, x + 0.1 * s, y, y + 2.2 * s, z - 0.1 * s, z + 0.1 * s); if (ax === 'x') B.box(k, x - 0.1 * s, x + 0.1 * s, y + 1.3 * s, y + 1.55 * s, z - 0.7 * s, z + 0.7 * s); else B.box(k, x - 0.7 * s, x + 0.7 * s, y + 1.3 * s, y + 1.55 * s, z - 0.1 * s, z + 0.1 * s); }
function altarSet(C, B, o) {   // raised sanctuary, steps, free-standing altar, high altar + reredos, ambo, chairs, sanctuary lamp
  const F = C.FL, p = o.plat, y = F + o.ph;
  B.box(o.platK || 'marble', p[0], p[1], F - 0.1, y, p[2], p[3]); fl(C, p[0], p[1], p[2], p[3], y); steps(C, B, p[0] + 0.8, p[1] - 0.8, p[2] - 1.2, p[2], F, y, 3, 'marble');
  if (o.carpet) B.box('carpet', o.carpet[0], o.carpet[1], y, y + 0.02, o.carpet[2], o.carpet[3]);
  const a = o.altar; B.box('marble', a[0] - 1.6, a[0] + 1.6, y, y + 1.0, a[1] - 0.55, a[1] + 0.55); B.box('gold', a[0] - 1.65, a[0] + 1.65, y + 1.0, y + 1.06, a[1] - 0.6, a[1] + 0.6); C.WL.push({x0: a[0] - 1.6, x1: a[0] + 1.6, z0: a[1] - 0.55, z1: a[1] + 0.55, y0: y, y1: y + 1.0});
  B.box('gold', a[0] - 0.05, a[0] + 0.05, y + 1.06, y + 1.6, a[1] - 0.05, a[1] + 0.05); B.box('gold', a[0] - 0.25, a[0] + 0.25, y + 1.4, y + 1.46, a[1] - 0.05, a[1] + 0.05);
  for (const s of [-1, 1]) { B.cyl('gold', a[0] + s * 1.2, a[1], 0.05, 0.05, y + 1.06, y + 1.7, 6); B.box('lamp', a[0] + s * 1.2 - 0.03, a[0] + s * 1.2 + 0.03, y + 1.7, y + 1.82, a[1] - 0.03, a[1] + 0.03); }
  const r = o.reredos; B.box('marble', r[0] - r[2] / 2, r[0] + r[2] / 2, y, y + 1.2, r[1] - 0.6, r[1] + 0.6); B.box('marble', r[0] - r[2] / 2, r[0] + r[2] / 2, y + 1.2, y + r[3], r[1] + 0.2, r[1] + 0.6);
  for (let i = 0; i < 5; i++) { const x = r[0] - r[2] / 2 + r[2] * (i + 0.5) / 5, ht = r[3] + (i === 2 ? 2.4 : i % 2 ? 0.8 : 1.4); B.box('marble', x - 0.35, x + 0.35, y + 1.2, y + ht - 0.6, r[1] + 0.05, r[1] + 0.25); B.pyr('gold', x - 0.38, x + 0.38, r[1], r[1] + 0.3, y + ht - 0.6, y + ht + 0.6);
    B.box(i === 2 ? 'gold' : 'dark', x - 0.25, x + 0.25, y + 1.6, y + ht - 1.0, r[1] + 0.01, r[1] + 0.05); }
  crossOn(B, 'gold', r[0], y + r[3] + 3.0, r[1] + 0.15, 0.8, 'w'); C.WL.push({x0: r[0] - r[2] / 2, x1: r[0] + r[2] / 2, z0: r[1] - 0.6, z1: r[1] + 0.6, y0: y, y1: y + r[3]});
  if (o.ambo) { const m = o.ambo; B.box('marble', m[0] - 0.5, m[0] + 0.5, y, y + 1.2, m[1] - 0.4, m[1] + 0.4); B.box('wood', m[0] - 0.4, m[0] + 0.4, y + 1.15, y + 1.25, m[1] - 0.45, m[1] + 0.2); }
  for (const c of o.chairs || []) { B.box('wood', c[0] - 0.3, c[0] + 0.3, y, y + 0.48, c[1] - 0.3, c[1] + 0.3); B.box('wood', c[0] - 0.3, c[0] + 0.3, y + 0.48, y + 1.2, c[1] + 0.22, c[1] + 0.3); }
  if (o.lamp) B.box('lamp', o.lamp[0] - 0.12, o.lamp[0] + 0.12, o.lamp[2] - 0.3, o.lamp[2], o.lamp[1] - 0.12, o.lamp[1] + 0.12); }
function lamps(B, x0, x1, z0, z1, n, y, topY) { for (let i = 0; i < n; i++) for (const x of [x0, x1]) { const z = z0 + (z1 - z0) * (i + 0.5) / n; B.box('iron', x - 0.02, x + 0.02, y + 0.6, topY, z - 0.02, z + 0.02); B.cyl('iron', x, z, 0.55, 0.55, y + 0.5, y + 0.6, 8); B.cyl('lamp', x, z, 0.4, 0.25, y, y + 0.5, 8); } }
function organ(C, B, x0, x1, zw, y0, y1, k, zIn) { B.quad(k || 'pipes', [x0, y0, zw], [x1, y0, zw], [x1, y1, zw], [x0, y1, zw], [0, 0, zIn || 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); B.box('woodD', x0 - 0.3, x1 + 0.3, y0 - 0.6, y0, zw, zw + 0.8 * (zIn || 1)); }
function loft(C, B, x0, x1, z0, z1, y, front) { B.box('woodD', x0, x1, y - 0.35, y, z0, z1); fl(C, x0, x1, z0, z1, y); B.box('woodD', x0, x1, y, y + 1.05, front - 0.12, front); C.WL.push({x0, x1, z0: front - 0.12, z1: front, y0: y, y1: y + 1.05}); }
function quoins(B, k, x, z, sx, sz, y0, y1) { let i = 0; for (let y = y0; y < y1 - 0.3; y += 0.6, i++) { const L = i % 2 ? 0.75 : 0.45, L2 = i % 2 ? 0.45 : 0.75;
  B.box(k, Math.min(x - sx * L, x + sx * 0.06), Math.max(x - sx * L, x + sx * 0.06), y, y + 0.5, Math.min(z, z + sz * 0.06), Math.max(z, z + sz * 0.06));
  B.box(k, Math.min(x, x + sx * 0.06), Math.max(x, x + sx * 0.06), y, y + 0.5, Math.min(z - sz * L2, z + sz * 0.06), Math.max(z - sz * L2, z + sz * 0.06)); } }

/* ---------- the three churches (local frame: x across, z = w from the front wall toward the altar, y above the site datum) ---------- */
const FL = 0.9;
const HC = {id: 'holycross', name: 'Cathedral of the Holy Cross', frame: 'boston', O: [-1623.462, 2182.086], D: [0.92321, 0.384295], FL, yb: -0.3, wallT: 0.8,
  wallMat: 'pudding', trimMat: 'lime', intMat: 'plaster', roofMat: 'slate', floorMat: 'floorM', trimInt: 'whiteI', R: 75,
  blocks: [
    {x0: -5, x1: 5, z0: 0, z1: 60.88, h: 21, roof: {t: 'w', ridge: 29, g1: false, cross: -1}, ceil: {t: 'vault', ax: 'w', y: 18, rise: 8, mat: 'woodD', rib: 4.8, ribMat: 'gold'}, win: {bay: 4.8, off: 8.08, hi: [13.2, 17.6, 1.5, 'pt'], skip: s => s.ax === 'w'}},
    {x0: -9.1, x1: -5, z0: 0, z1: 60.88, h: 10.5, roof: {t: 'lean', ridge: 12.5, hi: 1}, ceil: {t: 'flat', y: 10.5, mat: 'woodD'}, win: {bay: 4.8, off: 8.08, lo: [FL + 3.0, FL + 8.4, 1.7, 'pt'], skip: s => s.ax === 'w'}, butt: {d: 1.1, w: 0.9, f: 0.98, pin: 2.4}},
    {x0: 5, x1: 9.11, z0: 0, z1: 60.88, h: 10.5, roof: {t: 'lean', ridge: 12.5, hi: -1}, ceil: {t: 'flat', y: 10.5, mat: 'woodD'}, win: {bay: 4.8, off: 8.08, lo: [FL + 3.0, FL + 8.4, 1.7, 'pt'], skip: s => s.ax === 'w'}, butt: {d: 1.1, w: 0.9, f: 0.98, pin: 2.4}},
    {x0: -18.93, x1: -9.1, z0: 0, z1: 12.25, h: 40, roof: {t: 'flat'}, cap: 10, ceil: {t: 'flat', y: 10, mat: 'woodD'}},
    {x0: 8.52, x1: 18.98, z0: 5.03, z1: 12.97, h: 24, roof: {t: 'flat'}, cap: 10, ceil: {t: 'flat', y: 10, mat: 'woodD'}},
    {x0: -23.29, x1: 23.69, z0: 60.88, z1: 76.31, h: 21, roof: {t: 'x', ridge: 29, cross: 1}, ceil: {t: 'vault', ax: 'x', y: 18, rise: 8, mat: 'woodD', rib: 4.7, ribMat: 'gold'}, win: {bay: 4.7, off: 0, lo: [FL + 3.2, FL + 9.6, 1.8, 'pt'], hi: [13.2, 17.4, 1.5, 'pt'], skip: s => s.ax === 'x'}, butt: {d: 1.1, w: 0.9, f: 0.9, pin: 2.4, skip: s => s.ax === 'x'}},
    {x0: -9.1, x1: 9.11, z0: 76.31, z1: 91.7, h: 21, roof: {t: 'w', ridge: 29, g0: false}, ceil: {t: 'vault', ax: 'w', y: 18, rise: 8, mat: 'woodD', rib: 3.85, ribMat: 'gold'}, win: {bay: 3.85, off: 76.31, lo: [FL + 4.0, FL + 15.4, 1.6, 'pt'], skip: s => s.ax === 'w'}, butt: {d: 1.2, w: 0.9, f: 0.9, pin: 2.6, skip: s => s.ax === 'w'}}],
  doors: [{ax: 'w', c: 0, a0: -2.2, a1: 2.2, y1: FL + 6.0, arch: 'pt'}, {ax: 'w', c: 0, a0: -15.4, a1: -12.6, y1: FL + 4.6, arch: 'pt'}, {ax: 'w', c: 5.03, a0: 12.35, a1: 15.15, y1: FL + 4.2, arch: 'pt'}],
  extra(C, Bo, Bi) { const F = pl('w', 0, -1), Fi = pl('w', 0.8, 1);
    rose(Bo, Bi, F, Fi, 0, 15.6, 3.6, 'rose', 'lime'); for (const a of [-1.3, 0, 1.3]) win(Bo, Bi, F, Fi, a, 0.8, 21.8, a ? 25.2 : 26.2, 'pt', 'lime');
    pbox(Bo, 'lime', F, -5, 5, 11.0, 11.4, 0, 0.3);   // gallery string course over the portals
    for (const a of [-4.1, -2.8, 2.8, 4.1]) { pbox(Bo, 'lime', F, a - 0.25, a + 0.25, C.yb, 10.8, 0, 0.45); Bo.pyr('lime', a - 0.3, a + 0.3, -0.55, 0.05, 10.8, 12.0); }
    tower(C, Bo, Bi, -18.93, -9.1, 0, 12.25, 40, {stages: [[30, 37.6, 2, 1.7], [21, 26.5, 1, 1.5]], pinH: 4.5, bw: 1.3, bd: 1.1});
    win(Bo, Bi, F, Fi, -14, 1.7, 12.5, 18.4, 'pt', 'lime'); win(Bo, null, F, null, -16.6, 0.7, 9.5, 12.3, 'pt', 'lime'); win(Bo, null, F, null, -11.4, 0.7, 9.5, 12.3, 'pt', 'lime');
    tower(C, Bo, Bi, 8.52, 18.98, 5.03, 12.97, 24, {stages: [[15.5, 21.4, 2, 1.4]], turret: 3.6, bw: 1.1, bd: 1.0, noParapet: true, cap: 0});
    win(Bo, Bi, pl('w', 5.03, -1), pl('w', 5.83, 1), 13.75, 1.5, 9.2, 13.6, 'pt', 'lime');
    for (const a of [-7.05, 7.05]) win(Bo, Bi, F, Fi, a, 1.3, 4.2, 9.2, 'pt', 'lime');
    for (const [x, s] of [[-23.29, -1], [23.69, 1]]) { const Ft = pl('x', x, s), Fti = pl('x', x - s * 0.8, -s); win(Bo, Bi, Ft, Fti, 68.6, 5.4, FL + 4.5, FL + 17.4, 'pt', 'lime');
      for (const a of [66.9, 68.6, 70.3]) pbox(Bo, 'lime', Ft, a - 0.09, a + 0.09, FL + 4.5, FL + 14.6, 0, 0.12); rose(Bo, Bi, Ft, Fti, 68.6, 24.0, 1.9, 'rose2', 'lime'); }
    { const Fe = pl('w', 91.7, 1), Fei = pl('w', 90.9, -1); for (const [a, t] of [[-3.1, 15.2], [0, 17.2], [3.1, 15.2]]) win(Bo, Bi, Fe, Fei, a, 1.9, FL + 5, FL + t, 'pt', 'lime'); rose(Bo, Bi, Fe, Fei, 0, 24, 1.8, 'rose2', 'lime'); }
    // site: Washington St, sidewalk, lawn with the cathedral's grounds
    Bo.box('asphalt', -130, 130, -0.32, -0.04, -60, -14); Bo.box('paving', -130, 130, -0.3, -0.02, -14, -3); Bo.box('lawn', -130, 130, -0.32, -0.04, -3, 140, 'b');
    Bo.box('paving', -20, 20, -0.3, 0.0, -14, 0); for (const z of [-37.5, -36.5]) Bo.box('whiteI', -130, 130, -0.04, -0.02, z, z + 0.15);
    fl(C, -140, 140, -70, 150, 0); },
  inside(C, B) { let n = 0;
    n += arcade(C, B, 'whiteI', 'x', -5, 8.08, 60.88, 4.8, FL, FL + 5.4, 10.5, 0.5, 'pt', 'gold', true); n += arcade(C, B, 'whiteI', 'x', 5, 8.08, 60.88, 4.8, FL, FL + 5.4, 10.5, 0.5, 'pt', 'gold', true);
    for (const [x, z] of [[-5, 60.88], [5, 60.88], [-5, 76.31], [5, 76.31]]) { colm(B, 'whiteI', x, z, FL, 17.8, 0.75, 'gold', true); C.WL.push({x0: x - 0.75, x1: x + 0.75, z0: z - 0.75, z1: z + 0.75, y0: 0, y1: 20}); }
    for (const x of [-5, 5]) { const F = pl('x', x, 1); for (const s of [-0.15, 0.15]) pquad(B, 'woodD', F, 8.08, 60.88, 10.5, 11.0, s); }
    pews(B, 'wood', -4.4, -0.9, 15, 57, 1.05); pews(B, 'wood', 0.9, 4.4, 15, 57, 1.05); pews(B, 'wood', -8.2, -5.7, 15, 57, 1.05); pews(B, 'wood', 5.7, 8.2, 15, 57, 1.05);
    altarSet(C, B, {plat: [-8.3, 8.3, 65.5, 90.8], ph: 0.9, altar: [0, 70], reredos: [0, 90.0, 7.5, 6.8], ambo: [-6.4, 67.2], chairs: [[4.6, 74.5], [5.4, 74.5], [-4.6, 74.5]], carpet: [-1.5, 1.5, 65.5, 89], lamp: [2.6, 71, FL + 5.5]});
    { const y = FL + 0.9; for (const [x, z] of [[-2.4, 68.2], [2.4, 68.2], [-2.4, 71.8], [2.4, 71.8]]) { B.cyl('marble', x, z, 0.22, 0.22, y, y + 7, 8); B.box('gold', x - 0.3, x + 0.3, y + 6.8, y + 7.1, z - 0.3, z + 0.3); }
      B.box('gold', -2.8, 2.8, y + 7.1, y + 7.9, 67.8, 72.2); B.pyr('gold', -2.8, 2.8, 67.8, 72.2, y + 7.9, y + 10.2); crossOn(B, 'gold', 0, y + 10.2, 70, 0.6, 'w');
      // cathedra: the archbishop's chair under a small canopy, on the gospel side
      B.box('wood', 6.2, 7.6, y, y + 0.55, 73.4, 74.8); B.box('carpet', 6.3, 7.5, y + 0.55, y + 0.62, 73.5, 74.7); B.box('wood', 7.4, 7.6, y + 0.55, y + 3.4, 73.4, 74.8); B.box('gold', 6.0, 7.7, y + 3.4, y + 3.7, 73.2, 75.0); B.pyr('gold', 6.0, 7.7, 73.2, 75.0, y + 3.7, y + 4.8); }
    loft(C, B, -8.3, 8.3, 0.8, 8.0, FL + 7.2, 8.0); organ(C, B, -4.6, -1.4, 0.85, FL + 8.0, FL + 13.6); organ(C, B, 1.4, 4.6, 0.85, FL + 8.0, FL + 13.6);
    lamps(B, -2.6, 2.6, 14, 58, 6, FL + 9, 25.6); lamps(B, -7.1, 7.1, 14, 58, 6, FL + 7.0, 10.5);
    return n; },
  spots: {'holy-cross': [0, 0, -9, 0, 1, true], 'holy-cross-nave': [0, FL, 14, 0, 1, true], 'holy-cross-sanctuary': [0, FL, 62.4, 0, 1, false]},
  board: ['Cathedral of the Holy Cross', ['Mother Church of the Roman Catholic Archdiocese of Boston, 1400 Washington Street in the South End. Ground was broken in 1866 and the cathedral was dedicated on December 8, 1875.',
    'Gothic Revival design by Patrick C. Keely, built of Roxbury puddingstone with gray limestone trim; about 364 ft long, seating about 2,000. The planned spires on the two front towers were never built.',
    'Inside: pointed arcades on clustered columns, a timber vault, stained-glass lancets and rose windows, the marble sanctuary with the high altar and the cathedra. Restored 2017-2019.'], 'Boston, Massachusetts  -  simplified model on the OpenStreetMap footprint']};
const SM = {id: 'stmarys', name: "St. Mary's Church", frame: 'home', O: [-2045.214, 2388.203], D: [0.170209, -0.985408], FL, wallT: 0.75,
  wallMat: 'granite', trimMat: 'lime', intMat: 'plaster', roofMat: 'slate', floorMat: 'floorS', trimInt: 'whiteI', R: 45,
  blocks: [
    {x0: -6.03, x1: 5.42, z0: 0, z1: 8.85, h: 34, roof: {t: 'flat'}, cap: 9, ceil: {t: 'flat', y: 9, mat: 'woodD'}},
    {x0: -14.46, x1: 13.9, z0: 8.85, z1: 14.3, h: 9, roof: {t: 'x', ridge: 12.5}, ceil: {t: 'flat', y: 9, mat: 'woodD'}, win: {bay: 3.0, off: 0, lo: [FL + 2.4, FL + 6.0, 1.1, 'pt'], only: (s, a) => s.ax === 'x' || Math.abs(a) > 7.5}, butt: {d: 0.8, w: 0.7, f: 0.9, skip: s => s.ax === 'w'}},
    {x0: -5.5, x1: 5.5, z0: 14.3, z1: 51.55, h: 15, roof: {t: 'w', ridge: 22, g1: false}, ceil: {t: 'vault', ax: 'w', y: 13, rise: 6, mat: 'plaster', rib: 4.656, ribMat: 'whiteI'}, win: {bay: 4.656, off: 14.3, hi: [9.7, 12.7, 1.2, 'pt'], skip: s => s.ax === 'w'}},
    {x0: -11.01, x1: -5.5, z0: 14.3, z1: 51.55, h: 8.5, roof: {t: 'lean', ridge: 9.4, hi: 1}, ceil: {t: 'flat', y: 8.5, mat: 'plaster'}, win: {bay: 4.656, off: 14.3, lo: [FL + 2.2, FL + 6.4, 1.5, 'pt'], skip: s => s.ax === 'w'}, butt: {d: 0.9, w: 0.8, f: 0.96, pin: 1.2}},
    {x0: 5.5, x1: 11.08, z0: 14.3, z1: 51.55, h: 8.5, roof: {t: 'lean', ridge: 9.4, hi: -1}, ceil: {t: 'flat', y: 8.5, mat: 'plaster'}, win: {bay: 4.656, off: 14.3, lo: [FL + 2.2, FL + 6.4, 1.5, 'pt'], skip: s => s.ax === 'w'}, butt: {d: 0.9, w: 0.8, f: 0.96, pin: 1.2}},
    {x0: -5.65, x1: 5.65, z0: 51.55, z1: 57.6, h: 15, roof: {t: 'w', ridge: 22, g0: false, cross: 1}, ceil: {t: 'vault', ax: 'w', y: 13, rise: 6, mat: 'plaster', rib: 3.0, ribMat: 'whiteI'}},
    {x0: -24.1, x1: -5.65, z0: 49.7, z1: 57.6, h: 7, roof: {t: 'x', ridge: 9.5}, ceil: {t: 'flat', y: 7, mat: 'woodD'}, win: {bay: 3.2, off: 0, lo: [FL + 2.0, FL + 4.8, 1.1, 'pt']}}],
  doors: [{ax: 'w', c: 0, a0: -1.95, a1: 1.35, y1: FL + 5.0, arch: 'pt'}, {ax: 'w', c: 8.85, a0: -11.4, a1: -9.0, y1: FL + 3.6, arch: 'pt'}, {ax: 'w', c: 8.85, a0: 8.6, a1: 11.0, y1: FL + 3.6, arch: 'pt'}],
  extra(C, Bo, Bi) { const F = pl('w', 0, -1), Fi = pl('w', 0.75, 1);
    tower(C, Bo, Bi, -6.03, 5.42, 0, 8.85, 34, {stages: [[26.2, 31.8, 2, 1.3], [18.5, 23.4, 1, 1.5]], pinH: 3.4, bw: 1.0, bd: 0.85});
    win(Bo, Bi, F, Fi, -0.3, 2.2, 10.6, 16.6, 'pt', 'lime'); crossOn(Bo, 'lime', -0.3, 35.1, 4.4, 1.5, 'w');
    rose(Bo, Bi, pl('w', 14.3, -1), pl('w', 15.05, 1), 0, 17.6, 1.7, 'rose', 'lime');
    { const Fe = pl('w', 57.6, 1), Fei = pl('w', 56.85, -1); win(Bo, Bi, Fe, Fei, 0, 3.0, FL + 5.5, FL + 12.6, 'pt', 'lime'); for (const a of [-0.5, 0.5]) pbox(Bo, 'lime', Fe, a - 0.08, a + 0.08, FL + 5.5, FL + 10.8, 0, 0.12); }
    // limestone quoins on the outer corners of the front range and the aisles
    for (const [x, z, sx, sz] of [[-14.46, 8.85, -1, -1], [13.9, 8.85, 1, -1], [-11.01, 51.55, -1, 1], [11.08, 51.55, 1, 1], [-11.01, 14.3, -1, -1], [11.08, 14.3, 1, -1]]) quoins(Bo, 'lime', x, z, sx, sz, 0, x === -14.46 || x === 13.9 ? 8.6 : 8.2);
    Bo.box('paving', -16, 15.5, C.yb, 0.0, -12, 8.85, 't'); Bo.quad('paving', [-16, 0, -12], [15.5, 0, -12], [15.5, 0, 0], [-16, 0, 0], [0, 1, 0]); Bo.quad('paving', [-16, 0, 0], [-6.03, 0, 0], [-6.03, 0, 8.85], [-16, 0, 8.85], [0, 1, 0]); Bo.quad('paving', [5.42, 0, 0], [15.5, 0, 0], [15.5, 0, 8.85], [5.42, 0, 8.85], [0, 1, 0]);
    fl(C, -16, 15.5, -12, 8.85, 0); },
  inside(C, B) { let n = 0;
    n += arcade(C, B, 'whiteI', 'x', -5.5, 14.3, 51.55, 4.656, FL, FL + 3.2, 8.5, 0.38, 'pt', 'gold', false); n += arcade(C, B, 'whiteI', 'x', 5.5, 14.3, 51.55, 4.656, FL, FL + 3.2, 8.5, 0.38, 'pt', 'gold', false);
    pews(B, 'wood', -4.8, -0.8, 19.5, 47.5, 1.0); pews(B, 'wood', 0.8, 4.8, 19.5, 47.5, 1.0); pews(B, 'wood', -10.1, -6.3, 19.5, 47.5, 1.0); pews(B, 'wood', 6.3, 10.2, 19.5, 47.5, 1.0);
    altarSet(C, B, {plat: [-5.0, 5.0, 49.8, 56.8], ph: 0.6, altar: [0, 52.0], reredos: [0, 56.2, 6.0, 5.6], ambo: [-3.7, 50.6], chairs: [[3.3, 53.0], [4.1, 53.0]], carpet: [-1.2, 1.2, 49.8, 55.4], lamp: [2.4, 51.4, FL + 4.4]});
    loft(C, B, -5.4, 5.4, 14.35, 18.4, FL + 5.0, 18.4); organ(C, B, -4.0, 4.0, 14.4, FL + 5.6, FL + 12.0);
    lamps(B, -2.4, 2.4, 19, 49, 5, FL + 7.2, 18.6);
    return n; },
  spots: {'st-marys-taunton': [-0.3, 0, -10, 0, 1, true], 'st-marys-taunton-nave': [0, FL, 19, 0, 1, true]},
  board: ["St. Mary's Church", ["114 St. Mary's Square (Broadway at Washington Street), Taunton. The parish, Taunton's first, was founded in 1830 by Irish immigrants who worked in the city's textile and silver mills; every later Catholic parish in Taunton grew from it.",
    'This, its third church, was designed by Patrick C. Keely and completed in 1868: a massive Late Gothic Revival stone church with buttressed walls, quoined corners, a square front tower and a gabled nave with a clerestory.',
    "Part of the St. Mary's Complex on the National Register of Historic Places (1984). The church has been closed since 2023 for structural repairs."], 'Taunton, Massachusetts  -  simplified model on the OpenStreetMap footprint']};
const SJ = {id: 'stjude', name: 'St. Jude the Apostle', frame: 'home', O: [-2606.166, 591.921], D: [0.092371, -0.995725], FL, wallT: 0.6,
  wallMat: 'brick', trimMat: 'lime', intMat: 'plaster', roofMat: 'slateR', floorMat: 'floorS', trimInt: 'whiteI', R: 40,
  blocks: [
    {x0: -6.27, x1: 6.46, z0: 0, z1: 3.5, h: 5.5, roof: {t: 'w', ridge: 8.2, g1: false, cross: -1}, ceil: {t: 'flat', y: 5.4, mat: 'woodD'}},
    {x0: -10.12, x1: 10.1, z0: 3.5, z1: 39.2, h: 10.5, roof: {t: 'w', ridge: 17.5, g1: false, cross: -1}, ceil: {t: 'barrel', ax: 'w', y: 9.2, rise: 5.0, mat: 'plaster', rib: 4.4, ribMat: 'whiteI'}, win: {bay: 4.4, off: 3.5, lo: [FL + 3.0, FL + 8.0, 1.6, 'rd'], skip: s => s.ax === 'w'}, butt: {d: 0.35, w: 0.8, f: 0.97}},
    {x0: -12.85, x1: -10.12, z0: 28.88, z1: 39.2, h: 6.5, roof: {t: 'lean', ridge: 8.2, hi: 1}, ceil: {t: 'flat', y: 6.4, mat: 'plaster'}, win: {bay: 3.44, off: 28.88, lo: [FL + 2.0, FL + 4.6, 1.0, 'rd'], skip: s => s.ax === 'w'}},
    {x0: 10.1, x1: 12.49, z0: 28.07, z1: 39.58, h: 6.5, roof: {t: 'lean', ridge: 8.2, hi: -1}, ceil: {t: 'flat', y: 6.4, mat: 'plaster'}, win: {bay: 3.84, off: 28.07, lo: [FL + 2.0, FL + 4.6, 1.0, 'rd'], skip: s => s.ax === 'w'}},
    {x0: -18.64, x1: 16.25, z0: 39.2, z1: 45.14, h: 10.5, roof: {t: 'x', ridge: 16.0, cross: 1}, ceil: {t: 'barrel', ax: 'x', y: 9.2, rise: 4.0, mat: 'plaster'}, win: {bay: 2.97, off: 39.2, lo: [FL + 3.0, FL + 8.0, 1.4, 'rd'], only: (s, a) => s.ax === 'x'}},
    {x0: -15.46, x1: 11.51, z0: 45.14, z1: 50.82, h: 8.5, roof: {t: 'x', ridge: 11.5}, ceil: {t: 'flat', y: 8.4, mat: 'plaster'}, win: {bay: 4.5, off: -15.46, lo: [FL + 3.0, FL + 6.4, 1.2, 'rd'], only: (s, a) => s.ax === 'w' && Math.abs(a) > 7}}],
  doors: [{ax: 'w', c: 0, a0: -1.2, a1: 1.4, y1: FL + 3.2, arch: 'rd'}, {ax: 'w', c: 0, a0: -4.9, a1: -3.5, y1: FL + 2.5, arch: 'rd'}, {ax: 'w', c: 0, a0: 3.7, a1: 5.1, y1: FL + 2.5, arch: 'rd'}],
  extra(C, Bo, Bi) { const F = pl('w', 3.5, -1), Fi = pl('w', 4.1, 1);
    rose(Bo, Bi, F, Fi, 0, 12.2, 2.3, 'rose', 'lime'); for (const a of [-7.6, 7.6]) win(Bo, Bi, F, Fi, a, 1.2, FL + 3.0, FL + 7.6, 'rd', 'lime');
    // Lombard arched corbel table along both rakes of the main gable, corner lesenes with small caps
    for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12; for (const s of [-1, 1]) { const a0 = s * 10.1 * (1 - t0), a1 = s * 10.1 * (1 - t1), v0 = 10.5 + 7 * t0 - 0.7, v1 = 10.5 + 7 * t1 - 0.7; Bo.quad('lime', F.P(a0, v0, 0.12), F.P(a1, v1, 0.12), F.P(a1, v1 - 0.28, 0.12), F.P(a0, v0 - 0.28, 0.12), F.n); pbox(Bo, 'lime', F, Math.min(a0, a1) + 0.25, Math.min(a0, a1) + 0.4, v0 - 0.75, v0 - 0.28, 0, 0.14); } }
    for (const a of [-10.12, 10.1]) { pbox(Bo, 'brick', F, a - (a < 0 ? 0 : 0.9), a + (a < 0 ? 0.9 : 0), C.yb, 12.2, 0, 0.5); Bo.pyr('lime', ...(() => { const q = F.P(a + (a < 0 ? 0.45 : -0.45), 0, 0.25); return [q[0] - 0.6, q[0] + 0.6, q[2] - 0.6, q[2] + 0.6]; })(), 12.2, 13.6); }
    pbox(Bo, 'lime', pl('w', 0, -1), -6.27, 6.46, 5.0, 5.5, 0, 0.2); { const Fp = pl('w', 0, -1); for (let a = -6.0; a < 6.3; a += 0.8) Bo.quad('lime', Fp.P(a, 4.7, 0.1), Fp.P(a + 0.6, 4.7, 0.1), Fp.P(a + 0.6, 5.0, 0.1), Fp.P(a, 5.0, 0.1), Fp.n); }
    // round stair turret on the east flank, conical cap
    Bo.cyl('brick', 13.8, 34.9, 2.1, 2.1, C.yb, 12.5, 12); Bo.cyl('lime', 13.8, 34.9, 2.25, 2.25, 12.3, 12.7, 12); Bo.cyl('slateR', 13.8, 34.9, 2.3, 0.02, 12.7, 16.6, 12); C.WL.push({x0: 11.7, x1: 15.9, z0: 32.8, z1: 37.0, y0: C.yb, y1: 12.5});
    for (const y of [4, 8.5]) { const a = 0.9; Bo.box('glassO', 13.8 + Math.cos(a) * 2.12 - 0.25, 13.8 + Math.cos(a) * 2.12 + 0.25, y, y + 1.2, 34.9 - Math.sin(a) * 2.12 - 0.25, 34.9 - Math.sin(a) * 2.12 + 0.25); }
    { const Fe = pl('w', 50.82, 1), Fei = pl('w', 50.22, -1); rose(Bo, Bi, Fe, Fei, -2, 6.4, 1.3, 'rose2', 'lime'); }
    Bo.box('paving', -12, 12, C.yb, 0.0, -10, 0, 't'); Bo.quad('paving', [-12, 0, -10], [12, 0, -10], [12, 0, 0], [-12, 0, 0], [0, 1, 0]); fl(C, -12, 12, -10, 0, 0); },
  inside(C, B) {
    pews(B, 'wood', -8.6, -1.2, 8.0, 35.0, 1.0); pews(B, 'wood', 1.2, 8.6, 8.0, 35.0, 1.0);
    altarSet(C, B, {plat: [-9.2, 9.2, 40.3, 50.1], ph: 0.6, altar: [0, 43.4], reredos: [0, 49.6, 5.6, 5.0], ambo: [-5.6, 41.4], chairs: [[4.4, 44.6], [5.2, 44.6]], carpet: [-1.2, 1.2, 40.3, 48.8], lamp: [2.4, 42.6, FL + 4.2]});
    loft(C, B, -6.2, 6.2, 3.6, 7.0, FL + 4.6, 7.0); organ(C, B, -3.5, 3.5, 4.15, FL + 5.2, FL + 9.2);
    for (const x of [-12.0, 11.6]) B.box('marble', x - 0.5, x + 0.5, FL, FL + 1.0, 33.0, 35.0);   // side altars in the chapels
    lamps(B, -3.0, 3.0, 8, 36, 5, FL + 6.4, 13.8);
    return 0; },
  spots: {'st-jude-taunton': [0.1, 0, -8.5, 0, 1, true], 'st-jude-taunton-nave': [0, FL, 6.5, 0, 1, true]},
  board: ['St. Jude the Apostle', ['249 Whittenton Street, Taunton. The church was built as St. Jacques (founded 1904, the first French-language parish in the Diocese of Fall River; church 1906), described in the state survey as Lombard Romanesque.',
    'In 2007 St. Jacques and Our Lady of the Immaculate Conception merged as St. Jude the Apostle, which kept this building; Holy Rosary parish joined in 2013. Daily Mass is held in the basement chapel.',
    'Model: brick with limestone trim, gabled front with a rose window and arched corbel table, an entrance porch with three round-arched doors, transepts and a round stair turret.'], 'Taunton, Massachusetts  -  simplified model on the OpenStreetMap footprint']};
const SITES = [HC, SM, SJ];

/* ---------- runtime: placement, lazy build, collision, spots, menus ---------- */
SITES.forEach(C => { C.S = []; C.WL = []; C.Si = []; C.WLi = []; C.ext = null; C.intr = null; C.Y0 = 0; C.P = {x: 0, z: 0}; C.built = false; C.yb = C.yb !== undefined ? C.yb : -1.5;
  C.bnd = C.blocks.reduce((b, k) => [Math.min(b[0], k.x0), Math.max(b[1], k.x1), Math.min(b[2], k.z0), Math.max(b[3], k.z1)], [1e9, -1e9, 1e9, -1e9]);
  C.cen = [(C.bnd[0] + C.bnd[1]) / 2, (C.bnd[2] + C.bnd[3]) / 2]; });
function bosOrigin() { const Cc = W3D.cities, Dd = Cc && Cc.DEFS && Cc.DEFS.boston; const RE = W3D.realEarth; let a = RE && RE.anchors && RE.anchors.boston;
  const dx = Dd ? Dd.x : 100000, dz = Dd ? Dd.z : 60000; if (!a) a = {lat: BA0.lat, lon: BA0.lon, x: dx, z: dz}; const k = kxy(a.lat);
  return {x: (a.x !== undefined ? a.x : dx) + (BA0.lon - a.lon) * k.kx, z: (a.z !== undefined ? a.z : dz) - (BA0.lat - a.lat) * k.ky}; }
function org(C) { return C.frame === 'boston' ? {x: C.P.x + C.O[0], z: C.P.z + C.O[1]} : {x: C.O[0], z: C.O[1]}; }
function toW(C, lx, lz) { const o = org(C), D = C.D; return [o.x + lx * D[1] + lz * D[0], o.z - lx * D[0] + lz * D[1]]; }
function toL(C, x, z) { const o = org(C), D = C.D, dx = x - o.x, dz = z - o.z; return [dx * D[1] - dz * D[0], dx * D[0] + dz * D[1]]; }
const yawL = (C, dx, dz) => { const D = C.D, wx = dx * D[1] + dz * D[0], wz = -dx * D[0] + dz * D[1]; return Math.atan2(-wx, -wz) * 180 / Math.PI; };
const inFoot = (C, lx, lz, m) => { m = m || 0; return C.blocks.some(b => lx > b.x0 - m && lx < b.x1 + m && lz > b.z0 - m && lz < b.z1 + m); };
const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
function siteLevel(C) { if (C.frame === 'boston') { C.Y0 = 0; return; } let mx = -1e9, mn = 1e9; const R = C.blocks.concat([{x0: C.bnd[0] - 2, x1: C.bnd[1] + 2, z0: -12, z1: 0}]);
  for (const b of R) for (let x = b.x0; x <= b.x1 + 0.01; x += 3) for (let z = b.z0; z <= b.z1 + 0.01; z += 3) { const w = toW(C, Math.min(x, b.x1), Math.min(z, b.z1)), h = tH(w[0], w[1]); mx = Math.max(mx, h); mn = Math.min(mn, h); }
  C.Y0 = mx + 0.05; C.yb = Math.max(-8, mn - C.Y0 - 0.4); }
function gHook(x, z, y) { for (const C of SITES) { if (!C.built) continue; const [lx, lz] = toL(C, x, z), B = C.gb; if (lx < B[0] || lx > B[1] || lz < B[2] || lz > B[3]) continue;
    const ly = y - C.Y0 + 0.65; let best = -1e9, hit = false;
    for (const L of [C.S, C.Si]) for (const s of L) { if (lx < s.x0 || lx > s.x1 || lz < s.z0 || lz > s.z1) continue; let sy = s.y; if (s.ax) { const t = (lz - s.z0) / (s.z1 - s.z0); sy = s.ya + (s.yb - s.ya) * t; } if (sy <= ly && sy > best) { best = sy; hit = true; } }
    const inF = inFoot(C, lx, lz); if (inF && (!hit || best < C.FL)) return C.Y0 + C.FL;   // never let anyone sink under the main floor inside the walls
    if (hit) return best + C.Y0; } return null; }
function bHook(x, z, y) { for (const C of SITES) { if (!C.built) continue; const [lx, lz] = toL(C, x, z), B = C.gb; if (lx < B[0] || lx > B[1] || lz < B[2] || lz > B[3]) continue; const ly = y - C.Y0;
    for (const L of [C.WL, C.WLi]) for (const w of L) if (lx > w.x0 - 0.3 && lx < w.x1 + 0.3 && lz > w.z0 - 0.3 && lz < w.z1 + 0.3 && w.y1 > ly + 0.35 && w.y0 < ly + 1.7) return true; } return false; }
function hooks() { W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); }
function dispose(g) { g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
function place(C, g) { const o = org(C); g.position.set(o.x, C.Y0, o.z); g.rotation.set(0, Math.atan2(C.D[0], C.D[1]), 0); g.updateMatrixWorld(true); }
function parent(C) { return C.frame === 'boston' ? sceneEl().object3D : W3D.root; }
function clearTrees(C) { let n = 0; const c = toW(C, C.cen[0], C.cen[1]); for (const im of (W3D.root ? W3D.root.children : [])) { if (!im.isInstancedMesh || im.count < 200) continue; const e = im.instanceMatrix.array; let ch = false;
    for (let i = 0; i < im.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14]; if (Math.abs(x - c[0]) > 90 || Math.abs(z - c[1]) > 90 || (e[o] === 0 && e[o + 5] === 0)) continue;
      const [lx, lz] = toL(C, x, z); if (inFoot(C, lx, lz, 3) || (lz > -13 && lz < 1 && lx > C.bnd[0] - 3 && lx < C.bnd[1] + 3)) { for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[o + j] = 0; ch = true; n++; } }
    if (ch) im.instanceMatrix.needsUpdate = true; } return n; }
function ensureExt(C) { if (C.ext) return; if (C.frame === 'boston') C.P = bosOrigin(); siteLevel(C); C.S = []; C.WL = [];
  const Bo = new Bag(), Bi = new Bag(); SGN = 0; buildShell(C, Bo, Bi); C.extra(C, Bo, Bi);
  for (const b of C.blocks) if (b.int !== false) fl(C, b.x0, b.x1, b.z0, b.z1, C.FL);
  for (const d of C.doors) steps(C, Bo, d.a0 - 0.7, d.a1 + 0.7, d.c - 1.9, d.c + 0.02, 0, C.FL, 4, C.trimMat);
  const g = new THREE.Group(); g.name = 'cath-' + C.id; const n = Bo.flush(g, mats(), 'cath-' + C.id) + Bi.flush(g, mats(), 'cath-' + C.id + 'i'); g.userData.tris = n | 0;
  place(C, g); parent(C).add(g); C.ext = g;
  C.gb = C.S.reduce((b, s) => [Math.min(b[0], s.x0), Math.max(b[1], s.x1), Math.min(b[2], s.z0), Math.max(b[3], s.z1)], [C.bnd[0] - 3, C.bnd[1] + 3, C.bnd[2] - 3, C.bnd[3] + 3]);
  C.built = true; hooks(); C.cleared = C.frame === 'home' ? clearTrees(C) : 0;
  if (!C.cut && W3D.realEarth && W3D.realEarth.addCut) { C.cut = true; const c = toW(C, C.cen[0], C.cen[1]), q = C.frame === 'boston' ? {lat: BA0.lat - (c[1] - C.P.z) / kxy(BA0.lat).ky, lon: BA0.lon + (c[0] - C.P.x) / kxy(BA0.lat).kx} : {lat: LAT0 - c[1] / KY, lon: LON0 + c[0] / KX};
    W3D.realEarth.addCut({lat: q.lat, lon: q.lon, half: Math.max(C.bnd[1] - C.bnd[0], C.bnd[3] - C.bnd[2]) / 2 + 6, need: new RegExp('^cath-' + C.id + '$')}); }
  console.log('catholic: ' + C.id + ' exterior built, ' + n + ' tris, Y0 ' + C.Y0.toFixed(2) + (C.cleared ? ', ' + C.cleared + ' trees cleared' : '')); }
function ensureInt(C) { if (C.intr || !C.ext) return; const s = C.S, w = C.WL; C.S = C.Si = []; C.WL = C.WLi = [];
  const B = new Bag(); buildInside(C, B); C.inside(C, B); C.S = s; C.WL = w;
  const g = new THREE.Group(); g.name = 'cath-' + C.id + '-in'; g.userData.tris = B.flush(g, mats(), 'cath-' + C.id + '-in') | 0; place(C, g); parent(C).add(g); C.intr = g;
  console.log('catholic: ' + C.id + ' interior built, ' + g.userData.tris + ' tris'); }
function dropInt(C) { if (!C.intr) return; C.intr.parent && C.intr.parent.remove(C.intr); dispose(C.intr); C.intr = null; C.Si = []; C.WLi = []; }
function dropExt(C) { dropInt(C); if (!C.ext) return; C.ext.parent && C.ext.parent.remove(C.ext); dispose(C.ext); C.ext = null; C.built = false; C.S = []; C.WL = []; }
// keep Boston loaded while you're at the cathedral (cities.js unloads > 3 km from the pad; Holy Cross is ~2.7 km out)
{ const prev = W3D.cityKeep; W3D.cityKeep = (x, z) => (prev ? prev(x, z) : false) || (HC.built && (() => { const l = toL(HC, x, z); return Math.abs(l[0]) < 300 && l[1] > -250 && l[1] < 350; })()); }
// grass tufts / generic houses stay off the Taunton sites
W3D.keepOut = (W3D.keepOut || []).concat(...[SM, SJ].map(C => [[C.cen[0], C.bnd[2] + 8], [C.cen[0], C.cen[1]], [C.cen[0], C.bnd[3] - 8], [C.cen[0], -6]].map(([a, b]) => { const w = toW(C, a, b); return {x: w[0], z: w[1], r: Math.max(C.bnd[1] - C.bnd[0], 16) / 2 + 6, name: C.name}; })));
AFRAME.registerComponent('w3d-catholic', { tick: function (t) { if ((this.t || 0) > t - 500) return; this.t = t; const sc = this.el; if (!sc.camera || !W3D.root) return;
  const v = sc.camera.getWorldPosition(new THREE.Vector3()), Cc = W3D.cities, inBos = !!(Cc && Cc.current && Cc.current() === 'boston' && Cc.isReady && Cc.isReady('boston'));
  for (const C of SITES) { const on = C.frame === 'boston' ? inBos : !!W3D.active && !(Cc && Cc.current && Cc.current());
    if (!on) { if (C.frame === 'boston') dropExt(C); else { if (C.ext) C.ext.visible = false; if (C.intr) C.intr.visible = false; } continue; }
    if (C.frame === 'boston' && C.ext) { const P = bosOrigin(); if (Math.abs(P.x - C.P.x) > 0.01 || Math.abs(P.z - C.P.z) > 0.01) { C.P = P; place(C, C.ext); if (C.intr) place(C, C.intr); } }
    const c = toW(C, C.cen[0], C.cen[1]), d = Math.hypot(v.x - c[0], v.z - c[1]), far = C.frame === 'boston' ? 1800 : 1000;
    if (!C.ext && d < far) ensureExt(C); else if (C.ext && d > far + 500) dropExt(C);
    if (C.ext && !C.intr && d < 190) ensureInt(C); else if (C.intr && d > 290) dropInt(C);
    if (C.ext) C.ext.visible = true; if (C.intr) C.intr.visible = true; } } });
(function attach() { const sc = sceneEl(); if (!sc) return setTimeout(attach, 300); sc.setAttribute('w3d-catholic', ''); })();
// ---------- arrival board ----------
let board = null;
function wrap(g, t, w) { const out = []; let line = ''; t.split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (g.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); if (line) out.push(line); return out; }
function dropBoard() { if (board) { board.parent && board.parent.remove(board); board.geometry.dispose(); board.material.map.dispose(); board.material.dispose(); board = null; } }
function showBoard(title, lines, foot) { dropBoard(); const sc = sceneEl(); if (!sc || !sc.camera) return;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'); g.fillStyle = 'rgba(16,20,34,0.93)'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 620);
  g.fillStyle = '#ffe08a'; g.font = 'bold 42px system-ui, sans-serif'; g.fillText(title, 40, 70); g.fillStyle = '#eef4f6'; g.font = '24px system-ui, sans-serif'; let y = 112;
  lines.forEach(l => { wrap(g, l, 944).forEach(r => { if (y < 590) g.fillText(r, 40, y); y += 30; }); y += 8; }); g.fillStyle = '#9fb4bd'; g.font = '20px system-ui, sans-serif'; g.fillText(foot, 40, 616);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.12), new THREE.MeshBasicMaterial({map: t, fog: false, toneMapped: false, side: THREE.DoubleSide})); board.name = 'cath-board';
  const cam = sc.camera, p = cam.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
  board.position.set(p.x + f.x * 4.6 + f.z * 2.2, p.y - 0.3, p.z + f.z * 4.6 - f.x * 2.2); board.lookAt(p.x, p.y - 0.3, p.z); sc.object3D.add(board); }
setInterval(() => { if (!board) return; const sc = sceneEl(); if (!sc || !sc.camera) return; if (sc.camera.getWorldPosition(new THREE.Vector3()).distanceTo(board.position) > 60) dropBoard(); }, 2000);
const level = () => { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'], sc = sceneEl(); if (lc && sc && !sc.is('vr-mode')) lc.pitchObject.rotation.x = -0.03; };
function spot(C, key) { const [lx, ly, lz, dx, dz, brd] = C.spots[key]; return () => {
  const go = () => { ensureExt(C); ensureInt(C); const w = toW(C, lx, lz); W3D.teleportTo(w[0], C.Y0 + ly + 0.05, w[1], yawL(C, dx, dz)); level(); };
  const fin = () => { go(); setTimeout(go, 700); if (brd) setTimeout(() => showBoard(C.board[0], C.board[1], C.board[2]), 1100); };
  if (C.frame === 'boston') { const Cc = W3D.cities; if (!Cc) return; Cc.enter('boston'); Promise.resolve(Cc.load('boston')).then(() => { C.P = bosOrigin(); const w = toW(C, lx, lz); W3D.teleportTo(w[0], C.Y0 + ly + 0.05, w[1], yawL(C, dx, dz)); setTimeout(fin, 500); setTimeout(go, 2200); }); return; }
  const w0 = toW(C, lx, lz); W3D.teleportTo(w0[0], undefined, w0[1], yawL(C, dx, dz)); setTimeout(fin, 400); }; }
const SP = {}; SITES.forEach(C => { for (const k in C.spots) SP[k] = spot(C, k); });
Object.assign(SP, {'cathedral-of-the-holy-cross': SP['holy-cross'], holycross: SP['holy-cross'], 'holy-cross-cathedral': SP['holy-cross'], 'bos-holycross': SP['holy-cross'], 'st-marys': SP['st-marys-taunton'], 'st-marys-church': SP['st-marys-taunton'], 'st-jude': SP['st-jude-taunton'], 'st-jude-the-apostle': SP['st-jude-taunton']});
(function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP); })();
if (Array.isArray(window.FP_BOSAREA)) window.FP_BOSAREA.push(['holycross', 'Cathedral of the Holy Cross']);   // Go to > Earth places > Boston & area
const MENU = [['holy-cross', 'Holy Cross Cathedral (Boston)', 'cathvr-hc'], ['holy-cross-nave', 'Holy Cross: nave & altar', 'cathvr-hc-nave'], ['st-marys-taunton', "St. Mary's, Taunton", 'cathvr-sm'],
  ['st-marys-taunton-nave', "St. Mary's: nave", 'cathvr-sm-nave'], ['st-jude-taunton', 'St. Jude, Taunton', 'cathvr-sj'], ['st-jude-taunton-nave', 'St. Jude: nave', 'cathvr-sj-nave']];
function menus() { const ui = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
  MENU.forEach(([w, label, id]) => { if (ui && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.textContent = label; b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); }); ui.appendChild(b); }
    if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); }); bar.appendChild(p); } }); }
const iv = setInterval(() => { if (document.getElementById('jf-inbox') && document.getElementById('vrbar')) { menus(); clearInterval(iv); } }, 700); setTimeout(() => clearInterval(iv), 120000);
W3D.catholic = {SITES, toW, toL, ensureExt, ensureInt, stats: () => SITES.map(C => ({id: C.id, ext: !!C.ext, int: !!C.intr, tris: (C.ext ? C.ext.userData.tris : 0) + (C.intr ? C.intr.userData.tris : 0), Y0: +C.Y0.toFixed(2), P: C.P, cleared: C.cleared || 0, S: C.S.length + C.Si.length, WL: C.WL.length + C.WLi.length}))};
})();
