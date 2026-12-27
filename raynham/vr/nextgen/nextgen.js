/* Next-Gen Living Promenade (demo) - Raynham, Dec 2026.
   A self-contained, on-demand showcase (nothing here loads with the main world): rigged, motion-animated people with walk/idle
   blending, eye contact and audio-driven lip-sync; golden-hour PBR lighting from a PMREM sky environment, soft sun shadows,
   reflective water; HRTF spatial voices and lakeside ambience; Graphics Quality tiers shared with the main world (localStorage fpGfxTier).
   Public and family-friendly. Models: three.js example rigs (Mixamo "Michelle", Ready Player Me sample, Mixamo X Bot clips retargeted
   at load), storks/flamingo by mirada.com (three.js examples). Hosted locally under /raynham/vr/models/nextgen/. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {Water} from 'three/addons/objects/Water.js';

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const UA = navigator.userAgent || '';
const QUEST = /OculusBrowser|Quest|Pico|Wolvic/i.test(UA) || QS.get('quest') === '1';
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const PHONE = !QUEST && (/iPhone|iPod|Android.+Mobile|Windows Phone|webOS|BlackBerry|Opera Mini|IEMobile/i.test(UA) || (Math.min(screen.width || 9999, innerWidth) <= 768 && TOUCH && !/Macintosh|Windows NT|X11|CrOS/i.test(UA)));
const TIER_KEY = 'fpGfxTier';
const AUTO = PHONE ? 'light' : QUEST ? 'balanced' : 'high';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const DPR = window.devicePixelRatio || 1;
const TIERS = {
  ultra: {pr: Math.min(DPR, 2), shadows: true, shadow: 2048, water: 'reflect', wres: 1024, motes: 420, trees: 1, lights: 4},
  high: {pr: Math.min(DPR, 1.5), shadows: true, shadow: 1024, water: 'reflect', wres: 512, motes: 260, trees: 1, lights: 4},
  balanced: {pr: Math.min(DPR, 1.25), shadows: false, shadow: 0, water: 'pbr', wres: 0, motes: 140, trees: 0.75, lights: 2},
  light: {pr: Math.min(DPR, 1), shadows: false, shadow: 0, water: 'pbr', wres: 0, motes: 60, trees: 0.5, lights: 0}};
let tierName = (QS.get('tier') || lsGet(TIER_KEY) || AUTO).toLowerCase(); if (!TIERS[tierName]) tierName = AUTO;
const NG = window.FP_NEXTGEN = {ready: false, tier: tierName, auto: AUTO, device: QUEST ? 'quest' : PHONE ? 'phone' : 'desktop', errors: [], chars: [], prompt: null};
if (TOUCH) document.body.classList.add('touch');

const progress = (p, msg) => { const b = document.querySelector('#bar i'); if (b) b.style.width = Math.round(p * 100) + '%'; if (msg && $('lmsg')) $('lmsg').textContent = msg; };
function fail(msg) { $('load').style.display = 'none'; $('errmsg').textContent = msg; $('err').style.display = 'flex'; }

/* ---------------- renderer, scene, camera ---------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({antialias: tierName !== 'light' || QUEST, powerPreference: 'high-performance'});
} catch (e) { fail('WebGL could not start on this device (' + (e.message || e) + ').'); throw e; }
renderer.setPixelRatio(TIERS[tierName].pr);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.6;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xd9a676);
scene.fog = new THREE.FogExp2(FOG, 0.0034);
const camera = new THREE.PerspectiveCamera(PHONE ? 70 : 62, innerWidth / innerHeight, 0.1, 15000);
const player = new THREE.Group(); player.add(camera); scene.add(player);
const EYE = 1.65; camera.position.set(0, EYE, 0);
let yaw = PHONE ? 0.16 : 0.72, pitch = PHONE ? -0.1 : -0.05;
player.position.set(-12, 0, 8.6);

/* ---------------- sky, sun, PMREM environment ---------------- */
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 5.5), Math.PI + 0.42);
const sky = new Sky(); sky.scale.setScalar(12000);
const su = sky.material.uniforms;
su.turbidity.value = 10; su.rayleigh.value = 3.2; su.mieCoefficient.value = 0.0075; su.mieDirectionalG.value = 0.86; su.sunPosition.value.copy(sunDir);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
{ const sScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(1000); s2.material.uniforms.turbidity.value = su.turbidity.value;
  ['rayleigh', 'mieCoefficient', 'mieDirectionalG'].forEach(k => s2.material.uniforms[k].value = su[k].value); s2.material.uniforms.sunPosition.value.copy(sunDir);
  sScene.add(s2); scene.environment = pmrem.fromScene(sScene, 0, 0.1, 2000).texture; s2.geometry.dispose(); s2.material.dispose(); }
const sun = new THREE.DirectionalLight(0xffc483, 3.4); sun.position.copy(sunDir).multiplyScalar(60); scene.add(sun); scene.add(sun.target);
sun.shadow.camera.left = -26; sun.shadow.camera.right = 26; sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26; sun.shadow.camera.near = 1; sun.shadow.camera.far = 160;
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
const hemi = new THREE.HemisphereLight(0xbcd2ff, 0x5a4a32, 0.35); scene.add(hemi);
NG.envActive = () => !!scene.environment;

