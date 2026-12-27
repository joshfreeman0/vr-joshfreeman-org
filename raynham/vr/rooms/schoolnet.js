// School & Education Network (Dec 1 2026: "All the Raynham pond has to be a family friendly ... So that any kid can look through
// the whole network and it will be beneficial and not a problem" / "How about incorporating the barn of animals also as the Earth aspect of it").
// One FP_ROOMS guest room ('schoolnet'): a sunny campus quad with a central welcome hall and five learning-track pavilions in a ring.
// Each pavilion has a lesson board ("Did you know?") and laser / mouse buttons that jump straight to the matching Raynham places.
// Built on demand, one merged mesh per kit (Quest-lean), disposed on leave. Nothing is built in the home world. Web guide: /raynham/vr/civic/school-network/
import {kit, panel, button, animate, skyAndLight, flat, person, dog} from './common.js?v=1';
let T = null, CTX = null, ROOT = null, G = null, EL = null, birds = null;
const D2R = Math.PI / 180;
export const TRACKS = [
  {id: 'space', title: 'Space & Aerospace', color: 0x3b6fd8, hex: '#bfe3ff',
    lesson: ['Space & Aerospace', 'The Moon is about 384,000 km away. Light from the Sun takes about 8 minutes to reach Earth.',
      'Rockets push hot gas out of the back, and the gas pushes the rocket forward (Newton\'s third law).',
      'Try it: compare how long the trip to the Moon, Mars, Jupiter and Saturn takes on the Solar System network.'],
    go: [['Moon Base', 'moon-base'], ['Solar System Network', 'solar-network'], ['Starbase (SpaceX)', 'starbase'], ['Tesla Fremont factory', 'tesla-fremont'],
      ['Launch pad & rockets', 'launchpad']]},
  {id: 'earth', title: 'Earth, Geography & Local History', color: 0x2f9a6a, hex: '#c8f5d8',
    lesson: ['Earth, Geography & Local History', 'Earth is about 12,742 km across, and about 71% of its surface is ocean.',
      'The Old Colony Railroad (1845) linked Boston with Plymouth, Fall River and New Bedford, and towns like Raynham and Taunton grew along it.',
      'Try it: spin the 3D globe, read a topographic map, then visit the library and the railroad.'],
    go: [['3D Earth globe', 'whole-earth'], ['Topographic maps', '#topo'], ['Taunton Public Library', 'taunton-library'], ['Raynham Center', 'raynham-center'],
      ['Old Colony Railroad', 'oldcolony']]},
  {id: 'nature', title: 'Earth & Nature: The Barn of Animals', color: 0xc0632e, hex: '#ffe0b8',
    lesson: ['Earth & Nature: The Barn of Animals', 'Ecology is how living things depend on each other: plants feed animals, animals spread seeds, and soil feeds plants.',
      'Farm animals need clean water, good food, shelter, room to move and a vet. Hens lay about one egg a day; cows chew their food twice.',
      'Meet Duke the golden retriever and King George the rooster, the Barn of Animals storybook friends, then visit the animals.'],
    go: [['The Barn of Animals (all ages)', 'barn-of-animals'], ['Barnyard Pets & Kitchen Garden', 'barnyard-garden'], ['Ménagerie (zoo)', 'zoo'],
      ['Aquaponics City Farm', 'aquaponics-farm'], ['Greenhouse', 'greenhouse']]},
  {id: 'civics', title: 'Civics, Economics & Family Futures', color: 0xb08a2e, hex: '#ffe9a8',
    lesson: ['Civics, Economics & Family Futures', 'A town meeting, a court and a bank each help people live together fairly: making rules, settling disagreements, and keeping savings safe.',
      'Saving a little every week adds up. Interest is what a bank pays you for keeping your money there.',
      'Try it: visit the Bank of the World, the courts and the Demographic Futures campus.'],
    go: [['Demographic Futures campus', 'demographic-futures'], ['Courts & legal network', 'family-courts'], ['Bank of the World', 'hall'],
      ['Raynham Town Hall', 'raynham-town-hall']]},
  {id: 'culture', title: 'Science, Music & Culture', color: 0x9a3bc8, hex: '#f0d2ff',
    lesson: ['Science, Music & Culture', 'Sound is a vibration: a higher pitch means faster vibrations. Techno music is often about 120-135 beats per minute.',
      'On Mars you weigh only about 38% of what you weigh on Earth, so you can jump almost three times higher.',
      'Try it: visit the art museum, the media studio, and dance at the Rainbow Dance Pavilion in Mars Colony.'],
    go: [['Art museum', 'gallery'], ['Media & Culture Studio', 'family-media'], ['Rainbow Dance Pavilion (Mars Colony)', 'mars-djstage'],
      ['Mission Control Observatory', 'mars-gallery'], ['Mars Colony Habitat Towers', 'mars-hotel']]}
];
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const yawTo = (sx, sz, tx, tz) => Math.atan2(-(tx - sx), -(tz - sz)) / D2R;
function tree(K, x, z, s, c) { K.cyl(0.18 * s, 0.25 * s, 2.2 * s, 0x6b4a2b, [x, 1.1 * s, z], 5); K.ico(1.6 * s, c || 0x3f7a35, [x, 3.2 * s, z], [1, 1.15, 1]); }
function hen(K, f, c) { K.sph(0.16, c || 0xb5651d, [0, 0.22, 0], [1.3, 1, 1], 6, null, f); K.sph(0.08, c || 0xb5651d, [0.17, 0.36, 0], null, 5, null, f);
  K.box(0.05, 0.08, 0.03, 0xd8261c, [0.19, 0.46, 0], null, f); K.cone(0.025, 0.06, 0xf0b030, [0.26, 0.36, 0], 4, [0, 0, -90], f); K.cone(0.09, 0.22, 0x2a6a3a, [-0.2, 0.34, 0], 5, [0, 0, 60], f); }
