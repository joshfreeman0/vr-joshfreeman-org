/* Metalwork Heritage Quarter (Dec 2 2026): the journey of a piece of silverware and jewelry, one walkable street.
   Sheffield (Old Sheffield Plate 1743, Britannia metal c.1769) -> Taunton, "the Silver City" (Reed & Barton, 144 West Britannia St) ->
   Providence jewelry district (ILLUSTRATIVE, every company invented: findings makers, solderers, platers, costume and Italian-chain importers) ->
   western stone-setters (invented) -> gift shops and factory outlets (invented) -> Raynham luxury-brand cost/profit wall (illustrative figures).
   One FP_ROOMS room 'metalwork' (contract: /raynham/vr/ROOMS.md); gateway, spots and menus: /raynham/vr/w3d/metalgate.js.
   Historic facts are checked against Historic England, the V&A, the Pewter Society, the Winterthur Library, the National Register area survey of the
   Reed & Barton complex, the Cooper Hewitt, MFAH, JFK Library, Old Colony History Museum material and the Providence Jewelry Manufacturing District
   nomination. Warm brick / limestone / adobe, opaque slate plaques, no people, no real private company names, prices or addresses. */
import {animate} from './common.js?v=1';
/* laser/mouse button drawn on a canvas texture (crisp, no font loading) */
function button(rootEl, label, p, ry, color, fn, w) {
  w = w || 1.5; const h = 0.3, PW = 1024, PH = Math.round(1024 * h / w), cv = document.createElement('canvas'); cv.width = PW; cv.height = Math.max(PH, 64);
  const g = cv.getContext('2d'); g.fillStyle = color || '#FFD700'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#3a2a10'; g.lineWidth = 6; g.strokeRect(3, 3, cv.width - 6, cv.height - 6);
  let fs = Math.round(cv.height * 0.55); g.font = 'bold ' + fs + 'px sans-serif'; while (g.measureText(label).width > cv.width * 0.94 && fs > 10) { fs -= 2; g.font = 'bold ' + fs + 'px sans-serif'; }
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cv.width / 2, cv.height / 2 + 2);
  const b = document.createElement('a-plane'); b.className = 'btn'; b.setAttribute('width', w); b.setAttribute('height', h); b.setAttribute('position', p.join(' ')); b.setAttribute('rotation', '0 ' + (ry || 0) + ' 0');
  b.setAttribute('material', {shader: 'flat', side: 'double', src: cv.toDataURL('image/png')}); b.addEventListener('click', fn); rootEl.appendChild(b); return b; }
const T = window.THREE;
const D2R = Math.PI / 180;
const night = (() => { try { return window.W3D && W3D.night && W3D.night.target ? W3D.night.target() : 0; } catch (e) { return 0; } })();
const NIGHT = night > 0.5;

/* ---------------- small helpers ---------------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const mkTex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t; };
const fmt2 = n => '$' + n.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const fmt0 = n => '$' + Math.round(n).toLocaleString('en-US');

/* ---------------- textures + materials ---------------- */
function brickTex(base, mortar, vary) { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = mortar; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const o = (r % 2) * 16; x.fillStyle = vary[Math.floor(rnd() * vary.length)] || base; x.fillRect(c * 32 + o + 1, r * 16 + 1, 30, 14); }
  for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } })); }
function stoneTex(a, b, line) { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { x.fillStyle = (r + c) % 2 ? b : a; x.fillRect(c * 128 + (r % 2) * 64 - 64 + 2, r * 64 + 2, 124, 60); }
  x.strokeStyle = line; x.lineWidth = 2; for (let r = 0; r <= 4; r++) { x.beginPath(); x.moveTo(0, r * 64); x.lineTo(w, r * 64); x.stroke(); }
  for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(90,70,40,0.05)'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } })); }
function noiseTex(a, cols, n) { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = 0.5; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3); } x.globalAlpha = 1; })); }
function cobbleTex() { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#6d6558'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = ['#8a8274', '#7b7366', '#948b7a', '#6f675b'][Math.floor(rnd() * 4)]; x.fillRect(c * 32 + (r % 2) * 16 + 2, r * 32 + 2, 28, 28); } })); }
function slateTex() { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#3b3f46'; x.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) { x.fillStyle = ['#454a52', '#3a3e45', '#41464d', '#363a41'][Math.floor(rnd() * 4)]; x.fillRect(c * 26 + (r % 2) * 13 - 6, r * 22, 24, 20); } })); }
function plankTex() { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#7a5a3a'; x.fillRect(0, 0, w, h); for (let c = 0; c < 8; c++) { x.fillStyle = ['#84633f', '#735434', '#7d5d3b'][c % 3]; x.fillRect(c * 32 + 1, 0, 30, h); } for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(40,25,10,0.12)'; x.fillRect(rnd() * w, rnd() * h, 1, 8 + rnd() * 20); } })); }
function tileTex() { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#9b8f7a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? '#a89c86' : '#8f836f'; x.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); } })); }
function adobeTex() { return mkTex(cvs(256, 256, (x, w, h) => { x.fillStyle = '#c79a6a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { x.fillStyle = ['rgba(120,80,40,0.10)', 'rgba(240,200,150,0.12)'][i % 2]; x.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 10, 2 + rnd() * 6); } })); }
const std = (o) => new T.MeshStandardMaterial(Object.assign({roughness: 0.85, metalness: 0}, o));
const POF = {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2};
function makeMats() {
  const M = {
    brickR: std({map: brickTex('#9a4a38', '#b8a58f', ['#9a4a38', '#8c4130', '#a5543f', '#85392b'])}), brickD: std({map: brickTex('#6a3a2c', '#8f8070', ['#6a3a2c', '#5c3226', '#74402f', '#523024'])}),
    brickO: std({map: brickTex('#a8603f', '#b9a78f', ['#a8603f', '#9c5738', '#b36a47'])}), lime: std({map: stoneTex('#d9cbac', '#cdbd9b', '#a89877')}), adobe: std({map: adobeTex()}),
    ground: std({map: noiseTex('#6f7a4c', ['#657044', '#7b8655', '#5f6a40'], 1500), roughness: 1}), cobble: std({map: cobbleTex(), roughness: 0.95}),
    pave: std(Object.assign({color: 0x8d8573, roughness: 0.95}, POF)), slate: std({map: slateTex(), roughness: 0.9, side: T.DoubleSide}), floorW: std(Object.assign({map: plankTex(), roughness: 0.8}, POF)),
    floorS: std(Object.assign({map: tileTex(), roughness: 0.8}, POF)), roofF: std({color: 0x4a4c50, roughness: 0.95}), trim: std({color: 0xe3d8bd, roughness: 0.7}), trimD: std({color: 0x5b4636, roughness: 0.7}),
    dark: std({color: 0x24262a, roughness: 0.8}), iron: std({color: 0x3c4046, roughness: 0.5, metalness: 0.5}), tank: std({color: 0x59616b, roughness: 0.55, metalness: 0.5}),
    glassD: std({color: 0x1d2630, roughness: 0.25, metalness: 0.2}), glass: new T.MeshStandardMaterial({color: 0xcfe6ee, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false}),
    wood: std({color: 0x6b4a30}), woodD: std({color: 0x3f2c1e}), woodL: std({color: 0xa6804f}), velvet: std({color: 0x4a1e2e, roughness: 1}), velvetB: std({color: 0x1d2c4a, roughness: 1}), velvetG: std({color: 0x1f3a2e, roughness: 1}),
    firebrick: std({color: 0xb98a5a, roughness: 1}), cloth: std({color: 0xe8e0cc, roughness: 1}), navy: std({color: 0x14264a, roughness: 0.6}), goldT: std({color: 0xcaa24a, roughness: 0.4, metalness: 0.6}),
    lamp: new T.MeshBasicMaterial({color: NIGHT ? 0xffd48a : 0xfff0c8, toneMapped: false}), flame: new T.MeshBasicMaterial({color: 0xff9a2a, toneMapped: false}),
    silver: std({color: 0xdfe3e8, roughness: 0.22, metalness: 0.75}), pewter: std({color: 0x9aa1aa, roughness: 0.38, metalness: 0.6}), brass: std({color: 0xc9a24a, roughness: 0.3, metalness: 0.75}),
    gold: std({color: 0xe3b93f, roughness: 0.25, metalness: 0.8}), rhodium: std({color: 0xeef2f6, roughness: 0.15, metalness: 0.8}), antique: std({color: 0x7f6032, roughness: 0.5, metalness: 0.6}),
    copper: std({color: 0xb8683f, roughness: 0.3, metalness: 0.75}), nickel: std({color: 0xc4c8c6, roughness: 0.3, metalness: 0.7}), bronze: std({color: 0x8c6036, roughness: 0.4, metalness: 0.65}), tin: std({color: 0xc2c9cc, roughness: 0.3, metalness: 0.7}),
    turq: std({color: 0x28b8a8, roughness: 0.35}), glassB: std({color: 0x2c4fd0, roughness: 0.2}), berryB: std({color: 0x28368f, roughness: 0.35}), berryR: std({color: 0xa3162a, roughness: 0.35}), garnet: std({color: 0x8a1030, roughness: 0.2}), shell: std({color: 0xf2e8da, roughness: 0.3}),
    liqG: new T.MeshBasicMaterial({color: 0xd6b23a}), liqS: new T.MeshBasicMaterial({color: 0xaeb9c2}), liqC: new T.MeshBasicMaterial({color: 0x7ea8b8}), liqA: new T.MeshBasicMaterial({color: 0x6b5330}),
    crate: std({color: 0x8c6a42}), awR: std({color: 0xa3302a}), awB: std({color: 0x2a4d86}), awG: std({color: 0x2d6a4f}), awY: std({color: 0xc8962c}), awT: std({color: 0x2b8c86}), awP: std({color: 0x6d3a7c}),
    paper: std({color: 0xf0e8d4, roughness: 1})
  };
  ['silver','pewter','brass','gold','rhodium','antique','copper','nickel','bronze','tin','goldT','iron','tank'].forEach(k => { const m = M[k]; if (m && m.metalness !== undefined) { m.metalness = Math.min(m.metalness, 0.3); m.emissive = m.color.clone().multiplyScalar(k === 'iron' || k === 'tank' ? 0.1 : 0.18); } });
  return M;
}

/* ---------------- merged-geometry builder ---------------- */
function Builder(MAT, group) {
  const bins = new Map(); let F = new T.Matrix4(); const stack = []; const _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
  const M = (x, y, z, rx, ry, rz, sx, sy, sz) => { _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); return new T.Matrix4().compose(_p.set(x || 0, y || 0, z || 0), _q, _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); };
  const add = (geo, key, m) => { if (!MAT[key]) throw new Error('mat ' + key); const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); g.applyMatrix4(F); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(g); };
  const B = {
    M, add, group,
    frame(x, y, z, ry) { F = M(x, y, z, 0, (ry || 0), 0); }, get F() { return F; },
    push(x, y, z, ry, s) { stack.push(F); F = F.clone().multiply(M(x, y, z, 0, (ry || 0), 0, s || 1, s || 1, s || 1)); }, pop() { F = stack.pop(); },
    box(w, h, d, key, x, y, z, tile, ry) { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      if (tile) for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * S[f][0] / tile, uv.getY(k) * S[f][1] / tile); }
      add(g, key, M(x, y, z, 0, ry || 0, 0)); },
    cyl(r0, r1, h, seg, key, x, y, z, rx, rz, ry) { add(new T.CylinderGeometry(r0, r1, h, seg), key, M(x, y, z, rx || 0, ry || 0, rz || 0)); },
    cone(r, h, seg, key, x, y, z, rx, rz, ry) { add(new T.ConeGeometry(r, h, seg), key, M(x, y, z, rx || 0, ry || 0, rz || 0)); },
    sph(r, key, x, y, z, sx, sy, sz, seg) { add(new T.SphereGeometry(r, seg || 10, Math.max(4, (seg || 10) >> 1)), key, M(x, y, z, 0, 0, 0, sx, sy, sz)); },
    tor(R, tube, key, x, y, z, rx, ry, rz, arc, sx, sy, sz, ts, rs) { add(new T.TorusGeometry(R, tube, ts || 5, rs || 12, arc || Math.PI * 2), key, M(x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz)); },
    lathe(pts, key, x, y, z, s, seg) { add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0] * (s || 1), p[1] * (s || 1))), seg || 16), key, M(x, y, z)); },
    flush() { bins.forEach((list, key) => { let n = 0; for (const g of list) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
        for (const g of list) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2));
        const m = new T.Mesh(G, MAT[key]); m.name = 'mw-' + key; if (key === 'glass') m.renderOrder = 6; m.matrixAutoUpdate = false; group.add(m); }); bins.clear(); }
  };
  return B;
}

