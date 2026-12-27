/* Saucer Worlds (Dec 2 2026: "more flying saucers all over the place that bring you to different destinations all over the earth ...
   a space station that flies around earth ... around the moon ... around Mars and Jupiter. But I definitely want more places on earth to visit.")
   One ES module, imported on the first saucer trip, registers every destination as its own FP_ROOMS room ('sw-<id>'): each is built on
   arrival and disposed on leave (contract: /raynham/vr/ROOMS.md). Loader, spots, menus and the home-world saucer ports: /raynham/vr/w3d/saucerfleet.js.
   Every room has a parked return Flying Saucer + a departures board (home to Raynham, or hop to any other destination).
   Stylized low-poly, one merged mesh per scene for the scenery, canvas plaques (opaque), no people. */
import {kit, skyAndLight, panel, button, animate} from './common.js?v=1';
const T = window.THREE, D2R = Math.PI / 180;
const FLEET = () => window.FP_SAUCERS;
const yawTo = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz)) / D2R;

/* ---------- small helpers ---------- */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w); }
function fbm(x, y, z, o) { let a = 0, f = 1, m = 0.5; for (let i = 0; i < (o || 4); i++) { a += vnoise(x * f, y * f, z * f) * m; f *= 2.03; m *= 0.5; } return a / (1 - Math.pow(0.5, o || 4)); }
function canvasTex(w, h, draw, wrap) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (wrap) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(wrap, wrap); } return t; }
/* sphere-map texture from a per-pixel colour function f(nx, ny, nz, lat, lon) -> [r,g,b(,a)] at low res, scaled up smoothly */
function sphereTex(w, h, f, post) { const lo = document.createElement('canvas'); lo.width = w; lo.height = h; const x = lo.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) { const lat = (0.5 - (j + 0.5) / h) * Math.PI; for (let i = 0; i < w; i++) { const lon = ((i + 0.5) / w) * Math.PI * 2;
    const nx = Math.cos(lat) * Math.cos(lon), ny = Math.sin(lat), nz = Math.cos(lat) * Math.sin(lon), c = f(nx, ny, nz, lat, lon), o = (j * w + i) * 4;
    im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = c[3] == null ? 255 : c[3]; } }
  x.putImageData(im, 0, 0);
  return canvasTex(w * 2, h * 2, (g, W, H) => { g.imageSmoothingEnabled = true; g.drawImage(lo, 0, 0, W, H); if (post) post(g, W, H); }); }
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const TEX = {
  earth: () => sphereTex(320, 160, (x, y, z, lat) => { const n = fbm(x * 2.2 + 7, y * 2.2, z * 2.2, 5), ice = Math.abs(lat) > 1.25 + (n - 0.5) * 0.3;
    if (ice) return [236, 242, 248]; if (n > 0.55) { const d = fbm(x * 6, y * 6, z * 6, 3); return Math.abs(lat) < 0.45 && d > 0.5 ? mix([196, 170, 110], [170, 140, 90], d) : mix([70, 120, 60], [120, 110, 70], d); }
    return mix([12, 40, 110], [30, 90, 160], Math.min(1, n * 1.6)); }),
  clouds: () => sphereTex(320, 160, (x, y, z) => { const n = fbm(x * 3 + 3, y * 5, z * 3, 5); const a = Math.max(0, Math.min(1, (n - 0.5) * 3.2)); return [255, 255, 255, Math.round(a * 230)]; }),
  moon: () => sphereTex(320, 160, (x, y, z) => { const n = fbm(x * 3, y * 3, z * 3, 5), m = fbm(x * 1.3 + 5, y * 1.3, z * 1.3, 3); const v = 150 + (n - 0.5) * 70 - (m > 0.58 ? 55 : 0); return [v, v, v * 0.98]; },
    (g, W, H) => { const r = rng(11); for (let i = 0; i < 260; i++) { const x = r() * W, y = H * 0.1 + r() * H * 0.8, s = 2 + Math.pow(r(), 3) * 26;
      g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = Math.max(1, s * 0.18); g.beginPath(); g.ellipse(x, y, s, s * 0.9, 0, 0, 7); g.stroke();
      g.fillStyle = 'rgba(230,230,230,0.18)'; g.beginPath(); g.ellipse(x + s * 0.15, y - s * 0.15, s * 0.7, s * 0.6, 0, 0, 7); g.fill(); } }),
  mars: () => sphereTex(320, 160, (x, y, z, lat) => { const n = fbm(x * 2.5, y * 2.5, z * 2.5, 5), d = fbm(x * 1.4 + 9, y * 1.4, z * 1.4, 3);
    if (Math.abs(lat) > 1.33 + (n - 0.5) * 0.2) return [240, 232, 222]; let c = mix([150, 64, 30], [208, 120, 70], n); if (d > 0.6) c = mix(c, [90, 46, 30], (d - 0.6) * 2.2); return c; },
    (g, W, H) => { g.strokeStyle = 'rgba(70,30,15,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.18, H * 0.53); g.bezierCurveTo(W * 0.24, H * 0.5, W * 0.3, H * 0.56, W * 0.38, H * 0.54); g.stroke();
      g.fillStyle = 'rgba(235,190,150,0.6)'; g.beginPath(); g.arc(W * 0.12, H * 0.43, 9, 0, 7); g.fill(); }),
  jupiter: () => sphereTex(400, 200, (x, y, z, lat, lon) => { const w = fbm(x * 3, y * 3, z * 3, 4); const b = Math.sin(lat * 14 + (w - 0.5) * 2.2), t = (b + 1) / 2;
    let c = mix([196, 160, 120], [238, 226, 205], t); if (Math.abs(lat) > 1.1) c = mix(c, [150, 130, 115], 0.6);
    const gx = lon - 3.8, gy = lat + 0.38, e = (gx * gx) / 0.05 + (gy * gy) / 0.008; if (e < 1) c = mix(c, [190, 85, 55], 1 - e * 0.6); return c; }),
  saturn: () => sphereTex(320, 160, (x, y, z, lat) => { const w = fbm(x * 2, y * 2, z * 2, 3); const t = (Math.sin(lat * 18 + (w - 0.5)) + 1) / 2; return mix([206, 180, 130], [236, 220, 180], t); }),
  europa: () => sphereTex(256, 128, (x, y, z) => { const n = fbm(x * 3, y * 3, z * 3, 4); return mix([225, 220, 210], [190, 160, 130], n * 0.6); })
};

/* ---------- shared pieces ---------- */
function stars(g, n, R) { const p = new Float32Array(n * 3), r = rng(5); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); p[i * 3] = R * s * Math.cos(a); p[i * 3 + 1] = R * u; p[i * 3 + 2] = R * s * Math.sin(a); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.Points(geo, new T.PointsMaterial({color: 0xffffff, size: 2, sizeAttenuation: false, fog: false})); g.add(m); return m; }
function planet(g, R, tex, pos, o) { o = o || {}; const m = new T.Mesh(new T.SphereGeometry(R, o.seg || 64, (o.seg || 64) >> 1), new T.MeshLambertMaterial({map: tex, fog: false}));
  m.position.set(...pos); if (o.tilt) m.rotation.z = o.tilt; g.add(m); return m; }
function sunDisc(g, pos, r, col) { const m = new T.Mesh(new T.SphereGeometry(r, 16, 8), new T.MeshBasicMaterial({color: col || 0xfff6e0, fog: false})); m.position.set(...pos); g.add(m); return m; }
function rings(R0, R1, cols) { const geo = new T.RingGeometry(R0, R1, 128, 1), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - R0) / (R1 - R0), 0.5); }
  const tex = canvasTex(512, 4, (x, W, H) => { const gr = x.createLinearGradient(0, 0, W, 0); cols.forEach(([s, c]) => gr.addColorStop(s, c)); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({map: tex, side: T.DoubleSide, transparent: true, depthWrite: false, fog: false})); m.rotation.x = -Math.PI / 2; return m; }
const SATURN_RINGS = [[0, 'rgba(160,140,110,0)'], [0.05, 'rgba(170,150,120,0.35)'], [0.3, 'rgba(225,205,170,0.9)'], [0.55, 'rgba(235,215,180,0.95)'], [0.6, 'rgba(20,20,20,0.05)'], [0.66, 'rgba(210,190,160,0.8)'], [0.9, 'rgba(200,180,150,0.6)'], [1, 'rgba(190,170,140,0)']];
// opaque sign (transparent:false, depthWrite:true) on a post
function sign(g, title, sub, p, ry, w, col) {
  const tex = canvasTex(1024, 256, (x, W, H) => { x.fillStyle = '#0b1a2a'; x.fillRect(0, 0, W, H); x.strokeStyle = col || '#7ff6ff'; x.lineWidth = 12; x.strokeRect(8, 8, W - 16, H - 16);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eafcff'; x.font = 'bold 76px system-ui,sans-serif'; x.fillText(title, W / 2, sub ? 92 : H / 2);
    if (sub) { x.fillStyle = col || '#7ff6ff'; x.font = '44px system-ui,sans-serif'; x.fillText(sub, W / 2, 182); } });
  const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({map: tex, side: T.DoubleSide, fog: false, toneMapped: false}));
  m.position.set(...p); m.rotation.y = ry * D2R; g.add(m);
  const ph = Math.max(0.1, p[1] - w / 8 - (sign.base || 0)); const post = new T.Mesh(new T.BoxGeometry(0.14, ph, 0.14), new T.MeshLambertMaterial({color: 0x2c3440})); post.position.set(0, -w / 8 - ph / 2, -0.04); m.add(post);
  return m; }
function saucerModel() { const ufo = new T.Group();
  const hull = new T.MeshStandardMaterial({color: 0xd5dde6, metalness: 0.8, roughness: 0.3}), glow = new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false});
  const pts = [[0, -0.9], [2.2, -0.75], [4.4, -0.25], [5.2, 0], [4.4, 0.32], [2.4, 0.7], [0, 0.82]].map(q => new T.Vector2(q[0], q[1]));
  ufo.add(new T.Mesh(new T.LatheGeometry(pts, 40), hull));
  const dome = new T.Mesh(new T.SphereGeometry(1.9, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({color: 0x9fe8ff, metalness: 0.1, roughness: 0.1, emissive: 0x1c6c88, emissiveIntensity: 0.5}));
  dome.position.y = 0.7; ufo.add(dome);
  const rim = new T.Mesh(new T.TorusGeometry(5.0, 0.09, 6, 64), glow); rim.rotation.x = Math.PI / 2; ufo.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, l = new T.Mesh(new T.SphereGeometry(0.16, 8, 4), i % 2 ? glow : new T.MeshBasicMaterial({color: 0xffc46b, toneMapped: false})); l.position.set(Math.cos(a) * 4.6, -0.1, Math.sin(a) * 4.6); ufo.add(l); }
  const under = new T.Mesh(new T.CircleGeometry(2.0, 28), glow); under.rotation.x = Math.PI / 2; under.position.y = -0.92; ufo.add(under);
  return ufo; }

