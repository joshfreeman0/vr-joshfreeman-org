// Solar System Transport Network room (Dec 1 2026: "Also build a base on the moon. With a transport network between Mars, the Moon,
// Earth and Jupiter with its moons. And Saturn and its moons. Map out the entire network.")
// One FP_ROOMS guest room ('solarsys') with four scenes, switched in place (no page change, same WebXR session):
//   moon    - Moon Base, Shackleton Rim Station (lunar south pole): walk-in domes + airlock tunnels, Dispatch Terminal, vertical solar
//             arrays, fission power unit, Starship lander pad, saucer pad, rover, comms dishes, propellant depot; Earth low in the sky.
//   orrery  - Solar System Network map: Sun, Earth + Moon, Mars, Jupiter + Galilean moons, Saturn + rings + 4 moons on a compressed scale,
//             every route leg drawn as a glowing arc with a moving shuttle; click a planet or a leg for its card; travel buttons.
//   jupiter - Callisto Outpost (Jupiter hub) on Callisto's dark ice, Jupiter + Io / Europa / Ganymede in the sky.
//   saturn  - Saturn Orbital Transfer Station deck over Titan's orbit, Saturn with open rings, Titan / Enceladus / Rhea / Iapetus.
// Data: /raynham/vr/space/network/network.json (the same file the 2D map /raynham/vr/space/network/ reads). Lean for Quest: merged vertex-coloured kit
// meshes, a handful of textures (1024 px), canvas boards redrawn only on change, own lights under the room (home lights are hidden).
import {kit, panel, button, animate} from './common.js?v=1';
const BASE = '/raynham/vr/space/';
const D2R = Math.PI / 180;
let T = null, CTX = null, ROOT = null, SC = null, cur = null, DATA = null, starsMesh = null;
const texCache = {};
function tex(name) { if (texCache[name]) return texCache[name]; const t = new T.TextureLoader().load(BASE + 'tex/' + name + '?v=1'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (texCache[name] = t); }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData.cv = c; return t; }
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const LITE = () => !!(CTX && (CTX.lite || CTX.quest));
const hud = m => { if (CTX) CTX.toast(m); };

/* ---------------- shared pieces ---------------- */
function stars(g, R) { const n = LITE() ? 1400 : 2600, r = rng(42), v = [], c = [];
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - u * u); v.push(q * Math.cos(a) * R, u * R, q * Math.sin(a) * R); const b = 0.55 + r() * 0.45, w = r(); c.push(b * (w < 0.15 ? 0.8 : 1), b * (w > 0.9 ? 0.85 : 1), b * (w < 0.15 ? 1 : w > 0.9 ? 0.7 : 1)); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const p = new T.Points(geo, new T.PointsMaterial({size: 2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false})); p.renderOrder = -9; p.frustumCulled = false; g.add(p); return p; }
function planet(g, name, r, pos, opt) { opt = opt || {}; const seg = opt.seg || (LITE() ? 32 : 48);
  const m = new T.Mesh(new T.SphereGeometry(r, seg, seg >> 1), opt.basic ? new T.MeshBasicMaterial({map: opt.map || tex(name + '.jpg'), fog: false, toneMapped: false}) : new T.MeshLambertMaterial({map: opt.map || tex(name + '.jpg'), color: opt.color || 0xffffff, fog: false}));
  if (pos) m.position.set(...pos); if (opt.tilt) m.rotation.z = opt.tilt * D2R; g.add(m); return m; }
function procTex(kind) {   // simple procedural maps for the small moons (no photo maps shipped for them)
  const P = {io: ['#e8c84a', ['#c8742a', '#f4ea9a', '#8a4a20', '#ffffff'], 140], europa: ['#e9e2d2', ['#a8784a', '#c49a70', '#ffffff'], 0], ganymede: ['#9c8f7c', ['#6e6455', '#c9bfae', '#ffffff'], 60],
    callisto: ['#5f564a', ['#a49a88', '#3e372e', '#d8d2c6'], 220], titan: ['#d9952e', ['#c4822a', '#e8ad55'], 30], enceladus: ['#f4f8fb', ['#9cd0ee', '#ffffff'], 40],
    rhea: ['#bdbab4', ['#9a978f', '#e2e0da'], 200], iapetus: ['#c8c2b6', ['#3a2f22'], 120]}[kind];
  return canvasTex(512, 256, (c, w, h) => { const r = rng(kind.length * 977 + kind.charCodeAt(0)); c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
    if (kind === 'iapetus') { c.fillStyle = '#2e261c'; c.beginPath(); c.ellipse(w * 0.25, h / 2, w * 0.22, h * 0.36, 0, 0, Math.PI * 2); c.fill(); }
    for (let i = 0; i < P[2]; i++) { c.fillStyle = P[1][i % P[1].length]; c.globalAlpha = 0.25 + r() * 0.5; const x = r() * w, y = h * (0.08 + r() * 0.84), rr = 1 + r() * (kind === 'io' ? 9 : 6); c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
    if (kind === 'europa') { c.strokeStyle = '#9a6a40'; c.globalAlpha = 0.6; for (let i = 0; i < 70; i++) { c.lineWidth = 0.6 + r() * 1.6; c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); } }
    if (kind === 'ganymede') { for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? '#6a6052' : '#b4aa98'; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(r() * w, h * (0.15 + r() * 0.7), 20 + r() * 50, 10 + r() * 24, r() * 3, 0, Math.PI * 2); c.fill(); } }
    if (kind === 'titan') { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(120,80,30,0.5)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(120,80,30,0.5)'); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(0, 0, w, h); }
    if (kind === 'enceladus') { c.strokeStyle = '#6fb2df'; c.lineWidth = 3; c.globalAlpha = 0.8; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * (0.35 + i * 0.07), h * 0.86); c.lineTo(w * (0.42 + i * 0.07), h * 0.94); c.stroke(); } }
    c.globalAlpha = 1; }); }
function moonBody(g, kind, r, pos) { const m = new T.Mesh(new T.SphereGeometry(r, LITE() ? 20 : 28, LITE() ? 10 : 14), new T.MeshLambertMaterial({map: procTex(kind), fog: false})); if (pos) m.position.set(...pos); g.add(m); return m; }
function sunDisc(g, pos, size) { const t = canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 4, 128, 128, 127); gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.18, 'rgba(255,250,225,1)'); gr.addColorStop(0.3, 'rgba(255,230,170,0.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); });
  const s = new T.Sprite(new T.SpriteMaterial({map: t, fog: false, toneMapped: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending})); s.position.set(...pos); s.scale.set(size, size, 1); s.renderOrder = -7; g.add(s); return s; }
function label(g, text, pos, h, col) { const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = 'bold 48px system-ui, sans-serif'; const tw = Math.ceil(x.measureText(text).width) + 36; c.width = tw; c.height = 72;
  x.fillStyle = 'rgba(8,14,24,0.72)'; x.fillRect(0, 0, tw, 72); x.fillStyle = col || '#ffe9a8'; x.fillRect(0, 66, tw, 6); x.font = 'bold 48px system-ui, sans-serif'; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 18, 36);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({map: t, fog: false, toneMapped: false, depthWrite: false, transparent: true}));
  s.scale.set(h * tw / 72, h, 1); s.center.set(0.5, 0); s.position.set(...pos); s.renderOrder = 4; g.add(s); return s; }
// crater field heightmap: flat pad zone near the base, craters with raised rims, gentle undulation
function craterField(seed, n, R, flatR) { const r = rng(seed), C = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = flatR + 30 + Math.pow(r(), 0.7) * (R - flatR), cr = 6 + Math.pow(r(), 3) * 140; C.push([Math.cos(a) * d, Math.sin(a) * d, cr, 0.18 + r() * 0.12]); }
  return (x, z) => { const dc = Math.hypot(x, z); let h = Math.sin(x * 0.006 + 1.3) * Math.cos(z * 0.005) * 6 + Math.sin(x * 0.021 + z * 0.017) * 1.2;
    for (const [cx, cz, cr, dp] of C) { const d = Math.hypot(x - cx, z - cz) / cr; if (d > 1.6) continue; h += d < 1 ? -cr * dp * (1 - d * d) + cr * 0.07 * d * d * d : cr * 0.07 * Math.max(0, 1 - (d - 1) / 0.6) * (1.6 - d) / 0.6; }
    const k = Math.min(1, Math.max(0, (dc - flatR) / 140)); return h * k * k * (3 - 2 * k); }; }
function terrain(g, H, size, seg, c0, c1, seed) { const geo = new T.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, col = [], r = rng(seed), A = new T.Color(c0), B = new T.Color(c1), q = new T.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y); q.copy(A).lerp(B, Math.min(1, Math.max(0, 0.5 + y * 0.02 + (r() - 0.5) * 0.35))); col.push(q.r, q.g, q.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const dt = canvasTex(256, 256, (c, w, h) => { const rr = rng(seed + 7); c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 120 + rr() * 120 | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect(rr() * w, rr() * h, 1 + rr() * 2.5, 1 + rr() * 2.5); }
    for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(70,70,70,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(rr() * w, rr() * h, 2 + rr() * 9, 0, Math.PI * 2); c.stroke(); } });
  dt.wrapS = dt.wrapT = T.RepeatWrapping; dt.repeat.set(size / 6, size / 6); dt.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true, map: dt, fog: false})); g.add(m); return m; }
function horizonRing(g, K, R, n, col, seed, hMax) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * 0.1, d = R * (0.9 + r() * 0.25), h = hMax * (0.3 + r() * 0.7);
  K.add(new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), col, [Math.cos(a) * d, -10, Math.sin(a) * d], [0, r() * 360, 0], [h * (2.4 + r() * 1.8), h, h * (1.6 + r() * 1.4)]); } }
