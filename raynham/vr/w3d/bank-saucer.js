/* Flying Saucer Behind the Bank - Mars & Egyptian Obelisks tour (Dec 26 2026).
   Restores the flying saucer on the lawn behind (north of) the Bank at Raynham. Walk up to it (or point + trigger / tap) to open
   the destination board: Mars, six Egyptian obelisks around the world, and Egypt's New Administrative Capital. Each obelisk arrival
   stands at the real landmark on the real satellite Earth (Real Earth free anchor), with a red-granite obelisk on its plaza.
   Public site: no private residences are destinations. */
(function () {
'use strict';
if (window.__fpBankSaucer) return; window.__fpBankSaucer = 1;
const W3D = window.W3D = window.W3D || {};
const SX = 1004, SZ = -418;
const DESTS = [
  {id: 'mars', name: 'Mars', sub: 'Mars Colony launch pad'},
  {id: 'london-obelisk', name: "London - Cleopatra's Needle", sub: 'Victoria Embankment, River Thames', lat: 51.508611, lon: -0.120278, h: 20.9, kind: 'london'},
  {id: 'paris-obelisk', name: 'Paris - Luxor Obelisk', sub: 'Place de la Concorde', lat: 48.865556, lon: 2.321111, h: 22.8, kind: 'paris'},
  {id: 'newyork-obelisk', name: "New York - Cleopatra's Needle", sub: 'Central Park, behind the Met', lat: 40.779667, lon: -73.965417, h: 21.2, kind: 'ny'},
  {id: 'thebes-obelisk', name: 'Thebes - Luxor Temple Obelisk', sub: 'Luxor Temple, east bank of the Nile', lat: 25.699722, lon: 32.639167, h: 25, kind: 'luxor'},
  {id: 'rome-obelisk', name: 'Rome - Pantheon Obelisk', sub: 'Obelisco Macuteo, Piazza della Rotonda', lat: 41.899194, lon: 12.476778, h: 6.3, kind: 'rome'},
  {id: 'heliopolis-obelisk', name: 'Heliopolis - Obelisk of Senusret I', sub: 'Al-Masalla, El Matareya, Cairo', lat: 30.129444, lon: 31.307500, h: 20.7, kind: 'helio'},
  {id: 'egypt-new-capital', name: "Egypt's New Administrative Capital", sub: 'Iconic Tower, CBD, Green River', lat: 30.0131, lon: 31.7375, kind: 'nac'}
];
const hud = m => { try { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
const gh = (x, z) => { try { const y = W3D.groundAt(x, z, 200); if (isFinite(y)) return y; } catch (e) {} return W3D.terrainH ? W3D.terrainH(x, z) : 34; };

/* ---------- canvas text ---------- */
function textTex(lines, w, h, bg, fg, title) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d4af37'; g.lineWidth = Math.max(4, h * 0.03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((ln, i) => { g.fillStyle = i === 0 && title ? '#f7dc84' : fg; let size = Math.round(h / (lines.length + 1.2)); const weight = (i === 0 && title ? 'bold ' : '600 ');
    g.font = weight + size + 'px Georgia, serif';
    while (size > 14 && g.measureText(ln).width > w * 0.88) { size -= 1; g.font = weight + size + 'px Georgia, serif'; }
    g.fillText(ln, w / 2, h * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- the saucer ---------- */
let root = null, board = null, boardOpen = false, sign = null;
function buildSaucer() {
  const y = gh(SX, SZ);
  root = new THREE.Group(); root.name = 'bank-saucer'; root.position.set(SX, y, SZ); root.userData.noFar = true;
  const hull = new THREE.MeshStandardMaterial({color: 0xb9c0c8, metalness: 0.75, roughness: 0.32});
  const dark = new THREE.MeshStandardMaterial({color: 0x4d5560, metalness: 0.6, roughness: 0.45});
  const gold = new THREE.MeshStandardMaterial({color: 0xd4af37, metalness: 0.8, roughness: 0.3});
  const glass = new THREE.MeshStandardMaterial({color: 0x7fd4e8, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.62, emissive: 0x1d5f70, emissiveIntensity: 0.5});
  // stone landing pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.4, 0.3, 48), new THREE.MeshBasicMaterial({color: 0x9a948a})); pad.position.y = 0.15; root.add(pad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10.4, 0.12, 8, 64), gold); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; root.add(ring);
  const s = new THREE.Group(); s.position.y = 1.9; s.name = 'bank-saucer-hull'; root.add(s);
  const top = new THREE.Mesh(new THREE.SphereGeometry(7.2, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), hull); top.scale.y = 0.32; s.add(top);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(7.2, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), dark); bot.scale.y = 0.26; s.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.22, 10, 64), gold); rim.rotation.x = Math.PI / 2; s.add(rim);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.y = 1.75; dome.scale.y = 0.8; s.add(dome);
  const lights = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({color: i % 2 ? 0xfff1b0 : 0xb22234}));
    l.position.set(Math.cos(a) * 6.6, -0.45, Math.sin(a) * 6.6); s.add(l); lights.push(l); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.6, 8), dark);
    leg.position.set(Math.cos(a) * 3.6, -1.1, Math.sin(a) * 3.6); s.add(leg); }
  // boarding ramp toward the south (toward the Bank)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 6.2), new THREE.MeshBasicMaterial({color: 0x8d939b}));
  ramp.position.set(0, 0.95, 6.4); ramp.rotation.x = 0.28; root.add(ramp);
  root.userData.spin = s; root.userData.lights = lights;
  // sign
  const sg = new THREE.Group(); sg.position.set(8.6, 0.3, 7.2); root.add(sg);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 8), gold); post.position.y = 1.1; sg.add(post);
  const tex = textTex(['Flying Saucer Behind the Bank', 'Mars  ·  Egyptian Obelisks  ·  New Capital', 'Walk up or tap the saucer to choose'], 1024, 300, '#0d1b33', '#f4efe4', true);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.23), new THREE.MeshBasicMaterial({map: tex})); pl.position.y = 2.3; sg.add(pl);
  const pb = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.23), new THREE.MeshBasicMaterial({map: tex})); pb.position.set(0, 2.3, -0.01); pb.rotation.y = Math.PI; sg.add(pb);
  sign = sg;
  // click target
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 5, 16), new THREE.MeshBasicMaterial({visible: false})); hit.position.y = 2.2; hit.name = 'bank-saucer-hit'; root.add(hit);
  const el = document.createElement('a-entity'); el.setAttribute('class', 'clickable'); el.id = 'bank-saucer-click';
  document.querySelector('a-scene').appendChild(el); el.setObject3D('mesh', hit); hit.el = el;
  el.addEventListener('click', () => openBoard());
  document.querySelector('a-scene').object3D.add(root);
  W3D.keepOut = (W3D.keepOut || []).concat([{x: SX, z: SZ, r: 13, name: 'Flying Saucer Behind the Bank'}]);
}

