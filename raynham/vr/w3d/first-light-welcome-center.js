/* First Light Welcome Center + Museum of the Wampanoag, East Taunton (Dec 5 2026: rebuilt as the "First Light Welcome Center", the
   name it originally had; family friendly; listed under Area History, never on the home screen).
   Where: the real First Light site (41.87029 N, -71.04640 W, off Routes 24 / 140 and Stevens St) in the home geo frame -> world x 1789, z 6483.
   Campus (axis aligned, the front faces east toward the sunrise): a classical limestone Welcome Center hall with a six-column portico, a
   sunburst pediment, a slate hip roof and a gold-domed lantern; an entry plaza with a sunburst fountain, inlaid sun rays, flower beds,
   benches and lamps; a glass-vaulted Family Pavilion; arrival drive with banners and trees; surface parking.
   Museum of the Wampanoag (north of the hall): walk-in limestone + cedar hall, four exhibit boards, a wampum belt wall, a 3D wetu and
   a 3D mishoon on plinths. Boards are opaque MeshBasic planes on solid frames so lasers stop on them.
   Load: a deferred room (fx/roomloader.js 'firstlight'): nothing runs until a spot / menu / walking within 1.5 km. Built once, hidden past
   2.4 km. Geometry merged per material (about 20 draws). Ground: a levelled pad (max terrain + 0.25 m) with a graded apron down to the terrain;
   Google 3D tiles cut out under it (realearth jfRect channel 1, shared with the Bridgewater base 11 km away; only claimed while you are here).
   Spots: ?spot=first-light (first-light-welcome-center, welcome-center, east-taunton), ?spot=wampanoag-museum (museum-wampanoag). FP_WELCOME.stats(). */
(function () {
'use strict';
if (window.FP_WELCOME) return;
const W3D = window.W3D = window.W3D || {};
const QS = new URLSearchParams(location.search);
const LITE = !!window.JFVR_LITE;
const C = {x: 1789, z: 6483};                       // 41.8702933, -71.0463984 in the realearth.js frame
const PAD = {u0: -175, u1: 235, v0: -205, v1: 190}, APRON = 40;
const SPOTS = {campus: {u: 186, v: 28, yaw: 71}, museum: {u: 86.5, v: -110, yaw: 90}};   // arrival on the drive, looking at the hall; museum: just inside the door
const MUS = {u0: 40, u1: 90, v0: -125, v1: -95, wall: 1.2, h: 10.5, fl: 0.4, door0: -113, door1: -107};
const BUILD_D = 1600, HIDE_D = 2400;
const stats = {built: false, tris: 0, draws: 0, textures: 0, texPx: 0, buildMs: 0, padY: 0};
let root = null, Y0 = 0, building = false, clipMine = false;
const T = () => window.THREE;

/* ---------------- canvas text ---------------- */
const SANS = 'Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
const NAVY = '#13233f', SUN = '#f08a24', GOLD = '#f6c35b', CREAM = '#fbf5e8', INK = '#1d1a16', TEAL = '#0d3b4f';
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; stats.textures++; stats.texPx += w * h; return c; }
function tex(c, rep) { const t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T().RepeatWrapping; } return t; }
function wrap(x, txt, max) { const out = []; let cur = ''; for (const w of String(txt).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function fitFont(x, txt, max, size, wt, fam) { let f = size; x.font = wt + ' ' + f + 'px ' + fam; while (x.measureText(txt).width > max && f > 10) { f--; x.font = wt + ' ' + f + 'px ' + fam; } return f; }
function sunrise(x, W, H) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2f57'); g.addColorStop(0.55, '#c8562a'); g.addColorStop(1, '#f6b54a'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
/* bullet blocks that shrink to fit */
function bullets(x, items, L, top, MW, bottom, start, min) {
  for (let s = start; s >= (min || 15); s--) {
    let y = top; const plan = [];
    for (const it of items) {
      const sz = Math.round(s * (it.k || 1)); x.font = (it.w || '400') + ' ' + sz + 'px ' + (it.f || SANS);
      const ind = it.b ? sz * 1.1 : 0; const ls = wrap(x, it.t, MW - ind); plan.push([it, sz, ls, y, ind]); y += ls.length * sz * 1.24 + (it.gap != null ? it.gap : sz * 0.42);
    }
    if (y <= bottom || s === (min || 15)) {
      for (const [it, sz, ls, y0, ind] of plan) { x.font = (it.w || '400') + ' ' + sz + 'px ' + (it.f || SANS); x.fillStyle = it.c || INK; x.textAlign = 'left'; x.textBaseline = 'top';
        if (it.b) { x.fillStyle = it.bc || SUN; x.beginPath(); x.arc(L + sz * 0.38, y0 + sz * 0.56, sz * 0.2, 0, Math.PI * 2); x.fill(); x.fillStyle = it.c || INK; }
        ls.forEach((l, i) => x.fillText(l, L + ind, y0 + i * sz * 1.24)); }
      return s;
    }
  }
}
function sunMark(x, cx, cy, r, col) { x.save(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.fill(); x.strokeStyle = col; x.lineWidth = Math.max(2, r * 0.12); x.lineCap = 'round';
  for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3); x.lineTo(cx + Math.cos(a) * r * 1.85, cy + Math.sin(a) * r * 1.85); x.stroke(); }
  x.fillRect(cx - r * 2.1, cy + r * 0.12, r * 4.2, Math.max(2, r * 0.1)); x.restore(); }

/* exhibit board 768 x 1024 */
function boardTex(num, title, sub, items, accent) {
  const W = 768, H = 1024, c = cnv(W, H), x = c.getContext('2d');
  x.fillStyle = CREAM; x.fillRect(0, 0, W, H);
  sunrise(x, W, 210); sunMark(x, W - 92, 150, 34, GOLD);
  x.fillStyle = GOLD; x.font = '700 24px ' + SANS; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(num, 40, 30);
  x.fillStyle = '#ffffff'; let f = 46; x.font = '700 ' + f + 'px ' + SERIF; let tl = wrap(x, title, W - 190);
  while (tl.length > 2 && f > 30) { f -= 2; x.font = '700 ' + f + 'px ' + SERIF; tl = wrap(x, title, W - 190); }
  tl.forEach((l, i) => x.fillText(l, 40, 66 + i * f * 1.08));
  if (sub) { x.fillStyle = '#ffe7b8'; x.font = 'italic 400 22px ' + SERIF; x.fillText(sub, 40, 66 + tl.length * f * 1.08 + 8); }
  x.fillStyle = accent || SUN; x.fillRect(0, 210, W, 8);
  bullets(x, items, 40, 246, W - 80, H - 60, 40, 18);
  x.fillStyle = TEAL; x.fillRect(0, H - 40, W, 40); x.fillStyle = '#e8d9b0'; x.font = '600 17px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('MUSEUM OF THE WAMPANOAG \u00b7 PEOPLE OF THE FIRST LIGHT', W / 2, H - 20);
  x.strokeStyle = '#7a5a34'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
  return tex(c);
}
function signTex(W, H, text, opt) {
  opt = opt || {}; const c = cnv(W, H), x = c.getContext('2d');
  if (opt.bg === 'sun') sunrise(x, W, H); else { x.fillStyle = opt.bg || NAVY; x.fillRect(0, 0, W, H); }
  if (opt.border) { x.strokeStyle = opt.border; x.lineWidth = Math.max(4, H * 0.05); x.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H * 0.12 > 0 ? H - H * 0.12 : H); }
  let L = W * 0.04; if (opt.sun) { sunMark(x, H * 0.75, H * 0.62, H * 0.2, opt.col || GOLD); L = H * 1.5; }
  const max = W - L - W * 0.04, f = fitFont(x, text, max, opt.size || Math.round(H * 0.56), opt.wt || '700', opt.fam || SERIF);
  x.fillStyle = opt.col || GOLD; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = (opt.wt || '700') + ' ' + f + 'px ' + (opt.fam || SERIF);
  x.fillText(text, L + max / 2, H * (opt.sub ? 0.4 : 0.53));
  if (opt.sub) { const f2 = fitFont(x, opt.sub, max, Math.round(H * 0.22), '600', SANS); x.fillStyle = opt.subCol || '#ffffff'; x.font = '600 ' + f2 + 'px ' + SANS; x.fillText(opt.sub, L + max / 2, H * 0.78); }
  return tex(c);
}
function glassTex(base, frame, lit) {   // one storey x two bays, tiled by UVs (3.5 m x 3 m)
  const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = frame; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2; i++) { const g = x.createLinearGradient(0, 8, 0, 112); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]); x.fillStyle = g; x.fillRect(4 + i * 64, 10, 56, 98);
    if (lit && (i === 0)) { x.fillStyle = lit; x.fillRect(8 + i * 64, 60, 48, 44); } }
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(4, 10, 120, 6);
  return tex(c, true);
}
function stripTex(cols, vertical) { const c = cnv(64, 64), x = c.getContext('2d'); const n = cols.length * 4;
  for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; if (vertical) x.fillRect(i * 64 / n, 0, 64 / n + 1, 64); else x.fillRect(0, i * 64 / n, 64, 64 / n + 1); } return tex(c, true); }
