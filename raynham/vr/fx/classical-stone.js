/* Raynham classical stone exteriors (Dec 2 2026, the owner: "those two white buildings ... make them fit my classical architecture style of stone").
   Re-dresses the outsides of the Art Gallery (gallery.js), the Raynham Art Museum (gallerywings.js) and the Keys to Raynham
   pavilion (open-heritage.js) in warm carved limestone: ashlar walls, rusticated base and plinth, pilasters with capitals, architrave /
   frieze / projecting cornice and parapet, stone-framed windows with sills, keystones and hoods, fluted columns and pediments over the
   main entrances. Interiors, paintings, labels, exhibition boards, the relief table and every doorway are untouched: everything here
   sits OUTSIDE the old outer walls (it encloses the old white trim with >= 5 cm clearance, no coplanar faces with the old shells).
   Quest hygiene: two opaque merged meshes per building (ashlar + carved trim), 1024 px mipmapped canvas textures (512 in lite mode),
   transparent:false, depthWrite:true, FrontSide. Debug: FP_CLASSICAL.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const STATS = {}; let DONE = 0, TEX = null;

  /* ---------- textures ---------- */
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function weather(x, N, r, n) {
    for (let i = 0; i < n; i++) { const px = r() * N, py = r() * N, rad = (0.04 + r() * 0.12) * N, a = 0.025 + r() * 0.04, dark = r() < 0.55;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
        g.addColorStop(0, dark ? 'rgba(110,88,58,' + a + ')' : 'rgba(255,250,236,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px + ox - rad, py + oy - rad, rad * 2, rad * 2); } }
  }
  function speckle(x, N, r, n) { for (let i = 0; i < n; i++) { const d = r() < 0.6; x.fillStyle = d ? 'rgba(92,74,50,' + (0.05 + r() * 0.12) + ')' : 'rgba(255,252,240,' + (0.05 + r() * 0.12) + ')'; const s = 1 + (r() * 2 | 0) * (N / 1024); x.fillRect(r() * N, r() * N, s, s); } }
  function ashlarCanvas(N) {          // N px = 3.6 m, 8 courses of 0.45 m, staggered blocks 0.85-1.5 m, fine mortar joints
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(7), ch = N / 8, J = Math.max(1.5, N / 420);
    x.fillStyle = 'rgb(214,198,166)'; x.fillRect(0, 0, N, N);
    for (let row = 0; row < 8; row++) {
      const y = row * ch, widths = []; let acc = 0; while (acc < N * 0.999) { const w = (0.85 + r() * 0.65) / 3.6 * N; widths.push(w); acc += w; }
      const k = N / acc; let xx = r() * N;
      widths.forEach(w0 => { const w = w0 * k, t = 0.93 + r() * 0.12, warm = r() * 8 - 4;
        const col = [214 * t + warm, 198 * t, 166 * t - warm].map(v => Math.max(0, Math.min(255, v | 0)));
        const draw = ox => { x.fillStyle = 'rgb(' + col.join(',') + ')'; x.fillRect(ox, y, w, ch);
          const g = x.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, 'rgba(255,248,230,0.10)'); g.addColorStop(1, 'rgba(90,70,40,0.07)'); x.fillStyle = g; x.fillRect(ox, y, w, ch);
          x.fillStyle = 'rgba(105,86,60,0.55)'; x.fillRect(ox, y, J, ch); x.fillStyle = 'rgba(255,250,236,0.22)'; x.fillRect(ox + J, y, J * 0.6, ch); };
        draw(xx); if (xx + w > N) draw(xx - N); xx += w; if (xx >= N) xx -= N; });
      x.fillStyle = 'rgba(105,86,60,0.6)'; x.fillRect(0, y, N, J * 1.2); x.fillStyle = 'rgba(255,250,236,0.25)'; x.fillRect(0, y + J * 1.2, N, J * 0.7);
    }
    weather(x, N, r, 26); speckle(x, N, r, (9000 * (N / 1024) * (N / 1024)) | 0); return c;
  }
  function smoothCanvas(N) {          // N px = 2 m of fine-grained carved limestone (columns, cornices, frames)
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(19);
    x.fillStyle = 'rgb(228,215,189)'; x.fillRect(0, 0, N, N); weather(x, N, r, 18); speckle(x, N, r, (5000 * (N / 512) * (N / 512)) | 0); return c;
  }
  function textures(T) {
    if (TEX) return TEX;
    const mk = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = LITE ? 2 : 4; return t; };
    const opt = map => ({map, vertexColors: true, transparent: false, depthWrite: true, depthTest: true, side: T.FrontSide});
    TEX = {ashlar: new T.MeshBasicMaterial(opt(mk(ashlarCanvas(LITE ? 512 : 1024)))), smooth: new T.MeshBasicMaterial(opt(mk(smoothCanvas(LITE ? 256 : 512))))};
    TEX.ashlar.name = 'classical-ashlar'; TEX.smooth.name = 'classical-smooth'; return TEX;
  }

  /* ---------- merged kit: baked face shading + planar stone UVs from position (identical texels on any touching faces) ---------- */
  function kit(T, scale) {
    const parts = [];
    const add = (geo, color, M) => { let g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose(); if (M) g.applyMatrix4(M); parts.push([g, new T.Color(color)]); };
    function build() {
      let n = 0; parts.forEach(([p]) => { n += p.attributes.position.count; }); if (!n) return null;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      const SX = -0.6, SZ = 0.8;     // sun from the south-west (warm side light), baked so day, night and headset look the same
      parts.forEach(([p, c]) => { const P = p.attributes.position.array, N = p.attributes.normal.array, cnt = p.attributes.position.count; pos.set(P, o * 3); nor.set(N, o * 3);
        for (let i = 0; i < cnt; i++) { const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
          let k; if (ny > 0.7) k = 1.0; else if (ny < -0.7) k = 0.68; else { const h = Math.hypot(nx, nz) || 1; k = 0.83 + 0.15 * (nx * SX + nz * SZ) / h; if (ny > 0.2) k = k * 0.7 + 0.3; }
          col[(o + i) * 3] = c.r * k; col[(o + i) * 3 + 1] = c.g * k; col[(o + i) * 3 + 2] = c.b * k;
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let a, b;
          if (ay >= ax && ay >= az) { a = x; b = z; } else if (ax >= az) { a = z; b = y; } else { a = x; b = y; }
          uv[(o + i) * 2] = a * scale; uv[(o + i) * 2 + 1] = b * scale; }
        o += cnt; p.dispose(); });
      parts.length = 0; const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.computeBoundingSphere(); return g;
    }
    return {add, build, count: () => parts.length};
  }

  const C = {CLAD: 0xffffff, RUST: 0xe9dfcc, PLINTH: 0xdcd0b8, TRIM: 0xfffaf0, CORN: 0xfff4e4, FRIEZE: 0xf6ecda, GLASS: 0x2e3a44, ROOF: 0x9a9184, SOFFIT: 0xece0c8};

  /* a facade: face-local frame x = t (along the wall), y = up, z = n (outward, n = 0 on the OLD outer wall face) */
  function Face(T, ry, c, sgn) { const M = new T.Matrix4().makeRotationY(ry); const out = new T.Vector3(0, 0, 1).applyMatrix4(M); M.setPosition(out.x * c, 0, out.z * c); return {M, sgn, ry}; }

  function Builder(T, grp, GY) {
    const A = kit(T, 1 / 3.6), S = kit(T, 1 / 2.0), walls = [], floors = [];
    const v = new T.Vector3();
    function fbox(K, F, a0, a1, y0, y1, n0, n1, col) {      // along-coords a0..a1 (u or v), converted to t by the face's sign
      const t0 = Math.min(a0 * F.sgn, a1 * F.sgn), t1 = Math.max(a0 * F.sgn, a1 * F.sgn); if (t1 - t0 < 0.005 || y1 - y0 < 0.005 || n1 - n0 < 0.005) return;
      const g = new T.BoxGeometry(t1 - t0, y1 - y0, n1 - n0); g.translate((t0 + t1) / 2, (y0 + y1) / 2, (n0 + n1) / 2); K.add(g, col, F.M);
    }
    function fwall(F, a0, a1, n0, n1, h) {                  // collision box (world) for a face-local slab
      const t0 = Math.min(a0 * F.sgn, a1 * F.sgn), t1 = Math.max(a0 * F.sgn, a1 * F.sgn); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const t of [t0, t1]) for (const n of [n0, n1]) { v.set(t, 0, n).applyMatrix4(F.M); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
      walls.push({x0: grp.position.x + x0, x1: grp.position.x + x1, z0: grp.position.z + z0, z1: grp.position.z + z1, y0: GY, y1: GY + h});
    }
    function fshape(K, F, ac, pts, holes, n0, n1, col) {     // extruded outline in (t, y), centred on along-coord ac
      const sh = new T.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
      (holes || []).forEach(hp => { const h = new T.Path(); hp.forEach((p, i) => i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1])); sh.holes.push(h); });
      const g = new T.ExtrudeGeometry(sh, {depth: n1 - n0, bevelEnabled: false, curveSegments: 1}); g.translate(ac * F.sgn, 0, n0); K.add(g, col, F.M);
    }
    function lbox(K, x0, x1, y0, y1, z0, z1, col) { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); K.add(g, col); }
    function lcyl(K, rt, rb, y0, y1, x, z, seg, col) { const g = new T.CylinderGeometry(rt, rb, y1 - y0, seg); g.translate(x, (y0 + y1) / 2, z); K.add(g, col); }
    function fluted(rb, rt, y0, y1, x, z, flutes) {
      const seg = flutes * 2, g = new T.CylinderGeometry(rt, rb, y1 - y0, seg, 1, true), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) if ((i % (seg + 1)) % 2) { P.setX(i, P.getX(i) * 0.92); P.setZ(i, P.getZ(i) * 0.92); }
      const n = g.toNonIndexed(); g.dispose(); n.computeVertexNormals(); n.translate(x, (y0 + y1) / 2, z); S.add(n, C.CLAD);
    }
    /* classical column (Roman Doric): square plinth, two torus rings, fluted tapering shaft, astragal, echinus, abacus */
    function column(x, z, y0, top, rb, rt) {
      const pl = rb + 0.14; lbox(S, x - pl, x + pl, y0, y0 + 0.36, z - pl, z + pl, C.TRIM);
      lcyl(S, rb + 0.08, rb + 0.12, y0 + 0.36, y0 + 0.50, x, z, 24, C.TRIM); lcyl(S, rb + 0.03, rb + 0.06, y0 + 0.50, y0 + 0.60, x, z, 24, C.TRIM);
      fluted(rb, rt, y0 + 0.58, top - 0.60, x, z, 20);
      lcyl(S, rt + 0.05, rt + 0.05, top - 0.62, top - 0.54, x, z, 24, C.TRIM); lcyl(S, rt + 0.22, rt + 0.02, top - 0.54, top - 0.28, x, z, 24, C.TRIM);
      const ab = rt + 0.30; lbox(S, x - ab, x + ab, top - 0.28, top, z - ab, z + ab, C.CORN);
      walls.push({x0: grp.position.x + x - pl, x1: grp.position.x + x + pl, z0: grp.position.z + z - pl, z1: grp.position.z + z + pl, y0: GY, y1: GY + top});
    }
    /* full temple front: pediment over an entablature (frieze kept clear for a sign) */
    function pediment(F, ac, half, base, h, n0, nT, nR, col) {
      fshape(S, F, ac, [[-half, base], [half, base], [0, base + h]], null, n0, nT, col || C.FRIEZE);                       // tympanum
      const th = 0.40, slope = h / half, cosA = 1 / Math.sqrt(1 + slope * slope), up = th / cosA, R = half + 0.45, yR = base + h * (1 - R / half) + up;
      const hh = half - 0.2, hb = base + 0.02, ha = base + h - 0.07;    // hole sits just inside the tympanum line, so the frame overlaps it (no shared faces)
      fshape(S, F, ac, [[-R, base - 0.06], [R, base - 0.06], [R, yR], [0, base + h + up], [-R, yR]], [[[-hh, hb], [hh, hb], [0, ha]]], n0, nR, C.CORN);   // raking cornice
    }
    /* one facade: cladding, rusticated base, water table, pilasters, windows, doors, entablature bands, plinth skin */
    function facade(F, o) {
      const Cn = o.Cn, a0 = o.a0, a1 = o.a1, ext = (n, own) => own ? n : 0;
      const doors = o.doors || [], skips = o.skip || [];
      const inGap = (a, b, list) => list.some(g => a >= g[0] - 1e-6 && b <= g[1] + 1e-6);
      const split = (lo, hi, cuts) => { const pts = [lo, hi]; cuts.forEach(g => { if (g[0] > lo && g[0] < hi) pts.push(g[0]); if (g[1] > lo && g[1] < hi) pts.push(g[1]); }); pts.sort((p, q) => p - q); const out = []; for (let i = 0; i < pts.length - 1; i++) if (pts[i + 1] - pts[i] > 0.01) out.push([pts[i], pts[i + 1]]); return out; };
      const L = n => a0 - ext(n, o.own0), R = n => a1 + ext(n, o.own1);
      const dg = doors.map(d => [d.a0, d.a1]);
      // cladding
      split(L(Cn), R(Cn), dg.concat(skips)).forEach(([p, q]) => { const door = doors.find(d => p >= d.a0 - 1e-6 && q <= d.a1 + 1e-6), sk = inGap(p, q, skips);
        fbox(A, F, p, q, door ? door.h : 0, sk ? o.skipTop : o.top, -0.02, Cn, C.CLAD); if (!door) fwall(F, p, q, -0.02, Cn + 0.12, sk ? o.skipTop : o.top); });
      // rusticated base: two courses of channelled blocks
      const rb = o.rust || [[0.05, 0.52], [0.58, 1.05]], wt = o.water || [1.05, 1.18];
      rb.forEach(([y0, y1], ci) => split(L(Cn + 0.12), R(Cn + 0.12), dg).forEach(([p, q]) => { if (inGap(p, q, dg)) return; const len = q - p, nb = Math.max(1, Math.round(len / 1.5)), bl = len / nb, off = ci % 2 ? bl / 2 : 0;
        const cuts = [p]; for (let s = p + (off || bl); s < q - 0.2; s += bl) cuts.push(s); cuts.push(q);
        for (let i = 0; i < cuts.length - 1; i++) fbox(A, F, cuts[i] + (i ? 0.03 : 0), cuts[i + 1] - (i < cuts.length - 2 ? 0.03 : 0), y0, y1, -0.02, Cn + 0.12, C.RUST); }));
      split(L(Cn + 0.2), R(Cn + 0.2), dg).forEach(([p, q]) => { if (!inGap(p, q, dg)) fbox(S, F, p, q, wt[0], wt[1], -0.02, Cn + 0.2, C.TRIM); });
      // plinth skin over the old plinth
      if (o.plinth) { const P = o.plinth; split(L(P.out), R(P.out), dg).forEach(([p, q]) => { if (!inGap(p, q, dg)) fbox(A, F, p, q, P.y0, P.top, Cn - 0.04, P.out, C.PLINTH); }); }
      // pilasters
      const capTop = o.capTop, capY = capTop - 0.34;
      (o.pil || []).forEach(p => { fbox(A, F, p - 0.36, p + 0.36, wt[1] - 0.02, capY, Cn - 0.02, Cn + 0.16, C.CLAD);
        fbox(S, F, p - 0.44, p + 0.44, wt[1] - 0.02, wt[1] + 0.24, Cn - 0.02, Cn + 0.22, C.TRIM);
        fbox(S, F, p - 0.40, p + 0.40, capY - 0.08, capY, Cn - 0.02, Cn + 0.19, C.TRIM);
        fbox(S, F, p - 0.47, p + 0.47, capY, capTop + 0.02, Cn - 0.02, Cn + 0.24, C.CORN); });
      // windows: dark glass, carved frame, sill, keystone, cornice hood (optional pediment hood)
      (o.win || []).forEach(w => { const hw = w.w / 2, y0 = w.y0, y1 = w.y1, fw = 0.2;
        fbox(S, F, w.a - hw, w.a + hw, y0, y1, Cn - 0.04, Cn + 0.04, C.GLASS);
        fbox(S, F, w.a - hw - fw, w.a - hw, y0 - fw, y1 + fw, Cn - 0.02, Cn + 0.14, C.TRIM); fbox(S, F, w.a + hw, w.a + hw + fw, y0 - fw, y1 + fw, Cn - 0.02, Cn + 0.14, C.TRIM);
        fbox(S, F, w.a - hw, w.a + hw, y0 - fw, y0, Cn - 0.02, Cn + 0.14, C.TRIM); fbox(S, F, w.a - hw, w.a + hw, y1, y1 + fw, Cn - 0.02, Cn + 0.14, C.TRIM);
        fbox(S, F, w.a - hw - 0.4, w.a + hw + 0.4, y0 - fw - 0.14, y0 - fw, Cn - 0.02, Cn + 0.22, C.CORN);
        fbox(S, F, w.a - 0.16, w.a + 0.16, y1 - 0.08, y1 + 0.25, Cn - 0.02, Cn + 0.18, C.CORN);
        fbox(S, F, w.a - hw - 0.45, w.a + hw + 0.45, y1 + 0.22, y1 + 0.40, Cn - 0.02, Cn + 0.26, C.CORN);
        if (w.ped) fshape(S, F, w.a, [[-(hw + 0.45), y1 + 0.40], [hw + 0.45, y1 + 0.40], [0, y1 + 0.40 + w.ped]], null, Cn - 0.02, Cn + 0.22, C.CORN); });
      // doors: carved surround (jambs stand 3 cm into the opening so no face lines up with the cladding ends), head, hood, pediment
      doors.forEach(d => { const hd = d.head || 0.48;
        fbox(S, F, d.a0 - 0.55, d.a0 + 0.03, 0, d.h + hd, Cn - 0.02, Cn + 0.16, C.TRIM); fbox(S, F, d.a1 - 0.03, d.a1 + 0.55, 0, d.h + hd, Cn - 0.02, Cn + 0.16, C.TRIM);
        fbox(S, F, d.a0 - 0.55, d.a1 + 0.55, d.h, d.h + hd, Cn - 0.02, Cn + 0.16, C.TRIM);
        if (d.hood) { fbox(S, F, d.a0 - 0.9, d.a1 + 0.9, d.h + hd, d.h + hd + 0.18, Cn - 0.02, Cn + 0.30, C.CORN);
          if (d.ped) fshape(S, F, (d.a0 + d.a1) / 2, [[-((d.a1 - d.a0) / 2 + 0.9), d.h + hd + 0.18], [(d.a1 - d.a0) / 2 + 0.9, d.h + hd + 0.18], [0, d.h + hd + 0.18 + d.ped]], null, Cn - 0.02, Cn + 0.24, C.CORN); } });
      // entablature bands (architrave, frieze, cornice, parapet...) - skipped where a portico entablature takes over
      (o.bands || []).forEach(b => { const n0 = b.inw ? -(o.inw) : -0.02, K = b.k === 'a' ? A : S;
        split(L(b.n), R(b.n), skips).forEach(([p, q]) => { if (!inGap(p, q, skips)) fbox(K, F, p, q, b.y0, b.y1, n0, b.n, b.col || C.CORN); }); });
      // modillions (paired brackets under a deep eave cornice)
      if (o.mod) { const M = o.mod; for (let p = a0 + 0.7; p < a1 - 0.5; p += M.step) if (!inGap(p - 0.2, p + 0.2, skips)) fbox(S, F, p - 0.11, p + 0.11, M.y0, M.y1, Cn + 0.10, M.n, C.CORN); }
    }
    function finish(name) {
      const T2 = textures(T), out = []; [[A, T2.ashlar, 'ashlar'], [S, T2.smooth, 'trim']].forEach(([K, mat, nm]) => { const g = K.build(); if (!g) return; const m = new T.Mesh(g, mat); m.name = name + '-classical-' + nm; m.userData.classical = 1; grp.add(m); out.push(m); });
      const WL = W3D.walls = W3D.walls || []; walls.forEach(w => WL.push(w)); const FL = W3D.floors = W3D.floors || []; floors.forEach(f => FL.push(f));
      return {meshes: out.length, tris: out.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0), walls: walls.length};
    }
    return {A, S, fbox, fshape, lbox, column, pediment, facade, finish, walls, floors};
  }

  function moveSign(grp, x, y, nx, ny) { let n = 0; grp.children.forEach(m => { if (m.isMesh && m.geometry && m.geometry.type === 'PlaneGeometry' && Math.abs(m.position.x - x) < 0.02 && Math.abs(m.position.y - y) < 0.02 && Math.abs(m.position.z) < 0.05) { m.position.x = nx; if (ny !== undefined) m.position.y = ny; n++; } }); return n; }
  function groundSpan(T, grp, x0, x1, z0, z1) { let lo = 1e9; const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
    for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) lo = Math.min(lo, tH(grp.position.x + x, grp.position.z + z)); return lo; }

  /* ---------- 1. Art Gallery (gallery.js): CX 610, CZ -285; U -28..24, V -22..22, TK 0.4, WH 4.4; east portico to PU1 = 29.2 ---------- */
  function galleryStone(T, grp) {
    const GY = grp.position.y, B = Builder(T, grp, GY), U0 = -28, U1 = 24, V0 = -22, V1 = 22, h = 0.2, Cn = 0.32, PU1 = U1 + 5.2;
    const pb = groundSpan(T, grp, U0 - 4, U1 + 4, V0 - 4, V1 + 4) - 2.6 - GY;
    const bands = [{y0: 4.60, y1: 5.10, n: Cn + 0.22, inw: 1, col: C.TRIM}, {y0: 5.10, y1: 5.82, n: Cn + 0.16, inw: 1, k: 'a', col: C.CLAD}, {y0: 5.82, y1: 5.94, n: Cn + 0.32, inw: 1},
      {y0: 5.94, y1: 6.28, n: Cn + 0.60, inw: 1}, {y0: 6.28, y1: 6.90, n: Cn + 0.08, inw: 1, k: 'a', col: C.CLAD}, {y0: 6.90, y1: 7.02, n: Cn + 0.16, inw: 1}];
    const base = {Cn, top: 4.65, capTop: 4.60, bands, inw: 0.45, plinth: {y0: pb, top: 0.04, out: 0.52}};
    const winsU = []; for (let u = U0 + 5; u < U1 - 4; u += 6) winsU.push({a: u, w: 1.9, y0: 1.45, y1: 3.75});
    const pilU = []; for (let u = -26; u <= 22; u += 6) pilU.push(u);
    const N = Face(T, Math.PI, -(V0 - h), -1), S = Face(T, 0, V1 + h, 1), Wf = Face(T, -Math.PI / 2, -(U0 - h), 1), E = Face(T, Math.PI / 2, U1 + h, -1);
    B.facade(N, Object.assign({}, base, {a0: U0 - h, a1: U1 + h, own0: 1, own1: 1, win: winsU, pil: pilU}));
    B.facade(S, Object.assign({}, base, {a0: U0 - h, a1: U1 + h, own0: 1, own1: 1, win: winsU, pil: pilU}));
    const winsV = []; for (let v = V0 + 5; v < V1 - 3; v += 6) winsV.push({a: v, w: 1.9, y0: 1.45, y1: 3.75});
    B.facade(Wf, Object.assign({}, base, {a0: V0 - h, a1: V1 + h, win: winsV, pil: [-20, -14, -8, -2, 4, 10, 16]}));
    // front (east): portico in the middle, a window and pilasters each side, carved door surround with a pediment
    B.facade(E, Object.assign({}, base, {a0: V0 - h, a1: V1 + h, plinth: null, skip: [[-11.6, 11.6]], skipTop: 5.95, win: [{a: -17, w: 1.9, y0: 1.45, y1: 3.75}, {a: 17, w: 1.9, y0: 1.45, y1: 3.75}],
      pil: [-21, -13.2, 13.2, 21], doors: [{a0: -2.55, a1: 2.55, h: 3.40, head: 0.48, hood: 1, ped: 0.85}]}));
    // portico: six fluted columns, full-depth architrave + frieze (sign) + cornice, pediment
    for (const v of [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5]) B.column(PU1 - 0.7, v, 0, 5.95, 0.58, 0.52);
    const n0 = -0.50, nF = PU1 - (U1 + h);
    B.fbox(B.S, E, -11.8, 11.8, 5.90, 6.38, n0, nF + 0.10, C.TRIM);
    B.fbox(B.A, E, -11.7, 11.7, 6.38, 7.56, n0, nF + 0.04, C.CLAD);
    B.fbox(B.S, E, -11.95, 11.95, 7.50, 7.62, n0, nF + 0.22, C.CORN);
    B.fbox(B.S, E, -12.25, 12.25, 7.62, 7.92, n0, nF + 0.50, C.CORN);
    for (let v = -11; v <= 11.01; v += 1.1) B.fbox(B.S, E, v - 0.09, v + 0.09, 7.38, 7.52, nF, nF + 0.12, C.TRIM);   // dentils under the bed moulding
    B.pediment(E, 0, 11.8, 7.92, 3.2, -0.30, nF + 0.06, nF + 0.40);
    // stone skins on the portico floor and the two steps (each just proud of the old surface)
    B.lbox(B.A, U1 + h + Cn - 0.04, PU1 + 0.02, -0.06, 0.03, -11.25, 11.25, C.PLINTH);
    B.lbox(B.A, PU1 - 0.02, PU1 + 1.42, -0.24, -0.14, -11.05, 11.05, C.PLINTH); B.lbox(B.A, PU1 + 1.38, PU1 + 2.82, -0.41, -0.31, -11.05, 11.05, C.PLINTH);
    // leaded roof inside the parapet
    B.lbox(B.S, U0, U1, 4.62, 4.70, V0, V1, C.ROOF);
    const signs = moveSign(grp, PU1 + 0.03, 6.65, U1 + h + nF + 0.08, 6.97);
    return Object.assign(B.finish('gallery'), {signs});
  }

  /* ---------- 2. Art Museum (gallerywings.js): AX 548, AZ -288; U/V -24..24, TK 0.4, WH 4.6; doors W (pond) and E (courtyard) ---------- */
  function wingsStone(T, grp) {
    const GY = grp.position.y, B = Builder(T, grp, GY), U0 = -24, U1 = 24, V0 = -24, V1 = 24, h = 0.2, Cn = 0.32;
    const pb = groundSpan(T, grp, U0 - 4, U1 + 4, V0 - 4, V1 + 4) - 2.6 - GY;
    const bands = [{y0: 4.80, y1: 5.30, n: Cn + 0.22, inw: 1, col: C.TRIM}, {y0: 5.30, y1: 6.12, n: Cn + 0.16, inw: 1, k: 'a', col: C.CLAD}, {y0: 6.12, y1: 6.24, n: Cn + 0.32, inw: 1},
      {y0: 6.24, y1: 6.58, n: Cn + 0.60, inw: 1}, {y0: 6.58, y1: 7.20, n: Cn + 0.08, inw: 1, k: 'a', col: C.CLAD}, {y0: 7.20, y1: 7.32, n: Cn + 0.16, inw: 1}];
    const base = {Cn, top: 4.85, capTop: 4.80, bands, inw: 0.45, plinth: {y0: pb, top: 0.04, out: 0.52}};
    const winsU = []; let k = 0; for (let u = U0 + 4; u < U1 - 3; u += 6) winsU.push({a: u, w: 1.7, y0: 1.55, y1: 3.75, ped: (k++ % 2) ? 0 : 0.42});
    const pilU = [-23, -17, -11, -5, 1, 7, 13, 19];
    const N = Face(T, Math.PI, -(V0 - h), -1), S = Face(T, 0, V1 + h, 1), Wf = Face(T, -Math.PI / 2, -(U0 - h), 1), E = Face(T, Math.PI / 2, U1 + h, -1);
    B.facade(N, Object.assign({}, base, {a0: U0 - h, a1: U1 + h, own0: 1, own1: 1, win: winsU, pil: pilU}));
    B.facade(S, Object.assign({}, base, {a0: U0 - h, a1: U1 + h, own0: 1, own1: 1, win: winsU, pil: pilU}));
    const door = {a0: -2.55, a1: 2.55, h: 3.44, head: 0.20};
    const w = (a, ped) => ({a, w: 1.7, y0: 1.55, y1: 3.75, ped});
    // pond side (west): tetrastyle portico on the terrace with a pediment; museum sign moves forward onto the stone
    B.facade(Wf, Object.assign({}, base, {a0: V0 - h, a1: V1 + h, skip: [[-8.3, 8.3]], skipTop: 5.95, win: [w(-19, 0.42), w(-13, 0), w(13, 0), w(19, 0.42)], pil: [-22, -16, -10, 10, 16, 22], doors: [door]}));
    B.facade(E, Object.assign({}, base, {a0: V0 - h, a1: V1 + h, win: [w(-19.7, 0.42), w(-14, 0), w(-8.1, 0.42), w(8.1, 0.42), w(14, 0), w(19.7, 0.42)], pil: [-22.4, -17, -11, -5.2, 5.2, 11, 17, 22.4], doors: [door]}));
    const nC = 5.6;       // column line 5.6 m out from the west wall face (terrace edge is 6.8 m out)
    for (const vv of [-7.5, -2.5, 2.5, 7.5]) B.column(U0 - h - nC, vv, 0, 5.95, 0.55, 0.49);
    const n0 = -0.50, nF = nC + 0.82;
    B.fbox(B.S, Wf, -8.5, 8.5, 5.86, 6.40, n0, nF + 0.08, C.TRIM);
    B.fbox(B.A, Wf, -8.4, 8.4, 6.40, 7.30, n0, nF + 0.02, C.CLAD);
    B.fbox(B.S, Wf, -8.65, 8.65, 7.24, 7.36, n0, nF + 0.20, C.CORN);
    B.fbox(B.S, Wf, -8.95, 8.95, 7.36, 7.66, n0, nF + 0.48, C.CORN);
    for (let vv = -7.7; vv <= 7.71; vv += 1.1) B.fbox(B.S, Wf, vv - 0.09, vv + 0.09, 7.12, 7.26, nF - 0.02, nF + 0.12, C.TRIM);
    B.pediment(Wf, 0, 8.5, 7.66, 2.5, -0.30, nF + 0.04, nF + 0.38);
    B.lbox(B.S, U0, U1, 4.82, 4.90, V0, -4.25, C.ROOF); B.lbox(B.S, U0, U1, 4.82, 4.90, 4.25, V1, C.ROOF);
    const signs = moveSign(grp, U0 - h - 0.03, 4.25, U0 - h - Cn - 0.18) + moveSign(grp, U1 + h + 0.03, 4.25, U1 + h + Cn + 0.18);
    return Object.assign(B.finish('wings'), {signs});
  }

  /* ---------- 3. Keys to Raynham pavilion (open-heritage.js): AX 500, AZ -190; U -14..14, V -20..20, TK 0.45, WH 6, roof H0 6.6 ---------- */
  function heritageStone(T, grp) {
    const GY = grp.position.y, B = Builder(T, grp, GY), U0 = -14, U1 = 14, V0 = -20, V1 = 20, f = 0.225, Cn = 0.16, WP = U0 - 0.27;   // WP: west stone face plane (in front of the glass, mullions, door posts and sign band)
    const pb = groundSpan(T, grp, U0 - 6, U1 + 4, V0 - 4, V1 + 4) - 2.6 - GY;
    const rust = [[0.07, 0.55], [0.61, 1.08]], water = [1.08, 1.20];
    // deep stone eave cornice (encloses the old timber roof edge, 1.6 m out) on modillions, over a carved architrave and frieze
    const bands = [{y0: 5.40, y1: 5.95, n: Cn + 0.20, col: C.TRIM}, {y0: 5.95, y1: 6.52, n: Cn + 0.14, k: 'a', col: C.CLAD}, {y0: 6.50, y1: 7.42, n: 1.68, col: C.SOFFIT}, {y0: 7.42, y1: 7.56, n: 1.78}];
    const base = {Cn, top: 5.45, capTop: 5.40, bands, rust, water, plinth: {y0: pb, top: 0.06, out: 0.80}, mod: {y0: 6.30, y1: 6.52, n: 1.30, step: 1.1}};
    const N = Face(T, Math.PI, -(V0 - f), -1), S = Face(T, 0, V1 + f, 1), E = Face(T, Math.PI / 2, U1 + f, -1), Wf = Face(T, -Math.PI / 2, -WP, 1);
    const wU = [-11.6, -7.125, -2.375, 2.375, 7.125, 11.6].map((a, i) => ({a, w: 1.7, y0: 1.6, y1: 4.4, ped: i % 2 ? 0 : 0.45}));
    B.facade(N, Object.assign({}, base, {a0: WP, a1: U1 + f, own0: 1, own1: 1, win: wU, pil: [-13.4, -9.5, -4.75, 0, 4.75, 9.5, 13.4]}));
    B.facade(S, Object.assign({}, base, {a0: WP, a1: U1 + f, own0: 1, own1: 1, win: wU, pil: [-13.4, -9.5, -4.75, 0, 4.75, 9.5, 13.4]}));
    B.facade(E, Object.assign({}, base, {a0: V0 - f, a1: V1 + f, win: [-17.2, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.2].map((a, i) => ({a, w: 1.7, y0: 1.6, y1: 4.4, ped: i % 2 ? 0.45 : 0})), pil: [-19.4, -15, -10, -5, 0, 5, 10, 15, 19.4]}));
    // west (pond) front: stone wall with framed windows replaces the glass curtain, octastyle colonnade on a stylobate, portico entablature + pediment
    B.facade(Wf, {Cn, a0: V0 - f, a1: V1 + f, top: 5.98, capTop: 5.95, rust, water, bands: [],
      win: [-17.8, -12, -6, 6, 12, 17.8].map(a => ({a, w: 2.2, y0: 1.5, y1: 3.4})), pil: [-15, -9.6, 9.6, 15], doors: [{a0: -3.05, a1: 3.05, h: 3.72, head: 0.23}]});
    const xc = U0 - 2.4;
    B.lbox(B.A, -17.35, WP - 0.03, pb, 0.03, -21.4, 21.4, C.PLINTH);
    B.floors.push({x0: grp.position.x - 17.35, x1: grp.position.x + WP, z0: grp.position.z - 21.4, z1: grp.position.z + 21.4, y: GY + 0.03});
    for (const vv of [-20.6, -15, -9, -3, 3, 9, 15, 20.6]) B.column(xc, vv, 0.03, 5.98, 0.48, 0.42);
    const nE = WP - (U0 - 3.27);     // 3.0 m: entablature reaches past the old roof edge (2.93 m)
    B.fbox(B.S, Wf, -22.0, 22.0, 5.95, 6.50, 0, nE, C.TRIM);
    B.fbox(B.A, Wf, -22.0, 22.0, 6.50, 7.40, 0, nE - 0.02, C.CLAD);
    B.fbox(B.S, Wf, -22.1, 22.1, 7.36, 7.48, 0, nE + 0.16, C.CORN);
    B.fbox(B.S, Wf, -22.3, 22.3, 7.48, 7.80, 0, nE + 0.45, C.CORN);
    for (let vv = -21.4; vv <= 21.41; vv += 1.1) B.fbox(B.S, Wf, vv - 0.09, vv + 0.09, 7.24, 7.38, nE - 0.04, nE + 0.10, C.TRIM);
    B.fbox(B.A, Wf, -10.4, 10.4, 6.95, 7.84, -6.0, 0.02, C.CLAD);          // attic block under the pediment roof
    B.pediment(Wf, 0, 10.4, 7.80, 2.6, -6.0, nE + 0.02, nE + 0.38);
    B.lbox(B.S, WP - 0.03, U1 + 0.03, 6.93, 7.0, V0 - 0.25, V1 + 0.25, C.ROOF);
    const signs = moveSign(grp, U0 - 0.32, 4.95, WP - Cn - 0.04);
    return Object.assign(B.finish('heritage'), {signs});
  }


  /* ---------- 4. Demographic Futures / Courts & Family civic campus (demographic.js): stone skirt under the platform on the sloping ground ---------- */
  function demoStone(T, grp) {
    const P = {x0: -42, x1: 42, z0: -52, z1: 30}, Y = grp.position.y, lo = groundSpan(T, grp, P.x0, P.x1, P.z0, P.z1);
    const A = kit(T, 1 / 3.6), S = kit(T, 1 / 2.0), bot = lo - Y - 3.5;
    const g = new T.BoxGeometry(P.x1 - P.x0 + 0.16, -0.06 - bot, P.z1 - P.z0 + 0.16); g.translate((P.x0 + P.x1) / 2, (bot - 0.06) / 2, (P.z0 + P.z1) / 2); A.add(g, C.PLINTH);
    const c = new T.BoxGeometry(P.x1 - P.x0 + 0.5, 0.14, P.z1 - P.z0 + 0.5); c.translate((P.x0 + P.x1) / 2, -0.30, (P.z0 + P.z1) / 2); S.add(c, C.TRIM);   // carved band just under the paving
    const T2 = textures(T); let n = 0; [[A, T2.ashlar], [S, T2.smooth]].forEach(([K, m]) => { const geo = K.build(); if (!geo) return; const mesh = new T.Mesh(geo, m); mesh.name = 'demographic-classical-skirt'; grp.add(mesh); n++; });
    return {meshes: n, drop: +(Y - lo).toFixed(2)};
  }

  /* ---------- campus walkways (stone paving that follows the ground) + tree / crew clearing over every building and path ---------- */
  const CAMPUS = {gallery: [9350, -2280], wings: [9288, -2283], heritage: [9300, -2180], demo: [9400, -2190]};
  const PATHS = [[[9396, -2272], [9400, -2240]], [[9318, -2255], [9318, -2228], [9300, -2204]], [[9318, -2180], [9356, -2186]]];
  const ZONES = [[9350 - 40, 9350 + 50, -2280 - 34, -2280 + 34], [9288 - 48, 9288 + 40, -2283 - 36, -2283 + 38], [9300 - 48, 9300 + 22, -2180 - 28, -2180 + 28], [9400 - 50, 9400 + 50, -2190 - 60, -2190 + 38]];
  PATHS.forEach(pl => { for (let i = 0; i < pl.length - 1; i++) { const a = pl[i], b = pl[i + 1]; ZONES.push([Math.min(a[0], b[0]) - 5, Math.max(a[0], b[0]) + 5, Math.min(a[1], b[1]) - 5, Math.max(a[1], b[1]) + 5]); } });
  const CLEAR_RE = /^(trees|trees-pitchpine|trees-pitchpine-trunk|trees-scruboak|trees-bluestem|trees-swale-rush|trees-checkdam|shore-pine|shore-pine2|shore-crowns|shore-trunks|palais-trees|bw-trees|bw-pines|bw-beds|bw-benches|bw-bollards|bw-bollard-lights|bw-lamps|bw-lamp-heads|bw-cones-grounds|bw-crew-grounds-\d+)$/;
  function clearZones(T) { if (!W3D.root) return 0; const m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
    W3D.root.traverse(o => { if (!o.isInstancedMesh || !CLEAR_RE.test(o.name)) return; let ch = 0; o.updateMatrixWorld();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
        for (const z of ZONES) if (p.x > z[0] && p.x < z[1] && p.z > z[2] && p.z < z[3]) { o.setMatrixAt(i, zero); ch++; break; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } });
    return n; }
  let walks = null;
  function campusWalks(T) {
    const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
    const grp = new T.Group(); grp.name = 'museum-campus-walks'; grp.position.set(9350, 0, -2230); const A = kit(T, 1 / 3.6), S = kit(T, 1 / 2.0); const W = 4.2;
    PATHS.forEach(pl => { for (let i = 0; i < pl.length - 1; i++) { const a = pl[i], b = pl[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, seg = L / n + 0.04;
        const y = Math.max(tH(x - Math.sin(ang) * seg / 2, z - Math.cos(ang) * seg / 2), tH(x + Math.sin(ang) * seg / 2, z + Math.cos(ang) * seg / 2), tH(x + Math.cos(ang) * W / 2, z - Math.sin(ang) * W / 2), tH(x - Math.cos(ang) * W / 2, z + Math.sin(ang) * W / 2));
        const M = new T.Matrix4().makeRotationY(ang).setPosition(x - grp.position.x, 0, z - grp.position.z);
        const g = new T.BoxGeometry(W, 0.6, seg); g.translate(0, y + 0.06 - 0.3, 0); A.add(g, C.PLINTH, M);
        for (const sx of [-1, 1]) { const e = new T.BoxGeometry(0.28, 0.62, seg); e.translate(sx * (W / 2 + 0.14), y + 0.10 - 0.31, 0); S.add(e, C.TRIM, M); } } } });
    const T2 = textures(T); [[A, T2.ashlar], [S, T2.smooth]].forEach(([K, m]) => { const geo = K.build(); if (geo) { const mesh = new T.Mesh(geo, m); mesh.name = 'museum-campus-walk'; grp.add(mesh); } });
    W3D.root.add(grp); return grp;
  }

  const JOBS = [['gallery', 'art-gallery', () => window.FP_GALLERY && FP_GALLERY.built(), galleryStone],
    ['wings', 'gallery-wings', () => window.FP_GALLERYWINGS && FP_GALLERYWINGS.built(), wingsStone],
    ['heritage', 'open-heritage', () => window.FP_OPENHERITAGE && FP_OPENHERITAGE.built(), heritageStone],
    ['demo', 'demographic-futures', () => W3D.demographic && W3D.demographic.ready, demoStone]];
  function tick() {
    if (typeof THREE === 'undefined' || !W3D.root) return;
    JOBS.forEach(j => { if (STATS[j[0]] || !j[2]()) return; let grp = null; W3D.root.children.forEach(c => { if (c.name === j[1]) grp = c; }); if (!grp) grp = W3D.root.getObjectByName(j[1]); if (!grp) return;
      if (grp.userData.classical) { STATS[j[0]] = {already: 1}; return; } grp.userData.classical = 1;
      try { STATS[j[0]] = j[3](THREE, grp); DONE++; console.log('classical-stone:', j[0], JSON.stringify(STATS[j[0]])); } catch (e) { STATS[j[0]] = {error: String(e && e.message || e)}; console.error('classical-stone ' + j[0], e && e.stack || e); } });
  }
  let lastClear = 0;
  setInterval(() => { tick(); if (typeof THREE === 'undefined' || !W3D.root) return;
    const cam = document.querySelector('[camera]'); if (!cam || !cam.object3D) return; const p = cam.object3D.getWorldPosition(new THREE.Vector3());
    const near = Math.hypot(p.x - 9350, p.z + 2230) < 900;
    if (near && !walks && W3D.patchH && W3D.patchH(9350, -2230) !== null) { try { walks = campusWalks(THREE); } catch (e) { walks = 1; console.error('classical-stone walks', e && e.stack || e); } }
    if (walks && walks.isObject3D) walks.visible = Math.hypot(p.x - 9350, p.z + 2230) < 700;
    if (near && performance.now() - lastClear > 3000) { lastClear = performance.now(); try { const n = clearZones(THREE); if (n) STATS.cleared = (STATS.cleared || 0) + n; } catch (e) {} } }, 800);
  window.FP_CLASSICAL = {done: () => DONE, stats: () => JSON.parse(JSON.stringify(STATS))};
})();
