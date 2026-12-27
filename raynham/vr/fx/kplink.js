/* King Philip Street links to the lake ring road (Nov 30 2026).
   1. NE: a new short two-lane road from the ring road on the east side of the King's Pond arm east to the
      North Main Street / Arnold Drive corner, so the street there joins the ring.
   2. South: a small stone arch bridge plus a short road from the ring road on the east shore, over the low
      hollow beside the ring, east to King Philip Street (z ~ -128).
   Same cross-section and texture as the ring road (reuses its material). Everything else is unchanged:
   the original King Philip Street, the ring road, rivers, pond water and shore are not edited.
   Lean: two ribbons (~300 tris), one stone bridge body + parapets (~600 tris). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const WATER = 16.5, ASPH = 3.7, SHLD = 4.5, HALF = 5.2;
  /* centrelines: [x, z] from the ring (first point, at the ring's asphalt edge) to the street (last point) */
  const LINKS = [
    { name: 'kp-link-ne', pts: [[1269.6, -571.9], [1300, -572.6], [1340, -573.4], [1370, -573.8], [1397.4, -574.0]], endCut: 2 },
    { name: 'kp-link-bridge', pts: [[435.8, -128.3], [448, -128.3], [474, -128.3], [520, -128.3], [560, -128.3], [587.0, -128.3]], endCut: 2,
      bridge: { x0: 436.3, x1: 474.0, a0: 437.4, a1: 459.4, spring: 13.8, crown: 17.1, top: 18.15 } }
  ];
  /* houses never built on the new roads (home3d skips centroids inside keepOut circles) */
  (function keepOut() {
    const K = [];
    LINKS.forEach(L => { for (let i = 0; i < L.pts.length - 1; i++) { const a = L.pts[i], b = L.pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
      for (let k = 0; k <= n; k++) K.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, r: 8, name: 'the King Philip St link' }); } });
    W3D.keepOut = (W3D.keepOut || []).concat(K);
  })();

  function ringMesh() { let m = null; if (W3D.root) W3D.root.traverse(o => { if (!m && o.isMesh && o.name === 'lake-ring') m = o; }); return m; }
  function wait(fn) {
    const t0 = Date.now();
    (function go() {
      if (window.W3D_READY && W3D.root && W3D.terrainH && W3D.lakeRoad && ringMesh()) return fn();
      if (Date.now() - t0 > 180000) return;
      setTimeout(go, 400);
    })();
  }
  const th = (x, z) => { const t = W3D.terrainH(x, z); return isFinite(t) ? t : WATER + 1; };

  /* ring road surface height next to the link start (read off the ring mesh itself) */
  function ringY(x, z) {
    const a = ringMesh().geometry.attributes.position.array; let best = 1e9, y = null;
    for (let i = 0; i < a.length; i += 3) { const d = (a[i] - x) ** 2 + (a[i + 2] - z) ** 2; if (d < best) { best = d; y = a[i + 1]; } }
    return y;
  }

  function stations(pts, step) {
    const S = []; let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
      for (let k = (i ? 1 : 0); k <= n; k++) { const t = k / n; S.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, s: s + L * t }); }
      s += L;
    }
    for (let i = 0; i < S.length; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)]; let tx = q.x - p.x, tz = q.z - p.z; const l = Math.hypot(tx, tz) || 1; S[i].nx = -tz / l; S[i].nz = tx / l; }
    return S;
  }

  function deckY(B, x) {
    /* deck: ring height at the west end, a gentle hump, terrain-level at the east end */
    const t = Math.max(0, Math.min(1, (x - B.x0) / (B.x1 - B.x0)));
    const y0 = B.yW, y1 = B.yE;
    return y0 + (y1 - y0) * t + (B.top - (y0 + y1) / 2) * Math.sin(Math.PI * t);
  }

  function buildRoad(L, mat) {
    const S = stations(L.pts, 2), n = S.length, B = L.bridge;
    const y0 = ringY(L.pts[0][0], L.pts[0][1]);
    /* leave the ring at its own height and come down to the ground at no more than 4 % (an embankment where the
       ground is low beside the ring, as on the east side of the King's Pond arm) */
    const hc = S.map(p => Math.max(th(p.x, p.z), y0 - 0.18 - 0.04 * p.s));
    const h2 = hc.map((v, i) => (hc[Math.max(0, i - 1)] + 2 * v + hc[Math.min(n - 1, i + 1)]) / 4);
    if (B) { B.yW = y0; B.yE = th(B.x1, S[0].z) + 0.18; }
    const pos = [], uv = [], idx = [];
    const XS = [-HALF, -SHLD, -ASPH, 0, ASPH, SHLD, HALF];
    for (let i = 0; i < n; i++) {
      const p = S[i], onB = B && p.x >= B.x0 - 0.01 && p.x <= B.x1 + 0.01;
      const last = i >= n - L.endCut;
      for (let k = 0; k < XS.length; k++) {
        let m = XS[k];
        if (onB || last) m = Math.sign(m) * Math.min(Math.abs(m), onB ? 4.15 : ASPH);
        const x = p.x + p.nx * m, z = p.z + p.nz * m;
        let y;
        if (onB) y = deckY(B, p.x);
        else { const t = th(x, z); y = (Math.abs(XS[k]) >= HALF ? Math.max(t + 0.06, h2[i] - 0.25) : Math.max(t, h2[i])) + 0.18; if (i === 0) y = Math.max(y, y0); }
        pos.push(x, y, z); uv.push(p.s / 12, (XS[k] + HALF) / (2 * HALF));
      }
      if (i) { const a = (i - 1) * 7, b = i * 7; for (let k = 0; k < 6; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
    }
    /* grassed embankment sides wherever the road stands above the ground (verge texture column) */
    for (const sd of [-1, 1]) {
      let prev = -1;
      for (let i = 0; i < n; i++) {
        const p = S[i], onB = B && p.x >= B.x0 - 0.01 && p.x <= B.x1 + 0.01;
        const ex = p.x + p.nx * HALF * sd, ez = p.z + p.nz * HALF * sd, top = h2[i] + 0.12, drop = top - th(ex, ez);
        if (onB || drop < 0.35 || i >= n - L.endCut) { prev = -1; continue; }
        const w = HALF + 2 * drop + 0.5, bx = p.x + p.nx * w * sd, bz = p.z + p.nz * w * sd;
        const b = pos.length / 3; pos.push(ex, top, ez, bx, th(bx, bz) - 0.25, bz); uv.push(p.s / 12, 0.02, p.s / 12, 0.02);
        if (prev >= 0) idx.push(prev, b, prev + 1, prev + 1, b, b + 1);
        prev = b;
      }
    }
    L.prof = S.map((p, i) => [p.x, p.z, (B && p.x >= B.x0 - 0.01 && p.x <= B.x1 + 0.01) ? deckY(B, p.x) : Math.max(th(p.x, p.z), h2[i]) + 0.18]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = mat.clone(); m.polygonOffsetFactor = m.polygonOffsetUnits = -5; m.name = 'kp-link-road';
    const mesh = new THREE.Mesh(geo, m); mesh.name = L.name; mesh.frustumCulled = false; mesh.renderOrder = 2.1; mesh.receiveShadow = true;
    return { mesh, S };
  }

  function stoneTex() {
    const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    let s = 424242; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#6f675b'; g.fillRect(0, 0, W, H);           /* mortar */
    const rows = 5, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -40 - R() * 30;
      while (x < W) { const w = 70 + R() * 60, v = 138 + R() * 40 | 0;
        g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 16) + ')'; g.fillRect(x + 3, r * rh + 3, w - 6, rh - 6);
        for (let i = 0; i < 40; i++) { const u = v - 30 + R() * 50 | 0; g.fillStyle = 'rgba(' + u + ',' + (u - 6) + ',' + (u - 14) + ',.5)'; g.fillRect(x + 3 + R() * (w - 8), r * rh + 3 + R() * (rh - 8), 2 + R() * 4, 2 + R() * 3); }
        x += w; }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 4, 1 / 2); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function buildBridge(L) {
    const B = L.bridge, z0 = L.pts[0][1], DW = 4.65, base = 11.5, N = 16;
    const g = new THREE.Group(); g.name = 'kp-stone-bridge';
    const mat = new THREE.MeshLambertMaterial({ map: stoneTex() }); mat.name = 'kp-bridge-stone';
    /* body: elevation shape (x along the bridge, y up) with one segmental arch, extruded across the deck width */
    const sh = new THREE.Shape(); sh.moveTo(B.x0, base); sh.lineTo(B.x1, base);
    for (let k = N; k >= 0; k--) { const x = B.x0 + (B.x1 - B.x0) * k / N; sh.lineTo(x, deckY(B, x) - 0.06); }
    sh.lineTo(B.x0, base);
    const cx = (B.a0 + B.a1) / 2, hs = (B.a1 - B.a0) / 2, rise = B.crown - B.spring, R = (hs * hs + rise * rise) / (2 * rise), cy = B.crown - R;
    const hole = new THREE.Path(); hole.moveTo(B.a0, base + 0.6);
    const ang0 = Math.atan2(B.spring - cy, -hs), ang1 = Math.atan2(B.spring - cy, hs);
    for (let k = 0; k <= 18; k++) { const a = ang0 + (ang1 - ang0) * k / 18; hole.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
    hole.lineTo(B.a1, base + 0.6); hole.lineTo(B.a0, base + 0.6); sh.holes.push(hole);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2 * DW, bevelEnabled: false, curveSegments: 4 }), mat);
    body.position.z = z0 - DW; body.name = 'kp-bridge-body'; g.add(body);
    /* voussoir ring: slightly proud band around the arch on both faces */
    const vs = new THREE.Shape(), Rv = R + 0.75;
    for (let k = 0; k <= 18; k++) { const a = ang0 + (ang1 - ang0) * k / 18; const p = [cx + Rv * Math.cos(a), cy + Rv * Math.sin(a)]; k ? vs.lineTo(p[0], p[1]) : vs.moveTo(p[0], p[1]); }
    for (let k = 18; k >= 0; k--) { const a = ang0 + (ang1 - ang0) * k / 18; vs.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
    const vmat = mat.clone(); vmat.color = new THREE.Color(0xd8d0c0);
    [z0 - DW - 0.12, z0 + DW].forEach(zz => { const v = new THREE.Mesh(new THREE.ExtrudeGeometry(vs, { depth: 0.12, bevelEnabled: false }), vmat); v.position.z = zz; g.add(v); });
    /* parapets: 0.45 m thick, 0.95 m above the deck, along both edges */
    const ps = new THREE.Shape(); ps.moveTo(B.x0, deckY(B, B.x0) - 0.1);
    for (let k = 0; k <= N; k++) { const x = B.x0 + (B.x1 - B.x0) * k / N; ps.lineTo(x, deckY(B, x) - 0.1); }
    for (let k = N; k >= 0; k--) { const x = B.x0 + (B.x1 - B.x0) * k / N; ps.lineTo(x, deckY(B, x) + 0.95); }
    [z0 - DW, z0 + DW - 0.45].forEach(zz => { const p = new THREE.Mesh(new THREE.ExtrudeGeometry(ps, { depth: 0.45, bevelEnabled: false }), mat); p.position.z = zz; g.add(p); });
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    /* walk on the deck (and never fall into the arch from above) */
    W3D.gHooks = W3D.gHooks || [];
    W3D.gHooks.push((x, z, y, gnd) => {
      if (x < B.x0 || x > B.x1 || Math.abs(z - z0) > DW) return null;
      const d = deckY(B, x); return (y >= d - 1.6) ? Math.max(gnd, d) : null;
    });
    return g;
  }

  function segDist(x, z, S) {
    /* Dec 6 2026 (load speed: this ran for every tree / grass instance against every road station, ~2 s): bounding-box reject first */
    let bb = S.__bb; if (!bb) { bb = S.__bb = [1e9, -1e9, 1e9, -1e9]; for (const p of S) { if (p.x < bb[0]) bb[0] = p.x; if (p.x > bb[1]) bb[1] = p.x; if (p.z < bb[2]) bb[2] = p.z; if (p.z > bb[3]) bb[3] = p.z; } const pad = HALF + 4; bb[0] -= pad; bb[1] += pad; bb[2] -= pad; bb[3] += pad; }
    if (x < bb[0] || x > bb[1] || z < bb[2] || z > bb[3]) return 1e9;
    let best = 1e9;
    for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)); best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz)); }
    return best;
  }
  function cull(all) {
    let removed = 0;
    W3D.root.traverse(o => {
      if (!o.isInstancedMesh) return;
      const nm = (o.name || '') + ' ' + ((o.parent && o.parent.name) || '');
      if (!/tree|grass|cover|plant|shrub|bush|aster|fern|reed|weed|rock|boulder|bollard|lantern/i.test(nm) && o.count < 100) return;
      const e = o.instanceMatrix.array; let ch = false;
      for (let i = 0; i < o.count; i++) {
        const off = i * 16; if (e[off] === 0 && e[off + 5] === 0) continue;
        const x = e[off + 12], z = e[off + 14]; let hit = false;
        for (const S of all) if (segDist(x, z, S) < HALF + 1.5) { hit = true; break; }
        if (!hit) continue;
        e[off] = e[off + 1] = e[off + 2] = e[off + 4] = e[off + 5] = e[off + 6] = e[off + 8] = e[off + 9] = e[off + 10] = 0; ch = true; removed++;
      }
      if (ch) o.instanceMatrix.needsUpdate = true;
    });
    return removed;
  }
  function clipHouses(all, tries) {
    const H = W3D.home3d;
    if (!H || !H.ready) { if ((tries || 0) < 120) setTimeout(() => clipHouses(all, (tries || 0) + 1), 1000); return; }
    if (H._kpLinkClipped) return; H._kpLinkClipped = 1; let n = 0;
    H.tiles.forEach(m => { const p = m.geometry.attributes.position, a = p.array; let ch = false;
      for (let i = 0; i < a.length; i += 9) { const cx = (a[i] + a[i + 3] + a[i + 6]) / 3, cz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3;
        for (const S of all) if (segDist(cx, cz, S) < HALF + 2) { for (let k = 0; k < 9; k++) a[i + k] = a[i + (k % 3)]; ch = true; n++; break; } }
      if (ch) p.needsUpdate = true; });
    if (W3D.kpLink) W3D.kpLink.housesFlattened = n;
  }

  function build() {
    const mat = ringMesh().material, g = new THREE.Group(); g.name = 'kp-links'; const all = [];
    LINKS.forEach(L => { const r = buildRoad(L, mat); g.add(r.mesh); all.push(r.S); if (L.bridge) g.add(buildBridge(L)); });
    W3D.root.add(g);
    /* walk on the link roads where they stand above the ground (embankment, bridge approaches) */
    W3D.gHooks = W3D.gHooks || [];
    W3D.gHooks.push((x, z, y, gnd) => {
      if (x < 430 || x > 1405 || !((z > -585 && z < -560) || (z > -140 && z < -115))) return null;
      for (const L of LINKS) { const P = L.prof; if (!P) continue;
        for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9;
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) > HALF) continue;
          const ry = a[2] + (b[2] - a[2]) * t; if (ry > gnd && y >= ry - 1.6) return ry; } }
      return null;
    });
    W3D.kpLink = { links: LINKS.map(L => L.name), culled: cull(all) };
    setTimeout(() => { W3D.kpLink.culled2 = cull(all); }, 8000);
    clipHouses(all);
    W3D.spots = W3D.spots || {};
    const go = (x, z, yaw) => () => { if (W3D.teleportTo) W3D.teleportTo(x, W3D.groundAt(x, z, 1e4), z, yaw); };
    W3D.spots['kp-bridge'] = go(500, -122, 90);
    W3D.spots['kp-link'] = go(1330, -566, 90);
  }
  wait(build);
})();
