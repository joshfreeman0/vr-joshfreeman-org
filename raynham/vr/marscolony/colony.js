/* Mars Colony (Raynham, Dec 2 2026; the owner: "redesign the look of the dance club and the whole mars base at vr.joshfreeman.org/raynham to look
   very different"). An all-ages, school-safe Mars base built from scratch for vr.joshfreeman.org/raynham: no club, no lounge, no age notice.
   Mounted INSIDE the Raynham page by FP_ROOMS through the adapter /raynham/vr/rooms/mars.js (contract vr/ROOMS.md), so the rocket and
   the menus reach Mars with no page change and the same WebXR session. Raynham's own controls stay on (WASD / arrows, mouse or
   touch look, Quest thumbstick walk, snap turn, laser teleport and the .btn lasers); this module only builds, animates and cleans up.
   Look: sunlit butterscotch sky (Day / Sunset / Starry), rust-ochre craters and mesas, Phobos + Deimos; white-ceramic, brushed-titanium,
   teal-glass and solar-gold buildings: Geodesic Bio-Dome (garden, trees, fountain), Rainbow Dance Pavilion (LED floor, holo planets,
   synth console with cheerful WebAudio music, dancing astronauts), Habitat Towers, Solar Array Ridge, Rover Garage + rovers,
   Mission Control Observatory (turning dish), Earth Return Rocket Pad (white-and-teal shuttle, Return to Raynham).
   API: mountColony(sceneEl, rootEl, ctx) -> {ready, spawnFor(spot), ground, blocked, go(name), sky(mode), music(on)}; unmountColony();
   isMounted(). Lean for Quest: Lambert / Phong /
   Basic materials, instancing for tiles, ribs, panels, windows and rocks, no shadows, canvas text. */
let cur = null;
const DEG = Math.PI / 180;
const L = {   // landmarks, room-local metres (plaza at 0,0; yaw 0 looks toward -z)
  dome: {x: 0, z: -54, r: 20}, pavilion: {x: 54, z: -8, r: 14}, observatory: {x: -54, z: -8, r: 9.5},
  garage: {x: 46, z: 40}, pad: {x: 0, z: 80, r: 12}, solar: {x: -118, z: 10},
  towers: [{x: -36, z: -46, h: 16}, {x: 36, z: -48, h: 13}, {x: -64, z: 30, h: 19}, {x: -20, z: -78, h: 11}]
};
const yawTo = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz)) / DEG;
const SPOTS = {
  plaza: {x: 0, z: 24, yaw: 0}, pad: {x: 0, z: 70.5, yaw: 0}, rocket: {x: -3.5, z: 68, yaw: yawTo(-3.5, 68, -6.5, 63.5)},
  dome: {x: 0, z: -37, yaw: 0}, pavilion: {x: 41, z: -8, yaw: -90}, observatory: {x: -33, z: 4, yaw: yawTo(-33, 4, -54, -8)},
  garage: {x: 27, z: 22, yaw: yawTo(27, 22, 46, 40)}, solar: {x: -86, z: 22, yaw: yawTo(-86, 22, -118, 10)}, towers: {x: -24, z: -30, yaw: yawTo(-24, -30, -36, -46)}
};
const ALIAS = {djstage: 'pavilion', dance: 'pavilion', club: 'pavilion', lounge: 'pavilion', stage: 'pavilion', rainbow: 'pavilion',
  gallery: 'observatory', mission: 'observatory', control: 'observatory', hotel: 'towers', habitat: 'towers', bar: 'dome', biodome: 'dome',
  garden: 'dome', rover: 'garage', rovers: 'garage', colony: 'plaza', home: 'plaza', shuttle: 'rocket', earth: 'rocket', arrive: 'pad'};
export function spotFor(spot) { let k = String(spot || 'pad').toLowerCase().replace(/[^a-z]/g, ''); k = ALIAS[k] || k; return Object.assign({name: SPOTS[k] ? k : 'pad'}, SPOTS[k] || SPOTS.pad); }

/* ---------- terrain (one height function shared by the mesh, physics and props) ---------- */
const CRATERS = [[170, -130, 32, 4], [-210, 190, 46, 6], [260, 230, 24, 3], [-70, -270, 40, 5], [340, -20, 28, 3.5], [-330, -150, 56, 7], [120, 300, 34, 4]];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rawH(x, z) {
  let h = 2.4 * Math.sin(x * 0.012 + 1.3) * Math.cos(z * 0.010 - 0.4) + 1.3 * Math.sin((x + z) * 0.026) + 0.6 * Math.sin(x * 0.061 - z * 0.043) + 0.35 * Math.cos(x * 0.11 + z * 0.09);
  h += 11 * Math.exp(-Math.pow((x + 122) / 30, 2)) * sstep(-150, -60, z) * (1 - sstep(80, 160, z));   // Solar Array Ridge (west)
  for (const [cx, cz, R, D] of CRATERS) { const d = Math.hypot(x - cx, z - cz) / R; if (d < 1.6) h += (d < 1 ? -D * (1 - d * d) : 0) + D * 0.55 * Math.exp(-Math.pow((d - 1) / 0.16, 2)); }
  return h;
}
export function terrainH(x, z) { const r = Math.hypot(x, z); return r < 88 ? 0 : rawH(x, z) * sstep(88, 135, r); }
function solids() {   // walls for walking (circles [x, z, r]); the dome and pavilion use rings with doorways
  const c = [[L.observatory.x, L.observatory.z, L.observatory.r], [L.pad.x, L.pad.z + 2, 3.2], [L.pad.x + 7.5, L.pad.z + 2, 2.2], [0, 0, 2.6]];
  for (const t of L.towers) c.push([t.x, t.z, 5.4]);
  return c;
}
let SOL = solids();
export function blocked(x, z) {
  for (const s of SOL) if ((x - s[0]) * (x - s[0]) + (z - s[1]) * (z - s[1]) < s[2] * s[2]) return true;
  { const dx = x - L.dome.x, dz = z - L.dome.z, d = Math.hypot(dx, dz); if (d > L.dome.r - 0.9 && d < L.dome.r + 0.6) { const a = Math.atan2(dx, dz); if (Math.abs(a) > 0.24) return true; } if (d < 2.6) return true; }
  { const g = L.garage, ry = Math.atan2(g.x, g.z), wx = x - g.x, wz = z - g.z, lx = wx * Math.cos(ry) - wz * Math.sin(ry), lz = wx * Math.sin(ry) + wz * Math.cos(ry); if (Math.abs(lz) < 9.5 && Math.abs(lx) < 7.6 && Math.abs(lx) > 6.6) return true; if (lz > 8.6 && lz < 9.6 && Math.abs(lx) < 7.6) return true; }
  { const p = L.pavilion, lx = x - p.x, lz = z - p.z; if (lx > 8.4 && lx < 11 && Math.abs(lz) < 2.2) return true; }   // synth console
  for (const m of (cur && cur.mesas) || []) if (Math.hypot(x - m[0], z - m[1]) < m[2]) return true;
  return false;
}

/* ---------- small helpers ---------- */
function mk(T, root) {
  const H = {T, root, geos: [], mats: [], texs: []};
  H.mat = (k, o) => { const m = new T[k](o || {}); H.mats.push(m); return m; };
  H.geo = g => { H.geos.push(g); return g; };
  H.mesh = (g, m, x, y, z, parent) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); (parent || root).add(o); return o; };
  H.col = hex => new T.Color(hex);
  return H;
}
function wrap(g, text, maxW) { const words = String(text).split(' '), out = []; let c = ''; for (const w of words) { const t = c ? c + ' ' + w : w; if (g.measureText(t).width > maxW && c) { out.push(c); c = w; } else c = t; } if (c) out.push(c); return out; }
function canvasTex(H, w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new H.T.CanvasTexture(cv); t.colorSpace = H.T.SRGBColorSpace; t.anisotropy = 4; H.texs.push(t); return t; }
function signTex(H, title, sub, o) { o = o || {};
  return canvasTex(H, 1024, o.tall ? 512 : 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, o.bg0 || '#ffffff'); gr.addColorStop(1, o.bg1 || '#e6f3f4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = o.band || '#18a7b5'; g.fillRect(0, 0, w, 26); g.fillStyle = '#e8b54a'; g.fillRect(0, h - 18, w, 18);
    g.textAlign = 'center'; g.fillStyle = o.fg || '#0d3440'; g.font = 'bold ' + (o.big || 92) + 'px "Trebuchet MS", Arial, sans-serif';
    const tl = wrap(g, title, w - 80); let y = sub ? (o.tall ? 150 : 128) : h / 2 + 30; if (tl.length > 1) y -= 40;
    for (const l of tl) { g.fillText(l, w / 2, y); y += (o.big || 92) * 1.05; }
    if (sub) { g.fillStyle = o.sub || '#1b7f8a'; g.font = '42px "Trebuchet MS", Arial, sans-serif'; for (const l of wrap(g, sub, w - 90)) { g.fillText(l, w / 2, y + 6); y += 50; } }
  }); }
function sign(H, title, sub, w, x, y, z, ry, o) { o = o || {}; const hh = w * (o.tall ? 0.5 : 0.3125);
  const m = H.mesh(H.geo(new H.T.PlaneGeometry(w, hh)), H.mat('MeshBasicMaterial', {map: signTex(H, title, sub, o), toneMapped: false, side: o.double ? H.T.DoubleSide : H.T.FrontSide}), x, y, z); m.rotation.y = ry || 0;
  if (!o.noPost) { const pm = cur.M.titan; for (const s of [-1, 1]) { const p = H.mesh(cur.G.post, pm, x + Math.cos(ry || 0) * s * (w * 0.42), (y - hh / 2) / 2, z - Math.sin(ry || 0) * s * (w * 0.42)); p.scale.y = Math.max(0.2, y - hh / 2); } }
  return m; }
