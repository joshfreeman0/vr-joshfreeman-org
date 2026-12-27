// Drive Project Plans room (Dec 1 2026: "Take all the project plans in both the buildings and the design folder ... and build all of it
// out." / "Every single plan in their build out into Raynham pond.")
// One FP_ROOMS guest room ('driveplans'), one scene at a time (built on demand, disposed on switch / leave, same WebXR session):
// a Concourse hub plus one scene per plan, each at the plan's own dimensions with its own ground, sky, lights and plaque.
// Data: /raynham/vr/plans/plans.json (same file as the catalog page /raynham/vr/plans/). Low-poly, procedural, vertex-coloured merged meshes; family-friendly.
import {kit, panel, button, animate, skyAndLight, flat, person, dog} from './common.js?v=1';
let T = null, CTX = null, ROOT = null, SC = null, cur = null, DATA = null;
const F = 0.3048, D2R = Math.PI / 180;
const ORDER = ['widett-stadium', 'barn-of-animals', 'calf-pasture', 'linden-court-tennis', 'king-philip-tennis', 'raynham-ms-tennis', 'bsu-tennis',
  'taunton-state-hospital', 'ados-israel', 'goodmayes', 'nhs-model-ward', 'london-at-risk', 'aquaponics-farm', 'cohousing', 'thermae-vita', 'barnyard-garden'];
const hud = m => { if (CTX) CTX.toast(m); };
const plan = s => (DATA && DATA.plans.find(p => p.slug === s)) || {title: s, facts: []};
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------------- shared helpers ---------------- */
function ext(pts, depth, holes) { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  (holes || []).forEach(h => { const p = new T.Path(); h.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); s.holes.push(p); });
  const g = new T.ExtrudeGeometry(s, {depth, bevelEnabled: false, steps: 1, curveSegments: 6}); g.translate(0, 0, -depth / 2); return g; }
// gable roof prism: width w across x, rise h, length len along z
const gable = (K, w, h, len, c, p, ry, f) => K.add(ext([[-w / 2, 0], [w / 2, 0], [0, h]], len), c, p, [0, ry || 0, 0], null, f);
// simple house: walls w (x) by d (z) by h, gable roof along z
function house(K, o, f) { const {w, d, h} = o, ry = o.ry || 0, fr = K.frame(o.x || 0, 0, o.z || 0, ry); const m = f ? f.clone().multiply(fr) : fr;
  K.box(w, h, d, o.c || 0xb5654a, [0, h / 2, 0], null, m);
  if (o.flat) K.box(w + 0.4, 0.4, d + 0.4, o.rc || 0x555555, [0, h + 0.2, 0], null, m); else gable(K, w + 0.6, o.rise || w * 0.35, d + 0.6, o.rc || 0x4a4a4a, [0, h, 0], 0, m);
  if (o.win !== false) { const fl = Math.max(1, Math.floor(h / (o.fh || 3.4))), n = Math.max(1, Math.floor(d / 3.2)), wc = o.wc || 0x2b3a48;
    for (let k = 0; k < fl; k++) for (let i = 0; i < n; i++) { const z = -d / 2 + (i + 0.5) * d / n, y = (k + 0.55) * h / fl;
      K.box(0.12, 1.4, 1.0, wc, [w / 2 + 0.03, y, z], null, m); K.box(0.12, 1.4, 1.0, wc, [-w / 2 - 0.03, y, z], null, m); }
    const nf = Math.max(1, Math.floor(w / 3.2)); for (let k = 0; k < fl; k++) for (let i = 0; i < nf; i++) { const x = -w / 2 + (i + 0.5) * w / nf, y = (k + 0.55) * h / fl;
      K.box(1.0, 1.4, 0.12, wc, [x, y, d / 2 + 0.03], null, m); K.box(1.0, 1.4, 0.12, wc, [x, y, -d / 2 - 0.03], null, m); } }
  return m; }
function tree(K, x, z, s, c) { s = s || 1; K.cyl(0.18 * s, 0.25 * s, 2.2 * s, 0x6b4a2b, [x, 1.1 * s, z], 5); K.ico(1.6 * s, c || 0x3f7a35, [x, 3.2 * s, z], [1, 1.15, 1]); }
function cypress(K, x, z, s) { s = s || 1; K.cyl(0.12 * s, 0.15 * s, 1 * s, 0x6b4a2b, [x, 0.5 * s, z], 5); K.cone(0.7 * s, 5 * s, 0x2f5a2c, [x, 3.3 * s, z], 7); }
function trees(K, n, r0, r1, seed, keep) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r0 + r() * (r1 - r0), x = Math.cos(a) * d, z = Math.sin(a) * d;
  if (keep && keep(x, z)) continue; tree(K, x, z, 0.8 + r() * 0.8, r() < 0.5 ? 0x3f7a35 : 0x4d8a3c); } }
// tennis court on a 60 x 120 ft pad (metres), local frame at its centre, long axis along z
function court(K, f, surf, pad) { K.box(60 * F, 0.06, 120 * F, pad || 0x3d6b4f, [0, 0.03, 0], null, f); K.box(36 * F, 0.07, 78 * F, surf || 0x2f5d8c, [0, 0.04, 0], null, f);
  const L = 0xf4f4f4, y = 0.08, lw = 0.05, hx = 18 * F, sx = 13.5 * F, hz = 39 * F, svz = 21 * F;
  [[hx], [-hx], [sx], [-sx]].forEach(([x]) => K.box(lw, 0.02, 2 * hz, L, [x, y, 0], null, f));
  [hz, -hz].forEach(z => K.box(2 * hx, 0.02, lw, L, [0, y, z], null, f)); [svz, -svz].forEach(z => K.box(2 * sx, 0.02, lw, L, [0, y, z], null, f));
  K.box(lw, 0.02, 2 * svz, L, [0, y, 0], null, f);
  K.box(42 * F, 0.9, 0.03, 0x1a1a1a, [0, 0.5, 0], null, f); K.box(42 * F, 0.06, 0.05, 0xffffff, [0, 0.95, 0], null, f);
  [21 * F, -21 * F].forEach(x => K.cyl(0.04, 0.04, 1.07, 0x222222, [x, 0.53, 0], 6, null, f)); }
function pickle(K, f) { K.box(30 * F, 0.06, 60 * F, 0x3d6b4f, [0, 0.03, 0], null, f); K.box(20 * F, 0.07, 44 * F, 0x4a7fb0, [0, 0.04, 0], null, f);
  const L = 0xf4f4f4; [10 * F, -10 * F].forEach(x => K.box(0.05, 0.02, 44 * F, L, [x, 0.08, 0], null, f)); [22 * F, -22 * F, 7 * F, -7 * F].forEach(z => K.box(20 * F, 0.02, 0.05, L, [0, 0.08, z], null, f));
  K.box(22 * F, 0.86, 0.03, 0x1a1a1a, [0, 0.45, 0], null, f); }
// chain-link fence: posts and rails in K, mesh panels in Kg (translucent)
function fence(K, Kg, f, w, d, h) { const pts = []; const per = 2 * (w + d), n = Math.ceil(per / 3);
  for (let i = 0; i < n; i++) { let t = i * per / n, x, z; if (t < w) { x = -w / 2 + t; z = -d / 2; } else if ((t -= w) < d) { x = w / 2; z = -d / 2 + t; } else if ((t -= d) < w) { x = w / 2 - t; z = d / 2; } else { t -= w; x = -w / 2; z = d / 2 - t; }
    K.cyl(0.04, 0.04, h, 0x555b60, [x, h / 2, z], 5, null, f); }
  [[w, 0.05, 0, -d / 2], [w, 0.05, 0, d / 2], [0.05, d, w / 2, 0], [0.05, d, -w / 2, 0]].forEach(([a, b, x, z]) => { K.box(a, 0.05, b, 0x555b60, [x, h, z], null, f);
    Kg.box(Math.max(a, 0.02), h, Math.max(b, 0.02), 0x2a3a30, [x, h / 2, z], null, f); }); }
function canvasLabel(g, text, p, ry, w, o) { o = o || {}; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
  x.fillStyle = o.bg || 'rgba(16,30,38,0.85)'; x.fillRect(0, 0, 512, 96); x.strokeStyle = o.edge || '#d4af37'; x.lineWidth = 6; x.strokeRect(3, 3, 506, 90);
  let fs = 46; x.font = 'bold ' + fs + 'px Georgia, serif'; while (x.measureText(text).width > 480 && fs > 18) { fs -= 2; x.font = 'bold ' + fs + 'px Georgia, serif'; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.fg || '#ffe9a8'; x.fillText(text, 256, 50);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, w * 96 / 512), new T.MeshBasicMaterial({map: t, side: T.DoubleSide, fog: false}));
  m.position.set(...p); m.rotation.y = (ry || 0) * D2R; g.add(m); return m; }
const yawTo = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz)) / D2R;
function cow(K, x, z, ry, c) { const f = K.frame(x, 0, z, ry); K.box(1.6, 0.8, 0.7, c || 0xf2f2f2, [0, 1.0, 0], null, f); K.box(0.5, 0.45, 0.45, c || 0xf2f2f2, [0.95, 1.2, 0], null, f);
  K.box(0.5, 0.35, 0.72, 0x2a2a2a, [-0.2, 1.05, 0], null, f); [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]].forEach(([a, b]) => K.box(0.14, 0.6, 0.14, 0x3a3a3a, [a, 0.3, b], null, f)); }
function sheep(K, x, z, ry) { const f = K.frame(x, 0, z, ry); K.ico(0.5, 0xf4f1e6, [0, 0.75, 0], [1.3, 0.9, 0.9], null, f); K.box(0.25, 0.28, 0.25, 0x2a2a2a, [0.62, 0.85, 0], null, f);
  [[0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.2]].forEach(([a, b]) => K.box(0.08, 0.45, 0.08, 0x2a2a2a, [a, 0.22, b], null, f)); }
