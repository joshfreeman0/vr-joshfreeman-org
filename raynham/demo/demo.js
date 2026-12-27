/* Raynham VR demo: the nine landmarks laid out inside the Aggregate Industries gravel pit (the owner's yellow loop), Raynham MA.
   Standalone preview at /raynham/demo/. It does not load or change the main world. World frame = the live world's frame
   (x metres east, z metres south of LON0 -71.067973 / LAT0 41.928658), so positions line up with the main world.
   Water: King's Pond arm (Forge River Reservoir) at its true, narrow outline; Forge River runs free down the east side (no hill over it).
   Everything is procedural, merged by material, and lit without shadows to stay light on Quest 3S. */
import * as THREE from './three.module.min.js';
import { DATA } from './data.js?v=1';

const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent);
const QS = new URLSearchParams(location.search);
const V3 = THREE.Vector3, PI = Math.PI;
const loadEl = document.getElementById('load');

/* ---------------- renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: QS.has('shot') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUEST ? 1 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
try { renderer.xr.setFoveation(0.5); } catch (e) {}
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbcd6ec);
scene.fog = new THREE.Fog(0xcadcea, 1400, 4200);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 7000);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.set(0, 1.75, 0);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

scene.add(new THREE.HemisphereLight(0xe4f0ff, 0x5d6b45, 1.25));
const sun = new THREE.DirectionalLight(0xfff1d8, 2.2); sun.position.set(-0.45, 0.8, 0.4); scene.add(sun);

{ // sky dome
  const g = new THREE.SphereGeometry(5000, 24, 12);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x5b93cf) }, mid: { value: new THREE.Color(0xa9cbe8) }, bot: { value: new THREE.Color(0xdfe9ee) } },
    vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, mid, bot; varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : bot; c = mix(bot, c, smoothstep(-0.05, 0.12, h)); gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  scene.userData.sky = sky;
}

/* ---------------- helpers: random, geometry, polygons ---------------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function inPoly(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function dSeg(x, z, a, b) { const ex = b[0] - a[0], ez = b[1] - a[1], L = ex * ex + ez * ez || 1, t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / L, 0, 1); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); }
function dPoly(x, z, P, closed = true) { let d = 1e9; for (let i = closed ? 0 : 1; i < P.length; i++) d = Math.min(d, dSeg(x, z, P[i ? i - 1 : P.length - 1], P[i])); return d; }
const PIT = DATA.pit, RES = DATA.reservoir;
const AX = DATA.axis, AD = AX.d, AN = [-AD[1], AD[0]];            // axis toward the pond (NNE) and its right-hand normal (ESE)
const W = (u, v) => [AX.o[0] + u * AD[0] + v * AN[0], AX.o[1] + u * AD[1] + v * AN[1]];
const yawOf = (dx, dz) => Math.atan2(dx, dz);                      // rotation.y that turns local +Z toward (dx, dz)
const WATER_Y = -0.45;

/* terrain height: flat parkland, banks drop into the pond and river, low wooded hills far out */
function nz(x, z) { return Math.sin(x * 0.0061 + 1.3) * Math.cos(z * 0.0053 - 0.7) + 0.5 * Math.sin(x * 0.013 + z * 0.011) + 0.25 * Math.cos(x * 0.031 - z * 0.027); }
const CEN = [865, -300];
function waterDist(x, z) { // < 0 inside water
  let d = inPoly(x, z, RES) ? -dPoly(x, z, RES) : dPoly(x, z, RES);
  for (const r of DATA.rivers) { const dr = dPoly(x, z, r.p, false) - r.w / 2; d = Math.min(d, dr); }
  return d;
}
function hgt(x, z) {
  const wd = waterDist(x, z);
  let h = 0;
  const far = Math.hypot(x - CEN[0], z - CEN[1]);
  h += sm(950, 1700, far) * (14 + 10 * nz(x, z));
  if (wd < 22) h = Math.min(h, -2.6 + 2.6 * sm(-2, 22, wd));
  return h;
}

/* ---------------- canvas textures ---------------- */
const ANISO = QUEST ? 2 : 8;
function ctex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.repeat.set(rx, ry); return t;
}
function speck(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd() - 0.5; g.fillStyle = v > 0 ? `rgba(255,255,255,${v * a})` : `rgba(0,0,0,${-v * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
function blocks(base, line, rows, cols, n = 1800, a = 0.18) {
  return ctex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speck(g, w, h, n, a);
    g.strokeStyle = line; g.lineWidth = 2; const rh = h / rows;
    for (let r = 0; r < rows; r++) { g.beginPath(); g.moveTo(0, r * rh); g.lineTo(w, r * rh); g.stroke(); const off = (r % 2) * (w / cols / 2);
      for (let c = 0; c <= cols; c++) { const x = (c * w / cols + off) % w; g.beginPath(); g.moveTo(x, r * rh); g.lineTo(x, r * rh + rh); g.stroke(); } } });
}
const TX = {
  lime: blocks('#ece3cf', '#cbbd9f', 4, 2),
  marble: ctex(256, 256, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); speck(g, w, h, 900, 0.08); g.strokeStyle = 'rgba(150,150,160,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); let x = rnd() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (rnd() - 0.5) * 30; y += 20; g.lineTo(x, y); } g.stroke(); } }),
  sand: blocks('#dcb97f', '#b8955d', 5, 3, 2200, 0.22),
  grey: blocks('#c6c0b2', '#9d968a', 5, 3, 2400, 0.22),
  castle: blocks('#cbbf9f', '#a3977a', 6, 3, 2600, 0.25),
  stucco: ctex(128, 128, (g, w, h) => { g.fillStyle = '#ead7b2'; g.fillRect(0, 0, w, h); speck(g, w, h, 700, 0.12); }),
  tile: ctex(128, 128, (g, w, h) => { g.fillStyle = '#b65a33'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(${90 + rnd() * 40},30,10,.35)`; g.fillRect(c * 16, r * 16 + 12, 16, 4); g.fillStyle = 'rgba(255,190,150,.18)'; g.fillRect(c * 16 + 3, r * 16, 4, 12); } }),
  slate: ctex(128, 128, (g, w, h) => { g.fillStyle = '#5a6672'; g.fillRect(0, 0, w, h); speck(g, w, h, 500, 0.15); g.strokeStyle = 'rgba(20,25,30,.5)'; for (let r = 0; r < 8; r++) { g.beginPath(); g.moveTo(0, r * 16); g.lineTo(w, r * 16); g.stroke(); } }),
  grass: ctex(256, 256, (g, w, h) => { g.fillStyle = '#62913f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `hsla(${88 + rnd() * 20},${40 + rnd() * 20}%,${28 + rnd() * 18}%,.5)`; g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 3); } }),
  gravel: ctex(256, 256, (g, w, h) => { g.fillStyle = '#d4c6a6'; g.fillRect(0, 0, w, h); speck(g, w, h, 6000, 0.35); }),
  paving: blocks('#ddd3bd', '#b9ad93', 6, 6, 1500, 0.15),
  asphalt: ctex(128, 128, (g, w, h) => { g.fillStyle = '#4a4b4e'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, 0.25); }),
  fluteM: ctex(64, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fbfaf6'); gr.addColorStop(0.5, '#bdb8ad'); gr.addColorStop(0.85, '#f2efe8'); gr.addColorStop(1, '#fbfaf6'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 20, 1),
  fluteL: ctex(64, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#efe7d4'); gr.addColorStop(0.5, '#b9ad93'); gr.addColorStop(0.85, '#e6dcc6'); gr.addColorStop(1, '#efe7d4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 16, 1),
  papyrus: ctex(64, 256, (g, w, h) => { g.fillStyle = '#d9b67c'; g.fillRect(0, 0, w, h); speck(g, w, h, 300, 0.2); const cols = ['#2f5f8a', '#b0402d', '#d7a43a', '#3c7a52']; for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.fillRect(0, 8 + i * 9, w, 5); } for (let i = 0; i < 5; i++) { g.fillStyle = cols[(i + 1) % 4]; g.fillRect(0, h - 30 - i * 9, w, 4); } }, 6, 1),
  balus: ctex(64, 16, (g, w, h) => { g.fillStyle = '#5d5547'; g.fillRect(0, 0, w, h); g.fillStyle = '#ece3cf'; for (let i = 0; i < 4; i++) g.fillRect(i * 16 + 4, 0, 8, h); }),
  glass: ctex(64, 64, (g, w, h) => { g.fillStyle = '#26323e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(160,190,220,.25)'; g.fillRect(4, 4, 26, 26); g.fillRect(34, 34, 26, 26); g.strokeStyle = '#d8d0bf'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }),
  stained: ctex(64, 128, (g, w, h) => { const cs = ['#8a1f2b', '#1f4a8a', '#d8a32a', '#2f7a46', '#6a2f8a']; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = cs[Math.floor(rnd() * cs.length)]; g.fillRect(x, y, 8, 8); } g.strokeStyle = '#222'; g.lineWidth = 2; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }),
  rose: ctex(256, 256, (g, w, h) => { g.fillStyle = '#3a3530'; g.fillRect(0, 0, w, h); const cx = w / 2; const cs = ['#9a1f2b', '#234f9a', '#e0b030', '#2f8a4e', '#7a3a9a']; for (let r = 6; r > 0; r--) for (let k = 0; k < 16; k++) { g.fillStyle = cs[(k + r) % cs.length]; g.beginPath(); g.moveTo(cx, cx); g.arc(cx, cx, r * 20, k * PI / 8 + 0.04, (k + 1) * PI / 8 - 0.04); g.closePath(); g.fill(); } g.strokeStyle = '#c9bfa8'; g.lineWidth = 5; for (let r = 1; r <= 6; r++) { g.beginPath(); g.arc(cx, cx, r * 20, 0, 2 * PI); g.stroke(); } }),
  rings: ctex(256, 256, (g, w, h) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, 0.2); g.strokeStyle = '#ffd23a'; g.lineWidth = 8; for (const r of [30, 70, 110]) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 2 * PI); g.stroke(); } g.fillStyle = '#ffd23a'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FP', w / 2, h / 2); }),
  zebra: ctex(64, 64, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 4, h); }),
  giraffe: ctex(64, 64, (g, w, h) => { g.fillStyle = '#e8c27a'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a5a26'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 5 + rnd() * 4, 0, 2 * PI); g.fill(); } }),
};
TX.grass.repeat.set(1 / 9, 1 / 9); TX.gravel.repeat.set(1 / 5, 1 / 5);

/* materials: userData.s = metres per texture repeat for box-projected UVs (0 = keep native UVs) */
const MATS = {};
function mat(name, o) {
  const p = { color: o.color ?? 0xffffff };
  if (o.map) p.map = o.map;
  if (o.emissive) { p.emissive = new THREE.Color(o.emissive); p.emissiveIntensity = o.ei ?? 1; }
  if (o.side) p.side = o.side;
  if (o.transparent) { p.transparent = true; p.opacity = o.opacity ?? 0.6; p.depthWrite = false; }
  const m = o.phong ? new THREE.MeshPhongMaterial({ ...p, shininess: o.shininess ?? 60, specular: o.specular ?? 0x666666 }) : o.basic ? new THREE.MeshBasicMaterial(p) : new THREE.MeshLambertMaterial(p);
  if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = -o.po; m.polygonOffsetUnits = -o.po * 2; }
  m.userData.s = o.s ?? 0; m.name = name; return (MATS[name] = m);
}
const M = {
  lime: mat('lime', { map: TX.lime, s: 3.2 }), limeDk: mat('limeDk', { map: TX.lime, s: 2.4, color: 0xcfc6b2 }),
  marble: mat('marble', { map: TX.marble, s: 4 }), fluteM: mat('fluteM', { map: TX.fluteM }), fluteL: mat('fluteL', { map: TX.fluteL }),
  sand: mat('sand', { map: TX.sand, s: 3 }), sandDk: mat('sandDk', { map: TX.sand, s: 3, color: 0xd0b48a }), papyrus: mat('papyrus', { map: TX.papyrus }),
  grey: mat('grey', { map: TX.grey, s: 3 }), castle: mat('castle', { map: TX.castle, s: 3.4 }), stucco: mat('stucco', { map: TX.stucco, s: 3 }),
  tile: mat('tile', { map: TX.tile, s: 2.2 }), slate: mat('slate', { map: TX.slate, s: 2.4 }), lead: mat('lead', { color: 0x7d8f9a, phong: true, shininess: 30, specular: 0x333333 }),
  gold: mat('gold', { color: 0xd8b04a, phong: true, shininess: 90, specular: 0xffeeaa }), bronze: mat('bronze', { color: 0x8d6b3d, phong: true, shininess: 50 }),
  glass: mat('glass', { map: TX.glass, s: 2.2, emissive: 0x0b1420 }), stained: mat('stained', { map: TX.stained, s: 2.5, emissive: 0x221a10, ei: 0.6 }),
  rose: mat('rose', { map: TX.rose, emissive: 0x332010, ei: 0.6 }), dark: mat('dark', { color: 0x2a2620 }), balus: mat('balus', { map: TX.balus, s: 2 }),
  water: mat('water', { po: 1, color: 0x3f7396, phong: true, shininess: 120, specular: 0xbcd4e8, emissive: 0x0c2233 }), pool: mat('pool', { color: 0x4f96b8, phong: true, shininess: 120, specular: 0xffffff, emissive: 0x0d2a3a }),
  grass: mat('grass', { map: TX.grass, po: 2, color: 0xdde6d2 }), gravel: mat('gravel', { map: TX.gravel, po: 1 }), paving: mat('paving', { map: TX.paving, s: 6, po: 3 }), asphalt: mat('asphalt', { map: TX.asphalt, s: 6, po: 2 }),
  hedge: mat('hedge', { color: 0x3f6b2e }), wood: mat('wood', { color: 0x7a5534 }), white: mat('white', { color: 0xf3f1ea }), blue: mat('blue', { color: 0x1d438a }),
  metal: mat('metal', { color: 0xc9cfd6, phong: true, shininess: 110, specular: 0xffffff }), concrete: mat('concrete', { color: 0xa9a9a4, s: 4 }), pad: mat('pad', { map: TX.rings }),
  red: mat('red', { color: 0xa8322c }), green: mat('green', { color: 0x2f6b3a }), black: mat('black', { color: 0x1c1c1c }),
  zebra: mat('zebra', { map: TX.zebra, s: 1.2 }), giraffe: mat('giraffe', { map: TX.giraffe, s: 1.4 }), elephant: mat('elephant', { color: 0x8d8b88 }), lion: mat('lion', { color: 0xc99a52 }), mane: mat('mane', { color: 0x7a4a1e }), pink: mat('pink', { color: 0xf08aa0 }),
  fence: mat('fence', { color: 0x6b5a45 }), iron: mat('iron', { color: 0x2b2f33 }),
  flame: mat('flame', { color: 0xffb040, basic: true }), flameCore: mat('flameCore', { color: 0xfff1b0, basic: true }),
};

