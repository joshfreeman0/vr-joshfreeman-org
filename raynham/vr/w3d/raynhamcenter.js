/* Raynham Center civic + church landmarks (Nov 30 2026): the First Congregational Church of Raynham ("The Stone Church", 785 South Main St),
   Raynham Veterans Memorial Town Hall (558 South Main St), and the Raynham Police + Fire headquarters (37 / 53 Orchard St, one shared building).
   Where: each on its real OpenStreetMap footprint (ways 215782100, 215782773, 215781990) in the home geo frame, turned to its real bearing.
   Looks (from public photos: Wikimedia Commons, the church's own site, Esri imagery for roof plan):
   - Stone Church: 1915 Gothic Revival fieldstone chapel, story-and-a-half nave with gable ends facing Orchard St and the lot, offset square
     fieldstone tower with louvered round-arched belfry openings and a peaked pyramid roof (1938), white door under a pointed transom, a
     fieldstone west transept with a triple lancet, the 2007 fieldstone entry link and beige clapboard parish hall. Inside: pine floor, two banks
     of oak pews with a red-carpet centre aisle, white cathedral ceiling, split chancel (pulpit + lectern) with a wood-panel cross wall, organ
     and choir chairs.
   - Town Hall: two-storey red-brick Colonial Revival block on a white raised base, tall white multi-pane windows, a round-arched window over
     the entry, low hipped roof with a white domed cupola, flagpole and lawn sign. Inside: lobby with the veterans plaque, clerk counter, and
     the Board of Selectmen meeting room (dais, board table, flags, public seating).
   - Police + Fire: one-storey brick municipal building with white fascias; the taller fire apparatus hall with four overhead doors (one open
     with an engine inside), "RAYNHAM FIRE DEPARTMENT HEADQUARTERS" lettering, the police wing with its flat white portico and lobby,
     cruisers on the apron, flagpole and the blue police sign.
   Public buildings only; no people's names, no private addresses. Built lazily per building: exterior within 900 m, interior within 160 m.
   Floors / walls collide through world.js gHooks / bHooks; the terrain is hidden inside each footprint. Spots: raynham-church
   (first-congregational-raynham), raynham-church-sanctuary, raynham-town-hall, raynham-town-hall-meeting, raynham-police,
   raynham-police-lobby, raynham-fire, raynham-fire-bay. Debug: W3D.raynhamCenter.stats().
   To add another Raynham landmark later: push one more def to DEFS below (same shape: id, name, osm, O, ang, plan(s), ext(s, B, Bi),
   int(s, B), spots, board, menu) - the runtime, collision, terrain hole, menus and LOD pick it up automatically. */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
const LON0 = -71.06797286566898, LAT0 = 41.928658149882345, KX = 82938.7775, KY = 111071.9356;
function rnd(seed) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function noise(g, w, h, n, a, seed) { const r = rnd(seed || 5); for (let i = 0; i < n; i++) { const v = r() - 0.5; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * a + ')' : 'rgba(0,0,0,' + (-v * a) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
function tx(c, tw, th) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = QUEST ? 2 : 8; t.repeat.set(1 / tw, 1 / (th || tw)); return t; }
const TS = LITE || QUEST ? 256 : 512;
function planks(base, n, seed, line) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const k = 0.86 + r() * 0.22; g.fillStyle = 'rgb(' + (base[0] * k | 0) + ',' + (base[1] * k | 0) + ',' + (base[2] * k | 0) + ')'; g.fillRect(0, i * h / n, w, h / n);
  g.fillStyle = line; g.fillRect(0, i * h / n, w, 1.5); g.fillRect(r() * w, i * h / n, 1.5, h / n); } noise(g, w, h, w * 25, 0.05, seed + 1); }); }
function solid(col, n, a, seed) { return cv(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); noise(g, w, h, n, a, seed); }); }
function grid(bg, line, k, lw) { return cv(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = lw; for (let i = 0; i <= k; i++) { g.beginPath(); g.moveTo(i * w / k, 0); g.lineTo(i * w / k, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / k); g.lineTo(w, i * h / k); g.stroke(); } }); }
function glass(top, bot, frame, extra) { return cv(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); if (extra) extra(g, w, h); g.fillStyle = frame; g.fillRect(0, 0, w, 7); g.fillRect(0, 0, 7, h); }); }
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


/* ---------- sites: local frame per building, floors S / walls WL / visual wall boxes ---------- */
function mkSite(d) {
  const A = d.ang * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A), O = d.O;
  const s = Object.assign({}, d, {CA, SA, S: [], WL: [], BOX: [], OV: [], FOOT: [], Y0: 0, ext: null, intr: null, built: false});
  s.toW = (lx, lz) => [O.x + lx * CA - lz * SA, O.z + lx * SA + lz * CA];
  s.toL = (x, z) => { const dx = x - O.x, dz = z - O.z; return [dx * CA + dz * SA, -dx * SA + dz * CA]; };
  s.yawL = (dx, dz) => { const wx = dx * CA - dz * SA, wz = dx * SA + dz * CA; return Math.atan2(-wx, -wz) * 180 / Math.PI; };
  s.ext_ = d.ext; s.CEN = s.toW(d.cen[0], d.cen[1]); s.ll = {lat: LAT0 - s.CEN[1] / KY, lon: LON0 + s.CEN[0] / KX};
  return s; }
function inFoot(s, lx, lz, m) { m = m || 0; return s.FOOT.some(r => lx > r[0] - m && lx < r[1] + m && lz > r[2] - m && lz < r[3] + m); }
function fl(s, R, y, k, und) { s.S.push({x0: R[0], x1: R[1], z0: R[2], z1: R[3], y, k, und}); }
function ramp(s, x0, x1, z0, z1, ya, yb, n, k, ax) { s.S.push({x0, x1, z0, z1, ax: ax || 'z', ya, yb, n, k}); }   // ya at x0/z0, yb at x1/z1
function wl(s, x0, x1, z0, z1, y0, y1) { s.WL.push({x0, x1, z0, z1, y0, y1}); }
function solidBox(s, k, x0, x1, z0, z1, y0, y1, coll) { s.BOX.push([k, x0, x1, y0, y1, z0, z1]); if (coll !== false) wl(s, x0, x1, z0, z1, y0, y1); }
// wall along x (thin in z) or along z (thin in x) with door holes [a0, a1, y0, y1] along its length; kO outer material, kI inner overlay,
// inn: +1 interior on the + side, -1 on the - side, 2 both sides interior (partition), 0 none
function wall(s, ax, a0, a1, c0, c1, y0, y1, holes, kO, kI, inn) {
  const H = (holes || []).slice().sort((p, q) => p[0] - q[0]), out = []; let a = a0;
  H.forEach(h => { if (h[0] > a) out.push([a, h[0], y0, y1]); out.push([h[0], h[1], y0, h[2]]); out.push([h[0], h[1], h[3], y1]); a = h[1]; });
  if (a < a1) out.push([a, a1, y0, y1]);
  out.forEach(([p0, p1, q0, q1]) => { if (q1 <= q0 + 0.01) return;
    if (ax === 'x') { s.BOX.push([kO, p0, p1, q0, q1, c0, c1]); wl(s, p0, p1, c0, c1, q0, q1); } else { s.BOX.push([kO, c0, c1, q0, q1, p0, p1]); wl(s, c0, c1, p0, p1, q0, q1); }
    if (inn && kI) { const sides = inn === 2 ? [-1, 1] : [inn]; sides.forEach(sd => s.OV.push([kI, ax, p0, p1, q0, q1, sd > 0 ? c1 + 0.012 : c0 - 0.012, sd])); } }); }
function drawWalls(s, B) { s.BOX.forEach(([k, x0, x1, y0, y1, z0, z1]) => B.box(k, x0, x1, y0, y1, z0, z1));
  s.OV.forEach(([k, ax, p0, p1, q0, q1, c, sd]) => { const uv = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]];
    if (ax === 'x') { const P = [[p0, q0, c], [p1, q0, c], [p1, q1, c], [p0, q1, c]]; if (sd > 0) B.quad(k, P[0], P[1], P[2], P[3], [0, 0, 1], uv); else B.quad(k, P[1], P[0], P[3], P[2], [0, 0, -1], [uv[1], uv[0], uv[3], uv[2]]); }
    else { const P = [[c, q0, p0], [c, q0, p1], [c, q1, p1], [c, q1, p0]]; if (sd < 0) B.quad(k, P[0], P[1], P[2], P[3], [-1, 0, 0], uv); else B.quad(k, P[1], P[0], P[3], P[2], [1, 0, 0], [uv[1], uv[0], uv[3], uv[2]]); } }); }
function drawFloors(s, B) { s.S.forEach(f => { if (!f.k) return;
  if (!f.ax) { B.quad(f.k, [f.x0, f.y, f.z1], [f.x1, f.y, f.z1], [f.x1, f.y, f.z0], [f.x0, f.y, f.z0], [0, 1, 0]); if (f.und) B.quad(f.und, [f.x0, f.y - 0.02, f.z0], [f.x1, f.y - 0.02, f.z0], [f.x1, f.y - 0.02, f.z1], [f.x0, f.y - 0.02, f.z1], [0, -1, 0]); return; }
  const lo = Math.min(f.ya, f.yb) - 0.3;
  if (!f.n) { const P = f.ax === 'z' ? [[f.x0, f.ya, f.z0], [f.x1, f.ya, f.z0], [f.x1, f.yb, f.z1], [f.x0, f.yb, f.z1]] : [[f.x0, f.ya, f.z0], [f.x0, f.ya, f.z1], [f.x1, f.yb, f.z1], [f.x1, f.yb, f.z0]];
    B.quad(f.k, P[3], P[2], P[1], P[0], [0, 1, 0]); return; }
  for (let i = 0; i < f.n; i++) { const t0 = i / f.n, t1 = (i + 1) / f.n, y = f.ya + (f.yb - f.ya) * (f.yb > f.ya ? t1 : t0);
    if (f.ax === 'z') B.box(f.k, f.x0, f.x1, lo, y, f.z0 + (f.z1 - f.z0) * t0, f.z0 + (f.z1 - f.z0) * t1); else B.box(f.k, f.x0 + (f.x1 - f.x0) * t0, f.x0 + (f.x1 - f.x0) * t1, lo, y, f.z0, f.z1); } }); }
// stepped ramps snap to their tread height so you stand on the steps you see
function floorY(f, lx, lz) { if (!f.ax) return f.y; const t = f.ax === 'z' ? (lz - f.z0) / (f.z1 - f.z0) : (lx - f.x0) / (f.x1 - f.x0);
  if (!f.n) return f.ya + (f.yb - f.ya) * t; const i = Math.min(f.n - 1, Math.max(0, Math.floor(t * f.n))); return f.ya + (f.yb - f.ya) * (f.yb > f.ya ? (i + 1) / f.n : i / f.n); }