/* laser / mouse / tap button: A-Frame plane with class btn (Raynham's lasers and cursor raycast .btn) + a canvas face */
function button(H, rootEl, x, y, z, ryDeg, w, h, label, fn, col) { col = col || {};
  const e = document.createElement('a-entity'); e.setAttribute('position', x + ' ' + y + ' ' + z); e.setAttribute('rotation', '0 ' + ryDeg + ' 0');
  const hit = document.createElement('a-plane'); hit.setAttribute('class', 'btn'); hit.setAttribute('width', w); hit.setAttribute('height', h); hit.setAttribute('material', 'shader:flat;transparent:true;opacity:0');
  hit.addEventListener('click', ev => { try { fn(ev); } catch (er) { console.log('mars colony: ' + er); } }); e.appendChild(hit);
  const tex = canvasTex(H, 512, Math.round(512 * h / w), (g, W, Hh) => { g.fillStyle = col.under || '#f7f8f6'; g.fillRect(0, 0, W, Hh); g.fillStyle = col.bg || '#18a7b5'; g.beginPath(); if (g.roundRect) g.roundRect(4, 4, W - 8, Hh - 8, 28); else g.rect(4, 4, W - 8, Hh - 8); g.fill();
    g.strokeStyle = col.edge || '#ffffff'; g.lineWidth = 7; g.stroke(); g.fillStyle = col.fg || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 64; g.font = 'bold ' + fs + 'px "Trebuchet MS", Arial, sans-serif'; while (g.measureText(label).width > W - 40 && fs > 26) { fs -= 3; g.font = 'bold ' + fs + 'px "Trebuchet MS", Arial, sans-serif'; } g.fillText(label, W / 2, Hh / 2 + 3); });
  const face = new H.T.Mesh(H.geo(new H.T.PlaneGeometry(w, h)), H.mat('MeshBasicMaterial', {map: tex, toneMapped: false})); face.position.z = 0.004;
  e.addEventListener('loaded', () => e.object3D.add(face)); rootEl.appendChild(e); cur.els.push(e); return {e, tex}; }

/* ---------- sky: gradient dome + sun + stars, three moods ---------- */
const MOODS = {
  day: {top: '#e2ad78', mid: '#f2cfa4', hor: '#fbe8d2', sun: '#fff6e6', glow: '#fff0d4', fog: '#f1cfa5', fogN: 260, fogF: 1900, dir: 2.1, dirC: '#fff0dc', hemi: 1.05, hemiS: '#ffe2bd', hemiG: '#b8643a', stars: 0, sunEl: 52, sunAz: 140, emis: 0.55},
  sunset: {top: '#7a4a52', mid: '#d98a58', hor: '#ffc58a', sun: '#e6f2ff', glow: '#8fbcff', fog: '#d99a6e', fogN: 220, fogF: 1700, dir: 1.35, dirC: '#ffc89a', hemi: 0.75, hemiS: '#ffb98a', hemiG: '#6a3424', stars: 0.25, sunEl: 7, sunAz: 245, emis: 0.9},
  starry: {top: '#03061a', mid: '#0b1433', hor: '#26305a', sun: '#000000', glow: '#000000', fog: '#141a33', fogN: 160, fogF: 1300, dir: 0.42, dirC: '#bcd0ff', hemi: 0.42, hemiS: '#7f8fd0', hemiG: '#3a2030', stars: 1, sunEl: 40, sunAz: 60, emis: 1.35}
};
function buildSky(H) { const T = H.T;
  const u = {top: {value: H.col('#d99a5e')}, mid: {value: H.col('#f0c28e')}, hor: {value: H.col('#fbe3c4')}, sunC: {value: H.col('#fff')}, glowC: {value: H.col('#fff')}, sunDir: {value: new T.Vector3(0, 1, 0)}, sunOn: {value: 1}};
  const m = H.mat('ShaderMaterial', {uniforms: u, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, hor, sunC, glowC, sunDir; uniform float sunOn; varying vec3 vD; void main(){ float y = clamp(vD.y, -0.2, 1.0);' +
      ' vec3 c = y < 0.18 ? mix(hor, mid, smoothstep(-0.05, 0.18, y)) : mix(mid, top, smoothstep(0.18, 0.95, y)); float s = max(dot(normalize(vD), normalize(sunDir)), 0.0);' +
      ' c += glowC * (pow(s, 18.0) * 0.55 + pow(s, 4.0) * 0.12) * sunOn; c = mix(c, sunC, smoothstep(0.9993, 0.9997, s) * sunOn); gl_FragColor = vec4(c, 1.0); }'});
  const sky = H.mesh(H.geo(new T.SphereGeometry(2600, 40, 20)), m, 0, 0, 0); sky.renderOrder = -10; sky.frustumCulled = false;
  const n = 1400, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, y = 0.05 + Math.random() * 0.95, r = Math.sqrt(1 - y * y) * 2400; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y * 2400; pos[i * 3 + 2] = Math.sin(a) * r; }
  const sg = H.geo(new T.BufferGeometry()); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const stars = new T.Points(sg, H.mat('PointsMaterial', {color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false})); stars.frustumCulled = false; H.root.add(stars);
  // Phobos (bigger, quick) and Deimos (small, slow): lumpy grey-brown rocks high in the sky
  const lumpy = (r, seed) => { const g = new T.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 3.1 / r + seed) * Math.cos(y * 2.3 / r - seed) + 0.08 * Math.sin(z * 5.7 / r + seed * 2); p.setXYZ(i, x * k, y * k * 0.82, z * k); } g.computeVertexNormals(); return H.geo(g); };
  const moonM = H.mat('MeshLambertMaterial', {color: '#9a8574', emissive: '#2a2018', fog: false});
  const phobos = H.mesh(lumpy(70, 1.7), moonM, 0, 0, 0), deimos = H.mesh(lumpy(30, 4.2), moonM, 0, 0, 0);
  const earth = H.mesh(H.geo(new T.SphereGeometry(9, 12, 8)), H.mat('MeshBasicMaterial', {color: '#9fd4ff', fog: false, toneMapped: false}), -1500, 420, -1700);
  return {u, sky, stars, phobos, deimos, earth}; }

/* ---------- terrain mesh, mesas, rocks ---------- */
function buildGround(H, lite) { const T = H.T, S = 2200, N = lite ? 110 : 170;
  const g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const rust = H.col('#b5592f'), ochre = H.col('#d28a4c'), sand = H.col('#e7b27a'), dark = H.col('#7e3a22'), dust = H.col('#e9c39a'), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z), r = Math.hypot(x, z); p.setY(i, h);
    const n = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.cos(z * 0.031) * 2) * Math.cos(z * 0.052 - x * 0.012);
    c.copy(rust).lerp(ochre, n); if (h > 3) c.lerp(sand, Math.min(1, (h - 3) / 8) * 0.6); if (h < -1) c.lerp(dark, Math.min(1, (-1 - h) / 5) * 0.7);
    if (r < 120) c.lerp(dust, (1 - sstep(60, 120, r)) * 0.55); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); H.geo(g);
  H.mesh(g, H.mat('MeshLambertMaterial', {vertexColors: true}), 0, 0, 0);
  // mesas: flat-topped cliffs with cream / ochre / rust strata around the horizon
  const mesas = [], strata = ['#c46a3a', '#e2a46a', '#a94e2c', '#efc79a', '#b8603a', '#d99358'].map(h => H.col(h));
  const mesaM = H.mat('MeshLambertMaterial', {vertexColors: true, flatShading: true});
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + 0.3 * Math.sin(i * 7.3), d = 480 + 330 * ((i * 37) % 10) / 10, x = Math.sin(a) * d, z = Math.cos(a) * d;
    const rt = 40 + (i * 13) % 45, h = 38 + (i * 23) % 55, mg = new T.CylinderGeometry(rt, rt * 1.35, h, 11, 6); const mp = mg.attributes.position, mc = new Float32Array(mp.count * 3);
    for (let j = 0; j < mp.count; j++) { const vx = mp.getX(j), vy = mp.getY(j), vz = mp.getZ(j), ang = Math.atan2(vx, vz), k = 1 + 0.18 * Math.sin(ang * 3 + i) + 0.08 * Math.sin(ang * 7 - i * 2) + (vy < h / 2 - 0.1 ? 0.05 * Math.sin(vy * 0.7 + ang * 5) : 0);
      mp.setXYZ(j, vx * k, vy, vz * k); const s = strata[Math.abs(Math.floor((vy + h / 2) / 7 + i)) % strata.length]; mc[j * 3] = s.r; mc[j * 3 + 1] = s.g; mc[j * 3 + 2] = s.b; }
    mg.setAttribute('color', new T.BufferAttribute(mc, 3)); mg.computeVertexNormals(); H.geo(mg); H.mesh(mg, mesaM, x, rawH(x, z) - 3 + h / 2, z); mesas.push([x, z, rt * 1.4]); }
  // scattered rocks (one instanced draw)
  const rg = H.geo(new T.DodecahedronGeometry(1, 0)), rn = lite ? 160 : 320, rocks = new T.InstancedMesh(rg, H.mat('MeshLambertMaterial', {color: '#ffffff', flatShading: true}), rn);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(); let k = 0, seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  while (k < rn) { const a = rnd() * Math.PI * 2, d = 92 + Math.pow(rnd(), 0.7) * 650, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x + 118) < 26 && Math.abs(z - 10) < 70) continue;
    const s = 0.3 + Math.pow(rnd(), 3) * 3.2; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); v.set(x, terrainH(x, z) + s * 0.3, z); sc.set(s * (0.8 + rnd() * 0.6), s * (0.5 + rnd() * 0.4), s * (0.8 + rnd() * 0.5));
    m4.compose(v, q, sc); rocks.setMatrixAt(k, m4); rocks.setColorAt(k, new T.Color().copy(rust).lerp(dark, rnd() * 0.6)); k++; }
  rocks.instanceMatrix.needsUpdate = true; rocks.instanceColor.needsUpdate = true; H.root.add(rocks);
  return mesas; }

