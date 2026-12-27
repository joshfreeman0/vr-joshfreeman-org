/* RAYNHAM JUSTICE: the Watch House and the Courthouse on Justice Plaza - public, all-ages (G-rated), civic and educational worldbuilding.
   FICTIONAL civic buildings, labels only: no real people, no addresses. Raynham Watch (Vigiles Stagni): front desk, civic booking desk, the Prefect of the Watch,
   two patrol cars. Courthouse: Watch Court (first hearings, small cases) and Raynham Court with three Praetors, a jury box, a public gallery and lictors with fasces.
   House rule shown on the civic signs: HOLDING BAIL $50,000 applies to the temporary holding cell only; PRISON: NO BAIL.
   Where: a level civic plaza in an open field east of Raynham Town Hall (world frame x = (lon + 71.06797287) * 82938.78, z = (41.92865815 - lat) * 111071.94). Buildings face +z (south) in the plaza frame;
   the plaza sits on a stepped stone terrace that follows the ground (G.where has the exact numbers).
   Links / toggles: ?spot=justice (plaza), ?spot=watchhouse, ?spot=courthouse, ?spot=justicewalk. ?justice=0 turns all of it off. Menus: wrist menu "Raynham & Taunton" and the Go-to list (FP_JUSTICE_MENU). Add-on only. */
(function () {
'use strict';
const QS = new URLSearchParams(location.search);
if (QS.get('justice') === '0') return;
const W3D = window.W3D = window.W3D || {};
const NAV = '#002868', RED = '#BF0A30', WHT = '#ffffff', GLD = '#C9A227', DGLD = '#8a6d12', CREAM = '#e9e4d4', STONE = '#d9d4c6', WOOD = '#6b4a2f', LWOOD = '#a9825a', DARK = '#26292c', SKIN = '#d8b48a';
const GLASS = {c: '#9cc6e0', o: 0.25}, LAMP = {c: '#fff3c4', e: '#fff3c4'}, GLOW = {c: '#ffd36a', e: '#ffcf5a'};
const WH = {x: 130, z: -2}, CH = {x: 100, z: -4.5}, PLAZA_Z = 11.2, CENTRE = {x: 110, z: 3};
const G = {grp: null, shown: false, err: '', built: false, tris: 0, meshes: 0};
const hud = t => { if (window.JFVR && JFVR.hud) JFVR.hud(t); else if (W3D.toast) W3D.toast(t, 2800); };
/* ---------- tiny batcher: every box/cylinder goes into one merged mesh per material (Quest-friendly) ---------- */
let D, BATCH, MATS, TEXM;
function mat(spec) { const o = typeof spec === 'string' ? {c: spec} : spec, k = JSON.stringify(o); let m = MATS.get(k); if (!m) { const tr = o.o !== undefined && o.o < 1; m = new THREE.MeshLambertMaterial({color: o.c, emissive: o.e || '#000000', transparent: tr, opacity: tr ? o.o : 1, side: tr ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !tr}); MATS.set(k, m); } return m; }
function addGeo(geo, spec, m4) { const k = JSON.stringify(spec); let b = BATCH.get(k); if (!b) { b = {spec, pos: [], nor: []}; BATCH.set(k, b); } const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m4); b.pos.push(g.attributes.position.array); b.nor.push(g.attributes.normal.array); G.tris += g.attributes.position.count / 3; geo.dispose(); if (g !== geo) g.dispose(); }
function flush() { for (const b of BATCH.values()) { let n = 0; b.pos.forEach(a => n += a.length); const P = new Float32Array(n), N = new Float32Array(n); let o = 0; b.pos.forEach((a, i) => { P.set(a, o); N.set(b.nor[i], o); o += a.length; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere(); const me = new THREE.Mesh(g, mat(b.spec)); me.frustumCulled = true; D.add(me); G.meshes++; } BATCH.clear(); }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const fit = (g, txt, maxW, px, fam) => { let s = px; do { g.font = fam.replace('{px}', Math.round(s)); s -= 3; } while (g.measureText(txt).width > maxW && s > 12); };
const SERIF = 'bold {px}px Georgia, "Times New Roman", serif';
function ctx(ox, oy, oz, ry) {
  const base = new THREE.Matrix4().compose(new THREE.Vector3(ox, oy, oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(1, 1, 1));
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const M = (x, y, z, rx, ry2, rz, sx, sy, sz) => { tmp.compose(v.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry2 || 0, rz || 0)), s.set(sx || 1, sy || 1, sz || 1)); return new THREE.Matrix4().multiplyMatrices(base, tmp); };
  const c = {
    B(w, h, d, col, x, y, z, ry, rz, rx) { addGeo(new THREE.BoxGeometry(w, h, d), col, M(x, y, z, rx, ry, rz)); },
    Cy(rt, rb, h, col, x, y, z, seg, rx, rz) { addGeo(new THREE.CylinderGeometry(rt, rb, h, seg || 12), col, M(x, y, z, rx, 0, rz)); },
    Sp(r, col, x, y, z, sx, sy, sz) { addGeo(new THREE.SphereGeometry(r, 10, 8), col, M(x, y, z, 0, 0, 0, sx, sy, sz)); },
    X(geo, col, x, y, z, ry) { addGeo(geo, col, M(x, y, z, 0, ry || 0, 0)); },
    P(w, h, tex, x, y, z, ry, rx) { let mm = TEXM.get(tex.uuid); if (!mm) { mm = new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide, toneMapped: false, transparent: true, alphaTest: 0.06}); TEXM.set(tex.uuid, mm); } const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mm); me.applyMatrix4(M(x, y, z, rx, ry, 0)); D.add(me); G.meshes++; return me; },
    PD(w, h, tex, x, y, z, ry) { const r = ry || 0, dx = Math.sin(r) * 0.012, dz = Math.cos(r) * 0.012; c.P(w, h, tex, x + dx, y, z + dz, r); c.P(w, h, tex, x - dx, y, z - dz, r + Math.PI); },
    sub(x, y, z, r) { const m = M(x, y, z, 0, r || 0, 0), p = new THREE.Vector3(), qq = new THREE.Quaternion(), ss = new THREE.Vector3(); m.decompose(p, qq, ss); const eu = new THREE.Euler().setFromQuaternion(qq, 'YXZ'); return ctx(p.x, p.y, p.z, eu.y); }
  };
  return c;
}
function wallX(c, x0, x1, z, t, y0, y1, col, holes) { const cuts = [x0, x1]; holes.forEach(h => cuts.push(h.a, h.b)); cuts.sort((a, b) => a - b); const u = []; cuts.forEach(v => { if (v >= x0 - 1e-6 && v <= x1 + 1e-6 && (!u.length || v > u[u.length - 1] + 1e-6)) u.push(v); });
  for (let i = 0; i < u.length - 1; i++) { const p = u[i], q = u[i + 1], w = q - p, cx = (p + q) / 2, h = holes.find(k => k.a <= p + 1e-6 && k.b >= q - 1e-6);
    if (h) { if (h.lo > y0 + 1e-6) c.B(w, h.lo - y0, t, col, cx, (y0 + h.lo) / 2, z); if (h.hi < y1 - 1e-6) c.B(w, y1 - h.hi, t, col, cx, (h.hi + y1) / 2, z); } else c.B(w, y1 - y0, t, col, cx, (y0 + y1) / 2, z); } }
function wallZ(c, z0, z1, x, t, y0, y1, col, holes) { const cuts = [z0, z1]; holes.forEach(h => cuts.push(h.a, h.b)); cuts.sort((a, b) => a - b); const u = []; cuts.forEach(v => { if (v >= z0 - 1e-6 && v <= z1 + 1e-6 && (!u.length || v > u[u.length - 1] + 1e-6)) u.push(v); });
  for (let i = 0; i < u.length - 1; i++) { const p = u[i], q = u[i + 1], d = q - p, cz = (p + q) / 2, h = holes.find(k => k.a <= p + 1e-6 && k.b >= q - 1e-6);
    if (h) { if (h.lo > y0 + 1e-6) c.B(t, h.lo - y0, d, col, x, (y0 + h.lo) / 2, cz); if (h.hi < y1 - 1e-6) c.B(t, y1 - h.hi, d, col, x, (h.hi + y1) / 2, cz); } else c.B(t, y1 - y0, d, col, x, (y0 + y1) / 2, cz); } }
