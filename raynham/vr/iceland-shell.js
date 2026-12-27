/* Iceland Refuge fast page (Dec 1 2026). vr.joshfreeman.org/raynham/?spot=iceland | iceland-inside | iceland-pad open the refuge straight away
   instead of building the whole Raynham world first: the tiny hook at the top of index.html writes this script and stops the rest of
   the page (same <plaintext> trick as the phone gate), so none of the 20+ Raynham builds, Real Earth tiles or rooms load. This page is a
   minimal A-Frame scene (same A-Frame build, locomotion and Quest XR hand-off as the world) with an FP_ROOMS-compatible shim, and it mounts
   the same room module the world uses in-page (/raynham/vr/iceland-refuge.js). Rocket / saucer home: back to vr.joshfreeman.org/raynham/?spot=launchpad or
   ?spot=iceland-saucer-pad (same-origin, so Quest keeps VR). ?world=1 skips this page and opens the refuge inside the full world. */
(function () {
  'use strict';
  if (window.FP_ICELAND_SHELL) return; window.FP_ICELAND_SHELL = 1;
  var q = new URLSearchParams(location.search), sp = String(window.FP_ICELAND_DIRECT || q.get('spot') || 'iceland').toLowerCase();
  var ua = navigator.userAgent || '', quest = /OculusBrowser|Quest|Pico|Wolvic/i.test(ua);
  var lite = !quest && !/[?&]full=1/.test(location.search) && (/[?&]lite=1/.test(location.search) || /iPhone|iPad|iPod|Android/i.test(ua) || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
  window.JFVR_LITE = lite;
  document.title = 'Iceland Refuge \u00B7 Raynham';
  var feats = '{"requiredFeatures":["local-floor"],"optionalFeatures":["bounded-floor"]}';
  var css = 'html,body{margin:0;height:100%;overflow:hidden;background:#0d1a33 linear-gradient(180deg,#0b1838 0%,#2a4c8e 42%,#d99a86 60%,#2a2a2e 61%,#121214 100%) fixed}' +
    '#icl-load{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;pointer-events:none;transition:opacity .6s}#icl-load.off{opacity:0}' +
    '#icl-load .c{width:min(86vw,440px);box-sizing:border-box;padding:16px 20px 14px;border-radius:16px;text-align:center;font:16px system-ui,sans-serif;background:rgba(10,22,40,.6);border:1px solid rgba(127,246,255,.55);color:#e8fbff;box-shadow:0 8px 30px rgba(0,0,0,.3)}' +
    '#icl-load b{display:block;font:700 22px/1.2 Georgia,serif;letter-spacing:.16em;color:#9ff6ff;margin-bottom:8px}#icl-load i{display:block;height:4px;margin:12px auto 0;width:60%;border-radius:2px;background:linear-gradient(90deg,transparent,#5ff2a0,transparent) no-repeat;background-size:50% 100%;animation:iclld 1.2s linear infinite}' +
    '@keyframes iclld{from{background-position:-50% 0}to{background-position:150% 0}}#icl-load.fail{pointer-events:auto}#icl-load button{margin:12px 6px 0;padding:10px 14px;border:0;border-radius:10px;background:#ffd977;font-weight:700}' +
    '#icl-toast{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:27;padding:8px 14px;border-radius:999px;background:rgba(10,22,36,.8);color:#fff3c4;font:600 14px system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none;max-width:calc(100vw - 40px);text-align:center}' +
    '#icl-home{position:fixed;right:84px;top:22px;z-index:25;padding:8px 12px;border-radius:999px;background:rgba(255,217,119,.92);color:#111;font:700 12px system-ui,sans-serif;text-decoration:none}.icl-vr #icl-home{display:none}' +
    '';
  var scene = '<a-scene id="icl-scene" device-orientation-permission-ui="enabled: false" vr-mode-ui="enabled: true" light="defaultLightsEnabled: false" loading-screen="enabled: false" ' +
    'renderer="antialias: ' + (lite ? 'false' : 'true') + '; colorManagement: true; toneMapping: ACESFilmic; exposure: 1.0; highRefreshRate: false; foveationLevel: 1; logarithmicDepthBuffer: true; maxCanvasWidth: ' + (lite ? 1400 : 2560) + '; maxCanvasHeight: ' + (lite ? 1400 : 2560) + '">' +
    '<a-entity id="rig" icl-phys><a-entity camera="near: 0.1; far: 9000" look-controls="magicWindowTrackingEnabled: false" wasd-controls="enabled: false" position="0 1.6 0">' +
    '<a-entity cursor="fuse: false; rayOrigin: mouse" raycaster="objects: .btn; far: 90"></a-entity></a-entity>' +
    '<a-entity laser-controls="hand: right" snap-turn raycaster="objects: .btn; far: 90"></a-entity><a-entity laser-controls="hand: left" thumbstick-move raycaster="objects: .btn; far: 90"></a-entity></a-entity></a-scene>';
  document.write('<link rel="icon" href="/raynham/vr/img/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/raynham/vr/img/apple-touch-icon.png"><style>' + css + '</style><div id="icl-load"><div class="c"><b>ICELAND REFUGE</b><span id="icl-load-s">Flying in over the North Atlantic...</span><i></i></div></div>' +
    '<script src="/raynham/vr/xrhold.js?v=1" data-features=\'' + feats + '\'><\/script><script src="https://aframe.io/releases/1.5.0/aframe.min.js"><\/script>' +
    '<script>window.FP_ICELAND_SHELL_A&&FP_ICELAND_SHELL_A()<\/script><script src="/raynham/vr/locomotion.js?v=19"><\/script>' + scene +
    '<a id="icl-home" href="/raynham/">Raynham</a><div id="icl-toast"></div><script>window.FP_ICELAND_SHELL_B&&FP_ICELAND_SHELL_B()<\/script>');

  function fail(msg) { var d = document.getElementById('icl-load'); if (!d) return; d.className = 'fail'; d.innerHTML = '<div class="c"><b>ICELAND REFUGE</b><span></span><br><button id="icl-retry">Try again</button><button id="icl-world">Open Raynham</button></div>';
    d.querySelector('span').textContent = msg; d.querySelector('#icl-retry').onclick = function () { var u = new URL(location.href); u.searchParams.set('r', Date.now()); location.replace(u.toString()); };
    d.querySelector('#icl-world').onclick = function () { location.assign('/raynham/'); }; }
  window.addEventListener('error', function (e) { if (!window.ICL_READY && e && e.message && !/ResizeObserver/.test(e.message)) console.warn('iceland shell: ' + e.message); });

  /* after A-Frame: the world's XR fixes (granted-session hand-off, msdf text log depth), the walk physics */
  window.FP_ICELAND_SHELL_A = function () {
    if (!window.AFRAME) { fail('The 3D engine did not load. Check the connection and try again.'); return; }
    var P = customElements.get('a-scene') && customElements.get('a-scene').prototype;
    if (P && !P._jfEnterPatched) { var orig = P.enterVR; P._jfEnterPatched = true;
      P.enterVR = function (ar) { var sc = this; if (sc.is('vr-mode')) return Promise.resolve('Already in VR.'); if (sc._jfEntering) return sc._jfEntering;
        var go = function () { return orig.call(sc, ar); };
        var pr = (navigator.xr && !ar && !sc.checkHeadsetConnected() ? navigator.xr.isSessionSupported('immersive-vr').catch(function () { return false; }).then(go) : go());
        sc._jfEntering = Promise.resolve(pr).finally(function () { sc._jfEntering = null; }); return sc._jfEntering; }; }
    function enter(n) { var sc = document.querySelector('a-scene'); if (!sc || !sc.renderer || !sc.systems || !sc.systems.webxr) { if (n < 600) setTimeout(function () { enter(n + 1); }, 50); return; }
      if (sc.is('vr-mode')) return; sc.enterVR().catch(function (e) { console.warn('xr: granted enterVR failed', e); }); }
    window.JFVR_GRANTED = !!(window.JFXR && window.JFXR.granted);
    if (navigator.xr && navigator.xr.addEventListener) { if (window.JFVR_GRANTED) enter(0); navigator.xr.addEventListener('sessiongranted', function () { window.JFVR_GRANTED = true; enter(0); }); }
    var S = AFRAME.shaders.msdf && AFRAME.shaders.msdf.Shader.prototype;
    if (S && S.vertexShader.indexOf('vFragDepth') < 0) {
      S.vertexShader = S.vertexShader.replace('out vec2 vUV;', 'out vec2 vUV;\nout float vFragDepth;').replace('vUV = uv;', 'vUV = uv;\n  vFragDepth = 1.0 + gl_Position.w;');
      S.fragmentShader = S.fragmentShader.replace('in vec2 vUV;', 'in vec2 vUV;\nin float vFragDepth;\nuniform float logDepthBufFC;').replace('void main() {', 'void main() {\n  gl_FragDepth = log2(vFragDepth) * logDepthBufFC * 0.5 - 0.0002;'); }
    var keys = {}; var typing = function (t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
    document.addEventListener('keydown', function (e) { if (!typing(e.target)) keys[e.code] = true; }); document.addEventListener('keyup', function (e) { keys[e.code] = false; }); window.addEventListener('blur', function () { keys = {}; });
    AFRAME.registerComponent('icl-phys', {
      init: function () { this.prev = new THREE.Vector3(); this.vy = 0; this.held = 0; },
      tick: function (t, dt) { var R = window.FP_ICELAND_ROOM; if (!R || !dt || (window.FP_ICELAND && FP_ICELAND.busy)) return; var sc = this.el.sceneEl; if (sc.is('vr-mode')) return;
        var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        if (!f && !s) { this.held = 0; return; } this.held += Math.min(dt, 100);
        var cam = sc.camera, e = new THREE.Euler().setFromQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'), yaw = e.y;
        var sp = (keys.ShiftLeft || keys.ShiftRight ? 9 : 4.2) * (1 + Math.min(1, this.held / 2500)) * Math.min(dt, 50) / 1000, n = Math.hypot(f, s);
        var p = this.el.object3D.position; p.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) / n * sp; p.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) / n * sp;
        if (window.JFVR && JFVR.fly) { if (keys.KeyR || keys.PageUp) p.y += sp; if (keys.KeyF2 || keys.PageDown) p.y -= sp; } },
      tock: function (t, dt) { var R = window.FP_ICELAND_ROOM; if (!R || !dt) return; var p = this.el.object3D.position, d = Math.min(dt, 50) / 1000;
        if (window.JFVR && JFVR.fly) { var gf = R.ground(p.x, p.z, p.y) + 0.3; if (p.y < gf && !(window.FP_ICELAND && FP_ICELAND.busy)) p.y = gf; this.vy = 0; this.prev.copy(p); return; }
        if (R.blocked(p.x, p.z, p.y)) { if (!R.blocked(p.x, this.prev.z, p.y)) p.z = this.prev.z; else if (!R.blocked(this.prev.x, p.z, p.y)) p.x = this.prev.x; else { p.x = this.prev.x; p.z = this.prev.z; } }
        var g = R.ground(p.x, p.z, p.y); if (p.y > g + 0.02) { this.vy = Math.min(this.vy + 9.8 * d * 0.6, 14); p.y = Math.max(g, p.y - this.vy * d); } else { p.y = g; this.vy = 0; }
        this.prev.copy(p); }
    });
  };

  /* after the scene markup: FP_ROOMS shim + the room module */
  window.FP_ICELAND_SHELL_B = function () {
    if (!window.AFRAME) return;
    var sc = document.querySelector('a-scene'), rig = document.getElementById('rig'), room = null, started = false;
    function toast(m) { if (window.JFVR && JFVR.hud) try { JFVR.hud(m); } catch (e) {} var t = document.getElementById('icl-toast'); if (!t) return; t.textContent = m; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(function () { t.style.opacity = 0; }, 3200); }
    function teleport(x, y, z, yaw) { var cam = sc.camera, cw = cam.getWorldPosition(new THREE.Vector3()), rp = rig.object3D.position;
      rp.x += x - cw.x; rp.z += z - cw.z; rp.y = (y !== undefined ? y : room.ground(x, z)); if (yaw !== undefined) rig.object3D.rotation.y = THREE.MathUtils.degToRad(yaw);
      var ph = rig.components['icl-phys']; if (ph) ph.prev.copy(rp); }
    function leave(o) { var kind = (o && o.kind) || 'rocket'; var d = document.getElementById('icl-load'); if (d) { d.className = ''; d.style.opacity = 1; var s = document.getElementById('icl-load-s'); if (s) s.textContent = 'Flying home to Raynham...'; }
      location.assign(kind === 'saucer' ? '/raynham/?spot=iceland-saucer-pad&from=iceland' : '/raynham/?spot=launchpad&from=iceland'); return Promise.resolve(true); }
    async function mount() { if (started || !room || !sc.hasLoaded) return; started = true;
      try { var el = document.createElement('a-entity'); el.id = 'fproom-iceland'; sc.appendChild(el); if (!el.hasLoaded) await new Promise(function (r) { el.addEventListener('loaded', r, {once: true}); });
        var env = room.env || {}, s3 = sc.object3D; s3.background = new THREE.Color(env.background || 0); s3.fog = env.fog ? new THREE.Fog(env.fog[0], env.fog[1], env.fog[2]) : null;
        if (env.far) { sc.camera.far = env.far; sc.camera.updateProjectionMatrix(); }
        window.FP_ICELAND_ROOM = room; window.JFVR.fly = false; window.JFVR.groundAt = function (x, z, y) { return room.ground(x, z, y); }; window.JFVR.flyRadius = 1e5; window.JFVR.flyMaxY = 2000;
        var sub = sp.replace(/^iceland-?/, '') || 'overlook';
        var ctx = {THREE: THREE, AFRAME: AFRAME, origin: {x: 0, y: 0, z: 0}, lite: lite, quest: quest, opts: {via: 'direct', sub: sub}, standalone: true, leave: leave, toast: toast, teleport: teleport};
        await room.mount(sc, el, ctx); var s = room.spawn || {x: 0, y: 0, z: 0, yaw: 0}; teleport(s.x, s.y || 0, s.z, s.yaw || 0);
        window.ICL_READY = true; var d = document.getElementById('icl-load'); if (d) { d.classList.add('off'); setTimeout(function () { d.remove(); }, 700); }
        setInterval(function () { document.body.classList.toggle('icl-vr', sc.is('vr-mode')); }, 500);
      } catch (e) { console.warn('iceland: mount failed', e); fail('The Iceland Refuge could not be built on this device (' + (e && e.message || e) + ').'); } }
    window.FP_ROOMS = {pending: 'iceland', standalone: true, CATALOG: {}, get current() { return 'iceland'; }, get busy() { return false; },
      register: function (name, r) { if (name !== 'iceland') return; room = r; if (sc.hasLoaded) mount(); else sc.addEventListener('loaded', mount, {once: true}); }};
    import('/raynham/vr/iceland-refuge.js?v=1').catch(function (e) { console.warn('iceland: module failed', e); fail('The Iceland Refuge did not load. Check the connection and try again.'); });
    setTimeout(function () { if (!window.ICL_READY) fail('The Iceland Refuge is taking too long to load. Check the connection and try again.'); }, 90000);
  };
})();