/* ---------- plaza, paths, centre monument, kiosk ---------- */
function buildPlaza(H) { const T = H.T, M = cur.M;
  const flat = (g, m, y) => { g.rotateX(-Math.PI / 2); const o = H.mesh(H.geo(g), m, 0, y, 0); return o; };
  flat(new T.CircleGeometry(25, 64), M.tile, 0.04); flat(new T.RingGeometry(25, 26.2, 64), M.gold, 0.05);
  for (let i = 0; i < 4; i++) { const o = flat(new T.RingGeometry(7 + i * 4.2, 7.5 + i * 4.2, 64), i % 2 ? M.tealFlat : M.paveDark, 0.05); o.position.y = 0.05; }
  flat(new T.RingGeometry(32, 37, 96), M.pave, 0.03);
  const spoke = (tx, tz, from, to) => { const d = Math.hypot(tx, tz), a = Math.atan2(tx, tz), len = d - from - to; const g = new T.PlaneGeometry(5, len); g.rotateX(-Math.PI / 2);
    const o = H.mesh(H.geo(g), M.pave, Math.sin(a) * (from + len / 2), 0.035, Math.cos(a) * (from + len / 2)); o.rotation.y = a; };
  spoke(L.dome.x, L.dome.z, 25, L.dome.r + 4); spoke(L.pavilion.x, L.pavilion.z, 25, L.pavilion.r); spoke(L.observatory.x, L.observatory.z, 25, 10);
  spoke(L.garage.x, L.garage.z, 25, 9); spoke(L.pad.x, L.pad.z, 25, L.pad.r); spoke(L.solar.x + 30, L.solar.z, 25, 2);
  // centre: titanium plinth + slowly turning holographic Mars globe ring
  H.mesh(H.geo(new T.CylinderGeometry(2.4, 2.8, 0.9, 32)), M.ceramic, 0, 0.45, 0); H.mesh(H.geo(new T.CylinderGeometry(0.5, 0.7, 3.2, 16)), M.titan, 0, 2.5, 0);
  const globe = new T.Group(); globe.position.set(0, 5.6, 0); H.root.add(globe);
  H.mesh(H.geo(new T.SphereGeometry(1.7, 32, 18)), H.mat('MeshLambertMaterial', {color: '#d26a36', emissive: '#5a1e08'}), 0, 0, 0, globe);
  H.mesh(H.geo(new T.SphereGeometry(1.78, 18, 10)), H.mat('MeshBasicMaterial', {color: '#7ff4ff', wireframe: true, transparent: true, opacity: 0.35, toneMapped: false}), 0, 0, 0, globe);
  const ring = H.mesh(H.geo(new T.TorusGeometry(2.6, 0.06, 8, 64)), M.goldGlow, 0, 0, 0, globe); ring.rotation.x = Math.PI / 2.4;
  cur.anim.push(t => { globe.rotation.y = t * 0.25; ring.rotation.z = t * 0.4; });
  for (const [dz, ry] of [[0.03, 0], [-0.03, Math.PI]]) sign(H, 'Mars Colony', 'Raynham \u2014 all ages, all welcome', 11, 0, 12.2, dz, ry, {noPost: true, big: 130});
  // directory kiosk facing the arrival walk (players come from the rocket pad, +z)
  const kx = -7, kz = 12.5, kr = Math.atan2(SPOTS.plaza.x - kx, SPOTS.plaza.z - kz), kg = new T.Group(); kg.position.set(kx, 0, kz); kg.rotation.y = kr; H.root.add(kg);
  H.mesh(H.geo(new T.BoxGeometry(5.6, 3.4, 0.3)), M.ceramic, 0, 1.75, -0.18, kg); H.mesh(H.geo(new T.BoxGeometry(5.9, 0.16, 0.5)), M.gold, 0, 3.5, -0.18, kg);
  sign(H, 'Where to?', 'Point and click (or tap) a button', 3.6, kx, 4.25, kz, kr, {noPost: true, big: 110});
  kioskButtons(H, kx, kz, kr / DEG); SOL.push([kx, kz, 1.2]); }
function kioskButtons(H, x, z, ryDeg) { const B = cur.btn, ry = ryDeg * DEG, at = (dx, y) => [x + Math.cos(ry) * dx, y, z - Math.sin(ry) * dx];
  const list = [['Bio-Dome', () => go('dome')], ['Rainbow Dance Pavilion', () => go('pavilion')], ['Observatory', () => go('observatory')], ['Rocket Pad', () => go('rocket')],
    ['Rover Garage', () => go('garage')], ['Solar Array Ridge', () => go('solar')], ['Music: on / off', () => music()], ['Sky: Day / Sunset / Starry', () => nextSky()]];
  list.forEach(([t, f], i) => { const p = at((i % 2 ? 1.33 : -1.33), 2.85 - Math.floor(i / 2) * 0.52); button(H, B, p[0], p[1], p[2], ryDeg, 2.5, 0.44, t, f); });
  const p = at(0, 0.62); button(H, B, p[0], p[1], p[2], ryDeg, 5.2, 0.5, 'Return to Raynham (Earth)', () => cur.ctx.leave({arrive: true}), {bg: '#e8b54a', fg: '#1d2a33'}); }