/* ---------- destination board (in-world panel; nothing added to the phone bottom bar) ---------- */
const BW = 3.2, BH = 3.0;
function buildBoard() {
  board = new THREE.Group(); board.name = 'bank-saucer-board'; board.visible = false;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({color: 0x0d1b33, side: THREE.DoubleSide})); board.add(bg);
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(BW + 0.1, BH + 0.1), new THREE.MeshBasicMaterial({color: 0xd4af37, side: THREE.DoubleSide})); frame.position.z = -0.005; board.add(frame);
  const title = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.2, 0.36), new THREE.MeshBasicMaterial({map: textTex(['Flying Saucer - choose a destination'], 1024, 120, '#0d1b33', '#f7dc84', true), transparent: true}));
  title.position.set(0, BH / 2 - 0.26, 0.01); board.add(title);
  const items = DESTS.concat([{id: 'close', name: 'Close'}]);
  const cols = 2, rows = Math.ceil(items.length / cols), cw = (BW - 0.3) / cols, ch = 0.46;
  items.forEach((d, i) => {
    const cx = -BW / 2 + 0.15 + cw / 2 + (i % cols) * cw, cy = BH / 2 - 0.62 - Math.floor(i / cols) * (ch + 0.08);
    const col = d.id === 'close' ? 0x5a1f28 : d.id === 'mars' ? 0x8b3a2a : 0x1b3a66;
    const parts = d.name.indexOf(' - ') > 0 ? d.name.split(' - ') : [d.name];
    const b = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.08, ch), new THREE.MeshBasicMaterial({map: textTex(parts, 512, parts.length > 1 ? 150 : 96, '#' + col.toString(16).padStart(6, '0'), '#ffffff', false)}));
    b.position.set(cx, cy, 0.012); b.userData.dest = d.id; b.name = 'bank-saucer-dest-' + d.id; board.add(b);
    const e = document.createElement('a-entity'); e.setAttribute('class', 'clickable'); document.querySelector('a-scene').appendChild(e); e.setObject3D('mesh', b); b.el = e; board.add(b);   // setObject3D re-parents the mesh to the entity: put it back on the board
    e.addEventListener('click', () => { if (d.id === 'close') closeBoard(); else fly(d.id); });
  });
  document.querySelector('a-scene').object3D.add(board);
}
function placeBoard() {
  const cam = document.querySelector('a-scene').camera; const cp = cam.getWorldPosition(new THREE.Vector3());
  const dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1); dir.normalize();
  board.position.copy(cp).addScaledVector(dir, 3.0); board.position.y = cp.y - 0.1;
  board.lookAt(cp.x, board.position.y, cp.z);
  const cam2 = cam; const aspect = cam2.aspect || 1; const halfH = Math.tan(THREE.MathUtils.degToRad(cam2.fov || 80) / 2) * 3.0;
  const fit = Math.min(1, (halfH * aspect * 0.92) / (BW / 2), (halfH * 0.86) / (BH / 2)); board.scale.setScalar(fit);
}
function openBoard() { if (!board) buildBoard(); placeBoard(); board.visible = true; boardOpen = true; }
function closeBoard() { if (board) board.visible = false; boardOpen = false; }

