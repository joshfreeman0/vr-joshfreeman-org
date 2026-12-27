/* Raynham - Widett Circle Stadium + Ama -> Widett -> Walker Memorial high-speed electric rail spine (Dec 26 2026). Additive module.
   - Widett Circle Stadium + Park (v2 proposal, Nov 15 2026) at its real South Boston place (~42.3396, -71.0615), in the Boston real-earth frame
     (RE.anchors.boston), seated on the Google 3D tiles / city ground: oval bowl with tiered seating, glass-and-concrete facade, two retractable
     roof panels (shown open), white lattice arch about 450 ft tall, park ring, and the stadium station entrance with a high-speed platform
     alongside the east concourse (the proposal puts the station under the stadium; here the platform is shown beside it so it can be seen and walked).
   - Slim dual-track high-speed electric line with catenary portals: Ama (I-495 / Route 24, 41.9468, -71.0211) -> Raynham Park ->
     Raynham under-pond rail tunnel (South Coast Rail Phase 2 alignment) -> north on the Phase 2 corridor -> Widett Circle -> South Station ->
     across the Charles River -> Walker Memorial / MIT.
   - Because the Boston city frame and the home (Raynham) frame are different world positions, the southern part of the line is drawn twice:
     once in the Boston frame and once in the home frame, each only while the camera is in that frame.
   - Upgraded Red Line and Commuter Rail stop markers at Widett Circle hub, South Station and Kendall/MIT.
   Spots: ?spot=widett-stadium (aliases widett, stadium, widett-circle), ?spot=ama-rail (alias ama), ?spot=widett-station, ?spot=walker-rail.
   Concept visualisation, not a survey. Public. */
