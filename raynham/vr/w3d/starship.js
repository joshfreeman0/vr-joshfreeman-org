/* Starship launch + Super Heavy catch (Dec 2 2026, the owner: "Make starship over by the prison actually work ... a full launch rocket go up and then come down
   to be quiet then have the booster land at a separate catcher").
   Where: the Starship Orbital Catch Tower field south of the Bridgewater launch pad (frontier-space.js, ?spot=starship / ?spot=starship-catch).
   What it adds (everything is a child of that tower group, so it follows the ground re-levelling):
     - Pad 1: Super Heavy + Starship stacked on the tower's launch mount, tower arms (chopsticks) holding the booster; they swing open at T-2.
     - Pad 2: a second, separate Mechazilla catch tower + catch mount 60 m east, with chopstick arms that close around the returning booster.
     - Pad 3: Starship landing pad north of the mount.
     - A launch console + big sign on the plaza (laser trigger or click), RESET, countdown, ~50 s flight: liftoff, hot staging, booster flip,
       boostback, landing burn, catch; ship belly-flop, flip and landing burn; then flames, smoke and the WebAudio rumble fade to silence.
   Needs the tower group built by frontier-space.js (loaded at the same time). Nothing here is fetched; no assets. */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
W3D.starshipLaunch = {v: 1};                       // tells frontier-space.js to leave the chopsticks + ship to us
const TX = 9598, TZ = -2900, MX = 24, LH = 20;
const DECK = 22.5, BH = 71, SH = 52, STK = BH + 0.5;       // booster base y, booster height, ship height, ship base above booster base
const AY = 82.4, ATOP = 85.95;                              // chopstick arm bottom / top (booster catch pins sit on ATOP)
const PIN = 64;                                             // catch pin height above booster base
const T2 = {x: 84, z: -24, rot: -Math.PI / 2};              // catcher tower origin (tower-local); its mount is at (84, 0)
const B2 = {x: 84, z: 0};
const VD = {x: 80, z: 105, cx: 80, cz: 100, yaw: 14};          // viewing deck: stands ~110 m from both pads
let y3 = 0, GV = null;
const DK = 6.0;                                                 // deck height (clears the museum roof between the deck and the mount)
const LP = {x: 36, z: -46, r: 12};                          // ship landing pad
const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pulse = (t, a, b, f) => sm((t - a) / f) * (1 - sm((t - (b - f)) / f));
function herm(p0, v0, p1, v1, d, t) { const u = cl(t / d, 0, 1), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * d * v0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * d * v1; }

let T = null, tw = null, R = null, G2 = null, S2 = null, GP = null, building = false;
let ctl = null, ST = null, parts = null, AC = null, AU = null;
const S = {mode: 'ready', t0: 0, seek: 0, rt0: 0, doneAt: 0, relaunch: false, hoverL: false, hoverR: false, hoverS: false, lastDraw: 0, lastTick: 0, beeped: -1, fade: 1, err: 0};
const FL = [];   // floor records
const REC = {fl: [], wl: []};
let y2 = 0, yLP = 0;                                      // absolute ground of catcher slab / landing pad
const gnd = (x, z) => { let y = null; try { if (W3D.groundAt) y = W3D.groundAt(x, z, 400); } catch (e) {} if (!(isFinite(y))) { try { y = W3D.terrainH ? W3D.terrainH(x, z) : null; } catch (e) {} } return isFinite(y) ? y : null; };
const hud = m => { try { if (W3D.toast) W3D.toast(m, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };

/* ---------- merged vertex-coloured kit (one draw call per kit) ---------- */
function kit() {
  const pts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
  function g(geo, color, x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); m4.compose(v, q, sc);
    const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); if (n.attributes.uv) n.deleteAttribute('uv'); n.applyMatrix4(m4); pts.push([n, new T.Color(color)]); }
  const box = (x0, x1, y0, y1, z0, z1, color) => g(new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const bar = (a, b, t, color) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-3) return;
    const geo = new T.BoxGeometry(t, L, t); const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    m4.compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), qq, sc); const n = geo.toNonIndexed(); geo.dispose(); n.deleteAttribute('uv'); n.applyMatrix4(m4); pts.push([n, new T.Color(color)]); };
  function build() { let n = 0; pts.forEach(([p]) => { n += p.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    pts.forEach(([p, c]) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); const na = p.attributes.normal.array;
      for (let i = 0; i < p.attributes.position.count; i++) { const nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
        const k = Math.max(0.62, Math.min(1.08, 0.8 + 0.2 * ny + 0.1 * nx - 0.04 * nz));
        col[(o + i) * 3] = Math.min(1, c.r * k); col[(o + i) * 3 + 1] = Math.min(1, c.g * k); col[(o + i) * 3 + 2] = Math.min(1, c.b * k); }
      o += p.attributes.position.count; p.dispose(); });
    pts.length = 0; const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('color', new T.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out; }
  return {g, box, bar, build};
}
const mark = o => { o.traverse(c => { c.userData.noFar = true; c.userData.noCull = true; c.frustumCulled = false; }); return o; };
const shellMat = () => new T.MeshBasicMaterial({vertexColors: true});
const ST_ = 0xa3a8ad, STD = 0x5f656b, STL = 0xc4c8cc, CON = 0xb3aea4, COND = 0x8d897f, DARK = 0x2a2b2d, TILE = 0x1b1c1e, SS = 0xd5d9dd, RED = 0xb8372e;

/* ---------- chopstick carriage + arms (group at the arm pivot, arm along +x) ---------- */
function buildCarriage(parent) {      // fixed frame around the tower at the arm height
  const K = kit();
  K.box(-6.4, 6.4, AY - 3, AY - 1.8, -6.4, 6.4, STL); K.box(-6.4, 6.4, ATOP + 1.2, ATOP + 2.4, -6.4, 6.4, STL);
  for (const sx of [-6.1, 6.1]) for (const sz of [-6.1, 6.1]) K.box(sx - 0.35, sx + 0.35, AY - 3, ATOP + 2.4, sz - 0.35, sz + 0.35, STL);
  const m = new T.Mesh(K.build(), shellMat()); m.name = 'ss-carriage'; parent.add(m); }
function buildArm(parent, zc, px) {
  const K = kit(), z0 = -0.9, z1 = 0.9, L = 31.4;
  K.box(0, L, AY, ATOP, z0, z1, ST_);
  K.box(0, L, ATOP, ATOP + 0.45, zc > 0 ? -0.9 : -0.2, zc > 0 ? 0.2 : 0.9, 0xd9b038);
  for (let x = 1.4; x < L - 1; x += 3) { const zo = zc > 0 ? z1 + 0.02 : z0 - 0.02; K.bar([x, AY + 0.2, zo], [x + 3, ATOP - 0.2, zo], 0.22, STD); K.bar([x + 3, AY + 0.2, zo], [x, ATOP - 0.2, zo], 0.22, STD); }
  K.box(L, L + 1, AY - 0.4, ATOP + 0.6, z0 - 0.1, z1 + 0.1, STD);
  K.box(-0.8, 1.4, AY - 1.4, ATOP + 1.4, -1.2, 1.2, STD);
  const g = new T.Group(); g.position.set(px, 0, zc); g.add(new T.Mesh(K.build(), shellMat())); parent.add(g); return g; }
function buildArms(parent) { const A = {l: buildArm(parent, -5.5, 5.6), r: buildArm(parent, 5.5, 5.6), open: 0};
  A.set = o => { A.open = o; A.l.rotation.y = 0.55 * o; A.r.rotation.y = -0.55 * o; };    // l (z<0) swings toward -z when open (rotation.y > 0 sends +x toward -z)
  A.set(0); return A; }