/* ---------- arrivals at real landmarks ---------- */
let site = null, siteFor = null;
function setGlobeHidden(hide) {
  const g = document.querySelector('a-scene').object3D.getObjectByName('globe'); if (!g) return;
  if (hide) { if (g.userData._bsVis === undefined) g.userData._bsVis = g.visible; g.visible = false; }
  else if (g.userData._bsVis !== undefined) { g.visible = g.userData._bsVis; delete g.userData._bsVis; }
}
let siteReturnBtn = null;
function showSiteReturn(on) {
  if (!siteReturnBtn) {
    const b = document.createElement('button'); b.id = 'bank-saucer-site-return'; b.textContent = 'Return to Raynham';
    b.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:40;padding:10px 16px;border-radius:10px;border:2px solid #d4af37;background:#5a1f28;color:#fff;font:600 15px Georgia,serif;display:none';
    b.onclick = () => goHome();
    document.body.appendChild(b); siteReturnBtn = b;
  }
  siteReturnBtn.style.display = on ? 'block' : 'none';
}
function clearSite() { showSiteReturn(false); setGlobeHidden(false); if (site) { site.parent.remove(site); site.traverse(o => { if (o.geometry) o.geometry.dispose(); }); site = null; siteFor = null; } }
function graniteTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#9a8b86'; g.fillRect(0, 0, 128, 512);   // weathered pink-grey granite
  for (let i = 0; i < 900; i++) { const v = Math.random(); g.fillStyle = v > 0.5 ? 'rgba(70,62,60,0.28)' : 'rgba(214,204,198,0.28)'; g.fillRect(Math.random() * 128, Math.random() * 512, 2, 2); }
  // carved glyph columns
  g.fillStyle = 'rgba(78,68,66,0.5)'; for (const x of [40, 64, 88]) for (let y = 40; y < 470; y += 22) { g.fillRect(x - 6, y, 12, 3); g.fillRect(x - 2, y + 6, 4, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function obeliskMesh(h) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({map: graniteTex(), roughness: 0.7, metalness: 0.05});
  const base = h * 0.075, top = base * 0.66, shaft = h * 0.86;
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(base * 2.6, h * 0.05, base * 2.6), mat); b1.position.y = h * 0.025; g.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(base * 1.9, h * 0.06, base * 1.9), mat); b2.position.y = h * 0.08; g.add(b2);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(top, base, shaft, 4, 1), mat); sh.rotation.y = Math.PI / 4; sh.scale.z = 1; sh.position.y = h * 0.11 + shaft / 2; g.add(sh);
  const py = new THREE.Mesh(new THREE.ConeGeometry(top * 1.02, h * 0.05, 4), new THREE.MeshStandardMaterial({color: 0xc9a24a, metalness: 0.7, roughness: 0.35})); py.rotation.y = Math.PI / 4; py.position.y = h * 0.11 + shaft + h * 0.025; g.add(py);
  return g;
}