function hen(K, x, z, ry, c) { const f = K.frame(x, 0, z, ry); K.sph(0.16, c || 0xb5651d, [0, 0.22, 0], [1.3, 1, 1], 6, null, f); K.sph(0.08, c || 0xb5651d, [0.17, 0.36, 0], null, 5, null, f);
  K.box(0.05, 0.06, 0.03, 0xd8261c, [0.19, 0.45, 0], null, f); K.cone(0.025, 0.06, 0xf0b030, [0.26, 0.36, 0], 4, [0, 0, -90], f); }

/* ---------------- scene scaffold: sky, lights, ground, plaque, nav ---------------- */
function scaffold(g, el, slug, o) {
  skyAndLight(T, g, o.sky || 0x4f8fd0, o.hor || 0xdcecf6, o.gnd || 0x55663f, [60, 120, 40], 1.35);
  flat(T, g, o.R || 700, o.ground || 0x6f9a4a, 0, 48);
  const K = kit(T), Kd = kit(T), Kg = kit(T);
  const [sx, sz] = o.spawn, [tx, tz] = o.look || [0, 0], yaw = yawTo(sx, sz, tx, tz);
  const fx = (tx - sx) / (Math.hypot(tx - sx, tz - sz) || 1), fz = (tz - sz) / (Math.hypot(tx - sx, tz - sz) || 1);
  const px = sx + fx * 4.6 + fz * 3.6, pz = sz + fz * 4.6 - fx * 3.6, pry = Math.atan2(sx - px, sz - pz) / D2R;
  const P = plan(slug), lines = [P.title].concat(P.place ? [P.place] : [], P.facts || [], ['From the project Drive: ' + (P.folder || ''), 'vr.joshfreeman.org/raynham/?spot=' + slug]);
  const sy = o.sy || 0; panel(T, g, lines, {p: [px, 1.95 + sy, pz], ry: pry, w: 3.0, pxh: 820, fs: 29, post: !sy});
  navButtons(el, slug, px, pz, pry, sy);
  return {K, Kd, Kg, spawn: {x: sx, y: sy, z: sz, yaw}, finish() { g.add(K.build({jitter: o.jitter == null ? 0.05 : o.jitter})); g.add(Kd.build({side: T.DoubleSide, jitter: 0.03}));
    const gm = Kg.build({side: T.DoubleSide}); gm.material.transparent = true; gm.material.opacity = o.glassOp || 0.35; gm.material.depthWrite = false; gm.renderOrder = 2; g.add(gm); }};
}
function navButtons(el, slug, px, pz, pry, sy) { const a = pry * D2R, at = (dx, y) => [px + Math.cos(a) * dx, y + (sy || 0), pz - Math.sin(a) * dx];
  const i = ORDER.indexOf(slug), prev = ORDER[(i + ORDER.length - 1) % ORDER.length], next = ORDER[(i + 1) % ORDER.length];
  button(el, 'Drive Plans Concourse', at(2.55, 2.75), pry, '#ffe08a', () => show('drive-plans'), 1.7);
  button(el, 'Next plan >', at(2.55, 2.38), pry, '#bfe3ff', () => show(next), 1.7);
  button(el, '< Previous plan', at(2.55, 2.01), pry, '#bfe3ff', () => show(prev), 1.7);
  button(el, 'Overview (fly)', at(2.55, 1.64), pry, '#d8f5c8', () => place('air'), 1.7);
  button(el, 'Back to Raynham', at(2.55, 1.27), pry, '#9ffcff', () => leaveTo(null), 1.7); }
function leaveTo(spot) { if (!CTX) return; hud(spot ? 'Going to ' + spot : 'Back to Raynham'); CTX.leave(spot ? {spot} : {}); }
const air = (x, y, z, tx, tz, pitch) => ({x, y, z, yaw: yawTo(x, z, tx || 0, tz || 0), fly: true, pitch: pitch == null ? -0.45 : pitch});