/* ---------------- 3D pieces (metres, origin on the table; scaled up when displayed) ---------------- */
function Pieces(B) {
  const P = {};
  const hdl = (key, x, y, R, tube, rz) => B.tor(R, tube, key, x, y, 0, 0, 0, rz == null ? Math.PI / 2 : rz, Math.PI, 1, 1, 1, 5, 10);
  P.teapot = (k) => { B.lathe([[0, 0], [.055, 0], [.085, .02], [.1, .06], [.1, .1], [.08, .13], [.045, .145], [0, .145]], k, 0, 0, 0, 1, 14);
    B.lathe([[.05, .145], [.04, .16], [.02, .175], [0, .178]], k, 0, 0, 0, 1, 12); B.sph(.011, k, 0, .187, 0);
    B.cyl(.007, .017, .1, 8, k, .125, .1, 0, 0, -.95); hdl(k, -.09, .078, .052, .008); };
  P.coffeepot = (k) => { B.lathe([[0, 0], [.06, 0], [.078, .012], [.072, .12], [.052, .22], [.04, .24], [0, .24]], k, 0, 0, 0, 1, 14);
    B.lathe([[.045, .24], [.035, .26], [.015, .275], [0, .278]], k, 0, 0, 0, 1, 12); B.sph(.01, k, 0, .286, 0);
    B.cyl(.007, .018, .15, 8, k, .1, .15, 0, 0, -.7); hdl(k, -.072, .15, .075, .009); };
  P.creamer = (k) => { B.lathe([[0, 0], [.035, 0], [.05, .02], [.052, .06], [.045, .085], [.05, .095], [0, .095]], k, 0, 0, 0, 1, 12); hdl(k, -.052, .055, .03, .005); };
  P.sugar = (k) => { B.lathe([[0, 0], [.04, 0], [.058, .03], [.055, .06], [.04, .07], [0, .07]], k, 0, 0, 0, 1, 12); B.lathe([[.045, .07], [.03, .09], [0, .1]], k, 0, 0, 0, 1, 10); hdl(k, -.057, .045, .025, .005); hdl(k, .057, .045, .025, .005, -Math.PI / 2); };
  P.tureen = (k) => { B.lathe([[0, 0], [.07, 0], [.12, .03], [.14, .08], [.12, .13], [0, .13]], k, 0, 0, 0, 1, 16); B.lathe([[.115, .13], [.08, .17], [.03, .2], [0, .205]], k, 0, 0, 0, 1, 14); B.sph(.016, k, 0, .215, 0); hdl(k, -.14, .09, .03, .006); hdl(k, .14, .09, .03, .006, -Math.PI / 2); };
  P.pitcher = (k) => { B.lathe([[0, 0], [.05, 0], [.07, .03], [.078, .12], [.065, .2], [.06, .22], [0, .22]], k, 0, 0, 0, 1, 14); hdl(k, -.074, .13, .06, .008); };
  P.candlestick = (k) => { B.lathe([[0, 0], [.045, 0], [.04, .012], [.014, .03], [.012, .12], [.02, .15], [.012, .17], [.03, .185], [.026, .2], [0, .2]], k, 0, 0, 0, 1, 12); B.cyl(.008, .008, .06, 6, k, 0, .225, 0); };
  P.tankard = (k) => { B.lathe([[0, 0], [.048, 0], [.056, .015], [.05, .13], [.054, .14], [0, .14]], k, 0, 0, 0, 1, 14); hdl(k, -.056, .075, .045, .008); };
  P.caddy = (k) => { B.box(.09, .12, .06, k, 0, .06, 0); B.box(.094, .02, .064, k, 0, .13, 0); B.sph(.01, k, 0, .15, 0); };
  P.plate = (k, r) => { r = r || .13; B.lathe([[0, 0.002], [r * .75, .004], [r, .02], [r + .004, .022], [r, .018], [r * .74, 0], [0, 0]], k, 0, 0, 0, 1, 20); };
  P.platter = (k) => { B.cyl(.26, .24, .02, 20, k, 0, .01, 0, 0, 0); B.tor(.25, .006, k, 0, .022, 0, Math.PI / 2, 0, 0, null, 1, 1, 1, 4, 20); };   // oval via scale below
  P.bowl = (k) => B.lathe([[0, 0], [.05, 0], [.09, .04], [.105, .08], [.1, .085], [.085, .04], [.04, .008], [0, .006]], k, 0, 0, 0, 1, 14);
  P.fork = (k, x, z, ry) => { B.push(x, .004, z, ry); B.box(.12, .004, .012, k, -.04, 0, 0); B.box(.04, .003, .03, k, .05, 0, 0); for (const tz of [-.011, -.004, .004, .011]) B.box(.045, .0025, .004, k, .092, 0, tz); B.pop(); };
  P.spoon = (k, x, z, ry) => { B.push(x, .004, z, ry); B.box(.12, .004, .012, k, -.04, 0, 0); B.sph(.024, k, .07, 0, 0, 1.4, .2, .95, 10); B.pop(); };
  P.knife = (k, x, z, ry) => { B.push(x, .005, z, ry); B.box(.095, .009, .013, k, -.045, 0, 0); B.box(.1, .003, .019, k, .052, 0, 0); B.pop(); };
  P.setting = (k, stone, s) => { s = s || 1; B.push(0, .004, 0, 0, s); B.tor(.012, .0032, k, 0, 0, 0, Math.PI / 2, 0, 0, null, 1, 1, 1, 5, 14);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.cone(.0016, .01, 4, k, Math.cos(a) * .0125, .005, Math.sin(a) * .0125, Math.sin(a) * .25, -Math.cos(a) * .25); }
    if (stone) B.sph(.0088, stone, 0, .006, 0, 1, .62, 1, 10); B.pop(); };
  P.berry = (k, s) => { s = s || 1; B.sph(.0085 * s, k, 0, .009 * s, 0, 1, .95, 1, 10); B.cone(.003 * s, .003 * s, 5, 'dark', 0, .0178 * s, 0); };
  P.stud = (k, stone) => { B.cyl(.006, .006, .0015, 10, k, 0, .001, 0); B.sph(.005, stone, 0, .003, 0, 1, .7, 1, 8); };
  P.filigree = (k) => { B.cyl(.014, .014, .001, 12, k, 0, .001, 0); B.tor(.013, .0013, k, 0, .0015, 0, Math.PI / 2, 0, 0, null, 1, 1, 1, 4, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.sph(.0028, k, Math.cos(a) * .008, .002, Math.sin(a) * .008, 1, .6, 1, 5); } B.sph(.0035, k, 0, .0022, 0, 1, .6, 1, 6); };
  P.bail = (k) => { B.tor(.006, .0013, k, 0, .006, 0, 0, 0, 0, null, .7, 1, 1, 4, 10); };
  P.earwire = (k) => { B.tor(.01, .0009, k, 0, .01, 0, 0, 0, 0, Math.PI * 1.3, 1, 1, 1, 4, 10); };
  P.clasp = (k) => { B.tor(.006, .0012, k, 0, .004, 0, Math.PI / 2, 0, 0, null, 1.3, 1, 1, 4, 10); B.box(.008, .002, .004, k, .008, .002, 0); };
  P.prongs = (k) => { for (let i = 0; i < 4; i++) B.cone(.0015, .012, 4, k, (i - 1.5) * .006, .002, 0, 0, 1.4); };
  // chains: kind = curb | box | rope | snake ; laid out along x with a gentle sag (z)
  P.chain = (k, kind, len, n) => { n = n || 36; const pt = i => { const t = i / n; return [(t - .5) * len, .003, Math.sin(t * Math.PI) * len * .12]; };
    if (kind === 'snake') { for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz);
        B.add(new T.CylinderGeometry(.0034, .0034, L * 1.04, 6), k, B.M((a[0] + b[0]) / 2, .003, (a[2] + b[2]) / 2, 0, Math.atan2(-dz, dx), Math.PI / 2)); }
      return; }
    for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1), ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
      if (kind === 'box') B.box(.0055, .0055, .0055, k, a[0], .003, a[2], 0, -ang);
      else if (kind === 'rope') { const th = i * 1.3; B.sph(.0036, k, a[0], .003 + Math.cos(th) * .0022, a[2] + Math.sin(th) * .0022, 1, 1, 1, 6); }
      else B.tor(.0048, .0013, k, a[0], .003, a[2], i % 2 ? Math.PI / 2 : 0, -ang, 0, null, 1.5, 1, 1, 4, 8); } };
  P.spool = (k, chainKey) => { B.cyl(.07, .07, .006, 14, 'dark', 0, .003, 0); B.cyl(.07, .07, .006, 14, 'dark', 0, .06, 0); B.cyl(.045, .045, .054, 14, chainKey, 0, .032, 0); };
  P.ingot = (k, w) => { B.box(w || .12, .03, .045, k, 0, .015, 0); B.box((w || .12) * .86, .012, .03, k, 0, .036, 0); };
  P.crate = (x, z, w, h, d, ry) => { B.push(x, 0, z, ry); B.box(w, h, d, 'crate', 0, h / 2, 0, .6); for (const dx of [-w / 2 + .05, w / 2 - .05]) B.box(.06, h + .02, d + .02, 'woodD', dx, h / 2, 0); B.box(w + .02, .06, d + .02, 'woodD', 0, h * .75, 0); B.pop(); };
  P.table = (x, z, w, d, key) => { B.push(x, 0, z, 0); B.box(w, .07, d, key || 'woodL', 0, .9, 0, 1.2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.08, .88, .08, 'woodD', sx * (w / 2 - .1), .44, sz * (d / 2 - .1)); B.box(w - .2, .05, d - .2, 'woodD', 0, .3, 0); B.pop(); };
  P.vitrine = (x, z, w, d, vel, hgt) => { hgt = hgt || .5; B.push(x, 0, z, 0); B.box(w, .86, d, 'woodD', 0, .43, 0, 1.2); B.box(w - .1, .02, d - .1, vel || 'velvet', 0, .87, 0);
    B.box(w, .04, d, 'trimD', 0, .88, 0); B.box(w - .04, hgt, d - .04, 'glass', 0, .9 + hgt / 2, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.03, hgt, .03, 'goldT', sx * (w / 2 - .02), .9 + hgt / 2, sz * (d / 2 - .02)); B.box(w, .03, d, 'goldT', 0, .9 + hgt, 0); B.pop(); };
  return P;
}

