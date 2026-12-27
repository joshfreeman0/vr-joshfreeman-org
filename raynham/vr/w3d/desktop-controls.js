/* Desktop on-screen controls (Nov 30, the owner: "there needs to be buttons that show on the screen what buttons to use on the keyboard when on
   computer desktop so can move up and down, fly mode"). Desktop (mouse + keyboard) browsers only: hidden on phones/tablets (they get the
   touch joystick from locomotion.js), on Quest/Pico browsers, and while in immersive VR (enter-vr / exit-vr).
   Keys (existing bindings, shown as key caps; they light up while pressed):
     W A S D / arrow keys = move, mouse drag = look, Q / E = turn left / right,
     G = Fly on/off (new here: F is taken by Friends in friends.js), Space = up, Shift = down while flying (world.js w3d-keys).
   Buttons: Fly toggles fly mode (gold when on). Up / Down rise / sink while held (a single click nudges ~0.5 s); Up turns Fly on first if you're
   walking. They drive the rig through JFVR.touchUp, the same path as the phone Up/Down buttons and the Quest stick (thumbstick-move), so floors,
   ceilings, lifts and the fly height limit all still apply. "−" tucks the panel into a small "Controls" pill (remembered on this device). */
(function () {
  if (window.FPDC) return;
  const ua = navigator.userAgent || '';
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const touchOnly = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && !mm('(any-pointer: fine)');
  if (/OculusBrowser|Quest|Pico|Mobile|Android|iPhone|iPad/i.test(ua) || touchOnly) return;
  const J = () => (window.JFVR = window.JFVR || {fly: false});
  const FPDC = window.FPDC = {upHeld: 0, collapsed: localStorage.getItem('fpdc_collapsed') === '1'};
  const css = document.createElement('style');
  css.textContent =
    '#fpdc{position:fixed;left:12px;top:58px;z-index:29;font:600 12px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#f4ead2;user-select:none;-webkit-user-select:none}' +
    '#fpdc .pn{background:rgba(18,20,24,.78);border:1px solid rgba(201,162,74,.75);border-radius:12px;padding:8px 9px 9px;box-shadow:0 2px 10px rgba(0,0,0,.45);backdrop-filter:blur(3px);width:208px;box-sizing:border-box}' +
    '#fpdc .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;color:#ffd76a;font-size:12px;letter-spacing:.04em;text-transform:uppercase}' +
    '#fpdc button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}' +
    '#fpdc .x{background:transparent;border:1px solid rgba(201,162,74,.6);color:#ffd76a;border-radius:6px;width:22px;height:20px;line-height:16px;padding:0;font-size:15px}' +
    '#fpdc .x:hover{background:rgba(201,162,74,.2)}' +
    '#fpdc .rw{display:flex;align-items:center;gap:4px;margin:3px 0;white-space:nowrap}' +
    '#fpdc .lb{width:40px;color:#cfc4a8;font-weight:500}' +
    '#fpdc kbd{display:inline-block;min-width:17px;padding:2px 4px;border-radius:5px;background:#2a2c31;border:1px solid #5c5444;border-bottom-width:2px;color:#fff;font:700 11px/1.15 ui-monospace,Menlo,Consolas,monospace;text-align:center;box-sizing:border-box;transition:background .08s,color .08s}' +
    '#fpdc kbd.on{background:#ffd700;color:#111;border-color:#ffd700}' +
    '#fpdc .bt{display:flex;gap:5px;margin-top:7px}' +
    '#fpdc .b{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px 5px;border-radius:9px;border:1px solid rgba(201,162,74,.8);background:rgba(40,36,28,.9);color:#ffe08a;font-size:12.5px;touch-action:none}' +
    '#fpdc .b:hover{background:rgba(70,60,36,.95)}' +
    '#fpdc .b.on,#fpdc .b.held{background:#ffd700;color:#111;border-color:#ffd700}#fpdc .b.on kbd,#fpdc .b.held kbd{background:#111;color:#ffd700;border-color:#111}' +
    '#fpdc .b kbd{font-size:10px;min-width:0}' +
    '#fpdc .nt{margin-top:5px;color:#a99f86;font-weight:500;font-size:10.5px;text-align:center}' +
    '#fpdc .pill{display:none;align-items:center;gap:6px;padding:6px 10px;border-radius:16px;border:1px solid rgba(201,162,74,.8);background:rgba(18,20,24,.8);color:#ffd76a;box-shadow:0 2px 8px rgba(0,0,0,.4)}' +
    '#fpdc .pill:hover{background:rgba(40,36,28,.92)}' +
    '#fpdc.cl .pn{display:none}#fpdc.cl .pill{display:inline-flex}#fpdc.hid,.vrmode #fpdc{display:none!important}';
  document.head.appendChild(css);
  const K = (code, txt) => '<kbd data-k="' + code + '">' + txt + '</kbd>';
  function mk() {
    if (document.getElementById('fpdc')) return;
    const d = document.createElement('div'); d.id = 'fpdc'; d.setAttribute('aria-label', 'Keyboard controls');
    d.innerHTML =
      '<button class="pill" type="button" tabindex="-1" title="Show keyboard controls">\u2328 Controls</button>' +
      '<div class="pn"><div class="hd"><span>\u2328 Controls</span><button class="x" type="button" tabindex="-1" title="Hide controls">\u2212</button></div>' +
      '<div class="rw"><span class="lb">Move</span>' + K('KeyW', 'W') + K('KeyA', 'A') + K('KeyS', 'S') + K('KeyD', 'D') + '<span style="color:#8d846d">/</span>' +
        K('ArrowUp', '\u2191') + K('ArrowLeft', '\u2190') + K('ArrowDown', '\u2193') + K('ArrowRight', '\u2192') + '</div>' +
      '<div class="rw"><span class="lb">Turn</span>' + K('KeyQ', 'Q') + K('KeyE', 'E') + '<span class="lb" style="width:auto;margin-left:8px">Look</span><kbd style="font-family:system-ui">\ud83d\uddb1 drag</kbd></div>' +
      '<div class="bt">' +
        '<button class="b fly" type="button" tabindex="-1" title="Fly mode on/off (G)"><span>\u2708 Fly</span>' + K('KeyG', 'G') + '</button>' +
        '<button class="b up" type="button" tabindex="-1" data-u="-1" title="Hold to go up (Space)"><span>\u25b2 Up</span>' + K('Space', 'Space') + '</button>' +
        '<button class="b dn" type="button" tabindex="-1" data-u="1" title="Hold to go down (Shift)"><span>\u25bc Down</span>' + K('Shift', 'Shift') + '</button>' +
      '</div><div class="nt">Up/Down work while flying \u00b7 hold to keep moving</div></div>';
    document.body.appendChild(d); FPDC.el = d;
    // never let the HUD take keyboard focus (Space would "click" it) or pass clicks/drags through to the scene
    ['pointerdown', 'mousedown', 'click', 'dblclick', 'wheel', 'touchstart'].forEach(ev => d.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'mousedown') e.preventDefault(); }));
    const setCl = v => { FPDC.collapsed = v; d.classList.toggle('cl', v); try { localStorage.setItem('fpdc_collapsed', v ? '1' : '0'); } catch (e) {} };
    setCl(FPDC.collapsed);
    d.querySelector('.x').addEventListener('click', () => setCl(true));
    d.querySelector('.pill').addEventListener('click', () => setCl(false));
    d.querySelector('.fly').addEventListener('click', () => FPDC.toggleFly());
    d.querySelectorAll('.up,.dn').forEach(b => {
      let t0 = 0, pid = null;
      const on = e => { if (e.button > 0) return; pid = e.pointerId; t0 = performance.now(); try { b.setPointerCapture(pid); } catch (er) {} FPDC.hold(+b.dataset.u); e.preventDefault(); };
      const off = () => { if (pid === null) return; pid = null; const left = 550 - (performance.now() - t0); if (left > 0) setTimeout(() => { if (pid === null) FPDC.hold(0); }, left); else FPDC.hold(0); };
      b.addEventListener('pointerdown', on); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, off));
    });
    place(); sync();
  }
  FPDC.setFly = on => { const j = J(); if (!!j.fly === !!on) return; if (j.toggleFly) j.toggleFly(); if (!!j.fly !== !!on) { j.fly = !!on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (j.fly ? 'ON' : 'OFF')); } sync(); };
  FPDC.toggleFly = () => { const j = J(); FPDC.setFly(!j.fly); };
  // dir: -1 = up, 1 = down, 0 = stop (JFVR.touchUp convention used by thumbstick-move)
  FPDC.hold = dir => { const j = J(); FPDC.upHeld = dir; if (dir === -1 && !j.fly) FPDC.setFly(true); j.touchUp = dir; sync(); };
  function sync() { const d = FPDC.el; if (!d) return; const j = J();
    d.querySelector('.fly').classList.toggle('on', !!j.fly);
    d.querySelector('.up').classList.toggle('held', FPDC.upHeld === -1 || !!keys.Space);
    d.querySelector('.dn').classList.toggle('held', FPDC.upHeld === 1 || !!keys.Shift); }
  // keyboard: G toggles fly; light up the matching key caps
  const keys = {};
  const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  const inXR = () => { const sc = document.querySelector('a-scene'); return !!(sc && sc.is && (sc.is('vr-mode') || sc.is('ar-mode'))); };
  const norm = c => (c === 'ShiftLeft' || c === 'ShiftRight') ? 'Shift' : c;
  const lite = () => { const d = FPDC.el; if (!d) return; d.querySelectorAll('kbd[data-k]').forEach(k => k.classList.toggle('on', !!keys[k.dataset.k] || (k.dataset.k === 'KeyG' && !!J().fly))); sync(); };
  document.addEventListener('keydown', e => {
    if (typing(e.target)) return; keys[norm(e.code)] = true;
    if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !inXR()) FPDC.toggleFly();
    lite();
  });
  document.addEventListener('keyup', e => { keys[norm(e.code)] = false; lite(); });
  window.addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false); if (FPDC.upHeld) FPDC.hold(0); lite(); });
  // stay clear of the top-left account button (fpacct-ui) and any other fixed control in that corner
  function place() { const d = FPDC.el; if (!d) return; let top = 12;
    document.querySelectorAll('body > button, body > div, body > a').forEach(e => { if (e === d || e.id === 'ui') return; const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = e.getBoundingClientRect(); if (r.width && r.height && r.left < 230 && r.top < 120 && r.bottom < 160 && r.width < innerWidth * 0.5) top = Math.max(top, r.bottom + 8); });
    d.style.top = Math.round(top) + 'px'; }
  FPDC.place = place;
  function vr(on) { if (FPDC.el) FPDC.el.classList.toggle('hid', !!on); if (on && FPDC.upHeld) FPDC.hold(0); }
  const hook = () => { const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(hook, 300);
    sc.addEventListener('enter-vr', () => vr(sc.is('vr-mode') || sc.is('ar-mode') || true)); sc.addEventListener('exit-vr', () => vr(false)); };
  hook();
  setInterval(() => { const sc = document.querySelector('a-scene'); if (FPDC.el) { FPDC.el.classList.toggle('hid', !!(sc && sc.is && sc.is('vr-mode'))); place(); lite(); } }, 400);
  if (document.body) mk(); else document.addEventListener('DOMContentLoaded', mk);
})();