/* ---------- Geodesic Bio-Dome ---------- */
function buildDome(H, lite) { const T = H.T, M = cur.M, D = L.dome, g0 = new T.IcosahedronGeometry(D.r, lite ? 2 : 3), p = g0.attributes.position;
  const keep = [], edges = new Map(), key = v => v.x.toFixed(2) + ',' + v.y.toFixed(2) + ',' + v.z.toFixed(2), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); const cy = (A.y + B.y + C.y) / 3, cx = (A.x + B.x + C.x) / 3, cz = (A.z + B.z + C.z) / 3;
    if (cy < -0.5) continue; if (Math.abs(Math.atan2(cx, cz)) < 0.3 && cy < 5.6) continue;   // doorway toward the plaza
    keep.push(A.x, Math.max(0, A.y), A.z, B.x, Math.max(0, B.y), B.z, C.x, Math.max(0, C.y), C.z);
    for (const [u, v] of [[A, B], [B, C], [C, A]]) { const k1 = key(u), k2 = key(v), k = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1; if (!edges.has(k)) edges.set(k, [u.clone(), v.clone()]); } }
  const gg = H.geo(new T.BufferGeometry()); gg.setAttribute('position', new T.Float32BufferAttribute(keep, 3)); gg.computeVertexNormals();
  const dome = new T.Group(); dome.position.set(D.x, 0, D.z); H.root.add(dome);
  const glass = H.mesh(gg, H.mat('MeshPhongMaterial', {color: '#9fe9ee', specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false}), 0, 0, 0, dome); glass.renderOrder = 2;
  const ribG = H.geo(new T.CylinderGeometry(0.11, 0.11, 1, 5, 1)), list = [...edges.values()].filter(([u, v]) => u.y > -0.5 && v.y > -0.5), ribs = new T.InstancedMesh(ribG, M.ceramic, list.length);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), mid = new T.Vector3(), sc = new T.Vector3();
  list.forEach(([u, v], i) => { u.y = Math.max(0, u.y); v.y = Math.max(0, v.y); dir.subVectors(v, u); const len = dir.length(); q.setFromUnitVectors(up, dir.normalize()); mid.addVectors(u, v).multiplyScalar(0.5); sc.set(1, len, 1); m4.compose(mid, q, sc); ribs.setMatrixAt(i, m4); });
  dome.add(ribs); const nodes = H.mesh(H.geo(new T.TorusGeometry(D.r, 0.45, 8, 72)), M.gold, 0, 0.3, 0, dome); nodes.rotation.x = Math.PI / 2;
  // floor, walkways, beds, trees, fountain
  const fl = new T.CircleGeometry(D.r - 0.4, 64); fl.rotateX(-Math.PI / 2); H.mesh(H.geo(fl), M.tile, 0, 0.05, 0, dome);
  const walk = new T.RingGeometry(9, 11, 64); walk.rotateX(-Math.PI / 2); H.mesh(H.geo(walk), M.paveDark, 0, 0.07, 0, dome);
  const bedM = H.mat('MeshLambertMaterial', {color: '#6b4a2e'}), leafM = H.mat('MeshLambertMaterial', {color: '#46b04a'}), leaf2 = H.mat('MeshLambertMaterial', {color: '#7fd35a'}), trunkM = H.mat('MeshLambertMaterial', {color: '#8a5a34'});
  const sprout = H.geo(new T.ConeGeometry(0.18, 0.5, 5)), nb = 8, plants = new T.InstancedMesh(sprout, leaf2, nb * 40); let pi = 0;
  for (let b = 0; b < nb; b++) { const a = (b + 0.5) / nb * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; const bx = Math.sin(a) * 14.6, bz = Math.cos(a) * 14.6;
    const bed = H.mesh(H.geo(new T.BoxGeometry(5.2, 0.6, 1.6)), bedM, bx, 0.35, bz, dome); bed.rotation.y = a + Math.PI / 2; H.mesh(H.geo(new T.BoxGeometry(5.4, 0.12, 1.8)), M.titan, bx, 0.68, bz, dome).rotation.y = a + Math.PI / 2;
    for (let r = 0; r < 2; r++) for (let s = 0; s < 10 && pi < nb * 40; s++) { const lx = -2.2 + s * 0.49, lz = -0.4 + r * 0.8, ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2);
      m4.makeTranslation(D.x + bx + lx * ca + lz * sa, 0.95, D.z + bz - lx * sa + lz * ca); plants.setMatrixAt(pi++, m4); } }
  plants.count = pi; H.root.add(plants);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35, d = 5.5 + (i % 3) * 0.9; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue; const tx = Math.sin(a) * d, tz = Math.cos(a) * d, th = 3 + (i % 3);
    H.mesh(H.geo(new T.CylinderGeometry(0.2, 0.32, th, 7)), trunkM, tx, th / 2, tz, dome);
    for (let j = 0; j < 3; j++) H.mesh(H.geo(new T.IcosahedronGeometry(1.4 + (j === 0 ? 0.5 : 0), 1)), j % 2 ? leaf2 : leafM, tx + (j - 1) * 0.7, th + 0.4 + (j === 0 ? 0.6 : 0), tz + (j % 2) * 0.5, dome); }
  // fountain: ceramic basin, glowing teal pool, jets of sparkling droplets
  H.mesh(H.geo(new T.CylinderGeometry(3.2, 3.4, 0.7, 40)), M.ceramic, 0, 0.35, 0, dome); const pool = H.mesh(H.geo(new T.CylinderGeometry(2.9, 2.9, 0.06, 40)), H.mat('MeshBasicMaterial', {color: '#5ff0ff', transparent: true, opacity: 0.85, toneMapped: false}), 0, 0.72, 0, dome);
  H.mesh(H.geo(new T.CylinderGeometry(0.35, 0.5, 2.2, 16)), M.titan, 0, 1.4, 0, dome); H.mesh(H.geo(new T.SphereGeometry(0.55, 20, 12)), M.goldGlow, 0, 2.6, 0, dome);
  const nd = lite ? 160 : 360, dp = new Float32Array(nd * 3), dv = []; for (let i = 0; i < nd; i++) { dv.push([Math.random() * Math.PI * 2, 0.6 + Math.random() * 0.8, Math.random()]); }
  const dg = H.geo(new T.BufferGeometry()); dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const drops = new T.Points(dg, H.mat('PointsMaterial', {color: '#d8fbff', size: 0.13, transparent: true, opacity: 0.9, depthWrite: false})); drops.frustumCulled = false; dome.add(drops);
  cur.anim.push(t => { for (let i = 0; i < nd; i++) { const [a, sp, ph] = dv[i], k = (t * 0.55 * sp + ph) % 1, r = 0.3 + k * 2.3; dp[i * 3] = Math.sin(a) * r; dp[i * 3 + 1] = 2.7 + k * 3.2 - k * k * 5.3; dp[i * 3 + 2] = Math.cos(a) * r; } dg.attributes.position.needsUpdate = true;
    pool.material.opacity = 0.75 + 0.1 * Math.sin(t * 2); });
  // observation walkway ring with railings, raised on titanium posts
  const ow = H.mesh(H.geo(new T.TorusGeometry(15.8, 0.08, 6, 96)), M.titan, 0, 4.6, 0, dome); ow.rotation.x = Math.PI / 2;
  const deck = new T.RingGeometry(14.2, 16, 72, 1, 0.45, Math.PI * 2 - 0.9); deck.rotateX(-Math.PI / 2); H.mesh(H.geo(deck), H.mat('MeshPhongMaterial', {color: '#ffffff', side: T.DoubleSide, shininess: 40}), 0, 3.6, 0, dome).rotation.y = -Math.PI / 2;
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.22; H.mesh(cur.G.post, M.titan, Math.sin(a) * 15.1, 1.8, Math.cos(a) * 15.1, dome).scale.y = 3.6; }
  sign(H, 'Geodesic Bio-Dome', 'Hydroponic gardens \u2022 trees \u2022 fountain', 7.5, D.x, 8.2, D.z + D.r + 2.5, 0, {});
  const lamp = new T.PointLight('#bfffe8', 0.8, 34, 1.6); lamp.position.set(D.x, 9, D.z); H.root.add(lamp); cur.lamps.push(lamp); }

/* ---------- Rainbow Dance Pavilion ---------- */
function astronaut(H, suit, accent, scale) { const T = H.T, M = cur.M, g = new T.Group(), G = cur.G;
  const sm = cur.suitM[suit] || (cur.suitM[suit] = H.mat('MeshLambertMaterial', {color: suit})), am = cur.suitM[accent] || (cur.suitM[accent] = H.mat('MeshLambertMaterial', {color: accent, emissive: accent, emissiveIntensity: 0.25}));
  const hips = new T.Group(); hips.position.y = 0.95; g.add(hips);
  const torso = new T.Mesh(G.torso, sm); torso.position.y = 0.38; hips.add(torso); const belt = new T.Mesh(G.belt, am); belt.position.y = 0.06; hips.add(belt);
  const pack = new T.Mesh(G.pack, M.ceramic); pack.position.set(0, 0.42, -0.24); hips.add(pack);
  const head = new T.Group(); head.position.y = 0.86; hips.add(head); head.add(new T.Mesh(G.helmet, M.ceramic)); const visor = new T.Mesh(G.visor, M.visor); visor.position.set(0, 0.02, 0.1); head.add(visor);
  const limb = (x, y, geo, mat) => { const piv = new T.Group(); piv.position.set(x, y, 0); const m = new T.Mesh(geo, mat); m.position.y = -0.3; piv.add(m); const hand = new T.Mesh(G.hand, am); hand.position.y = -0.62; piv.add(hand); return piv; };
  const armL = limb(-0.3, 0.62, G.arm, sm), armR = limb(0.3, 0.62, G.arm, sm); hips.add(armL, armR);
  const legL = limb(-0.13, 0, G.leg, sm), legR = limb(0.13, 0, G.leg, sm); legL.children[1].position.y = -0.82; legR.children[1].position.y = -0.82; legL.children[0].position.y = -0.42; legR.children[0].position.y = -0.42; g.add(legL, legR); legL.position.y = legR.position.y = 0.95;
  g.scale.setScalar(scale || 1); return {g, hips, head, armL, armR, legL, legR}; }
