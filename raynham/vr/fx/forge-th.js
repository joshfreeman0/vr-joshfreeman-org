/* forge-th.js (Dec 6 2026) - the Forge River by Raynham Town Hall on the owner's course (pt1627u: "Update the location of the river to where the yellow
   line is inside. The X area is where the water is"). From the restored arm north of Town Hall (kept as it was north of z 790) the river now runs
   on its real channel: ~25 m wide past Town Hall, ~20 m south of the footbridge, a bend to the SW, a 60 x 150 m pond by the Park & Recreation
   Dept with a rounded pool just north of S Main St, then a narrow channel along the east side of King Philip St to S Main St.
   The old wide arm south of z 790 is filled back in to natural ground (woods). Baked offline (forge-th.bin, zlib): 3 m grid with code
   (1 ground patch, 2 carved bank, 3 water), ground height, water level and signed shore distance, the old core-terrain vertices to push under
   the patch, and tree spots for the filled ground. Runtime: patch + water meshes, old water / beach / river ribbon triangles in the area
   dropped, fpw / waterLevelAt / terrainH / groundAt answer from the new grid there, roads re-draped on the new ground. */
(function () {
  'use strict';
  if (window.__fpForgeTH) return; window.__fpForgeTH = 1;
  const W3D = window.W3D = window.W3D || {};
  const ST = W3D.forgeTH = {ready: false, log: []};
  const log = m => { ST.log.push(m); try { console.log('forge-th: ' + m); } catch (e) {} };
  let M = null, code, hq, Lq, dq;
  async function load() {
    const r = await fetch('/raynham/vr/fx/forge-th.bin?v=3'); if (!r.ok) throw new Error('bin ' + r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const dv = new DataView(buf), jl = dv.getUint32(4, true); M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, jl)));
    const n = M.nx * M.nz; let o = 12 + jl; code = new Uint8Array(buf, o, n); o += n;
    const cp = (T, k) => { const a = new T(buf.slice(o, o + n * k)); o += n * k; return a; };
    hq = cp(Int16Array, 2); Lq = cp(Int16Array, 2); dq = cp(Int16Array, 2);
    { // smooth shoreline: a straight 0.3 m/m ramp through the water level across the bank, so the waterline follows the shore curve, not the 3 m grid
      let nr = 0; for (let j = 2; j < M.nz - 2; j++) for (let i = 2; i < M.nx - 2; i++) { const k = j * M.nx + i; if (!code[k]) continue; const d = dq[k] / 10; if (d <= -6 || d >= 6) continue;
        const r = Lq[k] - 30 * d; if (d > 0 ? hq[k] > r : hq[k] < r) { hq[k] = r; nr++; } } M.ramped = nr; }
    M.lowK = new Int32Array(buf.slice(o, o + M.nLow * 4)); o += M.nLow * 4; M.lowY = new Int32Array(buf.slice(o, o + M.nLow * 4));
  }
  const inBox = (x, z) => M && x >= M.x0 && z >= M.keepZ && x <= M.x0 + (M.nx - 1) * M.res && z <= M.z0 + (M.nz - 1) * M.res;
  const cell = (x, z) => { const i = Math.round((x - M.x0) / M.res), j = Math.round((z - M.z0) / M.res); return (i < 0 || j < 0 || i >= M.nx || j >= M.nz) ? -1 : j * M.nx + i; };
  function bil(A, x, z, k) { const fx = (x - M.x0) / M.res, fz = (z - M.z0) / M.res, i = Math.max(0, Math.min(M.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(M.nz - 2, Math.floor(fz))), tx = fx - i, tz = fz - j, n = M.nx;
    return ((A[j * n + i] * (1 - tx) + A[j * n + i + 1] * tx) * (1 - tz) + (A[(j + 1) * n + i] * (1 - tx) + A[(j + 1) * n + i + 1] * tx) * tz) * k; }
  // public lookups (null = not ours)
  ST.C = () => (M && M.C) || [];
  ST.codeAt = (x, z) => { if (!inBox(x, z)) return 0; const k = cell(x, z); return k < 0 ? 0 : code[k]; };
  ST.groundH = (x, z) => ST.codeAt(x, z) ? bil(hq, x, z, 0.01) : null;
  ST.levelAt = (x, z) => ST.codeAt(x, z) === 3 ? bil(Lq, x, z, 0.01) : null;
  ST.shore = (x, z) => ST.codeAt(x, z) ? bil(dq, x, z, 0.1) : null;
  function uvMap(mesh) { const p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = Math.round(Math.sqrt(p.count));
    const v = new THREE.Vector3(), w = i => (v.fromBufferAttribute(p, i), mesh.localToWorld(v.clone())); const A = w(0), B = w(n - 1), C = w(n * (n - 1));
    const du = (uv.getX(n - 1) - uv.getX(0)) / (B.x - A.x), dv = (uv.getY(n * (n - 1)) - uv.getY(0)) / (C.z - A.z);
    return (x, z) => [uv.getX(0) + (x - A.x) * du, uv.getY(0) + (z - A.z) * dv]; }
  function dropTris(o, test) { const g = o.geometry; if (!g || !g.attributes.position) return 0; o.updateMatrixWorld(true); const e = o.matrixWorld.elements, pa = g.attributes.position;
    const X = i => pa.getX(i) * e[0] + pa.getY(i) * e[4] + pa.getZ(i) * e[8] + e[12], Z = i => pa.getX(i) * e[2] + pa.getY(i) * e[6] + pa.getZ(i) * e[10] + e[14];
    let ix = g.index ? g.index.array : null; if (!ix) { ix = new Uint32Array(pa.count); for (let i = 0; i < pa.count; i++) ix[i] = i; }
    const keep = []; let d = 0;
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2], cx = (X(a) + X(b) + X(c)) / 3, cz = (Z(a) + Z(b) + Z(c)) / 3;
      if (test(cx, cz, Math.max(Z(a), Z(b), Z(c)))) { d++; continue; } keep.push(a, b, c); }
    if (d) { g.setIndex(keep); } return d; }
  function build() {
    const R = W3D.root, terr = R.getObjectByName('terrain'), wmesh = R.getObjectByName('fowling-pond-water'); if (!terr || !wmesh) { log('no terrain / water'); return; }
    const TH0 = W3D.terrainH, x1 = M.x0 + (M.nx - 1) * M.res, z1 = M.z0 + (M.nz - 1) * M.res;
    ST.oldTH = TH0;
    // 1. old water, beach, river ribbon and its bank strips in the area go
    const area = (x, z) => x >= M.x0 && x <= x1 && z >= M.keepZ - 2 && z <= z1;
    const dropped = {};
    R.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const nm = o.name || '';
      if (nm === 'fowling-pond-water') dropped.water = (dropped.water || 0) + dropTris(o, (x, z, zmax) => x >= M.x0 && x <= x1 && zmax > M.keepZ && z <= z1);
      else if (nm === 'fowling-pond-beach') dropped.beach = (dropped.beach || 0) + dropTris(o, (x, z) => area(x, z) && ST.codeAt(x, z));
      else if (nm === 'Forge River' || nm === 'riverbank') dropped[nm] = (dropped[nm] || 0) + dropTris(o, (x, z) => x >= M.x0 && x <= x1 && z >= M.keepZ && z <= z1 - 4); });
    // 2. push the old core ground under the patch
    let low = 0; const tp = terr.geometry.attributes.position;
    if (tp.count === 385 * 385) { for (let i = 0; i < M.nLow; i++) { const k = M.lowK[i], y = M.lowY[i] / 100; if (k < tp.count && tp.getY(k) > y) { tp.setY(k, y); low++; } } tp.needsUpdate = true; }
    // 3. ground patch + water
    const uvC = uvMap(terr), nx = M.nx, nz = M.nz, r = M.res;
    { const pos = [], uv = [], idx = [], vid = new Int32Array(nx * nz).fill(-1);
      const V = k => { if (vid[k] >= 0) return vid[k]; const i = k % nx, j = (k - i) / nx, x = M.x0 + i * r, z = M.z0 + j * r; vid[k] = pos.length / 3; pos.push(x, hq[k] / 100, z); uv.push(...uvC(x, z)); return vid[k]; };
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if (!code[a] || !code[b] || !code[c] || !code[d]) continue; idx.push(V(a), V(c), V(b), V(c), V(d), V(b)); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const tm = terr.material, gm = new THREE.MeshLambertMaterial({map: tm.map}); gm.name = 'forge-th-ground';
      // same ground shader as the terrain, minus the old-lake clip mask (it would cut holes where the old river used to be)
      gm.onBeforeCompile = function (sh, rr) { if (tm.onBeforeCompile) tm.onBeforeCompile.call(this, sh, rr); sh.fragmentShader = sh.fragmentShader.replace(/texture2D\(\s*lakeClip\s*,\s*lu\s*\)\.g\s*>\s*0\.5/g, 'false'); };
      gm.customProgramCacheKey = function () { return (tm.customProgramCacheKey ? tm.customProgramCacheKey.call(tm) : '') + '|fthgnd'; };
      ST.gmat = gm; { let lk = gm.customProgramCacheKey(), n = 0; const iv = setInterval(() => { const k = gm.customProgramCacheKey(); if (k !== lk) { lk = k; gm.needsUpdate = true; } if (++n > 60) clearInterval(iv); }, 5000); }
      const m = new THREE.Mesh(geo, gm); m.receiveShadow = true; m.name = 'forge-th-ground'; m.userData.jfSolid = true; R.add(m); ST.groundTris = idx.length / 3; }
    { const pos = [], wd = [], idx = [], vid = new Int32Array(nx * nz).fill(-1), lim = -1.5 * r;
      const V = k => { if (vid[k] >= 0) return vid[k]; const i = k % nx, j = (k - i) / nx; vid[k] = pos.length / 3; pos.push(M.x0 + i * r, Lq[k] / 100, M.z0 + j * r); wd.push(Math.max(0, dq[k] / 10)); return vid[k]; };
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1, q = [a, b, c, d];
        if (q.some(k => !code[k] || dq[k] / 10 <= lim) || !q.some(k => code[k] === 3)) continue; idx.push(V(a), V(c), V(b), V(c), V(d), V(b)); }
      const geo = new THREE.BufferGeometry(), np = pos.length / 3, nr = new Float32Array(np * 3); for (let i = 0; i < np; i++) nr[i * 3 + 1] = 1;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); geo.setAttribute('wd', new THREE.Float32BufferAttribute(wd, 1));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(np * 2), 2)); geo.setIndex(idx); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, wmesh.material); m.receiveShadow = true; m.name = 'forge-th-water'; m.userData.jfSolid = true; R.add(m); ST.waterTris = idx.length / 3; }
    // 4. lookups: water, shore, ground
    const F = W3D.fpw;
    if (F) { const w0 = F.wet, l0 = F.level, s0 = F.shore;
      F.shore = (x, z) => { const s = ST.shore(x, z); return s !== null ? s : s0(x, z); };
      F.level = (x, z) => { const l = ST.levelAt(x, z); if (l !== null) return l; return ST.codeAt(x, z) ? null : l0(x, z); };
      F.wet = (x, z, m) => { if (ST.codeAt(x, z)) { const s = ST.shore(x, z); return s > (m || 0); } return w0(x, z, m); }; }
    const wl0 = W3D.waterLevelAt; W3D.waterLevelAt = (x, z) => { if (ST.codeAt(x, z)) return ST.levelAt(x, z); return wl0 ? wl0(x, z) : null; };
    W3D.terrainH = (x, z) => { const h = ST.groundH(x, z); return h !== null ? h : TH0(x, z); };
    W3D.gHooks = W3D.gHooks || []; const hook = (x, z, y, g) => { const c = ST.codeAt(x, z); if (!c) return null; const t = TH0(x, z);
      if (c === 3) { const l = ST.levelAt(x, z); return (g <= Math.max(t, l - 0.2) + 0.05) ? l - 0.2 : null; }
      const h = ST.groundH(x, z); return (g <= Math.max(t, h) + 0.3) ? h : null; };
    W3D.gHooks.unshift(hook);
    // 5. roads re-draped on the new ground (only where the ground moved)
    let rd = 0; R.traverse(o => { if (!o.isMesh || !/^(road-ribbons|lake-ring|lot|parking|streets?)/i.test(o.name || '')) return; const p = o.geometry.attributes.position; if (!p) return; o.updateMatrixWorld(true);
      const e = o.matrixWorld.elements; if (Math.abs(e[0] - 1) > 1e-6 || Math.abs(e[5] - 1) > 1e-6) return; let ch = 0;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + e[12], z = p.getZ(i) + e[14]; const c = ST.codeAt(x, z); if (c !== 1 && c !== 2) continue; const h = ST.groundH(x, z), t = TH0(x, z), y = p.getY(i) + e[13];
        if (Math.abs(h - t) < 0.05) continue; p.setY(i, h + Math.max(0.06, Math.min(0.6, y - t)) - e[13]); ch++; }
      if (ch) { p.needsUpdate = true; o.geometry.computeBoundingSphere(); rd += ch; } });
    // 6. no trees / reeds in the new water and banks; the old shoreline reeds on the filled ground go too
    const hide = () => { let h = 0; const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), z0 = new THREE.Matrix4().makeScale(0, 0, 0); R.updateMatrixWorld(true);
      R.traverse(o => { if (!o.isInstancedMesh || o.count < 20 || /forge-th/.test(o.name || '')) return; const shore = /^shore-/.test(o.name || ''); let k = 0;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
          const c = ST.codeAt(p.x, p.z); if (!c) continue; const s = ST.shore(p.x, p.z);
          if (c === 3 || (c === 2 && !shore && s > -4) || (shore && s < -10)) { o.setMatrixAt(i, z0); k++; } }
        if (k) { o.instanceMatrix.needsUpdate = true; h += k; } }); return h; };
    ST.hidden = hide(); [5000, 15000, 40000].forEach(t => setTimeout(() => { try { ST.hidden += hide(); } catch (e) {} }, t));
    // 7. woods back on the filled ground (same tree model as the rest of the world)
    // copies of real trees from the world's own stands (trunk + crown pairs, so they get the same season look: winter limbs, snow, leaves)
    const T = R.children.filter(o => o.isInstancedMesh && o.name === 'trees' && o.count > 50);
    const pairs = T.length >= 4 ? [[T[0], T[2]], [T[1], T[3]]].filter(pq => pq[0].count === pq[1].count) : T.length ? [[T[0]]] : [];
    if (pairs.length && M.trees && M.trees.length) { const m4 = new THREE.Matrix4(), col = new THREE.Color(), lists = pairs.map(() => []);
      M.trees.forEach((t, i) => { const g = pairs.length > 1 ? (i % 3 === 0 ? 0 : 1) : 0, src = pairs[g][0]; let j = -1;
        for (let a = 0; a < 12; a++) { const c = ((i + a) * 7919 + 13) % src.count; src.getMatrixAt(c, m4); if (m4.elements[0] !== 0 || m4.elements[5] !== 0) { j = c; break; } }
        if (j >= 0) lists[g].push([t[0], t[2] - 0.35, t[1], j]); });
      let nT = 0; pairs.forEach((pq, g) => { const L = lists[g]; if (!L.length) return; pq.forEach(src => { const im = new THREE.InstancedMesh(src.geometry, src.material, L.length);
        L.forEach((q, i) => { src.getMatrixAt(q[3], m4); m4.elements[12] = q[0]; m4.elements[13] = q[1]; m4.elements[14] = q[2]; im.setMatrixAt(i, m4); if (src.instanceColor) { src.getColorAt(q[3], col); im.setColorAt(i, col); } });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
        im.name = 'forge-th-trees'; im.castShadow = src.castShadow; im.receiveShadow = true; im.frustumCulled = false; R.add(im); }); nT += L.length; }); ST.trees = nT; }
    ST.dropped = dropped; ST.lowered = low; ST.redraped = rd; ST.ready = true;
    log('built ' + JSON.stringify({dropped, low, rd, hidden: ST.hidden, ground: ST.groundTris, water: ST.waterTris, trees: ST.trees || 0}));
  }
  W3D.spots = W3D.spots || {};
  const fly = (x, z, h, pitch, yaw, msg) => { if (!W3D.teleportTo) return setTimeout(() => fly(x, z, h, pitch, yaw, msg), 300); if (window.JFVR) { JFVR.fly = true; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ON'); }
    W3D.teleportTo(x, W3D.terrainH(x, z) + h, z, yaw); setTimeout(() => { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject) lc.pitchObject.rotation.x = pitch; }, 300); if (window.JFVR && JFVR.hud) JFVR.hud(msg); };
  W3D.spots['forge-river-town-hall'] = W3D.spots['forge-river'] = () => fly(860, 1300, 140, -0.9, 0, 'Forge River by Raynham Town Hall');
  W3D.spots['forge-river-pond'] = () => fly(600, 1640, 90, -0.75, 20, 'Forge River pond by the Park & Recreation Dept');
  (function wait(t) { const R = W3D.root;
    if (!(window.W3D_READY && R && R.getObjectByName('terrain') && R.getObjectByName('fowling-pond-water') && W3D.fpw && window.THREE)) return setTimeout(() => wait(t + 1), 400);
    if (!W3D.xwater && t < 150) return setTimeout(() => wait(t + 1), 400);
    load().then(() => { try { build(); } catch (e) { log('build failed ' + (e && e.stack || e)); } }).catch(e => log('load failed ' + e));
  })(0);
})();
