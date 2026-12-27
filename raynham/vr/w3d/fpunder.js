/* Raynham home area, below ground (the owner, Sun Nov 29 2026; surface sewer, manholes and drain signs removed Dec 3 2026): a basement room under the Église (King's
   Palace church on the hill) with a kitchen and a cafeteria: serving line, tables, benches. VR layout only (no map data, no labels of any
   real place). Simple geometry, no photos, no people. Spots: ?spot=eglise-sous-sol. */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const TW = 3.2, TH = 3.0, DEPTH = 6.5;
let K = null, built = false, sewG = null, covG = null, bsG = null, stG = null, on = false, M = null;
const SEGS = [], SIGNS = [], MH = {}, OBST = [];
// tunnel route in the home world frame (existing VR grounds); manholes snap to it
const ROUTE = [[451, -396], [846, -366], [862, -120], [930, 0], [948, 150]];
const HOLES = [['lake', 'Lake shore', [451, -396]], ['bank', 'Bank terrace', [846, -366]], ['palais', 'Palace forecourt', [930, 0]], ['eglise', 'Église (west front)', [948, 150]]];
// Église basement (palace-local a/b -> world x = 980 - a, z = b); nave floor Y = 58.05
const Y = 58.05, YB = Y - 4.6, R = {x0: 870, x1: 926, z0: 157, z1: 177}, PX = 907;   // PX: kitchen / cafeteria partition
const ST = {x0: 871.5, x1: 876.5, z0: 157, z1: 159};                                      // stair-house in the north aisle
const S = (x, z) => W3D.terrainH(x, z);
function hud(t) { if (window.JFVR && JFVR.hud) JFVR.hud(t); else if (window.FP_PALAIS && FP_PALAIS.hud) FP_PALAIS.hud(t); }
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function board(parent, title, x, y, z, ry, w, h, o) { o = o || {}; const W = o.tw || 512, H = Math.round(W * h / w);
  const t = ctex(W, H, g => { g.fillStyle = o.bg || '#0b3b4a'; g.fillRect(0, 0, W, H); g.strokeStyle = o.edge || '#ffe08a'; g.lineWidth = Math.max(4, H * 0.06); g.strokeRect(3, 3, W - 6, H - 6);
    g.fillStyle = o.tc || '#ffffff'; let fs = Math.round(H * 0.56); g.font = 'bold ' + fs + 'px system-ui, sans-serif'; while (g.measureText(title).width > W - 30 && fs > 12) { fs -= 2; g.font = 'bold ' + fs + 'px system-ui, sans-serif'; }
    g.textAlign = 'center'; g.fillText(title, W / 2, H / 2 + fs * 0.36); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide, toneMapped: false}));
  m.position.set(x, y, z); m.rotation.y = ry || 0; parent.add(m); if (o.fn) SIGNS.push({m, fn: o.fn, w, h}); return m; }
