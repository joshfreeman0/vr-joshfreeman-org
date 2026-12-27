/* RAYNHAM: THE LEONARD IRON WORKS, 1656 working reconstruction (2037 crew) - public, all-ages (G-rated), family and educational.
   A two-hearth, water-powered bloomery modelled on the Saugus Iron Works (no original 1656 Taunton drawings survive), run today by an invented 2037 crew
   (smiths, forge hands, bog-ore diggers, a Scottish ceilidh crew and visitors). The Leonards (James, Henry, Thomas, Samuel) and Ralph Russell are honoured with
   a plaque, portraits and a history display; they are not characters. Labels only: no street addresses, no coordinates on any sign.
   Site: the anchor-and-plaque park on the Forge River where the great road (Route 104 / South Main St) crosses it, in the world's geo.json frame
   x = (lon + 71.06797287) * 82938.78, z = (41.92865815 - lat) * 111071.94. Everything below is in a SITE frame: u runs along the great road
   (east-north-east, rotation 0.4132 rad), n runs across it, south-east = +n (the forge side); the road centre line is n = 0.
   Links / toggles: ?spot=ironworks (also leonard-iron-works, forge), ironworks-ceilidh (ceilidh), ironworks-garrison, ironworks-history, ironworks-dam.
   ?ironworks=0 turns it all off. Menus: wrist menu "Raynham & Taunton" and the Go-to list (FP_IRONWORKS_MENU). Add-on only; nothing else in the world is changed. */
(function () {
'use strict';
const QS = new URLSearchParams(location.search);
if (QS.get('ironworks') === '0') return;
const W3D = window.W3D = window.W3D || {};
const LON0 = -71.06797286566898, LAT0 = 41.928658149882345, KX = 82938.77752702881, KY = 111071.935621676;
const FX = (-71.06153 - LON0) * KX, FZ = (LAT0 - 41.91418) * KY;
const ROT = 0.4132, CS = Math.cos(ROT), SN = Math.sin(ROT);
const OX = FX - 2.7 * SN, OZ = FZ - 2.7 * CS;
const L2W = (u, n) => [OX + u * CS + n * SN, OZ - u * SN + n * CS];
const W2L = (x, z) => { const dx = x - OX, dz = z - OZ; return [dx * CS - dz * SN, dx * SN + dz * CS]; };
const FWL = (dx, dz) => W2L(FX + dx, FZ + dz);
const NAV = '#002868', RED = '#BF0A30', GLD = '#C9A227', DGLD = '#8a6d12', CREAM = '#e9e4d4';
const STONE = '#8d8a82', DSTONE = '#6f6c66', TIMB = '#5b4330', LTIMB = '#8a6a46', DTIMB = '#3d2d20', SHING = '#4a3c30', IRON = '#2b2b30', ORE = '#6a3a28', CHAR = '#1a1a1a', LEAF = '#3f6b2c', DLEAF = '#2f5424', BARK = '#4a3a2c';
const G = {built: false, shown: false, err: '', tris: 0, meshes: 0, figs: 0, lights: 0, where: {}};
let ROOT = null, BATCH = null, MATS = null, ANIM = [], TEXM = new Map(), Y0 = 7, PL = 5.4;
const hud = t => { if (window.JFVR && JFVR.hud) JFVR.hud(t); else if (W3D.toast) W3D.toast(t, 3200); };
const gh = (u, n) => { const p = L2W(u, n), v = W3D.groundAt ? W3D.groundAt(p[0], p[1], 999) : 7; return isFinite(v) ? v : 7; };
/* ---------- batcher: vertex-coloured merged meshes (solid / glow / translucent) ---------- */
function bmat(k) { if (!MATS[k]) MATS[k] = k === 's' ? new THREE.MeshLambertMaterial({vertexColors: true}) : k === 'g' ? new THREE.MeshBasicMaterial({vertexColors: true}) : new THREE.MeshLambertMaterial({vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide}); return MATS[k]; }
function addGeo(geo, col, m4, kind) {
  kind = kind || 's'; let b = BATCH.get(kind); if (!b) { b = {pos: [], nor: [], col: []}; BATCH.set(kind, b); }
  const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m4);
  const p = g.attributes.position.array, nn = g.attributes.normal.array, c = new THREE.Color(col), n = p.length / 3, ca = new Float32Array(p.length);
  for (let i = 0; i < n; i++) { ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; }
  b.pos.push(p); b.nor.push(nn); b.col.push(ca); G.tris += n / 3; if (g !== geo) geo.dispose();
}
function flushTo(grp) {
  for (const [k, b] of BATCH) { let n = 0; b.pos.forEach(a => n += a.length); const P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n); let o = 0;
    b.pos.forEach((a, i) => { P.set(a, o); N.set(b.nor[i], o); C.set(b.col[i], o); o += a.length; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
    const me = new THREE.Mesh(g, bmat(k)); grp.add(me); G.meshes++; }
  BATCH.clear(); return grp;
}
function cap(fn) { const s = BATCH; BATCH = new Map(); const g = new THREE.Group(); try { fn(ctx(0, 0, 0, 0)); flushTo(g); } finally { BATCH = s; } return g; }
function ctx(ox, oy, oz, ry) {
  const base = new THREE.Matrix4().compose(new THREE.Vector3(ox, oy, oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(1, 1, 1));
  const M = (x, y, z, rx, ry2, rz, sx, sy, sz) => new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry2 || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1)));
  const c = {
    B(w, h, d, col, x, y, z, ry2, rz, rx, kind) { addGeo(new THREE.BoxGeometry(w, h, d), col, M(x, y, z, rx, ry2, rz), kind); },
    Cy(rt, rb, h, col, x, y, z, seg, rx, rz, kind) { addGeo(new THREE.CylinderGeometry(rt, rb, h, seg || 10), col, M(x, y, z, rx, 0, rz), kind); },
    Sp(r, col, x, y, z, sx, sy, sz, kind) { addGeo(new THREE.SphereGeometry(r, 9, 7), col, M(x, y, z, 0, 0, 0, sx, sy, sz), kind); },
    Beam(x1, y1, z1, x2, y2, z2, t, col, kind) { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return; const mid = a.clone().add(b).multiplyScalar(0.5), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); addGeo(new THREE.BoxGeometry(t, t, L), col, new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))), kind); },
    Tri(p1, p2, p3, col) { for (const f of [0, 1]) { const g = new THREE.BufferGeometry(), v = f ? [p1, p3, p2] : [p1, p2, p3]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); addGeo(g, col, M(0, 0, 0)); } },
    sub(x, y, z, r) { const m = M(x, y, z, 0, r || 0, 0), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return ctx(p.x, p.y, p.z, new THREE.Euler().setFromQuaternion(q, 'YXZ').y); }
  };
  return c;
}
/* ---------- textures ---------- */
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function wrapLines(g, text, maxW) { const words = String(text).split(' '), out = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
/* lines: [{t, s: size px, b: bold, c: colour, w: wrap (paragraph), a: align}] */
function textTex(W, H, bg, fg, lines, border) { return canvasTex(W, H, (g) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); }
  g.textBaseline = 'top'; let y = 28; for (const l of lines) { g.font = (l.b === false ? '' : 'bold ') + l.s + 'px Georgia, serif'; g.fillStyle = l.c || fg; g.textAlign = l.a || 'center'; const x = l.a === 'left' ? 34 : W / 2;
    const rows = l.w ? wrapLines(g, l.t, W - 70) : [l.t]; for (const r of rows) { g.fillText(r, x, y); y += l.s * 1.22; } y += (l.gap || 6); } }); }
function plane(w, h, tex, u, y, n, ry, rx) { let m = TEXM.get(tex.uuid); if (!m) { m = new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide, toneMapped: false, transparent: true, alphaTest: 0.06}); TEXM.set(tex.uuid, m); } const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(u, y, n); me.rotation.set(rx || 0, ry || 0, 0); ROOT.add(me); G.meshes++; return me; }
/* standing wooden board with two posts; face toward -n (the road) when ry = PI */
function board(c, u, n, ry, W, H, tex, lift, tall) { const g0 = gh(u, n), y = g0 + (lift || 0.9) + H / 2; const k = c.sub(u, 0, n, ry);
  k.B(W + 0.3, H + 0.3, 0.12, DTIMB, 0, y, 0); for (const sx of [-W / 2 - 0.05, W / 2 + 0.05]) k.B(0.14, y - g0 + 0.5, 0.14, TIMB, sx, g0 + (y - g0 + 0.5) / 2 - 0.5, -0.02);
  const p = plane(W, H, tex, u + Math.sin(ry) * 0.075, y, n + Math.cos(ry) * 0.075, ry); const q = plane(W, H, tex, u - Math.sin(ry) * 0.075, y, n - Math.cos(ry) * 0.075, ry + Math.PI); return p; }
const star = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
function portraitTex(name, sub, hair, cap, beard) { return canvasTex(256, 360, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#46382a'); gr.addColorStop(1, '#201810'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#17120e'; g.beginPath(); g.ellipse(W / 2, 285, 98, 80, 0, Math.PI, 0); g.fill(); g.fillRect(W / 2 - 98, 285, 196, 30);
  g.fillStyle = '#e8e2d2'; g.beginPath(); g.moveTo(W / 2 - 40, 222); g.lineTo(W / 2 + 40, 222); g.lineTo(W / 2 + 28, 262); g.lineTo(W / 2 - 28, 262); g.closePath(); g.fill();
  g.fillStyle = '#d8b48c'; g.beginPath(); g.ellipse(W / 2, 150, 46, 60, 0, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(W / 2, 108, 52, 34, 0, Math.PI, 0); g.fill(); g.fillRect(W / 2 - 52, 106, 12, 50); g.fillRect(W / 2 + 40, 106, 12, 50);
  if (beard) { g.beginPath(); g.ellipse(W / 2, 182, 38, 30, 0, 0, Math.PI); g.fill(); }
  if (cap) { g.fillStyle = '#1b1a1d'; g.beginPath(); g.ellipse(W / 2, 98, 58, 22, 0, Math.PI, 0); g.fill(); g.fillRect(W / 2 - 66, 96, 132, 8); }
  g.fillStyle = '#2a1f17'; g.fillRect(W / 2 - 24, 140, 12, 5); g.fillRect(W / 2 + 12, 140, 12, 5); g.fillRect(W / 2 - 8, 178, 16, 4);
  g.strokeStyle = GLD; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10);
  g.fillStyle = '#0d0a07'; g.fillRect(12, H - 58, W - 24, 46); g.fillStyle = GLD; g.textAlign = 'center'; g.font = 'bold 24px Georgia, serif'; g.fillText(name, W / 2, H - 32); g.font = '15px Georgia, serif'; g.fillStyle = '#e8d9a8'; g.fillText(sub, W / 2, H - 14); }); }
