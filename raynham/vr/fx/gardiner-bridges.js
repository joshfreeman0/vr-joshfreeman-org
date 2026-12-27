/* Gardiner Street bridges over the Forge River (Dec 4 2026: "Build bridges at both these spots. The street falls into the river here").
   The T-174 restored-pond water widened the Forge River's east arm, so two road crossings ended at the water:
     1. Gardiner St / Cobb St (north): the shore ring road and Gardiner St cross the arm here; the ring had a ~100 m gap over the water
        and the old 44 m Gardiner St bridge stood stranded in the east half of the river. One stone road bridge now follows the ring road
        across the whole arm, bank to bank (the old stranded deck is hidden). Gardiner St from North Main St meets it at its east end.
     2. Gardiner St south of the palace hill: the road from King Philip St (BR1) and the road up to Briarcliff Rd (EAST) ended on
        opposite banks; one bridge now carries Gardiner St across.
   Extents are found at run time from the water itself (W3D.fpw), so a wider river gives a longer bridge with more piers.
   Deck: asphalt with a dashed yellow centre line and white edges, granite curbs, raised sidewalks, limestone parapets with a coping,
   a 1.2 m slab, stone piers in the water and abutments in both banks. Plain meshes (laser dot lands on them). ~3k triangles total. */
(function () {
  'use strict';
  if (window.__fpGardinerBridges) return; window.__fpGardinerBridges = 1;
  const W3D = window.W3D = window.W3D || {};
  const SP = {'gardiner-bridge-cobb': [1244, -424, 1180, -440, 'Gardiner Street Bridge (Cobb St)'], 'gardiner-bridge-north': [1244, -424, 1180, -440, 'Gardiner Street Bridge (Cobb St)'],
    'gardiner-bridge-south': [1097, 247, 1025, 275, 'Gardiner Street Bridge (south)'], 'gardiner-bridges': [1244, -424, 1180, -440, 'Gardiner Street Bridge (Cobb St)']};
  const info = W3D.gardinerBridges = {built: false, bridges: []};
  W3D.spots = W3D.spots || {};
  for (const k of Object.keys(SP)) W3D.spots[k] = () => {
    const label = SP[k][4], B = info.bridges.find(b => (k.indexOf('south') > 0) === (b.id === 'south'));
    if (!B) { const [x, z, lx, lz] = SP[k]; W3D.teleportTo(x, undefined, z, Math.atan2(-(lx - x), -(lz - z)) * 180 / Math.PI); return; }
    // stand on the road just off the east end of the bridge, looking along the deck
    const e = B.ends[1], q = B.ends[0], dx = e[0] - q[0], dz = e[1] - q[1], l = Math.hypot(dx, dz) || 1, x = e[0] + dx / l * 6, z = e[1] + dz / l * 6;
    if (window.JFVR && JFVR.fly) { JFVR.fly = false; const fl = document.querySelector('#flylabel'); if (fl) fl.setAttribute('value', 'Fly: OFF'); }
    W3D.teleportTo(x, Math.max(e[2], H(x, z)) + 0.05, z, Math.atan2(dx / l, dz / l) * 180 / Math.PI); if (window.JFVR && JFVR.hud) JFVR.hud(label);
  };
  const H = (x, z) => { const t = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(t) ? t : 0; };
  const shore = (x, z) => { const s = W3D.fpw && W3D.fpw.shore(x, z); return s === null || s === undefined ? -99 : s; };
  const lev = (x, z) => (W3D.fpw && W3D.fpw.level(x, z)) || 0;

  function smooth(P, step) { const out = [P[0]];
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push(k === n ? p2 : [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
    return out; }
  function resample(P, step) { const out = [P[0]]; let acc = 0;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = step - acc;
      while (s <= L) { out.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]); s += step; } acc = L - (s - step); }
    const l = P[P.length - 1], o = out[out.length - 1]; if (Math.hypot(l[0] - o[0], l[1] - o[1]) > step * 0.3) out.push(l); return out; }
  // road surface height a streets.js ribbon has at (x, z): never below the ground across it or 5 m along it
  const ribbonY = (x, z, dx, dz) => { let m = -1e9; for (const a of [-5, 0, 5]) for (const c of [-3, 0, 3]) m = Math.max(m, H(x + dx * a - dz * c, z + dz * a + dx * c)); return m + 0.25; };

  /* street ribbons (streets.js) under a deck: read their height at the deck ends, then drop the triangles the deck covers
     (the old dry-land 'bridge' slab and arched ribbon of the palace road's BR1 piece, the old Gardiner St bridge ribbon) */
  const ribbons = () => { const L = []; W3D.root.traverse(o => { if (o.isMesh && /^(road-ribbons|bridge-decks)$/.test(o.name || '')) L.push(o); }); return L; };
  const _rc = () => (_rc.r || (_rc.r = new THREE.Raycaster()));
  function roadY(x, z) { const R = _rc(); R.set(new THREE.Vector3(x, 200, z), new THREE.Vector3(0, -1, 0)); R.far = 400;
    const hs = R.intersectObjects(ribbons().filter(o => o.name === 'road-ribbons'), false); return hs.length ? hs[0].point.y : null; }
  const CLIPS = [];
  function clipUnder(B) { let dropped = 0;
    const P = B.P, HW = B.HW + 0.6, n = P.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const under = (x, z) => { if (x < x0 - HW || x > x1 + HW || z < z0 - HW || z > z1 + HW) return false;
      for (let i = 0; i < n - 1; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const s = S[i] + t * Math.sqrt(l2); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < HW && s > B.keep && s < S[n - 1] - B.keep) return true; } return false; };
    for (const o of ribbons()) { if (o.userData['gbClip_' + B.id]) continue; const gm = o.geometry, pa = gm.attributes.position, ix = gm.index; if (!pa || !ix) continue;
      o.updateMatrixWorld(true); const e = o.matrixWorld.elements, a = ix.array, keep = [];
      const U = i => under(pa.getX(i) * e[0] + pa.getY(i) * e[4] + pa.getZ(i) * e[8] + e[12], pa.getX(i) * e[2] + pa.getY(i) * e[6] + pa.getZ(i) * e[10] + e[14]);
      for (let i = 0; i < a.length; i += 3) { if (U(a[i]) && U(a[i + 1]) && U(a[i + 2])) { dropped++; continue; } keep.push(a[i], a[i + 1], a[i + 2]); }
      if (keep.length < a.length) gm.setIndex(keep); o.userData['gbClip_' + B.id] = 1; }
    return dropped; }
  function roadTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#34363a'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 700; i++) { const v = 40 + Math.random() * 30 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 3) + ')'; g.fillRect(Math.random() * 64, Math.random() * 256, 1, 1); }
    g.fillStyle = '#e8e6df'; g.fillRect(2, 0, 2, 256); g.fillRect(60, 0, 2, 256);
    g.fillStyle = '#d9a721'; g.fillRect(30, 0, 1.6, 140); g.fillRect(32.4, 0, 1.6, 140);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return t; }

  let MATS = null;
  function mats() { if (MATS) return MATS;
    MATS = {road: new THREE.MeshLambertMaterial({map: roadTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
      walk: new THREE.MeshLambertMaterial({color: 0xbdb5a3, side: THREE.DoubleSide}), curb: new THREE.MeshLambertMaterial({color: 0x8e8a84, side: THREE.DoubleSide}),
      stone: new THREE.MeshLambertMaterial({color: 0xb39f80, side: THREE.DoubleSide}), cope: new THREE.MeshLambertMaterial({color: 0xd2c4a6, side: THREE.DoubleSide}),
      slab: new THREE.MeshLambertMaterial({color: 0x9c9384, side: THREE.DoubleSide})};
    for (const k in MATS) MATS[k].name = 'gardiner-bridge-' + k; return MATS; }

  /* sweep a bridge along P = [[x, z, y], ...] (y = road surface) */
  function build(id, name, P, AS, EXT) {
    const M = mats(), SW = 1.6, PW = 0.45, HW = AS + SW + PW, g = new THREE.Group(); g.name = 'gardiner-bridge-' + id;
    const n = P.length, T = [], S = [0];
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; T.push([tx / l, tz / l]);
      if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    const G = {}; const geo = k => G[k] || (G[k] = {p: [], uv: [], ix: []});
    // strip between lateral/vertical offsets (c0, h0) -> (c1, h1); c > 0 = left of travel
    const strip = (k, c0, h0, c1, h1, uvAcross) => { const q = geo(k), b0 = q.p.length / 3;
      for (let i = 0; i < n; i++) { const [x, z, y] = P[i], [tx, tz] = T[i], nx = -tz, nz = tx;
        q.p.push(x + nx * c0, y + h0, z + nz * c0, x + nx * c1, y + h1, z + nz * c1); q.uv.push(uvAcross ? 0 : 0, S[i] / 12, uvAcross ? 1 : 1, S[i] / 12);
        if (i) { const a = b0 + (i - 1) * 2, c = b0 + i * 2; q.ix.push(a, c, a + 1, a + 1, c, c + 1); } } };
    strip('road', AS, 0, -AS, 0, true);
    for (const sd of [1, -1]) {
      strip('curb', sd * AS, 0, sd * AS, 0.18); strip('curb', sd * AS, 0.18, sd * (AS + 0.25), 0.18);
      strip('walk', sd * (AS + 0.25), 0.18, sd * (AS + SW), 0.18);
      strip('stone', sd * (AS + SW), 0.18, sd * (AS + SW), 1.2);           // parapet inner face
      strip('cope', sd * (AS + SW - 0.07), 1.2, sd * (HW + 0.07), 1.2);      // coping
      strip('stone', sd * HW, 1.2, sd * HW, 0.3);                           // parapet outer face
      strip('slab', sd * (HW + 0.05), 0.3, sd * (HW + 0.05), -1.2); }        // slab fascia
    strip('slab', HW, -1.2, -HW, -1.2);                                     // underside
    for (const k in G) { const q = G[k], bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2)); bg.setIndex(q.ix); bg.computeVertexNormals(); bg.computeBoundingSphere();
      const m = new THREE.Mesh(bg, M[k]); m.name = 'gardiner-bridge-' + id + '-' + k; m.receiveShadow = true; m.castShadow = k !== 'road'; g.add(m); }
    // piers in the water (~every 20 m) and an abutment where each bank meets the water
    const box = (cx, cz, yTop, yBot, along, across, t, mat) => { if (yTop - yBot < 0.3) return; const o = new THREE.Mesh(new THREE.BoxGeometry(across, yTop - yBot, along), mat);
      o.position.set(cx, (yTop + yBot) / 2, cz); o.rotation.y = Math.atan2(t[0], t[1]); o.castShadow = true; o.receiveShadow = true; o.name = 'gardiner-bridge-' + id + '-pier'; g.add(o); };
    const wet = P.map(p => shore(p[0], p[1]) > 0);
    let i0 = wet.indexOf(true), i1 = wet.lastIndexOf(true); let piers = 0;
    if (i0 >= 0) {
      for (const i of [Math.max(0, i0 - 1), Math.min(n - 1, i1 + 1)]) box(P[i][0], P[i][1], P[i][2] - 1.2, H(P[i][0], P[i][1]) - 2.5, 3, 2 * HW + 1, T[i], M.stone);
      const L = S[i1] - S[i0], np = Math.max(0, Math.round(L / 20) - 1);
      for (let k = 1; k <= np; k++) { const s = S[i0] + L * k / (np + 1); let j = i0; while (j < i1 && S[j + 1] < s) j++;
        const f = (s - S[j]) / ((S[j + 1] - S[j]) || 1), x = P[j][0] + (P[j + 1][0] - P[j][0]) * f, z = P[j][1] + (P[j + 1][1] - P[j][1]) * f, y = P[j][2] + (P[j + 1][2] - P[j][2]) * f;
        const bed = Math.min(H(x, z), lev(x, z) - 1) - 1.5;
        box(x, z, y - 1.2, bed, 1.8, 2 * HW - 1.2, T[j], M.stone); box(x, z, y - 1.2, y - 1.65, 2.4, 2 * HW - 0.4, T[j], M.cope);   // pier + cap
        // pointed cutwaters up- and down-stream are implied by the narrow pier; keep it light
        piers++; } }
    // end walls under the deck ends (no open slab end above falling ground)
    for (const i of [0, n - 1]) box(P[i][0], P[i][1], P[i][2] - 0.06, H(P[i][0], P[i][1]) - 1.5, 0.6, 2 * HW + 0.1, T[i], M.slab);
    // road-only approaches: the asphalt carries on a few metres and eases down under the street ribbon (no step at the ends)
    if (EXT) for (const E of EXT) { if (!E || E.length < 2) continue; const q = {p: [], uv: [], ix: []};
      for (let i = 0; i < E.length; i++) { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const [x, z, y] = E[i]; q.p.push(x - tz * AS, y, z + tx * AS, x + tz * AS, y, z - tx * AS); q.uv.push(0, i * 0.25, 1, i * 0.25);
        if (i) { const a2 = (i - 1) * 2, c = i * 2; q.ix.push(a2, c, a2 + 1, a2 + 1, c, c + 1); } }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2)); bg.setIndex(q.ix); bg.computeVertexNormals();
      const m = new THREE.Mesh(bg, M.road); m.name = 'gardiner-bridge-' + id + '-approach'; m.receiveShadow = true; g.add(m); }
    W3D.root.add(g);
    let tris = 0; g.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    const mid = P[Math.floor(n / 2)]; CLIPS.push({id, P, HW, keep: EXT ? 1.5 : 0});
    info.bridges.push({id, name, len: Math.round(S[n - 1]), wetLen: i0 >= 0 ? Math.round(S[i1] - S[i0]) : 0, piers, tris, ends: [P[0], P[n - 1]].map(p => p.map(v => +v.toFixed(2))), midY: mid[2]});
    return g;
  }

  /* deck heights: meet the roads at both ends, clear the water by ~2 m, never under the ground */
  function profile(XZ, ya, yb) {
    const n = XZ.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(XZ[i][0] - XZ[i - 1][0], XZ[i][1] - XZ[i - 1][1]));
    const L = S[n - 1] || 1; let need = 0;
    for (let i = 0; i < n; i++) { const t = S[i] / L, base = ya + (yb - ya) * t, w = 4 * t * (1 - t); const [x, z] = XZ[i];
      if (shore(x, z) > 0 && w > 0.05) need = Math.max(need, (lev(x, z) + 2.0 - base) / w); }
    need = Math.min(Math.max(need, Math.min(1.2, L * 0.012)), 6);
    return XZ.map(([x, z], i) => { const t = S[i] / L, y = ya + (yb - ya) * t + need * 4 * t * (1 - t);
      return [x, z, (i === 0 || i === n - 1) ? y : Math.max(y, H(x, z) + 0.3)]; }); }

  function bridgeNorth() {
    const LR = W3D.lakeRoad; if (!LR) return false; const F = LR.frames, n = F.length;
    let best = -1, bd = 1e9; F.forEach((f, i) => { const d = Math.hypot(f.x - 1180, f.z + 430); if (d < bd) { bd = d; best = i; } });
    if (best < 0 || bd > 40) return false;
    const gap = i => W3D.fpw.wet(F[(i + n) % n].x, F[(i + n) % n].z, -(LR.halfWidth + 4));
    let a = best, b = best; while (gap(a - 1) && best - a < 80) a--; while (gap(b + 1) && b - best < 80) b++;
    a -= 2; b += 2;   // one ring station of overlap on each dry side
    const XZ = []; for (let i = a; i <= b; i++) { const f = F[(i + n) % n]; XZ.push([f.x, f.z]); }
    // ring surface height at the two ends (centre vertex of the ring mesh), else the terrain
    let ring = null; W3D.root.traverse(o => { if (!ring && o.isMesh && o.name === 'lake-ring') ring = o; });
    const ry = i => { const k = ((i + n) % n) * 7 + 3; return ring && ring.geometry.attributes.position.count > k ? ring.geometry.attributes.position.getY(k) : H(F[(i + n) % n].x, F[(i + n) % n].z) + 0.18; };
    const D = resample(XZ, 3), P = profile(D, ry(a) + 0.04, ry(b) + 0.04);
    build('north', 'Gardiner Street Bridge (Cobb St)', P, LR.asphaltHalf || 3.7);
    // the old 44 m deck in the east half of the river is replaced by this one
    W3D.root.traverse(o => { if (/^bridge-Gardiner St bridge/.test(o.name || '')) { o.visible = false; o.userData.noRay = 1; } });
    return true;
  }
  function bridgeSouth() {
    // the same Gardiner St alignment palais-road.js uses: BR1 + EAST
    const PR = window.FP_PALAIS_ROAD && FP_PALAIS_ROAD.pieces;
    const BR1 = (PR && PR.BR1) || [[947, 294], [985, 296]], EAST = (PR && PR.EAST) || [[985, 296], [1015, 293], [1045, 283], [1072, 263], [1098, 246], [1125, 243], [1150.3, 243]];
    const line = resample(BR1.concat(smooth(EAST, 8).slice(1)), 2);
    let c = -1, cs = -1e9; line.forEach(([x, z], i) => { const s = shore(x, z); if (s > cs) { cs = s; c = i; } });
    if (c < 0 || cs <= 0) return false;
    const dryAt = i => shore(line[i][0], line[i][1]) < -14;
    let a = c, b = c; while (a > 0 && !dryAt(a)) a--; while (b < line.length - 1 && !dryAt(b)) b++;
    a = Math.max(0, a - 2); b = Math.min(line.length - 1, b + 2);   // ~4 m onto each road end
    const D = resample(line.slice(a, b + 1), 3), n = D.length;
    const dir = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    const da = dir(D[0], D[1]), db = dir(D[n - 2], D[n - 1]);
    const ra = roadY(D[0][0], D[0][1]), rb = roadY(D[n - 1][0], D[n - 1][1]);
    const ya = ra !== null ? ra + 0.03 : ribbonY(D[0][0], D[0][1], da[0], da[1]) - 0.1, yb = rb !== null ? rb + 0.03 : ribbonY(D[n - 1][0], D[n - 1][1], db[0], db[1]) - 0.1;
    info.endRoadY = [ra, rb];
    const P = profile(D, ya, yb);
    const ext = (p, d, y0) => [0, 2, 4, 6].map(k => { const x = p[0] + d[0] * k, z = p[1] + d[1] * k; return [x, z, Math.max(y0 - 0.06 * k, ribbonY(x, z, d[0], d[1]) - 0.35)]; });
    const EXT = [ext(D[0], [-da[0], -da[1]], ya), ext(D[n - 1], db, yb)];
    build('south', 'Gardiner Street Bridge (south)', P, 3.25, EXT);
    return true;
  }

  function go(tries) {
    if (!(window.W3D_READY && W3D.root && W3D.fpw && W3D.terrainH && window.THREE)) return setTimeout(() => go((tries || 0) + 1), 500);
    if ((!W3D.lakeRoad || !ribbons().length || !W3D.ringClean) && (tries || 0) < 360) return setTimeout(() => go((tries || 0) + 1), 500);   // ring road (north bridge line + height) and the street ribbons (end heights)
    try { const okN = bridgeNorth(), okS = bridgeSouth(); info.built = true; info.ok = {north: okN, south: okS};
      info.clipped = CLIPS.reduce((a, B) => a + clipUnder(B), 0); let k = 0; const iv = setInterval(() => { CLIPS.forEach(clipUnder); if (++k > 60) clearInterval(iv); }, 3000);
      console.log('gardiner-bridges', JSON.stringify(info.bridges.map(b => [b.id, b.len, b.wetLen, b.piers, b.tris]))); } catch (e) { console.warn('gardiner-bridges failed', e); }
    const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (SP[sp]) setTimeout(() => W3D.spots[sp](), 600);
  }
  go(0);
})();