function buildPavilion(H, lite) { const T = H.T, M = cur.M, P = L.pavilion, pav = new T.Group(); pav.position.set(P.x, 0, P.z); H.root.add(pav);
  const base = new T.CylinderGeometry(P.r + 0.6, P.r + 1, 0.3, 64); H.mesh(H.geo(base), M.ceramic, 0, 0.12, 0, pav);
  // LED dance floor: instanced glowing tiles, colours animated every frame (rainbow wave + cyan / gold checkerboard)
  const ts = 1.15, tiles = [], tg = H.geo(new T.BoxGeometry(ts - 0.07, 0.06, ts - 0.07));
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const x = i * ts, z = j * ts; if (Math.hypot(x, z) < 10.6) tiles.push([x, z, i, j]); }
  const floor = new T.InstancedMesh(tg, H.mat('MeshBasicMaterial', {color: '#ffffff', toneMapped: false}), tiles.length), m4 = new T.Matrix4(), c = new T.Color();
  tiles.forEach(([x, z], k) => { m4.makeTranslation(x, 0.3, z); floor.setMatrixAt(k, m4); floor.setColorAt(k, c.set('#18a7b5')); }); pav.add(floor);
  const rim = H.mesh(H.geo(new T.TorusGeometry(11.1, 0.12, 6, 96)), M.goldGlow, 0, 0.33, 0, pav); rim.rotation.x = Math.PI / 2;
  const cyan = H.col('#3ff3ff'), gold = H.col('#ffc845'), white = H.col('#ffffff');
  cur.anim.push(t => { const beat = t * 116 / 60, b = beat % 1, mode = Math.floor(beat / 16) % 3;
    for (let k = 0; k < tiles.length; k++) { const [x, z, i, j] = tiles[k], r = Math.hypot(x, z);
      if (mode === 0) c.setHSL(((r * 0.06 - t * 0.25) % 1 + 1) % 1, 0.85, 0.55);
      else if (mode === 1) { c.copy(((i + j + Math.floor(beat)) & 1) ? cyan : gold); if (b < 0.15) c.lerp(white, 0.4); }
      else c.setHSL(((Math.atan2(x, z) / (Math.PI * 2) + t * 0.15) % 1 + 1) % 1, 0.8, 0.45 + 0.2 * Math.max(0, Math.cos(r * 0.9 - beat * Math.PI)));
      floor.setColorAt(k, c); } floor.instanceColor.needsUpdate = true; });
  // brushed-titanium columns, gold crown ring and a shallow teal glass canopy
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; H.mesh(H.geo(new T.CylinderGeometry(0.2, 0.26, 7.2, 10)), M.titan, Math.sin(a) * P.r, 3.75, Math.cos(a) * P.r, pav);
    H.mesh(cur.G.capLight, M.cyanGlow, Math.sin(a) * P.r, 7.4, Math.cos(a) * P.r, pav); }
  const crown = H.mesh(H.geo(new T.TorusGeometry(P.r, 0.35, 10, 96)), M.gold, 0, 7.4, 0, pav); crown.rotation.x = Math.PI / 2;
  const canopy = H.mesh(H.geo(new T.SphereGeometry(P.r / Math.sin(0.62), 48, 10, 0, Math.PI * 2, 0, 0.62)), H.mat('MeshPhongMaterial', {color: '#8fe8f0', specular: '#ffffff', shininess: 80, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false}), 0, 0, 0, pav);
  canopy.position.y = 7.4 - (P.r / Math.sin(0.62)) * Math.cos(0.62); canopy.renderOrder = 2;
  for (let i = 0; i < 7; i++) { const arc = H.mesh(H.geo(new T.TorusGeometry(P.r / Math.sin(0.62), 0.08, 5, 40, 1.24)), M.ceramic, 0, canopy.position.y, 0, pav); arc.rotation.set(0, i / 7 * Math.PI, Math.PI / 2 - 0.62); }
  // floating holographic planets + Saturn with spinning rings
  const holo = new T.Group(); holo.position.y = 5.2; pav.add(holo);
  const hp = [['#ff9a4a', 0.9, 4.2, 0], ['#57c7ff', 0.7, 5.6, 2.1], ['#b98cff', 0.55, 3.4, 4.2], ['#7dff9a', 0.45, 6.2, 1.1]], pl = [];
  for (const [col, r, d, ph] of hp) { const s = H.mesh(H.geo(new T.SphereGeometry(r, 24, 14)), H.mat('MeshBasicMaterial', {color: col, transparent: true, opacity: 0.85, toneMapped: false}), 0, 0, 0, holo);
    const w = new T.Mesh(H.geo(new T.SphereGeometry(r * 1.06, 12, 8)), H.mat('MeshBasicMaterial', {color: '#ffffff', wireframe: true, transparent: true, opacity: 0.35, toneMapped: false})); s.add(w); pl.push([s, d, ph]); }
  const sat = new T.Group(); sat.position.y = 0.6; holo.add(sat); H.mesh(H.geo(new T.SphereGeometry(1.3, 28, 16)), H.mat('MeshBasicMaterial', {color: '#ffd98a', transparent: true, opacity: 0.9, toneMapped: false}), 0, 0, 0, sat);
  const rings = []; for (const [r0, r1, col] of [[1.7, 2.3, '#fff1c4'], [2.4, 2.9, '#7ff4ff']]) { const rg = new T.Mesh(H.geo(new T.RingGeometry(r0, r1, 64)), H.mat('MeshBasicMaterial', {color: col, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, toneMapped: false})); rg.rotation.x = -Math.PI / 2 + 0.45; sat.add(rg); rings.push(rg); }
  cur.anim.push(t => { sat.rotation.y = t * 0.6; rings[0].rotation.z = t * 0.8; rings[1].rotation.z = -t * 0.5; sat.position.y = 0.6 + Math.sin(t * 0.9) * 0.25;
    for (const [s, d, ph] of pl) { const a = t * (0.9 / d * 2) + ph; s.position.set(Math.sin(a) * d * 0.95, Math.sin(t * 1.3 + ph) * 0.5, Math.cos(a) * d * 0.95); s.rotation.y = t; } });
  // DJ / synth console (east side, facing the floor) with glowing keys and an equaliser screen
  const con = new T.Group(); con.position.set(9.6, 0.3, 0); con.rotation.y = -Math.PI / 2; pav.add(con);
  H.mesh(H.geo(new T.BoxGeometry(4.2, 1.1, 1.4)), M.ceramic, 0, 0.55, 0, con); H.mesh(H.geo(new T.BoxGeometry(4.3, 0.1, 1.5)), M.gold, 0, 1.12, 0, con);
  const keyG = H.geo(new T.BoxGeometry(0.16, 0.05, 0.42)), keys = []; for (let i = 0; i < 20; i++) { const k = H.mesh(keyG, H.mat('MeshBasicMaterial', {color: '#ffffff', toneMapped: false}), -1.6 + i * 0.17, 1.2, 0.35, con); keys.push(k); }
  const eqTex = canvasTex(H, 512, 192, () => {}), eqC = eqTex.image, eqG = eqC.getContext('2d'); const scr = H.mesh(H.geo(new T.PlaneGeometry(3.6, 1.35)), H.mat('MeshBasicMaterial', {map: eqTex, toneMapped: false}), 0, 2.05, -0.55, con); scr.rotation.x = -0.12;
  let lastEq = -1; cur.anim.push(t => { const f = Math.floor(t * 12); if (f === lastEq) return; lastEq = f; const on = cur.audio && cur.audio.on; eqG.fillStyle = '#06222a'; eqG.fillRect(0, 0, 512, 192);
    for (let i = 0; i < 16; i++) { const h = (on ? 0.35 + 0.6 * Math.abs(Math.sin(t * (2 + i * 0.37) + i)) : 0.08) * 150; eqG.fillStyle = 'hsl(' + (180 + i * 9) + ',90%,60%)'; eqG.fillRect(12 + i * 31, 176 - h, 24, h); }
    eqG.fillStyle = '#ffffff'; eqG.font = 'bold 26px Arial'; eqG.textAlign = 'center'; eqG.fillText(on ? '\u266B Rainbow Synth \u2014 playing' : 'Rainbow Synth \u2014 press Music', 256, 30); eqTex.needsUpdate = true;
    keys.forEach((k, i) => k.material.color.setHSL(on && ((i * 7 + f) % 9 < 2) ? 0.5 + i * 0.02 : 0.55, on && ((i * 7 + f) % 9 < 2) ? 1 : 0.15, on && ((i * 7 + f) % 9 < 2) ? 0.6 : 0.92)); });
  button(H, cur.btn, P.x + 7.9, 1.6, P.z - 2.9, -90, 1.9, 0.5, 'Music: on / off', () => music(), {bg: '#9b5cff'});
  button(H, cur.btn, P.x + 7.9, 1.6, P.z + 2.9, -90, 1.9, 0.5, 'Sky mood', () => nextSky(), {bg: '#18a7b5'});
  // dancing astronauts and young space explorers (all-ages: helmets, suits, cheerful moves)
  const suits = [['#ffffff', '#ff8a3d'], ['#f4f7fb', '#2fd3e0'], ['#ffffff', '#b06bff'], ['#eef3f6', '#7be05a'], ['#ffffff', '#ffd23f'], ['#f7f7f7', '#ff5f9e']];
  const n = lite ? 7 : 12, dancers = [];
  for (let i = 0; i < n; i++) { const [s, a] = suits[i % suits.length], kid = i % 3 === 2, d = astronaut(H, s, a, kid ? 0.72 : 1), ang = i / n * Math.PI * 2, rr = 3 + (i % 3) * 2.2;
    d.g.position.set(Math.sin(ang) * rr, 0.33, Math.cos(ang) * rr); d.base = [d.g.position.x, d.g.position.z]; d.ph = i * 0.77; d.style = i % 4; pav.add(d.g); dancers.push(d); }
  cur.anim.push(t => { const beat = t * 116 / 60 * Math.PI;
    for (const d of dancers) { const p = beat + d.ph, s = Math.sin(p), bob = Math.abs(Math.sin(p)) * 0.12; d.hips.position.y = 0.95 + bob; d.g.rotation.set(0, -Math.PI / 2, 0);   // everyone faces the entrance (west, toward the plaza)
      if (d.style === 0) { d.armL.rotation.z = -2.4 - 0.4 * s; d.armR.rotation.z = 2.4 - 0.4 * s; d.legL.rotation.x = 0.3 * s; d.legR.rotation.x = -0.3 * s; }
      else if (d.style === 1) { d.armL.rotation.x = -1.2 + 0.9 * s; d.armR.rotation.x = -1.2 - 0.9 * s; d.armL.rotation.z = d.armR.rotation.z = 0; d.g.rotateY(Math.sin(p * 0.5) * 0.6); }
      else if (d.style === 2) { d.armR.rotation.z = 2.6 + 0.4 * Math.sin(p * 2); d.armL.rotation.z = -0.3; d.hips.rotation.z = 0.12 * s; d.head.rotation.z = 0.15 * s; }
      else { d.g.rotateY(t * 2 % (Math.PI * 2)); d.armL.rotation.z = -1.5; d.armR.rotation.z = 1.5; d.legL.rotation.x = 0.4 * s; d.legR.rotation.x = -0.4 * s; }
      d.g.position.x = d.base[0] + Math.sin(p * 0.25) * 0.4; d.g.position.z = d.base[1] + Math.cos(p * 0.25) * 0.4; } });
  sign(H, 'Rainbow Dance Pavilion', 'Music, lights and dancing for everyone', 8, P.x - P.r - 3, 3.4, P.z, -Math.PI / 2, {band: '#9b5cff', sub: '#6a3fbf'});
  const glow = new T.PointLight('#9be8ff', 0.9, 30, 1.5); glow.position.set(P.x, 6, P.z); H.root.add(glow); cur.lamps.push(glow); }