/* ---------- roofs (local frame) ---------- */
function nrm(a, b, c) { const n = [a, b, c], l = Math.hypot(a, b, c) || 1; return n.map(v => v / l); }
// gable: ridge along ax ('x' or 'z'); gables (kg, null = none) at the two ends; ov = eave / rake overhang
function gable(B, k, kg, x0, x1, z0, z1, ye, yr, ax, ov, ends) { ends = ends === undefined ? 3 : ends;
  if (ax === 'z') { const xm = (x0 + x1) / 2, h = (x1 - x0) / 2, sl = (yr - ye) / h, xa = x0 - ov, xb = x1 + ov, ya = ye - ov * sl, za = z0 - ov, zb = z1 + ov, L = Math.hypot(h + ov, yr - ya);
    B.quad(k, [xa, ya, zb], [xm, yr, zb], [xm, yr, za], [xa, ya, za], nrm(-sl, 1, 0), [[zb, 0], [zb, L], [za, L], [za, 0]]);
    B.quad(k, [xm, yr, zb], [xb, ya, zb], [xb, ya, za], [xm, yr, za], nrm(sl, 1, 0), [[zb, L], [zb, 0], [za, 0], [za, L]]);
    if (kg) [[z0, -1, 1], [z1, 1, 2]].forEach(([z, d, b]) => { if (!(ends & b)) return; if (d > 0) B.tri(kg, [x0, ye, z], [x1, ye, z], [xm, yr, z], [0, 0, 1], [x0, ye], [x1, ye], [xm, yr]); else B.tri(kg, [x1, ye, z], [x0, ye, z], [xm, yr, z], [0, 0, -1], [-x1, ye], [-x0, ye], [-xm, yr]); });
    return {fascia: [[xa, ya, za, zb], [xb, ya, za, zb]]}; }
  const zm = (z0 + z1) / 2, h = (z1 - z0) / 2, sl = (yr - ye) / h, za = z0 - ov, zb = z1 + ov, ya = ye - ov * sl, xa = x0 - ov, xb = x1 + ov, L = Math.hypot(h + ov, yr - ya);
  B.quad(k, [xa, ya, za], [xa, yr, zm], [xb, yr, zm], [xb, ya, za], nrm(0, 1, -sl), [[xa, 0], [xa, L], [xb, L], [xb, 0]]);
  B.quad(k, [xb, ya, zb], [xb, yr, zm], [xa, yr, zm], [xa, ya, zb], nrm(0, 1, sl), [[xb, 0], [xb, L], [xa, L], [xa, 0]]);
  if (kg) [[x0, -1, 1], [x1, 1, 2]].forEach(([x, d, b]) => { if (!(ends & b)) return; if (d < 0) B.tri(kg, [x, ye, z0], [x, ye, z1], [x, yr, zm], [-1, 0, 0], [z0, ye], [z1, ye], [zm, yr]); else B.tri(kg, [x, ye, z1], [x, ye, z0], [x, yr, zm], [1, 0, 0], [-z1, ye], [-z0, ye], [-zm, yr]); });
  return {}; }
function pyramid(B, k, x0, x1, z0, z1, ye, yp, ov) { const xa = x0 - ov, xb = x1 + ov, za = z0 - ov, zb = z1 + ov, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, P = [xm, yp, zm], L = Math.hypot((x1 - x0) / 2 + ov, yp - ye);
  [[[xa, ye, za], [xb, ye, za], nrm(0, 1, -1)], [[xb, ye, za], [xb, ye, zb], nrm(1, 1, 0)], [[xb, ye, zb], [xa, ye, zb], nrm(0, 1, 1)], [[xa, ye, zb], [xa, ye, za], nrm(-1, 1, 0)]].forEach(([a, b, n]) => B.tri(k, a, b, P, n, [0, 0], [xb - xa, 0], [(xb - xa) / 2, L])); }
// hip roof with the ridge along the longer side
function hip(B, k, x0, x1, z0, z1, ye, yr, ov) { const xa = x0 - ov, xb = x1 + ov, za = z0 - ov, zb = z1 + ov, w = xb - xa, d = zb - za;
  if (d >= w) { const h = w / 2, r0 = za + h, r1 = zb - h, xm = (xa + xb) / 2;
    B.quad(k, [xa, ye, zb], [xm, yr, r1], [xm, yr, r0], [xa, ye, za], nrm(-(yr - ye), h, 0), [[zb, 0], [r1, h], [r0, h], [za, 0]]);
    B.quad(k, [xb, ye, za], [xm, yr, r0], [xm, yr, r1], [xb, ye, zb], nrm(yr - ye, h, 0), [[za, 0], [r0, h], [r1, h], [zb, 0]]);
    B.tri(k, [xa, ye, za], [xm, yr, r0], [xb, ye, za], nrm(0, h, -(yr - ye)), [xa, 0], [xm, h], [xb, 0]); B.tri(k, [xb, ye, zb], [xm, yr, r1], [xa, ye, zb], nrm(0, h, yr - ye), [xb, 0], [xm, h], [xa, 0]); }
  else { const h = d / 2, r0 = xa + h, r1 = xb - h, zm = (za + zb) / 2;
    B.quad(k, [xa, ye, za], [r0, yr, zm], [r1, yr, zm], [xb, ye, za], nrm(0, h, -(yr - ye)), [[xa, 0], [r0, h], [r1, h], [xb, 0]]);
    B.quad(k, [xb, ye, zb], [r1, yr, zm], [r0, yr, zm], [xa, ye, zb], nrm(0, h, yr - ye), [[xb, 0], [r1, h], [r0, h], [xa, 0]]);
    B.tri(k, [xa, ye, zb], [r0, yr, zm], [xa, ye, za], nrm(-(yr - ye), h, 0), [zb, 0], [zm, h], [za, 0]); B.tri(k, [xb, ye, za], [r1, yr, zm], [xb, ye, zb], nrm(yr - ye, h, 0), [za, 0], [zm, h], [zb, 0]); } }
// window with optional round / pointed head, both faces, with a frame (fr material) proud of the outer face
function archPts(cu, hw, vs, kind) { const P = [];
  if (kind === 'round') for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; P.push([cu + hw * Math.cos(a), vs + hw * Math.sin(a)]); }
  else { const R = 2 * hw; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 3; P.push([cu - hw + R * Math.cos(a), vs + R * Math.sin(a)]); }
    for (let i = 1; i <= 5; i++) { const a = Math.PI * 2 / 3 + i / 5 * Math.PI / 3; P.push([cu + hw + R * Math.cos(a), vs + R * Math.sin(a)]); } }
  return P; }
function pfan(B, k, F, cu, vs, P, o) { const n = [F.nx, 0, F.nz]; for (let i = 0; i < P.length - 1; i++) B.tri(k, fp(F, cu, vs, o), fp(F, P[i][0], P[i][1], o), fp(F, P[i + 1][0], P[i + 1][1], o), n, [cu, vs], P[i], P[i + 1]); }
function headH(hw, kind) { return kind === 'round' ? hw : kind === 'pointed' ? hw * Math.sqrt(3) : 0; }
function win2(Bo, Bi, Fo, Fi, cu, w, v0, v1, kind, kO, kI, fr, oo) { const hw = w / 2, vs = v1 - headH(hw, kind); oo = oo || 0.02;
  fq(Bo, kO, Fo, cu - hw, cu + hw, v0, vs, oo); if (kind) pfan(Bo, kO, Fo, cu, vs, archPts(cu, hw, vs, kind), oo);
  if (Bi && Fi) { fq(Bi, kI, Fi, -cu - hw, -cu + hw, v0, vs, 0.02); if (kind) pfan(Bi, kI, Fi, -cu, vs, archPts(-cu, hw, vs, kind), 0.02); }
  if (!fr) return; const f = 0.12, fo = oo + 0.04;
  fbox(Bo, fr, Fo, cu - hw - f, cu - hw, v0, vs, 0, fo); fbox(Bo, fr, Fo, cu + hw, cu + hw + f, v0, vs, 0, fo); fbox(Bo, fr, Fo, cu - hw - f - 0.06, cu + hw + f + 0.06, v0 - 0.12, v0, 0, fo + 0.05);
  if (!kind) fbox(Bo, fr, Fo, cu - hw - f, cu + hw + f, v1, v1 + 0.14, 0, fo); else { const P = archPts(cu, hw + f / 2, vs, kind); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1];
    const p = [fp(Fo, a[0], a[1], 0), fp(Fo, b[0], b[1], 0)]; Bo.box(fr, Math.min(p[0][0], p[1][0]) - 0.05, Math.max(p[0][0], p[1][0]) + 0.05, Math.min(a[1], b[1]) - 0.05, Math.max(a[1], b[1]) + 0.05, Math.min(p[0][2], p[1][2]) - 0.05, Math.max(p[0][2], p[1][2]) + 0.05); } }
  // muntins: one vertical + one or two horizontal bars on the outside
  fbox(Bo, fr, Fo, cu - 0.025, cu + 0.025, v0, vs, 0, oo + 0.02); fbox(Bo, fr, Fo, cu - hw, cu + hw, (v0 + vs) / 2 - 0.03, (v0 + vs) / 2 + 0.03, 0, oo + 0.02); }
const T0 = -2.5;
function flagpole(B, x, z, h) { B.cyl('pole', x, z, 0.07, -0.5, h, 8); B.geo('brass', new THREE.SphereGeometry(1, 8, 6), x, h + 0.1, z, 0.12, 0.12, 0.12);
  B.quad('flag', [x + 0.08, h - 1.55, z], [x + 2.5, h - 1.55, z], [x + 2.5, h - 0.2, z], [x + 0.08, h - 0.2, z], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
// thin ground-hugging strip (apron / lot / walk): follows the terrain, no collision
const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : (W3D.groundAt ? W3D.groundAt(x, z, 0) : 0); return isFinite(y) ? y : 0; };
function ground(s, B, k, x0, x1, z0, z1, n) { const nx = Math.max(1, Math.round((x1 - x0) / n)), nz = Math.max(1, Math.round((z1 - z0) / n)), Y = (lx, lz) => { const w = s.toW(lx, lz); return tH(w[0], w[1]) - s.Y0 + 0.04; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a0 = x0 + (x1 - x0) * i / nx, a1 = x0 + (x1 - x0) * (i + 1) / nx, b0 = z0 + (z1 - z0) * j / nz, b1 = z0 + (z1 - z0) * (j + 1) / nz;
    B.quad(k, [a0, Y(a0, b1), b1], [a1, Y(a1, b1), b1], [a1, Y(a1, b0), b0], [a0, Y(a0, b0), b0], [0, 1, 0], [[a0, -b1], [a1, -b1], [a1, -b0], [a0, -b0]]); } }
function gstripes(s, B, x0, x1, z0, z1) { for (let x = x0; x <= x1; x += 3.0) { const w = s.toW(x, (z0 + z1) / 2), y = tH(w[0], w[1]) - s.Y0 + 0.06; B.box('trim', x - 0.06, x + 0.06, y, y + 0.01, z0, z1); } }

/* ---------- textures ---------- */
function fieldstone() { return cv(TS, TS, (g, w, h) => { g.fillStyle = '#7d776c'; g.fillRect(0, 0, w, h); noise(g, w, h, w * 30, 0.1, 41); const r = rnd(43);
  const C = ['#6f6a62', '#8a8172', '#9c8f7a', '#5d5850', '#a39a8a', '#7b6a58', '#8e7b66', '#6b625a', '#b0a590', '#77706a', '#86776a'];
  const n = w * w / 900; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rx = w / 26 + r() * w / 22, ry = rx * (0.55 + r() * 0.35);
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.fillStyle = C[(r() * C.length) | 0]; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, r() * 0.6 - 0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.ellipse(x + ox - rx * 0.25, y + oy - ry * 0.3, rx * 0.5, ry * 0.4, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,36,30,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, 0, 0, 7); g.stroke(); } } }); }
function clap(base, n) { return cv(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const y = i * h / n; const gr = g.createLinearGradient(0, y, 0, y + h / n);
  gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.18, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.08)'); g.fillStyle = gr; g.fillRect(0, y, w, h / n); } noise(g, w, h, 2000, 0.04, 47); }); }
function shingles(base, seed) { return cv(256, 256, (g, w, h) => { const r = rnd(seed); g.fillStyle = '#' + base; g.fillRect(0, 0, w, h); const rows = 8, tabs = 6;
  for (let j = 0; j < rows; j++) for (let i = -1; i < tabs; i++) { const k = 0.82 + r() * 0.3, x = (i + (j % 2) * 0.5) * w / tabs, y = j * h / rows; const c = base.match(/\w\w/g).map(v => parseInt(v, 16) * k | 0);
    g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(x + 1, y + 1, w / tabs - 2, h / rows - 2); } g.fillStyle = 'rgba(0,0,0,0.35)'; for (let j = 0; j < rows; j++) g.fillRect(0, j * h / rows, w, 2); noise(g, w, h, 4000, 0.12, seed + 1); }); }
function brick(r0, g0, b0, mortar, seed) { return cv(TS, TS, (g, w, h) => { const r = rnd(seed); g.fillStyle = mortar; g.fillRect(0, 0, w, h); const bw = w / 6, bh = h / 18;
  for (let j = 0; j < 18; j++) for (let i = -1; i < 7; i++) { const k = 0.8 + r() * 0.32, x = i * bw + (j % 2) * bw / 2; g.fillStyle = 'rgb(' + (r0 * k | 0) + ',' + (g0 * k | 0) + ',' + (b0 * k | 0) + ')'; g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3); }
  noise(g, w, h, w * 20, 0.08, seed + 2); }); }