(function () {
  'use strict';
  if (window.__fpWidettRail) return; window.__fpWidettRail = 1;
  const W3D = window.W3D = window.W3D || {};
  const hud = t => { try { if (W3D.toast) W3D.toast(t, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(t); } catch (e) {} };
  const D2R = Math.PI / 180;
  function kxy(lat) { const p = lat * D2R; return { kx: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p), ky: 111132.954 - 559.822 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p) }; }
  const BOS = { lat: 42.36055, lon: -71.05035, x: 100000, z: 60000 };
  const HOME = { lat: 41.928658149882345, lon: -71.06797286566898, x: 0, z: 0, kx: 82938.7775, ky: 111071.9356 };
  function proj(F, lat, lon) { const k = F.kx ? F : Object.assign({}, F, kxy(F.lat)); return [F.x + (lon - F.lon) * k.kx, F.z - (lat - F.lat) * k.ky]; }
  function bosAnchor() { const RE = W3D.realEarth; if (RE && RE.anchors && RE.anchors.boston) { const a = RE.anchors.boston; return { lat: a.lat, lon: a.lon, x: a.x !== undefined ? a.x : 100000, z: a.z !== undefined ? a.z : 60000, kx: a.kx, ky: a.ky }; } return BOS; }

  const WIDETT = [42.3396, -71.0615];
  const AMA = [41.9468, -71.0211];
  const WALKER = [42.3593657, -71.0883014];
  const SOUTH = [42.3512, -71.0552];

  // South Coast Rail Phase 2 alignment (from Josh's South Coast Rail Phases 1-3 KMZ), [lon, lat], north portal of the Raynham tunnel -> Canton Junction
  const P2 = [[-71.0738,41.9486],[-71.0732,41.9654],[-71.0761,41.9817],[-71.0811,41.9976],[-71.0861,42.0134],[-71.0911,42.0294],[-71.0962,42.0455],[-71.1012,42.0615],[-71.1014,42.0779],[-71.097,42.0941],[-71.1005,42.1106],[-71.1066,42.1258],[-71.1228,42.1372],[-71.1353,42.1512],[-71.1536,42.1629]];
  // Raynham under-pond rail tunnel, north portal -> south portal
  const TUN = [[-71.073835,41.948634],[-71.074003,41.945097],[-71.074177,41.94146],[-71.07432,41.937809],[-71.074479,41.934172],[-71.074627,41.930514],[-71.07479,41.926885],[-71.075009,41.923139],[-71.07609,41.919377],[-71.077355,41.915883],[-71.078619,41.912397],[-71.079445,41.91018]];

  // Full spine as [lat, lon]
  const SPINE = [];
  const push = (lat, lon) => { const l = SPINE[SPINE.length - 1]; if (!l || Math.abs(l[0] - lat) > 1e-6 || Math.abs(l[1] - lon) > 1e-6) SPINE.push([lat, lon]); };
  push(AMA[0], AMA[1]);
  push(41.9600, -71.0450); push(41.9800, -71.0754);            // Ama -> Raynham Park (Route 24 Line branch)
  push(41.9486, -71.0738);                                     // Raynham Place -> tunnel north portal
  TUN.forEach(p => push(p[1], p[0]));                           // through the under-pond tunnel
  TUN.slice(0, -1).reverse().forEach(p => push(p[1], p[0]));  // and back north through it toward Boston
  P2.forEach(p => push(p[1], p[0]));                            // Phase 2 north to Canton Junction
  push(42.1900, -71.1300); push(42.2200, -71.0950); push(42.2600, -71.0750); push(42.3000, -71.0660); push(42.3250, -71.0630);
  push(WIDETT[0], -71.0640);                                   // Widett Circle Stadium (west side, along the buried rail corridor)
  push(42.3460, -71.0600); push(SOUTH[0], SOUTH[1]);            // -> South Station
  push(42.3560, -71.0560); push(42.3620, -71.0620); push(42.3645, -71.0720); push(42.3630, -71.0810); push(42.3612, -71.0872);
  push(WALKER[0] + 0.0009, WALKER[1] + 0.0006);                 // -> Walker Memorial / MIT

  // ---------- ground ----------
  const _rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(0, -1, 0);
  function groundY(x, z) {
    const RE = W3D.realEarth;
    if (RE && RE.tiles && RE.tiles.group && RE.tiles.group.visible) { _rc.set(_o.set(x, 900, z), _d); _rc.far = 2000; const h = _rc.intersectObject(RE.tiles.group, true)[0]; if (h) return h.point.y; }
    if (W3D.cityH) { const c = W3D.cityH(x, z); if (c !== null && c !== undefined && isFinite(c)) return c; }
    if (W3D.groundAt) { const v = W3D.groundAt(x, z, 999); if (isFinite(v) && v > -60 && v < 400) return v; }
    return null;
  }

  // ---------- materials ----------
  const std = o => { const m = new THREE.MeshStandardMaterial(o); if (W3D.env) { m.envMap = W3D.env; m.envMapIntensity = 0.6; } return m; };
  let MAT = null;
  function mats() { if (MAT) return MAT; MAT = {
    concrete: std({ color: 0xb9b4aa, roughness: 0.85 }),
    concreteD: std({ color: 0x8d8a84, roughness: 0.9 }),
    glass: std({ color: 0x6f8aa3, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.82 }),
    roof: std({ color: 0xe9e9e6, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide }),
    arch: std({ color: 0xf2f2ef, roughness: 0.35, metalness: 0.45 }),
    seatLo: std({ color: 0x6e1f2a, roughness: 0.8 }),
    seatHi: std({ color: 0x1d2c4d, roughness: 0.8 }),
    turf: std({ color: 0x3f7a34, roughness: 1 }),
    turfB: std({ color: 0x4a8a3c, roughness: 1 }),
    line: std({ color: 0xf4f4f0, roughness: 0.9 }),
    navy: std({ color: 0x13294b, roughness: 0.6 }),
    gold: std({ color: 0xc9a24a, roughness: 0.35, metalness: 0.7 }),
    park: std({ color: 0x5b8a45, roughness: 1 }),
    path: std({ color: 0xcfc6b4, roughness: 1 }),
    water: std({ color: 0x3d6d8c, roughness: 0.2, metalness: 0.3 }),
    rail: std({ color: 0x6b6e72, roughness: 0.4, metalness: 0.8 }),
    sleeper: std({ color: 0x5a5650, roughness: 0.95 }),
    ballast: std({ color: 0x7d7870, roughness: 1 }),
    mast: std({ color: 0x8a8f94, roughness: 0.5, metalness: 0.6 }),
    plat: std({ color: 0xa9a49b, roughness: 0.9 }),
    train: std({ color: 0xf1f1ee, roughness: 0.3, metalness: 0.3 }),
    red: std({ color: 0xb3202f, roughness: 0.5 }),
    tree: std({ color: 0x3d6b2e, roughness: 1 }),
    trunk: std({ color: 0x5b4632, roughness: 1 }),
    tunnel: std({ color: 0x3a3d42, roughness: 0.9 })
  }; return MAT; }

  // merge helper: collect transformed geometries per material
  function Batch() { this.g = new Map(); }
  Batch.prototype.add = function (geo, mat, m) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); if (!this.g.has(mat)) this.g.set(mat, []); this.g.get(mat).push(g); };
  Batch.prototype.build = function (parent) { const out = []; this.g.forEach((arr, mat) => { const merged = mergeGeos(arr); const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = false; mesh.receiveShadow = true; parent.add(mesh); out.push(mesh); arr.forEach(g => g.dispose()); }); return out; };
  function mergeGeos(arr) {
    let n = 0; arr.forEach(g => n += g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    arr.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array.subarray(0, g.attributes.position.count * 3), o * 3); nor.set(g.attributes.normal.array.subarray(0, g.attributes.position.count * 3), o * 3); o += g.attributes.position.count; });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.computeBoundingSphere(); return G;
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(), E = new THREE.Euler();
  function mat4(x, y, z, rx, ry, rz, sx, sy, sz) { E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); return new THREE.Matrix4().compose(V.set(x, y, z), Q, S1.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)); }
  function box(b, mat, x, y, z, w, h, d, ry) { b.add(new THREE.BoxGeometry(w, h, d), mat, mat4(x, y, z, 0, ry || 0, 0)); }

  // ring band between two ellipses at two heights (a conical frustum band), built as triangles
  function band(a0, b0, y0, a1, b1, y1, seg) {
    const p = [], n = seg || 96;
    for (let i = 0; i < n; i++) {
      const t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2;
      const A = [Math.cos(t0) * a0, y0, Math.sin(t0) * b0], B = [Math.cos(t1) * a0, y0, Math.sin(t1) * b0];
      const C = [Math.cos(t1) * a1, y1, Math.sin(t1) * b1], D = [Math.cos(t0) * a1, y1, Math.sin(t0) * b1];
      p.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  }
  function disc(a, b, y, seg) { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0); const g = new THREE.ShapeGeometry(s, seg || 96); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
  function ringFlat(a0, b0, a1, b1, y) { const s = new THREE.Shape(); s.absellipse(0, 0, a1, b1, 0, Math.PI * 2, false, 0); const h = new THREE.Path(); h.absellipse(0, 0, a0, b0, 0, Math.PI * 2, true, 0); s.holes.push(h); const g = new THREE.ShapeGeometry(s, 96); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }

  // ---------- stadium ----------
  const ST = { grp: null, built: false, y: null, x: 0, z: 0, tries: 0 };
  function buildStadium() {
    const m = mats(), b = new Batch(), g = new THREE.Group(); g.name = 'widett-stadium';
    // park on structure (~40 acres ~ 162,000 m2): ellipse ~ 290 x 230 m
    b.add(disc(292, 232, 0.05, 96), m.park);
    b.add(ringFlat(262, 204, 268, 210, 0.08), m.path);
    // ponds
    [[-150, 95, 34, 18], [160, -80, 30, 16], [-120, -120, 26, 14]].forEach(p => { const d = disc(p[2], p[3], 0.1, 40); d.translate(p[0], 0, p[1]); b.add(d, m.water); });
    // stadium podium / concourse base
    b.add(band(150, 122, 0, 150, 122, 6, 96), m.concrete);
    b.add(ringFlat(118, 90, 150, 122, 6), m.plat);
    // facade: glass bands between concrete piers
    b.add(band(149, 121, 6, 146, 118, 20, 96), m.glass);
    b.add(band(146, 118, 20, 144, 116, 30, 96), m.concrete);
    b.add(band(144, 116, 30, 142, 114, 44, 96), m.glass);
    for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2; const x = Math.cos(t) * 147.5, z = Math.sin(t) * 119.5; box(b, m.concreteD, x, 25, z, 1.6, 38, 1.6, -t); }
    // navy band with gold trim at the top of the facade
    b.add(band(143, 115, 40.5, 142.5, 114.5, 43.5, 96), m.navy);
    b.add(band(143.3, 115.3, 43.5, 143.1, 115.1, 44.2, 96), m.gold);
    // seating bowl: lower (red), club, upper (navy), stepping down toward the pitch
    b.add(band(140, 112, 44, 112, 86, 26, 96), m.seatHi);       // upper bowl
    b.add(band(112, 86, 26, 104, 79, 23, 96), m.concrete);      // club level front
    b.add(band(104, 79, 23, 78, 56, 9, 96), m.seatLo);          // lower bowl
    b.add(band(78, 56, 9, 74, 52, 1.2, 96), m.concreteD);
    // field
    b.add(disc(74, 52, 1.0, 64), m.turfB);
    const fld = new THREE.PlaneGeometry(109.7, 48.8); fld.rotateX(-Math.PI / 2); fld.translate(0, 1.05, 0); b.add(fld, m.turf);   // American football field 120 x 53.3 yd
    for (let i = -5; i <= 5; i++) { const l = new THREE.PlaneGeometry(0.25, 48.8); l.rotateX(-Math.PI / 2); l.translate(i * 9.14, 1.07, 0); b.add(l, m.line); }
    // retractable roof: two panels parked open at north and south ends
    [-1, 1].forEach(s => { const r = ringFlat(60, 40, 146, 118, 47); r.scale(1, 1, 0.42); r.translate(0, 0, s * 80); b.add(r, m.roof); });
    // roof rim
    b.add(ringFlat(140, 112, 147, 119, 45.5), m.roof);
    // signature arch ~450 ft (137 m) above the park, spanning east-west over the roof
    const archCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-175, 0, 0), new THREE.Vector3(-120, 92, 0), new THREE.Vector3(0, 137, 0), new THREE.Vector3(120, 92, 0), new THREE.Vector3(175, 0, 0)]);
    b.add(new THREE.TubeGeometry(archCurve, 80, 2.6, 10, false), m.arch);
    const arch2 = archCurve.clone ? null : null;
    // lattice hangers from arch down to the roof rim
    for (let i = 1; i < 16; i++) { const pt = archCurve.getPoint(i / 16); if (pt.y < 50) continue; const top = pt.y, bot = 46; box(b, m.arch, pt.x, (top + bot) / 2, 0, 0.35, top - bot, 0.35); }
    // station entrance pavilion on the east side (Dorchester Ave side) + high-speed platform alongside the east concourse
    box(b, m.glass, 176, 5, 40, 26, 10, 34);
    box(b, m.navy, 176, 10.4, 40, 28, 0.8, 36);
    box(b, m.gold, 176, 10.9, 40, 28.4, 0.25, 36.4);
    // platform (north-south) east of the stadium, 2 island platforms represented by one long platform with canopy
    box(b, m.plat, 214, 0.6, 0, 12, 1.2, 300);
    box(b, m.gold, 208.2, 1.22, 0, 0.4, 0.04, 300);
    for (let z = -135; z <= 135; z += 30) box(b, m.concreteD, 214, 4.2, z, 0.5, 6, 0.5);
    box(b, m.roof, 214, 7.4, 0, 14, 0.5, 300);
    // high-speed train at the platform (white with red stripe)
    box(b, m.train, 203.5, 2.9, -20, 3.3, 3.6, 200);
    box(b, m.red, 201.8, 2.6, -20, 0.05, 0.35, 196);
    box(b, m.navy, 203.5, 3.6, -20, 3.35, 0.9, 190);
    // trees around the park ring (instanced)
    b.build(g);
    const N = 110, crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4.2, 1), m.tree, N), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 6), m.trunk, N);
    for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2 + (i % 3) * 0.01, rr = 0.9 + ((i * 37) % 10) / 100; const x = Math.cos(t) * 276 * rr, z = Math.sin(t) * 216 * rr; const s = 0.8 + ((i * 13) % 7) / 14;
      crown.setMatrixAt(i, mat4(x, 7.5 * s, z, 0, 0, 0, s, s * 1.1, s)); trunk.setMatrixAt(i, mat4(x, 2 * s, z, 0, 0, 0, 1, s, 1)); }
    g.add(crown); g.add(trunk);
    // name board
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const c = cv.getContext('2d');
    c.fillStyle = '#13294b'; c.fillRect(0, 0, 1024, 192); c.strokeStyle = '#c9a24a'; c.lineWidth = 10; c.strokeRect(8, 8, 1008, 176);
    c.fillStyle = '#f4e3a8'; c.font = 'bold 64px Georgia, serif'; c.textAlign = 'center'; c.fillText('WIDETT CIRCLE STADIUM', 512, 90);
    c.fillStyle = '#ffffff'; c.font = '34px sans-serif'; c.fillText('High-speed rail · Red Line · Commuter Rail hub', 512, 150);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.5), new THREE.MeshBasicMaterial({ map: tx })); sign.position.set(190, 8, 40); sign.rotation.y = Math.PI / 2; g.add(sign);
    return g;
  }

  // ---------- rail ----------
  function densify(pts, step) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } out.push(pts[pts.length - 1]); return out; }
  function buildRail(frame, clipSouth) {
    const m = mats(), b = new Batch(), g = new THREE.Group(); g.name = 'widett-rail-' + frame;
    const F = frame === 'boston' ? bosAnchor() : HOME;
    let ll = SPINE; if (clipSouth) ll = ll.filter(p => p[0] < 42.30 || true);
    const pts = densify(ll.map(p => proj(F, p[0], p[1])), 12);
    // ground heights
    const ys = pts.map(p => groundY(p[0], p[1]));
    let last = 0; for (let i = 0; i < ys.length; i++) { if (ys[i] === null) ys[i] = last; else last = ys[i]; }
    for (let i = ys.length - 2; i >= 0; i--) if (ys[i] === null) ys[i] = ys[i + 1];
    // smooth heights
    const sm = ys.map((y, i) => { let s = 0, n = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j >= 0 && j < ys.length) { s += ys[j]; n++; } } return s / n; });
    const seg = (x0, y0, z0, x1, y1, z1, w, h, mat, lift) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.01) return; const ry = Math.atan2(dx, dz); b.add(new THREE.BoxGeometry(w, h, L + 0.05), mat, mat4((x0 + x1) / 2, (y0 + y1) / 2 + lift, (z0 + z1) / 2, 0, ry, 0)); };
    const off = (i, d) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1; return [pts[i][0] + dz / L * d, pts[i][1] - dx / L * d]; };
    for (let i = 0; i < pts.length - 1; i++) {
      const y0 = sm[i] + 0.35, y1 = sm[i + 1] + 0.35;
      // ballast bed
      seg(pts[i][0], y0, pts[i][1], pts[i + 1][0], y1, pts[i + 1][1], 9.2, 0.4, m.ballast, 0.2);
      [-2.25, 2.25].forEach(tc => { [-0.72, 0.72].forEach(r => { const a = off(i, tc + r), c = off(i + 1, tc + r); seg(a[0], y0, a[1], c[0], y1, c[1], 0.08, 0.18, m.rail, 0.5); }); });
    }
    // sleepers + catenary portals
    let acc = 0, acc2 = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      acc += L; acc2 += L;
      const ry = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      if (acc >= 3) { acc = 0; b.add(new THREE.BoxGeometry(8.4, 0.18, 0.26), m.sleeper, mat4(pts[i][0], sm[i] + 0.5, pts[i][1], 0, ry + Math.PI / 2, 0)); }
      if (acc2 >= 55) { acc2 = 0; const a = off(i, -5.4), c = off(i, 5.4), y = sm[i] + 0.3;
        box(b, m.mast, a[0], y + 4, a[1], 0.3, 8, 0.3); box(b, m.mast, c[0], y + 4, c[1], 0.3, 8, 0.3);
        b.add(new THREE.BoxGeometry(11.2, 0.25, 0.25), m.mast, mat4(pts[i][0], y + 7.8, pts[i][1], 0, ry + Math.PI / 2, 0)); }
    }
    b.build(g);
    g.userData.pts = pts; g.userData.ys = sm;
    return g;
  }

  // stop markers
  function marker(text, color) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = color; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.strokeRect(6, 6, 500, 116);
    c.fillStyle = '#fff'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText(text, 256, 80);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); s.position.y = 9; g.add(s);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 8, 6), mats().mast); pole.position.y = 4; g.add(pole); return g;
  }
  const STOPS = [
    ['Widett Circle hub', 42.3390, -71.0585, '#b3202f'], ['South Station', 42.3519, -71.0552, '#b3202f'], ['Kendall/MIT', 42.3625, -71.0862, '#b3202f'],
    ['Widett · Commuter Rail', 42.3405, -71.0645, '#6b2d7a'], ['South Station · Commuter Rail', 42.3510, -71.0545, '#6b2d7a'],
    ['Ama · High-speed rail', 41.9468, -71.0211, '#13294b'], ['Raynham Park terminus', 41.9800, -71.0754, '#13294b'], ['Raynham tunnel', 41.9293, -71.0747, '#13294b']
  ];

  const S = { bosRail: null, homeRail: null, marks: { boston: null, home: null }, tick: 0 };
  function placeStadium() {
    const a = proj(bosAnchor(), WIDETT[0], WIDETT[1]); ST.x = a[0]; ST.z = a[1];
    if (!ST.grp) { ST.grp = buildStadium(); (W3D.scene || document.querySelector('a-scene').object3D).add(ST.grp); }
    ST.grp.position.set(ST.x, ST.y === null ? 0 : ST.y, ST.z);
  }
  function scene() { return W3D.scene || document.querySelector('a-scene').object3D; }
  function ensureBoston() {
    const C = W3D.cities; if (!C || !C.load) return;
    C.enter('boston'); C.load('boston').then(() => { placeStadium(); });
  }
  function frameNow() { const RE = W3D.realEarth; const cam = document.querySelector('#rig'); if (!cam) return 'home'; const p = cam.object3D.position; if (Math.hypot(p.x - 100000, p.z - 60000) < 60000) return 'boston'; return 'home'; }

  function update() {
    const f = frameNow();
    if (f === 'boston') {
      if (!ST.grp) placeStadium();
      const gy = groundY(ST.x, ST.z); if (gy !== null && (ST.y === null || Math.abs(gy - ST.y) > 0.4)) { ST.y = gy; ST.grp.position.y = gy; ST.grp.visible = true; }
      if (ST.y === null) ST.grp.visible = false;
      if (!S.bosRail && gy !== null) { S.bosRail = buildRail('boston'); scene().add(S.bosRail); S.marks.boston = addMarks('boston'); }
      if (S.bosRail) S.bosRail.visible = true; if (S.marks.boston) S.marks.boston.visible = true;
      if (S.homeRail) S.homeRail.visible = false; if (S.marks.home) S.marks.home.visible = false;
      if (ST.grp) ST.grp.visible = ST.y !== null;
    } else {
      if (ST.grp) ST.grp.visible = false;
      if (S.bosRail) S.bosRail.visible = false; if (S.marks.boston) S.marks.boston.visible = false;
      const rig = document.querySelector('#rig'); const p = rig ? rig.object3D.position : { x: 0, z: 0 };
      const nearHome = Math.hypot(p.x, p.z) < 30000;
      if (!S.homeRail && nearHome) { const t = groundY(0, 0); if (t !== null) { S.homeRail = buildRail('home'); scene().add(S.homeRail); S.marks.home = addMarks('home'); } }
      if (S.homeRail) S.homeRail.visible = nearHome; if (S.marks.home) S.marks.home.visible = nearHome;
    }
  }
  function addMarks(frame) {
    const F = frame === 'boston' ? bosAnchor() : HOME; const g = new THREE.Group();
    STOPS.forEach(s => { if (frame === 'home' && s[1] > 42.2) return; const p = proj(F, s[1], s[2]); const y = groundY(p[0], p[1]); const mk = marker(s[0], s[3]); mk.position.set(p[0] + 12, y === null ? 0 : y, p[1]); g.add(mk); });
    scene().add(g); return g;
  }

  function loop() { try { if (window.W3D_READY) update(); } catch (e) { if (!S.err) { S.err = 1; console.warn('widett-rail', e); } } setTimeout(loop, 1500); }
  setTimeout(loop, 2000);

  // ---------- spots ----------
  function flyBoston(lat, lon, back, up, label) {
    const C = W3D.cities; if (!C) return;
    C.enter('boston'); C.load('boston').then(() => {
      let n = 0; (function w() {
        placeStadium(); const gy = groundY(ST.x, ST.z);
        if (gy === null && ++n < 40) return setTimeout(w, 300);
        if (gy !== null) { ST.y = gy; ST.grp.position.y = gy; ST.grp.visible = true; }
        const p = proj(bosAnchor(), lat, lon); const g = groundY(p[0], p[1]);
        const base = g !== null ? g : (ST.y || 0);
        // stand south of the target, looking north
        W3D.teleportTo(p[0], base + up, p[1] + back, 0);
        hud(label);
      })();
    });
  }
  function flyAma() {
    // Ama (I-495 / Route 24 pyramid) is in the home (Raynham) frame, where the southern spine is drawn; the Boston frame has no ground out there.
    const C = W3D.cities;
    try { if (C && C.current && C.current() && C.leave) C.leave(); } catch (e) {}
    let n = 0; (function w() {
      const P = W3D.water && W3D.water.park && W3D.water.park.pyr;
      const p = P ? [P[0], P[1]] : proj(HOME, AMA[0], AMA[1]);
      const g = groundY(p[0] - 520, p[1] + 40);
      if (g === null && ++n < 40) return setTimeout(w, 300);
      try { JFVR.fly = true; } catch (e) {}
      W3D.teleportTo(p[0] - 520, (g === null ? 20 : g) + 90, p[1] + 40, -90);
      hud('Ama rail hub - the western capital at I-495 / Route 24, southern end of the high-speed electric spine to Widett Circle Stadium and Walker Memorial / MIT.');
    })();
  }
  const GO = {
    'widett-stadium': () => flyBoston(WIDETT[0], WIDETT[1], 330, 150, 'Widett Circle Stadium + Park (v2): 80,000 seats, retractable roof and arch, with the high-speed rail platform beside the east concourse.'),
    'widett': () => GO['widett-stadium'](), 'stadium': () => GO['widett-stadium'](), 'widett-circle': () => GO['widett-stadium'](), 'widett-circle-stadium': () => GO['widett-stadium'](), 'widett-park': () => GO['widett-stadium'](),
    'widett-boston': () => GO['widett-stadium'](), 'football-stadium': () => GO['widett-stadium'](),
    'widett-station': () => flyBoston(42.3396, -71.0588, 60, 3, 'Widett Circle stadium station: high-speed platform, Red Line infill stop and commuter rail.'),
    'ama-rail': flyAma, 'ama': flyAma, 'ama-rail-hub': flyAma,
    'walker-rail': () => flyBoston(WALKER[0], WALKER[1], 120, 60, 'Walker Memorial / MIT - northern end of the Ama -> Widett -> Walker high-speed electric spine.')
  };
  const TAKEOVER = ['widett-stadium', 'widett-circle-stadium', 'widett-park'];
  (function addSpots() { if (!W3D.spots) return setTimeout(addSpots, 50);
    for (const k of Object.keys(GO)) if (!W3D.spots[k] || TAKEOVER.indexOf(k) >= 0) W3D.spots[k] = GO[k];
    if (!W3D.spots['widett-plans'] && W3D.drivePlans && W3D.drivePlans.go) W3D.spots['widett-plans'] = () => W3D.drivePlans.go('widett-plans');
  })();
  // driveplans.js registers on a 300 ms timer; re-assert the Boston stadium for a while after load
  (function reassert() { let n = 0; const t = setInterval(() => { n++; if (W3D.spots) { for (const k of TAKEOVER) if (W3D.spots[k] !== GO[k]) W3D.spots[k] = GO[k];
      if (!W3D.spots['widett-plans'] && W3D.drivePlans && W3D.drivePlans.go) W3D.spots['widett-plans'] = () => W3D.drivePlans.go('widett-plans'); }
    if (n > 80) clearInterval(t); }, 500); })();
  (function urlSpot() { window.__wrUrl = location.search; const m = /[?&]spot=([^&#]+)/.exec(location.search); if (!m) return; const k = decodeURIComponent(m[1]).toLowerCase(); if (!GO[k]) return;
    // W3D_READY is not set on every load path, so go once the world (spots + cities) exists and the arrival placement has settled, then
    // re-apply twice in case a late arrival placement moves the visitor back.
    const t0 = Date.now(); let fired = false;
    const near = () => { const rig = document.querySelector('#rig'); if (!rig) return false; const p = rig.object3D.position;
      if (k === 'ama-rail' || k === 'ama' || k === 'ama-rail-hub') { const P = W3D.water && W3D.water.park && W3D.water.park.pyr; const a = P ? P : proj(HOME, AMA[0], AMA[1]); return Math.hypot(p.x - a[0], p.z - a[1]) < 1500; }
      return Math.hypot(p.x - 100000, p.z - 60000) < 20000; };
    const fire = () => { window.__wrFire = (window.__wrFire || 0) + 1; try { GO[k](); } catch (e) { console.warn('widett-rail spot', e); } };
    const t = setInterval(() => {
      const ready = window.W3D_READY || (W3D.spots && W3D.cities && Date.now() - t0 > 12000);
      if (!fired) { if (ready && W3D.spots && W3D.cities) { fired = true; setTimeout(fire, 1200); setTimeout(() => { if (!near()) fire(); }, 5000); setTimeout(() => { if (!near()) fire(); clearInterval(t); }, 10000); } else if (Date.now() - t0 > 180000) clearInterval(t); }
    }, 300);
  })();
  W3D.widettRail = { S, ST, SPINE, GO: Object.keys(GO), update };
})();
