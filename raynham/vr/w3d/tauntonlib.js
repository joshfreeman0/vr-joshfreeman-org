/* Taunton Public Library, 12 Pleasant Street, Taunton MA - restored and completed to its full classical plan, walkable basement to roof (Nov 30 2026).
   Where: its real footprint (OpenStreetMap way 216338415) in the home geo frame, front on Pleasant Street, facade bearing 26.45 deg.
   - 1904 block, restored: Indiana limestone Beaux-Arts T-plan, three-bay entrance pavilion with engaged Corinthian columns, round-arched
     entry with broken pediment and cartouche, "BIBLIOTHECA FONS ERVDITIONIS" frieze, granite base, arched and square windows, dentilled
     cornice, copper truncated hip roof with a glass laylight lantern. Inside: marble entrance hall, delivery hall with a ring of columns and a
     stained-glass laylight in the coffered ceiling, circulation desk, oak reading rooms, wall-lined shelving, upper gallery with bronze rails.
   - Rear wing, re-faced as one classical building with the 1904 block (Ross's full 1903 scheme, on the 1979 footprint): Indiana limestone
     over a rusticated granite base, six pilastered bays a side with grouped tall windows and arched base openings, the 1904 cornice line,
     attic + stone balustrade, pedimented 3-bay rear pavilion with an arched garden entrance; a skylit stone stair hall holds the stairs + lift. Children's room, collection and lounge (main),
     teen / tech makerspace and quiet study (upper), community hall with a stage and an arched garden portal (basement), roof terrace.
   - Basement under the 1904 block: local history archives and a new mechanical / HVAC room.
   Levels (m above the front grade): basement -1.7, main 1.6, upper / gallery 6.4, roof terrace 10.8. The lift serves all four
   (buttons in the car and at each landing; a floor bar on screen while you're inside). Floors and walls collide through world.js
   gHooks / bHooks; the terrain is hidden inside the footprint so the basement is clear. Built lazily: exterior within 900 m,
   interior within 160 m (v2 speed fix: built ahead + shaders/textures warmed in the background, kept once built). Spots: taunton-library, -reading, -gallery, -basement, -archives, -wing, -roof. No people's names anywhere. */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
const LON0 = -71.06797286566898, LAT0 = 41.928658149882345, KX = 82938.7775, KY = 111071.9356;
const ANG = 26.45 * Math.PI / 180, CA = Math.cos(ANG), SA = Math.sin(ANG);
const O = {x: -2221.04, z: 2759.91};
const toW = (lx, lz) => [O.x + lx * CA - lz * SA, O.z + lx * SA + lz * CA];
const toL = (x, z) => { const dx = x - O.x, dz = z - O.z; return [dx * CA + dz * SA, -dx * SA + dz * CA]; };
const CEN = toW(0, 8.4), CUT = {lat: LAT0 - CEN[1] / KY, lon: LON0 + CEN[0] / KX};
const yawL = (dx, dz) => { const wx = dx * CA - dz * SA, wz = dx * SA + dz * CA; return Math.atan2(-wx, -wz) * 180 / Math.PI; };   // rig yaw that looks along local (dx, dz)
const YB = -1.7, Y1 = 1.6, Y2 = 6.4, YR = 10.8, EV = 10.5, PT = 12.2, YM = -0.05, YL = 4.0;
const LV = {B: YB, 1: Y1, 2: Y2, R: YR}, LVN = {B: 'Basement', 1: 'Main floor', 2: 'Upper floor', R: 'Roof terrace'};
let Y0 = 0, ext = null, intr = null, carG = null, built = false;
const S = [], WL = [];
const FOOT = [[-7.05, 7.05, -13.5, -8.2], [-13.6, 13.6, -8.2, 2.0], [-13.0, 13.0, 2.0, 30.3]];
const inFoot = (lx, lz, m) => { m = m || 0; return FOOT.some(r => lx > r[0] - m && lx < r[1] + m && lz > r[2] - m && lz < r[3] + m); };
const SHAFT = [10.0, 12.65, 10.4, 13.4], CAR = [10.15, 12.5, 10.55, 13.25];
const car = {y: Y1, to: null, v: 1.7};

/* ---------- floors / walls (local frame, y above Y0) ---------- */
function minus(R, H) {   // rect minus holes -> rects
  const xs = new Set([R[0], R[1]]), zs = new Set([R[2], R[3]]);
  H.forEach(h => { [h[0], h[1]].forEach(v => { if (v > R[0] && v < R[1]) xs.add(v); }); [h[2], h[3]].forEach(v => { if (v > R[2] && v < R[3]) zs.add(v); }); });
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b), out = [];
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2;
    if (!H.some(h => cx > h[0] && cx < h[1] && cz > h[2] && cz < h[3])) out.push([X[i], X[i + 1], Z[j], Z[j + 1]]); }
  return out; }
function fl(R, y, k, und, H) { (H ? minus(R, H) : [R]).forEach(r => S.push({x0: r[0], x1: r[1], z0: r[2], z1: r[3], y, k, und})); }
function ramp(x0, x1, z0, z1, ya, yb, n, k) { S.push({x0, x1, z0, z1, ax: 'z', ya, yb, n, k}); }
function wl(x0, x1, z0, z1, y0, y1, extra) { const w = {x0, x1, z0, z1, y0, y1}; if (extra) Object.assign(w, extra); WL.push(w); return w; }
function wallZ(x0, x1, z0, z1, y0, y1, holes) {   // wall along x with door holes [hx0,hx1,hy0,hy1] -> collision pieces + returned boxes
  const out = [], H = (holes || []).slice().sort((a, b) => a[0] - b[0]); let x = x0;
  H.forEach(h => { if (h[0] > x) out.push([x, h[0], y0, y1]); out.push([h[0], h[1], y0, h[2]]); out.push([h[0], h[1], h[3], y1]); x = h[1]; });
  if (x < x1) out.push([x, x1, y0, y1]); out.forEach(b => { if (b[3] > b[2] + 0.01) wl(b[0], b[1], z0, z1, b[2], b[3]); }); return out.filter(b => b[3] > b[2] + 0.01).map(b => [b[0], b[1], b[2], b[3], z0, z1]); }
const RAILS = [], WALLBOX = [];
function rail(x0, x1, z0, z1, y, kind) { wl(x0, x1, z0, z1, y + 0.1, y + 1.05); RAILS.push([x0, x1, z0, z1, y, kind]); }
function plan() {
  // 1904 block walls (0.5 m), y from below the basement to the cornice / attic
  WALLBOX.push(...wallZ(-7.05, 7.05, -13.5, -13.0, YB - 0.4, PT, [[-1.2, 1.2, Y1, Y1 + 3.4]]).map(b => ['stone', ...b]));
  [[-7.05, -6.55], [6.55, 7.05]].forEach(([a, b]) => { wl(a, b, -13.5, -8.2, YB - 0.4, PT); WALLBOX.push(['stone', a, b, YB - 0.4, PT, -13.5, -8.2]); });
  [[-13.6, -6.55], [6.55, 13.6]].forEach(([a, b]) => { wl(a, b, -8.2, -7.7, YB - 0.4, EV); WALLBOX.push(['stone', a, b, YB - 0.4, EV, -8.2, -7.7]); });
  [[-13.6, -13.1], [13.1, 13.6]].forEach(([a, b]) => { wl(a, b, -7.7, 2.0, YB - 0.4, EV); WALLBOX.push(['stone', a, b, YB - 0.4, EV, -7.7, 2.0]); });
  WALLBOX.push(...wallZ(-13.1, 13.1, 1.5, 2.0, YB - 0.4, EV, [[-2.0, 2.0, YB, YB + 2.6], [-2.4, 2.4, Y1, Y1 + 3.6], [-2.0, 2.0, Y2, Y2 + 2.6]]).map(b => ['stone', ...b]));
  // rear wing walls (0.35 m; collision here, visuals per facade)
  wl(-13.0, -12.65, 2.0, 30.3, YB - 0.4, 11.9); wl(12.65, 13.0, 2.0, 30.3, YB - 0.4, 11.9);
  wallZ(-13.0, 13.0, 29.95, 30.3, YB - 0.4, 11.9, [[-1.5, 1.5, YB, YB + 2.6]]); wallZ(-6.85, 6.85, 30.3, 30.9, YB - 0.4, Y1 + 8.25, [[-1.5, 1.5, YB, YB + 2.6]]);
  // floors: 1904 block
  const PAV = [-6.55, 6.55, -13.0, -7.7], MC = [-5.0, 5.0, -7.7, 1.5], ML = [-13.1, -5.0, -7.7, 1.5], MR = [5.0, 13.1, -7.7, 1.5];
  fl(PAV, YB, 'conc'); fl([-13.1, 13.1, -7.7, 1.5], YB, 'conc'); fl([-2.0, 2.0, 1.4, 2.1], YB, 'conc');
  fl(PAV, Y1, 'marble', 'ceil'); fl(MC, Y1, 'marble', 'ceil'); fl(ML, Y1, 'oak', 'ceil'); fl(MR, Y1, 'oak', 'ceil'); fl([-2.4, 2.4, 1.4, 2.1], Y1, 'marble', 'ceil'); fl([-1.2, 1.2, -13.6, -12.9], Y1, 'marble');
  fl([-13.1, -10.9, -7.7, 1.5], Y2, 'oak', 'oakU'); fl([10.9, 13.1, -7.7, 1.5], Y2, 'oak', 'oakU'); fl([-10.9, 10.9, -0.4, 1.5], Y2, 'oak', 'oakU'); fl([-2.0, 2.0, 1.4, 2.1], Y2, 'oak');
  rail(-11.0, -10.9, -7.7, -0.4, Y2, 'bronze'); rail(10.9, 11.0, -7.7, -0.4, Y2, 'bronze'); rail(-10.9, 10.9, -0.5, -0.4, Y2, 'bronze');
  // roofs (walkable when you fly up)
  fl([-13.6, 13.6, -8.2, 2.0], EV, null); fl([-10.3, 10.3, -4.9, -1.3], 11.9, null); fl([-7.05, 7.05, -13.5, -8.2], 12.0, null);
  // atrium (z 2..10.2): basement / main / upper walkways + the two stairs
  fl([-12.65, 12.65, 2.0, 10.2], YB, 'conc', null, [[8.6, 10.6, 4.2, 7.0]]);
  ramp(10.6, 12.6, 4.2, 7.0, Y1, YM, 10, 'granite'); S.push({x0: 8.6, x1: 12.6, z0: 7.0, z1: 8.6, y: YM, k: 'granite', und: 'ceil'}); ramp(8.6, 10.6, 4.2, 7.0, YB, YM, 10, 'granite');
  wl(10.6, 12.65, 4.2, 8.6, YB, YM); wl(8.6, 10.6, 7.0, 8.6, YB, YM);
  fl([-12.65, 12.65, 2.0, 10.2], Y1, 'terrazzo', 'ceil', [[8.6, 12.65, 4.2, 8.6]]);
  rail(8.55, 8.65, 4.2, 8.6, Y1, 'glass'); rail(8.6, 12.65, 8.55, 8.65, Y1, 'glass'); rail(8.6, 10.6, 4.15, 4.25, Y1, 'glass');
  ramp(-12.6, -10.6, 4.6, 8.52, Y1, YL, 14, 'oakS'); S.push({x0: -12.6, x1: -8.6, z0: 8.52, z1: 10.1, y: YL, k: 'oakS', und: 'plaster'}); ramp(-10.6, -8.6, 4.6, 8.52, Y2, YL, 14, 'oakS');
  wl(-10.6, -8.6, 4.6, 10.1, Y1, Y1 + 2.2); wl(-12.6, -10.6, 8.52, 10.1, Y1, Y1 + 2.2);
  wl(-8.65, -8.55, 4.6, 10.1, YL + 0.1, Y2 + 1.05); RAILS.push([-8.65, -8.55, 4.6, 10.1, YL, 'glassS']); rail(-12.6, -8.6, 10.05, 10.15, YL, 'glass');
  fl([-12.65, 12.65, 2.0, 4.6], Y2, 'timber', 'ceilAc'); fl([7.6, 12.65, 4.6, 10.2], Y2, 'timber', 'ceilAc');
  rail(-8.4, 7.6, 4.55, 4.65, Y2, 'glass'); rail(-12.65, -10.6, 4.55, 4.65, Y2, 'glass'); rail(7.55, 7.65, 4.6, 10.2, Y2, 'glass'); rail(-12.65, 7.6, 10.15, 10.25, Y2, 'glass');
  fl([-13.0, 13.0, 2.0, 10.2], YR + 0.07, null);
  // 1979 wing (z 10.2..29.95), lift shaft cut out of every floor
  const AD = [-12.65, 12.65, 10.2, 29.95], SH = [SHAFT];
  fl(AD, YB, 'hallwood', null, SH); S.push({x0: -7.0, x1: 5.0, z0: 10.4, z1: 13.2, y: YB + 0.45, k: 'timber'});
  fl([-12.65, -1.0, 10.2, 29.95], Y1, 'kids', 'ceilAc'); fl([-1.0, 1.0, 10.2, 29.95], Y1, 'timber', 'ceilAc'); fl([1.0, 12.65, 10.2, 29.95], Y1, 'carpet', 'ceilAc', SH);
  fl(AD, Y2, 'carpet', 'ceilAc', SH); fl(AD, YR, 'deck', 'ceilAc', SH);
  fl([-1.5, 1.5, 29.9, 31.0], YB, 'paving'); fl([-7.0, 7.0, 30.3, 36.0], YB, 'paving');
  // lift: shaft walls + one door per landing (open only when the car is there)
  wl(10.0, 12.65, 10.35, 10.45, YB, YR + 3.0); wl(10.0, 12.65, 13.35, 13.45, YB, YR + 3.0);
  wl(9.95, 10.05, 10.4, 11.2, YB, YR + 3.0); wl(9.95, 10.05, 12.6, 13.4, YB, YR + 3.0);
  for (const k of ['B', '1', '2', 'R']) wl(9.95, 10.05, 11.2, 12.6, LV[k], LV[k] + 2.4, {lv: k});
  // basement: mechanical room partition (door at z -1.6..-0.4)
  wl(3.0, 3.2, -7.7, -1.6, YB, Y1 - 0.3); wl(3.0, 3.2, -0.4, 1.5, YB, Y1 - 0.3); wl(3.0, 6.55, -8.0, -7.7, YB, Y1 - 0.3);
  // front steps, landing and plaza
  fl([-9.0, 9.0, -21.0, -13.5], 0.0, null); ramp(-3.2, 3.2, -18.1, -14.1, 0.0, Y1, 10, 'granite'); fl([-3.2, 3.2, -14.1, -13.5], Y1, null);
  wl(-3.75, -3.2, -18.1, -13.5, 0, Y1 + 0.3); wl(3.2, 3.75, -18.1, -13.5, 0, Y1 + 0.3);
}
plan();