/* return saucer + departures board. at = {x, y, z} pad centre, ry = the way the board faces (deg) */
function saucerPort(g, rootEl, ctx, st, id, at, ry) {
  const pad = new T.Group(); pad.position.set(at.x, at.y, at.z); g.add(pad);
  const dark = new T.MeshLambertMaterial({color: 0x2b2d31}), glow = new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false});
  const base = new T.Mesh(new T.CylinderGeometry(7, 7.4, 0.3, 40), dark); base.position.y = 0.15; pad.add(base);
  const ring = new T.Mesh(new T.RingGeometry(6.1, 6.45, 48), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.31; pad.add(ring);
  const ufo = saucerModel(); ufo.position.y = 2.6; pad.add(ufo);
  const a = ry * D2R, ox = Math.sin(a), oz = Math.cos(a);
  const bx = at.x + ox * 9.5, bz = at.z + oz * 9.5;
  sign.base = at.y; sign(g, 'RETURN FLYING SAUCER', 'Click the saucer, or pick a destination', [bx, at.y + 3.3, bz], ry, 4.4); sign.base = 0;
  const S = FLEET(), list = S ? S.DESTS.filter(d => d.id !== id) : [];
  const rx = Math.cos(a), rz = -Math.sin(a), P = (dx, dy) => [bx + rx * dx + ox * 0.08, at.y + dy, bz + rz * dx + oz * 0.08];
  button(rootEl, '\u2190 Fly home to Raynham', P(0, 2.35), ry, '#9ffcff', () => launch(ctx, st, null), 2.6);
  list.forEach((d, i) => { const col = i % 3, row = Math.floor(i / 3); button(rootEl, d.short || d.label, P((col - 1) * 1.45, 1.97 - row * 0.34), ry, d.tab === 'space' ? '#c8b6ff' : '#FFD700', () => launch(ctx, st, d.id), 1.38); });
  const hit = document.createElement('a-entity'); hit.className = 'btn'; hit.setAttribute('geometry', 'primitive: cylinder; radius: 5.2; height: 2.2');
  hit.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false'); hit.setAttribute('position', at.x + ' ' + (at.y + 2.6) + ' ' + at.z);
  hit.addEventListener('click', () => launch(ctx, st, null)); rootEl.appendChild(hit);
  st.port = {ufo, at}; st.ticks.push(dt => { if (st.fly) return; st.bob = (st.bob || 0) + dt; ufo.position.y = 2.6 + Math.sin(st.bob * 1.6) * 0.12; ufo.rotation.y += dt * 0.4; });
}
// board the saucer, lift off, then go (dest null = home to Raynham)
function launch(ctx, st, dest) {
  if (st.fly || !st.port) return; const S = FLEET(); if (!S) return;
  const at = st.port.at; ctx.teleport(at.x, at.y + 2.0, at.z + 0.01, undefined); if (window.JFVR) JFVR.fly = true;
  const rig = document.querySelector('#rig'); st.fly = {t: 0, y0: rig ? rig.object3D.position.y : 0, rig, dest};
  ctx.toast(dest ? 'Saucer lift-off - next stop: ' + S.label(dest) : 'Saucer lift-off - heading home to Raynham');
}
function flyTick(st, dt) { const f = st.fly; if (!f) return; f.t += dt; const k = Math.min(1, f.t / 3.2), e = k * k * (3 - 2 * k);
  if (f.rig) f.rig.object3D.position.y = f.y0 + 90 * e; st.port.ufo.position.y = 2.6 + 90 * e; st.port.ufo.rotation.y += dt * 3;
  if (k >= 1 && !f.done) { f.done = true; const S = FLEET(); if (S) { if (f.dest) S.go(f.dest, 'saucer'); else S.home(); } } }

/* ---------- Earth destinations ---------- */
function rome(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x5f9fe0, 0xdfe9f2, 0x8a7a5a, [60, 90, 40], 1.5);
  const K = kit(T), CZ = -150, A = 94, B = 78;
  K.add(new T.CircleGeometry(1400, 40), 0xc9b48c, [0, -0.02, 0], [-90, 0, 0]);
  K.box(10, 0.04, 210, 0x9a948a, [0, 0.01, -60]);
  for (const [x, z, w, d] of [[-70, 40, 90, 70], [80, 50, 100, 80], [-120, -60, 60, 120]]) K.box(w, 0.03, d, 0x8fa060, [x, 0.0, z]);
  // Colosseum: three arcade tiers + attic, the outer ring broken down on the south-west side
  const N = 76, tierH = [10.5, 11.5, 11.5, 12];
  const ell = t => [Math.cos(t) * A, CZ + Math.sin(t) * B];
  for (let i = 0; i < N; i++) { const t0 = i / N * Math.PI * 2, t1 = (i + 1) / N * Math.PI * 2, [x0, z0] = ell(t0), [x1, z1] = ell(t1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0) / D2R, deg = t0 / D2R;
    const ruined = deg > 105 && deg < 205; const tiers = ruined ? (deg > 125 && deg < 185 ? 2 : 3) : 4;
    const entrance = Math.abs(deg - 90) < 3;
    let y = 0; for (let k = 0; k < tiers; k++) { const h = tierH[k], col = k % 2 ? 0xd9c9a6 : 0xcdbb95;
      if (k < 3) { K.box(2.4, h, 2.6, col, [x0, y + h / 2, z0], [0, ang, 0]); K.box(L, h * 0.28, 2.6, col, [mx, y + h * 0.86, mz], [0, ang, 0]); if (k === 0 && !entrance) K.box(L, 0.6, 2.8, 0xb9a882, [mx, y + 0.3, mz], [0, ang, 0]); }
      else K.box(L + 0.1, h, 2.4, col, [mx, y + h / 2, mz], [0, ang, 0]);
      K.box(L + 0.2, 0.7, 3.0, 0xe4d6b6, [mx, y + h, mz], [0, ang, 0]); y += h; }
    const ix0 = Math.cos(t0) * (A - 14), iz0 = CZ + Math.sin(t0) * (B - 14), ix1 = Math.cos(t1) * (A - 14), iz1 = CZ + Math.sin(t1) * (B - 14);
    if (!entrance) K.box(Math.hypot(ix1 - ix0, iz1 - iz0) + 0.2, 30, 2, 0xc4b08a, [(ix0 + ix1) / 2, 15, (iz0 + iz1) / 2], [0, Math.atan2(-(iz1 - iz0), ix1 - ix0) / D2R, 0]); }
  const seat = new T.Mesh(new T.CylinderGeometry(1, 0.6, 1, 64, 1, true), new T.MeshLambertMaterial({color: 0xb8a37f, side: T.DoubleSide}));
  seat.scale.set(A - 15, 26, B - 15); seat.position.set(0, 15, CZ); g.add(seat);
  K.add(new T.CircleGeometry(1, 48), 0xdcc79a, [0, 0.05, CZ], [-90, 0, 0], [(A - 15) * 0.6, (B - 15) * 0.6, 1]);
  // Roman Forum: Temple of Saturn (8 columns), Temple of Castor & Pollux (3 columns), Arch of Titus on the Via Sacra
  K.box(22, 5, 14, 0xb9ab8f, [-46, 2.5, -40]);
  for (let i = 0; i < 6; i++) K.cyl(0.75, 0.8, 11, 0xd0c4ae, [-56 + i * 4, 10.5, -34], 12);
  K.cyl(0.75, 0.8, 11, 0xd0c4ae, [-56, 10.5, -38], 12); K.cyl(0.75, 0.8, 11, 0xd0c4ae, [-36, 10.5, -38], 12);
  K.box(22, 2.2, 6, 0xd8ccb4, [-46, 17.1, -36]); K.box(22, 0.6, 6.4, 0xe4d8c0, [-46, 18.5, -36]);
  K.box(10, 7, 10, 0xb9ab8f, [42, 3.5, -50]);
  for (let i = 0; i < 3; i++) K.cyl(0.7, 0.75, 12.5, 0xe6dcc8, [38 + i * 4, 13.25, -46], 14);
  K.box(11, 2, 2.4, 0xe6dcc8, [42, 20.5, -46]);
  K.box(4.2, 15.4, 4.8, 0xd6c8a8, [-4.6, 7.7, -95]); K.box(4.2, 15.4, 4.8, 0xd6c8a8, [4.6, 7.7, -95]); K.box(13.5, 6.4, 4.8, 0xdacdaf, [0, 12.2, -95]);
  K.box(14.2, 0.8, 5.2, 0xe8dcc0, [0, 15.6, -95]);
  for (const [x, z] of [[-20, -10], [18, -18], [-30, -70], [30, -80], [-8, -60], [10, -40]]) { K.cyl(0.6, 0.65, 4 + (Math.abs(x) % 5), 0xd2c6ae, [x, 2.5, z], 10); }
  for (const [x, z] of [[-25, -55], [25, -60], [-60, -10], [60, -20], [-15, -30]]) K.box(5, 1.2, 3, 0xc2b59c, [x, 0.6, z]);
  const r = rng(3); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 420, z = 60 - r() * 340; if (Math.abs(x) < 110 && z < 0 && z > -250) continue; if (Math.abs(x) < 40 && z > -20) continue;
    if (i % 3) { K.cyl(0.35, 0.5, 9, 0x6b4a2e, [x, 4.5, z], 6); K.sph(6, 0x3f6e33, [x, 10.5, z], [1, 0.38, 1], 10); } else K.cone(1.6, 14, 0x2f5a2c, [x, 7, z], 8); }
  K.sph(120, 0x7e8f58, [-260, -60, -40], [1, 0.62, 1.2], 14);
  for (let i = 0; i < 8; i++) K.box(14 + i * 2, 9 + (i % 3) * 4, 12, i % 2 ? 0xd9a777 : 0xe6c79a, [180 + (i % 4) * 22, 5, -220 + Math.floor(i / 4) * 30]);
  g.add(K.build({jitter: 0.08}));
  panel(T, g, ['The Colosseum', 'The Flavian Amphitheatre opened in AD 80 under Emperor Titus. About 189 m by 156 m and 48 m tall, it held some 50,000 spectators.', 'Its three tiers of arches are framed by Doric, Ionic and Corinthian half-columns; the south side fell in medieval earthquakes.'], {p: [-6, 1.7, 22], ry: 0, w: 2.6});
  panel(T, g, ['The Roman Forum', 'For centuries this valley was the centre of Roman public life: temples, law courts and the Senate house lined the Via Sacra.', 'Eight columns of the Temple of Saturn and three of the Temple of Castor and Pollux still stand.'], {p: [6, 1.7, 22], ry: 0, w: 2.6});
  panel(T, g, ['Arch of Titus', 'Built about AD 81 by Emperor Domitian to honour his brother Titus. It inspired many later arches, including the Arc de Triomphe in Paris.'], {p: [10, 1.6, -86], ry: -20, w: 2.2});
  saucerPort(g, rootEl, ctx, st, 'rome', {x: 28, y: 0, z: 36}, -60);
  st.blocked = (x, z) => { const e = Math.hypot(x / A, (z - CZ) / B); if (e > 0.62 && e < 1.04 && !(Math.abs(x) < 3.5 && z > CZ)) return true;
    if (Math.abs(x + 46) < 11 && Math.abs(z + 40) < 7) return true; if (Math.abs(x - 42) < 5 && Math.abs(z + 50) < 5) return true; return Math.hypot(x, z + 60) > 420; };
}

