/* Night follows you into the cities and outdoor rooms (Dec 5 2026: "When I go to Boston in VR it changes to day. I need you to keep
   it night if it's night and day if it's day").
   Why it was day: cities.js (Boston, London, D.C., Dubai, ...) and fprooms.js (Gamle Stavanger, Chicago, Detroit, ...) hide the home world
   (W3D.root) when you enter, and the night sky, moon, stars and the night lighting from daynight.js all live inside W3D.root. Each city /
   room then brings its own fixed daytime sky dome, sun and hemisphere light and sets a daytime fog / background colour (and Real Earth
   forces a daylight haze over the real city), so the day/night clock was simply not reaching them.
   This layer (runtime only; at day nothing is touched, and every value is put back exactly when day returns):
     - reads the live day/night factor from daynight.js (JFVR_NIGHT.n: real Raynham sunrise / sunset, America/New_York clock, the menu's
       Sky: Auto / Day / Night and ?night=1 / ?day=1 all work the same);
     - draws the same night sky (stars, real moon phase, aurora) around you there, using daynight.js's own dome material;
     - dims the city's / room's sun and sky light to moonlight, darkens its day sky dome, fog and background;
     - Google 3D tiles already darken through RealEarth.setNight (daynight.js), and in a city scene a sprinkle of warm lit windows is
       laid on the building walls (one draw call, sizes capped for Quest).
   Indoor rooms (no sky dome) and rooms with their own night (pond walk), Mars and the saucer worlds are left alone. */
