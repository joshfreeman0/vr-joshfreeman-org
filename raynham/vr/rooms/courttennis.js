// Court tennis rooms (Nov 30 2026): three real-tennis (court tennis) courts built inside the Raynham page by FP_ROOMS
// (contract: vr/ROOMS.md), so Quest never leaves VR. One module, three rooms: ct-charleston, ct-newport, ct-boston.
// Gateway / menus / links: vr/w3d/courttennisgate.js. Procedural and lean: per room ~3 merged meshes (walls+floor, lights/windows,
// netting) plus glass (Charleston), a few canvas panels and laser buttons. No people and no personal names anywhere.
// Court: ~33.5 m x 11.6 m wall to wall; 2.13 m penthouses on three sides (dedans end, gallery side, hazard end); playing floor
// ~29.3 m x 9.5 m; main wall (no penthouse) with the tambour at the hazard end; grille in the hazard-end wall by the main wall;
// galleries under the side penthouse (last, second, door, first, line | line, first, door, second, winning gallery); dedans
// under the service-end penthouse; net 1.52 m at the ends, 0.91 m in the middle; chase lines across the floor.
import {panel, button} from './common.js?v=1';

const L = 33.5, W = 11.6, HL = L / 2, HW = W / 2, PD = 2.13, PH = 2.13, PT = 3.2;
const GX = -HW + PD, ZS = HL - PD, ZH = -(HL - PD), MX = HW;       // gallery wall face, dedans wall face, hazard wall face, main wall
const SILL = 0.9, TOP = 1.95, WT = 0.15;
const GAL = [   // side galleries [z0, z1, door?] from the dedans end to the hazard end
  [12.3, 14.4, 0], [9.6, 11.9, 0], [8.0, 9.2, 1], [4.0, 7.6, 0], [0.3, 3.6, 0],
  [-3.6, -0.3, 0], [-7.6, -4.0, 0], [-9.2, -8.0, 1], [-11.9, -9.6, 0], [-14.4, -12.3, 0]];
const DED = [-2.0, 4.6];                    // dedans opening (x)
const GRILLE = [4.5, 5.45, 0.95, 1.9];      // grille opening in the hazard-end wall (x0, x1, y0, y1)
const TAMB = {z0: -13.45, z1: -12.0, d: 0.46, h: 2.4};
const LZ0 = HL + 0.3;                       // lounge starts behind the service-end wall

const CLUBS = {
  'ct-charleston': {key: 'charleston', title: 'Charleston Racquet Club', short: 'Charleston',
    floor: 0x5b6976, line: 0xe9ece6, wall: 0x8d9091, wallUp: 0x9a9c9b, upFrom: 99, H: 10.2, pent: 0x6c7176, trim: 0x2a2d31, spect: 0x4d5257,
    roof: 'led', bg: 0x101215, lounge: {floor: 0x55595d, wall: 0xdcdcd8, ceil: 0xe8e8e4, H: 3.4, D: 4.6, halfW: 7.4}, squash: true,
    hemi: [0xf4f7ff, 0x50555c, 1.05], dir: 0.8},
  'ct-newport': {key: 'newport', title: 'National Tennis Club', short: 'Newport',
    floor: 0x6e3326, line: 0xf1e9d6, wall: 0x22362c, wallUp: 0xd8cdb0, upFrom: 5.6, H: 8.0, pent: 0x2b3d33, trim: 0x4a3220, spect: 0x6a4a30,
    roof: 'timber', bg: 0x0d0b09, lounge: {floor: 0x6e4e32, wall: 0x6b4a2e, ceil: 0xd9ccb0, H: 3.2, D: 4.4, halfW: HW},
    hemi: [0xfff3e2, 0x4a3a2c, 1.1], dir: 0.85},
  'ct-boston': {key: 'boston', title: 'The Tennis & Racquet Club', short: 'Boston',
    floor: 0x4c5355, line: 0xe6e3d6, wall: 0x3a4442, wallUp: 0xcfc5ad, upFrom: 6.2, H: 10.0, pent: 0x2f3834, trim: 0x2c4136, spect: 0x5a3e28,
    roof: 'skylight', bg: 0x0b0d0c, lounge: {floor: 0x6a4b30, wall: 0x2f4a3c, ceil: 0xd6cdb6, H: 3.3, D: 4.4, halfW: HW},
    hemi: [0xf6f3ea, 0x3c4440, 1.1], dir: 0.85}
};

const PANELS = {
  'ct-charleston': ['Charleston Racquet Club',
    '2045 Meeting Street Road, on the upper peninsula of Charleston, South Carolina.',
    'A new racquet club built around one court tennis (real tennis) court, with singles squash courts including a blue glass competition court, hardball doubles squash and outdoor padel.',
    'The court tennis court was agreed with the U.S. Court Tennis Preservation Foundation at the end of 2024, after more than ten years of planning, and the club opened in its new home on Meeting Street.',
    'This room is a model built from photos of the new facility, not an exact survey.'],
  'ct-newport': ['National Tennis Club, Newport',
    'The Court Tennis Building at the International Tennis Hall of Fame, the historic 1880 social and sporting club in Newport, Rhode Island.',
    'Built in 1880 as part of the club, the first major commission of McKim, Mead & White. Fires in 1945 and 1946 destroyed the original court; it was rebuilt and rededicated in 1980. The floor and some lower walls still date from 1880.',
    'It is the oldest court tennis court in the United States, one of the few where the public can watch from the upper gallery, and it hosted the 2004 Real Tennis World Championship.',
    'A model for Raynham, not an exact survey.'],
  'ct-boston': ['The Tennis & Racquet Club, Boston',
    '939 Boylston Street, Back Bay, Boston, Massachusetts.',
    'The club was organized in 1902; its clubhouse (1904) was designed by Parker & Thomas (later Parker, Thomas & Rice) in the classical revival style: brick walls in diaper-work panels with glazed terra-cotta trim above a limestone base.',
    'It still has its original court tennis court and racquets court, and is one of the few court tennis courts in New England.',
    'A model for Raynham, not an exact survey.']
};
const HOWTO = ['Court tennis (real tennis)',
  'The original racquet game, played since the Middle Ages in a walled court with sloping penthouse roofs on three sides.',
  'Serve onto the side penthouse from the dedans end. Hitting the ball into the dedans, the grille or the winning gallery wins the point outright.',
  'The tambour is the angled buttress on the main wall. When the ball bounces twice it makes a chase, measured by the lines across the floor; the chase is played off later.',
  'Click the floor to move, or walk with WASD / the left stick. The doors in the gallery wall lead to the spectator side.'];

