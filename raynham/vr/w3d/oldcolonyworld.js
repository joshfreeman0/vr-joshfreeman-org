/* Old Colony Railroad - united with Raynham (replaces the old portal arch). Additive script, loaded after w3d/build.js.
   1) The Raynham depot (Dec 2, 2026, the owner: "the train goes where the local station is on the map, not in the middle of the Temple"):
      moved out of the Egyptian temple court to the real Raynham station site from the railroad buildout map - North Raynham, where the
      Dighton & Somerset line (the world's OSM rail alignment, water_t.json rail) crossed Broadway (crossing at world -491.3, -2074.6).
      The depot track sits ON that alignment 60 m south of the crossing, running north-south, depot on the east side, tunnel to the south.
      Was: C (888, -422), RY -45 deg, beside the sphinx avenue. The world's own rails are sunk under the plinth (no doubled track). It is a brick-and-granite two-storey depot with ONE fascia sign, a platform, track, the waiting 4-4-0 train, a granite tunnel
      portal, ONE route-map table (tap a station to go there) and ONE departure podium (line, board & ride, speed, view).
   2) Boarding: the train pulls out into the tunnel and the regional network (/raynham/oldcolony/room.js, an FP_ROOMS guest world in this same
      page and XR session) takes over: 31 lines, 171 stations, incl. the imagined World Express. No page change, Quest stays in VR.
   3) Riding: elevated Scenic view (default), High Cab, Aerial follow; speed Pause / 0.25x ... 16x, Reverse, line and station jumps;
      desktop panel + keys (- / + or [ / ], R ride, V view, O bird's-eye, P pause, B reverse, , / . line), VR console on the rig.
   Spot: ?spot=oldcolony (also ?spot=railroad). Nothing else in the world is changed. */
