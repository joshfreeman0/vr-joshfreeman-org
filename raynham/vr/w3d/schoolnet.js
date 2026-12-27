/* School & Education Network gateway (Dec 1 2026: "All the Raynham pond has to be a family friendly ... So that any kid can look
   through the whole network and it will be beneficial"). Loader only: registers the FP_ROOMS room 'schoolnet' (module /raynham/vr/rooms/schoolnet.js,
   built on demand, disposed on leave), the ?spot= arrivals (school-network, schools, education, learning-tracks, track spots) and the menu
   buttons (2D: Read > School & Education Network; VR: Read). Web guide: /raynham/vr/civic/school-network/. Nothing is built in the home world. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/rooms/schoolnet.js?v=2';
  const MENU = [['school-network', 'School & Education Network']];
  const SPOTS = {'school-network': null, 'school-space': 'space', 'school-earth': 'earth', 'school-nature': 'nature', 'school-civics': 'civics', 'school-culture': 'culture'};
  const ALIAS = {schoolnet: 'school-network', schools: 'school-network', school: 'school-network', education: 'school-network', 'education-network': 'school-network',
    'learning-tracks': 'school-network', 'school-and-education': 'school-network', 'earth-nature': 'school-nature', 'nature-track': 'school-nature'};
  window.FP_SCHOOLNET_MENU = MENU;   // menutabs.js files it under Read
  let going = false;
  function catalog() { const R = window.FP_ROOMS; if (!R) return false; if (!R.CATALOG.schoolnet) R.CATALOG.schoolnet = {title: 'School & Education Network', module: MOD, fallbackUrl: null}; return true; }
  async function go(key) {
    const k = key in SPOTS ? key : ALIAS[key]; if (!k || !catalog()) return false; const R = window.FP_ROOMS;
    if (going || R.busy) return false; going = true;
    try { if (R.current) await R.leave({});
      const ok = await R.enter('schoolnet', {via: 'menu', track: SPOTS[k]});
      if (!ok && W3D.toast) W3D.toast('Could not open the School & Education Network - try again', 3500); return ok;
    } finally { going = false; } }
  W3D.schoolNet = {go, SPOTS, ALIAS, MENU, guide: '/raynham/vr/civic/school-network/'};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.keys(SPOTS).concat(Object.keys(ALIAS)).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; }); })();
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (sp in SPOTS || ALIAS[sp]) (function wait(n) { if (n > 400) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400); setTimeout(() => go(sp), 600); })(0);
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); go(w); }); inbox.appendChild(b); }
      const id = 'jfv-sch-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#c8f5d8');
        const t = document.createElement('a-text'); t.setAttribute('value', 'Schools & Learning'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => go(w)); bar.appendChild(p); } });
    if (inbox && !document.getElementById('schguide2d')) { const a = document.createElement('button'); a.id = 'schguide2d'; a.type = 'button'; a.textContent = 'School Network: teacher & parent guide';
      a.addEventListener('click', e => { e.stopPropagation(); window.open('/raynham/vr/civic/school-network/', '_blank'); }); inbox.appendChild(a); } }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);
})();
