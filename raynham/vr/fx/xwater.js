/* xwater.js (Dec 4 2026) — the owner's 11 maps, "X area is water inside the yellow lines":
   Johnson's Pond + outlet, the Forge River channel north past Sherwood Ln / May Ave to the White St pond,
   the channel north of it and the marsh east of it (PKU), Hewitt Pond + teardrop, the I-495 corridor to Gushee Pond,
   Lake Nippenicket and Bunk Pond. Data baked offline from OSM + the world DEM (xwater.bin, zlib):
   per area a grid with code (1 dry patch, 2 carved bank, 3 water), signed shore distance and water level.
   At runtime the ground under the new water is replaced by a carved patch (same terrain / ring material),
   the old terrain vertices underneath are pushed down, the water uses the Raynham water material,
   and every road crossing gets a road-level bridge. Houses were kept out of the water offline (10 m). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const SRC = '/raynham/vr/fx/xwater.bin?v=1';
  let D = null, G = [], BR = [];
  const SPOTS = {
    'xw-johnson': [1330, 200], 'johnsons-pond': [1330, 200], 'xw-forge': [1600, -420], 'xw-white-st': [1830, -960], 'xw-marsh': [2130, -1050],
    'xw-hewitt': [2160, -2230], 'xw-corridor': [2780, -2380], 'xw-gushee': [3300, -1440], 'xw-nippenicket': [2230, -4650], 'xw-bunk': [-1650, -3710]
  };
  W3D.spots = W3D.spots || {};
  for (const k in SPOTS) W3D.spots[k] = () => go(SPOTS[k], k);
  function go(p, k) {
    if (!W3D.teleportTo || !W3D.terrainH) return setTimeout(() => go(p, k), 250);
    const big = /nippenicket/.test(k) ? 1100 : /hewitt|corridor|gushee|marsh|johnson/.test(k) ? 420 : 300;
    if (window.JFVR) JFVR.fly = true;
    const lab = document.querySelector('#flylabel'); if (lab) lab.setAttribute('value', 'Fly: ON');
    const tp = () => { W3D.teleportTo(p[0], W3D.terrainH(p[0], p[1]) + big, p[1] + big * 0.75, 0);
      const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject) lc.pitchObject.rotation.x = -0.75; };
    tp(); setTimeout(tp, 1200);
    if (window.JFVR && JFVR.hud) JFVR.hud('New water from the project maps — ' + k.replace(/^xw-/, '').replace(/-/g, ' '));
  }
  function wait(fn) { const t0 = Date.now(); (function w() {
    const R = W3D.root; if (window.W3D_READY && R && R.getObjectByName('terrain') && R.getObjectByName('fowling-pond-water') && W3D.terrainH) return fn();
    if (Date.now() - t0 < 300000) setTimeout(w, 300); })(); }
  async function load() {
    const r = await fetch(SRC); if (!r.ok) throw new Error('xwater ' + r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const dv = new DataView(buf), jl = dv.getUint32(4, true), js = new TextDecoder().decode(new Uint8Array(buf, 12, jl));
    D = JSON.parse(js); D.raw = buf.slice(12 + jl);
  }
  /* ---------- lookups ---------- */
  function grpAt(x, z) { for (const g of G) if (x >= g.x0 && z >= g.z0 && x <= g.x0 + (g.nx - 1) * g.res && z <= g.z0 + (g.nz - 1) * g.res) { const i = Math.round((x - g.x0) / g.res), j = Math.round((z - g.z0) / g.res), k = j * g.nx + i; if (g.code[k]) return [g, k]; } return null; }
  function hpAt(g, x, z) { const fx = (x - g.x0) / g.res, fz = (z - g.z0) / g.res, i = Math.min(g.nx - 2, Math.max(0, Math.floor(fx))), j = Math.min(g.nz - 2, Math.max(0, Math.floor(fz))), tx = fx - i, tz = fz - j, n = g.nx, h = g.hp;
    return (h[j * n + i] * (1 - tx) + h[j * n + i + 1] * tx) * (1 - tz) + (h[(j + 1) * n + i] * (1 - tx) + h[(j + 1) * n + i + 1] * tx) * tz; }
  function levelAt(x, z) { const q = grpAt(x, z); return q && q[0].code[q[1]] === 3 ? q[0].L[q[1]] : null; }
  function deckAt(x, z) { for (const b of BR) { if (x < b.bb[0] || x > b.bb[1] || z < b.bb[2] || z > b.bb[3]) continue;
    for (let i = 0; i < b.p.length - 1; i++) { const [ax, az] = b.p[i], [bx, bz] = b.p[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) <= b.w / 2 + 0.2) return b.y[i] + (b.y[i + 1] - b.y[i]) * t + 0.12; } } return null; }
  /* ---------- build ---------- */
  function uvMap(mesh) { const p = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = Math.round(Math.sqrt(p.count));
    const a = 0, b = n - 1, c = n * (n - 1), v = new THREE.Vector3(), w = i => (v.fromBufferAttribute(p, i), mesh.localToWorld(v.clone()));
    const A = w(a), B = w(b), C = w(c);
    const du = (uv.getX(b) - uv.getX(a)) / (B.x - A.x), dv = (uv.getY(c) - uv.getY(a)) / (C.z - A.z);
    return (x, z) => [uv.getX(a) + (x - A.x) * du, uv.getY(a) + (z - A.z) * dv]; }
  function build() {
    const R = W3D.root, TH = W3D.terrainH, terr = R.getObjectByName('terrain'), ring = R.getObjectByName('ring-mid'), wm = R.getObjectByName('fowling-pond-water').material;
    const uvC = uvMap(terr), uvR = ring ? uvMap(ring) : null;
    for (const gi of D.groups) {
      const n = gi.nx * gi.nz, o = gi.off, raw = D.raw;
      const g = Object.assign({}, gi, { code: new Uint8Array(raw, o, n), bw: new Uint8Array(raw, o + n, n) });
      const dq = new Int16Array(raw.slice(o + 2 * n, o + 4 * n)), Lq = new Int16Array(raw.slice(o + 4 * n, o + 6 * n));
      g.d = new Float32Array(n); g.L = new Float32Array(n); g.hp = new Float32Array(n);
      for (let k = 0; k < n; k++) { g.d[k] = dq[k] / 10; g.L[k] = Lq[k] / 100; }
      for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const k = j * g.nx + i, c = g.code[k]; if (!c) continue;
        const x = g.x0 + i * g.res, z = g.z0 + j * g.res, t = TH(x, z), L = g.L[k], d = g.d[k];
        if (c === 3) g.hp[k] = Math.min(t, L - (0.35 + Math.min(2.6, d * 0.12)));
        else if (c === 2) { const bw = g.bw[k], dout = -d, bh = L + 0.25 + dout * 0.55, bl = Math.max(0, Math.min(1, (bw - dout) / (bw * 0.4))); g.hp[k] = t - (t - Math.min(t, bh)) * bl; }
        else g.hp[k] = t + 0.03;
        if ((c === 1 || c === 2) && d > -2 * g.res) g.hp[k] = Math.max(g.hp[k], L + 0.15);
        if (c !== 4 && Math.abs(d) < 2 * g.res) g.hp[k] = c === 3 ? Math.min(g.hp[k], L - 0.3 * d - 0.05) : Math.max(g.hp[k] - (c === 1 ? 0 : 0), L - 0.3 * d + 0.05); }
      G.push(g);
    }
    // push the old ground down under the patches
    const low = (mesh, info) => { if (!mesh || !info || !info.n) return 0; const p = mesh.geometry.attributes.position, o = info.off;
      const ks = new Int32Array(D.raw.slice(o, o + info.n * 4)), tg = new Int32Array(D.raw.slice(o + info.n * 4, o + info.n * 8)); let c = 0;
      for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (k >= p.count) continue; const y = tg[i] / 100; if (p.getY(k) > y) { p.setY(k, y); c++; } }
      p.needsUpdate = true; return c; };
    const nC = low(terr, D.lowC), nR = low(ring, D.lowR);
    // the restored pond's sandy beach strip must not sit on top of the new water where they meet (Johnson's Pond outlet)
    const bch = R.getObjectByName('fowling-pond-beach'); let nB = 0;
    if (bch) { const p = bch.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = grpAt(p.getX(i), p.getZ(i)); if (q && q[0].code[q[1]] === 3) { const y = q[0].L[q[1]] - 0.8; if (p.getY(i) > y) { p.setY(i, y); nB++; } } } if (nB) p.needsUpdate = true; }
    // patches + water
    let tris = 0;
    for (const g of G) {
      for (const part of ['core', 'ring']) {
        if (part === 'ring' && !uvR) continue;
        const map = part === 'core' ? uvC : uvR, mat = part === 'core' ? terr.material : ring.material;
        const pos = [], uv = [], idx = [], vid = new Int32Array(g.nx * g.nz).fill(-1);
        const V = k => { if (vid[k] >= 0) return vid[k]; const i = k % g.nx, j = (k - i) / g.nx, x = g.x0 + i * g.res, z = g.z0 + j * g.res; vid[k] = pos.length / 3; pos.push(x, g.hp[k], z); uv.push(...map(x, z)); return vid[k]; };
        for (let j = 0; j < g.nz - 1; j++) for (let i = 0; i < g.nx - 1; i++) { const a = j * g.nx + i, b = a + 1, c = a + g.nx, d = c + 1;
          if (!g.code[a] || !g.code[b] || !g.code[c] || !g.code[d]) continue;
          const cx = g.x0 + (i + 0.5) * g.res, cz = g.z0 + (j + 0.5) * g.res, isCore = Math.abs(cx) < 2048 && Math.abs(cz) < 2048;
          if ((part === 'core') !== isCore) continue;
          idx.push(V(a), V(c), V(b), V(c), V(d), V(b)); }
        if (!idx.length) continue;
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
        const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'xwater-ground-' + g.g + '-' + part; m.userData.jfSolid = true; R.add(m); tris += idx.length / 3;
      }
      const pos = [], wd = [], idx = [], vid = new Int32Array(g.nx * g.nz).fill(-1), lim = -1.5 * g.res;
      const V = k => { if (vid[k] >= 0) return vid[k]; const i = k % g.nx, j = (k - i) / g.nx; vid[k] = pos.length / 3; pos.push(g.x0 + i * g.res, g.L[k], g.z0 + j * g.res); wd.push(Math.max(0, g.d[k])); return vid[k]; };
      for (let j = 0; j < g.nz - 1; j++) for (let i = 0; i < g.nx - 1; i++) { const a = j * g.nx + i, b = a + 1, c = a + g.nx, d = c + 1, q = [a, b, c, d];
        if (q.some(k => !g.code[k] || g.d[k] <= lim) || !q.some(k => g.code[k] === 3)) continue;
        idx.push(V(a), V(c), V(b), V(c), V(d), V(b)); }
      if (idx.length) { const geo = new THREE.BufferGeometry(), np = pos.length / 3, nr = new Float32Array(np * 3); for (let i = 0; i < np; i++) nr[i * 3 + 1] = 1;
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); geo.setAttribute('wd', new THREE.Float32BufferAttribute(wd, 1));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(np * 2), 2));
        geo.setIndex(idx); geo.computeBoundingSphere();
        const m = new THREE.Mesh(geo, wm); m.receiveShadow = true; m.name = 'xwater-water-' + g.g; m.userData.jfSolid = true; R.add(m); tris += idx.length / 3; }
    }
    buildBridges(R, TH);
    // walking: carved banks, water surface, bridge decks
    W3D.gHooks = W3D.gHooks || [];
    W3D.gHooks.push((x, z, y, g0) => { const dk = deckAt(x, z); if (dk !== null && y > dk - 4) return dk; const q = grpAt(x, z); if (!q) return null; const c = q[0].code[q[1]];
      if (c === 3) return q[0].L[q[1]] - 0.2; if (c === 2) return hpAt(q[0], x, z); return null; });
    const wl0 = W3D.waterLevelAt; W3D.waterLevelAt = (x, z) => { const v = wl0 ? wl0(x, z) : null; return v !== null && v !== undefined ? v : levelAt(x, z); };
    const dry = () => { let h = 0; const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), z0 = new THREE.Matrix4().makeScale(0, 0, 0); R.updateMatrixWorld(true);
      R.traverse(o => { if (!o.isInstancedMesh || o.count < 50) return; if (!(o.name === 'trees' || o.name === 'grass-tufts' || /^shore-/.test(o.name) || (!o.name && o.parent === R))) return; let k = 0;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0) continue; p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
          const q = grpAt(p.x, p.z); if (q && (q[0].code[q[1]] === 2 || q[0].code[q[1]] === 3)) { o.setMatrixAt(i, z0); k++; } }
        if (k) { o.instanceMatrix.needsUpdate = true; h += k; } }); return h; };
    let hidden = dry(); for (const t of [5000, 15000, 40000, 90000]) setTimeout(() => { try { hidden += dry(); W3D.xwater.hidden = hidden; } catch (e) {} }, t);
    W3D.xwater = { groups: G.map(g => g.g), tris, lowered: [nC, nR], beach: nB, bridges: BR.map(b => ({ name: b.name, kind: b.kind, len: b.len, x: Math.round(b.p[0][0]), z: Math.round(b.p[0][1]) })), hidden, levelAt, deckAt };
    console.log('xwater: built', JSON.stringify({ tris, lowered: [nC, nR], beach: nB, bridges: BR.length, hidden }));
  }
  function buildBridges(R, TH) {
    const M = { road: new THREE.MeshStandardMaterial({ color: 0x3b3b3e, roughness: 0.9 }), foot: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.85 }),
      rail: new THREE.MeshStandardMaterial({ color: 0x6b6258, roughness: 0.95 }), conc: new THREE.MeshStandardMaterial({ color: 0xc9c1b1, roughness: 0.8 }),
      line: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.6 }) };
    if (W3D.env) for (const k in M) { M[k].envMap = W3D.env; M[k].envMapIntensity = 0.4; }
    const buf = {}; const B = k => buf[k] || (buf[k] = { p: [], i: [] });
    const quad = (k, a, b, c, d) => { const g = B(k), n = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); g.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const strip = (k, P, off0, off1, yA, yB) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1];
      const pa = [a.x + a.nx * off0, a.y + yA, a.z + a.nz * off0], pb = [b.x + b.nx * off0, b.y + yA, b.z + b.nz * off0], pc = [b.x + b.nx * off1, b.y + yB, b.z + b.nz * off1], pd = [a.x + a.nx * off1, a.y + yB, a.z + a.nz * off1];
      quad(k, pa, pb, pc, pd); quad(k, pd, pc, pb, pa); } };
    for (const br of D.bridges) {
      if (br.name === 'North Main Street') continue;   /* Dec 5 2026: replaced by bridges-dec5.js (the old deck ended in the water, 55 m short of the far bank) */
      const pts = br.pts, L = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) tot += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      const P = []; const step = 2;
      for (let i = 0, acc = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / step));
        for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; P.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, s: acc + l * t }); } acc += l; }
      for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const tl = Math.hypot(tx, tz) || 1; P[i].nx = -tz / tl; P[i].nz = tx / tl; }
      const g0 = TH(P[0].x, P[0].z), g1 = TH(P[P.length - 1].x, P[P.length - 1].z), foot = br.w <= 3.5, rail = br.kind === 'rail', cl = rail ? 2.2 : foot ? 1.2 : 1.8;
      let need = 0; for (const p of P) { const t = p.s / tot, lin = g0 + (g1 - g0) * t, wl = levelAt(p.x, p.z); p.wl = wl; if (wl !== null) need = Math.max(need, wl + cl - lin); }
      for (const p of P) { const t = p.s / tot; p.y = g0 + (g1 - g0) * t + need * Math.pow(Math.sin(Math.PI * t), 0.6) + 0.1; }
      const hw = br.w / 2, top = foot ? 'foot' : rail ? 'rail' : 'road';
      strip(top, P, -hw, hw, 0, 0);
      strip('conc', P, -hw, -hw, 0, -0.9); strip('conc', P, hw, hw, 0, -0.9); strip('conc', P, -hw, hw, -0.9, -0.9);
      const ph = foot ? 1.1 : 1.0, pt = foot ? 0.12 : 0.35, pm = foot ? 'foot' : 'conc';
      for (const sd of [-1, 1]) { const o0 = sd * hw, o1 = sd * (hw - pt); strip(pm, P, o0, o0, 0, ph); strip(pm, P, o1, o1, 0, ph); strip(pm, P, o0, o1, ph, ph); }
      if (!foot && !rail) { strip('line', P, -hw + pt + 0.25, -hw + pt + 0.4, 0.02, 0.02); strip('line', P, hw - pt - 0.4, hw - pt - 0.25, 0.02, 0.02); }
      if (rail) for (const o of [-0.72, 0.72]) strip('conc', P, o - 0.04, o + 0.04, 0.18, 0.18);
      let last = -99; for (const p of P) { if (p.wl === null || p.s - last < 16 || p.s < 6 || tot - p.s < 6) continue; last = p.s;
        const y0 = p.wl - 1.5, y1 = p.y - 0.9, tx = p.nz, tz = -p.nx, a = 0.6, b = hw * 0.8;
        const c = (u, v, y) => [p.x + tx * u + p.nx * v, y, p.z + tz * u + p.nz * v];
        for (const [u0, v0, u1, v1] of [[-a, -b, a, -b], [a, -b, a, b], [a, b, -a, b], [-a, b, -a, -b]]) quad('conc', c(u0, v0, y0), c(u1, v1, y0), c(u1, v1, y1), c(u0, v0, y1)); }
      const xs = P.map(p => p.x), zs = P.map(p => p.z);
      BR.push({ name: br.name, kind: br.kind, w: br.w, len: Math.round(tot), p: P.map(p => [p.x, p.z]), y: P.map(p => p.y), bb: [Math.min(...xs) - br.w, Math.max(...xs) + br.w, Math.min(...zs) - br.w, Math.max(...zs) + br.w] });
    }
    for (const k in buf) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(buf[k].p, 3)); g.setIndex(buf[k].i); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, M[k]); m.castShadow = m.receiveShadow = true; m.name = 'xwater-bridges-' + k; m.userData.jfSolid = true; R.add(m); }
  }
  load().then(() => wait(() => { try { build(); } catch (e) { console.warn('xwater: build failed', e); } })).catch(e => console.warn('xwater: load failed', e));
})();
