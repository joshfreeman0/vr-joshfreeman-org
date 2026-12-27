/* Raynham Technology - Grok Bot Ideas & Roadmap wall (the owner, Mon Nov 30 2026: "add elon's grokbot suggestions to Raynham pond
   technology continuously, from past to present to future ... including his retweets").
   A freestanding display wall on the launch field, just south of the Planetary Intelligence deck (wall centre x 648 z 910, facing north).
   Shows the real @elonmusk Grok Bot posts / quotes / replies / retweets from /raynham/vr/tech/grokbot-ideas.json (the same feed the web page
   /raynham/vr/tech/grokbot/ reads, extended by the watcher routine) plus the "From his posts to Raynham" roadmap.
   Controls on the wall's bottom strip (VR lasers + desktop mouse): Prev, Next, Roadmap, Timeline, Filter (All / His own words /
   Retweets / topics), Web page. One canvas texture, redrawn only when the page changes; feed loads within 150 m; hidden beyond 600 m;
   1536 px canvas on Quest / lite, 2048 px otherwise. Solid platform (gHooks), wall + posts block walking (bHooks).
   Go-to: "Grok Bot Ideas" (?spot=grokbot-ideas, also grok-bot-ideas / elon-ideas); a menu button is added next to Planetary Intelligence. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE || /OculusBrowser|Quest/i.test(navigator.userAgent);
  const C = {x: 648, z: 909};
  const PL = {x0: -4.6, x1: 4.6, z0: -3.8, z1: 1.8, h: 0.18};
  const BD = {z: 1.25, w: 7.2, h: 4.05, bottom: 0.55, th: 0.16};
  const CW = LITE ? 1536 : 2048, CH = Math.round(CW * 9 / 16), S = CW / 2048;
  const FEED = '/raynham/vr/tech/grokbot-ideas.json';
  const st = W3D.grokIdeas = {ready: false, view: 'road', page: 0, filter: 0, feed: null};
  W3D.keepOut = (W3D.keepOut || []).concat([{x: C.x, z: C.z, r: 8, name: 'Grok Bot Ideas'}]);
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  function wait(fn) { const t0 = Date.now(); (function go() {
    if (window.W3D_READY && W3D.root && W3D.terrainH && window.THREE) return setTimeout(fn, 1800);
    if (Date.now() - t0 > 240000) return; setTimeout(go, 300); })(); }

  /* ---------- feed ---------- */
  function load() { if (st.loading) return; st.loading = true;
    fetch(FEED + '?v=' + Math.floor(Date.now() / 600000)).then(r => r.json()).then(f => { st.feed = f; buildFilters(); draw(); })
      .catch(e => { st.loading = false; console.warn('grokideas feed', e && e.message); }); }
  function buildFilters() { const f = st.feed; st.filters = [{l: 'All posts', f: () => true}, {l: 'His own words', f: i => i.k !== 'retweet'}, {l: 'Retweets', f: i => i.k === 'retweet'}];
    for (const [k, l] of Object.entries(f.cats)) { const n = f.items.filter(i => i.c.includes(k)).length; if (n >= 8) st.filters.push({l, f: i => i.c.includes(k)}); } }
  const rows = () => st.feed ? st.feed.items.filter(st.filters[st.filter].f) : [];
  const PER = 6, RPER = 6;
  const pages = () => st.view === 'road' ? Math.max(1, Math.ceil((st.feed ? st.feed.roadmap.length : 1) / RPER)) : Math.max(1, Math.ceil(rows().length / PER));

  /* ---------- drawing ---------- */
  let cv, cx, tex;
  const BTN = [{id: 'prev', l: '\u25C0 Prev', u0: .015, u1: .135}, {id: 'next', l: 'Next \u25B6', u0: .145, u1: .265}, {id: 'road', l: 'Roadmap', u0: .29, u1: .41},
    {id: 'time', l: 'Timeline', u0: .42, u1: .54}, {id: 'filter', l: 'Filter', u0: .565, u1: .83}, {id: 'web', l: 'Web page', u0: .855, u1: .985}];
  const BV = {v0: .905, v1: .975};
  function font(px, w) { return (w || '') + ' ' + Math.round(px * S) + 'px Georgia, "Times New Roman", serif'; }
  function wrap(t, x, y, mw, lh, maxL) { const words = String(t || '').replace(/\s+/g, ' ').trim().split(' '); let line = '', n = 0;
    for (let i = 0; i < words.length; i++) { const test = line ? line + ' ' + words[i] : words[i];
      if (cx.measureText(test).width > mw && line) { if (n === maxL - 1) { let l = line; while (cx.measureText(l + ' \u2026').width > mw && l.length) l = l.slice(0, -1); cx.fillText(l + ' \u2026', x, y + n * lh); return n + 1; }
        cx.fillText(line, x, y + n * lh); n++; line = words[i]; } else line = test; }
    if (line) { cx.fillText(line, x, y + n * lh); n++; } return n; }
  function rr(x, y, w, h, r, fill) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); cx.fillStyle = fill; cx.fill(); }
  const KC = {original: '#8a3434', quote: '#7a6328', reply: '#563a66', retweet: '#454b80'};
  function draw() { if (!cx) return; const W = CW, H = CH, f = st.feed;
    cx.fillStyle = '#0d1a14'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#e8c56b'; cx.fillRect(0, 0, W, 6 * S); cx.fillRect(0, H - 6 * S, W, 6 * S);
    cx.textBaseline = 'top'; cx.fillStyle = '#e8c56b'; cx.font = font(25, 'bold'); cx.fillText('RAYNHAM TECHNOLOGY', 40 * S, 26 * S);
    cx.fillStyle = '#f3ecd9'; cx.font = font(58, 'bold'); cx.fillText('Grok Bot Ideas & Roadmap', 40 * S, 58 * S);
    cx.font = font(24); cx.fillStyle = '#cbbf9f';
    const sub = !f ? 'Loading the feed\u2026' : st.view === 'road' ? 'From his posts to Raynham: what is live, and what is next' : (st.filters[st.filter].l + ': ' + rows().length + ' of ' + f.count + ' @elonmusk posts & retweets, newest first');
    cx.fillText(sub, 40 * S, 128 * S);
    cx.textAlign = 'right'; cx.fillText('Page ' + (st.page + 1) + ' / ' + pages() + (f ? '   \u00B7   updated ' + f.updated : ''), W - 40 * S, 128 * S); cx.textAlign = 'left';
    const top = 172 * S, gx = 40 * S, gw = (W - 120 * S) / 2, gh = (BV.v0 * H - top - 30 * S) / 3;
    if (f && st.view === 'road') { const R = f.roadmap.slice(st.page * RPER, st.page * RPER + RPER);
      R.forEach((r, i) => { const x = gx + (i % 2) * (gw + 40 * S), y = top + Math.floor(i / 2) * (gh + 12 * S); rr(x, y, gw, gh, 14 * S, '#16281f');
        rr(x + 16 * S, y + 14 * S, 120 * S, 34 * S, 17 * S, r.status === 'done' ? '#3fb37f' : '#5a6b8a'); cx.fillStyle = r.status === 'done' ? '#04130b' : '#fff'; cx.font = font(20, 'bold');
        cx.textAlign = 'center'; cx.fillText(r.status === 'done' ? 'LIVE' : 'NEXT UP', x + 76 * S, y + 21 * S); cx.textAlign = 'left';
        cx.fillStyle = '#cbbf9f'; cx.font = font(20); cx.fillText('@elonmusk \u00B7 ' + r.date, x + 150 * S, y + 21 * S);
        cx.fillStyle = '#f3ecd9'; cx.font = font(25, 'italic'); const n = wrap('\u201C' + r.quote.replace(/^\?\?\s*/, '') + '\u201D', x + 18 * S, y + 60 * S, gw - 36 * S, 31 * S, 2);
        cx.fillStyle = '#a9e0bf'; cx.font = font(21); wrap(r.fp, x + 18 * S, y + 66 * S + n * 31 * S, gw - 36 * S, 26 * S, 3); }); }
    else if (f) { const P = rows().slice(st.page * PER, st.page * PER + PER);
      P.forEach((p, i) => { const x = gx + (i % 2) * (gw + 40 * S), y = top + Math.floor(i / 2) * (gh + 12 * S); rr(x, y, gw, gh, 14 * S, '#16281f');
        const lab = p.k === 'original' ? 'POST' : p.k.toUpperCase(); cx.font = font(19, 'bold'); const lw = cx.measureText(lab).width + 24 * S;
        rr(x + 16 * S, y + 14 * S, lw, 32 * S, 6 * S, KC[p.k] || '#2b4a3a'); cx.fillStyle = '#fff'; cx.fillText(lab, x + 28 * S, y + 21 * S);
        cx.fillStyle = '#cbbf9f'; cx.font = font(20); cx.fillText(p.d + (p.a ? (p.k === 'retweet' ? '  \u00B7  retweeting @' : p.k === 'reply' ? '  \u00B7  replying to @' : '  \u00B7  quoting @') + p.a : ''), x + 28 * S + lw, y + 21 * S);
        let yy = y + 58 * S, left = 6;
        if (p.e) { cx.fillStyle = '#f3ecd9'; cx.font = font(25, 'bold'); const n = wrap(p.e, x + 18 * S, yy, gw - 36 * S, 30 * S, p.t ? 2 : 6); yy += n * 30 * S + 6 * S; left -= n; }
        if (p.t && left > 0) { cx.fillStyle = '#e6dcc2'; cx.font = font(22); const n2 = wrap(p.t, x + 32 * S, yy, gw - 52 * S, 27 * S, left); cx.fillStyle = '#e8c56b77'; cx.fillRect(x + 18 * S, yy, 4 * S, n2 * 27 * S - 4 * S); } });
      if (!P.length) { cx.fillStyle = '#cbbf9f'; cx.font = font(28); cx.fillText('No posts in this filter.', gx, top + 20 * S); } }
    // control strip
    for (const b of BTN) { const x = b.u0 * W, y = BV.v0 * H, w = (b.u1 - b.u0) * W, h = (BV.v1 - BV.v0) * H, on = (b.id === 'road' && st.view === 'road') || (b.id === 'time' && st.view === 'time');
      rr(x, y, w, h, 10 * S, on ? '#e8c56b' : '#2b4a3a'); cx.fillStyle = on ? '#0d1a14' : '#f3ecd9'; cx.font = font(24, 'bold'); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(b.id === 'filter' ? 'Filter: ' + (st.filters ? st.filters[st.filter].l : 'All') : b.l, x + w / 2, y + h / 2, w - 16 * S); cx.textAlign = 'left'; cx.textBaseline = 'top'; }
    if (tex) tex.needsUpdate = true; }
  function act(id) { if (!st.feed && id !== 'web') { load(); return; }
    if (id === 'prev') st.page = (st.page - 1 + pages()) % pages();
    else if (id === 'next') st.page = (st.page + 1) % pages();
    else if (id === 'road') { st.view = 'road'; st.page = 0; }
    else if (id === 'time') { st.view = 'time'; st.page = 0; }
    else if (id === 'filter') { st.view = 'time'; st.filter = (st.filter + 1) % st.filters.length; st.page = 0; hud('Filter: ' + st.filters[st.filter].l + ' (' + rows().length + ' posts)'); }
    else if (id === 'web') { const sc = document.querySelector('a-scene'); if (sc && sc.is && sc.is('vr-mode')) hud('Web page: vr.joshfreeman.org/raynham/vr/tech/grokbot/'); else window.open('/raynham/vr/tech/grokbot/', '_blank', 'noopener'); return; }
    draw(); }
  st.act = act;

  /* ---------- build ---------- */
  const floors = [], walls = [];
  function build() {
    const T = THREE, grp = new T.Group(); grp.name = 'grokideas'; grp.position.set(C.x, 0, C.z); W3D.root.add(grp);
    let gmax = -1e9; for (let x = PL.x0; x <= PL.x1; x += 1.5) for (let z = PL.z0; z <= PL.z1; z += 1.4) gmax = Math.max(gmax, W3D.terrainH(C.x + x, C.z + z));
    const Y = st.floor = +(gmax + PL.h).toFixed(3);
    const stone = new T.MeshStandardMaterial({color: 0x5f5b50, roughness: 0.95}), dark = new T.MeshStandardMaterial({color: 0x1d2a24, roughness: 0.7, metalness: 0.3}), gold = new T.MeshStandardMaterial({color: 0xc9a54a, roughness: 0.4, metalness: 0.7});
    const box = (w, h, d, m, x, y, z, nm) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.name = nm || 'gbi'; grp.add(o); return o; };
    const depth = Y - gmax + 0.8; box(PL.x1 - PL.x0, depth, PL.z1 - PL.z0, stone, (PL.x0 + PL.x1) / 2, Y - depth / 2, (PL.z0 + PL.z1) / 2, 'gbi-platform');
    floors.push({x0: PL.x0, x1: PL.x1, z0: PL.z0, z1: PL.z1, y: Y});
    // wall: dark slab, gold frame, two posts, canvas face toward -z (north, toward the deck)
    const by = Y + BD.bottom + BD.h / 2;
    box(BD.w + 0.3, BD.h + 0.3, BD.th, dark, 0, by, BD.z + BD.th / 2, 'gbi-slab');
    for (const s of [-1, 1]) { box(0.28, BD.bottom + BD.h + 0.5, 0.28, dark, s * (BD.w / 2 + 0.3), Y + (BD.bottom + BD.h + 0.5) / 2, BD.z + BD.th / 2, 'gbi-post'); box(0.34, 0.06, 0.34, gold, s * (BD.w / 2 + 0.3), Y + BD.bottom + BD.h + 0.53, BD.z + BD.th / 2); }
    box(BD.w + 0.3, 0.05, 0.05, gold, 0, by + BD.h / 2 + 0.16, BD.z - 0.01); box(BD.w + 0.3, 0.05, 0.05, gold, 0, by - BD.h / 2 - 0.16, BD.z - 0.01);
    walls.push({x0: -BD.w / 2 - 0.5, x1: BD.w / 2 + 0.5, z0: BD.z - 0.05, z1: BD.z + BD.th + 0.1, y0: Y, y1: Y + BD.bottom + BD.h + 0.5});
    cv = st.canvas = document.createElement('canvas'); cv.width = CW; cv.height = CH; cx = cv.getContext('2d');
    tex = new T.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace; else tex.encoding = T.sRGBEncoding; tex.anisotropy = LITE ? 2 : 4; tex.generateMipmaps = true;
    const face = new T.Mesh(new T.PlaneGeometry(BD.w, BD.h), new T.MeshBasicMaterial({map: tex, toneMapped: false})); face.name = 'gbi-face';
    face.position.set(0, by, BD.z - 0.012); face.rotation.y = Math.PI; grp.add(face); st.face = face;
    // a soft light pool so the wall reads at night without a real light
    const glow = new T.Mesh(new T.PlaneGeometry(BD.w + 1.5, 3.2), new T.MeshBasicMaterial({color: 0xe8c56b, transparent: true, opacity: 0.07, depthWrite: false}));
    glow.rotation.x = -Math.PI / 2; glow.position.set(0, Y + 0.01, BD.z - 1.7); grp.add(glow);
    draw();
    grp.updateMatrixWorld(true);
    W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || [];
    const near = (x, z) => Math.abs(x - C.x) < 8 && Math.abs(z - C.z) < 8;
    W3D.gHooks.push((x, z, y, g) => { if (!near(x, z)) return null; const lx = x - C.x, lz = z - C.z; let best = null;
      for (const f of floors) if (lx >= f.x0 && lx <= f.x1 && lz >= f.z0 && lz <= f.z1 && f.y <= y + 0.65 && f.y > g && (best === null || f.y > best)) best = f.y; return best; });
    W3D.bHooks.push((x, z, y) => { if (!near(x, z)) return false; const lx = x - C.x, lz = z - C.z;
      for (const w of walls) if (lx > w.x0 - 0.2 && lx < w.x1 + 0.2 && lz > w.z0 - 0.2 && lz < w.z1 + 0.2 && w.y1 > y + 0.35 && w.y0 < y + 1.7) return true; return false; });
    // clickable controls over the drawn strip (plane faces -z, so canvas u runs toward -x)
    const sc = document.querySelector('a-scene'); st.btnEls = [];
    if (sc) for (const b of BTN) { const u = (b.u0 + b.u1) / 2, v = (BV.v0 + BV.v1) / 2;
      const wx = C.x - (u - 0.5) * BD.w, wy = by + (0.5 - v) * BD.h, wz = C.z + BD.z - 0.05;
      const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'gbi-' + b.id);
      e.setAttribute('position', wx.toFixed(3) + ' ' + wy.toFixed(3) + ' ' + wz.toFixed(3)); e.setAttribute('rotation', '0 180 0');
      e.setAttribute('geometry', 'primitive: box; width: ' + ((b.u1 - b.u0) * BD.w).toFixed(3) + '; height: ' + ((BV.v1 - BV.v0) * BD.h).toFixed(3) + '; depth: 0.05');
      e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
      e.addEventListener('click', () => act(b.id)); sc.appendChild(e); st.btnEls.push(e); }
    const cam = new T.Vector3(); let dist = 1e9;
    setInterval(() => { const s = document.querySelector('a-scene'); if (s && s.camera) { s.camera.getWorldPosition(cam); dist = Math.hypot(cam.x - C.x, cam.z - C.z); }
      const v = dist < 600; if (grp.visible !== v) grp.visible = v;
      for (const e of st.btnEls) { const o = e.object3D; if (o && o.visible !== (dist < 40)) o.visible = dist < 40; }
      if (dist < 150) load(); }, 1000);
    let tris = 0, meshes = 0; grp.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    st.tris = tris; st.meshes = meshes; st.group = grp; st.walls = walls; st.floors = floors; st.ready = true;
    console.log('grokideas ready', JSON.stringify({tris, meshes, floor: Y, canvas: CW}));
  }
  /* ---------- spots + menu ---------- */
  W3D.spots = W3D.spots || {};
  const go = () => { if (!st.ready) return setTimeout(go, 400); load();
    if (window.JFVR && JFVR.fly) { JFVR.fly = false; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: OFF'); }
    W3D.teleportTo(C.x, st.floor, C.z - 3.0, 180); hud('Grok Bot Ideas & Roadmap: Prev / Next, Roadmap, Timeline and Filter are on the bottom of the wall'); };
  W3D.spots['grokbot-ideas'] = W3D.spots['grok-bot-ideas'] = W3D.spots['elon-ideas'] = go;
  function menu() { if (document.getElementById('gbi-menu')) return true; const pi = document.querySelector('#ui button[data-w="rockets"]'); if (!pi) return false;
    const b = document.createElement('button'); b.id = 'gbi-menu'; b.type = 'button'; b.textContent = 'Grok Bot Ideas & Roadmap (Elon\u2019s posts)';
    b.addEventListener('click', ev => { ev.stopPropagation(); if (W3D.active === false || (W3D.root && !W3D.root.visible)) { pi.click(); setTimeout(go, 900); } else go(); });
    pi.insertAdjacentElement('afterend', b); return true; }
  let mt = 0; const mi = setInterval(() => { menu(); if (++mt > 40) clearInterval(mi); }, 3000);
  wait(() => { try { build(); } catch (e) { console.error('grokideas', e && e.stack || e); } });
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (/^(grokbot-ideas|grok-bot-ideas|elon-ideas)$/.test(sp)) wait(() => setTimeout(go, 2600));
})();