/* ---------------- scenes ---------------- */
const BUILD = {};
BUILD['drive-plans'] = (g, el) => {
  skyAndLight(T, g, 0x3d7fc4, 0xe6f0f7, 0x5a6a48, [50, 120, 30], 1.3); flat(T, g, 600, 0x7a9a58, 0, 40);
  const K = kit(T); K.cyl(34, 34, 0.25, 0xcfc6b0, [0, 0.12, 0], 40); K.cyl(9, 9, 0.35, 0xb8ab8c, [0, 0.2, 0], 24);
  K.cyl(0.9, 1.4, 9, 0xe8e0c8, [0, 4.6, 0], 8); K.cone(1.0, 2.2, 0xd4af37, [0, 10.2, 0], 8);
  const list = (DATA ? DATA.plans : []).filter(p => p.slug !== 'drive-plans'), n = list.length, R = 24;
  list.forEach((p, i) => { const a = (i / n) * Math.PI * 2, x = Math.sin(a) * R, z = -Math.cos(a) * R, ry = Math.atan2(-x, -z) / D2R, built = p.status === 'built';
    const f = K.frame(x, 0, z, ry); K.box(3.2, 0.3, 1.2, 0x8a7d62, [0, 0.15, 0], null, f); K.box(0.25, 3.1, 0.25, built ? 0xd4af37 : 0x9fb8c8, [-1.45, 1.6, -0.2], null, f); K.box(0.25, 3.1, 0.25, built ? 0xd4af37 : 0x9fb8c8, [1.45, 1.6, -0.2], null, f);
    const pm = panel(T, g, [p.title, built ? p.place || '' : 'Already in Raynham'], {p: [x, 2.35, z], ry, w: 2.7, px: 512, pxh: 230, fs: 26, post: false, bg: built ? '#132a33' : '#1d2a1a'});
    const back = Math.sin(ry * D2R) * 0.02; pm.position.x += back;
    const dx = Math.sin(ry * D2R) * 0.25, dz = Math.cos(ry * D2R) * 0.25;
    button(el, built ? 'Go' : 'Go (home world)', [x + dx, 1.2, z + dz], ry, built ? '#ffd700' : '#9ffcff', () => built ? show(p.slug) : leaveTo(p.slug), 1.3); });
  const r = rng(7); for (let i = 0; i < 36; i++) { const a = r() * 6.283, d = 45 + r() * 120; tree(K, Math.cos(a) * d, Math.sin(a) * d, 0.9 + r()); }
  person(K, K.frame(4, 0, 6, 200), {skin: 0xe0b48c, hair: 0x3a2a1a, hairStyle: 'short', top: 0x3b6fb5, bottom: 0x2a2f3a, male: true});
  person(K, K.frame(5, 0, 6.6, 190), {skin: 0xc68a5a, hair: 0x1a1210, hairStyle: 'pony', top: 0xd9534f, bottom: 0x3a3f5a, h: 1.25});
  dog(K, K.frame(3.2, 0, 7, 160), {});
  g.add(K.build({jitter: 0.04}));
  panel(T, g, ['Drive Project Plans', 'Every project plan from the Buildings and Design folders, built at real size. Walk to a pylon and click Go.',
    'Gold pylons: built here. Blue pylons: already in the Raynham world.', 'Catalog with links: vr.joshfreeman.org/raynham/vr/plans/'], {p: [0, 2.2, 6.2], ry: 0, w: 3.4, pxh: 600, fs: 32, post: false});
  button(el, 'Back to Raynham', [0, 0.95, 6.25], 0, '#9ffcff', () => leaveTo(null), 1.9);
  return {spawn: {x: 0, y: 0, z: 11, yaw: 0}, subs: {air: air(0, 45, 60, 0, 0)}, R: 300};
};
BUILD['widett-stadium'] = (g, el) => {
  const S = scaffold(g, el, 'widett-stadium', {spawn: [0, 215], ground: 0x6c9a4c, R: 900}), {K, Kd, Kg} = S;
  K.box(560, 0.3, 470, 0x7aa65a, [0, 0.15, 0]);   // park deck
  Kd.add(new T.CylinderGeometry(140, 92, 44, 48, 1, true), 0x9aa3ad, [0, 22, 0], null, [1, 1, 0.82]);   // seating bowl
  Kd.add(new T.CylinderGeometry(146, 146, 50, 48, 1, true), 0xd8dde2, [0, 25, 0], null, [1, 1, 0.82]);   // facade
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; K.box(1.2, 50, 1.2, 0xb9c2cc, [Math.cos(a) * 146.5, 25, Math.sin(a) * 146.5 * 0.82]); }
  for (let k = 1; k < 5; k++) Kd.add(new T.CylinderGeometry(140 - k * 9.6 + 0.4, 140 - k * 9.6 + 0.4, 0.6, 48, 1, true), 0x6a2a2a, [0, 44 - k * 8.8, 0], null, [1, 1, 0.82]);
  K.add(new T.CylinderGeometry(92, 92, 0.4, 40), 0x3f8a3c, [0, 0.4, 0], null, [1, 1, 0.82]);
  K.box(110, 0.05, 70, 0x4a9a44, [0, 0.62, 0]); [-55, 55].forEach(x => K.box(0.4, 0.06, 70, 0xffffff, [x, 0.66, 0])); for (let x = -50; x <= 50; x += 10) K.box(0.3, 0.06, 70, 0xffffff, [x, 0.66, 0]);
  // retractable roof: rails + two panels drawn back
  [-60, 60].forEach(z => K.box(300, 2.5, 3, 0xe6e6e6, [0, 52, z * 0.82]));
  [-118, 118].forEach(x => Kg.box(70, 1.2, 104, 0xcfe6f2, [x, 53.5, 0]));
  // signature arch about 450 ft
  K.add(new T.TorusGeometry(137, 3.2, 6, 40, Math.PI), 0xf2f2f2, [0, 0, 0]);
  // apartment ring
  const r = rng(11); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.26, d = 225 + r() * 25, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9; if (z > 150 && Math.abs(x) < 70) continue;
    const h = 70 + r() * 80, w = 24 + r() * 8; K.box(w, h, w, [0xc9c2b4, 0xa9b4bf, 0xd8cbb5][i % 3], [x, h / 2, z]); for (let y = 6; y < h; y += 6) K.box(w + 0.3, 1.2, w + 0.3, 0x3a4a5a, [x, y, z]); }
  // station head house + river walk
  K.box(26, 7, 14, 0xd9dde1, [70, 3.5, 185]); Kg.box(24, 6, 12.2, 0x9fd0ef, [70, 3.5, 185]); canvasLabel(g, 'Widett Station (underground)', [70, 9, 192.2], 0, 14);
  K.box(40, 0.25, 900, 0x4a7ea8, [-320, 0.32, 0]);
  trees(K, 90, 165, 300, 3, (x, z) => Math.abs(x - 0) < 14 && z > 140 || (Math.abs(x - 70) < 18 && Math.abs(z - 185) < 12));
  K.box(10, 0.06, 80, 0xd2c8b0, [0, 0.34, 185]);
  canvasLabel(g, 'Widett Circle Stadium', [0, 60, 120], 0, 60);
  S.finish(); return {spawn: S.spawn, subs: {air: air(260, 170, 330, 0, 0, -0.42), field: {x: 0, y: 0.6, z: 30, yaw: 0}}, R: 880};
};
BUILD['barn-of-animals'] = (g, el, t) => {
  const S = scaffold(g, el, 'barn-of-animals', {spawn: [8, 135], look: [0, 97], ground: 0x77a352, R: 800}), {K, Kd} = S;
  const W = 440 * F / 2.0, L = 640 * F / 2.0;   // half sizes: 67 x 97.5 m
  // gambrel shell (double-sided): walls 10 m, knee at 24 m, ridge 33 m (82 ft clear under the trusses)
  const hw = 10, kx = 40, kh = 24, rh = 33, red = 0xa8322b, white = 0xf2efe6;
  const seg = (x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0) / D2R; Kd.box(len, 0.6, 2 * L, 0x6e2a24, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, ang]); };
  seg(-W, hw, -kx, kh); seg(-kx, kh, 0, rh); seg(0, rh, kx, kh); seg(kx, kh, W, hw);
  Kd.box(0.6, hw, 2 * L, red, [-W, hw / 2, 0]); Kd.box(0.6, hw, 2 * L, red, [W, hw / 2, 0]);
  const prof = [[-W, 0], [W, 0], [W, hw], [kx, kh], [0, rh], [-kx, kh], [-W, hw]], door = [[-12, 0.01], [12, 0.01], [12, 14], [-12, 14]].reverse();
  Kd.add(ext(prof, 0.6, [door]), red, [0, 0, L]); Kd.add(ext(prof, 0.6), red, [0, 0, -L]);
  K.box(26, 0.8, 0.8, white, [0, 14.4, L + 0.4]); [-12.4, 12.4].forEach(x => K.box(0.8, 14.4, 0.8, white, [x, 7.2, L + 0.4]));
  [-1, 1].forEach(sd => { const dx = sd * 24; K.box(12, 14, 0.4, red, [dx, 7, L + 1.2]); K.box(12, 0.6, 0.5, white, [dx, 0.3, L + 1.4]); K.box(12, 0.6, 0.5, white, [dx, 13.7, L + 1.4]);
    K.box(0.6, 18.4, 0.5, white, [dx, 7, L + 1.45], [0, 0, 49]); K.box(0.6, 18.4, 0.5, white, [dx, 7, L + 1.45], [0, 0, -49]); });
  K.box(9, 9, 0.6, white, [0, 26, L + 0.5]); K.box(7, 7, 0.7, 0x5a2a20, [0, 26, L + 0.6]);   // hay door
  for (let z = -L + 8; z < L; z += 16) [-1, 1].forEach(sd => K.box(0.3, 4, 8, white, [sd * (W + 0.4), 6, z]));
  for (let k = -4; k <= 4; k++) [-1, 1].forEach(sd => K.box(1.2, 4, 1.2, 0xd8d8d0, [sd * kx * 0.5 + k * 0.01, rh - 2, k * 20]));   // vents
  for (let k = -5; k <= 5; k++) K.box(2.4, 2.4, 2.4, 0xeeeeee, [0, rh + 1.2, k * 18]);   // cupolas
  // inside: floor, pool, hay-loft DJ booth, speaker stacks, light truss
  K.box(2 * W - 1, 0.1, 2 * L - 1, 0x7a5a3a, [0, 0.06, 0]);
  K.box(100 * F + 2, 0.5, 60 * F + 2, 0xd8d0c0, [0, 0.25, -30]); const pool = new T.Mesh(new T.PlaneGeometry(100 * F, 60 * F), new T.MeshPhongMaterial({color: 0x2a8ac0, shininess: 90}));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.52, -30); g.add(pool);
  K.box(24, 1, 10, 0x9a7444, [0, 8, -30 - 60 * F / 2 - 2]); [-11, 11].forEach(x => K.box(0.8, 8, 0.8, 0x6b4a2b, [x, 4, -30 - 60 * F / 2 - 6]));
  K.box(6, 1.1, 1.6, 0x202020, [0, 9, -30 - 60 * F / 2 + 1.5]); for (let i = 0; i < 10; i++) K.box(2.2, 1.2, 2.2, 0xe8cf7a, [-10 + i * 2.2, 9.1, -30 - 60 * F / 2 - 5.5]);   // DJ desk + hay bales
  [-1, 1].forEach(sd => { for (let k = 0; k < 4; k++) { const z = -60 + k * 30; K.box(3, 9, 3, 0x2a2a2a, [sd * 52, 4.5, z]); K.cyl(0.9, 0.9, 0.2, 0x555555, [sd * 52 - sd * 1.55, 6, z], 10, [0, 0, 90]); } });
  const lightsG = new T.Group(); const lm = new T.MeshBasicMaterial({color: 0xff66cc, fog: false}); for (let i = 0; i < 18; i++) { const b = new T.Mesh(new T.BoxGeometry(2.2, 0.5, 0.5), lm); b.position.set(-40 + (i % 9) * 10, 22, i < 9 ? -50 : -10); lightsG.add(b); } g.add(lightsG);
  // family zones: hay maze, petting barnyard, rooftop pasture annex
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 3) K.box(4.4, 2.2, 2.2, 0xe8cf7a, [-50 + i * 5, 1.1, 40 + j * 6]);
  [[30, 50, 0], [36, 44, 90], [42, 56, 40]].forEach(([x, z, r]) => cow(K, x, z, r)); [[24, 60], [27, 64], [33, 66], [38, 62]].forEach(([x, z], i) => sheep(K, x, z, i * 70));
  K.box(60, 12, 60, 0xb7aa96, [W + 40, 6, -40]); K.box(60, 0.6, 60, 0x6aa84f, [W + 40, 12.3, -40]); [[W + 30, -40], [W + 50, -30], [W + 40, -55]].forEach(([x, z], i) => cow(K, x, z, i * 60, i === 1 ? 0x8a5a3a : 0xf2f2f2));
  for (let i = 0; i < 4; i++) sheep(K, W + 22 + i * 6, -20, i * 40); for (let x = W + 10; x < W + 70; x += 3) K.box(0.15, 1.2, 0.15, 0x7a5a3a, [x, 12.9, -10]);
  canvasLabel(g, 'Rooftop Pasture', [W + 40, 16, -9.6], 0, 18);
  canvasLabel(g, 'The Barn of Animals - all ages', [0, 40, L + 2], 0, 70);
  for (let i = 0; i < 6; i++) { const x = -14 + i * 5.6; person(K, K.frame(x, 0, L + 18 + (i % 2) * 2, 180), {skin: [0xe0b48c, 0xc68a5a, 0x8d5a3b][i % 3], hair: 0x2a1a10, hairStyle: ['short', 'bob', 'pony'][i % 3], top: [0x3b6fb5, 0xd9534f, 0x5cb85c, 0xf0ad4e][i % 4], bottom: 0x2a2f3a, h: i % 3 === 2 ? 1.2 : 1.7, male: i % 2 === 0}); }
  trees(K, 60, 170, 330, 5);
  S.finish(); let tt = 0;
  return {spawn: S.spawn, subs: {air: air(190, 120, 260, 0, 0), inside: {x: 0, y: 0, z: 60, yaw: 0}, roof: {x: W + 40, y: 12.6, z: -20, yaw: 0}}, R: 780,
    ground: (x, z) => (Math.abs(x - (W + 40)) < 30 && Math.abs(z + 40) < 30) ? 12.6 : 0,
    tick: dt => { tt += dt / 1000; lm.color.setHSL((tt * 0.08) % 1, 0.85, 0.6); }};
};
BUILD['calf-pasture'] = (g, el) => {
  const S = scaffold(g, el, 'calf-pasture', {spawn: [-10, 70], look: [0, 0], ground: 0x7d9a5a}), {K} = S;
  const stone = 0x8c6f5a, trim = 0xc9b79a, roof = 0x4b5258;
  const EW = 201 * F, ED = 72 * F;   // 61.3 x 21.9 m
  K.box(EW, 11, ED, stone, [0, 5.5, 0]); K.add(new T.ConeGeometry(1, 1, 4), roof, [0, 11 + 3.5, 0], [0, 45, 0], [EW * 0.72, 7, ED * 0.72]);
  K.box(20, 18, ED + 2, stone, [0, 9, 0]); K.add(new T.ConeGeometry(1, 1, 4), roof, [0, 18 + 3, 0], [0, 45, 0], [15.5, 6, 17.5]); gable(K, 8, 3, ED + 2.4, roof, [0, 20.5, 0]);
  K.box(14, 9, 18, stone, [EW / 2 - 7, 4.5, ED / 2 + 9]); K.add(new T.ConeGeometry(1, 1, 4), roof, [EW / 2 - 7, 11, ED / 2 + 9], [0, 45, 0], [11, 4, 13]);   // L wing
  for (let i = 0; i < 12; i++) { const x = -EW / 2 + 3 + i * (EW - 6) / 11; if (Math.abs(x) < 10) continue; K.box(1.8, 4.6, 0.3, 0x283038, [x, 4.6, ED / 2 + 0.05]); K.cyl(0.9, 0.9, 0.3, 0x283038, [x, 6.9, ED / 2 + 0.05], 8, [90, 0, 0]); K.box(2.4, 0.5, 0.4, trim, [x, 2.1, ED / 2 + 0.1]); }
  K.box(4, 7, 0.3, 0x283038, [0, 5.5, ED / 2 + 1.05]); K.cyl(2, 2, 0.3, 0x283038, [0, 9, ED / 2 + 1.05], 10, [90, 0, 0]); for (let k = 0; k < 3; k++) K.box(2.2, 3, 0.3, 0x283038, [-5 + k * 5, 13.5, ED / 2 + 1.05]);
  K.box(EW + 0.6, 0.6, ED + 0.6, trim, [0, 11, 0]);
  K.cyl(2.2, 3.2, 48, 0x8a5a44, [-EW / 2 - 8, 24, -4], 10); K.cyl(2.6, 2.6, 2, trim, [-EW / 2 - 8, 48, -4], 10);   // stack
  house(K, {x: 30, z: 26, w: 32 * F, d: 25 * F, h: 6, c: stone, rc: roof, rise: 3}); canvasLabel(g, 'Gate House', [30, 10.5, 30.5], 0, 6);
  { const cw = 129 * F, cd = 59.5 * F, cz = -ED / 2 - 12 - cd / 2; [[cw, 1, 0, -cd / 2], [cw, 1, 0, cd / 2], [1, cd, -cw / 2, 0], [1, cd, cw / 2, 0]].forEach(([w, d, x, z], i) => K.box(w, i === 1 ? 3.2 : 1.4, d, trim, [x, i === 1 ? 1.6 : 0.7, cz + z])); }   // surviving wall + outline
  K.box(129 * F, 0.2, 59.5 * F, 0x9a9488, [0, 0.12, -ED / 2 - 12 - 59.5 * F / 2]); canvasLabel(g, 'Coal House footprint', [0, 3, -ED / 2 - 11.5], 180, 10);
  K.box(140, 0.12, 60, 0x55585c, [-110, 0.08, 40]); for (let i = 0; i < 20; i++) K.box(0.15, 0.03, 5, 0xeeeeee, [-170 + i * 6, 0.16, 40]); canvasLabel(g, 'Lot A (5.8 acres) - ground lease', [-110, 2.5, 72], 0, 16);
  K.box(110, 0.12, 60, 0x60656a, [100, 0.08, -40]); canvasLabel(g, 'Lot B (4.2 acres) - ground lease', [100, 2.5, -8], 0, 16);
  K.box(900, 0.2, 400, 0x3f78a0, [0, 0.1, -330]);   // Dorchester Bay
  trees(K, 40, 120, 260, 9, (x, z) => z < -120);
  S.finish(); return {spawn: S.spawn, subs: {air: air(90, 70, 110, 0, 0)}, R: 680};
};
BUILD['linden-court-tennis'] = (g, el) => {
  const S = scaffold(g, el, 'linden-court-tennis', {spawn: [-4, 22], look: [0, 0], ground: 0x6a8c4c}), {K, Kd, Kg} = S;
  const CL = 110 * F, CW = 39 * F, brick = 0x9a4a36, L = CL + 4, Wd = CW + 4, H = 13;   // building shell, cutaway on the street side
  Kd.box(L, H, 0.5, brick, [0, H / 2, -Wd / 2]); Kd.box(0.5, H, Wd, brick, [-L / 2, H / 2, 0]); Kd.box(0.5, H, Wd, brick, [L / 2, H / 2, 0]);
  Kd.box(L, 2.2, 0.5, brick, [0, H - 1.1, Wd / 2]); for (let x = -L / 2; x <= L / 2; x += 6) Kd.box(0.9, H, 0.6, brick, [x, H / 2, Wd / 2]);
  gable(K, Wd + 1, 4, L + 1, 0x4a4f55, [0, H, 0]); for (let i = -2; i <= 2; i++) Kg.box(5, 0.2, 3, 0xcfe6f2, [i * 7, H + 2.1, 0]);
  K.box(CL, 0.12, CW, 0x2e4a3c, [0, 0.06, 0]); K.box(L - 0.6, 0.1, Wd - 0.6, 0x3a3a3a, [0, 0.03, 0]);
  K.box(CL, 0.02, 0.06, 0xffffff, [0, 0.14, 0]);
  const pd = 7 * F * 0.95, ph = 7 * F; // penthouses on three sides
  [[CL, -CW / 2 + pd / 2, 0], [CW - 2 * pd, null, 1], [CW - 2 * pd, null, -1]].forEach(([len, z, end], i) => {
    if (!end) { K.box(len, 2.2, pd, 0x2b2b2b, [0, 1.1, z]); K.box(len, 0.25, pd + 0.4, 0x6b4a32, [0, ph, z], [-14, 0, 0]); }
    else { K.box(pd, 2.2, len, 0x2b2b2b, [end * (CL / 2 - pd / 2), 1.1, pd / 2]); K.box(pd + 0.4, 0.25, len, 0x6b4a32, [end * (CL / 2 - pd / 2), ph, pd / 2], [0, 0, end * 14]); } });
  K.box(2.4, 2.6, 2.4, 0xd8d0b8, [CL / 2 - 1.2, 1.3, CW / 2 - 1.2], [0, 45, 0]);   // tambour
  K.box(0.2, 1.4, 1.4, 0x111111, [CL / 2 - 0.1, 1.1, -1.5]); canvasLabel(g, 'grille', [CL / 2 - 0.3, 2.3, -1.5], -90, 1.6);
  K.box(0.2, 1.8, 20 * F, 0x111111, [-CL / 2 + 0.12, 1.6, 0]); canvasLabel(g, 'dedans', [-CL / 2 + 0.5, 3.0, 0], 90, 2);
  K.add(ext([[-CW / 2, 0], [CW / 2, 0], [CW / 2, 5 * F], [0, 3 * F], [-CW / 2, 5 * F]], 0.05), 0x1a1a1a, [0, 0, 0], [0, 90, 0]);   // sagging net 3 ft centre / 5 ft sides
  canvasLabel(g, 'Linden Street court tennis (cutaway)', [0, H + 6, 4], 0, 14);
  K.box(80, 0.1, 10, 0x4a4a4a, [0, 0.05, Wd / 2 + 8]); house(K, {x: -L / 2 - 9, z: 0, w: 12, d: 16, h: 10, c: 0xc8b89a}); house(K, {x: L / 2 + 10, z: -2, w: 13, d: 14, h: 12, c: 0x9c5b45});
  trees(K, 20, 50, 120, 4);
  S.finish(); return {spawn: S.spawn, subs: {air: air(18, 26, 34, 0, 0), court: {x: 6, y: 0, z: 1, yaw: 90}}, R: 500};
};
function courtsScene(slug, opt) { return (g, el) => {
  const S = scaffold(g, el, slug, {spawn: opt.spawn, look: opt.look || [0, 0], ground: 0x6f9a4a}), {K, Kg} = S;
  opt.courts.forEach(([x, z]) => court(K, K.frame(x, 0, z, 0), opt.surf));
  (opt.pick || []).forEach(([x, z]) => pickle(K, K.frame(x, 0, z, 0)));
  opt.fences.forEach(([x, z, w, d]) => fence(K, Kg, K.frame(x, 0, z, 0), w, d, 3.05));
  opt.extra(K, g); S.finish(); return {spawn: S.spawn, subs: {air: air(opt.air[0], opt.air[1], opt.air[2], opt.look ? opt.look[0] : 0, opt.look ? opt.look[1] : 0)}, R: 600}; }; }