const button = (p, label, x, y, z, ry, fn, col, w) => board(p, label, x, y, z, ry, w || 2.4, 0.42, {fn, bg: col});
const faceRy = (dx, dz) => Math.atan2(dx, dz), yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 180 / Math.PI;
function add(g, list, mat) { if (list.length) g.add(new THREE.Mesh(K.merge(list), mat)); }
function distSeg(x, z, s) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L2 = dx * dx + dz * dz; let t = L2 ? ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / L2 : 0; t = Math.max(0, Math.min(1, t)); return {d: Math.hypot(x - s.a[0] - t * dx, z - s.a[1] - t * dz), t, p: [s.a[0] + t * dx, s.a[1] + t * dz], y: s.ya + t * (s.yb - s.ya)}; }
function tunnelAt(x, z, m) { let best = null; for (const s of SEGS) { if (x < s.x0 - m - 1 || x > s.x1 + m + 1 || z < s.z0 - m - 1 || z > s.z1 + m + 1) continue; const r = distSeg(x, z, s); if (r.d < m && (!best || r.d < best.d)) best = Object.assign(r, {s}); } return best; }
/* ---------- sewer (removed) ---------- */
function buildSewer() { /* no-op: manholes, iron covers and drain signs taken out */ }
function downHole(id) { /* no-op */ }
function upHole(id) { /* no-op */ }
function toBank() { hud('Bank - banking hall'); if (typeof window.goWorld === 'function') window.goWorld('hall'); else if (W3D.spots && W3D.spots.hall) W3D.spots.hall(); }
/* ---------- Église basement: kitchen + cafeteria (room) ---------- */
function ob(x0, x1, z0, z1, top) { OBST.push({x0, x1, z0, z1, top: YB + (top || 3)}); }
function buildBasement() {
  const g = bsG, cream = [], tile = [], steel = [], dark = [], white = [], wood = [], glass = [], lights = [], red = [];
  const W = R.x1 - R.x0, D = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, H = Y - 0.6 - YB;
  tile.push(K.xform(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), cx, YB + 0.01, cz));
  const ceil = [K.xform(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), cx, YB + H, cz)];
  cream.push(K.box(W + 0.6, H, 0.3, cx, YB, R.z0 - 0.15), K.box(W + 0.6, H, 0.3, cx, YB, R.z1 + 0.15), K.box(0.3, H, D, R.x0 - 0.15, YB, cz), K.box(0.3, H, D, R.x1 + 0.15, YB, cz));
  // partition with a serving pass-through (z 158.6..166) and a kitchen door (z 170..172)
  cream.push(K.box(0.25, H, 1.6, PX, YB, 157.8), K.box(0.25, H, 4, PX, YB, 168), K.box(0.25, H, 5, PX, YB, 174.5), K.box(0.25, H - 2.2, 2, PX, YB + 2.2, 171), K.box(0.25, H - 2.0, 7.4, PX, YB + 2.0, 162.3), K.box(0.25, 0.9, 7.4, PX, YB, 162.3));
  ob(PX - 0.2, PX + 0.2, R.z0, 170); ob(PX - 0.2, PX + 0.2, 172, R.z1);
  // serving line (cafeteria side): counter, tray rail, sneeze guard, food pans, tray stack
  steel.push(K.box(1.0, 0.9, 7.4, PX - 0.65, YB, 162.3), K.box(0.35, 0.05, 7.4, PX - 1.3, YB + 0.82, 162.3)); ob(PX - 1.5, PX, 158.6, 166, 1);
  glass.push(K.xform(new THREE.PlaneGeometry(7.2, 0.45), PX - 0.9, YB + 1.3, 162.3, Math.PI / 2));
  for (let i = 0; i < 6; i++) { (i % 2 ? red : dark).push(K.box(0.5, 0.04, 1.0, PX - 0.6, YB + 0.9, 159.4 + i * 1.18)); }
  white.push(K.box(0.45, 0.4, 0.35, PX - 0.7, YB + 0.9, 165.6));
  board(g, 'SERVING LINE', PX - 0.14, YB + 2.6, 162.3, -Math.PI / 2, 3.0, 0.5, {bg: '#2a1a0c'});
  board(g, 'CAFETERIA', cx - 10, YB + 3.4, R.z1 - 0.05, Math.PI, 3.2, 0.55, {bg: '#2a1a0c'});
  board(g, 'KITCHEN', PX + 0.14, YB + 2.5, 171, Math.PI / 2, 2.0, 0.4, {bg: '#2a1a0c'});
  // cafeteria: 16 long tables + 32 benches (instanced), ceiling light panels
  const tables = [], benches = []; for (const x of [880, 886, 892, 898]) for (const z of [161.5, 165.5, 169.5, 173.5]) { tables.push([x, z]); benches.push([x, z - 0.85], [x, z + 0.85]); ob(x - 1.55, x + 1.55, z - 1.15, z + 1.15, 0.8); }
  const tg = K.merge([K.box(2.8, 0.06, 0.9, 0, 0.72, 0), K.box(0.08, 0.72, 0.08, -1.3, 0, -0.38), K.box(0.08, 0.72, 0.08, 1.3, 0, -0.38), K.box(0.08, 0.72, 0.08, -1.3, 0, 0.38), K.box(0.08, 0.72, 0.08, 1.3, 0, 0.38)]);
  const bg2 = K.merge([K.box(2.8, 0.05, 0.32, 0, 0.42, 0), K.box(0.06, 0.42, 0.25, -1.2, 0, 0), K.box(0.06, 0.42, 0.25, 1.2, 0, 0)]);
  const m4 = new THREE.Matrix4(); const it = new THREE.InstancedMesh(tg, M.wood, tables.length), ib = new THREE.InstancedMesh(bg2, M.bench, benches.length);
  tables.forEach((p, i) => { m4.makeTranslation(p[0], YB, p[1]); it.setMatrixAt(i, m4); }); benches.forEach((p, i) => { m4.makeTranslation(p[0], YB, p[1]); ib.setMatrixAt(i, m4); }); g.add(it, ib);
  for (let x = 874; x < R.x1; x += 6) for (const z of [161, 167, 173]) lights.push(K.box(1.8, 0.04, 0.6, x, YB + H - 0.06, z));
  // kitchen: wall counters, sink, range + hood, prep island, walk-in cooler, shelving, pots
  steel.push(K.box(16.5, 0.9, 0.8, 917, YB, 157.4)); ob(908, R.x1, R.z0, 157.9, 1);
  dark.push(K.box(1.4, 0.05, 0.55, 911, YB + 0.88, 157.4)); steel.push(K.box(0.06, 0.4, 0.06, 911, YB + 0.9, 157.15));
  dark.push(K.box(3.4, 0.94, 1.0, 918, YB, 157.55)); for (let i = 0; i < 6; i++) dark.push(K.xform(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12), 916.9 + (i % 3) * 1.1, YB + 0.96, 157.35 + Math.floor(i / 3) * 0.45));
  steel.push(K.box(3.8, 0.55, 1.2, 918, YB + 2.1, 157.65));
  for (const [x, r, h] of [[917, 0.28, 0.35], [919, 0.22, 0.25]]) steel.push(K.xform(new THREE.CylinderGeometry(r, r * 0.95, h, 14), x, YB + 0.98 + h / 2, 157.4));
  steel.push(K.box(6, 0.9, 1.6, 916, YB, 166.5)); ob(913, 919, 165.7, 167.3, 1);
  white.push(K.box(5, 2.6, 6, 923.5, YB, 174)); dark.push(K.box(0.04, 2.1, 1.1, 920.98, YB, 173)); ob(921, R.x1, 171, R.z1);
  for (let y = 0.35; y < 2; y += 0.45) steel.push(K.box(4, 0.04, 0.5, 911, YB + y, 176.7)); for (const x of [909.05, 912.95]) steel.push(K.box(0.04, 1.9, 0.5, x, YB, 176.7)); ob(909, 913, 176.4, R.z1);
  for (let y = 0.4; y < 2; y += 0.45) for (let k = 0; k < 4; k++) white.push(K.xform(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10), 909.6 + k * 0.9, YB + y + 0.12, 176.7));
  // stair flight up into the nave (north wall, west end)
  for (let i = 0; i < 12; i++) { const x = 882.5 - i * 0.55, y = YB + (i + 1) * (H / 13); dark.push(K.box(0.55, 0.12, 1.6, x, y - 0.12, 158.0)); }
  cream.push(K.box(6.6, 0.1, 0.1, 879.2, YB + 0.9, 158.85)); ob(875.5, 883, R.z0, 158.9);
  button(g, 'Up to the nave \u2191', 884.2, YB + 1.6, 159.4, faceRy(1, 0.6), () => go('nave'), '#14506a', 2.4);
  add(g, cream, M.cream); add(g, ceil, M.ceil); add(g, tile, M.tile); add(g, steel, M.steel); add(g, dark, M.dark); add(g, white, M.white); add(g, glass, M.glass); add(g, lights, M.lamp); add(g, red, M.red);
}
function buildStair() { // stair-house at nave level in the north aisle
  const g = stG, h = 2.7, w = ST.x1 - ST.x0, d = ST.z1 - ST.z0, cx = (ST.x0 + ST.x1) / 2;
  add(g, [K.box(w, h, 0.2, cx, Y, ST.z0 + 0.1), K.box(0.2, h, d, ST.x0 + 0.1, Y, (ST.z0 + ST.z1) / 2), K.box(0.2, h, d, ST.x1 - 0.1, Y, (ST.z0 + ST.z1) / 2), K.box(w, 0.2, d, cx, Y + h, (ST.z0 + ST.z1) / 2),
    K.box(1.0, h, 0.2, ST.x0 + 0.5, Y, ST.z1 - 0.1), K.box(1.6, h, 0.2, ST.x1 - 0.8, Y, ST.z1 - 0.1), K.box(w - 2.6, 0.5, 0.2, ST.x0 + 1 + (w - 2.6) / 2, Y + h - 0.5, ST.z1 - 0.1)], M.stone);
  add(g, [K.box(w - 2.6, 0.02, 1.5, ST.x0 + 1 + (w - 2.6) / 2, Y + 0.01, ST.z0 + 1.0)], M.dark);
  button(g, 'Stairs \u2193 kitchen & cafeteria', cx, Y + 3.15, ST.z1 + 0.02, 0, () => go('basement'), '#5a3a1a', 3.0);
}
/* ---------- build / spots ---------- */
const MAT = () => ({tun: K.lamb({color: 0x6a665c, emissive: 0x2a2822}), water: K.lamb({color: 0x26362e, emissive: 0x050806}), lamp: new THREE.MeshBasicMaterial({color: 0xffe6b8, toneMapped: false, side: THREE.DoubleSide}), metal: K.lamb({color: 0x8a8f94}),
  shaft: K.lamb({color: 0x55524a, side: THREE.BackSide}), iron: K.lamb({color: 0x2c2b29}), cream: K.lamb({color: 0xefe6d2, emissive: 0x5e584c, side: THREE.DoubleSide}), ceil: new THREE.MeshBasicMaterial({color: 0xe9e4d8, side: THREE.DoubleSide}), steel: K.lamb({color: 0xb9bec2, emissive: 0x3a3e44}), dark: K.lamb({color: 0x2e2e30}),
  white: K.lamb({color: 0xf4f4f2, emissive: 0x555555}), wood: K.lamb({color: 0x9a6b3e, emissive: 0x2e1e10}), bench: K.lamb({color: 0x7a5432, emissive: 0x24180c}), red: K.lamb({color: 0xa8502a}), stone: K.lamb({color: 0xe4dccb}),
  glass: new THREE.MeshBasicMaterial({color: 0xcfe8ee, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false}),
  tile: K.lamb({map: (() => { const t = ctex(128, 128, (c) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#d8d2c4' : '#8c3b2e'; c.fillRect(i * 64, j * 64, 64, 64); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(56 / 0.6, 20 / 0.6); return t; })(), emissive: 0x333333})});
function ready() { return window.W3D_READY && W3D.root && W3D.terrainH && W3D.groundAt && W3D.teleportTo && W3D.cities && W3D.cities.Kit && window.FP_PALAIS && FP_PALAIS.ready; }
function ensure() { if (built || !ready()) return built; K = W3D.cities.Kit; M = MAT(); bsG = new THREE.Group(); bsG.name = 'eglise-basement'; stG = new THREE.Group(); stG.name = 'eglise-stair';
  buildBasement(); buildStair(); bsG.visible = false; W3D.root.add(bsG, stG); built = true; return true; }
const SPOTS = {basement: () => [996.5, YB + 0.02, 160.3, yawTo(1, 0.15), 'Église basement - cafeteria and kitchen (room)'], nave: () => [cx2(), Y + 0.05, ST.z1 + 2.2, yawTo(0, -1), 'Église: the nave (north aisle)']};
function cx2() { return (ST.x0 + ST.x1) / 2; }
function go(id) { const t = () => { if (!ensure()) return setTimeout(t, 400); const s = SPOTS[id](); W3D.teleportTo(s[0], s[1], s[2], s[3]); hud(s[4]); }; t(); }
/* ---------- collision hooks ---------- */
const inB = (x, z, y) => x > R.x0 - 0.5 && x < R.x1 + 0.5 && z > R.z0 - 0.5 && z < R.z1 + 0.5 && y < Y - 1.5 && y > YB - 3;
function gHook(x, z, y) { if (!on) return null; if (inB(x, z, y)) return YB; return null; }
function bHook(x, z, y) { if (!on) return false;
  if (inB(x, z, y)) { if (x < R.x0 + 0.3 || x > R.x1 - 0.3 || z < R.z0 + 0.3 || z > R.z1 - 0.3) return true; for (const o of OBST) if (x > o.x0 - 0.25 && x < o.x1 + 0.25 && z > o.z0 - 0.25 && z < o.z1 + 0.25 && y + 0.35 < o.top) return true; return false; }
  if (y > Y - 1.5 && y < Y + 2 && x > ST.x0 - 0.25 && x < ST.x1 + 0.25 && z > ST.z0 - 0.25 && z < ST.z1 + 0.25) return true;   // the stair-house
  return false; }
(function hooks() { if (!window.W3D_READY) return setTimeout(hooks, 300); W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); })();
/* ---------- show / hide + click planes ---------- */
const HITS = new Map(), _v = new THREE.Vector3(), _c = new THREE.Vector3();
function visibleChain(o) { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; }
function syncHits(cam, force) { const scn = document.querySelector('a-scene'); let ch = false;
  for (const s of SIGNS) { const want = !force && visibleChain(s.m) && s.m.getWorldPosition(_v).distanceTo(cam) < 24, h = HITS.get(s);
    if (want && !h) { const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', s.w); e.setAttribute('height', s.h); e.setAttribute('material', 'shader:flat;transparent:true;opacity:0;side:double;depthWrite:false');
      e.setAttribute('position', _v.x + ' ' + _v.y + ' ' + _v.z); e.setAttribute('rotation', '0 ' + (s.m.rotation.y * 180 / Math.PI) + ' 0'); e.addEventListener('click', ev => { ev.stopPropagation && ev.stopPropagation(); s.fn(); }); scn.appendChild(e); HITS.set(s, e); ch = true; }
    else if (!want && h) { h.parentNode && h.parentNode.removeChild(h); HITS.delete(s); ch = true; } }
  if (ch) setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 60); }
AFRAME.registerSystem('w3d-fpunder', {tick: function (t) { if (t - (this.lt || 0) < 250) return; this.lt = t; if (!this.el.camera) return;
  const home = !!(W3D.root && W3D.root.visible); if (!home) { if (on) { on = false; syncHits(_c, true); } return; }
  if (!ensure()) return; on = true; this.el.camera.getWorldPosition(_c); const RE = W3D.realEarth, reOn = !!(RE && RE.tiles && RE.tiles.group && RE.tiles.group.visible);
  bsG.visible = inB(_c.x, _c.z, _c.y - 1.6);
  const eg = window.FP_PALAIS && FP_PALAIS.egliseGroup; stG.visible = !reOn && !!(eg ? eg.visible : true) && Math.hypot(_c.x - 1010, _c.z - 167) < 300;
  syncHits(_c); }});
(function spots() { const P = window.FP_PALAIS; if (!P || !P.addSpot) return setTimeout(spots, 300);
  const mk = (key, aliases, id, label) => { P.spotDefs[key] = {key, aliases, x: 0, y: 0, z: 0, yaw: 0, label, opts: {}}; W3D.spots = W3D.spots || {}; W3D.spots[key] = () => go(id); aliases.forEach(a => { W3D.spots[a] = W3D.spots[key]; }); };
  mk('eglise-sous-sol', ['eglise-basement', 'eglise-cafeteria', 'church-kitchen', 'church-cafeteria'], 'basement', 'Église: basement kitchen & cafeteria');
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (W3D.spots[sp] && ['eglise-sous-sol', 'eglise-basement', 'eglise-cafeteria', 'church-kitchen', 'church-cafeteria'].indexOf(sp) >= 0) setTimeout(() => W3D.spots[sp](), 1500); })();
W3D.fpUnder = {go, downHole, upHole, MH, SEGS, stats: () => { let draws = 0, tris = 0; for (const g of [sewG, covG, bsG, stG]) if (g && visibleChain(g)) g.traverse(o => { if (o.isMesh && o.visible) { draws++; const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; tris += n / 3 * (o.isInstancedMesh ? o.count : 1); } });
  return {built, on, draws, tris: Math.round(tris), segs: SEGS.length, signs: SIGNS.length, hits: HITS.size}; }, R, YB, Y};
})();