(function () {
'use strict';
if (window.FP_ROOMNIGHT) return;
const W3D = window.W3D = window.W3D || {};
const LOW = !!(window.JFVR_LITE || /OculusBrowser|Quest|Mobile|Android|iPhone|iPad/i.test(navigator.userAgent));
const ROOMS = /^(stavanger|chicago|detroit|schoolnet|driveplans|samoa|hawaii|royal|australia|nz)/;
const NC = {fog: new THREE.Color(0x161e30), hemiS: new THREE.Color(0x6478a4), hemiG: new THREE.Color(0x181f28), sun: new THREE.Color(0xa6bcff), amb: new THREE.Color(0x465478), sky: new THREE.Color(0.07, 0.085, 0.15)};
const SR = {fog: new THREE.Color(0xdcb08e), hemiS: new THREE.Color(0x9cb4d8), hemiG: new THREE.Color(0x635042), sun: new THREE.Color(0xffbe7d), amb: new THREE.Color(0xcfa88a), sky: new THREE.Color(0.08, 0.06, 0.05)};
const SS = {fog: new THREE.Color(0xc88b72), hemiS: new THREE.Color(0x7c6e9c), hemiG: new THREE.Color(0x4d3a33), sun: new THREE.Color(0xff9a54), amb: new THREE.Color(0xb07c6e), sky: new THREE.Color(0.06, 0.04, 0.06)};
const SUN_EAST = new THREE.Vector3(0.96, 0.14, 0.24).normalize(), SUN_WEST = new THREE.Vector3(-0.96, 0.13, 0.24).normalize();
const _c1 = new THREE.Color(), _p1 = new THREE.Vector3();
const WHITE = new THREE.Color(1, 1, 1), _v = new THREE.Vector3();
let st = null, away = null, applied = false, lastScan = 0, lastN = -1;
const S = {key: null, n: 0, lights: 0, skies: 0, windows: 0, dome: false};

function nightN() { const N = window.JFVR_NIGHT; const n = N ? +N.n : 0; return isFinite(n) ? Math.max(0, Math.min(1, n)) : 0; }
function twilightN() { const N = window.JFVR_NIGHT; const t = N ? +N.tw : 0; return isFinite(t) ? Math.max(0, Math.min(1, t)) : 0; }
function sunSide() { const N = window.JFVR_NIGHT; return N && N.side < 0 ? -1 : 1; }
function levels() { try { const m = window.JFVR_NIGHT.moon(); return {sun: m.sunLvl || 0.2, hemi: m.hemiLvl || 0.3}; } catch (e) { return {sun: 0.2, hemi: 0.3}; } }

// where are we? a city scene, an outdoor room, or out past the home world (Real Earth far away, root hidden)
function where(s3) {
  if (W3D.inRoom) { if (!ROOMS.test(W3D.inRoom)) return null; const el = document.getElementById('fproom-' + W3D.inRoom); return el ? {key: 'room:' + W3D.inRoom, grp: el.object3D} : null; }
  const C = W3D.cities, city = C && C.current && C.current();
  if (city && W3D.root && !W3D.root.visible) { for (const o of s3.children) if (o.name === 'city-' + city) return {key: 'city:' + city, grp: o, city}; return {key: 'city:' + city, grp: null, city}; }
  if (W3D.root && !W3D.root.visible && !W3D.spaceView) return {key: 'far', grp: null};
  return null;
}
function isSky(o) { const m = o.material, g = o.geometry; if (!o.isMesh || !m || Array.isArray(m) || !m.isMeshBasicMaterial || m.side !== THREE.BackSide || !m.vertexColors) return false;
  const r = g && g.parameters && g.parameters.radius; return !!(r && r >= 800); }
function scan(c) {
  const lights = [], skies = [];
  if (c.grp) c.grp.traverse(o => {
    if (o.isHemisphereLight) lights.push({l: o, k: 'hemi', c: o.color.clone(), g: o.groundColor.clone()});
    else if (o.isDirectionalLight) lights.push({l: o, k: 'sun', c: o.color.clone(), pos: o.position.clone(), len: o.position.length() || 260});
    else if (o.isAmbientLight) lights.push({l: o, k: 'amb', c: o.color.clone()});
    else if (isSky(o)) skies.push({m: o.material, c: o.material.color.clone()});
  });
  const keep = st && st.key === c.key ? st : null;
  // keep the original day values of lights / skies already known (a re-scan must never take a night value as the day value)
  const known = new Map(); if (keep) { keep.lights.forEach(x => known.set(x.l, x)); keep.skies.forEach(x => known.set(x.m, x)); }
  st = {key: c.key, grp: c.grp, city: c.city, lights: lights.map(x => known.get(x.l) || x), skies: skies.map(x => known.get(x.m) || x),
    fog: keep ? keep.fog : null, bg: keep ? keep.bg : null, win: keep ? keep.win : null, winTried: keep ? keep.winTried : false};
  // outdoor test for rooms: a room with no sky dome is indoors - leave it alone
  st.outdoor = c.key.startsWith('room:') ? st.skies.length > 0 : true;
  S.key = c.key; S.lights = st.lights.length; S.skies = st.skies.length;
}
// value someone else may also set: re-base when it changed under us (same idea as daynight.js own())
function own(o, key, k) { if (o['_rn' + key] === undefined || o[key] !== o['_rnSet' + key]) o['_rn' + key] = o[key]; o[key] = o['_rnSet' + key] = o['_rn' + key] * k; }
function unown(o, key) { if (o['_rn' + key] !== undefined) { if (o[key] === o['_rnSet' + key]) o[key] = o['_rn' + key]; delete o['_rn' + key]; delete o['_rnSet' + key]; } }
function colOwn(slot, col, twT, niT, n, tw) {
  if (!slot.base || slot.set == null || col.getHex() !== slot.set) slot.base = col.clone();
  _c1.copy(slot.base).lerp(twT, tw);
  col.copy(_c1).lerp(niT, n); slot.set = col.getHex(); }

// the night dome: daynight.js keeps its dome inside W3D.root; while root is hidden we draw the same mesh data (shared material) around the eye
function awayDome(s3) {
  if (away) return away; const root = W3D.root; if (!root) return null; let src = null; for (const o of root.children) if (o.name === 'night-sky') { src = o; break; }
  if (!src) return null;
  away = new THREE.Mesh(src.geometry, src.material); away.name = 'night-sky-away'; away.renderOrder = -9; away.frustumCulled = false; away.visible = false; away.matrixAutoUpdate = false;
  const R = src.geometry.parameters && src.geometry.parameters.radius || 6900;
  // XR-safe: read the eye from matrixWorld (never getWorldPosition on the per-eye XR camera; see cities.js QUEST WHITEOUT FIX)
  away.onBeforeRender = (r, sc, cam) => { const sce = document.querySelector('a-scene'), far = sce && sce.camera ? sce.camera.far : 5000;
    const k = Math.min(1, 0.9 * far / R); _v.setFromMatrixPosition(cam.matrixWorld); away.position.copy(_v); away.scale.setScalar(k); away.updateMatrix(); away.matrixWorld.copy(away.matrix); };
  s3.add(away); return away;
}

// warm lit windows on the city's building walls (one Points draw call); in Boston they sit on the real buildings under the Google tiles
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,214,150,0.95)'; g.fillRect(9, 6, 14, 20); const gr = g.createRadialGradient(16, 16, 4, 16, 16, 16); gr.addColorStop(0, 'rgba(255,200,130,0.35)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function buildWindows() {
  st.winTried = true; if (!st.grp) return;
  const MAX = LOW ? 2400 : 5000, tris = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nrm = new THREE.Vector3();
  let total = 0; st.grp.updateMatrixWorld(true);
  st.grp.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position || isSky(o)) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.isMeshBasicMaterial || !m.map) return;   // textured facades only (no roads, water, sky)
    const P = o.geometry.attributes.position, I = o.geometry.index, cnt = I ? I.count : P.count; if (cnt > 600000) return;
    for (let i = 0; i + 2 < cnt; i += 3) { const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
      a.fromBufferAttribute(P, ia).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, ib).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, ic).applyMatrix4(o.matrixWorld);
      e1.subVectors(b, a); e2.subVectors(c, a); nrm.crossVectors(e1, e2); const ar = nrm.length() / 2; if (ar < 4) continue; nrm.normalize();
      if (Math.abs(nrm.y) > 0.2) continue; const top = Math.max(a.y, b.y, c.y), bot = Math.min(a.y, b.y, c.y); if (top - bot < 5) continue;
      total += ar; tris.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, nrm.x, nrm.y, nrm.z, ar, total]); } });
  if (!tris.length) return;
  let seed = 917; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.min(MAX, Math.round(total / 40)), pos = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const t = rnd() * total; let lo = 0, hi = tris.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid][13] < t) lo = mid + 1; else hi = mid; }
    const q = tris[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
    pos[k * 3] = q[0] * w + q[3] * u + q[6] * v + q[9] * 0.35; pos[k * 3 + 1] = Math.max(q[1] * w + q[4] * u + q[7] * v, 3); pos[k * 3 + 2] = q[2] * w + q[5] * u + q[8] * v + q[11] * 0.35; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({size: LOW ? 3.2 : 2.8, map: glowTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, sizeAttenuation: true, toneMapped: false});
  const pts = new THREE.Points(g, mat); pts.name = 'city-night-windows'; pts.frustumCulled = false; pts.visible = false; pts.matrixAutoUpdate = false;
  pts.matrix.copy(st.grp.matrixWorld).invert();   // positions are in world space: undo the group's offset
  st.grp.add(pts); st.win = pts; S.windows = n;
}

