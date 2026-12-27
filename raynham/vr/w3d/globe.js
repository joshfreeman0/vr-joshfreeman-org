/* Full Earth (the owner, Mon Nov 30 2026: "why can't i see the whole earth" / "connect it into all the satellite views" / "fly around the earth
   to the buildings and terrain i build ... boston ... london or dubai or anywhere").
   - A curved WGS-84 Earth from free public tiles, no API keys: Esri World Imagery photos draped on AWS Terrain Tiles (Mapzen Terrarium)
     elevation, streamed as a Web-Mercator quadtree around you (z2 whole planet .. z18 street level). Async fetch + createImageBitmap decode,
     at most a few requests in flight, LRU cap on tiles (textures + geometry disposed), tiles past the fog or below the horizon skipped.
     From high up: atmosphere glow, stars, and the real day/night terminator for the current time.
   - Frames: our world is flat (x east, y up, z south). The globe is drawn in the frame of an anchor: home (the Raynham origin), each
     saucer city at its real place (Boston, London, Dubai, ...), or a floating 'free' anchor that re-bases under you while you fly, so "down"
     stays the centre of the Earth wherever you are and nothing jitters. Flying (by yourself) within ~24 km of home or ~9 km of a city
     moves you into that frame without a visible jump, so the builds stand on their real spots.
   - The 16 km hand-built terrain dissolves into the globe over its last 2.2 km (ground-keyed dither, like Real Earth's seams); inside the
     home square and under a city's own ground the globe is not drawn (no z-fighting). Ground level at home: the globe is all past the fog,
     so nothing extra is drawn.
   - Used where Google 3D tiles cannot load. No Google Maps key is published here. Real Earth On/Off and ?realearth=0 turn it off.
   - Go to > Earth places: Whole Earth, Fly to any place..., My builds on Earth (beacons). VR: Whole Earth, Next world city.
     ?spot=whole-earth (also earth / globe), ?earth=<lat>,<lon> or ?earth=<place name>.
   Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community. Elevation: AWS Terrain Tiles (Mapzen Terrarium; USGS, SRTM, ...). */
(function () {
const ggOf = sc => { let g = ggOf.g; if (!g || !g.parent) g = ggOf.g = sc.object3D.getObjectByName('globalGround'); return g; };   // cached: globe.js looked this up with a whole-scene search every frame
'use strict';
const W3D = window.W3D = window.W3D || {};
const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent), q = location.search;
const GOOGLE_HOST = /(^|\.)legacy-site\.invalid$/i.test(location.hostname);
if (window.JFVR_GK) { window.JFVR_GK = null; }   // no Google key in this repo; the Esri/AWS globe stays on
const ENABLED = !GOOGLE_HOST || /[?&]globe=1/.test(q);
const forced = /[?&]realearth=1/.test(q) ? true : /[?&]realearth=0/.test(q) ? false : null;
const PREF = 'jfvr.globe';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const G = W3D.globe = {enabled: ENABLED, on: ENABLED && (forced !== null ? forced : lsGet(PREF) !== 'off'), visible: false, frame: null, stats: () => stats()};
if (!ENABLED) return;

/* ---------- WGS-84 ---------- */
const A_ = 6378137, F_ = 1 / 298.257223563, E2 = F_ * (2 - F_), B_ = A_ * (1 - F_), D2R = Math.PI / 180, R_MEAN = 6371000;
function ecef(latR, lonR, h, o) { const s = Math.sin(latR), c = Math.cos(latR), N = A_ / Math.sqrt(1 - E2 * s * s);
  o[0] = (N + h) * c * Math.cos(lonR); o[1] = (N + h) * c * Math.sin(lonR); o[2] = (N * (1 - E2) + h) * s; return o; }
function geodetic(x, y, z) { const p = Math.hypot(x, y), lon = Math.atan2(y, x); let lat = Math.atan2(z, p * (1 - E2)), h = 0;
  for (let i = 0; i < 5; i++) { const s = Math.sin(lat), N = A_ / Math.sqrt(1 - E2 * s * s), c = Math.cos(lat); h = Math.abs(c) > 1e-9 ? p / c - N : Math.abs(z) - B_; lat = Math.atan2(z, p * (1 - E2 * N / (N + h))); }
  return {lat: lat / D2R, lon: lon / D2R, h}; }
function kxy(lat) { const p = lat * D2R; return {kx: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), ky: 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p)}; }
function geoDist(la1, lo1, la2, lo2) { const a = la1 * D2R, b = la2 * D2R, dl = (lo2 - lo1) * D2R, h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(dl / 2) ** 2; return 2 * R_MEAN * Math.asin(Math.min(1, Math.sqrt(h))); }

/* ---------- frames: local = T(x, sy, z) * [e; u; -n] * (p - o) ---------- */
const LON0 = -71.06797286566898, LAT0 = 41.928658149882345, KX = 82938.7775, KY = 111071.9356;
// height of sea level in each frame's local y (Real Earth's anchors: home y = metres above sea; each city's pad sits at local y 0)
const SY = {home: 0, london: -20.75, dubai: -6, boston: -3, saintjohn: -4, bangkok: -2, hongkong: -4};
function mkFrame(kind, name, lat, lon, x, z, sy) {
  const F = {kind, name, lat, lon, x, z, sy, M: new THREE.Matrix4(), Mi: new THREE.Matrix4()}; Object.assign(F, kxy(lat));
  if (kind === 'home') { F.kx = KX; F.ky = KY; }
  const la = lat * D2R, lo = lon * D2R, sl = Math.sin(la), cl = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo), o = ecef(la, lo, 0, [0, 0, 0]);
  const e = [-so, co, 0], n = [-sl * co, -sl * so, cl], u = [cl * co, cl * so, sl], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  F.M.set(e[0], e[1], e[2], x - dot(e, o), u[0], u[1], u[2], sy - dot(u, o), -n[0], -n[1], -n[2], z + dot(n, o), 0, 0, 0, 1);
  F.Mi.copy(F.M).invert(); F.up = u; F.o = o; return F; }
const ANCH = () => (W3D.realEarth && W3D.realEarth.anchors) || {};
function homeFrame() { return mkFrame('home', 'home', LAT0, LON0, 0, 0, SY.home); }
function cityFrame(id) { const A = ANCH()[id], D = W3D.cities && W3D.cities.DEFS && W3D.cities.DEFS[id]; if (!A || !D) return null;
  return mkFrame('city', id, A.lat, A.lon, D.x, D.z, SY[id] != null ? SY[id] : 0); }
// where a lat/lon sits in a frame's own (flat, linear) coordinates: the hand-built worlds were laid out this way
function toLocalLin(F, lat, lon) { return {x: F.x + (lon - F.lon) * F.kx, z: F.z - (lat - F.lat) * F.ky}; }
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function localToGeo(F, x, y, z) { _v.set(x, y, z).applyMatrix4(F.Mi); return geodetic(_v.x, _v.y, _v.z); }

/* ---------- tile sources ---------- */
const IMG = (z, x, y) => 'https://' + ((x + y) & 1 ? 'services' : 'server') + '.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + y + '/' + x;
const DEM = (z, x, y) => 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png';
const MAXZ = LITE ? 16 : QUEST ? 17 : 18, EZ0 = 7, EZ1 = 12, EG = 129;
const CAP = LITE ? 110 : QUEST ? 230 : 420, CONC = LITE ? 4 : QUEST ? 6 : 8, THR = LITE ? 2.6 : QUEST ? 1.9 : 1.3;
const ANISO = LITE ? 1 : 4;

/* ---------- shared uniforms ---------- */
const _SU = (W3D.seasonKit && W3D.seasonKit.U) || {};
const U = {uSun: {value: new THREE.Vector3(1, 0, 0)}, uNight: {value: 0}, uSpace: {value: 0}, uBox: {value: new THREE.Vector4(0, 0, 0, 0)}, uBoxF: {value: new THREE.Vector2(0, 1)}, uGain: {value: 1.18}, uFlat: {value: new THREE.Vector4(0, 0, 0, 1)}, uFlatY: {value: new THREE.Vector2(0, -3)}, uSnow: _SU.uSnow || {value: 0}, uFall: _SU.uFall || {value: 0}, uDorm: _SU.uDorm || {value: 0}};
/* Dec 3 2026 (Boston blinking fix): under a saucer city built at street level (Boston), the satellite ground is levelled to just under
   our street level (uFlatY.x) inside a radius, easing back to the real terrain over a ring; water (at sea level, uFlatY.y) stays put.
   Without it the real hills / fill (0..26 m) and our flat streets, parks and building feet crossed each other everywhere = z-fighting. */