function bannerTex() { const c = cnv(128, 320), x = c.getContext('2d'); sunrise(x, 128, 320); sunMark(x, 64, 150, 24, GOLD); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 22px ' + SERIF; x.fillText('FIRST', 64, 214); x.fillText('LIGHT', 64, 242); return tex(c); }
function wampumTex() {
  const W = 1024, H = 512, c = cnv(W, H), x = c.getContext('2d'); x.fillStyle = '#2b1d14'; x.fillRect(0, 0, W, H);
  x.fillStyle = GOLD; x.textAlign = 'center'; x.textBaseline = 'middle'; fitFont(x, 'PEOPLE OF THE FIRST LIGHT', W - 80, 58, '700', SERIF); x.fillText('PEOPLE OF THE FIRST LIGHT', W / 2, 62);
  x.fillStyle = '#efe2c4'; x.font = 'italic 26px ' + SERIF; x.fillText('Wampum: purple quahog and white whelk shell beads, woven by hand', W / 2, 112);
  const bx = 70, by = 150, bw = W - 140, bh = 230, n = 64, m = 16, cw = bw / n, ch = bh / m;   // a woven belt pattern (geometric, sunrise diamonds)
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const cx = (i % 16) - 7.5, cy = j - 7.5, d = Math.abs(cx) + Math.abs(cy);
    const purple = (d > 4.5 && d < 7) || (j < 2 || j > 13) && (i % 4 === 0); x.fillStyle = purple ? '#4a2350' : '#f3eee4'; x.fillRect(bx + i * cw + 0.8, by + j * ch + 0.8, cw - 1.6, ch - 1.6); }
  x.strokeStyle = '#8a6a3a'; x.lineWidth = 3; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(bx - 4, by + 20 + i * 21); x.lineTo(bx - 50, by + 25 + i * 21); x.moveTo(bx + bw + 4, by + 20 + i * 21); x.lineTo(bx + bw + 50, by + 25 + i * 21); x.stroke(); }
  x.fillStyle = '#efe2c4'; x.font = '24px ' + SANS; x.fillText('Belts recorded agreements, marked ceremonies and carried history \u2014 and wampum remains a living Wampanoag art.', W / 2, 430);
  x.font = '600 20px ' + SANS; x.fillStyle = GOLD; x.fillText('Museum gallery reproduction pattern', W / 2, 470);
  return tex(c);
}
function plaqueTex(title, line) { const W = 640, H = 200, c = cnv(W, H), x = c.getContext('2d'); x.fillStyle = TEAL; x.fillRect(0, 0, W, H); x.strokeStyle = GOLD; x.lineWidth = 6; x.strokeRect(6, 6, W - 12, H - 12);
  x.fillStyle = GOLD; x.textAlign = 'center'; x.textBaseline = 'middle'; fitFont(x, title, W - 60, 46, '700', SERIF); x.fillText(title, W / 2, 66);
  x.fillStyle = '#fff'; const ls = (() => { x.font = '24px ' + SANS; return wrap(x, line, W - 60); })(); ls.slice(0, 3).forEach((l, i) => x.fillText(l, W / 2, 118 + i * 30)); return tex(c); }


/* ---------------- museum board copy ---------------- */
const BOARDS = [
  ['BOARD 1', 'People of the First Light', 'Wampanoag \u2014 the people of the dawn land', [
    {t: '\u201cWampanoag\u201d means People of the First Light: the people of the eastern shore, where the sun rises first.', b: 1},
    {t: 'Wampanoag ancestors have lived in what is now southeastern Massachusetts, Cape Cod, the islands and eastern Rhode Island for more than 12,000 years.', b: 1},
    {t: 'Two federally recognized nations today: the Mashpee Wampanoag Tribe on Cape Cod (recognized 2007) and the Wampanoag Tribe of Gay Head (Aquinnah) on Martha\u2019s Vineyard (recognized 1987).', b: 1},
    {t: 'Other Wampanoag communities carry the culture too, including Herring Pond and Assonet.', b: 1},
    {t: 'The First Light Welcome Center takes its name from this meaning: a place that greets the sunrise.', b: 1, w: '700'}]],
  ['BOARD 2', 'Homeland, Stewardship & Sovereignty', 'Rivers, ponds, cedar swamps and the coast', [
    {t: 'A homeland of rivers, ponds, cedar swamps, forests and coastal bays, cared for through the seasons.', b: 1},
    {t: 'Spring: herring runs up the rivers. Summer: coastal villages, fishing, shellfish and gardens of the Three Sisters \u2014 corn, beans and squash.', b: 1},
    {t: 'Fall: harvest and hunting. Winter: sheltered inland villages of bark-covered wetus.', b: 1},
    {t: 'Stewardship means taking only what is needed, giving thanks, and keeping the land and water healthy for the generations to come.', b: 1},
    {t: 'Tribes are sovereign nations with their own governments. The Mashpee Wampanoag Tribe works government-to-government with the United States.', b: 1},
    {t: 'In 2015 about 170 acres in Mashpee and 151 acres here in Taunton were placed in trust as the Tribe\u2019s reservation, confirmed again in 2021.', b: 1, w: '700'}]],
  ['BOARD 3', 'W\u00f4pan\u00e2ak Language & Living Culture', 'A language that sleeps no longer', [
    {t: 'W\u00f4pan\u00e2ak (Wampanoag) is an Algonquian language. In 1663 it became the language of the first complete Bible printed in the Americas.', b: 1},
    {t: 'Wampanoag people wrote letters, deeds and records in their own language in the 1600s and 1700s \u2014 a written treasure for today\u2019s learners.', b: 1},
    {t: 'After about 150 years without fluent speakers, the W\u00f4pan\u00e2ak Language Reclamation Project began in 1993; children are learning it again today.', b: 1},
    {t: 'Oral history keeps the old stories alive, such as Moshup (Maushop), the giant of Aquinnah.', b: 1},
    {t: 'Wampum: purple quahog and white whelk shell beads for belts, ceremony and fine art.', b: 1},
    {t: 'Community traditions: the Mashpee Wampanoag Powwow each summer and Cranberry Day at Aquinnah each fall.', b: 1, w: '700'}]],
  ['BOARD 4', 'Traditional Architecture & Craft', 'Wetu \u00b7 mishoon \u00b7 weaving \u00b7 shell', [
    {t: 'Wetu: a dome-shaped home of bent saplings lashed together, covered with woven cattail mats in summer and bark in winter, with a fire in the middle and a smoke hole above.', b: 1},
    {t: 'Mishoon: a dugout canoe shaped from one large log by controlled burning and scraping with shell and stone tools.', b: 1},
    {t: 'Weaving: mats, bags and baskets of cattail, bulrush and other plant fibers.', b: 1},
    {t: 'Shell craft: wampum beads cut, drilled and polished by hand from quahog and whelk shells.', b: 1},
    {t: 'Also: clay pots, stone tools, fish weirs and gardens \u2014 skills still taught and practiced today.', b: 1},
    {t: 'See the wetu and the mishoon in the centre of this hall.', b: 1, w: '700'}]]
];