function lights(g, dir, sunI, hemiSky, hemiGround, hemiI) { const hl = new T.HemisphereLight(hemiSky, hemiGround, hemiI); g.add(hl); const dl = new T.DirectionalLight(0xfff6ea, sunI); dl.position.set(...dir); g.add(dl); g.add(dl.target); return dl; }

/* ---------------- network board (canvas): schematic map + selected card ---------------- */
function drawBoard(c, w, h, sel, title) {
  const S = w / 2048; c.fillStyle = '#07111c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4fb6ff'; c.lineWidth = 8 * S; c.strokeRect(6 * S, 6 * S, w - 12 * S, h - 12 * S);
  c.fillStyle = '#ffe08a'; c.font = 'bold ' + (50 * S | 0) + 'px system-ui, sans-serif'; c.fillText(title || DATA.title, 40 * S, 74 * S);
  c.fillStyle = '#9fb4c8'; c.font = (24 * S | 0) + 'px system-ui, sans-serif'; c.fillText('Earth - Moon - Mars - Jupiter + moons - Saturn + moons  |  ' + DATA.nodes.length + ' stops, ' + DATA.legs.length + ' route legs', 40 * S, 112 * S);
  // map area: 0..1000 x 0..560 -> left 1180 px
  const MX = 40 * S, MY = 140 * S, MW = 1160 * S, MH = 960 * S, X = x => MX + x / 1000 * MW, Y = y => MY + y / 560 * MH * 0.92 + 30 * S;
  const byId = {}; DATA.nodes.forEach(n => { byId[n.id] = n; });
  [['Earth', 20, 330, 260, 200, '#4fa3ff'], ['Moon', 300, 300, 140, 240, '#d7d7d7'], ['Mars', 470, 245, 140, 235, '#ff8a5c'], ['Jupiter system', 630, 162, 355, 165, '#e0b080'], ['Saturn system', 520, 0, 470, 150, '#e8d29a']].forEach(([n, x, y, ww, hh, col]) => {
    c.strokeStyle = col; c.globalAlpha = 0.35; c.lineWidth = 3 * S; c.strokeRect(X(x), Y(y), ww / 1000 * MW, hh / 560 * MH * 0.92); c.globalAlpha = 0.8; c.fillStyle = col; c.font = 'bold ' + (24 * S | 0) + 'px system-ui, sans-serif'; c.fillText(n, X(x) + 10 * S, Y(y) + 28 * S); c.globalAlpha = 1; });
  DATA.legs.forEach(L => { const a = byId[L.a], b = byId[L.b], on = sel && (sel.leg === L.id || (sel.node && (L.a === sel.node || L.b === sel.node)));
    c.strokeStyle = L.col; c.globalAlpha = sel ? (on ? 1 : 0.28) : 0.85; c.lineWidth = (on ? 9 : 4) * S; c.beginPath(); c.moveTo(X(a.xy[0]), Y(a.xy[1])); c.lineTo(X(b.xy[0]), Y(b.xy[1])); c.stroke(); });
  c.globalAlpha = 1;
  DATA.nodes.forEach(n => { const on = sel && (sel.node === n.id || (sel.leg && DATA.legs.some(L => L.id === sel.leg && (L.a === n.id || L.b === n.id))));
    c.fillStyle = n.col; c.beginPath(); c.arc(X(n.xy[0]), Y(n.xy[1]), (on ? 20 : 13) * S, 0, Math.PI * 2); c.fill(); c.strokeStyle = on ? '#fff' : '#061018'; c.lineWidth = 4 * S; c.stroke();
    c.fillStyle = '#fff'; c.font = (on ? 'bold ' : '') + (23 * S | 0) + 'px system-ui, sans-serif'; c.fillText(n.short, X(n.xy[0]) + 22 * S, Y(n.xy[1]) + 8 * S); });
  // card
  const CX = 1240 * S, CW = 770 * S; let y = 170 * S; c.fillStyle = 'rgba(30,50,70,0.55)'; c.fillRect(CX - 20 * S, 140 * S, CW + 10 * S, 960 * S);
  const wrap = (t, font, col, lh, max) => { c.font = font; c.fillStyle = col; let line = ''; String(t).split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (c.measureText(n).width > CW - 30 * S && line) { if (y < max) c.fillText(line, CX, y); y += lh; line = wd; } else line = n; }); if (line && y < max) c.fillText(line, CX, y); y += lh; };
  const F = (sz, b) => (b ? 'bold ' : '') + (sz * S | 0) + 'px system-ui, sans-serif', M = 1080 * S;
  if (sel && sel.leg) { const L = DATA.legs.find(l => l.id === sel.leg); const a = byId[L.a], b = byId[L.b];
    wrap('ROUTE LEG', F(22, 1), L.col, 30 * S, M); wrap(L.name, F(38, 1), '#ffe08a', 46 * S, M); y += 10 * S;
    wrap(a.name + '  ->  ' + b.name, F(24), '#cfe3f2', 32 * S, M); y += 14 * S;
    [['Delta-V', L.dv], ['Transit time', L.time], ['Departure window', L.window], ['Notes', L.note]].forEach(([k, v]) => { wrap(k, F(22, 1), '#8fd0ff', 30 * S, M); wrap(v, F(27), '#ffffff', 35 * S, M); y += 10 * S; });
  } else if (sel && sel.node) { const n = byId[sel.node];
    wrap(n.kind.toUpperCase() + '  |  ' + n.sys, F(22, 1), n.col, 30 * S, M); wrap(n.name, F(38, 1), '#ffe08a', 46 * S, M); y += 8 * S;
    [['Where', n.where], ['Orbit / surface', n.orbit], ['Distance', n.dist], ['Radio delay from Earth', n.light], ['About', n.desc]].forEach(([k, v]) => { if (v === '-') return; wrap(k, F(22, 1), '#8fd0ff', 30 * S, M); wrap(v, F(26), '#ffffff', 34 * S, M); y += 8 * S; });
    const legs = DATA.legs.filter(L => L.a === n.id || L.b === n.id); wrap('Routes from here: ' + legs.map(L => L.name.replace(n.name, '').replace(/^\W+|\W+$/g, '') || L.name).join('; '), F(22), '#cfe3f2', 30 * S, M);
  } else { wrap('HOW TO USE', F(22, 1), '#8fd0ff', 30 * S, M); wrap('Point at a planet or moon (or a stop on this board) to read its card. Prev / Next leg steps through all ' + DATA.legs.length + ' route legs with delta-V, transit time and departure windows. Travel buttons take you to each hub.', F(27), '#fff', 36 * S, M);
    y += 16 * S; wrap('Hubs', F(22, 1), '#8fd0ff', 30 * S, M); wrap('Earth Orbital Hub, Lunar Gateway & Moon Base, Mars Orbital Transfer & Mars Colony, Jupiter Hub at Callisto (+ Ganymede, Europa, Io), Saturn Hub at Titan (+ Rhea, Enceladus, Iapetus).', F(26), '#fff', 34 * S, M); }
  c.fillStyle = '#7f93a6'; c.font = F(19); const nt = DATA.note; let line = '', yy = 1120 * S; nt.split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (c.measureText(n).width > 1950 * S && line) { c.fillText(line, 40 * S, yy); yy += 24 * S; line = wd; } else line = n; }); c.fillText(line, 40 * S, yy);
}
function makeBoard(g, pos, ry, wid, title) { const PX = LITE() ? 1536 : 2048, PH = Math.round(PX * 1180 / 2048), st = {sel: null};
  const tx = canvasTex(PX, PH, (c, w, h) => drawBoard(c, w, h, null, title));
  const m = new T.Mesh(new T.PlaneGeometry(wid, wid * PH / PX), new T.MeshBasicMaterial({map: tx, fog: false, toneMapped: false, side: T.DoubleSide}));
  m.position.set(...pos); m.rotation.y = ry * D2R; g.add(m);
  const back = new T.Mesh(new T.BoxGeometry(wid + 0.2, wid * PH / PX + 0.2, 0.1), new T.MeshLambertMaterial({color: 0x1a222c})); back.position.set(0, 0, -0.07); m.add(back);
  st.mesh = m; st.set = sel => { st.sel = sel; const c = tx.userData.cv; drawBoard(c.getContext('2d'), c.width, c.height, sel, title); tx.needsUpdate = true; }; return st; }

