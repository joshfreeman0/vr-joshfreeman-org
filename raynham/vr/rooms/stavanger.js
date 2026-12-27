// Gamle Stavanger, Vågen Old Harbour & Stavanger Seilforening (Dec 1 2026: "Build a vr world of the sailing club and old harbor
// gamle stavenger"). One FP_ROOMS guest room ('stavanger'), built on demand, disposed on leave. Artistic recreation of the real public
// places: the white wooden lanes of Gamle Stavanger, the sjøhus on Strandkaien / Skagenkaien around Vågen, Stavanger Domkirke, and the
// Stavanger Seilforening harbour at Sølyst across the sound. Low-poly merged meshes (a handful of draw calls), canvas textures, family-friendly.
import {kit, panel, button, animate, skyAndLight, person} from './common.js?v=1';
let T = null, CTX = null, ROOT = null, SC = null, cur = null;
const D2R = Math.PI / 180, WL = -1.4, PD = -0.8;   // water level, pontoon deck level (quays are at 0)
const hud = m => { if (CTX) CTX.toast(m); };
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const yawTo = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz)) / D2R;

/* ---------------- terrain & walk map ---------------- */
// Gamle Stavanger hillside rises west of Vågen in terraces: Nedre Strandgate (0), Øvre Strandgate (3.2), the upper lane (6.4)
function gWest(x) {
  if (x >= -85) return 0; if (x >= -110) return (-85 - x) / 25 * 3.2; if (x >= -116) return 3.2; if (x >= -140) return 3.2 + (-116 - x) / 24 * 3.2;
  if (x >= -145) return 6.4; if (x >= -190) return 6.4 + (-145 - x) / 45 * 4.6; if (x >= -300) return 11 + (-190 - x) / 110 * 3; return 14; }
const LANDS = [[-700, -55, -300, 700, 'w'], [55, 700, -330, 700, 'e'], [-55, 55, 60, 700, 's'], [60, 700, -560, -390, 'h']];
const PONT = [-400, -432, -465, -498, -531];   // Sølyst piers A-E (z of each main pier)
const WALK = [], SOLID = [];
function landAt(x, z) { for (const L of LANDS) if (x >= L[0] && x <= L[1] && z >= L[2] && z <= L[3]) return L[4]; return null; }
function walkAt(x, z) { for (const w of WALK) if (x >= w[0] && x <= w[1] && z >= w[2] && z <= w[3]) return w; return null; }
function groundAt(x, z) { const w = walkAt(x, z); if (w) return typeof w[4] === 'function' ? w[4](x, z) : w[4];
  const l = landAt(x, z); if (!l) return WL; return l === 'w' ? gWest(x) : 0; }
function isBlocked(x, z) {
  if (window.JFVR && JFVR.fly) return false;
  if (x < -200 || x > 270 || z < -575 || z > 245) return true;
  if (!walkAt(x, z) && !landAt(x, z)) return true;
  for (const s of SOLID) if (x > s[0] - 0.3 && x < s[1] + 0.3 && z > s[2] - 0.3 && z < s[3] + 0.3) return true;
  return false; }
function setupWalk() {
  WALK.length = 0;
  PONT.forEach(zc => { WALK.push([-42, 52, zc - 1.25, zc + 1.25, PD]);   // main pier
    WALK.push([52, 60.5, zc - 1.25, zc + 1.25, (x) => PD + Math.min(1, (x - 52) / 8) * (0 - PD)]);   // gangway up to the shore
    for (let x = -38; x <= 50; x += 9) { WALK.push([x - 0.45, x + 0.45, zc + 1.2, zc + 9.2, PD]); WALK.push([x - 0.45, x + 0.45, zc - 9.2, zc - 1.2, PD]); } });
  WALK.push([-53.5, -49.5, -250, -60, PD]);   // Strandkaien guest pontoon
  [-200, -110].forEach(z => WALK.push([-55.5, -53.4, z - 1, z + 1, PD + 0.4]));   // its gangways
  WALK.push([-4, 4, 38.4, 60.5, 0]);   // jetty
  WALK.push([61.8, 80, -484, -448, 0.25]); WALK.push([80, 96, -482, -450, 0.2]);   // club deck, clubhouse floor   // timber jetty off Torget
  WALK.push([147.5, 152.5, -392, -328, (x, z) => 4.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (-z - 328) / 64)))]);   // footbridge to Sølyst
}

/* ---------------- canvas textures ---------------- */
function canvasTex(px, draw, rep) { const cv = document.createElement('canvas'); cv.width = cv.height = px; draw(cv.getContext('2d'), px);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep, rep); return t; }
function cobbleTex() { const r = rng(91); return canvasTex(256, (x, n) => { x.fillStyle = '#5d5a55'; x.fillRect(0, 0, n, n);
  for (let row = 0; row < 16; row++) { const off = (row % 2) * 8; for (let c = -1; c < 17; c++) { const cx = c * 16 + off + 8 + (r() - 0.5) * 3, cy = row * 16 + 8 + (r() - 0.5) * 3;
    const v = 105 + r() * 60 | 0, w = 6.2 + r() * 1.4, h = 5.8 + r() * 1.3; x.fillStyle = `rgb(${v + 6},${v},${v - 8 - (r() * 14 | 0)})`;
    x.beginPath(); x.ellipse(cx, cy, w, h, r() * 3, 0, 6.283); x.fill(); x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.ellipse(cx - 1.5, cy - 1.5, w * 0.55, h * 0.45, 0, 0, 6.283); x.fill(); } } }); }