/* ---------- second tower (canonical frame: tower at 0,0, mount at MX,0, arms along +x) ---------- */
function buildCatcher(parent) {
  const K = kit(), HTW = 140, hw = 5, step = 7;
  K.box(-7, 7, 0, 1.6, -7, 7, CON);
  for (const sx of [-hw, hw]) for (const sz of [-hw, hw]) K.box(sx - 0.7, sx + 0.7, 1.6, HTW, sz - 0.7, sz + 0.7, ST_);
  for (let y = 1.6; y <= HTW + 0.01; y += step) { K.box(-hw, hw, y - 0.35, y + 0.35, -hw - 0.45, -hw + 0.45, STD); K.box(-hw, hw, y - 0.35, y + 0.35, hw - 0.45, hw + 0.45, STD);
    K.box(-hw - 0.45, -hw + 0.45, y - 0.35, y + 0.35, -hw, hw, STD); K.box(hw - 0.45, hw + 0.45, y - 0.35, y + 0.35, -hw, hw, STD); }
  for (let y = 1.6; y < HTW - 0.1; y += step) { const y1 = Math.min(HTW, y + step);
    K.bar([-hw, y, -hw], [hw, y1, -hw], 0.4, STD); K.bar([hw, y, -hw], [-hw, y1, -hw], 0.4, STD); K.bar([-hw, y, hw], [hw, y1, hw], 0.4, STD); K.bar([hw, y, hw], [-hw, y1, hw], 0.4, STD);
    K.bar([-hw, y, -hw], [-hw, y1, hw], 0.4, STD); K.bar([-hw, y, hw], [-hw, y1, -hw], 0.4, STD); K.bar([hw, y, -hw], [hw, y1, hw], 0.4, STD); K.bar([hw, y, hw], [hw, y1, -hw], 0.4, STD); }
  K.box(-2.2, 2.2, 1.6, HTW, -2.2, 2.2, 0x7e848a);
  K.box(-6, 6, HTW, HTW + 0.8, -6, 6, STD); K.box(-0.5, 0.5, HTW + 0.8, HTW + 14, -0.5, 0.5, STL); K.box(-0.15, 0.15, HTW + 14, HTW + 20, -0.15, 0.15, STL);
  K.box(5.6, 15.5, 100, 102, -1.2, 1.2, ST_); K.box(15.5, 16.5, 99, 103, -1.6, 1.6, STD);
  // orbital-style catch mount (same as the launch mount next door)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, lx = MX + Math.cos(a) * 9.5, lz = Math.sin(a) * 9.5;
    K.box(lx - 1.5, lx + 1.5, 0, LH - 2, lz - 1.5, lz + 1.5, CON); K.box(lx - 1.6, lx + 1.6, LH - 2.2, LH - 1.6, lz - 1.6, lz + 1.6, COND); }
  K.g(new T.CylinderGeometry(11.5, 11.5, 3.2, 40, 1, true), ST_, MX, LH - 0.2, 0); K.g(new T.CylinderGeometry(5.6, 5.6, 3.2, 40, 1, true), STD, MX, LH - 0.2, 0);
  K.g(new T.RingGeometry(5.6, 11.5, 40), STL, MX, LH + 1.4, 0, -Math.PI / 2); K.g(new T.RingGeometry(5.6, 11.5, 40), STD, MX, LH - 1.8, 0, Math.PI / 2);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = 6.4; K.box(MX + Math.cos(a) * r - 0.4, MX + Math.cos(a) * r + 0.4, LH + 1.4, LH + 2.6, Math.sin(a) * r - 0.4, Math.sin(a) * r + 0.4, STD); }
  K.g(new T.CylinderGeometry(8.5, 9.5, 1.4, 40), 0x55595e, MX, 0.7, 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.box(MX + Math.cos(a) * 8.9 - 0.15, MX + Math.cos(a) * 8.9 + 0.15, 1.4, 1.6, Math.sin(a) * 8.9 - 0.15, Math.sin(a) * 8.9 + 0.15, 0x3b3f44); }
  // service stair tower + tanks
  for (const sx of [-3, 3]) for (const sz of [-3, 3]) K.box(MX + 16 + sx - 0.35, MX + 16 + sx + 0.35, 0, 26, 12 + sz - 0.35, 12 + sz + 0.35, ST_);
  for (let y = 5; y <= 26; y += 5) { K.box(MX + 13, MX + 19, y - 0.2, y + 0.2, 8.7, 9.3, STD); K.box(MX + 13, MX + 19, y - 0.2, y + 0.2, 14.7, 15.3, STD); }
  for (const [tx, tz] of [[-17, 12], [-17, 20]]) { K.g(new T.CylinderGeometry(3, 3, 16, 24), 0xe3e3de, tx, 8.4, tz); K.g(new T.SphereGeometry(3, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xe3e3de, tx, 16.4, tz); }
  const shell = new T.Mesh(K.build(), shellMat()); shell.name = 'ss-catcher-shell'; parent.add(shell);
  buildCarriage(parent); const arms = buildArms(parent); return arms; }

function slab(parent, x0, x1, z0, z1, base, color) {
  const K = kit(); K.box(x0, x1, base, 0, z0, z1, color || CON); K.box(x0, x1, -0.02, 0.02, z0, z1, 0xbdb8ae);
  for (let x = Math.ceil(x0 / 6) * 6; x <= x1; x += 6) K.box(x - 0.04, x + 0.04, 0.02, 0.03, z0, z1, COND);
  for (let z = Math.ceil(z0 / 6) * 6; z <= z1; z += 6) K.box(x0, x1, 0.02, 0.03, z - 0.04, z + 0.04, COND);
  const m = new T.Mesh(K.build(), shellMat()); parent.add(m); return m; }

/* ---------- vehicles ---------- */
const EN = 0x333437;
function buildBooster() {
  const K = kit(), KD = kit();
  K.g(new T.CylinderGeometry(4.5, 4.5, BH - 1.2, 48, 1, true), SS, 0, (BH - 1.2) / 2, 0);
  K.g(new T.CylinderGeometry(4.5, 4.5, 0.05, 48, 1, true), SS, 0, BH - 1.2, 0);
  KD.g(new T.CylinderGeometry(4.56, 4.56, 1.2, 48, 1, true), 0x3a3d41, 0, BH - 0.6, 0);                  // hot-stage ring
  KD.g(new T.CylinderGeometry(4.56, 4.56, 6.5, 48, 1, true), 0x7b7f84, 0, BH - 5.4, 0);                  // interstage band
  for (let k = 1; k < 11; k++) K.g(new T.CylinderGeometry(4.53, 4.53, 0.06, 48, 1, true), 0xb9bdc1, 0, k * 5.9, 0);
  KD.g(new T.CircleGeometry(4.5, 40), 0x3a3a3c, 0, 0.02, 0, Math.PI / 2);
  KD.g(new T.CircleGeometry(4.5, 40), 0x6c7075, 0, BH - 1.19, 0, -Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);       // grid fins
    KD.g(new T.BoxGeometry(0.35, 5.2, 3.8), 0x2d2f33, c * 5.1, PIN + 3.0, s * 5.1, 0, -a, 0); KD.box(c * 4.4 - 0.4, c * 4.4 + 0.4, PIN + 2, PIN + 3.6, s * 4.4 - 0.4, s * 4.4 + 0.4, 0x4a4d52); }
  for (const sz of [-1, 1]) KD.box(-0.9, 0.9, PIN - 0.55, PIN + 0.55, sz > 0 ? 4.4 : -6.0, sz > 0 ? 6.0 : -4.4, 0x8a8f94);   // catch pins (along +/-z)
  const body = new T.Mesh(K.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.55, roughness: 0.32})); body.name = 'ss-booster';
  const dark = new T.Mesh(KD.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.3, roughness: 0.6, side: T.DoubleSide}));
  const g = new T.Group(); g.add(body, dark);
  // 33 Raptors: 3 + 10 + 20
  const ring = [[3, 0.95, 0], [10, 2.2, 0.3], [20, 3.7, 0.1]], cone = new T.ConeGeometry(0.55, 1.5, 10, 1, true), glowG = new T.CircleGeometry(0.5, 12);
  const bells = new T.InstancedMesh(cone, new T.MeshStandardMaterial({color: EN, metalness: 0.6, roughness: 0.5}), 33), glows = new T.InstancedMesh(glowG, new T.MeshBasicMaterial({color: 0xffe2b0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false}), 33);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1); let n = 0;
  const qd = new T.Quaternion().setFromEuler(new T.Euler(Math.PI, 0, 0)), qg = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  for (const [c, r, ph] of ring) for (let i = 0; i < c; i++) { const a = ph + i / c * Math.PI * 2; p.set(Math.cos(a) * r, -0.7, Math.sin(a) * r); m4.compose(p, qd, one); bells.setMatrixAt(n, m4); p.y = -1.5; m4.compose(p, qg, one); glows.setMatrixAt(n, m4); n++; }
  bells.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = true; g.add(bells, glows); g.userData.glows = glows;
  return g; }