/* ---------------- travel ---------------- */
const SCN = {moon: 'Moon Base', orrery: 'Solar System Network', jupiter: 'Jupiter Hub (Callisto)', saturn: 'Saturn Hub'};
function travel(where) {
  if (where === 'earth' || where === 'starbase' || where === 'whole-earth') { const sp = where === 'earth' ? 'launchpad' : where; hud('Back to Earth - ' + (where === 'starbase' ? 'Starbase' : where === 'earth' ? 'Raynham launch pad' : 'whole Earth')); if (CTX) CTX.leave({spot: sp}); return; }
  if (where === 'mars') { hud('Transfer to Mars Colony'); const W = window.W3D; if (W && W.goMars) W.goMars(); return; }
  if (where === 'map2d') { if (!(SC && SC.is && SC.is('vr-mode'))) window.open('/raynham/vr/space/network/', '_blank'); else hud('The 2D map is at vr.joshfreeman.org/raynham/vr/space/network/'); return; }
  const [s, sub] = where.split(':'); show(s, sub);
}
function travelPost(parent, at, ry, here) { const list = [['Moon Base', 'moon', '#e6e6e6'], ['Network map', 'orrery', '#9fd8ff'], ['Jupiter Hub', 'jupiter', '#ffd29a'], ['Saturn Hub', 'saturn', '#f4e2a8'], ['Mars Colony', 'mars', '#ff9a72'], ['Earth: Raynham', 'earth', '#9ffcff'], ['Earth: Starbase', 'starbase', '#9ffcff'], ['Whole Earth', 'whole-earth', '#9ffcff']].filter(l => l[1] !== here);
  const a = ry * D2R, P = (dx, dy) => [at[0] + Math.cos(a) * dx, at[1] + dy, at[2] - Math.sin(a) * dx];
  list.forEach((l, i) => button(parent, l[0], P(i % 2 ? 0.86 : -0.86, -Math.floor(i / 2) * 0.36), ry, l[2], () => travel(l[1]), 1.6));
  const t = document.createElement('a-text'); t.setAttribute('value', 'TRAVEL THE NETWORK'); t.setAttribute('align', 'center'); t.setAttribute('color', '#ffe08a'); t.setAttribute('width', 3.2); t.setAttribute('position', P(0, 0.36).join(' ')); t.setAttribute('rotation', '0 ' + ry + ' 0'); parent.appendChild(t); }
function boardButtons(parent, B, at, ry) { const a = ry * D2R, P = (dx, dy) => [at[0] + Math.cos(a) * dx, at[1] + dy, at[2] - Math.sin(a) * dx]; let li = -1;
  const step = d => { li = (li + d + DATA.legs.length) % DATA.legs.length; B.set({leg: DATA.legs[li].id}); if (cur && cur.hl) cur.hl(DATA.legs[li].id); };
  button(parent, '< Prev leg', P(-1.25, 0), ry, '#9fd8ff', () => step(-1), 1.1); button(parent, 'Next leg >', P(0, 0), ry, '#9fd8ff', () => step(1), 1.1);
  button(parent, 'Overview', P(1.25, 0), ry, '#d0d0d0', () => { li = -1; B.set(null); if (cur && cur.hl) cur.hl(null); }, 1.1); }

