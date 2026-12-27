// Northeast University & Ballroom Circuit rooms (Dec 2 2026). One ES module registers nine FP_ROOMS guest rooms, uni-<campus>.
// Gateway, shuttle board, spots and menus: vr/w3d/universities.js (window.FP_UNI). Each room: the campus signature landmark in
// its real style (simple massing), a name plaque with a few true facts, a Ballroom Dance hall (sprung hardwood floor, mirrors,
// chandeliers, school-coloured banner; generic team / club names only, no people), shuttle boards. BU adds the BU Tennis Complex.
// Lean for Quest 3S: one merged vertex-coloured mesh for the scenery, one for the glow pieces, a few canvas textures.
// Room-local metres, y up; spawn on the campus walk at (0, 0, 30) facing north (-z); ballroom hall east (x 38..62); BU tennis west.
import {kit, skyAndLight, flat, water, panel} from '/raynham/vr/rooms/common.js?v=1';

const D2R = Math.PI / 180;
const HALL = {x0: 38, x1: 62, z0: -10, z1: 10, h: 8, door: 2.2};
const BALL_SPAWN = {x: 41.2, y: 0, z: 0, yaw: -90};
const CAMPUS_SPAWN = {x: 0, y: 0, z: 30, yaw: 0};
const TEN_SPAWN = {x: -40, y: 0, z: 2, yaw: 90};

// ---------- shared builders ----------
const pyr = T => { const g = new T.CylinderGeometry(0, 0.7071, 1, 4, 1); g.rotateY(Math.PI / 4); return g; };
function hip(K, T, x, y, z, w, h, d, c, ry) { K.add(pyr(T), c, [x, y + h / 2, z], [0, ry || 0, 0], [w, h, d]); }
function gable(K, T, x, y, z, w, h, d, c, ry) {   // ridge along local x
  const g = new T.CylinderGeometry(0.5, 0.5, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 2 + Math.PI); g.translate(0, 0.25, 0); g.scale(1, 1.333, 1.155);
  K.add(g, c, [x, y, z], [0, ry || 0, 0], [w, h, d]);
}
function cols(K, x0, x1, z, n, h, r, c, y0) { for (let i = 0; i < n; i++) { const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1); K.cyl(r * 0.88, r, h, c, [x, (y0 || 0) + h / 2, z], 10); K.box(r * 2.4, 0.3, r * 2.4, c, [x, (y0 || 0) + h + 0.15, z]); K.box(r * 2.4, 0.3, r * 2.4, c, [x, (y0 || 0) + 0.15, z]); } }
function colsZ(K, z0, z1, x, n, h, r, c, y0) { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / (n - 1); K.cyl(r * 0.88, r, h, c, [x, (y0 || 0) + h / 2, z], 10); K.box(r * 2.4, 0.3, r * 2.4, c, [x, (y0 || 0) + h + 0.15, z]); } }
// windows on a facade: rows x cols of dark panes on the face at z (facing +z when dir = 1)
function winsX(K, cx, w, z, dir, rows, ncol, y0, dy, ww, wh, c, ry) { for (let r = 0; r < rows; r++) for (let i = 0; i < ncol; i++) { const x = cx - w / 2 + (i + 0.5) * w / ncol; K.box(ww, wh, 0.12, c || 0x223040, [x, y0 + r * dy, z + dir * 0.03]); } }
function winsZ(K, cz, d, x, dir, rows, ncol, y0, dy, ww, wh, c) { for (let r = 0; r < rows; r++) for (let i = 0; i < ncol; i++) { const z = cz - d / 2 + (i + 0.5) * d / ncol; K.box(0.12, wh, ww, c || 0x223040, [x + dir * 0.03, y0 + r * dy, z]); } }
// a plain block building: body, cornice band, optional roof, windows on all four faces
function block(K, T, R, o) {
  const {x, z, w, d, h} = o; K.box(w, h, d, o.c, [x, h / 2, z]);
  if (o.band !== false) K.box(w + 0.3, 0.5, d + 0.3, o.trim || 0xe8e2d4, [x, h - 0.25, z]);
  if (o.base) K.box(w + 0.2, 1.0, d + 0.2, o.base, [x, 0.5, z]);
  if (o.roof === 'hip') hip(K, T, x, h, z, w + 0.4, o.rh || Math.min(w, d) * 0.3, d + 0.4, o.rc || 0x4a4f57);
  else if (o.roof === 'gable') { if (d > w) gable(K, T, x, h, z, d + 0.4, o.rh || w * 0.35, w + 0.4, o.rc || 0x4a4f57, 90); else gable(K, T, x, h, z, w + 0.4, o.rh || d * 0.35, d + 0.4, o.rc || 0x4a4f57); }
  else if (o.roof === 'flat') K.box(w + 0.1, 0.3, d + 0.1, o.rc || 0x6d6a66, [x, h + 0.15, z]);
  const fl = o.floors || Math.max(1, Math.floor((h - 1) / 3.6)), wc = o.wc || 0x2a3442;
  if (o.win !== false) { const nx = Math.max(1, Math.round(w / (o.bay || 3.2))), nz = Math.max(1, Math.round(d / (o.bay || 3.2)));
    winsX(K, x, w, z + d / 2, 1, fl, nx, 2.0, 3.6, 1.1, 1.9, wc); winsX(K, x, w, z - d / 2, -1, fl, nx, 2.0, 3.6, 1.1, 1.9, wc);
    winsZ(K, z, d, x + w / 2, 1, fl, nz, 2.0, 3.6, 1.1, 1.9, wc); winsZ(K, z, d, x - w / 2, -1, fl, nz, 2.0, 3.6, 1.1, 1.9, wc); }
  if (R) R.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
}
function tree(K, x, z, s) { s = s || 1; K.cyl(0.18 * s, 0.25 * s, 3 * s, 0x5b4632, [x, 1.5 * s, z], 6); K.ico(2.3 * s, 0x3f7a35, [x, 4.6 * s, z], [1, 1.15, 1]); K.ico(1.6 * s, 0x4c8a3c, [x + 0.6 * s, 5.8 * s, z - 0.3 * s]); }
function lamp(K, KG, x, z) { K.cyl(0.07, 0.1, 3.6, 0x1d1d1f, [x, 1.8, z], 6); K.box(0.3, 0.06, 0.3, 0x1d1d1f, [x, 3.62, z]); KG.box(0.24, 0.4, 0.24, 0xfff1c8, [x, 3.85, z]); K.cone(0.24, 0.3, 0x1d1d1f, [x, 4.2, z], 4, [0, 45, 0]); }
function canvasTex(T, w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function texPlane(T, g, tex, w, h, p, rx, ry, opt) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial(Object.assign({map: tex, transparent: false, depthWrite: true}, opt || {}))); m.position.set(...p); m.rotation.set(rx || 0, ry || 0, 0, 'YXZ'); g.add(m); return m; }

