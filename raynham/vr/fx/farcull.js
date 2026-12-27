/* Far-detail culling (Dec 2 2026, the owner: "There is still a ton of lag time in the app, especially actually almost everywhere").
   Profiling on the live world: from the spawn terrace the headset was drawing ~1.7 million triangles per eye, most of them foliage and
   dense detail 900+ m away (shore shrubs and meadow grass, scrub oak, palace gardens and trees) that cover a few pixels at that range.
   What this does: a time-sliced walk (about 1 ms per frame) measures how far each dense or foliage mesh is from you and stops DRAWING it
   past a range that depends on how big and how dense it is (Quest ranges are shorter). Nothing is removed or made invisible: the mesh
   only moves to a spare layer the cameras do not draw, and it comes back as you get near (with a margin so it never flickers).
   Raycasts (floors, teleport, clicks, laser) still see culled meshes, so walking and pointing are unaffected.
   Never touched: terrain, water, ground surfaces, roads and paths, sky, anything hidden, the controllers, lasers, menus and buttons.
   ?nofar=1 turns it off; FP_FAR.stats() shows the counts. */
(function () {
  'use strict';
  if (window.FP_FAR || /[?&]nofar=1/.test(location.search) || !window.THREE) return;
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
  const K = QUEST ? 1 : 2.2, BIT = 1 << 30, BUDGET0 = +((/[?&]farbudget=(\d+)/.exec(location.search) || [])[1] || (QUEST ? 1.0 : 0.8));
  let BUDGET = BUDGET0;
  const FOL = /(grass|tuft|shrub|bush|vaccinium|bluestem|scrub|flower|fern|reed|weed|hedge|leaf|leaves|crown|ivy|clover|petal|foliage|canopy|blossom|bloom|sedge|cattail|heather|moss)/i;
  const TINY = /(berr|flower|petal|blossom|tuft|clover|seed|bud|fruit|daisy|dandelion|pebble)/i;
  const TREE = /(^|[^a-z])(trees?|pines?|oaks?|birch|maple|elm|spruce|firs?|willow|palm|cypress|forest|wood)([^a-z]|$)/i;
  const KEEP = /(terrain|ground|surface|lawn|water|pond|lake|river|sea|ocean|road|street|path|ribbon|rail|track|bridge|sky|cloud|star|globe|ring-|floor|shell|label|sign|board|menu|panel|btn|button|laser|portal)/i;
  const F = window.FP_FAR = {on: true, culled: 0, back: 0, passes: 0, list: 0};
  const sph = new THREE.Sphere(), cp = new THREE.Vector3();
  /* raycasts must still find culled meshes (floors under a far teleport, clicks): let every raycaster test the cull layer too */
  const RP = THREE.Raycaster.prototype;
  ['intersectObject', 'intersectObjects'].forEach(fn => { const o = RP[fn]; if (!o || o.__fc) return;
    const w = function () { const m = this.layers.mask; this.layers.mask = m | BIT; try { return o.apply(this, arguments); } finally { this.layers.mask = m; } };
    w.__fc = 1; RP[fn] = w; });
  function nameChain(o, stop) { let s = ''; for (let x = o, i = 0; x && x !== stop && i < 4; x = x.parent, i++) s += (x.name || '') + '|'; return s; }
  /* the draw range for one mesh, or 0 = always draw */
  function range(o, r, tris, names, own) {
    if (KEEP.test(own)) return 0;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return 0;
    if (m.side === THREE.BackSide || r > 2500) return 0;
    if (TINY.test(names) || (m.name && TINY.test(m.name))) return (r < 250 ? 180 : 300) * K;                       // berries, flowers, tufts: sub-pixel past ~200 m
    if (FOL.test(names) || (m.name && FOL.test(m.name))) return (r < 60 ? 260 : r < 250 ? 420 : 650) * K;        // grass, shrubs, flowers, hedges
    if (TREE.test(names) || (m.name && TREE.test(m.name))) return (r < 120 ? 600 : 750) * K;                    // tree stands
    if (o.isInstancedMesh && o.count > 40) return (r < 250 ? 650 : 900) * K;                                       // scattered repeats (plants, rocks, props)
    if (/(light|beacon|tower|lantern|spire|steeple|dome|sphinx|pyramid|obelisk|statue|flag)/i.test(own)) return 0;   // landmarks you can see from afar
    if (tris > 30000 && r < 400) return 800 * K;                                                                    // heavy detail blocks across the lake (palace bays, shore scrub): gone past ~800 m on Quest
    if (r < 150 && tris > 800) return Math.max(350 * K, r * 50);                                                    // anything under ~1.1 degrees across is a speck (the owner: 1.7M triangles at spawn)
    if (r < 250 && tris > 3000) return Math.max(650 * K, r * 16);                                                   // dense mid-size blocks under ~3.6 degrees across
    if (tris > 3000 && r < 40) return 650 * K;                                                                      // dense small detail (statues, furniture sets)
    return 0;
  }
  let stack = null, root = null;
  const isCtl = o => { const e = o.el; return !!(e && (e.hasAttribute('laser-controls') || e.hasAttribute('camera') || e.id === 'rig' || (e.classList && e.classList.contains('btn')))); };
  function step(sc) {
    const t0 = performance.now(); let n = 0;
    if (!stack) { stack = [sc.object3D]; root = sc.object3D; F.passes++; }
    while (stack.length) {
      const o = stack.pop();
      if (o.visible === false || (o.userData && (o.userData.jfLaser || o.userData.noCull || o.userData.noFar)) || isCtl(o)) continue;
      if ((o.isMesh || o.isPoints) && o.geometry && o.geometry.attributes && o.geometry.attributes.position && !o.isSkinnedMesh) {
        const u = o.userData;
        if (u.__fpL === undefined && (o.layers.mask === BIT || u.__fcL === undefined || true)) {
          let rng = u.__fcR;
          if (rng === undefined || u.__fcG !== o.geometry) {
            const g = o.geometry; if (!g.boundingSphere) { try { g.computeBoundingSphere(); } catch (e) {} }
            let bs = g.boundingSphere; if (o.isInstancedMesh) { try { if (!o.boundingSphere) o.computeBoundingSphere(); bs = o.boundingSphere; } catch (e) {} }
            if (bs) { sph.copy(bs).applyMatrix4(o.matrixWorld);
              let tris = (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.isInstancedMesh) tris *= o.count;
              const par = o.parent && o.parent !== root && o.parent !== (window.W3D && W3D.root) ? o.parent.name || '' : '';
              rng = range(o, sph.radius, tris, nameChain(o, root), (o.name || '') + '|' + par); } else rng = 0;
            u.__fcR = rng; u.__fcG = o.geometry; u.__fcB = bs || null;
          }
          if (rng > 0 && u.__fcB) {
            sph.copy(u.__fcB).applyMatrix4(o.matrixWorld); const d = sph.center.distanceTo(cp) - sph.radius;
            if (u.__fcL === undefined) { if (d > rng && o.layers.mask !== BIT) { u.__fcL = o.layers.mask; o.layers.mask = BIT; F.culled++; } }
            else if (d < rng * 0.85 || o.layers.mask !== BIT) { if (o.layers.mask === BIT) o.layers.mask = u.__fcL; delete u.__fcL; F.culled--; F.back++; }
          }
        }
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) stack.push(ch[i]);
      if ((++n & 31) === 0 && performance.now() - t0 > BUDGET) return;
    }
    stack = null;
  }
  /* jumps (teleport / spot links): bring everything back at once so nothing near you is missing for even a frame */
  let lastP = null;
  function restoreAll(sc) { sc.object3D.traverse(o => { const u = o.userData; if (u && u.__fcL !== undefined) { if (o.layers.mask === BIT) o.layers.mask = u.__fcL; delete u.__fcL; } }); F.culled = 0; stack = null; }
  F.restoreAll = () => { const sc = document.querySelector('a-scene'); if (sc) restoreAll(sc); };
  F.stats = () => ({culled: F.culled, back: F.back, passes: F.passes, quest: QUEST});
  function loop() {
    requestAnimationFrame(loop);
    const sc = document.querySelector('a-scene'); if (!F.on || !sc || !sc.camera || !window.W3D_READY) return;
    sc.camera.getWorldPosition(cp);
    if (lastP && lastP.distanceToSquared(cp) > 150 * 150) restoreAll(sc);
    (lastP || (lastP = new THREE.Vector3())).copy(cp);
    if (!F.passes) BUDGET = 1e9; else BUDGET = BUDGET0;   // first pass in one go (a few ms, once), then ~1 ms per frame
    try { step(sc); } catch (e) { stack = null; }
  }
  requestAnimationFrame(loop);
})();

