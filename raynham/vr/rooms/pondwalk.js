/* Raynham Memorial Park (Dec 2 2026), modelled on Johnston War Memorial Park: the Memorial Plaza (seven service emblems on a timber wall,
   the Honor Wall for the Wampanoag, English, Americans and Foreigners, First Responders monument, cobblestone flag, Four Freedoms and First Amendment signs)
   and a New England bandstand, added to the Raynham Park Walk: a full paved walking loop all the way around the pond, modelled on the owner's photos of a New England
   memorial-park pond walk: dark asphalt path beside a grassy bank and a low stone-lined (riprap) shore, slatted benches on concrete pads facing the
   water under mature trees, fieldstone rotundas with shingled roofs, Canada geese and mallards on the water, the bank and the path, plus a playground,
   a recreation office, two tennis courts and a Little League ballfield in the lawn pockets. The main road is set back behind a wide lawn buffer.
   The shoreline is the outline of the real Raynham (traced from the site's pond mask), scaled down to about 290 m across.
   One FP_ROOMS room 'pondwalk' (contract: /raynham/vr/ROOMS.md); gateway, spots and menus: /raynham/vr/w3d/pondwalkgate.js.
   Public-safe and family-friendly: no houses, no private roads, no addresses, no people. Lean: instanced trees and birds, merged scenery. */
import {kit, skyAndLight, animate} from './common.js?v=1';
const T = window.THREE, D2R = Math.PI / 180;
const NIGHT = (() => { try { return window.W3D && W3D.night && W3D.night.target ? W3D.night.target() > 0.5 : false; } catch (e) { return false; } })();

/* ---------------- shoreline ---------------- */
const SHORE_RAW = [[129.0,-0.0],[130.3,-8.5],[131.4,-17.3],[132.5,-26.4],[133.4,-35.8],[134.6,-45.7],[135.8,-56.3],[134.5,-66.3],[127.3,-73.5],[115.9,-77.4],[104.0,-79.8],[93.2,-81.8],[83.0,-83.0],[72.9,-83.1],[63.4,-82.7],[54.9,-82.2],[47.3,-82.0],[40.5,-82.1],[34.1,-82.4],[28.1,-82.7],[22.0,-82.2],[16.1,-80.8],[10.3,-78.4],[4.9,-75.4],[0.0,-72.3],[-4.6,-69.9],[-9.0,-68.4],[-13.4,-67.3],[-17.6,-65.7],[-21.5,-63.4],[-25.3,-61.1],[-29.3,-59.3],[-33.4,-57.9],[-37.9,-56.7],[-42.8,-55.8],[-48.4,-55.2],[-55.1,-55.1],[-62.8,-55.1],[-71.0,-54.5],[-78.8,-52.6],[-85.4,-49.3],[-90.9,-44.8],[-95.7,-39.6],[-100.5,-34.1],[-105.6,-28.3],[-111.3,-22.1],[-117.7,-15.5],[-124.7,-8.2],[-131.8,-0.0],[-138.1,9.1],[-143.4,18.9],[-147.7,29.4],[-150.8,40.4],[-151.9,51.6],[-149.7,62.0],[-142.3,70.2],[-129.2,74.6],[-112.6,75.3],[-96.3,73.9],[-82.7,72.5],[-71.8,71.8],[-62.6,71.3],[-54.1,70.6],[-46.3,69.3],[-39.2,67.9],[-33.0,67.0],[-27.6,66.6],[-22.5,66.4],[-17.8,66.3],[-13.2,66.3],[-8.7,66.4],[-4.4,66.5],[-0.0,66.4],[4.3,66.3],[8.8,66.7],[13.5,68.0],[18.8,70.3],[24.7,72.7],[30.9,74.6],[37.1,75.2],[43.1,74.6],[48.9,73.2],[54.6,71.2],[60.5,68.9],[66.4,66.4],[72.4,63.5],[78.5,60.3],[84.9,56.7],[91.4,52.8],[97.5,48.1],[102.7,42.5],[107.7,36.6],[113.0,30.3],[118.5,23.6],[123.3,16.2],[126.9,8.3]];
const SC = 0.6136; SHORE_RAW.forEach(p => { p[0] *= SC; p[1] *= SC; });   // the owner (Dec 2): the real pond walk is 0.31 mile around; scaled so the walk centreline is 499 m
const N = 192;
function resample(raw, n) { const L = [0]; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const tot = L[raw.length], out = []; let j = 0; for (let k = 0; k < n; k++) { const s = tot * k / n; while (L[j + 1] < s) j++; const a = raw[j], b = raw[(j + 1) % raw.length], f = (s - L[j]) / (L[j + 1] - L[j]);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } return {pts: out, len: tot}; }
const RS = resample(SHORE_RAW, N), SH = RS.pts, SHORE_LEN = RS.len;
function normalsOf(P, win) { const n = P.length, raw = P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; return [tz, -tx]; });
  let out = raw; if (win) out = raw.map((_, i) => { let x = 0, z = 0; for (let k = -win; k <= win; k++) { const r = raw[(i + k + n) % n]; x += r[0]; z += r[1]; } const l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
  /* outward check: the normal at the east-most point must point east (+x) */
  let im = 0; P.forEach((p, i) => { if (p[0] > P[im][0]) im = i; }); if (out[im][0] < 0) out.forEach(v => { v[0] = -v[0]; v[1] = -v[1]; }); return out; }
const NRM = normalsOf(SH, 2);
function loop(d, smooth) { let P = SH.map((p, i) => [p[0] + NRM[i][0] * d, p[1] + NRM[i][1] * d]);
  for (let k = 0; k < (smooth || 0); k++) P = P.map((p, i) => { const a = P[(i - 1 + N) % N], b = P[(i + 1) % N]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); return P; }
/* (s, d): s = 0..1 along the shore, d = metres out from the waterline (negative = into the pond); t = metres along the walk direction */
function frameAt(s, d, t) { s = ((s % 1) + 1) % 1; const f = s * N, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f);
  const nx0 = NRM[i][0] + (NRM[j][0] - NRM[i][0]) * u, nz0 = NRM[i][1] + (NRM[j][1] - NRM[i][1]) * u, l = Math.hypot(nx0, nz0) || 1, nx = nx0 / l, nz = nz0 / l;
  let tx = SH[j][0] - SH[i][0], tz = SH[j][1] - SH[i][1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  const x = SH[i][0] + (SH[j][0] - SH[i][0]) * u + nx * d + tx * (t || 0), z = SH[i][1] + (SH[j][1] - SH[i][1]) * u + nz * d + tz * (t || 0);
  return {x, z, nx, nz, tx, tz}; }
const at = (s, d) => frameAt(s, d, 0);
function sNear(x, z) { x *= SC; z *= SC; let bi = 0, bd = 1e9; SH.forEach((p, i) => { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < bd) { bd = q; bi = i; } }); return bi / N; }
function pip(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; }
const yawFacing = (dx, dz) => Math.atan2(-dx, -dz) / D2R;      // A-Frame camera yaw that looks along (dx, dz)
const ryFacing = (dx, dz) => Math.atan2(dx, dz) / D2R;         // object rotation so its local +z points along (dx, dz)

/* ---------------- layout ---------------- */
const PATH_D = 6.2, PATH_W = 2.6, ROAD_D = 130, ROAD_W = 9;
const S = {
  entrance: sNear(5, 66), geese: sNear(48, 72), rotE: sNear(131, -22), rotN: sNear(40, -82), rotW: sNear(-62, -55),
  baseball: sNear(-151, 46), tennis: sNear(-95, 74), playground: sNear(-55, 71), recreation: sNear(-24, 66)
};
const ROT_D = 12.8;
S.tennis = 292 / SHORE_LEN; S.playground = 322 / SHORE_LEN; S.recreation = 343 / SHORE_LEN;   // re-spaced along the shorter south shore
S.brook = 205 / SHORE_LEN; S.isl = 135 / SHORE_LEN;   // stone-lined brook + footbridge (west), island footbridge (north-west)
const MEM = {s: sNear(97, 48), d: 36}, BAND = {s: sNear(85, -83), d: 34};   // Memorial Plaza (east lawn), Bandstand (north green)
const AMEN = {playground: {s: S.playground, d: 29}, recreation: {s: S.recreation, d: 36}, tennis: {s: S.tennis, d: 40}, baseball: {s: S.baseball, d: 22}};
const ORDER = ['entrance', 'geese', 'memorial', 'rotunda', 'bandstand', 'overlook', 'baseball', 'tennis', 'playground', 'recreation'];
const NAMES = {entrance: 'Park Entrance', geese: 'Geese, Ducks & Gulls', memorial: 'Memorial Plaza', bandstand: 'Bandstand', rotunda: 'East Stone Rotunda', overlook: 'North Shore Overlook', baseball: 'Ballfield', tennis: 'Tennis Courts', playground: 'Playground', recreation: 'Recreation Office'};
/* each stop: anchor s; plaque at (pd, pt) facing out (+1) or toward the pond (-1); spawn at (sd, st) facing out/in */
const STOPS = {
  entrance: {s: S.entrance, pd: 10.5, pt: 4.2, pf: 1, sd: 23, st: 0, sf: -1},
  geese: {s: S.geese, pd: 3.4, pt: -3, pf: 1, sd: 8.8, st: 0, sf: -1},
  memorial: {s: MEM.s, pd: MEM.d - 6.0, pt: 3.4, pf: -1, sd: MEM.d - 10.5, st: 0, sf: 1},
  bandstand: {s: BAND.s, pd: BAND.d - 19.6, pt: -4.6, pf: -1, sd: BAND.d - 25, st: -1.2, sf: 1},
  rotunda: {s: S.rotE, pd: 9.6, pt: -7.2, pf: -1, sd: 3.4, st: -3.5, sf: 1},
  overlook: {s: S.rotN, pd: 3.4, pt: -3.2, pf: 1, sd: 9.0, st: 1.5, sf: -1},
  baseball: {s: S.baseball, pd: 10.2, pt: 4.8, pf: -1, sd: 4.0, st: 1.5, sf: 1},
  tennis: {s: S.tennis, pd: 10.2, pt: 4.5, pf: -1, sd: 4.0, st: 1.2, sf: 1},
  playground: {s: S.playground, pd: 10.2, pt: 4.5, pf: -1, sd: 4.0, st: 1.2, sf: 1},
  recreation: {s: S.recreation, pd: 10.2, pt: 4.5, pf: -1, sd: 4.0, st: 1.2, sf: 1}
};
function stopSpawn(id) { const st = STOPS[id], p = frameAt(st.s, st.sd, st.st); let dx = p.nx * st.sf, dz = p.nz * st.sf;
  if (id === 'rotunda') { const r = frameAt(st.s, ROT_D, 0), q = frameAt(st.s, st.pd, st.pt); dx = (r.x + q.x) / 2 - p.x; dz = (r.z + q.z) / 2 - p.z; }
  return [p.x, 0, p.z, yawFacing(dx, dz)]; }

/* ---------------- textures ---------------- */
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const mkTex = (c, rx, ry) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || rx); return t; };
function speckle(base, cols, n, sz) { return (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(rnd() * cols.length)]; const s = sz * (0.4 + rnd()); x.fillRect(rnd() * w, rnd() * h, s, s); } }; }
const TEX = {};
function makeTextures() {
  TEX.grass = mkTex(cvs(256, 256, (x, w, h) => { speckle('#5d7f3c', ['#4f7233', '#6b8c45', '#55773a', '#7a9450', '#486a2f', '#8a9a5a'], 5200, 3)(x, w, h);
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(160,150,90,0.12)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 6 + rnd() * 14, 0, 7); x.fill(); } }));
  TEX.asphalt = mkTex(cvs(256, 256, (x, w, h) => { speckle('#3d3f42', ['#34363a', '#47494c', '#2e3033', '#55575a', '#3a3c3f'], 9000, 2)(x, w, h);
    x.fillStyle = 'rgba(120,120,110,0.25)'; x.fillRect(0, 0, 6, h); x.fillRect(w - 6, 0, 6, h); }));
  TEX.road = mkTex(cvs(256, 512, (x, w, h) => { speckle('#38393c', ['#303134', '#434448', '#2b2c2f', '#4d4e51'], 14000, 2)(x, w, h);
    x.fillStyle = '#d9b43a'; x.fillRect(w / 2 - 7, 0, 5, h * 0.55); x.fillRect(w / 2 + 2, 0, 5, h * 0.55); x.fillStyle = '#e8e6df'; x.fillRect(10, 0, 5, h); x.fillRect(w - 15, 0, 5, h); }));
  TEX.riprap = mkTex(cvs(512, 256, (x, w, h) => { x.fillStyle = '#5b5852'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const cx = rnd() * w, cy = rnd() * h, r = 7 + rnd() * 16, g = 120 + rnd() * 70 | 0, warm = rnd() * 18 | 0;
      x.fillStyle = 'rgb(' + (g + warm) + ',' + (g + warm / 2 | 0) + ',' + (g - 6) + ')'; x.beginPath(); const k = 5 + (rnd() * 3 | 0);
      for (let j = 0; j < k; j++) { const a = j / k * 6.283 + rnd() * 0.5, rr = r * (0.7 + rnd() * 0.4); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7); } x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(cx - r * 0.6, cy + r * 0.35, r * 1.2, 2); } }));
  TEX.fieldstone = mkTex(cvs(512, 512, (x, w, h) => { x.fillStyle = '#8f8676'; x.fillRect(0, 0, w, h);
    const cols = ['#b39a78', '#a08b6c', '#c2ad8a', '#8e7d68', '#9c9488', '#b8a48a', '#a47f5c', '#cbb999', '#857a6c', '#ad9270'];
    let y = 0; while (y < h + 30) { const rh = 26 + rnd() * 24; let xx = -20; while (xx < w + 20) { const rw = 30 + rnd() * 46; x.fillStyle = cols[Math.floor(rnd() * cols.length)];
      x.beginPath(); x.ellipse(xx + rw / 2, y + rh / 2, rw / 2 - 2, rh / 2 - 2, (rnd() - 0.5) * 0.25, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.ellipse(xx + rw / 2 - 4, y + rh / 2 - 4, rw / 3, rh / 4, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.14)'; x.beginPath(); x.ellipse(xx + rw / 2 + 3, y + rh / 2 + 5, rw / 2.6, rh / 5, 0, 0, 7); x.fill(); xx += rw; } y += rh; } }));
  TEX.shingle = mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#3c3733'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { const g = 62 + rnd() * 26 | 0; x.fillStyle = 'rgb(' + (g + 6) + ',' + g + ',' + (g - 6) + ')'; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(c * 32 + (r % 2) * 16, r * 16 + 13, 32, 3); } }));
  TEX.clapboard = mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#efe8d6'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(80,70,50,0.28)'; x.fillRect(0, y + 13, w, 3); x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(0, y, w, 2); } }));
  TEX.sand = mkTex(cvs(256, 256, speckle('#dcc79c', ['#cdb688', '#e6d6b0', '#c4ab7c', '#f0e3c2', '#d3bd90'], 9000, 2)));
  TEX.mulch = mkTex(cvs(256, 256, speckle('#7a4f2e', ['#5e3a20', '#8f603a', '#a2744a', '#6b4326', '#4d301b'], 7000, 4)));
  TEX.linkC = cvs(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(190,196,200,1)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); });
  TEX.water = mkTex(cvs(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5f86a2'); gr.addColorStop(1, '#4e7590'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(220,235,245,0.22)' : 'rgba(30,50,70,0.18)'; x.lineWidth = 1 + rnd() * 1.5; const cx = rnd() * w, cy = rnd() * h, l = 6 + rnd() * 18;
      x.beginPath(); x.moveTo(cx - l, cy); x.quadraticCurveTo(cx, cy - 2, cx + l, cy); x.stroke(); } }));
}

/* ---------------- plaques + buttons ---------------- */
function wrapText(x, t, font, mw) { x.font = font; const words = String(t).split(' '), L = []; let cur = ''; for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width > mw && cur) { L.push(cur); cur = w; } else cur = tt; } L.push(cur); return L; }
const PAL_NAVY = {bg: '#101c36', b1: '#d8b45a', b2: '#8d7234', title: '#ffd987', sub: '#8fd0ff', body: '#f2f0e8', bullet: '#ffd987'};
const PAL_WOOD = {bg: '#3e2816', b1: '#d9b36a', b2: '#7a5634', title: '#ecc87a', sub: '#e6c890', body: '#f3e6cc', bullet: '#ecc87a'};
function drawPlaque(c, s, pal) { pal = pal || PAL_NAVY; const x = c.getContext('2d'), W = c.width, H = c.height;
  x.fillStyle = pal.bg; x.fillRect(0, 0, W, H); x.strokeStyle = pal.b1; x.lineWidth = 12; x.strokeRect(10, 10, W - 20, H - 20); x.strokeStyle = pal.b2; x.lineWidth = 3; x.strokeRect(28, 28, W - 56, H - 56);
  let fs = s.fs || 34, ops, y; const pad = 56, mw = W - pad * 2;
  for (let it = 0; it < 30; it++) { ops = []; y = 46; const tfs = fs * 1.4, tf = 'bold ' + Math.round(tfs) + 'px Georgia, serif';
    for (const l of wrapText(x, s.title, tf, mw)) { y += tfs * 1.1; ops.push([l, tf, pal.title, pad, y]); }
    if (s.sub) { const sf = 'italic ' + Math.round(fs * 0.86) + 'px Georgia, serif'; for (const l of wrapText(x, s.sub, sf, mw)) { y += fs * 1.12; ops.push([l, sf, pal.sub, pad, y]); } }
    y += fs * 0.35;
    for (const line of s.lines) { if (line.startsWith('## ')) { const hf = 'bold ' + Math.round(fs * 1.05) + 'px Georgia, serif'; y += fs * 0.3; for (const l of wrapText(x, line.slice(3), hf, mw)) { y += fs * 1.22; ops.push([l, hf, pal.sub, pad, y]); } }
      else if (line.startsWith('\u2022 ')) { const f = Math.round(fs) + 'px Georgia, serif', ind = fs * 0.95; wrapText(x, line.slice(2), f, mw - ind).forEach((l, i) => { y += fs * 1.22; if (!i) ops.push(['\u2022', f, pal.bullet, pad, y]); ops.push([l, f, pal.body, pad + ind, y]); }); }
      else { const f = Math.round(fs) + 'px Georgia, serif'; for (const l of wrapText(x, line, f, mw)) { y += fs * 1.22; ops.push([l, f, pal.body, pad, y]); } y += fs * 0.15; } }
    if (y <= H - 40) break; fs *= 0.95; }
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; for (const [t, f, col, px, py] of ops) { x.font = f; x.fillStyle = col; x.fillText(t, px, py); } }
function button(rootEl, label, p, ry, color, fn, w) {
  w = w || 1.5; const h = 0.3, PW = 1024, PH = Math.round(1024 * h / w), cv = document.createElement('canvas'); cv.width = PW; cv.height = Math.max(PH, 64);
  const g = cv.getContext('2d'); g.fillStyle = color || '#FFD700'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#3a2a10'; g.lineWidth = 6; g.strokeRect(3, 3, cv.width - 6, cv.height - 6);
  let fs = Math.round(cv.height * 0.55); g.font = 'bold ' + fs + 'px sans-serif'; while (g.measureText(label).width > cv.width * 0.94 && fs > 10) { fs -= 2; g.font = 'bold ' + fs + 'px sans-serif'; }
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cv.width / 2, cv.height / 2 + 2);
  const b = document.createElement('a-plane'); b.className = 'btn'; b.setAttribute('width', w); b.setAttribute('height', h); b.setAttribute('position', p.join(' ')); b.setAttribute('rotation', '0 ' + (ry || 0) + ' 0');
  b.setAttribute('material', {shader: 'flat', side: 'double', src: cv.toDataURL('image/png')}); b.addEventListener('click', fn); rootEl.appendChild(b); return b; }