// ---------- ballroom dance hall (east of every campus) ----------
function ballroom(K, KG, T, g, R, c, ext) {
  const {x0, x1, z0, z1, h, door} = HALL, t = 0.45, cx = (x0 + x1) / 2, w = x1 - x0, d = z1 - z0, lin = 0xf3ead8, wain = 0x6b3f22;
  // shell (walls with the door gap on the west side), lining, ceiling, roof
  K.box(w + t, h, t, ext, [cx, h / 2, z0]); K.box(w + t, h, t, ext, [cx, h / 2, z1]); K.box(t, h, d + t, ext, [x1, h / 2, 0]);
  const sl = (d - 2 * door) / 2; K.box(t, h, sl, ext, [x0, h / 2, z0 + sl / 2]); K.box(t, h, sl, ext, [x0, h / 2, z1 - sl / 2]); K.box(t, h - 3.8, 2 * door, ext, [x0, 3.8 + (h - 3.8) / 2, 0]);
  const li = t / 2 + 0.04;
  K.box(w - 2 * li, h - 0.2, 0.04, lin, [cx, h / 2, z0 + li]); K.box(w - 2 * li, h - 0.2, 0.04, lin, [cx, h / 2, z1 - li]); K.box(0.04, h - 0.2, d - 2 * li, lin, [x1 - li, h / 2, 0]);
  K.box(0.04, h - 0.2, sl - li, lin, [x0 + li, h / 2, z0 + li / 2 + sl / 2]); K.box(0.04, h - 0.2, sl - li, lin, [x0 + li, h / 2, z1 - li / 2 - sl / 2]);
  // wainscot (dark wood, 1.1 m) on the lining
  const wi = li + 0.04; K.box(w - 2 * wi, 1.1, 0.04, wain, [cx, 0.6, z0 + wi]); K.box(w - 2 * wi, 1.1, 0.04, wain, [cx, 0.6, z1 - wi]);
  K.box(w + t + 0.6, 0.35, d + t + 0.6, 0xe8e2d4, [cx, h + 0.17, 0]); K.box(w - 1, 0.04, d - 1, 0xfbf5e6, [cx, h - 0.06, 0]);   // cornice + ceiling
  K.box(w + t, 0.3, d + t, 0xf6efe0, [cx, h - 0.25, 0]);
  hip(K, T, cx, h + 0.35, 0, w + 1.2, 4.2, d + 1.2, 0x3e4650);
  // exterior: tall windows N + S, entrance portico with 4 columns, steps, sign band
  winsX(K, cx, w - 4, z0 - t / 2, -1, 1, 6, 4.0, 0, 1.4, 4.0, 0x1d2a3a); winsX(K, cx, w - 4, z1 + t / 2, 1, 1, 6, 4.0, 0, 1.4, 4.0, 0x1d2a3a);
  K.box(2.6, 0.12, 9, 0xd8d2c4, [x0 - 1.6, 0.06, 0]); R.push([x0 - 0.3, z0 - 0.3, x1 + 0.3, z0 + 0.3], [x0 - 0.3, z1 - 0.3, x1 + 0.3, z1 + 0.3], [x1 - 0.3, z0, x1 + 0.3, z1], [x0 - 0.3, z0, x0 + 0.3, -door], [x0 - 0.3, door, x0 + 0.3, z1]); cols(K, x0 - 2.4, x0 - 2.4, -3.6, 1, 5.58, 0.3, 0xf2efe8, 0.12); cols(K, x0 - 2.4, x0 - 2.4, 3.6, 1, 5.58, 0.3, 0xf2efe8, 0.12);
  cols(K, x0 - 2.4, x0 - 2.4, -1.6, 1, 5.58, 0.3, 0xf2efe8, 0.12); cols(K, x0 - 2.4, x0 - 2.4, 1.6, 1, 5.58, 0.3, 0xf2efe8, 0.12);
  K.box(3.2, 0.6, 9.4, 0xf2efe8, [x0 - 1.4, 6.3, 0]); gable(K, T, x0 - 1.4, 6.6, 0, 3.4, 1.6, 9.6, 0xf2efe8, 0);
  // interior: mirrors along the east wall, barre, chandeliers, stage with music desk, seating
  const mx = x1 - li - 0.06; K.box(0.08, 3.0, d - 3, 0xb9a06a, [mx, 2.6, 0]);
  const mir = new T.Mesh(new T.PlaneGeometry(d - 3.3, 2.75), new T.MeshPhongMaterial({color: 0xcfdce6, specular: 0xffffff, shininess: 120, emissive: 0x1a2630}));
  mir.position.set(mx - 0.05, 2.6, 0); mir.rotation.y = -Math.PI / 2; g.add(mir);
  for (let i = 0; i < 5; i++) K.box(0.04, 3.0, 0.08, 0xb9a06a, [mx - 0.06, 2.6, -(d - 3.3) / 2 + i * (d - 3.3) / 4]);
  K.cyl(0.03, 0.03, d - 3, 0xc9a24a, [mx - 0.3, 1.05, 0], 6, [90, 0, 0]); for (const zz of [-6.5, 0, 6.5]) K.box(0.25, 0.05, 0.05, 0xc9a24a, [mx - 0.17, 1.05, zz]);
  for (const zc of [-5, 5]) for (const xc of [cx - 6, cx + 3]) chandelier(K, KG, xc, h - 0.1, zc);
  K.box(4.2, 0.45, 6, 0x5a2e1c, [x0 + 3.2, 0.22, z0 + 4.8]); K.box(1.2, 1.0, 0.6, 0x2a2a2e, [x0 + 3.2, 0.95, z0 + 4.2]);   // band stage + music desk (NW corner)
  for (let i = 0; i < 6; i++) K.box(1.6, 0.45, 0.5, 0x7a1f2b, [x0 + 9 + i * 2.2, 0.23, z1 - 1.0]);   // gallery benches (south wall)
  R.push([x0 + 1.1, z0 + 2.0, x0 + 5.3, z0 + 7.8]);
  // sprung hardwood floor (maple planks, inset border)
  const fl = canvasTex(T, 512, 512, (x, W, H) => { for (let r = 0; r < 16; r++) { for (let k = 0; k < 4; k++) { const off = (r * 37) % 128, l = Math.round((k * 128 + off) % W), s = 200 + ((r * 13 + k * 29) % 30);
      x.fillStyle = 'rgb(' + s + ',' + (s - 58) + ',' + (s - 120) + ')'; x.fillRect(l, r * 32, 128, 32); x.fillRect(l - W, r * 32, 128, 32); }
    x.fillStyle = 'rgba(70,40,15,0.55)'; x.fillRect(0, r * 32, W, 1.5); } }, [6, 4]);
  texPlane(T, g, fl, w - 1.3, d - 1.3, [cx, 0.035, 0], -Math.PI / 2, 0);
  K.box(w - 0.9, 0.025, d - 0.9, 0x5b3417, [cx, 0.0125, 0]);
}
function chandelier(K, KG, x, y, z) {
  K.cyl(0.02, 0.02, 1.1, 0xc9a24a, [x, y - 0.55, z], 4); K.cyl(0.9, 0.9, 0.06, 0xc9a24a, [x, y - 1.3, z], 14); K.cyl(0.55, 0.55, 0.06, 0xc9a24a, [x, y - 1.75, z], 12);
  K.sph(0.22, 0xd9b65a, [x, y - 1.95, z], [1, 1.3, 1], 8);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; KG.sph(0.07, 0xfff4d6, [x + Math.cos(a) * 0.9, y - 1.2, z + Math.sin(a) * 0.9], [1, 1.6, 1], 5); KG.cone(0.05, 0.18, 0xfff8e8, [x + Math.cos(a) * 0.9, y - 1.48, z + Math.sin(a) * 0.9], 5, [180, 0, 0]); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; KG.sph(0.06, 0xfff4d6, [x + Math.cos(a) * 0.55, y - 1.65, z + Math.sin(a) * 0.55], [1, 1.6, 1], 5); KG.cone(0.045, 0.16, 0xfff8e8, [x + Math.cos(a) * 0.55, y - 1.9, z + Math.sin(a) * 0.55], 5, [180, 0, 0]); }
}
function banner(T, g, c, p, ry, w, h) {   // school-coloured banner with the hall name
  const tex = canvasTex(T, 512, 1024, (x, W, H) => { x.fillStyle = c.col[0]; x.fillRect(0, 0, W, H); x.fillStyle = c.col[1]; x.fillRect(0, 0, W, 40); x.fillRect(0, H - 120, W, 40);
    x.beginPath(); x.moveTo(0, H - 80); x.lineTo(W / 2, H); x.lineTo(W, H - 80); x.lineTo(W, H - 81); x.fill();
    x.fillStyle = c.col[1]; x.textAlign = 'center'; x.font = 'bold 120px Georgia, serif'; x.fillText(c.short.length > 6 ? c.short.split(' ')[0].toUpperCase() : c.short.toUpperCase(), W / 2, 230);
    if (c.short.length > 6 && c.short.split(' ')[1]) { x.font = 'bold 80px Georgia, serif'; x.fillText(c.short.split(' ')[1].toUpperCase(), W / 2, 330); }
    x.font = 'bold 66px Georgia, serif'; x.fillText('BALLROOM', W / 2, 520); x.font = 'italic 46px Georgia, serif'; x.fillText('DANCE', W / 2, 590);
    x.strokeStyle = c.col[1]; x.lineWidth = 6; x.beginPath(); x.arc(W / 2, 760, 90, 0, Math.PI * 2); x.stroke(); x.font = 'bold 54px Georgia, serif'; x.fillText(c.est, W / 2, 780); });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({map: tex, side: T.DoubleSide})); m.position.set(...p); m.rotation.y = ry * D2R; g.add(m); return m;
}

