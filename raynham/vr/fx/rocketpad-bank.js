/* Rocket Pad by the Bank (Dec 5 2026: "I don't like hanging out down by the rocket pad. I'm always up by the bank, so put the rocket pad
   between the bank and the Atrium house ... and of course you have to adjust everything").
   The Mars rocket, its launch deck, service tower and click-to-launch moved here from the field by the Palace (old site x 538 z 908 is left
   clear and flat for the Dinosaur Park). New district on Bank Hill, north of the bank, level with the bank lawn (y 34):
     - Rocket Pad terrace: paved stone terrace x 872..984, z -522..-455 (classical limestone retaining wall + parapet facing the road / atrium)
     - Rocket Pad: launch deck (drum) centre x 952 z -490, stair up from the bank lawn on the south, tower on the north side
     - Tesseract SI Crew Training centre site: west half of the terrace, centre x 902 z -490 (tsi-center.js LAYOUT; built by that module)
     - Real Saucers You Can Build display: east lawn x 1025 z -450 (real-saucers.js CX/CZ)
     - The Bank's back (east) door on the tower's east face (x 985, z -380): the Vestal footpath now starts there (vestahouse.js)
   Layout is window.FP_ROCKETPAD (also /workspace/fp-rocketpad-move/LAYOUT.json). Family-friendly; no people named on signs.
   Collision: W3D.floors / W3D.walls + one ground hook (stairs, lawn edge). Merged geometry (FP_PALAIS.Kit) per material. */