/* ---------- collision hooks ---------- */
function gHook(x, z, y) {
  if (!built) return null; const [lx, lz] = toL(x, z); if (lx < -16 || lx > 16 || lz < -22 || lz > 37) return null;
  const ly = y - Y0 + 0.65;
  if (lx > SHAFT[0] && lx < SHAFT[1] && lz > SHAFT[2] && lz < SHAFT[3]) return Y0 + (car.y <= ly ? car.y : YB);
  let best = -1e9, hit = false;
  for (const s of S) { if (lx < s.x0 || lx > s.x1 || lz < s.z0 || lz > s.z1) continue; let sy = s.y;
    if (s.ax) { const t = (lz - s.z0) / (s.z1 - s.z0); sy = s.ya + (s.yb - s.ya) * t; }
    if (sy <= ly && sy > best) { best = sy; hit = true; } }
  if (hit) return best + Y0; if (inFoot(lx, lz)) return Y0 + YB; return null;
}
const doorOpen = k => car.to === null && Math.abs(car.y - LV[k]) < 0.02;
function bHook(x, z, y) {
  if (!built) return false; const [lx, lz] = toL(x, z); if (lx < -16 || lx > 16 || lz < -22 || lz > 37) return false; const ly = y - Y0;
  for (const w of WL) { if (w.lv && doorOpen(w.lv)) continue;
    if (lx > w.x0 - 0.3 && lx < w.x1 + 0.3 && lz > w.z0 - 0.3 && lz < w.z1 + 0.3 && w.y1 > ly + 0.35 && w.y0 < ly + 1.7) return true; }
  return false;
}
function hooks() { W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); }
// grass tufts / generic houses stay off the site
W3D.keepOut = (W3D.keepOut || []).concat([[0, -7, 17], [0, 17, 17], [0, 31, 9]].map(([a, b, r]) => { const w = toW(a, b); return {x: w[0], z: w[1], r, name: 'Taunton Public Library'}; }));

/* ---------- textures ---------- */
function rnd(seed) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function noise(g, w, h, n, a, seed) { const r = rnd(seed || 5); for (let i = 0; i < n; i++) { const v = r() - 0.5; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * a + ')' : 'rgba(0,0,0,' + (-v * a) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
function tx(c, tw, th) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = QUEST ? 2 : 8; t.repeat.set(1 / tw, 1 / (th || tw)); return t; }
const TS = LITE || QUEST ? 256 : 512;
function ashlar(base, joint, cw, ch, seed, rust) { return cv(TS, TS, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, w * 26, 0.07, seed);
  const r = rnd(seed + 3); for (let j = 0; j < ch; j++) for (let i = -1; i < cw; i++) { const x = (i + (j % 2) * 0.5) * w / cw, y = j * h / ch; g.fillStyle = 'rgba(' + (r() > 0.5 ? '255,250,240,' : '90,80,60,') + (r() * 0.06) + ')'; g.fillRect(x, y, w / cw, h / ch); }
  g.strokeStyle = joint; g.lineWidth = Math.max(1, w / (rust ? 90 : 220));
  for (let j = 0; j <= ch; j++) { const y = j * h / ch; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let i = 0; i <= cw; i++) { const x = (i + (j % 2) * 0.5) * w / cw; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / ch); g.stroke(); } } }); }
function planks(base, n, seed, line) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const k = 0.86 + r() * 0.22; g.fillStyle = 'rgb(' + (base[0] * k | 0) + ',' + (base[1] * k | 0) + ',' + (base[2] * k | 0) + ')'; g.fillRect(0, i * h / n, w, h / n);
  g.fillStyle = line; g.fillRect(0, i * h / n, w, 1.5); g.fillRect(r() * w, i * h / n, 1.5, h / n); } noise(g, w, h, w * 25, 0.05, seed + 1); }); }
function solid(col, n, a, seed) { return cv(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); noise(g, w, h, n, a, seed); }); }
function grid(bg, line, k, lw) { return cv(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = lw; for (let i = 0; i <= k; i++) { g.beginPath(); g.moveTo(i * w / k, 0); g.lineTo(i * w / k, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / k); g.lineTo(w, i * h / k); g.stroke(); } }); }
function glass(top, bot, frame, extra) { return cv(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (extra) extra(g, w, h); g.fillStyle = frame; g.fillRect(0, 0, w, 7); g.fillRect(0, 0, 7, h); }); }
let TX = null;
function texes() { if (TX) return TX; TX = {};
  TX.stone = tx(ashlar('#d9d0bd', 'rgba(130,118,96,0.55)', 2, 4, 3), 2.4);
  TX.granite = tx(ashlar('#b3ab9e', 'rgba(60,55,48,0.8)', 2, 3, 7, true), 2.4);
  TX.brick = tx(cv(TS, TS, (g, w, h) => { const r = rnd(9); g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, w, h); const bw = w / 6, bh = h / 18;
    for (let j = 0; j < 18; j++) for (let i = -1; i < 7; i++) { const k = 0.8 + r() * 0.3, x = i * bw + (j % 2) * bw / 2; g.fillStyle = 'rgb(' + (150 * k | 0) + ',' + (68 * k | 0) + ',' + (50 * k | 0) + ')'; g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3); } noise(g, w, h, w * 20, 0.08, 4); }), 1.2);
  TX.copper = tx(cv(TS, TS, (g, w, h) => { g.fillStyle = '#7d9a8a'; g.fillRect(0, 0, w, h); noise(g, w, h, w * 40, 0.12, 11); g.fillStyle = 'rgba(40,60,52,0.45)'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4, 0, w / 90, h); }), 2);
  TX.winOld = tx(glass('#3d4f5c', '#1d262d', '#2a2622', (g, w, h) => { g.fillStyle = 'rgba(200,220,235,0.12)'; g.fillRect(0, 0, w * 0.45, h); }), 0.55, 0.55);
  TX.winIn = tx(glass('#f4f8fb', '#cfdde6', '#5a4a38'), 0.55, 0.55);
  TX.curtain = tx(glass('#5f7d92', '#2c4352', '#20262b', (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.09)'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.6, 0); g.lineTo(w, 0); g.lineTo(w * 0.4, h); g.fill(); }), 1.5, 1.6);
  TX.curtainIn = tx(glass('#eef6fb', '#c4d7e2', '#3a3f44', (g, w, h) => { g.fillStyle = 'rgba(120,150,110,0.25)'; g.fillRect(0, h * 0.7, w, h * 0.3); }), 1.5, 1.6);
  TX.oak = tx(planks([150, 100, 58], 8, 13, 'rgba(40,25,10,0.5)'), 1.6);
  TX.timber = tx(planks([214, 178, 132], 6, 17, 'rgba(80,55,30,0.35)'), 1.8);
  TX.deck = tx(planks([156, 120, 86], 10, 23, 'rgba(50,35,20,0.6)'), 1.5);
  TX.marble = tx(cv(TS, TS, (g, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#ece6da' : '#8d8a84'; g.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); } noise(g, w, h, w * 30, 0.08, 6); }), 1.2);
  TX.terrazzo = tx(cv(TS, TS, (g, w, h) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); const r = rnd(21); for (let i = 0; i < w * 6; i++) { g.fillStyle = ['#b7ad9d', '#7f8a8e', '#c9b38a', '#fff'][i % 4]; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } }), 2);
  TX.plaster = tx(solid('#efe5d0', 1200, 0.04, 9), 3); TX.paint = tx(solid('#e6e2da', 1000, 0.03, 8), 3); TX.conc = tx(solid('#a9a7a2', 4000, 0.1, 12), 3);
  TX.carpet = tx(solid('#56687a', 3000, 0.18, 14), 1); TX.metal = tx(solid('#9aa1a6', 300, 0.08, 19), 1);
  TX.kids = tx(cv(256, 256, (g, w, h) => { const C = ['#f2b33d', '#4fa3d9', '#7bc06b', '#e46b5d', '#9a7fd1', '#f4e3b0']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = C[(i * 3 + j * 2) % C.length]; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } noise(g, w, h, w * 20, 0.12, 15); }), 4);
  TX.ceilAc = tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,170,130,0.28)'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4, 0, w / 14, h); }), 1.6);
  TX.coffer = tx(cv(256, 256, (g, w, h) => { g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, h); const m = w * 0.14; g.fillStyle = '#cdb88e'; g.fillRect(m, m, w - 2 * m, h - 2 * m); g.fillStyle = '#efe4cc'; g.fillRect(m * 1.6, m * 1.6, w - 3.2 * m, h - 3.2 * m);
    g.strokeStyle = '#b08d4a'; g.lineWidth = 3; g.strokeRect(m * 1.6, m * 1.6, w - 3.2 * m, h - 3.2 * m); g.fillStyle = '#b8955a'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.07, 0, 7); g.fill(); }), 1.3);
  TX.books = (() => { const t = new THREE.CanvasTexture(cv(256, 512, (g, w, h) => { const r = rnd(31); g.fillStyle = '#5b3a20'; g.fillRect(0, 0, w, h); const C = ['#7a1f1f', '#1f3b6b', '#2f5d3a', '#8a6a2a', '#4a2a4f', '#2d2d2d', '#9b4a1c', '#c9b98f', '#3f5f75'];
    for (let s = 0; s < 5; s++) { const y0 = s * h / 5 + 8, y1 = (s + 1) * h / 5 - 6; let x = 6; while (x < w - 6) { const bw = 6 + r() * 12, bh = (y1 - y0) * (0.72 + r() * 0.26); g.fillStyle = C[(r() * C.length) | 0]; g.fillRect(x, y1 - bh, bw - 1, bh); g.fillStyle = 'rgba(230,200,120,0.6)'; g.fillRect(x + 1, y1 - bh + 6, bw - 3, 2); x += bw; }
      g.fillStyle = '#6b4627'; g.fillRect(0, (s + 1) * h / 5 - 6, w, 8); } g.fillStyle = '#4e321b'; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); })); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  TX.paving = tx(grid('#c3bdb1', 'rgba(90,85,75,0.45)', 4, 2), 2.4);
  TX.lawn = tx(cv(TS, TS, (g, w, h) => { g.fillStyle = '#5f7f3e'; g.fillRect(0, 0, w, h); const r = rnd(27); for (let i = 0; i < w * 30; i++) { g.fillStyle = r() > 0.5 ? 'rgba(130,160,80,0.35)' : 'rgba(40,60,25,0.35)'; g.fillRect(r() * w, r() * h, 1, 2 + r() * 3); } }), 3);
  TX.leaf = tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#3f6b2e'; g.fillRect(0, 0, w, h); const r = rnd(29); for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(110,150,60,0.6)' : 'rgba(25,45,20,0.6)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); } }), 2);
  TX.peg = tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#c8a477'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b5233'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 2, 0, 7); g.fill(); } }), 0.6);
  TX.pv = tx(grid('#16233d', '#7f8ea8', 4, 1), 1);
  TX.bronzeRail = (() => { const t = new THREE.CanvasTexture(cv(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#5a4526'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 10, w, 10); for (let i = 0; i < 4; i++) { const x = i * 32 + 12; g.fillRect(x, 0, 7, h); g.beginPath(); g.ellipse(x + 3.5, h * 0.55, 7, 14, 0, 0, 7); g.fill(); } }));
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.5, 1); return t; })();
  TX.balus = (() => { const t = new THREE.CanvasTexture(cv(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d9d0bd'; g.beginPath(); const c = w / 2;
    g.moveTo(c - 18, h); g.lineTo(c + 18, h); g.lineTo(c + 14, h * 0.86); g.quadraticCurveTo(c + 40, h * 0.62, c + 16, h * 0.34); g.lineTo(c + 12, h * 0.2); g.lineTo(c + 18, h * 0.08); g.lineTo(c + 18, 0);
    g.lineTo(c - 18, 0); g.lineTo(c - 18, h * 0.08); g.lineTo(c - 12, h * 0.2); g.lineTo(c - 16, h * 0.34); g.quadraticCurveTo(c - 40, h * 0.62, c - 14, h * 0.86); g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,108,88,0.35)'; g.fillRect(c + 6, 0, 10, h); }));
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  return TX; }

/* ---------- labels: one atlas of signs + the engraved frieze ---------- */
const SIGNS = [['TAUNTON PUBLIC LIBRARY', '#173d2c', '#f0d27a'], ['READING ROOM  \u00b7  CIRCULATION', '#3a2a18', '#f2dfae'], ["CHILDREN'S ROOM", '#2f6db3', '#ffffff'], ['TEEN & TECH MAKERSPACE', '#202a33', '#7fe3ff'],
  ['COMMUNITY MEETING HALL', '#3a2a18', '#f2dfae'], ['LOCAL HISTORY ARCHIVES', '#3a2a18', '#f2dfae'], ['MECHANICAL  \u00b7  HVAC', '#c9c9c9', '#222222'], ['QUIET STUDY', '#202a33', '#ffffff'],
  ['ROOF TERRACE', '#2f5d3a', '#ffffff'], ['B  Archives \u00b7 Hall    1  Reading \u00b7 Children    2  Gallery \u00b7 Makerspace    R  Roof', '#202a33', '#ffffff'], ['LIFT', '#202a33', '#ffffff'],
  ['PUBLIC LIBRARY', '#d6ccb6', '#4a4030'], ['OPEN FREE TO ALL', '#d6ccb6', '#4a4030'], ['WELCOME  \u00b7  COMMUNITY HALL', '#0d2238', '#9fe3ff'], ['COLLECTION  \u00b7  LOUNGE', '#202a33', '#ffffff'], ['GALLERY', '#3a2a18', '#f2dfae']];
let ATLAS = null, INSCR = null;
function atlas() { if (ATLAS) return ATLAS; const serif = {0: 1, 1: 1, 4: 1, 5: 1, 11: 1, 12: 1, 15: 1}; const c = cv(1024, 2048, (g, w, h) => { SIGNS.forEach(([t, bg, fg], i) => { const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, w, 128); g.fillStyle = fg;
  const f = i === 9 ? 34 : i === 11 || i === 12 ? 70 : 62; g.font = (i === 11 || i === 12 ? '' : 'bold ') + f + 'px ' + (serif[i] ? 'Georgia, serif' : 'system-ui, sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, y + 66, w - 30);
  if (i === 0) { g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(8, y + 8, w - 16, 112); } }); });
  ATLAS = new THREE.CanvasTexture(c); ATLAS.colorSpace = THREE.SRGBColorSpace; ATLAS.anisotropy = 4; return ATLAS; }
function inscr() { if (INSCR) return INSCR; const c = cv(2048, 128, (g, w, h) => { g.fillStyle = '#d6cdb9'; g.fillRect(0, 0, w, h); g.fillStyle = '#6d6250'; g.font = '84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('B I B L I O T H E C A   \u00b7   F O N S   \u00b7   E R V D I T I O N I S', w / 2, h / 2 + 4, w - 40); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 2, w, 2); });
  INSCR = new THREE.CanvasTexture(c); INSCR.colorSpace = THREE.SRGBColorSpace; INSCR.anisotropy = 4; return INSCR; }
function mural() { return new THREE.CanvasTexture(cv(1024, 256, (g, w, h) => { const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#9fd3f0'); sk.addColorStop(1, '#e8f6ff'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(860, 60, 34, 0, 7); g.fill(); const hill = (y, a, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 140 + a) * 22); g.lineTo(w, h); g.fill(); };
  hill(150, 0, '#8cc66a'); hill(185, 2, '#5fae54'); g.fillStyle = '#4fa3d9'; g.beginPath(); g.moveTo(0, 232); g.bezierCurveTo(300, 200, 600, 256, w, 214); g.lineTo(w, 238); g.bezierCurveTo(600, 256, 300, 226, 0, 250); g.fill();
  for (let i = 0; i < 9; i++) { const x = 60 + i * 110; g.fillStyle = '#6b4a2a'; g.fillRect(x, 150, 8, 40); g.fillStyle = ['#2f7d3a', '#e08a2e', '#3b8f45'][i % 3]; g.beginPath(); g.arc(x + 4, 140, 26, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; [[200, 50], [420, 36], [620, 64]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 16, 0, 7); g.arc(x + 20, y - 6, 18, 0, 7); g.arc(x + 40, y, 15, 0, 7); g.fill(); }); })); }
function laylight() { return new THREE.CanvasTexture(cv(512, 512, (g, w, h) => { const c = w / 2; g.fillStyle = '#f6e7b6'; g.fillRect(0, 0, w, h);
  for (let r = 6; r > 0; r--) { g.fillStyle = r % 2 ? '#f1d98a' : '#fbf3d6'; g.beginPath(); g.arc(c, c, r * c / 6, 0, 7); g.fill(); }
  g.strokeStyle = '#8a6a2e'; g.lineWidth = 5; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.17, c + Math.sin(a) * c * 0.17); g.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); }
  for (let r = 1; r <= 6; r++) { g.beginPath(); g.arc(c, c, r * c / 6, 0, 7); g.stroke(); } g.fillStyle = '#c99a3a'; g.beginPath(); g.arc(c, c, c * 0.15, 0, 7); g.fill(); })); }
function screenTex() { return new THREE.CanvasTexture(cv(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d2a44'); gr.addColorStop(1, '#1b5a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9fe3ff'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Taunton Public Library', w / 2, 100); g.font = '24px system-ui, sans-serif'; g.fillStyle = '#e8f6ff'; g.fillText('Community Meeting Hall', w / 2, 150); })); }

/* ---------- geometry bag (local frame, one mesh per material) ---------- */
const WHITE = [1, 1, 1];
function Bag() { this.b = {}; }
Bag.prototype.g = function (k) { return this.b[k] || (this.b[k] = {p: [], n: [], u: [], c: []}); };
Bag.prototype.tri = function (k, a, b, c, n, ua, ub, uc, col) { const g = this.g(k), cc = col || WHITE; for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { g.p.push(p[0], p[1], p[2]); g.n.push(n[0], n[1], n[2]); g.u.push(u[0], u[1]); g.c.push(cc[0], cc[1], cc[2]); } };
function puv(p, n) { const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]); if (ay >= ax && ay >= az) return [p[0], -p[2]]; if (ax >= az) return [n[0] > 0 ? -p[2] : p[2], p[1]]; return [n[2] > 0 ? p[0] : -p[0], p[1]]; }
Bag.prototype.quad = function (k, a, b, c, d, n, uv, col) { if (!uv) uv = [a, b, c, d].map(p => puv(p, n)); this.tri(k, a, b, c, n, uv[0], uv[1], uv[2], col); this.tri(k, a, c, d, n, uv[0], uv[2], uv[3], col); };
Bag.prototype.box = function (k, x0, x1, y0, y1, z0, z1, skip, col) { skip = skip || '';
  if (skip.indexOf('s') < 0) this.quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], null, col);
  if (skip.indexOf('n') < 0) this.quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], null, col);
  if (skip.indexOf('e') < 0) this.quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], null, col);
  if (skip.indexOf('w') < 0) this.quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], null, col);
  if (skip.indexOf('t') < 0) this.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], null, col);
  if (skip.indexOf('b') < 0) this.quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], null, col); };
