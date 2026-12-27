/* this VR world host for the shared companion module (staging, v1.2.12). Mounts the companion under its own entity on the scene (not W3D.root),
   so she stays with you in guest rooms (FP_ROOMS) and after teleports. ?companion=0 turns it off; ?pick=<id> chooses a character.
   Everyone gets the public guides (Dec 6 2026: private family content moved off this site). */
const QS = new URLSearchParams(location.search);
const MOD = new URL('../companion/companion.js?v=1.2.24', import.meta.url).href;
const PROXY = 'https://fp-companion.tesseractprogram.workers.dev/chat';
function playerId() { try { let id = localStorage.getItem('fpc.player'); if (!id) { id = 'p-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('fpc.player', id); } return id; } catch (e) { return 'guest'; } }
const idle = ms => new Promise(r => { try { if (window.requestIdleCallback) requestIdleCallback(() => r(), {timeout: ms}); else setTimeout(r, 60); } catch (e) { setTimeout(r, 60); } });
async function go() {
  if (QS.get('companion') === '0') return;
  const sc = document.querySelector('a-scene');
  const root = document.createElement('a-entity'); root.id = 'fp-companions'; sc.appendChild(root);
  await new Promise(r => root.hasLoaded ? r() : root.addEventListener('loaded', r, {once: true}));
  await idle(2000);
  const {mount} = await import(MOD);   // 166 KB module: fetched/parsed only now (fast-load, Dec 6 2026)
  await idle(2000);
  const HQ = {x: 920, y: 34, z: -380};   // Nov 30 (owner): the guide waits at her post on the bank terrace and only follows when called (Guide button, w3d/easymove.js)
  const camY = () => { const c = sc.camera; return c ? c.getWorldPosition(new THREE.Vector3()).y : HQ.y + 1.6; };
  let mode = null, busy = false;
  const start = async () => {
    if (busy || mode) return; busy = true;
    try {
      if (window.FPC && window.FPC.unmount) { try { window.FPC.unmount(); } catch (e) {} window.FPC = null; }
      mode = true;
      const base = {
        playerId: playerId(), world: 'earth', privacy: true, isOwner: () => false, wristPicker: true,
        quest: /OculusBrowser|Quest/i.test(navigator.userAgent),
        spawn: {x: 842.6, y: HQ.y + 0.3, z: -379.0, yaw: 90},      // on the bank terrace, a few steps in front of the arrival spot
        groundAt: (x, z) => (window.W3D && W3D.groundAt && !W3D.spaceView) ? W3D.groundAt(x, z, camY() + 0.4) : NaN,
        onEvent: e => { if (e.type === 'error') console.warn('[fpc]', e.error); }
      };
      const opts = Object.assign(base, {pick: QS.get('pick') || undefined, family: false, follow: false, handsFree: false, tapToStart: false});
      window.FPC = await mount(sc, root, opts);
      window.FPC_MODE = 'visitor';
    } finally { busy = false; }
  };
  await start();
}
/* Fast-load (Dec 6 2026, the owner: "Loading Aurelia ... slows things down"): nothing of the guide is fetched, parsed or built while the world loads.
   She starts once the world has rendered and settled (world ready + the shader/reveal queue finished, or 25 s after ready at the latest), in idle
   time, or the moment someone taps Guide: call / Talk to the guide (then the first tap shows "Aurelia is coming..."). Until she is mounted,
   window.FP_COMPANION is a light stand-in so those buttons are visible and work; mount() replaces it with the real companion API. */
let begun = false, urgent = false, want = '';
const say = t => { try { if (window.JFVR && JFVR.hud) JFVR.hud(t); else if (window.W3D && W3D.toast) W3D.toast(t, 3500); } catch (e) {} };
function begin(why) {
  if (begun) return; begun = true; window.FP_AURELIA_START = {why, ms: Math.round(performance.now())};
  go().then(() => { const a = window.FPC; if (want === 'come' && a && (a.callHere || a.comeHere)) { (a.callHere || a.comeHere)(); } else if (want === 'listen') say('Aurelia is here - tap Talk to the guide again'); })
    .catch(e => { begun = false; console.warn('[fpc] mount failed', e); });
}
if (QS.get('companion') !== '0' && !window.FPC && !window.FP_COMPANION) {
  const ask = w => { want = w; urgent = true; say('Aurelia is coming...'); };
  window.FP_COMPANION = {standIn: true, current: () => ({id: 'rafael', name: 'Aurelia'}), following: () => false, list: () => [],
    comeHere: () => ask('come'), callHere: () => ask('come'), listen: () => ask('listen'), talk: () => ask('listen'), sendHome: () => {}, say: () => {}, unmount: () => {}};
}
(function wait(n) {
  const sc = document.querySelector('a-scene');
  if (!(window.W3D_READY && sc && sc.hasLoaded)) { if (n < 3000) setTimeout(() => wait(n + 1), 200); return; }
  const t0 = wait.t0 || (wait.t0 = performance.now()), I = window.FP_INSTANT && FP_INSTANT.marks;
  /* Dec 6 2026 (the owner: "Don't have the Guide automatically show up in the pavilion when I open the program. Have a button or a tab on the left wrist to call the guide"):
     she never starts by herself; only Guide: call / Talk to the guide / the left-wrist Call guide button (or ?companion=auto) start her */
  const auto = QS.get('companion') === 'auto' && I && (I.gateOff || I.full) && performance.now() - t0 > 6000;
  if (urgent || auto) { begin(urgent ? 'asked' : 'auto'); return; }
  setTimeout(() => wait(n + 1), 500);
})(0);