function beam(K, a, b, t, col) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / L, dy / L, dz / L));
  const m = new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(1, 1, 1));
  const geo = new T.BoxGeometry(t, L, t); geo.applyMatrix4(m); K.add(geo, col); }
function paris(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x6aa2d8, 0xe2e8ee, 0x6b7a55, [-50, 80, 60], 1.45);
  const K = kit(T), TZ = -260, BR = 0x6b5442;
  K.add(new T.CircleGeometry(1450, 40), 0xb8b0a0, [0, -0.02, 0], [-90, 0, 0]);
  for (const sx of [-1, 1]) { K.box(70, 0.05, 560, 0x5f9a45, [sx * 50, 0.01, 260]); K.box(16, 0.05, 560, 0xd8ccb0, [sx * 98, 0.012, 260]); }
  K.box(24, 0.05, 560, 0xd6c9a9, [0, 0.012, 260]);
  for (const sx of [-1, 1]) for (let i = 0; i < 28; i++) { const z = i * 20; for (const xo of [88, 110]) { K.cyl(0.3, 0.4, 5, 0x5a4330, [sx * xo, 2.5, z], 6); K.sph(3.6, 0x3d6a2e, [sx * xo, 7, z], [1, 1.1, 1], 8); } }
  // the tower: four lattice legs to the first floor (57 m), a tapering frame to the second floor (115 m), the shaft to the top (276 m), antenna to 330 m
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const leg = (y, h) => { const cx = sx * h, cz = TZ + sz * h, w = Math.max(3.5, 15 * (1 - y / 62)); return [[cx, y, cz], [cx - sx * w, y, cz], [cx - sx * w, y, cz - sz * w], [cx, y, cz - sz * w]]; };
    const steps = 6; for (let i = 0; i < steps; i++) { const y0 = i / steps * 57, y1 = (i + 1) / steps * 57, h0 = 62 - 26 * Math.pow(i / steps, 0.8), h1 = 62 - 26 * Math.pow((i + 1) / steps, 0.8);
      const A0 = leg(y0, h0), A1 = leg(y1, h1); for (let k = 0; k < 4; k++) { beam(K, A0[k], A1[k], 1.1, BR); beam(K, A0[k], A1[(k + 1) % 4], 0.45, BR); beam(K, A0[(k + 1) % 4], A1[k], 0.45, BR); } } }
  for (let s = 0; s < 4; s++) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, v = -50 + u * 100, y = 50 - (1 - Math.sin(u * Math.PI)) * 30 - 4;
      pts.push(s === 0 ? [v, y, TZ - 50] : s === 1 ? [v, y, TZ + 50] : s === 2 ? [-50, y, TZ + v] : [50, y, TZ + v]); }
    for (let i = 0; i < 10; i++) beam(K, pts[i], pts[i + 1], 0.9, BR); }
  const lv = [[57, 36], [115, 20], [196, 10], [276, 5]];
  for (let L = 0; L < lv.length - 1; L++) { const [y0, h0] = lv[L], [y1, h1] = lv[L + 1], n = L === 0 ? 5 : 7;
    for (let i = 0; i < n; i++) { const a0 = y0 + (y1 - y0) * i / n, a1 = y0 + (y1 - y0) * (i + 1) / n, b0 = h0 + (h1 - h0) * i / n, b1 = h0 + (h1 - h0) * (i + 1) / n;
      const C = (y, h) => [[-h, y, TZ - h], [h, y, TZ - h], [h, y, TZ + h], [-h, y, TZ + h]], P0 = C(a0, b0), P1 = C(a1, b1);
      for (let k = 0; k < 4; k++) { beam(K, P0[k], P1[k], 1.0, BR); beam(K, P0[k], P1[(k + 1) % 4], 0.35, BR); beam(K, P0[(k + 1) % 4], P1[k], 0.35, BR); } } }
  K.box(78, 4, 78, 0x5e4a3a, [0, 57, TZ]); K.box(82, 1.5, 82, 0x76604c, [0, 59.5, TZ]);
  K.box(44, 3, 44, 0x5e4a3a, [0, 115, TZ]); K.box(46, 1.2, 46, 0x76604c, [0, 117, TZ]);
  K.box(14, 6, 14, 0x5e4a3a, [0, 276, TZ]); K.box(8, 10, 8, 0x6c5848, [0, 284, TZ]); K.cyl(0.9, 1.6, 40, 0x8a8f96, [0, 309, TZ], 8);
  // the Seine, Pont d'Iena, the Trocadero; Ecole Militaire; Haussmann blocks
  K.box(1600, 0.06, 60, 0x4a6f86, [0, 0.03, TZ - 150]); K.box(36, 2, 70, 0xc9c0ae, [0, 1.2, TZ - 150]);
  for (const sx of [-1, 1]) { K.box(160, 22, 22, 0xe4dccb, [sx * 120, 11, TZ - 330], [0, sx * 18, 0]); K.box(30, 26, 30, 0xe8e0cf, [sx * 34, 13, TZ - 300]); }
  K.box(260, 24, 40, 0xe2d8c2, [0, 12, 600]); K.box(40, 34, 40, 0xe8dfca, [0, 17, 590]); K.sph(14, 0x6f7a80, [0, 34, 590], [1, 0.8, 1], 12);
  for (const sx of [-1, 1]) for (let i = 0; i < 14; i++) { const z = TZ + 80 + i * 60, h = 20 + (i % 3) * 2;
    K.box(40, h, 52, 0xe7dcc4, [sx * 175, h / 2, z]); K.box(41, 5, 53, 0x6c7378, [sx * 175, h + 2.3, z]); }
  g.add(K.build({jitter: 0.05}));
  panel(T, g, ['La Tour Eiffel', 'Built by Gustave Eiffel\'s company in just over two years for the 1889 World\'s Fair. 330 m tall with its antennas, it was the tallest structure on Earth until 1930.', 'About 18,000 iron parts and 2.5 million rivets; it is repainted by hand roughly every seven years.'], {p: [-4, 1.7, 150], ry: 0, w: 2.6});
  panel(T, g, ['Champ de Mars', 'Once the parade ground of the Ecole Militaire (behind you), today a long public garden from the military school to the tower and the Seine.', 'Across the river: the Trocadero and the Palais de Chaillot.'], {p: [4, 1.7, 150], ry: 0, w: 2.6});
  saucerPort(g, rootEl, ctx, st, 'paris', {x: -30, y: 0, z: 174}, 60);
  st.blocked = (x, z) => { for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (Math.hypot(x - sx * 54, z - (TZ + sz * 54)) < 11) return true;
    if (z < TZ - 120 && z > TZ - 180 && Math.abs(x) > 18) return true; return Math.abs(x) > 150 || z > 560 || z < TZ - 290; };
}

