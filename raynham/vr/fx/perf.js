/* Speed pass (staging): fixes the lag and the freezes without changing what you see.
   1. Shader warm-up: profiling showed the freezes when you teleport or walk into a new area are the GPU compiling shaders for things
      you have not seen yet (4-8 s stalls in the test browser). Once the world is ready, every material in the scene, hidden rooms
      included, is compiled in the background (KHR_parallel_shader_compile where the browser has it), and again whenever a room adds new materials.
   2. Tiny-detail culling: props smaller than about a pixel on screen (far chairs, rails, labels) are skipped by the renderer,
      which cuts draw calls a lot from far viewpoints and costs nothing up close.
   3. Readback canvases: 2D canvases are made CPU-side (willReadFrequently) so the many photo masks and normal maps built from
      images (grass, shore, palace hill, bank reliefs) do not stall on a GPU readback.
   4. Cache: a staging service worker keeps versioned files (?v=...) on the device, so a second visit does not re-download ~40 MB.
   5. (v2, Nov 30 2026: "graphics freezing on the desktop when I am navigating", "Quest 3S lagging") Texture pre-upload: the other
      half of the freezes was the GPU upload of textures the first frame something new comes into view (library, rooms, signs). Every
      1.5 s the textures of things within ~350 m (Quest ~200 m) that are not on the GPU yet are uploaded in the background, a few ms per
      frame, so walking up to a building no longer stalls. Quest: slightly stronger tiny-detail culling, and props under ~30 m across
      are skipped past 900 m (the headset cannot resolve them; big landmarks are untouched).
   Switches: ?perf=0 turns all of this off; ?nowarm=1, ?nocull=1, ?gpucanvas=1, ?nosw=1, ?nopre=1, ?nomerge=1 turn off one part.
   6. Static batching: see part 6 below.
   7./8. (v5) point-light cap and Quest canvas-texture cap: see below. */
