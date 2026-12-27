// Great Lakes cities kit (Chicago + Detroit rooms, Dec 2 2026). Shared, all-ages helpers on top of ./common.js:
//   towers()  - many skyscrapers merged into ONE mesh with a shared window texture (uv in metres, per-tower tint)
//   sign()    - canvas-text plane (opaque or transparent), mural() - colourful street-art wall panel (clean words only)
//   car()     - stylized low-poly cars into a kit (Model T, Mustang, Corvette, Cadillac, Bel Air, EV, plain body/chassis)
//   dancer()  - friendly figure with arms up (for clubs and crowds), crowd() - InstancedMesh copies of one figure that bob
//   Beat      - procedural Web Audio beat ('house' = Chicago four-on-the-floor, 'boombap' = Detroit hip-hop), instrumental only
//   hud2d()   - small 2D button bar for desktop / phone (hidden in the headset), removed with the room
import {kit, person} from './common.js?v=1';
export {kit, person};

export function canvasTex(T, w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// window texture: 4 x 4 cells, 16 m square tile (cell = 4 m), wall colour at the uv (0,0) corner so roofs read as wall
export function windowTex(T, o) { o = o || {}; return canvasTex(T, 256, 256, (g, w, h) => { const r = rng(o.seed || 5); g.fillStyle = o.wall || '#8d939a'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const lit = r() < (o.lit || 0.12); g.fillStyle = lit ? '#f7e7b5' : (r() < 0.5 ? (o.glass || '#3a5068') : (o.glass2 || '#4b6680'));
    g.fillRect(i * 64 + 8, j * 64 + 10, 48, 42); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(i * 64 + 8, j * 64 + 10, 48, 6); } }); }
export function repeatTex(t) { t.wrapS = t.wrapT = 1000; return t; }   // RepeatWrapping

// towers: list of {x, z, w, d, h, tint, y0}; returns one Mesh (MeshLambert map + vertex colours)
export function towers(T, list, tex) {
  const P = [], N = [], U = [], C = [], col = new T.Color();
  for (const b of list) { const g = new T.BoxGeometry(b.w, b.h, b.d).toNonIndexed(); const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv.array; col.set(b.tint == null ? 0xffffff : b.tint);
    for (let f = 0; f < 6; f++) for (let v = 0; v < 6; v++) { const i = f * 6 + v; let u = uv[i * 2], vv = uv[i * 2 + 1];
      if (f < 2) { u *= b.d / 16; vv *= b.h / 16; } else if (f < 4) { u = 0.01; vv = 0.01; } else { u *= b.w / 16; vv *= b.h / 16; }
      P.push(p[i * 3] + b.x, p[i * 3 + 1] + b.h / 2 + (b.y0 || 0), p[i * 3 + 2] + b.z); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); U.push(u, vv); C.push(col.r, col.g, col.b); }
    g.dispose(); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  repeatTex(tex); return new T.Mesh(geo, new T.MeshLambertMaterial({map: tex, vertexColors: true}));
}