Bag.prototype.cyl = function (k, x, z, r, y0, y1, seg, col) { const C = 2 * Math.PI * r / seg; for (let i = 0; i < seg; i++) { const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, am = (a0 + a1) / 2;
  this.quad(k, [x + r * Math.cos(a1), y0, z + r * Math.sin(a1)], [x + r * Math.cos(a0), y0, z + r * Math.sin(a0)], [x + r * Math.cos(a0), y1, z + r * Math.sin(a0)], [x + r * Math.cos(a1), y1, z + r * Math.sin(a1)], [Math.cos(am), 0, Math.sin(am)], [[(i + 1) * C, y0], [i * C, y0], [i * C, y1], [(i + 1) * C, y1]], col); } };
Bag.prototype.disc = function (k, x, z, r, y, seg, down, col) { const u = a => [0.5 + 0.5 * Math.cos(a), 0.5 - 0.5 * Math.sin(a)]; for (let i = 0; i < seg; i++) { const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, p0 = [x + r * Math.cos(a0), y, z + r * Math.sin(a0)], p1 = [x + r * Math.cos(a1), y, z + r * Math.sin(a1)];
  if (down) this.tri(k, [x, y, z], p0, p1, [0, -1, 0], [0.5, 0.5], u(a0), u(a1), col); else this.tri(k, [x, y, z], p1, p0, [0, 1, 0], [0.5, 0.5], u(a1), u(a0), col); } };
Bag.prototype.geo = function (k, geo, x, y, z, sx, sy, sz, col) { const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i += 3) { const pts = [0, 1, 2].map(j => [x + P.getX(i + j) * sx, y + P.getY(i + j) * sy, z + P.getZ(i + j) * sz]); const n = [N.getX(i), N.getY(i), N.getZ(i)];
    this.tri(k, pts[0], pts[1], pts[2], n, [pts[0][0] + pts[0][2], pts[0][1]], [pts[1][0] + pts[1][2], pts[1][1]], [pts[2][0] + pts[2][2], pts[2][1]], col); } };
Bag.prototype.flush = function (grp, M, name) { let n = 0; for (const k in this.b) { const d = this.b[k]; if (!d.p.length || !M[k]) continue; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
  if (M[k].vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, M[k]); m.name = name + '-' + k; m.matrixAutoUpdate = false; m.updateMatrix(); grp.add(m); n += d.p.length / 9; } return n; };
// facade frame: point(u, v, off) = o + r*u + n*off, y = v; quads CCW seen from the n side
function face(ox, oz, nx, nz) { return {ox, oz, nx, nz, rx: nz, rz: -nx}; }
const fp = (F, u, v, o) => [F.ox + F.rx * u + F.nx * o, v, F.oz + F.rz * u + F.nz * o];
function fq(B, k, F, u0, u1, v0, v1, o, uv, col) { B.quad(k, fp(F, u0, v0, o), fp(F, u1, v0, o), fp(F, u1, v1, o), fp(F, u0, v1, o), [F.nx, 0, F.nz], uv || [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col); }
function fbox(B, k, F, u0, u1, v0, v1, o0, o1) { const a = fp(F, u0, 0, o0), b = fp(F, u1, 0, o1); B.box(k, Math.min(a[0], b[0]), Math.max(a[0], b[0]), v0, v1, Math.min(a[2], b[2]), Math.max(a[2], b[2])); }
function fan(B, k, F, cu, vs, R, o, seg) { const n = [F.nx, 0, F.nz]; for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI;
  const p0 = [cu + R * Math.cos(a0), vs + R * Math.sin(a0)], p1 = [cu + R * Math.cos(a1), vs + R * Math.sin(a1)]; B.tri(k, fp(F, cu, vs, o), fp(F, p0[0], p0[1], o), fp(F, p1[0], p1[1], o), n, [cu, vs], p0, p1); } }
function ring(B, k, F, cu, vs, R0, R1, o, seg) { const n = [F.nx, 0, F.nz]; for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
  B.quad(k, fp(F, cu + R0 * c0, vs + R0 * s0, o), fp(F, cu + R1 * c0, vs + R1 * s0, o), fp(F, cu + R1 * c1, vs + R1 * s1, o), fp(F, cu + R0 * c1, vs + R0 * s1, o), n); } }
// a window on both faces of a wall: outer glass + stone surround, inner bright glass
function win(Bo, Bi, Fo, Fi, cu, w, v0, v1, arch, kO, kI, frame, oo) { const hw = w / 2, vs = arch ? v1 - hw : v1; oo = oo || 0.02;
  fq(Bo, kO, Fo, cu - hw, cu + hw, v0, vs, oo); if (arch) fan(Bo, kO, Fo, cu, vs, hw, oo, 10);
  fq(Bi, kI, Fi, -cu - hw, -cu + hw, v0, vs, 0.02); if (arch) fan(Bi, kI, Fi, -cu, vs, hw, 0.02, 10);
  if (!frame) return; const f = 0.2;
  const fo = oo > 0.05 ? oo + 0.02 : 0.07; fbox(Bo, frame, Fo, cu - hw - f, cu - hw, v0, vs, 0, fo); fbox(Bo, frame, Fo, cu + hw, cu + hw + f, v0, vs, 0, fo); fbox(Bo, frame, Fo, cu - hw - f - 0.1, cu + hw + f + 0.1, v0 - 0.18, v0, 0, fo + 0.07);
  if (arch) { ring(Bo, frame, Fo, cu, vs, hw, hw + f, fo, 10); fbox(Bo, frame, Fo, cu - 0.16, cu + 0.16, v1 - 0.05, v1 + 0.3, 0, 0.12); } else fbox(Bo, frame, Fo, cu - hw - f, cu + hw + f, v1, v1 + 0.22, 0, 0.1); }

/* ---------- materials ---------- */
let M = null;
function clip(m) { if (W3D.realEarth && W3D.realEarth.clipOurs) W3D.realEarth.clipOurs(m); return m; }
function mats() { if (M) return M; const T = texes(); M = {};
  const L = (map, o) => { o = o || {}; const m = new THREE.MeshLambertMaterial({map: map || null, color: o.c !== undefined ? o.c : 0xffffff, side: o.side || THREE.DoubleSide, transparent: !!o.tr, opacity: o.op !== undefined ? o.op : 1, depthWrite: o.dw !== false, alphaTest: o.at || 0, vertexColors: !!o.vc});
    if (o.em) { m.emissive = new THREE.Color(o.emc || 0xffffff).multiplyScalar(o.em); if (map) m.emissiveMap = map; } return clip(m); };
  const sc = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
  Object.assign(M, {stone: L(T.stone, {em: 0.06}), granite: L(T.granite), brick: L(T.brick), copper: L(T.copper), winOld: L(T.winOld), curtain: L(T.curtain),
    winIn: L(T.winIn, {em: 0.75}), curtainIn: L(T.curtainIn, {em: 0.75}), trim: L(null, {c: 0x3b3227}), steel: L(null, {c: 0x3a4046}), white: L(null, {c: 0xf2f2ee}),
    lawn: L(T.lawn), paving: L(T.paving), leaf: L(T.leaf), bark: L(null, {c: 0x5a4632}), lamp: L(null, {c: 0xfff3d0, em: 1.0, emc: 0xfff0c8}),
    oak: L(T.oak, {em: 0.22}), oakS: L(T.oak, {em: 0.22}), oakU: L(T.oak, {em: 0.18}), marble: L(T.marble, {em: 0.22}), terrazzo: L(T.terrazzo, {em: 0.25}), plaster: L(T.plaster, {em: 0.3}), paint: L(T.paint, {em: 0.3}),
    conc: L(T.conc, {em: 0.25}), carpet: L(T.carpet, {em: 0.25}), kids: L(T.kids, {em: 0.25}), timber: L(T.timber, {em: 0.25}), hallwood: L(T.oak, {em: 0.25}), ceil: L(T.paint, {em: 0.45}), ceilAc: L(T.ceilAc, {em: 0.45}),
    coffer: L(T.coffer, {em: 0.4}), deck: L(T.deck), books: L(T.books, {em: 0.22}), metal: L(T.metal, {em: 0.2}), peg: L(T.peg, {em: 0.25}), pv: L(T.pv),
    col: L(null, {vc: true, em: 0.2}), glassRail: L(null, {c: 0xbfe3ef, tr: true, op: 0.28, dw: false}), glassInt: L(null, {c: 0xcfe9f2, tr: true, op: 0.22, dw: false}),
    bronze: L(T.bronzeRail, {at: 0.4}), balus: L(T.balus, {at: 0.5}), screen: L(sc(screenTex()), {em: 1.0}), lay: L(sc(laylight()), {em: 0.95}), mural: L(sc(mural()), {em: 0.35}),
    signs: L(atlas(), {em: 0.55}), inscr: L(inscr(), {em: 0.06}), lightStrip: L(null, {c: 0xffffff, em: 1.0})});
  M.lay.map.wrapS = M.lay.map.wrapT = THREE.RepeatWrapping;
  return M; }
function sign(B, F, i, cu, v, w, h, o) { const r0 = 1 - (i + 1) / 16, r1 = 1 - i / 16; fq(B, 'signs', F, cu - w / 2, cu + w / 2, v, v + h, o || 0.03, [[0, r0], [1, r0], [1, r1], [0, r1]]); }