/* ---------------- procedural PBR textures ---------------- */
const TEX = TIERS[tierName].pr > 1.2 || tierName === 'ultra' ? 1024 : 512;
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', {willReadFrequently: true})]; }
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function heightToNormal(hctx, n, strength) {
  const src = hctx.getImageData(0, 0, n, n).data, [c, x] = canvas(n), out = x.createImageData(n, n), d = out.data;
  const h = (i, j) => src[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * strength, dy = (h(i, j + 1) - h(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255; }
  x.putImageData(out, 0, 0); return c;
}
function tex(c, rep, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function noiseFill(ctx, n, r, amt, base) { const im = ctx.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * amt; d[i] = Math.max(0, Math.min(255, d[i] + v)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v)); } ctx.putImageData(im, 0, 0); }
function paverSet(n) { // granite running-bond pavers: albedo, height->normal, roughness
  const r = rnd(7), [ca, a] = canvas(n), [ch, h] = canvas(n), [cr, ro] = canvas(n);
  a.fillStyle = '#6d6458'; a.fillRect(0, 0, n, n); h.fillStyle = '#000'; h.fillRect(0, 0, n, n); ro.fillStyle = '#f0f0f0'; ro.fillRect(0, 0, n, n);
  const rows = 4, rh = n / rows, g = Math.max(2, n / 160);
  for (let y = 0; y < rows; y++) { const cols = 3, cw = n / cols, off = (y % 2) * cw / 2;
    for (let x = -1; x <= cols; x++) { const x0 = x * cw + off, base = 150 + r() * 40, warm = r() * 18;
      a.fillStyle = `rgb(${base + warm | 0},${base + warm * 0.55 - 6 | 0},${base - 18 | 0})`; a.fillRect(x0 + g, y * rh + g, cw - 2 * g, rh - 2 * g);
      h.fillStyle = `rgb(${200 + r() * 40 | 0},0,0)`; h.fillRect(x0 + g, y * rh + g, cw - 2 * g, rh - 2 * g);
      const rv = 120 + r() * 70 | 0; ro.fillStyle = `rgb(${rv},${rv},${rv})`; ro.fillRect(x0 + g, y * rh + g, cw - 2 * g, rh - 2 * g); } }
  noiseFill(a, n, r, 26); noiseFill(h, n, r, 30); noiseFill(ro, n, r, 30);
  for (let i = 0; i < n * 2; i++) { a.fillStyle = r() < 0.5 ? 'rgba(40,36,30,.25)' : 'rgba(235,225,205,.22)'; a.fillRect(r() * n, r() * n, 1.5, 1.5); }
  return {map: tex(ca, [1, 1], true), normalMap: tex(heightToNormal(h, n, 6), [1, 1]), roughnessMap: tex(cr, [1, 1])};
}
function woodSet(n) {
  const r = rnd(11), [ca, a] = canvas(n), [ch, h] = canvas(n);
  for (let x = 0; x < n; x++) { const w = Math.sin(x * 0.09 + Math.sin(x * 0.013) * 4) * 0.5 + 0.5, v = 0.75 + w * 0.25;
    a.fillStyle = `rgb(${120 * v + 20 | 0},${74 * v + 8 | 0},${40 * v | 0})`; a.fillRect(x, 0, 1, n); h.fillStyle = `rgb(${w * 255 | 0},0,0)`; h.fillRect(x, 0, 1, n); }
  noiseFill(a, n, r, 16); noiseFill(h, n, r, 40);
  return {map: tex(ca, [1, 1], true), normalMap: tex(heightToNormal(h, n, 3), [1, 1])};
}
function grassSet(n) {
  const r = rnd(5), [ca, a] = canvas(n), [ch, h] = canvas(n);
  a.fillStyle = '#4f6a2f'; a.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
  for (let i = 0; i < n * 30; i++) { const x = r() * n, y = r() * n, g = 70 + r() * 70; a.fillStyle = `rgba(${g * 0.75 | 0},${g + 20 | 0},${g * 0.35 | 0},.55)`; a.fillRect(x, y, 1, 2 + r() * 4);
    h.fillStyle = `rgba(255,255,255,${r() * 0.4})`; h.fillRect(x, y, 1, 3); }
  return {map: tex(ca, [1, 1], true), normalMap: tex(heightToNormal(h, n, 2.5), [1, 1])};
}
function waterNormals(n) { // tiling sum-of-sines ripple height -> normal
  const [c, x] = canvas(n), im = x.createImageData(n, n), d = im.data, r = rnd(3), W = [];
  for (let k = 0; k < 14; k++) W.push([1 + (r() * 7 | 0), (r() * 7 | 0) - 3, r() * 6.283, 1 / (1 + k * 0.45)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (const [fx, fy, ph, am] of W) v += Math.sin((i * fx + j * fy) / n * 6.283 + ph) * am; const q = (v * 0.11 + 0.5) * 255, k = (j * n + i) * 4; d[k] = q; d[k + 1] = q; d[k + 2] = q; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); return tex(heightToNormal(x, n, 5), [1, 1]);
}
progress(0.12, 'Laying the granite promenade');

/* ---------------- the promenade ---------------- */
const STATIC = new THREE.Group(); scene.add(STATIC);
const X0 = -60, X1 = 60, LEN = X1 - X0;
const pav = paverSet(TEX); [pav.map, pav.normalMap, pav.roughnessMap].forEach(t => t.repeat.set(LEN / 2.4, 6 / 2.4));
const paverMat = new THREE.MeshStandardMaterial({map: pav.map, normalMap: pav.normalMap, roughnessMap: pav.roughnessMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.7});
const prom = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 6.4), paverMat); prom.rotation.x = -Math.PI / 2; prom.position.set(0, 0, 3.0); prom.receiveShadow = true; STATIC.add(prom);
// granite seawall face down to the water
const wallMat = new THREE.MeshStandardMaterial({color: 0x8c8274, roughness: 0.85, normalMap: pav.normalMap.clone(), envMapIntensity: 0.6});
wallMat.normalMap.repeat.set(LEN / 1.2, 1); const wall = new THREE.Mesh(new THREE.BoxGeometry(LEN, 1.6, 0.6), wallMat); wall.position.set(0, -0.8, -0.32); wall.receiveShadow = true; STATIC.add(wall);
const cope = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.12, 0.7), new THREE.MeshStandardMaterial({color: 0xb8ac98, roughness: 0.55, envMapIntensity: 0.8})); cope.position.set(0, 0.06, -0.28); cope.castShadow = cope.receiveShadow = true; STATIC.add(cope);
// timber railing (instanced posts + rails)
const wood = woodSet(TEX / 2); wood.map.repeat.set(1, 8); wood.normalMap.repeat.set(1, 8);
const woodMat = new THREE.MeshStandardMaterial({map: wood.map, normalMap: wood.normalMap, roughness: 0.55, metalness: 0, envMapIntensity: 0.9});
const brass = new THREE.MeshStandardMaterial({color: 0x9a7b46, metalness: 1, roughness: 0.32});
{ const n = Math.floor(LEN / 2.4) + 1, post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), woodMat, n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.makeTranslation(X0 + i * 2.4, 0.6, -0.35); post.setMatrixAt(i, m); } post.castShadow = post.receiveShadow = true; STATIC.add(post);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.09, 0.16), woodMat); rail.position.set(0, 1.12, -0.35); rail.castShadow = rail.receiveShadow = true; STATIC.add(rail);
  const rail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, LEN, 8), brass); rail2.rotation.z = Math.PI / 2; rail2.position.set(0, 0.62, -0.35); STATIC.add(rail2); }
// grass bank behind the promenade, and a planting strip
const gr = grassSet(TEX / 2); gr.map.repeat.set(70, 25); gr.normalMap.repeat.set(70, 25);
const grassMat = new THREE.MeshStandardMaterial({map: gr.map, normalMap: gr.normalMap, roughness: 0.95, envMapIntensity: 0.5});
const bankGeo = new THREE.PlaneGeometry(260, 90, 64, 24); bankGeo.rotateX(-Math.PI / 2);
{ const p = bankGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 51.2; p.setY(i, z < 8 ? 0 : Math.pow((z - 8) / 40, 1.6) * 7 + Math.sin(p.getX(i) * 0.05) * 0.6 * Math.min(1, (z - 8) / 10)); } bankGeo.computeVertexNormals(); }
const bank = new THREE.Mesh(bankGeo, grassMat); bank.position.set(0, -0.02, 51.2); bank.receiveShadow = true; STATIC.add(bank);
const curb = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.14, 0.2), new THREE.MeshStandardMaterial({color: 0xa49884, roughness: 0.7})); curb.position.set(0, 0.07, 6.25); curb.receiveShadow = curb.castShadow = true; STATIC.add(curb);

/* lanterns and benches */
const LANTERNS = [];
const lampGlass = new THREE.MeshStandardMaterial({color: 0xffe2a8, emissive: 0xffb45c, emissiveIntensity: 2.6, roughness: 0.2});
const iron = new THREE.MeshStandardMaterial({color: 0x23201c, metalness: 0.9, roughness: 0.42});
const glowTex = (() => { const [c, x] = canvas(128), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(0.25, 'rgba(255,170,90,.45)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glowMat = new THREE.SpriteMaterial({map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75, fog: true});
for (let x = X0 + 6; x <= X1 - 4; x += 12) {
  const g = new THREE.Group(); g.position.set(x, 0, 5.75);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.1, 10), iron); pole.position.y = 1.55; pole.castShadow = true; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.35, 10), iron); base.position.y = 0.17; g.add(base);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.42, 6, 1, true), iron); cage.position.y = 3.3; g.add(cage);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.095, 0.36, 6), lampGlass); glass.position.y = 3.3; g.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 6), iron); cap.position.y = 3.6; g.add(cap);
  const sp = new THREE.Sprite(glowMat); sp.scale.setScalar(1.6); sp.position.y = 3.3; g.add(sp);
  STATIC.add(g); LANTERNS.push(new THREE.Vector3(x, 3.25, 5.75));
  if ((x - X0) % 24 === 6 + 12) { // bench between lanterns
    const b = new THREE.Group(); b.position.set(x + 6, 0, 5.55);
    for (let k = 0; k < 4; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.09), woodMat); sl.position.set(0, 0.46, -0.16 + k * 0.1); sl.castShadow = true; b.add(sl); }
    for (let k = 0; k < 3; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.09, 0.035), woodMat); sl.position.set(0, 0.62 + k * 0.12, 0.2); sl.rotation.x = -0.18; sl.castShadow = true; b.add(sl); }
    for (const sx of [-0.8, 0.8]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.48), iron); leg.position.set(sx, 0.23, 0); leg.castShadow = true; b.add(leg); }
    STATIC.add(b); }
}
const PL = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb066, 6, 11, 2); l.visible = false; scene.add(l); PL.push(l); }