function buildShip() {
  const K = kit(), KT = kit(), SBH = 44;
  K.g(new T.CylinderGeometry(4.5, 4.5, SBH, 48, 1, true), SS, 0, SBH / 2, 0);
  const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(4.5 * Math.sqrt(Math.max(0, 1 - t * t * t * 0.98)) * (1 - 0.05 * t), SBH + t * 8)); }
  K.g(new T.LatheGeometry(prof, 48), SS, 0, 0, 0);
  for (let k = 1; k < 8; k++) K.g(new T.CylinderGeometry(4.53, 4.53, 0.06, 48, 1, true), 0xb9bdc1, 0, k * 5.5, 0);
  KT.g(new T.CylinderGeometry(4.56, 4.56, SBH - 0.5, 48, 1, true, 0, Math.PI), TILE, 0, SBH / 2 + 0.25, 0);
  KT.g(new T.LatheGeometry(prof.map(p => new T.Vector2(p.x + 0.05, p.y)), 48, 0, Math.PI), TILE, 0, 0, 0);
  for (const sz of [-1, 1]) { KT.box(-0.9, 0.9, SBH + 0.6, SBH + 6.2, sz > 0 ? 4.3 : -6.9, sz > 0 ? 6.9 : -4.3, 0x2b2c2e); KT.box(-1.3, 1.3, 0.8, 10, sz > 0 ? 4.3 : -8.6, sz > 0 ? 8.6 : -4.3, 0x2b2c2e); }
  K.g(new T.CircleGeometry(4.5, 40), 0x6c7075, 0, 0.02, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; KT.g(new T.CylinderGeometry(0.45, 0.75, 2.4, 20, 1, true), 0x3a3a3c, Math.cos(a) * 1.3, -1.2, Math.sin(a) * 1.3); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 3; KT.g(new T.CylinderGeometry(0.6, 1.25, 3.4, 20, 1, true), 0x343436, Math.cos(a) * 3.0, -1.7, Math.sin(a) * 3.0); }
  const g = new T.Group(); g.add(new T.Mesh(K.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.55, roughness: 0.32})), new T.Mesh(KT.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.1, roughness: 0.85, side: T.DoubleSide})));
  const KL = kit(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a);
    KL.bar([c * 3.6, 6, s * 3.6], [c * 7.2, -5.2, s * 7.2], 0.55, 0x8a8f94); KL.g(new T.CylinderGeometry(0.9, 0.9, 0.3, 12), 0x55595e, c * 7.2, -5.3, s * 7.2); }
  const legs = new T.Mesh(KL.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.4, roughness: 0.5})); legs.visible = false; g.add(legs); g.userData.legs = legs;
  return g; }

/* ---------- flames, glow, smoke ---------- */
function plumeMat(c0, c1, a) { return new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, fog: false,
  uniforms: {uT: {value: 0}, uA: {value: 0}, c0: {value: new T.Color(c0)}, c1: {value: new T.Color(c1)}, uK: {value: a}},
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform float uT,uA,uK; uniform vec3 c0,c1; varying vec2 vUv; varying vec3 vP; void main(){ float v=vUv.y; float fl=0.82+0.18*sin(uT*47.0+v*23.0+atan(vP.z,vP.x)*3.0)*sin(uT*31.0+v*9.0); float a=pow(clamp(1.0-v,0.0,1.0),1.25)*uA*uK*fl; gl_FragColor=vec4(mix(c0,c1,smoothstep(0.0,0.85,v)),a); }'}); }
function plumeGeo(R0) { const pts = []; for (let i = 0; i <= 18; i++) { const s = i / 18; pts.push(new T.Vector2(Math.max(0.001, R0 * (0.62 + 0.7 * Math.sin(Math.min(1, s * 1.6) * Math.PI / 2)) * (1 - Math.pow(s, 2.3))), -s)); } return new T.LatheGeometry(pts, 20); }
function makePlume(R0, parent, y0) {
  const g = new T.Group(); g.position.y = y0; g.visible = false;
  const outer = new T.Mesh(plumeGeo(R0), plumeMat(0xfff2c8, 0xff5a12, 0.8)), inner = new T.Mesh(plumeGeo(R0 * 0.55), plumeMat(0xffffff, 0xffb25a, 1.0)); inner.scale.set(1, 0.62, 1);
  outer.renderOrder = 9; inner.renderOrder = 10;
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const x = sc.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.35, 'rgba(255,190,90,0.7)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(sc), glow = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false})); glow.renderOrder = 11; glow.position.y = -1.2;
  g.add(outer, inner, glow); parent.add(g);
  return {g, outer, inner, glow, R0, set(thr, len, tm) { const on = thr > 0.02; g.visible = on; if (!on) return;
    outer.scale.set(0.6 + 0.4 * thr, len * thr, 0.6 + 0.4 * thr); inner.scale.set(0.6 + 0.4 * thr, len * thr * 0.62, 0.6 + 0.4 * thr);
    outer.material.uniforms.uT.value = inner.material.uniforms.uT.value = tm; outer.material.uniforms.uA.value = inner.material.uniforms.uA.value = Math.min(1, thr * 1.4);
    glow.scale.setScalar(R0 * (3.2 + 2.2 * thr) * (0.92 + 0.08 * Math.sin(tm * 60))); glow.material.opacity = Math.min(1, thr * 1.6); }};
}
const NP = QUEST ? 260 : 380;
function makeParticles(parent) {
  const pl = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const aP = new Float32Array(NP * 3), aS = new Float32Array(NP), aA = new Float32Array(NP), aC = new Float32Array(NP * 3);
  const mk = (a, n) => { const b = new T.InstancedBufferAttribute(a, n); b.setUsage(T.DynamicDrawUsage); return b; };
  g.setAttribute('aP', mk(aP, 3)); g.setAttribute('aS', mk(aS, 1)); g.setAttribute('aA', mk(aA, 1)); g.setAttribute('aC', mk(aC, 3)); g.instanceCount = NP;
  const mat = new T.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: 'attribute vec3 aP; attribute float aS; attribute float aA; attribute vec3 aC; varying vec2 vUv; varying float vA; varying vec3 vC; void main(){ vUv=uv; vA=aA; vC=aC; vec4 mv=modelViewMatrix*vec4(aP,1.0); mv.xy+=position.xy*aS; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec2 vUv; varying float vA; varying vec3 vC; void main(){ float d=length(vUv-0.5)*2.0; float a=smoothstep(1.0,0.15,d); gl_FragColor=vec4(vC,a*a*vA); }'});
  const mesh = new T.Mesh(g, mat); mesh.name = 'ss-smoke'; mesh.frustumCulled = false; mesh.renderOrder = 8; parent.add(mesh);
  const P = {mesh, aP, aS, aA, aC, g, n: 0, pos: new Float32Array(NP * 3), vel: new Float32Array(NP * 3), age: new Float32Array(NP).fill(1e9), life: new Float32Array(NP).fill(1), s0: new Float32Array(NP), s1: new Float32Array(NP), a0: new Float32Array(NP), col: new Float32Array(NP * 3)};
  P.spawn = (x, y, z, vx, vy, vz, s0, s1, life, a0, c) => { const i = P.n; P.n = (P.n + 1) % NP; P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z; P.vel[i * 3] = vx; P.vel[i * 3 + 1] = vy; P.vel[i * 3 + 2] = vz;
    P.age[i] = 0; P.life[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.a0[i] = a0; P.col[i * 3] = c; P.col[i * 3 + 1] = c * 0.98; P.col[i * 3 + 2] = c * 0.95; };
  P.step = (dt, fade) => { for (let i = 0; i < NP; i++) { const a = P.age[i]; if (a >= P.life[i]) { aS[i] = 0; aA[i] = 0; continue; } P.age[i] = a + dt; const u = (a + dt) / P.life[i], dr = 1 - 0.28 * dt;
      P.vel[i * 3] *= dr; P.vel[i * 3 + 1] = P.vel[i * 3 + 1] * dr + 0.6 * dt; P.vel[i * 3 + 2] *= dr;
      P.pos[i * 3] += P.vel[i * 3] * dt; P.pos[i * 3 + 1] += P.vel[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.vel[i * 3 + 2] * dt;
      aP[i * 3] = P.pos[i * 3]; aP[i * 3 + 1] = P.pos[i * 3 + 1]; aP[i * 3 + 2] = P.pos[i * 3 + 2]; aS[i] = lerp(P.s0[i], P.s1[i], Math.sqrt(Math.min(1, u)));
      aA[i] = P.a0[i] * Math.min(1, (a + dt) / 0.5) * (1 - u) * fade; const c = i * 3; aC[c] = P.col[c] * (1 - 0.25 * u); aC[c + 1] = P.col[c + 1] * (1 - 0.25 * u); aC[c + 2] = P.col[c + 2] * (1 - 0.2 * u); }
    g.attributes.aP.needsUpdate = g.attributes.aS.needsUpdate = g.attributes.aA.needsUpdate = g.attributes.aC.needsUpdate = true; };
  P.clear = () => { P.age.fill(1e9); aS.fill(0); aA.fill(0); g.attributes.aS.needsUpdate = g.attributes.aA.needsUpdate = true; };
  return P; }

/* ---------- audio: everything procedural, created on the click (user gesture) and closed when the flight is over ---------- */
function audioOn() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!AC || AC.state === 'closed') { AC = new C(); audioBuild(); } if (AC.state === 'suspended') AC.resume(); } catch (e) { console.warn('starship audio', e); } }
function audioBuild() {
  const sr = AC.sampleRate, len = sr * 3, buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0); let b = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.03 * w) / 1.03; d[i] = b * 4.2; }
  const mk = off => { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, off); return s; };
  const master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
  const n1 = mk(0), lp1 = AC.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 160; const g1 = AC.createGain(); g1.gain.value = 1.2; n1.connect(lp1); lp1.connect(g1); g1.connect(master);
  const n2 = mk(1.3), bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.5; const g2 = AC.createGain(); g2.gain.value = 0; n2.connect(bp); bp.connect(g2); g2.connect(master);
  const n3 = mk(2.1), hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200; const g3 = AC.createGain(); g3.gain.value = 0; n3.connect(hp); hp.connect(g3); g3.connect(master);
  const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 40; const lpo = AC.createBiquadFilter(); lpo.type = 'lowpass'; lpo.frequency.value = 110; const go = AC.createGain(); go.gain.value = 0.35; o.connect(lpo); lpo.connect(go); go.connect(master); o.start();
  AU = {master, lp1, g1, g2, g3, bp, o, srcs: [n1, n2, n3, o], beepG: AC.createGain()}; AU.beepG.gain.value = 0.0; AU.beepG.connect(AC.destination); }
