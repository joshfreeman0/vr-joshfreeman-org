/* Raynham Memorial Park + Park Walk gateway (Dec 2 2026; Memorial Plaza + Bandstand added: spots pond-walk-memorial, pond-walk-bandstand). The walk is vr/rooms/pondwalk.js, mounted in this page by FP_ROOMS (fprooms.js),
   so Quest never leaves VR. This file adds it to the FP_ROOMS catalog at runtime, plus the ways in: spots (?spot=pond-walk, pond-walk-geese,
   pond-walk-rotunda, pond-walk-overlook, pond-walk-baseball, pond-walk-tennis, pond-walk-playground, pond-walk-recreation) and Go to buttons
   (2D, VR bar, wrist menu via FP_PONDWALK_MENU). Family-friendly, public-safe: no houses, roads or addresses. */
(function () {
  'use strict';
  const MOD = '/raynham/vr/rooms/pondwalk.js?v=3';
  const MENU = [['pond-walk', 'Pond Walk (0.31-mile loop)'], ['pond-walk-geese', 'Pond Walk: Geese, Ducks & Gulls'], ['pond-walk-memorial', 'Memorial Plaza (7 emblems + Honor Wall)'], ['pond-walk-rotunda', 'Pond Walk: Stone Rotunda'], ['pond-walk-bandstand', 'Pond Walk: Bandstand'], ['pond-walk-overlook', 'Pond Walk: North Overlook'],
    ['pond-walk-baseball', 'Pond Walk: Ballfield'], ['pond-walk-tennis', 'Pond Walk: Tennis Courts'], ['pond-walk-playground', 'Pond Walk: Playground'], ['pond-walk-recreation', 'Pond Walk: Recreation Office']];
  window.FP_PONDWALK_MENU = MENU;
  const STATION = {'pond-walk': 'entrance', 'pondwalk': 'entrance', 'park-walk': 'entrance', 'pond-park': 'entrance', 'fowling-pond-walk': 'entrance', 'pond-walk-entrance': 'entrance',
    'pond-walk-geese': 'geese', 'pond-walk-memorial': 'memorial', 'pond-memorial': 'memorial', 'fowling-pond-memorial-park': 'memorial', 'pond-walk-bandstand': 'bandstand', 'pond-bandstand': 'bandstand', 'pond-walk-ducks': 'geese', 'pond-walk-rotunda': 'rotunda', 'pond-walk-overlook': 'overlook', 'pond-walk-baseball': 'baseball', 'pond-walk-ballfield': 'baseball',
    'pond-walk-tennis': 'tennis', 'pond-walk-playground': 'playground', 'pond-walk-recreation': 'recreation', 'pond-walk-rec-office': 'recreation'};
  const hud = m => { if (window.W3D && W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  (function cat() { if (!window.FP_ROOMS || !FP_ROOMS.CATALOG) return setTimeout(cat, 300); if (!FP_ROOMS.CATALOG.pondwalk) FP_ROOMS.CATALOG.pondwalk = {title: 'Raynham Memorial Park', module: MOD, fallbackUrl: null}; })();
  let busy = false;
  async function enter(station) { const R = window.FP_ROOMS; if (!R || !window.W3D || !W3D.root || busy) return; station = station || 'entrance';
    if (R.current === 'pondwalk') { if (window.FP_PONDWALK) window.FP_PONDWALK.go(station); return; }
    busy = true; try { if (R.busy) return; if (R.current) await R.leave({}); window.FP_PONDWALK_NEXT = station; hud('Entering Raynham Memorial Park...');
      const ok = await R.enter('pondwalk', {via: 'menu', station}); if (!ok) hud('The Pond Walk could not load - try again'); } finally { busy = false; } }
  window.JFVR_enterPondWalk = enter;
  (function reg() { if (!window.W3D || !W3D.spots) return setTimeout(reg, 300);
    Object.keys(STATION).forEach(k => { W3D.spots[k] = () => enter(STATION[k]); });
    const gw = window.goWorld;   // leave the walk before travelling anywhere else
    if (typeof gw === 'function' && !gw._pondwalk) { const w = function (spot) { const R = window.FP_ROOMS;
        if (R && R.current === 'pondwalk') { if (STATION[spot]) { enter(STATION[spot]); return; } R.leave({spot}); return; } return gw.apply(this, arguments); }; Object.keys(gw).forEach(k => { w[k] = gw[k]; }); w._pondwalk = 1; window.goWorld = w; } })();
  const QS = new URLSearchParams(location.search), q0 = (QS.get('room') || QS.get('spot') || '').toLowerCase();
  if (STATION[q0]) (function wait(n) { if (n > 480) return; const ready = window.W3D_READY && window.W3D && W3D.root && W3D.spots && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ready) return setTimeout(() => wait(n + 1), 500); setTimeout(() => enter(STATION[q0]), 2500); })(0);
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, l]) => { const fn = () => enter(STATION[w]);
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); inbox.appendChild(b); }
      const id = 'jfv-pw-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#9fd8c8');
        const t = document.createElement('a-text'); t.setAttribute('value', l); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.8); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', fn); bar.appendChild(p); } }); }
  const iv = setInterval(() => { if (document.getElementById('vrbar') || document.getElementById('ui')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