/* ---------- exterior ---------- */
const SPH = () => new THREE.SphereGeometry(1, 10, 8);
function buildExt() {
  const B = new Bag(), Bi = new Bag();   // Bi: inner faces of the outer walls (windows read from inside too)
  WALLBOX.forEach(([k, x0, x1, y0, y1, z0, z1]) => B.box(k, x0, x1, y0, y1, z0, z1));
  const Fp = face(0, -13.5, 0, -1), Fpi = face(0, -13.0, 0, 1), Fw = face(0, -8.2, 0, -1), Fwi = face(0, -7.7, 0, 1);
  const Fe = face(13.6, 0, 1, 0), Fei = face(13.1, 0, -1, 0), Fx = face(-13.6, 0, -1, 0), Fxi = face(-13.1, 0, 1, 0);
  // granite base (rusticated) up to the main floor, proud of the walls
  const base = (F, u0, u1) => fbox(B, 'granite', F, u0, u1, -1.2, Y1 + 0.05, 0, 0.08);
  base(Fp, -7.13, 7.13); base(Fw, -13.68, -7.05); base(Fw, 7.05, 13.68); base(Fe, -2.0, 8.28); base(Fx, -8.28, 2.0);
  base(face(7.05, 0, 1, 0), 8.2, 13.5); base(face(-7.05, 0, -1, 0), -13.5, -8.2);
  // wings: square window below, arched above, basement lights
  for (const x of [-10.35, 10.35]) { const u = -x;
    win(B, Bi, Fw, Fwi, u, 1.7, Y1 + 2.3, Y1 + 4.0, false, 'winOld', 'winIn', 'stone'); win(B, Bi, Fw, Fwi, u, 2.4, Y1 + 4.6, Y1 + 7.8, true, 'winOld', 'winIn', 'stone');
    win(B, Bi, Fw, Fwi, u, 1.4, 0.25, 1.2, false, 'winOld', 'winIn', null, 0.1); }
  for (const z of [-5.4, -1.0]) for (const [F, Fi, u] of [[Fe, Fei, -z], [Fx, Fxi, z]]) {
    win(B, Bi, F, Fi, u, 1.6, Y1 + 2.3, Y1 + 4.0, false, 'winOld', 'winIn', 'stone'); win(B, Bi, F, Fi, u, 2.2, Y1 + 5.0, Y1 + 7.9, true, 'winOld', 'winIn', 'stone'); win(B, Bi, F, Fi, u, 1.3, 0.25, 1.2, false, 'winOld', 'winIn', null, 0.1); }
  // pavilion: engaged Corinthian columns, arched entry with broken pediment + cartouche, side bays
  for (const x of [-6.4, -2.65, 2.65, 6.4]) { B.cyl('stone', x, -13.5, 0.42, Y1 + 0.35, Y1 + 7.0, 14); B.box('stone', x - 0.55, x + 0.55, Y1, Y1 + 0.35, -14.05, -12.95);
    B.cyl('stone', x, -13.5, 0.5, Y1 + 6.65, Y1 + 7.0, 14); B.box('stone', x - 0.62, x + 0.62, Y1 + 7.0, Y1 + 7.5, -14.1, -13.0); }
  fq(B, 'winOld', Fp, -2.0, 2.0, Y1 + 3.4, Y1 + 5.6, 0.02); fan(B, 'winOld', Fp, 0, Y1 + 5.6, 2.0, 0.02, 14); ring(B, 'stone', Fp, 0, Y1 + 5.6, 2.0, 2.3, 0.08, 14);
  fq(Bi, 'winIn', Fpi, -2.0, 2.0, Y1 + 3.6, Y1 + 5.6, 0.02); fan(Bi, 'winIn', Fpi, 0, Y1 + 5.6, 2.0, 0.02, 14);
  fbox(B, 'stone', Fp, -1.75, -1.2, Y1, Y1 + 3.6, 0, 0.16); fbox(B, 'stone', Fp, 1.2, 1.75, Y1, Y1 + 3.6, 0, 0.16); fbox(B, 'stone', Fp, -1.95, 1.95, Y1 + 3.4, Y1 + 3.75, 0, 0.22);
  sign(B, Fp, 11, 0, Y1 + 3.43, 2.2, 0.3, 0.23);
  fbox(B, 'stone', Fp, -1.95, -0.35, Y1 + 3.75, Y1 + 4.05, 0, 0.26); fbox(B, 'stone', Fp, 0.35, 1.95, Y1 + 3.75, Y1 + 4.05, 0, 0.26);
  fbox(B, 'stone', Fp, -1.7, -0.5, Y1 + 4.05, Y1 + 4.3, 0, 0.24); fbox(B, 'stone', Fp, 0.5, 1.7, Y1 + 4.05, Y1 + 4.3, 0, 0.24);
  { const c = fp(Fp, 0, 0, 0.25); B.geo('stone', SPH(), c[0], Y1 + 4.4, c[2], 0.32, 0.45, 0.2); }
  sign(B, Fp, 12, 0, Y1 + 2.7, 2.3, 0.26, 0.03); B.box('trim', -1.2, 1.2, Y1 + 2.55, Y1 + 2.65, -13.3, -13.2);
  for (const u of [-4.5, 4.5]) { win(B, Bi, Fp, Fpi, u, 1.0, Y1 + 0.9, Y1 + 3.0, true, 'winOld', 'winIn', 'stone'); win(B, Bi, Fp, Fpi, u, 1.0, Y1 + 4.4, Y1 + 5.9, false, 'winOld', 'winIn', 'stone'); }
  // pavilion entablature: architrave, inscribed frieze, dentilled cornice, attic
  B.box('stone', -7.25, 7.25, Y1 + 7.5, Y1 + 7.9, -13.75, -8.2); B.box('stone', -7.15, 7.15, Y1 + 7.9, Y1 + 8.9, -13.62, -8.2);
  fq(B, 'inscr', Fp, -6.6, 6.6, Y1 + 7.98, Y1 + 8.82, 0.13, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  B.box('stone', -7.6, 7.6, Y1 + 8.9, Y1 + 9.15, -14.0, -8.2); for (let x = -7.45; x <= 7.46; x += 0.3) B.box('stone', x - 0.07, x + 0.07, Y1 + 9.15, Y1 + 9.3, -14.05, -13.9);
  B.box('stone', -7.75, 7.75, Y1 + 9.3, Y1 + 9.6, -14.15, -8.2); B.box('stone', -6.95, 6.95, Y1 + 9.6, PT - 0.15, -13.4, -8.2); B.box('stone', -7.1, 7.1, PT - 0.15, PT, -13.55, -8.2);
  B.box('copper', -6.9, 6.9, PT, PT + 0.02, -13.35, -8.2, 'b');
  // wings + sides: cornice band with dentils, parapet cap
  const corn = (x0, x1, z0, z1) => { B.box('stone', x0, x1, Y1 + 7.5, Y1 + 7.8, z0, z1); B.box('stone', x0 - 0.1, x1 + 0.1, Y1 + 7.95, Y1 + 8.25, z0 - 0.1, z1 + 0.1); };
  corn(-13.95, -7.05, -8.55, -7.7); corn(7.05, 13.95, -8.55, -7.7); corn(-13.95, -13.1, -8.55, 2.0); corn(13.1, 13.95, -8.55, 2.0);
  for (let x = 7.3; x < 13.9; x += 0.3) for (const s of [-1, 1]) B.box('stone', s * x - 0.07, s * x + 0.07, Y1 + 7.8, Y1 + 7.95, -8.62, -8.48);
  B.box('stone', -13.75, 13.75, EV - 0.1, EV + 0.05, -8.35, 2.0, 'b');
  // copper truncated hip roof + glass laylight lantern
  { const y0 = EV + 0.05, y1 = 11.9, a = [-13.3, -7.9], b = [13.3, -7.9], c = [13.3, 1.7], d = [-13.3, 1.7], A = [-10.3, -4.9], Bq = [10.3, -4.9], C = [10.3, -1.3], D = [-10.3, -1.3];
    const sl = (p, q, r, s) => B.quad('copper', [p[0], y0, p[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], [0, 1, 0]);
    sl(b, a, A, Bq); sl(c, b, Bq, C); sl(d, c, C, D); sl(a, d, D, A); B.box('copper', -10.3, 10.3, y1 - 0.02, y1, -4.9, -1.3, 'b');
    B.box('winOld', -4.0, 4.0, y1, y1 + 0.55, -4.6, -1.6, 'b'); B.box('steel', -4.1, 4.1, y1 + 0.55, y1 + 0.62, -4.7, -1.5); }
  // rear wing, re-faced as one classical Indiana limestone building (Rev 2: Ross stack-wing rhythm). Rusticated granite base
  // (~3.4 m), 6 bays per long side between flat pilasters, 3 grouped tall windows per bay above and one arched opening in the
  // base, entablature on the same line as the 1904 cornice, attic + stone balustrade hiding the roof terrace and PV.
  const CB = Y1 + 7.5, CT = Y1 + 8.25, AT = YR + 0.05, BT = 11.9;   // architrave, cornice top, attic top, balustrade top
  const PIL = (F, u, v0, v1) => { fbox(B, 'stone', F, u - 0.36, u + 0.36, v0, v1, 0, 0.12); fbox(B, 'stone', F, u - 0.46, u + 0.46, v0 - 0.25, v0, 0, 0.18); fbox(B, 'stone', F, u - 0.48, u + 0.48, v1, v1 + 0.35, 0, 0.2); };
  const BAL = (F, u0, u1, o) => { fq(B, 'balus', F, u0, u1, AT + 0.15, BT - 0.15, o || 0.05, [[u0 / 0.5, 0], [u1 / 0.5, 0], [u1 / 0.5, 1], [u0 / 0.5, 1]]); };
  const ENT = (F, u0, u1, o) => { fbox(B, 'stone', F, u0, u1, CB, CB + 0.3, 0, (o || 0) + 0.1); fbox(B, 'stone', F, u0 - 0.1, u1 + 0.1, CT - 0.3, CT, 0, (o || 0) + 0.35);
    for (let u = u0 + 0.15; u < u1 - 0.1; u += 0.3) fbox(B, 'stone', F, u - 0.07, u + 0.07, CT - 0.45, CT - 0.3, 0, (o || 0) + 0.22);
    fbox(B, 'stone', F, u0, u1, AT, AT + 0.15, 0, (o || 0) + 0.12); fbox(B, 'stone', F, u0, u1, BT - 0.15, BT, 0, (o || 0) + 0.06);
    for (let u = u0 + 2.2; u < u1 - 1; u += 2.4) fbox(B, 'stone', F, u - 0.2, u + 0.2, AT + 0.15, BT - 0.15, 0, (o || 0) + 0.06); BAL(F, u0, u1, (o || 0) + 0.03); };
  const BAY = 28.3 / 6;
  for (const s of [-1, 1]) { const x0 = s > 0 ? 12.65 : -13.0, x1 = s > 0 ? 13.0 : -12.65, F = face(s * 13.0, 0, s, 0), Fi = face(s * 12.65, 0, -s, 0), uz = z => s > 0 ? -z : z;
    B.box('stone', x0, x1, YB - 0.4, AT, 2.0, 30.3);
    const ua = Math.min(uz(2.0), uz(30.3)), ub = Math.max(uz(2.0), uz(30.3));
    fbox(B, 'granite', F, ua - 0.08, ub + 0.08, YB - 0.4, Y1 + 0.05, 0, 0.08); fbox(B, 'granite', F, ua - 0.1, ub + 0.1, Y1 + 0.05, Y1 + 0.3, 0, 0.14);
    for (let k = 0; k <= 6; k++) PIL(F, uz(2.0 + k * BAY) + (k === 0 ? -s * 0.0 : 0), Y1 + 0.55, CB - 0.35);
    for (let k = 0; k < 6; k++) { const zc = 2.0 + (k + 0.5) * BAY, u = uz(zc), blind = s > 0 && zc > 9.5 && zc < 14.5;
      win(B, Bi, F, Fi, u, 1.5, YB + 0.5, Y1 - 0.15, true, 'winOld', 'winIn', 'granite', 0.1);
      if (blind) { fbox(B, 'stone', F, u - 1.7, u + 1.7, Y1 + 0.8, Y2 + 2.5, 0, 0.05); continue; }
      for (const du of [-1.25, 0, 1.25]) { win(B, Bi, F, Fi, u + du, 0.95, Y1 + 0.8, Y1 + 3.9, false, 'winOld', 'winIn', null); win(B, Bi, F, Fi, u + du, 0.95, Y2 + 0.4, Y2 + 2.5, false, 'winOld', 'winIn', null); }
      fbox(B, 'stone', F, u - 1.95, u + 1.95, Y1 + 0.62, Y1 + 0.8, 0, 0.12); fbox(B, 'stone', F, u - 1.85, u + 1.85, Y1 + 3.9, Y1 + 4.15, 0, 0.1);
      fq(B, 'stone', F, u - 1.8, u + 1.8, Y1 + 4.15, Y2 + 0.4, 0.06); fbox(B, 'stone', F, u - 1.85, u + 1.85, Y2 + 2.5, Y2 + 2.75, 0, 0.12);
      for (const du of [-0.625, 0.625]) fbox(B, 'stone', F, u + du - 0.15, u + du + 0.15, Y1 + 0.8, Y2 + 2.5, 0, 0.07); }
    ENT(F, ua, ub); }
  // rear (south) elevation: plain ashlar side bays + projecting 3-bay centre pavilion (45 ft) on the entrance axis, with a pediment
  const Fr = face(0, 30.3, 0, 1), Fri = face(0, 29.95, 0, -1), Fp2 = face(0, 30.9, 0, 1);
  B.box('stone', -13.0, 13.0, YB - 0.4, AT, 29.95, 30.3); B.box('stone', -6.85, 6.85, YB - 0.4, CT, 30.3, 30.9);
  fbox(B, 'granite', Fr, -13.08, -6.85, YB - 0.4, Y1 + 0.05, 0, 0.08); fbox(B, 'granite', Fr, 6.85, 13.08, YB - 0.4, Y1 + 0.05, 0, 0.08);
  fbox(B, 'granite', Fp2, -6.93, -1.5, YB - 0.4, Y1 + 0.05, 0, 0.08); fbox(B, 'granite', Fp2, 1.5, 6.93, YB - 0.4, Y1 + 0.05, 0, 0.08); fbox(B, 'granite', Fp2, -1.5, 1.5, YB + 3.25, Y1 + 0.05, 0, 0.08);
  B.box('granite', -6.93, -6.85, YB - 0.4, Y1 + 0.05, 30.3, 30.98); B.box('granite', 6.85, 6.93, YB - 0.4, Y1 + 0.05, 30.3, 30.98);
  fq(B, 'winOld', Fp2, -1.5, 1.5, YB, YB + 2.6, 0.09); fq(B, 'winOld', Fp2, -1.5, 1.5, YB + 2.6, YB + 2.65, 0.09); fan(B, 'winOld', Fp2, 0, YB + 2.6, 1.5, 0.09, 12); ring(B, 'granite', Fp2, 0, YB + 2.6, 1.5, 1.9, 0.14, 12);
  fbox(B, 'granite', Fp2, -0.22, 0.22, YB + 3.9, YB + 4.5, 0, 0.22);
  for (const u of [-9.9, 9.9]) { win(B, Bi, Fr, Fri, u, 1.6, Y1 + 0.9, Y1 + 3.6, false, 'winOld', 'winIn', 'stone'); win(B, Bi, Fr, Fri, u, 1.6, Y2 + 0.4, Y2 + 2.5, false, 'winOld', 'winIn', 'stone'); win(B, Bi, Fr, Fri, u, 1.5, YB + 0.5, Y1 - 0.15, true, 'winOld', 'winIn', 'granite', 0.1); }
  for (const u of [-4.45, 4.45]) { win(B, Bi, Fp2, Fri, u, 1.4, Y1 + 0.9, Y1 + 3.6, false, 'winOld', 'winIn', 'stone'); win(B, Bi, Fp2, Fri, u, 1.4, Y2 + 0.4, Y2 + 2.5, false, 'winOld', 'winIn', 'stone'); win(B, Bi, Fp2, Fri, u, 1.3, YB + 0.5, Y1 - 0.15, true, 'winOld', 'winIn', 'granite', 0.1); }
  win(B, Bi, Fp2, Fri, 0, 2.0, Y1 + 0.7, Y1 + 4.0, true, 'winOld', 'winIn', 'stone'); win(B, Bi, Fp2, Fri, 0, 2.0, Y2 + 0.4, Y2 + 2.5, false, 'winOld', 'winIn', 'stone');
  for (const u of [-6.5, -2.3, 2.3, 6.5]) PIL(Fp2, u, Y1 + 0.55, CB - 0.35);
  for (const u of [-12.6, -7.25, 7.25, 12.6]) PIL(Fr, u, Y1 + 0.55, CB - 0.35);
  ENT(Fr, -13.0, -6.85); ENT(Fr, 6.85, 13.0);
  fbox(B, 'stone', Fp2, -6.85, 6.85, CB, CB + 0.3, 0, 0.1); fbox(B, 'stone', Fp2, -7.0, 7.0, CT - 0.3, CT, 0, 0.35); for (let u = -6.7; u < 6.75; u += 0.3) fbox(B, 'stone', Fp2, u - 0.07, u + 0.07, CT - 0.45, CT - 0.3, 0, 0.22);
  B.box('stone', -6.85, 6.85, CT, AT, 29.95, 30.9);
  { const y0 = AT, y1 = AT + 1.9, z0 = 30.95, zb = 29.95, n = [0, 0, 1];   // pediment: tympanum + raking roof back to the wing
    B.tri('stone', [-7.1, y0, z0], [7.1, y0, z0], [0, y1, z0], n, [-7.1, y0], [7.1, y0], [0, y1]); B.tri('stone', [7.1, y0, zb], [-7.1, y0, zb], [0, y1, zb], [0, 0, -1], [7.1, y0], [-7.1, y0], [0, y1]);
    B.quad('copper', [-7.3, y0 - 0.05, z0 + 0.2], [0, y1 + 0.12, z0 + 0.2], [0, y1 + 0.12, zb], [-7.3, y0 - 0.05, zb], [-0.25, 0.97, 0]); B.quad('copper', [0, y1 + 0.12, z0 + 0.2], [7.3, y0 - 0.05, z0 + 0.2], [7.3, y0 - 0.05, zb], [0, y1 + 0.12, zb], [0.25, 0.97, 0]);
    B.box('stone', -7.3, 7.3, y0 - 0.1, y0 + 0.05, zb, z0 + 0.25); fan(B, 'winOld', Fp2, 0, y0 + 0.15, 0.85, 0.06, 10); ring(B, 'stone', Fp2, 0, y0 + 0.15, 0.85, 1.05, 0.1, 10); }
  // inner wall finish of the rear wing (plaster above, paint in the basement hall)
  for (const s of [-1, 1]) { const Fi = face(s * 12.65, 0, -s, 0), su = z => s > 0 ? z : -z, a = Math.min(su(10.2), su(29.95)), b = Math.max(su(10.2), su(29.95));
    fq(Bi, 'paint', Fi, a, b, YB, Y1 - 0.3, 0.01); fq(Bi, 'plaster', Fi, a, b, Y1, Y2 - 0.3, 0.01); fq(Bi, 'plaster', Fi, a, b, Y2, YR - 0.3, 0.01); }
  fq(Bi, 'paint', Fri, -12.65, -1.5, YB, Y1 - 0.3, 0.01); fq(Bi, 'paint', Fri, 1.5, 12.65, YB, Y1 - 0.3, 0.01); fq(Bi, 'plaster', Fri, -12.65, 12.65, Y1, YR - 0.3, 0.01);
  // skylit stair hall between the blocks: flat laylight within the stone envelope (no visible glass link)
  B.quad('copper', [-13.0, AT + 0.02, 10.2], [13.0, AT + 0.02, 10.2], [13.0, AT + 0.02, 2.0], [-13.0, AT + 0.02, 2.0], [0, 1, 0]);
  B.box('winOld', -9.0, 9.0, AT + 0.02, AT + 0.5, 3.4, 8.8, 'b'); B.box('steel', -9.1, 9.1, AT + 0.5, AT + 0.56, 3.3, 8.9);
  B.quad('lay', [-9.0, YR + 0.2, 3.4], [9.0, YR + 0.2, 3.4], [9.0, YR + 0.2, 8.8], [-9.0, YR + 0.2, 8.8], [0, -1, 0], [[0, 0], [5, 0], [5, 1.5], [0, 1.5]]);
  B.quad('ceil', [-12.65, YR + 0.2, 2.0], [12.65, YR + 0.2, 2.0], [12.65, YR + 0.2, 3.4], [-12.65, YR + 0.2, 3.4], [0, -1, 0]); B.quad('ceil', [-12.65, YR + 0.2, 8.8], [12.65, YR + 0.2, 8.8], [12.65, YR + 0.2, 10.2], [-12.65, YR + 0.2, 10.2], [0, -1, 0]);
  B.quad('ceil', [-12.65, YR + 0.2, 3.4], [-9.0, YR + 0.2, 3.4], [-9.0, YR + 0.2, 8.8], [-12.65, YR + 0.2, 8.8], [0, -1, 0]); B.quad('ceil', [9.0, YR + 0.2, 3.4], [12.65, YR + 0.2, 3.4], [12.65, YR + 0.2, 8.8], [9.0, YR + 0.2, 8.8], [0, -1, 0]);
  B.box('stone', -13.0, 13.0, EV + 0.05, AT, 1.9, 2.0);
  // roof terrace behind the stone parapet: planters, low solar array, stone lift penthouse
  for (const z of [11.5, 16.5]) for (const x of [-11.6, -6.0, -0.5]) { B.box('stone', x - 1.0, x + 1.0, YR, YR + 0.55, z - 0.5, z + 0.5); B.box('leaf', x - 0.92, x + 0.92, YR + 0.55, YR + 0.75, z - 0.42, z + 0.42); }
  for (let z = 21.5; z < 29; z += 2.2) for (let x = -11.0; x < 8; x += 2.4) B.quad('pv', [x, YR + 0.3, z + 0.9], [x + 2.2, YR + 0.3, z + 0.9], [x + 2.2, YR + 0.75, z - 0.1], [x, YR + 0.75, z - 0.1], [0, 0.9, 0.4], [[0, 0], [2.2, 0], [2.2, 1.1], [0, 1.1]]);
  B.box('stone', 10.0, 13.0, YR, YR + 3.2, 10.2, 10.4); B.box('stone', 10.0, 13.0, YR, YR + 3.2, 13.4, 13.6); B.box('stone', 9.85, 13.15, YR + 3.0, YR + 3.3, 10.05, 13.75); B.box('stone', 12.65, 13.0, YR, YR + 3.0, 10.4, 13.4);
  sign(B, face(9.98, 11.9, -1, 0), 8, 0, YR + 2.6, 1.6, 0.3, 0.02);
  // site: plaza, steps with cheek blocks + lamps, rear terrace, lawn, walk, trees, flagpole, benches, sign
  const tl = (x, z) => { const w = toW(x, z); const h = W3D.terrainH ? W3D.terrainH(w[0], w[1]) : Y0; return (isFinite(h) ? h : Y0) - Y0; };
  B.box('paving', -9.0, 9.0, -0.6, 0.02, -21.0, -13.5, 'b'); for (let k = 0; k < 10; k++) B.box('granite', -3.2, 3.2, (k * Y1 / 10) - 0.2, (k + 1) * Y1 / 10, -18.1 + k * 0.4, -13.5, 'b');
  for (const s of [-1, 1]) { B.box('granite', s > 0 ? 3.2 : -3.75, s > 0 ? 3.75 : -3.2, 0, Y1 + 0.3, -18.1, -13.5); const lx = s * 3.45, lz = -17.6;
    B.cyl('trim', lx, lz, 0.07, Y1 + 0.3, Y1 + 3.2, 8); B.geo('lamp', SPH(), lx, Y1 + 3.4, lz, 0.22, 0.22, 0.22); B.geo('lamp', SPH(), lx, Y1 + 3.05, lz + 0.3, 0.17, 0.17, 0.17); B.geo('lamp', SPH(), lx, Y1 + 3.05, lz - 0.3, 0.17, 0.17, 0.17); }
  B.box('paving', -7.0, 7.0, YB - 0.4, YB + 0.02, 30.3, 36.0, 'b');
  for (const [x0, x1, z0, z1] of [[-7.3, -7.0, 30.3, 36.3], [7.0, 7.3, 30.3, 36.3], [-7.3, 7.3, 36.0, 36.3]]) B.box('granite', x0, x1, YB - 0.4, Math.max(YB + 0.2, tl((x0 + x1) / 2, (z0 + z1) / 2) + 0.15), z0, z1);
  const skip = (x, z) => inFoot(x, z, 0.4) || (x > -9.2 && x < 9.2 && z > -21.2 && z < -13.3) || (x > -7.4 && x < 7.4 && z > 30.0 && z < 36.4) || (Math.abs(x) < 1.7 && z < -21);
  const cs = 2.0; for (let x = -26; x < 26; x += cs) for (let z = -48; z < 42; z += cs) { if (skip(x + cs / 2, z + cs / 2)) continue; const h = (a, b) => tl(a, b) + 0.07;
    B.quad('lawn', [x, h(x, z + cs), z + cs], [x + cs, h(x + cs, z + cs), z + cs], [x + cs, h(x + cs, z), z], [x, h(x, z), z], [0, 1, 0]); }
  for (let z = -48; z < -21; z += 1.5) { const h = (a, b) => tl(a, b) + 0.09; B.quad('paving', [-1.6, h(-1.6, z + 1.5), z + 1.5], [1.6, h(1.6, z + 1.5), z + 1.5], [1.6, h(1.6, z), z], [-1.6, h(-1.6, z), z], [0, 1, 0]); }
  const tree = (x, z, s) => { const y = tl(x, z); B.cyl('bark', x, z, 0.22 * s, y, y + 3.2 * s, 7); B.geo('leaf', new THREE.IcosahedronGeometry(1, 1), x, y + 4.6 * s, z, 2.6 * s, 2.2 * s, 2.6 * s); };
  [[-18, -27, 1.1], [17, -25, 1.0], [-21, -40, 1.2], [21, -41, 1.15], [-19, 12, 1.0], [19, 21, 1.1], [-20, 30, 1.0], [-12, -32, 0.8]].forEach(t => tree(t[0], t[1], t[2]));
  for (const x of [-8.7, 8.7]) { const y = tl(x, -9.3); B.geo('leaf', new THREE.ConeGeometry(1, 1, 8), x, y + 1.6, -9.3, 0.7, 3.2, 0.7); }
  { const x = -11, z = -22, y = tl(x, z); B.cyl('white', x, z, 0.07, y, y + 11, 8); }
  for (const x of [-6, 6]) { const y = tl(x, -24); B.box('trim', x - 0.9, x + 0.9, y + 0.42, y + 0.48, -24.25, -23.75); B.box('trim', x - 0.9, x + 0.9, y + 0.48, y + 0.9, -23.8, -23.72); }
  { const x = 6.5, z = -22, y = tl(x, z); B.box('trim', x - 1.3, x + 1.3, y, y + 1.2, z - 0.08, z + 0.08); sign(B, face(x, z - 0.08, 0, -1), 0, 0, y + 0.45, 2.4, 0.6, 0.01); }
  const grp = new THREE.Group(); grp.name = 'taunton-library'; grp.position.set(O.x, Y0, O.z); grp.rotation.y = -ANG;
  const n = B.flush(grp, mats(), 'houses-tlib') + Bi.flush(grp, mats(), 'houses-tlibi'); grp.userData.tris = n; return grp;
}

/* ---------- interior ---------- */
function shelfX(B, x0, x1, z, y0, h, nz) {   // bookcase along x, books face +nz
  const d = 0.38, zb = nz > 0 ? z : z - d, zf = nz > 0 ? z + d : z; B.box('oak', x0, x1, y0, y0 + h, zb, zf, nz > 0 ? 's' : 'n');
  const L = x1 - x0, zz = nz > 0 ? zf - 0.03 : zf + 0.03, uv = [[0, 0], [L / 1.0, 0], [L / 1.0, h / 2.1], [0, h / 2.1]];
  if (nz > 0) B.quad('books', [x0, y0, zz], [x1, y0, zz], [x1, y0 + h, zz], [x0, y0 + h, zz], [0, 0, 1], uv); else B.quad('books', [x1, y0, zz], [x0, y0, zz], [x0, y0 + h, zz], [x1, y0 + h, zz], [0, 0, -1], uv); }
function shelfZ(B, z0, z1, x, y0, h, nx) {
  const d = 0.38, xb = nx > 0 ? x : x - d, xf = nx > 0 ? x + d : x; B.box('oak', xb, xf, y0, y0 + h, z0, z1, nx > 0 ? 'e' : 'w');
  const L = z1 - z0, xx = nx > 0 ? xf - 0.03 : xf + 0.03, uv = [[0, 0], [L, 0], [L, h / 2.1], [0, h / 2.1]];
  if (nx > 0) B.quad('books', [xx, y0, z1], [xx, y0, z0], [xx, y0 + h, z0], [xx, y0 + h, z1], [1, 0, 0], uv); else B.quad('books', [xx, y0, z0], [xx, y0, z1], [xx, y0 + h, z1], [xx, y0 + h, z0], [-1, 0, 0], uv); }
// shelves along a run, skipping window openings [[a,b],...]
function segs(a, b, gaps) { const out = []; let s = a; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(([g0, g1]) => { if (g0 > s + 0.4) out.push([s, Math.min(g0, b)]); s = Math.max(s, g1); }); if (b > s + 0.4) out.push([s, b]); return out; }
function chairGeo() { const g = new THREE.BoxGeometry(0.44, 0.06, 0.44); g.translate(0, 0.45, 0); const back = new THREE.BoxGeometry(0.44, 0.45, 0.05); back.translate(0, 0.72, -0.2);
  const legs = [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].map(([x, z]) => { const l = new THREE.BoxGeometry(0.04, 0.45, 0.04); l.translate(x, 0.225, z); return l; });
  const parts = [g, back, ...legs].map(p => p.toNonIndexed()); let n = 0; parts.forEach(p => n += p.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; parts.forEach(p => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); o += p.attributes.position.count; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out; }
function inst(grp, geo, mat, list, name) { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
  list.forEach(([x, y, z, r, s], i) => { d.position.set(x, y, z); d.rotation.set(0, r || 0, 0); d.scale.setScalar(s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.name = name; m.frustumCulled = false; grp.add(m); }

function buildInt() {
  const B = new Bag(), Mt = mats(), CH = [], CH2 = [], CH3 = [];
  // floors (top) + undersides (ceiling of the level below)
  S.forEach(s => { if (!s.k) return; if (s.ax) { const n = s.n, dz = (s.z1 - s.z0) / n, dy = (s.yb - s.ya) / n;
      for (let i = 0; i < n; i++) { const z0 = s.z0 + i * dz, y = s.ya + (i + 1) * dy - (dy > 0 ? 0 : dy); if (z0 < -13) continue; const yt = dy > 0 ? s.ya + (i + 1) * dy : s.ya + i * dy;
        B.box(s.k, s.x0, s.x1, Math.min(yt, s.yb, s.ya) - 0.02, yt, z0, z0 + dz, 'b'); } return; }
    B.quad(s.k, [s.x0, s.y, s.z1], [s.x1, s.y, s.z1], [s.x1, s.y, s.z0], [s.x0, s.y, s.z0], [0, 1, 0]);
    if (s.und) B.quad(s.und, [s.x0, s.y - 0.3, s.z0], [s.x1, s.y - 0.3, s.z0], [s.x1, s.y - 0.3, s.z1], [s.x0, s.y - 0.3, s.z1], [0, -1, 0]); });
  RAILS.forEach(([x0, x1, z0, z1, y, k]) => { if (k === 'bronze') { B.box('bronze', x0, x1, y, y + 0.95, z0, z1, 'tb'); B.box('oak', x0 - 0.04, x1 + 0.04, y + 0.95, y + 1.02, z0 - 0.04, z1 + 0.04); }
    else if (k === 'glassS') { B.quad('glassRail', [x0 + 0.05, Y1 + 0.1, 4.6], [x0 + 0.05, YL + 0.1, 8.52], [x0 + 0.05, YL + 1.05, 8.52], [x0 + 0.05, Y1 + 1.05, 4.6], [1, 0, 0]); B.box('steel', x0, x1, YL + 1.0, YL + 1.05, 8.52, 10.1); }
    else { B.box('glassRail', x0, x1, y, y + 1.05, z0, z1, 'tb'); B.box('steel', x0 - 0.01, x1 + 0.01, y + 1.02, y + 1.07, z0 - 0.01, z1 + 0.01); } });
  B.box('steel', 10.6, 12.6, YB, YM - 0.15, 4.2, 7.0, 'b');
  // plaster walls of the 1904 block (main + gallery level), with the front door left open
  const pl = (F, u0, u1, y0, y1, k) => fq(B, k || 'plaster', F, u0, u1, y0, y1, 0.01);
  const Fpi = face(0, -13.0, 0, 1), Fwi = face(0, -7.7, 0, 1), Fei = face(13.1, 0, -1, 0), Fxi = face(-13.1, 0, 1, 0), Fbk = face(0, 1.5, 0, -1);
  pl(Fpi, -6.55, -1.2, Y1, Y1 + 8.0); pl(Fpi, 1.2, 6.55, Y1, Y1 + 8.0); pl(Fpi, -1.2, 1.2, Y1 + 3.4, Y1 + 8.0);
  pl(face(-6.55, 0, 1, 0), 7.7, 13.0, Y1, Y1 + 8.0); pl(face(6.55, 0, -1, 0), -13.0, -7.7, Y1, Y1 + 8.0);
  pl(Fwi, -13.1, -6.55, Y1, EV - 0.3); pl(Fwi, 6.55, 13.1, Y1, EV - 0.3); pl(Fei, -7.7, 1.5, Y1, EV - 0.3); pl(Fxi, -1.5, 7.7, Y1, EV - 0.3);
  pl(Fbk, -13.1, -2.4, Y1, EV - 0.3); pl(Fbk, 2.4, 13.1, Y1, EV - 0.3); pl(Fbk, -2.4, 2.4, Y1 + 3.6, Y2 - 0.3); pl(Fbk, -2.4, -2.0, Y2, EV - 0.3); pl(Fbk, 2.0, 2.4, Y2, EV - 0.3); pl(Fbk, -2.0, 2.0, Y2 + 2.6, EV - 0.3);
  // basement painted walls (1904 block)
  pl(Fpi, -6.55, 6.55, YB, Y1 - 0.3, 'paint'); pl(Fwi, -13.1, -6.55, YB, Y1 - 0.3, 'paint'); pl(Fwi, 6.55, 13.1, YB, Y1 - 0.3, 'paint'); pl(Fei, -7.7, 1.5, YB, Y1 - 0.3, 'paint'); pl(Fxi, -1.5, 7.7, YB, Y1 - 0.3, 'paint');
  pl(Fbk, -13.1, -2.0, YB, Y1 - 0.3, 'paint'); pl(Fbk, 2.0, 13.1, YB, Y1 - 0.3, 'paint');
  // coffered ceiling over the reading rooms with the stained-glass laylight + delivery-hall column ring
  B.quad('coffer', [-13.1, Y1 + 8.0, -7.7], [13.1, Y1 + 8.0, -7.7], [13.1, Y1 + 8.0, 1.5], [-13.1, Y1 + 8.0, 1.5], [0, -1, 0]);
  B.quad('coffer', [-6.55, Y1 + 8.0, -13.0], [6.55, Y1 + 8.0, -13.0], [6.55, Y1 + 8.0, -7.7], [-6.55, Y1 + 8.0, -7.7], [0, -1, 0]);
  B.disc('lay', 0, -3.1, 3.4, Y1 + 7.97, 24, true); B.cyl('stone', 0, -3.1, 3.5, Y1 + 7.75, Y1 + 8.0, 24);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, x = 3.6 * Math.cos(a), z = -3.1 + 3.6 * Math.sin(a); if (x > -0.9 && x < 0.9 && z > -0.5) continue; if (z > -0.4 && z < -0.3) continue;
    B.box('marble', x - 0.35, x + 0.35, Y1, Y1 + 0.35, z - 0.35, z + 0.35); B.cyl('plaster', x, z, 0.26, Y1 + 0.35, Y1 + 7.4, 12); B.box('stone', x - 0.38, x + 0.38, Y1 + 7.4, Y1 + 7.75, z - 0.38, z + 0.38); wl(x - 0.3, x + 0.3, z - 0.3, z + 0.3, Y1, Y1 + 7.4); }
  for (const x of [-3.2, 3.2]) { B.cyl('plaster', x, -8.0, 0.3, Y1, Y1 + 7.4, 12); B.box('stone', x - 0.4, x + 0.4, Y1 + 7.4, Y1 + 8.0, -8.4, -7.6); wl(x - 0.32, x + 0.32, -8.32, -7.68, Y1, Y1 + 7.4); }
  // circulation desk: oak arc around the hall centre
  for (let i = 0; i < 7; i++) { const a0 = Math.PI * (0.15 + i * 0.1), a = a0 + 0.05, r = 1.9, x = r * Math.cos(a), z = -3.1 - r * Math.sin(a) * -1; const zz = -3.1 + 1.9 * Math.sin(a);
    B.box('oak', x - 0.45, x + 0.45, Y1, Y1 + 1.05, zz - 0.3, zz + 0.3); B.box('marble', x - 0.5, x + 0.5, Y1 + 1.05, Y1 + 1.12, zz - 0.35, zz + 0.35); wl(x - 0.45, x + 0.45, zz - 0.3, zz + 0.3, Y1, Y1 + 1.1); }
  for (const x of [-5.6, 5.6]) { B.box('oak', x - 0.6, x + 0.6, Y1, Y1 + 1.3, -12.9, -12.4); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) B.box('metal', x - 0.55 + c * 0.28, x - 0.31 + c * 0.28, Y1 + 0.2 + r * 0.27, Y1 + 0.4 + r * 0.27, -12.41, -12.38); }
  sign(B, face(0, -8.4, 0, 1), 1, 0, Y1 + 5.0, 3.6, 0.45, 0.02); sign(B, face(0, 1.48, 0, -1), 15, 0, Y2 + 2.75, 1.6, 0.3, 0.0);
  // wall-lined oak shelving in both reading rooms + the gallery
  const winW = [[-11.2, -9.5], [9.5, 11.2]], winS = [[-6.3, -4.5], [-1.9, -0.1]];
  for (const [a, b] of [[-13.1, -6.55], [6.55, 13.1]]) segs(a, b, winW).forEach(([s0, s1]) => { shelfX(B, s0 + 0.05, s1 - 0.05, -7.7, Y1, 2.2, 1); shelfX(B, s0 + 0.05, s1 - 0.05, -7.7, Y2, 2.2, 1); });
  segs(-7.7, 1.5, winS).forEach(([s0, s1]) => { shelfZ(B, s0 + 0.05, s1 - 0.05, -13.1, Y1, 2.2, 1); shelfZ(B, s0 + 0.05, s1 - 0.05, 13.1, Y1, 2.2, -1); shelfZ(B, s0 + 0.05, s1 - 0.05, -13.1, Y2, 2.2, 1); shelfZ(B, s0 + 0.05, s1 - 0.05, 13.1, Y2, 2.2, -1); });
  for (const s of [-1, 1]) { shelfX(B, s > 0 ? 2.6 : -12.9, s > 0 ? 12.9 : -2.6, 1.5, Y1, 2.2, -1); shelfX(B, s > 0 ? 2.2 : -10.8, s > 0 ? 10.8 : -2.2, 1.5, Y2, 2.2, -1); }
  // reading tables with green lamps
  for (const x of [-9.0, 9.0]) for (const z of [-5.3, -1.6]) { B.box('oak', x - 1.5, x + 1.5, Y1 + 0.74, Y1 + 0.8, z - 0.55, z + 0.55); for (const [a, b] of [[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.45], [1.4, 0.45]]) B.box('oak', x + a - 0.05, x + a + 0.05, Y1, Y1 + 0.74, z + b - 0.05, z + b + 0.05);
    wl(x - 1.5, x + 1.5, z - 0.55, z + 0.55, Y1, Y1 + 0.8); for (const dx of [-0.8, 0.8]) { B.cyl('bronze', x + dx, z, 0.02, Y1 + 0.8, Y1 + 1.15, 6); B.box('lamp', x + dx - 0.18, x + dx + 0.18, Y1 + 1.15, Y1 + 1.24, z - 0.07, z + 0.07, '', [0.2, 0.6, 0.3]); }
    for (const dx of [-1.0, 0, 1.0]) { CH.push([x + dx, Y1, z - 0.85, 0]); CH.push([x + dx, Y1, z + 0.85, Math.PI]); } }
  for (const x of [-4.5, 4.5]) B.box('oak', x - 1.0, x + 1.0, Y1 + 0.42, Y1 + 0.5, -12.6, -12.15);
  // basement: local history archives (compact shelving), map cases, work table
  for (let i = 0; i < 6; i++) { const x = -12.0 + i * 1.5; shelfZ(B, -6.8, -1.0, x, YB, 2.2, 1); shelfZ(B, -6.8, -1.0, x + 0.78, YB, 2.2, -1); wl(x, x + 0.78, -6.8, -1.0, YB, YB + 2.2); }
  B.box('metal', -2.6, 1.6, YB, YB + 1.0, -12.9, -12.0); wl(-2.6, 1.6, -12.9, -12.0, YB, YB + 1.0);
  B.box('oak', -2.0, 1.0, YB + 0.74, YB + 0.8, -10.6, -9.4); wl(-2.0, 1.0, -10.6, -9.4, YB, YB + 0.8); for (const dx of [-1.2, 0, 1.2]) { CH.push([-0.5 + dx, YB, -11.0, 0]); CH.push([-0.5 + dx, YB, -9.0, Math.PI]); }
  sign(B, face(-6.53, -10.5, 1, 0), 5, 0, YB + 2.1, 3.2, 0.4, 0.02);
  // mechanical room (behind the partition at x=3): air handler, boilers, panels, ducts
  B.box('paint', 3.0, 3.2, YB, Y1 - 0.3, -7.7, -1.6); B.box('paint', 3.0, 3.2, YB, Y1 - 0.3, -0.4, 1.5); sign(B, face(2.98, -1.0, -1, 0), 6, 0, YB + 2.2, 1.8, 0.24, 0.0);
  B.box('metal', 6.0, 12.6, YB, YB + 2.3, -7.4, -5.4); wl(6.0, 12.6, -7.4, -5.4, YB, YB + 2.3);
  for (const z of [-3.2, -0.8]) { B.cyl('col', 10.5, z, 0.8, YB, YB + 1.9, 14, [0.75, 0.2, 0.15]); wl(9.7, 11.3, z - 0.8, z + 0.8, YB, YB + 1.9); }
  for (let i = 0; i < 4; i++) B.box('col', 4.0 + i * 0.75, 4.6 + i * 0.75, YB + 0.6, YB + 2.2, 1.25, 1.45, '', [0.55, 0.58, 0.6]);
  B.box('metal', 3.3, 12.8, Y1 - 0.85, Y1 - 0.35, -4.9, -4.1); for (const x of [5, 7, 9]) B.cyl('col', x, -2.0, 0.09, YB + 1.9, Y1 - 0.3, 8, [0.2, 0.45, 0.75]);
  // atrium: directory, lift sign, planters, lounge
  sign(B, face(-0.5, 2.02, 0, 1), 9, -0.5, Y1 + 1.6, 6.0, 0.75, 0.02); sign(B, face(9.98, 9.4, -1, 0), 10, 0, Y1 + 2.4, 1.1, 0.24, 0.0); sign(B, face(0, 2.02, 0, 1), 13, 0, YB + 2.4, 4.2, 0.5, 0.02);
  for (const x of [-6.0, 0.0, 5.5]) { B.box('timber', x - 0.8, x + 0.8, Y1, Y1 + 0.5, 6.2, 7.6); B.geo('leaf', new THREE.IcosahedronGeometry(1, 1), x, Y1 + 1.2, 6.9, 0.7, 0.8, 0.7); wl(x - 0.8, x + 0.8, 6.2, 7.6, Y1, Y1 + 0.5); }
  for (const [x, z] of [[-4.0, 3.2], [3.0, 3.2], [-2.0, 9.2], [5.0, 9.0]]) { B.box('col', x - 0.9, x + 0.9, Y1, Y1 + 0.42, z - 0.4, z + 0.4, '', [0.85, 0.45, 0.2]); B.box('col', x - 0.9, x + 0.9, Y1 + 0.42, Y1 + 0.85, z + 0.25, z + 0.4, '', [0.85, 0.45, 0.2]); }
  // main floor of the 1979 wing: children's room (west), collection + lounge (east)
  fq(B, 'mural', face(-12.64, 20, 1, 0), -9.5, 9.5, Y1 + 0.2, Y1 + 3.6, 0.0, [[0, 0], [1, 0], [1, 1], [0, 1]]); sign(B, face(-6.8, 10.18, 0, -1), 2, 0, Y1 + 3.1, 3.4, 0.42, 0.0);
  for (const z of [12.5, 28.6]) shelfX(B, -11.8, -2.0, z, Y1, 1.2, z < 20 ? 1 : -1);
  for (const [x, z] of [[-9.5, 16.0], [-5.0, 16.0], [-9.5, 22.0], [-5.0, 22.0]]) { B.cyl('col', x, z, 0.7, Y1 + 0.5, Y1 + 0.56, 14, [0.95, 0.75, 0.3]); B.cyl('col', x, z, 0.08, Y1, Y1 + 0.5, 6, [0.3, 0.3, 0.3]); wl(x - 0.6, x + 0.6, z - 0.6, z + 0.6, Y1, Y1 + 0.56);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; CH3.push([x + Math.cos(a) * 1.0, Y1, z + Math.sin(a) * 1.0, -a - Math.PI / 2, 0.7]); } }
  B.disc('col', -7.2, 25.5, 2.2, Y1 + 0.02, 20, false, [0.35, 0.6, 0.85]); for (const [x, z, c] of [[-8.3, 25.0, [0.9, 0.3, 0.3]], [-6.4, 26.4, [0.95, 0.8, 0.25]], [-6.6, 24.4, [0.4, 0.75, 0.4]]]) B.geo('col', SPH(), x, Y1 + 0.3, z, 0.5, 0.33, 0.5, c);
  sign(B, face(6.8, 10.18, 0, -1), 14, 0, Y1 + 3.1, 3.4, 0.42, 0.0);
  for (let i = 0; i < 5; i++) { const z = 15.0 + i * 2.6; shelfX(B, 2.4, 9.6, z, Y1, 2.0, -1); shelfX(B, 2.4, 9.6, z, Y1, 2.0, 1); wl(2.4, 9.6, z - 0.38, z + 0.38, Y1, Y1 + 2.0); }
  for (const [x, z] of [[4.0, 27.3], [7.0, 27.3], [10.5, 26.0], [10.5, 22.5]]) { B.box('col', x - 0.45, x + 0.45, Y1, Y1 + 0.45, z - 0.45, z + 0.45, '', [0.25, 0.45, 0.4]); B.box('col', x - 0.45, x + 0.45, Y1 + 0.45, Y1 + 0.95, z + 0.33, z + 0.45, '', [0.25, 0.45, 0.4]); }
  for (const y of [Y1, Y2]) for (const x of [-6, 0, 6]) B.box('lightStrip', x - 0.06, x + 0.06, y + 4.47, y + 4.5, 11.0, 29.0, 't');
  // upper floor: makerspace (west) + quiet study (east)
  sign(B, face(-6.8, 10.18, 0, -1), 3, 0, Y2 + 3.1, 3.4, 0.42, 0.0); sign(B, face(6.8, 10.18, 0, -1), 7, 0, Y2 + 3.1, 3.4, 0.42, 0.0);
  fq(B, 'peg', face(-12.64, 20, 1, 0), -8.0, 8.0, Y2 + 0.9, Y2 + 2.6, 0.0);
  for (const [x, z] of [[-9.0, 15.0], [-4.5, 15.0], [-9.0, 21.0], [-4.5, 21.0]]) { B.box('timber', x - 1.4, x + 1.4, Y2 + 0.88, Y2 + 0.95, z - 0.7, z + 0.7); B.box('steel', x - 1.35, x + 1.35, Y2, Y2 + 0.88, z - 0.05, z + 0.05); wl(x - 1.4, x + 1.4, z - 0.7, z + 0.7, Y2, Y2 + 0.95);
    B.box('col', x - 1.0, x - 0.5, Y2 + 0.95, Y2 + 1.45, z - 0.25, z + 0.25, '', [0.9, 0.9, 0.9]); B.box('screen', x + 0.3, x + 1.0, Y2 + 1.05, Y2 + 1.5, z - 0.05, z); for (const dx of [-0.8, 0.8]) for (const dz of [-1.0, 1.0]) CH2.push([x + dx, Y2, z + dz, dz > 0 ? Math.PI : 0, 0.9]); }
  B.box('col', -11.5, -9.5, Y2, Y2 + 1.1, 26.0, 27.2, '', [0.2, 0.2, 0.22]); wl(-11.5, -9.5, 26.0, 27.2, Y2, Y2 + 1.1);
  for (let i = 0; i < 6; i++) { const z = 15.0 + i * 1.6; B.box('oak', 10.6, 12.6, Y2 + 0.74, Y2 + 0.8, z - 0.6, z + 0.6); B.box('oak', 10.6, 12.6, Y2 + 0.8, Y2 + 1.4, z + 0.55, z + 0.6); wl(10.6, 12.6, z - 0.6, z + 0.6, Y2, Y2 + 0.8); CH.push([10.9, Y2, z, Math.PI / 2]); }
  for (const z0 of [22.0, 26.0]) { B.box('glassInt', 4.0, 9.0, Y2, Y2 + 2.8, z0, z0 + 3.0, 'b'); wl(4.0, 9.0, z0, z0 + 0.08, Y2, Y2 + 2.8); wl(4.0, 4.08, z0, z0 + 3.0, Y2, Y2 + 2.8); wl(8.92, 9.0, z0, z0 + 3.0, Y2, Y2 + 2.8); wl(4.0, 9.0, z0 + 2.92, z0 + 3.0, Y2, Y2 + 2.8);
    B.box('oak', 5.5, 7.5, Y2 + 0.74, Y2 + 0.8, z0 + 1.0, z0 + 2.0); for (const dx of [-0.6, 0.6]) { CH.push([6.5 + dx, Y2, z0 + 0.7, 0]); CH.push([6.5 + dx, Y2, z0 + 2.3, Math.PI]); } }
  for (let i = 0; i < 5; i++) { const z = 13.0 + i * 1.7; shelfX(B, 2.2, 8.6, z, Y2, 1.8, 1); wl(2.2, 8.6, z, z + 0.38, Y2, Y2 + 1.8); }
  // basement community hall: stage, screen, rows of chairs, foyer table
  sign(B, face(-1.0, 10.18, 0, -1), 4, 0, YB + 2.9, 4.0, 0.5, 0.0);
  B.box('timber', -7.0, 5.0, YB, YB + 0.45, 10.4, 13.2, 'b'); B.quad('screen', [-4.5, YB + 1.3, 10.42], [2.5, YB + 1.3, 10.42], [2.5, YB + 3.2, 10.42], [-4.5, YB + 3.2, 10.42], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) { const x = -8.6 + c * 1.0 + (c >= 6 ? 1.2 : 0), z = 15.2 + r * 1.1; CH2.push([x, YB, z, Math.PI]); }
  B.box('oak', 6.5, 9.0, YB + 0.74, YB + 0.8, 26.0, 27.0); wl(6.5, 9.0, 26.0, 27.0, YB, YB + 0.8);
  for (const x of [-6, 0, 6]) B.box('lightStrip', x - 0.06, x + 0.06, Y1 - 0.33, Y1 - 0.3, 14.0, 29.0, 't');
  // lift landings: glass doors + steel frames on each level
  for (const k of ['B', '1', '2', 'R']) { const y = LV[k]; B.box('steel', 9.9, 10.05, y, y + 2.55, 11.0, 11.2); B.box('steel', 9.9, 10.05, y, y + 2.55, 12.6, 12.8); B.box('steel', 9.9, 10.05, y + 2.4, y + 2.6, 11.0, 12.8);
    B.box('paint', 9.95, 10.05, y, y + (k === 'R' ? 3.0 : (k === 'B' ? Y1 - YB : Y2 - Y1)), 10.4, 11.0); B.box('paint', 9.95, 10.05, y, y + (k === 'R' ? 3.0 : (k === 'B' ? Y1 - YB : Y2 - Y1)), 12.8, 13.4); }
  B.box('glassRail', 10.0, 12.65, YB, YR + 3.0, 10.35, 10.45, 'tb'); B.box('glassRail', 10.0, 12.65, YB, YR + 3.0, 13.35, 13.45, 'tb'); B.box('steel', 12.55, 12.65, YB, YR + 3.0, 10.4, 13.4);
  const grp = new THREE.Group(); grp.name = 'taunton-library-interior'; grp.position.set(O.x, Y0, O.z); grp.rotation.y = -ANG;
  let n = B.flush(grp, Mt, 'houses-tlibin'); const cg = chairGeo();
  inst(grp, cg, Mt.oak, CH, 'houses-tlibin-chairs'); inst(grp, cg, clip(new THREE.MeshLambertMaterial({color: 0x2d5f8a})), CH2, 'houses-tlibin-chairs2'); inst(grp, cg, clip(new THREE.MeshLambertMaterial({color: 0xe0812e})), CH3, 'houses-tlibin-chairs3');
  // lift car (moves with car.y)
  const C = new Bag(); C.box('metal', CAR[0], CAR[1], -0.12, 0, CAR[2], CAR[3], ''); C.box('glassInt', CAR[1] - 0.05, CAR[1], 0, 2.4, CAR[2], CAR[3], 'tb');
  C.box('metal', CAR[0], CAR[1], 0, 2.4, CAR[2], CAR[2] + 0.05, 'tb'); C.box('metal', CAR[0], CAR[1], 0, 2.4, CAR[3] - 0.05, CAR[3], 'tb'); C.box('metal', CAR[0], CAR[1], 2.4, 2.5, CAR[2], CAR[3]); C.box('lightStrip', CAR[0] + 0.4, CAR[1] - 0.4, 2.38, 2.39, CAR[2] + 0.4, CAR[3] - 0.4, 't');
  C.box('steel', CAR[0], CAR[1], 1.0, 1.05, CAR[3] - 0.1, CAR[3] - 0.05);
  carG = new THREE.Group(); carG.name = 'tlib-car'; n += C.flush(carG, Mt, 'houses-tlibcar'); carG.position.y = car.y; grp.add(carG);
  grp.userData.tris = n; return grp;
}

/* ---------- runtime: terrain hole, lazy build, lift, spots, menus ---------- */
const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : (W3D.groundAt ? W3D.groundAt(x, z, 0) : 0); return isFinite(y) ? y : 0; };
const TU = {tlOn: {value: 0}, tlO: {value: new THREE.Vector2(O.x, O.z)}, tlR: {value: new THREE.Vector2(CA, SA)},
  tlB: {value: [new THREE.Vector4(-6.85, 6.85, -13.3, -8.0), new THREE.Vector4(-13.4, 13.4, -8.0, 1.9), new THREE.Vector4(-12.8, 12.8, 1.9, 30.1)]}};
const patched = new Set();
function terrainMs() { const ms = []; (W3D.root ? W3D.root.children : []).forEach(m => { if (m.isMesh && /^(ring|terrain)/.test(m.name || '')) ms.push([m.material, m]); }); if (W3D._terrainMat && !ms.some(x => x[0] === W3D._terrainMat)) ms.push([W3D._terrainMat, null]); return ms; }
function patchTerrain() { terrainMs().forEach(([mt]) => applyHole(mt)); }
function applyHole(mt) { if (!mt || patched.has(mt)) return; const f = holeFns(mt); patched.add(mt); mt.onBeforeCompile = f.ob; mt.customProgramCacheKey = f.ck; mt.needsUpdate = true; }
function holeFns(mt) { const ob = mt.onBeforeCompile, ck = mt.customProgramCacheKey; const out = {};
    out.ob = function (sh, rr) { if (ob) ob.call(this, sh, rr); Object.assign(sh.uniforms, TU);
      sh.vertexShader = 'varying vec3 vTlW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvTlW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vTlW; uniform float tlOn; uniform vec2 tlO; uniform vec2 tlR; uniform vec4 tlB[3];\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' +
        'if (tlOn > 0.5) { vec2 d = vTlW.xz - tlO; vec2 l = vec2(d.x * tlR.x + d.y * tlR.y, -d.x * tlR.y + d.y * tlR.x);\n' +
        '  for (int i = 0; i < 3; i++) { if (l.x > tlB[i].x && l.x < tlB[i].y && l.y > tlB[i].z && l.y < tlB[i].w) discard; } }'); };
    out.ck = function () { return (ck ? ck.call(this) : '') + '|tlhole'; }; return out; }
/* Speed fix (Nov 30 2026, the owner: "trying to enter the library in taunton and it froze"). Profiling showed three stalls on the walk in:
   (1) at 900 m the terrain shaders were patched for the basement hole and recompiled on the spot (the big terrain shader, ~0.5-2 s on a
   desktop GPU), (2) the exterior/interior materials compiled and (3) their canvas textures uploaded on the first frame you saw them.
   Now: ~25 s after load (when idle) a hidden copy of each patched terrain material is compiled in the background (KHR_parallel_shader_compile)
   and only then swapped in, so the swap reuses the compiled program; the exterior is built at 900 m and the interior at 420 m (ahead of
   the 160 m it used to wait for), both kept hidden while their shaders compile in the background and their textures upload one per frame,
   then shown; once built they stay built (hidden when far / when you leave the home world) instead of being thrown away and rebuilt. */
let warmT = 0, warmed = false;
function warmTerrain(cb) { const sc = sceneEl(); if (!sc || !sc.renderer || !sc.camera) return cb && cb();
  const todo = terrainMs().filter(([mt]) => mt && !patched.has(mt)); if (!todo.length) return cb && cb();
  const g = new THREE.Group(); todo.forEach(([mt, mesh]) => { const f = holeFns(mt), c = mt.clone(); c.onBeforeCompile = f.ob; c.customProgramCacheKey = f.ck;
    const m = new THREE.Mesh(mesh ? mesh.geometry : new THREE.PlaneGeometry(1, 1), c); if (mesh) { m.receiveShadow = mesh.receiveShadow; m.castShadow = mesh.castShadow; } g.add(m); });
  const done = () => { todo.forEach(([mt]) => applyHole(mt)); if (cb) cb(); };   // the clones stay referenced by g so their programs are never released
  W3D._tlibWarm = g;
  try { const r = sc.renderer; if (r.compileAsync) r.compileAsync(g, sc.camera, sc.object3D).then(done, done); else { r.compile(g, sc.camera, sc.object3D); done(); } } catch (e) { console.warn('tauntonlib warm', e); done(); } }
function warmGroup(grp, cb) { const sc = sceneEl(); if (!sc || !sc.renderer || !sc.camera) return cb();
  const r = sc.renderer, tex = new Set(); grp.traverse(o => { if (!o.material) return; [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture && v.image) tex.add(v); } }); });
  const list = [...tex]; let shaders = false, ti = 0, fin = false; const end = () => { if (fin) return; fin = true; cb(); };
  const step = () => { if (fin) return; const t0 = performance.now(); while (ti < list.length && performance.now() - t0 < 6) { try { r.initTexture(list[ti]); } catch (e) {} ti++; }
    if (ti < list.length || !shaders) requestAnimationFrame(step); else end(); };
  try { (r.compileAsync ? r.compileAsync(grp, sc.camera, sc.object3D) : Promise.resolve(r.compile(grp, sc.camera, sc.object3D))).then(() => { shaders = true; }, () => { shaders = true; }); } catch (e) { shaders = true; }
  requestAnimationFrame(step); setTimeout(end, 8000); }   // never wait more than 8 s