(function () {
  const Q = location.search;
  if (/[?&]perf=0/.test(Q)) { window.FP_PERF = {off: true}; return; }
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(Q);
  const P = window.FP_PERF = {warmed: 0, warmRuns: 0, culled: 0, quest: QUEST};

  /* 3. CPU-side 2D canvases (must run before the world scripts make their canvases) */
  if (!/[?&]gpucanvas=1/.test(Q) && window.HTMLCanvasElement) {
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (type === '2d' && (opts == null || (typeof opts === 'object' && !('willReadFrequently' in opts)))) opts = Object.assign({willReadFrequently: true}, opts || {});
      return gc.call(this, type, opts);
    };
  }

  /* 2. tiny-detail culling, done inside three.js frustum culling so it also skips their shadow casting */
  if (!/[?&]nocull=1/.test(Q) && window.THREE && THREE.Frustum) {
    const MIN = QUEST ? 0.003 : 0.0012, FAR2 = QUEST ? 900 : 1e9, FARR = 15;   // bounding radius / distance; ~1 px on a 1000 px tall view at 80 deg FOV (desktop)
    const cam = new THREE.Vector3(), sph = new THREE.Sphere(); let have = false;
    P.camPos = cam;
    const orig = THREE.Frustum.prototype.intersectsObject;
    THREE.Frustum.prototype.intersectsObject = function (o) {
      if (!orig.call(this, o)) return false;
      if (!have || o.isInstancedMesh || o.isSkinnedMesh || o.isPoints || o.userData.noCull) return true;
      const g = o.geometry; if (!g) return true; if (!g.boundingSphere) g.computeBoundingSphere();
      sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      const d = sph.center.distanceTo(cam); if (d < 40 || (sph.radius > d * MIN && (d < FAR2 || sph.radius > FARR))) return true;
      P.culled++; return false;
    };
    const hook = () => { const sc = document.querySelector('a-scene'); if (!sc || !sc.object3D) return setTimeout(hook, 200);
      const s = sc.object3D, prev = s.onBeforeRender;
      s.onBeforeRender = function (r, sce, camera) { if (camera && camera.matrixWorld) { cam.setFromMatrixPosition(camera.matrixWorld); have = true; } P.culledLast = P.culled; P.culled = 0; if (prev) return prev.apply(this, arguments); }; };
    hook();
  }

  /* 7. (v5, Dec 2 2026) Point-light cap. The home world had 12 point lights (bank hall, temple, office, Fowling Green, hotel lamps...)
     and every lit material's GPU program is built for the exact number of lights on show, so each light that appeared or went away
     later rebuilt ~300 programs (a multi-second freeze on the Quest). Now, in the home world (W3D.root) at most 3 point / spot lights
     are ever on - the bank hall and temple lights at the spawn - plus one hemisphere light; every other one is switched off for good
     the frame it is added, before anything is drawn with it. Rooms mounted outside the home world (Mars, Tesseract...) are untouched.
     ?lights=all turns this off. */
  if (!/[?&]lights=all/.test(Q) && window.THREE && THREE.Object3D) {
    const MAXP = 3, HQ = {x: 950, z: -380}, HQR = 160, pend = [], L = P.lights = {on: 0, off: 0, hemi: 0, onList: [], offList: []};
    const add = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function () { for (let i = 0; i < arguments.length; i++) { const o = arguments[i]; if (o && (o.isPointLight || o.isSpotLight || o.isHemisphereLight) && !o.userData.__fpLt) pend.push(o); } return add.apply(this, arguments); };
    const off = (o, w) => { o.userData.__fpLt = 'off'; Object.defineProperty(o, 'visible', {get: () => false, set: () => {}, configurable: true}); L.off++;
      if (L.offList.length < 40) L.offList.push(o.type + (w ? ' @' + Math.round(w.x) + ',' + Math.round(w.z) : '')); };
    const wpos = new THREE.Vector3();
    const decide = () => {
      const R = window.W3D && W3D.root; if (!R) return;
      for (let i = pend.length - 1; i >= 0; i--) { const o = pend[i]; if (o.userData.__fpLt) { pend.splice(i, 1); continue; }
        let top = o; while (top.parent && top !== R) top = top.parent;
        if (top !== R) { if (!top.parent && top.isScene) { o.userData.__fpLt = 'scene'; pend.splice(i, 1); } continue; }   // not in the home world (yet)
        pend.splice(i, 1);
        if (o.isHemisphereLight) { if (L.hemi++ === 0) o.userData.__fpLt = 'on'; else off(o); continue; }
        if (o.visible === false) { off(o); continue; }   // already hidden (Vesta): keep it out of the count for good
        o.updateWorldMatrix(true, false); wpos.setFromMatrixPosition(o.matrixWorld);
        if (L.on < MAXP && o.intensity >= 1 && Math.hypot(wpos.x - HQ.x, wpos.z - HQ.z) < HQR) { o.userData.__fpLt = 'on'; L.on++; L.onList.push(o.type + ' @' + Math.round(wpos.x) + ',' + Math.round(wpos.z)); } else off(o, wpos);
      }
    };
    P.decideLights = decide;
    const hookL = () => { const sc = document.querySelector('a-scene'); if (!sc || !sc.object3D) return setTimeout(hookL, 100);
      const s3 = sc.object3D, prev = s3.onBeforeRender;
      s3.onBeforeRender = function () { if (pend.length) { try { decide(); } catch (e) {} } if (prev) return prev.apply(this, arguments); };
      const hr = () => { const r = sc.renderer; if (!r) return setTimeout(hr, 50); if (r.__fpLc) return; r.__fpLc = 1; const oc = r.compile;   // compiles (instant.js, warm-up) see the same lights
        r.compile = function () { if (pend.length) { try { decide(); } catch (e) {} } return oc.apply(this, arguments); }; };
      hr();
    };
    hookL();
  }

  /* 9. (v5) compileAsync that tolerates a material being disposed while its shader compiles (rooms now load and batch while the
     background compile runs; three.js r158 then threw "reading 'isReady'" from its poll) */
  (function hookCA() { const sc = document.querySelector('a-scene'), r = sc && sc.renderer; if (!r) return setTimeout(hookCA, 30); if (r.__fpCA || !r.compileAsync) return; r.__fpCA = 1;
    r.compileAsync = function (scene, camera, target) { const mats = this.compile(scene, camera, target === undefined ? null : target), props = this.properties, ext = this.extensions.get('KHR_parallel_shader_compile');
      return new Promise(res => { const poll = () => { mats.forEach(m => { let pr = null; try { pr = props.get(m).currentProgram; } catch (e) {} if (!pr || !pr.isReady || pr.isReady()) mats.delete(m); });
        if (mats.size) setTimeout(poll, 10); else res(scene); }; if (ext) poll(); else setTimeout(poll, 10); }); };
  })();

  /* 8. (v5) Quest: canvas textures capped on the GPU. The world draws ~315 canvases (~134 megapixels: 2048 px stone, marble and
     floor tiles, signs, panels) and the headset uploaded every one at full size. On the Quest a repeating surface texture now goes
     to the GPU at no more than 512 px and a sign / panel at no more than 1024 px (three.js scales the upload; the canvas itself, and
     what the page draws on it, are unchanged). Photos and other images are untouched. ?texcap=0 turns it off, ?texcap=1 forces it on. */
  if ((QUEST || /[?&]texcap=1/.test(Q)) && !/[?&]texcap=0/.test(Q)) {
    const CAP_REP = 512, CAP_SIGN = 1024; let inR = 0; const TC = P.texCap = {n: 0, px0: 0, px1: 0};
    /* three.js reads texture.image once, inside the renderer, when it uploads: give it a scaled copy there (and only there) */
    function patch(t) { t.__fpCk = 1; const im = t.image;
      if (!im || typeof HTMLCanvasElement === 'undefined' || !(im instanceof HTMLCanvasElement) || (t.userData && t.userData.noCap) || t.isVideoTexture || t.isRenderTargetTexture) return;
      const cap = (t.wrapS === THREE.RepeatWrapping || t.wrapT === THREE.RepeatWrapping) ? CAP_REP : CAP_SIGN;
      if (im.width <= cap && im.height <= cap) return;
      let sc = null, scV = -1;
      Object.defineProperty(t, 'image', {configurable: true,
        get() { const src = this.source.data; if (!inR || !(src instanceof HTMLCanvasElement) || (src.width <= cap && src.height <= cap)) return src;
          if (scV !== this.version || !sc) { const k = cap / Math.max(src.width, src.height), w = Math.max(1, Math.floor(src.width * k)), h = Math.max(1, Math.floor(src.height * k));
            if (!sc) sc = document.createElement('canvas'); if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
            const g = sc.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
            scV = this.version; TC.n++; TC.px0 += src.width * src.height; TC.px1 += w * h; }
          return sc; },
        set(v) { this.source.data = v; }});
    }
    const capR = r => { if (r.__fpCap) return; r.__fpCap = 1; const props = r.properties;
      const pg = props.get; props.get = function (o) { if (inR && o && o.isTexture && !o.__fpCk) patch(o); return pg.call(this, o); };
      ['render', 'initTexture', 'copyTextureToTexture'].forEach(fn => { const f = r[fn]; if (typeof f !== 'function') return;
        r[fn] = function () { inR++; try { return f.apply(this, arguments); } finally { inR--; } }; });
    };
    const hookT = () => { const sc = document.querySelector('a-scene'); if (sc && sc.renderer) return capR(sc.renderer); setTimeout(hookT, 30); };
    hookT();
  }

  /* 1. shader warm-up */
  if (!/[?&]nowarm=1/.test(Q)) {
    let lastN = -1, busy = false, lastT = -1e9, lastW = null; const wp = new THREE.Vector3(), WARM_R = QUEST ? 600 : 1200;
    const count = s => { const m = new Set(); s.traverse(o => { if (o.material) [].concat(o.material).forEach(x => m.add(x)); }); return m.size; };
    const warm = () => {
      const sc = document.querySelector('a-scene'); if (!window.W3D_READY || !sc || !sc.renderer || !sc.camera || busy) return;
      if (performance.now() - lastT < 10000) return;   // at most one pass per 10 s
      const r = sc.renderer, n = count(sc.object3D); sc.camera.getWorldPosition(wp);
      const moved = !lastW || lastW.distanceTo(wp) > 300; if (n <= lastN && !moved) return; lastN = n; lastT = performance.now(); (lastW = lastW || new THREE.Vector3()).copy(wp);
      const ext = r.extensions && r.extensions.get && r.extensions.get('KHR_parallel_shader_compile');
      const t0 = performance.now();
      if (!r.compileAsync) { P.warmRuns++; return; }   // (v5: no whole-world synchronous compile; without the parallel-compile extension compileAsync still only polls)
      busy = true;
      /* v5 (Dec 2 2026, "66 seconds to load and then the graphics are frozen"): only what is within ~600 m (Quest) is compiled here;
         the whole-world pass handed the headset ~300-400 GPU programs at once. Far rooms compile when you get near (this pass reruns
         as you move, every 10 s at most, and instant.js compiles anything new before it is shown). */
      const cp = new THREE.Vector3(), sp = new THREE.Sphere(), list = []; sc.camera.getWorldPosition(cp);
      sc.object3D.traverse(o => { if (!o.material) return; const g = o.geometry; if (g && (g.boundingSphere || (g.attributes && g.attributes.position))) {
        try { if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.center.distanceTo(cp) - sp.radius > WARM_R) return; } catch (e) {} }
        list.push(o); });
      const fake = {traverse: cb => { for (const o of list) cb(o); }, traverseVisible: () => {}};
      r.compileAsync(fake, sc.camera, sc.object3D).then(() => { busy = false; P.warmRuns++; P.warmed = list.length; P.warmMs = Math.round(performance.now() - t0); }, () => { busy = false; });
    };
    const loop = () => { try { warm(); } catch (e) { console.warn('perf warm', e); } setTimeout(loop, 4000); };
    setTimeout(loop, 3000);
  }

  /* 5. background texture pre-upload near the camera */
  if (!/[?&]nopre=1/.test(Q)) {
    const R = QUEST ? 200 : 350, BUDGET = QUEST ? 3 : 6, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'lightMap', 'specularMap'];
    let queue = [], qi = 0; const seen = new WeakSet(), v = new THREE.Vector3(), sp = new THREE.Sphere(); P.preUp = 0;
    const ready = t => { const im = t.image; if (!im || t.isVideoTexture || t.isRenderTargetTexture || t.isCubeTexture || t.isCompressedTexture) return false;
      if (im.tagName === 'IMG') return im.complete && im.naturalWidth > 0; return (im.width | 0) > 0 || !!im.data; };
    /* v3 (Dec 2 2026): the scan is time-sliced (~1 ms per frame) instead of one whole-scene walk every 1.5 s, which cost a dropped
       frame on the Quest every 1.5 s ("a ton of lag ... almost everywhere") */
    let walk = null, lastScan = -1e9;
    const scanStep = () => { const sc = document.querySelector('a-scene'); if (!window.W3D_READY || !sc || !sc.renderer || !sc.camera) return; const props = sc.renderer.properties;
      if (!walk) { if (performance.now() - lastScan < 1500) return; lastScan = performance.now(); sc.camera.getWorldPosition(v); walk = {st: [sc.object3D], want: []}; }
      const t0 = performance.now(), S = walk; let n = 0;
      while (S.st.length) { const o = S.st.pop(); const ch = o.children; for (let i = 0; i < ch.length; i++) S.st.push(ch[i]);
        if ((++n & 31) === 0 && performance.now() - t0 > 1) return;
        if (!o.material || !o.geometry) continue; const g = o.geometry; if (!g.boundingSphere) { try { g.computeBoundingSphere(); } catch (e) { continue; } } if (!g.boundingSphere) continue;
        sp.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.center.distanceTo(v) - sp.radius > R) continue;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (let j = 0; j < ms.length; j++) { const m = ms[j]; if (!m) continue; for (const k of KEYS) { const t = m[k]; if (!t || !t.isTexture || seen.has(t)) continue; const p = props.get(t);
          if (p.__webglTexture && p.__version === t.version) { seen.add(t); continue; } if (ready(t)) S.want.push(t); } } }
      queue = S.want; qi = 0; walk = null; };
    const pump = () => { const sc = document.querySelector('a-scene'); if (sc && sc.renderer && qi < queue.length) { const r = sc.renderer, t0 = performance.now();
        while (qi < queue.length && performance.now() - t0 < BUDGET) { const t = queue[qi++]; if (seen.has(t)) continue; const p = r.properties.get(t);
          if (!(p.__webglTexture && p.__version === t.version)) { try { r.initTexture(t); P.preUp++; } catch (e) {} } seen.add(t); } }
      else { try { scanStep(); } catch (e) { walk = null; } }
      requestAnimationFrame(pump); };
    requestAnimationFrame(pump);
  }

  /* 6. static batching (v2): the world is built from thousands of separate little meshes (the bank compound's stone blocks alone are
     ~630 draw calls, the Legion post ~420); on the Quest each draw call costs CPU time in the browser, so it could not keep up.
     Meshes that have not moved for a while and share a material are merged per module and per 120 m cell into one mesh each. The
     originals stay in the scene (hidden), so clicks, floors and every module's own code keep working; if a module moves, hides,
     re-materials or removes one of them, that batch is undone at once and the originals come back. ?nomerge=1 turns it off. */
  if (!/[?&]nomerge=1/.test(Q)) {
    const WW = () => window.W3D || {}; const CELL = 120, MAXV = 65000, B = P.batch = {batches: 0, merged: 0, undone: 0, list: []};
    const defOBC = THREE.Material.prototype.onBeforeCompile, defOBR = THREE.Object3D.prototype.onBeforeRender;
    const seen = new WeakMap();   // mesh -> {m: matrix elements, t: first seen}
    const rel = new THREE.Matrix4(), inv = new THREE.Matrix4();
    /* v6 (Dec 8 2026, Meta Quest review: under 30 fps): on the Quest most props are their own little group (one bench, one lamp, one
       column = one group), so merging only inside a group left ~800-1000 draw calls at the bank. On the Quest, static meshes are now
       merged across groups in world space (per 120 m cell and material). Hiding or removing any parent group undoes its batches at once
       (setter / remove() traps below); moving one is caught by watch() as before. ?nogroupmerge=1 restores per-group merging. */
    const XB = QUEST && !/[?&]nogroupmerge=1/.test(Q);
    const frameOf = o => { const root = WW().root; let x = o.parent, f = null; while (x && x !== root) { f = x; x = x.parent; } return x === root ? (XB ? root : (f || root)) : null; };
    function atrap(x, b) {
      if (!x.__fpqb) { const d = Object.getOwnPropertyDescriptor(x, 'visible'); x.__fpqb = new Set();
        if (!d || (d.configurable && 'value' in d)) { let v = x.visible; Object.defineProperty(x, 'visible', {configurable: true, enumerable: true, get() { return v; }, set(n) { const was = v; v = n; if (was && !n && x.__fpqb.size) Array.from(x.__fpqb).forEach(undo); }}); } }
      x.__fpqb.add(b); (b.anc || (b.anc = [])).push(x); }
    if (XB) { const rm0 = THREE.Object3D.prototype.remove;
      THREE.Object3D.prototype.remove = function () { for (let i = 0; i < arguments.length; i++) { const o = arguments[i]; if (!o) continue; if (o.__fpqb && o.__fpqb.size) Array.from(o.__fpqb).forEach(undo); if (o.__fpb) undo(o.__fpb); } return rm0.apply(this, arguments); }; }
    const chainOk = (o, fr) => { for (let x = o; x && x !== fr; x = x.parent) { if (!x.visible || x.el || x.isInstancedMesh || x.isLOD || x.isBone || x.userData.noMerge) return false; if (x !== o && (x.onBeforeRender !== defOBR)) return false; } return true; };
    const relM = (o, fr) => { inv.copy(fr.matrixWorld).invert(); return rel.multiplyMatrices(inv, o.matrixWorld); };
    const same = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-5) return false; return true; };
    const sig = g => Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + (g.attributes[k].normalized ? 'n' : '')).join(',');
    function eligible(o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.name || o.__fpb || o.renderOrder || o.layers.mask !== 1 || o.customDepthMaterial || o.customDistanceMaterial) return false;
      if (o.morphTargetInfluences || o.onBeforeRender !== defOBR || o.children.length || !o.frustumCulled) return false;
      const m = o.material, g = o.geometry; if (!m || Array.isArray(m) || !g || !g.isBufferGeometry || g.morphAttributes.position || !g.attributes.position) return false;
      if (m.transparent || m.isShaderMaterial || m.isRawShaderMaterial || !m.visible || m.onBeforeCompile !== defOBC || m.alphaToCoverage || m.userData.noMerge) return false;
      if (g.attributes.position.count > 20000 || g.attributes.position.isInterleavedBufferAttribute) return false; for (const k in g.attributes) if (g.attributes[k].isInterleavedBufferAttribute) return false;
      return true; }
    function trap(o, b) { o.__fpb = b; o.__fpv = true; Object.defineProperty(o, 'visible', {configurable: true, get() { return this.__fpb ? false : this.__fpv; }, set(v) { this.__fpv = v; if (this.__fpb && v === false) undo(this.__fpb); }}); }
    function untrap(o) { const v = o.__fpv !== false; delete o.visible; o.visible = v; delete o.__fpb; delete o.__fpv; }
    function undo(b) { if (b.dead) return; b.dead = true; if (b.anc) b.anc.forEach(x => x.__fpqb && x.__fpqb.delete(b)); b.items.forEach(it => { untrap(it.o); it.o.userData.noMerge = true; }); if (b.mesh.parent) b.mesh.parent.remove(b.mesh); b.mesh.geometry.dispose(); B.undone++; B.batches--; B.merged -= b.items.length; const i = B.list.indexOf(b); if (i >= 0) B.list.splice(i, 1); }
    function build(fr, items) { let nv = 0, ni = 0; items.forEach(it => { const g = it.o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      const g0 = items[0].o.geometry, out = new THREE.BufferGeometry(), names = Object.keys(g0.attributes), arr = {};
      names.forEach(k => { const a = g0.attributes[k]; arr[k] = new (a.array.constructor === Float64Array ? Float32Array : a.array.constructor)(nv * a.itemSize); });
      const idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let vo = 0, io = 0; const nm = new THREE.Matrix3(), v = new THREE.Vector3();
      items.forEach(it => { const g = it.o.geometry, M = it.rel, n = g.attributes.position.count; nm.getNormalMatrix(M);
        names.forEach(k => { const a = g.attributes[k], s = a.itemSize, dst = arr[k];
          if (k === 'position') { for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); dst[(vo + i) * 3] = v.x; dst[(vo + i) * 3 + 1] = v.y; dst[(vo + i) * 3 + 2] = v.z; } }
          else if (k === 'normal') { for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); dst[(vo + i) * 3] = v.x; dst[(vo + i) * 3 + 1] = v.y; dst[(vo + i) * 3 + 2] = v.z; } }
          else if (k === 'tangent') { for (let i = 0; i < n; i++) { v.set(a.getX(i), a.getY(i), a.getZ(i)).transformDirection(M); dst[(vo + i) * 4] = v.x; dst[(vo + i) * 4 + 1] = v.y; dst[(vo + i) * 4 + 2] = v.z; dst[(vo + i) * 4 + 3] = a.getW(i); } }
          else { for (let i = 0; i < n * s; i++) dst[vo * s + i] = a.array[i]; } });
        if (g.index) { const ia = g.index.array, c = g.index.count; for (let i = 0; i < c; i++) idx[io + i] = ia[i] + vo; io += c; } else { for (let i = 0; i < n; i++) idx[io + i] = vo + i; io += n; }
        vo += n; });
      names.forEach(k => { const a = g0.attributes[k]; out.setAttribute(k, new THREE.BufferAttribute(arr[k], a.itemSize, a.normalized)); }); out.setIndex(new THREE.BufferAttribute(idx, 1));
      out.computeBoundingSphere(); out.computeBoundingBox();
      const o0 = items[0].o, mesh = new THREE.Mesh(out, o0.material); mesh.castShadow = o0.castShadow; mesh.receiveShadow = o0.receiveShadow; mesh.matrixAutoUpdate = false; mesh.userData.fpBatch = 1;
      const b = {fr, items, mesh}; fr.add(mesh); mesh.updateMatrixWorld(true); items.forEach(it => trap(it.o, b)); if (XB) items.forEach(it => { for (let x = it.o.parent; x && x !== fr; x = x.parent) atrap(x, b); }); B.list.push(b); B.batches++; B.merged += items.length; return b; }
    let pending = [];
    /* v4 (Dec 2 2026, "graphics still freezing"): the batching pass walked every mesh in the world in one go (tens of ms, plus ~thousands of
       matrix/vector allocations) every 7 s = a periodic freeze. It is now a time-sliced walk (~1.5 ms per frame) driven by pump(). */
    let walk = null;
    function passStart() { const sc = document.querySelector('a-scene'); if (walk || !window.W3D_READY || !WW().root || !sc || sc.is('vr-mode') && pending.length) return; walk = {st: [WW().root], groups: new Map(), now: performance.now()}; }
    function passStep() { const S = walk, t0 = performance.now(); let n = 0; const now = S.now, groups = S.groups;
      while (S.st.length) { const o = S.st.pop(); const ch = o.children; for (let i = 0; i < ch.length; i++) S.st.push(ch[i]);
        if ((++n & 15) === 0 && performance.now() - t0 > 1.5) return;
        if (!eligible(o)) continue; const fr = frameOf(o); if (!fr || !chainOk(o, fr)) continue;
        const r = relM(o, fr).elements, s = seen.get(o); if (!s || !same(s.m, r)) { seen.set(o, {m: r.slice(), t: now}); continue; } if (now - s.t < 6000) continue;
        const p = new THREE.Vector3(r[12], r[13], r[14]); const k = fr.uuid + '|' + o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + sig(o.geometry) + '|' + Math.floor(p.x / CELL) + ',' + Math.floor(p.y / CELL) + ',' + Math.floor(p.z / CELL);
        let G = groups.get(k); if (!G) groups.set(k, G = {fr, items: [], nv: 0}); G.items.push({o, rel: new THREE.Matrix4().fromArray(r)}); G.nv += o.geometry.attributes.position.count; }
      pending = []; groups.forEach(G => { if (G.items.length < 2) return; let cur = []; let nv = 0; G.items.forEach(it => { const n2 = it.o.geometry.attributes.position.count; if (nv + n2 > MAXV && cur.length) { pending.push({fr: G.fr, items: cur}); cur = []; nv = 0; } cur.push(it); nv += n2; }); if (cur.length >= 2) pending.push({fr: G.fr, items: cur}); });
      walk = null; }
    function pump() { if (walk) { try { passStep(); } catch (e) { walk = null; console.warn('perf batch pass', e); } } else if (pending.length) { const t0 = performance.now(); while (pending.length && performance.now() - t0 < (QUEST ? 4 : 6)) { const J = pending.shift(); if (J.items.some(it => it.o.__fpb || !it.o.parent || !it.o.visible)) continue; try { build(J.fr, J.items); } catch (e) { console.warn('perf batch', e); } } }
      requestAnimationFrame(pump); }
    function watch() { const now = B.list.slice(); for (const b of now) { if (b.dead) continue; if (!b.mesh.parent) { undo(b); continue; }
        inv.copy(b.fr.matrixWorld).invert();
        for (const it of b.items) { const o = it.o; if (frameOf(o) !== b.fr || o.material !== b.mesh.material || !o.geometry || o.geometry.attributes.position.count === 0) { undo(b); break; }
          let ok = true; for (let x = o.parent; x && x !== b.fr; x = x.parent) if (!x.visible) { ok = false; break; } if (!ok) { undo(b); break; }
          rel.multiplyMatrices(inv, o.matrixWorld); if (!same(rel.elements, it.rel.elements)) { undo(b); break; } } } }
    setTimeout(function loop() { try { passStart(); } catch (e) { console.warn('perf batch pass', e); } setTimeout(loop, 7000); }, 15000);
    setInterval(() => { try { watch(); } catch (e) {} }, 2000); requestAnimationFrame(pump);   // v3: 2 s (was 1 s: a full check of every batch each second)
    WW().unbatchAll = () => B.list.slice().forEach(undo);
  }

  /* 4. staging cache (service worker scoped to /vr-staging/, controls this page's fetches) */
  if ('serviceWorker' in navigator && /^\/vr-staging\//.test(location.pathname)) {
    if (/[?&]nosw=1/.test(Q)) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(x => /vr-staging/.test(x.scope) && x.unregister()));
    else addEventListener('load', () => navigator.serviceWorker.register('/vr-staging/sw.js?v=1', {scope: '/vr-staging/'}).catch(() => {}));
  }
})();