function ohdoor() { return cv(256, 256, (g, w, h) => { g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,80,80,0.5)'; g.lineWidth = 2;
  for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(0, j * h / 5); g.lineTo(w, j * h / 5); g.stroke(); for (let i = 0; i < 4; i++) g.strokeRect(i * w / 4 + 8, j * h / 5 + 8, w / 4 - 16, h / 5 - 16); }
  g.fillStyle = '#26323a'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4 + 12, h / 5 + 14, w / 4 - 24, h / 5 - 28); }); }
function louver() { return cv(128, 256, (g, w, h) => { g.fillStyle = '#f3f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,70,65,0.55)'; for (let j = 0; j < 14; j++) g.fillRect(0, j * h / 14 + h / 28, w, 4); }); }
function flagTex() { return cv(256, 136, (g, w, h) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); }
  g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); g.fillStyle = '#fff'; for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) { g.beginPath(); g.arc(8 + i * 17 + (j % 2) * 8, 6 + j * 7.6, 1.8, 0, 7); g.fill(); } }); }
function stoneDetail() { return cv(128, 128, (g, w, h) => { g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, 0.08, 51); }); }
let TX = null;
function texes() { if (TX) return TX; TX = {};
  TX.field = tx(fieldstone(), 2.2); TX.clap = tx(clap('#d6c9a8', 12), 1.6); TX.shingle = tx(shingles('6a5646', 53), 1.4); TX.shingleG = tx(shingles('5a5c5e', 57), 1.4);
  TX.brick = tx(brick(150, 66, 48, '#cfc7ba', 61), 1.25); TX.brickD = tx(brick(132, 62, 48, '#b8afa4', 63), 1.25); TX.cast = tx(stoneDetail(), 2);
  TX.winOld = tx(glass('#3d4f5c', '#1d262d', '#2a2622', (g, w, h) => { g.fillStyle = 'rgba(200,220,235,0.12)'; g.fillRect(0, 0, w * 0.45, h); }), 0.6, 0.6);
  TX.winIn = tx(glass('#f4f8fb', '#cfdde6', '#e8e4da'), 0.6, 0.6); TX.stained = window.FP_SG ? tx(FP_SG.tex('tile').image, 0.8, 0.8) : tx(cv(128, 128, (g, w, h) => { const C = ['#c9a34a', '#7a2e3a', '#2e4f7a', '#e8d9a8', '#4f7a3a']; const r = rnd(67);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = C[(r() * C.length) | 0]; g.fillRect(i * 32, j * 32, 32, 32); } g.strokeStyle = '#222'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }), 0.5, 0.5);
  TX.pine = tx(planks([196, 150, 98], 7, 71, 'rgba(70,45,20,0.45)'), 1.4); TX.oak = tx(planks([128, 82, 46], 6, 73, 'rgba(40,25,10,0.5)'), 1.2);
  TX.panel = tx(planks([150, 98, 56], 10, 75, 'rgba(50,30,12,0.55)'), 1.2); TX.carpetR = tx(solid('#8a2a30', 3000, 0.18, 77), 1); TX.carpet = tx(solid('#3f5266', 3000, 0.16, 79), 1);
  TX.plaster = tx(solid('#f3efe6', 1000, 0.03, 81), 3); TX.paint = tx(solid('#e9e5dc', 900, 0.03, 83), 3); TX.cmu = tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#e4e1d8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,115,105,0.45)'; g.lineWidth = 2;
    for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(w, j * 32); g.stroke(); for (let i = 0; i < 2; i++) { const x = i * 64 + (j % 2) * 32; g.beginPath(); g.moveTo(x, j * 32); g.lineTo(x, j * 32 + 32); g.stroke(); } } }), 0.8);
  TX.tile = tx(cv(128, 128, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d9d5cb' : '#b9b2a4'; g.fillRect(i * 32, j * 32, 32, 32); } noise(g, w, h, 900, 0.07, 85); }), 1.2);
  TX.conc = tx(solid('#aeaba5', 4000, 0.1, 87), 3); TX.asphalt = tx(solid('#3d3f42', 4000, 0.14, 89), 3); TX.ceilAc = tx(grid('#f2f0ec', 'rgba(150,140,120,0.35)', 2, 2), 1.2);
  TX.ohdoor = tx(ohdoor(), 3.5, 4.3); TX.louver = tx(louver(), 0.8, 1.6); TX.lawn = tx(cv(256, 256, (g, w, h) => { g.fillStyle = '#5f7f3e'; g.fillRect(0, 0, w, h); const r = rnd(91); for (let i = 0; i < 6000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(130,160,80,0.35)' : 'rgba(40,60,25,0.35)'; g.fillRect(r() * w, r() * h, 1, 2 + r() * 3); } }), 3);
  TX.paving = tx(grid('#c3bdb1', 'rgba(90,85,75,0.45)', 4, 2), 2.4);
  const f = new THREE.CanvasTexture(flagTex()); f.colorSpace = THREE.SRGBColorSpace; TX.flag = f;
  return TX; }

/* ---------- signs (one atlas, 16 rows) ---------- */
const SIGNS = [['FIRST CONGREGATIONAL CHURCH OF RAYNHAM', '#f7f5ee', '#1f3a2a'], ['THE STONE CHURCH  \u00b7  U.C.C.  \u00b7  GATHERED 1731', '#f7f5ee', '#5a2a1a'], ['RAYNHAM TOWN HALL', '#1f3550', '#f2e3b0'],
  ['VETERANS MEMORIAL TOWN HALL', '#b9b2a2', '#2f2a22'], ['RAYNHAM POLICE DEPARTMENT', '#f2f2ee', '#1a2a4a'], ['RAYNHAM FIRE DEPARTMENT HEADQUARTERS', '#7e4334', '#ead08a'],
  ['RAYNHAM POLICE', '#1d4fa0', '#ffffff'], ['BOARD OF SELECTMEN  \u00b7  MEETING ROOM', '#3a2a18', '#f2dfae'], ['TOWN CLERK  \u00b7  TREASURER / COLLECTOR  \u00b7  ASSESSORS', '#1f3550', '#ffffff'],
  ['TOWN OF RAYNHAM  \u00b7  INCORPORATED 1731', '#22344f', '#e8cf7a'], ['IN AN EMERGENCY DIAL 9-1-1', '#a3161a', '#ffffff'], ['LOBBY  \u00b7  RECORDS  \u00b7  FRONT DESK', '#202a33', '#ffffff'],
  ['RAYNHAM FIRE', '#b51d1d', '#f5e6a0'], ['ALL ARE WELCOME', '#f7f5ee', '#1f3a2a'], ['IN HONOR OF ALL WHO SERVED', '#b9b2a2', '#2f2a22'], ['RAYNHAM CENTER', '#1f3550', '#ffffff']];
let ATLAS = null;
function atlas() { if (ATLAS) return ATLAS; const serif = {0: 1, 1: 1, 2: 1, 3: 1, 7: 1, 9: 1, 13: 1, 14: 1}; const c = cv(1024, 2048, (g, w, h) => { SIGNS.forEach(([t, bg, fg], i) => { const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, w, 128); g.fillStyle = fg;
  g.font = 'bold ' + (t.length > 34 ? 44 : 60) + 'px ' + (serif[i] ? 'Georgia, serif' : 'system-ui, sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, y + 66, w - 30);
  if (i === 2 || i === 6) { g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(8, y + 8, w - 16, 112); } }); });
  ATLAS = new THREE.CanvasTexture(c); ATLAS.colorSpace = THREE.SRGBColorSpace; ATLAS.anisotropy = 4; return ATLAS; }
function sign(B, F, i, cu, v, w, h, o) { const r0 = 1 - (i + 1) / 16, r1 = 1 - i / 16; fq(B, 'signs', F, cu - w / 2, cu + w / 2, v, v + h, o || 0.03, [[0, r0], [1, r0], [1, r1], [0, r1]]); }

/* ---------- materials ---------- */
let M = null;
function clip(m) { if (W3D.realEarth && W3D.realEarth.clipOurs) W3D.realEarth.clipOurs(m); return m; }
function mats() { if (M) return M; const T = texes(); M = {};
  const L = (map, o) => { o = o || {}; const m = new THREE.MeshLambertMaterial({map: map || null, color: o.c !== undefined ? o.c : 0xffffff, side: THREE.DoubleSide, transparent: !!o.tr, opacity: o.op !== undefined ? o.op : 1, depthWrite: o.dw !== false});
    if (o.em) { m.emissive = new THREE.Color(o.emc || 0xffffff).multiplyScalar(o.em); if (map) m.emissiveMap = map; } return clip(m); };
  Object.assign(M, {field: L(T.field, {em: 0.05}), clap: L(T.clap, {em: 0.05}), shingle: L(T.shingle), shingleG: L(T.shingleG), brick: L(T.brick), brickD: L(T.brickD), cast: L(T.cast, {em: 0.05}),
    winOld: L(T.winOld), winIn: L(T.winIn, {em: 0.75}), stained: L(T.stained, {em: 0.8}), stainedO: L(T.stained, {c: 0x9a9a9a, em: 0.12}), louver: L(T.louver, {em: 0.05}), trim: L(null, {c: 0xf4f3ee, em: 0.08}), dark: L(null, {c: 0x2b2d30}),
    pine: L(T.pine, {em: 0.22}), oak: L(T.oak, {em: 0.2}), panel: L(T.panel, {em: 0.22}), carpetR: L(T.carpetR, {em: 0.22}), carpet: L(T.carpet, {em: 0.22}), plaster: L(T.plaster, {em: 0.32}), paint: L(T.paint, {em: 0.32}),
    ceil: L(T.plaster, {em: 0.45}), ceilAc: L(T.ceilAc, {em: 0.45}), cmu: L(T.cmu, {em: 0.3}), tile: L(T.tile, {em: 0.25}), conc: L(T.conc, {em: 0.12}), asphalt: L(T.asphalt), lawn: L(T.lawn), paving: L(T.paving),
    ohdoor: L(T.ohdoor, {em: 0.06}), door: L(null, {c: 0xf6f5f0, em: 0.1}), brass: L(null, {c: 0xc9a24a, em: 0.2}), red: L(null, {c: 0xb51d1d, em: 0.08}), chrome: L(null, {c: 0xc8ccd0, em: 0.15}),
    black: L(null, {c: 0x1b1b1d}), yellow: L(null, {c: 0xe8c22a, em: 0.1}), blue: L(null, {c: 0x2a4f8f, em: 0.1}), pole: L(null, {c: 0xd9dadb}), lamp: L(null, {c: 0xfff3d0, em: 1.0, emc: 0xfff0c8}),
    copper: L(null, {c: 0x6f8f86}), cruiser: L(null, {c: 0x18191c}), glassT: L(null, {c: 0xbfe3ef, tr: true, op: 0.3, dw: false}), flag: L(T.flag, {em: 0.15}), signs: L(atlas(), {em: 0.55}), leaf: L(null, {c: 0x3f6b2e})});
  return M; }

/* ======================= First Congregational Church of Raynham ("The Stone Church") ======================= */
// local frame: lx along Orchard St (south-east +), lz away from Orchard (toward the parking lot); front gable + tower door face -lz.
const CH_YS = 0.6;
const CHURCH = {id: 'raynham-church', name: 'First Congregational Church of Raynham', osm: 'way 215782100', O: {x: 1353.0, z: 675.0}, ang: 50.9, cen: [0, 0],
  entry: [-0.2, -12.0], bounds: [-24, 24, -36, 22],
  plan(s) { const Y = CH_YS, T = -2.5;
    s.FOOT.push([-14.7, -2.3, -12.3, 8.6], [-20.2, -14.7, -4.4, 2.4], [-2.3, 1.9, -9.6, -5.2], [-2.3, 1.0, -5.2, -2.2], [-2.3, 6.2, -1.0, 13.6], [6.2, 19.7, -11.8, 9.6]);
    // nave (fieldstone outside, plaster inside)
    wall(s, 'x', -14.7, -2.3, -12.3, -11.85, T, 4.8, null, 'field', 'plaster', 1); wall(s, 'x', -14.7, -2.3, 8.15, 8.6, T, 4.8, null, 'field', 'plaster', -1);
    wall(s, 'z', -12.3, 8.6, -14.7, -14.25, T, 4.8, [[-3.95, 1.95, Y, 3.1]], 'field', 'plaster', 1);
    wall(s, 'z', -12.3, 8.6, -2.75, -2.3, T, 4.8, [[-4.4, -2.9, Y, Y + 2.3], [3.0, 4.4, Y, Y + 2.3]], 'field', 'plaster', -1);
    // west transept
    wall(s, 'x', -20.2, -14.7, -4.4, -3.95, T, 3.2, null, 'field', 'plaster', 1); wall(s, 'x', -20.2, -14.7, 1.95, 2.4, T, 3.2, null, 'field', 'plaster', -1);
    wall(s, 'z', -4.4, 2.4, -20.2, -19.75, T, 3.2, null, 'field', 'plaster', 1);
    // tower (full height) + low vestibule into the nave
    wall(s, 'x', -2.3, 1.9, -9.6, -9.15, T, 12.0, [[-1.0, 0.6, Y, Y + 2.5]], 'field', 'plaster', 1); wall(s, 'x', -2.3, 1.9, -5.65, -5.2, T, 12.0, [[-1.85, 0.55, Y, Y + 2.5]], 'field', 'plaster', 2);
    wall(s, 'z', -9.6, -5.2, -2.3, -1.85, T, 12.0, null, 'field', 'plaster', 1); wall(s, 'z', -9.6, -5.2, 1.45, 1.9, T, 12.0, null, 'field', 'plaster', -1);
    wall(s, 'z', -5.2, -2.2, 0.55, 1.0, T, 3.4, null, 'field', 'plaster', -1); wall(s, 'x', -2.3, 1.0, -2.65, -2.2, T, 3.4, null, 'field', 'plaster', -1);
    // 2007 fieldstone entry link
    wall(s, 'x', -2.3, 6.2, -1.0, -0.55, T, 3.8, null, 'field', 'paint', 1); wall(s, 'z', 8.6, 13.6, -2.3, -1.85, T, 3.8, null, 'field', 'paint', 1);
    wall(s, 'z', 9.6, 13.6, 5.75, 6.2, T, 3.8, null, 'field', 'paint', -1); wall(s, 'x', -2.3, 6.2, 13.15, 13.6, T, 3.8, [[1.1, 2.9, Y, Y + 2.4]], 'field', 'paint', -1);
    // parish hall (beige clapboard)
    wall(s, 'z', -11.8, 9.6, 6.2, 6.55, T, 4.4, [[4.0, 5.6, Y, Y + 2.3]], 'clap', 'paint', 1); wall(s, 'z', -11.8, 9.6, 19.35, 19.7, T, 4.4, null, 'clap', 'paint', -1);
    wall(s, 'x', 6.2, 19.7, -11.8, -11.45, T, 4.4, null, 'clap', 'paint', 1); wall(s, 'x', 6.2, 19.7, 9.25, 9.6, T, 4.4, null, 'clap', 'paint', -1);
    // floors
    fl(s, [-14.25, -2.75, -11.85, 8.15], Y, 'pine', 'dark'); fl(s, [-19.75, -14.25, -3.95, 1.95], Y, 'pine'); fl(s, [-14.25, -2.75, -11.85, -8.6], Y + 0.45, 'carpetR'); fl(s, [-14.25, -2.75, -8.6, -8.15], Y + 0.22, 'carpetR');
    fl(s, [-9.15, -7.85, -8.15, 8.1], Y + 0.005, 'carpetR');
    fl(s, [-2.3, 1.45, -9.15, -5.2], Y, 'pine'); fl(s, [-2.3, 0.55, -5.2, -2.65], Y, 'pine'); fl(s, [-2.75, -2.3, -4.4, -2.9], Y, 'pine'); fl(s, [-2.75, -2.3, 3.0, 4.4], Y, 'tile');
    fl(s, [-2.3, 6.2, -0.55, 13.15], Y, 'tile'); fl(s, [6.2, 6.55, 4.0, 5.6], Y, 'tile'); fl(s, [6.55, 19.35, -11.45, 9.25], Y, 'tile'); fl(s, [1.1, 2.9, 13.15, 13.6], Y, 'tile');
    // tower steps (Orchard St side) + accessible ramp at the link door (lot side)
    ramp(s, -1.4, 0.8, -11.6, -9.6, 0.0, Y, 4, 'cast'); fl(s, [-1.4, 0.8, -9.6, -9.15], Y, 'cast'); ramp(s, 0.6, 3.4, 13.6, 18.6, Y, 0.02, 0, 'conc');
  },
  ext(s, B, Bi) { const Y = CH_YS;
    drawWalls(s, B);
    // nave roof + gables, transept, tower pyramid, link, hall
    gable(B, 'shingle', 'field', -14.7, -2.3, -12.3, 8.6, 4.8, 10.6, 'z', 0.4);
    gable(B, 'shingle', 'field', -20.2, -14.55, -4.4, 2.4, 3.2, 5.6, 'x', 0.3);
    gable(B, 'shingle', 'field', -2.3, 6.2, -1.0, 13.6, 3.8, 7.4, 'z', 0.35);
    gable(B, 'shingle', 'clap', 6.2, 19.7, -11.8, 9.6, 4.4, 9.6, 'z', 0.4);
    B.box('shingle', -2.45, 1.15, 3.4, 3.6, -5.35, -2.05);
    B.box('trim', -2.6, 2.2, 11.85, 12.25, -9.9, -4.9); pyramid(B, 'shingle', -2.3, 1.9, -9.6, -5.2, 12.2, 16.8, 0.55);
    // eave trim (white) along the long sides
    [[-15.1, -12.7, 9.0], [-1.9, -12.7, 9.0]].forEach(([x, z0, z1]) => B.box('trim', x - 0.08, x + 0.08, 4.35, 4.55, z0, z1));
    [[5.8, -12.2, 10.0], [20.1, -12.2, 10.0]].forEach(([x, z0, z1]) => B.box('trim', x - 0.08, x + 0.08, 3.9, 4.1, z0, z1));
    B.box('cast', 6.2, 19.7, T0, Y + 0.25, -11.86, -11.8); B.box('cast', 6.2, 19.7, T0, Y + 0.25, 9.6, 9.66); B.box('cast', 19.7, 19.76, T0, Y + 0.25, -11.8, 9.6);
    const Fn = face(0, -12.3, 0, -1), Fni = face(0, -11.85, 0, 1), Fs = face(0, 8.6, 0, 1), Fsi = face(0, 8.15, 0, -1), Fw = face(-14.7, 0, -1, 0), Fwi = face(-14.25, 0, 1, 0);
    const Fe = face(-2.3, 0, 1, 0), Fei = face(-2.75, 0, -1, 0);
    // front gable: tall pointed window, two small square ones below; rear gable: pointed window
    win2(B, Bi, Fn, Fni, 8.5, 2.4, Y + 1.6, 8.0, 'pointed', 'stainedO', 'stained', 'trim'); win2(B, Bi, Fn, Fni, 11.6, 0.9, Y + 1.2, Y + 2.6, null, 'winOld', 'winIn', 'trim'); win2(B, Bi, Fn, Fni, 5.4, 0.9, Y + 1.2, Y + 2.6, null, 'winOld', 'winIn', 'trim');
    win2(B, Bi, Fs, Fsi, -8.5, 2.0, Y + 1.8, 7.6, 'pointed', 'stainedO', 'stained', 'trim');
    // long walls: square double-hung windows
    for (const z of [-10.2, -7.0, 4.2, 6.9]) win2(B, Bi, Fw, Fwi, z, 1.0, Y + 1.0, Y + 3.0, null, 'winOld', 'winIn', 'trim');
    win2(B, Bi, Fe, Fei, 10.9, 0.9, Y + 1.0, Y + 3.0, null, 'winOld', 'winIn', 'trim');
    // transept gable: triple lancet
    const Ft = face(-20.2, 0, -1, 0), Fti = face(-19.75, 0, 1, 0);
    win2(B, Bi, Ft, Fti, -1.0, 1.0, Y + 1.0, 5.0, 'pointed', 'stainedO', 'stained', 'trim'); win2(B, Bi, Ft, Fti, -2.4, 0.8, Y + 1.0, 4.2, 'pointed', 'stainedO', 'stained', 'trim'); win2(B, Bi, Ft, Fti, 0.4, 0.8, Y + 1.0, 4.2, 'pointed', 'stainedO', 'stained', 'trim');
    // tower: door with a pointed transom, louvered round-arched belfry pairs on all four faces
    const Ftn = face(-0.2, -9.6, 0, -1), Ftni = face(-0.2, -9.15, 0, 1);
    win2(B, Bi, Ftn, Ftni, 0, 1.6, Y + 2.5, Y + 3.9, 'pointed', 'winOld', 'winIn', 'trim'); fbox(B, 'trim', Ftn, -0.9, 0.9, Y + 2.48, Y + 2.62, 0, 0.12);
    fbox(B, 'door', Ftn, -0.8, -0.72, Y, Y + 2.5, -0.6, 0.0); fbox(B, 'door', Ftn, 0.72, 0.8, Y, Y + 2.5, -0.6, 0.0);   // open leaves
    [face(-0.2, -9.6, 0, -1), face(-0.2, -5.2, 0, 1), face(1.9, -7.4, 1, 0), face(-2.3, -7.4, -1, 0)].forEach(F => { for (const u of [-0.85, 0.85]) win2(B, null, F, null, u, 0.8, 8.4, 10.9, 'round', 'louver', null, 'trim', 0.03); });
    win2(B, Bi, face(1.9, -7.4, 1, 0), face(1.45, -7.4, -1, 0), 0, 0.6, Y + 1.4, Y + 3.0, 'pointed', 'winOld', 'winIn', 'trim');
    // link: glazed pointed entry on the lot side; hall: pointed gable window + square windows
    const Fl = face(2.0, 13.6, 0, 1), Fli = face(2.0, 13.15, 0, -1); win2(B, Bi, Fl, Fli, 0, 1.8, Y + 2.4, Y + 3.4, 'pointed', 'winOld', 'winIn', 'trim');
    fbox(B, 'trim', Fl, -0.95, 0.95, Y + 2.38, Y + 2.5, 0, 0.1); win2(B, Bi, Fl, Fli, -2.9, 0.9, Y + 0.9, Y + 2.6, null, 'winOld', 'winIn', 'trim'); win2(B, Bi, Fl, Fli, 2.7, 0.9, Y + 0.9, Y + 2.6, null, 'winOld', 'winIn', 'trim');
    const Fh = face(12.95, 9.6, 0, 1), Fhi = face(12.95, 9.25, 0, -1); win2(B, Bi, Fh, Fhi, 0, 1.3, Y + 1.0, Y + 4.4, 'pointed', 'winOld', 'winIn', 'trim');
    for (const u of [-4.4, 4.4]) win2(B, Bi, Fh, Fhi, u, 1.1, Y + 0.9, Y + 2.7, null, 'winOld', 'winIn', 'trim');
    const Fhn = face(12.95, -11.8, 0, -1), Fhni = face(12.95, -11.45, 0, 1); for (const u of [-3.6, 0, 3.6]) win2(B, Bi, Fhn, Fhni, u, 1.1, Y + 0.9, Y + 2.7, null, 'winOld', 'winIn', 'trim');
    const Fhe = face(19.7, 0, 1, 0), Fhei = face(19.35, 0, -1, 0); for (let z = -9.5; z < 9; z += 3.0) win2(B, Bi, Fhe, Fhei, -z, 0.8, Y + 0.9, Y + 2.7, null, 'winOld', 'winIn', 'trim');
    const Fhw = face(6.2, 0, -1, 0), Fhwi = face(6.55, 0, 1, 0); for (const z of [-9.5, -6.5, -3.5]) win2(B, Bi, Fhw, Fhwi, z, 0.8, Y + 0.9, Y + 2.7, null, 'winOld', 'winIn', 'trim');
    // lawn sign on the Orchard St side, flagpole on the corner lawn, walk from the tower steps to the street
    const Fsg = face(-8.0, -25.0, 0, -1); B.box('pole', -10.15, -10.0, -0.5, 1.9, -25.08, -24.92); B.box('pole', -6.0, -5.85, -0.5, 1.9, -25.08, -24.92);
    B.box('trim', -10.2, -5.8, 0.75, 1.95, -25.06, -24.94); sign(B, Fsg, 0, 0, 1.38, 3.9, 0.45, 0.07); sign(B, Fsg, 1, 0, 0.88, 3.9, 0.42, 0.07);
    sign(B, face(-8.0, -24.94, 0, 1), 13, 0, 1.1, 3.0, 0.5, 0.0);
    flagpole(B, -24.0, -20.0, 10.5);
  },
  int(s, B) { const Y = CH_YS;
    drawFloors(s, B);
    // white cathedral ceiling (sloped sides, flat centre), vestibule / link / hall ceilings
    B.quad('ceil', [-14.25, 4.8, 8.15], [-10.8, 8.4, 8.15], [-10.8, 8.4, -11.85], [-14.25, 4.8, -11.85], nrm(1, 1, 0)); B.quad('ceil', [-6.2, 8.4, 8.15], [-2.75, 4.8, 8.15], [-2.75, 4.8, -11.85], [-6.2, 8.4, -11.85], nrm(-1, 1, 0));
    B.quad('ceil', [-10.8, 8.4, 8.15], [-6.2, 8.4, 8.15], [-6.2, 8.4, -11.85], [-10.8, 8.4, -11.85], [0, -1, 0]);
    B.tri('plaster', [-14.25, 4.8, -11.84], [-2.75, 4.8, -11.84], [-8.5, 9.9, -11.84], [0, 0, 1], [-14.25, 4.8], [-2.75, 4.8], [-8.5, 9.9]); B.tri('plaster', [-2.75, 4.8, 8.14], [-14.25, 4.8, 8.14], [-8.5, 9.9, 8.14], [0, 0, -1], [2.75, 4.8], [14.25, 4.8], [8.5, 9.9]);
    for (const z of [-10.0, -4.0, 2.0, 7.0]) { B.box('panel', -14.25, -2.75, 8.3, 8.42, z - 0.12, z + 0.12); }
    B.box('ceil', -19.75, -14.25, 3.12, 3.16, -3.95, 1.95); B.box('ceil', -2.3, 1.45, Y + 3.2, Y + 3.25, -9.15, -5.65); B.box('ceil', -2.3, 0.55, 3.25, 3.3, -5.2, -2.65);
    B.box('ceilAc', -1.85, 5.75, 3.4, 3.45, -0.55, 13.15); B.box('ceilAc', 6.55, 19.35, 3.9, 3.95, -11.45, 9.25);
    // chancel: wood-panel wall with the cross, pulpit (left) + lectern (right) of the split chancel, communion table, organ + choir chairs
    B.box('panel', -11.2, -5.8, Y + 0.45, Y + 5.8, -11.84, -11.78); B.box('brass', -8.62, -8.38, Y + 1.8, Y + 4.6, -11.78, -11.72); B.box('brass', -9.4, -7.6, Y + 3.55, Y + 3.8, -11.78, -11.72);
    B.box('oak', -12.9, -11.6, Y + 0.45, Y + 1.65, -9.8, -8.9); B.box('oak', -13.0, -11.5, Y + 1.6, Y + 1.7, -9.9, -8.8); B.box('oak', -5.4, -4.4, Y + 0.45, Y + 1.5, -9.7, -9.0); B.box('oak', -5.5, -4.3, Y + 1.45, Y + 1.55, -9.75, -8.95);
    B.box('oak', -9.6, -7.4, Y + 0.45, Y + 1.35, -10.4, -9.6); B.box('trim', -9.65, -7.35, Y + 1.35, Y + 1.38, -10.45, -9.55); B.box('brass', -8.6, -8.4, Y + 1.38, Y + 1.7, -10.1, -9.9);
    B.box('oak', -14.2, -13.2, Y + 0.45, Y + 1.7, -11.6, -9.9); B.box('dark', -14.0, -13.4, Y + 1.0, Y + 1.05, -11.4, -10.1);   // organ console
    for (let i = 0; i < 6; i++) { const x = -6.6 + i * 0.55; B.box('carpetR', x, x + 0.42, Y + 0.9, Y + 0.95, -11.4, -11.0); B.box('carpetR', x, x + 0.42, Y + 0.95, Y + 1.5, -11.45, -11.38); }
    // two banks of oak pews, centre aisle
    for (let z = -6.8; z <= 7.0; z += 1.0) for (const [x0, x1] of [[-13.9, -9.25], [-7.75, -3.1]]) {
      B.box('oak', x0, x1, Y + 0.42, Y + 0.48, z, z + 0.45); B.box('oak', x0, x1, Y + 0.48, Y + 0.98, z + 0.42, z + 0.5); B.box('oak', x0, x0 + 0.06, Y, Y + 0.98, z - 0.02, z + 0.5); B.box('oak', x1 - 0.06, x1, Y, Y + 0.98, z - 0.02, z + 0.5); }
    // pendant lights down the nave, hymn board, vestibule bench
    for (const z of [-6.0, -1.0, 4.0]) { B.box('dark', -8.52, -8.48, 6.2, 8.4, z - 0.02, z + 0.02); B.geo('lamp', new THREE.SphereGeometry(1, 8, 6), -8.5, 6.0, z, 0.32, 0.32, 0.32); }
    B.box('oak', -14.22, -14.16, Y + 1.6, Y + 2.8, -6.0, -5.0); B.box('oak', 0.0, 0.5, Y, Y + 0.45, -8.9, -6.2);
    // parish hall: folding tables and chairs, kitchen pass-through counter
    for (const [x, z] of [[9.5, -8], [9.5, -3], [9.5, 2], [15.5, -8], [15.5, -3], [15.5, 2]]) { B.box('trim', x - 1.2, x + 1.2, Y + 0.72, Y + 0.76, z - 0.45, z + 0.45); B.box('dark', x - 1.1, x - 1.06, Y, Y + 0.72, z - 0.4, z + 0.4); B.box('dark', x + 1.06, x + 1.1, Y, Y + 0.72, z - 0.4, z + 0.4); }
    B.box('oak', 7.0, 12.0, Y, Y + 1.0, 7.8, 8.5);
  }};

/* ======================= Raynham Veterans Memorial Town Hall, 558 South Main St ======================= */
// local frame: +lx toward South Main St (front), lz along the street (+ = south).
const TH_Y1 = 1.3, TH_E = 9.0;
const HALL = {id: 'raynham-town-hall', name: 'Raynham Town Hall', osm: 'way 215782773', O: {x: 899.0, z: 1162.5}, ang: 5.95, cen: [2, 0],
  entry: [12.6, 3.5], bounds: [-14, 30, -24, 24],
  plan(s) { const Y = TH_Y1, T = T0;
    s.FOOT.push([-2.6, 9.3, -18.9, 18.3], [-10.3, -2.6, -5.2, 4.6], [-9.1, -2.4, -18.9, -12.1]);
    wall(s, 'z', -18.9, 18.3, 8.85, 9.3, T, TH_E, [[2.6, 4.4, Y, Y + 2.6]], 'brick', 'paint', -1);
    wall(s, 'z', -18.9, 18.3, -2.6, -2.15, T, TH_E, null, 'brick', 'paint', 1);
    wall(s, 'x', -2.6, 9.3, -18.9, -18.45, T, TH_E, null, 'brick', 'paint', 1); wall(s, 'x', -2.6, 9.3, 17.85, 18.3, T, TH_E, null, 'brick', 'paint', -1);
    // rear one-storey wings (closed)
    solidBox(s, 'brick', -10.3, -2.6, -5.2, 4.6, T, 5.4); solidBox(s, 'brick', -9.1, -2.6, -18.9, -12.1, T, 5.4);
    // inside: meeting room (north end), lobby (middle), clerk / treasurer / assessors (south end)
    wall(s, 'x', -2.15, 8.85, -6.2, -6.0, Y, Y + 3.6, [[2.4, 4.6, Y, Y + 2.4]], 'paint', 'paint', 2);
    wall(s, 'x', -2.15, 8.85, 7.5, 7.7, Y, Y + 3.6, [[5.0, 6.8, Y, Y + 2.3]], 'paint', 'paint', 2);
    solidBox(s, 'oak', -2.15, -0.35, 1.0, 6.4, Y, Y + 3.6);   // stair to the upper floor (closed off)
    fl(s, [-2.15, 8.85, -18.45, -6.2], Y, 'carpet', 'dark'); fl(s, [-2.15, 8.85, -6.2, 7.7], Y, 'tile', 'dark'); fl(s, [-2.15, 8.85, 7.7, 17.85], Y, 'carpet', 'dark');
    fl(s, [-2.15, 1.2, -17.0, -7.4], Y + 0.3, 'oak'); fl(s, [8.85, 9.3, 2.6, 4.4], Y, 'tile');
    ramp(s, 9.3, 12.6, 2.2, 4.8, Y, 0.0, 6, 'cast', 'x');
  },
  ext(s, B, Bi) { const Y = TH_Y1;
    drawWalls(s, B);
    // white raised base (proud of the brick), belt course, cornice
    B.box('cast', 9.3, 9.38, T0, Y + 0.25, -18.98, 18.38); B.box('cast', -2.68, -2.6, T0, Y + 0.25, -18.98, 18.38); B.box('cast', -2.6, 9.38, T0, Y + 0.25, -18.98, -18.9); B.box('cast', -2.6, 9.38, T0, Y + 0.25, 18.3, 18.38);
    B.box('trim', 9.3, 9.42, TH_E - 0.5, TH_E, -19.0, 18.4); B.box('trim', -2.72, -2.6, TH_E - 0.5, TH_E, -19.0, 18.4); B.box('trim', -2.7, 9.4, TH_E - 0.5, TH_E, -19.02, -18.9); B.box('trim', -2.7, 9.4, TH_E - 0.5, TH_E, 18.3, 18.42);
    hip(B, 'shingleG', -2.6, 9.3, -18.9, 18.3, TH_E, 11.7, 0.55); hip(B, 'shingleG', -10.3, -2.6, -5.2, 4.6, 5.4, 7.0, 0.4); hip(B, 'shingleG', -9.1, -2.6, -18.9, -12.1, 5.4, 6.9, 0.4);
    B.box('trim', -10.4, -2.6, 5.0, 5.4, -5.3, 4.7); B.box('trim', -9.2, -2.6, 5.0, 5.4, -19.0, -12.0);
    // domed cupola on the ridge
    B.box('trim', 2.55, 4.15, 11.0, 12.5, 2.7, 4.3); B.box('trim', 2.4, 4.3, 12.45, 12.65, 2.55, 4.45); B.cyl('trim', 3.35, 3.5, 0.62, 12.65, 13.9, 12);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.box('dark', 3.35 + Math.cos(a) * 0.6 - 0.12, 3.35 + Math.cos(a) * 0.6 + 0.12, 12.95, 13.6, 3.5 + Math.sin(a) * 0.6 - 0.12, 3.5 + Math.sin(a) * 0.6 + 0.12); }
    B.cyl('trim', 3.35, 3.5, 0.72, 13.9, 14.05, 12); B.geo('copper', new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 3.35, 14.05, 3.5, 0.7, 0.62, 0.7); B.cyl('brass', 3.35, 3.5, 0.03, 14.6, 15.3, 4);
    // front (South Main St): bays of tall white multi-pane windows, round-arched window over the entry, basement lights in the base
    const Ff = face(9.3, 0, 1, 0), Ffi = face(8.85, 0, -1, 0);
    for (let z = -17.0; z <= 17.1; z += 2.62) { const u = -z, door = Math.abs(z - 3.5) < 1.4;
      if (!door) { win2(B, Bi, Ff, Ffi, u, 1.35, Y + 0.7, Y + 3.3, null, 'winOld', 'winIn', 'trim'); win2(B, null, Ff, null, u, 1.1, 0.25, 1.0, null, 'winOld', null, null, 0.1); }
      win2(B, null, Ff, null, u, 1.35, 5.6, 8.2, null, 'winOld', null, 'trim'); }
    win2(B, null, Ff, null, -3.5, 2.6, 5.4, 8.35, 'round', 'winOld', null, 'trim');
    fbox(B, 'trim', Ff, -4.75, -2.25, Y, Y + 2.85, 0, 0.12); fbox(B, 'trim', Ff, -4.9, -2.1, Y + 2.85, Y + 3.15, 0, 0.35);   // entry surround + hood
    { const c = fp(Ff, -3.5, 0, 0.3); B.tri('trim', [c[0], Y + 3.15, c[2] + 1.45], [c[0], Y + 3.15, c[2] - 1.45], [c[0], Y + 3.85, c[2]], [1, 0, 0], [0, 0], [2.9, 0], [1.45, 0.7]); }
    sign(B, Ff, 3, -3.5, Y + 3.95, 3.4, 0.36, 0.04);
    fbox(B, 'door', Ff, -4.4, -4.32, Y, Y + 2.6, -0.6, 0.0); fbox(B, 'door', Ff, -2.68, -2.6, Y, Y + 2.6, -0.6, 0.0);
    // ends + back
    const Fn = face(0, -18.9, 0, -1), Fni = face(0, -18.45, 0, 1), Fs = face(0, 18.3, 0, 1), Fsi = face(0, 17.85, 0, -1), Fb = face(-2.6, 0, -1, 0);
    for (const x of [-0.6, 3.35, 7.3]) { win2(B, Bi, Fn, Fni, -x, 1.35, Y + 0.7, Y + 3.3, null, 'winOld', 'winIn', 'trim'); win2(B, null, Fn, null, -x, 1.35, 5.6, 8.2, null, 'winOld', null, 'trim');
      win2(B, Bi, Fs, Fsi, x, 1.35, Y + 0.7, Y + 3.3, null, 'winOld', 'winIn', 'trim'); win2(B, null, Fs, null, x, 1.35, 5.6, 8.2, null, 'winOld', null, 'trim'); }
    for (const z of [-10.0, 7.0, 11.0, 15.0]) { win2(B, null, Fb, null, z, 1.2, 5.6, 8.0, null, 'winOld', null, 'trim'); }
    const Fw1 = face(-10.3, 0, -1, 0); for (const z of [-3.2, 0, 2.8]) win2(B, null, Fw1, null, z, 1.1, Y + 0.7, Y + 2.9, null, 'winOld', null, 'trim');
    // flagpole, lawn sign, walk to the street
    flagpole(B, 22.0, -7.0, 11.0);
    const Fsg = face(24.5, 11.0, 1, 0); B.box('trim', 24.4, 24.6, -0.5, 0.35, 9.0, 13.0); B.box('brick', 24.42, 24.58, 0.35, 1.7, 9.0, 13.0); sign(B, Fsg, 2, 0, 0.9, 3.6, 0.6, 0.1); sign(B, face(24.4, 11.0, -1, 0), 9, 0, 0.95, 3.6, 0.5, 0.0);
  },
  int(s, B) { const Y = TH_Y1;
    drawFloors(s, B);
    B.box('ceilAc', -2.15, 8.85, Y + 3.6, Y + 3.65, -18.45, 17.85);
    for (const z of [-15, -10, -3, 3, 12]) for (const x of [1.0, 6.0]) B.box('lamp', x - 0.6, x + 0.6, Y + 3.56, Y + 3.6, z - 0.3, z + 0.3);
    // meeting room: dais, board table, chairs, flags, town panel on the back wall, public seating, lectern
    B.box('oak', -0.9, 0.1, Y + 0.3, Y + 1.05, -16.0, -8.4); B.box('oak', -1.0, 0.25, Y + 1.05, Y + 1.1, -16.1, -8.3);
    for (let z = -15.4; z <= -8.8; z += 1.3) { B.box('black', -1.7, -1.15, Y + 0.75, Y + 0.82, z - 0.25, z + 0.25); B.box('black', -1.75, -1.68, Y + 0.82, Y + 1.6, z - 0.25, z + 0.25); }
    B.box('panel', -2.13, -2.1, Y + 1.2, Y + 3.2, -15.5, -8.0); sign(B, face(-2.09, -11.75, 1, 0), 9, 0, Y + 2.3, 4.6, 0.55, 0.0); sign(B, face(-2.09, -11.75, 1, 0), 7, 0, Y + 1.5, 4.6, 0.5, 0.0);
    flagpole(B, -1.6, -16.6, Y + 2.6); B.box('blue', -1.6, -1.55, Y + 1.2, Y + 2.4, -7.85, -7.0);
    for (let x = 2.6; x <= 8.0; x += 0.95) for (let z = -16.6; z <= -8.0; z += 0.62) { if (Math.abs(z + 12.2) < 0.7) continue; B.box('carpet', x, x + 0.48, Y + 0.45, Y + 0.5, z, z + 0.46); B.box('carpet', x + 0.42, x + 0.48, Y + 0.5, Y + 0.95, z, z + 0.46); }
    B.box('oak', 1.6, 2.1, Y, Y + 1.15, -12.6, -11.9);
    // lobby: veterans plaque, directory, benches; clerk counter on the south side
    B.box('cast', 3.0, 7.0, Y + 1.0, Y + 2.6, 7.45, 7.5); sign(B, face(5.0, 7.44, 0, -1), 14, 0, Y + 1.85, 3.6, 0.45, 0.0); sign(B, face(5.0, 7.44, 0, -1), 3, 0, Y + 1.2, 3.6, 0.42, 0.0);
    sign(B, face(-0.33, 3.7, 1, 0), 9, 0, Y + 2.2, 4.0, 0.45, 0.02);
    B.box('oak', 6.6, 8.6, Y, Y + 0.45, -5.6, -5.1); B.box('oak', 6.6, 8.6, Y, Y + 0.45, 6.9, 7.4);
    B.box('oak', 0.0, 8.0, Y, Y + 1.1, 10.4, 11.0); B.box('trim', -0.05, 8.05, Y + 1.1, Y + 1.15, 10.35, 11.05); B.box('glassT', 0.0, 8.0, Y + 1.15, Y + 2.2, 10.65, 10.7);
    sign(B, face(4.0, 17.84, 0, -1), 8, 0, Y + 2.3, 6.5, 0.5, 0.0);
    for (const x of [1.0, 4.5]) { B.box('oak', x, x + 1.6, Y + 0.72, Y + 0.76, 13.5, 14.3); B.box('dark', x + 0.6, x + 1.1, Y, Y + 0.72, 13.8, 14.0); }
  }};

/* ======================= Raynham Police + Fire headquarters, 37 / 53 Orchard St (one building) ======================= */
// local frame: lx along Orchard St (south-east +), front (-lz) faces Orchard St.  Fire apparatus hall in the middle, police wing + portico south-east.
const PS_YA = 0.1, PS_YL = 0.35, PS_H = 6.4, BAYS = [-20.19, -15.83, -11.47, -7.11], OPEN_BAY = 1;
function engine(B, x, z, ln) {   // simple pumper: cab + body + ladder + wheels + light bar, nose toward -lz
  const z0 = z - ln / 2, z1 = z + ln / 2;
  B.box('red', x - 1.25, x + 1.25, 0.55, 3.0, z0, z0 + 2.4); B.box('winOld', x - 1.2, x + 1.2, 1.9, 2.75, z0 - 0.01, z0 + 0.6); B.box('red', x - 1.25, x + 1.25, 0.55, 2.9, z0 + 2.4, z1);
  B.box('chrome', x - 1.3, x + 1.3, 0.45, 0.75, z0 - 0.25, z0); B.box('lamp', x - 1.0, x + 1.0, 3.0, 3.15, z0 + 0.3, z0 + 0.6); B.box('red', x - 0.9, x + 0.9, 3.0, 3.06, z0 + 0.62, z0 + 0.9);
  B.box('chrome', x - 1.26, x + 1.26, 1.2, 1.3, z0 + 2.5, z1 - 0.2); for (let i = 0; i < 4; i++) B.box('dark', x - 1.27, x + 1.27, 1.45, 2.6, z0 + 2.8 + i * 1.7, z0 + 4.2 + i * 1.7);
  B.box('chrome', x - 0.75, x - 0.65, 3.0, 3.25, z0 + 2.6, z1 - 0.3); B.box('chrome', x + 0.65, x + 0.75, 3.0, 3.25, z0 + 2.6, z1 - 0.3); for (let zz = z0 + 2.8; zz < z1 - 0.3; zz += 0.5) B.box('chrome', x - 0.7, x + 0.7, 3.12, 3.16, zz, zz + 0.06);
  for (const zz of [z0 + 1.4, z1 - 2.6, z1 - 1.4]) for (const sx of [-1, 1]) B.geo('black', new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12).rotateZ(Math.PI / 2), x + sx * 1.08, 0.5, zz, 1, 1, 1);
  sign(B, face(x + 1.26, z, 1, 0), 12, 0, 1.55, 2.6, 0.5, 0.02); sign(B, face(x - 1.26, z, -1, 0), 12, 0, 1.55, 2.6, 0.5, 0.02); }
function cruiser(B, x, z, yawZ) {   // black-and-white cruiser, long axis along lz if yawZ else lx
  const L = 2.5, W = 0.95, bx = yawZ ? [x - W, x + W] : [x - L, x + L], bz = yawZ ? [z - L, z + L] : [z - W, z + W];
  B.box('cruiser', bx[0], bx[1], 0.3, 0.95, bz[0], bz[1]); const cx = yawZ ? [x - W + 0.08, x + W - 0.08] : [x - 1.1, x + 0.9], cz = yawZ ? [z - 1.1, z + 0.9] : [z - W + 0.08, z + W - 0.08];
  B.box('trim', cx[0], cx[1], 0.95, 1.4, cz[0], cz[1]); B.box('winOld', cx[0] - 0.01, cx[1] + 0.01, 1.0, 1.35, cz[0] + 0.15, cz[1] - 0.15);
  B.box('red', x - 0.35, x + 0.35, 1.4, 1.5, z - 0.35, z + 0.35); B.box('blue', yawZ ? x - 0.7 : x - 0.1, yawZ ? x - 0.35 : x + 0.1, 1.4, 1.5, yawZ ? z - 0.1 : z - 0.7, yawZ ? z + 0.1 : z - 0.35);
  for (const a of [-1.6, 1.6]) for (const b of [-1, 1]) { const px = yawZ ? x + b * W : x + a, pz = yawZ ? z + a : z + b * W; B.box('black', px - 0.33, px + 0.33, 0.0, 0.62, pz - 0.33, pz + 0.33); } }
const SAFETY = {id: 'raynham-public-safety', name: 'Raynham Police + Fire headquarters', osm: 'way 215781990', O: {x: 1397.0, z: 729.0}, ang: 51.2, cen: [0, 0],
  entry: [-13.6, -14.0], bounds: [-34, 52, -36, 24],
  plan(s) { const T = T0, YA = PS_YA, YL = PS_YL;
    s.FOOT.push([-22.8, -4.5, -7.4, 17.2], [-4.5, 4.2, -12.5, 17.1], [4.2, 19.8, -7.1, 9.9], [4.2, 14.5, 9.9, 17.1], [19.8, 30.7, -16.6, 9.9], [-28.6, -22.8, -6.1, 18.2]);
    // apparatus hall (walkable): four door openings, three closed by overhead doors
    wall(s, 'x', -22.8, -4.5, -7.4, -7.0, T, PS_H, BAYS.map(c => [c - 1.75, c + 1.75, YA, YA + 4.3]), 'brick', 'cmu', 1);
    BAYS.forEach((c, i) => { if (i !== OPEN_BAY) wl(s, c - 1.75, c + 1.75, -7.3, -7.1, YA, YA + 4.3); });
    wall(s, 'x', -22.8, -4.5, 16.8, 17.2, T, PS_H, null, 'brick', 'cmu', -1); wall(s, 'z', -7.0, 16.8, -22.8, -22.4, T, PS_H, null, 'brick', 'cmu', 1);
    wall(s, 'z', -7.0, 16.8, -4.9, -4.5, T, PS_H, null, 'brick', 'cmu', -1);
    // closed blocks: fire HQ office block (taller), police wing, north-west wing, rear link
    solidBox(s, 'brick', -4.5, 4.2, -12.5, 17.1, T, PS_H + 0.3); solidBox(s, 'brick', 19.8, 30.7, -16.6, 9.9, T, 4.2); solidBox(s, 'brick', -28.6, -22.8, -6.1, 18.2, T, 4.0);
    solidBox(s, 'brick', 4.2, 14.5, 9.9, 17.1, T, 4.2); solidBox(s, 'brick', 4.2, 19.8, 3.0, 9.9, T, 4.2);
    // police lobby (walkable) between the fire block and the police wing
    wall(s, 'x', 4.2, 19.8, -7.1, -6.75, T, 4.2, [[11.2, 13.0, YL, YL + 2.3]], 'brick', 'paint', 1); wall(s, 'x', 4.2, 19.8, 2.8, 3.0, YL, 3.6, null, 'paint', 'paint', -1);
    fl(s, [-22.4, -4.9, -7.0, 16.8], YA, 'conc'); fl(s, [BAYS[OPEN_BAY] - 1.75, BAYS[OPEN_BAY] + 1.75, -7.4, -7.0], YA, 'conc');
    fl(s, [4.2, 19.8, -6.75, 2.8], YL, 'tile', 'dark'); fl(s, [11.2, 13.0, -7.1, -6.75], YL, 'tile'); fl(s, [8.0, 19.8, -11.2, -7.1], YL, 'conc'); ramp(s, 10.6, 13.6, -12.6, -11.2, 0.0, YL, 2, 'conc');
  },
  ext(s, B, Bi) { const YA = PS_YA, YL = PS_YL;
    drawWalls(s, B);
    // roofs: flat slabs with white fascias on the low wings, brick parapets on the tall blocks
    B.box('dark', -22.8, -4.5, PS_H - 0.05, PS_H, -7.4, 17.2); B.box('brickD', -22.9, -4.4, PS_H, PS_H + 0.25, -7.5, -7.3);
    B.box('dark', -4.5, 4.2, PS_H + 0.25, PS_H + 0.3, -12.5, 17.1); B.box('trim', -4.6, 4.3, PS_H + 0.3, PS_H + 0.45, -12.6, 17.2);
    for (const [x0, x1, z0, z1, h] of [[19.8, 30.7, -16.6, 9.9, 4.2], [4.2, 19.8, -7.1, 9.9, 4.2], [4.2, 14.5, 9.9, 17.1, 4.2], [-28.6, -22.8, -6.1, 18.2, 4.0]]) {
      B.box('dark', x0, x1, h - 0.05, h, z0, z1); B.box('trim', x0 - 0.12, x1 + 0.12, h - 0.45, h + 0.05, z0 - 0.12, z0); B.box('trim', x0 - 0.12, x1 + 0.12, h - 0.45, h + 0.05, z1, z1 + 0.12);
      B.box('trim', x0 - 0.12, x0, h - 0.45, h + 0.05, z0, z1); B.box('trim', x1, x1 + 0.12, h - 0.45, h + 0.05, z0, z1); }
    // apparatus doors: three closed overhead doors, one rolled up (drum at the head)
    const Fa = face(-13.65, -7.4, 0, -1);
    BAYS.forEach((c, i) => { const u = -(c + 13.65);
      if (i !== OPEN_BAY) { fq(B, 'ohdoor', Fa, u - 1.75, u + 1.75, YA, YA + 4.3, -0.2, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [a * 3.5, b * 4.3])); }
      else B.box('trim', c - 1.75, c + 1.75, YA + 4.0, YA + 4.3, -7.0, -6.5);
      B.box('red', c - 0.1, c + 0.1, YA + 4.5, YA + 4.68, -7.5, -7.4); });
    sign(B, Fa, 5, 0, 4.75, 12.5, 0.9, 0.03);
    // fire HQ block: a few windows; low wings: rows of white-framed windows
    const Ffb = face(-0.15, -12.5, 0, -1); win2(B, null, Ffb, null, 0, 1.0, 1.2, 2.6, null, 'winOld', null, 'trim'); B.box('lamp', -0.6, 0.3, 3.4, 3.55, -12.6, -12.5);
    const Fpw = face(25.25, -16.6, 0, -1); for (let u = -4.2; u <= 4.3; u += 1.4) win2(B, null, Fpw, null, u, 0.9, 1.0, 2.9, null, 'winOld', null, 'trim');
    const Fpe = face(30.7, -3.35, 1, 0); for (let u = -11.5; u <= 11.6; u += 1.45) win2(B, null, Fpe, null, u, 0.9, 1.0, 2.9, null, 'winOld', null, 'trim');
    const Fnw = face(-25.7, -6.1, 0, -1); for (const u of [-1.6, 0, 1.6]) win2(B, null, Fnw, null, u, 0.9, 1.0, 2.8, null, 'winOld', null, 'trim');
    const Fnw2 = face(-28.6, 6.0, -1, 0); for (let u = -10.5; u <= 10.6; u += 1.5) win2(B, null, Fnw2, null, u, 0.9, 1.0, 2.8, null, 'winOld', null, 'trim');
    const Fl = face(12.0, -7.1, 0, -1), Fli = face(12.0, -6.75, 0, 1);
    for (const u of [-5.6, -4.0, 4.0, 5.6]) win2(B, Bi, Fl, Fli, u, 1.0, YL + 0.8, YL + 2.6, null, 'winOld', 'winIn', 'trim');
    fq(B, 'glassT', Fl, -0.9, 0.9, YL, YL + 2.3, -0.15); B.box('chrome', 11.15, 11.25, YL, YL + 2.35, -7.15, -6.7); B.box('chrome', 12.95, 13.05, YL, YL + 2.35, -7.15, -6.7);
    // police portico: flat roof with a white fascia on slim white columns
    B.box('trim', 7.9, 19.8, 3.05, 3.6, -11.3, -7.1); B.box('dark', 8.0, 19.8, 3.6, 3.62, -11.2, -7.1);
    for (const x of [8.3, 12.1, 15.9, 19.5]) B.cyl('trim', x, -10.95, 0.13, YL, 3.05, 10);
    sign(B, face(13.85, -11.3, 0, -1), 4, 0, 3.12, 9.0, 0.42, 0.01); B.box('lamp', 11.6, 12.6, 3.0, 3.05, -9.6, -8.6);
    // apron (concrete) to Orchard St, police lot with cruisers, flagpole, blue police sign, bollards
    ground(s, B, 'conc', -23.0, -4.5, -28.5, -7.4, 6); ground(s, B, 'asphalt', 31.0, 47.0, -15.0, 9.0, 6); ground(s, B, 'asphalt', 19.8, 31.0, -26.0, -16.6, 4);
    gstripes(s, B, 32.0, 46.0, -14.0, 3.0); cruiser(B, 34.5, -9.5, true); cruiser(B, 37.5, -9.5, true); cruiser(B, 24.0, -21.0, false);
    flagpole(B, 0.0, -21.0, 11.0); B.box('pole', 29.0, 29.1, -0.5, 1.6, -24.05, -23.95); B.box('pole', 31.5, 31.6, -0.5, 1.6, -24.05, -23.95); B.box('blue', 28.95, 31.65, 0.7, 1.7, -24.1, -23.9);
    sign(B, face(30.3, -24.1, 0, -1), 6, 0, 0.75, 2.6, 0.9, 0.01);
    for (const c of BAYS) for (const sx of [-1.95, 1.95]) B.cyl('yellow', c + sx, -7.9, 0.12, -0.3, 1.1, 8);
  },
  int(s, B) { const YA = PS_YA, YL = PS_YL;
    drawFloors(s, B);
    B.box('ceilAc', -22.4, -4.9, PS_H - 0.6, PS_H - 0.55, -7.0, 16.8); for (let z = -4; z < 16; z += 5) for (const c of BAYS) B.box('lamp', c - 0.5, c + 0.5, PS_H - 0.62, PS_H - 0.6, z, z + 0.3);
    engine(B, BAYS[OPEN_BAY], 2.6, 10.0); engine(B, BAYS[2], 3.0, 10.0);
    // turnout gear lockers, hose rack, bay signage
    for (let z = -5.5; z < 15; z += 0.9) { B.box('dark', -22.38, -21.9, YA, YA + 2.0, z, z + 0.82); B.box('yellow', -22.0, -21.85, YA + 0.9, YA + 1.7, z + 0.15, z + 0.67); }
    B.box('red', -5.4, -4.92, YA + 1.0, YA + 2.6, 5.0, 9.0); sign(B, face(-13.65, 16.79, 0, -1), 5, 0, 3.4, 10.0, 0.7, 0.0); sign(B, face(-4.91, 0.0, -1, 0), 10, 0, 2.2, 3.0, 0.4, 0.0);
    // police lobby: front desk window, benches, signs
    B.box('ceilAc', 4.2, 19.8, 3.3, 3.35, -6.75, 2.8); B.box('lamp', 9.0, 15.0, 3.26, 3.3, -2.5, -1.9);
    B.box('oak', 6.0, 18.0, YL, YL + 1.1, 1.6, 2.4); B.box('trim', 5.95, 18.05, YL + 1.1, YL + 1.15, 1.55, 2.45); B.box('glassT', 6.0, 18.0, YL + 1.15, YL + 2.6, 2.0, 2.06);
    sign(B, face(12.0, 2.78, 0, -1), 4, 0, YL + 2.65, 7.5, 0.5, 0.0); sign(B, face(4.22, -2.0, 1, 0), 10, 0, YL + 1.8, 3.4, 0.45, 0.0); sign(B, face(19.78, -2.0, -1, 0), 11, 0, YL + 1.8, 3.4, 0.45, 0.0);
    B.box('paint', 4.2, 4.21, YL, 3.3, -6.75, 2.8); B.box('paint', 19.79, 19.8, YL, 3.3, -6.75, 2.8);
    B.box('oak', 4.6, 5.1, YL, YL + 0.45, -5.5, -1.0); B.box('oak', 18.9, 19.4, YL, YL + 0.45, -5.5, -1.0);
  }};

/* ======================= runtime: lazy build per building, collision, terrain hole, spots, boards, menus ======================= */
const DEFS = [CHURCH, HALL, SAFETY];   // add more Raynham landmarks here (same shape)
const SITES = DEFS.map(mkSite); SITES.forEach(s => s.plan(s));
function gHook(x, z, y) {
  for (const s of SITES) { if (!s.built) continue; const [lx, lz] = s.toL(x, z), b = s.bounds; if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue;
    const ly = y - s.Y0 + 0.65; let best = -1e9, hit = false;
    for (const f of s.S) { if (lx < f.x0 || lx > f.x1 || lz < f.z0 || lz > f.z1) continue; const fy = floorY(f, lx, lz); if (fy <= ly && fy > best) { best = fy; hit = true; } }
    if (hit) return best + s.Y0; if (inFoot(s, lx, lz)) return s.Y0; }
  return null; }
function bHook(x, z, y) {
  for (const s of SITES) { if (!s.built) continue; const [lx, lz] = s.toL(x, z), b = s.bounds; if (lx < b[0] || lx > b[1] || lz < b[2] || lz > b[3]) continue; const ly = y - s.Y0;
    for (const w of s.WL) if (lx > w.x0 - 0.3 && lx < w.x1 + 0.3 && lz > w.z0 - 0.3 && lz < w.z1 + 0.3 && w.y1 > ly + 0.35 && w.y0 < ly + 1.7) return true; }
  return false; }
function hooks() { W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); }
// keep grass tufts / generic houses off the footprints
W3D.keepOut = (W3D.keepOut || []).concat(...SITES.map(s => s.FOOT.map(r => { const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, w = s.toW(cx, cz); return {x: w[0], z: w[1], r: Math.hypot(r[1] - r[0], r[3] - r[2]) / 2 + 2, name: s.name}; })));
// terrain hole: discard terrain fragments inside each built footprint (each box carries its building's origin + rotation)
const NB = 16, TU = {rcOn: {value: 0}, rcN: {value: 0}, rcO: {value: Array.from({length: NB}, () => new THREE.Vector4())}, rcB: {value: Array.from({length: NB}, () => new THREE.Vector4())}};
function holeUniforms() { let n = 0; SITES.forEach(s => { if (!s.built) return; s.FOOT.forEach(r => { if (n >= NB) return; TU.rcO.value[n].set(s.O.x, s.O.z, s.CA, s.SA); TU.rcB.value[n].set(r[0] + 0.15, r[1] - 0.15, r[2] + 0.15, r[3] - 0.15); n++; }); });
  TU.rcN.value = n; TU.rcOn.value = n > 0 ? 1 : 0; }
const patched = new Set();
function patchTerrain() { const ms = []; (W3D.root ? W3D.root.children : []).forEach(m => { if (m.isMesh && /^(ring|terrain)/.test(m.name || '')) ms.push(m.material); }); if (W3D._terrainMat) ms.push(W3D._terrainMat);
  ms.forEach(mt => { if (!mt || patched.has(mt)) return; patched.add(mt); const ob = mt.onBeforeCompile, ck = mt.customProgramCacheKey;
    mt.onBeforeCompile = function (sh, rr) { if (ob) ob.call(this, sh, rr); Object.assign(sh.uniforms, TU);
      sh.vertexShader = 'varying vec3 vRcW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRcW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vRcW; uniform float rcOn; uniform int rcN; uniform vec4 rcO[' + NB + ']; uniform vec4 rcB[' + NB + '];\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' +
        'if (rcOn > 0.5) { for (int i = 0; i < ' + NB + '; i++) { if (i >= rcN) break; vec2 d = vRcW.xz - rcO[i].xy; vec2 l = vec2(d.x * rcO[i].z + d.y * rcO[i].w, -d.x * rcO[i].w + d.y * rcO[i].z);\n' +
        '  if (l.x > rcB[i].x && l.x < rcB[i].y && l.y > rcB[i].z && l.y < rcB[i].w) discard; } }'); };
    mt.customProgramCacheKey = function () { return (ck ? ck.call(this) : '') + '|rchole'; }; mt.needsUpdate = true; }); }