// sign: lines of text on a canvas plane. o: {w (m), px, pxh, bg, fg, title, font, align, edge, transparent, fs, glow}
export function sign(T, g, lines, o) { o = o || {}; const W = o.px || 1024, H = o.pxh || 256;
  const tex = canvasTex(T, W, H, (x, w, h) => { if (o.bg !== 'none') { x.fillStyle = o.bg || '#13202a'; x.fillRect(0, 0, w, h); }
    if (o.edge) { x.strokeStyle = o.edge; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); }
    const n = lines.length, fs = o.fs || Math.min(h / (n * 1.25), 150); x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => { const big = i === 0; x.font = (big ? 'bold ' : '') + Math.round(big ? fs : fs * 0.62) + 'px ' + (o.font || 'Arial, sans-serif');
      const y = n === 1 ? h / 2 : h * (0.5 + (i - (n - 1) / 2) * (1 / (n + 0.4)));
      if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = 24; }
      x.fillStyle = big ? (o.title || o.fg || '#ffd76a') : (o.fg || '#ffffff'); x.fillText(l, o.align === 'left' ? 40 : w / 2, y, w - 60); x.shadowBlur = 0; }); });
  const w = o.w || 6, h = w * H / W, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, transparent: !!o.transparent, side: o.double === false ? T.FrontSide : T.DoubleSide, fog: o.fog !== false, toneMapped: false, depthWrite: !o.transparent}));
  if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]); m.rotation.y = (o.ry || 0) * Math.PI / 180; g.add(m); return m;
}
// info board: title + wrapped paragraph (Georgia), with a post
export function board(T, g, title, text, o) { o = o || {}; const W = 1024, H = o.pxh || 720;
  const tex = canvasTex(T, W, H, (x, w, h) => { x.fillStyle = o.bg || '#10222c'; x.fillRect(0, 0, w, h); x.strokeStyle = o.edge || '#e7c35a'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12);
    x.fillStyle = o.title || '#ffd76a'; x.font = 'bold 54px Georgia, serif'; x.textAlign = 'left'; x.fillText(title, 44, 86, w - 88);
    x.fillStyle = '#f5efe0'; x.font = '31px Georgia, serif'; let y = 150, line = ''; for (const wd of String(text).split(' ')) { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w - 88 && line) { x.fillText(line, 44, y); y += 42; line = wd; } else line = t; } x.fillText(line, 44, y); });
  const w = o.w || 3, h = w * H / W, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, side: T.DoubleSide, toneMapped: false}));
  m.position.set(o.p[0], o.p[1], o.p[2]); m.rotation.y = (o.ry || 0) * Math.PI / 180; g.add(m);
  const post = new T.Mesh(new T.BoxGeometry(0.1, Math.max(0.1, o.p[1] - h / 2), 0.1), new T.MeshLambertMaterial({color: 0x2b2b30})); post.position.set(0, -h / 2 - (o.p[1] - h / 2) / 2, -0.04); m.add(post); return m; }

// mural: bold bubble letters with outline + spray dots + stars / notes (all-ages)
export function mural(T, g, words, o) { o = o || {}; const W = 1024, H = o.pxh || 512, r = rng(o.seed || 3), pal = o.pal || ['#ff3d7f', '#ffd23f', '#3bceac', '#4d9de0', '#ee6c4d', '#a06cd5'];
  const tex = canvasTex(T, W, H, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, o.bg1 || '#1c2541'); gr.addColorStop(1, o.bg2 || '#3a506b'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { x.fillStyle = pal[(r() * pal.length) | 0] + '55'; const s = 1 + r() * 5; x.beginPath(); x.arc(r() * w, r() * h, s, 0, 7); x.fill(); }
    for (let i = 0; i < 9; i++) { x.fillStyle = pal[i % pal.length]; star(x, r() * w, r() * h, 10 + r() * 22); }
    for (let i = 0; i < 5; i++) { x.fillStyle = '#ffffffcc'; note(x, r() * w, 30 + r() * (h - 60), 14 + r() * 10); }
    const n = words.length; words.forEach((t, i) => { const fs = Math.min((o.fs || 150) * (i ? 0.55 : 1), (w - 60) / (t.length * 0.62)); x.font = '900 ' + fs + 'px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const y = h * (n === 1 ? 0.5 : 0.38 + i * (0.5 / Math.max(1, n - 1))); x.lineJoin = 'round'; x.lineWidth = fs * 0.2; x.strokeStyle = '#111'; x.strokeText(t, w / 2 + 6, y + 6); x.strokeText(t, w / 2, y);
      const lg = x.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); lg.addColorStop(0, pal[(i * 2) % pal.length]); lg.addColorStop(1, pal[(i * 2 + 1) % pal.length]); x.fillStyle = lg; x.fillText(t, w / 2, y);
      x.lineWidth = fs * 0.05; x.strokeStyle = '#ffffff'; x.strokeText(t, w / 2, y); }); });
  const w = o.w || 10, h = w * H / W, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({map: tex, side: T.DoubleSide})); m.position.set(o.p[0], o.p[1], o.p[2]); m.rotation.y = (o.ry || 0) * Math.PI / 180; g.add(m); return m; }
