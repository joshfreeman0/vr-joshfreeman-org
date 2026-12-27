/* Instant immersion (Dec 2026, the owner: "it is still loading extremely slow and is black for quite a while ... I need a quick load so
   you're immediately immersed into VR").
   Why the screen sat blank/black: nothing was drawn until the WHOLE world was built (terrain, bank, every room and district), and the
   first full frame then compiled every shader in the world at once (~240-370 GPU programs) - a long freeze on the Quest, shown as a
   black void in the headset (the old load cover was a black sphere) and a blank page in 2D.
   What this does (additive - every module and every <script> other builds add to index.html still loads exactly as before):
   1. Sky backdrop from millisecond 0 (page + loading card), never black or white; the in-headset load cover is sky blue.
   2. As soon as the terrain and the pond exist (world.js calls W3D.onCore), the sky, haze, ground and water are shown and you are
      placed at your arrival spot (the ?spot= one when it is a plain spot) - you can look around and move while the rest builds.
      world.js yields a frame between its build steps so the view keeps drawing.
   3. Everything built after that is kept out of the frame (a spare layer bit, never `visible`, so nothing else is disturbed) until
      its shaders have been compiled in the background (renderer.compileAsync, parallel on the Quest), then revealed nearest-first
      over a few frames. Hidden objects are not held back: they are released untouched and compile when they are first shown.
   ?noinstant=1 turns all of this off (the old one-shot load). FP_INSTANT.marks has the timings. */