function clearTrees(s) { let n = 0; for (const im of (W3D.root ? W3D.root.children : [])) { if (!im.isInstancedMesh || im.count < 200) continue; const e = im.instanceMatrix.array; let ch = false;
    for (let i = 0; i < im.count; i++) { const o = i * 16, x = e[o + 12], z = e[o + 14]; if (Math.abs(x - s.CEN[0]) > 70 || Math.abs(z - s.CEN[1]) > 70 || (e[o] === 0 && e[o + 5] === 0)) continue;
      const [lx, lz] = s.toL(x, z); if (inFoot(s, lx, lz, 2.5) || (lx > s.bounds[0] + 4 && lx < s.bounds[1] - 4 && lz > s.bounds[2] + 4 && lz < s.bounds[2] + 14)) { for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[o + j] = 0; ch = true; n++; } }
    if (ch) im.instanceMatrix.needsUpdate = true; } return n; }
function dispose(g) { g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
function grp(s, part, fill) { const g = new THREE.Group(); g.name = part ? s.id + '-' + part : s.id; const B = new Bag(), Bi = new Bag(); fill(B, Bi);
  const p = new THREE.Vector3(s.O.x, s.Y0, s.O.z); g.position.copy(p); g.rotation.y = -s.ang * Math.PI / 180; g.updateMatrix(); g.matrixAutoUpdate = false;
  const MM = mats(); g.userData.tris = B.flush(g, MM, g.name) + Bi.flush(g, MM, g.name + '-in'); return g; }
function ensureExt(s) { if (s.ext) return;
  // floor datum: ground at the main entrance, but never below the highest ground under the footprint minus 0.45 m
  const e = s.toW(s.entry[0], s.entry[1]); let y = tH(e[0], e[1]), hi = -1e9; s.FOOT.forEach(r => { for (const [a, b] of [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]], [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2]]) { const w = s.toW(a, b); hi = Math.max(hi, tH(w[0], w[1])); } });
  s.Y0 = Math.max(y, hi - 0.45) + 0.02;
  if (!s.cut && W3D.realEarth && W3D.realEarth.addCut) { s.cut = true; W3D.realEarth.addCut({lat: s.ll.lat, lon: s.ll.lon, half: Math.max(s.bounds[1] - s.bounds[0], s.bounds[3] - s.bounds[2]) / 2 - 4, need: new RegExp('^' + s.id + '$')}); }
  s.ext = grp(s, '', (B, Bi) => s.ext_(s, B, Bi)); W3D.root.add(s.ext); s.built = true; hooks(); patchTerrain(); holeUniforms(); s.cleared = clearTrees(s);
  console.log('raynhamcenter: ' + s.id + ' exterior built, ' + (s.ext.userData.tris | 0) + ' tris, ' + s.cleared + ' trees cleared, Y0 ' + s.Y0.toFixed(2)); }