/* ---------------- merge bins ---------------- */
const BIN = new Map(); let GROUP = 'site';
const stack = [new THREE.Matrix4()];
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function push(x, y, z, ry = 0) { stack.push(stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z))); }
function pop() { stack.pop(); }
function put(geo, m, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  const mm = new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));
  g.applyMatrix4(stack[stack.length - 1].clone().multiply(mm));
  if (!g.attributes.normal) g.computeVertexNormals();
  const k = m.name + '|' + GROUP; let b = BIN.get(k); if (!b) BIN.set(k, b = { m, gs: [] }); b.gs.push(g);
}
const GC = new Map();
const cache = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
function outward(g, c) { // make every triangle face away from point c (for hand-built geometry)
  const p = g.attributes.position, a = new V3(), b = new V3(), d = new V3(), n = new V3(), m = new V3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(m.subVectors(d, a)); m.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(c);
    if (n.dot(m) < 0) { p.setXYZ(i + 1, d.x, d.y, d.z); p.setXYZ(i + 2, b.x, b.y, b.z); } }
  g.computeVertexNormals(); return g;
}
const boxG = () => cache('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
function box(w, h, d, x, y, z, m, ry = 0) { put(boxG(), m, x, y, z, ry, 0, 0, w, h, d); }
function cyl(rt, rb, h, seg, x, y, z, m, open = false) { put(cache(`c${rt},${rb},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, 1, seg, 1, open).translate(0, 0.5, 0)), m, x, y, z, 0, 0, 0, 1, h, 1); }
function cone(r, h, seg, x, y, z, m, ry = 0) { put(cache(`k${seg}`, () => new THREE.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), m, x, y, z, ry, 0, 0, r, h, r); }
function sphere(r, x, y, z, m, sx = 1, sy = 1, sz = 1, seg = 10) { put(cache(`s${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(4, seg >> 1))), m, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
function dome(r, x, y, z, m, sy = 1, seg = 20) { put(cache(`d${seg}`, () => new THREE.SphereGeometry(1, seg, seg >> 1, 0, 2 * PI, 0, PI / 2)), m, x, y, z, 0, 0, 0, r, r * sy, r); }
function gableG() { return cache('gable', () => { // 1 wide (x), 1 deep (z), 1 high, ridge along z
  const A = [-.5, 0, -.5], B = [.5, 0, -.5], C = [.5, 0, .5], D = [-.5, 0, .5], E = [0, 1, -.5], F = [0, 1, .5];
  const tri = [A, D, F, A, F, E, B, E, F, B, F, C, A, E, B, D, C, F, A, B, C, A, C, D];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); return outward(g, new V3(0, 0.3, 0)); }); }
function gable(w, h, d, x, y, z, m, ry = 0) { put(gableG(), m, x, y, z, ry, 0, 0, w, h, d); }
function frustum(w, d, h, t, x, y, z, m, ry = 0) { // battered tower (Egyptian pylon / obelisk)
  const g = cache(`fr${t}`, () => { const b = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed(); const p = b.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setX(i, p.getX(i) * t); p.setZ(i, p.getZ(i) * t); } b.computeVertexNormals(); return b; });
  put(g, m, x, y, z, ry, 0, 0, w, h, d);
}
function finalize() {
  let tris = 0;
  for (const [k, { m, gs }] of BIN) {
    let n = 0; for (const g of gs) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; const s = m.userData.s;
    for (const g of gs) {
      const pa = g.attributes.position.array, na = g.attributes.normal.array, ua = g.attributes.uv && g.attributes.uv.array, c = g.attributes.position.count;
      P.set(pa, o * 3); N.set(na, o * 3);
      if (s) for (let t = 0; t < c; t += 3) { // box projection per triangle
        let ax = 0, ay = 0, az = 0; for (let q = 0; q < 3; q++) { ax += Math.abs(na[(t + q) * 3]); ay += Math.abs(na[(t + q) * 3 + 1]); az += Math.abs(na[(t + q) * 3 + 2]); }
        for (let q = 0; q < 3; q++) { const i = t + q, X = pa[i * 3], Y = pa[i * 3 + 1], Z = pa[i * 3 + 2]; let u, v; if (ay >= ax && ay >= az) { u = X; v = Z; } else if (ax >= az) { u = Z; v = Y; } else { u = X; v = Y; } U[(o + i) * 2] = u / s; U[(o + i) * 2 + 1] = v / s; }
      } else if (ua) U.set(ua, o * 2);
      o += c; g.dispose();
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, m); mesh.matrixAutoUpdate = false; mesh.name = k; scene.add(mesh); tris += n / 3;
  }
  BIN.clear(); return { tris };
}

/* ---------------- labels (constant on-screen size) ---------------- */
const LABELS = [];
function label(text, x, y, z, o = {}) {
  const fs = 64, pad = 22, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `600 ${fs}px system-ui,Segoe UI,sans-serif`;
  const lines = String(text).split('\n'), tw = Math.max(...lines.map(l => g.measureText(l).width));
  c.width = Math.ceil(tw + pad * 2); c.height = Math.ceil(lines.length * fs * 1.2 + pad * 1.4);
  g.font = `600 ${fs}px system-ui,Segoe UI,sans-serif`; g.fillStyle = o.bg || 'rgba(16,30,44,.78)';
  g.beginPath(); if (g.roundRect) g.roundRect(0, 0, c.width, c.height, 26); else g.rect(0, 0, c.width, c.height); g.fill();
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.stroke(); }
  g.fillStyle = o.color || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, c.width / 2, pad * 0.7 + fs * 0.6 + i * fs * 1.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: o.depthTest ?? true, fog: false, transparent: true }));
  sp.position.set(x, y, z); sp.renderOrder = 5; sp.userData = { a: c.width / c.height, k: o.k ?? 0.035, min: o.min ?? 1.4, max: o.max ?? 90, kind: o.kind || 'geo' };
  scene.add(sp); LABELS.push(sp); return sp;
}
function sign(text, w, h, x, y, z, ry = 0, o = {}) { // flat painted sign on a building, local to the current frame
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = o.bg || '#1f3a5c'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = o.edge || '#d8b04a'; g.lineWidth = 14; g.strokeRect(7, 7, c.width - 14, c.height - 14);
  g.fillStyle = o.color || '#f5e7b8'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = c.height * 0.55; g.font = `700 ${fs}px Georgia,serif`;
  while (g.measureText(text).width > c.width * 0.9) { fs *= 0.92; g.font = `700 ${fs}px Georgia,serif`; } g.fillText(text, c.width / 2, c.height / 2 + fs * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  mesh.applyMatrix4(stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z))); scene.add(mesh); return mesh;
}

