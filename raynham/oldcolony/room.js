// Old Colony Railroad room - the whole historic rail network of southeastern Massachusetts, Rhode Island and the Cape & Islands:
// both Newport-Fall River-Boston main lines (via Middleborough/Bridgewater and via Taunton/Raynham/Easton/Stoughton), the abandoned
// Taunton (Whittenton) crossovers, the Taunton Branch to Mansfield and Attleboro, Boston & Providence, the New Bedford lines,
// Fall River-Warren-Providence/Bristol, Plymouth lines, the South Shore, Cape Cod to Provincetown / Hyannis / Chatham / Woods Hole,
// and the Nantucket and Martha's Vineyard narrow gauges. Written as an FP_ROOMS guest room (env/spawn/mount/unmount);
// Mounted INSIDE the Raynham world by /raynham/vr/w3d/oldcolonyworld.js (FP_ROOMS contract), entered from the Raynham depot.
// Also carries the imagined World Express loop (New York - California - Philippines - Vietnam - Russia - Ukraine - Germany - Netherlands - Sweden).
import {kit, skyAndLight, panel, button, animate} from './common.js?v=8';
import {proj, STOPS, SEGMENTS, ROUTES, LINES, MENU, GROUPS, PLAQUES} from './route.js?v=8';
import {COAST} from './coast.js?v=8';

const D2R = Math.PI / 180;
const EXT = {minX: -600, maxX: 1460, minZ: -1760, maxZ: 420};
const EW = EXT.maxX - EXT.minX, EH = EXT.maxZ - EXT.minZ;
const MAPW = 1400, MAPH = Math.round(MAPW * EH / EW);
const BOSTON_Z = proj(42.285, -71.05)[1];

// every stop with its world position
const ALL = {};
for (const [k, [name, lat, lon, o]] of Object.entries(STOPS)) ALL[k] = {key: k, name, sub: o.sub || '', style: o.style || 'small', major: !!o.major, side: o.side, along: o.along || 0,
  narrow: !!o.narrow, junction: !!o.junction, pad: o.pad, plaque: PLAQUES[k], p: o.xy ? o.xy : proj(lat, lon, o.dx, o.dz)};
const ptOf = p => typeof p === 'string' ? ALL[p].p : Array.isArray(p) ? proj(p[0], p[1]) : p.xy ? p.xy : [ALL[p.rel].p[0] + (p.dx || 0), ALL[p.rel].p[1] + (p.dz || 0)];
// which segment "owns" each stop (prefer one where it is an interior point), and stop order for prev/next
const HOME = {}, ORDER = [], SEGOF = {};
for (const [id, sg] of Object.entries(SEGMENTS)) sg.pts.forEach((p, i) => { if (typeof p !== 'string') return; const inner = i > 0 && i < sg.pts.length - 1; if (!HOME[p] || (inner && !HOME[p].inner)) HOME[p] = {id, inner}; });
for (const [, ids] of GROUPS) for (const id of ids) for (const p of SEGMENTS[id].pts) if (typeof p === 'string' && !SEGOF[p]) { SEGOF[p] = id; ORDER.push(p); }
const USES = {}; for (const sg of Object.values(SEGMENTS)) sg.pts.forEach(p => { if (typeof p === 'string') USES[p] = (USES[p] || 0) + 1; });
const GROUPED = GROUPS.map(([n, ids]) => [n, ORDER.filter(k => ids.includes(SEGOF[k]))]);
const regionOf = id => { const l = SEGMENTS[id].line; return l === 'isl' ? 'isl' : l === 'cape' ? 'cape' : 'rural'; };

function sampleSeg(T, id) {
  const sg = SEGMENTS[id], P = sg.pts.map(ptOf);
  const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal', 0.5);
  const L = c.getLength(), n = Math.max(2, Math.ceil(L / 2)), sp = c.getSpacedPoints(n), ds = L / n, S = [];
  for (let i = 0; i <= n; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; S.push({x: sp[i].x, z: sp[i].z, tx: tx / l, tz: tz / l}); }
  const st = {};
  sg.pts.forEach((p, j) => { const q = P[j]; let bi = 0, bd = 1e9; S.forEach((o, i) => { const d = (o.x - q[0]) ** 2 + (o.z - q[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); if (typeof p === 'string') st[p] = bi * ds; if (j === 0) st._0 = 0; });
  const at = s => { const f = Math.max(0, Math.min(n, s / ds)), i = Math.min(n - 1, Math.floor(f)), u = f - i, a = S[i], b = S[i + 1];
    return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, tx: a.tx + (b.tx - a.tx) * u, tz: a.tz + (b.tz - a.tz) * u}; };
  return {id, sg, S, L, ds, n, st, at, narrow: !!sg.narrow, ab: !!sg.ab, line: sg.line, first: sg.pts[0], last: sg.pts[sg.pts.length - 1]};
}
// a rideable route = segments joined end to end
function joinRoute(SEG, segs) {
  const S = [], cum = [], st = {}; let base = 0;
  segs.forEach(([id, dir], j) => { const sg = SEG[id], list = dir > 0 ? sg.S : sg.S.slice().reverse();
    list.forEach((q, i) => { if (j > 0 && i === 0) return; const p = dir > 0 ? q : {x: q.x, z: q.z, tx: -q.tx, tz: -q.tz};
      if (S.length) { const a = S[S.length - 1]; cum.push(cum[cum.length - 1] + Math.hypot(p.x - a.x, p.z - a.z)); } else cum.push(0); S.push(p); });
    for (const [k, v] of Object.entries(sg.st)) if (k !== '_0' && st[k] == null) st[k] = base + (dir > 0 ? v : sg.L - v);
    base = cum[cum.length - 1]; });
  const L = cum[cum.length - 1];
  const at = s => { s = Math.max(0, Math.min(L, s)); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = S[lo], b = S[hi], u = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, tx: a.tx + (b.tx - a.tx) * u, tz: a.tz + (b.tz - a.tz) * u}; };
  return {S, L, st, at};
}
const off = (q, side, d) => [q.x + (-q.tz) * side * d, q.z + q.tx * side * d];   // side +1 = right of travel, -1 = left

// ---------- 2D geography (ground texture, water mask, map table) ----------
const RINGS = COAST.map(r => r.map(([lo, la]) => proj(la, lo)));
const RIVERS = [   // [lat, lon] polylines + width (units)
  [[[41.700, -71.172], [41.722, -71.164], [41.745, -71.162], [41.775, -71.149], [41.810, -71.129], [41.840, -71.113], [41.866, -71.099], [41.885, -71.086], [41.9, -71.08]], 12],
  [[[41.738, -70.622], [41.752, -70.600], [41.768, -70.560], [41.776, -70.530], [41.778, -70.505]], 7],
  [[[42.268, -71.11], [42.280, -71.075], [42.287, -71.050], [42.292, -71.036]], 6],
  [[[42.352, -71.125], [42.356, -71.090], [42.362, -71.065], [42.368, -71.050]], 9],
  [[[41.680, -70.918], [41.660, -70.915], [41.640, -70.913], [41.620, -70.910], [41.600, -70.905]], 11],   // Acushnet River (New Bedford | Fairhaven)
  [[[42.215, -70.968], [42.235, -70.965], [42.250, -70.963], [42.262, -70.955], [42.272, -70.945]], 7],   // Weymouth Fore River (Quincy | Weymouth)
];
function drawGeo(cv, pal) {
  // CPU-backed canvas: complex coastline paths are slow on a GPU-backed 2D canvas (and very slow on software GL)
  const x = cv.getContext('2d', {willReadFrequently: true}), s = cv.width / EW;
  x.setTransform(s, 0, 0, s, -EXT.minX * s, -EXT.minZ * s);
  const poly = p => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); };
  const rings = () => { for (const r of RINGS) { r.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); } };
  x.fillStyle = pal.land; x.fillRect(EXT.minX - 20, EXT.minZ - 20, EW + 40, EH + 40);
  if (pal.noise) { let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { x.fillStyle = pal.noise[i % pal.noise.length]; x.globalAlpha = 0.33; x.fillRect(EXT.minX + rnd() * EW, EXT.minZ + rnd() * EH, 6 + rnd() * 26, 6 + rnd() * 26); } x.globalAlpha = 1; }
  x.lineJoin = x.lineCap = 'round';
  // water = everything outside the land rings
  x.beginPath(); x.rect(EXT.minX - 40, EXT.minZ - 40, EW + 80, EH + 80); rings(); x.fillStyle = pal.water; x.fill('evenodd');
  if (pal.sand) { x.strokeStyle = pal.sand; x.lineWidth = 2.2; x.beginPath(); rings(); x.stroke(); }
  // the 1:10m coastline is coarse: keep every depot (except Newport's Long Wharf) on dry land
  x.fillStyle = pal.land; for (const st of Object.values(ALL)) { if (st.key === 'newport') continue; x.beginPath(); x.arc(st.p[0], st.p[1], st.pad || (st.major ? 22 : 12), 0, 7); x.fill(); }
  for (const [pts, w] of RIVERS) { const p = pts.map(([la, lo]) => proj(la, lo)); if (pal.sand) { x.strokeStyle = pal.sand; poly(p); x.lineWidth = w + 3; x.stroke(); } x.strokeStyle = pal.water; poly(p); x.lineWidth = w; x.stroke(); }
  return {x, s};
}