// ---------- tennis (BU Tennis Complex) ----------
const CW = 10.97, CL = 23.77, PADW = 16.97, PADL = 36.57;   // doubles court, pad with run-off
function courtTex(T, surf, run) {
  return canvasTex(T, 512, 1104, (x, W, H) => { const s = W / PADW; x.fillStyle = run; x.fillRect(0, 0, W, H); const ox = (PADW - CW) / 2 * s, oy = (PADL - CL) / 2 * s;
    x.fillStyle = surf; x.fillRect(ox, oy, CW * s, CL * s); x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(2.5, 0.05 * s);
    const L = (a, b, c, d) => { x.beginPath(); x.moveTo(ox + a * s, oy + b * s); x.lineTo(ox + c * s, oy + d * s); x.stroke(); };
    const si = 1.37, sv = 6.40, mid = CL / 2;
    L(0, 0, CW, 0); L(0, CL, CW, CL); L(0, 0, 0, CL); L(CW, 0, CW, CL); L(si, 0, si, CL); L(CW - si, 0, CW - si, CL);
    L(si, mid - sv, CW - si, mid - sv); L(si, mid + sv, CW - si, mid + sv); L(CW / 2, mid - sv, CW / 2, mid + sv); L(CW / 2, 0, CW / 2, 0.15); L(CW / 2, CL - 0.15, CW / 2, CL); });
}
function netTex(T) { return canvasTex(T, 256, 32, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#141414'; x.lineWidth = 1.2; for (let i = 0; i <= W; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 0; j <= H; j += 4) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); } }); }
function court(K, T, g, mats, cx, cz, y) {   // pad + lines (texture), 3D net with posts and white band; long axis along z
  const m = new T.Mesh(mats.geo, mats.court); m.position.set(cx, y, cz); m.rotation.x = -Math.PI / 2; g.add(m);
  const px = CW / 2 + 0.914; K.cyl(0.04, 0.04, 1.07, 0x2b3a2b, [cx - px, 0.535 + y, cz], 6); K.cyl(0.04, 0.04, 1.07, 0x2b3a2b, [cx + px, 0.535 + y, cz], 6);
  const n = new T.Mesh(mats.netGeo, mats.net); n.position.set(cx, y + 0.47, cz); g.add(n);
  K.box(2 * px, 0.06, 0.03, 0xffffff, [cx, y + 0.96, cz]); K.box(0.05, 0.92, 0.04, 0xffffff, [cx, y + 0.46, cz]);   // band + centre strap
}
function tennis(K, KG, T, g, R) {
  const mats = {geo: new T.PlaneGeometry(PADW, PADL), court: new T.MeshLambertMaterial({map: courtTex(T, '#2f5f9e', '#3d7a52')}),
    netGeo: new T.PlaneGeometry(CW + 1.6, 0.92), net: new T.MeshLambertMaterial({map: netTex(T), alphaTest: 0.35, transparent: false, depthWrite: true, side: T.DoubleSide})};
  mats.court.map.repeat.set(1, 1);
  // outdoor: 4 lighted hardcourts side by side (x -46 .. -113.9), fence + windscreens, gate on the east side
  const X1 = -46, X0 = X1 - 4 * PADW, Z0 = -PADL / 2, Z1 = PADL / 2;
  K.box(X1 - X0 + 2, 0.06, Z1 - Z0 + 2, 0x30553d, [(X0 + X1) / 2, 0.03, 0]);
  for (let i = 0; i < 4; i++) court(K, T, g, mats, X0 + PADW * (i + 0.5), 0, 0.09);
  const fence = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3)), alongX = Math.abs(bz - az) < 0.01;
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; K.cyl(0.04, 0.04, 3.7, 0x1f2a22, [x, 1.85, z], 6); }
    const cx = (ax + bx) / 2, cz = (az + bz) / 2;
    if (alongX) { K.box(len, 2.0, 0.05, 0x1e3b2a, [cx, 1.05, cz]); K.box(len, 0.05, 0.05, 0x1f2a22, [cx, 3.7, cz]); K.box(len, 1.6, 0.012, 0x5e6a62, [cx, 2.85, cz]); R.push([Math.min(ax, bx), cz - 0.15, Math.max(ax, bx), cz + 0.15]); }
    else { K.box(0.05, 2.0, len, 0x1e3b2a, [cx, 1.05, cz]); K.box(0.05, 0.05, len, 0x1f2a22, [cx, 3.7, cz]); K.box(0.012, 1.6, len, 0x5e6a62, [cx, 2.85, cz]); R.push([cx - 0.15, Math.min(az, bz), cx + 0.15, Math.max(az, bz)]); } };
  const F0 = X0 - 0.6, F1 = X1 + 0.6, G0 = Z0 - 0.6, G1 = Z1 + 0.6;
  fence(F0, G0, F1, G0); fence(F0, G1, F1, G1); fence(F0, G0, F0, G1); fence(F1, G0, F1, -1.6); fence(F1, 1.6, F1, G1);
  for (let i = 1; i < 4; i++) { const x = X0 + PADW * i; K.box(0.04, 0.9, PADL - 4, 0x1e3b2a, [x, 0.5, 0]); }   // low divider screens between courts
  for (const x of [F0, X0 + PADW, X0 + 2 * PADW, X0 + 3 * PADW, F1]) for (const z of [G0 - 0.4, G1 + 0.4]) { K.cyl(0.12, 0.16, 11, 0x9aa0a6, [x, 5.5, z], 8); K.box(1.4, 0.25, 0.6, 0x3a3f45, [x, 11, z + (z < 0 ? 0.3 : -0.3)]); KG.box(1.2, 0.04, 0.45, 0xffffff, [x, 10.86, z + (z < 0 ? 0.3 : -0.3)]); }
  for (let i = 0; i < 3; i++) { K.box(6, 0.45 * (i + 1), 0.6, 0xd8d2c4, [X1 + 10, 0.225 * (i + 1), -8 - i * 0.6]); }   // spectator steps by the gate
  // indoor tennis hall: 2 courts, steel + glass, door on the east wall
  const I1 = -46, I0 = I1 - 2 * PADW - 1, J1 = -26, J0 = J1 - PADL - 1, h = 11, t = 0.4, cx = (I0 + I1) / 2, cz = (J0 + J1) / 2, w = I1 - I0, d = J1 - J0, dz = cz;
  K.box(w, h, t, 0xd9d4ca, [cx, h / 2, J0]); K.box(w, h, t, 0xd9d4ca, [cx, h / 2, J1]); K.box(t, h, d, 0xd9d4ca, [I0, h / 2, cz]);
  const sl = (d - 4) / 2; K.box(t, h, sl, 0xd9d4ca, [I1, h / 2, J0 + sl / 2]); K.box(t, h, sl, 0xd9d4ca, [I1, h / 2, J1 - sl / 2]); K.box(t, h - 3.5, 4, 0xd9d4ca, [I1, 3.5 + (h - 3.5) / 2, dz]);
  winsX(K, cx, w - 2, J1 + t / 2, 1, 1, 8, 7.5, 0, 2.6, 4.2, 0x2c4a66); winsX(K, cx, w - 2, J0 - t / 2, -1, 1, 8, 7.5, 0, 2.6, 4.2, 0x2c4a66);
  K.box(w + 0.8, 0.5, d + 0.8, 0xc8102e, [cx, h + 0.25, cz]); K.box(w - 0.6, 0.06, d - 0.6, 0xe9edf0, [cx, h - 0.03, cz]);
  const vault = new T.CylinderGeometry(d / 2 + 0.4, d / 2 + 0.4, w + 0.6, 24, 1, false, 0, Math.PI); vault.rotateZ(Math.PI / 2); K.add(vault, 0xb7bec6, [cx, h + 0.5, cz], [0, 0, 0], [1, 0.22, 1]);
  K.box(w - 1.4, 0.03, d - 1.4, 0x3d7a52, [cx, 0.015, cz]);
  for (let i = 0; i < 2; i++) court(K, T, g, mats, I0 + 0.5 + PADW * (i + 0.5), cz, 0.06);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) KG.box(1.2, 0.05, 4.0, 0xffffff, [I0 + 0.5 + PADW * (i + 0.5) + (k % 2 ? 4 : -4), h - 0.1, cz + (k < 2 ? -8 : 8)]);
  K.box(w - 1, 2.6, 0.06, 0x1e3b2a, [cx, 1.3, J0 + t / 2 + 0.1]); K.box(w - 1, 2.6, 0.06, 0x1e3b2a, [cx, 1.3, J1 - t / 2 - 0.1]);   // back curtains
  K.box(0.06, 2.6, d - 1, 0x1e3b2a, [I0 + t / 2 + 0.1, 1.3, cz]);
  R.push([I0 - 0.3, J0 - 0.3, I1 + 0.3, J0 + 0.3], [I0 - 0.3, J1 - 0.3, I1 + 0.3, J1 + 0.3], [I0 - 0.3, J0, I0 + 0.3, J1], [I1 - 0.3, J0, I1 + 0.3, dz - 2], [I1 - 0.3, dz + 2, I1 + 0.3, J1]);
  // path from the campus walk to the complex
  K.box(37.2, 0.08, 4, 0xc9c2b4, [-26.6, 0.04, 0]); K.box(4, 0.1, 45, 0xc9c2b4, [-42, 0.05, -23.5]);
  return {I0, I1, J0, J1, X0, X1, cz};
}