/* ---------------- ground, water, roads ---------------- */
const SPOTS = {}; const LM = {}; let TRIS = 0;
function ribbon(pts, w, y, m, follow) { // flat strip along a polyline
  const pos = [];
  const off = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; return [-dz / L * w / 2, dx / L * w / 2]; });
  const Y = (x, z) => follow ? Math.max(hgt(x, z), WATER_Y + 0.15) + y : y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], oa = off[i - 1], ob = off[i];
    const A1 = [a[0] + oa[0], a[1] + oa[1]], A2 = [a[0] - oa[0], a[1] - oa[1]], B1 = [b[0] + ob[0], b[1] + ob[1]], B2 = [b[0] - ob[0], b[1] - ob[1]];
    for (const p of [A1, A2, B2, A1, B2, B1]) pos.push(p[0], Y(p[0], p[1]), p[1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = g.attributes.position; // every strip triangle faces up
  for (let i = 0; i < p.count; i += 3) { const ax = p.getX(i), az = p.getZ(i), bx = p.getX(i + 1), bz = p.getZ(i + 1), cx = p.getX(i + 2), cz = p.getZ(i + 2); const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); if (ny < 0) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, cx, p.getY(i + 2), cz); p.setXYZ(i + 2, t[0], t[1], t[2]); } }
  g.computeVertexNormals();
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 6, pos[i + 2] / 6); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  put(g, m);
}
function polyShape(P) { return new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))); }
function flatPoly(P, y, m) { const g = new THREE.ShapeGeometry(polyShape(P)); g.rotateX(-PI / 2); g.translate(0, y, 0); put(g, m); }
function norm2(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
function offsetPoly(P, d) { // d > 0 grows the outline, d < 0 shrinks it
  let area = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const out = P.map((p, i) => { const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length]; const e1 = norm2([p[0] - a[0], p[1] - a[1]]), e2 = norm2([b[0] - p[0], b[1] - p[1]]);
    const n1 = [e1[1], -e1[0]], n2 = [e2[1], -e2[0]]; let nx = n1[0] + n2[0], nz = n1[1] + n2[1]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const k = 1 / Math.max(0.5, nx * n1[0] + nz * n1[1]);
    return [p[0] + nx * d * k, p[1] + nz * d * k]; });
  // pick the sign that actually grows when d > 0
  const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
  const grew = Math.hypot(out[0][0] - c[0], out[0][1] - c[1]) > Math.hypot(P[0][0] - c[0], P[0][1] - c[1]);
  return (grew === d > 0) ? out : P.map((p, i) => [2 * p[0] - out[i][0], 2 * p[1] - out[i][1]]);
}

function buildGround() {
  GROUP = 'ground';
  const S = 3000, SEG = QUEST ? 100 : 120, g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-PI / 2); g.translate(CEN[0], 0, CEN[1]);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), mud = new THREE.Color(0x6d6a4e);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, hgt(x, z));
    const n = 0.6 * nz(x * 1.7 + 311, z * 1.9 - 97) + 0.4 * (rnd() - 0.5), wd = waterDist(x, z);
    c.setHSL(0.25 + 0.02 * n, 0.34, 0.24 + 0.035 * n);
    if (wd < 14) c.lerp(mud, sm(14, 0, wd));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.name = 'ground'; scene.add(ground); TRIS += SEG * SEG * 2;
  scene.userData.ground = ground;
  // water: King's Pond arm at its true outline + Forge River + Pine Swamp Brook
  flatPoly(RES, WATER_Y, M.water);
  for (const r of DATA.rivers) ribbon(r.p, r.w, WATER_Y + 0.01, M.water, false);
  for (const r of DATA.roads) ribbon(r.p, r.n === 'N Main St' ? 10 : 8, 0.07, M.asphalt, true);
  // the pit: worked-gravel rim, then parkland lawn inside it
  flatPoly(PIT, 0.04, M.gravel);
  flatPoly(offsetPoly(PIT, -9), 0.08, M.grass);
}

/* ---------------- columns ---------------- */
function corinthian(x, y, z, h, r, shaft, cap) {
  cyl(r * 1.35, r * 1.45, r * 0.5, 12, x, y, z, cap);
  cyl(r * 0.86, r, h * 0.84, 16, x, y + r * 0.5, z, shaft);
  const y2 = y + r * 0.5 + h * 0.84;
  cyl(r * 1.5, r * 0.88, h * 0.1, 12, x, y2, z, cap);
  box(r * 3.2, h * 0.04, r * 3.2, x, y2 + h * 0.1, z, cap);
}
function ionic(x, y, z, h, r, shaft, cap) {
  cyl(r * 1.3, r * 1.4, r * 0.45, 10, x, y, z, cap);
  cyl(r * 0.88, r, h * 0.88, 12, x, y + r * 0.45, z, shaft);
  const y2 = y + r * 0.45 + h * 0.88; box(r * 2.9, h * 0.06, r * 1.4, x, y2, z, cap);
  put(cache('vol', () => new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(PI / 2)), cap, x, y2 + h * 0.02, z, 0, 0, 0, r * 2.9, r * 0.5, r * 0.5);
}
function tuscan(x, y, z, h, r, m) { cyl(r * 1.25, r * 1.3, r * 0.4, 8, x, y, z, m); cyl(r * 0.9, r, h - r * 0.8, 10, x, y + r * 0.4, z, m); box(r * 2.6, r * 0.4, r * 2.6, x, y + h - r * 0.4, z, m); }

/* ---------------- landmarks (local frame: front faces +Z) ---------------- */
const FLOORS = []; // walkable platforms: {m: world->local matrix, hx, hz, y} or circles
function floorRect(lx, lz, w, d, y) { const m = stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeTranslation(lx, 0, lz)); FLOORS.push({ inv: m.clone().invert(), hx: w / 2, hz: d / 2, y, r: 0 }); }
function floorDisc(lx, lz, r, y) { const m = stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeTranslation(lx, 0, lz)); FLOORS.push({ inv: m.clone().invert(), r, y }); }
const _fv = new V3();
function floorAt(x, z) { let y = -1e9; for (const f of FLOORS) { _fv.set(x, 0, z).applyMatrix4(f.inv); if (f.r ? Math.hypot(_fv.x, _fv.z) <= f.r : Math.abs(_fv.x) <= f.hx && Math.abs(_fv.z) <= f.hz) y = Math.max(y, f.y); } return y; }

function placeLM(key, name, u, v, face, build, view) {
  const [x, z] = W(u, v);
  const f = face === 'n' ? AD : face === 'e' ? AN : face === 'w' ? [-AN[0], -AN[1]] : [-AD[0], -AD[1]];
  const ry = yawOf(f[0], f[1]); GROUP = key; push(x, 0, z, ry);
  const info = build() || {}; pop();
  const L2W = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const bb = info.bb || [-20, 20, -20, 20];
  const corners = [[bb[0], bb[2]], [bb[1], bb[2]], [bb[1], bb[3]], [bb[0], bb[3]]].map(([a, b]) => L2W(a, b));
  const inside = corners.every(c => inPoly(c[0], c[1], PIT)), margin = Math.min(...corners.map(c => (inPoly(c[0], c[1], PIT) ? 1 : -1) * dPoly(c[0], c[1], PIT)));
  LM[key] = { key, name, x, z, ry, inside, margin: Math.round(margin), corners };
  label(name, x, (info.top || 30) + 14, z, { kind: 'lm', border: '#ffd84a', k: 0.032, min: 2.5, max: 70 });
  const [sx, sz] = view.at ? L2W(view.at[0], view.at[1]) : L2W(view.side || 0, view.d);
  const [tx, tz] = view.look ? L2W(view.look[0], view.look[1]) : [x, z];
  SPOTS[key] = { name, x: sx, y: 0, z: sz, yaw: Math.atan2(-(tx - sx), -(tz - sz)), pitch: view.pitch ?? 0.1 };
}

function buildPalace() {
  const Y = 2.2; // raised terrace
  box(190, Y, 96, 0, 0, 5, M.limeDk); floorRect(0, 5, 190, 96, Y);
  box(60, 0.3, 30, 0, 0, 68, M.paving);
  for (let i = 0; i < 6; i++) box(46 - i * 2, Y * (1 - i / 6), 2, 0, 0, 53 + i * 2, M.limeDk);
  const top = Y;
  // main corps (U plan): centre block + wings + forward end pavilions
  box(160, 22, 32, 0, top, -12, M.lime);
  box(26, 24, 52, -70, top, 8, M.lime); box(26, 24, 52, 70, top, 8, M.lime);
  box(160.6, 6, 32.6, 0, top, -12, M.limeDk); box(26.6, 6, 52.6, -70, top, 8, M.limeDk); box(26.6, 6, 52.6, 70, top, 8, M.limeDk); // rusticated base
  box(162, 1.2, 34, 0, top + 22, -12, M.limeDk); box(28, 1.2, 54, -70, top + 24, 8, M.limeDk); box(28, 1.2, 54, 70, top + 24, 8, M.limeDk); // cornices
  box(114, 1.3, 0.6, 0, top + 23.2, 4.4, M.balus); box(160, 1.3, 0.6, 0, top + 23.2, -28.4, M.balus);
  box(114, 0.35, 1, 0, top + 24.5, 4.4, M.lime); box(160, 0.35, 1, 0, top + 24.5, -28.4, M.lime);
  for (const sx of [-1, 1]) gable(26, 6, 50, sx * 70, top + 25.2, 8, M.slate);
  // windows (court facade, garden facade, wing faces)
  for (const row of [2.4, 9.6, 16.4]) {
    for (let x = -54; x <= 54; x += 6) { if (Math.abs(x) > 22) box(2.2, 3.4, 0.4, x, top + row, 4.1, M.glass); box(2.2, 3.4, 0.4, x, top + row, -28.2, M.glass); }
    for (const sx of [-1, 1]) { for (let z = -2; z <= 30; z += 6) { box(0.4, 3.4, 2.2, sx * 56.9, top + row, z, M.glass); box(0.4, 3.4, 2.2, sx * 83.1, top + row, z, M.glass); }
      for (let x = -6; x <= 6; x += 6) box(2.2, 3.4, 0.4, sx * 70 + x, top + row, 34.1, M.glass); }
  }
  for (let x = -57; x <= 57; x += 6) if (Math.abs(x - 3) > 22) box(1.1, 16, 0.6, x - 3, top + 6, 4.3, M.limeDk); // pilasters
  // central portico: 8 Corinthian columns and a pediment
  box(44, 1.2, 14, 0, top, 11, M.limeDk);
  for (let i = 0; i < 8; i++) corinthian(-17.5 + i * 5, top + 1.2, 16, 15.5, 0.85, M.fluteL, M.lime);
  box(44, 2.4, 14, 0, top + 16.7, 11, M.lime); box(45, 0.8, 15, 0, top + 19.1, 11, M.limeDk);
  gable(45, 7, 15, 0, top + 19.9, 11, M.lime, PI / 2 * 0); // ridge runs front-back like a temple front
  box(6, 9, 0.5, 0, top + 1.2, 4.2, M.dark);
  // roof, attic and the DOME: attic sits on the roof slab, drum on the attic, dome on the drum (no gaps)
  const R0 = top + 23.2;
  box(156, 0.6, 30, 0, R0 - 0.6, -12, M.slate);
  box(30, 5, 30, 0, R0, -12, M.lime); box(31.5, 1, 31.5, 0, R0 + 5, -12, M.limeDk);
  const D0 = R0 + 6; cyl(12.5, 12.5, 9, 28, 0, D0, -12, M.lime);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; corinthian(Math.sin(a) * 13.4, D0, -12 + Math.cos(a) * 13.4, 8.2, 0.42, M.fluteL, M.lime); }
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * 2 * PI; box(1.6, 3.6, 0.4, Math.sin(a) * 12.6, D0 + 2.4, -12 + Math.cos(a) * 12.6, M.glass, a); }
  cyl(14.3, 14.3, 1.4, 28, 0, D0 + 8.6, -12, M.limeDk);
  const DM = D0 + 10; cyl(12.8, 12.8, 1.2, 28, 0, DM - 0.4, -12, M.lime);
  dome(12.6, 0, DM + 0.8, -12, M.lead, 1.12, 28);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; put(cache('rib', () => new THREE.TorusGeometry(1, 0.012, 3, 14, PI / 2)), M.gold, 0, DM + 0.8, -12, a + PI / 2, 0, 0, 12.7, 14.15, 12.7); }
  const LT = DM + 0.8 + 12.6 * 1.12 - 0.3; cyl(2.3, 2.6, 4.2, 12, 0, LT, -12, M.lime); dome(2.6, 0, LT + 4.2, -12, M.lead, 1); cyl(0.2, 0.35, 3, 6, 0, LT + 6.6, -12, M.gold); sphere(0.6, 0, LT + 9.8, -12, M.gold, 1, 1, 1, 8);
  // forecourt fountain and parterres
  cyl(9, 9, 0.8, 24, 0, 0, 82, M.lime); cyl(8.2, 8.2, 0.7, 24, 0, 0.2, 82, M.pool); cyl(1.2, 1.6, 3.5, 10, 0, 0.8, 82, M.lime); sphere(1.4, 0, 5, 82, M.lime, 1, 0.6, 1);
  for (const sx of [-1, 1]) for (const z of [66, 96]) box(22, 0.9, 10, sx * 30, 0, z, M.hedge);
  return { bb: [-95, 95, -43, 102], top: LT + 10 };
}

