/* Life-size, anatomically sculpted Dinosaur Walk (the owner t1344u, Dec 2 2026: "Make the dinosaurs full life-size, they look terrible. I want them in scale as
   if I were 6 feet tall and looking up at each dinosaur").  Replaces the crude sphere-and-box walk models from dinosaur.js with lofted organic bodies
   (elliptical cross-section tubes along Catmull-Rom spines: tapering necks, ribcages, tails, columnar legs with ankles and toes), sculpted heads, teeth,
   horns, plates and club, procedural scaly hide (colour + bump canvases), and gentle idle motion (breathing, tail sway, head turn, jaw).
   1 unit = 1 m.  A 6-ft person is 1.83 m (eye 1.7 m).  Scale: T. rex 12.7 m long, 4.1 m at the hip, 5.3 m head height; Triceratops 9.0 m long, 3.0 m at the back/hips,
   4.0 m frill top; Stegosaurus 9.5 m long, 4.1 m to the top of the plates; Ankylosaurus 7.6 m long, 1.8 m tall, 2.5 m wide; Pteranodon 6 m wingspan;
   Podokesaurus ~1 m.  The Argentinosaurus (dinosaur.js) is already 1:1 (34 m, 7.3 m at the shoulder).  ~25k triangles for the whole herd, opaque, ~60 draw calls.
   All meshes are userData.noFar so farcull.js never hides them. */