const FLAT = {boston: [-1900, 500, 3700, 5200, -0.25]};   // city-local centre x, z, full radius, fade-out radius, ground y
function flatAdj(x, z, y) { const u = U.uFlat.value; if (!(u.z > 0) || y == null) return y; const d = Math.hypot(x - u.x, z - u.y), s = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const k = (1 - s(u.z, u.w, d)) * s(U.uFlatY.value.y + 0.15, U.uFlatY.value.y + 0.65, y); return y + (U.uFlatY.value.x - y) * k; }
const TILE_VS = `#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
uniform vec3 uCenter; uniform vec4 uFlat; uniform vec2 uFlatY; varying vec2 vUv; varying vec3 vN; varying vec2 vW; varying float vWy;
void main() { vUv = uv; vN = uCenter + position; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; vWy = wp.y;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  if (uFlat.z > 0.0) { float k = (1.0 - smoothstep(uFlat.z, uFlat.w, length(wp.xz - uFlat.xy))) * smoothstep(uFlatY.y + 0.15, uFlatY.y + 0.65, wp.y); mvPosition += viewMatrix * vec4(0.0, (uFlatY.x - wp.y) * k, 0.0, 0.0); }   // view-space delta: keeps modelViewMatrix precision
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;
const TILE_FS = `#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
uniform sampler2D map; uniform vec3 uSun; uniform float uNight; uniform float uSpace; uniform vec4 uBox; uniform vec2 uBoxF; uniform float uGain; uniform float uSnow; uniform float uFall; uniform float uDorm;
varying vec2 vUv; varying vec3 vN; varying vec2 vW; varying float vWy;
void main() {
  #include <logdepthbuf_fragment>
  if (uBoxF.x > 0.5) { vec2 c = (uBox.xy + uBox.zw) * 0.5, hs = (uBox.zw - uBox.xy) * 0.5; vec2 dd = abs(vW - c) - (hs - uBoxF.y);
    float k = clamp(max(dd.x, dd.y) / uBoxF.y, 0.0, 1.0); vec2 jc = floor(vW * 0.05); float jd = fract(52.9829189 * fract(dot(jc, vec2(0.06711056, 0.00583715))));
    if (k < jd) discard; }
  vec3 col = texture2D(map, vUv).rgb * uGain;
  if (uSpace < 0.5 && (uSnow > 0.01 || uFall > 0.01 || uDorm > 0.01)) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    float water = smoothstep(0.02, 0.09, col.b - max(col.r, col.g)) + (1.0 - smoothstep(-2.4, -1.4, vWy));
    float land = clamp(1.0 - water, 0.0, 1.0);
    float veg = clamp(smoothstep(-0.01, 0.05, col.g - col.b) * smoothstep(-0.02, 0.03, col.g - col.r) * 1.8, 0.0, 1.0) * land;
    col = mix(col, vec3(0.46, 0.24, 0.09) * (0.55 + lum * 2.4), uFall * veg * 0.45);
    col = mix(col, vec3(lum) * vec3(1.18, 1.05, 0.86), uDorm * veg * 0.35);
    if (uSnow > 0.01) {
      float nz = fract(sin(dot(floor(vW * 0.08), vec2(12.9898, 78.233))) * 43758.5453);
      float scov = smoothstep(0.15, 0.85, uSnow * 1.2 - nz * 0.25) * land;
      col = mix(col, vec3(0.84, 0.88, 0.94) * (0.88 + 0.12 * nz), scov * 0.68);
    }
  }
  float sd = dot(normalize(vN), uSun), day = smoothstep(-0.10, 0.16, sd);
  col *= mix(mix(vec3(1.0), vec3(0.18, 0.21, 0.30), uNight), vec3(mix(0.3, 1.0, day)), uSpace);   // moonlit at night like the local world; from space the real terminator
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
function tileMat(tex, center) {
  const u = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {map: {value: tex}, uCenter: {value: new THREE.Vector3(center[0], center[1], center[2])}}, U);
  return new THREE.ShaderMaterial({uniforms: u, vertexShader: TILE_VS, fragmentShader: TILE_FS, fog: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2}); }

/* ---------- tiles ---------- */
const NEW = 0, LOADING = 1, READY = 2, FAILED = -1;
const tiles = new Map(); let frameNo = 0, nReady = 0, inflight = 0, loadsDone = 0, loadsFailed = 0;
function mercLat(z, y) { const n = Math.PI * (1 - 2 * y / (1 << z)); return Math.atan(Math.sinh(n)); }
function tile(z, x, y) { const k = z + '/' + x + '/' + y; let t = tiles.get(k); if (t) return t;
  t = {k, z, x, y, st: NEW, used: 0, want: 0, kids: null, mesh: null};
  const la0 = mercLat(z, y + 1), la1 = mercLat(z, y), lo0 = x / (1 << z) * 2 * Math.PI - Math.PI, lo1 = (x + 1) / (1 << z) * 2 * Math.PI - Math.PI;
  t.la0 = la0; t.la1 = la1; t.lo0 = lo0; t.lo1 = lo1;
  const c = ecef((la0 + la1) / 2, (lo0 + lo1) / 2, 0, [0, 0, 0]); t.c = c; const cn = Math.hypot(c[0], c[1], c[2]); t.n = [c[0] / cn, c[1] / cn, c[2] / cn];
  let r = 0, ang = 0; const p = [0, 0, 0];
  for (const la of [la0, la1, (la0 + la1) / 2]) for (const lo of [lo0, lo1, (lo0 + lo1) / 2]) { ecef(la, lo, 0, p); r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]));
    const pn = Math.hypot(p[0], p[1], p[2]); ang = Math.max(ang, Math.acos(Math.min(1, (p[0] * t.n[0] + p[1] * t.n[1] + p[2] * t.n[2]) / pn))); }
  t.r = r + 9000; t.ang = ang; t.size = (lo1 - lo0) * A_ * Math.cos((la0 + la1) / 2);
  tiles.set(k, t); return t; }
function kids(t) { if (!t.kids) { const z = t.z + 1, x = t.x * 2, y = t.y * 2; t.kids = [tile(z, x, y), tile(z, x + 1, y), tile(z, x, y + 1), tile(z, x + 1, y + 1)]; } return t.kids; }

// elevation tiles (z7..z12), kept as 129 x 129 metre grids
const dem = new Map(); let demN = 0;
let decodeCanvas = null;
function pixels(bmp) { const w = bmp.width, h = bmp.height;
  if (!decodeCanvas) decodeCanvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), {width: w, height: h});
  if (decodeCanvas.width !== w) { decodeCanvas.width = w; decodeCanvas.height = h; }
  const g = decodeCanvas.getContext('2d', {willReadFrequently: true}); g.clearRect(0, 0, w, h); g.drawImage(bmp, 0, 0); return g.getImageData(0, 0, w, h).data; }
function loadBitmap(url, sig) {
  return fetch(url, {mode: 'cors', credentials: 'omit', signal: sig}).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.blob(); })
    .then(b => typeof createImageBitmap === 'function' ? createImageBitmap(b) : new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(b); })); }
function demTile(z, x, y) { const k = z + '/' + x + '/' + y; let d = dem.get(k); if (d) { d.used = frameNo; return d; }
  d = {k, used: frameNo, g: null}; dem.set(k, d);
  d.p = loadBitmap(DEM(z, x, y)).then(bmp => { const px = pixels(bmp), W = bmp.width, g = new Float32Array(EG * EG);
    for (let j = 0; j < EG; j++) for (let i = 0; i < EG; i++) { const sx = Math.min(W - 1, Math.round(i / (EG - 1) * (W - 1))), sy = Math.min(W - 1, Math.round(j / (EG - 1) * (W - 1))), o = (sy * W + sx) * 4;
      const h = px[o] * 256 + px[o + 1] + px[o + 2] / 256 - 32768; g[j * EG + i] = h > 0 ? h : 0; }
    if (bmp.close) bmp.close(); d.g = g; demN++; return d; }).catch(() => { d.g = null; d.bad = true; return d; });
  if (dem.size > 140) { const arr = [...dem.values()].filter(e => e.g || e.bad).sort((a, b) => a.used - b.used); for (let i = 0; i < arr.length - 110; i++) dem.delete(arr[i].k); }
  return d; }