const LOOP_M = (() => { const P = loop(PATH_D); let L = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } return Math.round(L); })();
const LOOP_MI = (LOOP_M / 1609.344).toFixed(2);
const TEXTS = {
  entrance: {title: 'WELCOME TO RAYNHAM MEMORIAL PARK', sub: 'Stop 1 of 8 \u00b7 Park Entrance', lines: [
    'A paved walking loop of about ' + LOOP_M + ' m (' + LOOP_MI + ' miles) circles the whole pond. The shoreline follows the outline of Raynham itself, scaled to a walkable park.',
    'A sandy beach rings the whole pond. Painted lines and blue Pond Walking Trail signs mark every 0.1 mile from the Start / Stop line right here.',
    'The main road is set back behind a wide lawn, so the geese and ducks can enjoy the pond in peace.',
    'Dedicated to the Wampanoag, the English, the Americans and the Foreigners who shaped and served this land.',
    '## Along the loop', '\u2022 Geese & ducks \u00b7 Memorial Plaza \u00b7 East rotunda \u00b7 Bandstand \u00b7 North overlook', '\u2022 Ballfield \u00b7 Tennis courts \u00b7 Playground \u00b7 Recreation Office',
    'Please keep dogs leashed, carry out your litter, and give the birds room.']},
  geese: {title: 'CANADA GEESE, MALLARDS & SEAGULLS', sub: 'Stop 2 of 8 \u00b7 the south shore', lines: [
    '\u2022 Canada goose (Branta canadensis): black head and neck, white "chinstrap" cheek patch, brown-grey body. Adults weigh roughly 3 to 6.5 kg (7 to 14 lb).',
    '\u2022 Geese usually pair for life. Both parents guard the goslings, and families stay together through their first year.',
    '\u2022 Mallard (Anas platyrhynchos): drakes have a glossy green head and a white neck ring; hens are mottled brown with an orange bill.',
    '\u2022 Mallards are "dabbling" ducks: they tip tail-up to feed on plants just below the surface.',
    '\u2022 Seagulls (herring and ring-billed gulls): white heads and bodies, pale grey backs, black wingtips and yellow bills. Watch them glide in slow circles over the pond and rest on the shore rocks and lamp posts.',
    'Please don\u2019t feed bread \u2014 it isn\u2019t healthy for waterfowl. Watch quietly and let them come and go.']},
  memorial: {title: 'RAYNHAM MEMORIAL PLAZA', sub: 'Stop 3 of 10 \u00b7 east lawn', lines: [
    'Modelled on a classic New England war memorial park. Point at any emblem, plaque or sign and click to read it up close.',
    '## Around the plaza', '\u2022 Seven service emblems on the timber wall above the granite slope', '\u2022 The Honor Wall: Wampanoag \u00b7 English \u00b7 Americans \u00b7 Foreigners',
    '\u2022 First Responders & Volunteer Service Monument and black granite benches', '\u2022 Cobblestone flag with the Four Freedoms and First Amendment signs',
    '\u2022 Freedom / Sacrifice wall, flagpole plaza and heritage boulders', '\u2022 The Memorial Loop path circles the whole plaza']},
  bandstand: {title: 'THE BANDSTAND', sub: 'Stop 5 of 10 \u00b7 north green', lines: [
    'An open-air New England bandstand: a raised fieldstone stage with granite steps, eight white columns, a railing hung with bunting, and a shingled roof with a cupola.',
    'Town bandstands spread across New England in the late 1800s, when nearly every town had a brass band. Summer evening concerts on the green are still a tradition.',
    '## On the green', '\u2022 Lawn benches face the stage', '\u2022 Warm stage lights glow under the eaves', '\u2022 Climb the steps and take a bow']},
  rotunda: {title: 'THE STONE ROTUNDAS', sub: 'Stop 3 of 8 \u00b7 east end of the pond', lines: [
    'Three fieldstone rotundas stand beside the walk. Each has eight stone piers, a low stone wall, timber rafters, a shingled roof and benches inside.',
    'New England fieldstone is mostly granite and other rock carried here by glaciers and left behind when the last ice sheet melted, more than 15,000 years ago.',
    'For centuries farmers cleared these stones from their fields and stacked them into the stone walls and buildings still seen all over the region.',
    'Step inside for a shady seat and a view across the water.']},
  overlook: {title: 'NORTH SHORE OVERLOOK', sub: 'Stop 4 of 8 \u00b7 the second stone rotunda', lines: [
    'From here you look south across the widest part of the pond toward the lawns with the courts, the playground and the Recreation Office.',
    '## Life around the pond',
    '\u2022 A wooden footbridge crosses to the little island just west of here.', '\u2022 Painted turtles bask on logs and rocks on sunny days.', '\u2022 Great blue herons stalk the shallows for fish and frogs.',
    '\u2022 Red-winged blackbirds sing from the reeds each spring.', '\u2022 Shade trees along the bank keep the water cool and shelter wildlife.']},
  baseball: {title: 'THE BALLFIELD', sub: 'Stop 5 of 8 \u00b7 west lawn', lines: [
    'A Little League diamond: bases 60 feet (18.3 m) apart and 46 feet (14 m) from the pitching rubber to home plate. A Major League diamond uses 90-foot bases and 60 feet 6 inches to the rubber.',
    'Dirt infield, pitcher\u2019s mound, chain-link backstop, two dugouts and a low outfield fence.',
    'Home plate is on the pond side, so batted balls fly away from the water and the birds.',
    'Field bookings are made at the Recreation Office.']},
  tennis: {title: 'TENNIS COURTS', sub: 'Stop 6 of 8 \u00b7 south-west lawn', lines: [
    'Two fenced hard courts. Each doubles court is 78 by 36 feet (23.77 by 10.97 m); singles uses the inner sidelines, 27 feet (8.23 m) apart.',
    'The net is 3 feet (0.914 m) high at the centre and 3.5 feet (1.07 m) at the posts.',
    'Courtside benches, a gate from the pond walk, and play from dawn to dusk.',
    'First come, first served; lessons and reservations at the Recreation Office.']},
  playground: {title: 'PLAYGROUND', sub: 'Stop 7 of 8 \u00b7 south lawn', lines: [
    'Swings, a slide tower and a climbing dome on a soft safety-surface pad.',
    'A low railing keeps the little ones in, and the parent benches face the play area.',
    '## Play safe', '\u2022 Shoes on, and one at a time down the slide.', '\u2022 Hold on with both hands on the climbing dome.', '\u2022 Stay where a grown-up can see you.']},
  recreation: {title: 'RAYNHAM RECREATION OFFICE', sub: 'Stop 8 of 8 \u00b7 the park\u2019s home base', lines: [
    'Program sign-ups, field and court bookings, park maps, and lost & found.',
    '## Seasonal programs', '\u2022 Summer day camp and youth sports', '\u2022 Tennis lessons and Little League', '\u2022 Nature walks and bird counts',
    'Next stop: back to the Park Entrance to finish the loop.']}
};
ORDER.forEach((id, i) => { TEXTS[id].sub = TEXTS[id].sub.replace(/Stop \d+ of \d+/, 'Stop ' + (i + 1) + ' of ' + ORDER.length); });

/* ---------------- geometry helpers ---------------- */
function ribbon(P, d0, d1, y0, y1, mat, vScale) { const n = P.length, pos = [], uv = [], idx = []; let acc = 0;
  const NN = normalsOf(P, 2); for (let i = 0; i <= n; i++) { const k = i % n, p = P[k], nn = NN[k]; if (i) { const q = P[(i - 1) % n]; acc += Math.hypot(p[0] - q[0], p[1] - q[1]); }
    pos.push(p[0] + nn[0] * d0, y0, p[1] + nn[1] * d0, p[0] + nn[0] * d1, y1, p[1] + nn[1] * d1); uv.push(0, acc / vScale, 1, acc / vScale); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) nrm.setXYZ(i, -nrm.getX(i), -nrm.getY(i), -nrm.getZ(i));
  mat.side = T.DoubleSide; return new T.Mesh(g, mat); }
function shapeMesh(outer, holes, y, mat, uvScale) { const sh = new T.Shape(outer.map(p => new T.Vector2(p[0], -p[1])));
  (holes || []).forEach(h => sh.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], -p[1])))));
  const g = new T.ShapeGeometry(sh); if (uvScale) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / uvScale, uv.getY(i) / uvScale); }
  const m = new T.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; }
const lam = o => new T.MeshLambertMaterial(o);
/* local-frame point helper: position (lx, lz) in a frame at (x, z) rotated ry degrees (local +z -> world direction ry) */
const loc = (x, z, ry, lx, lz) => { const R = ry * D2R; return [x + lx * Math.cos(R) + lz * Math.sin(R), z - lx * Math.sin(R) + lz * Math.cos(R)]; };

/* ---------------- builders (kit = merged vertex-coloured scenery) ---------------- */
const mul = (a, b) => new T.Matrix4().multiplyMatrices(a, b);
function bench(K, f) {   // local: the sitter looks along +z
  K.box(2.3, 0.1, 1.5, 0xb9b6ad, [0, 0.05, 0.05], null, f);
  for (const sx of [-0.82, 0.82]) { K.box(0.07, 0.45, 0.5, 0x3b2a1e, [sx, 0.32, 0.05], null, f); K.box(0.07, 0.62, 0.07, 0x3b2a1e, [sx, 0.62, -0.22], [-12, 0, 0], f); K.box(0.07, 0.05, 0.5, 0x3b2a1e, [sx, 0.7, 0.0], null, f); }
  for (const z of [0.22, 0.09, -0.04, -0.16]) K.box(1.95, 0.04, 0.1, 0x6e4a2f, [0, 0.5, z], null, f);
  for (const y of [0.68, 0.84]) K.box(1.95, 0.11, 0.035, 0x6a462c, [0, y, -0.25 - (y - 0.68) * 0.2], [-12, 0, 0], f); }
function lamp(K, G, f) { K.cyl(0.07, 0.1, 3.5, 0x1e2622, [0, 1.75, 0], 8, null, f); K.cyl(0.18, 0.18, 0.12, 0x1e2622, [0, 3.55, 0], 8, null, f); K.cone(0.26, 0.32, 0x1e2622, [0, 4.15, 0], 8, null, f);
  G.cyl(0.15, 0.12, 0.45, NIGHT ? 0xffd890 : 0xf1e6c8, [0, 3.83, 0], 8, null, f); }
function chainPanel(group, w, h, p, ry, mat) { const tx = mkTex(TEX.linkC, w / 0.12, h / 0.12); const m = new T.Mesh(new T.PlaneGeometry(w, h), mat.clone()); m.material.map = tx;
  m.position.set(p[0], p[1], p[2]); m.rotation.y = ry * D2R; group.add(m); return m; }

/* ---------------- Memorial Park helpers: readable, laser-clickable surfaces (a-plane/a-circle .btn) + one info card ---------------- */
const MEM_IMG = '/raynham/vr/rooms/img/';
const PAL_BRONZE = {bg: '#2e2114', b1: '#b08d57', b2: '#6e5532', title: '#e8cc8a', sub: '#cfb27a', body: '#ead9b4', bullet: '#e8cc8a'};
const PAL_VERD = {bg: '#3f7a68', b1: '#b9925a', b2: '#2c5a4c', title: '#f1e2b8', sub: '#e0f0e6', body: '#f4ecd6', bullet: '#f1e2b8'};
const PAL_RED = {bg: '#7a2e26', b1: '#c98f7d', b2: '#5a1f1a', title: '#f6e3d6', sub: '#efcdbf', body: '#f6e9e0', bullet: '#f6e3d6'};
const PAL_BLACK = {bg: '#121214', b1: '#c9a85a', b2: '#4a4a50', title: '#e9cf8a', sub: '#cfcfd6', body: '#e8e6e0', bullet: '#e9cf8a'};
function grainWood(x, w, h) { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5e3c22'); gr.addColorStop(0.5, '#6b4628'); gr.addColorStop(1, '#4f321c'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(' + (rnd() < 0.5 ? '30,18,8' : '140,100,60') + ',' + (0.08 + rnd() * 0.12) + ')'; x.lineWidth = 1 + rnd() * 3; const y = rnd() * h; x.beginPath(); x.moveTo(0, y);
    for (let k = 1; k <= 8; k++) x.lineTo(k * w / 8, y + Math.sin(k + i) * 4 + (rnd() - 0.5) * 6); x.stroke(); } }
/* carved wooden sign: shaped (arched, notched) board, tan/gold carved letters with a dark cut shadow */
function woodSign(W, H, title, lines, opt) { opt = opt || {}; return cvs(W, H, (x, w, h) => {
  const arch = h * (opt.arch == null ? 0.16 : opt.arch), n = h * 0.06; x.save(); x.beginPath(); x.moveTo(n, arch); x.quadraticCurveTo(w / 2, -arch * 0.85, w - n, arch); x.lineTo(w - n, arch + n); x.lineTo(w, arch + n * 1.6);
  x.lineTo(w, h - n * 1.6); x.lineTo(w - n, h - n); x.lineTo(w - n, h); x.lineTo(n, h); x.lineTo(n, h - n); x.lineTo(0, h - n * 1.6); x.lineTo(0, arch + n * 1.6); x.lineTo(n, arch + n); x.closePath(); x.clip(); grainWood(x, w, h);
  x.strokeStyle = 'rgba(25,14,6,0.7)'; x.lineWidth = 10; x.stroke(); x.restore();
  const carve = (t, f, y, col) => { x.font = f; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(20,10,4,0.85)'; x.fillText(t, w / 2 + 3, y + 3); x.fillStyle = col || '#d9b36a'; x.fillText(t, w / 2, y); };
  let fs = opt.tfs || Math.round(h * 0.13); x.font = 'bold ' + fs + 'px Georgia, serif'; const tl = wrapText(x, title, x.font, w * 0.86); while (tl.length > (opt.tmax || 2) && fs > 14) { fs -= 2; tl.splice(0, tl.length, ...wrapText(x, title, 'bold ' + fs + 'px Georgia, serif', w * 0.86)); }
  let y = arch + fs * 1.25; for (const l of tl) { carve(l, 'bold ' + fs + 'px Georgia, serif', y, '#e2bd6e'); y += fs * 1.12; }
  x.strokeStyle = '#c9a25a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.2, y - fs * 0.55); x.lineTo(w * 0.8, y - fs * 0.55); x.stroke(); y += fs * 0.15;
  const bfs = opt.bfs || Math.round(fs * 0.62); for (const L of lines) { for (const l of wrapText(x, L, bfs + 'px Georgia, serif', w * 0.84)) { y += bfs * 1.28; carve(l, (L[0] === '\u2605' ? 'bold ' : '') + bfs + 'px Georgia, serif', y, '#d6b06a'); } } }); }
function flagCanvas() { return cvs(380, 200, (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.4, h * 7 / 13);
  x.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { x.beginPath(); x.arc(10 + k * 25 + (r % 2) * 12.5, 7 + r * 11.7, 3, 0, 7); x.fill(); } }); }
/* the cobblestone ground flag: each stripe and the canton laid as rounded cobbles with grey mortar */
function cobbleFlag() { return cvs(1024, 540, (x, w, h) => { x.fillStyle = '#6d6a64'; x.fillRect(0, 0, w, h); const sh = h / 13, cw = w * 0.4, ch = sh * 7;
  const col = (px, py) => { if (px < cw && py < ch) return ['#2f3a6e', '#283363', '#36427a']; return Math.floor(py / sh) % 2 ? ['#ece8dc', '#dcd7ca', '#f4f0e6'] : ['#a3262b', '#8f1f24', '#b2302f']; };
  const r = 14; for (let py = r * 0.5; py < h; py += r * 1.15) for (let px = ((py / (r * 1.15)) | 0) % 2 ? r * 0.6 : 0; px < w + r; px += r * 1.2) { const c = col(px, py); x.fillStyle = c[(rnd() * 3) | 0];
    x.beginPath(); x.ellipse(px, py, r * 0.56 + rnd() * 1.2, r * 0.5 + rnd(), rnd() * 0.6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.ellipse(px - 2, py - 2, r * 0.25, r * 0.18, 0, 0, 7); x.fill(); }
  const star = (cx, cy, R) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.42 : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fillStyle = '#f2efe6'; x.fill(); x.strokeStyle = '#8a877e'; x.lineWidth = 1.5; x.stroke(); };
  for (let rr = 0; rr < 9; rr++) for (let k = 0; k < (rr % 2 ? 5 : 6); k++) star(cw / 12 + k * cw / 6 + (rr % 2) * cw / 12, ch / 18 + rr * ch / 9 + ch / 36, 11); }); }
function granite(base, flecks, n) { return cvs(256, 256, speckle(base, flecks, n || 6000, 2)); }