/* ---------------- plaques (opaque slate boards, canvas text) ---------------- */
const THEME = {
  slate: {bg: '#20262b', edge: '#c9a24a', edge2: '#6b5a2c', title: '#ffd36b', accent: '#9fd8c8', fg: '#f3ead2'},
  parch: {bg: '#e9dcb9', edge: '#6a4a2a', edge2: '#a98a5a', title: '#4a2a14', accent: '#7a2d1f', fg: '#2a2016'},
  navy: {bg: '#101c36', edge: '#d8b45a', edge2: '#8d7234', title: '#ffd987', accent: '#8fd0ff', fg: '#f2f0e8'},
  adobe: {bg: '#3a2418', edge: '#2bb3a6', edge2: '#8a5a38', title: '#ffcf8a', accent: '#6fe0d2', fg: '#f6e8d2'}
};
function wrapText(x, t, font, mw) { x.font = font; const words = String(t).split(' '), L = []; let cur = ''; for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width > mw && cur) { L.push(cur); cur = w; } else cur = tt; } L.push(cur); return L; }
function layout(x, W, H, s, k, fs0) { const th = s.th, pad = 52 * k, maxW = W - pad * 2; let y = 44 * k; const ops = [];
  const tfs = fs0 * 1.38, tf = 'bold ' + Math.round(tfs) + 'px Georgia, serif';
  for (const l of wrapText(x, s.title, tf, maxW)) { y += tfs * 1.12; ops.push([l, tf, th.title, pad, y]); }
  if (s.sub) { const sf = 'italic ' + Math.round(fs0 * 0.86) + 'px Georgia, serif'; for (const l of wrapText(x, s.sub, sf, maxW)) { y += fs0 * 1.12; ops.push([l, sf, th.accent, pad, y]); } }
  y += fs0 * 0.3;
  for (const line of s.lines || []) {
    if (line.startsWith('## ')) { y += fs0 * 0.3; const hf = 'bold ' + Math.round(fs0 * 1.08) + 'px Georgia, serif'; for (const l of wrapText(x, line.slice(3), hf, maxW)) { y += fs0 * 1.24; ops.push([l, hf, th.accent, pad, y]); } }
    else if (line.startsWith('\u2022 ')) { const f = Math.round(fs0) + 'px Georgia, serif', ind = fs0 * 0.95; wrapText(x, line.slice(2), f, maxW - ind).forEach((l, i) => { y += fs0 * 1.24; if (i === 0) ops.push(['\u2022', f, th.accent, pad, y]); ops.push([l, f, th.fg, pad + ind, y]); }); }
    else { const f = Math.round(fs0) + 'px Georgia, serif'; for (const l of wrapText(x, line, f, maxW)) { y += fs0 * 1.24; ops.push([l, f, th.fg, pad, y]); } y += fs0 * 0.14; } }
  return {ops, bottom: y + fs0 * 0.45}; }
function drawBoard(c, W, H, s) { const x = c.getContext('2d'), k = W / 1024, th = s.th = s.th || THEME.slate; if (s.draw) { s.draw(x, W, H); return; }
  x.fillStyle = th.bg; x.fillRect(0, 0, W, H); x.strokeStyle = th.edge; x.lineWidth = 8 * k; x.strokeRect(10 * k, 10 * k, W - 20 * k, H - 20 * k); x.strokeStyle = th.edge2; x.lineWidth = 2 * k; x.strokeRect(24 * k, 24 * k, W - 48 * k, H - 48 * k);
  if (s.label) { let fs = 70 * k; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = 'bold ' + Math.round(fs) + 'px Georgia, serif'; fs *= 0.94; } while (x.measureText(s.label).width > W - 70 * k && fs > 10); x.fillStyle = th.title; x.fillText(s.label, W / 2, H / 2 + 2 * k); return; }
  let fs = (s.fs || 36) * k, r; for (let i = 0; i < 40; i++) { r = layout(x, W, H, s, k, fs); if (r.bottom <= H - 30 * k) break; fs *= 0.95; }
  x.textBaseline = 'alphabetic'; x.textAlign = s.center ? 'center' : 'left'; for (const [t, f, col, px, py] of r.ops) { x.font = f; x.fillStyle = col; x.fillText(t, s.center ? W / 2 : px, py); } }

/* ---------------- the quarter ---------------- */
const ROOM_STATIONS = {
  entrance: [-8, 0, 0, -90], sheffield: [29, 0, 3.5, 0], taunton: [74, 0, -3.5, 180], providence: [92, 0, 0, -90], western: [222, 0, 3.5, 0], outlets: [254, 0, -3.5, 180], flagship: [300, 0, 0, -90]
};
const ORDER = ['entrance', 'sheffield', 'taunton', 'providence', 'western', 'outlets', 'flagship'];
const NAMES = {entrance: 'the start of the street', sheffield: 'Sheffield', taunton: 'Taunton: Reed & Barton', providence: 'Providence Jewelry District', western: 'the Western Stone-Setters', outlets: 'Gift & Outlet Stores', flagship: 'the Raynham Profit Wall'};