// ---------- merge kit with world-space (planar) UVs, so one small texture tiles evenly on every wall ----------
function Kit(T) {
  const P = [], D = Math.PI / 180;
  const add = (geo, c, p, r, s) => { const m = new T.Matrix4().compose(new T.Vector3(...(p || [0, 0, 0])),
      new T.Quaternion().setFromEuler(new T.Euler((r ? r[0] : 0) * D, (r ? r[1] : 0) * D, (r ? r[2] : 0) * D, 'YXZ')), new T.Vector3(...(s || [1, 1, 1])));
    P.push([geo, c, m]); };
  const K = {
    add,
    box: (w, h, d, c, p, r) => add(new T.BoxGeometry(w, h, d), c, p, r),
    bb: (x0, y0, z0, x1, y1, z1, c) => { const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0); if (w < 1e-3 || h < 1e-3 || d < 1e-3) return;
      add(new T.BoxGeometry(w, h, d), c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); },
    cyl: (r0, r1, h, c, p, seg, r) => add(new T.CylinderGeometry(r0, r1, h, seg || 8, 1), c, p, r),
    // beam between two points (square section s)
    beam: (a, b, s, c) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz); if (len < 1e-3) return;
      const g = new T.BoxGeometry(s, len, s), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / len, dy / len, dz / len));
      P.push([g, c, new T.Matrix4().compose(new T.Vector3(a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2), q, new T.Vector3(1, 1, 1))]); },
    geo: (g, c) => P.push([g, c, new T.Matrix4()]),
    get n() { return P.length; },
    build(mat, uvs) {
      let n = 0; const list = P.map(([g, c, m]) => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), C = new T.Color();
      const a = new T.Vector3(), b = new T.Vector3(), c3 = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(); let o = 0;
      for (const [q, c] of list) { const A = q.attributes.position.array, cnt = q.attributes.position.count; C.set(c);
        for (let i = 0; i < cnt; i += 3) {
          a.fromArray(A, i * 3); b.fromArray(A, i * 3 + 3); c3.fromArray(A, i * 3 + 6);
          e1.subVectors(b, a); e2.subVectors(c3, a); e1.cross(e2).normalize();
          const ax = Math.abs(e1.x), ay = Math.abs(e1.y), az = Math.abs(e1.z);
          for (let v = 0; v < 3; v++) { const k = (o + i + v), src = (i + v) * 3, x = A[src], y = A[src + 1], z = A[src + 2];
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; nor[k * 3] = e1.x; nor[k * 3 + 1] = e1.y; nor[k * 3 + 2] = e1.z;
            col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b;
            const s = uvs || 2.5; if (ay >= ax && ay >= az) { uv[k * 2] = x / s; uv[k * 2 + 1] = z / s; } else if (ax >= az) { uv[k * 2] = z / s; uv[k * 2 + 1] = y / s; } else { uv[k * 2] = x / s; uv[k * 2 + 1] = y / s; } } }
        o += cnt; q.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeBoundingSphere(); g.computeBoundingBox();
      P.length = 0; return new T.Mesh(g, mat);
    }
  };
  return K;
}
// convex prism (points in x,z, in order) from y0 to y1, sides + top, outward winding
function prism(T, pts, y0, y1) {
  const v = [], cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const tri = (a, b, c, ox, oy, oz) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = ab[1] * ac[2] - ab[2] * ac[1], ny = ab[2] * ac[0] - ab[0] * ac[2], nz = ab[0] * ac[1] - ab[1] * ac[0];
    if (nx * ox + ny * oy + nz * oz < 0) v.push(...a, ...c, ...b); else v.push(...a, ...b, ...c); };
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2 - cx, mz = (p[1] + q[1]) / 2 - cz;
    tri([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], mx, 0, mz); tri([p[0], y0, p[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], mx, 0, mz); }
  for (let i = 1; i < pts.length - 1; i++) tri([pts[0][0], y1, pts[0][1]], [pts[i][0], y1, pts[i][1]], [pts[i + 1][0], y1, pts[i + 1][1]], 0, 1, 0);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g;
}
function noiseTex(T) {   // soft plaster / slate mottling, tiled
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
  x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { const r = 4 + Math.random() * 26, g = 205 + Math.random() * 50 | 0; x.fillStyle = `rgba(${g},${g},${g},0.10)`;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { x.beginPath(); x.arc(Math.random() * 0 + (i * 97 % N) + dx, (i * 57 % N) + dy, r, 0, 6.283); x.fill(); } }
  const id = x.getImageData(0, 0, N, N), d = id.data; for (let i = 0; i < d.length; i += 4) { const k = (Math.random() - 0.5) * 16; d[i] += k; d[i + 1] += k; d[i + 2] += k; }
  x.putImageData(id, 0, 0);
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function netTex(T) {
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
  x.clearRect(0, 0, N, N); x.strokeStyle = 'rgba(28,28,28,0.95)'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(0, N / 2); x.lineTo(N, N / 2); x.moveTo(N / 2, 0); x.lineTo(N / 2, N); x.stroke();
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}

// ---------- walkable areas (room-local) ----------
function areas(cfg) {
  const m = 0.24, R = [
    [GX + m, ZH + m, MX - m, ZS - m],                          // playing floor
    [-HW + m, ZH + 0.25, GX - WT - m, HL - m],                 // gallery corridor under the side penthouse
    [-HW + m, ZS + WT + m, MX - m, HL - m],                    // dedans
    [-0.95, HL - 0.6, 0.95, LZ0 + 0.6],                        // door: dedans -> lounge
    [-cfg.lounge.halfW + m, LZ0 + m, cfg.lounge.halfW - m, LZ0 + cfg.lounge.D - m]];   // lounge
  for (const [z0, z1, door] of GAL) if (door) R.push([GX - WT - 0.6, z0 + 0.22, GX + 0.6, z1 - 0.22]);
  if (cfg.squash) { const z0 = LZ0 + cfg.lounge.D, z1 = z0 + 0.15 + 9.75;
    for (const [x0, x1] of SQ) { R.push([x0 + m, z0 + 0.15 + m, x1 - m, z1 - m]); const cx = (x0 + x1) / 2; R.push([cx - 0.42, z0 - 0.6, cx + 0.42, z0 + 0.8]); } }
  const holes = [[MX - TAMB.d - 0.3, TAMB.z0 - 0.25, MX + 1, TAMB.z1 + 0.25]];
  return {R, holes};
}
const SQ = [[-6.9, -0.5], [0.5, 6.9]];   // two singles squash courts, 6.4 m wide (Charleston)
const inR = (r, x, z) => x > r[0] && x < r[2] && z > r[1] && z < r[3];

function buildRoom(name, T, g, rootEl, ctx) {
  const cfg = CLUBS[name], K = Kit(T), GK = Kit(T), NK = Kit(T), CK = Kit(T);   // lit, glow, netting, glass
  const H = cfg.H, wallC = y => (y < cfg.upFrom ? cfg.wall : cfg.wallUp);
  // wall slab between x0..x1, z0..z1, y0..y1, two-tone at upFrom
  const wall = (x0, y0, z0, x1, y1, z1) => { if (y0 < cfg.upFrom && y1 > cfg.upFrom) { K.bb(x0, y0, z0, x1, cfg.upFrom, z1, cfg.wall); K.bb(x0, cfg.upFrom, z0, x1, y1, z1, cfg.wallUp);
      K.bb(x0 - (x1 - x0 < 1 ? 0.03 : 0), cfg.upFrom - 0.08, z0 - (z1 - z0 < 1 ? 0.03 : 0), x1 + (x1 - x0 < 1 ? 0.03 : 0), cfg.upFrom + 0.04, z1 + (z1 - z0 < 1 ? 0.03 : 0), cfg.trim); }
    else K.bb(x0, y0, z0, x1, y1, z1, wallC(y0)); };
  // ---- floors
  K.bb(GX, -0.12, ZH, MX, 0, ZS, cfg.floor);                                   // playing floor
  K.bb(-HW, -0.12, ZH - 0.15, GX, 0, HL, cfg.spect);                            // gallery corridor
  K.bb(GX, -0.12, ZS, MX, 0, HL, cfg.spect);                                    // dedans
  K.bb(GX - 0.1, -0.12, -HL, MX, 0, ZH - 0.15, cfg.pent);                       // under the hazard penthouse (closed)
  // floor lines: chases across both halves, service + pass lines on the hazard side, centre line under the net
  const LW = 0.05, LY = 0.006, line = (x0, z0, x1, z1) => K.bb(x0, 0, z0, x1, LY, z1, cfg.line);
  const chases = []; for (let k = 1; k <= 6; k++) chases.push(k * 0.914); for (let d = 6 * 0.914 + 1.83; d < ZS - 1.2; d += 1.83) chases.push(d);
  for (const d of chases) { line(GX, ZS - d - LW / 2, MX, ZS - d + LW / 2); if (d < 4 * 0.914 + 0.1 || d > 8) line(GX, ZH + d - LW / 2, MX, ZH + d + LW / 2); }
  line(GX, -LW / 2, MX, LW / 2);
  const PASS = ZH + 6.4; line(GX + 2.95 - LW / 2, ZH, GX + 2.95 + LW / 2, PASS); line(GX, PASS - LW / 2, GX + 2.95, PASS + LW / 2);
  // ---- outer walls
  wall(MX, 0, -HL - 0.3, MX + 0.3, H, HL + 0.3);                               // main wall
  wall(-HW - 0.3, 0, -HL - 0.3, -HW, H, HL + 0.3);                             // gallery-side outer wall
  wall(-HW, 0, -HL - 0.3, MX, H, -HL);                                          // hazard end
  wall(-HW, 0, HL, -1.2, H, HL + 0.3); wall(1.2, 0, HL, MX, H, HL + 0.3); wall(-1.2, 2.45, HL, 1.2, H, HL + 0.3);   // service end, door to the lounge
  K.bb(-1.3, 0, HL - 0.02, -1.2, 2.5, HL + 0.32, cfg.trim); K.bb(1.2, 0, HL - 0.02, 1.3, 2.5, HL + 0.32, cfg.trim); K.bb(-1.3, 2.45, HL - 0.02, 1.3, 2.55, HL + 0.32, cfg.trim);
  // ---- penthouse faces (court side, 2.13 m) with openings
  const NETY0 = SILL, NETY1 = TOP;
  let z = ZH - WT; const gal = GAL.slice().sort((a, b) => a[0] - b[0]);
  for (const [z0, z1, door] of gal) {
    K.bb(GX - WT, 0, z, GX, PH, z0, cfg.pent);                                  // pier
    if (!door) { K.bb(GX - WT, 0, z0, GX, SILL, z1, cfg.pent); NK.add(new T.PlaneGeometry(z1 - z0, NETY1 - NETY0), 0xffffff, [GX - WT / 2, (NETY0 + NETY1) / 2, (z0 + z1) / 2], [0, 90, 0]);
      K.bb(GX - WT - 0.04, SILL - 0.04, z0, GX + 0.04, SILL, z1, cfg.trim); }
    K.bb(GX - WT, TOP, z0, GX, PH, z1, cfg.pent); z = z1; }
  K.bb(GX - WT, 0, z, GX, PH, ZS + WT, cfg.pent);
  K.bb(GX - WT - 0.12, 0, -0.2, GX + 0.02, 1.62, 0.2, cfg.trim);                // net post
  // dedans wall
  K.bb(GX, 0, ZS, DED[0], PH, ZS + WT, cfg.pent); K.bb(DED[1], 0, ZS, MX, PH, ZS + WT, cfg.pent);
  K.bb(DED[0], 0, ZS, DED[1], SILL, ZS + WT, cfg.pent); K.bb(DED[0], TOP, ZS, DED[1], PH, ZS + WT, cfg.pent);
  K.bb(DED[0], SILL - 0.04, ZS - 0.04, DED[1], SILL, ZS + WT + 0.04, cfg.trim);
  NK.add(new T.PlaneGeometry(DED[1] - DED[0], NETY1 - NETY0), 0xffffff, [(DED[0] + DED[1]) / 2, (NETY0 + NETY1) / 2, ZS + WT / 2], null);
  // hazard-end wall with the grille
  const [gx0, gx1, gy0, gy1] = GRILLE;
  K.bb(GX - WT, 0, ZH - WT, gx0, PH, ZH, cfg.pent); K.bb(gx1, 0, ZH - WT, MX, PH, ZH, cfg.pent);
  K.bb(gx0, 0, ZH - WT, gx1, gy0, ZH, cfg.pent); K.bb(gx0, gy1, ZH - WT, gx1, PH, ZH, cfg.pent);
  K.bb(gx0, gy0, ZH - 0.8, gx1, gy1, ZH - 0.7, 0x16110c); K.bb(gx0 - 0.02, gy0 - 0.02, ZH - 0.8, gx0, gy1 + 0.02, ZH - WT, 0x1c1814);
  K.bb(gx1, gy0 - 0.02, ZH - 0.8, gx1 + 0.02, gy1 + 0.02, ZH - WT, 0x1c1814); K.bb(gx0, gy0 - 0.02, ZH - 0.8, gx1, gy0, ZH - WT, 0x1c1814); K.bb(gx0, gy1, ZH - 0.8, gx1, gy1 + 0.02, ZH - WT, 0x1c1814);
  // tambour on the main wall
  K.geo(prism(T, [[MX, TAMB.z1], [MX - TAMB.d, TAMB.z0 + 0.15], [MX - TAMB.d, TAMB.z0], [MX, TAMB.z0]], 0, TAMB.h), cfg.wall);
  // ---- penthouse roofs (sloping from 2.13 m at the court face to 3.2 m at the outer wall)
  const rl = Math.hypot(PD, PT - PH), ra = Math.atan2(PT - PH, PD) * 180 / Math.PI, ry = (PH + PT) / 2 + 0.06;
  K.box(rl, 0.12, ZS - ZH + 0.02, cfg.pent, [(GX - HW) / 2, ry, 0], [0, 0, -ra]);
  K.box(W + 0.02, 0.12, rl, cfg.pent, [0, ry, (ZS + HL) / 2], [-ra, 0, 0]);
  K.box(W + 0.02, 0.12, rl, cfg.pent, [0, ry, (ZH - HL) / 2], [ra, 0, 0]);
  K.bb(GX - 0.06, PH - 0.02, ZH, GX + 0.05, PH + 0.08, ZS, cfg.trim); K.bb(GX, PH - 0.02, ZS - 0.05, MX, PH + 0.08, ZS + 0.06, cfg.trim); K.bb(GX, PH - 0.02, ZH - 0.06, MX, PH + 0.08, ZH + 0.05, cfg.trim);
  // spectators' benches (galleries and dedans)
  for (const [x, x2] of [[-5.3, -3.2], [-3.0, -1.5], [1.5, 3.0], [3.2, 5.4]]) { K.bb(x, 0.42, HL - 0.6, x2, 0.48, HL - 0.15, cfg.trim); K.bb(x + 0.1, 0, HL - 0.5, x + 0.2, 0.42, HL - 0.25, cfg.trim); K.bb(x2 - 0.2, 0, HL - 0.5, x2 - 0.1, 0.42, HL - 0.25, cfg.trim); }
  for (const [z0, z1, door] of GAL) if (!door) K.bb(-HW + 0.05, 0.42, z0 + 0.2, -HW + 0.5, 0.48, z1 - 0.2, cfg.trim);
  // ---- the net (sags from 1.52 m at the ends to 0.91 m in the middle)
  const nw = MX - GX, ng = new T.PlaneGeometry(nw, 1.52, 16, 1), np = ng.attributes.position;
  for (let i = 0; i < np.count; i++) { if (np.getY(i) > 0) { const t = (np.getX(i) + nw / 2) / nw; np.setY(i, 0.91 + 0.61 * Math.pow(2 * t - 1, 2) - 0.76); } }
  NK.add(ng, 0xffffff, [(GX + MX) / 2, 0.76, 0], null);
  for (let i = 0; i < 16; i++) { const t0 = i / 16, t1 = (i + 1) / 16, h = t => 0.91 + 0.61 * Math.pow(2 * t - 1, 2); K.beam([GX + nw * t0, h(t0), 0], [GX + nw * t1, h(t1), 0], 0.025, 0xf0eee6); }
  // ---- upper structure per club
  roof(cfg, T, K, GK);
  // ---- lounge behind the dedans
  const lo = cfg.lounge, LD = lo.D, LZ1 = LZ0 + LD, lw = lo.halfW;
  K.bb(-lw, -0.12, LZ0, lw, 0, LZ1, lo.floor); K.bb(-lw - 0.3, 0, HL, -lw, lo.H, LZ1 + 0.3, lo.wall); K.bb(lw, 0, HL, lw + 0.3, lo.H, LZ1 + 0.3, lo.wall);
  K.bb(-lw - 0.3, lo.H, HL, lw + 0.3, lo.H + 0.15, LZ1 + 0.3, lo.ceil);
  if (lw > HW) { K.bb(-lw, 0, HL, -HW, lo.H, LZ0, lo.wall); K.bb(HW, 0, HL, lw, lo.H, LZ0, lo.wall); }
  for (let x = -lw + 1.4; x < lw - 1; x += 2.8) GK.bb(x - 0.5, lo.H - 0.02, LZ0 + LD / 2 - 0.08, x + 0.5, lo.H - 0.005, LZ0 + LD / 2 + 0.08, 0xfff6e6);
  if (cfg.squash) squash(cfg, T, K, GK, CK, LZ1);
  else { K.bb(-lw, 0, LZ1, lw, lo.H, LZ1 + 0.3, lo.wall); for (let x = -lw + 0.6; x < lw - 0.6; x += 1.2) K.bb(x, 0.1, LZ1 - 0.03, x + 0.06, lo.H - 0.1, LZ1, cfg.trim);   // panelled end wall
    K.bb(-3.4, 0.42, LZ1 - 0.7, -0.6, 0.48, LZ1 - 0.2, cfg.trim); K.bb(0.6, 0.42, LZ1 - 0.7, 3.4, 0.48, LZ1 - 0.2, cfg.trim); }
  if (cfg.key === 'newport') {   // public upper gallery over the dedans
    K.bb(-HW, 4.2, HL - 1.7, MX, 4.35, HL, cfg.trim); K.bb(-HW, 4.35, HL - 1.74, MX, 5.35, HL - 1.66, 0x3a2818);
    for (let x = -HW + 0.4; x < MX; x += 0.6) K.bb(x, 4.35, HL - 1.72, x + 0.05, 5.3, HL - 1.68, 0x3a2818); }
  // ---- meshes
  const tex = noiseTex(T), netT = netTex(T);
  const lit = K.build(new T.MeshLambertMaterial({vertexColors: true, map: tex}), 2.4); lit.name = 'ct-lit'; g.add(lit);
  const glow = GK.build(new T.MeshBasicMaterial({vertexColors: true, fog: false}), 3); glow.name = 'ct-glow'; g.add(glow);
  const nets = NK.build(new T.MeshLambertMaterial({map: netT, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0xffffff}), 0.11); nets.name = 'ct-net'; nets.renderOrder = 2; g.add(nets);
  let glass = null; if (CK.n) { glass = CK.build(new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, fog: false}), 3); glass.name = 'ct-glass'; glass.renderOrder = 3; g.add(glass); }
  return {lit, glow, nets, glass, tris: [lit, glow, nets, glass].reduce((s, m) => s + (m ? m.geometry.attributes.position.count / 3 : 0), 0)};
}