/* ---------------- scene: Moon Base ---------------- */
const MB = {hub: [0, -30, 12], domes: [[-34, -30, 9], [34, -30, 9]], pad: [118, 64, 26], saucer: [-112, 70, 16]};
function moonScene(g, el) {
  const H = craterField(7, 110, 1900, 230), K = kit(T), FL = 0.25;
  const domes = [{x: MB.hub[0], z: MB.hub[1], R: MB.hub[2]}].concat(MB.domes.map(d => ({x: d[0], z: d[1], R: d[2]})));
  const tunnels = [{ax: 'x', c: -30, a0: -25, a1: -12}, {ax: 'x', c: -30, a0: 12, a1: 25}, {ax: 'z', c: 0, a0: -18, a1: -6}];   // along x at z=c, or along z at x=c
  const lights_ = lights(g, [-600, 260, -420], 2.1, 0x8c96a8, 0x3a3836, 0.55);
  const sky = stars(g, 12000);
  // Earth low over the horizon (from the south pole Earth stays near the horizon), true angular size ~1.9 deg x 1.6 for VR
  const earth = planet(g, 'earth', 190, [2300, 1250, -5000]); earth.rotation.y = -1.2; const sunP = new T.Vector3(-600, 260, -420).normalize().multiplyScalar(9000); sunDisc(g, sunP.toArray(), 520);
  const eL = new T.DirectionalLight(0xffffff, 1.6); eL.position.copy(sunP); eL.target = earth; g.add(eL); g.add(eL.target);
  terrain(g, H, 4000, LITE() ? 90 : 120, 0x5e5b57, 0xa6a39d, 11);
  horizonRing(K, K, 2300, 30, 0x6a6762, 5, 220);   // distant crater rims / massifs (Malapert-like)
  // pads (sintered regolith) + lights
  K.cyl(MB.pad[2], MB.pad[2] + 1, 0.5, 0x8b8880, [MB.pad[0], 0.25 - 0.25, MB.pad[1]], 32); K.cyl(MB.pad[2] - 4, MB.pad[2] - 4, 0.05, 0xd8c040, [MB.pad[0], 0.27, MB.pad[1]], 32); K.cyl(MB.pad[2] - 4.6, MB.pad[2] - 4.6, 0.06, 0x8b8880, [MB.pad[0], 0.28, MB.pad[1]], 32);
  K.cyl(MB.saucer[2], MB.saucer[2] + 1, 0.5, 0x8b8880, [MB.saucer[0], 0, MB.saucer[1]], 28); K.cyl(MB.saucer[2] - 3, MB.saucer[2] - 3, 0.05, 0x40c8d8, [MB.saucer[0], 0.27, MB.saucer[1]], 28); K.cyl(MB.saucer[2] - 3.5, MB.saucer[2] - 3.5, 0.06, 0x8b8880, [MB.saucer[0], 0.28, MB.saucer[1]], 28);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.box(0.5, 0.4, 0.5, 0xffd040, [MB.pad[0] + Math.cos(a) * (MB.pad[2] + 0.4), 0.45, MB.pad[1] + Math.sin(a) * (MB.pad[2] + 0.4)]); K.box(0.4, 0.4, 0.4, 0x40e0ff, [MB.saucer[0] + Math.cos(a) * (MB.saucer[2] + 0.4), 0.45, MB.saucer[1] + Math.sin(a) * (MB.saucer[2] + 0.4)]); }
  // Starship lunar lander (HLS-style: about 50 m tall, 9 m across, landing legs, crew windows near the top)
  { const f = K.frame(MB.pad[0], 0.5, MB.pad[1], 20); K.cyl(4.5, 4.5, 40, 0xd9dde2, [0, 22, 0], 28, null, f); K.add(new T.CylinderGeometry(1.2, 4.5, 10, 28, 1), 0xd9dde2, [0, 47, 0], null, null, f);
    K.cyl(4.55, 4.55, 1.6, 0x2a2e34, [0, 34, 0], 28, null, f); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.box(0.9, 0.5, 0.7, 0x20242a, [Math.cos(a) * 4.6, 37.5, Math.sin(a) * 4.6], [0, -a / D2R, 0], f);
      K.box(0.6, 6.5, 0.6, 0x9aa0a8, [Math.cos(a) * 5.6, 3.0, Math.sin(a) * 5.6], [0, -a / D2R, 12], f); K.cyl(1.0, 1.1, 0.3, 0x7a8088, [Math.cos(a) * 6.6, 0.15, Math.sin(a) * 6.6], 10, null, f); }
    K.box(1.6, 3.2, 0.3, 0x30363e, [0, 4.4, 4.45], null, f); K.box(0.15, 4.2, 0.15, 0x9aa0a8, [0.6, 2.2, 5.6], [-25, 0, 0], f); K.box(0.15, 4.2, 0.15, 0x9aa0a8, [-0.6, 2.2, 5.6], [-25, 0, 0], f);   // hatch + elevator rails
    K.cyl(4.5, 4.0, 2, 0x6a6e74, [0, 1.5, 0], 28, null, f); }
  // flying saucer on its pad
  { const f = K.frame(MB.saucer[0], 0.5, MB.saucer[1], 0); K.sph(10, 0xc8ced6, [0, 3.0, 0], [1, 0.2, 1], 32, null, f); K.sph(3.4, 0x6fb8e8, [0, 4.4, 0], [1, 0.62, 1], 20, null, f); K.cyl(10.1, 10.1, 0.3, 0x3a4048, [0, 3.0, 0], 32, null, f);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; K.box(0.3, 2.6, 0.3, 0x7a8088, [Math.cos(a) * 6, 1.2, Math.sin(a) * 6], null, f); K.cyl(0.8, 0.9, 0.2, 0x7a8088, [Math.cos(a) * 6, 0.1, Math.sin(a) * 6], 10, null, f); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.box(0.5, 0.25, 0.5, 0x60f0ff, [Math.cos(a) * 9.6, 2.85, Math.sin(a) * 9.6], null, f); } }
  // domes: low cylindrical wall (gaps at tunnel mouths) + flattened cap; regolith shielding berm-look ring at the base
  const wallM = new T.MeshLambertMaterial({color: 0xe8e6e0, side: T.DoubleSide, fog: false}), capM = new T.MeshLambertMaterial({color: 0xd6d2c8, side: T.DoubleSide, fog: false});
  const gaps = d => tunnels.filter(t => t.ax === 'x' ? Math.abs(t.c - d.z) < 0.1 && (Math.abs(t.a0 - (d.x + d.R)) < 1.5 || Math.abs(t.a1 - (d.x - d.R)) < 1.5 || Math.abs(t.a0 - (d.x - d.R)) < 1.5 || Math.abs(t.a1 - (d.x + d.R)) < 1.5) : Math.abs(t.c - d.x) < 0.1 && (Math.abs(t.a1 - (d.z - d.R)) < 1.5 || Math.abs(t.a0 - (d.z + d.R)) < 1.5))
    .map(t => t.ax === 'x' ? ((t.a0 + t.a1) / 2 > d.x ? 0 : Math.PI) : ((t.a0 + t.a1) / 2 > d.z ? Math.PI / 2 : -Math.PI / 2));
  for (const d of domes) { const gp = gaps(d), gw = 3.0 / d.R, WH = 3.6;
    // three.js cylinder theta: x = r*sin(theta), z = r*cos(theta). Our angle phi (atan2(z,x)): theta = PI/2 - phi
    let segs = [[0, Math.PI * 2]]; if (gp.length) { const th = gp.map(p => ((Math.PI / 2 - p) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b); segs = th.map((t0, i) => { const t1 = i + 1 < th.length ? th[i + 1] : th[0] + Math.PI * 2; return [t0 + gw / 2, t1 - t0 - gw]; }); }
    for (const [ts, tl] of segs) { const w = new T.Mesh(new T.CylinderGeometry(d.R, d.R, WH, 40, 1, true, ts, tl), wallM); w.position.set(d.x, FL + WH / 2, d.z); g.add(w); }
    const cap = new T.Mesh(new T.SphereGeometry(d.R, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.scale.y = 0.62; cap.position.set(d.x, FL + WH, d.z); g.add(cap);
    K.cyl(d.R - 0.05, d.R - 0.05, 0.08, 0x8a8f98, [d.x, FL, d.z], 36); K.cyl(d.R + 0.4, d.R + 0.9, 0.9, 0x76736c, [d.x, 0.2, d.z], 36);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; K.box(0.35, 0.12, 2.2, 0xfff4d0, [d.x + Math.cos(a) * d.R * 0.55, FL + WH + d.R * 0.42, d.z + Math.sin(a) * d.R * 0.55], [0, -a / D2R, 0]); }   // ceiling light strips
  }
  // tunnels: half-cylinder vault + floor, airlock at the south end
  const tunM = new T.MeshLambertMaterial({color: 0xcfcbc2, side: T.DoubleSide, fog: false});
  for (const t of tunnels) { const L = t.a1 - t.a0, mid = (t.a0 + t.a1) / 2, tm = new T.Mesh(new T.CylinderGeometry(1.9, 1.9, L, 18, 1, true, -Math.PI / 2, Math.PI), tunM);
    if (t.ax === 'x') { tm.rotation.z = Math.PI / 2; tm.position.set(mid, FL + 1.0, t.c); K.box(L, 0.1, 3.4, 0x8a8f98, [mid, FL, t.c]); for (let k = 0; k < 3; k++) K.box(0.4, 0.1, 1.2, 0xfff4d0, [t.a0 + (k + 0.5) * L / 3, FL + 2.85, t.c]); }
    else { tm.rotation.x = Math.PI / 2; tm.rotation.y = Math.PI / 2; tm.position.set(t.c, FL + 1.0, mid); K.box(3.4, 0.1, L, 0x8a8f98, [t.c, FL, mid]); for (let k = 0; k < 3; k++) K.box(1.2, 0.1, 0.4, 0xfff4d0, [t.c, FL + 2.85, t.a0 + (k + 0.5) * L / 3]); }
    tm.scale.y = 1; g.add(tm); }
  // airlock module at the south mouth (z = -6): frame + open outer door, sign
  K.box(4.6, 3.6, 0.5, 0x9aa2ad, [-2.55 + 0.1, 1.8, -6], null); K.box(0.6, 3.6, 0.5, 0x9aa2ad, [2.35, 1.8, -6]); K.box(4.2, 0.6, 0.5, 0x9aa2ad, [0, 3.3, -6]);
  K.box(2.2, 3.0, 0.12, 0x5a6270, [-2.3, 1.75, -5.6], [0, 0, 0]); K.box(0.12, 0.6, 0.12, 0xff3020, [1.9, 2.6, -5.7]);
  // Habitat A interior (bunks, galley table), Lab/greenhouse B (grow racks), Hub interior (round table, consoles)
  const [ax, az] = MB.domes[0]; for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.7; const x = ax + Math.cos(a) * 6.2, z = az + Math.sin(a) * 6.2; K.box(2.1, 0.5, 1.0, 0x4a5a7a, [x, FL + 0.55, z], [0, -a / D2R + 90, 0]); K.box(2.1, 0.08, 1.0, 0xdfe6f0, [x, FL + 1.65, z], [0, -a / D2R + 90, 0]); }
  K.cyl(1.4, 1.4, 0.08, 0xc8c0b0, [ax, FL + 0.95, az], 20); K.cyl(0.15, 0.15, 0.9, 0x6a6a6a, [ax, FL + 0.5, az], 8);
  const [bx, bz] = MB.domes[1]; for (let r = 0; r < 3; r++) for (let s = -1; s <= 1; s += 2) { const x = bx - 3 + r * 3, z = bz + s * 3.2; K.box(2.2, 0.08, 1.0, 0xb0b8c0, [x, FL + 0.8, z]); K.box(2.2, 0.08, 1.0, 0xb0b8c0, [x, FL + 1.7, z]);
    for (let k = 0; k < 5; k++) { K.sph(0.24, k % 2 ? 0x3fa84a : 0x58c060, [x - 0.9 + k * 0.45, FL + 1.02, z], [1, 0.8, 1], 6); K.sph(0.24, k % 2 ? 0x58c060 : 0x3fa84a, [x - 0.9 + k * 0.45, FL + 1.92, z], [1, 0.8, 1], 6); } K.box(2.2, 0.06, 1.0, 0xffffff, [x, FL + 2.6, z]); }
  const [hx, hz] = MB.hub; K.cyl(2.2, 2.2, 0.1, 0x2a3a4a, [hx, FL + 1.0, hz], 28); K.cyl(0.5, 0.7, 1.0, 0x5a6270, [hx, FL + 0.5, hz], 12);
  for (let i = 0; i < 5; i++) { const a = Math.PI + 0.45 + i * 0.5; K.box(1.4, 1.0, 0.6, 0x3a4656, [hx + Math.cos(a) * 9.4, FL + 0.5, hz + Math.sin(a) * 9.4], [0, -a / D2R + 90, 0]); K.box(1.3, 0.5, 0.06, 0x58c8ff, [hx + Math.cos(a) * 9.4, FL + 1.25, hz + Math.sin(a) * 9.4], [0, -a / D2R + 90, -15]); }
  // vertical solar arrays (polar sun skims the horizon, so the panels stand upright and turn)
  const solar = []; for (let i = 0; i < 10; i++) { const x = -150 + (i % 5) * 30, z = -110 - Math.floor(i / 5) * 34; K.cyl(0.35, 0.5, 20, 0xb8bcc2, [x, 10, z], 8); K.box(2, 0.6, 2, 0x8a8f98, [x, 0.3, z]); solar.push([x, z]); }
  const pm = new T.MeshLambertMaterial({color: 0x1d3a7a, emissive: 0x050a1a, side: T.DoubleSide, fog: false}), pg = new T.BoxGeometry(5, 12, 0.15), panels = [];
  solar.forEach(([x, z]) => { const p = new T.Mesh(pg, pm); p.position.set(x, 13, z); g.add(p); panels.push(p); });
  // fission surface power unit behind a berm, 300 m out; radiator wings; cable trench to the hub
  { const [fx, fz] = [-260, 140]; K.cyl(1.3, 1.5, 4, 0x8a8a8a, [fx, 2, fz], 14); K.cone(1.3, 1.6, 0x707070, [fx, 4.8, fz], 14); for (let i = 0; i < 4; i++) K.box(0.12, 6, 9, 0xd8dde2, [fx + Math.cos(i * Math.PI / 2) * 5.8, 5, fz + Math.sin(i * Math.PI / 2) * 5.8], [0, -i * 90, 0]);
    K.add(new T.TorusGeometry(16, 3.2, 6, 24), 0x6e6b66, [fx, 0, fz], [90, 0, 0], [1, 1, 0.9]); for (let i = 0; i < 24; i++) { const t = i / 24; K.box(1.2, 0.25, 11.5, 0x55524d, [fx + (hx - 12 - fx) * t, 0.12, fz + (hz - fz) * t], [0, Math.atan2(-(hz - fz), (hx - 12 - fx)) / D2R + 90, 0]); } }
  // comms: two dishes on masts + a relay tower
  const dish = (x, z, r, tilt, yaw) => { const f = K.frame(x, 0, z, yaw); K.cyl(0.35, 0.6, 5, 0xb8bcc2, [0, 2.5, 0], 8, null, f); const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new T.Vector2(u * r, u * u * r * 0.35)); }
    K.add(new T.LatheGeometry(pts, 20), 0xeef0f2, [0, 5.4, 0], [tilt, 0, 0], null, f); K.cyl(0.08, 0.08, r * 0.6, 0x666666, [0, 5.4 + r * 0.25, 0], 5, [tilt, 0, 0], f); };
  dish(60, -78, 4.5, -62, 0); dish(74, -70, 2.6, -55, 40); K.cyl(0.25, 0.6, 26, 0xa8acb2, [52, 13, -96], 6); K.box(1.2, 1.2, 1.2, 0xd04030, [52, 26.4, -96]);
  // propellant depot tanks by the pad (oxygen made from regolith, water ice from the crater)
  for (let i = 0; i < 3; i++) { K.cyl(2.4, 2.4, 14, 0xe8eaec, [158 + i * 6, 2.8, 22], 16, [90, 0, 0]); K.box(2, 2.4, 1, 0x8a8f98, [158 + i * 6, 1.2, 16]); K.box(2, 2.4, 1, 0x8a8f98, [158 + i * 6, 1.2, 28]); }
  // ice-mining crawler lane toward Shackleton (sign + tracks)
  for (let i = 0; i < 30; i++) K.box(0.6, 0.04, 6, 0x4a4844, [6 + i * 0.25, H(6, 120 + i * 7) + 0.03, 120 + i * 7]);
  // a few crates, flag-free markers, path lights from the pad to the airlock
  for (let i = 0; i <= 10; i++) { const t = i / 10, x = MB.pad[0] - 24 + (0 - (MB.pad[0] - 24)) * t, z = MB.pad[1] - 10 + (4 - (MB.pad[1] - 10)) * t; K.cyl(0.12, 0.12, 0.8, 0x9aa0a8, [x, 0.4, z], 6); K.box(0.25, 0.12, 0.25, 0xffe080, [x, 0.86, z]); }
  for (let i = 0; i <= 8; i++) { const t = i / 8, x = MB.saucer[0] + 18 + (-3 - (MB.saucer[0] + 18)) * t, z = MB.saucer[1] - 6 + (4 - (MB.saucer[1] - 6)) * t; K.cyl(0.12, 0.12, 0.8, 0x9aa0a8, [x, 0.4, z], 6); K.box(0.25, 0.12, 0.25, 0x80f0ff, [x, 0.86, z]); }
  g.add(K.build({jitter: 0.06}));
  // rover (pressurized, six wheels) driving a loop around the base
  const RK = kit(T); RK.box(5.2, 2.0, 2.6, 0xe8e6e0, [0, 1.9, 0]); RK.box(1.2, 1.0, 2.4, 0x2a3a4a, [2.4, 2.3, 0]); RK.box(5.6, 0.3, 3.0, 0x6a6e74, [0, 0.95, 0]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) RK.cyl(0.6, 0.6, 0.45, 0x2a2a2a, [-1.9 + i * 1.9, 0.6, s * 1.55], 12, [90, 0, 0]);
  RK.cyl(0.05, 0.05, 1.4, 0x888888, [-1.8, 3.5, 0.8], 5); const rover = RK.build(); g.add(rover);
  // labels
  [['Dispatch Terminal (hub dome)', [hx, 12, hz]], ['Habitat', [ax, 10, az]], ['Lab + greenhouse', [bx, 10, bz]], ['Airlock', [0, 4.6, -5]], ['Starship lander pad', [MB.pad[0], 54, MB.pad[1]]], ['Saucer pad', [MB.saucer[0], 9, MB.saucer[1]]],
   ['Vertical solar arrays', [-90, 22, -127]], ['Fission power unit', [-260, 10, 140]], ['Comms', [64, 12, -76]], ['Propellant depot', [164, 8, 22]], ['To Shackleton crater ice mine', [10, 5, 170]]].forEach(([t, p]) => label(g, t, p, LITE() ? 1.6 : 1.4));
  label(g, 'EARTH', [2300, 1480, -5000], 70, '#7fc8ff');
  // boards: outside welcome panel + Dispatch Terminal network board inside the hub
  panel(T, g, ['Moon Base - Shackleton Rim Station', 'Lunar south pole, on the rim of Shackleton crater (about 89.9 S). Peaks here see sunlight most of the year, and the crater floor has stayed dark for billions of years, trapping water ice: drinking water, air and rocket fuel.',
    'Three pressurized domes joined by airlock tunnels, covered in regolith for radiation shielding. Walk in through the airlock ahead: the Dispatch Terminal in the centre dome runs the whole Solar System network.',
    'Gravity 1.62 m/s2 (one sixth of Earth). Earth is 384,400 km away: 1.3 light-seconds. Delta-V to lunar orbit: about 1.9 km/s.'], {p: [-5.5, 1.9, 6], ry: 35, w: 3.2, pxh: 760, fs: 30, bg: '#101a26', edge: '#9fd3ff'});
  const B = makeBoard(g, [hx, FL + 2.35, hz - 6.2], 0, 5.6, 'Dispatch Terminal - Solar System Transport Network');
  boardButtons(el, B, [hx, FL + 0.45, hz - 5.6], 0); travelPost(el, [hx + 7.3, FL + 1.85, hz - 3.6], -45, 'moon'); travelPost(el, [6.0, 1.9, 7.0], -35, 'moon');
  // physics
  const inDome = (x, z, pad) => domes.some(d => Math.hypot(x - d.x, z - d.z) < d.R - pad), inTun = (x, z, w, ext) => tunnels.some(t => t.ax === 'x' ? Math.abs(z - t.c) < w && x > t.a0 - ext && x < t.a1 + ext : Math.abs(x - t.c) < w && z > t.a0 - ext && z < t.a1 + ext);
  const inside = (x, z) => inDome(x, z, 0.1) || inTun(x, z, 1.7, 0);
  const ground = (x, z) => { if (inside(x, z) || (Math.abs(x) < 1.6 && z > -6.6 && z < -4.5)) return FL;
    const dp = Math.hypot(x - MB.pad[0], z - MB.pad[1]), ds = Math.hypot(x - MB.saucer[0], z - MB.saucer[1]); if (dp < MB.pad[2]) return 0.5; if (ds < MB.saucer[2]) return 0.5; return H(x, z); };
  const blocked = (x, z) => { if (inTun(x, z, 1.2, 1.2)) return false; if (inDome(x, z, 0.6)) return false; if (Math.abs(x) < 1.6 && z > -7.2 && z < -5.2) return false;   // airlock doorway
    if (domes.some(d => Math.hypot(x - d.x, z - d.z) < d.R + 0.5)) return true; if (inTun(x, z, 2.1, 0)) return true;
    if (Math.abs(z + 6) < 0.5 && Math.abs(x) < 2.7) return true;
    if (Math.hypot(x - MB.pad[0], z - MB.pad[1]) < 7.2) return true; if (Math.hypot(x - MB.saucer[0], z - MB.saucer[1]) < 7) return true;
    return Math.hypot(x, z) > 1850; };
  let t = 0, sunA = 0;
  const tick = dt => { t += dt; const a = t * 0.05; rover.position.set(Math.cos(a) * 75, H(Math.cos(a) * 75, Math.sin(a) * 75 + 10) * 0 + 0.05, Math.sin(a) * 75 + 10); rover.rotation.y = -a; earth.rotation.y += dt * 0.01;
    sunA = Math.atan2(sunP.x, sunP.z); for (const p of panels) p.rotation.y = sunA; };
  return {ground, blocked, tick, spawn: {x: 0, y: 0, z: 16, yaw: 0}, subs: {air: {x: 40, y: 140, z: 190, yaw: 12, fly: true, pitch: -0.5}, terminal: {x: 0, y: FL, z: -26, yaw: 0}, pad: {x: 80, y: 0, z: 70, yaw: 70}, saucer: {x: -86, y: 0, z: 78, yaw: -80}}, far: 20000};
}