// ---------- campus landmarks (simple massing in each school's real style) ----------
const BRICK = 0x80402f, BRICK2 = 0x733628, LIME = 0xd9d2bf, LIME2 = 0xcfc6ae, SLATE = 0x4a4f57, WHITE = 0xf3f1ea, COPPER = 0x6fa58f, GOLD = 0xc9a24a;
const L = {
  harvard(K, KG, T, g, R) {   // Harvard Yard: Memorial Church (brick, white portico + steeple), Widener-style library steps, Georgian brick halls
    K.box(70, 0.04, 56, 0x5f8f45, [0, 0.02, -24]);
    K.box(4, 0.06, 56, 0xb7a58a, [0, 0.04, -24]); K.box(70, 0.1, 3, 0xb7a58a, [0, 0.05, -8]);
    block(K, T, R, {x: 0, z: -62, w: 15, d: 28, h: 11, c: BRICK, roof: 'gable', rh: 6, trim: WHITE, floors: 1, bay: 4});
    K.box(15.2, 0.4, 2, WHITE, [0, 11, -48]); cols(K, -5.4, 5.4, -46.6, 6, 8.5, 0.42, WHITE, 0.5); K.box(14, 0.5, 4, 0xe2ddd2, [0, 0.25, -46.6]);
    gable(K, T, 0, 10.0, -46.8, 3.6, 3, 13, WHITE, 90); R.push([-7, -48, 7, -44.6]); K.box(13, 1.0, 3.6, WHITE, [0, 9.5, -46.8]);
    K.box(5, 9, 5, BRICK, [0, 15.5, -50]); K.box(5.4, 0.5, 5.4, WHITE, [0, 20.2, -50]); K.box(4, 4.5, 4, WHITE, [0, 22.7, -50]); cols(K, -1.7, 1.7, -48, 2, 4, 0.18, WHITE, 20.5);
    K.cyl(1.6, 1.8, 4, WHITE, [0, 27, -50], 8); K.cyl(1.1, 1.3, 3, WHITE, [0, 30.5, -50], 8); K.cone(1.1, 16, WHITE, [0, 40, -50], 8); K.sph(0.25, GOLD, [0, 48.3, -50]);
    block(K, T, R, {x: -36, z: -30, w: 26, d: 44, h: 16, c: LIME, roof: 'flat', floors: 4, trim: LIME2});
    colsZ(K, -44, -16, -21.6, 12, 12, 0.55, LIME, 3.0); K.box(2, 2.0, 30, LIME2, [-21.6, 16.0, -30]);
    K.box(3, 3, 30, 0xd0c8b4, [-21.1, 1.5, -30]); for (let i = 0; i < 6; i++) K.box(0.5, 3 - i * 0.5, 30, 0xd0c8b4, [-19.35 + i * 0.5, (3 - i * 0.5) / 2, -30]); R.push([-23, -45, -16.6, -15]);
    block(K, T, R, {x: 26, z: -32, w: 12, d: 30, h: 11, c: BRICK2, roof: 'hip', rh: 4, trim: WHITE});
    block(K, T, R, {x: -36, z: 12, w: 30, d: 11, h: 11, c: BRICK, roof: 'hip', rh: 4, trim: WHITE});
    K.cyl(0.5, 0.6, 2.4, 0x2b2b2b, [-2, 1.2, -24], 8); K.box(0.6, 0.6, 1.2, 0x2b2b2b, [-2, 2.5, -24]);   // simple bronze seated-statue form on a plinth (not a likeness)
    K.box(1.6, 1.4, 2.0, 0xcfc8b8, [-2, 0.7, -24]);
    R.push([-3, -25.2, -1, -22.8]);
    return {trees: [[-10, -14], [10, -14], [-12, -34], [12, -36], [-20, 0], [18, 6], [-8, -40], [10, -42], [-30, -6], [30, -8]]};
  },
  mit(K, KG, T, g, R) {   // Killian Court + Building 10 with the Great Dome (limestone, ten Ionic columns)
    K.box(46, 0.04, 56, 0x5f8f45, [0, 0.02, -22]); K.box(60, 0.06, 3, 0xc2b9a6, [0, 0.045, 7]);
    block(K, T, R, {x: 0, z: -60, w: 96, d: 18, h: 22, c: LIME, roof: 'flat', floors: 5, trim: LIME2, base: 0xc8bfa8});
    K.box(28, 4.5, 3, LIME, [0, 19.75, -49.6]); cols(K, -12, 12, -49.2, 10, 15, 0.7, LIME, 2.64);
    K.box(30, 2.64, 3, LIME2, [0, 1.32, -49]); for (let i = 0; i < 6; i++) K.box(30, (i + 1) * 0.44, 0.4, 0xd0c8b4, [0, (i + 1) * 0.22, -45.2 - i * 0.4]); R.push([-15, -51, 15, -44.8]);
    K.cyl(11, 11, 6, LIME, [0, 25, -61], 28); K.cyl(11.6, 11.6, 0.6, LIME2, [0, 28.2, -61], 28);
    K.add(new T.SphereGeometry(11, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xbdb6a4, [0, 28.4, -61], null, [1, 0.62, 1]);
    K.cyl(2.2, 2.2, 1.8, LIME, [0, 35.9, -61], 12); K.cone(2.3, 1.0, 0xbdb6a4, [0, 37.3, -61], 12);
    block(K, T, R, {x: -30, z: -29, w: 14, d: 44, h: 22, c: LIME, roof: 'flat', floors: 5, trim: LIME2});
    block(K, T, R, {x: 30, z: -29, w: 14, d: 44, h: 22, c: LIME, roof: 'flat', floors: 5, trim: LIME2});
    colsZ(K, -48, -10, -22.0, 10, 16, 0.55, LIME, 0); colsZ(K, -48, -10, 22.0, 10, 16, 0.55, LIME, 0);
    return {trees: [[-18, -10], [18, -10], [-18, -30], [18, -30], [-16, -4], [16, -4], [-14, 12], [14, 12]]};
  },
  northeastern(K, KG, T, g, R) {   // Centennial Common: red brick + limestone bands, glass entrances, modern glass science tower
    K.box(60, 0.04, 44, 0x5f8f45, [0, 0.02, -22]); K.box(3, 0.06, 44, 0xb9a48a, [0, 0.04, -22]); K.box(60, 0.1, 3, 0xb9a48a, [0, 0.05, -22]);
    block(K, T, R, {x: 0, z: -56, w: 70, d: 16, h: 18, c: 0xa0452f, roof: 'flat', trim: LIME, floors: 4});
    for (const y of [5, 9, 13]) K.box(70.3, 0.4, 16.3, LIME, [0, y, -56]);
    K.box(14, 16, 2, 0x5a7d99, [0, 8, -47.6]); K.box(14.4, 0.6, 2.4, LIME, [0, 16.2, -47.6]);
    block(K, T, R, {x: -40, z: -22, w: 16, d: 46, h: 22, c: 0x9b3f2c, roof: 'flat', trim: LIME, floors: 5});
    K.box(2, 20, 20, 0x6d8ea8, [-31.4, 10, -22]);
    block(K, T, R, {x: 30, z: -38, w: 16, d: 18, h: 44, c: 0x7f9fb8, roof: 'flat', win: false, band: false});
    for (let y = 4; y < 44; y += 4) K.box(16.3, 0.35, 18.3, 0xe9edf0, [30, y, -38]); for (let x = -6; x <= 6; x += 3) K.box(0.25, 44, 18.4, 0xe9edf0, [30 + x, 22, -38]);
    K.box(10, 0.8, 10, 0x9b3f2c, [0, 0.4, -22]); K.box(9, 0.05, 9, 0xc8102e, [0, 0.83, -22]); R.push([-5, -27, 5, -17]);
    return {trees: [[-14, -10], [14, -10], [-14, -34], [14, -34], [-24, -5], [24, -5], [-8, 10], [10, 12]]};
  },
  bu(K, KG, T, g, R) {   // Marsh Plaza: Marsh Chapel (Collegiate Gothic limestone) between twin Gothic towers; the Charles River behind
    K.box(44, 0.06, 30, 0xb5ab98, [0, 0.03, -18]); K.cyl(6, 6, 0.1, 0x8a7f70, [0, 0.07, -18], 28); K.cyl(4.5, 4.5, 0.12, 0xcc0000, [0, 0.08, -18], 28);
    block(K, T, R, {x: 0, z: -48, w: 16, d: 30, h: 15, c: LIME, roof: 'gable', rh: 8, trim: LIME2, floors: 1, bay: 4});
    K.box(16.6, 22, 3, LIME, [0, 11, -34]); K.box(6, 9, 0.3, 0x2a3a52, [0, 9, -32.4]); K.cone(1.2, 6, LIME, [-7.4, 25, -34], 4, [0, 45, 0]); K.cone(1.2, 6, LIME, [7.4, 25, -34], 4, [0, 45, 0]);
    gable(K, T, 0, 22, -34, 3, 4, 16.6, LIME, 90);
    for (const sx of [-1, 1]) { const x = sx * 30; block(K, T, R, {x, z: -46, w: 26, d: 22, h: 20, c: LIME, roof: 'flat', trim: LIME2});
      K.box(10, 46, 10, LIME, [x, 23, -39.5]); K.box(10.6, 0.6, 10.6, LIME2, [x, 46.3, -39.5]); for (const dx of [-4.6, 4.6]) for (const dz of [-4.6, 4.6]) K.cone(0.7, 4.5, LIME, [x + dx, 48.8, -39.5 + dz], 4, [0, 45, 0]);
      winsX(K, x, 6, -34.5, 1, 9, 2, 6, 4.6, 0.9, 3.0, 0x2a3442); R.push([x - 5, -44.5, x + 5, -34.5]); }
    K.box(160, 0.06, 6, 0x3b3f44, [0, 0.03, 46]); for (let x = -76; x <= 76; x += 8) K.box(3, 0.1, 0.25, 0xffffff, [x, 0.05, 46]);
    return {trees: [[-14, -6], [14, -6], [-20, 6], [20, 6], [-24, -26], [24, -26], [-8, 14], [10, 14]], river: true};
  },
  tufts(K, KG, T, g, R) {   // Ballou Hall atop Walnut Hill (Italianate, cupola), Goddard Chapel-style stone tower
    return {trees: [[-14, -16], [14, -16], [-22, -28], [22, -30], [-28, -48], [26, -52], [-8, 10], [10, 12]], hill: true};
  },
  'umass-boston'(K, KG, T, g, R) {   // Columbia Point on the harbor: brick + glass University Hall, glass Campus Center, Healey-style library tower, HarborWalk
    K.box(70, 0.06, 4, 0xc9c2b4, [0, 0.03, -62]); for (let x = -34; x <= 34; x += 2.5) K.cyl(0.04, 0.04, 1.1, 0x7d868f, [x, 0.55, -64.2], 5); K.box(70, 0.05, 0.05, 0x7d868f, [0, 1.1, -64.2]);
    block(K, T, R, {x: -24, z: -40, w: 34, d: 18, h: 20, c: 0x9c5a44, roof: 'flat', trim: 0xe6e6e6, floors: 5});
    block(K, T, R, {x: 22, z: -40, w: 38, d: 16, h: 14, c: 0x6f93ad, roof: 'flat', win: false, band: false});
    for (let x = -18; x <= 18; x += 3) K.box(0.3, 14, 16.4, 0xffffff, [22 + x, 7, -40]); K.box(38.4, 0.4, 16.4, 0xffffff, [22, 7, -40]);
    block(K, T, R, {x: -48, z: -12, w: 18, d: 18, h: 40, c: 0xc9c4b8, roof: 'flat', trim: 0xb8b2a6, floors: 10});
    K.box(44, 0.06, 30, 0xb7b2a6, [0, 0.03, -16]);
    return {trees: [[-10, -8], [10, -8], [-14, -22], [14, -24], [-6, 12], [8, 12], [26, -20], [-28, -22]], harbor: true};
  },
  brown(K, KG, T, g, R) {   // Van Wickle Gates (brick piers, limestone caps, wrought iron) onto the Main Green and University Hall
    K.box(16, 0.04, 2, 0x8b8070, [0, 0.03, 4]);
    for (const x of [-7.5, -2.6, 2.6, 7.5]) { K.box(1.8, 6.5, 1.8, BRICK, [x, 3.25, -10]); K.box(2.2, 0.5, 2.2, LIME, [x, 6.75, -10]); K.sph(0.6, LIME, [x, 7.5, -10], [1, 0.8, 1]); }
    K.box(3.2, 0.6, 0.6, 0x1b1b1b, [-5.05, 6.8, -10]); K.box(3.2, 0.6, 0.6, 0x1b1b1b, [5.05, 6.8, -10]); K.box(4.4, 0.8, 0.5, 0x1b1b1b, [0, 7.6, -10]);
    for (let i = 0; i < 12; i++) { K.box(0.06, 5.8, 0.06, 0x1b1b1b, [-6.45 + i * 0.25, 2.9, -10]); K.box(0.06, 5.8, 0.06, 0x1b1b1b, [3.7 + i * 0.25, 2.9, -10]); }
    R.push([-6.6, -10.5, -3.5, -9.5], [3.5, -10.5, 6.6, -9.5]);
    K.add(new T.TorusGeometry(2.2, 0.08, 6, 20, Math.PI), 0x1b1b1b, [0, 6.4, -10]); K.box(4.4, 0.08, 0.08, 0x1b1b1b, [0, 6.4, -10]);
    for (const sx of [-1, 1]) { K.box(26, 2.2, 0.6, BRICK, [sx * 21.5, 1.1, -10]); K.box(26, 0.2, 0.8, LIME, [sx * 21.5, 2.3, -10]); R.push([sx > 0 ? 8.4 : -34.5, -10.5, sx > 0 ? 34.5 : -8.4, -9.5]); }
    R.push([-8.5, -11, -6.5, -9], [6.5, -11, 8.5, -9], [-3.5, -11, -1.7, -9], [1.7, -11, 3.5, -9]);
    K.box(60, 0.04, 44, 0x5f8f45, [0, 0.02, -36]); K.box(3, 0.06, 44, 0xb7a58a, [0, 0.04, -36]);
    block(K, T, R, {x: 0, z: -66, w: 34, d: 14, h: 15, c: BRICK, roof: 'hip', rh: 5, trim: WHITE, floors: 4});
    K.box(8, 15, 1, BRICK2, [0, 7.5, -58.6]); gable(K, T, 0, 15, -58.6, 1.2, 2.4, 8.4, WHITE, 90);
    K.box(3.6, 3, 3.6, WHITE, [0, 21.3, -66]); K.cyl(1.4, 1.4, 2.6, WHITE, [0, 24.1, -66], 8); K.add(new T.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), COPPER, [0, 25.4, -66]);
    block(K, T, R, {x: -32, z: -38, w: 12, d: 34, h: 13, c: BRICK2, roof: 'hip', rh: 4, trim: WHITE}); block(K, T, R, {x: 32, z: -38, w: 12, d: 34, h: 13, c: BRICK2, roof: 'hip', rh: 4, trim: WHITE});
    return {trees: [[-14, -24], [14, -24], [-14, -44], [14, -44], [-20, 4], [20, 6], [-6, -52], [8, -52]]};
  },
  yale(K, KG, T, g, R) {   // Old Campus: Harkness Tower (Collegiate Gothic, ~66 m), Connecticut Hall (Georgian brick), Gothic ranges
    K.box(64, 0.04, 50, 0x5f8f45, [0, 0.02, -24]); K.box(3, 0.06, 50, 0xb7a58a, [0, 0.04, -24]); K.box(64, 0.1, 3, 0xb7a58a, [0, 0.05, -24]);
    const S = 0xcdbf9f, S2 = 0xb9ab8b;
    block(K, T, R, {x: -36, z: -24, w: 12, d: 52, h: 16, c: S, roof: 'gable', rh: 6, rc: SLATE, trim: S2, floors: 3}); block(K, T, R, {x: 34, z: -33, w: 10, d: 38, h: 16, c: S, roof: 'gable', rh: 6, rc: SLATE, trim: S2, floors: 3});
    block(K, T, R, {x: -8, z: -62, w: 44, d: 12, h: 16, c: S, roof: 'gable', rh: 6, trim: S2, floors: 3});
    const hx = 22, hz = -64; K.box(11, 30, 11, S, [hx, 15, hz]); K.box(11.6, 0.6, 11.6, S2, [hx, 30.3, hz]); K.box(8.6, 12, 8.6, S, [hx, 36.6, hz]); K.box(9.2, 0.6, 9.2, S2, [hx, 42.9, hz]);
    K.cyl(3.6, 4.2, 10, S, [hx, 48.2, hz], 8); K.cyl(2.6, 3.0, 6, S, [hx, 56, hz], 8); K.cone(2.6, 8, S2, [hx, 63, hz], 8);
    for (const [dx, dz] of [[-5.3, -5.3], [5.3, -5.3], [-5.3, 5.3], [5.3, 5.3]]) K.cone(0.8, 7, S, [hx + dx, 33.5, hz + dz], 4, [0, 45, 0]);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) K.cone(0.6, 5, S, [hx + dx, 45.5, hz + dz], 4, [0, 45, 0]);
    winsX(K, hx, 5, hz + 5.52, 1, 1, 2, 22, 0, 1.4, 6, 0x24303c); winsX(K, hx, 5, hz + 4.32, 1, 1, 2, 36.6, 0, 1.2, 5, 0x24303c); R.push([hx - 5.5, hz - 5.5, hx + 5.5, hz + 5.5]);
    block(K, T, R, {x: 14, z: -32, w: 26, d: 12, h: 12, c: BRICK, roof: 'gable', rh: 5, trim: WHITE, floors: 3});
    return {trees: [[-14, -10], [14, -14], [-16, -36], [-22, -2], [22, 6], [-6, 10], [8, 10], [0, -44]]};
  },
  columbia(K, KG, T, g, R) {   // Low Library: domed neoclassical, ten Ionic columns, the wide steps (walkable), Butler-style library across the lawn
    K.box(30, 0.04, 30, 0x5f8f45, [-19, 0.02, -6]); K.box(30, 0.04, 30, 0x5f8f45, [19, 0.02, -6]); K.box(8, 0.06, 30, 0xb9a48a, [0, 0.04, -6]);
    for (let i = 0; i < 16; i++) K.box(56, 0.25 * (i + 1), 1.0, 0xd6cfbd, [0, 0.125 * (i + 1), -21.5 - i]);
    K.box(56, 4, 30, 0xd6cfbd, [0, 2, -52]);
    block(K, T, R, {x: 0, z: -58, w: 40, d: 30, h: 17, c: LIME, roof: 'flat', trim: LIME2, floors: 3});
    K.box(26, 3.5, 4, LIME, [0, 19.25, -41.4]); cols(K, -11, 11, -41, 10, 13, 0.62, LIME, 4); R.push([-12, -42, 12, -40]);
    K.cyl(11, 11, 6, LIME, [0, 20, -58], 24); K.add(new T.SphereGeometry(11, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8c2b2, [0, 23, -58], null, [1, 0.45, 1]);
    K.cyl(1.6, 1.6, 1.4, LIME, [0, 28.6, -58], 10);
    K.box(2.4, 3.0, 2.4, 0xd6cfbd, [0, 2.9, -27]); K.cyl(0.7, 0.9, 1.8, 0x3f4a3a, [0, 5.3, -27], 8); K.sph(0.38, 0x3f4a3a, [0, 6.5, -27], null, 8); K.box(2.2, 0.5, 1.6, 0x3f4a3a, [0, 4.65, -27]);   // seated bronze form on a plinth (not a likeness)
    R.push([-1.4, -28.3, 1.4, -25.7]);
    return {trees: [[-30, -2], [30, -2], [-30, -16], [30, -16], [-14, 8], [14, 8], [-24, 10], [24, 10]], steps: true};
  }
};
// Columbia: walkable steps up to the Low Library terrace (|x| < 28, z -21 .. -37, top 4 m)
const colGround = (x, z) => (Math.abs(x) < 28 && z < -21 && z > -67) ? Math.min(4, Math.max(0, Math.floor(-21 - z + 1) * 0.25)) : 0;
// Tufts: Walnut Hill, flat top (r < 18) at 6 m around (0, -40)
const hillH = (x, z) => { const r = Math.hypot(x, z + 40); if (r < 18) return 6; if (r > 46) return 0; const u = (46 - r) / 28; return 6 * u * u * (3 - 2 * u); };