function cow(K, f) { K.box(1.6, 0.8, 0.7, 0xf2f2f2, [0, 1.0, 0], null, f); K.box(0.5, 0.45, 0.45, 0xf2f2f2, [0.95, 1.2, 0], null, f);
  K.box(0.5, 0.35, 0.72, 0x2a2a2a, [-0.2, 1.05, 0], null, f); [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]].forEach(([a, b]) => K.box(0.14, 0.6, 0.14, 0x3a3a3a, [a, 0.3, b], null, f)); }
function sheep(K, f) { K.ico(0.5, 0xf4f1e6, [0, 0.75, 0], [1.3, 0.9, 0.9], null, f); K.box(0.25, 0.28, 0.25, 0x2a2a2a, [0.62, 0.85, 0], null, f);
  [[0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.2]].forEach(([a, b]) => K.box(0.08, 0.45, 0.08, 0x2a2a2a, [a, 0.22, b], null, f)); }
function label(text, p, ry, w, bg) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = bg || '#16324a'; x.fillRect(0, 0, 1024, 160); x.strokeStyle = '#ffd24a'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 150);
  let fs = 84; x.font = 'bold ' + fs + 'px Arial, sans-serif'; while (x.measureText(text).width > 960 && fs > 30) { fs -= 4; x.font = 'bold ' + fs + 'px Arial, sans-serif'; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff7d6'; x.fillText(text, 512, 84);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, w * 160 / 1024), new T.MeshBasicMaterial({map: t, side: T.DoubleSide, fog: false}));
  m.position.set(...p); m.rotation.y = (ry || 0) * D2R; G.add(m); return m; }
function hud(m) { if (CTX) CTX.toast(m); }
// jump to a Raynham place: leave this room first (same page, same XR session)
function jump(spot) { const R = window.FP_ROOMS; if (!R || !CTX) return;
  if (spot === '#topo') { CTX.leave({}); setTimeout(() => { if (window.JFVR_topoMaps) JFVR_topoMaps.open(); }, 900); return; }
  const m = /^mars(?:-([a-z]+))?$/.exec(spot);
  if (m) { hud('Flying to Mars Colony'); R.leave({}).then(() => setTimeout(() => { R.enter('mars', {via: 'menu', spot: m[1] || 'pad'}).then(ok => { if (!ok && W3D.goMars) W3D.goMars(); }); }, 700)); return; }
  hud('Going to ' + spot);
  R.leave({}).then(() => setTimeout(() => { const W3D = window.W3D; if (W3D && W3D.spots && W3D.spots[spot]) { if (typeof window.goWorld === 'function') window.goWorld(spot); else W3D.spots[spot](); }
    else if (W3D && W3D.toast) W3D.toast('That place is still loading - try again from the menu', 4000); }, 400)); }