function audioSet(thr, dist, tm) { if (!AC || !AU || AC.state === 'closed') return; const now = AC.currentTime, att = 1 / (1 + dist / 260), lvl = Math.min(1, thr) * (0.35 + 0.65 * att);
  AU.master.gain.setTargetAtTime(lvl * 0.95, now, 0.12); AU.lp1.frequency.setTargetAtTime(110 + 520 * thr, now, 0.2); AU.bp.frequency.setTargetAtTime(500 + 1500 * thr, now, 0.2);
  AU.g2.gain.setTargetAtTime(0.18 * thr * (0.8 + 0.4 * Math.random()), now, 0.05); AU.g3.gain.setTargetAtTime(0.05 * thr * Math.random(), now, 0.03); AU.o.frequency.setTargetAtTime(36 + 16 * thr, now, 0.3); }
function beep(f, dur) { if (!AC || !AU || AC.state === 'closed') return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = 0.0001; o.connect(g); g.connect(AC.destination);
  const n = AC.currentTime; g.gain.setValueAtTime(0.0001, n); g.gain.linearRampToValueAtTime(0.06, n + 0.01); g.gain.linearRampToValueAtTime(0.0001, n + dur); o.start(n); o.stop(n + dur + 0.02); } catch (e) {} }
function audioOff(now) { const ac = AC, au = AU; if (!ac) return; AC = null; AU = null;
  try { if (ac.state !== 'closed') { const t = ac.currentTime; au.master.gain.cancelScheduledValues(t); au.master.gain.setTargetAtTime(0, t, now ? 0.01 : 0.3); } } catch (e) {}
  setTimeout(() => { try { au.srcs.forEach(s => { try { s.stop(); } catch (e) {} }); } catch (e) {} try { ac.close(); } catch (e) {} }, now ? 60 : 1800); }

/* ---------- console ---------- */
const PW = 1024, PH = 640;
function makeConsole(parent) {
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const cb = document.createElement('canvas'); cb.width = 1024; cb.height = 256; const tb = new T.CanvasTexture(cb); tb.colorSpace = T.SRGBColorSpace; tb.anisotropy = 4;
  const g = new T.Group(); g.position.set(VD.cx, DK, VD.cz - 1.4); g.name = 'ss-console';
  const K = kit(); K.box(-0.85, 0.85, 0, 1.0, -0.5, 0.5, 0x3b3f44); K.box(-0.9, 0.9, 0.98, 1.05, -0.55, 0.55, 0x23272b); K.box(-0.9, 0.9, 0, 0.08, -0.6, 0.6, 0x23272b);
  for (const sx of [-2.6, 2.6]) K.box(sx - 0.15, sx + 0.15, 0, 1.8, -1.9, -1.7, 0x5f656b); K.box(-0.3, 0.3, 1.0, 1.5, -0.2, 0.2, 0x3b3f44);
  g.add(new T.Mesh(K.build(), shellMat()));
  const panel = new T.Mesh(new T.PlaneGeometry(1.6, 1.0), new T.MeshBasicMaterial({map: tex, toneMapped: false})); panel.position.set(0, 1.42, 0.12); panel.rotation.x = -0.62; panel.name = 'ss-panel'; g.add(panel);
  const back = new T.Mesh(new T.PlaneGeometry(1.68, 1.08), new T.MeshBasicMaterial({color: 0x15181b})); back.position.copy(panel.position); back.rotation.x = -0.62; back.translateZ(-0.01); g.add(back);
  const sign = new T.Mesh(new T.PlaneGeometry(5.6, 1.4), new T.MeshBasicMaterial({map: tb, toneMapped: false})); sign.position.set(0, 2.5, -1.62); sign.name = 'ss-sign'; g.add(sign);
  const sback = new T.Mesh(new T.PlaneGeometry(5.9, 1.7), new T.MeshBasicMaterial({color: 0x15181b})); sback.position.set(0, 2.5, -1.65); sback.rotation.y = Math.PI; g.add(sback);
  // ready lamp
  const lamp = new T.Mesh(new T.SphereGeometry(0.1, 12, 8), new T.MeshBasicMaterial({color: 0x30ff60})); lamp.position.set(0, 1.62, 0); g.add(lamp);
  parent.add(g);
  // click proxies (invisible raycast targets, class "btn": same mechanism the Bridgewater rocket uses)
  const mkProxy = (id, w, h, d, fn, hov) => { const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', id);
    e.setAttribute('geometry', 'primitive: box; width: ' + w + '; height: ' + h + '; depth: ' + d); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
    e.addEventListener('mouseenter', () => hov(true)); e.addEventListener('mouseleave', () => hov(false));
    e.addEventListener('click', ev => { const ce = ev.detail && ev.detail.cursorEl, lc = ce && ce.getAttribute && ce.getAttribute('laser-controls'); if (lc && /left/.test(typeof lc === 'string' ? lc : lc.hand)) return; fn(); });
    document.querySelector('a-scene').appendChild(e); return e; };
  const C = {g, panel, sign, cv, cb, tex, tb, lamp, back, sback,
    pL: mkProxy('ss-launch', 1.0, 0.26, 0.12, () => onLaunch(), h => { S.hoverL = h; S.dirty = 1; }),
    pR: mkProxy('ss-reset', 0.41, 0.26, 0.12, () => onReset(), h => { S.hoverR = h; S.dirty = 1; }),
    pG: mkProxy('ss-sign-hit', 5.6, 1.4, 0.3, () => onLaunch(), h => { S.hoverS = h; S.dirty = 1; }),
    pK: mkProxy('ss-stack', 11, 125, 11, () => onLaunch(), h => {})};
  return C; }
function placeProxies() { if (!ctl || !R) return; R.updateMatrixWorld(true); const v = new T.Vector3(), q = new T.Quaternion();
  const put = (e, mesh, lx, ly, off) => { v.set(lx, ly, off); mesh.localToWorld(v); mesh.getWorldQuaternion(q); e.object3D.position.copy(v); e.object3D.quaternion.copy(q); };
  put(ctl.pL, ctl.panel, ((360 / PW) - 0.5) * 1.6, (0.5 - 505 / PH) * 1.0, 0.05); put(ctl.pR, ctl.panel, ((865 / PW) - 0.5) * 1.6, (0.5 - 505 / PH) * 1.0, 0.05);
  put(ctl.pG, ctl.sign, 0, 0, 0.15); const act = S.mode === 'ready' || S.mode === 'done'; ctl.pG.object3D.visible = true; ctl.pL.object3D.visible = ctl.pR.object3D.visible = true;
  ctl.pK.object3D.visible = S.mode === 'ready'; v.set(MX, DECK + 62, 0); tw.localToWorld(v); ctl.pK.object3D.position.copy(v); ctl.pK.object3D.quaternion.identity(); }

