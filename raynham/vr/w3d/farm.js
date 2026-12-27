/* Raynham Farm (Dec 3 2026: "we need chickens and lots of peacocks, pheasants, goats. The goats have to be in pens,
   cause they can't eat all the trees ... donkeys, horses, cows, but the farm animals all have to be on a farm" + "we can have
   guinea hens" + "lots of turkeys").
   A public New England community farm on the open dry ground of the old gravel yard west of the pond, 300 m clear of the smoothed waterline and its 15 m beach.
   Red timber barn on a fieldstone foundation (pitched roof, cupola + weathervane, open hayloft, white X-braced doors, RAYNHAM FARM sign),
   stone silo, chicken coop + nesting shed, hay bales, stone and wood troughs, split-rail perimeter and post-and-rail paddocks,
   a woven-wire goat pen with NO trees inside it, horse pasture, cow pasture, donkey paddock and a fenced poultry yard / apple orchard.
   Every animal wanders inside its own fenced box. Instanced, vertex-coloured, ~45 draw calls; animation only runs when you are near.
   Spot: ?spot=farm (also fowling-pond-farm). Debug: FP_FARM.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const QS = new URLSearchParams(location.search);
  const LITE = !!window.JFVR_LITE;
  const FX = -1535, FZ = -925;                 // farm centre (world x/z, metres; +z = south)
  const HX = 70, HZ = 55;                      // perimeter fence half-size
  const DECK = {x: 14, z: HZ + 7, h: 5.6};      // lookout deck outside the south gate (local)
  const SPOT = {x: FX + DECK.x, z: FZ + DECK.z - 2.3, yaw: 9};
  try { W3D.keepOut = (W3D.keepOut || []).concat([{x: FX, z: FZ, r: 92, name: 'Raynham Farm'}]); } catch (e) {}   // later planting / house layers keep off the farm
  const stats = {tris: 0, meshes: 0, animals: 0, kinds: {}, treesCleared: 0, buildMs: 0, clash: []};
  let root = null, building = false, animGroups = [], active = false;
  const T = () => window.THREE;
  const gh = (lx, lz) => W3D.terrainH(FX + lx, FZ + lz) + 0.25;   // farm surface sits a hand above the raw terrain
  let seed = 1777; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();

  /* ---------- layout (local coords: x east, z south, centre of the farm) ---------- */
  const PENS = {
    yard:   {x0: -26, x1: 26, z0: 6, z1: 50, name: 'Poultry yard & orchard'},
    goats:  {x0: -66, x1: -34, z0: 14, z1: 50, name: 'Goat pen'},
    donkey: {x0: 34, x1: 66, z0: 14, z1: 50, name: 'Donkey paddock'},
    cows:   {x0: -66, x1: -16, z0: -51, z1: 6, name: 'Cow pasture'},
    horses: {x0: 16, x1: 66, z0: -51, z1: 6, name: 'Horse pasture'}
  };
  const BARN = {x: 0, z: -14, w: 18, d: 26, wallH: 7.5, roofH: 6};
  const COOP = {x: -17, z: 13, w: 6, d: 4};
  const NEST = {x: 17, z: 13, w: 4.5, d: 3.2};
  const GSHED = {x: -50, z: 18.5, w: 8, d: 4};
  const SILO = {x: -14, z: -24, r: 3.2, h: 14};
  const ORCH = [[-23, 22], [-23, 34], [-23, 46], [23, 22], [23, 34], [-12, 47]];

  /* ---------- merged vertex-coloured geometry builder ---------- */
  function Builder() { this.parts = []; }
  Builder.prototype.add = function (geo, color, m) { const THREE = T(); let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); this.parts.push([g, new THREE.Color(color)]); return this; };
  Builder.prototype.build = function () {
    const THREE = T(); let n = 0; for (const [g] of this.parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of this.parts) { const p = g.attributes.position.array; if (!g.attributes.normal) g.computeVertexNormals(); const q = g.attributes.normal.array;
      pos.set(p, o * 3); nor.set(q, o * 3); for (let i = 0; i < g.attributes.position.count; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; } o += g.attributes.position.count; g.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3));
    G.computeBoundingSphere(); this.parts = []; return G;
  };
  const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => { const THREE = T(); const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); return m; };
  let G = null; // shared unit geometries
  function unit() { const THREE = T(); if (G) return G; G = {box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 7, 5), sphLo: new THREE.SphereGeometry(1, 4, 3), cyl: new THREE.CylinderGeometry(1, 1, 1, 6), cyl12: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 6), cone4: new THREE.ConeGeometry(1, 1, 4), circ: new THREE.CircleGeometry(1, 7)}; return G; }
  // shortcuts on a builder
  const box = (B, c, x, y, z, w, h, d, rx, ry, rz) => B.add(unit().box, c, M4(x, y, z, rx, ry, rz, w, h, d));
  const ell = (B, c, x, y, z, a, b, cc, rx, ry, rz, lo) => B.add(lo || Math.max(a, b, cc) < 0.06 ? unit().sphLo : unit().sph, c, M4(x, y, z, rx, ry, rz, a, b, cc));
  const cyl = (B, c, x, y, z, r, h, rx, ry, rz, r2) => B.add(unit().cyl, c, M4(x, y, z, rx, ry, rz, r, h, r2 == null ? r : r2));
  const cone = (B, c, x, y, z, r, h, rx, ry, rz) => B.add(unit().cone, c, M4(x, y, z, rx, ry, rz, r, h, r));
  // a box beam from point a to point b (world-ish local coords), thickness t x t2
  function beam(B, c, a, b, t, t2) { const THREE = T(); const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length(); const mid = A.clone().add(Bv).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(L, t, t2 == null ? t : t2)); B.add(unit().box, c, m); }

  /* ---------- fences ---------- */
  const WOOD = 0x8a6a48, WOODD = 0x6b4f33, WOODG = 0x9b8b74, STONE = 0x8d8a83, STONED = 0x6f6b64;
  function railFence(B, pts, o) { o = o || {}; const step = o.step || 3, h = o.h || 1.3, rails = o.rails || [0.45, 0.95], col = o.col || WOOD, gate = o.gate || [];
    for (let s = 0; s < pts.length - 1; s++) { const [ax, az] = pts[s], [bx, bz] = pts[s + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step));
      for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (i === n && s < pts.length - 2) continue; const y = gh(x, z);
        box(B, WOODD, x, y + h / 2 - 0.15, z, 0.16, h + 0.3, 0.16);
        if (i < n) { const t2 = (i + 1) / n, x2 = ax + (bx - ax) * t2, z2 = az + (bz - az) * t2, y2 = gh(x2, z2), mx = (x + x2) / 2, mz = (z + z2) / 2;
          if (gate.some(g => Math.hypot(mx - g[0], mz - g[1]) < g[2])) continue;
          for (const r of rails) beam(B, col, [x, y + r, z], [x2, y2 + r, z2], 0.11, 0.07); } } } }
  function rect(p, pad) { pad = pad || 0; return [[p.x0 - pad, p.z0 - pad], [p.x1 + pad, p.z0 - pad], [p.x1 + pad, p.z1 + pad], [p.x0 - pad, p.z1 + pad], [p.x0 - pad, p.z0 - pad]]; }

  /* ---------- textures (sign + woven wire) ---------- */
  function signTex(THREE, l1, l2) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#f3ead6'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#7a1f16'; x.lineWidth = 16; x.strokeRect(10, 10, 1004, 236); x.lineWidth = 4; x.strokeRect(28, 28, 968, 200);
    x.fillStyle = '#7a1f16'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 118; x.font = 'bold ' + f + 'px Georgia, "Times New Roman", serif'; while (x.measureText(l1).width > 920 && f > 30) { f -= 4; x.font = 'bold ' + f + 'px Georgia, "Times New Roman", serif'; }
    x.fillText(l1, 512, l2 ? 112 : 128); if (l2) { x.font = 'italic 40px Georgia, serif'; x.fillStyle = '#3d2a1a'; x.fillText(l2, 512, 196); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t; }
  function wireTex(THREE) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(205,208,210,1)'; x.lineWidth = 3;
    x.strokeRect(1.5, 1.5, 61, 61); x.beginPath(); x.moveTo(0, 32); x.lineTo(64, 32); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

  /* ---------- static farm ---------- */
  function buildStatic(THREE, gRoot) {
    const g = new THREE.Group(); g.position.set(FX, 0, FZ); g.name = 'farm-static-root'; gRoot.add(g);
    const B = new Builder();
    // --- ground: farm meadow, pastures, dirt lane and barnyard, draped on the terrain ---
    const GX = 81, GZ = 69, st = 3, nx = Math.round(2 * GX / st), nz = Math.round(2 * GZ / st);
    const gp = [], gc = [], gi = []; const C = new THREE.Color();
    const zoneCol = (x, z) => { if (Math.abs(x) < 3.2 && z > -1 && z < GZ) return 0x8a7352;                                // lane
      if (Math.abs(x) < 14 && z > -4 && z < 6) return 0x7f6c4c;                                                                // barnyard apron
      if (x > PENS.goats.x0 && x < PENS.goats.x1 && z > PENS.goats.z0 && z < PENS.goats.z1) return 0x6f7845;                // grazed goat pen
      if (x > PENS.yard.x0 && x < PENS.yard.x1 && z > PENS.yard.z0 && z < PENS.yard.z1) return 0x587a36;                    // poultry yard
      if (Math.abs(x) > HX + 1 || Math.abs(z) > HZ + 1) return 0x737f45;                                                     // verge
      return 0x47702c; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -GX + i * st, z = -GZ + j * st; gp.push(x, Math.max(gh(x, z), gh(x + 1.5, z), gh(x - 1.5, z), gh(x, z + 1.5), gh(x, z - 1.5)) + 0.05, z);
      C.setHex(zoneCol(x, z)); const v = 0.92 + 0.12 * (Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.11 - z * 0.53) * 0.5); gc.push(C.r * v, C.g * v, C.b * v); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; gi.push(a, c, b, b, c, d); }
    const GG = new THREE.BufferGeometry(); GG.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); GG.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); GG.setIndex(gi); GG.computeVertexNormals();
    const gm = new THREE.Mesh(GG, new THREE.MeshLambertMaterial({vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); gm.receiveShadow = true; gm.name = 'farm-ground'; g.add(gm);
    stats.tris += gi.length / 3; stats.meshes++;

    // --- barn ---
    const bx = BARN.x, bz = BARN.z, bw = BARN.w, bd = BARN.d, y0 = Math.max(gh(bx - bw / 2, bz - bd / 2), gh(bx + bw / 2, bz - bd / 2), gh(bx - bw / 2, bz + bd / 2), gh(bx + bw / 2, bz + bd / 2), gh(bx, bz)) + 0.2;
    const RED = 0x9b2a1f, REDD = 0x7e2018, TRIM = 0xf2efe6, ROOF = 0x4a4f55;
    const fy = y0 - 2; box(B, STONE, bx, fy + 1.3, bz, bw + 0.6, 2.6, bd + 0.6);                     // fieldstone foundation
    for (let k = 0; k < 26; k++) { const side = k % 4, t = rr(-0.45, 0.45); const px = side < 2 ? bx + t * bw : bx + (side === 2 ? -1 : 1) * (bw / 2 + 0.31), pz = side < 2 ? bz + (side ? 1 : -1) * (bd / 2 + 0.31) : bz + t * bd;
      box(B, k % 3 ? STONED : 0xa19d95, px, y0 - 0.35 + rr(-0.2, 0.2), pz, side < 2 ? rr(0.7, 1.3) : 0.08, rr(0.3, 0.5), side < 2 ? 0.08 : rr(0.7, 1.3)); }
    box(B, RED, bx, y0 + BARN.wallH / 2, bz, bw, BARN.wallH, bd);
    for (let k = -4; k <= 4; k++) { box(B, REDD, bx + k * (bw / 9), y0 + BARN.wallH / 2, bz + bd / 2 + 0.03, 0.08, BARN.wallH, 0.04); box(B, REDD, bx + k * (bw / 9), y0 + BARN.wallH / 2, bz - bd / 2 - 0.03, 0.08, BARN.wallH, 0.04); }
    for (let k = -6; k <= 6; k++) for (const s of [-1, 1]) box(B, REDD, bx + s * (bw / 2 + 0.03), y0 + BARN.wallH / 2, bz + k * (bd / 13), 0.04, BARN.wallH, 0.08);
    // gables (front + back): triangular prisms
    const tri = new THREE.Shape(); tri.moveTo(-bw / 2, 0); tri.lineTo(bw / 2, 0); tri.lineTo(0, BARN.roofH); tri.closePath();
    const triG = new THREE.ExtrudeGeometry(tri, {depth: bd, bevelEnabled: false}); B.add(triG, RED, M4(bx, y0 + BARN.wallH, bz - bd / 2));
    // pitched roof: two slabs with eave overhang
    const rl = Math.hypot(bw / 2, BARN.roofH) + 0.9, ra = Math.atan2(BARN.roofH, bw / 2);
    for (const s of [-1, 1]) box(B, ROOF, bx + s * (rl / 2 - 0.9) * Math.cos(ra) - s * 0.25, y0 + BARN.wallH + (rl / 2 - 0.9) * Math.sin(ra) + 0.32, bz, rl, 0.22, bd + 1.4, 0, 0, s * -ra);
    box(B, 0x3a3e44, bx, y0 + BARN.wallH + BARN.roofH + 0.3, bz, 0.5, 0.3, bd + 1.45);                  // ridge cap
    // timber trim: corner boards, eave fascia, gable rake boards, mid belt
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(B, TRIM, bx + sx * (bw / 2 + 0.05), y0 + BARN.wallH / 2, bz + sz * (bd / 2 + 0.05), 0.3, BARN.wallH, 0.3);
    for (const sz of [-1, 1]) { const zz = bz + sz * (bd / 2 + 0.12); box(B, TRIM, bx, y0 + BARN.wallH + 0.05, zz, bw + 0.3, 0.28, 0.12);
      for (const s of [-1, 1]) beam(B, TRIM, [bx + s * (bw / 2 + 0.7), y0 + BARN.wallH - 0.4, zz + sz * 0.05], [bx, y0 + BARN.wallH + BARN.roofH + 0.45, zz + sz * 0.05], 0.32, 0.12); }
    // front (south, +z): big sliding doors with white X-bracing, hayloft door + hay hood beam + pulley, round window, sign
    const fz = bz + bd / 2 + 0.1, DW = 5.2, DH = 5;
    box(B, 0x2a1d14, bx, y0 + DH / 2, fz - 0.05, DW * 2 + 0.2, DH, 0.06);
    for (const s of [-1, 1]) { const cx = bx + s * DW / 2; box(B, RED, cx, y0 + DH / 2, fz + 0.02, DW - 0.25, DH - 0.2, 0.08);
      box(B, TRIM, cx, y0 + DH - 0.15, fz + 0.08, DW - 0.1, 0.24, 0.06); box(B, TRIM, cx, y0 + 0.15, fz + 0.08, DW - 0.1, 0.24, 0.06);
      box(B, TRIM, cx - DW / 2 + 0.2, y0 + DH / 2, fz + 0.08, 0.24, DH, 0.06); box(B, TRIM, cx + DW / 2 - 0.2, y0 + DH / 2, fz + 0.08, 0.24, DH, 0.06);
      beam(B, TRIM, [cx - DW / 2 + 0.25, y0 + 0.3, fz + 0.1], [cx + DW / 2 - 0.25, y0 + DH - 0.3, fz + 0.1], 0.22, 0.05);
      beam(B, TRIM, [cx - DW / 2 + 0.25, y0 + DH - 0.3, fz + 0.1], [cx + DW / 2 - 0.25, y0 + 0.3, fz + 0.1], 0.22, 0.05); }
    box(B, 0x3b3b3b, bx, y0 + DH + 0.25, fz + 0.15, DW * 2 + 1.5, 0.12, 0.14);                                       // door track
    const ly = y0 + BARN.wallH + 1.2;
    box(B, 0x1c140e, bx, ly, fz - 0.02, 2.6, 2.8, 0.1);                                                                   // open hayloft
    for (let k = 0; k < 7; k++) ell(B, 0xd9b75a, bx + rr(-1, 1), ly - 1.1 + rr(0, 0.6), fz + 0.05, rr(0.3, 0.6), rr(0.2, 0.4), 0.15, 0, 0, rr(-1, 1), true); // hay spilling out
    box(B, TRIM, bx, ly + 1.5, fz + 0.06, 3, 0.2, 0.08); box(B, TRIM, bx - 1.4, ly, fz + 0.06, 0.2, 3, 0.08); box(B, TRIM, bx + 1.4, ly, fz + 0.06, 0.2, 3, 0.08);
    box(B, WOODD, bx + 1.2, ly + 0.25, fz + 0.35, 0.12, 2.4, 0.06, 0, 1.2);                                              // open loft door leaf
    box(B, WOODD, bx, y0 + BARN.wallH + BARN.roofH - 0.9, fz + 1.4, 0.32, 0.32, 3.2);                                    // hay hood beam
    cyl(B, 0x2b2b2b, bx, y0 + BARN.wallH + BARN.roofH - 1.25, fz + 2.8, 0.18, 0.12, Math.PI / 2); beam(B, 0xbfa77a, [bx, y0 + BARN.wallH + BARN.roofH - 1.3, fz + 2.85], [bx, ly - 1.6, fz + 2.85], 0.03);
    cyl(B, TRIM, bx, y0 + BARN.wallH + BARN.roofH - 2.2, fz + 0.06, 0.55, 0.08, Math.PI / 2); cyl(B, 0x1c2733, bx, y0 + BARN.wallH + BARN.roofH - 2.2, fz + 0.1, 0.42, 0.04, Math.PI / 2);
    // side windows + interior hint
    for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { const wz = bz + k * 4.6; box(B, TRIM, bx + s * (bw / 2 + 0.06), y0 + 3, wz, 0.06, 1.5, 1.3); box(B, 0x24303b, bx + s * (bw / 2 + 0.09), y0 + 3, wz, 0.04, 1.2, 1.0);
      box(B, TRIM, bx + s * (bw / 2 + 0.12), y0 + 3, wz, 0.03, 1.2, 0.08); box(B, TRIM, bx + s * (bw / 2 + 0.12), y0 + 3, wz, 0.03, 0.08, 1.0); }
    // cupola + weathervane (rooster)
    const cy0 = y0 + BARN.wallH + BARN.roofH + 0.2;
    box(B, TRIM, bx, cy0 + 0.9, bz, 2.2, 1.8, 2.2); for (const [ox, oz, w, d] of [[0, 1.11, 1.5, 0.04], [0, -1.11, 1.5, 0.04], [1.11, 0, 0.04, 1.5], [-1.11, 0, 0.04, 1.5]]) box(B, 0x31404d, bx + ox, cy0 + 1.0, bz + oz, w || 0.04, 1.0, d || 0.04);
    B.add(unit().cone4, ROOF, M4(bx, cy0 + 2.4, bz, 0, Math.PI / 4, 0, 1.95, 1.3, 1.95));
    cyl(B, 0x2e2e2e, bx, cy0 + 3.6, bz, 0.04, 1.6); beam(B, 0x2e2e2e, [bx - 0.6, cy0 + 3.4, bz], [bx + 0.6, cy0 + 3.4, bz], 0.03); beam(B, 0x2e2e2e, [bx, cy0 + 3.4, bz - 0.6], [bx, cy0 + 3.4, bz + 0.6], 0.03);
    ell(B, 0x2e2e2e, bx, cy0 + 4.25, bz, 0.35, 0.22, 0.05); cone(B, 0x2e2e2e, bx - 0.36, cy0 + 4.45, bz, 0.18, 0.4, 0, 0, 0.6); ell(B, 0x2e2e2e, bx + 0.28, cy0 + 4.5, bz, 0.1, 0.12, 0.05);
    // stone silo with domed cap
    const sy = gh(SILO.x, SILO.z) - 0.5; B.add(unit().cyl12, 0x9a948a, M4(SILO.x, sy + SILO.h / 2, SILO.z, 0, 0, 0, SILO.r, SILO.h, SILO.r));
    for (let k = 1; k < 7; k++) B.add(unit().cyl12, 0x7c776f, M4(SILO.x, sy + k * 2, SILO.z, 0, 0, 0, SILO.r + 0.04, 0.12, SILO.r + 0.04));
    B.add(new THREE.SphereGeometry(SILO.r + 0.1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5d6670, M4(SILO.x, sy + SILO.h, SILO.z));
    // chicken coop (red board, white trim, shed roof, ramp, run door) and the nesting shed with nest boxes
    function shed(o, wallC, roofC, h) { const y = Math.max(gh(o.x - o.w / 2, o.z - o.d / 2), gh(o.x + o.w / 2, o.z + o.d / 2), gh(o.x, o.z)) + 0.05;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(B, WOODD, o.x + sx * (o.w / 2 - 0.15), y + 0.3, o.z + sz * (o.d / 2 - 0.15), 0.2, 0.6, 0.2);
      box(B, wallC, o.x, y + 0.6 + h / 2, o.z, o.w, h, o.d); box(B, TRIM, o.x, y + 0.6 + 0.08, o.z, o.w + 0.08, 0.16, o.d + 0.08);
      box(B, roofC, o.x, y + 0.6 + h + 0.32, o.z, o.w + 0.8, 0.14, o.d + 1, 0.17); return y + 0.6; }
    const cyy = shed(COOP, 0xa8321f, 0x4c5157, 2.2);
    box(B, TRIM, COOP.x - 1.2, cyy + 0.9, COOP.z + COOP.d / 2 + 0.03, 1.0, 1.6, 0.05); box(B, 0x231912, COOP.x + 1.2, cyy + 0.25, COOP.z + COOP.d / 2 + 0.03, 0.6, 0.5, 0.05);
    beam(B, WOOD, [COOP.x + 1.2, cyy + 0.05, COOP.z + COOP.d / 2 + 0.1], [COOP.x + 1.2, gh(COOP.x + 1.2, COOP.z + COOP.d / 2 + 1.8) + 0.05, COOP.z + COOP.d / 2 + 1.8], 0.04, 0.55);
    box(B, TRIM, COOP.x + 1.6, cyy + 1.6, COOP.z + COOP.d / 2 + 0.03, 0.8, 0.6, 0.05); box(B, 0x24303b, COOP.x + 1.6, cyy + 1.6, COOP.z + COOP.d / 2 + 0.05, 0.6, 0.45, 0.03);
    const ny = shed(NEST, 0xd9cdb0, 0x6b4f33, 1.6);
    for (let k = 0; k < 4; k++) for (let r = 0; r < 2; r++) { box(B, 0x5a4330, NEST.x - 1.5 + k, ny + 0.45 + r * 0.6, NEST.z + NEST.d / 2 + 0.05, 0.8, 0.45, 0.06); ell(B, 0xe6c46a, NEST.x - 1.5 + k, ny + 0.32 + r * 0.6, NEST.z + NEST.d / 2 + 0.08, 0.3, 0.08, 0.06, 0, 0, 0, true); }
    // goat shed (open-front lean-to) inside the goat pen, and a goat climbing spool
    const gy = shed(GSHED, 0x8b5a3a, 0x50565c, 1.6); box(B, 0x23180f, GSHED.x, gy + 0.75, GSHED.z + GSHED.d / 2 + 0.02, GSHED.w - 0.8, 1.45, 0.05);
    B.add(unit().cyl12, WOODG, M4(-58, gh(-58, 38) + 0.45, 38, Math.PI / 2, 0, 0, 1.1, 0.9, 1.1)); box(B, WOODG, -42, gh(-42, 40) + 0.5, 40, 2.2, 0.15, 1.2, 0, 0, 0.35);
    // hay bales: stacked round + square bales by the barn, plus feeder bales in pastures
    for (let k = 0; k < 5; k++) { const x = 13 + (k % 3) * 1.8, z = -4.5 + Math.floor(k / 3) * 0.1, y = gh(x, z) + (k < 3 ? 0 : 1.7); B.add(unit().cyl12, 0xd4b55c, M4(x + (k >= 3 ? 0.9 : 0), y + 0.85, z, Math.PI / 2, 0, 0, 0.85, 1.4, 0.85)); }
    for (let k = 0; k < 9; k++) { const x = -15 + (k % 3) * 1.25, z = -1.5, lvl = Math.floor(k / 3); if (lvl === 2 && k % 3 === 2) continue; const y = gh(x, z) + lvl * 0.5 + 0.25; box(B, 0xdcc16f, x + lvl * 0.3, y, z, 1.15, 0.48, 0.55); box(B, 0xb99a48, x + lvl * 0.3, y, z, 0.02, 0.5, 0.57); }
    for (const [x, z] of [[-42, -20], [-28, -36], [40, -28], [56, -12], [52, 30], [-60, 46]]) B.add(unit().cyl12, 0xcfae55, M4(x, gh(x, z) + 0.8, z, Math.PI / 2, 0, rnd() * 3, 0.8, 1.3, 0.8));
    // water troughs: stone in the pastures, wood in the pens
    function trough(x, z, L, stone, rot) { const y = gh(x, z); const c = stone ? 0x8f8b84 : WOODD; box(B, c, x, y + 0.35, z, L, 0.7, 0.8, 0, rot || 0); box(B, 0x4f7d8e, x, y + 0.62, z, L - 0.2, 0.06, 0.6, 0, rot || 0); }
    trough(-40, -8, 3.2, 1); trough(-30, -30, 2.6, 1, 1.57); trough(40, -6, 3.2, 1); trough(30, -34, 2.6, 1, 1.57); trough(-46, 30, 2, 0); trough(48, 26, 2.2, 0, 1.57); trough(6, 38, 1.6, 0);
    // fences: split rail perimeter (with south gate), post-and-rail paddocks, low rail around the poultry yard
    railFence(B, [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ], [-HX, -HZ]], {step: 3.2, rails: [0.4, 0.8, 1.2], col: WOODG, gate: [[0, HZ, 4]]});
    for (const k of ['cows', 'horses', 'donkey']) railFence(B, rect(PENS[k]), {step: 2.8, rails: [0.5, 1.0, 1.45], h: 1.55});
    railFence(B, rect(PENS.yard), {step: 2.5, rails: [0.25, 0.6, 0.95], h: 1.05, col: 0xe8e2d4, gate: [[0, PENS.yard.z1, 3.6], [0, PENS.yard.z0, 3.6]]});
    railFence(B, rect(PENS.goats), {step: 2.2, rails: [0.12, 1.2, 1.55], h: 1.65, col: WOOD});
    // entrance arch at the south gate
    const ay = gh(0, HZ); for (const s of [-1, 1]) box(B, WOODD, s * 3.6, ay + 2.6, HZ, 0.35, 5.6, 0.35); box(B, WOODD, 0, ay + 5.3, HZ, 8.4, 0.35, 0.4);
    // lookout deck + stair steps south of the gate (so you see the whole farm on arrival)
    const dy = gh(DECK.x, DECK.z), DH2 = DECK.h; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(B, WOODD, DECK.x + sx * 2.9, dy + (DH2 + 1.05) / 2, DECK.z + sz * 2.9, 0.18, DH2 + 1.05, 0.18);
    box(B, WOOD, DECK.x, dy + DH2 - 0.1, DECK.z, 6.2, 0.2, 6.2);
    for (const [ax, az, bx2, bz2] of [[-3, -3, 3, -3], [3, -3, 3, 3], [-1.2, 3, 3, 3], [-3, -3, -3, 3]]) beam(B, WOODG, [DECK.x + ax, dy + DH2 + 1.0, DECK.z + az], [DECK.x + bx2, dy + DH2 + 1.0, DECK.z + bz2], 0.1, 0.1);
    const NS = Math.ceil(DH2 / 0.3); const steps = []; for (let k = 0; k < NS; k++) { const sz2 = DECK.z + 3.4 + (NS - 1 - k) * 0.32, sY = dy + (k + 1) * (DH2 / NS); box(B, WOOD, DECK.x - 2.1, sY - 0.08, sz2, 1.6, 0.16, 0.34); steps.push({x0: FX + DECK.x - 2.9, x1: FX + DECK.x - 1.3, z0: FZ + sz2 - 0.17, z1: FZ + sz2 + 0.17, y: sY}); }
    // apple orchard in the poultry yard (NO trees anywhere in the goat pen)
    for (const [x, z] of ORCH) { const y = gh(x, z); cyl(B, 0x5b4128, x, y + 1.1, z, 0.18, 2.2, 0, 0, 0, 0.18); ell(B, 0x3a6e2e, x, y + 2.8, z, 1.6, 1.3, 1.6); ell(B, 0x467f36, x + 0.6, y + 3.2, z - 0.5, 1.0, 0.9, 1.0);
      for (let k = 0; k < 8; k++) { const a = rnd() * 6.28, h = rr(2.2, 3.8); ell(B, 0xc0262a, x + Math.cos(a) * 1.55, y + h * 0.9, z + Math.sin(a) * 1.55, 0.13, 0.13, 0.13, 0, 0, 0, true); } }
    // small details: pumpkin patch by the lane, milk cans by the barn, a red wagon
    for (let k = 0; k < 10; k++) { const x = 6 + (k % 5) * 1.3, z = 52 - Math.floor(k / 5) * 1.3; ell(B, 0xe0761e, x, gh(x, z) + 0.28, z, 0.38, 0.28, 0.38, 0, 0, 0, true); }
    for (let k = 0; k < 3; k++) { const x = -6 - k * 0.6, z = 0.4; cyl(B, 0xc9ccd0, x, gh(x, z) + 0.4, z, 0.2, 0.8); }
    { const x = 8.5, z = 1.5, y = gh(x, z); box(B, 0xb22a20, x, y + 0.9, z, 3.2, 0.5, 1.6); for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(B, 0x2b2b2b, x + s * 1.1, y + 0.45, z + t * 0.85, 0.42, 0.1, Math.PI / 2); box(B, 0xd8b85e, x, y + 1.3, z, 3.0, 0.4, 1.4); }
    const SG = B.build(); const sm = new THREE.Mesh(SG, new THREE.MeshLambertMaterial({vertexColors: true})); sm.castShadow = sm.receiveShadow = true; sm.name = 'farm-static'; g.add(sm);
    stats.tris += SG.attributes.position.count / 3; stats.staticTris = SG.attributes.position.count / 3; stats.meshes++;
    // woven-wire mesh panels around the goat pen (alpha-tested texture), keeps the goats in and away from the trees
    { const t = wireTex(THREE); const parts = []; const P = rect(PENS.goats);
      for (let s = 0; s < 4; s++) { const [ax, az] = P[s], [bx2, bz2] = P[s + 1], L = Math.hypot(bx2 - ax, bz2 - az), n = Math.ceil(L / 2.2);
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = ax + (bx2 - ax) * t0, z0 = az + (bz2 - az) * t0, x1 = ax + (bx2 - ax) * t1, z1 = az + (bz2 - az) * t1, y0 = gh(x0, z0), y1 = gh(x1, z1), seg = L / n;
          parts.push([x0, y0 + 0.05, z0, x1, y1 + 0.05, z1, x1, y1 + 1.2, z1, x0, y0 + 1.2, z0, seg]); } }
      const pos = [], uv = [], idx = []; parts.forEach((p, k) => { const b = k * 4; pos.push(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11]); const u = p[12] / 0.2; uv.push(0, 0, u, 0, u, 6, 0, 6); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const WG = new THREE.BufferGeometry(); WG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); WG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); WG.setIndex(idx); WG.computeVertexNormals();
      const wm = new THREE.Mesh(WG, new THREE.MeshLambertMaterial({map: t, transparent: false, alphaTest: 0.4, side: THREE.DoubleSide})); wm.name = 'farm-goat-wire'; g.add(wm); stats.tris += idx.length / 3; stats.meshes++; }
    // signs: barn front + entrance arch + a pen name board for each enclosure
    const sTex = signTex(THREE, 'RAYNHAM FARM', 'Est. 2026 \u00b7 Raynham, Massachusetts');
    const sMat = new THREE.MeshLambertMaterial({map: sTex}); const SPG = new THREE.PlaneGeometry(1, 0.25);
    const s1 = new THREE.Mesh(SPG, sMat); s1.scale.set(8, 8, 1); s1.position.set(bx, y0 + DH + 1.15, fz + 0.14); g.add(s1);
    const s2 = new THREE.Mesh(SPG, sMat); s2.scale.set(7.6, 7.6, 1); s2.position.set(0, ay + 4.45, HZ + 0.25); g.add(s2);
    const s2b = new THREE.Mesh(SPG, sMat); s2b.scale.set(7.6, 7.6, 1); s2b.position.set(0, ay + 4.45, HZ - 0.25); s2b.rotation.y = Math.PI; g.add(s2b);
    const PB = new Builder();
    for (const [k, lab] of [['goats', 'GOAT PEN'], ['donkey', 'DONKEYS'], ['cows', 'COW PASTURE'], ['horses', 'HORSE PASTURE'], ['yard', 'CHICKENS \u00b7 PEACOCKS \u00b7 PHEASANTS \u00b7 GUINEA HENS \u00b7 TURKEYS']]) {
      const p = PENS[k], x = (p.x0 + p.x1) / 2 + (k === 'yard' ? 9 : 0), z = p.z1 + 0.35, y = gh(x, z); const tt = signTex(THREE, lab); const m = new THREE.Mesh(SPG, new THREE.MeshLambertMaterial({map: tt})); const w = k === 'yard' ? 6 : 3.2; m.scale.set(w, w, 1); m.position.set(x, y + 1.75 + w * 0.06, z); g.add(m);
      box(PB, WOODD, x - w * 0.42, y + 1, z - 0.05, 0.12, 2.0 + w * 0.12, 0.12); box(PB, WOODD, x + w * 0.42, y + 1, z - 0.05, 0.12, 2.0 + w * 0.12, 0.12); stats.meshes++; }
    const pm = new THREE.Mesh(PB.build(), new THREE.MeshLambertMaterial({vertexColors: true})); g.add(pm); stats.meshes += 4;
    // collisions (barn, silo, coop, sheds, deck posts) and the deck/stair floors
    const wl = W3D.walls; if (Array.isArray(wl)) { const wb = (x0, x1, z0, z1, y0b, h) => wl.push({x0: FX + x0, x1: FX + x1, z0: FZ + z0, z1: FZ + z1, y0: y0b - 2, y1: y0b + h, farm: 1});
      wb(bx - bw / 2, bx + bw / 2, bz - bd / 2, bz + bd / 2, y0, 14); wb(SILO.x - SILO.r, SILO.x + SILO.r, SILO.z - SILO.r, SILO.z + SILO.r, sy, 15);
      for (const o of [COOP, NEST]) wb(o.x - o.w / 2, o.x + o.w / 2, o.z - o.d / 2, o.z + o.d / 2, gh(o.x, o.z), 3.5); }
    const fl = W3D.floors; if (Array.isArray(fl)) { fl.push({x0: FX + DECK.x - 3.1, x1: FX + DECK.x + 3.1, z0: FZ + DECK.z - 3.1, z1: FZ + DECK.z + 3.1, y: dy + DH2, farm: 1}); for (const s of steps) fl.push(Object.assign(s, {farm: 1})); }
    return dy + DH2;
  }

  /* ---------- animals: one merged body + one merged head per breed, drawn as InstancedMesh ---------- */
  function spots(B, c, cx, cy, cz, a, b, d, n, r, upOnly) { for (let k = 0; k < n; k++) { const u = rr(-1, 1), th = rnd() * 6.283; let nx = Math.sqrt(1 - u * u) * Math.cos(th), ny = u, nz = Math.sqrt(1 - u * u) * Math.sin(th);
      if (upOnly && ny < -0.35) ny = -ny; const rs = r * rr(0.7, 1.3); ell(B, c, cx + nx * a * 0.93, cy + ny * b * 0.93, cz + nz * d * 0.93, rs, rs * 0.75, rs, 0, 0, 0, true); } }
  const leg2 = (B, c, x, len, r, sp) => { for (const s of [-1, 1]) cyl(B, c, x, len / 2, s * sp, r, len); };
  const leg4 = (B, c, fx, bx, len, r, sp) => { for (const x of [fx, bx]) for (const s of [-1, 1]) cyl(B, c, x, len / 2, s * sp, r, len, 0, 0, 0); };
  const eyes = (B, x, y, sp, r) => { for (const s of [-1, 1]) ell(B, 0x111111, x, y, s * sp, r, r, r, 0, 0, 0, true); };

  // every breed returns {body, head, pivot:[x,y,z], scale, kind}
  function hen(o) { const b = new Builder(), h = new Builder(); const BC = o.body, S = o.s || 1;
    ell(b, BC, 0, 0.3, 0, 0.21, 0.16, 0.14); ell(b, o.wing || BC, -0.02, 0.31, 0.11, 0.13, 0.08, 0.04); ell(b, o.wing || BC, -0.02, 0.31, -0.11, 0.13, 0.08, 0.04);
    cone(b, o.tail || BC, -0.2, 0.42, 0, 0.09, 0.22, 0, 0, 0.9); if (o.speck) spots(b, o.speck, 0, 0.3, 0, 0.21, 0.16, 0.14, 16, 0.026, true);
    leg2(b, 0xe0b23a, 0.02, 0.16, 0.014, 0.05);
    ell(h, o.neck || BC, 0.02, 0.06, 0, 0.065, 0.1, 0.06); ell(h, o.neck || BC, 0.06, 0.15, 0, 0.065, 0.065, 0.06); eyes(h, 0.1, 0.17, 0.045, 0.011);
    cone(h, 0xe7b43a, 0.14, 0.14, 0, 0.022, 0.07, 0, 0, -Math.PI / 2); for (let k = 0; k < 3; k++) ell(h, 0xd0201b, 0.03 + k * 0.03, 0.22 - k * 0.004, 0, 0.022, 0.035 * (o.comb || 1), 0.012);
    ell(h, 0xd0201b, 0.11, 0.09, 0, 0.018, 0.03 * (o.comb || 1), 0.012);
    return {body: b.build(), head: h.build(), pivot: [0.13, 0.36, 0], scale: S, kind: o.kind || 'chicken'}; }
  function rooster() { const b = new Builder(), h = new Builder();
    ell(b, 0xb4471b, 0, 0.36, 0, 0.22, 0.17, 0.15); ell(b, 0x2a3d2a, -0.02, 0.33, 0.12, 0.14, 0.08, 0.04); ell(b, 0x2a3d2a, -0.02, 0.33, -0.12, 0.14, 0.08, 0.04); ell(b, 0x1b2a22, 0.02, 0.24, 0, 0.16, 0.08, 0.12);
    for (let k = 0; k < 5; k++) { const a = 0.4 + k * 0.22; beam(b, k % 2 ? 0x173528 : 0x0f1f19, [-0.15, 0.42, (k - 2) * 0.02], [-0.15 - Math.cos(a) * 0.34, 0.42 + Math.sin(a) * 0.38, (k - 2) * 0.03], 0.06, 0.02); }
    ell(b, 0xd98a2a, 0.15, 0.5, 0, 0.09, 0.1, 0.09); leg2(b, 0xe0b23a, 0.02, 0.2, 0.017, 0.055); for (const s of [-1, 1]) cone(b, 0xe0b23a, -0.01, 0.06, s * 0.055, 0.01, 0.04, 0, 0, Math.PI / 2);
    ell(h, 0xe39a33, 0.02, 0.06, 0, 0.07, 0.11, 0.065); ell(h, 0xb4471b, 0.07, 0.16, 0, 0.07, 0.07, 0.065); eyes(h, 0.11, 0.18, 0.05, 0.012); cone(h, 0xe7b43a, 0.16, 0.15, 0, 0.024, 0.08, 0, 0, -Math.PI / 2);
    for (let k = 0; k < 5; k++) ell(h, 0xe0141a, 0.0 + k * 0.035, 0.25 + Math.sin(k * 0.8) * 0.02, 0, 0.024, 0.06, 0.012); ell(h, 0xe0141a, 0.12, 0.08, 0, 0.022, 0.05, 0.014);
    return {body: b.build(), head: h.build(), pivot: [0.15, 0.48, 0], scale: 1.15, kind: 'rooster'}; }
  function chick() { const b = new Builder(), h = new Builder(); ell(b, 0xf6d64a, 0, 0.1, 0, 0.08, 0.07, 0.065); leg2(b, 0xe39a33, 0.01, 0.05, 0.007, 0.025);
    ell(h, 0xf8de62, 0.03, 0.04, 0, 0.05, 0.05, 0.048); eyes(h, 0.06, 0.06, 0.03, 0.008); cone(h, 0xe39a33, 0.085, 0.04, 0, 0.012, 0.035, 0, 0, -Math.PI / 2);
    return {body: b.build(), head: h.build(), pivot: [0.06, 0.12, 0], scale: 1, kind: 'chick'}; }
  function peacock(o) { const b = new Builder(), h = new Builder(), N = o.white ? 0xf4f4f0 : 0x1446c4, W = o.white ? 0xebebe6 : 0x8a6a42;
    ell(b, N, 0, 0.62, 0, 0.3, 0.2, 0.16); ell(b, W, -0.08, 0.64, 0.13, 0.22, 0.13, 0.05); ell(b, W, -0.08, 0.64, -0.13, 0.22, 0.13, 0.05); leg2(b, 0x8f8f8f, 0.02, 0.48, 0.02, 0.06);
    if (o.fan) { const R = 1.05; const fan = new (T()).CircleGeometry(R, 22, Math.PI * -0.05, Math.PI * 1.1); b.add(fan, o.white ? 0xf2f2ee : 0x1d6a55, M4(-0.3, 0.55, 0, 0.08, Math.PI / 2, 0));
      const ring = new (T()).CircleGeometry(R * 0.78, 22, Math.PI * -0.05, Math.PI * 1.1); b.add(ring, o.white ? 0xfafaf7 : 0x2b8a5e, M4(-0.29, 0.55, 0, 0.08, Math.PI / 2, 0));
      const circ = unit().circ; for (const [rad, n] of [[0.42, 6], [0.68, 9], [0.95, 12]]) for (let k = 0; k < n; k++) { const a = -0.05 * Math.PI + (k + 0.5) / n * 1.1 * Math.PI, yy = 0.55 + Math.sin(a) * rad * Math.cos(0.08), zz = Math.cos(a) * rad, xx = -0.27 + Math.sin(a) * rad * Math.sin(0.08) * -1;
        if (o.white) { b.add(circ, 0xffffff, M4(xx, yy, zz, 0, Math.PI / 2, 0, 0.09, 0.11, 1)); continue; }
        b.add(circ, 0xc49a2a, M4(xx + 0.006, yy, zz, 0.08, Math.PI / 2, 0, 0.085, 0.1, 1)); b.add(circ, 0x0b2a8a, M4(xx + 0.018, yy, zz, 0.08, Math.PI / 2, 0, 0.045, 0.055, 1)); } }
    else { ell(b, o.white ? 0xf1f1ec : 0x2c7a3a, -0.75, 0.48, 0, 0.6, 0.06, 0.14, 0, 0, 0.12); if (!o.white) for (let k = 0; k < 6; k++) ell(b, 0x0a1d6e, -0.4 - k * 0.12, 0.54 - k * 0.012, 0, 0.035, 0.02, 0.05, 0, 0, 0, true); }
    cyl(h, N, 0.02, 0.15, 0, 0.055, 0.34, 0, 0, -0.25); ell(h, N, 0.08, 0.34, 0, 0.065, 0.06, 0.055); eyes(h, 0.12, 0.36, 0.04, 0.01); for (const s of [-1, 1]) ell(h, 0xffffff, 0.115, 0.345, s * 0.042, 0.02, 0.008, 0.004);
    cone(h, 0x9a9a8a, 0.16, 0.33, 0, 0.016, 0.06, 0, 0, -Math.PI / 2); for (let k = -2; k <= 2; k++) { beam(h, N, [0.07, 0.38, k * 0.012], [0.04, 0.5, k * 0.02], 0.008); ell(h, N, 0.04, 0.5, k * 0.02, 0.016, 0.016, 0.016, 0, 0, 0, true); }
    return {body: b.build(), head: h.build(), pivot: [0.22, 0.72, 0], scale: 1, kind: o.white ? 'peacock-white' : 'peacock'}; }
  function pheasant() { const b = new Builder(), h = new Builder();
    ell(b, 0xb5612a, 0, 0.3, 0, 0.24, 0.13, 0.11); spots(b, 0x5a2d14, 0, 0.3, 0, 0.24, 0.13, 0.11, 22, 0.02, true); ell(b, 0x8f8a6e, -0.03, 0.32, 0.09, 0.14, 0.07, 0.03); ell(b, 0x8f8a6e, -0.03, 0.32, -0.09, 0.14, 0.07, 0.03);
    beam(b, 0x9a6a3a, [-0.18, 0.34, 0], [-0.75, 0.52, 0], 0.05, 0.035); beam(b, 0x5c3d22, [-0.18, 0.345, 0.012], [-0.62, 0.48, 0.012], 0.03, 0.01); for (let k = 1; k < 6; k++) beam(b, 0x3a2614, [-0.18 - k * 0.095, 0.34 + k * 0.03, 0.019], [-0.18 - k * 0.095 - 0.012, 0.34 + k * 0.03 + 0.004, 0.019], 0.055, 0.004);
    leg2(b, 0x9a8a7a, 0.02, 0.18, 0.012, 0.045);
    cyl(h, 0xf4f4f0, 0.0, 0.04, 0, 0.055, 0.03); cyl(h, 0x0d5a3a, 0.02, 0.09, 0, 0.048, 0.1, 0, 0, -0.3); ell(h, 0x1a4a6a, 0.05, 0.16, 0, 0.055, 0.05, 0.048); ell(h, 0xd11b1b, 0.07, 0.165, 0, 0.035, 0.04, 0.05);
    eyes(h, 0.085, 0.175, 0.048, 0.009); cone(h, 0xd9c79a, 0.11, 0.155, 0, 0.014, 0.05, 0, 0, -Math.PI / 2); for (const s of [-1, 1]) cone(h, 0x0d4a2e, 0.02, 0.21, s * 0.025, 0.012, 0.05, 0, 0, 0.9);
    return {body: b.build(), head: h.build(), pivot: [0.17, 0.36, 0], scale: 1, kind: 'pheasant'}; }
  function guinea() { const b = new Builder(), h = new Builder(); const SL = 0x3b4350;
    ell(b, SL, 0, 0.3, 0, 0.22, 0.18, 0.17); ell(b, SL, -0.16, 0.3, 0, 0.1, 0.12, 0.13); spots(b, 0xf6f6f2, 0, 0.3, 0, 0.22, 0.18, 0.17, 34, 0.016, false); spots(b, 0xf6f6f2, -0.16, 0.3, 0, 0.1, 0.12, 0.13, 10, 0.012, false);
    leg2(b, 0x8a7a6a, 0.02, 0.15, 0.012, 0.05);
    cyl(h, 0x56627a, 0.02, 0.06, 0, 0.028, 0.12, 0, 0, -0.3); ell(h, 0xdfe6ee, 0.05, 0.14, 0, 0.045, 0.045, 0.04); ell(h, 0x2e5fa8, 0.035, 0.12, 0, 0.03, 0.025, 0.042);
    cone(h, 0xb08a5a, 0.045, 0.2, 0, 0.018, 0.06, 0, 0, 0.3); for (const s of [-1, 1]) ell(h, 0xc4261d, 0.075, 0.1, s * 0.018, 0.012, 0.022, 0.008); eyes(h, 0.075, 0.15, 0.036, 0.008);
    cone(h, 0xd8b088, 0.1, 0.13, 0, 0.012, 0.04, 0, 0, -Math.PI / 2);
    return {body: b.build(), head: h.build(), pivot: [0.17, 0.36, 0], scale: 1, kind: 'guinea-hen'}; }
  function turkey() { const b = new Builder(), h = new Builder(); const BR = 0x3d2b1e;
    ell(b, BR, 0, 0.55, 0, 0.34, 0.28, 0.25); spots(b, 0x6a4a2a, 0, 0.55, 0, 0.34, 0.28, 0.25, 18, 0.04, true); ell(b, 0x1e1712, 0.24, 0.55, 0, 0.12, 0.16, 0.17);
    const fan = new (T()).CircleGeometry(0.55, 16, Math.PI * 0.02, Math.PI * 0.96); b.add(fan, 0x4a3324, M4(-0.3, 0.6, 0, 0.12, Math.PI / 2, 0)); const band = new (T()).RingGeometry(0.48, 0.56, 16, 1, Math.PI * 0.02, Math.PI * 0.96); b.add(band, 0xc9a26a, M4(-0.29, 0.6, 0, 0.12, Math.PI / 2, 0));
    beam(b, 0x101010, [0.3, 0.5, 0], [0.33, 0.32, 0], 0.025); leg2(b, 0xb07a5a, 0.02, 0.34, 0.022, 0.08);
    cyl(h, 0x7f9fc8, 0.03, 0.1, 0, 0.04, 0.22, 0, 0, -0.25); ell(h, 0x7f9fc8, 0.08, 0.24, 0, 0.06, 0.06, 0.055); ell(h, 0xc0221b, 0.08, 0.14, 0, 0.035, 0.07, 0.03);
    beam(h, 0xc0221b, [0.12, 0.27, 0], [0.16, 0.18, 0], 0.02); eyes(h, 0.11, 0.26, 0.045, 0.01); cone(h, 0xd8c79a, 0.15, 0.23, 0, 0.016, 0.05, 0, 0, -Math.PI / 2);
    return {body: b.build(), head: h.build(), pivot: [0.32, 0.7, 0], scale: 1, kind: 'turkey'}; }
  function goat(o) { const b = new Builder(), h = new Builder(), C = o.c, S = o.s || 1;
    ell(b, C, 0, 0.62, 0, 0.42, 0.23, 0.2); leg4(b, o.leg || C, 0.28, -0.28, 0.48, 0.035, 0.11); for (const x of [0.28, -0.28]) for (const s of [-1, 1]) cyl(b, 0x2b2520, x, 0.03, s * 0.11, 0.04, 0.06);
    if (o.spot) spots(b, o.spot, 0, 0.62, 0, 0.42, 0.23, 0.2, 9, 0.12, true); cone(b, C, -0.42, 0.75, 0, 0.04, 0.14, 0, 0, 0.7); if (o.udder) ell(b, 0xe9b9a8, -0.12, 0.42, 0, 0.09, 0.06, 0.08);
    cyl(h, C, 0.05, 0.12, 0, 0.08, 0.3, 0, 0, -0.55); ell(h, o.face || C, 0.17, 0.27, 0, 0.17, 0.09, 0.08, 0, 0, -0.45); ell(h, 0x2a2420, 0.3, 0.2, 0, 0.04, 0.035, 0.05); eyes(h, 0.17, 0.32, 0.075, 0.012);
    for (const s of [-1, 1]) { ell(h, o.ear || C, 0.08, 0.31, s * 0.1, 0.09, 0.025, 0.045, s * 0.4, 0, -0.2); cone(h, 0x8a7a62, 0.05, 0.43, s * 0.04, 0.02, 0.18, 0, 0, 0.55); }
    cone(h, o.beard || 0xd8d2c4, 0.24, 0.12, 0, 0.03, 0.12, Math.PI, 0, 0);
    return {body: b.build(), head: h.build(), pivot: [0.36, 0.72, 0], scale: S, kind: 'goat'}; }
  function donkey() { const b = new Builder(), h = new Builder(), C = 0x8a8079, P = 0xe8e0d2, D = 0x3a3330;
    ell(b, C, 0, 1.0, 0, 0.62, 0.32, 0.27); ell(b, P, 0, 0.86, 0, 0.5, 0.18, 0.22); box(b, D, 0, 1.31, 0, 1.1, 0.04, 0.05); box(b, D, 0.38, 1.18, 0, 0.05, 0.3, 0.5);
    leg4(b, C, 0.42, -0.42, 0.78, 0.055, 0.15); for (const x of [0.42, -0.42]) for (const s of [-1, 1]) cyl(b, D, x, 0.05, s * 0.15, 0.06, 0.1);
    beam(b, C, [-0.6, 1.1, 0], [-0.72, 0.6, 0], 0.035); ell(b, D, -0.73, 0.55, 0, 0.04, 0.09, 0.04);
    beam(h, C, [0, 0, 0], [0.22, 0.42, 0], 0.22, 0.17); box(h, D, 0.08, 0.27, 0, 0.42, 0.08, 0.04, 0, 0, 1.08); ell(h, C, 0.34, 0.47, 0, 0.26, 0.11, 0.1, 0, 0, -0.55); ell(h, P, 0.52, 0.34, 0, 0.09, 0.07, 0.085);
    eyes(h, 0.3, 0.55, 0.095, 0.016); for (const s of [-1, 1]) { ell(h, C, 0.18, 0.76, s * 0.07, 0.045, 0.21, 0.035, s * 0.12, 0, 0.18); ell(h, D, 0.15, 0.94, s * 0.075, 0.03, 0.05, 0.03); }
    return {body: b.build(), head: h.build(), pivot: [0.52, 1.12, 0], scale: 1, kind: 'donkey'}; }
  function horse(o) { const b = new Builder(), h = new Builder(), C = o.c, M = o.mane, L = o.leg || C;
    ell(b, C, 0, 1.38, 0, 0.88, 0.4, 0.33); leg4(b, L, 0.6, -0.6, 1.1, 0.07, 0.19); for (const x of [0.6, -0.6]) for (const s of [-1, 1]) cyl(b, 0x2a2622, x, 0.05, s * 0.19, 0.08, 0.1);
    if (o.dapple) spots(b, o.dapple, 0, 1.38, 0, 0.88, 0.4, 0.33, 20, 0.07, true); if (o.sock) for (const s of [-1, 1]) cyl(b, 0xf2f0ea, 0.6, 0.2, s * 0.19, 0.075, 0.3);
    beam(b, M, [-0.86, 1.5, 0], [-1.05, 0.75, 0], 0.11, 0.12); ell(b, M, -1.06, 0.72, 0, 0.08, 0.14, 0.08);
    beam(h, C, [-0.05, -0.05, 0], [0.32, 0.6, 0], 0.32, 0.24); box(h, M, 0.1, 0.32, 0, 0.78, 0.12, 0.06, 0, 0, 1.05); ell(h, C, 0.5, 0.62, 0, 0.36, 0.13, 0.12, 0, 0, -0.75); ell(h, 0x3a2f28, 0.72, 0.36, 0, 0.1, 0.09, 0.1);
    if (o.blaze) box(h, 0xf5f2ea, 0.5, 0.62, 0, 0.42, 0.03, 0.245, 0, 0, -0.75); eyes(h, 0.42, 0.72, 0.11, 0.02); for (const s of [-1, 1]) cone(h, C, 0.32, 0.86, s * 0.06, 0.035, 0.14, s * 0.15, 0, 0.1);
    return {body: b.build(), head: h.build(), pivot: [0.7, 1.55, 0], scale: 1, kind: 'horse'}; }
  function cow(o) { const b = new Builder(), h = new Builder(), C = o.c;
    ell(b, C, 0, 1.08, 0, 0.92, 0.46, 0.4); if (o.patch) spots(b, o.patch, 0, 1.08, 0, 0.92, 0.46, 0.4, 12, 0.22, false); if (o.belly) ell(b, o.belly, 0.05, 0.82, 0, 0.6, 0.18, 0.3);
    leg4(b, o.leg || C, 0.58, -0.58, 0.72, 0.08, 0.22); for (const x of [0.58, -0.58]) for (const s of [-1, 1]) cyl(b, 0x2a2622, x, 0.05, s * 0.22, 0.09, 0.1);
    if (o.udder) { ell(b, 0xeaa8a0, -0.35, 0.68, 0, 0.18, 0.13, 0.16); for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(b, 0xe39890, -0.35 + s * 0.07, 0.55, t * 0.07, 0.02, 0.08); }
    beam(b, C, [-0.9, 1.35, 0], [-0.98, 0.65, 0], 0.04); ell(b, 0x2a2622, -0.98, 0.6, 0, 0.05, 0.1, 0.05);
    beam(h, C, [-0.1, 0, 0], [0.2, 0.08, 0], 0.4, 0.34); ell(h, o.face || C, 0.38, 0.04, 0, 0.26, 0.17, 0.16, 0, 0, -0.5); ell(h, o.muzzle || 0xd8a8a0, 0.56, -0.1, 0, 0.1, 0.09, 0.12); eyes(h, 0.38, 0.14, 0.15, 0.02);
    for (const s of [-1, 1]) { ell(h, o.ear || C, 0.24, 0.14, s * 0.2, 0.05, 0.03, 0.12, s * 0.3); if (o.horn) cone(h, 0xe8e2cc, 0.26, 0.24, s * 0.12, 0.03, 0.15, s * -0.8, 0, 0); }
    if (o.patchHead) spots(h, o.patchHead, 0.38, 0.04, 0, 0.26, 0.17, 0.16, 3, 0.09);
    return {body: b.build(), head: h.build(), pivot: [0.8, 1.25, 0], scale: 1, kind: 'cow'}; }

  // breed list: [factory, count, pen, speed, wanderR, peck(head down) angle]
  function breeds() { const L = LITE ? 0.6 : 1, n = k => Math.max(2, Math.round(k * L));
    return [
      [() => hen({body: 0x8b3518, tail: 0x3a1608, wing: 0x6e2810, kind: 'hen-rhode-island-red'}), n(16), 'yard', 0.45, 1.0],
      [() => hen({body: 0xf4f1ea, tail: 0xf4f1ea, wing: 0xe8e4da, comb: 1.5, kind: 'hen-white-leghorn'}), n(14), 'yard', 0.45, 1.0],
      [() => hen({body: 0x5a3220, speck: 0xf3efe6, wing: 0x4a2818, neck: 0x6a3a22, kind: 'hen-speckled-sussex'}), n(12), 'yard', 0.45, 1.0],
      [() => hen({body: 0x2b2b2e, speck: 0xe8e4dc, kind: 'hen-barred-rock'}), n(8), 'yard', 0.45, 1.0],
      [rooster, n(6), 'yard', 0.5, 0.8],
      [chick, n(18), 'yard', 0.3, 1.1],
      [() => peacock({fan: true}), n(7), 'farm', 0.35, 0.5],
      [() => peacock({fan: false}), n(7), 'farm', 0.45, 0.8],
      [() => peacock({fan: true, white: true}), n(3), 'farm', 0.35, 0.5],
      [pheasant, n(14), 'farm', 0.5, 1.0],
      [guinea, n(18), 'farm', 0.55, 1.0],
      [turkey, n(10), 'farm', 0.4, 0.9],
      [() => goat({c: 0xf0ede4, beard: 0xe6e0d2, udder: 1}), n(5), 'goats', 0.5, 0.9],
      [() => goat({c: 0x7a4a26, face: 0x5a3418, ear: 0x5a3418, leg: 0x3a2414, beard: 0x3a2414}), n(4), 'goats', 0.5, 0.9],
      [() => goat({c: 0xf2eee6, spot: 0x8a5a2e, beard: 0xd8cbb4}), n(4), 'goats', 0.5, 0.9],
      [() => goat({c: 0x3a3634, face: 0x5a5450, s: 0.72, beard: 0x2a2624}), n(4), 'goats', 0.55, 0.9],
      [donkey, n(6), 'donkey', 0.55, 0.9],
      [() => horse({c: 0x6b3a1e, mane: 0x151210, leg: 0x1d1714, blaze: 1}), n(3), 'horses', 0.9, 0.95],
      [() => horse({c: 0x9a4a1e, mane: 0x7a3814, sock: 1}), n(2), 'horses', 0.9, 0.95],
      [() => horse({c: 0xd9b25e, mane: 0xf3eedf, blaze: 1}), n(2), 'horses', 0.9, 0.95],
      [() => horse({c: 0xdcdcd8, mane: 0xbfbfbb, dapple: 0x9a9a98}), n(2), 'horses', 0.9, 0.95],
      [() => cow({c: 0xf6f4ef, patch: 0x151515, patchHead: 0x151515, udder: 1, muzzle: 0xe0a8a0, kind: 'holstein'}), n(6), 'cows', 0.45, 1.0],
      [() => cow({c: 0xb07a45, muzzle: 0x2e2620, leg: 0x7a5232, udder: 1, horn: 1}), n(3), 'cows', 0.45, 1.0],
      [() => cow({c: 0x8a3a1c, face: 0xf4f0e6, belly: 0xf1ece2, muzzle: 0xf0d6cc, horn: 1}), n(3), 'cows', 0.45, 1.0]
    ]; }
  const KINDNAME = {'hen-rhode-island-red': 'chicken', 'hen-white-leghorn': 'chicken', 'hen-speckled-sussex': 'chicken', 'hen-barred-rock': 'chicken', rooster: 'chicken', chick: 'chicken', 'peacock-white': 'peacock'};
  function penBox(k) { if (k === 'farm') return {x0: -26, x1: 26, z0: 6, z1: 50, alt: [{x0: -30, x1: 30, z0: -2, z1: 6}, {x0: -66, x1: -34, z0: 51, z1: 54}]}; return PENS[k]; }
  const AVOID = [[COOP.x, COOP.z, 4.6], [NEST.x, NEST.z, 3.6], [GSHED.x, GSHED.z, 5], [-58, 38, 1.6], [6, 38, 1.4], [-46, 30, 1.6], [48, 26, 1.6], ...ORCH.map(p => [p[0], p[1], 0.6])];
  function pickIn(p, inset) { for (let t = 0; t < 30; t++) { const x = rr(p.x0 + inset, p.x1 - inset), z = rr(p.z0 + inset, p.z1 - inset); if (!AVOID.some(a => Math.hypot(x - a[0], z - a[1]) < a[2])) return [x, z]; } return [(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2 + 4]; }

  function buildAnimals(THREE, g) {
    const mat = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
    for (const [fac, count, pen, speed, peck] of breeds()) {
      const d = fac(); const p = pen === 'farm' ? penBox('yard') : PENS[pen]; const inset = d.kind === 'horse' || d.kind === 'cow' ? 2.2 : d.kind === 'donkey' || d.kind === 'goat' ? 1.4 : 0.8;
      const body = new THREE.InstancedMesh(d.body, mat, count), head = new THREE.InstancedMesh(d.head, mat, count);
      body.frustumCulled = head.frustumCulled = false; body.castShadow = head.castShadow = true; body.name = 'farm-' + d.kind; head.name = 'farm-' + d.kind + '-head';
      body.instanceMatrix.setUsage(THREE.DynamicDrawUsage); head.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const A = []; for (let i = 0; i < count; i++) { const [x, z] = pickIn(p, inset); const [tx, tz] = pickIn(p, inset); A.push({x, z, tx, tz, rot: rnd() * 6.28, wait: rr(0, 6), ph: rnd() * 6.28, sp: speed * rr(0.75, 1.25), s: d.scale * rr(0.9, 1.08), pitch: 0, want: 0}); }
      g.add(body); g.add(head); animGroups.push({body, head, d, A, p, inset, peck, quad: /goat|donkey|horse|cow/.test(d.kind)});
      const nm = KINDNAME[d.kind] || d.kind.replace(/-.*/, ''); stats.kinds[nm] = (stats.kinds[nm] || 0) + count; stats.animals += count;
      const pt = (d.body.attributes.position.count + d.head.attributes.position.count) / 3; stats.per = stats.per || {}; stats.per[d.kind] = Math.round(pt); stats.tris += pt * count; stats.meshes += 2; }
    stats.tris = Math.round(stats.tris);
  }
  /* real animal models (CC0 mint.gg library via /raynham/vr/w3d/fp-animals.js): one textured InstancedMesh per breed replaces the
     simple body+head pair; the same pen logic drives it, walking legs come from the shared vertex shader. */
  const REALM = [['farm-hen', 2], ['farm-chicken', 2], ['brahma-chicken', 2], ['barred-rock-chicken', 2], ['rooster', 2], ['baby-chick', 0],
    ['peacock', 2], ['peacock', 2], ['peacock-white', 2], ['ring-necked-pheasant', 2], ['guinea-fowl', 2], ['wild-turkey', 2],
    ['farm-goat', 4], ['nubian-goat', 4], ['boer-goat', 4], ['pygmy-goat', 4], ['donkey', 4],
    ['brown-horse', 4], ['thoroughbred-racehorse', 4], ['palomino-horse', 4], ['dapple-gray-horse', 4], ['dairy-cow', 4], ['brown-jersey-cow', 4], ['hereford-cow', 4]];
  function realFarm(THREE, g) {
    if (!window.FPAnimals || /[?&]blocky=1/.test(location.search) || animGroups.length !== REALM.length) return;
    stats.real = {}; stats.realTris = 0;
    animGroups.forEach((G, gi) => { const [name, legs] = REALM[gi];
      FPAnimals.load(name, legs).then(src => { const n = G.A.length, im = FPAnimals.instanced(src, n); im.count = n; im.name = G.body.name; im.castShadow = true;
        G.freq = (legs === 2 ? 11 : 8) / Math.sqrt(Math.max(0.3, src.size.z)); const big = src.size.z > 1.6 || src.size.y > 1.2; G.cull = (big ? 150 : 75) * (LITE ? 0.55 : 1);
        // model faces +Z in real metres; the pen logic faces +X and scales by d.scale, so undo both per instance
        const k = 1 / G.d.scale; G.fix = new THREE.Matrix4().makeTranslation(0, -0.08 * k, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(k, k, k));
        g.remove(G.body); g.remove(G.head); G.body = im; G.head.count = 0; g.add(im); G.real = name;
        stats.real[G.d.kind + (gi >= 12 && gi <= 15 ? '-' + (gi - 11) : '') + (gi === 7 ? '-nofan' : '')] = name; const tr = (src.geo.index ? src.geo.index.count : src.geo.attributes.position.count) / 3; stats.realTris += tr * n; stats.realMeshes = (stats.realMeshes || 0) + 1;
      }).catch(e => console.warn('farm real model', name, e && e.message)); }); }
  // per-frame animation (only when you are near the farm)
  let _m = null, _q, _e, _v, _s, _hm, _pv, _cw = null;
  function animate(dt, t) { const THREE = T(); if (!_m) { _m = new THREE.Matrix4(); _q = new THREE.Quaternion(); _e = new THREE.Euler(0, 0, 0, 'YXZ'); _v = new THREE.Vector3(); _s = new THREE.Vector3(); _hm = new THREE.Matrix4(); _pv = new THREE.Matrix4(); _cw = new THREE.Vector3(FX, 0, FZ); }
    const cam = AFRAME.scenes[0] && AFRAME.scenes[0].camera; if (cam) { cam.getWorldPosition(_cw); } const camx = _cw.x - FX, camz = _cw.z - FZ;
    for (const G of animGroups) { const {A, p, inset, d} = G; const pv = d.pivot; let nOut = 0; const cull2 = G.cull * G.cull;
      for (let i = 0; i < A.length; i++) { const a = A[i]; let moving = false;
        if (a.wait > 0) { a.wait -= dt; a.want = (Math.sin(t * (G.quad ? 0.4 : 3) + a.ph) > (G.quad ? -0.6 : -0.1)) ? -G.peck : 0; if (a.wait <= 0) { const q = pickIn(p, inset); a.tx = q[0]; a.tz = q[1]; } }
        else { const dx = a.tx - a.x, dz = a.tz - a.z, L = Math.hypot(dx, dz); if (L < 0.3) { a.wait = rr(G.quad ? 4 : 1.5, G.quad ? 14 : 6); }
          else { const want = Math.atan2(-dz, dx); let dr = want - a.rot; while (dr > Math.PI) dr -= 6.283; while (dr < -Math.PI) dr += 6.283; a.rot += Math.max(-dt * 2.2, Math.min(dt * 2.2, dr));
            if (Math.abs(dr) < 0.8) { const st = Math.min(L, a.sp * dt); a.x += Math.cos(a.rot) * st; a.z -= Math.sin(a.rot) * st; moving = true; } a.want = 0; } }
        // hard clamp: every animal stays inside its own fence
        a.x = Math.max(p.x0 + inset * 0.6, Math.min(p.x1 - inset * 0.6, a.x)); a.z = Math.max(p.z0 + inset * 0.6, Math.min(p.z1 - inset * 0.6, a.z));
        a.pitch += (a.want - a.pitch) * Math.min(1, dt * 4);
        const bob = moving ? Math.abs(Math.sin(t * (G.quad ? 6 : 12) + a.ph)) * (G.quad ? 0.04 : 0.025) : 0, y = gh(a.x, a.z) + 0.08 + bob;
        _e.set(0, a.rot, moving && !G.quad ? Math.sin(t * 12 + a.ph) * 0.06 : 0); _q.setFromEuler(_e); _s.set(a.s, a.s, a.s); _v.set(FX + a.x, y, FZ + a.z); _m.compose(_v, _q, _s); if (G.fix) { a.am = (a.am || 0) + ((moving ? 1 : 0) - (a.am || 0)) * 0.2; if ((a.x - camx) ** 2 + (a.z - camz) ** 2 > cull2) continue; _m.multiply(G.fix); const an = G.body.userData.anim; an.setXYZ(nOut, a.ph, a.am, G.freq); G.body.setMatrixAt(nOut++, _m); continue; } G.body.setMatrixAt(i, _m);
        _pv.makeTranslation(pv[0], pv[1], pv[2]); _hm.makeRotationZ(a.pitch + (G.quad ? 0 : Math.sin(t * 2 + a.ph) * 0.1)); _pv.multiply(_hm); _hm.multiplyMatrices(_m, _pv); G.head.setMatrixAt(i, _hm); }
      G.body.instanceMatrix.needsUpdate = true; G.head.instanceMatrix.needsUpdate = true; if (G.fix) { G.body.count = nOut; G.body.userData.anim.needsUpdate = true; } } }

  /* ---------- clear the world's instanced trees off the farm (so nothing grows inside the goat pen or pastures) ---------- */
  function clearTrees() { let removed = 0; const pad = 6;
    for (const im of W3D.root.children) { if (!im.isInstancedMesh || im.count < 200 || /^farm-/.test(im.name)) continue; const e = im.instanceMatrix.array; let ch = false;
      for (let i = 0; i < im.count; i++) { const o = i * 16; if (e[o] === 0 && e[o + 5] === 0) continue; const x = e[o + 12] - FX, z = e[o + 14] - FZ;
        if (x > -HX - pad && x < HX + pad && z > -HZ - pad && z < DECK.z + 6) { for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[o + k] = 0; ch = true; removed++; } }
      if (ch) im.instanceMatrix.needsUpdate = true; }
    stats.treesCleared += removed; return removed; }
  // anything else already standing on the farm footprint? (reported in stats.clash; should be empty)
  function clashCheck(THREE) { const out = [], b = new THREE.Box3(); const fx0 = FX - HX, fx1 = FX + HX, fz0 = FZ - HZ, fz1 = FZ + HZ;
    for (const c of W3D.root.children) { if (c === root || /^farm|terrain|ring|sky|pond|lake|night|street|water|beach|shore|grass|cloud/i.test(c.name || '') || c.isInstancedMesh) continue;
      try { b.setFromObject(c); } catch (e) { continue; } if (!isFinite(b.min.x)) continue; const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (sx > 1200 || sz > 1200) continue;
      if (b.max.x > fx0 && b.min.x < fx1 && b.max.z > fz0 && b.min.z < fz1) out.push((c.name || c.type) + ' ' + [b.min.x, b.max.x, b.min.z, b.max.z].map(Math.round).join(',')); }
    for (const w of (W3D.walls || [])) if (!w.farm && w.x1 > fx0 && w.x0 < fx1 && w.z1 > fz0 && w.z0 < fz1) out.push('wall ' + [w.x0, w.x1, w.z0, w.z1].map(Math.round).join(','));
    return out; }

  function build() {
    if (root || building) return root; const THREE = T(); if (!THREE || !W3D.root || !W3D.terrainH) return null; building = true; const t0 = performance.now();
    const g = new THREE.Group(); g.name = 'farm-fowling-pond'; seed = 1777;
    try { stats.clash = clashCheck(THREE); } catch (e) {}
    try { clearTrees(); } catch (e) { console.warn('farm trees', e); }
    stats.deckY = buildStatic(THREE, g); buildAnimals(THREE, g); try { realFarm(THREE, g); } catch (e) { console.warn('farm real', e); }
    W3D.root.add(g); root = g; building = false; animate(0.016, 0);
    stats.buildMs = Math.round(performance.now() - t0); stats.tris = Math.round(stats.tris);
    setTimeout(() => { try { clearTrees(); } catch (e) {} }, 8000);   // late-loading tree layers
    console.log('farm: Raynham Farm built at', FX, FZ, '-', stats.animals, 'animals', JSON.stringify(stats.kinds), stats.tris, 'tris,', stats.meshes, 'meshes,', stats.treesCleared, 'trees cleared in', stats.buildMs, 'ms' + (stats.clash.length ? ' clash: ' + stats.clash.join(' | ') : ''));
    return g; }

  /* ---------- tick: animate when near, hide when far ---------- */
  const camPos = (() => { let v = null; return () => { const sc = document.querySelector('a-scene'); if (!sc || !sc.camera) return null; v = v || new (T().Vector3)(); sc.camera.getWorldPosition(v); return v; }; })();
  let last = 0, chk = 0;
  function loop(now) { requestAnimationFrame(loop); if (!root) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if ((chk -= dt) <= 0) { chk = 0.5; const c = camPos(); const d = c ? Math.hypot(c.x - FX, c.z - FZ) : 1e9; root.visible = d < (LITE ? 500 : 750); active = d < 420; }
    if (root.visible && active) animate(dt, now / 1000); }

  /* ---------- spot, menu, arrival ---------- */
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 5000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const ready = () => !!(window.W3D_READY && W3D.root && W3D.terrainH && W3D.teleportTo && W3D.terrainH(FX, FZ) > 5);
  function go() { const run = () => { try { build(); } catch (e) { console.warn('farm build', e); } const y = stats.deckY;
      W3D.teleportTo(SPOT.x, y, SPOT.z, SPOT.yaw); try { const lc = document.querySelector('[camera]').components['look-controls']; if (lc) lc.pitchObject.rotation.x = -0.17; } catch (e) {}
      hud('Raynham Farm: barn, goat pen, chickens, peacocks, pheasants, guinea hens, turkeys, donkeys, horses and cows. Take the steps down to the gate'); };
    if (ready()) run(); else { const t = n => { if (ready()) run(); else if (n < 200) setTimeout(() => t(n + 1), 300); }; t(0); } }
  const KEY = 'farm', LABEL = 'Raynham Farm';
  const NAMES = ['farm', 'fowling-pond-farm', 'fp-farm', 'the-farm', 'barn', 'goat-pen', 'goats', 'chickens', 'peacocks', 'pheasants', 'guinea-hens', 'farm-animals'];
  try { window.FP_OPENHERITAGE_MENU = window.FP_OPENHERITAGE_MENU || []; const L = window.FP_OPENHERITAGE_MENU; if (!L.some(e => e[0] === KEY)) L.push([KEY, LABEL]); } catch (e) {}
  function boot() {
    if (!W3D.spots || !document.querySelector('a-scene')) return setTimeout(boot, 300);
    for (const n of NAMES) if (!W3D.spots[n] || n === KEY || n === 'fowling-pond-farm') W3D.spots[n] = go;
    const want = NAMES.includes((QS.get('spot') || '').toLowerCase());
    const wait = n => { if (!ready() || (W3D.arrival && W3D.arrival.active)) { if (n < 1200) setTimeout(() => wait(n + 1), 300); return; }
      if (want) setTimeout(go, 1200); else { const nearIv = setInterval(() => { if (root) return clearInterval(nearIv); const c = camPos(); if (c && Math.hypot(c.x - FX, c.z - FZ) < 900) { clearInterval(nearIv); try { build(); } catch (e) { console.warn('farm build', e); } } }, 1000); } };   /* Dec 6 2026 (load speed): built when you come within 900 m, not 5 s after launch */
    wait(0); requestAnimationFrame(loop);
    setTimeout(() => { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'); if (inbox && !document.querySelector('#ui button[data-w="' + KEY + '"]') && !document.querySelector('[data-w="jfv-oh-' + KEY + '"]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = KEY; b.textContent = LABEL; b.addEventListener('click', e => { e.stopPropagation(); go(); }); inbox.appendChild(b); } }, 15000);
  }
  boot();
  window.FP_FARM = {stats: () => Object.assign({built: !!root, at: {x: FX, z: FZ, halfX: HX, halfZ: HZ}, pens: PENS, active}, stats), go, root: () => root, spot: SPOT, groups: () => animGroups,
    check: () => { const out = {}; for (const G of animGroups) { const bad = G.A.filter(a => a.x < G.p.x0 || a.x > G.p.x1 || a.z < G.p.z0 || a.z > G.p.z1).length; out[G.d.kind] = {n: G.A.length, outside: bad}; } return out; }};
})();