function build() {
  skyAndLight(T, G, 0x3f8ee0, 0xe8f3fb, 0x5a7a48, [60, 120, 40], 1.4); flat(T, G, 420, 0x78a856, 0, 48);
  const K = kit(T), Kg = kit(T), r = rng(11);
  // quad: paved ring, lawn, central welcome hall (round, glass), flag
  K.cyl(30, 30, 0.12, 0xd9d2c0, [0, 0.06, 0], 40); K.cyl(22, 22, 0.14, 0x6fae4f, [0, 0.07, 0], 40);
  K.cyl(7.5, 7.5, 0.4, 0xcfc4a6, [0, 0.2, 0], 24); K.cyl(7.0, 7.0, 0.3, 0xf2ecd8, [0, 4.6, 0], 24); K.cone(7.6, 2.6, 0xc8502a, [0, 6.1, 0], 24);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (i === 0) continue; K.box(0.35, 4.2, 0.35, 0xf6f1e2, [Math.sin(a) * 6.8, 2.4, Math.cos(a) * 6.8]); }
  Kg.cyl(6.75, 6.75, 4.0, 0x9fd4ff, [0, 2.4, 0], 24);
  K.cyl(0.08, 0.08, 12, 0xdddddd, [9, 6, -9], 6); K.box(2.2, 1.3, 0.04, 0x3b6fd8, [10.1, 11.2, -9]);
  // pavilions around the ring
  const n = TRACKS.length, RP = 19;
  TRACKS.forEach((tr, i) => { const a = (i / n) * Math.PI * 2 + Math.PI, x = Math.sin(a) * RP, z = Math.cos(a) * RP, ry = yawTo(x, z, 0, 0) + 180; tr.pos = [x, z, ry, a];
    const f = K.frame(x, 0, z, ry);
    K.box(8.4, 0.3, 5.4, 0xcfc4a6, [0, 0.15, 0], null, f); K.box(8.8, 0.35, 6.0, tr.color, [0, 4.1, -0.4], null, f);
    [[-4, 1.9], [4, 1.9], [-4, -2.6], [4, -2.6]].forEach(([px, pz]) => K.box(0.3, 3.8, 0.3, 0xf6f1e2, [px, 2.1, pz], null, f));
    K.box(8.2, 3.2, 0.2, 0xf6f1e2, [0, 2.0, -2.7], null, f);
    // reading benches
    K.box(2.4, 0.45, 0.5, 0x9a6b3e, [-2.6, 0.45, 1.6], null, f); K.box(2.4, 0.45, 0.5, 0x9a6b3e, [2.6, 0.45, 1.6], null, f);
    const wp = (dx, dy, dz) => { const c = Math.cos(ry * D2R), s = Math.sin(ry * D2R); return [x + c * dx + s * dz, dy, z - s * dx + c * dz]; };
    label(tr.title, wp(0, 4.55, 2.62), ry, 7.2, '#16324a');
    panel(T, G, tr.lesson, {p: wp(-1.75, 1.95, -2.55), ry, w: 4.0, pxh: 820, fs: 34, post: false, bg: '#123040'});
    tr.go.forEach(([lab, spot], j) => button(EL, lab, wp(2.35, 3.0 - j * 0.38, -2.5), ry, tr.hex, () => jump(spot), 3.1));
  });
  // Barn of Animals corner beside the nature pavilion: a little red round barn, a fenced paddock, and the storybook friends
  const ba = TRACKS[2].pos[3] + 0.62, bx = Math.sin(ba) * 34, bz = Math.cos(ba) * 34, nt = [bx, bz, yawTo(bx, bz, 0, 0) + 180], bf = K.frame(bx, 0, bz, nt[2]);
  K.cyl(4.2, 4.2, 4.2, 0xb0302a, [0, 2.1, 0], 16, null, bf); K.cone(4.8, 3.2, 0x5a4a3a, [0, 5.8, 0], 16, null, bf); K.box(2.2, 2.8, 0.2, 0xf4f1e6, [0, 1.4, 4.15], null, bf);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = Math.sin(a) * 8, pz = Math.cos(a) * 8 + 3; K.box(0.15, 1.1, 0.15, 0xe8e2d0, [px, 0.55, pz], null, bf);
    const a2 = (k + 1) / 16 * Math.PI * 2, qx = Math.sin(a2) * 8, qz = Math.cos(a2) * 8 + 3, L = Math.hypot(qx - px, qz - pz); K.box(0.08, 0.1, L, 0xe8e2d0, [(px + qx) / 2, 0.9, (pz + qz) / 2], [0, Math.atan2(qx - px, qz - pz) / D2R, 0], bf); }
  cow(K, K.frame(-3, 0, 6, 30).premultiply(bf)); sheep(K, K.frame(3, 0, 7, -60).premultiply(bf)); sheep(K, K.frame(4.2, 0, 5.5, -20).premultiply(bf));
  hen(K, K.frame(1.0, 0, 8.6, 200).premultiply(bf), 0xb5451d);   // King George the rooster
  dog(K, K.frame(-1.2, 0, 8.8, 160).premultiply(bf), {color: 0xd8a24a, collar: 0x2a62c8});   // Duke the golden retriever
  for (let k = 0; k < 4; k++) hen(K, K.frame(-2 + k * 0.9, 0, 4.6 + (k % 2) * 0.6, k * 70).premultiply(bf), 0xe8e0d0);
  const bw = (dx, dy, dz) => { const c = Math.cos(nt[2] * D2R), s = Math.sin(nt[2] * D2R); return [bx + c * dx + s * dz, dy, bz - s * dx + c * dz]; };
  label('The Barn of Animals - all ages', bw(0, 4.6, 4.3), nt[2], 6.0, '#5a1e16');
  panel(T, G, ['Meet the animals', 'Duke the golden retriever and King George the rooster (half Polish, half Rhode Island Red) look after the barnyard.',
    'Cows, sheep and hens each need food, water, shelter and kindness. Never feed an animal without asking the keeper.'], {p: bw(5.6, 1.7, 9.6), ry: nt[2], w: 2.6, pxh: 700, fs: 32});
  // students + trees
  person(K, K.frame(3, 0, 12, 200), {skin: 0xe0b48c, hair: 0x3a2a1a, hairStyle: 'short', top: 0x3b6fb5, bottom: 0x2a2f3a, male: true, h: 1.35});
  person(K, K.frame(4, 0, 12.6, 190), {skin: 0xc68a5a, hair: 0x1a1210, hairStyle: 'pony', top: 0xd9534f, bottom: 0x3a3f5a, h: 1.25});
  person(K, K.frame(-5, 0, -11, 20), {skin: 0x8a5a3a, hair: 0x1a1210, hairStyle: 'bob', top: 0x2f9a6a, bottom: 0x3a3f5a, h: 1.4});
  person(K, K.frame(-6, 0, -11.4, 40), {skin: 0xf0c8a0, hair: 0xb07a3a, hairStyle: 'long', top: 0xf0c040, bottom: 0x2a3f6a, h: 1.7});
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 40 + r() * 110; tree(K, Math.cos(a) * d, Math.sin(a) * d, 0.9 + r() * 0.8, r() < 0.5 ? 0x3f7a35 : 0x4d8a3c); }
  G.add(K.build({jitter: 0.05})); const gm = Kg.build({side: T.DoubleSide}); gm.material.transparent = true; gm.material.opacity = 0.3; gm.material.depthWrite = false; gm.renderOrder = 2; G.add(gm);
  // welcome board + buttons in the hall
  panel(T, G, ['School & Education Network', 'Welcome! Five learning tracks sit around the quad. Walk to a pavilion, read the board, then click a place to visit it.',
    'Every place in Raynham is family-friendly and made for curious kids, families and school groups.', 'Web guide for teachers and parents: vr.joshfreeman.org/raynham/vr/civic/school-network/'],
    {p: [0, 2.15, 5.4], ry: 0, w: 3.6, pxh: 700, fs: 32, post: false});
  button(EL, 'Back to Raynham', [-1.0, 0.95, 5.45], 0, '#9ffcff', () => CTX && CTX.leave({}), 1.9);
  button(EL, 'Teacher guide (web)', [1.0, 0.95, 5.45], 0, '#ffe08a', () => { try { window.open('/raynham/vr/civic/school-network/', '_blank'); } catch (e) {} }, 1.9);
  // a few birds circling the quad (one tiny merged mesh)
  const Kb = kit(T); for (let i = 0; i < 6; i++) { Kb.box(0.5, 0.05, 0.16, 0x333333, [Math.cos(i) * 14, 14 + i, Math.sin(i) * 14]); } birds = Kb.build(); G.add(birds);
}
const ROOM = {
  env: {background: 0xcfe3f2, fog: null, far: 2500},
  spawn: {x: 0, y: 0, z: 12, yaw: 0},
  ground: () => 0,
  blocked: (x, z) => !(window.JFVR && JFVR.fly) && (Math.hypot(x, z) > 170 || (Math.hypot(x, z) < 6.6 && Math.abs(Math.atan2(x, z)) > 0.35)),
  async mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; G = new T.Group(); G.name = 'schoolnet'; rootEl.object3D.add(G); EL = document.createElement('a-entity'); EL.id = 'sn-buttons'; rootEl.appendChild(EL);
    const t0 = performance.now(); build(); let tris = 0; G.traverse(o => { if (o.isMesh && o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    console.log('schoolnet built, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms');
    animate(rootEl, dt => { if (birds) birds.rotation.y += dt * 0.15; });
    const o = ctx.opts || {}, tr = TRACKS.find(t => t.id === o.track);
    if (tr && tr.pos) { const [x, z, ry] = tr.pos, d = 7.5, px = x * (1 - d / 19), pz = z * (1 - d / 19); ROOM.spawn = {x: px, y: 0, z: pz, yaw: yawTo(px, pz, x, z)}; }
    else ROOM.spawn = {x: 0, y: 0, z: 12, yaw: 0};
    hud('School & Education Network');
  },
  unmount() { if (G) { G.traverse(m => { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(x => { if (x.map) x.map.dispose(); x.dispose && x.dispose(); }); }); if (G.parent) G.parent.remove(G); }
    G = null; EL = null; birds = null; CTX = null; ROOT = null; }
};
window.FP_SCHOOLNET_ROOM = {TRACKS};
window.FP_ROOMS.register('schoolnet', ROOM);