/* trees (instanced trunks + foliage clusters) on the bank and the far shore */
function trees(count, zMin, zMax, xSpread, hMin, hMax, seed, dark) {
  const r = rnd(seed), trunkG = new THREE.CylinderGeometry(0.16, 0.28, 1, 7); trunkG.translate(0, 0.5, 0);
  const folG = new THREE.IcosahedronGeometry(1, 2); { const p = folG.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (Math.sin(v.x * 5.1) * Math.cos(v.y * 4.3) * Math.sin(v.z * 3.7)) * 0.16; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } folG.computeVertexNormals(); }
  const trunkM = new THREE.MeshStandardMaterial({color: 0x4a3626, roughness: 0.9});
  const folM = new THREE.MeshStandardMaterial({color: dark ? 0x2f4426 : 0x4d6b2c, roughness: 0.85, envMapIntensity: 0.6});
  const T = new THREE.InstancedMesh(trunkG, trunkM, count), F = new THREE.InstancedMesh(folG, folM, count * 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < count; i++) { const x = (r() - 0.5) * xSpread, z = zMin + r() * (zMax - zMin), h = hMin + r() * (hMax - hMin), y = z > 8 ? Math.pow(Math.max(0, z - 8) / 40, 1.6) * 7 : 0;
    m.compose(p.set(x, y - 0.3, z), q.identity(), s.set(1 + h * 0.03, h * 0.62, 1 + h * 0.03)); T.setMatrixAt(i, m);
    for (let k = 0; k < 3; k++) { const rr = h * (0.26 - k * 0.04); m.compose(p.set(x + (r() - 0.5) * rr * 0.8, y + h * (0.6 + k * 0.17), z + (r() - 0.5) * rr * 0.8), q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), s.set(rr, rr * (0.8 + r() * 0.3), rr)); F.setMatrixAt(i * 3 + k, m);
      F.setColorAt(i * 3 + k, col.setHSL(0.22 + r() * 0.06, 0.45, (dark ? 0.16 : 0.24) + r() * 0.08)); } }
  T.castShadow = F.castShadow = !dark; T.receiveShadow = F.receiveShadow = true; STATIC.add(T, F); return [T, F];
}
const tq = TIERS[tierName].trees;
trees(Math.round(46 * tq), 11, 48, 150, 7, 13, 21, false);
trees(Math.round(220 * tq), -190, -165, 700, 9, 18, 33, true);
{ const fs = new THREE.Mesh(new THREE.PlaneGeometry(900, 70), new THREE.MeshStandardMaterial({color: 0x3d5230, roughness: 1})); fs.rotation.x = -Math.PI / 2; fs.position.set(0, -0.4, -185); STATIC.add(fs); }

/* round temple on its island across the water (golden-hour silhouette and reflection) */
{ const T = new THREE.Group(); T.position.set(-18, 0, -78);
  const marble = new THREE.MeshStandardMaterial({color: 0xeee6d6, roughness: 0.42, metalness: 0, envMapIntensity: 1});
  const island = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), grassMat); island.scale.set(22, 2.2, 16); island.position.y = -1.2; island.receiveShadow = true; T.add(island);
  const steps = [[8.2, 0.35], [7.6, 0.35], [7.0, 0.35]]; let y = 0.4; steps.forEach(([r, h]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), marble); s.position.y = y + h / 2; y += h; s.castShadow = s.receiveShadow = true; T.add(s); });
  const N = 18, colG = new THREE.CylinderGeometry(0.34, 0.4, 7.2, 16), cols = new THREE.InstancedMesh(colG, marble, N), m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; m.makeTranslation(Math.cos(a) * 6.2, y + 3.6, Math.sin(a) * 6.2); cols.setMatrixAt(i, m); } cols.castShadow = true; T.add(cols);
  const cella = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 7.2, 40), new THREE.MeshStandardMaterial({color: 0xe0d3bb, roughness: 0.6})); cella.position.y = y + 3.6; T.add(cella);
  const ent = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 1.1, 48), marble); ent.position.y = y + 7.75; T.add(ent);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.6, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: 0x7fa58e, metalness: 0.75, roughness: 0.35, envMapIntensity: 1.2}));
  dome.scale.y = 0.55; dome.position.y = y + 8.3; T.add(dome);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 8), brass); fin.position.y = y + 12.1; T.add(fin);
  const fire = new THREE.PointLight(0xff9a40, 30, 30, 2); fire.position.set(0, y + 2, 0); T.add(fire);
  STATIC.add(T); }

/* ---------------- water ---------------- */
const wN = waterNormals(256);
let waterR = null, waterP = null;
function makeWaterReflect(res) {
  if (waterR) return waterR;
  const geo = new THREE.PlaneGeometry(1400, 600);
  waterR = new Water(geo, {textureWidth: res, textureHeight: res, waterNormals: wN, sunDirection: sunDir.clone(), sunColor: 0xffd9a8, waterColor: 0x0b3442, distortionScale: 2.4, fog: true});
  waterR.rotation.x = -Math.PI / 2; waterR.position.set(0, -0.62, -300.6); waterR.material.uniforms.size.value = 2.2; scene.add(waterR); return waterR;
}
function makeWaterPBR() {
  if (waterP) return waterP;
  const n = wN.clone(); n.repeat.set(160, 70);
  const mat = new THREE.MeshStandardMaterial({color: 0x123c49, roughness: 0.06, metalness: 0.15, normalMap: n, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.25});
  waterP = new THREE.Mesh(new THREE.PlaneGeometry(1400, 600), mat); waterP.rotation.x = -Math.PI / 2; waterP.position.set(0, -0.62, -300.6); waterP.receiveShadow = true; scene.add(waterP); return waterP;
}

/* ---------------- sun motes / fireflies ---------------- */
const MOTE_MAX = 420;
const motes = (() => { const g = new THREE.BufferGeometry(), p = new Float32Array(MOTE_MAX * 3), s = new Float32Array(MOTE_MAX), r = rnd(9);
  for (let i = 0; i < MOTE_MAX; i++) { p[i * 3] = (r() - 0.5) * 70; p[i * 3 + 1] = 0.4 + r() * 4.5; p[i * 3 + 2] = -6 + r() * 20; s[i] = r() * 100; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: DPR}},
    vertexShader: 'attribute float seed;uniform float t;uniform float px;varying float a;void main(){vec3 p=position;p.x+=sin(t*.21+seed)*1.6;p.y+=sin(t*.37+seed*1.7)*.5;p.z+=cos(t*.17+seed*.6)*1.2;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;a=.35+.65*pow(.5+.5*sin(t*1.9+seed*3.1),3.);gl_PointSize=px*(22./-mv.z);}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,0.,d);gl_FragColor=vec4(1.,.82,.48,1.)*g*g*a;}'});
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return pts; })();

