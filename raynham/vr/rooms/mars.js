/* Mars room: Mars Colony (Dec 2 2026; the owner: "redesign the look of the dance club and the whole mars base at vr.joshfreeman.org/raynham to look
   very different"). An all-ages colony built for vr.joshfreeman.org/raynham (/raynham/vr/marscolony/colony.js), mounted INSIDE the Raynham page by
   FP_ROOMS (fprooms.js, contract vr/ROOMS.md), so on Quest the rocket lands you on Mars with no page change and the same XR session.
   - Same room contract as before (register 'mars', mount / unmount, env, spawn, ground, blocked); the module keeps mountColony /
     unmountColony.
   - Raynham's own controls stay on while you are on Mars: WASD / arrows, mouse / touch look, Quest thumbstick walk, snap turn,
     laser teleport and the .btn lasers; walking uses this room's ground / blocked (Mars terrain + building walls).
   - Ways home: the Return to Raynham (Earth) buttons (plaza kiosk, rocket pad, 2D HUD) -> FP_ROOMS.leave({arrive: true}):
     rocket ride home onto the launch pad. FP menu buttons leave Mars first, then go to their spot.
   - While it builds, a head-locked 'Approaching Mars' card with a moving star field shows inside the black fade. If the module can't
     load, mount throws, FP_ROOMS rolls back and the rocket retries once, then puts you back on the launch pad (never navigates). */
const COLONY_URL = '/raynham/vr/marscolony/colony.js?v=1';
const MOUNT_TIMEOUT = 60000;
let mod = null, card = null, tries = 0;

function showCard(sceneEl) {
  const cam = sceneEl.camera; if (!cam || card) return;
  const g = new THREE.Group(); g.name = 'mars-loading';
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false});
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.156), mat); panel.position.set(0, -0.03, -0.9); panel.renderOrder = 1e4 + 7; g.add(panel);
  const n = 220, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 2.4; pos[i * 3 + 1] = (Math.random() - 0.5) * 2.4; pos[i * 3 + 2] = -0.4 - Math.random() * 1.6; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9, fog: false})); stars.renderOrder = 1e4 + 6; g.add(stars);
  cam.add(g); const t0 = performance.now(); let last = -1;
  const draw = sec => { c.clearRect(0, 0, 512, 160); c.fillStyle = 'rgba(6,30,38,0.85)'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#3ff3ff'; c.lineWidth = 4; c.strokeRect(2, 2, 508, 156);
    c.fillStyle = '#ffd98a'; c.font = 'bold 40px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('Approaching Mars', 256, 64);
    c.fillStyle = '#fff'; c.font = '26px Arial, sans-serif'; c.fillText((tries > 1 ? 'Retrying' : 'Mars Colony loading') + '.'.repeat(1 + sec % 3), 256, 112); tex.needsUpdate = true; };
  const tick = () => { if (!card) return; const sec = Math.floor((performance.now() - t0) / 600); if (sec !== last) { last = sec; draw(sec); }
    for (let i = 0; i < n; i++) { let z = pos[i * 3 + 2] + 0.012; if (z > -0.4) z = -2.0; pos[i * 3 + 2] = z; } sg.attributes.position.needsUpdate = true; };
  card = {g}; card.beh = {tick: () => tick(), el: {isPlaying: true}}; sceneEl.addBehavior(card.beh);
}
function hideCard(sceneEl) { if (!card) return; const k = card; card = null;
  try { sceneEl && sceneEl.removeBehavior && sceneEl.removeBehavior(k.beh); } catch (e) {}
  if (k.g.parent) k.g.parent.remove(k.g); k.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
async function loadColony() { tries++;
  try { return await import(tries > 1 ? COLONY_URL + '&r=' + Date.now() : COLONY_URL); }
  catch (e) { tries++; return await import(COLONY_URL + '&r=' + Date.now()); } }

const ROOM = {
  env: {background: 0xf1cfa5, fog: [0xf1cfa5, 260, 1900], far: 6000},
  spawn: {x: 0, y: 0, z: 70.5, yaw: 0},
  ground(x, z) { return mod && mod.terrainH ? mod.terrainH(x, z) : 0; },
  blocked(x, z) { return !!(mod && mod.blocked && mod.blocked(x, z)); },
  async mount(sceneEl, rootEl, ctx) {
    showCard(sceneEl);
    try { if (!mod) mod = await loadColony(); } catch (e) { hideCard(sceneEl); throw e; }
    if (mod.isMounted && mod.isMounted()) mod.unmountColony();
    let to = 0;
    try {
      const h = await Promise.race([mod.mountColony(sceneEl, rootEl, ctx),
        new Promise((_, rej) => { to = setTimeout(() => rej(new Error('Mars Colony took too long to load')), MOUNT_TIMEOUT); })]);
      clearTimeout(to);
      const sp = mod.spotFor((ctx.opts && ctx.opts.spot) || 'pad'); ROOM.spawn = {x: sp.x, y: mod.terrainH(sp.x, sp.z), z: sp.z, yaw: sp.yaw};   // FP_ROOMS teleports here after mount
      window.FP_MARS = {colony: true, ready: h.ready, go: h.go, sky: h.sky, music: h.music, requestExit: () => ctx.leave({arrive: true}), leave: () => ctx.leave({arrive: true})};
      console.log('rooms: mars ready (Mars Colony, spot ' + sp.name + ')');
    } catch (e) {
      clearTimeout(to); hideCard(sceneEl); try { mod.unmountColony(); } catch (e2) {} mod = null; throw e;
    }
    hideCard(sceneEl); tries = 0;
    if (ctx.toast) ctx.toast('Welcome to Mars Colony!');
  },
  unmount() {
    let stats = null; try { stats = mod && mod.unmountColony(); } catch (e) { console.warn('rooms: unmountColony', e); }
    hideCard(document.querySelector('a-scene')); delete window.FP_MARS;
    if (stats) console.log('rooms: mars unmounted ' + JSON.stringify(stats));
  }
};
export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register) window.FP_ROOMS.register(window.FP_ROOMS.pending || 'mars', ROOM);
