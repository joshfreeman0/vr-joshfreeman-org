/* Left-wrist rooms menu (Dec 2 2026: "Mars Colony has a much better menu when you turn your left wrist - make the
   Raynham venue system easy to read like that").  Modelled on Mars Colony's wrist.js (the Mars Colony wrist menu).
   - Quest: turn your LEFT palm toward your face or up (same test as Mars Colony: palm-to-eyes > 0.55 or palm-up > 0.82 to show,
     both below 0.30 / 0.57 to hide) and a solid panel opens just above your hand: always upright, turned to face your eyes, never
     closer than 35 cm (the Quest near plane is 15-25 cm).  Turn the wrist away and it closes.  Nothing navigates away or touches the XR session.
   - One opaque canvas (1024 x 1368, mipmapped, 3400 px per metre): title + Voice button, 15 category buttons (Pond & Palace, Museums & Arts,
     Campus & Sports, Transport, Space & Science (with SpaceX inside), Family & Learning, Bank & Offices, Worlds & Rooms, Raynham & Taunton, Boston, Earth & Europe,
     Plans & Papers, Friends, More), then a 2 x 6 grid of big rooms (38 px bold white text on dark colour, shrinks / wraps for long names), Prev / Next
     paging and a "Full menu" button that opens the old tabbed menu.  Point with the RIGHT laser and pull the trigger.
   - Every room is the existing destination: spots go through goWorld(spot) (the same call as ?spot=...), everything else clicks the
     same 2D / VR menu button, so nothing is hard-coded to coordinates.  Anything the curated lists don't know (new buildings other
     modules add to the 2D menu) lands in "More", so no destination is ever unreachable.  Rooms whose spot is missing are hidden.
   - The panel entity is a `.btn` + data-blocker, so vrpointer.js stops the beam on it (dot on the panel) and easymove.js never starts a
     floor glide from a click on it; hover is drawn in the canvas.  Left-hand clicks are ignored.
   - friends.js's old wrist panel steps aside while this one is loaded (W3D.wristMenu.ready).  Desktop / phone 2D menu is unchanged.
   Test hooks: W3D.wristMenu (show, cat, items, hits, act), W3D.wristMenu._force = true lets it run outside an XR session. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const T = window.THREE;
  const CW = 1024, CH = 1368, PW = 0.30, PH = PW * CH / CW, MIN_DIST = 0.35;
  const FONT = 'Verdana, Arial, sans-serif';
  const hud = t => { if (W3D.toast) W3D.toast(t, 2000); else if (window.JFVR && JFVR.hud) JFVR.hud(t); };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* ---------------- categories and curated rooms: [key, label]; key = spot (w:) | button id (id:) | VR menu id (v:) | room (room:) | button text (text:), '|' = fallbacks ---------------- */
  const CATS = [
    ['pond', 'Pond & Palace', '#0f5a70'], ['history', 'Area History', '#7a5a2a'], ['museums', 'Museums & Arts', '#6a2f8a'], ['campus', 'Campus & Sports', '#1d6a3a'],
    ['transport', 'Transport', '#9a4a12'], ['space', 'Space & Science', '#3a2f9a'], ['family', 'Family & Learning', '#9a2a5a'],
    ['bank', 'Bank & Offices', '#7a5a0a'], ['worlds', 'Worlds & Rooms', '#1a6a6a'], ['towns', 'Raynham & Taunton', '#566614'],
    ['boston', 'Boston', '#6a2a3a'], ['europe', 'Earth & Europe', '#2a5a8a'], ['plans', 'Plans & Papers', '#3a4a5a'],
    ['more', 'More', '#4a4a4a']];   // Friends category + Voice button removed Dec 6 2026 with multiplayer
  const BOS = () => (window.FP_BOSAREA || []).map(([k, l]) => ['w:bos-' + k, l]);
  const LDN = () => (window.FP_LDNAREA || []).map(([k, l]) => ['w:ldn-' + k, l]);
  const SW = tab => (window.FP_SAUCERWORLDS_MENU || []).filter(e => e[2] === tab || (tab === 'space' && e[0] === 'saucer-port')).map(([k, l]) => ['w:' + k, l]);   // saucerfleet.js flying-saucer destinations
  const GL = () => (window.FP_GREATLAKES_MENU || []).map(([k, l]) => ['w:' + k, l]);   // greatlakes.js: Chicago + Detroit
  const MW = () => (window.FP_METALWORK_MENU || []).map(([k, l]) => ['w:' + k, l]);   // metalgate.js (Metalwork Heritage Quarter)
  const PWK = () => (window.FP_PONDWALK_MENU || []).map(([k, l]) => ['w:' + k, l]);   // pondwalkgate.js (Raynham Park Walk)
  const FGCM = () => (window.FP_FGC_MENU || []).map(([k, l]) => ['w:' + k, l]);   // fowlinggreen.js (suites + railroad tunnel)
  const IWM = () => (window.FP_IRONWORKS_MENU || []).map(([k, l]) => ['w:' + k, l]);   // fp-ironworks.js (Leonard Iron Works)
  const JUM = () => (window.FP_JUSTICE_MENU || []).map(([k, l]) => ['w:' + k, l]);   // fp-justice.js (Watch House & Courthouse)
  const CUR = {
    history: [['w:open-heritage', 'Raynham history: Keys to the Pond'], ['w:keys-to-the-past', 'The pond in the past'], ['w:keys-to-the-present', 'The pond today'], ['w:keys-to-the-future', 'Restoring the pond'], ['w:plan', 'Restoration plan & timeline'], ['w:lake-extent', 'Restored lake overview'], ['w:raynham', 'Raynham Center'], ['w:raynham-church', 'Raynham Stone Church'], ['w:raynham-town-hall', 'Raynham Town Hall'], ['w:legion405', 'American Legion Post 405'], ['w:pond-walk-memorial', 'Memorial Plaza'], ['w:first-light', 'First Light Welcome Center'], ['w:wampanoag-museum', 'Museum of the Wampanoag'], ['w:taunton-library', 'Taunton Library'], ['w:metalwork-heritage', 'Metalwork Heritage Quarter'], ['w:bridgewater', 'Bridgewater Heritage Hall'], ['w:pond-walk-memorial', 'Wampanoag history (Honor Wall)']],
    pond: [['w:home', 'Pond view'], ['w:pyramid', 'Pyramid park'], ['w:houseboat', 'Houseboat'],
      ['w:greenhouse', 'Greenhouse'], ['w:pond-dock', 'Pond Dock'], ['w:rocket-pad', 'Rocket Pad (by the Bank)'], ['w:dino-park|w:dinosaurs', 'Dinosaur Park'], ['*', PWK], ['*', FGCM], ['id:pharosbtn|v:pharosvr', 'Pharos top'], ['w:lake-extent', 'Restored lake overview'],
      ['id:palaislink|v:jfv-palais', "Palais de l'Étang du Roi"], ['text:forecourt', 'Palais forecourt'], ['text:aerial over the hill', 'Palais hill (aerial)'],
      ['text:Église: basement kitchen & cafeteria', 'Église kitchen & café']],
    museums: [['w:multi-artist-gallery', 'Art Museum & Exhibition Hall'], ['id:gallerylink', 'Art Gallery'], ['w:north-gallery', 'North Gallery'], ['w:visiting-artists', 'Visiting Artists'], ['w:pondside-museum', 'Pondside Museum'],
      ['w:open-heritage', 'Keys to Raynham'], ['w:keys-to-the-past', 'Keys: the Past'], ['w:keys-to-the-present', 'Keys: the Present'], ['w:keys-to-the-future', 'Keys: the Future'],
      ['w:founders', 'Founders Hall'], ['w:gemini-xii', 'Gemini XII & Space Collection'], ['w:walker', 'Walker Memorial'], ['w:taunton-library', 'Taunton Library']],
    campus: [['w:bsu-campus', 'Campus & Boyden Hall'], ['w:bsu-station', 'Bridgewater Station'], ['w:bsu-tinsley-center', 'Tinsley Center'], ['w:bsu-sporting-center', 'Indoor Athletic Complex'],
      ['w:bsu-tennis-center', 'Tennis Complex'], ['w:bsu-spa', 'Wellness & Recovery Spa'], ['w:bsu-dance', 'Dance Complex'], ['w:bsu-swenson', 'Swenson Field'], ['w:bsu-tennis', 'BSU Tennis (plan)'],
      ['w:linden-court-tennis', 'Linden St Court Tennis'], ['w:king-philip-tennis', 'King Philip Tennis'], ['w:raynham-ms-tennis', 'Raynham MS Tennis'], ['w:davol-park', 'Davol Park pickleball'],
      ['w:widett-plans', 'Widett Circle Stadium (plans room)'], ['id:ctlink-charleston|v:jfv-ct-charleston', 'Court tennis: Charleston'], ['id:ctlink-newport|v:jfv-ct-newport', 'Court tennis: Newport'],
      ['id:ctlink-boston|v:jfv-ct-boston', 'Court tennis: Boston']],
    transport: [['w:widett-station', 'Widett stadium station'], ['w:ama-rail', 'Ama rail hub'], ['w:walker-rail', 'Walker Memorial rail end'], ['text:Raynham depot (train)|v:vr-oldcolony', 'Raynham depot (train)'], ['text:Board & ride the network', 'Ride the rail network'], ['w:bsu-station', 'Bridgewater Station'],
      ['w:train-to-dc', 'Train: Fall River \u2192 Washington DC'], ['w:dc-train-to-fall-river', 'Train: Washington DC \u2192 Fall River'], ['w:dc-union-station', 'Union Station (DC)'],
      ['w:launchpad', 'Launch pad (Bridgewater)'], ['w:rocket-pad', 'Rocket Pad (by the Bank)'], ['w:rockets', 'Rocket yard'], ['w:saucer', 'Flying saucer'], ['w:solar-network', 'Solar System Transport'], ['w:moon-base', 'Moon Base'],
      ['w:tesla', 'Tesla'], ['w:tesla-fremont', 'Tesla Fremont'], ['w:giga-texas', 'Giga Texas, Austin'], ['w:giga-nevada', 'Giga Nevada, Reno'], ['w:giga-berlin', 'Giga Berlin'],
      ['w:giga-shanghai', 'Giga Shanghai'], ['w:boring', 'Boring Loop']],
    /* Dec 5 2026 (owner): no person-named tab; the old 'Elon Musk' tab is gone and SpaceX lives inside Space & Science. Tesla sites moved to Transport. */
    space: [['w:spacex|w:starship-catch', 'SpaceX'], ['w:tesseract-si', 'Tesseract SI Crew Training'], ['w:starship-catch', 'Starship Catch Tower'], ['w:starbase', 'Starbase, Texas'], ['w:spacex-hawthorne', 'SpaceX HQ, Hawthorne'],
      ['w:ksc-39a', 'Kennedy LC-39A'], ['w:spacex-roberts-road', 'Roberts Road, Florida'], ['w:spacex-mcgregor', 'McGregor test site'], ['w:musk-display', 'SpaceX, Tesla & xAI Wing'],
      ['id:marsgo|v:jfv-marsgo', 'Mars Colony'], ['w:rocket-pad', 'Rocket Pad (by the Bank)'], ['w:launchpad', 'Launch pad (Bridgewater)'], ['w:rockets', 'Rocket yard'], ['w:dino-park|w:dinosaurs', 'Dinosaur Park'], ['w:starfleet', 'Star Fleet base'], ['w:saucer', 'Flying saucer'],
      ['w:gemini-xii', 'Gemini XII & Space Collection'], ['w:moon-base', 'Moon Base'], ['w:solar-network', 'Solar System Network'],
      ['w:jupiter-hub', 'Jupiter System'], ['w:saturn-hub', 'Saturn System'], ['*', () => SW('space')], ['w:planet', 'Planet Labs'],
      ['w:hangar', 'Drone Hangar'], ['id:tessroomlink|v:jfv-tessroom', 'Tesseract room'], ['w:frontier-tech', 'Frontier Tech Watch'],
      ['w:xai-colossus', 'xAI Colossus, Memphis'], ['w:terafab-texas', 'Terafab, Texas'], ['w:terafab', 'Terafab'], ['w:starmind-gigasat', 'Starmind Gigasat, Bastrop'], ['w:starmind', 'Starmind'],
      ['w:solarcity', 'SolarCity']],
    family: [['w:demographic-futures', 'Demographic Futures'], ['w:relationship-insurance', 'Family Economics'], ['w:schools-dinosaurs', 'Schools & Dinosaurs'], ['w:family-media', 'Family Media Studio'],
      ['id:dino-go|w:dinosaur|v:jfv-dino', 'Swamp Dinosaur'], ['w:barn-of-animals', 'Barn of Animals'], ['w:barnyard-garden', 'Barnyard Pets & Garden'], ['w:aquaponics-farm', 'Aquaponics City Farm'],
      ['w:cohousing', 'Cohousing (12 homes)'], ['id:ng-demo|v:jfv-ng-demo', 'Next-Gen Promenade']],
    bank: [['w:terrace', 'Bank terrace'], ['w:hall', 'Banking hall'], ['w:vault', 'Bank vault'], ['w:showcase', 'Wampum World showcase'], ['w:office', "Executive office"], ['w:residence', "Upper suite"],
      ['w:guest', 'Guest apartment'], ['w:conservatory', 'Conservatory'], ['w:propulsion', 'Propulsion hall'], ['w:ufo', 'UFO room'], ['w:unlab', 'UnLAB exhibit'], ['w:cambridge', 'Open Cambridge: Cambridge & MIT']],
    worlds: [['id:ballroomlink|v:jfv-ballroom', 'Grand Ballroom'], ['id:unilink|v:jfv-uni', 'Ballroom Circuit'], ['room:nz', 'New Zealand'], ['room:australia', 'Australia'], ['room:samoa', 'Samoa'], ['room:hawaii', 'Hawaii'], ['room:royal', 'Royal Family room'],
      ['id:tessroomlink|v:jfv-tessroom', 'Tesseract room'], ['id:marsgo|v:jfv-marsgo', 'Mars Colony'], ['id:debhotellink|v:jfv-debhotel', 'Debutante Hotel'], ['w:iceland', 'Iceland Refuge'],
      ['id:wr-home2d|v:jfv-room-back', 'Leave room']],
    towns: [['w:raynham', 'Raynham Center'], ['*', IWM], ['*', JUM], ['w:raynham-town-hall', 'Raynham Town Hall'], ['w:raynham-police', 'Raynham Police'], ['w:raynham-fire', 'Raynham Fire'], ['w:raynham-church', 'Raynham Stone Church'], ['w:dino-park|w:dinosaurs', 'Dinosaur Park'],
      ['w:raynham-lighthouse', 'Raynham Lighthouse'], ['w:dunkin', "Dunkin' (Broadway)"], ['id:marketbasketlink|v:jfv-marketbasket', 'Market Basket'], ['id:aldilink|v:jfv-aldi', 'ALDI'],
      ['w:legion405', 'American Legion Post 405'], ['w:davol-park', 'Davol Park'], ['w:taunton-library', 'Taunton Library'], ['w:taunton-library-reading', 'Library: reading room'],
      ['w:taunton-library-gallery', 'Library: upper gallery'], ['w:taunton-library-basement', 'Library: basement hall'], ['w:taunton-library-wing', 'Library: stack wing'],
      ['w:st-marys-taunton', "St. Mary's, Taunton"], ['w:st-marys-taunton-nave', "St. Mary's: nave"], ['w:st-jude-taunton', 'St. Jude, Taunton'], ['w:st-jude-taunton-nave', 'St. Jude: nave'],
      ['w:bridgewater', 'Corporate Base (Bridgewater)'], ['w:aldensquare', 'Alden Square'], ['*', MW]],
    boston: [['w:walker', 'Walker Memorial'], ['w:widett-stadium', 'Widett Circle Stadium'], ['w:ama-rail', 'Ama rail → Widett → Walker'], ['w:walker-cambridge', 'Walker: Open Cambridge then & now'], ['w:mit-corridor', 'Open Cambridge: MIT & Memorial Drive corridor'], ['w:holy-cross', 'Holy Cross Cathedral'], ['w:holy-cross-nave', 'Holy Cross: nave'], ['*', BOS]],
    europe: [['id:globeearth|v:globevr', 'Whole Earth (fly anywhere)'], ['id:globefind', 'Fly to any place'], ['id:globebuilds', 'My builds on Earth'], ['id:placesbtn|v:placesvr', 'Places (Real Earth)'],
      ['*', GL], ['*', () => SW('earth')], ['*', LDN], ['w:dc', 'Washington DC (1791 square)'], ['w:dc-aerial', 'DC: Ten Miles Square aerial'], ['w:dc-union-station', 'DC: Union Station'], ['w:versailles', 'Versailles: Château'], ['w:versailles-gardens', 'Versailles: Gardens'], ['w:versailles-canal', 'Versailles: Grand Canal'], ['w:versailles-trianon', 'Versailles: Trianon'],
      ['w:versailles-town', 'Versailles: Town'], ['w:versailles-mirrors', 'Hall of Mirrors'], ['w:versailles-bedroom', "King's bedroom"], ['w:versailles-apartments', 'State Apartments'],
      ['w:versailles-chapel', 'Versailles: Chapel'], ['w:versailles-opera', 'Versailles: Opera'], ['w:versailles-jeudepaume', 'Jeu de Paume'], ['w:gamle-stavanger', 'Gamle Stavanger'],
      ['w:stavanger-harbor', 'Stavanger: Old Harbour'], ['w:stavanger-sailing-club', 'Stavanger: Sailing Club']],
    plans: [['v:jfv-dia|id:diabtn', 'DIA Papers (37 DIRDs)'], ['v:jfv-topo|id:topomapsbtn', 'Topographic Maps'], ['v:tesseractvr', 'Tesseract reader'], ['v:bankledgervr', 'Bank Ledger'],
      ['v:structreadvr', 'Structure & budget'], ['v:planreadvr', 'Master plan'], ['v:jfv-sch-school-network|w:school-network', 'Schools & Learning'], ['w:structure', 'Structure exhibit'],
      ['w:plan', 'Lake plan & timeline'], ['id:designbtn|v:designvr', 'Show my design'], ['w:drive-plans', 'Drive Plans Concourse'], ['w:calf-pasture', 'Calf Pasture Pumping Station'],
      ['w:taunton-state-hospital', 'State Hospital plan'], ['w:ados-israel', 'Ados Israel Synagogue'], ['w:goodmayes', 'Goodmayes upgrade'], ['w:nhs-model-ward', 'NHS model ward'],
      ['w:london-at-risk', 'London at-risk buildings'], ['w:thermae-vita', 'Thermae Vita bathhouse']]
  };

  /* ---------------- resolving a key to something clickable ---------------- */
  const spots = () => (W3D && W3D.spots) || {};
  const byId = id => document.getElementById(id);
  const vrEl = id => { const e = byId(id), b = byId('vrbar'); return e && b && b.contains(e) ? e : null; };
  const q1 = sel => { try { return document.querySelector(sel); } catch (e) { return null; } };
  const textBtn = txt => [...document.querySelectorAll('#ui button')].find(b => b.textContent.trim() === txt) || null;
  const clickEl = e => { if (e.emit && e.tagName && /^A-/.test(e.tagName)) e.emit('click', {}, false); else e.click(); };
  function resolveOne(k) {   // -> function or null
    const i = k.indexOf(':'), t = k.slice(0, i), v = k.slice(i + 1);
    if (t === 'w') { const s = spots()[v], el = q1('#ui [data-w="' + v + '"]');
      if (typeof s === 'function' && typeof window.goWorld === 'function') return () => window.goWorld(v);
      return el ? () => clickEl(el) : null; }
    if (t === 'id') { const e = byId(v); return e ? () => clickEl(e) : null; }
    if (t === 'v') { const e = vrEl(v); return e ? () => clickEl(e) : null; }
    if (t === 'room') { const e = q1('#ui [data-room="' + v + '"]'); return e ? () => clickEl(e) : null; }
    if (t === 'text') { const e = textBtn(v); return e ? () => clickEl(e) : null; }
    return null; }
  function resolve(key) { for (const k of String(key).split('|')) { const r = resolveOne(k); if (r) return r; } return null; }
  const keyOfEl = e => { const d = e.dataset || {}; return d.w ? 'w:' + d.w : d.room ? 'room:' + d.room : e.id ? 'id:' + e.id : 'text:' + e.textContent.trim(); };
  const MORE_SKIP_ID = /^(dpcat2d|snmap2d|uitog|hidebtn|helpbtn|friendsbtn|voicerange|fpabtn|invitebtn|realearthbtn|buildbtn|lakeextenttool|jf-.*|speed|reload)$/;
  const MORE_SKIP_W = /^(pond)$/;

  /* ---------------- state ---------------- */
  let items = {}, builtAt = 0, cat = lsGet('fpwrist.cat') || 'pond', page = {}, hits = [], hov = '', flash = '', shown = false, suppress = false, lastClick = 0, lastDraw = 0, dirty = true, lastFr = '';
  if (!CATS.some(c => c[0] === cat)) cat = 'pond';
  function build() {
    const out = {}, covered = new Set(); builtAt = performance.now();
    for (const [id] of CATS) out[id] = [];
    for (const id in CUR) for (const e of CUR[id]) {
      const list = e[0] === '*' ? e[1]() : [e];
      for (const [key, label] of list) { const run = resolve(key); if (!run) continue; out[id].push({key, label, run}); key.split('|').forEach(k => covered.add(k)); } }
    // anything else in the 2D "Go to" list (new buildings from other modules) goes to More
    const seenEl = new Set(), add = (e, label) => { const k = keyOfEl(e); if (covered.has(k) || seenEl.has(k)) return; seenEl.add(k); out.more.push({key: k, label, run: () => clickEl(e)}); };
    document.querySelectorAll('#pane-go button, #pane-go a').forEach(e => {
      if (e.tagName === 'A' && !/^#?$/.test(e.getAttribute('href') || '')) return;
      if (MORE_SKIP_ID.test(e.id || '') || MORE_SKIP_W.test((e.dataset || {}).w || '') || /\bsec\b/.test(e.className || '')) return;
      const lbl = e.textContent.trim().replace(/\s+/g, ' '); if (lbl) add(e, lbl); });
    document.querySelectorAll('#jf-inbox button').forEach(e => { const d = e.dataset || {};
      if (!(d.w || (!e.id && !d.room && !d.speed && !d.reload && !d.t && !d.back))) return; if (MORE_SKIP_W.test(d.w || '') || /^(launchpad|hall|vault|terrace)$/.test(d.w || '')) return;
      const lbl = e.textContent.trim().replace(/\s+/g, ' '); if (lbl) add(e, lbl); });
    items = out; }
  function friends() {
    const FR = W3D.friends; if (!FR || !FR.people) return []; let list = []; try { list = FR.people(); } catch (e) {}
    const C = W3D.cities;
    return list.map(p => ({key: 'friend:' + p.id, label: p.name + ' \u00b7 ' + (p.away ? (p.city ? 'in ' + ((C && C.DEFS && C.DEFS[p.city] && C.DEFS[p.city].name) || p.city) : 'at home') : p.d < 1000 ? Math.round(p.d) + ' m' : (p.d / 1000).toFixed(1) + ' km'), run: () => FR.go(p.id)})); }
  function listFor(c) {
    if (c === 'friends') { const L = friends(), FR = W3D.friends;
      if (FR && FR.setRange) L.push({key: 'voicerange', label: 'Voice range: ' + (FR.range === 'auto' ? 'Everyone' : 'Near only'), run: () => { FR.setRange(FR.range === 'auto' ? 'near' : 'auto'); dirty = true; }, keep: true});
      const inv = vrEl('invite'); if (inv) L.push({key: 'invite', label: 'Invite a friend', run: () => clickEl(inv)});
      return L; }
    return items[c] || []; }
  const catVisible = id => id !== 'more' || (items.more && items.more.length > 0);
  const PER = 12;

  /* ---------------- canvas drawing ---------------- */
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
  const catCol = id => (CATS.find(c => c[0] === id) || [0, 0, '#444'])[2];
  function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function label(txt, x, y, w, h, base, min, col) {
    g.fillStyle = col || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = base; g.font = `bold ${fs}px ${FONT}`;
    const maxW = w - 26; while (g.measureText(txt).width > maxW && fs > min) { fs -= 2; g.font = `bold ${fs}px ${FONT}`; }
    if (g.measureText(txt).width <= maxW) { g.fillText(txt, x + w / 2, y + h / 2 + 2); return; }
    const words = txt.split(' '); let best = null;
    for (let s = Math.min(base - 6, 34); s >= 22 && !best; s -= 2) { g.font = `bold ${s}px ${FONT}`; const mid = words.length / 2, ks = [];
      for (let k = 1; k < words.length; k++) ks.push(k); ks.sort((p, r) => Math.abs(p - mid) - Math.abs(r - mid));
      for (const k of ks) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); if (g.measureText(a).width <= maxW && g.measureText(b).width <= maxW) { best = [a, b, s]; break; } } }
    if (best) { g.font = `bold ${best[2]}px ${FONT}`; g.fillText(best[0], x + w / 2, y + h / 2 - best[2] * 0.55); g.fillText(best[1], x + w / 2, y + h / 2 + best[2] * 0.6); return; }
    g.font = `bold 22px ${FONT}`; let t = txt; while (g.measureText(t + '\u2026').width > maxW && t.length > 3) t = t.slice(0, -1); g.fillText(t + '\u2026', x + w / 2, y + h / 2 + 2); }
  function btn(k, v, x, y, w, h, txt, fill, o) {
    o = o || {}; const id = k + ':' + v, hot = hov === id, fl = flash === id;
    g.fillStyle = fl ? '#ffe27a' : hot ? (o.hotFill || '#ffffff') : fill; g.strokeStyle = o.sel ? '#ffd76a' : hot ? '#ffd76a' : '#ffffff'; g.lineWidth = o.sel ? 7 : hot ? 6 : 3; rr(x, y, w, h, 16); g.fill(); g.stroke();
    label(txt, x, y, w, h, o.base || 38, o.min || 28, (fl || (hot && !o.dark)) ? '#111111' : (o.textCol || '#ffffff'));
    hits.push({x, y, w, h, k, v}); }
  const GAP = 12, CHW = (CW - 48 - 2 * GAP) / 3, CHH = 70, CY0 = 88, ITW = (CW - 48 - 16) / 2, ITH = 96, TY = 562, IY0 = 618, FY = 1248;
  function draw() {
    dirty = false; lastDraw = performance.now(); hits = [];
    g.fillStyle = '#07101a'; g.fillRect(0, 0, CW, CH); g.strokeStyle = '#5fe3ff'; g.lineWidth = 10; g.strokeRect(5, 5, CW - 10, CH - 10);
    g.fillStyle = '#ffd76a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `bold 40px ${FONT}`; g.fillText('RAYNHAM ROOMS', 28, 46);
    // Call guide (Dec 6 2026, the owner): Aurelia comes only when called
    btn('guide', '', 690, 14, 306, 60, 'Call guide', '#1f6f8b', {base: 32, min: 24, hotFill: '#ffffff'});
    // Voice button (top right)
    const MP = window.JFMP, st = MP ? (MP.voice || 'off') : 'na', on = st === 'on';
    const vt = on ? 'Voice ON' : st === 'wait' ? 'Mic\u2026' : st === 'nomic' ? 'No mic' : st === 'na' ? 'Voice n/a' : 'Voice OFF', vc = on ? '#1e8a3e' : st === 'wait' ? '#a8720d' : (st === 'nomic' || st === 'na') ? '#555' : '#b02a2a';
    void vt; void vc;   // (Dec 6 2026) voice chat removed with multiplayer: no Voice button
    // category buttons
    const vis = CATS.filter(c => catVisible(c[0])).map(c => ({k: 'cat', v: c[0], txt: c[1], fill: c[2]})); vis.push({k: 'full', v: '', txt: 'Full menu \u203a', fill: '#222222', dark: true});
    vis.forEach((c, i) => { const col = i % 3, row = Math.floor(i / 3), x = 24 + col * (CHW + GAP), y = CY0 + row * (CHH + 8), sel = c.k === 'cat' && c.v === cat;
      if (sel) { g.fillStyle = '#ffffff'; g.strokeStyle = '#ffd76a'; g.lineWidth = 8; rr(x, y, CHW, CHH, 16); g.fill(); g.stroke(); label(c.txt, x, y, CHW, CHH, 34, 24, '#0a1a24'); hits.push({x, y, w: CHW, h: CHH, k: c.k, v: c.v}); }
      else btn(c.k, c.v, x, y, CHW, CHH, c.txt, c.fill, {base: 34, min: 24, hotFill: '#e8f6ff'}); });
    // category title and items
    const list = listFor(cat), pages = Math.max(1, Math.ceil(list.length / PER)); let pg = Math.min(page[cat] || 0, pages - 1); page[cat] = pg;
    const cn = (CATS.find(c => c[0] === cat) || [0, ''])[1];
    g.fillStyle = catCol(cat); g.fillRect(24, TY, CW - 48, 46); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `bold 34px ${FONT}`; g.fillText(cn, 40, TY + 24);
    g.textAlign = 'right'; g.font = `30px ${FONT}`; g.fillText(list.length + (list.length === 1 ? ' room' : ' rooms'), CW - 40, TY + 24);
    if (!list.length) { g.fillStyle = '#c9d6e2'; g.textAlign = 'center'; g.font = `bold 38px ${FONT}`;
      g.fillText(cat === 'friends' ? 'Nobody else is here yet' : 'Nothing here yet', CW / 2, 780); g.font = `30px ${FONT}`; if (cat === 'friends') { g.fillText('Invite people from the Full menu', CW / 2, 840); g.fillText('(People tab)', CW / 2, 886); } }
    list.slice(pg * PER, pg * PER + PER).forEach((it, i) => { const col = i % 2, row = Math.floor(i / 2), x = 24 + col * (ITW + 16), y = IY0 + row * (ITH + 8);
      btn('item', it.key, x, y, ITW, ITH, it.label, cat === 'friends' && !it.keep && it.key !== 'invite' ? '#7a3aa0' : catCol(cat), {base: 38, min: 28}); });
    // footer: paging
    if (pages > 1) { btn('prev', '', 24, FY, 300, 96, '\u2039 Prev', pg > 0 ? '#264a66' : '#222a30', {base: 40, textCol: pg > 0 ? '#fff' : '#7d8890'});
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `bold 36px ${FONT}`; g.fillText(`Page ${pg + 1} of ${pages}`, CW / 2, FY + 48);
      btn('next', '', CW - 324, FY, 300, 96, 'Next \u203a', pg < pages - 1 ? '#264a66' : '#222a30', {base: 40, textCol: pg < pages - 1 ? '#fff' : '#7d8890'}); }
    else { g.fillStyle = '#9fb4c4'; g.textAlign = 'center'; g.font = `28px ${FONT}`; g.fillText('Turn your wrist away to close', CW / 2, FY + 48); }
    tex.needsUpdate = true; }

  /* ---------------- actions ---------------- */
  function press(h) {
    const id = h.k + ':' + h.v; flash = id; dirty = true; setTimeout(() => { if (flash === id) { flash = ''; dirty = true; } }, 260);
    try {
      if (h.k === 'cat') { cat = h.v; lsSet('fpwrist.cat', cat); if (page[cat] == null) page[cat] = 0; }
      else if (h.k === 'prev') page[cat] = Math.max(0, (page[cat] || 0) - 1);
      else if (h.k === 'next') page[cat] = (page[cat] || 0) + 1;
      else if (h.k === 'guide') { const a = window.FPC || window.FP_COMPANION; if (a && (a.callHere || a.comeHere)) { (a.callHere || a.comeHere).call(a); if (window.FPC) hud('Aurelia is coming'); } else hud('The guide is not available here'); suppress = true; show(false); }
      else if (h.k === 'voice') { const MP = window.JFMP; if (MP && MP.toggleVoice) MP.toggleVoice(); else hud('Voice chat is not available here'); setTimeout(() => { dirty = true; }, 80); }
      else if (h.k === 'full') { suppress = true; show(false); if (window.JFVR_openMenuVR) window.JFVR_openMenuVR(); }
      else if (h.k === 'item') { const it = listFor(cat).find(x => x.key === h.v); if (it) { it.run(); if (!it.keep) { hud('Going to ' + it.label.split(' \u00b7 ')[0]); suppress = true; show(false); } } else hud('That room is not available'); }
    } catch (e) { console.warn('wrist menu', e); hud('That room is not available right now'); } }

  /* ---------------- scene objects ---------------- */
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.anisotropy = 8;
  const mat = new T.MeshBasicMaterial({map: tex, toneMapped: false, transparent: false, depthTest: true, depthWrite: true, fog: false, side: T.DoubleSide});
  const mesh = new T.Mesh(new T.PlaneGeometry(PW, PH), mat); mesh.name = 'fp-wrist-menu'; mesh.frustumCulled = false; mesh.renderOrder = 3000;
  let ent = null;
  function mount() {
    const sc = document.querySelector('a-scene'); if (!sc || ent) return !!ent;
    ent = document.createElement('a-entity'); ent.id = 'fp-wristmenu'; ent.className = 'btn'; ent.dataset.blocker = '1'; sc.appendChild(ent);
    ent.object3D.visible = false; ent.setObject3D('mesh', mesh);
    ent.addEventListener('click', onClick);
    return true; }
  const fromLeft = c => { const lc = c && c.getAttribute && c.getAttribute('laser-controls'); return !!(lc && /left/.test(typeof lc === 'string' ? lc : lc.hand)); };
  function onClick(ev) {
    const d = ev.detail || {}; if (!shown || fromLeft(d.cursorEl)) return; const now = performance.now(); if (now - lastClick < 300) return;
    let uv = d.intersection && d.intersection.uv;
    if (!uv && d.cursorEl && d.cursorEl.components && d.cursorEl.components.raycaster) { const hit = (d.cursorEl.components.raycaster.intersections || []).find(i => i.object === mesh); uv = hit && hit.uv; }
    if (!uv) return; const x = uv.x * CW, y = (1 - uv.y) * CH, h = hits.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (h) { lastClick = now; press(h); } }
  function show(v) {
    if (v === shown) return; if (v && !mount()) return; shown = v; if (!ent) return; ent.object3D.visible = v;
    if (v) { build(); dirty = true; draw(); setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 60); }
    else { hov = ''; } }

  /* ---------------- per frame ---------------- */
  const ax = new T.Vector3(), q = new T.Quaternion(), lp = new T.Vector3(), ep = new T.Vector3(), tv = new T.Vector3(), tv2 = new T.Vector3();
  function place() {
    const o = ent.object3D; tv.copy(ep).sub(lp); tv.y = 0; const d = tv.length(); if (d > 1e-4) tv.multiplyScalar(0.04 / d); else tv.set(0, 0, 0);
    o.position.copy(lp).add(tv); o.position.y += 0.05 + PH / 2;
    tv2.copy(o.position).sub(ep); const dist = tv2.length(); if (dist < MIN_DIST && dist > 1e-4) o.position.copy(ep).add(tv2.multiplyScalar(MIN_DIST / dist));
    o.up.set(0, 1, 0); o.lookAt(ep); }
  function hoverTick(now) {
    const R = document.querySelector('[laser-controls*="right"]'), rc = R && R.components && R.components.raycaster; let id = '';
    if (rc && rc.intersections && rc.intersections.length) { const hit = rc.intersections.find(i => i.object === mesh);
      if (hit && hit.uv) { const x = hit.uv.x * CW, y = (1 - hit.uv.y) * CH, h = hits.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); id = h ? h.k + ':' + h.v : ''; } }
    if (id !== hov) { hov = id; dirty = true; } }
  const SYS = {_force: false};
  AFRAME.registerSystem('fp-wristmenu', {tick: function () {
    const sc = this.el, now = performance.now();
    if (!(sc.is('vr-mode') || SYS._force)) { if (shown) show(false); suppress = false; return; }
    const L = document.querySelector('[laser-controls*="left"]'), cam = sc.camera;
    if (!L || !cam || !L.object3D.visible || (L.isPlaying === false && !SYS._force)) { if (shown) show(false); return; }
    L.object3D.getWorldQuaternion(q); L.object3D.getWorldPosition(lp); cam.getWorldPosition(ep);
    ax.set(1, 0, 0).applyQuaternion(q); const up = ax.y, face = ax.dot(tv.copy(ep).sub(lp).normalize()), near = lp.distanceTo(ep) < 1.0;
    const away = face < 0.3 && up < 0.57; if (away) suppress = false;
    if (!shown && near && !suppress && (face > 0.55 || up > 0.82)) show(true); else if (shown && (!near || away)) show(false);
    if (!shown) return;
    place(); hoverTick(now);
    const fr = cat === 'friends' ? JSON.stringify(friends().map(f => f.label)) : '';
    if (fr !== lastFr) { lastFr = fr; dirty = true; }
    if (now - builtAt > 3000) { build(); dirty = true; }
    if (dirty && now - lastDraw > 50) draw(); }});

  W3D.wristMenu = SYS; Object.assign(SYS, {ready: true, show, build, draw, press, mesh, CATS, items: () => items, list: listFor, hits: () => hits, cat: c => { if (c) { cat = c; dirty = true; draw(); } return cat; },
    resolve, place, hover: () => hov, setSuppress: v => { suppress = v; } });
  Object.defineProperty(SYS, 'shown', {get: () => shown});
})();
