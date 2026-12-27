/* Shared stained glass for Raynham churches (Dec 5 2026, the owner: "Make the church windows look more like a mosaic of colors the stained
   glass windows, not one big bright color for each window").
   window.FP_SG: procedural leaded-glass textures made ONCE (lazy, 256x512 lancets, 512 rose, 256 seamless tile) and shared materials.
   - FP_SG.mat(kind)        kind: 'l0'..'l3' (lancets: medallions+cross, diamond quarries+cross, standing figure, quatrefoils), 'rose0'|'rose1', 'tile', 'tileO' (outside, darker), 'pool' (coloured light on floors)
   - FP_SG.tex(kind)        the CanvasTexture behind it
   - FP_SG.arch(w, h, kind) ShapeGeometry of a window (x -w/2..w/2, y 0..h, kind 'pointed'|'round'|'square') with 0..1 UVs over the window
   - FP_SG.collect()        {add(kind, geo, x, y, z, rx, ry, rz), build(name) -> THREE.Group} merges geometry per material, keeps the window UVs
   Quest friendly: 7 canvases total, one material per kind, merged meshes. */
(function () {
  'use strict';
  if (window.FP_SG) return;
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
  const rnd = s => { s = s >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const PAL = {
    blue: ['#16307e', '#1f3f9a', '#2a55c0', '#1a3a8c', '#3866c8'], ruby: ['#8e1024', '#a3122a', '#c22a3a', '#b01c30'], emerald: ['#14653a', '#1d7a44', '#2e9a58'],
    gold: ['#d89a20', '#e8b43a', '#f2cc58'], amber: ['#c8661a', '#d9822a'], violet: ['#4e2280', '#6a33a0', '#7f45b4'], pale: ['#e9dcb0', '#d8e4e8', '#efe2c2'], sky: ['#4a8ad0', '#5e9ad8']
  };
  const LEAD = '#17120d';
  const pick = (r, list) => list[(r() * list.length) | 0];
  const mix = (r, w) => { let t = 0; for (const k in w) t += w[k]; let x = r() * t; for (const k in w) { x -= w[k]; if (x <= 0) return pick(r, PAL[k]); } return pick(r, PAL.blue); };
  function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); return c; }
  // one glass piece: base colour + soft mottling highlight, lead outline
  function piece(g, pts, col, r, lw) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath();
    g.fillStyle = col; g.fill(); let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
    const rr = Math.max(4, Math.hypot(pts[0][0] - cx, pts[0][1] - cy)); const gr = g.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, 1, cx, cy, rr * 1.1);
    gr.addColorStop(0, 'rgba(255,255,240,' + (0.18 + r() * 0.16).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,' + (0.10 + r() * 0.14).toFixed(2) + ')'); g.fillStyle = gr; g.fill();
    g.strokeStyle = LEAD; g.lineWidth = lw || 2.5; g.lineJoin = 'round'; g.stroke(); }
  // jittered-grid mosaic over a rect; periodic=true makes it tile seamlessly (used for world-UV walls)
  function mosaic(g, x0, y0, w, h, cell, weights, r, periodic, lw) { const nx = Math.max(1, Math.round(w / cell)), ny = Math.max(1, Math.round(h / cell)), cw = w / nx, ch = h / ny, J = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const edge = !periodic && (i === 0 || j === 0 || i === nx || j === ny); J.push(edge ? [0, 0] : [(r() - 0.5) * cw * 0.55, (r() - 0.5) * ch * 0.55]); }
    if (periodic) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { if (i === nx) J[j * (nx + 1) + i] = J[j * (nx + 1)]; if (j === ny) J[j * (nx + 1) + i] = J[i]; }
    const P = (i, j) => { const q = J[j * (nx + 1) + i]; return [x0 + i * cw + q[0], y0 + j * ch + q[1]]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      if (r() < 0.35) { if (r() < 0.5) { piece(g, [a, b, c], mix(r, weights), r, lw); piece(g, [a, c, d], mix(r, weights), r, lw); } else { piece(g, [a, b, d], mix(r, weights), r, lw); piece(g, [b, c, d], mix(r, weights), r, lw); } }
      else piece(g, [a, b, c, d], mix(r, weights), r, lw); } }
  function ringSeg(g, cx, cy, r0, r1, a0, a1, col, r, lw) { const n = Math.max(2, Math.ceil((a1 - a0) * 6)); const pts = [];
    for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; pts.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
    for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; pts.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]); } piece(g, pts, col, r, lw); }
  function circ(g, cx, cy, R, col, r, lw) { const pts = []; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } piece(g, pts, col, r, lw); }
  function cross(g, cx, cy, s, col, r) { const t = s * 0.28; piece(g, [[cx - t, cy - s], [cx + t, cy - s], [cx + t, cy + s * 1.25], [cx - t, cy + s * 1.25]], col, r, 2.5); piece(g, [[cx - s * 0.8, cy - s * 0.35 - t], [cx + s * 0.8, cy - s * 0.35 - t], [cx + s * 0.8, cy - s * 0.35 + t], [cx - s * 0.8, cy - s * 0.35 + t]], col, r, 2.5); }
  function border(g, w, h, r, bw) { const step = 22; for (let y = 0; y < h; y += step) for (const x of [0, w - bw]) piece(g, [[x, y], [x + bw, y], [x + bw, y + step], [x, y + step]], ((y / step) | 0) % 2 ? pick(r, PAL.gold) : pick(r, (x ? PAL.ruby : PAL.emerald)), r, 2);
    for (let x = bw; x < w - bw; x += step) piece(g, [[x, h - bw], [Math.min(w - bw, x + step), h - bw], [Math.min(w - bw, x + step), h], [x, h]], ((x / step) | 0) % 2 ? pick(r, PAL.gold) : pick(r, PAL.ruby), r, 2); }
  function finish(g, w, h) { g.strokeStyle = LEAD; g.lineWidth = 6; g.strokeRect(0, 0, w, h); }
  function lancetCanvas(v) { return cv(256, 512, (g, w, h) => { const r = rnd(101 + v * 37), bw = 18, BG = v === 1 ? null : v === 3 ? {violet: 3, blue: 4, ruby: 1, gold: 0.4} : {blue: 6, ruby: 2.2, sky: 0.6, gold: 0.3, violet: 0.6};
    g.fillStyle = LEAD; g.fillRect(0, 0, w, h);
    if (v === 1) {   // diamond quarries (pale with scattered jewels)
      const s = 30; for (let j = -2; j < h / (s / 2) + 2; j++) for (let i = -1; i < w / s + 1; i++) { const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * s / 2;
        const q = r(); piece(g, [[cx, cy - s / 2], [cx + s / 2, cy], [cx, cy + s / 2], [cx - s / 2, cy]], q < 0.55 ? pick(r, PAL.pale) : q < 0.7 ? pick(r, PAL.amber) : q < 0.8 ? pick(r, PAL.emerald) : q < 0.9 ? pick(r, PAL.blue) : pick(r, PAL.ruby), r, 2); }
      circ(g, w / 2, 250, 72, pick(r, PAL.blue), r, 3); for (let k = 0; k < 12; k++) ringSeg(g, w / 2, 250, 56, 72, k / 12 * 6.2832, (k + 1) / 12 * 6.2832, k % 2 ? pick(r, PAL.ruby) : pick(r, PAL.gold), r, 2);
      cross(g, w / 2, 250, 40, pick(r, PAL.gold), r); }
    else mosaic(g, bw, 0, w - 2 * bw, h - bw, 22, BG, r, false, 2.2);
    if (v === 0) {   // three medallions, cross in the top one
      for (const [k, cy] of [[0, 112], [1, 262], [2, 404]]) { const R = 82; circ(g, w / 2, cy, R, pick(r, PAL.gold), r, 3);
        for (let s = 0; s < 8; s++) ringSeg(g, w / 2, cy, R * 0.42, R - 9, s / 8 * 6.2832, (s + 1) / 8 * 6.2832, [PAL.ruby, PAL.emerald, PAL.ruby, PAL.violet][s % 4][s % 2], r, 2.5);
        for (let s = 0; s < 16; s++) ringSeg(g, w / 2, cy, R - 9, R, s / 16 * 6.2832, (s + 1) / 16 * 6.2832, s % 2 ? pick(r, PAL.gold) : pick(r, PAL.pale), r, 1.8);
        circ(g, w / 2, cy, R * 0.42, pick(r, PAL.blue), r, 3); if (k === 0) cross(g, w / 2, cy, 24, pick(r, PAL.gold), r); else { for (let s = 0; s < 4; s++) ringSeg(g, w / 2, cy, 6, R * 0.38, s / 4 * 6.2832 + 0.785, (s + 1) / 4 * 6.2832 + 0.785, s % 2 ? pick(r, PAL.emerald) : pick(r, PAL.amber), r, 2); } } }
    if (v === 2) {   // a simple standing figure under a gold canopy (no face detail)
      const cx = w / 2; { const L = bw + 6, R = w - bw - 6, n = 5; for (let k = 0; k < n; k++) { const x0 = L + (R - L) * k / n, x1 = L + (R - L) * (k + 1) / n; piece(g, [[x0, 150], [cx, 64], [x1, 150]], k % 2 ? pick(r, PAL.amber) : pick(r, PAL.gold), r, 2.5); } for (let k = 0; k < 8; k++) { const x0 = L + (R - L) * k / 8; piece(g, [[x0, 150], [x0 + (R - L) / 8, 150], [x0 + (R - L) / 8, 166], [x0, 166]], k % 2 ? pick(r, PAL.ruby) : pick(r, PAL.emerald), r, 2); } }
      for (let k = 0; k < 5; k++) { const x0 = cx - 66 + k * 26.4; piece(g, [[x0, 250 + (k % 2) * 8], [x0 + 26.4, 250 + ((k + 1) % 2) * 8], [x0 + 30 - (k === 4 ? 4 : 0), 452], [x0 - 4 + (k === 0 ? 4 : 0), 452]], k % 2 ? pick(r, PAL.ruby) : pick(r, PAL.violet), r, 2.5); }
      piece(g, [[cx - 50, 205], [cx + 50, 205], [cx + 70, 330], [cx + 40, 300], [cx, 340], [cx - 40, 300], [cx - 70, 330]], pick(r, PAL.blue), r, 3);
      circ(g, cx, 182, 38, pick(r, PAL.gold), r, 3); circ(g, cx, 186, 24, '#e8c9a6', r, 3);
      piece(g, [[cx - 12, 262], [cx + 12, 262], [cx + 12, 292], [cx - 12, 292]], '#e8c9a6', r, 2.5); cross(g, cx, 278, 16, pick(r, PAL.gold), r);
      piece(g, [[bw + 4, 452], [w - bw - 4, 452], [w - bw - 4, 478], [bw + 4, 478]], pick(r, PAL.emerald), r, 3); }
    if (v === 3) {   // stacked quatrefoils with a cross
      for (const cy of [104, 236, 368]) { const R = 46; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) circ(g, w / 2 + dx * 36, cy + dy * 36, R, dy ? pick(r, PAL.emerald) : pick(r, PAL.gold), r, 3);
        circ(g, w / 2, cy, 40, pick(r, PAL.ruby), r, 3); for (let s = 0; s < 6; s++) ringSeg(g, w / 2, cy, 12, 40, s / 6 * 6.2832, (s + 1) / 6 * 6.2832, s % 2 ? pick(r, PAL.ruby) : pick(r, PAL.amber), r, 2); circ(g, w / 2, cy, 12, pick(r, PAL.gold), r, 2.5); }
      cross(g, w / 2, 452, 22, pick(r, PAL.gold), r); }
    border(g, w, h, r, bw); finish(g, w, h); }); }
  function roseCanvas(v) { return cv(512, 512, (g, w, h) => { const r = rnd(501 + v * 53), cx = w / 2, cy = h / 2, T = 6.2832;
    g.fillStyle = '#3a342c'; g.fillRect(0, 0, w, h);
    const A = v ? [PAL.violet, PAL.gold] : [PAL.ruby, PAL.blue], B = v ? [PAL.emerald, PAL.ruby] : [PAL.blue, PAL.gold];
    for (let k = 0; k < 24; k++) { ringSeg(g, cx, cy, 196, 254, k / 24 * T, (k + 1) / 24 * T, pick(r, PAL.blue), r, 2.5); }
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * T; circ(g, cx + Math.cos(a) * 225, cy + Math.sin(a) * 225, 19, k % 2 ? pick(r, PAL.gold) : pick(r, PAL.emerald), r, 2.5); circ(g, cx + Math.cos(a) * 225, cy + Math.sin(a) * 225, 7, pick(r, PAL.ruby), r, 2); }
    for (let k = 0; k < 24; k++) for (let s = 0; s < 3; s++) ringSeg(g, cx, cy, 120 + s * 25, 145 + s * 25, k / 24 * T, (k + 1) / 24 * T, (k + s) % 3 === 0 ? pick(r, A[0]) : (k + s) % 3 === 1 ? pick(r, A[1]) : pick(r, B[0]), r, 2.2);
    for (let k = 0; k < 12; k++) { ringSeg(g, cx, cy, 48, 84, k / 12 * T, (k + 1) / 12 * T, k % 2 ? pick(r, B[0]) : pick(r, B[1]), r, 2.5); ringSeg(g, cx, cy, 84, 120, k / 12 * T, (k + 1) / 12 * T, k % 2 ? pick(r, A[1]) : pick(r, A[0]), r, 2.5); }
    for (let k = 0; k < 4; k++) circ(g, cx + Math.cos(k * T / 4) * 22, cy + Math.sin(k * T / 4) * 22, 22, pick(r, PAL.emerald), r, 2.5);
    circ(g, cx, cy, 20, pick(r, PAL.gold), r, 3); cross(g, cx, cy, 13, pick(r, PAL.ruby), r);
    g.strokeStyle = LEAD; g.lineWidth = 7; for (const R of [48, 120, 196, 254]) { g.beginPath(); g.arc(cx, cy, R, 0, T); g.stroke(); } }); }
  function tileCanvas() { return cv(256, 256, (g, w, h) => { const r = rnd(907); g.fillStyle = LEAD; g.fillRect(0, 0, w, h);
    mosaic(g, 0, 0, w, h, 32, {blue: 4, ruby: 2.5, gold: 1.4, emerald: 1.4, violet: 1, amber: 0.8, pale: 0.6}, r, true, 3); }); }
  const TEX = {}, MAT = {};
  function tex(kind) { if (TEX[kind]) return TEX[kind]; const T = window.THREE; const base = kind === 'tileO' ? 'tile' : kind === 'pool' ? 'rose0' : kind;
    if (TEX[base]) return (TEX[kind] = TEX[base]);
    const c = /^l\d$/.test(base) ? lancetCanvas(+base[1]) : /^rose\d$/.test(base) ? roseCanvas(+base[4]) : tileCanvas();
    const t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = QUEST ? 2 : 4; if (base === 'tile') t.wrapS = t.wrapT = T.RepeatWrapping;
    TEX[base] = t; TEX[kind] = t; return t; }
  function mat(kind) { if (MAT[kind]) return MAT[kind]; const T = window.THREE;
    let m; if (kind === 'pool') m = new T.MeshBasicMaterial({map: tex('pool'), transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2});
    else if (kind === 'tileO') m = new T.MeshLambertMaterial({map: tex('tile'), color: 0x9a9a9a, emissive: 0x101010, side: T.DoubleSide});
    else m = new T.MeshBasicMaterial({map: tex(kind), color: 0xe2e2e2, transparent: true, opacity: 0.95, side: T.DoubleSide});   // softly glowing, not blinding
    m.name = 'fp-sg-' + kind; MAT[kind] = m; return m; }
  function arch(w, h, kind) { const T = window.THREE, s = new T.Shape(), hw = w / 2; kind = kind || 'pointed';
    const head = kind === 'round' ? hw : kind === 'pointed' ? Math.min(h * 0.6, w * 0.8) : 0, vs = h - head;
    s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, vs);
    if (kind === 'round') s.absarc(0, vs, hw, 0, Math.PI, false); else if (kind === 'pointed') { s.quadraticCurveTo(hw, vs + head * 0.62, 0, h); s.quadraticCurveTo(-hw, vs + head * 0.62, -hw, vs); }
    else s.lineTo(-hw, h); s.closePath();
    const g = new T.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + hw) / w, p.getY(i) / h); uv.needsUpdate = true; return g; }
  function collect() { const parts = {}, T = window.THREE, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
    return {
      add(kind, geo, x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); m4.compose(v, q, one);
        const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); n.applyMatrix4(m4); (parts[kind] = parts[kind] || []).push(n); },
      count() { return Object.keys(parts).reduce((s, k) => s + parts[k].length, 0); },
      build(name) { const grp = new T.Group(); grp.name = name || 'stained-glass';
        Object.keys(parts).forEach(k => { const L = parts[k]; let n = 0; L.forEach(gg => n += gg.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
          L.forEach(gg => { pos.set(gg.attributes.position.array, o * 3); if (gg.attributes.normal) nor.set(gg.attributes.normal.array, o * 3); uv.set(gg.attributes.uv.array, o * 2); o += gg.attributes.position.count; gg.dispose(); });
          const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.computeBoundingSphere();
          const mesh = new T.Mesh(out, mat(k)); mesh.name = grp.name + ':' + k; if (k === 'pool') mesh.renderOrder = 3; grp.add(mesh); delete parts[k]; });
        return grp; } }; }
  window.FP_SG = {tex, mat, arch, collect, version: 1, _canvas: {lancetCanvas, roseCanvas, tileCanvas}};
})();