function apply(n, tw, side, s3, c) {
  const L = levels();
  const hFloor = c.city ? Math.max(L.hemi, 0.38) : L.hemi;
  const sFloor = c.city ? Math.max(L.sun, 0.24) : L.sun;
  const hemiK = (1 - 0.20 * tw) * (1 - (1 - hFloor) * n);
  const sunK = (1 - 0.10 * tw) * (1 - (1 - sFloor) * n);
  const TC = side < 0 ? SS : SR;
  for (const x of st.lights) { const l = x.l;
    if (x.k === 'hemi') { own(l, 'intensity', hemiK); _c1.copy(x.c).lerp(TC.hemiS, tw); l.color.copy(_c1).lerp(NC.hemiS, n); _c1.copy(x.g).lerp(TC.hemiG, tw); l.groundColor.copy(_c1).lerp(NC.hemiG, n); }
    else if (x.k === 'sun') {
      own(l, 'intensity', sunK); _c1.copy(x.c).lerp(TC.sun, tw); l.color.copy(_c1).lerp(NC.sun, n);
      if (tw > 0.001) { _p1.copy(side < 0 ? SUN_WEST : SUN_EAST).multiplyScalar(x.len); l.position.copy(x.pos).lerp(_p1, tw); }
      else l.position.copy(x.pos);
    }
    else { own(l, 'intensity', hemiK); _c1.copy(x.c).lerp(TC.amb, tw); l.color.copy(_c1).lerp(NC.amb, n); } }
  const skyFade = Math.max(n, tw);
  for (const x of st.skies) x.m.color.copy(x.c).multiply(_tmp.copy(WHITE).lerp(tw > n ? TC.sky : NC.sky, skyFade));
  if (s3.fog && s3.fog !== W3D.fog && s3.fog.color) { if (!st.fog || st.fog.obj !== s3.fog) st.fog = {obj: s3.fog}; colOwn(st.fog, s3.fog.color, TC.fog, NC.fog, n, tw); }
  if (s3.background && s3.background.isColor && s3.background !== W3D.bg) { if (!st.bg || st.bg.obj !== s3.background) st.bg = {obj: s3.background}; colOwn(st.bg, s3.background, TC.fog, NC.fog, n, tw); }
  if (c.city && c.city !== 'boston' && !st.winTried && n > 0.2) { try { buildWindows(); } catch (e) { st.winTried = true; console.warn('roomnight windows', e); } }
  if (st.win) { st.win.visible = n > 0.05; st.win.material.opacity = Math.min(1, n * 1.15); }
  const d = awayDome(s3); if (d) d.visible = skyFade > 0.0005; S.dome = !!(d && d.visible);
  applied = true;
}
const _tmp = new THREE.Color();
function restore(s3) {
  if (st) {
    for (const x of st.lights) { unown(x.l, 'intensity'); x.l.color.copy(x.c); if (x.k === 'hemi') x.l.groundColor.copy(x.g); if (x.k === 'sun' && x.pos) x.l.position.copy(x.pos); }
    for (const x of st.skies) x.m.color.copy(x.c);
    if (st.fog && st.fog.obj && st.fog.base && st.fog.obj.color.getHex() === st.fog.set) st.fog.obj.color.copy(st.fog.base);
    if (st.bg && st.bg.obj && st.bg.base && st.bg.obj.getHex() === st.bg.set) st.bg.obj.copy(st.bg.base);
    st.fog = st.bg = null; if (st.win) st.win.visible = false;
  }
  if (away) away.visible = false; S.dome = false; applied = false;
}

