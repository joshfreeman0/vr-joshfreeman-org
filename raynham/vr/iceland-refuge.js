// Iceland Refuge (Dec 1 2026: "Make me a refuge in Iceland similar to my home in Meta Quest ... a whole house and system there that I can go to
// in Raynham. I'll get there on my rocket or my flying saucer"). One FP_ROOMS guest room ('iceland'), built on demand and disposed on leave.
// Also mounted by /raynham/vr/iceland-shell.js for the fast direct links ?spot=iceland / iceland-inside / iceland-pad (same contract, tiny page, no home world).
// A Nordic glass-and-timber cliffside house on a black basalt shelf above a glacial fjord: great room with a sunken stone hearth, observatory &
// control study, kitchen & dining nook, quiet bedroom wing with a skylight, wrap-around deck with a geothermal hot spring, the refuge's systems
// (geothermal loop, solar-battery dome, comms mast), and a basalt landing apron holding a stainless Starship and a flying saucer for the trip home.
// Imagined place: no real address. Merged meshes (a few dozen draw calls), canvas textures, 4 point lights, no shadows, no extra network but one
// small earth texture for the study globe. Sky: Arctic Twilight (default) / Aurora Night / Bright Day.
let T = null, CTX = null, SC = null, ROOT = null, cur = null;
const D2R = Math.PI / 180;
const WATER_Y = -24, EDGE_Z = -15, FLOOR = 0.35, PAD = {x: 40, z: -2, r: 17, y: 0.2};
const ROCKET = {x: 34, z: -9.5}, SAUCER = {x: 46.5, z: 5, hover: 3.1};
const POOL = {x: -16.2, z: -9.6, rx: 3.3, rz: 2.6};
const PIT = {x0: -4.4, x1: 0.4, z0: -2.6, z1: 2.2, d: 0.45};
const KNOLL = {x: -34, z: 30, h: 6.5, r: 15};
const QS = new URLSearchParams(location.search);
const yawTo = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz)) / D2R;

/* ---------------- noise ---------------- */
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); f *= 2.03; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); }
function ridged(x, z, o) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(vnoise(x * f + i * 31.7, z * f + i * 5.3) * 2 - 1); r *= r; s += a * r; n += a; f *= 2.1; a *= 0.5; } return s / n; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------------- landscape ---------------- */
// far ring: a glacial bay north of the house ringed by snow-capped basalt mountains, a channel out to the NW horizon, a volcano across the water
function farH(x, z) {
  const ex = x / 1000, ez = (z + 560) / 575, e = Math.sqrt(ex * ex + ez * ez);
  const ax = -380, az = -1000, bx = -2900, bz = -3600, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  const ch = Math.hypot(x - ax - dx * t, z - az - dz * t) / (300 + t * 500);
  const m = Math.min(e, z < -700 ? ch : 9);
  const rise = sstep(0.98, 1.3, m), big = 0.55 + 0.45 * sstep(1.3, 2.3, m);
  let h = WATER_Y - 8 + rise * (40 + ridged(x / 760, z / 760, 5) * 560 * big + fbm(x / 210, z / 210, 3) * 60);
  const vd = Math.hypot(x - 700, z + 1850); if (vd < 1500) { const k = 1 - vd / 1500; h = Math.max(h, WATER_Y + 1180 * Math.pow(k, 1.55) + fbm(x / 90, z / 90, 2) * 25 * k); if (vd < 110) h -= (110 - vd) * 0.9; }
  return h;
}
const NG = {x0: -230, x1: 230, z0: -16, z1: 230, nx: 116, nz: 62};   // near grid (4 m)
function nearLocal(x, z) {
  if (z < EDGE_Z) return WATER_Y - 4;
  let h = 0; const zz = z - 22; if (zz > 0) h += Math.pow(Math.min(zz / 50, 3.2), 1.6) * 14 + fbm(x / 40, z / 40, 3) * 9 * Math.min(1, zz / 35);
  const ax = Math.abs(x); if (ax > 140) { const k = (ax - 140) / 45; h += k * k * 12; }
  const kd = Math.hypot(x - KNOLL.x, z - KNOLL.z); if (kd < KNOLL.r) h += KNOLL.h * sstep(KNOLL.r, KNOLL.r * 0.35, kd);
  const flat = Math.max(sstep(10, 0, Math.max(x - 20, -24 - x, z - 12, 0)), sstep(26, 18, Math.hypot(x - PAD.x, z - PAD.z)), sstep(9, 5, Math.hypot(x - 8, z - 27)));
  h += (fbm(x / 22, z / 22, 3) - 0.45) * 1.6 * (1 - flat) * sstep(EDGE_Z, EDGE_Z + 5, z);
  return h * (1 - flat * (zz > 0 ? 0.6 : 1));
}
function nearH(x, z) {   // blends into the far ring at the near grid's edge
  const b = Math.max(sstep(NG.x1 - 45, NG.x1, Math.abs(x)), sstep(NG.z1 - 45, NG.z1, z)); const n = nearLocal(x, z); return b > 0 ? n + (Math.max(n, farH(x, z)) - n) * b : n;
}
let NEAR = null;   // sampled heights (exactly what the mesh shows)
function nearGround(x, z) {
  if (!NEAR) return nearH(x, z); const fx = (x - NG.x0) / (NG.x1 - NG.x0) * NG.nx, fz = (z - NG.z0) / (NG.z1 - NG.z0) * NG.nz;
  if (fx < 0 || fz < 0 || fx >= NG.nx || fz >= NG.nz) return nearH(x, z);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, W = NG.nx + 1, a = NEAR[j * W + i], b = NEAR[j * W + i + 1], c = NEAR[(j + 1) * W + i], d = NEAR[(j + 1) * W + i + 1];
  return (u + v <= 1) ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

/* ---------------- house plan (walls also drive collisions) ---------------- */
const GR = {x0: -8, x1: 8, z0: -6, z1: 4, hN: 6.6, hS: 4.4};
const roofY = z => FLOOR + GR.hN - (z - GR.z0) * (GR.hN - GR.hS) / (GR.z1 - GR.z0);
const WING_H = 3.6;
// [x1, z1, x2, z2, kind, h1, h2]  kind: g = glass, w = timber
const WALLS = [];
function wall(x1, z1, x2, z2, kind, h1, h2) { WALLS.push([x1, z1, x2, z2, kind, h1, h2 == null ? h1 : h2]); }
(function plan() {
  const hz = z => roofY(z) - FLOOR;
  wall(-8, -6, -2.2, -6, 'g', GR.hN); wall(2.2, -6, 8, -6, 'g', GR.hN);                       // great room, fjord glass (sliding doors -2.2..2.2)
  wall(-8, 4, -1.2, 4, 'w', GR.hS); wall(1.2, 4, 8, 4, 'w', GR.hS);                           // south, entry door
  wall(8, -6, 8, -4, 'g', hz(-6), hz(-4)); wall(8, 3, 8, 4, 'w', hz(3), hz(4));               // east corner glass, stub to kitchen
  wall(-8, -6, -8, -4, 'w', hz(-6), hz(-4)); wall(-8, -2.5, -8, 1.5, 'w', hz(-2.5), hz(1.5)); wall(-8, 3, -8, 4, 'w', hz(3), hz(4));
  wall(8, -4, 11, -4, 'g', WING_H); wall(13, -4, 15, -4, 'g', WING_H);                         // kitchen: fjord glass with deck door
  wall(15, -4, 15, -1, 'w', WING_H); wall(15, 1, 15, 4, 'w', WING_H); wall(8, 4, 15, 4, 'w', WING_H);
  wall(-15, -6, -8, -6, 'g', WING_H); wall(-15, -6, -15, -4.5, 'g', WING_H); wall(-15, -2.5, -15, 0, 'g', WING_H);   // observatory
  wall(-15, 0, -8, 0, 'w', WING_H);
  wall(-15, 0, -15, 6, 'g', WING_H); wall(-15, 6, -8, 6, 'w', WING_H); wall(-8, 4, -8, 6, 'w', WING_H);              // bedroom wing
})();
const RAILS = [[-20.5, -13.5, 16.5, -13.5], [-20.5, -13.5, -20.5, 3], [16.5, -13.5, 16.5, -10.5], [16.5, -7, 16.5, -4]];
const DECK = [[-20.5, 16.5, -13.5, -6], [-20.5, -15, -6, 3], [8, 16.5, -6, -4]];
const SOLID = [];   // [x0, x1, z0, z1]
const inRect = (x, z, r, m) => x > r[0] - (m || 0) && x < r[1] + (m || 0) && z > r[2] - (m || 0) && z < r[3] + (m || 0);
function segDist(x, z, s) { const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L)) : 0; return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); }
function inHouse(x, z) { return (x >= -15 && x <= 15 && z >= -6 && z <= 4 && (x <= 8 || z >= -4)) || (x >= -15 && x <= -8 && z >= 0 && z <= 6); }
function groundAt(x, z) {
  if (inHouse(x, z)) return (x > PIT.x0 && x < PIT.x1 && z > PIT.z0 && z < PIT.z1) ? FLOOR - PIT.d : FLOOR;
  for (const d of DECK) if (inRect(x, z, d)) return FLOOR;
  if (Math.hypot(x - PAD.x, z - PAD.z) < PAD.r) return PAD.y;
  return nearGround(x, z);
}
function isBlocked(x, z) {
  if (window.JFVR && JFVR.fly) return false;
  if (x < -215 || x > 215 || z > 215 || z < EDGE_Z + 0.7) return true;
  for (const w of WALLS) if (segDist(x, z, w) < 0.32) return true;
  for (const r of RAILS) if (segDist(x, z, r) < 0.3) return true;
  for (const s of SOLID) if (inRect(x, z, s, 0.25)) return true;
  if (Math.hypot(x - ROCKET.x, z - ROCKET.z) < 3.4) return true;
  return false;
}

/* ---------------- textures ---------------- */
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t; }
const R0 = rng(7);
function woodTex(base, dark) { return ctex(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const y = R0() * h; x.strokeStyle = dark; x.globalAlpha = 0.08 + R0() * 0.18; x.lineWidth = 0.6 + R0() * 2.2; x.beginPath();
    for (let s = 0; s <= w; s += 16) { const yy = y + Math.sin(s / w * 6.28 + i) * 2.5; if (s) x.lineTo(s, yy); else x.moveTo(s, yy); } x.stroke(); }
  x.globalAlpha = 1; }); }