function buildVesta() {
  const R = 7.6;
  cyl(R + 0.4, R + 0.6, 3.2, 40, 0, 0, 0, M.marble); floorDisc(0, 0, R + 0.3, 3.2);
  for (let i = 0; i < 6; i++) box(6.5, 3.2 - i * 0.53, 1.0, 0, 0, R + 0.4 + i * 0.9, M.marble);
  for (let k = 0; k < 20; k++) { const a = k / 20 * 2 * PI; corinthian(Math.sin(a) * (R - 0.8), 3.2, Math.cos(a) * (R - 0.8), 10.4, 0.42, M.fluteM, M.marble); }
  cyl(5.0, 5.0, 10.4, 32, 0, 3.2, 0, M.marble);
  box(2.4, 5.4, 0.6, 0, 3.2, 4.8, M.bronze);
  const E = 3.2 + 10.4 + 0.2; cyl(R + 0.1, R + 0.1, 1.5, 40, 0, E - 0.2, 0, M.marble, true); cyl(R + 0.4, R + 0.1, 0.5, 40, 0, E + 1.3, 0, M.marble, true);
  cyl(5.2, 5.2, 1.6, 32, 0, E - 0.2, 0, M.marble);
  put(cache('vroof', () => new THREE.CylinderGeometry(1.0, R + 0.6, 1, 40, 1, true).translate(0, 0.5, 0)), M.bronze, 0, E + 1.8, 0, 0, 0, 0, 1, 4.6, 1);
  cyl(1.0, 1.05, 0.5, 20, 0, E + 6.3, 0, M.gold, true);
  // eternal flame in a bronze brazier at the foot of the steps
  cyl(0.9, 0.5, 1.0, 10, 0, 0, R + 7.4, M.bronze); cyl(1.6, 1.6, 0.2, 16, 0, 0, R + 7.4, M.marble);
  return { bb: [-9, 9, -9, 17], top: E + 7, flames: [[0, 1.0, R + 7.4]] };
}

function buildatrium() { // Atrium Vestae: rectangular peristyle court, pools, cloister rooms
  const L = 92, D = 44, wd = 8;
  box(L + 4, 0.5, D + 4, 0, 0, 0, M.marble); floorRect(0, 0, L + 4, D + 4, 0.5);
  for (const sz of [-1, 1]) { box(L, 10, wd, 0, 0.5, sz * (D / 2 - wd / 2), M.stucco); gable(wd + 1, 3, L + 1, 0, 10.5, sz * (D / 2 - wd / 2), M.tile, PI / 2); }
  for (const sx of [-1, 1]) { box(wd, 10, D - 2 * wd, sx * (L / 2 - wd / 2), 0.5, 0, M.stucco); gable(wd + 1, 3, D - 2 * wd, sx * (L / 2 - wd / 2), 10.5, 0, M.tile); }
  for (let x = -40; x <= 40; x += 5) for (const sz of [-1, 1]) if (Math.abs(x) > 6 || sz < 0) box(1.2, 2, 0.3, x, 6, sz * (D / 2 + 0.05), M.dark);
  // entrance portico on the temple side (+Z)
  box(10, 6.5, 0.6, 0, 0.5, D / 2 + 0.05, M.dark);
  for (const sx of [-1, 1]) for (const k of [0, 1]) ionic(sx * (2.5 + k * 3.5), 0.5, D / 2 + 3.4, 7, 0.42, M.marble, M.marble);
  box(15, 1.2, 4.8, 0, 7.9, D / 2 + 2.4, M.marble); gable(15.4, 2.4, 5.0, 0, 9.1, D / 2 + 2.4, M.marble);
  // peristyle colonnade + lean-to roofs inside the court
  const cx = L / 2 - wd - 2.2, cz = D / 2 - wd - 2.2;
  for (let i = 0; i <= 18; i++) { const x = -cx + i * (2 * cx) / 18; tuscan(x, 0.5, cz, 6, 0.38, M.marble); tuscan(x, 0.5, -cz, 6, 0.38, M.marble); }
  for (let j = 1; j < 5; j++) { const z = -cz + j * (2 * cz) / 5; tuscan(cx, 0.5, z, 6, 0.38, M.marble); tuscan(-cx, 0.5, z, 6, 0.38, M.marble); }
  for (const sz of [-1, 1]) box(2 * cx + 3, 0.5, 3.4, 0, 6.5, sz * (cz + 1.0), M.tile);
  for (const sx of [-1, 1]) box(3.4, 0.5, 2 * cz + 3, sx * (cx + 1.0), 6.5, 0, M.tile);
  // three reflecting pools with statues of the atrium along them
  for (const x of [-22, 0, 22]) { box(16, 0.5, 8, x, 0.5, 0, M.marble); box(15, 0.45, 7, x, 0.6, 0, M.pool); }
  for (let x = -30; x <= 30; x += 10) for (const sz of [-1, 1]) { box(1.4, 1.6, 1.4, x, 0.5, sz * 7.2, M.marble); cyl(0.32, 0.42, 1.8, 8, x, 2.1, sz * 7.2, M.white); sphere(0.24, x, 4.1, sz * 7.2, M.white); }
  return { bb: [-L / 2 - 2, L / 2 + 2, -D / 2 - 2, D / 2 + 6], top: 14 };
}

function buildCathedral() { // twin-spire Gothic cathedral, west front (+Z)
  const F = 30;
  box(14, 30, 80, 0, 0, F - 40, M.grey); gable(15, 11, 80, 0, 30, F - 40, M.slate);
  for (const sx of [-1, 1]) { box(8, 15, 76, sx * 11, 0, F - 42, M.grey); put(boxG(), M.slate, sx * 11.2, 15, F - 42, 0, 0, sx * -0.42, 9.4, 0.6, 76);
    for (let z = F - 74; z <= F - 10; z += 8) { if (Math.abs(z - (F - 52)) < 9) continue; box(2, 18, 3, sx * 16, 0, z, M.grey); put(boxG(), M.grey, sx * 16, 17.5, z, 0, 0, sx * 0.85, 1.2, 10, 1.4); cone(0.9, 4, 4, sx * 16, 18, z, M.grey, PI / 4);
      box(0.4, 9, 2.2, sx * 15.05, 3, z + 4, M.stained); box(0.4, 9, 2.6, sx * 7.05, 18.5, z + 4, M.stained); } }
  box(58, 30, 14, 0, 0, F - 52, M.grey); gable(14.5, 10, 58, 0, 30, F - 52, M.slate, PI / 2);
  for (const sx of [-1, 1]) put(cache('roseX', () => new THREE.CircleGeometry(1, 32).rotateY(PI / 2)), M.rose, sx * 29.06, 18, F - 52, sx > 0 ? 0 : PI, 0, 0, 1, 4, 4);
  cyl(6.5, 6.5, 8, 8, 0, 30, F - 52, M.grey); cone(6.8, 24, 8, 0, 38, F - 52, M.slate);
  put(cache('apse', () => new THREE.CylinderGeometry(7, 7, 1, 16, 1, false, PI / 2, PI).translate(0, 0.5, 0)), M.grey, 0, 0, F - 80, 0, 0, 0, 1, 30, 1);
  put(cache('apseR', () => new THREE.ConeGeometry(7.4, 1, 16, 1, false, PI / 2, PI).translate(0, 0.5, 0)), M.slate, 0, 30, F - 80, 0, 0, 0, 1, 9, 1);
  for (const sx of [-1, 1]) { const tx = sx * 11;
    box(12, 58, 12, tx, 0, F - 4, M.grey); box(13, 1.2, 13, tx, 58, F - 4, M.grey);
    for (const y of [36, 46]) for (const s of [-1, 1]) { box(2.2, 7, 0.5, tx + s * 2.4, y, F + 2.05, M.dark); box(0.5, 7, 2.2, tx + sx * 6.05, y, F - 4 + s * 2.4, M.dark); }
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) cone(0.9, 7, 4, tx + cx * 5.6, 59.2, F - 4 + cz * 5.6, M.grey, PI / 4);
    cone(5.6, 32, 8, tx, 59.2, F - 4, M.grey, PI / 8); cyl(0.12, 0.12, 3, 4, tx, 91, F - 4, M.gold); box(1.4, 0.15, 0.15, tx, 92.6, F - 4, M.gold);
    box(4, 9, 0.5, tx, 0, F + 2.05, M.dark); gable(4, 2.6, 0.6, tx, 9, F + 2.05, M.dark); }
  box(10, 34, 2, 0, 0, F + 1, M.grey); gable(10, 6, 2, 0, 34, F + 1, M.grey);
  put(cache('roseC', () => new THREE.CircleGeometry(1, 32)), M.rose, 0, 24, F + 2.06, 0, 0, 0, 4.2, 4.2, 1);
  box(5.2, 11, 0.6, 0, 0, F + 2.05, M.dark); gable(5.2, 3.4, 0.7, 0, 11, F + 2.05, M.dark);
  box(44, 0.3, 16, 0, 0, F + 10, M.paving);
  return { bb: [-30, 30, -88, 40], top: 92 };
}