BUILD['king-philip-tennis'] = courtsScene('king-philip-tennis', {spawn: [8, 32], surf: 0x2f6d8c, courts: [[-9.15, 0], [9.15, 0]], pick: [[32, -4.6], [41.2, -4.6]],
  fences: [[0, 0, 36.6, 36.6], [36.6, -4.6, 18.3, 18.3]], air: [50, 40, 60],
  extra: (K, g) => { house(K, {x: -45, z: -10, w: 40, d: 18, h: 5, c: 0xd8cdb5, rc: 0x5a5f66, rise: 4, ry: 90}); canvasLabel(g, 'Senior Center', [-35, 8, -10], 90, 10);
    canvasLabel(g, 'Pickleball (2 courts)', [36.6, 4.2, 4.8], 0, 8); canvasLabel(g, 'King Philip Tennis Courts', [0, 5.5, 18.6], 0, 14);
    K.box(30, 0.08, 14, 0x55585c, [10, 0.05, 30]); for (let x = 0; x < 170; x += 12) K.box(0.12, 1.1, 0.12, 0x7a5a3a, [-80 + x, 0.55, -50]);
    for (let i = 0; i < 6; i++) K.box(60, 0.25, 8, i % 2 ? 0x8a9a4a : 0x6a8a3a, [60, 0.12, -70 - i * 9]); trees(K, 50, 70, 220, 21, (x, z) => z < -60 && x > 20); } });
BUILD['raynham-ms-tennis'] = courtsScene('raynham-ms-tennis', {spawn: [6, 30], courts: [[-9.15, 0], [9.15, 0]], surf: 0x3b7a55, fences: [[0, 0, 36.6, 36.6]], air: [40, 36, 55],
  extra: (K, g) => { house(K, {x: 0, z: -70, w: 110, d: 28, h: 8, c: 0xa8553f, flat: true, rc: 0x6a6a6a}); K.box(14, 9, 2, 0xe6e0d0, [0, 4.5, -55.5]);
    canvasLabel(g, 'Raynham Tennis Courts', [0, 11, -55], 0, 18); canvasLabel(g, 'Two rebuilt hard courts', [0, 5.5, 18.6], 0, 12);
    K.cyl(0.08, 0.1, 10, 0xdddddd, [12, 5, -50], 6); K.box(1.6, 1, 0.03, 0xb22234, [12.8, 9.4, -50]);
    K.box(90, 0.1, 55, 0x5f9a46, [80, 0.06, -10]); K.box(0.3, 2.4, 7.3, 0xffffff, [36, 1.2, -10]); trees(K, 50, 90, 240, 33); } });