function flagTex() { const r = rng(17); return canvasTex(256, (x, n) => { x.fillStyle = '#6e6c67'; x.fillRect(0, 0, n, n);
  for (let row = 0; row < 4; row++) { let cx = (row % 2) * -32; while (cx < n) { const w = 48 + r() * 40 | 0, v = 140 + r() * 40 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 6})`; x.fillRect(cx + 2, row * 64 + 2, w - 4, 60);
    for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; x.fillRect(cx + 2 + r() * (w - 6), row * 64 + 2 + r() * 58, 3, 3); } cx += w; } } }); }
function woodTex() { const r = rng(5); return canvasTex(256, (x, n) => { for (let i = 0; i < 8; i++) { const v = r() * 25 | 0; x.fillStyle = `rgb(${128 + v},${96 + v},${64 + v})`; x.fillRect(0, i * 32, n, 31);
  x.fillStyle = 'rgba(40,25,10,0.55)'; x.fillRect(0, i * 32 + 31, n, 1); for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(60,40,20,0.18)'; x.fillRect(r() * n, i * 32 + r() * 30, 30 + r() * 80, 1); } } }); }
function envTex() { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3a6aa0'); gr.addColorStop(0.7, '#7f9fb8'); gr.addColorStop(1, '#93a9b6'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 256);
  x.fillStyle = '#ffffff'; for (let i = 0; i < 18; i++) { x.globalAlpha = 0.35; x.beginPath(); x.ellipse(Math.random() * 1024, 60 + Math.random() * 140, 40 + Math.random() * 60, 8 + Math.random() * 10, 0, 0, 6.283); x.fill(); }
  x.globalAlpha = 1; x.fillStyle = '#3f5546'; x.beginPath(); x.moveTo(0, 256); for (let i = 0; i <= 64; i++) x.lineTo(i * 16, 226 - Math.abs(Math.sin(i * 0.7) * 16) - Math.random() * 6); x.lineTo(1024, 256); x.fill();
  for (let i = 0; i < 140; i++) { x.fillStyle = ['#f3f0e8', '#b8402f', '#d9a441', '#ffffff'][i % 4]; x.fillRect(Math.random() * 1024, 232 + Math.random() * 20, 4, 3); }
  x.fillStyle = '#2a4552'; x.fillRect(0, 256, 1024, 256);
  const t = new T.CanvasTexture(cv); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; return t; }

/* ---------------- textured geometry collector (one mesh per material) ---------------- */
function tkit(mat, uvs) { const parts = [];
  const K = {
    add(geo, m) { const q = geo.index ? geo.toNonIndexed() : geo; q.applyMatrix4(m); parts.push(q); },
    plane(x0, x1, z0, z1, y) { const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); this.uvw(g); parts.push(g.toNonIndexed()); },
    // strip with a height function: xs breakpoints, z0..z1 in nz rows
    strip(xs, z0, z1, nz, yf, flip) { const pos = [], uv = []; for (let j = 0; j < nz; j++) { const za = z0 + (z1 - z0) * j / nz, zb = z0 + (z1 - z0) * (j + 1) / nz;
        for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1], q = [[xa, za], [xb, za], [xb, zb], [xa, zb]].map(([a, b]) => flip ? [b, a] : [a, b]);
          const v = q.map(([a, b]) => [a, yf(flip ? b : a, flip ? a : b), b]); const tri = [v[0], v[3], v[2], v[0], v[2], v[1]];
          tri.forEach(p => { pos.push(...p); uv.push(p[0] / uvs, -p[2] / uvs); }); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const a = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = a; }
        const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 6) for (let k = 0; k < 2; k++) { const a = u[i + 2 + k]; u[i + 2 + k] = u[i + 4 + k]; u[i + 4 + k] = a; } g.computeVertexNormals(); }
      parts.push(g); },
    box(w, h, d, x, y, z) { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); const q = g.toNonIndexed(); this.uvw(q); parts.push(q); },
    uvw(g) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);   // world-space planar UVs
      for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const a = ay > 0.5 ? p.getX(i) : ax > 0.5 ? p.getZ(i) : p.getX(i), b = ay > 0.5 ? -p.getZ(i) : p.getY(i); uv[i * 2] = a / uvs; uv[i * 2 + 1] = b / uvs; }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2)); },
    build() { if (!parts.length) return null; let n = 0; parts.forEach(g => n += g.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
      parts.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) this.uvw(g); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); parts.length = 0; return new T.Mesh(g, mat); }
  }; return K; }

/* ---------------- shared helpers ---------------- */
function ext(pts, depth) { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const g = new T.ExtrudeGeometry(s, {depth, bevelEnabled: false, steps: 1, curveSegments: 6}); g.translate(0, 0, -depth / 2); return g; }
// thin rod between two local points a, b (in frame f)
const UP = () => new T.Vector3(0, 1, 0);
function rod(K, f, a, b, r, c, seg) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), len = d.length(); if (len < 1e-4) return;
  const m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(UP(), d.normalize()), new T.Vector3(1, len, 1));
  K.add(new T.CylinderGeometry(r, r, 1, seg || 4, 1), c, null, null, null, f ? f.clone().multiply(m) : m); }
function tri(K, f, a, b, c, col) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3)); K.add(g, col, null, null, null, f); }
function label(g, text, p, ry, w, o) { o = o || {}; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const x = cv.getContext('2d');
  x.fillStyle = o.bg || '#16303a'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = o.edge || '#d4af37'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 182);
  const lines = String(text).split('\n'); x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => { let fs = i === 0 ? 76 : 50; x.font = (i === 0 ? 'bold ' : 'italic ') + fs + 'px Georgia, serif'; while (x.measureText(l).width > 960 && fs > 20) { fs -= 2; x.font = (i === 0 ? 'bold ' : 'italic ') + fs + 'px Georgia, serif'; }
    x.fillStyle = i === 0 ? (o.fg || '#ffe9a8') : (o.fg2 || '#e8f2f4'); x.fillText(l, 512, lines.length === 1 ? 98 : (i === 0 ? 70 : 142)); });
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, w * 192 / 1024), new T.MeshBasicMaterial({map: t, side: T.DoubleSide, fog: false})); m.position.set(...p); m.rotation.y = (ry || 0) * D2R; g.add(m); return m; }
function signPost(K, g, text, x, y, z, ry, w) { const f = K.frame(x, y, z, ry); K.cyl(0.05, 0.06, 2.6, 0x1d1f22, [-w / 2 + 0.1, 1.3, 0], 6, null, f); K.cyl(0.05, 0.06, 2.6, 0x1d1f22, [w / 2 - 0.1, 1.3, 0], 6, null, f);
  label(g, text, [x, y + 2.2, z], ry, w).position.add(new T.Vector3(Math.sin(ry * D2R) * 0.04, 0, Math.cos(ry * D2R) * 0.04)); }
function lantern(K, KL, x, y, z, wall) {   // black iron street lantern with a warm glass
  if (!wall) { K.cyl(0.07, 0.11, 3.1, 0x16181a, [x, y + 1.55, z], 6); K.cyl(0.16, 0.2, 0.3, 0x16181a, [x, y + 0.15, z], 6); }
  const ly = y + (wall ? 0 : 3.25); K.cone(0.26, 0.25, 0x16181a, [x, ly + 0.42, z], 4, [0, 45, 0]); K.box(0.36, 0.05, 0.36, 0x16181a, [x, ly - 0.25, z]);
  KL.box(0.27, 0.5, 0.27, 0xffd88a, [x, ly + 0.02, z]); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(0.035, 0.55, 0.035, 0x16181a, [x + a * 0.15, ly + 0.02, z + b * 0.15])); }
function treeD(K, x, y, z, s, c) { s = s || 1; K.cyl(0.14 * s, 0.22 * s, 2.4 * s, 0x5d4632, [x, y + 1.2 * s, z], 5); K.ico(1.5 * s, c || 0x4d7a3a, [x, y + 3.3 * s, z], [1, 1.1, 1]); K.ico(1.1 * s, c ? c + 0x080808 : 0x5a8a44, [x + 0.6 * s, y + 3.9 * s, z + 0.3 * s]); }
function spruce(K, x, y, z, s) { s = s || 1; K.cyl(0.12 * s, 0.16 * s, 1.2 * s, 0x4a3a2a, [x, y + 0.6 * s, z], 5); for (let i = 0; i < 3; i++) K.cone((1.6 - i * 0.4) * s, 2.4 * s, 0x2e4f33, [x, y + (1.9 + i * 1.3) * s, z], 7); }
function birch(K, x, y, z, s) { s = s || 1; K.cyl(0.09 * s, 0.13 * s, 3.4 * s, 0xe8e4dc, [x, y + 1.7 * s, z], 5); K.ico(1.2 * s, 0x86a84f, [x, y + 3.9 * s, z], [0.9, 1.4, 0.9]); }

/* ---------------- buildings ---------------- */
const WHITE = 0xf3f1ea, TRIM = 0xffffff, STONE = 0x8d8a83;
const ROOFS = [0x7e3d2a, 0x733828, 0x86452f, 0x3b3a3a, 0x4a4643, 0x663424];
const DOORS = [0x2f4f3f, 0x31465f, 0x7a2a26, 0x3a3a3a, 0x4f6d7a, 0x6a4a2a, 0x2c5a6a];
// window on a facade whose outward normal is local +x at x = fx (local z centre wz, sill height wy). detail: mullions + sill + header
function windowX(K, f, fx, wy, wz, w, h, detail) { K.box(0.07, h + 0.16, w + 0.16, TRIM, [fx + 0.03, wy + h / 2, wz], null, f); K.box(0.03, h, w, 0x22303a, [fx + 0.075, wy + h / 2, wz], null, f);
  if (detail) { K.box(0.02, h, 0.05, TRIM, [fx + 0.1, wy + h / 2, wz], null, f); K.box(0.02, 0.045, w, TRIM, [fx + 0.1, wy + h * 0.36, wz], null, f); K.box(0.02, 0.045, w, TRIM, [fx + 0.1, wy + h * 0.68, wz], null, f);
    K.box(0.16, 0.06, w + 0.3, 0xe9e6de, [fx + 0.08, wy - 0.06, wz], null, f); K.box(0.12, 0.12, w + 0.36, TRIM, [fx + 0.06, wy + h + 0.16, wz], null, f); } }
function windowZ(K, f, fz, wy, wx, w, h) { K.box(w + 0.16, h + 0.16, 0.07, TRIM, [wx, wy + h / 2, fz + 0.03], null, f); K.box(w, h, 0.03, 0x22303a, [wx, wy + h / 2, fz + 0.075], null, f); K.box(0.05, h, 0.02, TRIM, [wx, wy + h / 2, fz + 0.1], null, f); }
// Gamle Stavanger cottage: depth d (local x, front faces +x), width w along z, floor level fy, ground low point gy
function cottage(K, o) {
  const lod = o.lod != null ? o.lod : (o.near ? 2 : 1); o.near = lod === 2;
  const r = rng(o.seed), f = K.frame(o.x, 0, o.z, o.face > 0 ? 0 : 180), d = o.d, w = o.w, fy = o.fy, two = o.two, h = two ? 5.4 : 4.3, base = fy + 0.4, top = base + h;
  const rise = d * (0.36 + r() * 0.08), roofC = ROOFS[(r() * ROOFS.length) | 0], wall = r() < 0.12 ? 0xefe7d6 : WHITE;
  const pb = Math.min(o.gy, fy) - 1.5; K.box(d + 0.25, base - pb, w + 0.25, STONE, [0, (base + pb) / 2, 0], null, f);
  K.box(d, h, w, wall, [0, base + h / 2, 0], null, f);
  if (lod === 2) for (let y = base + 0.55; y < top - 0.2; y += 0.55) K.box(0.025, 0.03, w, 0xd9d6ce, [d / 2 + 0.012, y, 0], null, f);   // clapboard shadow lines
  if (lod) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => K.box(0.16, h, 0.16, TRIM, [a * (d / 2 - 0.05), base + h / 2, b * (w / 2 - 0.05)], null, f));
  if (lod) { K.box(0.22, 0.28, w + 0.2, TRIM, [d / 2 + 0.02, top - 0.14, 0], null, f); K.box(0.22, 0.28, w + 0.2, TRIM, [-d / 2 - 0.02, top - 0.14, 0], null, f); }
  K.add(ext([[-d / 2 - 0.45, 0], [d / 2 + 0.45, 0], [0, rise]], w + 0.5), roofC, [0, top, 0], null, null, f);
  K.box(0.24, 0.16, w + 0.55, roofC - 0x101010, [0, top + rise + 0.03, 0], null, f);
  const a = Math.atan2(rise, d / 2 + 0.45) / D2R, bl = Math.hypot(rise, d / 2 + 0.45);   // white barge boards on both gables
  if (lod) [1, -1].forEach(s => [1, -1].forEach(e => K.box(bl, 0.2, 0.06, TRIM, [s * (d / 4 + 0.225), top + rise / 2, e * (w / 2 + 0.27)], [0, 0, -s * a], f)));
  K.box(0.7, 1.5, 0.7, r() < 0.5 ? 0xe9e6e0 : 0x8a4a3a, [-d * 0.12, top + rise * 0.8 + 0.4, (r() - 0.5) * w * 0.5], null, f);   // chimney
  const n = Math.max(2, Math.floor(w / 2.25)), di = o.door != null ? o.door : (r() * n) | 0, rows = two ? [base + 0.85, base + 3.45] : [base + 0.85];
  for (let i = 0; i < n; i++) { const z = -w / 2 + (i + 0.5) * w / n;
    rows.forEach((y, k) => { if (k === 0 && i === di) return; if (lod) windowX(K, f, d / 2, y, z, 0.86, 1.3, o.near); else K.box(0.1, 1.3, 0.86, 0x2a3640, [d / 2 + 0.02, y + 0.65, z], null, f); });
    if (lod === 2) windowX(K, f.clone().multiply(K.frame(0, 0, 0, 180)), d / 2, rows[0], -z, 0.86, 1.25, false); }
  const dz = -w / 2 + (di + 0.5) * w / n, dc = DOORS[(r() * DOORS.length) | 0];   // door, transom, granite step
  K.box(0.09, 2.0, 0.9, dc, [d / 2 + 0.05, base + 1.0, dz], null, f);
  if (lod) { K.box(0.12, 2.15, 1.05, TRIM, [d / 2 + 0.03, base + 1.08, dz], null, f); K.box(0.04, 0.32, 0.8, 0x22303a, [d / 2 + 0.1, base + 2.3, dz], null, f); K.box(0.7, 0.22, 1.3, 0x9a978f, [d / 2 + 0.35, base - 0.1, dz], null, f); }
  if (o.near) [0, 1].forEach(k => { const i = (di + 1 + k) % n; if (i === di) return; const z = -w / 2 + (i + 0.5) * w / n;   // flower boxes
    K.box(0.3, 0.22, 1.0, 0x6a4a2e, [d / 2 + 0.2, rows[0] - 0.2, z], null, f); K.box(0.26, 0.1, 0.96, 0x3f6e33, [d / 2 + 0.22, rows[0] - 0.05, z], null, f);
    for (let j = 0; j < 4; j++) K.box(0.16, 0.16, 0.16, [0xd2384a, 0xe58fb0, 0xffffff, 0xf2c14e][(j + i) % 4], [d / 2 + 0.25, rows[0] + 0.04, z - 0.36 + j * 0.24], [0, 45, 0], f); });
  if (lod && (!two || o.arch)) { const ax = d / 2 - 1.0, R = Math.min(1.3, w * 0.16), sg = lod === 2 ? 12 : 7;   // "Stavanger arch" wall dormer
    K.box(2.0, 1.1, R * 2, wall, [ax, top + 0.55, 0], null, f); K.add(new T.CylinderGeometry(R, R, 2.0, sg, 1, false, 0, Math.PI), wall, [ax, top + 1.1, 0], [0, 0, 90], null, f);
    K.add(new T.CylinderGeometry(R + 0.12, R + 0.12, 2.1, sg, 1, true, 0, Math.PI), roofC, [ax - 0.1, top + 1.1, 0], [0, 0, 90], null, f);
    windowX(K, f, d / 2, top + 0.1, 0, 0.8, 1.15, o.near); if (lod === 2) K.add(new T.CylinderGeometry(0.42, 0.42, 0.06, 8, 1, false, 0, Math.PI), TRIM, [d / 2 + 0.03, top + 1.42, 0], [0, 0, 90], null, f); }
  if (lod) windowZ(K, f, w / 2, top + 0.35, 0, 0.7, 0.9); if (lod) windowZ(K, f.clone().multiply(K.frame(0, 0, 0, 180)), w / 2, top + 0.35, 0, 0.7, 0.9);   // gable-end loft windows
  if (o.fence) { const fx = d / 2 + 1.6; for (let z = -w / 2; z <= w / 2; z += 0.3) { if (Math.abs(z - dz) < 0.6) continue; K.box(0.05, 0.95, 0.08, TRIM, [fx, fy + 0.48, z], null, f); }
    K.box(0.05, 0.07, w, TRIM, [fx, fy + 0.75, 0], null, f); K.box(0.05, 0.07, w, TRIM, [fx, fy + 0.3, 0], null, f);
    K.box(0.06, 0.9, 1.0, TRIM, [fx - 0.25, fy + 0.5, dz + 0.2], [0, 35, 0], f);   // picket gate, ajar
    for (let j = 0; j < 3; j++) K.ico(0.45, [0x3f6e33, 0x4f7f3a][j % 2], [fx - 0.6, fy + 0.4, -w / 2 + 1 + j * (w - 2) / 2], [1, 0.8, 1], null, f);
    K.ico(0.13, 0xd2384a, [fx - 0.45, fy + 0.8, -w / 2 + 1.2], null, null, f); }
  SOLID.push([o.x - d / 2, o.x + d / 2, o.z - w / 2, o.z + w / 2]);
}
// sjøhus: sea warehouse, gable facing the water (local +x), ridge along x
function seaHouse(K, o) {
  const f = K.frame(o.x, 0, o.z, o.face > 0 ? 0 : 180), d = o.d, w = o.w, h = o.h, c = o.c, rise = w * 0.42, roofC = o.roof;
  K.box(d + 0.3, 1.0, w + 0.3, 0x7d7a73, [0, 0.0, 0], null, f); K.box(d, h, w, c, [0, 0.5 + h / 2, 0], null, f);
  const tr = o.trim || TRIM; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => K.box(0.2, h, 0.2, tr, [a * (d / 2 - 0.05), 0.5 + h / 2, b * (w / 2 - 0.05)], null, f));
  if (o.near) for (let y = 1.0; y < h; y += 0.6) { K.box(0.025, 0.03, w, dk(c, 0.84), [d / 2 + 0.012, 0.5 + y, 0], null, f); }
  K.add(ext([[-w / 2 - 0.35, 0], [w / 2 + 0.35, 0], [0, rise]], d + 0.6), roofC, [0, 0.5 + h, 0], [0, 90, 0], null, f);
  const a = Math.atan2(rise, w / 2 + 0.35) / D2R, bl = Math.hypot(rise, w / 2 + 0.35);
  [1, -1].forEach(s => K.box(0.06, 0.24, bl, tr, [d / 2 + 0.32, 0.5 + h + rise / 2, s * (w / 4 + 0.17)], [s * a, 0, 0], f));
  const fl = Math.max(2, Math.round(h / 2.8)), fh = h / fl;
  for (let k = 0; k < fl; k++) { const y = 0.5 + k * fh;   // stacked loading doors in the middle, windows either side
    K.box(0.08, fh * 0.72, 1.7, tr, [d / 2 + 0.03, y + fh * 0.42, 0], null, f); K.box(0.06, fh * 0.64, 1.5, o.door || 0x3d3027, [d / 2 + 0.07, y + fh * 0.42, 0], null, f);
    K.box(0.06, fh * 0.64, 0.04, tr, [d / 2 + 0.1, y + fh * 0.42, 0], null, f);
    [-1, 1].forEach(s => { const wh = Math.min(1.3, fh * 0.5); if (o.near) windowX(K, f, d / 2, y + fh * 0.3, s * w * 0.3, 0.8, wh, true); else K.box(0.1, wh, 0.8, 0x2a3640, [d / 2 + 0.02, y + fh * 0.3 + wh / 2, s * w * 0.3], null, f); }); }
  K.box(0.8, 0.8, 1.0, tr, [d / 2 + 0.05, 0.5 + h + rise * 0.35, 0], null, f); K.box(0.04, 0.5, 0.6, 0x22303a, [d / 2 + 0.46, 0.5 + h + rise * 0.35, 0], null, f);   // loft hatch
  K.box(1.8, 0.24, 0.24, 0x4a3a2c, [d / 2 + 0.8, 0.5 + h + rise * 0.62, 0], null, f); K.cyl(0.02, 0.02, 1.4, 0x222222, [d / 2 + 1.6, 0.5 + h + rise * 0.62 - 0.7, 0], 4, null, f);   // hoist beam + rope
  if (o.near) for (let i = 0; i < Math.floor(d / 3); i++) { const x = -d / 2 + (i + 0.6) * 3; [1, -1].forEach(s => windowZ(K, s > 0 ? f : f.clone().multiply(K.frame(0, 0, 0, 180)), w / 2, 0.5 + fh + 0.6, s * x, 0.8, 1.1)); }
  SOLID.push([o.x - d / 2, o.x + d / 2, o.z - w / 2, o.z + w / 2]);
}
function dk(c, k) { return new T.Color(c).multiplyScalar(k).getHex(); }
function cleat(K, x, z, y) { K.cyl(0.13, 0.17, 0.5, 0x1d1f22, [x, (y || 0) + 0.25, z], 6); K.box(0.34, 0.09, 0.12, 0x1d1f22, [x, (y || 0) + 0.52, z]); }
function flagNO(K, f, w) {   // Norwegian flag in local x/y plane (hoist at x=0), red with a white-bordered blue Nordic cross
  const h = w * 16 / 22, u = w / 22; K.box(w, h, 0.02, 0xba0c2f, [w / 2, 0, 0], null, f);
  K.box(w, 4 * u, 0.03, 0xffffff, [w / 2, 0, 0], null, f); K.box(4 * u, h, 0.03, 0xffffff, [8 * u, 0, 0], null, f);
  K.box(w, 2 * u, 0.04, 0x00205b, [w / 2, 0, 0], null, f); K.box(2 * u, h, 0.04, 0x00205b, [8 * u, 0, 0], null, f); }
function flagpole(K, x, y, z, ht, ry) { K.cyl(0.06, 0.09, ht, 0xf4f4f4, [x, y + ht / 2, z], 6); K.sph(0.11, 0xd4af37, [x, y + ht + 0.08, z], null, 6); flagNO(K, K.frame(x, y + ht - 0.9, z, ry || 0), 2.2); }

/* ---------------- boats ---------------- */
// sailboat in frame f (bow +z, waterline y=0). o: {L, hull, deck, sail:'furled'|'up', masts, cover, Ks (sail kit), heel}
function sailboat(K, f, o) {
  const L = o.L, B = L * 0.33, fb = L * 0.1, r = rng(o.seed || 1), hull = o.hull || 0xf7f7f5, deck = o.deck || 0xb9895a;
  const out = [[-B * 0.42, -L / 2], [-B * 0.5, -L * 0.15], [-B * 0.44, L * 0.15], [-B * 0.24, L * 0.38], [0, L / 2], [B * 0.24, L * 0.38], [B * 0.44, L * 0.15], [B * 0.5, -L * 0.15], [B * 0.42, -L / 2]];
  const sh = (sc, dy) => ext(out.map(([x, z]) => [x * sc, -z * sc]), dy);
  K.add(sh(1, fb + 0.35), hull, [0, (fb + 0.35) / 2 - 0.35, 0], [-90, 0, 0], null, f);
  K.add(sh(0.82, 0.5), o.bottom || 0x23324a, [0, -0.5, 0], [-90, 0, 0], [1, 1, 1], f);   // antifouling (barely below the surface)
  K.add(sh(1.006, 0.1), o.stripe || 0x1f3a5f, [0, fb * 0.55, 0], [-90, 0, 0], null, f);   // cove stripe
  K.add(sh(0.95, 0.05), deck, [0, fb + 0.02, 0], [-90, 0, 0], null, f);
  K.box(B * 0.56, 0.55, L * 0.3, hull, [0, fb + 0.3, -L * 0.02], null, f); K.box(B * 0.58, 0.14, L * 0.24, 0x2a3640, [0, fb + 0.35, -L * 0.02], null, f);   // coachroof + ports
  K.box(B * 0.5, 0.06, L * 0.2, deck - 0x151515, [0, fb + 0.05, -L * 0.3], null, f);   // cockpit sole
  const ms = o.masts || 1, mz = L * 0.1, mh = L * 1.3;
  for (let m = 0; m < ms; m++) { const z = m ? -L * 0.25 : mz, H = m ? mh * 0.72 : mh;
    K.cyl(0.06 + L * 0.003, 0.08 + L * 0.004, H, o.mastC || 0xc9ced3, [0, fb + H / 2, z], 6, null, f);
    rod(K, f, [0, fb + 1.0, z], [0, fb + 1.0, z - L * 0.4], 0.05, o.mastC || 0xc9ced3, 5);   // boom
    rod(K, f, [0, fb + H * 0.6, z], [B * 0.42, fb, z - 0.2], 0.012, 0x9aa0a6); rod(K, f, [0, fb + H * 0.6, z], [-B * 0.42, fb, z - 0.2], 0.012, 0x9aa0a6);
    rod(K, f, [0, fb + H, z], [B * 0.44, fb, z - 0.4], 0.01, 0x9aa0a6); rod(K, f, [0, fb + H, z], [-B * 0.44, fb, z - 0.4], 0.01, 0x9aa0a6);
    K.box(B * 0.5, 0.04, 0.04, o.mastC || 0xc9ced3, [0, fb + H * 0.6, z], null, f);   // spreaders
    if (o.sail === 'up' && o.Ks) { tri(o.Ks, f, [0, fb + 1.1, z - 0.1], [0, fb + H - 0.2, z - 0.05], [0, fb + 1.1, z - L * 0.4], o.sailC || 0xfbfaf4);
      tri(o.Ks, f, [0, fb + 1.1, z - L * 0.4], [0, fb + H - 0.2, z - 0.05], [0, fb + 1.1, z - 0.1], o.sailC || 0xfbfaf4); }
    else rod(K, f, [0, fb + 1.12, z - 0.15], [0, fb + 1.12, z - L * 0.38], 0.16, o.cover || 0x1f3a5f, 7);   // sail cover on the boom
  }
  rod(K, f, [0, fb + mh, mz], [0, fb + 0.1, L / 2 - 0.1], 0.012, 0x9aa0a6);   // forestay
  rod(K, f, [0, fb + mh, mz], [0, fb + 0.1, -L / 2 + 0.1], 0.012, 0x9aa0a6);   // backstay
  if (o.sail === 'up' && o.Ks) { tri(o.Ks, f, [0, fb + mh * 0.82, mz + 0.05], [0, fb + 0.3, L / 2 - 0.3], [0, fb + 0.4, mz - L * 0.12], 0xf4f2ea);
    tri(o.Ks, f, [0, fb + 0.4, mz - L * 0.12], [0, fb + 0.3, L / 2 - 0.3], [0, fb + mh * 0.82, mz + 0.05], 0xf4f2ea); }
  else rod(K, f, [0, fb + mh * 0.8, mz + (L / 2 - mz) * 0.2], [0, fb + 0.6, L / 2 - 0.5], 0.08, 0xeeeeee, 6);   // furled genoa
  if (o.rails !== false) { [1, -1].forEach(s => { const pts = [[s * B * 0.44, -L * 0.45], [s * B * 0.5, -L * 0.15], [s * B * 0.44, L * 0.15], [s * B * 0.24, L * 0.36]];
    pts.forEach(([x, z]) => K.cyl(0.015, 0.015, 0.6, 0xd8dde2, [x, fb + 0.3, z], 4, null, f));
    for (let i = 0; i < pts.length - 1; i++) rod(K, f, [pts[i][0], fb + 0.6, pts[i][1]], [pts[i + 1][0], fb + 0.6, pts[i + 1][1]], 0.01, 0xd8dde2, 3); });
    rod(K, f, [-B * 0.24, fb + 0.6, L * 0.36], [B * 0.24, fb + 0.6, L * 0.36], 0.015, 0xd8dde2, 3); }
  if (o.fenders) [-0.25, 0.05, 0.3].forEach(t => K.cyl(0.11, 0.11, 0.5, 0xf2f2f2, [o.fenders * B * 0.51, fb * 0.4, t * L], 6, null, f));
}

/* ---------------- the scene ---------------- */
function build(g, el) {
  SOLID.length = 0; setupWalk();
  const sky = skyAndLight(T, g, 0x3f7cc4, 0xd3e0e8, 0x5e6b52, [80, 110, 70], 1.0);
  const K = kit(T), Kd = kit(T), Kg = kit(T), KL = kit(T), KB = kit(T), Ks = kit(T);
  const r = rng(1906);
  const mats = {cob: new T.MeshLambertMaterial({map: cobbleTex()}), flag: new T.MeshLambertMaterial({map: flagTex()}), wood: new T.MeshLambertMaterial({map: woodTex()})};
  const TC = tkit(mats.cob, 3.2), TF = tkit(mats.flag, 5), TW = tkit(mats.wood, 2.2);

  // --- water: one big plane with shader ripples + a sky/shore reflection map
  const env = envTex(), uni = {uTime: {value: 0}};
  const wm = new T.MeshPhongMaterial({color: 0x26576a, specular: 0x7f98a8, shininess: 60, envMap: env, reflectivity: 0.34, combine: T.MixOperation});
  wm.onBeforeCompile = sh => { sh.uniforms.uTime = uni.uTime;
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWPos;\nuniform float uTime;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 p = vWPos.xz; float t = uTime; vec2 q = vec2(0.0);
        q += vec2(cos(p.x * 0.31 + t * 0.9), cos(p.y * 0.27 - t * 0.8)) * 0.05;
        q += vec2(cos((p.x + p.y) * 0.83 + t * 1.6), cos((p.x - p.y) * 0.77 - t * 1.4)) * 0.035;
        q += vec2(cos(p.x * 2.1 - t * 2.4 + p.y * 0.6), cos(p.y * 1.9 + t * 2.1 - p.x * 0.4)) * 0.018;
        normal = normalize(normal + (viewMatrix * vec4(q.x, 0.0, q.y, 0.0)).xyz); }`); };
  // 3x3 tiles of 1600 m (one huge plane renders washed out on this renderer), centred on the harbour
  const wg = new T.PlaneGeometry(1600, 1600, 16, 16);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const w = new T.Mesh(wg, wm); w.rotation.x = -Math.PI / 2; w.position.set(i * 1600, WL, -300 + j * 1600); g.add(w); }

  // --- land: west hillside (vertex-coloured grass), east/south town paving, Sølyst
  const xsW = [-55, -67, -79, -85, -92, -100, -110, -116, -125, -132, -140, -145, -160, -175, -190, -230, -300, -450, -700];
  { const Kt = kit(T), gr = rng(3); for (let z = -300; z < 700; z += 20) for (let i = 0; i < xsW.length - 1; i++) { const xa = xsW[i], xb = xsW[i + 1], ya = gWest(xa), yb = gWest(xb), xm = (xa + xb) / 2, w = xa - xb;
      const ang = Math.atan2(ya - yb, w) / D2R, len = Math.hypot(w, yb - ya), c = xa > -79 ? 0x8f8c86 : [0x5c7a42, 0x56743f, 0x617f46, 0x4f6d3a][(gr() * 4) | 0];
      Kt.box(len, 0.3, 20.02, c, [xm, (ya + yb) / 2 - 0.15, z + 10], [0, 0, ang]); }
    const mt = Kt.build({jitter: 0.06}); g.add(mt); }
  TF.plane(-67, -55, -300, 60, 0.02); TF.plane(-79, -67, -300, 60, 0.02);   // Strandkaien quay + apron
  TC.plane(-85, -79, -300, 60, 0.03); TC.plane(-116, -110, -300, 60, 3.23); TC.plane(-145, -140, -300, 60, 6.43);   // Nedre & Øvre Strandgate, upper lane
  const ALLEYS = [-200, -120, -40, 40];
  ALLEYS.forEach(z => TC.strip([-79, -85, -92, -100, -110, -116, -125, -132, -140, -145, -150], z - 2, z + 2, 1, (x) => gWest(x) + 0.04));
  TC.strip([-79, -85, -92, -100, -110], -47, -33, 2, (x) => gWest(x) + 0.05);   // Utsikten viewpoint plaza
  [[-99, -45, 90], [-99, -35, 90]].forEach(([x, z, ry]) => { const f = K.frame(x, gWest(x), z, ry); K.box(1.8, 0.08, 0.5, 0x8a6a48, [0, 0.45, 0], null, f); K.box(1.8, 0.5, 0.06, 0x8a6a48, [0, 0.75, -0.25], null, f); [-0.8, 0.8].forEach(a => K.box(0.08, 0.45, 0.45, 0x1d1f22, [a, 0.22, 0], null, f)); });
  treeD(K, -104, gWest(-104), -46, 1.0, 0x5a8a3c); treeD(K, -92, gWest(-92), -34, 0.9, 0x4d7a3a);
  TF.plane(55, 88, -330, 70, 0); TF.plane(-55, 88, 60, 128, 0);   // Skagenkaien quay + street, Torget
  { const Kc = kit(T); Kc.box(612, 0.3, 1030, 0x85837d, [394, -0.13, 185]); Kc.box(33, 0.3, 572, 0x85837d, [71.5, -0.13, 414]); Kc.box(110, 0.3, 572, 0x85837d, [0, -0.13, 414]); g.add(Kc.build({jitter: 0.03})); }
  { const Kt = kit(T); Kt.box(640, 0.3, 170, 0x5c7a42, [380, -0.15, -475]); Kt.box(90, 0.32, 170, 0x55585a, [105, -0.13, -475]); Kt.box(110, 0.31, 90, 0x5c7a42, [150, -0.12, 160]); g.add(Kt.build({jitter: 0.05})); }
  // quay walls (granite blocks) with a lighter coping, along every water edge
  const qwall = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0; K.box(w, 2.6, d, 0x77746d, [(x0 + x1) / 2, -1.3, (z0 + z1) / 2]);
    const cw = w > d ? w : 0.6, cd = w > d ? 0.6 : d; K.box(cw + 0.1, 0.3, cd + 0.1, 0xb4b0a6, [(x0 + x1) / 2, -0.12, (z0 + z1) / 2]); };
  qwall(-56, -55, -300, 60); qwall(-700, -55, -301, -300); qwall(55, 56, -330, 60); qwall(55, 700, -331, -330); qwall(-55, 55, 60, 61);
  qwall(60, 61, -560, -390); qwall(60, 700, -391, -390); qwall(60, 700, -561, -560);
  for (let z = -295; z < 60; z += 9) { cleat(K, -56.4, z); } for (let z = -325; z < 60; z += 9) cleat(K, 56.4, z);
  for (let z = -290; z < 58; z += 6) { K.box(0.25, 2.2, 0.4, 0x2e2a26, [-55.1, -0.9, z]); K.box(0.25, 2.2, 0.4, 0x2e2a26, [55.1, -0.9, z + 3]); }   // rubbing timbers

  // --- Gamle Stavanger: five rows of white wooden cottages between the lanes, broken by the cross alleys (smau)
  const inAlley = (z0, z1, wide) => ALLEYS.some(a => { const h = wide && a === -40 ? 7 : 2.6; return z1 > a - h && z0 < a + h; });
  const rows = [{x0: -94, x1: -86, face: 1, fy: 0, near: 1}, {x0: -109, x1: -101, face: -1, fy: 3.2, near: 1}, {x0: -125, x1: -117, face: 1, fy: 3.2, near: 1, fence: 1},
    {x0: -139, x1: -131, face: -1, fy: 6.4, near: 0}, {x0: -154, x1: -146, face: 1, fy: 6.4, near: 0, fence: 1}];
  let seed = 11;
  rows.forEach((R, ri) => { let z = -262 + ri * 2.5; while (z < 52) { const w = 7 + r() * 4.5; if (inAlley(z, z + w, ri < 2)) { z += 1.2; continue; }
      if (z + w > 56) break; const d = (R.x1 - R.x0) - (R.fence ? 1.8 : 0) - r() * 0.6, xf = R.face > 0 ? R.x1 - (R.fence ? 1.8 : 0) : R.x0, x = xf - R.face * d / 2;
      const near = R.near && z > -105 && z < 50; const gy = Math.min(gWest(x - d / 2), gWest(x + d / 2));
      cottage(K, {x, z: z + w / 2, d, w, fy: R.fy, gy, face: R.face, two: r() < 0.55, arch: r() < 0.35, seed: seed++, near, fence: R.fence && near && r() < 0.7});
      z += w + 0.9 + r() * 1.6; } });
  // gardens, fruit trees and roses on the slopes between the rows; spruce and birch on the hill above
  for (let i = 0; i < 260; i++) { const x = -96 - r() * 4 + (r() < 0.5 ? 0 : -30), z = -280 + r() * 330; if (inAlley(z - 1, z + 1)) continue;
    const xx = [-97, -128, -159][(r() * 3) | 0] + (r() - 0.5) * 3; if (xx > -110 && inAlley(z - 1, z + 1, true)) continue; if (r() < 0.25) treeD(K, xx, gWest(xx), z, 0.6 + r() * 0.4, [0x4d7a3a, 0x5a8a3c, 0x6a8f3a][i % 3]);
    else { K.ico(0.6 + r() * 0.5, [0x3f6e33, 0x4f7f3a, 0x5d8a40][i % 3], [xx, gWest(xx) + 0.4, z], [1, 0.75, 1]); if (r() < 0.4) K.ico(0.14, [0xd2384a, 0xe58fb0, 0xffffff][i % 3], [xx + 0.3, gWest(xx) + 0.85, z]); } }
  for (let i = 0; i < 160; i++) { const x = -165 - r() * 160, z = -290 + r() * 560, y = gWest(x); if (r() < 0.45) spruce(K, x, y, z, 1.2 + r() * 1.2); else if (r() < 0.5) birch(K, x, y, z, 1 + r() * 0.8); else treeD(K, x, y, z, 1 + r(), 0x4f7a3a); }
  for (let i = 0; i < 40; i++) { const x = -165 - r() * 140, z = -280 + r() * 330; cottage(K, {x, z, d: 8, w: 9 + r() * 3, fy: gWest(x), gy: gWest(x + 4), face: 1, two: r() < 0.6, seed: seed++, lod: 0}); }
  // street lanterns along the lanes and the quay, street signs
  for (let z = -280; z < 56; z += 18) { lantern(K, KL, -79.6, 0, z); lantern(K, KL, -110.4, 3.2, z + 9); lantern(K, KL, -140.4, 6.4, z); }
  for (let z = -290; z < 56; z += 24) lantern(K, KL, -57.6, 0, z + 6);
  for (let z = -320; z < 56; z += 24) lantern(K, KL, 57.6, 0, z + 6);

  // --- sjøhus rows: Strandkaien (west, white & ochre) and Skagenkaien (east, colourful)
  const WPAL = [0xf2efe8, 0xd9a441, 0xf2efe8, 0xb38b5d, 0xeee8da, 0xcf9a3f], EPAL = [0xa3322a, 0xd8a03a, 0xf2efe8, 0xe7c35a, 0x9cb89a, 0x8f3a2c, 0x9bb9cf, 0xf2efe8, 0xc4552f];
  { let z = -290, i = 0; while (z < 56) { const w = 9 + r() * 3.5; if (inAlley(z, z + w, true)) { z += 1.5; continue; } if (z + w > 58) break;
      seaHouse(K, {x: -73, z: z + w / 2, d: 12, w, h: 8 + r() * 4, c: WPAL[i % WPAL.length], roof: ROOFS[(r() * 3) | 0], face: 1, near: z > -100 && z < 40, door: [0x3d3027, 0x2f4f3f, 0x7a2a26][i % 3]}); z += w + 0.4 + (r() < 0.25 ? 3 : 0); i++; } }
  { let z = -325, i = 0; while (z < 56) { const w = 9 + r() * 3.5; if (z + w > 58) break;
      seaHouse(K, {x: 74, z: z + w / 2, d: 13, w, h: 9 + r() * 5, c: EPAL[i % EPAL.length], roof: ROOFS[(r() * ROOFS.length) | 0], face: -1, near: z > -150, near: z > -110 && z < 40, trim: EPAL[i % EPAL.length] === 0xf2efe8 ? 0xeeeeee : TRIM,
        door: [0x2f2622, 0x3a4f3f, 0xf2efe8][i % 3]}); z += w + 0.35; i++; } }
  // east town behind Skagenkaien
  for (let z = -325; z < 50; z += 22) { const h = 11 + r() * 7, c = [0xe9e3d6, 0xf3efe6, 0xd8cdb8, 0xc9b9a0, 0xe2d6c0][(r() * 5) | 0], x0 = 90 + r() * 4, d = 26;
    K.box(d, h, 20, c, [x0 + d / 2, h / 2, z + 10]); K.add(ext([[-10.4, 0], [10.4, 0], [0, 5]], d + 0.4), ROOFS[(r() * ROOFS.length) | 0], [x0 + d / 2, h, z + 10], [0, 90, 0]);
    for (let y = 2; y < h - 1; y += 3) K.box(0.1, 1.4, 18, 0x34424c, [x0 - 0.02, y + 0.7, z + 10]);
    SOLID.push([x0, x0 + d, z, z + 20]); }
  for (let i = 0; i < 70; i++) { const x = 130 + r() * 300, z = -320 + r() * 580; if ((x < 210 && z > 100 && z < 210) || (Math.abs(x - 150) < 22 && z < -295)) continue; const h = 9 + r() * 14, w = 14 + r() * 14; K.box(w, h, w, [0xe9e3d6, 0xd8cdb8, 0xc9b9a0, 0xf3efe6][i % 4], [x, h / 2, z]);
    K.add(ext([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.35]], w + 0.4), ROOFS[i % ROOFS.length], [x, h, z]); for (let y = 2.5; y < h - 1; y += 3) K.box(w + 0.06, 1.2, w * 0.8, 0x34424c, [x, y + 0.6, z]); SOLID.push([x - w / 2, x + w / 2, z - w / 2, z + w / 2]); }
  // south: Torget square + town, Kielland statue, timber jetty
  for (let i = 0; i < 26; i++) { const x = -40 + r() * 170, z = 140 + r() * 120; if (x > 90 && z < 215) continue; const h = 9 + r() * 10, w = 14 + r() * 10;
    K.box(w, h, w * 0.9, [0xe9e3d6, 0xf3efe6, 0xd8cdb8][i % 3], [x, h / 2 + (x < -55 ? gWest(x) * 0 : 0), z]); K.add(ext([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.32]], w * 0.9 + 0.4), ROOFS[i % ROOFS.length], [x, h, z]);
    for (let y = 2.5; y < h - 1; y += 3) K.box(w * 0.8, 1.2, w * 0.9 + 0.06, 0x34424c, [x, y + 0.6, z]); SOLID.push([x - w / 2, x + w / 2, z - w * 0.45, z + w * 0.45]); }
  K.box(2.2, 2.6, 2.2, 0x8f8b84, [0, 1.3, 98]); K.box(2.6, 0.4, 2.6, 0x77736c, [0, 0.2, 98]); SOLID.push([-1.3, 1.3, 96.7, 99.3]);
  person(K, K.frame(0, 2.6, 98, 180), {skin: 0x6f7a72, hair: 0x5f6a62, hairStyle: 'short', top: 0x5f6a62, bottom: 0x5f6a62, shoes: 0x5f6a62, male: true, h: 2.3});   // bronze statue
  for (let x = -40; x <= 40; x += 16) { treeD(K, x, 0, 118, 1.1); K.box(1.8, 0.45, 0.5, 0x6a4a2e, [x + 4, 0.45, 112]); }
  TW.box(8, 0.3, 22, 0, -0.15, 49.5); for (let z = 39.5; z <= 59; z += 3.5) { K.cyl(0.18, 0.18, 2.4, 0x4a3a2c, [-3.8, -1.3, z], 6); K.cyl(0.18, 0.18, 2.4, 0x4a3a2c, [3.8, -1.3, z], 6); } cleat(K, -3.4, 39.2); cleat(K, 3.4, 39.2); cleat(K, 3.4, 48);

  // --- Stavanger Domkirke (artistic simplification): Romanesque nave, Gothic east choir between two slender pyramid towers, west tower
  { const cx = 150, cz = 160, SC2 = 0x8f8b84, RC = 0x4b4f52;
    K.box(40, 12, 16, SC2, [cx, 6, cz]); K.box(40, 7, 24, SC2 - 0x080808, [cx, 3.5, cz]); K.add(ext([[-8.6, 0], [8.6, 0], [0, 8]], 40.6), RC, [cx, 12, cz], [0, 90, 0]);
    K.add(ext([[-12.6, 0], [12.6, 0], [0, 3.4]], 40.4), RC, [cx, 7, cz], [0, 90, 0]);
    K.box(18, 16, 13, SC2 + 0x040404, [cx + 29, 8, cz]); K.add(ext([[-7.1, 0], [7.1, 0], [0, 9]], 18.4), RC, [cx + 29, 16, cz], [0, 90, 0]);
    [-1, 1].forEach(s => { K.box(2.6, 24, 2.6, SC2, [cx + 38.5, 12, cz + s * 6.6]); K.cone(1.9, 8, RC, [cx + 38.5, 28, cz + s * 6.6], 4, [0, 45, 0]); });
    K.box(9, 26, 9, SC2, [cx - 24, 13, cz]); K.cone(6.6, 14, RC, [cx - 24, 33, cz], 4, [0, 45, 0]);
    for (let i = 0; i < 8; i++) { const x = cx - 16 + i * 4.4; [-1, 1].forEach(s => { K.box(1.3, 3.6, 0.1, 0x2a333a, [x, 9, cz + s * 8.05]); K.cone(0.65, 0.9, 0x2a333a, [x, 11.2, cz + s * 8.05], 4, [0, 45, 0]); }); }
    K.box(0.1, 9, 3.6, 0x2a333a, [cx + 38.05, 8, cz]); K.cone(1.8, 2.6, 0x2a333a, [cx + 38.05, 13.8, cz], 4, [0, 45, 0]);   // great east window
    if (window.FP_SG && T === window.THREE) { const C = FP_SG.collect();   // Dec 5 2026: leaded stained glass (shared FP_SG textures) over the dark window recesses
      for (let i = 0; i < 8; i++) { const x = cx - 16 + i * 4.4; [-1, 1].forEach(s => C.add('l' + ((i + (s > 0 ? 1 : 3)) % 4), FP_SG.arch(1.2, 4.3, 'pointed'), x, 7.25, cz + s * 8.12, 0, s > 0 ? 0 : Math.PI, 0)); }
      [[-1.15, 9.2, 'l0'], [0, 10.3, 'l2'], [1.15, 9.2, 'l3']].forEach(([dz, h, k]) => C.add(k, FP_SG.arch(1.05, h, 'pointed'), cx + 38.12, 3.6, cz + dz, 0, Math.PI / 2, 0));
      g.add(C.build('stavanger-domkirke-glass')); }
    K.box(0.1, 5.5, 3, 0x3a2e24, [cx - 28.55, 2.75, cz]); SOLID.push([cx - 29, cx + 40, cz - 12, cz + 12]);
    for (let i = 0; i < 14; i++) treeD(K, cx - 40 + r() * 90, 0, cz + (r() < 0.5 ? -26 : 26) + (r() - 0.5) * 8, 1.2 + r() * 0.5); }

  // --- Strandkaien guest pontoon + moored boats in Vågen, a classic wooden ketch on Skagenkaien
  TW.box(4, 0.4, 190, -51.5, PD - 0.2, -155); [-200, -110].forEach(z => { const g2 = new T.BoxGeometry(2.4, 0.15, 2); const m = new T.Matrix4().compose(new T.Vector3(-54.4, PD / 2 + 0.2, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -0.33)), new T.Vector3(1, 1, 1)); TW.add(g2, m); });
  for (let z = -245; z < -64; z += 6) { K.box(0.5, 0.6, 0.5, 0x2a2a2a, [-49.3, PD - 0.45, z]); cleat(K, -49.8, z, PD - 0.05); }
  { let z = -240; while (z < -70) { const L = 9 + r() * 4; sailboat(KB, KB.frame(-46.3, WL, z + L / 2, 0), {L, seed: z | 0, fenders: -1, cover: [0x1f3a5f, 0x2a5a8a, 0x7a2a26, 0x2f4f3f][(r() * 4) | 0], hull: r() < 0.8 ? 0xf7f7f5 : 0x1d2a3a});
      rod(K, null, [-49.6, PD + 0.3, z + 0.5], [-46.3, WL + 1, z + 1.2], 0.025, 0xe8e2d0); z += L + 1.5 + r() * 2; } }
  sailboat(KB, KB.frame(50.3, WL, -150, 180), {L: 24, seed: 7, masts: 2, hull: 0x2a2a2a, deck: 0xc19a6b, stripe: 0xd4af37, mastC: 0xb08a5c, cover: 0xd8cfb8, fenders: -1, rails: false});
  rod(K, null, [55.6, 0.3, -160], [51.5 + 3.5, WL + 2.2, -158], 0.04, 0xe8e2d0); rod(K, null, [55.6, 0.3, -140], [51.5 + 3.5, WL + 2.2, -142], 0.04, 0xe8e2d0);
  K.box(5, 0.15, 1.2, 0x6a5a48, [53.4, 0.75, -150], [0, 0, 8]);   // gangplank to the ketch

  // --- Sølyst: Stavanger Seilforening marina, piers A-E, clubhouse, crane, dinghy park, footbridge across the sound
  PONT.forEach((zc, pi) => { TW.box(94, 0.4, 2.4, 5, PD - 0.2, zc);
    const gm = new T.BoxGeometry(8.4, 0.15, 2.0), m = new T.Matrix4().compose(new T.Vector3(56.1, PD / 2 - 0.05, zc), new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.atan2(-PD, 8.4))), new T.Vector3(1, 1, 1)); TW.add(gm, m);
    [-1, 1].forEach(s => { rod(K, null, [52, PD + 0.9, zc + s * 1.0], [60, 0.9, zc + s * 1.0], 0.03, 0xc9ced3); });
    for (let x = -38; x <= 50; x += 9) { TW.box(0.9, 0.3, 8, x, PD - 0.15, zc + 5.2); TW.box(0.9, 0.3, 8, x, PD - 0.15, zc - 5.2); cleat(K, x, zc + 9.0, PD); cleat(K, x, zc - 9.0, PD); }
    for (let x = -40; x <= 50; x += 18) K.cyl(0.25, 0.25, 3.5, 0x2e2e2e, [x, PD - 0.4, zc + 1.4], 8);
    label(g, ['A', 'B', 'C', 'D', 'E'][pi] + '-brygga\n' + ['A', 'B', 'C', 'D', 'E'][pi] + ' pier', [59, 2.6, zc + 1.6], 90, 1.6, {});
    K.cyl(0.05, 0.05, 2.4, 0x1d1f22, [59, 1.2, zc + 1.6], 5);
    for (let x = -36; x <= 50; x += 9) [-1, 1].forEach(s => { if (r() < 0.42) return; const L = 8 + r() * 3.5, bx = x + 4.5, bz = zc + s * (1.3 + L / 2 + 0.3);
        if (bx > 52) return; sailboat(KB, KB.frame(bx, WL, bz, s > 0 ? 180 : 0), {L, seed: (bx * 13 + bz) | 0, fenders: r() < 0.5 ? 1 : -1, cover: [0x1f3a5f, 0x2a5a8a, 0x7a2a26, 0x2f4f3f, 0x6b7680][(r() * 5) | 0],
          hull: r() < 0.85 ? 0xf7f7f5 : [0x1d2a3a, 0x8a1f1f, 0x2f4f6a][(r() * 3) | 0], rails: Math.abs(zc + 465) < 40 && bx > 0});
        rod(K, null, [x + 0.45, PD + 0.3, zc + s * 1.4], [bx, WL + 1.0, zc + s * (1.4 + 0.5)], 0.02, 0xe8e2d0); }); });
  // clubhouse: timber and glass, mono-pitch roof rising toward the water, deck on the harbour side
  { const x0 = 80, x1 = 96, z0 = -482, z1 = -450, Hw = 6.2, He = 4.3, TIM = 0x6e4f36, LAR = 0xb68a58;
    TW.box(18, 0.25, 36, 71, 0.12, -466);   // harbour deck
    for (let z = z0 - 2; z <= z1 + 2; z += 2) { if (Math.abs(z + 465) < 2.5) continue; K.box(0.06, 1.0, 0.06, 0x3a3a3a, [62.2, 0.75, z]); } K.box(0.08, 0.06, 15.5, 0x3a3a3a, [62.2, 1.25, -476]); K.box(0.08, 0.06, 15.5, 0x3a3a3a, [62.2, 1.25, -455]);
    TW.box(16, 0.2, 32, 88, 0.1, -466);   // interior floor (oak)
    K.box(16.4, 0.4, 32.4, 0x6b6862, [88, -0.12, -466]);
    // east (land) wall with door, north & south walls in vertical timber boards
    const vb = (x, z, len, h, alongZ, c) => { for (let t = 0; t < len; t += 0.3) K.box(alongZ ? 0.18 : 0.28, h, alongZ ? 0.28 : 0.18, (t / 0.3) % 2 < 1 ? c : c + 0x0a0806, alongZ ? [x, h / 2 + 0.2, z + t + 0.15] : [x + t + 0.15, h / 2 + 0.2, z]); };
    vb(x1, z0, 15, He, true, TIM); vb(x1, z0 + 17, 15, He, true, TIM); K.box(0.3, He - 2.4, 2, TIM, [x1, 2.6 + (He - 2.4) / 2, z0 + 16]);
    for (let t = 0; t < 16; t += 0.3) { const x = x0 + t, h = Hw + (He - Hw) * (t / 16); K.box(0.28, h, 0.18, ((t / 0.3) | 0) % 2 ? TIM : TIM + 0x0a0806, [x + 0.15, h / 2 + 0.2, z0]); K.box(0.28, h, 0.18, ((t / 0.3) | 0) % 2 ? TIM : TIM + 0x0a0806, [x + 0.15, h / 2 + 0.2, z1]); }
    // west glass facade with larch mullions and a pair of glass doors
    for (let z = z0; z <= z1 + 0.01; z += 2.0) if (Math.abs(z + 466) > 0.5) K.box(0.22, Hw, 0.22, LAR, [x0, Hw / 2 + 0.2, z]); K.box(0.26, 0.26, 32.2, LAR, [x0, 2.9, -466]); K.box(0.26, 0.3, 32.2, LAR, [x0, Hw + 0.1, -466]);
    Kg.box(0.05, Hw, 14, 0xbfdcea, [x0, Hw / 2 + 0.2, -475]); Kg.box(0.05, Hw, 14, 0xbfdcea, [x0, Hw / 2 + 0.2, -457]); Kg.box(0.05, Hw - 2.9, 4, 0xbfdcea, [x0, 2.9 + (Hw - 2.9) / 2 + 0.2, -466]);
    K.box(0.24, 2.75, 0.14, 0x2a2a2a, [x0, 1.57, -464.1]); K.box(0.24, 2.75, 0.14, 0x2a2a2a, [x0, 1.57, -467.9]);
    // roof: mono-pitch slab with deep overhang toward the water
    const ra = Math.atan2(Hw - He, 16); K.box(21, 0.35, 35, 0x2f2b28, [x0 + 7.4, (Hw + He) / 2 + 0.45, -466], [0, 0, -ra / D2R]); K.box(21.1, 0.12, 35.1, 0xd2b48c, [x0 + 7.4, (Hw + He) / 2 + 0.24, -466], [0, 0, -ra / D2R]);
    label(g, 'Stavanger Seilforening\nStavanger Sailing Club · stiftet 1906', [x0 - 0.2, Hw + 0.95, -466], -90, 9, {bg: '#10283a'});
    label(g, 'Alexander L. Kielland (1849\u20131906)\nforfatter \u00B7 author', [0, 2.0, 99.35], 0, 2.0); label(g, 'Klubbhus · Clubhouse', [x1 + 0.2, He - 0.4, z0 + 16], 90, 3.2, {});
    SOLID.push([x0 - 0.15, x0 + 0.15, z0, -468], [x0 - 0.15, x0 + 0.15, -464, z1], [x1 - 0.2, x1 + 0.2, z0, z0 + 15], [x1 - 0.2, x1 + 0.2, z0 + 17, z1], [x0, x1, z0 - 0.15, z0 + 0.15], [x0, x1, z1 - 0.15, z1 + 0.15]);
    // interior: trophy cabinet, nautical chart wall, model yacht, tables, Skipperstue coffee corner, half-models, club history
    K.box(1.2, 2.6, 7, 0x5a3e2a, [x1 - 0.9, 1.5, -470]); Kg.box(0.04, 2.3, 6.6, 0xd6eef5, [x1 - 1.52, 1.5, -470]);
    for (let s = 0; s < 3; s++) { K.box(1.0, 0.05, 6.6, 0xeee8da, [x1 - 0.9, 0.7 + s * 0.75, -470]); for (let k = 0; k < 6; k++) { const z = -473 + k * 1.1 + (s % 2) * 0.3, gc = k % 3 === 1 ? 0xc0c0c8 : 0xd4af37;
        K.cyl(0.06, 0.09, 0.08, 0x2a2a2a, [x1 - 0.9, 0.77 + s * 0.75, z], 6); K.cyl(0.025, 0.025, 0.12, gc, [x1 - 0.9, 0.87 + s * 0.75, z], 5); K.cyl(0.13, 0.05, 0.22, gc, [x1 - 0.9, 1.03 + s * 0.75, z], 8);
        K.box(0.02, 0.06, 0.18, gc, [x1 - 0.9, 1.0 + s * 0.75, z + 0.16]); K.box(0.02, 0.06, 0.18, gc, [x1 - 0.9, 1.0 + s * 0.75, z - 0.16]); } }
    SOLID.push([x1 - 1.6, x1, -473.6, -466.4]);
    K.box(0.8, 1.0, 1.8, 0x4a3426, [88, 0.7, -462]); sailboat(K, K.frame(88, 1.45, -462, 0), {L: 1.6, seed: 3, deck: 0xc19a6b, rails: false}); SOLID.push([87.4, 88.6, -463, -461]);
    for (let i = 0; i < 3; i++) { const z = -476 + i * 5; K.box(1.4, 0.08, 3.2, 0x8a6a48, [85, 0.95, z]); [[-0.6, -1.4], [0.6, -1.4], [-0.6, 1.4], [0.6, 1.4]].forEach(([a, b]) => K.box(0.08, 0.75, 0.08, 0x3a2a1e, [85 + a, 0.55, z + b]));
      [-1, 1].forEach(s => K.box(0.45, 0.45, 2.8, 0x3a5a7a, [85 + s * 1.15, 0.5, z])); SOLID.push([83.6, 86.4, z - 1.7, z + 1.7]); }
    K.box(1.0, 1.1, 4.4, 0x6e4f36, [94.7, 0.75, -456]); K.box(1.1, 0.06, 4.5, 0xe9e2d0, [94.7, 1.33, -456]); K.cyl(0.18, 0.2, 0.4, 0x2a2a2a, [94.8, 1.56, -457.4], 8); K.cyl(0.05, 0.05, 0.1, 0xf4f4f4, [94.6, 1.41, -455.6], 6); SOLID.push([94.1, 95.4, -458.3, -453.7]);
    for (let k = 0; k < 4; k++) { const z = -479 + k * 2.2; K.box(0.06, 0.5, 1.6, 0x3a2a1e, [x1 - 0.22, 2.6, z]); K.add(new T.SphereGeometry(0.7, 10, 6, 0, Math.PI), [0xf7f7f5, 0x1d2a3a, 0x8a1f1f, 0x2f4f6a][k], [x1 - 0.2, 2.6, z], [0, -90, 0], [0.18, 0.2, 1]); }
    panel(T, g, ['Stavanger Seilforening', 'Stiftet 29. juni 1906 \u2014 en av landets eldste seilforeninger.', 'Founded 29 June 1906, one of Norway\'s oldest sailing clubs, with close to 700 members.',
      'Harbour at Sølyst: about 200 boats on piers A\u2013E, boat crane, members\' workshop, sail loft, clubhouse and the Skipperstue.', 'Youth sailing from the dinghy centre; summer sailing camp on the club\'s own island, Langøy, in Ryfylke.'],
      {p: [x0 + 8, 2.4, z1 - 0.2], ry: 180, w: 4.2, pxh: 760, fs: 30, post: false, bg: '#10283a'});
    // nautical chart wall (canvas)
    { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const x = cv.getContext('2d'); x.fillStyle = '#dfe9ec'; x.fillRect(0, 0, 1024, 640);
      const rc = rng(44); for (let k = 0; k < 7; k++) { x.strokeStyle = 'rgba(40,90,140,' + (0.25 + k * 0.05) + ')'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; x.lineTo(t * 1024, 120 + k * 60 + Math.sin(t * 9 + k) * 26 + rc() * 4); } x.stroke(); }
      x.fillStyle = '#efe2bd'; x.strokeStyle = '#6a5a3a'; x.lineWidth = 2; const land = pts => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke(); };
      land([[0, 640], [0, 300], [220, 280], [330, 330], [420, 300], [470, 380], [520, 300], [610, 330], [700, 460], [760, 640]]);   // Stavanger peninsula with Vågen
      land([[560, 120], [700, 80], [860, 130], [900, 230], [780, 270], [640, 240]]); land([[880, 330], [990, 300], [1024, 360], [1024, 470], [930, 450]]); land([[120, 90], [220, 60], [260, 120], [160, 150]]);
      x.fillStyle = '#4a3a20'; x.font = 'italic 26px Georgia'; x.fillText('Vågen', 452, 420); x.fillText('Hundvåg', 690, 180); x.fillText('Byfjorden', 260, 210);
      x.font = 'bold 38px Georgia'; x.fillText('Stavanger havn', 40, 50); x.font = '20px Georgia'; x.fillText('Decorative chart \u2014 not for navigation', 40, 80);
      x.save(); x.translate(900, 560); x.strokeStyle = '#7a2a26'; x.fillStyle = '#7a2a26'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 60, 0, 6.283); x.stroke();
      for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, -(i % 2 ? 36 : 58)); x.lineTo(7, 0); x.lineTo(-7, 0); x.closePath(); x.fill(); } x.restore(); x.fillStyle = '#7a2a26'; x.font = 'bold 22px Georgia'; x.fillText('N', 893, 484);
      x.fillStyle = '#2a4a6a'; x.font = '15px Georgia'; for (let i = 0; i < 60; i++) x.fillText(String(5 + (rc() * 60 | 0)), rc() * 1000, 100 + rc() * 520);
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(6.4, 4.0), new T.MeshBasicMaterial({map: t, fog: false}));
      m.position.set(88, 2.9, z0 + 0.12); g.add(m); K.box(6.7, 4.3, 0.06, 0x3a2a1e, [88, 2.9, z0 + 0.06]); }
    lantern(K, KL, 63, 0, -484); lantern(K, KL, 63, 0, -448);
    flagpole(K, 66, 0, -446, 9, 90);
    K.cyl(0.05, 0.07, 8, 0xf4f4f4, [66, 4, -486], 6); tri(Kd, null, [66, 7.8, -486], [66, 7.0, -486], [68.6, 7.4, -486], 0x1f3a7a); tri(Kd, null, [66, 7.65, -486], [66, 7.15, -486], [67.7, 7.4, -486], 0xffffff);   // club burgee (stylised)
  }
  // boat crane, mast shed, dinghy park with optimists, dinghy clubhouse
  { const f = K.frame(63, 0, -520, 0); K.box(2.4, 1.0, 2.4, 0x6b6862, [0, 0.5, 0], null, f); K.cyl(0.35, 0.45, 9, 0x2f6aa8, [0, 5.5, 0], 8, null, f); rod(K, f, [0, 9.8, 0], [-6.5, 8.4, 0], 0.25, 0x2f6aa8, 6); rod(K, f, [-6.3, 8.3, 0], [-6.3, 3.5, 0], 0.03, 0x222222); K.box(0.6, 0.5, 0.4, 0xf2c14e, [-6.3, 3.3, 0], null, f); SOLID.push([61.6, 64.4, -521.4, -518.6]);
    K.box(30, 6, 10, 0x8a3a2c, [120, 3, -545]); K.add(ext([[-5.3, 0], [5.3, 0], [0, 2.5]], 30.4), 0x3b3a3a, [120, 6, -545], [0, 90, 0]); label(g, 'Masteskur · Mast shed', [120, 4.6, -539.9], 0, 4); SOLID.push([105, 135, -550, -540]);
    for (let i = 0; i < 30; i++) { const x = 104 + (i % 10) * 3, z = -518 + Math.floor(i / 10) * 4.5, ff = K.frame(x, 0.55, z, 0); K.box(1.0, 0.08, 2.0, 0x777777, [0, -0.25, 0], null, ff);
      K.add(ext([[-0.56, -1.15], [0.56, -1.15], [0.56, 0.9], [0.35, 1.15], [-0.35, 1.15], [-0.56, 0.9]], 0.38), [0xf7f7f5, 0xf2c14e, 0xd2384a, 0x2f6aa8][i % 4], [0, 0, 0], [-90, 0, 0], null, ff); K.cyl(0.03, 0.03, 2.2, 0xc9ced3, [0, 1.2, 0.7], 4, null, ff); }
    K.box(14, 4, 8, 0xf2efe8, [158, 2, -508]); K.add(ext([[-4.3, 0], [4.3, 0], [0, 2.2]], 14.4), 0x8a3f28, [158, 4, -508], [0, 90, 0]); for (let k = 0; k < 4; k++) windowX(K, K.frame(158, 0, -508, 90), 4, 1.2, -5 + k * 3.2, 1.0, 1.3, true);
    label(g, 'Jollehus · Dinghy centre', [158, 3.2, -503.9], 0, 4); SOLID.push([151, 165, -512, -504]);
    for (let i = 0; i < 30; i++) { const x = 180 + r() * 400, z = -550 + r() * 150; if (r() < 0.5) spruce(K, x, 0, z, 1.2 + r()); else birch(K, x, 0, z, 1 + r()); }
    for (let i = 0; i < 14; i++) { const x = 220 + r() * 300, z = -545 + r() * 140, w = 9 + r() * 4; cottage(K, {x, z, d: 8, w, fy: 0, gy: 0, face: -1, two: r() < 0.5, seed: seed++, lod: 0}); } }
  // footbridge across the sound (Sølyst <-> Skagenkaien side)
  { for (let i = 0; i < 32; i++) { const z0 = -328 - i * 2, z1 = z0 - 2, y0 = 4.2 * Math.sin(Math.PI * (i / 32)), y1 = 4.2 * Math.sin(Math.PI * ((i + 1) / 32)); const zm = (z0 + z1) / 2, ym = (y0 + y1) / 2, a = Math.atan2(y1 - y0, 2);
      TW.add(new T.BoxGeometry(5, 0.3, 2.05), new T.Matrix4().compose(new T.Vector3(150, ym - 0.15, zm), new T.Quaternion().setFromEuler(new T.Euler(-a, 0, 0)), new T.Vector3(1, 1, 1)));
      [-1, 1].forEach(s => { K.box(0.06, 1.1, 0.06, 0xc9ced3, [150 + s * 2.4, ym + 0.55, zm]); rod(K, null, [150 + s * 2.4, y0 + 1.1, z0], [150 + s * 2.4, y1 + 1.1, z1], 0.04, 0xc9ced3); }); }
    [-1, 1].forEach(s => { const pts = []; for (let i = 0; i <= 16; i++) pts.push([150 + s * 2.7, -1.4 + 9 * Math.sin(Math.PI * i / 16), -326 - i * 4.25]); for (let i = 0; i < 16; i++) rod(K, null, pts[i], pts[i + 1], 0.22, 0xf0f0f0, 6);
      for (let i = 2; i < 15; i += 2) rod(K, null, pts[i], [150 + s * 2.4, 4.2 * Math.sin(Math.PI * (i / 16)), pts[i][2]], 0.03, 0x9aa0a6); }); }
  // distant Rogaland islands and Ryfylke hills on the horizon
  [[-650, -900, 260, 38, 0x5f7a52], [-180, -1180, 320, 52, 0x5a7550], [380, -1250, 280, 44, 0x617b55], [820, -880, 240, 58, 0x5d7652], [-1050, -620, 300, 70, 0x60784f], [1150, -300, 260, 80, 0x5b7350],
    [-1300, -1300, 520, 230, 0x6f8294], [-350, -1650, 620, 280, 0x76889a], [650, -1600, 560, 250, 0x728496], [1400, -1150, 520, 240, 0x708294], [-1550, -350, 480, 200, 0x728496]].forEach(([x, z, rr, h, c]) => {
    const rl = rng(x * 7 + z | 0); if (h < 100) { for (let k = 0; k < 4; k++) K.add(new T.IcosahedronGeometry(1, 1), dk(c, 0.9 + rl() * 0.2), [x + (rl() - 0.5) * rr, WL - h * 0.55, z + (rl() - 0.5) * rr * 0.4], [0, rl() * 360, 0], [rr * (0.45 + rl() * 0.3), h * (0.9 + rl() * 0.5), rr * 0.35]); }
    else for (let k = 0; k < 7; k++) { const hh = h * (0.45 + rl() * 0.4); K.cone(rr * (0.55 + rl() * 0.4), hh, dk(c, 0.92 + rl() * 0.16), [x + (k - 3) * rr * 0.3, WL + hh / 2 - 8, z + (rl() - 0.5) * rr * 0.3], 7, [0, rl() * 360, 0]); } });
  for (let i = 0; i < 12; i++) { const x = -700 + r() * 1500, z = -620 - r() * 400; K.add(new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x6d6a62, [x, WL - 0.2, z], null, [8 + r() * 20, 2 + r() * 4, 6 + r() * 12]); }   // skerries

  // --- people on the quays and the club deck (simple friendly figures)
  const folk = [[-60, -20, 140], [-61.5, -8, 30], [-82, -42, 90], [-113.5, -60, 10], [-62, 30, 200], [30, 80, 250], [-5, 105, 0], [70, -470, 270], [68, -458, 250], [-10, -465, 90], [90, -470, 200], [86, -458, 0], [58.5, -60, 250], [-114, -12, 190]];
  const SK = [0xf1c9a5, 0xe0b48c, 0xc68a5a, 0x8d5a3b, 0xf3d2b8], HA = [0x3a2a1a, 0xd9b26a, 0x1a1210, 0x8a5a2a, 0xe8d5a0], TOPS = [0x2f6aa8, 0xd2384a, 0xf2c14e, 0x3a7a5a, 0xf4f4f4, 0x1f3a5f, 0xe58fb0];
  folk.forEach(([x, z, ry], i) => { const y = groundAt(x, z); person(K, K.frame(x, y, z, ry), {skin: SK[i % 5], hair: HA[(i * 3) % 5], hairStyle: ['short', 'bob', 'pony', 'long'][i % 4], top: TOPS[i % 7], bottom: [0x2a2f3a, 0x3a3f5a, 0x5a4a3a][i % 3], male: i % 2 === 0, h: i % 5 === 3 ? 1.25 : 1.6 + (i % 3) * 0.08}); });
  for (let i = 0; i < 9; i++) { const x = -20 + r() * 80, z = -290 - r() * 180; K.box(0.3, 0.12, 0.12, 0xffffff, [x, 3 + r() * 6, z]); K.box(0.06, 0.02, 0.7, 0x9aa0a6, [x, 3.05 + i % 3, z]); }   // gulls (distant)

  // --- signs and bilingual info panels
  signPost(K, g, 'Gamle Stavanger\nOld Stavanger', -115.4, 3.2, -46, 90, 3.0);
  signPost(K, g, 'Øvre Strandgate', -115.4, 3.2, -31.5, 90, 2.4);
  signPost(K, g, 'Nedre Strandgate', -84.4, 0, -46, 90, 2.4);
  signPost(K, g, 'Vågen Havn\nVågen Old Harbour \u00B7 Strandkaien', -62, 0, -26, 125, 3.4);
  signPost(K, g, 'Skagenkaien', 60, 0, -60, -90, 2.4);
  signPost(K, g, 'Stavanger Domkirke\nStavanger Cathedral', 118, 0, 135, -60, 3.4);
  signPost(K, g, 'Torget', 12, 0, 70, 180, 2.0);
  signPost(K, g, 'Sølyst \u00B7 Stavanger Seilforening\nSailing club harbour', 150, 0, -322, 180, 3.6);

  // --- gliding sailboats on the fjord (own meshes, animated)
  const sailers = [];
  [[-260, -820, 320, 110, 0.020, 0, 12], [180, -930, 260, 90, -0.016, 2.0, 10], [-40, -640, 230, 26, 0.025, 4.2, 9]].forEach(([cx, cz, rx, rz, w, ph, L], i) => {
    const Kh = kit(T), Kx = kit(T); sailboat(Kh, null, {L, seed: 50 + i, sail: 'up', Ks: Kx, hull: i === 1 ? 0x1d2a3a : 0xf7f7f5, rails: false});
    const grp = new T.Group(); grp.add(Kh.build({jitter: 0.02})); const sm = Kx.build({side: T.DoubleSide}); sm.material.side = T.DoubleSide; grp.add(sm); g.add(grp);
    sailers.push({grp, cx, cz, rx, rz, w, a: ph}); });

  // --- build merged meshes
  g.add(K.build({jitter: 0.045})); g.add(Kd.build({side: T.DoubleSide, jitter: 0.02}));
  const bm = KB.build({jitter: 0.02}); g.add(bm);
  const gm = Kg.build({side: T.DoubleSide}); gm.material.transparent = true; gm.material.opacity = 0.32; gm.material.depthWrite = false; gm.renderOrder = 2; g.add(gm);
  const lm = KL.build({}); lm.material = new T.MeshBasicMaterial({vertexColors: true, fog: false}); g.add(lm);
  [TC, TF, TW].forEach(t => { const m = t.build(); if (m) g.add(m); });
  void sky;

  // --- arrivals and jump buttons
  const SUBS = {
    lane: {x: -111.5, y: 3.2, z: -40, yaw: yawTo(-111.5, -40, 60, -62), pitch: -0.1},
    quay: {x: -61, y: 0, z: -14, yaw: yawTo(-61, -14, 90, 100)},
    club: {x: 67.5, y: 0.25, z: -467, yaw: yawTo(67.5, -467, -110, -170)},
    clubhouse: {x: 92.5, y: 0.2, z: -466, yaw: yawTo(92.5, -466, 0, -466)},
    air: {x: 40, y: 95, z: 190, yaw: yawTo(40, 190, 0, -300), fly: true, pitch: -0.32}};
  const NAV = [['Old Town Lane', 'lane'], ['Old Harbour Quay', 'quay'], ['Sailing Club Dock', 'club'], ['Clubhouse (inside)', 'clubhouse'], ['Harbour from the air', 'air']];
  const navAt = (sub, ang, dist, dy) => { const s = SUBS[sub], a = (s.yaw + ang) * D2R, x = s.x - Math.sin(a) * dist, z = s.z - Math.cos(a) * dist, ry = s.yaw + ang;
    button(el, 'Back to Raynham', [x, s.y + (dy || 1.85), z], ry, '#9ffcff', () => leaveHome(), 1.9);
    NAV.filter(n => n[1] !== sub).forEach(([l, k], i) => button(el, l, [x + Math.cos(ry * D2R) * (i % 2 ? 0.8 : -0.8), s.y + (dy || 1.85) - 0.36 - Math.floor(i / 2) * 0.34, z - Math.sin(ry * D2R) * (i % 2 ? 0.8 : -0.8)], ry, '#FFD700', () => place(k), 1.5)); };
  navAt('lane', 58, 4.4, 1.7); navAt('quay', -56, 4.4, 1.7); navAt('club', 56, 4.4, 1.7); navAt('clubhouse', 48, 3.4, 1.7);
  const sideR = (sub, ang) => SUBS[sub].yaw + ang, sideP = (sub, ang, dist, dy) => { const s = SUBS[sub], a = (s.yaw + ang) * D2R; return [s.x - Math.sin(a) * dist, s.y + dy, s.z - Math.cos(a) * dist]; };
  panel(T, g, ['Gamle Stavanger \u00B7 Old Stavanger', 'Om lag 173 fredede hvite trehus fra 1700- og 1800-tallet.', 'About 173 protected white wooden houses from the 1700s and 1800s, most of today\'s built c. 1840\u20131880 for families working in herring, canning, shipping and shipbuilding.',
    'The hump-backed "Stavanger arches" on many roofs were added to give room for more tenants.', 'Real people live here today \u2014 enjoy the lanes quietly.'], {p: sideP('lane', -54, 4.8, 2.1), ry: sideR('lane', -54), w: 3.0, pxh: 780, fs: 30, post: false});
  panel(T, g, ['Vågen Havn \u00B7 Vågen Old Harbour', 'Stavangers naturlige havn siden middelalderen.', 'Stavanger\'s natural harbour since the Middle Ages. Strandkaien (west) and Skagenkaien (east) are lined with sjøhus, wooden sea warehouses that once held herring, goods and gear.',
    'Across the harbour to the south-east rises Stavanger Domkirke, built c. 1100\u20131150, one of the best-preserved medieval cathedrals in Norway.', 'Artistic VR recreation \u2014 not an exact survey.'], {p: sideP('quay', 54, 4.8, 2.1), ry: sideR('quay', 54), w: 3.0, pxh: 820, fs: 30});
  panel(T, g, ['Stavanger Seilforening \u00B7 Sølyst', 'Stavanger Sailing Club, founded 1906. Its harbour at Sølyst on Hundvåg lies a stone\'s throw across the sound from the city centre.', 'Walk the piers A\u2013E, step inside the clubhouse, or watch the boats sail out toward the Ryfylke islands.'],
    {p: sideP('club', -54, 4.8, 2.1), ry: sideR('club', -54), w: 2.8, pxh: 620, fs: 30});

  let t = 0;
  return {spawn: SUBS.lane, subs: SUBS, tick(dt) { t += dt; uni.uTime.value = t; bm.position.y = Math.sin(t * 0.9) * 0.035;
    sailers.forEach(s => { s.a += s.w * dt; const x = s.cx + Math.cos(s.a) * s.rx, z = s.cz + Math.sin(s.a) * s.rz, dx = -Math.sin(s.a) * s.rx * Math.sign(s.w), dz = Math.cos(s.a) * s.rz * Math.sign(s.w);
      s.grp.position.set(x, WL + Math.sin(t * 1.3 + s.cx) * 0.06, z); s.grp.rotation.set(Math.sin(t * 0.8) * 0.02, Math.atan2(dx, dz), -0.14 * Math.sign(s.w) + Math.sin(t * 1.1) * 0.02); }); }};
}