function kyoto(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x7fb2e0, 0xf1ece0, 0x5f7a4a, [40, 70, 50], 1.35);
  const K = kit(T), PZ = -95;
  K.add(new T.CircleGeometry(1200, 40), 0x6f8f4f, [0, -0.02, 0], [-90, 0, 0]);
  K.box(6, 0.04, 120, 0xcfc4ad, [0, 0.01, -30]); K.box(60, 0.04, 40, 0xd9cfba, [0, 0.012, PZ]);
  // five-storey pagoda (after To-ji, 55 m)
  let y = 1.6; K.box(16, 1.6, 16, 0xb8b0a0, [0, 0.8, PZ]);
  for (let i = 0; i < 5; i++) { const w = 10 - i * 1.2, h = i ? 5.2 : 6.5, rw = w + 6.5 - i * 0.6;
    K.box(w, h, w, 0x6e3a22, [0, y + h / 2, PZ]); K.box(w + 0.2, 0.5, w + 0.2, 0xe9e0cc, [0, y + h * 0.7, PZ]); y += h;
    K.box(rw, 0.8, rw, 0x3c3f45, [0, y + 0.2, PZ]); K.box(rw + 1.4, 0.35, rw + 1.4, 0x34373c, [0, y + 0.75, PZ]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.cone(0.5, 1.4, 0x34373c, [sx * (rw + 1.2) / 2, y + 1.2, PZ + sz * (rw + 1.2) / 2], 4);
    y += 1.2; }
  K.cyl(0.35, 0.45, 12, 0xa7834a, [0, y + 6, PZ], 8); for (let i = 0; i < 9; i++) K.cyl(1.1, 1.1, 0.25, 0xb8925a, [0, y + 2 + i * 1.1, PZ], 10);
  K.sph(0.7, 0xc9a35d, [0, y + 12.4, PZ], null, 8);
  K.box(30, 1.2, 18, 0xb8b0a0, [-48, 0.6, PZ + 10]); K.box(26, 8, 14, 0x7a3e24, [-48, 5.2, PZ + 10]); K.box(34, 1.2, 22, 0x3c3f45, [-48, 9.8, PZ + 10]);
  K.box(22, 4, 12, 0x34373c, [-48, 12.2, PZ + 10]); K.box(30, 0.7, 2, 0x34373c, [-48, 14.4, PZ + 10]);
  // Fushimi-Inari-style torii tunnel
  for (let i = 0; i < 34; i++) { const u = i / 33, x = -12 - u * 70, z = 18 - Math.sin(u * 2.6) * 26, a = Math.atan2(-Math.cos(u * 2.6) * 26 * 2.6 / 70, 1) / D2R + 90;
    const f = K.frame(x, 0, z, a), c = 0xe4471f; K.cyl(0.22, 0.24, 4.2, c, [-1.5, 2.1, 0], 8, null, f); K.cyl(0.22, 0.24, 4.2, c, [1.5, 2.1, 0], 8, null, f);
    K.box(4.0, 0.25, 0.3, c, [0, 3.5, 0], null, f); K.box(4.6, 0.32, 0.42, 0x1d1d1d, [0, 4.25, 0], null, f); K.box(0.5, 0.3, 0.35, 0x1d1d1d, [-1.5, 0.15, 0], null, f); K.box(0.5, 0.3, 0.35, 0x1d1d1d, [1.5, 0.15, 0], null, f); }
  // Ryoan-ji-style rock garden: raked gravel, 15 stones in five groups, an earthen wall
  K.box(26, 3, 0.8, 0xc9a072, [42, 1.5, -32]); K.box(26.6, 0.4, 1.4, 0x3c3f45, [42, 3.2, -32]); K.box(0.8, 3, 11, 0xc9a072, [55, 1.5, -26.5]);
  const R = rng(15); [[33, -29, 5], [38, -24, 2], [44, -28, 3], [49, -24, 2], [52, -30, 3]].forEach(([x, z, n]) => { for (let k = 0; k < n; k++) { const s = 0.4 + R() * 0.7;
    K.ico(s, 0x6c6a62, [x + (R() - 0.5) * 2, s * 0.5, z + (R() - 0.5) * 1.6], [1.3, 0.8, 1]); } K.add(new T.CircleGeometry(1.6, 12), 0x4f6b33, [x, 0.03, z], [-90, 0, 0], [1, 0.7, 1]); });
  for (let i = 0; i < 10; i++) { const x = 5 + (i % 5) * 9, z = 22 - Math.floor(i / 5) * 6 - 40; K.box(0.5, 0.5, 0.5, 0x9a968c, [x - 30, 0.25, z]); K.box(0.9, 0.9, 0.9, 0x8c887e, [x - 30, 1.0, z]); K.cone(0.8, 0.5, 0x7e7a70, [x - 30, 1.7, z], 4); }
  const r2 = rng(8); for (let i = 0; i < 40; i++) { const x = (r2() - 0.5) * 240, z = 40 - r2() * 220; if (Math.hypot(x, z - PZ) < 22 || (x > 25 && x < 60 && z < -18 && z > -36) || (Math.abs(x) < 10 && z > -60) || (x < -8 && x > -86 && z > -12 && z < 24) || (x > 14 && x < 40 && z > 26)) continue;
    const c = i % 4 === 0 ? 0xf2b8c6 : i % 4 === 1 ? 0xd2452a : i % 4 === 2 ? 0xe58a2e : 0x3f6a33; K.cyl(0.25, 0.35, 3, 0x5a3e2a, [x, 1.5, z], 6); K.sph(2.8, c, [x, 4.2, z], [1.2, 0.8, 1.2], 8); }
  for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.32, d = 700 + (i % 3) * 120; K.sph(260 + (i % 2) * 80, i % 2 ? 0x4c6b46 : 0x557852, [Math.sin(a) * d, -90, -Math.cos(a) * d], [1.3, 0.55, 1], 10); }
  g.add(K.build({jitter: 0.07}));
  const gravel = canvasTex(512, 256, (x, W, H) => { x.fillStyle = '#d9d4c6'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(150,145,130,0.55)'; x.lineWidth = 3; for (let yy = 6; yy < H; yy += 10) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } });
  const gm = new T.Mesh(new T.PlaneGeometry(25, 10), new T.MeshLambertMaterial({map: gravel})); gm.rotation.x = -Math.PI / 2; gm.position.set(42, 0.02, -26.5); g.add(gm);
  panel(T, g, ['Kyoto, Japan', 'Japan\'s imperial capital from 794 to 1868, Kyoto has some 1,600 Buddhist temples and 400 Shinto shrines.', 'The five-storey pagoda here follows To-ji\'s, at 55 m the tallest wooden pagoda in Japan.'], {p: [-4, 1.7, 24], ry: 0, w: 2.5});
  panel(T, g, ['Torii gates & Zen garden', 'At Fushimi Inari Taisha thousands of vermilion torii, each donated by a family or business, form tunnels up Mount Inari.', 'In the Ryoan-ji rock garden 15 stones sit in raked gravel; from any one spot on the veranda you can only ever see 14 of them.'], {p: [4, 1.7, 24], ry: 0, w: 2.5});
  saucerPort(g, rootEl, ctx, st, 'kyoto', {x: 27, y: 0, z: 42}, -60);
  st.blocked = (x, z) => Math.hypot(x, z - PZ) < 8.5 || (Math.abs(x + 48) < 14 && Math.abs(z - PZ - 10) < 8) || (z < -31.5 && z > -32.5 && x > 29 && x < 55) || Math.hypot(x, z + 40) > 200;
}

function gothenburg(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x6f9fd2, 0xe6edf2, 0x50606a, [-60, 60, 30], 1.35);
  const K = kit(T), WL = -1.2;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const w = new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.MeshPhongMaterial({color: 0x2f5f7c, shininess: 70, specular: 0x6f8fa8})); w.rotation.x = -Math.PI / 2; w.position.set(i * 1600, WL, j * 1600 - 300); g.add(w); }
  const isl = (x, z) => -1.5 + 5.5 * Math.sqrt(Math.max(0, 1 - (x * x + (z + 10) * (z + 10)) / (70 * 70)));
  const main = new T.Mesh(new T.SphereGeometry(70, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshLambertMaterial({color: 0x9c8f88})); main.scale.set(1, 5.5 / 70, 1); main.position.set(0, -1.5, -10); g.add(main);
  const R = rng(21); for (let i = 0; i < 18; i++) { const a = R() * 6.28, d = 140 + R() * 600, s = 10 + R() * 40; K.sph(s, R() > 0.5 ? 0x9a8c84 : 0x8e837c, [Math.sin(a) * d, WL - s * 0.85, -Math.cos(a) * d - 120], [1, 1, 0.8 + R() * 0.6], 10); }
  K.box(4, 0.3, 26, 0x8a6a48, [12, 0.5, 52]); for (let i = 0; i < 6; i++) { K.cyl(0.18, 0.18, 2.2, 0x5a4532, [10.4, -0.4, 41 + i * 4.4], 6); K.cyl(0.18, 0.18, 2.2, 0x5a4532, [13.6, -0.4, 41 + i * 4.4], 6); }
  // falu-red cottages with white trim
  [[-22, -24, 20], [-8, -38, -10], [16, -30, 35], [30, -4, 80]].forEach(([x, z, a]) => { const f = K.frame(x, isl(x, z), z, a);
    K.box(8, 4.2, 6, 0x8e2a21, [0, 2.1, 0], null, f); K.box(8.3, 0.25, 6.3, 0xf3f1ea, [0, 4.2, 0], null, f);
    K.add(new T.CylinderGeometry(0.01, 4.6, 3, 4, 1), 0x2e3236, [0, 5.6, 0], [0, 45, 0], [1.25, 1, 0.95], f);
    K.box(1.2, 2, 0.1, 0xf3f1ea, [0, 1, 3.02], null, f); K.box(1.1, 1.0, 0.1, 0xf3f1ea, [-2.6, 2.4, 3.02], null, f); K.box(1.1, 1.0, 0.1, 0xf3f1ea, [2.6, 2.4, 3.02], null, f); });
  [[-30, 50], [-40, 38]].forEach(([x, z]) => { K.box(6, 3.5, 5, 0x8e2a21, [x, 1.0, z]); K.add(new T.CylinderGeometry(0.01, 4, 2.4, 4, 1), 0x30343a, [x, 3.9, z], [0, 45, 0]); });
  const fy = isl(-4, -12); K.cyl(0.08, 0.08, 9, 0xf4f4f4, [-4, fy + 4.5, -12], 6); K.box(1.8, 1.1, 0.04, 0x005293, [-3.05, fy + 8.3, -12]); K.box(1.8, 0.22, 0.05, 0xfecc02, [-3.05, fy + 8.3, -12]); K.box(0.22, 1.1, 0.05, 0xfecc02, [-3.4, fy + 8.3, -12]);
  // lighthouse on an outer skerry
  K.sph(18, 0x968a82, [-260, WL - 15, -60], [1, 1, 1], 10); K.cyl(2.2, 3, 22, 0xf4f2ee, [-260, 13, -60], 12); K.cyl(2.25, 2.95, 4, 0xc4312b, [-260, 10, -60], 12);
  K.cyl(2.6, 2.6, 3, 0x2b2f33, [-260, 25.5, -60], 12); K.cone(2.8, 2.5, 0xc4312b, [-260, 28.3, -60], 12);
  // Gothenburg across the water: the Lipstick, Barken Viking, the Alvsborg Bridge, harbour cranes
  const CX = 240, CZ = -820;
  for (let i = 0; i < 10; i++) K.box(16, 4.6, 16, i % 2 ? 0xf3f0ea : 0xc52b26, [CX, 2.3 + i * 4.6 + WL, CZ]); K.box(12, 6, 12, 0xf3f0ea, [CX, 49 + WL, CZ]);
  for (let i = 0; i < 12; i++) K.box(30 + (i % 3) * 10, 14 + (i % 4) * 6, 22, [0xe8dfcc, 0xd8c3a0, 0xa9b4bc, 0xe2e2dc][i % 4], [CX - 220 + i * 38, 8 + WL, CZ - 40 - (i % 2) * 30]);
  K.box(80, 6, 12, 0xf6f6f2, [CX - 90, WL + 2, CZ + 20]); K.box(80, 1, 12.5, 0x1f2a30, [CX - 90, WL + 5.3, CZ + 20]);
  for (let i = 0; i < 4; i++) { K.cyl(0.6, 0.8, 46, 0xd8c8a8, [CX - 120 + i * 20, WL + 28, CZ + 20], 6); for (let y = 0; y < 3; y++) K.box(0.5, 0.5, 16 - y * 3, 0xd8c8a8, [CX - 120 + i * 20, WL + 18 + y * 12, CZ + 20]); }
  const BX = -380, BZ = -700; for (const s of [-1, 1]) { K.box(5, 107, 5, 0xc8ccd0, [BX + s * 210, WL + 53, BZ]); K.box(5, 4, 22, 0xc8ccd0, [BX + s * 210, WL + 100, BZ]); }
  K.box(900, 4, 22, 0xd0d4d8, [BX, WL + 46, BZ]);
  const cab = x => { const d = Math.abs(x - BX); return d < 210 ? 50 + 50 * Math.pow(d / 210, 2) : 100 - 54 * Math.min(1, (d - 210) / 240); };
  for (let i = 0; i < 40; i++) { const x0 = BX - 440 + i * 22, h = cab(x0); K.box(0.4, h - 46, 0.4, 0xb0b6bc, [x0, WL + 46 + (h - 46) / 2, BZ]); }
  for (let i = 0; i < 6; i++) { const f = K.frame(CX + 120 + i * 40, WL, CZ - 20, 0); K.box(3, 45, 3, 0xe8732a, [-6, 22, 0], null, f); K.box(3, 45, 3, 0xe8732a, [6, 22, 0], null, f); K.box(4, 3, 60, 0xe8732a, [0, 45, -10], null, f); }
  // sailboats + an archipelago ferry
  const boats = []; for (let i = 0; i < 6; i++) { const B = kit(T); B.box(7, 1.2, 2.2, 0xf6f6f6, [0, 0.4, 0]); B.cyl(0.08, 0.1, 10, 0xdcdcdc, [0, 5.5, 0], 6);
    B.add(new T.ConeGeometry(2.6, 8, 3, 1), 0xffffff, [-1.6, 5.4, 0], [0, 0, 0], [1, 1, 0.05]); const m = B.build(); const a = i * 1.1; m.position.set(Math.sin(a) * (120 + i * 30), WL, -Math.cos(a) * (120 + i * 30) - 60); m.rotation.y = a; g.add(m); boats.push(m); }
  const F = kit(T); F.box(30, 4, 8, 0xf4f4f0, [0, 1, 0]); F.box(16, 3.5, 7, 0xffffff, [-2, 4.6, 0]); F.box(16.2, 0.5, 7.2, 0xfcc000, [-2, 6.5, 0]); F.box(30.2, 0.6, 8.2, 0x2a2a2a, [0, -0.8, 0]); const ferry = F.build(); g.add(ferry);
  g.add(K.build({jitter: 0.06}));
  let ft = 0; st.ticks.push(dt => { ft += dt; boats.forEach((b, i) => { b.position.y = WL + Math.sin(ft * 1.3 + i) * 0.15; b.rotation.z = Math.sin(ft * 0.9 + i) * 0.04; });
    const a = ft * 0.02; ferry.position.set(Math.cos(a) * 220, WL + 0.6, Math.sin(a) * 160 - 120); ferry.rotation.y = -a; });
  panel(T, g, ['Gothenburg & the West Coast archipelago', 'Sweden\'s second city was founded in 1621 by King Gustav II Adolf and has the largest port in Scandinavia.', 'South of the city, car-free islands such as Styrso, Vrango, Branno and Donso are reached by small ferries from Saltholmen.'], {p: [-3, isl(-3, 28) + 1.7, 28], ry: 0, w: 2.5});
  panel(T, g, ['Across the water', 'The red-and-white tower is Lilla Bommen, nicknamed "the Lipstick" (86 m). Nearby the four-masted barque Viking (1906) is moored for good.', 'Far left: the Alvsborg Bridge (1966) over the harbour mouth. North of here the granite coast of Bohuslan runs up towards Norway.'], {p: [3.5, isl(3.5, 28) + 1.7, 28], ry: 0, w: 2.5});
  saucerPort(g, rootEl, ctx, st, 'gothenburg', {x: -24, y: isl(-24, 20), z: 20}, 40);
  st.ground = (x, z) => (Math.abs(x - 12) < 2 && z > 38 && z < 65) ? 0.65 : Math.max(isl(x, z), WL);
  st.blocked = (x, z) => { if (Math.abs(x - 12) < 2 && z > 38 && z < 65) return false; return x * x + (z + 10) * (z + 10) > 64 * 64; };
}