function consoleText() {
  const t = simT(), m = S.mode;
  if (m === 'ready') return {big: 'T-5', head: 'ALL SYSTEMS GO', sub: 'Point and pull the trigger / click LAUNCH', col: '#2fe36b'};
  if (m === 'restack') return {big: '...', head: 'RE-STACKING', sub: 'Booster and ship return to the launch mount', col: '#ffb020'};
  if (m === 'done') return {big: 'T+' + Math.round(S.doneAt), head: 'CAUGHT & SECURED', sub: 'CLICK TO RELAUNCH', col: '#2fe36b'};
  if (t < 5) { const n = Math.ceil(5 - t); return {big: 'T-' + n, head: 'COUNTDOWN', sub: t > 3 ? 'Deluge on, chopsticks opening' : 'Ignition sequence start', col: '#ffd24a'}; }
  const s = t < 5.6 ? ['T-0', 'LIFTOFF'] : t < 16 ? ['T+' + (t - 5).toFixed(0), 'ASCENT: 33 RAPTORS'] : t < 18 ? ['T+' + (t - 5).toFixed(0), 'HOT STAGING'] : t < 24 ? ['T+' + (t - 5).toFixed(0), 'BOOSTER FLIP + SHIP BURN'] : t < 36 ? ['T+' + (t - 5).toFixed(0), 'BOOSTBACK / SHIP COAST'] : t < 45 ? ['T+' + (t - 5).toFixed(0), 'BOOSTER LANDING BURN'] : t < 49.6 ? ['T+' + (t - 5).toFixed(0), 'CATCH + SHIP LANDING'] : ['T+' + (t - 5).toFixed(0), 'SAFING'];
  return {big: s[0], head: s[1], sub: 'ALT ' + Math.max(0, Math.round(ST ? ST.alt : 0)) + ' m   SPEED ' + Math.round(ST ? ST.spd : 0) + ' m/s', col: '#ff8a3d'}; }
function fit(x, txt, px, maxW, w) { w = w || '700 '; do { x.font = w + px + 'px Helvetica, Arial, sans-serif'; px -= 4; } while (x.measureText(txt).width > maxW && px > 14); }
function drawConsole(force) { if (!ctl) return; const now = performance.now(); if (!force && now - S.lastDraw < (S.mode === 'running' ? 120 : 250) && !S.dirty) return; S.lastDraw = now; S.dirty = 0;
  const c = consoleText(), x = ctl.cv.getContext('2d'), m = S.mode;
  x.fillStyle = '#0c1118'; x.fillRect(0, 0, PW, PH); x.fillStyle = '#16212e'; x.fillRect(0, 0, PW, 84); x.fillStyle = '#e9cf8a'; x.font = '700 40px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STARSHIP LAUNCH CONTROL', PW / 2, 44);
  x.fillStyle = c.col; x.font = '700 200px Helvetica, Arial, sans-serif'; x.fillText(c.big, PW / 2, 215); x.font = '700 52px Helvetica, Arial, sans-serif'; x.fillText(c.head, PW / 2, 346); x.fillStyle = '#c9d4e0'; x.font = '34px Helvetica, Arial, sans-serif'; x.fillText(c.sub, PW / 2, 400);
  const lOn = m === 'ready' || m === 'done'; x.fillStyle = lOn ? (S.hoverL ? '#ff7a2a' : '#e8481c') : '#4a3a36'; x.beginPath(); x.roundRect ? x.roundRect(40, 440, 640, 130, 24) : x.rect(40, 440, 640, 130); x.fill();
  x.strokeStyle = '#ffe3b0'; x.lineWidth = 6; x.stroke(); x.fillStyle = lOn ? '#fff' : '#9a8a84'; x.font = '700 62px Helvetica, Arial, sans-serif'; x.fillText(m === 'done' ? 'RELAUNCH' : 'LAUNCH STARSHIP', 360, 506);
  const rOn = m !== 'ready'; x.fillStyle = rOn ? (S.hoverR ? '#4aa0ff' : '#2a6fd0') : '#2a3340'; x.beginPath(); x.roundRect ? x.roundRect(720, 440, 264, 130, 24) : x.rect(720, 440, 264, 130); x.fill(); x.strokeStyle = '#bcd8ff'; x.stroke();
  x.fillStyle = rOn ? '#fff' : '#74808f'; x.font = '700 54px Helvetica, Arial, sans-serif'; x.fillText('RESET', 852, 506);
  x.fillStyle = '#7d8a99'; x.font = '24px Helvetica, Arial, sans-serif'; x.fillText('Pad 1: launch + stage 0   Pad 2: Mechazilla catch   Pad 3: ship landing', PW / 2, 612);
  ctl.tex.needsUpdate = true;
  const b = ctl.cb.getContext('2d'); b.fillStyle = m === 'running' ? '#10151c' : '#1b1008'; b.fillRect(0, 0, 1024, 256); b.strokeStyle = '#e9cf8a'; b.lineWidth = 8; b.strokeRect(6, 6, 1012, 244);
  b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillStyle = m === 'running' ? c.col : (S.hoverS ? '#ffb070' : '#ff8a3d'); const bt = m === 'running' ? c.big : (m === 'done' ? 'RELAUNCH' : m === 'restack' ? 'RE-STACKING' : 'LAUNCH STARSHIP'); fit(b, bt, m === 'running' ? 150 : 128, 940);
  b.fillText(bt, 512, 112); b.fillStyle = '#e9cf8a'; const bs = m === 'running' ? c.head : (m === 'done' ? 'CAUGHT & SECURED \u2014 CLICK TO RELAUNCH' : m === 'restack' ? 'please wait' : 'point + pull the trigger, or click'); fit(b, bs, 50, 960); b.fillText(bs, 512, 205);
  ctl.tb.needsUpdate = true; ctl.lamp.material.color.set(m === 'ready' ? 0x30ff60 : m === 'running' ? 0xff3030 : 0xffb020); }

/* ---------- sequence ---------- */
function simT() { return S.hold != null ? S.hold : (performance.now() - S.t0) / 1000 + S.seek; }
function onLaunch() { if (!R) return; if (S.mode === 'ready') start(); else if (S.mode === 'done') { S.relaunch = true; beginRestack(); } else if (S.mode === 'restack') S.relaunch = true; }
function onReset() { if (!R) return; if (S.mode === 'running') { abort(); } else if (S.mode === 'done') { S.relaunch = false; beginRestack(); } else if (S.mode === 'restack') S.relaunch = false; }
function start() { S.mode = 'running'; S.t0 = performance.now(); S.seek = 0; S.beeped = -1; S.fade = 1; S.doneAt = 0; audioOn(); parts.clear(); S.dirty = 1; drawConsole(true); placeProxies(); }
function abort() { audioOff(true); parts.clear(); S.mode = 'ready'; S.relaunch = false; poseRest(); S.dirty = 1; drawConsole(true); placeProxies(); hud('Starship reset: ready to launch'); }
function beginRestack() { S.mode = 'restack'; S.rt0 = performance.now(); audioOff(true); S.dirty = 1; drawConsole(true); hud('Re-stacking Starship...'); }
function finish() { S.mode = 'done'; S.doneAt = 49.6; S.doneT = performance.now(); S.fade = 1; S.dirty = 1; audioOff(false); drawConsole(true); placeProxies(); }

/* vehicle poses ---------------------------------------------------------- */
const BO = {x: MX, y: DECK, z: 0, tilt: 0, yaw: 0, thr: 0}, SP = {x: MX, y: DECK + STK, z: 0, tilt: 0, yaw: 0, thr: 0};
const HEAD = Math.atan2(-(LP.z - 0), LP.x - MX);
let yLPrel = 0;
function stackY(tau) { return DECK + 240 * Math.pow(cl(tau, 0, 12) / 12, 2.2); }
function poseBoosterAt(t) {
  const B = BO; B.thr = 0; B.tilt = 0; B.yaw = 0;
  const yc = DECK + 1.2;
  if (t < 5) { B.x = MX; B.y = DECK; B.z = 0; B.thr = sm((t - 3) / 1.6) * 0.9; if (t >= 4.6) B.thr = 0.9 + 0.1 * sm((t - 4.6) / 0.4); }
  else if (t < 17) { B.x = MX; B.z = 0; B.y = stackY(t - 5); B.thr = 1; }
  else {
    const t1 = 17, y17 = stackY(12);
    if (t < 32) { const u = t - t1; B.x = lerp(MX, B2.x, sm(u / 15)); B.z = 0; B.y = herm(y17, 44, yc + 150, -23, 15, u); }
    else if (t < 45) { const u = (t - 32) / 13; B.x = B2.x; B.z = 0; B.y = yc + 150 * Math.pow(1 - u, 2); }
    else if (t < 47) { B.x = B2.x; B.z = 0; B.y = yc; }
    else { B.x = B2.x; B.z = 0; B.y = lerp(yc, DECK, sm((t - 47) / 1.2)); }
    B.thr = (1 - sm((t - 16.8) / 0.9)) * (t < 18 ? 1 : 0) + 0.55 * pulse(t, 23.4, 27.6, 0.9) + (t > 35 ? (0.55 + 0.45 * sm((t - 37) / 7)) * sm((t - 35.6) / 1.1) * (1 - sm((t - 46.6) / 0.9)) : 0);
    B.yaw = Math.PI / 2 * sm((t - 20) / 12);
    B.tilt = -Math.PI * sm((t - 18.4) / 5.2) - Math.PI * sm((t - 29) / 4.6);
  } return B; }