function buildQuarter(g, rootEl, ctx, st) {
  const MAT = makeMats(); const B = Builder(MAT, g), P = Pieces(B); const lite = !!ctx.lite, kp = lite ? 0.5 : 1;
  const rects = [], anim = [], boardMats = [];
  const dkMat = MAT.dark;
  /* board mesh: opaque slate box, text on the +z face. Placed with the builder's current frame. */
  function board(spec, w, h, x, y, z, ry, px) { px = Math.round((px || (w > 4 ? 2048 : w > 2.2 ? 1024 : 768)) * kp); const pxh = Math.round(px * h / w);
    const c = cvs(px, pxh, (cx) => {}); drawBoard(c, px, pxh, spec); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const fm = new T.MeshBasicMaterial({map: t, toneMapped: false}); if (NIGHT) fm.color.setScalar(0.78); boardMats.push(fm);
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.08), [dkMat, dkMat, dkMat, dkMat, fm, dkMat]); m.updateMatrix(); m.applyMatrix4(B.F.clone().multiply(B.M(x, y, z, 0, (ry || 0) * D2R, 0))); m.name = 'mw-board'; g.add(m); return m; }
  const stand = (spec, w, h, x, z, ry, px, yb) => { yb = yb == null ? 0.7 : yb; board(spec, w, h, x, yb + h / 2, z, ry, px);
    B.push(x, 0, z, (ry || 0) * D2R); for (const sx of [-1, 1]) B.box(0.1, yb + 0.1, 0.1, 'trimD', sx * (w / 2 - 0.25), (yb + 0.1) / 2, -0.07); B.pop(); };
  const label = (text, x, y, z, ry, w, th) => board({label: text, th: th || THEME.slate}, w || 1.1, (w || 1.1) / 5.5, x, y, z, ry, 640);
  const rect = (lx0, lz0, lx1, lz1) => { const a = new T.Vector3(lx0, 0, lz0).applyMatrix4(B.F), b = new T.Vector3(lx1, 0, lz1).applyMatrix4(B.F); rects.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]); };
  const nextBtns = (id, x, z, ry) => { const i = ORDER.indexOf(id), nx = ORDER[i + 1], pv = ORDER[i - 1];
    if (nx) button(rootEl, 'Next: ' + NAMES[nx] + '  \u25B6', [x, 1.55, z], ry, '#FFD700', () => go(nx), 2.5);
    if (pv) button(rootEl, '\u25C0  Back: ' + NAMES[pv], [x, 1.2, z], ry, '#9ffcff', () => go(pv), 2.5); };
  const go = id => { const s = ROOM_STATIONS[id]; if (s) ctx.teleport(s[0], s[1], s[2], s[3]); };
  st.go = go;

  /* ---------- hall (open-fronted brick/limestone/adobe building); local +z faces the street ---------- */
  function hall(o) { const w = o.w, d = o.d || 16, h = o.h || 6.6, ho = o.ho || 4.4, t = 0.5, W = o.wall, tile = o.tile || 3;
    B.frame(o.fx, 0, o.fz, o.ry || 0);
    B.box(w, 0.1, d + 1.6, o.floor || 'floorW', 0, 0, -d / 2 + 0.8, 2);
    B.box(w, h, t, W, 0, h / 2, -d + t / 2, tile); rect(-w / 2, -d, w / 2, -d + t);
    for (const s of [-1, 1]) { B.box(t, h, d, W, s * (w / 2 - t / 2), h / 2, -d / 2, tile); rect(s * (w / 2) - t / 2, -d, s * (w / 2) + t / 2, 0); }
    B.box(w, h - ho, t, W, 0, ho + (h - ho) / 2, -t / 2, tile);
    const np = Math.max(2, Math.round(w / 7)); for (let i = 0; i <= np; i++) { const px = -w / 2 + t / 2 + (w - t) * i / np; B.box(0.7, ho, 0.7, o.pil || 'trim', px, ho / 2, 0.15); B.box(0.9, 0.25, 0.9, o.pil || 'trim', px, 0.12, 0.15); B.box(0.9, 0.25, 0.9, o.pil || 'trim', px, ho - 0.12, 0.15); if (i > 0 && i < np) rect(px - .4, -.3, px + .4, .6); }
    const sw = Math.min(w - 2, o.signW || w * 0.82), sh = 1.2, sy = ho + 1.35;
    board({label: o.sign, th: o.signTh || THEME.navy}, sw, sh, 0, sy, 0.1, 0, 1024);
    if (o.sub) { const subw = Math.min(w - 1.5, Math.max(sw * 0.5, o.sub.length * 0.2)); board({label: o.sub, th: o.signTh || THEME.navy}, subw, 0.5, 0, ho + 0.4, 0.1, 0, 1024); }
    if (o.floors) for (const wy of o.floors) { const nw = Math.max(3, Math.round(w / 4.2)); for (let i = 0; i < nw; i++) { const wx = -w / 2 + 2 + (w - 4) * (i + 0.5) / nw; if (o.tower && Math.abs(wx - o.tower.x) < 3.2) continue; B.box(1.5, 2.1, 0.08, 'trim', wx, wy, 0.04); B.box(1.1, 1.7, 0.1, 'glassD', wx, wy, 0.07); B.box(0.08, 1.7, 0.12, 'trim', wx, wy, 0.08); } }
    if (o.roof === 'gable') { const rise = o.rise || 2.6, hw = d / 2 + 0.6, al = Math.atan(rise / hw), sl = hw / Math.cos(al), zc = -d / 2;
      for (const s of [-1, 1]) { const gg = new T.BoxGeometry(w + 1, 0.22, sl), uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w + 1) / 2.4, uv.getY(i) * sl / 2.4); B.add(gg, 'slate', B.M(0, h + rise - Math.sin(al) * sl / 2 + 0.05, zc + s * hw / 2, s * al, 0, 0)); }
      for (const s of [-1, 1]) { const gt = new T.BufferGeometry(), x0 = s * (w / 2 - 0.02); gt.setAttribute('position', new T.Float32BufferAttribute([x0, h, zc - d / 2, x0, h, zc + d / 2, x0, h + rise, zc], 3)); gt.setAttribute('normal', new T.Float32BufferAttribute(new Array(3).fill([s, 0, 0]).flat(), 3)); gt.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 3, 0, 1.5, 1], 2)); gt.setIndex(s > 0 ? [0, 2, 1] : [0, 1, 2]); B.add(gt, W); }
      B.box(w + 0.6, 0.35, 0.5, 'trim', 0, h + 0.1, 0.1); }
    else { B.box(w + 0.7, 0.3, d + 0.7, 'trim', 0, h + 0.1, -d / 2); B.box(w + 0.1, 0.55, d + 0.1, 'roofF', 0, h + 0.4, -d / 2); for (const s of [-1, 1]) { B.box(0.3, 0.4, d + 0.4, o.pil || 'trim', s * (w / 2), h + 0.85, -d / 2); } B.box(w + 0.3, 0.4, 0.3, o.pil || 'trim', 0, h + 0.85, 0.1); B.box(w + 0.3, 0.4, 0.3, o.pil || 'trim', 0, h + 0.85, -d + 0.1); }
    if (o.chimney) { B.box(1.8, 7.5, 1.8, 'brickD', o.chimney, h + 3.2, -d + 2.2, 3); B.box(2.2, 0.4, 2.2, 'trim', o.chimney, h + 7, -d + 2.2); }
    if (o.tower) { const tx = o.tower.x, th = o.tower.h; B.box(5.2, th, 5.2, W, tx, th / 2, -1.2, tile); rect(tx - 2.6, -3.8, tx + 2.6, 1.4);
      B.cone(4.2, 4.6, 4, o.tower.roof || 'slate', tx, th + 2.3, -1.2, 0, 0, Math.PI / 4); B.box(5.6, 0.35, 5.6, 'trim', tx, th, -1.2);
      for (let i = 0; i < 4; i++) B.box(1.0, 2.0, 0.1, 'glassD', tx, 3 + i * 3.3, 1.45); B.box(1.6, 0.18, 0.2, 'trim', tx, 2.0, 1.5); }
    if (o.lamps) for (const lx of o.lamps) { B.box(0.5, 0.35, 0.3, 'lamp', lx, ho - 0.25, 0.55); }
    return o; }
  const furn = {   // furniture helpers in the current frame
    shelf(x, z, w, h, rows) { B.box(w, h, 0.4, 'woodD', x, h / 2, z); for (let i = 1; i <= rows; i++) B.box(w, 0.05, 0.5, 'woodL', x, i * h / (rows + 1), z + 0.05); } };

  /* ---------- street, ground, lamps, gate ---------- */
  function street() { B.frame(0, 0, 0, 0);
    const gnd = new T.Mesh(new T.PlaneGeometry(1000, 400), MAT.ground); gnd.rotation.x = -Math.PI / 2; gnd.position.set(150, -0.02, 0); g.add(gnd); MAT.ground.map.repeat.set(70, 28);
    const sr = new T.Mesh(new T.PlaneGeometry(400, 16), MAT.cobble); sr.rotation.x = -Math.PI / 2; sr.position.set(160, 0.01, 0); MAT.cobble.map.repeat.set(100, 4); MAT.cobble.polygonOffset = true; MAT.cobble.polygonOffsetFactor = -2; MAT.cobble.polygonOffsetUnits = -2; g.add(sr);
    for (const sz of [-1, 1]) B.box(400, 0.16, 1.2, 'lime', 160, 0.07, sz * 7.2, 4);       // kerbs
    for (let x = -4; x <= 340; x += 24) for (const sz of [-1, 1]) { B.cyl(0.07, 0.09, 4.2, 6, 'iron', x, 2.1, sz * 6.5); B.box(0.5, 0.4, 0.5, 'lamp', x, 4.3, sz * 6.5); B.box(0.62, 0.1, 0.62, 'iron', x, 4.55, sz * 6.5); }
    /* entrance gate arch */
    for (const sz of [-1, 1]) { B.box(2.2, 7, 2.2, 'brickR', -16, 3.5, sz * 8.4, 3); B.box(2.6, .4, 2.6, 'trim', -16, 7.1, sz * 8.4); rect(-17.1, sz * 8.4 - 1.1, -14.9, sz * 8.4 + 1.1); }
    B.box(2.2, 2.4, 19.4, 'brickR', -16, 8.3, 0, 3);
    board({label: 'METALWORK HERITAGE QUARTER', th: THEME.navy}, 12, 1.6, -14.78, 8.3, 0, 90, 1024);
    board({label: 'Sheffield  \u2192  Taunton  \u2192  Providence  \u2192  The West  \u2192  Shops & Outlets  \u2192  Raynham Brand', th: THEME.navy}, 12, 1.0, -17.22, 8.3, 0, -90, 1024);
    /* start plaza: overview + stops (boards face the spawn: normal -x) */
    stand({title: 'THE JOURNEY OF A PIECE OF METALWARE & JEWELRY', sub: 'Follow the street, one stop at a time', lines: [
      '## 1  SHEFFIELD, ENGLAND', '\u2022 Old Sheffield Plate (1743) and Britannia metal (about 1769).',
      '## 2  TAUNTON, MASSACHUSETTS', '\u2022 Reed & Barton and the Silver City: Britannia, pewter, silverplate and sterling.',
      '## 3  PROVIDENCE, RHODE ISLAND', '\u2022 The brass jewelry district: Findings \u2192 Solderers \u2192 Platers \u2192 Costume and Italian-chain importers.',
      '## 4  THE WEST', '\u2022 Workshops that set stones, shell and faux berries into the plated settings.',
      '## 5  GIFT SHOPS & FACTORY OUTLETS', '\u2022 The finished pieces reach shoppers around the world.',
      '## 6  RAYNHAM LUXURY BRAND', '\u2022 What it costs to make, and what each price tier earns.'], fs: 32}, 4.4, 3.4, 3, -4.8, -90, 1024);
    stand({title: 'ABOUT THE NAMES', lines: ['Sheffield and Taunton are real history, checked against museum and archive sources: Historic England, the V&A, the Winterthur Library, the National Register survey of the Reed & Barton complex and others.',
      'Every Providence, Western and retail company on this street is invented for the exhibit. No real suppliers, street addresses, phone numbers or prices appear here, and the Raynham brand figures are illustrative.'], fs: 34}, 3.4, 2.4, 8, 4.8, -90, 768);
    /* travel stand: one button per stop */
    B.box(.1, 3.7, 2.9, 'dark', -3.1, 1.85, 4.8); B.box(.14, .14, 3.0, 'goldT', -3.1, 3.72, 4.8); B.box(.1, .9, .1, 'trimD', -3.1, .45, 3.3); B.box(.1, .9, .1, 'trimD', -3.1, .45, 6.3);
    board({label: 'GO TO A STOP', th: THEME.navy}, 2.7, .55, -3.18, 3.35, 4.8, -90, 512);
    const lbl = {sheffield: '1  Sheffield: Plate & Britannia', taunton: '2  Taunton: Reed & Barton', providence: '3  Providence Jewelry District', western: '4  Western Stone-Setters', outlets: '5  Gift & Outlet Stores', flagship: '6  Raynham Profit Wall'};
    ORDER.slice(1).forEach((id, i) => button(rootEl, lbl[id], [-3.2, 2.85 - i * .36, 4.8], -90, '#FFD700', () => go(id), 2.55));
    button(rootEl, 'Return to Raynham', [-3.2, .62, 4.8], -90, '#9ffcff', () => ctx.leave({spot: 'raynham-junction'}), 2.55); }

  /* ---------- 1. SHEFFIELD ---------- */
  function sheffield() { const o = hall({fx: 29, fz: -8, ry: 0, w: 28, d: 16, h: 6.4, wall: 'brickD', roof: 'gable', rise: 3, chimney: 9, sign: 'SHEFFIELD  \u00B7  PLATE & BRITANNIA WORKS', sub: 'Sheffield, England', lamps: [-8, 8], pil: 'trim'});
    board({title: 'SHEFFIELD: WHERE PLATE & BRITANNIA WERE BORN', lines: ['## 1743  Old Sheffield Plate', '\u2022 Cutler Thomas Boulsover fuses a thin sheet of silver onto copper. The two metals can be hammered and worked as one.', '\u2022 From the 1750s, candlesticks, coffee pots and other fancy goods give middle-class buyers the look of silver for less.',
      '## 1773  Assay Offices', '\u2022 Sheffield and Birmingham are allowed to open their own Assay Offices.', '## 1840s  Electroplating', '\u2022 Elkington of Birmingham patents electroplating in 1840; John Harrison buys the first Sheffield licence in 1843. Fused plate is largely replaced.',
      'Source: Historic England, One Great Workshop.'], fs: 31}, 4.0, 3.1, -9.5, 4.4, -15.4, 0, 1024);
    board({title: 'BRITANNIA METAL: THE WHITE METAL THAT SPUN & STAMPED', lines: ['\u2022 About 1769, Sheffield metalworker James Vickers begins making "Vickers White Metal", later called Britannia metal.', '\u2022 A typical mix is about 92% tin, 6% antimony and 2% copper (sources give 92\u201397% tin). No lead.',
      '\u2022 Unlike cast pewter it could be rolled into sheet, then stamped, spun, pierced and engraved, using Sheffield\'s rolling mills and dies.', '\u2022 His first pieces were made under contract to Ebenezer Hancock and Richard Jessop.',
      '\u2022 From the 1840s it also served as the base for silver electroplate: the mark EPBM means Electro-Plated Britannia Metal.', 'Sources: V&A (James Vickers cream jug); the Pewter Society.'], fs: 30}, 4.0, 3.3, 0, 4.4, -15.4, 0, 1024);
    board({title: 'FROM SHEFFIELD TO TAUNTON', lines: ['In the 1820s, Britannia ware sold in America still came from England.', 'In 1824 Isaac Babbitt and William Crossman began making it in Taunton, Massachusetts instead of importing it. That workshop grew into Reed & Barton.', 'Next stop: Taunton, the Silver City.'], fs: 36}, 3.4, 2.6, 9.5, 4.4, -15.4, 0, 1024);
    /* Old Sheffield Plate cutaway: silver / copper / silver sandwich, enlarged */
    P.table(-8, -5, 2.6, 1.3, 'woodL'); B.push(-8, .94, -5, 0.3); B.box(.9, .05, .5, 'silver', 0, .025, 0); B.box(.9, .22, .5, 'copper', 0, .16, 0); B.box(.9, .05, .5, 'silver', 0, .295, 0); B.pop(); label('Old Sheffield Plate: silver | copper | silver (enlarged)', -8, 1.55, -5.7, 0, 2.4);
    B.push(-9.4, .94, -5, 0.4, 1.8); P.candlestick('silver'); B.pop(); B.push(-6.6, .94, -5, 0, 1.8); P.candlestick('silver'); B.pop();
    /* rolling mill (rollers turn) */
    B.push(0, 0, -5, 0); B.box(.4, 2.2, .5, 'iron', -1.1, 1.1, 0); B.box(.4, 2.2, .5, 'iron', 1.1, 1.1, 0); B.box(2.8, .3, .6, 'iron', 0, 2.3, 0); B.box(2.8, .3, .8, 'iron', 0, .15, 0); B.box(1.6, .06, 1.2, 'tin', 0, 1.12, 0.8); B.pop();
    const rollGeo = new T.CylinderGeometry(.34, .34, 1.8, 20); for (const ry2 of [1.0, 1.7]) { const r = new T.Mesh(rollGeo, MAT.iron); r.updateMatrix(); r.applyMatrix4(B.F.clone().multiply(B.M(0, ry2, -5, 0, 0, Math.PI / 2))); g.add(r); anim.push({m: r, ax: 'y', sp: ry2 > 1.3 ? 0.8 : -0.8, base: r.rotation.clone()}); }
    label('Rolling mill: sheet metal for stamping', 0, 2.9, -4.3, 0, 2.2);
    /* Britannia cases */
    P.vitrine(8, -5, 3.2, 1.1, 'velvetB', .6); const sets = [[-1.1, 'teapot'], [-.4, 'coffeepot'], [.3, 'creamer'], [1.0, 'sugar']]; for (const [dx, f] of sets) { B.push(8 + dx, .91, -5, 0.2, 2.1); P[f]('tin'); B.pop(); }
    label('Britannia metal tea set (enlarged)', 8, 1.9, -5.7, 0, 2.2);
    P.vitrine(11.5, -9.2, 3.0, 1.1, 'velvet', .6); for (const [dx, f] of [[-.9, 'tankard'], [-.2, 'pitcher'], [.5, 'candlestick'], [1.1, 'candlestick']]) { B.push(11.5 + dx, .91, -9.2, 0, 2.1); P[f]('pewter'); B.pop(); }
    label('Britannia & pewter: tankard, jug, candlesticks', 11.5, 1.95, -9.9, 0, 2.6);
    nextBtns('sheffield', 17.5, -6.2, 0); return o; }

  /* ---------- 2. TAUNTON: REED & BARTON ---------- */
  function taunton() { const o = hall({fx: 74, fz: 8, ry: Math.PI, w: 36, d: 18, h: 11, ho: 4.6, wall: 'brickO', roof: 'flat', tower: {x: 13.5, h: 17}, floors: [7.9, 9.9], sign: 'REED & BARTON', signW: 20, sub: 'Taunton, Massachusetts  \u00B7  The Silver City', lamps: [-10, 0, 10], pil: 'trim'});
    const bz = -17.4, by = 4.7, bw = 8.0, bh = 4.2, bx = [-13.4, -4.5, 4.4, 13.3];
    board({title: 'REED & BARTON  \u00B7  144 West Britannia Street, Taunton', th: THEME.slate, fs: 33, lines: [
      '## 1824  Babbitt & Crossman', '\u2022 Isaac Babbitt and William Crossman begin making Britannia ware in Taunton, among the first made in the United States.',
      '## 1830  Taunton Britannia Manufacturing Co.', '\u2022 Incorporated; a new brick mill goes up on the Mill River.',
      '## 1834\u20131840  Reed & Barton', '\u2022 After the firm fails (1834), former apprentices Henry G. Reed and Charles E. Barton take over. It becomes Leonard, Reed & Barton in 1837 and Reed & Barton in 1840.',
      '## 1848  Electroplating begins', '\u2022 Silverplate for the growing middle class.', '## 1888\u20131889', '\u2022 Incorporated 1888; first sterling flatware and serving ware in 1889.',
      '## 1928', '\u2022 Takes over Dominick & Haff, long noted for sterling silver.', '## 2015', '\u2022 After Chapter 11, the operating assets pass to Lenox, which keeps the Reed & Barton name. The Mill River complex (14 acres, 30+ buildings in the 1984 survey) is National Register-listed.']}, bw, bh, bx[0], by, bz, 0, 2048);
    board({title: 'WHAT REED & BARTON MADE', th: THEME.slate, fs: 38, lines: ['\u2022 Sterling silver flatware and dinnerware: forks, spoons, knives and place settings', '\u2022 Teapots, coffee pots, tea services and serving platters', '\u2022 Silver-plated hollowware and tableware',
      '\u2022 Britannia ware and "white metal" pieces, the fine pewter the firm began with', '\u2022 Bronze tablets and plaques', '\u2022 In World War II: surgical instruments, mess kits and other military metalwork', '## Workforce', '\u2022 Over 1,000 workers in its prime.']}, bw, bh, bx[1], by, bz, 0, 2048);
    board({title: 'WHAT IS IT MADE OF?  BASE METALS & PLATING', th: THEME.slate, fs: 34, lines: ['## Sterling silver', '\u2022 Solid silver, 92.5% pure.', '## Silverplate', '\u2022 A thin layer of silver electroplated over a cheaper base metal:',
      '\u2022 Britannia / white metal (tin, antimony, copper). A Reed & Barton teapot of about 1892 at the V&A is electroplated Britannia.', '\u2022 Nickel silver (copper, zinc, nickel, no silver): the finer base, it wears more gracefully.',
      '\u2022 Copper alloys such as brass (copper + zinc) and bronze (copper + tin) were also common plating bases across the trade; Taunton\'s Poole Silver Co. marked such wares EPCA (electroplated copper alloy). Reed & Barton also cast bronze tablets.',
      '## Pewter', '\u2022 A tin-based alloy. Britannia is a hard, fine grade of pewter.']}, bw, bh, bx[2], by, bz, 0, 2048);
    board({title: 'SILVER CITY: OTHER TAUNTON SILVERSMITHS', th: THEME.slate, fs: 38, lines: ['\u2022 At least 15 silver manufacturers worked in Taunton between 1873 and 1920 (William Hanna, History of Taunton).',
      '\u2022 Poole Silver Co.: founded about 1892\u201393 by George Poole and Edward Roche; silver-plated trays, pitchers and serving sets, a sterling division from 1946; bought by Towle in 1971.', '\u2022 F. B. Rogers Silver Co. and the Taunton Silver Co. were also local names.',
      '\u2022 Nickname: Taunton is "the Silver City".', 'Sources: Winterthur Library; National Register area survey; Cooper Hewitt; MFAH; JFK Library; Old Colony History Museum.']}, bw, bh, bx[3], by, bz, 0, 2048);
    /* cases, row 1 */
    const VZ = -12.4;
    P.vitrine(-13.2, VZ, 3.6, 1.3, 'velvet', .55); B.push(-13.2, .91, VZ, 0); P.plate('silver', .13); B.pop(); B.push(-13.2, .91, VZ, 0, 1.9); P.plate('silver', .13); B.pop();
    for (const [dx, dz, ry2] of [[-.95, -.2, 1.57], [-.78, .1, 1.57], [-.61, -.2, 1.57]]) P.fork('silver', -13.2 + dx, VZ + dz, ry2);
    for (const [dx, dz] of [[.62, -.15], [.8, .1]]) P.spoon('silver', -13.2 + dx, VZ + dz, 1.57); P.knife('silver', -13.2 + 1.0, VZ - .15, 1.57);
    label('Sterling flatware & dinnerware', -13.2, 1.95, VZ - .85, 0, 2.6);
    P.vitrine(-4.4, VZ, 4.2, 1.5, 'velvetB', .6); for (const [dx, f] of [[-1.5, 'teapot'], [-.75, 'coffeepot'], [0, 'creamer'], [.55, 'sugar']]) { B.push(-4.4 + dx, .91, VZ - .25, .2, 2.0); P[f]('silver'); B.pop(); }
    B.push(-4.4 + 1.4, .91, VZ + .25, 0, 1.6, 1); B.cyl(.26, .24, .02, 20, 'silver', 0, .01, 0); B.tor(.25, .007, 'silver', 0, .022, 0, Math.PI / 2, 0, 0, null, 1, 1, 1, 4, 20); B.pop();
    label('Sterling tea & coffee service with platter', -4.4, 1.95, VZ - .95, 0, 3);
    P.vitrine(4.4, VZ, 4.2, 1.5, 'velvetG', .6); for (const [dx, f] of [[-1.5, 'teapot'], [-.7, 'tureen'], [.2, 'pitcher'], [.95, 'coffeepot']]) { B.push(4.4 + dx, .91, VZ - .25, .2, 2.0); P[f]('silver'); B.pop(); }
    for (const [dx, bk, ty] of [[-.2, 'nickel', 'Nickel silver'], [.4, 'brass', 'Brass'], [1.0, 'tin', 'Britannia']]) { B.push(4.4 + dx, .91, VZ + .4, 0); B.box(.34, .07, .22, bk, 0, .035, 0); B.box(.34, .012, .22, 'silver', 0, .076, 0); B.pop(); }
    label('Silver-plated hollowware + plated base-metal slabs: nickel silver | brass | Britannia', 4.4, 1.95, VZ - .95, 0, 4);
    P.vitrine(13.2, VZ, 3.6, 1.3, 'velvet', .55); for (const [dx, f] of [[-1.15, 'tankard'], [-.5, 'candlestick'], [.15, 'candlestick'], [.8, 'caddy'], [1.3, 'creamer']]) { B.push(13.2 + dx, .91, VZ - .1, 0, 2.0); P[f]('pewter'); B.pop(); }
    B.push(13.2, .91, VZ + .35, 0, 1.6); P.plate('pewter', .13); B.pop();
    label('Pewter & Britannia ware', 13.2, 1.95, VZ - .85, 0, 2.6);
    /* row 2: base-metal bars + the big teapot */
    P.table(-13, -6.5, 4.2, 1.2, 'woodL'); const bars = [['tin', 'Britannia'], ['nickel', 'Nickel silver'], ['copper', 'Copper'], ['brass', 'Brass'], ['bronze', 'Bronze'], ['pewter', 'Pewter']];
    bars.forEach(([k, n], i) => { const bx2 = -13 + (i - 2.5) * .66; B.push(bx2, .94, -6.5, 0, 1.9); P.ingot(k, .12); B.pop(); label(n, bx2, 1.45, -6.9, 0, .78); });
    label('Base-metal sample bars', -13, 1.9, -7.2, 0, 2.2);
    B.push(0, 0, -7.5, 0); B.cyl(1.0, 1.15, .8, 12, 'lime', 0, .4, 0); B.cyl(.8, .8, .1, 12, 'trim', 0, .85, 0); B.pop(); B.push(0, .9, -7.5, 0, 6.5); P.teapot('silver'); B.pop();
    label('Reed & Barton: silver teapot (enlarged)', 0, 0.75, -6.3, 0, 2.2);
    P.table(12.5, -6.5, 4.4, 1.3, 'woodL'); B.push(12.5, .94, -6.5, 0); B.box(1.5, .08, .9, 'bronze', 0, .04, 0); B.box(1.5, 1.0, .06, 'bronze', 0, .6, -.1); B.pop();
    label('Cast bronze tablet blank (Reed & Barton made bronze tablets & plaques)', 12.5, 2.2, -7.0, 0, 3.6);
    for (const [dx, f, k] of [[-1.3, 'teapot', 'silver'], [-.5, 'coffeepot', 'silver'], [.5, 'tankard', 'pewter'], [1.3, 'tureen', 'silver']]) { B.push(12.5 + dx, .95, -6.4, .3, 1.8); P[f](k); B.pop(); }
    nextBtns('taunton', 53, 6.6, 180); return o; }

  /* ---------- 3. PROVIDENCE ---------- */
  const dispTray = (x, z, w, d, key) => { B.push(x, .95, z, 0); B.box(w, .04, d, 'trimD', 0, 0, 0); B.box(w - .08, .02, d - .08, key || 'velvetB', 0, .02, 0); B.pop(); };
  function providenceStreet() { B.frame(0, 0, 0, 0);
    for (const sz of [-1, 1]) { B.box(1.8, 7.4, 1.8, 'brickR', 100, 3.7, sz * 7.3, 3); B.box(2.2, .4, 2.2, 'trim', 100, 7.5, sz * 7.3); rect(99, sz * 7.3 - .9, 101, sz * 7.3 + .9); }
    B.box(1.8, 2.0, 16.4, 'brickR', 100, 8.4, 0, 3);
    board({label: 'PROVIDENCE JEWELRY DISTRICT', th: THEME.navy}, 12.4, 1.2, 99.08, 8.5, 0, -90, 1024); board({label: 'Illustrative street  \u00B7  every company is invented', th: THEME.navy}, 12.4, .8, 100.92, 8.5, 0, 90, 768);
    stand({title: 'PROVIDENCE JEWELRY DISTRICT (ILLUSTRATIVE)', lines: ['\u2022 1784: Seril Dodge is in business in Providence making watches, clocks and gold and silver jewelry.', '\u2022 1794: his nephew Nehemiah Dodge opens his own shop and pioneers rolled gold plate, the first "manufacturing jeweler".',
      '\u2022 By the late 1800s Providence is America\'s jewelry-making centre; in 1986 Rhode Island still made about 80% of U.S. costume jewelry.', '## Every company on this street is invented.', 'No real firms, addresses, phone numbers or prices appear. It shows how the real regional chain works:',
      '## Raw Brass Findings \u2192 Soldered Settings \u2192 Electroplated Finishes \u2192 Stone & Chain Assembly'], fs: 31}, 4.0, 3.2, 96, -5.0, -90, 1024);
    nextBtns('providence', 95.5, 5.2, -90); }
  function findings() { const o = hall({fx: 115, fz: -8, ry: 0, w: 22, d: 14, h: 7.2, wall: 'brickR', roof: 'flat', sign: 'FINDINGS MAKERS', sub: 'Narragansett Stamping & Findings  \u00B7  Seekonk Brass Findings Co.', lamps: [-6, 6]});
    board({title: 'FINDINGS MAKERS', sub: 'Narragansett Stamping & Findings  \u00B7  Seekonk Brass Findings Co.  (invented)', lines: ['Presses stamp sheet brass into the small parts that jewelry is built from:', '\u2022 settings and bezel cups', '\u2022 prongs', '\u2022 filigree and stampings', '\u2022 bails', '\u2022 ear wires and clasps', '## Output', 'Bright raw-brass findings, by the thousand, bound for the solderers.'], fs: 36}, 5.4, 4.0, 0, 4.7, -13.4, 0, 1536);
    for (const px of [-7, -3.5]) { B.push(px, 0, -9.5, 0); B.box(1.2, .3, .9, 'iron', 0, .15, 0); B.box(.3, 1.9, .3, 'iron', 0, 1.1, -.25); B.box(.9, .45, .7, 'iron', 0, 2.0, 0); B.cyl(.07, .07, .6, 8, 'tin', 0, 1.35, .05); B.box(.5, .1, .4, 'tin', 0, .33, .05); B.pop(); }
    label('Stamping presses', -5.25, 3.1, -9.5, 0, 2);
    P.table(4.5, -9, 5.6, 1.4, 'woodL'); dispTray(4.5, -9, 5.2, 1.2, 'velvet'); const items = [[-2.2, () => P.filigree('brass')], [-1.3, () => P.bail('brass')], [-.5, () => P.earwire('brass')], [.4, () => P.clasp('brass')], [1.3, () => P.prongs('brass')], [2.1, () => P.setting('brass', null, 1)]];
    items.forEach(([dx, f]) => { B.push(4.5 + dx, .97, -9, 0, 5.5); f(); B.pop(); }); label('Raw brass findings (enlarged)', 4.5, 1.7, -9.8, 0, 2.6);
    for (const [cx2, cz] of [[-7.5, -4.5], [-5.6, -4.5], [8.5, -4.5]]) P.crate(cx2, cz, 1.1, .8, .8, 0.1); label('Brass sheet & strip stock', -6.6, 1.6, -5.2, 0, 2);
    return o; }
  function solderers() { const o = hall({fx: 139, fz: -8, ry: 0, w: 22, d: 14, h: 7.2, wall: 'brickO', roof: 'flat', sign: 'SOLDERERS', sub: 'Olneyville Precision Soldering  \u00B7  Woonasquatucket Torch & Bench', lamps: [-6, 6]});
    board({title: 'SOLDERERS', sub: 'Olneyville Precision Soldering  \u00B7  Woonasquatucket Torch & Bench  (invented)', lines: ['Findings are fitted together in fixtures and silver-soldered with a small torch:', '\u2022 bail to pendant', '\u2022 prongs to a bezel', '\u2022 post to an earring', '## Output', 'A finished raw-brass setting, ready for the platers.'], fs: 36}, 5.4, 4.0, 0, 4.7, -13.4, 0, 1536);
    for (const px of [-7, -2.5]) { P.table(px, -9.5, 2.4, 1.2, 'woodL'); B.push(px, .94, -9.5, 0); B.box(1.3, .06, .8, 'firebrick', 0, .03, 0); B.cyl(.03, .03, .5, 8, 'iron', .5, .35, -.1, Math.PI / 2 - .3, 0, 0); B.cyl(.12, .12, .8, 10, 'awB', 1.0, .4, -.4); B.pop();
      const fl = new T.Mesh(new T.ConeGeometry(.04, .22, 6), MAT.flame); fl.updateMatrix(); fl.applyMatrix4(B.F.clone().multiply(B.M(px - .02, 1.12, -9.62, 0, 0, -Math.PI / 2 + .3))); g.add(fl); anim.push({m: fl, flame: true, base: fl.scale.clone()});
      B.push(px - .3, .98, -9.4, 0, 5); P.setting('brass', null, 1); B.pop(); label('Torch bench', px, 1.75, -10.2, 0, 1.4); }
    P.table(4.5, -9, 5.6, 1.4, 'woodL'); dispTray(4.5, -9, 5.2, 1.2, 'velvet');
    for (let i = 0; i < 5; i++) { B.push(3.0 - 0 + i * 1.0 - 0.5, .97, -9, 0, 5.5); P.setting('brass', null, 1); B.tor(.006, .0016, 'brass', 0, .0045, .0145, 0, 0, 0, null, 1, 1, 1, 4, 8); B.sph(.0018, 'silver', 0.0, .004, .0125, 1, 1, 1, 5); B.pop(); }
    label('Soldered raw-brass settings (silver-solder joints, enlarged)', 4.5, 1.7, -9.8, 0, 3.4); return o; }
  function platers() { const o = hall({fx: 163, fz: -8, ry: 0, w: 22, d: 14, h: 7.2, wall: 'brickR', roof: 'flat', sign: 'PLATERS', sub: 'Providence Bay Electroplating  \u00B7  Atwells Gold & Silver Plate', lamps: [-6, 6]});
    board({title: 'PLATERS', sub: 'Providence Bay Electroplating  \u00B7  Atwells Gold & Silver Plate  (invented)', lines: ['Settings hang on racks, or tumble in barrels, through cleaning and plating tanks. They come out in a finish:', '\u2022 gold-color', '\u2022 silver-color', '\u2022 rhodium', '\u2022 antique brass', '## Output', 'Finished plated settings, ready for stones and chain.'], fs: 36}, 5.4, 4.0, 0, 4.7, -13.4, 0, 1536);
    [['liqG', -8], ['liqS', -5.2], ['liqC', -2.4]].forEach(([lk, tx]) => { B.push(tx, 0, -9.5, 0); B.box(2.2, 1.0, 1.1, 'tank', 0, .5, 0); B.box(1.9, .02, .8, lk, 0, 1.0, 0); B.box(2.5, .05, .1, 'iron', 0, 1.25, -.35); B.box(2.5, .05, .1, 'iron', 0, 1.25, .35);
      for (let i = 0; i < 4; i++) { B.box(.03, .6, .03, 'brass', -.7 + i * .46, 1.0, 0); B.push(-.7 + i * .46, .88, 0, 0, 9); P.setting(lk === 'liqG' ? 'gold' : 'silver', null, 1); B.pop(); } B.pop(); });
    B.push(0.8, 0, -10, 0); B.box(1.0, 1.9, .8, 'iron', 0, .95, 0); B.cyl(.17, .17, .06, 14, 'tin', 0, 1.5, .42, Math.PI / 2, 0); B.box(.3, .12, .04, 'brass', 0, 1.0, .42); B.pop(); label('Rectifier', .8, 2.2, -9.5, 0, 1.2);
    label('Rack plating tanks: clean | gold | silver', -5.2, 1.9, -8.7, 0, 3.4);
    P.table(6.2, -8.5, 5.0, 1.4, 'woodL'); dispTray(6.2, -8.5, 4.6, 1.2, 'velvet'); [['gold', 'Gold-color'], ['silver', 'Silver-color'], ['rhodium', 'Rhodium'], ['antique', 'Antique brass']].forEach(([k, n], i) => { const fx2 = 6.2 - 1.6 + i * 1.07; B.push(fx2, .97, -8.5, 0, 8); P.setting(k, null, 1); B.pop(); label(n, fx2, 1.45, -9.2, 0, 1.0); });
    label('Four finishes (enlarged)', 6.2, 2.0, -9.4, 0, 2.2); return o; }
  function importersCostume() { const o = hall({fx: 115, fz: 8, ry: Math.PI, w: 22, d: 14, h: 7.2, wall: 'brickO', roof: 'flat', sign: 'COSTUME JEWELRY IMPORTERS', sub: 'Point Street Fashion Imports  \u00B7  Fox Point Costume & Stone', lamps: [-6, 6]});
    board({title: 'COSTUME JEWELRY IMPORTERS', sub: 'Point Street Fashion Imports  \u00B7  Fox Point Costume & Stone  (invented)', lines: ['They import what goes into the settings:', '\u2022 glass cabochons and stones', '\u2022 faux berries and beads', '\u2022 fashion jewelry components', '## Blueberry & cranberry jewelry', 'Faux blueberries and cranberries are set into plated bezels and prongs.'], fs: 36}, 5.4, 4.0, 0, 4.7, -13.4, 0, 1536);
    for (const [cx2, cz, w2, h2] of [[-8, -10, 1.3, 1.0], [-6.4, -10, 1.3, .9], [-7.2, -10, 1.2, .8, 1], [8, -10, 1.3, 1.0], [6.4, -10, 1.3, .9]]) P.crate(cx2, cz, w2, h2, .9, .15); label('Import crates', -7.2, 2.0, -10.9, 0, 1.6);
    P.table(1.0, -9, 11.0, 1.4, 'woodL'); dispTray(1.0, -9, 10.6, 1.2, 'velvetB');
    const row = [['turq', 'cab'], ['glassB', 'cab'], ['garnet', 'cab'], ['shell', 'cab'], ['berryB', 'berry'], ['berryR', 'berry']];
    row.forEach(([k, t2], i) => { for (let j = 0; j < 3; j++) { B.push(1.0 - 4.5 + i * 1.8 + (j - 1) * .4, .97, -9 + ((j % 2) - .5) * .4, 0, 6); if (t2 === 'berry') P.berry(k, 1); else B.sph(.0095, k, 0, .003, 0, 1, .55, 1, 10); B.pop(); } });
    label('Glass cabochons | shell | faux blueberries | faux cranberries (enlarged)', 1.0, 1.85, -9.9, 0, 5); return o; }
  function importersItalian() { const o = hall({fx: 139, fz: 8, ry: Math.PI, w: 22, d: 14, h: 7.2, wall: 'brickR', roof: 'flat', sign: 'ITALIAN CHAIN IMPORTERS', sub: 'Via Vicenza Chain Imports  \u00B7  Arezzo\u2013Providence Chain House', lamps: [-6, 6]});
    board({title: 'ITALIAN SILVER & GOLD CHAIN IMPORTERS', sub: 'Via Vicenza Chain Imports  \u00B7  Arezzo\u2013Providence Chain House  (invented)', lines: ['Sterling silver and karat-gold chain from Italy\'s chain-making towns of Vicenza and Arezzo arrives by the spool:', '\u2022 curb', '\u2022 box', '\u2022 rope', '\u2022 snake', '## Output', 'Chain for pendants, bracelets and necklaces.'], fs: 34}, 5.4, 4.0, 0, 4.7, -13.4, 0, 1536);
    P.table(1.0, -9, 11.0, 1.8, 'woodL'); dispTray(1.0, -9, 10.6, 1.6, 'velvet'); ['curb', 'box', 'rope', 'snake'].forEach((kind, i) => { for (const [mk, dz] of [['silver', -.4], ['gold', .4]]) { B.push(1.0 - 3.6 + i * 2.5 + (dz > 0 ? .25 : 0), .97, -9 + dz, 0, 6); P.chain(mk, kind, .3, 34); B.pop(); } label(kind[0].toUpperCase() + kind.slice(1), 1.0 - 3.6 + i * 2.5, 1.45, -10.2, 0, .9); });
    label('Sterling silver (top) and karat gold (bottom): chain styles, enlarged', 1.0, 1.9, -10.3, 0, 4.6);
    for (const [px, mk] of [[-8, 'silver'], [-6.2, 'gold'], [8, 'silver'], [6.3, 'gold']]) { P.table(px, -10, 1.2, 1.2, 'woodL'); B.push(px, .94, -10, 0, 8); P.spool('dark', mk); B.pop(); }
    return o; }
  function workflow() { const o = hall({fx: 171, fz: 8, ry: Math.PI, w: 38, d: 14, h: 7.2, wall: 'lime', roof: 'flat', pil: 'trimD', sign: 'FROM FINDINGS TO FINISHED JEWELRY', sub: 'Raw Brass Findings  \u2192  Soldered Settings  \u2192  Electroplated Finishes  \u2192  Stone & Chain Assembly', lamps: [-10, 0, 10]});
    const tabs = [['1  RAW BRASS FINDINGS', -13.5], ['2  SOLDERED SETTINGS', -4.5], ['3  ELECTROPLATED FINISHES', 4.5], ['4  STONE & CHAIN ASSEMBLY', 13.5]];
    tabs.forEach(([t2, x], i) => { P.table(x, -8.5, 4.6, 1.8, 'woodL'); dispTray(x, -8.5, 4.2, 1.6, 'velvet'); board({label: t2, th: THEME.navy}, 4.2, 1.0, x, 3.0, -12.8, 0, 768); if (i < 3) { B.box(1.4, .05, .3, 'goldT', x + 4.5, .1, -8.5); B.cone(.4, .6, 3, 'goldT', x + 5.4, .1, -8.5, Math.PI / 2, 0, -Math.PI / 2); } });
    for (let i = 0; i < 6; i++) { B.push(-13.5 - 1.7 + i * .7, .97, -8.5 + (i % 2) * .5 - .25, 0, 6); [P.filigree, P.bail, P.earwire, P.clasp, P.prongs, () => P.setting('brass', null, 1)][i]('brass'); B.pop(); }
    for (let i = 0; i < 4; i++) { B.push(-4.5 - 1.5 + i * 1.0, .97, -8.5, 0, 6); P.setting('brass', null, 1); B.tor(.006, .0016, 'brass', 0, .0045, .0145, 0, 0, 0, null, 1, 1, 1, 4, 8); B.pop(); }
    [['gold', 'goldT'], ['silver'], ['rhodium'], ['antique']].forEach(([k], i) => { B.push(4.5 - 1.5 + i * 1.0, .97, -8.5, 0, 6); P.setting(k, null, 1); B.pop(); });
    [['gold', 'turq'], ['silver', 'glassB'], ['rhodium', 'garnet'], ['gold', 'shell']].forEach(([k, s2], i) => { B.push(13.5 - 1.8 + i * .9, .97, -8.0, 0, 6); P.setting(k, s2, 1); B.pop(); });
    [['antique', 'berryB'], ['gold', 'berryR']].forEach(([k, s2], i) => { B.push(13.5 - .45 + i * .9, .97, -9.0, 0, 6); P.setting(k, null, 1); B.push(0, .004, 0, 0, 1); P.berry(s2, 1.0); B.pop(); B.pop(); });
    B.push(13.5 + 1.4, .97, -8.9, 0, 5); P.chain('silver', 'curb', .3, 30); B.pop();
    label('blueberry + cranberry jewelry', 13.5, 1.65, -9.5, 0, 2.4);
    board({title: 'ASSEMBLY: THE LAST STEP IN PROVIDENCE', th: THEME.slate, fs: 36, lines: ['\u2022 Raw brass findings are stamped.', '\u2022 Findings are silver-soldered into settings.', '\u2022 Settings are electroplated gold-color, silver-color, rhodium or antique brass.', '\u2022 Imported stones, faux berries and Italian chain are added.', 'Next: the plated settings travel west, where stone-setting workshops put the stones in.']}, 6.2, 3.4, -15, 4.7, -13.2, 0, 1024);
    return o; }

  /* ---------- 4. WESTERN STONE-SETTERS ---------- */
  const signPost = (text, x, z, w, th) => { label(text, x, 3.0, z, 0, w, th || THEME.adobe); B.push(x, 0, z, 0); for (const sx of [-1, 1]) B.box(.1, 3.0, .1, 'woodD', sx * (w / 2 - .15), 1.5, -.08); B.pop(); };
  const spinner = (geo, key, x, y, z, rz, sp) => { const m = new T.Mesh(geo, MAT[key]); m.updateMatrix(); m.applyMatrix4(B.F.clone().multiply(B.M(x, y, z, 0, 0, rz))); g.add(m); anim.push({m, sp}); };
  function western() { const o = hall({fx: 222, fz: -8, ry: 0, w: 36, d: 16, h: 6.8, ho: 4.4, wall: 'adobe', floor: 'floorS', roof: 'flat', pil: 'trimD', sign: 'WESTERN STONE-SETTERS', signTh: THEME.adobe, sub: 'Mesa Verde Stone & Setting  \u00B7  Canyon Rim Lapidary & Mounting  \u00B7  Red Mesa Cabochon & Setting', lamps: [-10, 0, 10]});
    B.box(35.4, .24, .12, 'turq', 0, 4.4, .06); for (let i = 0; i < 24; i++) B.cyl(.09, .09, 1.1, 8, 'woodD', -17 + i * 1.5, 6.5, .5, Math.PI / 2, 0);
    board({title: 'THE WESTERN STONE-SETTERS (ILLUSTRATIVE)', th: THEME.adobe, fs: 36, lines: ['Plated settings travel west by freight to small workshops in the American Southwest.', 'There, cabochons of turquoise, shell and glass, and faux berries, are cut, polished and set into bezels and prongs to make finished jewelry.', '## Every company here is invented.', 'No real workshops, addresses or prices are shown.']}, 5.2, 3.5, 0, 4.4, -15.4, 0, 1024);
    board({title: 'WHAT GOES INTO A SETTING', th: THEME.adobe, fs: 36, lines: ['\u2022 Turquoise cabochons', '\u2022 Shell', '\u2022 Glass stones', '\u2022 Faux blueberries and cranberries', '\u2022 Plated settings: gold-color, silver-color, rhodium, antique brass']}, 4.2, 3.0, -12.5, 4.4, -15.4, 0, 1024);
    board({title: 'HOW A STONE GETS SET', th: THEME.adobe, fs: 36, lines: ['1  Cut and polish the cabochon on lapidary wheels.', '2  Choose a plated setting of the right size.', '3  Seat the stone, then press the bezel over its edge or bend the prongs down onto it.', '4  Inspect, clean and box the finished piece.']}, 4.2, 3.0, 12.5, 4.4, -15.4, 0, 1024);
    [[-12, 'Mesa Verde Stone & Setting'], [0, 'Canyon Rim Lapidary & Mounting'], [12, 'Red Mesa Cabochon & Setting']].forEach(([bx, nm], i) => { signPost(nm, bx, -4.2, 3.9);
      P.table(bx, -9, 4.6, 1.5, 'woodL'); B.push(bx - 1.6, .94, -9, 0); B.box(1.0, .5, .7, 'iron', 0, .25, 0); B.box(.9, .06, .6, 'liqC', 0, .53, 0); B.pop();
      const wg = new T.CylinderGeometry(.2, .2, .06, 18); [-.25, .1, .45].forEach(dx => spinner(wg, 'tin', bx - 1.6 + dx, 1.42, -9, Math.PI / 2, 3 + i)); label('Lapidary wheels', bx - 1.6, 2.15, -9.3, 0, 1.6);
      dispTray(bx + 1.0, -9, 2.3, 1.2, 'velvetB'); ['turq', 'glassB', 'shell', 'garnet', 'turq'].forEach((k, j) => { B.push(bx + .1 + j * .45, .97, -9.3 + (j % 2) * .45, 0, 7); B.sph(.0095, k, 0, .003, 0, 1, .55, 1, 10); B.pop(); });
      P.table(bx, -12.6, 4.6, 1.2, 'woodL'); [['gold', 'turq'], ['silver', 'turq'], ['antique', 'shell'], ['rhodium', 'glassB']].forEach(([k, s2], j) => { B.push(bx - 1.5 + j * 1.0, .97, -12.6, 0, 7); P.setting(k, s2, 1); B.pop(); });
      label('Finished stone-set jewelry', bx, 1.55, -13.2, 0, 2.6); });
    nextBtns('western', 202, -6.6, 0); return o; }

  /* ---------- 5. GIFT SHOPS & FACTORY OUTLETS ---------- */
  const STORES = [
    ['NEW ENGLAND COASTAL GIFT SHOP', 'pewter, silver-plate & jewelry', 'awB', THEME.navy, ['tankard', 'caddy', 'candlestick', 'pendant', 'earrings', 'creamer']],
    ['SOUTHWEST DESERT GALLERY', 'turquoise & silver jewelry', 'awT', THEME.adobe, ['ringT', 'chain', 'earringsT', 'pendantT', 'ringS', 'chainS']],
    ['LONDON & SHEFFIELD SILVER OUTLET', 'silver-plate, teapots & cutlery', 'awR', THEME.navy, ['teapot', 'coffee', 'tureen', 'set', 'plate', 'pitcher']],
    ['TOKYO & KYOTO GIFT BOUTIQUE', 'jewelry & small gifts', 'awP', THEME.parch, ['earrings', 'pendant', 'chainS', 'sugar', 'earringsT', 'pendantT']],
    ['NORDIC FJORD GIFT HOUSE', 'pewter, silver & jewelry', 'awG', THEME.navy, ['candlestick', 'tankard', 'pendantB', 'chainR', 'caddy', 'plateP']],
    ['FACTORY DIRECT OUTLET', 'flatware, teapots, platters & jewelry', 'awY', THEME.parch, ['set', 'teapot', 'platter', 'pendant', 'tureen', 'earrings']]];
  function stock(kind, x, y, z) { B.push(x, y, z, 0); const S = 1.35;
    const sc = (f, s) => { B.push(0, 0, 0, 0, s); f(); B.pop(); };
    switch (kind) {
      case 'tankard': sc(() => P.tankard('pewter'), 1.5); break; case 'caddy': sc(() => P.caddy('pewter'), 1.6); break; case 'candlestick': sc(() => P.candlestick('pewter'), 1.5); break; case 'creamer': sc(() => P.creamer('pewter'), 1.7); break;
      case 'teapot': sc(() => P.teapot('silver'), 1.6); break; case 'coffee': sc(() => P.coffeepot('silver'), 1.5); break; case 'tureen': sc(() => P.tureen('silver'), 1.3); break; case 'pitcher': sc(() => P.pitcher('silver'), 1.6); break; case 'sugar': sc(() => P.sugar('silver'), 2.0); break;
      case 'plate': sc(() => P.plate('silver', .14), 1.5); break; case 'plateP': sc(() => P.plate('pewter', .14), 1.5); break;
      case 'platter': B.push(0, 0, 0, 0, 1, 1); B.add(new T.CylinderGeometry(.34, .32, .025, 20), 'silver', B.M(0, .012, 0, 0, 0, 0, 1, 1, .7)); B.pop(); break;
      case 'set': sc(() => { P.plate('silver', .13); P.fork('silver', -.2, 0, 0); P.knife('silver', .2, .02, 0); P.spoon('silver', .22, -.07, 0); }, 1.3); break;
      case 'earrings': sc(() => { B.push(-.05, 0, 0, 0); P.stud('gold', 'garnet'); B.pop(); B.push(.05, 0, 0, 0); P.stud('gold', 'garnet'); B.pop(); }, 9); break;
      case 'earringsT': sc(() => { B.push(-.05, 0, 0, 0); P.stud('silver', 'turq'); B.pop(); B.push(.05, 0, 0, 0); P.stud('silver', 'turq'); B.pop(); }, 9); break;
      case 'pendant': sc(() => { P.setting('gold', 'glassB', 1); }, 8); break; case 'pendantT': sc(() => P.setting('silver', 'turq', 1), 8); break; case 'pendantB': sc(() => P.setting('antique', 'glassB', 1), 8); break;
      case 'ringT': sc(() => P.setting('gold', 'turq', 1), 8); break; case 'ringS': sc(() => P.setting('rhodium', 'shell', 1), 8); break;
      case 'chain': sc(() => P.chain('gold', 'curb', .16, 20), 6); break; case 'chainS': sc(() => P.chain('silver', 'snake', .16, 20), 6); break; case 'chainR': sc(() => P.chain('silver', 'rope', .16, 22), 6); break; }
    B.pop(); }
  function outlets() { STORES.forEach(([nm, sub, aw, th, mix], i) => { const fx = 219 + i * 14.2;
      const o = hall({fx, fz: 8, ry: Math.PI, w: 13.4, d: 8, h: 6.0, ho: 3.8, wall: i % 2 ? 'brickO' : 'brickR', roof: 'flat', pil: 'trim', sign: nm, signTh: th, sub, lamps: [-4, 4], signW: 12.6});
      B.add(new T.BoxGeometry(13.8, .08, 2.0), aw, B.M(0, 3.9, 1.4, .32, 0, 0));
      for (let r = 0; r < 3; r++) { const y = 1.0 + r * .95; B.box(11.4, .05, .55, 'woodL', 0, y, -7.1); for (const sx of [-5.6, 0, 5.6]) B.box(.06, y, .5, 'woodD', sx, y / 2, -7.1); mix.forEach((k, j) => stock(k, -4.6 + j * 1.85, y + .03, -7.1)); }
      B.box(11.4, .05, .55, 'woodL', 0, 1.0 + 3 * .95, -7.1); P.table(0, -3.4, 3.0, 1.0, 'woodL'); mix.slice(0, 3).forEach((k, j) => stock(k, -.9 + j * .9, .95, -3.4));
      if (i === 5) { board({label: 'FACTORY DIRECT  \u00B7  SAVE ON SILVER & JEWELRY', th: THEME.navy}, 9, 1.0, 0, 5.5, -7.55, 0, 768); } });
    B.frame(0, 0, 0, 0);
    stand({title: 'GIFT SHOPS & FACTORY OUTLETS AROUND THE WORLD (ILLUSTRATIVE)', lines: ['The finished pieces reach shoppers through gift shops and factory outlets everywhere:', '\u2022 jewelry', '\u2022 silver and silver-plated flatware', '\u2022 teapots, coffee pots and platters', '\u2022 pewter and Britannia ware', '## All six stores are invented.', 'Names and displays are examples; no real retailers, prices or addresses.'], fs: 34}, 4.6, 3.1, 254, 5.0, 180, 1024);
    nextBtns('outlets', 214, 6.6, 180); }

  /* ---------- 6. RAYNHAM LUXURY BRAND: cost / distributor / wholesale / retail ---------- */
  const BRAND = [['Signature Stone-Set Earrings', 8], ['Plated Pendant + Italian Chain', 12], ['Pewter Tea Caddy', 22], ['Silver-Plated Reed-Style Teapot', 45], ['Sterling Place Setting', 65]];
  const TIERS = [['DISTRIBUTOR', 2.5, '#2b5aa8', '60% margin'], ['WHOLESALE', 5, '#7a3f8c', '80% margin'], ['RETAIL', 10, '#b5791a', '90% margin']];
  function drawAnalysis(per100) { return (x, W, H) => { const q = per100 ? 100 : 1, k = W / 2048, f = per100 ? fmt0 : fmt2, pad = 36 * k;
      x.fillStyle = '#0b141d'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d8b45a'; x.lineWidth = 8 * k; x.strokeRect(8 * k, 8 * k, W - 16 * k, H - 16 * k);
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#ffd36b'; let fs = 58 * k; const T1 = 'RAYNHAM LUXURY BRAND  \u00B7  ' + (per100 ? 'PER 100 UNITS' : 'PER ITEM'); do { x.font = 'bold ' + Math.round(fs) + 'px Georgia, serif'; fs *= .96; } while (x.measureText(T1).width > W - 2 * pad && fs > 10); x.fillText(T1, W / 2, 62 * k);
      x.font = 'italic ' + Math.round(30 * k) + 'px Georgia, serif'; x.fillStyle = '#9fd8c8'; x.fillText('Cost, Distributor, Wholesale & Retail price, and what Raynham earns at each tier (illustrative figures)', W / 2, 118 * k);
      const colItem = 560 * k, cw = (W - 2 * pad - colItem) / 7, cx = i => pad + colItem + cw * i, y0 = 150 * k;
      // group headers
      const hdr = (i, span, col, t1, t2) => { x.fillStyle = col; x.fillRect(cx(i) + 3 * k, y0, cw * span - 6 * k, 130 * k); x.fillStyle = '#fff'; x.font = 'bold ' + Math.round(34 * k) + 'px Georgia, serif'; x.fillText(t1, cx(i) + cw * span / 2, y0 + 40 * k); x.font = Math.round(28 * k) + 'px Georgia, serif'; x.fillText(t2, cx(i) + cw * span / 2, y0 + 92 * k); };
      hdr(0, 1, '#4a4f58', 'COST', '1\u00D7 cost'); TIERS.forEach(([n, m, col, mg], j) => hdr(1 + j * 2, 2, col, n + '  ' + m + '\u00D7', mg));
      x.fillStyle = '#d9d2bd'; x.font = 'bold ' + Math.round(26 * k) + 'px Georgia, serif'; x.fillText('to make', cx(0) + cw / 2, y0 + 150 * k); for (let j = 0; j < 3; j++) { x.fillText('price', cx(1 + j * 2) + cw / 2, y0 + 150 * k); x.fillStyle = '#7dffa0'; x.fillText('FP profit', cx(2 + j * 2) + cw / 2, y0 + 150 * k); x.fillStyle = '#d9d2bd'; }
      const rows = BRAND.map(([n, c]) => [n, c]).concat([['ALL FIVE \u00D7 ' + (per100 ? '100 each' : '1 each'), BRAND.reduce((a, b) => a + b[1], 0)]]);
      const ry0 = y0 + 185 * k, foot = 175 * k, rh = (H - ry0 - foot) / rows.length;
      rows.forEach(([n, c], r) => { const y = ry0 + r * rh, tot = r === rows.length - 1; x.fillStyle = tot ? '#2a2412' : r % 2 ? '#131f2b' : '#192836'; x.fillRect(pad, y, W - 2 * pad, rh - 4 * k); if (tot) { x.strokeStyle = '#d8b45a'; x.lineWidth = 3 * k; x.strokeRect(pad, y, W - 2 * pad, rh - 4 * k); }
        x.textAlign = 'left'; x.fillStyle = tot ? '#ffd36b' : '#f3ead2'; x.font = 'bold ' + Math.round(33 * k) + 'px Georgia, serif'; let nm = n; while (x.measureText(nm).width > colItem - 20 * k && nm.length > 4) nm = nm.slice(0, -1); x.fillText(nm, pad + 14 * k, y + rh / 2 - 2 * k);
        x.textAlign = 'center'; x.font = 'bold ' + Math.round(38 * k) + 'px Georgia, serif'; x.fillStyle = '#f3ead2'; x.fillText(f(c * q), cx(0) + cw / 2, y + rh / 2 - 2 * k);
        TIERS.forEach(([tn, m], j) => { x.fillStyle = '#ffffff'; x.fillText(f(c * m * q), cx(1 + j * 2) + cw / 2, y + rh / 2 - 2 * k); x.fillStyle = '#7dffa0'; x.fillText(f((c * m - c) * q), cx(2 + j * 2) + cw / 2, y + rh / 2 - 2 * k); }); });
      x.textAlign = 'left'; x.fillStyle = '#d9d2bd'; x.font = Math.round(25 * k) + 'px Georgia, serif'; const fy = H - foot + 22 * k;
      ['Cost (1\u00D7) = findings + soldering + plating + stone setting + luxury box.  Profit = price minus cost: distributor 1.5\u00D7 cost, wholesale 4\u00D7 cost, retail 9\u00D7 cost.',
       'Distributor buys at 2.5\u00D7 and resells to wholesale at 5\u00D7.  Stores buy at wholesale (5\u00D7) and mark up a standard 2\u00D7 keystone to a 10\u00D7 shelf price.  Raynham direct retail = 10\u00D7 cost.',
       'Illustrative Raynham brand figures only. They are not real supplier costs.'].forEach((t2, i) => x.fillText(t2, pad + 6 * k, fy + i * 38 * k)); }; }
  function flagship() { const o = hall({fx: 318, fz: 0, ry: -Math.PI / 2, w: 36, d: 16, h: 8.6, ho: 4.8, wall: 'lime', floor: 'floorS', roof: 'flat', pil: 'trim', sign: 'RAYNHAM', signTh: THEME.navy, sub: 'Luxury Brand Flagship  \u00B7  Cost & Profit Analysis', lamps: [-10, 0, 10]});
    B.box(35.4, .22, .12, 'goldT', 0, 4.8, .06);
    board({draw: drawAnalysis(false)}, 8.6, 4.4, -9.3, 4.55, -15.4, 0, 2048); board({draw: drawAnalysis(true)}, 8.6, 4.4, 9.3, 4.55, -15.4, 0, 2048);
    const items = [['Signature Stone-Set Earrings', 'earrings'], ['Plated Pendant + Italian Chain', 'pendant'], ['Pewter Tea Caddy', 'caddy'], ['Silver-Plated Reed-Style Teapot', 'teapot'], ['Sterling Place Setting', 'set']];
    items.forEach(([nm, kind], i) => { const px = -13 + i * 6.5, pz = -6.5; B.push(px, 0, pz, 0); B.box(1.5, 1.0, 1.1, 'lime', 0, .5, 0, 2); B.box(1.7, .12, 1.3, 'trim', 0, 1.06, 0); B.box(.9, .02, .7, 'velvetB', 0, 1.13, 0); B.pop();
      B.push(px, 1.14, pz, 0);
      if (kind === 'earrings') { B.push(-.18, 0, 0, 0, 14); P.stud('gold', 'garnet'); B.pop(); B.push(.18, 0, 0, 0, 14); P.stud('gold', 'garnet'); B.pop(); }
      else if (kind === 'pendant') { B.push(0, 0, 0, 0, 10); P.setting('gold', 'turq', 1); B.pop(); B.push(0, 0, .3, 0, 6); P.chain('silver', 'curb', .14, 20); B.pop(); }
      else if (kind === 'caddy') { B.push(0, 0, 0, .3, 3.2); P.caddy('pewter'); B.pop(); }
      else if (kind === 'teapot') { B.push(0, 0, 0, .3, 2.8); P.teapot('silver'); B.pop(); }
      else { B.push(0, 0, 0, 0, 2.6); P.plate('silver', .13); P.fork('silver', -.2, 0, 0); P.knife('silver', .2, .02, 0); P.spoon('silver', .22, -.07, 0); B.pop(); }
      B.push(.85, 0, .1, .3); B.box(.5, .22, .38, 'navy', 0, .11, 0); B.box(.52, .05, .4, 'goldT', 0, .22, 0); B.box(.08, .22, .4, 'goldT', 0, .11, 0); B.pop();   // luxury box
      B.pop(); const c0 = BRAND[i][1]; label(nm + '  \u00B7  cost ' + fmt2(c0), px, 2.0, pz, 0, 3.0, THEME.navy); });
    B.frame(0, 0, 0, 0);
    stand({title: 'JOURNEY COMPLETE', sub: 'Sheffield \u2192 Taunton \u2192 Providence \u2192 The West \u2192 Shops & Outlets \u2192 Raynham', lines: ['A brass stamping becomes a soldered setting, then a plated finish, then a stone-set piece of jewelry on a shop shelf, while silver, plate and pewter ware travel from Sheffield\'s mills to Taunton\'s Silver City and out to the world.', 'Thank you for walking the street.'], fs: 34}, 3.6, 2.9, 306, -4.9, -90, 1024);
    nextBtns('flagship', 306, 6.2, -90); button(rootEl, 'Return to Raynham', [306.2, 1.9, 6.2], -90, '#9ffcff', () => ctx.leave({spot: 'raynham-junction'}), 2.5); button(rootEl, 'Start over at the entrance', [306.2, 2.25, 6.2], -90, '#FFD700', () => go('entrance'), 2.5); return o; }

  /* ---------- lights, build, collisions, per-frame ---------- */
  g.add(new T.HemisphereLight(NIGHT ? 0x9db0d8 : 0xfff4e0, 0x7a6a50, NIGHT ? 0.62 : 1.05));
  const sun = new T.DirectionalLight(NIGHT ? 0x9fb4e8 : 0xfff0d8, NIGHT ? 0.32 : 1.25); sun.position.set(60, 90, 40); g.add(sun);
  street(); sheffield(); taunton(); providenceStreet(); findings(); solderers(); platers(); importersCostume(); importersItalian(); workflow(); western(); outlets(); flagship();
  B.flush();
  st.rects = rects;
  const world = {x0: -34, x1: 372, z0: -70, z1: 70};
  st.blocked = (x, z) => { if (x < world.x0 || x > world.x1 || z < world.z0 || z > world.z1) return true; for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return true; } return false; };
  let tt = 0; animate(rootEl, dt => { tt += dt; for (const a of anim) { if (a.flame) { const s = 1 + Math.sin(tt * 23 + a.m.id) * .18 + Math.sin(tt * 41) * .08; a.m.scale.set(a.base.x, a.base.y * s, a.base.z); } else a.m.rotateY(a.sp * dt); } });
  let tris = 0, meshes = 0; g.traverse(o => { if (o.isMesh && o.geometry) { meshes++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } });
  st.stats = {tris: Math.round(tris), meshes, boards: boardMats.length, rects: rects.length};
}