/* ---------------- room plumbing ---------------- */
function dispose(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose && x.dispose(); }); }); }
function setFly(on) { if (!window.JFVR) return; JFVR.fly = !!on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (on ? 'ON' : 'OFF')); }
function level(p) { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject && SC && !SC.is('vr-mode')) lc.pitchObject.rotation.x = p || 0; }
const NAMES = {lane: 'Gamle Stavanger \u00B7 Øvre Strandgate', quay: 'Vågen Old Harbour \u00B7 Strandkaien', club: 'Stavanger Seilforening \u00B7 Sølyst', clubhouse: 'Stavanger Seilforening clubhouse', air: 'Vågen from the air'};
function place(sub) { if (!cur || !CTX) return; const s = cur.subs[sub] || cur.spawn; setFly(!!s.fly); CTX.teleport(s.x, s.y || 0, s.z, s.yaw || 0); setTimeout(() => level(s.pitch || 0), 60); hud(NAMES[sub] || NAMES.lane); }
function leaveHome() { if (!CTX) return; hud('Back to Raynham'); CTX.leave({}); }
const ROOM = {
  env: {background: 0xd3e0e8, fog: [0xd3e0e8, 520, 3400], far: 4200},
  spawn: {x: -111.5, y: 3.2, z: -40, yaw: 0},
  ground: (x, z) => groundAt(x, z),
  blocked: (x, z) => isBlocked(x, z),
  mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl;
    const g = new T.Group(); g.name = 'stavanger'; rootEl.object3D.add(g); const el = document.createElement('a-entity'); el.id = 'stav-ui'; rootEl.appendChild(el);
    const t0 = performance.now(); const S = build(g, el); cur = Object.assign({g, el}, S);
    let tris = 0; g.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    console.log('stavanger: built, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms');
    if (/stavdbg/.test(location.search)) { const L = []; g.traverse(o => { if (o.isMesh) L.push([(o.geometry.attributes.position.count / 3) | 0, o.material.type + (o.material.map ? '+map' : '')]); }); L.sort((a, b) => b[0] - a[0]); console.log('stavanger meshes ' + JSON.stringify(L.slice(0, 10))); }
    animate(rootEl, dt => { if (cur && cur.tick) cur.tick(dt); });
    const sub = (ctx.opts || {}).sub, s = (sub && cur.subs[sub]) || cur.spawn; ROOM.spawn = {x: s.x, y: s.y || 0, z: s.z, yaw: s.yaw || 0};
    setTimeout(() => { setFly(!!s.fly); level(s.pitch || 0); hud(NAMES[sub] || NAMES.lane); }, 150);
  },
  unmount() { if (cur) { dispose(cur.g); cur.g.parent && cur.g.parent.remove(cur.g); cur = null; } CTX = null; ROOT = null; setFly(false); }
};
window.FP_STAVANGER_ROOM = {show: sub => place(sub), get subs() { return cur ? Object.keys(cur.subs) : []; }};
window.FP_ROOMS.register('stavanger', ROOM);