function crenel(len, x, y, z, ry, m, step = 2.6, mw = 1.4, mh = 1.4, th = 1.2) { push(x, y, z, ry); for (let s = -len / 2 + mw / 2; s <= len / 2 - mw / 2 + 0.01; s += step) box(mw, mh, th, s, 0, 0, m); pop(); }
function wallRun(len, h, x, z, ry, m, th = 3) { push(x, 0, z, ry); box(len, h, th, 0, 0, 0, m); box(len, 0.4, th + 0.6, 0, h, 0, m); crenel(len, 0, h + 0.4, th / 2 - 0.4, 0, m); pop(); }
function buildWindsor() { // Round Tower on its motte, Upper Ward and Lower Ward with St George's Chapel; front (+Z) faces the promenade
  const C = M.castle;
  cyl(17, 27, 11, 28, 0, 0, 0, M.grass);
  cyl(14.5, 14.5, 22, 28, 0, 11, 0, C); cyl(15.2, 15.2, 1.2, 28, 0, 33, 0, C);
  for (let k = 0; k < 22; k++) { const a = k / 22 * 2 * PI; box(1.8, 1.8, 1.2, Math.sin(a) * 14.6, 34.2, Math.cos(a) * 14.6, C, a); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; box(1.0, 2.4, 0.4, Math.sin(a) * 14.55, 25, Math.cos(a) * 14.55, M.dark, a); }
  cyl(4, 4, 4, 12, 7, 34.2, 0, C); cyl(0.12, 0.12, 12, 4, 0, 34.2, 0, M.iron);
  const UX = -60, UW = 56, UD = 54;
  wallRun(UW, 13, UX, UD / 2, 0, C); wallRun(UW, 13, UX, -UD / 2, 0, C); wallRun(UD, 13, UX - UW / 2, 0, PI / 2, C);
  for (const cz of [-1, 1]) for (const cx of [-1, 1]) { const tx = UX + cx * UW / 2, tz = cz * UD / 2; box(10, 19, 10, tx, 0, tz, C); crenel(10, tx, 19, tz + 4.4, 0, C, 2.2); crenel(10, tx, 19, tz - 4.4, 0, C, 2.2); crenel(10, tx + 4.4, 19, tz, PI / 2, C, 2.2); crenel(10, tx - 4.4, 19, tz, PI / 2, C, 2.2); }
  box(36, 15, 10, UX - 6, 0, -UD / 2 + 9, C); crenel(36, UX - 6, 15, -UD / 2 + 13.4, 0, C);
  for (let x = UX - 22; x <= UX + 10; x += 4) box(1.4, 3, 0.4, x, 7, -UD / 2 + 14.05, M.glass);
  box(UW - 4, 0.15, UD - 4, UX, 0.05, 0, M.grass);
  const LX = 58, LW = 56, LD = 50;
  wallRun(LW, 11, LX, LD / 2, 0, C); wallRun(LW, 11, LX, -LD / 2, 0, C); wallRun(LD, 11, LX + LW / 2, 0, PI / 2, C);
  for (const cz of [-1, 1]) { const tx = LX + LW / 2, tz = cz * LD / 2; cyl(5.5, 5.5, 16, 14, tx, 0, tz, C); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; box(1.4, 1.4, 1, tx + Math.sin(a) * 5.2, 16, tz + Math.cos(a) * 5.2, C, a); } }
  for (const s of [-1, 1]) { cyl(4, 4, 17, 14, LX + s * 6, 0, LD / 2 + 1.5, C); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI; box(1.2, 1.4, 1, LX + s * 6 + Math.sin(a) * 3.8, 17, LD / 2 + 1.5 + Math.cos(a) * 3.8, C, a); } }
  box(8, 8, 3.8, LX, 0, LD / 2 + 1.5, M.dark);
  box(14, 17, 34, LX - 4, 0, -4, M.grey); gable(14.6, 6, 34, LX - 4, 17, -4, M.slate);
  for (let z = -18; z <= 10; z += 5) for (const s of [-1, 1]) { box(0.4, 9, 2.6, LX - 4 + s * 7.05, 4, z, M.stained); cone(0.7, 4, 4, LX - 4 + s * 7.4, 17, z, M.grey, PI / 4); }
  box(LW - 4, 0.15, LD - 4, LX, 0.05, 0, M.grass);
  wallRun(18, 10, -24, 18, 0, C); wallRun(18, 10, -24, -18, 0, C); wallRun(18, 9, 22, 16, 0, C); wallRun(18, 9, 22, -16, 0, C);
  return { bb: [-94, 92, -33, 34], top: 46, flag: [0, 46.2, 0] };
}

function buildBank() { // Egyptian temple bank: pylon gateway, obelisks, sphinx avenue, hypostyle hall
  const S = M.sand;
  for (const s of [-1, 1]) { frustum(26, 10, 28, 0.78, s * 17, 0, 0, S); box(21, 1.6, 8.2, s * 17, 28, 0, M.sandDk); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(0.7, 12, 0.3, s * 17 - 8 + k * 4, 5, 4.75 - 0.0, M.papyrus);
  box(9, 20, 9, 0, 0, 0, M.sandDk); box(6, 14, 0.4, 0, 0, 4.55, M.dark); box(11, 2, 10, 0, 20, 0, S);
  put(cache('disc', () => new THREE.CylinderGeometry(1, 1, 1, 24).rotateX(PI / 2)), M.gold, 0, 17, 4.75, 0, 0, 0, 1.4, 1.4, 0.4);
  for (const s of [-1, 1]) put(boxG(), M.gold, s * 3.6, 16.6, 4.75, 0, 0, s * 0.12, 5, 0.9, 0.3);
  sign('BANK OF THE WORLD', 18, 2.2, 0, 23.6, 5.4, 0, { bg: '#2c3e66', edge: '#d8b04a', color: '#f2d27a' });
  for (const s of [-1, 1]) { box(4, 1.5, 4, s * 9, 0, 14, M.sandDk); frustum(2.4, 2.4, 22, 0.66, s * 9, 1.5, 14, M.sandDk); cone(1.13, 2.2, 4, s * 9, 23.5, 14, M.gold, PI / 4); }
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const z = 22 + k * 9; box(2.2, 1.2, 5, s * 7, 0, z, M.sandDk); box(1.8, 1.8, 3.4, s * 7, 1.2, z - 0.6, S); box(1.6, 2.2, 1.6, s * 7, 1.6, z + 1.9, S); box(1.2, 1.2, 0.8, s * 7, 3.4, z + 2.4, M.sandDk); }
  box(14, 0.25, 44, 0, 0, 34, M.paving);
  const H0 = -8, HD = 46;
  for (const s of [-1, 1]) frustum(4, HD, 15, 0.9, s * 26, 0, H0 - HD / 2, S);
  frustum(56, 4, 15, 0.94, 0, 0, H0 - HD, S);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const x = -15 + i * 10, z = H0 - 4 - j * 7.4;
    cyl(1.2, 1.5, 11.5, 12, x, 0, z, M.papyrus); cyl(2.3, 1.2, 2.2, 12, x, 11.5, z, M.papyrus); box(3.2, 0.8, 3.2, x, 13.7, z, M.sandDk); }
  box(56, 1.4, HD, 0, 14.5, H0 - HD / 2, S);
  return { bb: [-31, 31, -56, 60], top: 30 };
}

function animal(kind, x, z, ry) {
  push(x, 0, z, ry);
  if (kind === 'giraffe') { for (const a of [-1, 1]) for (const b of [-0.9, 0.9]) cyl(0.12, 0.14, 2.2, 5, a * 0.3, 0, b, M.giraffe); box(1.0, 1.2, 2.4, 0, 2.1, 0, M.giraffe); put(boxG(), M.giraffe, 0, 2.9, 1.0, 0, 0.35, 0, 0.45, 2.6, 0.5); box(0.5, 0.5, 1.0, 0, 5.2, 1.9, M.giraffe); }
  else if (kind === 'elephant') { for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.42, 0.45, 1.8, 7, a * 0.75, 0, b * 1.2, M.elephant); sphere(1, 0, 2.6, 0, M.elephant, 1.3, 1.1, 1.9); sphere(0.85, 0, 3.0, 2.1, M.elephant); for (const a of [-1, 1]) box(0.1, 1.3, 1.1, a * 0.9, 2.5, 1.8, M.elephant, a * 0.4); put(cache('trunk', () => new THREE.CylinderGeometry(0.15, 0.3, 1, 6).translate(0, -0.5, 0)), M.elephant, 0, 2.8, 2.8, 0, 0.3, 0, 1, 2.2, 1); }
  else if (kind === 'zebra') { for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.08, 0.09, 1.0, 5, a * 0.22, 0, b * 0.6, M.zebra); box(0.6, 0.7, 1.6, 0, 0.95, 0, M.zebra); put(boxG(), M.zebra, 0, 1.3, 0.75, 0, 0.6, 0, 0.3, 0.9, 0.3); box(0.32, 0.32, 0.65, 0, 1.85, 1.15, M.zebra); }
  else if (kind === 'lion') { for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.12, 0.13, 0.7, 5, a * 0.3, 0, b * 0.6, M.lion); box(0.8, 0.7, 1.7, 0, 0.6, 0, M.lion); sphere(0.55, 0, 1.25, 0.95, M.mane); sphere(0.34, 0, 1.2, 1.3, M.lion); }
  else if (kind === 'penguin') { cyl(0.18, 0.22, 0.65, 7, 0, 0.6, 0, M.black); box(0.2, 0.45, 0.1, 0, 0.68, 0.18, M.white); sphere(0.15, 0, 1.35, 0, M.black, 1, 1, 1, 6); }
  else if (kind === 'flamingo') { cyl(0.02, 0.02, 0.9, 3, 0, 0.6, 0, M.pink); sphere(0.3, 0, 1.65, 0, M.pink, 0.8, 0.7, 1.3, 6); cyl(0.04, 0.04, 0.6, 3, 0, 1.8, 0.25, M.pink); }
  pop();
}
function ringFence(r, x, z, m, h = 1.2) { cyl(r, r, 0.15, 24, x, h, z, m, true); cyl(r, r, 0.15, 24, x, h * 0.5, z, m, true); for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; box(0.18, h + 0.1, 0.18, x + Math.sin(a) * r, 0, z + Math.cos(a) * r, m); } }
function buildZoo() {
  const RX = 72, RZ = 58;
  for (const [len, x, z, ry] of [[2 * RX, 0, -RZ, 0], [2 * RX, 0, RZ, 0], [2 * RZ, RX, 0, PI / 2], [2 * RZ, -RX, 0, PI / 2]]) { push(x, 0, z, ry); for (let s = -len / 2; s <= len / 2; s += 6) { if (z === RZ && Math.abs(s) < 8) continue; box(0.25, 1.8, 0.25, s, 0, 0, M.iron); }
    if (z === RZ) { box(len / 2 - 7, 0.12, 0.12, -len / 4 - 3.5, 1.6, 0, M.iron); box(len / 2 - 7, 0.12, 0.12, len / 4 + 3.5, 1.6, 0, M.iron); } else { box(len, 0.12, 0.12, 0, 1.6, 0, M.iron); box(len, 0.12, 0.12, 0, 0.8, 0, M.iron); } pop(); }
  for (const s of [-1, 1]) { box(2.4, 8, 2.4, s * 7, 0, RZ, M.castle); cone(1.6, 2, 4, s * 7, 8, RZ, M.red, PI / 4); }
  put(cache('arch', () => new THREE.TorusGeometry(7, 0.6, 6, 18, PI)), M.green, 0, 7.6, RZ, 0, 0, 0);
  sign('RAYNHAM ZOO', 11, 1.6, 0, 11.4, RZ + 0.1, 0, { bg: '#2f6b3a', edge: '#f2d27a', color: '#fff6d8' });
  cyl(36, 36, 0.06, 40, 0, 0.1, 0, M.gravel); cyl(30, 30, 0.08, 40, 0, 0.11, 0, M.grass);
  box(6, 0.07, 30, 0, 0.1, RZ - 15, M.gravel);
  const enc = [['giraffe', -46, -28, 18, 3], ['elephant', 46, -28, 18, 2], ['zebra', -46, 26, 16, 4], ['lion', 46, 26, 14, 2], ['penguin', 0, -40, 10, 7], ['flamingo', 0, 0, 12, 7]];
  for (const [k, x, z, r, n] of enc) {
    if (k === 'penguin' || k === 'flamingo') { cyl(r, r, 0.6, 20, x, 0, z, M.castle); cyl(r - 0.6, r - 0.6, 0.62, 20, x, 0, z, M.pool); }
    else { cyl(r, r, 0.06, 20, x, 0.12, z, k === 'lion' ? M.gravel : M.grass); ringFence(r, x, z, M.fence); }
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.4, rr = (k === 'penguin' || k === 'flamingo') ? r * 0.55 : r * 0.45; animal(k, x + Math.sin(a) * rr, z + Math.cos(a) * rr, a + PI / 2); }
  }
  return { bb: [-RX - 2, RX + 2, -RZ - 2, RZ + 3], top: 14 };
}

