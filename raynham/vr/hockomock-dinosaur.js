/* Hockomock Swamp Dinosaur - Raynham, Dec 2026 (t1195u).
   A life-size (1:1 metres) animated Argentinosaurus huinculensis standing in a clearing in the middle of Hockomock Swamp
   (GNIS 41.997063 N, 71.074974 W - Raynham world x -580.6, z -7597.9), with a cedar boardwalk beside its front-left leg
   so you stand at true human eye height (1.72 m) and look up at it. Loaded only on demand from /raynham/vr/dinosaur/ (?spot=dinosaur,
   ?spot=dinosaur-wide); nothing here loads with the main world. Everything is procedural (no model downloads): a GPU-skinned
   body tube on a 21-bone spine (tail 9, torso 4, neck 7, head 1), IK pillar legs, canvas-generated pebbled hide.
   Desktop, phones and Meta Quest (WebXR). Family-friendly. */
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const UA = navigator.userAgent || '';
const QUEST = /OculusBrowser|Quest|Pico|Wolvic/i.test(UA) || QS.get('quest') === '1';
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const PHONE = !QUEST && (/iPhone|iPod|Android.+Mobile|Windows Phone/i.test(UA) || (Math.min(screen.width || 9999, innerWidth) <= 768 && TOUCH && !/Macintosh|Windows NT|X11|CrOS/i.test(UA)));
const TIER_KEY = 'fpGfxTier', AUTO = PHONE ? 'light' : QUEST ? 'balanced' : 'high';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const DPR = window.devicePixelRatio || 1;
const TIERS = {
  ultra: {pr: Math.min(DPR, 2), shadows: true, shadow: 2048, reeds: 2200, trees: 1, tex: 1024},
  high: {pr: Math.min(DPR, 1.5), shadows: true, shadow: 2048, reeds: 1600, trees: 1, tex: 1024},
  balanced: {pr: Math.min(DPR, 1.25), shadows: false, shadow: 0, reeds: 1000, trees: 0.8, tex: 512},
  light: {pr: Math.min(DPR, 1.25), shadows: false, shadow: 0, reeds: 600, trees: 0.6, tex: 512}};
let tierName = (QS.get('tier') || lsGet(TIER_KEY) || AUTO).toLowerCase(); if (!TIERS[tierName]) tierName = AUTO;
const T0 = TIERS[tierName];
const SWAMP = {lat: 41.997063, lon: -71.0749737, worldX: -580.6, worldZ: -7597.9};
const D = window.FP_DINO = {ready: false, frames: 0, tier: tierName, device: QUEST ? 'quest' : PHONE ? 'phone' : 'desktop', swamp: SWAMP, errors: []};
const progress = (p, msg) => { const b = document.querySelector('#bar i'); if (b) b.style.width = Math.round(p * 100) + '%'; if (msg && $('lmsg')) $('lmsg').textContent = msg; };
function fail(msg) { if ($('load')) $('load').style.display = 'none'; if ($('errmsg')) $('errmsg').textContent = msg; if ($('err')) $('err').style.display = 'flex'; }

/* ---------------- renderer, scene, camera ---------------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}); }
catch (e) { fail('WebGL could not start on this device (' + (e.message || e) + ').'); throw e; }
renderer.setPixelRatio(T0.pr); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = T0.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOGC = new THREE.Color(0xb9c3b4);
scene.fog = new THREE.FogExp2(FOGC, 0.0058);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 6000);
const player = new THREE.Group(); player.add(camera); scene.add(player);
const EYE = 1.72; camera.position.set(0, EYE, 0);
let yaw = 0, pitch = 0;
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

/* ---------------- sky, sun, environment ---------------- */
const sunDir = new THREE.Vector3(0.42, 0.62, -0.66).normalize();
const sky = new Sky(); sky.scale.setScalar(5000);
const su = sky.material.uniforms; su.turbidity.value = 6.5; su.rayleigh.value = 1.6; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.82; su.sunPosition.value.copy(sunDir);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
{ const sScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(1000); ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG'].forEach(k => s2.material.uniforms[k].value = su[k].value);
  s2.material.uniforms.sunPosition.value.copy(sunDir); sScene.add(s2); scene.environment = pmrem.fromScene(sScene, 0, 0.1, 2000).texture; s2.geometry.dispose(); s2.material.dispose(); }
scene.environmentIntensity = 0.55;
const sun = new THREE.DirectionalLight(0xfff0d8, 3.1); scene.add(sun); scene.add(sun.target);
sun.target.position.set(3, 0, -3); sun.position.copy(sun.target.position).addScaledVector(sunDir, 80);
sun.castShadow = T0.shadows; sun.shadow.mapSize.set(T0.shadow || 1024, T0.shadow || 1024);
Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 30, bottom: -26, near: 10, far: 180}); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
const hemi = new THREE.HemisphereLight(0xc6d8ee, 0x4a4630, 0.55); scene.add(hemi);

