/* Elon Musk tech displays (Dec 3 2026, the owner: build the Starlink V3 scale model, Robotaxi & Cybercab panel, Neuralink Blindsight card and
   Orbital Data Centers exhibit).  Standalone: it only adds children to the groups that frontier-space.js builds (the Starship catch-tower field
   'jurv-starship-catch' and the Space & Future Tech Museum 'jurv-frontier-pavilion'), so it follows their ground levelling and visibility.
     1 Starlink V3 scale model beside the Starship launch mount (?spot=starlink-v3): a full-size ~60 m satellite on a 22 m platform level with the rocket's
       base, a ghost second satellite above it (2 x 60 m ~ Starship V3, ~124 m), dimension lines and a plaque.
     2-4 Tech Spotlight in the museum foyer (?spot=tech-spotlight, robotaxi, blindsight, orbital-compute): three panels with small models
       (Cybercab 1:3, a friendly eye, Earth with an orbiting compute satellite).
   Lean: ~4k triangles, 5 canvas textures drawn once, every mesh userData.noFar / noCull.  Public facts only, family friendly.  Debug: FP_ELONTECH.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const QS = new URLSearchParams(location.search);
  const DECK = 22.5, SX = 46, SZ = 16;               // satellite platform: tower-local position, deck height = rocket mount height
  const stats = {tris: 0, meshes: 0}, anim = [];
  let starG = null, museG = null, LATE = false;
  const mark = o => { o.traverse(c => { c.userData = c.userData || {}; c.userData.noFar = true; c.userData.noCull = true; c.frustumCulled = false; }); return o; };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const basic = (map, side) => new THREE.MeshBasicMaterial({map, toneMapped: false, side: side || THREE.FrontSide});
  const lam = (color, o) => new THREE.MeshLambertMaterial(Object.assign({color}, o || {}));
  const bas = (color, o) => new THREE.MeshBasicMaterial(Object.assign({color, toneMapped: false}, o || {}));
  const box = (g, w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  function wrap(x, txt, max) { const out = []; let cur = ''; for (const w of String(txt).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

  /* ---------- exhibit card: 1440 x 960 ---------- */
  function card(s) {
    const W = 1440, H = 960, c = cnv(W, H), x = c.getContext('2d'); x.textBaseline = 'top';
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fbfaf6'); bg.addColorStop(1, '#ebe8df'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = s.color; x.fillRect(0, 0, W, 188); x.fillStyle = s.accent; x.fillRect(0, 188, W, 8);
    x.font = '700 28px Helvetica, Arial, sans-serif'; x.fillStyle = s.accent; x.fillText(s.kicker.toUpperCase(), 44, 24);
    let fs = 78; x.font = '700 ' + fs + 'px Helvetica, Arial, sans-serif'; while (x.measureText(s.title).width > W - 88 && fs > 36) { fs -= 2; x.font = '700 ' + fs + 'px Helvetica, Arial, sans-serif'; }
    x.fillStyle = '#fff'; x.fillText(s.title, 44, 70);
    x.font = 'italic 34px Georgia, serif'; x.fillStyle = '#4a4036'; x.fillText(s.sub, 44, 216);
    // stat boxes
    const bw = (W - 88 - 2 * 20) / 3, by = 276, bh = 178;
    s.stats.forEach((st, i) => { const bx = 44 + i * (bw + 20); x.fillStyle = s.color; x.fillRect(bx, by, bw, bh); x.fillStyle = s.accent; x.fillRect(bx, by, 8, bh);
      let f = 62; x.font = '700 ' + f + 'px Helvetica, Arial, sans-serif'; while (x.measureText(st[0]).width > bw - 40 && f > 26) { f -= 2; x.font = '700 ' + f + 'px Helvetica, Arial, sans-serif'; }
      x.fillStyle = '#fff'; x.fillText(st[0], bx + 24, by + 14); x.font = '25px Helvetica, Arial, sans-serif'; x.fillStyle = '#dfe6ee';
      wrap(x, st[1], bw - 44).slice(0, 3).forEach((l, k) => x.fillText(l, bx + 24, by + 14 + f + 8 + k * 30)); });
    // bullets
    let y = by + bh + 26; const L = 44, MW = W - 88; const footH = 92; const avail = H - footH - y - 8; let bf = 33, lines;
    for (; bf >= 20; bf--) { x.font = bf + 'px Helvetica, Arial, sans-serif'; lines = s.bullets.map(t => wrap(x, t, MW - 44)); const tot = lines.reduce((a, l) => a + l.length * bf * 1.28 + bf * 0.5, 0); if (tot <= avail) break; }
    x.font = bf + 'px Helvetica, Arial, sans-serif';
    lines.forEach(ls => { x.fillStyle = s.accent; x.beginPath(); x.arc(L + 10, y + bf * 0.62, 7, 0, 6.2832); x.fill(); x.fillStyle = '#1e1b17'; ls.forEach(l => { x.fillText(l, L + 34, y); y += bf * 1.28; }); y += bf * 0.5; });
    x.fillStyle = '#d4cdbd'; x.fillRect(L, H - footH, MW, 2); x.font = '22px Helvetica, Arial, sans-serif'; x.fillStyle = '#6b6252';
    wrap(x, s.foot, MW).slice(0, 3).forEach((l, i) => x.fillText(l, L, H - footH + 10 + i * 27));
    x.strokeStyle = '#9b8456'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6); return c;
  }
  const CARDS = {
    starlink: {kicker: 'SpaceX & Starlink \u00b7 Scale model', title: 'Starlink V3: 60 Meters Across', sub: 'Next-generation satellites built to ride Starship', color: '#0f1f33', accent: '#7fd0ff',
      stats: [['~60 m', 'wingspan when fully unfolded (about 200 ft)'], ['2 \u00d7 60 m', 'two end to end \u2248 120 m, almost as tall as Starship V3 (~124 m)'], ['1 Tbps', 'designed downlink per satellite, about 10\u00d7 the older V2']],
      bullets: ['Look up: the bright satellite is full size. The outlined one above it shows a second satellite end to end \u2014 together they nearly reach the top of Starship V3 and Super Heavy.',
        'Each V3 weighs about 2,000 kg and folds to roughly 7\u20138 m, so Starship can carry up to about 60 per flight. They are too big for Falcon 9.',
        'Elon Musk\u2019s SpaceX launched the first 26 V3 satellites on Starship Flight 14 (Sept 28, 2026), the first time Starship reached orbit.'],
      foot: 'Scale illustration from public SpaceX statements, not an official drawing. The rocket stands on a 22 m launch mount, so the satellite display stands on a matching platform.'},
    robotaxi: {kicker: 'Tesla', title: 'Robotaxi & Cybercab', sub: 'Rides with an empty driver\u2019s seat are growing fast', color: '#16181c', accent: '#e8c26a',
      stats: [['Dallas', 'Cybercab rides arrived in Nov 2026, joining Austin'], ['10M+', 'autonomous miles driven by the Robotaxi fleet (Dec 2, 2026)'], ['Highways', '\u201ccoming soon\u201d \u2014 Elon Musk, Dec 2, 2026']],
      bullets: ['Cybercab is Tesla\u2019s purpose-built two-seat robotaxi: no steering wheel and no pedals.',
        'The 10M+ miles add up Model Y Robotaxis and Cybercabs across Tesla\u2019s Robotaxi service.',
        'Highway driving has no start date yet \u2014 Tesla and Elon Musk have only said it is coming soon.'],
      foot: 'Public statements from Tesla and Elon Musk on X, Dec 2, 2026. The model on the stand is about 1:3 scale.'},
    blindsight: {kicker: 'Neuralink', title: 'Blindsight: Helping People See', sub: 'A big idea, explained for everyone', color: '#17324a', accent: '#ffd36b',
      stats: [['Camera', 'A tiny camera sees what is in front of you.'], ['Chip', 'A small implant sends gentle signals to the part of the brain that makes pictures.'], ['Sight', 'The brain may see dots of light that can form shapes.']],
      bullets: ['Some people cannot see because their eyes or the nerves from their eyes are hurt. Blindsight aims to skip the eyes and talk straight to the brain\u2019s vision area.',
        'At first the pictures would be simple, like stars in a night sky, and they may get clearer with time. It would not be the same as natural sight.',
        'It is still being tested and is not available yet. Neuralink has FDA Breakthrough Device status (2024), and Elon Musk said on Dec 2, 2026 that the first Blindsight implant is coming soon.'],
      foot: 'Public information from Neuralink and Elon Musk. Experimental device: no human results have been published yet.'},
    orbital: {kicker: 'SpaceX \u00b7 NVIDIA', title: 'Orbital Data Centers', sub: 'AI computers powered by sunlight, flying in orbit', color: '#101c2e', accent: '#76e0b0',
      stats: [['Kyber Galaxy', 'NVIDIA Vera Rubin NVL72 compute, made space-ready with SpaceX'], ['2027', 'planned first launches'], ['Solar + radiators', 'sunlight in, heat radiated out into space']],
      bullets: ['NVIDIA CEO Jensen Huang toured SpaceX\u2019s Starbase in Oct 2025 and hand-delivered a DGX Spark to Elon Musk: \u201cthe smallest supercomputer next to the biggest rocket.\u201d',
        'Elon Musk: \u201cThe most economically compelling place to put compute will be space.\u201d Starship reuse lets SpaceX lift Starmind satellites with super-compute.',
        'Space has constant sunlight and room to grow, and orbital computers can study satellite pictures where they are taken, for example to spot wildfires early.'],
      foot: 'Sources: NVIDIA newsroom (Dec 1, 2026) and public statements by Elon Musk and Jensen Huang. Plans may change.'}
  };
  function label(lines, w, h, o) { o = o || {}; const px = 160, c = cnv(Math.round(w * px), Math.round(h * px)), x = c.getContext('2d');
    x.fillStyle = o.bg || '#0f1f33'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = o.line || '#7fd0ff'; x.lineWidth = 6; x.strokeRect(3, 3, c.width - 6, c.height - 6);
    x.textAlign = 'center'; x.textBaseline = 'middle'; const n = lines.length; lines.forEach((l, i) => { let f = (l.size || 0.45) * px; x.font = (l.bold === false ? '' : '700 ') + f + 'px Helvetica, Arial, sans-serif';
      while (x.measureText(l.t).width > c.width * 0.94 && f > 8) { f -= 2; x.font = (l.bold === false ? '' : '700 ') + f + 'px Helvetica, Arial, sans-serif'; } x.fillStyle = l.color || '#fff'; x.fillText(l.t, c.width / 2, c.height * (i + 0.5) / n); });
    return c; }
  function plane(g, w, h, map, x, y, z, ry, side) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(map, side)); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m; }

  /* ---------- 1. Starlink V3 scale model ---------- */
  function solarTex() { const c = cnv(256, 1024), x = c.getContext('2d'); x.fillStyle = '#0b1a3a'; x.fillRect(0, 0, 256, 1024);
    const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, '#16336b'); g.addColorStop(0.5, '#1d4a94'); g.addColorStop(1, '#16336b'); x.fillStyle = g;
    for (let r = 0; r < 24; r++) for (let k = 0; k < 4; k++) x.fillRect(6 + k * 62, 6 + r * 42.4, 56, 36);
    x.strokeStyle = 'rgba(190,215,255,0.35)'; x.lineWidth = 1.5; for (let r = 0; r < 24; r++) for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(6 + k * 62 + 28, 6 + r * 42.4); x.lineTo(6 + k * 62 + 28, 42 + r * 42.4); x.stroke(); }
    return texOf(c); }
  function antTex() { const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#d9dde2'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#8b939c'; x.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 256); x.stroke(); x.beginPath(); x.moveTo(0, i * 16); x.lineTo(256, i * 16); x.stroke(); } return texOf(c); }
  function buildStarlink(tower) {
    const g = new THREE.Group(); g.name = 'elon-starlink-v3'; g.position.set(SX, 0, SZ);
    const ST = lam(0x9aa0a6), STD = lam(0x4b5157), CON = lam(0xb9b4aa);
    // platform: footing, 4 legs, braces, deck (top = rocket mount height)
    box(g, 14, 0.6, 14, 0, 0.3, 0, CON);
    for (const sx of [-5.5, 5.5]) for (const sz of [-5.5, 5.5]) box(g, 1.1, DECK - 1, 1.1, sx, 0.6 + (DECK - 1) / 2 - 0.1, sz, ST);
    for (const y of [7, 14]) { box(g, 11, 0.45, 0.45, 0, y, -5.5, STD); box(g, 11, 0.45, 0.45, 0, y, 5.5, STD); box(g, 0.45, 0.45, 11, -5.5, y, 0, STD); box(g, 0.45, 0.45, 11, 5.5, y, 0, STD); }
    box(g, 13, 1, 13, 0, DECK - 0.5, 0, STD); box(g, 13.2, 0.18, 13.2, 0, DECK + 0.05, 0, lam(0xc9a24a));
    // mast the satellites hang on, up to the top of Starship V3 (rocket base + 124 m)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 124, 8), ST); mast.position.set(0, DECK + 62, -1.7); g.add(mast);
    // the satellite: span axis vertical. base y0, bus 7.5 m, two 26.25 m arrays
    const y0 = DECK + 0.5, A = 26.25, B = 7.5, AW = 8.5, st = solarTex(), at = antTex();
    const sat = new THREE.Group(); sat.name = 'starlink-v3'; g.add(sat);
    const wing = (yc) => { const m = new THREE.Mesh(new THREE.BoxGeometry(AW, A, 0.14), [lam(0x2a3140), lam(0x2a3140), lam(0x2a3140), lam(0x2a3140), basic(st), lam(0x10151f)]); m.position.set(0, yc, 0); sat.add(m); };
    wing(y0 + A / 2); wing(y0 + A + B + A / 2);
    box(sat, AW + 0.5, B, 2.4, 0, y0 + A + B / 2, 0, lam(0xcfd3d8));
    plane(sat, AW - 0.4, B - 0.6, at, 0, y0 + A + B / 2, 1.22, 0);               // flat phased-array face
    box(sat, 0.5, 0.5, 0.5, 0, y0 + A + 1.1, 1.5, bas(0xe8c26a));                     // lasers / star-tracker blocks
    box(sat, 0.5, 0.5, 0.5, 0, y0 + A + B - 1.1, 1.5, bas(0xe8c26a));
    for (const yy of [y0 + A + 0.4, y0 + A + B - 0.4]) box(sat, AW + 0.4, 0.3, 0.3, 0, yy, 0, STD);
    // ghost second satellite end to end above (translucent + outline)
    const gh = new THREE.Group(); gh.name = 'starlink-v3-ghost'; g.add(gh); const gy = y0 + 60;
    const parts = [[AW, A, 0.14, gy + A / 2], [AW + 0.5, B, 2.4, gy + A + B / 2], [AW, A, 0.14, gy + A + B + A / 2]];
    parts.forEach(p => { const geo = new THREE.BoxGeometry(p[0], p[1], p[2]); const f = new THREE.Mesh(geo, bas(0x7fd0ff, {transparent: true, opacity: 0.14, depthWrite: false})); f.position.set(0, p[3], 0); gh.add(f);
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({color: 0x9fe0ff, toneMapped: false})); l.position.copy(f.position); gh.add(l); });
    // dimension lines (right: one satellite 60 m, left: two = 120 m) and the Starship height marker
    const dim = (x, ya, yb, txt, col) => { box(g, 0.4, yb - ya, 0.4, x, (ya + yb) / 2, 0.5, bas(col)); box(g, 3, 0.4, 0.4, x, ya, 0.5, bas(col)); box(g, 3, 0.4, 0.4, x, yb, 0.5, bas(col));
      const lw = 17, lh = 4.6, p = plane(g, lw, lh, texOf(label([{t: txt[0], size: 0.55}, {t: txt[1], size: 0.3, bold: false, color: '#cfe8ff'}], lw, lh)), x + (x > 0 ? 10.3 : -10.3), (ya + yb) / 2, 0.6, 0, THREE.DoubleSide); return p; };
    dim(9.6, y0, y0 + 60, ['60 m', 'one Starlink V3'], 0xffd36b);
    dim(-9.6, y0, y0 + 120, ['120 m', 'two end to end'], 0x7fd0ff);
    const top = DECK + 124; box(g, 26, 0.45, 0.45, 0, top, 0.5, bas(0xff6a5a)); const tp = plane(g, 22, 4.4, texOf(label([{t: 'STARSHIP V3 \u2248 124 m', size: 0.5}, {t: 'rocket top, same base level', size: 0.28, bold: false, color: '#ffd0c8'}], 22, 4.4, {bg: '#3a1512', line: '#ff6a5a'})), 0, top + 3, 0.6, 0, THREE.DoubleSide);
    // plaque on the plaza apron, facing the viewing deck
    const pg = new THREE.Group(); pg.name = 'starlink-plaque'; pg.position.set(SX, 0, SZ + 18); g.add(pg); pg.position.set(0, 0, 18);
    for (const sx of [-2.1, 2.1]) box(pg, 0.16, 2.2, 0.16, sx, 1.1, -0.2, STD);
    box(pg, 5.2, 0.5, 0.9, 0, 0.25, -0.1, CON);
    const pm = plane(pg, 4.8, 3.2, texOf(card(CARDS.starlink)), 0, 3.0, 0, 0); box(pg, 4.96, 3.36, 0.06, 0, 3.0, -0.05, lam(0x23272b));
    tower.add(mark(g)); starG = g; return g;
  }

  /* ---------- 2-4. Tech Spotlight in the museum foyer ---------- */
  function cybercab() {
    const g = new THREE.Group(), body = lam(0xeeeff1), dark = lam(0x1a1d22), glass = lam(0x233245, {emissive: 0x0a1018});
    box(g, 1.4, 0.2, 0.6, 0, 0.26, 0, body); const cab = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10), body); cab.scale.set(0.92, 0.36, 0.58); cab.position.set(0.02, 0.4, 0); g.add(cab);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10), glass); gl.scale.set(0.84, 0.3, 0.6); gl.position.set(0.02, 0.43, 0); g.add(gl);
    box(g, 0.04, 0.05, 0.5, 0.7, 0.28, 0, bas(0xffffff)); box(g, 0.04, 0.05, 0.5, -0.7, 0.3, 0, bas(0xff3b30));
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.3, 0.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14), dark); w.rotation.x = Math.PI / 2; w.position.set(sx, 0.15, sz); g.add(w); }
    return g; }
  function eye() {
    const g = new THREE.Group(); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), lam(0xfafafa, {emissive: 0x303030})); g.add(ball);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), bas(0x3a8bd6)); iris.position.z = 0.335; g.add(iris);
    const pup = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), bas(0x0b0b10)); pup.position.z = 0.337; g.add(pup);
    const hi = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), bas(0xffffff)); hi.position.set(0.05, 0.05, 0.339); g.add(hi);
    const ring = new THREE.Group(); g.add(ring); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), bas(i % 2 ? 0xffd36b : 0xfff2b0)); d.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.1); ring.add(d); }
    anim.push(t => { ring.rotation.z = t * 0.4; ball.rotation.y = Math.sin(t * 0.7) * 0.3; iris.position.x = pup.position.x = Math.sin(t * 0.7) * 0.05; hi.position.x = 0.05 + Math.sin(t * 0.7) * 0.05; }); return g; }
  function earthTex() { const c = cnv(256, 128), x = c.getContext('2d'); x.fillStyle = '#1f5fae'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#4c9a52';
    [[40, 40, 26, 18], [80, 85, 14, 20], [140, 45, 22, 14], [180, 60, 20, 22], [215, 36, 18, 12], [120, 88, 10, 8]].forEach(b => { x.beginPath(); x.ellipse(b[0], b[1], b[2], b[3], 0, 0, 6.2832); x.fill(); }); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(0, 0, 256, 8); x.fillRect(0, 120, 256, 8); return texOf(c); }
  function orbital() {
    const g = new THREE.Group(); const earth = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), basic(earthTex())); g.add(earth);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.006, 6, 48), bas(0x76e0b0)); ring.rotation.x = Math.PI / 2 + 0.3; g.add(ring);
    const sat = new THREE.Group(); const body = lam(0xd5d9de); box(sat, 0.14, 0.1, 0.1, 0, 0, 0, body); box(sat, 0.012, 0.1, 0.2, -0.17, 0, 0, bas(0x2a56a6)); box(sat, 0.012, 0.1, 0.2, 0.17, 0, 0, bas(0x2a56a6)); box(sat, 0.012, 0.1, 0.04, -0.17, 0, 0, bas(0x2a56a6));
    box(sat, 0.1, 0.012, 0.1, 0, 0.07, 0, bas(0xff9a5a)); g.add(sat);
    anim.push(t => { earth.rotation.y = t * 0.3; const a = t * 0.8; sat.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58 * Math.sin(0.3) * -1, Math.sin(a) * 0.58 * Math.cos(0.3)); sat.rotation.y = -a; }); return g; }
  function buildMuseum(pav) {
    const g = new THREE.Group(); g.name = 'elon-tech-spotlight'; const STD = lam(0x3c4148), WHT = lam(0xf1f1ee), GOLD = lam(0xc9a24a);
    const T = {x: 9, z: -21};   // where visitors enter: panels face this point
    const defs = [['robotaxi', 13.6, -7.4, cybercab(), 0.5], ['blindsight', 9, -6.4, eye(), 1.05], ['orbital', 4.4, -7.4, orbital(), 1.05]];
    const spots = {};
    defs.forEach(([k, px, pz, model, my]) => {
      const dx = T.x - px, dz = T.z - pz, ry = Math.atan2(dx, dz), L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      const p = new THREE.Group(); p.position.set(px, 0, pz); p.rotation.y = ry; g.add(p);
      for (const sx of [-1.4, 1.4]) box(p, 0.12, 1.7, 0.12, sx, 0.85, -0.12, STD);
      box(p, 3.7, 0.12, 0.7, 0, 0.06, -0.12, STD);
      plane(p, 3.4, 2.267, texOf(card(CARDS[k])), 0, 2.9, 0, 0); box(p, 3.52, 2.39, 0.06, 0, 2.9, -0.05, lam(0x23272b));
      const pl = new THREE.Group(); pl.position.set(0, 0, 2.5); p.add(pl);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.74, 24), WHT); base.position.y = 0.37; pl.add(base);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 24), GOLD); rim.position.y = 0.76; pl.add(rim);
      model.position.y = my - 0.0 + 0.0; if (k === 'robotaxi') { const tt = new THREE.Group(); tt.position.y = 0.78; tt.add(model); model.position.y = 0; tt.scale.setScalar(1.05); pl.add(tt); anim.push(t => { tt.rotation.y = t * 0.35; }); }
      else { model.position.y = my; pl.add(model); if (k === 'orbital') model.position.y = 1.15; if (k === 'blindsight') model.position.y = 1.2; }
      const sx = px + ux * 4.4, sz = pz + uz * 4.4; spots[k] = [sx, sz, Math.atan2(-(px - sx), -(pz - sz)) * 180 / Math.PI];
    });
    const hdr = plane(g, 10.4, 0.85, texOf(label([{t: 'TECH SPOTLIGHT', size: 0.4}, {t: 'Robotaxi \u00b7 Blindsight \u00b7 Orbital Data Centers \u00b7 Tesla, Neuralink & SpaceX', size: 0.2, bold: false, color: '#e9cf8a'}], 10.4, 0.85, {bg: '#15202b', line: '#c9a24a'})), 9, 4.75, -6.25, Math.atan2(T.x - 9, T.z + 6.25));
    pav.add(mark(g)); museG = g; g.userData.spots = spots; return g;
  }

  /* ---------- spots, menu, arrival ---------- */
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  function tp(o, x, y, z, yaw, pitch, msg) { const J = window.FP_JURVSPACE; if (!J) return; const go = () => { try { const ox = o === 't' ? J.tower.x : J.pavilion.x, oz = o === 't' ? J.tower.z : J.pavilion.z, oy = o === 't' ? J.gt() : J.gp();
      W3D.teleportTo(ox + x, oy + y + 0.05, oz + z, yaw); const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls']; if (lc && pitch != null) lc.pitchObject.rotation.x = pitch * Math.PI / 180; } catch (e) {} };
    const d = LATE ? 4800 : 0; setTimeout(go, d + 60); setTimeout(go, d + 1600); setTimeout(() => { go(); if (msg) hud(msg); }, d + 3000); }
  function ensure(cb) { if (starG && museG) return cb(); LATE = true; FORCE = true; if (W3D.spots && W3D.spots['starship-catch']) { try { W3D.spots['starship-catch'](); } catch (e) {} } const t = n => { tryBuild(); if (starG && museG) return cb(); if (n < 60) setTimeout(() => t(n + 1), 500); }; t(0); }
  const SPOTS = {
    'starlink-v3': () => ensure(() => tp('t', SX - 10, 0, SZ + 24, -22, 30, 'Starlink V3 scale model: about 60 m across; two end to end nearly match Starship V3')),
    'tech-spotlight': () => ensure(() => tp('p', 9, 0, -12.4, 180, 3, 'Tech Spotlight: Robotaxi & Cybercab, Neuralink Blindsight, Orbital Data Centers')),
    'robotaxi': () => ensure(() => { const s = museG.userData.spots.robotaxi; tp('p', s[0], 0, s[1], s[2], 0, 'Tesla Robotaxi & Cybercab'); }),
    'blindsight': () => ensure(() => { const s = museG.userData.spots.blindsight; tp('p', s[0], 0, s[1], s[2], 0, 'Neuralink Blindsight: Helping People See'); }),
    'orbital-compute': () => ensure(() => { const s = museG.userData.spots.orbital; tp('p', s[0], 0, s[1], s[2], 0, 'Orbital Data Centers: SpaceX and NVIDIA'); })
  };
  const ALIAS = {'starlink': 'starlink-v3', 'starlink-v3': 'starlink-v3', 'starlink-scale': 'starlink-v3', 'tech-spotlight': 'tech-spotlight', 'tech-displays': 'tech-spotlight', 'robotaxi': 'robotaxi', 'cybercab': 'robotaxi',
    'blindsight': 'blindsight', 'neuralink': 'blindsight', 'orbital-compute': 'orbital-compute', 'orbital-data-centers': 'orbital-compute', 'space-compute': 'orbital-compute'};
  let FORCE = false;
  function tryBuild() {
    if (!W3D.root || typeof THREE === 'undefined') return;
    if (!FORCE) { const J = window.FP_JURVSPACE, sc = document.querySelector('a-scene'), cm = sc && sc.camera; if (!J || !cm) return; const cp = cm.getWorldPosition(new THREE.Vector3()); if (Math.min(Math.hypot(cp.x - J.tower.x, cp.z - J.tower.z), Math.hypot(cp.x - J.pavilion.x, cp.z - J.pavilion.z)) > 3000) return; }   /* Dec 6 2026: only near */
    try {
      if (!starG) { const t = W3D.root.getObjectByName('jurv-starship-catch'); if (t) buildStarlink(t); }
      if (!museG) { const p = W3D.root.getObjectByName('jurv-frontier-pavilion'); if (p) buildMuseum(p); }
    } catch (e) { console.warn('elontech build', e && e.stack || e); }
    if (starG && museG && !stats.tris) { let tr = 0, mc = 0; [starG, museG].forEach(r => r.traverse(o => { if (o.isMesh || o.isLineSegments) { mc++; const gg = o.geometry; tr += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } })); stats.tris = Math.round(tr); stats.meshes = mc; console.log('elontech built', stats.tris, 'tris', mc, 'meshes'); }
  }
  (function boot() {
    const sc = document.querySelector('a-scene'); if (!sc || !W3D.spots) return setTimeout(boot, 300);
    for (const k of Object.keys(SPOTS)) W3D.spots[k] = SPOTS[k];
    const m = window.FP_FRONTIER_MENU; if (Array.isArray(m)) { if (!m.some(e => e[0] === 'starlink-v3')) m.push(['starlink-v3', 'Starlink V3 Scale Model']); if (!m.some(e => e[0] === 'tech-spotlight')) m.push(['tech-spotlight', 'Tech Spotlight: Robotaxi, Blindsight, Orbital Compute']); }
    setInterval(() => { if (!(starG && museG)) tryBuild(); }, 700);
    const t0 = performance.now(); setInterval(() => { if (!starG && !museG) return; const t = (performance.now() - t0) / 1000; for (const f of anim) f(t); }, 50);
    const sp = ALIAS[(QS.get('spot') || '').toLowerCase()];
    if (sp) { const t = n => { if (n > 600) return; const ok = window.W3D_READY && W3D.root && !(W3D.arrival && W3D.arrival.active); if (!ok) return setTimeout(() => t(n + 1), 300); setTimeout(() => SPOTS[sp](), 1200); }; t(0); }
  })();
  window.FP_ELONTECH = {stats: () => Object.assign({built: !!(starG && museG)}, stats), spots: Object.keys(SPOTS), starlink: () => starG, museum: () => museG};
})();