function facadeTex(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  if (kind === 'glass') {
    const grd = g.createLinearGradient(0, 0, 256, 0); grd.addColorStop(0, '#6d8ea3'); grd.addColorStop(0.5, '#9fb9c8'); grd.addColorStop(1, '#5d7f95');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
    for (let y = 6; y < 512; y += 16) { for (let x = 4; x < 256; x += 14) {
      const v = Math.random(); g.fillStyle = v > 0.82 ? '#d7e6ee' : v > 0.45 ? '#7fa3b6' : '#4e6d80';
      g.fillRect(x, y, 11, 12); }
      g.fillStyle = 'rgba(30,45,55,0.35)'; g.fillRect(0, y + 13, 256, 2); }
  } else {
    g.fillStyle = '#d9ccb4'; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(140,124,100,0.45)'; g.lineWidth = 1;
    for (let y = 0; y < 512; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    for (let y = 8; y < 512; y += 22) for (let x = 8; x < 256; x += 20) { g.fillStyle = Math.random() > 0.7 ? '#6d7f86' : '#3e5560'; g.fillRect(x, y, 10, 14); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function paveTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b7b1a6'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(90,84,76,0.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 18); return t;
}
function roadTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#4a4d52'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d8d2c4'; for (let y = 8; y < 128; y += 28) g.fillRect(60, y, 8, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8); return t;
}
function box(w, h, d, color, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({color})); m.position.set(x, y + h / 2, z); return m; }
function label(text, sub, y) { const t = textTex([text, sub], 1024, 220, '#0d1b33', '#f4efe4', true); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.94), new THREE.MeshBasicMaterial({map: t, side: THREE.DoubleSide})); m.position.y = y; return m; }
function returnBoard() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.8), new THREE.MeshBasicMaterial({map: textTex(['Return to Raynham'], 512, 120, '#5a1f28', '#ffffff', false), side: THREE.DoubleSide}));
  b.position.y = 1.6; g.add(b);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), new THREE.MeshBasicMaterial({color: 0xd4af37})); post.position.y = 0.6; g.add(post);
  const e = document.createElement('a-entity'); e.setAttribute('class', 'clickable'); document.querySelector('a-scene').appendChild(e); e.setObject3D('mesh', b); b.el = e; g.add(b);   // keep the sign on its post (setObject3D re-parents the mesh)
  e.addEventListener('click', () => goHome());
  g.userData.el = e; return g;
}
function standOff(d) { return d.kind === 'london' ? -62 : 58; }
function faceYaw(d) { return d.kind === 'london' ? 180 : 0; }