/* ---------------- scene: Solar System Network orrery ---------------- */
function orreryScene(g, el) {
  const Y0 = -62, CZ = -92, K = kit(T); stars(g, 12000);
  g.add(new T.AmbientLight(0x5a6478, 0.9)); const sunL = new T.PointLight(0xfff2dd, 2.6, 0, 0); sunL.position.set(0, Y0, CZ); g.add(sunL);
  const lightDeck = new T.DirectionalLight(0xffffff, 0.8); lightDeck.position.set(0, 50, 40); g.add(lightDeck);
  const sun = planet(g, 'sun', 8, [0, Y0, CZ], {basic: true}); sunDisc(g, [0, Y0, CZ], 40);
  // orbits (scaled: not to scale; real numbers on the cards)
  const ORB = {earth: 30, mars: 47, jupiter: 78, saturn: 125}, PER = {earth: 365.256, mars: 686.98, jupiter: 4332.59, saturn: 10759.22};
  const L0 = {earth: 100.46457, mars: 355.44656, jupiter: 34.39644, saturn: 49.95424}, RATE = {earth: 35999.37244, mars: 19140.30268, jupiter: 3034.74612, saturn: 1222.49362};
  const Tc = (Date.now() - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525, ang0 = {}; Object.keys(L0).forEach(k => { ang0[k] = ((L0[k] + RATE[k] * Tc) % 360) * D2R; });   // real mean longitudes today
  for (const k of Object.keys(ORB)) { const ring = new T.Mesh(new T.RingGeometry(ORB[k] - 0.12, ORB[k] + 0.12, 128), new T.MeshBasicMaterial({color: 0x5a7a9a, transparent: true, opacity: 0.55, side: T.DoubleSide, fog: false, depthWrite: false})); ring.rotation.x = -Math.PI / 2; ring.position.set(0, Y0, CZ); g.add(ring); }
  const sys = {}; const mk = (k, r, opt) => { const grp = new T.Group(); g.add(grp); const b = opt && opt.proc ? moonBody(grp, k, r) : planet(grp, k, r, null, opt); sys[k] = {grp, body: b}; return sys[k]; };
  mk('earth', 3.6); mk('mars', 2.7); mk('jupiter', 7.5, {seg: 40}); mk('saturn', 6.4, {seg: 40});
  sys.saturn.body.rotation.z = 26.7 * D2R;
  { const rg = new T.RingGeometry(8.0, 14.0, 96, 1), uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - 8.0) / (14.0 - 8.0), 0.5); }
    const ring = new T.Mesh(rg, new T.MeshLambertMaterial({map: tex('saturn_ring.png'), transparent: true, side: T.DoubleSide, fog: false, depthWrite: false})); tex('saturn_ring.png').colorSpace = T.SRGBColorSpace; ring.rotation.x = -Math.PI / 2 + 26.7 * D2R; sys.saturn.grp.add(ring); }
  // moons: [parent, kind, orbit r (scaled), size, real period days]
  const MOONS = [['earth', 'moon', 6, 0.85, 27.32], ['jupiter', 'io', 10, 0.8, 1.769], ['jupiter', 'europa', 12.2, 0.75, 3.551], ['jupiter', 'ganymede', 14.6, 1.1, 7.155], ['jupiter', 'callisto', 17, 1.0, 16.689],
    ['saturn', 'enceladus', 15.5, 0.55, 1.370], ['saturn', 'rhea', 17.8, 0.7, 4.518], ['saturn', 'titan', 21, 1.15, 15.945], ['saturn', 'iapetus', 24.5, 0.7, 79.32]];
  const moons = {}; MOONS.forEach(([p, k, r, s, per], i) => { const m = k === 'moon' ? planet(g, 'moon', s, null, {seg: 24}) : moonBody(g, k, s); moons[k] = {m, p, r, per, a: i * 1.7}; });
  const SHIP = new T.MeshBasicMaterial({color: 0xffffff, fog: false, toneMapped: false});
  // node positions in the scene for each network node id
  const P = {}; const v = () => new T.Vector3();
  DATA.nodes.forEach(n => { P[n.id] = v(); });
  const nodeAt = {fp: () => sys.earth.grp.position.clone().add(new T.Vector3(-1.6, 1.6, 1.6)), starbase: () => sys.earth.grp.position.clone().add(new T.Vector3(1.4, 1.2, 1.8)), leo: () => sys.earth.grp.position.clone().add(new T.Vector3(0, 3.6, 0)),
    gateway: () => moons.moon.m.position.clone().add(new T.Vector3(0, 1.4, 0)), moonbase: () => moons.moon.m.position.clone().add(new T.Vector3(0, -0.6, 0)),
    marsorbit: () => sys.mars.grp.position.clone().add(new T.Vector3(0, 3, 0)), marscolony: () => sys.mars.grp.position.clone().add(new T.Vector3(0, 1.4, 0)),
    jupiterhub: () => moons.callisto.m.position.clone().add(new T.Vector3(0, 1.4, 0)), ganymede: () => moons.ganymede.m.position.clone(), europa: () => moons.europa.m.position.clone(), io: () => moons.io.m.position.clone(),
    saturnhub: () => moons.titan.m.position.clone().add(new T.Vector3(0, 2.2, 0)), titan: () => moons.titan.m.position.clone(), rhea: () => moons.rhea.m.position.clone(), enceladus: () => moons.enceladus.m.position.clone(), iapetus: () => moons.iapetus.m.position.clone()};
  // hub station markers (small rings) for LEO, Gateway, Mars orbit, Saturn hub
  const hubM = new T.MeshBasicMaterial({color: 0x9fe8ff, fog: false, toneMapped: false}), hubs = {};
  ['leo', 'gateway', 'marsorbit', 'saturnhub', 'jupiterhub'].forEach(id => { const h = new T.Mesh(new T.TorusGeometry(0.55, 0.12, 6, 16), hubM); g.add(h); hubs[id] = h; });
  // route ribbons (flat, double-sided, additive) + one shuttle per leg
  const SEG = 28, routes = DATA.legs.map(L => { const pos = new Float32Array((SEG + 1) * 2 * 3), idx = []; for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mat = new T.MeshBasicMaterial({color: new T.Color(L.col), transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending});
    const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; g.add(mesh);
    const ship = new T.Mesh(new T.OctahedronGeometry(0.8, 0), SHIP); ship.scale.set(1, 0.5, 1); g.add(ship);
    const helio = /^(leo-mars|gw-mars|mars-jup|leo-jup|jup-sat|leo-sat)$/.test(L.id), days = parseFloat((L.time.match(/[\d.]+/) || [1])[0]) * (/year/.test(L.time) ? 365 : /min|h\b/.test(L.time) ? 0.05 : 1);
    return {L, geo, mat, mesh, ship, helio, w: helio ? 1.0 : 0.4, period: Math.min(26, 4 + Math.log10(days + 1) * 6), ph: Math.random()}; });
  const A = v(), B2 = v(), C = v(), Q = v(), D = v(), E = v(), CAM = v(), up = new T.Vector3(0, 1, 0), Sxz = new T.Vector3(0, Y0, CZ);
  function bez(o, a, c, b, t) { const u = 1 - t; return o.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z); }
  function ctrl(r) { A.copy(P[r.L.a]); B2.copy(P[r.L.b]); C.addVectors(A, B2).multiplyScalar(0.5); const dist = A.distanceTo(B2);
    if (r.helio) { D.copy(C).sub(Sxz); D.y = 0; if (D.lengthSq() < 1) D.set(1, 0, 0); D.normalize(); C.addScaledVector(D, dist * 0.28); C.y += dist * 0.12; } else C.y += 0.8 + dist * 0.25; }
  let selLeg = null; const hl = id => { selLeg = id; routes.forEach(r => { r.mat.opacity = !id ? 0.8 : r.L.id === id ? 1 : 0.18; r.w = (r.helio ? 1.0 : 0.4) * (r.L.id === id ? 2.2 : 1); }); };
  function updRoutes(tt) { if (SC && SC.camera) { SC.camera.getWorldPosition(CAM); CAM.sub(ROOT.object3D.position); } for (const r of routes) { ctrl(r); const p = r.geo.attributes.position.array; for (let i = 0; i <= SEG; i++) { const t = i / SEG; bez(Q, A, C, B2, t); const t2 = Math.min(1, t + 0.02); bez(D, A, C, B2, t2); if (t2 === t) bez(D, A, C, B2, t - 0.02).sub(Q).negate().add(Q);
        D.sub(Q); E.copy(CAM).sub(Q); D.cross(E); if (D.lengthSq() < 1e-8) D.set(1, 0, 0); D.normalize().multiplyScalar(r.w); p.set([Q.x + D.x, Q.y + D.y, Q.z + D.z, Q.x - D.x, Q.y - D.y, Q.z - D.z], i * 6); }
      r.geo.attributes.position.needsUpdate = true; r.geo.computeBoundingSphere(); let s = ((tt / r.period + r.ph) % 2); s = s > 1 ? 2 - s : s; bez(Q, A, C, B2, s); r.ship.position.copy(Q); r.ship.rotation.y += 0.05; } }
  // labels
  const labels = []; const L2 = (txt, fn, h, col) => { const s = label(g, txt, [0, 0, 0], h, col); labels.push([s, fn]); };
  L2('Sun', () => new T.Vector3(0, Y0 + 10, CZ), 7, '#ffd36a'); L2('Earth', () => sys.earth.grp.position.clone().add(new T.Vector3(0, 6, 0)), 5.6, '#7fc8ff'); L2('Moon Base', () => moons.moon.m.position.clone().add(new T.Vector3(0, 2.6, 0)), 4.2, '#e0e0e0');
  L2('Mars', () => sys.mars.grp.position.clone().add(new T.Vector3(0, 5, 0)), 5.6, '#ff9a72'); L2('Jupiter', () => sys.jupiter.grp.position.clone().add(new T.Vector3(0, 11, 0)), 6.5, '#ffd29a'); L2('Saturn', () => sys.saturn.grp.position.clone().add(new T.Vector3(0, 10, 0)), 6.5, '#f4e2a8');
  ['io', 'europa', 'ganymede', 'callisto', 'enceladus', 'rhea', 'titan', 'iapetus'].forEach(k => L2(k[0].toUpperCase() + k.slice(1) + (k === 'callisto' ? ' (Jupiter Hub)' : k === 'titan' ? ' (Saturn Hub)' : ''), () => moons[k].m.position.clone().add(new T.Vector3(0, 1.8, 0)), 3.2, '#cfe3f2'));
  // deck: 30 m disc with rail, the network board, buttons
  const DR = 12; K.add(new T.TorusGeometry(DR - 0.2, 0.25, 6, 64), 0x3a4654, [0, -0.05, 0], [90, 0, 0]); K.cyl(1.6, 1.6, 0.06, 0x3c4a5a, [0, 0.0, 9], 20);
  const glass = new T.Mesh(new T.CircleGeometry(DR - 0.1, 48), new T.MeshBasicMaterial({color: 0x6fa8d8, transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false, fog: false})); glass.rotation.x = -Math.PI / 2; glass.position.y = 0.0; g.add(glass);
 for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; K.box(0.08, 1.1, 0.08, 0x9aa8b8, [Math.cos(a) * (DR - 0.3), 0.55, Math.sin(a) * (DR - 0.3)]); }
  K.add(new T.TorusGeometry(DR - 0.3, 0.05, 4, 72), 0xb8c8d8, [0, 1.1, 0], [90, 0, 0]);
  g.add(K.build());
  const B = makeBoard(g, [-6.6, 2.4, 1.2], 55, 6.0, 'Solar System Transport Network'); boardButtons(el, B, [-6.1, 0.55, 1.6], 55); travelPost(el, [6.8, 1.9, 2.0], -55, 'orrery');
  panel(T, g, ['How to read the map', 'Sizes and distances are compressed so everything fits (real numbers are on the cards). Planets start at their real positions for today and run fast; moons are slowed so you can follow them.', 'Each coloured arc is a route leg; the white diamonds are shuttles in transit. Point at a planet or moon, or use Prev / Next leg.'], {p: [6.0, 1.5, 6.6], ry: -95, w: 2.6, pxh: 560, fs: 30, bg: '#0d1824', edge: '#9fd3ff'});
  // clickable bodies -> node cards
  const pick = {earth: 'leo', mars: 'marscolony', jupiter: 'jupiterhub', saturn: 'saturnhub'}; const pickMoon = {moon: 'moonbase', io: 'io', europa: 'europa', ganymede: 'ganymede', callisto: 'jupiterhub', titan: 'titan', rhea: 'rhea', enceladus: 'enceladus', iapetus: 'iapetus'};
  const clickers = []; const clickable = (obj, node) => { const e = document.createElement('a-entity'); e.className = 'btn'; el.appendChild(e); const hit = new T.Mesh(new T.SphereGeometry(1, 10, 6), new T.MeshBasicMaterial({visible: false}));
    e.addEventListener('loaded', () => { e.setObject3D('mesh', hit); }, {once: true}); e.addEventListener('click', () => { B.set({node}); hl(null); const n = DATA.nodes.find(x => x.id === node); hud(n.name); }); clickers.push([e, obj, hit]); };
  Object.keys(pick).forEach(k => clickable(sys[k].body, pick[k])); Object.keys(pickMoon).forEach(k => clickable(moons[k].m, pickMoon[k]));
  let tt = 0; const wp = v();
  const tick = dt => { tt += dt;
    for (const k of Object.keys(ORB)) { const a = ang0[k] + tt * (2 * Math.PI) / (90 * Math.pow(PER[k] / 365.256, 0.55)); sys[k].grp.position.set(Math.cos(a) * ORB[k], Y0, CZ - Math.sin(a) * ORB[k]); sys[k].body.rotation.y += dt * (k === 'jupiter' || k === 'saturn' ? 0.5 : 0.25); }
    for (const k of Object.keys(moons)) { const m = moons[k], a = m.a + tt * 2 * Math.PI / (6 * Math.pow(m.per, 0.5)), c = sys[m.p].grp.position, inc = m.p === 'saturn' ? (k === 'iapetus' ? 0.27 : 0) + 26.7 * D2R * 0 : 0;
      m.m.position.set(c.x + Math.cos(a) * m.r, c.y + Math.sin(a) * m.r * Math.sin(inc), c.z - Math.sin(a) * m.r * Math.cos(inc)); }
    for (const n of DATA.nodes) if (nodeAt[n.id]) P[n.id].copy(nodeAt[n.id]());
    for (const id in hubs) { hubs[id].position.copy(P[id]); hubs[id].rotation.x = Math.PI / 2; hubs[id].rotation.z += dt; }
    updRoutes(tt); for (const [s, fn] of labels) s.position.copy(fn());
    for (const [e, obj, hit] of clickers) { obj.getWorldPosition(wp); const r = obj.geometry.parameters.radius * 1.4 + 0.6; e.object3D.position.copy(wp).sub(ROOT.object3D.position); hit.scale.setScalar(r); } };
  tick(0);
  return {ground: (x, z) => 0, blocked: (x, z) => Math.hypot(x, z) > DR - 0.6, tick, hl, spawn: {x: 0, y: 0, z: 7, yaw: 0, pitch: -0.5}, subs: {}, far: 20000};
}

