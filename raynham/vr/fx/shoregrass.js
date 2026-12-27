/* Old sandy shore -> grass meadow with lowbush blueberries (the owner, Mon Nov 30 2026: "grass this in with some blueberry bushes,
   remove the old sandy shore area"). The strip south of the palace gardens between the ring road (lake side) and King Philip
   Street (woods side) still showed the pre-restoration pond's sand beach and bare bed. This drapes one merged grass surface over
   that strip only (ragged, dithered edges; it never reaches the ring road, King Philip Street, the lake or the water edge) and
   scatters colonies of lowbush blueberry (low leafy clumps + small dusty-blue berries), two InstancedMeshes, hidden beyond 450 m.
   Keeps out of the palace chantier yard (x 505-690, z -95..80, +14 m). Nothing else is moved or recoloured. Loads after lakeextent.js; waits for W3D.lakeRoad. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const Z0 = -372, Z1 = 8, X0 = 430, X1 = 612;          /* bounding box of the strip (world x / z) */
  const KP = [[460, -405], [525, -325], [572, -215], [597, -90], [602, 40]];   /* King Philip Street centreline */
  const KP_HALF = 4.6, RING_PAD = 0.9, STEP = 2;
  const kpX = z => { for (let i = 1; i < KP.length; i++) if (z <= KP[i][1]) { const [x0, z0] = KP[i - 1], [x1, z1] = KP[i]; return x0 + (x1 - x0) * (z - z0) / (z1 - z0); } return KP[KP.length - 1][0]; };
  let s = 20261130; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const st = W3D.shoreGrass = { ready: false };

  function wait(fn) { const t0 = Date.now(); (function go() {
    if (window.W3D_READY && W3D.root && W3D.lakeRoad && W3D.lakeExtent && W3D.terrainH && window.THREE) return setTimeout(fn, 1500);
    if (Date.now() - t0 > 180000) return; setTimeout(go, 300); })(); }

  function grassTex() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    g.fillStyle = '#50653a'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 40; i++) { const x = R() * N, y = R() * N, r = 10 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r);
      const c0 = R() < 0.5 ? 'rgba(62,82,40,' : 'rgba(104,116,66,'; gr.addColorStop(0, c0 + '.45)'); gr.addColorStop(1, c0 + '0)');
      g.fillStyle = gr; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
    for (let i = 0; i < 9000; i++) { const v = R(); g.fillStyle = v < 0.45 ? 'rgba(62,86,38,.65)' : v < 0.85 ? 'rgba(124,140,82,.5)' : 'rgba(150,150,96,.4)';
      g.fillRect(R() * N, R() * N, 1, 1 + R() * 3); }
    /* alpha channel: speckle 0.6..1 so a vertex-alpha ramp + alphaTest gives a ragged, natural edge */
    const im = g.getImageData(0, 0, N, N), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = 150 + (R() * 105 | 0);
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function leafTex() {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    g.fillStyle = '#3a552c'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 520; i++) { const x = R() * N, y = R() * N, a = R() * Math.PI, l = 3 + R() * 4, v = R();
      g.fillStyle = v < 0.3 ? '#2f4c24' : v < 0.65 ? '#4f7236' : v < 0.93 ? '#668a42' : '#7d6a3a';
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, l * 0.45, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    for (let i = 0; i < 70; i++) { const x = R() * N, y = R() * N; g.fillStyle = R() < 0.5 ? '#3c4f8f' : '#5566a6'; g.beginPath(); g.arc(x, y, 1.4 + R() * 0.9, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function build() {
    const LR = W3D.lakeRoad, side = LR.lakeSide, HALF = LR.halfWidth || 5.2, inLake = W3D.lakeExtent.inLake, th = W3D.terrainH;
    const F = LR.frames.filter(f => f.x > X0 - 80 && f.x < X1 + 80 && f.z > Z0 - 80 && f.z < Z1 + 80);
    /* signed distance (m) to the ring's inland edge: >0 = inland, beyond the verge */
    const ringIn = (x, z) => { let best = 1e9, bf = null; for (const f of F) { const d = (x - f.x) * (x - f.x) + (z - f.z) * (z - f.z); if (d < best) { best = d; bf = f; } }
      if (!bf) return 1e3; const along = (x - bf.x) * bf.nx + (z - bf.z) * bf.nz, d = Math.sqrt(best);
      return (along * side > 0 ? -d : d) - (HALF + RING_PAD); };
    const PL = window.FP_PALAIS; const palD = (x, z) => { if (!PL || !PL.inPoly || !PL.distEdge) return 99; return PL.inPoly(x, z) ? -1 : PL.distEdge(x, z) - 8.5; };  /* bushes stay off the palace estate (its instance cull) */
    const inside = (x, z) => Math.min(ringIn(x, z), (kpX(z) - x) - KP_HALF, z - Z0, Z1 - z, z > -40 ? 550 - x : 99, Math.max(576 - x, x - 802, 284 - z, z - 520), inLake(x, z) ? -5 : 5);  /* last-but-one: stay out of the palace building yard (chantier) and its 14 m lift */
    /* ---- grass surface ---- */
    const nx = Math.round((X1 - X0) / STEP) + 1, nz = Math.round((Z1 - Z0) / STEP) + 1, D = new Float32Array(nx * nz);
    const pos = [], uv = [], col = [], idx = [], vid = new Int32Array(nx * nz).fill(-1);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = inside(X0 + i * STEP, Z0 + j * STEP);
    const V = (i, j) => { const k = j * nx + i; if (vid[k] >= 0) return vid[k]; const x = X0 + i * STEP, z = Z0 + j * STEP, t = th(x, z);
      pos.push(x, (isFinite(t) ? t : 16.6) + 0.16, z); uv.push(x / 7, z / 7); const a = Math.max(0, Math.min(1, 0.62 + D[k] / 2.6));
      const v = 0.86 + 0.12 * Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.06); col.push(v, v, v * 0.97, a); return (vid[k] = pos.length / 3 - 1); };
    let cells = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const d = Math.max(D[j * nx + i], D[j * nx + i + 1], D[(j + 1) * nx + i], D[(j + 1) * nx + i + 1]); if (d < -0.6) continue;
      const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), e = V(i + 1, j + 1); idx.push(a, c, b, b, c, e); cells++; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
    const gm = new THREE.MeshLambertMaterial({ map: grassTex(), vertexColors: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    gm.name = 'shore-grass-meadow';
    const grp = new THREE.Group(); grp.name = 'shore-meadow';
    const mesh = new THREE.Mesh(geo, gm); mesh.name = 'shore-meadow-surface'; mesh.receiveShadow = true; mesh.renderOrder = 0; grp.add(mesh);
    W3D.root.add(grp); st.cells = cells;
    /* ---- lowbush blueberry colonies ---- */
    const obst = []; const bb = new THREE.Box3(), RB = new THREE.Box3(new THREE.Vector3(X0 - 5, -10, Z0 - 5), new THREE.Vector3(X1 + 5, 200, Z1 + 5));
    W3D.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.visible === false || o === mesh) return;
      if (/^(terrain|ring-mid|ring-far|fowling-pond-restored|lake-ring|lake-shore-strip)$/.test(o.name || '')) return;
      try { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); } catch (e) { return; }
      const sz = bb.getSize(new THREE.Vector3()); if (sz.x > 1500 || sz.z > 1500) return; if (bb.intersectsBox(RB)) obst.push(o); });
    const rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), o3 = new THREE.Vector3();
    const blocked = (x, z, t) => { for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) { o3.set(x + dx, t + 40, z + dz); rc.set(o3, dn); rc.far = 45;
      let hit = null; for (const o of obst) { let h; try { h = rc.intersectObject(o, false); } catch (e) { continue; } if (h.length && (!hit || h[0].distance < hit.distance)) hit = h[0]; }
      if (hit && hit.point.y > t + 0.12) return true; } return false; };
    const clumps = []; const NCOL = LITE ? 28 : 52;
    let tries = 0;
    while (clumps.length < (LITE ? 220 : 420) && tries++ < 5000) {
      const cx = X0 + R() * (X1 - X0), cz = Z0 + R() * (Z1 - Z0); if (inside(cx, cz) < 3.5 || palD(cx, cz) < 1) continue;
      const n = 4 + (R() * 9 | 0), rad = 1.6 + R() * 3.2;
      for (let k = 0; k < n; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (inside(x, z) < 2.4 || palD(x, z) < 0.5) continue; const t = th(x, z); if (!isFinite(t) || blocked(x, z, t)) continue;
        const sc = 0.9 + R() * 0.7; clumps.push([x, t + 0.12, z, sc * (1.0 + R() * 0.5), sc * (0.6 + R() * 0.3), sc * (0.9 + R() * 0.5), R() * 6.283, R()]); }
      if (clumps.length > NCOL * 9) break;
    }
    const lg = new THREE.IcosahedronGeometry(0.62, 1); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i);
      const j = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getZ(i) * 7.3)); p.setXYZ(i, p.getX(i) * j, Math.max(y, -0.15) * j, p.getZ(i) * j); } lg.translate(0, 0.18, 0); lg.computeVertexNormals(); }
    const lm = new THREE.MeshLambertMaterial({ map: leafTex(), flatShading: true }); lm.name = 'shore-blueberry-leaves';
    const leaves = new THREE.InstancedMesh(lg, lm, clumps.length); leaves.name = 'shore-vaccinium-leaves';
    const BPC = LITE ? 8 : 16, berG = new THREE.IcosahedronGeometry(0.05, 0);
    const bm = new THREE.MeshLambertMaterial({ color: 0xffffff }); bm.name = 'shore-blueberries';
    const berries = new THREE.InstancedMesh(berG, bm, clumps.length * BPC); berries.name = 'shore-vaccinium-berries';
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    const LEAF = ['#c9d2bc', '#bcc8ae', '#d2cdb6', '#b4c0a6'], BER = ['#34468a', '#3f528f', '#4a5c9c', '#2c3a72', '#56689f'];
    let bi = 0;
    clumps.forEach((k, n) => { const [x, t, z, sx, sy, sz, yaw, r] = k;
      m4.compose(p.set(x, t - 0.04, z), q.setFromEuler(e.set(0, yaw, 0)), sc.set(sx, sy, sz)); leaves.setMatrixAt(n, m4); leaves.setColorAt(n, c.set(LEAF[(r * LEAF.length) | 0]));
      for (let b = 0; b < BPC; b++) { const a = R() * 6.283, rr = 0.2 + R() * 0.65, bx = Math.cos(a) * rr * 0.62 * sx, bz = Math.sin(a) * rr * 0.62 * sz;
        const by = (0.18 + 0.62 * Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.95) * sy;
        const cy = Math.cos(yaw), sy2 = Math.sin(yaw);
        m4.compose(p.set(x + bx * cy + bz * sy2, t - 0.04 + by + 0.02, z - bx * sy2 + bz * cy), q.identity(), sc.setScalar(0.8 + R() * 0.5));
        berries.setMatrixAt(bi, m4); berries.setColorAt(bi, c.set(BER[(R() * BER.length) | 0])); bi++; } });
    berries.count = bi; leaves.instanceMatrix.needsUpdate = berries.instanceMatrix.needsUpdate = true;
    [leaves, berries].forEach(m => { m.computeBoundingSphere && m.computeBoundingSphere(); m.receiveShadow = true; });
    const bush = new THREE.Group(); bush.name = 'shore-vaccinium'; bush.add(leaves, berries); grp.add(bush);
    /* distance cull (Quest): bushes only within 450 m of the camera */
    const cam = () => { const s = document.querySelector('a-scene'); return s && s.camera; }, cw = new THREE.Vector3();
    setInterval(() => { const k = cam(); if (!k) return; k.getWorldPosition(cw); const dx = cw.x - 520, dz = cw.z - (Z0 + Z1) / 2; bush.visible = dx * dx + dz * dz < 450 * 450; }, 500);
    st.leaves = leaves; Object.assign(st, { list: clumps.slice(0, 40).map(k => [+k[0].toFixed(1), +k[1].toFixed(2), +k[2].toFixed(1)]), ready: true, clumps: clumps.length, berries: bi, obstacles: obst.length, verts: pos.length / 3, tris: idx.length / 3, inside: inside });
    console.log('shoregrass ready ' + JSON.stringify({ cells: cells, clumps: clumps.length, berries: bi }));
  }
  wait(() => { try { build(); } catch (e) { st.error = String(e); console.warn('shoregrass error', e); } });
})();