/* ---------------- quality tiers ---------------- */
const shadowCasters = [];
function applyTier(name, save) {
  if (!TIERS[name]) return; const T = TIERS[name]; tierName = NG.tier = name; if (save) lsSet(TIER_KEY, name);
  if (!renderer.xr.isPresenting) { renderer.setPixelRatio(T.pr); renderer.setSize(innerWidth, innerHeight); }
  const sh = T.shadows; if (renderer.shadowMap.enabled !== sh || (sh && sun.shadow.mapSize.x !== T.shadow)) {
    renderer.shadowMap.enabled = sh; sun.castShadow = sh;
    if (sh) { sun.shadow.mapSize.set(T.shadow, T.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  if (T.water === 'reflect') { const w = makeWaterReflect(T.wres); w.visible = true; if (waterP) waterP.visible = false; }
  else { makeWaterPBR().visible = true; if (waterR) waterR.visible = false; }
  motes.geometry.setDrawRange(0, T.motes);
  PL.forEach((l, i) => l.userData.on = i < T.lights);
  document.querySelectorAll('#tiers button').forEach(b => b.classList.toggle('on', b.dataset.t === name));
  $('tiernote').textContent = (name === AUTO ? 'Recommended for this ' : 'Auto-pick for this ') + NG.device + ': ' + AUTO[0].toUpperCase() + AUTO.slice(1) + '. Saved for the whole Raynham world.';
}
NG.setTier = n => applyTier(n, true);
document.querySelectorAll('#tiers button').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); applyTier(b.dataset.t, true); }));
$('gearbtn').addEventListener('click', ev => { ev.stopPropagation(); $('panel').classList.toggle('on'); });
applyTier(tierName, false);
progress(0.3, 'Loading animated people');

