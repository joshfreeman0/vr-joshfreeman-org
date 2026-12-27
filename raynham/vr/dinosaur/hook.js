/* Hockomock Swamp Dinosaur hook v2 (Dec 2 2026). The life-size animated Argentinosaurus now stands in the main world (w3d/dinosaur.js,
   beside the pond / Mars launch pad / palace hill), so this file only adds the menu entries and the Hockomock Swamp prompt:
   - 2D menu: a button[data-w=dinosaur] "Hockomock Swamp Dinosaur" dropped in the menu inbox; menutabs.js files it under Go to > Raynham (key w:dinosaur).
   - VR menu: a-plane#jfv-dino on #vrbar; menutabs.js lays it out in the Raynham section (key jfv-dino), so it never lands on another button.
   - Walk or fly near the middle of Hockomock Swamp (GNIS 41.997063 N, 71.074974 W = world x -580.6, z -7597.9) and a
     "Visit the life-size Argentinosaurus" button appears.
   Both buttons and the swamp prompt call goWorld('dinosaur') = the spot defined by w3d/dinosaur.js. */
(function () {
  'use strict';
  if (window.FP_DINOHOOK) return; window.FP_DINOHOOK = 2;
  const LABEL = 'Hockomock Swamp Dinosaur', SHORT = 'Swamp Dinosaur', SW = {x: -580.6, z: -7597.9, r: 450};
  const open = ev => { if (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); }
    if (typeof window.goWorld === 'function' && window.W3D && W3D.spots && W3D.spots.dinosaur) window.goWorld('dinosaur');
    else if (window.W3D && W3D.spots && W3D.spots.dinosaur) W3D.spots.dinosaur(); else location.assign('/raynham/vr/dinosaur/?spot=dinosaur'); };
  window.W3D = window.W3D || {}; W3D.hockomockDinosaur = {open, swamp: SW};
  function place() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools') || document.getElementById('ui');
    if (inbox && !document.getElementById('dino-go')) { const b = document.createElement('button'); b.id = 'dino-go'; b.type = 'button'; b.dataset.w = 'dinosaur'; b.textContent = LABEL;
      b.addEventListener('click', ev => open(ev)); inbox.appendChild(b); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-dino')) { const p = document.createElement('a-plane'); p.id = 'jfv-dino'; p.className = 'btn clickable'; p.setAttribute('position', '0 -4 0'); p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
      const t = document.createElement('a-text'); t.setAttribute('value', SHORT); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => open()); bar.appendChild(p); }
    return !!(document.getElementById('dino-go') && document.getElementById('jfv-dino'));
  }
  let near = false, told = false, pb = null;
  function prox() {
    const rig = document.querySelector('#rig'); if (!rig || !rig.object3D) return; const p = rig.object3D.position, d = Math.hypot(p.x - SW.x, p.z - SW.z), now = d < SW.r;
    if (now === near) return; near = now;
    if (!pb) { pb = document.createElement('button'); pb.id = 'dino-near'; pb.type = 'button'; pb.textContent = 'Hockomock Swamp: visit the life-size Argentinosaurus';
      pb.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:9999;font:600 14px system-ui,sans-serif;padding:11px 16px;border:0;border-radius:999px;background:#FFD700;color:#111;box-shadow:0 3px 12px rgba(0,0,0,.35);cursor:pointer;display:none';
      pb.addEventListener('click', ev => open(ev)); document.body.appendChild(pb); }
    pb.style.display = now ? 'block' : 'none';
    if (now && !told) { told = true; if (window.JFVR && JFVR.hud) try { JFVR.hud('Hockomock Swamp: open the menu > Go to > Raynham > Hockomock Swamp Dinosaur to meet the life-size Argentinosaurus'); } catch (e) {} }
  }
  let n = 0; const iv = setInterval(() => { n++; const ok = place(); if (ok || n > 200) clearInterval(iv); }, 1000);
  setInterval(prox, 2000);
})();