/* ---------------- scene: Jupiter hub (Callisto Outpost) ---------------- */
function jupiterScene(g, el) {
  const H = craterField(23, 140, 1900, 120), K = kit(T); stars(g, 12000);
  const sunDir = [700, 380, -200]; lights(g, sunDir, 1.5, 0x6a6458, 0x2a2622, 0.5); sunDisc(g, new T.Vector3(...sunDir).normalize().multiplyScalar(9000).toArray(), 160);
  terrain(g, H, 4000, LITE() ? 90 : 120, 0x3c352c, 0x8a8070, 31); horizonRing(K, K, 2200, 26, 0x4a4238, 9, 160);
  // Jupiter (sky enlarged about 3x for VR: true size from Callisto is 4.3 deg), with Io, Europa, Ganymede in orbit around it
  const JC = new T.Vector3(-900, 2300, -5000), JR = 590; const jup = planet(g, 'jupiter', JR, JC.toArray(), {seg: LITE() ? 48 : 64}); jup.rotation.z = 3 * D2R;
  const jl = new T.DirectionalLight(0xfff2e0, 1.5); jl.position.set(...new T.Vector3(...sunDir).normalize().multiplyScalar(9000).toArray()); jl.target = jup; g.add(jl);
  const jm = [['io', 900, 26, 1.769], ['europa', 1250, 22, 3.551], ['ganymede', 1750, 38, 7.155]].map(([k, r, s, per], i) => ({k, r, per, a: 1 + i * 2.1, m: moonBody(g, k, s)}));
  // outpost: shielded dome under regolith, landing pad with a transfer shuttle, radiator, viewing deck with the board
  const FL = 0.25, DR = 10; K.cyl(DR + 0.5, DR + 1.2, 1.0, 0x4a4238, [0, 0.2, -26], 32);
  const dm = new T.Mesh(new T.SphereGeometry(DR, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshLambertMaterial({color: 0x9a9284, fog: false})); dm.scale.y = 0.55; dm.position.set(0, 0.6, -26); g.add(dm);
  K.box(4, 3.4, 6, 0xc8c4bc, [0, 1.7, -14.5]); K.box(2.2, 2.8, 0.15, 0x2a3a4a, [0, 1.5, -11.45]);
  K.cyl(20, 21, 0.5, 0x6a6458, [70, 0, 10], 28); K.cyl(16, 16, 0.05, 0xd8a040, [70, 0.27, 10], 28); K.cyl(15.4, 15.4, 0.06, 0x6a6458, [70, 0.28, 10], 28);
  { const f = K.frame(70, 0.5, 10, -30); K.cyl(2.6, 3.2, 14, 0xdcdfe4, [0, 9, 0], 20, null, f); K.cone(2.6, 6, 0xdcdfe4, [0, 19, 0], 20, null, f); K.cyl(3.4, 2.6, 3, 0x4a4e56, [0, 0.5, 0], 20, null, f); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; K.box(0.5, 5, 0.5, 0x9aa0a8, [Math.cos(a) * 3.8, 2, Math.sin(a) * 3.8], null, f); } }
  for (let i = 0; i < 6; i++) K.box(0.15, 7, 14, 0xa4a8ae, [-48 + i * 4, 4.5, -10], [0, 0, 0]);   // radiators (fission power: sunlight is 1/27 of Earth's here)
  K.cyl(0.35, 0.6, 18, 0xa8acb2, [-30, 9, -48], 6); K.box(1, 1, 1, 0xd04030, [-30, 18.3, -48]);
  K.cyl(12, 12, 0.4, 0x2e3440, [0, 0.0, 0], 36); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; K.box(0.08, 1.0, 0.08, 0x9aa8b8, [Math.cos(a) * 11.7, 0.7, Math.sin(a) * 11.7]); }
  g.add(K.build({jitter: 0.06}));
  label(g, 'JUPITER', [JC.x, JC.y + JR + 120, JC.z], 70, '#ffd29a'); const ml = jm.map(m => label(g, m.k[0].toUpperCase() + m.k.slice(1), [0, 0, 0], 34, '#cfe3f2'));
  label(g, 'Callisto Outpost (shielded dome)', [0, 8, -26], 1.6); label(g, 'Shuttle pad: Ganymede / Europa / Io / Saturn', [70, 24, 10], 1.6); label(g, 'Fission power radiators', [-38, 10, -10], 1.4);
  panel(T, g, ['Jupiter Hub - Callisto Outpost', 'Callisto orbits Jupiter at 1.88 million km, outside the worst of the radiation belts, which is why NASA\'s HOPE study (2003) picked it for a crewed base. Surface gravity 1.24 m/s2; -139 C at noon.',
    'Shuttles run to Ganymede (5.8 days), Europa (2.6 days on from Ganymede) and Io (robotic, deep in the radiation belts). Jupiter is 588-968 million km from Earth: 33-54 light-minutes.',
    'Jupiter is drawn about 3x its true size in the sky (true: 4.3 deg, eight Full Moons across).'], {p: [-4.6, 1.8, -5.6], ry: 30, w: 3.0, pxh: 760, fs: 29, bg: '#14110c', edge: '#ffd29a'});
  const B = makeBoard(g, [4.6, 2.5, -6.4], -28, 5.4, 'Jupiter Hub - network board'); boardButtons(el, B, [4.4, 0.6, -5.8], -28); travelPost(el, [8.2, 1.9, 2.4], -80, 'jupiter');
  let t = 0; const tick = dt => { t += dt; jup.rotation.y += dt * 0.03; jm.forEach((m, i) => { const a = m.a + t * 2 * Math.PI / (20 * Math.sqrt(m.per)); m.m.position.set(JC.x + Math.cos(a) * m.r, JC.y + Math.sin(a) * m.r * 0.16, JC.z + Math.sin(a) * m.r * 0.9); ml[i].position.copy(m.m.position); ml[i].position.y += 60; }); };
  tick(0);
  const blocked = (x, z) => { if (Math.hypot(x, z + 26) < DR + 0.6) return true; if (Math.abs(x) < 2.2 && z < -11.3 && z > -17.6) return true; if (Math.hypot(x - 70, z - 10) < 5) return true; return Math.hypot(x, z) > 1850; };
  return {ground: (x, z) => (Math.hypot(x, z) < 12 ? 0.2 : Math.hypot(x - 70, z - 10) < 20 ? 0.5 : H(x, z)), blocked, tick, spawn: {x: 0, y: 0.2, z: 4, yaw: 0}, subs: {}, far: 20000};
}