function demSample(d, u, v) { const g = d.g; if (!g) return 0; const fx = Math.min(EG - 1.001, Math.max(0, u * (EG - 1))), fy = Math.min(EG - 1.001, Math.max(0, v * (EG - 1))), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j;
  return (g[j * EG + i] * (1 - a) + g[j * EG + i + 1] * a) * (1 - b) + (g[(j + 1) * EG + i] * (1 - a) + g[(j + 1) * EG + i + 1] * a) * b; }
// ground height (m above sea) under a lat/lon from the finest elevation tile we have
function heightAt(lat, lon) { const X = (lon + 180) / 360, s = Math.sin(lat * D2R), Y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
  for (let z = EZ1; z >= EZ0; z--) { const n = 1 << z, x = Math.floor(X * n), y = Math.floor(Y * n), d = dem.get(z + '/' + x + '/' + y); if (d && d.g) return demSample(d, X * n - x, Y * n - y); }
  return null; }

function buildGeom(t, dd) {
  const N = t.z < 5 ? 32 : LITE ? 12 : 16, n1 = N + 1, verts = n1 * n1 + 4 * n1, pos = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), p = [0, 0, 0], H = new Float32Array(n1 * n1);
  const zf = dd ? 1 << (t.z - dd.z) : 1, ox = dd ? t.x - dd.x * zf : 0, oy = dd ? t.y - dd.y * zf : 0, c = t.c;
  for (let j = 0; j < n1; j++) { const la = mercLat(t.z, t.y + j / N); for (let i = 0; i < n1; i++) { const lo = t.lo0 + (t.lo1 - t.lo0) * i / N;
    const h = dd ? demSample(dd, (ox + i / N) / zf, (oy + j / N) / zf) : 0; H[j * n1 + i] = h; ecef(la, lo, h, p); const o = j * n1 + i;
    pos[o * 3] = p[0] - c[0]; pos[o * 3 + 1] = p[1] - c[1]; pos[o * 3 + 2] = p[2] - c[2]; uv[o * 2] = i / N; uv[o * 2 + 1] = j / N; } }
  const idx = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, cc = a + n1, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
  // skirts hang below each edge so neighbouring tiles at other levels never show a crack
  const sk = t.size * 0.02 + 30; let s = n1 * n1;
  const edges = [[0, 1, 0, 0], [0, 1, N, 0], [0, 0, 0, 1], [N, 0, 0, 1]];   // (i0, di, j0, dj): top, bottom, left, right
  edges.forEach(([i0, di, j0, dj], ei) => { const base = s;
    for (let k = 0; k < n1; k++) { const i = di ? k : i0, j = dj ? k : j0, la = mercLat(t.z, t.y + j / N), lo = t.lo0 + (t.lo1 - t.lo0) * i / N; ecef(la, lo, H[j * n1 + i] - sk, p);
      pos[s * 3] = p[0] - c[0]; pos[s * 3 + 1] = p[1] - c[1]; pos[s * 3 + 2] = p[2] - c[2]; uv[s * 2] = i / N; uv[s * 2 + 1] = j / N; s++; }
    for (let k = 0; k < N; k++) { const i = di ? k : i0, j = dj ? k : j0, a = j * n1 + i, b = (dj ? j + 1 : j) * n1 + (di ? i + 1 : i), a2 = base + k, b2 = base + k + 1;
      idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); } });   // both windings: skirts face either way
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; }

function startLoad(t) {
  t.st = LOADING; inflight++; const tok = t.tok = (t.tok || 0) + 1; const ac = typeof AbortController !== 'undefined' ? new AbortController() : null; t.ac = ac;
  let dd = null; if (t.z >= EZ0) { const ze = Math.min(t.z, EZ1), sh = t.z - ze; dd = demTile(ze, t.x >> sh, t.y >> sh); dd.z = ze; dd.x = t.x >> sh; dd.y = t.y >> sh; }
  Promise.all([loadBitmap(IMG(t.z, t.x, t.y), ac && ac.signal), dd ? dd.p : null]).then(([bmp]) => {
    inflight--; if (t.tok !== tok || t.st !== LOADING) { if (bmp.close) bmp.close(); return; } t.ac = null;
    const tex = new THREE.Texture(bmp); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = ANISO; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
    tex.onUpdate = () => { const im = tex.image; if (im && im.close) im.close(); };   // uploaded: free the decoded copy
    const m = new THREE.Mesh(buildGeom(t, dd && dd.g ? dd : null), tileMat(tex, t.c)); m.position.set(t.c[0], t.c[1], t.c[2]); m.matrixAutoUpdate = false; m.updateMatrix();
    m.raycast = () => {}; m.visible = false; m.name = 'globe-tile'; m.renderOrder = -2; group.add(m); t.mesh = m; t.st = READY; nReady++; loadsDone++;
  }).catch(e => { inflight--; if (t.tok !== tok) return; t.ac = null; if (t.st === LOADING) { t.st = e && e.name === 'AbortError' ? NEW : FAILED; if (t.st === FAILED) { loadsFailed++; t.failT = performance.now(); } } });
}
function dispose(t) { if (t.mesh) { group.remove(t.mesh); t.mesh.geometry.dispose(); const mt = t.mesh.material; if (mt.uniforms.map.value) { const im = mt.uniforms.map.value.image; mt.uniforms.map.value.dispose(); if (im && im.close) im.close(); } mt.dispose(); t.mesh = null; }
  if (t.st === READY) nReady--; if (t.st === LOADING && t.ac) t.ac.abort(); t.st = NEW; }