function ensureInt(s) { if (s.intr || !s.ext) return; s.intr = grp(s, 'int', B => s.int(s, B)); W3D.root.add(s.intr); console.log('raynhamcenter: ' + s.id + ' interior built, ' + (s.intr.userData.tris | 0) + ' tris'); }
function dropInt(s) { if (!s.intr) return; W3D.root.remove(s.intr); dispose(s.intr); s.intr = null; }
function dropExt(s) { dropInt(s); if (!s.ext) return; W3D.root.remove(s.ext); dispose(s.ext); s.ext = null; s.built = false; holeUniforms(); }
const sceneEl = () => document.querySelector('a-scene');
AFRAME.registerComponent('w3d-raynhamcenter', { tick: function (t) { const sc = this.el; if (!sc.camera || !W3D.root) return;
  if ((this.t || 0) > t - 500) return; this.t = t;
  if (!W3D.active) { SITES.forEach(s => { if (s.ext) s.ext.visible = false; if (s.intr) s.intr.visible = false; }); return; }
  const v = sc.camera.getWorldPosition(new THREE.Vector3());
  SITES.forEach(s => { const d = Math.hypot(v.x - s.CEN[0], v.z - s.CEN[1]);
    if (!s.ext && d < 900) ensureExt(s); else if (s.ext && d > 1400) dropExt(s);
    if (s.ext && !s.intr && d < 160) ensureInt(s); else if (s.intr && d > 260) dropInt(s);
    if (s.ext) s.ext.visible = true; if (s.intr) s.intr.visible = true; }); } });