function star(x, cx, cy, R) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * 0.45 : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function note(x, cx, cy, s) { x.beginPath(); x.ellipse(cx, cy, s * 0.6, s * 0.45, -0.4, 0, 7); x.fill(); x.fillRect(cx + s * 0.45, cy - s * 2.2, s * 0.18, s * 2.2); x.fillRect(cx + s * 0.45, cy - s * 2.2, s * 0.9, s * 0.35); }

// car into kit K at frame f (car faces +x, length ~4.6 m). o: {style, color, trim}
export function car(K, f, o) { o = o || {}; const c = o.color == null ? 0xc8102e : o.color, chrome = 0xd8dde2, glass = 0x324a5e, tyre = 0x1b1b1e, st = o.style || 'body';
  const wheel = (x, z, r, w) => { K.cyl(r, r, w || 0.28, tyre, [x, r, z], 12, [90, 0, 0], f); K.cyl(r * 0.55, r * 0.55, (w || 0.28) + 0.02, o.hub || chrome, [x, r, z], 8, [90, 0, 0], f); };
  if (st === 'modelT') { K.box(3.1, 0.18, 1.3, 0x222222, [0, 0.62, 0], null, f); K.box(1.0, 0.75, 1.0, c, [0.95, 1.05, 0], null, f); K.box(0.12, 0.8, 0.95, 0xb08d3a, [1.5, 1.05, 0], null, f);   // hood + brass radiator
    K.box(1.5, 0.7, 1.3, c, [-0.35, 1.05, 0], null, f); K.box(1.6, 0.08, 1.35, c, [-0.35, 2.15, 0], null, f); for (const [x, z] of [[0.4, 0.6], [0.4, -0.6], [-1.1, 0.6], [-1.1, -0.6]]) K.box(0.06, 0.8, 0.06, c, [x, 1.72, z], null, f);
    K.box(0.06, 0.55, 1.1, glass, [0.45, 1.65, 0], null, f); for (const [x, z] of [[1.15, 0.72], [1.15, -0.72], [-1.05, 0.72], [-1.05, -0.72]]) wheel(x, z, 0.42, 0.12);
    K.box(0.8, 0.06, 0.25, 0x111111, [1.05, 0.72, 0.72], null, f); K.box(0.8, 0.06, 0.25, 0x111111, [1.05, 0.72, -0.72], null, f); K.sph(0.11, 0xf5e6b0, [1.55, 1.25, 0.42], null, 6, null, f); K.sph(0.11, 0xf5e6b0, [1.55, 1.25, -0.42], null, 6, null, f); return; }
  const L = st === 'cadillac' ? 5.6 : st === 'ev' ? 4.8 : st === 'corvette' ? 4.3 : 4.6, Wd = st === 'cadillac' ? 2.0 : 1.8, low = st === 'corvette' ? 0.85 : 1;
  K.box(L, 0.55 * low, Wd, c, [0, 0.45, 0], null, f);   // lower body
  if (st === 'ev') { K.box(L * 0.92, 0.75, Wd * 0.96, c, [-0.05, 0.95, 0], null, f); K.box(L * 0.6, 0.5, Wd * 0.86, glass, [-0.25, 1.55, 0], null, f); K.box(0.05, 0.06, Wd * 0.9, 0x7ff6ff, [L / 2 + 0.01, 0.95, 0], null, f); K.box(0.05, 0.06, Wd * 0.9, 0xff3355, [-L / 2 - 0.01, 1.0, 0], null, f); }
  else if (st === 'mustang') { K.box(L * 0.42, 0.5, Wd * 0.88, glass, [-0.35, 1.0, 0], null, f); K.box(L * 0.3, 0.06, Wd * 0.88, c, [-0.45, 1.26, 0], null, f); K.box(L, 0.08, 0.32, 0xffffff, [0, 0.74, 0.3], null, f); K.box(L, 0.08, 0.32, 0xffffff, [0, 0.74, -0.3], null, f); K.box(0.06, 0.25, Wd * 0.7, 0x222222, [L / 2 + 0.01, 0.5, 0], null, f); }
  else if (st === 'corvette') { K.sph(1, c, [0.2, 0.62, 0], [L * 0.52, 0.32, Wd * 0.5], 12, null, f); K.sph(0.55, glass, [-0.45, 0.88, 0], [1.1, 0.5, 1.4], 10, null, f); K.box(1.2, 0.3, 0.06, o.trim || 0xc8102e, [-0.2, 0.55, Wd / 2 + 0.02], null, f); K.box(1.2, 0.3, 0.06, o.trim || 0xc8102e, [-0.2, 0.55, -Wd / 2 - 0.02], null, f); }
  else { K.box(L * 0.45, 0.48, Wd * 0.86, glass, [-0.3, 0.97, 0], null, f); K.box(L * 0.47, 0.07, Wd * 0.88, o.roof || c, [-0.3, 1.24, 0], null, f);
    if (st === 'cadillac' || st === 'belair') { const fh = st === 'cadillac' ? 0.75 : 0.35; for (const z of [Wd / 2 - 0.12, -Wd / 2 + 0.12]) { K.cone(0.16, fh * 1.6, c, [-L / 2 + 0.4, 0.75 + fh * 0.3, z], 4, [0, 0, 70], f); K.sph(0.08, 0xff2a2a, [-L / 2 - 0.02, 0.8 + fh * 0.25, z], null, 6, null, f); } }
    if (st === 'belair') K.box(L * 0.7, 0.12, Wd + 0.02, o.trim || 0xf4f1e6, [-0.2, 0.5, 0], null, f); }
  K.box(0.12, 0.14, Wd + 0.06, chrome, [L / 2, 0.3, 0], null, f); K.box(0.12, 0.14, Wd + 0.06, chrome, [-L / 2, 0.3, 0], null, f);   // bumpers
  K.sph(0.12, 0xfff4cc, [L / 2 + 0.01, 0.6, Wd / 2 - 0.3], null, 6, null, f); K.sph(0.12, 0xfff4cc, [L / 2 + 0.01, 0.6, -Wd / 2 + 0.3], null, 6, null, f);
  const wx = L / 2 - 0.85; for (const [x, z] of [[wx, Wd / 2], [wx, -Wd / 2], [-wx, Wd / 2], [-wx, -Wd / 2]]) wheel(x, z, st === 'ev' ? 0.42 : 0.36);
}