function roof(cfg, T, K, GK) {
  const H = cfg.H, bays = []; for (let z = -HL + 1.6; z <= HL - 1.5; z += 3.35) bays.push(z);
  if (cfg.roof === 'led') {   // Charleston: dark steel trusses, rows of bright rectangular LED fittings, small clerestory openings on the main wall
    const top = H + 1.3, steel = 0x26292d;
    K.bb(-HW - 0.3, top, -HL - 0.3, HW + 0.3, top + 0.2, HL + 0.3, 0x1b1e22);
    K.bb(-HW - 0.3, H, -HL - 0.3, -HW, top, HL + 0.3, 0x2c3034); K.bb(HW, H, -HL - 0.3, HW + 0.3, top, HL + 0.3, 0x2c3034);
    K.bb(-HW, H, -HL - 0.3, HW, top, -HL, 0x2c3034); K.bb(-HW, H, HL, HW, top, HL + 0.3, 0x2c3034);
    for (const z of bays) { const yb = H - 0.3, yt = top - 0.05; K.bb(-HW, yb - 0.09, z - 0.08, HW, yb + 0.09, z + 0.08, steel); K.bb(-HW, yt - 0.18, z - 0.08, HW, yt, z + 0.08, steel);
      const n = 8; for (let i = 0; i < n; i++) { const x0 = -HW + W * i / n, x1 = -HW + W * (i + 1) / n; K.beam([x0, yb, z], [x0, yt - 0.1, z], 0.07, steel); K.beam([x0, i % 2 ? yb : yt - 0.1, z], [x1, i % 2 ? yt - 0.1 : yb, z], 0.06, steel); } }
    for (const x of [-4.2, -1.4, 1.4, 4.2]) K.bb(x - 0.06, top - 0.24, -HL, x + 0.06, top - 0.05, HL, steel);
    for (const x of [-2.4, 1.07, 4.4]) for (let z = -HL + 2.2; z < HL - 1.5; z += 2.3) { K.bb(x - 0.82, H - 0.66, z - 0.24, x + 0.82, H - 0.58, z + 0.24, 0x1d2024); GK.bb(x - 0.75, H - 0.69, z - 0.18, x + 0.75, H - 0.665, z + 0.18, 0xffffff);
      K.beam([x, H - 0.58, z], [x, H - 0.3, z], 0.02, 0x111111); }
    for (let z = -HL + 2.2; z < HL - 1.5; z += 2.8) { GK.bb(MX - 0.02, H - 1.35, z - 0.5, MX - 0.005, H - 0.65, z + 0.5, 0xdbe7f1); K.bb(MX - 0.05, H - 1.4, z - 0.55, MX - 0.0, H - 1.35, z + 0.55, 0x3a3d40); }
    for (let z = -HL + 3.6; z < HL - 1.5; z += 5.6) GK.bb(-HW + 0.005, H - 1.3, z - 0.4, -HW + 0.02, H - 0.7, z + 0.4, 0xdbe7f1);
  } else if (cfg.roof === 'timber') {   // Newport: pitched roof on timber king-post trusses, ridge skylight, clerestory windows both sides
    const rise = 3.4, ang = Math.atan2(rise, HW) * 180 / Math.PI, sl = Math.hypot(HW + 0.3, rise + 0.18), wood = 0x5a3b22;
    K.box(sl, 0.16, L + 0.6, 0x4e3a28, [-(HW + 0.3) / 2, H + rise / 2 + 0.08, 0], [0, 0, ang]); K.box(sl, 0.16, L + 0.6, 0x4e3a28, [(HW + 0.3) / 2, H + rise / 2 + 0.08, 0], [0, 0, -ang]);
    for (const zz of [-HL - 0.15, HL + 0.15]) { const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute([-HW - 0.3, H, zz, HW + 0.3, H, zz, 0, H + rise, zz, -HW - 0.3, H, zz, 0, H + rise, zz, HW + 0.3, H, zz], 3)); K.geo(gg, cfg.wallUp); }
    for (const s of [-1, 1]) for (let z = -HL + 0.4; z < HL - 0.4; z += 1.55) { const x0 = s * 0.25, x1 = s * 1.65, y = x => H + rise * (1 - Math.abs(x) / HW) - 0.04;
      GK.box(1.42, 0.02, 1.2, 0xf3f6f2, [s * 0.95, (y(x0) + y(x1)) / 2 - 0.02, z + 0.77], [0, 0, -s * ang]); }
    for (const z of bays) { const tie = H - 0.1; K.bb(-HW, tie - 0.14, z - 0.12, HW, tie + 0.14, z + 0.12, wood);
      K.beam([-HW, tie, z], [0, H + rise - 0.2, z], 0.22, wood); K.beam([HW, tie, z], [0, H + rise - 0.2, z], 0.22, wood); K.beam([0, tie, z], [0, H + rise - 0.15, z], 0.2, wood);
      K.beam([0, tie + 0.4, z], [-HW * 0.5, tie + rise * 0.5, z], 0.14, wood); K.beam([0, tie + 0.4, z], [HW * 0.5, tie + rise * 0.5, z], 0.14, wood); }
    for (const x of [-HW * 0.5, HW * 0.5]) K.bb(x - 0.08, H + rise * 0.5 - 0.1, -HL, x + 0.08, H + rise * 0.5 + 0.08, HL, wood);
    for (const z of bays) if (z + 1.67 < HL) for (const s of [-1, 1]) { const x = s * (HW - 0.01), zc = z + 1.67;
      GK.bb(Math.min(x, x - s * 0.015), 5.95, zc - 0.6, Math.max(x, x - s * 0.015), 7.55, zc + 0.6, 0xe7eef0);
      K.bb(Math.min(x, x - s * 0.06), 6.72, zc - 0.62, Math.max(x, x - s * 0.06), 6.78, zc + 0.62, 0x2f2a24); K.bb(Math.min(x, x - s * 0.06), 5.9, zc - 0.03, Math.max(x, x - s * 0.06), 7.6, zc + 0.03, 0x2f2a24); }
  } else {   // Boston: tall arched clerestory windows, green-painted steel girders, big laylight skylight
    const top = H + 0.6, steel = 0x2d4638;
    K.bb(-HW - 0.3, top, -HL - 0.3, HW + 0.3, top + 0.2, HL + 0.3, cfg.wallUp); K.bb(-HW - 0.3, H, -HL - 0.3, -HW, top, HL + 0.3, cfg.wallUp); K.bb(HW, H, -HL - 0.3, HW + 0.3, top, HL + 0.3, cfg.wallUp);
    K.bb(-HW, H, -HL - 0.3, HW, top, -HL, cfg.wallUp); K.bb(-HW, H, HL, HW, top, HL + 0.3, cfg.wallUp);
    GK.bb(-3.8, top - 0.02, -14.6, 3.8, top - 0.005, 14.6, 0xeef1ec);
    for (let x = -3.8; x <= 3.81; x += 1.27) K.bb(x - 0.035, top - 0.12, -14.6, x + 0.035, top - 0.02, 14.6, steel);
    for (let z = -14.6; z <= 14.61; z += 1.46) K.bb(-3.8, top - 0.12, z - 0.035, 3.8, top - 0.02, z + 0.035, steel);
    for (const z of bays) { K.bb(-HW, H - 0.25, z - 0.13, HW, H + 0.55, z + 0.13, steel); K.beam([-HW, H - 0.25, z], [-HW + 1.2, H + 0.3, z], 0.12, steel); K.beam([HW, H - 0.25, z], [HW - 1.2, H + 0.3, z], 0.12, steel); }
    const archR = 0.62, wy0 = 6.9, wy1 = 8.9;
    for (const z of bays) if (z + 1.67 < HL) for (const s of [-1, 1]) { const x = s * (HW - 0.012), zc = z + 1.67;
      GK.bb(Math.min(x, x - s * 0.01), wy0, zc - archR, Math.max(x, x - s * 0.01), wy1, zc + archR, 0xe9eef0);
      GK.add(new T.CircleGeometry(archR, 12, 0, Math.PI), 0xe9eef0, [x, wy1, zc], [0, s * -90, 0]);
      K.bb(Math.min(x, x - s * 0.06), wy0 - 0.12, zc - archR - 0.1, Math.max(x, x - s * 0.06), wy0, zc + archR + 0.1, 0xb9ad94);
      for (const dz of [-0.21, 0.21]) K.bb(Math.min(x, x - s * 0.05), wy0, zc + dz - 0.025, Math.max(x, x - s * 0.05), wy1 + 0.5, zc + dz + 0.025, 0x2b2a26);
      for (const yy of [7.6, 8.3]) K.bb(Math.min(x, x - s * 0.05), yy, zc - archR, Math.max(x, x - s * 0.05), yy + 0.04, zc + archR, 0x2b2a26); }
  }
}