AFRAME.registerSystem('fp-roomnight', { tick: function (t) {
  if (!window.W3D_READY) return; const s3 = this.el.object3D, n = nightN(), tw = twilightN(), side = sunSide(); S.n = n; S.tw = tw;
  const c = where(s3);
  if (!c) { if (applied) restore(s3); if (st) { st = null; S.key = null; } return; }
  if (!st || st.key !== c.key || st.grp !== c.grp) { if (applied) restore(s3); st = null; scan(c); lastScan = t; }
  else if (t - lastScan > 2000) { lastScan = t; if (n > 0.0005 || tw > 0.0005) { const was = st; scan(c); if (st.win === null && was.win) st.win = was.win; } }
  if (!st.outdoor) { if (applied) restore(s3); return; }
  if (n <= 0.0005 && tw <= 0.0005) { if (applied) restore(s3); return; }
  apply(n, tw, side, s3, c); lastN = n;
} });

window.FP_ROOMNIGHT = {stats: () => Object.assign({}, S, {applied, fog: (() => { const f = document.querySelector('a-scene').object3D.fog; return f && f.color ? '#' + f.color.getHexString() : null; })(),
  bg: (() => { const b = document.querySelector('a-scene').object3D.background; return b && b.isColor ? '#' + b.getHexString() : null; })()})};
})();
