/* Tesseract SI Crew Training center (Dec 5 2026, the owner: "start building all of VR programs and models in Tesseract SI" + "make this align with NASA SBIR").
   Public, all-ages building in classical limestone beside the launch field. ?spot=tesseract-si (entrance), tesseract-si-cabin | -airlock | -hab.
   Three stations inside, each driven by a module JSON in /raynham/vr/tsi/ through the training engine /raynham/vr/fx/tsi-engine.js (window.TSI):
     cabin   SC-101    Starship Crew Cabin: Pre-Launch Checklist
     airlock EVA-201   Mars EVA Suit Check & Airlock Egress
     hab     ECLSS-301 Habitat Life Support: Fault Detection, Isolation & Recovery
   Each station: instructor screen (canvas), a 4-column control panel built from the module's "controls" (A-Frame .btn boxes, so the
   laser, the mouse cursor and touch all work), and a row of action buttons. On a laptop / Chromebook a 2D panel (#tsi-panel) mirrors the
   screen and offers every control and action as plain buttons (mouse + keyboard: Enter = start/again, H = Ask SI, S = skip).
   PLACEMENT: everything hangs off ONE constant, LAYOUT {x, z, rot (0|90|180|270)}; override with window.FP_TSI_LAYOUT before this
   script loads. Colliders/floors are rotated with it. Nothing is sent anywhere; runs are logged in localStorage only. Debug: FP_TSI. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  /* Placement, resolved until the building is built (so a later script can still set it): window.FP_TSI_LAYOUT, else the Bank Hill
     rocket-pad district (rocketpad-bank.js: window.FP_ROCKETPAD.tsi, on its terrace at FP_ROCKETPAD.terrace.y), else the old launch field. */
  const DEFAULT = {x: 9740, z: -2790, rot: 0};
  let LAYOUT = DEFAULT, ROT = 0, RR = 0, CS = 1, SN = 0, BASEY = null;
  function lay() {
    if (built) return; const RP = window.FP_ROCKETPAD;
    LAYOUT = Object.assign({}, DEFAULT, (RP && RP.tsi) || {}, window.FP_TSI_LAYOUT || {});
    BASEY = window.FP_TSI_LAYOUT && isFinite(window.FP_TSI_LAYOUT.y) ? window.FP_TSI_LAYOUT.y : (!window.FP_TSI_LAYOUT && RP && RP.tsi && RP.terrace && isFinite(RP.terrace.y) ? RP.terrace.y : null);
    ROT = ((Math.round((LAYOUT.rot || 0) / 90) * 90) % 360 + 360) % 360; RR = ROT * Math.PI / 180; CS = Math.round(Math.cos(RR)); SN = Math.round(Math.sin(RR));
  }
  const LOAD = 900, DROP = 1300, NEAR_UI = 48;
  const HW = 18, HD = 12, HH = 8.2, WT = 0.6;   // hall half-width (x), half-depth (z), wall height, wall thickness
  const STN = {cabin: {x: -12, name: 'Crew Cabin'}, airlock: {x: 0, name: 'EVA Airlock'}, hab: {x: 12, name: 'Habitat Life Support'}};
  const SZ = -10.3;   // console wall plane (local z)
  const QS = new URLSearchParams(location.search);
  const ALIASES = {'tesseract-si': 'tesseract-si', 'tesseract-si-crew-training': 'tesseract-si', 'tsi': 'tesseract-si', 'crew-training': 'tesseract-si',
    'tesseract-si-cabin': 'tesseract-si-cabin', 'tesseract-si-airlock': 'tesseract-si-airlock', 'tesseract-si-hab': 'tesseract-si-hab'};
  const LABEL = 'Tesseract SI Crew Training';
  window.FP_TSI_MENU = [['tesseract-si', LABEL]];
  let G = 11, built = false, grp = null, ui = null, near = false, vis = false, deco = null;
  const screens = {}, ctlEls = {}, actEls = {};
  const TSI = () => window.TSI;
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const gnd = (x, z) => { let y = null; try { if (W3D.groundAt) y = W3D.groundAt(x, z, 400); } catch (e) {} if (!isFinite(y)) { try { y = W3D.terrainH ? W3D.terrainH(x, z) : null; } catch (e) {} } return isFinite(y) ? y : null; };
  const L2W = (lx, lz) => { lay(); return L2W0(lx, lz); }, L2W0 = (lx, lz) => [LAYOUT.x + lx * CS + lz * SN, LAYOUT.z - lx * SN + lz * CS];
  const rectW = (x0, x1, z0, z1) => { const a = L2W(x0, z0), b = L2W(x1, z1); return {x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1])}; };
  const REC = [];
  const wall = (x0, x1, z0, z1, y0, y1) => { const r = Object.assign(rectW(x0, x1, z0, z1), {y0: G + y0, y1: G + y1}); (W3D.walls = W3D.walls || []).push(r); REC.push(['w', r]); };
  const floor = (x0, x1, z0, z1, y) => { const r = Object.assign(rectW(x0, x1, z0, z1), {y: G + y}); (W3D.floors = W3D.floors || []).push(r); REC.push(['f', r]); };

  /* ---------- canvas helpers ---------- */
  function wrap(x, text, maxW) { const out = []; String(text || '').split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); }); return out; }
  function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {c, x: c.getContext('2d'), t}; }
  function board(parent, w, h, px, py, pz, ry, draw, cw) { const ct = canvasTex(cw || 1024, Math.round((cw || 1024) * h / w)); draw(ct.x, ct.c.width, ct.c.height); ct.t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: ct.t, toneMapped: false})); m.position.set(px, py, pz); m.rotation.y = ry || 0; m.name = 'tsi-board'; parent.add(m); return {m, ct}; }

  /* ---------- the building ---------- */
  function build() {   // never let a failure here break the rest of the world
    if (built || !W3D.root || typeof THREE === 'undefined') return; lay(); built = true;
    try { buildInner(); } catch (e) { console.warn('tsi-center build failed', e); try { if (grp && grp.parent) grp.parent.remove(grp); } catch (e2) {} }
  }
  function buildInner() {
    let gmin = 1e9, gmax = -1e9; for (let u = -HW - 2; u <= HW + 2; u += 4) for (let v = -HD - 2; v <= HD + 10; v += 4) { const [wx, wz] = L2W(u, v); const h = gnd(wx, wz); if (h != null) { gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); } }
    if (gmin > 1e8) gmin = gmax = 11; if (BASEY != null) { gmax = BASEY; gmin = Math.min(gmin, BASEY); } G = gmax + 0.9;
    const base = gmin - 1.2 - G;
    grp = new THREE.Group(); grp.name = 'tsi-center'; grp.position.set(LAYOUT.x, G, LAYOUT.z); grp.rotation.y = RR;
    const mats = {}; const M = (c, basic) => mats[c + (basic ? 'b' : '')] || (mats[c + (basic ? 'b' : '')] = basic ? new THREE.MeshBasicMaterial({color: c}) : new THREE.MeshLambertMaterial({color: c}));
    const box = (x0, x1, y0, y1, z0, z1, c, solid) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), M(c)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (solid !== false) m.userData.jfSolid = true; m.name = 'tsi-stone'; grp.add(m); return m; };
    const cyl = (x, z, y0, y1, r, c, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, y1 - y0, seg || 16), M(c)); m.position.set(x, (y0 + y1) / 2, z); m.userData.jfSolid = true; m.name = 'tsi-stone'; grp.add(m); return m; };
    const LIME = 0xdccba4, LIME2 = 0xcdb98e, LIME3 = 0xe8dcc0, FLOOR = 0xe6e0d2, DARK = 0x1d2430, STEEL = 0x8f979f;
    // plinth + floors
    box(-HW - 1, HW + 1, base, 0, -HD - 1, HD + 7, LIME2);
    box(-HW + WT, HW - WT, 0, 0.02, -HD + WT, HD - WT, FLOOR).name = 'tsi-floor';
    box(-14.5, 14.5, 0, 0.02, HD, HD + 7, LIME3).name = 'tsi-floor';
    for (let k = 1; k <= 3; k++) box(-12, 12, base, -0.3 * k + 0.3, HD + 7 + (k - 1) * 0.55, HD + 7 + k * 0.55, LIME2);
    floor(-HW - 1, HW + 1, -HD - 1, HD + 7, 0.02);
    for (let k = 1; k <= 3; k++) floor(-12, 12, HD + 7 + (k - 1) * 0.55, HD + 7 + k * 0.55, -0.3 * k + 0.3);
    // walls (door opening 6 m in the front wall)
    box(-HW, HW, 0, HH, -HD, -HD + WT, LIME); wall(-HW, HW, -HD, -HD + WT, 0, HH);
    box(-HW, -HW + WT, 0, HH, -HD, HD, LIME); wall(-HW, -HW + WT, -HD, HD, 0, HH);
    box(HW - WT, HW, 0, HH, -HD, HD, LIME); wall(HW - WT, HW, -HD, HD, 0, HH);
    box(-HW, -3, 0, HH, HD - WT, HD, LIME); wall(-HW, -3, HD - WT, HD, 0, HH);
    box(3, HW, 0, HH, HD - WT, HD, LIME); wall(3, HW, HD - WT, HD, 0, HH);
    box(-3, 3, 4.8, HH, HD - WT, HD, LIME);
    box(-3.4, 3.4, 4.8, 5.3, HD, HD + 0.25, LIME3); box(-3.4, -3, 0, 4.8, HD, HD + 0.2, LIME3); box(3, 3.4, 0, 4.8, HD, HD + 0.2, LIME3);   // door surround
    // rusticated base band + pilasters on the sides and back
    box(-HW - 0.12, HW + 0.12, 0, 0.9, -HD - 0.12, -HD, LIME2, false);
    for (const sx of [-1, 1]) for (let z = -HD + 3; z <= HD - 3; z += 6) box(sx * (HW + 0.05) - 0.35, sx * (HW + 0.05) + 0.35, 0, HH, z - 0.5, z + 0.5, LIME3, false);
    // roof, cornice
    box(-HW - 0.6, HW + 0.6, HH, HH + 0.5, -HD - 0.6, HD + 0.2, LIME3, false); box(-HW - 0.9, HW + 0.9, HH + 0.5, HH + 0.8, -HD - 0.9, HD + 0.4, LIME2, false);
    // portico: 6 columns, entablature, pediment
    const COLS = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5];
    COLS.forEach(x => { cyl(x, HD + 6, 0, 0.5, 0.85, LIME2, 4).rotation.y = Math.PI / 4; cyl(x, HD + 6, 0.5, HH - 0.7, 0.55, LIME3, 20); cyl(x, HD + 6, HH - 0.7, HH - 0.35, 0.72, LIME2, 20); box(x - 0.8, x + 0.8, HH - 0.35, HH, HD + 5.2, HD + 6.8, LIME2, false); wall(x - 0.6, x + 0.6, HD + 5.4, HD + 6.6, 0, HH); });
    box(-14, 14, HH, HH + 1.3, HD, HD + 7, LIME, false); box(-14.3, 14.3, HH + 1.3, HH + 1.55, HD - 0.2, HD + 7.3, LIME2, false);
    { const sh = new THREE.Shape(); sh.moveTo(-14.3, 0); sh.lineTo(14.3, 0); sh.lineTo(0, 3.4); sh.lineTo(-14.3, 0);
      const pg = new THREE.ExtrudeGeometry(sh, {depth: 7.2, bevelEnabled: false}); const pm = new THREE.Mesh(pg, M(LIME3)); pm.position.set(0, HH + 1.55, HD - 0.1); grp.add(pm);
      box(-1.2, 1.2, HH + 1.8, HH + 3.6, HD + 7.12, HD + 7.2, 0x2c3e66, false); }   // tympanum medallion
    board(grp, 22, 1.0, 0, HH + 0.65, HD + 7.02, 0, (x, w, h) => { x.fillStyle = '#d9c7a0'; x.fillRect(0, 0, w, h); x.fillStyle = '#3b3326'; x.font = 'bold ' + Math.round(h * 0.62) + 'px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TESSERACT SI \u00b7 CREW TRAINING', w / 2, h * 0.54); }, 2048);
    board(grp, 2.2, 1.6, 0, HH + 2.7, HD + 7.23, 0, (x, w, h) => { x.fillStyle = '#2c3e66'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8d9a8'; x.lineWidth = 10; x.strokeRect(w * 0.3, h * 0.18, w * 0.4, h * 0.64); x.strokeRect(w * 0.38, h * 0.3, w * 0.24, h * 0.4);
      x.beginPath(); [[0.3, 0.18, 0.38, 0.3], [0.7, 0.18, 0.62, 0.3], [0.3, 0.82, 0.38, 0.7], [0.7, 0.82, 0.62, 0.7]].forEach(([a, b, c, d]) => { x.moveTo(a * w, b * h); x.lineTo(c * w, d * h); }); x.stroke(); }, 256);
    // interior: blue band, ceiling lights, station signs
    for (let x = -12; x <= 12; x += 12) for (const z of [-4.5, 5.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 1.2), M(0xffe6a8, true)); l.position.set(x, HH - 0.05, z); grp.add(l); }
    // entrance boards (portico, either side of the door)
    board(grp, 4.2, 3.0, -7.4, 2.4, HD + 0.03, 0, drawAbout, 1024);
    board(grp, 4.2, 3.0, 7.4, 2.4, HD + 0.03, 0, drawDrills, 1024);
    // stations
    for (const st of Object.keys(STN)) buildStation(st, box, cyl, M);
    try { deco = egypt(grp, box, cyl, M); } catch (e) { console.warn('tsi egyptian interior failed', e); }
    W3D.root.add(grp); vis = true; try { scheduleCull(); } catch (e) { console.warn('tsi tree cull', e); }
    buildControls();
    try { TSI().load().then(() => { refreshControls(); renderAll(); }); } catch (e) { console.warn('tsi load', e); }
  }
  function drawAbout(x, w, h) {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#2c3e66'; x.fillRect(0, 0, w, 110);
    x.fillStyle = '#fff'; x.font = 'bold 46px Georgia, serif'; x.textAlign = 'center'; x.fillText('About Tesseract SI Crew Training', w / 2, 72);
    x.textAlign = 'left'; x.fillStyle = '#222'; x.font = '29px sans-serif'; let y = 160;
    const t = 'This is a pilot and demo. Tesseract SI is the parent of the Tesseract Program and Tesseract VR. Here it trains future Starship and Mars colony crews with short, step-by-step procedure drills and an SI instructor that watches every step, corrects mistakes, throws in surprise faults and scores each run.\n\nIt works in a headset or on a laptop or Chromebook with a mouse. Junior Crew mode is for kids, Class mode lets a teacher run turns with first names or crew numbers, and Crew mode adds cascading faults for analog crews and university clubs.\n\nSchools, space centers, analog crews and university space clubs are welcome to try it. Results stay on your own device.';
    wrap(x, t, w - 80).forEach(l => { x.fillText(l, 40, y); y += 38; });
  }
  function drawDrills(x, w, h) {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#2c3e66'; x.fillRect(0, 0, w, 110);
    x.fillStyle = '#fff'; x.font = 'bold 46px Georgia, serif'; x.textAlign = 'center'; x.fillText('Drills inside', w / 2, 72); x.textAlign = 'left';
    const rows = [['SC-101', 'Starship Crew Cabin: Pre-Launch Checklist', 'left station, about 10 min'], ['EVA-201', 'Mars EVA Suit Check & Airlock Egress', 'centre station, about 12 min'],
      ['ECLSS-301', 'Habitat Life Support: Fault Detection, Isolation & Recovery', 'right station, about 12 min']];
    let y = 175; rows.forEach(([a, b, c]) => { x.fillStyle = '#b8372e'; x.font = 'bold 34px sans-serif'; x.fillText(a, 40, y); x.fillStyle = '#222'; x.font = '30px sans-serif'; wrap(x, b, w - 280).forEach((l, i) => x.fillText(l, 240, y + i * 36)); x.fillStyle = '#666'; x.font = 'italic 25px sans-serif'; x.fillText(c, 240, y + 36 * wrap(x, b, w - 280).length); y += 150; });
    x.fillStyle = '#333'; x.font = '26px sans-serif'; wrap(x, 'Each drill scores errors, missed steps, time and fault-detection time. Each station has a lesson card that explains the science. Export results as CSV from any station.', w - 80).forEach(l => { x.fillText(l, 40, y); y += 34; });
  }
  function buildStation(st, box, cyl, M) {
    const sx = STN[st].x, STEEL = 0x8f979f;
    box(sx - 1.9, sx + 1.9, 0.02, 4.05, SZ - 0.35, SZ, 0x142058); wall(sx - 1.9, sx + 1.9, SZ - 0.35, SZ, 0, 4.05);   // console wall
    box(sx - 1.95, sx + 1.95, 4.05, 4.15, SZ - 0.4, SZ + 0.05, STEEL, false);
    const ct = canvasTex(1024, 560); const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.86), new THREE.MeshBasicMaterial({map: ct.t, toneMapped: false})); scr.position.set(sx, 3.0, SZ + 0.02); scr.name = 'tsi-screen-' + st; grp.add(scr);
    screens[st] = ct;
    board(grp, 3.6, 0.5, sx, 4.5, SZ + 0.02, 0, (x, w, h) => { x.drawImage(drawPlaque({cabin: 'SC-101 \u00b7 STARSHIP CREW CABIN', airlock: 'EVA-201 \u00b7 SUIT CHECK & AIRLOCK', hab: 'ECLSS-301 \u00b7 HABITAT LIFE SUPPORT'}[st]), 0, 0, w, h); }, 1024);
    const mark = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 32), M(0x3a6fd8, true)); mark.rotation.x = -Math.PI / 2; mark.position.set(sx, 0.04, SZ + 3.4); grp.add(mark);
    if (st === 'cabin') {   // two crew seats + a starfield window
      for (const dx of [-2.9, 2.9]) { const x0 = sx + dx; box(x0 - 0.45, x0 + 0.45, 0.02, 0.5, SZ + 1.2, SZ + 2.1, 0x1a3a8a, false); box(x0 - 0.45, x0 + 0.45, 0.5, 0.72, SZ + 1.2, SZ + 2.1, 0xe9d9a8, false); box(x0 - 0.45, x0 + 0.45, 0.72, 1.9, SZ + 1.95, SZ + 2.15, 0xe9d9a8, false); box(x0 - 0.5, x0 + 0.5, 1.9, 2.0, SZ + 1.9, SZ + 2.2, 0xd9a526, false); }
      board(grp, 1.4, 2.2, sx - 3.3, 3.2, -11.33, 0, (x, w, h) => { x.fillStyle = '#05070f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,255,255,' + Math.random() + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.fillStyle = '#c1440e'; x.beginPath(); x.arc(w * 0.6, h * 0.75, w * 0.3, 0, 7); x.fill(); }, 256);
      board(grp, 1.4, 2.2, sx + 3.3, 3.2, -11.33, 0, (x, w, h) => { x.fillStyle = '#05070f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,255,255,' + Math.random() + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.fillStyle = '#2d6bd6'; x.beginPath(); x.arc(w * 0.3, h * 0.3, w * 0.22, 0, 7); x.fill(); }, 256);
    } else if (st === 'airlock') {   // airlock chamber + EVA suit on a stand
      const c = cyl(sx + 3.1, SZ + 1.2, 0.02, 3.2, 1.05, 0xd8dade, 24); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 28), M(0x5f656b)); ring.position.set(sx + 3.1, 1.4, SZ + 2.27); grp.add(ring);
      const hatch = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), M(0x3a4048)); hatch.position.set(sx + 3.1, 1.4, SZ + 2.26); grp.add(hatch); c.name = 'tsi-airlock';
      const SUIT = 0xf2f2ee, x0 = sx - 3.1, z0 = SZ + 1.3;
      box(x0 - 0.3, x0 + 0.3, 0.02, 0.12, z0 - 0.3, z0 + 0.3, STEEL, false); box(x0 - 0.05, x0 + 0.05, 0.12, 0.9, z0 - 0.05, z0 + 0.05, STEEL, false);
      box(x0 - 0.17, x0 - 0.04, 0.15, 0.95, z0 - 0.1, z0 + 0.1, SUIT, false); box(x0 + 0.04, x0 + 0.17, 0.15, 0.95, z0 - 0.1, z0 + 0.1, SUIT, false);
      box(x0 - 0.27, x0 + 0.27, 0.95, 1.6, z0 - 0.17, z0 + 0.17, SUIT, false); box(x0 - 0.25, x0 + 0.25, 1.0, 1.55, z0 - 0.45, z0 - 0.17, 0xcfd2d6, false);
      box(x0 - 0.42, x0 - 0.28, 0.95, 1.55, z0 - 0.08, z0 + 0.08, SUIT, false); box(x0 + 0.28, x0 + 0.42, 0.95, 1.55, z0 - 0.08, z0 + 0.08, SUIT, false);
      const hel = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), M(SUIT)); hel.position.set(x0, 1.8, z0); grp.add(hel);
      const vis2 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12, -0.9, 1.8, 0.9, 1.1), new THREE.MeshLambertMaterial({color: 0xc9a227, emissive: 0x3a2a00})); vis2.position.set(x0, 1.8, z0 + 0.06); vis2.rotation.y = 0; grp.add(vis2);
      box(x0 - 0.12, x0 + 0.12, 1.25, 1.4, z0 + 0.17, z0 + 0.22, 0x3a6fd8, false);
    } else {   // life-support racks + O2 tanks
      for (const dx of [-3.1, 3.1]) { const x0 = sx + dx; box(x0 - 0.6, x0 + 0.6, 0.02, 2.6, SZ - 0.2, SZ + 0.6, 0x56606c);
        for (let r = 0; r < 5; r++) { box(x0 - 0.5, x0 + 0.5, 0.3 + r * 0.45, 0.62 + r * 0.45, SZ + 0.6, SZ + 0.62, 0x2a313c, false); const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), M([0x2ecc71, 0x2ecc71, 0xf1c40f, 0x2ecc71, 0x3498db][r], true)); led.position.set(x0 + 0.38, 0.46 + r * 0.45, SZ + 0.63); grp.add(led); } }
      for (const [dx, c] of [[-2.2, 0x2e8b57], [2.2, 0x2e8b57]]) { cyl(sx + dx, SZ + 1.2, 0.02, 1.5, 0.22, c, 14); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 8, 0, 6.3, 0, 1.6), M(c)); cap.position.set(sx + dx, 1.5, SZ + 1.2); grp.add(cap); }
    }
  }

  /* ---------- Egyptian interior (Dec 6 2026, the owner: "make the inside look Egyptian ... a lot of Egyptian symbols ... really nice") ----------
     Painted wall tiles (canvas, drawn once), lotus + papyrus columns (InstancedMesh), lapis star ceiling, inlaid star-map floor, gold shrine
     frames around each console, torch sconces (emissive flames + additive glow, no real lights), Thoth and Seshat statues by the door. */
  const EC = {gold: '#e3b53b', gold2: '#9c6f17', gold3: '#f6d77a', lapis: '#1d3f93', lapis2: '#11275e', turq: '#2bb5a8', carn: '#b5361f', coral: '#e0603f', sand: '#dcc08a', cream: '#f2e4bb', ink: '#2b1d12', green: '#2f8a4f', white: '#f6efdc', skinM: '#b5573a', skinF: '#d9a55f'};
  const rngMk = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const GL = {   // hieroglyph painters: centred on (0,0), about s tall, y points down
    ankh(x, s, c) { x.strokeStyle = c; x.lineWidth = s * .11; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, -s * .22, s * .16, s * .23, 0, 0, 7); x.moveTo(0, s * .01); x.lineTo(0, s * .48); x.moveTo(-s * .27, s * .08); x.lineTo(s * .27, s * .08); x.stroke(); },
    eye(x, s, c) { const w = s * .5; x.strokeStyle = c; x.fillStyle = c; x.lineWidth = s * .075; x.lineCap = x.lineJoin = 'round';
      x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(-w * .1, -s * .34, w, -s * .02); x.quadraticCurveTo(0, s * .22, -w, 0); x.stroke();
      x.beginPath(); x.arc(w * .05, -s * .03, s * .1, 0, 7); x.fill();
      x.beginPath(); x.moveTo(-w * .8, -s * .22); x.quadraticCurveTo(0, -s * .5, w * .95, -s * .2); x.stroke();
      x.beginPath(); x.moveTo(-w * .05, s * .12); x.lineTo(-w * .05, s * .38); x.stroke();
      x.beginPath(); x.moveTo(w * .35, s * .1); x.bezierCurveTo(w * .5, s * .32, w * .95, s * .42, w * .9, s * .22); x.stroke(); },
    scarab(x, s, c) { x.fillStyle = c; x.strokeStyle = c; x.lineWidth = s * .06; x.lineCap = 'round';
      x.beginPath(); x.ellipse(0, s * .06, s * .24, s * .3, 0, 0, 7); x.fill(); x.beginPath(); x.arc(0, -s * .26, s * .12, Math.PI, 0); x.fill();
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(sd * s * .22, -s * .02 + i * s * .17); x.lineTo(sd * s * .42, -s * .1 + i * s * .2); x.stroke(); }
      x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = s * .035; x.beginPath(); x.moveTo(0, -s * .18); x.lineTo(0, s * .36); x.stroke(); },
    djed(x, s, c) { x.strokeStyle = c; x.lineCap = 'round'; x.lineWidth = s * .11; x.beginPath(); x.moveTo(0, -s * .46); x.lineTo(0, s * .4); x.stroke();
      x.lineWidth = s * .07; for (let i = 0; i < 4; i++) { const y = -s * .42 + i * s * .1, w = s * (.12 + .02 * i); x.beginPath(); x.moveTo(-w, y); x.lineTo(w, y); x.stroke(); }
      x.lineWidth = s * .09; x.beginPath(); x.moveTo(-s * .22, s * .43); x.lineTo(s * .22, s * .43); x.stroke(); },
    was(x, s, c) { x.strokeStyle = c; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = s * .09; x.beginPath(); x.moveTo(0, -s * .3); x.lineTo(0, s * .34); x.moveTo(0, s * .34); x.lineTo(-s * .13, s * .5); x.moveTo(0, s * .34); x.lineTo(s * .13, s * .5);
      x.moveTo(0, -s * .3); x.quadraticCurveTo(s * .02, -s * .5, s * .22, -s * .46); x.stroke(); },
    feather(x, s, c) { x.fillStyle = c; x.beginPath(); x.ellipse(0, -s * .04, s * .13, s * .38, 0, 0, 7); x.fill(); x.strokeStyle = c; x.lineWidth = s * .06; x.beginPath(); x.moveTo(0, s * .3); x.lineTo(0, s * .5); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = s * .03; x.beginPath(); x.moveTo(0, -s * .38); x.lineTo(0, s * .3); x.stroke(); },
    uraeus(x, s, c) { x.fillStyle = c; x.strokeStyle = c; x.lineCap = 'round'; x.lineWidth = s * .09; x.beginPath(); x.ellipse(0, -s * .06, s * .15, s * .27, 0, 0, 7); x.fill();
      x.beginPath(); x.arc(s * .06, -s * .38, s * .1, 0, 7); x.fill(); x.beginPath(); x.moveTo(0, s * .2); x.bezierCurveTo(-s * .3, s * .3, s * .25, s * .36, -s * .05, s * .5); x.stroke(); },
    lotus(x, s, c) { x.fillStyle = c; x.strokeStyle = c; x.lineWidth = s * .07; x.lineCap = 'round'; for (const a of [-.5, .5, 0]) { x.save(); x.translate(0, s * .06); x.rotate(a); x.beginPath(); x.ellipse(0, -s * .2, s * .1, s * .24, 0, 0, 7); x.fill(); x.restore(); }
      x.beginPath(); x.moveTo(0, s * .06); x.lineTo(0, s * .5); x.stroke(); },
    papyrus(x, s, c) { x.strokeStyle = c; x.lineCap = 'round'; x.lineWidth = s * .07; x.beginPath(); x.moveTo(0, s * .5); x.lineTo(0, -s * .12); x.stroke();
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(0, -s * .12); x.lineTo(i * s * .1, -s * (.42 - Math.abs(i) * .035)); x.stroke(); } },
    sun(x, s, c) { x.strokeStyle = c; x.fillStyle = c; x.lineWidth = s * .08; x.beginPath(); x.arc(0, 0, s * .32, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, s * .1, 0, 7); x.fill(); },
    water(x, s, c) { x.strokeStyle = c; x.lineWidth = s * .07; x.lineJoin = 'round'; for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(-s * .4, k * s * .22); for (let i = 0; i < 4; i++) x.lineTo(-s * .4 + (i + .5) * s * .2, k * s * .22 + (i % 2 ? s * .08 : -s * .08)); x.lineTo(s * .4, k * s * .22); x.stroke(); } },
    duck(x, s, c) { x.fillStyle = c; x.strokeStyle = c; x.lineWidth = s * .08; x.lineCap = 'round'; x.beginPath(); x.ellipse(-s * .04, s * .12, s * .34, s * .17, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .2, s * .04); x.lineTo(s * .27, -s * .16); x.stroke();
      x.beginPath(); x.arc(s * .3, -s * .2, s * .09, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .37, -s * .2); x.lineTo(s * .5, -s * .16); x.lineTo(s * .37, -s * .14); x.fill(); x.beginPath(); x.moveTo(-s * .36, s * .1); x.lineTo(-s * .5, s * .22); x.lineTo(-s * .34, s * .2); x.fill(); },
    basket(x, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(-s * .38, -s * .08); x.quadraticCurveTo(0, s * .55, s * .38, -s * .08); x.closePath(); x.fill(); },
    loaf(x, s, c) { x.fillStyle = c; x.beginPath(); x.ellipse(0, s * .12, s * .34, s * .26, 0, Math.PI, 0); x.closePath(); x.fill(); },
    shen(x, s, c) { x.strokeStyle = c; x.lineWidth = s * .08; x.beginPath(); x.ellipse(0, 0, s * .2, s * .32, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(-s * .3, s * .3); x.lineTo(s * .3, s * .3); x.stroke(); },
    reed(x, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(0, s * .46); x.quadraticCurveTo(-s * .2, -s * .1, 0, -s * .46); x.quadraticCurveTo(s * .2, -s * .1, 0, s * .46); x.fill(); },
    star(x, s, c) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .14 : s * .34, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); },
    cartouche(x, s, c) { x.strokeStyle = c; x.lineWidth = s * .07; x.lineCap = 'round'; const w = s * .2, h = s * .42; x.beginPath(); x.moveTo(-w, -h + w); x.arc(0, -h + w, w, Math.PI, 0); x.lineTo(w, h - w); x.arc(0, h - w, w, 0, Math.PI); x.closePath(); x.stroke();
      x.beginPath(); x.moveTo(-w * 1.5, h * .62); x.lineTo(w * 1.5, h * .62); x.stroke(); GL.sun(x, s * .38, c); }
  };
  const GLK = ['ankh', 'eye', 'scarab', 'djed', 'was', 'feather', 'uraeus', 'lotus', 'papyrus', 'sun', 'water', 'duck', 'basket', 'loaf', 'shen', 'reed', 'star'];
  const glyph = (x, k, cx, cy, s, c) => { x.save(); x.translate(cx, cy); (GL[k] || GL.ankh)(x, s, c); x.restore(); };
  const GCOL = [EC.gold, EC.turq, EC.coral, EC.cream];
  function glyphCol(x, cx, y0, y1, s, rnd, cols) { const n = Math.max(1, Math.floor((y1 - y0) / (s * 1.15))); for (let i = 0; i < n; i++) glyph(x, GLK[Math.floor(rnd() * GLK.length)], cx, y0 + (i + .5) * (y1 - y0) / n, s, (cols || GCOL)[Math.floor(rnd() * (cols || GCOL).length)]); }
  function glyphRow(x, x0, x1, cy, s, rnd, cols) { const n = Math.max(1, Math.floor((x1 - x0) / (s * 1.2))); for (let i = 0; i < n; i++) glyph(x, rnd() < .1 ? 'cartouche' : GLK[Math.floor(rnd() * GLK.length)], x0 + (i + .5) * (x1 - x0) / n, cy, s, (cols || GCOL)[Math.floor(rnd() * (cols || GCOL).length)]); }
  const poly = (x, pts, fill, line) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (line !== false) x.stroke(); };
  /* A figure in flat Egyptian profile, feet at (0,0), body H tall, facing +x (flip with dir=-1). kind: thoth | seshat | horus | maat */
  function figure(x, kind, H, dir) {
    x.save(); x.scale(dir * H, H); x.lineWidth = .011; x.strokeStyle = EC.ink; x.lineJoin = x.lineCap = 'round';
    const fem = kind === 'seshat' || kind === 'maat', skin = fem ? EC.skinF : EC.skinM;
    // staff behind (was for the god, papyrus-stem sceptre for the goddess)
    x.strokeStyle = EC.gold2; x.lineWidth = .02; x.beginPath(); x.moveTo(-.2, -.98); x.lineTo(-.2, 0); x.stroke(); x.strokeStyle = EC.gold; x.lineWidth = .011; x.beginPath(); x.moveTo(-.2, -.98); x.lineTo(-.2, 0); x.stroke();
    x.strokeStyle = EC.ink; x.lineWidth = .011;
    if (fem) { poly(x, [[-.12, -.74], [.12, -.74], [.15, -.03], [-.15, -.03]], kind === 'seshat' ? '#f4efe0' : '#e9f3ee'); }
    else { poly(x, [[.02, -.3], [.1, -.3], [.09, -.04], [.19, -.03], [.19, 0], [.0, 0]], skin); poly(x, [[-.11, -.3], [-.03, -.3], [-.04, -.04], [.05, -.03], [.05, 0], [-.13, 0]], skin); }
    if (!fem) { poly(x, [[-.13, -.56], [.13, -.56], [.18, -.27], [-.18, -.27]], EC.white); x.strokeStyle = 'rgba(80,60,30,.35)'; x.lineWidth = .006; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * .028, -.54); x.lineTo(i * .038, -.28); x.stroke(); } x.strokeStyle = EC.ink; x.lineWidth = .011; }
    poly(x, fem ? [[-.1, -.82], [.1, -.82], [.1, -.62], [-.1, -.62]] : [[-.12, -.82], [.12, -.82], [.085, -.56], [-.085, -.56]], fem ? (kind === 'seshat' ? '#f4efe0' : '#e9f3ee') : skin);
    if (fem) { x.fillStyle = kind === 'seshat' ? EC.carn : EC.lapis; x.fillRect(-.11, -.62, .22, .03); x.fillStyle = EC.gold; x.fillRect(-.1, -.74, .2, .012); } else { x.fillStyle = EC.gold; x.fillRect(-.13, -.585, .26, .03); }
    for (let i = 0; i < 5; i++) { x.fillStyle = [EC.turq, EC.gold, EC.lapis, EC.carn, EC.gold][i]; x.beginPath(); x.ellipse(0, -.82, .14 - i * .006, .062 - i * .008 + .01, 0, 0, Math.PI); x.fill(); }   // usekh collar
    // arms
    x.strokeStyle = EC.ink; x.lineWidth = .045; x.beginPath(); x.moveTo(.09, -.79); x.lineTo(.2, -.66); x.lineTo(.31, -.66); x.stroke(); x.strokeStyle = skin; x.lineWidth = .036; x.beginPath(); x.moveTo(.09, -.79); x.lineTo(.2, -.66); x.lineTo(.31, -.66); x.stroke();
    x.strokeStyle = EC.ink; x.lineWidth = .045; x.beginPath(); x.moveTo(-.1, -.79); x.lineTo(-.14, -.58); x.lineTo(-.2, -.52); x.stroke(); x.strokeStyle = skin; x.lineWidth = .036; x.beginPath(); x.moveTo(-.1, -.79); x.lineTo(-.14, -.58); x.lineTo(-.2, -.52); x.stroke();
    glyph(x, 'ankh', .35, -.7, .15, EC.gold); x.strokeStyle = EC.ink; x.lineWidth = .011;
    // head
    if (kind === 'thoth') {   // ibis head, long curved beak, lapis wig, moon disc
      poly(x, [[-.05, -.97], [.03, -.97], [.0, -.8], [-.08, -.8]], EC.lapis2); x.fillStyle = EC.cream; x.beginPath(); x.arc(.012, -.9, .05, 0, 7); x.fill(); x.stroke();
      x.fillStyle = EC.ink; x.beginPath(); x.moveTo(.05, -.915); x.quadraticCurveTo(.15, -.915, .21, -.835); x.quadraticCurveTo(.12, -.89, .05, -.885); x.closePath(); x.fill();
      x.fillStyle = EC.gold; x.beginPath(); x.arc(-.01, -.985, .028, 0, 7); x.fill(); x.stroke(); x.fillStyle = EC.cream; x.beginPath(); x.arc(-.005, -.985, .02, 0, 7); x.fill();
    } else if (kind === 'horus') {   // falcon head, double crown
      x.fillStyle = '#3b4a6e'; x.beginPath(); x.arc(.01, -.9, .05, 0, 7); x.fill(); x.stroke(); poly(x, [[.055, -.915], [.1, -.895], [.06, -.875]], EC.gold);
      poly(x, [[-.035, -.945], [.04, -.945], [.025, -1.03], [.0, -1.05], [-.02, -1.03]], EC.white); poly(x, [[-.035, -.945], [.04, -.945], [.045, -.915], [-.04, -.915]], EC.carn);
      poly(x, [[-.05, -.95], [-.02, -.95], [-.07, -.8], [-.1, -.8]], EC.lapis2);
    } else if (kind === 'seshat') {   // woman, long lapis wig, seven-pointed star under a bow
      poly(x, [[-.07, -.96], [.04, -.96], [.05, -.84], [-.05, -.78], [-.1, -.8]], EC.lapis2); x.fillStyle = skin; x.beginPath(); x.arc(.012, -.9, .05, 0, 7); x.fill(); x.stroke(); poly(x, [[.055, -.9], [.075, -.89], [.055, -.88]], skin);
      x.fillStyle = EC.gold; x.fillRect(-.04, -.945, .1, .014); x.strokeStyle = EC.gold; x.lineWidth = .01; x.beginPath(); for (let i = 0; i < 7; i++) { const a = -Math.PI * .9 + i * Math.PI * .8 / 6; x.moveTo(.01, -.97); x.lineTo(.01 + Math.cos(a) * .055, -.97 + Math.sin(a) * .06); } x.stroke(); x.beginPath(); x.arc(.01, -.99, .06, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    } else {   // maat: woman with the feather of truth
      poly(x, [[-.07, -.96], [.04, -.96], [.05, -.84], [-.05, -.78], [-.1, -.8]], EC.lapis2); x.fillStyle = skin; x.beginPath(); x.arc(.012, -.9, .05, 0, 7); x.fill(); x.stroke(); poly(x, [[.055, -.9], [.075, -.89], [.055, -.88]], skin);
      x.fillStyle = EC.gold; x.fillRect(-.04, -.945, .1, .014); x.fillStyle = EC.white; x.beginPath(); x.ellipse(.0, -1.02, .014, .06, .15, 0, 7); x.fill(); x.stroke();
    }
    x.fillStyle = EC.ink; x.beginPath(); x.ellipse(.032, -.905, .011, .007, 0, 0, 7); x.fill();
    x.restore();
  }
  function wings(x, cx, cy, span, rows) {   // winged sun disc: layered feathers sweeping out from the disc, gold disc, two uraei
    const blade = (sd, rx, ry, ang, len, wid, col) => { x.save(); x.translate(rx, ry); x.scale(sd, 1); x.rotate(ang); x.fillStyle = col; x.strokeStyle = EC.ink; x.lineWidth = span * .0022; x.beginPath(); x.moveTo(0, -wid / 2); x.lineTo(len - wid, -wid / 2); x.quadraticCurveTo(len + wid * .2, -wid * .3, len, wid * .15); x.quadraticCurveTo(len - wid * .4, wid * .6, len - wid, wid / 2); x.lineTo(0, wid / 2); x.closePath(); x.fill(); x.stroke(); x.restore(); };
    const PR = [EC.lapis, EC.gold, EC.turq, EC.gold, EC.lapis, EC.gold, EC.turq], CV = [EC.carn, EC.gold, EC.lapis, EC.turq];
    for (const sd of [-1, 1]) {
      for (let j = 0; j < PR.length; j++) blade(sd, cx + sd * span * .06, cy + span * (.02 + j * .026), -.06 + j * .075, span * (.40 + j * .008) , span * .03, PR[j]);
      for (let j = 0; j < CV.length; j++) blade(sd, cx + sd * span * .06, cy + span * (.0 + j * .024), -.02 + j * .06, span * (.2 - j * .01), span * .03, CV[j]);
    }
    x.fillStyle = EC.gold; x.strokeStyle = EC.ink; x.lineWidth = span * .004; x.beginPath(); x.arc(cx, cy + span * .06, span * .075, 0, 7); x.fill(); x.stroke(); x.fillStyle = EC.coral; x.beginPath(); x.arc(cx, cy + span * .06, span * .05, 0, 7); x.fill();
    for (const sd of [-1, 1]) { x.save(); x.translate(cx + sd * span * .045, cy + span * .17); GL.uraeus(x, span * .12, EC.gold3); x.restore(); }
  }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
  function tex(c, rep, aniso) { const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso || 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
  const noise = (x, w, h, n, rnd, a, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col || 'rgba(110,80,35,' + (rnd() * a) + ')'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  function lotusBand(x, x0, x1, y0, y1, rnd) {   // dado: turquoise water with lotus and papyrus
    x.fillStyle = '#1b8f88'; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.fillStyle = EC.turq; x.fillRect(x0, y0 + .1, x1 - x0, y1 - y0 - .1);
    const n = Math.floor((x1 - x0) / .55); for (let i = 0; i < n; i++) { const cx = x0 + (i + .5) * (x1 - x0) / n; x.save(); x.translate(cx, y1 - .5); x.strokeStyle = EC.ink; x.lineWidth = .012;
      if (i % 2) { GL.papyrus(x, .8, '#2f8a4f'); } else { GL.lotus(x, .8, i % 4 ? '#f4d9e0' : '#fff'); } x.restore(); }
    x.strokeStyle = EC.gold; x.lineWidth = .05; x.beginPath(); x.moveTo(x0, y0 + .03); x.lineTo(x1, y0 + .03); x.stroke(); x.fillStyle = EC.lapis2; x.fillRect(x0, y1 - .09, x1 - x0, .09);
  }
  function drawTile(kind, PPM) {
    const TW = 7.6, TH = 8.2, c = cv(TW * PPM, TH * PPM), x = c.getContext('2d'), rnd = rngMk(kind === 'A' ? 11 : 29);
    x.setTransform(PPM, 0, 0, PPM, 0, 0);
    let g = x.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#c9a868'); g.addColorStop(.35, '#e4cb92'); g.addColorStop(1, '#cfae73'); x.fillStyle = g; x.fillRect(0, 0, TW, TH);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); noise(x, c.width, c.height, Math.round(c.width * c.height / 380), rnd, .09); x.restore();
    x.strokeStyle = 'rgba(120,85,40,.16)'; x.lineWidth = .012; for (let y = 1.0; y < TH; y += .82) { x.beginPath(); x.moveTo(0, y); x.lineTo(TW, y); x.stroke(); }
    // cornice: lapis, gold, khekher frieze
    x.fillStyle = EC.lapis2; x.fillRect(0, 0, TW, .24); x.fillStyle = EC.gold; x.fillRect(0, .24, TW, .06); x.fillStyle = EC.cream; x.fillRect(0, .3, TW, .56);
    for (let i = 0; i < TW / .24; i++) { const cx = .12 + i * .24, col = [EC.carn, EC.turq, EC.lapis, EC.gold][i % 4]; x.strokeStyle = col; x.lineWidth = .075; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, .82); x.lineTo(cx, .46); x.stroke(); x.beginPath(); x.arc(cx, .43, .07, Math.PI, 0.25); x.stroke(); }
    x.fillStyle = EC.gold; x.fillRect(0, .86, TW, .07); x.fillStyle = EC.ink; x.fillRect(0, .93, TW, .018);
    // inscription frieze: gold, turquoise and coral glyphs on deep lapis
    x.fillStyle = EC.lapis2; x.fillRect(0, .96, TW, 1.62); x.fillStyle = EC.gold; x.fillRect(0, .96, TW, .05); x.fillRect(0, 2.53, TW, .05);
    glyphRow(x, .35, TW - .35, 1.42, .5, rnd); glyphRow(x, .35, TW - .35, 2.08, .5, rnd);
    x.strokeStyle = EC.gold; x.lineWidth = .02; x.beginPath(); x.moveTo(.3, 1.75); x.lineTo(TW - .3, 1.75); x.stroke();
    // main register
    x.fillStyle = 'rgba(255,248,225,.20)'; x.fillRect(.2, 2.7, TW - .4, 4.3);
    for (const bx of [.12, TW - .2]) { x.fillStyle = EC.gold; x.fillRect(bx, 2.62, .08, 4.5); x.fillStyle = EC.lapis; x.fillRect(bx + (bx < 1 ? .08 : -.06), 2.62, .06, 4.5); }
    const ground = 7.0, H = 3.15, fy = ground;
    const colbox = (cx) => { x.fillStyle = 'rgba(29,63,147,.16)'; x.fillRect(cx - .26, 2.95, .52, 3.75); x.strokeStyle = EC.gold2; x.lineWidth = .02; x.strokeRect(cx - .26, 2.95, .52, 3.75); glyphCol(x, cx, 3.05, 6.6, .38, rnd, [EC.lapis, EC.carn, EC.green, EC.gold2]); };
    const panel = (x0, x1) => { x.fillStyle = EC.lapis2; x.fillRect(x0, 3.0, x1 - x0, 3.6); x.strokeStyle = EC.gold; x.lineWidth = .06; x.strokeRect(x0, 3.0, x1 - x0, 3.6); x.strokeStyle = EC.gold3; x.lineWidth = .014; x.strokeRect(x0 + .1, 3.1, x1 - x0 - .2, 3.4); };
    if (kind === 'A') {
      x.save(); x.translate(1.35, fy); figure(x, 'thoth', H, 1); x.restore(); x.save(); x.translate(6.2, fy); figure(x, 'seshat', H, -1); x.restore();
      colbox(2.65); colbox(4.95); panel(3.05, 4.55); x.save(); x.translate(3.8, 4.55); GL.eye(x, 1.2, EC.gold); x.restore();
      x.save(); x.translate(3.8, 3.5); GL.sun(x, .55, EC.gold3); x.restore(); x.save(); x.translate(3.8, 5.95); GL.djed(x, .6, EC.turq); x.restore();
      for (const sx of [3.3, 4.3]) { x.save(); x.translate(sx, 5.95); GL.ankh(x, .5, EC.gold3); x.restore(); }
    } else {
      x.save(); x.translate(1.35, fy); figure(x, 'maat', H, 1); x.restore(); x.save(); x.translate(6.2, fy); figure(x, 'horus', H, -1); x.restore();
      colbox(2.65); colbox(4.95); panel(3.05, 4.55); wings(x, 3.8, 3.55, 1.35, 3); x.save(); x.translate(3.8, 5.15); GL.scarab(x, .75, EC.gold); x.restore();
      x.save(); x.translate(3.8, 6.05); GL.water(x, .5, EC.turq); x.restore();
    }
    x.strokeStyle = EC.gold; x.lineWidth = .06; x.beginPath(); x.moveTo(0, ground + .04); x.lineTo(TW, ground + .04); x.stroke();
    lotusBand(x, 0, TW, ground + .1, TH, rnd);
    // plaster shading: darker toward the floor and cornice
    g = x.createLinearGradient(0, 7.4, 0, TH); g.addColorStop(0, 'rgba(40,25,5,0)'); g.addColorStop(1, 'rgba(40,25,5,.32)'); x.fillStyle = g; x.fillRect(0, 7.4, TW, TH - 7.4);
    return c;
  }
  function drawCeiling(PPM) {   // lapis sky with gold stars, border and beam lines
    const W = 34.8, D = 22.8, c = cv(W * PPM, D * PPM), x = c.getContext('2d'); x.setTransform(PPM, 0, 0, PPM, 0, 0);
    const g = x.createLinearGradient(0, 0, 0, D); g.addColorStop(0, '#173a8c'); g.addColorStop(.5, '#1d46a4'); g.addColorStop(1, '#173a8c'); x.fillStyle = g; x.fillRect(0, 0, W, D);
    const rnd = rngMk(5); x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 400; i++) x.fillRect(rnd() * W, rnd() * D, .05, .05);
    for (let r = 0; r < 14; r++) for (let k = 0; k < 22; k++) { const cx = 1.6 + k * 1.55 + (r % 2 ? .78 : 0), cy = 1.5 + r * 1.55; if (cx > W - 1.3 || cy > D - 1.3) continue; x.save(); x.translate(cx, cy); GL.star(x, .62, EC.gold); x.restore(); }
    x.strokeStyle = EC.gold; x.lineWidth = .12; x.strokeRect(.45, .45, W - .9, D - .9); x.lineWidth = .04; x.strokeRect(.7, .7, W - 1.4, D - 1.4);
    return c;
  }
  function drawFloorTile() { const c = cv(512, 512), x = c.getContext('2d'), rnd = rngMk(3); const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#eadfc2'); g.addColorStop(.5, '#e2d4b2'); g.addColorStop(1, '#ebe0c4'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 512, 2200, rnd, .1, null); x.strokeStyle = 'rgba(150,120,70,.18)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); let px = rnd() * 512, py = rnd() * 512; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - .4) * 90; py += (rnd() - .5) * 60; x.lineTo(px, py); } x.stroke(); }
    x.strokeStyle = 'rgba(176,138,64,.8)'; x.lineWidth = 4; x.strokeRect(2, 2, 508, 508); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.strokeRect(6, 6, 500, 500); return c; }
  function drawMedallion() {   // inlaid star map: Nile waves, ring of decan stars, Sah (Orion) and Sopdet (Sirius), gold compass rose
    const S = 1024, c = cv(S, S), x = c.getContext('2d'), R = S / 2; x.translate(R, R);
    const ring = (r0, r1, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, r1, 0, 7); x.arc(0, 0, r0, 0, 7, true); x.fill(); };
    x.fillStyle = '#efe5c8'; x.beginPath(); x.arc(0, 0, R - 2, 0, 7); x.fill(); ring(R * .94, R * .995, EC.gold); ring(R * .86, R * .94, EC.lapis2);
    for (let i = 0; i < 36; i++) { x.save(); x.rotate(i / 36 * 6.2832); x.translate(0, -R * .9); x.scale(R * .05, R * .05); GL.star(x, 1, EC.gold3); x.restore(); }
    ring(R * .84, R * .86, EC.gold); ring(R * .66, R * .84, '#1b8f88');
    x.strokeStyle = '#d9fff6'; x.lineWidth = 4; for (let k = 0; k < 3; k++) { x.beginPath(); for (let a = 0; a <= 360; a += 2) { const r = R * (.7 + k * .05) + Math.sin(a * 0.11) * 7, t = a / 57.3; x[a ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } x.stroke(); }
    ring(R * .64, R * .66, EC.gold); ring(R * .3, R * .64, EC.lapis2);
    const rnd = rngMk(9); x.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { const a = rnd() * 6.2832, r = R * (.32 + rnd() * .3); x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 1 + rnd() * 2, 0, 7); x.fill(); }
    const orion = [[-.18, -.38], [.02, -.34], [-.08, -.2], [-.02, -.18], [.04, -.16], [-.12, -.02], [.1, .02]]; x.strokeStyle = 'rgba(246,215,122,.7)'; x.lineWidth = 3; x.beginPath(); [[0, 2], [1, 2], [2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [4, 5]].forEach(([a, b]) => { x.moveTo(orion[a][0] * R, orion[a][1] * R); x.lineTo(orion[b][0] * R, orion[b][1] * R); }); x.stroke();
    x.fillStyle = EC.gold3; orion.forEach(p => { x.beginPath(); x.arc(p[0] * R, p[1] * R, 8, 0, 7); x.fill(); }); x.save(); x.translate(.34 * R, .18 * R); GL.star(x, R * .1, '#fff'); x.restore();
    x.fillStyle = EC.gold; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(-R * (i % 2 ? .04 : .06), 0); x.lineTo(0, -R * (i % 2 ? .27 : .36)); x.lineTo(R * (i % 2 ? .04 : .06), 0); x.closePath(); x.fill(); x.restore(); }
    ring(R * .09, R * .12, EC.gold); x.fillStyle = EC.coral; x.beginPath(); x.arc(0, 0, R * .07, 0, 7); x.fill(); return c; }
  function drawBorder() { const c = cv(512, 256), x = c.getContext('2d'); x.fillStyle = EC.lapis2; x.fillRect(0, 0, 512, 256); x.strokeStyle = EC.gold; x.lineWidth = 10; x.strokeRect(5, 5, 502, 246); x.lineWidth = 5; x.strokeRect(24, 24, 464, 208);
    x.strokeStyle = EC.turq; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); for (let a = 0; a <= 512; a += 4) x[a ? 'lineTo' : 'moveTo'](a, 128 + Math.sin(a / 512 * 6.2832 * 2) * 38); x.stroke();
    x.strokeStyle = EC.gold3; x.lineWidth = 4; x.beginPath(); for (let a = 0; a <= 512; a += 4) x[a ? 'lineTo' : 'moveTo'](a, 128 - Math.sin(a / 512 * 6.2832 * 2) * 38); x.stroke();
    x.fillStyle = EC.gold; for (const px of [64, 192, 320, 448]) { x.beginPath(); x.arc(px, 128, 11, 0, 7); x.fill(); } return c; }
  function drawShaft(PPM, papyrus) { const W = 2.64, H = 5.85, c = cv(W * PPM, H * PPM), x = c.getContext('2d'); x.setTransform(PPM, 0, 0, PPM, 0, 0); const rnd = rngMk(papyrus ? 71 : 17);
    const g = x.createLinearGradient(0, 0, W, 0); const n = 8; for (let i = 0; i <= n; i++) { g.addColorStop(i / n, i % 2 ? '#e8d3a0' : '#cdb078'); } x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const gg = x.createLinearGradient(i * W / n, 0, (i + 1) * W / n, 0); gg.addColorStop(0, 'rgba(60,40,10,.28)'); gg.addColorStop(.35, 'rgba(255,245,210,.1)'); gg.addColorStop(1, 'rgba(60,40,10,.16)'); x.fillStyle = gg; x.fillRect(i * W / n, 0, W / n, H); }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); noise(x, c.width, c.height, Math.round(c.width * c.height / 500), rnd, .1); x.restore();
    const band = (y, h, a, b) => { x.fillStyle = a; x.fillRect(0, y, W, h); x.fillStyle = b; x.fillRect(0, y + h * .35, W, h * .3); };
    band(0, .5, EC.lapis2, EC.gold); band(.52, .12, EC.turq, EC.gold3); band(H - .62, .12, EC.turq, EC.gold3); band(H - .5, .5, EC.lapis2, EC.gold);
    for (let i = 0; i < 4; i++) { const cx = (i + .5) * W / 4; x.fillStyle = 'rgba(29,63,147,.18)'; x.fillRect(cx - .26, .8, .52, H - 1.7); x.strokeStyle = EC.gold2; x.lineWidth = .02; x.strokeRect(cx - .26, .8, .52, H - 1.7);
      if (i % 2 === 0) { x.save(); x.translate(cx, 1.7); GL.cartouche(x, 1.0, EC.carn); x.restore(); } glyphCol(x, cx, i % 2 ? .95 : 2.35, H - .95, .36, rnd, [EC.lapis, EC.carn, EC.green, EC.gold2]); }
    return c; }
  function drawCap(papyrus) { const c = cv(256, 128), x = c.getContext('2d'); const base = papyrus ? ['#2f8a4f', '#41a862'] : ['#1f9d92', '#35c4b6']; for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, base[0]); g.addColorStop(.5, base[1]); g.addColorStop(1, base[0]); x.fillStyle = g; x.fillRect(i * 32, 0, 32, 128); }
    x.fillStyle = EC.gold; x.fillRect(0, 100, 256, 6); x.fillStyle = EC.carn; x.fillRect(0, 108, 256, 8); x.fillStyle = EC.lapis2; x.fillRect(0, 116, 256, 12); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 100); x.stroke(); } return c; }
  function drawHalo() { const c = cv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,120,.95)'); g.addColorStop(.25, 'rgba(255,170,70,.45)'); g.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; }
  function drawWingedPanel(w, h, PPM, label) {   // lapis panel: winged sun disc over a cartouche (door lintel / console stelae)
    const c = cv(w * PPM, h * PPM), x = c.getContext('2d'); x.setTransform(PPM, 0, 0, PPM, 0, 0); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#173a8c'); g.addColorStop(1, '#10286a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const rnd = rngMk(w * 7 + 1); for (let i = 0; i < Math.round(w * h * 1.4); i++) { x.save(); x.translate(rnd() * w, rnd() * h); GL.star(x, .12 + rnd() * .1, 'rgba(246,215,122,.8)'); x.restore(); }
    x.strokeStyle = EC.gold; x.lineWidth = Math.min(w, h) * .04; x.strokeRect(.04, .04, w - .08, h - .08); wings(x, w / 2, h * .12, Math.min(w * .92, h * 2.3), 3);
    if (label) { const cw = 3.4, ch = .78, cx = w / 2 - cw / 2, cy = h - ch - .3; x.fillStyle = EC.cream; x.strokeStyle = EC.gold; x.lineWidth = .07; x.beginPath(); x.moveTo(cx + ch / 2, cy); x.arc(cx + cw - ch / 2, cy + ch / 2, ch / 2, -Math.PI / 2, Math.PI / 2); x.arc(cx + ch / 2, cy + ch / 2, ch / 2, Math.PI / 2, Math.PI * 1.5); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = EC.lapis2; x.font = 'bold .46px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, w / 2, cy + ch / 2 + .02); }
    return c; }
  function drawJamb(PPM) { const w = .4, h = 4.8, c = cv(w * PPM * 1.2, h * PPM * 1.2), x = c.getContext('2d'), k = PPM * 1.2; x.setTransform(k, 0, 0, k, 0, 0); const rnd = rngMk(21);
    x.fillStyle = EC.lapis2; x.fillRect(0, 0, w, h); x.strokeStyle = EC.gold; x.lineWidth = .03; x.strokeRect(.02, .02, w - .04, h - .04); glyphCol(x, w / 2, .15, h - .15, .26, rnd, [EC.gold, EC.turq, EC.coral, EC.cream]); return c; }
  function drawPlaque(text, st) {   // console title plaque: lapis, gold frame, text shrunk to fit
    const c = cv(1024, 144), x = c.getContext('2d'); x.fillStyle = EC.lapis2; x.fillRect(0, 0, 1024, 144); x.strokeStyle = EC.gold; x.lineWidth = 8; x.strokeRect(6, 6, 1012, 132); x.strokeStyle = EC.gold3; x.lineWidth = 2; x.strokeRect(16, 16, 992, 112);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 70; x.font = 'bold ' + s + 'px sans-serif'; while (x.measureText(text).width > 860 && s > 24) { s -= 2; x.font = 'bold ' + s + 'px sans-serif'; } x.fillText(text, 512, 74);
    x.save(); x.translate(60, 72); GL.ankh(x, 70, EC.gold); x.restore(); x.save(); x.translate(964, 72); GL.ankh(x, 70, EC.gold); x.restore(); return c; }
  function egypt(grp, box, cyl, M) {
    const QUESTUA = /OculusBrowser|Quest/i.test(navigator.userAgent), LITE = !!(W3D.lite || window.JFVR_LITE || QUESTUA), PPM = LITE ? 105 : 165, AN = LITE ? 2 : 6;
    const IW = HW - WT, ID = HD - WT, TOP = HH;   // inner half-width / half-depth of the hall
    const T0 = performance.now(), D = {flames: null, halo: null, flick: 0};
    const bas = (map, ex) => new THREE.MeshBasicMaterial(Object.assign({map, toneMapped: false}, ex || {}));
    const lam = (c, em) => new THREE.MeshLambertMaterial({color: c, emissive: em || 0x000000});
    const GOLDB = new THREE.MeshBasicMaterial({color: 0xe8b93c, toneMapped: false}), GOLDL = lam(0xd9a526, 0x3d2a00), LAPL = lam(0x1a3a8a, 0x050a1a), LAP2 = lam(0x11275e, 0x03060f), TURQL = lam(0x2bb5a8, 0x04201c), WHITEL = lam(0xf1ead6, 0x1a1810), SANDL = lam(0xe2cc98);
    const tiles = {A: tex(drawTile('A', PPM), 0, AN), B: tex(drawTile('B', PPM), 0, AN)}, tmat = {A: bas(tiles.A), B: bas(tiles.B)};
    const addP = (geo, mat, x, y, z, solid, name) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (solid) m.userData.jfSolid = true; m.name = name || 'tsi-egypt'; grp.add(m); return m; };
    const uvS = (g, su, sv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return g; };
    const wallSeg = (len, cx, cz, ry, kind) => { const m = addP(new THREE.PlaneGeometry(len, TOP - .02), tmat[kind], cx, .02 + (TOP - .02) / 2, cz, true, 'tsi-wall'); m.rotation.y = ry; return m; };
    // ---- painted walls: side walls 3 tiles each, back wall 5, front wall 2 + 2 and the winged sun disc over the door
    [[-1, Math.PI / 2], [1, -Math.PI / 2]].forEach(([sd, ry]) => ['A', 'B', 'A'].forEach((k, i) => wallSeg(7.6, sd * (IW - .02), -7.6 + i * 7.6, ry, k)));
    ['A', 'B', 'A', 'B', 'A'].forEach((k, i) => wallSeg(IW * 2 / 5, -IW + IW / 5 + i * IW * 2 / 5, -ID + .02, 0, k));
    [['B', -13.8], ['A', -6.6], ['A', 6.6], ['B', 13.8]].forEach(([k, cx]) => wallSeg(7.2, cx, ID - .02, Math.PI, k));
    const doorTex = tex(drawWingedPanel(6, 3.4, PPM, 'TESSERACT SI'), 0, AN); { const m = addP(new THREE.PlaneGeometry(6, 3.4), bas(doorTex), 0, 6.5, ID - .025, true, 'tsi-wall'); m.rotation.y = Math.PI; }
    // ---- ceiling: lapis with gold stars
    { const g = new THREE.PlaneGeometry(IW * 2, ID * 2); g.rotateX(Math.PI / 2); addP(g, bas(tex(drawCeiling(LITE ? 34 : 50), 0, 2)), 0, TOP - .012, 0, false, 'tsi-ceiling'); }
    // ---- floor: polished limestone slabs, perimeter Nile border, star-map medallion, gold inlays
    const offs = (m, k) => { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k; return m; };
    { const ft = tex(drawFloorTile(), 1, AN); const g = new THREE.PlaneGeometry(IW * 2, ID * 2); g.rotateX(-Math.PI / 2); uvS(g, IW, ID); addP(g, offs(bas(ft), 1), 0, .026, 0, false, 'tsi-floor'); }
    const bt = tex(drawBorder(), 1, AN), bm = offs(bas(bt), 2);
    [[IW * 2, 0, -ID + .5, 0], [IW * 2, 0, ID - .5, 0], [ID * 2 - 2, -IW + .5, 0, Math.PI / 2], [ID * 2 - 2, IW - .5, 0, Math.PI / 2]].forEach(([len, x, z, r]) => { const g = new THREE.PlaneGeometry(len, 1); g.rotateX(-Math.PI / 2); uvS(g, len / 2, 1); if (r) g.rotateY(r); addP(g, bm, x, .03, z, false, 'tsi-floor'); });
    const MZ = 1.5, MR = 6; { const g = new THREE.CircleGeometry(MR, 72); g.rotateX(-Math.PI / 2); addP(g, offs(bas(tex(drawMedallion(), 0, AN)), 3), 0, .034, MZ, false, 'tsi-floor'); }
    const gbox = (x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), GOLDB); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.name = 'tsi-inlay'; grp.add(m); return m; };
    { const a = IW - 1.25, b = ID - 1.25, t = .07; gbox(-a, a, .03, .05, -b - t, -b + t); gbox(-a, a, .03, .05, b - t, b + t); gbox(-a - t, -a + t, .03, .05, -b, b); gbox(a - t, a + t, .03, .05, -b, b);
      gbox(-t, t, .03, .05, MZ + MR, ID - .5);   // path from the door to the medallion
      for (const st of Object.keys(STN)) { const sx = STN[st].x, tz = SZ + 3.4, dx = sx, dz = tz - MZ, L = Math.hypot(dx, dz), r0 = MR - .1, r1 = L - .8; if (r1 > r0) { const m = gbox(-t, t, .03, .05, -(r1 - r0) / 2, (r1 - r0) / 2); const mid = (r0 + r1) / 2; m.position.set(dx / L * mid, .04, MZ + dz / L * mid); m.rotation.y = Math.atan2(dx, dz); } } }
    // ---- cornice moulding, beams, gold-framed light panels
    box(-IW, IW, 7.9, TOP, -ID, -ID + .26, 0x1a3a8a, false); box(-IW, IW, 7.9, 7.95, -ID, -ID + .3, 0xd9a526, false); box(-IW, IW, 7.9, TOP, ID - .26, ID, 0x1a3a8a, false); box(-IW, IW, 7.9, 7.95, ID - .3, ID, 0xd9a526, false);
    box(-IW, -IW + .26, 7.9, TOP, -ID, ID, 0x1a3a8a, false); box(IW - .26, IW, 7.9, TOP, -ID, ID, 0x1a3a8a, false); box(-IW, -IW + .3, 7.9, 7.95, -ID, ID, 0xd9a526, false); box(IW - .3, IW, 7.9, 7.95, -ID, ID, 0xd9a526, false);
    const ROWS = [-7, -2, 3, 8];
    for (const z of ROWS) { box(-IW, IW, 7.6, TOP, z - .38, z + .38, 0x11275e, false); gbox(-IW, IW, 7.56, 7.62, z - .42, z + .42); gbox(-IW, IW, 7.6, 7.9, z - .4, z - .38); gbox(-IW, IW, 7.6, 7.9, z + .38, z + .4); }
    for (const x of [-12, 0, 12]) for (const z of [-4.5, 5.5]) gbox(x - 2.2, x + 2.2, TOP - .12, TOP - .09, z - .7, z + .7);
    // ---- lotus and papyrus columns (instanced)
    const shaftTex = tex(drawShaft(LITE ? 90 : 150), 1, AN), capL = tex(drawCap(false), 1, 2), capP = tex(drawCap(true), 1, 2);
    const colsAt = []; ROWS.forEach((z, i) => { colsAt.push([-16.3, z, i % 2]); colsAt.push([16.3, z, (i + 1) % 2]); }); [-2, 3, 8].forEach((z, i) => { colsAt.push([-6, z, i % 2]); colsAt.push([6, z, (i + 1) % 2]); });
    const dummy = new THREE.Object3D(), inst = (geo, mat, list, name) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0, p[3] || 0, 0); dummy.scale.set(p[4] || 1, p[5] || 1, p[4] || 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.name = name; grp.add(im); return im; };
    inst(new THREE.CylinderGeometry(.38, .44, 5.85, 24), new THREE.MeshLambertMaterial({map: shaftTex, emissive: 0x2a2010}), colsAt.map(c => [c[0], .25 + 2.925, c[1]]), 'tsi-column-shaft');
    inst(new THREE.CylinderGeometry(.62, .68, .25, 20), SANDL, colsAt.map(c => [c[0], .125, c[1]]), 'tsi-column-base'); inst(new THREE.CylinderGeometry(.66, .66, .06, 20), GOLDL, colsAt.map(c => [c[0], .27, c[1]]), 'tsi-column-base');
    { const tg = new THREE.TorusGeometry(.43, .05, 8, 24); tg.rotateX(Math.PI / 2); const l = []; colsAt.forEach(c => { l.push([c[0], 5.95, c[1]]); l.push([c[0], .55, c[1]]); }); inst(tg, GOLDL, l, 'tsi-column-collar'); }
    inst(new THREE.BoxGeometry(1.3, .3, 1.3), GOLDL, colsAt.map(c => [c[0], 7.45, c[1]]), 'tsi-column-abacus');
    const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 24);
    inst(lathe([[.38, 0], [.46, .18], [.5, .4], [.44, .7], [.3, .98], [.14, 1.18], [0, 1.25]]), new THREE.MeshLambertMaterial({map: capL, emissive: 0x06201c}), colsAt.filter(c => !c[2]).map(c => [c[0], 6.1, c[1]]), 'tsi-column-lotus');
    inst(lathe([[.38, 0], [.42, .25], [.58, .55], [.8, .85], [.9, 1.0], [.9, 1.1], [0, 1.1]]), new THREE.MeshLambertMaterial({map: capP, emissive: 0x06200e}), colsAt.filter(c => c[2]).map(c => [c[0], 6.1, c[1]]), 'tsi-column-papyrus');
    colsAt.forEach(c => wall(c[0] - .5, c[0] + .5, c[1] - .5, c[1] + .5, 0, TOP));
    // ---- gold shrine frame around each console (stela with winged sun disc, jambs, cornice, screen frame)
    const stelaTex = tex(drawWingedPanel(4.4, 2.2, PPM), 0, AN), stelaM = bas(stelaTex), jambM = bas(tex(drawJamb(LITE ? 70 : 110), 0, AN));
    for (const st of Object.keys(STN)) { const sx = STN[st].x;
      box(sx - 2.3, sx + 2.3, 4.15, 6.75, -10.78, -10.5, 0x11275e, false); addP(new THREE.PlaneGeometry(4.4, 2.2), stelaM, sx, 5.62, -10.495, false, 'tsi-stela');
      box(sx - 2.55, sx + 2.55, 6.75, 7.05, -10.92, -10.42, 0xd9a526, false); box(sx - 2.4, sx + 2.4, 7.05, 7.18, -10.86, -10.46, 0x1a3a8a, false); box(sx - 2.3, sx + 2.3, 7.18, 7.24, -10.84, -10.5, 0xd9a526, false);
      for (const sd of [-1, 1]) { const jx = sx + sd * 2.15; box(jx - .2, jx + .2, .02, 4.8, -10.78, -10.25, 0x11275e, false); addP(new THREE.PlaneGeometry(.4, 4.78), jambM, jx, 2.41, -10.245, false, 'tsi-jamb'); box(jx - .27, jx + .27, 4.8, 5.0, -10.84, -10.2, 0xd9a526, false); }
      box(sx - 2.5, sx + 2.5, .02, .22, -10.82, -10.15, 0xd9a526, false);
      const fz0 = -10.31, fz1 = -10.25; box(sx - 1.82, sx + 1.82, 3.93, 4.03, fz0, fz1, 0xe0b030, false); box(sx - 1.82, sx + 1.82, 2.0, 2.07, fz0, fz1, 0xe0b030, false); box(sx - 1.82, sx - 1.7, 2.0, 4.03, fz0, fz1, 0xe0b030, false); box(sx + 1.7, sx + 1.82, 2.0, 4.03, fz0, fz1, 0xe0b030, false);
      const mk = new THREE.Mesh(new THREE.RingGeometry(.62, .72, 40), GOLDB); mk.rotation.x = -Math.PI / 2; mk.position.set(sx, .045, SZ + 3.4); grp.add(mk); }
    for (const sx of [-15.3, -8.7]) { const y = 3.2, w = .7, h = 1.1; box(sx - w - .1, sx + w + .1, y + h, y + h + .12, -11.4, -11.22, 0xd9a526, false); box(sx - w - .1, sx + w + .1, y - h - .12, y - h, -11.4, -11.22, 0xd9a526, false); box(sx - w - .12, sx - w, y - h, y + h, -11.4, -11.22, 0xd9a526, false); box(sx + w, sx + w + .12, y - h, y + h, -11.4, -11.22, 0xd9a526, false); }
    // ---- torch sconces: emissive flame + additive glow, no real lights
    { const S = []; [-4.5, .5, 5.5].forEach(z => { S.push([-17.37, z, Math.PI / 2]); S.push([17.37, z, -Math.PI / 2]); }); [-6, 6].forEach(x => S.push([x, -11.36, 0])); [-9, 9].forEach(x => S.push([x, 11.36, Math.PI]));
      const sc = (s, d, y) => { const n = [Math.sin(s[2]), Math.cos(s[2])]; return [s[0] + n[0] * d, y, s[1] + n[1] * d, s[2]]; };
      inst(new THREE.BoxGeometry(.2, .12, .34), GOLDL, S.map(s => sc(s, .17, 3.0)), 'tsi-sconce'); inst(new THREE.CylinderGeometry(.17, .08, .2, 12), GOLDL, S.map(s => sc(s, .34, 3.12)), 'tsi-sconce');
      inst(new THREE.BoxGeometry(.05, .5, .05), GOLDL, S.map(s => sc(s, .05, 2.9)), 'tsi-sconce');
      const fg = new THREE.ConeGeometry(.12, .4, 9); fg.translate(0, .2, 0); const fm = new THREE.MeshBasicMaterial({color: 0xffa83a, toneMapped: false}); D.flames = inst(fg, fm, S.map(s => sc(s, .34, 3.22)), 'tsi-flame'); D.fl = S.map(s => sc(s, .34, 3.22));
      const fg2 = new THREE.ConeGeometry(.06, .26, 8); fg2.translate(0, .13, 0); D.flames2 = inst(fg2, new THREE.MeshBasicMaterial({color: 0xfff0b0, toneMapped: false}), S.map(s => sc(s, .34, 3.22)), 'tsi-flame');
      const hg = new THREE.PlaneGeometry(3.8, 3.8); D.halo = new THREE.MeshBasicMaterial({map: tex(drawHalo(), 0, 1), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
      D.haloM = inst(hg, D.halo, S.map(s => sc(s, .07, 3.5)), 'tsi-halo'); D.fl.forEach(f => { f[4] = 1; f[5] = 1; }); D.S = S; }
    // ---- Thoth and Seshat flank the door, gilded with lapis and turquoise
    const stat = (kind, x, z, yaw) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; const add = (geo, mat, px, py, pz, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
      add(new THREE.BoxGeometry(1, .65, 1), SANDL, 0, .325, 0).userData.jfSolid = true; add(new THREE.BoxGeometry(1.06, .08, 1.06), GOLDL, 0, .6, 0); add(new THREE.BoxGeometry(1.06, .06, 1.06), LAPL, 0, .05, 0);
      const fem = kind === 'seshat'; const body = fem ? WHITEL : GOLDL;
      if (fem) { add(new THREE.CylinderGeometry(.22, .3, 1.15, 14), body, 0, 1.22, 0); add(new THREE.CylinderGeometry(.231, .231, .06, 14), TURQL, 0, 1.78, 0); }
      else { const k = add(new THREE.CylinderGeometry(.2, .28, .82, 12), WHITEL, 0, 1.06, 0); k.scale.z = .6; add(new THREE.BoxGeometry(.4, .07, .22), GOLDL, 0, 1.46, 0); }
      add(new THREE.BoxGeometry(.5, .72, .26), fem ? WHITEL : GOLDL, 0, 1.82, 0); add(new THREE.BoxGeometry(.52, .1, .28), TURQL, 0, 2.1, 0); add(new THREE.BoxGeometry(.56, .05, .3), GOLDL, 0, 2.04, 0);
      add(new THREE.BoxGeometry(.1, .6, .1), GOLDL, -.32, 1.8, 0); add(new THREE.BoxGeometry(.1, .1, .42), GOLDL, .32, 1.78, .22); add(new THREE.SphereGeometry(.15, 14, 10), GOLDL, 0, 2.3, 0);
      add(new THREE.BoxGeometry(.34, .44, .14), LAPL, 0, 2.2, -.1);
      const ak = new THREE.TorusGeometry(.085, .022, 6, 14); add(ak, GOLDL, .32, 2.0, .46); add(new THREE.BoxGeometry(.04, .24, .04), GOLDL, .32, 1.78, .46); add(new THREE.BoxGeometry(.18, .04, .04), GOLDL, .32, 1.88, .46);
      add(new THREE.CylinderGeometry(.018, .018, 2.1, 6), GOLDL, -.4, 1.7, .08); add(new THREE.BoxGeometry(.1, .04, .04), GOLDL, -.4, 2.78, .08);
      if (kind === 'thoth') { add(new THREE.ConeGeometry(.045, .38, 8), GOLDL, 0, 2.27, .3, Math.PI / 2 + .1); add(new THREE.ConeGeometry(.03, .22, 8), GOLDL, 0, 2.17, .5, Math.PI / 2 + .6); add(new THREE.SphereGeometry(.075, 10, 8), WHITEL, 0, 2.52, 0); add(new THREE.TorusGeometry(.1, .02, 6, 16, Math.PI * 1.4), GOLDL, 0, 2.52, 0, 0, 0, -Math.PI * .2 - 1.2); }
      else { add(new THREE.SphereGeometry(.03, 6, 6), GOLDL, 0, 2.24, .14); add(new THREE.CylinderGeometry(.1, .1, .05, 14), GOLDL, 0, 2.47, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = .16; const m = add(new THREE.ConeGeometry(.025, .16, 5), GOLDL, Math.sin(a) * (r * .8), 2.6 + Math.cos(a) * (r * .8), 0); m.rotation.z = -a; }
        add(new THREE.TorusGeometry(.13, .018, 6, 16, Math.PI), GOLDL, 0, 2.5, 0, 0, 0, Math.PI); }
      grp.add(g); wall(x - .5, x + .5, z - .5, z + .5, 0, 3.2); return g; };
    stat('thoth', -4.9, 10.1, Math.PI + .25); stat('seshat', 4.9, 10.1, Math.PI - .25);
    // keep the console signs and windows on top: windows moved to the back wall by buildStation; nothing else is added in front of z = -10.2
    D.tick = (d, now) => { if (!D.flames || d > 70 || now - D.flick < 110) return; D.flick = now; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
      D.fl.forEach((f, i) => { const s = .85 + Math.random() * .4; ps.set(f[0], f[1], f[2]); sc.set(.9 + Math.random() * .25, s, .9 + Math.random() * .25); m.compose(ps, q, sc); D.flames.setMatrixAt(i, m); D.flames2.setMatrixAt(i, m); });
      D.flames.instanceMatrix.needsUpdate = true; D.flames2.instanceMatrix.needsUpdate = true; D.halo.opacity = .5 + Math.random() * .12; };
    D.ms = Math.round(performance.now() - T0); try { console.log('tsi-center: egyptian interior built in', D.ms, 'ms'); } catch (e) {}
    return D;
  }

  /* trees, shrubs and grass stay out of the building and its forecourt (Dec 6 2026: a tree stood in front of the crew cabin sign) */
  let treeIv = 0;
  function cullTrees() {
    if (!W3D.root || typeof THREE === 'undefined') return; lay();
    const a = L2W0(-HW - 3, -HD - 3), b = L2W0(HW + 3, HD + 13), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    const RX = /tree|pine|oak|shrub|bush|bluestem|maple|cherry|hemlock|dogwood|hickory|beech|birch|grass|tuft|litter|acorn|sapling|plant/i, zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), p = new THREE.Vector3(); let n = 0;
    W3D.root.traverse(o => {
      if (grp && (o === grp)) return; for (let q = o.parent; q; q = q.parent) if (q === grp) return;
      if (o.isInstancedMesh) { if (o.userData && o.userData.palais) return; if (!RX.test(o.name || '') && !RX.test((o.parent && o.parent.name) || '')) return; o.updateMatrixWorld(); let ch = 0;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.setMatrixAt(i, zero); ch++; } }
        if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } }
      else if ((o.isMesh || o.isGroup) && /^(tree|oak|pine|maple|shrub|bush|hemlock|birch|beech)/i.test(o.name || '') && o.visible) { o.getWorldPosition(p); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.visible = false; n++; } } });
    cullTrees.n = (cullTrees.n || 0) + n; return n;
  }
  function scheduleCull() { cullTrees(); [3000, 8000, 16000, 30000, 50000].forEach(t => setTimeout(cullTrees, t)); let k = 0; clearInterval(treeIv); treeIv = setInterval(() => { try { cullTrees(); } catch (e) {} if (++k > 30) clearInterval(treeIv); }, 20000); }


  /* ---------- A-Frame controls (laser / mouse) ---------- */
  const shown = o => { for (; o; o = o.parent) if (o.visible === false) return false; return true; };
  function buildControls() {
    const sc = document.querySelector('a-scene'); if (!sc) return;
    ui = document.createElement('a-entity'); ui.id = 'tsi-ui'; ui.setAttribute('position', LAYOUT.x + ' ' + G + ' ' + LAYOUT.z); ui.setAttribute('rotation', '0 ' + ROT + ' 0'); sc.appendChild(ui);
    for (const st of Object.keys(STN)) {
      const sx = STN[st].x; ctlEls[st] = {}; actEls[st] = [];
      for (let i = 0; i < 16; i++) { const col = i % 4, row = Math.floor(i / 4);
        const b = document.createElement('a-box'); b.setAttribute('width', 0.82); b.setAttribute('height', 0.22); b.setAttribute('depth', 0.06);
        b.setAttribute('position', (sx - 1.29 + col * 0.86).toFixed(2) + ' ' + (1.86 - row * 0.27).toFixed(2) + ' ' + (SZ + 0.04)); b.setAttribute('material', 'shader:flat;color:#33415a'); b.setAttribute('visible', false); b.className = 'btn tsi-ctl';
        const t = document.createElement('a-text'); t.setAttribute('align', 'center'); t.setAttribute('color', '#fff'); t.setAttribute('width', 0.78); t.setAttribute('wrap-count', 17); t.setAttribute('baseline', 'center'); t.setAttribute('position', '0 0 0.035'); t.setAttribute('value', ' ');
        b.appendChild(t); b.dataset.st = st; b.dataset.i = i; b.addEventListener('click', () => { if (shown(b.object3D)) onCtl(st, b.dataset.ctl); }); ui.appendChild(b); ctlEls[st][i] = b; }
      for (let i = 0; i < 10; i++) { const col = i % 5, row = Math.floor(i / 5);
        const p = document.createElement('a-plane'); p.setAttribute('width', 0.66); p.setAttribute('height', 0.2); p.setAttribute('position', (sx - 1.4 + col * 0.7).toFixed(2) + ' ' + (0.8 - row * 0.25).toFixed(2) + ' ' + (SZ + 0.03));
        p.setAttribute('material', 'shader:flat;color:#FFD700'); p.setAttribute('visible', false); p.className = 'btn tsi-act';
        const t = document.createElement('a-text'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 0.64); t.setAttribute('wrap-count', 14); t.setAttribute('position', '0 0 0.005'); t.setAttribute('value', ' ');
        p.appendChild(t); p.addEventListener('click', () => { if (!shown(p.object3D)) return; const a = (actEls[st][i] || {}).act; if (a && a.fn) a.fn(); }); ui.appendChild(p); actEls[st][i] = {el: p, t, act: null}; }
    }
  }
  const setBtn = (el, on) => { if (el) el.setAttribute('visible', on); };   // class 'btn' stays on (set before insertion so every raycaster lists it); the laser skips invisible ones
  function refreshControls() {
    const T = TSI(); if (!T || !ui) return; const jr = T.mode === 'junior';
    for (const st of Object.keys(STN)) { const m = T.byStation(st); const cs = (m && m.controls) || [];
      for (let i = 0; i < 16; i++) { const b = ctlEls[st][i], c = cs[i]; if (!b) continue; if (c) { b.dataset.ctl = c.id; b.querySelector('a-text').setAttribute('value', jr && c.jr ? c.jr : c.label); } setBtn(b, !!c); } }
  }
  function onCtl(st, ctl) {
    const T = TSI(); if (!T || !ctl) return; const s = T.state;
    if (s.phase === 'run' && s.m.station === st) { T.press(ctl); return; }
    if (s.phase === 'run') { hud('A drill is running at the ' + STN[s.m.station].name + ' station'); return; }
    const m = T.byStation(st); hud(m ? 'Press START DRILL first (' + m.id + ')' : 'Loading drills');
  }

  /* ---------- view model shared by the 3D screens and the 2D panel ---------- */
  const fmt = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const lessonOpen = {};
  const rateNext = v => v === '' || v == null ? 3 : (v % 5) + 1;
  function view(st) {
    const T = TSI(); if (!T) return null; const m = T.byStation(st); if (!m) return {title: 'Loading drills', lines: [], actions: []};
    const s = T.state, here = s.m && s.m.station === st, cls = T.cls.on(), jr = T.mode === 'junior';
    const V = {title: m.id + ' \u00b7 ' + m.title, lines: [], readouts: null, alarm: '', actions: [], big: ''};
    const A = (label, fn) => V.actions.push({label, fn});
    if (s.phase === 'run' && here) {
      const total = s.done.length + s.queue.length, el = (performance.now() / 1000) - s.t0;
      V.sub = (s.jr ? 'Junior Crew' : T.MODE_LABEL[s.mode]) + (s.trainee ? ' \u00b7 ' + s.trainee : '') + ' \u00b7 step ' + Math.min(total, s.done.length + 1) + ' of ' + total; V.clock = fmt(el);
      V.alarm = s.alarm; V.big = s.queue[0] ? s.queue[0].say : ''; if (s.msg && s.msg !== V.big) V.lines.push(['SI coach: ' + s.msg, '#9fd3ff']);
      V.lines.push(['Errors ' + s.errors + '   Missed ' + s.missed.length + '   SI assists ' + s.asks, '#c8cdd6']);
      V.readouts = (m.readouts || []).map(r => { const v = s.readouts[r.id]; const bad = (r.lo != null && v < r.lo) || (r.hi != null && v > r.hi) || (r.lo == null && r.hi == null && v !== r.nominal); return {label: r.label, val: v + ' ' + r.unit, bad}; });
      A('ASK SI', () => T.ask()); A('SKIP STEP', () => T.skip()); A('ABORT', () => T.abort()); A(T.mute ? 'VOICE: OFF' : 'VOICE: ON', () => T.setMute(!T.mute));
    } else if (s.phase === 'run') {
      V.sub = 'Drill in progress at the ' + STN[s.m.station].name + ' station'; V.lines.push(['Only one drill runs at a time. Join the crew over there or wait for the debrief.', '#c8cdd6']);
    } else if (s.phase === 'debrief' && here) {
      const r = s.rec; V.sub = 'Debrief' + (r.trainee ? ' \u00b7 ' + r.trainee : '') + ' \u00b7 ' + (s.jr ? 'Junior Crew' : T.MODE_LABEL[s.mode]);
      V.big = 'Score ' + r.score + ' / 100  \u00b7  ' + r.grade + (s.newBest ? '  \u00b7  NEW PERSONAL BEST' : '');
      V.lines.push(['Time ' + fmt(r.duration_s) + ' (par ' + fmt(r.par_s) + ')   Errors ' + r.errors + '   Missed steps ' + r.missed + '   SI assists ' + r.si_assists, '#fff']);
      s.faultsRun.forEach(f => V.lines.push([(f.cascade ? 'Cascade fault: ' : 'Fault: ') + f.title + ' \u00b7 detected in ' + (f.detect != null ? f.detect.toFixed(1) + ' s' : '-') + ' \u00b7 recovered in ' + (f.rec != null ? f.rec.toFixed(1) + ' s' : '-'), '#ffcf7a']));
      if (r.missed_steps) V.lines.push(['Missed: ' + r.missed_steps, '#ff9a8a']);
      const pb = s.newBest ? r : s.prevBest; if (pb) V.lines.push(['Personal best (' + (s.jr ? 'Junior' : s.mode) + '): ' + pb.score + ' in ' + fmt(pb.duration_s), '#9fd3ff']);
      V.lines.push(['Lesson: ' + m.lesson.title + '. ' + m.lesson.text.split('. ').slice(0, 2).join('. ') + '.', '#c8cdd6']);
      if (cls) V.board = T.cls.board();
      A('RUN AGAIN', () => { T.toIdle(); T.start(m.id); }); A('DONE', () => T.toIdle());
      if (cls) A('NEXT TRAINEE', () => T.cls.next());
      A('EXPORT CSV', () => { if (T.log.download()) hud('Results saved as a CSV download'); });
      if (!s.jr) { A('WORKLOAD: ' + (r.workload || '-'), () => T.rate('workload', rateNext(r.workload))); A('TRUST SI: ' + (r.trust || '-'), () => T.rate('trust', rateNext(r.trust))); }
    } else {
      V.sub = (m.minutes ? 'About ' + m.minutes + ' minutes \u00b7 ' : '') + 'Mode: ' + T.MODE_LABEL[T.mode] + (cls ? ' \u00b7 Class: ' + T.cls.current() + ' is up' : '');
      if (lessonOpen[st]) { V.big = 'Lesson card: ' + m.lesson.title; V.lines.push([m.lesson.text, '#fff']); }
      else { V.big = jr ? (m.juniorScenario || m.scenario) : m.scenario; V.lines.push(['Work each step in order on the panel below. The SI instructor talks you through it, corrects mistakes and may inject a fault.', '#c8cdd6']);
        const pb = T.log.best(m.id, T.mode); if (pb) V.lines.push(['Personal best (' + T.mode + '): ' + pb.score + ' in ' + fmt(pb.duration_s), '#9fd3ff']);
        if (s.msg) V.lines.push([s.msg, '#ffcf7a']); }
      if (cls) V.board = T.cls.board();
      A('START DRILL', () => { lessonOpen[st] = false; T.start(m.id); }); A('MODE: ' + ({junior: 'JUNIOR', standard: 'STANDARD', crew: 'CREW'}[T.mode]), () => { T.cycleMode(); refreshControls(); });
      A(cls ? 'CLASS: ON' : 'CLASS: OFF', () => toggleClass()); A(lessonOpen[st] ? 'CLOSE LESSON' : 'LESSON CARD', () => { lessonOpen[st] = !lessonOpen[st]; renderAll(); });
      A(T.mute ? 'VOICE: OFF' : 'VOICE: ON', () => T.setMute(!T.mute));
      if (cls) A('NEXT TRAINEE', () => T.cls.next());
      A('EXPORT CSV', () => { if (T.log.download()) hud('Results saved as a CSV download'); });
    }
    return V;
  }
  function toggleClass() {
    const T = TSI(); if (T.cls.on()) { T.cls.set(false); return; }
    const sc = document.querySelector('a-scene'); let roster = null;
    if (!(sc && sc.is('vr-mode'))) { const r = window.prompt('Class mode: type first names or crew numbers, separated by commas (leave empty for Crew 1-4). Nothing is saved online.', ''); if (r === null) return; roster = r.split(',').map(s => s.trim()).filter(Boolean); }
    T.cls.set(true, roster && roster.length ? roster : ['Crew 1', 'Crew 2', 'Crew 3', 'Crew 4']);
  }

  /* ---------- render: 3D screens ---------- */
  function drawScreen(st) {
    const ct = screens[st]; const V = view(st); if (!ct || !V) return; const x = ct.x, w = ct.c.width, h = ct.c.height;
    x.fillStyle = '#0b1220'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c2b4a'; x.fillRect(0, 0, w, 70);
    x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(V.title, 20, 46);
    x.fillStyle = '#7fb2ff'; x.font = 'bold 18px sans-serif'; x.textAlign = 'right'; x.fillText('TESSERACT SI', w - 20, 44); x.textAlign = 'left';
    let y = 104; x.fillStyle = '#9fb4d6'; x.font = '24px sans-serif'; if (V.sub) { x.fillText(V.sub + (V.clock ? ' \u00b7 ' + V.clock : ''), 20, y); y += 12; }
    if (V.alarm) { x.fillStyle = (Math.floor(performance.now() / 500) % 2) ? '#b8231b' : '#7a1510'; x.fillRect(14, y, w - 28, 56); x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; wrap(x, V.alarm, w - 60).slice(0, 2).forEach((l, i) => x.fillText(l, 28, y + 26 + i * 26 - (wrap(x, V.alarm, w - 60).length > 1 ? 8 : -8))); y += 66; } else y += 18;
    if (V.big) { x.fillStyle = '#ffffff'; x.font = 'bold 34px sans-serif'; wrap(x, V.big, w - 40).slice(0, 4).forEach(l => { y += 38; x.fillText(l, 20, y); }); y += 14; }
    x.font = '23px sans-serif'; for (const [t, c] of V.lines) { x.fillStyle = c; for (const l of wrap(x, t, w - (V.board ? 300 : 40))) { y += 28; if (y > h - (V.readouts ? 80 : 14)) break; x.fillText(l, 20, y); } y += 6; }
    if (V.readouts) { const n = V.readouts.length, cw = (w - 20) / n; V.readouts.forEach((r, i) => { const x0 = 10 + i * cw; x.fillStyle = r.bad ? '#5a1612' : '#12331f'; x.fillRect(x0 + 4, h - 74, cw - 8, 64);
      x.fillStyle = r.bad ? '#ff8a7a' : '#7ee2a0'; x.font = '18px sans-serif'; x.fillText(r.label, x0 + 14, h - 50); x.font = 'bold 26px sans-serif'; x.fillText(r.val, x0 + 14, h - 20); }); }
    if (V.board) { x.fillStyle = '#16213a'; x.fillRect(w - 270, 120, 256, Math.min(h - 140, 40 + V.board.length * 30)); x.fillStyle = '#ffd36b'; x.font = 'bold 20px sans-serif'; x.fillText('Class scoreboard', w - 256, 146);
      x.font = '20px sans-serif'; V.board.slice(0, 12).forEach((b, i) => { x.fillStyle = '#fff'; x.fillText((i + 1) + '. ' + b.name.slice(0, 14), w - 256, 176 + i * 30); x.textAlign = 'right'; x.fillText(b.runs ? String(b.best) : '-', w - 24, 176 + i * 30); x.textAlign = 'left'; }); }
    ct.t.needsUpdate = true;
    const acts = actEls[st] || []; for (let i = 0; i < acts.length; i++) { const a = V.actions[i]; acts[i].act = a || null; if (a) acts[i].t.setAttribute('value', a.label); setBtn(acts[i].el, !!a); }
  }
  /* ---------- render: 2D panel (laptop / Chromebook, mouse + keyboard) ---------- */
  let panel = null, panelSt = 'cabin', panelHidden = false;
  function ensurePanel() {
    if (panel) return panel; panel = document.createElement('div'); panel.id = 'tsi-panel';
    panel.style.cssText = 'position:fixed;right:12px;top:70px;width:min(400px,92vw);max-height:calc(100vh - 90px);overflow:auto;z-index:9000;background:rgba(11,18,32,.94);color:#fff;font:14px/1.35 system-ui,sans-serif;border-radius:10px;padding:10px 12px;box-shadow:0 4px 18px rgba(0,0,0,.5);display:none';
    document.body.appendChild(panel);
    document.addEventListener('keydown', e => { if (!panel || panel.style.display === 'none' || /input|textarea/i.test((e.target || {}).tagName || '')) return; const T = TSI(); if (!T) return;
      if (e.key === 'Enter') { const s = T.state; if (s.phase === 'idle') { const m = T.byStation(panelSt); if (m) T.start(m.id); } else if (s.phase === 'debrief') { const id = s.id; T.toIdle(); T.start(id); } }
      else if ((e.key === 'h' || e.key === 'H') && T.state.phase === 'run') T.ask(); else if ((e.key === 's' || e.key === 'S') && T.state.phase === 'run' && e.shiftKey) T.skip(); });
    return panel;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])); }
  function renderPanel() {
    const T = TSI(); if (!T || !built) return; const sc = document.querySelector('a-scene'); const inVR = sc && sc.is('vr-mode');
    const s = T.state; const show = !inVR && (near || s.phase === 'run');
    ensurePanel(); panel.style.display = show ? 'block' : 'none'; if (!show) return;
    if (s.phase !== 'idle' && s.m) panelSt = s.m.station;
    if (panelHidden) { panel._h = ''; panel.innerHTML = '<button data-a="showp" style="background:#FFD700;border:0;border-radius:6px;padding:6px 10px;font-weight:600;cursor:pointer">Show Tesseract SI panel</button>'; panel.onpointerdown = e => { if (e.target.dataset.a === 'showp') { panelHidden = false; renderPanel(); } }; return; }
    const V = view(panelSt); if (!V) return; const m = T.byStation(panelSt);
    let h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="color:#7fb2ff">TESSERACT SI CREW TRAINING</b><button data-a="hidep" style="background:#333;color:#fff;border:0;border-radius:5px;padding:2px 8px;cursor:pointer">Hide</button></div>';
    if (s.phase === 'idle') h += '<div style="display:flex;gap:4px;margin:4px 0">' + Object.keys(STN).map(k => { const mm = T.byStation(k); return '<button data-st="' + k + '" style="flex:1;padding:4px;border-radius:5px;border:0;cursor:pointer;background:' + (k === panelSt ? '#3a6fd8' : '#26324a') + ';color:#fff">' + esc(mm ? mm.id : k) + '</button>'; }).join('') + '</div>';
    h += '<div style="font-weight:700;font-size:15px">' + esc(V.title) + '</div>' + (V.sub ? '<div style="color:#9fb4d6">' + esc(V.sub) + (V.clock ? ' \u00b7 <span id="tsi-clock"></span>' : '') + '</div>' : '');
    if (V.alarm) h += '<div style="background:#b8231b;padding:6px;border-radius:6px;margin:6px 0;font-weight:700">' + esc(V.alarm) + '</div>';
    if (V.big) h += '<div style="font-size:17px;font-weight:700;margin:6px 0">' + esc(V.big) + '</div>';
    V.lines.forEach(([t, c]) => { h += '<div style="color:' + c + ';margin:3px 0">' + esc(t) + '</div>'; });
    if (V.readouts) h += '<div style="display:flex;gap:4px;margin:6px 0">' + V.readouts.map(r => '<div style="flex:1;padding:4px;border-radius:5px;background:' + (r.bad ? '#5a1612' : '#12331f') + ';color:' + (r.bad ? '#ff8a7a' : '#7ee2a0') + '"><div style="font-size:11px">' + esc(r.label) + '</div><b>' + esc(r.val) + '</b></div>').join('') + '</div>';
    if (V.board) h += '<div style="background:#16213a;border-radius:6px;padding:6px;margin:6px 0"><b style="color:#ffd36b">Class scoreboard</b>' + V.board.map((b, i) => '<div>' + (i + 1) + '. ' + esc(b.name) + ' <span style="float:right">' + (b.runs ? b.best : '-') + '</span></div>').join('') + '</div>';
    if (m && s.phase === 'run' && s.m.station === panelSt) { const cur = s.queue[0] && s.queue[0].ctl, hint = s.hint || (s.jr ? cur : null);
      h += '<div style="color:#9fb4d6;margin-top:6px">Control panel</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:4px 0">' + m.controls.map(c => {
        const fl = s.flash && s.flash.ctl === c.id && performance.now() / 1000 - s.flash.t < 0.8 ? (s.flash.ok ? '#1f8a4c' : '#b8231b') : (hint === c.id ? '#b8860b' : '#33415a');
        return '<button data-ctl="' + c.id + '" style="padding:6px 4px;border-radius:5px;border:0;cursor:pointer;color:#fff;background:' + fl + '">' + esc(s.jr && c.jr ? c.jr : c.label) + '</button>'; }).join('') + '</div>'; }
    h += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">' + V.actions.map((a, i) => '<button data-act="' + i + '" style="background:#FFD700;color:#111;border:0;border-radius:5px;padding:5px 8px;font-weight:600;cursor:pointer">' + esc(a.label) + '</button>').join('') + '</div>';
    h += '<div style="color:#7d889c;font-size:11px;margin-top:6px">Keys: Enter start/again, H ask SI, Shift+S skip. Pilot demo; results stay on this device.</div>';
    if (panel._h !== h) { panel._h = h; panel.innerHTML = h; }
    const ck = panel.querySelector('#tsi-clock'); if (ck && V.clock) ck.textContent = V.clock;
    panel.onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); e.preventDefault();   // pointerdown: a re-render between press and release can't swallow the click
      if (b.dataset.a === 'hidep') { panelHidden = true; renderPanel(); return; }
      if (b.dataset.st) { panelSt = b.dataset.st; renderPanel(); return; }
      if (b.dataset.ctl) { T.press(b.dataset.ctl); return; }
      if (b.dataset.act != null) { const a = V.actions[+b.dataset.act]; if (a) a.fn(); } };
  }
  function renderAll() { if (!built) return; for (const st of Object.keys(STN)) drawScreen(st); renderPanel(); }

  /* ---------- highlight loop for 3D controls ---------- */
  function paintControls() {
    const T = TSI(); if (!T || !ui || !near) return; const s = T.state;
    for (const st of Object.keys(STN)) { const here = s.phase === 'run' && s.m.station === st; const cur = here && s.queue[0] ? s.queue[0].ctl : null; const hint = here ? (s.hint || (s.jr ? cur : null)) : null;
      for (const k in ctlEls[st]) { const b = ctlEls[st][k]; const id = b.dataset.ctl; if (!id) continue; let c = '#33415a';
        if (here && s.flash && s.flash.ctl === id && performance.now() / 1000 - s.flash.t < 0.7) c = s.flash.ok ? '#1f8a4c' : '#b8231b';
        else if (hint === id) c = (Math.floor(performance.now() / 350) % 2) ? '#e0a800' : '#8a6a00';
        if (b._c !== c) { b._c = c; b.setAttribute('material', 'color', c); } } }
  }

  /* ---------- spots, menus, arrival, loop ---------- */
  function spot(where) { return () => {
    if (!built) build();
    const tp = () => { if (where === 'entrance') { const [x, z] = L2W(0, HD + 24); W3D.teleportTo(x, undefined, z, ROT); }
      else { const sx = STN[where].x; const [x, z] = L2W(sx, SZ + 3.4); W3D.teleportTo(x, G + 0.05, z, ROT); } };
    setTimeout(tp, 60); setTimeout(tp, 1600); setTimeout(() => { tp(); if (where === 'entrance') hud('Tesseract SI Crew Training: three drills inside, Junior / Class / Crew modes'); }, 4000); }; }
  function wireSpots() { (function reg() { if (!W3D.spots) return setTimeout(reg, 200);
    W3D.spots['tesseract-si'] = spot('entrance'); W3D.spots['tsi'] = spot('entrance');
    W3D.spots['tesseract-si-cabin'] = spot('cabin'); W3D.spots['tesseract-si-airlock'] = spot('airlock'); W3D.spots['tesseract-si-hab'] = spot('hab'); })(); }
  function menus() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    const go = () => { if (window.goWorld) window.goWorld('tesseract-si'); else if (W3D.spots['tesseract-si']) W3D.spots['tesseract-si'](); };
    if (inbox && !document.querySelector('#ui button[data-w="tesseract-si"]')) { const b = document.createElement('button'); b.dataset.w = 'tesseract-si'; b.type = 'button'; b.textContent = LABEL; b.id = 'tsilink';
      b.addEventListener('click', e => { e.stopPropagation(); go(); }); inbox.appendChild(b); }
    if (bar && !document.getElementById('jfv-tsi')) { const p = document.createElement('a-plane'); p.id = 'jfv-tsi'; p.className = 'btn'; p.dataset.w = 'tesseract-si'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', LABEL); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.6); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', go); bar.appendChild(p); }
  }
  function arrive() {
    const sp = ALIASES[(QS.get('spot') || '').toLowerCase()]; if (!sp) return;
    const t = n => { if (n > 600) return; const ok = window.W3D_READY && W3D.root && !(W3D.arrival && W3D.arrival.active) && !(window.FP_ROOMS && FP_ROOMS.busy);
      if (!ok) return setTimeout(() => t(n + 1), 300); build(); setTimeout(() => W3D.spots[sp] && W3D.spots[sp](), 900); };
    t(0);
  }
  const _c = new (window.THREE ? THREE.Vector3 : Object)();
  let lastRender = 0;
  function loop() {
    setInterval(() => { try { tick(); } catch (e) { if (!loop._w) { loop._w = 1; console.warn('tsi tick', e); } } }, 150);
    function tick() {
      if (!window.W3D_READY || !W3D.root || typeof THREE === 'undefined') return; lay(); const sc = document.querySelector('a-scene'); const cam = sc && sc.camera; if (!cam) return;
      const p = cam.getWorldPosition(_c.isVector3 ? _c : new THREE.Vector3()); const d = Math.hypot(p.x - LAYOUT.x, p.z - LAYOUT.z);
      if (!built && d < LOAD) build(); if (!built) return;
      const v = d < DROP && W3D.root.visible; if (grp && v !== vis) { grp.visible = v; vis = v; }
      const nb = d < NEAR_UI + 30 && W3D.root.visible; if (ui && ui.object3D.visible !== nb) ui.object3D.visible = nb;
      const wasNear = near; near = d < NEAR_UI && W3D.root.visible;
      if (near && !wasNear) { const T = TSI(); if (T && T.order.length) refreshControls(); }
      // pick the station the visitor stands in front of for the 2D panel
      if (near && TSI() && TSI().state.phase === 'idle') { const lx = (p.x - LAYOUT.x) * CS - (p.z - LAYOUT.z) * SN; panelSt = lx < -6 ? 'cabin' : lx > 6 ? 'hab' : 'airlock'; }
      paintControls();
      const T = TSI(); const now = performance.now(); if (deco) { try { deco.tick(d, now); } catch (e) {} }
      if (near || (T && T.state.phase === 'run')) { if (now - lastRender > (T && T.state.phase === 'run' ? 900 : 2500)) { lastRender = now; renderAll(); } } else renderPanel();
    }
  }
  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc || !window.TSI) return setTimeout(attach, 300);
    wireSpots(); arrive(); loop();
    TSI().on(() => { lastRender = performance.now(); refreshControls(); renderAll(); });
    const iv = setInterval(() => { if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
  })();
  window.FP_TSI = {get layout() { return LAYOUT; }, cull: () => cullTrees(), culled: () => cullTrees.n || 0, deco: () => deco, get rot() { return ROT; }, built: () => built, g: () => G, build, renderAll, view, stations: STN, l2w: L2W, rec: REC,
    stationSpot: st => { const [x, z] = L2W(STN[st].x, SZ + 3.4); return {x, z, y: G}; }, panelStation: () => panelSt,
    controlEl: (st, ctl) => Object.values(ctlEls[st] || {}).find(b => b.dataset.ctl === ctl), actionEl: (st, label) => (actEls[st] || []).find(a => a.act && a.act.label === label)};
})();