function poseShipAt(t) {
  const P = SP; P.thr = 0; P.tilt = 0; P.yaw = 0; const yl = yLPrel + 5.6;
  if (t < 17) { P.x = MX; P.z = 0; P.y = (t < 5 ? DECK : stackY(t - 5)) + STK; P.thr = sm((t - 15.6) / 1.2); }
  else if (t < 29) { const u = t - 17, y17 = stackY(12) + STK; P.x = lerp(MX, (MX + LP.x) / 2, sm(u / 12)); P.z = lerp(0, LP.z / 2, sm(u / 12)); P.y = herm(y17, 44, 560, 0, 12, u); P.thr = 1 - sm((t - 23.5) / 2.5); }
  else if (t < 39) { const u = (t - 29) / 10, yE = yl + 170; P.x = lerp((MX + LP.x) / 2, LP.x, sm(u)); P.z = lerp(LP.z / 2, LP.z, sm(u)); P.y = 560 - (560 - yE) * u * u; }
  else { const u = cl((t - 39) / 10, 0, 1); P.x = LP.x; P.z = LP.z; P.y = yl + 170 * Math.pow(1 - u, 3); P.thr = sm((t - 39.6) / 1.0) * (1 - sm((t - 48.8) / 0.6)) * (t < 49.4 ? 1 : 0); }
  P.yaw = HEAD * sm((t - 18) / 6); P.tilt = -1.4 * sm((t - 22) / 10) * (1 - sm((t - 39) / 2.6));
  return P; }
function poseRest() { shipM.userData.legs.visible = false; poseBoosterAt(0); BO.thr = 0; poseShipAt(0); SP.thr = 0; armsA.set(0); armsB.set(1); applyPoses(0); }

let armsA = null, armsB = null, boosterYaw = null, boosterM = null, shipM = null, boosterPivot = null, shipPivot = null, plB = null, plS = null, bOuter = null, sOuter = null;
function applyPoses() {
  bOuter.position.set(BO.x, BO.y, BO.z); boosterPivot.rotation.z = BO.tilt; boosterYaw.rotation.y = BO.yaw;
  sOuter.position.set(SP.x, SP.y, SP.z); sOuter.rotation.y = SP.yaw; shipPivot.rotation.z = SP.tilt; }

function arms(t) { // chopstick state from the clock
  armsA.set(S.mode === 'running' ? (t < 3 ? 0 : sm((t - 3) / 2)) : armsA.open);
  const o = t < 45 ? 1 : 1 - sm((t - 45) / 2); armsB.set(S.mode === 'running' ? o : armsB.open); }

function emit(dt, t) {
  if (S.mode !== 'running') return; const rate = (r) => { const n = r * dt; return Math.floor(n) + (Math.random() < n - Math.floor(n) ? 1 : 0); }, r1 = Math.random;
  // pad deluge steam + engine blast on the launch mount
  const stm = t < 5 ? 16 : (t < 7 ? 70 : 90 * (1 - sm((t - 8) / 20)));
  if (t > 2 && t < 30) for (let k = rate(stm); k > 0; k--) { const a = r1() * 6.283, rr = 4 + r1() * 7, sp = 3 + r1() * (t > 5 ? 11 : 5); parts.spawn(MX + Math.cos(a) * rr, 2.2 + r1() * 2, Math.sin(a) * rr, Math.cos(a) * sp, 2 + r1() * (t > 5 ? 6 : 3), Math.sin(a) * sp, 4 + r1() * 3, 26 + r1() * 18, 6.5 + r1() * 4, t > 5 ? 0.55 : 0.4, 0.93); }
  if (t > 4.6 && t < 8.5) for (let k = rate(60); k > 0; k--) { const a = r1() * 6.283, sp = 8 + r1() * 16; parts.spawn(MX + Math.cos(a) * 3, 3, Math.sin(a) * 3, Math.cos(a) * sp, 3 + r1() * 5, Math.sin(a) * sp, 7, 38 + r1() * 20, 7 + r1() * 3, 0.5, 0.62); }
  // trail behind the climbing stack
  if (t > 5.5 && t < 17.5) for (let k = rate(26); k > 0; k--) parts.spawn(BO.x + (r1() - 0.5) * 5, BO.y - 6, BO.z + (r1() - 0.5) * 5, (r1() - 0.5) * 4, -3 - r1() * 3, (r1() - 0.5) * 4, 8, 30 + r1() * 14, 6 + r1() * 3, 0.32, 0.8);
  // booster landing dust on the catch mount; ship landing dust on its pad
  if (t > 38 && t < 48.5 && BO.thr > 0.25) { const h = BO.y - DECK; if (h < 80) for (let k = rate(40 * (1 - h / 80)); k > 0; k--) { const a = r1() * 6.283, sp = 3 + r1() * 9; parts.spawn(B2.x + Math.cos(a) * 3, 2.4, Math.sin(a) * 3, Math.cos(a) * sp, 1 + r1() * 4, Math.sin(a) * sp, 4, 22 + r1() * 12, 5 + r1() * 3, 0.5, 0.88); } }
  if (t > 42 && t < 49.6 && SP.thr > 0.25) { const h = SP.y - (yLPrel + 5.6); if (h < 70) for (let k = rate(40 * (1 - h / 70)); k > 0; k--) { const a = r1() * 6.283, sp = 3 + r1() * 9; parts.spawn(LP.x + Math.cos(a) * 3, yLPrel + 1.2, LP.z + Math.sin(a) * 3, Math.cos(a) * sp, 1 + r1() * 3, Math.sin(a) * sp, 4, 20 + r1() * 12, 5 + r1() * 3, 0.5, 0.88); } }
}

let camV = null;
function tickFrame(nowMs) {
  const dt = Math.min(0.1, Math.max(0.001, (nowMs - S.lastTick) / 1000)); S.lastTick = nowMs; const t = simT();
  if (G2) G2.position.y = y2 - tw.position.y; if (GV) GV.position.y = y3 - tw.position.y; if (GP) GP.position.y = yLP - tw.position.y; yLPrel = yLP - tw.position.y;
  if (S.mode === 'ready') { poseBoosterAt(0); poseShipAt(0); BO.thr = SP.thr = 0; }
  else if (S.mode === 'running') {
    poseBoosterAt(t); poseShipAt(t);
    if (t >= 49.6) { BO.thr = SP.thr = 0; finish(); }
    const n = Math.floor(t); if (t < 5.01 && n !== S.beeped) { S.beeped = n; if (n < 5) beep(880, 0.09); else beep(1320, 0.4); }
    arms(t); shipM.userData.legs.visible = t > 39.3;
    if (S.mode === 'running') { S.lastT = t; ST = ST || {}; const y = Math.max(BO.y, SP.y); ST.alt = (t < 17 ? BO.y : SP.y) - DECK; ST.spd = t < 5 ? 0 : t < 17 ? 2.2 * 240 / 12 * Math.pow((t - 5) / 12, 1.2) : Math.abs(SP.y - (S._py || SP.y)) / dt; S._py = SP.y; }
  }
  else if (S.mode === 'restack') restackStep();
  else if (S.mode === 'done') {
    BO.thr = SP.thr = 0; const k = (nowMs - S.doneT) / 1000; if (k > 25) { S.relaunch = false; beginRestack(); }
  }
  // flames
  const altF = 1 + Math.min(0.8, Math.max(0, BO.y - DECK) / 300);
  plB.set(BO.thr, (16 + 50 * BO.thr) * altF, nowMs / 1000); const gl = boosterM.userData.glows; gl.material.opacity = Math.min(1, BO.thr * 1.5); gl.visible = BO.thr > 0.02;
  plS.set(SP.thr, (10 + 32 * SP.thr) * (1 + Math.min(0.9, Math.max(0, SP.y - DECK) / 350)), nowMs / 1000);
  applyPoses();
  if (S.mode === 'running') { emit(dt, t); S.fade = 1; }
  if (S.mode === 'done') { S.fade = Math.max(0, 1 - (nowMs - S.doneT) / 2500); if (S.fade <= 0 && !S.cleared) { parts.clear(); S.cleared = 1; } }
  else S.cleared = 0;
  parts.step(dt, S.fade);
  // audio follows the thrust
  if (AC && AU && S.mode === 'running') { if (!camV) camV = new T.Vector3(); let d = 200; try { const cam = document.querySelector('a-scene').camera; if (cam) { cam.getWorldPosition(camV); tw.worldToLocal(camV); const mx = Math.min(Math.hypot(camV.x - BO.x, camV.z - BO.z, Math.max(0, camV.y - BO.y)), Math.hypot(camV.x - SP.x, camV.z - SP.z)); d = mx; } } catch (e) {}
    audioSet(Math.min(1, BO.thr * 0.85 + SP.thr * 0.5), d, nowMs / 1000); }
  drawConsole(false);
  // beacons
  if (beacons) { const on = Math.floor(nowMs / 700) % 2 === 0; beacons.forEach(b => b.visible = on); }
}
let beacons = null;