let SAUCER = null, RIMS = [];
function buildSaucer() {
  cyl(21, 22, 0.7, 40, 0, 0, 0, M.concrete); put(cache('padTop', () => new THREE.CircleGeometry(1, 40).rotateX(-PI / 2)), M.pad, 0, 0.72, 0, 0, 0, 0, 20, 1, 20); floorDisc(0, 0, 21, 0.7);
  for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; cyl(0.25, 0.25, 0.6, 6, Math.sin(a) * 21.4, 0.1, Math.cos(a) * 21.4, M.flameCore); }
  const g = new THREE.Group();
  const prof = [[0, -1.3], [3.5, -1.6], [8, -1.35], [12.2, -0.4], [13.4, 0], [12.4, 0.5], [9, 1.3], [5.5, 2.0], [0, 2.2]].map(p => new THREE.Vector2(p[0], p[1]));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide }));
  const cock = new THREE.Mesh(new THREE.SphereGeometry(4.8, 24, 10, 0, 2 * PI, 0, PI / 2), new THREE.MeshPhongMaterial({ color: 0x6fb6e8, emissive: 0x0d3550, transparent: true, opacity: 0.75, shininess: 160, specular: 0xffffff }));
  cock.position.y = 1.8; cock.scale.y = 0.7;
  const under = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 24), new THREE.MeshBasicMaterial({ color: 0x9ff7ff })); under.position.y = -1.55;
  g.add(body, cock, under);
  const rimA = new THREE.MeshBasicMaterial({ color: 0x7ff6ff }), rimB = new THREE.MeshBasicMaterial({ color: 0xffd36a }); RIMS = [rimA, rimB];
  const bulb = new THREE.IcosahedronGeometry(0.42, 0);
  for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, b = new THREE.Mesh(bulb, k % 2 ? rimA : rimB); b.position.set(Math.sin(a) * 13.0, 0.05, Math.cos(a) * 13.0); g.add(b); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 7, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xaaf6ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.name = 'beam'; g.add(beam);
  g.applyMatrix4(stack[stack.length - 1]); g.userData.pad = g.position.y + 0.72; g.userData.base = g.position.y + 5.4; g.position.y = g.userData.base; scene.add(g); SAUCER = g;
  return { bb: [-23, 23, -23, 23], top: 10 };
}

function buildPavilion() { // open colonnaded garden pavilion on a terrace above the pond (front +Z faces the water)
  box(34, 1.6, 26, 0, 0, 0, M.marble); floorRect(0, 0, 34, 26, 1.6);
  for (let i = 0; i < 4; i++) box(14, 1.6 - i * 0.4, 1.2, 0, 0, -13.6 - i * 1.1, M.marble);
  const W2 = 11, D2 = 7;
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ionic(-W2 + i * (2 * W2 / 5), 1.6, s * D2, 7.4, 0.42, M.marble, M.marble);
  for (let j = 1; j < 3; j++) for (const s of [-1, 1]) ionic(s * W2, 1.6, -D2 + j * (2 * D2 / 3), 7.4, 0.42, M.marble, M.marble);
  box(2 * W2 + 2.4, 1.5, 2 * D2 + 2.4, 0, 9.2, 0, M.marble); box(2 * W2 + 3, 0.5, 2 * D2 + 3, 0, 10.7, 0, M.marble);
  gable(2 * D2 + 3, 3.6, 2 * W2 + 3, 0, 11.2, 0, M.tile, PI / 2); for (const s of [-1, 1]) gable(2 * D2 + 3, 3.6, 0.6, s * (W2 + 1.2), 11.2, 0, M.marble, PI / 2);
  box(0.6, 1.0, 26, 16.7, 1.6, 0, M.balus); box(0.6, 1.0, 26, -16.7, 1.6, 0, M.balus); box(34, 1.0, 0.6, 0, 1.6, 12.7, M.balus);
  for (const s of [-1, 1]) { box(4, 0.5, 1, s * 4, 1.6, 0, M.wood); box(4, 0.8, 0.2, s * 4, 2.1, -0.4, M.wood); cyl(0.6, 0.4, 1.2, 8, s * 15, 1.6, 11.5, M.marble); sphere(0.7, s * 15, 3.4, 11.5, M.hedge); }
  return { bb: [-17, 17, -18, 13], top: 15 };
}

/* ---------------- promenades, trees, outside markers ---------------- */
const PLAZAS = [180, 360, 550, 720, 860];
function buildPromenades() {
  GROUP = 'paths';
  const axis = []; for (let u = 20; u <= 990; u += 30) axis.push(W(u, 0));
  ribbon(axis, 14, 0.13, M.paving, false);
  for (const [u, v] of [[265, -70], [270, 50], [450, -45], [470, 60], [650, -10], [805, -30], [935, 20]]) ribbon([W(u, 0), W(u, v)], 7, 0.12, M.paving, false);
  for (const u of PLAZAS) { const [x, z] = W(u, 0); push(x, 0, z, 0); cyl(16, 16, 0.16, 28, 0, 0, 0, M.paving); cyl(3, 3, 0.7, 16, 0, 0, 0, M.lime); cyl(2.6, 2.6, 0.72, 16, 0, 0, 0, M.pool); cyl(0.45, 0.6, 1.1, 8, 0, 0.6, 0, M.lime); sphere(0.5, 0, 1.8, 0, M.lime, 1, 0.7, 1, 8); pop(); }
  { const [x, z] = W(265, -105); push(x, 0, z, 0); cyl(30, 30, 0.14, 32, 0, 0, 0, M.paving); pop(); }
}
const HOUSES = [];
function buildTrees() {
  const TR = [], PN = [];
  const ok = (x, z) => {
    if (inPoly(x, z, PIT)) return false;
    if (waterDist(x, z) < 6) return false;
    for (const r of DATA.roads) if (dPoly(x, z, r.p, false) < 10) return false;
    if (Math.hypot(x - DATA.legion.x, z - DATA.legion.z) < 45 || Math.hypot(x - DATA.coletti.x, z - DATA.coletti.z) < 40) return false;
    for (const h of HOUSES) if (Math.hypot(x - h[0], z - h[1]) < 14) return false;
    return true;
  };
  for (const off of [14, 26, 40]) { const P = offsetPoly(PIT, off); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 9 + off * 0.1) { const t = s / L, x = a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * 6, z = a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * 6; if (ok(x, z)) (rnd() < 0.35 ? PN : TR).push([x, z, 0.8 + rnd() * 0.5]); } } }
  let tries = 0; const N = (QUEST ? 900 : 1200) + TR.length + PN.length;
  while (TR.length + PN.length < N && tries++ < 30000) { const a = rnd() * 2 * PI, r = 60 + Math.pow(rnd(), 0.8) * 1050; const x = CEN[0] + Math.sin(a) * r * 0.85, z = CEN[1] + Math.cos(a) * r; if (ok(x, z)) (rnd() < 0.3 ? PN : TR).push([x, z, 0.8 + rnd() * 0.6]); }
  const AV = []; for (let u = 140; u <= 960; u += 16) for (const v of [-13, 13]) { if (PLAZAS.some(q => Math.abs(q - u) < 20) || u < 520 || (u > 570 && u < 740)) continue; const [x, z] = W(u, v); AV.push([x, z, 0.6]); }
  const all = [...TR, ...AV];
  const crownG = new THREE.IcosahedronGeometry(1, 0), trunkG = new THREE.CylinderGeometry(0.22, 0.32, 1, 5, 1, true).translate(0, 0.5, 0), pineG = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshLambertMaterial({ color: 0xffffff }), all.length);
  const trunks = new THREE.InstancedMesh(trunkG, M.wood, all.length + PN.length);
  const pines = new THREE.InstancedMesh(pineG, new THREE.MeshLambertMaterial({ color: 0xffffff }), PN.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new V3(0, 1, 0);
  all.forEach(([x, z, s], i) => { const y = hgt(x, z), h = 9 * s; q.setFromAxisAngle(up, rnd() * 6); m.compose(new V3(x, y + h * 0.72, z), q, new V3(4.6 * s, 4.2 * s, 4.6 * s)); crowns.setMatrixAt(i, m); c.setHSL(0.24 + rnd() * 0.07, 0.42 + rnd() * 0.15, 0.25 + rnd() * 0.1); crowns.setColorAt(i, c);
    m.compose(new V3(x, y, z), q.identity(), new V3(s, h * 0.6, s)); trunks.setMatrixAt(i, m); });
  PN.forEach(([x, z, s], i) => { const y = hgt(x, z), h = 16 * s; m.compose(new V3(x, y + 1.5, z), q.identity(), new V3(3.6 * s, h, 3.6 * s)); pines.setMatrixAt(i, m); c.setHSL(0.33 + rnd() * 0.05, 0.35, 0.18 + rnd() * 0.06); pines.setColorAt(i, c);
    m.compose(new V3(x, y, z), q.identity(), new V3(s, 2, s)); trunks.setMatrixAt(all.length + i, m); });
  for (const im of [crowns, trunks, pines]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); }
  TRIS += all.length * 30 + PN.length * 24;
  return all.length + PN.length;
}
function buildOutside() {
  GROUP = 'outside';
  const hcol = [0xf1ede4, 0xd9cdb4, 0xa9b9c6, 0xe6dcc0, 0xc7c1b5, 0xb8c7a4];
  for (const r of DATA.roads) { if (!/Main|Mill/.test(r.n)) continue; const P = r.p;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (let s = 0; s < L; s += 34) for (const side of [-1, 1]) { const x = a[0] + dx * s - dz * side * 26, z = a[1] + dz * s + dx * side * 26;
        if (Math.hypot(x - CEN[0], z - CEN[1]) > 1000 || waterDist(x, z) < 18 || inPoly(x, z, PIT) || dPoly(x, z, PIT) < 30) continue;
        if (Math.hypot(x - DATA.legion.x, z - DATA.legion.z) < 50 || Math.hypot(x - DATA.coletti.x, z - DATA.coletti.z) < 40) continue;
        if (DATA.roads.some(rr => dPoly(x, z, rr.p, false) < 12)) continue;
        if (HOUSES.some(h => Math.hypot(h[0] - x, h[1] - z) < 22)) continue;
        HOUSES.push([x, z, Math.atan2(dx, dz), hcol[Math.floor(rnd() * hcol.length)]]); } } }
  const hb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial(), HOUSES.length);
  const hr = new THREE.InstancedMesh(gableG(), M.slate, HOUSES.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  HOUSES.forEach(([x, z, ry, col], i) => { const y = hgt(x, z); q.setFromAxisAngle(new V3(0, 1, 0), ry); m.compose(new V3(x, y, z), q, new V3(11, 6, 8)); hb.setMatrixAt(i, m); hb.setColorAt(i, c.set(col)); m.compose(new V3(x, y + 6, z), q, new V3(8.6, 3.2, 11.6)); hr.setMatrixAt(i, m); });
  [hb, hr].forEach(im => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); }); TRIS += HOUSES.length * 20;
  { const L = DATA.legion; GROUP = 'legion'; push(L.x, Math.max(0, hgt(L.x, L.z)), L.z, L.yaw * PI / 180); box(34, 6, 16, 0, 0, 0, M.white); box(34.4, 0.8, 16.4, 0, 5.4, 0, M.blue); gable(17, 4, 35, 0, 6, 0, M.slate, PI / 2); box(3, 3.6, 0.3, 0, 0, 8.1, M.blue);
    box(44, 0.1, 30, 0, 0.05, 26, M.asphalt); cyl(0.12, 0.15, 14, 6, 10, 0, 14, M.white); sign('AMERICAN LEGION POST 405', 14, 1.4, 0, 4.3, 8.25, 0, { bg: '#1d438a', edge: '#fff', color: '#fff' }); pop();
    label('American Legion Post 405', L.x, 34, L.z, { k: 0.03, min: 3, max: 80, bg: 'rgba(29,67,138,.88)' }); }
  { const C = DATA.coletti; GROUP = 'coletti'; push(C.x, Math.max(0, hgt(C.x, C.z)), C.z, -PI / 2 - 0.12); box(26, 6, 18, 0, 0, 0, M.stucco); box(26.4, 1.0, 18.4, 0, 6, 0, M.red); box(18, 3, 0.3, 0, 0.5, 9.1, M.glass); sign("COLETTI'S MARKET", 16, 1.8, 0, 4.9, 9.3, 0, { bg: '#7a1f1f', edge: '#fff', color: '#fff' }); box(30, 0.1, 18, 0, 0.05, 20, M.asphalt); pop();
    label("Coletti's Market", C.x, 30, C.z, { k: 0.03, min: 3, max: 80, bg: 'rgba(122,31,31,.88)' }); }
  const roadPt = (n, f) => { const r = DATA.roads.filter(r => r.n === n).sort((a, b) => b.p.length - a.p.length)[0]; return r && r.p[Math.floor(r.p.length * f)]; };
  for (const [n, f] of [['N Main St', 0.55], ['Mill St', 0.5], ['King Philip St', 0.6]]) { const p = roadPt(n, f); if (p) label(n, p[0], 12, p[1], { k: 0.026, min: 2, max: 60, bg: 'rgba(60,60,64,.88)' }); }
  label("Raynham\n(King's Pond arm)", 1010, 16, -900, { k: 0.03, min: 3, max: 80, bg: 'rgba(30,90,130,.88)' });
  label('Forge River', 1205, 10, -300, { k: 0.026, min: 2, max: 60, bg: 'rgba(30,90,130,.88)' });
  label('N  ↑', CEN[0] - 360, 60, -980, { k: 0.03, min: 4, max: 90, bg: 'rgba(170,30,30,.9)' });
}

