/* Court tennis rooms gateway (Nov 30 2026). Three real-tennis courts - Charleston Racquet Club, the National Tennis Club (Newport)
   and the Tennis & Racquet Club (Boston) - are FP_ROOMS guest rooms from one module, vr/rooms/courttennis.js, built inside this
   page (no navigation, so Quest stays in VR). This file adds them to the FP_ROOMS catalog at runtime (fprooms.js unchanged) plus
   the ways in: Go to > Rooms (2D and VR menus, filed by menutabs.js), W3D.spots['ct-charleston' | 'ct-newport' | 'ct-boston'], and
   links ?room= (or ?spot=) ct-charleston / charleston, ct-newport / newport-court-tennis, ct-boston / boston-court-tennis.
   Return to Raynham (in-room stand, 2D button, or the menu's Leave room) puts you back where you were before you went in. */
(function () {
  'use strict';
  const MOD = '/raynham/vr/rooms/courttennis.js?v=2';
  const CLUBS = [
    ['ct-charleston', 'Charleston Racquet Club', 'Court tennis: Charleston', 'Charleston court', /^(ct-charleston|charleston|charleston-racquet-club|charleston-court-tennis)$/],
    ['ct-newport', 'National Tennis Club, Newport', 'Court tennis: Newport', 'Newport court', /^(ct-newport|newport-court-tennis|national-tennis-club)$/],
    ['ct-boston', 'Tennis & Racquet Club, Boston', 'Court tennis: Boston', 'Boston court', /^(ct-boston|boston-court-tennis|tennis-and-racquet-club|tandr)$/]];
  const isCT = n => !!n && CLUBS.some(c => c[0] === n);
  const hud = m => { if (window.W3D && W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  let back = null;
  function catalog() { if (!window.FP_ROOMS) return false; for (const [k, t] of CLUBS) if (!FP_ROOMS.CATALOG[k]) FP_ROOMS.CATALOG[k] = {title: t, module: MOD, fallbackUrl: null}; return true; }
  (function cat() { if (!catalog()) setTimeout(cat, 300); })();
  function closeMenu() { const bar = document.getElementById('vrbar'), mt = document.querySelector('[menu-toggle]');
    if (bar && bar.object3D && bar.object3D.visible && mt && mt.components['menu-toggle']) try { mt.components['menu-toggle'].toggle(); } catch (e) {} }
  function savePose() { const cam = document.querySelector('[camera]'), rig = document.querySelector('#rig');
    if (!cam || !rig || !window.W3D || !W3D.root || !W3D.root.visible || W3D.inRoom) return null;
    const p = cam.object3D.getWorldPosition(new THREE.Vector3()); return {x: p.x, y: rig.object3D.position.y, z: p.z, yaw: rig.object3D.rotation.y * 180 / Math.PI}; }
  async function enter(name) {
    const R = window.FP_ROOMS; if (!R || R.busy || !window.W3D || !W3D.root || !catalog()) return false;
    const c = CLUBS.find(x => x[0] === name); if (!c) return false;
    if (R.current === name) return true; closeMenu();
    if (R.current) { const keep = isCT(R.current) ? back : null; await R.leave({}); back = keep || savePose(); }
    else back = savePose();
    hud('Entering ' + c[1] + '...');
    const ok = await R.enter(name, {via: 'menu'});
    if (!ok) hud(c[1] + ' could not load - try again');
    return ok;
  }
  async function home() {
    const R = window.FP_ROOMS; if (!R || !R.current) return; const b = back; back = null;
    await R.leave(b ? {} : {spot: 'vesta'});
    if (b && window.W3D && W3D.teleportTo) W3D.teleportTo(b.x, b.y, b.z, b.yaw);
  }
  window.FP_COURTTENNIS = {CLUBS, enter, home, get back() { return back; }};
  (function reg() { if (!window.W3D || !W3D.spots) return setTimeout(reg, 300); for (const [k] of CLUBS) W3D.spots[k] = () => enter(k); })();
  // the menu's Leave room (worldrooms.js) brings you back the same way when you are on a court
  (function wrapHome() { const WR = window.FP_WORLDROOMS; if (!WR || !WR.home) return setTimeout(wrapHome, 500); if (WR.home._ct) return;
    const og = WR.home, w = function () { if (window.FP_ROOMS && isCT(FP_ROOMS.current)) return home(); return og.apply(this, arguments); }; w._ct = 1; WR.home = w; })();
  const QS = new URLSearchParams(location.search), q = (QS.get('room') || QS.get('spot') || '').toLowerCase(), hit = CLUBS.find(c => c[4].test(q));
  if (hit) (function wait(n) {
    if (n > 240) return; const ready = window.W3D_READY && window.W3D && W3D.root && W3D.spots && window.FP_ROOMS && !(W3D.arrival && W3D.arrival.active);
    if (!ready) return setTimeout(() => wait(n + 1), 500); setTimeout(() => enter(hit[0]), 2500); })(0);
  function menus() {
    const far = document.getElementById('go-far'), bar = document.getElementById('vrbar');
    for (const [k, , l2, lv] of CLUBS) { const id = k.slice(3);
      if (far && !document.getElementById('ctlink-' + id)) { const b = document.createElement('button'); b.id = 'ctlink-' + id; b.type = 'button'; b.textContent = l2;
        b.addEventListener('click', ev => { ev.preventDefault(); enter(k); }); far.appendChild(b); }
      if (bar && !document.getElementById('jfv-ct-' + id)) { const p = document.createElement('a-plane'); p.id = 'jfv-ct-' + id; p.className = 'btn';
        p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#c9e7a0');
        const t = document.createElement('a-text'); t.setAttribute('value', lv); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
        p.appendChild(t); p.addEventListener('click', () => enter(k)); bar.appendChild(p); } }
  }
  const sc = document.querySelector('a-scene');
  if (!sc) document.addEventListener('DOMContentLoaded', menus); else if (sc.hasLoaded) menus(); else sc.addEventListener('loaded', menus);
  setTimeout(menus, 4000);
})();