/* ---------- restack animation ---------- */
function restackStep() {
  const u = (performance.now() - S.rt0) / 1000, D = 14.2;   // 0-2 catcher arms open | booster 2.2-9 over to the mount | ship 3-13.7 up, over, down | launch arms close 10.6-12.8
  BO.thr = SP.thr = 0; armsB.set(u < 2 ? sm(u / 2) : 1);
  const yl = yLPrel + 5.6, k = sm((u - 3) / 5);
  BO.x = lerp(B2.x, MX, k); BO.z = 0; BO.yaw = Math.PI / 2 * (1 - k); BO.tilt = 0; BO.y = DECK + 7 * sm((u - 2.2) / 1.2) * (1 - sm((u - 7.6) / 1.6));
  armsA.set(u < 10.6 ? 1 : 1 - sm((u - 10.6) / 2.2));
  shipM.userData.legs.visible = u < 1.0;
  const top = 215; SP.yaw = HEAD * (1 - sm((u - 5) / 5)); SP.tilt = 0;
  if (u < 3) { SP.x = LP.x; SP.z = LP.z; SP.y = yl; }
  else if (u < 6) { SP.x = LP.x; SP.z = LP.z; SP.y = lerp(yl, top, sm((u - 3) / 3)); }
  else if (u < 10.5) { const q = sm((u - 6) / 4.5); SP.x = lerp(LP.x, MX, q); SP.z = lerp(LP.z, 0, q); SP.y = top; }
  else { SP.x = MX; SP.z = 0; SP.y = lerp(top, DECK + STK, sm((u - 10.5) / 3.2)); }
  if (u >= D) { poseRest(); S.mode = 'ready'; S.dirty = 1; drawConsole(true); placeProxies(); if (S.relaunch) { S.relaunch = false; start(); } }
}

/* ---------- build ---------- */
function build() {
  if (building || R || !T) return; building = true;
  try {
    R = new T.Group(); R.name = 'ss-root'; tw.add(R);
    const gt = tw.position.y;
    // Pad 1: carriage + chopsticks on the existing tower
    buildCarriage(R); armsA = buildArms(R);
    // Pad 2: separate catcher tower
    let mx = -1e9; for (let u = 56; u <= 112; u += 6) for (let v = -42; v <= 16; v += 6) { const h = gnd(TX + u, TZ + v); if (h != null) mx = Math.max(mx, h); }
    y2 = (mx > -1e8 ? mx : gt) + 0.25;
    G2 = new T.Group(); G2.name = 'ss-pad2'; R.add(G2); slab(G2, 58, 110, -42, 16, -4.5, CON);
    S2 = new T.Group(); S2.position.set(T2.x, 0, T2.z); S2.rotation.y = T2.rot; G2.add(S2); armsB = buildCatcher(S2);
    // Pad 3: landing pad
    let ml = -1e9; for (let a = 0; a < 6.28; a += 0.8) for (const rr of [0, 8, 14]) { const h = gnd(TX + LP.x + Math.cos(a) * rr, TZ + LP.z + Math.sin(a) * rr); if (h != null) ml = Math.max(ml, h); }
    yLP = (ml > -1e8 ? ml : gt) + 0.2; GP = new T.Group(); GP.name = 'ss-pad3'; R.add(GP);
    const KP = kit(); KP.g(new T.CylinderGeometry(LP.r, LP.r + 0.6, 4.2, 40), CON, LP.x, -2.0, LP.z); KP.g(new T.CylinderGeometry(LP.r - 0.5, LP.r - 0.5, 0.06, 40), 0x3d3f43, LP.x, 0.04, LP.z);
    KP.g(new T.RingGeometry(LP.r - 3.1, LP.r - 2.6, 40), 0xf4f1e8, LP.x, 0.09, LP.z, -Math.PI / 2); KP.g(new T.RingGeometry(1.5, 2.1, 30), 0xf4f1e8, LP.x, 0.09, LP.z, -Math.PI / 2);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; KP.box(LP.x + Math.cos(a) * (LP.r - 0.6) - 0.4, LP.x + Math.cos(a) * (LP.r - 0.6) + 0.4, 0.04, 0.6, LP.z + Math.sin(a) * (LP.r - 0.6) - 0.4, LP.z + Math.sin(a) * (LP.r - 0.6) + 0.4, 0xfff0b0); }
    GP.add(new T.Mesh(KP.build(), shellMat()));
    // vehicles
    bOuter = new T.Group(); boosterPivot = new T.Group(); boosterPivot.position.y = BH / 2; boosterYaw = new T.Group(); boosterYaw.position.y = -BH / 2; boosterM = buildBooster(); boosterM.userData.glows.visible = false;
    boosterYaw.add(boosterM); boosterPivot.add(boosterYaw); bOuter.add(boosterPivot); R.add(bOuter);
    sOuter = new T.Group(); shipPivot = new T.Group(); shipPivot.position.y = SH / 2; shipM = buildShip(); shipM.position.y = -SH / 2; shipPivot.add(shipM); sOuter.add(shipPivot); R.add(sOuter);
    plB = makePlume(6.4, boosterM, -1.2); plS = makePlume(3.9, shipM, -1.6);
    parts = makeParticles(R);
    // beacons
    beacons = []; const bg = new T.SphereGeometry(0.55, 10, 8), bmat = new T.MeshBasicMaterial({color: 0xff2a1a, fog: false});
    for (const [x, y, z, p] of [[0, 160.6, 0, R], [0, 160.6, 0, S2]]) { const m = new T.Mesh(bg, bmat); m.position.set(x, y, z); p.add(m); beacons.push(m); }
    let mv = -1e9; for (let u = 64; u <= 96; u += 4) for (let v = 88; v <= 112; v += 4) { const h = gnd(TX + u, TZ + v); if (h != null) mv = Math.max(mv, h); }
    y3 = (mv > -1e8 ? mv : gt) + 0.25; GV = new T.Group(); GV.name = 'ss-deck'; R.add(GV);
    { const KD = kit(); KD.box(66, 94, -4.5, DK, 90, 110, CON); KD.box(65.8, 94.2, DK - 0.02, DK + 0.02, 89.8, 110.2, 0xbdb8ae);
      for (let x = 72; x < 94; x += 6) KD.box(x - 0.04, x + 0.04, DK + 0.02, DK + 0.03, 90, 110, COND);
      for (let k = 0; k < 12; k++) KD.box(78, 82, -4.5, 0.5 * (11 - k) + 0.0, 110 + k * 1.3, 111.3 + k * 1.3, 0xc4bfb5);    // stairs down to the south
      for (const sx of [-13.6, 13.6]) KD.box(VD.cx + sx - 0.1, VD.cx + sx + 0.1, DK, DK + 1.1, 90, 110, 0x5f656b); KD.box(66, 94, DK, DK + 1.1, 90, 90.2, 0x5f656b);
      for (const [a, b] of [[66, 78], [82, 94]]) KD.box(a, b, DK, DK + 1.1, 109.8, 110, 0x5f656b);
      GV.add(new T.Mesh(KD.build(), shellMat())); }
    ctl = makeConsole(GV);
    mark(R);
    // colliders: second slab + landing pad + catcher tower base + console; relevel keeps them on the ground
    const F = W3D.floors = W3D.floors || [], Wl = W3D.walls = W3D.walls || [];
    const fl = (x0, x1, z0, z1, key, o) => { const r = {x0: TX + x0, x1: TX + x1, z0: TZ + z0, z1: TZ + z1, y: 0, _k: key, _o: o}; F.push(r); REC.fl.push(r); return r; };
    fl(58, 110, -42, 16, 'y2', 0.02); fl(LP.x - 9, LP.x + 9, LP.z - 9, LP.z + 9, 'yLP', 0.04); fl(66, 94, 90, 110, 'y3', DK + 0.02);
    for (let k = 0; k < 12; k++) fl(78, 82, 110 + k * 1.3, 111.3 + k * 1.3, 'y3', 0.5 * (11 - k) + 0.02);
    const wa = (x0, x1, z0, z1, key, o, h) => { const r = {x0: TX + x0, x1: TX + x1, z0: TZ + z0, z1: TZ + z1, y0: 0, y1: 0, _k: key, _o: o, _h: h}; Wl.push(r); REC.wl.push(r); };
    wa(T2.x - 7, T2.x + 7, T2.z - 7, T2.z + 7, 'y2', 0, 140); wa(VD.cx - 0.9, VD.cx + 0.9, VD.cz - 1.9, VD.cz - 0.9, 'y3', DK, 1.1);
    wa(65.8, 66.2, 90, 110, 'y3', 0, DK); wa(93.8, 94.2, 90, 110, 'y3', 0, DK); wa(66, 94, 89.8, 90.2, 'y3', 0, DK); wa(66, 78, 109.8, 110.2, 'y3', 0, DK); wa(82, 94, 109.8, 110.2, 'y3', 0, DK);
    W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: TX + 84, z: TZ - 12, r: 36, name: 'the Starship catch tower'}, {x: TX + LP.x, z: TZ + LP.z, r: 16, name: 'the Starship landing pad'});
    clearTrees();[3000, 10000].forEach(t => setTimeout(clearTrees, t));
    poseRest(); relevel(); S.dirty = 1; drawConsole(true); placeProxies();
    console.log('starship: built');
  } catch (e) { console.warn('starship build', e && e.stack || e); S.err = 1; }
  building = false; }