/* ---------------- audio: HRTF spatial voices + lakeside ambience ---------------- */
const AUD = {ctx: null, master: null, amb: null, ambOn: lsGet('fpNgAmb') !== '0', buffers: {}};
$('amb').checked = AUD.ambOn; $('sndbtn').textContent = 'Sound: ' + (AUD.ambOn ? 'on' : 'off');
function audioInit() {
  if (AUD.ctx) { if (AUD.ctx.state === 'suspended') AUD.ctx.resume(); return AUD.ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ctx = AUD.ctx = new AC(); AUD.master = ctx.createGain(); AUD.master.gain.value = 1; AUD.master.connect(ctx.destination);
  const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); // iOS unlock
  if (AUD.ambOn) ambience(true); return ctx;
}
function panner(ctx, ref) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref || 1.4; p.maxDistance = 60; p.rolloffFactor = 1.1; return p; }
function setPos(p, v) { if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else p.setPosition(v.x, v.y, v.z); }
function ambience(on) {
  const ctx = AUD.ctx; if (!ctx) return;
  if (!on) { if (AUD.amb) { const a = AUD.amb; a.out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { a.nodes.forEach(n => { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} }); }, 1500); AUD.amb = null; } return; }
  if (AUD.amb) return;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(AUD.master); out.gain.setTargetAtTime(0.9, ctx.currentTime, 1.2);
  const nodes = [out], len = ctx.sampleRate * 4, nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2) * 0.35; }
  const waves = [];
  for (const x of [-9, 6, 22]) { // water lapping against the seawall, three spots along the rail
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.3;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.0; const pn = panner(ctx, 2.2); setPos(pn, new THREE.Vector3(x, -0.4, -0.6));
    src.connect(lp); lp.connect(g); g.connect(pn); pn.connect(out); src.start(); nodes.push(src, lp, g, pn); waves.push(g); }
  const breeze = ctx.createBufferSource(); breeze.buffer = nb; breeze.loop = true; breeze.playbackRate.value = 0.5; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = 0.4; const bg = ctx.createGain(); bg.gain.value = 0.05; breeze.connect(bf); bf.connect(bg); bg.connect(out); breeze.start(); nodes.push(breeze, bf, bg);
  AUD.amb = {out, nodes, waves, nextBird: ctx.currentTime + 1.5, nextLap: 0};
}
function ambTick() { // lapping swells + occasional birdsong from the trees
  const ctx = AUD.ctx, A = AUD.amb; if (!ctx || !A) return; const t = ctx.currentTime;
  if (t > A.nextLap) { A.waves.forEach((g, i) => { const at = t + i * 0.37 + Math.random() * 0.3, pk = 0.5 + Math.random() * 0.6; g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(pk, at, 0.35); g.gain.setTargetAtTime(0.08, at + 0.9, 0.7); }); A.nextLap = t + 2.4 + Math.random() * 1.8; }
  if (t > A.nextBird) { const pn = panner(ctx, 3); setPos(pn, new THREE.Vector3((Math.random() - 0.5) * 60, 6 + Math.random() * 6, 14 + Math.random() * 20)); pn.connect(A.out);
    const notes = 3 + (Math.random() * 5 | 0), base = 2600 + Math.random() * 1800; let at = t + 0.05;
    for (let k = 0; k < notes; k++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; const f = base * (0.85 + Math.random() * 0.4);
      o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.35 : 0.7), at + 0.09); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.05, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.12);
      o.connect(g); g.connect(pn); o.start(at); o.stop(at + 0.14); at += 0.13 + Math.random() * 0.1; }
    setTimeout(() => { try { pn.disconnect(); } catch (e) {} }, 3000); A.nextBird = t + 3 + Math.random() * 6; }
}
const setAmb = on => { AUD.ambOn = on; lsSet('fpNgAmb', on ? '1' : '0'); $('amb').checked = on; $('sndbtn').textContent = 'Sound: ' + (on ? 'on' : 'off'); if (on) { audioInit(); ambience(true); } else ambience(false); };
$('amb').addEventListener('change', e => setAmb(e.target.checked));
$('sndbtn').addEventListener('click', ev => { ev.stopPropagation(); setAmb(!AUD.ambOn); });
['pointerdown', 'keydown', 'touchend'].forEach(t => window.addEventListener(t, () => audioInit(), {passive: true}));
async function voice(key) {
  const ctx = audioInit(); if (!ctx) return null;
  if (!AUD.buffers[key]) AUD.buffers[key] = fetch('/raynham/vr/nextgen/voice/' + key + '.mp3?v=1').then(r => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
  return AUD.buffers[key];
}

/* ---------------- characters ---------------- */
const CAST = [
  {id: 'eleanor', name: 'Eleanor', role: 'Pondside Architectural Historian', file: 'eleanor.glb', height: 1.66, speed: 1.15, offset: 0.08,
    lines: {greet: "Oh, hello there! I'm Eleanor, the pondside architectural historian. Lovely evening for a stroll, isn't it?",
      temple: 'That round temple across the water is the round temple. A ring of columns under a shallow dome, the same idea the Romans used for their sacred hearth, rebuilt here as the heart of Raynham.',
      promenade: 'The promenade is laid in warm granite pavers with a timber rail, so you can walk the whole shoreline at golden hour. The lanterns glow as the sun drops behind the trees.',
      history: 'Raynham, in Raynham and Taunton, Massachusetts, was a gathering place for thousands of years. This world brings it back to its full historic size, so you can see it the way people once did.',
      bye: 'Enjoy the rest of your walk. And do look back at the temple once the lanterns are lit!'},
    topics: [['temple', 'The round temple'], ['promenade', 'This promenade'], ['history', 'The pond\u2019s history']]},
  {id: 'henry', name: 'Henry', role: 'Harbour Guide', file: 'henry.glb', height: 1.8, speed: 1.3, offset: 0.58,
    lines: {greet: 'Evening! Henry here, harbour guide for the promenade. Anything I can help you find?',
      wildlife: "Keep an eye on the sky. Storks glide over the water around sunset, and on a calm night you'll hear the frogs start up along the reeds.",
      museum: "Just up the path is the Raynham Art Museum, with original work from several artists, each with its own museum plaque. It's well worth an evening.",
      demo: "Everything you're seeing is our next generation preview: real skeletal animation, sunlit reflections, and spatial sound. Walk around me while I talk, and you'll hear my voice move with you.",
      bye: 'Safe travels, and come back for the sunset.'},
    topics: [['wildlife', 'Wildlife at dusk'], ['museum', 'The art museum'], ['demo', 'How this demo works']]}];
// scenic stroll loop on the promenade (closed), with pause spots by the rail
const PATH = new THREE.CatmullRomCurve3([[-42, 1.7], [-20, 1.5], [0, 1.6], [20, 1.5], [42, 1.7], [46, 3.2], [42, 4.7], [20, 4.6], [0, 4.5], [-20, 4.6], [-42, 4.7], [-46, 3.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
const PATH_LEN = PATH.getLength();
const PAUSES = [0.13, 0.29, 0.62, 0.81].map(u => ({u, water: u < 0.45}));
const canon = n => n.replace(/^mixamorig[:_]?/, '');

function retarget(srcScene, clips, tgtRoot) {
  srcScene.updateMatrixWorld(true); tgtRoot.updateMatrixWorld(true);
  const tB = {}, sB = {}; tgtRoot.traverse(o => { if (o.isBone) tB[canon(o.name)] = o; });
  srcScene.traverse(o => { const c = canon(o.name); if (o !== srcScene && /^(Hips|Spine|Neck|Head|Left|Right)/.test(c) && !sB[c]) sB[c] = o; });
  const depth = o => { let d = 0; while (o.parent) { d++; o = o.parent; } return d; };
  const keys = Object.keys(tB).filter(k => sB[k]).sort((a, b) => depth(tB[a]) - depth(tB[b]));
  const rootQ = r => r.getWorldQuaternion(new THREE.Quaternion()).invert();
  const tRQ = rootQ(tgtRoot), sRQ = rootQ(srcScene), q = new THREE.Quaternion();
  const relQ = (rq, o) => rq.clone().multiply(o.getWorldQuaternion(q));
  const tRest = {}, sRestInv = {}, tParRest = {};
  const inv = new THREE.Matrix4().copy(tgtRoot.matrixWorld).invert(), sInv = new THREE.Matrix4().copy(srcScene.matrixWorld).invert();
  const PREF = {Hips: 'Spine', Spine2: 'Neck', LeftHand: 'LeftHandMiddle1', RightHand: 'RightHandMiddle1'};
  const childKey = k => { if (PREF[k] && tB[PREF[k]] && sB[PREF[k]]) return PREF[k]; const ch = tB[k].children.find(o => o.isBone && sB[canon(o.name)]); return ch ? canon(ch.name) : null; };
  const wp = (m, o) => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(m);
  keys.forEach(k => { tRest[k] = relQ(tRQ, tB[k]); sRestInv[k] = relQ(sRQ, sB[k]).invert(); tParRest[k] = relQ(tRQ, tB[k].parent);
    const ck = childKey(k); if (ck && k !== 'Hips') { // align the target's rest bone direction with the source's (T-pose vs A-pose rigs)
      const td = wp(inv, tB[ck]).sub(wp(inv, tB[k])).normalize(), sd = wp(sInv, sB[ck]).sub(wp(sInv, sB[k])).normalize();
      if (td.lengthSq() > 0.5 && sd.lengthSq() > 0.5) tRest[k] = new THREE.Quaternion().setFromUnitVectors(td, sd).multiply(tRest[k]); } });
  const tHip = tB.Hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv), sHip = sB.Hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(sInv);
  const k = tHip.y / sHip.y, hipParInv = new THREE.Matrix4().copy(inv).multiply(tB.Hips.parent.matrixWorld).invert();
  const mixer = new THREE.AnimationMixer(srcScene), out = {};
  for (const clip of clips) {
    const act = mixer.clipAction(clip); act.play(); const fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n);
    const qv = keys.map(() => new Float32Array(n * 4)), pv = new Float32Array(n * 3), raw = [];
    for (let i = 0; i < n; i++) { const t = Math.min(clip.duration, i / fps); times[i] = t; mixer.setTime(t); srcScene.updateMatrixWorld(true); const G = {};
      keys.forEach((key, j) => { const g = relQ(sRQ, sB[key]).multiply(sRestInv[key]).multiply(tRest[key]); G[key] = g;
        const par = tB[key].parent, pk = canon(par.name), pG = (tB[pk] === par && G[pk]) ? G[pk] : tParRest[key]; const l = pG.clone().invert().multiply(g); l.toArray(qv[j], i * 4); });
      raw.push(sB.Hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(sInv)); }
    const d0 = raw[0], dN = raw[n - 1];
    raw.forEach((p, i) => { const f = i / (n - 1); const v = new THREE.Vector3(tHip.x + (p.x - d0.x - (dN.x - d0.x) * f) * k, tHip.y + (p.y - sHip.y) * k, tHip.z + (p.z - d0.z - (dN.z - d0.z) * f) * k); v.applyMatrix4(hipParInv); v.toArray(pv, i * 3); });
    const tracks = keys.map((key, j) => new THREE.QuaternionKeyframeTrack(tB[key].name + '.quaternion', times, qv[j]));
    tracks.push(new THREE.VectorKeyframeTrack(tB.Hips.name + '.position', times, pv));
    out[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, tracks); act.stop(); mixer.uncacheAction(clip); }
  return out;
}

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const load = f => new Promise((ok, no) => loader.load('/raynham/vr/models/nextgen/' + f + '?v=1', ok, undefined, no));
const CH = NG.chars;
function bubbleSprite() { const [c, x] = canvas(512); c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, fog: false})); s.renderOrder = 10; s.scale.set(1.6, 0.5, 1); s.visible = false;
  s.userData.draw = (title, body) => { x.clearRect(0, 0, 512, 160); x.fillStyle = 'rgba(14,22,34,.86)'; x.beginPath(); x.roundRect(4, 4, 504, 152, 22); x.fill(); x.strokeStyle = 'rgba(255,215,112,.8)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#ffd770'; x.font = 'bold 30px Georgia,serif'; x.fillText(title, 24, 46); x.fillStyle = '#fff'; x.font = '24px system-ui,sans-serif';
    const words = (body || '').split(' '); let line = '', y = 86; for (const w of words) { if (x.measureText(line + w).width > 460) { x.fillText(line, 24, y); line = ''; y += 30; if (y > 150) break; } line += w + ' '; } if (y <= 150) x.fillText(line, 24, y); t.needsUpdate = true; };
  return s; }