BUILD['bsu-tennis'] = (g, el) => {
  const S = scaffold(g, el, 'bsu-tennis', {spawn: [0, 110], look: [0, 20], ground: 0x6f9a4a, R: 800}), {K, Kd, Kg} = S;
  const HW = 360 * F, HD = 130 * F;   // 109.7 x 39.6 m, about 40 ft clear at the net
  for (let i = 0; i < 6; i++) court(K, K.frame(-HW / 2 + HD / 2 * 0 + (i + 0.5) * HW / 6, 0, 0, 90), 0x2f5d8c, 0x6a3a3a);
  K.box(HW, 0.05, HD, 0x6a3a3a, [0, 0.02, 0]);
  Kd.add(new T.CylinderGeometry(HD * 0.62, HD * 0.62, HW, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84), 0xdfe4ea, [0, 4.5, 0], [0, 0, 90]);
  Kd.box(HW, 5, 0.4, 0xb8c0c8, [0, 2.5, -HD / 2]); Kg.box(HW, 5, 0.3, 0xcfe6f2, [0, 2.5, HD / 2]);
  Kg.add(ext(Array.from({length: 13}, (_, i) => { const a = -Math.PI * 0.42 + i / 12 * Math.PI * 0.84; return [Math.sin(a) * HD * 0.62, 4.5 + Math.cos(a) * HD * 0.62 - 0.0]; }).concat([[HD * 0.62 * Math.sin(Math.PI * 0.42), 0], [-HD * 0.62 * Math.sin(Math.PI * 0.42), 0]]).reverse(), 0.3), 0xcfe6f2, [-HW / 2, 0, 0], [0, 90, 0]);
  K.box(HW, 9, 70 * F, 0xb5b0a4, [0, 4.5, -HD / 2 - 70 * F / 2]); for (let x = -HW / 2 + 3; x < HW / 2; x += 4) K.box(2.6, 1.4, 0.2, 0x2b3a48, [x, 6.2, -HD / 2 - 70 * F + 0.0]);
  K.box(130 * F, 11, 80 * F, 0xa9a49a, [HW / 2 + 130 * F / 2 + 2, 5.5, -HD / 2 - 80 * F / 2 + 4]);
  canvasLabel(g, 'Training gym', [HW / 2 + 22, 13, -HD / 2 + 4.3], 0, 10); canvasLabel(g, 'Indoor hall: 6 courts', [0, 30, HD / 2 + 1], 0, 24);
  const bank = (cx) => { for (let i = 0; i < 4; i++) court(K, K.frame(cx - 90 * F + i * 60 * F, 0, 0, 0), 0x3a7a55, 0x4a6a8a); fence(K, Kg, K.frame(cx, 0, 0, 0), 240 * F, 120 * F, 3.05); };
  const gz = HD / 2 + 30; K.box(2 * 240 * F + 30 * F, 0.05, 120 * F, 0x4a6a8a, [0, 0.02, gz]); bank(-120 * F - 15 * F); bank(120 * F + 15 * F);
  for (let i = -4; i <= 4; i++) K.box(30 * F - 1, 0.1, 6, 0xcfc6b0, [0, 0.1, gz + i * 4]);
  canvasLabel(g, 'Outdoor: 8 courts in two banks of 4', [0, 6, gz + 120 * F / 2 + 1], 0, 18); trees(K, 50, 140, 300, 17);
  S.finish(); return {spawn: S.spawn, subs: {air: air(120, 90, 170, 0, 10), inside: {x: -40, y: 0, z: 0, yaw: -90}}, R: 780};
};
BUILD['taunton-state-hospital'] = (g, el) => {
  const S = scaffold(g, el, 'taunton-state-hospital', {spawn: [0, 95], look: [0, 30], ground: 0x6f9a4a, R: 900}), {K, Kg} = S;
  for (let k = -2; k <= 2; k++) { const x = k * 34, z = Math.abs(k) * -12; K.box(30, 0.6, 14, 0x9fb88a, [x, 0.3, z]); }
  K.cyl(6, 6, 0.8, 0xbfb8a0, [0, 0.4, 2], 16); K.cyl(0.6, 0.8, 4, 0xd8d0b8, [0, 2.4, 2], 8); canvasLabel(g, 'Kirkbride footprint (memorial garden)', [0, 6, 4], 0, 16);
  const bl = [[-90, 30, 0], [-60, 60, 90], [70, 40, 0], [100, 70, 90], [-20, 80, 0], [40, 90, 0]];
  bl.forEach(([x, z, r], i) => house(K, {x, z: z - 60, w: 14, d: 36, h: 10, c: i % 2 ? 0xa8553f : 0xb06a4c, rc: 0x4a4a4a, rise: 4, ry: r}));
  canvasLabel(g, 'Refurbished buildings: apartments', [-90, 18, -30 + 20], 0, 16);
  for (let i = 0; i < 8; i++) house(K, {x: -60 + i * 15, z: 60, w: 9, d: 10, h: 6, c: [0xe8e0d0, 0xc9d6df, 0xe6d3b3, 0xd8e3d0][i % 4], rc: 0x5a4a44, rise: 3.5});
  canvasLabel(g, 'New family homes', [0, 12, 66], 0, 12);
  house(K, {x: 75, z: -5, w: 24, d: 18, h: 7, c: 0xd8cdb5, flat: true}); canvasLabel(g, 'Community hall', [75, 10, 4.5], 0, 10);
  K.box(60, 0.2, 900, 0x3f78a0, [-170, 0.1, 0]); K.box(64, 1, 4, 0x8a7a64, [-170, 1, 20]); canvasLabel(g, 'Mill River', [-170, 4, 24], 0, 10);
  K.box(140, 0.1, 80, 0x8a9a7a, [40, 0.06, -150]); for (let i = 0; i < 4; i++) house(K, {x: i * 32 - 10, z: -150, w: 20, d: 30, h: 9, c: 0xb8b2a6, flat: true});
  fence(K, Kg, K.frame(40, 0, -150, 0), 150, 90, 2.4); canvasLabel(g, 'Operating hospital: kept secure and separate', [40, 13, -104], 0, 22);
  trees(K, 120, 30, 320, 23, (x, z) => (Math.abs(x - 40) < 80 && Math.abs(z + 150) < 50) || Math.abs(x + 170) < 34 || Math.hypot(x, z - 60) < 70 && Math.abs(z - 60) < 8);
  S.finish(); return {spawn: S.spawn, subs: {air: air(150, 110, 220, 0, -20)}, R: 880};
};
BUILD['ados-israel'] = (g, el) => {
  const S = scaffold(g, el, 'ados-israel', {spawn: [3, 24], look: [0, 0], ground: 0x8a8a84}), {K} = S;
  const W = 12, D = 26, z0 = 6, lime = 0xd8cdb2, brick = 0x9a4a36;
  K.box(80, 0.15, 10, 0x3a3a3c, [0, 0.07, 16]); K.box(80, 0.25, 4, 0xb8b4aa, [0, 0.12, 10]);
  K.box(W, 5, D, lime, [0, 2.5, z0 - D / 2]); for (let y = 0.8; y < 5; y += 0.6) K.box(W + 0.06, 0.06, 0.06, 0xa89c84, [0, y, z0 + 0.01]);
  K.box(W, 6.5, D, brick, [0, 5 + 3.25, z0 - D / 2]); gable(K, W + 0.4, 4.2, D + 0.4, 0x4a4f55, [0, 11.5, z0 - D / 2]);
  K.add(ext([[-W / 2 - 0.2, 0], [W / 2 + 0.2, 0], [0, 4.2]], 0.5), lime, [0, 11.5, z0 + 0.2]);
  K.box(W + 0.6, 0.5, 0.6, lime, [0, 11.3, z0 + 0.1]);
  K.box(3, 3.6, 0.4, 0x2a2420, [0, 1.8, z0 + 0.05]); [-2.1, 2.1].forEach(x => { K.cyl(0.28, 0.3, 3.8, 0xe6dcc4, [x, 1.9, z0 + 0.35], 10); K.box(0.8, 0.3, 0.8, 0xe6dcc4, [x, 3.9, z0 + 0.35]); });
  K.add(ext([[-2.8, 0], [2.8, 0], [0, 1.3]], 0.5), 0xe6dcc4, [0, 4.05, z0 + 0.35]);
  K.box(3.2, 3.4, 0.3, 0x2b3a48, [0, 7.4, z0 + 0.05]); K.cyl(1.6, 1.6, 0.3, 0x2b3a48, [0, 9.1, z0 + 0.05], 14, [90, 0, 0]); K.cyl(1.9, 1.9, 0.25, lime, [0, 9.1, z0 + 0.0], 14, [90, 0, 0]);
  for (let i = 0; i < 6; i++) { K.box(0.12, 2.2, 1.2, 0x2b3a48, [W / 2 + 0.03, 8, z0 - 3 - i * 4]); K.box(0.12, 1.6, 1.0, 0x2b3a48, [W / 2 + 0.03, 2.6, z0 - 3 - i * 4]); }
  canvasLabel(g, 'CONGREGATION ADOS ISRAEL', [0, 4.65, z0 + 0.62], 0, 5.2, {bg: '#d8cdb2', fg: '#4a3a2a', edge: '#b8a88a'});
  house(K, {x: -15, z: z0 - 12, w: 14, d: 24, h: 8, c: 0xb8a48a, flat: true}); house(K, {x: 16, z: z0 - 11, w: 16, d: 22, h: 6, c: 0x8a5a48, flat: true});
  for (let i = 0; i < 5; i++) tree(K, -30 + i * 15, 12.5, 0.8);
  S.finish(); return {spawn: S.spawn, subs: {air: air(25, 22, 40, 0, 0)}, R: 400};
};
BUILD['goodmayes'] = (g, el) => {
  const S = scaffold(g, el, 'goodmayes', {spawn: [0, 120], look: [0, 40], ground: 0x6f9a4a, R: 900, sky: 0x7aa0c8}), {K} = S;
  const yb = 0xc9b07a;
  for (let i = -3; i <= 3; i++) { const x = i * 28, z = -Math.abs(i) * 14; house(K, {x, z, w: 12, d: 40, h: 11, c: yb, rc: 0x5a4a44, rise: 4.5}); }
  K.box(24, 11, 12, yb, [0, 5.5, 26]); K.box(6, 28, 6, yb, [0, 14, 18]); K.box(7, 3, 7, 0x5a4a44, [0, 29.5, 18]);
  canvasLabel(g, '1901 asylum ranges: converted to homes', [0, 34, 22], 0, 22);
  for (let i = 0; i < 10; i++) house(K, {x: -110 + i * 10, z: 60, w: 8, d: 10, h: 7, c: [0xd6c8b0, 0xb6604a, 0xe0d8c8][i % 3], rc: 0x4a4a4a, rise: 3});
  canvasLabel(g, 'New homes (about 500 across the site)', [-65, 12, 66], 0, 18);
  house(K, {x: 110, z: 40, w: 50, d: 22, h: 10, c: 0xd8d4cc, flat: true}); K.box(100, 0.1, 60, 0x5f9a46, [130, 0.06, 100]); canvasLabel(g, 'Secondary school', [110, 14, 52], 0, 14);
  K.box(30, 9, 20, 0xe8eef2, [60, 4.5, 90]); canvasLabel(g, 'Health hub', [60, 12, 100.5], 0, 10);
  K.box(70, 18, 40, 0xc8ccd0, [-120, 9, -60]); canvasLabel(g, 'King George Hospital (stays open)', [-120, 22, -39], 0, 20);
  K.box(36, 8, 20, 0xdcd2c0, [90, 4, -50]); canvasLabel(g, 'Sunflowers Court (stays open)', [90, 12, -39.5], 0, 16);
  panel(T, g, ['Redbridge Council: ideas board', 'Housing: more family-size homes and homes for key workers on the Goodmayes site.', 'Homelessness: move-on homes and early help so families are not placed in temporary rooms.',
    'Health: a health hub next door to the hospitals, with mental-health services in modern buildings.'], {p: [14, 2.2, 108], ry: -20, w: 3.2, pxh: 640, fs: 30});
  trees(K, 90, 40, 330, 41, (x, z) => (x > 70 && x < 190 && z > 60 && z < 135) || (x < -70 && z > 50));
  S.finish(); return {spawn: S.spawn, subs: {air: air(160, 120, 230, 0, 0)}, R: 880};
};
BUILD['nhs-model-ward'] = (g, el) => {
  const S = scaffold(g, el, 'nhs-model-ward', {spawn: [3.5, 35.5], look: [0, 0], sy: 4, ground: 0x77a352}), {K, Kg} = S;
  const R = 22, d = 7;   // square courtyard ward, roof left off to show the plan
  const room = (f, i) => { K.box(4.6, 3, 0.2, 0xe6e2da, [0, 1.5, -d / 2], null, f); K.box(0.2, 3, d, 0xe6e2da, [2.3, 1.5, 0], null, f); K.box(2, 0.6, 1, 0xffffff, [0.6, 0.45, -1.8], null, f);
    K.box(1.6, 3, 1.6, 0xd7e4ec, [-1.4, 1.5, -2.6], null, f); Kg.box(3.6, 2, 0.08, 0xcfe6f2, [0, 1.6, d / 2], null, f); K.box(0.8, 0.8, 0.5, 0x8a6a4a, [1.5, 0.4, 1.8], null, f); };
  for (let s = 0; s < 4; s++) { const ry = s * 90; for (let i = 0; i < 9; i++) { const along = -R + 3 + i * 5, f = K.frame(...rot(along, -R + d / 2 + 2, ry), ry + 180); if (s % 2 || i !== 4) room(f, i); else K.box(4.6, 1.1, 2.2, 0x9ac0d8, [0, 0.55, 0], null, f); } }
  function rot(x, z, ry) { const a = ry * D2R; return [x * Math.cos(a) + z * Math.sin(a), 0, -x * Math.sin(a) + z * Math.cos(a)]; }
  for (let s = 0; s < 4; s++) { const f = K.frame(0, 0, 0, s * 90); K.box(2 * R + 1, 3, 0.4, 0xd8d0c4, [0, 1.5, -R], null, f); K.box(2 * R - 4, 0.05, 3, 0xcfc6b0, [0, 0.05, -R + d + 3.5], null, f); }
  K.box(2 * R, 0.08, 2 * R, 0xdcd6c8, [0, 0.04, 0]); K.box(2 * R - 2 * (d + 5), 0.1, 2 * R - 2 * (d + 5), 0x6aa84f, [0, 0.07, 0]);
  [[-5, -4], [5, 3], [-3, 6], [4, -6]].forEach(([x, z]) => tree(K, x, z, 0.8, 0x5aa047)); for (let i = 0; i < 4; i++) K.box(1.8, 0.45, 0.5, 0x8a6a4a, [-6 + i * 4, 0.3, 8]);
  canvasLabel(g, 'Roof removed to show the plan', [0, 4.2, R + 0.6], 0, 9);
  K.box(16, 4, 8, 0xb8b0a0, [0, 2, 33]); for (let i = 0; i < 10; i++) K.box(2, 0.4 * (i + 1), 0.6, 0xa8a090, [-9, 0.2 * (i + 1), 37 - i * 0.6]);   // viewing deck + steps
  for (const x of [-8, 8]) K.box(0.1, 1, 8, 0x555555, [x, 4.5, 33]); K.box(16, 1, 0.1, 0x555555, [0, 4.5, 29]);
  canvasLabel(g, 'Nurse base / day room', [0, 4, -R + 6], 0, 8);
  trees(K, 40, 40, 160, 13);
  S.finish(); return {spawn: S.spawn, subs: {air: air(0, 45, 45, 0, 0, -0.8)}, R: 500, ground: (x, z) => (Math.abs(x) < 8 && z > 29 && z < 37) ? 4 : (x > -10 && x < -8 && z > 31 && z < 37.5) ? Math.max(0, Math.min(4, (37.5 - z) / 0.6 * 0.4)) : 0};
};
BUILD['london-at-risk'] = (g, el) => {
  const S = scaffold(g, el, 'london-at-risk', {spawn: [0, 34], look: [0, 0], ground: 0x8a8a7a, sky: 0x8aa6c0}), {K} = S;
  K.cyl(30, 30, 0.2, 0xb8b0a0, [0, 0.1, 0], 40);
  const B = [['Charles Edward Brooke School', 'Lambeth', 'school'], ['Hackney Disinfecting Station', 'Hackney', 'works'], ['Ladywell Playtower', 'Lewisham', 'baths'], ["Former Coroner's Court", 'Lewisham', 'civic'],
    ["Kirkaldy's Testing Works", 'Southwark', 'works'], ['Holy Trinity, Cloudesley Sq', 'Islington', 'church'], ['St Peter, Camberwell', 'Southwark', 'church'], ["Foreman's House, College Farm", 'Barnet', 'house'],
    ['Former Police Station, Rainham Rd S', 'Barking & Dagenham', 'civic'], ['King Edward Hall', 'Barnet', 'clock'], ['Former Police Station, Walton St', 'Kensington & Chelsea', 'civic'],
    ['Palace of Westminster', 'Westminster', 'palace'], ['Royal Mint Court', 'Tower Hamlets', 'mint'], ['Goodmayes Hospital buildings', 'Redbridge', 'asylum'], ['St Mary, Wanstead', 'Redbridge', 'church'],
    ['Christ Church, Wanstead', 'Redbridge', 'spire'], ['Garden Temple, Wanstead', 'Redbridge', 'temple'], ['King George Hospital', 'Redbridge', 'modern'], ['Sunflowers Court', 'Redbridge', 'modern']];
  const yb = 0xc9b07a, rb = 0xa8553f, st = 0xd8d0bc;
  const MODEL = {school: f => { K.box(5, 3, 2.4, yb, [0, 1.5, 0], null, f); gable(K, 2.6, 1.2, 5, 0x5a5a5a, [0, 3, 0], 90, f); K.box(1, 4, 1, yb, [0, 2, 0], null, f); },
    works: f => { K.box(4.6, 2.6, 2.6, rb, [0, 1.3, 0], null, f); gable(K, 2.8, 1, 4.8, 0x4a4a4a, [0, 2.6, 0], 90, f); K.cyl(0.25, 0.35, 5, rb, [1.8, 2.5, -0.8], 6, null, f); },
    baths: f => { K.box(4.4, 2.6, 2.8, rb, [0, 1.3, 0], null, f); K.box(1.2, 5, 1.2, st, [-1.6, 2.5, 0.8], null, f); K.cone(0.9, 1.2, 0x4a4a4a, [-1.6, 5.6, 0.8], 4, null, f); },
    civic: f => { K.box(3.6, 3, 2.6, rb, [0, 1.5, 0], null, f); K.box(3.8, 0.3, 2.8, st, [0, 3.1, 0], null, f); K.box(1, 1.8, 0.1, 0x2a2420, [0, 0.9, 1.31], null, f); },
    church: f => { K.box(2.6, 2.8, 5, st, [0, 1.4, 0], null, f); gable(K, 2.8, 1.6, 5.2, 0x4a4a4a, [0, 2.8, 0], 0, f); K.box(1.4, 5, 1.4, st, [0, 2.5, 2.8], null, f); },
    spire: f => { K.box(2.6, 2.8, 5, st, [0, 1.4, 0], null, f); gable(K, 2.8, 1.6, 5.2, 0x4a4a4a, [0, 2.8, 0], 0, f); K.box(1.3, 4, 1.3, st, [0, 2, 2.8], null, f); K.cone(0.8, 3, 0x6a6a6a, [0, 5.5, 2.8], 8, null, f); },
    house: f => { K.box(3, 2.6, 2.4, 0xd8c8a8, [0, 1.3, 0], null, f); gable(K, 3.2, 1.3, 2.6, 0x7a3a2a, [0, 2.6, 0], 90, f); },
    clock: f => { K.box(5, 3, 2.4, rb, [0, 1.5, 0], null, f); K.box(1.2, 6, 1.2, rb, [1.6, 3, 0.6], null, f); K.cyl(0.4, 0.4, 0.1, 0xf4f0e0, [1.6, 5.2, 1.25], 12, [90, 0, 0], f); K.cone(0.9, 1.2, 0x2a5a4a, [1.6, 6.6, 0.6], 4, null, f); },
    palace: f => { K.box(6, 3, 2, 0xd8c690, [0, 1.5, 0], null, f); K.box(1.2, 7, 1.2, 0xd8c690, [2.6, 3.5, 0], null, f); K.box(1.6, 6, 1.6, 0xd8c690, [-2.4, 3, 0], null, f); K.cone(0.8, 1.4, 0x3a4a5a, [2.6, 7.7, 0], 4, null, f); },
    mint: f => { K.box(5.6, 3, 2.6, 0xe0dccc, [0, 1.5, 0], null, f); K.add(ext([[-1.6, 0], [1.6, 0], [0, 0.9]], 0.3), 0xe0dccc, [0, 3, 1.3], null, null, f); for (let i = 0; i < 4; i++) K.cyl(0.12, 0.12, 2.6, 0xf0ece0, [-0.9 + i * 0.6, 1.3, 1.45], 6, null, f); },
    asylum: f => { K.box(6, 3, 1.8, yb, [0, 1.5, 0], null, f); gable(K, 2, 1, 6.2, 0x5a4a44, [0, 3, 0], 90, f); K.box(0.8, 5, 0.8, yb, [0, 2.5, 0], null, f); },
    temple: f => { K.cyl(1.3, 1.3, 0.4, st, [0, 0.2, 0], 12, null, f); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; K.cyl(0.1, 0.1, 2.2, st, [Math.cos(a) * 1.1, 1.5, Math.sin(a) * 1.1], 6, null, f); } K.sph(1.2, 0xc8c0a8, [0, 2.6, 0], [1, 0.6, 1], 10, null, f); },
    modern: f => { K.box(4.4, 3.2, 2.6, 0xd8dde2, [0, 1.6, 0], null, f); for (let y = 0.8; y < 3.2; y += 1) K.box(4.5, 0.4, 2.7, 0x5a7a9a, [0, y, 0], null, f); }};
  B.forEach(([name, boro, type], i) => { const a = (i / B.length) * Math.PI * 2, R = 22, x = Math.sin(a) * R, z = -Math.cos(a) * R, ry = Math.atan2(-x, -z) / D2R;
    const f = K.frame(x, 0.2, z, ry); K.box(7, 0.4, 5, 0x9a9484, [0, 0, 0], null, f); MODEL[type](f);
    const dx = Math.sin(ry * D2R), dz = Math.cos(ry * D2R);
    panel(T, g, [(i + 1) + '. ' + name, boro], {p: [x + dx * 3.6, 1.2, z + dz * 3.6], ry, w: 2.2, px: 512, pxh: 200, fs: 26, post: true}); });
  panel(T, g, ['London At-Risk Register', 'The plan also maps vacant and at-risk buildings across all 33 London boroughs.',
    'Items 14, 18 and 19 (Goodmayes, King George, Sunflowers Court) are built at full size in the Goodmayes scene.', 'See the Palace of Westminster live at ?spot=ldn-parliament.'], {p: [0, 2.2, -2], ry: 0, w: 3.4, pxh: 600, fs: 30});
  button(el, 'Open the Goodmayes scene', [0, 0.85, -1.9], 0, '#ffd700', () => show('goodmayes'), 2.0);
  trees(K, 40, 45, 160, 19);
  S.finish(); return {spawn: S.spawn, subs: {air: air(0, 40, 50, 0, 0, -0.7)}, R: 500};
};
BUILD['aquaponics-farm'] = (g, el) => {
  const S = scaffold(g, el, 'aquaponics-farm', {spawn: [-12, 26], look: [0, 0], ground: 0x8a8a7a}), {K, Kg} = S;
  K.box(50, 0.1, 34, 0x9a9488, [0, 0.05, 0]);
  const GL = 40, GW = 12.8, EH = 4;   // Venlo glasshouse: 4 ridges of 3.2 m
  for (let x = -GL / 2; x <= GL / 2 + 0.01; x += 4) for (let k = 0; k <= 4; k++) K.box(0.1, EH, 0.1, 0xdddddd, [x, EH / 2, -GW / 2 + k * 3.2]);
  for (let k = 0; k < 4; k++) { const zc = -GW / 2 + 1.6 + k * 3.2; Kg.add(ext([[-1.6, 0], [1.6, 0], [0, 0.9]], GL), 0xcfe6f2, [0, EH, zc], [0, 90, 0]); K.box(GL, 0.08, 0.08, 0xdddddd, [0, EH + 0.9, zc]); }
  Kg.box(GL, EH, 0.05, 0xcfe6f2, [0, EH / 2, GW / 2]); Kg.box(GL, EH, 0.05, 0xcfe6f2, [0, EH / 2, -GW / 2]); Kg.box(0.05, EH, GW, 0xcfe6f2, [-GL / 2, EH / 2, 0]);
  for (let i = 0; i < 6; i++) { const z = -GW / 2 + 1.3 + i * 1.95; K.box(30, 0.5, 1.2, 0x3a5a7a, [-3, 0.25, z]); K.box(30, 0.08, 1.1, 0x2f8a3c, [-3, 0.55, z]); for (let x = -17; x < 12; x += 1.2) K.ico(0.28, 0x4caf50, [x, 0.75, z]); }
  for (let i = 0; i < 4; i++) { K.cyl(1.1, 1.1, 1.2, 0x2a6a9a, [14 + (i % 2) * 2.6, 0.6, -2 + Math.floor(i / 2) * 3], 12); K.cyl(1.05, 1.05, 0.05, 0x3a9ad0, [14 + (i % 2) * 2.6, 1.22, -2 + Math.floor(i / 2) * 3], 12); }
  for (let x = -17; x < 12; x += 1.4) { K.cyl(0.2, 0.15, 0.4, 0x8a5a3a, [x, 0.6, GW / 2 + 1.0], 6); K.ico(0.3, 0xd84a3a, [x, 1.1, GW / 2 + 1.0]); }
  house(K, {x: GL / 2 + 6, z: 0, w: 12, d: 9.6, h: 4.2, c: 0xc89a6a, rc: 0x4a4a4a, rise: 2.4, ry: 90}); K.box(10, 0.15, 3, 0x2f7a4a, [GL / 2 + 6, 3, 6.4]);
  for (let i = 0; i < 3; i++) { K.cyl(0.5, 0.5, 0.06, 0xffffff, [GL / 2 + 2 + i * 3, 0.75, 9], 10); K.cyl(0.05, 0.05, 0.75, 0x555555, [GL / 2 + 2 + i * 3, 0.37, 9], 5); }
  canvasLabel(g, 'Farm Cafe', [GL / 2 + 6, 4.8, 6.0], 0, 5); canvasLabel(g, 'Venlo glasshouse 40 x 12.8 m', [0, 7, GW / 2 + 0.5], 0, 12);
  trees(K, 30, 40, 140, 51);
  S.finish(); return {spawn: S.spawn, subs: {air: air(25, 22, 35, 0, 0), inside: {x: -18, y: 0, z: 0, yaw: -90}}, R: 400};
};
BUILD['cohousing'] = (g, el) => {
  const S = scaffold(g, el, 'cohousing', {spawn: [8, 34], look: [0, 0], ground: 0x77a352}), {K, Kg} = S;
  const PW = 180 * F, PD = 130 * F, BD = 36 * F, BL = 42;
  K.box(PW + 6, 0.1, 10, 0x3a3a3c, [0, 0.05, PD / 2 + 5]); K.box(PW, 0.12, 3, 0xb8b4aa, [0, 0.06, PD / 2 - 1.5]);
  const z0 = PD / 2 - 8 - BD / 2;
  K.box(BL, 3.6, BD, 0xd8d0c0, [0, 1.8, z0]); Kg.box(BL - 2, 3, 0.1, 0xcfe6f2, [0, 1.7, z0 + BD / 2 + 0.05]);
  K.box(BL, 6, BD, 0xc89a6a, [0, 3.6 + 3, z0]); K.box(BL + 0.6, 0.4, BD + 0.6, 0x5a5a5a, [0, 9.8, z0]);
  for (let fl = 0; fl < 2; fl++) for (let i = 0; i < 6; i++) { const x = -BL / 2 + 3.5 + i * 7, y = 3.6 + fl * 3 + 1.6;
    K.box(2.6, 1.8, 0.12, 0x2b3a48, [x, y, z0 + BD / 2 + 0.03]); K.box(4, 0.15, 1.4, 0x8a6a4a, [x, y - 1.1, z0 + BD / 2 + 0.7]); Kg.box(4, 1, 0.05, 0xcfe6f2, [x, y - 0.55, z0 + BD / 2 + 1.4]);
    K.box(2.4, 1.6, 0.12, 0x2b3a48, [x, y, z0 - BD / 2 - 0.03]); }
  [-4, 4].forEach(x => K.box(0.6, 6.6, 0.6, 0x8a6a4a, [x, 3.3, z0 + BD / 2 + 1])); K.box(9, 0.6, 0.6, 0x8a6a4a, [0, 6.6, z0 + BD / 2 + 1]);
  canvasLabel(g, 'Common House', [0, 3.0, z0 + BD / 2 + 1.4], 0, 6);
  const gz = z0 - BD / 2 - 12; for (let i = 0; i < 6; i++) { K.box(1.2, 0.4, 3, 0x8a5a3a, [-16 + i * 3, 0.2, gz]); K.box(1.0, 0.1, 2.8, 0x4caf50, [-16 + i * 3, 0.42, gz]); }
  K.box(6, 0.1, 6, 0xd8b47a, [10, 0.05, gz]); K.box(2, 1.6, 0.1, 0xe04a3a, [10, 0.8, gz - 2]); K.box(0.1, 2.2, 3, 0x3a7ac0, [12, 1.1, gz]);
  for (let i = 0; i < 4; i++) K.box(1.8, 0.45, 0.5, 0x8a6a4a, [-4 + i * 3, 0.3, gz + 6]); [[-20, gz - 8], [18, gz - 10], [0, gz - 14]].forEach(([x, z]) => tree(K, x, z, 1));
  for (let x = -PW / 2; x <= PW / 2; x += 2.4) K.box(0.1, 1.2, 0.1, 0x8a6a4a, [x, 0.6, -PD / 2]);
  house(K, {x: -PW / 2 - 10, z: 4, w: 12, d: 16, h: 9, c: 0xb6604a}); house(K, {x: PW / 2 + 10, z: 6, w: 12, d: 14, h: 8, c: 0xd6c8b0});
  trees(K, 30, 60, 160, 61);
  S.finish(); return {spawn: S.spawn, subs: {air: air(30, 30, 45, 0, 0), garden: {x: 0, y: 0, z: gz + 8, yaw: 180}}, R: 400};
};
BUILD['thermae-vita'] = (g, el) => {
  const S = scaffold(g, el, 'thermae-vita', {spawn: [0, 34], look: [0, 0], ground: 0x8aa35a, sky: 0x5a9ad8}), {K} = S;
  const st = 0xe6dcc4, terra = 0xb86a44;
  K.box(36, 0.3, 26, 0xd8ccb0, [0, 0.15, 0]);
  for (let i = 0; i <= 12; i++) { const x = -17 + i * 34 / 12; [-12, 12].forEach(z => K.cyl(0.3, 0.32, 4, st, [x, 2.3, z], 8)); }
  for (let i = 1; i < 8; i++) { const z = -12 + i * 24 / 8; [-17, 17].forEach(x => K.cyl(0.3, 0.32, 4, st, [x, 2.3, z], 8)); }
  [[36, 0.6, 2.4, 0, -12], [36, 0.6, 2.4, 0, 12], [2.4, 0.6, 26, -17, 0], [2.4, 0.6, 26, 17, 0]].forEach(([w, h, d, x, z]) => { K.box(w, h, d, st, [x, 4.6, z]); K.box(w, 0.2, d, terra, [x, 5, z]); });
  const pool = new T.Mesh(new T.PlaneGeometry(18, 9), new T.MeshPhongMaterial({color: 0x3aa6c8, shininess: 90})); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.32, 0); g.add(pool);
  K.box(19, 0.4, 0.5, st, [0, 0.35, 4.7]); K.box(19, 0.4, 0.5, st, [0, 0.35, -4.7]); canvasLabel(g, 'Frigidarium (cold pool)', [0, 2.2, 5.5], 0, 7);
  K.box(18, 7, 12, st, [0, 3.5, -22]); K.sph(7, 0xd8ccb0, [0, 7, -22], [1, 0.75, 1], 14); K.box(3, 4, 0.3, 0x3a2a20, [0, 2, -15.9]); canvasLabel(g, 'Caldarium (hot)', [0, 8.6, -15.8], 0, 7);
  K.box(14, 6, 10, st, [-24, 3, -4]); K.add(new T.CylinderGeometry(5, 5, 14, 12, 1, false, 0, Math.PI), terra, [-24, 6, -4], [0, 0, 90]); canvasLabel(g, 'Tepidarium (warm)', [-17, 7, -4], 90, 7);
  house(K, {x: 26, z: -4, w: 10, d: 22, h: 6, c: 0xb6604a, rc: 0x5a3a2a, rise: 3}); canvasLabel(g, "Makers' workshop", [20.6, 7, -4], -90, 7);
  for (let i = 0; i < 10; i++) { cypress(K, -16 + i * 3.6, 22, 1); } for (let i = 0; i < 6; i++) K.box(2.6, 0.5, 1.2, 0x7aa65a, [-10 + i * 4, 0.25, 17]);
  canvasLabel(g, 'Thermae Vita', [0, 6.6, 12.5], 0, 8);
  trees(K, 40, 50, 160, 71);
  S.finish(); return {spawn: S.spawn, subs: {air: air(30, 30, 45, 0, 0), pool: {x: 0, y: 0.3, z: 7, yaw: 0}}, R: 450};
};
BUILD['barnyard-garden'] = (g, el) => {
  const S = scaffold(g, el, 'barnyard-garden', {spawn: [0, 9], look: [0, 0], ground: 0x77a352}), {K, Kg} = S;
  const red = 0xa8322b, white = 0xf2efe6;
  // little red gambrel coop (4-6 hens) + run
  const cf = K.frame(-4, 0, -2, 20); K.box(2.4, 0.5, 1.8, 0x6b4a2b, [0, 0.25, 0], null, cf);
  K.add(ext([[-0.9, 0], [0.9, 0], [0.9, 1.1], [0.55, 1.6], [0, 1.85], [-0.55, 1.6], [-0.9, 1.1]], 2.4), red, [0, 0.5, 0], [0, 90, 0], null, cf);
  K.box(0.5, 0.6, 0.06, white, [0.5, 1.0, 0.92], null, cf); K.box(0.3, 0.3, 0.06, white, [-0.6, 1.4, 0.92], null, cf); K.box(0.8, 0.06, 0.3, 0x8a6a4a, [0.5, 0.35, 1.2], [20, 0, 0], cf);
  fence(K, Kg, K.frame(-4 + 2.5, 0, -2 + 1.4, 20), 3, 2.4, 1.4); [[-2.5, -0.4], [-1.6, 0.2], [-2.1, 0.9], [-1.2, -0.2], [-3, 0.6]].forEach(([x, z], i) => hen(K, x, z, i * 70, i % 2 ? 0xb5651d : 0xf2efe6));
  // insulated cat house (21 x 17 x 22 in outside)
  K.box(21 * 0.0254, 22 * 0.0254, 17 * 0.0254, 0x9a7a5a, [1.2, 0.28, -1.6]); gable(K, 0.5, 0.18, 0.6, 0x4a4a4a, [1.2, 0.56, -1.6], 90); K.cyl(0.08, 0.08, 0.02, 0x1a1a1a, [1.2, 0.3, -1.38], 10, [90, 0, 0]);
  K.sph(0.12, 0x6a6a6a, [1.55, 0.12, -1.25], [1.4, 0.8, 1], 6); K.sph(0.07, 0x6a6a6a, [1.7, 0.2, -1.25], null, 6);
  // dog house for one medium dog
  K.box(1.1, 0.8, 1.3, 0xc8a46a, [3.4, 0.45, -2]); gable(K, 1.3, 0.5, 1.5, 0x5a3a2a, [3.4, 0.85, -2], 0); K.box(0.4, 0.5, 0.06, 0x1a1a1a, [3.4, 0.35, -1.33]);
  dog(K, K.frame(3.0, 0, -0.8, 200), {});
  // raised cedar beds (zone 6b)
  for (let i = 0; i < 4; i++) { const x = -3 + i * 2, z = 3; K.box(1.2, 0.3, 2.4, 0xb07a4a, [x, 0.15, z]); K.box(1.1, 0.04, 2.3, 0x4a3420, [x, 0.31, z]);
    for (let j = 0; j < 4; j++) K.ico(0.16, [0x4caf50, 0x7cbf3a, 0x2f8a3c][i % 3], [x, 0.45, z - 0.9 + j * 0.6]); }
  canvasLabel(g, 'Barnyard Pets & Kitchen Garden', [0, 2.6, -3.6], 0, 3.2);
  trees(K, 30, 14, 80, 81);
  S.finish(); return {spawn: S.spawn, subs: {air: air(5, 7, 10, 0, 0)}, R: 300};
};