(function () {
  'use strict';
  if (window.FP_INSTANT) return;
  const OFF = /[?&]noinstant=1/.test(location.search);
  const now = () => Math.round(performance.now());
  const I = window.FP_INSTANT = {off: OFF, marks: {}, parked: 0, released: 0, cycles: 0};
  const mark = k => { if (I.marks[k] == null) I.marks[k] = now(); };
  /* 1. first paint */
  const st = document.createElement('style');
  st.textContent = 'html,body{background:#9fc6e9 linear-gradient(180deg,#4f8fd6 0%,#8fbde8 38%,#d6e5ef 58%,#a9bfa0 60%,#6f8f72 78%,#4e6e5c 100%) fixed;min-height:100%}' +
    '#load:not(.fail):not(.bg){top:34%;left:50%;right:auto;width:min(86vw,460px);transform:translateX(-50%);box-sizing:border-box;padding:16px 20px 14px;border-radius:16px;' +
    'background:rgba(18,32,52,.55);border:1px solid rgba(255,215,0,.55);color:#fff3c4;font-size:16px;text-shadow:none;box-shadow:0 8px 30px rgba(0,0,0,.25)}' +
    '#load:not(.fail):not(.bg)::before{content:"RAYNHAM";display:block;font:700 24px/1.2 Georgia,serif;letter-spacing:.14em;color:#ffd700;margin-bottom:8px}' +
    '#load:not(.fail):not(.bg)::after{content:"";display:block;height:4px;margin:12px auto 0;width:60%;border-radius:2px;background:linear-gradient(90deg,transparent,#ffd700,transparent);background-size:50% 100%;background-repeat:no-repeat;animation:fpld 1.2s linear infinite}' +
    '@keyframes fpld{from{background-position:-50% 0}to{background-position:150% 0}}' +
    '#load.bg{color:#fff3c4;text-shadow:0 0 4px #000}';
  (document.head || document.documentElement).appendChild(st);
  /* the early splash card in index.html: mirrors the loading text, fades once the ground is on show (or at ready / on failure) */
  (function splash() {
    const sp = document.getElementById('fpsplash'); if (!sp) { if (document.readyState === 'loading') setTimeout(splash, 50); return; }
    const txt = document.getElementById('fpsplash-s');
    let gone = false; const hide = I.hideSplash = () => { if (gone) return; gone = true; clearInterval(iv); mark('splashOff'); sp.classList.add('off'); setTimeout(() => sp.remove(), 600); };
    const iv = setInterval(() => {
      const l = document.getElementById('load');
      if (l && !l.dataset.failed && l.className !== 'bg' && txt && l.textContent && txt.textContent !== l.textContent) txt.textContent = l.textContent;
      if (window.FP_CORE_SHOWN || window.W3D_READY || window.JFVR_failed || (l && l.dataset.failed)) hide();
    }, 100);
  })();
  if (OFF) return;
  const W = window.W3D = window.W3D || {};
  const PARK = 1 << 31;
  let scn = null, gate = false, pend = [], cycling = false, gateEnd = 0, core = null;
  const isDrawable = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  function park(o) { const u = o.userData; if (u.__fpL !== undefined || (core && core.has(o))) return; u.__fpL = o.layers.mask; o.layers.mask = PARK; pend.push(o); I.parked++; }
  function unpark(o) { const u = o.userData; if (u.__fpL === undefined) return; if (o.layers.mask === PARK) o.layers.mask = u.__fpL; delete u.__fpL; I.released++; }
  /* park every drawable in the world group and in plain (non A-Frame) groups hung on the scene; the rig, menus and A-Frame entities
     are never touched */
  function scan(s3) {
    const ch = s3.children;
    for (let i = 0; i < ch.length; i++) { const c = ch[i]; if (c.el || c === W.sky) continue;
      c.traverse(o => { if (o !== W.sky && isDrawable(o) && o.userData.__fpL === undefined && !o.userData.__fpSeen) { o.userData.__fpSeen = 1; park(o); } }); }
  }
  function shown(o) { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p.isScene) return true; } return false; }
  function frame() { return new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; setTimeout(r, 0); } }; requestAnimationFrame(f); setTimeout(f, 80); }); }
  /* compile what is parked and on show, then reveal it nearest-first; hidden parked objects are simply released */
  async function cycle() {
    if (cycling || !scn || !scn.renderer || !pend.length) return; cycling = true; I.cycles++;
    try {
      const list = pend; pend = [];
      const vis = [];
      for (const o of list) { if (shown(o)) vis.push(o); else unpark(o); }
      if (vis.length) {
        const r = scn.renderer, s3 = scn.object3D, cam = scn.camera;
        /* nearest first: compile + show the closest objects, the rest wait for the next cycle */
        { const cp0 = new THREE.Vector3(), w0 = new THREE.Vector3(); cam.getWorldPosition(cp0); const dd = new Map();
          for (const o of vis) { o.getWorldPosition(w0); dd.set(o, w0.distanceToSquared(cp0)); } vis.sort((a, b) => dd.get(a) - dd.get(b));
          const take = Math.max(500, Math.ceil(vis.length * 0.3)); if (vis.length > take) { pend = vis.splice(take).concat(pend); } }
        const fake = {traverse: cb => { for (const o of vis) if (o.material) cb(o); }, traverseVisible: () => {}};
        const t0 = now();
        try { await Promise.race([r.compileAsync(fake, cam, s3), new Promise(res => setTimeout(res, 15000))]); } catch (e) { console.warn('instant: compile', e); }
        I.compileMs = (I.compileMs || 0) + now() - t0;
        const per = Math.max(400, Math.ceil(vis.length / 4));
        for (let i = 0; i < vis.length; i += per) { for (let j = i; j < Math.min(vis.length, i + per); j++) unpark(vis[j]); if (r.shadowMap) r.shadowMap.needsUpdate = true; await frame(); }
      }
    } finally { cycling = false; }
  }
  function startGate() {
    if (gate) return; gate = true; mark('gate');
    const s3 = scn.object3D, prev = s3.onBeforeRender;
    s3.onBeforeRender = function () { if (gate) { try { scan(s3); } catch (e) {} } if (prev) return prev.apply(this, arguments); };
    const pump = async () => {
      if (window.JFVR_failed) { stopGate(); return; }
      if (window.W3D_READY && !gateEnd) { gateEnd = performance.now() + 20000; mark('ready'); }
      if (pend.length && !cycling) cycle();
      if (window.W3D_READY && !pend.length && !cycling) mark('full');
      if (gateEnd && performance.now() > gateEnd && gate) { gate = false; mark('scanOff'); }   // stop holding new objects back
      if (!gate && !pend.length && !cycling) { mark('gateOff'); if (scn && scn.renderer && scn.renderer.shadowMap) scn.renderer.shadowMap.needsUpdate = true; return; }
      if (gateEnd && performance.now() > gateEnd + 45000) { stopGate(); return; }   // safety: never hold anything back for long
      setTimeout(pump, 200);
    };
    setTimeout(pump, 0);
  }
  function stopGate() { gate = false; const left = pend; pend = []; left.forEach(unpark); if (scn && scn.renderer && scn.renderer.shadowMap) scn.renderer.shadowMap.needsUpdate = true; mark('gateOff'); }
  I.release = stopGate;
  I.state = () => ({gate, pend: pend.length, cycling, gateEnd: Math.round(gateEnd)});
  /* the ?spot= place, when its spot is a plain move (no side effects); otherwise the bank terrace. goWorld() repeats it at ready. */
  function earlySpot() {
    const S = W.spots || {}; let k = 'terrace';
    try { const q = new URLSearchParams(location.search), sp = (q.get('spot') || '').toLowerCase();
      if (sp && !q.get('from')) { const al = (typeof SPOT_ALIAS === 'object' && SPOT_ALIAS) || {}; const kk = al[sp] || sp; const f = S[kk];
        if (f && /^\(\)\s*=>\s*W3D\.teleportTo\([^;{}]*\)$/.test(String(f).trim())) k = kk; } } catch (e) {}
    try { (S[k] || S.terrace)(); } catch (e) {}
    I.earlySpot = k;
    try { const rg = document.querySelector('#rig') || document.querySelector('[camera]').parentNode; const p = rg.object3D.position; I.earlyPos = [p.x, p.y, p.z]; } catch (e) {}
  }
  /* world.js: terrain + pond are built */
  W.onCore = function () {
    mark('core'); scn = document.querySelector('a-scene'); if (!scn || !W.root) return;
    const s3 = scn.object3D;
    core = new Set(); W.root.traverse(o => core.add(o));
    s3.fog = W.fog || null; s3.environment = W.env || null; s3.background = W.bg || null; W.root.visible = true;
    earlySpot(); window.FP_CORE = true;
    const d = document.querySelector('#load'); if (d && !d.dataset.failed) { d.className = 'bg'; d.textContent = 'Building Raynham\'s 3D graphics...'; }
    startGate();
    /* v3 (Dec 2 2026, "make it load fast like apps typically do"): the ground and pond are shown on the very next frame. v2 held them
       for a background compile that only finished once the rest of the build let go of the main thread, so on a repeat launch (every
       file already cached) the loading card stayed up ~16 s in the test browser instead of ~3 s. The core is only a handful of shaders,
       so compiling them in that first frame is quick. */
    core.forEach(o => { if (o !== W.sky && isDrawable(o)) o.userData.__fpSeen = 1; });
    core = null;
    const shownNow = () => { if (window.FP_CORE_SHOWN) return; mark('coreShown'); window.FP_CORE_SHOWN = true; if (I.hideSplash) I.hideSplash(); };
    requestAnimationFrame(() => requestAnimationFrame(shownNow)); setTimeout(shownNow, 1500);
  };
  /* world.js: the spawn (Bank Hill terrace + pavilion) is built right after the core: shown on the next frame like the core (its few shaders
     compile in that frame) instead of waiting in the background queue; the in-headset loading panel goes once it is on show */
  W.onSpawn = function () {
    mark('spawn'); if (!W.root) return;
    W.root.traverse(o => { if (o !== W.sky && isDrawable(o) && o.userData.__fpL === undefined) o.userData.__fpSeen = 1; });
    const shownNow = () => { if (window.FP_SPAWN_SHOWN) return; mark('spawnShown'); window.FP_SPAWN_SHOWN = true; };
    requestAnimationFrame(() => requestAnimationFrame(shownNow)); setTimeout(shownNow, 2500);
  };
  W.yieldFrame = frame;
})();