(function attach() { const sc = sceneEl(); if (!sc) return setTimeout(attach, 300); sc.setAttribute('w3d-raynhamcenter', ''); })();
// ---------- arrival board ----------
let board = null;
function wrap(g, t, w) { const out = []; let line = ''; t.split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (g.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); if (line) out.push(line); return out; }
function showBoard(title, lines, foot) { if (board) { board.parent && board.parent.remove(board); board.geometry.dispose(); board = null; } const sc = sceneEl(); if (!sc || !sc.camera) return;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'); g.fillStyle = 'rgba(16,28,44,0.92)'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 620);
  g.fillStyle = '#ffe08a'; g.font = 'bold 40px system-ui, sans-serif'; g.fillText(title, 40, 70); g.fillStyle = '#eef4f6'; g.font = '25px system-ui, sans-serif'; let y = 114;
  lines.forEach(l => { wrap(g, l, 944).forEach(r => { if (y < 590) g.fillText(r, 40, y); y += 31; }); y += 8; }); g.fillStyle = '#9fb4bd'; g.font = '20px system-ui, sans-serif'; g.fillText(foot, 40, 616);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.12), new THREE.MeshBasicMaterial({map: t, fog: false, toneMapped: false, side: THREE.DoubleSide})); board.name = 'rcenter-board';
  const cam = sc.camera, p = cam.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
  board.position.set(p.x + f.x * 4.6 + f.z * 2.2, p.y - 0.3, p.z + f.z * 4.6 - f.x * 2.2); board.lookAt(p.x, p.y - 0.3, p.z); sc.object3D.add(board); }
