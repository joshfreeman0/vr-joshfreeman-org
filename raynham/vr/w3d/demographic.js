/* Demographic Futures & Family Program pavilion complex (Dec 1 2026: "The birthrate collapse of the western world that has to be fixed.
   Make a program to fix it" ... "a system to deal with the liberation of women" ... "a policing policy network for it. Court system and legal
   network" ... "movies shows and music ... music videos" ... "agencies that deal with it" ... "Relationship insurance").
   - Open field north of the Mars launch complex / Planetary Intelligence deck (complex centre x 500 z 1130; paved platform x 458-542,
     z 1078-1160; ~110 m from the Mars complex, ~150 m west of the Forge River, clear of the lake, roads and every protected landmark).
   - Wings around a central plaza (directory pylon): Family & Economic Policy Hall (economics, women's autonomy, relationship insurance),
     Biotech & Neonatal Research Wing, Civic Agencies / Courts / Policing Policy Rotunda (3-D governance network table + board), Media &
     Culture Studio (movies + TV) and the Studio Stage (music + music videos).
   - Content: /raynham/vr/civic/demographic-futures/data.json (same file as the web page /raynham/vr/civic/demographic-futures/). Public statistics are cited;
     agencies, courts and insurance are labelled as proposed models; full-term artificial wombs are labelled as NOT existing.
   - Spots: ?spot=demographic-futures, relationship-insurance, family-courts, family-media (+ family-biotech, family-program).
   Dec 2 2026 (the owner t1226u-t1228u): the former Agencies / Courts / Policing rotunda is now the Schools, Dinosaurs & Hockomock Swamp
     Learning Rotunda (field trips for Raynham / Bridgewater-Raynham / Taunton / New England classes, Argentinosaurus scale + jump to
     ?spot=dinosaur, Hockomock Swamp ecology). No network table / floating labels any more; opaque map table + jump lectern; its board is
     1024 px on Quest. Spots: schools-dinosaurs, school-field-trips, prehistoric-scale, hockomock-learning (old family-courts links land here).
   Dec 2 2026 evening (the owner t1255u, t1259u): warm muted fieldstone / sandstone (no bright white), night-dimmed boards and signs, and building title signs
     moved clear of the roof fascia / rotunda entablature so a cornice line no longer cuts through every title.
   Quest-lean: ~60 meshes / ~25k tris; boards are canvas textures (1280 px Quest, 1600 px desktop) redrawn only on change; built within 700 m. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE || /OculusBrowser|Quest/i.test(navigator.userAgent);
  const C = {x: 9400, z: -2190};   // Dec 2 2026 (the owner t1246u): moved from the Mars launch field to the Museum & Civic Campus by the Bridgewater prison
  const PLAT = {x0: -42, x1: 42, z0: -52, z1: 30, h: 0.18};
  const BD = {w: 7.2, h: 4.05, bottom: 0.75};
  const CW0 = LITE ? 1280 : 1600, CWR = LITE ? 1024 : 1600; let CW = CW0, CH = Math.round(CW * 9 / 16), S = CW / 1600;   // CW / CH / S follow the board being drawn
  const WEB = '/raynham/vr/civic/demographic-futures/';
  W3D.keepOut = (W3D.keepOut || []).concat([{x: C.x, z: C.z - 11, r: 46, name: 'the Demographic Futures pavilions'}]);
  const st = W3D.demographic = {ready: false, boards: {}, sel: null};
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const inVR = () => { const s = document.querySelector('a-scene'); return !!(s && s.is && s.is('vr-mode')); };
  const camPos = (() => { const v = new THREE.Vector3(); return () => { const s = document.querySelector('a-scene'); if (s && s.camera) { s.camera.getWorldPosition(v); return v; } return null; }; })();
  const gAt = (x, z, y) => { try { const g = W3D.groundAt ? W3D.groundAt(x, z, y === undefined ? 200 : y) : W3D.terrainH(x, z); return isFinite(g) ? g : W3D.terrainH(x, z); } catch (e) { return 0; } };
  let D = null;

  /* ---------- wings (local coords; each faces the plaza centre) ---------- */
  const WINGS = [
    {id: 'hall', name: 'Family & Economic Policy Hall', sub: 'Economics \u00B7 Women\u2019s Autonomy \u00B7 Relationship Insurance', x: -33, z: -4, col: 0xffd27a, hex: '#ffd27a'},
    {id: 'bio', name: 'Biotech & Neonatal Research Wing', sub: 'Neonatal rescue \u00B7 Fertility & maternal care \u00B7 Long-term horizon', x: -22, z: -30, col: 0x8fe3c8, hex: '#8fe3c8'},
    {id: 'rot', name: 'Schools, Dinosaurs & Hockomock Swamp', sub: 'Field trips \u00B7 Prehistoric scale \u00B7 Wetland science', x: 0, z: -38, col: 0x9be37a, hex: '#9be37a', round: true},
    {id: 'studio', name: 'Media & Culture Studio', sub: 'Movies \u00B7 TV series \u00B7 Funding', x: 22, z: -30, col: 0xff9a7a, hex: '#ff9a7a'},
    {id: 'stage', name: 'Studio Stage: Music & Music Videos', sub: 'Original music \u00B7 Music-video treatments', x: 33, z: -4, col: 0xf6a8c8, hex: '#f6a8c8'}];
  WINGS.forEach(w => { w.ang = Math.atan2(-w.x, -w.z); });
  const PYLON = {x: 0, z: -2, ang: 0}, TZ = 3.5, ROT = {R: 11, H: 8.2, bs: 1.2, by: 1.7};   // rotunda: table centre (local z), radius, height, board scale + base

  /* ---------- canvas helpers ---------- */
  const font = (px, w) => (w || '') + ' ' + Math.round(px * S) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function wrap(cx, t, x, y, mw, lh, maxL) { const words = String(t || '').replace(/\s+/g, ' ').trim().split(' '); let line = '', n = 0;
    for (let i = 0; i < words.length; i++) { const test = line ? line + ' ' + words[i] : words[i];
      if (cx.measureText(test).width > mw && line) { if (n === maxL - 1) { let l = line; while (cx.measureText(l + ' \u2026').width > mw && l.length) l = l.slice(0, -1); cx.fillText(l + ' \u2026', x, y + n * lh); return n + 1; }
        cx.fillText(line, x, y + n * lh); n++; line = words[i]; } else line = test; }
    if (line) { cx.fillText(line, x, y + n * lh); n++; } return n; }
  function rr(cx, x, y, w, h, r, fill, stroke) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
    if (fill) { cx.fillStyle = fill; cx.fill(); } if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = 3 * S; cx.stroke(); } }
  const P = v => v * S;   // design units (1600 x 900) -> canvas px

  /* ---------- board pages (built from data.json) ---------- */
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  function pagesFor(id) { const pl = k => D.pillars.find(p => p.id === k);
    const cardPages = (title, sub, items, n, col) => chunk(items, n).map(c => ({type: 'cards', title, sub, cards: c, col}));
    if (id === 'plaza') return {web: '', tabs: [
      {id: 'welcome', l: 'Welcome', pages: [{type: 'welcome', title: D.title, sub: D.tagline}]},
      {id: 'numbers', l: 'The numbers', pages: [{type: 'stats', title: 'The numbers', sub: 'Births per woman (total fertility rate) and maternal health: latest official data'}]},
      {id: 'pillars', l: 'Program', pages: [{type: 'cards', title: 'Four pillars, oversight and culture', sub: 'Every benefit is voluntary; every agency is checked by courts, ombudsmen and the public',
        cards: D.pillars.map(p => ({h: p.title, b: p.lead, c: p.color})), col: '#ffd27a'}]}]};
    if (id === 'hall') { const e = pl('economic'), a = pl('autonomy'), i = pl('insurance'), I = D.insurance;
      return {web: '#economic', tabs: [
        {id: 'economic', l: 'Economics', pages: cardPages(e.title, e.lead, e.items, 3, e.color)},
        {id: 'autonomy', l: 'Women\u2019s Autonomy', pages: cardPages(a.title, a.lead, a.items, 3, a.color)},
        {id: 'insurance', l: 'Relationship Insurance', pages: [{type: 'cards', title: i.title, sub: i.lead, cards: i.items, col: i.color},
          {type: 'instable', title: I.name + ': illustrative pricing', sub: 'Voluntary mutual pool: services and child stability, never a cash prize for separating'},
          {type: 'bullets', title: I.name + ': who and safeguards', sub: I.who, bullets: I.safeguards.concat([I.subsidy]), foot: I.basis, col: i.color}]}]}; }
    if (id === 'bio') { const b = pl('biotech');
      return {web: '#biotech', tabs: [
        {id: 'neonatal', l: 'Neonatal rescue', pages: [{type: 'cards', title: 'Neonatal rescue research', sub: b.lead, cards: b.items.slice(0, 2), col: b.color}]},
        {id: 'care', l: 'Fertility & maternal care', pages: [{type: 'cards', title: 'Fertility, IVF and safer pregnancy', sub: 'Help for people who want children and are having trouble, and safer births', cards: b.items.slice(2, 4), col: b.color}]},
        {id: 'horizon', l: 'Long-term horizon', pages: [{type: 'horizon', title: 'Where the science really stands', sub: 'Status labels: preclinical \u2192 in human trials \u2192 approved. Nothing here is a promise.', item: b.items[4]}]}]}; }
    if (id === 'rot') return {url: '/raynham/vr/civic/school-network/', tabs: [
      {id: 'trips', l: 'Field trips', pages: [
        {type: 'cards', title: 'Local schools & STEM field trips', sub: 'Explore science, history and ecology together: on a classroom screen, a laptop or a VR headset', col: '#9be37a', cards: [
          {h: 'Raynham & Bridgewater-Raynham', b: 'Classes from Raynham and the Bridgewater-Raynham Regional School District can visit as a group, right from the classroom.', ex: 'Works in any web browser. A VR headset is optional.'},
          {h: 'Taunton & New England classrooms', b: 'Taunton classes and schools across New England can use Raynham for lessons on dinosaurs, wetlands, rockets and local history.', ex: 'Free to visit. No account or sign-in needed to explore.'},
          {h: 'An easy route for a class visit', b: 'Start here, meet the life-size Argentinosaurus, then explore Hockomock Swamp and the School & Education Network.', ex: 'Use the tabs below: Dinosaurs, Hockomock Swamp, Lesson ideas.'}]}]},
      {id: 'dino', l: 'Dinosaurs', pages: [{type: 'dino', title: 'Dinosaurs & prehistoric scale', sub: 'Argentinosaurus huinculensis, one of the largest land animals ever found, stands life-size in Hockomock Swamp'}]},
      {id: 'swamp', l: 'Hockomock Swamp', pages: [{type: 'swamp', title: 'Hockomock Swamp', sub: 'The largest vegetated freshwater wetland system in Massachusetts, just north of Raynham'}]},
      {id: 'lessons', l: 'Lesson ideas', pages: [
        {type: 'cards', title: 'Lesson ideas for teachers', sub: 'Short activities that use the Raynham places as a hands-on 3D classroom', col: '#9be37a', cards: [
          {h: 'Science: measure a giant', b: 'Argentinosaurus was about 115 ft (35 m) long. A school bus is about 40 ft. How many buses fit end to end? Check it at 1:1 scale.', ex: 'Answer: about 3 school buses.'},
          {h: 'History: ice, lakes and people', b: 'After the last Ice Age, Glacial Lake Taunton covered this area. People have lived around the swamp for about 9,000 years.', ex: 'Then ride the Old Colony Railroad (1845) through Raynham and Taunton.'},
          {h: 'Ecology: why wetlands matter', b: 'A swamp works like a giant sponge: it stores rain, slows floods, cleans water and feeds the Town River and the Taunton River.', ex: 'Find the red maples, cattails and Atlantic white cedars.'}]}]}]};
    if (id === 'studio') { const M = D.media, mc = m => ({h: m.t, tag: m.f, b: m.l, ex: m.w ? 'Funding path: ' + m.w : ''});
      return {web: '#media', tabs: [
        {id: 'movies', l: 'Movies', pages: [{type: 'cards', title: 'Film slate', sub: M.note, cards: M.movies.map(mc), col: '#ff9a7a'}]},
        {id: 'tv', l: 'TV series', pages: [{type: 'cards', title: 'Television slate', sub: M.note, cards: M.tv.map(mc), col: '#ffb27a'}]},
        {id: 'funding', l: 'Funding & studios', pages: cardPages('Funding & studio structure', 'Arm\u2019s-length money, disclosed funding, editorial independence', M.funding.map(f => ({h: f.n, b: f.d})), 3, '#ffd27a')}]}; }
    if (id === 'stage') { const M = D.media, mc = m => ({h: m.t, tag: m.f, b: m.l});
      return {web: '#media', tabs: [
        {id: 'music', l: 'Original music', pages: [{type: 'cards', title: 'Original music', sub: M.note, cards: M.music.map(mc), col: '#f6a8c8'}]},
        {id: 'videos', l: 'Music videos', pages: [{type: 'cards', title: 'Music-video treatments', sub: 'Shot in real New England towns with real families and crews; no generated imagery', cards: M.videos.map(mc), col: '#f6a8c8'}]}]}; }
    return {tabs: []}; }

  /* ---------- board drawing ---------- */
  const BV = {v0: 0.915, v1: 0.978};
  function stripFor(B) { const T = B.def.tabs, n = T.length, out = []; const tabW = Math.min(0.2, 0.62 / n); let u = 0.012;
    T.forEach(t => { out.push({id: 'tab:' + t.id, l: t.l, u0: u, u1: u + tabW - 0.008}); u += tabW; });
    out.push({id: 'prev', l: '\u25C0 Prev', u0: 0.655, u1: 0.745}, {id: 'next', l: 'Next \u25B6', u0: 0.752, u1: 0.842}, {id: 'web', l: 'Web page', u0: 0.856, u1: 0.988}); return out; }
  function header(B, pg) { const cx = B.cx, W = CW, H = CH, w = B.wing; cx.fillStyle = '#081320'; cx.fillRect(0, 0, W, H); cx.fillStyle = w.hex; cx.fillRect(0, 0, W, P(6)); cx.fillRect(0, H - P(5), W, P(5));
    cx.textBaseline = 'top'; cx.textAlign = 'left'; cx.fillStyle = w.hex; cx.font = font(17, 'bold'); cx.fillText((B.id === 'rot' ? 'RAYNHAM \u00B7 LEARNING ROTUNDA \u00B7 ' : 'RAYNHAM \u00B7 DEMOGRAPHIC FUTURES & FAMILY PROGRAM \u00B7 ') + w.name.toUpperCase(), P(32), P(20), W - P(64));
    cx.fillStyle = '#f1f6fb'; cx.font = font(40, 'bold'); cx.fillText(pg.title, P(32), P(44), W - P(260)); cx.fillStyle = '#a9c0d4'; cx.font = font(18); wrap(cx, pg.sub, P(32), P(96), W - P(240), P(22), 2);
    const tab = B.def.tabs[B.tab]; cx.textAlign = 'right'; cx.fillStyle = '#7f96aa'; cx.font = font(17); cx.fillText('Page ' + (B.page + 1) + ' / ' + tab.pages.length, W - P(32), P(52)); cx.textAlign = 'left'; }
  function strip(B) { const cx = B.cx, y0 = BV.v0 * CH, h = (BV.v1 - BV.v0) * CH, cur = 'tab:' + B.def.tabs[B.tab].id;
    for (const b of B.strip) { const on = b.id === cur, x = b.u0 * CW, w = (b.u1 - b.u0) * CW; rr(cx, x, y0, w, h, P(10), on ? B.wing.hex : '#13283c', on ? null : '#2a4a66');
      cx.fillStyle = on ? '#111' : '#dcecf8'; cx.font = font(18, 'bold'); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(b.l, x + w / 2, y0 + h / 2, w - P(12)); }
    cx.textAlign = 'left'; cx.textBaseline = 'top'; }
  const TOP = 150, BOT = 815;
  function drawCards(B, pg) { const cx = B.cx, n = pg.cards.length, cols = n === 4 ? 2 : Math.min(3, n), rows = Math.ceil(n / cols), gap = 18, x0 = 32, wAll = 1600 - 64;
    const cw = (wAll - gap * (cols - 1)) / cols, ch = (BOT - TOP - gap * (rows - 1)) / rows;
    pg.cards.forEach((c, i) => { const col = i % cols, row = Math.floor(i / cols), x = x0 + col * (cw + gap), y = TOP + row * (ch + gap);
      rr(cx, P(x), P(y), P(cw), P(ch), P(14), '#0f2133'); cx.fillStyle = c.c || pg.col || B.wing.hex; cx.fillRect(P(x), P(y + 14), P(5), P(ch - 28));
      const one = rows === 1, TL = one ? 36 : 30; cx.fillStyle = c.c || pg.col || '#ffd27a'; cx.font = font(one ? 30 : 24, 'bold'); let yy = y + 18; const nh = wrap(cx, c.h, P(x + 22), P(yy), P(cw - 40), P(TL), 2); yy += nh * TL + 6;
      if (c.tag) { cx.fillStyle = '#9fb7cb'; cx.font = font(one ? 20 : 17, 'italic'); cx.fillText(c.tag, P(x + 22), P(yy), P(cw - 40)); yy += one ? 32 : 26; }
      const exLh = one ? 26 : 21, exL = c.ex ? Math.min(one ? 8 : 3, Math.ceil(c.ex.length / (one ? 38 : 60) * (3 / cols) * (cols === 2 ? 1.5 : 1))) : 0, bodyLh = one ? 33 : 26, bodyMax = Math.max(2, Math.floor((y + ch - yy - 16 - (exL ? exL * exLh + 22 : 0)) / bodyLh));
      cx.fillStyle = c.warn ? '#ffcf8a' : '#e3edf6'; cx.font = font(one ? 25 : 20, c.warn ? 'bold' : ''); const nb = wrap(cx, c.b, P(x + 22), P(yy), P(cw - 40), P(bodyLh), bodyMax); yy += nb * bodyLh + 10;
      if (c.ex) { cx.strokeStyle = '#2b4760'; cx.lineWidth = P(1.5); cx.setLineDash([P(6), P(5)]); cx.beginPath(); cx.moveTo(P(x + 22), P(yy)); cx.lineTo(P(x + cw - 18), P(yy)); cx.stroke(); cx.setLineDash([]);
        cx.fillStyle = '#9fb7cb'; cx.font = font(one ? 20 : 16); wrap(cx, c.ex, P(x + 22), P(yy + 8), P(cw - 40), P(exLh), Math.max(1, Math.floor((y + ch - yy - 14) / exLh))); } }); }
  function drawBullets(B, pg) { const cx = B.cx; rr(cx, P(32), P(TOP), P(1536), P(BOT - TOP), P(14), '#0f2133'); let y = TOP + 26;
    for (const b of pg.bullets) { cx.fillStyle = pg.col || B.wing.hex; cx.fillRect(P(60), P(y + 9), P(10), P(10)); cx.fillStyle = '#e3edf6'; cx.font = font(22); y += wrap(cx, b, P(86), P(y), P(1440), P(29), 2) * 29 + 16; }
    if (pg.foot) { cx.fillStyle = '#9fb7cb'; cx.font = font(16, 'italic'); wrap(cx, pg.foot, P(60), P(Math.max(y + 6, BOT - 78)), P(1480), P(21), 3); } }
  function drawStats(B) { const cx = B.cx, L = D.stats, cols = 3, gap = 18, cw = (1536 - gap * 2) / 3, ch = (BOT - TOP - gap) / 2;
    L.slice(0, 6).forEach((s, i) => { const x = 32 + (i % cols) * (cw + gap), y = TOP + Math.floor(i / cols) * (ch + gap); rr(cx, P(x), P(y), P(cw), P(ch), P(14), '#0f2133');
      cx.fillStyle = '#ffd27a'; cx.font = font(62, 'bold'); cx.fillText(s.v, P(x + 24), P(y + 18)); cx.fillStyle = '#f1f6fb'; cx.font = font(22, 'bold'); cx.fillText(s.k, P(x + 24), P(y + 96), P(cw - 44));
      cx.fillStyle = '#c9d8e5'; cx.font = font(18); const n = wrap(cx, s.n, P(x + 24), P(y + 130), P(cw - 44), P(23), 3); cx.fillStyle = '#8aa2b6'; cx.font = font(15, 'italic'); wrap(cx, s.src, P(x + 24), P(y + 136 + n * 23), P(cw - 44), P(19), 2); }); }
  const GO = [{id: 'go:hall', w: 'hall'}, {id: 'go:bio', w: 'bio'}, {id: 'go:rot', w: 'rot'}, {id: 'go:studio', w: 'studio'}, {id: 'go:stage', w: 'stage'}];
  GO.forEach((g, i) => { g.u0 = 0.54; g.u1 = 0.98; g.v0 = (TOP + 64 + i * 112) / 900; g.v1 = g.v0 + 96 / 900; g.tab = 'welcome'; });
  function drawWelcome(B) { const cx = B.cx; rr(cx, P(32), P(TOP), P(800), P(BOT - TOP), P(14), '#0f2133'); cx.fillStyle = '#ffd27a'; cx.font = font(26, 'bold'); cx.fillText('Principles', P(56), P(TOP + 18));
    let y = TOP + 64; for (const p of D.principles) { const [h, ...r] = p.split(':'); cx.fillStyle = '#ffd27a'; cx.fillRect(P(58), P(y + 9), P(10), P(10)); cx.fillStyle = '#f1f6fb'; cx.font = font(21, 'bold'); cx.fillText(h, P(82), P(y));
      cx.fillStyle = '#d2e0ec'; cx.font = font(19); y += 28 + wrap(cx, r.join(':').trim(), P(82), P(y + 28), P(720), P(25), 3) * 25 + 18; }
    cx.fillStyle = '#8aa2b6'; cx.font = font(15, 'italic'); wrap(cx, D.status, P(56), P(BOT - 72), P(752), P(20), 3);
    cx.fillStyle = '#ffd27a'; cx.font = font(26, 'bold'); cx.fillText('Visit the wings', P(870), P(TOP + 18));
    GO.forEach(g => { const w = WINGS.find(q => q.id === g.w), x = g.u0 * 1600, y2 = g.v0 * 900, ww = (g.u1 - g.u0) * 1600, hh = (g.v1 - g.v0) * 900; rr(cx, P(x), P(y2), P(ww), P(hh), P(12), '#11283d', w.hex);
      cx.fillStyle = w.hex; cx.font = font(23, 'bold'); cx.fillText(w.name, P(x + 22), P(y2 + 16), P(ww - 120)); cx.fillStyle = '#c9d8e5'; cx.font = font(17); cx.fillText(w.sub, P(x + 22), P(y2 + 52), P(ww - 120));
      cx.fillStyle = w.hex; cx.font = font(22, 'bold'); cx.textAlign = 'right'; cx.fillText('Go \u25B6', P(x + ww - 22), P(y2 + 34)); cx.textAlign = 'left'; }); }
  function drawInsTable(B) { const cx = B.cx, I = D.insurance; rr(cx, P(32), P(TOP), P(1080), P(BOT - TOP), P(14), '#0f2133');
    const cols = [[56, 'Benefit'], [330, 'What it pays'], [790, 'Planning assumption'], [1090, 'Cost / yr']]; cx.font = font(17, 'bold'); cx.fillStyle = '#9fd0ff';
    cols.forEach(([x, t], i) => { cx.textAlign = i === 3 ? 'right' : 'left'; cx.fillText(t, P(x), P(TOP + 18)); }); cx.textAlign = 'left';
    let y = TOP + 52; I.benefits.forEach(b => { cx.fillStyle = '#21384f'; cx.fillRect(P(48), P(y - 8), P(1048), P(1.5));
      cx.fillStyle = '#f1f6fb'; cx.font = font(19, 'bold'); wrap(cx, b.b, P(56), P(y), P(260), P(24), 3); cx.fillStyle = '#d2e0ec'; cx.font = font(17); const n1 = wrap(cx, b.d, P(330), P(y), P(440), P(22), 5);
      cx.fillStyle = '#9fb7cb'; const n2 = wrap(cx, b.p, P(790), P(y), P(200), P(22), 5); cx.fillStyle = '#ffd27a'; cx.font = font(20, 'bold'); cx.textAlign = 'right'; cx.fillText('$' + b.c, P(1090), P(y)); cx.textAlign = 'left';
      y += Math.max(n1, n2, 2) * 22 + 22; });
    cx.fillStyle = '#21384f'; cx.fillRect(P(48), P(y - 8), P(1048), P(1.5)); cx.fillStyle = '#f1f6fb'; cx.font = font(20, 'bold'); cx.fillText('Expected claims per couple per year', P(56), P(y + 4));
    cx.textAlign = 'right'; cx.fillStyle = '#ffd27a'; cx.fillText('$' + I.expected, P(1090), P(y + 4)); cx.textAlign = 'left';
    rr(cx, P(1132), P(TOP), P(436), P(BOT - TOP), P(14), '#12304a', '#9fd0ff'); cx.fillStyle = '#9fd0ff'; cx.font = font(22, 'bold'); cx.fillText('Premium per couple', P(1156), P(TOP + 22));
    cx.fillStyle = '#ffd27a'; cx.font = font(72, 'bold'); cx.fillText('$' + I.monthly, P(1156), P(TOP + 62)); const mw = cx.measureText('$' + I.monthly).width; cx.font = font(26, 'bold'); cx.fillText('/ month', P(1156 + 12) + mw, P(TOP + 100));
    cx.fillStyle = '#e3edf6'; cx.font = font(19); let yy = TOP + 160; yy += wrap(cx, '$' + I.annual.toLocaleString('en-US') + ' a year = expected claims $' + I.expected + ' + ' + Math.round(I.load * 100) + '% admin & reserve load.', P(1156), P(yy), P(390), P(25), 4) * 25 + 14;
    yy += wrap(cx, 'With the 50% public match for families below median income with a child under 6: about $' + Math.round(I.monthly / 2) + ' / month.', P(1156), P(yy), P(390), P(25), 4) * 25 + 14;
    cx.fillStyle = '#9fb7cb'; cx.font = font(15, 'italic'); wrap(cx, I.basis, P(1156), P(yy), P(390), P(20), Math.floor((BOT - 16 - yy) / 20)); }
  function drawHorizon(B, pg) { const cx = B.cx; rr(cx, P(32), P(TOP), P(1536), P(118), P(14), '#3a2410', '#ffb44a'); cx.fillStyle = '#ffcf8a'; cx.font = font(34, 'bold'); cx.textAlign = 'center';
    cx.fillText('FULL-TERM ARTIFICIAL WOMBS DO NOT EXIST TODAY', P(800), P(TOP + 18)); cx.fillStyle = '#f3e2c8'; cx.font = font(19); cx.fillText('No system can carry a human from embryo to birth. Research targets rescue of babies born at 22\u201328 weeks.', P(800), P(TOP + 70), P(1480)); cx.textAlign = 'left';
    const steps = [['Preclinical (animal studies)', 'NOW', '#8fe3c8', 'CHOP / Vitara EXTEND (lambs supported up to 4 weeks), U. Michigan artificial placenta, EVE therapy (Perth / Tohoku). Vitara says it has filed an FDA IDE.'],
      ['First-in-human trials', 'NOT YET', '#ffd27a', 'No human trial has started. FDA Pediatric Advisory Committee reviewed the field in Sept 2023; the Baker Institute (July 2026) urges it to set first-in-human rules.'],
      ['Approved neonatal rescue', 'NONE', '#ffb27a', 'Would need trial results, FDA authorisation and long-term follow-up of children.'],
      ['Full-term ectogenesis', 'DOES NOT EXIST', '#ff8a8a', 'Long-term R&D horizon only. Would require a public bioethics commission, new child-welfare and parentage law and international agreement before any work.']];
    const gap = 16, cw = (1536 - gap * 3) / 4, y = TOP + 140, h = BOT - y;
    steps.forEach(([t, s, col, b], i) => { const x = 32 + i * (cw + gap); rr(cx, P(x), P(y), P(cw), P(h), P(14), '#0f2133', col); cx.fillStyle = col; cx.font = font(16, 'bold'); cx.fillText('STEP ' + (i + 1) + ' \u00B7 ' + s, P(x + 20), P(y + 18), P(cw - 40));
      cx.font = font(25, 'bold'); wrap(cx, t, P(x + 20), P(y + 48), P(cw - 40), P(30), 2); cx.fillStyle = '#e3edf6'; cx.font = font(18); wrap(cx, b, P(x + 20), P(y + 124), P(cw - 40), P(24), 12);
      if (i < 3) { cx.fillStyle = '#5f7a90'; cx.font = font(30, 'bold'); cx.fillText('\u25B6', P(x + cw - 6), P(y + h / 2 - 16)); } }); }
  // network layout on the board (design units)
  const NETR = {x: 32, y: TOP, w: 1536, h: BOT - TOP}, NB = {w: 210, h: 54};
  const nodeXY = n => [NETR.x + 120 + n.x * (NETR.w - 240), NETR.y + 36 + n.y * (NETR.h - 72)];
  function drawNetwork(B) { const cx = B.cx, N = D.network, sel = st.sel; rr(cx, P(NETR.x), P(NETR.y), P(NETR.w), P(NETR.h), P(14), '#0b1928');
    const pos = {}; N.nodes.forEach(n => pos[n.id] = nodeXY(n));
    N.edges.forEach(e => { const a = pos[e[0]], b = pos[e[1]], col = N.kinds[e[3]][1], on = !sel || e[0] === sel || e[1] === sel; cx.globalAlpha = on ? (sel ? 1 : 0.7) : 0.12; cx.strokeStyle = col; cx.lineWidth = P(on && sel ? 4 : 2.2);
      cx.beginPath(); cx.moveTo(P(a[0]), P(a[1])); cx.lineTo(P(b[0]), P(b[1])); cx.stroke();
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, s = Math.min((NB.w / 2 + 4) / Math.abs(dx || 1e-6), (NB.h / 2 + 4) / Math.abs(dy || 1e-6), 0.5), tx = b[0] - dx * s, ty = b[1] - dy * s, ux = dx / L, uy = dy / L;
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(P(tx), P(ty)); cx.lineTo(P(tx - ux * 14 - uy * 7), P(ty - uy * 14 + ux * 7)); cx.lineTo(P(tx - ux * 14 + uy * 7), P(ty - uy * 14 - ux * 7)); cx.fill();
      if (sel && on) { cx.font = font(15, 'bold'); cx.textAlign = 'center'; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const tw = cx.measureText(e[2]).width; cx.fillStyle = 'rgba(8,19,32,.85)'; cx.fillRect(P(mx) - tw / 2 - P(5), P(my - 11), tw + P(10), P(22)); cx.fillStyle = col; cx.textBaseline = 'middle'; cx.fillText(e[2], P(mx), P(my)); cx.textBaseline = 'top'; cx.textAlign = 'left'; } });
    cx.globalAlpha = 1;
    N.nodes.forEach(n => { const [x, y] = pos[n.id], col = N.groups[n.g][1], on = !sel || sel === n.id || N.edges.some(e => (e[0] === sel && e[1] === n.id) || (e[1] === sel && e[0] === n.id));
      cx.globalAlpha = on ? 1 : 0.35; rr(cx, P(x - NB.w / 2), P(y - NB.h / 2), P(NB.w), P(NB.h), P(10), sel === n.id ? '#23405c' : '#0e2236', col); cx.fillStyle = '#f1f6fb'; cx.font = font(16, 'bold'); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      const words = n.l.split(' '), lines = []; let cur = ''; words.forEach(w => { if (cx.measureText((cur + ' ' + w).trim()).width > P(NB.w - 16)) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }); lines.push(cur.trim());
      lines.slice(0, 2).forEach((t, k) => cx.fillText(t, P(x), P(y + (k - (Math.min(2, lines.length) - 1) / 2) * 19))); cx.textAlign = 'left'; cx.textBaseline = 'top'; });
    cx.globalAlpha = 1; let lx = NETR.x + 20; cx.font = font(14, 'bold');
    Object.values(N.groups).forEach(g => { cx.fillStyle = g[1]; cx.fillRect(P(lx), P(BOT - 26), P(12), P(12)); cx.fillStyle = '#c9d8e5'; cx.fillText(g[0], P(lx + 18), P(BOT - 28)); lx += 18 + cx.measureText(g[0]).width / S + 22; });
    lx += 20; Object.values(N.kinds).forEach(k => { cx.fillStyle = k[1]; cx.fillRect(P(lx), P(BOT - 21), P(22), P(3)); cx.fillStyle = '#c9d8e5'; cx.fillText(k[0], P(lx + 28), P(BOT - 28)); lx += 28 + cx.measureText(k[0]).width / S + 22; });
    if (sel) { const n = N.nodes.find(q => q.id === sel), ag = D.agencies.find(a => a.id === sel); cx.fillStyle = '#ffd27a'; cx.font = font(16, 'bold'); cx.textAlign = 'right';
      cx.fillText(n.l + (ag ? ': ' + ag.role.split('.')[0] : ''), P(NETR.x + NETR.w - 20), P(NETR.y + 10), P(NETR.w - 60)); cx.textAlign = 'left'; } }
  // learning-rotunda pages (design units 1600 x 900): big type, opaque cards, one clear jump button per page
  const JUMPS = [{id: 'jump:dinosaur', tab: 'dino', l: '\u25B6  Visit the life-size Argentinosaurus in Hockomock Swamp', u0: 0.18, u1: 0.82, v0: 738 / 900, v1: 804 / 900},
    {id: 'jump:swamp', tab: 'swamp', l: '\u25B6  Fly over Hockomock Swamp', u0: 0.04, u1: 0.48, v0: 738 / 900, v1: 804 / 900},
    {id: 'jump:dinosaur', tab: 'swamp', l: '\u25B6  Meet the Argentinosaurus', u0: 0.52, u1: 0.96, v0: 738 / 900, v1: 804 / 900}];
  function jumpBtn(B, j) { const cx = B.cx; rr(cx, P(j.u0 * 1600), P(j.v0 * 900), P((j.u1 - j.u0) * 1600), P((j.v1 - j.v0) * 900), P(16), '#9be37a');
    cx.fillStyle = '#10210c'; cx.font = font(27, 'bold'); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(j.l, P((j.u0 + j.u1) * 800), P((j.v0 + j.v1) * 450), P((j.u1 - j.u0) * 1600 - 30)); cx.textAlign = 'left'; cx.textBaseline = 'top'; }
  function statBox(cx, x, y, w, h, v, k, col) { rr(cx, P(x), P(y), P(w), P(h), P(14), '#0f2133'); cx.fillStyle = col; cx.font = font(46, 'bold'); cx.fillText(v, P(x + 22), P(y + 16), P(w - 40));
    cx.fillStyle = '#e3edf6'; cx.font = font(21); wrap(cx, k, P(x + 22), P(y + 76), P(w - 40), P(26), 2); }
  function drawDino(B) { const cx = B.cx, G = '#9be37a', y0 = TOP + 4, sw = (1536 - 3 * 16) / 4;
    [['115 ft', 'long (35 m), snout to tail'], ['24 ft', 'tall at the shoulder (7.3 m)'], ['~75 tons', 'about as heavy as 12 elephants'], ['94 million', 'years ago: Late Cretaceous, Argentina']]
      .forEach(([v, k], i) => statBox(cx, 32 + i * (sw + 16), y0, sw, 132, v, k, G));
    // scale strip: dinosaur vs school buses vs a person
    const sy = y0 + 150, sh = 250; rr(cx, P(32), P(sy), P(1536), P(sh), P(14), '#0f2133'); cx.fillStyle = '#ffd27a'; cx.font = font(24, 'bold'); cx.fillText('Prehistoric scale: about 3 school buses long', P(56), P(sy + 16));
    const x0 = 60, L = 1470, ftp = L / 115, by = sy + 70; cx.fillStyle = G; rr(cx, P(x0), P(by), P(L), P(44), P(22), G); cx.fillStyle = '#10210c'; cx.font = font(22, 'bold'); cx.fillText('Argentinosaurus  \u00B7  115 ft', P(x0 + 24), P(by + 10));
    for (let k = 0; k < 3; k++) { const bx = x0 + k * 40 * ftp; rr(cx, P(bx + 3), P(by + 62), P(40 * ftp - 6), P(44), P(8), '#f2c230'); cx.fillStyle = '#2a2208'; cx.font = font(20, 'bold'); cx.fillText('School bus  40 ft', P(bx + 18), P(by + 73), P(40 * ftp - 30)); }
    cx.fillStyle = '#e3edf6'; cx.fillRect(P(x0), P(by + 124), P(6 * ftp), P(30)); cx.font = font(20); cx.fillText('Person 6 ft', P(x0 + 6 * ftp + 14), P(by + 128));
    // Massachusetts dinosaurs
    const my = sy + sh + 16, mh = 718 - my, mw = (1536 - 16) / 2;
    [['Massachusetts has dinosaurs too', 'In 1802 Pliny Moody found fossil footprints on his South Hadley farm: some of the first dinosaur tracks recorded in North America. See more at the Dinosaur Footprints reservation in Holyoke.'],
     ['Our state dinosaur', 'Podokesaurus holyokensis, a small, fast meat-eater found near Mount Holyoke College by Professor Mignon Talbot in 1910, became the Massachusetts state dinosaur in 2022.']]
      .forEach(([h, b], i) => { const x = 32 + i * (mw + 16); rr(cx, P(x), P(my), P(mw), P(mh), P(14), '#0f2133'); cx.fillStyle = G; cx.fillRect(P(x), P(my + 14), P(5), P(mh - 28));
        cx.font = font(27, 'bold'); cx.fillText(h, P(x + 24), P(my + 16), P(mw - 44)); cx.fillStyle = '#e3edf6'; cx.font = font(22); wrap(cx, b, P(x + 24), P(my + 56), P(mw - 44), P(28), 4); });
    jumpBtn(B, JUMPS[0]); }
  function drawSwamp(B) { const cx = B.cx, G = '#9be37a', y0 = TOP + 4, sw = (1536 - 3 * 16) / 4;
    [['16,950', 'acres protected since 1990 (state ACEC)'], ['6 towns', 'share the swamp, including Raynham and Taunton'], ['13+', 'rare and endangered species'], ['9,000', 'years of people living nearby']]
      .forEach(([v, k], i) => statBox(cx, 32 + i * (sw + 16), y0, sw, 132, v, k, G));
    const cy = y0 + 150, gap = 16, cw2 = (1536 - gap * 2) / 3, ch2 = 718 - cy;
    [['Made by the Ice Age', 'When the glaciers melted, Glacial Lake Taunton filled this low ground. Plants slowly built up peat, more than 30 ft deep in places.'],
     ['Wild cedar swamp', 'Red maple swamp, cattail marsh, acidic fens and pockets of Atlantic white cedar: homes for herons, turtles, frogs, owls and deer.'],
     ['Water for our towns', 'The swamp stores rain like a sponge, slows floods and feeds the Town River and the Taunton River, the same watershed as Raynham and Raynham.']]
      .forEach(([h, b], i) => { const x = 32 + i * (cw2 + gap); rr(cx, P(x), P(cy), P(cw2), P(ch2), P(14), '#0f2133'); cx.fillStyle = G; cx.fillRect(P(x), P(cy + 14), P(5), P(ch2 - 28));
        cx.font = font(28, 'bold'); cx.fillText(h, P(x + 24), P(cy + 18), P(cw2 - 44)); cx.fillStyle = '#e3edf6'; cx.font = font(23); wrap(cx, b, P(x + 24), P(cy + 62), P(cw2 - 44), P(30), 7); });
    jumpBtn(B, JUMPS[1]); jumpBtn(B, JUMPS[2]); }
  function jump(where) { if (where === 'dinosaur') { hud('Opening the life-size Argentinosaurus in Hockomock Swamp'); if (W3D.spots && W3D.spots.dinosaur) W3D.spots.dinosaur(); else location.assign('/raynham/vr/dinosaur/?spot=dinosaur'); return; }
    if (where === 'swamp') { const sw = (W3D.hockomockDinosaur && W3D.hockomockDinosaur.swamp) || {x: -580.6, z: -7597.9}; if (window.JFVR && !JFVR.fly) { JFVR.fly = true; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ON'); }
      W3D.teleportTo(sw.x + 60, gAt(sw.x + 60, sw.z + 260) + 45, sw.z + 260, 180); hud('Hockomock Swamp: Fly is ON, look down at the cedar swamp. The dinosaur button appears as you get close.'); } }
  function draw(B) { if (!B || !B.cx || !D) return; CW = B.cv.width; CH = B.cv.height; S = CW / 1600; const tab = B.def.tabs[B.tab], pg = tab.pages[Math.min(B.page, tab.pages.length - 1)]; header(B, pg);
    try { ({cards: drawCards, bullets: drawBullets, stats: drawStats, welcome: drawWelcome, instable: drawInsTable, horizon: drawHorizon, network: drawNetwork, dino: drawDino, swamp: drawSwamp})[pg.type](B, pg); } catch (e) { console.error('demographic draw', B.id, e); }
    strip(B); if (B.tex) B.tex.needsUpdate = true; st.drawn = (st.drawn || 0) + 1; }

  /* ---------- 3-D ---------- */
  let grp = null, walls = [], floors = [], netG = null; const btnEls = [];
  const toW = (lx, lz) => [C.x + lx, C.z + lz];
  const rot = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];   // local (yaw a) -> parent
  function groundLevel() { const saveG = W3D.gHooks; let m = -1e9; W3D.gHooks = (saveG || []).filter(h => h !== gHook);
    try { for (let x = PLAT.x0; x <= PLAT.x1 + 0.01; x += (PLAT.x1 - PLAT.x0) / 6) for (let z = PLAT.z0; z <= PLAT.z1 + 0.01; z += (PLAT.z1 - PLAT.z0) / 6) { const [wx, wz] = toW(x, z); m = Math.max(m, gAt(wx, wz, 60)); } }
    finally { W3D.gHooks = saveG; } return m; }
  const inF = (f, x, z) => { if (f.r) return Math.hypot(x - f.cx, z - f.cz) <= f.r; if (f.a !== undefined) { const dx = x - f.cx, dz = z - f.cz, lx = dx * Math.cos(f.a) - dz * Math.sin(f.a), lz = dx * Math.sin(f.a) + dz * Math.cos(f.a); return Math.abs(lx) <= f.hw && Math.abs(lz) <= f.hd; } return x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1; };
  function gHook(x, z, y, g) { let hit = false; for (const f of floors) if (inF(f, x, z)) { hit = true; const fy = st.floor + (f.dy || 0); if (fy <= y + 0.65 && fy > g) g = fy; } return hit ? g : null; }
  function bHook(x, z, y) { for (const w of walls) { const dx = x - w.cx, dz = z - w.cz, lx = dx * Math.cos(w.a) - dz * Math.sin(w.a), lz = dx * Math.sin(w.a) + dz * Math.cos(w.a);
      if (Math.abs(lx) < w.hw + 0.2 && Math.abs(lz) < w.hd + 0.2 && w.y1 > y + 0.35 && w.y0 < y + 1.7) return true; } return false; }
  function place(gl) { const Y = st.floor = +(gl + PLAT.h).toFixed(3); st.gl = gl; grp.position.y = Y; for (const B of Object.values(st.boards)) if (B.root) B.root.object3D.position.y = Y + B.y;
    if (st.nodeRoot) st.nodeRoot.object3D.position.y = Y;
    floors.length = 0; const [ax, az] = toW(PLAT.x0, PLAT.z0), [bx, bz] = toW(PLAT.x1, PLAT.z1); floors.push({x0: ax, x1: bx, z0: az, z1: bz});
    WINGS.forEach(w => { const [cx, cz] = toW(w.x, w.z); floors.push(w.round ? {cx, cz, r: 11.6, dy: 0.2} : {cx, cz, a: w.ang, hw: 6, hd: 4.5, dy: 0.14}); });
    walls.forEach(w => { w.y0 = Y; w.y1 = Y + w.h; }); if (st.plat) { const d = Y - gl + 1.5; st.plat.scale.y = d; st.plat.position.y = -d / 2; } }
  function addWall(lx, lz, a, w, d, h) { const [wx, wz] = toW(lx, lz); walls.push({cx: wx, cz: wz, a, hw: w / 2, hd: d / 2, h, y0: 0, y1: h}); }
  function makeBoard(id, wing, lx, lz, ang, y, bs) { bs = bs || 1; const T = THREE, g = new T.Group(); g.position.set(lx, y, lz); g.rotation.y = ang; g.scale.setScalar(bs); grp.add(g);
    const cv = document.createElement('canvas'); cv.width = id === 'rot' ? CWR : CW0; cv.height = Math.round(cv.width * 9 / 16); const tex = new T.CanvasTexture(cv); tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace; else tex.encoding = T.sRGBEncoding; tex.anisotropy = LITE ? 2 : 4;
    const face = new T.Mesh(new T.PlaneGeometry(BD.w, BD.h), new T.MeshStandardMaterial({map: tex, roughness: 0.7, metalness: 0, emissiveMap: tex, emissive: new T.Color(0xe8dcc0), emissiveIntensity: 0.06, transparent: false, depthWrite: true, side: T.FrontSide, toneMapped: true})); face.name = 'df-face-' + id; face.position.set(0, BD.bottom + BD.h / 2, 0.08); g.add(face); st.boardMats = (st.boardMats || []).concat([face.material]);
    const B = {id, wing, cv, cx: cv.getContext('2d'), tex, face, g, tab: 0, page: 0, def: pagesFor(id), lx, lz, ang, y}; B.strip = stripFor(B); st.boards[id] = B;
    const sc = document.querySelector('a-scene'); if (sc) { const [wx, wz] = toW(lx, lz), root = document.createElement('a-entity'); root.setAttribute('position', wx + ' ' + ((st.floor || 0) + y) + ' ' + wz); root.setAttribute('rotation', '0 ' + (ang * 180 / Math.PI) + ' 0'); if (bs !== 1) root.setAttribute('scale', bs + ' ' + bs + ' ' + bs); sc.appendChild(root); B.root = root;
      const mk = (b, v0, v1, tab) => { const u = (b.u0 + b.u1) / 2, v = (v0 + v1) / 2, e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'df-' + id + '-' + b.id.replace(':', '-'));
        e.setAttribute('position', ((u - 0.5) * BD.w).toFixed(3) + ' ' + (BD.bottom + (0.5 - v) * BD.h).toFixed(3) + ' 0.07');
        e.setAttribute('geometry', 'primitive: box; width: ' + ((b.u1 - b.u0) * BD.w).toFixed(3) + '; height: ' + ((v1 - v0) * BD.h).toFixed(3) + '; depth: 0.05');
        e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false'); e.dataset.tab = tab || ''; e.dataset.board = id; e.addEventListener('click', ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); act(id, b.id); }); root.appendChild(e); btnEls.push(e); };
      B.strip.forEach(b => mk(b, BV.v0, BV.v1));
      if (id === 'plaza') GO.forEach(gb => mk(gb, gb.v0, gb.v1, 'welcome'));
      if (id === 'rot') JUMPS.forEach((j, k) => mk({id: j.id + ':' + k, u0: j.u0, u1: j.u1}, j.v0, j.v1, j.tab)); }
    draw(B); return B; }
  function cvTex(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv);
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; t.anisotropy = LITE ? 2 : 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  function mapTex() { return cvTex(1024, 1024, (c, W) => { const m = W / 2; c.fillStyle = '#e8e2cf'; c.fillRect(0, 0, W, W); c.fillStyle = '#cfe3b8'; c.beginPath(); c.arc(m, m, m - 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6f9a4e'; c.beginPath(); c.moveTo(330, 300); c.bezierCurveTo(470, 210, 660, 250, 700, 380); c.bezierCurveTo(760, 520, 660, 640, 520, 650); c.bezierCurveTo(380, 660, 270, 560, 290, 430); c.closePath(); c.fill();
    c.fillStyle = '#4e7f36'; [[420, 360, 36], [560, 420, 44], [480, 540, 30], [620, 560, 26]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
    c.strokeStyle = '#3f7fbf'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(690, 360); c.bezierCurveTo(780, 330, 840, 380, 900, 420); c.stroke();   // Town River
    c.beginPath(); c.moveTo(900, 700); c.bezierCurveTo(720, 860, 520, 900, 270, 890); c.stroke();   // Taunton River
    c.fillStyle = '#5b9bd5'; c.beginPath(); c.ellipse(790, 630, 40, 24, 0.3, 0, Math.PI * 2); c.fill();   // Lake Nippenicket
    c.fillStyle = '#5b9bd5'; c.beginPath(); c.ellipse(560, 790, 30, 20, 0, 0, Math.PI * 2); c.fill();   // Raynham (schematic)
    c.fillStyle = '#1d2a1a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 50px system-ui, sans-serif'; c.fillText('HOCKOMOCK SWAMP', m, 120); c.font = 'bold 30px system-ui, sans-serif'; c.fillText('Schematic map, north at the top', m, 170);
    c.font = 'bold 34px system-ui, sans-serif'; [['Easton', 300, 250], ['West Bridgewater', 650, 200], ['Bridgewater', 860, 500], ['Norton', 210, 520], ['Taunton', 250, 720], ['Raynham', 660, 725]].forEach(([t, x, y]) => c.fillText(t, x, y));
    c.fillStyle = '#ffffff'; c.font = 'bold 30px system-ui, sans-serif'; c.fillText('Cedar swamp', 500, 470);
    c.fillStyle = '#c0392b'; c.beginPath(); c.arc(520, 600, 18, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1d2a1a'; c.font = 'bold 30px system-ui, sans-serif'; c.fillText('Argentinosaurus (life-size)', 500, 645);
    c.font = 'bold 28px system-ui, sans-serif'; c.fillStyle = '#1d4f80'; c.fillText('Town River', 860, 360); c.fillText('Taunton River', 430, 945); c.fillText('Raynham', 560, 840); }); }
  function lecternTex() { return cvTex(1024, 296, (c, W, H) => { c.fillStyle = '#10210c'; c.fillRect(0, 0, W, H); c.fillStyle = '#9be37a'; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e8dcc0'; c.font = 'bold 54px system-ui, sans-serif'; c.fillText('\u25B6 Visit the Argentinosaurus', W / 2, 100, W - 60);
    c.fillStyle = '#cfe8bf'; c.font = '34px system-ui, sans-serif'; c.fillText('Life-size, in Hockomock Swamp  \u00B7  point and click', W / 2, 200, W - 60); }); }
  function signAtlas() { const cv = document.createElement('canvas'), RW = 1024, RH = 96; cv.width = RW; cv.height = RH * WINGS.length; const cx = cv.getContext('2d');
    WINGS.forEach((w, i) => { cx.fillStyle = '#1c1812'; cx.fillRect(0, i * RH, RW, RH); cx.fillStyle = '#8a7a5c'; cx.fillRect(0, i * RH, RW, 8); cx.fillRect(0, i * RH + RH - 8, RW, 8);
      cx.fillStyle = '#e8dcc0'; cx.font = 'bold 42px system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(w.name.toUpperCase(), RW / 2, i * RH + RH / 2 + 2, RW - 56); });
    const tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace; else tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; return {tex, n: WINGS.length}; }
  function signGeo(w, h, i, n) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, (n - 1 - i + uv.getY(k)) / n); uv.needsUpdate = true; return g; }
  function build() {
    const T = THREE; grp = new T.Group(); grp.name = 'demographic-futures'; grp.position.set(C.x, 0, C.z); W3D.root.add(grp);
    const M = (c, r, m, e) => new T.MeshStandardMaterial({color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0});
    const paving = M(0x8a7d68, 0.95), stone = M(0xa89880, 0.88), dark = M(0x3a342c, 0.82, 0.08), roofM = M(0x6a5e4e, 0.9), wallM = M(0xb5a58d, 0.9), inlay = M(0x7a6e5a, 0.95), bench = M(0x5a4634, 0.85), green = M(0x3a5a34, 0.95), bronze = M(0x6a5a40, 0.75, 0.15);
    const box = (w, h, d, m, x, y, z, nm, parent) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.name = nm || 'df-part'; (parent || grp).add(o); return o; };
    // platform + plaza inlay rings + paths
    st.plat = box(PLAT.x1 - PLAT.x0, 1, PLAT.z1 - PLAT.z0, paving, (PLAT.x0 + PLAT.x1) / 2, -0.5, (PLAT.z0 + PLAT.z1) / 2, 'df-platform'); st.plat.receiveShadow = true;
    for (const sx of [-1, 1]) { const lw = new T.Mesh(new T.PlaneGeometry(26, 20), green); lw.rotation.x = -Math.PI / 2; lw.position.set(sx * 22, 0.01, 17); lw.name = 'df-lawn'; grp.add(lw); }
    const ring = new T.Mesh(new T.RingGeometry(14, 16, 48), inlay); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.012, -4); ring.name = 'df-plaza-ring'; grp.add(ring);
    const disc = new T.Mesh(new T.CircleGeometry(5.2, 32), M(0x4a5a58, 0.55, 0.12)); disc.rotation.x = -Math.PI / 2; disc.position.set(0, 0.014, -2); disc.name = 'df-fountain-pool'; grp.add(disc);
    const rim = new T.Mesh(new T.TorusGeometry(5.3, 0.22, 6, 40), stone); rim.rotation.x = Math.PI / 2; rim.position.set(0, 0.2, -2); rim.name = 'df-fountain-rim'; grp.add(rim); addWall(0, -2, 0, 11, 11, 0.45);
    // pylon (directory board, double posts)
    box(BD.w + 0.4, BD.h + 0.4, 0.22, dark, PYLON.x, BD.bottom + BD.h / 2, PYLON.z - 0.13, 'df-pylon-slab'); for (const s of [-1, 1]) box(0.3, BD.bottom + BD.h + 0.6, 0.3, dark, PYLON.x + s * (BD.w / 2 + 0.35), (BD.bottom + BD.h + 0.6) / 2, PYLON.z - 0.13, 'df-pylon-post');
    addWall(PYLON.x, PYLON.z - 0.13, 0, BD.w + 1.2, 0.5, BD.bottom + BD.h + 0.6);
    // columns (one instanced mesh for every pavilion and the rotunda)
    const colPos = [], atlas = signAtlas(), signMat = new T.MeshStandardMaterial({map: atlas.tex, roughness: 0.72, metalness: 0, emissiveMap: atlas.tex, emissive: new T.Color(0xe8dcc0), emissiveIntensity: 0.06, transparent: false, depthWrite: true, side: T.FrontSide, toneMapped: true}); st.signMat = signMat;
    WINGS.forEach((w, i) => { const g = new T.Group(); g.position.set(w.x, 0, w.z); g.rotation.y = w.ang; g.name = 'df-wing-' + w.id; grp.add(g); w.g = g; const fasc = bronze;
      if (w.round) { const R = ROT.R, H = ROT.H;
        const fl = new T.Mesh(new T.CylinderGeometry(R + 0.6, R + 0.8, 0.2, 40), stone); fl.position.y = 0.1; fl.name = 'df-rot-floor'; g.add(fl);
        for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue; colPos.push([g, Math.sin(a) * R, Math.cos(a) * R, H]); }
        const ent = new T.Mesh(new T.CylinderGeometry(R + 0.5, R + 0.5, 0.8, 40, 1, true), roofM); ent.material = roofM; ent.position.y = H + 0.4; ent.name = 'df-rot-entablature'; g.add(ent);
        const band = new T.Mesh(new T.CylinderGeometry(R + 0.48, R + 0.48, 0.22, 40, 1, true), fasc); band.position.y = H + 0.1; g.add(band);
        const dome = new T.Mesh(new T.SphereGeometry(R + 0.5, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({color: 0x5a5346, roughness: 0.55, metalness: 0.12, transparent: false, opacity: 1, side: T.FrontSide, depthWrite: true}));
        dome.scale.y = 0.38; dome.position.y = H + 0.8; dome.name = 'df-rot-dome'; g.add(dome);
        // back wall arc segment behind the board
        box(11, H, 0.4, wallM, 0, H / 2, -R + 1.2, 'df-rot-backwall', g); addWall(...(() => { const [px, pz] = rot(0, -R + 1.2, w.ang); return [w.x + px, w.z + pz]; })(), w.ang, 11, 0.6, H);
        box(BD.w * ROT.bs + 0.4, BD.h * ROT.bs + 0.4, 0.1, dark, 0, ROT.by + 0.2 + (BD.bottom + BD.h / 2) * ROT.bs, -R + 1.4, 'df-rot-boardframe', g);
        box(9.4, 1.05, 0.1, dark, 0, H + 0.45, R + 0.70, 'df-sign-back-rot', g); const sg = new T.Mesh(signGeo(9, 0.84, i, atlas.n), signMat); sg.position.set(0, H + 0.45, R + 0.82); sg.name = 'df-sign-rot'; g.add(sg); st.signs = (st.signs || []).concat([sg]);
        w.board = {lx: 0, lz: -R + 1.5}; w.spot = {lx: 0, lz: 0.3};   // learning rotunda: stand behind the podium, ~9.8 m from the board
        // learning table: opaque round table with a schematic Hockomock Swamp map on top (5 cm above the table, no transparency)
        const MT = 5.6, MR = 2.5; const tb = new T.Mesh(new T.CylinderGeometry(MR + 0.1, MR - 0.2, 0.9, 32), dark); tb.position.set(0, 0.45, MT); tb.name = 'df-learn-table'; g.add(tb); addWall(...(() => { const [px, pz] = rot(0, MT, w.ang); return [w.x + px, w.z + pz]; })(), 0, 2 * MR + 0.4, 2 * MR + 0.4, 1.0);
        const top = new T.Mesh(new T.CircleGeometry(MR - 0.05, 48), new T.MeshStandardMaterial({map: mapTex(), roughness: 0.7, metalness: 0, emissiveMap: mapTex(), emissive: new T.Color(0xe8dcc0), emissiveIntensity: 0.05, transparent: false, depthWrite: true, side: T.FrontSide, toneMapped: true})); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.95, MT); top.name = 'df-learn-map'; g.add(top); st.boardMats = (st.boardMats || []).concat([top.material]);
        // jump lectern: a low podium between the visitor spot and the board (below the board's sight line) (opaque slanted plate 7 cm proud of its backing)
        const LZ = -1.5, lec = new T.Group(); lec.position.set(0, 0, LZ); lec.name = 'df-learn-lectern'; g.add(lec);
        box(0.22, 0.95, 0.22, dark, 0, 0.475, 0, 'df-lectern-post', lec); const pl = new T.Group(); pl.position.set(0, 1.02, 0); pl.rotation.x = -0.55; lec.add(pl);
        box(1.9, 0.62, 0.06, dark, 0, 0, 0, 'df-lectern-back', pl); const lf = new T.Mesh(new T.PlaneGeometry(1.8, 0.52), new T.MeshStandardMaterial({map: lecternTex(), roughness: 0.7, metalness: 0, emissiveMap: lecternTex(), emissive: new T.Color(0xe8dcc0), emissiveIntensity: 0.06, transparent: false, depthWrite: true, side: T.FrontSide, toneMapped: true})); lf.position.z = 0.1; lf.name = 'df-lectern-face'; pl.add(lf); st.boardMats = (st.boardMats || []).concat([lf.material]);
        addWall(...(() => { const [px, pz] = rot(0, LZ, w.ang); return [w.x + px, w.z + pz]; })(), w.ang, 1.9, 0.5, 1.4); w.lectern = {lz: LZ};
      } else { const Wd = 12, Dp = 9, H = 5.7;
        box(Wd, 0.14, Dp, stone, 0, 0.07, 0, 'df-floor-' + w.id, g);
        [[-Wd / 2 + 0.35, Dp / 2 - 0.35], [Wd / 2 - 0.35, Dp / 2 - 0.35], [-Wd / 2 + 0.35, 0], [Wd / 2 - 0.35, 0]].forEach(([x, z]) => colPos.push([g, x, z, H]));
        const rf = box(Wd + 0.8, 0.35, Dp + 0.8, roofM, 0, H + 0.175, 0, 'df-roof-' + w.id, g); rf.castShadow = true;
        box(Wd + 0.9, 0.2, Dp + 0.5, fasc, 0, H + 0.2, 0, 'df-fascia-' + w.id, g);
        box(Wd - 0.2, H, 0.35, wallM, 0, H / 2, -Dp / 2 + 0.2, 'df-backwall-' + w.id, g); const [px, pz] = rot(0, -Dp / 2 + 0.2, w.ang); addWall(w.x + px, w.z + pz, w.ang, Wd, 0.6, H);
        box(8.8, 0.98, 0.1, dark, 0, H + 0.22, Dp / 2 + 0.58, 'df-sign-back-' + w.id, g); const sg = new T.Mesh(signGeo(8.4, 0.78, i, atlas.n), signMat); sg.position.set(0, H + 0.22, Dp / 2 + 0.70); sg.name = 'df-sign-' + w.id; g.add(sg); st.signs = (st.signs || []).concat([sg]);
        box(BD.w + 0.4, BD.h + 0.4, 0.12, dark, 0, BD.bottom + BD.h / 2, -Dp / 2 + 0.43, 'df-boardframe-' + w.id, g);
        w.board = {lx: 0, lz: -Dp / 2 + 0.5}; w.spot = {lx: 0, lz: 1.0};
        for (const s of [-1, 1]) { box(2.2, 0.08, 0.5, bench, s * 3.2, 0.5, 1.6, 'df-bench', g); box(0.12, 0.42, 0.4, dark, s * 3.2 - 0.9, 0.25, 1.6, 'df-bench-leg', g); box(0.12, 0.42, 0.4, dark, s * 3.2 + 0.9, 0.25, 1.6, 'df-bench-leg', g); }
        if (w.id === 'bio') { // symbolic double helix sculpture (procedural) on a plinth
          box(1.2, 0.6, 1.2, stone, Wd / 2 - 1.6, 0.3, 2.2, 'df-helix-plinth', g); const n = LITE ? 28 : 40, sm = new T.InstancedMesh(new T.SphereGeometry(0.09, 8, 6), new T.MeshStandardMaterial({color: 0x8fe3c8, emissive: 0x1d5246, roughness: 0.4}), n * 2), m4 = new T.Matrix4();
          for (let k = 0; k < n; k++) { const a = k * 0.42, yy = 0.75 + k * 0.075; for (const s of [0, 1]) { m4.makeTranslation(Wd / 2 - 1.6 + Math.cos(a + s * Math.PI) * 0.38, yy, 2.2 + Math.sin(a + s * Math.PI) * 0.38); sm.setMatrixAt(k * 2 + s, m4); } }
          sm.name = 'df-helix'; g.add(sm); }
        if (w.id === 'studio') { // film-set props: camera on tripod + two light stands
          box(0.55, 0.38, 0.8, dark, Wd / 2 - 1.8, 1.55, 2.0, 'df-camera', g); const lens = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 0.4, 12), dark); lens.rotation.x = Math.PI / 2; lens.position.set(Wd / 2 - 1.8, 1.55, 1.42); g.add(lens);
          box(0.06, 1.35, 0.06, dark, Wd / 2 - 1.8, 0.7, 2.0, 'df-tripod', g);
          for (const s of [-1, 1]) { box(0.05, 2.4, 0.05, dark, s * 5.0, 1.2, 0.8, 'df-lightstand', g); box(0.5, 0.4, 0.3, M(0x222222, 0.5, 0.4, 0x333322), s * 5.0, 2.45, 0.8, 'df-light', g); } }
        if (w.id === 'stage') { box(Wd - 1, 0.45, 3.2, dark, 0, 0.22, -Dp / 2 + 2.3, 'df-stage-riser', g);
          for (const s of [-1, 1]) box(0.8, 1.6, 0.6, M(0x111111, 0.6), s * (BD.w / 2 + 1.0), 1.25, -Dp / 2 + 1.4, 'df-speaker', g); }
      } });
    const colGeo = new T.CylinderGeometry(0.24, 0.28, 1, 12), cols = new T.InstancedMesh(colGeo, stone, colPos.length), m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), sc3 = new T.Vector3();
    colPos.forEach(([g, x, z, H], i) => { const [px, pz] = rot(x, z, g.rotation.y); v.set(g.position.x + px, H / 2, g.position.z + pz); sc3.set(1, H, 1); m4.compose(v, q, sc3); cols.setMatrixAt(i, m4); }); cols.name = 'df-columns'; cols.castShadow = true; grp.add(cols);
    // trees around the platform edge (instanced cones + trunks)
    const TP = []; for (let x = PLAT.x0 + 3; x <= PLAT.x1 - 3; x += 12) { TP.push([x, PLAT.z1 - 2.5]); } for (let z = PLAT.z0 + 6; z <= PLAT.z1 - 10; z += 13) { if (z > -16 && z < 8) continue; TP.push([PLAT.x0 + 2.5, z]); TP.push([PLAT.x1 - 2.5, z]); }
    const tr = new T.InstancedMesh(new T.ConeGeometry(1.6, 4.2, 8), green, TP.length), tk = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.2, 1.4, 6), bench, TP.length);
    TP.forEach(([x, z], i) => { m4.makeTranslation(x, 3.4, z); tr.setMatrixAt(i, m4); m4.makeTranslation(x, 0.7, z); tk.setMatrixAt(i, m4); }); tr.name = 'df-trees'; tk.name = 'df-trunks'; grp.add(tr); grp.add(tk);
    // walls of the posts on the plaza edge entrance (none) -> place, boards, clickable nodes
    place(groundLevel());
    makeBoard('plaza', {name: 'Welcome Plaza', hex: '#ffd27a'}, PYLON.x, PYLON.z, 0, 0);
    WINGS.forEach(w => { const [px, pz] = rot(w.board.lx, w.board.lz, w.ang); makeBoard(w.id, w, w.x + px, w.z + pz, w.ang, w.round ? ROT.by + 0.2 : 0.14, w.round ? ROT.bs : 1); });
    lecternButton();
    W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; W3D.gHooks.push(gHook); W3D.bHooks.push(bHook);
    grp.updateMatrixWorld(true); let tris = 0, meshes = 0; grp.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    st.tris = Math.round(tris); st.meshes = meshes; st.group = grp; st.ready = true;
    console.log('demographic ready', JSON.stringify({tris: st.tris, meshes, floor: st.floor, canvas: CW0, rotunda: CWR}));
    if (st.pending) { const p = st.pending; st.pending = null; p(); } }

  /* ---------- 3-D governance network on the rotunda table ---------- */
  function netPos(n) { return [(n.x - 0.5) * 5.6, 1.05 + (1 - n.y) * 0.8, (n.y - 0.5) * 4.0]; }
  function buildNet(parent, ox, oz) { const T = THREE, N = D.network, g = new T.Group(); g.position.set(ox, 0, oz); g.name = 'df-network'; parent.add(g);
    const nb = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.2, 0.2), new T.MeshBasicMaterial({color: 0xffffff}), N.nodes.length), m4 = new T.Matrix4(), col = new T.Color();
    N.nodes.forEach((n, i) => { const [x, y, z] = netPos(n); m4.makeTranslation(x, y, z); nb.setMatrixAt(i, m4); nb.setColorAt(i, col.set(N.groups[n.g][1])); }); nb.name = 'df-net-nodes'; g.add(nb);
    // stems down to the table
    const sp = new Float32Array(N.nodes.length * 6); N.nodes.forEach((n, i) => { const [x, y, z] = netPos(n); sp.set([x, 0.92, z, x, y - 0.1, z], i * 6); });
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); g.add(new T.LineSegments(sg, new T.LineBasicMaterial({color: 0x3c5a74})));
    const ep = new Float32Array(N.edges.length * 6), ec = new Float32Array(N.edges.length * 6), idx = {}; N.nodes.forEach(n => idx[n.id] = n);
    N.edges.forEach((e, i) => { const a = netPos(idx[e[0]]), b = netPos(idx[e[1]]); ep.set([...a, ...b], i * 6); });
    const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(ep, 3)); eg.setAttribute('color', new T.BufferAttribute(ec, 3)); const el = new T.LineSegments(eg, new T.LineBasicMaterial({vertexColors: true, transparent: true, opacity: 0.95})); el.name = 'df-net-edges'; g.add(el);
    // pulses travelling along each edge (direction = who acts on whom)
    const pp = new Float32Array(N.edges.length * 3), pc = new Float32Array(N.edges.length * 3), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({size: 0.12, vertexColors: true, transparent: true, depthWrite: false})); pts.frustumCulled = false; g.add(pts);
    // labels: one atlas, one merged geometry (labels face the rotunda entrance, tilted toward a standing visitor)
    const cv = document.createElement('canvas'), LW = 512, LH = 64, nl = N.nodes.length; cv.width = LW * 2; cv.height = LH * Math.ceil(nl / 2); const cx = cv.getContext('2d');
    N.nodes.forEach((n, i) => { const x = (i % 2) * LW, y = Math.floor(i / 2) * LH; cx.fillStyle = 'rgba(8,19,32,0.9)'; cx.fillRect(x + 2, y + 2, LW - 4, LH - 4); cx.fillStyle = N.groups[n.g][1]; cx.fillRect(x + 2, y + 2, 8, LH - 4);
      cx.fillStyle = '#f4f8fb'; cx.font = 'bold 27px system-ui, sans-serif'; cx.textBaseline = 'middle'; cx.fillText(n.l, x + 20, y + LH / 2 + 1, LW - 32); });
    const tex = new T.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace; else tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const rows = Math.ceil(nl / 2), pos = [], uv = [], ix = []; const qw = 1.15, qh = 0.145, tilt = -0.35;
    N.nodes.forEach((n, i) => { const [x, y, z] = netPos(n), u0 = (i % 2) / 2, u1 = u0 + 0.5, v1 = 1 - Math.floor(i / 2) / rows, v0 = v1 - 1 / rows, yy = y + 0.24, dz = Math.sin(tilt) * qh / 2, dy = Math.cos(tilt) * qh / 2, b = pos.length / 3;
      pos.push(x - qw / 2, yy - dy, z - dz + 0.1, x + qw / 2, yy - dy, z - dz + 0.1, x + qw / 2, yy + dy, z + dz + 0.1, x - qw / 2, yy + dy, z + dz + 0.1); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); lg.setIndex(ix);
    const lm = new T.Mesh(lg, new T.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, side: T.DoubleSide})); lm.name = 'df-net-labels'; g.add(lm);
    const net = {g, nb, el, ec, eg, pts, pp, pc, pg, t: 0}; st.net = net; colorNet(net); return net; }
  function colorNet(net) { const N = D.network, sel = st.sel, c = new THREE.Color();
    N.edges.forEach((e, i) => { const on = !sel || e[0] === sel || e[1] === sel; c.set(N.kinds[e[3]][1]).multiplyScalar(on ? 1 : 0.15); net.ec.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6); net.pc.set(on ? [c.r, c.g, c.b] : [0, 0, 0], i * 3); });
    net.eg.attributes.color.needsUpdate = true; net.pg.attributes.color.needsUpdate = true;
    N.nodes.forEach((n, i) => { const on = !sel || sel === n.id || N.edges.some(e => (e[0] === sel && e[1] === n.id) || (e[1] === sel && e[0] === n.id)); net.nb.setColorAt(i, c.set(N.groups[n.g][1]).multiplyScalar(on ? 1 : 0.25)); });
    if (net.nb.instanceColor) net.nb.instanceColor.needsUpdate = true; }
  function tickNet(dt) { const net = st.net; if (!net) return; net.t = (net.t + dt * 0.45) % 1; const N = D.network, idx = {}; N.nodes.forEach(n => idx[n.id] = n);
    N.edges.forEach((e, i) => { const a = netPos(idx[e[0]]), b = netPos(idx[e[1]]), f = (net.t + i * 0.137) % 1; net.pp.set([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], i * 3); }); net.pg.attributes.position.needsUpdate = true; }
  function lecternButton() { const sc = document.querySelector('a-scene'), w = WINGS.find(q => q.id === 'rot'); if (!sc || !w || !w.lectern) return; const root = document.createElement('a-entity'); const [wx, wz] = toW(w.x, w.z);
    root.setAttribute('position', wx + ' ' + st.floor + ' ' + wz); root.setAttribute('rotation', '0 ' + (w.ang * 180 / Math.PI) + ' 0'); sc.appendChild(root); st.nodeRoot = root;
    const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'df-learn-jump'); e.setAttribute('position', '0 1.06 ' + (w.lectern.lz + 0.06)); e.setAttribute('rotation', (-0.55 * 180 / Math.PI).toFixed(2) + ' 0 0');
    e.setAttribute('geometry', 'primitive: box; width: 1.8; height: 0.52; depth: 0.12'); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false'); e.dataset.board = 'lectern';
    e.addEventListener('click', ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); jump('dinosaur'); }); root.appendChild(e); btnEls.push(e); }
  function nodeButtons() { const sc = document.querySelector('a-scene'), w = WINGS.find(q => q.id === 'rot'); if (!sc || !w) return; const root = document.createElement('a-entity'); const [wx, wz] = toW(w.x, w.z);
    root.setAttribute('position', wx + ' ' + st.floor + ' ' + wz); root.setAttribute('rotation', '0 ' + (w.ang * 180 / Math.PI) + ' 0'); sc.appendChild(root); st.nodeRoot = root;
    D.network.nodes.forEach(n => { const [x, y, z] = netPos(n), e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'df-net3d-' + n.id); e.setAttribute('position', x + ' ' + y + ' ' + (z + TZ));
      e.setAttribute('geometry', 'primitive: box; width: 0.7; height: 0.32; depth: 0.3'); e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false'); e.dataset.board = 'net3d';
      e.addEventListener('click', ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); selectNode(n.id); }); root.appendChild(e); btnEls.push(e); }); }
  function selectNode(id) { st.sel = st.sel === id ? null : id; const B = st.boards.rot; if (B) { const t = B.def.tabs.findIndex(x => x.id === 'network'); B.tab = t; B.page = 0; draw(B); } if (st.net) colorNet(st.net);
    const n = D.network.nodes.find(q => q.id === id); hud(st.sel && n ? 'Oversight network: ' + n.l : 'Oversight network: all links'); }

  /* ---------- actions ---------- */
  function act(bid, id) { const B = st.boards[bid]; if (!B) return; const tabId = B.def.tabs[B.tab].id;
    if (id.startsWith('tab:')) { const t = B.def.tabs.findIndex(x => x.id === id.slice(4)); if (t >= 0) { B.tab = t; B.page = 0; } }
    else if (id === 'next' || id === 'prev') { const n = B.def.tabs[B.tab].pages.length; if (n > 1) B.page = (B.page + (id === 'next' ? 1 : n - 1)) % n; else { B.tab = (B.tab + (id === 'next' ? 1 : B.def.tabs.length - 1)) % B.def.tabs.length; B.page = 0; } }
    else if (id.startsWith('jump:')) { const j = id.split(':')[1]; jump(j); return; }
    else if (id === 'web') { const url = B.def.url || WEB + (B.def.web || ''); if (inVR()) hud('Web page: vr.joshfreeman.org/raynham' + url); else window.open(url, '_blank', 'noopener'); return; }
    else if (id.startsWith('go:')) { if (tabId !== 'welcome') return; goWing(id.slice(3)); return; }
    else if (id.startsWith('node:')) { if (tabId !== 'network') return; selectNode(id.slice(5)); return; }
    draw(B); }
  st.act = act; st.select = selectNode; st.draw = () => Object.values(st.boards).forEach(draw);

  /* ---------- per-frame tick ---------- */
  let accN = 0;
  if (window.AFRAME && !AFRAME.components['demographic-futures']) AFRAME.registerComponent('demographic-futures', {tick: function (t, dtMs) { if (!st.ready || !grp.visible) return; const dt = Math.min(0.1, (dtMs || 16) / 1000);
    accN += dt; if (accN > (LITE ? 0.066 : 0.033)) { const cp = camPos(); if (cp && st.net && Math.hypot(cp.x - (C.x), cp.z - (C.z - 38)) < 40) tickNet(accN); accN = 0; } }});
  (function attach() { const sc = document.querySelector('a-scene'); if (!sc || !window.AFRAME) return setTimeout(attach, 300); sc.setAttribute('demographic-futures', ''); })();

  /* ---------- lazy load / visibility ---------- */
  function wait(fn) { const t0 = Date.now(); (function go() { if (window.W3D_READY && W3D.root && W3D.terrainH && window.THREE) return setTimeout(fn, 1500); if (Date.now() - t0 > 300000) return; setTimeout(go, 300); })(); }
  let relevel = 0, loading = false;
  function loadData() { if (D || loading) return; loading = true; fetch(WEB + 'data.json').then(r => r.json()).then(j => { D = st.data = j; loading = false; }).catch(e => { loading = false; console.warn('demographic data', e && e.message); }); }
  function nightN() { try { return (W3D.night && typeof W3D.night.n === 'number') ? W3D.night.n : 0; } catch (e) { return 0; } }
  function dimNight() { const n = nightN(), e = 0.04 + n * 0.14; (st.boardMats || []).forEach(m => { m.emissiveIntensity = e; }); if (st.signMat) st.signMat.emissiveIntensity = e; }
  function loop() { const cp = camPos(); if (!cp || !W3D.root) return; const dB = Math.hypot(cp.x - C.x, cp.z - C.z);
    if (!D && dB < 1200) loadData();
    if (!st.ready && D && dB < 700 && !st.failed && W3D.patchH && W3D.patchH(C.x, C.z) !== null) { try { build(); } catch (e) { console.error('demographic build', e && e.stack || e); st.failed = true; } }
    if (st.ready) { const v = dB < 900; if (grp.visible !== v) grp.visible = v; dimNight();
      for (const e of btnEls) { const o = e.object3D; if (!o) continue; const B = st.boards[e.dataset.board]; const want = dB < 70 && (!e.dataset.tab || (B && B.def.tabs[B.tab].id === e.dataset.tab)); if (o.visible !== want) o.visible = want; }
      if (dB < 300 && relevel < 30) { relevel++; const gl = groundLevel(); if (Math.abs(gl - st.gl) > 0.04) { place(gl); console.log('demographic re-level', gl.toFixed(2)); } } } }
  wait(() => { loop(); setInterval(loop, 1000); });

  /* ---------- spots + menus ---------- */
  function tpLocal(lx, lz, yawRad) { const [x, z] = toW(lx, lz); W3D.teleportTo(x, st.ready ? st.floor : undefined, z, yawRad * 180 / Math.PI); }
  function goWing(id, tab) { const w = WINGS.find(q => q.id === id); if (!w || !w.spot) return; const [px, pz] = rot(w.spot.lx, w.spot.lz, w.ang); tpLocal(w.x + px, w.z + pz, w.ang);
    if (tab) { const B = st.boards[id]; if (B) { const t = B.def.tabs.findIndex(x => x.id === tab); if (t >= 0) { B.tab = t; B.page = 0; draw(B); } } } hud(w.name + (id === 'studio' ? ': movies & TV here; music & music videos on the Studio Stage to your right' : ': tabs and Prev / Next are along the bottom of the board')); }
  function go(where, tab) { const cp = camPos(); if (window.JFVR && JFVR.fly) { JFVR.fly = false; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: OFF'); }
    const run = () => { if (where === 'plaza') { tpLocal(0, 16, 0); hud('Demographic Futures & Family Program: the directory board is ahead; wings all around the plaza'); } else if (where === 'media') { tpLocal(30, -26, Math.atan2(-30, 26) + Math.PI); hud('Media & Culture Studio (left) and the Studio Stage (right)'); } else goWing(where, tab); };
    if (!st.ready) { const [x, z] = toW(0, 30); W3D.teleportTo(x, undefined, z, 0); st.pending = () => setTimeout(run, 300); let n = 0; const iv = setInterval(() => { loop(); if (st.ready || ++n > 240) clearInterval(iv); }, 500); }
    else setTimeout(run, 150); }
  W3D.spots = W3D.spots || {};
  W3D.spots['demographic-futures'] = W3D.spots['family-program'] = W3D.spots.demographics = W3D.spots['birth-rate'] = () => go('plaza');
  W3D.spots['schools-dinosaurs'] = W3D.spots['school-field-trips'] = W3D.spots['field-trips'] = W3D.spots['stem-field-trips'] = W3D.spots['learning-rotunda'] = () => go('rot', 'trips');
  W3D.spots['prehistoric-scale'] = W3D.spots['dinosaur-scale'] = () => go('rot', 'dino');
  W3D.spots['hockomock-learning'] = W3D.spots['hockomock-swamp-learning'] = () => go('rot', 'swamp');
  W3D.spots['family-courts'] = W3D.spots['family-network'] = W3D.spots['family-agencies'] = () => go('rot', 'trips');   // old links land on the learning rotunda
  W3D.spots['relationship-insurance'] = W3D.spots['family-economics'] = () => go('hall', 'insurance');
  W3D.spots['family-media'] = W3D.spots['family-studio'] = () => go('studio', 'movies');
  W3D.spots['family-biotech'] = W3D.spots['neonatal-research'] = () => go('bio');
  st.go = go;
  const MENU = [['demographic-futures', 'Demographic Futures & Family Program', 'Demographic Futures'], ['relationship-insurance', 'Family Economics & Relationship Insurance', 'Relationship Insurance'],
    ['schools-dinosaurs', 'Schools, Dinosaurs & Hockomock Swamp', 'Schools & Dinosaurs'], ['family-media', 'Family Media Studio (movies, TV, music)', 'Family Media Studio']];
  window.FP_DEMOGRAPHIC_MENU = MENU;
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label, short]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); }); const gb = document.querySelector('#gs-exh .jf-body'); (gb || inbox).appendChild(b); }
      const id = 'jfv-df-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#ffd27a');
        const t = document.createElement('a-text'); t.setAttribute('value', short); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); }); bar.appendChild(p); } });
    if (inbox && !document.getElementById('dfreadlink')) { const a = document.createElement('a'); a.id = 'dfreadlink'; a.href = WEB; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Demographic Futures & Family Program'; inbox.appendChild(a); } }
  const mi = setInterval(() => { if (document.getElementById('vrbar') || document.getElementById('jf-inbox')) menus(); }, 1500); setTimeout(() => clearInterval(mi), 180000);
})();
