/* Great Lakes cities: Chicago + Detroit (Dec 2 2026: "Build out Detroit and Chicago. Along with Chicago house music scene and
   world fair 1893. Detroit build out the rap music scene of Eminem and 8 mile. As well as the auto industry. Gm and ford").
   Loader only (nothing is built at home): registers two FP_ROOMS rooms, built on demand and disposed on leave -
     chicago -> /raynham/vr/rooms/chicago.js (Millennium Park + skyline + the Loop 'L', The Warehouse house music club, 1893 World's Fair, lakefront)
     detroit -> /raynham/vr/rooms/detroit.js (Riverfront + Renaissance Center, 8 Mile hip-hop stage, GM Pavilion + Ford assembly line)
   plus the spots (goWorld / wrist menu / ?spot= deep links) and the 2D + VR menu buttons (menutabs.js files FP_GREATLAKES_MENU under
   Go to > Earth places). All ages. Each room has Return to Raynham (Earth) buttons, a 2D button bar, and Chicago <-> Detroit links. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const ROOMS = {chicago: {title: 'Chicago', module: '/raynham/vr/rooms/chicago.js?v=1'}, detroit: {title: 'Detroit', module: '/raynham/vr/rooms/detroit.js?v=1'}};
  const SPOTS = {chicago: ['chicago', 'park'], 'chicago-park': ['chicago', 'park'], 'chicago-bean': ['chicago', 'bean'], 'chicago-house': ['chicago', 'house'], 'chicago-fair': ['chicago', 'fair'],
    'chicago-lakefront': ['chicago', 'lake'], 'chicago-l': ['chicago', 'ltrain'],
    detroit: ['detroit', 'river'], 'detroit-riverfront': ['detroit', 'river'], 'detroit-rencen': ['detroit', 'rencen'], 'detroit-spirit': ['detroit', 'spirit'], 'detroit-8mile': ['detroit', '8mile'],
    'detroit-auto': ['detroit', 'auto'], 'detroit-gm': ['detroit', 'gm'], 'detroit-ford': ['detroit', 'ford']};
  const ALIAS = {'chicago-house-music': 'chicago-house', 'chicago-warehouse': 'chicago-house', 'house-music': 'chicago-house', 'chicago-worlds-fair': 'chicago-fair', 'chicago-1893': 'chicago-fair', 'worlds-fair-1893': 'chicago-fair',
    'white-city': 'chicago-fair', 'chicago-ferris-wheel': 'chicago-fair', 'chicago-millennium-park': 'chicago-park', 'cloud-gate': 'chicago-bean', 'chicago-lake': 'chicago-lakefront', 'lake-michigan': 'chicago-lakefront',
    'detroit-8-mile': 'detroit-8mile', '8-mile': 'detroit-8mile', '8mile': 'detroit-8mile', 'eight-mile': 'detroit-8mile', 'detroit-hip-hop': 'detroit-8mile', 'detroit-rap': 'detroit-8mile', 'detroit-shelter': 'detroit-8mile',
    'detroit-gm-ford': 'detroit-auto', 'motor-city': 'detroit-auto', 'detroit-motor-city': 'detroit-auto', 'detroit-cars': 'detroit-auto', 'renaissance-center': 'detroit-rencen', 'spirit-of-detroit': 'detroit-spirit',
    'detroit-river': 'detroit-riverfront', 'gm-pavilion': 'detroit-gm', 'ford-plant': 'detroit-ford', 'ford-assembly-line': 'detroit-ford'};
  const MENU = [['chicago', 'Chicago (Millennium Park & skyline)'], ['chicago-house', 'Chicago House Music (The Warehouse)'], ['chicago-fair', "Chicago 1893 World's Fair"],
    ['detroit', 'Detroit (Riverfront & RenCen)'], ['detroit-8mile', 'Detroit 8 Mile Hip-Hop Stage'], ['detroit-auto', 'Detroit Motor City: GM & Ford']];
  window.FP_GREATLAKES_MENU = MENU;
  let going = false;
  function catalog() { const R = window.FP_ROOMS; if (!R) return false; for (const k in ROOMS) if (!R.CATALOG[k]) R.CATALOG[k] = {title: ROOMS[k].title, module: ROOMS[k].module, fallbackUrl: null}; return true; }
  const roomApi = k => k === 'chicago' ? window.FP_CHICAGO_ROOM : window.FP_DETROIT_ROOM;
  async function go(key) {
    const k = SPOTS[key] ? key : ALIAS[key]; if (!k || !catalog()) return false; const [room, spot] = SPOTS[k], R = window.FP_ROOMS;
    if (R.current === room && roomApi(room)) { roomApi(room).go(spot); return true; }
    if (going || R.busy) return false; going = true;
    try { if (R.current) await R.leave({quiet: true});
      const ok = await R.enter(room, {via: 'menu', spot});
      if (!ok && W3D.toast) W3D.toast('Could not open ' + ROOMS[room].title + ' - try again', 3500); return ok;
    } finally { going = false; } }
  W3D.greatLakes = {go, SPOTS, ALIAS, MENU, ROOMS};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.keys(SPOTS).concat(Object.keys(ALIAS)).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; }); })();
  // ?spot=chicago-house etc.: the page lands at home first (unknown spot), then we go in once the world is ready
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (SPOTS[sp] || ALIAS[sp]) (function wait(n) { if (n > 450) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400); setTimeout(() => go(sp), 600); })(0);
  // menus: 2D buttons (data-w, filed by menutabs.js under Earth places), VR bar buttons
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else go(w); }); inbox.appendChild(b); }
      const id = 'jfv-gl-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#ffe2a8');
        const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); else go(w); }); bar.appendChild(p); } }); }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