function relevel() { if (!R) return; const F = W3D.floors || [], mine = new Set(REC.fl), saved = F.filter(r => mine.has(r)); saved.forEach(r => F.splice(F.indexOf(r), 1));
  const mxOf = (x0, x1, z0, z1, st) => { let m = -1e9; for (let u = x0; u <= x1; u += st) for (let v = z0; v <= z1; v += st) { const h = gnd(TX + u, TZ + v); if (h != null) m = Math.max(m, h); } return m; };
  const m2 = mxOf(56, 112, -42, 16, 6); let ml = -1e9; for (let a = 0; a < 6.28; a += 0.8) for (const rr of [0, 8, 14]) { const h = gnd(TX + LP.x + Math.cos(a) * rr, TZ + LP.z + Math.sin(a) * rr); if (h != null) ml = Math.max(ml, h); }
  const m3 = mxOf(64, 96, 88, 112, 4); saved.forEach(r => F.push(r)); if (m2 > -1e8) y2 = m2 + 0.25; if (ml > -1e8) yLP = ml + 0.2; if (m3 > -1e8) y3 = m3 + 0.25;
  const K = {y2, yLP, y3}; REC.fl.forEach(r => { r.y = K[r._k] + r._o; }); REC.wl.forEach(r => { r.y0 = K[r._k] + r._o; r.y1 = r.y0 + r._h; }); }
function clearTrees() { if (!R || !W3D.root) return; const boxes = [[TX + 54, TX + 114, TZ - 46, TZ + 18], [TX + LP.x - 16, TX + LP.x + 16, TZ + LP.z - 16, TZ + LP.z + 16], [TX + 62, TX + 98, TZ + 86, TZ + 132]], m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0);
  W3D.root.traverse(o => { if (!o.isInstancedMesh || (o.name || '').indexOf('jurv') === 0 || (o.name || '').indexOf('ss-') === 0) return; if (!o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 20) return;
    let ch = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (o.parent && o.parent !== W3D.root) p.applyMatrix4(o.parent.matrixWorld);
      if (boxes.some(b => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3])) { o.setMatrixAt(i, zero); ch++; } }
    if (ch) o.instanceMatrix.needsUpdate = true; }); }

/* ---------- loop ---------- */
let seenTw = null, lt = 0, rl = 0;
function poll() {
  if (!window.W3D_READY || !W3D.root || typeof THREE === 'undefined') return; T = THREE;
  /* Dec 6 2026 (load speed): the tower is looked up once (a whole-scene search twice a second before), again only if it was removed */
  let t = (tw && tw.parent) ? tw : null; if (!t) { const now = performance.now(); if (now - (poll.lk || 0) < 4000) return; poll.lk = now; t = W3D.root.getObjectByName('jurv-starship-catch'); } if (!t) return;
  if (t !== tw) { tw = t; R = null; G2 = GP = null; REC.fl.length = REC.wl.length = 0; }
  if (!R && !building) { if (!window.FP_STARSHIP_FORCE) { const sc = document.querySelector('a-scene'), cm = sc && sc.camera; if (!cm) return; const cp = cm.getWorldPosition(new THREE.Vector3()), tp = t.getWorldPosition(new THREE.Vector3()); if (Math.hypot(cp.x - tp.x, cp.z - tp.z) > 3000) return; } build(); }   /* Dec 6 2026: only near the tower */
  if (!R) return;
  // hide the museum's old static ship (we fly our own)
  tw.children.forEach(c => { if (c.name === 'jurv-starship' || c.name === 'jurv-starship-tiles') c.visible = false; });
  if (++rl % 6 === 0 && rl < 600) { relevel(); }
  placeProxies(); drawConsole(false);
}
(function attach() { if (typeof AFRAME === 'undefined' || !document.querySelector('a-scene')) return setTimeout(attach, 300);
  setInterval(poll, 500);
  AFRAME.registerSystem('fp-starship', {tick: function () { if (!R || !tw || !tw.parent) return; if (tw.visible === false || tw.parent.visible === false) return; try { tickFrame(performance.now()); } catch (e) { if (!S.err) { S.err = 1; console.warn('starship tick', e && e.stack || e); } } }});
  // ?spot=starship-launch / starship-pad / launch-starship also land at the viewing spot (the museum module handles starship + starship-catch)
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (/^(starship-launch|starship-pad|launch-starship|starship-catcher|rocket-catch)$/.test(sp)) window.FP_STARSHIP_FORCE = 1;
  if (/^(starship-launch|starship-pad|launch-starship|starship-catcher|rocket-catch)$/.test(sp)) (function w(n) { if (n > 600) return; if (!(window.W3D_READY && W3D.spots && W3D.spots['starship-catch'] && !(W3D.arrival && W3D.arrival.active))) return setTimeout(() => w(n + 1), 300); setTimeout(() => W3D.spots['starship-catch'](), 900); })(0);
})();
// the museum's spot lands you on the plaza; tilt the view up so the whole stack is in frame (desktop only: in a headset you just look up)
(function wrapSpot() { if (!W3D.spots || !W3D.spots['starship-catch']) return setTimeout(wrapSpot, 300); const o = W3D.spots['starship-catch']; if (o.__ss) return;
  const f = function () { window.FP_STARSHIP_FORCE = 1; const r = o.apply(this, arguments); [1500, 4600].forEach(d => setTimeout(() => { try { const sc = document.querySelector('a-scene'), cam = document.querySelector('[camera]'), lc = cam && cam.components['look-controls']; if (lc && !sc.is('vr-mode')) lc.pitchObject.rotation.x = 0.5; } catch (e) {} }, d));
    setTimeout(() => { try { const rg = document.querySelector('#rig'), p = rg && rg.object3D.position; if (R && p && Math.hypot(p.x - (TX + VD.x), p.z - (TZ + VD.z)) < 6) W3D.teleportTo(TX + VD.x, y3 + DK + 0.05, TZ + VD.z, VD.yaw); } catch (e) {} }, 4900); return r; }; f.__ss = 1; W3D.spots['starship-catch'] = f; })();
window.FP_STARSHIP0 = 1;
window.FP_STARSHIP = {state: () => ({mode: S.mode, t: S.mode === 'running' ? +simT().toFixed(2) : 0, built: !!R, bo: R && {x: BO.x, y: +BO.y.toFixed(1), thr: +BO.thr.toFixed(2)}, sp: R && {x: SP.x, y: +SP.y.toFixed(1), thr: +SP.thr.toFixed(2)}, armsA: armsA && armsA.open, armsB: armsB && armsB.open, audio: AC ? AC.state : 'none', gain: AU && AU.master.gain.value, particles: parts ? Array.prototype.filter.call(parts.aA, a => a > 0.01).length : 0, err: S.err}),
  launch: () => onLaunch(), reset: () => onReset(), seek: s => { S.seek = s; }, hold: t => { S.hold = t == null ? null : t; if (t == null) { S.t0 = performance.now(); S.seek = S.holdAt || 0; } else S.holdAt = t; }, build: () => { try { poll(); } catch (e) {} }, root: () => R, spotView: {x: VD.x, z: VD.z, yaw: VD.yaw}};
})();
