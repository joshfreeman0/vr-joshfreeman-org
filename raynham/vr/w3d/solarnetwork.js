/* Solar System Transport Network + Moon Base (Dec 1 2026: "Also build a base on the moon. With a transport network between Mars,
   the Moon, Earth and Jupiter with its moons. And Saturn and its moons. Map out the entire network.")
   Loader only: registers the FP_ROOMS room 'solarsys' (module /raynham/vr/rooms/solarnet.js, built on demand, disposed on leave), the spots,
   ?spot= arrivals and the menu buttons. Spots: moon-base, moon-base-air, moon-base-terminal, solar-network, jupiter-hub, saturn-hub
   (+ aliases). 2D map: /raynham/vr/space/network/ (same data: /raynham/vr/space/network/network.json). Nothing is built at home. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/rooms/solarnet.js?v=2';
  const SPOTS = {'moon-base': ['moon'], 'moon-base-air': ['moon', 'air'], 'moon-base-terminal': ['moon', 'terminal'], 'moon-base-pad': ['moon', 'pad'], 'moon-base-saucer': ['moon', 'saucer'],
    'solar-network': ['orrery'], 'jupiter-hub': ['jupiter'], 'saturn-hub': ['saturn']};
  const ALIAS = {moon: 'moon-base', moonbase: 'moon-base', 'lunar-base': 'moon-base', 'moon-colony': 'moon-base', shackleton: 'moon-base', 'moon-air': 'moon-base-air', 'dispatch-terminal': 'moon-base-terminal',
    'solar-system': 'solar-network', 'solar-system-network': 'solar-network', 'transport-network': 'solar-network', 'space-network': 'solar-network', orrery: 'solar-network', network: 'solar-network',
    jupiter: 'jupiter-hub', 'jupiter-system': 'jupiter-hub', callisto: 'jupiter-hub', europa: 'jupiter-hub', ganymede: 'jupiter-hub', io: 'jupiter-hub',
    saturn: 'saturn-hub', 'saturn-system': 'saturn-hub', titan: 'saturn-hub', enceladus: 'saturn-hub', rhea: 'saturn-hub', iapetus: 'saturn-hub'};
  const MENU = [['moon-base', 'Moon Base (Shackleton Rim)'], ['solar-network', 'Solar System Transport Network'], ['jupiter-hub', 'Jupiter System (Callisto hub)'], ['saturn-hub', 'Saturn System (station)']];
  window.FP_SOLARNET_MENU = MENU;   // menutabs.js files these under Go to > Space
  let going = false;
  function catalog() { const R = window.FP_ROOMS; if (!R) return false; if (!R.CATALOG.solarsys) R.CATALOG.solarsys = {title: 'Solar System Network', module: MOD, fallbackUrl: null}; return true; }
  async function go(key) {
    const k = SPOTS[key] ? key : ALIAS[key]; if (!k || !catalog()) return false; const [scene, sub] = SPOTS[k], R = window.FP_ROOMS;
    if (R.current === 'solarsys' && window.FP_SOLARNET_ROOM) { window.FP_SOLARNET_ROOM.show(scene, sub); return true; }
    if (going || R.busy) return false; going = true;
    try { if (R.current) await R.leave({});
      const ok = await R.enter('solarsys', {via: 'menu', scene, sub});
      if (!ok && W3D.toast) W3D.toast('Could not open the Solar System network - try again', 3500); return ok;
    } finally { going = false; } }
  W3D.solarNetwork = {go, SPOTS, ALIAS, MENU, map: '/raynham/vr/space/network/'};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.keys(SPOTS).concat(Object.keys(ALIAS)).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; }); })();
  // ?spot=moon-base etc.: the page lands at home first (unknown spot), then we go in once the world is ready
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (SPOTS[sp] || ALIAS[sp]) (function wait(n) { if (n > 400) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400); setTimeout(() => go(sp), 600); })(0);
  // menus: 2D buttons (data-w, filed by menutabs.js) + 2D map link; VR bar buttons
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else go(w); }); inbox.appendChild(b); }
      const id = 'jfv-sn-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#c8e6ff');
        const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); else go(w); }); bar.appendChild(p); } });
    if (inbox && !document.getElementById('snmap2d')) { const a = document.createElement('button'); a.id = 'snmap2d'; a.type = 'button'; a.textContent = 'Network map (2D page)';
      a.addEventListener('click', e => { e.stopPropagation(); window.open('/raynham/vr/space/network/', '_blank'); }); inbox.appendChild(a); } }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