/* ---------------- merged geometry ---------------- */
function Batch() {
  const by = new Map();
  return {
    add(mat, g, m4) { if (m4) g.applyMatrix4(m4); if (!g.index) { const n = g.attributes.position.count, I = []; for (let i = 0; i < n; i++) I.push(i); g.setIndex(I); } let L = by.get(mat); if (!L) by.set(mat, L = []); L.push(g); },
    bake(group, name) {
      const THREE = T();
      for (const [mat, L] of by) {
        let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index.count; }
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
        for (const g of L) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; P.set(p.array, vo * 3); if (n) N.set(n.array, vo * 3); if (u) U.set(u.array, vo * 2);
          const a = g.index.array; for (let i = 0; i < a.length; i++) I[io + i] = a[i] + vo; io += a.length; vo += p.count; g.dispose(); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
        const m = new THREE.Mesh(geo, mat); m.name = name + '-' + (mat.name || 'm'); m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m);
        stats.tris += ni / 3; stats.draws++;
      }
      by.clear();
    }
  };
}


function build() {
  if (root || building || !window.THREE || !W3D.root) return; building = true;
  const THREE = T(), t0 = performance.now();
  const th = (u, v) => { const x = C.x + u, z = C.z + v; const p = W3D.patchH ? W3D.patchH(x, z) : null; return p !== null && p !== undefined ? p : (W3D.terrainH ? W3D.terrainH(x, z) : 0); };
  let mx = -1e9; for (let u = PAD.u0; u <= PAD.u1; u += 8) for (let v = PAD.v0; v <= PAD.v1; v += 8) mx = Math.max(mx, th(u, v));
  Y0 = mx + 0.25; stats.padY = +Y0.toFixed(2);
  const g = new THREE.Group(); g.name = 'first-light-welcome-center'; g.position.set(C.x, Y0, C.z);
  const K = Batch();
  const std = (name, color, o) => { const m = new THREE.MeshStandardMaterial(Object.assign({color, roughness: 0.85, metalness: 0}, o || {})); m.name = name; return m; };
  const basic = (name, o) => { const m = new THREE.MeshBasicMaterial(Object.assign({toneMapped: false}, o)); m.name = name; return m; };
  const M = {
    stone: std('stone', 0xe8d8b8), stone2: std('stone-trim', 0xcdb68e), cedar: std('cedar', 0x8a5632, {roughness: 0.7}), white: std('white', 0xf3efe6),
    gold: std('gold', 0xd9a63c, {metalness: 0.75, roughness: 0.3, emissive: 0x6a3c08, emissiveIntensity: 0.5}),
    win: std('window-glass', 0x6f93ad, {roughness: 0.2, metalness: 0.25, emissive: 0x2a4256, emissiveIntensity: 0.55}),
    slate: std('slate', 0x56606b, {roughness: 0.7, metalness: 0.1}), door: std('door', 0x4a2e1a, {roughness: 0.6}),
    towerGlass: std('skylight-glass', 0xffffff, {map: glassTex(['#a9c4d6', '#5c7f99'], '#d7c4a2', null), roughness: 0.35, metalness: 0.15, emissive: 0x1a1208, emissiveIntensity: 0.4}),
    dome: std('dome-glass', 0xbfe6ef, {roughness: 0.2, metalness: 0.1, emissive: 0x1d4a56, emissiveIntensity: 0.35, side: THREE.DoubleSide}),
    dark: std('dark', 0x2a2c30),
    paving: std('paving', 0xc4b595), paving2: std('paving-dark', 0xa08f6c), asphalt: std('asphalt', 0x45474b, {roughness: 0.95}), stripe: basic('stripe', {color: 0xf2f2f2}),
    grass: std('ground-lawn', 0x5f8f3e, {roughness: 1}), hedge: std('hedge', 0x3f6e2e, {roughness: 1}), trunk: std('tree-trunk', 0x6b4a2e),
    leaf: std('tree-crown', 0x3d6b34, {roughness: 1}), leaf2: std('tree-crown-2', 0x55843a, {roughness: 1}), fir: std('conifer', 0x2f5a3a, {roughness: 1}), soil: std('soil', 0x4a3524, {roughness: 1}),
    fl1: std('flower-rose', 0xe0476a, {roughness: 0.9}), fl2: std('flower-sun', 0xf3c230, {roughness: 0.9}), fl3: std('flower-violet', 0x8a5cc8, {roughness: 0.9}), fl4: std('flower-white', 0xf6f2ea, {roughness: 0.9}),
    water: std('water', 0x3f97c2, {roughness: 0.08, metalness: 0.2, emissive: 0x0b3046, emissiveIntensity: 0.4}),
    lamp: basic('lamp', {color: 0xffe2a6}), jet: basic('fountain-jet', {color: 0xdff3ff}), sky: basic('skylight', {color: 0xfff4dc}),
    mats: std('wetu-mats', 0xffffff, {map: stripTex(['#b89a62', '#a48552', '#c4a872'], true), roughness: 1}), rib: std('wetu-ribs', 0x7a5a36),
    canoe: std('mishoon', 0x6e3f20, {roughness: 0.75, side: THREE.DoubleSide}), wood: std('museum-floor', 0x7d5a3c, {roughness: 0.6}), bench: std('bench-wood', 0x9a6a3a, {roughness: 0.7}),
    banner: basic('banner', {map: bannerTex(), side: THREE.DoubleSide})
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  const mat4 = (x, y, z, ry, rx, rz, s) => { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); pv.set(x, y, z); if (s) sv.set(s[0], s[1], s[2]); else sv.set(1, 1, 1); return m4.compose(pv, q, sv).clone(); };
  function box(mat, u0, u1, y0, y1, v0, v1, tile) {
    const sx = u1 - u0, sy = y1 - y0, sz = v1 - v0, geo = new THREE.BoxGeometry(sx, sy, sz);
    if (tile) { const uv = geo.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile[0], uv.getY(i) * dims[f][1] / tile[1]); } }
    K.add(mat, geo, mat4((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2));
  }
  const cyl = (mat, u, y, v, r0, r1, h, seg, rx, rz, ry) => K.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg || 10, 1), mat4(u, y, v, ry || 0, rx || 0, rz || 0));
  const plane = (mat, w, h, u, y, v, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(u, y, v); m.rotation.y = ry || 0; m.name = (mat.name || 'sign') + '-board'; g.add(m); stats.tris += 2; stats.draws++; return m; };
  const walls = [], floors = [];
  const wall = (u0, u1, v0, v1, h) => walls.push({x0: C.x + u0, x1: C.x + u1, z0: C.z + v0, z1: C.z + v1, y0: Y0 - 1, y1: Y0 + (h || 12), firstlight: 1});
  let seed = 20261205; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  /* ---- ground: levelled pad + graded apron (one grid mesh) ---- */
  { const NX = 28, NZ = 28, U0 = PAD.u0 - APRON, U1 = PAD.u1 + APRON, V0 = PAD.v0 - APRON, V1 = PAD.v1 + APRON, P = [], UV = [], I = [];
    const us = [U0], vs = [V0];
    for (let i = 1; i < NX; i++) us.push(i === 1 ? PAD.u0 : i === NX - 1 ? PAD.u1 : PAD.u0 + (PAD.u1 - PAD.u0) * (i - 1) / (NX - 2)); us.push(U1);
    for (let j = 1; j < NZ; j++) vs.push(j === 1 ? PAD.v0 : j === NZ - 1 ? PAD.v1 : PAD.v0 + (PAD.v1 - PAD.v0) * (j - 1) / (NZ - 2)); vs.push(V1);
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const u = us[i], v = vs[j];
      const d = Math.max(PAD.u0 - u, u - PAD.u1, PAD.v0 - v, v - PAD.v1, 0), t = Math.min(1, d / APRON), s = t * t * (3 - 2 * t);
      const y = s * (th(u, v) + 0.18 - Y0); P.push(u, y, v); UV.push(u / 8, v / 8); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals();
    K.add(M.grass, geo);
    floors.push({x0: C.x + PAD.u0, x1: C.x + PAD.u1, z0: C.z + PAD.v0, z1: C.z + PAD.v1, y: Y0, firstlight: 1}); }

  /* ---- paving: plaza, drive, walks, parking ---- */
  const PL = {u0: 20, u1: 100, v: 40};                       // entry plaza
  box(M.paving, PL.u0, PL.u1, 0, 0.08, -PL.v, PL.v);
  box(M.paving2, PL.u0, PL.u1, 0.08, 0.1, -3.2, 3.2);        // darker axis carpet from the doors to the drive
  box(M.asphalt, PL.u1, PAD.u1, 0, 0.06, -10, 10);           // arrival drive from Stevens St (east)
  box(M.paving, PL.u1, PAD.u1, 0, 0.1, -13.5, -10); box(M.paving, PL.u1, PAD.u1, 0, 0.1, 10, 13.5);
  box(M.paving, 94, 106, 0, 0.08, -96, -PL.v);               // walk to the museum
  box(M.paving, 90, 128, 0, 0.08, -132, -88);                // museum forecourt
  box(M.paving, -34, 20, 0, 0.08, 31, 46); box(M.paving, 14, 22, 0, 0.08, 31, PL.v);   // walk from the plaza to the Family Pavilion
  box(M.asphalt, 70, 205, 0, 0.06, 62, 172);                 // surface parking (south-east)
  for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) box(M.stripe, 78 + k * 10.5, 78.25 + k * 10.5, 0.06, 0.075, 70 + r * 26, 80 + r * 26);
  box(M.asphalt, 140, 152, 0, 0.06, 10, 62);                 // drive to parking
  // sunburst inlay around the fountain
  const fu = 60, fv = 0;
  K.add(M.paving2, new THREE.RingGeometry(11.2, 13.2, 48), mat4(fu, 0.095, fv, 0, -Math.PI / 2));
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = 21; K.add(M.paving2, new THREE.BoxGeometry(i % 2 ? 9 : 13, 0.02, 0.9), mat4(fu + Math.cos(a) * (13.5 + (i % 2 ? 4.5 : 6.5)), 0.09, fv + Math.sin(a) * (13.5 + (i % 2 ? 4.5 : 6.5)), -a)); void r; }

  /* ---- Welcome Center hall: limestone, six-column portico, sunburst pediment, slate hip roof, gold lantern ---- */
  const HU0 = -34, HU1 = 12, HV = 30, HH = 9.2;
  box(M.stone2, HU0 - 1, HU1 + 1, 0, 0.8, -HV - 1, HV + 1);                         // plinth
  box(M.stone, HU0, HU1, 0.8, HH, -HV, HV);                                         // walls
  box(M.stone2, HU0 - 0.9, HU1 + 0.9, HH, HH + 1.0, -HV - 0.9, HV + 0.9);           // cornice
  box(M.stone2, HU0 - 0.5, HU1 + 0.5, HH + 1.0, HH + 1.5, -HV - 0.5, HV + 0.5);
  K.add(M.slate, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, false), mat4((HU0 + HU1) / 2, HH + 1.5 + 3.0, 0, Math.PI / 4, 0, 0, [HU1 - HU0 + 1.2, 6, 2 * HV + 1.2]));
  for (const [a, b] of [[HU0, -HV], [HU0, HV], [HU1, -HV], [HU1, HV]]) box(M.stone2, a - 0.9, a + 0.9, 0.8, HH, b - 0.9, b + 0.9);   // corner pilasters
  wall(HU0 - 1, HU1 + 1, -HV - 1, HV + 1, 12);
  // portico on the east (sunrise) front
  const PU = 20.5;
  box(M.stone2, HU1, PU, 0, 0.9, -18, 18);                                           // porch floor
  box(M.stone2, PU, PU + 1.1, 0, 0.55, -10, 10); box(M.stone2, PU + 1.1, PU + 2.2, 0, 0.28, -10, 10);   // steps
  for (const v of [-15, -9, -3, 3, 9, 15]) { cyl(M.stone, PU - 1.0, 4.9, v, 0.55, 0.68, 8.0, 14); box(M.stone2, PU - 1.0 - 0.9, PU - 1.0 + 0.9, 0.9, 1.3, v - 0.9, v + 0.9); box(M.stone2, PU - 1.0 - 0.95, PU - 1.0 + 0.95, 8.7, 9.1, v - 0.95, v + 0.95); }
  box(M.stone2, HU1 - 0.2, PU + 0.4, HH - 0.1, HH + 1.3, -18.4, 18.4);               // entablature
  { const sh = new THREE.Shape(); sh.moveTo(-18.4, 0); sh.lineTo(18.4, 0); sh.lineTo(0, 4.3); sh.closePath();
    K.add(M.stone, new THREE.ExtrudeGeometry(sh, {depth: PU + 0.4 - (HU1 - 0.2), bevelEnabled: false}), mat4(HU1 - 0.2, HH + 1.3, 0, Math.PI / 2));
    K.add(M.gold, new THREE.CircleGeometry(2.0, 24, 0, Math.PI), mat4(PU + 0.43, HH + 1.5, 0, Math.PI / 2));
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; K.add(M.gold, new THREE.BoxGeometry(0.1, 1.0, 0.18), mat4(PU + 0.45, HH + 1.5 + Math.sin(a) * 2.8, Math.cos(a) * 2.8, 0, -(a - Math.PI / 2))); } }
  // doors + windows (east back wall, then the other three faces)
  box(M.door, HU1, HU1 + 0.25, 0.9, 5.6, -2.6, 2.6); box(M.gold, HU1 + 0.2, HU1 + 0.32, 3.1, 3.3, -2.6, 2.6); box(M.gold, HU1 + 0.2, HU1 + 0.32, 0.9, 5.6, -0.07, 0.07);
  K.add(M.gold, new THREE.CircleGeometry(2.6, 20, 0, Math.PI), mat4(HU1 + 0.28, 5.6, 0, Math.PI / 2));
  const winE = (v) => { box(M.stone2, HU1, HU1 + 0.15, 1.5, 7.6, v - 1.4, v + 1.4); box(M.win, HU1, HU1 + 0.28, 1.9, 7.2, v - 1.0, v + 1.0); };
  [-13, -8, 8, 13].forEach(winE);
  const winEo = (v) => { box(M.stone2, HU1, HU1 + 0.15, 1.5, 7.6, v - 1.4, v + 1.4); box(M.win, HU1, HU1 + 0.28, 1.9, 7.2, v - 1.0, v + 1.0); };
  [-24, -27.2, 24, 27.2].forEach(winEo);
  for (const sgn of [-1, 1]) for (let u = HU0 + 6; u <= HU1 - 4; u += 8) { const v = sgn * HV; box(M.stone2, u - 1.4, u + 1.4, 1.5, 7.6, v - 0.15, v + 0.15); box(M.win, u - 1.0, u + 1.0, 1.9, 7.2, v - 0.28, v + 0.28); }
  for (let v = -24; v <= 24; v += 8) { box(M.stone2, HU0 - 0.15, HU0, 1.5, 7.6, v - 1.4, v + 1.4); box(M.win, HU0 - 0.28, HU0, 1.9, 7.2, v - 1.0, v + 1.0); }
  // gold-domed lantern on the roof ridge
  { const cu = (HU0 + HU1) / 2, cy = HH + 1.5 + 5.2;
    cyl(M.stone, cu, cy + 1.4, 0, 3.0, 3.3, 2.8, 12); cyl(M.stone2, cu, cy + 0.15, 0, 3.6, 3.6, 0.35, 12); cyl(M.stone2, cu, cy + 2.95, 0, 3.4, 3.4, 0.3, 12);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; box(M.win, cu + Math.cos(a) * 3.05 - 0.2, cu + Math.cos(a) * 3.05 + 0.2, cy + 0.5, cy + 2.3, Math.sin(a) * 3.05 - 0.2, Math.sin(a) * 3.05 + 0.2); }
    K.add(M.gold, new THREE.SphereGeometry(3.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat4(cu, cy + 3.1, 0, 0, 0, 0, [1, 0.75, 1])); cyl(M.gold, cu, cy + 6.0, 0, 0.05, 0.18, 1.6, 6); }
  // signs: frieze board over the portico + monument signs at the plaza and the drive
  const hallSign = new THREE.MeshBasicMaterial({map: signTex(2048, 170, 'FIRST LIGHT WELCOME CENTER', {bg: NAVY, col: GOLD, sun: 1, border: '#c9a24a'}), toneMapped: false}); hallSign.name = 'welcome-sign';
  plane(hallSign, 24, 1.99, PU + 0.5, HH + 0.62, 0, Math.PI / 2);
  const monSign = new THREE.MeshBasicMaterial({map: signTex(1536, 360, 'FIRST LIGHT WELCOME CENTER', {bg: 'sun', col: '#ffffff', sub: 'EAST TAUNTON \u00b7 MUSEUM OF THE WAMPANOAG \u00b7 ALL ARE WELCOME', subCol: '#fff1c8', border: '#f6c35b'}), toneMapped: false}); monSign.name = 'monument-sign';
  const monument = (u, v) => { box(M.stone2, u - 1.2, u + 1.2, 0, 0.6, v - 6.4, v + 6.4); box(M.stone, u - 0.8, u + 0.8, 0.6, 4.9, v - 6.0, v + 6.0); box(M.stone2, u - 1.0, u + 1.0, 4.9, 5.3, v - 6.2, v + 6.2);
    plane(monSign, 11.2, 2.62, u + 0.82, 2.9, v, Math.PI / 2); wall(u - 1.2, u + 1.2, v - 6.4, v + 6.4, 6); };
  monument(106, -26); monument(214, -19);
  // Family Pavilion: stone base + glass barrel vault (indoor splash garden), south of the hall
  const FC = 73.5;   // vault centre (v)
  box(M.stone, -50, 15, 0, 7, FC - 27.5, FC + 27.5); box(M.stone2, -51, 16, 7, 7.6, FC - 28.5, FC + 28.5); wall(-51, 16, FC - 28.5, FC + 28.5, 20);
  { const R = 27.5;
    const geo = new THREE.CylinderGeometry(R, R, 65, 18, 1, true, 0, Math.PI); geo.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)); geo.applyMatrix4(new THREE.Matrix4().makeScale(1, 0.45, 1)); geo.applyMatrix4(new THREE.Matrix4().makeTranslation(-17.5, 7.6, FC)); K.add(M.dome, geo);
    for (const s of [-1, 1]) { const c = new THREE.CircleGeometry(R, 18, 0, Math.PI); c.applyMatrix4(new THREE.Matrix4().makeScale(1, 0.45, 1)); c.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2 * s)); c.applyMatrix4(new THREE.Matrix4().makeTranslation(-17.5 + s * 32.5, 7.6, FC)); K.add(M.dome, c); }
    for (let k = 0; k <= 6; k++) { const u = -50 + k * 65 / 6; K.add(M.white, new THREE.TorusGeometry(R + 0.05, 0.22, 4, 18, Math.PI), new THREE.Matrix4().makeTranslation(u, 7.6, FC).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, 0.45, 1))); } }
  for (let k = 0; k < 6; k++) { const v = FC - 22 + k * 8.8; box(M.stone2, 15, 16.2, 0, 7, v - 0.5, v + 0.5); }   // pilasters on the east face
  const evSign = new THREE.MeshBasicMaterial({map: signTex(1024, 128, 'FAMILY PAVILION \u00b7 INDOOR SPLASH GARDEN', {bg: NAVY, col: GOLD}), toneMapped: false}); evSign.name = 'pavilion-sign';
  plane(evSign, 26, 3.25, 16.25, 4, FC, Math.PI / 2);

  /* ---- entry plaza: sunburst fountain, benches, flag banners, lamps ---- */
  { cyl(M.stone2, fu, 0.4, fv, 10, 10.4, 0.8, 40); K.add(M.water, new THREE.CircleGeometry(9.4, 40), mat4(fu, 0.72, fv, 0, -Math.PI / 2));
    cyl(M.stone, fu, 0.9, fv, 1.2, 1.5, 1.0, 16);
    K.add(M.gold, new THREE.TorusGeometry(1.9, 0.2, 6, 32), mat4(fu, 3.1, fv, Math.PI / 2));
    cyl(M.gold, fu, 3.1, fv, 1.15, 1.15, 0.3, 20, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; K.add(M.gold, new THREE.BoxGeometry(0.2, 0.9, 0.34), mat4(fu, 3.1 + Math.sin(a) * 2.6, fv + Math.cos(a) * 2.6, 0, -(a - Math.PI / 2))); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; K.add(M.jet, new THREE.ConeGeometry(0.16, 2.4, 6, 1, true), mat4(fu + Math.cos(a) * 6.5, 1.9, fv + Math.sin(a) * 6.5)); }
    wall(fu - 10.4, fu + 10.4, fv - 10.4, fv + 10.4, 3); }
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const u = 118 + k * 15, v = s * 15.5;
    cyl(M.white, u, 4.5, v, 0.09, 0.12, 9, 6); K.add(M.banner, new THREE.PlaneGeometry(1.3, 3.2), mat4(u + 0.75, 6.9, v, s > 0 ? 0 : Math.PI)); }
  const lampAt = (u, v) => { cyl(M.dark, u, 2.2, v, 0.08, 0.12, 4.4, 6); K.add(M.lamp, new THREE.SphereGeometry(0.32, 8, 6), mat4(u, 4.6, v)); };
  for (let k = 0; k < 5; k++) { lampAt(28 + k * 18, -PL.v + 3); lampAt(28 + k * 18, PL.v - 3); }
  for (let k = 0; k < 4; k++) { lampAt(94, -50 - k * 12); lampAt(106, -50 - k * 12); }
  for (let k = 0; k < 6; k++) { lampAt(124 + k * 18, -15); lampAt(124 + k * 18, 15); }
  const bench = (u, v, face) => { const s = face > 0 ? 1 : -1; box(M.bench, u - 1.5, u + 1.5, 0.5, 0.62, v - 0.4, v + 0.4); box(M.bench, u - 1.5, u + 1.5, 0.75, 1.3, v + s * 0.42, v + s * 0.5); for (const d of [-1.3, 1.3]) box(M.dark, u + d - 0.07, u + d + 0.07, 0, 0.5, v - 0.35, v + 0.35); };
  for (let k = 0; k < 4; k++) { bench(34 + k * 17, -PL.v + 5.2, 1); bench(34 + k * 17, PL.v - 5.2, -1); }
  /* ---- flower beds, hedges, trees ---- */
  const bed = (u0, u1, v0, v1) => {
    box(M.stone2, u0 - 0.35, u1 + 0.35, 0, 0.4, v0 - 0.35, v0); box(M.stone2, u0 - 0.35, u1 + 0.35, 0, 0.4, v1, v1 + 0.35); box(M.stone2, u0 - 0.35, u0, 0, 0.4, v0, v1); box(M.stone2, u1, u1 + 0.35, 0, 0.4, v0, v1);
    box(M.soil, u0, u1, 0, 0.36, v0, v1);
    const fm = [M.fl1, M.fl2, M.fl3, M.fl4];
    for (let u = u0 + 0.5; u < u1; u += 0.75) for (let v = v0 + 0.5; v < v1; v += 0.75) K.add(fm[Math.floor(rnd() * 4)], new THREE.SphereGeometry(0.2, 5, 3), mat4(u + (rnd() - 0.5) * 0.3, 0.5 + rnd() * 0.2, v + (rnd() - 0.5) * 0.3)); };
  bed(23, 31, 11, 17); bed(23, 31, -17, -11);                          // flanking the portico steps
  bed(24, 52, 31, 36); bed(66, 94, 31, 36); bed(24, 52, -36, -31); bed(66, 94, -36, -31);   // along the plaza edges
  bed(96, 110, -124, -119); bed(96, 110, -101, -96);                    // museum forecourt
  bed(-30, 10, 34, 38); bed(-30, 10, -38, -34);                         // along the hall front lawn
  for (const s of [-1, 1]) { box(M.hedge, 22, 98, 0, 1.0, s * PL.v - 0.5, s * PL.v + 0.5); box(M.hedge, 96, 108, 0, 1.0, s * 96 - 0.4, s * 96 + 0.4); }   // plaza hedges
  { const tree = (u, v) => { const h = 6 + rnd() * 5, k = rnd();
      if (k < 0.3) { cyl(M.trunk, u, 0.8, v, 0.15, 0.22, 1.6, 6); K.add(M.fir, new THREE.ConeGeometry(2.0 + rnd() * 0.6, h + 2, 8), mat4(u, 1.4 + (h + 2) / 2, v)); }
      else { const r = 2.4 + rnd() * 1.2; cyl(M.trunk, u, 1.6, v, 0.22, 0.32, 3.2, 6); K.add(rnd() < 0.5 ? M.leaf : M.leaf2, new THREE.SphereGeometry(r, 7, 5), mat4(u, 3.2 + r * 0.8, v, 0, 0, 0, [1, 0.85, 1])); K.add(M.leaf2, new THREE.SphereGeometry(r * 0.7, 6, 4), mat4(u + r * 0.5, 3.2 + r * 1.3, v + r * 0.2)); } };
    for (let k = 0; k < 14; k++) { tree(PAD.u0 + 12 + k * 29, PAD.v0 + 10 + rnd() * 8); tree(PAD.u0 + 12 + k * 29, PAD.v1 - 10 - rnd() * 8); }
    for (let k = 0; k < 10; k++) { tree(PAD.u0 + 8 + rnd() * 6, PAD.v0 + 40 + k * 32); tree(PAD.u1 - 8 - rnd() * 6, PAD.v0 + 40 + k * 32); }
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) tree(124 + k * 14, s * 24);                        // avenue along the arrival drive
    for (const [u, v] of [[-44, -38], [-44, 40], [30, 57], [118, -50], [118, 50], [130, -80], [130, -140], [60, -150], [20, -108], [20, -80], [-10, -60], [-30, -50], [-60, 0], [-60, 30], [-60, -30]]) tree(u, v);   // groves and lawn trees
  }

  /* ---- Museum of the Wampanoag (walk-in) ---- */
  { const {u0, u1, v0, v1, wall: t, h, fl, door0, door1} = MUS;
    box(M.stone2, u0 - 0.6, u1 + 0.6, 0, fl, v0 - 0.6, v1 + 0.6);                    // plinth
    box(M.wood, u0 + t, u1 - t, fl, fl + 0.02, v0 + t, v1 - t);                      // gallery floor
    box(M.stone2, u1 + 0.6, u1 + 2.6, 0, fl / 2, door0 - 1, door1 + 1);               // entry step
    box(M.stone, u0, u1, fl, h, v0, v0 + t); box(M.stone, u0, u1, fl, h, v1 - t, v1);  // north + south walls
    box(M.stone, u0, u0 + t, fl, h, v0 + t, v1 - t);                                   // west wall
    box(M.stone, u1 - t, u1, fl, h, v0 + t, door0); box(M.stone, u1 - t, u1, fl, h, door1, v1 - t); box(M.stone, u1 - t, u1, 6.2, h, door0, door1);   // east wall + door
    box(M.stone2, u0 - 0.5, u1 + 0.5, h, h + 0.8, v0 - 0.5, v1 + 0.5);                // roof slab
    box(M.cedar, u0 - 0.7, u1 + 0.7, h - 1.1, h, v0 - 0.7, v0 - 0.4); box(M.cedar, u0 - 0.7, u1 + 0.7, h - 1.1, h, v1 + 0.4, v1 + 0.7);   // cedar fascia band
    box(M.cedar, u1 + 0.4, u1 + 0.7, h - 1.1, h, v0 - 0.7, v1 + 0.7); box(M.cedar, u0 - 0.7, u0 - 0.4, h - 1.1, h, v0 - 0.7, v1 + 0.7);
    for (const v of [v0, v1]) for (let u = u0 + 5; u < u1; u += 8) box(M.stone2, u - 0.5, u + 0.5, fl, h, v - (v === v0 ? 0.35 : -0.35) - 0.3, v - (v === v0 ? 0.35 : -0.35) + 0.3);   // pilasters
    for (const a of [u0, u1]) for (const b of [v0, v1]) box(M.stone2, a - 0.9, a + 0.9, fl, h + 0.8, b - 0.9, b + 0.9);   // corner piers
    for (const v of [door0 - 0.9, door1 + 0.1]) box(M.cedar, u1, u1 + 0.5, fl, 6.6, v, v + 0.8);                            // cedar door frame
    box(M.cedar, u1, u1 + 0.5, 6.2, 6.9, door0 - 0.9, door1 + 0.9);
    for (let k = 0; k < 6; k++) { const v = v0 + 2 + k * 2.2; if (v > door0 - 2) break; box(M.cedar, u1, u1 + 0.35, fl + 0.4, 6.0, v, v + 0.35); }          // cedar fins
    for (let k = 0; k < 6; k++) { const v = v1 - 2.35 - k * 2.2; if (v < door1 + 1.6) break; box(M.cedar, u1, u1 + 0.35, fl + 0.4, 6.0, v, v + 0.35); }
    box(M.towerGlass, u0 + 10, u1 - 10, h + 0.8, h + 2.2, -114, -106, [3, 1.4]); box(M.sky, u0 + 10.2, u1 - 10.2, h - 0.02, h, -113.8, -106.2);   // clerestory skylight
    const ms = new THREE.MeshBasicMaterial({map: signTex(1536, 200, 'MUSEUM OF THE WAMPANOAG', {bg: TEAL, col: GOLD, sun: 1, border: '#c9a24a', sub: 'PEOPLE OF THE FIRST LIGHT', subCol: '#fff1c8'}), toneMapped: false}); ms.name = 'museum-sign';
    plane(ms, 15, 1.95, u1 + 2.85, 13.6, (door0 + door1) / 2, Math.PI / 2);
    wall(u0, u1, v0, v0 + t, 10); wall(u0, u1, v1 - t, v1, 10); wall(u0, u0 + t, v0, v1, 10); wall(u1 - t, u1 + 0.5, v0, door0 - 0.1, 10); wall(u1 - t, u1 + 0.5, door1 + 0.1, v1, 10);
    floors.push({x0: C.x + u0, x1: C.x + u1 + 0.6, z0: C.z + v0, z1: C.z + v1, y: Y0 + fl + 0.02, firstlight: 1});
    floors.push({x0: C.x + u1 + 0.6, x1: C.x + u1 + 2.6, z0: C.z + door0 - 1, z1: C.z + door1 + 1, y: Y0 + fl / 2, firstlight: 1});
    // four exhibit boards (opaque, on cedar frames), two on each long wall
    const BW = 4.2, BH = 5.6, BY = fl + 0.7 + BH / 2, ui = [78, 66];
    BOARDS.forEach((b, i) => { const north = i < 2, u = ui[i % 2], v = north ? v0 + t + 0.08 : v1 - t - 0.08, ry = north ? 0 : Math.PI;
      box(M.cedar, u - BW / 2 - 0.22, u + BW / 2 + 0.22, BY - BH / 2 - 0.22, BY + BH / 2 + 0.22, north ? v0 + t : v - 0.06, north ? v + 0.06 : v1 - t);
      const bm = new THREE.MeshBasicMaterial({map: boardTex(b[0], b[1], b[2], b[3]), toneMapped: false}); bm.name = 'museum-board-' + (i + 1);
      plane(bm, BW, BH, u, BY, north ? v + 0.09 : v - 0.09, ry);
      box(M.lamp, u - 1.5, u + 1.5, BY + BH / 2 + 0.45, BY + BH / 2 + 0.57, north ? v0 + t : v - 0.5, north ? v + 0.5 : v1 - t); });
    // wampum wall (west)
    box(M.cedar, u0 + t, u0 + t + 0.12, 1.6, 6.9, -115.4, -104.6);
    const wm = new THREE.MeshBasicMaterial({map: wampumTex(), toneMapped: false}); wm.name = 'wampum-board';
    plane(wm, 10.4, 5.2, u0 + t + 0.135, 4.25, -110, Math.PI / 2);
    // 3D wetu on a round plinth
    const wu = u0 + 22, wv = -115;
    cyl(M.stone2, wu, fl + 0.25, wv, 3.6, 3.7, 0.5, 28); const wy = fl + 0.5;
    K.add(M.mats, new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat4(wu, wy, wv, 0, 0, 0, [2.7, 2.3, 2.2]));
    for (let k = 0; k < 4; k++) K.add(M.rib, new THREE.TorusGeometry(1, 0.012, 4, 16, Math.PI), new THREE.Matrix4().makeTranslation(wu, wy, wv).multiply(new THREE.Matrix4().makeRotationY(k * Math.PI / 4)).multiply(new THREE.Matrix4().makeScale(2.72, 2.32, 2.72)));
    for (const hh of [0.35, 0.68]) K.add(M.rib, new THREE.TorusGeometry(1, 0.01, 4, 24), new THREE.Matrix4().makeTranslation(wu, wy + 2.3 * hh, wv).multiply(new THREE.Matrix4().makeScale(2.72 * Math.sqrt(1 - hh * hh), 1, 2.22 * Math.sqrt(1 - hh * hh))).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    box(M.dark, wu + 2.45, wu + 2.75, wy, wy + 1.45, wv - 0.5, wv + 0.5);
    cyl(M.dark, wu, wy + 2.29, wv, 0.35, 0.35, 0.04, 10);
    // 3D mishoon (dugout canoe) on a plinth with cradles + paddle
    const cu = u0 + 34, cv = -104.5;
    box(M.stone2, cu - 5.2, cu + 5.2, fl, fl + 0.7, cv - 1.4, cv + 1.4);
    for (const s of [-2.2, 2.2]) box(M.cedar, cu + s - 0.2, cu + s + 0.2, fl + 0.7, fl + 1.05, cv - 0.6, cv + 0.6);
    K.add(M.canoe, new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat4(cu, fl + 1.55, cv, 0, 0, 0, [4.4, 0.6, 0.62]));
    K.add(M.cedar, new THREE.TorusGeometry(1, 0.02, 4, 30), new THREE.Matrix4().makeTranslation(cu, fl + 1.55, cv).multiply(new THREE.Matrix4().makeScale(4.4, 1, 0.62)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    box(M.cedar, cu - 1.6, cu + 1.2, fl + 1.56, fl + 1.6, cv + 0.75, cv + 0.87); box(M.cedar, cu + 1.2, cu + 1.9, fl + 1.5, fl + 1.66, cv + 0.67, cv + 0.95);
    wall(wu - 3.7, wu + 3.7, wv - 3.7, wv + 3.7, 4); wall(cu - 5.2, cu + 5.2, cv - 1.4, cv + 1.4, 3);
    // interior lamps under the ceiling
    for (const [lu, lv] of [[55, -118], [55, -102], [75, -118], [75, -102], [48, -110]]) { cyl(M.dark, lu, h - 0.9, lv, 0.03, 0.03, 1.8, 4); K.add(M.lamp, new THREE.SphereGeometry(0.4, 8, 6), mat4(lu, h - 1.9, lv)); }
    // plaques on lecterns
    const plq = (tt, line, u, v) => { box(M.cedar, u - 0.12, u + 0.12, fl, fl + 1.0, v - 0.5, v + 0.5); const pm = new THREE.MeshBasicMaterial({map: plaqueTex(tt, line), toneMapped: false}); pm.name = 'plaque-board';
      const p = plane(pm, 1.6, 0.5, u + 0.16, fl + 1.12, v, Math.PI / 2); p.rotation.order = 'YXZ'; p.rotation.x = -0.5; box(M.cedar, u - 0.05, u + 0.12, fl + 0.85, fl + 1.35, v - 0.85, v + 0.85); };
    plq('WETU', 'A Wampanoag home of bent saplings with woven mats and bark', wu + 4.8, wv + 3.6);
    plq('MISHOON', 'A dugout canoe shaped from one log by fire and scraping', cu + 6.4, cv + 1.6);
    // grand cedar entry gate + gold sun over the door
    for (const [a, b] of [[door0 - 4.2, door0 - 2.2], [door1 + 2.2, door1 + 4.2]]) { box(M.cedar, u1 + 0.8, u1 + 2.6, 0, 12.4, a, b); box(M.stone2, u1 + 0.6, u1 + 2.8, 0, 1.2, a - 0.2, b + 0.2); wall(u1 + 0.6, u1 + 2.8, a - 0.2, b + 0.2, 14); }
    box(M.cedar, u1 + 0.6, u1 + 2.8, 12.4, 14.8, door0 - 4.6, door1 + 4.6); box(M.gold, u1 + 2.8, u1 + 2.95, 12.3, 12.5, door0 - 4.6, door1 + 4.6);
    K.add(M.gold, new THREE.CircleGeometry(1.8, 24, 0, Math.PI), mat4(u1 + 0.78, 6.95, (door0 + door1) / 2, Math.PI / 2));
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; K.add(M.gold, new THREE.BoxGeometry(0.16, 1.1, 0.24), mat4(u1 + 0.8, 6.95 + Math.sin(a) * 2.75, (door0 + door1) / 2 + Math.cos(a) * 2.75, 0, -(a - Math.PI / 2))); }
  }

  K.bake(g, 'firstlight');
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.noCull = true; } });
  W3D.root.add(g); g.updateMatrixWorld(true); root = g;
  const WL = W3D.walls, FL = W3D.floors; if (Array.isArray(WL)) walls.forEach(w => WL.push(w)); if (Array.isArray(FL)) floors.forEach(f => FL.push(f));
  stats.built = true; stats.tris = Math.round(stats.tris); stats.buildMs = Math.round(performance.now() - t0); building = false;
  console.log('first-light: Welcome Center built at', C.x, Y0.toFixed(1), C.z, stats.tris, 'tris,', stats.draws, 'draws,', stats.textures, 'textures in', stats.buildMs, 'ms');
}