/* ---------- scene objects ---------- */
let group = null, base = null, atmo = null, shell = null, beaconG = null, built = false;
const ATMO_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vNv; varying vec3 vV;
void main() { vNv = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`;
const ATMO_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uA; varying vec3 vNv; varying vec3 vV;
void main() {
  #include <logdepthbuf_fragment>
  float r = 1.0 - abs(dot(normalize(vNv), normalize(vV))); float i = pow(r, 3.0) * 1.6 + pow(r, 12.0) * 2.0;
  gl_FragColor = vec4(vec3(0.32, 0.58, 1.0) * i * uA, 1.0);
}`;
const SHELL_VS = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHELL_FS = `uniform float uA; varying vec3 vD;
float hs(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() { vec3 d = normalize(vD); vec3 p = d * 360.0, i = floor(p), f = fract(p) - 0.5; float h = hs(i);
  float s = step(0.986, h) * smoothstep(0.32, 0.0, length(f)) * (0.35 + 0.65 * fract(h * 97.0));
  gl_FragColor = vec4(vec3(s), uA); }`;
const AU = {uA: {value: 0}}, SU = {uA: {value: 0}};
function build(sc) {
  built = true; const s3 = sc.object3D;
  group = new THREE.Group(); group.name = 'globe'; group.matrixAutoUpdate = false; s3.add(group);
  // a plain ellipsoid 6 km down: covers the poles (Web Mercator stops at 85 degrees) and any gap while the first tiles arrive
  const bg = new THREE.SphereGeometry(1, 64, 32); bg.rotateX(Math.PI / 2); bg.scale(A_ - 6000, A_ - 6000, B_ - 6000);
  base = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({color: 0x10263f, fog: true})); base.name = 'globe-base'; base.raycast = () => {}; base.renderOrder = -3; group.add(base);
  const ag = new THREE.SphereGeometry(1, 96, 48); ag.scale(A_ + 90000, A_ + 90000, A_ + 90000);
  atmo = new THREE.Mesh(ag, new THREE.ShaderMaterial({uniforms: AU, vertexShader: ATMO_VS, fragmentShader: ATMO_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  atmo.name = 'globe-atmosphere'; atmo.raycast = () => {}; atmo.frustumCulled = false; group.add(atmo);
  shell = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({uniforms: SU, vertexShader: SHELL_VS, fragmentShader: SHELL_FS, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor}));
  shell.name = 'globe-space'; shell.renderOrder = -8; shell.frustumCulled = false; shell.raycast = () => {}; shell.visible = false; s3.add(shell);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) roots.push(tile(2, x, y));
  buildBeacons(); }
const roots = [];

/* ---------- builds on Earth: beacons seen from high up (public places only) ---------- */
function homeLL(x, z) { return {lat: LAT0 - z / KY, lon: LON0 + x / KX}; }
const BUILDS = [
  // [id, label, lat, lon, alt for the fly-to, group]  (home-area builds collapse into one beacon from far away)
  ['fowling-pond', 'Raynham', homeLL(-520, -280).lat, homeLL(-520, -280).lon, 900, 'home', 'pond'],
  ['taunton-library', 'Taunton Public Library', 41.90294, -71.09212, 700, 'home', 'taunton-library'],
  ['raynham-center', 'Raynham Center', 41.94843, -71.07337, 700, 'home', 'raynham'],
  ['boston', 'Boston', 42.36055, -71.05035, 1500, 'boston', null],
  ['walker', 'MIT Walker Memorial', 42.35937, -71.08830, 700, 'boston', 'walker'],
  ['fenway', 'Fenway / Lansdowne St', 42.34670, -71.09720, 700, 'boston', null],
  ['london', 'London', 51.575359, 0.111801, 1500, 'london', null],
  ['dubai', 'Dubai', 25.19515, 55.27315, 2000, 'dubai', null],
  ['saintjohn', 'Saint John NB', 45.27255, -66.06395, 1200, 'saintjohn', null],
  ['bangkok', 'Bangkok', 13.74420, 100.49260, 1200, 'bangkok', null],
  ['hongkong', 'Hong Kong', 22.29350, 114.17190, 1500, 'hongkong', null]
];
const WORLD = [['Raynham', 41.9264, -71.0743, 2500], ['Boston', 42.3554, -71.0605, 2500], ['London', 51.5074, -0.1278, 3000], ['Dubai', 25.1972, 55.2744, 3000],
  ['Paris', 48.8584, 2.2945, 2500], ['New York', 40.7580, -73.9855, 3000], ['Tokyo', 35.6812, 139.7671, 3500], ['Sydney', -33.8568, 151.2153, 2500],
  ['Rio de Janeiro', -22.9519, -43.2105, 3000], ['Giza pyramids', 29.9792, 31.1342, 2000], ['Rome', 41.8902, 12.4922, 2500], ['Grand Canyon', 36.1069, -112.1129, 6000]];
const beacons = [];
function labelTex(txt) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.font = 'bold 44px system-ui, sans-serif'; const w = Math.min(500, g.measureText(txt).width + 40);
  g.fillStyle = 'rgba(10,26,34,0.72)'; const x0 = (512 - w) / 2; g.beginPath(); if (g.roundRect) g.roundRect(x0, 14, w, 68, 18); else g.rect(x0, 14, w, 68); g.fill();
  g.strokeStyle = 'rgba(255,215,120,0.9)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffe08a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function buildBeacons() {
  beaconG = new THREE.Group(); beaconG.name = 'globe-beacons'; group.add(beaconG);
  const lineMat = new THREE.LineBasicMaterial({color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const add = (id, label, lat, lon, kind) => { const p = ecef(lat * D2R, lon * D2R, 0, [0, 0, 0]), pn = Math.hypot(p[0], p[1], p[2]), up = [p[0] / pn, p[1] / pn, p[2] / pn];
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, up[0], up[1], up[2]], 3));
    const line = new THREE.Line(lg, lineMat); line.position.set(p[0], p[1], p[2]); line.frustumCulled = false; line.raycast = () => {};
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: labelTex(label), transparent: true, depthWrite: false, sizeAttenuation: false, fog: false})); sp.raycast = () => {};
    sp.center.set(0.5, 0); const o = new THREE.Group(); o.add(line); o.add(sp); o.visible = false; beaconG.add(o);
    beacons.push({id, label, lat, lon, kind, o, line, sp, p, up}); };
  BUILDS.forEach(b => add(b[0], b[1], b[2], b[3], b[5]));
  const hp = homeLL(-520, -280); add('home-area', 'Raynham \u00b7 Raynham \u00b7 Taunton', hp.lat, hp.lon, 'area');
}
function updateBeacons(F, cam, alt) {
  if (!beaconG) return; const show = alt > 2500; beaconG.visible = show; if (!show) return;
  const g = localToGeo(F, cam.x, cam.y, cam.z);
  for (const b of beacons) {
    const d = geoDist(g.lat, g.lon, b.lat, b.lon), farView = alt >= 150000 || d >= 400000;
    let vis = d > 2500 || alt > 6000;   // not right on top of it
    if (b.kind === 'home' || b.kind === 'boston' && b.id !== 'boston') vis = vis && !farView; else if (b.kind === 'area') vis = vis && farView;
    b.o.visible = vis; if (!vis) continue;
    const len = Math.min(400000, Math.max(300, alt * 0.12)); b.line.scale.setScalar(len);
    b.sp.position.set(b.p[0] + b.up[0] * len, b.p[1] + b.up[1] * len, b.p[2] + b.up[2] * len); b.sp.scale.set(0.16, 0.03, 1); }
}

/* ---------- per-frame selection ---------- */
const _cam = new THREE.Vector3(), _ce = [0, 0, 0], _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();
let drawn = new Set(), want = [], selT = 0;
function select(F, camLocal, cam3, K, fogFar, alt) {
  frameNo++; _v.copy(camLocal).applyMatrix4(F.Mi); _ce[0] = _v.x; _ce[1] = _v.y; _ce[2] = _v.z;
  const rc = Math.hypot(_ce[0], _ce[1], _ce[2]), cn = [_ce[0] / rc, _ce[1] / rc, _ce[2] / rc], th = Math.acos(Math.min(1, B_ / Math.max(rc, B_ + 1))) + 0.06;
  _pm.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  const next = new Set(); want = [];
  /* Quest perf (Dec 8 2026): tiles that sit wholly inside the part of the home square where TILE_FS discards every pixel (the hand-built
     terrain covers it) are neither loaded nor drawn. Same picture; at ground level at home that was 300-600 draw calls and 250-450k
     triangles of fully discarded tiles (discard also defeats the early depth test on the headset GPU). */
  const hb = QUEST && U.uBoxF.value.x > 0.5 ? U.uBox.value : null, hf = U.uBoxF.value.y;
  const hidden = !hb ? () => false : t => { _sph.center.set(t.c[0], t.c[1], t.c[2]).applyMatrix4(F.M); const r = (t.r - 9000) * 1.1 + 50, s = _sph.center;   // t.r carries +9 km for heights; sideways the tile is t.r - 9000
    return s.x - r > hb.x + hf && s.x + r < hb.z - hf && s.z - r > hb.y + hf && s.z + r < hb.w - hf; };
  const visit = t => {
    t.used = frameNo;
    if (hidden(t)) return;
    const ca = cn[0] * t.n[0] + cn[1] * t.n[1] + cn[2] * t.n[2]; if (Math.acos(Math.max(-1, Math.min(1, ca))) - t.ang > th) return;   // behind the horizon
    const dx = t.c[0] - _ce[0], dy = t.c[1] - _ce[1], dz = t.c[2] - _ce[2], d = Math.max(1, Math.hypot(dx, dy, dz) - t.r);
    if (fogFar && d > fogFar * 1.03) return;                                                                 // all inside the fog
    if (t.st === FAILED && performance.now() - (t.failT || 0) > 30000) t.st = NEW;
    if (t.st !== READY) { if (t.st === NEW) want.push([t, t.z * 1e7 + Math.min(d, 1e9) * 1e-3]); return; }
    const err = t.size / 256 / d * K;
    _sph.center.set(t.c[0], t.c[1], t.c[2]).applyMatrix4(F.M); _sph.radius = t.r * 1.25; const inF = _fr.intersectsSphere(_sph);
    if (t.z < MAXZ && err > (inF ? THR : THR * 5)) { const ks = kids(t); let ok = true;
      for (const c of ks) { if (c.st === READY || hidden(c)) continue; if (c.st === FAILED) { if (performance.now() - (c.failT || 0) > 30000) c.st = NEW; ok = false; continue; }
        ok = false; if (c.st === NEW) want.push([c, c.z * 1e7 + (inF ? 0 : 5e6) + Math.min(d, 1e9) * 1e-3]); }
      if (ok) { for (const c of ks) visit(c); return; } }
    next.add(t); };
  for (const r of roots) visit(r);
  drawn.forEach(t => { if (!next.has(t) && t.mesh) t.mesh.visible = false; }); next.forEach(t => { if (t.mesh) t.mesh.visible = true; }); drawn = next;
  // start the most useful loads: coarse levels first (whole-planet cover), then what's in view and nearest
  want.sort((a, b) => a[1] - b[1]); for (const [t] of want) { if (inflight >= CONC) break; if (t.st === NEW) startLoad(t); }
  // abort loads nobody wants any more
  if (frameNo % 30 === 0) tiles.forEach(t => { if (t.st === LOADING && frameNo - t.used > 90) dispose(t); });
  // LRU
  if (nReady > CAP) { const arr = []; tiles.forEach(t => { if (t.st === READY && t.z > 2 && !drawn.has(t) && frameNo - t.used > 2) arr.push(t); }); arr.sort((a, b) => a.used - b.used);
    for (let i = 0; i < arr.length && nReady > CAP * 0.9; i++) dispose(arr[i]); }
  if (frameNo % 600 === 0) prune();
  return drawn.size; }