// facts (true, public; no people)
const FACTS = {
  harvard: ['Harvard University', 'Cambridge, Massachusetts. Founded 1636: the oldest institution of higher learning in the United States.',
    'Harvard Yard is the old heart of the campus, with red brick halls from the 1700s.', 'Memorial Church (1932) with its white steeple faces the library steps across Tercentenary Theatre.',
    'Colours: crimson. Teams: the Crimson (Ivy League).'],
  mit: ['Massachusetts Institute of Technology', 'Cambridge, Massachusetts. Chartered 1861, moved across the Charles River to Cambridge in 1916.',
    'The Great Dome tops Building 10, above a library reading room, and looks south over Killian Court to the river.', 'Buildings go by numbers: the long Infinite Corridor runs through the main group.',
    'Colours: cardinal red and steel grey. Mascot: the beaver.'],
  northeastern: ['Northeastern University', 'Boston, Massachusetts, on Huntington Avenue. Founded 1898.',
    'Known for its co-op programme: students alternate classes with full-time jobs.', 'Centennial Common is the big lawn at the centre of campus, ringed by red brick and limestone.',
    'Colours: red and black. Teams: the Huskies.'],
  bu: ['Boston University', 'Boston, Massachusetts. Roots in 1839; chartered as Boston University in 1869.',
    'The Charles River Campus runs along Commonwealth Avenue beside the river.', 'Marsh Plaza and Marsh Chapel (Collegiate Gothic, 1950) sit at the centre, between two tall stone towers.',
    'Colours: scarlet and white. Teams: the Terriers. Here: the BU Tennis Complex (a Raynham concept build).'],
  tufts: ['Tufts University', 'Medford and Somerville, Massachusetts. Founded 1852 on Walnut Hill.',
    'Ballou Hall (1854), the first building, stands at the top of the hill.', 'Jumbo the elephant has been the mascot since the 1880s.',
    'Colours: brown and blue. Teams: the Jumbos.'],
  'umass-boston': ['University of Massachusetts Boston', 'Boston, Massachusetts. Founded 1964; on Columbia Point since 1974.',
    'Boston\'s only public research university, right on Dorchester Bay and Boston Harbor.', 'The HarborWalk runs along the water past the campus.',
    'Colours: blue and white. Teams: the Beacons.'],
  brown: ['Brown University', 'Providence, Rhode Island. Founded 1764, the seventh-oldest college in the United States.',
    'The Van Wickle Gates (1901) open twice a year: inward for new students at Convocation, outward for graduates at Commencement.', 'University Hall (1770) stands on the Main Green.',
    'Colours: brown, cardinal red and white. Teams: the Bears.'],
  yale: ['Yale University', 'New Haven, Connecticut. Founded 1701.',
    'Harkness Tower (1921) rises about 66 m (216 ft) over the Collegiate Gothic courtyards and holds a carillon.', 'Connecticut Hall on the Old Campus (1750s) is the oldest building.',
    'Colour: Yale blue. Teams: the Bulldogs.'],
  columbia: ['Columbia University', 'New York City. Founded 1754 as King\'s College; on Morningside Heights since 1897.',
    'Low Memorial Library (1895-97), domed and columned, sits at the top of the wide steps.', 'The steps are a favourite meeting place; the bronze Alma Mater statue sits on them.',
    'Colours: Columbia blue and white. Teams: the Lions.']
};
const EST = {harvard: '1636', mit: '1861', northeastern: '1898', bu: '1839', tufts: '1852', 'umass-boston': '1964', brown: '1764', yale: '1701', columbia: '1754'};
const HALLC = {harvard: BRICK, mit: LIME, northeastern: 0xa0452f, bu: LIME, tufts: BRICK2, 'umass-boston': 0xc9c4b8, brown: BRICK, yale: 0xcdbf9f, columbia: LIME};