/* ---------------- yellow boundary guide (toggle) ---------------- */
let BOUNDARY = null;
function buildBoundary() {
  const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.85, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const P = [...PIT, PIT[0]], pos = [];
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 2.2, nz = (b[0] - a[0]) / L * 2.2, y = 0.4;
    pos.push(a[0] + nx, y, a[1] + nz, a[0] - nx, y, a[1] - nz, b[0] - nx, y, b[1] - nz, a[0] + nx, y, a[1] + nz, b[0] - nx, y, b[1] - nz, b[0] + nx, y, b[1] + nz); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.add(new THREE.Mesh(rg, mat));
  const postG = new THREE.CylinderGeometry(0.25, 0.25, 3, 6).translate(0, 1.5, 0), capG = new THREE.SphereGeometry(0.5, 8, 6);
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 45) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L; const p = new THREE.Mesh(postG, mat); p.position.set(x, 0, z); const c = new THREE.Mesh(capG, mat); c.position.set(x, 3.2, z); g.add(p, c); } }
  scene.add(g); BOUNDARY = g;
  const [lx, lz] = W(330, -250); label('Your yellow loop\n(gravel pit)', lx, 22, lz, { k: 0.028, min: 3, max: 70, bg: 'rgba(120,96,0,.9)', kind: 'yellow' });
}

/* ---------------- build everything ---------------- */
const FLAMES = []; let FLAG = null;
function build() {
  buildGround();
  buildOutside();
  buildPromenades();
  const at = (o) => o;
  placeLM('palace', 'The Palace', 95, -5, 'n', buildPalace, { at: [0, 128], look: [0, 0], pitch: 0.1 });
  placeLM('vesta', 'Round temple', 265, -92, 'e', () => { const r = buildVesta(); r.flames.forEach(f => FLAMES.push(stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeTranslation(f[0], f[1], f[2])))); return r; }, { at: [-14, 34], look: [0, 0], pitch: 0.18 });
  placeLM('vestals', 'Atrium house', 265, -158, 'e', buildatrium, { at: [-34.5, 0], look: [30, 0], pitch: 0.02 });
  placeLM('cathedral', 'The Cathedral', 270, 82, 'w', buildCathedral, { at: [0, 110], look: [0, 0], pitch: 0.28 });
  placeLM('bank', 'Egyptian Temple Bank', 450, -78, 'e', buildBank, { at: [0, 78], look: [0, 0], pitch: 0.12 });
  placeLM('windsor', 'Windsor Castle', 470, 92, 'w', () => { const r = buildWindsor(); FLAG = stack[stack.length - 1].clone().multiply(new THREE.Matrix4().makeTranslation(...r.flag)); return r; }, { at: [20, 100], look: [0, 0], pitch: 0.14 });
  placeLM('zoo', 'The Zoo', 650, 20, 'w', buildZoo, { at: [0, 47], look: [0, 0], pitch: -0.05 });
  placeLM('saucer', 'Flying Saucer', 805, -55, 'e', buildSaucer, { at: [-14, 36], look: [0, 0], pitch: 0.12 });
  placeLM('pavilion', 'The Pavilion', 935, 35, 'n', buildPavilion, { at: [0, -40], look: [0, 0], pitch: 0.1 });
  const f = finalize(); TRIS += f.tris;
  for (let i = 0; i < FLAMES.length; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 8).translate(0, 0.8, 0), M.flame), new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.0, 6).translate(0, 0.5, 0), M.flameCore)); g.applyMatrix4(FLAMES[i]); scene.add(g); FLAMES[i] = g; }
  if (FLAG) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6).translate(3, -1.8, 0), new THREE.MeshLambertMaterial({ map: ctex(128, 76, (g, w, h) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w / 2, h / 2); g.fillStyle = '#f6c200'; g.fillRect(w / 2, 0, w / 2, h / 2); g.fillStyle = '#1d438a'; g.fillRect(0, h / 2, w / 2, h / 2); g.fillStyle = '#c8102e'; g.fillRect(w / 2, h / 2, w / 2, h / 2); }), side: THREE.DoubleSide })); fl.applyMatrix4(FLAG); scene.add(fl); FLAG = fl; }
  buildBoundary();
  const nt = buildTrees();
  SPOTS.aerial = { name: 'Aerial Overview', x: 850, y: QUEST ? 560 : 1000, z: -300, yaw: 0, pitch: -PI / 2 + 0.0001, aerial: true };
  { const [x, z] = W(445, 4), [tx, tz] = W(180, 4); SPOTS.start = { name: 'Start (Promenade)', x, y: 0, z, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: 0.1 }; }
  return { trees: nt };
}

/* ---------------- movement / spots ---------------- */
let yaw = 0, pitch = 0, current = 'start'; const keys = {};
function groundY(x, z) { return Math.max(hgt(x, z), WATER_Y, floorAt(x, z)); }
function applyLook() { camera.rotation.set(pitch, yaw, 0, 'YXZ'); }
function goSpot(key) {
  const s = SPOTS[key]; if (!s) return;
  const y = s.aerial ? s.y : groundY(s.x, s.z);
  if (renderer.xr.isPresenting) {
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    rig.rotation.set(0, s.yaw - e.y, 0);
    const off = new V3(camera.position.x, 0, camera.position.z).applyAxisAngle(new V3(0, 1, 0), rig.rotation.y);
    rig.position.set(s.x - off.x, y, s.z - off.z);
  } else {
    rig.rotation.set(0, 0, 0); rig.position.set(s.x, y, s.z); yaw = s.yaw; pitch = s.pitch || 0; camera.position.set(0, 1.75, 0); applyLook();
  }
  current = key; refreshUI();
}
function refreshUI() { document.querySelectorAll('#spots button[data-k]').forEach(x => x.classList.toggle('on', x.dataset.k === current || (x.dataset.k === 'boundary' && BOUNDARY && BOUNDARY.visible))); drawMenu(); }

const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.004; pitch = clamp(pitch - (e.clientY - drag[1]) * 0.004, -PI / 2, PI / 2); drag = [e.clientX, e.clientY]; applyLook(); });
cv.addEventListener('pointerup', () => { drag = null; });
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyB') toggleBoundary(); if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
function toggleBoundary(on) {
  BOUNDARY.visible = on ?? !BOUNDARY.visible; LABELS.forEach(l => { if (l.userData.kind === 'yellow') l.visible = BOUNDARY.visible; });
  const b = document.querySelector('#spots [data-k=boundary]'); if (b) b.textContent = 'Yellow loop: ' + (BOUNDARY.visible ? 'ON' : 'OFF'); refreshUI();
}

const ORDER = ['aerial', 'palace', 'cathedral', 'vesta', 'vestals', 'windsor', 'bank', 'zoo', 'saucer', 'pavilion', 'start', 'boundary'];
function makeUI() {
  const box = document.getElementById('spots');
  for (const k of ORDER) { const b = document.createElement('button'); b.dataset.k = k; b.textContent = k === 'boundary' ? 'Yellow loop: ON' : SPOTS[k].name; if (k === 'aerial') b.className = 'wide';
    b.onclick = () => k === 'boundary' ? toggleBoundary() : goSpot(k); box.appendChild(b); }
  const vr = document.createElement('button'); vr.className = 'wide vr'; vr.textContent = 'Enter VR'; box.appendChild(vr);
  const noVR = () => { vr.textContent = 'VR: open this page in Quest Browser'; vr.disabled = true; };
  if (!navigator.xr) noVR(); else navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) noVR(); }).catch(noVR);
  vr.onclick = async () => {
    if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
    try { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); await renderer.xr.setSession(s); vr.textContent = 'Exit VR';
      s.addEventListener('end', () => { vr.textContent = 'Enter VR'; floatMenu.visible = false; camera.position.set(0, 1.75, 0); rig.rotation.set(0, 0, 0); applyLook(); }); onXRStart(); } catch (e) { console.warn('XR', e); }
  };
  document.getElementById('min').onclick = () => document.getElementById('ui').classList.toggle('hide');
}

