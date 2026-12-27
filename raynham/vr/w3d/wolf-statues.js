/* Lifelike wolf statues for Bank Hill (Dec 3 2026): Capitoline She-Wolf with Romulus & Remus, Egyptian jackal-wolf in basalt and gold,
   plus lean grey lawn wolves. Procedural, merged by material through the caller's add(mat, geo, matrix). ~6-9k tris per statue.
   API: FP_WOLF_KIT.materials(THREE, lite) -> mats;  FP_WOLF_KIT.capitoline(THREE, add, base, mats) -> tris;
        .egyptian(...) -> tris;  .lawnWolf(THREE, add, base, mats, {coat, yaw, pitch, scale}) -> tris. */
(function () {
  'use strict';
  const KIT = window.FP_WOLF_KIT = {};
  let T3 = null, add = null, tris = 0;
  const M = (x, y, z, rx, ry, rz, sx, sy, sz) => new T3.Matrix4().compose(new T3.Vector3(x || 0, y || 0, z || 0),
    new T3.Quaternion().setFromEuler(new T3.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T3.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
  const V = a => new T3.Vector3(a[0], a[1], a[2]);
  let SEG = 1, CHEAP = false;

  /* ---------- procedural textures (canvas) ---------- */
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function canvasTex(c, rep) { const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = 2; return t; }
  function furBump(N, seed) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
    for (let i = 0; i < N * 7; i++) { const px = r() * N, py = r() * N, a = -1.2 + r() * 0.8 + (r() < 0.2 ? 1.5 : 0), l = 7 + r() * 16, lw = 0.7 + r() * 1.3;
      x.strokeStyle = r() < 0.55 ? 'rgba(235,235,235,' + (0.35 + r() * 0.4) + ')' : 'rgba(25,25,25,' + (0.3 + r() * 0.4) + ')'; x.lineWidth = lw;
      for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) { if ((ox && px + ox > N * 1.3) || (oy && py + oy > N * 1.3)) continue;
        x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5 + r() * 3, py + oy + Math.sin(a) * l * 0.5, px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } }
    return canvasTex(c, 2); }
  function patinaMap(N, seed, base, hi, lo, green) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, N, N);
    const blob = (col, n, rmin, rmax, a) => { for (let i = 0; i < n; i++) { const px = r() * N, py = r() * N, rr = rmin + r() * (rmax - rmin); const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g;
        for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) { x.save(); x.translate(ox, oy); x.fillRect(px - rr, py - rr, rr * 2, rr * 2); x.restore(); } } };
    blob(lo, 70, 10, 40, 0.5); blob(hi, 60, 8, 30, 0.42); if (green) blob(green, 50, 14, 46, 0.5);
    for (let i = 0; i < N * 5; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,230,170,0.07)'; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    return canvasTex(c, 2); }
  function speckle(N, seed) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); for (let i = 0; i < N * 6; i++) { const v = 90 + r() * 90 | 0; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(r() * N, r() * N, 1 + r() * 1.5, 1 + r() * 1.5); } return canvasTex(c, 3); }
  function basaltMap(N, seed) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = '#17171c'; x.fillRect(0, 0, N, N); for (let i = 0; i < N * 5; i++) { const v = 30 + r() * 55 | 0; x.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 8) + ',' + (0.3 + r() * 0.4) + ')'; x.fillRect(r() * N, r() * N, 1 + r() * 1.8, 1 + r() * 1.8); } return canvasTex(c, 3); }

  let MATS = null;
  KIT.materials = function (THREE, lite) {
    if (MATS) return MATS; T3 = THREE; const N = lite ? 192 : 256; const P = (o) => { const m = new THREE.MeshPhongMaterial(o); return m; };
    const fb = furBump(N, 5), sp = speckle(128, 9);
    MATS = {
      wolfBronze: P({color: 0x8c8070, map: patinaMap(N, 3, '#3a2f22', 'rgba(150,118,62,A)', 'rgba(18,14,10,A)', 'rgba(62,84,64,A)'), bumpMap: fb, bumpScale: 1.8, specular: 0x2e2616, shininess: 22}),
      babyBronze: P({color: 0x8a7a62, map: patinaMap(N, 8, '#4e3c26', 'rgba(160,126,76,A)', 'rgba(40,28,14,A)', 'rgba(62,84,64,A)'), bumpMap: sp, bumpScale: 0.6, specular: 0x2e2414, shininess: 30}),
      dark: P({color: 0x120e0a, specular: 0x554433, shininess: 70}),
      basalt: P({color: 0xffffff, map: basaltMap(N, 4), bumpMap: sp, bumpScale: 0.35, specular: 0x8a8aa0, shininess: 110}),
      gold: P({color: 0xe0b23c, specular: 0xfff3b0, shininess: 120, emissive: 0x3a2806}),
      lapis: P({color: 0x1f3f95, specular: 0x6f86d0, shininess: 90, emissive: 0x050a1c}),
      kohl: P({color: 0x050505, specular: 0x333333, shininess: 60}),
      coat: {}
    };
    for (const k of Object.keys(MATS)) if (MATS[k] && MATS[k].isMaterial) MATS[k].name = 'wolf-' + k;
    MATS.coatMat = hex => MATS.coat[hex] || (MATS.coat[hex] = P({name: 'wolf-coat', color: hex, bumpMap: fb, bumpScale: 2.4, specular: 0x111111, shininess: 6}));
    return MATS;
  };

  /* ---------- brush: every primitive placed through a parent frame F ---------- */
  function Brush(F) {
    const place = m => F.clone().multiply(m);
    const sg = (w, h) => [Math.max(6, Math.round(w * SEG)), Math.max(4, Math.round(h * SEG))];
    const B = {
      F,
      sub(p, r, s) { return Brush(place(M(p[0], p[1], p[2], r && r[0], r && r[1], r && r[2], s || 1, s || 1, s || 1))); },
      G(mat, geo, p, r, s) { add(mat, geo, place(M(p[0], p[1], p[2], r && r[0], r && r[1], r && r[2], s && s[0], s && s[1], s && s[2]))); tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; },
      E(mat, p, rad, rot, w, h) { const [a, b] = sg(w || 14, h || 10); B.G(mat, new T3.SphereGeometry(1, a, b), p, rot, rad); },
      EZ(mat, p, rad, rot, w, h) { const r = rot || [0, 0, 0]; B.E(mat, p, [rad[0], rad[2], rad[1]], [Math.PI / 2 + r[0], r[1], r[2]], w, h); },
      T(mat, a, b, r0, r1, seg, cap) { const va = V(a), vb = V(b), d = vb.clone().sub(va), L = d.length(); if (L < 1e-5) return;
        const q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); const mid = va.clone().add(vb).multiplyScalar(0.5);
        const g = new T3.CylinderGeometry(r1, r0, L, Math.max(5, Math.round((seg || 10) * SEG)), 1, !cap); add(mat, g, place(new T3.Matrix4().compose(mid, q, new T3.Vector3(1, 1, 1)))); tris += g.index.count / 3; },
      // tapered tube along points, rounded at each joint
      LIMB(mat, pts, rad, seg) { for (let i = 0; i < pts.length - 1; i++) B.T(mat, pts[i], pts[i + 1], rad[i], rad[i + 1], seg || 9); for (let i = 0; i < pts.length; i++) if (!CHEAP || i === 0 || i === pts.length - 1) B.E(mat, pts[i], [rad[i], rad[i], rad[i]], null, 9, 6); },
      // fur lock: soft elongated leaf-shaped lock starting at p, running along dir
      U(mat, p, dir, len, r, flat) { if (CHEAP) return; const d = V(dir).normalize(), q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 0, 1), d); const c = V(p).add(d.clone().multiplyScalar(len * 0.45));
        const g = new T3.SphereGeometry(1, 6, 4); add(mat, g, place(new T3.Matrix4().compose(c, q, new T3.Vector3(r * 0.9, r * (flat == null ? 0.55 : flat) * 1.4, len * 0.55)))); tris += g.index.count / 3; },
      TOR(mat, p, rot, R, tube, scl, arc) { const g = new T3.TorusGeometry(R, tube, 5, Math.max(10, Math.round(16 * SEG)), arc || Math.PI * 2); B.G(mat, g, p, rot, scl); }
    };
    return B;
  }
  const rnd = rng(77);

  /* ---------- wolf head (local: +z forward, y up, origin = skull centre) ---------- */
  function wolfHead(B, fur, M, s, o) {
    o = o || {};
    B.E(fur, [0, 0, 0], [0.078 * s, 0.075 * s, 0.098 * s]);                         // cranium
    B.E(fur, [0, -0.008 * s, 0.095 * s], [0.055 * s, 0.052 * s, 0.085 * s]);      // muzzle base
    B.E(fur, [0, -0.022 * s, 0.17 * s], [0.04 * s, 0.036 * s, 0.07 * s]);         // muzzle
    B.E(M.dark, [0, -0.012 * s, 0.232 * s], [0.02 * s, 0.015 * s, 0.018 * s]);    // nose pad
    B.E(fur, [0, -0.062 * s, 0.14 * s], [0.032 * s, 0.017 * s, 0.075 * s]);        // lower jaw
    B.E(fur, [0, -0.082 * s, 0.075 * s], [0.03 * s, 0.022 * s, 0.04 * s]);         // chin / throat
    for (const sd of [-1, 1]) {
      B.E(fur, [sd * 0.04 * s, 0.04 * s, 0.056 * s], [0.03 * s, 0.014 * s, 0.04 * s], [0.15, 0, sd * -0.2]);     // brow ridge
      B.E(fur, [sd * 0.05 * s, -0.024 * s, 0.05 * s], [0.032 * s, 0.03 * s, 0.05 * s]);                              // cheek
      B.E(M.dark, [sd * 0.058 * s, 0.02 * s, 0.078 * s], [0.012 * s, 0.011 * s, 0.014 * s], null, 8, 5);              // eye
      // ears: tall flattened cones, darker inside
      B.G(fur, new T3.ConeGeometry(0.05 * s, 0.1 * s, 8, 1), [sd * 0.055 * s, 0.082 * s, -0.04 * s], [-0.4, 0, sd * -0.3], [1, 1, 0.42]);
      B.G(M.dark, new T3.ConeGeometry(0.024 * s, 0.055 * s, 6, 1), [sd * 0.052 * s, 0.078 * s, -0.026 * s], [-0.45, 0, sd * -0.25], [1, 1, 0.16]);
      // cheek ruff
      for (let k = 0; k < 2; k++) B.U(fur, [sd * 0.058 * s, (-0.035 - k * 0.015) * s, (0.0 + k * 0.012) * s], [sd * 0.3, -0.3 - k * 0.1, -1], (0.085 - k * 0.015) * s, 0.02 * s);
    }
    if (o.open) { B.E(M.dark, [0, -0.052 * s, 0.14 * s], [0.026 * s, 0.01 * s, 0.07 * s]); }
  }

  /* ---------- lean she-wolf body (facing +z, y up, ground = 0) ---------- */
  function wolfBody(B, fur, M, o) {
    o = o || {};
    const lift = o.lift || 0, ribs = o.ribs, teats = o.teats, S = 1;
    const Y = y => y + lift;
    // trunk
    B.EZ(fur, [0, Y(0.70), 0.30], [0.145, 0.185, 0.29], [-0.06, 0, 0], 16, 12);        // ribcage
    B.E(fur, [0, Y(0.81), 0.36], [0.105, 0.085, 0.2], null, 12, 8);                      // withers
    B.EZ(fur, [0, Y(0.70), -0.13], [0.118, 0.125, 0.30], [0.04, 0, 0], 16, 12);        // lean belly
    B.EZ(fur, [0, Y(0.72), -0.38], [0.118, 0.135, 0.2], null, 12, 9);                     // loin
    B.EZ(fur, [0, Y(0.73), -0.53], [0.135, 0.155, 0.18], null, 12, 9);                  // pelvis
    for (const sd of [-1, 1]) {
      B.E(fur, [sd * 0.115, Y(0.66), -0.5], [0.09, 0.15, 0.14], [0, 0, sd * 0.1], 10, 8);     // haunch muscle
      B.E(fur, [sd * 0.115, Y(0.66), 0.38], [0.085, 0.13, 0.12], [0, 0, sd * 0.1], 10, 8);    // shoulder muscle
    }
    if (ribs) for (let i = 0; i < 6; i++) { const z = 0.5 - i * 0.075, dz = (z - 0.30) / 0.29, k = Math.sqrt(Math.max(0.05, 1 - dz * dz)); const ex = 0.145 * k * 0.995, ey = 0.185 * k * 0.995;
      B.TOR(fur, [0, Y(0.70), z], [0, 0, Math.PI], 1, 0.1, [ex, ey, ex * 0.8], Math.PI); }
    // neck + head
    const nk = o.neck || [[0, Y(0.80), 0.5], [0.02, Y(0.90), 0.66], [0.05, Y(0.95), 0.76]];
    B.LIMB(fur, nk, [0.11, 0.09, 0.075], 10);
    const hp = o.headAt || nk[2];
    wolfHead(B.sub([hp[0] + (o.hdx || 0), hp[1] + (o.hdy || 0.02), hp[2] + (o.hdz || 0.04)], [o.pitch || 0, o.yaw || 0, o.roll || 0], 1), fur, M, o.hs || 1, o);
    // neck ruff + mane
    B.E(fur, [0, Y(0.83), 0.53], [0.15, 0.16, 0.15], [0.3, 0, 0], 12, 9);          // neck ruff mass
    for (let i = 0; i < 7; i++) { const j = Math.sin(i * 5.3); B.U(fur, [(i - 3) * 0.035, Y(0.64) + j * 0.01, 0.56 + (3 - Math.abs(i - 3)) * 0.01], [(i - 3) * 0.12, -0.5, 0.5], 0.1 + 0.02 * j, 0.035); }
    // legs: front
    for (const sd of [-1, 1]) {
      const x = sd * 0.11;
      B.LIMB(fur, [[x, Y(0.70), 0.38], [x * 1.02, Y(0.46) - lift * 0.5, 0.30], [x * 0.96, 0.17, 0.34], [x * 0.96, 0.03, 0.37]], [0.072, 0.05, 0.032, 0.03], 9);
      B.E(fur, [x * 1.02, Y(0.46) - lift * 0.5, 0.26], [0.048, 0.055, 0.045], null, 8, 6);                   // elbow
      paw(B, fur, M, x * 0.96, 0.37, 1);
      B.U(fur, [x * 1.05, Y(0.46) - lift * 0.5, 0.26], [sd * 0.2, -0.3, -1], 0.08, 0.02);          // elbow fur
      // hind
      const hx = sd * 0.105;
      B.LIMB(fur, [[hx, Y(0.70), -0.50], [hx * 1.1, Y(0.48), -0.36], [hx, 0.29, -0.64], [hx, 0.15, -0.60], [hx, 0.03, -0.56]], [0.085, 0.062, 0.037, 0.028, 0.028], 9);
      B.E(fur, [hx * 1.05, Y(0.58), -0.46], [0.08, 0.125, 0.1], [0.3, 0, 0], 10, 8);                   // thigh
      B.E(fur, [hx, 0.30, -0.65], [0.038, 0.048, 0.042], null, 8, 6);                                    // hock
      paw(B, fur, M, hx, -0.52, 1);
      B.U(fur, [hx * 1.1, Y(0.6), -0.42], [sd * 0.1, -0.3, -1], 0.09, 0.02);
    }
    // tail: bushy, hanging in a soft curve
    const tl = o.tail || [[0, Y(0.78), -0.62], [0, Y(0.72), -0.74], [0, Y(0.58), -0.84], [0, Y(0.40), -0.86], [0, 0.28, -0.82], [0, 0.18, -0.76]];
    B.LIMB(fur, tl, [0.05, 0.062, 0.078, 0.075, 0.055, 0.02], 9);
    for (let i = 1; i < tl.length - 1; i++) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + i, dx = Math.cos(a), dy = Math.sin(a); const p = tl[i], n = tl[i + 1], tdir = [n[0] - p[0], n[1] - p[1], n[2] - p[2]];
      B.U(fur, [p[0] + dx * 0.05, p[1] + dy * 0.05, p[2] + (k % 2 ? 0.02 : -0.02)], [dx * 0.15 + tdir[0] * 3, dy * 0.15 + tdir[1] * 3, tdir[2] * 3], 0.1, 0.022); }
    if (teats) { const zs = o.teatZ || [0.2, 0.1, 0.0, -0.1, -0.2, -0.3]; for (const z of zs) for (const sd of [-1, 1]) B.E(fur, [sd * 0.05, o.teatY || 0.545, z], [0.016, 0.03, 0.016], [0, 0, 0], 7, 5); }
  }
  function paw(B, fur, M, x, z, s) {
    B.E(fur, [x, 0.028, z + 0.045], [0.034, 0.03, 0.07], [0.1, 0, 0], 9, 6);
    if (CHEAP) return;
    for (const dx of [-0.02, -0.007, 0.007, 0.02]) { B.E(fur, [x + dx, 0.018, z + 0.105], [0.0125, 0.013, 0.02], null, 6, 4); B.G(M.dark, new T3.ConeGeometry(0.006, 0.02, 4), [x + dx, 0.012, z + 0.13], [Math.PI / 2 + 0.3, 0, 0]); }
  }

  /* ---------- toddler (kneeling, local +z forward, origin between the knees on the ground) ---------- */
  function toddler(B, mat, M, o) {
    o = o || {}; const lean = o.lean == null ? 0.12 : o.lean, up = o.up == null ? -0.5 : o.up;
    // legs: chubby, kneeling
    for (const sd of [-1, 1]) {
      const kx = sd * 0.055;
      B.LIMB(mat, [[kx, 0.034, 0.05], [kx * 1.12, 0.12, -0.05], [kx, 0.2, -0.085]], [0.03, 0.04, 0.05], 10);
      B.E(mat, [sd * 0.056, 0.03, -0.085], [0.028, 0.022, 0.05], [-0.15, 0, 0], 8, 6);              // foot
      for (let t = 0; t < 4; t++) B.E(mat, [sd * 0.056 + (t - 1.5) * 0.0085, 0.02, -0.14], [0.0075, 0.0075, 0.009], null, 5, 4);   // toes
    }
    // body: one soft pear, no ring look
    B.E(mat, [0, 0.21, -0.08], [0.086, 0.066, 0.078], null, 12, 8);                      // seat
    B.E(mat, [0, 0.285, -0.04], [0.084, 0.098, 0.076], [lean, 0, 0], 14, 10);            // round belly
    B.E(mat, [0, 0.355, 0.0], [0.078, 0.07, 0.066], [lean * 1.3, 0, 0], 12, 8);          // chest
    B.E(mat, [0, 0.225, -0.08], [0.092, 0.058, 0.082], [0.1, 0, 0], 10, 7);              // cloth wrap (modest)
    // arms reaching up
    for (const sd of [-1, 1]) {
      const sh = [sd * 0.075, 0.37, 0.005], el = [sd * 0.1, 0.43, 0.075], hd = [sd * 0.075, 0.5, 0.1];
      B.LIMB(mat, [sh, el, hd], [0.034, 0.028, 0.022], 9);
      hand(B, mat, hd, sd);
    }
    // neck + head
    B.T(mat, [0, 0.385, 0.01], [0, 0.43, 0.04], 0.044, 0.038, 9);
    const H = B.sub([0, 0.475, 0.055], [up, 0, 0]);
    H.E(mat, [0, 0, 0], [0.082, 0.078, 0.082], null, 16, 12);                             // big round head
    H.E(mat, [0, -0.02, 0.03], [0.062, 0.05, 0.05], null, 10, 7);                        // face fullness
    for (const sd of [-1, 1]) {
      H.E(mat, [sd * 0.04, -0.028, 0.048], [0.03, 0.026, 0.026], null, 8, 6);            // chubby cheeks
      H.E(M.dark, [sd * 0.03, 0.012, 0.065], [0.009, 0.01, 0.006], null, 6, 5);          // eyes
      H.E(mat, [sd * 0.03, 0.026, 0.066], [0.016, 0.005, 0.006], [0, 0, sd * -0.2], 6, 4); // brow
      H.E(mat, [sd * 0.072, -0.002, 0.0], [0.012, 0.022, 0.014], null, 7, 5);            // ears
    }
    H.E(mat, [0, -0.008, 0.074], [0.011, 0.01, 0.01], null, 7, 5);                       // nose
    H.E(M.dark, [0, -0.044, 0.062], [0.016, 0.007, 0.009], null, 7, 4);                  // mouth (at the teat)
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; H.E(mat, [Math.cos(a) * 0.05, 0.05 + 0.014 * Math.sin(i * 1.7), -0.025 + Math.sin(a) * 0.04], [0.02, 0.018, 0.02], null, 6, 4); }  // curls
    H.E(mat, [0, 0.07, -0.01], [0.04, 0.02, 0.04], null, 7, 5);
  }
  function hand(B, mat, p, sd) {
    B.E(mat, [p[0], p[1] + 0.012, p[2] + 0.005], [0.019, 0.016, 0.022], [0, 0, 0], 8, 6);        // palm
    for (let i = 0; i < 4; i++) { const fx = p[0] + (i - 1.5) * 0.0105 * 0.9; B.T(mat, [fx, p[1] + 0.02, p[2] + 0.005], [fx, p[1] + 0.045 - Math.abs(i - 1.5) * 0.004, p[2] + 0.015], 0.0072, 0.0058, 5); B.E(mat, [fx, p[1] + 0.047 - Math.abs(i - 1.5) * 0.004, p[2] + 0.016], [0.0062, 0.0062, 0.0062], null, 5, 4); }
    B.T(mat, [p[0] + sd * -0.016, p[1] + 0.008, p[2] + 0.005], [p[0] + sd * -0.028, p[1] + 0.03, p[2] + 0.012], 0.0075, 0.0058, 5);
  }

  /* ---------- Capitoline She-Wolf with the twins ---------- */
  KIT.capitoline = function (THREE, add_, base, M) {
    T3 = THREE; add = add_; tris = 0; CHEAP = false; SEG = M._lite ? 0.6 : 0.8;
    const B = Brush(base), fur = M.wolfBronze;
    // head turned back toward the twins (her left), looking down at them
    wolfBody(B, fur, M, {ribs: true, teats: true, yaw: -1.05, pitch: 0.3, roll: 0.05, open: true, hs: 1.22,
      neck: [[0, 0.8, 0.5], [-0.04, 0.9, 0.66], [-0.08, 0.95, 0.78]], headAt: [-0.08, 0.95, 0.78], hdy: 0.0, hdz: 0.0, teatY: 0.56, teatZ: [0.26, 0.14, 0.02, -0.1, -0.22, -0.34]});
    // the twins, kneeling and nursing, one under the chest, one under the belly
    toddler(B.sub([0.0, 0, 0.26], [0, 0, 0], 0.9), M.babyBronze, M, {lean: 0.1, up: -0.6});
    toddler(B.sub([0.0, 0, -0.04], [0, Math.PI * 0.0, 0], 0.9), M.babyBronze, M, {lean: 0.14, up: -0.55});
    return tris;
  };

  /* ---------- Egyptian wolf (jackal) in black basalt and gold, sphinx pose ---------- */
  KIT.egyptian = function (THREE, add_, base, M) {
    T3 = THREE; add = add_; tris = 0; CHEAP = false; SEG = M._lite ? 0.6 : 0.8;
    const B = Brush(base), bs = M.basalt, gd = M.gold;
    // haunches and body
    B.E(bs, [0, 0.28, -0.38], [0.17, 0.22, 0.25], null, 14, 10);
    for (const sd of [-1, 1]) { B.E(bs, [sd * 0.15, 0.2, -0.36], [0.12, 0.19, 0.25], [0, 0, sd * 0.1], 12, 9); B.E(bs, [sd * 0.17, 0.03, -0.1], [0.045, 0.032, 0.1], null, 8, 6);
      for (const dx of [-0.02, 0, 0.02]) { B.E(bs, [sd * 0.17 + dx, 0.022, -0.02], [0.014, 0.014, 0.022], null, 6, 4); B.G(gd, new T3.ConeGeometry(0.006, 0.02, 4), [sd * 0.17 + dx, 0.016, 0.005], [Math.PI / 2 + 0.3, 0, 0]); } }
    B.E(bs, [0, 0.31, -0.05], [0.15, 0.2, 0.33], [-0.18, 0, 0], 14, 10);
    B.E(bs, [0, 0.47, 0.2], [0.16, 0.27, 0.22], [0.12, 0, 0], 14, 10);
    // ribs hint + spine ridge
    B.E(bs, [0, 0.52, -0.02], [0.04, 0.03, 0.3], [-0.3, 0, 0], 8, 5);
    // forelegs along the ground, gold armbands, gold claws
    for (const sd of [-1, 1]) { const x = sd * 0.115;
      B.LIMB(bs, [[x, 0.42, 0.2], [x * 1.05, 0.1, 0.1], [x, 0.06, 0.4], [x, 0.04, 0.6]], [0.07, 0.056, 0.04, 0.036], 10);
      B.E(bs, [x, 0.03, 0.62], [0.034, 0.026, 0.06], null, 9, 6);
      for (const dx of [-0.018, -0.006, 0.006, 0.018]) { B.E(bs, [x + dx, 0.022, 0.68], [0.011, 0.011, 0.016], null, 6, 4); B.G(gd, new T3.ConeGeometry(0.005, 0.02, 4), [x + dx, 0.018, 0.71], [Math.PI / 2 + 0.2, 0, 0]); }
      B.TOR(gd, [x, 0.07, 0.34], [0, 0, 0], 0.036, 0.011, [1, 1, 1.4]); B.TOR(gd, [x, 0.07, 0.39], [0, 0, 0], 0.034, 0.008, [1, 1, 1.2]);
      B.E(bs, [sd * 0.12, 0.46, 0.2], [0.075, 0.17, 0.14], null, 10, 8);
    }
    // neck and head
    B.LIMB(bs, [[0, 0.62, 0.2], [0, 0.82, 0.25], [0, 0.96, 0.3]], [0.105, 0.085, 0.07], 11);
    const H = B.sub([0, 1.03, 0.36], [0.02, 0, 0]);
    H.E(bs, [0, 0, 0], [0.065, 0.066, 0.092]);
    H.E(bs, [0, -0.012, 0.1], [0.045, 0.045, 0.08]);
    H.T(bs, [0, -0.012, 0.12], [0, -0.022, 0.31], 0.04, 0.019, 10, true);
    H.E(M.kohl, [0, -0.016, 0.318], [0.022, 0.018, 0.024], null, 9, 7);
    H.E(bs, [0, -0.03, 0.05], [0.04, 0.03, 0.06]);
    for (const sd of [-1, 1]) {
      H.E(gd, [sd * 0.052, 0.028, 0.074], [0.016, 0.011, 0.007], [0, sd * 0.4, 0], 8, 5);        // gold eye surround
      H.E(M.kohl, [sd * 0.053, 0.028, 0.079], [0.009, 0.007, 0.005], [0, sd * 0.4, 0], 7, 4);   // pupil
      H.T(gd, [sd * 0.058, 0.026, 0.07], [sd * 0.072, 0.024, 0.02], 0.004, 0.003, 5);          // kohl line swept back
      H.G(bs, new T3.ConeGeometry(0.05, 0.26, 8, 1), [sd * 0.05, 0.19, -0.03], [-0.1, 0, sd * -0.12], [1, 1, 0.42]);          // tall ears
      H.G(gd, new T3.ConeGeometry(0.032, 0.19, 7, 1), [sd * 0.05, 0.17, -0.016], [-0.1, 0, sd * -0.12], [1, 1, 0.3]);              // gold inner ear
      H.G(gd, new T3.ConeGeometry(0.014, 0.035, 5), [sd * 0.062, 0.335, -0.045], [-0.1, 0, sd * -0.12]);                                  // gold tip
    }
    // wide usekh collar: gold with lapis beads
    const C = B.sub([0, 0.74, 0.24], [0.28, 0, 0]);
    C.G(gd, new T3.CylinderGeometry(0.1, 0.2, 0.07, Math.round(24 * SEG), 1, true), [0, 0, 0]);
    C.TOR(gd, [0, -0.035, 0], [Math.PI / 2, 0, 0], 0.2, 0.01, [1, 1, 1]); C.TOR(gd, [0, 0.035, 0], [Math.PI / 2, 0, 0], 0.1, 0.009, [1, 1, 1]);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; C.E(M.lapis, [Math.cos(a) * 0.172, -0.016, Math.sin(a) * 0.172], [0.014, 0.012, 0.014], null, 6, 4); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; C.E(gd, [Math.cos(a) * 0.124, 0.02, Math.sin(a) * 0.124], [0.011, 0.009, 0.011], null, 6, 4); }
    // tail sweeping round the plinth, bushy
    const tp = [[0, 0.12, -0.6], [0.1, 0.08, -0.74], [0.27, 0.07, -0.76], [0.39, 0.06, -0.62], [0.38, 0.05, -0.44], [0.3, 0.04, -0.3]];
    B.LIMB(bs, tp, [0.05, 0.058, 0.062, 0.056, 0.04, 0.016], 9);
    for (let i = 1; i < tp.length - 1; i++) B.U(bs, [tp[i][0], tp[i][1] + 0.04, tp[i][2]], [0.2, 0.7, -0.2], 0.09, 0.03);
    B.TOR(gd, [0.34, 0.06, -0.58], [0, 1.0, 0], 0.052, 0.009, [1, 1, 1.4]);
    return tris;
  };

  /* ---------- lean grey lawn wolf ---------- */
  KIT.lawnWolf = function (THREE, add_, base, M, o) {
    T3 = THREE; add = add_; tris = 0; o = o || {}; CHEAP = true; SEG = o.lite ? 0.55 : 0.7;
    const fur = M.coatMat(o.coat || 0x6a6258), B = Brush(base.clone().multiply(M_(o.scale || 1)));
    wolfBody(B, fur, M, {ribs: false, teats: false, yaw: o.yaw || 0, pitch: o.pitch == null ? 0.05 : o.pitch, headAt: [0, 1.0, 0.76],
      neck: [[0, 0.84, 0.5], [0.0, 0.94, 0.66], [0.0, 0.98, 0.76]], tail: [[0, 0.84, -0.62], [0, 0.76, -0.78], [0, 0.66, -0.94], [0, 0.58, -1.06], [0, 0.52, -1.14]]});
    return tris;
  };
  function M_(s) { return new T3.Matrix4().makeScale(s, s, s); }
})();