async function buildCast() {
  const [anim, ...models] = await Promise.all([load('anims.glb'), ...CAST.map(c => load(c.file))]);
  progress(0.7, 'Retargeting motion capture');
  CAST.forEach((def, i) => {
    const g = models[i], root = g.scene;
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = 0.85; if (o.material.metalness > 0.5) o.material.metalness = 0.2; } } });
    const box = new THREE.Box3().setFromObject(root); const h = box.max.y - box.min.y || 1; const holder = new THREE.Group(); root.scale.multiplyScalar(def.height / h); root.position.y = -box.min.y * def.height / h; holder.add(root);
    holder.updateMatrixWorld(true);
    const clips = retarget(anim.scene, anim.animations, root);
    const mixer = new THREE.AnimationMixer(root), A = {};
    for (const [n, c] of Object.entries(clips)) { A[n] = mixer.clipAction(c); A[n].play(); A[n].setEffectiveWeight(0); }
    A.idle.setEffectiveWeight(1);
    const bones = {}; root.traverse(o => { if (o.isBone) bones[canon(o.name)] = o; });
    const morphs = []; root.traverse(o => { if (o.isMesh && o.morphTargetDictionary && o.morphTargetDictionary.mouthOpen != null) morphs.push(o); });
    const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, def.height, 8), new THREE.MeshBasicMaterial({visible: false})); proxy.position.y = def.height / 2; holder.add(proxy);
    const bubble = bubbleSprite(); bubble.position.y = def.height + 0.55; holder.add(bubble);
    const c = Object.assign({}, def, {holder, root, mixer, A, bones, morphs, proxy, bubble, u: def.offset, speed: 0, yaw: 0, state: 'walk', pauseT: 0, look: 0, wave: 0, waveT: 0, talking: false, amp: 0, analyser: null, panner: null, src: null, nextPause: 0});
    proxy.userData.char = c;
    const p0 = PATH.getPointAt(c.u); holder.position.copy(p0); const tg = PATH.getTangentAt(c.u); c.yaw = Math.atan2(tg.x, tg.z); holder.rotation.y = c.yaw;
    c.nextPause = PAUSES.findIndex(p => p.u > c.u); if (c.nextPause < 0) c.nextPause = 0;
    scene.add(holder); CH.push(c); });
  // birds circling over the pond (morph-target flight cycles)
  try { const [st, fl] = await Promise.all([load('stork.glb'), load('flamingo.glb')]);
    [[st, 26, 70, 0, 0.055], [st, 32, 95, 2.1, 0.045], [fl, 22, 55, 4.0, 0.065]].forEach(([g, y, r, ph, sp]) => { const b = g.scene.clone(); b.scale.setScalar(0.035); b.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.envMapIntensity = 0.6; } });
      const m = new THREE.AnimationMixer(b); m.clipAction(g.animations[0]).setDuration(1.1 + ph * 0.05).play(); scene.add(b); BIRDS.push({b, m, y, r, ph, sp}); }); }
  catch (e) { console.warn('birds skipped', e); }
}
const BIRDS = [];

/* ---------------- character behaviour ---------------- */
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), camPos = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
function rotateBoneWorld(bone, qWorld) { bone.parent.getWorldQuaternion(tmpQ2); const pInv = tmpQ2.clone().invert(); bone.quaternion.premultiply(pInv.multiply(qWorld).multiply(tmpQ2)); bone.updateMatrixWorld(true); }
let talkTarget = null;
function updateChar(c, dt, t) {
  const d = c.holder.position.distanceTo(tmpV.set(camPos.x, 0, camPos.z));
  c.dist = d;
  const engaged = c === talkTarget, near = d < 6;
  // speed / path following
  let target = 0; let faceYaw = null;
  if (engaged || (near && d < 3.2)) { c.state = engaged ? 'talk' : 'greet'; }
  else if (c.state === 'greet' || c.state === 'talk') { c.state = 'walk'; }
  if (c.state === 'walk') {
    target = c.speedMax || (c.speedMax = CAST.find(k => k.id === c.id).speed);
    if (near) target *= THREE.MathUtils.clamp((d - 3.2) / 2.8, 0, 1); // slows as you approach
    const P = PAUSES[c.nextPause]; const du = ((P.u - c.u) + 1) % 1 * PATH_LEN;
    if (du < 0.25) { c.state = 'pause'; c.pauseT = 4 + Math.random() * 3; c.pauseYaw = P.water ? Math.PI : 0; c.nextPause = (c.nextPause + 1) % PAUSES.length; }
    else if (du < 2.2) target *= Math.max(0.15, du / 2.2);
  } else if (c.state === 'pause') { c.pauseT -= dt; faceYaw = c.pauseYaw; if (c.pauseT <= 0) c.state = 'walk'; }
  const acc = target > c.speed ? 1.1 : 2.2; c.speed += THREE.MathUtils.clamp(target - c.speed, -acc * dt, acc * dt);
  if (c.speed > 0.001) { c.u = (c.u + c.speed * dt / PATH_LEN) % 1; const p = PATH.getPointAt(c.u); c.holder.position.x = p.x; c.holder.position.z = p.z; }
  if (c.state === 'greet' || c.state === 'talk') faceYaw = Math.atan2(camPos.x - c.holder.position.x, camPos.z - c.holder.position.z);
  else if (faceYaw == null) { const tg = PATH.getTangentAt(c.u); faceYaw = Math.atan2(tg.x, tg.z); }
  c.yaw += angDiff(c.yaw, faceYaw) * Math.min(1, dt * (c.state === 'walk' ? 3.2 : 2.4)); c.holder.rotation.y = c.yaw;
  // walk/idle blend with stride matched to speed
  const ref = 1.25, w = THREE.MathUtils.clamp(c.speed / 0.9, 0, 1);
  c.A.walk.setEffectiveWeight(w); c.A.walk.setEffectiveTimeScale(Math.max(0.6, c.speed / ref)); c.A.idle.setEffectiveWeight(1 - w);
  const nodW = c.talking ? THREE.MathUtils.clamp(c.amp * 1.6, 0, 0.45) : 0; c.nodW = (c.nodW || 0) + (nodW - (c.nodW || 0)) * Math.min(1, dt * 4);
  if (c.A.agree) { c.A.agree.setEffectiveWeight(c.nodW * (1 - w)); }
  c.A.idle.setEffectiveWeight(Math.max(0, 1 - w - c.nodW * (1 - w)));
  // greeting wave once each time you walk up
  if ((c.state === 'greet' || c.state === 'talk') && !c.greeted && Math.abs(angDiff(c.yaw, faceYaw)) < 0.6) { c.greeted = true; c.waveT = 2.6; }
  if (d > 8) c.greeted = false;
  c.waveT = Math.max(0, c.waveT - dt); const wv = c.waveT > 0 ? Math.min(1, c.waveT / 0.5, (2.6 - c.waveT) / 0.5) : 0; c.wave += (wv - c.wave) * Math.min(1, dt * 8);
  c.mixer.update(dt);
  c.holder.updateMatrixWorld(true);
  // procedural layers on top of the motion capture: wave, head/neck eye contact, speech emphasis
  const B = c.bones;
  if (NG.noProc) return;
  if (c.wave > 0.01 && B.RightArm && B.RightForeArm) {
    c.holder.getWorldQuaternion(tmpQ);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(tmpQ);
    rotateBoneWorld(B.RightArm, new THREE.Quaternion().setFromAxisAngle(fwd, -2.35 * c.wave));
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(tmpQ);
    rotateBoneWorld(B.RightForeArm, new THREE.Quaternion().setFromAxisAngle(side, (0.35 + Math.sin(t * 9) * 0.38) * c.wave));
  }
  const lookWant = (near && d > 0.4) || engaged ? 1 : 0; c.look += (lookWant - c.look) * Math.min(1, dt * 3);
  if (c.look > 0.01 && B.Head && B.Neck) {
    const hp = B.Head.getWorldPosition(tmpV2); const dir = tmpV.copy(camPos).sub(hp).normalize();
    c.holder.getWorldQuaternion(tmpQ); const loc = dir.clone().applyQuaternion(tmpQ.clone().invert());
    const yw = THREE.MathUtils.clamp(Math.atan2(loc.x, loc.z), -1.15, 1.15), pt = THREE.MathUtils.clamp(-Math.asin(THREE.MathUtils.clamp(loc.y, -1, 1)), -0.5, 0.45);
    const speak = c.talking ? Math.sin(t * 7.3) * c.amp * 0.12 : 0;
    for (const [bn, f] of [['Neck', 0.4], ['Head', 0.6]]) { const qy = new THREE.Quaternion().setFromAxisAngle(UP, yw * f * c.look); const right = new THREE.Vector3(1, 0, 0).applyQuaternion(tmpQ).applyAxisAngle(UP, yw * f * c.look);
      const qp = new THREE.Quaternion().setFromAxisAngle(right, (pt * f + (bn === 'Head' ? speak : 0)) * c.look); rotateBoneWorld(B[bn], qp.multiply(qy)); }
  }
  // lip-sync from the voice's real-time amplitude
  if (c.analyser) { const a = c.analyser, buf = c.abuf || (c.abuf = new Uint8Array(a.fftSize)); a.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
    const rms = Math.sqrt(s / buf.length); c.amp += (Math.min(1, rms * 5.5) - c.amp) * Math.min(1, dt * 18); } else c.amp *= 0.85;
  const mo = THREE.MathUtils.clamp(c.amp * 1.25, 0, 0.9);
  c.morphs.forEach(m => { const i = m.morphTargetDictionary.mouthOpen, j = m.morphTargetDictionary.mouthSmile; m.morphTargetInfluences[i] = mo; if (j != null) m.morphTargetInfluences[j] = (c.state === 'greet' || c.state === 'talk') ? 0.35 : 0.1; });
  if (!c.morphs.length && B.Head && c.amp > 0.02) { // rigs without a jaw: speech-driven head emphasis
    c.holder.getWorldQuaternion(tmpQ); const right = new THREE.Vector3(1, 0, 0).applyQuaternion(tmpQ); rotateBoneWorld(B.Head, new THREE.Quaternion().setFromAxisAngle(right, c.amp * 0.08)); }
  if (c.panner) { B.Head.getWorldPosition(tmpV); setPos(c.panner, tmpV); }
}