function surround(d) {
  const g = new THREE.Group(); g.name = 'bank-saucer-surround';
  const add = (w, dep, mat, x, y, z) => { mat.polygonOffset = true; mat.polygonOffsetFactor = -8; mat.polygonOffsetUnits = -8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, dep), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 3; g.add(m); return m; };
  const pave = () => new THREE.MeshLambertMaterial({map: paveTex()});
  if (d.kind === 'london') {
    // Victoria Embankment paving on the north bank, stone embankment wall, Thames to the south
    add(420, 260, pave(), 0, 0.02, -120);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(420, 2.2, 1.6), new THREE.MeshLambertMaterial({color: 0x8d877c})); wall.position.set(0, 0.6, 8); g.add(wall);
    add(520, 180, new THREE.MeshLambertMaterial({color: 0x3d6274}), 0, -1.4, 100);
    add(420, 80, pave(), 0, 0.02, 48); // south bank strip beyond the river is not needed; keep near bank continuous
  } else if (d.kind === 'paris' || d.kind === 'rome') {
    add(360, 360, pave(), 0, 0.02, 0);
  } else if (d.kind === 'ny') {
    add(420, 420, new THREE.MeshLambertMaterial({color: 0x5d7d45}), 0, 0.015, 0);
    add(8, 180, pave(), 0, 0.03, 40);
  } else if (d.kind === 'luxor') {
    add(280, 240, new THREE.MeshLambertMaterial({map: paveTex()}), 0, 0.02, 0);
    const wallM = new THREE.MeshLambertMaterial({color: 0xcbb892});
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 180), wallM); w.position.set(s * 70, 4, -10); g.add(w); }
  } else {
    add(380, 380, new THREE.MeshLambertMaterial({color: 0xcbb98a}), 0, 0.015, 0);
  }
  return g;
}
function buildSite(d, x, y, z) {
  clearSite();
  site = new THREE.Group(); site.name = 'bank-saucer-site-' + d.id; site.position.set(x, y, z); siteFor = d.id;
  // local lights so the monument, plaza and buildings are shaded instead of flat unlit colour
  const hemi = new THREE.HemisphereLight(0xf4f7ff, 0x6b6254, 1.15); site.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.7); sun.position.set(40, 80, 30); site.add(sun);
  if (d.kind === 'nac') {
    // Egypt's New Administrative Capital: Iconic Tower (~394 m) with the CBD towers, government district and the Green River park
    const glass = new THREE.MeshStandardMaterial({map: facadeTex('glass'), color: 0xffffff, metalness: 0.35, roughness: 0.28});
    const stone = new THREE.MeshStandardMaterial({map: facadeTex('stone'), color: 0xffffff, roughness: 0.82, metalness: 0.02});
    // paved plaza and roads so the district does not sit on bare sand
    const pave = new THREE.Mesh(new THREE.PlaneGeometry(900, 780), new THREE.MeshLambertMaterial({map: paveTex()})); pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.03, -40); site.add(pave);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(22, 760), new THREE.MeshLambertMaterial({map: roadTex()})); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.06, -40); site.add(road);
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(860, 18), new THREE.MeshLambertMaterial({color: 0x4a4d52})); road2.rotation.x = -Math.PI / 2; road2.position.set(0, 0.06, 70); site.add(road2);
    const icon = new THREE.Mesh(new THREE.CylinderGeometry(16, 30, 394, 24), glass); icon.position.set(0, 197, -260); site.add(icon);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(16, 30, 24), new THREE.MeshStandardMaterial({color: 0xc9a24a, metalness: 0.6, roughness: 0.35})); crown.position.set(0, 409, -260); site.add(crown);
    const hs = [190, 240, 160, 210, 140, 175, 225, 150, 200, 130, 185, 165];
    hs.forEach((h, i) => { const a = (i / hs.length) * Math.PI * 1.2 - Math.PI * 0.6 - Math.PI / 2; const r = 150 + (i % 3) * 55;
      const t = new THREE.Mesh(new THREE.BoxGeometry(38, h, 38), i % 2 ? glass : stone); t.position.set(Math.cos(a) * r, h / 2, -260 + Math.sin(a) * r * 0.8); t.rotation.y = a; site.add(t); });
    // government district: sandstone blocks with domes
    for (let i = -2; i <= 2; i++) { site.add(box(70, 28, 50, 0xd8c7a4, i * 90, 0, 120)); const dm = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({color: 0xc2b18e})); dm.position.set(i * 90, 28, 120); site.add(dm); }
    // Green River park strip
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(520, 46), new THREE.MeshLambertMaterial({color: 0x4f7f3a})); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0.05, 20); site.add(gr);
    const rv = new THREE.Mesh(new THREE.PlaneGeometry(520, 14), new THREE.MeshLambertMaterial({color: 0x2f6f8f})); rv.rotation.x = -Math.PI / 2; rv.position.set(0, 0.08, 20); site.add(rv);
    // Oblisco Capitale
    const ob = obeliskMesh(93.6); ob.position.set(0, 0, -60); site.add(ob);
    site.add(label("Egypt's New Administrative Capital", 'Iconic Tower · CBD · Government District · Green River', 100));
  } else {
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(14, 14.3, 0.25, 40), new THREE.MeshLambertMaterial({color: d.kind === 'rome' ? 0x8d8578 : 0xa39c8e})); plaza.position.y = 0.12; site.add(plaza);
    const ob = obeliskMesh(d.h); ob.position.y = 0.25; site.add(ob);
    if (d.kind === 'rome') { // on top of the Fontana del Pantheon basin base
      const f = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.4, 24), new THREE.MeshLambertMaterial({color: 0xcfc8b8})); f.position.y = 0.95; site.add(f); ob.position.y = 1.65;
    }
    if (d.kind === 'paris') { for (const s of [-1, 1]) { const fnt = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 0.9, 28), new THREE.MeshLambertMaterial({color: 0x3b6f86})); fnt.position.set(s * 26, 0.45, 0); site.add(fnt); } }
    if (d.kind === 'london') { for (const s of [-1, 1]) { const sph = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), new THREE.MeshStandardMaterial({color: 0x7a5a3a, metalness: 0.6, roughness: 0.5})); sph.scale.set(1.8, 0.8, 0.9); sph.position.set(s * 5.5, 1.2, 2.5); site.add(sph);
        const ped = box(3.6, 0.8, 2, 0x8d8578, s * 5.5, 0.25, 2.5); site.add(ped); } }
    const lb = label(d.name, d.sub, d.h + 4); if (d.kind === 'london') lb.rotation.y = Math.PI; site.add(lb);
  }
  if (d.kind !== 'nac') site.add(surround(d));
  // return sign stands beside the arrival point, facing the visitor
  const rb = returnBoard();
  // phone view is narrow: keep the sign close to the centre line and far enough ahead to stay in frame, facing the visitor
  if (d.kind === 'nac') { rb.position.set(28, 0, 690); rb.scale.setScalar(3.2); }
  else if (d.kind === 'london') { rb.position.set(-3.2, 0, -44); rb.rotation.y = Math.PI; }
  else { rb.position.set(3.2, 0, 40); }
  rb.scale.setScalar(1.8);
  site.add(rb);
  document.querySelector('a-scene').object3D.add(site);
  showSiteReturn(true);
  if (d.kind !== 'nac') setGlobeHidden(true);   // blank globe tiles were covering the surrounding ground
}
function groundUnder(x, z) {
  const RE = W3D.realEarth; if (!RE) return null;
  let h = null;
  if (RE.tiles && RE.tiles.group) {
  try { const rc = new THREE.Raycaster(new THREE.Vector3(x, 3000, z), new THREE.Vector3(0, -1, 0), 0, 8000); h = rc.intersectObject(RE.tiles.group, true)[0] || null; } catch (e) { h = null; }
  }
  if (h) return h.point.y;
  // Without a pinned destination frame, groundAt is the curved globe far from home (~-6 km) and buries the site.
  const RE2 = W3D.realEarth;
  if (RE2 && RE2.pin) { try { const g = W3D.groundAt(x, z, 5000); if (isFinite(g) && g > -1500) return g; } catch (e) {} return 0; }
  return null;
}