(function () {
  'use strict';
  if (window.FP_DINOLIFE) return;
  const L = window.FP_DINOLIFE = {ready: false, errors: [], tris: 0, species: {}};
  const W3D = window.W3D = window.W3D || {};
  const THREE = window.THREE || (window.AFRAME && AFRAME.THREE);
  if (!THREE) return;
  const UA = navigator.userAgent || '';
  const LITE = !!window.JFVR_LITE || /OculusBrowser|Quest|Pico|Wolvic/i.test(UA) || /iPhone|iPod|Android.+Mobile/i.test(UA);
  const V3 = THREE.Vector3, PI = Math.PI;

  /* ---------- helpers ---------- */
  function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function skin(base, o) {   // colour + bump canvases from the same scale pattern; u wraps around the body, v runs along it
    o = o || {}; const N = LITE ? 256 : 512, R = rnd(o.seed || 7), k = N / 512;
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = b.height = N; const h = b.getContext('2d');
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(0, 0, N, N); h.fillStyle = '#7a7a7a'; h.fillRect(0, 0, N, N);
    const cs = (o.cell || 16) * k, vr = o.var == null ? 20 : o.var;
    for (let y = -cs; y < N + cs; y += cs * 0.86) for (let x = -cs; x < N + cs; x += cs) {
      const px = x + ((Math.round(y / (cs * 0.86)) & 1) ? cs / 2 : 0) + (R() - 0.5) * cs * 0.35, py = y + (R() - 0.5) * cs * 0.3, rr = cs * (0.5 + R() * 0.16), j = (R() - 0.5) * vr;
      g.fillStyle = `rgba(${base[0] + j | 0},${base[1] + j | 0},${base[2] + j * 0.8 | 0},0.82)`; g.strokeStyle = 'rgba(15,10,5,0.34)'; g.lineWidth = Math.max(1, 1.5 * k);
      g.beginPath(); g.ellipse(px, py, rr, rr * 0.88, 0, 0, PI * 2); g.fill(); g.stroke();
      const gr = h.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.7, 'rgba(150,150,150,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0.9)');
      h.fillStyle = gr; h.beginPath(); h.ellipse(px, py, rr, rr * 0.88, 0, 0, PI * 2); h.fill(); }
    if (o.belly) { const gr = g.createLinearGradient(N * 0.5, 0, N * 1.0, 0); const bc = o.belly; gr.addColorStop(0, `rgba(${bc[0]},${bc[1]},${bc[2]},0)`); gr.addColorStop(0.5, `rgba(${bc[0]},${bc[1]},${bc[2]},0.8)`); gr.addColorStop(1, `rgba(${bc[0]},${bc[1]},${bc[2]},0)`); g.fillStyle = gr; g.fillRect(N * 0.5, 0, N * 0.5, N);
      const gd = g.createLinearGradient(0, 0, N * 0.5, 0); gd.addColorStop(0, 'rgba(10,8,4,0)'); gd.addColorStop(0.5, 'rgba(10,8,4,0.34)'); gd.addColorStop(1, 'rgba(10,8,4,0)'); g.fillStyle = gd; g.fillRect(0, 0, N * 0.5, N); }
    if (o.stripes) { const n = o.stripes; for (let i = 0; i < n; i++) { const y0 = (i + 0.25 + R() * 0.2) * N / n, hh = N / n * (0.22 + R() * 0.12), ph = R() * 6;
      g.fillStyle = `rgba(${o.stripeCol || '25,18,10'},${o.stripeA || 0.4})`; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= N; x += 8) g.lineTo(x, y0 + Math.sin(x / N * 12 + ph) * 5 * k); for (let x = N; x >= 0; x -= 8) g.lineTo(x, y0 + hh + Math.sin(x / N * 12 + ph + 1) * 5 * k); g.closePath(); g.fill(); } }
    if (o.spots) { for (let i = 0; i < o.spots; i++) { g.fillStyle = `rgba(${o.spotCol || '30,22,12'},0.3)`; g.beginPath(); g.ellipse(R() * N, R() * N, (6 + R() * 12) * k, (5 + R() * 9) * k, R() * 3, 0, PI * 2); g.fill(); } }
    for (let i = 0; i < 2600 * k * k; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,210,0.08)'; g.fillRect(R() * N, R() * N, 1, 1); }
    const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(b);
    [map, bump].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : 4; }); if ('colorSpace' in map) map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({map, bumpMap: bump, bumpScale: o.bump || 2.2, roughness: o.rough == null ? 0.86 : o.rough, metalness: 0, side: THREE.DoubleSide});
  }
  const SOL = (c, r) => new THREE.MeshStandardMaterial({color: c, roughness: r == null ? 0.75 : r, metalness: 0, side: THREE.DoubleSide});
  const EYE = new THREE.MeshStandardMaterial({color: 0xe0a030, emissive: 0x4a2a00, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0});
  const PUPIL = new THREE.MeshStandardMaterial({color: 0x080604, roughness: 0.3});
  function geoTris(g) { return g.index ? g.index.count / 3 : g.attributes.position.count / 3; }
  function loft(K, n, radial, vlen) {   // K: [x,y,z,rw(lateral),rh(in-plane)] knots; elliptical rings along a Catmull-Rom spine in the x-y plane
    const cur = new THREE.CatmullRomCurve3(K.map(q => new V3(q[0], q[1], q[2])), false, 'centripetal'), m = K.length - 1, pts = [], rad = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(cur.getPoint(t)); const f = t * m, j = Math.min(m - 1, Math.floor(f)), u = f - j, s = u * u * (3 - 2 * u);
      rad.push([K[j][3] + (K[j + 1][3] - K[j][3]) * s, K[j][4] + (K[j + 1][4] - K[j][4]) * s]); }
    const S = new V3(0, 0, 1), t = new V3(), bn = new V3(), pos = [], uv = [], idx = []; let len = 0;
    for (let i = 0; i <= n; i++) {
      t.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize(); bn.crossVectors(S, t).normalize(); if (i) len += pts[i].distanceTo(pts[i - 1]);
      for (let j = 0; j <= radial; j++) { const a = j / radial * PI * 2, cs = Math.cos(a), sn = Math.sin(a);
        pos.push(pts[i].x + S.x * rad[i][0] * cs + bn.x * rad[i][1] * sn, pts[i].y + S.y * rad[i][0] * cs + bn.y * rad[i][1] * sn, pts[i].z + S.z * rad[i][0] * cs + bn.z * rad[i][1] * sn);
        uv.push(j / radial, len / (vlen || 6)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + 1, c = a + radial + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    [0, n].forEach(e => { const ci = pos.length / 3; pos.push(pts[e].x, pts[e].y, pts[e].z); uv.push(0.5, e ? len / (vlen || 6) : 0); for (let j = 0; j < radial; j++) { const a = e * (radial + 1) + j; if (e) idx.push(ci, a, a + 1); else idx.push(ci, a + 1, a); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    L.tris += idx.length / 3; return g;
  }
  function mesh(g, mat, x, y, z) { const m = new THREE.Mesh(g, mat); if (x != null) m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; return m; }
  function lofted(parent, K, mat, n, radial, vlen) { const m = mesh(loft(K, n || 24, radial || (LITE ? 10 : 16), vlen), mat); parent.add(m); return m; }
  function ball(parent, mat, r, x, y, z, sx, sy, sz, rx, ry, rz) { const g = new THREE.SphereGeometry(r, LITE ? 8 : 12, LITE ? 6 : 8); L.tris += geoTris(g); const m = mesh(g, mat, x, y, z); m.scale.set(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz); m.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(m); return m; }
  function cone(parent, mat, r, h, x, y, z, rx, ry, rz) { const g = new THREE.ConeGeometry(r, h, 7); L.tris += geoTris(g); const m = mesh(g, mat, x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(m); return m; }
  function inst(parent, geo, mat, list) {   // [x,y,z, rx,ry,rz, scale]
    const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); L.tris += geoTris(geo) * list.length;
    list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3] || 0, q[4] || 0, q[5] || 0); const s = q[6] == null ? 1 : q[6]; o.scale.set(s, s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; parent.add(im); return im;
  }
  const CONE5 = new THREE.ConeGeometry(0.04, 0.22, 5);
  function eyes(head, x, y, z, r, sides) { (sides || [1, -1]).forEach(s => { ball(head, EYE, r, x, y, s * z); ball(head, PUPIL, r * 0.55, x + r * 0.35, y, s * (z + r * 0.62), 0.7, 1.2, 0.5); }); }
  function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  function legs(root, mat, list) { list.forEach(K => lofted(root, K, mat, 20, LITE ? 8 : 12, 3)); }
  function toes(root, mat, x, y, z, n, len, r) { for (let i = 0; i < n; i++) { const zz = z + (i - (n - 1) / 2) * r * 2.1; ball(root, mat, r, x + len * 0.35, y + r * 0.7, zz, len * 0.7 / r * 0.5 + 0.6, 0.6, 0.9); } }

  /* ---------- Tyrannosaurus rex: 12.7 m, hip 4.1 m, head 5.3 m ---------- */
  function buildTrex(sc) {
    const g = new THREE.Group(), M = skin([92, 80, 56], {cell: 15, var: 24, belly: [176, 156, 116], stripes: 8, stripeA: 0.3, seed: 3}), CL = SOL(0x2a241a), TE = SOL(0xe9e2c6, 0.5), JW = SOL(0x7a3a34, 0.6);
    const body = pivot(g, 0, 0, 0); lofted(body, [[-1.4, 3.9, 0, 0.85, 0.95], [0.2, 3.85, 0, 1.05, 1.15], [1.7, 3.95, 0, 0.95, 1.1], [2.9, 4.35, 0, 0.55, 0.65], [3.7, 4.75, 0, 0.42, 0.5]], M, 32, 18, 5);
    const tail = pivot(g, -1.4, 3.9, 0); lofted(tail, [[0, 0, 0, 0.8, 0.95], [-1.5, -0.1, 0, 0.6, 0.75], [-3.0, -0.65, 0, 0.36, 0.44], [-4.4, -1.3, 0, 0.18, 0.2], [-5.2, -1.7, 0, 0.05, 0.05]], M, 24, 14, 5);
    const head = pivot(g, 3.9, 4.8, 0); lofted(head, [[0, 0, 0, 0.42, 0.5], [0.6, 0.05, 0, 0.6, 0.58], [1.3, -0.05, 0, 0.45, 0.42], [1.9, -0.1, 0, 0.3, 0.3], [2.25, -0.14, 0, 0.12, 0.12]], M, 20, 14, 3);
    const jaw = pivot(head, 0.55, -0.4, 0); jaw.rotation.z = -0.1; lofted(jaw, [[0, 0, 0, 0.3, 0.14], [0.7, -0.05, 0, 0.4, 0.15], [1.4, 0, 0, 0.25, 0.12], [1.68, 0.03, 0, 0.1, 0.07]], M, 14, 12, 3);
    const up = [], lo = []; for (let i = 0; i < 8; i++) { const x = 1.0 + i * 0.14, w = 0.43 - i * 0.025; [1, -1].forEach(s => up.push([x, -0.48 + i * 0.012, s * w, 0, 0, PI, i < 2 ? 1.5 : 1])); }
    for (let i = 0; i < 7; i++) { const x = 0.5 + i * 0.16, w = 0.37 - i * 0.02; [1, -1].forEach(s => lo.push([x, 0.1, s * w, 0, 0, 0, 0.9])); }
    inst(head, CONE5, TE, up); inst(jaw, CONE5, TE, lo);
    eyes(head, 0.9, 0.3, 0.5, 0.085); [1, -1].forEach(s => { ball(head, M, 0.2, 0.88, 0.43, s * 0.5, 1.5, 0.45, 0.8, 0, 0, s * 0.2); ball(head, CL, 0.035, 2.12, 0.0, s * 0.13); ball(head, M, 0.1, 1.4, 0.5, s * 0.34, 1.2, 0.6, 0.8); });
    legs(body, M, [1, -1].map(s => [[-0.9, 3.6, s * 0.8, 0.62, 0.7], [-0.2, 2.8, s * 0.82, 0.55, 0.62], [0.5, 2.0, s * 0.82, 0.4, 0.42], [0.1, 1.3, s * 0.8, 0.28, 0.3], [-0.35, 0.8, s * 0.8, 0.22, 0.24], [0.0, 0.3, s * 0.8, 0.26, 0.18], [0.55, 0.1, s * 0.8, 0.28, 0.1]]));
    [1, -1].forEach(s => { for (let i = -1; i <= 1; i++) { ball(body, CL, 0.11, 0.95, 0.1, s * 0.8 + i * 0.22, 2.4, 0.8, 0.9); cone(body, CL, 0.07, 0.3, 1.45, 0.12, s * 0.8 + i * 0.22, 0, 0, -PI / 2 - 0.2); } });
    [1, -1].forEach(s => { lofted(body, [[3.0, 3.5, s * 0.55, 0.1, 0.1], [3.3, 3.0, s * 0.55, 0.09, 0.09], [3.6, 2.6, s * 0.55, 0.07, 0.07]], M, 8, 8, 2); cone(body, CL, 0.03, 0.2, 3.7, 2.5, s * 0.5, 0, 0, 0.3); cone(body, CL, 0.03, 0.2, 3.7, 2.5, s * 0.6, 0, 0, 0.3); });
    g.scale.setScalar(sc || 1);
    return {group: g, feet: [[0.3, 0.8], [0.3, -0.8]], anim(t) { head.rotation.y = Math.sin(t * 0.4) * 0.28; head.rotation.z = Math.sin(t * 0.7) * 0.03; jaw.rotation.z = -0.1 + Math.sin(t * 0.9) * 0.05; tail.rotation.y = Math.sin(t * 0.55) * 0.09; body.scale.z = 1 + 0.012 * Math.sin(t * 1.5); }};
  }

  /* ---------- Triceratops: 9.0 m, back 3.0 m, frill ~4.0 m (stocky, deep-chested museum silhouette) ---------- */
  function buildTri() {
    const g = new THREE.Group(), M = skin([112, 98, 68], {cell: 17, var: 22, belly: [176, 160, 120], stripes: 6, stripeA: 0.28, seed: 11}), FR = skin([150, 100, 62], {cell: 24, var: 30, stripes: 5, stripeCol: '70,30,16', stripeA: 0.35, spots: 30, spotCol: '230,200,140', seed: 5}), BONE = SOL(0xd9cfb0, 0.55), CL = SOL(0x2c261c);
    const body = pivot(g, 0, 0, 0); lofted(body, [[-1.45, 1.85, 0, 1.10, 1.15], [0.15, 1.85, 0, 1.40, 1.15], [1.45, 1.78, 0, 1.28, 1.10], [2.20, 1.82, 0, 0.85, 0.78], [2.75, 2.02, 0, 0.58, 0.56]], M, 28, 18, 5);
    const tail = pivot(g, -1.45, 1.85, 0); lofted(tail, [[0, 0, 0, 1.00, 1.10], [-1.05, -0.18, 0, 0.62, 0.68], [-2.00, -0.52, 0, 0.32, 0.36], [-2.65, -0.88, 0, 0.07, 0.08]], M, 18, 14, 5);
    const head = pivot(g, 2.90, 2.15, 0); lofted(head, [[0, 0.12, 0, 0.55, 0.60], [0.60, 0.02, 0, 0.60, 0.55], [1.20, -0.10, 0, 0.38, 0.38], [1.65, -0.18, 0, 0.20, 0.28]], M, 16, 14, 3);
    ball(head, CL, 0.2, 1.68, -0.26, 0, 1.5, 0.95, 0.75, 0, 0, -0.3); cone(head, CL, 0.07, 0.32, 1.80, -0.10, 0, 0, 0, -PI / 2 + 0.2);
    const fr = pivot(head, -0.12, 0.58, 0); fr.rotation.z = 0.45; ball(fr, FR, 1, 0, 0.48, 0, 0.10, 1.00, 1.18);
    for (let i = 0; i < 17; i++) { const a = -PI * 0.12 + i / 16 * PI * 1.24, sy = Math.sin(a), cz = Math.cos(a); ball(fr, BONE, 0.12, 0, 0.48 + sy * 1.00 * 0.97, cz * 1.18 * 0.97, 0.9, 1.2, 1.1); }
    [1, -1].forEach(s => { cone(head, BONE, 0.13, 1.15, 0.90, 0.95, s * 0.45, s * 0.2, 0, -1.15); cone(head, CL, 0.045, 0.16, 1.27, 1.48, s * 0.52, 0, 0, -1.15); });
    cone(head, BONE, 0.11, 0.48, 1.40, 0.32, 0, 0, 0, -0.55);
    eyes(head, 0.80, 0.45, 0.55, 0.08); ball(head, M, 0.18, 0.80, 0.58, 0.55, 1.3, 0.4, 0.7); ball(head, M, 0.18, 0.80, 0.58, -0.55, 1.3, 0.4, 0.7);
    const legM = (K, s) => K.map(q => [q[0], q[1], s * q[2], q[3], q[4]]);
    [1, -1].forEach(s => { legs(body, M, [legM([[1.35, 1.55, .95, .52, .56], [1.42, 0.95, 1.05, .35, .36], [1.48, 0.42, 1.05, .30, .28], [1.75, 0.08, 1.05, .38, .15]], s), legM([[-1.05, 1.70, 1.00, .64, .70], [-0.85, 1.05, 1.08, .44, .46], [-0.95, 0.42, 1.08, .34, .32], [-0.68, 0.08, 1.08, .40, .15]], s)]);
      [[1.80, 1.05], [-0.55, 1.08]].forEach(([x, z]) => { for (let i = -1; i <= 1; i++) ball(body, CL, 0.1, x + 0.25, 0.08, s * z + i * 0.18, 1.5, 0.7, 0.9); }); });
    return {group: g, feet: [[1.75, 1.05], [1.75, -1.05], [-0.65, 1.08], [-0.65, -1.08]], anim(t) { head.rotation.y = Math.sin(t * 0.35 + 1) * 0.25; head.rotation.z = Math.sin(t * 0.6) * 0.04; tail.rotation.y = Math.sin(t * 0.5) * 0.1; body.scale.z = 1 + 0.012 * Math.sin(t * 1.4 + 1); }};
  }

  /* ---------- Stegosaurus: 9.5 m, 4.1 m to the plate tops ---------- */
  function buildStego() {
    const g = new THREE.Group(), M = skin([92, 98, 70], {cell: 15, var: 20, belly: [150, 150, 112], stripes: 7, stripeA: 0.3, seed: 17}), PL = skin([168, 100, 56], {cell: 26, var: 36, stripes: 3, stripeCol: '90,40,20', stripeA: 0.3, spots: 12, seed: 23, bump: 3}), CL = SOL(0x2c261c), SP = SOL(0xcfc4a2, 0.5);
    const KB = [[-2.2, 1.9, 0, 0.55, 0.6], [-0.9, 2.1, 0, 0.85, 0.9], [0.5, 1.95, 0, 0.9, 0.9], [1.9, 1.55, 0, 0.7, 0.7], [2.9, 1.15, 0, 0.45, 0.45], [3.6, 0.95, 0, 0.3, 0.3]];
    const body = pivot(g, 0, 0, 0); lofted(body, KB, M, 30, 18, 5);
    const cur = new THREE.CatmullRomCurve3(KB.map(q => new V3(q[0], q[1], q[2])), false, 'centripetal'), top = x => { let b = 1e9, y = 2; for (let i = 0; i <= 80; i++) { const p = cur.getPoint(i / 80), d = Math.abs(p.x - x); if (d < b) { b = d; const f = i / 80 * 5, j = Math.min(4, Math.floor(f)), u = f - j; y = p.y + KB[j][4] + (KB[j + 1][4] - KB[j][4]) * u - 0.12; } } return y; };
    const NP = 14; for (let k = 0; k < NP; k++) { const x = -1.85 + k * 0.33, f = Math.sin(PI * (k + 0.6) / (NP + 0.4)), h = 0.5 + 0.88 * Math.pow(f, 0.85), w = Math.min(0.62, h * 0.72), s = k & 1 ? 1 : -1;
      const p = ball(body, PL, 1, x, top(x) + h * 0.48, s * 0.17, w / 2, h / 2, 0.05, 0, s * 0.12, -0.14); }
    const tail = pivot(g, -2.2, 1.9, 0); lofted(tail, [[0, 0, 0, 0.55, 0.6], [-1.0, 0.0, 0, 0.4, 0.42], [-1.9, 0.15, 0, 0.24, 0.25], [-2.6, 0.4, 0, 0.12, 0.12], [-3.0, 0.6, 0, 0.05, 0.05]], M, 18, 12, 5);
    [[-2.3, 0.35, 0.16, 0.5], [-2.65, 0.55, 0.2, 0.55]].forEach(([x, y, z, h]) => [1, -1].forEach(s => cone(tail, SP, 0.09, h + 0.35, x, y, s * z, s * 0.35, 0, 1.15)));
    const head = pivot(g, 3.6, 0.95, 0); lofted(head, [[0, 0, 0, 0.28, 0.28], [0.4, -0.05, 0, 0.25, 0.25], [0.8, -0.1, 0, 0.14, 0.14], [1.0, -0.12, 0, 0.07, 0.07]], M, 12, 12, 3); ball(head, CL, 0.09, 1.0, -0.13, 0, 1.3, 0.8, 0.8); eyes(head, 0.4, 0.12, 0.23, 0.045);
    const legM = (K, s) => K.map(q => [q[0], q[1], s * q[2], q[3], q[4]]);
    [1, -1].forEach(s => { legs(body, M, [legM([[1.5, 1.55, .7, .32, .34], [1.55, .9, .78, .24, .26], [1.6, .4, .78, .22, .22], [1.8, .08, .78, .27, .12]], s), legM([[-1.0, 1.7, .75, .45, .5], [-0.7, 1.0, .82, .3, .32], [-0.8, .4, .82, .25, .25], [-0.5, .08, .82, .28, .12]], s)]);
      [[1.95, .78], [-0.35, .82]].forEach(([x, z]) => { for (let i = -1; i <= 1; i++) ball(body, CL, 0.08, x, 0.07, s * z + i * 0.13, 1.4, 0.7, 0.9); }); });
    return {group: g, feet: [[1.7, 0.8], [1.7, -0.8], [-0.6, 0.82], [-0.6, -0.82]], anim(t) { head.rotation.y = Math.sin(t * 0.4 + 2) * 0.25; head.rotation.z = Math.sin(t * 0.65) * 0.05; tail.rotation.y = Math.sin(t * 0.6 + 1) * 0.12; body.scale.z = 1 + 0.012 * Math.sin(t * 1.3); }};
  }

  /* ---------- Ankylosaurus: 7.6 m, 1.8 m tall, 2.5 m wide ---------- */
  function buildAnky() {
    const g = new THREE.Group(), M = skin([86, 80, 62], {cell: 13, var: 20, belly: [150, 140, 108], stripes: 4, stripeA: 0.25, seed: 29}), AR = skin([108, 96, 72], {cell: 20, var: 28, seed: 31, bump: 3.2}), BONE = SOL(0xcfc4a2, 0.55), CL = SOL(0x2c261c);
    const KB = [[-1.6, 0.95, 0, 0.95, 0.6], [-0.2, 1.05, 0, 1.25, 0.7], [1.3, 1.0, 0, 1.15, 0.65], [2.2, 0.9, 0, 0.8, 0.55], [2.8, 0.8, 0, 0.5, 0.45]];
    const body = pivot(g, 0, 0, 0); lofted(body, KB, AR, 26, 18, 5);
    const sp = [], sd = []; for (let ix = 0; ix < 11; ix++) { const x = -1.5 + ix * 0.4, f = (x + 1.6) / 4.4 * 4, j = Math.max(0, Math.min(3, Math.floor(f))), u = f - j, yc = 0.95 + (KB[j + 1][1] - KB[j][1]) * u * 0 + (j === 0 ? 0.1 * u : j === 1 ? -0.05 * u + 0.1 : -0.05), rw = KB[j][3] + (KB[j + 1][3] - KB[j][3]) * u, rh = KB[j][4] + (KB[j + 1][4] - KB[j][4]) * u;
      for (let iz = -2; iz <= 2; iz++) { const z = iz / 2.3 * rw * 0.8, e = Math.sqrt(Math.max(0, 1 - (z / rw) * (z / rw))); sp.push([x + (iz & 1 ? 0.2 : 0), yc + rh * e - 0.04, z, 0, 0, -z / rw * 0.3, 1.1 + (iz === 0 ? 0.3 : 0)]); }
      [1, -1].forEach(s => { if (ix % 2 === 0) sd.push([x, yc + 0.05, s * (rw - 0.02), s * (PI / 2 - 0.2), 0, 0, 2.1]); }); }
    const OC = new THREE.ConeGeometry(0.11, 0.26, 6); inst(body, OC, BONE, sp); inst(body, new THREE.ConeGeometry(0.09, 0.45, 6), BONE, sd);
    const tail = pivot(g, -1.6, 0.95, 0); lofted(tail, [[0, 0, 0, 0.9, 0.55], [-0.9, 0, 0, 0.55, 0.4], [-1.7, -0.05, 0, 0.26, 0.22], [-2.2, -0.05, 0, 0.14, 0.14]], M, 14, 12, 5);
    ball(tail, BONE, 0.5, -2.62, -0.05, 0, 0.8, 0.62, 1.05); [1, -1].forEach(s => ball(tail, BONE, 0.2, -2.45, -0.05, s * 0.55, 1, 0.9, 1));
    const head = pivot(g, 2.8, 0.8, 0); lofted(head, [[0, 0, 0, 0.42, 0.38], [0.5, -0.05, 0, 0.5, 0.3], [0.85, -0.1, 0, 0.3, 0.22], [1.0, -0.12, 0, 0.14, 0.14]], M, 12, 14, 3);
    [1, -1].forEach(s => { cone(head, BONE, 0.11, 0.42, 0.1, 0.28, s * 0.45, s * 0.7, 0, 0.9); cone(head, BONE, 0.08, 0.28, 0.45, 0.32, s * 0.42, s * 0.5, 0, 0.3); }); ball(head, CL, 0.12, 1.0, -0.15, 0, 1.2, 0.8, 0.9); eyes(head, 0.5, 0.15, 0.42, 0.055);
    const legM = (K, s) => K.map(q => [q[0], q[1], s * q[2], q[3], q[4]]);
    [1, -1].forEach(s => { legs(body, M, [legM([[1.4, 0.8, .85, .4, .42], [1.45, .42, .9, .3, .3], [1.6, .07, .9, .33, .12]], s), legM([[-1.0, 0.8, .95, .45, .45], [-0.95, .42, 1.0, .33, .33], [-0.8, .07, 1.0, .35, .12]], s)]);
      [[1.75, .9], [-0.55, 1.0]].forEach(([x, z]) => { for (let i = -1; i <= 1; i++) ball(body, CL, 0.1, x, 0.07, s * z + i * 0.17, 1.4, 0.7, 0.9); }); });
    return {group: g, feet: [[1.5, 0.9], [1.5, -0.9], [-0.8, 1.0], [-0.8, -1.0]], anim(t) { head.rotation.y = Math.sin(t * 0.3 + 3) * 0.3; tail.rotation.y = Math.sin(t * 0.45 + 2) * 0.14; body.scale.z = 1 + 0.01 * Math.sin(t * 1.2 + 2); }};
  }

  /* ---------- Pteranodon: 6 m wingspan, perched on its rock ---------- */
  function buildPtero() {
    const g = new THREE.Group(), M = skin([108, 100, 86], {cell: 12, var: 14, seed: 41, bump: 1}), WM = SOL(0x8a7a62, 0.8), CR = SOL(0xb8624a, 0.6), CL = SOL(0x2c261c);
    lofted(g, [[-0.45, 1.0, 0, 0.1, 0.11], [0.0, 1.05, 0, 0.17, 0.2], [0.4, 1.35, 0, 0.1, 0.12], [0.55, 1.62, 0, 0.07, 0.08]], M, 12, 10, 2);
    const head = pivot(g, 0.55, 1.62, 0); lofted(head, [[0, 0, 0, 0.07, 0.09], [0.35, 0.0, 0, 0.06, 0.07], [0.9, -0.05, 0, 0.03, 0.03], [1.25, -0.07, 0, 0.012, 0.012]], M, 10, 8, 2);
    cone(head, CR, 0.05, 0.62, -0.28, 0.22, 0, 0, 0, 1.1); eyes(head, 0.1, 0.05, 0.065, 0.025);
    const wing = new THREE.BufferGeometry(), v = [], idx = []; [1, -1].forEach((s, si) => { const b = v.length / 3; [[0.05, 1.12, s * 0.15], [0.0, 1.0, s * 0.15], [-0.9, 0.9, s * 0.2], [0.2, 1.0, s * 1.5], [-0.15, 0.75, s * 3.0], [-0.55, 0.78, s * 1.6]].forEach(p => v.push(...p)); idx.push(b, b + 3, b + 5, b, b + 5, b + 1, b + 1, b + 5, b + 2, b + 3, b + 4, b + 5); });
    wing.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wing.setIndex(idx); wing.computeVertexNormals(); L.tris += idx.length / 3; g.add(mesh(wing, WM));
    [1, -1].forEach(s => {
      lofted(g, [[0.05, 1.12, s * 0.15, 0.03, 0.03], [0.2, 1.0, s * 1.5, 0.025, 0.025], [-0.15, 0.75, s * 3.0, 0.012, 0.012]], M, 8, 6, 2);
      const footY = s > 0 ? 0.043 : 0.075;   // pad sy 0.7 so vertical r=0.0224; bottom + perchY 0.90 = rock 0.921 / 0.953
      lofted(g, [[0.0, 0.95, s * 0.12, 0.05, 0.05], [0.15, 0.5, s * 0.12, 0.04, 0.04], [0.15, footY + 0.12, s * 0.12, 0.03, 0.03], [0.16, footY, s * 0.12, 0.035, 0.032]], M, 6, 6, 2);
      ball(g, CL, 0.032, 0.16, footY, s * 0.12, 1.5, 0.7, 1.05);
      for (let i = -1; i <= 1; i++) cone(g, CL, 0.011, 0.05, 0.20, footY - 0.004, s * 0.12 + i * 0.025, 0, 0, -PI / 2 + 0.15);
    });
    return {group: g, perchY: 0.90, feet: [[0.15, 0.12], [0.15, -0.12]], anim(t) { head.rotation.y = Math.sin(t * 0.7) * 0.5; head.rotation.z = Math.sin(t * 0.5) * 0.06; }};
  }

  /* ---------- Podokesaurus holyokensis: ~1 m (a slender coelophysoid, scaled-down theropod build) ---------- */
  function buildPodo() {
    const g = new THREE.Group(), M = skin([128, 108, 74], {cell: 10, var: 14, belly: [190, 170, 130], seed: 47, bump: 1}), CL = SOL(0x2a241a);
    const body = pivot(g, 0, 0, 0); lofted(body, [[-0.1, 0.5, 0, 0.07, 0.09], [0.1, 0.5, 0, 0.08, 0.1], [0.22, 0.58, 0, 0.05, 0.06], [0.3, 0.68, 0, 0.03, 0.035]], M, 10, 10, 1);
    const tail = pivot(g, -0.1, 0.5, 0); lofted(tail, [[0, 0, 0, 0.06, 0.08], [-0.2, -0.02, 0, 0.04, 0.05], [-0.45, -0.06, 0, 0.02, 0.02], [-0.6, -0.08, 0, 0.005, 0.005]], M, 10, 8, 1);
    const head = pivot(g, 0.3, 0.7, 0); lofted(head, [[0, 0, 0, 0.03, 0.035], [0.08, 0, 0, 0.035, 0.035], [0.18, -0.01, 0, 0.018, 0.02], [0.24, -0.015, 0, 0.007, 0.01]], M, 8, 8, 1); eyes(head, 0.06, 0.02, 0.03, 0.012);
    [1, -1].forEach(s => lofted(body, [[0.02, 0.45, s * 0.07, 0.035, 0.04], [0.1, 0.3, s * 0.07, 0.025, 0.03], [0.02, 0.12, s * 0.07, 0.015, 0.02], [0.07, 0.015, s * 0.07, 0.017, 0.01], [0.16, 0.012, s * 0.07, 0.012, 0.008]], M, 10, 8, 1));
    return {group: g, feet: [[0.07, 0.07], [0.07, -0.07]], anim(t) { head.rotation.y = Math.sin(t * 0.9) * 0.35; tail.rotation.y = Math.sin(t * 1.3) * 0.2; }};
  }

  /* ---------- placement into the existing Dinosaur Walk ---------- */
  const BUILD = {trex: buildTrex, triceratops: buildTri, stegosaurus: buildStego, ankylosaurus: buildAnky, pteranodon: buildPtero, podokesaurus: buildPodo};
  const LAYOUT = {trex: [-10, 21], triceratops: [8, 20], stegosaurus: [-8, 34], ankylosaurus: [9, 33]};   // site-local metres: two rows behind the viewing path, bodies parallel to the Argentinosaurus
  const actors = [];
  function mark(o) { o.traverse(c => { c.userData = c.userData || {}; c.userData.noFar = true; c.userData.noCull = true; }); }
  function install() {
    const D = window.FP_DINOWORLD; if (!D || !D.walk || !D.walkItems || !D.site || !W3D.terrainH) return false;
    const S = D.site, ANG = S.yawDeg * PI / 180, CA = Math.cos(ANG), SA = Math.sin(ANG), wx = (lx, lz) => S.x + lx * CA + lz * SA, wz = (lx, lz) => S.z - lx * SA + lz * CA;
    const th = (x, z) => { try { const h = W3D.terrainH(x, z); return isFinite(h) ? h : 12; } catch (e) { return 12; } };
    D.walkItems.forEach(info => {
      const grp = D.walk.getObjectByName('walk-' + info.id), fn = BUILD[info.id]; if (!grp || !fn) return;
      [...grp.children].forEach(c => { if (c.userData && c.userData.len) { grp.remove(c); c.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } });
      const a = fn(); const lay = LAYOUT[info.id]; if (lay) { info.lx = lay[0]; info.lz = lay[1]; }
      const x = wx(info.lx, info.lz), z = wz(info.lx, info.lz), rot = grp.rotation.y, cr = Math.cos(rot), sr = Math.sin(rot);
      let sum = 0; a.feet.forEach(([fx, fz]) => { sum += th(x + fx * cr + fz * sr, z - fx * sr + fz * cr); }); const gy = sum / a.feet.length - 0.03;
      grp.position.set(x, gy, z);
      if (info.rock) a.group.position.y = a.perchY != null ? a.perchY : 0.95;
      grp.add(a.group); mark(grp); actors.push(a); L.species[info.id] = {x: +x.toFixed(1), z: +z.toFixed(1), y: +gy.toFixed(2)};
      if (lay) {   // plaque + viewpoint follow the animal
        const plx = info.lx, plz = info.lz - 6.2, px = wx(plx, plz), pz = wz(plx, plz), face = D.walk.getObjectByName('plaque-' + info.id), ped = face && face.parent;
        if (ped) { ped.position.set(px, th(px, pz), pz); ped.rotation.y = Math.atan2(x - px, z - pz) + PI; }
        info.world = {x, z, px, pz, vx: wx(plx, plz - 2.6), vz: wz(plx, plz - 2.6)};
        W3D.keepOut = (W3D.keepOut || []).concat([{x, z, r: 7, name: 'the Dinosaur Walk'}]);
      }
    });
    L.ready = true; L.sizes = {trex: '12.7 m long, hip 4.1 m, head 5.3 m', triceratops: '9.0 m, back 3.0 m, frill 4.0 m', stegosaurus: '9.5 m, plates to 4.1 m', ankylosaurus: '7.6 m, 1.8 m tall', pteranodon: '6 m wingspan', podokesaurus: '~1 m'};
    return true;
  }
  let t0 = performance.now(), tries = 0;
  (function boot() {
    if (L.ready) return; tries++;
    try { if (window.W3D_READY && W3D.dinosaur && W3D.dinosaur.ensure) W3D.dinosaur.ensure(); if (install()) return; } catch (e) { L.errors.push(String(e && e.message || e)); console.error('dino-life', e && e.stack || e); if (L.errors.length > 2) return; }
    if (tries < 400) setTimeout(boot, 700);
  })();
  let nf = 0, near = false;
  if (window.AFRAME && !AFRAME.components['fp-dino-life']) AFRAME.registerComponent('fp-dino-life', {tick: function (tm) {
    if (!L.ready) return; if ((nf++ & 15) === 0) { const c = this.el.camera, D = window.FP_DINOWORLD; if (c && D && D.site) { const p = c.getWorldPosition(new V3()); near = Math.hypot(p.x - D.site.x, p.z - D.site.z) < 450; } }
    if (!near) return; const t = tm / 1000; for (let i = 0; i < actors.length; i++) actors[i].anim(t + i * 1.7);
  }});
  (function attach() { const sc = document.querySelector('a-scene'); if (!sc || !window.AFRAME) return setTimeout(attach, 300); sc.setAttribute('fp-dino-life', ''); })();
  W3D.dinoLife = L;
})();
