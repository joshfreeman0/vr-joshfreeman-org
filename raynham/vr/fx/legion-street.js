/* Legion Island street (Dec 5 2026: "there's a bunch of squiggly street lines on the island just fix it and make a simple street").
   1. Drops the lake ring road loop and any old OSM street ribbons that were left drawn on Legion Island (only inside the island outline;
      bridge decks, the ring road elsewhere and every other street are untouched).
   2. One simple two-lane island street: from the American Legion Post 405 parking lot (legion405.js) east to the Bank Bridge's paved
      section across the island (bridges-dec5.js route, joins it at about 509,-665). Asphalt with white edge lines, a dashed yellow
      centre line and gravel shoulders, draped on the island ground. No sewer / utility covers.
   3. Clears trees off the street and the Post 405 grounds. */
(function () {
  'use strict';
  if (window.__fpLegionStreet) return; window.__fpLegionStreet = 1;
  const W3D = window.W3D = window.W3D || {};
  const ST = window.FP_LEGION_STREET = {ready: false, ringDropped: 0, ribbonDropped: 0, treesCleared: 0, len: 0};
  const log = m => { try { console.log('legion-street: ' + m); } catch (e) {} };
  /* island outline (+6 m) measured from the live water / ground, Dec 5 2026 */
  const ISL = [[558,-672],[546,-686],[546,-696],[522,-718],[522,-730],[508,-740],[506,-750],[496,-758],[484,-748],[474,-720],[464,-706],[454,-704],[412,-716],[346,-658],[346,-630],[356,-620],[360,-604],[352,-592],[344,-596],[342,-606],[320,-634],[306,-628],[306,-642],[300,-648],[286,-648],[278,-656],[254,-664],[250,-660],[250,-644],[256,-638],[266,-642],[270,-638],[270,-622],[288,-610],[332,-566],[332,-556],[340,-546],[352,-546],[360,-534],[370,-536],[378,-522],[398,-522],[418,-536],[438,-536],[480,-556],[544,-620],[546,-630],[556,-640]];
  const inIsl = (x, z) => { let c = false; for (let i = 0, j = ISL.length - 1; i < ISL.length; j = i++) { const a = ISL[i], b = ISL[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  /* Post 405 site frame (must match legion405.js CX / CZ / YAW) */
  const PX = 414, PZ = -653, PY = 125 * Math.PI / 180, pc = Math.cos(PY), ps = Math.sin(PY);
  const toW = (lx, lz) => [PX + lx * pc + lz * ps, PZ - lx * ps + lz * pc];
  const toL = (x, z) => { const dx = x - PX, dz = z - PZ; return [dx * pc - dz * ps, dx * ps + dz * pc]; };
  const inSite = (x, z) => { const l = toL(x, z); return l[0] > -96 && l[0] < 34 && l[1] > -56 && l[1] < 38; };
  /* street centreline: lot entrance (site local 0, 30) -> gentle bend -> Bank Bridge island section */
  const E0 = toW(0, 30);
  const CTRL = [E0, [447, -676], [470, -680], [495, -673], [509, -665]];
  const HW = 3.1, SH = 4.3;   // asphalt half width, shoulder edge

  function spline(P, step) { const out = [P[0]];
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
    return out; }
  const LINE = spline(CTRL, 2);
  const segD = (x, z) => { let b = 1e9; for (let i = 0; i < LINE.length - 1; i++) { const a = LINE[i], c = LINE[i + 1], vx = c[0] - a[0], vz = c[1] - a[1], L2 = vx * vx + vz * vz;
    let t = L2 ? ((x - a[0]) * vx + (z - a[1]) * vz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; b = Math.min(b, Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z)); } return b; };
  /* keep later house / prop layers off the street */
  W3D.keepOut = (W3D.keepOut || []).concat(LINE.filter((p, i) => i % 3 === 0).map(p => ({x: p[0], z: p[1], r: 7, name: 'the Legion Island street'})));
  W3D.keepOut.push({x: PX, z: PZ, r: 62, name: 'American Legion Post 405'});

  const G = (x, z) => { let y = null; try { if (W3D.groundAt) y = W3D.groundAt(x, z, -50); } catch (e) {} if (!(isFinite(y))) y = W3D.terrainH ? W3D.terrainH(x, z) : 17; return isFinite(y) ? y : 17; };
  const skip = o => /legion-street|bridge|bridges5|legion-island|gardiner|xwater|kp-link/i.test(o.name || '');

  function dropTris() {
    let ring = 0, rib = 0;
    W3D.root.traverse(o => {
      if (!o.isMesh || skip(o) || o.userData.legionStreetCut) return;
      const isRing = o.name === 'lake-ring', isRib = /^road-ribbons$/.test(o.name || '');
      if (!isRing && !isRib) return;
      const gm = o.geometry, pa = gm.attributes.position, ix = gm.index; if (!pa || !ix) return;
      o.updateMatrixWorld(true); const e = o.matrixWorld.elements, a = ix.array, keep = []; let d = 0;
      const X = i => pa.getX(i) * e[0] + pa.getY(i) * e[4] + pa.getZ(i) * e[8] + e[12], Z = i => pa.getX(i) * e[2] + pa.getY(i) * e[6] + pa.getZ(i) * e[10] + e[14];
      for (let i = 0; i < a.length; i += 3) { const cx = (X(a[i]) + X(a[i + 1]) + X(a[i + 2])) / 3, cz = (Z(a[i]) + Z(a[i + 1]) + Z(a[i + 2])) / 3;
        if (cx > 240 && cx < 570 && cz > -770 && cz < -515 && inIsl(cx, cz)) { d++; continue; } keep.push(a[i], a[i + 1], a[i + 2]); }
      if (d) { gm.setIndex(keep); if (isRing) ring += d; else rib += d; }
      o.userData.legionStreetCut = 1;
    });
    ST.ringDropped += ring; ST.ribbonDropped += rib; return ring + rib;
  }

  function clearTrees() {
    const T = THREE, zero = new T.Matrix4().makeScale(0, 0, 0), m4 = new T.Matrix4(), p = new T.Vector3(); let n = 0;
    const own = o => { for (let q = o; q; q = q.parent) if (q.name === 'post-405' || /legion-street|bridges5/.test(q.name || '')) return true; return false; };
    W3D.root.traverse(o => {
      if (!o.isInstancedMesh || o.count < 8 || own(o) || /deer/i.test(o.name || '')) return;
      o.updateMatrixWorld(true); let ch = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0 && m4.elements[10] === 0) continue;
        p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
        if (p.x < 300 || p.x > 560 || p.z < -760 || p.z > -560) continue;
        if (inSite(p.x, p.z) || segD(p.x, p.z) < SH + 2.5) { o.setMatrixAt(i, zero); ch = true; n++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) try { o.computeBoundingSphere(); } catch (e) {} }
    });
    ST.treesCleared += n; return n;
  }

  function streetTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    const u = m => (m + SH) / (2 * SH) * 128;
    g.fillStyle = '#8a8170'; g.fillRect(0, 0, 128, 256);                                   // gravel shoulder
    for (let i = 0; i < 900; i++) { const v = 110 + Math.random() * 50 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 18) + ')'; g.fillRect(Math.random() * 128, Math.random() * 256, 1.5, 1.5); }
    g.fillStyle = '#3a3b3e'; g.fillRect(u(-HW), 0, u(HW) - u(-HW), 256);                   // asphalt
    for (let i = 0; i < 1600; i++) { const v = 44 + Math.random() * 28 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 3) + ')'; g.fillRect(u(-HW) + Math.random() * (u(HW) - u(-HW)), Math.random() * 256, 1, 1); }
    g.fillStyle = '#ecebe4'; g.fillRect(u(-HW + 0.25), 0, 2.2, 256); g.fillRect(u(HW - 0.25) - 2.2, 0, 2.2, 256);   // white edges
    g.fillStyle = '#e0ae22'; g.fillRect(64 - 2.6, 0, 1.8, 140); g.fillRect(64 + 0.8, 0, 1.8, 140);                 // dashed double yellow
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function buildStreet() {
    const XS = [-SH, -HW - 0.4, -HW, 0, HW, HW + 0.4, SH], n = LINE.length, pos = [], uv = [], idx = []; let s = 0;
    const yc = LINE.map(p => { let m = -1e9; for (const o of [-HW, 0, HW]) m = Math.max(m, G(p[0] + o * 0.3, p[1])); return m; });
    const ys = yc.map((y, i) => { let a = 0, c = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j < 0 || j >= n) continue; a += yc[j]; c++; } return Math.max(y, a / c); });
    for (let i = 0; i < n; i++) {
      const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      if (i) s += Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]);
      for (const m of XS) { const x = LINE[i][0] + nx * m, z = LINE[i][1] + nz * m, t = G(x, z);
        const y = Math.abs(m) >= SH ? Math.max(t + 0.05, ys[i] - 0.15) : Math.max(t, ys[i]) + 0.1;
        pos.push(x, y, z); uv.push((m + SH) / (2 * SH), s / 9); }
      if (i) { const W7 = XS.length, p0 = (i - 1) * W7, p1 = i * W7; for (let k = 0; k < W7 - 1; k++) idx.push(p0 + k, p1 + k, p0 + k + 1, p0 + k + 1, p1 + k, p1 + k + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({map: streetTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}); mat.name = 'legion-street';
    const m = new THREE.Mesh(geo, mat); m.name = 'legion-street-road'; m.renderOrder = 2; m.receiveShadow = true; m.userData.jfSolid = true;
    W3D.root.add(m); ST.len = Math.round(s); ST.ends = [LINE[0].map(v => +v.toFixed(1)), LINE[n - 1].map(v => +v.toFixed(1))];
  }

  W3D.spots = W3D.spots || {};
  const goStreet = () => { if (!W3D.teleportTo) return setTimeout(goStreet, 300); const a = LINE[Math.floor(LINE.length * 0.75)], b = LINE[Math.floor(LINE.length * 0.25)];
    if (window.JFVR) JFVR.fly = false; W3D.teleportTo(a[0], G(a[0], a[1]) + 1.75, a[1], Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) * 180 / Math.PI);
    if (window.JFVR && JFVR.hud) JFVR.hud('Legion Island street - to American Legion Post 405'); };
  W3D.spots['legion-island-street'] = W3D.spots['legion-street'] = goStreet;

  let tries = 0;
  (function go() {
    const LI = window.FP_LEGION_ISLAND, ok = window.W3D_READY && W3D.root && window.THREE && W3D.terrainH && W3D.ringClean && (LI ? LI.ready : tries > 120);
    let ring = false; if (ok) W3D.root.traverse(o => { if (o.isMesh && o.name === 'lake-ring') ring = true; });
    if (!(ok && ring)) { if (++tries < 1500) setTimeout(go, 500); else log('gave up waiting for the world'); return; }
    try { dropTris(); buildStreet(); clearTrees(); ST.ready = true;
      log('ready ' + JSON.stringify(ST));
      [4000, 15000, 45000].forEach(t => setTimeout(() => { try { dropTris(); const c = clearTrees(); if (c) log('late trees ' + c); } catch (e) {} }, t));
      setInterval(() => { try { dropTris(); } catch (e) {} }, 20000);
    } catch (e) { log('failed ' + (e && e.stack || e)); }
    const q = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (q === 'legion-island-street' || q === 'legion-street') setTimeout(goStreet, 500);
  })();
})();
