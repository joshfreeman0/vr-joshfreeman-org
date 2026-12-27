/* Drive Project Plans (Dec 1 2026: "Take all the project plans in both the buildings and the design folder ... and build all of it out."
   / "Every single plan in their build out into Raynham pond.")
   Loader only: registers the FP_ROOMS room 'driveplans' (module /raynham/vr/rooms/driveplans.js, built on demand, one scene at a time, disposed on
   leave), the ?spot= arrivals and the menu buttons (2D: Go to > Earth places > Drive Project Plans; VR: Earth places > Drive Project Plans).
   Catalog page: /raynham/vr/plans/ (data: /raynham/vr/plans/plans.json). Nothing is built in the home world, so nothing can overlap it. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/rooms/driveplans.js?v=1';
  const MENU = [['drive-plans', 'Drive Plans Concourse (all plans)'], ['widett-stadium', 'Widett Circle Stadium & Park'], ['barn-of-animals', 'The Barn of Animals (all ages)'],
    ['calf-pasture', 'Calf Pasture Pumping Station'], ['linden-court-tennis', 'Linden Street Court Tennis'], ['king-philip-tennis', 'King Philip Tennis Courts'],
    ['raynham-ms-tennis', 'Raynham Tennis Courts'], ['bsu-tennis', 'BSU Tennis Complex'], ['taunton-state-hospital', 'Taunton State Hospital Regeneration'],
    ['ados-israel', 'Ados Israel Synagogue'], ['goodmayes', 'Goodmayes Complex Upgrade'], ['nhs-model-ward', 'NHS Mental Health: model ward'],
    ['london-at-risk', 'London: Vacant & At-Risk Buildings'], ['aquaponics-farm', 'Aquaponics City Farm'], ['cohousing', 'Cohousing (12 homes)'],
    ['thermae-vita', 'Thermae Vita bathhouse'], ['barnyard-garden', 'Barnyard Pets & Kitchen Garden']];
  const SPOTS = {}; MENU.forEach(([k]) => { SPOTS[k] = [k]; });
  SPOTS['widett-stadium-air'] = ['widett-stadium', 'air']; SPOTS['widett-plans'] = ['widett-stadium'];   // Dec 26 2026: ?spot=widett-stadium now lands at the 3D stadium in the Boston world (widett-rail.js); the plans-room scene stays at ?spot=widett-plans
  SPOTS['barn-of-animals-inside'] = ['barn-of-animals', 'inside']; SPOTS['barn-of-animals-roof'] = ['barn-of-animals', 'roof'];
  const ALIAS = {driveplans: 'drive-plans', 'project-plans': 'drive-plans', 'drive-project-plans': 'drive-plans', 'plans-concourse': 'drive-plans',
    'widett-circle-stadium': 'widett-stadium', 'widett-park': 'widett-stadium', 'barnofanimals': 'barn-of-animals', 'animal-barn-club': 'barn-of-animals',
    'calf-pasture-pumping-station': 'calf-pasture', 'linden-street': 'linden-court-tennis', 'harvard-court-tennis': 'linden-court-tennis', 'borden-colony-tennis': 'king-philip-tennis',
    'bsu-tennis-complex': 'bsu-tennis', 'taunton-state': 'taunton-state-hospital', 'ados-israel-synagogue': 'ados-israel', 'goodmayes-complex': 'goodmayes', 'redbridge': 'goodmayes',
    'nhs-ward': 'nhs-model-ward', 'nhs-mental-health': 'nhs-model-ward', 'london-at-risk-buildings': 'london-at-risk', 'aquaponics': 'aquaponics-farm',
    'thermae': 'thermae-vita', 'roman-bathhouse': 'thermae-vita', 'barnyard': 'barnyard-garden', 'kitchen-garden': 'barnyard-garden'};
  window.FP_DRIVEPLANS_MENU = MENU;   // menutabs.js files these under Go to > Earth places > Drive Project Plans
  let going = false;
  function catalog() { const R = window.FP_ROOMS; if (!R) return false; if (!R.CATALOG.driveplans) R.CATALOG.driveplans = {title: 'Drive Project Plans', module: MOD, fallbackUrl: null}; return true; }
  async function go(key) {
    const k = SPOTS[key] ? key : ALIAS[key]; if (!k || !catalog()) return false; const [scene, sub] = SPOTS[k], R = window.FP_ROOMS;
    if (R.current === 'driveplans' && window.FP_DRIVEPLANS_ROOM) { window.FP_DRIVEPLANS_ROOM.show(scene, sub); return true; }
    if (going || R.busy) return false; going = true;
    try { if (R.current) await R.leave({});
      const ok = await R.enter('driveplans', {via: 'menu', scene, sub});
      if (!ok && W3D.toast) W3D.toast('Could not open the Drive Plans - try again', 3500); return ok;
    } finally { going = false; } }
  W3D.drivePlans = {go, SPOTS, ALIAS, MENU, catalog: '/raynham/vr/plans/'};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.keys(SPOTS).concat(Object.keys(ALIAS)).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; }); })();
  // ?spot=widett-stadium etc.: the page lands at home first (unknown spot), then we go in once the world is ready
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  const WIDETT_BOSTON = /^(widett-stadium|widett-circle-stadium|widett-park)$/.test(sp);   // handled by widett-rail.js (Boston world)
  if (!WIDETT_BOSTON && (SPOTS[sp] || ALIAS[sp])) (function wait(n) { if (n > 400) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400); setTimeout(() => go(sp), 600); })(0);
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    const ge = document.getElementById('gs-earth'), gb = ge && (ge.querySelector(':scope > .jf-body') || ge.querySelector('.jf-body'));
    if (gb && !document.getElementById('gs-dp')) { const d = document.createElement('details'); d.className = 'jf-sec jf-sub'; d.id = 'gs-dp'; d.style.order = 8;
      const sm = document.createElement('summary'); sm.innerHTML = 'Drive Project Plans<span class="n"></span>'; d.appendChild(sm); const b = document.createElement('div'); b.className = 'jf-body'; d.appendChild(b); gb.appendChild(d); }
    MENU.forEach(([w, label]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else go(w); }); (document.querySelector('#gs-dp .jf-body') || inbox).appendChild(b); } });
    if (inbox && !document.getElementById('dpcat2d')) { const a = document.createElement('button'); a.id = 'dpcat2d'; a.type = 'button'; a.textContent = 'All plans: catalog page';
      a.addEventListener('click', e => { e.stopPropagation(); window.open('/raynham/vr/plans/', '_blank'); }); (document.querySelector('#gs-dp .jf-body') || inbox).appendChild(a); }
    const id = 'jfv-dp-drive-plans'; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = 'drive-plans'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#ffe08a');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Drive Project Plans'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => go('drive-plans')); bar.appendChild(p); } }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
