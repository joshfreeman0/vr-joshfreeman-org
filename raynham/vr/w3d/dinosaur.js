/* Life-size Argentinosaurus in the main Raynham world (Dec 2 2026: "the life-size moving dinosaur right in the main world, near the
   rocket launchpad, palace and pond, so you can see it and walk right up to it").
   Argentinosaurus huinculensis, 1:1 metres: ~35 m (115 ft) snout to tail, 7.3 m at the shoulder. Same animated mesh as the standalone
   /raynham/vr/dinosaur/ page, rebuilt on A-Frame's own three.js (r158): a GPU-skinned body tube on a 21-bone spine (tail 9, torso 4, neck 7, head 1),
   IK pillar legs, procedural pebbled hide. Everything is opaque (no transparent materials, depthWrite on), ~20k triangles (~9k on Quest / phones),
   ~14 draw calls, no model downloads. Placed on the open meadow between the pond's south-east shore, the Mars launch pad and the palace hill,
   broadside to the pond, with a plank viewing deck beside its front leg.
   Spots: ?spot=dinosaur (eye level beside the front leg), ?spot=dinosaur-wide (full-length view from the pond side).
   Dec 2 2026 (the owner t1258u): Dinosaur Walk on the far flank — T. rex, Triceratops, Stegosaurus, Ankylosaurus, Pteranodon, Podokesaurus, each with a plaque. */