function buildPark(g, rootEl, ctx, st) {
  const lite = !!ctx.lite; makeTextures();
  const K = kit(T), G = kit(T); const anim = []; const foot = []; const rects = [];   // foot: circles {x,z,r} that trees and benches avoid; rects: walls (blocked)
  const addFoot = (x, z, r) => foot.push({x, z, r});
  const addLine = (s, d0, d1, r) => { for (let d = d0; d <= d1; d += r * 1.5) { const p = at(s, d); addFoot(p.x, p.z, r); } };
  const near = (x, z, r) => foot.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r);

  /* sky, light, lawn, stone bank, water */
  if (NIGHT) { skyAndLight(T, g, 0x0b1430, 0x2a3350, 0x223322, [-30, 60, 40], 0.35); g.add(new T.AmbientLight(0x8090b0, 0.5)); }
  else skyAndLight(T, g, 0x6f9fd6, 0xdfe8ef, 0x5a6a44, [60, 90, -40], 1.35);
  const outer = [[-1400, -1400], [1400, -1400], [1400, 1400], [-1400, 1400]];
  g.add(shapeMesh(outer, [loop(4.4)], 0, lam({map: TEX.grass}), 6));
  /* a sandy beach all the way around the pond, from under the water up to the walk */
  { const sm = lam({map: mkTex(TEX.sand.image, 2, 1)}); g.add(ribbon(SH, -3.2, 0, -0.66, -0.05, sm, 4)); g.add(ribbon(SH, 0, 4.7, -0.05, 0.012, lam({map: mkTex(TEX.sand.image, 3, 1)}), 4)); }
  const waterMat = new T.MeshPhongMaterial({map: TEX.water, color: NIGHT ? 0x5a6a88 : 0xffffff, shininess: 70, specular: 0x9ab4c8});
  TEX.water.repeat.set(1 / 9, 1 / 9); g.add(shapeMesh(loop(0.6), null, -0.42, waterMat, 1));
  anim.push(dt => { TEX.water.offset.x += dt * 0.004; TEX.water.offset.y += dt * 0.0025; });
  /* the paved walking loop */
  const PATHP = loop(PATH_D); g.add(ribbon(PATHP, -PATH_W / 2, PATH_W / 2, 0.03, 0.03, lam({map: TEX.asphalt}), 2.6));
  /* main road, set back behind the lawn buffer */
  const ROADP = loop(ROAD_D, 40); g.add(ribbon(ROADP, -ROAD_W / 2, ROAD_W / 2, 0.025, 0.025, lam({map: TEX.road}), 9));
  st.PATHP = PATHP; st.ROADP = ROADP;

  /* ---------- 0.31-mile trail markings: Start / Stop line, painted 0.1-mile lines, blue POND WALKING TRAIL signs ---------- */
  const PC = [0]; for (let i = 0; i < N; i++) { const a = PATHP[i], b = PATHP[(i + 1) % N]; PC.push(PC[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const pathAt = m => { const L = PC[N]; m = ((m % L) + L) % L; let i = 0; while (i < N - 1 && PC[i + 1] < m) i++; const a = PATHP[i], b = PATHP[(i + 1) % N], l = PC[i + 1] - PC[i], u = (m - PC[i]) / l;
    return {x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, nx: NRM[i][0], nz: NRM[i][1]}; };
  st.pathAt = pathAt; st.pathLen = PC[N];
  const blueSign = lines => cvs(512, 320, (x, w, h) => { x.fillStyle = '#1d4f9e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const n = lines.length; lines.forEach(([t, fs], i) => { let f = fs; x.font = 'bold ' + f + 'px Arial, Helvetica, sans-serif'; while (x.measureText(t).width > w - 64 && f > 10) { f -= 2; x.font = 'bold ' + f + 'px Arial, Helvetica, sans-serif'; } x.fillText(t, w / 2, 30 + (h - 60) * (i + 0.5) / n); }); });
  { const M0 = S.entrance * PC[N] + 8, MI = 1609.344; st.startM = M0;
    const stencil = lines => cvs(512, 120 * lines.length, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(247,247,242,0.96)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 92px Arial, Helvetica, sans-serif'; lines.forEach((t, i) => x.fillText(t, w / 2, 60 + i * 120)); });
    const paint = (m, lines, side) => { const H = 0.5 * lines.length, p = pathAt(m + side * (0.45 + H / 2)), ms = new T.Mesh(new T.PlaneGeometry(2.0, H), new T.MeshLambertMaterial({map: mkTex(stencil(lines)), transparent: true, depthWrite: false}));
      ms.rotation.order = 'YXZ'; ms.rotation.set(-Math.PI / 2, Math.atan2(-p.tx, -p.tz), 0); ms.position.set(p.x, 0.044, p.z); ms.renderOrder = 2; g.add(ms); };
    const line = (m, wdt) => { const p = pathAt(m); K.box(PATH_W - 0.08, 0.014, wdt || 0.3, 0xf6f6f0, [0, 0.04, 0], null, K.frame(p.x, 0, p.z, ryFacing(p.tx, p.tz))); };
    const sign = (m, lines, W) => { const p = pathAt(m), dd = PATH_W / 2 + 0.6, x = p.x + p.nx * dd, z = p.z + p.nz * dd, ry = ryFacing(-p.nx - p.tx * 0.8, -p.nz - p.tz * 0.8), f = K.frame(x, 0, z, ry); W = W || 0.62; const Hh = W * 0.625, y = 1.35 + Hh / 2;
      K.cyl(0.035, 0.035, y + Hh / 2 + 0.05, 0xb3b8bd, [0, (y + Hh / 2 + 0.05) / 2, -0.05], 8, null, f); K.box(W + 0.02, Hh + 0.02, 0.02, 0xc8ccd0, [0, y, -0.016], null, f);
      const sm = new T.Mesh(new T.PlaneGeometry(W, Hh), new T.MeshBasicMaterial({map: mkTex(blueSign(lines)), toneMapped: false})); sm.position.set(...(() => { const q = loc(x, z, ry, 0, 0.0); return [q[0], y, q[1]]; })()); sm.rotation.y = ry * D2R; g.add(sm); addFoot(x, z, 0.7); };
    line(M0, 0.36); paint(M0, ['START', '0.0   MILE'], 1); paint(M0, [LOOP_MI + '  MILE', 'STOP'], -1);
    sign(M0 - 3, [['POND WALKING TRAIL', 40], ['START / FINISH', 52], ['TOTAL: ' + LOOP_MI + ' MILE', 48]], 0.85);
    for (let k = 1; k * 0.1 * MI < PC[N] - 5; k++) { const m = M0 + k * 0.1 * MI; line(m); paint(m, ['0.' + k + '  MILE'], -1); sign(m + 1.2, [['POND WALKING TRAIL', 40], ['0.' + k + '0 MILE', 72]]); }
    st.markers = Math.floor(PC[N] / (0.1 * MI)); }

  /* ---------- granite dedication stones with bronze Raynham trail plaques along the lawn edge ---------- */
  { const PLQ = [['RAYNHAM WALKING TRAIL', LOOP_MI + ' mile loop \u00b7 enjoy the walk'], ['FRIENDS OF RAYNHAM', 'Keep it clean and green'], ['RAYNHAM MEMORIAL PARK', 'Dedicated to all who walk, run and rest here'],
      ['PLEASE RESPECT THE WILDLIFE', 'Geese, ducks and gulls call this pond home'], ['IN HONOR OF ALL WHO SERVED', 'Raynham Memorial Park'], ['RAYNHAM', 'A place for families, neighbors and friends']];
    PLQ.forEach(([a, b], i) => { const p = pathAt(st.startM + 30 + i * PC[N] / PLQ.length + 11), dd = PATH_W / 2 + 2.4, x = p.x + p.nx * dd, z = p.z + p.nz * dd; if (near(x, z, 0.9)) return;
      const ry = ryFacing(-p.nx, -p.nz), f = K.frame(x, 0, z, ry); K.box(1.1, 0.46, 0.6, 0x8f8c86, [0, 0.23, 0], null, f); K.box(1.14, 0.06, 0.64, 0x7d7a74, [0, 0.03, 0], null, f);
      const c = cvs(512, 256, (x2, w, h) => { x2.fillStyle = '#3a2a18'; x2.fillRect(0, 0, w, h); x2.strokeStyle = '#b8955c'; x2.lineWidth = 10; x2.strokeRect(8, 8, w - 16, h - 16); x2.fillStyle = '#e6c98a'; x2.textAlign = 'center'; x2.textBaseline = 'middle';
        let fs = 44; x2.font = 'bold ' + fs + 'px Georgia, serif'; while (x2.measureText(a).width > w - 50) { fs -= 2; x2.font = 'bold ' + fs + 'px Georgia, serif'; } x2.fillText(a, w / 2, h * 0.38); x2.font = 'italic 28px Georgia, serif'; x2.fillText(b, w / 2, h * 0.68); });
      const pm = new T.Mesh(new T.PlaneGeometry(0.8, 0.4), lam({map: mkTex(c)})); pm.rotation.order = 'YXZ'; pm.rotation.set(-0.55, ry * D2R, 0); const q = loc(x, z, ry, 0, 0.12); pm.position.set(q[0], 0.5, q[1]); g.add(pm); addFoot(x, z, 1.0); }); }

  /* ---------- stone-lined brook feeding the pond, under a weathered timber footbridge on the walk ---------- */
  const decks = []; st.decks = decks;
  const timberBridge = (cx, cz, ry, L, W, hFn, sgn) => { const f = K.frame(cx, 0, cz, ry), segs = Math.max(6, Math.round(L / 0.32)), col = 0x8b7d6b, dk = 0x6f6352;
    for (let i = 0; i < segs; i++) { const z0 = -L / 2 + (i + 0.5) * L / segs, y = hFn(z0), y2 = hFn(z0 + 0.01), tl = Math.atan2(y2 - y, 0.01) / D2R; K.box(W, 0.07, L / segs - 0.03, i % 3 ? col : 0x978873, [0, y - 0.035, z0], [-tl, 0, 0], f); }
    for (const sx of [-1, 1]) { for (let i = 0; i <= segs; i += 1) { const z0 = -L / 2 + i * L / segs, y = hFn(z0); K.box(0.06, 0.92, 0.045, i % 4 ? col : dk, [sx * (W / 2 - 0.05), y + 0.46, z0], null, f); if (i % 4 === 0) K.box(0.13, 1.08, 0.13, dk, [sx * (W / 2 - 0.05), y + 0.5, z0], null, f); }
      for (let i = 0; i < segs; i++) { const z0 = -L / 2 + (i + 0.5) * L / segs, y = hFn(z0), y2 = hFn(z0 + 0.01), tl = Math.atan2(y2 - y, 0.01) / D2R; K.box(0.12, 0.07, L / segs + 0.01, dk, [sx * (W / 2 - 0.05), y + 0.96, z0], [-tl, 0, 0], f); K.box(0.16, 0.12, L / segs + 0.01, dk, [sx * (W / 2 - 0.05), y - 0.1, z0], [-tl, 0, 0], f); } }
    decks.push({x: cx, z: cz, yaw: ry * D2R, hx: W / 2 - 0.12, hz: L / 2 + 0.05, h: lz => Math.max(0, hFn(lz))}); return f; };
  { const s = S.brook, wmat = new T.MeshPhongMaterial({map: TEX.water, color: NIGHT ? 0x5a6a88 : 0xd8e8ef, shininess: 80, specular: 0x9ab4c8}), C = [], n = 40;
    for (let i = 0; i <= n; i++) { const d = -2 + i * 62 / n, p = frameAt(s, d, Math.sin(d / 9) * 1.6 * Math.min(1, Math.max(0, (d - PATH_D - 3) / 8))); C.push([p.x, p.z, d]); }
    const pos = [], uv = [], idx = []; C.forEach((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz); dx /= l; dz /= l; const w = 1.15;
      pos.push(c[0] - dz * w, 0.022, c[1] + dx * w, c[0] + dz * w, 0.022, c[1] - dx * w); uv.push(0, i * 0.3, 0.5, i * 0.3); c.push(-dz, dx); });
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals(); wmat.side = T.DoubleSide; g.add(new T.Mesh(bg, wmat));
    const ns = lite ? 90 : 170, im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), lam({color: 0x9a948a, flatShading: true}), ns), Mx = new T.Matrix4(), Qq = new T.Quaternion(), Ee = new T.Euler(), Cc = new T.Color();
    for (let i = 0; i < ns; i++) { const k = rnd() * n, j = Math.floor(k), c = C[j], side = i % 2 ? 1 : -1, off = 1.25 + rnd() * 0.25, sc = 0.2 + rnd() * 0.22; if (Math.abs(c[2] - PATH_D) < 2.4) continue;
      Ee.set(rnd() * 3, rnd() * 3, rnd() * 3); Qq.setFromEuler(Ee); Mx.compose(new T.Vector3(c[0] + c[3] * off * side, 0.02, c[1] + c[4] * off * side), Qq, new T.Vector3(sc * 1.3, sc * 0.7, sc)); im.setMatrixAt(i, Mx); const v = 0.5 + rnd() * 0.3; im.setColorAt(i, Cc.setRGB(v * 1.03, v, v * 0.94)); }
    g.add(im); addLine(s, -1, 62, 2.2);
    const fr = frameAt(s, PATH_D, 0), bry = ryFacing(fr.tx, fr.tz);
    const bf = timberBridge(fr.x, fr.z, bry, 5.4, PATH_W + 0.6, lz => 0.16 + 0.12 * Math.cos(lz / 2.7 * Math.PI / 2), 1);
    for (const sx of [-1, 1]) K.box(PATH_W + 0.8, 0.4, 0.5, 0x8c867c, [0, 0.0, sx * 2.75], null, bf);
    const dc = cvs(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1d4f9e'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#1d4f9e'; x.fillRect(8, 8, w - 16, 66);
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 50px Arial, sans-serif'; x.fillText('DANGER', w / 2, 43); x.fillStyle = '#1d4f9e'; x.font = 'bold 44px Arial, sans-serif'; x.fillText('THIN ICE', w / 2, 120); x.font = 'bold 40px Arial, sans-serif'; x.fillText('NO SKATING', w / 2, 188); });
    { const q = loc(fr.x, fr.z, bry, (PATH_W + 0.6) / 2 - 0.05, -2.75), dm = new T.Mesh(new T.PlaneGeometry(0.42, 0.42), new T.MeshBasicMaterial({map: mkTex(dc), toneMapped: false})); dm.position.set(q[0] + Math.sin(bry * D2R + Math.PI) * 0.075, 0.95, q[1] + Math.cos(bry * D2R + Math.PI) * 0.075); dm.rotation.y = bry * D2R + Math.PI; g.add(dm); }
    st.brook = {x: fr.x, z: fr.z, ry: bry}; }

  /* ---------- the little island and its wooden footbridge ---------- */
  { const s = S.isl, R = 8, c = at(s, -21), r0 = at(s, 0); st.isl = {x: c.x, z: c.z, r: R};
    const sand = new T.Mesh(new T.CylinderGeometry(R + 0.6, R + 2.4, 0.62, 28), lam({map: mkTex(TEX.sand.image, 4, 1)})); sand.position.set(c.x, -0.3, c.z); g.add(sand);
    const top = new T.Mesh(new T.CircleGeometry(R - 0.6, 28), lam({map: mkTex(TEX.grass.image, 2, 2)})); top.rotation.x = -Math.PI / 2; top.position.set(c.x, 0.015, c.z); g.add(top);
    const f = K.frame(c.x, 0, c.z, ryFacing(-c.nx, -c.nz));
    for (const [x, z, h] of [[-3.5, -2, 4.5], [2.8, -3.5, 5.5], [0.5, 3.2, 3.8]]) { K.cyl(0.18, 0.28, h, 0x5a4632, [x, h / 2, z], 6, null, f); K.sph(2.3, [0x4f7a35, 0x5e8a3c, 0x6b8f3a][Math.abs(Math.round(x)) % 3], [x, h + 1.6, z], [1, 0.85, 1], 10, null, f); }
    bench(K, mul(f, K.frame(0, 0, -5.2, 180))); lamp(K, G, mul(f, K.frame(1.6, 0, 5.4, 0)));
    const L = 21 - R + 0.4 + 4.4, mid = at(s, (4.4 + (-21 + R - 0.4)) / 2), bry = ryFacing(r0.nx, r0.nz);
    timberBridge(mid.x, mid.z, bry, L, 2.2, lz => 0.06 + 0.85 * Math.cos(lz / (L / 2) * Math.PI / 2), 1);
    const mf = K.frame(mid.x, 0, mid.z, bry); for (let k = -3; k <= 3; k++) { if (k) for (const sx of [-0.9, 0.9]) K.cyl(0.12, 0.12, 1.2, 0x5f5446, [sx, -0.4, k * L / 8], 6, null, mf); }
    addLine(s, 0, 9, 2.2); }

  /* a few beach rocks */
  { const n = lite ? 22 : 44, im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), lam({color: 0x8c867a, flatShading: true}), n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
    for (let i = 0; i < n; i++) { const p = at(rnd(), -0.4 + rnd() * 2.6), s = 0.16 + rnd() * 0.3; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e);
      M.compose(new T.Vector3(p.x, -0.12 + rnd() * 0.06, p.z), q, new T.Vector3(s * 1.3, s * 0.7, s)); im.setMatrixAt(i, M); const k = 0.55 + rnd() * 0.25; im.setColorAt(i, c.setRGB(k * 1.02, k, k * 0.95)); }
    g.add(im); }

  /* ---------- three fieldstone rotundas ---------- */
  const rotC = [];
  { const stoneMat = lam({map: TEX.fieldstone}); const piers = new T.InstancedMesh(new T.BoxGeometry(0.62, 2.5, 0.62), stoneMat, 24), walls = new T.InstancedMesh(new T.BoxGeometry(2.45, 0.85, 0.42), stoneMat, 21);
    let pi = 0, wi = 0; const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);
    TEX.shingle.repeat.set(5, 3); const roofMat = lam({map: TEX.shingle, side: T.DoubleSide});
    const floorMat = lam({map: mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#b9ad98'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a7f6c'; x.lineWidth = 3;
      for (let r = 20; r < 128; r += 22) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } for (let a = 0; a < 16; a++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a / 16 * 6.283) * 128, 128 + Math.sin(a / 16 * 6.283) * 128); x.stroke(); } }))});
    for (const s of [S.rotE, S.rotN, S.rotW]) { const c = at(s, ROT_D), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R; rotC.push({x: c.x, z: c.z, ry}); addFoot(c.x, c.z, 7.5);
      const fl = new T.Mesh(new T.CylinderGeometry(4.7, 4.8, 0.2, 24), floorMat); fl.position.set(c.x, 0.1, c.z); g.add(fl);
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4, [px, pz] = loc(c.x, c.z, ry, Math.sin(a) * 4.15, Math.cos(a) * 4.15); Q.setFromAxisAngle(UP, yaw + a); M.compose(V.set(px, 1.45, pz), Q, ONE); piers.setMatrixAt(pi++, M);
        const b = k * Math.PI / 4, bd = b / D2R;
        if (k !== 0) { const [wx, wz] = loc(c.x, c.z, ry, Math.sin(b) * 3.84, Math.cos(b) * 3.84); Q.setFromAxisAngle(UP, yaw + b); M.compose(V.set(wx, 0.62, wz), Q, ONE); walls.setMatrixAt(wi++, M);
          K.box(2.5, 0.08, 0.5, 0xd2c7b2, [Math.sin(b) * 3.84, 1.08, Math.cos(b) * 3.84], [0, bd, 0], f);   // capstone
          K.box(2.2, 0.06, 0.42, 0x8a6a46, [Math.sin(b) * 3.3, 0.48, Math.cos(b) * 3.3], [0, bd, 0], f);    // timber seat
          K.box(1.9, 0.26, 0.08, 0x5a4530, [Math.sin(b) * 3.3, 0.33, Math.cos(b) * 3.3], [0, bd, 0], f); }
        K.box(3.3, 0.28, 0.24, 0x6e5034, [Math.sin(b) * 3.86, 2.82, Math.cos(b) * 3.86], [0, bd, 0], f);    // ring beam
        K.box(0.16, 0.2, 4.6, 0x7a5a3a, [Math.sin(a) * 2.07, 4.0, Math.cos(a) * 2.07], [28, a / D2R, 0], f); }   // rafter
      const roof = new T.Mesh(new T.ConeGeometry(5.5, 2.5, 8, 1, true), roofMat); roof.position.set(c.x, 2.96 + 1.25, c.z); roof.rotation.y = yaw + Math.PI / 8; g.add(roof);
      K.cyl(0.35, 0.5, 0.5, 0x3a3633, [0, 5.55, 0], 8, null, f); K.cone(0.38, 0.9, 0x2a2826, [0, 6.2, 0], 8, null, f); K.sph(0.12, 0xb8963c, [0, 6.7, 0], null, 8, null, f);
      K.cyl(0.02, 0.02, 1.4, 0x222222, [0, 4.0, 0], 4, null, f); G.cyl(0.22, 0.18, 0.45, NIGHT ? 0xffcc77 : 0xefe2c0, [0, 3.1, 0], 8, null, f); K.cone(0.3, 0.25, 0x1e2622, [0, 3.45, 0], 8, null, f);
      K.box(3.0, 0.04, 2.6, 0x55575a, [0, 0.03, 5.3], null, f);   // paved link from the walk to the opening (opening faces the pond)
      if (NIGHT && !lite) { const L = new T.PointLight(0xffc477, 1.2, 14, 2); L.position.set(c.x, 3.0, c.z); g.add(L); } }
    piers.count = pi; walls.count = wi; g.add(piers); g.add(walls); }
  st.rot = rotC;

  /* ---------- footprints first (so trees and benches keep clear) ---------- */
  addFoot(at(AMEN.playground.s, AMEN.playground.d).x, at(AMEN.playground.s, AMEN.playground.d).z, 15); addLine(AMEN.playground.s, 8, 20, 2.5);
  addFoot(at(AMEN.recreation.s, AMEN.recreation.d).x, at(AMEN.recreation.s, AMEN.recreation.d).z, 13.5); addLine(AMEN.recreation.s, 8, 28, 2.5);
  addFoot(at(AMEN.tennis.s, AMEN.tennis.d).x, at(AMEN.tennis.s, AMEN.tennis.d).z, 27); addLine(AMEN.tennis.s, 8, 22, 2.5);
  { const h = at(AMEN.baseball.s, AMEN.baseball.d); addFoot(h.x + h.nx * 34, h.z + h.nz * 34, 46); addFoot(h.x, h.z, 14); }
  addLine(S.entrance, 8, 124, 3.5); { const l = at(S.entrance, 112); addFoot(l.x, l.z, 26); }
  ORDER.forEach(id => { const s = STOPS[id], p = frameAt(s.s, s.pd, s.pt); addFoot(p.x, p.z, 2.4); });
  { const m = at(MEM.s, MEM.d); addFoot(m.x, m.z, 27); addLine(MEM.s, 6, MEM.d - 16, 2.5); const b = at(BAND.s, BAND.d); addFoot(b.x, b.z, 21); addLine(BAND.s, 6, BAND.d - 10, 2.5);
    const dd = frameAt(S.entrance, 18.5, -3.8); addFoot(dd.x, dd.z, 2.4); }
  { const m = frameAt(S.entrance, 10.5, -4.2); addFoot(m.x, m.z, 2.4); }

  /* ---------- benches + lamps along the walk ---------- */
  { const stopsS = ORDER.map(k => STOPS[k].s); let nb = 0;
    for (let s = 0.005; s < 1; s += 26 / LOOP_M) { if (stopsS.some(q => Math.abs(((s - q + 1.5) % 1) - 0.5) < 10 / LOOP_M)) continue;
      const out = (nb % 3) !== 2, p = at(s, out ? 9.0 : 3.35); if (near(p.x, p.z, 1.6)) continue; nb++;
      bench(K, K.frame(p.x, 0, p.z, ryFacing(-p.nx, -p.nz))); addFoot(p.x, p.z, 1.8); }
    for (let s = 0.012; s < 1; s += 44 / LOOP_M) { const p = at(s, 8.1); if (near(p.x, p.z, 0.8)) continue; lamp(K, G, K.frame(p.x, 0, p.z, 0)); addFoot(p.x, p.z, 1); (st.lampTops = st.lampTops || []).push([p.x, 4.31, p.z]); }
    st.benches = nb; }

  /* ---------- playground ---------- */
  { const a = AMEN.playground, c = at(a.s, a.d), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R;
    TEX.mulch.repeat.set(5, 4); const pad = new T.Mesh(new T.PlaneGeometry(22, 16), lam({map: TEX.mulch})); pad.rotation.set(-Math.PI / 2, 0, yaw); pad.position.set(c.x, 0.04, c.z); g.add(pad);
    K.box(22.4, 0.14, 0.2, 0x3b3b3b, [0, 0.07, -8.1], null, f); K.box(22.4, 0.14, 0.2, 0x3b3b3b, [0, 0.07, 8.1], null, f); K.box(0.2, 0.14, 16.2, 0x3b3b3b, [-11.1, 0.07, 0], null, f); K.box(0.2, 0.14, 16.2, 0x3b3b3b, [11.1, 0.07, 0], null, f);
    for (let x = -11; x <= 11; x += 2) { if (Math.abs(x) > 1.2) K.box(0.08, 0.9, 0.08, 0x2f5a3a, [x, 0.45, 8.3], null, f); K.box(0.08, 0.9, 0.08, 0x2f5a3a, [x, 0.45, -8.3], null, f); }
    for (let z = -8; z <= 8; z += 2) { K.box(0.08, 0.9, 0.08, 0x2f5a3a, [-11.3, 0.45, z], null, f); K.box(0.08, 0.9, 0.08, 0x2f5a3a, [11.3, 0.45, z], null, f); }
    for (const y of [0.85, 0.45]) { K.box(9.8, 0.06, 0.06, 0x2f5a3a, [-6.1, y, 8.3], null, f); K.box(9.8, 0.06, 0.06, 0x2f5a3a, [6.1, y, 8.3], null, f); K.box(22.6, 0.06, 0.06, 0x2f5a3a, [0, y, -8.3], null, f);
      K.box(0.06, 0.06, 16.6, 0x2f5a3a, [-11.3, y, 0], null, f); K.box(0.06, 0.06, 16.6, 0x2f5a3a, [11.3, y, 0], null, f); }
    K.box(2.5, 0.04, 12.6, 0x55575a, [0, 0.03, 14.6], null, f);   // paved link to the walk
    /* swing set */
    for (const sx of [-9.4, -2.6]) for (const sz of [-1, 1]) K.cyl(0.07, 0.07, 2.75, 0x2a6fb0, [sx, 1.3, -3 + sz * 0.3], 8, [-sz * 13, 0, 0], f);
    K.cyl(0.08, 0.08, 7.0, 0x2a6fb0, [-6, 2.62, -3], 8, [0, 0, 90], f);
    for (const x of [-8.4, -6.8, -5.2, -3.6]) { for (const dx of [-0.2, 0.2]) K.box(0.02, 1.98, 0.02, 0x9a9a9a, [x + dx, 1.6, -3], null, f); K.box(0.48, 0.05, 0.2, 0x1c1c1c, [x, 0.6, -3], null, f); }
    /* slide tower */
    const tx = 4, tz = -2.5; for (const dx of [-1, 1]) for (const dz of [-1, 1]) K.box(0.14, 2.9, 0.14, dx * dz > 0 ? 0xc0392b : 0x2563a8, [tx + dx * 1.05, 1.45, tz + dz * 1.05], null, f);
    K.box(2.3, 0.12, 2.3, 0x6b4a2e, [tx, 1.5, tz], null, f); K.cone(1.75, 1.0, 0xc0392b, [tx, 3.4, tz], 4, [0, 45, 0], f);
    for (const dz of [-1.08, 1.08]) K.box(2.2, 0.06, 0.06, 0xe2b42b, [tx, 2.2, tz + dz], null, f);
    K.box(3.3, 0.06, 0.8, 0xf2c230, [tx + 2.6, 0.9, tz], [0, 0, -22], f); for (const dz of [-0.42, 0.42]) K.box(3.3, 0.18, 0.05, 0xf2c230, [tx + 2.6, 1.0, tz + dz], [0, 0, -22], f);
    for (const dz of [-0.35, 0.35]) K.box(0.07, 1.7, 0.07, 0x2563a8, [tx - 1.5, 0.75, tz + dz], [0, 0, -18], f); for (let r = 0; r < 5; r++) K.box(0.05, 0.05, 0.7, 0xdddddd, [tx - 1.72 + r * 0.075, 0.2 + r * 0.3, tz], null, f);
    /* climbing dome */
    const cx = -1, cz = 4; for (let k = 0; k < 4; k++) K.add(new T.TorusGeometry(2.0, 0.05, 6, 20, Math.PI), k % 2 ? 0x2e9e5a : 0xe2742b, [cx, 0, cz], [0, k * 45, 0], null, f);
    for (const [y, r] of [[0.7, 1.87], [1.35, 1.48]]) K.add(new T.TorusGeometry(r, 0.05, 6, 24), 0x2563a8, [cx, y, cz], [90, 0, 0], null, f);
    /* spring rider + parent benches */
    K.cyl(0.05, 0.05, 0.5, 0x777777, [6.5, 0.25, 4.5], 6, null, f); K.sph(0.35, 0xf2c230, [6.5, 0.7, 4.5], [1.6, 0.8, 0.8], 8, null, f); K.sph(0.18, 0xf2c230, [6.0, 1.0, 4.5], null, 8, null, f);
    for (const x of [-6, 6]) bench(K, mul(f, K.frame(x, 0, 9.6, 180))); bench(K, mul(f, K.frame(-12.6, 0, 0, 90)));
    st.playground = {x: c.x, z: c.z, ry}; }

  /* ---------- recreation office ---------- */
  { const a = AMEN.recreation, c = at(a.s, a.d), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R;
    const grp = new T.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = yaw; g.add(grp);
    const base = new T.Mesh(new T.BoxGeometry(14, 0.9, 9), lam({map: mkTex(TEX.fieldstone.image, 4, 0.4)})); base.position.y = 0.45; grp.add(base);
    const wall = new T.Mesh(new T.BoxGeometry(13.7, 3.0, 8.7), lam({map: mkTex(TEX.clapboard.image, 5, 1.2)})); wall.position.y = 2.4; grp.add(wall);
    const tri = new T.Shape([new T.Vector2(-4.55, 0), new T.Vector2(4.55, 0), new T.Vector2(0, 2.5)]); K.add(new T.ExtrudeGeometry(tri, {depth: 13.7, bevelEnabled: false}), 0xefe8d6, [-6.85, 3.9, 0], [0, 90, 0], null, f);
    const sl = Math.hypot(4.9, 2.65), ang = Math.atan2(2.65, 4.9) / D2R; for (const sz of [-1, 1]) K.box(14.6, 0.16, sl + 0.5, 0x3d3834, [0, 3.9 + 1.32, sz * 2.38], [sz * ang, 0, 0], f);
    K.box(14.7, 0.12, 0.3, 0x3d3834, [0, 6.42, 0], null, f);
    for (const x of [-5.2, -2.8, 2.8, 5.2]) { K.box(1.5, 1.7, 0.06, 0xf6f3ea, [x, 2.55, 4.38], null, f); K.box(1.2, 1.4, 0.08, 0x2f4252, [x, 2.55, 4.4], null, f); K.box(0.06, 1.4, 0.1, 0xf6f3ea, [x, 2.55, 4.43], null, f); }
    for (const x of [-4, 0, 4]) { K.box(1.5, 1.7, 0.06, 0xf6f3ea, [x, 2.55, -4.38], null, f); K.box(1.2, 1.4, 0.08, 0x2f4252, [x, 2.55, -4.4], null, f); }
    for (const sx of [-1, 1]) for (const z of [-2, 2]) { K.box(0.06, 1.7, 1.5, 0xf6f3ea, [sx * 6.88, 2.55, z], null, f); K.box(0.08, 1.4, 1.2, 0x2f4252, [sx * 6.9, 2.55, z], null, f); }
    K.box(1.2, 2.25, 0.1, 0x6b2a20, [0, 2.0, 4.4], null, f); K.box(1.45, 2.4, 0.06, 0xf6f3ea, [0, 2.05, 4.37], null, f);
    K.box(9.6, 0.9, 3.2, 0xa59c8c, [0, 0.45, 6.0], null, f); for (let i = 0; i < 3; i++) K.box(2.4, 0.3 * (3 - i), 0.4, 0xb1a998, [0, 0.15 * (3 - i), 7.8 + i * 0.4], null, f);
    for (const x of [-4.4, -1.6, 1.6, 4.4]) K.cyl(0.14, 0.16, 2.6, 0xf8f6f0, [x, 2.2, 7.35], 10, null, f);
    K.box(10.0, 0.2, 3.6, 0xf2eee4, [0, 3.55, 6.0], [-6, 0, 0], f); K.box(10.0, 0.16, 3.7, 0x3d3834, [0, 3.7, 6.0], [-6, 0, 0], f);
    for (const sx of [-1, 1]) { K.box(2.6, 0.06, 0.06, 0xf8f6f0, [sx * 3.0, 1.75, 7.35], null, f); K.box(2.6, 0.06, 0.06, 0xf8f6f0, [sx * 3.0, 1.1, 7.35], null, f); }
    K.box(2.5, 0.04, 18.2, 0x55575a, [0, 0.03, 17.9], null, f);   // paved link to the walk
    const sc = cvs(1024, 160, (x, w, h) => { x.fillStyle = '#123524'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8b45a'; x.lineWidth = 10; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#f6e6b0'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = 74; do { x.font = 'bold ' + fs + 'px Georgia, serif'; fs -= 2; } while (x.measureText('RAYNHAM RECREATION OFFICE').width > w - 60); x.fillText('RAYNHAM RECREATION OFFICE', w / 2, h / 2 + 3); });
    const sign = new T.Mesh(new T.PlaneGeometry(6.0, 0.94), new T.MeshBasicMaterial({map: mkTex(sc), toneMapped: false})); sign.position.set(0, 4.3, 7.62); grp.add(sign);
    K.box(6.2, 1.06, 0.08, 0x3d3834, [0, 4.3, 7.56], null, f);
    const bc = cvs(512, 360, (x, w, h) => { x.fillStyle = '#b08a5a'; x.fillRect(0, 0, w, h); x.fillStyle = '#5a3d22'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h);
      x.fillStyle = '#123524'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.fillText('PARK BULLETIN BOARD', w / 2, 46);
      const notes = [['#fffbe8', 'Summer day camp', 'sign-ups open'], ['#e8f4ff', 'Tennis court', 'reservations'], ['#ffeaea', 'Little League', 'schedule posted'], ['#eaffea', 'Please don\u2019t feed', 'bread to the birds'], ['#fff1d6', 'Nature walk', 'Saturdays 9 am'], ['#f0e8ff', 'Lost & found', 'inside the office']];
      notes.forEach(([c, a, b], i) => { const nx = 30 + (i % 3) * 158, ny = 70 + Math.floor(i / 3) * 140; x.fillStyle = c; x.fillRect(nx, ny, 140, 118); x.fillStyle = '#c0392b'; x.beginPath(); x.arc(nx + 70, ny + 8, 6, 0, 7); x.fill();
        x.fillStyle = '#222'; x.font = 'bold 19px sans-serif'; x.fillText(a, nx + 70, ny + 50); x.font = '18px sans-serif'; x.fillText(b, nx + 70, ny + 78); }); });
    const bb = new T.Mesh(new T.PlaneGeometry(1.9, 1.34), lam({map: mkTex(bc)})); bb.position.set(-6.6, 1.75, 8.6); grp.add(bb);
    K.box(0.12, 2.6, 0.12, 0x5a3d22, [-7.6, 1.3, 8.55], null, f); K.box(0.12, 2.6, 0.12, 0x5a3d22, [-5.6, 1.3, 8.55], null, f); K.box(2.3, 0.1, 0.5, 0x3d3834, [-6.6, 2.55, 8.6], [-8, 0, 0], f); K.box(2.0, 1.44, 0.05, 0x5a3d22, [-6.6, 1.75, 8.56], null, f);
    K.cyl(0.06, 0.09, 8.5, 0xeeeeee, [7.6, 4.25, 8.4], 8, null, f); K.sph(0.12, 0xd4af37, [7.6, 8.6, 8.4], null, 8, null, f);
    const fc = cvs(380, 200, (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.4, h * 7 / 13);
      x.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { x.beginPath(); x.arc(10 + k * 25 + (r % 2) * 12.5, 7 + r * 11.7, 3, 0, 7); x.fill(); } });
    const flag = new T.Mesh(new T.PlaneGeometry(1.9, 1.0, 8, 1), lam({map: mkTex(fc), side: T.DoubleSide})); flag.position.set(7.6 + 0.97, 7.9, 8.4); grp.add(flag);
    const fp = flag.geometry.attributes.position, fx0 = Float32Array.from(fp.array); anim.push((dt, t) => { for (let i = 0; i < fp.count; i++) { const u = fx0[i * 3] + 0.95; fp.setZ(i, Math.sin(t * 3 + u * 3) * 0.08 * u); } fp.needsUpdate = true; });
    for (const x of [-9.6, 9.6]) K.sph(0.9, 0x3f6e3a, [x, 0.7, 4.2], [1.2, 0.8, 1], 8, null, f);
    rects.push({x: c.x, z: c.z, yaw, hx: 7.2, hz: 4.8});
    st.recreation = {x: c.x, z: c.z, ry}; }

  /* ---------- tennis courts ---------- */
  { const a = AMEN.tennis, c = at(a.s, a.d), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R;
    const grp = new T.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = yaw; g.add(grp);
    const slab = new T.Mesh(new T.PlaneGeometry(34, 36.6), lam({color: 0x3f7a52})); slab.rotation.x = -Math.PI / 2; slab.position.y = 0.04; grp.add(slab);
    const PX = 40, cc = cvs(15 * PX, 28 * PX, (x, w, h) => { x.fillStyle = '#3f7a52'; x.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2, L = 23.77 * PX, Wd = 10.97 * PX, Ws = 8.23 * PX, sv = 6.40 * PX;
      x.fillStyle = '#2f5f9e'; x.fillRect(cx - Wd / 2, cy - L / 2, Wd, L); x.fillStyle = '#ffffff'; const ln = (x0, y0, x1, y1) => x.fillRect(Math.min(x0, x1) - 2, Math.min(y0, y1) - 2, Math.abs(x1 - x0) + 4, Math.abs(y1 - y0) + 4);
      ln(cx - Wd / 2, cy - L / 2, cx + Wd / 2, cy - L / 2); ln(cx - Wd / 2, cy + L / 2, cx + Wd / 2, cy + L / 2); ln(cx - Wd / 2, cy - L / 2, cx - Wd / 2, cy + L / 2); ln(cx + Wd / 2, cy - L / 2, cx + Wd / 2, cy + L / 2);
      ln(cx - Ws / 2, cy - L / 2, cx - Ws / 2, cy + L / 2); ln(cx + Ws / 2, cy - L / 2, cx + Ws / 2, cy + L / 2); ln(cx - Ws / 2, cy - sv, cx + Ws / 2, cy - sv); ln(cx - Ws / 2, cy + sv, cx + Ws / 2, cy + sv);
      ln(cx, cy - sv, cx, cy + sv); ln(cx, cy - L / 2, cx, cy - L / 2 + 0.3 * PX); ln(cx, cy + L / 2, cx, cy + L / 2 - 0.3 * PX); });
    const ctex = mkTex(cc); ctex.wrapS = ctex.wrapT = T.ClampToEdgeWrapping;
    const netTex = mkTex(cvs(256, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(20,20,20,0.9)'; x.lineWidth = 1.5; for (let i = 0; i < w; i += 6) { x.beginPath(); x.moveTo(i, 4); x.lineTo(i, h); x.stroke(); } for (let j = 4; j < h; j += 6) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } x.fillStyle = '#fff'; x.fillRect(0, 0, w, 5); }));
    const netMat = lam({map: netTex, transparent: true, alphaTest: 0.2, side: T.DoubleSide}), courtMat = lam({map: ctex});
    for (const sx of [-8.6, 8.6]) { const ct = new T.Mesh(new T.PlaneGeometry(15, 28), courtMat); ct.rotation.x = -Math.PI / 2; ct.position.set(sx, 0.05, 0); grp.add(ct);
      const net = new T.Mesh(new T.PlaneGeometry(12.8, 0.95), netMat); net.position.set(sx, 0.52, 0); grp.add(net);
      for (const dx of [-6.4, 6.4]) K.cyl(0.04, 0.04, 1.07, 0x222222, [sx + dx, 0.54, 0], 6, null, f);
      bench(K, mul(f, K.frame(sx + (sx > 0 ? 6.4 : -6.4), 0.04, 3, sx > 0 ? -90 : 90))); }
    const fenceMat = new T.MeshLambertMaterial({transparent: true, alphaTest: 0.25, side: T.DoubleSide, color: 0x8a9096});
    const H = 3.6; chainPanel(grp, 34, H, [0, H / 2, -18.3], 0, fenceMat); chainPanel(grp, 16, H, [-9, H / 2, 18.3], 0, fenceMat); chainPanel(grp, 16, H, [9, H / 2, 18.3], 0, fenceMat);
    chainPanel(grp, 36.6, H, [-17, H / 2, 0], 90, fenceMat); chainPanel(grp, 36.6, H, [17, H / 2, 0], 90, fenceMat);
    for (let x = -17; x <= 17.01; x += 3.4) { K.cyl(0.05, 0.05, H, 0x2b4a36, [x, H / 2, -18.3], 6, null, f); if (Math.abs(x) > 0.9) K.cyl(0.05, 0.05, H, 0x2b4a36, [x, H / 2, 18.3], 6, null, f); }
    for (let z = -18.3; z <= 18.31; z += 3.66) { K.cyl(0.05, 0.05, H, 0x2b4a36, [-17, H / 2, z], 6, null, f); K.cyl(0.05, 0.05, H, 0x2b4a36, [17, H / 2, z], 6, null, f); }
    K.box(34, 0.06, 0.06, 0x2b4a36, [0, H, -18.3], null, f); K.box(0.06, 0.06, 36.6, 0x2b4a36, [-17, H, 0], null, f); K.box(0.06, 0.06, 36.6, 0x2b4a36, [17, H, 0], null, f); K.box(16, 0.06, 0.06, 0x2b4a36, [-9, H, 18.3], null, f); K.box(16, 0.06, 0.06, 0x2b4a36, [9, H, 18.3], null, f);
    K.box(2.5, 0.04, 14.6, 0x55575a, [0, 0.03, 25.6], null, f);   // paved link from the gate to the walk
    st.tennis = {x: c.x, z: c.z, ry}; }

  /* ---------- ballfield (Little League) ---------- */
  { const a = AMEN.baseball, h = at(a.s, a.d), ry = ryFacing(h.nx, h.nz), f = K.frame(h.x, 0, h.z, ry);
    const dirt = 0xa8754a, inf = 0x5d8a3a;
    K.add(new T.CircleGeometry(15.4, 40), dirt, [0, 0.03, 14.02], [-90, 0, 0], null, f);
    K.add(new T.PlaneGeometry(15.6, 15.6), inf, [0, 0.05, 12.93], [-90, 0, 45], null, f);
    K.add(new T.CircleGeometry(4.2, 24), dirt, [0, 0.06, 0], [-90, 0, 0], null, f);
    for (const [bx, bz] of [[-12.93, 12.93], [0, 25.86], [12.93, 12.93]]) { K.add(new T.CircleGeometry(1.4, 16), dirt, [bx, 0.065, bz], [-90, 0, 0], null, f); K.box(0.38, 0.08, 0.38, 0xffffff, [bx, 0.1, bz], [0, 45, 0], f); }
    K.cyl(1.35, 1.65, 0.25, dirt, [0, 0.12, 14.02], 20, null, f); K.box(0.61, 0.04, 0.15, 0xffffff, [0, 0.26, 14.02], null, f);
    K.box(0.43, 0.03, 0.43, 0xffffff, [0, 0.08, 0], [0, 45, 0], f);
    for (const sg of [-1, 1]) { K.box(0.08, 0.02, 61, 0xffffff, [sg * 21.57, 0.075, 21.57], [0, sg * 45, 0], f); K.box(1.2, 0.02, 1.8, 0xffffff, [sg * 0.75, 0.07, 0.1], null, f); K.box(1.1, 0.025, 1.7, dirt, [sg * 0.75, 0.072, 0.1], null, f); }
    for (let d = -45; d < 45; d += 3) { const am = (d + 1.5) * D2R, len = 2 * 61 * Math.sin(1.5 * D2R) + 0.05;
      K.box(len, 1.2, 0.08, 0x2e5a3a, [Math.sin(am) * 61, 0.6, Math.cos(am) * 61], [0, am / D2R, 0], f); K.box(len, 0.1, 0.16, 0xf2c230, [Math.sin(am) * 61, 1.25, Math.cos(am) * 61], [0, am / D2R, 0], f); }
    for (const sg of [-1, 1]) K.cyl(0.1, 0.1, 7, 0xf2c230, [sg * 43.1, 3.5, 43.1], 8, null, f);
    const fenceMat = new T.MeshLambertMaterial({transparent: true, alphaTest: 0.25, side: T.DoubleSide, color: 0x8a9096}); const grp = new T.Group(); grp.position.set(h.x, 0, h.z); grp.rotation.y = ry * D2R; g.add(grp);
    chainPanel(grp, 9, 5.5, [0, 2.75, -7], 0, fenceMat); for (const sg of [-1, 1]) chainPanel(grp, 7, 4.2, [sg * 7.0, 2.1, -4.55], sg * -45, fenceMat);
    for (const [x, z, hh] of [[-4.5, -7, 5.5], [4.5, -7, 5.5], [0, -7, 5.5], [-9.5, -2.1, 4.2], [9.5, -2.1, 4.2]]) K.cyl(0.07, 0.07, hh, 0x6a6e72, [x, hh / 2, z], 6, null, f);
    K.box(9, 0.08, 0.08, 0x6a6e72, [0, 5.5, -7], null, f);
    for (const sg of [-1, 1]) { const df = mul(f, K.frame(sg * 15.5, 0, 5.5, -sg * 45));
      K.box(7, 0.12, 2.4, 0x9b9488, [0, 0.06, 0], null, df); K.box(7, 1.8, 0.15, 0x7a2a20, [0, 0.9, -1.1], null, df); K.box(7.4, 0.1, 2.8, 0x3d3834, [0, 2.3, -0.1], [-4, 0, 0], df);
      for (const x of [-3.4, 3.4]) K.box(0.12, 2.3, 0.12, 0x555555, [x, 1.15, 1.1], null, df); K.box(6, 0.06, 0.4, 0xc6ae80, [0, 0.45, -0.7], null, df); K.box(6.8, 0.9, 0.05, 0x8a9096, [0, 0.45, 1.15], null, df);
      const bf = mul(f, K.frame(sg * 12.5, 0, -6.5, -sg * 64)); for (let r = 0; r < 4; r++) { K.box(6, 0.06, 0.4, 0xc9ced3, [0, 0.4 + r * 0.38, -r * 0.6], null, bf); K.box(6, 0.04, 0.4, 0x9aa0a6, [0, 0.2 + r * 0.38, -r * 0.6 + 0.3], null, bf); }
      for (const x of [-2.8, 0, 2.8]) for (let r = 0; r < 4; r++) K.box(0.07, 0.4 + r * 0.38, 0.07, 0x8a9096, [x, (0.4 + r * 0.38) / 2, -r * 0.6], null, bf); }
    st.baseball = {x: h.x, z: h.z, ry}; }

  /* ---------- entrance: fieldstone gate, footpath to the parking lot, park map ---------- */
  { const s0 = S.entrance, e0 = at(s0, 0), ry = ryFacing(-e0.nx, -e0.nz), yaw = ry * D2R;
    const fp = new T.Mesh(new T.PlaneGeometry(2.6, 96), lam({map: mkTex(TEX.asphalt.image, 1, 36)})); const m0 = at(s0, 7.4 + 48); fp.rotation.set(-Math.PI / 2, 0, yaw); fp.position.set(m0.x, 0.03, m0.z); g.add(fp);
    const lot = at(s0, 112), lotM = new T.Mesh(new T.PlaneGeometry(44, 22), lam({map: mkTex(cvs(512, 256, (x, w, hh) => { speckle('#3a3b3e', ['#333437', '#45464a', '#2c2d30'], 9000, 2)(x, w, hh); x.fillStyle = '#e8e6df'; for (let i = 0; i <= 16; i++) { x.fillRect(i * 32, 0, 3, 90); x.fillRect(i * 32, hh - 90, 3, 90); } }))}));
    lotM.rotation.set(-Math.PI / 2, 0, yaw); lotM.position.set(lot.x, 0.035, lot.z); g.add(lotM);
    const drv = at(s0, 125), dm = new T.Mesh(new T.PlaneGeometry(7, 9), lam({map: mkTex(TEX.asphalt.image, 2, 3)})); dm.rotation.set(-Math.PI / 2, 0, yaw); dm.position.set(drv.x, 0.03, drv.z); g.add(dm);
    const q = at(s0, 14), f = K.frame(q.x, 0, q.z, ry);
    const pil = lam({map: mkTex(TEX.fieldstone.image, 0.6, 1.6)}); for (const sx of [-2.3, 2.3]) { const p = new T.Mesh(new T.BoxGeometry(1.0, 3.4, 1.0), pil); const [px, pz] = loc(q.x, q.z, ry, sx, 0); p.position.set(px, 1.7, pz); p.rotation.y = yaw; g.add(p);
      K.box(1.2, 0.14, 1.2, 0xd2c7b2, [sx, 3.47, 0], null, f); for (const lz of [-0.62, 0.62]) { G.cyl(0.13, 0.11, 0.34, NIGHT ? 0xffd890 : 0xf1e6c8, [sx, 2.4, lz], 8, null, f); K.cone(0.18, 0.2, 0x1e2622, [sx, 2.66, lz], 8, null, f); } }
    const ac = cvs(1024, 180, (x, w, hh) => { x.fillStyle = '#123524'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#d8b45a'; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, hh - 16); x.fillStyle = '#f6e6b0'; x.textAlign = 'center'; x.textBaseline = 'middle'; let fz = 84; do { x.font = 'bold ' + fz + 'px Georgia, serif'; fz -= 2; } while (x.measureText('RAYNHAM MEMORIAL PARK').width > w - 70); x.fillText('RAYNHAM MEMORIAL PARK', w / 2, hh / 2 + 4); });
    const am = new T.MeshBasicMaterial({map: mkTex(ac), toneMapped: false}), dk = lam({color: 0x123524});
    const arch = new T.Mesh(new T.BoxGeometry(5.8, 1.0, 0.16), [dk, dk, dk, dk, am, am]); arch.position.set(q.x, 4.04, q.z); arch.rotation.y = yaw; g.add(arch);
    const mc = cvs(1024, 760, (x, w, hh) => { x.fillStyle = '#101c36'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#d8b45a'; x.lineWidth = 12; x.strokeRect(10, 10, w - 20, hh - 20);
      x.fillStyle = '#ffd987'; x.font = 'bold 48px Georgia, serif'; x.textAlign = 'center'; x.fillText('MEMORIAL PARK MAP', w / 2, 66);
      const k = 1.6, ox = w / 2 + 10, oy = 365, P = (px, pz) => [ox + px * k, oy + pz * k];
      const poly = (L) => { x.beginPath(); L.forEach((p, i) => { const [a, b] = P(p[0], p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
      poly(ROADP); x.fillStyle = '#4d7a3a'; x.fill(); x.strokeStyle = '#8a8d92'; x.lineWidth = ROAD_W * k; x.stroke();
      poly(PATHP); x.strokeStyle = '#1e2023'; x.lineWidth = PATH_W * k + 2; x.stroke();
      poly(loop(4.4)); x.fillStyle = '#dcc79c'; x.fill(); poly(SH); x.fillStyle = '#3f78a8'; x.fill(); if (st.isl) { const [a, b] = P(st.isl.x, st.isl.z); x.fillStyle = '#4d7a3a'; x.beginPath(); x.arc(a, b, st.isl.r * k, 0, 7); x.fill(); }
      x.fillStyle = '#cfe6f5'; x.font = 'italic 30px Georgia, serif'; x.fillText('Raynham', ox - 10, oy + 8);
      const box = (o, w2, d2, col) => { if (!o) return; x.save(); const [a, b] = P(o.x, o.z); x.translate(a, b); x.rotate(-o.ry * D2R); x.fillStyle = col; x.fillRect(-w2 * k / 2, -d2 * k / 2, w2 * k, d2 * k); x.restore(); };
      box(st.tennis, 34, 36.6, '#2f5f9e'); box(st.playground, 22, 16, '#a2744a'); box(st.recreation, 14, 9, '#efe8d6');
      if (st.baseball) { const [a, b] = P(st.baseball.x, st.baseball.z), r0 = (st.baseball.ry) * D2R; x.fillStyle = '#a8754a'; x.beginPath(); x.moveTo(a, b); x.arc(a, b, 61 * k, Math.PI / 2 - r0 - Math.PI / 4, Math.PI / 2 - r0 + Math.PI / 4); x.closePath(); x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1; }
      for (const [o, col, lab] of [[MEM, '#e8e2d4', 'Memorial'], [BAND, '#ffffff', 'Bandstand']]) { const p = at(o.s, o.d), [a, b] = P(p.x, p.z); x.fillStyle = col; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); x.fillStyle = '#e8e2d4'; x.font = 'bold 17px sans-serif'; x.textAlign = 'center'; x.fillText(lab, a, b + (p.z > 0 ? 28 : -14)); }
      rotC.forEach(r => { const [a, b] = P(r.x, r.z); x.fillStyle = '#c2ad8a'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); });
      ORDER.forEach((id, i) => { const s = STOPS[id], p = at(s.s, 9), [a, b] = P(p.x, p.z); x.fillStyle = '#ffd987'; x.beginPath(); x.arc(a, b, 14, 0, 7); x.fill(); x.fillStyle = '#101c36'; x.font = 'bold 19px sans-serif'; x.textAlign = 'center'; x.fillText(String(i + 1), a, b + 7); });
      x.textAlign = 'left'; x.font = '19px Georgia, serif'; ORDER.forEach((id, i) => { x.fillStyle = '#f2f0e8'; x.fillText((i + 1) + '  ' + NAMES[id], 34 + (i % 5) * 196, hh - 62 + Math.floor(i / 5) * 28); });
      const yp = at(s0, 18), [ya, yb] = P(yp.x, yp.z); x.fillStyle = '#ff6b6b'; x.beginPath(); x.arc(ya, yb, 8, 0, 7); x.fill(); x.font = 'bold 19px sans-serif'; x.fillText('You are here', ya + 12, yb + 6);
      x.fillStyle = '#c9d1d9'; x.font = '18px sans-serif'; x.fillText('Grey ring: main road, set back behind the lawn', 30, 112); });
    st.mapTex = () => { const t = mkTex(mc); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; };
    st.mapCanvas = mc; st.entranceGate = {x: q.x, z: q.z, ry}; }
  { const s0 = S.entrance, e0 = at(s0, 0), ry = ryFacing(e0.nx, e0.nz), mp = frameAt(s0, 10.5, -4.2);
    const mb = new T.Mesh(new T.PlaneGeometry(2.6, 1.93), new T.MeshBasicMaterial({map: st.mapTex(), toneMapped: false})); mb.position.set(mp.x, 1.95, mp.z); mb.rotation.y = ry * D2R; g.add(mb);
    const back = new T.Mesh(new T.PlaneGeometry(2.7, 2.03), lam({color: 0x24262a})); back.position.set(mp.x - e0.nx * 0.02, 1.95, mp.z - e0.nz * 0.02); back.rotation.y = ry * D2R + Math.PI; g.add(back);
    const pf = K.frame(mp.x, 0, mp.z, ry); for (const sx of [-1.2, 1.2]) K.box(0.1, 2.95, 0.1, 0x2b2b2b, [sx, 1.47, -0.05], null, pf); K.box(2.8, 0.1, 0.2, 0xb8963c, [0, 2.97, -0.02], null, pf); }

  /* ---------- Memorial Park: laser-readable hotspots (hover grows, click opens an info card in front of the visitor) ---------- */
  const scn = rootEl.sceneEl || document.querySelector('a-scene');
  const card = (() => { let el = null, cl = null, tm = 0; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 680;
    const hide = () => { if (el) el.setAttribute('position', '0 -60 0'); if (cl) cl.setAttribute('position', '0 -61 0'); };
    const show = info => { drawPlaque(cv, info, info.pal); const cam = scn && scn.camera; if (!cam) return; const wp = new T.Vector3(), dir = new T.Vector3(); cam.getWorldPosition(wp); cam.getWorldDirection(dir);
      const lp = rootEl.object3D.worldToLocal(wp.clone()); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize(); const ry = Math.atan2(-dir.x, -dir.z) / D2R, R = ry * D2R;
      const px = lp.x + dir.x * 1.5, pz = lp.z + dir.z * 1.5, py = Math.max(1.2, lp.y + 0.05);
      if (!el) { el = document.createElement('a-plane'); el.setAttribute('width', 1.8); el.setAttribute('height', 1.8 * 680 / 1024); rootEl.appendChild(el);
        cl = document.createElement('a-plane'); cl.className = 'btn'; cl.setAttribute('width', 0.7); cl.setAttribute('height', 0.16);
        const cc = cvs(512, 116, (x, w, h) => { x.fillStyle = '#9ffcff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#123'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#111'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Close \u2715', w / 2, h / 2 + 2); });
        cl.setAttribute('material', {shader: 'flat', side: 'double', src: cc.toDataURL('image/png')}); cl.addEventListener('click', hide); rootEl.appendChild(cl); }
      el.setAttribute('material', {shader: 'flat', side: 'double', src: cv.toDataURL('image/png')}); el.setAttribute('position', px + ' ' + py + ' ' + pz); el.setAttribute('rotation', '0 ' + ry + ' 0');
      cl.setAttribute('position', (px + Math.sin(R) * 0.01) + ' ' + (py - 0.72) + ' ' + (pz + Math.cos(R) * 0.01)); cl.setAttribute('rotation', '0 ' + ry + ' 0');
      clearTimeout(tm); tm = setTimeout(hide, 45000); try { ctx.toast(info.title); } catch (e) {} };
    return {show, hide}; })();
  st.card = card; const HOT = []; st.hot = HOT;
  const hot = (src, w, h, p, ry, info, o) => { o = o || {}; const e = document.createElement(o.circle ? 'a-circle' : 'a-plane'); e.className = 'btn';
    if (o.circle) { e.setAttribute('radius', w / 2); e.setAttribute('segments', 48); } else { e.setAttribute('width', w); e.setAttribute('height', h); }
    e.setAttribute('position', p.join(' ')); e.setAttribute('rotation', (o.rx || 0) + ' ' + ry + ' 0');
    const m = {shader: 'flat', side: 'front', src: typeof src === 'string' ? src : src.toDataURL('image/png')}; if (o.alpha) { m.transparent = true; m.alphaTest = 0.45; } e.setAttribute('material', m);
    e.addEventListener('mouseenter', () => e.setAttribute('scale', '1.07 1.07 1')); e.addEventListener('mouseleave', () => e.setAttribute('scale', '1 1 1'));
    e.addEventListener('click', () => card.show(info)); e.dataset.hot = info.title; rootEl.appendChild(e); HOT.push(e); return e; };
  const engrave = (W, H, bg, lines, col) => cvs(W, H, (x, w, h) => { if (typeof bg === 'string') { x.fillStyle = bg; x.fillRect(0, 0, w, h); } else x.drawImage(bg, 0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle'; const tot = lines.reduce((a, l) => a + l[1] * 1.22, 0); let y = (h - tot) / 2;
    for (const [t, fs, bold] of lines) { y += fs * 0.61; let f = fs; x.font = (bold ? 'bold ' : '') + f + 'px Georgia, serif'; while (x.measureText(t).width > w * 0.92 && f > 8) { f -= 2; x.font = (bold ? 'bold ' : '') + f + 'px Georgia, serif'; }
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillText(t, w / 2 + 2, y + 2); x.fillStyle = col; x.fillText(t, w / 2, y); y += fs * 0.61; } });

  /* ---------- MEMORIAL PLAZA (Johnston War Memorial Park style): 7 service emblems on a weathered timber wall above a crushed-granite slope,
     the Honor Wall, the First Responders monument, the cobblestone flag, Four Freedoms + First Amendment signs, heritage boulders, Freedom / Sacrifice wall, flagpole ---------- */
  { const c = at(MEM.s, MEM.d), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R, P = (lx, y, lz) => { const q = loc(c.x, c.z, ry, lx, lz); return [q[0], y, q[1]]; };
    const grp = new T.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = yaw; g.add(grp);
    const rect = (lx, lz, hx, hz) => { const q = loc(c.x, c.z, ry, lx, lz); rects.push({x: q[0], z: q[1], yaw, hx, hz}); };
    const zWalk = MEM.d - PATH_D - 1.2;
    K.box(3.0, 0.04, zWalk - 21, 0x55575a, [0, 0.03, (zWalk + 21) / 2], null, f);                     // paved link from the pond walk
    K.box(3.0, 0.05, 22.5, 0xbab3a6, [0, 0.035, 9.6], null, f);                                       // granite walkway to the Honor Wall
    K.box(27, 0.05, 2.2, 0xbab3a6, [0, 0.036, 6.6], null, f);                                         // cross walk
    /* flagpole plaza */
    const pav = lam({map: mkTex(granite('#c4bcae', ['#b3ab9d', '#d3ccc0', '#a49c8f'], 5000), 3, 3)});
    const pad = new T.Mesh(new T.CylinderGeometry(3.9, 3.9, 0.08, 40), pav); pad.position.set(0, 0.04, 17.6); grp.add(pad);
    K.cyl(4.0, 4.05, 0.06, 0x8c857a, [0, 0.03, 17.6], 40, null, f);
    K.cyl(0.08, 0.14, 11.5, 0xe9e9e9, [0, 5.75, 17.6], 10, null, f); K.sph(0.16, 0xd4af37, [0, 11.6, 17.6], null, 8, null, f); K.cyl(0.6, 0.7, 0.4, 0x8c857a, [0, 0.2, 17.6], 12, null, f);
    { const flag = new T.Mesh(new T.PlaneGeometry(2.6, 1.37, 10, 1), lam({map: mkTex(flagCanvas()), side: T.DoubleSide})); flag.position.set(1.34, 10.6, 17.6); grp.add(flag);
      const fp = flag.geometry.attributes.position, fx0 = Float32Array.from(fp.array); anim.push((dt, t) => { for (let i = 0; i < fp.count; i++) { const u = fx0[i * 3] + 1.3; fp.setZ(i, Math.sin(t * 3 + u * 2.6) * 0.09 * u); } fp.needsUpdate = true; }); }
    for (const [x, z] of [[-2.8, 17.6], [2.8, 17.6], [0, 14.8]]) G.cyl(0.16, 0.16, 0.05, NIGHT ? 0xfff0c0 : 0xe8e2d0, [x, 0.08, z], 10, null, f);
    hot(engrave(512, 200, granite('#5c5852', ['#4a4743', '#6d6963', '#3d3a37'], 4000), [['FLAGPOLE PLAZA', 54, 1], ['Raynham Memorial Park', 34, 0]], '#e7dcc2'), 1.1, 0.43, P(0, 0.48, 18.22), ry,
      {title: 'FLAGPOLE PLAZA', sub: 'Raynham Memorial Park', lines: ['The flag of the United States flies over the plaza at the entrance to the memorial.', '## Flag etiquette', '\u2022 At night the flag is lit, so it may fly around the clock.', '\u2022 On Memorial Day it flies at half-staff until noon, then is raised to the top of the staff.', '\u2022 Visitors traditionally pause, remove hats and face the flag when it is raised or lowered.']});
    K.box(1.2, 0.45, 0.5, 0x6d6963, [0, 0.22, 17.95], null, f);
    /* Veterans Monument Wall: FREEDOM / SACRIFICE (two granite wings either side of the walkway) */
    const wingInfo = {title: 'VETERANS MONUMENT WALL', sub: 'FREEDOM \u00b7 SACRIFICE', lines: ['Two granite wings frame the walkway into the memorial: Freedom on one side, Sacrifice on the other.', 'Freedom is not free. These stones honor every man and woman who has served in the armed forces of the United States, those who never came home, and the families who kept faith while they were away.', '\u2022 Walk between them toward the Honor Wall and the seven service emblems.'], pal: PAL_BLACK};
    for (const [sx, word, sub] of [[-1, 'FREEDOM', 'Honoring all who served'], [1, 'SACRIFICE', 'Remembering all who gave']]) { const x = sx * 5.7;
      K.box(7.0, 1.9, 0.6, 0x9b958b, [x, 0.95, 12.2], null, f); K.box(7.3, 0.16, 0.78, 0xd0c9bc, [x, 1.98, 12.2], null, f); K.box(7.4, 0.2, 1.0, 0x8a847a, [x, 0.1, 12.2], null, f);
      hot(engrave(1024, 230, '#141416', [[word, 120, 1], [sub, 40, 0]], '#e3c278'), 5.8, 1.3, P(x, 1.02, 12.52), ry, wingInfo); rect(x, 12.2, 3.6, 0.42); }
    /* crushed-granite riprap slope + weathered vertical-plank timber wall with the seven service emblems */
    const crush = mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#9d988f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const g0 = 120 + rnd() * 105 | 0, cx = rnd() * w, cy = rnd() * h, r = 3 + rnd() * 8;
      x.fillStyle = 'rgb(' + g0 + ',' + (g0 - 3) + ',' + (g0 - 8) + ')'; x.beginPath(); const k = 4 + (rnd() * 3 | 0); for (let j = 0; j < k; j++) { const a = j / k * 6.283 + rnd() * 0.6; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8); } x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(cx - r * 0.5, cy + r * 0.5, r, 1.5); } }), 0.33, 0.33);
    const sh = new T.Shape([new T.Vector2(-4, 0), new T.Vector2(-10.2, 3.0), new T.Vector2(-12.4, 3.0), new T.Vector2(-12.4, 0)]);
    const wg = new T.ExtrudeGeometry(sh, {depth: 25, bevelEnabled: false}); wg.rotateY(-Math.PI / 2); wg.translate(12.5, 0, 0); grp.add(new T.Mesh(wg, lam({map: crush})));
    const plank = mkTex(cvs(512, 256, (x, w, h) => { const n = 16; for (let i = 0; i < n; i++) { const g0 = 128 + rnd() * 40 | 0; x.fillStyle = 'rgb(' + (g0 + 8) + ',' + (g0 + 2) + ',' + (g0 - 8) + ')'; x.fillRect(i * w / n, 0, w / n, h);
        for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(70,60,50,' + (0.08 + rnd() * 0.14) + ')'; x.lineWidth = 1; const xx = i * w / n + rnd() * w / n; x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx + (rnd() - 0.5) * 4, h); x.stroke(); }
        x.fillStyle = 'rgba(40,32,26,0.55)'; x.fillRect(i * w / n, 0, 2, h); x.fillStyle = 'rgba(60,50,40,0.5)'; x.beginPath(); x.arc(i * w / n + 8, h * 0.2, 1.6, 0, 7); x.arc(i * w / n + 8, h * 0.8, 1.6, 0, 7); x.fill(); } }), 22 / 6, 1);
    const WZ = -11.6, WY = 3.0, WH = 3.7; const wall = new T.Mesh(new T.BoxGeometry(23, WH, 0.16), lam({map: plank})); wall.position.set(0, WY + WH / 2, WZ); grp.add(wall);
    for (let x = -11.4; x <= 11.41; x += 2.85) K.box(0.18, WH + 0.2, 0.18, 0x6a6258, [x, WY + WH / 2, WZ - 0.17], null, f);
    K.box(23.3, 0.12, 0.34, 0x7d756b, [0, WY + WH + 0.06, WZ], null, f);
    for (const sx of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(6, 2.8, 0.14), lam({map: mkTex(plank.image, 6 / 6, 0.8)})); m.position.set(sx * (11.5 + 2.6), 1.4, WZ + 1.5); m.rotation.y = -sx * 0.52; grp.add(m); }
    rect(0, -8.3, 12.6, 4.3);
    const EMB = [
      ['01-merchant-marine', 'UNITED STATES MERCHANT MARINE', '1775', ['Civilian mariners who carry the nation\u2019s cargo and supplies in peace and in war. Their service traces back to 1775, when merchant sailors armed their ships in the Revolution.', 'In World War II about 1 in 26 mariners serving aboard merchant ships died in the line of duty, the highest casualty rate of any U.S. service.']],
      ['02-army', 'UNITED STATES ARMY', '1775', ['Established June 14, 1775 by the Continental Congress, the oldest branch of the U.S. armed forces.', 'Motto: \u201cThis We\u2019ll Defend.\u201d']],
      ['03-marine-corps', 'UNITED STATES MARINE CORPS', '1775', ['Founded November 10, 1775 by the Continental Congress, with its first recruits raised in Philadelphia.', 'Motto: \u201cSemper Fidelis\u201d, Always Faithful.']],
      ['04-coast-guard', 'UNITED STATES COAST GUARD', '1790', ['Founded August 4, 1790 as the Revenue Cutter Service, proposed by Treasury Secretary Alexander Hamilton. Search and rescue, safety and security on America\u2019s waters.', 'Motto: \u201cSemper Paratus\u201d, Always Ready.']],
      ['05-navy', 'UNITED STATES NAVY', '1775', ['Founded October 13, 1775, when the Continental Congress authorized the first armed ships.', 'Unofficial motto: \u201cNon sibi sed patriae\u201d, Not for self but for country.']],
      ['06-air-force', 'UNITED STATES AIR FORCE', '1947', ['Became a separate service on September 18, 1947, growing out of the Army Air Forces of World War II.', 'Core values: Integrity first, service before self, excellence in all we do.']],
      ['07-space-force', 'UNITED STATES SPACE FORCE', '2019', ['Established December 20, 2019, the newest branch of the U.S. armed forces, organized within the Department of the Air Force.', 'Motto: \u201cSemper Supra\u201d, Always Above.']]];
    const ER = 0.9, EY = WY + 1.95; EMB.forEach(([img, name, yr, lines], i) => { const x = -8.1 + i * 2.7;
      K.cyl(ER + 0.07, ER + 0.07, 0.07, 0x8f7444, [x, EY, WZ + 0.1], 40, [90, 0, 0], f);
      const info = {title: name, sub: 'Est. ' + yr + ' \u00b7 the Memorial Plaza emblem wall', lines, pal: PAL_NAVY};
      hot(MEM_IMG + 'emblem-' + img + '.webp', ER * 2, ER * 2, P(x, EY, WZ + 0.15), ry, info, {circle: true, alpha: true});
      hot(engrave(512, 90, '#3a2a18', [[name.replace('UNITED STATES ', 'U.S. ') + ' \u00b7 ' + yr, 30, 1]], '#e6c98a'), 2.1, 0.37, P(x, WY + 0.62, WZ + 0.1), ry, info); });
    /* Honor Wall: concrete wall with four dark bronze plaques */
    const HZ = -3.1; K.box(13.0, 2.55, 0.6, 0xbcb5a9, [0, 1.275, HZ], null, f); K.box(13.4, 0.16, 0.82, 0xd7d1c5, [0, 2.63, HZ], null, f); K.box(13.6, 0.18, 1.3, 0x9d978c, [0, 0.09, HZ], null, f);
    for (const x of [-6.2, 6.2]) K.box(0.6, 2.75, 0.72, 0xa9a295, [x, 1.375, HZ], null, f);
    const HONOR = [
      ['WAMPANOAG', 'People of the First Light', ['For more than 12,000 years the Wampanoag and their ancestors have lived on these lands and waters of southeastern New England, fishing the rivers, planting the fields and keeping the seasons.', 'In 1621 the Wampanoag leader Ousamequin (Massasoit) made a treaty of peace with the Plymouth colonists.', 'Wampanoag men served in the American Revolution and in America\u2019s wars ever since. The Wampanoag Nation lives on here today.']],
      ['ENGLISH', 'The colonists of 1620 and after', ['In 1620 the Mayflower carried English settlers to Plymouth, in the Wampanoag homeland. With Wampanoag help the colony survived its first winters.', 'English farmers, millers and ironworkers settled the inland towns along these rivers and ponds, clearing the fields and raising the stone walls still seen across the region.', 'We remember them, and the hard history shared by both peoples.']],
      ['AMERICANS', 'All who answered the call', ['From the Minutemen of 1775 to today, Americans from this region have served in the Revolution, the War of 1812, the Civil War, both World Wars, Korea, Vietnam, the Gulf, Iraq and Afghanistan, and in peacetime around the world.', 'We honor all who served, those who never came home, and the families who waited for them.']],
      ['FOREIGNERS', 'Friends from other lands', ['We honor the people of other nations who stood with America: Lafayette, Rochambeau and the soldiers and sailors of France; von Steuben, Pulaski and Kosciuszko in the Revolution; and the allies who fought beside Americans in two World Wars and since.', 'And the immigrants from every land who came here, built these towns, and served in uniform.']]];
    HONOR.forEach(([t, sub, lines], i) => { const x = -4.65 + i * 3.1, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 572; drawPlaque(cv, {title: t, sub, lines, fs: 30}, PAL_BRONZE);
      K.box(2.92, 1.66, 0.06, 0x5a4428, [x, 1.12, HZ + 0.31], null, f);
      hot(cv, 2.8, 1.564, P(x, 1.12, HZ + 0.35), ry, {title: 'HONOR WALL: ' + t, sub, lines, pal: PAL_BRONZE}); });
    hot(engrave(1024, 96, granite('#bcb5a9', ['#aca598', '#cbc4b8', '#9f988c'], 3000), [['HONOR WALL', 64, 1]], '#3c3832'), 5.2, 0.49, P(0, 2.28, HZ + 0.31), ry,
      {title: 'THE HONOR WALL', sub: 'Wampanoag \u00b7 English \u00b7 Americans \u00b7 Foreigners', lines: ['Four bronze plaques honor the peoples whose lives and service shaped this land: the Wampanoag, the English, the Americans, and the friends from foreign lands who stood with them.', 'Point at a plaque and click to read it.'], pal: PAL_BRONZE});
    rect(0, HZ, 6.6, 0.55);
    for (let x = -5.6; x <= 5.61; x += 1.4) if (Math.abs(x) > 1.6) K.sph(0.42, 0x3e6b34, [x, 0.3, HZ + 0.9], [1.3, 0.75, 0.9], 8, null, f);
    /* First Responders & Volunteer Service Monument: polished red granite, two pillars under an arched lintel, on a rough granite base */
    const redM = new T.MeshPhongMaterial({map: mkTex(granite('#8a3a30', ['#a24a3c', '#6e2a24', '#b36a5a', '#4a1c18'], 7000), 1, 1), shininess: 70, specular: 0x553333});
    const MX = -10.2, MZ = 0.8, redImg = granite('#86382f', ['#9f483b', '#6b2a23', '#b06656', '#4a1c18'], 5000);
    K.box(3.4, 0.75, 1.25, 0x9a6d61, [MX, 0.375, MZ], null, f);
    for (const sx of [-0.78, 0.78]) { const pm = new T.Mesh(new T.BoxGeometry(0.9, 2.0, 0.44), redM); pm.position.set(MX + sx, 0.75 + 1.0, MZ); grp.add(pm); }
    { const s2 = new T.Shape(); s2.moveTo(-1.6, 0); s2.lineTo(1.6, 0); s2.lineTo(1.6, 0.62); s2.quadraticCurveTo(0, 1.05, -1.6, 0.62); s2.closePath();
      const lg = new T.ExtrudeGeometry(s2, {depth: 0.46, bevelEnabled: false}); lg.translate(0, 0, -0.23); const lm = new T.Mesh(lg, redM); lm.position.set(MX, 2.75, MZ); grp.add(lm); }
    const monInfo = {title: 'FIRST RESPONDERS & VOLUNTEER SERVICE MONUMENT', sub: 'Polished red granite \u00b7 Raynham Memorial Park', lines: ['Honoring the police officers, firefighters, EMTs, dispatchers and volunteers who serve this community, day and night.', 'Many New England fire companies began as volunteer \u201chose\u201d companies, neighbors who answered the alarm bell and ran the hand-pumped engines themselves.', 'Take a seat on the black granite benches and remember those who answer the call.'], pal: PAL_RED};
    hot(engrave(1024, 230, redImg, [['\u2720', 70, 1], ['FIRST RESPONDERS & VOLUNTEER SERVICE', 50, 1], ['MONUMENT', 44, 1]], '#f2dccd'), 2.9, 0.65, P(MX, 3.12, MZ + 0.24), ry, monInfo);
    hot(engrave(300, 600, redImg, [['HONORING', 34, 1], ['ALL POLICE,', 30, 0], ['FIREFIGHTERS,', 30, 0], ['EMTs AND', 30, 0], ['DISPATCHERS', 30, 0], ['WHO SERVE', 30, 0], ['OUR TOWNS', 30, 0]], '#f2dccd'), 0.76, 1.52, P(MX - 0.78, 1.8, MZ + 0.225), ry, monInfo);
    hot(engrave(300, 600, redImg, [['IN HONOR', 34, 1], ['OF THE', 30, 0], ['VOLUNTEERS', 30, 0], ['WHO ANSWER', 30, 0], ['THE CALL,', 30, 0], ['DAY AND', 30, 0], ['NIGHT', 30, 0]], '#f2dccd'), 0.76, 1.52, P(MX + 0.78, 1.8, MZ + 0.225), ry, monInfo);
    rect(MX, MZ, 1.8, 0.7);
    const blackM = new T.MeshPhongMaterial({color: 0x141416, shininess: 95, specular: 0x8a8a90});
    for (const sx of [-1.35, 1.35]) { const bx = MX + sx, bz = MZ + 3.0; K.box(2.5, 0.08, 1.6, 0xb7b1a6, [bx, 0.04, bz], null, f);
      const seat = new T.Mesh(new T.BoxGeometry(2.0, 0.14, 0.55), blackM); seat.position.set(bx, 0.47, bz); grp.add(seat);
      for (const lx of [-0.7, 0.7]) { const lg2 = new T.Mesh(new T.BoxGeometry(0.32, 0.4, 0.48), blackM); lg2.position.set(bx + lx, 0.28, bz); grp.add(lg2); } }
    /* cobblestone ground flag behind a low black wrought-iron fence, between the Four Freedoms and the First Amendment signs */
    const FX = 10.4, FZ = 0.6, TIL = -62, nY = Math.sin(-TIL * D2R), nZ = Math.cos(-TIL * D2R);
    K.box(7.0, 0.22, 4.0, 0xb5afa4, [FX, 0.11, FZ], null, f);
    K.box(6.4, 3.5, 0.36, 0x8a847a, [FX, 0.95 - 0.21 * nY, FZ - 0.21 * nZ], [TIL, 0, 0], f);
    { const fm = new T.Mesh(new T.PlaneGeometry(6.0, 3.17), lam({map: mkTex(cobbleFlag())})); fm.position.set(FX, 0.95, FZ); fm.rotation.x = TIL * D2R; grp.add(fm); }
    { const hx = 4.0, hz = 2.35, H = 0.85, pk = (x, z) => K.box(0.028, H, 0.028, 0x121212, [x, H / 2, z], null, f);
      for (let x = -hx; x <= hx + 0.01; x += 0.16) { pk(FX + x, FZ - hz); pk(FX + x, FZ + hz); } for (let z = -hz + 0.16; z < hz; z += 0.16) { pk(FX - hx, FZ + z); pk(FX + hx, FZ + z); }
      for (const y of [0.12, H - 0.06]) { K.box(2 * hx, 0.035, 0.035, 0x121212, [FX, y, FZ - hz], null, f); K.box(2 * hx, 0.035, 0.035, 0x121212, [FX, y, FZ + hz], null, f);
        K.box(0.035, 0.035, 2 * hz, 0x121212, [FX - hx, y, FZ], null, f); K.box(0.035, 0.035, 2 * hz, 0x121212, [FX + hx, y, FZ], null, f); }
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { K.box(0.08, H + 0.15, 0.08, 0x121212, [FX + sx * hx, (H + 0.15) / 2, FZ + sz * hz], null, f); K.sph(0.07, 0x121212, [FX + sx * hx, H + 0.2, FZ + sz * hz], null, 6, null, f); } }
    rect(FX, FZ, 4.1, 2.45);
    hot(engrave(1024, 200, '#121212', [['THE STARS AND STRIPES', 60, 1], ['laid in cobblestone \u00b7 Raynham Memorial Park', 32, 0]], '#e3c278'), 1.9, 0.37, P(FX, 0.6, FZ + 2.42), ry,
      {title: 'THE COBBLESTONE FLAG', sub: 'A sculpted ground flag of red, white and blue stone', lines: ['Thirteen stripes for the thirteen original colonies and fifty stars for the fifty states, laid stone by stone in the lawn of the memorial.', 'The low wrought-iron fence keeps it a quiet place of respect: please admire it from the walk.'], pal: PAL_NAVY});
    const SIGNS = [[FX - 5.75, 'THE FRANKLIN D. ROOSEVELT FOUR FREEDOMS', ['\u2605 Freedom of Speech', '\u2605 Freedom of Worship', '\u2605 Freedom from Want', '\u2605 Freedom from Fear'], 'State of the Union Address \u00b7 January 6, 1941',
        ['In his State of the Union address of January 6, 1941, President Franklin D. Roosevelt named four freedoms that people everywhere in the world ought to enjoy:', '\u2022 Freedom of speech and expression', '\u2022 Freedom of every person to worship God in his own way', '\u2022 Freedom from want', '\u2022 Freedom from fear']],
      [FX + 5.75, 'FOUR PILLARS OF THE U.S. CONSTITUTION', ['\u2605 Freedom of Speech', '\u2605 Freedom of the Press', '\u2605 Freedom to Assemble', '\u2605 Freedom of Religion'], 'The First Amendment \u00b7 Bill of Rights, 1791',
        ['The First Amendment to the Constitution, ratified in 1791 as part of the Bill of Rights, protects:', '\u2022 Freedom of speech', '\u2022 Freedom of the press', '\u2022 The right of the people peaceably to assemble and to petition the government', '\u2022 Freedom of religion']]];
    for (const [x, title, list, foot, more] of SIGNS) { const z = FZ + 0.9;
      for (const sx of [-1.02, 1.02]) { K.box(0.22, 2.75, 0.22, 0x4a3220, [x + sx, 1.375, z], null, f); K.cone(0.19, 0.24, 0x3a2616, [x + sx, 2.87, z], 4, [0, 45, 0], f); }
      K.box(2.0, 1.32, 0.07, 0x3e2816, [x, 1.86, z], null, f);
      hot(woodSign(1024, 760, title, list.concat([foot]), {tfs: 64, bfs: 48}), 2.25, 1.67, P(x, 1.86, z + 0.06), ry, {title, sub: foot, lines: more, pal: PAL_WOOD}, {alpha: true}); }
    /* natural granite boulders with verdigris bronze heritage plaques */
    const BOULD = [[-17.2, -2.2, 22, 'WAMPANOAG HOMELAND', ['For more than 12,000 years the Wampanoag, the People of the First Light, have lived on these lands and waters.'], ['The pond, the streams and the woods around it were part of the homeland of the Wampanoag, whose name means \u201cPeople of the First Light\u201d.', 'Their descendants, the Mashpee and Aquinnah Wampanoag tribes and other Wampanoag communities, live in southeastern Massachusetts today.']],
      [-16.6, 6.2, 30, 'STONE OF THE LAND', ['Carried here by glaciers more than 15,000 years ago, the stone of New England\u2019s walls, mills and memorials.'], ['New England granite was carried and dropped by the ice sheets of the last Ice Age.', 'Generations of farmers cleared these boulders from their fields, and stonecutters shaped them into walls, foundations, mill stones and memorials.']],
      [17.3, 6.4, -30, 'MANY NATIONS, ONE COMMUNITY', ['Wampanoag \u00b7 English \u00b7 Americans \u00b7 Foreigners: all who made this place home, and all who served to keep it free.'], ['This memorial park honors all the peoples who shaped this land: the Wampanoag, the English colonists, the Americans of every generation, and the friends and newcomers from foreign lands.', 'Their stories are told on the Honor Wall at the heart of the plaza.']]];
    for (const [x, z, rot, t, short, more] of BOULD) { K.add(new T.IcosahedronGeometry(1, 1), 0x8f8a80, [x, 0.42, z], [rnd() * 20, rot + rnd() * 30, rnd() * 10], [1.55, 0.95, 1.2], f);
      K.add(new T.IcosahedronGeometry(1, 0), 0x837d73, [x + 1.2, 0.25, z - 0.4], [rnd() * 40, rnd() * 90, 0], [0.7, 0.45, 0.6], f);
      const R = rot * D2R, lx = x + Math.sin(R) * 1.02, lz = z + Math.cos(R) * 1.02;
      K.box(0.98, 0.68, 0.04, 0x6e5532, [lx, 0.74, lz], [-24, rot, 0], f);
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 680; drawPlaque(cv, {title: t, lines: short, fs: 46}, PAL_VERD);
      hot(cv, 0.92, 0.61, P(lx + Math.sin(R) * 0.035, 0.75 + 0.015, lz + Math.cos(R) * 0.035), ry + rot, {title: t, sub: 'Heritage boulder \u00b7 Raynham Memorial Park', lines: more, pal: PAL_VERD}, {rx: -24});
      (st.perch = st.perch || []).push(P(x, 1.33, z)); rect(x, z, 1.4, 1.2); }
    for (const [x, z] of [[-2.6, 9.5], [2.6, 9.5], [-13.8, 6.6], [13.8, 6.6]]) lamp(K, G, mul(f, K.frame(x, 0, z, 0)));
    if (NIGHT && !lite) for (const [x, y, z] of [[0, 3.2, -6], [-10, 2.5, 3], [10, 2.5, 3]]) { const L = new T.PointLight(0xffd8a0, 1.1, 18, 2); L.position.set(...P(x, y, z)); g.add(L); }
    { const RP = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, q = P(Math.sin(a) * 22, 0, 3 + Math.cos(a) * 22); RP.push([q[0], q[2]]); } g.add(ribbon(RP, -1.1, 1.1, 0.034, 0.034, lam({map: TEX.asphalt}), 2.6)); }   // the Memorial Loop path around the plaza
    st.memorial = {x: c.x, z: c.z, ry, honor: P(0, 1.5, HZ), wall: P(0, EY, WZ)}; }

  /* ---------- THE BANDSTAND: classic New England open-air bandstand on the north green, lawn benches facing it ---------- */
  { const c = at(BAND.s, BAND.d), ry = ryFacing(-c.nx, -c.nz), f = K.frame(c.x, 0, c.z, ry), yaw = ry * D2R, P = (lx, y, lz) => { const q = loc(c.x, c.z, ry, lx, lz); return [q[0], y, q[1]]; };
    const grp = new T.Group(); grp.position.set(c.x, 0, c.z); grp.rotation.y = yaw; g.add(grp);
    const R0 = 5.6, HB = 1.3, FLOOR = 1.49, CR = 5.25, HC = 3.25, YT = FLOOR + HC, AP = CR * Math.cos(Math.PI / 8), FL = 2 * CR * Math.sin(Math.PI / 8), WH = 0xf5f3ec;
    const base = new T.Mesh(new T.CylinderGeometry(R0, R0 + 0.18, HB, 8), lam({map: mkTex(TEX.fieldstone.image, 6, 0.5)})); base.rotation.y = Math.PI / 8; base.position.y = HB / 2; grp.add(base);
    K.cyl(R0 + 0.28, R0 + 0.28, 0.14, 0xd6cfc2, [0, HB + 0.07, 0], 8, [0, 22.5, 0], f);
    K.cyl(R0 + 0.12, R0 + 0.12, 0.05, 0x9b7b56, [0, HB + 0.165, 0], 8, [0, 22.5, 0], f);
    K.box(1.0, 0.5, 0.06, 0x6a5a48, [0, 0.55, -R0 * Math.cos(Math.PI / 8) - 0.12], null, f);   // under-stage door at the back
    /* granite steps on the pond side */
    const NS = 7, rise = FLOOR / NS, z0 = R0 * Math.cos(Math.PI / 8) + 0.2;
    for (let k = 1; k < NS; k++) { const top = FLOOR - k * rise; K.box(3.4, top, 0.34, 0xbdb6a9, [0, top / 2, z0 + (k - 0.5) * 0.34], null, f); }
    const zEnd = z0 + (NS - 1) * 0.34, sl = Math.hypot(zEnd - z0, FLOOR), sa = Math.atan2(FLOOR, zEnd - z0) / D2R;
    for (const sx of [-1.85, 1.85]) { K.box(0.32, FLOOR + 0.05, 0.5, 0xa9a295, [sx, (FLOOR + 0.05) / 2, z0 + 0.2], null, f); K.box(0.3, 0.5, 0.4, 0xa9a295, [sx, 0.25, zEnd], null, f);
      K.cyl(0.05, 0.05, 0.95, WH, [sx, FLOOR + 0.5, z0 + 0.1], 8, null, f); K.cyl(0.05, 0.05, 0.95, WH, [sx, 0.98, zEnd - 0.1], 8, null, f);
      K.box(0.07, 0.07, sl + 0.2, WH, [sx, FLOOR / 2 + 0.95, (z0 + zEnd) / 2], [sa, 0, 0], f); }
    /* eight classical columns, railing with bunting, frieze, warm stage lights */
    for (let i = 0; i < 8; i++) { const a = (22.5 + 45 * i) * D2R, x = Math.sin(a) * CR, z = Math.cos(a) * CR;
      K.box(0.52, 0.22, 0.52, WH, [x, FLOOR + 0.11, z], [0, 22.5 + 45 * i, 0], f); K.cyl(0.25, 0.27, 0.12, WH, [x, FLOOR + 0.28, z], 12, null, f);
      K.cyl(0.15, 0.19, HC - 0.62, WH, [x, FLOOR + 0.34 + (HC - 0.62) / 2, z], 12, null, f);
      K.cyl(0.27, 0.17, 0.2, WH, [x, YT - 0.2, z], 12, null, f); K.box(0.56, 0.1, 0.56, WH, [x, YT - 0.05, z], [0, 22.5 + 45 * i, 0], f);
      for (const s of [-1, 1]) K.box(0.08, 0.5, 0.5, WH, [x + Math.cos(a) * s * 0.42, YT - 0.32, z - Math.sin(a) * s * 0.42], [0, 22.5 + 45 * i + s * 0, 45], f); }
    const bulbs = NIGHT ? 0xffcf70 : 0xffe2a8;
    for (let i = 0; i < 8; i++) { const b = 45 * i, br = b * D2R, mx = Math.sin(br) * AP, mz = Math.cos(br) * AP, tx = Math.cos(br), tz = -Math.sin(br);
      K.box(FL + 0.5, 0.44, 0.3, WH, [Math.sin(br) * (AP + 0.05), YT + 0.22, Math.cos(br) * (AP + 0.05)], [0, b, 0], f);
      K.box(FL + 0.6, 0.08, 0.42, 0xe4ded0, [Math.sin(br) * (AP + 0.05), YT + 0.47, Math.cos(br) * (AP + 0.05)], [0, b, 0], f);
      for (const u of [-1.25, 0, 1.25]) { G.sph(0.075, bulbs, [mx + tx * u + Math.sin(br) * 0.2, YT - 0.06, mz + tz * u + Math.cos(br) * 0.2], null, 8, null, f); K.cyl(0.01, 0.01, 0.1, 0x222222, [mx + tx * u + Math.sin(br) * 0.2, YT + 0.0, mz + tz * u + Math.cos(br) * 0.2], 4, null, f); }
      if (i === 0) continue;
      for (const y of [FLOOR + 0.95, FLOOR + 0.14]) K.box(FL - 0.45, y > 2 ? 0.09 : 0.07, y > 2 ? 0.14 : 0.1, WH, [mx, y, mz], [0, b, 0], f);
      for (let k = 0; k < 9; k++) { const u = -(FL - 0.8) / 2 + k * (FL - 0.8) / 8; K.cyl(0.032, 0.032, 0.78, WH, [mx + tx * u, FLOOR + 0.54, mz + tz * u], 6, null, f); }
      for (const [r0, r1, col] of [[0, 0.32, 0x2c3a7a], [0.32, 0.52, 0xf4f1ea], [0.52, 0.72, 0xb3262c]]) K.add(new T.RingGeometry(Math.max(r0, 0.001), r1, 14, 1, Math.PI, Math.PI), col, [Math.sin(br) * (AP + 0.09), FLOOR + 0.9, Math.cos(br) * (AP + 0.09)], [0, b, 0], null, f); }
    /* roof: shingled octagonal hip roof, painted soffit, cupola and finial */
    const roofT = mkTex(TEX.shingle.image, 6, 2.5); const roof = new T.Mesh(new T.ConeGeometry(6.5, 2.5, 8, 1, false), lam({map: roofT, color: 0x9fb0a6})); roof.rotation.y = Math.PI / 8; roof.position.y = YT + 0.52 + 1.25; grp.add(roof);
    { const sf = new T.Mesh(new T.CircleGeometry(6.5, 8), lam({color: 0xe9e3d2, side: T.DoubleSide})); sf.rotation.set(Math.PI / 2, 0, Math.PI / 8); sf.position.y = YT + 0.5; grp.add(sf); }
    const AX = YT + 0.52 + 2.5; K.cyl(0.62, 0.62, 0.85, WH, [0, AX - 0.1, 0], 8, [0, 22.5, 0], f); for (let i = 0; i < 8; i++) { const a = (45 * i) * D2R; K.box(0.3, 0.45, 0.04, 0x3a4552, [Math.sin(a) * 0.58, AX - 0.05, Math.cos(a) * 0.58], [0, 45 * i, 0], f); }
    K.cone(0.9, 0.95, 0x6f8077, [0, AX + 0.8, 0], 8, [0, 22.5, 0], f); K.cyl(0.03, 0.03, 0.8, 0xd4af37, [0, AX + 1.6, 0], 6, null, f); K.sph(0.11, 0xd4af37, [0, AX + 1.5, 0], null, 8, null, f);
    /* pendant lantern + stage: chairs and music stands in a half circle */
    K.cyl(0.015, 0.015, 0.9, 0x222222, [0, YT + 0.05, 0], 4, null, f); G.cyl(0.24, 0.18, 0.42, bulbs, [0, YT - 0.6, 0], 8, null, f); K.cone(0.32, 0.28, 0x1e2622, [0, YT - 0.25, 0], 8, null, f);
    for (let k = 0; k < 7; k++) { const a = (-60 + k * 20) * D2R, x = Math.sin(a) * 2.6, z = -Math.cos(a) * 2.6 + 0.6, fr = mul(f, K.frame(x, FLOOR, z, ryFacing(-x, 4 - z)));
      K.box(0.42, 0.04, 0.4, 0x2b2b2b, [0, 0.45, 0], null, fr); K.box(0.42, 0.42, 0.04, 0x2b2b2b, [0, 0.68, -0.19], null, fr); for (const [lx, lz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) K.box(0.03, 0.45, 0.03, 0x222222, [lx, 0.225, lz], null, fr);
      K.cyl(0.012, 0.012, 1.1, 0x222222, [0, 0.55, 0.55], 4, null, fr); K.box(0.46, 0.32, 0.02, 0x222222, [0, 1.15, 0.58], [-20, 0, 0], fr); }
    K.cyl(0.32, 0.32, 0.4, 0xc0392b, [0, FLOOR + 0.2, -2.6], 14, null, f); K.cyl(0.3, 0.3, 0.02, 0xf4f1ea, [0, FLOOR + 0.41, -2.6], 14, null, f);
    /* name board on the front frieze */
    { const nc = cvs(1024, 120, (x, w, h) => { x.fillStyle = '#f5f3ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f3b2d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 70px Georgia, serif'; x.fillText('RAYNHAM BANDSTAND', w / 2, h / 2 + 4); });
      const nm = new T.Mesh(new T.PlaneGeometry(3.4, 0.4), new T.MeshBasicMaterial({map: mkTex(nc), toneMapped: false})); nm.position.set(0, YT + 0.22, AP + 0.21); grp.add(nm); }
    if (NIGHT && !lite) for (const [x, z] of [[0, 2.2], [0, -2.2]]) { const L = new T.PointLight(0xffc070, 1.3, 16, 2); L.position.set(...P(x, YT - 0.4, z)); g.add(L); }
    /* lawn seating facing the stage + aisle to the pond walk */
    const zW = BAND.d - PATH_D - 1.2; K.box(2.4, 0.04, zW - zEnd, 0x55575a, [0, 0.03, (zW + zEnd) / 2], null, f);
    let nb = 0; for (let r = 0; r < 4; r++) for (const x of [-8.2, -5.6, -3.0, 3.0, 5.6, 8.2]) { const z = 9.4 + r * 2.5 + x * x / 70; bench(K, mul(f, K.frame(x, 0, z, ryFacing(-x, -z)))); nb++; }
    for (const [x, z, col] of [[-13, 11, 0xc0392b], [12.5, 13, 0x2a6fb0], [-12, 16.5, 0xe2b42b]]) { K.box(1.7, 0.02, 1.4, col, [x, 0.02, z], [0, 18, 0], f); K.box(0.5, 0.25, 0.35, 0x8a6a46, [x + 0.4, 0.13, z - 0.3], [0, 18, 0], f); }
    for (const sx of [-1, 1]) lamp(K, G, mul(f, K.frame(sx * 2.7, 0, zEnd + 1.4, 0)));
    const bandInfo = {title: 'THE RAYNHAM BANDSTAND', sub: 'A New England tradition', lines: ['Octagonal bandstands like this one stood on town greens all over New England from the late 1800s, when nearly every town had its own brass band.', '\u2022 Summer evening concerts, Fourth of July and Memorial Day ceremonies', '\u2022 Raised fieldstone stage, granite steps, eight columns, a shingled roof with a cupola', '\u2022 Climb the steps and take a bow!'], pal: PAL_NAVY};
    hot(cvs(512, 60, (x, w, h) => { x.fillStyle = '#1f3b2d'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6e6b0'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ABOUT THE BANDSTAND', w / 2, h / 2 + 2); }), 1.3, 0.15, P(1.9, 1.05, zEnd + 0.24), ry, bandInfo);
    st.band = {x: c.x, z: c.z, yaw, floor: FLOOR + 0.02, zs: z0, ze: zEnd + 0.17}; st.bandstand = {x: c.x, z: c.z, ry}; st.benches2 = nb; }

  /* ---------- carved wooden dedication sign at the entrance ---------- */
  { const s0 = S.entrance, p = frameAt(s0, 18.5, -3.8), ry = ryFacing(p.nx, p.nz), f = K.frame(p.x, 0, p.z, ry), P = (lx, y, lz) => { const q = loc(p.x, p.z, ry, lx, lz); return [q[0], y, q[1]]; };
    for (const sx of [-1.3, 1.3]) { K.box(0.26, 2.9, 0.26, 0x4a3220, [sx, 1.45, 0], null, f); K.cone(0.22, 0.28, 0x3a2616, [sx, 3.04, 0], 4, [0, 45, 0], f); }
    K.box(2.45, 1.3, 0.08, 0x3e2816, [0, 1.85, 0], null, f);
    for (const sx of [-0.9, 0, 0.9]) K.sph(0.38, 0x4f7a35, [sx, 0.22, 0.5], [1.3, 0.7, 0.9], 8, null, f);
    hot(woodSign(1024, 640, 'RAYNHAM MEMORIAL PARK', ['Honoring the Wampanoag, the English,', 'the Americans and the Foreigners', 'who shaped and served this land'], {tfs: 80, bfs: 46}), 2.8, 1.75, P(0, 1.9, 0.07), ry,
      {title: 'RAYNHAM MEMORIAL PARK', sub: 'Dedication', lines: ['This park is dedicated to the Wampanoag, the English, the Americans and the Foreigners: all the peoples whose lives, work and service shaped this land.', '## Visit', '\u2022 The Memorial Plaza with the seven service emblems and the Honor Wall (Stop 3)', '\u2022 The Bandstand on the north green (Stop 5)', '\u2022 The full walking loop around the pond'], pal: PAL_WOOD}, {alpha: true});
    addFoot(p.x, p.z, 2.2); st.dedication = {x: p.x, z: p.z, ry}; }

  /* ---------- plaques + navigation (Next Stop / Previous Stop / Return to Raynham) ---------- */
  const go = id => { const p = stopSpawn(id); ctx.teleport(p[0], p[1], p[2], p[3]); try { ctx.toast(NAMES[id]); } catch (e) {} };
  st.go = go;
  const leaveHome = () => { const sp = window.W3D && W3D.spots && W3D.spots.pondview ? 'pondview' : 'home'; ctx.leave({spot: sp}); };
  ORDER.forEach((id, i) => { const s = STOPS[id], p = frameAt(s.s, s.pd, s.pt), dx = p.nx * s.pf, dz = p.nz * s.pf, ry = ryFacing(dx, dz);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640; drawPlaque(c, TEXTS[id]); const tex = mkTex(c); tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    const dk = lam({color: 0x24262a}), fm = new T.MeshBasicMaterial({map: tex, toneMapped: false});
    const bd = new T.Mesh(new T.BoxGeometry(2.6, 1.625, 0.08), [dk, dk, dk, dk, fm, dk]); bd.position.set(p.x, 2.05, p.z); bd.rotation.y = ry * D2R; g.add(bd);
    const pf = K.frame(p.x, 0, p.z, ry); for (const sx of [-1.2, 1.2]) K.box(0.1, 2.9, 0.1, 0x2b2b2b, [sx, 1.45, -0.07], null, pf); K.box(2.8, 0.1, 0.2, 0xb8963c, [0, 2.92, -0.02], null, pf);
    const R = ry * D2R, put = (lx, y) => [p.x + Math.cos(R) * lx + Math.sin(R) * 0.07, y, p.z - Math.sin(R) * lx + Math.cos(R) * 0.07];
    const nx = ORDER[(i + 1) % ORDER.length], pv = ORDER[(i - 1 + ORDER.length) % ORDER.length];
    button(rootEl, '\u25C0 Previous Stop: ' + NAMES[pv], put(-0.66, 1.02), ry, '#e9c46a', () => go(pv), 1.25);
    button(rootEl, 'Next Stop: ' + NAMES[nx] + ' \u25B6', put(0.66, 1.02), ry, '#FFD700', () => go(nx), 1.25);
    button(rootEl, 'Return to Raynham', put(0, 0.66), ry, '#9ffcff', leaveHome, 1.6); });

  /* ---------- trees (instanced: trunks, leafy crowns, evergreens, soft ground shadows) ---------- */
  { const nT = lite ? 260 : 520, nE = lite ? 70 : 150; const trunkG = new T.CylinderGeometry(0.16, 0.26, 1, 6); trunkG.translate(0, 0.5, 0);
    const crownG = new T.IcosahedronGeometry(1, 1), coneG = new T.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
    const trunks = new T.InstancedMesh(trunkG, lam({color: 0x5a4632}), nT + nE), crowns = new T.InstancedMesh(crownG, lam({color: 0xffffff, flatShading: true}), nT * 2), cones = new T.InstancedMesh(coneG, lam({color: 0xffffff, flatShading: true}), nE * 2);
    const shG = new T.CircleGeometry(1, 12); shG.rotateX(-Math.PI / 2); const shadows = new T.InstancedMesh(shG, new T.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false}), nT + nE);
    const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sc = new T.Vector3(), C = new T.Color(), E = new T.Euler(); let it = 0, ic = 0, ie = 0, is = 0;
    const greens = ['#4f7a35', '#5e8a3c', '#6b8f3a', '#3f6a30', '#7d9a45', '#56803a', '#b8922e', '#c27a2c', '#a8a050'];
    const ok = (x, z, d, r) => !near(x, z, r) && !(d > ROAD_D - ROAD_W / 2 - 3 - r * 0.3 && d < ROAD_D + ROAD_W / 2 + 3 + r * 0.3) && !rects.some(q => Math.hypot(q.x - x, q.z - z) < 12);
    const place = (ever, dmin, dmax) => { for (let tries = 0; tries < 40; tries++) { const s = rnd(), d = dmin + rnd() * (dmax - dmin), p = at(s, d); if (!ok(p.x, p.z, d, ever ? 1.5 : 2)) continue;
        const h = ever ? 1.2 : 2.6 + rnd() * 2.6, r = ever ? 2.2 : 2.4 + rnd() * 2.2; Q.identity();
        M.compose(V.set(p.x, 0, p.z), Q, Sc.set(1 + rnd() * 0.5, h, 1 + rnd() * 0.5)); trunks.setMatrixAt(it++, M);
        M.compose(V.set(p.x, 0.02, p.z), Q, Sc.set(r, 1, r)); shadows.setMatrixAt(is++, M);
        if (ever) { const hh = 7 + rnd() * 6, rr = 2 + rnd() * 1.2; C.set(rnd() < 0.5 ? '#2f5a34' : '#3a6a3a');
          M.compose(V.set(p.x, h * 0.9, p.z), Q, Sc.set(rr, hh * 0.65, rr)); cones.setMatrixAt(ie, M); cones.setColorAt(ie++, C);
          M.compose(V.set(p.x, h + hh * 0.35, p.z), Q, Sc.set(rr * 0.7, hh * 0.55, rr * 0.7)); cones.setMatrixAt(ie, M); cones.setColorAt(ie++, C.offsetHSL(0, 0, 0.03)); }
        else { C.set(greens[Math.floor(rnd() * (rnd() < 0.8 ? 6 : greens.length))]); E.set(0, rnd() * 6, 0); Q.setFromEuler(E);
          M.compose(V.set(p.x, h + r * 0.75, p.z), Q, Sc.set(r, r * 0.85, r)); crowns.setMatrixAt(ic, M); crowns.setColorAt(ic++, C);
          M.compose(V.set(p.x + (rnd() - 0.5) * r * 0.8, h + r * 1.35, p.z + (rnd() - 0.5) * r * 0.8), Q, Sc.set(r * 0.7, r * 0.65, r * 0.7)); crowns.setMatrixAt(ic, M); crowns.setColorAt(ic++, C.offsetHSL(0.01, 0, 0.04)); }
        return true; } return false; };
    const nNear = Math.round(nT * 0.45); for (let i = 0; i < nNear; i++) place(false, 10.5, 118); for (let i = nNear; i < nT; i++) place(false, 142, 270);
    for (let i = 0; i < nE; i++) place(true, i < nE / 3 ? 16 : 142, i < nE / 3 ? 118 : 290);
    trunks.count = it; crowns.count = ic; cones.count = ie; shadows.count = is;
    [shadows, trunks, crowns, cones].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; g.add(m); });
    st.trees = it; }

  /* ---------- waterfowl: Canada geese + mallards (instanced, ~30 Hz updates) ---------- */
  { const mk = fn => { const B = kit(T); fn(B); const m = B.build(); m.material.dispose(); return m.geometry; };
    const gooseG = mk(B => { B.sph(0.2, 0x76685a, [0, 0.3, -0.02], [0.95, 0.8, 1.75]); B.sph(0.15, 0xc8baa2, [0, 0.27, 0.18], [1.05, 0.95, 1.1]); B.sph(0.12, 0xf2eee6, [0, 0.22, -0.28], [1, 0.7, 1.2]);
      B.box(0.2, 0.06, 0.16, 0x1b1b1b, [0, 0.36, -0.38], [-15, 0, 0]); B.sph(0.13, 0x5e5246, [0, 0.36, -0.06], [1.15, 0.45, 1.6]);
      B.cyl(0.04, 0.05, 0.36, 0x151515, [0, 0.52, 0.27], 6, [-18, 0, 0]); B.sph(0.065, 0x151515, [0, 0.72, 0.33], [0.9, 0.9, 1.3]); B.sph(0.05, 0xf4f4f0, [0, 0.705, 0.31], [1.4, 0.75, 0.9]);
      B.box(0.035, 0.03, 0.08, 0x151515, [0, 0.71, 0.43]); B.cyl(0.015, 0.015, 0.18, 0x222222, [-0.06, 0.09, 0.0], 4); B.cyl(0.015, 0.015, 0.18, 0x222222, [0.06, 0.09, 0.0], 4); });
    const drakeG = mk(B => { B.sph(0.13, 0x9c978e, [0, 0.2, 0], [1, 0.8, 1.7]); B.sph(0.1, 0x6a3524, [0, 0.2, 0.13], [1.05, 1, 1]); B.box(0.12, 0.05, 0.1, 0x1a1a1a, [0, 0.25, -0.22], [-20, 0, 0]);
      B.sph(0.09, 0x5d4a36, [0, 0.26, -0.05], [1.2, 0.4, 1.5]); B.cyl(0.035, 0.04, 0.1, 0xf4f4f0, [0, 0.3, 0.17], 6); B.sph(0.06, 0x1d5a2f, [0, 0.38, 0.19], [0.9, 0.95, 1.2]);
      B.box(0.035, 0.02, 0.07, 0xd9b52e, [0, 0.37, 0.27]); B.cyl(0.012, 0.012, 0.12, 0xe8862a, [-0.04, 0.06, 0], 4); B.cyl(0.012, 0.012, 0.12, 0xe8862a, [0.04, 0.06, 0], 4); });
    const henG = mk(B => { B.sph(0.13, 0x8a6b48, [0, 0.2, 0], [1, 0.8, 1.65]); B.sph(0.09, 0x6f5236, [0, 0.26, -0.05], [1.2, 0.4, 1.5]); B.box(0.1, 0.04, 0.08, 0x5a4026, [0, 0.24, -0.21], [-20, 0, 0]);
      B.cyl(0.035, 0.04, 0.1, 0x7a5c3e, [0, 0.3, 0.16], 6); B.sph(0.057, 0x7c6142, [0, 0.37, 0.18], [0.9, 0.95, 1.2]); B.box(0.035, 0.02, 0.07, 0xd9822e, [0, 0.36, 0.26]);
      B.cyl(0.012, 0.012, 0.12, 0xe8862a, [-0.04, 0.06, 0], 4); B.cyl(0.012, 0.012, 0.12, 0xe8862a, [0.04, 0.06, 0], 4); });
    const mat = lam({vertexColors: true}); const k = lite ? 0.5 : 1;
    const gullG = mk(B => { B.sph(0.12, 0xf6f6f2, [0, 0.21, 0], [0.9, 0.85, 1.9]); B.sph(0.11, 0xa7aeb6, [0, 0.255, -0.05], [1.22, 0.48, 1.8]); B.box(0.13, 0.045, 0.13, 0x141414, [0, 0.25, -0.27], [-8, 0, 0]);
      B.box(0.03, 0.03, 0.03, 0xf4f4f0, [0, 0.255, -0.33]); B.sph(0.062, 0xf8f8f5, [0, 0.33, 0.17], [0.9, 0.95, 1.15]); B.box(0.024, 0.026, 0.075, 0xf0c419, [0, 0.322, 0.25]); B.box(0.026, 0.012, 0.012, 0xd8402a, [0, 0.312, 0.27]);
      B.sph(0.012, 0x111111, [0.04, 0.345, 0.2], null, 4); B.sph(0.012, 0x111111, [-0.04, 0.345, 0.2], null, 4); B.cyl(0.011, 0.011, 0.12, 0xd9a07a, [-0.035, 0.06, 0], 4); B.cyl(0.011, 0.011, 0.12, 0xd9a07a, [0.035, 0.06, 0], 4); });
    const plan = [[gullG, Math.round(7 * k), Math.round(14 * k), 0.12], [gooseG, Math.round(48 * k), Math.round(36 * k), 0.26], [drakeG, Math.round(16 * k), Math.round(7 * k), 0.16], [henG, Math.round(14 * k), Math.round(6 * k), 0.16]];
    const inner = loop(-5), E = new T.Euler(0, 0, 0, 'YXZ'), M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1); const flocks = [];
    const hot = [S.geese, S.entrance, S.geese + 0.025, S.rotE, S.rotN, S.recreation, S.baseball, S.geese - 0.02];
    let birds = 0;
    plan.forEach(([geo, nSwim, nLand, sink]) => { const im = new T.InstancedMesh(geo, mat, nSwim + nLand); im.frustumCulled = false; const B = [];
      for (let i = 0; i < nSwim; i++) { let x = 0, z = 0, t = 0; const hs = hot[i % hot.length]; do { const p = at(hs + (rnd() - 0.5) * 0.06, -6 - rnd() * 20); x = p.x; z = p.z; t++; } while ((!pip(inner, x, z) || Math.hypot(x - st.isl.x, z - st.isl.z) < st.isl.r + 8) && t < 30);
        B.push({sw: 1, cx: x, cz: z, r: 1.5 + rnd() * 5, w: (0.03 + rnd() * 0.06) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6.28, bob: rnd() * 6.28, sink}); }
      for (let i = 0; i < nLand; i++) { const hs = i < nLand * 0.55 ? S.geese + (rnd() - 0.5) * 0.05 : hot[i % hot.length] + (rnd() - 0.5) * 0.04;
        const u = rnd(), d = u < 0.3 ? PATH_D + (rnd() - 0.5) * 2.2 : (u < 0.75 ? 2.2 + rnd() * 2.4 : 8.5 + rnd() * 7), p = at(hs, d);
        if (near(p.x, p.z, 0.4) && d > 7.6) { i--; continue; }
        B.push({sw: 0, x: p.x, z: p.z, yaw: rnd() * 6.28, ph: rnd() * 6.28, sp: 0.6 + rnd() * 0.8, graze: rnd() < 0.45, y: d > 4.9 && d < 7.5 ? 0.03 : 0}); }
      flocks.push({im, B}); birds += B.length; g.add(im); });
    let acc = 1; const step = (dt, t) => { acc += dt; if (acc < 1 / 30) return; acc = 0;
      for (const {im, B} of flocks) { for (let i = 0; i < B.length; i++) { const b = B[i];
        if (b.sw) { const a = b.ph + t * b.w, sg = Math.sign(b.w), x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r;
          E.set(Math.sin(t * 1.3 + b.bob) * 0.04, Math.atan2(-Math.sin(a) * sg, Math.cos(a) * sg), Math.sin(t * 1.1 + b.bob) * 0.05); Q.setFromEuler(E); M.compose(V.set(x, -0.42 - b.sink + 0.04 + Math.sin(t * 1.7 + b.bob) * 0.015, z), Q, ONE); }
        else { const w = Math.sin(t * b.sp + b.ph); E.set(b.graze ? 0.1 + 0.1 * Math.max(0, w) : 0, b.yaw + w * 0.35, Math.sin(t * 5 * b.sp + b.ph) * (b.graze ? 0.01 : 0.05)); Q.setFromEuler(E);
          const off = b.graze ? 0 : w * 0.25; M.compose(V.set(b.x + Math.sin(b.yaw) * off, b.y, b.z + Math.cos(b.yaw) * off), Q, ONE); }
        im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; } };
    step(1, 0); anim.push(step); st.birds = birds;
    /* seagulls: a few perched on lamp posts, the heritage boulders and the shore rocks (static), and a small flock gliding in slow circles over the water */
    { const per = []; (st.lampTops || []).forEach((p, i) => { if (i % 3 === 1) per.push([p[0], p[1], p[2]]); }); (st.perch || []).forEach(p => per.push(p));
      for (let i = 0; i < 8; i++) { const p = at(rnd(), 0.2 + rnd() * 1.0); per.push([p.x, -0.04, p.z]); }
      const pm = new T.InstancedMesh(gullG, mat, per.length); per.forEach((p, i) => { E.set(0, rnd() * 6.28, 0); Q.setFromEuler(E); M.compose(V.set(p[0], p[1], p[2]), Q, ONE); pm.setMatrixAt(i, M); }); g.add(pm);
      const flyG = mk(B => { B.sph(0.12, 0xf6f6f2, [0, 0, 0], [0.8, 0.75, 2.2]); for (const sx of [-1, 1]) { B.box(0.6, 0.02, 0.22, 0xaab1b9, [sx * 0.36, 0.02, -0.02], [0, 0, sx * 8]); B.box(0.2, 0.022, 0.17, 0x141414, [sx * 0.74, 0.07, -0.05], [0, 0, sx * 8]); }
        B.box(0.14, 0.02, 0.14, 0xf4f4f0, [0, 0, -0.3]); B.sph(0.065, 0xf8f8f5, [0, 0.03, 0.27]); B.box(0.024, 0.026, 0.08, 0xf0c419, [0, 0.02, 0.36]); });
      const nF = lite ? 5 : 9, fm = new T.InstancedMesh(flyG, mat, nF); fm.frustumCulled = false; const FL = [];
      for (let i = 0; i < nF; i++) { let c = null; for (let t = 0; t < 30; t++) { const p = at(rnd(), -25 - rnd() * 25); if (pip(inner, p.x, p.z)) { c = p; break; } } c = c || at(0.5, -30);
        FL.push({cx: c.x, cz: c.z, r: 9 + rnd() * 16, h: 9 + rnd() * 8, w: (0.12 + rnd() * 0.1) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6.28}); }
      let ac = 1; const fly = (dt, t) => { ac += dt; if (ac < 1 / 30) return; ac = 0; FL.forEach((b, i) => { const a = b.ph + t * b.w, sg = Math.sign(b.w), x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r;
        E.set(Math.sin(t * 0.7 + b.ph) * 0.05, Math.atan2(-Math.sin(a) * sg, Math.cos(a) * sg), -sg * 0.32 + Math.sin(t * 1.3 + b.ph) * 0.06); Q.setFromEuler(E);
        M.compose(V.set(x, b.h + Math.sin(t * 0.5 + b.ph) * 0.8, z), Q, ONE); fm.setMatrixAt(i, M); }); fm.instanceMatrix.needsUpdate = true; };
      fly(1, 0); anim.push(fly); g.add(fm); st.gulls = per.length + nF + Math.round(21 * k); st.birds = birds + per.length + nF; } }

  const kMesh = K.build({jitter: 0.06}); g.add(kMesh); const gMesh = G.build(); gMesh.material.dispose(); gMesh.material = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}); g.add(gMesh);
  let tt = 0; animate(rootEl, dt => { tt += dt; for (const f of anim) f(dt, tt); });
  st.waterP = loop(1.0); st.outerP = loop(300, 40);
  const inDeck = (b, x, z) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < b.hx && Math.abs(lz) < b.hz ? lz : null; }; st.inDeck = inDeck;
  st.blocked = (x, z) => { if (st.decks.some(b => inDeck(b, x, z) !== null)) return false; if (Math.hypot(x - st.isl.x, z - st.isl.z) < st.isl.r - 0.4) return false; if (pip(st.waterP, x, z)) return true; if (!pip(st.outerP, x, z)) return true;
    for (const r of rects) { const dx = x - r.x, dz = z - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < r.hx && Math.abs(lz) < r.hz) return true; } return false; };
  let tris = 0, meshes = 0; g.traverse(o => { if (o.isMesh) { meshes++; const gg = o.geometry, n = gg.index ? gg.index.count / 3 : gg.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); } });
  st.stats = {tris: Math.round(tris), meshes, loopM: LOOP_M, loopMi: LOOP_MI, pathLen: Math.round(st.pathLen * 10) / 10, markers: st.markers, benches: st.benches + (st.benches2 || 0), hot: st.hot.length, trees: st.trees, birds: st.birds};
}