/* ---------------- procedural textures ---------------- */
function canvas(n, m) { const c = document.createElement('canvas'); c.width = n; c.height = m || n; return [c, c.getContext('2d', {willReadFrequently: true})]; }
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function heightToNormal(hctx, n, strength) {
  const src = hctx.getImageData(0, 0, n, n).data, [c, x] = canvas(n), out = x.createImageData(n, n), d = out.data;
  const h = (i, j) => src[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * strength, dy = (h(i, j + 1) - h(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255; }
  x.putImageData(out, 0, 0); return c;
}
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function noiseFill(ctx, n, r, amt) { const im = ctx.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * amt; d[i] = Math.max(0, Math.min(255, d[i] + v)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v)); } ctx.putImageData(im, 0, 0); }
function wrapDraw(n, x, y, r, f) { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const X = x + ox, Y = y + oy; if (X + r < 0 || Y + r < 0 || X - r > n || Y - r > n) continue; f(X, Y); } }
function hideSet(n) {   // titanosaur hide: pebbled tubercles of mixed size, wrinkle folds; grey-scale albedo (hue comes from vertex colours)
  const r = rnd(41), [ca, a] = canvas(n), [ch, h] = canvas(n), [cr, ro] = canvas(n);
  a.fillStyle = '#9a9a9a'; a.fillRect(0, 0, n, n); h.fillStyle = '#202020'; h.fillRect(0, 0, n, n); ro.fillStyle = '#e8e8e8'; ro.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y++) { const w = Math.sin(y / n * Math.PI * 2 * 6 + Math.sin(y / n * Math.PI * 4) * 1.5) * 0.5 + 0.5; h.fillStyle = `rgba(255,255,255,${w * 0.12})`; h.fillRect(0, y, n, 1); }
  const cells = Math.round(n / 9), cs = n / cells;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const big = r() < 0.12, rad = cs * (big ? 0.95 : 0.42 + r() * 0.22), x = (i + 0.5) * cs + (r() - 0.5) * cs * 0.5, y = (j + 0.5) * cs + (r() - 0.5) * cs * 0.5;
    const b = 150 + r() * 70 | 0, hv = big ? 255 : 170 + r() * 70 | 0, rv = 150 + r() * 60 | 0;
    wrapDraw(n, x, y, rad, (X, Y) => {
      const g = h.createRadialGradient(X - rad * 0.2, Y - rad * 0.2, 0, X, Y, rad); g.addColorStop(0, `rgb(${hv},${hv},${hv})`); g.addColorStop(0.7, `rgb(${hv * 0.6 | 0},${hv * 0.6 | 0},${hv * 0.6 | 0})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      h.fillStyle = g; h.beginPath(); h.arc(X, Y, rad, 0, 7); h.fill();
      a.fillStyle = `rgb(${b},${b},${b})`; a.beginPath(); a.arc(X, Y, rad * 0.78, 0, 7); a.fill();
      ro.fillStyle = `rgb(${rv},${rv},${rv})`; ro.beginPath(); ro.arc(X, Y, rad * 0.7, 0, 7); ro.fill(); });
  }
  noiseFill(a, n, r, 22); noiseFill(h, n, r, 18);
  for (let i = 0; i < 40; i++) { const x = r() * n, y = r() * n, rad = n * (0.05 + r() * 0.12), dark = r() < 0.5;
    wrapDraw(n, x, y, rad, (X, Y) => { const g = a.createRadialGradient(X, Y, 0, X, Y, rad); g.addColorStop(0, dark ? 'rgba(40,40,40,.18)' : 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.beginPath(); a.arc(X, Y, rad, 0, 7); a.fill(); }); }
  return {map: tex(ca, true), normalMap: tex(heightToNormal(h, n, 5.5)), roughnessMap: tex(cr)};
}
function woodSet(n) {
  const r = rnd(11), [ca, a] = canvas(n), [ch, h] = canvas(n);
  for (let x = 0; x < n; x++) { const w = Math.sin(x * 0.09 + Math.sin(x * 0.013) * 4) * 0.5 + 0.5, v = 0.78 + w * 0.22;
    a.fillStyle = `rgb(${132 * v + 40 | 0},${116 * v + 34 | 0},${98 * v + 26 | 0})`; a.fillRect(x, 0, 1, n); h.fillStyle = `rgb(${w * 255 | 0},0,0)`; h.fillRect(x, 0, 1, n); }
  noiseFill(a, n, r, 16); noiseFill(h, n, r, 40);
  return {map: tex(ca, true), normalMap: tex(heightToNormal(h, n, 3))};
}
function marshSet(n) {
  const r = rnd(5), [ca, a] = canvas(n), [ch, h] = canvas(n);
  a.fillStyle = '#8a8a7a'; a.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
  for (let i = 0; i < n * 24; i++) { const x = r() * n, y = r() * n, g = 120 + r() * 110; a.fillStyle = `rgba(${g | 0},${g * 1.04 | 0},${g * 0.82 | 0},.5)`; a.fillRect(x, y, 1, 2 + r() * 5);
    h.fillStyle = `rgba(255,255,255,${r() * 0.35})`; h.fillRect(x, y, 1, 3); }
  for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, rad = 4 + r() * 18; a.fillStyle = 'rgba(60,55,40,.18)'; a.beginPath(); a.arc(x, y, rad, 0, 7); a.fill(); }
  return {map: tex(ca, true), normalMap: tex(heightToNormal(h, n, 2.5))};
}
function waterNormals(n) {
  const [c, x] = canvas(n), im = x.createImageData(n, n), d = im.data, r = rnd(3), W = [];
  for (let k = 0; k < 12; k++) W.push([1 + (r() * 6 | 0), (r() * 7 | 0) - 3, r() * 6.283, 1 / (1 + k * 0.5)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (const [fx, fy, ph, am] of W) v += Math.sin((i * fx + j * fy) / n * 6.283 + ph) * am; const q = (v * 0.1 + 0.5) * 255, k = (j * n + i) * 4; d[k] = q; d[k + 1] = q; d[k + 2] = q; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); return tex(heightToNormal(x, n, 3));
}
progress(0.1, 'Mixing the titanosaur hide');
const HIDE = hideSet(T0.tex);

/* ---------------- ground: Hockomock marsh, hummocks, a firm clearing ---------------- */
const fbm = (x, z) => Math.sin(x * 0.051 + Math.sin(z * 0.033) * 1.7) * 0.5 + Math.sin(z * 0.047 - x * 0.021 + 1.3) * 0.35 + Math.sin(x * 0.13 + z * 0.11) * 0.18 + Math.sin(x * 0.31 - z * 0.27 + 2) * 0.08;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WATER_Y = -0.06;
function clearW(x, z) { const e = Math.hypot((x - 1) / 25, z / 6.2); return 1 - smooth(0.8, 1.25, e); }
function groundH(x, z) {
  const n = fbm(x, z), hum = Math.max(0, Math.sin(x * 0.42 + Math.sin(z * 0.37) * 2) * Math.sin(z * 0.39 + x * 0.05)) * 0.32;
  const marsh = -0.3 + (n * 0.5 + 0.5) * 0.42 + hum;
  const c = clearW(x, z); return marsh * (1 - c) + (0.035 + n * 0.015) * c;
}
{
  const S = 720, seg = 160, g = new THREE.PlaneGeometry(S, S, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), cMud = new THREE.Color(0x3d3526), cMoss = new THREE.Color(0x56663a), cDry = new THREE.Color(0x857a4c), cClear = new THREE.Color(0x5f6040), cc = new THREE.Color();
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = groundH(x, z); p.setY(i, y);
    const t = smooth(-0.25, 0.25, y); cc.copy(cMud).lerp(cMoss, smooth(0, 0.6, t)).lerp(cDry, smooth(0.65, 1, t)); cc.lerp(cClear, clearW(x, z) * 0.85); { const m = Math.max(0, Math.sin(x * 0.7 + Math.sin(z * 0.9) * 2) * Math.sin(z * 0.8 - x * 0.3)); cc.lerp(cMud, clearW(x, z) * m * 0.6); } col.set([cc.r, cc.g, cc.b], i * 3);
    uv.setXY(i, x / 6, z / 6); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const M = marshSet(512); const mat = new THREE.MeshStandardMaterial({map: M.map, normalMap: M.normalMap, vertexColors: true, roughness: 0.95, metalness: 0});
  const ground = new THREE.Mesh(g, mat); ground.receiveShadow = true; scene.add(ground);
  const wn = waterNormals(256); wn.repeat.set(60, 60);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: 0x15140c, roughness: 0.2, metalness: 0.0, normalMap: wn, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 0.45}));
  water.position.y = WATER_Y; water.receiveShadow = true; scene.add(water); D.water = water;
}
progress(0.25, 'Raising the swamp maples and white cedars');

/* ---------------- trees: Atlantic white cedar, red maple, snags (instanced) ---------------- */
const R = rnd(1234);
const TREES = [];
function okTree(x, z) {
  if (clearW(x, z) > 0.02) return false;
  if (z < -4 && z > -52 && Math.abs(x) < 34) return false;                 // keep the boardwalk view of the dinosaur open
  if (Math.abs(z + 10.5) < 5 && x > -40 && x < 40) return false;
  return true;
}
{
  let tries = 0; const want = Math.round(300 * T0.trees);
  while (TREES.length < want && tries++ < 20000) { const a = R() * Math.PI * 2, d = 24 + Math.pow(R(), 0.8) * 190, x = 1 + Math.cos(a) * d, z = Math.sin(a) * d * (Math.sin(a) > 0 ? 0.75 : 1.1);
    if (!okTree(x, z)) continue; const type = R() < 0.5 ? 0 : R() < 0.85 ? 1 : 2; TREES.push({x, z, h: type === 2 ? 7 + R() * 6 : 12 + R() * 4, type, s: 0.85 + R() * 0.3, rot: R() * 6.28}); }
  [[23, 6, 15.5, 1], [26.5, 2, 14.2, 0], [21, 11, 13.6, 1], [28, 9, 15.8, 0]].forEach(([x, z, h, type]) => TREES.push({x, z, h, type, s: 1, rot: R() * 6.28}));   // browse trees ahead of the head
}
{
  const trunkG = new THREE.CylinderGeometry(0.16, 0.32, 1, 7, 1).translate(0, 0.5, 0);
  const cedarG = mergeGeometries([0, 1, 2, 3, 4, 5, 6].map(i => new THREE.ConeGeometry(1.75 - i * 0.2, 2.9, 10, 1, true).scale(1, 1 / 14, 1).translate(0, (4.6 + i * 1.45) / 14, 0)));
  const blob = new THREE.IcosahedronGeometry(1, 1); { const bp = blob.attributes.position, jr = rnd(17); for (let i = 0; i < bp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(bp, i); const k = 1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.09 + Math.sin(v.z * 6.7 - v.y * 4.1) * 0.07; bp.setXYZ(i, v.x * k, v.y * k, v.z * k); } const bn = blob.attributes.normal; for (let i = 0; i < bp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(bp, i).normalize(); bn.setXYZ(i, v.x, v.y, v.z); } }
  const mapleParts = []; const rr = rnd(9); for (let i = 0; i < 9; i++) { const a = i / 8 * 6.28, d = i ? 2.0 : 0; mapleParts.push(blob.clone().scale(2.4 + rr(), 1.9 + rr() * 0.6, 2.4 + rr()).translate(Math.cos(a) * d, (i ? 9.6 + rr() * 2.2 : 11.6), Math.sin(a) * d)); }
  const mapleG = mergeGeometries(mapleParts); mapleG.scale(1 / 14, 1 / 14, 1 / 14);
  const snagG = mergeGeometries([new THREE.CylinderGeometry(0.12, 0.26, 1, 6).translate(0, 0.5, 0), new THREE.CylinderGeometry(0.03, 0.07, 0.3, 5).rotateZ(1).translate(0.12, 0.62, 0), new THREE.CylinderGeometry(0.03, 0.06, 0.25, 5).rotateZ(-1.1).translate(-0.1, 0.75, 0)]);
  const mk = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); const c = new THREE.Color();
    list.forEach((t, i) => { f(o, t, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }); m.count = list.length; m.castShadow = T0.shadows; scene.add(m); return m; };
  const barkMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 1});
  const leafMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide});
  const cedars = TREES.filter(t => t.type === 0), maples = TREES.filter(t => t.type === 1), snags = TREES.filter(t => t.type === 2);
  mk(trunkG, barkMat, TREES.filter(t => t.type !== 2), (o, t, c) => { o.position.set(t.x, groundH(t.x, t.z) - 0.2, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.s * (t.type ? 1.1 : 0.8), t.h * (t.type ? 0.68 : 0.5), t.s * (t.type ? 1.1 : 0.8)); c.setHex(t.type ? 0x6b6258 : 0x5a4636); });
  mk(cedarG, leafMat, cedars, (o, t, c) => { o.position.set(t.x, groundH(t.x, t.z) - 0.2, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.s * 0.9, t.h, t.s * 0.9); c.setHSL(0.36 + R() * 0.05, 0.3, 0.065 + R() * 0.03); });
  mk(mapleG, leafMat, maples, (o, t, c) => { o.position.set(t.x, groundH(t.x, t.z) - 0.2, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.h * t.s, t.h, t.h * t.s); if (R() < 0.22) c.setHSL(0.025 + R() * 0.03, 0.5, 0.14); else c.setHSL(0.21 + R() * 0.07, 0.36, 0.085 + R() * 0.04); });
  mk(snagG, barkMat, snags, (o, t, c) => { o.position.set(t.x, groundH(t.x, t.z) - 0.2, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.s * 1.2, t.h, t.s * 1.2); c.setHex(0x8f8a80); });
}

/* ---------------- reeds & cattails (instanced, wind-swayed in the shader) ---------------- */
const windU = {value: 0};
{
  const blades = [], rr = rnd(77);
  for (let i = 0; i < 7; i++) { const a = rr() * 6.28, h = 1.1 + rr() * 0.9, lean = 0.1 + rr() * 0.2, w = 0.035;
    const g = new THREE.BufferGeometry(); const ox = Math.cos(a) * 0.12, oz = Math.sin(a) * 0.12, lx = Math.cos(a) * lean, lz = Math.sin(a) * lean, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    g.setAttribute('position', new THREE.Float32BufferAttribute([ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + lx, h, oz + lz], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.3, 1, 0, 0.3, 1, 0, 1, 0], 3)); blades.push(g); }
  const stems = [], heads = [];
  for (let i = 0; i < 2; i++) { const x = (rr() - 0.5) * 0.2, z = (rr() - 0.5) * 0.2, h = 1.5 + rr() * 0.4; stems.push(new THREE.CylinderGeometry(0.008, 0.012, h, 4).translate(x, h / 2, z)); heads.push(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 6).translate(x, h - 0.2, z)); }
  const strip = g => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  const reedG = mergeGeometries([...blades, ...stems].map(strip)), headG = mergeGeometries(heads.map(strip));
  const sway = m => { m.onBeforeCompile = s => { s.uniforms.uWind = windU; s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;\n#else\nfloat ph = 0.0;\n#endif\nfloat kk = position.y * position.y * 0.05;\ntransformed.x += sin(uWind * 1.3 + ph) * kk;\ntransformed.z += cos(uWind * 0.9 + ph * 1.3) * kk * 0.6;'); }; return m; };
  const reedMat = sway(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide}));
  const headMat = sway(new THREE.MeshStandardMaterial({color: 0x4a2f1c, roughness: 0.95}));
  const list = []; let tries = 0;
  while (list.length < T0.reeds && tries++ < 60000) { const x = (R() - 0.5) * 260, z = (R() - 0.5) * 220, y = groundH(x, z);
    if (y > 0.06 || clearW(x, z) > 0.3) continue; if (z < -2 && z > -9 && Math.abs(x) < 30) continue;            // keep the foreground in front of the boardwalk low
    if (Math.abs(z + 10.5) < 1.6 && x > -27 && x < 29) continue; if (Math.abs(x - 1) < 4 && z < -10 && z > -46) continue;
    list.push([x, y, z]); }
  const mkR = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); const c = new THREE.Color(); const r2 = rnd(5);
    list.forEach(([x, y, z], i) => { const s = 0.75 + r2() * 0.55; o.position.set(x, Math.max(y, WATER_Y) - 0.03, z); o.rotation.set(0, r2() * 6.28, 0); o.scale.set(s, s, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.setHSL(0.15 + r2() * 0.08, 0.35 + r2() * 0.15, 0.3 + r2() * 0.12); m.setColorAt(i, c); });
    m.count = list.length; scene.add(m); return m; };
  mkR(reedG, reedMat); mkR(headG, headMat);
}
progress(0.4, 'Building the cedar boardwalk');

/* ---------------- boardwalk, overlook, plaque, scale references ---------------- */
const DECK_Y = 0.55, BW = {x0: -24, x1: 28, z: -10.5, w: 2.4}, OV = {x: 1, z: -30, w: 7, d: 6, y: 1.25}, RAMP = {x: 1, z0: -11.7, z1: -27, w: 2.0};
const WOOD = woodSet(256);
const deckMat = new THREE.MeshStandardMaterial({map: WOOD.map, normalMap: WOOD.normalMap, color: 0xa89480, roughness: 0.88});
const railMat = new THREE.MeshStandardMaterial({map: WOOD.map, color: 0x8f7e6a, roughness: 0.85});
function deckHeight(x, z) {   // walkable boardwalk height, or null off the boardwalk
  if (x >= BW.x0 && x <= BW.x1 && Math.abs(z - BW.z) <= BW.w / 2) return DECK_Y;
  if (Math.abs(x - RAMP.x) <= RAMP.w / 2 && z <= RAMP.z0 && z >= RAMP.z1) return DECK_Y + (OV.y - DECK_Y) * (RAMP.z0 - z) / (RAMP.z0 - RAMP.z1);
  if (Math.abs(x - OV.x) <= OV.w / 2 && Math.abs(z - OV.z) <= OV.d / 2) return OV.y;
  return null;
}
{
  const o = new THREE.Object3D(), pl = [];
  for (let x = BW.x0; x < BW.x1; x += 0.2) pl.push([x + 0.09, DECK_Y - 0.025, BW.z, 0.17, BW.w, 0]);
  const slope = Math.atan((OV.y - DECK_Y) / (RAMP.z0 - RAMP.z1));
  for (let z = RAMP.z0 - BW.w * 0; z > RAMP.z1; z -= 0.2) pl.push([RAMP.x, deckHeight(RAMP.x, z - 0.09) - 0.025, z - 0.09, RAMP.w, 0.17, slope]);
  for (let z = OV.z - OV.d / 2; z < OV.z + OV.d / 2; z += 0.2) pl.push([OV.x, OV.y - 0.025, z + 0.09, OV.w, 0.17, 0]);
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), deckMat, pl.length); const c = new THREE.Color(); const rr = rnd(5);
  pl.forEach(([x, y, z, sx, sz, rx], i) => { o.position.set(x, y, z); o.rotation.set(rx, 0, 0); o.scale.set(sx, 1, sz); o.updateMatrix(); planks.setMatrixAt(i, o.matrix); c.setScalar(0.85 + rr() * 0.3); planks.setColorAt(i, c); });
  planks.receiveShadow = true; planks.castShadow = T0.shadows; scene.add(planks);
  const posts = [], rails = [], railLine = (ax, az, ay, bx, bz, by) => rails.push([ax, az, ay, bx, bz, by]);
  for (const side of [-1, 1]) { const z = BW.z + side * (BW.w / 2 - 0.05);
    for (let x = BW.x0; x <= BW.x1 + 0.01; x += 2.4) { if (side < 0 && Math.abs(x - RAMP.x) < 1.3) continue; posts.push([x, z, DECK_Y, 1.05]); }
    if (side < 0) { railLine(BW.x0, z, DECK_Y, RAMP.x - 1.1, z, DECK_Y); railLine(RAMP.x + 1.1, z, DECK_Y, BW.x1, z, DECK_Y); } else railLine(BW.x0, z, DECK_Y, BW.x1, z, DECK_Y); }
  for (const sx of [-1, 1]) { const x = RAMP.x + sx * (RAMP.w / 2 - 0.05); for (let z = RAMP.z0 - 0.3; z > RAMP.z1; z -= 2.4) posts.push([x, z, deckHeight(RAMP.x, z), 1.05]);
    railLine(x, RAMP.z0 - 0.3, deckHeight(RAMP.x, RAMP.z0 - 0.3), x, RAMP.z1, OV.y); }
  const ox0 = OV.x - OV.w / 2 + 0.05, ox1 = OV.x + OV.w / 2 - 0.05, oz0 = OV.z - OV.d / 2 + 0.05, oz1 = OV.z + OV.d / 2 - 0.05;
  for (let i = 0; i <= 4; i++) { const x = ox0 + (ox1 - ox0) * i / 4; posts.push([x, oz0, OV.y, 1.05]); if (Math.abs(x - OV.x) > 1.1) posts.push([x, oz1, OV.y, 1.05]); }
  for (let i = 1; i < 3; i++) { const z = oz0 + (oz1 - oz0) * i / 3; posts.push([ox0, z, OV.y, 1.05]); posts.push([ox1, z, OV.y, 1.05]); }
  railLine(ox0, oz0, OV.y, ox1, oz0, OV.y); railLine(ox0, oz0, OV.y, ox0, oz1, OV.y); railLine(ox1, oz0, OV.y, ox1, oz1, OV.y); railLine(ox0, oz1, OV.y, OV.x - 1.05, oz1, OV.y); railLine(OV.x + 1.05, oz1, OV.y, ox1, oz1, OV.y);
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 1, 0.11).translate(0, 0.5, 0), railMat, posts.length * 2);
  let k = 0; posts.forEach(([x, z, y, h]) => { o.rotation.set(0, 0, 0); o.position.set(x, y, z); o.scale.set(1, h, 1); o.updateMatrix(); pm.setMatrixAt(k++, o.matrix);
    o.position.set(x, -0.9, z); o.scale.set(1.5, y + 0.9 - 0.05, 1.5); o.updateMatrix(); pm.setMatrixAt(k++, o.matrix); });     // pilings down into the muck
  pm.castShadow = T0.shadows; pm.receiveShadow = true; scene.add(pm);
  const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 0.12), railMat, rails.length * 2); k = 0;
  rails.forEach(([ax, az, ay, bx, bz, by]) => { for (const hh of [1.02, 0.55]) { const a = new THREE.Vector3(ax, ay + hh, az), b = new THREE.Vector3(bx, by + hh, bz), d = b.clone().sub(a), L = d.length();
    o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); o.scale.set(L, 1, 1); o.updateMatrix(); rm.setMatrixAt(k++, o.matrix); o.quaternion.identity(); } });
  rm.castShadow = T0.shadows; scene.add(rm);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BW.x1 - BW.x0, 0.22, 0.1), railMat); m.position.set((BW.x0 + BW.x1) / 2, DECK_Y - 0.16, BW.z + s * 1.0); scene.add(m); }
}
// Scale reference plaque: crisp canvas text, unlit; the face sits 1.5 cm proud of its board with polygon offset (no z-fighting)
function plaqueTexture() {
  const W = 1536, H = 900, [c, x] = canvas(W, H);
  x.fillStyle = '#10223a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e8c56a'; x.lineWidth = 14; x.strokeRect(22, 22, W - 44, H - 44);
  x.textAlign = 'center'; x.fillStyle = '#ffd770'; x.font = 'italic 700 98px Georgia, serif'; x.fillText('Argentinosaurus huinculensis', W / 2, 160);
  x.fillStyle = '#ffffff'; x.font = '700 64px "Segoe UI", Arial, sans-serif'; x.fillText('Largest Known Land Dinosaur', W / 2, 262);
  x.fillStyle = '#e8c56a'; x.fillRect(220, 305, W - 440, 5);
  x.fillStyle = '#ffffff'; x.font = '600 60px "Segoe UI", Arial, sans-serif';
  x.fillText('115 ft (35 m) long', W / 2, 400); x.fillText('24 ft (7.3 m) at the shoulder', W / 2, 482); x.fillText('~75 tons  \u00B7  Late Cretaceous, ~94 million years ago', W / 2, 564);
  x.fillStyle = '#9fe0a8'; x.font = '700 62px "Segoe UI", Arial, sans-serif'; x.fillText('You are standing at 1:1 true scale', W / 2, 680);
  x.fillStyle = '#c9d3e0'; x.font = '500 40px "Segoe UI", Arial, sans-serif'; x.fillText('Hockomock Swamp \u00B7 Raynham \u00B7 Red-and-white post = 6 ft (1.83 m)', W / 2, 790);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
}
const PLAQUE = new THREE.Group();
{
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.86, 0.06), railMat); PLAQUE.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.8), new THREE.MeshBasicMaterial({map: plaqueTexture(), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  face.position.z = 0.045; PLAQUE.add(face);
  PLAQUE.rotation.order = 'YXZ'; PLAQUE.rotation.set(-0.6, Math.PI, 0);              // faces the walk (-z), tilted up like a lectern
  PLAQUE.position.set(0.7, DECK_Y + 1.12, BW.z + BW.w / 2 - 0.3); scene.add(PLAQUE);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12).translate(0, 0.425, 0), railMat); stand.position.set(0.7, DECK_Y, BW.z + BW.w / 2 - 0.22); scene.add(stand);
}
// 6 ft (1.83 m) height posts with a label + a simple visitor figure; one on the boardwalk, one surveyor pole by the front foot, one at the overlook
function heightPost(withFigure) {
  const g = new THREE.Group(), n = 6, segH = 1.83 / n;
  const mA = new THREE.MeshStandardMaterial({color: 0xd8342c, roughness: 0.6}), mB = new THREE.MeshStandardMaterial({color: 0xf4f1e8, roughness: 0.6});
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, segH, 10), i % 2 ? mB : mA); s.position.y = segH * (i + 0.5); s.castShadow = T0.shadows; g.add(s); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({color: 0xffd770, roughness: 0.4, emissive: 0x332200})); cap.position.y = 1.86; g.add(cap);
  const [lc, lx] = canvas(256, 128); lx.fillStyle = '#10223a'; lx.fillRect(0, 0, 256, 128); lx.fillStyle = '#ffd770'; lx.font = '700 60px Arial'; lx.textAlign = 'center'; lx.fillText('6 ft', 128, 58); lx.fillStyle = '#fff'; lx.font = '600 40px Arial'; lx.fillText('1.83 m', 128, 108);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const lab = new THREE.Sprite(new THREE.SpriteMaterial({map: lt, toneMapped: false})); lab.scale.set(0.42, 0.21, 1); lab.position.set(0, 2.08, 0); g.add(lab);
  if (withFigure) {
    const fm = new THREE.MeshStandardMaterial({color: 0x2f5f9a, roughness: 0.7}), sk = new THREE.MeshStandardMaterial({color: 0xd9b48f, roughness: 0.7}), pm = new THREE.MeshStandardMaterial({color: 0x37383d, roughness: 0.8});
    const fig = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), fm); torso.position.y = 1.22; torso.scale.set(1, 1, 1.25); fig.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), sk); head.position.y = 1.72; fig.add(head);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.74, 4, 8), pm); leg.position.set(0, 0.46, s * 0.1); fig.add(leg);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.55, 4, 8), fm); arm.position.set(0, 1.13, s * 0.26); arm.rotation.x = s * 0.1; fig.add(arm); }
    fig.position.set(0.55, 0, 0); fig.rotation.y = Math.PI / 2; fig.traverse(m => { if (m.isMesh) m.castShadow = T0.shadows; }); g.add(fig);
  }
  return g;
}
const POST = heightPost(false); POST.position.set(5.0, DECK_Y, BW.z + BW.w / 2 - 0.35); scene.add(POST);
const POLE = heightPost(true); POLE.position.set(7.4, groundH(7.4, -3.4), -3.4); scene.add(POLE);

{ // overlook sign
  const [lc, x] = canvas(1024, 300); x.fillStyle = '#10223a'; x.fillRect(0, 0, 1024, 300); x.strokeStyle = '#e8c56a'; x.lineWidth = 10; x.strokeRect(12, 12, 1000, 276);
  x.textAlign = 'center'; x.fillStyle = '#ffd770'; x.font = 'italic 700 64px Georgia'; x.fillText('Hockomock Swamp Overlook', 512, 105); x.fillStyle = '#fff'; x.font = '600 44px Arial'; x.fillText('Full length: 115 ft (35 m) snout to tail', 512, 180); x.font = '600 38px Arial'; x.fillText('Red-and-white posts by the dinosaur = 6 ft (1.83 m)', 512, 245);
  const t = new THREE.CanvasTexture(lc); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.4, 0.05), railMat));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.35), new THREE.MeshBasicMaterial({map: t, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); f.rotation.y = Math.PI; f.position.z = -0.04; g.add(f);
  g.rotation.order = 'YXZ'; g.rotation.set(0.5, 0, 0); g.position.set(OV.x - 1.9, OV.y + 1.0, OV.z + OV.d / 2 - 0.2); scene.add(g);
}
progress(0.55, 'Shaping a 115-foot Argentinosaurus');

/* ---------------- the dinosaur ---------------- */
const DINO = new THREE.Group(); scene.add(DINO);
// spine control points along the body centre: x (forward, snout toward +x), y centre, ry half-height, rz half-width (metres)
const CP = [
  [-17.8, 2.1, 0.02, 0.02], [-15.6, 2.65, 0.13, 0.11], [-12.6, 3.45, 0.33, 0.28], [-9.0, 4.15, 0.62, 0.52], [-5.5, 4.65, 1.0, 0.84], [-2.5, 4.75, 1.45, 1.22],
  [0.0, 4.5, 1.78, 1.72], [2.6, 4.65, 2.68, 2.1], [5.0, 4.95, 2.4, 2.05], [7.0, 5.9, 1.9, 1.6], [8.5, 7.45, 1.32, 1.1], [10.3, 9.65, 0.98, 0.8],
  [12.2, 11.75, 0.74, 0.6], [14.0, 13.6, 0.56, 0.46], [15.3, 14.95, 0.44, 0.37], [16.25, 15.85, 0.32, 0.27], [16.6, 16.15, 0.02, 0.02]];
const cPos = new THREE.CatmullRomCurve3(CP.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.5);
const cRad = new THREE.CatmullRomCurve3(CP.map(p => new THREE.Vector3(p[2], p[3], 0)), false, 'catmullrom', 0.5);
const BONE_X = [-16.6, -15.0, -13.4, -11.8, -10.1, -8.3, -6.4, -4.5, -2.5, 0.0, 2.6, 5.0, 7.0, 8.4, 9.75, 11.1, 12.45, 13.75, 15.0, 16.0, 16.4];
const ROOT = 9, CHEST = 11, NECK0 = 12, HEADB = BONE_X.length - 1;
const NR = 220, NA = 40, ringX = [], ringC = [], ringR = [];
for (let i = 0; i <= NR; i++) { const t = i / NR; ringC.push(cPos.getPoint(t)); ringR.push(cRad.getPoint(t)); ringX.push(ringC[i].x); }
function centerAtX(x) { let i = 0; while (i < NR - 1 && ringX[i + 1] < x) i++; const a = ringC[i], b = ringC[i + 1], f = Math.min(1, Math.max(0, b.x > a.x ? (x - a.x) / (b.x - a.x) : 0)); return {c: a.clone().lerp(b, f), r: ringR[i].clone().lerp(ringR[i + 1], f)}; }
const bones = BONE_X.map(x => { const b = new THREE.Bone(); b.userData.rest = centerAtX(x).c; return b; });
bones.forEach((b, i) => { const p = i === ROOT ? null : i > ROOT ? bones[i - 1] : bones[i + 1]; b.position.copy(b.userData.rest); if (p) { b.position.sub(p.userData.rest); p.add(b); } b.name = 'spine' + i; });
const body = (() => {
  const nv = (NR + 1) * (NA + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), br = new Float32Array(nv);
  const cTop = new THREE.Color(0x4a4e3c), cSide = new THREE.Color(0x6a6450), cBelly = new THREE.Color(0x9b9079), cc = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1); let arc = 0;
  for (let i = 0; i <= NR; i++) {
    const c = ringC[i], r = ringR[i], tan = (i < NR ? ringC[i + 1].clone().sub(c) : c.clone().sub(ringC[i - 1])).normalize(); if (i) arc += c.distanceTo(ringC[i - 1]);
    const N = new THREE.Vector3(-tan.y, tan.x, 0);
    let b0 = 0; while (b0 < BONE_X.length - 1 && BONE_X[b0 + 1] < c.x) b0++; let b1 = Math.min(BONE_X.length - 1, b0 + 1), w1 = 0;
    if (c.x <= BONE_X[0]) b1 = b0 = 0; else if (c.x >= BONE_X[BONE_X.length - 1]) b0 = b1 = BONE_X.length - 1; else w1 = smooth(0, 1, (c.x - BONE_X[b0]) / (BONE_X[b1] - BONE_X[b0]));
    const breath = smooth(-1.5, 0.5, c.x) * (1 - smooth(5.5, 7.5, c.x)), mott = 0.5 + 0.5 * Math.sin(c.x * 0.9) * Math.sin(c.x * 0.37 + 1);
    for (let j = 0; j <= NA; j++) {
      const a = j / NA * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
      const y = r.x * sa * (sa < 0 ? 0.93 : 1 + 0.035 * Math.pow(sa, 12)), z = r.y * ca * (1 + 0.04 * Math.max(0, -sa));
      const k = i * (NA + 1) + j, p = c.clone().addScaledVector(N, y).addScaledVector(Z, z); pos.set([p.x, p.y, p.z], k * 3);
      const n = N.clone().multiplyScalar(sa / Math.max(r.x, 1e-3)).addScaledVector(Z, ca / Math.max(r.y, 1e-3)).normalize(); nor.set([n.x, n.y, n.z], k * 3);
      uv.set([j / NA * 12, arc / 1.1], k * 2);
      cc.copy(cSide).lerp(cTop, smooth(0.2, 0.95, sa)).lerp(cBelly, smooth(-0.15, -0.85, sa)); if (sa > 0.3) cc.multiplyScalar(0.92 + 0.12 * mott);
      col.set([cc.r, cc.g, cc.b], k * 3); si.set([b0, b1, 0, 0], k * 4); sw.set([1 - w1, w1, 0, 0], k * 4); br[k] = breath;
    }
  }
  const idx = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('breath', new THREE.BufferAttribute(br, 1));
  return g;
})();
const breathU = {value: 0};
const skinMat = new THREE.MeshStandardMaterial({map: HIDE.map, normalMap: HIDE.normalMap, roughnessMap: HIDE.roughnessMap, vertexColors: true, roughness: 0.92, metalness: 0, normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0.8});
skinMat.onBeforeCompile = s => { s.uniforms.uBreath = breathU; s.vertexShader = 'uniform float uBreath;\nattribute float breath;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * breath * uBreath;'); };
skinMat.customProgramCacheKey = () => 'dino-breath';
const limbMat = new THREE.MeshStandardMaterial({map: HIDE.map, normalMap: HIDE.normalMap, roughnessMap: HIDE.roughnessMap, vertexColors: true, roughness: 0.94, metalness: 0, normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0.8});
const bodyMesh = new THREE.SkinnedMesh(body, skinMat); bodyMesh.castShadow = true; bodyMesh.receiveShadow = true; bodyMesh.frustumCulled = false;
bodyMesh.add(bones[ROOT]); DINO.add(bodyMesh); DINO.updateMatrixWorld(true);
bodyMesh.bind(new THREE.Skeleton(bones));
// osteoderms along the back (titanosaur armour), parented to the spine bones so they ride the animation
{
  const bump = new THREE.SphereGeometry(1, 8, 6); const rr = rnd(21);
  for (let bi = 4; bi <= CHEST; bi++) { const parts = [], bx = BONE_X[bi], span = (BONE_X[bi + 1] - BONE_X[bi - 1]) / 2, rest = bones[bi].userData.rest;
    for (let q = 0; q < 8; q++) { const x = bx + (rr() - 0.5) * span, cr = centerAtX(x), side = rr() < 0.5 ? -1 : 1, a = Math.PI / 2 - side * (0.3 + rr() * 0.8);
      const sz = (0.08 + rr() * 0.09) * Math.min(1.4, 0.6 + cr.r.x * 0.35);
      const p = new THREE.Vector3(x, cr.c.y + Math.sin(a) * cr.r.x * 0.985, Math.cos(a) * cr.r.y * 0.985);
      const g = bump.clone().scale(sz, sz * 0.32, sz * 0.8); const n = new THREE.Vector3(0, Math.sin(a) / cr.r.x, Math.cos(a) / cr.r.y).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n));
      g.translate(p.x - rest.x, p.y - rest.y, p.z); parts.push(g); }
    const mg = mergeGeometries(parts); mg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(mg.attributes.position.count * 3).fill(0.17), 3));
    const m = new THREE.Mesh(mg, limbMat); m.castShadow = T0.shadows; bones[bi].add(m); }
}
// head: small titanosaur skull with retracted nostrils high on the snout, a hinged jaw and blinking eyes
const HEAD = new THREE.Group(), JAW = new THREE.Group(), EYES = [];
{
  const colorize = (g, top, bot) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(top), B = new THREE.Color(bot), t = new THREE.Color();
    let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
    for (let i = 0; i < p.count; i++) { t.copy(B).lerp(A, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const sk = new THREE.SphereGeometry(1, 36, 24), p = sk.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (x + 1) / 2;
    const X = x * 0.56 + 0.22; let Y = y * 0.27 * (1 - 0.3 * t); const Zz = z * 0.215 * (1 - 0.18 * t);
    if (y > 0) Y += 0.085 * Math.exp(-Math.pow((X - 0.3) / 0.13, 2)) * y + 0.035 * Math.exp(-Math.pow((X + 0.02) / 0.09, 2)) * y;   // nasal arch + brow
    if (y < 0) Y *= 0.7;
    p.setXYZ(i, X, Y, Zz); }
  sk.computeVertexNormals(); colorize(sk, 0x4a4e3c, 0x8a8170);
  for (let i = 0, uv = sk.attributes.uv; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.5);
  const skull = new THREE.Mesh(sk, limbMat); skull.castShadow = true; HEAD.add(skull);
  const jg = new THREE.SphereGeometry(1, 28, 14), jp = jg.attributes.position;
  for (let i = 0; i < jp.count; i++) { const x = jp.getX(i), y = jp.getY(i), z = jp.getZ(i), t = (x + 1) / 2; jp.setXYZ(i, x * 0.47 + 0.4, y * 0.085 * (1 - 0.3 * t), z * 0.18 * (1 - 0.15 * t)); }
  jg.computeVertexNormals(); colorize(jg, 0x6a6450, 0x9b9079);
  const jaw = new THREE.Mesh(jg, limbMat); jaw.position.set(0, -0.02, 0); jaw.castShadow = true; JAW.add(jaw); JAW.position.set(-0.08, -0.13, 0); HEAD.add(JAW);
  const dark = new THREE.MeshStandardMaterial({color: 0x15120e, roughness: 0.8});
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), dark); n.scale.set(1.4, 0.55, 0.8); n.position.set(0.31, 0.255, s * 0.055); n.rotation.z = -0.25; HEAD.add(n); }
  const eyeM = new THREE.MeshStandardMaterial({color: 0x120d08, roughness: 0.12, metalness: 0, envMapIntensity: 1.6});
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), eyeM); e.position.set(0.0, 0.085, s * 0.178); HEAD.add(e); EYES.push(e);
    const lg = new THREE.TorusGeometry(0.05, 0.016, 6, 16); lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lg.attributes.position.count * 3).fill(0.32), 3));
    const lid = new THREE.Mesh(lg, limbMat); lid.position.copy(e.position); lid.rotation.y = Math.PI / 2; HEAD.add(lid); }
  HEAD.position.set(-0.15, -0.02, 0); HEAD.rotation.z = -0.5; bones[HEADB].add(HEAD);
}
// legs: columnar pillars, two-bone IK (hip/shoulder -> knee/elbow -> ankle/wrist) + foot; blunt claws on the hind feet
function lathe(profile) { const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), 22);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, uv.getY(i) * 3); return g; }
function legColor(g, top, bot, yTop, yBot) { const p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(top), B = new THREE.Color(bot), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { t.copy(B).lerp(A, smooth(yBot, yTop, p.getY(i))); c.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const LEGS = [];
function makeLeg(front, side) {
  const L1 = front ? 2.15 : 2.25, L2 = front ? 1.85 : 1.8, FH = front ? 0.6 : 0.45;
  const up = front ? [[0.42, -L1], [0.55, -L1 * 0.8], [0.66, -L1 * 0.45], [0.82, -L1 * 0.12], [0.86, 0.15], [0.7, 0.55], [0.35, 0.85], [0.01, 0.92]]
                   : [[0.48, -L1], [0.6, -L1 * 0.8], [0.78, -L1 * 0.45], [0.98, -L1 * 0.1], [1.02, 0.2], [0.85, 0.65], [0.45, 0.98], [0.01, 1.05]];
  const lo = front ? [[0.01, -L2 - 0.12], [0.4, -L2 - 0.06], [0.38, -L2 * 0.7], [0.42, -L2 * 0.3], [0.47, -0.05], [0.4, 0.2], [0.01, 0.28]]
                   : [[0.01, -L2 - 0.12], [0.43, -L2 - 0.06], [0.4, -L2 * 0.7], [0.45, -L2 * 0.3], [0.52, -0.05], [0.45, 0.22], [0.01, 0.3]];
  const ft = front ? [[0.001, -FH], [0.52, -FH], [0.54, -FH * 0.85], [0.48, -FH * 0.4], [0.42, 0.0], [0.3, 0.1], [0.01, 0.12]]
                   : [[0.001, -FH], [0.62, -FH], [0.62, -FH * 0.8], [0.55, -FH * 0.35], [0.46, 0.0], [0.3, 0.12], [0.01, 0.14]];
  const mk = (prof, y0, y1, ct, cb) => { const m = new THREE.Mesh(legColor(lathe(prof), ct, cb, y1, y0), limbMat); m.castShadow = true; m.receiveShadow = true; DINO.add(m); return m; };
  const upper = mk(up, -L1, 0.8, 0x666050, 0x5d5747), lower = mk(lo, -L2, 0.2, 0x5d5747, 0x423d32), foot = mk(ft, -FH, 0.1, 0x423d32, 0x2f2b25);
  const clawM = new THREE.MeshStandardMaterial({color: 0x2a2620, roughness: 0.55});
  const nClaw = front ? 1 : 3;
  for (let k = 0; k < nClaw; k++) { const cg = new THREE.ConeGeometry(front ? 0.07 : 0.09, front ? 0.22 : 0.32, 8).rotateZ(-Math.PI / 2); const c = new THREE.Mesh(cg, clawM);
    const a = front ? 0.55 * -side : (0.1 + k * 0.3) * -side; c.position.set(Math.cos(a) * (front ? 0.5 : 0.6), -FH + 0.1, Math.sin(a) * (front ? 0.5 : 0.6)); c.rotation.order = 'YZX'; c.rotation.y = -a; c.rotation.z = -0.3; foot.add(c); }
  const leg = {front, side, L1, L2, FH, upper, lower, foot, bone: front ? CHEST : ROOT, off: front ? new THREE.Vector3(0.1, -0.55, side * 1.32) : new THREE.Vector3(0.05, -0.15, side * 1.2),
    foot0: front ? new THREE.Vector3(5.35, 0, side * 1.52) : new THREE.Vector3(-0.1, 0, side * 1.48), lift: 0, stepU: 0};
  LEGS.push(leg); return leg;
}
makeLeg(false, -1); makeLeg(true, -1); makeLeg(false, 1); makeLeg(true, 1);   // LH, LF, RH, RF: sauropod lateral-sequence footfall order
const contactM = new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
{ const [c, x] = canvas(128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); contactM.alphaMap = new THREE.CanvasTexture(c); }
LEGS.forEach(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), contactM); m.renderOrder = 2; DINO.add(m); l.contact = m; });
const bellyShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), contactM.clone()); bellyShadow.material.opacity = T0.shadows ? 0.15 : 0.42; bellyShadow.scale.set(30, 1, 6.5); bellyShadow.position.set(0, 0.07, 0); bellyShadow.renderOrder = 2; DINO.add(bellyShadow);
{ // old footprints in the mud: the trail it walked in on
  const fm = contactM.clone(); fm.opacity = 0.3; fm.color.setHex(0x1a140c); const fg = new THREE.CircleGeometry(0.55, 18).rotateX(-Math.PI / 2);
  for (let k = 1; k <= 7; k++) for (const l of LEGS) { const x = l.foot0.x - k * 3.4 - (l.front ? 0 : 0.6), z = l.foot0.z + Math.sin(k * 1.7) * 0.25; if (clearW(x, z) < 0.5) continue;
    const m = new THREE.Mesh(fg, fm); m.scale.set(l.front ? 0.85 : 1.15, 1, l.front ? 0.95 : 0.9); m.position.set(x, groundH(x, z) + 0.03, z); m.renderOrder = 1; scene.add(m); } }
D.legs = LEGS; D.bones = bones;
const _d = new THREE.Vector3(), _b = new THREE.Vector3(), _k = new THREE.Vector3();
function solveIK(H, A, L1, L2, hint) {
  _d.copy(A).sub(H); let d = _d.length(); _d.divideScalar(d || 1); d = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.001);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _b.copy(hint).addScaledVector(_d, -hint.dot(_d)).normalize(); return _k.copy(H).addScaledVector(_d, a).addScaledVector(_b, h);
}
function orient(mesh, a, b) { mesh.position.copy(a); tmpV.copy(b).sub(a).normalize(); mesh.quaternion.setFromUnitVectors(DOWN, tmpV); }

/* ---------------- swamp mist ---------------- */
const MIST = [];
{ const [c, x] = canvas(256), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const mt = new THREE.CanvasTexture(c), rr = rnd(99);
  for (let i = 0; i < 26; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: mt, color: 0xe9efe6, transparent: true, opacity: 0.2 + rr() * 0.15, depthWrite: false}));
    const a = rr() * 6.28, d = 30 + rr() * 110; m.position.set(Math.cos(a) * d, 1.2 + rr() * 2.2, Math.sin(a) * d * 0.9 + 15); if (m.position.z < -6 && m.position.z > -50 && Math.abs(m.position.x) < 32) m.position.z += 70;
    m.scale.set(26 + rr() * 26, 5 + rr() * 4, 1); m.userData.v = (rr() - 0.5) * 0.35; scene.add(m); MIST.push(m); } }
progress(0.75, 'Teaching it to breathe');

/* ---------------- animation: breathing, weight shifts & slow steps, tail counter-sway, neck browse cycle, jaw, blinks ---------------- */
const easeIO = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const NECK = []; for (let i = NECK0; i < HEADB; i++) NECK.push(i);
const POSES = {   // total neck pitch / yaw (radians) spread along the neck, plus head compensation and a base tilt
  up: {pitch: 0.0, yaw: 0.0, head: 0.0, base: 0.0},
  lookL: {pitch: 0.06, yaw: 0.6, head: -0.05, base: 0.04},             // turns toward the boardwalk on its left, where you stand
  lookR: {pitch: 0.02, yaw: -0.45, head: 0.0, base: 0.0},
  browse: {pitch: -0.62, yaw: -0.36, head: 0.45, base: -0.12}};          // sweeps down and right into the cedar / maple crowns ahead
const SEQ = [['up', 3], ['lookL', 6], ['lookL', 4], ['up', 4.5], ['browse', 6], ['browse', 7], ['lookR', 5], ['up', 4.5]];
const SEQ_T = SEQ.reduce((s, x) => s + x[1], 0);
function neckPose(t) {
  let tt = t % SEQ_T, i = 0; while (i < SEQ.length - 1 && tt > SEQ[i][1]) { tt -= SEQ[i][1]; i++; }
  const prev = POSES[SEQ[(i + SEQ.length - 1) % SEQ.length][0]], cur = POSES[SEQ[i][0]], f = easeIO(Math.min(1, tt / Math.min(SEQ[i][1], 4.5)));
  const o = {}; for (const k of Object.keys(cur)) o[k] = prev[k] + (cur[k] - prev[k]) * f; o.browsing = SEQ[i][0] === 'browse' && prev === cur; return o;
}
const GAIT_T = 10.0, LIFT_DUR = 0.2;
let simT = 0, blinkT = 3, blinkK = 0;
const _H = new THREE.Vector3(), _A = new THREE.Vector3(), HINT_F = new THREE.Vector3(-1, 0, 0), HINT_H = new THREE.Vector3(1, 0, 0);
function animate(dt) {
  simT += dt; const t = simT;
  breathU.value = 0.07 * Math.sin(t * Math.PI * 2 / 5.2);
  const g = (t % GAIT_T) / GAIT_T; let swayZ = 0, bob = 0;
  LEGS.forEach((l, i) => { const u = (g - (i * 0.25 + 0.03) + 1) % 1; l.lift = u < LIFT_DUR ? Math.sin(u / LIFT_DUR * Math.PI) : 0; l.stepU = u < LIFT_DUR ? u / LIFT_DUR : 0;
    swayZ += -l.side * (u < LIFT_DUR + 0.08 ? Math.sin(Math.min(1, u / (LIFT_DUR + 0.08)) * Math.PI) : 0) * 0.16; bob -= l.lift * 0.05; });
  const R0 = bones[ROOT]; R0.position.set(R0.userData.rest.x + Math.sin(t * 0.21) * 0.12, R0.userData.rest.y + bob + breathU.value * 0.3, swayZ);
  R0.rotation.set(swayZ * 0.05, Math.sin(t * 0.13) * 0.012, Math.sin(t * 0.21) * 0.006);
  bones[ROOT + 1].rotation.set(-swayZ * 0.03, 0, 0); bones[CHEST].rotation.set(-swayZ * 0.03, 0, 0);
  for (let i = 0; i < ROOT; i++) { const k = ROOT - 1 - i, f = (k + 1) / ROOT; bones[i].rotation.set(0, (0.018 + 0.05 * f) * Math.sin(t * 0.62 - k * 0.5) - (k === 0 ? swayZ * 0.04 : 0), 0.012 * Math.sin(t * 0.4 - k * 0.3)); }
  const P = neckPose(t), n = NECK.length; D.pose = P;
  bones[NECK0].rotation.set(0, P.yaw * 0.24, P.base + P.pitch * 0.22);
  for (let j = 1; j < n; j++) { const w = (n - j) / (n * (n - 1) / 2); bones[NECK[j]].rotation.set(0, P.yaw * 0.76 * w + Math.sin(t * 0.5 + j) * 0.004, P.pitch * 0.78 * w + Math.sin(t * 0.33 + j * 0.4) * 0.006); }
  bones[HEADB].rotation.set(0, P.browsing ? Math.sin(t * 1.7) * 0.05 : 0, P.head - P.pitch * 0.35 + Math.sin(t * 0.7) * 0.02);
  JAW.rotation.z = -(P.browsing ? 0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 4.6)) : 0.015);
  blinkT -= dt; if (blinkT < 0) { blinkK = 0.22; blinkT = 3 + Math.random() * 4; } blinkK = Math.max(0, blinkK - dt); const bl = blinkK > 0 ? 0.12 : 1; EYES.forEach(e => e.scale.set(1, bl, 1));
  DINO.updateMatrixWorld(true);
  LEGS.forEach(l => {
    _H.copy(l.off).applyMatrix4(bones[l.bone].matrixWorld); DINO.worldToLocal(_H);
    const step = l.stepU > 0 ? Math.sin(l.stepU * Math.PI) : 0;
    _A.set(l.foot0.x + step * 0.28, l.FH + l.lift * 0.42, l.foot0.z);
    const K = solveIK(_H, _A, l.L1, l.L2, l.front ? HINT_F : HINT_H).clone();
    orient(l.upper, _H, K); orient(l.lower, K, _A); l.foot.position.copy(_A); l.foot.rotation.set(0, 0, -step * 0.15);
    l.contact.position.set(l.foot0.x, 0.06, l.foot0.z); l.contact.scale.setScalar(1 - l.lift * 0.3);
  });
}
D.animate = animate;

/* ---------------- views & movement ---------------- */
const VIEWS = {
  eye: {p: [3.4, -10.85], look: [7.4, 5.6, 0.0], name: 'Eye level beside the front leg'},
  wide: {p: [OV.x - 0.2, OV.z - 1.6], look: [-0.5, 5.4, 0], name: 'Full length from the overlook'}};
let view = /wide|overlook|full/.test(String(QS.get('spot') || QS.get('view') || '')) ? 'wide' : 'eye';
function setView(v) {
  view = VIEWS[v] ? v : 'eye'; const V = VIEWS[view], portrait = innerWidth / innerHeight < 0.9;
  camera.fov = view === 'wide' ? (portrait ? 100 : 57) : (portrait ? 86 : 72); camera.updateProjectionMatrix();
  const pz = view === 'wide' && portrait ? OV.z - OV.d / 2 + 0.35 : V.p[1], look = view === 'wide' && portrait ? [-0.5, 6.8, 0] : V.look;
  const y0 = deckHeight(V.p[0], pz); player.position.set(V.p[0], y0 != null ? y0 : groundH(V.p[0], pz), pz); player.rotation.set(0, 0, 0);
  const d = new THREE.Vector3(...look).sub(new THREE.Vector3(V.p[0], player.position.y + EYE, pz));
  yaw = Math.atan2(-d.x, -d.z); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (portrait && view === 'eye') { yaw += 0.12; pitch += 0.08; }
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  D.view = view; try { history.replaceState(null, '', location.pathname + '?spot=' + (view === 'wide' ? 'dinosaur-wide' : 'dinosaur')); } catch (e) {}
}
D.setView = setView;
const keys = {};
addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = true; if (e.code === 'Digit1') setView('eye'); if (e.code === 'Digit2') setView('wide'); });
addEventListener('keyup', e => { keys[e.code] = false; });
const cv = renderer.domElement; let drag = null; const joy = {id: null, x: 0, y: 0};
cv.addEventListener('pointerdown', e => { drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  const s = e.pointerType === 'touch' ? 0.0055 : 0.0042; yaw -= dx * s; pitch = THREE.MathUtils.clamp(pitch - dy * s, -1.3, 1.3); });
cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
const J = $('joy'); if (J) { const JK = J.firstElementChild;
  const joyMove = e => { const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; JK.style.transform = `translate(${x * 35}px,${y * 35}px)`; };
  J.addEventListener('pointerdown', e => { e.stopPropagation(); joy.id = e.pointerId; J.setPointerCapture(e.pointerId); joyMove(e); });
  J.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyMove(e); });
  const joyEnd = e => { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; JK.style.transform = ''; }; J.addEventListener('pointerup', joyEnd); J.addEventListener('pointercancel', joyEnd); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
function surfaceAt(x, z) { const d = deckHeight(x, z); return d != null ? d : Math.max(groundH(x, z), WATER_Y - 0.25); }
function blocked(x, z) { for (const l of LEGS) if (Math.hypot(x - l.foot0.x, z - l.foot0.z) < 1.0) return true; return Math.hypot(x, z) > 240; }
function tryMove(dx, dz) {   // free walking, but the boardwalk rails keep you on the boardwalk (step off only at its ends)
  const x = player.position.x, z = player.position.z, nx = x + dx, nz = z + dz, onDeck = deckHeight(x, z) != null;
  const ok = (px, pz) => !blocked(px, pz) && (!onDeck || deckHeight(px, pz) != null || (px < BW.x0 || px > BW.x1));
  if (ok(nx, nz)) { player.position.x = nx; player.position.z = nz; } else if (ok(nx, z)) player.position.x = nx; else if (ok(x, nz)) player.position.z = nz;
}
function movePlayer(dt) {
  let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1;
  if (keys.ArrowLeft) yaw += dt * 1.6; if (keys.ArrowRight) yaw -= dt * 1.6; f -= joy.y; s += joy.x;
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 5 : 2.4) * dt;
  if (f || s) { const fx = -Math.sin(yaw), fz = -Math.cos(yaw); tryMove((fx * f - fz * s) * sp, (fz * f + fx * s) * sp); }
  const y = surfaceAt(player.position.x, player.position.z); player.position.y += (y - player.position.y) * Math.min(1, dt * 10);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}
let xrTurnCool = 0;
for (let i = 0; i < 2; i++) { const c = renderer.xr.getController(i); c.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -2)]), new THREE.LineBasicMaterial({color: 0xffd770, transparent: true, opacity: 0.5})));
  c.addEventListener('squeeze', () => setView(view === 'eye' ? 'wide' : 'eye')); player.add(c); }
async function startXR() { try { const s = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']}); renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(s); } catch (e) { console.warn('XR', e); } }
renderer.xr.addEventListener('sessionstart', () => { camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); player.rotation.set(0, yaw, 0); try { renderer.xr.setFoveation(1); } catch (e) {} document.querySelectorAll('.hud').forEach(h => h.style.visibility = 'hidden'); });
renderer.xr.addEventListener('sessionend', () => { camera.position.set(0, EYE, 0); player.rotation.set(0, 0, 0); document.querySelectorAll('.hud').forEach(h => h.style.visibility = ''); });
if (navigator.xr) { navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok || !$('right')) return; const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Enter VR'; b.onclick = ev => { ev.stopPropagation(); startXR(); }; $('right').prepend(b); }).catch(() => {});
  navigator.xr.addEventListener('sessiongranted', () => startXR()); }
function xrInput(dt) {
  const s = renderer.xr.getSession(); if (!s) return; let mx = 0, mz = 0, turn = 0;
  for (const src of s.inputSources) { const gp = src.gamepad; if (!gp || gp.axes.length < 4) continue; if (src.handedness === 'left') { mx = gp.axes[2]; mz = gp.axes[3]; } else if (src.handedness === 'right') turn = gp.axes[2]; }
  if (Math.abs(turn) > 0.7 && xrTurnCool <= 0) { player.rotation.y -= Math.sign(turn) * Math.PI / 6; xrTurnCool = 0.35; } xrTurnCool -= dt;
  if (Math.hypot(mx, mz) > 0.15) { renderer.xr.getCamera().getWorldDirection(tmpV); tmpV.y = 0; tmpV.normalize(); const rgt = tmpV2.set(-tmpV.z, 0, tmpV.x); tryMove((tmpV.x * -mz + rgt.x * mx) * 2.2 * dt, (tmpV.z * -mz + rgt.z * mx) * 2.2 * dt); }
  player.position.y = surfaceAt(player.position.x, player.position.z);
}

/* ---------------- quality tiers (shared with the main world via localStorage fpGfxTier) ---------------- */
function applyTier(t) { if (!TIERS[t]) return; tierName = t; D.tier = t; lsSet(TIER_KEY, t); const T = TIERS[t];
  if (!renderer.xr.isPresenting) { renderer.setPixelRatio(T.pr); renderer.setSize(innerWidth, innerHeight); }
  if (renderer.shadowMap.enabled !== T.shadows) { renderer.shadowMap.enabled = T.shadows; sun.castShadow = T.shadows; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }
  bellyShadow.material.opacity = T.shadows ? 0.15 : 0.42;
  const b = $('qbtn'); if (b) b.textContent = 'Quality: ' + t[0].toUpperCase() + t.slice(1); }
D.setTier = applyTier;
if ($('qbtn')) { $('qbtn').addEventListener('click', ev => { ev.stopPropagation(); const o = ['ultra', 'high', 'balanced', 'light']; applyTier(o[(o.indexOf(tierName) + 1) % 4]); }); $('qbtn').textContent = 'Quality: ' + tierName[0].toUpperCase() + tierName.slice(1); }
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); setView(b.dataset.view); }));

/* ---------------- frame loop ---------------- */
const clock = new THREE.Clock(); let frames = 0, fpsAcc = 0, fpsN = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); frames++; fpsAcc += dt; fpsN++; if (fpsAcc > 1) { D.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
  if (!D.frozen) animate(dt); windU.value += dt;
  if (renderer.xr.isPresenting) xrInput(dt); else movePlayer(dt);
  for (const m of MIST) { m.position.x += m.userData.v * dt; if (m.position.x > 150) m.position.x = -150; else if (m.position.x < -150) m.position.x = 150; }
  D.water.material.normalMap.offset.set(simT * 0.004, simT * 0.0025);
  renderer.render(scene, camera); D.frames = frames;
  if (frames === 3 && !D.ready) { D.ready = true; const l = $('load'); if (l) { l.classList.add('off'); setTimeout(() => { l.style.display = 'none'; }, 700); } }
}
D.state = () => { const h = new THREE.Vector3(); HEAD.getWorldPosition(h);
  return {ready: D.ready, frames, simT: +simT.toFixed(2), view, tier: tierName, fps: D.fps, shadows: renderer.shadowMap.enabled, head: h.toArray().map(v => +v.toFixed(2)),
    feetY: LEGS.map(l => +(l.foot.position.y - l.FH).toFixed(3)), pose: D.pose && {pitch: +D.pose.pitch.toFixed(3), yaw: +D.pose.yaw.toFixed(3)}, breath: +breathU.value.toFixed(3),
    calls: renderer.info.render.calls, tris: renderer.info.render.triangles, player: player.position.toArray().map(v => +v.toFixed(2))}; };
D.bounds = () => { const b = new THREE.Box3(), p = new THREE.Vector3(), pos = body.attributes.position; bodyMesh.skeleton.update();
  for (let i = 0; i < pos.count; i += 3) { bodyMesh.getVertexPosition(i, p); b.expandByPoint(p.applyMatrix4(bodyMesh.matrixWorld)); }
  LEGS.forEach(l => b.expandByPoint(tmpV.copy(l.foot.position).setY(l.foot.position.y - l.FH))); HEAD.localToWorld(tmpV.set(0.78, 0, 0)); b.expandByPoint(tmpV);
  return {min: b.min.toArray().map(v => +v.toFixed(2)), max: b.max.toArray().map(v => +v.toFixed(2))}; };
window.addEventListener('error', e => D.errors.push(String(e.message)));
setView(view); animate(0.016);
progress(0.92, 'Opening Hockomock Swamp');
const go = () => renderer.setAnimationLoop(frame);
if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(go, go); else go();