// friendly figure with arms up (dancing) or down; o as person() in common.js + {up: true}
export function dancer(K, f, o) { const s = (o.h || 1.68) / 1.68; person(K, f, Object.assign({}, o, {noLeftArm: !!o.up, noRightArm: !!o.up}));
  if (o.up) { const ax = (o.male ? 0.25 : 0.21) * s; K.cyl(0.045 * s, 0.04 * s, 0.6 * s, o.skin, [ax + 0.13 * s, 1.66 * s, 0], 6, [0, 0, 155], f); K.cyl(0.045 * s, 0.04 * s, 0.6 * s, o.skin, [-ax - 0.13 * s, 1.66 * s, 0], 6, [0, 0, -155], f); }
  if (o.headphones) { K.box(0.3 * s, 0.04 * s, 0.05 * s, 0x222222, [0, 1.76 * s, 0], null, f); K.cyl(0.05 * s, 0.05 * s, 0.05 * s, 0x222222, [0.13 * s, 1.6 * s, 0], 8, [0, 0, 90], f); K.cyl(0.05 * s, 0.05 * s, 0.05 * s, 0x222222, [-0.13 * s, 1.6 * s, 0], 8, [0, 0, 90], f); }
  if (o.cap) { K.cyl(0.13 * s, 0.13 * s, 0.07 * s, o.cap, [0, 1.73 * s, 0], 10, null, f); K.box(0.16 * s, 0.02 * s, 0.14 * s, o.cap, [0, 1.71 * s, 0.13 * s], null, f); }
  if (o.tophat) { K.cyl(0.11 * s, 0.11 * s, 0.22 * s, 0x1a1a1a, [0, 1.84 * s, 0], 10, null, f); K.cyl(0.18 * s, 0.18 * s, 0.02 * s, 0x1a1a1a, [0, 1.73 * s, 0], 10, null, f); }
  if (o.bonnet) K.sph(0.15 * s, o.bonnet, [0, 1.68 * s, -0.02 * s], [1, 0.8, 1.05], 8, null, f);
}
// crowd: one figure geometry, n placements [{x, z, ry, ph, amp}] -> InstancedMesh; returns {mesh, tick(t, beat)}
export function crowd(T, g, build, spots, o) { o = o || {}; const K = kit(T); build(K, K.frame(0, 0, 0, 0)); const base = K.build({jitter: 0.06}); const m = new T.InstancedMesh(base.geometry, base.material, spots.length); g.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1);
  const set = (t, beat) => { spots.forEach((s, i) => { const k = beat == null ? Math.sin(t * (o.speed || 4) + s.ph) : beat; const b = Math.abs(k) * (s.amp == null ? (o.amp || 0.12) : s.amp);
    E.set(0, (s.ry || 0) + (o.sway ? Math.sin(t * 1.3 + s.ph) * o.sway : 0), (o.lean ? Math.sin(t * (o.speed || 4) * 0.5 + s.ph) * o.lean : 0)); Q.setFromEuler(E); P.set(s.x, (s.y || 0) + b, s.z); M.compose(P, Q, S); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; };
  set(0, 0); m.frustumCulled = false; return {mesh: m, tick: set}; }

/* ---------------- Web Audio beats (instrumental, all ages) ---------------- */
const STYLES = {
  house: {bpm: 124, swing: 0, kick: [0, 4, 8, 12], clap: [4, 12], hat: [2, 6, 10, 14], chh: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], stab: [3, 6, 10, 14],
    bass: [[2, 0], [6, 0], [10, 0], [11, 12], [14, 0]], chords: [[57, 60, 64, 67], [62, 65, 69, 72], [53, 57, 60, 64], [55, 59, 62, 67]], wave: 'sawtooth', cut: 1500, bassOct: -24},
  boombap: {bpm: 90, swing: 0.16, kick: [0, 7, 10], clap: [], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], chh: [], stab: [0, 8],
    bass: [[0, 0], [7, 0], [10, 3]], chords: [[60, 63, 67, 70], [56, 60, 63, 67], [58, 62, 65, 68], [55, 58, 62, 65]], wave: 'triangle', cut: 2200, bassOct: -24, keys: true, crackle: true}
};
export class Beat {
  constructor(style) { this.s = STYLES[style] || STYLES.house; this.ac = null; this.on = false; this.timer = 0; this.level = 0.55; this.step = 0; this.bar = 0; this.t0 = 0; }
  ensure() { if (!this.ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; const ac = this.ac = new AC();
      this.out = ac.createGain(); this.out.gain.value = 0; const comp = ac.createDynamicsCompressor(); this.out.connect(comp); comp.connect(ac.destination);
      const n = ac.sampleRate, b = this.noise = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return true; }
  get spb() { return 60 / this.s.bpm / 4; }
  start() { if (!this.ensure()) return false; this.on = true; const ac = this.ac; this.out.gain.cancelScheduledValues(ac.currentTime); this.out.gain.setTargetAtTime(this.level, ac.currentTime, 0.3);
    if (!this.timer) { this.step = 0; this.bar = 0; this.next = ac.currentTime + 0.1; this.t0 = this.next; this.timer = setInterval(() => this.sched(), 25); } return true; }
  stop() { this.on = false; if (!this.ac) return; const ac = this.ac; this.out.gain.setTargetAtTime(0, ac.currentTime, 0.15); clearInterval(this.timer); this.timer = 0; }
  toggle() { if (this.on) this.stop(); else this.start(); return this.on; }
  setLevel(v) { this.level = v; if (this.ac && this.on) this.out.gain.setTargetAtTime(v, this.ac.currentTime, 0.25); }
  beat() { if (!this.ac || !this.on) return null; const t = (this.ac.currentTime - this.t0) / (this.spb * 4); return t < 0 ? 0 : t; }   // beats since start (float)
  dispose() { this.stop(); if (this.ac) { try { this.ac.close(); } catch (e) {} this.ac = null; } }
  sched() { const ac = this.ac; if (!ac) return; while (this.next < ac.currentTime + 0.14) { const st = this.step, sw = (st % 2) ? this.s.swing * this.spb : 0; this.play(st, this.next + sw); this.next += this.spb; this.step = (st + 1) % 16; if (!this.step) this.bar = (this.bar + 1) % 4; } }
  env(t, a, d, peak) { const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(this.out); return g; }
  nz(t, dur, type, freq, q, peak, a) { const s = this.ac.createBufferSource(); s.buffer = this.noise; const f = this.ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; s.connect(f); f.connect(this.env(t, a || 0.002, dur, peak)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
  tone(t, freq, dur, type, peak, cut, a, det) { const o = this.ac.createOscillator(); o.type = type; o.frequency.value = freq; if (det) o.detune.value = det; let n = o;
    if (cut) { const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur); o.connect(f); n = f; }
    n.connect(this.env(t, a || 0.005, dur, peak)); o.start(t); o.stop(t + dur + 0.05); }
  play(st, t) { const s = this.s, ac = this.ac, mtof = m => 440 * Math.pow(2, (m - 69) / 12), ch = s.chords[this.bar];
    if (s.kick.includes(st)) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.13); o.connect(this.env(t, 0.002, 0.36, 0.95)); o.start(t); o.stop(t + 0.42); }
    if (s.snare && s.snare.includes(st)) { this.nz(t, 0.2, 'bandpass', 1900, 0.8, 0.5); this.tone(t, 185, 0.09, 'triangle', 0.25); }
    if (s.clap.includes(st)) for (let k = 0; k < 3; k++) this.nz(t + k * 0.011, k === 2 ? 0.16 : 0.03, 'bandpass', 1250, 1.2, 0.42);
    if (s.hat.includes(st)) this.nz(t, s.chh.length ? 0.2 : 0.05, 'highpass', 7600, 0.7, s.chh.length ? 0.17 : 0.2);
    else if (s.chh.includes(st)) this.nz(t, 0.03, 'highpass', 8800, 0.7, 0.07);
    for (const [bs, off] of s.bass) if (bs === st) this.tone(t, mtof(ch[0] + s.bassOct + off), s.keys ? 0.42 : 0.2, s.keys ? 'sine' : 'sawtooth', s.keys ? 0.45 : 0.3, s.keys ? 0 : 520);
    if (s.stab.includes(st)) for (const m of ch) { if (s.keys) { this.tone(t, mtof(m), 1.4, 'sine', 0.07, 0, 0.01); this.tone(t, mtof(m + 12), 0.9, 'triangle', 0.025, 2400, 0.01); }
      else { this.tone(t, mtof(m), 0.26, s.wave, 0.06, s.cut, 0.004, -7); this.tone(t, mtof(m), 0.26, s.wave, 0.06, s.cut, 0.004, 7); } }
    if (s.crackle && st % 4 === 0) this.nz(t, 0.5, 'highpass', 3000, 0.5, 0.012, 0.05);
  }
}