setInterval(() => { if (!board) return; const sc = sceneEl(); if (!sc || !sc.camera) return; if (sc.camera.getWorldPosition(new THREE.Vector3()).distanceTo(board.position) > 60) { board.parent && board.parent.remove(board); board.geometry.dispose(); board = null; } }, 2000);
const BOARDS = {
  'raynham-church': ['The Stone Church - First Congregational Church of Raynham', ['785 South Main Street, at the Raynham Center corner of South Main and Orchard Streets. The congregation was gathered in 1731; its meeting houses have stood on this lot since the 1770s.',
    'After the 1913 fire the church was rebuilt in Raynham fieldstone and dedicated on April 1, 1915: a Gothic Revival nave with an offset square tower (its peaked roof added in 1938), pointed windows and a triple lancet. The 2007 addition brought the parish hall, entry link and an accessible entrance.',
    'Inside: oak pews, the white cathedral ceiling and the split chancel with pulpit and lectern.'], 'United Church of Christ  -  Raynham, Massachusetts'],
  'raynham-town-hall': ['Raynham Veterans Memorial Town Hall', ['558 South Main Street. The seat of town government: a two-storey red-brick Colonial Revival hall on a white raised base, with tall multi-pane windows, a round-arched window over the entry and a small domed cupola.',
    'Inside: the lobby with the veterans plaque, the Town Clerk / Treasurer / Assessors counter, and the Board of Selectmen meeting room with its dais and public seating.'], 'Town of Raynham, incorporated 1731'],
  'raynham-public-safety': ['Raynham Police + Fire headquarters', ['37 and 53 Orchard Street, Raynham Center. One brick municipal building: the fire department headquarters with its four apparatus bays in the middle, the police department wing with its white portico and front lobby to the south-east.',
    'Shown as the building stands today (the town is planning a new public safety building on this site). In an emergency, always dial 9-1-1.'], 'Raynham Fire Department  -  Raynham Police Department'] };