/* ---------------- talking ---------------- */
async function say(c, key) {
  const ctx = audioInit(); stopVoice(c);
  showLine(c, c.lines[key]);
  if (!ctx) return;
  try { const buf = await voice(c.id + '-' + key); if (c.speakKey !== key && c.speakKey) { /* superseded */ }
    stopVoice(c); const src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = 1.6; const an = ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.2;
    const pn = c.panner || (c.panner = panner(ctx, 1.4)); if (!c.pannerWired) { pn.connect(AUD.master); c.pannerWired = true; }
    src.connect(g); g.connect(an); an.connect(pn); c.src = src; c.analyser = an; c.talking = true; NG.lastSpoken = c.id + '-' + key;
    src.onended = () => { if (c.src === src) { c.talking = false; c.analyser = null; c.src = null; } };
    src.start(); } catch (e) { console.warn('voice', e); }
}
function stopVoice(c) { if (c.src) { try { c.src.onended = null; c.src.stop(); } catch (e) {} c.src = null; } c.talking = false; c.analyser = null; }
function showLine(c, text) {
  $('talk').querySelector('.line').textContent = text; c.bubble.userData.draw(c.name, text); c.bubble.visible = renderer.xr.isPresenting;
}
function startTalk(c) {
  if (talkTarget && talkTarget !== c) endTalk();
  talkTarget = c; c.topicIdx = 0; const T = $('talk'); T.querySelector('.who').textContent = c.name; T.querySelector('.role').textContent = c.role;
  const o = T.querySelector('.opts'); o.innerHTML = '';
  c.topics.forEach(([k, l], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (TOUCH ? '' : (i + 1) + '. ') + l; b.onclick = ev => { ev.stopPropagation(); say(c, k); }; o.appendChild(b); });
  const bye = document.createElement('button'); bye.type = 'button'; bye.className = 'bye'; bye.textContent = (TOUCH ? '' : '4. ') + 'Goodbye'; bye.onclick = ev => { ev.stopPropagation(); say(c, 'bye'); setTimeout(() => { if (talkTarget === c) endTalk(true); }, 3500); }; o.appendChild(bye);
  T.classList.add('on'); say(c, 'greet');
}
function endTalk(keepVoice) { const c = talkTarget; if (!c) return; if (!keepVoice) stopVoice(c); c.bubble.visible = false; talkTarget = null; $('talk').classList.remove('on'); }
function vrNextTopic() { const c = talkTarget; if (!c) return; if (c.topicIdx >= c.topics.length) { say(c, 'bye'); setTimeout(() => { if (talkTarget === c) endTalk(true); }, 3500); c.topicIdx = 0; return; } say(c, c.topics[c.topicIdx++][0]); }
let nearest = null;
$('prompt').addEventListener('click', ev => { ev.stopPropagation(); if (nearest) startTalk(nearest); });

/* ---------------- controls: desktop, touch, XR ---------------- */
const keys = {};
addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; keys[e.code] = true;
  if (e.code === 'KeyE' && nearest && talkTarget !== nearest) startTalk(nearest);
  if (talkTarget && /^Digit[1-4]$/.test(e.code)) { const i = +e.code.slice(5) - 1; const c = talkTarget; if (i < c.topics.length) say(c, c.topics[i][0]); else { say(c, 'bye'); setTimeout(() => { if (talkTarget === c) endTalk(true); }, 3500); } }
  if (e.code === 'Escape') { endTalk(); $('panel').classList.remove('on'); } });
addEventListener('keyup', e => { keys[e.code] = false; });
const cv = renderer.domElement; let drag = null; const joy = {id: null, x: 0, y: 0};
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
cv.addEventListener('pointerdown', e => { $('panel').classList.remove('on'); drag = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0}; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  const s = e.pointerType === 'touch' ? 0.0055 : 0.0042; yaw -= dx * s; pitch = THREE.MathUtils.clamp(pitch - dy * s, -1.2, 1.2); });
cv.addEventListener('pointerup', e => { if (drag && drag.id === e.pointerId && drag.moved < 8) { // a tap/click on someone nearby starts a chat
    ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(CH.map(c => c.proxy))[0];
    if (hit && hit.distance < 7) startTalk(hit.object.userData.char); }
  drag = null; });
const J = $('joy'), JK = J.firstElementChild;
J.addEventListener('pointerdown', e => { e.stopPropagation(); joy.id = e.pointerId; J.setPointerCapture(e.pointerId); joyMove(e); });
J.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyMove(e); });
const joyEnd = e => { if (joy.id !== e.pointerId) return; joy.id = null; joy.x = joy.y = 0; JK.style.transform = ''; };
J.addEventListener('pointerup', joyEnd); J.addEventListener('pointercancel', joyEnd);
function joyMove(e) { const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; JK.style.transform = `translate(${x * 35}px,${y * 35}px)`; }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// WebXR: Enter VR button, sessiongranted (stays in VR when arriving from the world), thumbstick walk + snap turn, trigger to talk
let xrTurnCool = 0; const ctrls = [];
for (let i = 0; i < 2; i++) { const c = renderer.xr.getController(i); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({color: 0xffd770, transparent: true, opacity: 0.6})); c.add(line);
  c.addEventListener('select', () => { if (talkTarget) vrNextTopic(); else if (nearest) startTalk(nearest); }); c.addEventListener('squeeze', () => { if (talkTarget) endTalk(); }); player.add(c); ctrls.push(c); }
