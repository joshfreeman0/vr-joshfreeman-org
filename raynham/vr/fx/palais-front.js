/* Palais de l'Étang du Roi - front facade + cour d'honneur upgrade (Dec 5 2026, the owner: "make the front of the palace look a lot more like a palace").
   Additive: registers one part ('front') after the shell. Adds: grand double staircase to the piano-nobile terrace, carved tympanum + dentils + apex statue,
   statues and urns along the roofline, wrought-iron gates with gilded tips and a gilded overthrow, stone fence piers, gravel cour with a central fountain,
   boxwood parterres, topiary and lamp standards. All merged per material (a handful of draw calls). No saucer, no sewer / manhole / utility furniture.
   Also fixes P.instance so the instanced window bays are not wiped by the tree culler. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {}, P = window.FP_PALAIS; if (!P || !P.register || !P.Kit) return;
  const LITE = !!window.JFVR_LITE, {Y0, X, Z} = P, GO = 0xd9b24c, IRON = 0x1c1c20, LS = 0xe9d9b4, LS2 = 0xf2e6c6, LS3 = 0xdcc99c;
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const PI = Math.PI;

  /* ---- statuary kit pieces (local to a point) ---- */
  function urn(K, x, y, z, s) { s = s || 1;
    K.box('stone', LS, x, y + 0.25 * s, z, 0.95 * s, 0.5 * s, 0.95 * s); K.cyl('stone', LS2, x, y + 0.85 * s, z, 0.2 * s, 0.34 * s, 0.7 * s, 8); K.cyl('stone', LS2, x, y + 1.5 * s, z, 0.52 * s, 0.22 * s, 0.7 * s, 8);
    K.cyl('stone', LS, x, y + 2.0 * s, z, 0.5 * s, 0.5 * s, 0.14 * s, 8); K.add('gold', new THREE.SphereGeometry(0.26 * s, 6, 5), GO, x, y + 2.3 * s, z); K.cyl('gold', GO, x, y + 2.6 * s, z, 0.01, 0.1 * s, 0.5 * s, 5); }
  function statue(K, x, y, z, s, ry) { s = s || 1; ry = ry || 0;
    K.box('stone', LS, x, y + 0.6 * s, z, 1.3 * s, 1.2 * s, 1.3 * s); K.box('stone', LS2, x, y + 1.3 * s, z, 1.5 * s, 0.2 * s, 1.5 * s);
    K.cyl('stone', LS2, x, y + 2.5 * s, z, 0.26 * s, 0.6 * s, 2.2 * s, 8); K.cyl('stone', LS2, x, y + 3.75 * s, z, 0.3 * s, 0.3 * s, 0.4 * s, 7);
    K.add('stone', new THREE.SphereGeometry(0.3 * s, 7, 5), LS2, x, y + 4.15 * s, z);
    const dx = Math.sin(ry), dz = Math.cos(ry); K.box('stone', LS2, x + dx * 0.2 * s, y + 3.7 * s, z + dz * 0.2 * s, 0.14 * s, 0.14 * s, 0.9 * s, ry);
    K.cyl('gold', GO, x + dx * 0.55 * s, y + 4.3 * s, z + dz * 0.55 * s, 0.05 * s, 0.05 * s, 1.3 * s, 5); K.add('gold', new THREE.SphereGeometry(0.2 * s, 6, 5), GO, x + dx * 0.55 * s, y + 5.0 * s, z + dz * 0.55 * s); }
  function lamp(K, x, y, z) {
    K.box('stone', LS3, x, y + 0.3, z, 0.8, 0.6, 0.8); K.cyl('v', IRON, x, y + 2.0, z, 0.07, 0.13, 3.0, 6); K.cyl('gold', GO, x, y + 0.9, z, 0.2, 0.2, 0.16, 8);
    K.box('light', 0xfff1c8, x, y + 3.75, z, 0.5, 0.75, 0.5); K.add('gold', new THREE.ConeGeometry(0.46, 0.5, 4), GO, x, y + 4.35, z, 0, PI / 4, 0); K.add('gold', new THREE.SphereGeometry(0.1, 5, 4), GO, x, y + 4.7, z);
    K.box('gold', GO, x, y + 3.32, z, 0.6, 0.08, 0.6); }
  function topiary(K, x, y, z, s) { s = s || 1; K.box('stone', LS3, x, y + 0.3 * s, z, 0.9 * s, 0.6 * s, 0.9 * s); K.cyl('stone', 0x8a6a3a, x, y + 0.8 * s, z, 0.12 * s, 0.12 * s, 0.5 * s, 5); K.add('lawn', new THREE.ConeGeometry(0.62 * s, 2.0 * s, 7), 0xc4e8ac, x, y + 2.05 * s, z); }
  function hedge(K, x0, x1, z0, z1, y, h) { K.wbox('lawn', 0xb4d99c, Math.min(x0, x1), Math.max(x0, x1), y, y + (h || 1.25), Math.min(z0, z1), Math.max(z0, z1)); }

  /* ---- stepped flight: profile in (world x, y), extruded across b ---- */
  function flight(K, a0, a1, y0, y1, b0, b1, color) {   // a0 = foot (low), a1 = top; steps rise toward the palace
    const n = Math.round((y1 - y0) / 0.19), sh = new THREE.Shape(), xa = X(a0), xb = X(a1); sh.moveTo(xa, y0 - 0.3);
    for (let i = 0; i < n; i++) { const xi = xa + (xb - xa) * i / n, xj = xa + (xb - xa) * (i + 1) / n, yy = y0 + (y1 - y0) * (i + 1) / n; sh.lineTo(xi, yy); sh.lineTo(xj, yy); }
    sh.lineTo(xb, y0 - 0.3); sh.lineTo(xa, y0 - 0.3);
    const g = new THREE.ExtrudeGeometry(sh, {depth: Math.abs(Z(b1) - Z(b0)), bevelEnabled: false}); K.add('stone', g, color, 0, 0, Math.min(Z(b0), Z(b1))); }
  function slopeRail(K, a0, a1, y0, y1, b, color) {    // balustrade following a flight (sloped rail + balusters + newel posts)
    const xa = X(a0), xb = X(a1), L = Math.hypot(xb - xa, y1 - y0), th = Math.atan2(y1 - y0, xb - xa), n = Math.max(2, Math.round(L / 1.25)), zz = Z(b);
    K.add('stone', new THREE.BoxGeometry(L, 0.26, 0.5), color, (xa + xb) / 2, (y0 + y1) / 2 + 1.12, zz, 0, 0, th);
    for (let i = 0; i <= n; i++) { const t = i / n, x = xa + (xb - xa) * t, y = y0 + (y1 - y0) * t; K.cyl('stone', LS2, x, y + 0.6, zz, 0.07, 0.1, 1.0, 6); }
    for (const t of [0, 1]) { const x = xa + (xb - xa) * t, y = y0 + (y1 - y0) * t; K.box('stone', color, x, y + 0.75, zz, 0.6, 1.7, 0.6); K.add('gold', new THREE.SphereGeometry(0.28, 6, 5), GO, x, y + 1.85, zz); }
  }
  function levelRail(K, a0, a1, b0, b1, y, color) {    // straight balustrade along a line in plan
    const x0 = X(a0), x1 = X(a1), z0 = Z(b0), z1 = Z(b1), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 1.2)), ry = -Math.atan2(z1 - z0, x1 - x0);
    K.add('stone', new THREE.BoxGeometry(L, 0.26, 0.5), color, (x0 + x1) / 2, y + 1.12, (z0 + z1) / 2, 0, ry, 0); K.add('stone', new THREE.BoxGeometry(L, 0.22, 0.6), LS3, (x0 + x1) / 2, y + 0.11, (z0 + z1) / 2, 0, ry, 0);
    for (let i = 0; i <= n; i++) { const t = i / n; K.cyl('stone', LS2, x0 + (x1 - x0) * t, y + 0.6, z0 + (z1 - z0) * t, 0.07, 0.1, 1.0, 6); } }

  /* ---- carved tympanum (canvas relief: sunburst, crown, laurel, scrolls) ---- */
  function tympanumTex() {
    const W = 2048, H = 280, c = cnv(W, H), g = c.getContext('2d'), sx = W / 40, sy = H / 5.4;   // 40 m x 5.4 m panel
    const T = (m, y) => [W / 2 + m * sx, H - y * sy];
    g.save(); g.beginPath(); const p0 = T(-26, 0.12), p1 = T(26, 0.12), p2 = T(0, 6.4); g.moveTo(...p0); g.lineTo(...p1); g.lineTo(...p2); g.closePath(); g.clip();
    g.fillStyle = 'rgba(214,196,150,1)'; g.fillRect(0, 0, W, H);                                // recessed tympanum field
    const ring = (cx, cy, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); };
    const cxy = T(0, 2.45);
    for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; g.strokeStyle = i % 2 ? '#d9b24c' : '#b88f32'; g.lineWidth = i % 2 ? 7 : 12; g.beginPath(); g.moveTo(cxy[0] + Math.cos(a) * 1.55 * sy, cxy[1] + Math.sin(a) * 1.55 * sy); g.lineTo(cxy[0] + Math.cos(a) * 2.35 * sy, cxy[1] + Math.sin(a) * 2.35 * sy); g.stroke(); }   // sun rays
    g.fillStyle = '#e0bd5a'; g.beginPath(); g.arc(cxy[0], cxy[1], 1.45 * sy, 0, 7); g.fill(); ring(cxy[0], cxy[1], 1.45 * sy, 6, '#8a6a1a'); ring(cxy[0], cxy[1], 1.1 * sy, 4, '#8a6a1a');
    g.fillStyle = '#f4ead0'; g.beginPath(); g.arc(cxy[0], cxy[1], 0.9 * sy, 0, 7); g.fill();
    g.fillStyle = '#27324a'; g.font = 'bold ' + (0.95 * sy) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RM', cxy[0], cxy[1] + 0.05 * sy);   // monogram
    g.fillStyle = '#d9b24c'; g.beginPath(); { const b = T(0, 3.55); g.moveTo(b[0] - 0.7 * sy, b[1] + 0.25 * sy); g.lineTo(b[0] - 0.75 * sy, b[1] - 0.15 * sy); g.lineTo(b[0] - 0.35 * sy, b[1] + 0.05 * sy); g.lineTo(b[0], b[1] - 0.3 * sy); g.lineTo(b[0] + 0.35 * sy, b[1] + 0.05 * sy); g.lineTo(b[0] + 0.75 * sy, b[1] - 0.15 * sy); g.lineTo(b[0] + 0.7 * sy, b[1] + 0.25 * sy); g.closePath(); g.fill(); }   // crown
    for (const s of [-1, 1]) {                                                                  // laurel sprays + acanthus scrolls
      for (let i = 0; i < 16; i++) { const t = i / 15, m = s * (2.6 + t * 15) , y = 1.05 + 0.5 * Math.sin(t * 3.2) + (1 - t) * 0.5, q = T(m, y); g.save(); g.translate(q[0], q[1]); g.rotate(s * (-0.5 + (i % 2 ? 0.9 : -0.2))); g.fillStyle = i % 2 ? '#7d9a4a' : '#5f7d36'; g.beginPath(); g.ellipse(0, 0, 0.5 * sx * 0.5, 0.17 * sy, 0, 0, 7); g.fill(); g.restore(); }
      g.strokeStyle = '#a58a46'; g.lineWidth = 10; g.beginPath(); { const a = T(s * 3, 0.9), b = T(s * 9, 1.5), c2 = T(s * 14, 1.1), d = T(s * 19, 0.7); g.moveTo(...a); g.bezierCurveTo(...b, ...c2, ...d); } g.stroke();
      g.strokeStyle = '#d9b24c'; g.lineWidth = 5; g.beginPath(); { const a = T(s * 6, 3.6), b = T(s * 10, 4.4), c2 = T(s * 13, 3.0), d = T(s * 9, 2.4); g.moveTo(...a); g.bezierCurveTo(...b, ...c2, ...d); } g.stroke();
      for (let i = 0; i < 3; i++) { const q = T(s * (7 + i * 4.2), 1.9 + i * 0.1); g.fillStyle = '#d9b24c'; g.beginPath(); g.arc(q[0], q[1], 9, 0, 7); g.fill(); g.strokeStyle = '#8a6a1a'; g.lineWidth = 2; g.stroke(); } }
    g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

  P.register('front', 24, function () {
    const K = P.Kit(), g = new THREE.Group(); g.name = 'palais-front'; g.userData.palais = 1;
    const Yd = Y0 + 9.0;                                                        // piano-nobile terrace level (balcony deck top)
    /* 1. grand double staircase: two straight flights from the cour up to side landings that meet the balcony terrace */
    for (const s of [-1, 1]) {
      const b0 = s > 0 ? 28 : -36, b1 = s > 0 ? 36 : -28;
      flight(K, 94, 60, Y0, Yd, b0, b1, LS);
      K.wbox('stone', LS, X(60), X(48.2), Y0 - 0.3, Yd, Z(s > 0 ? 27.4 : -36), Z(s > 0 ? 36 : -27.4));        // landing mass
      K.wbox('stone', LS2, X(60.3), X(48.2), Yd, Yd + 0.18, Z(s > 0 ? 27.4 : -36), Z(s > 0 ? 36.3 : -27.4));    // landing coping / paving
      K.wbox('stone', LS3, X(61.2), X(60), Yd - 1.4, Yd + 0.18, Z(s > 0 ? 27.4 : -36), Z(s > 0 ? 36.3 : -27.4)); // landing cornice
      slopeRail(K, 94, 60, Y0, Yd, s > 0 ? 36 : -36, LS2); slopeRail(K, 94, 60, Y0, Yd, s > 0 ? 28 : -28, LS2);
      levelRail(K, 60, 48.2, s * 36, s * 36, Yd + 0.18, LS2);
      P.ramp(X(94), X(60), Z(b0), Z(b1), Y0, Yd, 'x'); P.floor(X(60), X(48.2), Z(s > 0 ? 27.4 : -36), Z(s > 0 ? 36 : -27.4), Yd + 0.18);
      P.wall(X(60), X(48.2), Z(s > 0 ? 27.4 : -36), Z(s > 0 ? 36 : -27.4), Y0, Yd - 0.5);
      statue(K, X(60.3), Yd + 0.18, Z(s * 34.6), 0.9, -PI / 2);                  // statue on each landing newel
    }
    P.floor(X(57.8), X(48.5), Z(-27.4), Z(27.4), Yd + 0.1);                      // the balcony deck is now walkable
    levelRail(K, 57.9, 57.9, -27.4, 27.4, Yd + 0.05, LS2);                         // terrace balustrade in front of the portico (columns stand behind it)
    /* the base of the portico: string course and gilded name band */
    K.wbox('stone', LS3, X(58.4), X(57), Y0 + 7.9, Y0 + 8.5, Z(-27.8), Z(27.8));
    K.wbox('gold', GO, X(57.2), X(56.9), Y0 + 8.52, Y0 + 8.62, Z(-27.2), Z(27.2));
    /* 2. dentils under the portico cornice, tympanum relief + apex statue + sun disc */
    for (let b = -26.6; b <= 26.7; b += 0.95) K.box('stone', LS2, X(57.75), Y0 + 19.12, Z(b), 0.5, 0.32, 0.46);
    { const tm = new THREE.Mesh(new THREE.PlaneGeometry(40, 5.4), new THREE.MeshLambertMaterial({map: tympanumTex(), transparent: true, alphaTest: 0.08, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide}));
      tm.rotation.y = -PI / 2; tm.position.set(X(58.27), Y0 + 22.35 + 2.7, Z(0)); tm.name = 'tympanum'; g.add(tm); }
    K.add('gold', new THREE.CircleGeometry(2.2, 24), GO, X(56.8), Y0 + 31.3, Z(0), 0, -PI / 2, 0); K.add('gold', new THREE.TorusGeometry(2.3, 0.12, 4, 24), GO, X(56.9), Y0 + 31.3, Z(0), 0, -PI / 2, 0);
    statue(K, X(57.4), Y0 + 28.55, Z(0), 1.5, -PI / 2);
    for (const s of [-1, 1]) { statue(K, X(57.4), Y0 + 22.9, Z(s * 25.2), 1.0, -PI / 2); }
    /* 3. roofline statuary: urns and statues over every bay of the cour / front facades */
    let n = 0; const DIR = {a: {1: -PI / 2, '-1': PI / 2}, b: {1: 0, '-1': PI}};
    (P.bayList || []).forEach(bay => { const th = DIR[bay.ax][bay.s], wa = bay.ax === 'a' ? bay.c : bay.u, wb = bay.ax === 'a' ? bay.u : bay.c;
      const x = X(wa) + Math.sin(th) * 0.75, z = Z(wb) + Math.cos(th) * 0.75, y = Y0 + 27.3; if (bay.ax === 'a' && bay.c === 0) return; n++; if (n % 2 === 0) return;
      if (n % 6 === 1) statue(K, x, y, z, 0.62, th); else urn(K, x, y, z, 0.8); });
    P.stats.frontRoofline = n;
    /* 4. wrought-iron gates with gilded tips, overthrow, piers; stone piers along the fence */
    const GX = X(122);
    for (const s of [-1, 1]) {
      K.box('stone', LS3, GX, Y0 + 0.6, Z(s * 8), 3.0, 1.2, 3.0); K.box('stone', LS2, GX, Y0 + 5.45, Z(s * 8), 2.7, 0.5, 2.7); K.box('stone', LS3, GX, Y0 + 5.9, Z(s * 8), 2.3, 0.35, 2.3);
      K.add('gold', new THREE.ConeGeometry(0.2, 1.7, 5), GO, GX, Y0 + 7.75, Z(s * 8));
      const hz = Z(s * 6.9), ang = 70 * PI / 180, dx = -Math.sin(ang), dz = -s * Math.cos(ang), ry = -Math.atan2(dz, dx), LW = 6.6, bars = 16;   // open leaf, swung into the cour
      for (let i = 0; i <= bars; i++) { const t = i / bars * LW, x = GX + dx * t, z = hz + dz * t; K.cyl('v', IRON, x, Y0 + 1.85, z, 0.045, 0.045, 3.7, 5); K.add('gold', new THREE.ConeGeometry(0.1, 0.42, 4), GO, x, Y0 + 3.95, z); if (i % 4 === 2) K.add('gold', new THREE.SphereGeometry(0.1, 5, 4), GO, x, Y0 + 3.55, z); }
      for (const yy of [0.45, 1.7, 3.2]) K.add('v', new THREE.BoxGeometry(LW, 0.1, 0.1), IRON, GX + dx * LW / 2, Y0 + yy, hz + dz * LW / 2, 0, ry, 0);
      K.add('gold', new THREE.BoxGeometry(LW, 0.07, 0.12), GO, GX + dx * LW / 2, Y0 + 3.3, hz + dz * LW / 2, 0, ry, 0);
      for (let i = 1; i < 4; i++) { const t = (i - 0.5) / 3 * LW; K.add('gold', new THREE.TorusGeometry(0.55, 0.035, 4, 12), GO, GX + dx * t, Y0 + 2.45, hz + dz * t, 0, ry, 0); }
    }
    K.add('gold', new THREE.TorusGeometry(6.8, 0.13, 4, 28, PI), GO, GX, Y0 + 5.6, Z(0), 0, PI / 2, 0, 1, 0.3, 1);                  // gilded overthrow arch between the piers
    for (let i = -5; i <= 5; i++) { const zz = i * 1.2, top = 0.3 * Math.sqrt(Math.max(0, 46.24 - zz * zz)); K.cyl('gold', GO, GX, Y0 + 5.6 + top / 2, Z(zz), 0.03, 0.03, top, 4); }
    K.add('gold', new THREE.SphereGeometry(0.55, 8, 6), GO, GX, Y0 + 5.6 + 2.15, Z(0)); K.add('gold', new THREE.ConeGeometry(0.3, 1.2, 5), GO, GX, Y0 + 5.6 + 3.1, Z(0));
    for (const b of [-72, -48, -24, 24, 48, 72]) { K.box('stone', LS3, GX, Y0 + 0.45, Z(b), 1.8, 0.9, 1.8); K.box('stone', LS, GX, Y0 + 2.4, Z(b), 1.4, 3.0, 1.4); K.box('stone', LS2, GX, Y0 + 4.05, Z(b), 1.8, 0.3, 1.8); K.add('gold', new THREE.SphereGeometry(0.42, 7, 5), GO, GX, Y0 + 4.55, Z(b)); }
    K.wbox('gold', GO, GX - 0.1, GX + 0.1, Y0 + 3.0, Y0 + 3.08, Z(-96), Z(-9)); K.wbox('gold', GO, GX - 0.1, GX + 0.1, Y0 + 3.0, Y0 + 3.08, Z(9), Z(96));
    /* 5. cour d'honneur: gravel parterre, central fountain, boxwood parterres, topiary, lamps */
    const cg = P.Kit(); const gY = Y0 + 0.035;
    cg.wbox('gravel', 0xf2e8cc, X(122), X(100), gY - 0.005, gY + 0.025, Z(-96), Z(96)); cg.wbox('gravel', 0xf2e8cc, X(52), X(28), gY - 0.005, gY + 0.025, Z(-96), Z(96));
    cg.wbox('gravel', 0xf2e8cc, X(100), X(52), gY - 0.005, gY + 0.025, Z(-96), Z(-40)); cg.wbox('gravel', 0xf2e8cc, X(100), X(52), gY - 0.005, gY + 0.025, Z(40), Z(96));
    cg.wbox('stone', LS3, X(100.6), X(99.9), gY, gY + 0.12, Z(-40.6), Z(40.6)); cg.wbox('stone', LS3, X(52.1), X(51.4), gY, gY + 0.12, Z(-40.6), Z(40.6));          // marble edging
    cg.wbox('stone', LS3, X(100.6), X(51.4), gY, gY + 0.12, Z(-40.6), Z(-39.9)); cg.wbox('stone', LS3, X(100.6), X(51.4), gY, gY + 0.12, Z(39.9), Z(40.6));
    const cgrp = cg.build('cour-gravel'); cgrp.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.polygonOffset = true; o.material.polygonOffsetFactor = -5; o.material.polygonOffsetUnits = -5; } }); g.add(cgrp);
    const FA = 76, FX = X(FA), FZ = Z(0), fy = Y0 + 0.08;                                    // fountain on the marble court
    K.cyl('stone', LS3, FX, fy + 0.15, FZ, 9.6, 9.8, 0.3, 28); K.cyl('stone', LS, FX, fy + 0.4, FZ, 8.4, 8.4, 0.8, 28); K.add('stone', new THREE.CylinderGeometry(8.5, 8.6, 1.3, 28, 1, true), LS, FX, fy + 0.65, FZ); K.add('stone', new THREE.RingGeometry(7.9, 8.9, 28), LS2, FX, fy + 1.3, FZ, -PI / 2, 0, 0); K.add('stone', new THREE.CylinderGeometry(7.9, 7.9, 0.5, 28, 1, true), LS3, FX, fy + 1.05, FZ, 0, 0, 0, -1, 1, 1);
    K.add('water', new THREE.CircleGeometry(7.95, 28), 0xffffff, FX, fy + 0.95, FZ, -PI / 2, 0, 0);
    K.cyl('stone', LS, FX, fy + 2.1, FZ, 1.1, 1.5, 2.4, 12); K.cyl('stone', LS2, FX, fy + 3.5, FZ, 3.8, 1.3, 0.8, 18); K.add('water', new THREE.CircleGeometry(3.4, 18), 0xffffff, FX, fy + 3.92, FZ, -PI / 2, 0, 0);
    K.cyl('stone', LS, FX, fy + 5.0, FZ, 0.5, 0.8, 2.4, 10); K.cyl('stone', LS2, FX, fy + 6.4, FZ, 1.9, 0.6, 0.5, 14); K.add('water', new THREE.CircleGeometry(1.7, 14), 0xffffff, FX, fy + 6.66, FZ, -PI / 2, 0, 0);
    K.cyl('gold', GO, FX, fy + 7.4, FZ, 0.18, 0.3, 1.6, 8); K.add('gold', new THREE.SphereGeometry(0.55, 8, 6), GO, FX, fy + 8.3, FZ); K.add('gold', new THREE.ConeGeometry(0.2, 1.1, 6), GO, FX, fy + 9.2, FZ);
    K.add('glw', new THREE.CylinderGeometry(0.03, 0.22, 3.6, 6, 1, true), 0xffffff, FX, fy + 11.0, FZ);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, c = Math.cos(a), s = Math.sin(a);
      K.cyl('gold', GO, FX + c * 8.35, fy + 1.4, FZ + s * 8.35, 0.1, 0.16, 0.5, 5); K.add('glw', new THREE.CylinderGeometry(0.02, 0.1, 1.5, 5, 1, true), 0xffffff, FX + c * 7.4, fy + 1.9, FZ + s * 7.4, s * 0.45, 0, -c * 0.45);
      if (i % 3 === 0) K.add('gold', new THREE.SphereGeometry(0.36, 6, 5), GO, FX + c * 9.9, fy + 0.6, FZ + s * 9.9); }
    P.wall(FX - 9.8, FX + 9.8, FZ - 9.8, FZ + 9.8, Y0, Y0 + 1.5);
    for (const s of [-1, 1]) {                                                                 // boxwood parterres either side of the marble court
      const pa0 = 58, pa1 = 94, pb0 = s > 0 ? 46 : -70, pb1 = s > 0 ? 70 : -46;
      K.add('lawn', new THREE.PlaneGeometry(Math.abs(X(pa1) - X(pa0)), Math.abs(pb1 - pb0)), 0xffffff, (X(pa0) + X(pa1)) / 2, Y0 + 0.13, (Z(pb0) + Z(pb1)) / 2, -PI / 2, 0, 0);
      hedge(K, X(pa0), X(pa1), Z(pb0) - 0.4, Z(pb0) + 0.4, Y0 + 0.05); hedge(K, X(pa0), X(pa1), Z(pb1) - 0.4, Z(pb1) + 0.4, Y0 + 0.05); hedge(K, X(pa0) - 0.4, X(pa0) + 0.4, Z(pb0), Z(pb1), Y0 + 0.05); hedge(K, X(pa1) - 0.4, X(pa1) + 0.4, Z(pb0), Z(pb1), Y0 + 0.05);
      const mid = (pb0 + pb1) / 2; hedge(K, X(pa0), X(pa1), Z(mid) - 0.3, Z(mid) + 0.3, Y0 + 0.05, 0.9);
      for (const a of [64, 76, 88]) for (const o of [-1, 1]) topiary(K, X(a), Y0 + 0.1, Z(mid + o * 6.2), 0.8);
    }
    for (const b of [-46, -34, -22, 22, 34, 46]) topiary(K, X(112), Y0 + 0.07, Z(b), 0.85);       // topiary beside the gate
    for (const o of [-1, 1]) { for (const a of [60, 94, 108, 118]) lamp(K, X(a), Y0 + 0.07, Z(o * 15)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.5; lamp(K, FX + Math.cos(a) * 13.2, Y0 + 0.07, FZ + Math.sin(a) * 13.2); }
    for (const o of [-1, 1]) { lamp(K, X(127), Y0 + 0.03, Z(o * 10.6)); urn(K, X(131), Y0 + 0.03, Z(o * 10.6), 0.9); }
    g.add(K.build('palais-front-mass', {noCull: true})); const ms = []; g.traverse(o => { if (o.isMesh) ms.push(o); }); ms.forEach(o => { o.frustumCulled = true; });
    g.traverse(o => { if (o.isMesh && /:(glw)$/.test(o.name)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.depthWrite = false; o.material.side = THREE.DoubleSide; } });
    W3D.root.add(g); P.frontGroup = g; P.addLOD(g, 1500, X(70), Z(0)); P.stats.frontTris = ms.reduce((a, m) => a + (m.geometry.attributes.position.count / 3 | 0), 0);
  });
})();