function clearTrees() { let n = 0; for (const im of (W3D.root ? W3D.root.children : [])) { if (!im.isInstancedMesh || im.count < 200) continue; const e = im.instanceMatrix.array; let ch = false;
    for (let i = 0; i < im.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14]; if (Math.abs(x - CEN[0]) > 60 || Math.abs(z - CEN[1]) > 60 || (e[o] === 0 && e[o + 5] === 0)) continue;
      const [lx, lz] = toL(x, z); if (lx > -15 && lx < 15 && lz > -22 && lz < 37) { for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[o + j] = 0; ch = true; n++; } }
    if (ch) im.instanceMatrix.needsUpdate = true; } return n; }
function dispose(g) { g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
let cutAdded = false, cleared = 0;
function ensureExt(now) { if (ext) { if (now) ext.userData.ready = true; return; } const f = toW(0, -16); Y0 = tH(f[0], f[1]) + 0.02;
  if (!cutAdded && W3D.realEarth && W3D.realEarth.addCut) { cutAdded = true; W3D.realEarth.addCut({lat: CUT.lat, lon: CUT.lon, half: 34, need: /^taunton-library$/}); }
  ext = buildExt(); ext.userData.ready = !!now; if (!now) { ext.visible = false; warmGroup(ext, () => { if (ext) ext.userData.ready = true; }); } W3D.root.add(ext); built = true; hooks(); patchTerrain(); TU.tlOn.value = 1; cleared = clearTrees();
  console.log('tauntonlib: exterior built, ' + (ext.userData.tris | 0) + ' tris, ' + cleared + ' trees cleared, Y0 ' + Y0.toFixed(2)); }
function ensureInt(now) { if (intr) { if (now) intr.userData.ready = true; return; } if (!ext) return; intr = buildInt(); intr.userData.ready = !!now; if (!now) { intr.visible = false; warmGroup(intr, () => { if (intr) intr.userData.ready = true; }); } W3D.root.add(intr); console.log('tauntonlib: interior built, ' + (intr.userData.tris | 0) + ' tris'); }
function dropInt() { if (!intr) return; W3D.root.remove(intr); dispose(intr); intr = null; carG = null; }
function dropExt() { dropInt(); if (!ext) return; W3D.root.remove(ext); dispose(ext); ext = null; built = false; TU.tlOn.value = 0; }
// ---------- lift ----------
const sceneEl = () => document.querySelector('a-scene');
function camLocal() { const sc = sceneEl(); if (!sc || !sc.camera) return null; const v = sc.camera.getWorldPosition(new THREE.Vector3()), l = toL(v.x, v.z), rig = document.querySelector('#rig') || document.querySelector('[w3d-physics]');
  const ry = rig ? rig.object3D.position.y : v.y - 1.6; return {lx: l[0], lz: l[1], ly: ry - Y0, rig}; }
const inCar = c => c && c.lx > CAR[0] - 0.1 && c.lx < CAR[1] + 0.1 && c.lz > CAR[2] - 0.1 && c.lz < CAR[3] + 0.1;
function ride(k) { ensureExt(true); ensureInt(true); const to = LV[k]; if (to === undefined) return; const c = camLocal();
  if (!inCar(c)) { let best = '1'; if (c) { let bd = 1e9; for (const q in LV) { const d = Math.abs(LV[q] - c.ly); if (d < bd) { bd = d; best = q; } } } car.y = LV[best]; car.to = null; if (carG) carG.position.y = car.y;
    const w = toW(11.3, 11.9); W3D.teleportTo(w[0], Y0 + car.y + 0.05, w[1], yawL(-1, 0)); }
  if (Math.abs(car.y - to) > 0.01) car.to = to; }
const PANEL = [['tlib-lift-car', null], ['tlib-lift-B', 'B'], ['tlib-lift-1', '1'], ['tlib-lift-2', '2'], ['tlib-lift-R', 'R']];
function panels() { const sc = sceneEl(); if (!sc || document.getElementById('tlib-lift-car')) return;
  PANEL.forEach(([id, k]) => { const e = document.createElement('a-entity'); e.id = id; e.setAttribute('visible', false);
    [['B', 'Basement'], ['1', 'Main'], ['2', 'Upper'], ['R', 'Roof']].forEach(([q, lab], i) => { const p = document.createElement('a-plane'); p.className = 'btn'; p.setAttribute('width', 0.42); p.setAttribute('height', 0.13); p.setAttribute('position', '0 ' + (0.24 - i * 0.16) + ' 0');
      p.setAttribute('material', 'shader:flat;color:#c9a24a'); const t = document.createElement('a-text'); t.setAttribute('value', q + '  ' + lab); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.1); t.setAttribute('position', '0 0 0.004'); p.appendChild(t);
      p.addEventListener('click', ev => { ev.stopPropagation && ev.stopPropagation(); ride(q); }); e.appendChild(p); }); sc.appendChild(e); }); }