/* ---------- habitat towers, observatory, solar ridge, rover garage, rocket pad ---------- */
function buildTowers(H) { const T = H.T, M = cur.M, wins = [];
  for (const t of L.towers) { const g = new T.Group(); g.position.set(t.x, 0, t.z); H.root.add(g);
    H.mesh(H.geo(new T.CylinderGeometry(5.6, 6.2, 1.2, 32)), M.titan, 0, 0.6, 0, g); H.mesh(H.geo(new T.CylinderGeometry(4.6, 5, t.h, 32)), M.ceramic, 0, t.h / 2 + 1, 0, g);
    for (let y = 4; y < t.h; y += 4.2) { const b = H.mesh(cur.G.band, M.gold, 0, y, 0, g); b.rotation.x = Math.PI / 2; b.scale.setScalar(4.75 / 4.7); for (let k = 0; k < 10; k++) wins.push([t.x, y + 2, t.z, k / 10 * Math.PI * 2 + y]); }
    H.mesh(H.geo(new T.SphereGeometry(4.6, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.glass, 0, t.h + 1, 0, g); H.mesh(H.geo(new T.CylinderGeometry(0.08, 0.08, 4, 6)), M.titan, 0, t.h + 6.5, 0, g);
    H.mesh(cur.G.capLight, M.goldGlow, 0, t.h + 8.6, 0, g); }
  const wg = H.geo(new T.BoxGeometry(1.1, 1.3, 0.2)), wm = new T.InstancedMesh(wg, M.window, wins.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), s = new T.Vector3(1, 1, 1);
  wins.forEach(([x, y, z, a], i) => { q.setFromAxisAngle(up, a); v.set(x + Math.sin(a) * 4.75, y, z + Math.cos(a) * 4.75); m4.compose(v, q, s); wm.setMatrixAt(i, m4); }); H.root.add(wm);
  const t0 = L.towers[0]; sign(H, 'Habitat Towers', 'Homes, school rooms and labs for colonists', 7, t0.x + 9, 3.2, t0.z + 7, yawTo(t0.x + 9, t0.z + 7, 0, 0) * DEG + Math.PI, {}); }
function buildObservatory(H) { const T = H.T, M = cur.M, O = L.observatory, g = new T.Group(); g.position.set(O.x, 0, O.z); H.root.add(g);
  H.mesh(H.geo(new T.CylinderGeometry(9, 9.6, 6, 40)), M.ceramic, 0, 3, 0, g); H.mesh(H.geo(new T.CylinderGeometry(9.08, 9.08, 1.7, 40, 1, true)), M.window, 0, 3.6, 0, g);
  H.mesh(H.geo(new T.CylinderGeometry(9.4, 9.4, 0.3, 40)), M.gold, 0, 6.1, 0, g);
  const dome = H.mesh(H.geo(new T.SphereGeometry(4.2, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2)), H.mat('MeshPhongMaterial', {color: '#e8b54a', specular: '#fff3c0', shininess: 70}), -3, 6.2, 1.5, g);
  H.mesh(H.geo(new T.BoxGeometry(1.1, 4.4, 8.6)), H.mat('MeshLambertMaterial', {color: '#1d2a33'}), -3, 8.2, 1.5, g).scale.set(1, 0.5, 0.52);
  cur.anim.push(t => { dome.rotation.y = Math.sin(t * 0.07) * 1.2; });
  H.mesh(H.geo(new T.CylinderGeometry(0.4, 0.6, 6, 12)), M.titan, 3.5, 9, -1.5, g); const dish = new T.Group(); dish.position.set(3.5, 12.4, -1.5); g.add(dish);
  const pts = []; for (let i = 0; i <= 12; i++) { const r = i / 12 * 3.6; pts.push(new T.Vector2(r, r * r * 0.11)); }
  const bowl = H.mesh(H.geo(new T.LatheGeometry(pts, 32)), H.mat('MeshPhongMaterial', {color: '#ffffff', specular: '#ffffff', shininess: 60, side: T.DoubleSide}), 0, 0, 0, dish); bowl.rotation.x = -1.0;
  const feed = H.mesh(H.geo(new T.CylinderGeometry(0.06, 0.06, 2.4, 6)), M.titan, 0, 1.1, 0.75, dish); feed.rotation.x = -1.0 + Math.PI / 2 - Math.PI / 2; H.mesh(cur.G.capLight, M.cyanGlow, 0, 1.4 * Math.cos(1.0) + 0.2, 1.4 * Math.sin(1.0) * 0.9, dish);
  cur.anim.push(t => { dish.rotation.y = t * 0.3; });
  const tx = canvasTex(H, 1024, 320, (c, w, h) => { c.fillStyle = '#062b33'; c.fillRect(0, 0, w, h); c.strokeStyle = '#39e6f0'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(170, 160, 30 + i * 22, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#ffc845'; c.font = 'bold 70px Trebuchet MS, Arial'; c.fillText('MISSION CONTROL', 330, 130); c.fillStyle = '#bff8ff'; c.font = '40px Trebuchet MS, Arial'; c.fillText('Weather: sunny, -20\u00b0C  \u2022  Dust: low', 330, 200); c.fillText('Earth link: online  \u2022  Sol 1,024', 330, 255); });
  const scr = H.mesh(H.geo(new T.PlaneGeometry(9, 2.8)), H.mat('MeshBasicMaterial', {map: tx, toneMapped: false}), 0, 0, 0, g); const a = Math.atan2(-O.x, -O.z); scr.position.set(Math.sin(a) * 9.7, 3.2, Math.cos(a) * 9.7); scr.rotation.y = a;
  const sx = O.x + Math.sin(a) * 14 + Math.cos(a) * 8, sz = O.z + Math.cos(a) * 14 - Math.sin(a) * 8; sign(H, 'Mission Control Observatory', 'Telescope, radio dish and colony weather', 7.5, sx, 3.3, sz, yawTo(sx, sz, 0, 0) * DEG + Math.PI, {}); }
function buildSolar(H, lite) { const T = H.T, M = cur.M, S = L.solar, rows = lite ? 5 : 8, cols = lite ? 9 : 14, n = rows * cols;
  const pg = H.geo(new T.BoxGeometry(3.6, 0.08, 2.2)), fg = H.geo(new T.BoxGeometry(3.8, 0.05, 2.4)), panels = new T.InstancedMesh(pg, H.mat('MeshPhongMaterial', {color: '#1f4fa8', specular: '#9fd4ff', shininess: 90, emissive: '#06163a'}), n),
    frames = new T.InstancedMesh(fg, M.gold, n), legs = new T.InstancedMesh(cur.G.post, M.titan, n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), ls = new T.Vector3(1, 1.6, 1);
  let k = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = S.x - 18 + r * 6, z = S.z - cols * 2.3 + c * 4.6, h = terrainH(x, z); e.set(-0.55, Math.PI / 2, 0, 'YXZ'); q.setFromEuler(e);
    v.set(x, h + 1.9, z); m4.compose(v, q, one); panels.setMatrixAt(k, m4); v.y -= 0.06; m4.compose(v, q, one); frames.setMatrixAt(k, m4); v.set(x, h + 0.8, z); m4.compose(v, new T.Quaternion(), ls); legs.setMatrixAt(k, m4); k++; }
  H.root.add(panels, frames, legs);
  sign(H, 'Solar Array Ridge', 'Sunlight powers the whole colony', 7, -88, terrainH(-88, 34) + 3.2, 34, yawTo(-88, 34, 0, 0) * DEG + Math.PI, {band: '#1f4fa8'}); }
function rover(H, col) { const T = H.T, M = cur.M, g = new T.Group(), G = cur.G;
  H.mesh(G.roverBody, M.ceramic, 0, 1.15, 0, g); H.mesh(G.roverDeck, H.mat('MeshPhongMaterial', {color: '#1f4fa8', shininess: 80, specular: '#9fd4ff'}), 0, 1.62, -0.2, g);
  H.mesh(G.roverStripe, cur.suitM[col] || (cur.suitM[col] = H.mat('MeshLambertMaterial', {color: col})), 0, 1.15, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1.1, 0, 1.1]) { const w = H.mesh(G.wheel, M.tyre, sx * 1.25, 0.45, sz, g); w.rotation.z = Math.PI / 2; }
  H.mesh(G.post, M.titan, 0.7, 2.3, 1, g).scale.y = 1.2; H.mesh(G.camHead, M.gold, 0.7, 2.95, 1, g); return g; }
function buildGarage(H) { const T = H.T, M = cur.M, Gp = L.garage, g = new T.Group(), gry = Math.atan2(Gp.x, Gp.z); g.position.set(Gp.x, 0, Gp.z); g.rotation.y = gry; H.root.add(g);
  const shell = H.mesh(H.geo(new T.CylinderGeometry(7.2, 7.2, 19, 40, 1, true, -Math.PI / 2, Math.PI)), H.mat('MeshPhongMaterial', {color: '#ffffff', side: T.DoubleSide, shininess: 30}), 0, 0, 0, g); shell.rotation.x = -Math.PI / 2;
  const back = new T.CircleGeometry(7.2, 32, 0, Math.PI); H.mesh(H.geo(back), M.ceramic, 0, 0, 9.4, g).rotation.y = Math.PI;
  for (let z = -9; z <= 9; z += 3) { const rib = H.mesh(cur.G.archRib, M.gold, 0, 0, z, g); }
  const floor = new T.PlaneGeometry(14, 19); floor.rotateX(-Math.PI / 2); H.mesh(H.geo(floor), M.paveDark, 0, 0.05, 0, g);
  const r1 = rover(H, '#ff8a3d'); r1.position.set(-2.8, 0, 2); g.add(r1); const r2 = rover(H, '#2fd3e0'); r2.position.set(2.8, 0, 4); r2.rotation.y = 0.15; g.add(r2);
  const r3 = rover(H, '#ffd23f'); H.root.add(r3); cur.anim.push(t => { const a = t * 0.07, R = 34.5; r3.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); r3.rotation.y = a + Math.PI / 2; });
  const sx = Gp.x - 13 * Math.sin(gry) + 6 * Math.cos(gry), sz = Gp.z - 13 * Math.cos(gry) - 6 * Math.sin(gry); sign(H, 'Mars Rover Garage', 'Science rovers explore the craters', 7, sx, 3.2, sz, yawTo(sx, sz, 0, 0) * DEG + Math.PI, {band: '#ff8a3d'}); }
function buildPad(H) { const T = H.T, M = cur.M, P = L.pad, g = new T.Group(); g.position.set(P.x, 0, P.z); H.root.add(g);
  H.mesh(H.geo(new T.CylinderGeometry(P.r, P.r + 0.6, 0.4, 48)), H.mat('MeshLambertMaterial', {color: '#cfcac2'}), 0, 0.2, 0, g);
  for (const [r0, r1, m] of [[P.r - 1.4, P.r - 0.8, M.tealFlat], [5.2, 5.7, M.gold]]) { const rg = new T.RingGeometry(r0, r1, 64); rg.rotateX(-Math.PI / 2); H.mesh(H.geo(rg), m, 0, 0.42, 0, g); }
  // return shuttle: white lathe body, teal bands, gold nose tip, four teal fins, glowing engine bells
  const sh = new T.Group(); sh.position.set(0, 0.4, 2); g.add(sh); const prof = [[0, 0], [2.3, 0], [2.4, 1], [2.4, 15], [2.1, 18.5], [1.3, 21], [0.5, 22.6], [0, 23.1]].map(([x, y]) => new T.Vector2(x, y + 1.6));
  H.mesh(H.geo(new T.LatheGeometry(prof, 40)), H.mat('MeshPhongMaterial', {color: '#ffffff', specular: '#ffffff', shininess: 70}), 0, 0, 0, sh);
  for (const y of [5, 13.5]) { const b = H.mesh(H.geo(new T.CylinderGeometry(2.43, 2.43, 1.1, 40, 1, true)), M.tealFlat, 0, y, 0, sh); }
  H.mesh(H.geo(new T.ConeGeometry(0.42, 1, 20)), M.goldGlow, 0, 24.9, 0, sh);
  const win = H.mesh(H.geo(new T.SphereGeometry(0.7, 16, 10)), M.visor, 0, 19.2, 2.05, sh); win.scale.z = 0.4;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, f = H.mesh(cur.G.fin, M.tealFlat, Math.sin(a) * 3, 3.2, Math.cos(a) * 3, sh); f.rotation.y = a; }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) H.mesh(H.geo(new T.CylinderGeometry(0.45, 0.8, 1.4, 16, 1, true)), M.cyanGlow, x * 0.95, 1.0, z * 0.95, sh);
  // gantry tower + crew arm
  for (const [x, z] of [[6.4, 0.6], [8.6, 0.6], [6.4, 3.4], [8.6, 3.4]]) { const p = H.mesh(cur.G.post, M.titan, x, 13, z, g); p.scale.set(1.8, 26, 1.8); }
  for (let y = 2; y < 26; y += 3) H.mesh(H.geo(new T.BoxGeometry(2.6, 0.14, 3.2)), M.gold, 7.5, y, 2, g);
  H.mesh(H.geo(new T.BoxGeometry(4, 0.3, 1.2)), M.ceramic, 4.4, 19, 2, g);
  sign(H, 'Earth Return Rocket Pad', 'Ride home to Raynham', 7, P.x - 10, 3.4, P.z - 9, yawTo(P.x - 10, P.z - 9, 0, 0) * DEG + Math.PI, {band: '#e8b54a'});
  // big Return button facing the plaza walk
  // arrival lectern facing the rocket (you step off the shuttle and look toward the plaza over it)
  const kx = -6.5, kz = P.z - 16.5, ry = Math.atan2(0 - kx, SPOTS.pad.z - kz), lg = new T.Group(); lg.position.set(kx, 0, kz); lg.rotation.y = ry; H.root.add(lg);
  H.mesh(H.geo(new T.BoxGeometry(5.8, 1.45, 0.3)), M.ceramic, 0, 0.72, -0.18, lg); H.mesh(H.geo(new T.BoxGeometry(6, 0.12, 0.5)), M.gold, 0, 1.48, -0.18, lg);
  const at = dx => [kx + Math.cos(ry) * dx, kz - Math.sin(ry) * dx], d = ry / DEG, a0 = at(0), a1 = at(-1.35), a2 = at(1.35);
  button(H, cur.btn, a0[0], 1.08, a0[1], d, 5.2, 0.5, 'Return to Raynham (Earth)', () => cur.ctx.leave({arrive: true}), {bg: '#e8b54a', fg: '#1d2a33'});
  button(H, cur.btn, a1[0], 0.52, a1[1], d, 2.5, 0.4, 'To the plaza', () => go('plaza'));
  button(H, cur.btn, a2[0], 0.52, a2[1], d, 2.5, 0.4, 'Dance Pavilion', () => go('pavilion'), {bg: '#9b5cff'}); }