function planks(base, gap, vertical, n) { return ctex(256, 256, (x, w, h) => { const k = n || 8, bh = h / k;
  for (let i = 0; i < k; i++) { const v = 0.86 + R0() * 0.26; x.fillStyle = base; x.globalAlpha = 1; if (vertical) x.fillRect(i * bh, 0, bh, h); else x.fillRect(0, i * bh, w, bh);
    x.fillStyle = v > 1 ? '#ffffff' : '#000000'; x.globalAlpha = Math.abs(v - 1) * 0.9; if (vertical) x.fillRect(i * bh, 0, bh, h); else x.fillRect(0, i * bh, w, bh);
    x.globalAlpha = 0.12; x.strokeStyle = '#000'; for (let gg = 0; gg < 6; gg++) { x.beginPath(); const o = R0() * bh; if (vertical) { x.moveTo(i * bh + o, 0); x.lineTo(i * bh + o + 2, h); } else { x.moveTo(0, i * bh + o); x.lineTo(w, i * bh + o + 2); } x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = gap; if (vertical) x.fillRect(i * bh, 0, 2, h); else { x.fillRect(0, i * bh, w, 2); const j = R0() * w; x.fillRect(j, i * bh, 2, bh); } } x.globalAlpha = 1; }); }
function stoneTex() { return ctex(256, 256, (x, w, h) => { x.fillStyle = '#3d3c3a'; x.fillRect(0, 0, w, h); let y = 0;
  while (y < h) { const rh = 22 + R0() * 26; let xx = -R0() * 30; while (xx < w) { const rw = 30 + R0() * 50, gv = 95 + R0() * 60 | 0; x.fillStyle = 'rgb(' + gv + ',' + (gv - 3) + ',' + (gv - 8) + ')';
      x.beginPath(); if (x.roundRect) x.roundRect(xx + 2, y + 2, rw - 4, rh - 4, 6); else x.rect(xx + 2, y + 2, rw - 4, rh - 4); x.fill(); xx += rw; } y += rh; } }); }
function rugTex() { return ctex(256, 256, (x, w, h) => { x.fillStyle = '#e9e1d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#7d7a76';
  for (let i = 0; i < 6; i++) x.fillRect(0, 20 + i * 40, w, 4); x.fillStyle = '#4a5d6e'; for (let i = 0; i < 16; i++) { x.save(); x.translate(i * 16 + 8, 128); x.rotate(Math.PI / 4); x.fillRect(-5, -5, 10, 10); x.restore(); }
  for (let i = 0; i < 4000; i++) { x.fillStyle = R0() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)'; x.fillRect(R0() * w, R0() * h, 2, 2); } }); }
function solarTex() { return ctex(256, 256, (x, w, h) => { x.fillStyle = '#0d1a2e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7c93b8'; x.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
  x.strokeStyle = 'rgba(120,160,220,.25)'; x.lineWidth = 1; for (let i = 0; i <= 32; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, h); x.stroke(); } }); }
function glowTex(inner, outer) { const t = ctex(128, 128, (x, w, h) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }
function flameTex() { const t = ctex(64, 128, (x) => { const gr = x.createRadialGradient(32, 92, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,190,70,.95)'); gr.addColorStop(0.6, 'rgba(240,90,20,.5)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
  x.fillStyle = gr; x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(58, 50, 62, 96, 32, 126); x.bezierCurveTo(2, 96, 6, 50, 32, 2); x.fill(); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }
function textTex(lines, o) { o = o || {}; const W = o.px || 1024, H = o.pxh || 512; const t = ctex(W, H, (x) => {
  x.fillStyle = o.bg || 'rgba(14,24,36,0.92)'; x.fillRect(0, 0, W, H); x.strokeStyle = o.edge || '#ffd977'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8);
  let y = 26; const pad = 40, fs = o.fs || 34;
  lines.forEach((l, i) => { const big = i === 0; x.font = (big ? 'bold ' + Math.round(fs * 1.4) : fs) + 'px Georgia, serif'; x.fillStyle = big ? (o.title || '#ffd977') : (o.fg || '#eef3f7');
    const words = String(l).split(' '); let line = ''; const lh = (big ? fs * 1.4 : fs) * 1.25; if (i > 0) y += fs * 0.22;
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > W - pad * 2 && line) { y += lh; x.fillText(line, pad, y); line = w; } else line = tt; }
    y += lh; x.fillText(line, pad, y); }); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }

/* ---------------- merged geometry ---------------- */
function merger() {
  const parts = {}; const C = new T.Color();
  const M = {
    add(key, geo, p, r, s, color) {
      const m = new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler((r && r[0] || 0) * D2R, (r && r[1] || 0) * D2R, (r && r[2] || 0) * D2R, 'YXZ')), new T.Vector3(s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1));
      const gg = geo.index ? geo.toNonIndexed() : geo; if (gg !== geo) geo.dispose(); gg.applyMatrix4(m); (parts[key] = parts[key] || []).push([gg, color == null ? 0xffffff : color]); return M; },
    box(key, w, h, d, p, ry, color, rx) { return M.add(key, new T.BoxGeometry(w, h, d), p, [rx || 0, ry || 0, 0], null, color); },
    aabb(key, x0, y0, z0, x1, y1, z1, color) { return M.add(key, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], null, null, color); },
    cyl(key, rt, rb, h, p, seg, color, r) { return M.add(key, new T.CylinderGeometry(rt, rb, h, seg || 12, 1), p, r, null, color); },
    sph(key, rad, p, s, seg, color) { return M.add(key, new T.SphereGeometry(rad, seg || 10, Math.max(5, (seg || 10) >> 1)), p, null, s, color); },
    ico(key, rad, p, s, color, r) { return M.add(key, new T.IcosahedronGeometry(rad, 1), p, r, s, color); },
    build(mats, group, texScale) {
      for (const key of Object.keys(parts)) { const list = parts[key]; if (!list.length || !mats[key]) continue; let n = 0; for (const [gg] of list) n += gg.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; const ts = (texScale && texScale[key]) || 2;
        for (const [gg, c] of list) { const P = gg.attributes.position.array, N = gg.attributes.normal.array, cnt = gg.attributes.position.count; pos.set(P, o * 3); nor.set(N, o * 3); C.set(c);
          for (let i = 0; i < cnt; i++) { const k = (o + i) * 3; col[k] = C.r; col[k + 1] = C.g; col[k + 2] = C.b;
            const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]), px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], q = (o + i) * 2;
            if (ay >= ax && ay >= az) { uv[q] = px / ts; uv[q + 1] = pz / ts; } else if (ax >= az) { uv[q] = pz / ts; uv[q + 1] = py / ts; } else { uv[q] = px / ts; uv[q + 1] = py / ts; } }
          o += cnt; gg.dispose(); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
        geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.computeBoundingSphere();
        const mesh = new T.Mesh(geo, mats[key]); mesh.name = 'ice-' + key; if (key === 'glass') mesh.renderOrder = 2; group.add(mesh); list.length = 0; }
    }
  };
  return M;
}
// a wall slab between two points: trapezoid (h1 at the first end, h2 at the second), thickness th, from y0
function slabGeo(L, h1, h2, th) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, h2); s.lineTo(0, h1); s.closePath();
  const gg = new T.ExtrudeGeometry(s, {depth: th, bevelEnabled: false}); gg.translate(0, 0, -th / 2); return gg; }
function wallPiece(M, key, x1, z1, x2, z2, y0, h1, h2, th, color) { const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(-(z2 - z1), x2 - x1) / D2R;
  M.add(key, slabGeo(L, h1, h2, th), [x1, y0, z1], [0, a, 0], null, color); }

/* ---------------- shaders (log depth + tone mapping aware, so they sit right in Raynham's renderer and in the light shell) ---------------- */
const VS_HEAD = '#include <common>\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n';
const FS_HEAD = '#include <common>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n';
const FS_TAIL = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function skyMat(U) { return new T.ShaderMaterial({uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: VS_HEAD + 'varying vec3 vP;\nvoid main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: FS_HEAD + 'uniform vec3 uTop, uMid, uHor, uGlow, uSun; uniform float uStars, uTime, uGlowK;\nvarying vec3 vP;\nfloat h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n' +
    'void main(){\n#include <logdepthbuf_fragment>\n vec3 d = normalize(vP); float y = d.y;\n vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.28, y)); c = mix(c, uTop, smoothstep(0.22, 0.95, y));\n' +
    ' float sd = max(dot(d, normalize(uSun)), 0.0); c += uGlow * (pow(sd, 6.0) * 0.55 + pow(sd, 48.0) * 0.6) * uGlowK * (1.0 - smoothstep(0.0, 0.5, y));\n' +
    ' if (y < 0.0) c = mix(uHor, uHor * 0.55, smoothstep(0.0, -0.25, y));\n' +
    ' vec3 gq = floor(d * 260.0); float hs = h3(gq); float st = step(0.9972, hs) * smoothstep(0.03, 0.25, y) * (0.55 + 0.45 * sin(uTime * (1.5 + hs * 3.0) + hs * 80.0));\n' +
    ' vec3 f = fract(d * 260.0) - 0.5; st *= smoothstep(0.5, 0.1, length(f));\n c += vec3(0.85, 0.9, 1.0) * st * uStars * 2.2;\n gl_FragColor = vec4(c, 1.0);\n' + FS_TAIL + '}'}); }
function auroraMat(U, k) { return new T.ShaderMaterial({uniforms: {uTime: U.uTime, uI: k, uC1: {value: new T.Color(0x2bff8f)}, uC2: {value: new T.Color(0x1fd8d0)}, uC3: {value: new T.Color(0xa45cff)}, uF: {value: 40 + Math.random() * 30}},
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
  vertexShader: VS_HEAD + 'uniform float uTime; varying vec2 vUv;\nvoid main(){ vUv = uv; vec3 p = position; p.x += sin(uv.x * 23.0 + uTime * 0.35) * 9.0; p.z += cos(uv.x * 11.0 + uTime * 0.22) * 22.0 + sin(uv.x * 37.0 - uTime * 0.5) * 6.0 * uv.y;\n vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: FS_HEAD + 'uniform float uTime, uF; uniform vec3 uC1, uC2, uC3; uniform float uI; varying vec2 vUv;\nvoid main(){\n#include <logdepthbuf_fragment>\n float u = vUv.x, v = vUv.y;\n' +
    ' float r = 0.55 + 0.45 * sin(u * uF + uTime * 0.5 + 2.0 * sin(u * uF * 0.31 - uTime * 0.27));\n r *= 0.55 + 0.45 * sin(u * uF * 2.7 - uTime * 0.9 + sin(u * 9.0 + uTime * 0.2) * 3.0);\n r = 0.25 + 0.75 * r;\n' +
    ' float a = smoothstep(0.0, 0.07, v) * pow(1.0 - v, 1.35) * smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u) * r * uI;\n' +
    ' vec3 c = mix(uC1, uC2, smoothstep(0.05, 0.45, v)); c = mix(c, uC3, smoothstep(0.42, 0.95, v));\n gl_FragColor = vec4(c * a * 1.6, a);\n' + FS_TAIL + '}'}); }
function waterMat(U) { return new T.ShaderMaterial({uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), U), transparent: true, depthWrite: false, fog: true,
  vertexShader: VS_HEAD + 'varying vec3 vL; varying vec3 vW;\nvoid main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n#include <fog_vertex>\n}',
  fragmentShader: FS_HEAD + 'uniform vec3 uDeep, uSkyW, uAur; uniform float uTime, uAurK; varying vec3 vL; varying vec3 vW;\nvoid main(){\n#include <logdepthbuf_fragment>\n' +
    ' vec3 V = normalize(cameraPosition - vW); vec2 p = vL.xy;\n float rip = sin(p.x * 0.11 + uTime * 0.7) * 0.5 + sin(p.y * 0.09 - uTime * 0.55 + p.x * 0.03) * 0.5 + sin((p.x + p.y) * 0.31 + uTime * 1.3) * 0.25;\n' +
    ' float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);\n vec3 c = mix(uDeep, uSkyW, clamp(0.15 + 0.65 * fres + rip * 0.04, 0.0, 1.0));\n' +
    ' float streak = smoothstep(0.35, 1.0, sin(p.x * 0.004 + 1.3) * 0.5 + 0.5) * (1.0 - smoothstep(150.0, 700.0, abs(p.y + 1000.0)));\n c += uAur * uAurK * streak * (0.6 + 0.4 * rip) * 0.3;\n' +
    ' float a = mix(0.55, 0.9, fres);\n gl_FragColor = vec4(c, a);\n' + FS_TAIL + '#include <fog_fragment>\n}'}); }
function poolMat(U) { return new T.ShaderMaterial({uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), {uTime: U.uTime}), transparent: true, fog: true,
  vertexShader: VS_HEAD + 'varying vec2 vU;\nvoid main(){ vU = position.xy; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n#include <fog_vertex>\n}',
  fragmentShader: FS_HEAD + 'uniform float uTime; varying vec2 vU;\nvoid main(){\n#include <logdepthbuf_fragment>\n float r = length(vU);\n' +
    ' float s = sin(vU.x * 5.0 + uTime * 1.6) * sin(vU.y * 6.0 - uTime * 1.2) * 0.5 + 0.5; float cs = pow(sin(vU.x * 11.0 + sin(vU.y * 7.0 + uTime) * 1.5 + uTime * 0.8) * 0.5 + 0.5, 6.0);\n' +
    ' vec3 c = mix(vec3(0.05, 0.42, 0.48), vec3(0.32, 0.86, 0.86), 0.55 + 0.3 * s - r * 0.06) + vec3(0.6, 1.0, 0.95) * cs * 0.25;\n gl_FragColor = vec4(c, 0.93);\n' + FS_TAIL + '#include <fog_fragment>\n}'}); }

/* ---------------- sky presets ---------------- */
const SKIES = {
  twilight: {name: 'Arctic Twilight', top: 0x0b1838, mid: 0x2a4c8e, hor: 0xd99a86, glow: 0xffa070, glowK: 1, sun: [-0.55, 0.05, 0.83], stars: 0.55, aur: 0.95, fog: 0x6f7fa6, fogN: 500, fogF: 5600, bg: 0x6f7fa6,
    deep: 0x0a2232, skyW: 0x5d78a8, hemiS: 0x9fb2e6, hemiG: 0x3a3436, hemi: 1.05, dir: 0xffc6a4, dirI: 1.15, dirP: [-320, 170, 420], water: 1},
  night: {name: 'Aurora Night', top: 0x01030b, mid: 0x061433, hor: 0x1a3550, glow: 0x3060a0, glowK: 0.15, sun: [0.2, 0.3, -0.9], stars: 1.0, aur: 1.45, fog: 0x15263c, fogN: 420, fogF: 4800, bg: 0x15263c,
    deep: 0x04121c, skyW: 0x1c3550, hemiS: 0x4d64a0, hemiG: 0x1a1a22, hemi: 0.55, dir: 0xb0c4ff, dirI: 0.45, dirP: [200, 300, -300], water: 1.4},
  day: {name: 'Bright Icelandic Day', top: 0x2a68c0, mid: 0x6ea6dc, hor: 0xdbe7ef, glow: 0xfff2d6, glowK: 0.6, sun: [0.35, 0.55, 0.75], stars: 0, aur: 0.05, fog: 0xbfd2e2, fogN: 700, fogF: 6200, bg: 0xbfd2e2,
    deep: 0x174a63, skyW: 0x9fc0dc, hemiS: 0xdfeeff, hemiG: 0x5a5248, hemi: 1.35, dir: 0xfff4e4, dirI: 2.4, dirP: [260, 520, 380], water: 0.2}
};
const SKY_ORDER = ['twilight', 'night', 'day'];