// 2D HUD (desktop / phone): buttons [[label, fn, colour]]; hidden in the headset
export function hud2d(id, title, items) { let d = document.getElementById(id); if (d) d.remove(); d = document.createElement('div'); d.id = id;
  d.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:30;display:flex;flex-wrap:wrap;gap:6px;max-width:min(96vw,760px);font:13px system-ui,sans-serif;align-items:center;background:rgba(10,16,24,0.72);padding:6px 8px;border-radius:10px';
  const t = document.createElement('b'); t.textContent = title; t.style.cssText = 'color:#ffe28a;margin-right:4px'; d.appendChild(t);
  const btns = {}; for (const [label, fn, col, key] of items) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'border:0;border-radius:7px;padding:6px 9px;cursor:pointer;font:inherit;background:' + (col || '#e8eef5') + ';color:#111';
    b.addEventListener('click', e => { e.stopPropagation(); fn(b); }); d.appendChild(b); if (key) btns[key] = b; }
  document.body.appendChild(d); const sc = document.querySelector('a-scene'); const vis = () => { d.style.display = sc && sc.is && sc.is('vr-mode') ? 'none' : 'flex'; };
  if (sc) { sc.addEventListener('enter-vr', vis); sc.addEventListener('exit-vr', vis); } vis();
  return {el: d, btns, remove() { if (sc) { sc.removeEventListener('enter-vr', vis); sc.removeEventListener('exit-vr', vis); } d.remove(); }}; }