/* ---------- textures (labels only) ---------- */
function sgn(w, h, bg, bd, lines) { return canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (bd) { g.strokeStyle = bd; g.lineWidth = Math.round(H * 0.07); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth); } g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((L, i) => { g.fillStyle = L.c; fit(g, L.t, W * (L.w || 0.86), L.px || H * 0.5 / lines.length * 1.5, L.f || SERIF); g.fillText(L.t, W / 2 + (L.dx || 0), H * (L.y !== undefined ? L.y : (i + 0.5) / lines.length)); }); }); }
function arcText(g, txt, r, mid, flip, px) { g.save(); g.font = 'bold ' + px + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const ws = [...txt].map(ch => g.measureText(ch).width + px * 0.08), tot = ws.reduce((a, b) => a + b, 0); let a = mid + (flip ? tot / r / 2 : -tot / r / 2);
  [...txt].forEach((ch, i) => { const aw = ws[i] / r; a += flip ? -aw / 2 : aw / 2; g.save(); g.rotate(a); g.translate(0, flip ? r : -r); if (flip) g.rotate(Math.PI); g.fillText(ch, 0, 0); g.restore(); a += flip ? -aw / 2 : aw / 2; }); g.restore(); }
function star(g, R, r, n, fill, stroke, lw) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function badgeTex(S) { return canvasTex(S, S, (g, W) => { const u = W / 512; g.translate(W / 2, W / 2); star(g, 250 * u, 150 * u, 8, GLD, DGLD, 7 * u); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; g.beginPath(); g.arc(Math.cos(a) * 246 * u, Math.sin(a) * 246 * u, 9 * u, 0, 7); g.fillStyle = '#e8c85a'; g.fill(); }
  g.beginPath(); g.arc(0, 0, 178 * u, 0, 7); g.fillStyle = NAV; g.fill(); g.lineWidth = 34 * u; g.strokeStyle = RED; g.beginPath(); g.arc(0, 0, 160 * u, 0, 7); g.stroke(); g.lineWidth = 4 * u; g.strokeStyle = WHT; g.beginPath(); g.arc(0, 0, 178 * u, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 142 * u, 0, 7); g.stroke();
  g.fillStyle = WHT; arcText(g, 'RAYNHAM WATCH', 160 * u, 0, false, 25 * u); arcText(g, 'VIGILES', 160 * u, Math.PI, true, 25 * u);
  g.strokeStyle = GLD; g.fillStyle = GLD; g.lineWidth = 6 * u; g.beginPath(); g.arc(0, -78 * u, 9 * u, Math.PI, 0); g.stroke(); g.fillRect(-18 * u, -70 * u, 36 * u, 6 * u); g.beginPath(); g.moveTo(-20 * u, -64 * u); g.lineTo(0, -88 * u); g.lineTo(20 * u, -64 * u); g.closePath(); g.fill(); g.strokeRect(-16 * u, -62 * u, 32 * u, 40 * u); g.fillStyle = '#ffe28a'; g.fillRect(-12 * u, -58 * u, 24 * u, 32 * u); g.fillStyle = GLD; g.fillRect(-20 * u, -22 * u, 40 * u, 7 * u);
  g.strokeStyle = '#9ec79a'; g.lineWidth = 4 * u; for (const x of [-70, -55, -42, 44, 58, 72]) { g.beginPath(); g.moveTo(x * u, 118 * u); g.lineTo((x + (x < 0 ? -6 : 6)) * u, 40 * u); g.stroke(); }
  g.strokeStyle = WHT; g.fillStyle = WHT; g.lineWidth = 6 * u; g.beginPath(); g.ellipse(-6 * u, 54 * u, 26 * u, 14 * u, -0.25, 0, 7); g.fill(); g.beginPath(); g.moveTo(14 * u, 48 * u); g.bezierCurveTo(34 * u, 30 * u, 24 * u, 12 * u, 36 * u, 6 * u); g.stroke(); g.fillStyle = GLD; g.beginPath(); g.moveTo(36 * u, 2 * u); g.lineTo(56 * u, 8 * u); g.lineTo(38 * u, 12 * u); g.fill(); g.strokeStyle = '#d7d2c4'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(-8 * u, 66 * u); g.lineTo(-10 * u, 108 * u); g.moveTo(2 * u, 66 * u); g.lineTo(4 * u, 108 * u); g.stroke(); }); }