/* ---------------- VR: controllers, laser, wrist + floating menu ---------------- */
const MENU_C = document.createElement('canvas'); MENU_C.width = 512; MENU_C.height = 704; const MENU_T = new THREE.CanvasTexture(MENU_C); MENU_T.colorSpace = THREE.SRGBColorSpace;
let hover = -1;
function btnRect(i) { if (i === 0) return [20, 92, 472, 62]; const j = i - 1, col = j % 2, row = Math.floor(j / 2); return [20 + col * 242, 166 + row * 88, 230, 76]; }
function btnAt(u, v) { const x = u * MENU_C.width, y = (1 - v) * MENU_C.height; for (let i = 0; i < ORDER.length; i++) { const r = btnRect(i); if (x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) return i; } return -1; }
function drawMenu() {
  const g = MENU_C.getContext('2d'), w = MENU_C.width, h = MENU_C.height;
  g.fillStyle = 'rgba(16,28,42,0.95)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd84a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 30px system-ui,sans-serif'; g.fillText('Raynham · Demo', w / 2, 44); g.font = '20px system-ui,sans-serif'; g.fillStyle = '#cfe0ee'; g.fillText('Point and pull the trigger', w / 2, 74);
  ORDER.forEach((k, i) => { const r = btnRect(i), on = k === current || (k === 'boundary' && BOUNDARY && BOUNDARY.visible);
    g.fillStyle = i === hover ? '#ffd84a' : on ? '#f6e7a6' : '#e8eef4'; g.beginPath(); if (g.roundRect) g.roundRect(r[0], r[1], r[2], r[3], 12); else g.rect(r[0], r[1], r[2], r[3]); g.fill();
    g.fillStyle = '#13283c'; g.font = '600 23px system-ui,sans-serif'; g.fillText(k === 'boundary' ? 'Yellow loop: ' + (BOUNDARY && BOUNDARY.visible ? 'ON' : 'OFF') : SPOTS[k] ? SPOTS[k].name : k, r[0] + r[2] / 2, r[1] + r[3] / 2 + 8); });
  MENU_T.needsUpdate = true;
}
const menuMat = new THREE.MeshBasicMaterial({ map: MENU_T, transparent: true, side: THREE.DoubleSide, depthTest: false, fog: false });
const wristMenu = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.275), menuMat); wristMenu.renderOrder = 20;
const floatMenu = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), menuMat); floatMenu.renderOrder = 20; floatMenu.visible = false; rig.add(floatMenu);
const CTRL = [];
const rayGeo = new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -1)]);
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i); const line = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0xffe066 })); line.scale.z = 30; c.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe066, depthTest: false })); dot.visible = false; dot.renderOrder = 21; scene.add(dot);
  const grip = renderer.xr.getControllerGrip(i); grip.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.12), new THREE.MeshLambertMaterial({ color: 0x334455 })));
  const st = { c, grip, line, dot, hand: null, src: null, prev: [] };
  c.addEventListener('connected', e => { st.hand = e.data.handedness; st.src = e.data; if (st.hand === 'left') { grip.add(wristMenu); wristMenu.position.set(0, 0.07, -0.04); wristMenu.rotation.set(-1.0, 0, 0); } });
  c.addEventListener('disconnected', () => { st.src = null; if (wristMenu.parent === grip) grip.remove(wristMenu); });
  c.addEventListener('selectstart', () => onSelect(st));
  rig.add(c, grip); CTRL.push(st);
}
const ray = new THREE.Raycaster(), _m4 = new THREE.Matrix4();
function rayFrom(st) { _m4.identity().extractRotation(st.c.matrixWorld); ray.ray.origin.setFromMatrixPosition(st.c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(_m4); ray.far = 3000; }
function menuHit(st) { rayFrom(st); const ts = [wristMenu, floatMenu].filter(m => m.visible && m.parent); if (!ts.length) return null; const hit = ray.intersectObjects(ts, false)[0]; return hit && hit.uv ? { i: btnAt(hit.uv.x, hit.uv.y), p: hit.point, d: hit.distance } : null; }
function onSelect(st) {
  const mh = menuHit(st); if (mh) { if (mh.i >= 0) { const k = ORDER[mh.i]; if (k === 'boundary') toggleBoundary(); else { goSpot(k); floatMenu.visible = false; } } return; }
  rayFrom(st); const g = ray.intersectObject(scene.userData.ground, false)[0];
  if (g) { const off = new V3(camera.position.x, 0, camera.position.z).applyAxisAngle(new V3(0, 1, 0), rig.rotation.y); rig.position.set(g.point.x - off.x, groundY(g.point.x, g.point.z), g.point.z - off.z); current = ''; refreshUI(); }
}
function showFloatMenu() { const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); floatMenu.position.set(camera.position.x - Math.sin(e.y) * 1.3, camera.position.y - 0.15, camera.position.z - Math.cos(e.y) * 1.3); floatMenu.rotation.set(0, e.y, 0); floatMenu.visible = true; }
function onXRStart() { setTimeout(() => { goSpot(current && SPOTS[current] && !SPOTS[current].aerial ? current : 'start'); showFloatMenu(); }, 400); }
let snapLatch = false;
function xrInput(dt) {
  if (!renderer.xr.isPresenting) return;
  let hoverNew = -1;
  for (const st of CTRL) {
    const src = st.src; if (!src) continue;
    const mh = menuHit(st); if (mh) { if (mh.i >= 0) hoverNew = mh.i; st.line.scale.z = mh.d; st.dot.visible = true; st.dot.position.copy(mh.p); } else { st.line.scale.z = 30; st.dot.visible = false; }
    const gp = src.gamepad; if (!gp) continue;
    const ax = gp.axes, x = ax.length > 2 ? ax[2] : (ax[0] || 0), y = ax.length > 3 ? ax[3] : (ax[1] || 0);
    const b = gp.buttons.map(q => !!(q && q.pressed)), pr = st.prev; st.prev = b;
    if ((b[4] && !pr[4]) || (b[5] && !pr[5])) { if (floatMenu.visible) floatMenu.visible = false; else showFloatMenu(); }
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'), hy = rig.rotation.y + e.y;
    const alt = rig.position.y - groundY(rig.position.x, rig.position.z);
    if (st.hand === 'left') {
      if (Math.hypot(x, y) > 0.15) { const sp = Math.max(3.2, alt * 0.7) * (b[3] ? 3 : 1); const fx = -Math.sin(hy), fz = -Math.cos(hy), rx = Math.cos(hy), rz = -Math.sin(hy);
        rig.position.x += (fx * -y + rx * x) * sp * dt; rig.position.z += (fz * -y + rz * x) * sp * dt; if (alt < 3) rig.position.y = groundY(rig.position.x, rig.position.z); current = ''; }
    } else if (st.hand === 'right') {
      if (Math.abs(x) > 0.7 && !snapLatch) { snapLatch = true; const before = new V3(camera.position.x, 0, camera.position.z).applyAxisAngle(new V3(0, 1, 0), rig.rotation.y); rig.rotation.y -= Math.sign(x) * PI / 6; const after = new V3(camera.position.x, 0, camera.position.z).applyAxisAngle(new V3(0, 1, 0), rig.rotation.y); rig.position.x += before.x - after.x; rig.position.z += before.z - after.z; }
      if (Math.abs(x) < 0.3) snapLatch = false;
      if (Math.abs(y) > 0.6 && Math.abs(x) < 0.5) rig.position.y = Math.max(groundY(rig.position.x, rig.position.z), rig.position.y - y * Math.max(4, alt * 0.8) * dt);
    }
  }
  if (hoverNew !== hover) { hover = hoverNew; drawMenu(); }
}

/* ---------------- loop ---------------- */
const clock = new THREE.Clock(); const _cp = new V3();
function desktopMove(dt) {
  if (renderer.xr.isPresenting) return;
  const gy = groundY(rig.position.x, rig.position.z), alt = rig.position.y - gy;
  const sp = Math.max(6, alt * 0.8) * (keys.ShiftLeft || keys.ShiftRight ? 5 : 1);
  let f = 0, r = 0, u = 0; if (keys.KeyW || keys.ArrowUp) f++; if (keys.KeyS || keys.ArrowDown) f--; if (keys.KeyD) r++; if (keys.KeyA) r--; if (keys.Space) u++; if (keys.KeyC) u--;
  if (keys.ArrowLeft) { yaw += 1.6 * dt; applyLook(); } if (keys.ArrowRight) { yaw -= 1.6 * dt; applyLook(); }
  if (f || r || u) { rig.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * r) * sp * dt; rig.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * r) * sp * dt;
    const ng = groundY(rig.position.x, rig.position.z); rig.position.y = (alt < 3 && !u) ? ng : Math.max(ng, rig.position.y + u * sp * dt); if (current) { current = ''; refreshUI(); } }
}
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  desktopMove(dt); xrInput(dt);
  (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(_cp);
  scene.userData.sky.position.copy(_cp);
  { const alt = _cp.y - groundY(_cp.x, _cp.z), near = alt > 60 ? Math.min(alt * 0.03, 30) : 0.1; if (Math.abs(camera.near - near) > 0.05) { camera.near = near; camera.updateProjectionMatrix(); } }
  for (const l of LABELS) { if (!l.visible) continue; const s = clamp(l.position.distanceTo(_cp) * l.userData.k, l.userData.min, l.userData.max); l.scale.set(s * l.userData.a, s, 1); }
  if (SAUCER) { SAUCER.position.y = SAUCER.userData.base + Math.sin(t * 1.3) * 0.35; SAUCER.rotation.y = t * 0.25; const k = (Math.sin(t * 4) + 1) / 2; RIMS[0].color.setHSL(0.5, 1, 0.5 + 0.3 * k); RIMS[1].color.setHSL(0.12, 1, 0.5 + 0.3 * (1 - k));
    const beam = SAUCER.getObjectByName('beam'), L = SAUCER.position.y - 1.6 - SAUCER.userData.pad; beam.scale.y = Math.max(0.1, L); beam.position.y = -1.6 - L / 2; }
  for (const f of FLAMES) if (f && f.isObject3D) { const s = 1 + Math.sin(t * 13 + f.id) * 0.12 + Math.sin(t * 7.3) * 0.08; f.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
  if (FLAG && FLAG.isObject3D) FLAG.rotation.y += Math.sin(t * 1.7) * 0.002;
  renderer.render(scene, camera);
}

/* ---------------- start ---------------- */
const T0 = performance.now();
let stats = {};
try { stats = build(); } catch (e) { console.error('build failed', e); }
makeUI(); drawMenu();
goSpot(QS.get('spot') && SPOTS[QS.get('spot')] ? QS.get('spot') : 'start');
if (QS.get('boundary') === '0') toggleBoundary(false);
renderer.setAnimationLoop(frame);
requestAnimationFrame(() => requestAnimationFrame(() => {
  loadEl.style.opacity = 0; setTimeout(() => loadEl.remove(), 450);
  const info = { buildMs: Math.round(performance.now() - T0), tris: Math.round(TRIS), drawTris: renderer.info.render.triangles, calls: renderer.info.render.calls, trees: stats.trees, houses: HOUSES.length,
    landmarks: Object.values(LM).map(l => ({ key: l.key, inside: l.inside, margin: l.margin })) };
  window.__demo = info; window.__demoReady = true; console.info('[fp-demo]', JSON.stringify(info));
}));
window.__goSpot = goSpot;
window.__setView = (x, y, z, yw, p) => { rig.position.set(x, y, z); yaw = yw; pitch = p; current = ''; applyLook(); };