function prune() {   // forget idle never-loaded branches (keeps the tree small after flying around the planet)
  const walk = t => { if (!t.kids) return; let idle = true; for (const k of t.kids) { walk(k); if (!(k.st === NEW && !k.kids && frameNo - k.used > 1200)) idle = false; }
    if (idle) { t.kids.forEach(k => tiles.delete(k.k)); t.kids = null; } };
  roots.forEach(walk); }

/* ---------- edge dissolve of the hand-built terrain (home only) ---------- */
function patchEdge(mat) { if (!mat || mat.userData.gEdge) return; mat.userData.gEdge = 1;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.uniforms.gBox = U.uBox; sh.uniforms.gBoxF = U.uBoxF; sh.uniforms.gHomeEdge = HE;
    sh.vertexShader = 'varying vec2 vGeW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 gw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n gw = instanceMatrix * gw;\n#endif\n vGeW = (modelMatrix * gw).xz; }');
    sh.fragmentShader = 'uniform vec4 gBox; uniform vec2 gBoxF; uniform float gHomeEdge; varying vec2 vGeW;\n' + sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main() {\n if (gHomeEdge > 0.5 && gBoxF.x > 0.5) { vec2 gc0 = (gBox.xy + gBox.zw) * 0.5, ghs = (gBox.zw - gBox.xy) * 0.5; vec2 gdd = abs(vGeW - gc0) - (ghs - gBoxF.y);\n' +
      '  float gk = clamp(max(gdd.x, gdd.y) / gBoxF.y, 0.0, 1.0); vec2 gjc = floor(vGeW * 0.05); float gjd = fract(52.9829189 * fract(dot(gjc, vec2(0.06711056, 0.00583715)))); if (gk > gjd) discard; }\n'); };
  mat.customProgramCacheKey = () => prevKey() + '|gedge'; mat.needsUpdate = true; }
const HE = {value: 0};
let edgeDone = false, hiddenOurs = [];
function edgeSetup() { if (edgeDone || !W3D.rings || !W3D.rings.far) return; edgeDone = true; [].concat(W3D.rings.far.material).forEach(patchEdge); }
function hideFlat(on) { const root = W3D.root; if (!root) return;
  if (on && !hiddenOurs.length) root.children.forEach(o => { if (!o.isMesh || !o.visible) return; const p = o.geometry && o.geometry.parameters, col = o.material && o.material.color && o.material.color.getHex();
    if (p && p.width === 400000 || col === 0x56643c) { o.visible = false; hiddenOurs.push(o); } });   // the old flat far plane + ring curtains
  else if (!on && hiddenOurs.length) { hiddenOurs.forEach(o => { o.visible = true; }); hiddenOurs = []; } }

/* ---------- frame management ---------- */
let F = null, jumped = true, ownTP = false, rootHidByUs = false, pinned = false, cityKeepOn = null, lastCam = new THREE.Vector3(), haveLast = false;
function setFrame(nf) { F = nf; G.frame = F; const RE = W3D.realEarth; if (RE) { RE.A = F; RE.anchor = F.kind === 'free' ? 'free' : F.name; RE.pin = F.kind === 'free' && pinned; } group && (group.matrix.copy(F.M), group.matrixWorldNeedsUpdate = true); }
function rigMove(dx, dy, dz) { const rig = document.getElementById('rig'); if (!rig) return; const p = rig.object3D.position; p.x += dx; p.y += dy; p.z += dz;
  const ph = rig.components['w3d-physics']; if (ph) ph.prev.copy(p); }
function freeFlying() { const S = W3D.saucer; return !!(window.JFVR && JFVR.fly) && !(S && S.seat && S.seat() >= 0) && !W3D.launchFlight && !(W3D.arrival && W3D.arrival.active) && !W3D.spaceView && !W3D.inRoom; }
function cityNear(c) { const D = W3D.cities && W3D.cities.DEFS, cur = W3D.cities && W3D.cities.current && W3D.cities.current(); if (!D) return null;
  if (cur && D[cur] && ANCH()[cur] && Math.hypot(c.x - D[cur].x, c.z - D[cur].z) < 13000) return cur;
  for (const k in D) if (ANCH()[k] && Math.hypot(c.x - D[k].x, c.z - D[k].z) < 3500) return k; return null; }
function decideByLocal(c) { const k = cityNear(c); if (k) { pinned = false; return setFrame(cityFrame(k)); }
  if (Math.hypot(c.x, c.z) < 30000 && !(F && F.kind === 'free' && pinned && Math.hypot(c.x - F.x, c.z - F.z) < 200000)) { pinned = false; return setFrame(homeFrame()); }
  if (!F || F.kind !== 'free') { const g = localToGeo(F || homeFrame(), c.x, c.y, c.z); setFrame(mkFrame('free', 'free', g.lat, g.lon, c.x, c.z, F ? F.sy : 0)); } }
function enterFrame(nf, c, cityId) {   // seamless move into another frame at the same place on Earth (same lat/lon, same height above sea)
  const g = localToGeo(F, c.x, c.y, c.z), p = toLocalLin(nf, g.lat, g.lon), y = nf.sy + (c.y - F.sy);
  ownTP = true; rigMove(p.x - c.x, y - c.y, p.z - c.z); ownTP = false; pinned = false; setFrame(nf);
  if (cityId && W3D.cities) { if (!(W3D.cities.current() === cityId)) W3D.cities.enter(cityId); else W3D.cities.enter(cityId); }
  if (window.JFVR && JFVR.hud) JFVR.hud(cityId ? 'Arriving: ' + ((W3D.cities.DEFS[cityId] || {}).name || cityId) : 'Back over Raynham');
  lastCam.set(p.x, y, p.z); }
function manageFrame(c, alt) {
  if (jumped || !F) { jumped = false; decideByLocal(c); return; }
  if (F.kind === 'home') { const k = cityNear(c); if (k) return setFrame(cityFrame(k)); if (Math.hypot(c.x, c.z) > 30000) { const g = localToGeo(F, c.x, c.y, c.z); setFrame(mkFrame('free', 'free', g.lat, g.lon, c.x, c.z, F.sy)); } return; }
  if (F.kind === 'city') { const D = W3D.cities.DEFS[F.name]; if (Math.hypot(c.x - D.x, c.z - D.z) > 13000) { const g = localToGeo(F, c.x, c.y, c.z); setFrame(mkFrame('free', 'free', g.lat, g.lon, c.x, c.z, F.sy)); } return; }
  // free: a city scene arriving under you (saucer landing) takes its own frame
  const cur = W3D.cities && W3D.cities.current && W3D.cities.current(), D = W3D.cities && W3D.cities.DEFS;
  if (cur && D[cur] && ANCH()[cur] && Math.hypot(c.x - D[cur].x, c.z - D[cur].z) < 6000 && !freeFlying()) return setFrame(cityFrame(cur));
  const g = localToGeo(F, c.x, c.y, c.z);
  if (freeFlying()) {
    if (geoDist(g.lat, g.lon, LAT0, LON0) < 24000) return enterFrame(homeFrame(), c, null);
    const AN = ANCH(); for (const k in AN) { if (k === 'home' || !W3D.cities.DEFS[k]) continue; if (geoDist(g.lat, g.lon, AN[k].lat, AN[k].lon) < 9000) return enterFrame(cityFrame(k), c, k); } }
  // floating origin: re-base under the camera (height above sea kept; the frame tilts with the Earth so down stays down)
  const dA = Math.hypot(c.x - F.x, c.z - F.z), thr = alt > 20000 ? 0 : Math.max(1500, alt * 0.5);
  if (dA > thr && dA > 1) { const pv = pinned; setFrame(mkFrame('free', 'free', g.lat, g.lon, c.x, c.z, F.sy)); pinned = pv && dA < 200000; }
}