function fascesIcon(g, x, y, s) { g.save(); g.translate(x, y); g.strokeStyle = '#6b4a2f'; g.lineWidth = s * 0.05; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * s * 0.05, -s * 0.38); g.lineTo(i * s * 0.05, s * 0.4); g.stroke(); } g.fillStyle = GLD; for (const yy of [-0.25, 0, 0.25]) g.fillRect(-s * 0.2, yy * s - s * 0.02, s * 0.4, s * 0.05); g.fillStyle = '#dfe3e8'; g.beginPath(); g.moveTo(s * 0.04, -s * 0.34); g.quadraticCurveTo(s * 0.38, -s * 0.46, s * 0.34, -s * 0.12); g.quadraticCurveTo(s * 0.18, -s * 0.2, s * 0.04, -s * 0.12); g.fill(); g.restore(); }
function sealTex(S, top, bot) { return canvasTex(S, S, (g, W) => { const u = W / 512; g.translate(W / 2, W / 2); g.beginPath(); g.arc(0, 0, 250 * u, 0, 7); g.fillStyle = GLD; g.fill(); g.beginPath(); g.arc(0, 0, 214 * u, 0, 7); g.fillStyle = NAV; g.fill(); g.lineWidth = 6 * u; g.strokeStyle = '#f3e3a0'; g.stroke(); g.beginPath(); g.arc(0, 0, 150 * u, 0, 7); g.stroke(); g.fillStyle = '#f3e3a0'; arcText(g, top, 182 * u, 0, false, 34 * u); if (bot) arcText(g, bot, 182 * u, Math.PI, true, 30 * u); fascesIcon(g, 0, 0, 280 * u); }); }
function usFlagTex() { return canvasTex(512, 320, (g, W, H) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? WHT : RED; g.fillRect(0, i * H / 13, W, H / 13 + 1); } g.fillStyle = NAV; g.fillRect(0, 0, W * 0.4, H * 7 / 13); g.fillStyle = WHT; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(W * 0.4 * (c + 0.7) / 6.4, H * 7 / 13 * (r + 0.7) / 5.4, 5, 0, 7); g.fill(); } }); }
function pondFlagTex() { return canvasTex(512, 320, (g, W, H) => { g.fillStyle = NAV; g.fillRect(0, 0, W, H); g.strokeStyle = GLD; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); g.fillStyle = RED; g.fillRect(0, H * 0.82, W, H * 0.06); g.translate(W / 2, H * 0.42); star(g, 110, 66, 8, GLD, DGLD, 4); g.fillStyle = NAV; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); fascesIcon(g, 0, 0, 90); }); }
function checkTex() { return canvasTex(256, 64, (g, W, H) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? RED : GLD; g.fillRect(i * 16, 0, 16, 32); g.fillStyle = i % 2 ? GLD : RED; g.fillRect(i * 16, 32, 16, 32); } }); }
function heightTex() { return canvasTex(256, 512, (g, W, H) => { g.fillStyle = '#f3efe2'; g.fillRect(0, 0, W, H); g.strokeStyle = NAV; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = NAV; g.font = 'bold 22px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const y = 40 + i * 38; g.fillRect(20, y, i % 2 ? 60 : 100, 4); g.fillText((6.5 - i * 0.25).toFixed(2).replace('.00', "'0").replace('.5', "'6").replace('.25', "'3").replace('.75', "'9") + '', 120, y); } }); }
/* ---------- people (anonymous, labels only) ---------- */
function person(c, x, y, z, ry, kind, sit) { const p = c.sub(x, y, z, ry), robe = kind === 'praetor', lic = kind === 'lictor', wat = kind === 'watch';
  const body = robe ? '#15151a' : lic ? NAV : wat ? NAV : NAV, top = sit ? 0 : 0;
  if (!sit) { p.Cy(0.075, 0.07, 0.8, wat ? NAV : SKIN, -0.1, 0.4, 0, 8); p.Cy(0.075, 0.07, 0.8, wat ? NAV : SKIN, 0.1, 0.4, 0, 8); p.B(0.1, 0.06, 0.2, DARK, -0.1, 0.03, 0.04); p.B(0.1, 0.06, 0.2, DARK, 0.1, 0.03, 0.04); if (wat) { p.B(0.02, 0.8, 0.02, RED, -0.175, 0.4, 0); p.B(0.02, 0.8, 0.02, RED, 0.175, 0.4, 0); } }
  const yb = sit ? 0 : 0.78;
  p.Cy(0.2, robe ? 0.34 : 0.27, robe ? 0.95 : 0.78, body, 0, yb + (robe ? 0.42 : 0.4), 0, 12);
  if (lic) { p.Cy(0.275, 0.275, 0.07, RED, 0, yb + 0.05, 0, 12); p.Cy(0.215, 0.215, 0.07, GLD, 0, yb + 0.42, 0, 12); }
  if (wat) { p.B(0.16, 0.5, 0.05, WHT, 0, yb + 0.58, 0.18); for (const k of [0, 1, 2]) p.Sp(0.02, GLD, 0, yb + 0.7 - k * 0.12, 0.215); p.Cy(0.21, 0.21, 0.07, GLD, 0, yb + 0.33, 0, 12); }
  if (robe) { p.B(0.12, 0.85, 0.06, RED, -0.12, yb + 0.5, 0.2); p.B(0.12, 0.85, 0.06, RED, 0.12, yb + 0.5, 0.2); p.Sp(0.04, GLD, 0, yb + 0.9, 0.22); }
  const hy = yb + (robe ? 1.07 : 0.93); p.Cy(0.045, 0.05, 0.1, SKIN, 0, hy - 0.05, 0, 8); p.Sp(0.115, SKIN, 0, hy + 0.1, 0, 1, 1.15, 1); p.Sp(0.12, '#3b2a1c', 0, hy + 0.17, -0.015, 1, 0.8, 1); p.Sp(0.015, DARK, -0.04, hy + 0.12, 0.105); p.Sp(0.015, DARK, 0.04, hy + 0.12, 0.105);
  if (wat) { p.Cy(0.14, 0.15, 0.08, NAV, 0, hy + 0.25, 0, 12); p.Cy(0.152, 0.152, 0.035, GLD, 0, hy + 0.23, 0, 12); p.B(0.2, 0.025, 0.12, DARK, 0, hy + 0.21, 0.13); }
  p.B(0.09, 0.62, 0.11, body, -0.27, yb + 0.35, 0.02); const rx = lic ? 0.3 : 0.27; p.B(0.09, 0.62, 0.11, body, rx, yb + 0.35, lic ? 0.1 : 0.02, 0, lic ? -0.1 : 0);
  p.Sp(0.05, SKIN, -0.27, yb + 0.04, 0.02); p.Sp(0.05, SKIN, rx + (lic ? 0.03 : 0), yb + 0.04, lic ? 0.15 : 0.02);
  if (lic) { const fx = 0.34, fz = 0.16; p.Cy(0.07, 0.07, 1.55, '#7a5330', fx, 0.9, fz, 10); for (const yy of [0.35, 0.8, 1.25]) p.Cy(0.085, 0.085, 0.07, GLD, fx, yy, fz, 10); p.B(0.03, 0.26, 0.3, '#cfd5db', fx, 1.55, fz + 0.05); p.Cy(0.02, 0.02, 0.2, '#cfd5db', fx, 1.8, fz, 6); } }
/* ---------- the Watch House ---------- */
function watchHouse() { const c = ctx(WH.x, 0, WH.z), Y0 = 0.18, H = 3.6, YT = Y0 + H, WALL = CREAM;
  c.B(17.6, 0.18, 11.6, '#8d93a0', 0, 0.09, 0); c.B(16, 0.02, 10, '#d8d2c0', 0, Y0 + 0.01, 0);
  wallX(c, -8, 8, 4.85, 0.3, Y0, YT, WALL, [{a: -1.2, b: 1.2, lo: Y0, hi: Y0 + 2.7}, {a: -6.5, b: -3.5, lo: Y0 + 1.0, hi: Y0 + 2.6}, {a: 3.5, b: 6.5, lo: Y0 + 1.0, hi: Y0 + 2.6}]);
  wallX(c, -8, 8, -4.85, 0.3, Y0, YT, WALL, []); wallZ(c, -5, 5, -7.85, 0.3, Y0, YT, WALL, [{a: 0.5, b: 2.5, lo: Y0 + 1.0, hi: Y0 + 2.6}]); wallZ(c, -5, 5, 7.85, 0.3, Y0, YT, WALL, [{a: 0.5, b: 2.5, lo: Y0 + 1.0, hi: Y0 + 2.6}]);
  for (const [x0, x1] of [[-8, -1.2], [1.2, 8]]) c.B(x1 - x0, 0.9, 0.08, NAV, (x0 + x1) / 2, Y0 + 0.45, 5.04);
  c.B(16.2, 0.22, 0.08, RED, 0, YT - 0.4, 5.05); c.B(16.2, 0.05, 0.1, GLD, 0, YT - 0.52, 5.06); c.B(16.2, 0.05, 0.1, GLD, 0, YT - 0.28, 5.06);
  for (const x of [-4.95, 4.95]) { c.P(3, 1.6, glassTex(), x, Y0 + 1.8, 4.88); c.B(3.2, 0.1, 0.12, GLD, x, Y0 + 2.65, 4.92); c.B(3.2, 0.1, 0.12, GLD, x, Y0 + 0.95, 4.92); c.B(0.08, 1.7, 0.1, GLD, x, Y0 + 1.8, 4.92); }
  for (const z of [1.5]) for (const sx of [-7.85, 7.85]) { c.P(2, 1.6, glassTex(), sx, Y0 + 1.8, z, Math.PI / 2); }
  c.B(17.0, 0.3, 11.0, NAV, 0, YT + 0.15, 0); c.B(17.4, 0.2, 0.5, GLD, 0, YT + 0.05, 5.15); c.B(17.4, 0.2, 0.5, GLD, 0, YT + 0.05, -5.15); c.B(0.5, 0.2, 11.4, GLD, -8.7, YT + 0.05, 0); c.B(0.5, 0.2, 11.4, GLD, 8.7, YT + 0.05, 0);
  c.B(10.6, 1.5, 0.2, NAV, 0, YT + 1.05, 4.7); c.B(10.8, 0.1, 0.24, GLD, 0, YT + 1.85, 4.7); c.B(10.8, 0.1, 0.24, GLD, 0, YT + 0.35, 4.7);
  c.P(10.2, 1.3, sgn(1536, 192, NAV, null, [{t: 'RAYNHAM WATCH', c: GLD, y: 0.38, px: 104}, {t: 'VIGILES STAGNI', c: WHT, y: 0.8, px: 58}]), 0, YT + 1.05, 4.82);
  for (const x of [-5.9, 5.9]) c.P(1.2, 1.2, badgeTex(512), x, YT + 1.05, 4.83);
  const ceil = Y0 + H - 0.04; c.B(15.6, 0.08, 9.6, '#f4f1ea', 0, ceil, 0); for (const [x, z] of [[-4.5, -2], [-4.5, 2], [4.5, 2], [5, -2.5], [0, 3]]) c.B(1.4, 0.05, 0.3, LAMP, x, ceil - 0.06, z);
  /* entrance: steps, canopy, lanterns, door frame */
  c.B(3.6, 0.1, 1.2, '#cfc8b4', 0, 0.14, 5.9); c.B(3.2, 0.06, 0.7, '#cfc8b4', 0, 0.09, 6.45); c.B(3.4, 0.12, 2.0, NAV, 0, Y0 + 3.0, 5.9); c.B(3.5, 0.06, 2.1, GLD, 0, Y0 + 3.09, 5.9); for (const x of [-1.6, 1.6]) { c.B(0.14, 3.0, 0.14, NAV, x, Y0 + 1.5, 6.75); c.Cy(0.16, 0.16, 0.3, GLOW, x, Y0 + 2.7, 6.45, 8); c.Cy(0.02, 0.02, 0.3, GLD, x, Y0 + 2.9, 6.45, 6); }
  for (const x of [-1.3, 1.3]) c.B(0.1, 2.7, 0.14, GLD, x, Y0 + 1.35, 5.0); c.B(2.7, 0.1, 0.14, GLD, 0, Y0 + 2.75, 5.0); c.P(2.0, 0.34, sgn(512, 96, NAV, GLD, [{t: 'WATCH HOUSE', c: GLD, px: 48}]), 0, Y0 + 2.95, 5.02);
  /* front desk, desk-sergeant, signs */
  c.B(6.4, 1.05, 0.8, NAV, 0, Y0 + 0.525, 1.0); c.B(6.7, 0.08, 1.05, '#b8902a', 0, Y0 + 1.09, 1.0); c.B(6.4, 0.1, 0.03, RED, 0, Y0 + 0.62, 1.42); c.B(6.4, 0.05, 0.03, GLD, 0, Y0 + 0.52, 1.42); c.B(6.4, 0.05, 0.03, GLD, 0, Y0 + 0.72, 1.42);
  c.B(4.0, 0.8, 0.1, NAV, 0, YT - 0.95, 1.05); c.B(4.1, 0.06, 0.12, GLD, 0, YT - 0.52, 1.05); c.P(3.8, 0.7, sgn(768, 140, NAV, null, [{t: 'FRONT DESK', c: GLD, px: 84}]), 0, YT - 0.95, 1.12);
  c.B(0.5, 0.35, 0.4, DARK, -2, Y0 + 1.32, 0.9); c.B(0.46, 0.28, 0.02, {c: '#6fb7d8', e: '#2c6a88'}, -2, Y0 + 1.34, 1.11); c.Sp(0.09, GLD, 1.6, Y0 + 1.2, 1.2, 1, 0.6, 1); c.Cy(0.03, 0.03, 0.25, GLD, 2.4, Y0 + 1.25, 0.8, 8); c.Cy(0.12, 0.05, 0.12, LAMP, 2.4, Y0 + 1.42, 0.8, 8); c.B(0.4, 0.04, 0.3, '#f5f2e8', 0.4, Y0 + 1.14, 1.15);
  person(c, -0.4, Y0, 0.15, 0, 'watch'); c.B(0.6, 0.1, 0.5, NAV, -0.4, Y0 + 0.5, -0.5);
  c.P(2.2, 0.5, sgn(768, 170, '#f5f0df', NAV, [{t: 'Lost & Found', c: NAV, y: 0.35, px: 62}, {t: 'Ask at the desk', c: RED, y: 0.75, px: 40, f: 'italic {px}px Georgia, serif'}]), -6.1, Y0 + 2.3, 4.72, Math.PI);
  /* booking area (west back) */
  c.B(0.8, 1.0, 4.4, WOOD, -7.4, Y0 + 0.5, -2.0); c.B(0.95, 0.07, 4.55, '#b8902a', -7.4, Y0 + 1.03, -2.0); c.B(0.35, 0.05, 0.5, DARK, -7.3, Y0 + 1.09, -1.0); c.B(0.5, 0.02, 0.35, '#e7e4da', -7.3, Y0 + 1.07, -2.2);
  c.Cy(0.02, 0.02, 1.4, DARK, -4.0, Y0 + 0.7, -3.8, 6); c.B(0.28, 0.2, 0.2, DARK, -4.0, Y0 + 1.5, -3.8); c.Cy(0.06, 0.06, 0.04, '#8cc3e6', -4.0, Y0 + 1.5, -3.68, 8, Math.PI / 2);
  c.P(1.1, 2.2, heightTex(), -3.1, Y0 + 1.2, -4.69); c.P(2.6, 0.55, sgn(768, 160, NAV, GLD, [{t: 'CIVIC BOOKING DESK', c: GLD, px: 86}]), -5.6, YT - 0.7, -4.69);
  for (const z of [-0.5]) { c.B(2.2, 0.08, 0.5, WOOD, -4.2, Y0 + 0.5, z); for (const x of [-5.1, -3.3]) c.B(0.08, 0.5, 0.45, WOOD, x, Y0 + 0.25, z); }
  /* Prefect's office (east back) */
  wallZ(c, -5, 0, 2.0, 0.2, Y0, YT, WALL, [{a: -3.6, b: -2.4, lo: Y0, hi: Y0 + 2.4}]); wallX(c, 2.0, 8, -0.1, 0.2, Y0, YT, WALL, [{a: 3.6, b: 6.6, lo: Y0 + 1.0, hi: Y0 + 2.5}]); c.P(3, 1.5, glassTex(), 5.1, Y0 + 1.75, -0.1);
  c.P(1.5, 0.3, sgn(640, 128, NAV, GLD, [{t: 'PREFECT OF THE WATCH', c: GLD, px: 46}]), 1.88, Y0 + 2.7, -3.0, -Math.PI / 2); c.B(0.06, 2.5, 1.3, '#4a3320', 2.02, Y0 + 1.25, -3.0);
  c.B(2.2, 0.8, 1.0, '#4a3320', 5.4, Y0 + 0.4, -3.3); c.B(2.4, 0.06, 1.1, '#b8902a', 5.4, Y0 + 0.83, -3.3); c.P(0.9, 0.2, sgn(512, 112, NAV, GLD, [{t: 'PREFECT', c: GLD, px: 56}]), 5.4, Y0 + 1.0, -2.78); c.B(0.6, 0.5, 0.55, NAV, 5.4, Y0 + 0.5, -4.1); c.B(0.6, 0.8, 0.1, NAV, 5.4, Y0 + 1.0, -4.45);
  for (const x of [4.2, 6.6]) { c.B(0.5, 0.4, 0.5, '#5b3524', x, Y0 + 0.25, -1.6); c.B(0.5, 0.5, 0.08, '#5b3524', x, Y0 + 0.6, -1.35); }
  c.B(0.5, 2.2, 1.6, '#4a3320', 7.7, Y0 + 1.1, -3.4); for (const yy of [0.5, 1.0, 1.5, 2.0]) c.B(0.45, 0.04, 1.5, '#7a5a3c', 7.65, Y0 + yy, -3.4);
  c.P(1.0, 1.0, badgeTex(512), 5.4, Y0 + 2.4, -4.68); c.Cy(0.02, 0.02, 2.5, GLD, 3.1, Y0 + 1.25, -4.4, 6); c.P(0.9, 0.56, usFlagTex(), 3.1, Y0 + 2.2, -4.4, 0); c.Cy(0.02, 0.02, 2.5, GLD, 7.3, Y0 + 1.25, -4.4, 6); c.P(0.9, 0.56, pondFlagTex(), 7.3, Y0 + 2.2, -4.4, 0);
  /* waiting bench + notices */
  c.B(2.6, 0.1, 0.5, WOOD, 5.2, Y0 + 0.5, 3.4); c.B(2.6, 0.5, 0.08, WOOD, 5.2, Y0 + 0.8, 3.7); for (const x of [4.0, 6.4]) c.B(0.08, 0.5, 0.45, DARK, x, Y0 + 0.25, 3.4);
  c.B(2.6, 1.3, 0.08, '#3f6e4a', 7.7, Y0 + 1.7, 3.3, Math.PI / 2); c.P(2.3, 1.1, sgn(768, 380, '#e9e4d4', WOOD, [{t: 'WATCH NOTICES', c: NAV, y: 0.2, px: 54}, {t: 'Holding Cell Bail: $50,000', c: RED, y: 0.5, px: 44}, {t: 'Prison: NO BAIL', c: NAV, y: 0.8, px: 48, f: 'bold {px}px Georgia, serif'}]), 7.7, Y0 + 1.7, 3.3, -Math.PI / 2);
  /* yard: badge sign post, lantern posts, patrol cars, flagpole */
  c.B(0.16, 3.4, 0.16, NAV, -11.2, 1.7, 8.3); c.B(0.16, 3.4, 0.16, NAV, -9.0, 1.7, 8.3); c.B(3.1, 2.7, 0.14, NAV, -10.1, 2.5, 8.3); c.B(3.25, 0.1, 0.2, GLD, -10.1, 3.88, 8.3); c.PD(2.5, 2.5, badgeTex(512), -10.1, 2.55, 8.3, 0);
  c.B(0.12, 6, 0.12, '#cfd5db', 10.4, 3, 7.4); c.P(1.5, 0.95, pondFlagTex(), 11.2, 5.4, 7.4, 0); c.P(1.5, 0.95, pondFlagTex(), 11.2, 5.4, 7.4, Math.PI);
  for (const x of [-3.2, 3.2]) { c.B(0.1, 2.4, 0.1, NAV, x, 1.2, 10.7); c.Cy(0.17, 0.17, 0.34, GLOW, x, 2.55, 10.7, 8); c.Cy(0.0, 0.2, 0.2, GLD, x, 2.82, 10.7, 8); }
  car(c, -6.0, 8.3, 0); car(c, 6.2, 8.3, Math.PI);
 }
function glassTex() { if (!glassTex.t) glassTex.t = canvasTex(64, 64, (g, W, H) => { g.fillStyle = 'rgba(160,205,232,0.28)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, H - 6); g.lineTo(W - 6, 6); g.stroke(); }); return glassTex.t; }
let CARTEX; function car(c, x, z, ry) { const k = c.sub(x, 0, z, ry), L = 4.5; k.B(L, 0.65, 1.9, NAV, 0, 0.7, 0); k.B(L + 0.02, 0.14, 1.92, GLD, 0, 0.72, 0); k.B(L + 0.02, 0.08, 1.92, RED, 0, 0.58, 0); k.B(2.5, 0.62, 1.74, WHT, -0.25, 1.33, 0); k.B(2.52, 0.4, 1.76, {c: '#1d2a3a', o: 0.85}, -0.25, 1.38, 0); k.B(1.3, 0.12, 1.78, WHT, -0.25, 1.68, 0);
  k.B(0.9, 0.14, 0.42, RED, -0.25, 1.82, 0.34); k.B(0.9, 0.14, 0.42, {c: '#2a5bd0', e: '#10306f'}, -0.25, 1.82, -0.34); k.B(0.06, 0.2, 1.6, DARK, 2.2, 0.55, 0);
  for (const sx of [-1.5, 1.45]) for (const sz of [-0.95, 0.95]) { k.Cy(0.36, 0.36, 0.28, DARK, sx, 0.36, sz, 14, Math.PI / 2); k.Cy(0.2, 0.2, 0.3, '#c9ccd2', sx, 0.36, sz, 10, Math.PI / 2); }
  for (const sz of [-0.6, 0.6]) { k.B(0.05, 0.16, 0.34, LAMP, L / 2 + 0.01, 0.78, sz); k.B(0.05, 0.14, 0.3, {c: RED, e: '#7a0a1c'}, -L / 2 - 0.01, 0.8, sz); }
  if (!CARTEX) CARTEX = sgn(512, 160, NAV, null, [{t: 'WATCH', c: GLD, px: 92, y: 0.5}]); k.P(1.5, 0.42, CARTEX, 0.5, 0.78, 0.96, 0); k.P(1.5, 0.42, CARTEX, -0.5, 0.78, -0.96, Math.PI); }
/* ---------- courtrooms ---------- */
function chair(c, x, y, z, ry, col, big) { const k = c.sub(x, y, z, ry || 0); k.B(0.6, 0.1, 0.55, col, 0, 0.5, 0); k.B(0.6, big ? 1.5 : 0.8, 0.1, col, 0, big ? 1.2 : 0.9, -0.27); if (big) k.B(0.66, 0.1, 0.14, GLD, 0, 1.97, -0.27); for (const sx of [-0.25, 0.25]) for (const sz of [-0.22, 0.22]) k.B(0.06, 0.5, 0.06, DARK, sx, 0.25, sz); }
function table(c, x, y, z, w, col) { c.B(w, 0.08, 0.9, '#b8902a', x, y + 0.82, z); c.B(w - 0.1, 0.7, 0.8, col, x, y + 0.42, z); c.B(w - 0.1, 0.06, 0.82, GLD, x, y + 0.6, z); }
function bench3(c, x, y, z, w) { c.B(w, 0.09, 0.5, WOOD, x, y + 0.5, z); c.B(w, 0.6, 0.08, WOOD, x, y + 0.8, z + 0.28); for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) c.B(0.08, 0.5, 0.45, DARK, x + dx, y + 0.25, z); }
function court(c, cx, y, o) { const f = y, big = o.seats === 3, bw = big ? 7.4 : 4.6, dh = big ? 0.9 : 0.7, wd = 10;
  c.B(wd - 0.5, 0.02, 11.8, '#a9825a', cx, f + 0.03, -2); for (let i = 0; i < 6; i++) c.B(wd - 0.5, 0.012, 0.05, '#7d5c3a', cx, f + 0.045, -7 + i * 2);
  c.B(wd - 0.4, 1.2, 0.12, NAV, cx, f + 0.6, -7.7); c.B(wd - 0.4, 0.1, 0.16, GLD, cx, f + 1.25, -7.7); wallZ(c, -8, 4, cx - wd / 2 + 0.05, 0.1, f, f + 1.2, NAV, []); wallZ(c, -8, 4, cx + wd / 2 - 0.05, 0.1, f, f + 1.2, NAV, []);
  c.B(bw + 1.2, dh, 2.9, '#7b5a3a', cx, f + dh / 2, -6.35); c.B(bw + 1.3, 0.06, 3.0, GLD, cx, f + dh, -6.35); c.B(bw, 1.1, 0.5, NAV, cx, f + dh + 0.55, -5.2); c.B(bw + 0.2, 0.1, 0.8, GLD, cx, f + dh + 1.15, -5.25); c.B(bw, 0.07, 0.04, GLD, cx, f + dh + 0.75, -4.94); c.B(bw, 0.07, 0.04, RED, cx, f + dh + 0.6, -4.94);
  const xs = big ? [-2.3, 0, 2.3] : [0]; xs.forEach((dx, i) => { chair(c, cx + dx, f + dh, -6.3, 0, NAV, true); person(c, cx + dx, f + dh + 0.52, -6.25, 0, 'praetor', true); const lab = big ? (i === 1 ? 'PRAETOR URBANUS' : 'PRAETOR') : 'MAGISTRATE OF THE WATCH'; c.P(big ? 1.6 : 2.8, 0.32, sgn(640, 128, NAV, GLD, [{t: lab, c: GLD, px: big ? 52 : 46}]), cx + dx, f + dh + 0.95, -4.91); });
  c.P(2.6, 2.6, sealTex(512, o.seal, 'IUSTITIA'), cx, f + 4.4, -7.73); for (const s of [-1, 1]) { const fx = cx + s * (wd / 2 - 1.1); c.Cy(0.03, 0.03, 3.4, GLD, fx, f + 1.7, -7.2, 6); c.Sp(0.06, GLD, fx, f + 3.45, -7.2); c.P(1.2, 0.76, s < 0 ? usFlagTex() : pondFlagTex(), fx + s * -0.62, f + 3.0, -7.2, 0); }
  c.B(1.2, 1.0, 1.2, WOOD, cx - bw / 2 - 1.1, f + 0.5, -4.0); c.B(1.3, 0.08, 1.3, GLD, cx - bw / 2 - 1.1, f + 1.04, -4.0); c.P(1.1, 0.25, sgn(384, 96, NAV, GLD, [{t: 'WITNESS', c: GLD, px: 46}]), cx - bw / 2 - 1.1, f + 0.75, -3.38);
  c.B(1.4, 0.8, 0.7, WOOD, cx + bw / 2 + 0.2, f + 0.4, -3.5); c.P(0.9, 0.2, sgn(384, 96, NAV, GLD, [{t: 'CLERK', c: GLD, px: 50}]), cx + bw / 2 + 0.2, f + 0.55, -3.14);
  const tw = big ? 2.9 : 2.4, tx = big ? 2.9 : 2.4; table(c, cx - tx, f, -1.0, tw, NAV); table(c, cx + tx, f, -1.0, tw, NAV);
  for (const [s, t1, t2] of [[-1, 'PROSECUTION', big ? 'Advocate of the Pond' : 'Accusator'], [1, 'DEFENSE', "Public Defender's Office"]]) { c.P(tw - 0.4, 0.32, sgn(640, 150, '#f5f0df', NAV, [{t: t1, c: NAV, y: 0.32, px: 62}, {t: t2, c: RED, y: 0.74, px: 34, f: 'italic {px}px Georgia, serif'}]), cx + s * tx, f + 1.0, -0.55); for (const dx of [-0.6, 0.6]) chair(c, cx + s * tx + dx, f, 0.1, Math.PI, WOOD, false); }
  const by = f + 0.02; c.B(wd - 1.6, 0.1, 0.08, GLD, cx - 0.0, by + 0.95, 1.2); for (let i = 0; i <= 14; i++) { const x = cx - (wd - 1.6) / 2 + i * (wd - 1.6) / 14; if (Math.abs(x - cx) < 0.6) continue; c.B(0.05, 0.9, 0.05, GLD, x, by + 0.47, 1.2); } for (const s of [-1, 1]) c.B(0.1, 1.0, 0.1, NAV, cx + s * 0.6, by + 0.5, 1.2); c.B(wd - 1.6, 0.06, 0.1, NAV, cx, by + 0.03, 1.2);
  for (const z of [2.0, 3.2]) { bench3(c, cx - 2.4, f, z, 3.0); bench3(c, cx + 2.4, f, z, 3.0); }
  if (big) { c.B(0.12, 1.0, 3.2, WOOD, cx + wd / 2 - 1.3, f + 0.5, -1.7); c.B(1.2, 0.5, 3.2, '#6a4a30', cx + wd / 2 - 0.65, f + 0.25, -1.7); for (let i = 0; i < 7; i++) { const r = i < 4 ? 0 : 1, k = i < 4 ? i : i - 4; chair(c, cx + wd / 2 - 0.6 - r * 0.0, f + (r ? 0.2 : 0.0), -2.9 + k * 0.7 + (r ? 0.3 : 0), -Math.PI / 2, NAV, false); } c.P(1.6, 0.3, sgn(512, 96, NAV, GLD, [{t: 'JURY BOX (7)', c: GLD, px: 46}]), cx + wd / 2 - 1.3, f + 1.2, -1.7, -Math.PI / 2);
    person(c, cx - bw / 2 - 1.3, f, -2.7, 0.2, 'lictor'); person(c, cx + bw / 2 + 1.4, f, -2.7, -0.2, 'lictor'); }
  else { person(c, cx - 3.4, f, -3.2, 0.3, 'lictor'); person(c, cx + 3.4, f, -3.2, -0.3, 'lictor'); }
  c.B(wd - 0.3, 0.12, 12, '#efe9da', cx, f + 7.4, -2); for (let i = 0; i < 4; i++) { c.B(wd - 0.3, 0.3, 0.3, NAV, cx, f + 7.25, -6.5 + i * 3.2); c.B(wd - 0.3, 0.06, 0.34, GLD, cx, f + 7.08, -6.5 + i * 3.2); }
  for (const z of [-4.5, 0, 3]) { c.Cy(0.02, 0.02, 0.9, GLD, cx, f + 6.9, z, 6); c.Cy(0.7, 0.7, 0.07, GLD, cx, f + 6.4, z, 16); c.Cy(0.55, 0.55, 0.09, LAMP, cx, f + 6.4, z, 16); }
  c.P(o.w, 0.55, sgn(1024, 160, NAV, GLD, [{t: o.name, c: GLD, y: 0.38, px: 78}, {t: o.sub, c: WHT, y: 0.8, px: 36, f: 'italic {px}px Georgia, serif'}]), cx + (cx < 0 ? 4.4 : -4.4) * 0, f + 4.8, 3.93 - 0.02, Math.PI); }
/* ---------- the Courthouse ---------- */
function courtHouse() { const c = ctx(CH.x, 0, CH.z), PH = 1.2, F = PH + 0.05, TOP = PH + 7.6;
  c.B(30, PH, 17.4, STONE, 0, PH / 2, 0.5); c.B(30.4, 0.12, 17.8, '#b08d22', 0, PH - 0.02, 0.5); for (let k = 1; k <= 6; k++) c.B(16, 0.2 * k, 0.85, k % 2 ? '#e3dfd2' : STONE, 0, 0.1 * k, 8.8 + 0.85 * (6 - k) + 0.43);
  for (const s of [-1, 1]) { c.B(0.8, 1.5, 5.8, NAV, s * 8.4, 0.75, 11.8); c.B(0.9, 0.1, 5.9, GLD, s * 8.4, 1.55, 11.8); }
  c.B(28, 0.05, 12.2, '#bfae8e', 0, PH + 0.025, -2); c.B(7.8, 0.02, 12.0, '#ece8dd', 0, PH + 0.06, -2); c.B(7.8, 0.025, 0.08, GLD, 0, PH + 0.07, 3.9);
  const WALL = '#e6e0cf'; wallX(c, -14, 14, 4.0, 0.4, PH, TOP, WALL, [{a: -1.5, b: 1.5, lo: PH, hi: PH + 3.9}, {a: -8, b: -6, lo: PH + 1.4, hi: PH + 5.2}, {a: 6, b: 8, lo: PH + 1.4, hi: PH + 5.2}, {a: -11.5, b: -9.5, lo: PH + 1.4, hi: PH + 5.2}, {a: 9.5, b: 11.5, lo: PH + 1.4, hi: PH + 5.2}]);
  for (const x of [-10.5, -7, 7, 10.5]) { c.P(2, 3.8, glassTex(), x, PH + 3.3, 4.0); c.B(2.2, 0.12, 0.16, GLD, x, PH + 5.25, 4.22); c.B(2.2, 0.12, 0.16, GLD, x, PH + 1.35, 4.22); for (const s of [-1.05, 1.05]) c.B(0.1, 3.9, 0.16, GLD, x + s, PH + 3.3, 4.22); }
  for (const x of [-1.6, 1.6]) c.B(0.14, 3.95, 0.2, GLD, x, PH + 1.98, 4.2); c.B(3.4, 0.14, 0.2, GLD, 0, PH + 3.97, 4.2); c.P(5.2, 0.9, sgn(1024, 176, NAV, GLD, [{t: 'COURTHOUSE', c: GLD, y: 0.34, px: 74}, {t: 'Watch Court \u2190   \u2192 Raynham Court', c: WHT, y: 0.78, px: 38, f: 'italic {px}px Georgia, serif'}]), 0, PH + 4.65, 4.24);
  wallX(c, -14, 14, -7.8, 0.4, PH, TOP, WALL, []); wallZ(c, -8, 4, -13.8, 0.4, PH, TOP, WALL, []); wallZ(c, -8, 4, 13.8, 0.4, PH, TOP, WALL, []);
  for (const x of [-10.5, -7, -3.5, 3.5, 7, 10.5]) { c.B(2.0, 3.4, 0.06, {c: '#27408b', e: '#0d1c4a'}, x, PH + 3.4, -8.03); c.B(2.2, 0.1, 0.1, GLD, x, PH + 5.15, -8.05); c.B(2.2, 0.1, 0.1, GLD, x, PH + 1.65, -8.05); }
  for (const s of [-1, 1]) for (const z of [-6, -2, 2]) { c.B(0.06, 3.4, 2.0, {c: '#27408b', e: '#0d1c4a'}, s * 14.03, PH + 3.4, z); c.B(0.1, 0.1, 2.2, GLD, s * 14.05, PH + 5.15, z); c.B(0.1, 0.1, 2.2, GLD, s * 14.05, PH + 1.65, z); }
  for (const s of [-1, 1]) { wallZ(c, -8, 4, s * 4, 0.3, PH, TOP, WALL, [{a: 0.3, b: 2.7, lo: PH, hi: PH + 3.4}]); c.B(0.4, 0.14, 2.7, GLD, s * 4, PH + 3.47, 1.5); for (const z of [0.3, 2.7]) c.B(0.2, 3.45, 0.14, GLD, s * 4, PH + 1.72, z); }
  c.B(29.6, 0.5, 13.2, NAV, 0, TOP + 0.25, -2); c.B(30.2, 0.2, 13.8, GLD, 0, TOP - 0.05, -2); for (const s2 of [-1, 1]) { c.B(29.8, 0.14, 0.2, GLD, 0, TOP + 0.55, -2 + s2 * 6.6); c.B(0.2, 0.14, 13.4, GLD, s2 * 14.8, TOP + 0.55, -2); }
  for (let i = 0; i < 8; i++) { const x = -12.25 + i * 3.5; c.Cy(0.62, 0.66, 0.3, GLD, x, PH + 0.15 + 0.15, 7.4, 14); c.Cy(0.44, 0.52, 6.0, '#f2efe6', x, PH + 0.3 + 3.0, 7.4, 14); c.Cy(0.5, 0.5, 0.08, GLD, x, PH + 0.3 + 0.1, 7.4, 14); c.B(1.3, 0.35, 1.3, GLD, x, PH + 6.5, 7.4); }
  c.B(26.4, 1.2, 4.9, '#f4f1ea', 0, PH + 7.25, 6.3); c.B(26.8, 0.16, 5.0, GLD, 0, PH + 6.66, 6.3); c.B(26.8, 0.22, 5.3, GLD, 0, PH + 7.95, 6.3);
  c.B(23.2, 1.0, 0.08, NAV, 0, PH + 7.25, 8.78); c.P(22.6, 0.92, sgn(2048, 160, NAV, null, [{t: 'RAYNHAM COURT', c: GLD, y: 0.5, px: 120}]), 0, PH + 7.25, 8.83);
  const ped = new THREE.Shape(); ped.moveTo(-13.4, 0); ped.lineTo(13.4, 0); ped.lineTo(0, 3.5); ped.lineTo(-13.4, 0); c.X(new THREE.ExtrudeGeometry(ped, {depth: 0.5, bevelEnabled: false}), NAV, 0, PH + 8.06, 8.3);
  const th = Math.atan2(3.5, 13.4), len = Math.hypot(13.4, 3.5) + 0.3; for (const s of [-1, 1]) { c.B(len, 0.28, 4.9, '#40507a', s * 6.7, PH + 8.06 + 1.75 + 0.12, 5.95, 0, -s * th); c.B(len, 0.12, 0.6, GLD, s * 6.7, PH + 8.06 + 1.75 + 0.2, 8.65, 0, -s * th); }
  c.P(2.6, 2.6, sealTex(512, 'RAYNHAM COURT', null), 0, PH + 8.06 + 1.3, 8.83);
  person(c, -3.5, PH, 6.0, 0, 'lictor'); person(c, 3.5, PH, 6.0, 0, 'lictor');
  /* hall + portico ceilings, scales of justice */
  c.B(7.0, 0.12, 12.0, '#efe9da', 0, PH + 7.45, -2); c.B(26.2, 0.08, 4.6, '#efe9da', 0, PH + 6.6, 6.2); c.B(3.0, 0.3, 0.3, NAV, 0, PH + 7.3, -2); c.B(0.2, 0.2, 6.4, NAV, 0, PH + 7.25, -1.5);
  c.B(0.5, 1.0, 0.5, STONE, 0, PH + 0.5, -5.8); c.Cy(0.05, 0.05, 1.3, GLD, 0, PH + 1.65, -5.8, 8); c.B(2.6, 0.07, 0.1, GLD, 0, PH + 2.3, -5.8); for (const s of [-1, 1]) { c.Cy(0.45, 0.45, 0.06, GLD, s * 1.25, PH + 1.8, -5.8, 14); c.Cy(0.01, 0.01, 0.45, DARK, s * 1.25, PH + 2.05, -5.8, 4); }
  c.P(3.6, 1.2, sgn(1024, 340, NAV, GLD, [{t: 'ONE POND \u00b7 ONE LAW', c: GLD, y: 0.3, px: 74}, {t: 'HOLDING CELL BAIL: $50,000 \u00b7 PRISON: NO BAIL', c: WHT, y: 0.68, px: 38, f: 'italic {px}px Georgia, serif'}]), 0, PH + 4.6, -7.55);
  c.P(5.5, 0.9, sgn(1024, 170, NAV, GLD, [{t: '\u2190 WATCH COURT', c: GLD, y: 0.3, px: 62}, {t: 'RAYNHAM COURT \u2192', c: GLD, y: 0.72, px: 62}]), 0, PH + 3.2, -7.58);
  for (const [x, ry] of [[-3.65, Math.PI / 2], [3.65, -Math.PI / 2]]) { person(c, x, PH, -1.0, ry, 'lictor'); person(c, x, PH, 4.3 - 0.55, ry, 'lictor'); }
  c.P(2.2, 0.4, sgn(640, 110, NAV, GLD, [{t: 'WATCH COURT', c: GLD, px: 54}]), -3.84, PH + 3.9, 1.5, Math.PI / 2); c.P(3.0, 0.4, sgn(768, 110, NAV, GLD, [{t: 'RAYNHAM COURT', c: GLD, px: 54}]), 3.84, PH + 3.9, 1.5, -Math.PI / 2);
  court(c, -9, PH, {seats: 1, name: 'WATCH COURT', sub: 'First hearings \u00b7 bail \u00b7 small cases', seal: 'WATCH COURT', w: 3.8});
  court(c, 9, PH, {seats: 3, name: 'RAYNHAM COURT', sub: 'Three Praetors \u00b7 trials \u00b7 sentences', seal: 'RAYNHAM COURT', w: 4.6});
  /* plaza pennants */
  for (const s of [-1, 1]) { c.B(0.1, 7.5, 0.1, '#cfd5db', s * 10.5, 3.75, 14.8); c.Sp(0.12, GLD, s * 10.5, 7.58, 14.8); c.PD(1.9, 1.2, s < 0 ? usFlagTex() : pondFlagTex(), s * 10.5 + 1.0, 6.8, 14.8, 0); } }
/* ---------- plaza + walkway to the prison gate ---------- */
function walkway() { const c = ctx(0, 0, 0), ST = '#bdb7a6', X0 = 80.6, X1 = 138.5, XM = (X0 + X1) / 2, pave = (x0, x1, z0, z1) => { c.B(x1 - x0, 0.07, z1 - z0, ST, (x0 + x1) / 2, 0.03, (z0 + z1) / 2); c.B(0.12, 0.075, z1 - z0, GLD, x0 + 0.06, 0.034, (z0 + z1) / 2); c.B(0.12, 0.075, z1 - z0, GLD, x1 - 0.06, 0.034, (z0 + z1) / 2); };
  c.B(X1 - X0, 0.07, 3.2, ST, XM, 0.03, PLAZA_Z); c.B(X1 - X0, 0.08, 0.12, GLD, XM, 0.034, PLAZA_Z - 1.6); c.B(X1 - X0, 0.08, 0.12, GLD, XM, 0.034, PLAZA_Z + 1.6); c.B(X1 - X0, 0.09, 0.5, NAV, XM, 0.035, PLAZA_Z);
  pave(CH.x - 1.5, CH.x + 1.5, CH.z + 9.0, PLAZA_Z - 1.6); pave(WH.x - 1.5, WH.x + 1.5, WH.z + 5.5, PLAZA_Z - 1.6);
  for (const x of [85, 118]) { c.B(0.1, 2.5, 0.1, NAV, x, 1.25, PLAZA_Z - 1.9); c.Cy(0.17, 0.17, 0.34, GLOW, x, 2.65, PLAZA_Z - 1.9, 8); c.Cy(0.0, 0.21, 0.2, GLD, x, 2.92, PLAZA_Z - 1.9, 8); }
  for (const dz of [-2.0, 2.0]) c.B(0.14, 3.7, 0.14, NAV, X0 + 1.2, 1.85, PLAZA_Z + dz);
  c.PD(3.6, 0.7, sgn(1024, 190, NAV, GLD, [{t: 'JUSTICE PLAZA', c: GLD, y: 0.35, px: 84}, {t: 'Watch \u00b7 Courts \u00b7 Civic Plaza', c: WHT, y: 0.76, px: 38, f: 'italic {px}px Georgia, serif'}]), X0 + 1.2, 3.6, PLAZA_Z, Math.PI / 2);
  const sx = X0 + 4.2, sz = PLAZA_Z - 3.0; c.B(0.14, 3.3, 0.14, NAV, sx, 1.65, sz); c.PD(2.9, 0.55, sgn(768, 150, RED, WHT, [{t: '\u2190 RAYNHAM', c: WHT, px: 62}]), sx, 3.15, sz, 0); c.PD(2.9, 0.55, sgn(768, 150, NAV, GLD, [{t: 'COURTHOUSE \u2191', c: GLD, px: 62}]), sx, 2.55, sz, 0); c.PD(2.9, 0.55, sgn(768, 150, NAV, GLD, [{t: 'WATCH HOUSE \u2192', c: GLD, px: 62}]), sx, 1.95, sz, 0); }
/* ---------- build, place, tick ---------- */
function build() { D = new THREE.Group(); D.name = 'fp-justice'; BATCH = new Map(); MATS = new Map(); TEXM = new Map(); glassTex.t = null; CARTEX = null; G.tris = 0; G.meshes = 0; foundation(); watchHouse(); courtHouse(); walkway(); flush(); return D; }
/* ---------- site frame, foundation, build, place, tick (Raynham) ---------- */
const SITE = {"x": 1052, "z": 1356, "rot": -1.5707963267948966};
const FOOT = {x0: 76, x1: 144, z0: -17, z1: 16};
const CS = () => Math.cos(SITE.rot), SN = () => Math.sin(SITE.rot);
const toW = (x, z) => { const dx = x - CENTRE.x, dz = z - CENTRE.z; return [SITE.x + dx * CS() + dz * SN(), SITE.z - dx * SN() + dz * CS()]; };
const toL = (wx, wz) => { const dx = wx - SITE.x, dz = wz - SITE.z; return [CENTRE.x + dx * CS() - dz * SN(), CENTRE.z + dx * SN() + dz * CS()]; };
let BASE = null;
function baseY() { if (BASE !== null) return BASE; let mx = -1e9; for (let x = FOOT.x0 - 6; x <= FOOT.x1 + 6; x += 4) for (let z = FOOT.z0 - 6; z <= FOOT.z1 + 6; z += 4) { const w = toW(x, z), v = W3D.groundAt(w[0], w[1], 999); if (isFinite(v)) mx = Math.max(mx, v); } BASE = mx + 0.08; return BASE; }
/* walkable height above BASE at a plaza-frame point (plaza, steps, Watch House floor, Courthouse floor) */
function hAt(lx, lz) {
  const ox = Math.max(FOOT.x0 - lx, lx - FOOT.x1, 0), oz = Math.max(FOOT.z0 - lz, lz - FOOT.z1, 0), d = Math.max(ox, oz);
  if (d > 0) { const k = Math.ceil(d / 1.4); return k <= 3 ? -0.02 - 0.4 * k : null; }
  if (lx >= CH.x - 14.5 && lx <= CH.x + 14.5 && lz >= CH.z - 8.2 && lz <= CH.z + 8.2) return 1.25;
  if (lx >= CH.x - 3 && lx <= CH.x + 3 && lz > CH.z + 8.2 && lz < 9.6) return 0.07 + (1.25 - 0.07) * (9.6 - lz) / (9.6 - CH.z - 8.2);
  if (lx >= WH.x - 7.8 && lx <= WH.x + 7.8 && lz >= WH.z - 4.8 && lz <= WH.z + 4.8) return 0.18;
  return 0.07;
}
function foundation() { const c = ctx(0, 0, 0), ST = '#a9a393', DS = '#8d877a', cx = (FOOT.x0 + FOOT.x1) / 2, cz = (FOOT.z0 + FOOT.z1) / 2, W = FOOT.x1 - FOOT.x0, Dp = FOOT.z1 - FOOT.z0;
  c.B(W, 1.0, Dp, ST, cx, -0.52, cz);
  for (let k = 1; k <= 3; k++) c.B(W + 2.8 * k, 1.0, Dp + 2.8 * k, k % 2 ? DS : ST, cx, -0.02 - 0.4 * k - 0.5, cz);
  c.B(W, 0.04, 0.2, GLD, cx, 0.01, FOOT.z1 - 0.1); }
function clearTrees() { const root = W3D.root || (document.querySelector('a-scene') && document.querySelector('a-scene').object3D); if (!root) return; const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0); let ch = 0;
  root.traverse(o => { if (!o.isInstancedMesh || o.name !== 'trees') return; let n = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x === 0 && p.y === 0 && p.z === 0) continue; if (Math.hypot(p.x - SITE.x, p.z - SITE.z) > 80) continue; const l = toL(p.x, p.z);
      if (l[0] > FOOT.x0 - 10 && l[0] < FOOT.x1 + 10 && l[1] > FOOT.z0 - 10 && l[1] < FOOT.z1 + 10) { o.setMatrixAt(i, zero); n++; } } if (n) { o.instanceMatrix.needsUpdate = true; ch += n; } }); G.treesCleared = (G.treesCleared || 0) + ch; }
function ensure() { if (G.grp) return true; if (!(window.THREE && W3D.groundAt)) return false; const se = document.querySelector('a-scene'); if (!se && !W3D.root) return false;
  try { baseY(); const grp = build(); const o = toW(0, 0); grp.position.set(o[0], BASE, o[1]); grp.rotation.y = SITE.rot; grp.updateMatrixWorld(true); G.grp = grp; G.built = true; G.shown = true; (W3D.root || se.object3D).add(grp);
    W3D.keepOut = (W3D.keepOut || []).concat([{x: SITE.x, z: SITE.z, r: 52, name: 'Raynham Justice Plaza'}]);
    W3D.gHooks = W3D.gHooks || []; W3D.gHooks.push((x, z, y, g) => { if (!G.grp || !G.grp.visible) return null; if (Math.hypot(x - SITE.x, z - SITE.z) > 75) return null; const l = toL(x, z), h = hAt(l[0], l[1]); if (h === null) return null; const v = BASE + h; return (v > g && y >= v - 1.3) ? v : null; });
    clearTrees(); [4000, 12000, 30000].forEach(t => setTimeout(() => { try { clearTrees(); } catch (e) { G.err = String(e && e.message); } }, t)); }
  catch (e) { G.err = String(e && e.stack || e); console.warn('fp-justice', e); return false; } return G.built; }
function tick() { const c = document.querySelector('[camera]'); if (!c) return; const cam = c.object3D.getWorldPosition(new THREE.Vector3()), d = Math.hypot(cam.x - SITE.x, cam.z - SITE.z);
  if (!G.grp) { if (d < 700) ensure(); return; } const vis = d < 900; if (G.grp.visible !== vis) G.grp.visible = vis; G.shown = vis; }
function go(lx, lz, yawAdd, msg) { ensure(); const w = toW(lx, lz); W3D.teleportTo(w[0], baseY() + (hAt(lx, lz) || 0.07), w[1], SITE.rot * 180 / Math.PI + (yawAdd || 0)); if (G.grp) G.grp.visible = true; G.shown = true; hud(msg); }
const SP = {justice: () => go(86, PLAZA_Z + 0.2, 0, 'Justice Plaza: the Watch House (right) and the Courthouse (left). Walk along the plaza.'), watchhouse: () => go(WH.x, PLAZA_Z - 0.4, 0, 'Raynham Watch House (Vigiles Stagni). Walk in the front door: front desk, civic booking desk, the Prefect of the Watch.'), courthouse: () => go(CH.x, PLAZA_Z, 0, 'Raynham Court. Climb the steps past the lictors: Watch Court on the left, Raynham Court on the right.'), justicewalk: () => go(82.6, PLAZA_Z, 0, 'West end of Justice Plaza, beside the arch sign.')};
W3D.fpJustice = {G, go: SP.justice, spots: SP, ensure, on: () => true, stats: () => ({built: G.built, shown: G.shown, meshes: G.meshes, tris: G.tris, err: G.err, treesCleared: G.treesCleared}), where: () => ({site: SITE, base: BASE, watchHouse: toW(WH.x, WH.z), courtHouse: toW(CH.x, CH.z), plaza: toW(CENTRE.x, PLAZA_Z)}), toW, toL};
(function boot() { if (!(window.W3D_READY && W3D.spots && W3D.teleportTo && window.THREE && window.AFRAME)) return setTimeout(boot, 300);
  W3D.spots.justice = SP.justice; W3D.spots.watchhouse = W3D.spots['watch-house'] = SP.watchhouse; W3D.spots.courthouse = W3D.spots['fowling-pond-court'] = SP.courthouse; W3D.spots.justicewalk = SP.justicewalk; setInterval(() => { try { tick(); } catch (e) { G.err = String(e && e.message); } }, 800);
  const sp0 = (QS.get('spot') || '').toLowerCase(); const key = {justice: 'justice', watchhouse: 'watchhouse', 'watch-house': 'watchhouse', courthouse: 'courthouse', 'fowling-pond-court': 'courthouse', justicewalk: 'justicewalk'}[sp0]; if (key) { SP[key](); setTimeout(SP[key], 4000); } })();
window.FP_JUSTICE_MENU = [['justice', 'Watch House & Courthouse'], ['watchhouse', 'Raynham Watch House'], ['courthouse', 'Raynham Court'], ['justicewalk', 'Justice Plaza']];
(function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools');
  if (inbox) window.FP_JUSTICE_MENU.forEach(([w, l]) => { if (document.querySelector('#ui button[data-w="' + w + '"]')) return; const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l; b.addEventListener('click', e => { e.stopPropagation(); if (typeof window.goWorld === 'function') window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); inbox.appendChild(b); });
  if (!window.__fpJuMenuN) window.__fpJuMenuN = 0; if (++window.__fpJuMenuN < 120) setTimeout(menus, 1500); })();
})();