(function () {
  const V = '8', MOD = '/raynham/oldcolony/room.js?v=' + V, ROUTE = '/raynham/oldcolony/route.js?v=' + V, COAST = '/raynham/oldcolony/coast.js?v=' + V;
  // depot frame: local +x = north along the real rail (unit -0.0356... east, -0.99937 south), local +z = east (forecourt), local -x = south to the tunnel.
  // Track centre (local 0, -15.2) = world (-493.4, -2014.6), exactly on the rail alignment; previously C (888, -422), RY -PI/4 inside the temple court.
  const C = {x: -478.2, z: -2014.1}, RY = 1.5352339;
  const TRACK_Z = -15.2, LOCO_X = -40, TUNNEL_X = -66, ARRIVE = [0, 15.5];
  const SPEEDS = [0, 0.25, 0.5, 1, 2, 4, 8, 16], VIEWS = {scenic: 'Scenic', cab: 'High cab', aerial: 'Aerial'};
  const S = {line: 0, si: 3, view: 'scenic', routes: null, busy: false, api: null, room: null};
  const log = m => { try { console.log('OCW ' + m); } catch (e) {} };
  let T, G, Y0 = 34, train, trainX0 = 0, podium = {}, mapInfo = null, hud = null, vrc = null;

  // ---------- small helpers ----------
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const rnd = (() => { let r = 12345; return () => (r = (r * 16807) % 2147483647) / 2147483647; })();
  const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t; };
  const speck = (x, w, h, n, cols, a, s0, s1) => { for (let i = 0; i < n; i++) { x.globalAlpha = a; x.fillStyle = cols[i % cols.length]; const s = s0 + rnd() * (s1 - s0); x.fillRect(rnd() * w, rnd() * h, s, s); } x.globalAlpha = 1; };
  function textures() {
    const brick = cv(512, 512, (x, w, h) => { x.fillStyle = '#9d9283'; x.fillRect(0, 0, w, h); const bw = 64, bh = 19, m = 4;
      for (let r = 0; r * (bh + m) < h; r++) for (let c = -1; c * (bw + m) < w + bw; c++) { const ox = (r % 2) * (bw / 2) + c * (bw + m), oy = r * (bh + m);
        x.fillStyle = ['#7a3326', '#86392b', '#6b2d22', '#91412f', '#743022', '#5f2a20'][Math.floor(rnd() * 6)]; x.fillRect(ox, oy, bw, bh); }
      speck(x, w, h, 5000, ['#3a1a12', '#b0705a', '#4a2418'], 0.25, 1, 3); });
    const granite = cv(512, 512, (x, w, h) => { x.fillStyle = '#6f6e6b'; x.fillRect(0, 0, w, h); speck(x, w, h, 9000, ['#585754', '#8a8884', '#474644', '#99968f'], 0.45, 1, 3);
      x.strokeStyle = 'rgba(50,48,44,0.7)'; x.lineWidth = 3; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 128); x.lineTo(w, r * 128); x.stroke(); for (let c = 0; c < 3; c++) { const xx = (c * 2 + (r % 2)) * 128; x.beginPath(); x.moveTo(xx, r * 128); x.lineTo(xx, r * 128 + 128); x.stroke(); } } });
    const slate = cv(256, 256, (x, w, h) => { x.fillStyle = '#2c2b2b'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) { x.fillStyle = ['#3b3836', '#33302f', '#423e3a', '#2a2827'][Math.floor(rnd() * 4)]; x.fillRect(c * 30 + (r % 2) * 15, r * 32, 28, 30); } speck(x, w, h, 1500, ['#1f2124', '#555a60'], 0.3, 1, 2); });
    const wood = cv(256, 256, (x, w, h) => { x.fillStyle = '#4a2a1a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.strokeStyle = ['#3a1f12', '#5a3420', '#6a3e26'][i % 3]; x.globalAlpha = 0.5; x.lineWidth = 1 + rnd() * 2; const y = rnd() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w / 3, y + rnd() * 6 - 3, 2 * w / 3, y + rnd() * 6 - 3, w, y + rnd() * 4 - 2); x.stroke(); } x.globalAlpha = 1; });
    const ballast = cv(256, 256, (x, w, h) => { x.fillStyle = '#6d675e'; x.fillRect(0, 0, w, h); speck(x, w, h, 7000, ['#4f4a43', '#8a847a', '#5d574f', '#9b958a', '#3e3a35'], 0.8, 2, 5); });
    const grass = cv(256, 256, (x, w, h) => { x.fillStyle = '#3e4a2a'; x.fillRect(0, 0, w, h); speck(x, w, h, 6000, ['#4a5832', '#334024', '#56603a', '#5a5236'], 0.6, 1, 4); });
    const pave = cv(256, 256, (x, w, h) => { x.fillStyle = '#7d7870'; x.fillRect(0, 0, w, h); speck(x, w, h, 4000, ['#68645d', '#8e8980', '#5a5650'], 0.5, 1, 3); x.strokeStyle = 'rgba(40,38,34,0.6)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); } });
    return {brick: tex(brick), granite: tex(granite), slate: tex(slate), wood: tex(wood), ballast: tex(ballast), grass: tex(grass), pave: tex(pave)};
  }
  function mats(X) {
    const std = o => new T.MeshStandardMaterial(Object.assign({roughness: 0.85, metalness: 0}, o));
    return {
      brick: std({map: X.brick, roughness: 0.92}), granite: std({map: X.granite, roughness: 0.9}), slate: std({map: X.slate, roughness: 0.75}),
      trim: std({color: 0xcfc4a8, roughness: 0.7}), wood: std({map: X.wood, roughness: 0.6}), mahog: std({map: X.wood, color: 0xb77a5a, roughness: 0.38, metalness: 0.05}),
      iron: std({color: 0x1b1c1f, roughness: 0.48, metalness: 0.65}), brass: std({color: 0xa8843f, roughness: 0.32, metalness: 0.9}), steel: std({color: 0x6c6862, roughness: 0.4, metalness: 0.85}),
      ballast: std({map: X.ballast, roughness: 1}), grass: std({map: X.grass, roughness: 1}), pave: std({map: X.pave, roughness: 0.95}), roof: std({color: 0x2a2b2e, roughness: 0.8, metalness: 0.2}),
      glass: std({color: 0x1a1612, emissive: 0xb07a3a, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.3}), lamp: new T.MeshBasicMaterial({color: 0xf2d39a}),
      dark: new T.MeshBasicMaterial({color: 0x050505})};
  }
  // geometry with UVs in metres / tile, merged per material (one draw call per material)
  function Builder(M) {
    const bins = new Map(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    const put = (geo, mat, p, r, s) => { e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); q.setFromEuler(e); m4.compose(new T.Vector3(...p), q, new T.Vector3(...(s || [1, 1, 1])));
      const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m4); if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g); };
    const box = (w, h, d, mat, p, r, tile) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, t = tile || 2;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
      put(g, mat, p, r); };
    const cyl = (rt, rb, h, mat, p, r, seg, s) => put(new T.CylinderGeometry(rt, rb, h, seg || 16), mat, p, r, s);
    const sph = (rad, mat, p, s, seg) => put(new T.SphereGeometry(rad, seg || 16, 10), mat, p, null, s);
    const build = parent => { for (const [mat, list] of bins) { const out = new T.BufferGeometry(); for (const name of ['position', 'normal', 'uv']) {
        const n = list.reduce((a, g) => a + g.attributes[name].array.length, 0), arr = new Float32Array(n); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new T.BufferAttribute(arr, name === 'uv' ? 2 : 3)); }
      out.computeBoundingSphere(); const mesh = new T.Mesh(out, mat); mesh.castShadow = mesh.receiveShadow = false; parent.add(mesh); list.forEach(g => g.dispose()); } bins.clear(); };
    return {box, cyl, sph, put, build};
  }
  function signTex(text, w, h, font) { return tex(cv(w, h, (x) => { x.fillStyle = '#1f3a2b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9cfb2'; x.lineWidth = h * 0.05; x.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    x.strokeStyle = '#9a7a3e'; x.lineWidth = h * 0.015; x.strokeRect(h * 0.16, h * 0.16, w - h * 0.32, h * 0.68); x.fillStyle = '#ece3c8'; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * 0.54); })); }

  // ---------- the depot ----------
  function buildDepot(M) {
    const B = Builder(M);
    // granite plinth under everything (ground slopes gently), paved forecourt, platform behind the depot
    B.box(70, 1.6, 40, M.granite, [-8, -0.8, -2], null, 3);
    B.box(30, 0.08, 16, M.pave, [0, 0.04, 9], null, 4);
    B.box(46, 0.9, 3.1, M.pave, [-6, 0.45, -11.95], null, 4); B.box(46, 0.2, 0.35, M.granite, [-6, 0.8, -13.4], null, 2);
    // depot: brick walls on a granite base, belt course, cornice, slate hip roof, two brick chimneys
    const W = 18, D = 8.9, H = 7.3, zc = -6.05, yb = 0.9;
    B.box(W + 0.6, yb, D + 0.6, M.granite, [0, yb / 2, zc], null, 2);
    B.box(W, H, D, M.brick, [0, yb + H / 2, zc], null, 2);
    B.box(W + 0.3, 0.25, D + 0.3, M.granite, [0, yb + 3.4, zc], null, 2); B.box(W + 0.7, 0.45, D + 0.7, M.granite, [0, yb + H + 0.2, zc], null, 2);
    B.put(new T.CylinderGeometry(0.6, 1, 3.4, 4, 1).rotateY(Math.PI / 4), M.slate, [0, yb + H + 0.42 + 1.7, zc], null, [(W + 1.6) / 1.414, 1, (D + 1.6) / 1.414]);
    for (const x of [-5.5, 5.5]) { B.box(1.1, 3.4, 0.8, M.brick, [x, yb + H + 2.4, zc - 1], null, 2); B.box(1.3, 0.25, 1, M.granite, [x, yb + H + 4.1, zc - 1], null, 2); }
    // front (+z) and back windows: dark glass with a warm lamp-lit glow, cream sashes, granite sills
    const fz = zc + D / 2;
    for (const [z, s] of [[fz, 1], [zc - D / 2, -1]]) for (let i = 0; i < 6; i++) { const x = -7.5 + i * 3; if (s > 0 && Math.abs(x) < 2) continue;
      for (const [y, hh] of [[yb + 1.9, 1.9], [yb + 5.1, 1.6]]) { B.box(1.1, hh, 0.08, M.glass, [x, y, z + s * 0.03]); B.box(1.3, 0.14, 0.12, M.trim, [x, y + hh / 2 + 0.06, z + s * 0.05]); B.box(1.4, 0.16, 0.3, M.granite, [x, y - hh / 2 - 0.08, z + s * 0.12]); B.box(0.06, hh, 0.1, M.trim, [x, y, z + s * 0.06]); } }
    // front door (mahogany double door + transom) under a small granite hood
    B.box(2.2, 2.9, 0.12, M.mahog, [0, yb + 1.45, fz + 0.06], null, 1); B.box(2.2, 0.7, 0.08, M.glass, [0, yb + 3.3, fz + 0.04]); B.box(3.0, 0.3, 0.9, M.granite, [0, yb + 3.85, fz + 0.4]);
    B.box(3.4, 0.25, 1.2, M.granite, [0, 0.13, fz + 0.7]);
    // fascia sign (the only sign): enamel board in a granite frame between the upper windows and the cornice
    B.box(13.6, 1.4, 0.2, M.granite, [0, yb + 6.65, fz + 0.06], null, 2);
    const sign = new T.Mesh(new T.PlaneGeometry(13, 1.1), new T.MeshBasicMaterial({map: signTex('OLD COLONY RAILROAD', 2048, 174, 'bold 112px Georgia, "Times New Roman", serif'), color: 0xdedede}));
    sign.position.set(0, yb + 6.65, fz + 0.17); G.add(sign);
    // cast-iron lamp posts on the forecourt (warm globes, no real lights - cheap on Quest)
    for (const [x, z] of [[-10, 3], [10, 3], [-10, 16], [10, 16]]) { B.cyl(0.07, 0.12, 3.6, M.iron, [x, 1.8, z], null, 8); B.cyl(0.18, 0.12, 0.25, M.iron, [x, 0.12, z], null, 8); B.sph(0.22, M.lamp, [x, 3.8, z], null, 10); B.cyl(0.26, 0.05, 0.2, M.iron, [x, 4.05, z], null, 8); }
    // track behind the depot: ballast + rails (ties are instanced), timber buffer stop at the north-east end, granite tunnel portal at the south-west
    const x0 = TUNNEL_X - 2, x1 = 12, L = x1 - x0, xm = (x0 + x1) / 2;
    B.box(L, 0.45, 3.6, M.ballast, [xm, 0.22, TRACK_Z], null, 2);
    for (const s of [-0.72, 0.72]) B.box(L, 0.15, 0.08, M.steel, [xm, 0.6, TRACK_Z + s], null, 2);
    B.box(0.5, 1.1, 2.6, M.wood, [x1 - 0.4, 0.95, TRACK_Z], null, 1); for (const s of [-0.9, 0.9]) B.box(0.3, 0.3, 0.3, M.iron, [x1 - 0.75, 1.0, TRACK_Z + s]);
    const tx = TUNNEL_X, tz = TRACK_Z;
    for (const s of [-1, 1]) B.box(1.2, 9, 3.4, M.granite, [tx, 3.5, tz + s * 3.4], null, 2);   // piers either side of the opening
    B.box(1.2, 2.4, 10.2, M.granite, [tx, 7.3, tz], null, 2); B.box(1.6, 0.5, 10.8, M.granite, [tx + 0.1, 8.7, tz], null, 2);
    for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; B.box(1.3, 0.55, 0.7, M.granite, [tx + 0.05, 5.0 + Math.sin(a) * 2.5, tz + Math.cos(a) * 2.6], [a - Math.PI / 2, 0, 0], 1); }
    B.box(0.1, 5.2, 4.6, M.dark, [tx - 0.5, 2.6, tz]); B.box(0.1, 2.4, 3.6, M.dark, [tx - 0.5, 5.6, tz]);
    for (const s of [-1, 1]) B.box(6, 4, 0.9, M.granite, [tx + 3, 1.4, tz + s * 5.6], [0, s * 0.35, 0], 2);   // wing walls
    B.sph(1, M.grass, [tx - 15, -1.5, tz], [15, 10.5, 12], 18);   // the hill the tunnel runs into
    B.box(26, 4, 7, M.grass, [-56, -1.9, tz], null, 3);   // low embankment carrying the track from the plinth to the portal
    B.build(G);
    // ties: one instanced mesh
    const n = Math.floor(L / 0.6), tie = new T.InstancedMesh(new T.BoxGeometry(2.6, 0.14, 0.24), M.wood, n), m4 = new T.Matrix4();
    for (let i = 0; i < n; i++) { m4.makeRotationY(Math.PI / 2); m4.setPosition(x0 + 0.3 + i * 0.6, 0.47, TRACK_Z); tie.setMatrixAt(i, m4); } G.add(tie);
  }
  // ---------- the waiting train: 4-4-0 (dark iron, brass), tender, two varnished mahogany coaches ----------
  function buildTrain(M) {
    train = new T.Group(); train.position.set(LOCO_X, 0, TRACK_Z); G.add(train); trainX0 = LOCO_X;
    const B = Builder(M), RT = 0.68;
    // loco (front at local x = 0, extends toward +x)
    B.cyl(0.78, 0.78, 6.2, M.iron, [3.4, RT + 1.85, 0], [0, 0, Math.PI / 2], 20); B.cyl(0.84, 0.84, 1.3, M.iron, [0.75, RT + 1.85, 0], [0, 0, Math.PI / 2], 20);
    for (const x of [1.6, 3.2, 4.9]) B.cyl(0.8, 0.8, 0.12, M.brass, [x, RT + 1.85, 0], [0, 0, Math.PI / 2], 20);   // boiler bands
    B.cyl(0.24, 0.28, 1.0, M.iron, [0.75, RT + 3.1, 0], null, 12); B.cyl(0.62, 0.26, 0.9, M.iron, [0.75, RT + 3.95, 0], null, 14); B.cyl(0.66, 0.66, 0.12, M.brass, [0.75, RT + 4.4, 0], null, 14);   // diamond stack
    B.cyl(0.36, 0.42, 0.7, M.brass, [3.0, RT + 2.85, 0], null, 14); B.sph(0.36, M.brass, [3.0, RT + 3.2, 0], [1, 0.6, 1]); B.cyl(0.3, 0.36, 0.55, M.brass, [4.6, RT + 2.8, 0], null, 14); B.sph(0.3, M.brass, [4.6, RT + 3.07, 0], [1, 0.6, 1]);   // domes
    B.cyl(0.2, 0.26, 0.34, M.brass, [2.1, RT + 2.95, 0], null, 12);   // bell
    B.box(0.75, 0.75, 0.7, M.iron, [0.3, RT + 3.0, 0]); B.box(0.08, 0.5, 0.5, M.lamp, [-0.08, RT + 3.0, 0]); B.box(0.8, 0.1, 0.75, M.brass, [0.3, RT + 3.42, 0]);   // headlamp
    B.put(new T.ConeGeometry(1.15, 1.2, 4), M.iron, [-0.55, RT + 0.45, 0], [0, 0, Math.PI / 2 + 0.75], [1, 1, 1.15]);   // pilot
    B.box(1.4, 0.35, 2.4, M.iron, [0.1, RT + 0.6, 0]); B.box(8.6, 0.35, 1.6, M.iron, [4.2, RT + 0.9, 0]);   // bumper beam, frame
    for (const s of [-1, 1]) { B.cyl(0.32, 0.32, 1.3, M.iron, [1.3, RT + 0.95, s * 0.95], [0, 0, Math.PI / 2], 12); B.box(4.2, 0.12, 0.08, M.steel, [5.6, RT + 0.86, s * 1.05]); }   // cylinders, side rods
    for (const x of [1.2, 2.3]) for (const s of [-1, 1]) B.cyl(0.42, 0.42, 0.12, M.iron, [x, RT + 0.42 - 0.68 + 0.68, s * 0.78], [Math.PI / 2, 0, 0], 16);   // leading truck
    for (const x of [4.6, 6.6]) for (const s of [-1, 1]) { B.cyl(0.86, 0.86, 0.14, M.iron, [x, RT + 0.86 - 0.68 + 0.68 - 0.04, s * 0.8], [Math.PI / 2, 0, 0], 22); B.cyl(0.2, 0.2, 0.16, M.brass, [x, RT + 0.82, s * 0.87], [Math.PI / 2, 0, 0], 10); }   // drivers
    B.box(3.0, 2.4, 2.7, M.mahog, [8.0, RT + 2.3, 0], null, 1); B.box(3.4, 0.16, 3.1, M.roof, [8.0, RT + 3.58, 0]);   // cab
    for (const s of [-1, 1]) B.box(1.5, 0.9, 0.06, M.glass, [7.9, RT + 2.75, s * 1.37]);
    // tender
    B.box(5.4, 1.7, 2.6, M.iron, [12.6, RT + 1.6, 0], null, 1); B.box(5.5, 0.1, 2.7, M.brass, [12.6, RT + 2.48, 0]); B.box(3.6, 0.45, 2.2, M.roof, [12.0, RT + 2.62, 0]);
    for (const x of [10.9, 11.8, 13.4, 14.3]) for (const s of [-1, 1]) B.cyl(0.42, 0.42, 0.12, M.iron, [x, RT - 0.26, s * 0.78], [Math.PI / 2, 0, 0], 14);
    // two coaches
    for (const cx of [24, 40]) { const Lc = 15.2;
      B.box(Lc, 2.4, 2.8, M.mahog, [cx, RT + 2.1, 0], null, 1); B.box(Lc + 0.3, 0.14, 3.0, M.roof, [cx, RT + 3.36, 0]); B.box(Lc - 1.2, 0.45, 1.9, M.roof, [cx, RT + 3.65, 0]); B.box(Lc - 0.6, 0.1, 2.2, M.roof, [cx, RT + 3.9, 0]);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) B.box(0.9, 0.85, 0.05, M.glass, [cx - Lc / 2 + 1.3 + i * 1.57, RT + 2.55, s * 1.42]);
      B.box(Lc - 0.4, 0.08, 0.04, M.brass, [cx, RT + 1.95, 1.42]); B.box(Lc - 0.4, 0.08, 0.04, M.brass, [cx, RT + 1.95, -1.42]);
      B.box(Lc - 2, 0.5, 2.0, M.iron, [cx, RT + 0.7, 0]);
      for (const ex of [-1, 1]) { B.box(0.9, 0.12, 2.6, M.wood, [cx + ex * (Lc / 2 + 0.4), RT + 1.0, 0]); for (const s of [-1, 1]) B.box(0.05, 0.9, 0.05, M.brass, [cx + ex * (Lc / 2 + 0.8), RT + 1.5, s * 1.2]); }
      for (const ax of [-5.6, -4.4, 4.4, 5.6]) for (const s of [-1, 1]) B.cyl(0.45, 0.45, 0.12, M.iron, [cx + ax, RT - 0.23, s * 0.78], [Math.PI / 2, 0, 0], 14); }
    B.build(train);
  }
  // ---------- network data (for the map table and the line list) ----------
  async function loadData() {
    const [R, CO] = await Promise.all([import(ROUTE), import(COAST)]);
    const pt = p => typeof p === 'string' ? (R.STOPS[p][3].xy || R.proj(R.STOPS[p][1], R.STOPS[p][2], R.STOPS[p][3].dx, R.STOPS[p][3].dz)) : Array.isArray(p) ? R.proj(p[0], p[1]) : p.xy ? p.xy : (q => [q[0] + (p.dx || 0), q[1] + (p.dz || 0)])(pt(p.rel));
    S.routes = R.ROUTES.map((r, i) => ({i, id: r.id, name: r.name}));
    S.line = Math.max(0, R.ROUTES.findIndex(r => r.id === 'ds'));
    return {R, CO, pt};
  }
  function drawMap(D) {
    const {R, CO, pt} = D, MW = 2048, MH = 1152, c = document.createElement('canvas'); c.width = MW; c.height = MH; const x = c.getContext('2d');
    const RX = {x: 30, y: 70, w: 1330, h: 1052}, EXT = {minX: -600, maxX: 1460, minZ: -1760, maxZ: 420};
    const k = Math.min(RX.w / (EXT.maxX - EXT.minX), RX.h / (EXT.maxZ - EXT.minZ)), ox = RX.x + (RX.w - (EXT.maxX - EXT.minX) * k) / 2, oy = RX.y;
    const rp = p => [ox + (p[0] - EXT.minX) * k, oy + (p[1] - EXT.minZ) * k];
    const WXB = {x: 1390, y: 70, w: 628, h: 1052}, wk = Math.min((WXB.w - 60) / 3150, (WXB.h - 120) / 2200);
    const wp = p => [WXB.x + 30 + (p[0] + 4250) * wk, WXB.y + 70 + (p[1] + 1950) * wk];
    x.fillStyle = '#e9dfc4'; x.fillRect(0, 0, MW, MH);
    // regional panel: water, land, lines, stations
    x.save(); x.beginPath(); x.rect(RX.x, RX.y, RX.w, RX.h); x.clip(); x.fillStyle = '#a9bfc6'; x.fillRect(RX.x, RX.y, RX.w, RX.h);
    x.fillStyle = '#e2d6b4'; x.beginPath(); for (const ring of CO.COAST) { ring.forEach(([lo, la], i) => { const q = rp(R.proj(la, lo)); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); } x.fill('evenodd');
    x.strokeStyle = '#8a9a98'; x.lineWidth = 1; x.stroke();
    x.lineJoin = x.lineCap = 'round';
    for (const [id, sg] of Object.entries(R.SEGMENTS)) { if (sg.line === 'wx') continue; const L = R.LINES[sg.line]; x.strokeStyle = L.color; x.lineWidth = sg.custom ? 4 : 3.4; x.setLineDash(L.dash ? [9, 6] : []);
      x.beginPath(); sg.pts.forEach((p, i) => { const q = rp(pt(p)); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke(); }
    x.setLineDash([]); { const a = rp(pt('westerly')); x.strokeStyle = '#3a3f4a'; x.lineWidth = 3.4; x.setLineDash([9, 6]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(RX.x, a[1] - 30); x.stroke(); x.setLineDash([]); }
    const hot = [];
    x.textBaseline = 'middle';
    for (const [key, [name, , , o]] of Object.entries(R.STOPS)) { if (o.world) continue; const q = rp(pt(key)); hot.push({key, x: q[0], y: q[1]});
      x.fillStyle = o.major ? '#5a1a12' : '#2a2420'; x.beginPath(); x.arc(q[0], q[1], o.major ? 5 : 2.6, 0, 7); x.fill();
      if (o.major) { x.font = 'bold 19px Georgia, serif'; x.fillStyle = '#1e1a16'; x.textAlign = 'left'; x.fillText(name, q[0] + 8, q[1]); } }
    x.restore(); x.strokeStyle = '#3a2a1c'; x.lineWidth = 3; x.strokeRect(RX.x, RX.y, RX.w, RX.h);
    // World Express panel
    x.fillStyle = '#efe7d0'; x.fillRect(WXB.x, WXB.y, WXB.w, WXB.h); x.strokeRect(WXB.x, WXB.y, WXB.w, WXB.h);
    x.font = 'bold 26px Georgia, serif'; x.fillStyle = '#1e1a16'; x.textAlign = 'left'; x.fillText('World Express', WXB.x + 24, WXB.y + 34);
    x.font = 'italic 17px Georgia, serif'; x.fillText('imagined line, from Westerly via New York', WXB.x + 24, WXB.y + 60);
    const w1 = R.SEGMENTS.wx1, w0 = R.SEGMENTS.wx0; x.strokeStyle = '#3a3f4a'; x.lineWidth = 3.4; x.setLineDash([9, 6]); x.beginPath(); [...w0.pts.slice(1), ...w1.pts.slice(1)].forEach((p, i) => { const q = wp(pt(p)); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke(); x.setLineDash([]);
    for (const [key, [name, , , o]] of Object.entries(R.STOPS)) { if (!o.world) continue; const q = wp(pt(key)); hot.push({key, x: q[0], y: q[1]});
      x.fillStyle = '#5a1a12'; x.beginPath(); x.arc(q[0], q[1], 6, 0, 7); x.fill(); x.font = 'bold 19px Georgia, serif'; x.fillStyle = '#1e1a16'; x.textAlign = q[0] > WXB.x + WXB.w - 170 ? 'right' : 'left';
      x.fillText(name, q[0] + (x.textAlign === 'right' ? -10 : 10), q[1] - 12); x.font = '15px Georgia, serif'; x.fillStyle = '#4a4036'; x.fillText(o.sub.split(' - ')[0], q[0] + (x.textAlign === 'right' ? -10 : 10), q[1] + 10); }
    // heading strip (no repeated railway name: the fascia carries that)
    x.fillStyle = '#2a211a'; x.fillRect(0, 0, MW, 56); x.fillStyle = '#e8dcc0'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center';
    x.fillText('Southeastern New England, Rhode Island, Cape Cod & the Islands  -  tap a station to go there', MW / 2, 30);
    mapInfo = {hot, MW, MH};
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // ---------- A-Frame buttons (dark glass + brass) ----------
  function aBtn(parent, label, w, h, pos, fn, primary) {
    const p = document.createElement('a-plane'); p.setAttribute('class', 'btn'); p.setAttribute('width', w); p.setAttribute('height', h); p.setAttribute('position', pos.join(' '));
    p.setAttribute('material', 'shader: flat; color: ' + (primary ? '#6e5426' : '#1d2124'));
    const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', primary ? '#f3e6c8' : '#d8bf86'); t.setAttribute('width', w * 0.95);
    t.setAttribute('wrap-count', Math.max(label.length + 2, w * 22)); p.dataset.w = w; t.setAttribute('position', '0 0 0.006'); p.appendChild(t);
    if (fn) p.addEventListener('click', e => { e.stopPropagation && e.stopPropagation(); fn(); }); parent.appendChild(p); return p;
  }
  const setTxt = (el, v) => { const t = el && el.querySelector('a-text'); if (t && t.getAttribute('value') !== v) { t.setAttribute('wrap-count', Math.max(v.length + 2, (+el.dataset.w || 1) * 22)); t.setAttribute('value', v); } };
  // world-anchored A-Frame entity placed in the depot frame (re-parented into G so it follows W3D.root)
  function anchor(lx, ly, lz, ry, cb) { const el = document.createElement('a-entity'); const place = () => { G.add(el.object3D); el.object3D.position.set(lx, ly, lz); el.object3D.rotation.set(0, ry, 0); cb && cb(el); };
    el.addEventListener('loaded', place, {once: true}); document.querySelector('a-scene').appendChild(el); return el; }
  function buildFurniture(M, mapTex) {
    // map table at the left of the forecourt, podium at the right; both face the arrival spot
    const face = (x, z) => Math.atan2(ARRIVE[0] - x, ARRIVE[1] - z);
    { const x = -4.6, z = 9.2, ry = face(x, z), B = Builder(M), tg = new T.Group(); tg.position.set(x, 0, z); tg.rotation.y = ry; G.add(tg);
      B.box(2.7, 0.1, 1.7, M.mahog, [0, 1.0, 0], [0.26, 0, 0], 1); for (const [a, b] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) B.box(0.12, b < 0 ? 1.2 : 0.8, 0.12, M.mahog, [a, (b < 0 ? 1.2 : 0.8) / 2, b], null, 1);
      B.box(2.8, 0.06, 0.06, M.brass, [0, 0.83, 0.83]); B.build(tg);
      const top = new T.Mesh(new T.PlaneGeometry(2.56, 1.44), new T.MeshBasicMaterial({map: mapTex, color: 0xe4e4e4}));
      const el = anchor(x, 0, z, ry, e => { e.object3D.position.y = 1.058; e.object3D.rotation.set(-Math.PI / 2 + 0.26, 0, 0, 'YXZ'); e.object3D.rotation.y = ry; e.setObject3D('mesh', top); });
      el.setAttribute('class', 'btn'); el.id = 'ocw-map';
      el.addEventListener('click', ev => { const it = ev.detail && ev.detail.intersection; if (!it || !it.uv || !mapInfo) return; const px = it.uv.x * mapInfo.MW, py = (1 - it.uv.y) * mapInfo.MH;
        let best = null, bd = 34 * 34; for (const h of mapInfo.hot) { const d = (h.x - px) ** 2 + (h.y - py) ** 2; if (d < bd) { bd = d; best = h.key; } } if (best) board({station: best}); }); }
    { const x = 4.6, z = 9.2, ry = face(x, z), B = Builder(M), tg = new T.Group(); tg.position.set(x, 0, z); tg.rotation.y = ry; G.add(tg);
      B.box(1.9, 1.05, 0.5, M.mahog, [0, 0.53, -0.1], null, 1); B.box(2.0, 0.08, 0.6, M.brass, [0, 1.07, -0.1]); B.box(1.95, 1.0, 0.06, M.iron, [0, 1.55, -0.33], [-0.5, 0, 0]); B.build(tg);
      anchor(x, 0, z, ry, e => {
        const panel = document.createElement('a-entity'); panel.setAttribute('position', '0 1.56 -0.31'); panel.setAttribute('rotation', '-28.6 0 0'); e.appendChild(panel);
        aBtn(panel, '<', 0.22, 0.18, [-0.8, 0.33, 0.04], () => setLine(S.line - 1));
        podium.line = aBtn(panel, 'Line', 1.3, 0.18, [0, 0.33, 0.04], null); aBtn(panel, '>', 0.22, 0.18, [0.8, 0.33, 0.04], () => setLine(S.line + 1));
        podium.board = aBtn(panel, 'BOARD & RIDE', 1.4, 0.2, [0, 0.1, 0.04], () => board({}), true);
        aBtn(panel, 'Slower', 0.5, 0.17, [-0.62, -0.13, 0.04], () => setSpeed(S.si - 1)); podium.speed = aBtn(panel, '1x', 0.5, 0.17, [0, -0.13, 0.04], null); aBtn(panel, 'Faster', 0.5, 0.17, [0.62, -0.13, 0.04], () => setSpeed(S.si + 1));
        podium.view = aBtn(panel, 'View: Scenic', 0.8, 0.17, [-0.42, -0.35, 0.04], () => setView()); aBtn(panel, "Bird's-eye", 0.8, 0.17, [0.42, -0.35, 0.04], () => board({overview: true}));
        refresh(); }); }
  }

  // ---------- state + controls shared by podium, HUD and VR console ----------
  const api = () => S.api && W3D.inRoom === 'oldcolony' ? S.api : null;
  function stJump(d) {   // riding: hop to the previous / next station on this line; otherwise walk the station list
    const a = api(); if (!a) return; const st = a.state;
    if (st.riding && a.jump) { const ent = Object.entries(st.Rr.st).filter(([k]) => a.all[k] && !a.all[k].junction).sort((x, y) => x[1] - y[1]);
      const here = st.s - 12; const pick = d > 0 ? ent.find(([, v]) => v > here + 20) : [...ent].reverse().find(([, v]) => v < here - 20); if (pick && a.jump(pick[0])) return refresh(); }
    a.step(d); refresh(); }
  function setLine(i) { const n = (S.routes || []).length || 1; S.line = ((i % n) + n) % n; const a = api(); if (a) a.route(S.line); refresh(); }
  function setSpeed(i) { S.si = Math.max(0, Math.min(SPEEDS.length - 1, i)); const a = api(); if (a) a.speed(S.si, true); refresh(); }
  function setView(v) { S.view = v || ({scenic: 'cab', cab: 'aerial', aerial: 'scenic'})[S.view]; const a = api(); if (a) a.view(S.view); refresh(); }
  const speedLabel = () => SPEEDS[S.si] === 0 ? 'Paused' : SPEEDS[S.si] + 'x';
  function refresh() {
    const r = S.routes && S.routes[S.line], a = api();
    if (a) { S.line = a.state.route; S.si = a.state.si; S.view = a.state.view; }
    setTxt(podium.line, r ? 'Line ' + (S.line + 1) + ': ' + r.name.split(':')[0].replace(/\s*\(.*$/, '').split(' via ')[0].slice(0, 34) : 'Line'); setTxt(podium.speed, speedLabel()); setTxt(podium.view, 'View: ' + (VIEWS[S.view] || 'Scenic'));
    if (hud) hud.update(); if (vrc) vrc.update();
  }

  // ---------- boarding: depart the depot, through the tunnel, into the regional network ----------
  const sceneEl = () => document.querySelector('a-scene');
  const L2W = (lx, ly, lz) => { const v = new T.Vector3(lx, ly, lz); G.updateMatrixWorld(); return G.localToWorld(v); };
  function lookAt(from, to) { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls']; const yaw = Math.atan2(-(to.x - from.x), -(to.z - from.z));
    const rig = document.querySelector('#rig'); if (sceneEl().is('vr-mode')) { faceYaw(yaw); return; } rig.object3D.rotation.y = yaw; if (lc) { lc.yawObject.rotation.y = 0; lc.pitchObject.rotation.x = -Math.atan2(from.y - to.y, Math.hypot(to.x - from.x, to.z - from.z)); } }
  function faceYaw(yaw) { const rig = document.querySelector('#rig'), cam = document.querySelector('[camera]'); if (!rig || !cam) return; const e = new T.Euler().setFromQuaternion(cam.object3D.quaternion, 'YXZ');
    if (sceneEl().is('vr-mode')) rig.object3D.rotation.y = yaw - e.y; else { rig.object3D.rotation.y = yaw; const lc = cam.components['look-controls']; if (lc) lc.yawObject.rotation.y = 0; } }
  async function loadRoom() { if (S.room) return S.room; const m = await import(MOD); S.room = m.default; return S.room; }
  async function board(o) {
    o = o || {}; if (S.busy || !window.FP_ROOMS || FP_ROOMS.busy) return; if (FP_ROOMS.current && FP_ROOMS.current !== 'oldcolony') return;
    S.busy = true; setTxt(podium.board, 'All aboard...');
    try {
      const roomP = loadRoom();
      if (!o.station && !o.overview && !o.instant) await departure();
      await roomP;
      if (FP_ROOMS.current !== 'oldcolony') { const ok = await FP_ROOMS.enter('oldcolony'); if (!ok) throw new Error('enter failed'); }
      const want = {line: S.line, si: S.si, view: S.view}; wireCtx(); const a = S.api = S.room.api; S.line = want.line;
      a.route(want.line); a.speed(want.si, true); a.view(want.view); S.line = want.line;
      if (o.station) { a.go(o.station); }
      else if (o.overview) { a.route(S.line); a.overview(true); }
      else { a.route(S.line); const st = a.state, at = st.Rr.st.raynham; if (at != null && at > 60) { st.s = at + 14; st.wait = 1; a.reverse(false); } a.ride(true); }
      showHud(true);
    } catch (e) { log('board failed: ' + (e && e.message || e)); if (W3D.toast) W3D.toast('The railroad could not load - try again', 3000); }
    resetTrain(); S.busy = false; setTxt(podium.board, 'BOARD & RIDE'); refresh();
  }
  function departure() {   // the depot train pulls out toward the tunnel with you riding above it (elevated, unobstructed)
    return new Promise(res => {
      const rig = document.querySelector('#rig'); JFVR.fly = true; let t = 0, x = trainX0, v = 0; const t0 = performance.now(); let last = t0;
      const step = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; v = Math.min(14, v + 2.6 * dt); x -= v * dt; train.position.x = x;
        const cam = L2W(x + 34, 16, TRACK_Z + 9), tgt = L2W(x - 6, 2, TRACK_Z); rig.object3D.position.set(cam.x, cam.y - 1.6, cam.z); if (t < 0.06) lookAt(cam, tgt); else if (!sceneEl().is('vr-mode')) { const yaw = Math.atan2(-(tgt.x - cam.x), -(tgt.z - cam.z)); rig.object3D.rotation.y = yaw; }
        if (x < TUNNEL_X + 2 || t > 9) return res(); requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function resetTrain() { if (train) train.position.x = trainX0; }
  function wireCtx() {   // give the room the camera helpers this page has (face, pitch, bird's-eye) and hook its state changes
    const R = S.room, ctx = R && R.ctx; if (!ctx || ctx._ocw) return; ctx._ocw = true;
    ctx.face = y => faceYaw(y);
    ctx.camYaw = () => { const cam = document.querySelector('[camera]'); return cam ? new T.Euler().setFromQuaternion(cam.object3D.quaternion, 'YXZ').y : 0; };
    ctx.pitch = p => { if (sceneEl().is('vr-mode')) return; const lc = document.querySelector('[camera]').components['look-controls']; if (lc) lc.pitchObject.rotation.x = p; };
    let back = null; ctx.overview = (on, x, z, h) => { const s = sceneEl(), rig = document.querySelector('#rig'), O = FP_ROOMS.ROOM_ORIGIN;
      if (on) { back = rig.object3D.position.clone(); JFVR.fly = true; rig.object3D.position.set(O.x + x, O.y + h, O.z + z); s.camera.far = 9000; s.camera.updateProjectionMatrix(); ctx.pitch(-Math.PI / 2 + 0.01); }
      else { s.camera.far = 6000; s.camera.updateProjectionMatrix(); if (back) rig.object3D.position.copy(back); back = null; ctx.pitch(0); } };
    const prev = ctx.onState; ctx.onState = a => { prev && prev(a); refresh(); };
  }
  function goHome() { if (FP_ROOMS.current === 'oldcolony') FP_ROOMS.leave({spot: 'oldcolony'}); }

  // ---------- desktop panel (dark glass / brass) ----------
  function makeHud() {
    const st = document.createElement('style'); st.textContent = `#ocw-hud{position:fixed;top:12px;right:12px;z-index:40;width:330px;max-height:calc(100vh - 90px);overflow:auto;background:rgba(18,20,22,0.86);border:1px solid #8a6d36;border-radius:8px;color:#e8dcc0;font:13px Georgia,serif;padding:10px 12px;display:none}
#ocw-hud h3{margin:0 0 6px;font:bold 15px Georgia,serif;color:#d8bf86;letter-spacing:.5px}#ocw-hud select{width:100%;background:#1d2124;color:#e8dcc0;border:1px solid #5a4a2a;border-radius:4px;padding:3px;margin:2px 0 6px;font:12px Georgia,serif}
#ocw-hud button{background:#1d2124;color:#d8bf86;border:1px solid #5a4a2a;border-radius:4px;padding:4px 7px;margin:2px 2px 2px 0;font:12px Georgia,serif;cursor:pointer}#ocw-hud button.on{background:#6e5426;color:#f3e6c8;border-color:#a8843f}
#ocw-hud .row select{flex:1 1 0;min-width:0;width:auto;margin:2px}#ocw-hud .row{display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin:3px 0}#ocw-hud .lab{color:#a99c7e;font-size:11px;margin-right:4px}#ocw-hud .st{color:#cbbf9f;font-size:12px;margin-top:4px}`;
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'ocw-hud'; document.body.appendChild(d);
    d.innerHTML = `<h3>Old Colony Railroad</h3><div class="lab">Line</div><div class="row"><button data-a="lp">&lt;</button><select id="ocw-line" style="flex:1;width:auto"></select><button data-a="ln">&gt;</button></div>
<div class="lab">Station</div><div class="row"><button data-a="sp">&lt;</button><select id="ocw-stop" style="flex:1;width:auto"></select><button data-a="sn">&gt;</button></div>
<div class="row"><button data-a="ride" id="ocw-ride">Ride this line</button><button data-a="rev" id="ocw-rev">Reverse</button><button data-a="ovw" id="ocw-ovw">Bird's-eye</button></div>
<div class="lab">Speed</div><div class="row" id="ocw-speeds"></div><div class="lab">View</div><div class="row" id="ocw-views"></div>
<div class="row"><button data-a="home">Back to the Raynham depot</button></div><div class="st" id="ocw-status"></div><div class="st" style="font-size:11px;color:#8f846a">Keys: - / + or [ / ] speed, P pause, B reverse, R ride, V view, O bird's-eye, H / N station, , / . line</div>`;
    const sp = d.querySelector('#ocw-speeds'); SPEEDS.forEach((k, i) => { const b = document.createElement('button'); b.dataset.si = i; b.textContent = k === 0 ? 'Pause' : k + 'x'; sp.appendChild(b); });
    const vw = d.querySelector('#ocw-views'); Object.entries(VIEWS).forEach(([k, n]) => { const b = document.createElement('button'); b.dataset.v = k; b.textContent = n; vw.appendChild(b); });
    const ls = d.querySelector('#ocw-line'); (S.routes || []).forEach(r => { const o = document.createElement('option'); o.value = r.i; o.textContent = (r.i + 1) + '. ' + r.name; ls.appendChild(o); });
    ls.onchange = () => setLine(+ls.value);
    let stopsFilled = false; const ss = d.querySelector('#ocw-stop');
    const fillStops = () => { const a = api(); if (!a || stopsFilled) return; stopsFilled = true; let n = 0; for (const [gname, keys] of a.groups) { const og = document.createElement('optgroup'); og.label = gname; for (const k of keys) { const o = document.createElement('option'); o.value = k; o.textContent = (++n) + '. ' + a.all[k].name; og.appendChild(o); } ss.appendChild(og); } };
    ss.onchange = () => { const a = api(); if (!a) return; if (!(a.state.riding && a.jump && a.jump(ss.value))) a.go(ss.value); };
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = api();
      if (b.dataset.si) return setSpeed(+b.dataset.si); if (b.dataset.v) return setView(b.dataset.v);
      const act = b.dataset.a; if (act === 'lp') setLine(S.line - 1); else if (act === 'ln') setLine(S.line + 1); else if (act === 'home') goHome();
      else if (!a) return; else if (act === 'sp') return stJump(-1); else if (act === 'sn') return stJump(1); else if (act === 'ride') a.ride(!a.state.riding); else if (act === 'rev') a.reverse(); else if (act === 'ovw') a.overview(); refresh(); });
    return {el: d, update() { fillStops(); const a = api(); if (a && document.activeElement !== ss) { const k = a.order[a.state.cur]; if (k && ss.value !== k) ss.value = k; } ls.value = S.line; d.querySelectorAll('#ocw-speeds button').forEach(b => b.classList.toggle('on', +b.dataset.si === S.si)); d.querySelectorAll('#ocw-views button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
      if (a) { d.querySelector('#ocw-ride').textContent = a.state.riding ? 'Stop riding' : 'Ride this line'; d.querySelector('#ocw-rev').classList.toggle('on', a.state.dir < 0); d.querySelector('#ocw-ovw').classList.toggle('on', !!a.state.overview);
        const up = a.upcoming(); d.querySelector('#ocw-status').textContent = 'Line ' + (a.state.route + 1) + ' - ' + (a.state.riding ? 'riding' : 'on foot') + ' - ' + speedLabel() + (a.state.dir < 0 ? ' reverse' : '') + (up ? ' - next: ' + up : ''); } }};
  }
  // ---------- VR console on the rig (cab-style desk below your view, only in the railroad and only in XR) ----------
  function makeVrConsole() {
    const rig = document.querySelector('#rig'); if (!rig) return null; const e = document.createElement('a-entity'); e.id = 'ocw-vrc'; e.setAttribute('position', '0 0.95 -0.75'); e.setAttribute('rotation', '-38 0 0'); e.setAttribute('visible', false); rig.appendChild(e);
    const bg = document.createElement('a-plane'); bg.setAttribute('width', 1.5); bg.setAttribute('height', 0.62); bg.setAttribute('material', 'shader: flat; color: #121416; opacity: 0.9; transparent: true'); bg.setAttribute('position', '0 0 -0.005'); e.appendChild(bg);
    const a = () => api(), B = [], mk = (l, w, p, fn, pr) => { const b = aBtn(e, l, w, 0.12, p, fn, pr); B.push(b); return b; };
    mk('Slower', 0.3, [-0.55, 0.22, 0], () => setSpeed(S.si - 1)); const sp = mk('1x', 0.3, [-0.2, 0.22, 0], () => setSpeed(S.si === 0 ? 3 : 0)); mk('Faster', 0.3, [0.15, 0.22, 0], () => setSpeed(S.si + 1)); mk('Reverse', 0.36, [0.53, 0.22, 0], () => a() && a().reverse());
    mk('< Line', 0.3, [-0.55, 0.07, 0], () => setLine(S.line - 1)); const rd = mk('Ride', 0.3, [-0.2, 0.07, 0], () => a() && a().ride(!a().state.riding), true); mk('Line >', 0.3, [0.15, 0.07, 0], () => setLine(S.line + 1)); const vw = mk('Scenic', 0.36, [0.53, 0.07, 0], () => setView());
    mk('< Station', 0.3, [-0.55, -0.08, 0], () => stJump(-1)); mk('Station >', 0.3, [-0.2, -0.08, 0], () => stJump(1)); mk("Bird's-eye", 0.3, [0.15, -0.08, 0], () => a() && a().overview()); mk('Raynham', 0.36, [0.53, -0.08, 0], goHome);
    const info = document.createElement('a-text'); info.setAttribute('align', 'center'); info.setAttribute('color', '#d8bf86'); info.setAttribute('width', 1.4); info.setAttribute('position', '0 -0.22 0.005'); e.appendChild(info);
    let on = null; return {update() { const want = !!(api() && sceneEl().is('vr-mode')); if (want !== on) { on = want; e.setAttribute('visible', want); B.forEach(b => b.classList.toggle('btn', want)); }
      setTxt(sp, speedLabel()); setTxt(vw, VIEWS[S.view] || 'Scenic'); const x = api(); if (x) { setTxt(rd, x.state.riding ? 'Stop' : 'Ride'); const r = S.routes && S.routes[S.line]; info.setAttribute('value', (r ? r.name.slice(0, 70) : '') + (x.upcoming() ? '  -  next: ' + x.upcoming() : '')); } }};
  }
  function showHud(on) { if (!hud) return; hud.el.style.display = on && !sceneEl().is('vr-mode') ? 'block' : 'none'; }
  document.addEventListener('keydown', e => { if (!api() || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; const a = api(), k = e.key;
    if (k === '-' || k === '_' || k === '[') setSpeed(S.si - 1); else if (k === '=' || k === '+' || k === ']') setSpeed(S.si + 1); else if (k === 'p' || k === 'P') setSpeed(S.si === 0 ? 3 : 0);
    else if (k === 'b' || k === 'B') a.reverse(); else if (k === 'r' || k === 'R') a.ride(!a.state.riding); else if (k === 'v' || k === 'V') setView(); else if (k === 'o' || k === 'O') a.overview();
    else if (k === 'n' || k === 'N') return stJump(1); else if (k === 'h' || k === 'H') return stJump(-1); else if (k === ',') setLine(S.line - 1); else if (k === '.') setLine(S.line + 1); else return; refresh(); });

  // ---------- menus (2D Go to, VR menu, spots) ----------
  function menus() {
    const pane = document.getElementById('pane-go');
    if (pane && !document.getElementById('go-oldcolony')) { const d = document.createElement('div'); d.className = 'grp'; d.id = 'go-oldcolony'; d.innerHTML = '<span class="sec">Old Colony Railroad</span>';
      const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Raynham depot (train)'; b1.addEventListener('click', () => W3D.spots.oldcolony());
      const b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Board & ride the network'; b2.addEventListener('click', () => board({}));
      d.appendChild(b1); d.appendChild(b2); pane.insertBefore(d, pane.firstChild); }
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('vr-oldcolony')) { const p = document.createElement('a-plane'); p.id = 'vr-oldcolony'; p.setAttribute('class', 'btn'); p.setAttribute('position', '0 0.62 0'); p.setAttribute('width', 2.2); p.setAttribute('height', 0.26);
      p.setAttribute('material', 'shader:flat;color:#6e5426'); const t = document.createElement('a-text'); t.setAttribute('value', 'Raynham depot - Old Colony train'); t.setAttribute('align', 'center'); t.setAttribute('color', '#f3e6c8'); t.setAttribute('width', 2.4); p.appendChild(t);
      p.addEventListener('click', () => { if (FP_ROOMS.current === 'oldcolony') goHome(); else W3D.spots.oldcolony(); }); bar.appendChild(p); }
  }
  function arrive() { if (FP_ROOMS.current === 'oldcolony') return goHome(); const p = L2W(ARRIVE[0], 0, ARRIVE[1]); W3D.teleportTo(p.x, Y0 + 0.3, p.z, (RY + 0) * 180 / Math.PI); const lc = document.querySelector('[camera]').components['look-controls']; if (lc && !sceneEl().is('vr-mode')) lc.pitchObject.rotation.x = 0.06; }

  // ---------- the real rail alignment runs through the depot: hide the world's own ballast/rails under it, clear trees, cut Google tiles ----------
  function toLocal(x, z) { const dx = x - C.x, dz = z - C.z, c = Math.cos(RY), s = Math.sin(RY); return [dx * c - dz * s, dx * s + dz * c]; }
  function clearSite() { sinkRail(); siteMask();
    // the world may still be building (buildRail / trees run after the core terrain): repeat once the world is ready, and once more after that
    let n = 0; const iv3 = setInterval(() => { if (++n > 600) clearInterval(iv3); if (!window.W3D_READY) return; clearInterval(iv3); sinkRail(); setTimeout(sinkRail, 5000); }, 500);
  }
  function sinkRail() {
    let sunk = 0, trees = 0;
    for (const o of W3D.root.children) {
      if (!o.isMesh || o.isInstancedMesh || !o.material || !o.geometry || !o.geometry.attributes.position) continue;
      const m = o.material, hex = m.color ? m.color.getHex() : -1;
      if (!((m.isMeshLambertMaterial && hex === 0x7a7066) || (m.isMeshStandardMaterial && hex === 0x5b5048 && m.metalness === 0.6))) continue;
      const p = o.geometry.attributes.position; let ch = false;
      for (let i = 0; i < p.count; i++) { const [lx, lz] = toLocal(p.getX(i), p.getZ(i)); if (lx > -98 && lx < 27.5 && lz > -22 && lz < -8) { p.setY(i, Y0 - 4); ch = true; sunk++; } }
      if (ch) { p.needsUpdate = true; o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox && o.geometry.computeBoundingBox(); }
    }
    for (const im of W3D.root.children) { if (!im.isInstancedMesh || im.count < 200 || im.position.lengthSq() > 0.01 || im.rotation.y !== 0 || im.scale.x !== 1) continue; const e = im.instanceMatrix.array; let ch = false;
      for (let i = 0; i < im.count; i++) { const o = i * 16; if (e[o] === 0 && e[o + 5] === 0) continue; const [lx, lz] = toLocal(e[o + 12], e[o + 14]); if (lx < -100 || lx > 32 || lz < -27 || lz > 23) continue;
        e[o] = e[o + 1] = e[o + 2] = e[o + 4] = e[o + 5] = e[o + 6] = e[o + 8] = e[o + 9] = e[o + 10] = 0; ch = true; trees++; }
      if (ch) { im.instanceMatrix.needsUpdate = true; (S.cleared = S.cleared || new Set()).add((im.name || im.material && im.material.name || 'inst') + '@' + im.position.toArray().map(Math.round).join(',')); } }
    log('site cleared: rail verts sunk ' + sunk + ', trees ' + trees);
  }
  function siteMask() {
    // Real Earth: show our ground + depot here instead of the photo tiles (same mechanism as the other hand-built sites)
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [lx, lz] of [[-98, -24], [-98, 20], [29, -24], [29, 20]]) { const p = L2W(lx, 0, lz); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    (W3D.maskHooks = W3D.maskHooks || []).push(h => h.rect(x0, z0, x1, z1, 12));
    { let n = 0; const iv2 = setInterval(() => { const RE = W3D.realEarth; if (++n > 240) clearInterval(iv2); if (!(RE && RE.rebuildMask && W3D.clipU && W3D.clipU.jfMask && W3D.clipU.jfMask.value)) return; clearInterval(iv2); RE.rebuildMask(); }, 250); }   // as soon as Real Earth has a mask
  }

  // ---------- start ----------
  async function init() {
    T = window.THREE;
    // ground under the footprint: sit the depot on the highest point, the granite plinth hides the rest
    G = new T.Group(); G.name = 'oldcolony-depot'; G.rotation.y = RY;
    { let hi = -1e9; const cr = Math.cos(RY), sr = Math.sin(RY);
      for (let lx = -43; lx <= 27; lx += 7) for (let lz = -20; lz <= 16; lz += 6) { const x = C.x + lx * cr + lz * sr, z = C.z - lx * sr + lz * cr; hi = Math.max(hi, W3D.groundAt(x, z, 999)); }
      Y0 = isFinite(hi) ? hi : 34; }
    G.position.set(C.x, Y0, C.z); W3D.root.add(G);
    { const c = Math.cos(-RY), s = Math.sin(-RY);   // walkable surfaces in the rotated depot frame
      const ko = W3D.keepOut = W3D.keepOut || []; for (const lx of [-56, -36, -16, 4, 20]) { const p = L2W(lx, 0, -2); ko.push({x: p.x, z: p.z, r: lx === -56 ? 12 : 21}); }   // no grass blades through the paving
      if (W3D.floors) W3D.floors.push({x0: 0, x1: 0, z0: 0, z1: 0, y: -1e4});   // nudges grass.js to re-scatter
      (W3D.gHooks = W3D.gHooks || []).push((x, z, y, g) => { if (W3D.roomPhys) return null; const dx = x - C.x, dz = z - C.z, lx = dx * c + dz * s, lz = -dx * s + dz * c;
        if (lx < -43 || lx > 27 || lz < -22 || lz > 18) return null; if (lx > -29 && lx < 17 && lz > -13.5 && lz < -10.4) return Math.max(g, Y0 + 0.9); return Math.max(g, Y0 + 0.08); }); }
    const M = mats(textures()); buildDepot(M); buildTrain(M);
    try { clearSite(); } catch (e) { log('site clear: ' + e); }
    W3D.spots.oldcolony = W3D.spots.railroad = arrive;
    menus(); setInterval(menus, 3000);
    let D = null; try { D = await loadData(); } catch (e) { log('data: ' + e); }
    buildFurniture(M, D ? drawMap(D) : null);
    hud = makeHud(); vrc = makeVrConsole();
    setInterval(() => { const inR = FP_ROOMS.current === 'oldcolony'; if (inR && S.room && S.room.api) { S.api = S.room.api; const a = S.api, fly = !!(a.state.riding || a.state.overview); if (JFVR.fly !== fly) JFVR.fly = fly; }
      showHud(inR); if (vrc) vrc.update(); if (inR && hud) hud.update(); }, 300);
    sceneEl().addEventListener('enter-vr', () => showHud(false)); sceneEl().addEventListener('exit-vr', () => showHud(FP_ROOMS.current === 'oldcolony'));
    window.FP_OLDCOLONY = {board, home: goHome, arrive, setSpeed, setView, setLine, state: S, group: G, L2W};
    refresh(); log('depot ready at ' + C.x + ',' + Y0.toFixed(1) + ',' + C.z);
    const q = new URLSearchParams(location.search).get('spot'); if (q === 'oldcolony' || q === 'railroad') { arrive(); setTimeout(arrive, 1500); }
  }
  let tries = 0; const iv = setInterval(() => { if (!(window.W3D && W3D.root && W3D.spots && W3D.teleportTo && W3D.groundAt && window.THREE && window.FP_ROOMS && document.querySelector('#rig') && W3D.terrainH && W3D.terrainH(C.x, C.z) > 5)) { if (++tries > 600) clearInterval(iv); return; }
    clearInterval(iv); init().catch(e => console.warn('oldcolony depot: ' + (e && e.message || e))); }, 500);
})();
