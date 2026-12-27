/* Quest performance pass (Dec 8 2026). Meta Horizon Store review of the Raynham app (VRC.Quest.Performance.1) found the
   headset running under 30 fps and leaning on Application Space Warp. This file fixes causes, not symptoms, and only runs on a
   Quest (Oculus Browser / Horizon OS app) or with ?quest=1. Desktop and phones are untouched. ?qperf=0 turns all of it off.
   Nothing here requests or enables space warp; WebXR session options are not touched.
   1. Ground LOD: the 4 km USGS terrain is one 385 x 385 grid (295k triangles drawn every frame, x2 eyes). It is now drawn in
      16 x 16-cell blocks whose grid step grows with distance (full detail within ~260 m, then 2x / 4x / 8x / 16x coarser), with
      watertight seams. The mid and far photo rings get the same treatment. Only the triangles sent to the GPU change: vertex
      heights, normals and photo UVs are the originals, other scripts (raycasts, floors, clipping) still see the full grid.
   2. Mesh LOD: big static meshes (roads, stone bays, column capitals, garden hill, beach, merged prop batches ...) get simplified
      index buffers (meshoptimizer, positions only, original normals/UVs kept): a near-lossless one always (removes flat / straight
      run vertices, error <= 2 cm) and coarser ones past 150 m (25 cm error) and 600 m (1 m error), i.e. under ~2 px on the headset.
   3. Ground shader: the close-up ground detail (grain, sand ripples, leaf clumps, photo lawn) is skipped per pixel where its
      distance fade is already zero, so far ground costs ~5 texture reads instead of ~14. Same picture.
   4. Instanced plants / acorns / props: near-lossless simplified shapes (0.5% of their size).
   Stats: window.FP_QPERF.stats(). */