function placePanels(on) { PANEL.forEach(([id, k]) => { const e = document.getElementById(id); if (!e) return; if (!on || !ext) { e.setAttribute('visible', false); return; }
    // car panel rides on the car's back wall; landing panels beside each landing door (atrium side)
    const lx = k ? 9.85 : 12.4, lz = k ? 13.0 : 11.9, y = Y0 + (k ? LV[k] : car.y) + 1.35, w = toW(lx, lz);
    e.object3D.position.set(w[0], y, w[1]); e.object3D.rotation.set(0, -ANG + (k ? -Math.PI / 2 : Math.PI / 2), 0); e.setAttribute('visible', true); }); }
function floorBar(on) { let d = document.getElementById('tlib-floors'); if (!on) { if (d) d.style.display = 'none'; return; }
  if (!d) { d = document.createElement('div'); d.id = 'tlib-floors'; d.style.cssText = 'position:fixed;right:12px;top:50%;transform:translateY(-50%);z-index:30;display:flex;flex-direction:column;gap:6px;font:600 13px system-ui,sans-serif';
    [['R', 'Roof terrace'], ['2', 'Upper floor'], ['1', 'Main floor'], ['B', 'Basement']].forEach(([k, l]) => { const b = document.createElement('button'); b.textContent = k + ' · ' + l; b.style.cssText = 'padding:7px 10px;border-radius:8px;border:1px solid #c9a24a;background:rgba(20,30,40,.85);color:#ffe08a;cursor:pointer;text-align:left';
      b.addEventListener('click', e => { e.stopPropagation(); ride(k); }); d.appendChild(b); }); const t = document.createElement('div'); t.textContent = 'Library lift'; t.style.cssText = 'color:#fff;text-shadow:0 1px 2px #000;text-align:center'; d.prepend(t); document.body.appendChild(d); }
  d.style.display = 'flex'; }