function followGround(my, d, arrive, visitorMoved) {
  const t0 = performance.now(); let last = site ? site.position.y : 0;
  const tick = () => {
    if (my !== trip || !site) return;
    const gy = groundUnder(site.position.x, site.position.z);
    if (gy !== null && isFinite(gy) && gy > -1500 && Math.abs(gy - site.position.y) > 0.35) {
      site.position.y = gy;   // whole site, including the return sign, moves onto the terrain
      if (Math.abs(gy - last) > 0.35) { last = gy; if (!visitorMoved()) { try { arrive(); } catch (e) {} } }
    }
    if (performance.now() - t0 < 30000) setTimeout(tick, 500);
  };
  setTimeout(tick, 400);
}
let trip = 0;
function fly(id) {
  const d = DESTS.find(q => q.id === id); if (!d) return; closeBoard();
  if (d.id === 'mars') { hud('Flying to Mars...'); if (W3D.warmMars) try { W3D.warmMars(); } catch (e) {} if (W3D.goMars) W3D.goMars(); marsReturnButton(); return; }
  const RE = W3D.realEarth; if (!RE || !RE.goLatLon) { hud('Real Earth is not available right now'); return; }
  if (W3D.cities && W3D.cities.current && W3D.cities.current() && W3D.cities.leave) W3D.cities.leave();
  clearSite();
  const my = ++trip;
  hud('Flying to ' + d.name + '...');
  const nac = d.kind === 'nac';
  let placed = false;
  const place = (r) => { if (placed || my !== trip) return; placed = true;
    // back: 0 is treated as 900 m by the globe, so the real lat/lon is the returned target, not z = -200000.
    let tx = 200000, tz = -200900;
    if (r && isFinite(r.tx) && isFinite(r.tz)) { tx = r.tx; tz = r.tz; }
    else { const F = W3D.globe && W3D.globe.frame; if (F && isFinite(F.x) && isFinite(F.z) && Math.hypot(F.x - 200000, F.z + 200000) < 5000) { tx = F.x; tz = F.z; } }
    let tries = 0;
    const attempt = () => { if (my !== trip) return; const gy = groundUnder(tx, tz);
      const pinned = !!(W3D.realEarth && W3D.realEarth.pin);
      if ((!pinned || gy === null) && tries++ < 12) return void setTimeout(attempt, 250);
      let y = gy;
      if (y === null && W3D.realEarth && W3D.realEarth.pin) { try { const g = W3D.groundAt(tx, tz, 5000); if (isFinite(g) && g > -1500) y = g; } catch (e) {} }
      if (y === null || y < -1500) y = 0;
      buildSite(d, tx, y, tz);
      // stand back so the whole monument, including its base, is in frame; the capital is viewed from farther back and a little above
      const back = nac ? 860 : standOff(d);
      const lift = nac ? 120 : 1.7;
      let landed = null;
      const visitorMoved = () => {
        if (!landed) return false;
        const p = document.querySelector('#rig').object3D.position;
        return Math.hypot(p.x - landed.x, p.z - landed.z) > 3;
      };
      const arrive = () => {
        if (my !== trip || !site) return;
        if (visitorMoved()) return;
        if (window.JFVR) JFVR.fly = !!nac;
        W3D.teleportTo(tx, site.position.y + lift, tz + back, nac ? 0 : faceYaw(d));
        const p = document.querySelector('#rig').object3D.position; landed = {x: p.x, z: p.z};
        const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'];
        if (lc) lc.pitchObject.rotation.x = nac ? -0.10 : -0.02;
      };
      arrive(); setTimeout(arrive, 900); setTimeout(arrive, 2600);
      followGround(my, d, arrive, visitorMoved);
      hud(d.name + ' - tap "Return to Raynham" to fly back'); };
    attempt(); };
  RE.goLatLon(d.name, d.lat, d.lon, {pin: {yOff: 0}, back: 0, up: nac ? 420 : 60, done: place});
  const fallback = () => { if (placed || my !== trip) return;
    const F = W3D.globe && W3D.globe.frame;
    if (!(W3D.realEarth && W3D.realEarth.pin && F && isFinite(F.z))) return void setTimeout(fallback, 300);
    place(null); };
  setTimeout(fallback, 1500);
}
let marsBtn = null;
function marsReturnButton() {
  if (!marsBtn) {
    const b = document.createElement('button'); b.id = 'bank-saucer-mars-return'; b.textContent = 'Return to Raynham';
    b.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:40;padding:10px 16px;border-radius:10px;border:2px solid #d4af37;background:#5a1f28;color:#fff;font:600 15px Georgia,serif;display:none';
    b.onclick = () => { b.style.display = 'none'; goHome(); };
    document.body.appendChild(b); marsBtn = b;
  }
  let seen = false, n = 0;
  const watch = () => { const onMars = !!(window.FP_ROOMS && FP_ROOMS.current === 'mars'); marsBtn.style.display = onMars ? 'block' : 'none'; if (onMars) seen = true; n++;
    if ((!seen || onMars) && n < 600) setTimeout(watch, 700); else marsBtn.style.display = 'none'; };
  setTimeout(watch, 1500);
}
function goHome() {
  trip++; clearSite();
  if (marsBtn) marsBtn.style.display = 'none';
  if (window.FP_ROOMS && FP_ROOMS.current === 'mars' && FP_ROOMS.leave) { Promise.resolve(FP_ROOMS.leave({})).then(() => setTimeout(goHomeNow, 800), () => goHomeNow()); return; }
  goHomeNow();
}
function goHomeNow() {
  try { if (W3D.root && !W3D.inRoom) W3D.root.visible = true; } catch (e) {}
  const RE = W3D.realEarth; if (RE && RE.pin) { try { RE.goLatLon('Raynham', 41.928658149882345, -71.06797286566898, {}); } catch (e) {} RE.pin = false; }
  if (W3D.cities && W3D.cities.current && W3D.cities.current() && W3D.cities.leave) W3D.cities.leave();
  if (window.JFVR) JFVR.fly = false;
  const y = gh(SX, SZ + 16);
  W3D.teleportTo(SX, y + 0.05, SZ + 34, 0);
  hud('Back at the Flying Saucer Behind the Bank');
}

