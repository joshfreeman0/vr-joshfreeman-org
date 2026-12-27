/* v3 Dec 4 2026 (owner): no green 'Dinosaurs' tab in the middle of the menus; Dinosaur Park is a normal entry
   (Go to > Raynham, wrist Pond & Palace / Raynham & Taunton / Space & Science) in the same style as the rest.
   Dinosaurs jump (Dec 2 2026, the owner): keep the herd by the rocket pad in the field
   next to the Palace in Raynham, and give a one-click Dinosaurs button on the
   left-wrist rooms menu, the main Rooms / Go to menu, and ?spot=dinosaurs.
   Does not place or duplicate dinosaurs at spawn. */
(function () {
  'use strict';
  if (window.FP_DINOS_GOTO) return;
  window.FP_DINOS_GOTO = 1;
  const W3D = window.W3D = window.W3D || {};
  const PAD = {x: 538, z: 908};   // Palais aire de lancement after RM_DA=129, RM_DB=729: X(554)=538, Z(908)=908
  const FALLBACK_SITE = {x: 425, z: 880};

  function hud(t) {
    if (W3D.toast) W3D.toast(t, 2800);
    else if (window.JFVR && JFVR.hud) JFVR.hud(t);
  }

  function siteOf() {
    const s = W3D.dinosaur && W3D.dinosaur.site;
    return (s && isFinite(s.x) && isFinite(s.z)) ? s : FALLBACK_SITE;
  }

  function padOf() {
    const g = window.FP_PALAIS && FP_PALAIS.launchGroup;
    if (g && g.position && isFinite(g.position.x)) return {x: g.position.x, z: g.position.z};
    return PAD;
  }

  function protectFromCull() {
    const mark = o => {
      if (!o) return;
      o.userData = o.userData || {};
      o.userData.noFar = true;
      o.userData.noCull = true;
      if (o.traverse) o.traverse(c => { c.userData = c.userData || {}; c.userData.noFar = true; c.userData.noCull = true; });
    };
    try {
      const D = window.FP_DINOWORLD;
      if (D && D.walk) mark(D.walk);
      const sc = document.querySelector('a-scene');
      if (sc && sc.object3D) sc.object3D.traverse(o => {
        const n = (o.name || '') + '|' + ((o.parent && o.parent.name) || '');
        if (/dino|argentinosaurus|dinosaur-walk|walk-trex|walk-tricer|walk-stego/i.test(n)) mark(o);
      });
    } catch (e) {}
  }

  function go() {
    try { if (W3D.dinosaur && W3D.dinosaur.ensure) W3D.dinosaur.ensure(); } catch (e) {}
    const s = siteOf();
    /* ~14 m in front of the life-size herd, standing at 6-ft eye level and looking slightly up at the towering animals;
       rocket pad and Palace are behind them (site-local +z). */
    const A = (isFinite(s.yawDeg) ? s.yawDeg : 56) * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), loc = (lx, lz) => [s.x + lx * ca + lz * sa, s.z - lx * sa + lz * ca];
    const [x, z] = loc(-1, 6), [tx, tz] = loc(-1, 27);
    const yaw = Math.atan2(-(tx - x), -(tz - z)) * 180 / Math.PI;
    if (typeof W3D.teleportTo === 'function') W3D.teleportTo(x, undefined, z, yaw);
    const cam = document.querySelector('[camera]');
    const lc = cam && cam.components && cam.components['look-controls'];
    const sc = document.querySelector('a-scene');
    if (lc && lc.pitchObject && !(sc && sc.is && sc.is('vr-mode'))) lc.pitchObject.rotation.x = 0.24;
    protectFromCull();
    hud('Dinosaurs · by the rocket pad in the field by the Palace in Raynham');
  }

  W3D.spots = W3D.spots || {};
  ['dinosaurs', 'dinos', 'dino-field', 'palace-dinosaurs'].forEach(k => { W3D.spots[k] = go; });
  W3D.dinosGoto = {go, siteOf, padOf, protectFromCull};

  /* ?spot=dinosaurs works even if index.html's SPOT_ALIAS has not been patched yet.
     Only the first arrival is rewritten; later Go-to clicks (e.g. Bank terrace) stay as asked. */
  if (typeof window.goWorld === 'function' && !window.goWorld._dinosGoto) {
    const orig = window.goWorld;
    let first = true;
    window.goWorld = function (spot) {
      const sp = ((window.QS && QS.get && QS.get('spot')) || new URLSearchParams(location.search).get('spot') || '').toLowerCase();
      if (first && (sp === 'dinosaurs' || sp === 'dinos') && (!spot || spot === 'terrace' || spot === 'dinosaurs' || spot === 'dinos')) {
        first = false;
        return orig.call(this, 'dinosaurs');
      }
      first = false;
      if (spot === 'dinos') spot = 'dinosaurs';
      return orig.call(this, spot);
    };
    window.goWorld._dinosGoto = 1;
  }

  function add2D() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools') || document.getElementById('ui');
    if (inbox && !document.getElementById('dinos-go')) {
      const b = document.createElement('button');
      b.id = 'dinos-go'; b.type = 'button'; b.dataset.w = 'dinosaurs'; b.textContent = 'Dinosaur Park (by the rocket pad)';   // default menu style (Dec 4 2026)
      b.addEventListener('click', ev => { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); go(); });
      inbox.appendChild(b);
    }
    /* Dec 4 2026 (owner): the green 'Dinosaurs' button beside the tab bar is gone; remove it if an old copy left it. */
    const old = document.getElementById('dinos-go-top'); if (old) old.remove();
    return !!(document.getElementById('dinos-go'));
  }

  function addVRBar() {
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-dinosaurs')) {
      const p = document.createElement('a-plane');
      p.id = 'jfv-dinosaurs'; p.className = 'btn clickable';
      p.setAttribute('position', '0 -4 0'); p.setAttribute('width', 1.3); p.setAttribute('height', 0.26);
      p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text');
      t.setAttribute('value', 'Dinosaur Park'); t.setAttribute('align', 'center');
      t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
      p.appendChild(t);
      p.addEventListener('click', () => go());
      bar.appendChild(p);
    }
    return !!(document.getElementById('jfv-dinosaurs'));
  }

  function hookWrist() {
    const SYS = W3D.wristMenu;
    if (!SYS || !SYS.draw || SYS._dinosGoto) return !!SYS && !!SYS._dinosGoto;
    const op = SYS.press, ob = SYS.build;   // Dec 4 2026: no green header button painted over the ROOMS header any more
    SYS.press = function (h) {
      if (h && h.k === 'dinos') {
        go();
        try { if (SYS.setSuppress) SYS.setSuppress(true); if (SYS.show) SYS.show(false); } catch (e) {}
        hud('Going to Dinosaurs');
        return;
      }
      if (h && h.k === 'item' && (h.v === 'w:dinosaurs' || h.v === 'dinosaurs')) { go(); try { if (SYS.setSuppress) SYS.setSuppress(true); if (SYS.show) SYS.show(false); } catch (e) {} return; }
      return op.apply(this, arguments);
    };
    if (typeof ob === 'function') SYS.build = function () {
      ob.apply(this, arguments);
      try {
        const items = SYS.items && SYS.items();
        if (items && items.pond && !items.pond.some(it => it.key === 'w:dinosaurs')) {
          items.pond.push({key: 'w:dinosaurs', label: 'Dinosaur Park (rocket pad)', run: go});
        }
      } catch (e) {}
    };
    SYS._dinosGoto = 1;
    return true;
  }

  let n = 0;
  const iv = setInterval(() => {
    n++;
    add2D(); addVRBar(); hookWrist();
    if (n === 3 || n === 10) protectFromCull();
    if (n > 240) clearInterval(iv);
  }, 500);

  function boot() {
    if (!window.W3D_READY) return setTimeout(boot, 400);
    setTimeout(protectFromCull, 2800);
    setTimeout(protectFromCull, 8000);
  }
  boot();
})();