const flameTex = () => canvasTex(128, 192, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H * 0.68, 4, W / 2, H * 0.62, H * 0.5); gr.addColorStop(0, 'rgba(255,248,200,1)'); gr.addColorStop(0.3, 'rgba(255,170,40,0.95)'); gr.addColorStop(0.7, 'rgba(230,70,10,0.5)'); gr.addColorStop(1, 'rgba(180,30,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2, 4); g.bezierCurveTo(W * 0.95, H * 0.5, W * 0.9, H * 0.95, W / 2, H * 0.98); g.bezierCurveTo(W * 0.1, H * 0.95, W * 0.05, H * 0.5, W / 2, 4); g.fill(); });
const waterTex = (rep) => { const t = canvasTex(128, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#2f6f78'); gr.addColorStop(0.5, '#3c8790'); gr.addColorStop(1, '#2f6f78'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(220,245,250,0.55)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { const x = (i * 53) % W, y = (i * 97) % H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + 22, x + 2, y + 44); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, rep || 1); return t; };
function ribbon(pts, wid, yfn, tex, opac) { const n = pts.length, P = [], UV = [], I = []; let L = 0;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let du = b[0] - a[0], dn = b[1] - a[1]; const l = Math.hypot(du, dn) || 1; du /= l; dn /= l; if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const w = (Array.isArray(wid) ? wid[i] : wid) / 2; for (const s of [-1, 1]) { const u = pts[i][0] + (-dn) * w * s, nn = pts[i][1] + du * w * s; P.push(u, yfn(u, nn, i), nn); UV.push(s < 0 ? 0 : 1, L / 6); } if (i) { const k = (i - 1) * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity: opac || 0.86, side: THREE.DoubleSide, depthWrite: false})); me.renderOrder = 2; ROOT.add(me); G.meshes++; return me; }
/* ---------- people: fictional 2037 crew ---------- */
const TARTAN = ['#1f5f3a', '#0b2a63', '#b01e2f'];
function tagTex(name, role) { return canvasTex(512, 128, (g, W, H) => { g.fillStyle = 'rgba(16,24,44,0.82)'; g.fillRect(0, 0, W, H); g.strokeStyle = GLD; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff3c4'; g.font = 'bold 40px Georgia, serif'; g.fillText(name, W / 2, 34); g.fillStyle = '#e8e2d2'; g.font = '26px Georgia, serif'; g.fillText(role, W / 2, 72); g.fillStyle = '#9fb4d8'; g.font = 'italic 19px Georgia, serif'; g.fillText('fictional 2037 crew', W / 2, 105); }); }
function armCap(col, hand, extra) { return cap(c => { c.B(0.1, 0.56, 0.11, col, 0, -0.27, 0); c.B(0.095, 0.11, 0.1, hand, 0, -0.6, 0.01); if (extra) extra(c); }); }
function figure(o) {
  const y = o.y !== undefined ? o.y : gh(o.u, o.n), sit = !!o.sit, ty = sit ? 0.78 : 1.15, hy = sit ? 1.2 : 1.58, skin = o.skin || '#d8b48a', pants = o.pants || '#3b4252', shirt = o.shirt || '#8a2f2a', hair = o.hair || '#3a2a1c';
  const g = new THREE.Group(); g.position.set(o.u, y, o.n); g.rotation.y = o.ry || 0; g.scale.setScalar(o.s || 1); ROOT.add(g); G.figs++;
  const live = !!o.anim && o.anim !== 'idle';
  const body = cap(c => {
    if (!sit) for (const sx of [-0.1, 0.1]) { c.B(0.17, 0.82, 0.2, pants, sx, 0.5, 0); c.B(0.19, 0.14, 0.3, '#2a211b', sx, 0.07, 0.04); }
    else for (const sx of [-0.1, 0.1]) { c.B(0.17, 0.17, 0.46, pants, sx, 0.5, 0.2); c.B(0.17, 0.5, 0.17, pants, sx, 0.26, 0.43); c.B(0.19, 0.12, 0.3, '#2a211b', sx, 0.06, 0.5); }
    if (o.kilt) { const ky = sit ? 0.6 : 0.86; c.B(0.47, 0.34, 0.31, o.kilt, 0, ky, 0.02); c.B(0.475, 0.03, 0.315, '#b01e2f', 0, ky - 0.05, 0.02); c.B(0.03, 0.34, 0.315, '#0b2a63', 0.1, ky, 0.02); c.B(0.03, 0.34, 0.315, '#e8e2d2', -0.1, ky, 0.02); }
    c.B(0.42, 0.6, 0.25, shirt, 0, ty, 0);
    if (o.apron) { c.B(0.34, 0.66, 0.03, '#6b4426', 0, ty - 0.1, 0.14); c.B(0.34, 0.05, 0.03, '#4d3018', 0, ty + 0.2, 0.15); }
    c.Sp(0.125, skin, 0, hy, 0, 1, 1.12, 1); c.Sp(0.133, hair, 0, hy + 0.045, -0.02, 1, 0.82, 1.05);
    c.B(0.03, 0.03, 0.02, '#2a1f17', -0.05, hy + 0.01, 0.118); c.B(0.03, 0.03, 0.02, '#2a1f17', 0.05, hy + 0.01, 0.118); c.B(0.05, 0.012, 0.02, '#a0584a', 0, hy - 0.05, 0.12);
    if (o.hat) { c.B(0.3, 0.05, 0.31, o.hat, 0, hy + 0.1, 0.01); c.B(0.24, 0.07, 0.24, o.hat, 0, hy + 0.15, 0); }
    if (o.scarf) { const sy = ty + 0.33; c.B(0.3, 0.09, 0.3, TARTAN[0], 0, sy, 0); c.B(0.305, 0.022, 0.305, TARTAN[2], 0, sy + 0.015, 0); c.B(0.305, 0.022, 0.305, TARTAN[1], 0, sy - 0.025, 0); c.B(0.085, 0.36, 0.03, TARTAN[0], 0.1, sy - 0.2, 0.16); c.B(0.087, 0.025, 0.032, TARTAN[2], 0.1, sy - 0.14, 0.16); c.B(0.087, 0.025, 0.032, TARTAN[1], 0.1, sy - 0.26, 0.16); }
    if (o.saltire) { const sy = ty + 0.12; c.B(0.11, 0.11, 0.012, '#0b4ea2', -0.12, sy, 0.131); c.B(0.14, 0.018, 0.014, '#ffffff', -0.12, sy, 0.133, 0, 0.785); c.B(0.14, 0.018, 0.014, '#ffffff', -0.12, sy, 0.133, 0, -0.785); }
    if (!live) for (const sx of [-0.265, 0.265]) { c.B(0.1, 0.56, 0.11, shirt, sx, ty - 0.02, 0.02, 0, sx < 0 ? 0.05 : -0.05); c.B(0.095, 0.1, 0.1, o.glove || skin, sx * 1.1, ty - 0.34, 0.02); }
  });
  g.add(body); const F = {g, body, aL: null, aR: null, o};
  if (live) { for (const side of [-1, 1]) { const grp = new THREE.Group(); grp.position.set(side * 0.265, ty + 0.27, 0.02); const ex = side < 0 ? o.exL : o.exR; const a = armCap(shirt, o.glove || skin, ex); grp.add(a); g.add(grp); if (side < 0) F.aL = grp; else F.aR = grp; } }
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({map: tagTex(o.name, o.role), transparent: true, depthWrite: false})); tag.scale.set(1.5, 0.375, 1); tag.position.set(0, sit ? 1.65 : 2.02, 0); tag.renderOrder = 6; g.add(tag);
  return F;
}
const fwd = (ry) => ry; /* readability: ry = atan2(du, dn) of the facing direction */
/* ---------- build the whole works ---------- */

/* Raynham adaptations: keep generic houses off the site, clear the world's woodland trees from the footprint, and let you walk on the forge floor. */
function siteFixes() {
  W3D.keepOut = (W3D.keepOut || []).concat([{x: OX + 30 * CS + 15 * SN, z: OZ - 30 * SN + 15 * CS, r: 55, name: 'Leonard Iron Works'}]);
  const B = SH(), FL = () => Y0 + 0.34;
  W3D.gHooks = W3D.gHooks || [];
  W3D.gHooks.push((x, z, y, g) => { if (!G.built || !ROOT || !ROOT.visible) return null; const p = W2L(x, z); if (p[0] >= B.u0 && p[0] <= B.u1 && p[1] >= B.n0 && p[1] <= B.n1 && g < FL() && y >= FL() - 0.9) return FL(); return null; });
  const clear = () => { let ch = 0; const root = W3D.root || (document.querySelector('a-scene') && document.querySelector('a-scene').object3D); if (!root) return;
    const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    root.traverse(o => { if (!o.isInstancedMesh || o.name !== 'trees') return; let c2 = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x === 0 && p.y === 0 && p.z === 0) continue; if (Math.hypot(p.x - OX, p.z - OZ) > 120) continue; const l = W2L(p.x, p.z);
        if (l[0] > -27 && l[0] < 66 && l[1] > -22 && l[1] < 44 && !(l[0] > 26 && l[1] < -14)) { o.setMatrixAt(i, zero); c2++; } }
      if (c2) { o.instanceMatrix.needsUpdate = true; ch += c2; } });
    G.treesCleared = (G.treesCleared || 0) + ch; };
  clear(); [4000, 12000, 30000].forEach(t => setTimeout(() => { try { clear(); } catch (e) { G.err = String(e && e.message); } }, t));
}
function build() {
  if (G.built) return; ROOT = new THREE.Group(); ROOT.name = 'fp-ironworks'; ROOT.position.set(OX, 0, OZ); ROOT.rotation.y = ROT; BATCH = new Map(); MATS = {}; ANIM = []; G.tris = 0; G.meshes = 0;
  const c = ctx(0, 0, 0, 0);
  /* ground reference for the forge floor, pond level */
  let hmax = -1e9; for (const u of [6, 12, 18]) for (const n of [11, 16, 22]) hmax = Math.max(hmax, gh(u, n)); Y0 = hmax + 0.05;
  const bedDam = gh(2, -16); PL = Math.min(Math.max(bedDam + 0.7, 5.0), 6.2); const CREST = PL + 0.75, DN = -13;
  G.where = {origin: [OX, OZ], forge: L2W(12, 16.5), wheel: L2W(4.8, 13), dam: L2W(2, DN), canalCrossing: L2W(4.8, 0), anvil: L2W(9.5, 20.4), garrison: L2W(40, 19), ceilidh: L2W(24, 34), pavilion: L2W(27, 13), trees: L2W(-13, -12), Y0, PL};
  const FY = Y0 + 4.3;
  forge(c); wheelAndHammer(); dam(c, CREST, DN, FY); flumeAndCanal(c, FY, DN); trees(c); garrison(c); pavilion(c); parkAndSigns(c); crew(); ceilidh(c);
  flushTo(ROOT);
  ROOT.visible = true; siteFixes(); (W3D.root || document.querySelector('a-scene').object3D).add(ROOT); G.built = true; G.shown = true;
}
const SH = () => ({u0: 6, u1: 18, n0: 11, n1: 22});
function forge(c) {
  const B = SH(), W = B.u1 - B.u0, D = B.n1 - B.n0, cu = (B.u0 + B.u1) / 2, cn = (B.n0 + B.n1) / 2, WT = Y0 + 3.2;
  c.B(W + 0.9, 1.5, D + 0.9, DSTONE, cu, Y0 - 0.67, cn); c.B(W, 0.1, D, '#6b5a46', cu, Y0 + 0.03, cn); c.B(W + 0.9, 0.5, D + 0.9, STONE, cu, Y0 + 0.05, cn, 0, 0, 0); /* plinth + floor (floor re-laid on top) */
  c.B(W - 0.4, 0.04, D - 0.4, '#6b5a46', cu, Y0 + 0.32, cn); c.B(5.6, 0.05, 4, '#77706a', 14.4, Y0 + 0.345, 16.5);
  for (const u of [B.u0, B.u0 + 4, B.u0 + 8, B.u1]) for (const n of [B.n0, B.n1]) { c.B(0.34, 3.3, 0.34, TIMB, u, Y0 + 0.32 + 1.65, n); }
  for (const u of [B.u0 + 6]) for (const n of [B.n0, B.n1]) c.B(0.3, 3.3, 0.3, TIMB, u, Y0 + 0.32 + 1.65, n);
  for (const n of [B.n0, B.n1]) { c.B(W + 0.6, 0.3, 0.32, DTIMB, cu, WT, n); c.B(W + 0.6, 0.2, 0.3, DTIMB, cu, Y0 + 0.55, n); }
  for (const u of [B.u0, B.u0 + 4, B.u0 + 8, B.u1]) c.B(0.3, 0.3, D + 0.6, DTIMB, u, WT, cn);
  for (const u of [B.u0, B.u1]) { c.B(0.3, 0.2, D, DTIMB, u, Y0 + 0.55, cn); }
  for (const n of [B.n0, B.n1]) for (const u of [B.u0 + 2, B.u0 + 6, B.u0 + 10]) { c.Beam(u - 1.9, Y0 + 0.5, n, u, WT - 0.2, n, 0.18, LTIMB); }
  /* walls: back (solid boards), east (solid + hearths), west (half boards, open above), front open (low sill only) */
  c.B(W, 2.7, 0.18, '#7a5c3c', cu, Y0 + 0.32 + 1.35, B.n1 - 0.02); for (let i = 1; i < 12; i++) c.B(0.04, 2.7, 0.2, DTIMB, B.u0 + i * W / 12, Y0 + 1.67, B.n1 - 0.02);
  c.B(0.18, 2.7, D, '#7a5c3c', B.u1 - 0.02, Y0 + 1.67, cn); for (let i = 1; i < 11; i++) c.B(0.2, 2.7, 0.04, DTIMB, B.u1 - 0.02, Y0 + 1.67, B.n0 + i * D / 11);
  c.B(0.18, 1.0, D, '#7a5c3c', B.u0 + 0.02, Y0 + 0.82, cn); c.B(W, 0.55, 0.18, '#7a5c3c', cu, Y0 + 0.6, B.n0 + 0.02);
  /* roof: steep shingled gable (ridge along u), overhanging eaves, gable triangles, ridge cap */
  const rise = 4.4, run = 5.5 + 0.8, slope = Math.atan(0.8), sl = run / Math.cos(slope) + 0.1, ey = WT - 0.8 * 0.8, ridgeY = ey + run * 0.8;
  c.B(W + 1.4, 0.22, sl, SHING, cu, (ey + ridgeY) / 2, cn - run / 2, 0, 0, -slope); c.B(W + 1.4, 0.22, sl, SHING, cu, (ey + ridgeY) / 2, cn + run / 2, 0, 0, slope);
  for (let i = 1; i < 8; i++) { const t = i / 8; c.B(W + 1.42, 0.04, 0.12, '#352a21', cu, ey + (ridgeY - ey) * t + 0.12, cn - run * (1 - t), 0, 0, 0); c.B(W + 1.42, 0.04, 0.12, '#352a21', cu, ey + (ridgeY - ey) * t + 0.12, cn + run * (1 - t), 0, 0, 0); }
  c.B(W + 1.5, 0.2, 0.5, DTIMB, cu, ridgeY + 0.08, cn);
  for (const u of [B.u0 - 0.05, B.u1 + 0.05]) { c.Tri([u, WT, B.n0 - 0.05], [u, WT, B.n1 + 0.05], [u, ridgeY, cn], '#6a4d33'); }
  c.Beam(cu - 5, WT + 0.2, cn, cu - 5, ridgeY - 0.1, cn, 0.2, DTIMB); c.Beam(cu + 3, WT + 0.2, cn, cu + 3, ridgeY - 0.1, cn, 0.2, DTIMB);
  for (const u of [cu - 5, cu + 3]) { c.Beam(u, WT + 0.1, B.n0 + 0.4, u, ridgeY - 0.3, cn, 0.16, LTIMB); c.Beam(u, WT + 0.1, B.n1 - 0.4, u, ridgeY - 0.3, cn, 0.16, LTIMB); }
  /* two stone hearths on the east wall (bloomery hearths), chimney stacks through the roof */
  for (const hn of [14.0, 18.0]) { const hk = c.sub(B.u1 - 1.3, Y0 + 0.34, hn, 0); hk.B(2.0, 1.1, 2.2, STONE, 0, 0.55, 0); hk.B(1.1, 0.7, 1.4, '#14100d', -0.55, 0.45, 0); hk.B(1.9, 0.05, 2.1, DSTONE, 0, 1.12, 0);
    hk.B(1.0, 0.12, 1.3, '#ff6a10', -0.1, 1.2, 0, 0, 0, 0, 'g'); hk.B(0.7, 0.1, 0.9, '#ffd36a', -0.1, 1.28, 0, 0, 0, 0, 'g'); hk.B(1.6, 1.0, 1.8, DSTONE, 0.35, 1.7, 0); hk.B(1.2, 1.4, 1.4, STONE, 0.5, 2.9, 0); hk.B(0.95, 3.2, 1.05, STONE, 0.55, 5.0, 0); hk.B(1.15, 0.22, 1.25, DSTONE, 0.55, 6.7, 0);
    for (let i = 0; i < 6; i++) hk.B(0.5, 0.18, 0.5, i % 2 ? '#a19d92' : '#7b776d', -0.5 + (i % 3) * 0.5, 0.3 + (i % 2) * 0.4, -0.99 - 0.0, 0); }
  /* tool wall, iron bars, charcoal bin, quench tub, ore bin, barrels */
  for (let i = 0; i < 5; i++) c.B(0.08, 0.08, 1.4, '#4a4a52', B.u0 + 2 + i * 0.3, Y0 + 1.3 + i * 0.12, B.n1 - 0.25, 0, 0, 0); c.B(2.4, 0.1, 0.1, LTIMB, 13.2, Y0 + 2.0, B.n1 - 0.2);
  for (let i = 0; i < 4; i++) { c.B(0.05, 0.9, 0.05, IRON, 12 + i * 0.5, Y0 + 1.4, B.n1 - 0.2); c.B(0.12, 0.2, 0.05, IRON, 12 + i * 0.5, Y0 + 0.9, B.n1 - 0.2); }
  c.B(2.2, 1.0, 1.3, DTIMB, 15.8, Y0 + 0.82, B.n1 - 0.85); c.B(2.0, 0.5, 1.1, CHAR, 15.8, Y0 + 1.35, B.n1 - 0.85); for (let i = 0; i < 6; i++) c.Sp(0.26, CHAR, 15.2 + i * 0.25, Y0 + 1.6 + (i % 2) * 0.1, B.n1 - 0.85 + ((i * 3) % 3 - 1) * 0.2, 1, 0.8, 1);
  c.Cy(0.5, 0.45, 0.6, '#3a2f26', 11.2, Y0 + 0.62, 21.0, 12); c.Cy(0.44, 0.44, 0.04, '#2d6a78', 11.2, Y0 + 0.9, 21.0, 12);
  for (let i = 0; i < 9; i++) c.Sp(0.34 + (i % 3) * 0.06, i % 2 ? '#6a3a28' : '#58301f', B.u0 + 0.9 + (i % 3) * 0.55, Y0 + 0.5 + Math.floor(i / 3) * 0.2, 20.6 - Math.floor(i / 3) * 0.4, 1.1, 0.75, 1);
  c.Cy(0.4, 0.4, 0.9, '#6b4a2f', 8.0, Y0 + 0.78, 21.2, 12); c.Cy(0.4, 0.4, 0.9, '#6b4a2f', 7.2, Y0 + 0.78, 21.4, 12); for (const yy of [0.5, 1.0]) for (const uu of [8.0, 7.2]) c.Cy(0.42, 0.42, 0.05, IRON, uu, Y0 + 0.3 + yy * 0.7, uu === 8.0 ? 21.2 : 21.4, 12);
  /* anvil (head-end of the trip hammer) */
  c.Cy(0.38, 0.42, 0.45, '#5a4332', 9.5, Y0 + 0.55, 20.4, 10); c.B(0.5, 0.18, 0.6, IRON, 9.5, Y0 + 0.855 - 0.05, 20.4); c.B(0.2, 0.1, 0.5, IRON, 9.5, Y0 + 0.78, 20.9, 0, 0, 0.3);
  /* hammer post and the sill block under the helve pivot */
  c.B(0.4, 1.8, 0.4, TIMB, 9.0, Y0 + 1.2, 18.4); c.B(0.4, 1.8, 0.4, TIMB, 10.0, Y0 + 1.2, 18.4); c.B(1.5, 0.3, 0.5, DTIMB, 9.5, Y0 + 2.15, 18.4);
  /* wheel pit: stone walls either side of the wheel and the stone-lined tailrace opening */
  c.B(0.4, 1.6, 4.6, DSTONE, 3.85, Y0 - 0.1, 13.0); c.B(0.4, 1.6, 4.6, DSTONE, 5.75, Y0 - 0.1, 13.0); c.B(1.9, 0.3, 4.8, '#463f39', 4.8, Y0 - 0.85, 13.0);
}
function wheelAndHammer() {
  const wy = Y0 + 2.25, R = 1.7;
  const wheel = cap(c => { for (const sx of [-0.55, 0.55]) { for (let k = 0; k < 16; k++) { const a = k * Math.PI * 2 / 16, b = (k + 1) * Math.PI * 2 / 16; c.Beam(sx, Math.cos(a) * R, Math.sin(a) * R, sx, Math.cos(b) * R, Math.sin(b) * R, 0.16, TIMB); } for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.Beam(sx, Math.cos(a) * R, Math.sin(a) * R, sx, -Math.cos(a) * R, -Math.sin(a) * R, 0.11, LTIMB); } }
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) * Math.PI * 2 / 16; c.B(1.1, 0.07, 0.4, '#7a5c3c', 0, Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0, 0, a); }
    c.Cy(0.3, 0.3, 1.5, DTIMB, 0, 0, 0, 12, 0, Math.PI / 2); c.B(8.0, 0.22, 0.22, DTIMB, 4.2, 0, 0); /* axle through the wall to the cam shaft */
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.B(0.28, 0.9, 0.28, '#2c2c31', 4.7, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, 0, a); } }); wheel.position.set(4.8, wy, 13.0); ROOT.add(wheel);
  const helve = cap(c => { c.B(0.3, 0.3, 7.8, LTIMB, 0, 0, -1.7); c.B(0.5, 0.2, 0.5, IRON, 0, 0.0, -5.2); c.B(0.62, 0.5, 0.58, IRON, 0, -0.4, 2.0); c.B(0.2, 0.3, 0.2, '#2c2c31', 0, -0.05, 1.9); }); helve.position.set(9.5, Y0 + 1.55, 18.4); ROOT.add(helve);
  ANIM.push((t) => { const ang = t * 0.9; wheel.rotation.x = ang; const ph = ((ang * 4 / (Math.PI * 2)) % 1 + 1) % 1; const lift = ph < 0.6 ? Math.sin(ph / 0.6 * Math.PI / 2) : Math.max(0, 1 - (ph - 0.6) / 0.08); helve.rotation.x = -0.16 * lift; });
}