/* ---------- ground under the globe (flying into the Alps stops you; walking works away from home) ---------- */
let gCache = {k: '', v: null};
function globeGroundY(x, z) { if (!F) return null; const k = Math.round(x) + ',' + Math.round(z) + ',' + F.lat.toFixed(6); if (gCache.k === k) return gCache.v;
  const g = localToGeo(F, x, F.sy, z); const h = heightAt(g.lat, g.lon); let v = null;
  if (h !== null) { const p = ecef(g.lat * D2R, g.lon * D2R, h, [0, 0, 0]); _w.set(p[0], p[1], p[2]).applyMatrix4(F.M); v = _w.y; }
  else { const p = ecef(g.lat * D2R, g.lon * D2R, 0, [0, 0, 0]); _w.set(p[0], p[1], p[2]).applyMatrix4(F.M); v = _w.y; }
  v = F.kind === 'city' ? flatAdj(x, z, v) : v; gCache = {k, v}; return v; }
function gHook(x, z, y, g0) { if (!G.visible || !F || W3D.roomPhys) return null;
  if (F.kind === 'home' && Math.max(Math.abs(x), Math.abs(z)) <= 16384) return null;
  if (F.kind === 'city') { if (W3D.cityH && W3D.cityH(x, z) !== null) return null; const D = W3D.cities.DEFS[F.name]; if (Math.hypot(x - D.x, z - D.z) < 1200) return null; }
  // Walker Memorial (boston frame): its grade equals the flat terrain (0), so the test below could not tell its
  // ground / steps from bare terrain and the globe's elevation (~-3.8 m) pulled visitors down toward the basement. Keep Walker's own ground.
  if (F.kind === 'city' && F.name === 'boston' && W3D.walker && W3D.walker.P) { const WP = W3D.walker.P; if (Math.hypot(x - WP.x, z - WP.z) < 90) return null; }
  const tb = W3D.terrainH ? W3D.terrainH(x, z) : g0; if (Math.abs(g0 - tb) > 0.01) return null;   // a floor or another site's hook set it: keep
  return globeGroundY(x, z); }

/* ---------- day/night ---------- */
function sunEcef(d) { const t = d.getTime() / 864e5 + 2440587.5 - 2451545.0, L = (280.46 + 0.9856474 * t) % 360, gM = (357.528 + 0.9856003 * t) % 360 * D2R;
  const lam = (L + 1.915 * Math.sin(gM) + 0.02 * Math.sin(2 * gM)) * D2R, eps = (23.439 - 4e-7 * t) * D2R, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), gmst = ((280.46061837 + 360.98564736629 * t) % 360) * D2R, lon = ra - gmst;
  return [Math.cos(dec) * Math.cos(lon), Math.cos(dec) * Math.sin(lon), Math.sin(dec)]; }
// a saucer city inside the globe: its own sky box, far ground and sea planes give way to the satellite Earth; the buildings stay standing on it
let treated = null;
function cityTreat(cg, on) {
  if (on) { if (treated === cg && t0Treat(cg)) return; if (treated && treated !== cg) cityTreat(treated, false); treated = cg;
    const bb = new THREE.Box3(), sz = new THREE.Vector3(); cg.updateMatrixWorld(true); const off = cg.userData.gOff = cg.userData.gOff || [];
    cg.traverse(o => { if (!o.isMesh || !o.visible || o.userData.gKeep || /saucer|fountain|beacon/i.test(o.name || '')) return; if (o.isInstancedMesh) return;
      bb.setFromObject(o); bb.getSize(sz); const big = Math.max(sz.x, sz.z);
      if (big > 20000 || big >= 1500 && sz.y < 60) { o.visible = false; off.push(o); } else o.userData.gKeep = 1; });
    cg.userData.gT = performance.now(); return; }
  (cg.userData.gOff || []).forEach(o => { o.visible = true; }); cg.userData.gOff = []; cg.traverse(o => { if (o.userData) delete o.userData.gKeep; }); if (treated === cg) treated = null;
}
function t0Treat(cg) { return performance.now() - (cg.userData.gT || 0) < 4000; }   // re-scan every 4 s for late-built layers
function hookNight() { const RE = W3D.realEarth; if (!RE || RE._gN) return; RE._gN = 1; const o = RE.setNight; RE.setNight = n => { U.uNight.value = n; if (o) o(n); }; }

/* ---------- attribution ---------- */
let attrEl = null;
function attribution(vis) { if (!attrEl) { attrEl = document.createElement('div'); attrEl.id = 'globeattr';
    attrEl.style.cssText = 'position:fixed;left:8px;bottom:3px;z-index:12;font:10px/1.2 system-ui,sans-serif;color:#fff;opacity:.55;pointer-events:none;text-shadow:0 0 2px #000,0 0 3px #000;max-width:70vw;display:none';
    attrEl.textContent = 'Imagery \u00a9 Esri, Maxar, Earthstar Geographics, GIS User Community \u00b7 Terrain: AWS Terrain Tiles (Mapzen)'; document.body.appendChild(attrEl); }
  const d = vis ? '' : 'none'; if (attrEl.style.display !== d) attrEl.style.display = d; }

/* ---------- going places ---------- */
function toast(s, ms) { if (W3D.toast) W3D.toast(s, ms); else if (window.JFVR && JFVR.hud) JFVR.hud(s); }
function setFlyOn() { if (!window.JFVR) return; JFVR.fly = true; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ON'); JFVR.flyRadius = Math.max(JFVR.flyRadius || 0, 1e7); JFVR.flyMaxY = 3e7; JFVR.groundAt = W3D.groundAt; }
function aim(pitch, yaw) { const sc = document.querySelector('a-scene'), lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'];
  const rig = document.getElementById('rig'); if (rig && yaw !== undefined) rig.object3D.rotation.y = yaw;
  if (lc && sc && !sc.is('vr-mode')) { lc.pitchObject.rotation.x = pitch; lc.yawObject.rotation.y = 0; } }
function camLocal(o) { const sc = document.querySelector('a-scene'); return sc.camera.getWorldPosition(o || new THREE.Vector3()); }
// fly to any lat/lon: alt = metres above the ground, back = metres south of it (you face north, looking down at it)
G.flyTo = function (lat, lon, alt, name, o) { o = o || {}; if (!G.on) setGlobe(true); if (!F || !built) return false;
  if (W3D.saucer && W3D.saucer.seat && W3D.saucer.seat() >= 0) { toast('Leave the saucer first'); return false; }
  setFlyOn(); alt = alt || 1500; const back = o.back != null ? o.back : alt > 100000 ? 0 : alt * 1.1;
  let nf = null, city = null; const AN = ANCH(), C = W3D.cities;
  if (geoDist(lat, lon, LAT0, LON0) < 22000) nf = homeFrame();
  else for (const k in AN) { if (k !== 'home' && C && C.DEFS[k] && geoDist(lat, lon, AN[k].lat, AN[k].lon) < 8000) { city = k; nf = cityFrame(k); break; } }
  if (C && C.current && C.current() && C.current() !== city) C.leave();
  if (city) C.enter(city); if (!nf) { nf = mkFrame('free', 'free', lat, lon, 200000, -200000, 0); }
  pinned = nf.kind === 'free'; setFrame(nf);
  const p = nf.kind === 'free' ? {x: nf.x, z: nf.z} : toLocalLin(nf, lat, lon), h = heightAt(lat, lon), y = nf.sy + (h || 0) + alt;
  const sc = document.querySelector('a-scene'), cw = camLocal(), rig = document.getElementById('rig');
  ownTP = true; rigMove(p.x - cw.x, 0, p.z + back - cw.z); rig.object3D.position.y = y - (cw.y - rig.object3D.position.y); { const ph = rig.components['w3d-physics']; if (ph) ph.prev.copy(rig.object3D.position); } ownTP = false;
  aim(o.pitch != null ? o.pitch : -Math.atan2(alt, Math.max(back, 1)), 0); setTimeout(() => aim(o.pitch != null ? o.pitch : -Math.atan2(alt, Math.max(back, 1))), 300);
  if (name) toast(name); return true; };
G.wholeEarth = function () { const c = camLocal(); const g = F ? localToGeo(F, c.x, c.y, c.z) : {lat: LAT0, lon: LON0}; return G.flyTo(g.lat, g.lon, 12.5e6, 'Whole Earth - fly anywhere (higher = faster)', {back: 0, pitch: -Math.PI / 2 + 0.02}); };
G.flyToBuild = function (id) { const b = BUILDS.find(x => x[0] === id); if (!b) return false;
  if (b[6] && W3D.spots && W3D.spots[b[6]] && b[5] === 'home') { if (window.goWorld) window.goWorld(b[6]); else W3D.spots[b[6]](); return true; }
  return G.flyTo(b[2], b[3], b[4], b[1]); };
G.geocode = function (s) { s = String(s || '').trim(); const m = s.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/); if (m) return Promise.resolve({lat: +m[1], lon: +m[2], name: s});
  const w = WORLD.find(x => x[0].toLowerCase() === s.toLowerCase()); if (w) return Promise.resolve({lat: w[1], lon: w[2], name: w[0], alt: w[3]});
  return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(s), {headers: {'Accept': 'application/json'}}).then(r => r.json())
    .then(a => a && a[0] ? {lat: +a[0].lat, lon: +a[0].lon, name: (a[0].display_name || s).split(',').slice(0, 2).join(',')} : null).catch(() => null); };