function giza(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x7aaee0, 0xf3e6cc, 0x9a7a4a, [80, 70, -40], 1.6);
  const K = kit(T);
  K.add(new T.CircleGeometry(1500, 40), 0xd9b77e, [0, -0.02, 0], [-90, 0, 0]);
  const R = rng(9); for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = 900 + R() * 500; K.sph(60 + R() * 80, 0xd2ab6e, [Math.sin(a) * d, -30, -Math.cos(a) * d], [1.8, 0.4, 1], 8); }
  const pyr = (x, z, base, h, col, cap) => { K.add(new T.ConeGeometry(base / Math.SQRT2, h, 4, 1), col, [x, h / 2, z], [0, 45, 0]);
    if (cap) K.add(new T.ConeGeometry(base / Math.SQRT2 * 0.18, h * 0.18, 4, 1), 0xefe2c4, [x, h * 0.91 + 0.1, z], [0, 45, 0]); };
  pyr(220, -520, 230, 138.5, 0xcfae78); pyr(-70, -720, 215, 136.4, 0xc9a670, true); pyr(-300, -950, 103, 65, 0xc29b66);
  for (let i = 0; i < 3; i++) pyr(360, -440 - i * 50, 44, 28, 0xc6a26c); for (let i = 0; i < 3; i++) pyr(-220 - i * 50, -1030, 40, 22, 0xbd9763);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) K.box(9, 3.5, 16, 0xc29d68, [110 + i * 13, 1.75, -360 + j * 22]);
  // Great Sphinx, facing east (towards you)
  const SX = -10, SZ = -190, s = 0xd2ac72, s2 = 0xc39c63;
  K.box(14, 13, 52, s, [SX, 6.5, SZ - 6]); K.sph(8, s, [SX, 9, SZ - 30], [1, 1.1, 1.3], 10);
  K.box(14, 4, 20, s2, [SX, 2, SZ + 26]); K.box(4.5, 3, 22, s, [SX - 4.8, 1.5, SZ + 30]); K.box(4.5, 3, 22, s, [SX + 4.8, 1.5, SZ + 30]);
  K.box(8, 10, 8, s, [SX, 17, SZ + 16]); K.box(11, 8, 4, 0xc9a46a, [SX, 17, SZ + 12.6]); K.box(4, 5, 5, s2, [SX, 13, SZ + 19]);
  K.box(6.8, 1.6, 2, s2, [SX, 15.5, SZ + 20.4]); K.box(2.4, 1.4, 1.6, s2, [SX, 17.4, SZ + 20.6]);
  K.box(60, 1.2, 80, 0xb89462, [SX, 0.6, SZ]);
  for (const [x, z] of [[40, -40], [48, -30], [-46, -26], [-56, -44], [70, 0]]) { K.cyl(0.3, 0.45, 9, 0x7a5a38, [x, 4.5, z], 6); for (let k = 0; k < 6; k++) K.box(0.6, 0.12, 4, 0x4f7a32, [x + Math.cos(k) * 1.6, 9.2, z + Math.sin(k) * 1.6], [20, k * 60, 0]); }
  K.box(26, 0.6, 12, 0xbfa070, [20, 0.3, -20]);
  g.add(K.build({jitter: 0.06}));
  panel(T, g, ['The Pyramids of Giza', 'The Great Pyramid of Khufu (right) was finished about 2560 BC. Originally 146.6 m tall, it was the tallest structure people had built for some 3,800 years.', 'It is the only one of the Seven Wonders of the Ancient World still standing. Khafre\'s pyramid keeps a patch of its smooth limestone casing at the top.'], {p: [16, 1.9, -15], ry: 0, w: 2.6});
  panel(T, g, ['The Great Sphinx', 'Carved from the limestone bedrock, about 73 m long and 20 m high, with a lion\'s body and a royal head-dress. It faces due east, towards the sunrise.'], {p: [24, 1.9, -15], ry: 0, w: 2.2});
  saucerPort(g, rootEl, ctx, st, 'giza', {x: 52, y: 0, z: 16}, -40);
  st.blocked = (x, z) => (Math.abs(x - SX) < 30 && Math.abs(z - SZ) < 40) || (Math.abs(x - 220) < 118 && Math.abs(z + 520) < 118) || (Math.abs(x + 70) < 110 && Math.abs(z + 720) < 110) || Math.hypot(x, z + 300) > 900;
}

function peakMesh(baseR, h, seg, seed, rockCol, snowCol, snowLine, lean) {
  const geo = new T.ConeGeometry(baseR, h, seg, 10), p = geo.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (y + h / 2) / h;
    const n = fbm(x / baseR * 3 + seed, y / h * 3, z / baseR * 3, 3) - 0.5, k = (1 - t) * baseR * 0.22; x += n * k + lean[0] * t * t * baseR; z += n * k * 0.8 + lean[1] * t * t * baseR; y += n * h * 0.03;
    p.setXYZ(i, x, y, z); const col = new T.Color(t > snowLine + n * 0.25 ? snowCol : rockCol); c.push(col.r, col.g, col.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, fog: false, flatShading: true})); }
function matterhorn(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x2f6fd0, 0xd6e6f6, 0x7a8088, [70, 80, 20], 1.6);
  const MX = -2400, MZ = -6800;
  const mh = peakMesh(1700, 3200, 5, 3, 0x5c5650, 0xf4f6fa, 0.62, [0.08, 0.05]); mh.position.set(MX, -200, MZ); mh.scale.set(1.1, 1.3, 1.1); mh.rotation.y = 0.4; g.add(mh);
  const R = rng(17); for (let i = 0; i < 22; i++) { const a = -1.9 + i * 0.27 + (R() - 0.5) * 0.1, d = 4500 + R() * 4000; if (Math.abs(a + 0.34) < 0.12) continue;
    const pk = peakMesh(1200 + R() * 1600, 1600 + R() * 1800, 6, 20 + i, 0x5e5a56, 0xf2f5f8, 0.45 + R() * 0.2, [(R() - 0.5) * 0.1, (R() - 0.5) * 0.1]); pk.position.set(Math.sin(a) * d, -1200 + R() * 300, -Math.cos(a) * d); g.add(pk); }
  const gl = new T.Mesh(new T.PlaneGeometry(900, 6000), new T.MeshLambertMaterial({color: 0xdfe9f2, fog: false})); gl.rotation.x = -Math.PI / 2; gl.rotation.z = 0.5; gl.position.set(-900, -520, -2400); g.add(gl);
  const K = kit(T);
  K.add(new T.CylinderGeometry(70, 220, 600, 24, 1), 0x6d6a64, [0, -300.4, 0]);
  K.add(new T.CircleGeometry(70, 32), 0x8a857c, [0, -0.02, 0], [-90, 0, 0]);
  K.box(32, 0.5, 22, 0xb4aca0, [0, 0.25, 0]); for (let i = 0; i < 17; i++) K.box(0.08, 0.6, 0.08, 0x3a3a3a, [-16 + i * 2, 0.8, -11]); K.box(32, 0.08, 0.1, 0x3a3a3a, [0, 1.1, -11]);
  K.box(40, 14, 18, 0x9b9184, [-6, 7, 30]); K.box(42, 1.2, 20, 0x5a4a40, [-6, 14.6, 30]);
  for (const x of [-22, 10]) { K.cyl(4, 4, 8, 0x9b9184, [x, 19, 30], 12); K.sph(4.2, 0xd8dde2, [x, 23, 30], null, 14); }
  for (let i = 0; i < 3; i++) { K.box(3, 3.2, 14, 0xc22a22, [44, 1.8, 18 - i * 15]); K.box(3.1, 0.8, 14.1, 0xeeeeee, [44, 2.9, 18 - i * 15]); }
  K.box(0.3, 0.2, 140, 0x4a4440, [43, 0.1, -20]); K.box(0.3, 0.2, 140, 0x4a4440, [45, 0.1, -20]);
  for (let i = 0; i < 30; i++) { const a = R() * 6.28, d = 34 + R() * 34; K.ico(1 + R() * 2.5, 0x6f6a62, [Math.sin(a) * d, 0, Math.cos(a) * d], [1, 0.6, 1]); }
  g.add(K.build({jitter: 0.08}));
  const yw = yawTo(0, 4, MX, MZ);
  panel(T, g, ['The Matterhorn (4,478 m)', 'The pyramid peak on the Swiss-Italian border above the car-free village of Zermatt. Its four faces point roughly north, south, east and west.', 'First climbed on 14 July 1865 by Edward Whymper\'s party. Below you, the Gorner Glacier curves round the Monte Rosa massif.'], {p: [-3, 1.8, 6], ry: yw, w: 2.5});
  panel(T, g, ['Gornergrat overlook (3,089 m)', 'Since 1898 a cog railway has climbed from Zermatt to this ridge, one of the highest open-air railways in Europe.', 'The hotel up here carries two small observatory domes, and 29 peaks over 4,000 m are in view on a clear day.'], {p: [3, 1.8, 6], ry: yw, w: 2.5});
  saucerPort(g, rootEl, ctx, st, 'matterhorn', {x: 22, y: 0, z: -2}, -90);
  st.blocked = (x, z) => Math.hypot(x, z) > 62 || (Math.abs(x + 6) < 21 && Math.abs(z - 30) < 10) || (x > 42 && x < 46 && z > 10 && z < 26);
}