let S = null;
function makeRoom(key) {
  const R = [];   // blocked rects (room-local), filled at mount
  const special = key === 'tufts' ? hillH : key === 'columbia' ? colGround : null;
  return {
    env: {background: 0xbfd8ea, fog: [0xcfe0ea, 240, 1300], far: 3000},
    spawn: CAMPUS_SPAWN,
    ground(x, z) { return special ? special(x, z) : 0; },
    blocked(x, z) { if (Math.abs(x) > 140 || z > 70 || z < -100) return true; for (const r of R) if (x > r[0] - 0.3 && x < r[2] + 0.3 && z > r[1] - 0.3 && z < r[3] + 0.3) return true; return false; },
    async mount(sceneEl, rootEl, ctx) {
      const T = ctx.THREE, U = window.FP_UNI, g = new T.Group(); g.name = 'uni-' + key; rootEl.object3D.add(g); R.length = 0;
      const c = U.CAMPUSES.find(x => x[0] === key), cfg = {key, name: c[1], short: c[2], hall: c[3], col: c[4], est: EST[key]};
      skyAndLight(T, g, 0x5d9bd6, 0xe3eef4, 0x5d6b4a, [60, 90, 40], 1.25); g.add(new T.AmbientLight(0xffffff, 0.25));
      flat(T, g, 1400, 0x6a9a4e, 0, 48);
      const K = kit(T), KG = kit(T);
      // campus walk: plaza at the spawn, path east to the ballroom hall
      K.box(24, 0.05, 14, 0xc9c2b4, [0, 0.025, 26]); K.box(30, 0.08, 4.4, 0xc9c2b4, [23, 0.04, 0]); K.box(4.4, 0.11, 26, 0xc9c2b4, [0, 0.055, 13]);
      const info = L[key](K, KG, T, g, R) || {};
      if (info.river) { water(T, g, 600, 200, 0, -190, 0x3d6f8f, 0.04); K.box(300, 0.4, 2, 0x8a8478, [0, 0.2, -89]); }
      if (info.harbor) { water(T, g, 900, 300, 0, -216, 0x2f6a8a, 0.04); water(T, g, 300, 600, -240, 0, 0x2f6a8a, 0.07); R.push([-150, -100, -90, 70]); K.box(300, 0.5, 1.5, 0x8a8478, [0, 0.25, -66]); R.push([-150, -100, 150, -64.6]); }
      if (info.hill) {   // Walnut Hill with Ballou Hall + a stone chapel tower on top
        const hg = new T.PlaneGeometry(100, 100, 50, 50); hg.rotateX(-Math.PI / 2); const p = hg.attributes.position;
        for (let i = 0; i < p.count; i++) { const h = hillH(p.getX(i), p.getZ(i) - 40); p.setY(i, h > 0.02 ? h : -0.08); }
        hg.translate(0, 0, -40); hg.computeVertexNormals(); const hm = new T.Mesh(hg, new T.MeshLambertMaterial({color: 0x5f9147})); g.add(hm);
        const B = 6, y = v => v + B;
        K.box(30, 13, 14, 0xb98a63, [0, y(6.5), -44]); K.box(30.4, 0.5, 14.4, WHITE, [0, y(13), -44]); hip(K, T, 0, y(13.2), -44, 30.8, 4, 14.8, SLATE);
        winsX(K, 0, 28, -37, 1, 3, 9, y(2.2), 3.8, 1.1, 2.0); winsX(K, 0, 28, -51, -1, 3, 9, y(2.2), 3.8, 1.1, 2.0);
        K.box(8, 1.2, 3, WHITE, [0, y(4.2), -36.4]); cols(K, -3, 3, -35.8, 4, 3.6, 0.22, WHITE, y(0)); K.box(8, 0.4, 3, 0xd8d2c4, [0, y(0.2), -36]);
        K.box(4.4, 1.6, 4.4, WHITE, [0, y(18.0), -44]); K.cyl(1.6, 1.6, 2.4, WHITE, [0, y(20.0), -44], 8); K.add(new T.SphereGeometry(1.7, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5d7b6a, [0, y(21.2), -44]);
        K.box(6, 22.5, 6, 0x8d8576, [-22, 5.4 + 11.25, -40]); K.cone(4.4, 6, SLATE, [-22, 30.9, -40], 4, [0, 45, 0]); R.push([-15, -51, 15, -37], [-25, -43, -19, -37]);
        K.box(4, 0.05, 30, 0xc9c2b4, [0, 0.03, -2]);
      }
      if (info.steps) R.push([28, -67, 40, -21], [-40, -67, -28, -21]);
      // trees (never on courts, paths or the hall)
      for (const [x, z] of info.trees || []) { const h = special ? special(x, z) : 0; K.cyl(0.18, 0.25, 3, 0x5b4632, [x, h + 1.5, z], 6); K.ico(2.3, 0x3f7a35, [x, h + 4.6, z], [1, 1.15, 1]); K.ico(1.6, 0x4c8a3c, [x + 0.6, h + 5.8, z - 0.3]); R.push([x - 0.4, z - 0.4, x + 0.4, z + 0.4]); }
      for (const [x, z] of [[-11, 21], [11, 21], [-11, 31], [11, 31], [20, 3], [30, 3], [20, -3], [30, -3]]) lamp(K, KG, x, z);
      // ballroom hall
      ballroom(K, KG, T, g, R, cfg, HALLC[key]);
      banner(T, g, cfg, [HALL.x1 - 0.42, 5.65, -7.6], -90, 1.5, 3.0);
      banner(T, g, cfg, [HALL.x1 - 0.42, 5.65, 7.6], -90, 1.5, 3.0);
      banner(T, g, cfg, [HALL.x0 - 0.3, 5.7, -4.8], -90, 1.0, 2.0); banner(T, g, cfg, [HALL.x0 - 0.3, 5.7, 4.8], -90, 1.0, 2.0);
      panel(T, g, [cfg.hall.toUpperCase()], {p: [HALL.x0 - 3.15, 6.3, 0], ry: -90, w: 8.6, pxh: 110, fs: 46, post: false, bg: '#1b1a17'});
      panel(T, g, [cfg.hall, 'Collegiate ballroom dance at ' + cfg.short + ': International Standard and Latin, American Smooth and Rhythm, from newcomer to championship level.',
        'Student-run team / club; beginners welcome. Practice times and competitions: see the school\'s student activities pages.',
        'This hall: sprung maple floor, mirror wall with barre, crystal chandeliers, band stage.'], {p: [HALL.x0 + 9, 1.75, HALL.z0 + 0.5], ry: 0, w: 3.0, pxh: 700, fs: 30, post: false});
      // BU Tennis Complex
      let ten = null;
      if (key === 'bu') { ten = tennis(K, KG, T, g, R);
        panel(T, g, ['BU Tennis Complex', 'Raynham concept build at Boston University: four lighted outdoor hardcourts and a two-court indoor hall.',
          'Regulation courts: 23.77 m x 10.97 m doubles, net 0.914 m at the centre. Indoor hall door: east side, past the outdoor courts.'], {p: [-43.6, 1.7, -5.5], ry: 80, w: 2.6, pxh: 620, fs: 30});
        panel(T, g, ['BU TENNIS COMPLEX'], {p: [-45.6, 9.2, -44], ry: 90, w: 9, pxh: 110, fs: 46, post: false, bg: '#7a0000'});
        U.board(rootEl, {here: key, inRoom: true, position: '-43.6 1.95 5.4', rotation: '0 100 0', scale: '0.7 0.7 0.7', post: 1.3}); }
      // plaque + shuttle board at the spawn; another board inside the hall by the door
      panel(T, g, FACTS[key], {p: [-3.6, 1.7, 24.5], ry: 18, w: 2.8, pxh: 760, fs: 30});
      U.board(rootEl, {here: key, inRoom: true, position: '3.7 1.95 24.5', rotation: '0 -18 0', scale: '0.8 0.8 0.8', post: 0.96});
      U.board(rootEl, {here: key, inRoom: true, position: (HALL.x0 + 1.4) + ' 1.95 ' + (HALL.z1 - 4.2), rotation: '0 135 0', scale: '0.7 0.7 0.7', post: 1.32});
      const lit = K.build({jitter: 0.04}); g.add(lit);
      const glow = KG.build(); glow.material.dispose(); glow.material = new T.MeshBasicMaterial({vertexColors: true}); g.add(glow);
      // spawn by part; FP_UNIROOM.go moves you inside the same room
      const part = (ctx.opts && ctx.opts.part) || (U.pending) || 'campus', SP = {campus: CAMPUS_SPAWN, ballroom: BALL_SPAWN, tennis: TEN_SPAWN};
      this.spawn = SP[part] || CAMPUS_SPAWN;
      const goPart = p => { const s = SP[p] || CAMPUS_SPAWN; if (p === 'tennis' && key !== 'bu') return; ctx.teleport(s.x, s.y, s.z, s.yaw); ctx.toast(p === 'ballroom' ? cfg.hall : p === 'tennis' ? 'BU Tennis Complex' : cfg.name); };
      // desktop / phone point-and-go (easymove.js skips rooms): click the ground to glide there
      const O = ctx.origin, RC = new T.Raycaster(), NDC = new T.Vector2(), cv = sceneEl.canvas, room = this; let down = null;
      const overBtn = () => { const ce = document.querySelector('[cursor]'), rc = ce && ce.components.raycaster; return !!(rc && rc.intersectedEls && rc.intersectedEls.length); };
      const pick = ev => { const cam = sceneEl.camera, r = cv.getBoundingClientRect(); NDC.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        RC.setFromCamera(NDC, cam); RC.far = 160; const hs = RC.intersectObjects(g.children, false).filter(h => h.object.isMesh && h.face); if (!hs.length) return null; const h = hs[0], cw = cam.getWorldPosition(new T.Vector3());
        let x = h.point.x - O.x, z = h.point.z - O.z; const fx = cw.x - O.x, fz = cw.z - O.z;
        for (let k = 0; k < 80 && room.blocked(x, z); k++) { const dx = fx - x, dz = fz - z, l = Math.hypot(dx, dz); if (l < 0.5) return null; x += dx / l * 0.5; z += dz / l * 0.5; }
        return room.blocked(x, z) ? null : {x: O.x + x, y: O.y + room.ground(x, z), z: O.z + z}; };
      const pd = ev => { if (ev.button !== 0 && ev.pointerType === 'mouse') return; down = {x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId}; };
      const pm = ev => { if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 7) down.drag = true; };
      const pu = ev => { const dd = down; down = null; if (!dd || dd.drag || dd.id !== ev.pointerId || performance.now() - dd.t > 600 || sceneEl.is('vr-mode')) return;
        setTimeout(() => { if (overBtn() || !S) return; const p = pick(ev); if (!p) return; if (W3D.pointGo && W3D.pointGo.go) { if (!W3D.pointGo.busy()) W3D.pointGo.go(p); } else W3D.teleportTo(p.x, p.y, p.z); }, 0); };
      if (cv) { cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); }
      // 2D: Return + Shuttle buttons at the bottom of the screen
      const bar = document.createElement('div'); bar.id = 'uni-return';
      bar.style.cssText = 'position:fixed;z-index:25;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:10px';
      const b2 = (txt, bg, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.style.cssText = 'padding:10px 16px;border:0;border-radius:10px;background:' + bg + ';color:#111;font:600 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.4);cursor:pointer';
        b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); fn(); }); bar.appendChild(b); };
      b2('Ballroom Circuit shuttle', '#ffd700', () => U.picker2D(true)); b2('Return to Raynham', '#9ffcff', () => U.home());
      document.body.appendChild(bar);
      let tris = 0; g.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      S = {cv, pd, pm, pu, bar};
      window.FP_UNIROOM = {key, name: cfg.name, ready: true, go: goPart, tris: Math.round(tris), meshes: g.children.length, blocked: (x, z) => room.blocked(x, z), ten};
      ctx.toast((part === 'ballroom' ? cfg.hall : part === 'tennis' ? 'BU Tennis Complex' : cfg.name) + ' - Ballroom Circuit shuttle boards fly you anywhere.');
    },
    async unmount() {
      if (S) { const s = S; S = null; if (s.cv) { s.cv.removeEventListener('pointerdown', s.pd); s.cv.removeEventListener('pointermove', s.pm); s.cv.removeEventListener('pointerup', s.pu); }
        if (s.bar && s.bar.parentNode) s.bar.parentNode.removeChild(s.bar); }
      if (window.FP_UNI) window.FP_UNI.picker2D(false);
      window.FP_UNIROOM = null;
    }
  };
}
const ROOMS = {}; for (const c of window.FP_UNI.CAMPUSES) ROOMS['uni-' + c[0]] = makeRoom(c[0]);
for (const k of Object.keys(ROOMS)) window.FP_ROOMS.register(k, ROOMS[k]);
export default ROOMS;