G.flyToName = function (s) { return G.geocode(s).then(r => { if (!r) { toast('Could not find "' + s + '"'); return false; } return G.flyTo(r.lat, r.lon, r.alt || 2500, r.name); }); };
let worldI = -1; G.nextCity = () => { worldI = (worldI + 1) % WORLD.length; const w = WORLD[worldI]; return G.flyTo(w[1], w[2], w[3], w[0]); };
G.places = WORLD; G.builds = BUILDS;
// Real Earth's own "fly to a lat/lon" helpers keep working without Google tiles
function hookRE() { const RE = W3D.realEarth; if (!RE || RE._gHook) return; RE._gHook = 1;
  const oLL = RE.goLatLon; RE.goLatLon = (name, lat, lon, o) => { o = o || {};
    if (!G.on || !F) return oLL ? oLL(name, lat, lon, o) : null;
    if (o.pin) { const back = o.back || 900, nf = mkFrame('free', 'free', lat, lon, 200000, -200000 - back, 0); pinned = true; setFrame(nf);
      const gy = o.ground || 0, y = gy + (o.up || 320); setFlyOn(); ownTP = true; W3D.teleportTo(nf.x, y, nf.z + back, 0); ownTP = false; setFlyOn();
      const pitch = -Math.atan2(o.up || 320, back); aim(pitch); setTimeout(() => aim(pitch), 800); setTimeout(() => aim(pitch), 2500); toast(name);
      const r = {x: nf.x, y, z: nf.z + back, tx: nf.x, tz: nf.z}; if (o.done) setTimeout(() => o.done(r), 0); return r; }
    const r = oLL(name, lat, lon, o); jumped = true; return r; };
  RE.goGeo = (lat, lon, alt) => G.flyTo(lat, lon, alt || 600, null);
  RE.toggle = () => { setGlobe(!G.on); };
  const oc = W3D.cityKeep; W3D.cityKeep = (x, z) => (G.on && F && F.kind === 'city' && W3D.cities && W3D.cities.current() === F.name) || (oc ? oc(x, z) : false); }
function setGlobe(v) { G.on = !!v; lsSet(PREF, G.on ? 'on' : 'off'); const RE = W3D.realEarth; if (RE) { RE.on = G.on; try { localStorage.setItem('jfvr.realEarth', G.on ? 'on' : 'off'); } catch (e) {}
    const b = document.getElementById('realearthbtn'); if (b) { b.textContent = 'Real Earth: ' + (G.on ? 'On' : 'Off'); b.classList.toggle('on', G.on); }
    const vb = document.getElementById('realearthvr'); if (vb) { const tx = vb.querySelector('a-text'); if (tx) tx.setAttribute('value', 'Real Earth: ' + (G.on ? 'On' : 'Off')); } }
  toast('Real Earth ' + (G.on ? 'on (whole Earth)' : 'off')); }
G.setOn = setGlobe;