function machupicchu(g, rootEl, ctx, st) {
  skyAndLight(T, g, 0x6a9fd8, 0xe4ecf0, 0x4f6a3e, [40, 80, -30], 1.4);
  const K = kit(T), terr = z => z > 5 ? 12 : z > -40 ? 2 * Math.ceil((z + 40) / 7.5) : 0;
  K.add(new T.CircleGeometry(1500, 40), 0x3f6a36, [0, -420, 0], [-90, 0, 0]);
  K.add(new T.CylinderGeometry(110, 260, 420, 20, 1), 0x4c7440, [0, -210.2, -60]);
  for (let i = 0; i < 6; i++) { const z = -40 + i * 7.5, y = 2 * (i + 1); K.box(150, y, 7.5, 0x6f9a50, [0, y / 2, z + 3.75]); K.box(150, y, 0.6, 0x8a8478, [0, y / 2, z]); }
  K.box(150, 12, 30, 0x6f9a50, [0, 6, 20]); K.box(150, 0.05, 140, 0x7fa85a, [0, 0.01, -110]); K.box(60, 0.06, 30, 0x8fbf66, [0, 0.03, -95]);
  const R = rng(4), stone = 0x9a958a; const room = (x, z, w, d, h, a, thatch) => { const f = K.frame(x, terr(z), z, a);
    K.box(w, h, 0.7, stone, [0, h / 2, -d / 2], null, f); K.box(w, h, 0.7, stone, [0, h / 2, d / 2], null, f); K.box(0.7, h, d, stone, [-w / 2, h / 2, 0], null, f); K.box(0.7, h * 0.6, d, stone, [w / 2, h * 0.3, 0], null, f);
    if (thatch) K.add(new T.CylinderGeometry(0.01, Math.max(w, d) * 0.75, h * 1.1, 4, 1), 0xa2814c, [0, h + h * 0.55, 0], [0, 45, 0], [w / Math.max(w, d), 1, d / Math.max(w, d)], f); };
  for (let i = 0; i < 14; i++) room(-55 + (i % 7) * 15 + R() * 3, -70 - Math.floor(i / 7) * 52 - R() * 8, 8 + R() * 4, 5 + R() * 3, 3 + R() * 1.2, (R() - 0.5) * 20, i % 5 === 0);
  K.cyl(6, 6.4, 4, stone, [24, 2, -100], 18); K.box(3, 1.4, 1.2, 0xb0aa9c, [-30, 2.7, -150]); K.box(10, 2, 10, 0x6f9a50, [-30, 1, -150]);
  room(-22, 18, 6, 5, 3, 10, true);
  const hp = peakMesh(220, 380, 7, 41, 0x4d7a3f, 0x6b6a60, 0.82, [0.05, 0.08]); hp.position.set(10, -30, -460); g.add(hp);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + 0.2, d = 1000 + R() * 400; const pk = peakMesh(320 + R() * 300, 700 + R() * 500, 7, 60 + i, 0x4a7040, 0x6e6d64, 0.85, [0, 0]); pk.position.set(Math.sin(a) * d, -380, -Math.cos(a) * d); g.add(pk); }
  for (const [x, z, ry] of [[-30, -15, 30], [12, -28, -60], [40, -90, 90]]) { const f = K.frame(x, terr(z), z, ry); K.sph(0.55, 0xf2ece0, [0, 1.1, 0], [1.6, 0.9, 0.8], 8, null, f); K.cyl(0.14, 0.18, 1.1, 0xf2ece0, [0.75, 1.75, 0], 6, [0, 0, -12], f);
    K.sph(0.24, 0xf2ece0, [0.9, 2.3, 0], [1.4, 1, 1], 6, null, f); for (const [lx, lz] of [[-0.6, -0.25], [-0.6, 0.25], [0.6, -0.25], [0.6, 0.25]]) K.cyl(0.07, 0.06, 0.8, 0xe8dfd0, [lx, 0.4, lz], 5, null, f); }
  g.add(K.build({jitter: 0.08}));
  panel(T, g, ['Machu Picchu, Peru', 'A 15th-century Inca citadel at about 2,430 m in the Andes, believed to have been built around 1450 for the emperor Pachacuti.', 'Its finest walls are fitted without mortar. Brought to world attention by Hiram Bingham in 1911; a UNESCO World Heritage Site since 1983.'], {p: [-3, 13.7, 10], ry: 0, w: 2.5});
  panel(T, g, ['Terraces & Huayna Picchu', 'Farm terraces held the steep slopes, drained the heavy rain and grew crops such as maize and potatoes. The sharp peak behind the ruins is Huayna Picchu.', 'Llamas still graze the terraces today.'], {p: [3, 13.7, 10], ry: 0, w: 2.5});
  saucerPort(g, rootEl, ctx, st, 'machupicchu', {x: 30, y: 12, z: 20}, -45);
  st.ground = (x, z) => terr(z);
  st.blocked = (x, z) => Math.abs(x) > 72 || z > 34 || z < -175;
}