const THAL = [[70, -110], [50, -90], [30, -70], [20, -60], [10, -50], [2, -40], [-3, -28], [-5, -18]];
function dam(c, CREST, DN, FY) {
  const bot = PL - 2.4, h = CREST - bot, my = (CREST + bot) / 2, uNotch = [-4.5, -1.5];
  c.B(4.5, h, 2.2, STONE, -6.75, my, DN); c.B(14.5, h, 2.2, STONE, 5.75, my, DN); c.B(3.0, PL - 0.15 - bot, 2.2, DSTONE, -3.0, (PL - 0.15 + bot) / 2, DN);
  c.B(4.6, 0.26, 2.5, TIMB, -6.75, CREST + 0.13, DN); c.B(14.6, 0.26, 2.5, TIMB, 5.75, CREST + 0.13, DN);
  c.B(4.5, h * 0.75, 0.14, LTIMB, -6.75, my + 0.3, DN - 1.16); c.B(14.5, h * 0.75, 0.14, LTIMB, 5.75, my + 0.3, DN - 1.16);
  for (let i = 0; i < 7; i++) c.B(0.22, h * 0.8, 0.22, DTIMB, -8.4 + i * 3.6, my + 0.2, DN - 1.25); c.B(2.9, 0.3, 0.3, DTIMB, -3, PL - 0.1, DN - 1.1);
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.85, 0.85]) c.B(0.3, FY + 1.0 - CREST, 0.3, TIMB, 4.8 + sx, CREST + (FY + 1.0 - CREST) / 2, DN + sz);
  c.B(2.2, 0.3, 2.0, DTIMB, 4.8, FY + 1.05, DN); c.B(2.2, 0.3, 0.3, DTIMB, 4.8, FY - 0.7, DN - 0.9); c.B(1.4, 0.5, 1.0, LTIMB, 4.8, FY + 1.4, DN); c.Cy(0.3, 0.3, 0.08, IRON, 4.8, FY + 1.7, DN, 12, Math.PI / 2, 0);
  c.B(0.9, FY - CREST - 0.6, 1.2, LTIMB, 4.8, CREST + (FY - CREST) / 2 - 0.3, DN - 0.1);
  const cu = -3, cn = -9.4, g = gh(cu, cn) - 0.25; c.B(3.4, 2.1, 1.1, STONE, cu, g + 1.05, cn); c.B(2.2, 1.5, 1.2, '#0c0a08', cu, g + 0.75, cn - 0.05); for (let i = 0; i < 7; i++) c.B(0.45, 0.35, 1.15, i % 2 ? DSTONE : '#a19d92', cu - 1.35 + i * 0.45, g + 1.9, cn);
  const gd = gh(-3, DN + 1.8) - 0.05; const wf = new THREE.Mesh(new THREE.PlaneGeometry(2.9, Math.max(0.6, PL - gd)), new THREE.MeshBasicMaterial({map: wfTex(), transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false})); wf.position.set(-3, (PL + gd) / 2, DN + 1.15); ROOT.add(wf); G.meshes++; FLOWS.push([wf.material.map, 0.9]);
  const pts = THAL.map(p => FWL(p[0], p[1])), lim = DN - 1.1, keep = []; for (let i = 0; i < pts.length; i++) { if (pts[i][1] < lim) keep.push(pts[i]); else { const a = pts[i - 1], b = pts[i], t = (lim - a[1]) / (b[1] - a[1]); keep.push([a[0] + (b[0] - a[0]) * t, lim]); break; } }
  if (keep[keep.length - 1][1] < lim - 0.01) keep.push([keep[keep.length - 1][0] - 0.25 * (lim - keep[keep.length - 1][1]) / 3, lim]); const pond = keep.slice(2), pw = pond.map((p, i) => 5 + 11 * i / Math.max(1, pond.length - 1)); const pt = waterTex(4); FLOWS.push([pt, 0.02]); ribbon(pond, pw, () => PL, pt, 0.85);
  const rv = keep.slice(0, 3); const rt = waterTex(6); FLOWS.push([rt, 0.06]); ribbon(rv, 3.6, (u, n) => gh(u, n) + 0.14, rt, 0.88);
  const gd2 = gh(-3, DN + 2.4) + 0.12; const bt = waterTex(2); FLOWS.push([bt, 0.1]); ribbon([[-3, DN + 1.8], [-3, -10.1]], 3.2, (u, n) => gh(u, n) + 0.12, bt, 0.88);
  }
