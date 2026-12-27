/* Next-Gen Living Promenade hook (Dec 2026). Tiny and safe to load with the main world:
   1. Menu entries "Next-Gen Living Promenade (Demo)" (2D: Go to > Raynham; VR menu) that open /raynham/vr/nextgen/ - the demo's
      models, voices and code load only then (zero startup weight here). W3D.spots['nextgen-demo'] goes there too.
   2. Global Graphics Quality tier (Ultra / High / Balanced / Light), shared with the demo through localStorage 'fpGfxTier'.
      Auto-pick: High on desktop, Balanced on Quest, Light on phones. In the main world it sets the render resolution
      (Light = 1x on phones so they stay smooth; High/Ultra keep the current full sharpness). window.FP_GFX exposes it. */
(function () {
  'use strict';
  if (window.FP_NGHOOK) return; window.FP_NGHOOK = 1;
  const DEMO = '/raynham/vr/nextgen/', LABEL = 'Next-Gen Living Promenade (Demo)', KEY = 'fpGfxTier', ORDER = ['ultra', 'high', 'balanced', 'light'];
  const UA = navigator.userAgent || '', QUEST = /OculusBrowser|Quest|Pico|Wolvic/i.test(UA);
  const PHONE = window.FP_PHONE != null ? !!window.FP_PHONE && !QUEST : (!QUEST && /iPhone|iPod|Android.+Mobile/i.test(UA));
  const AUTO = PHONE ? 'light' : QUEST ? 'balanced' : 'high';
  const get = () => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) {} return ORDER.indexOf(t) >= 0 ? t : AUTO; };
  const name = t => t[0].toUpperCase() + t.slice(1);
  const DPR = window.devicePixelRatio || 1;
  const PR = {ultra: Math.min(DPR, 2), high: Math.min(DPR, 2), balanced: Math.min(DPR, 1.25), light: 1};
  function renderer() { const s = document.querySelector('a-scene'); return s && s.renderer; }
  function apply() { const r = renderer(), t = get(); if (!r || (r.xr && r.xr.isPresenting)) return; const want = PR[t];
    if (Math.abs(r.getPixelRatio() - want) > 0.01) { r.setPixelRatio(want); const c = r.domElement; r.setSize(c.clientWidth || innerWidth, c.clientHeight || innerHeight, false); } }
  function set(t) { if (ORDER.indexOf(t) < 0) return; try { localStorage.setItem(KEY, t); } catch (e) {} apply(); label(); if (window.JFVR && JFVR.hud) JFVR.hud('Graphics quality: ' + name(t)); }
  const cycle = () => set(ORDER[(ORDER.indexOf(get()) + 1) % ORDER.length]);
  const txt = () => 'Graphics quality: ' + name(get()) + (get() === AUTO ? ' (auto)' : '');
  function label() { const b = document.getElementById('ng-gfx'); if (b) b.textContent = txt(); const v = document.querySelector('#jfv-ng-gfx a-text'); if (v) v.setAttribute('value', 'Graphics: ' + name(get())); }
  window.FP_GFX = {get, set, auto: AUTO, tiers: ORDER.slice()};
  const open = ev => { if (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); } location.assign(DEMO); };
  const W3D = window.W3D = window.W3D || {}; W3D.spots = W3D.spots || {}; W3D.spots['nextgen-demo'] = () => open();

  function btn(id, text, fn) { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = text; b.addEventListener('click', ev => { ev.stopPropagation(); fn(ev); }); return b; }
  function vrBtn(bar, id, text, fn) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
    const t = document.createElement('a-text'); t.setAttribute('value', text); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', fn); bar.appendChild(p); }
  function place() {   // (re)home the 2D entries once the tabbed menu exists; menutabs may re-sort the panel
    const pond = document.querySelector('#gs-pond .jf-body'), look = document.querySelector('#st-look .jf-body');
    if (pond) { let b = document.getElementById('ng-demo'); if (!b) { b = btn('ng-demo', LABEL, open); b.style.background = '#ffe29a'; } if (b.parentNode !== pond) pond.appendChild(b); }
    if (look) { let g = document.getElementById('ng-gfx'); if (!g) g = btn('ng-gfx', txt(), cycle); if (g.parentNode !== look) look.appendChild(g); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('jfv-ng-demo')) { vrBtn(bar, 'jfv-ng-demo', 'Next-Gen Promenade', open); vrBtn(bar, 'jfv-ng-gfx', 'Graphics: ' + name(get()), cycle); }
    return !!(pond && look);
  }
  let n = 0; const iv = setInterval(() => { n++; const ok = place(); apply(); if (n > 40 && (ok || n > 200)) clearInterval(iv); }, 1500);
  const s = document.querySelector('a-scene'); if (s) s.addEventListener('exit-vr', () => setTimeout(apply, 300));
})();