/* ---------- spots ---------- */
function goSaucer() { if (W3D.cities && W3D.cities.current && W3D.cities.current() && W3D.cities.leave) W3D.cities.leave(); if (site) goHome(); if (window.JFVR) JFVR.fly = false; const y = gh(SX, SZ + 16); W3D.teleportTo(SX, y + 0.05, SZ + 34, 0); hud('Flying Saucer Behind the Bank'); }
function reg() { if (!W3D.spots) return setTimeout(reg, 100);
  W3D.spots['bank-saucer'] = goSaucer; W3D.spots['saucer-behind-bank'] = goSaucer; W3D.spots['flying-saucer-behind-bank'] = goSaucer;
  for (const d of DESTS) if (d.id !== 'mars') W3D.spots[d.id] = () => fly(d.id);
  W3D.spots['new-administrative-capital'] = () => fly('egypt-new-capital'); W3D.spots['egypt-new-administrative-capital'] = () => fly('egypt-new-capital');
  W3D.spots['cleopatras-needle'] = () => fly('london-obelisk'); W3D.spots['luxor-obelisk'] = () => fly('paris-obelisk'); W3D.spots['pantheon-obelisk'] = () => fly('rome-obelisk');
}
reg();
W3D.bankSaucer = {fly, goHome, openBoard, closeBoard, DESTS, pos: () => [SX, SZ], site: () => site};