/* ---------------- Google tiles cut-out (channel 1, only while here) ---------------- */
function clip(on) { const U = W3D.clipU; if (!U || !U.jfRect) return; const R = U.jfRect.value[1]; if (!R) return;
  if (on) { if (R.z <= 0 || clipMine) { R.set(C.x + 30, C.z - 8, 230, 25); clipMine = true; } }
  else if (clipMine) { if (Math.abs(R.x - C.x - 30) < 1 && Math.abs(R.y - C.z + 8) < 1) R.set(0, 0, -1, 0); clipMine = false; } }

/* ---------------- spots, arrival, distance loop ---------------- */
const hud = m => { try { if (W3D.toast) W3D.toast(m, 5000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
const ready = () => !!(window.W3D_READY && W3D.root && W3D.terrainH && W3D.teleportTo);
function go(which) {
  const run = () => { try { build(); } catch (e) { console.warn('first-light build', e); building = false; } if (root) { root.visible = true; clip(true); }
    const s = SPOTS[which]; W3D.teleportTo(C.x + s.u, undefined, C.z + s.v, s.yaw);
    hud(which === 'museum' ? 'Museum of the Wampanoag \u00b7 People of the First Light. Four boards, the wampum wall, the wetu and the mishoon are inside'
      : 'First Light Welcome Center, East Taunton. The Museum of the Wampanoag is to your right'); };
  if (ready()) run(); else { const t = n => { if (ready()) run(); else if (n < 200) setTimeout(() => t(n + 1), 300); }; t(0); }
}
const CAMPUS_KEYS = ['first-light', 'first-light-welcome-center', 'welcome-center', 'east-taunton'], MUSEUM_KEYS = ['wampanoag-museum', 'museum-wampanoag', 'museum-of-the-wampanoag'];
function register() { if (!W3D.spots) return false; CAMPUS_KEYS.forEach(k => { W3D.spots[k] = () => go('campus'); }); MUSEUM_KEYS.forEach(k => { W3D.spots[k] = () => go('museum'); }); return true; }
(function boot() {
  if (!register() || !document.querySelector('a-scene')) return setTimeout(boot, 300);
  const sp = (QS.get('spot') || '').toLowerCase(), want = CAMPUS_KEYS.indexOf(sp) >= 0 ? 'campus' : MUSEUM_KEYS.indexOf(sp) >= 0 ? 'museum' : null;
  if (want) { const w = n => { if (!ready() || (W3D.arrival && W3D.arrival.active)) { if (n < 1200) setTimeout(() => w(n + 1), 300); return; } setTimeout(() => go(want), 900); }; w(0); }
  const cam = new (T().Vector3)();
  setInterval(() => { if (!ready()) return; register(); const sc = document.querySelector('a-scene'); if (!sc || !sc.camera) return; sc.camera.getWorldPosition(cam);
    const d = Math.hypot(cam.x - C.x, cam.z - C.z);
    if (d < BUILD_D && !root && !building) { try { build(); } catch (e) { console.warn('first-light build', e); building = false; } }
    if (root) { const vis = d < HIDE_D && W3D.root.visible !== false; if (root.visible !== vis) root.visible = vis; clip(vis && d < BUILD_D); } }, 1000);
})();
window.FP_WELCOME = {stats: () => Object.assign({at: {x: C.x, z: C.z}, visible: !!(root && root.visible)}, stats), go, root: () => root, C, SPOTS};
})();