/* ---------- menu entries ---------- */
function menus() {
  W3D.spots = W3D.spots || {};
  W3D.spots['whole-earth'] = () => G.wholeEarth();
  const ui = document.getElementById('ui'), inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools') || ui;
  if (inbox && !document.getElementById('globeearth')) {
    const mk = (id, label, fn, w) => { const b = document.createElement('button'); b.id = id; b.type = 'button'; if (w) b.dataset.w = w; b.textContent = label; b.addEventListener('click', ev => { ev.stopPropagation(); fn(); }); inbox.appendChild(b); return b; };
    mk('globeearth', 'Whole Earth (fly anywhere)', () => { if (window.goWorld) window.goWorld('whole-earth'); else G.wholeEarth(); });
    mk('globefind', 'Fly to any place\u2026', () => { const s = window.prompt('Fly to a place: a city, landmark, address or "lat, lon"', 'London'); if (s) G.flyToName(s); });
    mk('globebuilds', 'My builds on Earth', () => buildsBox());
  }
  const fly = document.querySelector('[fly-toggle]'); if (fly && !document.getElementById('globevr')) {
    const mkV = (id, label, col, fn) => { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('position', '1.7 -1.8 0'); p.setAttribute('width', '0.8'); p.setAttribute('height', '0.26'); p.setAttribute('material', 'shader:flat;color:' + col);
      const tx = document.createElement('a-text'); tx.setAttribute('align', 'center'); tx.setAttribute('color', '#111'); tx.setAttribute('width', '1.9'); tx.setAttribute('value', label); p.appendChild(tx);
      p.addEventListener('click', fn); fly.parentNode.appendChild(p); };
    mkV('globevr', 'Whole Earth', '#9fe3ff', () => G.wholeEarth());
    mkV('globecityvr', 'Next world city', '#9fe3ff', () => G.nextCity());
  }
}
function buildsBox() { let box = document.getElementById('globebox'); if (box && box.style.display !== 'none') { box.style.display = 'none'; return; }
  if (!box) { box = document.createElement('div'); box.id = 'globebox'; box.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:40;background:rgba(10,26,34,.94);border:1px solid #c9a24a;border-radius:12px;padding:8px;max-height:70vh;overflow:auto;font:15px system-ui,sans-serif;min-width:240px'; document.body.appendChild(box); }
  box.innerHTML = ''; const row = (t, fn, c) => { const e = document.createElement('div'); e.textContent = t; e.style.cssText = 'color:' + (c || '#fff') + ';padding:8px 12px;cursor:pointer;border-radius:6px';
    e.onmouseenter = () => { e.style.background = '#2d6a8a'; }; e.onmouseleave = () => { e.style.background = ''; }; e.onclick = () => { box.style.display = 'none'; fn(); }; box.appendChild(e); };
  row('Whole Earth (orbit)', () => G.wholeEarth(), '#9fe3ff'); BUILDS.forEach(b => row(b[1], () => G.flyToBuild(b[0])));
  WORLD.slice(2).forEach(w => row(w[0] + ' (satellite)', () => G.flyTo(w[1], w[2], w[3], w[0]), '#cfe8f0')); row('Close', () => {}, '#c9a24a'); box.style.display = ''; }

/* ---------- system ---------- */
const _c = new THREE.Vector3();
AFRAME.registerSystem('w3d-globe', {
  init: function () { const go = () => { if (this.started) return; this.started = true; const RE = W3D.realEarth; if (RE) { RE.on = G.on; } hookRE(); hookNight(); menus(); setTimeout(menus, 3000); setTimeout(menus, 9000);
      const tp = W3D.teleportTo; if (tp && !tp._g) { W3D.teleportTo = function () { if (!ownTP) jumped = true; return tp.apply(this, arguments); }; W3D.teleportTo._g = 1; }
      W3D.gHooks = W3D.gHooks || []; W3D.gHooks.push(gHook);
      const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(), ea = new URLSearchParams(location.search).get('earth');
      if (/^(whole-earth|earth|globe|full-earth)$/.test(sp) || ea) { const t0 = performance.now(); const w = () => { if (built && F && !(W3D.arrival && W3D.arrival.active) && performance.now() - t0 > 2500) { if (ea) G.flyToName(ea); else G.wholeEarth(); } else setTimeout(w, 400); }; setTimeout(w, 1500); } };
    if (window.W3D_READY) go(); else { window.addEventListener('w3d-ready', go); (function w() { if (window.W3D_READY) go(); else setTimeout(w, 500); })(); } },
  tick: function (t, dt) {
    const sc = this.el; if (!this.started || !sc.camera || !W3D.root) return;
    if (!built) build(sc); edgeSetup();
    const RE = W3D.realEarth, googleOn = RE && RE.tiles && RE.tiles.group && RE.tiles.group.visible;
    const show = G.on && W3D.active !== false && !W3D.spaceView && !W3D.inRoom && !W3D.launchFlight && !googleOn;
    sc.camera.getWorldPosition(_c);
    if (!show) { if (G.visible) { G.visible = false; group.visible = false; shell.visible = false; hideFlat(false); { const gg = ggOf(sc); if (gg) gg.layers.set(0); } HE.value = 0; U.uBoxF.value.x = 0; if (rootHidByUs) { W3D.root.visible = true; rootHidByUs = false; } if (treated) cityTreat(treated, false); attribution(false); } jumped = true; return; }
    manageFrame(_c, Math.max(0, _c.y - (F ? F.sy : 0)));
    const alt = Math.max(0, _c.y - (globeGroundY(_c.x, _c.z) ?? F.sy));
    group.matrix.copy(F.M); group.matrixWorldNeedsUpdate = true;
    if (!G.visible) { G.visible = true; group.visible = true; }
    // home world only in its own frame; the flat far plane and the roam disc give way to the globe
    const city = W3D.cities && W3D.cities.current && W3D.cities.current();
    if (F.kind !== 'home') { if (W3D.root.visible) { W3D.root.visible = false; rootHidByUs = true; } }
    else if (rootHidByUs) { if (!city) W3D.root.visible = true; rootHidByUs = false; }
    hideFlat(true); const gg = ggOf(sc); if (gg) { gg.visible = false; gg.layers.set(31); } if (RE && RE.fallback) RE.fallback.visible = false;
    // where the globe is not drawn: the home square (dissolving over its last 2.2 km) or under a city's own ground
    if (F.kind === 'home') { U.uBox.value.set(-16384, -16384, 16384, 16384); U.uBoxF.value.set(1, 2200); HE.value = 1; }
    else if (F.kind === 'city' && city === F.name) { const cg = sc.object3D.getObjectByName('city-' + city); HE.value = 0;
      if (cg && cg.visible) cityTreat(cg, true);
      if (false) { if (!cg.userData.gBox || t - cg.userData.gBoxT > 5000) { const bb = new THREE.Box3(); cg.traverse(o => { if (o.isMesh && o.geometry && !/saucer|beacon|sky/i.test(o.name || '')) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b2 = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (b2.max.y - b2.min.y < 80) bb.union(b2); } });
          const D = W3D.cities.DEFS[city], cl = (v, a, b) => Math.max(a, Math.min(b, v)); cg.userData.gBox = bb.isEmpty() ? null : [cl(bb.min.x, D.x - 4000, D.x), cl(bb.min.z, D.z - 4000, D.z), cl(bb.max.x, D.x, D.x + 4000), cl(bb.max.z, D.z, D.z + 4000)]; cg.userData.gBoxT = t; }
        const b = cg.userData.gBox; if (b) { U.uBox.value.set(b[0], b[1], b[2], b[3]); U.uBoxF.value.set(1, 120); } else U.uBoxF.value.x = 0; } else U.uBoxF.value.x = 0; U.uBoxF.value.x = 0; }
    else { U.uBoxF.value.x = 0; HE.value = 0; }
    { const fl = F.kind === 'city' && FLAT[F.name], Dc = fl && W3D.cities.DEFS[F.name]; if (fl && Dc) { U.uFlat.value.set(Dc.x + fl[0], Dc.z + fl[1], fl[2], fl[3]); U.uFlatY.value.set(fl[4], F.sy); } else U.uFlat.value.z = 0; }
    if (treated && (F.kind !== 'city' || city !== F.name || treated.name !== 'city-' + city)) cityTreat(treated, false);
    // fly higher, see further: fog and far plane open with height (past the city's street haze too)
    const f = sc.object3D.fog; let fogFar = 0;
    if (f && f.far !== undefined) { if (F.kind !== 'home') { f.near = Math.max(f.near, 2500 + alt * 3); f.far = Math.max(f.far, 14000 + alt * 12); } fogFar = f.far; }
    const needFar = Math.max(fogFar * 1.4, alt > 1000 ? alt * 4 + 2e5 : 0); if (sc.camera.far < needFar) { sc.camera.far = needFar; sc.camera.updateProjectionMatrix(); }
    if (window.JFVR && JFVR.fly && (JFVR.flyRadius || 0) >= 1e6 && (JFVR.flyMaxY || 0) < 3e7) JFVR.flyMaxY = 3e7;
    // space: black sky with stars, atmosphere rim, sunlit side from orbit
    const sp = Math.min(1, Math.max(0, (alt - 30000) / 370000)); U.uSpace.value = sp * sp * (3 - 2 * sp);
    if (t - (this.sunT || 0) > 10000) { this.sunT = t; const s = sunEcef(new Date()); U.uSun.value.set(s[0], s[1], s[2]); if (window.JFVR_NIGHT && JFVR_NIGHT.n != null) U.uNight.value = JFVR_NIGHT.n; }
    AU.uA.value = Math.min(1, Math.max(0, (alt - 15000) / 100000)); atmo.visible = AU.uA.value > 0.001; base.visible = alt > 15000;
    SU.uA.value = Math.min(1, Math.max(0, (alt - 25000) / 175000)); shell.visible = SU.uA.value > 0.002;
    if (shell.visible) { shell.position.copy(_c); shell.scale.setScalar(sc.camera.far * 0.45); }
    // tiles
    const xr = sc.renderer.xr && sc.renderer.xr.isPresenting, cam3 = xr ? sc.renderer.xr.getCamera() : sc.camera;
    const hpx = xr ? 1700 : sc.renderer.domElement.height || 720, fov = xr ? 100 : sc.camera.fov || 80, K = hpx / (2 * Math.tan(fov * D2R / 2));
    cam3.updateMatrixWorld(); const n = select(F, _c, cam3, K, fogFar, alt);
    G.drawn = n; updateBeacons(F, _c, alt);
    if (t - (this.atT || 0) > 1000) { this.atT = t; attribution(n > 0 || alt > 15000); }
  }
});
function stats() { let loading = 0; tiles.forEach(t => { if (t.st === LOADING) loading++; }); const c = camLocal(); const g = F ? localToGeo(F, c.x, c.y, c.z) : null;
  return {on: G.on, visible: G.visible, frame: F && {kind: F.kind, name: F.name, lat: +F.lat.toFixed(5), lon: +F.lon.toFixed(5), x: Math.round(F.x), z: Math.round(F.z), sy: F.sy}, pinned,
    cam: g && {lat: +g.lat.toFixed(5), lon: +g.lon.toFixed(5), h: Math.round(g.h)}, drawn: G.drawn, ready: nReady, loading, inflight, nodes: tiles.size, dem: dem.size, done: loadsDone, failed: loadsFailed, space: +U.uSpace.value.toFixed(2)}; }
})();