/* ---------------- scene switching ---------------- */
function dispose(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose && x.dispose(); }); }); }
function setFly(on) { if (!window.JFVR) return; JFVR.fly = !!on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (on ? 'ON' : 'OFF')); }
function level(p) { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject && SC && !SC.is('vr-mode')) lc.pitchObject.rotation.x = p || 0; }
function show(scene, sub) {
  if (!BUILD[scene]) scene = 'drive-plans';
  if (cur && cur.name === scene) { place(sub); return; }
  if (cur) { const o = cur; o.el.parentNode && o.el.parentNode.removeChild(o.el); ROOT.object3D.remove(o.g); dispose(o.g); cur = null; }
  const g = new T.Group(); g.name = 'driveplans-' + scene; ROOT.object3D.add(g); const el = document.createElement('a-entity'); el.id = 'dp-' + scene; ROOT.appendChild(el);
  const t0 = performance.now(); const S = BUILD[scene](g, el); cur = Object.assign({name: scene, g, el}, S);
  let tris = 0; g.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  console.log('driveplans: ' + scene + ' built, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms');
  ROOM.spawn = S.spawn; window.FP_DRIVEPLANS_ROOM.scene = scene;
  if (CTX && CTX._mounted) place(sub);
  hud(plan(scene).title);
}
function place(sub) { if (!cur || !CTX) return; const s = (sub && cur.subs && cur.subs[sub]) || cur.spawn; setFly(!!s.fly); CTX.teleport(s.x, s.y || 0, s.z, s.yaw || 0); setTimeout(() => level(s.pitch || 0), 60); }
const ROOM = {
  env: {background: 0xbcd6ea, fog: null, far: 3000},
  spawn: {x: 0, y: 0, z: 11, yaw: 0},
  ground: (x, z, y) => (cur && cur.ground ? cur.ground(x, z, y) : 0),
  blocked: (x, z) => !!(cur && !(window.JFVR && JFVR.fly) && Math.hypot(x, z) > (cur.R || 500)),
  async mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl; CTX._mounted = false;
    if (!DATA) DATA = await fetch('/raynham/vr/plans/plans.json?v=1').then(r => { if (!r.ok) throw new Error('plans.json ' + r.status); return r.json(); });
    animate(rootEl, dt => { if (cur && cur.tick) cur.tick(dt); });
    const o = ctx.opts || {}; show(o.scene || 'drive-plans', o.sub);
    const s = (o.sub && cur.subs && cur.subs[o.sub]) || cur.spawn; ROOM.spawn = {x: s.x, y: s.y || 0, z: s.z, yaw: s.yaw || 0}; CTX._mounted = true;
    if (s.fly || s.pitch) setTimeout(() => { setFly(!!s.fly); level(s.pitch || 0); }, 120);
  },
  unmount() { if (cur) { dispose(cur.g); cur = null; } CTX = null; ROOT = null; setFly(false); }
};
window.FP_DRIVEPLANS_ROOM = {show: (s, sub) => show(s, sub), scenes: Object.keys(BUILD), scene: null, get data() { return DATA; }};
window.FP_ROOMS.register('driveplans', ROOM);