/* Avatars (owner-mode family at Fowling Green: ~66 skinned figures, each with its own bone-by-bone update every frame, all drawn with
   frustum culling off and casting shadows): far or off-screen figures update every 2nd-4th frame, hidden ones are not drawn at all
   past 70 m, and none cast shadows beyond 25 m. Only objects named 'fpc-*' are touched; nothing about their look changes. */
(function () {
  'use strict'; if (window.FP_FAR_AV || /[?&]nofar=1/.test(location.search) || !window.AFRAME || !window.THREE) return;
  const AV = window.FP_FAR_AV = {n: 0, hidden: 0, skipped: 0}; const T = THREE, cp = new T.Vector3(), wp = new T.Vector3(), fr = new T.Frustum(), pm = new T.Matrix4(), sp = new T.Sphere(0, 2.2);
  function wrap(c) { if (c.__fa) return; c.__fa = 1; const orig = c.tick;
    c.tick = function (t, dt) { const i = this.el.__fpc; if (!i || i.dead || !i.holder) return orig.call(this, t, dt);
      const f = (this._fa = (this._fa || 0) + 1), sc = this.el.sceneEl, cam = sc && sc.camera; if (!cam) return orig.call(this, t, dt);
      i.holder.getWorldPosition(wp); cam.getWorldPosition(cp); const d = wp.distanceTo(cp);
      const on = (d <= 70); const m = i.model; if (m && m.visible !== on) { m.visible = on; AV.hidden += on ? -1 : 1; }
      if (m) { const sh = d < 25; if (m.userData.__faSh !== sh) { m.userData.__faSh = sh; m.traverse(o => { if (o.isMesh) o.castShadow = sh; }); } }
      const every = d < 18 ? 1 : d < 35 ? 2 : d < 70 ? 4 : 12; this._faAcc = (this._faAcc || 0) + (dt || 16);
      if (f % every) { AV.skipped++; return; } const a = this._faAcc; this._faAcc = 0; AV.n++; return orig.call(this, a, a); }; }
  function scan() { const sc = document.querySelector('a-scene'); if (sc && sc.behaviors && sc.behaviors.tick) for (const c of sc.behaviors.tick) if (c.name === 'fpc-tick') wrap(c); }
  setInterval(scan, 1000);
})();