function squash(cfg, T, K, GK, CK, z0) {   // Charleston: glass-backed squash courts with blue walls, seen from the lounge
  const len = 9.75, zb = z0 + 0.15, z1 = zb + len, H = 5.64, roofH = 7.6, lw = cfg.lounge.halfW, blue = 0x1f4f9e, red = 0xc8202a, maple = 0xc9a46a;
  K.bb(-lw - 0.3, 0, z0, -lw, roofH, z1 + 0.3, 0x2c3034); K.bb(lw, 0, z0, lw + 0.3, roofH, z1 + 0.3, 0x2c3034); K.bb(-lw, 0, z1, lw, roofH, z1 + 0.3, 0x2c3034);
  K.bb(-lw - 0.3, roofH, cfg.lounge.H > 0 ? z0 : z0, lw + 0.3, roofH + 0.2, z1 + 0.3, 0x1b1e22);
  K.bb(-lw, cfg.lounge.H, z0 - 0.1, lw, roofH, z0 + 0.05, 0x2c3034);   // bulkhead over the glass
  K.bb(-lw, -0.12, z0, lw, 0, z1, 0x3d4247);
  for (const [x0, x1] of SQ) { const cx = (x0 + x1) / 2;
    K.bb(x0, -0.11, zb, x1, 0.002, z1, maple);
    K.bb(x0, 0, z1 - 0.2, x1, H, z1, blue);                                                     // front wall (blue)
    K.bb(x0, 0.43, z1 - 0.21, x1, 0.48, z1 - 0.2, red); K.bb(x0, 0, z1 - 0.205, x1, 0.43, z1 - 0.2, 0xe9e9e9);   // tin
    K.bb(x0, 1.76, z1 - 0.21, x1, 1.81, z1 - 0.2, red); K.bb(x0, 4.52, z1 - 0.21, x1, 4.57, z1 - 0.2, red);   // service line, out line
    const lnY = 0.006, sl = z1 - 5.44; K.bb(x0, 0, sl - 0.025, x1, lnY, sl + 0.025, red); K.bb(cx - 0.025, 0, zb, cx + 0.025, lnY, sl, red);
    K.bb(x0 + 1.6 - 0.025, 0, sl - 1.6, x0 + 1.6 + 0.025, lnY, sl, red); K.bb(x0, 0, sl - 1.6 - 0.025, x0 + 1.6, lnY, sl - 1.6 + 0.025, red);
    K.bb(x1 - 1.6 - 0.025, 0, sl - 1.6, x1 - 1.6 + 0.025, lnY, sl, red); K.bb(x1 - 1.6, 0, sl - 1.6 - 0.025, x1, lnY, sl - 1.6 + 0.025, red);
    for (const sx of [x0, x1]) { CK.bb(sx - 0.01, 0, zb, sx + 0.01, H, z1 - 0.2, 0xbfd8ea); K.bb(sx - 0.03, H - 0.05, zb, sx + 0.03, H, z1, 0x9aa3ab); K.bb(sx - 0.03, 0, zb, sx + 0.03, 0.06, z1, 0x9aa3ab); }
    CK.bb(x0, 0, zb - 0.01, cx - 0.45, H, zb + 0.01, 0xbfd8ea); CK.bb(cx + 0.45, 0, zb - 0.01, x1, H, zb + 0.01, 0xbfd8ea); CK.bb(cx - 0.45, 2.1, zb - 0.01, cx + 0.45, H, zb + 0.01, 0xbfd8ea);   // glass back wall + door
    K.bb(x0, H - 0.05, zb - 0.03, x1, H, zb + 0.03, 0x9aa3ab); K.bb(cx - 0.47, 0, zb - 0.03, cx - 0.43, 2.12, zb + 0.03, 0x9aa3ab); K.bb(cx + 0.43, 0, zb - 0.03, cx + 0.47, 2.12, zb + 0.03, 0x9aa3ab);
    for (let z = zb + 1.2; z < z1; z += 2.4) GK.bb(cx - 1.5, roofH - 0.05, z - 0.18, cx + 1.5, roofH - 0.02, z + 0.18, 0xffffff); }
  K.bb(-0.5, 0, zb, 0.5, H, z1, blue);   // wall between the courts (blue)
}