/* ---------- orbital stations: a round observation deck with tall windows, a glass floor, solar arrays outside, a docking bay with the saucer ---------- */
function station(g, rootEl, ctx, st, cfg) {
  stars(g, 1800, 9000);
  const sunP = cfg.sun || [8000, 3000, 2000]; sunDisc(g, sunP, 160);
  g.add(new T.AmbientLight(0x6a7088, 0.6)); const sun = new T.DirectionalLight(0xffffff, 1.8); sun.position.set(...sunP); g.add(sun);
  const K = kit(T), RD = 10, H = 4.6;
  K.add(new T.RingGeometry(3, RD + 0.4, 40, 1), 0x5a6068, [0, 0, 0], [-90, 0, 0]);
  K.add(new T.RingGeometry(6.4, 6.6, 40, 1), 0x8fd8ff, [0, 0.01, 0], [-90, 0, 0]);
  K.add(new T.CircleGeometry(RD + 0.4, 40), 0x3a4048, [0, H + 1.2, 0], [90, 0, 0]);
  K.add(new T.TorusGeometry(3, 0.12, 6, 40), 0x9aa4ae, [0, 0.05, 0], [90, 0, 0]);
  const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * RD, z = Math.sin(a) * RD, ry = -a / D2R + 90, seg = 2 * Math.PI * RD / n + 0.1;
    const corridor = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.25;
    if (!corridor) { K.box(seg, 0.9, 0.5, 0xc9ced4, [x, 0.45, z], [0, ry, 0]); K.box(seg, 1.2, 0.5, 0xc9ced4, [x, H + 0.6, z], [0, ry, 0]); }
    K.box(0.22, H + 1.2, 0.5, 0xe2e6ea, [Math.cos(a + Math.PI / n) * RD, (H + 1.2) / 2, Math.sin(a + Math.PI / n) * RD], [0, ry - 180 / n, 0]); }
  K.box(10, 0.3, 4.2, 0x5a6068, [-RD - 4, -0.15, 0]); K.box(10, 0.3, 0.3, 0xe2e6ea, [-RD - 4, 3.6, -2.1]); K.box(10, 0.3, 0.3, 0xe2e6ea, [-RD - 4, 3.6, 2.1]);
  for (let i = 0; i < 4; i++) { K.box(0.25, 3.6, 0.25, 0xe2e6ea, [-RD - 1 - i * 3, 1.8, -2.1]); K.box(0.25, 3.6, 0.25, 0xe2e6ea, [-RD - 1 - i * 3, 1.8, 2.1]); K.box(0.25, 0.25, 4.2, 0xe2e6ea, [-RD - 1 - i * 3, 3.6, 0]); }
  K.add(new T.CircleGeometry(8, 40), 0x4a5058, [-RD - 16, -0.05, 0], [-90, 0, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; K.box(0.3, 7, 0.3, 0xe2e6ea, [-RD - 16 + Math.cos(a) * 8, 3.5, Math.sin(a) * 8]); }
  K.add(new T.TorusGeometry(8, 0.2, 6, 40), 0xe2e6ea, [-RD - 16, 7, 0], [90, 0, 0]);
  K.box(120, 1.2, 1.2, 0xbfc5cc, [0, H + 3, -18]); K.box(1.4, H + 3, 1.4, 0xbfc5cc, [0, (H + 3) / 2 + 2, -14]); K.box(1.2, 1.2, 8, 0xbfc5cc, [0, H + 3, -14]);
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) K.box(1, 1, 30, 0xbfc5cc, [sx * (26 + k * 26), H + 3, -18]);
  K.cyl(2.2, 2.2, 14, 0xe8eaee, [20, H + 3, -6], 16, [0, 0, 90]); K.cyl(2.2, 2.2, 12, 0xe8eaee, [-22, H + 3, -8], 16, [0, 0, 90]);
  K.cyl(1.4, 1.4, 6, 0xd8dade, [18, 1.2, 14], 12, [90, 0, 0]);
  K.box(3.6, 0.5, 1.2, 0x6c747c, [3.5, 0.45, 4.8], [0, -35, 0]); K.box(3.6, 0.5, 1.2, 0x6c747c, [-3.5, 0.45, 4.8], [0, 35, 0]);
  g.add(K.build({jitter: 0.03}));
  const solarTex = canvasTex(256, 256, (x, W, Hh) => { x.fillStyle = '#132a6e'; x.fillRect(0, 0, W, Hh); x.strokeStyle = '#6f8fd6'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, Hh); x.stroke(); x.beginPath(); x.moveTo(0, i * Hh / 8); x.lineTo(W, i * Hh / 8); x.stroke(); } });
  const sm = new T.MeshLambertMaterial({map: solarTex, side: T.DoubleSide});
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) for (const sz of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(9, 13), sm); m.rotation.x = -Math.PI / 2; m.position.set(sx * (26 + k * 26), H + 3.05, -18 + sz * 8.5); g.add(m); }
  const glass = new T.Mesh(new T.CircleGeometry(3, 32), new T.MeshBasicMaterial({color: 0x9fdcff, transparent: true, opacity: 0.12, depthWrite: false})); glass.rotation.x = -Math.PI / 2; glass.position.y = 0.01; g.add(glass);
  const lamp = new T.PointLight(0xdfefff, 0.8, 30); lamp.position.set(0, H, 0); g.add(lamp);
  const at = cfg.boardAt || [0.55, 1.15, 1.75, 2.35];
  cfg.boards.forEach((b, i) => { const a = at[i], x = Math.sin(a) * 8.4, z = Math.cos(a) * 8.4; panel(T, g, b, {p: [x, 1.75, z], ry: a / D2R + 180, w: 2.3, post: false, bg: '#0e1a2c', edge: '#7fd0ff', title: '#ffe9a8'}); });
  saucerPort(g, rootEl, ctx, st, cfg.id, {x: -RD - 16, y: 0, z: 0}, 90);
  (cfg.links || []).forEach((l, i) => { const a = -0.7; button(rootEl, l[0], [Math.sin(a) * 8.2, 1.5 - i * 0.38, Math.cos(a) * 8.2], a / D2R + 180, '#ffb27f', l[1], 2.6); });
  st.ground = () => 0;
  st.blocked = (x, z) => { const r = Math.hypot(x, z); if (r < RD - 0.6) return false; if (x < -RD + 1 && x > -RD - 9 && Math.abs(z) < 1.8) return false; return Math.hypot(x + RD + 16, z) > 7.4; };
}
const leaveTo = fn => () => { const S = FLEET(); if (S) S.leaveThen(fn); };
function earthStation(g, rootEl, ctx, st) {
  const E = planet(g, 5000, TEX.earth(), [0, -5600, -400], {tilt: 0.3});
  const C = new T.Mesh(new T.SphereGeometry(5040, 64, 32), new T.MeshLambertMaterial({map: TEX.clouds(), transparent: true, depthWrite: false, fog: false})); E.add(C);
  const atm = new T.Mesh(new T.SphereGeometry(5120, 48, 24), new T.MeshBasicMaterial({color: 0x6fb6ff, transparent: true, opacity: 0.16, side: T.BackSide, depthWrite: false, fog: false})); atm.position.copy(E.position); g.add(atm);
  st.ticks.push(dt => { E.rotation.y += dt * 0.012; C.rotation.y += dt * 0.004; });
  station(g, rootEl, ctx, st, {id: 'earth-station', sun: [9000, 1500, -3000], boards: [
    ['Earth Orbital Station', 'You are about 400 km up, the height of the International Space Station, moving at roughly 28,000 km/h.', 'At that speed one lap of the planet takes about 90 minutes, so crews see some 16 sunrises a day.'],
    ['The International Space Station', 'Built from 1998 by the US, Russia, Europe, Japan and Canada, and lived in continuously since November 2000.', 'Its solar arrays span about 109 m, about the length of a football field.'],
    ['Looking down', 'From here the atmosphere is a thin blue line: most of the air on Earth lies within 16 km of the ground.', 'Look for white cloud bands, deserts and the bright polar ice.'],
    ['Zero gravity?', 'Gravity up here is still about 90% of what it is on the ground. Astronauts float because the station and everyone in it are falling around Earth together.']]});
}
function lunarStation(g, rootEl, ctx, st) {
  const M = planet(g, 3000, TEX.moon(), [0, -3500, -300]); st.ticks.push(dt => { M.rotation.y += dt * 0.008; });
  const E = planet(g, 260, TEX.earth(), [-4200, 2200, -7000]); st.ticks.push(dt => { E.rotation.y += dt * 0.05; });
  station(g, rootEl, ctx, st, {id: 'lunar-station', sun: [8000, 2000, 3000], boards: [
    ['Lunar Orbital Station', 'A station circling the Moon, like NASA\'s planned Gateway: a staging post for astronauts on their way down to the surface.', 'Earth hangs in the black sky, about 384,400 km away.'],
    ['The Moon', 'About 3,474 km across, roughly a quarter the width of Earth. The same face always points towards us.', 'The dark patches (maria) are old lava plains; the bright highlands are covered in craters.'],
    ['Footprints', 'Twelve astronauts walked on the Moon between July 1969 (Apollo 11) and December 1972 (Apollo 17).', 'NASA\'s Artemis program is working to send people back, this time near the south pole.'],
    ['Water ice', 'Craters near the lunar poles never see sunlight. Water ice frozen there could one day give future bases drinking water, air and rocket fuel.']],
    links: [['Go down to the Moon Base', leaveTo(() => { if (window.W3D && W3D.spots && W3D.spots['moon-base']) W3D.spots['moon-base'](); })]]});
}
function marsStation(g, rootEl, ctx, st) {
  const M = planet(g, 3400, TEX.mars(), [0, -3950, -300], {tilt: 0.44}); st.ticks.push(dt => { M.rotation.y += dt * 0.01; });
  const ph = new T.Mesh(new T.IcosahedronGeometry(60, 1), new T.MeshLambertMaterial({color: 0x6e625a, flatShading: true})); ph.scale.set(1.3, 0.9, 1); ph.position.set(2600, 300, -4200); g.add(ph);
  const de = new T.Mesh(new T.IcosahedronGeometry(30, 1), new T.MeshLambertMaterial({color: 0x7d7068, flatShading: true})); de.position.set(-3600, 900, -6800); g.add(de);
  station(g, rootEl, ctx, st, {id: 'mars-station', sun: [7000, 2500, 4000], boards: [
    ['Mars Orbital Station', 'Mars is about 6,779 km across, half the width of Earth. A day there (a "sol") lasts 24 hours 37 minutes.', 'Its two small moons, Phobos and Deimos, may be captured asteroids. Phobos is the lumpy one off to the right.'],
    ['Giant landmarks', 'Olympus Mons, the tallest volcano in the solar system, rises about 22 km. The canyon system Valles Marineris runs some 4,000 km.'],
    ['Why red?', 'Iron minerals in the dust have rusted. Dust storms can sometimes wrap the whole planet for weeks.'],
    ['Going there', 'Rockets leave for Mars when the planets line up, about every 26 months, and the trip takes six to nine months. SpaceX is building Starship to carry people and cargo there.']],
    links: [['Land on Mars: Mars Colony', leaveTo(() => { const b = document.getElementById('marsgo'); if (b) b.click(); else if (window.FP_ROOMS) FP_ROOMS.enter('mars', {via: 'rocket'}); })]]});
}
function jupiterStation(g, rootEl, ctx, st) {
  const J = planet(g, 4200, TEX.jupiter(), [0, -1400, -8600], {tilt: 0.05}); st.ticks.push(dt => { J.rotation.y += dt * 0.02; });
  const eu = TEX.europa();
  [[110, 0xe6c35c, [-5200, 500, -6400]], [95, null, [4600, 900, -6000]], [160, 0x9a8f84, [-3200, 1700, -3600]], [150, 0x6e655c, [5600, 2400, -2600]]].forEach(([r, c, p]) => {
    const m = new T.Mesh(new T.SphereGeometry(r, 24, 12), new T.MeshLambertMaterial(c ? {color: c, fog: false} : {map: eu, fog: false})); m.position.set(...p); g.add(m); });
  station(g, rootEl, ctx, st, {id: 'jupiter-station', sun: [-9000, 1500, 1000], boards: [
    ['Jupiter Orbital Station', 'Jupiter is the largest planet: about 143,000 km across, 11 times wider than Earth. It spins once in under 10 hours, which stretches its clouds into bands.'],
    ['The Great Red Spot', 'A storm wider than Earth that has been watched for well over 150 years. Its winds blow at hundreds of km/h.'],
    ['The Galilean moons', 'Galileo spotted Io, Europa, Ganymede and Callisto in 1610. Io has hundreds of volcanoes; Ganymede is the largest moon in the solar system.', 'Jupiter has more than 90 known moons in all.'],
    ['Visitors', 'NASA\'s Juno has orbited Jupiter since 2016. Europe\'s JUICE (launched 2023) and NASA\'s Europa Clipper (launched 2024) are on their way.']],
    links: [['Fly down to Europa\'s ice', () => launch(ctx, st, 'europa-ice')]]});
}