(function () {
  'use strict';
  const Q = location.search;
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(Q);
  if (!QUEST || /[?&]qperf=0/.test(Q) || !window.THREE) return;
  const T = window.THREE;
  const S = window.FP_QPERF = {on: true, grid: {}, mesh: {n: 0, trisIn: 0, trisL1: 0, fail: 0, skipped: 0}, swaps: 0, shader: 0};
  const LODS = new WeakMap();      // geometry -> {kind:'grid'|'mesh', ...}
  const cam = new T.Vector3(); let haveCam = false;
  const NO_MESH = /water|wave|ocean|flag|cloth|sky|cloud|smoke|fire|splash|rain|snow|grass-tufts|hair|^terrain$|^ring-(mid|far)$/i;

  /* ---------- renderer hook: per draw, swap in the LOD index (only while drawing; everyone else sees the original) ---------- */
  function hookRenderer(r) {
    if (r.__fpq) return; r.__fpq = 1;
    const orig = r.renderBufferDirect, sp = new T.Sphere();
    r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const L = geometry && LODS.get(geometry);
      if (!L || !haveCam || !geometry.index) return orig.apply(this, arguments);
      let ix = null, n = 0;
      if (L.kind === 'grid') { if (L.src !== geometry.index || L.srcVer !== geometry.index.version) { L.dirty = true; return orig.apply(this, arguments); } ix = L.attr; n = L.n; }
      else {
        if (S.meshOff || (S.skipG && S.skipG.has(geometry))) return orig.apply(this, arguments);
        if (L.src !== geometry.index || L.srcVer !== geometry.index.version || L.posVer !== geometry.attributes.position.version) { LODS.delete(geometry); return orig.apply(this, arguments); }
        if (L.sc && object.matrixWorld.getMaxScaleOnAxis() > L.sc * 1.25) return orig.apply(this, arguments);   // shared geometry drawn bigger than it was simplified for: full detail
        let d = 0;
        if (L.levels.length > 1 && !object.isInstancedMesh) { if (!geometry.boundingSphere) geometry.computeBoundingSphere(); sp.copy(geometry.boundingSphere).applyMatrix4(object.matrixWorld); d = sp.center.distanceTo(cam) - sp.radius; }
        let k = 0; for (let i = 1; i < L.levels.length; i++) if (d > L.levels[i].d) k = i;
        ix = L.levels[k].attr; n = ix.count;
      }
      if (group || geometry.drawRange.start !== 0 || geometry.drawRange.count !== Infinity) return orig.apply(this, arguments);   // multi-material groups / ranged draws: leave alone
      const prev = geometry.index, dr = geometry.drawRange, pc = dr.count;
      geometry.index = ix; dr.count = n; S.swaps++;
      try { return orig.apply(this, arguments); } finally { geometry.index = prev; dr.count = pc; }
    };
  }

  /* ---------- 1. grid LOD (terrain, ring-mid, ring-far) ---------- */
  function gridSetup(mesh, B, bands) {
    const g = mesh.geometry, idx = g.index, pos = g.attributes.position; if (!idx || !pos) return null;
    const NV = pos.count, N = Math.round(Math.sqrt(NV)); if (N * N !== NV || (N - 1) % B) return null;
    const C = N - 1, src = idx.array, nt = idx.count / 3;
    // per cell: list of source triangle offsets; every triangle must sit inside one grid cell
    const cellCnt = new Uint8Array(C * C), cellTri = new Int32Array(C * C * 2).fill(-1);
    for (let t = 0; t < nt; t++) {
      const a = src[t * 3], b = src[t * 3 + 1], c = src[t * 3 + 2];
      const ia = a % N, ja = (a / N) | 0, ib = b % N, jb = (b / N) | 0, ic = c % N, jc = (c / N) | 0;
      const i0 = Math.min(ia, ib, ic), j0 = Math.min(ja, jb, jc);
      if (Math.max(ia, ib, ic) - i0 > 1 || Math.max(ja, jb, jc) - j0 > 1 || i0 >= C || j0 >= C) return null;
      const cell = j0 * C + i0; if (cellCnt[cell] >= 2) return null; cellTri[cell * 2 + cellCnt[cell]++] = t;
    }
    // triangle pattern of a full cell, as corner offsets, to copy the winding
    let pat = null;
    for (let cell = 0; cell < C * C && !pat; cell++) if (cellCnt[cell] === 2) { const i0 = cell % C, j0 = (cell / C) | 0; pat = [];
      for (let k = 0; k < 2; k++) { const t = cellTri[cell * 2 + k]; for (let v = 0; v < 3; v++) { const x = src[t * 3 + v]; pat.push([x % N - i0, ((x / N) | 0) - j0]); } } }
    if (!pat) return null;
    const NB = C / B, full = new Uint8Array(NB * NB), empty = new Uint8Array(NB * NB);
    for (let bj = 0; bj < NB; bj++) for (let bi = 0; bi < NB; bi++) { let f = 1, e = 1;
      for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const c = cellCnt[(bj * B + j) * C + bi * B + i]; if (c !== 2) f = 0; if (c !== 0) e = 0; }
      full[bj * NB + bi] = f; empty[bj * NB + bi] = e; }
    // block centres in world space
    mesh.updateWorldMatrix(true, false); const v = new T.Vector3(), ctr = new Float32Array(NB * NB * 3);
    for (let bj = 0; bj < NB; bj++) for (let bi = 0; bi < NB; bi++) { v.fromBufferAttribute(pos, (bj * B + (B >> 1)) * N + bi * B + (B >> 1)).applyMatrix4(mesh.matrixWorld); ctr.set([v.x, v.y, v.z], (bj * NB + bi) * 3); }
    const p0 = new T.Vector3().fromBufferAttribute(pos, 0).applyMatrix4(mesh.matrixWorld), p1 = new T.Vector3().fromBufferAttribute(pos, B).applyMatrix4(mesh.matrixWorld), half = p0.distanceTo(p1) / 2;
    const cap = Math.max(idx.count, 6), arr = new (NV > 65535 ? Uint32Array : Uint16Array)(cap), attr = new T.BufferAttribute(arr, 1);
    if (attr.setUsage) attr.setUsage(T.DynamicDrawUsage);
    const L = {kind: 'grid', name: mesh.name, mesh, N, C, B, NB, src: idx, srcVer: idx.version, cellCnt, cellTri, pat, full, empty, ctr, half, bands, attr, n: 0,
      step: new Uint8Array(NB * NB), dirty: true, srcTris: nt, tris: nt};
    return L;
  }
  function gridSteps(L) {
    let changed = false; const NB = L.NB, B = L.B;
    for (let b = 0; b < NB * NB; b++) {
      let s = 1;
      if (L.full[b]) { const cx = L.ctr[b * 3], cy = L.ctr[b * 3 + 1], cz = L.ctr[b * 3 + 2];
        const dx = Math.max(0, Math.abs(cam.x - cx) - L.half), dz = Math.max(0, Math.abs(cam.z - cz) - L.half), d = Math.hypot(dx, dz, Math.max(0, cam.y - cy - 30));
        for (const [dist, st] of L.bands) if (d > dist && st <= B) s = st; }
      if (L.step[b] !== s) { L.step[b] = s; changed = true; }
    }
    return changed;
  }
  function gridBuild(L) {
    const {N, C, B, NB, src, cellCnt, cellTri, pat, step, attr} = L, out = attr.array; let n = 0;
    for (let bj = 0; bj < NB; bj++) for (let bi = 0; bi < NB; bi++) {
      const b = bj * NB + bi; if (L.empty[b]) continue; const s = step[b];
      const tl = bi > 0 ? step[b - 1] : 1, tr = bi < NB - 1 ? step[b + 1] : 1, tt = bj > 0 ? step[b - NB] : 1, tb = bj < NB - 1 ? step[b + NB] : 1;
      const I0 = bi * B, J0 = bj * B, I1 = I0 + B, J1 = J0 + B;
      // seam: vertices on an edge shared with a coarser block snap down to that block's grid, so the edge is the same straight segments
      const vtx = (i, j) => {
        if (i === I0 && tl > s && j > J0 && j < J1) j = J0 + Math.floor((j - J0) / tl) * tl;
        else if (i === I1 && tr > s && j > J0 && j < J1) j = J0 + Math.floor((j - J0) / tr) * tr;
        else if (j === J0 && tt > s && i > I0 && i < I1) i = I0 + Math.floor((i - I0) / tt) * tt;
        else if (j === J1 && tb > s && i > I0 && i < I1) i = I0 + Math.floor((i - I0) / tb) * tb;
        return j * N + i; };
      const push3 = (a, bb, c) => { if (a === bb || bb === c || a === c) return; out[n++] = a; out[n++] = bb; out[n++] = c; };
      if (s === 1) { const sa = src.array;
        for (let j = J0; j < J1; j++) for (let i = I0; i < I1; i++) { const cell = j * C + i, k = cellCnt[cell];
          for (let q = 0; q < k; q++) { const t = cellTri[cell * 2 + q] * 3; const xs = [sa[t], sa[t + 1], sa[t + 2]].map(x => vtx(x % N, (x / N) | 0)); push3(xs[0], xs[1], xs[2]); } }
      } else {
        for (let j = J0; j < J1; j += s) for (let i = I0; i < I1; i += s) for (let k = 0; k < 6; k += 3)
          push3(vtx(i + pat[k][0] * s, j + pat[k][1] * s), vtx(i + pat[k + 1][0] * s, j + pat[k + 1][1] * s), vtx(i + pat[k + 2][0] * s, j + pat[k + 2][1] * s));
      }
    }
    L.n = n; L.tris = n / 3; attr.count = out.length;   // drawRange (set per draw) limits it to n
    if (attr.updateRange) { attr.updateRange.offset = 0; attr.updateRange.count = n; }
    if (attr.clearUpdateRanges) { attr.clearUpdateRanges(); attr.addUpdateRange(0, n); }
    attr.needsUpdate = true;
  }
  const GRIDS = [
    {name: 'terrain', B: 16, bands: [[260, 2], [620, 4], [1300, 8], [2400, 16]]},
    {name: 'ring-mid', B: 8, bands: [[1400, 2], [3200, 4], [6000, 8]]},
    {name: 'ring-far', B: 8, bands: [[7000, 2], [12000, 4]]}
  ];
  function gridTick() {
    const R = window.W3D && W3D.root; if (!R || !haveCam) return;
    for (const G of GRIDS) {
      const m = R.getObjectByName(G.name); if (!m || !m.isMesh || !m.geometry || !m.geometry.index) continue;
      let L = LODS.get(m.geometry);
      if (!L || L.dirty && (L.src !== m.geometry.index || L.srcVer !== m.geometry.index.version)) {
        if (G.failed === m.geometry.index) continue;
        L = gridSetup(m, G.B, G.bands);
        if (!L) { G.failed = m.geometry.index; S.grid[G.name] = 'not a plain grid - left alone'; continue; }
        S.lodOf = g => LODS.get(g); LODS.set(m.geometry, L); (S.gridL || (S.gridL = {}))[G.name] = L;
      }
      if (gridSteps(L) || L.dirty) { gridBuild(L); L.dirty = false; }
      S.grid[G.name] = {srcTris: L.srcTris, tris: L.tris};
    }
  }

  /* ---------- 2. mesh LOD with meshoptimizer ---------- */
  let MO = null, moLoading = false; const queue = [], seenGeo = new WeakSet();
  function loadMO() {
    if (MO || moLoading) return; moLoading = true;
    const s = document.createElement('script'); s.src = '/raynham/vr/fx/lib/meshopt_simplifier.js?v=1';
    s.onload = () => { const M = window.MeshoptSimplifier; if (M && M.ready) M.ready.then(() => { MO = M; }).catch(() => { S.moError = 'wasm'; }); };
    s.onerror = () => { S.moError = 'load'; }; document.head.appendChild(s);
  }
  function scanMeshes() {
    const R = window.W3D && W3D.root; if (!R) return;
    R.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || seenGeo.has(o.geometry)) return;
      const g = o.geometry, ix = g.index, pos = g.attributes.position;
      if (!ix || !pos || pos.isInterleavedBufferAttribute || g.morphAttributes.position || o.morphTargetInfluences) return;
      const tris = ix.count / 3, inst = o.isInstancedMesh;
      if (inst ? tris < 120 || tris * o.count < 6000 : tris < 4000) return;
      if (NO_MESH.test(o.name || '') || (o.parent && NO_MESH.test(o.parent.name || ''))) { seenGeo.add(g); S.mesh.skipped++; return; }
      const m = o.material; if (m && [].concat(m).some(x => x && (x.isShaderMaterial || x.isRawShaderMaterial || x.wireframe || x.displacementMap))) { seenGeo.add(g); S.mesh.skipped++; return; }
      if (g.groups && g.groups.length > 1) { seenGeo.add(g); S.mesh.skipped++; return; }
      seenGeo.add(g); queue.push({o, g, inst});
    });
  }
  function simplifyOne(J) {
    const g = J.g, ix = g.index, pos = g.attributes.position;
    if (!ix || g.attributes.position !== pos) return;
    const P = pos.array instanceof Float32Array && pos.itemSize === 3 ? pos.array : Float32Array.from({length: pos.count * 3}, (_, i) => pos.getComponent ? pos.getComponent((i / 3) | 0, i % 3) : pos.array[i]);
    const I = ix.array instanceof Uint32Array ? ix.array.subarray(0, ix.count) : Uint32Array.from(ix.array.subarray(0, ix.count));
    const big = pos.count > 65535, mk = a => { const at = new T.BufferAttribute(big ? a : Uint16Array.from(a), 1); return at; };
    const levels = []; const t0 = ix.count / 3;
    try {
      if (J.inst) {
        const [a] = MO.simplify(I, P, 3, 0, 0.005, ['ErrorClamped']);   // relative to the shape's size: 0.5 %
        if (a.length / 3 < t0 * 0.92) levels.push({d: -1, attr: mk(a)});
      } else {
        // errors are in metres on screen, so divide by the object's world scale (geometry is in local units)
        J.sc = Math.max(1e-6, J.o.matrixWorld.getMaxScaleOnAxis());
        const [a1] = MO.simplify(I, P, 3, 0, 0.02 / J.sc, ['ErrorAbsolute']);
        const [a2] = MO.simplify(I, P, 3, 0, 0.25 / J.sc, ['ErrorAbsolute']);
        const [a3] = MO.simplify(I, P, 3, 0, 1.0 / J.sc, ['ErrorAbsolute']);
        const l1 = a1.length / 3 < t0 * 0.95 ? a1 : null;
        levels.push({d: -1, attr: l1 ? mk(a1) : ix, own: !!l1});
        if (a2.length / 3 < (l1 ? a1.length : I.length) / 3 * 0.8) levels.push({d: 150, attr: mk(a2)});
        if (a3.length / 3 < (levels[levels.length - 1].attr.count / 3) * 0.7) levels.push({d: 600, attr: mk(a3)});
        if (levels.length === 1 && !l1) return;
      }
    } catch (e) { S.mesh.fail++; return; }
    if (!levels.length) return;
    LODS.set(g, {kind: 'mesh', name: J.o.name || (J.o.userData.fpBatch ? '(batch)' : '(mesh)'), src: ix, srcVer: ix.version, posVer: pos.version, sc: J.inst ? 0 : J.sc, levels});
    S.mesh.n++; S.mesh.trisIn += t0 * (J.inst ? J.o.count : 1); S.mesh.trisL1 += levels[0].attr.count / 3 * (J.inst ? J.o.count : 1);
  }
  function pumpMeshes() {
    if (!MO || !queue.length) return; const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 6) { const J = queue.shift(); if (J.o.parent) simplifyOne(J); }
  }

  /* ---------- 3. ground shader: skip faded-out close-up detail per pixel ---------- */
  function patchTerrainShader() {
    const m = window.W3D && W3D._terrainMat; if (!m || m.__fpq) return !!(m && m.__fpq); m.__fpq = 1;
    const ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (ob) ob.call(this, sh, r);
      let f = sh.fragmentShader, c = 0; const rep = (a, b) => { if (f.indexOf(a) >= 0) { f = f.replace(a, b); c++; } };
      rep('float dtl = texture2D(detMap, vWp.xz / 2.5).r * 0.4 + texture2D(detMap, vWp.xz / 13.0).g * 0.35 + texture2D(detMap, vWp.xz / 0.7).r * 0.25;',
        'float dtl = 0.0; if (df > 0.0) { dtl = texture2D(detMap, vWp.xz / 2.5).r * 0.4 + texture2D(detMap, vWp.xz / 13.0).g * 0.35 + texture2D(detMap, vWp.xz / 0.7).r * 0.25; }');
      const r1 = 'float rip = sin(dot(vWp.xz, vec2(2.3, 1.1)) + texture2D(detMap, vWp.xz / 6.0).g * 6.0) * 0.5 + 0.5;';
      const r2 = 'texelColor.rgb *= mix(1.0, (0.8 + 0.4 * (texture2D(detMap, vWp.xz / 0.4).r * 0.55 + texture2D(detMap, vWp.xz / 2.6).g * 0.45)) * (0.965 + 0.05 * rip), sandy);';
      if (f.indexOf(r1 + '\n' + r2) >= 0) { f = f.replace(r1 + '\n' + r2, 'if (sandy > 0.0) {\n' + r1 + '\n' + r2 + '\n}'); c++; }
      const c1 = 'texelColor.rgb *= mix(1.0, 0.62 + 0.75 * (texture2D(detMap, vWp.xz / 5.5).r * 0.6 + texture2D(detMap, vWp.xz / 1.7).r * 0.4), cano * 0.7);';
      rep(c1, 'if (cano > 0.0) { ' + c1 + ' }');
      // photo lawn: everything from gq to gNear only matters where gn > 0 (within 220 m)
      const g0 = f.indexOf('vec2 gq = mat2(0.8, 0.6, -0.6, 0.8) * vWp.xz;'), gL = 'float gn = 1.0 - smoothstep(25.0, 220.0, dd);', g1 = f.indexOf(gL), gE = 'gNear = gn * veg;', g2 = f.indexOf(gE);
      if (g0 >= 0 && g1 > g0 && g2 > g1) {
        const lineEnd = f.indexOf('\n', g1); const gnLine = f.slice(g1, lineEnd);   // "float gn = ...; float veg = ...;   // comment"
        const pre = f.slice(g0, g1), post = f.slice(lineEnd + 1, g2);
        f = f.slice(0, g0) + gnLine + '\nif (gn > 0.0) {\n' + pre + post + '}\n' + gE + f.slice(g2 + gE.length); c++;
      }
      rep('{ vec3 gN = texture2D(grsN, vWp.xz / 2.2).xyz * 2.0 - 1.0;', 'if (gNear > 0.0) { vec3 gN = texture2D(grsN, vWp.xz / 2.2).xyz * 2.0 - 1.0;');
      sh.fragmentShader = f; S.shader = c;
    };
    m.customProgramCacheKey = function () { return (ok ? ok.call(m) : '') + '|fpq1'; };
    m.needsUpdate = true; return true;
  }

  /* ---------- wiring ---------- */
  function start() {
    const sc = document.querySelector('a-scene'); if (!sc || !sc.renderer || !sc.object3D) return setTimeout(start, 200);
    hookRenderer(sc.renderer);
    const s3 = sc.object3D, prev = s3.onBeforeRender;
    s3.onBeforeRender = function (r, sce, camera) { if (camera && camera.matrixWorld) { cam.setFromMatrixPosition(camera.matrixWorld); haveCam = true; } if (prev) return prev.apply(this, arguments); };
    let shaderDone = false;
    (function wait() {
      if (!window.W3D_READY || !window.W3D || !W3D.root) return setTimeout(wait, 500);
      if (!/[?&]qmesh=0/.test(Q)) loadMO();
      let last = 0;
      const tick = () => { const now = performance.now();
        if (now - last > 400) { last = now; try { if (!/[?&]qgrid=0/.test(Q)) gridTick(); } catch (e) { S.gridErr = String(e).slice(0, 120); } if (!shaderDone && !/[?&]qshader=0/.test(Q)) { try { shaderDone = patchTerrainShader(); } catch (e) { shaderDone = true; } } }
        try { pumpMeshes(); } catch (e) { S.meshErr = String(e).slice(0, 120); }
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      setTimeout(function loop() { try { scanMeshes(); } catch (e) {} setTimeout(loop, 6000); }, 4000);
    })();
  }
  S.stats = () => ({grid: S.grid, mesh: S.mesh, queue: queue.length, mo: !!MO, moError: S.moError, shaderPatches: S.shader, gridErr: S.gridErr, meshErr: S.meshErr});
  start();
})();