AFRAME.registerComponent('w3d-tauntonlib', { tick: function (t, dt) { const sc = this.el; if (!sc.camera || !W3D.root) return;
  if (car.to !== null && carG) { const c = camLocal(), riding = inCar(c) && Math.abs(c.ly - car.y) < 0.6, s = Math.sign(car.to - car.y), step = car.v * Math.min(dt || 16, 250) / 1000;
    car.y = Math.abs(car.to - car.y) <= step ? car.to : car.y + s * step; if (car.y === car.to) car.to = null; carG.position.y = car.y; if (riding && c.rig) c.rig.object3D.position.y = Y0 + car.y; }
  if ((this.t || 0) > t - 500) return; this.t = t;
  if (!warmed && window.W3D_READY) { if (!warmT) warmT = t; if (t - warmT > 25000) { warmed = true; const go = () => warmTerrain(); if (window.requestIdleCallback) requestIdleCallback(go, {timeout: 4000}); else go(); } }
  if (!W3D.active) { if (ext) ext.visible = false; if (intr) intr.visible = false; floorBar(false); placePanels(false); return; }
  const v = sc.camera.getWorldPosition(new THREE.Vector3()), d = Math.hypot(v.x - CEN[0], v.z - CEN[1]);
  if (!ext && d < 900) { warmed = true; if (patched.size || !terrainMs().length) ensureExt(); else if (!this.wt) { this.wt = 1; warmTerrain(() => { this.wt = 0; ensureExt(); }); } }
  if (ext && !intr && d < 420 && ext.userData.ready) ensureInt(d < 170);
  if (ext) ext.visible = ext.userData.ready && d < 1400; if (intr) intr.visible = intr.userData.ready && d < 300;
  const c = camLocal(), inside = ext && c && inFoot(c.lx, c.lz, 0.2);
  floorBar(inside && !sc.is('vr-mode')); panels(); placePanels(ext && d < 60); } });