// ---------- the room ----------
const ROOM = {
  env: {background: 0xcfc6b2, fog: [0xcfc6b2, 220, 1500], far: 6000},
  spawn: {x: -27, y: 0.3, z: 20, yaw: 0},
  ground(x, z) { return ROOM._ground ? ROOM._ground(x, z) : 0; },
  blocked: () => false,
  mount(sceneEl, rootEl, ctx) {
    const T = ctx.THREE || window.THREE, g = new T.Group(); this.g = g; this.ctx = ctx; rootEl.object3D.add(g);
    const self = this;
    const SEG = {}; for (const id of Object.keys(SEGMENTS)) SEG[id] = sampleSeg(T, id);
    const RT_ = {};   // route objects (and Kneeland variants for routes that use the South Station approach)
    ROUTES.forEach((r, i) => { RT_[i] = joinRoute(SEG, r.segs); if (r.segs.some(([id]) => id === 'ocn2')) RT_[i + 'k'] = joinRoute(SEG, r.segs.map(([id, d]) => [id === 'ocn2' ? 'kn' : id, d])); });
    const W = EW, H = EH, CX = (EXT.minX + EXT.maxX) / 2, CZ = (EXT.minZ + EXT.maxZ) / 2;

    // water mask (bridges, placement) + textures
    const wm = document.createElement('canvas'); wm.width = EW; wm.height = EH;
    drawGeo(wm, {land: '#000', water: '#fff'});
    const wmd = wm.getContext('2d').getImageData(0, 0, EW, EH).data;
    const SEAS = [[-2980, -2420, -600, 600, 'Pacific Ocean'], [-3680, -3420, -500, 500, 'South China Sea'], [-2060, -1880, -1700, -1580, 'Baltic Sea'], [-1720, -1080, -1350, -560, 'Atlantic Ocean']];
    const worldWater = (x, z) => { if (z > 200 || x > -600 + 1) return true; for (const [a, b, c, d] of SEAS) if (x > a && x < b && z > c && z < d) return true; return x < -4500 || z < -4500; };
    const isWater = (x, z) => { const i = Math.floor(x - EXT.minX), j = Math.floor(z - EXT.minZ); if ((i < 0 || j < 0 || i >= EW || j >= EH) && x < EXT.minX) return worldWater(x, z); if (i < 0 || j < 0 || i >= EW || j >= EH) return true; return wmd[(j * EW + i) * 4] > 128; };
    const wtex = new T.CanvasTexture(wm);
    const gc = document.createElement('canvas'); gc.width = 2048; gc.height = Math.round(2048 * EH / EW);
    const gd = drawGeo(gc, {land: '#5d6a42', water: '#2c4e60', sand: '#b8aa82', noise: ['#6b7449', '#4f5c36', '#7a7550', '#5a6440', '#857a58', '#4a5233']});
    // towns + right-of-way on the ground texture
    for (const st of Object.values(ALL)) { const r = st.major ? 46 : st.style === 'halt' ? 10 : 20; const gr = gd.x.createRadialGradient(st.p[0], st.p[1], 1, st.p[0], st.p[1], r);
      gr.addColorStop(0, st.p[1] < BOSTON_Z ? 'rgba(120,112,100,0.9)' : 'rgba(150,135,105,0.75)'); gr.addColorStop(1, 'rgba(150,135,105,0)'); gd.x.fillStyle = gr; gd.x.fillRect(st.p[0] - r, st.p[1] - r, r * 2, r * 2); }
    gd.x.strokeStyle = '#7a6f5c'; gd.x.lineWidth = 5; gd.x.lineJoin = gd.x.lineCap = 'round';
    for (const sg of Object.values(SEG)) { gd.x.beginPath(); sg.S.forEach((q, i) => i ? gd.x.lineTo(q.x, q.z) : gd.x.moveTo(q.x, q.z)); gd.x.stroke(); }
    const gtex = new T.CanvasTexture(gc); gtex.colorSpace = T.SRGBColorSpace; gtex.anisotropy = 8;
    const ground = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({map: gtex})); ground.rotation.x = -Math.PI / 2; ground.position.set(CX, 0, CZ); g.add(ground);
    const lc = document.createElement('canvas'); lc.width = lc.height = 256; { const x = lc.getContext('2d'); x.fillStyle = '#5d6a42'; x.fillRect(0, 0, 256, 256); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 900; i++) { x.fillStyle = ['#6b7449', '#4f5c36', '#7a7550', '#5a6440', '#857a58', '#4a5233'][i % 6]; x.globalAlpha = 0.35; x.fillRect(rnd() * 256, rnd() * 256, 4 + rnd() * 22, 4 + rnd() * 22); } }
    const ltex = new T.CanvasTexture(lc); ltex.wrapS = ltex.wrapT = T.RepeatWrapping; ltex.repeat.set(40, 40); ltex.colorSpace = T.SRGBColorSpace; const landMat = new T.MeshLambertMaterial({map: ltex});
    for (const [x0, x1, z0, z1] of [[-4500, EXT.minX, -4500, 200], [EXT.minX - 1, 280, -4500, EXT.minZ]]) {   // mainland beyond the mapped area (west and north)
      const lp = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), landMat); lp.rotation.x = -Math.PI / 2; lp.position.set((x0 + x1) / 2, -0.03, (z0 + z1) / 2); g.add(lp); }
    for (const [a, b, c, d] of SEAS) { const sp = new T.Mesh(new T.PlaneGeometry(b - a, d - c), new T.MeshPhongMaterial({color: 0x34607a, shininess: 40, specular: 0x2a3e4a})); sp.rotation.x = -Math.PI / 2; sp.position.set((a + b) / 2, 0.05, (c + d) / 2); g.add(sp); }
    const far = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshPhongMaterial({color: 0x3f7391, shininess: 30, specular: 0x2a3e4a})); far.rotation.x = -Math.PI / 2; far.position.set(CX, -0.6, CZ); g.add(far);
    const wat = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshPhongMaterial({color: 0x3f7391, alphaMap: wtex, alphaTest: 0.5, shininess: 30, specular: 0x2a3e4a})); wat.rotation.x = -Math.PI / 2; wat.position.set(CX, 0.06, CZ); g.add(wat);
    const sky = skyAndLight(T, g, 0x6d98c9, 0xf2dcb5, 0x55603a, [-60, 70, 40], 0.95);
    g.children.forEach(o => { if (o.isHemisphereLight) o.intensity = 0.8; });

    // ground height (platforms, wharf decks): pads bucketed on a coarse grid
    const padGrid = new Map(), PG = 60;
    const V = new T.Vector3();
    const pad = (f, lx, lz, hw, hl, h) => { const p = {f: f.clone().invert(), lx, lz, hw, hl, h}; const c = new T.Vector3(lx, 0, lz).applyMatrix4(f), r = Math.hypot(hw, hl);
      for (let i = Math.floor((c.x - r) / PG); i <= Math.floor((c.x + r) / PG); i++) for (let j = Math.floor((c.z - r) / PG); j <= Math.floor((c.z + r) / PG); j++) { const k = i + ',' + j; if (!padGrid.has(k)) padGrid.set(k, []); padGrid.get(k).push(p); } };
    this._ground = (x, z) => { const l = padGrid.get(Math.floor(x / PG) + ',' + Math.floor(z / PG)); if (!l) return 0; let y = 0; for (const p of l) { V.set(x, 0, z).applyMatrix4(p.f); if (Math.abs(V.x - p.lx) < p.hw && Math.abs(V.z - p.lz) < p.hl) y = Math.max(y, p.h); } return y; };

    // track proximity grid (keeps trees and houses off the rails)
    const TG = 10, tgrid = new Map();
    for (const sg of Object.values(SEG)) for (const q of sg.S) { const k = Math.floor(q.x / TG) + ',' + Math.floor(q.z / TG); if (!tgrid.has(k)) tgrid.set(k, []); tgrid.get(k).push(q); }
    const nearTrack = (x, z, d) => { const i0 = Math.floor(x / TG), j0 = Math.floor(z / TG); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = tgrid.get(i + ',' + j); if (l) for (const q of l) if ((q.x - x) ** 2 + (q.z - z) ** 2 < d * d) return true; } return false; };

    // LOD chunks: scenery is grouped in 250 m cells and hidden when far away
    const CH = 250, chunks = new Map();
    const chunk = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = chunks.get(k); if (!c) { c = new T.Group(); c.userData.c = [(Math.floor(x / CH) + 0.5) * CH, (Math.floor(z / CH) + 0.5) * CH]; chunks.set(k, c); g.add(c); } return c; };
    const SHARED = ctx.quest ? new T.MeshLambertMaterial({vertexColors: true}) : new T.MeshStandardMaterial({vertexColors: true, roughness: 0.86, metalness: 0.04});
    const addMesh = (m, x, z) => { if (m.material !== SHARED) { m.material.dispose(); m.material = SHARED; } chunk(x, z).add(m); return m; };

    // ---------- track: merged ribbons (ballast with painted ties, rails, bridge girders) ----------
    const TRUSS0 = 0x7a5a34, TRUSS = TRUSS0, WTRUSS = 0x34312d, RAIL = 0x5b5650, TIE = 0x4a3626, BAL = 0x8a8070, PILE = 0x3d2e22, GIRD = 0x2e2a26;
    const tc = document.createElement('canvas'); tc.width = 64; tc.height = 32; { const x = tc.getContext('2d'); x.fillStyle = '#857b6a'; x.fillRect(0, 0, 64, 32);
      for (let i = 0; i < 80; i++) { x.fillStyle = ['#6f6656', '#9a8f7c', '#7c7262'][i % 3]; x.fillRect(Math.random() * 64, Math.random() * 32, 2, 2); }
      x.fillStyle = '#4a3626'; x.fillRect(5, 9, 54, 13); x.fillStyle = '#3c2b1e'; x.fillRect(5, 19, 54, 3); }
    const ttex = new T.CanvasTexture(tc); ttex.wrapS = ttex.wrapT = T.RepeatWrapping; ttex.colorSpace = T.SRGBColorSpace; ttex.anisotropy = 8;
    const bP = [], bU = [], cP = [], cC = [], col = new T.Color();
    const quad = (A, B, C2, Dd, color) => { col.set(color); for (const v of [A, B, C2, A, C2, Dd]) { cP.push(v[0], v[1], v[2]); cC.push(col.r, col.g, col.b); } };
    const piles = kit(T); let pileN = 0;
    for (const sg of Object.values(SEG)) {
      const gauge = sg.narrow ? 0.46 : 0.72, hw = sg.narrow ? 1.25 : 1.7, S = sg.S;
      const wet = S.map(q => isWater(q.x, q.z) ? 1 : 0);
      const P3 = (q, d, y) => { const o = off(q, 1, d); return [o[0], y, o[1]]; };
      for (let i = 0; i < S.length - 1; i++) {
        const a = S[i], b = S[i + 1], va = i * sg.ds / 0.75, vb = (i + 1) * sg.ds / 0.75, w = wet[i] || wet[i + 1];
        const w0 = w ? hw * 0.8 : hw, y = 0.26;
        // textured top (ties)
        const A = P3(a, -w0, y), B = P3(a, w0, y), C2 = P3(b, w0, y), Dd = P3(b, -w0, y);
        for (const [v, uv] of [[A, [0, va]], [B, [1, va]], [C2, [1, vb]], [A, [0, va]], [C2, [1, vb]], [Dd, [0, vb]]]) { bP.push(...v); bU.push(...uv); }
        if (!w) { quad(P3(a, -w0 - 0.35, 0), P3(a, -w0, y), P3(b, -w0, y), P3(b, -w0 - 0.35, 0), BAL); quad(P3(a, w0, y), P3(a, w0 + 0.35, 0), P3(b, w0 + 0.35, 0), P3(b, w0, y), BAL); }
        else { for (const sd of [-1, 1]) quad(P3(a, sd * w0, y), P3(a, sd * w0, -0.5), P3(b, sd * w0, -0.5), P3(b, sd * w0, y), GIRD);
          if (i % 4 === 0) { for (const sd of [-0.9, 0.9]) { const p = off(a, 1, sd * hw); piles.cyl(0.2, 0.22, 2.4, PILE, [p[0], -1.0, p[1]], 5); } pileN++; }
          if (sg.sg.custom || sg.line === 'wx') {   // custom crossings: weathered-bronze through-truss; World Express seas: dark iron
            const TRUSS = sg.line === 'wx' ? WTRUSS : TRUSS0, TH = 5.4, e = hw + 0.15;
            for (const sd of [-1, 1]) { quad(P3(a, sd * e, TH - 0.35), P3(a, sd * e, TH), P3(b, sd * e, TH), P3(b, sd * e, TH - 0.35), TRUSS);
              if (i % 3 === 0) { const c = S[Math.min(i + 3, S.length - 1)], u = 0.3 / sg.ds, m = {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, tx: a.tx, tz: a.tz};
                quad(P3(a, sd * e, 0.3), P3(m, sd * e, 0.3), P3(m, sd * e, TH), P3(a, sd * e, TH), TRUSS);
                if (wet[Math.min(i + 3, S.length - 1)]) quad(P3(a, sd * e, 0.3), P3(a, sd * e, 0.62), P3(c, sd * e, TH), P3(c, sd * e, TH - 0.32), TRUSS); } }
            if (i % 3 === 0) quad(P3(a, -e, TH), P3(a, e, TH), P3(b, e, TH), P3(b, -e, TH), TRUSS); } }
        for (const sd of [-gauge, gauge]) {   // rails: top + both sides
          const t0 = P3(a, sd - 0.04, 0.44), t1 = P3(a, sd + 0.04, 0.44), t2 = P3(b, sd + 0.04, 0.44), t3 = P3(b, sd - 0.04, 0.44);
          const RC = sg.ab ? 0x9a5a32 : RAIL;   // abandoned crossovers: rusty rails
          quad(t0, t1, t2, t3, RC); quad(P3(a, sd - 0.04, 0.27), t0, t3, P3(b, sd - 0.04, 0.27), RC); quad(t1, P3(a, sd + 0.04, 0.27), P3(b, sd + 0.04, 0.27), t2, RC);
        }
      }
    }
    { const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bP, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(bU, 2)); bg.computeVertexNormals();
      g.add(new T.Mesh(bg, new T.MeshLambertMaterial({map: ttex, side: T.DoubleSide})));
      const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cP, 3)); cg.setAttribute('color', new T.Float32BufferAttribute(cC, 3)); cg.computeVertexNormals();
      g.add(new T.Mesh(cg, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})));
      if (pileN) { const pm = piles.build(); pm.material.dispose(); pm.material = SHARED; g.add(pm); } }
    // bumpers at dead ends
    { const uses = {}; for (const sg of Object.values(SEGMENTS)) sg.pts.forEach(p => { if (typeof p === 'string') uses[p] = (uses[p] || 0) + 1; });
      const K = kit(T);
      for (const sg of Object.values(SEG)) for (const [k, end] of [[sg.first, 0], [sg.last, 1]]) { if (typeof k !== 'string' || uses[k] !== 1) continue;
        const q = sg.at(end ? sg.L - 0.5 : 0.5), ry = Math.atan2(q.tx, q.tz) / D2R; K.box(sg.narrow ? 1.8 : 2.6, 1.2, 0.6, 0x6b2a20, [q.x, 0.9, q.z], [0, ry, 0]); }
      const m = K.build(); m.material.dispose(); m.material = SHARED; g.add(m); }

    // ---------- helpers ----------
    const frameAt = (Rr, s) => { const q = Rr.at(s), th = Math.atan2(q.tx, q.tz); return {q, th, f: new T.Matrix4().compose(new T.Vector3(q.x, 0, q.z), new T.Quaternion().setFromEuler(new T.Euler(0, th, 0)), new T.Vector3(1, 1, 1))}; };
    const W3 = (fr, lx, ly, lz) => { const v = new T.Vector3(lx, ly, lz).applyMatrix4(fr.f); return [v.x, v.y, v.z]; };
    const faceRy = (fr, ldx, ldz) => (fr.th + Math.atan2(ldx, ldz)) / D2R;
    const spots = {};
    const boards = [];   // name boards: drawn into one texture atlas, one draw call
    function gable(K, w, l, h, color, p, f, ry) { // ridge along z
      const half = w / 2, a = Math.atan2(h, half) / D2R, sl = Math.hypot(half, h);
      K.box(sl + 0.4, 0.18, l, color, [p[0] - half / 2, p[1] + h / 2, p[2]], [0, ry || 0, a], f);
      K.box(sl + 0.4, 0.18, l, color, [p[0] + half / 2, p[1] + h / 2, p[2]], [0, ry || 0, -a], f);
    }
    function hip(K, w, l, h, color, p, f) { K.add(new T.CylinderGeometry(0.05, 0.71, 1, 4, 1), color, [p[0], p[1] + h / 2, p[2]], [0, 45, 0], [w, h, l], f); }
    function windows(K, f, x0, z0, z1, y, n, faceX, col) { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / n; K.box(0.12, 1.3, 0.85, col || 0x1d2228, [x0 + faceX * 0.04, y, z], null, f); K.box(0.16, 0.12, 1.05, 0xe8dcc0, [x0 + faceX * 0.06, y + 0.72, z], null, f); } }
    function depot(K, f, sx, o) {
      const cx = sx * (o.dx || 9), w = o.w || 6.5, l = o.l || 12, h = o.h || 3.6;
      K.box(w, h, l, o.wall || 0xc8a874, [cx, h / 2, 0], null, f);
      for (let z = -l / 2; z <= l / 2; z += 0.6) for (const s of [-1, 1]) K.box(0.08, h, 0.08, o.trim || 0x8a6a42, [cx + s * w / 2, h / 2, z], null, f);
      windows(K, f, cx - sx * w / 2, -l / 2 + 1, l / 2 - 1, h * 0.55, o.win || 4, -sx);
      K.box(0.12, 2.3, 1.2, 0x4a2e1c, [cx - sx * (w / 2 + 0.03), 1.15, 0], null, f);
      if (o.hip) hip(K, w + 2.4, l + 2.4, o.roofH || 1.6, o.roof || 0x5a3a2e, [cx, h, 0], f);
      else gable(K, w + 2.4, l + 1.6, o.roofH || 1.8, o.roof || 0x5a3a2e, [cx, h, 0], f);
      for (let z = -l / 2 + 1; z < l / 2; z += 2.5) K.box(0.15, 0.5, 0.15, o.trim || 0x8a6a42, [cx - sx * (w / 2 + 0.6), h - 0.2, z], [0, 0, sx * 40], f);   // eave brackets
      if (o.chimney) K.box(0.7, 1.8, 0.7, 0x7a3a2a, [cx + sx * 1, h + 1.2, -l / 4], null, f);
    }
    function platform(K, fr, sx, len, col) { K.box(3.2, 0.3, len, col || 0x8f8576, [sx * 3.4, 0.15, 0], null, fr.f); pad(fr.f, sx * 3.4, 0, 1.6, len / 2, 0.3); }
    function nameBoard(fr, sx, st, lz, K) {   // angled so it reads from the track and from the arrival spot
      const p = W3(fr, sx * 4.4, 2.5, lz || 4), ry = faceRy(fr, -sx * 0.75, -0.65);
      boards.push({name: st.name, sub: st.sub, p, ry});
      if (K) { const bf = K.frame(p[0], 0, p[2], ry); K.box(2.75, 0.68, 0.06, 0x2a1d14, [0, 2.5, -0.04], null, bf); for (const x of [-1.1, 1.1]) K.box(0.09, 2.2, 0.09, 0x3a2a1a, [x, 1.1, -0.06], null, bf); }
    }
    const stopGrid = new Map();
    for (const st of Object.values(ALL)) { const k = Math.floor(st.p[0] / 50) + ',' + Math.floor(st.p[1] / 50); if (!stopGrid.has(k)) stopGrid.set(k, []); stopGrid.get(k).push(st); }
    const nearStop = (x, z, d) => { const i0 = Math.floor(x / 50), j0 = Math.floor(z / 50); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = stopGrid.get(i + ',' + j); if (l) for (const s of l) if ((s.p[0] - x) ** 2 + (s.p[1] - z) ** 2 < (s.major ? d * 1.6 : d) ** 2) return true; } return false; };
    function trees(K, n, cx, cz, r, region) {
      let k = 0; for (let i = 0; i < n * 3 && k < n; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (isWater(x, z) || isWater(x + 3, z) || isWater(x - 3, z) || nearTrack(x, z, 6) || self._ground(x, z) > 0) continue;
        if (region === 'isl') { K.ico(0.9 + Math.random() * 0.8, [0x6a7a3a, 0x7a6a3a, 0x5a6a3a][k % 3], [x, 0.4, z], [1.4, 0.5, 1.4]); k++; continue; }   // moorland scrub
        const h = (region === 'cape' ? 4 : 6) + Math.random() * (region === 'cape' ? 3 : 6), pine = Math.random() < (region === 'cape' ? 0.85 : 0.45);
        K.cyl(0.18, 0.28, h * 0.4, 0x4a3524, [x, h * 0.2, z], 4);
        if (pine) K.cone(1.6 + Math.random(), h * 0.8, region === 'cape' ? 0x3c5a32 : 0x2f4a2a, [x, h * 0.55, z], 5); else K.ico(2 + Math.random() * 1.5, [0x3f5129, 0x48582e, 0x535a31, 0x6a6236][k % 4], [x, h * 0.6, z], [1, 0.85, 1]);
        k++; }
    }
    function houses(K, fr, sx, n, spread, region) {
      region = region || (fr.q.z < BOSTON_Z ? 'city' : 'rural');
      const walls = region === 'cape' || region === 'isl' ? [0x9a968c, 0x8a8478, 0xe8e2d4, 0xa8a090, 0x7e7a70] : [0xe6dfcf, 0xb9a98a, 0x8e6e52, 0xd8cdb0, 0x7f4a3a];
      for (let i = 0; i < n; i++) { const lx = sx * (16 + Math.random() * spread), lz = (Math.random() - 0.5) * spread * 2, p = W3(fr, lx, 0, lz); if (isWater(p[0], p[2]) || nearTrack(p[0], p[2], 8)) continue;
        const w = 6 + Math.random() * 3, l = 8 + Math.random() * 4, h = (region === 'cape' || region === 'isl' ? 3.6 : 5) + Math.random() * 3, ry = fr.th / D2R + (Math.random() < 0.5 ? 0 : 90);
        const hf = K.frame(p[0], 0, p[2], ry); K.box(w, h, l, walls[i % 5], [0, h / 2, 0], null, hf); gable(K, w + 0.8, l + 0.6, 2.4, [0x4a4a52, 0x5a3a2e, 0x3e3a36][i % 3], [0, h, 0], hf); K.box(0.8, 1.8, 0.8, 0x7a3a2a, [w / 4, h + 1.6, 0], null, hf); }
    }
    function whaleship(K, x, z, ry) {   // three-masted whaler at a New Bedford wharf
      const f = K.frame(x, 0, z, ry);
      K.box(7, 3.2, 32, 0x2a2420, [0, 0.8, 0], null, f); K.box(7.2, 0.4, 32.4, 0xd8cdb0, [0, 2.3, 0], null, f); K.box(5, 1.4, 6, 0x5a3a24, [0, 3.1, -11], null, f);
      for (const [z2, h] of [[-8, 20], [2, 23], [11, 18]]) { K.cyl(0.25, 0.3, h, 0x5a4030, [0, 2 + h / 2, z2], 6, null, f); for (const y2 of [h * 0.45, h * 0.75]) K.box(9, 0.2, 0.2, 0x5a4030, [0, 2 + y2, z2], null, f); }
      K.box(0.3, 0.3, 12, 0x5a4030, [0, 4, 21], [-20, 0, 0], f); for (const s of [-1, 1]) K.box(0.6, 0.8, 6, 0xe8e2d4, [s * 3.8, 3.2, 4], null, f);
    }
    function lighthouse(K, x, z, h, band) {   // historic lighthouse (white tower, coloured band, lantern)
      K.cyl(1.3, 2, h, 0xf2efe6, [x, h / 2, z], 10); K.cyl(1.55, 1.75, h * 0.18, band, [x, h * 0.55, z], 10); K.cyl(1.6, 1.6, 0.4, 0x2a2a2a, [x, h + 0.2, z], 10);
      K.cyl(0.9, 0.9, 1.6, 0xfff2b0, [x, h + 1.2, z], 8); K.cone(1.2, 1.2, 0x2a2a2a, [x, h + 2.6, z], 8); K.box(4, 3, 6, 0xf2efe6, [x + 4.5, 1.5, z], null); }
    function steamer(K, x, z, ry) {
      const f = K.frame(x, 0, z, ry);
      K.box(9, 2.6, 52, 0x1e1e22, [0, 0.6, 0], null, f); K.box(9.4, 0.4, 53, 0x8a1f1a, [0, 1.95, 0], null, f);
      K.box(10.5, 3, 42, 0xf3efe6, [0, 3.6, -1], null, f); K.box(9.5, 2.6, 34, 0xf6f2ea, [0, 6.4, -2], null, f);
      for (let z2 = -18; z2 < 18; z2 += 1.6) for (const s of [-1, 1]) K.box(0.1, 1.1, 0.9, 0x2a3440, [s * 5.27, 3.8, z2], null, f);
      K.box(4, 2, 4, 0xf6f2ea, [0, 8.6, 12], null, f); K.box(4.2, 0.2, 4.2, 0x2a2a2a, [0, 9.7, 12], null, f);
      for (const z2 of [-6, 4]) { K.cyl(0.9, 0.9, 8, 0x1a1a1a, [0, 11, z2], 10); K.cyl(0.95, 0.95, 1, 0xb02a20, [0, 13.2, z2], 10); }
      for (const s of [-1, 1]) K.add(new T.CylinderGeometry(5, 5, 2.2, 14, 1, false, 0, Math.PI), 0xf3efe6, [s * 5.8, 3, 1], [0, 0, 90], null, f);
      K.box(0.4, 6, 0.4, 0x2a2a2a, [0, 10, 0], [0, 0, 12], f); K.box(0.4, 6, 0.4, 0x2a2a2a, [0, 10, 0], [0, 0, -12], f); K.box(0.5, 0.5, 9, 0x2a2a2a, [0, 13, 0], [8, 0, 0], f);
      K.cyl(0.08, 0.08, 9, 0x3a2a1a, [0, 12, 20], 4); K.cyl(0.08, 0.08, 11, 0x3a2a1a, [0, 12, -20], 4);
    }
    const style0 = st => st.style;
    function station(key) {
      const st = ALL[key], h = HOME[key], Rr = SEG[h.id], isEnd = key === 'kneeland' || key === 'southstation', half = st.major ? 20 : 10;
      let s = isEnd ? Rr.L - 40 : Rr.st[key] + (st.along || 0); if (!isEnd && USES[key] === 1) s = Math.max(Math.min(half, Rr.L / 2), Math.min(Rr.L - Math.min(half, Rr.L / 2), s));   // dead ends: keep the platform on the track
      const fr = frameAt(Rr, s), K = kit(T);
      let side = st.side;
      if (!side) {   // auto: put the depot on dry land away from other tracks
        const score = sd => { let v = 0; for (const d of [8, 14, 24]) for (const z of [-8, 0, 8]) { const p = W3(fr, -sd * d, 0, z); if (isWater(p[0], p[2])) v += 3; if (nearTrack(p[0], p[2], 5)) v += 2; } return v; };
        side = score(1) <= score(-1) ? 1 : -1; }
      const sx = -side; st.sx = sx; st.region = st.narrow ? 'isl' : regionOf(h.id);
      if (st.junction) { nameBoard(fr, sx, st, 0, K); addMesh(K.build(), fr.q.x, fr.q.z); const sp = W3(fr, sx * 6, 0, -10), lk = W3(fr, 0, 0, 6); spots[key] = {x: sp[0], y: 0, z: sp[2], yaw: Math.atan2(-(lk[0] - sp[0]), -(lk[2] - sp[2]))}; return fr; }
      if (!isEnd) { platform(K, fr, sx, st.major ? 36 : style0(st) === 'halt' ? 12 : 18); nameBoard(fr, sx, st, st.major ? 4 : 2, K); }
      const style = st.style;
      if (style === 'small') { depot(K, fr.f, sx, {w: 6, l: 10, hip: key.length % 2 === 0, wall: [0xc8a874, 0xb88a5a, 0xd8c8a0, 0x9a6a4a][key.length % 4]}); houses(K, fr, sx, 3, 30, st.region); }
      if (style === 'halt') { for (const z of [-2, 2]) for (const x of [4.2, 5.0]) K.box(0.14, 2.6, 0.14, 0x6b4a2b, [sx * x, 1.6, z], null, fr.f);
        K.box(1.8, 0.14, 5.2, 0x5a3a2e, [sx * 4.6, 2.95, 0], [0, 0, sx * 8], fr.f); K.box(0.1, 1.2, 4.2, 0x7a5a3a, [sx * 5.05, 1.1, 0], null, fr.f); K.box(0.4, 0.5, 3.6, 0x6b4a2b, [sx * 4.7, 0.55, 0], null, fr.f); houses(K, fr, sx, 1, 26, st.region); }
      if (style === 'easton') { depot(K, fr.f, sx, {w: 8, l: 16, h: 3.4, wall: 0x9b8a6c, trim: 0x6e604a, roof: 0x7a3a26, hip: true, roofH: 2.6, win: 5});
        for (const z of [-5, 0, 5]) K.add(new T.CylinderGeometry(1.3, 1.3, 0.3, 12, 1, false, 0, Math.PI), 0x3a3028, [sx * (9 - 4.05), 1.8, z], [0, 0, 90], null, fr.f); }
      if (style === 'newport') {
        K.box(30, 0.3, 64, 0x7a6248, [-sx * 2, 0.15, 6], null, fr.f); pad(fr.f, -sx * 2, 6, 15, 32, 0.3);   // Long Wharf deck
        for (let z = -24; z < 38; z += 6) for (let x = -16; x <= 12; x += 7) K.cyl(0.22, 0.25, 2.4, PILE, W3(fr, x, -1.15, z), 6);
        depot(K, fr.f, sx, {dx: 8.5, w: 5, l: 9, h: 3.2, wall: 0xd8c29a, roof: 0x5b4636, hip: true, roofH: 1.4, chimney: true});
        for (let z = -22; z <= 22; z += 4) { K.box(0.18, 3.2, 0.18, 0x6b4a2b, [sx * 4.8, 1.9, z], null, fr.f); }   // platform shelter
        K.box(3.4, 0.16, 46, 0x5b4636, [sx * 3.6, 3.55, 0], [0, 0, -sx * 6], fr.f);
        K.box(12, 0.3, 40, 0x6f5840, [sx * 19, 0.15, 8], null, fr.f); pad(fr.f, sx * 19, 8, 6, 20, 0.3);   // steamboat landing
        steamer(K, ...(p => [p[0], p[2]])(W3(fr, sx * 31, 0, 8)), fr.th / D2R);
        // roundhouse + turntable on the filled land toward the shore
        const tc = W3(fr, -sx * 24, 0, 46); K.cyl(8, 8, 0.4, 0x3a3630, [tc[0], 0.1, tc[2]], 20); K.box(1.6, 0.4, 16, 0x5a4a3a, [tc[0], 0.45, tc[2]], [0, 30, 0]);
        for (let i = 0; i < 6; i++) { const a = (fr.th / D2R) + 200 + i * 14, ar = a * D2R, r = 19, hf = K.frame(tc[0] + Math.sin(ar) * r, 0, tc[2] + Math.cos(ar) * r, a);
          K.box(6.2, 5.5, 20, 0x8a4a36, [0, 2.75, 0], null, hf); K.box(4, 4.4, 0.2, 0x1a1512, [0, 2.2, -10.05], null, hf); K.box(6.6, 0.4, 20.4, 0x4a4040, [0, 5.6, 0], [0, 0, 4], hf); }
        K.box(10, 22, 10, 0x9b8b7a, W3(fr, -sx * 8, 11, 70), null); K.box(11, 2, 11, 0x5a3a2e, W3(fr, -sx * 8, 23, 70), null);   // grain elevator
        houses(K, fr, -sx, 10, 60);
      }
      if (style === 'tiverton') {
        depot(K, fr.f, sx, {w: 8, l: 15, h: 6.5, wall: 0xe8e0c8, trim: 0x9a8a6a, roof: 0x4a4a52, win: 5, chimney: true});
        windows(K, fr.f, sx * (9 - 4), -6, 6, 4.8, 5, -sx);
        K.box(6, 4, 10, 0xa08060, [sx * 9, 2, 20], null, fr.f); gable(K, 7, 11, 1.5, 0x4a4a52, [sx * 9, 4, 20], fr.f);   // freight & express shed
        houses(K, fr, sx, 8, 50);
      }
      if (style === 'fallriver') {
        depot(K, fr.f, sx, {w: 10, l: 22, h: 7.5, wall: 0x8b4a38, trim: 0x6a3a2a, roof: 0x3e3a36, win: 7, hip: true, roofH: 2.2, chimney: true});
        windows(K, fr.f, sx * (9 - 5), -9, 9, 5.6, 7, -sx);
        K.box(3, 6, 3, 0x8b4a38, [sx * 9, 10.5, 0], null, fr.f); K.add(new T.ConeGeometry(2.4, 4, 4), 0x3e3a36, W3(fr, sx * 9, 15.5, 0), [0, 45 + fr.th / D2R, 0]);
        for (let i = 0; i < 5; i++) { const lx = sx * (34 + (i % 2) * 34), lz = -60 + i * 34, hf = new T.Matrix4().multiplyMatrices(fr.f, K.frame(lx, 0, lz, 0));
          K.box(16, 15, 44, 0x9a958c, [0, 7.5, 0], null, hf); for (let fl = 0; fl < 4; fl++) for (const s2 of [-1, 1]) K.box(0.1, 1.6, 42, 0x2a2c30, [s2 * 8.02, 2.2 + fl * 3.4, 0], null, hf);
          gable(K, 17, 45, 2, 0x3a3a3e, [0, 15, 0], hf); K.box(5, 22, 5, 0x9a958c, [8, 11, -10], null, hf); K.add(new T.ConeGeometry(3.4, 5, 4), 0x3a3a3e, [8, 24.5, -10], [0, 45, 0], null, hf);
          K.cyl(1.2, 1.8, 30, 0x7a3a2a, [-6, 15, 26], 10, null, hf); }
        const pp = W3(fr, -sx * 40, 0, -20); steamer(K, pp[0], pp[2], fr.th / D2R + 20);
        houses(K, fr, sx, 10, 70);
      }
      if (style === 'taunton') {
        depot(K, fr.f, sx, {w: 9, l: 18, h: 5, wall: 0x9a4e3a, trim: 0x6a3a2a, roof: 0x3e3a36, win: 6, hip: true, roofH: 2, chimney: true});
        K.box(7, 4, 14, 0x8a6a4a, [sx * 9, 2, 24], null, fr.f); gable(K, 8, 15, 1.8, 0x4a4a52, [sx * 9, 4, 24], fr.f);
        const cp = W3(fr, sx * 46, 0, -30), cf = K.frame(cp[0], 0, cp[2], fr.th / D2R);
        K.box(10, 10, 20, 0xf2efe6, [0, 5, 0], null, cf); gable(K, 11, 21, 4, 0x4a4a52, [0, 10, 0], cf); K.box(4, 10, 4, 0xf2efe6, [0, 15, 11], null, cf); K.add(new T.ConeGeometry(2.4, 10, 8), 0xf2efe6, [0, 25, 11], null, null, cf);
        houses(K, fr, sx, 14, 70); houses(K, fr, -sx, 8, 50);
      }
      if (style === 'newbedford') {   // waterfront depot + wharf (New Bedford whaler / Woods Hole steamer)
        depot(K, fr.f, sx, {w: 8, l: 16, h: 4.5, wall: 0x9a5a44, trim: 0x6a3a2a, roof: 0x3e3a36, win: 5, chimney: true});
        let wp = null; for (const sd of [-sx, sx]) for (const d of [30, 45, 60]) { const p = W3(fr, sd * d, 0, 10); if (!wp && isWater(p[0], p[2])) wp = {p, sd, d}; }
        if (wp) { const wf = W3(fr, wp.sd * (wp.d - 14), 0, 10); K.box(26, 0.3, 14, 0x6f5840, [wf[0], 0.15, wf[2]], [0, fr.th / D2R + 90, 0]);
          if (key === 'woodshole') steamer(K, wp.p[0], wp.p[2], fr.th / D2R); else { whaleship(K, wp.p[0], wp.p[2], fr.th / D2R); for (let i = 0; i < 8; i++) K.cyl(0.6, 0.6, 1.2, 0x6a4a2a, W3(fr, wp.sd * (wp.d - 20 + (i % 4) * 1.4), 0.6, 4 + Math.floor(i / 4) * 1.4), 8); } }
        houses(K, fr, sx, 10, 60, st.region);
      }
      if (style === 'provincetown') {   // end-of-the-line depot, the long wharf and the Pilgrim Monument on the hill
        depot(K, fr.f, sx, {w: 7, l: 14, h: 4, wall: 0x9a968c, trim: 0xe8e2d4, roof: 0x4a4a52, win: 5});
        const mp = W3(fr, sx * 60, 0, -40), mf = K.frame(mp[0], 0, mp[2], fr.th / D2R);
        K.cyl(12, 14, 6, 0x7a8a4a, [0, 3, 0], 10, null, mf); K.box(5.5, 64, 5.5, 0xb8b2a4, [0, 38, 0], null, mf); K.box(6.3, 2, 6.3, 0xa8a294, [0, 69, 0], null, mf);
        for (let y = 12; y < 66; y += 6) K.box(5.7, 0.4, 5.7, 0xa8a294, [0, y, 0], null, mf); K.cone(3.6, 6, 0xa8a294, [0, 73, 0], 4, [0, 45, 0], mf);
        for (const a of [0, 90, 180, 270]) K.box(1, 2.8, 0.2, 0x2a2420, [Math.sin(a * D2R) * 3.2, 66, Math.cos(a * D2R) * 3.2], [0, a, 0], mf);
        houses(K, fr, sx, 12, 50, 'cape'); houses(K, fr, -sx, 6, 40, 'cape');
      }
      if (style === 'island') {   // narrow-gauge depot by the steamer wharf
        depot(K, fr.f, sx, {w: 6, l: 11, h: 3.6, wall: 0x9a968c, trim: 0xe8e2d4, roof: 0x5a5a5e, win: 4, chimney: true});
        const hint = {nantucket: proj(41.2925, -70.088), oakbluffs: proj(41.4585, -70.551)}[key];
        let wp = null; if (hint) for (let r = 0; r <= 90 && !wp; r += 6) for (let a = 0; a < 16 && !wp; a++) { const x0 = hint[0] + Math.cos(a * Math.PI / 8) * r, z0 = hint[1] + Math.sin(a * Math.PI / 8) * r; if (isWater(x0, z0) && isWater(x0 + 8, z0) && isWater(x0 - 8, z0) && isWater(x0, z0 + 8) && isWater(x0, z0 - 8)) wp = [x0, 0, z0]; }
        for (const d of [26, 40, 60, 80]) for (const sd of [-sx, sx]) for (const z of [-30, 0, 30]) { const p = W3(fr, sd * d, 0, z); if (!wp && isWater(p[0], p[2]) && isWater(p[0] + 8, p[2]) && isWater(p[0] - 8, p[2])) wp = p; }
        if (wp) { const sf = K.frame(wp[0], 0, wp[2], fr.th / D2R + 30, 0.7); K.box(10, 0.3, 30, 0x6f5840, [12, 0.15, 0], null, sf); steamer(K, ...(q => [q[0], q[2]])(new T.Vector3(0, 0, 0).applyMatrix4(sf).toArray()), fr.th / D2R + 30); }
        houses(K, fr, sx, 10, 50, 'isl'); houses(K, fr, -sx, 6, 40, 'isl');
      }
      if (style === 'grand') {   // World Express city terminal: granite headhouse, slate hip roof, clock tower, iron-and-glass shed
        depot(K, fr.f, sx, {dx: 22, w: 14, l: 40, h: 10, wall: 0x8e887c, trim: 0x6a645a, roof: 0x3a3d42, win: 10, hip: true, roofH: 3.2});
        K.box(14.6, 0.8, 40.6, 0xa39d90, [sx * 22, 0.4, 0], null, fr.f); K.box(14.8, 0.6, 40.8, 0xa39d90, [sx * 22, 10.2, 0], null, fr.f);
        K.box(6, 15, 6, 0x8e887c, [sx * 22, 7.5, -16], null, fr.f); K.box(6.6, 0.8, 6.6, 0xa39d90, [sx * 22, 15.2, -16], null, fr.f); K.cone(4.6, 5, 0x3a3d42, [sx * 22, 18.1, -16], 4, [0, 45, 0], fr.f);   // clock tower kept below the scenic ride camera
        for (let z = -18; z <= 18; z += 6) K.box(0.3, 4.6, 0.3, 0x24262a, [sx * 5.6, 2.3, z], null, fr.f);   // iron platform canopy on the headhouse side only, so the ride camera always sees the train
        K.box(4.6, 0.2, 40, 0x2c2f33, [sx * 4.6, 4.6, 0], [0, 0, sx * 6], fr.f); K.box(8.4, 0.5, 40, 0xa39d90, [sx * 10.8, 0.25, 0], null, fr.f);   // granite concourse to the headhouse
        houses(K, fr, -sx, 6, 46, 'rural'); }
      if (isEnd) terminus(K, key, fr, sx, Rr);
      addMesh(K.build({jitter: 0.06}), fr.q.x, fr.q.z);
      // spawn + plaque
      if (!isEnd) {
        const sp = W3(fr, sx * 3.6, 0, !st.major ? -8 : -14), look = W3(fr, sx * 2.9, 0, 4), pl = W3(fr, sx * 5.2, 1.75, -9.5);
        spots[key] = {x: sp[0], y: 0.3, z: sp[2], yaw: Math.atan2(-(look[0] - sp[0]), -(look[2] - sp[2]))};
        if (st.plaque && key !== 'tiverton') { panel(T, g, st.plaque, {w: 2.7, px: 768, pxh: 640, fs: 24, p: pl, ry: faceRy(fr, -sx * 0.55, -1)}); }
      }
      return fr;
    }
    function clock(p, ry, r, hh, mm) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
      x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.strokeStyle = '#2a2420'; x.lineWidth = 8; x.stroke();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = 6; x.beginPath(); x.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); x.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); x.stroke(); }
      const hand = (a, l, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); };
      hand((hh % 12 + mm / 60) * Math.PI / 6, 62, 10); hand(mm * Math.PI / 30, 96, 6);
      const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
      const m = new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({map: tex, fog: false})); m.position.set(...p); m.rotation.y = ry * D2R; g.add(m);
    }
    function terminus(K, key, fr, sx, Rr) {
      // local frame: station point is 40 m before the bumper; headhouse beyond the bumper (+z)
      const end = 40, hz = end + 10;
      if (key === 'kneeland') {
        platform(K, fr, sx, 70);
        for (const s2 of [-1, 1]) { K.box(0.8, 7, 76, 0x8a4434, [s2 * 8, 3.5, 2], null, fr.f); for (let z = -32; z < 38; z += 5) K.box(0.9, 3.2, 1.8, 0x241a16, [s2 * 8, 3.4, z], null, fr.f); }
        gable(K, 17, 78, 4.5, 0x3e3a36, [0, 7, 2], fr.f);
        K.box(30, 13, 12, 0x8a4434, [0, 6.5, hz], null, fr.f); K.box(30.4, 0.6, 12.4, 0xc9bfa8, [0, 6.5, hz], null, fr.f); K.box(30.4, 0.8, 12.4, 0xc9bfa8, [0, 13.2, hz], null, fr.f);
        K.box(10, 17, 12.6, 0x8a4434, [0, 8.5, hz], null, fr.f); K.add(new T.CylinderGeometry(6, 6, 1, 3), 0xc9bfa8, [0, 18.5, hz + 6.3], [-90, 0, 0], [1, 1, 0.5], fr.f);
        for (let x = -12; x <= 12; x += 3) { K.box(1.3, 2.6, 0.2, 0x1d2228, [x, 3.2, hz + 6.1], null, fr.f); K.box(1.3, 2.6, 0.2, 0x1d2228, [x, 9.6, hz + 6.1], null, fr.f); }
        K.box(3, 3.6, 0.3, 0x3a2418, [0, 1.8, hz + 6.2], null, fr.f);
        gable(K, 13, 31, 3, 0x3e3a36, [0, 13.6, 0], new T.Matrix4().multiplyMatrices(fr.f, K.frame(0, 0, hz, 90)));
        clock(W3(fr, 0, 14.6, hz + 6.45), fr.th / D2R, 1.5, 11, 59);
        const pz = hz + 22; K.box(40, 0.25, 26, 0x9a9488, [0, 0.12, pz + 2], null, fr.f); pad(fr.f, 0, pz + 2, 20, 13, 0.25);
        const sp = W3(fr, 0, 0, pz + 8), pl = W3(fr, -3.2, 1.75, pz + 4.5);
        spots.kneeland = {x: sp[0], y: 0.25, z: sp[2], yaw: fr.th};   // look back (-z local) toward the headhouse
        panel(T, g, PLAQUES.kneeland, {w: 2.7, px: 768, pxh: 640, fs: 24, p: pl, ry: faceRy(fr, 0.3, 1)});
        nameBoard(fr, sx, ALL.kneeland, -10, K);
      } else {
        platform(K, fr, sx, 70);
        for (const lx of [-5, -10, -15]) for (let z = -35; z < end; z += 1.5) { K.box(2.4, 0.14, 0.24, TIE, [lx, 0.3, z], null, fr.f); }
        for (const lx of [-5, -10, -15]) for (const sd of [-0.72, 0.72]) K.box(0.08, 0.15, end + 35, RAIL, [lx + sd, 0.44, (end - 35) / 2], null, fr.f);
        for (const lx of [-7.5, -12.5]) { K.box(2.6, 0.3, 70, 0x8f8576, [lx, 0.15, 2], null, fr.f); pad(fr.f, lx, 2, 1.3, 35, 0.3); }
        // headhouse (granite, Classical Revival), facing away from the tracks
        const hx = -5;
        K.box(70, 18, 16, 0xcfc5ae, [hx, 9, hz], null, fr.f); K.box(70.6, 1, 16.6, 0xbdb39c, [hx, 18.3, hz], null, fr.f); K.box(70.6, 0.8, 16.6, 0xbdb39c, [hx, 1, hz], null, fr.f);
        K.box(26, 5, 15, 0xcfc5ae, [hx, 21, hz], null, fr.f); K.box(26.6, 0.8, 15.6, 0xbdb39c, [hx, 23.7, hz], null, fr.f);
        for (let i = 0; i < 6; i++) K.cyl(0.85, 0.95, 13, 0xe2d9c4, [hx - 10 + i * 4, 7.6, hz + 8.9], 12, null, fr.f);
        K.box(24, 1.6, 2.4, 0xd6ccb4, [hx, 14.9, hz + 8.9], null, fr.f); K.box(24, 1.2, 2.4, 0xbdb39c, [hx, 1.1, hz + 8.9], null, fr.f);
        for (let x = -33; x <= 23; x += 3.2) { if (Math.abs(x - hx) < 12) continue; for (const y of [4, 9, 14]) K.box(1.5, 2.6, 0.2, 0x1d2228, [x, y, hz + 8.05], null, fr.f); }
        for (let x = hx - 9; x <= hx + 9; x += 4) K.box(2.2, 4, 0.2, 0x2a1d14, [x + 2, 3, hz + 8.06], null, fr.f);
        K.sph(1.2, 0xbdb39c, [hx, 26, hz + 4], [1, 0.9, 1.3], 8, null, fr.f); K.box(7, 0.4, 1.6, 0xbdb39c, [hx, 26.4, hz + 4], [0, 0, 12], fr.f); K.sph(0.6, 0xbdb39c, [hx, 27.3, hz + 4.8], null, 6, null, fr.f);   // eagle
        // train shed (big arched roof over the tracks)
        const shed = new T.Mesh(new T.CylinderGeometry(15, 15, 74, 24, 1, true, -Math.PI / 2, Math.PI), new T.MeshLambertMaterial({color: 0x5f625e, side: T.DoubleSide}));
        shed.rotation.set(-Math.PI / 2, 0, 0); const sw = new T.Object3D(); sw.position.set(...W3(fr, -5, 4, 3)); sw.rotation.y = fr.th; sw.add(shed); shed.scale.set(1.35, 1, 0.75); g.add(sw);
        for (let z = -33; z <= 39; z += 8) for (const s2 of [-1, 1]) K.box(0.5, 4, 0.5, 0x3a3c3a, [-5 + s2 * 20, 2, z], null, fr.f);
        clock(W3(fr, hx, 21.5, hz + 7.55), fr.th / D2R, 1.8, 4, 38);
        const pz = hz + 24; K.box(80, 0.25, 26, 0x9a9488, [hx, 0.12, pz + 2], null, fr.f); pad(fr.f, hx, pz + 2, 40, 13, 0.25);
        const sp = W3(fr, hx, 0, pz + 9), pl = W3(fr, hx + 3.2, 1.75, pz + 5.5);
        spots.southstation = {x: sp[0], y: 0.25, z: sp[2], yaw: fr.th};
        spots.southstation_platform = {...(p => ({x: p[0], y: 0.3, z: p[2]}))(W3(fr, sx * 3.4, 0, -18)), yaw: fr.th + Math.PI};
        panel(T, g, PLAQUES.southstation, {w: 2.7, px: 768, pxh: 640, fs: 24, p: pl, ry: faceRy(fr, -0.3, 1)});
        nameBoard(fr, sx, ALL.southstation, -10, K);
        // Boston blocks around both termini
        for (let i = 0; i < 22; i++) { const lx = -90 + (i % 11) * 16 + (Math.random() - 0.5) * 4, lz = hz + 50 + Math.floor(i / 11) * 24, p = W3(fr, lx, 0, lz); if (isWater(p[0], p[2])) continue;
          const h = 8 + Math.random() * 9, hf = K.frame(p[0], 0, p[2], fr.th / D2R); K.box(13, h, 18, [0x8a4434, 0x9a5a44, 0xb7a68a, 0x7a4a3a][i % 4], [0, h / 2, 0], null, hf); K.box(13.4, 0.8, 18.4, 0x4a4040, [0, h + 0.4, 0], null, hf);
          for (let y = 3; y < h - 1; y += 3.2) for (let wx = -5; wx <= 5; wx += 2.5) K.box(1.1, 1.5, 0.1, 0x2a2c30, [wx, y, -9.02], null, hf); }
      }
    }
    const frames = {};
    for (const key of Object.keys(ALL)) frames[key] = station(key);
    const GRAND = Object.keys(ALL).filter(k => ALL[k].style === 'grand' && frames[k]).flatMap(k => [-18, -6, 6, 18].map(z => { const p = W3(frames[k], ALL[k].sx * 22, 0, z); return [p[0], p[2]]; }));   // terminal headhouses the ride camera keeps clear of

    // Sakonnet swing bridge (1900 type: pivot pier + through truss)
    { const R = SEG.np1b, q0 = proj(41.640, -71.219); let bs = 0, bd = 1e9; R.S.forEach((q, i) => { const d = (q.x - q0[0]) ** 2 + (q.z - q0[1]) ** 2; if (d < bd) { bd = d; bs = i * R.ds; } });
      const fr = frameAt(R, bs), K = kit(T);
      K.cyl(4.2, 4.6, 3, 0x9a958c, [0, -0.6, 0], 20, null, fr.f);
      for (const s2 of [-1, 1]) { K.box(0.4, 0.4, 32, GIRD, [s2 * 2.3, 6.4, 0], null, fr.f); K.box(0.4, 0.5, 32, GIRD, [s2 * 2.3, 1.2, 0], null, fr.f);
        for (let z = -16; z <= 16; z += 5.33) { K.box(0.3, 5.2, 0.3, GIRD, [s2 * 2.3, 3.8, z], null, fr.f); if (z < 15) K.box(0.22, 7.3, 0.22, GIRD, [s2 * 2.3, 3.8, z + 2.66], [z < 0 ? 46 : -46, 0, 0], fr.f); } }
      for (let z = -16; z <= 16; z += 5.33) K.box(4.8, 0.3, 0.3, GIRD, [0, 6.5, z], null, fr.f);
      K.box(1.4, 2.6, 1.4, 0xd8cdb0, [3.6, 7.4, 0], null, fr.f);
      for (const z of [-17, 17]) K.box(6, 2, 2, 0x9a958c, [0, -0.75, z], null, fr.f);
      addMesh(K.build(), fr.q.x, fr.q.z);
      const sp = W3(fr, -15, 0, -24); spots.bridge = {x: sp[0], y: 0, z: sp[2], yaw: Math.atan2(-(fr.q.x - sp[0]), -(fr.q.z - sp[2]))};
      const pl = W3(fr, -12.5, 1.75, -20.5); panel(T, g, PLAQUES.tiverton, {w: 2.7, px: 768, pxh: 640, fs: 24, p: pl, ry: Math.atan2(sp[0] - pl[0], sp[2] - pl[2]) / D2R}); }
    // Cape Cod Canal crossing at Buzzards Bay: lift-bridge towers either side of the water
    { const R = SEG.cp3a; let a = -1, b = -1; for (let i = 0; i < Math.min(R.S.length, 200); i++) { const w = isWater(R.S[i].x, R.S[i].z); if (w && a < 0) a = i; if (a >= 0 && !w) { b = i; break; } }
      if (a >= 0 && b > a) { const K = kit(T); for (const i of [a - 2, b + 2]) { const fr = frameAt(R, i * R.ds); for (const s2 of [-1, 1]) K.box(1.2, 26, 1.2, 0x4a5058, [s2 * 2.8, 13, 0], null, fr.f); K.box(7, 2, 2, 0x4a5058, [0, 26, 0], null, fr.f); }
        const fm = frameAt(R, (a + b) / 2 * R.ds); K.box(5, 2.2, (b - a + 3) * R.ds, 0x4a5058, [0, 18, 0], null, fm.f); addMesh(K.build(), fm.q.x, fm.q.z);
        const sp = W3(frameAt(R, (b + 8) * R.ds), 12, 0, 6); spots.canal = {x: sp[0], y: 0, z: sp[2], yaw: Math.atan2(-(fm.q.x - sp[0]), -(fm.q.z - sp[2]))}; } }
    // Sankaty Head light near Siasconset (Nantucket)
    { const p = proj(41.2838, -69.9665), K = kit(T); lighthouse(K, p[0], p[1], 21, 0xb02a20); addMesh(K.build(), p[0], p[1]); }

    // trees + farm country between towns (merged per LOD chunk)
    { const kits = new Map();
      const kAt = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); if (!kits.has(k)) kits.set(k, {K: kit(T), x, z}); return kits.get(k).K; };
      for (const sg of Object.values(SEG)) { const region = sg.narrow ? 'isl' : regionOf(sg.id);
        for (let s = 30; s < sg.L; s += 70) { const q = sg.at(s); if (q.z < BOSTON_Z || nearStop(q.x, q.z, 26)) continue;
          const n = region === 'isl' ? 6 : region === 'cape' ? 7 : 10; trees(kAt(q.x, q.z), n, q.x, q.z, 48, region); } }
      let fi = 0;
      for (const st of Object.values(ALL)) { if (st.major || st.junction || st.region !== 'rural' || st.p[1] < BOSTON_Z || (fi++ % 2)) continue;
        const fr = frames[st.key], sx = -st.sx, K = kAt(fr.q.x, fr.q.z);
        for (const [lx, lz] of [[sx * 38, 10]]) { const p = W3(fr, lx, 0, lz); if (isWater(p[0], p[2]) || isWater(p[0] + 12, p[2]) || isWater(p[0] - 12, p[2]) || nearTrack(p[0], p[2], 16)) continue;
          const hf = K.frame(p[0], 0, p[2], fr.th / D2R + 15); K.box(10, 6, 15, 0x8a2e22, [0, 3, 0], null, hf); gable(K, 11, 15.6, 3.5, 0x4a4a52, [0, 6, 0], hf); K.box(3, 4, 0.2, 0x3a1c16, [0, 2, 7.6], null, hf);
          K.cyl(1.8, 1.8, 11, 0xa8a090, [7.5, 5.5, -3], 10, null, hf); K.sph(1.8, 0x6a6a72, [7.5, 11, -3], [1, 0.6, 1], 8, null, hf);
          for (let i = 0; i < 4; i++) K.cone(1.3, 2, 0xc8b060, [-10 - i * 3.2, 1, 6 - i * 2], 6, null, hf); } }
      for (const {K, x, z} of kits.values()) addMesh(K.build({jitter: 0.12}), x, z); }

    // name-board atlas (one texture, one mesh)
    { const CW = 512, CHh = 112, cols = 4, rows = Math.ceil(boards.length / cols), ac = document.createElement('canvas'); ac.width = CW * cols; ac.height = Math.min(4096, CHh * rows);
      const x = ac.getContext('2d'), pos = [], uv = [], bw = 2.6, bh = bw * CHh / CW;
      boards.forEach((b, i) => { const cx = (i % cols) * CW, cy = Math.floor(i / cols) * CHh;
        x.fillStyle = '#1c2b22'; x.fillRect(cx, cy, CW, CHh); x.strokeStyle = '#d4af37'; x.lineWidth = 6; x.strokeRect(cx + 4, cy + 4, CW - 8, CHh - 8);
        x.textAlign = 'center'; x.fillStyle = '#f4e3a6'; let fs = 44; x.font = 'bold ' + fs + 'px Georgia, serif'; const t = b.name.toUpperCase(); while (x.measureText(t).width > CW - 30 && fs > 20) { fs -= 2; x.font = 'bold ' + fs + 'px Georgia, serif'; }
        x.fillText(t, cx + CW / 2, cy + 52); fs = 22; x.font = fs + 'px Georgia, serif'; while (x.measureText(b.sub).width > CW - 30 && fs > 13) { fs -= 1; x.font = fs + 'px Georgia, serif'; } x.fillStyle = '#f4ecd8'; x.fillText(b.sub, cx + CW / 2, cy + 90);
        const u0 = cx / ac.width, u1 = (cx + CW) / ac.width, v1 = 1 - cy / ac.height, v0 = 1 - (cy + CHh) / ac.height, a = b.ry * D2R, ca = Math.cos(a), sa = Math.sin(a);
        const P = (lx, ly) => [b.p[0] + ca * lx + sa * 0.0, b.p[1] + ly, b.p[2] - sa * lx];
        const A = P(-bw / 2, -bh / 2), B = P(bw / 2, -bh / 2), C2 = P(bw / 2, bh / 2), Dd = P(-bw / 2, bh / 2);
        for (const [v, t2] of [[A, [u0, v0]], [B, [u1, v0]], [C2, [u1, v1]], [A, [u0, v0]], [C2, [u1, v1]], [Dd, [u0, v1]]]) { pos.push(...v); uv.push(...t2); } });
      const atex = new T.CanvasTexture(ac); atex.colorSpace = T.SRGBColorSpace; atex.anisotropy = 8;
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.add(new T.Mesh(bg, new T.MeshBasicMaterial({map: atex}))); }

    // ---------- network map tables ----------
    const mc = document.createElement('canvas'); mc.width = MAPW; mc.height = MAPH;
    const md = drawGeo(mc, {land: '#e8dbb6', water: '#9cc0d2', sand: '#d9c79a'}), mx = md.x;
    mx.lineJoin = mx.lineCap = 'round';
    const drawLines = (ctx2, wScale) => { for (const sg of Object.values(SEG)) { const L = LINES[sg.line]; ctx2.strokeStyle = L.color; ctx2.lineWidth = (sg.ab ? 4 : sg.sg.custom ? 5 : 4.5) * wScale; ctx2.setLineDash(sg.ab ? [7 * wScale, 5 * wScale] : sg.sg.custom ? [11 * wScale, 5 * wScale] : []);
      ctx2.beginPath(); sg.S.forEach((q, i) => i ? ctx2.lineTo(q.x, q.z) : ctx2.moveTo(q.x, q.z)); ctx2.stroke(); } ctx2.setLineDash([]); };
    drawLines(mx, 1);
    mx.textBaseline = 'middle';
    for (const st of Object.values(ALL)) { const [x0, z0] = st.p; mx.fillStyle = st.major ? '#7a1e16' : '#2a2420';
      mx.beginPath(); mx.arc(x0, z0, st.major ? 5.5 : st.style === 'halt' ? 2.2 : 3, 0, 7); mx.fill(); if (st.major) { mx.strokeStyle = '#fff4c8'; mx.lineWidth = 1.5; mx.stroke(); }
      mx.font = (st.major ? 'bold 15px' : st.style === 'halt' ? '7.5px' : '9px') + ' Georgia, serif'; const left = st.sx ? st.sx > 0 : false;
      mx.textAlign = left ? 'right' : 'left'; mx.fillStyle = '#1e1a16'; mx.fillText(st.name, x0 + (left ? -7 : 7), z0 + (st.key === 'kneeland' ? -6 : 0)); }
    mx.font = 'italic 17px Georgia, serif'; mx.fillStyle = '#2f5468'; mx.textAlign = 'center';
    [['Narragansett Bay', -75, -170], ['Mount Hope Bay', 40, -270], ['Buzzards Bay', 520, -240], ['Cape Cod Bay', 1020, -780], ['Massachusetts Bay', 610, -1300], ['Boston Harbor', 420, -1450],
      ['Nantucket Sound', 1050, -60], ['Vineyard Sound', 640, 40], ['Rhode Island Sound', 120, 170], ['Block Island Sound', -330, 300], ['Atlantic Ocean', 1260, -950]].forEach(([t, x0, z0]) => mx.fillText(t, x0, z0));
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = 'rgba(40,28,18,0.86)'; mx.fillRect(0, 0, MAPW, 92); mx.fillStyle = '#f4e3a6'; mx.textAlign = 'center'; mx.font = 'bold 36px Georgia, serif';
    mx.fillText('OLD COLONY RAILROAD & CONNECTING LINES', MAPW / 2, 36); mx.font = '19px Georgia, serif'; mx.fillStyle = '#f4ecd8';
    mx.fillText('Southeastern Massachusetts, Rhode Island, Cape Cod & the Islands - historic network, custom crossings (bronze dashes) and the World Express', MAPW / 2, 72);
    { const ent = Object.values(LINES), lw = 500, lh = 64 + ent.length * 21, lx = MAPW - lw - 12, ly = 104; mx.fillStyle = 'rgba(255,250,236,0.93)'; mx.fillRect(lx, ly, lw, lh); mx.strokeStyle = '#5a3a24'; mx.lineWidth = 2; mx.strokeRect(lx, ly, lw, lh);
      mx.textAlign = 'left'; mx.font = 'bold 17px Georgia, serif'; mx.fillStyle = '#1e1a16'; mx.fillText('Lines', lx + 12, ly + 18);
      ent.forEach((L, i) => { const y = ly + 42 + i * 21; mx.strokeStyle = L.color; mx.lineWidth = 5; mx.setLineDash(L.dash ? [8, 5] : []); mx.beginPath(); mx.moveTo(lx + 12, y); mx.lineTo(lx + 52, y); mx.stroke(); mx.setLineDash([]);
        mx.font = '14px Georgia, serif'; mx.fillStyle = L.custom ? '#6a4a1c' : '#1e1a16'; if (L.custom) mx.font = 'bold 14px Georgia, serif'; mx.fillText(L.name, lx + 62, y); });
      mx.font = 'italic 12px Georgia, serif'; mx.fillText('Red dot = train · gold arrow = you. Tap a station to jump there.', lx + 12, ly + 42 + ent.length * 21 + 4); }
    const WX = Object.values(ALL).filter(st => STOPS[st.key][3].world), INS = {x: 14, y: MAPH - 330, w: 420, h: 316};
    const insXY = p => [INS.x + 20 + (p[0] + 4200) / 3150 * (INS.w - 40), INS.y + 44 + (p[1] + 1900) / 2100 * (INS.h - 64)];
    { mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = 'rgba(250,244,228,0.95)'; mx.fillRect(INS.x, INS.y, INS.w, INS.h); mx.strokeStyle = '#3a3f4a'; mx.lineWidth = 2; mx.strokeRect(INS.x, INS.y, INS.w, INS.h);
      mx.textAlign = 'left'; mx.fillStyle = '#1e1a16'; mx.font = 'bold 17px Georgia, serif'; mx.fillText('World Express (imagined) - from Westerly', INS.x + 12, INS.y + 20);
      mx.strokeStyle = '#3a3f4a'; mx.lineWidth = 3; mx.setLineDash([7, 4]); mx.beginPath(); SEG.wx1.S.forEach((q, i) => { const [a, b] = insXY([q.x, q.z]); i ? mx.lineTo(a, b) : mx.moveTo(a, b); }); mx.stroke(); mx.setLineDash([]);
      mx.font = '13px Georgia, serif'; for (const st of WX) { const [a, b] = insXY(st.p); mx.fillStyle = '#7a1e16'; mx.beginPath(); mx.arc(a, b, 4.5, 0, 7); mx.fill(); mx.fillStyle = '#1e1a16'; mx.textAlign = a > INS.x + INS.w - 110 ? 'right' : 'left'; mx.fillText(st.name, a + (mx.textAlign === 'right' ? -7 : 7), b - 7); } }
    const mtex = new T.CanvasTexture(mc); mtex.colorSpace = T.SRGBColorSpace; mtex.anisotropy = 8;
    const maps = [], MW = 2.1, MH = MW * EH / EW;
    const mapToWorld = (u, v) => [EXT.minX + u * EW, EXT.minZ + (1 - v) * EH];
    function mapClick(u, v) { { const px = u * MAPW, py = (1 - v) * MAPH; if (px > INS.x && px < INS.x + INS.w && py > INS.y && py < INS.y + INS.h) { let b = null, bd2 = 40 * 40; for (const st of WX) { const [a, c] = insXY(st.p), d = (a - px) ** 2 + (c - py) ** 2; if (d < bd2) { bd2 = d; b = st.key; } } if (b) api.go(b); return; } }
      const [wx, wz] = mapToWorld(u, v); let best = null, bd = 30 * 30; for (const st of Object.values(ALL)) { const d = (st.p[0] - wx) ** 2 + (st.p[1] - wz) ** 2; if (d < bd) { bd = d; best = st.key; } }
      if (best) api.go(best); else if (!isWater(wx, wz)) { api.ride(false); ctx.teleport && ctx.teleport(wx, 0, wz, 0); } }
    // keep button text inside its plate: text width = plate width, char size capped at 0.045 m
    function fitBtn(b, w, label) { const t = b.querySelector('a-text'); if (!t) return b; t.setAttribute('width', w * 0.92); t.setAttribute('wrap-count', Math.max(label.length + 2, w * 0.92 / 0.045)); return b; }
    function mapTable(x, z, ry) {
      const tg = new T.Group(); tg.position.set(x, self._ground(x, z), z); tg.rotation.y = ry * D2R; g.add(tg);
      const K = kit(T); K.box(MW + 0.2, 0.12, MH + 0.2, 0x5a3a24, [0, 0.95, 0]); for (const [a, b] of [[-1, -MH / 2], [1, -MH / 2], [-1, MH / 2], [1, MH / 2]]) K.box(0.12, 0.95, 0.12, 0x4a2e1c, [a, 0.47, b]); tg.add(K.build());
      const top = new T.Group(); top.position.set(0, 1.05, 0); top.rotation.x = -Math.PI / 2 + 0.18; tg.add(top);
      const m = new T.Mesh(new T.PlaneGeometry(MW, MH), new T.MeshBasicMaterial({map: mtex, fog: false}));
      const el = document.createElement('a-entity'); el.className = 'btn'; rootEl.appendChild(el);
      const hook = () => { tg.updateMatrix(); top.updateMatrix(); const M = tg.matrix.clone().multiply(top.matrix); M.decompose(el.object3D.position, el.object3D.quaternion, el.object3D.scale); el.setObject3D('mesh', m); };
      if (el.hasLoaded) hook(); else el.addEventListener('loaded', hook, {once: true});
      el.addEventListener('click', e => { const it = e.detail && e.detail.intersection; if (it && it.uv) mapClick(it.uv.x, it.uv.y); });
      const tm = new T.Mesh(new T.SphereGeometry(0.03, 10, 6), new T.MeshBasicMaterial({color: 0xff2a1a, fog: false})); top.add(tm);
      const ym = new T.Mesh(new T.ConeGeometry(0.025, 0.07, 8), new T.MeshBasicMaterial({color: 0xffd700, fog: false})); top.add(ym);
      maps.push({tm, ym});
      const a = ry * D2R, bz = -MH / 2 - 0.45, at = (dx, dy) => [x + Math.cos(a) * dx + Math.sin(a) * bz, dy, z - Math.sin(a) * dx + Math.cos(a) * bz];
      const per = Math.ceil(MENU.length / 2);
      MENU.forEach(([k, label], i) => fitBtn(button(rootEl, label, at((i % per - (per - 1) / 2) * 0.74, 2.5 - Math.floor(i / per) * 0.34), ry, '#FFD700', () => api.go(k), 0.7), 0.7, label));
      fitBtn(button(rootEl, '< Line', at(-1.15, 1.82), ry, '#e8dcc0', () => api.route(state.route - 1), 0.7), 0.7, '< Line');
      fitBtn(button(rootEl, 'Ride this line', at(0, 1.82), ry, '#9ffcff', () => { api.route(state.route); api.ride(true); }, 1.4), 1.4, 'Ride this line');
      fitBtn(button(rootEl, 'Line >', at(1.15, 1.82), ry, '#e8dcc0', () => api.route(state.route + 1), 0.7), 0.7, 'Line >');
      const lab = button(rootEl, 'Line', at(0, 2.9), ry, '#fff4c8', () => {}, 4.4); lab.setAttribute('height', 0.42); maps.push({label: lab});
    }
    const tableNear = (key, dl, dz) => { const fr = frames[key], st = ALL[key], n = spots[key], t = W3(fr, (dl || 7.5) * st.sx, 0, dz ?? -13); mapTable(t[0], t[2], Math.atan2(n.x - t[0], n.z - t[2]) / D2R); };
    for (const k of ['newport', 'tauntonc', 'middleborough', 'provincetown', 'providence', 'wickfordjct']) tableNear(k);
    { const a = spots.southstation, b = spots.kneeland; mapTable((a.x + b.x) / 2 + 4, (a.z + b.z) / 2 + 3, a.yaw / D2R); }
    // welcome kiosk right in front of the arrival spot (Newport): board the train, change line, bird's-eye, and a map table beside it
    { const sp = spots.newport, fx = -Math.sin(sp.yaw), fz = -Math.cos(sp.yaw), rx = Math.cos(sp.yaw), rz = -Math.sin(sp.yaw);
      const P = (f, r, y) => [sp.x + fx * f + rx * r, y, sp.z + fz * f + rz * r], face = q => Math.atan2(sp.x - q[0], sp.z - q[2]) / D2R;
      const k0 = P(3.8, 0.4, 0), ry = face(k0), at = (dr, y) => P(3.8, 0.4 + dr, y);
      const bd = button(rootEl, 'BOARD THE TRAIN & RIDE', at(0, 2.14), ry, '#9ffcff', () => { api.route(state.route); api.ride(true); }, 2.0); bd.setAttribute('height', 0.36); fitBtn(bd, 2.0, 'BOARD THE TRAIN & RIDE  ');
      fitBtn(button(rootEl, '< Line', at(-0.95, 1.74), ry, '#e8dcc0', () => api.route(state.route - 1), 0.62), 0.62, '< Line');
      fitBtn(button(rootEl, "Bird's-eye: whole network", at(0, 1.74), ry, '#FFD700', () => api.overview(!state.overview), 1.2), 1.2, "Bird's-eye: whole network");
      fitBtn(button(rootEl, 'Line >', at(0.95, 1.74), ry, '#e8dcc0', () => api.route(state.route + 1), 0.62), 0.62, 'Line >');
      fitBtn(button(rootEl, '< Station', at(-0.65, 1.38), ry, '#e8dcc0', () => api.step(-1), 0.95), 0.95, '< Station');
      fitBtn(button(rootEl, 'Station >', at(0.65, 1.38), ry, '#e8dcc0', () => api.step(1), 0.95), 0.95, 'Station >');
      const lab = button(rootEl, 'Line', at(0, 2.56), ry, '#fff4c8', () => {}, 3.0); lab.setAttribute('height', 0.42); maps.push({label: lab});
      const mt = P(4.6, 3.1, 0); mapTable(mt[0], mt[2], face(mt)); }
    // ---------- the train (Old Colony 4-4-0 + newspaper express car + two coaches) ----------
    const wheelGeo = new T.CylinderGeometry(1, 1, 0.14, 16); wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new T.MeshLambertMaterial({color: 0x8a1f1a}), wheelMat2 = new T.MeshLambertMaterial({color: 0x2a2624});
    const textTex = (t, bg, fg) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 64); x.fillStyle = fg; x.font = 'bold 40px Georgia, serif'; x.textAlign = 'center'; x.fillText(t, 256, 46); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; return tx; };
    function sideText(grp, t, bg, fg, w, y, halfW, z) { const mat = new T.MeshBasicMaterial({map: textTex(t, bg, fg)}); for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(w, w / 8), mat); m.position.set(s * (halfW + 0.02), y, z || 0); m.rotation.y = s * Math.PI / 2; grp.add(m); } }
    const wheels = [];
    function addWheel(grp, r, x, y, z, mat) { const w = new T.Mesh(wheelGeo, mat || wheelMat); w.scale.set(1, r, r); w.position.set(x, y, z); w.userData.r = r; grp.add(w); wheels.push(w); }
    const RT = 0.44;   // rail top
    function loco() {
      const grp = new T.Group(), K = kit(T), BL = 0x46535d, BR = 0x8a6d36, GR = 0x23262a, BK = 0x18191b;
      K.box(1.6, 0.4, 9.5, BK, [0, RT + 0.9, 0.4]);
      K.cyl(0.78, 0.78, 6.0, BL, [0, RT + 2.0, 1.7], 16, [90, 0, 0]); K.cyl(0.82, 0.82, 1.1, BK, [0, RT + 2.0, 4.9], 16, [90, 0, 0]);
      for (const z of [0, 1.5, 3, 4.3]) K.cyl(0.8, 0.8, 0.08, BR, [0, RT + 2.0, z], 16, [90, 0, 0]);
      K.cone(0.75, 1.0, BK, [0, RT + 4.3, 4.6], 10, [180, 0, 0]); K.cyl(0.3, 0.32, 1.1, BK, [0, RT + 3.25, 4.6], 10);   // diamond stack
      K.cyl(0.42, 0.48, 0.8, BR, [0, RT + 3.05, 2.2], 12); K.sph(0.42, BR, [0, RT + 3.45, 2.2], [1, 0.6, 1], 10);         // steam dome
      K.cyl(0.36, 0.4, 0.6, BL, [0, RT + 2.95, 0.6], 10); K.sph(0.36, BL, [0, RT + 3.25, 0.6], [1, 0.6, 1], 8);         // sand dome
      K.box(0.8, 0.75, 0.6, BK, [0, RT + 3.1, 5.1]); K.box(0.82, 0.77, 0.08, BR, [0, RT + 3.1, 5.42]);                   // headlight case
      K.add(new T.ConeGeometry(0.2, 0.3, 8), BR, [0, RT + 3.1, 4.25], [0, 0, 0], [1, 1, 1]);                              // bell
      for (const s of [-1, 1]) { K.cyl(0.32, 0.32, 1.2, BL, [s * 1.05, RT + 1.25, 3.7], 10, [90, 0, 0]); K.box(0.06, 0.12, 4.2, 0x8a8a8a, [s * 1.25, RT + 0.85, -0.8]); }
      K.add(new T.ConeGeometry(1.0, 1.3, 4), 0x6b2a20, [0, RT + 0.65, 6.0], [-62, 45, 0], [1.25, 1, 0.5]);               // cowcatcher
      // cab (open sides so riders can see out)
      K.box(2.6, 0.12, 3.0, 0x4a3626, [0, RT + 1.1, -2.6]); K.box(2.6, 1.0, 0.12, GR, [0, RT + 1.6, -1.1]); K.box(2.6, 0.25, 0.12, GR, [0, RT + 3.45, -1.1]);
      for (const [x, z] of [[-1.25, -1.15], [1.25, -1.15], [-1.25, -4.05], [1.25, -4.05]]) K.box(0.14, 2.5, 0.14, GR, [x, RT + 2.3, z]);
      for (const s of [-1, 1]) K.box(0.08, 0.9, 2.9, GR, [s * 1.27, RT + 1.6, -2.6]);
      K.box(2.9, 0.14, 3.3, 0x3a2a1e, [0, RT + 3.6, -2.6]); K.box(0.9, 0.9, 0.5, BK, [0, RT + 1.7, -1.4]);
      grp.add(K.build());
      for (const z of [-0.6, -2.3]) for (const s of [-1, 1]) addWheel(grp, 0.82, s * 0.72, RT + 0.82, z);
      for (const z of [3.0, 4.3]) for (const s of [-1, 1]) addWheel(grp, 0.4, s * 0.72, RT + 0.4, z, wheelMat2);
      sideText(grp, '12', '#23262a', '#c9a45a', 0.9, RT + 2.6, 1.3, -2.6);
      return grp;
    }
    function tender() { const grp = new T.Group(), K = kit(T); K.box(2.6, 1.6, 5.6, 0x23262a, [0, RT + 1.8, 0]); K.box(2.7, 0.12, 5.7, 0x8a6d36, [0, RT + 2.62, 0]); K.box(2.2, 0.5, 2.6, 0x151515, [0, RT + 2.75, 1.2], [8, 0, 0]); K.box(1.8, 0.4, 5.6, 0x1c1c1c, [0, RT + 0.85, 0]);
      grp.add(K.build()); for (const z of [-1.9, -1.0, 1.0, 1.9]) for (const s of [-1, 1]) addWheel(grp, 0.42, s * 0.72, RT + 0.42, z, wheelMat2); sideText(grp, 'OLD COLONY', '#23262a', '#c9a45a', 4.2, RT + 1.9, 1.3); return grp; }
    function car(kind) { const grp = new T.Group(), K = kit(T), c = kind === 'news' ? 0x4a2418 : 0x5a2c1c, L = 15.5;
      K.box(2.8, 2.4, L, c, [0, RT + 2.2, 0]); K.box(1.9, 0.5, L - 1, c, [0, RT + 3.65, 0]); K.box(3.0, 0.12, L + 0.3, 0x3a2a24, [0, RT + 3.45, 0]); K.box(2.0, 0.1, L - 0.8, 0x3a2a24, [0, RT + 3.95, 0]);
      K.box(2.2, 0.5, L - 2, 0x1c1c1c, [0, RT + 0.8, 0]);
      for (const z of [-L / 2 - 0.4, L / 2 + 0.4]) { K.box(2.6, 0.12, 0.9, 0x3a2a24, [0, RT + 1.05, z]); for (const s of [-1, 1]) K.box(0.06, 1, 0.06, 0x8a6d36, [s * 1.2, RT + 1.6, z]); }
      if (kind === 'news') { for (const s of [-1, 1]) K.box(0.06, 2, 2.2, 0x4a1c16, [s * 1.42, RT + 2.1, 0]); }
      else for (let z = -L / 2 + 1.2; z < L / 2 - 0.8; z += 1.25) for (const s of [-1, 1]) K.box(0.06, 0.8, 0.75, 0xe9c97a, [s * 1.42, RT + 2.55, z]);
      grp.add(K.build()); for (const z of [-L / 2 + 1.4, -L / 2 + 2.9, L / 2 - 2.9, L / 2 - 1.4]) for (const s of [-1, 1]) addWheel(grp, 0.45, s * 0.72, RT + 0.45, z, wheelMat2);
      sideText(grp, kind === 'news' ? 'NEWSPAPER EXPRESS' : 'OLD COLONY', kind === 'news' ? '#4a2418' : '#5a2c1c', '#c9a45a', 6.5, RT + 1.5, 1.4, 0); return grp; }
    const cars = [[loco(), 0], [tender(), -6.6], [car('news'), -16.4], [car('coach'), -33], [car('coach'), -49.6]];
    cars.forEach(([m]) => g.add(m));
    // smoke puffs
    const pc = document.createElement('canvas'); pc.width = pc.height = 64; { const x = pc.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,232,226,1)'); gr.addColorStop(1, 'rgba(235,232,226,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
    const ptex = new T.CanvasTexture(pc), puffs = [];
    for (let i = 0; i < 16; i++) { const sp = new T.Sprite(new T.SpriteMaterial({map: ptex, transparent: true, depthWrite: false, opacity: 0})); sp.userData.t = 99; g.add(sp); puffs.push(sp); }
    let puffI = 0, puffT = 0;

    // ---------- train state (route-based) ----------
    const SPEEDS = [0, 0.25, 0.5, 1, 2, 4, 8, 16];
    const state = {si: 3, dir: 1, vmax: 18, view: 'scenic', cur: 0, route: 0, Rr: RT_[0], s: 50, v: 0, wait: 6, nextStop: 0, riding: false, pendingAlt: false, overview: false, narrow: false};
    const S0 = 50;
    let stops = [];
    const routeObj = i => (state.pendingAlt && RT_[i + 'k']) || RT_[i];
    function stopsFor(Rr) {   // the train halts at the major stations and every few ordinary depots on the route
      const ent = Object.entries(Rr.st).filter(([k, v]) => ALL[k] && !ALL[k].junction && v > S0 + 20 && v < Rr.L - 30).sort((a, b) => a[1] - b[1]);
      const out = []; let n = 0; for (const [k, v] of ent) { const st = ALL[k]; if (!(st.major || (st.style !== 'halt' && (n++ % 3 === 0)))) continue; if (out.length && v + 12 - out[out.length - 1] < 60) continue; out.push(v + 12); }
      return out.concat([Rr.L - 6.5]); }
    function setRoute(i, keepS) {
      i = ((i % ROUTES.length) + ROUTES.length) % ROUTES.length; state.route = i; state.Rr = routeObj(i); state.narrow = !!ROUTES[i].narrow;
      const sc = state.narrow ? 0.72 : 1; for (const [m] of cars) m.scale.set(sc, sc, sc);
      stops = stopsFor(state.Rr); if (!keepS) { state.s = S0 * sc; state.v = 0; state.wait = 4; state.nextStop = 0; } lastTh = null; placeTrain(0);
    }
    const posAt = (Rr, s) => { const a = Rr.at(s + 3), b = Rr.at(s - 3), q = Rr.at(s); return {x: q.x, z: q.z, th: Math.atan2(a.x - b.x, a.z - b.z)}; };
    let lastTh = null;
    const tmp = new T.Vector3(), rigP = new T.Vector3();
    const rig = () => ctx.rig ? ctx.rig() : (document.querySelector('#rig') || {}).object3D;
    function placeTrain(dt) {
      const sc = state.narrow ? 0.72 : 1;
      for (const [m, o] of cars) { const p = posAt(state.Rr, Math.max(0, state.s + o * sc)); m.position.set(p.x, 0, p.z); m.rotation.y = p.th; }
      const dr = state.v * dt; for (const w of wheels) w.rotation.x += dr / (w.userData.r * sc);
    }
    let lodT = 0;
    function move(dt) {
      const sc0 = state.narrow ? 0.72 : 1;
      if (state.wait > 0) { state.wait -= dt; state.v = 0;
        if (state.wait <= 0 && state.dir < 0 && state.s <= S0 * sc0 + 0.6) { state.dir = 1; state.nextStop = 0; }
        if (state.wait <= 0 && state.s >= state.Rr.L - 8) { state.Rr = routeObj(state.route); stops = stopsFor(state.Rr); state.s = S0 * (state.narrow ? 0.72 : 1); state.nextStop = 0; state.wait = 6; lastTh = null; if (state.riding) api.ride(true, true); }
      } else if (state.dir < 0) {   // reverse: back up to the previous stop
        let tgt = S0 * sc0; for (let i = stops.length - 1; i >= 0; i--) if (stops[i] < state.s - 0.5) { tgt = stops[i]; break; }
        const dist = state.s - tgt, vmax = state.vmax * 0.6 * (state.narrow ? 0.7 : 1), want = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 2.2 * dist)) + 0.6);
        state.v += Math.max(-4, Math.min(2.2, (want - state.v) * 2)) * dt; state.v = Math.max(0, state.v); state.s -= state.v * dt;
        if (state.s <= tgt + 0.3) { state.s = Math.max(state.s, tgt); state.v = 0; state.wait = 5; const j = stops.indexOf(tgt); state.nextStop = j >= 0 ? j + 1 : 0; }
      } else {
        const target = stops[state.nextStop] ?? state.Rr.L - 6.5, dist = target - state.s, vmax = state.vmax * (state.narrow ? 0.7 : 1);
        const want = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 2.2 * dist)) + 0.6);
        state.v += Math.max(-4, Math.min(2.2, (want - state.v) * 2)) * dt; state.v = Math.max(0, state.v);
        state.s += state.v * dt;
        if (state.s >= target - 0.3) { state.s = Math.min(state.s, target); state.v = 0; state.wait = state.nextStop >= stops.length - 1 ? 14 : 7; state.nextStop++; }
        if (state.pendingAlt !== (state.Rr === RT_[state.route + 'k']) && RT_[state.route + 'k']) { const alt = routeObj(state.route); const ocn2At = state.Rr.st.bjct; if (ocn2At == null || state.s < ocn2At - 30) { state.Rr = alt; stops = stopsFor(alt); } }
      }
    }
    function step(dt) {
      const k = SPEEDS[state.si]; let tt = dt * k; while (tt > 1e-6) { const h = Math.min(tt, 0.1); move(h); tt -= h; }
      placeTrain(dt * k);
      // smoke
      puffT -= dt; const L0 = cars[0][0];
      if (puffT <= 0) { puffT = state.v > 1 ? Math.max(0.09, 0.5 - state.v * 0.025) : 0.6; const p = puffs[puffI++ % puffs.length]; tmp.set(0, RT + 4.6, 4.6).applyMatrix4(L0.matrixWorld); g.worldToLocal(tmp); p.position.copy(tmp); p.userData.t = 0; p.userData.vx = -Math.sin(L0.rotation.y) * state.v * 0.25; p.userData.vz = -Math.cos(L0.rotation.y) * state.v * 0.25; }
      for (const p of puffs) { const t = p.userData.t += dt; if (t > 5) { p.material.opacity = 0; continue; } p.position.y += dt * (1.6 - t * 0.15); p.position.x += (p.userData.vx || 0) * dt; p.position.z += (p.userData.vz || 0) * dt; const sc = 0.8 + t * 1.3; p.scale.set(sc, sc, sc); p.material.opacity = Math.max(0, 0.75 * (1 - t / 5)); }
      const r = rig();
      if (state.riding && r && state.view === 'cab') { L0.updateMatrixWorld(); tmp.set(0, RT + 3.9, -3.3).applyMatrix4(L0.matrixWorld); r.position.copy(tmp);   // high cab: eye well above the boiler
        const th = L0.rotation.y; if (lastTh != null) r.rotation.y += th - lastTh; else ctx.pitch && ctx.pitch(-0.12); lastTh = th; }
      if (state.riding && r && state.view !== 'cab') {   // scenic observation (default) or aerial network follow
        const VW = state.view === 'aerial' ? [150, 20, 170] : [42, 11, 24], back = state.dir < 0 ? -VW[0] : VW[0];
        const b = posAt(state.Rr, Math.max(0, state.s - back)), bq = {x: b.x, z: b.z, tx: Math.sin(b.th), tz: Math.cos(b.th)};
        if (state.view === 'scenic') { const cs = state.camSide || 1, d0 = GRAND.reduce((m, h) => Math.min(m, Math.hypot(h[0] - b.x, h[1] - b.z)), 1e9);
          if (d0 < 70) { const dA = GRAND.reduce((m, h) => Math.min(m, Math.hypot(h[0] - off(bq, 1, 20)[0], h[1] - off(bq, 1, 20)[1])), 1e9), dB = GRAND.reduce((m, h) => Math.min(m, Math.hypot(h[0] - off(bq, -1, 20)[0], h[1] - off(bq, -1, 20)[1])), 1e9); state.camSide = dA >= dB ? 1 : -1; } else if (!state.camSide) state.camSide = cs; }
        const side = off(bq, state.view === 'scenic' ? (state.camSide || 1) : 1, VW[1]);
        const dHH = state.view === 'scenic' ? GRAND.reduce((m, h) => Math.min(m, Math.hypot(h[0] - side[0], h[1] - side[1])), 1e9) : 1e9;   // over a terminal roof: lift the camera clear
        tmp.set(side[0], VW[2] + (dHH < 26 ? (26 - dHH) * 0.6 : 0), side[1]); g.localToWorld(tmp); const fast = state.v * SPEEDS[state.si] > 35; if (lastTh == null || fast) r.position.copy(tmp); else r.position.lerp(tmp, Math.min(1, dt * 4));
        if (lastTh == null) ctx.pitch && ctx.pitch(-Math.atan2(VW[2] - 3, Math.hypot(VW[0], VW[1])));
        const lp = cars[0][0].position, want = Math.atan2(-(lp.x - side[0]), -(lp.z - side[1]));
        if (lastTh == null) { ctx.face && ctx.face(want); lastTh = 0; } else { let d = want - (state.skyYaw ?? want); d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d; }
        state.skyYaw = want; }
      // map markers
      const tp = cars[0][0].position; let you = null; if (r) { r.getWorldPosition(rigP); you = g.worldToLocal(rigP.clone()); }
      const mu = (x, z) => [Math.max(-MW / 2, Math.min(MW / 2, (x - EXT.minX) / EW * MW - MW / 2)), Math.max(-MH / 2, Math.min(MH / 2, -(z - EXT.minZ) / EH * MH + MH / 2))];
      for (const mk of maps) { if (!mk.tm) continue; const a = mu(tp.x, tp.z); mk.tm.position.set(a[0], a[1], 0.03);
        if (you) { const b2 = mu(you.x, you.z); mk.ym.position.set(b2[0], b2[1], 0.05); const cy = (ctx.camYaw ? ctx.camYaw() : 0) + r.rotation.y; mk.ym.rotation.set(0, 0, cy); } }
      if (you) { sky.position.set(you.x, 0, you.z); far.position.set(you.x, -0.6, you.z); }
      // distance LOD for the scenery chunks
      lodT -= dt; if (lodT <= 0 && you) { lodT = 0.4; const vx = state.riding && state.view !== 'cab' ? tp.x : you.x, vz = state.riding && state.view !== 'cab' ? tp.z : you.z, R2 = (you.y > 120 || state.overview) ? 1e12 : 720 * 720;
        for (const c of chunks.values()) { const [cx, cz] = c.userData.c; c.visible = (cx - vx) ** 2 + (cz - vz) ** 2 < R2; } }
    }
    const tickEl = animate(rootEl, step);

    // ---------- API used by the host page / menus ----------
    const routeList = ROUTES.map((r, i) => ({i, id: r.id, name: r.name, narrow: !!r.narrow, boston: !!RT_[i + 'k']}));
    const api = {
      spots, state, SEG, order: ORDER, all: ALL, groups: GROUPED, routes: routeList, lines: LINES, MENU,
      go(key) { const p = spots[key] || spots.newport; const i = ORDER.indexOf(key); if (i >= 0) state.cur = i; api.ride(false); api.overview(false, true); ctx.teleport ? ctx.teleport(p.x, p.y, p.z, p.yaw) : null; ctx.onState && ctx.onState(api); },
      step(dir) { state.cur = (state.cur + dir + ORDER.length) % ORDER.length; api.go(ORDER[state.cur]); },
      jump(key) {   // station jump while riding: move the train to that platform on the current line (false if the line does not call there)
        const v = state.Rr && state.Rr.st[key]; if (v == null) return false; state.dir = 1; state.s = Math.max(S0, Math.min(state.Rr.L - 8, v + 12)); state.v = 0; state.wait = 4;
        state.nextStop = 0; while (state.nextStop < stops.length && stops[state.nextStop] <= state.s + 1) state.nextStop++; lastTh = null; placeTrain(0);
        const i = ORDER.indexOf(key); if (i >= 0) state.cur = i; if (!state.riding) api.ride(true, true); ctx.onState && ctx.onState(api); return true; },
      route(i) { if (typeof i === 'string') i = ROUTES.findIndex(r => r.id === i); setRoute(i); ctx.onState && ctx.onState(api); return state.route; },
      routeName() { return ROUTES[state.route].name; },
      SPEEDS, speedLabel: () => SPEEDS[state.si] === 0 ? 'Paused' : SPEEDS[state.si] + 'x',
      speed(d, abs) { state.si = Math.max(0, Math.min(SPEEDS.length - 1, abs ? d : state.si + d)); ctx.onState && ctx.onState(api); return state.si; },
      reverse(on) { state.dir = (on == null ? state.dir > 0 : on) ? -1 : 1; if (state.dir > 0) { const i = stops.findIndex(v => v > state.s + 0.5); state.nextStop = i < 0 ? stops.length - 1 : i; } state.wait = Math.min(state.wait, 0.3); lastTh = null; ctx.onState && ctx.onState(api); },
      view(v) { if (v === 'sky') v = 'scenic'; state.view = v || ({scenic: 'cab', cab: 'aerial', aerial: 'scenic'})[state.view] || 'scenic'; lastTh = null; state.skyYaw = null; if (state.riding && state.view === 'cab') { const r = rig(); if (r && ctx.face) ctx.face(cars[0][0].rotation.y + Math.PI); } ctx.onState && ctx.onState(api); },
      upcoming() { const Rr = state.Rr; let best = null, bs = 1e9; for (const [k, v] of Object.entries(Rr.st)) { const st = ALL[k]; if (!st || st.junction) continue; const d = v - (state.s - 6); if (d > 0 && d < bs) { bs = d; best = st.name; } } return best; },
      ride(on) { if (on) { api.overview(false, true); state.riding = true; lastTh = null; const L0 = cars[0][0]; const r = rig(); if (r && ctx.face) ctx.face(L0.rotation.y + Math.PI); }
        else state.riding = false; ctx.onState && ctx.onState(api); },
      terminus(which) { state.pendingAlt = which ? which === 'kneeland' : !state.pendingAlt; ctx.onState && ctx.onState(api); },
      skip() { const t = stops[state.nextStop]; if (t != null && state.wait <= 0) state.s = Math.max(state.s, t - 30); else if (state.wait > 0) state.wait = Math.min(state.wait, 0.5); },
      overview(on, quiet) { on = on == null ? !state.overview : on; if (on === state.overview) return; state.overview = on;
        const sc = sceneEl.object3D; sky.visible = !on; if (on) { self._fog = sc.fog; sc.fog = null; state.riding = false; ctx.overview && ctx.overview(true, (EXT.minX + EXT.maxX) / 2 + 60, -650, 1500); } else { if (self._fog) sc.fog = self._fog; ctx.overview && ctx.overview(false); }
        lodT = 0; if (!quiet) ctx.onState && ctx.onState(api); },
      groundAt: (x, z) => self._ground(x, z),
      mapClick,
    };
    api._grand = GRAND; api._wm = wm; api._map = mc; api._isWater = isWater; api._RT = RT_; api._chunks = chunks;
    this.api = api; window.OCR = api;
    this._labelMaps = () => { for (const mk of maps) if (mk.label) { const t = mk.label.querySelector('a-text'); if (t) { t.setAttribute('wrap-count', 92); t.setAttribute('width', 4.2); } if (t) t.setAttribute('value', 'Line ' + (state.route + 1) + '/' + ROUTES.length + ': ' + ROUTES[state.route].name); } };
    const oldOn = ctx.onState; ctx.onState = a => { self._labelMaps(); oldOn && oldOn(a); };
    this.spawn = {...spots.newport}; ROOM.spawn = this.spawn;
    setRoute(0);
    return api;
  },
  unmount() { this.g = null; this._ground = null; delete window.OCR; }
};
export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register && !window.OCR_STANDALONE) window.FP_ROOMS.register('oldcolony', ROOM);
