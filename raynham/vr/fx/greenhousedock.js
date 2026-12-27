/* Greenhouse + Pond Dock (the owner, Mon Nov 30 2026: "Where is the greenhouse and the dock in Raynham? If it's not built into the
   simulation, then build it into VR."). Public lakeside grounds on the ring road's south-east bend, below the pavilion walkway,
   on one axis across the road:
   - Greenhouse (inland side): a white-framed glasshouse (18 x 9 m, glass gable roof) on a brick plinth with a herringbone brick floor,
     timber raised beds of vegetables, herbs and flowers, potting benches with terracotta pots, a garden seat and two potted lemon trees.
   - Pond Dock (lake side): a weathered timber pier on pilings with a T-head, cleats, a bench, a life ring and a swim ladder, deck ~0.45 m
     above the water.
   A gravel path joins the greenhouse door to the road; a timber step joins the road verge to the dock. Floors and walls are local
   rectangles in the site's rotated frame (gHooks / bHooks), so walking, WASD and point-and-go work on both. Everything is merged per
   material (one mesh each), plants and pilings are instanced; trees / shrubs standing on the footprints are lifted out. Nothing touches
   the pond water, the shoreline, the ring road, the boats or any other site. Go-to: "Greenhouse" and "Pond Dock" (Raynham section). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const A = {x: 719.1, z: -319.1};   // T-184: moved to the new east-shore waterline (lake normal (-0.859, -0.512)); was x 557.6, z -409.3                    // ring-road frame on the bend (lake normal (-0.39, 0.921))
  const TH = Math.atan2(-0.859, -0.512), C = Math.cos(TH), S = Math.sin(TH);
  const WATER = 16.5, DECK = WATER + 0.45;
  const GH = {cz: -22, L: 18, D: 9, H: 3.2, rise: 2.1};  // greenhouse in the local frame (x along the road, +z toward the lake)
  const DK = {x: 1.2, z0: 24.0, z1: 50, hx: 4.6, hz0: 46.8};   // root on the beach, ~26 m out over the water
  const toLocal = (x, z) => { const dx = x - A.x, dz = z - A.z; return [dx * C - dz * S, dx * S + dz * C]; };
  const toWorld = (lx, lz) => [A.x + lx * C + lz * S, A.z - lx * S + lz * C];
  const st = W3D.greenhouseDock = {ready: false};
  let seed = 1130; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const floors = [], walls = [];

  function wait(fn) { const t0 = Date.now(); (function go() {
    if (window.W3D_READY && W3D.root && W3D.groundAt && W3D.terrainH && window.THREE) return setTimeout(fn, 1200);
    if (Date.now() - t0 > 240000) return; setTimeout(go, 300); })(); }

  /* ---------- textures ---------- */
  function cv(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const brickFloorTex = () => cv(512, (g, N) => { g.fillStyle = '#5e4436'; g.fillRect(0, 0, N, N); const u = N / 8;   // herringbone, mortar joints, muted reds
    for (let i = -2; i < 10; i++) for (let j = -2; j < 10; j++) { const x = i * u, y = j * u; for (const k of [0, 1]) {
      const v = R(); g.fillStyle = v < 0.3 ? '#8b5f4b' : v < 0.6 ? '#94695a' : v < 0.85 ? '#7c5243' : '#a07866';
      g.save(); g.translate(x + (j % 2) * u / 2, y); if (k) g.rotate(Math.PI / 2); g.fillRect(2, 2, u * 2 - 4, u - 4); g.restore(); } }
    for (let i = 0; i < 5000; i++) { g.fillStyle = 'rgba(' + (R() < 0.5 ? '40,28,20,' : '200,180,160,') + (R() * 0.12) + ')'; g.fillRect(R() * N, R() * N, 2, 2); } });
  const leafTex = () => cv(128, (g, N) => { g.fillStyle = '#5d8a3c'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 420; i++) { const x = R() * N, y = R() * N, a = R() * Math.PI, l = 4 + R() * 6, v = R();
      g.fillStyle = v < 0.3 ? '#4a7530' : v < 0.65 ? '#6c9a46' : v < 0.93 ? '#83ad55' : '#a8c676';
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, l * 0.5, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(40,70,25,.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); } });
  const brickWallTex = () => cv(256, (g, N) => { g.fillStyle = '#c9bfae'; g.fillRect(0, 0, N, N); const bw = N / 4, bh = N / 12;
    for (let r = 0; r < 12; r++) for (let c = -1; c < 5; c++) { const v = R(); g.fillStyle = v < 0.35 ? '#8a4b36' : v < 0.7 ? '#9c5a40' : v < 0.9 ? '#7a3f2e' : '#a86a4c';
      g.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4); } });
  const woodTex = (base, dark) => cv(256, (g, N) => { g.fillStyle = base; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) { const y = R() * N; g.strokeStyle = 'rgba(' + dark + ',' + (0.12 + R() * 0.25) + ')'; g.lineWidth = 0.6 + R() * 1.4; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(N * 0.3, y + R() * 4 - 2, N * 0.7, y + R() * 4 - 2, N, y); g.stroke(); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(' + dark + ',.35)'; g.beginPath(); g.ellipse(R() * N, R() * N, 3 + R() * 4, 1.5 + R() * 2, 0, 0, 7); g.fill(); } });
  const deckTex = () => cv(256, (g, N) => { const pw = N / 8;   // weathered silver-grey boards with dark gaps (boards run across the deck)
    for (let i = 0; i < 8; i++) { const v = R(); g.fillStyle = v < 0.3 ? '#8d8576' : v < 0.6 ? '#9b9383' : v < 0.85 ? '#7f786b' : '#a59b86'; g.fillRect(0, i * pw, N, pw);
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(60,54,44,' + (R() * 0.25) + ')'; g.fillRect(R() * N, i * pw + R() * pw, 10 + R() * 40, 1); }
      g.fillStyle = '#2d2a24'; g.fillRect(0, i * pw, N, 2); g.fillStyle = '#4a463e'; for (const x of [N * 0.12, N * 0.88]) { g.fillRect(x, i * pw + pw * 0.3, 2, 2); g.fillRect(x, i * pw + pw * 0.7, 2, 2); } } });
  const soilTex = () => cv(128, (g, N) => { g.fillStyle = '#3b2a1e'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = v < 0.4 ? '#2a1d14' : v < 0.8 ? '#4c3726' : '#5d4632'; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); } });
  const gravelTex = () => cv(128, (g, N) => { g.fillStyle = '#b9ad95'; g.fillRect(0, 0, N, N); for (let i = 0; i < 3000; i++) { const v = R(); g.fillStyle = v < 0.3 ? '#9c907a' : v < 0.6 ? '#cfc4ad' : v < 0.85 ? '#a99c84' : '#7f7462'; g.fillRect(R() * N, R() * N, 1 + R() * 2.5, 1 + R() * 2); } });
  function signTex(lines) { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#2f4a32'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#e9dfc4'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 140);
    g.fillStyle = '#f2ead2'; g.textAlign = 'center'; g.font = 'bold 50px Georgia, serif'; g.fillText(lines[0], 256, 78); if (lines[1]) { g.font = '28px Georgia, serif'; g.fillText(lines[1], 256, 122); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  /* ---------- merge bins (local frame) ---------- */
  function Bins() { const B = new Map(); return {
    add(mat, geo, m4, uvScale) { let b = B.get(mat); if (!b) B.set(mat, b = {p: [], n: [], u: []}); const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (m4) g.applyMatrix4(m4);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < p.length; i += 3) { b.p.push(p[i], p[i + 1], p[i + 2]); b.n.push(n[i], n[i + 1], n[i + 2]);
        if (uvScale) { const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]); let u, v;   // box-map from position (metres / scale)
          if (ay >= ax && ay >= az) { u = p[i]; v = p[i + 2]; } else if (ax >= az) { u = p[i + 2]; v = p[i + 1]; } else { u = p[i]; v = p[i + 1]; }
          b.u.push(u / uvScale, v / uvScale); } else if (uv) { const k = i / 3 * 2; b.u.push(uv[k], uv[k + 1]); } else b.u.push(0, 0); }
      g.dispose(); },
    meshes(parent, name) { const out = []; B.forEach((b, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = name + '-' + (mat.name || 'm'); m.castShadow = !mat.transparent; m.receiveShadow = true; parent.add(m); out.push(m); }); return out; } }; }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1);
  const mtx = (x, y, z, ry, rx, rz, sx, sy, sz) => { E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); V1.set(x, y, z); V2.set(sx || 1, sy || 1, sz || 1); return new THREE.Matrix4().compose(V1, Q, V2); };
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const box = (bins, mat, w, h, d, x, y, z, uv, ry) => bins.add(mat, BOX, mtx(x, y + h / 2, z, ry || 0, 0, 0, w, h, d), uv);   // y = bottom
  const bar = (bins, mat, a, b, r) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    bins.add(mat, BOX, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(r, L, r))); };
  const wall = (x0, x1, z0, z1, y0, y1) => walls.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1});
  const floor = (x0, x1, z0, z1, y) => floors.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y});

  function groundStats(x0, x1, z0, z1) { let mx = -1e9, mn = 1e9, tmn = 1e9;
    for (let x = x0; x <= x1 + 1e-6; x += 1.5) for (let z = z0; z <= z1 + 1e-6; z += 1.5) { const [wx, wz] = toWorld(x, z), g = W3D.groundAt(wx, wz, 60), t = W3D.terrainH(wx, wz);
      if (g > mx) mx = g; if (g < mn) mn = g; if (t < tmn) tmn = t; } return {mx, mn, tmn}; }

  /* ---------- greenhouse ---------- */
  function buildGreenhouse(grp, mats) {
    const bins = Bins(), L = GH.L, D = GH.D, cz = GH.cz, hx = L / 2, hz = D / 2, zf = cz + hz, zb = cz - hz;
    const gs = groundStats(-hx - 1, hx + 1, zb - 1, zf + 1), y0 = Math.max(gs.mx, WATER - 0.2) + 0.14, ybot = Math.min(gs.tmn, y0 - 0.6) - 0.3;
    st.ghFloor = y0;
    const PL = 0.75, PT = 0.32, ye = y0 + GH.H, yr = ye + GH.rise, DOORW = 1.8;
    // floor slab + plinth (brick), door gap in the front (+z) wall
    box(bins, mats.floor, L, y0 - ybot, D, 0, ybot, cz, 1.6);
    floor(-hx + PT, hx - PT, zb + PT, zf - PT, y0);
    const plinth = (x0, x1, z0, z1) => { box(bins, mats.brick, x1 - x0, y0 + PL - ybot, z1 - z0, (x0 + x1) / 2, ybot, (z0 + z1) / 2, 1.0); box(bins, mats.stone, x1 - x0 + 0.08, 0.07, z1 - z0 + 0.08, (x0 + x1) / 2, y0 + PL, (z0 + z1) / 2, 1.5); };
    plinth(-hx, hx, zb, zb + PT); plinth(-hx, -hx + PT, zb + PT, zf - PT); plinth(hx - PT, hx, zb + PT, zf - PT);
    plinth(-hx, -DOORW / 2, zf - PT, zf); plinth(DOORW / 2, hx, zf - PT, zf);
    // walls for walking (full height glass), with the door gap
    wall(-hx, hx, zb, zb + PT, y0 - 1, yr); wall(-hx, -hx + PT, zb, zf, y0 - 1, yr); wall(hx - PT, hx, zb, zf, y0 - 1, yr);
    wall(-hx, -DOORW / 2 - 0.1, zf - PT, zf, y0 - 1, yr); wall(DOORW / 2 + 0.1, hx, zf - PT, zf, y0 - 1, yr);
    // white frame: posts every 1.5 m, mid rail, eave plate, rafters, ridge, gable posts
    const fr = mats.frame, yp = y0 + PL + 0.07, pz = [zb + PT / 2, zf - PT / 2], px = [-hx + PT / 2, hx - PT / 2];
    for (let x = -hx + PT / 2; x <= hx - PT / 2 + 1e-6; x += (L - PT) / 12) for (const z of pz) { if (z === pz[1] && Math.abs(x) < DOORW / 2 - 0.01) continue; box(bins, fr, 0.09, ye - yp, 0.09, x, yp, z); }
    for (let z = zb + PT / 2 + (D - PT) / 6; z < zf - PT / 2 - 0.1; z += (D - PT) / 6) for (const x of px) box(bins, fr, 0.09, ye - yp, 0.09, x, yp, z);
    for (const z of pz) { box(bins, fr, L, 0.12, 0.12, 0, ye - 0.12, z); box(bins, fr, L, 0.05, 0.06, 0, y0 + 2.05, z); }
    for (const x of px) { box(bins, fr, 0.12, 0.12, D, x, ye - 0.12, cz); box(bins, fr, 0.06, 0.05, D, x, y0 + 2.05, cz); }
    for (let x = -hx + PT / 2; x <= hx - PT / 2 + 1e-6; x += (L - PT) / 12) for (const z of pz) bar(bins, fr, [x, ye, z], [x, yr, cz], 0.08);
    box(bins, fr, L + 0.3, 0.16, 0.16, 0, yr - 0.08, cz);
    for (const x of px) { bar(bins, fr, [x, ye, cz], [x, yr, cz], 0.08); for (const f of [0.33, 0.67]) { const z = zb + (zf - zb) * f, h = ye + GH.rise * (1 - Math.abs(f - 0.5) * 2); bar(bins, fr, [x, ye, z], [x, h, z], 0.06); } }
    // ridge cresting + finials
    for (let x = -hx; x <= hx + 1e-6; x += 0.5) box(bins, fr, 0.03, 0.22, 0.03, x, yr + 0.08, cz);
    box(bins, fr, L, 0.03, 0.03, 0, yr + 0.28, cz);
    for (const x of [-hx - 0.1, hx + 0.1]) { bins.add(fr, new THREE.SphereGeometry(0.12, 8, 6), mtx(x, yr + 0.4, cz)); box(bins, fr, 0.06, 0.32, 0.06, x, yr + 0.06, cz); }
    // door frame + transom, door leaves open inward-right/left
    for (const s of [-1, 1]) box(bins, fr, 0.12, ye - y0, 0.14, s * DOORW / 2, y0, zf - PT / 2);
    box(bins, fr, DOORW + 0.24, 0.12, 0.14, 0, y0 + 2.3, zf - PT / 2);
    box(bins, mats.stone, DOORW + 0.4, 0.08, PT + 0.1, 0, y0 - 0.06, zf - PT / 2, 1.5);
    // step outside the door (down to the path)
    const gd = W3D.groundAt.apply(null, toWorld(0, zf + 0.9).concat([60])), stepY = Math.max(gd, y0 - 0.32);
    if (y0 - gd > 0.12) { box(bins, mats.stone, 2.4, stepY - ybot, 1.0, 0, ybot, zf + 0.55, 1.5); floor(-1.2, 1.2, zf + 0.05, zf + 1.05, stepY); }
    // raised beds (timber sides, soil top): two along the back wall, two islands; aisles from the door
    const BH = 0.55, beds = [[-4.7, zb + PT + 0.85, 7.4, 1.3], [4.7, zb + PT + 0.85, 7.4, 1.3], [-4.7, cz + 0.7, 6.4, 1.6], [4.7, cz + 0.7, 6.4, 1.6]];
    const bedTops = [];
    for (const [bx, bz, bw, bd] of beds) { const t = 0.07;
      box(bins, mats.timber, bw, BH, t, bx, y0, bz - bd / 2 + t / 2, 0.8); box(bins, mats.timber, bw, BH, t, bx, y0, bz + bd / 2 - t / 2, 0.8);
      box(bins, mats.timber, t, BH, bd, bx - bw / 2 + t / 2, y0, bz, 0.8); box(bins, mats.timber, t, BH, bd, bx + bw / 2 - t / 2, y0, bz, 0.8);
      box(bins, mats.timber, bw + 0.08, 0.05, 0.16, bx, y0 + BH, bz - bd / 2 + 0.04, 0.8); box(bins, mats.timber, bw + 0.08, 0.05, 0.16, bx, y0 + BH, bz + bd / 2 - 0.04, 0.8);
      box(bins, mats.soil, bw - 0.14, 0.04, bd - 0.14, bx, y0 + BH - 0.1, bz, 0.6);
      wall(bx - bw / 2, bx + bw / 2, bz - bd / 2, bz + bd / 2, y0, y0 + BH); bedTops.push([bx, bz, bw - 0.3, bd - 0.3, y0 + BH - 0.06]); }
    // potting benches along the front wall, either side of the door
    const BZ = zf - PT - 0.45, BYH = 0.86;
    for (const s of [-1, 1]) { const bx = s * 5.0, bw = 6.0;
      for (let k = 0; k < 9; k++) box(bins, mats.timber, bw, 0.035, 0.08, bx, y0 + BYH, BZ - 0.32 + k * 0.08, 0.8);
      for (const lx of [-bw / 2 + 0.1, 0, bw / 2 - 0.1]) for (const lz of [BZ - 0.3, BZ + 0.3]) box(bins, mats.timber, 0.07, BYH, 0.07, bx + lx, y0, lz, 0.8);
      box(bins, mats.timber, bw, 0.03, 0.6, bx, y0 + 0.25, BZ, 0.8);
      wall(bx - bw / 2, bx + bw / 2, BZ - 0.36, BZ + 0.36, y0, y0 + BYH); }
    // garden seat (slatted bench) facing the beds at the east end
    { const sx = hx - PT - 0.55, sz = cz + 0.6; for (let k = 0; k < 4; k++) box(bins, mats.timber, 0.09, 0.04, 1.8, sx - 0.18 + k * 0.12, y0 + 0.44, sz, 0.8);
      for (let k = 0; k < 3; k++) box(bins, mats.timber, 0.035, 0.09, 1.8, sx + 0.22, y0 + 0.55 + k * 0.14, sz, 0.8);
      for (const dz of [-0.82, 0.82]) { box(bins, mats.iron, 0.5, 0.44, 0.05, sx, y0, sz + dz); box(bins, mats.iron, 0.05, 0.5, 0.05, sx + 0.22, y0 + 0.44, sz + dz); }
      wall(sx - 0.28, sx + 0.3, sz - 0.92, sz + 0.92, y0, y0 + 0.5); }
    bins.meshes(grp, 'gd-greenhouse');
    // glass (one merged transparent mesh): walls above the plinth, roof slopes, gable triangles
    { const p = [], add = (a, b, c) => p.push(...a, ...b, ...c), quad = (a, b, c, d) => { add(a, b, c); add(a, c, d); };
      const g0 = yp, e = ye - 0.06;
      for (const z of pz) { if (z === pz[1]) { quad([-hx, g0, z], [-DOORW / 2, g0, z], [-DOORW / 2, e, z], [-hx, e, z]); quad([DOORW / 2, g0, z], [hx, g0, z], [hx, e, z], [DOORW / 2, e, z]); quad([-DOORW / 2, y0 + 2.4, z], [DOORW / 2, y0 + 2.4, z], [DOORW / 2, e, z], [-DOORW / 2, e, z]); }
        else quad([-hx, g0, z], [hx, g0, z], [hx, e, z], [-hx, e, z]); }
      for (const x of px) { quad([x, g0, zb], [x, g0, zf], [x, e, zf], [x, e, zb]); add([x, ye, zb], [x, ye, zf], [x, yr, cz]); }
      quad([-hx, ye, zf], [hx, ye, zf], [hx, yr, cz], [-hx, yr, cz]); quad([-hx, ye, zb], [-hx, yr, cz], [hx, yr, cz], [hx, ye, zb]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats.glass); m.name = 'gd-greenhouse-glass'; m.renderOrder = 2; grp.add(m); }
    // plants (instanced): leafy clumps in the beds, tomato canes on the back beds, flowers, pots on the benches, two lemon trees
    const leafG = new THREE.IcosahedronGeometry(0.22, LITE ? 0 : 1); { const pa = leafG.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 0.82 + ((Math.sin(pa.getX(i) * 37.1 + pa.getY(i) * 91.7 + pa.getZ(i) * 13.3) + 1) * 0.5) * 0.36; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); } }
    { const pa = leafG.attributes.position, na = leafG.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { v.set(pa.getX(i), pa.getY(i) * 1.6, pa.getZ(i)).normalize(); na.setXYZ(i, v.x, v.y, v.z); } }   // soft, rounded shading
    leafG.scale(1, 0.62, 1); leafG.translate(0, 0.1, 0);
    const n = LITE ? 0.5 : 1, leaf = [], flower = [], cane = [], pots = [], tom = [];
    bedTops.forEach(([bx, bz, bw, bd, ty], bi) => { const back = bi < 2;
      const rows = back ? 2 : 3, cols = Math.round((back ? 9 : 8) * n * (bw / 7));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = bx - bw / 2 + (c + 0.5) * bw / cols + (R() - 0.5) * 0.12, z = bz - bd / 2 + (r + 0.5) * bd / rows + (R() - 0.5) * 0.1;
        if (back && r === 0) { cane.push([x, ty, z]); leaf.push([x, ty + 0.35 + R() * 0.3, z, 0.9 + R() * 0.3, 1]); leaf.push([x + 0.05, ty + 0.9 + R() * 0.3, z, 0.75, 1]); for (let q = 0; q < 3; q++) if (R() < 0.8) tom.push([x + (R() - 0.5) * 0.3, ty + 0.45 + R() * 0.7, z + (R() - 0.5) * 0.3]); }
        else { const s = 0.75 + R() * 0.6; leaf.push([x, ty, z, s, R() < 0.5 ? 0 : 2]); if (!back && r === 1 && R() < 0.5) flower.push([x, ty + 0.18 * s, z, 0.07 + R() * 0.03, R() < 0.5 ? 1 : 2]); } } });
    for (const s of [-1, 1]) for (let k = 0; k < Math.round(10 * n); k++) pots.push([s * 5.0 - 2.6 + k * 0.55 + (R() - 0.5) * 0.08, y0 + BYH + 0.035, BZ + (k % 2 ? 0.14 : -0.14), 0.8 + R() * 0.4]);
    const LEAFC = [new THREE.Color(0x4f7a32), new THREE.Color(0x3e6a2a), new THREE.Color(0x6f9a44)], FLC = [new THREE.Color(0xd8402a), new THREE.Color(0xf2c230), new THREE.Color(0xe7e2f0)];
    const inst = (geo, mat, list, setter, name) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length); im.name = name; const m = new THREE.Matrix4(), c = new THREE.Color();
      list.forEach((p, i) => { setter(p, m, c); im.setMatrixAt(i, m); if (im.instanceColor !== undefined) im.setColorAt(i, c); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; grp.add(im); return im; };
    inst(leafG, mats.leaf, leaf, (p, m, c) => { m.copy(mtx(p[0], p[1], p[2], R() * 6.3, 0, 0, p[3], p[3] * (0.8 + R() * 0.5), p[3])); c.copy(LEAFC[p[4]]).offsetHSL(0, 0, (R() - 0.5) * 0.06); }, 'gd-gh-leaves');
    inst(new THREE.IcosahedronGeometry(1, 0), mats.flower, flower, (p, m, c) => { m.copy(mtx(p[0], p[1], p[2], 0, 0, 0, p[3], p[3], p[3])); c.copy(FLC[p[4]]); }, 'gd-gh-flowers');
    inst(new THREE.IcosahedronGeometry(0.05, 1), mats.tomato, tom, (p, m, c) => { const k = 0.8 + R() * 0.5; m.copy(mtx(p[0], p[1], p[2], 0, 0, 0, k, k * 0.9, k)); c.setHSL(0.02 + R() * 0.06, 0.75, 0.42 + R() * 0.08); }, 'gd-gh-tomatoes');
    inst(new THREE.BoxGeometry(0.025, 1.5, 0.025), mats.cane, cane, (p, m, c) => { m.copy(mtx(p[0], p[1] + 0.75, p[2])); c.set(0xb89b6a); }, 'gd-gh-canes');
    const potG = new THREE.CylinderGeometry(0.11, 0.08, 0.16, 8); potG.translate(0, 0.08, 0);
    inst(potG, mats.terracotta, pots, (p, m, c) => { m.copy(mtx(p[0], p[1], p[2], 0, 0, 0, p[3], p[3], p[3])); c.set(0xffffff); }, 'gd-gh-pots');
    inst(leafG, mats.leaf, pots.filter((_, i) => i % 3 !== 2).map(p => [p[0], p[1] + 0.15 * p[3], p[2], 0.45 * p[3]]), (p, m, c) => { m.copy(mtx(p[0], p[1], p[2], R() * 6, 0, 0, p[3], p[3], p[3])); c.copy(LEAFC[2]); }, 'gd-gh-seedlings');
    // two potted lemon trees by the west end wall
    { const b2 = Bins(); for (const z of [cz - 2.2, cz + 2.2]) { const x = -hx + PT + 0.75;
        b2.add(mats.terracotta, new THREE.CylinderGeometry(0.42, 0.32, 0.6, 12), mtx(x, y0 + 0.3, z)); b2.add(mats.soil, new THREE.CylinderGeometry(0.39, 0.39, 0.02, 12), mtx(x, y0 + 0.58, z));
        b2.add(mats.bark, new THREE.CylinderGeometry(0.05, 0.07, 1.1, 6), mtx(x, y0 + 1.1, z));
        for (let k = 0; k < 5; k++) b2.add(mats.citrus, new THREE.IcosahedronGeometry(0.42, 1), mtx(x + (R() - 0.5) * 0.5, y0 + 1.75 + (R() - 0.5) * 0.4, z + (R() - 0.5) * 0.5, R() * 3, 0, 0, 1, 0.85, 1));
        for (let k = 0; k < 9; k++) b2.add(mats.lemon, new THREE.SphereGeometry(0.055, 6, 4), mtx(x + (R() - 0.5) * 0.9, y0 + 1.5 + R() * 0.6, z + (R() - 0.5) * 0.9, 0, 0, 0, 1, 1.2, 1));
        wall(x - 0.45, x + 0.45, z - 0.45, z + 0.45, y0, y0 + 2); }
      b2.meshes(grp, 'gd-gh-lemons'); }
    // sign on the ridge gable over the door
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({map: signTex(['Greenhouse']), roughness: 0.8})); sg.position.set(0, y0 + 2.75, zf + 0.02); sg.name = 'gd-gh-sign'; grp.add(sg); }
    return {y0, zf};
  }

  /* visible ground under a point: terrain, the palace hill mesh, the lake-shore strip... (not water, trees or anything instanced) */
  let SURF = null; const RC = new THREE.Raycaster(), DN = new THREE.Vector3(0, -1, 0), OR = new THREE.Vector3();
  const SYC = new Map();
  function surfaceY(x, z) { const ck = Math.round(x * 4) + ',' + Math.round(z * 4); let v = SYC.get(ck); if (v === undefined) { v = surfaceY0(x, z); SYC.set(ck, v); } return v; }
  function surfaceY0(x, z) {
    if (!SURF) { SURF = []; const c = new THREE.Vector3(A.x, 16, A.z); W3D.root.updateMatrixWorld(true);
      /* Dec 2 2026: not the big terrain mesh (295k triangles tested one by one for every path vertex: ~5 s frozen on load);
         W3D.terrainH below is that same ground */
      W3D.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.name === 'terrain' || /^gd-|water|pond|boat|tree|pine|shrub|crown|sky|cloud/i.test(o.name || '')) return; const m = o.material; if (!m || Array.isArray(m) || m.transparent) return;
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (bs.center.distanceTo(c) < bs.radius + 80) SURF.push(o); }); }
    let best = W3D.terrainH(x, z); OR.set(x, 60, z); RC.set(OR, DN); RC.far = 80;
    try { for (const h of RC.intersectObjects(SURF, false)) { const n = h.face && h.face.normal ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; if (n && n.y < 0.6) continue; if (h.point.y > best && h.point.y < best + 3) best = h.point.y; break; } } catch (e) {}
    return best; }

  /* ---------- path (greenhouse door -> road verge) ---------- */
  function buildPath(grp, mats, from, to, w) {
    const p = [], uv = [], steps = Math.max(2, Math.ceil(Math.abs(to - from) / 0.75));
    for (let i = 0; i < steps; i++) { const za = from + (to - from) * i / steps, zb = from + (to - from) * (i + 1) / steps;
      const yat = (x, z) => { const [wx, wz] = toWorld(x, z); return surfaceY(wx, wz) + 0.05; };
      const a = [-w / 2, yat(-w / 2, za), za], b = [w / 2, yat(w / 2, za), za], c = [w / 2, yat(w / 2, zb), zb], d = [-w / 2, yat(-w / 2, zb), zb];
      const up = zb > za; const tri = up ? [a, c, b, a, d, c] : [a, b, c, a, c, d];   // counter-clockwise seen from above
      for (const q of tri) { p.push(...q); uv.push(q[0] / 1.5, q[2] / 1.5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.gravel); m.name = 'gd-path'; m.receiveShadow = true; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; grp.add(m);
  }

  /* ---------- dock ---------- */
  function buildDock(grp, mats) {
    const bins = Bins(), y = DECK, T = 0.09, hx = DK.x, z0 = DK.z0, z1 = DK.z1, hh = DK.hx;
    // deck boards (texture runs across), T-head, stringers, rim joists
    const deckBox = (w, d, cx, cz) => { const g = new THREE.BoxGeometry(w, T, d), uv = g.attributes.uv; const n = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) { const px = g.attributes.position.getX(i) + cx, pz = g.attributes.position.getZ(i) + cz, py = g.attributes.position.getY(i); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, px / 2.4, pz / 1.2); else uv.setXY(i, (px + pz) / 2.4, py / 1.2); }
      bins.add(mats.deck, g, mtx(cx, y - T / 2, cz)); };
    deckBox(2 * hx, DK.hz0 - z0, 0, (z0 + DK.hz0) / 2); deckBox(2 * hh, z1 - DK.hz0, 0, (DK.hz0 + z1) / 2);
    floor(-hx, hx, z0, DK.hz0 + 0.01, y); floor(-hh, hh, DK.hz0, z1, y);
    for (const s of [-1, 1]) { box(bins, mats.dockwood, 0.08, 0.22, DK.hz0 - z0, s * (hx - 0.04), y - T - 0.22, (z0 + DK.hz0) / 2, 0.8); box(bins, mats.dockwood, 0.12, 0.2, DK.hz0 - z0, s * 0.45, y - T - 0.2, (z0 + DK.hz0) / 2, 0.8); }
    box(bins, mats.dockwood, 2 * hh, 0.22, 0.08, 0, y - T - 0.22, z1 - 0.04, 0.8); box(bins, mats.dockwood, 2 * hh, 0.22, 0.08, 0, y - T - 0.22, DK.hz0 + 0.04, 0.8);
    for (const s of [-1, 1]) box(bins, mats.dockwood, 0.08, 0.22, z1 - DK.hz0, s * (hh - 0.04), y - T - 0.22, (DK.hz0 + z1) / 2, 0.8);
    // timber step from the verge onto the deck
    const gs = groundStats(-hx, hx, z0 - 1.6, z0 - 0.2), sy = Math.min(y - 0.05, Math.max(gs.mx + 0.18, (gs.mx + y) / 2));
    box(bins, mats.dockwood, 2 * hx, sy - Math.min(gs.mn, sy - 0.3) + 0.05, 1.1, 0, Math.min(gs.mn, sy - 0.3) - 0.05, z0 - 0.6, 0.8); floor(-hx, hx, z0 - 1.15, z0 - 0.05, sy);
    // land abutment under the first metre
    box(bins, mats.stone, 2 * hx + 0.4, y - T - (gs.mn - 0.4), 0.9, 0, gs.mn - 0.4, z0 + 0.45, 1.5);
    // pilings (instanced): pairs every 3 m, the head's corners and middle; tops proud of the deck at the head and the root
    const piles = [];
    for (let z = z0 + 3; z < DK.hz0 - 0.5; z += 3) for (const s of [-1, 1]) piles.push([s * (hx + 0.12), z, 0.06]);
    for (const x of [-hh, -hh / 2, 0, hh / 2, hh]) for (const z of [DK.hz0 + 0.1, z1 + 0.12]) piles.push([Math.max(-hh - 0.12, Math.min(hh + 0.12, x === -hh ? x - 0.12 : x === hh ? x + 0.12 : x)), z, Math.abs(x) === hh ? 0.55 : 0.06]);
    for (const s of [-1, 1]) piles.push([s * (hx + 0.12), z0 + 0.6, 0.55]);
    const pileG = new THREE.CylinderGeometry(0.15, 0.17, 1, 9); pileG.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(pileG, mats.pile, piles.length); im.name = 'gd-dock-pilings'; const m = new THREE.Matrix4();
    piles.forEach(([x, z, up], i) => { const [wx, wz] = toWorld(x, z), bed = Math.min(W3D.terrainH(wx, wz), WATER - 0.4) - 0.6, top = y + up; m.copy(mtx(x, bed, z, R() * 6, 0, 0, 1, top - bed, 1)); im.setMatrixAt(i, m);
      if (up > 0.3) wall(x - 0.17, x + 0.17, z - 0.17, z + 0.17, y - 0.5, top); });
    im.castShadow = true; im.receiveShadow = true; grp.add(im);
    for (const [x, z, up] of piles) if (up > 0.3) bins.add(mats.dockwood, new THREE.CylinderGeometry(0.18, 0.18, 0.06, 9), mtx(x, y + up + 0.03, z));   // pile caps
    // cleats (galvanised): base + horn, along both sides of the head and the pier
    const cleat = (x, z, ry) => { box(bins, mats.steel, 0.1, 0.05, 0.16, x, y, z, 0, ry); box(bins, mats.steel, 0.07, 0.06, 0.38, x, y + 0.05, z, 0, ry); };
    for (const x of [-hh + 0.35, -1.9, 1.9, hh - 0.35]) cleat(x, z1 - 0.18, Math.PI / 2);
    for (const s of [-1, 1]) { cleat(s * (hh - 0.18), (DK.hz0 + z1) / 2, 0); for (const z of [z0 + 6, z0 + 13, z0 + 19]) cleat(s * (hx - 0.16), z, 0); }
    // bench on the head, facing the lake
    { const bz = DK.hz0 + 0.55; for (let k = 0; k < 3; k++) box(bins, mats.dockwood, 2.2, 0.04, 0.12, 0, y + 0.42, bz - 0.14 + k * 0.14, 0.8);
      for (let k = 0; k < 2; k++) box(bins, mats.dockwood, 2.2, 0.1, 0.035, 0, y + 0.55 + k * 0.17, bz - 0.24, 0.8);
      for (const x of [-1, 1]) { box(bins, mats.dockwood, 0.08, 0.42, 0.42, x, y, bz, 0.8); box(bins, mats.dockwood, 0.08, 0.42, 0.06, x, y + 0.42, bz - 0.24, 0.8); }
      wall(-1.15, 1.15, bz - 0.3, bz + 0.25, y, y + 0.5); }
    // life ring on a post at the head's west corner, swim ladder off the end
    { const lx = -hh + 0.25, lz = DK.hz0 + 0.25; box(bins, mats.dockwood, 0.12, 1.25, 0.12, lx, y, lz, 0.8); wall(lx - 0.12, lx + 0.12, lz - 0.12, lz + 0.12, y, y + 1.3);
      bins.add(mats.ring, new THREE.TorusGeometry(0.3, 0.07, 6, 16), mtx(lx + 0.1, y + 0.95, lz, Math.PI / 2)); }
    { const lx = 2.6; for (const s of [-1, 1]) bins.add(mats.steel, new THREE.TorusGeometry(0.35, 0.025, 4, 10, Math.PI), mtx(lx + s * 0.25, y + 0.05, z1 - 0.1, Math.PI / 2, 0, 0));
      for (const s of [-1, 1]) box(bins, mats.steel, 0.04, 1.0, 0.04, lx + s * 0.25, y - 1.0, z1 + 0.25);
      for (let k = 1; k <= 3; k++) box(bins, mats.steel, 0.5, 0.03, 0.06, lx, y - k * 0.28, z1 + 0.25); }
    // sign at the root
    { const sx = hx + 0.35, sz = z0 - 0.5; box(bins, mats.dockwood, 0.1, 1.5, 0.1, sx, y - 0.6, sz, 0.8);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({map: signTex(['Pond Dock', 'Raynham']), roughness: 0.8, side: THREE.DoubleSide}));
      sg.position.set(sx, y + 0.75, sz); sg.rotation.y = Math.PI / 2; sg.name = 'gd-dock-sign'; grp.add(sg); wall(sx - 0.1, sx + 0.1, sz - 0.1, sz + 0.1, y - 0.6, y + 1); }
    bins.meshes(grp, 'gd-dock');
  }

  /* ---------- clear trees / shrubs standing on the footprints ---------- */
  const KEEP = [[-GH.L / 2 - 4, GH.L / 2 + 4, GH.cz - GH.D / 2 - 4, GH.cz + GH.D / 2 + 3.5], [-2, 2, GH.cz + GH.D / 2, -5.5], [-1.8, 1.8, 5.5, DK.z0], [-DK.x - 2.2, DK.x + 2.2, DK.z0 - 2, DK.z1 + 1], [-DK.hx - 2.2, DK.hx + 2.2, DK.hz0 - 1.5, DK.z1 + 2.5]];
  const inKeep = (x, z) => { const [lx, lz] = toLocal(x, z); for (const k of KEEP) if (lx > k[0] && lx < k[1] && lz > k[2] && lz < k[3]) return true; return false; };
  function cull() { let n = 0; const P = new THREE.Vector3(), M = new THREE.Matrix4();
    W3D.root.traverse(o => { if (!o.isInstancedMesh || /^gd-|boat|canoe|barque|houseboat/i.test(o.name || '')) return;
      const nm = (o.name || '') + ' ' + ((o.parent && o.parent.name) || '');
      if (!/tree|pine|crown|oak|maple|birch|shrub|bush|plant|fern|reed|cattail|weed|aster|grass|cover|blueberry|vacc|rock|boulder|bollard|lantern|bench|seat/i.test(nm)) return;
      o.updateMatrixWorld(); const e = o.instanceMatrix.array; let ch = false;
      for (let i = 0; i < o.count; i++) { const off = i * 16; if (e[off] === 0 && e[off + 5] === 0 && e[off + 10] === 0) continue;
        P.set(e[off + 12], e[off + 13], e[off + 14]).applyMatrix4(o.matrixWorld); if (!inKeep(P.x, P.z)) continue;
        for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[off + k] = 0; ch = true; n++; }
      if (ch) { o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) o.boundingSphere = null; } });
    return n; }
  function clipHouses(tries) { const H = W3D.home3d; if (!H || !H.ready || !H.tiles) { if ((tries || 0) < 90) setTimeout(() => clipHouses((tries || 0) + 1), 1000); return; }
    let n = 0; H.tiles.forEach(m => { const p = m.geometry.attributes.position, a = p.array; let ch = false;
      for (let i = 0; i < a.length; i += 9) { const cx = (a[i] + a[i + 3] + a[i + 6]) / 3, cz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3; if (!inKeep(cx, cz)) continue;
        for (let k = 0; k < 9; k++) a[i + k] = a[i + (k % 3)]; ch = true; n++; }
      if (ch) p.needsUpdate = true; }); st.housesClipped = n; }

  /* ---------- spots + menus ---------- */
  const yawFor = (dlx, dlz) => { const wx = dlx * C + dlz * S, wz = -dlx * S + dlz * C; return Math.atan2(-wx, -wz) * 180 / Math.PI; };
  function spots() {
    W3D.spots = W3D.spots || {};
    const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };
    const go = (lx, lz, yFn, dlx, dlz, msg) => () => { if (!st.ready) return setTimeout(go(lx, lz, yFn, dlx, dlz, msg), 400); const [x, z] = toWorld(lx, lz);
      if (window.JFVR && JFVR.fly) { JFVR.fly = false; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: OFF'); }
      W3D.teleportTo(x, yFn(), z, yawFor(dlx, dlz)); hud(msg); };
    W3D.spots.greenhouse = go(0, GH.cz + GH.D / 2 - 1.2, () => st.ghFloor, 0, -1, 'Greenhouse - raised beds, potting benches and lemon trees. The Pond Dock is across the road, down the path');
    W3D.spots['pond-dock'] = go(0, DK.z0 + 2.5, () => DECK, 0, 1, 'Pond Dock - walk out to the end of the pier');
    W3D.spots.dock = W3D.spots['pond-dock']; W3D.spots['dock-end'] = go(0, DK.z1 - 1.6, () => DECK, 0, 1, 'Pond Dock - the end of the pier');
  }
  function build() {
    if (st.ready || st.building) return; st.building = true;
    const mk = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
    const mats = {
      floor: mk({map: brickFloorTex(), roughness: 0.9}, 'brickfloor'), brick: mk({map: brickWallTex(), roughness: 0.92}, 'brick'), stone: mk({color: 0xcfc6b4, roughness: 0.85}, 'stone'),
      frame: mk({color: 0xf3f1ea, roughness: 0.45, metalness: 0.05}, 'frame'), iron: mk({color: 0x26302a, roughness: 0.6, metalness: 0.5}, 'iron'),
      glass: (() => { const m = new THREE.MeshStandardMaterial({color: 0xe4f2f0, transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4}); m.name = 'glass'; return m; })(),
      timber: mk({map: woodTex('#8a6a48', '60,40,24'), roughness: 0.85}, 'timber'), soil: mk({map: soilTex(), roughness: 1}, 'soil'),
      leaf: mk({color: 0xffffff, map: leafTex(), roughness: 0.82}, 'leaf'), tomato: mk({color: 0xc8321e, roughness: 0.45}, 'tomato'), flower: mk({color: 0xffffff, roughness: 0.7, flatShading: true}, 'flower'), cane: mk({color: 0xffffff, roughness: 0.9}, 'cane'),
      terracotta: mk({color: 0xb5603c, roughness: 0.9}, 'terracotta'), bark: mk({color: 0x5a4632, roughness: 0.95}, 'bark'), citrus: mk({color: 0x6f8f5a, map: leafTex(), roughness: 0.75}, 'citrus'), lemon: mk({color: 0xf0d53a, roughness: 0.6}, 'lemon'),
      gravel: mk({map: gravelTex(), color: 0xc2ab82, roughness: 1}, 'gravel'),
      deck: mk({map: deckTex(), roughness: 0.92}, 'deck'), dockwood: mk({map: woodTex('#7d7566', '50,45,36'), roughness: 0.92}, 'dockwood'), pile: mk({color: 0x5c5246, roughness: 0.95, map: woodTex('#6a5f50', '35,30,24')}, 'pile'),
      steel: mk({color: 0xa8acae, roughness: 0.35, metalness: 0.8}, 'steel'), ring: mk({color: 0xe8552a, roughness: 0.6}, 'lifering')
    };
    const grp = new THREE.Group(); grp.name = 'gd-greenhouse-dock'; grp.position.set(A.x, 0, A.z); grp.rotation.y = TH; W3D.root.add(grp);
    const gh = buildGreenhouse(grp, mats);
    buildPath(grp, mats, gh.zf + (gh.y0 - W3D.groundAt.apply(null, toWorld(0, gh.zf + 0.9).concat([60])) > 0.12 ? 1.05 : 0.05), -5.6, 1.7);
    buildPath(grp, mats, 6.0, DK.z0 - 1.15, 1.5);
    buildDock(grp, mats);
    grp.updateMatrixWorld(true);
    // walk: floors (highest floor at or below knee height wins) and walls, in the local frame
    W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || [];
    const near = (x, z) => Math.abs(x - A.x) < 60 && Math.abs(z - A.z) < 60;
    W3D.gHooks.push((x, z, y, g) => { if (!near(x, z)) return null; const [lx, lz] = toLocal(x, z); let best = null;
      for (const f of floors) if (lx >= f.x0 && lx <= f.x1 && lz >= f.z0 && lz <= f.z1 && f.y <= y + 0.65 && f.y > g && (best === null || f.y > best)) best = f.y; return best; });
    W3D.bHooks.push((x, z, y) => { if (!near(x, z)) return false; const [lx, lz] = toLocal(x, z);
      for (const w of walls) if (lx > w.x0 - 0.25 && lx < w.x1 + 0.25 && lz > w.z0 - 0.25 && lz < w.z1 + 0.25 && w.y1 > y + 0.35 && w.y0 < y + 1.7) return true; return false; });
    st.culled = cull(); setTimeout(() => { st.culled2 = cull(); }, 8000); setTimeout(() => { st.culled3 = cull(); }, 30000); clipHouses();
    let tris = 0, meshes = 0; grp.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += o.isInstancedMesh ? t * o.count : t; } });
    st.tris = Math.round(tris); st.meshes = meshes; st.floors = floors; st.walls = walls; st.toWorld = toWorld; st.toLocal = toLocal; st.deck = DECK; st.ready = true;
    // far away: hide the whole site (it is small; > 700 m it is a speck)
    const cam = new THREE.Vector3(); setInterval(() => { const sc = document.querySelector('a-scene'); if (!sc || !sc.camera) return; sc.camera.getWorldPosition(cam); const v = Math.hypot(cam.x - A.x, cam.z - A.z) < 900; if (grp.visible !== v) grp.visible = v; }, 1000);
    console.log('greenhousedock ready', JSON.stringify({tris: st.tris, meshes, culled: st.culled, ghFloor: +st.ghFloor.toFixed(2), deck: DECK}));
  }
  spots();
  wait(() => { try { build(); } catch (e) { console.error('greenhousedock', e && e.stack || e); } });
  /* ?spot=greenhouse / ?spot=pond-dock (also dock) */
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (/^(greenhouse|pond-dock|dock|dock-end)$/.test(sp)) wait(() => setTimeout(() => { const f = W3D.spots[sp]; if (f) f(); }, 2500));
})();