// one-shot reflection probe (Cloud Gate, chrome): renders the scene once into a cube map; safe in XR (xr disabled for the capture)
export function probe(T, sceneEl, worldPos, size) { try { const rt = new T.WebGLCubeRenderTarget(size || 256, {generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}); rt.texture.colorSpace = T.SRGBColorSpace;
    const cam = new T.CubeCamera(1, 4000, rt); cam.position.copy(worldPos); const r = sceneEl.renderer, xr = r.xr.enabled; r.xr.enabled = false; sceneEl.object3D.add(cam); cam.update(r, sceneEl.object3D); sceneEl.object3D.remove(cam); r.xr.enabled = xr; return rt; }
  catch (e) { console.warn('glkit probe', e); return null; } }

// beam between two points (box t x len x t) into kit K
export function beam(T, K, a, b, t, color) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); const g = new T.BoxGeometry(t, L, t);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new T.Vector3(1, 1, 1))); K.add(g, color); }
export function tree(K, x, z, s, c) { s = s || 1; K.cyl(0.18 * s, 0.25 * s, 2.4 * s, 0x5a4030, [x, 1.2 * s, z], 6); K.sph(1.7 * s, c || 0x4f7f3a, [x, 3.6 * s, z], [1, 1.15, 1], 7); }
export function lamp(K, x, z, h, c) { K.cyl(0.07, 0.1, h || 4, 0x2c3a2f, [x, (h || 4) / 2, z], 6); K.sph(0.28, c || 0xfff1c4, [x, (h || 4) + 0.15, z], null, 6); }
// pediment (triangular prism): centre x,y(base),z; w = base width, h = height, d = depth; face: 'x' -> triangle faces +-x, else +-z
export function pediment(T, K, x, y, z, w, h, d, face, color) { K.add(new T.CylinderGeometry(1, 1, d, 3), color, [x, y + h / 3, z], face === 'x' ? [-90, 90, 0] : [-90, 0, 0], [w / 1.732, 1, h / 1.5]); }
// AABB walls / solids
export function solids() { const L = []; return {add(x0, z0, x1, z1) { L.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); },
  hit(x, z, pad) { pad = pad || 0.25; for (const b of L) if (x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad) return true; return false; }, list: L}; }
// travel post: buttons stacked beside a spot. spot {x, z, yaw}; items [[label, fn, colour]]
export function post(btn, rootEl, s, items, o) { o = o || {}; const th = s.yaw * Math.PI / 180, fx = -Math.sin(th), fz = -Math.cos(th), rx = Math.cos(th), rz = -Math.sin(th);
  const d = o.d || 4.6, side = o.side == null ? 3.9 : o.side, x = s.x + fx * d + rx * side, z = s.z + fz * d + rz * side, y0 = o.y || 2.3, ry = s.yaw - (o.turn == null ? 38 : o.turn);
  return items.map(([label, fn, col], i) => btn(rootEl, label, [x, y0 - i * 0.3, z], ry, col, fn, o.w || 1.4)); }
// base-anchored box on a kit: K.b(w, h, d, colour, [x, yBottom, z], rot)
export function bk(K) { K.b = (w, h, d, c, p, r) => K.box(w, h, d, c, [p[0], p[1] + h / 2, p[2]], r); return K; }