// ---------- room factory ----------
function makeRoom(name) {
  const cfg = CLUBS[name], A = areas(cfg);
  const walkable = (x, z) => A.R.some(r => inR(r, x, z)) && !A.holes.some(r => inR(r, x, z));
  let S = null;
  return {
    env: {background: cfg.bg, fog: null, far: 400},
    spawn: {x: 1.0, y: 0, z: 11.6, yaw: 0},
    ground() { return 0; },
    blocked(x, z) { return !walkable(x, z); },
    async mount(sceneEl, rootEl, ctx) {
      const T = ctx.THREE, g = new T.Group(); g.name = 'courttennis-' + cfg.key; rootEl.object3D.add(g);
      g.add(new T.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2])); g.add(new T.AmbientLight(0xffffff, 0.35));
      const d = new T.DirectionalLight(0xfffaf0, cfg.dir); d.position.set(-6, 30, 8); g.add(d); g.add(d.target);
      const M = buildRoom(name, T, g, rootEl, ctx);
      // panels: club history + how to play (lounge), title over the dedans
      const lo = cfg.lounge, LZ1 = LZ0 + lo.D;
      panel(T, g, PANELS[name], {p: [-lo.halfW + 0.04, 1.75, LZ0 + lo.D / 2], ry: 90, w: 2.6, pxh: 820, fs: 30, post: false});
      panel(T, g, HOWTO, {p: [lo.halfW - 0.04, 1.75, LZ0 + lo.D / 2], ry: -90, w: 2.6, pxh: 820, fs: 30, post: false});
      panel(T, g, [cfg.title.toUpperCase()], {p: [1.3, 3.75, HL - 0.02], ry: 180, w: 4.2, pxh: 110, fs: 46, post: false, bg: '#1b1a17'});
      panel(T, g, [cfg.title], {p: [0, 2.85, HL + 0.33], ry: 0, w: 2.4, pxh: 120, fs: 42, post: false, bg: '#1b1a17'});
      // travel stand by the spawn (front-left) and in the lounge
      const others = Object.keys(CLUBS).filter(k => k !== name), CT = () => window.FP_COURTTENNIS;
      const goHome = () => { if (CT() && CT().home) CT().home(); else ctx.leave({spot: 'vesta'}); };
      const goClub = k => () => { if (CT() && CT().enter) CT().enter(k); };
      const stand = (x, z, ry) => { const a = ry * Math.PI / 180, at = (dx, y) => [x + Math.cos(a) * dx, y, z - Math.sin(a) * dx];
        K2(T, g, x, z, ry, cfg.trim);
        button(rootEl, 'Return to Raynham', at(0, 1.55), ry, '#9ffcff', goHome, 1.9);
        others.forEach((k, i) => button(rootEl, CLUBS[k].short + ' court', at(i ? 0.5 : -0.5, 1.18), ry, '#FFD700', goClub(k), 0.95)); };
      stand(-1.7, 9.6, 52); stand(-2.7, LZ0 + 2.3, 180);
      // a rally: one ball looping over the net
      const ball = new T.Mesh(new T.SphereGeometry(0.035, 10, 6), new T.MeshLambertMaterial({color: 0xf2efe2})); g.add(ball);
      for (const [bx, bz] of [[4.9, 13.2], [5.1, 13.0], [-3.0, -13.8]]) { const b = ball.clone(); b.position.set(bx, 0.035, bz); g.add(b); }
      let t = 0; const tk = document.createElement('a-entity'); tk._fn = dt => { t += dt; const ph = (t % 5) / 5, dir = ph < 0.5 ? 1 : -1, u = (ph % 0.5) * 2;
        const zA = 13.0, zB = -11.0, z0 = dir > 0 ? zA : zB, z1 = dir > 0 ? zB : zA, x0 = dir > 0 ? 3.8 : 2.2, x1 = dir > 0 ? 2.2 : 3.8;
        ball.position.set(x0 + (x1 - x0) * u, 1.0 + 3.3 * Math.sin(Math.PI * u), z0 + (z1 - z0) * u); };
      if (!AFRAME.components['ct-tick']) AFRAME.registerComponent('ct-tick', {tick(tt, dt) { if (this.el._fn) this.el._fn(Math.min(0.1, (dt || 16) / 1000)); }});
      tk.setAttribute('ct-tick', ''); rootEl.appendChild(tk);
      // desktop / phone point-and-go inside the room (easymove.js skips rooms): click the floor or a wall to glide there
      const O = ctx.origin, RC = new T.Raycaster(), NDC = new T.Vector2(), cv = sceneEl.canvas; let down = null;
      const overBtn = () => { const ce = document.querySelector('[cursor]'), rc = ce && ce.components.raycaster; return !!(rc && rc.intersectedEls && rc.intersectedEls.length); };
      const inXR = () => sceneEl.is('vr-mode');
      const pick = ev => { const cam = sceneEl.camera, r = cv.getBoundingClientRect(); NDC.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        RC.setFromCamera(NDC, cam); RC.far = 80; const hs = RC.intersectObject(M.lit, false); if (!hs.length) return null; const h = hs[0], cw = cam.getWorldPosition(new T.Vector3());
        let x = h.point.x - O.x, z = h.point.z - O.z; const n = h.face ? h.face.normal : new T.Vector3(0, 1, 0);
        const fx = cw.x - O.x, fz = cw.z - O.z;
        if (!(n.y > 0.7 && h.point.y - O.y < 0.3)) { const dx = fx - x, dz = fz - z, l = Math.hypot(dx, dz) || 1; x += dx / l * 0.7; z += dz / l * 0.7; }
        for (let k = 0; k < 60 && !walkable(x, z); k++) { const dx = fx - x, dz = fz - z, l = Math.hypot(dx, dz); if (l < 0.4) return null; x += dx / l * 0.4; z += dz / l * 0.4; }
        return walkable(x, z) ? {x: O.x + x, y: O.y, z: O.z + z} : null; };
      const pd = ev => { if (ev.button !== 0 && ev.pointerType === 'mouse') return; down = {x: ev.clientX, y: ev.clientY, t: performance.now(), id: ev.pointerId}; };
      const pm = ev => { if (down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 7) down.drag = true; };
      const pu = ev => { const dd = down; down = null; if (!dd || dd.drag || dd.id !== ev.pointerId || performance.now() - dd.t > 600 || inXR()) return;
        setTimeout(() => { if (overBtn() || !S) return; const p = pick(ev); if (!p) return;
          if (W3D.pointGo && W3D.pointGo.go) { if (!W3D.pointGo.busy()) W3D.pointGo.go(p); } else W3D.teleportTo(p.x, p.y, p.z); }, 0); };
      if (cv) { cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); }
      // 2D: a Return button at the bottom of the screen
      const rb = document.createElement('button'); rb.id = 'ct-return'; rb.type = 'button'; rb.textContent = 'Return to Raynham';
      rb.style.cssText = 'position:fixed;z-index:25;left:50%;bottom:18px;transform:translateX(-50%);padding:10px 18px;border:0;border-radius:10px;background:#9ffcff;color:#111;font:600 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.4);cursor:pointer';
      rb.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); goHome(); }); document.body.appendChild(rb);
      S = {cv, pd, pm, pu, rb, tk, M};
      window.FP_COURTROOM = {name, ready: true, tris: M.tris, meshes: g.children.length, walkable, leave: goHome, spawn: this.spawn};
      ctx.toast(cfg.title + ' - court tennis. Click the floor to move; WASD or the stick to walk.');
    },
    async unmount() {
      if (!S) return; const s = S; S = null;
      if (s.cv) { s.cv.removeEventListener('pointerdown', s.pd); s.cv.removeEventListener('pointermove', s.pm); s.cv.removeEventListener('pointerup', s.pu); }
      if (s.rb && s.rb.parentNode) s.rb.parentNode.removeChild(s.rb);
      if (s.tk) s.tk._fn = null;
      window.FP_COURTROOM = null;
    }
  };
}
// small lectern under the travel buttons
function K2(T, g, x, z, ry, color) {
  const m = new T.Mesh(new T.BoxGeometry(2.0, 0.08, 0.5), new T.MeshLambertMaterial({color})); m.position.set(x, 0.95, z); m.rotation.y = ry * Math.PI / 180; g.add(m);
  const p = new T.Mesh(new T.BoxGeometry(0.12, 0.95, 0.12), m.material); p.position.set(x, 0.475, z); g.add(p);
}

const ROOMS = {}; for (const k of Object.keys(CLUBS)) ROOMS[k] = makeRoom(k);
for (const k of Object.keys(ROOMS)) window.FP_ROOMS.register(k, ROOMS[k]);
export default ROOMS;