/* ---------------- scene: Saturn hub (orbital station deck) ---------------- */
function saturnScene(g, el) {
  const K = kit(T); stars(g, 12000);
  const sunDir = [-900, 300, 500]; g.add(new T.AmbientLight(0x404858, 0.35)); const dl = new T.DirectionalLight(0xfff4e4, 1.1); dl.position.set(...sunDir); g.add(dl); sunDisc(g, new T.Vector3(...sunDir).normalize().multiplyScalar(9000).toArray(), 110);
  // Saturn: from above the ring plane, rings open; Titan, Enceladus (with a plume), Rhea, Iapetus
  const SC2 = new T.Vector3(200, 1100, -4300), SR = 900; const sat = planet(g, 'saturn', SR, SC2.toArray(), {seg: LITE() ? 48 : 64});
  const tilt = 30 * D2R; sat.rotation.x = tilt;
  const rg = new T.RingGeometry(SR * 1.24, SR * 2.27, 128, 1), uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - SR * 1.24) / (SR * 1.03), 0.5); }
  const ring = new T.Mesh(rg, new T.MeshLambertMaterial({map: tex('saturn_ring.png'), transparent: true, side: T.DoubleSide, fog: false, depthWrite: false})); ring.position.copy(SC2); ring.rotation.x = -Math.PI / 2 + tilt; g.add(ring);
  const sl = new T.DirectionalLight(0xfff4e4, 0.6); sl.position.copy(new T.Vector3(...sunDir).normalize().multiplyScalar(9000)); sl.target = sat; g.add(sl);
  const sm = [['titan', 2600, 70, 15.945], ['rhea', 1900, 26, 4.518], ['enceladus', 1500, 16, 1.370], ['iapetus', 3400, 24, 79.32]].map(([k, r, s, per], i) => ({k, r, per, a: 0.6 + i * 1.6, m: moonBody(g, k, s)}));
  const plume = new T.Sprite(new T.SpriteMaterial({map: canvasTex(64, 128, (c) => { const gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(220,240,255,0.9)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(28, 128); c.lineTo(36, 128); c.lineTo(64, 0); c.lineTo(0, 0); c.fill(); }), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending})); plume.scale.set(30, 50, 1); plume.center.set(0.5, 1); g.add(plume);
  // the deck: 32 m hexagonal station deck with rail, truss arms, docking ring, shuttle
  const DR = 16; K.cyl(DR, DR, 0.5, 0x2a323c, [0, -0.25, 0], 6); K.cyl(DR - 0.4, DR - 0.4, 0.02, 0x3a4654, [0, 0.01, 0], 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, b = (i + 1) / 6 * Math.PI * 2 + Math.PI / 6, R0 = (DR - 0.5) * Math.cos(Math.PI / 6);
    const x0 = Math.cos(a) * (DR - 0.5), z0 = Math.sin(a) * (DR - 0.5), x1 = Math.cos(b) * (DR - 0.5), z1 = Math.sin(b) * (DR - 0.5), L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0) / D2R;
    K.box(L, 0.08, 0.08, 0xb8c8d8, [(x0 + x1) / 2, 1.1, (z0 + z1) / 2], [0, ry, 0]); for (let k = 0; k <= 4; k++) K.box(0.08, 1.1, 0.08, 0x9aa8b8, [x0 + (x1 - x0) * k / 4, 0.55, z0 + (z1 - z0) * k / 4]); void R0; }
  for (const s of [-1, 1]) { K.box(3, 1.2, 40, 0x6a7480, [s * 24, -1, 4], [0, 0, 0]); for (let k = 0; k < 6; k++) K.box(0.2, 0.2, 1.6, 0x9aa8b8, [s * 24, -0.3, -14 + k * 7]); K.box(10, 0.15, 26, 0xd8dde2, [s * 31, -1, 4]); }   // truss arms + radiators
  K.add(new T.TorusGeometry(5, 0.8, 8, 24), 0x8a96a4, [0, -1, 24], [0, 0, 0]); K.cyl(1.8, 1.8, 8, 0xdcdfe4, [0, -1, 30], 16, [90, 0, 0]); K.cone(1.8, 3, 0xdcdfe4, [0, -1, 35.5], 16, [90, 0, 0]);
  K.cyl(2, 3, 5, 0x2a323c, [0, -3, 0], 12);
  g.add(K.build({jitter: 0.05}));
  label(g, 'SATURN', [SC2.x, SC2.y + SR + 160, SC2.z], 80, '#f4e2a8'); const ml = sm.map(m => label(g, m.k[0].toUpperCase() + m.k.slice(1), [0, 0, 0], 40, '#cfe3f2'));
  label(g, 'Shuttle to Titan Base', [0, 3, 30], 1.4);
  panel(T, g, ['Saturn Hub - Orbital Transfer Station', 'The station co-orbits with Titan, 1.22 million km from Saturn, tilted above the ring plane for this open-ring view. Arrivals aerobrake in Titan\'s thick nitrogen air, then dock here.',
    'Shuttles: Titan Base (1 day), Rhea (4.8 days), Enceladus geysers (1.4 days on from Rhea), Iapetus (21.8 days). Saturn is 1.2-1.67 billion km from Earth: 68-84 light-minutes.',
    'Saturn and the moons are drawn larger than true size so you can see them in VR.'], {p: [-4.8, 1.8, -5.4], ry: 32, w: 3.0, pxh: 740, fs: 29, bg: '#14120c', edge: '#f4e2a8'});
  const B = makeBoard(g, [4.8, 2.5, -6.2], -30, 5.4, 'Saturn Hub - network board'); boardButtons(el, B, [4.6, 0.6, -5.6], -30); travelPost(el, [8.6, 1.9, 2.6], -80, 'saturn');
  let t = 0; const tick = dt => { t += dt; sat.rotation.y += dt * 0.03; sm.forEach((m, i) => { const a = m.a + t * 2 * Math.PI / (24 * Math.sqrt(m.per)); const x = Math.cos(a) * m.r, z = Math.sin(a) * m.r;
    m.m.position.set(SC2.x + x, SC2.y + z * Math.sin(tilt) * -1 + (m.k === 'iapetus' ? z * 0.27 : 0), SC2.z + z * Math.cos(tilt)); ml[i].position.copy(m.m.position); ml[i].position.y += m.k === 'titan' ? 110 : 50; });
    plume.position.copy(sm[2].m.position); plume.position.y -= 14; };
  tick(0);
  return {ground: () => 0, blocked: (x, z) => Math.hypot(x, z) > (DR - 0.8) * Math.cos(Math.PI / 6), tick, spawn: {x: 0, y: 0, z: 6, yaw: 0}, subs: {}, far: 20000};
}