(function attach() { const sc = sceneEl(); if (!sc) return setTimeout(attach, 300); sc.setAttribute('w3d-tauntonlib', ''); })();
// ---------- arrival board ----------
let board = null;
function wrap(g, t, w) { const out = []; let line = ''; t.split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (g.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); if (line) out.push(line); return out; }
function showBoard(title, lines, foot) { if (board) { board.parent && board.parent.remove(board); board.geometry.dispose(); board = null; } const sc = sceneEl(); if (!sc || !sc.camera) return;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'); g.fillStyle = 'rgba(12,30,40,0.92)'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 620);
  g.fillStyle = '#ffe08a'; g.font = 'bold 42px system-ui, sans-serif'; g.fillText(title, 40, 70); g.fillStyle = '#eef4f6'; g.font = '25px system-ui, sans-serif'; let y = 114;
  lines.forEach(l => { wrap(g, l, 944).forEach(r => { if (y < 590) g.fillText(r, 40, y); y += 31; }); y += 8; }); g.fillStyle = '#9fb4bd'; g.font = '20px system-ui, sans-serif'; g.fillText(foot, 40, 616);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.12), new THREE.MeshBasicMaterial({map: t, fog: false, toneMapped: false, side: THREE.DoubleSide})); board.name = 'tlib-board';
  const cam = sc.camera, p = cam.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
  board.position.set(p.x + f.x * 4.6 + f.z * 2.2, p.y - 0.3, p.z + f.z * 4.6 - f.x * 2.2); board.lookAt(p.x, p.y - 0.3, p.z); sc.object3D.add(board); }
setInterval(() => { if (!board) return; const sc = sceneEl(); if (!sc || !sc.camera) return; if (sc.camera.getWorldPosition(new THREE.Vector3()).distanceTo(board.position) > 60) { board.parent && board.parent.remove(board); board.geometry.dispose(); board = null; } }, 2000);
const BOARD = ['Taunton Public Library, 12 Pleasant Street. The 1904 Indiana limestone Beaux-Arts building is restored: arched entry with broken pediment, engaged Corinthian columns, the inscribed frieze, coffered reading rooms and the stained-glass laylight over the delivery hall.',
  'Upgrade: Ross\u2019s full 1903 scheme is completed as one limestone building. The rear wing is re-faced in matching Indiana limestone: rusticated base, six pilastered bays a side with grouped tall windows, the same cornice line, a stone balustrade and a pedimented rear pavilion. Inside: children\u2019s room, collection and lounge, teen makerspace, quiet study, a community hall below and a roof terrace.',
  'Lift and stairs reach every level: basement, main floor, upper gallery and roof. Use the floor buttons by the lift or on screen.'];
const level = () => { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'], sc = sceneEl(); if (lc && sc && !sc.is('vr-mode')) lc.pitchObject.rotation.x = -0.05; };
function spot(lx, lyF, lz, dx, dz, brd) { return () => { const go = () => { const w = toW(lx, lz), y = typeof lyF === 'function' ? lyF() : Y0 + lyF; W3D.teleportTo(w[0], y + 0.05, w[1], yawL(dx, dz)); level(); };
    const w0 = toW(lx, lz); W3D.teleportTo(w0[0], undefined, w0[1], yawL(dx, dz)); setTimeout(() => { ensureExt(true); ensureInt(true); go(); setTimeout(go, 700); if (brd) setTimeout(() => showBoard('Taunton Public Library', BOARD, 'Restored 1904 library + full 1903 classical scheme in limestone  -  Taunton, Massachusetts'), 1100); }, 400); }; }
const SP = {'taunton-library': spot(0, () => { const w = toW(0, -31); return tH(w[0], w[1]) + 0.09; }, -31, 0, 1, true),
  'taunton-library-reading': spot(0, Y1, -12.2, 0, 1), 'taunton-library-gallery': spot(-12.0, Y2, -6.6, 1, 0.35), 'taunton-library-basement': spot(-1.0, YB, 28.6, 0, -1),
  'taunton-library-archives': spot(-1.5, YB, -12.3, 0, 1), 'taunton-library-wing': spot(-3.5, Y1, 3.0, 0.25, 1), 'taunton-library-roof': spot(-3.0, YR, 19.3, 0, -1)};
SP['taunton-public-library'] = SP['taunton-library']; SP.tauntonlibrary = SP['taunton-library'];
(function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP); })();
const MENU = [['taunton-library', 'Taunton Library', 'tlibvr'], ['taunton-library-reading', 'Taunton Library: reading room', 'tlibvr-reading'], ['taunton-library-gallery', 'Taunton Library: upper gallery', 'tlibvr-gallery'],
  ['taunton-library-basement', 'Taunton Library: basement hall', 'tlibvr-basement'], ['taunton-library-wing', 'Taunton Library: stack wing', 'tlibvr-wing']];
function menus() { const ui = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
  MENU.forEach(([w, label, id]) => { if (ui && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.textContent = label; b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); }); ui.appendChild(b); }
    if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', label.replace('Taunton Library: ', 'Library: ')); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); }); bar.appendChild(p); } }); }
const iv = setInterval(() => { if (document.getElementById('jf-inbox') && document.getElementById('vrbar')) { menus(); clearInterval(iv); } }, 700); setTimeout(() => clearInterval(iv), 120000);
W3D.tauntonLib = {stats: () => ({ext: !!ext, int: !!intr, tris: (ext ? ext.userData.tris : 0) + (intr ? intr.userData.tris : 0), cleared, Y0, car: Object.assign({}, car)}), ride, S, WL, toW, toL, get Y0() { return Y0; }, car};
})();