/* ---------- music: cheerful instrumental synth (WebAudio), only ever started by a click / tap ---------- */
function music(force) { const A = cur && (cur.audio || (cur.audio = {on: false})); if (!A) return;
  const want = force != null ? !!force : !A.on;
  if (!want) { A.on = false; if (A.timer) clearInterval(A.timer); A.timer = 0; if (A.gain) try { A.gain.gain.setTargetAtTime(0, A.ac.currentTime, 0.15); } catch (e) {} hud('Music off'); return; }
  try { if (!A.ac) { const AC = window.AudioContext || window.webkitAudioContext; A.ac = new AC(); A.gain = A.ac.createGain(); A.gain.gain.value = 0; A.gain.connect(A.ac.destination);
      const len = A.ac.sampleRate * 0.2, nb = A.ac.createBuffer(1, len, A.ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; A.noise = nb; }
    if (A.ac.state === 'suspended') A.ac.resume(); } catch (e) { hud('Sound is not available on this device'); return; }
  A.on = true; A.step = 0; A.next = A.ac.currentTime + 0.1; const ac = A.ac, spb = 60 / 116 / 4;
  const CH = [[60, 64, 67, 72], [67, 71, 74, 79], [69, 72, 76, 81], [65, 69, 72, 77]], BASS = [36, 43, 45, 41], hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (t, f, dur, type, vol, cut) => { const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut || 3200;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(fl); fl.connect(g); g.connect(A.gain); o.start(t); o.stop(t + dur + 0.05); };
  const kick = t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.16); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(A.gain); o.start(t); o.stop(t + 0.25); };
  const hat = (t, v) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = A.noise; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(A.gain); s.start(t); s.stop(t + 0.06); };
  const MEL = [0, 2, 1, 3, 2, 1, 0, 3, 1, 2, 3, 2, 0, 1, 3, 2];
  if (A.timer) clearInterval(A.timer);
  A.timer = setInterval(() => { if (!cur || !A.on) return; while (A.next < ac.currentTime + 0.15) { const s = A.step, t = A.next, bar = Math.floor(s / 16) % 4, ch = CH[bar], st = s % 16;
      if (st % 4 === 0) kick(t); if (st % 2 === 1) hat(t, st % 4 === 3 ? 0.09 : 0.05);
      if (st % 4 === 0 || st === 10) note(t, hz(BASS[bar]), spb * 3.5, 'triangle', 0.32, 900);
      note(t, hz(ch[MEL[st]] + (Math.floor(s / 64) % 2 ? 12 : 0)), spb * 1.6, 'square', 0.07, 2400);
      if (st === 0 || st === 8) for (const m of ch.slice(0, 3)) note(t, hz(m - 12), spb * 7, 'sawtooth', 0.025, 1100);
      if (st === 14 && bar === 3) note(t, hz(84), spb * 3, 'sine', 0.08, 5000);
      A.step++; A.next += spb; } }, 25);
  hud('Music on \u266B (Rainbow Synth)'); }

/* ---------- sky moods, teleports, 2D HUD ---------- */
const ORDER = ['day', 'sunset', 'starry'];
function sky(mode) { if (!cur) return; const m = MOODS[mode] || MOODS.day, S = cur.sky; cur.mood = MOODS[mode] ? mode : 'day';
  S.u.top.value.set(m.top); S.u.mid.value.set(m.mid); S.u.hor.value.set(m.hor); S.u.sunC.value.set(m.sun); S.u.glowC.value.set(m.glow); S.u.sunOn.value = mode === 'starry' ? 0 : 1;
  const el = m.sunEl * DEG, az = m.sunAz * DEG, d = new cur.T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); S.u.sunDir.value.copy(d);
  cur.sun.position.copy(d).multiplyScalar(400); cur.sun.intensity = m.dir; cur.sun.color.set(m.dirC); cur.hemi.intensity = m.hemi; cur.hemi.color.set(m.hemiS); cur.hemi.groundColor.set(m.hemiG);
  S.stars.material.opacity = m.stars; S.earth.visible = m.stars > 0.2;
  const f = cur.sceneEl.object3D.fog; if (f) { f.color.set(m.fog); f.near = m.fogN; f.far = m.fogF; }
  for (const k of ['window', 'cyanGlow', 'goldGlow']) cur.M[k].emissiveIntensity = m.emis;
  cur.lamps.forEach(l => { l.intensity = mode === 'starry' ? 1.4 : mode === 'sunset' ? 1.0 : 0.6; });
  if (cur.hudSky) cur.hudSky.textContent = 'Sky: ' + mode[0].toUpperCase() + mode.slice(1); }
