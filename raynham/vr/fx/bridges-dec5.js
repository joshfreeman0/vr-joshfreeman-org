/* Stone bridges, Dec 5 2026 (the owner: "fix the bridge across the river at the Town Hall", "fix the bridge on N. Main St near Johnson's Pond",
   "build the bridge from the Bank across the pond to the island and across to the land").
   All three are measured at run time from the water itself (W3D.fpw + the Legion Island / xwater water levels), so the deck always runs
   bank to bank: flush with the ground at both ends, >= 2 m clear of the water, limestone parapets with a coping, stone piers, lamps,
   walkable (gHook deck height + rail walls). Plain meshes (the laser dot lands on them). No sewer / manhole furniture. */
(function () {
  'use strict';
  if (window.__fpBridges5) return; window.__fpBridges5 = 1;
  const W3D = window.W3D = window.W3D || {};
  const info = W3D.bridges5 = {built: false, bridges: [], log: []};
  if (!window.__fpForgeTH) { const sc = document.createElement('script'); sc.src = '/raynham/vr/fx/forge-th.js?v=3'; document.head.appendChild(sc); }
  const log = m => { info.log.push(m); try { console.log('bridges5: ' + m); } catch (e) {} };
  const sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const H = (x, z) => { const t = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(t) ? t : 0; };
  const G0 = (x, z) => W3D.groundAt(x, z, -50);            // natural ground: terrain, island carving, water surface (no decks, no floors)
  const lvl = (x, z) => { const L = W3D.waterLevelAt && W3D.waterLevelAt(x, z); if (L !== null && L !== undefined) return L; return (W3D.fpw && W3D.fpw.level(x, z)) || 0; };
  const wet = (x, z) => { const L = W3D.waterLevelAt && W3D.waterLevelAt(x, z); if (L !== null && L !== undefined && G0(x, z) <= L - 0.12) return true;
    try { return !!(W3D.fpw && W3D.fpw.wet(x, z, 0)); } catch (e) { return false; } };
  W3D.spots = W3D.spots || {};

  function resample(P, step) { const out = [P[0]]; let acc = 0;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = step - acc;
      while (s <= L) { out.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]); s += step; } acc = L - (s - step); }
    const l = P[P.length - 1], o = out[out.length - 1]; if (Math.hypot(l[0] - o[0], l[1] - o[1]) > step * 0.3) out.push(l); return out; }
  function smoothPath(P, step) { const out = [P[0]];
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push(k === n ? p2 : [f(p0[0], p2[0] * 0 + p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
    return out; }
  const cumS = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return S; };

  /* ---------- materials ---------- */
  function stoneTex(base, mortar) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) { const off = r % 2 ? 64 : 0; for (let k = -1; k < 3; k++) { const x = off + k * 128, y = r * 64, v = 205 + (Math.random() * 28 | 0);
      g.fillStyle = base.replace('V', v); g.fillRect(x + 2, y + 2, 124, 60); } }
    for (let i = 0; i < 1400; i++) { g.fillStyle = 'rgba(' + (90 + Math.random() * 60 | 0) + ',' + (80 + Math.random() * 50 | 0) + ',60,0.10)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return t; }
  function roadTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#34363a'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 700; i++) { const v = 40 + Math.random() * 30 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 3) + ')'; g.fillRect(Math.random() * 64, Math.random() * 256, 1, 1); }
    g.fillStyle = '#e8e6df'; g.fillRect(2, 0, 2, 256); g.fillRect(60, 0, 2, 256);
    g.fillStyle = '#d9a721'; g.fillRect(30, 0, 1.6, 140); g.fillRect(32.4, 0, 1.6, 140);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return t; }
  let MATS = null;
  function mats() { if (MATS) return MATS;
    const L = (o) => new THREE.MeshLambertMaterial(Object.assign({side: THREE.DoubleSide}, o));
    const stone = stoneTex('rgb(V,200,160)', '#8f836a'), deck = stoneTex('rgb(V,190,150)', '#7d725c');
    MATS = {road: L({map: roadTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
      deck: L({map: deck, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), stone: L({map: stone}), cope: L({color: 0xe3d8bb}),
      slab: L({color: 0x9c9384}), curb: L({color: 0x8e8a84}), walk: L({color: 0xbdb5a3}), iron: L({color: 0x1c1c20}),
      light: new THREE.MeshBasicMaterial({color: 0xfff1c8}), gold: L({color: 0xd9b24c})};
    for (const k in MATS) MATS[k].name = 'bridges5-' + k; return MATS; }

  /* ---------- merged-geometry bucket ---------- */
  const mkBuf = () => ({p: [], uv: [], ix: []});
  const addGeo = (B, k, geo, m4) => { const b = B[k] || (B[k] = mkBuf()), n0 = b.p.length / 3; geo = geo.clone(); geo.applyMatrix4(m4);
    const p = geo.attributes.position.array, u = geo.attributes.uv ? geo.attributes.uv.array : null, ix = geo.index.array;
    for (let i = 0; i < p.length; i++) b.p.push(p[i]); for (let i = 0; i < p.length / 3; i++) b.uv.push(u ? u[i * 2] : 0, u ? u[i * 2 + 1] : 0); for (let i = 0; i < ix.length; i++) b.ix.push(ix[i] + n0); geo.dispose(); };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  const boxAt = (B, k, cx, cy, cz, sx, sy, sz, ry) => { _q.setFromEuler(_e.set(0, ry || 0, 0)); _m.compose(_p.set(cx, cy, cz), _q, _s); addGeo(B, k, new THREE.BoxGeometry(sx, sy, sz), _m); };
  const cylAt = (B, k, cx, cy, cz, r0, r1, h, seg) => { _m.compose(_p.set(cx, cy, cz), _q.identity(), _s); addGeo(B, k, new THREE.CylinderGeometry(r0, r1, h, seg || 6), _m); };
  const coneAt = (B, k, cx, cy, cz, r, h) => { _m.compose(_p.set(cx, cy, cz), _q.setFromEuler(_e.set(0, Math.PI / 4, 0)), _s); addGeo(B, k, new THREE.ConeGeometry(r, h, 4), _m); };

  const DECKS = [], REG = {walls: [], floors: []};
  /* ------------------------------------------------------------------------------------------------------------------------------
     build(id, name, P, o): sweep a stone bridge along P = [[x, z, y], ...] (y = walking surface).
     o: {road: bool, AS: asphalt half width, hw: foot deck half width, ph: parapet height, lamp: spacing m (0 = none), pier: spacing m,
         rail: [bool per point] (parapet only where true), thick: slab thickness, name: label}                                       */
  function build(id, name, P, o) {
    const M = mats(), n = P.length, S = cumS(P), road = !!o.road, ov = !!o.overlay, SW = 1.5, PW = 0.5, AS = o.AS || 3.4, hwIn = road ? AS + 0.25 + SW : (o.hw || 1.9), HW = hwIn + PW, ph = o.ph || 1.1, thick = o.thick || 0.9;
    const rail = o.rail || P.map(() => true);
    const T = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l]; });
    const B = {}; const buf = k => B[k] || (B[k] = mkBuf());
    // strip between (lateral c0, rise h0) and (c1, h1) along the whole length (or runs where mask(i) && mask(i+1))
    const strip = (k, c0, h0, c1, h1, mask) => { const q = buf(k), len = Math.hypot(c1 - c0, h1 - h0);
      for (let i = 0; i < n - 1; i++) { if (mask && !(mask[i] && mask[i + 1])) continue; const nn = q.p.length / 3;
        for (const j of [i, i + 1]) { const [x, z, y] = P[j], [tx, tz] = T[j]; q.p.push(x - tz * c0, y + h0, z + tx * c0, x - tz * c1, y + h1, z + tx * c1); q.uv.push(S[j] / 3, 0, S[j] / 3, len / 1.5); }
        q.ix.push(nn, nn + 2, nn + 1, nn + 1, nn + 2, nn + 3); } };
    if (!ov) { if (road) { strip('road', AS, 0, -AS, 0); } else strip('deck', hwIn, 0, -hwIn, 0); }
    for (const sd of [1, -1]) {
      if (road && !ov) { strip('curb', sd * AS, 0, sd * AS, 0.18); strip('curb', sd * AS, 0.18, sd * (AS + 0.25), 0.18); strip('walk', sd * (AS + 0.25), 0.18, sd * hwIn, 0.18); }
      strip('stone', sd * hwIn, road ? 0.18 : 0, sd * hwIn, ph, rail);                // parapet inner face
      strip('cope', sd * (hwIn - 0.1), ph, sd * (HW + 0.1), ph, rail);                // coping
      strip('stone', sd * HW, ph, sd * HW, -0.2, rail);                              // parapet outer face
      if (!ov) strip('slab', sd * (HW + 0.05), road ? 0.18 : 0, sd * (HW + 0.05), -thick);     // slab fascia
      if (!road && !ov) strip('stone', sd * hwIn, 0, sd * (HW + 0.05), 0, rail.map(r => !r));  // open edge: curb top
    }
    if (!ov) strip('slab', HW, -thick, -HW, -thick);
    const yAt = s => { let j = 0; while (j < n - 2 && S[j + 1] < s) j++; const f = (s - S[j]) / ((S[j + 1] - S[j]) || 1); return [P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f, P[j][2] + (P[j + 1][2] - P[j][2]) * f, T[j], j]; };
    // piers: where the deck stands > 2.4 m above the ground (water: above the bed)
    let piers = 0; const ps = ov ? 1e9 : (o.pier || 18); const bedAt = (x, z, hw) => { let m = 1e9; for (const [a, c] of [[0, 0], [hw, 0], [-hw, 0], [0, hw], [0, -hw]]) m = Math.min(m, H(x + a, z + c)); return m; };
    for (let s = ps; s < S[n - 1] - ps * 0.6; s += ps) { const [x, z, y, t, j] = yAt(s); if (!rail[j]) continue; const w = wet(x, z), top = y - thick, bed = (w ? Math.min(bedAt(x, z, 2.5), lvl(x, z) - 1) : bedAt(x, z, 2.5)) - 1.2; if (!w && top - bed < 3.0) continue;
      const ry = Math.atan2(t[0], t[1]); boxAt(B, 'stone', x, (top + bed) / 2, z, 2 * HW - 1.4, top - bed, 1.9, ry); boxAt(B, 'cope', x, top - 0.25, z, 2 * HW - 0.5, 0.5, 2.5, ry); piers++; }
    // abutments: end walls down to the ground under each deck end
    for (const i of (ov ? [] : [0, n - 1])) { const [x, z, y] = P[i], t = T[i], ry = Math.atan2(t[0], t[1]), bed = bedAt(x, z, HW) - 1.2; if (y - 0.04 - bed > 0.2) boxAt(B, 'slab', x - t[0] * (i ? 0.3 : -0.3), (y - 0.04 + bed) / 2, z - t[1] * (i ? 0.3 : -0.3), 2 * HW + 0.1, y - 0.04 - bed, 0.7, ry); }
    if (ov) for (const i of [0, n - 1]) { const [x, z, y] = P[i], t = T[i], ry = Math.atan2(t[0], t[1]); for (const sd of [1, -1]) { const c = sd * (hwIn + PW / 2), px = x - t[1] * c, pz = z + t[0] * c; boxAt(B, 'stone', px, y + 0.75, pz, 0.8, 1.5, 0.8, ry); boxAt(B, 'cope', px, y + 1.55, pz, 0.95, 0.12, 0.95, ry); } }
    // lamps on both parapets
    let lamps = 0; if (o.lamp) for (let s = o.lamp * 0.5, side = 1; s < S[n - 1]; s += o.lamp, side = -side) { const [x, z, y, t, j] = yAt(s); if (!rail[j]) continue; const ry = Math.atan2(t[0], t[1]), c = side * (HW - 0.05), px = x - t[1] * c, pz = z + t[0] * c, y0 = y + ph + 0.1;
      boxAt(B, 'stone', px, y0 + 0.3, pz, 0.62, 0.6, 0.62, ry); boxAt(B, 'cope', px, y0 + 0.65, pz, 0.74, 0.1, 0.74, ry); cylAt(B, 'iron', px, y0 + 1.75, pz, 0.05, 0.08, 2.2, 6); cylAt(B, 'gold', px, y0 + 0.85, pz, 0.14, 0.14, 0.16, 8);
      boxAt(B, 'light', px, y0 + 3.05, pz, 0.34, 0.5, 0.34, ry); coneAt(B, 'gold', px, y0 + 3.5, pz, 0.34, 0.36); cylAt(B, 'gold', px, y0 + 3.0 - 0.3, pz, 0.2, 0.12, 0.08, 6); lamps++; }
    const g = new THREE.Group(); g.name = 'bridges5-' + id; let tris = 0;
    for (const k in B) { const q = B[k]; if (!q.ix.length) continue; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
      bg.setIndex(q.ix); bg.computeVertexNormals(); bg.computeBoundingSphere(); const m = new THREE.Mesh(bg, M[k]); m.name = 'bridges5-' + id + '-' + k; m.receiveShadow = true; m.castShadow = k !== 'road' && k !== 'deck'; m.userData.jfSolid = true; g.add(m); tris += q.ix.length / 3; }
    W3D.root.add(g);
    // ---- walking: deck height under the feet + rail walls ----
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const p of P) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); }
    const D = {id, P, S, T, HW, hwIn, bx0: bx0 - HW - 6, bx1: bx1 + HW + 6, bz0: bz0 - HW - 6, bz1: bz1 + HW + 6}; if (!ov) DECKS.push(D);
    let walls = 0; const WL = W3D.walls || (W3D.walls = []);
    for (let s = 0; s <= S[n - 1]; s += 1.0) { const [x, z, y, t, j] = yAt(s); if (!rail[j] && !rail[Math.min(n - 1, j + 1)]) continue; const yb = Math.min(P[j][2], P[Math.min(n - 1, j + 1)][2]);
      for (const sd of [1, -1]) { const c = sd * (hwIn + 0.2), px = x - t[1] * c, pz = z + t[0] * c; const w = {x0: px - 0.22, x1: px + 0.22, z0: pz - 0.22, z1: pz + 0.22, y0: yb - 0.3, y1: yb + ph + 0.4}; WL.push(w); REG.walls.push(w); walls++; } }
    info.bridges.push({id, name, len: Math.round(S[n - 1]), tris, piers, lamps, walls, ends: [P[0], P[n - 1]].map(p => p.map(v => +v.toFixed(2))), midY: +P[n >> 1][2].toFixed(2)});
    return D;
  }
  // deck height for the walking physics (only when the feet are within reach of the deck: step on at the ends, not up from the water)
  function deckAt(x, z, y) {
    for (const D of DECKS) { if (x < D.bx0 || x > D.bx1 || z < D.bz0 || z > D.bz1) continue; const P = D.P, n = P.length; let bd = 1e18, bi = 0, bt = 0;
      for (let i = 0; i < n - 1; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + dx * t - x, ez = az + dz * t - z, d2 = ex * ex + ez * ez; if (d2 < bd) { bd = d2; bi = i; bt = t; } }
      if (bd < (D.hwIn + 0.05) * (D.hwIn + 0.05)) { const dk = P[bi][2] + (P[bi + 1][2] - P[bi][2]) * bt; if (y > dk - 1.6) return dk; } }
    return null; }
  function installHook() { W3D.gHooks = W3D.gHooks || []; const hk = (x, z, y) => deckAt(x, z, y); hk._bridges5 = true; if (!W3D.gHooks.some(f => f._bridges5)) W3D.gHooks.push(hk); }

  /* ---------- helpers for the three bridges ---------- */
  const ribbons = () => { const L = []; W3D.root.traverse(o => { if (o.isMesh && /^(road-ribbons|bridge-decks)$/.test(o.name || '')) L.push(o); }); return L; };
  function clipUnder(D, keep) { let dropped = 0; const P = D.P, HW = D.HW + 0.8, n = P.length, S = D.S;
    const under = (x, z) => { if (x < D.bx0 - 2 || x > D.bx1 + 2 || z < D.bz0 - 2 || z > D.bz1 + 2) return false;
      for (let i = 0; i < n - 1; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const s = S[i] + t * Math.sqrt(l2); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < HW && s > keep && s < S[n - 1] - keep) return true; } return false; };
    for (const o of ribbons()) { if (o.userData['b5clip_' + D.id]) continue; const gm = o.geometry, pa = gm.attributes.position, ix = gm.index; if (!pa || !ix) continue; o.updateMatrixWorld(true);
      const e = o.matrixWorld.elements, a = ix.array, kp = []; const U = i => under(pa.getX(i) * e[0] + pa.getY(i) * e[4] + pa.getZ(i) * e[8] + e[12], pa.getX(i) * e[2] + pa.getY(i) * e[6] + pa.getZ(i) * e[10] + e[14]);
      for (let i = 0; i < a.length; i += 3) { if (U(a[i]) && U(a[i + 1]) && U(a[i + 2])) { dropped++; continue; } kp.push(a[i], a[i + 1], a[i + 2]); }
      if (kp.length < a.length) gm.setIndex(kp); o.userData['b5clip_' + D.id] = 1; }
    return dropped; }
  const _rc = () => (_rc.r || (_rc.r = new THREE.Raycaster()));
  function roadY(x, z) { const R = _rc(); R.set(new THREE.Vector3(x, 300, z), new THREE.Vector3(0, -1, 0)); R.far = 500; const hs = R.intersectObjects(ribbons().filter(o => o.name === 'road-ribbons'), false); return hs.length ? hs[0].point.y : null; }
  const maxG = (x, z, tx, tz, a, c) => { let m = -1e9; for (const u of [-a, 0, a]) for (const v of [-c, 0, c]) m = Math.max(m, H(x + tx * u - tz * v, z + tz * u + tx * v)); return m; };

  /* deck profile: ends fixed; over water >= clear above the surface; eased so the grade stays gentle */
  function profile(XZ, ya, yb, clear, minArch) {
    const n = XZ.length, S = cumS(XZ), L = S[n - 1] || 1; let need = 0;
    for (let i = 0; i < n; i++) { const t = S[i] / L, base = ya + (yb - ya) * (0.5 * t + 0.5 * sm(t)), w = 4 * t * (1 - t); if (w > 0.05 && wet(XZ[i][0], XZ[i][1])) need = Math.max(need, (lvl(XZ[i][0], XZ[i][1]) + clear - base) / w); }
    need = Math.min(Math.max(need, minArch || 0), 7);
    return XZ.map(([x, z], i) => { const t = S[i] / L; return [x, z, ya + (yb - ya) * (0.5 * t + 0.5 * sm(t)) + need * 4 * t * (1 - t)]; }); }
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

  /* ================= 1. Town Hall footbridge (behind Raynham Town Hall, 558 South Main St) ================= */
  function dropOldFootbridge() {
    let hid = 0; const F = W3D.footbridge; const near = (x, z) => Math.abs(z - 1165) < 4 && x > 744 && x < 852;
    W3D.root.traverse(o => { if (!o.visible) return;
      if (o.isInstancedMesh && o.count > 20 && o.count < 200) { const m4 = new THREE.Matrix4(); o.getMatrixAt(0, m4); const p = new THREE.Vector3().setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (near(p.x, p.z) && (o.name === 'footbridge' || !o.name)) { o.visible = false; o.userData.noRay = 1; hid++; } }
      else if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.geometry.parameters && Math.abs(o.geometry.parameters.width - 4.2) < 0.01 && Math.abs(o.geometry.parameters.depth - 2.2) < 0.01) { const p = o.getWorldPosition(new THREE.Vector3()); if (near(p.x, p.z)) { o.visible = false; o.userData.noRay = 1; hid++; } } });
    const rm = (arr, f) => { for (let i = arr.length - 1; i >= 0; i--) if (f(arr[i])) arr.splice(i, 1); };
    let w0 = (W3D.walls || []).length, f0 = (W3D.floors || []).length;
    rm(W3D.walls || [], w => w.z0 > 1160 && w.z1 < 1170.5 && w.x0 > 740 && w.x1 < 855); rm(W3D.floors || [], f => f.z0 > 1160 && f.z1 < 1170.5 && f.x0 > 740 && f.x1 < 855);
    log('old footbridge hidden ' + hid + ', walls -' + (w0 - W3D.walls.length) + ', floors -' + (f0 - W3D.floors.length)); }
  function townHall() {
    // Dec 6 (the owner pt1627u): the river moved onto its real channel (forge-th.js); the footbridge crosses it WSW of the Town Hall, from the open
    // field on the west bank to the woods by the Town Hall lot, angled slightly north toward the lot, with a gravel path on to the lot.
    // Dec 6 v2 (the owner pt1628u): the river now sits on the photo's river; cross it due west of the Town Hall, square to the channel
    const CC = (W3D.forgeTH && W3D.forgeTH.C) ? W3D.forgeTH.C() : []; let c = [815, 1162], dv = [1, 0];
    if (CC.length > 4) { let bi = -1, bd = 1e9; CC.forEach((q, i) => { const d = Math.abs(q[1] - 1163) + (q[0] > 870 ? 1e6 : 0); if (d < bd) { bd = d; bi = i; } });
      const a = CC[Math.max(0, bi - 2)], b = CC[Math.min(CC.length - 1, bi + 2)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1; c = [CC[bi][0], CC[bi][1]]; dv = [-tz / tl, tx / tl]; if (dv[0] < 0) dv = [-dv[0], -dv[1]]; }
    const lvl = (x, z) => { const l = W3D.waterLevelAt && W3D.waterLevelAt(x, z); return (l !== null && l !== undefined) ? l : null; };
    const L0 = lvl(c[0], c[1]); if (L0 === null) { log('townhall: no water at the crossing ' + c); return false; }
    // walk out to dry ground at least 1.2 m above the water on both sides (keeps the west landing well clear of the river)
    const out = sg => { let t = 0; for (; t < 40; t += 0.5) { const x = c[0] + dv[0] * t * sg, z = c[1] + dv[1] * t * sg; if (lvl(x, z) === null && H(x, z) >= L0 + 1.2) break; } return t + 3; };
    const ta = out(-1), tb = out(1), A = [c[0] - dv[0] * ta, c[1] - dv[1] * ta], B = [c[0] + dv[0] * tb, c[1] + dv[1] * tb];
    const XZ = resample([A, B], 3), ya = H(A[0], A[1]) + 0.1, yb = H(B[0], B[1]) + 0.1;
    const P = profile(XZ, ya, yb, 2.2, 0.6);
    { // keep the deck at least 1.5 m over the river level along its length, easing down to the ground only in the last 9 m at each landing
      const SS = cumS(XZ), LL = SS[SS.length - 1], top = L0 + 1.5; P.forEach((q, i) => { const e = Math.min(SS[i], LL - SS[i]), g = SS[i] < LL / 2 ? ya : yb, f = g + (top - g) * sm(Math.min(1, e / 9)); if (f > q[2]) q[2] = f; }); }
    build('townhall', 'Town Hall footbridge', P, {hw: 1.9, ph: 1.1, lamp: 18, pier: 16, thick: 0.8});
    // gravel path from the east landing to the Town Hall lot
    const E = [B[0] + dv[0] * 1.5, B[1] + dv[1] * 1.5], T = [874, 1160], PP = resample([E, [(E[0] + T[0]) / 2, (E[1] + T[1]) / 2 - 3], T], 2), pos = [], idx = [];
    PP.forEach((q, i) => { const a = PP[Math.max(0, i - 1)], b = PP[Math.min(PP.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      for (const o of [-1.3, 1.3]) { const x = q[0] + nx * o, z = q[1] + nz * o; pos.push(x, H(x, z) + 0.07, z); } if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const pm = new THREE.MeshLambertMaterial({color: 0xa89a7e, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), pth = new THREE.Mesh(g, pm); pth.name = 'bridges5-townhall-path'; pth.userData.jfSolid = true; pth.receiveShadow = true; W3D.root.add(pth);
    // keep the new woods off the path and the landings
    W3D.root.children.filter(o => o.isInstancedMesh && o.name === 'forge-th-trees').forEach(tr => { const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), z0 = new THREE.Matrix4().makeScale(0, 0, 0); let k = 0;
      for (let i = 0; i < tr.count; i++) { tr.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); const near = PP.concat(XZ).some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 6); if (near) { tr.setMatrixAt(i, z0); k++; } } if (k) tr.instanceMatrix.needsUpdate = true; });
    info.townhall = {c: c.map(v => +v.toFixed(1)), dv: dv.map(v => +v.toFixed(3)), A: A.map(v => +v.toFixed(1)), B: B.map(v => +v.toFixed(1)), ya: +ya.toFixed(2), yb: +yb.toFixed(2), L0: +L0.toFixed(2), path: PP.length * 2}; return true; }
  W3D.spots['townhall-bridge'] = W3D.spots['town-hall-bridge'] = W3D.spots['raynham-footbridge'] = () => {
    const D = DECKS.find(d => d.id === 'townhall'), P = D ? D.P : null; const x = P ? P[2][0] : 760, z = P ? P[2][1] : 1182, y = P ? P[2][2] + 0.05 : undefined;
    if (window.JFVR && JFVR.fly) { JFVR.fly = false; const fl = document.querySelector('#flylabel'); if (fl) fl.setAttribute('value', 'Fly: OFF'); }
    W3D.teleportTo(x, y, z, P ? Math.atan2(-(P[P.length - 1][0] - P[0][0]), -(P[P.length - 1][1] - P[0][1])) * 180 / Math.PI : 270); if (window.JFVR && JFVR.hud) JFVR.hud('Town Hall footbridge over the Forge River'); };

  /* ================= 2. North Main Street bridge near Johnson's Pond ================= */
  function nMain() {
    // OSM North Main St (way 9517687) through the low, flooded stretch: dry ground at both ends
    const R = [[1243.5, 510.5], [1236.1, 502.1], [1224.3, 487.8], [1221.4, 483.5], [1217.5, 477.0], [1214.2, 470.1], [1209.1, 455.7], [1205.7, 440.9], [1203.7, 424.6], [1203.3, 411.0], [1203.8, 404.3], [1205.4, 394.5]];
    const XZ = resample(smoothPath(R, 6), 3), n = XZ.length;
    const da = dir(XZ[0], XZ[1]), db = dir(XZ[n - 2], XZ[n - 1]);
    const ra = roadY(XZ[0][0], XZ[0][1]), rb = roadY(XZ[n - 1][0], XZ[n - 1][1]);
    const ya = (ra !== null ? ra : maxG(XZ[0][0], XZ[0][1], da[0], da[1], 5, 3) + 0.2) + 0.03, yb = (rb !== null ? rb : maxG(XZ[n - 1][0], XZ[n - 1][1], db[0], db[1], 5, 3) + 0.2) + 0.03;
    info.nmainEnds = [ra, rb, ya, yb];
    const P = profile(XZ, ya, yb, 3.0, 1.0);
    const D = build('nmain', 'North Main Street bridge', P, {road: true, AS: 3.5, ph: 1.1, lamp: 24, pier: 16, thick: 1.0});
    // street ribbons that used to run down into the water under the new deck
    D.keep = 2.5; info.nmainClipped = clipUnder(D, 2.5);
    return true; }
  W3D.spots['north-main-bridge'] = W3D.spots['n-main-bridge'] = W3D.spots['johnson-bridge'] = () => {
    const D = DECKS.find(d => d.id === 'nmain'), P = D ? D.P : null; const x = P ? P[0][0] + (P[1][0] - P[0][0]) * 2 : 1250, z = P ? P[0][1] + (P[1][1] - P[0][1]) * 2 : 516;
    const yaw = P ? Math.atan2(-(P[1][0] - P[0][0]), -(P[1][1] - P[0][1])) * 180 / Math.PI : 140; const y = P ? P[2][2] + 0.05 : undefined;
    if (window.JFVR && JFVR.fly) { JFVR.fly = false; const fl = document.querySelector('#flylabel'); if (fl) fl.setAttribute('value', 'Fly: OFF'); }
    W3D.teleportTo(x, y, z, yaw); if (window.JFVR && JFVR.hud) JFVR.hud('North Main Street bridge near Johnson\'s Pond'); };

  /* ================= 3. Bank / Palace shore to Legion Island to the far shore = the King Philip St and Mill St bridges (graded in legion-island.js, parapets below) ================= */
  const kpPts = id => { const I = window.FP_LEGION_ISLAND, b = I && I.bridgePts && I.bridgePts.find(q => q.id === id); return b ? b.pts : null; };
  const stand = (x, y, z, yaw, msg) => { if (window.JFVR && JFVR.fly) { JFVR.fly = false; const fl = document.querySelector('#flylabel'); if (fl) fl.setAttribute('value', 'Fly: OFF'); } W3D.teleportTo(x, y, z, yaw); if (window.JFVR && JFVR.hud) JFVR.hud(msg); };
  // top of the bridge at the Palace / Bank shore, looking east toward the Palace
  W3D.spots['bank-bridge'] = W3D.spots['bank-bridge-top'] = W3D.spots['palace-bridge'] = () => { const P = kpPts('kpse'); if (!P) return; const q = P.reduce((b, c) => Math.abs(c[3] - (P[P.length - 1][3] - 30)) < Math.abs(b[3] - (P[P.length - 1][3] - 30)) ? c : b, P[0]); stand(q[0], q[2] + 0.05, q[1], 270, 'Bridge top at the Palace shore, looking toward the Palace'); };
  // on the water span, looking up the long climb to the Palace shore
  W3D.spots['island-bridge'] = W3D.spots['bank-bridge-span'] = () => { const P = kpPts('kpse'); if (!P) return; const q = P[Math.floor(P.length * 0.45)]; const r = P[Math.floor(P.length * 0.6)]; stand(q[0], q[2] + 0.05, q[1], Math.atan2(-(r[0] - q[0]), -(r[1] - q[1])) * 180 / Math.PI, 'Bridge from the island up to the Palace shore'); };
  W3D.spots['palace-road-descent'] = W3D.spots['kp-descent-bridge'] = () => { const D = DECKS.find(d => d.id === 'kpdesc'); if (!D) return; const q = D.P[4], r = D.P[14]; stand(q[0], q[2] + 0.05, q[1], Math.atan2(-(r[0] - q[0]), -(r[1] - q[1])) * 180 / Math.PI, 'King Philip St descent from the Palace hill to lake level'); };

  /* ================= 4. King Philip St / Mill St bridges at Legion Island (the bridge from the Palace / Bank shore across the pond to the island, and on to the land) =====
     legion-island.js builds the asphalt decks; this adds classical limestone parapets with coping, end posts and lamps over their water spans.  */
  function kpOverlay() {
    const I = window.FP_LEGION_ISLAND, BP = I && I.bridgePts; if (!BP || !BP.length) { log('kp overlay: no bridgePts'); return false; }
    let done = 0;
    for (const b of BP) { const pts = b.pts; if (!pts || pts.length < 4) continue; const lo = b.a - 12, hi = (b.id === 'kpse' ? 1e9 : b.b + 12);
      const sel = pts.filter(p => p[3] >= lo && p[3] <= hi); if (sel.length < 4) continue;
      const P = sel.map(p => [p[0], p[1], p[2]]); const D = build('kp-' + b.id, 'King Philip St / Mill St bridge ' + b.id, P, {overlay: true, road: true, hwIn: (b.hw || 3.5) + 0.45, ph: 1.1, lamp: 28}); done++; }
    return done > 0; }

  /* King Philip St from the Palace hill edge down to the lowland road: the hill edge is a ~50 percent cliff (lift falloff of palais.js), so the street used to drop 17 m in ~35 m.
     A stone viaduct leaves the hill top at road level and descends at ~7.5 percent to the lowland street near lake level.  The deck is above the terrain along its whole length, so no terrain is cut. */
  function kpDescent() {
    const R = [[589.9, 133.2], [589.3, 137.2], [588.8, 141.3], [588.2, 145.4], [587.7, 149.4], [587.1, 153.5], [586.6, 157.6], [586.0, 161.6], [585.5, 165.7], [585.0, 169.7], [583.7, 173.6], [582.4, 177.5], [581.1, 181.3], [579.8, 185.2], [578.5, 189.1], [577.3, 193.0], [576.0, 196.8], [574.7, 200.7], [573.4, 204.6], [572.1, 208.4], [570.8, 212.3], [569.5, 216.2], [568.3, 220.0], [567.0, 223.9], [565.7, 227.8], [564.4, 231.6], [563.1, 235.5], [561.8, 239.4], [560.6, 243.3], [559.3, 247.1], [558.0, 251.0], [556.7, 254.9], [555.4, 258.7], [554.1, 262.6], [552.9, 266.5], [551.6, 270.3], [550.3, 274.2], [549.0, 278.1], [547.7, 282.0], [546.4, 285.8], [545.1, 289.7], [542.8, 293.1], [540.5, 296.5], [538.1, 299.9], [535.8, 303.3], [533.4, 306.7], [531.1, 310.2], [528.8, 313.6], [526.4, 317.0], [524.1, 320.4], [521.7, 323.8], [519.4, 327.2], [517.1, 330.6], [514.7, 334.0], [512.4, 337.5], [510.0, 340.9], [507.7, 344.3], [505.4, 347.7], [503.0, 351.1], [500.7, 354.5], [498.3, 357.9], [496.0, 361.3], [493.7, 364.7], [491.3, 368.2], [489.0, 371.6], [486.6, 375.0], [484.3, 378.4], [482.0, 381.8], [479.6, 385.2]];
    const XZ = resample(smoothPath(R, 5), 3), n = XZ.length; if (n < 10) return false;
    const rA = roadY(XZ[0][0], XZ[0][1]), rB = roadY(XZ[n - 1][0], XZ[n - 1][1]);
    const yA = (rA !== null ? rA : H(XZ[0][0], XZ[0][1])) + 0.03, yB = (rB !== null ? rB : H(XZ[n - 1][0], XZ[n - 1][1])) + 0.03;
    const S = cumS(XZ.map(p => [p[0], p[1], 0])), L = S[n - 1], P = [];
    for (let i = 0; i < n; i++) { const u = S[i] / L; let y = yA + (yB - yA) * (0.7 * u + 0.3 * sm(u)); y = Math.max(y, H(XZ[i][0], XZ[i][1]) + 0.05); P.push([XZ[i][0], XZ[i][1], y]); }
    for (let pass = 0; pass < 3; pass++) { const Y = P.map(p => p[2]); for (let i = 1; i < n - 1; i++) { let a = 0, c = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j < 0 || j >= n) continue; a += Y[j]; c++; } P[i][2] = Math.max(a / c, H(P[i][0], P[i][1]) + 0.05); } }
    const prof = []; let ms = 0, minAbove = 1e9; for (let i = 1; i < n; i++) { ms = Math.max(ms, Math.abs(P[i][2] - P[i - 1][2]) / Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); if (i % 6 === 0) prof.push([Math.round(S[i]), +P[i][2].toFixed(1), +H(P[i][0], P[i][1]).toFixed(1)]); minAbove = Math.min(minAbove, P[i][2] - H(P[i][0], P[i][1])); }
    const D = build('kpdesc', 'King Philip St descent viaduct', P, {road: true, AS: 3.5, ph: 1.1, lamp: 24, pier: 12, thick: 1.0});
    D.keep = 2.5; info.kpdesc = {len: Math.round(L), yA: +yA.toFixed(2), yB: +yB.toFixed(2), maxSlope: +ms.toFixed(3), minAbove: +minAbove.toFixed(2), prof, clipped: clipUnder(D, 2.5)};
    return true; }

  /* Island street to the Mill St bridge: legion-street.js ends its street at (509,-665); the Mill St deck starts 14 m away on the island, so the island road
     had a gap.  This draws a short link in the same asphalt (a smooth curve from the street end into the Mill deck at s 214), draped on the island ground. */
  function linkIsland(tries) {
    tries = tries || 0; const sm0 = (window.FP_LEGION_STREET && FP_LEGION_STREET.ready) ? null : 1, src = (() => { let m = null; W3D.root.traverse(o => { if (o.isMesh && o.name === 'legion-street-road') m = o; }); return m; })();
    const I = window.FP_LEGION_ISLAND, mill = I && I.bridgePts && I.bridgePts.find(b => b.id === 'mill');
    if (!src || !mill) { if (tries < 120) setTimeout(() => linkIsland(tries + 1), 1500); return false; }
    const E = [509.0, -665.0], dE = [14, 8], q = mill.pts.reduce((b, c) => Math.abs(c[3] - 214) < Math.abs(b[3] - 214) ? c : b, mill.pts[0]), q2 = mill.pts.find(c => c[3] > q[3] + 3) || q;
    const dQ = [q2[0] - q[0], q2[1] - q[1]], k = 16; const L = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, h00 = 2 * t * t * t - 3 * t * t + 1, h10 = t * t * t - 2 * t * t + t, h01 = -2 * t * t * t + 3 * t * t, h11 = t * t * t - t * t; const nE = Math.hypot(dE[0], dE[1]), nQ = Math.hypot(dQ[0], dQ[1]);
      L.push([h00 * E[0] + h10 * k * dE[0] / nE + h01 * q[0] + h11 * k * dQ[0] / nQ, h00 * E[1] + h10 * k * dE[1] / nE + h01 * q[1] + h11 * k * dQ[1] / nQ]); }
    const HWs = 3.1, SH = 4.3, XS = [-SH, -HWs - 0.4, -HWs, 0, HWs, HWs + 0.4, SH], n = L.length, pos = [], uv = [], idx = [];
    const Gd = (x, z) => { let y = null; try { y = W3D.groundAt(x, z, -50); } catch (e) {} return isFinite(y) ? y : H(x, z); };
    let sAcc = 0; const yE = Math.max(Gd(E[0], E[1]), Gd(E[0] + 1, E[1])) + 0.1, yQ = q[2] - 0.02;
    for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz) || 1, nx = -dz / Ln, nz = dx / Ln; if (i) sAcc += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
      const u = i / (n - 1), yc = yE + (yQ - yE) * (u * u * (3 - 2 * u));
      for (const m of XS) { const x = L[i][0] + nx * m, z = L[i][1] + nz * m, t = Gd(x, z), y = Math.abs(m) >= SH ? Math.max(t + 0.05, yc - 0.15) : Math.max(t, yc) + 0.1; pos.push(x, y, z); uv.push((m + SH) / (2 * SH), sAcc / 9); }
      if (i) { const p0 = (i - 1) * 7, p1 = i * 7; for (let kk = 0; kk < 6; kk++) idx.push(p0 + kk, p1 + kk, p0 + kk + 1, p0 + kk + 1, p1 + kk, p1 + kk + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, src.material); m.name = 'legion-street-link'; m.renderOrder = 2; m.receiveShadow = true; m.userData.jfSolid = true; W3D.root.add(m);
    info.link = {from: E, to: [+q[0].toFixed(1), +q[1].toFixed(1)], yE: +yE.toFixed(2), yQ: +yQ.toFixed(2), len: Math.round(sAcc)}; log('island link ' + JSON.stringify(info.link)); return true; }

  /* S Main St over the Forge River just east of the King Philip St junction (the river's new channel, forge-th.js) */
  function sMain() {
    const R0 = [[446.0, 1662.0], [449.0, 1659.0], [470.0, 1638.0], [485.0, 1626.0], [493.0, 1620.0], [511.0, 1609.0]];
    const S0 = cumS(R0.map(p => [p[0], p[1], 0])); let sw = null;
    for (let s = 0; s <= S0[S0.length - 1]; s += 1) { let k = 0; while (k < R0.length - 2 && S0[k + 1] < s) k++; const f = (s - S0[k]) / ((S0[k + 1] - S0[k]) || 1), x = R0[k][0] + (R0[k + 1][0] - R0[k][0]) * f, z = R0[k][1] + (R0[k + 1][1] - R0[k][1]) * f; if (wet(x, z)) { if (!sw) sw = [s, s]; sw[1] = s; } }
    if (!sw) { log('smain: no water under S Main St'); return false; }
    const s0 = Math.max(6, sw[0] - 14), s1 = Math.min(S0[S0.length - 1], sw[1] + 14), pts = [];
    for (let s = s0; s <= s1 + 0.01; s += 3) { let k = 0; while (k < R0.length - 2 && S0[k + 1] < s) k++; const f = (s - S0[k]) / ((S0[k + 1] - S0[k]) || 1); pts.push([R0[k][0] + (R0[k + 1][0] - R0[k][0]) * f, R0[k][1] + (R0[k + 1][1] - R0[k][1]) * f]); }
    const n = pts.length, ra = roadY(pts[0][0], pts[0][1]), rb = roadY(pts[n - 1][0], pts[n - 1][1]);
    const ya = (ra !== null ? ra : H(pts[0][0], pts[0][1]) + 0.15) + 0.03, yb = (rb !== null ? rb : H(pts[n - 1][0], pts[n - 1][1]) + 0.15) + 0.03;
    const P = profile(pts, ya, yb, 1.6, 0.3);
    const D = build('smain', 'S Main St bridge over the Forge River', P, {road: true, AS: 4.5, ph: 1.1, lamp: 22, pier: 14, thick: 1.0});
    D.keep = 2.5; info.smain = {sw, ya: +ya.toFixed(2), yb: +yb.toFixed(2), clipped: clipUnder(D, 2.5)}; return true; }

  function go(tries) {
    tries = tries || 0;
    if (!(window.W3D_READY && W3D.root && W3D.fpw && W3D.terrainH && W3D.groundAt && W3D.xwater && window.THREE)) return setTimeout(() => go(tries + 1), 500);
    if ((!ribbons().length || !W3D.ringClean || !window.FP_LEGION_ISLAND || !FP_LEGION_ISLAND.ready || !(W3D.forgeTH && W3D.forgeTH.ready)) && tries < 400) return setTimeout(() => go(tries + 1), 500);
    try { dropOldFootbridge(); installHook();
      const ok = {}; for (const [k, f] of [['townhall', townHall], ['smain', sMain], ['nmain', nMain], ['kp', kpOverlay]].concat(window.FP_KP_LAKE ? [] : [['kpdesc', kpDescent]])) { try { ok[k] = f(); } catch (e) { ok[k] = false; log(k + ' failed ' + (e && e.stack || e)); } }
      setTimeout(() => { try { linkIsland(0); } catch (e) { log('link failed ' + (e && e.stack || e)); } }, 500);
      info.built = true; info.ok = ok; let k = 0; const iv = setInterval(() => { try { DECKS.filter(d => d.id === 'nmain' || d.id === 'kpdesc' || d.id === 'smain').forEach(d => clipUnder(d, 2.5)); } catch (e) {} if (++k > 40) clearInterval(iv); }, 3000);
      log(JSON.stringify(info.bridges.map(b => [b.id, b.len, b.piers, b.lamps, b.walls, b.tris]))); } catch (e) { log('failed ' + (e && e.stack || e)); }
    const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (/bridge/.test(sp) && W3D.spots[sp]) setTimeout(() => W3D.spots[sp](), 700);
  }
  go(0);
})();