const xrPrompt = (() => { const s = bubbleSprite(); s.scale.set(1.0, 0.31, 1); scene.add(s); return s; })();
async function startXR() { try { const s = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']}); renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(s); } catch (e) { console.warn('XR', e); } }
renderer.xr.addEventListener('sessionstart', () => { camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); renderer.xr.setFoveation(1); document.querySelectorAll('.hud').forEach(h => h.style.visibility = 'hidden'); audioInit(); if (talkTarget) talkTarget.bubble.visible = true; });
renderer.xr.addEventListener('sessionend', () => { camera.position.set(0, EYE, 0); document.querySelectorAll('.hud').forEach(h => h.style.visibility = ''); applyTier(tierName, false); xrPrompt.visible = false; });
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) return; const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Enter VR'; b.onclick = ev => { ev.stopPropagation(); startXR(); }; $('right').prepend(b); }).catch(() => {});
  navigator.xr.addEventListener('sessiongranted', () => startXR());
}
function xrInput(dt) {
  const s = renderer.xr.getSession(); if (!s) return; let mx = 0, mz = 0, turn = 0;
  for (const src of s.inputSources) { const gp = src.gamepad; if (!gp || gp.axes.length < 4) continue; const ax = gp.axes[2], ay = gp.axes[3];
    if (src.handedness === 'left') { mx = ax; mz = ay; } else if (src.handedness === 'right') turn = ax; }
  if (Math.abs(turn) > 0.7 && xrTurnCool <= 0) { player.rotation.y -= Math.sign(turn) * Math.PI / 6; xrTurnCool = 0.35; } xrTurnCool -= dt;
  if (Math.hypot(mx, mz) > 0.15) { const xc = renderer.xr.getCamera(); xc.getWorldDirection(tmpV); tmpV.y = 0; tmpV.normalize(); const r = tmpV2.set(-tmpV.z, 0, tmpV.x);
    player.position.addScaledVector(tmpV, -mz * 2.2 * dt).addScaledVector(r, mx * 2.2 * dt); }
}

/* ---------------- frame loop ---------------- */
const clock = new THREE.Clock(); let elapsed = 0, lightT = 0, frames = 0;
function movePlayer(dt) {
  if (renderer.xr.isPresenting) { xrInput(dt); }
  else { player.rotation.y = yaw; camera.rotation.x = pitch;
    let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA || keys.ArrowLeft) s -= 1; if (keys.KeyD || keys.ArrowRight) s += 1;
    if (joy.id != null) { f -= joy.y; s += joy.x; }
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 4.2 : 2.4) * Math.min(1, Math.hypot(f, s)); if (sp > 0) { const a = Math.atan2(s, f); player.position.x += Math.sin(yaw - a) * -sp * dt * 1; player.position.z += Math.cos(yaw - a) * -sp * dt; } }
  player.position.x = THREE.MathUtils.clamp(player.position.x, X0 + 2, X1 - 2); player.position.z = THREE.MathUtils.clamp(player.position.z, 0.45, 13);
  for (const c of CH) { const dx = player.position.x - c.holder.position.x, dz = player.position.z - c.holder.position.z, d = Math.hypot(dx, dz); if (d < 0.55 && d > 1e-4) { player.position.x = c.holder.position.x + dx / d * 0.55; player.position.z = c.holder.position.z + dz / d * 0.55; } }
}
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); elapsed += dt; frames++;
  movePlayer(dt); camera.getWorldPosition(camPos);
  if (AUD.ctx) { const L = AUD.ctx.listener; camera.updateMatrixWorld(); const e = camera.matrixWorld.elements, fw = tmpV.set(-e[8], -e[9], -e[10]).normalize(), up = tmpV2.set(e[4], e[5], e[6]).normalize();
    if (L.positionX) { L.positionX.value = camPos.x; L.positionY.value = camPos.y; L.positionZ.value = camPos.z; L.forwardX.value = fw.x; L.forwardY.value = fw.y; L.forwardZ.value = fw.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; }
    else { L.setPosition(camPos.x, camPos.y, camPos.z); L.setOrientation(fw.x, fw.y, fw.z, up.x, up.y, up.z); } ambTick(); }
  for (const c of CH) updateChar(c, dt, elapsed);
  // walk-up prompt (5 m)
  let best = null, bd = 5; for (const c of CH) if (c.dist < bd) { bd = c.dist; best = c; } nearest = best; NG.prompt = best && talkTarget !== best ? best.name : null;
  const P = $('prompt'); if (NG.prompt) { const txt = TOUCH ? 'Tap to talk with ' + best.name : 'Press <kbd>E</kbd> or tap to talk with ' + best.name; if (P.dataset.n !== txt) { P.innerHTML = txt; P.dataset.n = txt; } P.classList.add('on'); } else P.classList.remove('on');
  if (renderer.xr.isPresenting) { if (NG.prompt) { if (xrPrompt.userData.n !== best.name) { xrPrompt.userData.draw(best.name, 'Pull the trigger to talk'); xrPrompt.userData.n = best.name; } xrPrompt.visible = true; xrPrompt.position.copy(best.holder.position); xrPrompt.position.y = best.height + 0.45; } else xrPrompt.visible = false; }
  if (talkTarget && talkTarget.dist > 9) endTalk();
  BIRDS.forEach(B => { const a = elapsed * B.sp + B.ph; B.b.position.set(Math.cos(a) * B.r - 10, B.y + Math.sin(a * 2.3) * 1.5, -60 + Math.sin(a) * B.r * 0.5); B.b.rotation.y = Math.atan2(-Math.sin(a) * B.r, Math.cos(a) * B.r * 0.5); B.m.update(dt); });
  if (waterR && waterR.visible) waterR.material.uniforms.time.value += dt * 0.45;
  if (waterP && waterP.visible) { const n = waterP.material.normalMap; n.offset.x += dt * 0.004; n.offset.y += dt * 0.0027; }
  motes.material.uniforms.t.value = elapsed;
  if (renderer.shadowMap.enabled) { const tx = Math.round(player.position.x / 2) * 2, tz = Math.round(player.position.z / 2) * 2; sun.target.position.set(tx, 0, tz - 4); sun.position.set(tx, 0, tz - 4).addScaledVector(sunDir, 70); }
  if ((lightT -= dt) <= 0) { lightT = 0.5; const near = LANTERNS.slice().sort((a, b) => a.distanceToSquared(camPos) - b.distanceToSquared(camPos)); PL.forEach((l, i) => { l.visible = !!l.userData.on && !!near[i]; if (near[i]) l.position.copy(near[i]); }); }
  renderer.render(scene, camera);
  if (frames === 3 && !NG.ready) { NG.ready = true; $('load').style.display = 'none'; }
  NG.frames = frames;
}

/* ---------------- boot ---------------- */
NG.teleportNear = (id, dist) => { const c = CH.find(k => k.id === id) || CH[0]; if (!c) return; const p = c.holder.position; const fw = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)); player.position.set(p.x + fw.x * (dist || 2.4), 0, THREE.MathUtils.clamp(p.z + fw.z * (dist || 2.4), 0.6, 12)); yaw = Math.atan2(player.position.x - p.x, player.position.z - p.z); pitch = -0.08; };
NG.freeze = on => { NG.frozen = on; };
NG.state = () => ({tier: tierName, env: !!scene.environment, shadows: renderer.shadowMap.enabled, water: waterR && waterR.visible ? 'reflect' : 'pbr', prompt: NG.prompt, talking: talkTarget && talkTarget.name,
  chars: CH.map(c => ({id: c.id, state: c.state, mixerTime: +c.mixer.time.toFixed(2), speed: +c.speed.toFixed(2), dist: +(c.dist || 0).toFixed(2), look: +c.look.toFixed(2), wave: +c.wave.toFixed(2), x: +c.holder.position.x.toFixed(2), z: +c.holder.position.z.toFixed(2)})),
  birds: BIRDS.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles});
window.addEventListener('error', e => NG.errors.push(String(e.message)));
buildCast().then(() => { progress(0.95, 'Golden hour'); renderer.setAnimationLoop(frame); })
  .catch(e => { console.error(e); fail('The demo could not load (' + (e && e.message || e) + '). Please try again.'); });