const FLOWS = [];
let _wfTex = null; function wfTex() { if (!_wfTex) { _wfTex = waterTex(1); _wfTex.repeat.set(1, 2); } return _wfTex; }
function flumeAndCanal(c, FY, DN) {
  const n0 = DN, n1 = 12.9, L = n1 - n0, mid = (n0 + n1) / 2;
  c.B(1.0, 0.12, L, LTIMB, 4.8, FY - 0.06, mid); for (const sx of [-0.5, 0.5]) c.B(0.1, 0.6, L, LTIMB, 4.8 + sx, FY + 0.24, mid); c.B(0.7, 0.12, 0.7, DTIMB, 4.8, FY - 0.15, n1 - 0.2);
  for (let n = n0 + 2; n < n1; n += 4) { if (n > -5.6 && n < 5.6) continue; const g = gh(4.8, n); for (const sx of [-0.55, 0.55]) c.B(0.24, FY - g, 0.24, TIMB, 4.8 + sx, g + (FY - g) / 2, n); c.B(1.6, 0.2, 0.3, DTIMB, 4.8, FY - 0.25, n); c.Beam(4.8 - 0.55, g + 0.3, n, 4.8 + 0.55, FY - 0.3, n, 0.1, LTIMB); }
  for (const sx of [-0.45, 0.45]) c.B(0.3, 0.4, 12.4, DTIMB, 4.8 + sx, FY - 0.32, 0); for (const n of [-5.4, 5.4]) { const g = gh(4.8, n); for (const sx of [-0.7, 0.7]) c.B(0.34, FY - g - 0.1, 0.34, TIMB, 4.8 + sx, g + (FY - g - 0.1) / 2, n); }
  const ft = waterTex(8); FLOWS.push([ft, 0.35]); ribbon([[4.8, n0 + 0.5], [4.8, n1 - 0.1]], 0.78, () => FY + 0.2, ft, 0.9);
  const tt = waterTex(8); FLOWS.push([tt, 0.12]); const tp = [[-3, 6.6], [-1, 8], [2.5, 9.5], [4.8, 11], [4.8, 16], [4.2, 21], [-2, 25], [-12, 26], [-24, 23], [-38, 25], [-50, 30], [-58, 35], [-65, 40]];
  c.B(3.4, 2.1, 1.1, STONE, -3, gh(-3, 6.2) + 0.7, 6.2); c.B(2.2, 1.5, 1.2, '#0c0a08', -3, gh(-3, 6.2) + 0.4, 6.3);
  ribbon(tp, 3.2, (u, n) => gh(u, n) + 0.12, tt, 0.88);
}
function tree(c, u, n, kind) { const g = gh(u, n);
  if (kind === 'oak') { c.Cy(0.55, 0.85, 3.4, BARK, u, g + 1.7, n, 9); for (let k = 0; k < 5; k++) { const a = k * 1.26; c.Beam(u, g + 2.8, n, u + Math.cos(a) * 2.4, g + 4.6, n + Math.sin(a) * 2.4, 0.34, BARK); c.Sp(2.5, k % 2 ? DLEAF : '#3a5f26', u + Math.cos(a) * 2.6, g + 5.2 + (k % 2) * 0.4, n + Math.sin(a) * 2.6, 1, 0.72, 1); } c.Sp(3.3, DLEAF, u, g + 6.3, n, 1, 0.7, 1); }
  else { c.Cy(0.32, 0.5, 6.2, BARK, u, g + 3.1, n, 9); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, dx = Math.cos(a) * 2.2, dz = Math.sin(a) * 2.2; c.Beam(u, g + 5.6, n, u + dx, g + 9.0, n + dz, 0.26, BARK); c.Sp(2.3, k % 2 ? LEAF : '#4a7a30', u + dx * 1.2, g + 9.6, n + dz * 1.2, 1, 0.8, 1); } c.Sp(2.4, LEAF, u, g + 11.0, n, 1, 0.85, 1); c.Sp(1.8, '#4a7a30', u + 0.5, g + 12.2, n - 0.4, 1, 0.9, 1); } }