let cur = null;
const ROOM = {
  env: {background: NIGHT ? 0x0b1430 : 0xdfe8ef, fog: [NIGHT ? 0x0b1430 : 0xdfe8ef, 260, 1400], far: 4000},
  spawn: (() => { const p = stopSpawn('entrance'); return {x: p[0], y: 0, z: p[2], yaw: p[3]}; })(),
  ground: (x, z) => { if (cur && cur.rot) for (const r of cur.rot) if ((x - r.x) ** 2 + (z - r.z) ** 2 < 4.6 * 4.6) return 0.2;
    if (cur && cur.decks) for (const b of cur.decks) { const lz = cur.inDeck(b, x, z); if (lz !== null) return b.h(lz); }
    if (cur && cur.band) { const b = cur.band, dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (lx * lx + lz * lz < 5.15 * 5.15) return b.floor; if (Math.abs(lx) < 1.7 && lz >= b.zs && lz < b.ze) return b.floor * (b.ze - lz) / (b.ze - b.zs); } return 0; },
  blocked: (x, z) => !!(cur && cur.blocked && cur.blocked(x, z)),
  mount(sceneEl, rootEl, ctx) { const st = cur = {}; const g = new T.Group(); g.name = 'pond-walk'; rootEl.object3D.add(g); const t0 = performance.now();
    buildPark(g, rootEl, ctx, st); st.stats.ms = Math.round(performance.now() - t0);
    window.FP_PONDWALK = {pathAt: st.pathAt, go: id => st.go(id), tp: (x, y, z, yaw) => ctx.teleport(x, y, z, yaw), spawnOf: stopSpawn, stops: STOPS, order: ORDER, names: NAMES, stats: st.stats, blocked: st.blocked, at: frameAt, S, AMEN,
      places: {rot: st.rot, playground: st.playground, recreation: st.recreation, tennis: st.tennis, baseball: st.baseball, gate: st.entranceGate, island: st.isl, brook: st.brook, startM: st.startM, memorial: st.memorial, bandstand: st.bandstand, dedication: st.dedication}, hot: st.hot, card: st.card};
    try { console.log('PONDWALK built ' + JSON.stringify(st.stats)); } catch (e) {}
    const want = (ctx.opts && ctx.opts.station) || window.FP_PONDWALK_NEXT; window.FP_PONDWALK_NEXT = null;
    if (want && want !== 'entrance' && STOPS[want]) { const f = () => st.go(want); setTimeout(f, 700); setTimeout(f, 2200); }
    setTimeout(() => { try { ctx.toast('Raynham Memorial Park: follow the ' + LOOP_MI + '-mile loop around the pond from the Start / Stop line'); } catch (e) {} }, 900); },
  unmount() { cur = null; delete window.FP_PONDWALK; }
};
export default ROOM;
if (window.FP_ROOMS) window.FP_ROOMS.register(window.FP_ROOMS.pending || 'pondwalk', ROOM);