/* ---------- outer moons ---------- */
function europa(g, rootEl, ctx, st) {
  stars(g, 1600, 9000); g.add(new T.AmbientLight(0x8090a8, 0.55)); const sun = new T.DirectionalLight(0xfff4e8, 1.5); sun.position.set(-3000, 1200, 1000); g.add(sun); sunDisc(g, [-7000, 2800, 2300], 60);
  const J = planet(g, 1100, TEX.jupiter(), [1400, 1300, -3600]); st.ticks.push(dt => { J.rotation.y += dt * 0.02; });
  const ice = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#e6eef2'; x.fillRect(0, 0, W, H); const r = rng(77);
    for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(150,90,60,' + (0.3 + r() * 0.4) + ')'; x.lineWidth = 2 + r() * 5; x.beginPath(); let px = r() * W, py = r() * H; x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 260; py += (r() - 0.5) * 260; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(200,215,225,0.5)'; x.fillRect(r() * W, r() * H, 3, 3); } }, 40);
  const gr = new T.Mesh(new T.CircleGeometry(2400, 48), new T.MeshLambertMaterial({map: ice})); gr.rotation.x = -Math.PI / 2; g.add(gr);
  const K = kit(T), R = rng(31);
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = 40 + R() * 600, s = 1 + R() * 7; K.box(s * 2, s * 0.8, s * 1.4, R() > 0.5 ? 0xdbe6ee : 0xcfd6dc, [Math.sin(a) * d, s * 0.3, Math.cos(a) * d], [(R() - 0.5) * 20, R() * 90, (R() - 0.5) * 20]); }
  for (let i = 0; i < 6; i++) K.box(400, 6 + i, 10, 0xd8e2ea, [-300 + i * 120, 2, -500 - i * 90], [4, 20 + i * 15, 0]);
  K.add(new T.SphereGeometry(7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2f4f6, [-22, 0, -14]); K.box(4, 3, 6, 0xd8dce0, [-15, 1.5, -12]);
  K.add(new T.CircleGeometry(12, 32), 0x8a96a0, [0, 0.03, -6], [-90, 0, 0]);
  K.cyl(1.2, 1.4, 1.2, 0x48525c, [0, 0.6, -6], 16);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; K.box(0.25, 9, 0.25, 0xd0a040, [18 + Math.cos(a) * 2.2, 4.3, -2 + Math.sin(a) * 2.2], [Math.sin(a) * 12, 0, -Math.cos(a) * 12]); }
  K.cyl(0.5, 0.5, 3, 0xe8e8e8, [18, 3, -2], 10); K.cone(0.5, 1, 0xe8e8e8, [18, 1, -2], 10, [180, 0, 0]);
  g.add(K.build({jitter: 0.04}));
  const core = new T.Group(); core.position.set(0, 2.4, -6); g.add(core);
  const L = (r, c) => { const m = new T.Mesh(new T.SphereGeometry(r, 32, 16, 0, Math.PI * 1.5), new T.MeshLambertMaterial({color: c, side: T.DoubleSide})); core.add(m); return m; };
  L(1.0, 0xf2f6f8); L(0.9, 0x2f7fd0); L(0.62, 0x8a7a68); L(0.3, 0xb0a090);
  st.ticks.push(dt => { core.rotation.y += dt * 0.3; });
  const B = [['Europa: an ocean under the ice', 'Under an ice shell perhaps 15-25 km thick lies a global salt-water ocean that may hold about twice as much water as all of Earth\'s oceans.', 'The spinning model shows the layers: ice crust, ocean, rocky mantle and metal core.'],
    ['Ingredients for life', 'Life as we know it needs liquid water, the right chemistry and a source of energy. Europa may have all three, which makes it one of the best places to look for life beyond Earth.'],
    ['The red-brown cracks', 'The lines across the ice (lineae) are cracks where the shell has split and refrozen. Their colour may come from salts from the ocean below, changed by Jupiter\'s radiation.'],
    ['Europa Clipper', 'NASA\'s Europa Clipper launched in October 2024 and is due at Jupiter in 2030. It will fly past Europa dozens of times to study the ice and the ocean beneath.', 'The gold tripod is a concept for a future probe that could melt down through the ice.']];
  B.forEach((b, i) => { const a = -1.0 + i * 0.66; panel(T, g, b, {p: [Math.sin(a) * 7, 1.7, -6 + Math.cos(a) * 7], ry: a / D2R + 180, w: 2.3, bg: '#0e1a2c', edge: '#9fdcff', title: '#ffe9a8'}); });
  saucerPort(g, rootEl, ctx, st, 'europa-ice', {x: 20, y: 0, z: 22}, -50);
  st.blocked = (x, z) => Math.hypot(x, z + 6) < 1.6 || Math.hypot(x + 22, z + 14) < 7.2 || Math.hypot(x, z) > 400;
}
function titan(g, rootEl, ctx, st) {
  g.add(new T.HemisphereLight(0xe0a050, 0x3a2410, 1.1)); const sun = new T.DirectionalLight(0xffd090, 0.6); sun.position.set(-200, 400, 100); g.add(sun);
  const S = new T.Group(); S.position.set(-900, 700, -2600); g.add(S);
  const sp = new T.Mesh(new T.SphereGeometry(330, 48, 24), new T.MeshLambertMaterial({map: TEX.saturn(), fog: false, emissive: 0x2a1a0a}));
  S.add(sp); S.add(rings(420, 760, SATURN_RINGS)); S.rotation.z = 0.35; S.rotation.x = 0.25;
  const K = kit(T), R = rng(51);
  K.add(new T.CircleGeometry(2000, 48), 0x7a5228, [0, -0.02, 0], [-90, 0, 0]);
  for (let i = 0; i < 160; i++) { const a = R() * 6.28, d = 4 + R() * 120, s = 0.08 + R() * 0.25; K.sph(s, R() > 0.5 ? 0xc89a62 : 0xa88050, [Math.sin(a) * d, s * 0.4, Math.cos(a) * d], [1.3, 0.6, 1], 6); }
  for (let i = 0; i < 18; i++) { const a = R() * 6.28, d = 260 + R() * 700; K.sph(60 + R() * 120, 0x6a4520, [Math.sin(a) * d, -20, Math.cos(a) * d], [1.6, 0.35, 1], 8); }
  const DX = 16, DZ = -4; K.box(3.4, 1.2, 2.2, 0xe6e6e6, [DX, 1.6, DZ]); K.box(3.4, 0.2, 2.4, 0xc8a040, [DX, 2.25, DZ]);
  for (const [ox, oz] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]]) { K.box(Math.hypot(ox, oz) * 0.7, 0.12, 0.2, 0x8a8a8a, [DX + ox / 2, 2.2, DZ + oz / 2], [0, -Math.atan2(oz, ox) / D2R, 0]);
    K.cyl(1.2, 1.2, 0.05, 0x333333, [DX + ox, 2.55, DZ + oz], 16); K.cyl(1.2, 1.2, 0.05, 0x333333, [DX + ox, 2.15, DZ + oz], 16); }
  K.box(0.15, 1.0, 0.15, 0x888888, [DX - 1.2, 0.5, DZ - 0.8]); K.box(0.15, 1.0, 0.15, 0x888888, [DX + 1.2, 0.5, DZ + 0.8]); K.box(3, 0.1, 0.15, 0x888888, [DX, 0.05, DZ - 0.8]); K.box(3, 0.1, 0.15, 0x888888, [DX, 0.05, DZ + 0.8]);
  K.cyl(1.1, 1.3, 1.0, 0x5a5a5a, [-8, 0.5, -6], 12); K.cyl(1.35, 0.6, 0.5, 0xd8d8d8, [-8, 1.3, -6], 20); K.cone(0.5, 0.4, 0xd8d8d8, [-8, 1.75, -6], 20);
  g.add(K.build({jitter: 0.06}));
  const lake = new T.Mesh(new T.CircleGeometry(1, 64), new T.MeshPhongMaterial({color: 0x1e140c, shininess: 120, specular: 0xd09050})); lake.rotation.x = -Math.PI / 2; lake.scale.set(260, 180, 1); lake.position.set(60, 0.03, -260); g.add(lake);
  const B = [['Titan, Saturn\'s largest moon', 'Bigger than the planet Mercury, Titan is the only moon with a thick atmosphere: mostly nitrogen, with surface pressure about 1.5 times Earth\'s.', 'It is about -179 C here.'],
    ['Lakes of methane', 'Titan has rain, rivers, lakes and seas, but of liquid methane and ethane, not water. Its biggest seas, Kraken Mare and Ligeia Mare, are near the north pole.', 'The pebbles at your feet are rounded water ice, as hard as rock at this temperature.'],
    ['Huygens & Dragonfly', 'Europe\'s Huygens probe (the model on the left) landed here on 14 January 2005, the most distant landing ever made.', 'NASA\'s Dragonfly, an eight-rotor drone (right), is planned to launch in 2028 and fly between sites on Titan in the 2030s.'],
    ['Seeing Saturn', 'From Titan\'s surface the orange haze would really hide Saturn completely. We have thinned it here so you can see the ringed planet in the sky.']];
  B.forEach((b, i) => { const a = -0.9 + i * 0.6; panel(T, g, b, {p: [Math.sin(a) * 8 + 2, 1.7, -Math.cos(a) * 8 - 2], ry: -a / D2R, w: 2.3, bg: '#2a1a0c', edge: '#ffb45a', title: '#ffe2a0'}); });
  saucerPort(g, rootEl, ctx, st, 'titan-lakes', {x: -18, y: 0, z: 20}, 40);
  st.blocked = (x, z) => Math.hypot(x - DX, z - DZ) < 3.4 || Math.hypot(x + 8, z + 6) < 1.6 || ((x - 60) / 258) ** 2 + ((z + 260) / 178) ** 2 < 1 || Math.hypot(x, z) > 500;
}

/* ---------- the rooms ---------- */
const SCENES = {
  rome: {fn: rome, env: {background: 0xdfe9f2, fog: [0xdfe9f2, 400, 1500], far: 4000}, spawn: {x: 0, y: 0, z: 42, yaw: 0}, title: 'Rome'},
  paris: {fn: paris, env: {background: 0xe2e8ee, fog: [0xe2e8ee, 600, 1800], far: 4000}, spawn: {x: 0, y: 0, z: 165, yaw: 0}, title: 'Paris'},
  kyoto: {fn: kyoto, env: {background: 0xf1ece0, fog: [0xf1ece0, 400, 1300], far: 3000}, spawn: {x: 0, y: 0, z: 34, yaw: 0}, title: 'Kyoto'},
  gothenburg: {fn: gothenburg, env: {background: 0xe6edf2, fog: [0xe6edf2, 500, 1800], far: 4000}, spawn: {x: 0, y: 3, z: 34, yaw: 0}, title: 'Gothenburg'},
  giza: {fn: giza, env: {background: 0xf3e6cc, fog: [0xf3e6cc, 700, 1900], far: 4000}, spawn: {x: 20, y: 0, z: -6, yaw: yawTo(20, -6, 60, -600)}, title: 'Giza'},
  matterhorn: {fn: matterhorn, env: {background: 0xd6e6f6, fog: null, far: 30000}, spawn: {x: 0, y: 0, z: 4, yaw: yawTo(0, 4, -2400, -6800)}, title: 'the Matterhorn'},
  machupicchu: {fn: machupicchu, env: {background: 0xe4ecf0, fog: [0xe4ecf0, 900, 2600], far: 4000}, spawn: {x: 0, y: 12, z: 16, yaw: 0}, title: 'Machu Picchu'},
  'earth-station': {fn: earthStation, env: {background: 0x000000, fog: null, far: 20000}, spawn: {x: 0, y: 0, z: 4, yaw: 0}, title: 'the Earth Orbital Station'},
  'lunar-station': {fn: lunarStation, env: {background: 0x000000, fog: null, far: 20000}, spawn: {x: 0, y: 0, z: 4, yaw: 0}, title: 'the Lunar Orbital Station'},
  'mars-station': {fn: marsStation, env: {background: 0x000000, fog: null, far: 20000}, spawn: {x: 0, y: 0, z: 4, yaw: 0}, title: 'the Mars Orbital Station'},
  'jupiter-station': {fn: jupiterStation, env: {background: 0x000000, fog: null, far: 20000}, spawn: {x: 0, y: 0, z: 4, yaw: 0}, title: 'the Jupiter Orbital Station'},
  'europa-ice': {fn: europa, env: {background: 0x000000, fog: null, far: 12000}, spawn: {x: 0, y: 0, z: 6, yaw: 0}, title: 'Europa'},
  'titan-lakes': {fn: titan, env: {background: 0xb5762d, fog: [0xb5762d, 40, 1100], far: 6000}, spawn: {x: 0, y: 0, z: 6, yaw: 0}, title: 'Titan'}
};
function makeRoom(id) { const S = SCENES[id]; let st = null;
  return { env: S.env, spawn: S.spawn,
    ground: (x, z, y) => st && st.ground ? st.ground(x, z, y) : 0,
    blocked: (x, z, y) => !!(st && st.blocked && !st.fly && st.blocked(x, z, y)),
    mount(sceneEl, rootEl, ctx) { st = {ticks: [], id}; const g = new T.Group(); g.name = 'sw-' + id; rootEl.object3D.add(g);
      const t0 = performance.now(); S.fn(g, rootEl, ctx, st); st.ticks.push(dt => flyTick(st, dt)); const me = st; animate(rootEl, dt => { if (st === me) for (const f of me.ticks) f(dt); });
      let tris = 0, meshes = 0; g.traverse(o => { if (o.isMesh && o.geometry) { meshes++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } });
      st.stats = {id, ms: Math.round(performance.now() - t0), tris: Math.round(tris), meshes};
      window.FP_SAUCERWORLD = {id, stats: st.stats, launch: d => launch(ctx, me, d)};
      try { console.log('saucerworlds: built ' + id + ' ' + JSON.stringify(st.stats)); } catch (e) {}
      setTimeout(() => ctx.toast('Flying Saucer landed: welcome to ' + S.title), 900); },
    unmount() { st = null; delete window.FP_SAUCERWORLD; } }; }
Object.keys(SCENES).forEach(id => window.FP_ROOMS.register('sw-' + id, makeRoom(id)));
window.FP_SAUCERWORLDS_SCENES = Object.keys(SCENES);