(function () {
  'use strict';
  if (window.__fpRocketPadBank) return; window.__fpRocketPadBank = 1;
  const W3D = window.W3D = window.W3D || {};
  const L = window.FP_ROCKETPAD = Object.assign({
    v: 1,
    pad: {x: 952, z: -490},
    terrace: {x0: 872, x1: 984, z0: -522, z1: -455, y: 34.12},
    tsi: {x: 902, z: -490, rot: 0},
    saucers: {x: 1025, z: -450},
    door: {x: 985, z: -380},
    crossing: {x: 984, z: -539},
    oldPad: {x: 538, z: 908}
  }, window.FP_ROCKETPAD || {});
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent);
  const T = L.terrace, TY = T.y, PX = L.pad.x, PZ = L.pad.z;
  const ST = 0xefe8d8, LIME = 0xe6dcc6, TRIM = 0xe0d6bc, GO = 0xd9b24c, STEEL = 0xcfd3d6;
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const gh = (x, z) => { try { const g = W3D.groundAt(x, z, -1e4); if (isFinite(g)) return g; } catch (e) {} return W3D.terrainH ? W3D.terrainH(x, z) : TY; };
  const th = (x, z) => W3D.terrainH ? W3D.terrainH(x, z) : TY;
  const ST8 = {built: false};
  W3D.rocketPadBank = ST8;

  /* ---------- spots + menus (registered at once so ?spot= and the wrist menu work while the world builds) ---------- */
  function goPad() { W3D.teleportTo(PX, TY + 0.05, T.z1 - 2, 0); hud('Rocket Pad (by the Bank): climb the stairs and click the rocket to launch to Mars'); }
  function goDeck() { W3D.teleportTo(PX, TY + 5.3, PZ + 11, 0); hud('Rocket Pad launch deck: click the rocket to launch'); }
  function goDoor() { W3D.teleportTo(L.door.x + 10, TY, L.door.z, 90); hud('The Bank\u2019s back (east) door'); }
  const SPOTS = {'rocket-pad': goPad, rocketpad: goPad, rocket: goPad, 'bank-rocket-pad': goPad, 'rocket-pad-deck': goDeck, 'bank-east-door': goDoor, 'bank-back-door': goDoor};
  (function reg(n) { if (!W3D.spots) { if (n < 600) setTimeout(() => reg(n + 1), 100); return; } for (const k in SPOTS) if (!W3D.spots[k]) W3D.spots[k] = SPOTS[k]; })(0);
  const go = ev => { if (ev && ev.preventDefault) ev.preventDefault(); if (typeof window.goWorld === 'function') window.goWorld('rocket-pad'); else goPad(); };
  function menus() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools') || document.getElementById('ui');
    if (inbox && !document.getElementById('rocketpad-go')) { const b = document.createElement('button'); b.id = 'rocketpad-go'; b.type = 'button'; b.dataset.w = 'rocket-pad'; b.textContent = 'Rocket Pad (by the Bank)'; b.addEventListener('click', go); inbox.appendChild(b); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-rocketpad')) { const p = document.createElement('a-plane'); p.id = 'jfv-rocketpad'; p.className = 'btn clickable'; p.setAttribute('position', '0 -4.3 0'); p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Rocket Pad (by the Bank)'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', () => go()); bar.appendChild(p); }
    return !!document.getElementById('rocketpad-go') && !!document.getElementById('jfv-rocketpad');
  }
  { let n = 0; const iv = setInterval(() => { n++; let ok = false; try { ok = menus(); } catch (e) {} if (ok || n > 240) clearInterval(iv); }, 500); }

  /* ---------- labels ---------- */
  function label(lines, w, h, o) { o = o || {}; const c = document.createElement('canvas'); c.width = o.px || 1024; c.height = Math.round(c.width * h / w); const g = c.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); } if (o.border) { g.strokeStyle = o.border; g.lineWidth = c.height * 0.035; g.strokeRect(g.lineWidth, g.lineWidth, c.width - 2 * g.lineWidth, c.height - 2 * g.lineWidth); }
    const fs = o.fs || c.height / (lines.length + 0.9); lines.forEach((l, i) => { const big = i === 0 && !o.flat; g.font = (big ? 'bold ' : '') + Math.round(big ? fs : fs * 0.78) + 'px ' + (o.font || "Cinzel,'Trajan Pro',Georgia,serif"); g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = Math.round(big ? fs : fs * 0.78); while (g.measureText(l).width > c.width * 0.92 && s > 10) { s -= 2; g.font = (big ? 'bold ' : '') + s + 'px ' + (o.font || "Cinzel,'Trajan Pro',Georgia,serif"); }
      g.fillStyle = i === 0 ? (o.color || '#e6c25c') : (o.color2 || o.color || '#f1e6d0'); g.fillText(l, c.width / 2, c.height * (i + 0.7) / (lines.length + 0.4)); });
    const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lambert ? new THREE.MeshLambertMaterial({map: t, transparent: !o.bg}) : new THREE.MeshBasicMaterial({map: t, transparent: !o.bg, toneMapped: false})); m.name = 'rocketpad-label'; return m; }

  /* ---------- build ---------- */
  function build() {
    if (ST8.built) return; const P = window.FP_PALAIS; if (!P || !P.Kit || !W3D.root || !W3D.groundAt) return false; ST8.built = true; const t0 = performance.now();
    const K = P.Kit(), g = new THREE.Group(); g.name = 'rocketpad-bank'; g.userData.noFar = true;
    const walls = W3D.walls || (W3D.lib && W3D.lib.walls) || [], floors = W3D.floors || (W3D.lib && W3D.lib.floors) || [];
    const wall = (x0, x1, z0, z1, y0, y1) => walls.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, rocketpad: 1});
    const floor = (x0, x1, z0, z1, y) => floors.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y, rocketpad: 1});
    // lowest ground under the terrace (the wall foot goes 1 m below it)
    let lo = 1e9; for (let x = T.x0; x <= T.x1; x += 4) for (let z = T.z0; z <= T.z1; z += 4) lo = Math.min(lo, th(x, z)); lo = Math.min(lo, th(T.x0, T.z0), th(T.x1, T.z0)) - 1.2;
    ST8.lo = +lo.toFixed(2);
    /* --- terrace body: ashlar limestone, plinth course, cornice band, paving --- */
    K.wbox('stone', LIME, T.x0, T.x1, lo, TY - 0.3, T.z0, T.z1);
    K.wbox('rust', TRIM, T.x0 - 0.35, T.x1 + 0.35, TY - 0.75, TY - 0.15, T.z0 - 0.35, T.z1);           // cornice band (N, W, E faces)
    K.wbox('rust', TRIM, T.x0 - 0.5, T.x1 + 0.5, lo, lo + 1.6, T.z0 - 0.5, T.z1 - 0.01);               // plinth course
    // pilasters every ~8 m on the north face (seen from the road and the atrium)
    for (let x = T.x0 + 4; x <= T.x1 - 3; x += 8) { const zb = T.z0 - 0.45; K.wbox('stone', ST, x - 0.7, x + 0.7, lo, TY - 0.75, zb, T.z0); }
    for (const xe of [T.x0, T.x1]) for (let z = T.z0 + 6; z < T.z1 - 2; z += 8) { const s = xe === T.x0 ? -1 : 1; K.wbox('stone', ST, xe, xe + s * 0.45, lo, TY - 0.75, z - 0.7, z + 0.7); }
    // paving: big pale slabs (stone texture) with a darker border band
    K.wbox('stone', 0xf4efe3, T.x0, T.x1, TY - 0.3, TY, T.z0, T.z1);
    K.wbox('stone', 0xd9cfb9, T.x0, T.x1, TY, TY + 0.02, T.z1 - 1.2, T.z1);
    // parapet with coping on the north, west and east edges; piers with gilded finials
    const PH = 1.05;
    const parapet = (x0, x1, z0, z1) => { K.wbox('rust', TRIM, x0, x1, TY, TY + PH, z0, z1); K.wbox('stone', ST, Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, TY + PH, TY + PH + 0.14, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08); wall(x0, x1, z0, z1, TY - 0.2, TY + PH + 0.2); };
    parapet(T.x0, T.x1, T.z0, T.z0 + 0.45); parapet(T.x0, T.x0 + 0.45, T.z0, T.z1 - 2); parapet(T.x1 - 0.45, T.x1, T.z0, T.z1 - 2);
    const piers = []; for (let x = T.x0; x <= T.x1 + 0.1; x += 8) piers.push([x, T.z0 + 0.22]); for (let z = T.z0 + 8; z < T.z1 - 2; z += 8) { piers.push([T.x0 + 0.22, z]); piers.push([T.x1 - 0.22, z]); }
    for (const [x, z] of piers) { K.box('stone', ST, x, TY + 0.75, z, 0.9, 1.5, 0.9); K.add('gold', new THREE.SphereGeometry(0.28, 10, 8), GO, x, TY + 1.75, z); }
    // retaining wall collision (only around the edge, so the lawn side to the south stays open) + the terrace floor
    wall(T.x0 - 0.5, T.x1 + 0.5, T.z0 - 0.5, T.z0 + 0.6, lo, TY - 0.45); wall(T.x0 - 0.5, T.x0 + 0.6, T.z0, T.z1 - 2, lo, TY - 0.45); wall(T.x1 - 0.6, T.x1 + 0.5, T.z0, T.z1 - 2, lo, TY - 0.45);
    floor(T.x0, T.x1, T.z0, T.z1, TY);
    // lawn edge (south): a gentle paved apron from the terrace down to the lawn wherever the lawn sits lower
    const AP = 7; { const pos = [], idx = []; let n = 0; for (let x = T.x0; x <= T.x1 + 0.01; x += 4) { const yA = TY, yB = Math.min(TY, gh(x, T.z1 + AP) + 0.05); pos.push(x, yA - 0.01, T.z1, x, yB, T.z1 + AP); if (n) idx.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); n++; }
      const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ag.setIndex(idx); ag.computeVertexNormals(); const nr = ag.attributes.normal; for (let i = 0; i < nr.count; i++) if (nr.getY(i) < 0) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i));
      const am = new THREE.Mesh(ag, new THREE.MeshLambertMaterial({color: 0xe7dfcc, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4})); am.name = 'rocketpad-apron'; am.receiveShadow = true; am.userData.jfSolid = true; g.add(am); }
    /* --- the launch deck: stone drum, concrete deck, gilded rim --- */
    const y = TY;
    K.cyl('stone', 0xd8cfb8, PX, y + 2.2, PZ, 15, 16.5, 4.4, 32); K.cyl('concrete', 0xbdbab2, PX, y + 4.7, PZ, 14, 14, 0.4, 32); K.cyl('rust', 0xd8cfb8, PX, y + 5.0, PZ, 15.4, 15.4, 0.5, 32);
    K.cyl('gold', GO, PX, y + 5.27, PZ, 15.45, 15.45, 0.06, 32);
    wall(PX - 15, PX + 15, PZ - 15, PZ + 15, y, y + 5); floor(PX - 14.6, PX + 14.6, PZ - 14.6, PZ + 14.6, y + 5.25);
    // painted landing circle on the deck
    K.cyl('v', 0xf2f2ee, PX, y + 4.93, PZ, 10.4, 10.4, 0.06, 40); K.cyl('concrete', 0xbdbab2, PX, y + 4.94, PZ, 9.6, 9.6, 0.07, 40);
    // stairs from the bank lawn side (south): 10 steps, 0.52 m each, with stone cheeks
    const S0 = PZ + 15.0, SW = 8, NS = 10, SR = 5.2 / NS, SD = 1.0;
    for (let i = 0; i < NS; i++) { const zf = S0 + (NS - i) * SD; K.wbox('stone', ST, PX - SW / 2, PX + SW / 2, y, y + (i + 1) * SR, zf - SD, zf); }
    for (const s of [-1, 1]) { K.wbox('rust', TRIM, PX + s * (SW / 2) - (s < 0 ? 0.5 : 0), PX + s * (SW / 2) + (s > 0 ? 0.5 : 0), y, y + 5.2 + 0.9, S0, S0 + NS * SD); wall(PX + s * SW / 2 - 0.5 * (s < 0), PX + s * SW / 2 + 0.5 * (s > 0), S0, S0 + NS * SD, y, y + 6.1); }
    ST8.stairs = {x0: PX - SW / 2, x1: PX + SW / 2, z0: S0, z1: S0 + NS * SD};
    // launch mount, flame trench on the deck, blast apron on the terrace (east)
    K.cyl('v', 0x3a3d40, PX, y + 6.95, PZ, 4.4, 5.2, 3.5, 16); K.box('v', 0x14151a, PX + 8.5, y + 5.0, PZ, 12, 0.08, 5.2); K.box('concrete', 0x8e8c86, PX + 21.5, y + 0.04, PZ, 10, 0.08, 7.5);
    // the Mars rocket (same stainless Starship-style rocket that stood by the Palace)
    const rh = 52, ry = y + 8.7; K.cyl('v', STEEL, PX, ry + rh / 2, PZ, 4.5, 4.5, rh, 24); K.add('v', new THREE.CylinderGeometry(0.4, 4.5, 14, 24), 0xe2e5e7, PX, ry + rh + 7, PZ); K.cyl('v', 0x2a2a2e, PX, ry + rh * 0.55, PZ, 4.52, 4.52, 3.4, 24);
    for (let k = 0; k < 3; k++) { const an = k * 2.094 + 0.52; K.box('v', 0x9a9ea2, PX + Math.cos(an) * 5.6, ry + 1.8, PZ + Math.sin(an) * 5.6, 3.2, 6, 0.4, -an); K.box('v', 0x9a9ea2, PX + Math.cos(an + 1.05) * 4.9, ry + rh - 4, PZ + Math.sin(an + 1.05) * 4.9, 2.6, 5, 0.3, -an - 1.05); }
    wall(PX - 5, PX + 5, PZ - 5, PZ + 5, y + 5, y + 12);
    for (const s of [-1, 1]) { const mk = label(['MARS', 'Raynham'], 7, 3, {color: '#c8362a', color2: '#c8362a'}); mk.position.set(PX + s * 4.7, ry + rh * 0.35, PZ); mk.rotation.y = s * Math.PI / 2; g.add(mk); }
    // service tower on the north side (between the rocket and the atrium), crew arms reaching the rocket
    const tx = PX, tz = PZ - 13.5, TH = 82, S = 3.4;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box('v', 0xc0392b, tx + sx * S, y + 5 + TH / 2, tz + sz * S, 0.9, TH, 0.9);
    for (let h = 0; h < TH; h += 6) { for (const sz of [-S, S]) { K.box('v', 0xc0392b, tx, y + 5 + h, tz + sz, 2 * S, 0.35, 0.35); K.box('v', 0xc0392b, tx, y + 5 + h + 3, tz + sz, 2 * S * 1.15, 0.25, 0.25); } for (const sx of [-S, S]) { K.box('v', 0xc0392b, tx + sx, y + 5 + h, tz, 0.35, 0.35, 2 * S); K.box('v', 0xc0392b, tx + sx, y + 5 + h + 3, tz, 0.25, 0.25, 2 * S * 1.15); } }
    for (const hy of [56, 70]) K.box('v', 0xa83226, PX, y + hy + 1, (PZ + tz) / 2, 3, 2.4, Math.abs(tz - PZ) - 4.6);
    K.box('v', 0xa83226, tx, y + 5 + TH + 1.2, tz, 9, 2.4, 9); K.cyl('v', 0xa83226, tx, y + 5 + TH + 5, tz, 0.15, 0.15, 6, 5); K.add('light', new THREE.SphereGeometry(0.5, 8, 6), 0xffffff, tx, y + 5 + TH + 8.2, tz);
    wall(tx - S - 0.5, tx + S + 0.5, tz - S - 0.5, tz + S + 0.5, y + 5, y + 5 + TH);
    // two small propellant tanks on stone bases (north-east corner of the terrace, clear of the stairs and paths)
    for (let i = 0; i < 2; i++) { const bx = PX + 24, bz = PZ - 22 + i * 10; K.cyl('stone', ST, bx, y + 1.0, bz, 3.4, 3.6, 2.0, 20); K.cyl('v', 0xeeeeee, bx, y + 6.5, bz, 3.0, 3.0, 9, 20); K.add('v', new THREE.SphereGeometry(3.0, 16, 8, 0, 6.283, 0, 1.57), 0xeeeeee, bx, y + 11, bz); wall(bx - 3.6, bx + 3.6, bz - 3.6, bz + 3.6, y, y + 14); }
    // terrace lamps (bronze posts, warm lanterns; no light sources)
    const lamp = (x, z) => { K.cyl('v', 0x3a3226, x, y + 0.2, z, 0.22, 0.26, 0.4, 8); K.cyl('v', 0x3a3226, x, y + 2.1, z, 0.08, 0.12, 3.6, 8); K.box('light', 0xfff1c8, x, y + 4.1, z, 0.36, 0.5, 0.36); K.add('v', new THREE.ConeGeometry(0.32, 0.3, 8), 0x3a3226, x, y + 4.5, z); wall(x - 0.25, x + 0.25, z - 0.25, z + 0.25, y, y + 4.5); };
    for (const [x, z] of [[T.x0 + 3, T.z1 - 3], [PX - 9, T.z1 - 3], [PX + 9, T.z1 - 3], [T.x1 - 3, T.z1 - 3], [T.x1 - 3, T.z0 + 3], [T.x0 + 3, T.z0 + 3], [PX - 22, T.z0 + 3]]) lamp(x, z);
    g.add(K.build('rocketpad-bank-mass'));
    /* --- signs --- */
    { // pad board at the foot of the stairs, facing the bank lawn
      const bx = PX - 9.5, bz = S0 + NS * SD + 1.5; const b = new THREE.Group(); b.position.set(bx, y, bz); g.add(b);
      const face = label(['ROCKET PAD \u00B7 MARS', 'Climb the stairs to the launch deck', 'Click the rocket to launch to Mars Colony'], 5.2, 2.2, {bg: 'rgba(28,28,34,0.96)', border: '#d9b77e', color: '#e6c25c', fs: 64}); face.position.set(0, 2.6, 0.04); b.add(face);
      const back = new THREE.Mesh(new THREE.BoxGeometry(5.35, 2.35, 0.06), new THREE.MeshLambertMaterial({color: 0x2a241a})); back.position.set(0, 2.6, 0); b.add(back);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.8, 0.16), new THREE.MeshLambertMaterial({color: 0x3a3226})); p.position.set(s * 2.5, 1.9, -0.05); b.add(p); }
      wall(bx - 2.7, bx + 2.7, bz - 0.2, bz + 0.2, y, y + 3.8); }
    { // district plaque by the path at the terrace's south-east corner
      const bx = T.x1 + 3.2, bz = T.z1 + 1.5; const b = new THREE.Group(); b.position.set(bx, gh(bx, bz), bz); b.rotation.y = 0; g.add(b);
      const face = label(['BANK HILL \u00B7 ROCKET PAD', 'Rocket Pad and launch deck  \u2190', 'Tesseract SI Crew Training (west end of the terrace)', 'Real Saucers You Can Build  \u2192', 'Bank: back (east) door  \u2193', 'Atrium house: path north, across the road  \u2191'], 4.2, 2.6, {bg: 'rgba(28,28,34,0.96)', border: '#d9b77e', color: '#e6c25c', fs: 56});
      face.position.set(0, 1.9, 0.04); b.add(face); const back = new THREE.Mesh(new THREE.BoxGeometry(4.35, 2.75, 0.06), new THREE.MeshLambertMaterial({color: 0x2a241a})); back.position.set(0, 1.9, 0); b.add(back);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.3, 0.14), new THREE.MeshLambertMaterial({color: 0x3a3226})); p.position.set(s * 2.05, 1.6, -0.05); b.add(p); }
      wall(bx - 2.2, bx + 2.2, bz - 0.2, bz + 0.2, b.position.y, b.position.y + 3.3); }
    { // carved name on the north retaining wall, readable from the road and the atrium
      const n = label(['ROCKET PAD'], 18, 2.2, {color: '#6e5a36', lambert: true, font: "Cinzel,'Trajan Pro',Georgia,serif"}); n.position.set(PX - 10, TY - 2.4, T.z0 - 0.47); n.rotation.y = Math.PI; g.add(n); }
    /* --- the Bank's back (east) door, on the tower's east face --- */
    { const D = L.door, fx = D.x + 0.02, gy = Math.max(TY - 0.12, gh(D.x + 3, D.z)), dg = new THREE.Group(); dg.name = 'bank-east-door'; g.add(dg);
      const KD = P.Kit();
      KD.wbox('stone', ST, D.x, D.x + 3.2, gy - 0.6, gy + 0.18, D.z - 3.6, D.z + 3.6);                         // landing
      KD.wbox('stone', ST, D.x + 3.2, D.x + 3.8, gy - 0.6, gy + 0.09, D.z - 3.0, D.z + 3.0);                    // step
      KD.wbox('rust', 0xd8c49a, D.x, D.x + 0.5, gy + 0.18, gy + 6.4, D.z - 2.6, D.z - 1.9); KD.wbox('rust', 0xd8c49a, D.x, D.x + 0.5, gy + 0.18, gy + 6.4, D.z + 1.9, D.z + 2.6);   // jambs
      KD.wbox('rust', 0xd8c49a, D.x, D.x + 0.6, gy + 6.4, gy + 7.2, D.z - 2.9, D.z + 2.9); KD.wbox('stone', ST, D.x, D.x + 0.95, gy + 7.2, gy + 7.6, D.z - 3.2, D.z + 3.2);           // lintel + cavetto cornice
      KD.wbox('v', 0x2a2116, fx, fx + 0.05, gy + 0.18, gy + 6.4, D.z - 1.9, D.z + 1.9);                          // dark reveal
      KD.wbox('gold', GO, fx + 0.06, fx + 0.12, gy + 0.3, gy + 6.0, D.z - 1.75, D.z - 0.04); KD.wbox('gold', GO, fx + 0.06, fx + 0.12, gy + 0.3, gy + 6.0, D.z + 0.04, D.z + 1.75);   // bronze-gilt door leaves
      for (const s of [-1, 1]) KD.add('gold', new THREE.SphereGeometry(0.09, 8, 6), GO, fx + 0.16, gy + 3.0, D.z + s * 0.28);
      KD.add('gold', new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), GO, D.x + 0.66, gy + 6.8, D.z, 0, 0, Math.PI / 2);   // sun disc on the lintel
      dg.add(KD.build('bank-east-door'));
      const pl = label(['THE BANK', 'Back (east) door \u00B7 click to go in'], 2.6, 0.8, {bg: 'rgba(28,28,34,0.95)', border: '#d9b77e', fs: 60}); pl.position.set(D.x + 0.14, gy + 7.95, D.z); pl.rotation.y = Math.PI / 2; dg.add(pl);
      floor(D.x, D.x + 3.2, D.z - 3.6, D.z + 3.6, gy + 0.18); floor(D.x + 3.2, D.x + 3.8, D.z - 3.0, D.z + 3.0, gy + 0.09);
      ST8.door = {x: D.x, z: D.z, y: +(gy + 0.18).toFixed(2), pathX: D.x + 3.8};
      const sc = document.querySelector('a-scene');
      if (sc && !document.getElementById('bank-east-door-btn')) { const e = document.createElement('a-entity'); e.id = 'bank-east-door-btn'; e.setAttribute('class', 'btn clickable');
        e.setAttribute('position', (D.x + 0.25) + ' ' + (gy + 3.2) + ' ' + D.z); e.setAttribute('geometry', 'primitive: box; width: 0.3; height: 6; depth: 3.8'); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
        e.addEventListener('click', ev => { const ce = ev.detail && ev.detail.cursorEl, lc = ce && ce.getAttribute && ce.getAttribute('laser-controls'); if (lc && /left/.test(typeof lc === 'string' ? lc : lc.hand)) return;
          if (typeof window.goWorld === 'function' && W3D.spots && W3D.spots.hall) window.goWorld('hall'); else W3D.teleportTo(955, 34.3, -380, 90); hud('Into the bank by the back door'); });
        sc.appendChild(e); } }
    W3D.root.add(g); ST8.group = g;
    /* --- rocket: click to launch (same Mars trip as before: W3D.goMars) --- */
    const sc = document.querySelector('a-scene'); let busy = false; const rocketPos = {x: PX, y: ry, z: PZ};
    const launch = () => { if (busy) return; busy = true; const TT = [5, 4, 3, 2, 1]; let i = 0;
      const tick = () => { if (i < TT.length) { hud('T-' + TT[i++] + '\u2026'); setTimeout(tick, 900); return; } hud('Liftoff - Mars');
        const t1 = performance.now(), flame = new THREE.Mesh(new THREE.ConeGeometry(3.4, 14, 10), new THREE.MeshBasicMaterial({color: 0xffa040, transparent: true, opacity: 0.85})); flame.rotation.x = Math.PI; flame.position.set(PX, ry - 6, PZ); W3D.root.add(flame);
        const anim = () => { const t = (performance.now() - t1) / 1000; flame.scale.set(1 + 0.15 * Math.sin(t * 30), 1 + 0.4 * Math.random(), 1); flame.position.y = ry - 6 + Math.pow(t, 2) * 4; if (t < 4) setTimeout(anim, 16); else { W3D.root.remove(flame); flame.geometry.dispose(); const gm = W3D.goMars; if (typeof gm === 'function') gm(); else hud('Mars Colony is not available right now - you are still in Raynham'); busy = false; } }; anim(); };
      tick(); };
    ST8.launch = launch; if (P) { P.rocketPos = rocketPos; P.launchToMars = launch; }
    if (sc && !document.getElementById('bankpad-rocket')) { const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'bankpad-rocket'); e.setAttribute('position', PX + ' ' + (ry + rh / 2) + ' ' + PZ); e.setAttribute('geometry', 'primitive: cylinder; radius: 5; height: ' + rh); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
      e.addEventListener('click', ev => { const ce = ev.detail && ev.detail.cursorEl, lc = ce && ce.getAttribute && ce.getAttribute('laser-controls'); if (lc && /left/.test(typeof lc === 'string' ? lc : lc.hand)) return; launch(); }); sc.appendChild(e); }
    /* --- ground hook: stairs up to the deck, apron down to the lawn --- */
    const SS = ST8.stairs;
    const hook = (x, z, yq, gq) => {
      if (x > SS.x0 && x < SS.x1 && z > SS.z0 - 0.05 && z < SS.z1) { const yy = TY + 5.2 * Math.min(1, Math.max(0, (SS.z1 - z) / (SS.z1 - SS.z0))); if (yy <= yq + 0.75 && yy > gq) return yy; return null; }
      // terrace paving: other ground hooks (bank lawn / roads) run before ours and can pull the ground back down to the old terrain
      if (x >= T.x0 && x <= T.x1 && z >= T.z0 && z < T.z1) { if (TY <= yq + 0.65 && TY > gq) return TY; return null; }
      if (x > T.x0 && x < T.x1 && z >= T.z1 && z < T.z1 + AP) { const k = (z - T.z1) / AP, yb = Math.min(TY, gh(x, T.z1 + AP) + 0.05), yy = TY + (yb - TY) * k; if (yy > gq && yy <= yq + 0.75) return yy; }
      return null; };
    W3D.gHooks = W3D.gHooks || []; W3D.gHooks.push(hook); ST8.hook = hook;
    /* --- keep trees, shrubs and photo tiles off the district --- */
    const rects = [[T.x0 - 2, T.x1 + 2, T.z0 - 4, T.z1 + AP], [L.door.x, L.door.x + 5, L.door.z - 5, L.door.z + 5], [L.saucers.x - 23, L.saucers.x + 24, L.saucers.z - 18, L.saucers.z + 11]];
    const inR = (x, z) => rects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
    const cull = () => { const zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3(); let n = 0;
      W3D.root.traverse(o => { if (!o.isInstancedMesh || (o.userData && o.userData.palais) || !/tree|pine|oak|shrub|bush|bluestem|maple|cherry|hemlock|dogwood|grass|tuft|litter|acorn/i.test(o.name || '')) return; o.updateMatrixWorld(); let ch = 0;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (inR(p.x, p.z)) { o.setMatrixAt(i, zero); ch++; } }
        if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } }); ST8.culled = (ST8.culled || 0) + n; };
    cull(); setTimeout(cull, 9000); setTimeout(cull, 25000);
    W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: (T.x0 + T.x1) / 2, z: (T.z0 + T.z1) / 2, r: 60, name: 'the Rocket Pad terrace'});
    W3D.maskHooks = W3D.maskHooks || []; W3D.maskHooks.push(({rect}) => { rect(T.x0 - 2, T.z0 - 3, T.x1 + 2, T.z1 + AP); rect(L.door.x, L.door.z - 5, L.door.x + 5, L.door.z + 5); });
    try { if (W3D.realEarth && W3D.realEarth.rebuildMask) W3D.realEarth.rebuildMask(); } catch (e) {}
    if (W3D.lite && W3D.liteTextures) W3D.liteTextures(g);
    let tris = 0; g.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    ST8.tris = Math.round(tris); ST8.ms = Math.round(performance.now() - t0); ST8.v = L.v;
    try { console.log('rocketpad-bank: built', ST8.tris, 'tris in', ST8.ms, 'ms'); } catch (e) {}
    return true;
  }
  (function wait(n) { if (window.W3D_READY && W3D.root && W3D.groundAt && window.THREE && window.FP_PALAIS && FP_PALAIS.Kit) { try { build(); } catch (e) { ST8.err = String(e && e.stack || e); console.warn('rocketpad-bank', e); } return; } if (n < 3000) setTimeout(() => wait(n + 1), 200); })(0);
})();