function nextSky() { if (!cur) return; const m = ORDER[(ORDER.indexOf(cur.mood) + 1) % ORDER.length]; sky(m); hud('Sky: ' + m); }
function go(name) { if (!cur) return; if (name === 'earth') return cur.ctx.leave({arrive: true}); const s = spotFor(name); cur.ctx.teleport(s.x, terrainH(s.x, s.z), s.z, s.yaw); }
function hud(m) { try { cur && cur.ctx.toast && cur.ctx.toast(m); } catch (e) {} }
function buildHud() { const d = document.createElement('div'); d.id = 'mc-hud'; cur.hud = d;
  d.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:35;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;max-width:96vw;padding:7px 10px;border-radius:14px;background:rgba(255,255,255,.88);box-shadow:0 2px 12px rgba(0,0,0,.25);font:600 13px system-ui,sans-serif;color:#0d3440';
  const t = document.createElement('span'); t.textContent = 'Mars Colony \u2014 Raynham'; t.style.cssText = 'font-weight:800;margin-right:4px;color:#0d3440'; d.appendChild(t);
  const b = (label, fn, bg) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = label; e.style.cssText = 'border:0;border-radius:9px;padding:6px 10px;font:600 13px system-ui,sans-serif;cursor:pointer;color:#fff;background:' + (bg || '#18a7b5');
    e.addEventListener('click', ev => { ev.stopPropagation(); fn(); e.blur(); }); d.appendChild(e); return e; };
  b('Bio-Dome', () => go('dome')); b('Rainbow Dance Pavilion', () => go('pavilion'), '#9b5cff'); b('Observatory', () => go('observatory')); b('Rocket Pad', () => go('rocket'));
  b('Music', () => music(), '#6a3fbf'); cur.hudSky = b('Sky: Day', () => nextSky(), '#d28a4c'); b('Return to Earth', () => cur.ctx.leave({arrive: true}), '#e8b54a').style.color = '#1d2a33';
  document.body.appendChild(d); }

/* ---------- mount / unmount ---------- */
export async function mountColony(sceneEl, rootEl, ctx) {
  if (cur) unmountColony();
  const T = (ctx && ctx.THREE) || (window.AFRAME && AFRAME.THREE) || window.THREE, lite = !!(ctx && ctx.lite);
  if (!rootEl.hasLoaded) await new Promise(r => rootEl.addEventListener('loaded', r, {once: true}));
  const root = new T.Group(); root.name = 'mars-colony'; rootEl.object3D.add(root);
  cur = {T, sceneEl, rootEl, root, ctx: ctx || {leave() {}, teleport() {}, toast() {}}, anim: [], els: [], lamps: [], suitM: {}, btn: rootEl, mood: 'day'};
  const H = mk(T, root); cur.H = H;
  const ph = (c, o) => H.mat('MeshPhongMaterial', Object.assign({color: c}, o || {}));
  cur.M = {ceramic: ph('#f7f8f6', {specular: '#ffffff', shininess: 50}), titan: ph('#b9c2c8', {specular: '#ffffff', shininess: 110}), gold: ph('#e2b14a', {specular: '#fff1b8', shininess: 90}),
    goldGlow: ph('#ffcf5a', {emissive: '#ffb627', emissiveIntensity: 0.55}), cyanGlow: ph('#7ff4ff', {emissive: '#2fe3ff', emissiveIntensity: 0.55}), window: ph('#7fe7f0', {emissive: '#33d8e8', emissiveIntensity: 0.55, shininess: 120}),
    glass: ph('#9fe9ee', {transparent: true, opacity: 0.45, shininess: 120, specular: '#ffffff'}), visor: ph('#e0a63a', {specular: '#ffffff', shininess: 140, emissive: '#3a2400'}),
    tile: H.mat('MeshLambertMaterial', {color: '#e3dccf'}), pave: H.mat('MeshLambertMaterial', {color: '#c9bba6'}), paveDark: H.mat('MeshLambertMaterial', {color: '#9fb4b8'}),
    tealFlat: H.mat('MeshLambertMaterial', {color: '#18a7b5'}), tyre: H.mat('MeshLambertMaterial', {color: '#2b2f33'})};
  for (const k of ['tile', 'pave', 'paveDark', 'tealFlat']) { cur.M[k].polygonOffset = true; cur.M[k].polygonOffsetFactor = -2; cur.M[k].polygonOffsetUnits = -2; }
  cur.G = {post: H.geo(new T.CylinderGeometry(0.09, 0.09, 1, 6)), capLight: H.geo(new T.SphereGeometry(0.28, 12, 8)), band: H.geo(new T.TorusGeometry(4.7, 0.18, 6, 48)),
    torso: H.geo(new T.CapsuleGeometry(0.24, 0.42, 4, 10)), belt: H.geo(new T.CylinderGeometry(0.27, 0.27, 0.1, 12)), pack: H.geo(new T.BoxGeometry(0.42, 0.55, 0.2)),
    helmet: H.geo(new T.SphereGeometry(0.24, 18, 12)), visor: H.geo(new T.SphereGeometry(0.17, 16, 10, Math.PI / 2 - 1.1, 2.2, 0.9, 1.2)), arm: H.geo(new T.CapsuleGeometry(0.075, 0.42, 3, 8)),
    leg: H.geo(new T.CapsuleGeometry(0.095, 0.62, 3, 8)), hand: H.geo(new T.SphereGeometry(0.085, 8, 6)),
    roverBody: H.geo(new T.BoxGeometry(2.2, 0.7, 3.4)), roverDeck: H.geo(new T.BoxGeometry(2.6, 0.08, 2.4)), roverStripe: H.geo(new T.BoxGeometry(2.24, 0.16, 3.44)),
    wheel: H.geo(new T.CylinderGeometry(0.45, 0.45, 0.4, 14)), camHead: H.geo(new T.BoxGeometry(0.5, 0.3, 0.3)), fin: H.geo(new T.BoxGeometry(0.25, 4.5, 2.4)),
    archRib: H.geo((() => { const g = new T.TorusGeometry(7.25, 0.16, 6, 32, Math.PI); return g; })())};
  // light: crisp warm sun + warm hemisphere bounce (no shadows)
  cur.sun = new T.DirectionalLight('#fff0dc', 2.1); cur.sun.target.position.set(0, 0, 0); root.add(cur.sun, cur.sun.target);
  cur.hemi = new T.HemisphereLight('#ffe2bd', '#b8643a', 1.05); root.add(cur.hemi);
  cur.sky = buildSky(H); cur.mesas = buildGround(H, lite);
  buildPlaza(H); buildDome(H, lite); buildPavilion(H, lite); buildTowers(H); buildObservatory(H); buildSolar(H, lite); buildGarage(H); buildPad(H);
  sky((ctx && ctx.opts && ctx.opts.sky) || (new URLSearchParams(location.search).get('marssky')) || 'day');
  buildHud();
  const t0 = performance.now(), S = cur.sky, xr = sceneEl.renderer && sceneEl.renderer.xr;
  cur.beh = {el: {isPlaying: true}, tick: () => { if (!cur) return; const t = (performance.now() - t0) / 1000;
    for (const f of cur.anim) f(t);
    const pa = t * 0.012 + 1.2, da = t * 0.003 + 4; S.phobos.position.set(Math.sin(pa) * 1900, 520 + Math.sin(pa * 0.7) * 160, Math.cos(pa) * 1900); S.phobos.rotation.y = t * 0.05;
    S.deimos.position.set(Math.sin(da) * 2150, 760, Math.cos(da) * 2150);
    const inXR = !!(xr && xr.isPresenting); if (cur.hud && cur.hud._xr !== inXR) { cur.hud._xr = inXR; cur.hud.style.display = inXR ? 'none' : 'flex'; }
    if (cur.audio && cur.audio.on && cur.audio.gain) { const cam = sceneEl.camera, wp = cam.getWorldPosition(cur.tmp || (cur.tmp = new T.Vector3())), o = rootEl.object3D.position;
      const dd = Math.hypot(wp.x - o.x - L.pavilion.x, wp.z - o.z - L.pavilion.z), v = 0.16 * Math.max(0.12, Math.min(1, 1 - (dd - 14) / 70)); cur.audio.gain.gain.setTargetAtTime(v, cur.audio.ac.currentTime, 0.3); } } };
  sceneEl.addBehavior(cur.beh);
  console.log('mars colony: built');
  return {ready: Promise.resolve(true), spawnFor: spotFor, ground: terrainH, blocked, go, sky, music};
}
export function unmountColony() { const c = cur; if (!c) return null; cur = null;
  try { c.sceneEl.removeBehavior(c.beh); } catch (e) {}
  const A = c.audio; if (A) { if (A.timer) clearInterval(A.timer); try { A.ac && A.ac.close(); } catch (e) {} }
  if (c.hud) c.hud.remove(); c.els.forEach(e => { if (e.parentNode) e.parentNode.removeChild(e); });
  if (c.root.parent) c.root.parent.remove(c.root);
  const H = c.H; H.geos.forEach(g => g.dispose()); H.mats.forEach(m => m.dispose()); H.texs.forEach(t => t.dispose());
  c.root.traverse(o => { if (o.isInstancedMesh && o.dispose) o.dispose(); });
  return {geometries: H.geos.length, materials: H.mats.length, textures: H.texs.length}; }
export function isMounted() { return !!cur; }