/* ---------------- room plumbing: build / switch scenes in place ---------------- */
const BUILD = {moon: moonScene, orrery: orreryScene, jupiter: jupiterScene, saturn: saturnScene};
function dispose(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { for (const k in x) if (x[k] && x[k].isTexture && !Object.values(texCache).includes(x[k])) x[k].dispose(); x.dispose && x.dispose(); }); }); }
function setFly(on) { if (!window.JFVR) return; JFVR.fly = !!on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (on ? 'ON' : 'OFF')); }
function level(p) { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls']; if (lc && SC && !SC.is('vr-mode')) lc.pitchObject.rotation.x = p || 0; }
function show(scene, sub) {
  if (!BUILD[scene]) scene = 'orrery';
  if (cur && cur.name === scene) { place(sub); return; }
  if (cur) { const o = cur; o.el.parentNode && o.el.parentNode.removeChild(o.el); ROOT.object3D.remove(o.g); dispose(o.g); cur = null; }
  const g = new T.Group(); g.name = 'solarnet-' + scene; ROOT.object3D.add(g); const el = document.createElement('a-entity'); el.id = 'sn-' + scene; ROOT.appendChild(el);
  const t0 = performance.now(); const S = BUILD[scene](g, el); cur = Object.assign({name: scene, g, el}, S);
  if (SC && SC.camera && S.far && SC.camera.far < S.far) { SC.camera.far = S.far; SC.camera.updateProjectionMatrix(); }
  let tris = 0; g.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  console.log('solarnet: ' + scene + ' built, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms');
  ROOM.spawn = S.spawn; window.FP_SOLARNET_ROOM.scene = scene;
  if (CTX && CTX._mounted) place(sub);
  hud(SCN[scene]);
}
function place(sub) { if (!cur || !CTX) return; const s = (sub && cur.subs[sub]) || cur.spawn; setFly(!!s.fly); CTX.teleport(s.x, s.y || 0, s.z, s.yaw || 0); setTimeout(() => level(s.pitch || 0), 60); }
const ROOM = {
  env: {background: 0x000000, fog: null, far: 20000},
  spawn: {x: 0, y: 0, z: 16, yaw: 0},
  ground: (x, z, y) => cur && cur.ground ? cur.ground(x, z, y) : 0,
  blocked: (x, z, y) => !!(cur && cur.blocked && !(window.JFVR && JFVR.fly) && cur.blocked(x, z, y)),
  async mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl; CTX._mounted = false;
    if (!DATA) DATA = await fetch('/raynham/vr/space/network/network.json?v=2').then(r => { if (!r.ok) throw new Error('network.json ' + r.status); return r.json(); });
    animate(rootEl, dt => { if (cur && cur.tick) cur.tick(dt); });
    const o = ctx.opts || {}; show(o.scene || 'moon', o.sub);
    const s = (o.sub && cur.subs[o.sub]) || cur.spawn; ROOM.spawn = {x: s.x, y: s.y || 0, z: s.z, yaw: s.yaw || 0}; CTX._mounted = true;
    if (s.fly || s.pitch) setTimeout(() => { setFly(!!s.fly); level(s.pitch || 0); }, 120);
  },
  unmount() { if (cur) { dispose(cur.g); cur = null; } CTX = null; ROOT = null; setFly(false); }
};
window.FP_SOLARNET_ROOM = {show: (s, sub) => show(s, sub), travel, get data() { return DATA; }, scene: null, stats: () => cur && {scene: cur.name}};
window.FP_ROOMS.register('solarsys', ROOM);
