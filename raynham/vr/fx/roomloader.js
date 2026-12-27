/* Room loader (Dec 2 2026, the owner: "On quest 3s when I click the Raynham pond app logo it takes 66 seconds for the app to load and then
   the graphics are frozen"). Far-off rooms are no longer built at launch. Their <script> tags stay in index.html, but with
   type="fp/defer" data-room="<id>" (so a ?v= bump still lands in the same place), and nothing in them runs until it is needed:
     - you pick one of the room's spots (wrist menu, Rooms / Go to menu, menu buttons, goWorld, ?spot= links): its scripts load first,
       a small "Loading <room>..." pill shows (and the headset HUD), then the real spot runs;
     - you walk, fly or jump to within the room's radius (checked twice a second);
     - "idle" rooms (near enough to be seen from the terrace) load on their own once the world has settled after launch.
   Everything the rest of the world reads at launch stays registered from here: the spot names (stubs), the no-build circles
   (W3D.keepOut, so trees, grass and houses still leave the sites clear) and the room's menu buttons (same ids, so the room's own code
   reuses them when it loads). FP_ROOMLOADER.load(id) loads a room by hand; FP_ROOMLOADER.state() lists them; ?rooms=all loads
   everything at launch like before. */
(function () {
  'use strict';
  if (window.FP_ROOMLOADER) return;
  const W3D = window.W3D = window.W3D || {};
  const QS = new URLSearchParams(location.search), ALL = QS.get('rooms') === 'all';
  const ROOMS = {
    dino: {title: 'the Dinosaur field', at: {x: 500, z: 900}, r: 420,
      spots: ['dino-park', 'dinopark', 'dinosaur-park', 'dino-park-trex', 'dino-park-brachiosaurus', 'dino-park-pad', 'dino-park-pond', 'dino-park-herd', 'dinosaur', 'hockomock-dinosaur', 'argentinosaurus', 'swamp-dinosaur', 'dinosaur-wide', 'dino-walk', 'dinosaur-walk', 'trex', 'triceratops', 'stegosaurus', 'ankylosaurus', 'pteranodon', 'podokesaurus'],
      wrap: ['dinosaurs', 'dinos', 'dino-field', 'palace-dinosaurs'],   // dinos-goto.js (always loaded) owns these: load the herd first
      after: () => { const D = W3D.dinosaur; if (D && D.ensure) try { D.ensure(); } catch (e) {}   // build now, not 2.5 s later
        setTimeout(() => { try { W3D.root.traverse(o => { if (/dino|argentinosaurus|dinosaur-walk|walk-trex|walk-tricer|walk-stego/i.test((o.name || '') + '|' + ((o.parent && o.parent.name) || ''))) { o.userData.noFar = true; o.userData.noCull = true; } }); } catch (e) {} }, 400); },
      keep: [[416.1, 893.3, 7], [420.5, 886.6, 7], [425, 880, 7], [429.5, 873.4, 7], [433.9, 866.7, 7], [417.9, 871.1, 5], [435.4, 903.9, 7], [444.3, 897.9, 7], [449.9, 889.6, 7], [451.1, 880.7, 7], [448.3, 874, 4], [438.3, 888.9, 2.2]]},
    field: {title: 'Grok Bot Ideas', at: {x: 648, z: 896}, r: 300,   // (Planetary Intelligence deck removed Dec 6 2026: fx/planetintel.js kept on the server, see /workspace/fp-fast-load/removed-pi/)
      spots: ['elon-ideas', 'grok-bot-ideas', 'grokbot-ideas'],
      keep: [[648, 909, 8]],
      ui: [{id: 'gbi-menu', after: '#ui button[data-w="rockets"]', text: 'Grok Bot Ideas & Roadmap (Elon\u2019s posts)', spot: 'grokbot-ideas'}]},
    legion405: {title: 'American Legion Post 405', at: {x: 536.7, z: -718.3}, r: 300,
      spots: ['legion405', 'legion', 'post-405', 'post405', 'american-legion', 'legion-405', 'legion405-pavilion', 'legion405-firepit', 'legion405-gazebo', 'legion405-porch', 'legion405-field'],
      keep: [[536.7, -718.3, 62]],
      ui: [{id: 'legion405link', into: '#gs-pond .jf-body', alt: ['#go-pond', '#go-far', '#ui'], text: 'American Legion Post 405', w: 'legion405', spot: 'legion405', world: true}]},
    debhotel: {title: 'the Debutante Hotel', at: {x: -796, z: 646}, r: 280,
      spots: ['debutante-hotel', 'debutante', 'debhotel'],
      keep: [[-796, 646, 36]],
      ui: [{id: 'debhotellink', into: '#gs-pond .jf-body', alt: ['#go-far', '#ui'], text: 'Debutante Hotel', spot: 'debutante-hotel', world: true},
        {id: 'jfv-debhotel', vr: true, text: 'Debutante Hotel', spot: 'debutante-hotel', world: true}]},
    pharos: {title: 'the Pharos', at: {x: -931, z: 570}, r: 320,
      spots: ['pharos'],
      keep: [[-931, 570, 62]],
      ui: [{id: 'pharosbtn', into: '#ui .tools', text: 'Pharos top', spot: 'pharos'},
        {id: 'pharosvr', vr: true, pos: '0 -1.6 0', w1: 1.2, text: 'Pharos top', spot: 'pharos'}]},
    houseboat: {title: 'the houseboat', at: {x: -520, z: 40}, r: 260, spots: ['houseboat']},
    greenhouse: {title: 'the greenhouse and dock', at: {x: 557.6, z: -409.3}, r: 200, spots: ['greenhouse', 'pond-dock', 'dock', 'dock-end']},
    firstlight: {title: 'First Light Welcome Center', at: {x: 1789, z: 6483}, r: 1500,   // first-light-welcome-center.js (East Taunton Welcome Center + Museum of the Wampanoag)
      spots: ['first-light', 'first-light-welcome-center', 'welcome-center', 'east-taunton', 'wampanoag-museum', 'museum-wampanoag', 'museum-of-the-wampanoag'],
      keep: [[1819, 6478, 240]]},
    dc: {title: 'Washington, D.C. (1791)',   // dc-room.js + city/dc.js: the original ten-mile square, Union Station, the Fall River train
      spots: ['dc', 'washington-dc', 'washington', 'dc-mall', 'national-mall', 'dc-aerial', 'ten-miles-square', 'dc-mall-aerial', 'dc-capitol', 'us-capitol', 'dc-capitol-east', 'dc-white-house', 'white-house', 'dc-white-house-north', 'dc-monument', 'washington-monument', 'dc-lincoln', 'lincoln-memorial', 'dc-lincoln-inside', 'dc-jefferson', 'jefferson-memorial', 'dc-smithsonian', 'smithsonian', 'dc-library-of-congress', 'library-of-congress', 'dc-supreme-court', 'dc-pentagon', 'pentagon', 'dc-arlington', 'arlington-house', 'dc-arlington-cemetery', 'arlington-cemetery', 'dc-memorial-bridge', 'dc-alexandria', 'old-town-alexandria', 'dc-masonic', 'dc-jones-point', 'jones-point', 'dc-boundary-stone', 'dc-north-corner', 'dc-east-corner', 'dc-west-corner', 'dc-south-corner', 'dc-union-station', 'union-station', 'dc-union-station-hall', 'dc-union-station-platform', 'fall-river-depot', 'fall-river-station', 'train-to-dc', 'dc-train-ride', 'dc-train-to-fall-river', 'train-to-fall-river'],
      ui: [{id: 'dclink', into: '#gs-earth .jf-body', alt: ['#go-far', '#ui'], text: 'Washington DC (the 1791 Ten Miles Square)', w: 'dc', spot: 'dc', world: true},
        {id: 'dcuslink', into: '#gs-earth .jf-body', alt: ['#go-far', '#ui'], text: 'Union Station, Washington DC', w: 'dc-union-station', spot: 'dc-union-station', world: true},
        {id: 'dctrainlink', into: '#gs-earth .jf-body', alt: ['#go-far', '#ui'], text: 'Train: Fall River \u2192 Washington DC', w: 'train-to-dc', spot: 'train-to-dc', world: true},
        {id: 'dcvr', vr: true, text: 'Washington DC (1791)', spot: 'dc', world: true},
        {id: 'dcusvr', vr: true, text: 'Union Station (DC)', spot: 'dc-union-station', world: true},
        {id: 'dctrainvr', vr: true, text: 'Train Fall River to DC', spot: 'train-to-dc', world: true}]},
    tiles3d: {title: 'Real Earth', lib: 1, spots: []}   // 3D Tiles library: realearth.js asks for it when Real Earth can actually run
  };
  const st = {};   // id -> {state: 'wait' | 'loading' | 'ready' | 'failed', p: Promise}
  const owner = {};   // spot -> room id
  for (const id in ROOMS) { st[id] = {state: 'wait'}; ROOMS[id].spots.concat(ROOMS[id].wrap || []).forEach(k => { owner[k] = id; }); }
  const log = m => { try { console.log('[roomloader] ' + m); } catch (e) {} };
  const tags = id => Array.prototype.slice.call(document.querySelectorAll('script[type="fp/defer"][data-room="' + id + '"]'));

  /* ---- status pill (2D) + headset HUD ---- */
  let pill = null, pillN = 0;
  function showPill(t) {
    pillN++;
    try {
      if (!pill) { pill = document.createElement('div'); pill.id = 'fp-roompill';
        pill.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:30;padding:7px 14px;border-radius:999px;background:rgba(10,22,36,.82);color:#fff3c4;font:600 13px system-ui,sans-serif;pointer-events:none;transition:opacity .3s;opacity:0';
        (document.body || document.documentElement).appendChild(pill); }
      pill.textContent = t; pill.style.opacity = '1';
      const sc = document.querySelector('a-scene'); if (sc && sc.is && sc.is('vr-mode') && window.JFVR && JFVR.hud) JFVR.hud(t);
    } catch (e) {}
  }
  function hidePill() { if (--pillN <= 0) { pillN = 0; if (pill) pill.style.opacity = '0'; } }

  /* ---- load a room's scripts, in order, after the page has its world ---- */
  function addScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = () => res(); s.onerror = () => rej(new Error('could not load ' + src)); document.head.appendChild(s); });
  }
  function load(id, why) {
    const R = ROOMS[id], S = st[id]; if (!R) return Promise.reject(new Error('no room ' + id));
    if (S.p) return S.p;
    const list = tags(id).map(t => t.getAttribute('src')).filter(Boolean);
    S.state = 'loading'; const t0 = performance.now(); log('load ' + id + ' (' + (why || 'request') + '): ' + list.join(', '));
    const quiet = R.lib || why === 'idle'; if (!quiet) showPill('Loading ' + R.title + '\u2026');
    R.spots.forEach(k => { if (W3D.spots && W3D.spots[k] && W3D.spots[k].__fpStub) delete W3D.spots[k]; });   // the room's own code registers the real ones
    S.p = list.reduce((p, src) => p.then(() => addScript(src)), Promise.resolve())
      .then(() => { S.state = 'ready'; S.ms = Math.round(performance.now() - t0); log(id + ' ready in ' + S.ms + ' ms'); if (R.after) { try { R.after(); } catch (e) { log(id + ' after: ' + e); } } })
      .catch(e => { S.state = 'failed'; S.err = String(e && e.message || e); log(id + ' failed: ' + S.err); stubAll(); })
      .finally(() => { if (!quiet) setTimeout(hidePill, 600); });
    return S.p;
  }
  /* after loading, run the spot the user asked for as soon as the room has registered it (some rooms register on W3D_READY) */
  let want = null;
  function goWhenReal(k, args) {
    want = k; const t0 = performance.now();
    (function tryGo() {
      if (want !== k) return;
      const f = W3D.spots && W3D.spots[k];
      if (f && !f.__fpStub) { want = null; try { f.apply(null, args || []); } catch (e) { log('spot ' + k + ': ' + e); } return; }
      if (performance.now() - t0 > 30000) { want = null; log('spot ' + k + ' never registered'); return; }
      setTimeout(tryGo, 120);
    })();
  }
  function request(k, args) {
    const id = owner[k]; if (!id) return;
    load(id, 'spot ' + k).then(() => { if (st[id].state === 'ready') goWhenReal(k, args); });
  }
  /* ---- spot stubs (world.js replaces W3D.spots at launch, so keep re-adding them until the room loads) ---- */
  function stubAll() {
    const S = W3D.spots; if (!S) return;
    for (const id in ROOMS) { if (st[id].state !== 'wait' && st[id].state !== 'failed') continue;
      ROOMS[id].spots.forEach(k => { if (!S[k]) { const f = function () { request(k, arguments); }; f.__fpStub = 1; S[k] = f; } });
      (ROOMS[id].wrap || []).forEach(k => { const o = S[k]; if (!o || o.__fpWrap) return;
        const f = function () { const a = arguments; if (st[id].state === 'ready') return o.apply(this, a); load(id, 'spot ' + k).then(() => o.apply(null, a)); }; f.__fpWrap = 1; S[k] = f; });
    }
  }
  /* ---- the rooms' no-build circles, registered now as the rooms themselves would at launch ---- */
  for (const id in ROOMS) (ROOMS[id].keep || []).forEach(c => { (W3D.keepOut = W3D.keepOut || []).push({x: c[0], z: c[1], r: c[2], name: ROOMS[id].title}); });
  /* ---- menu buttons the rooms add at launch (same ids: the room's own code finds them and does not add a second) ---- */
  function goSpot(b) { if (b.world && typeof window.goWorld === 'function') window.goWorld(b.spot); else if (W3D.spots && W3D.spots[b.spot]) W3D.spots[b.spot](); }
  function placeUI() {
    let left = 0;
    for (const id in ROOMS) { if (st[id].state === 'ready') continue; for (const b of ROOMS[id].ui || []) {
      if (document.getElementById(b.id)) continue; left++;
      if (b.vr) { const bar = document.getElementById('vrbar'); if (!bar) continue;
        const p = document.createElement('a-plane'); p.id = b.id; p.className = 'btn'; if (b.pos) p.setAttribute('position', b.pos);
        p.setAttribute('width', b.w1 || 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
        const t = document.createElement('a-text'); t.setAttribute('value', b.text); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
        p.appendChild(t); p.addEventListener('click', () => goSpot(b)); bar.appendChild(p); left--; continue; }
      let host = null, after = null;
      if (b.after) { after = document.querySelector(b.after); if (!after) continue; }
      else { host = document.querySelector(b.into); if (!host && b.alt) for (const a of b.alt) { host = document.querySelector(a); if (host) break; } if (!host) continue; }
      const el = document.createElement('button'); el.id = b.id; el.type = 'button'; el.textContent = b.text; if (b.w) el.setAttribute('data-w', b.w);
      el.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); goSpot(b); });
      if (after) after.insertAdjacentElement('afterend', el); else host.appendChild(el); left--;
      if (b.into) { const home = () => { const h = document.querySelector(b.into); if (h && el.parentNode !== h) h.appendChild(el); }; setTimeout(home, 800); setTimeout(home, 2500); }
    } }
    return left;
  }
  /* ---- near a room: load it ---- */
  const cp = {x: 0, z: 0};
  function camPos() { const sc = document.querySelector('a-scene'); if (!sc || !sc.camera || !window.THREE) return null;
    const v = (camPos.v = camPos.v || new THREE.Vector3()); sc.camera.getWorldPosition(v); cp.x = v.x; cp.z = v.z; return cp; }
  function near() {
    if (!window.W3D_READY || W3D.inRoom || (W3D.root && !W3D.root.visible)) return;
    const p = camPos(); if (!p) return;
    for (const id in ROOMS) { const R = ROOMS[id]; if (!R.at || st[id].state !== 'wait') continue;
      if (Math.hypot(p.x - R.at.x, p.z - R.at.z) < R.r) load(id, 'nearby'); }
  }
  /* ---- launch ---- */
  stubAll();
  let n = 0; const iv = setInterval(() => { stubAll(); const left = placeUI(); if (++n > 120 && !left) clearInterval(iv); if (n > 400) clearInterval(iv); }, 500);
  let readyAt = 0;
  setInterval(() => {
    if (!window.W3D_READY) return; if (!readyAt) readyAt = performance.now();
    near();
    if (performance.now() - readyAt > 20000) for (const id in ROOMS) if (ROOMS[id].idle && st[id].state === 'wait') { load(id, 'idle'); break; }
  }, 500);
  /* warm the browser / service-worker cache with the rooms' files (download only, nothing runs) so a later jump does not wait on the network */
  (function pre() { if (!window.W3D_READY) return setTimeout(pre, 1000);
    setTimeout(() => { Array.prototype.slice.call(document.querySelectorAll('script[type="fp/defer"]')).forEach((t, i) => { const u = t.getAttribute('src');
      if (u && t.getAttribute('data-room') !== 'tiles3d') setTimeout(() => { try { fetch(u, {priority: 'low'}).catch(() => {}); } catch (e) {} }, i * 400); }); }, 8000); })();
  /* ?spot= deep links into a deferred room: load it as soon as the world is up (the world, or the room's own link code, then goes) */
  const sp = (QS.get('spot') || '').toLowerCase();
  if (owner[sp]) (function w() { if (!window.W3D_READY) return setTimeout(w, 250); load(owner[sp], '?spot=' + sp); })();
  if (ALL) for (const id in ROOMS) if (!ROOMS[id].lib) load(id, 'rooms=all');
  window.FP_ROOMLOADER = {ROOMS, load, request,
    state: () => { const o = {}; for (const id in ROOMS) o[id] = st[id].state + (st[id].ms != null ? ' ' + st[id].ms + 'ms' : '') + (st[id].err ? ' ' + st[id].err : ''); return o; },
    owner: k => owner[k] || null};
})();