function trees(c) { tree(c, -11, -17, 'elm'); tree(c, -15, -11.5, 'elm'); tree(c, -11.5, -6.2, 'elm'); tree(c, -19.5, -16, 'oak');
  const bd = board(c, -7.5, -7.6, 0, 2.3, 1.2, textTex(768, 400, '#e9e4d4', '#2b2118', [{t: 'THE DAM TREES', s: 46}, {t: "Three elms and an oak stood on one side of the dam, as the Rev. Peres Fobes described the site in 1793.", s: 30, w: 1, b: false}], DTIMB), 0.5); }
function garrison(c) { const gx = 40, gn = 19; let hm = -1e9; for (const u of [34, 40, 46]) for (const n of [14, 19, 24]) hm = Math.max(hm, gh(u, n)); const Y = hm + 0.05;
  c.B(10, 1.1, 7, DSTONE, gx, Y - 0.45, gn); c.B(9, 2.8, 6, '#6a4e34', gx, Y + 0.1 + 1.4, gn); for (let i = 1; i < 9; i++) { c.B(0.04, 2.8, 6.02, DTIMB, gx - 4.5 + i, Y + 1.5, gn); }
  c.B(9.9, 2.6, 6.9, '#7a5a3b', gx, Y + 2.9 + 1.3, gn); for (let i = 1; i < 10; i++) c.B(0.04, 2.6, 6.92, DTIMB, gx - 4.95 + i, Y + 4.2, gn); for (let i = 0; i < 10; i++) { c.B(0.2, 0.3, 0.7, DTIMB, gx - 4.4 + i * 0.98, Y + 2.85, gn - 3.2); c.B(0.2, 0.3, 0.7, DTIMB, gx - 4.4 + i * 0.98, Y + 2.85, gn + 3.2); } c.B(9.9, 0.2, 6.9, DTIMB, gx, Y + 2.9, gn);
  c.B(1.1, 2.1, 0.1, '#2f2118', gx, Y + 1.15, gn - 3.03); c.B(1.3, 0.14, 0.2, DTIMB, gx, Y + 2.25, gn - 3.05); for (const [sx, sy] of [[-3, 1.5], [3, 1.5], [-1.6, 4.3], [1.6, 4.3], [-3.6, 4.3], [3.6, 4.3]]) { c.B(0.14, 0.5, 0.08, '#0d0a08', gx + sx, Y + sy, sy > 3 ? gn - 3.5 : gn - 3.04); }
  for (const sx of [-4.4, -2.0, 2.0, 4.4]) { c.B(0.5, 0.95, 0.05, '#35503a', gx + sx - 0.5, Y + 4.4, gn - 3.5); }
  const ang = 0.9, run = 3.45 + 0.5, sl = run / Math.cos(ang) + 0.1, ey = Y + 5.5 - 0.5 * Math.tan(ang), ry = ey + run * Math.tan(ang);
  c.B(10.8, 0.2, sl, SHING, gx, (ey + ry) / 2, gn - run / 2, 0, 0, -ang); c.B(10.8, 0.2, sl, SHING, gx, (ey + ry) / 2, gn + run / 2, 0, 0, ang); c.B(10.9, 0.2, 0.4, DTIMB, gx, ry + 0.05, gn);
  for (const u of [gx - 4.95, gx + 4.95]) c.Tri([u, Y + 5.5, gn - 3.45], [u, Y + 5.5, gn + 3.45], [u, ry, gn], '#6a4d33'); c.B(1.4, 5.5, 1.3, STONE, gx + 2.5, Y + 6.0, gn + 0.5); c.B(1.6, 0.25, 1.5, DSTONE, gx + 2.5, Y + 8.8, gn + 0.5);
  const post = (u, n) => { const g = gh(u, n); c.Cy(0.11, 0.13, 3.3, DTIMB, u, g + 1.55, n, 6); c.Cy(0, 0.11, 0.4, DTIMB, u, g + 3.4, n, 6); };
  for (let u = 29.5; u <= 52; u += 0.34) { if (u > 38.6 && u < 41.4) continue; post(u, 9); post(u, 29.3); } for (let n = 9; n <= 29.3; n += 0.34) post(52, n);
  for (const u of [38.6, 41.4]) c.B(0.4, 4.0, 0.4, TIMB, u, gh(u, 9) + 1.9, 9); c.B(3.2, 0.3, 0.45, TIMB, 40, gh(40, 9) + 3.9, 9);
  const g0 = gh(52, 9), tk = [[51, 8], [53.4, 8], [51, 10.4], [53.4, 10.4]]; for (const p of tk) c.B(0.3, 5.2, 0.3, TIMB, p[0], g0 + 2.4, p[1]); c.B(3.2, 0.2, 3.2, LTIMB, 52.2, g0 + 3.9, 9.2); for (const sx of [-1.5, 1.5]) { c.B(0.1, 0.9, 3.0, DTIMB, 52.2 + sx, g0 + 4.4, 9.2); c.B(3.0, 0.9, 0.1, DTIMB, 52.2, g0 + 4.4, 9.2 + sx); } c.B(3.8, 0.2, 3.8, SHING, 52.2, g0 + 5.5, 9.2); c.Beam(50.5, g0 + 5.0, 7.5, 52.2, g0 + 6.3, 9.2, 0.12, DTIMB);
  const tx = textTex(900, 560, '#e9e4d4', '#2b2118', [{t: 'LEONARD GARRISON', s: 56}, {t: '(reconstruction)', s: 34, b: false}, {t: "During King Philip's War (1675-76) the Leonard house beside the iron works was a garrison. Neighbours sheltered here behind a stockade; the forge stood idle for about two years.", s: 34, w: 1, b: false, a: 'left'}], DTIMB); board(c, 33, 7.4, Math.PI, 2.7, 1.7, tx, 0.7); }