/* ---------- boot + proximity ---------- */
let near = false, last = 0;
function boot() {
  if (!window.W3D_READY || !window.THREE || !document.querySelector('a-scene')) return setTimeout(boot, 300);
  try { buildSaucer(); } catch (e) { console.warn('bank-saucer', e); }
  const tick = () => { requestAnimationFrame(tick); if (!root) return; const t = performance.now();
    root.userData.spin.rotation.y += 0.002;
    const rig = document.querySelector('#rig'); if (!rig) return; const p = rig.object3D.position;
    const home = W3D.root ? W3D.root.visible : true; if (root.visible !== home) root.visible = home;
    const dd = Math.hypot(p.x - SX, p.z - SZ);
    if (home && dd < 15 && !near) { near = true; if (!boardOpen) openBoard(); }
    if (dd > 19 && near) { near = false; closeBoard(); }
    if (boardOpen && t - last > 200) { last = t; }
  };
  tick();
}
boot();
// Direct ?spot= links: do not rely on the shared arrival dispatcher, which can leave the visitor at home.
(function urlSpot() {
  let sp = '';
  try { sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); } catch (e) { return; }
  const alias = {'new-administrative-capital': 'egypt-new-capital', 'egypt-new-administrative-capital': 'egypt-new-capital', 'cleopatras-needle': 'london-obelisk', 'luxor-obelisk': 'paris-obelisk', 'pantheon-obelisk': 'rome-obelisk'};
  const id = alias[sp] || sp;
  const dest = DESTS.find(d => d.id === id && d.id !== 'mars');
  const saucer = sp === 'bank-saucer' || sp === 'saucer-behind-bank' || sp === 'flying-saucer-behind-bank';
  if (!dest && !saucer) return;
  const go = () => {
    if (!window.W3D_READY || !W3D.bankSaucer) return setTimeout(go, 200);
    setTimeout(() => { try { if (dest) fly(dest.id); else goSaucer(); } catch (e) { console.warn('bank-saucer spot', e); } }, 1200);
  };
  go();
})();
})();