let cur = null;
const ROOM = {
  env: {background: NIGHT ? 0x151b2a : 0xcdd8e3, fog: [NIGHT ? 0x151b2a : 0xcdd8e3, 220, 1100], far: 4000},
  spawn: {x: -8, y: 0, z: 0, yaw: -90},
  ground: () => 0,
  blocked: (x, z) => !!(cur && cur.blocked && cur.blocked(x, z)),
  mount(sceneEl, rootEl, ctx) { const st = cur = {}; const g = new T.Group(); g.name = 'metalwork-quarter'; rootEl.object3D.add(g); const t0 = performance.now();
    buildQuarter(g, rootEl, ctx, st); st.stats.ms = Math.round(performance.now() - t0);
    window.FP_METAL = {go: id => st.go(id), tp: (x, y, z, yaw) => ctx.teleport(x, y, z, yaw), stations: ROOM_STATIONS, stats: st.stats, blocked: st.blocked};
    try { console.log('METALWORK built ' + JSON.stringify(st.stats)); } catch (e) {}
    const want = (ctx.opts && ctx.opts.station) || window.FP_METAL_NEXT; window.FP_METAL_NEXT = null;
    if (want && want !== 'entrance' && ROOM_STATIONS[want]) { const f = () => st.go(want); setTimeout(f, 700); setTimeout(f, 2200); }
    setTimeout(() => { try { ctx.toast('Metalwork Heritage Quarter: follow the street from Sheffield to the Raynham brand'); } catch (e) {} }, 900); },
  unmount() { cur = null; delete window.FP_METAL; }
};
window.FP_ROOMS.register(window.FP_ROOMS.pending || 'metalwork', ROOM);
export default ROOM;