function pavilion(c) { const cu = 27, n0 = 11.5, n1 = 14.7; let hm = -1e9; for (const u of [23, 27, 31]) for (const n of [11, 13, 15]) hm = Math.max(hm, gh(u, n)); const Y = hm + 0.05;
  c.B(8.6, 0.8, 4.6, DSTONE, cu, Y - 0.35, 13.1); c.B(8.2, 0.12, 4.2, '#9a8a6c', cu, Y + 0.12, 13.1);
  for (const u of [cu - 3.8, cu + 3.8]) for (const n of [n0 + 0.2, n1 - 0.2]) c.B(0.3, 3.4, 0.3, TIMB, u, Y + 1.8, n); c.B(8.0, 3.0, 0.16, '#7a5c3c', cu, Y + 1.7, n1 - 0.05); c.B(8.2, 0.3, 0.3, DTIMB, cu, Y + 3.5, n0 + 0.2); c.B(8.2, 0.3, 0.3, DTIMB, cu, Y + 3.5, n1 - 0.2);
  c.B(9.2, 0.2, 4.4, SHING, cu, Y + 4.2, 13.2, 0, 0, -0.18); c.B(9.0, 0.2, 0.5, DTIMB, cu, Y + 4.7, 13.7, 0, 0, 0);
  const fy = Y + 0.18, wz = n1 - 0.18;
  [['James Leonard', 'ironworker, Taunton', '#5a4632', true, true], ['Henry Leonard', 'ironworker, Taunton & Lynn', '#2a2a2a', false, false], ['Thomas Leonard', 'manager 1683-1713', '#7a5a3a', false, false], ['Samuel Leonard', 'manager to 1745', '#4a3a2a', true, false], ['Ralph Russell', 'ironworker, Taunton', '#33281d', false, true]].forEach((p, i) => { const u = cu - 3.2 + i * 1.6, tex = portraitTex(p[0], p[1], p[2], p[3], p[4]); c.B(0.94, 1.32, 0.06, GLD, u, fy + 2.2, wz - 0.01); plane(0.82, 1.15, tex, u, fy + 2.2, wz - 0.06, Math.PI); });
  const pan = (u, t) => { c.B(2.46, 1.32, 0.06, DTIMB, u, fy + 0.85, wz - 0.01); plane(2.34, 1.2, t, u, fy + 0.85, wz - 0.06, Math.PI); };
  pan(cu - 2.7, textTex(640, 320, '#f1e8cf', '#2b2118', [{t: 'IN HONOR OF THE LEONARDS', s: 30}, {t: 'James, Henry, Thomas and Samuel Leonard, and Ralph Russell, ironworkers of Taunton. They are long gone, and it is 2037: this works stands as their memorial. "Where you can find iron-works, there you will find a Leonard."', s: 22, w: 1, b: false, a: 'left'}], GLD));
  pan(cu, textTex(640, 320, '#f1e8cf', '#2b2118', [{t: 'THE SCOTS AT SAUGUS', s: 30}, {t: "In 1650 Cromwell's army took thousands of Scottish soldiers prisoner at the Battle of Dunbar. Some were sent to Massachusetts and put to work, many at the Saugus Iron Works, where the Leonards had also worked. Our Scottish forge hands cheer for them at the evening ceilidh.", s: 20, w: 1, b: false, a: 'left'}], '#0b4ea2'));
  pan(cu + 2.7, textTex(640, 320, '#f1e8cf', '#2b2118', [{t: 'HOW IT WORKS', s: 30}, {t: "Bog ore from the Raynham bogs and the Two Mile meadows, melted with charcoal in two hearths, then hammered under the water-driven trip hammer: 20 to 30 tons of iron a year, 1656 to 1876. The portraits are artist's impressions; no likenesses survive.", s: 20, w: 1, b: false, a: 'left'}], GLD));
  board(c, cu, 10.2, Math.PI, 2.5, 0.7, textTex(768, 220, NAV, '#f3e3a0', [{t: 'HERITAGE CORNER', s: 56}], GLD), 2.4);
}
function parkAndSigns(c) {
  const ay = gh(0.8, 8.4); c.B(1.6, 0.5, 1.6, STONE, 0.8, ay + 0.1, 8.4); c.Cy(0.1, 0.11, 2.4, IRON, 0.8, ay + 1.5, 8.4, 8); c.B(1.7, 0.12, 0.12, IRON, 0.8, ay + 2.3, 8.4); c.Beam(0.8, ay + 0.4, 8.4, 0.1, ay + 0.9, 8.4, 0.12, IRON); c.Beam(0.8, ay + 0.4, 8.4, 1.5, ay + 0.9, 8.4, 0.12, IRON); c.B(1.0, 0.12, 0.12, IRON, 0.8, ay + 0.5, 8.4); c.B(0.34, 0.34, 0.1, IRON, 0.8, ay + 2.75, 8.4); c.B(0.5, 0.06, 0.1, IRON, 0.8, ay + 2.7, 8.4);
  const gy = gh(-2.5, 8.0); c.Sp(0.9, '#8a867d', -2.5, gy + 0.3, 8.0, 1.5, 0.9, 1.0); c.Sp(0.7, '#9a968c', -2.2, gy + 0.55, 8.1, 1.2, 0.9, 0.9);
  plane(1.7, 1.15, textTex(640, 430, '#5a3f1c', '#f3e3a0', [{t: 'IN HONOR', s: 42}, {t: "The Leonard family ironworkers of Taunton: James, Henry, Thomas and Samuel, and Ralph Russell. Rebuilt in 2037 as a working memorial.", s: 27, w: 1, b: false}], '#f3e3a0'), -2.5, gy + 0.95, 7.25, Math.PI, -0.18);
  board(c, 9.0, 8.0, Math.PI, 3.2, 2.2, textTex(1000, 690, '#e9e4d4', '#2b2118', [{t: 'LEONARD IRON WORKS', s: 66}, {t: '1656 reconstruction, modeled on the Saugus Iron Works', s: 34, c: '#7a1b2b', b: false}, {t: "In 1652 Taunton voted to build an iron works on bog ore, and hired James and Henry Leonard and Ralph Russell. This two-hearth, water-powered bloomery makes 20-30 tons of iron a year from bog ore of the Raynham and Two Mile meadows. A Leonard garrison stood here in King Philip's War (1675-76). The works ran until 1876.", s: 33, w: 1, b: false, a: 'left'}, {t: 'No original 1656 drawings survive, so this is a reconstruction. Rebuilt in 2037.', s: 28, c: '#5a4632', b: false, w: 1}], DTIMB), 0.8);
  board(c, 14.8, 8.0, Math.PI, 2.2, 1.5, textTex(760, 520, '#14233e', '#f3e3a0', [{t: 'MEET THE 2037 CREW', s: 44}, {t: 'Smiths, forge hands, bog-ore diggers and visitors: all invented characters, not historical figures. Some of the hands are Scottish. Ask them about the ceilidh.', s: 29, w: 1, b: false}], GLD), 0.8);
  /* ore mound, handcart, ore sign */
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = (i % 5) * 0.55; c.Sp(0.7 - (i % 4) * 0.08, i % 3 ? ORE : '#58301f', 6.0 + Math.cos(a) * r, gh(6, 28) + 0.35 + (i % 4) * 0.2, 28 + Math.sin(a) * r, 1.2, 0.75, 1.1); }
  const cy = gh(10, 28); c.B(1.6, 0.5, 1.0, '#7a5c3c', 10, cy + 0.75, 28.6); for (let i = 0; i < 5; i++) c.Sp(0.3, ORE, 9.5 + i * 0.25, cy + 1.1, 28.6 + (i % 2) * 0.2, 1, 0.7, 1); for (const sz of [-0.55, 0.55]) c.Cy(0.4, 0.4, 0.08, DTIMB, 10, cy + 0.4, 28.6 + sz, 12, Math.PI / 2, 0); c.B(0.06, 0.06, 1.2, LTIMB, 11, cy + 0.85, 28.2, 0, 0, 0);
  board(c, 3.2, 25.6, Math.PI / 2, 1.9, 0.9, textTex(700, 330, '#3a2418', '#f3e3a0', [{t: 'BOG ORE', s: 44}, {t: 'dug from the Raynham bogs and the Two Mile meadows', s: 26, w: 1, b: false}], GLD), 0.5);
  board(c, 14, 29.8, Math.PI / 2, 2.2, 1.2, textTex(780, 410, NAV, '#f3e3a0', [{t: "FORGE HANDS' CEILIDH", s: 46}, {t: 'Evenings by the fire. Music, dancing, all ages welcome. (fictional 2037 crew)', s: 28, w: 1, b: false}], RED), 0.6);
}

