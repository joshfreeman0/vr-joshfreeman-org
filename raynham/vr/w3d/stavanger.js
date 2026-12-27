/* Gamle Stavanger, Vågen Old Harbour & Stavanger Seilforening (Dec 1 2026: "Build a vr world of the sailing club and old harbor gamle stavenger").
   Loader only: registers the FP_ROOMS room 'stavanger' (module /raynham/vr/rooms/stavanger.js, built on demand, disposed on leave), the ?spot= arrivals and
   the menu buttons (2D: Go to > Earth places; VR: Earth places > Gamle Stavanger & Sailing Club). Nothing is built in the home world. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/rooms/stavanger.js?v=2';
  const MENU = [['gamle-stavanger', 'Gamle Stavanger & Sailing Club'], ['stavanger-harbor', 'Stavanger: Vågen Old Harbour'], ['stavanger-sailing-club', 'Stavanger: Sailing Club dock']];
  const SPOTS = {'gamle-stavanger': 'lane', 'stavanger-harbor': 'quay', 'stavanger-sailing-club': 'club', 'stavanger-clubhouse': 'clubhouse', 'stavanger-air': 'air'};
  const ALIAS = {stavanger: 'gamle-stavanger', gamlestavanger: 'gamle-stavanger', 'old-stavanger': 'gamle-stavanger', 'gamle-stavanger-lane': 'gamle-stavanger', 'ovre-strandgate': 'gamle-stavanger',
    vagen: 'stavanger-harbor', vaagen: 'stavanger-harbor', 'vagen-harbor': 'stavanger-harbor', 'stavanger-harbour': 'stavanger-harbor', 'stavanger-old-harbor': 'stavanger-harbor', strandkaien: 'stavanger-harbor',
    'stavanger-seilforening': 'stavanger-sailing-club', seilforening: 'stavanger-sailing-club', solyst: 'stavanger-sailing-club', 'stavanger-sailing': 'stavanger-sailing-club', 'stavanger-marina': 'stavanger-sailing-club',
    'stavanger-club-house': 'stavanger-clubhouse'};
  window.FP_STAVANGER_MENU = MENU;   // menutabs.js files these under Go to > Earth places
  let going = false;
  function catalog() { const R = window.FP_ROOMS; if (!R) return false; if (!R.CATALOG.stavanger) R.CATALOG.stavanger = {title: 'Gamle Stavanger & Sailing Club', module: MOD, fallbackUrl: null}; return true; }
  async function go(key) {
    const k = SPOTS[key] ? key : ALIAS[key]; if (!k || !catalog()) return false; const sub = SPOTS[k], R = window.FP_ROOMS;
    if (R.current === 'stavanger' && window.FP_STAVANGER_ROOM) { window.FP_STAVANGER_ROOM.show(sub); return true; }
    if (going || R.busy) return false; going = true;
    try { if (R.current) await R.leave({});
      const ok = await R.enter('stavanger', {via: 'menu', sub});
      if (!ok && W3D.toast) W3D.toast('Could not open Gamle Stavanger - try again', 3500); return ok;
    } finally { going = false; } }
  W3D.stavanger = {go, SPOTS, ALIAS, MENU};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.keys(SPOTS).concat(Object.keys(ALIAS)).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; }); })();
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (SPOTS[sp] || ALIAS[sp]) (function wait(n) { if (n > 400) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400); setTimeout(() => go(sp), 600); })(0);
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    const ge = document.getElementById('gs-earth'), gb = ge && (ge.querySelector(':scope > .jf-body') || ge.querySelector('.jf-body'));
    MENU.forEach(([w, label]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); go(w); }); (gb || inbox).appendChild(b); } });
    const id = 'jfv-stav'; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#9fd3ff');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Gamle Stavanger & Sailing Club'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.75); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => go('gamle-stavanger')); bar.appendChild(p); } }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar') || document.getElementById('ui')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