const level = () => { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'], sc = sceneEl(); if (lc && sc && !sc.is('vr-mode')) lc.pitchObject.rotation.x = -0.05; };
function spot(s, lx, lyF, lz, dx, dz, brd) { return () => { const go = () => { const w = s.toW(lx, lz), y = lyF === null ? tH(w[0], w[1]) + 0.09 : s.Y0 + lyF; W3D.teleportTo(w[0], y + 0.05, w[1], s.yawL(dx, dz)); level(); };
    const w0 = s.toW(lx, lz); W3D.teleportTo(w0[0], undefined, w0[1], s.yawL(dx, dz)); setTimeout(() => { ensureExt(s); ensureInt(s); go(); setTimeout(go, 700); if (brd && BOARDS[s.id]) { const b = BOARDS[s.id]; setTimeout(() => showBoard(b[0], b[1], b[2]), 1100); } }, 400); }; }
const [sC, sH, sP] = SITES;
const SP = {'raynham-church': spot(sC, -0.2, null, -24.0, 0.15, 1, true), 'raynham-church-sanctuary': spot(sC, -8.5, CH_YS, 7.4, 0, -1),
  'raynham-town-hall': spot(sH, 23.0, null, 3.5, -1, 0, true), 'raynham-town-hall-meeting': spot(sH, 7.6, TH_Y1, -12.2, -1, 0),
  'raynham-police': spot(sP, 12.1, null, -20.0, 0, 1, true), 'raynham-police-lobby': spot(sP, 12.1, PS_YL, -5.6, 0, 1),
  'raynham-fire': spot(sP, -13.65, null, -22.0, 0, 1, true), 'raynham-fire-bay': spot(sP, -13.4, PS_YA, -5.2, -0.45, 1)};
Object.assign(SP, {'first-congregational-raynham': SP['raynham-church'], 'stone-church': SP['raynham-church'], 'raynham-stone-church': SP['raynham-church'], 'raynham-townhall': SP['raynham-town-hall'],
  'raynham-police-station': SP['raynham-police'], 'raynham-fire-station': SP['raynham-fire'], 'raynham-public-safety': SP['raynham-fire']});
(function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP); })();
const MENU = [['raynham-church', 'Raynham: Stone Church', 'rcvr-church'], ['raynham-town-hall', 'Raynham Town Hall', 'rcvr-townhall'], ['raynham-police', 'Raynham Police', 'rcvr-police'], ['raynham-fire', 'Raynham Fire', 'rcvr-fire']];
function menus() { const ui = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
  MENU.forEach(([w, label, id]) => { if (ui && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.textContent = label; b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); }); ui.appendChild(b); }
    if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); }); bar.appendChild(p); } }); }
const iv = setInterval(() => { if (document.getElementById('jf-inbox') && document.getElementById('vrbar')) { menus(); clearInterval(iv); } }, 700); setTimeout(() => clearInterval(iv), 120000);
W3D.raynhamCenter = {stats: () => SITES.map(s => ({id: s.id, ext: !!s.ext, int: !!s.intr, tris: (s.ext ? s.ext.userData.tris : 0) + (s.intr ? s.intr.userData.tris : 0), Y0: s.Y0, cleared: s.cleared || 0})), SITES, ensureExt, ensureInt};
})();