(function () {
  'use strict';
  if (window.FP_DINOWORLD) return;
  const W3D = window.W3D = window.W3D || {};
  const THREE = window.THREE || (window.AFRAME && AFRAME.THREE);
  if (!THREE) return;
  const UA = navigator.userAgent || '';
  const QUEST = /OculusBrowser|Quest|Pico|Wolvic/i.test(UA);
  const LITE = !!window.JFVR_LITE || QUEST || (/iPhone|iPod|Android.+Mobile/i.test(UA));
  const T0 = {shadows: false, tex: LITE ? 512 : 1024};
  const D = window.FP_DINOWORLD = {ready: false, frames: 0, errors: []};
  const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), tmpV = new THREE.Vector3();
  function mergeGeometries(list) {   // minimal merge for identical indexed attribute sets (position, normal, uv)
    const names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(); let nv = 0, ni = 0;
    list.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
    names.forEach(n => { const it = list[0].attributes[n].itemSize, a = new Float32Array(nv * it); let o = 0; list.forEach(g => { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; }); out.setAttribute(n, new THREE.BufferAttribute(a, it)); });
    const idx = new Uint32Array(ni); let io = 0, vo = 0; list.forEach(g => { const ia = g.index.array; for (let i = 0; i < ia.length; i++) idx[io + i] = ia[i] + vo; io += ia.length; vo += g.attributes.position.count; });
    out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
  }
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
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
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
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function build() {
  const HIDE = hideSet(T0.tex);
const DINO = new THREE.Group(); DINO.name = 'argentinosaurus';
// spine control points along the body centre: x (forward, snout toward +x), y centre, ry half-height, rz half-width (metres)
const CP = [
  [-17.8, 2.1, 0.02, 0.02], [-15.6, 2.65, 0.13, 0.11], [-12.6, 3.45, 0.33, 0.28], [-9.0, 4.15, 0.62, 0.52], [-5.5, 4.65, 1.0, 0.84], [-2.5, 4.75, 1.45, 1.22],
  [0.0, 4.5, 1.78, 1.72], [2.6, 4.65, 2.68, 2.1], [5.0, 4.95, 2.4, 2.05], [7.0, 5.9, 1.9, 1.6], [8.5, 7.45, 1.32, 1.1], [10.3, 9.65, 0.98, 0.8],
  [12.2, 11.75, 0.74, 0.6], [14.0, 13.6, 0.56, 0.46], [15.3, 14.95, 0.44, 0.37], [16.25, 15.85, 0.32, 0.27], [16.6, 16.15, 0.02, 0.02]];
const cPos = new THREE.CatmullRomCurve3(CP.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.5);
const cRad = new THREE.CatmullRomCurve3(CP.map(p => new THREE.Vector3(p[2], p[3], 0)), false, 'catmullrom', 0.5);
const BONE_X = [-16.6, -15.0, -13.4, -11.8, -10.1, -8.3, -6.4, -4.5, -2.5, 0.0, 2.6, 5.0, 7.0, 8.4, 9.75, 11.1, 12.45, 13.75, 15.0, 16.0, 16.4];
const ROOT = 9, CHEST = 11, NECK0 = 12, HEADB = BONE_X.length - 1;
const NR = LITE ? 150 : 220, NA = LITE ? 28 : 40, ringX = [], ringC = [], ringR = [];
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

const _d = new THREE.Vector3(), _b = new THREE.Vector3(), _k = new THREE.Vector3();
function solveIK(H, A, L1, L2, hint) {
  _d.copy(A).sub(H); let d = _d.length(); _d.divideScalar(d || 1); d = Math.min(Math.max(d, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.001);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _b.copy(hint).addScaledVector(_d, -hint.dot(_d)).normalize(); return _k.copy(H).addScaledVector(_d, a).addScaledVector(_b, h);
}
function orient(mesh, a, b) { mesh.position.copy(a); tmpV.copy(b).sub(a).normalize(); mesh.quaternion.setFromUnitVectors(DOWN, tmpV); }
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
    _A.set(l.foot0.x + step * 0.28, l.FH + (l.gy || 0) + l.lift * 0.42, l.foot0.z);
    const K = solveIK(_H, _A, l.L1, l.L2, l.front ? HINT_F : HINT_H).clone();
    orient(l.upper, _H, K); orient(l.lower, K, _A); l.foot.position.copy(_A); l.foot.rotation.set(0, 0, -step * 0.15);
  });
}

  return {DINO, bones, LEGS, animate, HEADB, ROOT, CHEST};
  }

  /* ---------------- placement: open meadow SE of the pond, broadside to the pond and the launch pad ---------------- */
  const SITE = {x: 425, z: 880, yawDeg: 56};   // centre of the body; local +x (snout) points NE toward the palace hill
  const ANG = SITE.yawDeg * Math.PI / 180, CA = Math.cos(ANG), SA = Math.sin(ANG);
  const wx = (lx, lz) => SITE.x + lx * CA + lz * SA, wz = (lx, lz) => SITE.z - lx * SA + lz * CA;   // three: rotation.y = ANG
  const VIEW = {lx: 3.4, lz: -10.85}, WIDE = {lx: 0, lz: -56}, LOOK = {lx: 7.4, ly: 5.6, lz: 0};
  const DECK = {r: 3.4, h: 0.14};
  D.site = SITE; D.view = VIEW;
  W3D.keepOut = (W3D.keepOut || []).concat([-16, -8, 0, 8, 16].map(lx => ({x: wx(lx, 0), z: wz(lx, 0), r: 7, name: 'the life-size Argentinosaurus'})), [{x: wx(VIEW.lx, VIEW.lz), z: wz(VIEW.lx, VIEW.lz), r: 5, name: 'the Argentinosaurus viewing deck'}]);   // grass and trees stay off its footprint and the deck; the rest of the meadow is untouched
  const th = (x, z) => { try { const h = W3D.terrainH(x, z); return isFinite(h) ? h : 12; } catch (e) { return 12; } };
  let built = false, failed = false, B = null, deckTop = 0, baseY = 0;
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };

  function woodTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 8; i++) { const v = 0.82 + r() * 0.2; g.fillStyle = `rgb(${150 * v | 0},${120 * v | 0},${88 * v | 0})`; g.fillRect(i * 32, 0, 31, 256); g.fillStyle = 'rgba(60,40,20,.55)'; g.fillRect(i * 32 + 31, 0, 1, 256); }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(70,50,30,${0.05 + r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 1, 6 + r() * 20); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function postTex() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#c0392b'; g.fillRect(0, i * 16, 16, 16); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function signTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d');
    x.fillStyle = '#17261c'; x.fillRect(0, 0, 1024, 640); x.strokeStyle = '#e9c46a'; x.lineWidth = 8; x.strokeRect(14, 14, 996, 612);
    x.textAlign = 'center'; x.fillStyle = '#ffd770'; x.font = 'italic 700 78px Georgia, serif'; x.fillText('Argentinosaurus', 512, 112);
    x.fillStyle = '#cfe7c4'; x.font = 'italic 40px Georgia, serif'; x.fillText('Argentinosaurus huinculensis', 512, 168);
    x.fillStyle = '#ffffff'; x.font = '600 50px Arial, sans-serif'; x.fillText('Length: 115 ft (35 m)', 512, 262); x.fillText('Shoulder height: 24 ft (7.3 m)', 512, 332);
    x.font = '600 38px Arial, sans-serif'; x.fillStyle = '#e8e8e8'; x.fillText('One of the largest land animals ever found.', 512, 410); x.fillText('Late Cretaceous, about 95 million years ago.', 512, 462);
    x.fillStyle = '#ffd770'; x.fillText('Shown here life-size, 1:1. Red-and-white posts = 6 ft (1.83 m).', 512, 540);
    x.fillStyle = '#9fb59a'; x.font = '30px Arial, sans-serif'; x.fillText('Scientific reconstruction; estimates of its size vary.', 512, 596);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

  function extras(root) {   // viewing deck beside the front leg, interpretive lectern, 6 ft scale posts (all opaque)
    const wood = woodTex(); wood.repeat.set(2, 2);
    const vx = wx(VIEW.lx, VIEW.lz), vz = wz(VIEW.lx, VIEW.lz), g0 = th(vx, vz); deckTop = g0 + DECK.h;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(DECK.r, DECK.r, DECK.h + 0.3, 36), new THREE.MeshStandardMaterial({map: wood, roughness: 0.92, metalness: 0}));
    deck.position.set(vx, g0 + DECK.h - (DECK.h + 0.3) / 2, vz); deck.receiveShadow = false; root.add(deck);
    const lec = new THREE.Group(); const lx = VIEW.lx - 1.6, lz = VIEW.lz + 1.1;   // to the dinosaur's tail side of the viewer, facing the viewer
    const plank = new THREE.MeshStandardMaterial({map: wood, roughness: 0.9}), face = new THREE.MeshBasicMaterial({map: signTex(), toneMapped: false}), edge = new THREE.MeshStandardMaterial({color: 0x2a1f14, roughness: 0.8});
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.06), [edge, edge, edge, edge, face, edge]); board.rotation.x = -0.5; board.position.set(0, 1.12, 0); lec.add(board);
    for (const s of [-0.65, 0.65]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.09), plank); leg.position.set(s, 0.55, -0.1); lec.add(leg); }
    lec.position.set(wx(lx, lz), deckTop, wz(lx, lz)); lec.rotation.y = ANG + Math.atan2(VIEW.lx - lx, VIEW.lz - lz);   // sign face (+z) toward the viewer's spot
    root.add(lec);
    const pm = new THREE.MeshStandardMaterial({map: postTex(), roughness: 0.7});
    for (const [plx, plz] of [[2.9, -4.4], [3.6, -4.4]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.83, 12), pm); const px = wx(plx, plz), pz = wz(plx, plz); p.position.set(px, th(px, pz) + 0.915, pz); root.add(p); }
    D.lectern = lec;
  }

  /* Dinosaur Walk (the owner t1258u, Dec 2 2026): six more species with plaques, around the life-size Argentinosaurus in the meadow by the launch pad. */
  const SM = (c, r, m) => new THREE.MeshStandardMaterial({color: c, roughness: r == null ? 0.88 : r, metalness: m || 0, transparent: false, depthWrite: true, side: THREE.FrontSide, toneMapped: true});
  function part(g, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx != null) m.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); g.add(m); return m;
  }
  function dinoTrex(mat) { const g = new THREE.Group(), body = 0x5c4e38, belly = 0x8a7a62; const M = mat(body), N = mat(belly), D = mat(0x3a3228);
    part(g, new THREE.SphereGeometry(1, 10, 8), M, -0.4, 2.35, 0, 0, 0, 0.15, 3.1, 1.35, 1.15);
    part(g, new THREE.SphereGeometry(0.7, 8, 6), N, -0.2, 1.7, 0, 0, 0, 0, 2.6, 0.7, 0.85);
    part(g, new THREE.SphereGeometry(0.55, 8, 6), M, 2.2, 2.55, 0, 0, 0, -0.35, 1.5, 0.85, 0.8);
    part(g, new THREE.BoxGeometry(1.7, 0.85, 0.7), M, 3.55, 2.85, 0, 0, 0, -0.12);
    part(g, new THREE.BoxGeometry(0.7, 0.28, 0.55), D, 4.35, 2.45, 0);
    part(g, new THREE.BoxGeometry(0.15, 0.35, 0.12), D, 4.55, 2.55, 0.16); part(g, new THREE.BoxGeometry(0.15, 0.35, 0.12), D, 4.55, 2.55, -0.16);
    for (let i = 0; i < 6; i++) part(g, new THREE.SphereGeometry(0.38 - i * 0.05, 6, 5), M, -2.2 - i * 0.85, 2.15 - i * 0.12, 0, 0, 0, 0.1, 1.35, 0.7, 0.65);
    [[-0.7, 0.55], [-0.7, -0.55]].forEach(([x, z]) => { const L = new THREE.Group(); L.position.set(x, 0, z); g.add(L);
      part(L, new THREE.CylinderGeometry(0.28, 0.38, 1.35, 7), M, 0, 1.55, 0, 0.25, 0, 0); part(L, new THREE.CylinderGeometry(0.18, 0.24, 1.15, 7), M, 0.15, 0.7, 0, -0.15, 0, 0);
      part(L, new THREE.BoxGeometry(0.7, 0.18, 0.4), D, 0.25, 0.1, 0); });
    [[1.6, 0.45], [1.6, -0.45]].forEach(([x, z]) => { part(g, new THREE.CylinderGeometry(0.08, 0.1, 0.55, 5), M, x, 2.05, z, 1.1, 0, 0); part(g, new THREE.BoxGeometry(0.22, 0.12, 0.12), M, x + 0.15, 1.75, z); });
    g.userData.len = 12; return g; }
  function dinoTriceratops(mat) { const g = new THREE.Group(), M = mat(0x6b5e42), N = mat(0x8d7d60), D = mat(0x3d3428), H = mat(0xd8d0c0);
    part(g, new THREE.SphereGeometry(1, 10, 8), M, 0, 1.45, 0, 0, 0, 0, 2.6, 1.35, 1.5);
    part(g, new THREE.SphereGeometry(0.7, 8, 6), N, 0.2, 0.95, 0, 0, 0, 0, 2.2, 0.7, 1.15);
    part(g, new THREE.SphereGeometry(0.7, 8, 6), M, 2.1, 1.55, 0, 0, 0, 0, 1.15, 0.95, 1);
    const fr = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.16, 16), M); fr.rotation.z = Math.PI / 2; fr.position.set(1.55, 2.15, 0); g.add(fr);
    part(g, new THREE.ConeGeometry(0.12, 1.15, 6), H, 2.85, 1.55, 0, 0, 0, -Math.PI / 2);
    part(g, new THREE.ConeGeometry(0.09, 0.85, 6), H, 2.55, 2.15, 0.42, 0.4, 0, -1.1);
    part(g, new THREE.ConeGeometry(0.09, 0.85, 6), H, 2.55, 2.15, -0.42, -0.4, 0, -1.1);
    for (let i = 0; i < 5; i++) part(g, new THREE.SphereGeometry(0.32 - i * 0.04, 6, 5), M, -2.2 - i * 0.55, 1.15 - i * 0.08, 0, 0, 0, 0, 1.1, 0.65, 0.7);
    [[-1.3, 0.7], [-1.3, -0.7], [1.2, 0.75], [1.2, -0.75]].forEach(([x, z]) => { part(g, new THREE.CylinderGeometry(0.18, 0.24, 1.1, 6), M, x, 0.55, z); part(g, new THREE.BoxGeometry(0.45, 0.14, 0.3), D, x + 0.05, 0.08, z); });
    g.userData.len = 8; return g; }
  function dinoStego(mat) { const g = new THREE.Group(), M = mat(0x5a6248), N = mat(0x7a8264), D = mat(0x3a3828), P = mat(0x6a5840);
    part(g, new THREE.SphereGeometry(1, 10, 8), M, 0, 1.15, 0, 0, 0, 0, 2.4, 0.95, 1.15);
    part(g, new THREE.SphereGeometry(0.55, 8, 6), N, 0, 0.7, 0, 0, 0, 0, 2.2, 0.55, 0.9);
    part(g, new THREE.SphereGeometry(0.45, 8, 6), M, 2.0, 1.05, 0, 0, 0, 0, 1.1, 0.7, 0.7);
    part(g, new THREE.BoxGeometry(0.7, 0.4, 0.45), M, 2.55, 1.05, 0);
    for (let i = 0; i < 8; i++) { const x = -1.6 + i * 0.55, h = 0.55 + Math.sin(i / 7 * Math.PI) * 0.7; part(g, new THREE.BoxGeometry(0.08, h, h * 0.7), P, x, 1.55 + h / 2, 0, 0, 0, 0.15); }
    for (let s = -1; s <= 1; s += 2) { part(g, new THREE.ConeGeometry(0.07, 0.7, 5), D, -2.85, 0.85, s * 0.18, s * 0.6, 0, Math.PI * 0.6); part(g, new THREE.ConeGeometry(0.06, 0.55, 5), D, -3.15, 0.7, s * 0.28, s * 0.85, 0, 1.2); }
    for (let i = 0; i < 5; i++) part(g, new THREE.SphereGeometry(0.28 - i * 0.03, 6, 5), M, -2.0 - i * 0.5, 0.85 - i * 0.06, 0, 0, 0, 0, 1, 0.55, 0.6);
    [[-1.4, 0.55], [-1.4, -0.55], [1.15, 0.6], [1.15, -0.6]].forEach(([x, z]) => { part(g, new THREE.CylinderGeometry(0.14, 0.2, 0.85, 6), M, x, 0.42, z); part(g, new THREE.BoxGeometry(0.4, 0.12, 0.26), D, x, 0.07, z); });
    g.userData.len = 7.5; return g; }
  function dinoAnkylo(mat) { const g = new THREE.Group(), M = mat(0x4a4a3a), N = mat(0x6a6858), D = mat(0x2e2c24), A = mat(0x5a5848);
    part(g, new THREE.SphereGeometry(1, 10, 8), M, 0, 0.85, 0, 0, 0, 0, 2.15, 0.75, 1.35);
    part(g, new THREE.SphereGeometry(0.5, 8, 6), N, 0.1, 0.5, 0, 0, 0, 0, 1.9, 0.45, 1.05);
    part(g, new THREE.SphereGeometry(0.45, 8, 6), M, 1.7, 0.8, 0, 0, 0, 0, 1, 0.65, 0.85);
    for (let i = 0; i < 14; i++) { const x = -1.4 + (i % 7) * 0.45, z = (i < 7 ? 0.45 : -0.45); part(g, new THREE.SphereGeometry(0.16, 5, 4), A, x, 1.25, z); }
    for (let i = 0; i < 5; i++) part(g, new THREE.SphereGeometry(0.28 - i * 0.03, 6, 5), M, -1.8 - i * 0.45, 0.7, 0, 0, 0, 0, 1, 0.5, 0.65);
    part(g, new THREE.SphereGeometry(0.42, 8, 6), D, -3.9, 0.7, 0, 0, 0, 0, 1.15, 0.85, 0.85);
    [[-1.15, 0.7], [-1.15, -0.7], [1.0, 0.75], [1.0, -0.75]].forEach(([x, z]) => { part(g, new THREE.CylinderGeometry(0.14, 0.2, 0.7, 6), M, x, 0.35, z); part(g, new THREE.BoxGeometry(0.38, 0.12, 0.28), D, x, 0.07, z); });
    g.userData.len = 6.5; return g; }
  function dinoPteranodon(mat) { const g = new THREE.Group(), M = mat(0x6a6558), D = mat(0x3e3a32), C = mat(0x8a8478);
    part(g, new THREE.SphereGeometry(0.28, 8, 6), M, 0, 0.9, 0, 0, 0, 0, 1.4, 0.7, 0.55);
    part(g, new THREE.BoxGeometry(1.15, 0.18, 0.16), M, 0.95, 0.95, 0);
    part(g, new THREE.BoxGeometry(0.7, 0.55, 0.08), C, -0.15, 1.35, 0, 0, 0, 0.2);
    const wing = new THREE.BoxGeometry(0.12, 0.08, 2.8); part(g, wing, M, 0.1, 0.95, 1.5, 0.15, 0.2, 0.08); part(g, wing, M, 0.1, 0.95, -1.5, -0.15, -0.2, -0.08);
    part(g, new THREE.CylinderGeometry(0.05, 0.06, 0.45, 5), D, 0.15, 0.5, 0.12); part(g, new THREE.CylinderGeometry(0.05, 0.06, 0.45, 5), D, 0.15, 0.5, -0.12);
    g.userData.len = 6; g.userData.perch = true; return g; }
  function dinoPodoke(mat) { const g = new THREE.Group(), M = mat(0x7a6a48), N = mat(0x9a8a68), D = mat(0x3a3228);
    part(g, new THREE.SphereGeometry(0.12, 8, 6), M, 0, 0.42, 0, 0, 0, 0, 1.5, 0.7, 0.6);
    part(g, new THREE.SphereGeometry(0.09, 6, 5), N, 0, 0.32, 0, 0, 0, 0, 1.2, 0.45, 0.5);
    part(g, new THREE.SphereGeometry(0.08, 6, 5), M, 0.22, 0.52, 0, 0, 0, -0.3, 1.1, 0.7, 0.65);
    part(g, new THREE.BoxGeometry(0.16, 0.1, 0.08), M, 0.34, 0.56, 0);
    for (let i = 0; i < 5; i++) part(g, new THREE.SphereGeometry(0.05 - i * 0.006, 5, 4), M, -0.16 - i * 0.09, 0.4 - i * 0.02, 0);
    [[0.02, 0.05], [0.02, -0.05]].forEach(([x, z]) => { part(g, new THREE.CylinderGeometry(0.025, 0.03, 0.28, 5), M, x - 0.04, 0.22, z, 0.2, 0, 0); part(g, new THREE.CylinderGeometry(0.02, 0.022, 0.2, 5), M, x, 0.08, z); part(g, new THREE.BoxGeometry(0.1, 0.03, 0.05), D, x + 0.03, 0.02, z); });
    g.userData.len = 1.0; return g; }
  function plaqueCanvas(info) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const c = cv.getContext('2d'), W = 1024, H = 640;
    c.fillStyle = '#2a241c'; c.fillRect(0, 0, W, H); c.fillStyle = '#8a7a5c'; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10); c.fillRect(0, 0, 10, H); c.fillRect(W - 10, 0, 10, H);
    c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = '#e8dcc0'; c.font = 'bold 52px system-ui, sans-serif'; c.fillText(info.name, 48, 32, W - 96);
    c.fillStyle = '#c8b896'; c.font = 'italic 28px system-ui, sans-serif'; c.fillText(info.say, 48, 98, W - 96);
    c.fillStyle = '#8a7a5c'; c.fillRect(48, 142, W - 96, 3);
    const rows = [['Period', info.era], ['Size', info.size], ['Diet', info.diet]]; let y = 164;
    rows.forEach(([k, v]) => { c.fillStyle = '#d4b56a'; c.font = 'bold 26px system-ui, sans-serif'; c.fillText(k, 48, y); c.fillStyle = '#e8dcc0'; c.font = '26px system-ui, sans-serif'; c.fillText(v, 200, y, W - 260); y += 40; });
    c.fillStyle = '#8a7a5c'; c.fillRect(48, y + 4, W - 96, 2); y += 24;
    c.fillStyle = '#e8dcc0'; c.font = '28px system-ui, sans-serif';
    info.facts.forEach(f => { const words = f.split(' '); let line = '', lines = []; words.forEach(w => { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > W - 96) { lines.push(line); line = w; } else line = t; }); if (line) lines.push(line);
      lines.forEach(l => { c.fillText('·  ' + l, 48, y, W - 96); y += 34; }); y += 6; });
    const tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = LITE ? 2 : 4; return tex;
  }
  function buildDinoWalk(root) {
    const walk = new THREE.Group(); walk.name = 'dinosaur-walk'; root.add(walk); D.walk = walk;
    const matOf = (c) => SM(c);
    const stone = SM(0xa09078, 0.9), slate = SM(0x3a342c, 0.82, 0.08), earth = SM(0x6e5e48, 0.95);
    const items = [
      {id: 'trex', name: 'Tyrannosaurus rex', say: 'tie-RAN-oh-SAWR-us rex', era: 'Late Cretaceous, 68–66 million years ago', size: 'About 12 m (40 ft) long  ·  7–9 tons', diet: 'Meat-eater (apex predator)',
        facts: ['Its bite could crush bone. Each adult tooth was about as long as a banana.', 'It walked on two strong legs. The little arms had two fingers.', 'It lived in western North America at the very end of the dinosaur age.'],
        lx: -14, lz: 22, yaw: Math.PI, build: dinoTrex, col: 0x5c4e38},
      {id: 'triceratops', name: 'Triceratops', say: 'try-SEH-rah-tops  (“three-horned face”)', era: 'Late Cretaceous, 68–66 million years ago', size: 'About 8 m (26 ft) long  ·  6–12 tons', diet: 'Plant-eater',
        facts: ['A bony frill protected its neck, and three horns faced forward.', 'It lived alongside Tyrannosaurus rex in western North America.', 'Tracks and many skulls help scientists study how it lived in herds.'],
        lx: -4, lz: 26, yaw: Math.PI, build: dinoTriceratops, col: 0x6b5e42},
      {id: 'stegosaurus', name: 'Stegosaurus', say: 'STEG-oh-SAWR-us  (“roof lizard”)', era: 'Late Jurassic, about 155–150 million years ago', size: 'About 7.5 m (25 ft) long  ·  5–7 tons', diet: 'Plant-eater',
        facts: ['Two rows of tall plates ran down its back — likely for display, and maybe to help with heat.', 'The spiked tail is called a thagomizer, and was used in defense.', 'It lived millions of years before T. rex, in the Jurassic.'],
        lx: 6, lz: 26, yaw: Math.PI, build: dinoStego, col: 0x5a6248},
      {id: 'ankylosaurus', name: 'Ankylosaurus', say: 'an-KY-loh-SAWR-us  (“fused lizard”)', era: 'Late Cretaceous, 68–66 million years ago', size: 'About 6.5 m (21 ft) long  ·  4–8 tons', diet: 'Plant-eater',
        facts: ['A living tank: bony armor covered its back, and even its eyelids were armored.', 'The heavy club at the end of the tail could break a predator’s bones.', 'It lived at the same time as T. rex and Triceratops.'],
        lx: 14, lz: 22, yaw: Math.PI, build: dinoAnkylo, col: 0x4a4a3a},
      {id: 'pteranodon', name: 'Pteranodon', say: 'teh-RAN-oh-don  (“toothless wing”)', era: 'Late Cretaceous, about 86–84 million years ago', size: 'Wingspan about 6 m (20 ft)', diet: 'Fish and other sea animals',
        facts: ['Not a dinosaur — a flying reptile called a pterosaur.', 'A long crest balanced its toothless beak as it soared over the sea.', 'Fossils are found in Kansas, from when a shallow sea covered the plains.'],
        lx: 18, lz: 16, yaw: -Math.PI * 0.6, build: dinoPteranodon, col: 0x6a6558, rock: true},
      {id: 'podokesaurus', name: 'Podokesaurus holyokensis', say: 'poh-doh-KEE-saw-rus  (“swift-footed lizard”)', era: 'Early Jurassic, about 190–185 million years ago', size: 'About 1 m (3 ft) long  ·  a light, fast runner', diet: 'Small animals (meat-eater)',
        facts: ['Massachusetts’s official state dinosaur, named in 2022.', 'Found in 1910 near Mount Holyoke College by Professor Mignon Talbot — the first woman to name a dinosaur.', 'The original fossil was later lost in a fire; casts of it still exist.'],
        lx: 0, lz: 16, yaw: Math.PI, build: dinoPodoke, col: 0x7a6a48}
    ];
    D.walkLit = [];
    items.forEach(info => {
      const grp = new THREE.Group(); const x = wx(info.lx, info.lz), z = wz(info.lx, info.lz), gy = th(x, z);
      grp.position.set(x, gy, z); grp.rotation.y = ANG + info.yaw; grp.name = 'walk-' + info.id; walk.add(grp);
      if (info.rock) { part(grp, new THREE.SphereGeometry(0.7, 8, 6), stone, 0, 0.45, 0, 0.2, 0.4, 0.1, 1.4, 0.7, 1.1); }
      const dino = info.build(matOf); if (info.rock) dino.position.y = 0.95; grp.add(dino);
      // plaque to the path side (local +z of dino group after yaw=PI is toward -world-local-z? yaw=PI faces -local x of site... )
      // Place plaque toward the path (lz 20.5): offset in site local toward the path
      const plx = info.lx, plz = (info.id === 'podokesaurus' ? info.lz - 1.6 : info.id === 'pteranodon' ? info.lz - 3.2 : info.lz - 6.2);
      const px = wx(plx, plz), pz = wz(plx, plz), py = th(px, pz);
      const ped = new THREE.Group(); ped.position.set(px, py, pz);
      const faceYaw = Math.atan2(x - px, z - pz) + Math.PI; ped.rotation.y = faceYaw; walk.add(ped);
      part(ped, new THREE.BoxGeometry(0.85, 1.08, 0.55), stone, 0, 0.54, 0);
      part(ped, new THREE.BoxGeometry(1.36, 0.9, 0.08), slate, 0, 1.45, 0);
      const tex = plaqueCanvas(info); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.82), new THREE.MeshStandardMaterial({map: tex, roughness: 0.7, metalness: 0, emissiveMap: tex, emissive: new THREE.Color(0xe8dcc0), emissiveIntensity: 0.06, transparent: false, depthWrite: true, side: THREE.FrontSide, toneMapped: true}));
      face.position.set(0, 1.45, 0.10); face.name = 'plaque-' + info.id; ped.add(face); D.walkLit.push(face.material);
      info.world = {x, z, px, pz, vx: wx(plx, plz - 2.6), vz: wz(plx, plz - 2.6)}; addWallKeep(x, z, info.id === 'podokesaurus' ? 2.2 : info.id === 'pteranodon' ? 4 : 7);
    });
    // ground the path after we know heights
    const pathY = th(wx(0, 11.2), wz(0, 11.2)) + 0.02;
    const pg = new THREE.Mesh(new THREE.BoxGeometry(40, 0.08, 3.6), earth); pg.position.set(wx(0, 11.2), pathY, wz(0, 11.2)); pg.rotation.y = ANG; pg.name = 'dino-walk-path'; walk.add(pg);
    D.walkItems = items;
  }
  function addWallKeep(x, z, r) {
    W3D.keepOut = (W3D.keepOut || []).concat([{x: x, z: z, r: r, name: 'the Dinosaur Walk'}]);
  }
  function goWalk(id) {
    if (!ensure()) { hud('The dinosaur walk is not ready yet, try again in a moment'); return; }
    const it = (D.walkItems || []).find(q => q.id === id) || (D.walkItems || [])[0];
    if (!it || !it.world) { go(false); return; }
    const x = it.world.vx, z = it.world.vz;
    const yaw = Math.atan2(-(it.world.x - x), -(it.world.z - z)) * 180 / Math.PI;
    W3D.teleportTo(x, undefined, z, yaw); hud(it.name + '  ·  read the plaque, then walk the path to the life-size Argentinosaurus');
  }
  function dimWalk(n) { (D.walkLit || []).forEach(m => { m.emissiveIntensity = 0.04 + n * 0.14; }); }

  function place() {
    const feet = B.LEGS.map(l => { const lx = l.foot0.x, lz = l.foot0.z; return {l, x: wx(lx, lz), z: wz(lx, lz)}; });
    baseY = feet.reduce((s, f) => s + th(f.x, f.z), 0) / feet.length;
    B.DINO.position.set(SITE.x, baseY, SITE.z); B.DINO.rotation.y = ANG;
    feet.forEach(f => { f.l.gy = th(f.x, f.z) - baseY; f.l.wx = f.x; f.l.wz = f.z; });
    D.feet = feet.map(f => [+f.x.toFixed(1), +f.z.toFixed(1), +f.l.gy.toFixed(2)]);
  }

  function ensure() {
    if (built) return true; if (failed || !W3D.root || !W3D.terrainH) return false;
    try {
      const t0 = performance.now(); B = build(); place();
      B.DINO.traverse(o => { if (o.isMesh) { o.receiveShadow = false; o.castShadow = !!(o.isSkinnedMesh || o.parent === B.DINO); } });   // the world's shadow map is re-rendered only now and then, so only the big body and legs cast
      W3D.root.add(B.DINO); extras(W3D.root); try { buildDinoWalk(W3D.root); } catch (e) { console.error('dinosaur walk', e && e.stack || e); }
      W3D.bHooks = W3D.bHooks || []; W3D.bHooks.push((x, z) => { if (!built || Math.hypot(x - SITE.x, z - SITE.z) > 30) return false; for (const l of B.LEGS) if (Math.hypot(x - l.wx, z - l.wz) < 1.15) return true; return false; });   // its four legs are solid
      W3D.gHooks = W3D.gHooks || []; const dx = wx(VIEW.lx, VIEW.lz), dz = wz(VIEW.lx, VIEW.lz); W3D.gHooks.push((x, z, y, g) => (Math.hypot(x - dx, z - dz) < DECK.r ? Math.max(g, deckTop) : null));   // step up onto the deck
      built = true; D.ready = true; D.buildMs = Math.round(performance.now() - t0); D.bounds = {len: 34.4, shoulder: 7.35};
      try { document.querySelector('a-scene').renderer.compile(W3D.root, document.querySelector('a-scene').camera); } catch (e) {}
    } catch (e) { failed = true; D.errors.push(String(e && e.message || e)); console.error('dinosaur build', e && e.stack || e); }
    return built;
  }

  /* ---------------- per-frame animation (only while it can be seen) ---------------- */
  const camV = new THREE.Vector3(); let acc = 0, nf = 0, dist = 1e9;
  if (window.AFRAME && !AFRAME.components['fp-dino-world']) AFRAME.registerComponent('fp-dino-world', {tick: function (t, dtMs) {
    if (!built) return; if ((nf++ & 7) === 0) { const c = this.el.camera; if (c) { c.getWorldPosition(camV); dist = Math.hypot(camV.x - SITE.x, camV.z - SITE.z); } B.DINO.visible = dist < 3500; }
    if (!B.DINO.visible || !(W3D.root && W3D.root.visible)) return;
    if ((nf & 31) === 0) { try { dimWalk((W3D.night && typeof W3D.night.n === 'number') ? W3D.night.n : 0); } catch (e) {} }
    const dt = Math.min(0.1, (dtMs || 16) / 1000); acc += dt;
    if (dist > 700 && acc < 0.07) return; if (dist > 1800 && acc < 0.25) return;
    try { B.animate(acc); D.frames++; } catch (e) { if (D.errors.length < 3) D.errors.push(String(e.message || e)); } acc = 0;
  }});
  (function attach() { const sc = document.querySelector('a-scene'); if (!sc || !window.AFRAME) return setTimeout(attach, 300); sc.setAttribute('fp-dino-world', ''); })();

  /* ---------------- spots ---------------- */
  function go(wide) {
    if (!ensure()) { hud('The Argentinosaurus is not ready yet, try again in a moment'); return; }
    const p = wide ? WIDE : VIEW, x = wx(p.lx, p.lz), z = wz(p.lx, p.lz);
    const tx = wx(wide ? 0 : LOOK.lx, 0) , tz = wz(wide ? 0 : LOOK.lx, 0), fx = tx - x, fz = tz - z, yaw = Math.atan2(-fx, -fz) * 180 / Math.PI;
    W3D.teleportTo(x, undefined, z, yaw);
    const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'], sc = document.querySelector('a-scene');
    if (lc && lc.pitchObject && !(sc && sc.is && sc.is('vr-mode'))) lc.pitchObject.rotation.x = wide ? 0.18 : 0.42;
    hud(wide ? 'Argentinosaurus, full length (115 ft). Use the menu > Raynham > Swamp Dinosaur to walk up beside it' : 'Argentinosaurus: life-size, 115 ft long. The red-and-white posts are 6 ft tall. Walk around it, look up at its neck');
  }
  W3D.spots = W3D.spots || {};
  ['dinosaur', 'hockomock-dinosaur', 'argentinosaurus', 'swamp-dinosaur'].forEach(k => { W3D.spots[k] = () => go(false); });
  W3D.spots['dinosaur-wide'] = () => go(true);
  W3D.spots['dinosaur-walk'] = W3D.spots['dino-walk'] = () => goWalk('trex');
  ['trex','triceratops','stegosaurus','ankylosaurus','pteranodon','podokesaurus'].forEach(k => { W3D.spots[k] = () => goWalk(k); });
  W3D.dinosaur = {go, ensure, site: SITE, state: () => ({built, failed, dist: Math.round(dist), frames: D.frames, ms: D.buildMs, errors: D.errors})};
  (function boot() { if (!window.W3D_READY) return setTimeout(boot, 500); setTimeout(ensure, 2500); })();
})();