/* ---------------- build ---------------- */
function build(g, uiEl, lite) {
  const U = {uTime: {value: 0}};
  const tex = {wood: woodTex('#b98352', '#5a3418'), dark: planks('#2b2724', '#121010', true, 10), floor: planks('#c69a6a', '#6b4a2c', false, 7), deck: planks('#7a6656', '#2a221c', false, 6),
    stone: stoneTex(), rug: rugTex(), solar: solarTex()};
  // environment map for metal & glass: a small gradient sky, pre-filtered once
  let envMap = null; try { const rr = SC.renderer, pm = new T.PMREMGenerator(rr), es = new T.Scene(); const eg = new T.SphereGeometry(10, 24, 12), ec = [], cA = new T.Color(0x34508c), cB = new T.Color(0xe7b49a), cG = new T.Color(0x24262b), pp = eg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / 10; const c = y > 0 ? cB.clone().lerp(cA, Math.pow(y, 0.6)) : cB.clone().lerp(cG, Math.min(1, -y * 4)); ec.push(c.r, c.g, c.b); }
    eg.setAttribute('color', new T.Float32BufferAttribute(ec, 3)); es.add(new T.Mesh(eg, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide}))); envMap = pm.fromScene(es, 0.02).texture; eg.dispose(); pm.dispose(); } catch (e) { envMap = null; }
  const std = o => new T.MeshStandardMaterial(Object.assign({vertexColors: true, roughness: 0.85, metalness: 0}, o));
  const mats = {
    wood: std({map: tex.wood, roughness: 0.62}), dark: std({map: tex.dark, roughness: 0.9}), floor: std({map: tex.floor, roughness: 0.55}), deck: std({map: tex.deck, roughness: 0.9}),
    stone: std({map: tex.stone, roughness: 0.95}), mat: std({}), soft: std({roughness: 1}), rug: std({map: tex.rug, roughness: 1}),
    metal: std({metalness: 0.85, roughness: 0.28, envMap, envMapIntensity: 1.2}), steel: std({metalness: 1, roughness: 0.22, envMap, envMapIntensity: 1.35}),
    solar: std({map: tex.solar, metalness: 0.6, roughness: 0.3, envMap}),
    glow: new T.MeshBasicMaterial({vertexColors: true}), glass: new T.MeshStandardMaterial({color: 0xbfe2ff, transparent: true, opacity: 0.17, roughness: 0.04, metalness: 0.9, envMap, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide})
  };
  const texScale = {wood: 2.2, dark: 2.6, floor: 1.8, deck: 1.6, stone: 2.4, rug: 1, solar: 2};
  const M = merger(); const r = rng(42);

  /* sky, aurora, lights */
  const SU = {uTop: {value: new T.Color()}, uMid: {value: new T.Color()}, uHor: {value: new T.Color()}, uGlow: {value: new T.Color()}, uSun: {value: new T.Vector3()}, uStars: {value: 0}, uTime: U.uTime, uGlowK: {value: 1}};
  const sky = new T.Mesh(new T.SphereGeometry(4300, 40, 20), skyMat(SU)); sky.renderOrder = -10; sky.frustumCulled = false; g.add(sky);
  const AK = {value: 1}, AKm = {value: 0.4};
  const curtains = [[-1700, 1500, -1150, 170, 470, 1.3, 140], [-800, 1700, -820, 230, 360, 2.1, 90], [-2200, 700, -1500, 260, 560, 0.9, 200], [-1300, 1300, -420, 360, 280, 1.7, 70]];
  const aur = new T.Group(), aurM = new T.Group(); g.add(aur);
  curtains.forEach((c, ci) => { const N = lite ? 90 : 150, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N, x = c[0] + (c[1] - c[0]) * u, z = c[2] + Math.sin(u * 6.283 * c[5] + ci) * c[6] + Math.cos(u * 3.1 * c[5] + ci * 2) * c[6] * 0.5;
      pos.push(x, c[3], z, x, c[3] + c[4], z + 40); uv.push(u, 0, u, 1); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, auroraMat(U, AK)); m.frustumCulled = false; m.renderOrder = -5; aur.add(m);
    if (!lite) { const mm = new T.Mesh(geo, auroraMat(U, AKm)); mm.frustumCulled = false; mm.renderOrder = -4; aurM.add(mm); } });
  const hemi = new T.HemisphereLight(0xffffff, 0x333333, 1); g.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 1); g.add(sun); g.add(sun.target);
  const legacy = !!(SC.renderer && SC.renderer._useLegacyLights);   // read the backing field: the public getter logs a deprecation warning
  const PL = (c, i, d, p) => { const l = new T.PointLight(c, legacy ? i : i * 14, d, 2); l.position.set(p[0], p[1], p[2]); g.add(l); return l; };
  PL(0xffb877, 1.6, 22, [1.5, FLOOR + 3.6, -0.5]); const lFire = PL(0xff8a3c, 1.7, 12, [-4.3, FLOOR + 0.6, -0.1]); PL(0xffc68a, 1.2, 14, [11.5, FLOOR + 2.7, -0.5]);
  const lPool = PL(0x5ff0e0, 0.9, 9, [POOL.x, FLOOR + 1.2, POOL.z]);

  /* far terrain + mirror */
  const FG = lite ? {nx: 120, nz: 84} : {nx: 180, nz: 126}, FX0 = -3300, FX1 = 3300, FZ0 = -3800, FZ1 = 900;
  const fgeo = new T.PlaneGeometry(FX1 - FX0, FZ1 - FZ0, FG.nx, FG.nz); fgeo.rotateX(-Math.PI / 2); fgeo.translate((FX0 + FX1) / 2, 0, (FZ0 + FZ1) / 2);
  const fp = fgeo.attributes.position, fcol = new Float32Array(fp.count * 3), CC = new T.Color(), snow = new T.Color(0xeef3f8), rock = new T.Color(0x2e2d2f), rock2 = new T.Color(0x45403c), moss = new T.Color(0x4a5634);
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); const inNear = x > NG.x0 + 20 && x < NG.x1 - 20 && z > NG.z0 - 6 && z < NG.z1 - 20; fp.setY(i, inNear ? -90 : farH(x, z)); }
  fgeo.computeVertexNormals(); const fn = fgeo.attributes.normal;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), ny = fn.getY(i), nz1 = fbm(x / 120, z / 120, 2);
    const line = 170 + nz1 * 160 + (Math.hypot(x - 700, z + 1850) < 1500 ? 160 : 0);
    if (y > line && ny > 0.42) CC.copy(snow).multiplyScalar(0.92 + nz1 * 0.1); else if (y > line - 60 && ny > 0.6) CC.copy(rock2).lerp(snow, 0.55); else if (y < WATER_Y + 40 && ny > 0.8) CC.copy(moss).lerp(rock, 0.4);
    else CC.copy(rock).lerp(rock2, nz1); fcol[i * 3] = CC.r; fcol[i * 3 + 1] = CC.g; fcol[i * 3 + 2] = CC.b; }
  fgeo.setAttribute('color', new T.BufferAttribute(fcol, 3));
  const far = new T.Mesh(fgeo, std({roughness: 0.95})); far.name = 'ice-far'; g.add(far);
  const mirror = new T.Group(); mirror.position.y = 2 * WATER_Y; mirror.scale.y = -1; g.add(mirror);
  if (!lite) { const mg = fgeo.clone(), mp = mg.attributes.position; for (let i = 0; i < mp.count; i++) if (mp.getY(i) < WATER_Y + 0.6) mp.setY(i, WATER_Y + 0.6);   // only what stands above the water is reflected (seabed / hidden near patch would flip up into the sky)
    mg.computeVertexNormals(); const fm = new T.Mesh(mg, std({roughness: 1, color: 0x8a93a6})); fm.renderOrder = -2; mirror.add(fm); }
  mirror.add(aurM);

  /* near terrain */
  const ngeo = new T.PlaneGeometry(NG.x1 - NG.x0, NG.z1 - NG.z0, NG.nx, NG.nz); ngeo.rotateX(-Math.PI / 2); ngeo.translate((NG.x0 + NG.x1) / 2, 0, (NG.z0 + NG.z1) / 2);
  const np = ngeo.attributes.position; const nearArr = new Float32Array((NG.nx + 1) * (NG.nz + 1));
  for (let i = 0; i < np.count; i++) { const x = np.getX(i), z = np.getZ(i); const h = nearH(x, z); np.setY(i, h); const ii = Math.round((x - NG.x0) / (NG.x1 - NG.x0) * NG.nx), jj = Math.round((z - NG.z0) / (NG.z1 - NG.z0) * NG.nz); nearArr[jj * (NG.nx + 1) + ii] = h; }
  NEAR = nearArr;
  ngeo.computeVertexNormals(); const nn = ngeo.attributes.normal, ncol = new Float32Array(np.count * 3);
  const basalt = new T.Color(0x232224), ash = new T.Color(0x3a3734), mossN = new T.Color(0x56603c), snowN = new T.Color(0xdfe6ee);
  for (let i = 0; i < np.count; i++) { const x = np.getX(i), y = np.getY(i), z = np.getZ(i), ny = nn.getY(i), a = fbm(x / 14, z / 14, 3), b = fbm(x / 6 + 40, z / 6, 2);
    CC.copy(basalt).lerp(ash, a); if (ny > 0.9 && a > 0.52) CC.lerp(mossN, Math.min(1, (a - 0.52) * 3.2)); if ((b > 0.68 && ny > 0.85) || y > 34 + a * 18) CC.lerp(snowN, y > 34 ? 0.8 : Math.min(0.3, (b - 0.68) * 2.2));   // light frost only (big snow blobs smeared across the low-res vertex colours)
    if (z < EDGE_Z + 0.5) CC.copy(basalt); ncol[i * 3] = CC.r; ncol[i * 3 + 1] = CC.g; ncol[i * 3 + 2] = CC.b; }
  ngeo.setAttribute('color', new T.BufferAttribute(ncol, 3)); const near = new T.Mesh(ngeo, std({roughness: 0.97})); near.name = 'ice-near'; g.add(near);

  /* water, shore, basalt columns, sea stacks */
  const WU = {uTime: U.uTime, uDeep: {value: new T.Color()}, uSkyW: {value: new T.Color()}, uAur: {value: new T.Color(0x2bffa0)}, uAurK: {value: 1}};
  const water = new T.Mesh(new T.PlaneGeometry(8000, 8000, 1, 1), waterMat(WU)); water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, -1500); water.renderOrder = 1; g.add(water);
  M.aabb('mat', NG.x0, WATER_Y - 2, EDGE_Z - 10, NG.x1, WATER_Y + 0.25, EDGE_Z - 1.2, 0x18181a);   // black-sand shore
  { const extra = lite ? 0 : 1; const hex = new T.CylinderGeometry(0.78, 0.78, 1, 6, 1); const cnt = Math.round((NG.x1 - NG.x0) / 1.45) * (2 + extra);
    const im = new T.InstancedMesh(hex, new T.MeshStandardMaterial({roughness: 0.8, color: 0xffffff}), cnt); const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), cc = new T.Color(), c2 = new T.Color(0x47423e); let k = 0;
    for (let row = 0; row < 2 + extra; row++) for (let x = NG.x0; x < NG.x1 && k < cnt; x += 1.45) { const top = -0.15 - r() * 1.8 - row * (1.5 + r() * 2.5) + Math.sin(x * 0.2) * 0.6, bot = WATER_Y + 0.2 - row * 0.2, hh = top - bot;
      p.set(x + (row % 2) * 0.7 + (r() - 0.5) * 0.3, bot + hh / 2, EDGE_Z - 0.55 - row * 1.25 + (r() - 0.5) * 0.25); q.setFromEuler(new T.Euler(0, r() * 1.05, 0)); s.set(1 + (r() - 0.5) * 0.25, hh, 1 + (r() - 0.5) * 0.25);
      m4.compose(p, q, s); im.setMatrixAt(k, m4); cc.setHex(0x2a2a2d).lerp(c2, r() * 0.8); im.setColorAt(k, cc); k++; }
    im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.name = 'ice-columns'; g.add(im); }
  for (const [x, z, h, w] of [[-140, -170, 52, 9], [-118, -196, 38, 6], [-96, -160, 24, 5], [210, -260, 44, 8]]) { M.cyl('stone', w * 0.35, w * 0.6, h, [x, WATER_Y + h / 2 - 1, z], 7, 0x55524e);
    M.add('stone', new T.ConeGeometry(w * 0.36, h * 0.25, 7), [x, WATER_Y + h + h * 0.12 - 1.2, z], null, null, 0x5a5650); }

  /* ---- house: plinth, floors, walls, glass, roofs ---- */
  M.aabb('stone', -15.3, -0.6, -6.3, 15.3, FLOOR - 0.04, 4.3, 0x4a4745); M.aabb('stone', -15.3, -0.6, 0, -7.7, FLOOR - 0.04, 6.3, 0x4a4745);
  const fl = (x0, x1, z0, z1) => M.aabb('floor', x0, FLOOR - 0.06, z0, x1, FLOOR, z1, 0xffffff);
  fl(-15, PIT.x0, -6, 4); fl(PIT.x1, 8, -6, 4); fl(PIT.x0, PIT.x1, -6, PIT.z0); fl(PIT.x0, PIT.x1, PIT.z1, 4); fl(8, 15, -4, 4); fl(-15, -8, 0, 6);
  M.aabb('stone', PIT.x0, FLOOR - PIT.d - 0.06, PIT.z0, PIT.x1, FLOOR - PIT.d, PIT.z1, 0x8a8580);   // pit floor
  M.aabb('stone', PIT.x0 - 0.05, FLOOR - PIT.d, PIT.z0 - 0.05, PIT.x1 + 0.05, FLOOR - 0.01, PIT.z0 + 0.25, 0x9a948c); M.aabb('stone', PIT.x0 - 0.05, FLOOR - PIT.d, PIT.z1 - 0.25, PIT.x1 + 0.05, FLOOR - 0.01, PIT.z1 + 0.05, 0x9a948c);
  M.aabb('stone', PIT.x1 - 0.25, FLOOR - PIT.d, PIT.z0, PIT.x1 + 0.05, FLOOR - 0.01, PIT.z1, 0x9a948c);
  M.add('rug', new T.PlaneGeometry(3.6, 3.4), [-2.2, FLOOR - PIT.d + 0.012, -0.3], [-90, 0, 0], null, 0xffffff);
  for (const d of DECK) M.aabb('deck', d[0], 0.08, d[2], d[1], FLOOR - 0.01, d[3], 0xffffff);
  for (const w of WALLS) { const [x1, z1, x2, z2, k, h1, h2] = w;
    if (k === 'g') { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / 2.1)), a = Math.atan2(-(z2 - z1), x2 - x1) / D2R;
      wallPiece(M, 'glass', x1, z1, x2, z2, FLOOR, h1, h2, 0.03, 0xffffff);
      for (let i = 0; i <= n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, h = h1 + (h2 - h1) * t; M.box('dark', 0.12, h, 0.16, [x, FLOOR + h / 2, z], a, 0x9a9a9a); }
      wallPiece(M, 'dark', x1, z1, x2, z2, FLOOR, 0.1, 0.1, 0.18, 0x8a8a8a); wallPiece(M, 'dark', x1, z1, x2, z2, FLOOR + Math.min(h1, h2) - 0.12, 0.12, 0.12, 0.18, 0x8a8a8a);
    } else wallPiece(M, 'dark', x1, z1, x2, z2, FLOOR, h1, h2, 0.26, 0xffffff);
  }
  // warm cedar lining on the inside faces
  wallPiece(M, 'wood', -8, 3.85, -1.2, 3.85, FLOOR, GR.hS, GR.hS, 0.04, 0xffffff); wallPiece(M, 'wood', 1.2, 3.85, 8, 3.85, FLOOR, GR.hS, GR.hS, 0.04, 0xffffff);
  wallPiece(M, 'wood', 8, 3.85, 15, 3.85, FLOOR, WING_H, WING_H, 0.04, 0xffffff); wallPiece(M, 'wood', -15, 5.85, -8, 5.85, FLOOR, WING_H, WING_H, 0.04, 0xffffff);
  wallPiece(M, 'wood', -15, 0.14, -8, 0.14, FLOOR, WING_H, WING_H, 0.04, 0xffffff); wallPiece(M, 'wood', -15, -0.14, -8, -0.14, FLOOR, WING_H, WING_H, 0.04, 0xffffff);
  wallPiece(M, 'wood', -7.86, -2.5, -7.86, 1.5, FLOOR, roofY(-2.5) - FLOOR, roofY(1.5) - FLOOR, 0.04, 0xffffff);
  // great room shed roof (rises toward the fjord), cedar soffit, glulam beams, snow
  { const z0 = -8.6, z1 = 5.0, xa = -9.0, xb = 9.0, y0 = roofY(z0), y1 = roofY(z1), L = Math.hypot(z1 - z0, y1 - y0), ang = Math.atan2(y0 - y1, z1 - z0) / D2R, zc = (z0 + z1) / 2, yc = (y0 + y1) / 2;
    M.add('mat', new T.BoxGeometry(xb - xa, 0.34, L), [0, yc + 0.2, zc], [ang, 0, 0], null, 0x24272b); M.add('wood', new T.BoxGeometry(xb - xa - 0.1, 0.06, L - 0.1), [0, yc + 0.01, zc], [ang, 0, 0], null, 0xffffff);
    M.add('soft', new T.BoxGeometry(xb - xa - 0.25, 0.12, L - 0.4), [0, yc + 0.43, zc], [ang, 0, 0], null, 0xf2f6fa);
    for (let x = -7.5; x <= 7.6; x += 2.5) M.add('wood', new T.BoxGeometry(0.24, 0.5, L - 0.2), [x, yc - 0.24, zc], [ang, 0, 0], null, 0xd9a877);
    for (const x of [-7.9, 7.9]) M.box('wood', 0.3, GR.hN, 0.3, [x, FLOOR + GR.hN / 2, -5.95], 0, 0xd9a877);
    for (let x = -6.25; x <= 6.3; x += 2.5) for (const z of [-3.5, 1.5]) { const y = roofY(z) - 0.03; M.cyl('glow', 0.09, 0.09, 0.02, [x, y, z], 10, 0xffdfa8); } }
  const wingRoof = (x0, x1, z0, z1) => { const y = FLOOR + WING_H; M.aabb('mat', x0 - 0.5, y, z0 - 0.5, x1 + 0.5, y + 0.32, z1 + 0.5, 0x24272b); M.aabb('wood', x0, y - 0.05, z0, x1, y, z1, 0xffffff);
    M.aabb('soft', x0 - 0.35, y + 0.32, z0 - 0.35, x1 + 0.35, y + 0.44, z1 + 0.35, 0xf2f6fa); for (let x = x0 + 1.2; x < x1; x += 2.2) M.cyl('glow', 0.08, 0.08, 0.02, [x, y - 0.06, (z0 + z1) / 2], 10, 0xffdfa8); };
  wingRoof(8, 15, -4, 4); wingRoof(-15, -8, -6, 0);
  { const y = FLOOR + WING_H; M.aabb('mat', -15.5, y, -0.5, -7.5, y + 0.32, 1.2, 0x24272b); M.aabb('mat', -15.5, y, 4.8, -7.5, y + 0.32, 6.5, 0x24272b); M.aabb('mat', -15.5, y, 1.2, -14, y + 0.32, 4.8, 0x24272b); M.aabb('mat', -9, y, 1.2, -7.5, y + 0.32, 4.8, 0x24272b);
    M.aabb('glass', -14, y + 0.25, 1.2, -9, y + 0.3, 4.8, 0xffffff); for (let x = -13; x < -9; x += 1) M.aabb('dark', x - 0.05, y + 0.1, 1.2, x + 0.05, y + 0.3, 4.8, 0x999999);
    M.aabb('soft', -15.8, y + 0.32, -0.5, -7.5, y + 0.44, 1.2, 0xf2f6fa); M.aabb('soft', -15.8, y + 0.32, 4.8, -7.5, y + 0.44, 6.7, 0xf2f6fa); M.aabb('wood', -15, y - 0.05, 0, -8, y, 1.2, 0xffffff); M.aabb('wood', -15, y - 0.05, 4.8, -8, y, 6, 0xffffff); }
  // observatory dome on its roof
  { const y = FLOOR + WING_H + 0.32; const dm = new T.Mesh(new T.SphereGeometry(2.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.glass); dm.position.set(-11.5, y, -3); dm.renderOrder = 3; g.add(dm);
    M.cyl('metal', 2.2, 2.25, 0.25, [-11.5, y + 0.1, -3], 24, 0x6c7078); for (let i = 0; i < 6; i++) M.add('metal', new T.TorusGeometry(2.1, 0.03, 4, 24, Math.PI), [-11.5, y, -3], [0, i * 30, 0], null, 0x8a8f98); }
  // stone chimney + firebox facing the pit (+x)
  M.aabb('stone', -6.4, FLOOR - PIT.d, -1.8, -4.8, roofY(-0.2) + 1.4, 1.4, 0xbab4ac); M.aabb('mat', -6.5, roofY(-0.2) + 1.4, -1.9, -4.7, roofY(-0.2) + 1.55, 1.5, 0x2a2a2a);
  SOLID.push([-6.4, -4.8, -1.8, 1.4]);
  M.aabb('mat', -4.86, FLOOR - 0.25, -0.85, -4.78, FLOOR + 0.95, -0.78, 0x0c0a09); M.aabb('mat', -4.86, FLOOR - 0.25, 0.58, -4.78, FLOOR + 0.95, 0.65, 0x0c0a09); M.aabb('mat', -4.86, FLOOR + 0.9, -0.85, -4.78, FLOOR + 1.0, 0.65, 0x0c0a09);
  M.aabb('mat', -5.7, FLOOR - 0.25, -0.8, -4.84, FLOOR + 0.92, 0.6, 0x14100e);
  M.aabb('stone', -4.85, FLOOR - PIT.d, -1.4, -4.1, FLOOR - 0.2, 1.0, 0x6d6964);
  for (let i = 0; i < 3; i++) M.cyl('wood', 0.09, 0.1, 0.9, [-5.2 + i * 0.12, FLOOR - 0.12 + (i === 1 ? 0.12 : 0), -0.1], 8, 0x5a3a22, [90, 0, 0]);
  // great room: sectional sofa in the pit, coffee table, books, reading corner
  { const y = FLOOR - PIT.d; M.aabb('soft', -0.55, y, -2.1, 0.35, y + 0.42, 1.9, 0xd8cfc1); M.aabb('soft', 0.1, y, -2.1, 0.38, y + 0.85, 1.9, 0xcfc5b6);
    M.aabb('soft', -3.9, y, 1.25, -0.55, y + 0.42, 2.15, 0xd8cfc1); M.aabb('soft', -3.9, y, 1.9, -0.55, y + 0.85, 2.18, 0xcfc5b6);
    for (let i = 0; i < 4; i++) M.aabb('soft', -0.5, y + 0.42, -1.95 + i * 0.96, -0.08, y + 0.56, -1.07 + i * 0.96, 0xe6dfd3);
    for (let i = 0; i < 3; i++) M.aabb('soft', -3.85 + i * 1.1, y + 0.42, 1.3, -2.8 + i * 1.1, y + 0.56, 1.88, 0xe6dfd3);
    M.box('soft', 0.45, 0.4, 0.14, [-0.3, y + 0.75, -1.4], -70, 0x6f8fa8); M.box('soft', 0.45, 0.4, 0.14, [-3.2, y + 0.75, 1.75], 10, 0xc9784a); M.box('soft', 0.4, 0.38, 0.13, [-0.32, y + 0.74, 1.3], 60, 0x4a5d6e);
    M.aabb('wood', -2.9, y + 0.28, -1.0, -1.5, y + 0.36, 0.3, 0x7a5232); M.aabb('wood', -2.8, y, -0.9, -1.6, y + 0.28, 0.2, 0x5e3e24);
    M.box('mat', 0.22, 0.05, 0.3, [-2.4, y + 0.385, -0.6], 15, 0x3a5a7a); M.box('mat', 0.2, 0.04, 0.28, [-2.4, y + 0.425, -0.58], 5, 0xb84a3a); M.cyl('mat', 0.045, 0.04, 0.1, [-1.85, y + 0.41, -0.1], 10, 0xf0ece4);
    M.box('soft', 1.3, 0.04, 0.6, [-0.25, y + 0.58, 0.8], 0, 0x8a3d34); }
  { const x0 = 1.4, x1 = 7.6, z = 3.62; M.aabb('wood', x0, FLOOR, z - 0.22, x1, FLOOR + 2.7, z - 0.18, 0x8a5a36);
    for (let sh = 0; sh < 5; sh++) { const y = FLOOR + 0.1 + sh * 0.55; M.aabb('wood', x0, y, z - 0.42, x1, y + 0.04, z - 0.18, 0xa06c42); let x = x0 + 0.05;
      while (x < x1 - 0.1) { const w = 0.04 + r() * 0.05, h = 0.26 + r() * 0.18; if (r() > 0.12) M.aabb('mat', x, y + 0.04, z - 0.38, x + w, y + 0.04 + h, z - 0.2, [0x7b2d26, 0x2d4a6b, 0xd8c9a8, 0x3d5d3a, 0x8a6a2a, 0x222222, 0xb85d3a][r() * 7 | 0]); x += w + 0.008; } }
    SOLID.push([x0, x1, z - 0.45, z]);
    M.aabb('soft', 5.4, FLOOR, 1.6, 6.3, FLOOR + 0.42, 2.5, 0x8a3d34); M.aabb('soft', 5.4, FLOOR, 2.3, 6.3, FLOOR + 0.95, 2.55, 0x7a352d); M.cyl('metal', 0.015, 0.015, 1.5, [6.6, FLOOR + 0.75, 2.6], 6, 0x222222);
    M.sph('glow', 0.16, [6.6, FLOOR + 1.55, 2.6], [1, 0.7, 1], 10, 0xffd9a0);
    M.cyl('mat', 0.22, 0.18, 0.4, [6.9, FLOOR + 0.2, -5.0], 10, 0xd8d2c8); for (let i = 0; i < 9; i++) M.ico('soft', 0.32, [6.9 + (r() - 0.5) * 0.5, FLOOR + 0.8 + r() * 0.9, -5 + (r() - 0.5) * 0.5], [1, 0.8, 1], 0x3f6a3a); }
  // kitchen & dining nook
  { M.aabb('dark', 9, FLOOR, 3.1, 14.6, FLOOR + 0.88, 3.85, 0x555555); M.aabb('mat', 8.95, FLOOR + 0.88, 3.05, 14.65, FLOOR + 0.94, 3.86, 0x2c3034); SOLID.push([9, 14.6, 3.05, 4]);
    for (let i = 0; i < 2; i++) M.aabb('wood', 9.2, FLOOR + 1.6 + i * 0.5, 3.55, 14.4, FLOOR + 1.64 + i * 0.5, 3.85, 0xa06c42);
    for (let i = 0; i < 14; i++) M.cyl('mat', 0.05, 0.04, 0.12, [9.4 + i * 0.35, FLOOR + 1.71, 3.7], 8, [0xf1ece4, 0x34485a, 0xb0784a][i % 3]);
    M.aabb('wood', 12.1, FLOOR, -0.8, 13.1, FLOOR + 0.88, 1.6, 0x8a5a36); M.aabb('mat', 12.0, FLOOR + 0.88, -0.9, 13.2, FLOOR + 0.94, 1.7, 0x2c3034); SOLID.push([12.0, 13.2, -0.9, 1.7]);
    for (let i = 0; i < 3; i++) { M.cyl('wood', 0.2, 0.18, 0.06, [11.6, FLOOR + 0.72, -0.4 + i * 0.85], 12, 0xc08a58); M.cyl('metal', 0.02, 0.02, 0.7, [11.6, FLOOR + 0.35, -0.4 + i * 0.85], 6, 0x222222); }
    M.aabb('metal', 13.7, FLOOR + 0.94, 3.25, 14.2, FLOOR + 1.35, 3.7, 0xc8ccd0); M.aabb('mat', 13.75, FLOOR + 1.0, 3.22, 14.15, FLOOR + 1.1, 3.26, 0x111111); M.cyl('mat', 0.04, 0.035, 0.07, [13.95, FLOOR + 0.98, 3.15], 8, 0xffffff);
    M.aabb('wood', 9.1, FLOOR + 0.72, -3.4, 11.3, FLOOR + 0.78, -2.3, 0x9a6a40); for (const [x, z] of [[9.2, -3.3], [11.2, -3.3], [9.2, -2.4], [11.2, -2.4]]) M.aabb('wood', x - 0.04, FLOOR, z - 0.04, x + 0.04, FLOOR + 0.72, z + 0.04, 0x6a4628);
    SOLID.push([9.1, 11.3, -3.4, -2.3]);
    for (let i = 0; i < 3; i++) for (const z of [-3.75, -1.95]) { const x = 9.5 + i * 0.75; M.aabb('wood', x - 0.2, FLOOR + 0.42, z - 0.2, x + 0.2, FLOOR + 0.46, z + 0.2, 0xc08a58); M.aabb('wood', x - 0.2, FLOOR + 0.46, z + (z < -3 ? -0.2 : 0.16), x + 0.2, FLOOR + 0.85, z + (z < -3 ? -0.16 : 0.2), 0xc08a58); M.aabb('metal', x - 0.02, FLOOR, z - 0.02, x + 0.02, FLOOR + 0.42, z + 0.02, 0x222222); }
    for (let i = 0; i < 3; i++) { const x = 9.6 + i * 0.75; M.cyl('metal', 0.006, 0.006, 1.6, [x, FLOOR + WING_H - 0.8, -2.85], 4, 0x222222); M.sph('glow', 0.15, [x, FLOOR + 1.75, -2.85], [1, 0.85, 1], 12, 0xffd08a); M.cyl('metal', 0.17, 0.05, 0.12, [x, FLOOR + 1.86, -2.85], 12, 0x2a2a2a); }
    M.cyl('mat', 0.13, 0.11, 0.24, [10.2, FLOOR + 0.9, -2.85], 10, 0xe8e2d8); for (let i = 0; i < 5; i++) M.sph('soft', 0.06, [10.2 + (r() - 0.5) * 0.15, FLOOR + 1.05, -2.85 + (r() - 0.5) * 0.15], null, 6, 0xd84a3a); }
  // observatory & control study
  const study = {globe: [-11.6, FLOOR + 1.38, -5.25]};
  { M.aabb('wood', -14.5, FLOOR + 0.74, -5.75, -8.8, FLOOR + 0.8, -4.85, 0x7a5232); M.aabb('dark', -14.5, FLOOR, -5.75, -13.9, FLOOR + 0.74, -4.85, 0x666666); M.aabb('dark', -9.4, FLOOR, -5.75, -8.8, FLOOR + 0.74, -4.85, 0x666666); SOLID.push([-14.5, -8.8, -5.75, -4.85]);
    M.cyl('metal', 0.32, 0.38, 0.12, [study.globe[0], FLOOR + 0.86, study.globe[2]], 20, 0x30343a); M.cyl('glow', 0.36, 0.36, 0.015, [study.globe[0], FLOOR + 0.93, study.globe[2]], 24, 0x4ff0ff);
    M.aabb('soft', -12.1, FLOOR, -4.4, -11.1, FLOOR + 0.48, -3.6, 0x2f3d4a); M.aabb('soft', -12.1, FLOOR + 0.48, -3.75, -11.1, FLOOR + 1.1, -3.55, 0x2f3d4a);
    M.cyl('metal', 0.03, 0.03, 1.2, [-13.6, FLOOR + 0.55, -1.2], 6, 0x222222, [0, 0, 18]); M.cyl('metal', 0.03, 0.03, 1.2, [-13.95, FLOOR + 0.55, -1.0], 6, 0x222222, [0, 0, -18]); M.cyl('metal', 0.03, 0.03, 1.2, [-13.8, FLOOR + 0.55, -1.45], 6, 0x222222, [18, 0, 0]);
    M.cyl('steel', 0.13, 0.11, 1.5, [-13.8, FLOOR + 1.45, -1.75], 16, 0xe8eaee, [-55, 0, 0]); M.cyl('mat', 0.15, 0.15, 0.12, [-13.8, FLOOR + 1.88, -2.35], 16, 0x111111, [-55, 0, 0]);
    M.aabb('wood', -14.8, FLOOR, -0.45, -9.2, FLOOR + 2.2, -0.2, 0x8a5a36); for (let sh = 0; sh < 4; sh++) { let x = -14.7; const y = FLOOR + 0.12 + sh * 0.52; while (x < -9.4) { const w = 0.04 + r() * 0.05; if (r() > 0.2) M.aabb('mat', x, y, -0.42, x + w, y + 0.24 + r() * 0.16, -0.24, [0x2d4a6b, 0x7b2d26, 0xd8c9a8, 0x3d5d3a, 0x222222][r() * 5 | 0]); x += w + 0.01; } }
    SOLID.push([-14.8, -9.2, -0.5, 0]); }
  // bedroom wing: timber-framed sleeping alcove under the skylight
  { const bx0 = -11.3, bx1 = -8.4, bz0 = 1.7, bz1 = 3.9; M.aabb('wood', bx0, FLOOR, bz0, bx1, FLOOR + 0.35, bz1, 0x8a5a36); M.aabb('soft', bx0 + 0.05, FLOOR + 0.35, bz0 + 0.05, bx1 - 0.05, FLOOR + 0.6, bz1 - 0.05, 0xf3efe8);
    M.aabb('soft', bx0 + 0.04, FLOOR + 0.6, bz0 + 0.04, bx1 - 0.6, FLOOR + 0.66, bz1 - 0.04, 0x4a5d6e); M.aabb('soft', bx1 - 0.55, FLOOR + 0.6, bz0 + 0.2, bx1 - 0.15, FLOOR + 0.75, bz0 + 1.0, 0xffffff); M.aabb('soft', bx1 - 0.55, FLOOR + 0.6, bz0 + 1.2, bx1 - 0.15, FLOOR + 0.75, bz1 - 0.2, 0xffffff);
    M.aabb('wood', bx1 - 0.12, FLOOR, bz0 - 0.1, bx1 + 0.02, FLOOR + 1.3, bz1 + 0.1, 0x9a6a40); SOLID.push([bx0, bx1 + 0.05, bz0, bz1]);
    for (const [x, z] of [[bx0 - 0.15, bz0 - 0.15], [bx0 - 0.15, bz1 + 0.15], [bx1 + 0.05, bz0 - 0.15], [bx1 + 0.05, bz1 + 0.15]]) M.aabb('wood', x - 0.08, FLOOR, z - 0.08, x + 0.08, FLOOR + 2.6, z + 0.08, 0xc08a58);
    M.aabb('wood', bx0 - 0.25, FLOOR + 2.6, bz0 - 0.25, bx1 + 0.15, FLOOR + 2.75, bz0 - 0.05, 0xc08a58); M.aabb('wood', bx0 - 0.25, FLOOR + 2.6, bz1 + 0.05, bx1 + 0.15, FLOOR + 2.75, bz1 + 0.25, 0xc08a58);
    M.aabb('wood', bx0 - 0.25, FLOOR + 2.6, bz0 - 0.25, bx0 - 0.05, FLOOR + 2.75, bz1 + 0.25, 0xc08a58);
    for (const z of [bz0 - 0.55, bz1 + 0.55]) { M.aabb('wood', -8.95, FLOOR, z - 0.25, -8.45, FLOOR + 0.5, z + 0.25, 0x7a5232); M.sph('glow', 0.12, [-8.7, FLOOR + 0.72, z], [1, 1.2, 1], 10, 0xffd59a); }
    M.aabb('soft', -14.6, FLOOR, 4.6, -12.6, FLOOR + 0.42, 5.6, 0x6e7c6a); M.add('rug', new T.PlaneGeometry(3.2, 2.4), [-10.3, FLOOR + 0.012, 2.8], [-90, 0, 0], null, 0xffffff); }
  // deck: glass railing, loungers, lanterns
  for (const rr of RAILS) { wallPiece(M, 'glass', rr[0], rr[1], rr[2], rr[3], FLOOR, 1.05, 1.05, 0.03, 0xffffff); wallPiece(M, 'wood', rr[0], rr[1], rr[2], rr[3], FLOOR + 1.05, 0.08, 0.08, 0.12, 0xd9a877);
    const L = Math.hypot(rr[2] - rr[0], rr[3] - rr[1]), n = Math.max(1, Math.round(L / 2.4)); for (let i = 0; i <= n; i++) { const t = i / n; M.box('metal', 0.06, 1.05, 0.06, [rr[0] + (rr[2] - rr[0]) * t, FLOOR + 0.52, rr[1] + (rr[3] - rr[1]) * t], 0, 0x2a2a2a); } }
  for (const [x, z] of [[-9.5, -12.4], [-7.2, -12.4], [4.2, -12.4], [6.5, -12.4]]) { M.aabb('wood', x - 0.35, FLOOR, z - 0.1, x + 0.35, FLOOR + 0.3, z + 1.7, 0xb98352); M.add('wood', new T.BoxGeometry(0.7, 0.06, 0.9), [x, FLOOR + 0.55, z + 0.05], [-50, 0, 0], null, 0xb98352);
    M.aabb('soft', x - 0.3, FLOOR + 0.3, z + 0.5, x + 0.3, FLOOR + 0.36, z + 1.65, 0xe6dfd3); }
  for (const [x, z] of [[-20, -13], [-20, -6], [-20, 2.5], [-3, -13], [10, -13], [16, -13], [16, -6.6]]) { const lx = x + (x > 0 ? -0.3 : 0.3), lz = z + 0.3; M.cyl('dark', 0.08, 0.1, 0.9, [lx, FLOOR + 0.45, lz], 8, 0x777777); M.box('glow', 0.18, 0.26, 0.18, [lx, FLOOR + 1.03, lz], 0, 0xffc77a);
    M.box('mat', 0.24, 0.04, 0.24, [lx, FLOOR + 1.18, lz], 0, 0x222222); }
  // hot spring: natural stone rim, turquoise water, steam
  { const n = lite ? 22 : 34; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = POOL.x + Math.cos(a) * (POOL.rx + 0.25), z = POOL.z + Math.sin(a) * (POOL.rz + 0.25);
      M.ico('stone', 0.42 + r() * 0.2, [x, FLOOR + 0.18 + r() * 0.12, z], [1.2, 0.7 + r() * 0.3, 1], 0x6d6a66, [r() * 40, r() * 360, 0]); }
    const pg = new T.CircleGeometry(1, 40); pg.scale(POOL.rx + 0.1, POOL.rz + 0.1, 1); const pm = new T.Mesh(pg, poolMat(U)); pm.rotation.x = -Math.PI / 2; pm.position.set(POOL.x, FLOOR + 0.42, POOL.z); pm.renderOrder = 1; g.add(pm);
    const pb = new T.CircleGeometry(1, 40); pb.scale(POOL.rx + 0.4, POOL.rz + 0.4, 1); M.add('mat', pb, [POOL.x, FLOOR + 0.02, POOL.z], [-90, 0, 0], null, 0x1d4b52); }
  const steamTex = glowTex('rgba(255,255,255,0.55)', 'rgba(235,245,255,0.2)'); const steam = [];
  const mkSteam = (x, y, z, n, spread, s0) => { for (let i = 0; i < n; i++) { const sp = new T.Sprite(new T.SpriteMaterial({map: steamTex, transparent: true, depthWrite: false, opacity: 0, color: 0xe8f2ff})); sp.position.set(x, y, z); sp.renderOrder = 4; g.add(sp);
    steam.push({sp, x, y, z, ph: r(), spd: 0.12 + r() * 0.1, sx: (r() - 0.5) * spread, sz: (r() - 0.5) * spread, s0}); } };
  mkSteam(POOL.x, FLOOR + 0.45, POOL.z, lite ? 10 : 18, 4.4, 1.2);

  /* ---- fire ---- */
  const fTex = flameTex(), flames = [];
  for (let i = 0; i < 6; i++) { const sp = new T.Sprite(new T.SpriteMaterial({map: fTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, color: i < 2 ? 0xffe0a0 : 0xff9a40})); sp.position.set(-5.12 + (i % 2) * 0.08, FLOOR + 0.12, -0.45 + i * 0.14); sp.renderOrder = 5; g.add(sp); flames.push(sp); }
  const emb = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(255,160,60,0.9)', 'rgba(255,90,20,0.35)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false})); emb.position.set(-4.95, FLOOR + 0.3, -0.1); emb.scale.set(1.6, 1.1, 1); g.add(emb);

  /* ---- study globe: Earth with the Raynham <-> Iceland arc ---- */
  const globe = new T.Group(); globe.position.set(...study.globe); g.add(globe);
  const gm = new T.MeshStandardMaterial({color: 0x9fd8ff, emissive: 0x0f3a55, emissiveIntensity: 0.9, roughness: 0.6}); const gs = new T.Mesh(new T.SphereGeometry(0.4, 32, 16), gm); globe.add(gs);
  new T.TextureLoader().load('/raynham/vr/space/tex/earth.jpg', t => { if (!cur || gm !== cur.gm) { t.dispose(); return; } t.colorSpace = T.SRGBColorSpace; gm.map = t; gm.color.set(0xffffff); gm.emissive.set(0x0a2a40); gm.needsUpdate = true; }, undefined, () => {});
  const shell = new T.Mesh(new T.SphereGeometry(0.44, 24, 12), new T.MeshBasicMaterial({color: 0x56e8ff, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, wireframe: true})); globe.add(shell);
  const ll = (lat, lon, rad) => { const u = (lon + 180) / 360, ph = u * Math.PI * 2, th = (90 - lat) * D2R; return new T.Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)).multiplyScalar(rad); };
  const A = ll(41.9, -71.05, 1), B = ll(64.5, -21.5, 1), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, v = A.clone().lerp(B, t).normalize(); pts.push(v.multiplyScalar(0.405 * (1 + 0.28 * Math.sin(Math.PI * t)))); }
  const arcG = new T.Group(); globe.add(arcG);
  arcG.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.006, 6), new T.MeshBasicMaterial({color: 0xffd36a})));
  for (const P of [A, B]) { const d = new T.Mesh(new T.SphereGeometry(0.018, 10, 6), new T.MeshBasicMaterial({color: 0xffe9a0})); d.position.copy(P).multiplyScalar(0.41); arcG.add(d); }
  const mid = A.clone().add(B).normalize(), gyaw = -Math.atan2(mid.x, mid.z), gtilt = Math.asin(mid.y) * 0.6; globe.rotation.set(gtilt, gyaw, 0, 'YXZ');
  const holo = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(90,230,255,0.45)', 'rgba(40,150,255,0.12)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false})); holo.position.set(...study.globe); holo.scale.set(1.6, 1.6, 1); g.add(holo);
  const readouts = [['REFUGE SYSTEMS', 'Geothermal loop 86 \u00B0C \u00B7 flowing', 'Hot spring 39 \u00B0C', 'Solar-battery dome 92 %', 'Comms mast: link to Raynham OK'], ['ICELAND \u00B7 OUTSIDE', 'Air \u22124 \u00B0C \u00B7 north wind 6 m/s', 'Aurora forecast: Kp 5 (strong)', 'Fjord calm \u00B7 glacier steady'], ['FLIGHT ARC', 'Raynham, Raynham MA \u2192 Iceland Refuge', 'About 4,000 km over the North Atlantic', 'Starship ~1 h \u00B7 Flying saucer ~2 h']];
  [[-13.7, 0.35], [-12.75, 0.12], [-10.25, -0.3]].forEach(([x, ry], i) => { const m = new T.Mesh(new T.PlaneGeometry(0.78, 0.45), new T.MeshBasicMaterial({map: textTex(readouts[i], {px: 620, pxh: 360, fs: 30, bg: 'rgba(6,26,40,0.92)', edge: '#4ff0ff', title: '#7ff6ff'})}));
    m.position.set(x, FLOOR + 1.08, -5.45); m.rotation.set(-0.2, ry, 0, 'YXZ'); g.add(m); });

  /* ---- landing apron, Starship, flying saucer ---- */
  M.cyl('stone', PAD.r, PAD.r + 0.6, 0.55, [PAD.x, PAD.y - 0.27, PAD.z], 48, 0x3a3836);
  const ring = (cx, cz, rad, w, col) => M.add('glow', new T.RingGeometry(rad - w, rad, 48), [cx, PAD.y + 0.015, cz], [-90, 0, 0], null, col);
  ring(ROCKET.x, ROCKET.z, 6.2, 0.22, 0xffb84d); ring(SAUCER.x, SAUCER.z, 7.4, 0.22, 0x5ff2ff); ring(SAUCER.x, SAUCER.z, 4.0, 0.12, 0x5ff2ff); ring(PAD.x, PAD.z, PAD.r - 1.1, 0.12, 0xffd977);
  const beacons = []; const BN = 20; for (let i = 0; i < BN; i++) { const a = i / BN * Math.PI * 2, x = PAD.x + Math.cos(a) * (PAD.r - 0.45), z = PAD.z + Math.sin(a) * (PAD.r - 0.45);
    M.cyl('metal', 0.12, 0.14, 0.32, [x, PAD.y + 0.16, z], 8, 0x333333); const sp = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(255,210,120,1)', 'rgba(255,150,40,0.4)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false})); sp.position.set(x, PAD.y + 0.42, z); sp.scale.set(0.9, 0.9, 1); g.add(sp); beacons.push(sp); }
  for (let i = 0; i < 9; i++) M.add('stone', new T.CylinderGeometry(0.62, 0.66, 0.12, 7), [16.6 + i * 0.85, nearGround(16.6 + i * 0.85, 0) + 0.04, (i % 2) * 0.35 - 0.2], [0, i * 23, 0], null, 0x6a6762);
  for (let i = 0; i < 12; i++) { const t = i / 11, x = 0.2 + t * 6.5, z = 5.2 + t * 15; M.add('stone', new T.CylinderGeometry(0.55, 0.6, 0.12, 7), [x, nearGround(x, z) + 0.04, z], [0, i * 31, 0], null, 0x6a6762); }
  // Starship (stainless, about half scale: 27 m)
  const rocket = new T.Group(); rocket.position.set(ROCKET.x, PAD.y, ROCKET.z); g.add(rocket);
  const RR = 2.35;
  { const prof = []; const H0 = 2.2, H1 = 20.5, H2 = 27; prof.push(new T.Vector2(1.6, 0.9)); prof.push(new T.Vector2(RR, H0 - 0.6)); prof.push(new T.Vector2(RR, H0));
    for (let y = H0 + 1.5; y < H1; y += 1.5) prof.push(new T.Vector2(RR, y)); prof.push(new T.Vector2(RR, H1)); for (let i = 1; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(Math.max(0.02, RR * Math.cos(Math.pow(t, 1.25) * Math.PI / 2)), H1 + (H2 - H1) * Math.sin(t * Math.PI / 2))); }
    const body = new T.Mesh(new T.LatheGeometry(prof, 40), new T.MeshStandardMaterial({color: 0xdfe3e8, metalness: 1, roughness: 0.22, envMap, envMapIntensity: 1.35})); rocket.add(body);
    const ring2 = new T.MeshStandardMaterial({color: 0x9ea4aa, metalness: 1, roughness: 0.35, envMap}); for (let y = 3; y < 20; y += 1.6) { const rg = new T.Mesh(new T.TorusGeometry(RR + 0.005, 0.02, 4, 40), ring2); rg.rotation.x = Math.PI / 2; rg.position.y = y; rocket.add(rg); }
    const flap = new T.MeshStandardMaterial({color: 0xcfd4d9, metalness: 1, roughness: 0.3, envMap});
    for (const s of [-1, 1]) { const fa = new T.Mesh(new T.BoxGeometry(2.2, 5.2, 0.18), flap); fa.position.set(s * (RR + 1.0), 4.2, 0); fa.rotation.z = s * 0.06; rocket.add(fa);
      const ff = new T.Mesh(new T.BoxGeometry(1.4, 3.4, 0.14), flap); ff.position.set(s * (RR + 0.55), 22.2, 0); ff.rotation.z = -s * 0.22; rocket.add(ff); }
    const eng = new T.MeshStandardMaterial({color: 0x3a3a3e, metalness: 0.8, roughness: 0.45, envMap, side: T.DoubleSide});
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, b = new T.Mesh(new T.CylinderGeometry(0.35, 0.75, 1.2, 16, 1, true), eng); b.position.set(Math.cos(a) * 0.9, 0.55, Math.sin(a) * 0.9); rocket.add(b); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, l = new T.Mesh(new T.BoxGeometry(0.22, 2.6, 0.22), eng); l.position.set(Math.cos(a) * (RR + 0.15), 1.1, Math.sin(a) * (RR + 0.15)); l.rotation.set(Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32); rocket.add(l); }
    const wm = new T.MeshBasicMaterial({color: 0xffd79a}); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3, w2 = new T.Mesh(new T.PlaneGeometry(0.42, 0.55), wm); w2.position.set(Math.sin(a) * (RR + 0.03), 18.2, Math.cos(a) * (RR + 0.03)); w2.rotation.y = a; rocket.add(w2); }
    rocket.rotation.y = -0.9; }
  const plume = new T.Mesh(new T.ConeGeometry(1.6, 14, 20, 1, true), new T.MeshBasicMaterial({color: 0xffb15a, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); plume.rotation.x = Math.PI; plume.position.y = -6.5; rocket.add(plume);
  const plumeGlow = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(255,230,170,1)', 'rgba(255,140,40,0.5)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0})); plumeGlow.scale.set(14, 14, 1); plumeGlow.position.y = -0.5; rocket.add(plumeGlow);
  // flying saucer
  const saucer = new T.Group(); saucer.position.set(SAUCER.x, PAD.y + SAUCER.hover, SAUCER.z); g.add(saucer);
  { const prof = [new T.Vector2(0.01, -0.35), new T.Vector2(1.6, -0.3), new T.Vector2(3.8, 0.1), new T.Vector2(6.3, 0.75), new T.Vector2(6.55, 0.95), new T.Vector2(6.3, 1.12), new T.Vector2(4.2, 1.55), new T.Vector2(3.0, 1.75), new T.Vector2(2.9, 1.8)];
    const hull = new T.Mesh(new T.LatheGeometry(prof, 56), new T.MeshStandardMaterial({color: 0xd6dbe2, metalness: 1, roughness: 0.2, envMap, envMapIntensity: 1.4, side: T.DoubleSide})); saucer.add(hull);
    const dome = new T.Mesh(new T.SphereGeometry(2.95, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({color: 0x9feaff, transparent: true, opacity: 0.38, metalness: 0.6, roughness: 0.05, envMap, envMapIntensity: 1.8, depthWrite: false}));
    dome.position.y = 1.72; dome.scale.y = 0.62; dome.renderOrder = 3; saucer.add(dome);
    const inner = new T.Mesh(new T.CylinderGeometry(0.6, 0.9, 0.9, 16), new T.MeshBasicMaterial({color: 0x5ff2ff})); inner.position.y = 2.1; saucer.add(inner);
    const under = new T.Mesh(new T.TorusGeometry(2.4, 0.16, 8, 48), new T.MeshBasicMaterial({color: 0x6ff6ff})); under.rotation.x = Math.PI / 2; under.position.y = -0.22; saucer.add(under);
    const rimG = new T.Group(); saucer.add(rimG); const rimM = new T.MeshBasicMaterial({color: 0xbffaff}); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), rimM); b.position.set(Math.cos(a) * 6.5, 0.95, Math.sin(a) * 6.5); rimG.add(b); }
    saucer.userData.rim = rimG; }
  const uglow = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(120,250,255,0.9)', 'rgba(60,200,255,0.3)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false})); uglow.scale.set(10, 10, 1); uglow.position.set(0, -0.6, 0); saucer.add(uglow);
  const beam = new T.Mesh(new T.CylinderGeometry(2.3, 3.6, SAUCER.hover, 32, 1, true), new T.MeshBasicMaterial({color: 0x5ff2ff, transparent: true, opacity: 0.08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); beam.position.y = -SAUCER.hover / 2 - 0.2; saucer.add(beam);
  const padGlow = new T.Mesh(new T.CircleGeometry(4.2, 40), new T.MeshBasicMaterial({map: glowTex('rgba(110,245,255,0.7)', 'rgba(60,200,255,0.25)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false}));
  padGlow.rotation.x = -Math.PI / 2; padGlow.position.set(SAUCER.x, PAD.y + 0.03, SAUCER.z); g.add(padGlow);

  /* ---- systems: geothermal loop, solar-battery dome, comms mast ---- */
  const SY = {x: 8, z: 27}; const sg = nearGround(SY.x, SY.z); const red = {s: null};
  { const dome = new T.Mesh(new T.SphereGeometry(3.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.solar); dome.material = std({map: tex.solar, metalness: 0.6, roughness: 0.3, envMap, vertexColors: false}); dome.position.set(SY.x, sg + 0.1, SY.z); g.add(dome); SOLID.push([SY.x - 3.2, SY.x + 3.2, SY.z - 3.2, SY.z + 3.2]);
    M.cyl('metal', 3.35, 3.4, 0.4, [SY.x, sg + 0.05, SY.z], 28, 0x5a5e66); M.aabb('dark', SY.x - 0.6, sg, SY.z - 3.6, SY.x + 0.6, sg + 2.0, SY.z - 3.0, 0x777777);
    const hx = 1.2, hz = 21.5, hg = nearGround(hx, hz); M.aabb('metal', hx - 1.4, hg, hz - 0.9, hx + 1.4, hg + 1.8, hz + 0.9, 0x8b9096); SOLID.push([hx - 1.4, hx + 1.4, hz - 0.9, hz + 0.9]);
    for (let i = 0; i < 4; i++) M.aabb('mat', hx - 1.2 + i * 0.65, hg + 0.4, hz - 0.92, hx - 0.8 + i * 0.65, hg + 1.5, hz - 0.9, 0x3a3e44);
    M.aabb('glow', hx - 1.3, hg + 1.6, hz - 0.93, hx - 0.9, hg + 1.68, hz - 0.91, 0x5dff8a);
    for (const off of [-0.35, 0.35]) { const pts2 = [[hx + off, hz - 0.9], [hx + off * 0.7, 12], [off * 0.6 + 0.3, 4.3]]; for (let i = 0; i < pts2.length - 1; i++) { const [ax, az] = pts2[i], [bx, bz] = pts2[i + 1], L = Math.hypot(bx - ax, bz - az);
        M.add('metal', new T.CylinderGeometry(0.14, 0.14, L, 10), [(ax + bx) / 2, nearGround((ax + bx) / 2, (az + bz) / 2) + 0.25, (az + bz) / 2], [90, Math.atan2(bx - ax, bz - az) / D2R, 0], null, off < 0 ? 0xc84a32 : 0x3a6ac8); } }
    for (let i = 0; i < 2; i++) { M.aabb('mat', SY.x + 4 + i * 1.2, sg, SY.z - 1, SY.x + 4.9 + i * 1.2, sg + 1.9, SY.z + 0.2, 0xd8dcdf); M.aabb('glow', SY.x + 4.1 + i * 1.2, sg + 1.5, SY.z - 1.02, SY.x + 4.8 + i * 1.2, sg + 1.55, SY.z - 1.0, 0x5dff8a); }
    SOLID.push([SY.x + 4, SY.x + 6.1, SY.z - 1, SY.z + 0.2]);
    mkSteam(hx + 1.1, hg + 1.9, hz, lite ? 4 : 7, 0.6, 0.8);
    const mx = 17, mz = 34, mg = nearGround(mx, mz); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; M.cyl('metal', 0.06, 0.09, 16, [mx + Math.cos(a) * 0.5, mg + 8, mz + Math.sin(a) * 0.5], 6, 0xb8bcc2); }
    for (let y = 1; y < 16; y += 1.4) M.add('metal', new T.TorusGeometry(0.52, 0.025, 3, 12), [mx, mg + y, mz], [90, 0, 0], null, 0xb8bcc2);
    M.add('metal', new T.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), [mx - 0.7, mg + 12, mz - 0.3], [0, 0, 70], null, 0xe8eaec); M.cyl('metal', 0.03, 0.03, 2.4, [mx, mg + 17.1, mz], 6, 0xb8bcc2);
    SOLID.push([mx - 0.8, mx + 0.8, mz - 0.8, mz + 0.8]);
    red.s = new T.Sprite(new T.SpriteMaterial({map: glowTex('rgba(255,80,60,1)', 'rgba(255,40,20,0.4)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false})); red.s.position.set(mx, mg + 18.4, mz); red.s.scale.set(1.4, 1.4, 1); g.add(red.s); }
  // boulders & snow clumps
  for (let i = 0; i < (lite ? 40 : 90); i++) { const x = -200 + r() * 400, z = -12 + r() * 200; if (inHouse(x, z) || (Math.abs(x) < 24 && z < 14) || Math.hypot(x - PAD.x, z - PAD.z) < PAD.r + 3 || Math.hypot(x - SY.x, z - SY.z) < 8 || Math.hypot(x - KNOLL.x, z - KNOLL.z) < 6 || (x > -2 && x < 20 && z > 12 && z < 38)) continue;
    const s = 0.4 + r() * 1.6; M.ico('mat', s, [x, nearGround(x, z) + s * 0.25, z], [1.2, 0.65, 1], r() > 0.75 ? 0xd9e0e8 : 0x2e2c2c, [r() * 30, r() * 360, 0]); }
  { const kg = nearGround(KNOLL.x - 2.8, KNOLL.z - 0.6); M.aabb('wood', KNOLL.x - 3.9, kg, KNOLL.z - 0.9, KNOLL.x - 1.7, kg + 0.45, KNOLL.z - 0.3, 0xb98352); }
  M.build(mats, g, texScale);

  /* ---- signs ---- */
  const sign = (lines, p, ry, w, o) => { const t = textTex(lines, o); const m = new T.Mesh(new T.PlaneGeometry(w, w * ((o && o.pxh) || 512) / ((o && o.px) || 1024)), new T.MeshBasicMaterial({map: t, side: T.DoubleSide})); m.position.set(...p); m.rotation.y = ry * D2R; g.add(m); return m; };
  { const sx = KNOLL.x - 2.6, sz = KNOLL.z + 1.2, kg = nearGround(sx, sz); sign(['Iceland Refuge', 'A Nordic glass-and-timber house on a basalt shelf above a glacial fjord: great room & stone hearth, observatory study, kitchen, quiet bedroom wing, hot spring deck and the refuge\u2019s own geothermal + solar systems.', 'Fly home to Raynham on the Starship or the Flying Saucer at the landing pad.', 'An imagined place for exploring - not a real address.'], [sx, kg + 1.5, sz], yawTo(sx, sz, KNOLL.x + 6, KNOLL.z + 14) + 180, 2.4, {fs: 30}); }
  sign(['Refuge Systems', 'Geothermal heat loop & exchanger \u00B7 solar-battery dome \u00B7 comms mast (link home to Raynham). The hot spring and floors run on Earth\u2019s own heat.'], [3.6, nearGround(3.6, 19) + 1.4, 19], 200, 2.0, {fs: 32, pxh: 400});
  sign(['Landing Pad', 'Starship and Flying Saucer: board either one to fly home to Raynham.'], [23.8, PAD.y + 1.7, 3.0], -70, 2.0, {fs: 34, pxh: 380});

  /* ---- buttons (laser / mouse) ---- */
  const btn = (label, p, ry, color, fn, w) => { const b = document.createElement('a-plane'); b.className = 'btn'; b.setAttribute('width', w || 1.5); b.setAttribute('height', 0.3); b.setAttribute('position', p.join(' ')); b.setAttribute('rotation', '0 ' + (ry || 0) + ' 0');
    b.setAttribute('material', 'shader:flat;side:double;color:' + (color || '#FFD700')); const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', (w || 1.5) * 1.7); t.setAttribute('position', '0 0 0.01');
    b.appendChild(t); b.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); fn(); }); uiEl.appendChild(b); return b; };
  const hit = (p, s, fn) => { const e = document.createElement('a-box'); e.className = 'btn'; e.setAttribute('position', p.join(' ')); e.setAttribute('width', s[0]); e.setAttribute('height', s[1]); e.setAttribute('depth', s[2]);
    e.setAttribute('material', 'opacity:0;transparent:true;depthWrite:false'); e.addEventListener('click', fn); uiEl.appendChild(e); return e; };
  const post = (p, ry) => { const a = ry * D2R, at = (dx, dy) => [+(p[0] + Math.cos(a) * dx).toFixed(2), +(p[1] + dy).toFixed(2), +(p[2] - Math.sin(a) * dx).toFixed(2)];
    const L = [['Overlook', 'overlook'], ['Great Room', 'inside'], ['Observatory', 'study'], ['Kitchen', 'kitchen'], ['Bedroom', 'bedroom'], ['Hot Spring', 'spring'], ['Systems', 'systems'], ['Landing Pad', 'pad']];
    L.forEach(([l, k], i) => btn(l, at((i % 2 ? 0.82 : -0.82), 0.62 - Math.floor(i / 2) * 0.36), ry, '#FFD700', () => place(k), 1.55));
    btn('Sky: change', at(0, -0.85), ry, '#bfe3ff', () => cycleSky(), 1.9); };
  post([3.2, FLOOR + 1.0, 3.3], 180); post([13.0, PAD.y + 1.0, 24.4], 146);
  btn('Board Rocket \u2192 Return to Raynham', [ROCKET.x - 5.2, PAD.y + 1.7, ROCKET.z + 4.6], -50, '#ffb84d', () => board('rocket'), 2.6);
  btn('Board Flying Saucer \u2192 Return to Raynham', [SAUCER.x - 7.4, PAD.y + 1.7, SAUCER.z + 2.4], -70, '#7ff6ff', () => board('saucer'), 2.8);
  hit([ROCKET.x, PAD.y + 12, ROCKET.z], [5.2, 24, 5.2], () => board('rocket')); hit([SAUCER.x, PAD.y + SAUCER.hover + 0.7, SAUCER.z], [12, 2.6, 12], () => board('saucer'));

  return {U, SU, WU, AK, AKm, hemi, sun, sky, water, aur, mirror, rocket, saucer, plume, plumeGlow, uglow, gm,
    tick(dt, T0) { U.uTime.value = T0;
      const f = 0.85 + Math.sin(T0 * 11) * 0.08 + Math.sin(T0 * 17.3) * 0.06 + Math.sin(T0 * 5.1) * 0.05; lFire.intensity = (legacy ? 1.7 : 24) * f; emb.material.opacity = 0.7 + 0.2 * f;
      flames.forEach((s, i) => { const k = 0.75 + 0.35 * Math.sin(T0 * (7 + i * 1.7) + i * 2.1) + 0.12 * Math.sin(T0 * 23 + i); s.scale.set(0.3 + 0.1 * k, (0.55 + 0.35 * k) * (i < 2 ? 0.75 : 1), 1); s.position.y = FLOOR + 0.02 + s.scale.y * 0.42; });
      steam.forEach(s => { const t = (T0 * s.spd + s.ph) % 1; s.sp.position.set(s.x + s.sx * (0.4 + t * 0.6) + Math.sin(T0 * 0.6 + s.ph * 9) * 0.3, s.y + t * 2.6, s.z + s.sz * (0.4 + t * 0.6)); const sc = s.s0 * (0.6 + t * 1.6); s.sp.scale.set(sc, sc, 1); s.sp.material.opacity = Math.sin(t * Math.PI) * 0.42; });
      beacons.forEach((b, i) => { b.material.opacity = 0.45 + 0.55 * Math.max(0, Math.sin(T0 * 3 - i * 0.6)); }); if (red.s) red.s.material.opacity = (T0 % 1.6) < 0.25 ? 1 : 0.1;
      globe.rotation.y = gyaw + Math.sin(T0 * 0.15) * 0.5; shell.rotation.y = -T0 * 0.2; holo.material.opacity = 0.6 + 0.2 * Math.sin(T0 * 1.7);
      if (!saucer.userData.fly) saucer.position.y = PAD.y + SAUCER.hover + Math.sin(T0 * 1.1) * 0.16; saucer.userData.rim.rotation.y = T0 * 0.35; uglow.material.opacity = 0.75 + 0.2 * Math.sin(T0 * 2.3); beam.material.opacity = 0.06 + 0.03 * Math.sin(T0 * 1.9);
      lPool.intensity = (legacy ? 0.9 : 12) * (0.9 + 0.1 * Math.sin(T0 * 1.3)); }
  };
}

/* ---------------- sky modes ---------------- */
let skyKey = 'twilight';
function applySky(k) { if (!cur) return; skyKey = k; const S = SKIES[k], c = cur;
  c.SU.uTop.value.set(S.top); c.SU.uMid.value.set(S.mid); c.SU.uHor.value.set(S.hor); c.SU.uGlow.value.set(S.glow); c.SU.uGlowK.value = S.glowK; c.SU.uSun.value.set(S.sun[0], S.sun[1], S.sun[2]).normalize(); c.SU.uStars.value = S.stars;
  c.AK.value = S.aur; c.AKm.value = S.aur * 0.42; c.WU.uDeep.value.set(S.deep); c.WU.uSkyW.value.set(S.skyW); c.WU.uAurK.value = S.aur * S.water;
  c.hemi.color.set(S.hemiS); c.hemi.groundColor.set(S.hemiG); c.hemi.intensity = S.hemi; c.sun.color.set(S.dir); c.sun.intensity = S.dirI; c.sun.position.set(S.dirP[0], S.dirP[1], S.dirP[2]); c.sun.target.position.set(0, 0, 0);
  const s3 = SC.object3D; if (s3.fog && s3.fog.isFog) { s3.fog.color.set(S.fog); s3.fog.near = S.fogN; s3.fog.far = S.fogF; } else s3.fog = new T.Fog(S.fog, S.fogN, S.fogF); s3.background = new T.Color(S.bg);
  c.aur.visible = S.aur > 0.06; c.mirror.children.forEach(m => { if (m.isGroup) m.visible = S.aur > 0.06; }); const b = document.getElementById('icl-sky'); if (b) b.textContent = 'Sky: ' + S.name; }
function cycleSky() { const i = SKY_ORDER.indexOf(skyKey); applySky(SKY_ORDER[(i + 1) % SKY_ORDER.length]); hud('Sky: ' + SKIES[skyKey].name); }

/* ---------------- places ---------------- */
const SUBS = {
  overlook: {x: KNOLL.x + 6.5, z: KNOLL.z - 5.5, look: [5, -8], pitch: -6, name: 'Iceland Refuge \u00B7 the overlook'},
  inside: {x: 2.6, z: 3.0, look: [-6.5, -7], pitch: -2, name: 'Great room \u00B7 by the hearth'},
  study: {x: -11.6, z: -2.4, look: [-11.6, -8], pitch: -6, name: 'Observatory & control study'},
  kitchen: {x: 14.0, z: 2.3, look: [9.5, -4], pitch: -6, name: 'Kitchen & dining nook'},
  bedroom: {x: -9.0, z: 5.2, look: [-14, 1.5], pitch: 6, name: 'Quiet bedroom wing \u00B7 skylight'},
  spring: {x: -11.0, z: -7.2, look: [-18, -11.5], pitch: -8, name: 'Geothermal hot spring'},
  systems: {x: 1.0, z: 15.5, look: [9, 27], pitch: 2, name: 'Refuge systems \u00B7 geothermal & solar'},
  pad: {x: 15.5, z: 21.5, look: [41, -3], pitch: 9, name: 'Landing pad \u00B7 Starship & Flying Saucer'}
};
const SUB_ALIAS = {iceland: 'overlook', 'iceland-refuge': 'overlook', 'iceland-inside': 'inside', 'iceland-pad': 'pad', 'iceland-study': 'study', 'iceland-spring': 'spring', 'iceland-kitchen': 'kitchen', 'iceland-bedroom': 'bedroom', 'iceland-systems': 'systems', 'iceland-overlook': 'overlook'};
const subOf = s => SUBS[s] ? s : (SUB_ALIAS[s] || 'overlook');
function spotPose(k) { const s = SUBS[subOf(k)]; return {x: s.x, y: groundAt(s.x, s.z), z: s.z, yaw: yawTo(s.x, s.z, s.look[0], s.look[1]), pitch: s.pitch || 0, name: s.name}; }
const hud = m => { if (CTX) CTX.toast(m); };
function setFly(on) { if (!window.JFVR) return; JFVR.fly = !!on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (on ? 'ON' : 'OFF')); }
function level(p) { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject && SC && !SC.is('vr-mode')) { lc.pitchObject.rotation.x = (p || 0) * D2R; if (lc.yawObject) lc.yawObject.rotation.y = 0; } }
function place(k, quiet) { if (!cur || !CTX || cur.busy) return; const s = spotPose(k); setFly(false); CTX.teleport(s.x, s.y, s.z, s.yaw); setTimeout(() => level(s.pitch), 60); if (!quiet) hud(s.name); }

/* ---------------- travel: board, lift off, home ---------------- */
function rigEl() { return document.querySelector('#rig'); }
function fadeMesh() { const cam = SC.camera; if (!cam) return null; if (!cur.fade) { cur.fade = new T.Mesh(new T.SphereGeometry(0.3, 16, 8), new T.MeshBasicMaterial({color: 0, side: T.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false})); cur.fade.renderOrder = 1e5; }
  if (cur.fade.parent !== cam) cam.add(cur.fade); return cur.fade; }
function domFade(op) { let d = document.getElementById('icl-fade'); if (!d) { d = document.createElement('div'); d.id = 'icl-fade'; d.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:#000'; document.body.appendChild(d); } d.style.opacity = op; }
const gantry = kind => kind === 'rocket' ? {x: ROCKET.x - 5.6, z: ROCKET.z + 4.2, y: PAD.y} : {x: SAUCER.x - 2.2, z: SAUCER.z + 1.2, y: PAD.y + SAUCER.hover + 0.9};
function board(kind) {
  if (!cur || cur.busy) return; cur.busy = true; prompt(null); const V = kind === 'rocket' ? cur.rocket : cur.saucer;
  hud(kind === 'rocket' ? 'Starship: lift-off for Raynham!' : 'Flying saucer: lifting off for Raynham!');
  const G = gantry(kind); setFly(true); CTX.teleport(G.x, G.y, G.z, yawTo(G.x, G.z, -4, -6)); setTimeout(() => level(-4), 60);
  const r0 = rigEl(); cur.flight = {kind, t0: performance.now(), D: kind === 'rocket' ? 5200 : 4600, y0: G.y, vy0: V.position.y, V, fm: fadeMesh(), out: true};
  if (r0) r0.object3D.position.y = G.y;
}
function flightTick() { const F = cur && cur.flight; if (!F) return; const t = (performance.now() - F.t0) / F.D, rig = rigEl();
  if (F.out) { const lag = F.kind === 'rocket' ? 0.25 : 0.08, k = Math.max(0, (t - lag) / (1 - lag)), e = k * k * k, dy = e * (F.kind === 'rocket' ? 420 : 300);
    F.V.position.y = F.vy0 + dy; if (F.kind === 'saucer') { F.V.userData.fly = true; F.V.rotation.y += 0.02 + k * 0.08; cur.uglow.scale.setScalar(10 + k * 8); } else { cur.plume.material.opacity = Math.min(0.85, t * 3); cur.plumeGlow.material.opacity = Math.min(1, t * 3); cur.plume.scale.y = 1 + k * 0.6; }
    if (rig) rig.object3D.position.y = F.y0 + dy; const fo = Math.max(0, Math.min(1, (t - 0.72) / 0.26)); if (F.fm) F.fm.material.opacity = fo; domFade(fo);
    if (t >= 1) { cur.flight = null; goHome(F.kind); } }
  else { const k = Math.min(1, t), e = 1 - Math.pow(1 - k, 3), dy = (1 - e) * (F.kind === 'rocket' ? 160 : 110);
    F.V.position.y = F.vy0 + dy; if (F.kind === 'saucer') F.V.rotation.y += 0.03 * (1 - k); else { cur.plume.material.opacity = 0.85 * (1 - k * k); cur.plumeGlow.material.opacity = 1 - k * k; }
    if (rig) rig.object3D.position.y = F.y0 + dy; const fo = Math.max(0, 1 - t * 2.2); if (F.fm) F.fm.material.opacity = fo; domFade(fo);
    if (t >= 1) { cur.flight = null; cur.busy = false; F.V.userData.fly = false; F.V.position.y = F.vy0; cur.plume.material.opacity = 0; cur.plumeGlow.material.opacity = 0; setFly(false); if (rig) rig.object3D.position.y = F.y0; domFade(0);
      if (F.kind === 'saucer') { const p = spotPose('pad'); CTX.teleport(SAUCER.x - 9, PAD.y, SAUCER.z + 6, yawTo(SAUCER.x - 9, SAUCER.z + 6, -4, -4)); }
      hud(F.kind === 'rocket' ? 'Starship landed - welcome to your Iceland Refuge' : 'Flying saucer landed - welcome to your Iceland Refuge'); } } }
function arrive(kind) { if (!cur) return; const V = kind === 'rocket' ? cur.rocket : cur.saucer; cur.busy = true; setFly(true);
  const G = gantry(kind); CTX.teleport(G.x, G.y, G.z, yawTo(G.x, G.z, -4, -6)); setTimeout(() => level(-6), 60);
  const rig = rigEl(); cur.flight = {kind, t0: performance.now(), D: 5200, y0: G.y, vy0: V.position.y, V, fm: fadeMesh(), out: false}; V.userData.fly = true; if (rig) rig.object3D.position.y = G.y + 160; }
function goHome(kind) { const C = CTX; if (!C) return; window.FP_ICELAND_LAST = kind; if (C.standalone) { C.leave({kind}); return; }
  if (kind === 'rocket') C.leave({arrive: true}); else C.leave({spot: 'iceland-saucer-pad'}); }

/* ---------------- 2D UI ---------------- */
function prompt(kind) { let p = document.getElementById('icl-prompt'); if (!kind) { if (p) p.style.display = 'none'; return; }
  if (!p) { p = document.createElement('button'); p.id = 'icl-prompt'; p.type = 'button'; p.addEventListener('click', e => { e.stopPropagation(); board(p.dataset.k); }); document.body.appendChild(p); }
  p.dataset.k = kind; p.textContent = kind === 'rocket' ? '\u{1F680} Board Rocket \u2192 Return to Raynham' : '\u{1F6F8} Board Flying Saucer \u2192 Return to Raynham'; p.className = kind; p.style.display = ''; }
function buildUI() {
  const st = document.createElement('style'); st.id = 'icl-css';
  st.textContent = '#icl-ui{position:fixed;left:10px;top:10px;z-index:25;font:600 12px/1.2 system-ui,-apple-system,sans-serif;color:#eef6ff;background:rgba(10,22,36,.72);border:1px solid rgba(127,246,255,.45);border-radius:12px;padding:8px;max-width:min(300px,calc(100vw - 20px));-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '#icl-ui b{display:block;font:700 13px Georgia,serif;letter-spacing:.16em;color:#9ff6ff;margin:0 2px;cursor:pointer}#icl-ui b:after{content:" \u25BE";letter-spacing:0;color:#ffd977}#icl-ui.min b:after{content:" \u25B8"}#icl-ui.min .r{display:none}' +
    '#icl-ui .r{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}#icl-ui button{font:600 12px system-ui,sans-serif;border:0;border-radius:8px;padding:6px 8px;background:rgba(255,217,119,.92);color:#111;cursor:pointer}' +
    '#icl-ui button.s{background:rgba(191,227,255,.92)}#icl-ui button.h{background:rgba(255,184,77,.95)}#icl-ui button.u{background:rgba(127,246,255,.95)}' +
    '#icl-prompt{position:fixed;left:50%;bottom:max(96px,14vh);transform:translateX(-50%);z-index:26;border:0;border-radius:999px;padding:14px 20px;font:700 16px system-ui,sans-serif;color:#111;box-shadow:0 6px 24px rgba(0,0,0,.35);cursor:pointer;max-width:calc(100vw - 24px)}' +
    '#icl-prompt.rocket{background:#ffb84d}#icl-prompt.saucer{background:#7ff6ff}.icl-vr #icl-ui,.icl-vr #icl-prompt{display:none!important}';
  document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'icl-ui'; if (CTX && !CTX.standalone) d.style.top = (innerWidth < 600 ? 10 : 104) + 'px';   // in the world: clear of the Controls card
  if (innerWidth < 600 || QS.get('iclui') === 'min') d.className = 'min';
  const NM = {overlook: 'Overlook', inside: 'Great Room', study: 'Observatory', kitchen: 'Kitchen', bedroom: 'Bedroom', spring: 'Hot Spring', systems: 'Systems', pad: 'Landing Pad'};
  d.innerHTML = '<b>ICELAND REFUGE</b><div class="r">' + Object.keys(SUBS).map(k => '<button type="button" data-k="' + k + '">' + NM[k] + '</button>').join('') +
    '</div><div class="r"><button type="button" class="s" id="icl-sky">Sky: ' + SKIES[skyKey].name + '</button></div><div class="r"><button type="button" class="h" data-b="rocket">\u{1F680} Rocket \u2192 Raynham</button><button type="button" class="u" data-b="saucer">\u{1F6F8} Saucer \u2192 Raynham</button></div>';
  d.querySelector('b').onclick = e => { e.stopPropagation(); d.classList.toggle('min'); };
  d.querySelectorAll('button[data-k]').forEach(b => { b.onclick = e => { e.stopPropagation(); place(b.dataset.k); }; });
  d.querySelectorAll('button[data-b]').forEach(b => { b.onclick = e => { e.stopPropagation(); board(b.dataset.b); }; });
  d.querySelector('#icl-sky').onclick = e => { e.stopPropagation(); cycleSky(); };
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => d.addEventListener(ev, e => e.stopPropagation(), {passive: true}));
  if (QS.get('iclui') !== '0') document.body.appendChild(d);
}
function removeUI() { for (const id of ['icl-ui', 'icl-prompt', 'icl-css', 'icl-fade']) { const e = document.getElementById(id); if (e) e.remove(); } document.body.classList.remove('icl-vr'); }

/* ---------------- room ---------------- */
const ROOM = {
  env: {background: SKIES.twilight.bg, fog: [SKIES.twilight.fog, SKIES.twilight.fogN, SKIES.twilight.fogF], far: 9000},
  spawn: {x: 0, y: 0, z: 0, yaw: 0},
  ground: (x, z) => groundAt(x, z),
  blocked: (x, z) => isBlocked(x, z),
  mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl; SOLID.length = 0;
    const g = new T.Group(); g.name = 'iceland-refuge'; rootEl.object3D.add(g); const el = document.createElement('a-entity'); el.id = 'icl-world-ui'; rootEl.appendChild(el);
    const t0 = performance.now(); cur = {g, el, busy: false}; Object.assign(cur, build(g, el, !!ctx.lite));
    let tris = 0, calls = 0; g.traverse(o => { if (o.isMesh && o.geometry) { calls++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
    console.log('iceland: built, ' + (tris | 0) + ' tris, ' + calls + ' meshes, ' + Math.round(performance.now() - t0) + ' ms');
    const q = (QS.get('sky') || '').toLowerCase(); applySky(SKIES[q] ? q : 'twilight');
    buildUI();
    const opts = ctx.opts || {}, via = opts.via, s = spotPose(via === 'rocket' || via === 'saucer' ? 'pad' : subOf(opts.sub || '')); ROOM.spawn = {x: s.x, y: s.y, z: s.z, yaw: s.yaw};
    let near = null, T0 = 0;
    if (!AFRAME.components['icl-tick']) AFRAME.registerComponent('icl-tick', {tick(t, dt) { if (this.el._fn) this.el._fn(Math.min(0.1, (dt || 16) / 1000)); }});
    const tickE = document.createElement('a-entity');
    tickE._fn = dt => { if (!cur) return; T0 += dt; cur.tick(dt, T0); flightTick(); if (!cur) return;   // flightTick may have flown you home (room unmounted)
      document.body.classList.toggle('icl-vr', SC.is('vr-mode'));
      if (cur.busy) return; const cam = SC.camera; if (!cam) return; const p = cam.getWorldPosition(new T.Vector3()), O = ctx.origin || {x: 0, y: 0, z: 0}, x = p.x - O.x, z = p.z - O.z;
      const k = Math.hypot(x - ROCKET.x, z - ROCKET.z) < 13 ? 'rocket' : Math.hypot(x - SAUCER.x, z - SAUCER.z) < 12 ? 'saucer' : null; if (k !== near) { near = k; prompt(k); } };
    tickE.setAttribute('icl-tick', ''); rootEl.appendChild(tickE);
    cur.keyH = e => { if ((e.key === 'Enter' || e.key === 'b' || e.key === 'B') && near && !cur.busy) board(near); }; document.addEventListener('keydown', cur.keyH);
    setTimeout(() => { if (!cur) return; if (via === 'rocket' || via === 'saucer') arrive(via); else { level(s.pitch); hud(s.name); } }, 120);
    window.FP_ICELAND = {show: k => place(k), sky: k => applySky(SKIES[k] ? k : 'twilight'), board: k => board(k), get subs() { return Object.keys(SUBS); }, get busy() { return !!(cur && cur.busy); }, get ready() { return !!cur; }};
  },
  unmount() { if (cur) { if (cur.keyH) document.removeEventListener('keydown', cur.keyH); if (cur.fade && cur.fade.parent) { cur.fade.parent.remove(cur.fade); cur.fade.geometry.dispose(); cur.fade.material.dispose(); }
      const g = cur.g; g.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.dispose) m.dispose(); }); });
      if (g.parent) g.parent.remove(g); cur = null; }
    removeUI(); setFly(false); NEAR = null; CTX = null; ROOT = null; window.FP_ICELAND = null; }
};
window.FP_ROOMS.register('iceland', ROOM);