function crew() {
  const FL = Y0 + 0.33; const people = [];
  const ex = (fn) => fn;
  /* inside the forge */
  const gus = figure({u: 8.1, n: 20.0, y: FL, ry: Math.PI / 2, name: 'Gus Campbell', role: 'smith \u00b7 from Glasgow', skin: '#e0b896', hair: '#b5651d', shirt: '#3a4a66', pants: '#2c3340', apron: true, glove: '#5a4632', scarf: true, saltire: true, anim: 'tongs',
    exR: c => { c.B(0.04, 1.0, 0.04, IRON, 0, -1.05, 0); c.B(0.22, 0.17, 0.22, '#ff8a1f', 0, -1.6, 0, 0, 0, 0, 'g'); }, exL: c => c.B(0.04, 0.8, 0.04, IRON, 0, -1.0, 0)});
  const fiona = figure({u: 13.0, n: 15.55, y: FL, ry: Math.PI / 2, name: 'Fiona MacLeod', role: 'forge hand \u00b7 from Inverness', skin: '#f0c8a8', hair: '#a8451c', shirt: '#5a6e48', pants: '#3b4252', apron: true, glove: '#5a4632', scarf: true, saltire: true, anim: 'pump'});
  const marcus = figure({u: 13.0, n: 16.4, y: FL, ry: Math.PI / 2, name: 'Marcus Bell', role: 'forge hand', skin: '#8a5a3c', hair: '#1c1612', shirt: '#7a3a2a', pants: '#3b4252', apron: true, glove: '#5a4632', anim: 'pump'});
  const dana = figure({u: 15.0, n: 13.9, y: FL, ry: Math.PI / 2, name: 'Dana Ortiz', role: 'master smith', skin: '#c58c5e', hair: '#241a14', shirt: '#2a5a6e', pants: '#3b3b44', apron: true, glove: '#5a4632', hat: '#3a3a3e', anim: 'stir', exR: c => c.B(0.04, 1.5, 0.04, IRON, 0, -1.2, 0)});
  /* yard: bog-ore diggers and the ore hauler */
  const tomas = figure({u: 7.6, n: 27.0, ry: -Math.PI / 2, name: 'Tom\u00e1s Rivera', role: 'bog-ore digger', skin: '#b98660', hair: '#1c1612', shirt: '#6a5a2a', pants: '#4a4036', glove: '#5a4632', hat: '#5a4a32', anim: 'dig', exR: c => { c.B(0.04, 1.2, 0.04, LTIMB, 0, -1.0, 0); c.B(0.24, 0.32, 0.03, IRON, 0, -1.7, 0); }, exL: c => c.B(0.04, 0.5, 0.04, LTIMB, 0, -0.6, 0)});
  const kofi = figure({u: 4.0, n: 29.6, ry: -Math.PI / 2 + 0.6, name: 'Kofi Mensah', role: 'bog-ore digger', skin: '#5a3a28', hair: '#14100c', shirt: '#2a6a5a', pants: '#4a4036', glove: '#5a4632', anim: 'dig', exR: c => { c.B(0.04, 1.2, 0.04, LTIMB, 0, -1.0, 0); c.B(0.24, 0.32, 0.03, IRON, 0, -1.7, 0); }, exL: c => c.B(0.04, 0.5, 0.04, LTIMB, 0, -0.6, 0)});
  const morag = figure({u: 11.4, n: 28.3, ry: -Math.PI / 2, name: 'Morag Fraser', role: 'ore hauler \u00b7 from Skye', skin: '#f2d0b0', hair: '#7a3a1a', shirt: '#4a6a8a', pants: '#3b4252', glove: '#5a4632', scarf: true, saltire: true, anim: 'carry'});
  /* visitors at the heritage corner */
  const ellen = figure({u: 25.8, n: 10.4, ry: 0, name: 'Ellen Ward', role: 'visitor', skin: '#f0c8a0', hair: '#c9a050', shirt: '#d4506a', pants: '#3a5f8a'});
  const ben = figure({u: 27.5, n: 10.3, ry: 0.2, name: 'Ben Cho', role: 'visitor', skin: '#e2b98a', hair: '#1c1612', shirt: '#2a6a8a', pants: '#4a4a50'});
  for (const f of [gus, fiona, marcus, dana, tomas, kofi, morag, ellen, ben]) people.push(f);
  /* bellows (animated top boards) */
  const bel = [15.55, 16.4].map((n, i) => { const grp = cap(c => { c.B(2.3, 0.1, 0.8, LTIMB, -1.2, 0, 0); c.B(2.3, 0.34, 0.78, '#6a4a2a', -1.2, -0.2, 0); c.B(0.08, 1.0, 0.08, LTIMB, -2.3, 0.5, 0); c.B(0.5, 0.08, 0.08, LTIMB, -2.3, 1.0, 0); }); grp.position.set(16.2, FL + 0.95, n); ROOT.add(grp); return grp; });
  const bellowsBase = cap(c => { for (const n of [15.55, 16.4]) { c.B(2.4, 0.18, 0.82, DTIMB, 15.0, FL + 0.55, n); c.B(0.1, 0.6, 0.1, DTIMB, 13.9, FL + 0.28, n); c.B(0.1, 0.6, 0.1, DTIMB, 16.1, FL + 0.28, n); c.Cy(0.06, 0.06, 0.5, IRON, 16.4, FL + 0.9, n, 8, 0, Math.PI / 2); } }); ROOT.add(bellowsBase);
  ANIM.push(t => { bel.forEach((b, i) => { b.rotation.z = -0.13 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * Math.PI)); });
    fiona.aL.rotation.x = -0.95 - 0.3 * Math.sin(t * 2.2); fiona.aR.rotation.x = -0.95 + 0.3 * Math.sin(t * 2.2);
    marcus.aL.rotation.x = -0.95 - 0.3 * Math.sin(t * 2.2 + Math.PI); marcus.aR.rotation.x = -0.95 + 0.3 * Math.sin(t * 2.2 + Math.PI);
    gus.aR.rotation.x = -1.25 + 0.05 * Math.sin(t * 1.3); gus.aL.rotation.x = -1.15 + 0.04 * Math.sin(t * 1.3 + 1); gus.g.rotation.z = 0.02 * Math.sin(t * 0.9);
    dana.aR.rotation.x = -1.15 + 0.12 * Math.sin(t * 1.8); dana.aR.rotation.z = 0.1 * Math.sin(t * 0.9); dana.aL.rotation.x = -0.25;
    for (const [d, ph] of [[tomas, 0], [kofi, 1.7]]) { const s = Math.sin(t * 1.5 + ph); d.aR.rotation.x = -1.0 - 0.4 * s; d.aL.rotation.x = -0.9 - 0.4 * s; d.g.rotation.x = 0.06 * s; }
    morag.aL.rotation.x = -0.7; morag.aR.rotation.x = -0.7; });
  G.crew = people.length;
}
function ceilidh(c) {
  const CC = [24, 34]; let hm = -1e9; for (let a = 0; a < 6.3; a += 0.8) hm = Math.max(hm, gh(CC[0] + Math.cos(a) * 3, CC[1] + Math.sin(a) * 3)); const yC = hm + 0.02, TAU = Math.PI * 2;
  c.Cy(5.4, 5.6, 0.1, '#7a6a52', CC[0], yC - 0.03, CC[1], 28);
  for (let k = 0; k < 14; k++) { const a = k * TAU / 14; c.B(0.5, 0.36, 0.42, k % 2 ? STONE : DSTONE, CC[0] + Math.cos(a) * 1.55, yC + 0.18, CC[1] + Math.sin(a) * 1.55, -a); }
  c.Cy(1.25, 1.25, 0.05, '#ff5a0a', CC[0], yC + 0.07, CC[1], 16, 0, 0, 'g'); c.Cy(0.8, 0.8, 0.06, '#ffd36a', CC[0], yC + 0.1, CC[1], 16, 0, 0, 'g');
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; c.Beam(CC[0] + Math.cos(a) * 1.0, yC + 0.15, CC[1] + Math.sin(a) * 1.0, CC[0] + Math.cos(a) * 0.15, yC + 1.5, CC[1] + Math.sin(a) * 0.15, 0.2, '#4a3524'); }
  c.Cy(0.16, 0.16, 1.5, CHAR, CC[0], yC + 0.3, CC[1], 8, 0, 1.45); c.Cy(0.14, 0.14, 1.4, CHAR, CC[0], yC + 0.35, CC[1], 8, 1.45, 0.2);
  for (let k = 0; k < 6; k++) { const a = 0.35 + k * 1.0, r = 5.2, bx = CC[0] + Math.cos(a) * r, bz = CC[1] + Math.sin(a) * r; const kk = c.sub(bx, yC, bz, -a); kk.Cy(0.23, 0.23, 2.3, '#6a4a2f', 0, 0.45, 0, 10, Math.PI / 2, 0); for (const sz of [-0.8, 0.8]) kk.Cy(0.2, 0.24, 0.4, '#5a3f28', 0, 0.2, sz, 8); }
  const poles = []; for (let k = 0; k < 4; k++) { const a = 0.78 + k * Math.PI / 2, px = CC[0] + Math.cos(a) * 7.4, pz = CC[1] + Math.sin(a) * 7.4, pg = gh(px, pz); c.Cy(0.08, 0.11, 4.0, TIMB, px, pg + 2.0, pz, 8); c.Cy(0.16, 0.16, 0.08, IRON, px, pg + 4.0, pz, 8); poles.push([px, pg + 3.85, pz]); }
  const bc = ['#ffd36a', '#ff4a4a', '#ffffff', '#6aa0ff']; let bi = 0;
  for (let k = 0; k < 4; k++) { const A = poles[k], B = poles[(k + 1) % 4], S = 9; let prev = null; for (let i = 0; i <= S; i++) { const t = i / S, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t - 0.7 * Math.sin(Math.PI * t); if (prev) c.Beam(prev[0], prev[1], prev[2], x, y, z, 0.02, '#1a1a1a'); if (i > 0 && i < S) c.B(0.1, 0.14, 0.1, bc[bi++ % 4], x, y - 0.12, z, 0, 0, 0, 'g'); prev = [x, y, z]; } }
  for (let k = 0; k < 6; k++) { const a = 0.2 + k * 1.05, lx = CC[0] + Math.cos(a) * 6.3, lz = CC[1] + Math.sin(a) * 6.3, lg = gh(lx, lz); c.Cy(0.045, 0.05, 2.3, DTIMB, lx, lg + 1.15, lz, 6); c.Beam(lx, lg + 2.25, lz, lx + 0.3, lg + 2.25, lz, 0.04, IRON); c.B(0.2, 0.05, 0.2, IRON, lx + 0.3, lg + 2.1, lz); c.B(0.18, 0.26, 0.18, '#ffcf6a', lx + 0.3, lg + 1.93, lz, 0, 0, 0, 'g'); c.B(0.2, 0.04, 0.2, IRON, lx + 0.3, lg + 1.78, lz); }
  /* the crew at the ceilidh */
  const face = (px, pz) => Math.atan2(CC[0] - px, CC[1] - pz);
  const at = (a, r) => [CC[0] + Math.cos(a) * r, CC[1] + Math.sin(a) * r];
  let p = at(3.55, 4.0); const isla = figure({u: p[0], n: p[1], y: gh(p[0], p[1]), ry: face(p[0], p[1]), name: 'Isla Murray', role: 'fiddler \u00b7 from Edinburgh', skin: '#f2d6bc', hair: '#c24a1a', shirt: '#1f5f3a', pants: '#2c3340', scarf: true, saltire: true, anim: 'fiddle',
    exL: c2 => { c2.B(0.16, 0.06, 0.34, '#8a4a1e', 0.02, -0.62, 0.0); c2.B(0.04, 0.04, 0.3, DTIMB, 0.02, -0.62, 0.28); }, exR: c2 => c2.B(0.015, 0.015, 0.75, '#d8c9a0', 0, -0.62, 0.0)});
  p = at(5.75, 4.3); const callum = figure({u: p[0], n: p[1], y: gh(p[0], p[1]), ry: face(p[0], p[1]), name: 'Callum Reid', role: 'piper \u00b7 from Stirling', skin: '#e8c4a0', hair: '#5a3a1a', shirt: '#14233e', pants: '#2c3340', kilt: '#1f5f3a', scarf: true, saltire: true, anim: 'pipe'});
  const bag = cap(cc => { cc.Sp(0.2, '#3a5f2a', 0, 0, 0, 1.0, 1.1, 0.7); cc.B(0.34, 0.03, 0.22, '#b01e2f', 0, 0.02, 0.06); }); bag.position.set(0, 1.12, 0.22); callum.g.add(bag);
  callum.g.add(cap(cc => { cc.Beam(-0.1, 1.25, 0.22, -0.3, 2.0, -0.08, 0.04, '#2a1a10'); cc.Beam(-0.02, 1.25, 0.22, -0.12, 2.05, -0.05, 0.04, '#2a1a10'); cc.Beam(0.06, 1.25, 0.22, 0.04, 2.0, 0.0, 0.04, '#2a1a10'); cc.Beam(0.05, 1.1, 0.26, 0.12, 0.62, 0.34, 0.03, '#2a1a10'); cc.B(0.07, 0.07, 0.07, GLD, -0.3, 2.0, -0.08); }));
  const dn = [['Hamish Ross', 'forge hand \u00b7 from Aberdeen', '#d9a07a', '#a8451c', '#7a3a2a', true], ['Ailsa Stewart', 'forge hand \u00b7 from Dundee', '#f2d0b0', '#5a3a1a', '#5a2a6a', true], ['Priya Nair', 'ore digger', '#a8704a', '#14100c', '#2a6a5a', false], ['Noah Hale', 'visitor', '#f0c8a0', '#3a2a1a', '#d4a02a', false]];
  const dancers = dn.map((d, i) => { const a = i * Math.PI / 2, q = at(a, 2.9); const F = figure({u: q[0], n: q[1], y: yC, ry: 0, name: d[0], role: d[1], skin: d[2], hair: d[3], shirt: d[4], pants: '#3b4252', scarf: d[5], saltire: d[5], kilt: d[0] === 'Hamish Ross' ? '#14233e' : null, anim: 'dance'}); return {F, a0: a}; });
  p = at(0.35, 4.75); const grace = figure({u: p[0], n: p[1], y: gh(p[0], p[1]) + 0.05, ry: face(p[0], p[1]), sit: true, name: 'Grace Tolland', role: 'visitor', skin: '#f2d6bc', hair: '#8a8a90', shirt: '#b04a6a', pants: '#3a5f8a'});
  p = at(1.4, 4.75); const hector = figure({u: p[0], n: p[1], y: gh(p[0], p[1]) + 0.05, ry: face(p[0], p[1]), sit: true, name: 'Hector Gray', role: 'retired smith \u00b7 from Perth', skin: '#e8c4a0', hair: '#c8c8cc', shirt: '#1f5f3a', pants: '#3b3b44', scarf: true, saltire: true});
  G.crew += 8;
  ANIM.push(t => {
    isla.aL.rotation.x = -1.55; isla.aL.rotation.z = -0.35; isla.aR.rotation.x = -1.15; isla.aR.rotation.z = 0.5 * Math.sin(t * 5.2) + 0.1; isla.g.rotation.z = 0.04 * Math.sin(t * 1.7); isla.g.position.y = gh(isla.g.position.x, isla.g.position.z) + 0.02 * Math.abs(Math.sin(t * 2.6));
    callum.aL.rotation.x = -1.05; callum.aL.rotation.z = 0.45; callum.aR.rotation.x = -1.05; callum.aR.rotation.z = -0.45; callum.g.rotation.z = 0.05 * Math.sin(t * 1.4); const bs = 1 + 0.07 * Math.sin(t * 2.2); bag.scale.set(bs, bs, bs);
    dancers.forEach((d, i) => { const a = d.a0 + t * 0.45, r = 2.9, s = Math.sin(t * 3.4 + i); d.F.g.position.set(CC[0] + Math.cos(a) * r, yC + Math.abs(s) * 0.12, CC[1] + Math.sin(a) * r); d.F.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); d.F.aL.rotation.z = -(1.9 + 0.45 * s); d.F.aR.rotation.z = 1.9 - 0.45 * s; d.F.aL.rotation.x = 0.1; d.F.aR.rotation.x = 0.1; });
  });
  fx(CC, yC);
}
function fx(CC, yC) {
  const ft = flameTex(), mk = (x, y, z, w, h, ph) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); s.position.set(x, y, z); s.scale.set(w, h, 1); s.renderOrder = 4; ROOT.add(s); return {s, w, h, ph, y}; };
  const fl = [mk(CC[0], yC + 1.1, CC[1], 1.9, 2.6, 0), mk(CC[0] + 0.3, yC + 0.9, CC[1] - 0.2, 1.4, 2.0, 2), mk(CC[0] - 0.3, yC + 0.8, CC[1] + 0.3, 1.2, 1.7, 4)];
  for (const hn of [14.0, 18.0]) fl.push(mk(16.15, Y0 + 0.34 + 1.55, hn, 0.9, 1.2, hn));
  const lights = []; const lt = (x, y, z, col, I, D) => { const L = new THREE.PointLight(col, I, D, 2); L.position.set(x, y, z); ROOT.add(L); G.lights++; lights.push([L, I]); };
  lt(CC[0], yC + 1.8, CC[1], 0xff8a30, 40, 20); lt(16.4, Y0 + 2.0, 14.0, 0xff7a20, 22, 12); lt(16.4, Y0 + 2.0, 18.0, 0xff7a20, 22, 12);
  const smoke = []; for (const hn of [14.0, 18.0]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), new THREE.MeshBasicMaterial({color: 0x8a8a8e, transparent: true, opacity: 0.4, depthWrite: false})); m.renderOrder = 3; ROOT.add(m); smoke.push({m, hn, k}); }
  ANIM.push(t => {
    for (const f of fl) { const j = 1 + 0.12 * Math.sin(t * 9 + f.ph) + 0.08 * Math.sin(t * 13.7 + f.ph * 2); f.s.scale.set(f.w * (0.95 + 0.07 * Math.sin(t * 7 + f.ph)), f.h * j, 1); }
    lights.forEach(([L, I], i) => { L.intensity = I * (0.9 + 0.1 * Math.sin(t * 8 + i) + 0.06 * Math.sin(t * 17 + i * 3)); });
    for (const s of smoke) { const p = ((t / 5 + s.k / 4) % 1 + 1) % 1; s.m.position.set(17.25 + p * 0.8 + Math.sin(t + s.k) * 0.15, Y0 + 7.0 + p * 3.6, s.hn); const sc = 0.6 + p * 1.8; s.m.scale.set(sc, sc, sc); s.m.material.opacity = 0.42 * (1 - p); }
    for (const f of FLOWS) f[0].offset.y = -(t * f[1]) % 1;
  });
}
/* ---------- spots, menu, boot ---------- */
const yawOf = (fu, fn) => Math.atan2(-(fu * CS + fn * SN), -(-fu * SN + fn * CS)) * 180 / Math.PI;
function ensure() { if (G.built) return true; if (!(window.THREE && W3D.groundAt && (W3D.root || document.querySelector('a-scene')))) return false; try { build(); } catch (e) { G.err = String(e && e.stack || e); console.warn('ironworks', e); return false; } return G.built; }
function go(u, n, fu, fn, msg) { ensure(); const p = L2W(u, n); W3D.teleportTo(p[0], undefined, p[1], yawOf(fu, fn)); if (ROOT) ROOT.visible = true; G.shown = true; hud(msg); }
const SP = {
  ironworks: () => go(11, 5.6, 0, 1, 'Leonard Iron Works (1656 reconstruction): the forge, wheel and trip hammer. Walk in under the open eaves.'),
  garrison: () => go(40, 6.2, 0, 1, "Leonard Garrison (reconstruction), King Philip's War, 1675-76."),
  history: () => go(27, 8.6, 0, 1, 'Heritage Corner: the Leonards, Ralph Russell, and the Scots at Saugus.'),
  ceilidh: () => go(16.5, 30.5, 7.5, 3.5, "Forge Hands' Ceilidh: bonfire, fiddle and pipes. All ages welcome."),
  dam: () => go(4, -5.2, 0, -1, 'The dam and millpond, with the three elms and an oak. The canal flume crosses the great road.')
};
const KEYS = {ironworks: 'ironworks', 'leonard-iron-works': 'ironworks', forge: 'ironworks', 'ironworks-ceilidh': 'ceilidh', ceilidh: 'ceilidh', 'ironworks-garrison': 'garrison', 'ironworks-history': 'history', 'ironworks-dam': 'dam'};
function frameTick(t) { if (!G.built || !ROOT.visible) return; const ts = t / 1000; for (const f of ANIM) f(ts); }
function proxTick() { const r = document.querySelector('#rig'), p = r && r.object3D && r.object3D.position; if (!p) return; const d = Math.hypot(p.x - FX, p.z - FZ); if (!G.built) { if (d < 650) ensure(); return; } const vis = d < 700; if (ROOT.visible !== vis) ROOT.visible = vis; G.shown = vis; }
W3D.fpIronworks = {G, go, spots: SP, ensure, tick: frameTick, on: () => true, stats: () => ({built: G.built, shown: G.shown, meshes: G.meshes, tris: G.tris, figs: G.figs, lights: G.lights, crew: G.crew, err: G.err}), where: () => G.where, frame: {OX, OZ, ROT, FX, FZ, L2W, W2L}};
(function boot() { if (!(window.W3D_READY && W3D.spots && W3D.teleportTo && window.THREE && window.AFRAME)) return setTimeout(boot, 300);
  W3D.spots.ironworks = W3D.spots['leonard-iron-works'] = W3D.spots.forge = SP.ironworks; W3D.spots['ironworks-ceilidh'] = W3D.spots.ceilidh = SP.ceilidh; W3D.spots['ironworks-garrison'] = SP.garrison; W3D.spots['ironworks-history'] = SP.history; W3D.spots['ironworks-dam'] = SP.dam;
  setInterval(() => { try { proxTick(); } catch (e) { G.err = String(e && e.message); } }, 1000);
  if (!AFRAME.components['fp-ironworks-tick']) AFRAME.registerComponent('fp-ironworks-tick', {tick: function (t) { try { frameTick(t); } catch (e) { G.err = String(e && e.stack || e); } }});
  const se = document.querySelector('a-scene'); if (se) { const add = () => se.setAttribute('fp-ironworks-tick', ''); if (se.hasLoaded) add(); else se.addEventListener('loaded', add); }
  const key = KEYS[(QS.get('spot') || '').toLowerCase()]; if (key) { SP[key](); setTimeout(SP[key], 4000); } })();
window.FP_IRONWORKS_MENU = [['ironworks', 'Leonard Iron Works (1656)'], ['ironworks-ceilidh', "Forge Hands' Ceilidh"], ['ironworks-garrison', 'Leonard Garrison'], ['ironworks-history', 'Leonard Heritage Corner'], ['ironworks-dam', 'Iron Works Dam & Elms']];
(function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools');
  if (inbox) window.FP_IRONWORKS_MENU.forEach(([w, l]) => { if (document.querySelector('#ui button[data-w="' + w + '"]')) return; const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l; b.addEventListener('click', e => { e.stopPropagation(); if (typeof window.goWorld === 'function') window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); inbox.appendChild(b); });
  if (!window.__fpIwMenuN) window.__fpIwMenuN = 0; if (++window.__fpIwMenuN < 120) setTimeout(menus, 1500); })();
})();
