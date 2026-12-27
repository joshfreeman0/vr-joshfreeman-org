// Detroit room (Dec 2 2026: "Detroit build out the rap music scene of Eminem and 8 mile. As well as the auto industry. Gm and ford").
// One FP_ROOMS guest room ('detroit'), all ages, mounted inside the Raynham page (same WebXR session, no page change):
//   river  - Detroit Riverfront: GM Renaissance Center's glass cylinder towers, Hart Plaza's ring fountain, the Spirit of Detroit,
//            Woodward Avenue, the downtown skyline, the Ambassador Bridge and Windsor, Canada across the river
//   8mile  - 8 Mile Road hip-hop lot: the 8 MILE RD street sign, a brick St. Andrew's Hall / The Shelter facade, a battle-rap stage with
//            spotlight + mic stand, DJ turntables, speaker stacks, a head-nodding crowd, clean street-art murals celebrating Detroit
//            hip-hop and Eminem, and a procedural instrumental boom-bap beat (toggle)
//   auto   - Motor City: the GM Pavilion (Corvette, Cadillac, Bel Air and an EV on turning turntables + an EV battery pack display) and
//            the Ford Heritage Plant with a working moving assembly line (chassis -> body -> paint -> done), Model T + Mustang out front
import {kit, person, canvasTex, rng, windowTex, towers, sign, board, mural, car, dancer, crowd, Beat, hud2d, beam, tree, lamp, solids, post, bk} from './glkit.js?v=1';
import {button, animate, skyAndLight} from './common.js?v=1';

let T = null, CTX = null, ROOT = null, SC = null, G = null, HUD = null, BEAT = null, TICKS = [], musicOn = true, SOL = null, near = 99;
export const SPOTS = {
  river: {x: -72, z: 103, yaw: -66, label: 'Riverfront & Renaissance Center'}, rencen: {x: 40, z: 102, yaw: -50, label: 'Renaissance Center (GM)'}, spirit: {x: 0, z: 40, yaw: 0, label: 'Spirit of Detroit'},
  '8mile': {x: -119, z: -298, yaw: 0, label: '8 Mile hip-hop stage'}, auto: {x: 128, z: -302, yaw: 180, label: 'Motor City: GM & Ford'},
  gm: {x: 86, z: -280, yaw: 180, label: 'GM Pavilion'}, ford: {x: 200, z: -272, yaw: 180, label: 'Ford assembly line'}
};
const ALIAS = {detroit: 'river', riverfront: 'river', river: 'river', renaissancecenter: 'rencen', spiritofdetroit: 'spirit', mile: '8mile', eightmile: '8mile', hiphop: '8mile', rap: '8mile', shelter: '8mile', eminem: '8mile',
  motorcity: 'auto', autos: 'auto', cars: 'auto', gmford: 'auto', generalmotors: 'gm', fordplant: 'ford', assemblyline: 'ford'};
export function spotFor(k) { k = String(k || 'river').toLowerCase().replace(/^detroit-?/, '').replace(/[^a-z0-9]/g, '') || 'river'; k = SPOTS[k] ? k : (ALIAS[k] || ALIAS[k.replace(/[0-9]/g, '')] || 'river'); return Object.assign({name: k}, SPOTS[k]); }
const ENV = {background: 0xc6d6e6, fog: [0xcbd8e4, 380, 1600], far: 6000};
function reassert() { if (!SC || !window.W3D) return; const s3 = SC.object3D; if (W3D.root) W3D.root.visible = false; W3D.spaceView = true; s3.background = new T.Color(ENV.background); s3.fog = new T.Fog(ENV.fog[0], ENV.fog[1], ENV.fog[2]); s3.environment = null;
  if (window.JFVR) { JFVR.fly = false; JFVR.flyRadius = 1e7; JFVR.flyMaxY = 1e5; } if (SC.camera && SC.camera.far < ENV.far) { SC.camera.far = ENV.far; SC.camera.updateProjectionMatrix(); } }
export function go(name) { if (!CTX) return; if (name === 'earth' || name === 'home') return CTX.leave({}); if (name === 'chicago') { const W = window.W3D; if (W && W.greatLakes) W.greatLakes.go('chicago'); return; }
  const s = spotFor(name); reassert(); CTX.teleport(s.x, 0, s.z, s.yaw); level(); if (CTX.toast) CTX.toast('Detroit: ' + s.label); }
function level() { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && SC && !SC.is('vr-mode')) lc.pitchObject.rotation.x = 0.04; }
const musicBtns = []; function labelMusic() { const t = 'Hip-hop beat: ' + (musicOn ? 'ON' : 'OFF'); musicBtns.forEach(b => { const x = b.querySelector && b.querySelector('a-text'); if (x) x.setAttribute('value', t); else b.textContent = t; }); }
function music(on) { musicOn = on == null ? !musicOn : !!on; if (!musicOn && BEAT) BEAT.stop(); if (musicOn && BEAT && near < 1) BEAT.start(); labelMusic(); return musicOn; }

function build() {
  const K = bk(kit(T)), A = bk(kit(T)); SOL = solids(); const r = rng(1701);
  skyAndLight(T, G, 0x5a92d0, 0xdce7f0, 0xa59f8e, [-200, 300, 220], 1.3); const fill = new T.DirectionalLight(0xe8eeff, 0.55); fill.position.set(220, 140, -160); G.add(fill);
  K.b(1600, 0.2, 1100, 0x8c9470, [0, -0.2, -330]); K.b(700, 0.05, 420, 0xb2ada2, [-20, -0.02, -120]);   // ground + downtown paving
  K.b(16, 0.06, 560, 0x45474b, [0, 0, -190]); K.b(900, 0.06, 14, 0x45474b, [0, 0, -280]); K.b(900, 0.06, 12, 0x45474b, [0, 0, 70]); K.b(900, 0.06, 10, 0x45474b, [0, 0, -130]);   // Woodward, 8 Mile, Jefferson, a cross street
  sign(T, G, ['WOODWARD AVE'], {w: 3.2, px: 512, pxh: 96, bg: '#1d6a3a', title: '#ffffff', p: [9.5, 3.4, 12], ry: -90}); K.cyl(0.06, 0.06, 3.6, 0x777777, [9.6, 1.8, 12], 6);
  // the river, the riverwalk, Windsor across, the Ambassador Bridge
  const river = new T.Mesh(new T.PlaneGeometry(2600, 460), new T.MeshPhongMaterial({color: 0x2f6a8f, shininess: 90, specular: 0x9fc4e0})); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.05, 340); G.add(river); SOL.add(-1300, 112, 1300, 570);
  K.b(2600, 0.5, 4, 0xc9c2b2, [0, 0, 110]); for (let x = -300; x <= 300; x += 3) K.b(0.08, 1.1, 0.08, 0x30343a, [x, 0.5, 111.6]); K.b(600, 0.08, 0.1, 0x30343a, [0, 1.55, 111.6]);
  K.b(2600, 1, 400, 0x7d8f62, [0, -0.6, 770]); const WL = []; for (let i = 0; i < 46; i++) WL.push({x: -600 + r() * 1200, z: 600 + r() * 160, w: 14 + r() * 20, d: 14 + r() * 20, h: 8 + r() * 40, tint: [0xffffff, 0xe9dccb, 0xd0d8e0][(r() * 3) | 0]});
  sign(T, G, ['WINDSOR, CANADA'], {w: 40, px: 1024, pxh: 120, bg: 'none', transparent: true, title: '#ffffff', glow: '#0b2a4a', p: [60, 34, 585]});
  const BX = -470, Bg = 0x3f6b5a; for (const z of [180, 500]) { for (const x of [BX - 9, BX + 9]) K.b(4, 118, 4, Bg, [x, 0, z]); K.b(22, 3, 4, Bg, [BX, 96, z]); K.b(22, 3, 4, Bg, [BX, 60, z]); }
  K.b(16, 2, 700, 0x5a5a5e, [BX, 46, 340]);
  for (const x of [BX - 9, BX + 9]) { let p0 = null; for (let i = 0; i <= 16; i++) { const z = 180 + i * 20, y = 118 - 70 * (1 - Math.pow((z - 340) / 160, 2)); const p = [x, y, z]; if (p0) beam(T, K, p0, p, 0.7, Bg); p0 = p; if (i % 2 === 0) beam(T, K, [x, y, z], [x, 47, z], 0.15, 0x6f8f80); } }
  // Renaissance Center: central cylinder + four corner towers + two short towers, podium, GM signs
  const glass = canvasTex(T, 64, 256, (g, w, h) => { g.fillStyle = '#22324a'; g.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) { g.fillStyle = j % 2 ? '#3f5a78' : '#2b4260'; g.fillRect(0, j * 8, w, 5); } g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, 8, h); });
  glass.wrapS = glass.wrapT = T.RepeatWrapping; glass.repeat.set(10, 28); const gm = new T.MeshPhongMaterial({map: glass, shininess: 80, specular: 0x8aa8c8});
  const RX = 90, RZ = 55; const cylT = (x, z, rr, h) => { const m = new T.Mesh(new T.CylinderGeometry(rr, rr, h, 28), gm); m.position.set(x, h / 2, z); G.add(m); SOL.add(x - rr, z - rr, x + rr, z + rr); return m; };
  cylT(RX, RZ, 18, 222); for (const [dx, dz] of [[-34, -24], [34, -24], [-34, 24], [34, 24]]) cylT(RX + dx, RZ + dz, 12, 128); cylT(RX + 72, RZ - 20, 9, 82); cylT(RX + 72, RZ + 14, 9, 82);
  K.b(110, 20, 70, 0x2a3546, [RX, 0, RZ]); SOL.add(RX - 55, RZ - 35, RX + 55, RZ + 35); K.cyl(19, 19, 6, 0x1c2636, [RX, 225, RZ], 28);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; gmLogo(G, [RX + Math.sin(a) * 18.6, 206, RZ + Math.cos(a) * 18.6], a * 180 / Math.PI, 14); }
  sign(T, G, ['GM RENAISSANCE CENTER'], {w: 22, px: 1024, pxh: 110, bg: '#0d2a5a', title: '#ffffff', p: [RX, 22.5, RZ + 35.6]});
  // downtown skyline: one merged mesh (Guardian Building orange, Penobscot, One Detroit Center-style glass)
  const TL = WL.slice(); for (let gx = -320; gx <= 320; gx += 34) for (let gz = -40; gz >= -230; gz -= 32) { if (Math.abs(gx) < 26 || (gx > 30 && gx < 200 && gz > -60)) continue; if (gx > 40 && gx < 290 && gz < -180) continue; if (gx < -60 && gx > -190 && gz < -200) continue; if (gx > 50 && gx < 150) continue;
    TL.push({x: gx + r() * 6, z: gz + r() * 6, w: 18 + r() * 10, d: 18 + r() * 10, h: gz < -110 ? 14 + r() * 26 : 25 + r() * (Math.abs(gx) < 160 ? 120 : 50), tint: [0xffffff, 0xe6d6c0, 0xcdd6de, 0xd4b896][(r() * 4) | 0]}); }
  TL.push({x: -58, z: -70, w: 26, d: 26, h: 150, tint: 0xe07a3a}); TL.push({x: -58, z: -70, w: 12, d: 12, h: 30, y0: 150, tint: 0xe07a3a}); TL.push({x: -96, z: -64, w: 30, d: 30, h: 170, tint: 0xd8c8b0});
  G.add(towers(T, TL, windowTex(T, {seed: 9, wall: '#9a9590'}))); for (const b of TL) if (b.z < 560) SOL.add(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2);
  // Hart Plaza: ring fountain on two legs
  K.b(60, 0.08, 40, 0xd6d0c4, [-30, 0, 70]); K.cyl(10, 10, 0.6, 0xbab4a8, [-40, 0.3, 60], 24);
  const fr = new T.Mesh(new T.TorusGeometry(8, 0.7, 10, 40), new T.MeshPhongMaterial({color: 0xc8ccd0, shininess: 120, specular: 0xffffff})); fr.position.set(-40, 9.2, 60); fr.rotation.x = Math.PI / 2; G.add(fr);
  beam(T, K, [-46, 0.6, 60], [-41.5, 9.2, 54.5], 0.8, 0xc8ccd0); beam(T, K, [-34, 0.6, 60], [-38.5, 9.2, 65.5], 0.8, 0xc8ccd0); SOL.add(-50, 50, -30, 70);
  // Spirit of Detroit (verdigris figure, gilded sphere + family) before a marble wall
  const V = 0x3f8f7a, Gd = 0xd9a93a, ST = [0, 20];
  K.b(16, 7, 1.2, 0xe6e1d6, [ST[0], 0, ST[1] - 3]); K.b(7, 2, 4, 0xcfc8ba, [ST[0], 0, ST[1]]); SOL.add(-8, 16, 8, 23);
  K.b(3.2, 1.6, 2.2, V, [0, 2, 20]); K.cyl(1.0, 1.25, 2.6, V, [0, 4.6, 19.8], 10); K.sph(0.62, V, [0, 6.4, 19.9], null, 10); for (const x of [-0.7, 0.7]) { K.b(0.7, 0.6, 2, V, [x, 2.6, 21.2]); K.b(0.65, 2.2, 0.7, V, [x, 2, 22.2]); }
  beam(T, K, [-1.05, 5.4, 19.8], [-2.2, 6.6, 20.6], 0.42, V); K.sph(0.75, Gd, [-2.4, 7.2, 20.8], null, 12); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; beam(T, K, [-2.4, 7.2, 20.8], [-2.4 + Math.cos(a) * 1.5, 7.2 + Math.sin(a) * 1.5, 20.8], 0.08, Gd); }
  beam(T, K, [1.05, 5.4, 19.8], [1.9, 4.8, 20.8], 0.42, V); K.cyl(0.22, 0.28, 1.2, V, [1.9, 5.3, 20.9], 8); K.sph(0.2, V, [1.9, 6.05, 20.9], null, 8); K.cyl(0.14, 0.18, 0.7, V, [2.3, 5.15, 20.9], 8); K.sph(0.13, V, [2.3, 5.6, 20.9], null, 8);
  sign(T, G, ['THE SPIRIT OF DETROIT'], {w: 6, px: 1024, pxh: 120, bg: '#e6e1d6', title: '#2a4a40', font: 'Georgia, serif', p: [0, 1.4, 22.05]});
  for (let i = 0; i < 10; i++) if (i !== 5) tree(K, -110 + i * 14, 86, 0.9); for (let i = 0; i < 14; i++) lamp(K, -120 + i * 16, 104, 4.5);
  board(T, G, 'Detroit, Michigan - the Motor City', "Welcome to Detroit on the Detroit River - Canada (Windsor) is just across the water, and the Ambassador Bridge connects the two countries. The glass towers of the Renaissance Center are General Motors' longtime home. The Spirit of Detroit holds a golden sphere for God and a family for people. Head up Woodward Avenue to 8 Mile for Detroit hip-hop, or visit the GM Pavilion and the Ford assembly line in the Motor City district.", {p: [-70.1, 1.7, 99.5], w: 2.6, ry: -27});
  build8Mile(K, r); buildAuto(K, A, r);
  G.add(K.build({jitter: 0.04})); G.add(A.build({jitter: 0.02}));
  crowd(T, G, (k, f) => person(k, f, {skin: 0x8d5a3b, hair: 0x15100c, hairStyle: 'short', top: 0x1f56a8, bottom: 0x2b2b38, male: true}), [{x: -20, z: 88, ry: 1.2}, {x: 10, z: 98, ry: 4}, {x: -64, z: 100, ry: 1.6}, {x: 30, z: 84, ry: 3.6}], {amp: 0});
  crowd(T, G, (k, f) => person(k, f, {skin: 0xf0c8a0, hair: 0x6a3a1a, hairStyle: 'pony', top: 0xc8102e, bottom: 0x3a3a52}), [{x: -24, z: 92, ry: 2}, {x: 6, z: 80, ry: 0.3}, {x: -70, z: 96, ry: 4.4}, {x: -5, z: 44, ry: 3}], {amp: 0});
}
function gmLogo(g, p, ry, w) { const m = sign(T, g, [''], {w, px: 256, pxh: 256, bg: 'none', transparent: true, p, ry}); const c = m.material.map.image.getContext('2d'); c.clearRect(0, 0, 256, 256);
  const gr = c.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#3d9bff'); gr.addColorStop(1, '#0a3d9a'); c.fillStyle = gr; c.beginPath(); c.roundRect ? c.roundRect(14, 14, 228, 228, 40) : c.rect(14, 14, 228, 228); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 120px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GM', 128, 120); c.fillRect(140, 182, 70, 12); m.material.map.needsUpdate = true; return m; }

/* ---------------- 8 Mile hip-hop lot ---------------- */
const LOT = {x0: -140, x1: -98, z0: -332, z1: -287};
function build8Mile(K, r) {
  const Br = 0x8a4030, {x0, x1, z0, z1} = LOT;
  K.b(70, 16, 26, Br, [-119, 0, -345]); SOL.add(-154, -358, -84, -332); K.b(72, 1.2, 28, 0x6a3020, [-119, 16, -345]);
  for (let i = 0; i < 7; i++) K.b(2.6, 3.2, 0.3, 0x2a3440, [-146 + i * 9, 10, -331.9]);
  sign(T, G, ["ST. ANDREW'S HALL"], {w: 16, px: 1024, pxh: 120, bg: '#1a1410', title: '#ffd76a', font: 'Georgia, serif', p: [-119, 14.4, -331.7]});
  K.b(3.6, 3.4, 0.4, 0x15100e, [-145, 0, -331.9]); sign(T, G, ['THE SHELTER'], {w: 4.6, px: 512, pxh: 110, bg: '#111', title: '#ff3d3d', glow: '#ff3d3d', p: [-145, 4.1, -331.6]});
  for (const x of [x0, x1]) { K.b(0.8, 6, z1 - z0 + 2, 0x9a4a36, [x, 0, (z0 + z1) / 2]); SOL.add(x - 0.5, z0, x + 0.5, z1); }
  K.b(x1 - x0, 0.06, z1 - z0, 0x3a3b3e, [(x0 + x1) / 2, 0.01, (z0 + z1) / 2]);
  // stage, truss, speakers, mic, DJ
  K.b(26, 1.2, 8, 0x141418, [-119, 0, -328]); SOL.add(-132.2, -332, -105.8, -323.8); K.b(26, 0.12, 0.2, 0xffd23f, [-119, 1.2, -324.1]);
  for (const x of [-131, -107]) K.b(0.4, 8, 0.4, 0x8a8f96, [x, 1.2, -325]); K.b(24.4, 0.5, 0.5, 0x8a8f96, [-119, 9, -325]);
  for (const x of [-129.5, -108.5]) { K.b(2.2, 3.4, 1.8, 0x111114, [x, 1.2, -329]); for (const y of [2.2, 3.8]) K.cyl(0.7, 0.7, 0.06, 0x3a3a44, [x, y, -328.07], 14, [90, 0, 0]); }
  K.cyl(0.03, 0.03, 1.5, 0x9a9ea3, [-119, 1.95, -325.6], 6); K.cyl(0.25, 0.3, 0.05, 0x222222, [-119, 1.22, -325.6], 10); K.sph(0.06, 0x333333, [-119, 2.75, -325.55], [1, 1.4, 1], 6);
  K.b(3, 1.0, 1.2, 0x2a2a30, [-112, 1.2, -327]); K.b(3.1, 0.06, 1.3, 0x9aa0a8, [-112, 2.2, -327]);
  const turn = []; for (const x of [-113, -111]) { const m = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.04, 24), new T.MeshLambertMaterial({color: 0x121212})); m.position.set(x, 2.27, -327); G.add(m); const lb = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.05, 12), new T.MeshBasicMaterial({color: x < -112 ? 0xffd23f : 0x3bceac})); m.add(lb); turn.push(m); }
  const PAL = [0xffd23f, 0xff3d7f, 0x3bceac, 0x4d9de0];
  const spot = new T.Mesh(new T.ConeGeometry(1.6, 7.6, 20, 1, true).translate(0, -3.8, 0), new T.MeshBasicMaterial({color: 0xfff3c8, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false}));
  spot.position.set(-119, 8.9, -325.4); G.add(spot); const side = []; for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.ConeGeometry(1.2, 7.6, 16, 1, true).translate(0, -3.8, 0), new T.MeshBasicMaterial({color: PAL[i], transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false})); m.position.set(-129 + i * 6.6 + (i > 1 ? 1.4 : 0), 8.9, -325); G.add(m); side.push(m); }
  TICKS.push((dt, t, b) => { turn.forEach(m => m.rotation.y += dt * 3.5); side.forEach((m, i) => { m.rotation.z = Math.sin(b * Math.PI / 4 + i * 1.3) * 0.45; m.rotation.x = 0.25 + Math.cos(b * Math.PI / 4 + i) * 0.2; }); });
  // murals (clean words only)
  mural(T, G, ['8 MILE'], {w: 22, pxh: 400, p: [-119, 9.8, -331.75], seed: 8, fs: 260, bg1: '#14213d', bg2: '#5a189a', pal: ['#ffd23f', '#ff3d7f', '#3bceac', '#4d9de0', '#ffffff', '#ee6c4d']});
  mural(T, G, ['DETROIT HIP-HOP', 'MOTOR CITY'], {w: 16, p: [x0 + 0.45, 3.4, -318], ry: 90, seed: 21});
  mural(T, G, ['EMINEM', '8 MILE  DETROIT'], {w: 14, p: [x0 + 0.45, 3.4, -300], ry: 90, seed: 22, bg1: '#3a0ca3', bg2: '#f72585', pal: ['#ffd23f', '#4cc9f0', '#ffffff', '#7cff7a']});
  mural(T, G, ['THE SHELTER', 'OPEN MIC BATTLES'], {w: 16, p: [x1 - 0.45, 3.4, -318], ry: -90, seed: 23, bg1: '#003049', bg2: '#d62828', pal: ['#fcbf49', '#eae2b7', '#4cc9f0', '#ff3d7f']});
  mural(T, G, ['RAP STAGE', 'DETROIT RISING'], {w: 14, p: [x1 - 0.45, 3.4, -300], ry: -90, seed: 24, bg1: '#1b4332', bg2: '#081c15', pal: ['#ffd23f', '#ff3d7f', '#3bceac', '#ffffff']});
  // 8 MILE RD street sign at the lot entrance (green Michigan street blades)
  K.cyl(0.07, 0.07, 4.6, 0x8a8f96, [-104.5, 2.3, -307], 8);
  sign(T, G, ['8 MILE RD'], {w: 2.6, px: 512, pxh: 112, bg: '#0f6b3a', title: '#ffffff', edge: '#ffffff', p: [-104.5, 4.3, -306.98]});
  sign(T, G, ['WOODWARD AVE'], {w: 2.6, px: 512, pxh: 112, bg: '#0f6b3a', title: '#ffffff', edge: '#ffffff', p: [-104.5, 3.85, -307], ry: 90});
  sign(T, G, ['8 MILE ROAD'], {w: 9, px: 1024, pxh: 120, bg: '#0f6b3a', title: '#ffffff', edge: '#ffffff', p: [-80, 6.2, -272.8], ry: 180}); K.cyl(0.1, 0.1, 6.4, 0x8a8f96, [-85, 3.2, -272.6], 8); K.cyl(0.1, 0.1, 6.4, 0x8a8f96, [-75, 3.2, -272.6], 8);
  // MC, DJ and the crowd (head nod to the beat)
  const mc = crowd(T, G, (k, f) => dancer(k, f, {skin: 0xf0c8a0, hair: 0x2a1c12, hairStyle: 'short', top: 0x4a4f5a, bottom: 0x2b3a5a, male: true, cap: 0x202020}), [{x: -119, z: -326.3, y: 1.2, ry: 0, amp: 0.08}]);
  const dj = crowd(T, G, (k, f) => dancer(k, f, {skin: 0x5a3a26, hair: 0x111111, hairStyle: 'short', top: 0xffd23f, bottom: 0x22222e, male: true, headphones: true}), [{x: -112, z: -328.4, y: 1.2, ry: 0, amp: 0.06}]);
  const cfg = [{skin: 0xc68e5e, hair: 0x2a1c12, hairStyle: 'pony', top: 0xff3d7f, bottom: 0x23233a}, {skin: 0x8d5a3b, hair: 0x111111, hairStyle: 'short', top: 0x3bceac, bottom: 0x1b2a4a, male: true, cap: 0xc8102e},
    {skin: 0xf0c8a0, hair: 0x8a5a2a, hairStyle: 'short', top: 0x4d9de0, bottom: 0x2a2a34, male: true}, {skin: 0x5a3a26, hair: 0x111111, hairStyle: 'long', top: 0xffd23f, bottom: 0x24243a, up: true}];
  const crowds = cfg.map((o, k) => { const sp = []; for (let i = 0; i < 6; i++) sp.push({x: -134 + ((i * 4 + k) % 12) * 2.4 + r() * 0.8, z: -319 + Math.floor((i * 4 + k) / 12) * 2.4 + r() * 1.2, ry: (r() - 0.5) * 0.6, ph: i + k}); return crowd(T, G, (kk, f) => dancer(kk, f, o), sp, {amp: 0.1, lean: 0.06}); });
  TICKS.push((dt, t, b) => { const k = Math.abs(Math.sin(b * Math.PI)); mc.tick(t, k); dj.tick(t, k * 0.7); crowds.forEach((c, i) => c.tick(t, Math.abs(Math.sin(b * Math.PI + i * 0.5)))); });
  board(T, G, 'Detroit Hip-Hop & 8 Mile', "Detroit's hip-hop scene grew up in record shops, radio shows and open-mic battles. Eminem (Marshall Mathers) grew up near 8 Mile Road, the line between Detroit and its northern suburbs, and sharpened his rhymes in battles at the Hip Hop Shop and The Shelter, the basement club under St. Andrew's Hall. His story inspired the 2002 movie 8 Mile, and its song Lose Yourself became the first rap song to win the Academy Award for Best Original Song. Detroit also gave the world producer J Dilla and many more.", {p: [-131.5, 1.7, -302], w: 2.6, ry: 55});
}

/* ---------------- Motor City: GM Pavilion + Ford Heritage Plant ---------------- */
function buildAuto(K, A, r) {
  // GM Pavilion: open hall, glass roof, turntables
  A.b(52, 0.3, 32, 0xeef0f2, [86, 0, -252]); for (const x of [60, 77, 95, 112]) for (const z of [-268, -236]) A.b(0.5, 8, 0.5, 0xc8ccd2, [x, 0.3, z]);
  const roof = new T.Mesh(new T.BoxGeometry(54, 0.3, 34), new T.MeshPhongMaterial({color: 0x9fd0ff, transparent: true, opacity: 0.35, shininess: 100, depthWrite: false})); roof.position.set(86, 8.45, -252); G.add(roof);
  A.b(54, 0.6, 1, 0x0d3d9a, [86, 7.9, -268]); sign(T, G, ['GM PAVILION', 'General Motors - Detroit since 1908'], {w: 14, px: 1024, pxh: 200, bg: '#0d3d9a', title: '#ffffff', fg: '#bfe0ff', p: [86, 10.2, -268.6], ry: 180});
  A.b(3, 12, 3, 0xdfe3e8, [52, 0, -270]); gmLogo(G, [52, 9.2, -271.55], 180, 3); SOL.add(50.4, -271.6, 53.6, -268.4);
  const cars = [['corvette', 0xf6f6f2, '1953 Chevrolet Corvette', {trim: 0xc8102e}], ['cadillac', 0xf4a6c8, '1959 Cadillac Eldorado', {roof: 0xffffff}], ['belair', 0x3fc1c9, '1957 Chevy Bel Air', {roof: 0xf4f1e6, trim: 0xf4f1e6}], ['ev', 0x9fb6cc, 'Electric SUV (EV)', {}]];
  const tt = []; cars.forEach(([style, color, name, o], i) => { const x = 66 + i * 12, z = -254; const k = kit(T); k.cyl(3.4, 3.4, 0.3, 0x3a3f48, [0, 0.15, 0], 32); k.cyl(3.45, 3.45, 0.08, 0x7ff6ff, [0, 0.31, 0], 32); car(k, k.frame(0, 0.35, 0, 0), Object.assign({style, color}, o));
    const m = k.build(); m.position.set(x, 0.3, z); G.add(m); tt.push(m); SOL.add(x - 3.5, z - 3.5, x + 3.5, z + 3.5); sign(T, G, [name], {w: 4.2, px: 768, pxh: 110, bg: '#10222c', title: '#ffffff', p: [x, 1.0, z - 4.2], ry: 180}); });
  TICKS.push(dt => tt.forEach((m, i) => m.rotation.y += dt * (0.35 + i * 0.03)));
  // EV battery pack display (glowing modules)
  const BK = kit(T); BK.box(4.2, 0.3, 2.4, 0x2a2f38, [0, 0.15, 0]); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) BK.box(0.6, 0.12, 0.65, (i + j) % 2 ? 0x2ff3c8 : 0x3fa8ff, [-1.75 + i * 0.7, 0.36, -0.72 + j * 0.72]);
  const bm = BK.build(); bm.material = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}); bm.position.set(86, 1.4, -242); bm.rotation.x = -0.35; G.add(bm); A.b(2, 1.2, 1.2, 0xc8ccd2, [86, 0.3, -241.5]); SOL.add(84, -243.5, 88, -240.5);
  sign(T, G, ['EV BATTERY PACK', 'the skateboard under an electric car'], {w: 3.6, px: 768, pxh: 160, bg: '#0d3d9a', title: '#ffffff', fg: '#bfe0ff', p: [86, 2.9, -240.2], ry: 180});
  board(T, G, 'General Motors', "General Motors was founded in 1908 and grew from car brands like Buick, Cadillac, Oldsmobile and Chevrolet. Cadillac was founded right here in Detroit in 1902, and the Chevrolet Corvette - America's sports car - arrived in 1953. GM made the Renaissance Center on the riverfront its headquarters in 1996. Today GM engineers in Michigan are building electric cars on big flat battery packs like the one on display.", {p: [101, 1.7, -272], w: 2.6, ry: 180});
  // Ford Heritage Plant: brick hall, sawtooth roof, open south side, moving assembly line
  const FB = 0x8a5240, X0 = 140, X1 = 262, Z0 = -252, Z1 = -202, H = 13;
  A.b(X1 - X0, H, 0.8, FB, [(X0 + X1) / 2, 0, Z1]); A.b(0.8, H, Z1 - Z0, FB, [X0, 0, (Z0 + Z1) / 2]); A.b(0.8, H, Z1 - Z0, FB, [X1, 0, (Z0 + Z1) / 2]); SOL.add(X0 - 0.5, Z1 - 0.5, X1 + 0.5, Z1 + 0.5); SOL.add(X0 - 0.5, Z0, X0 + 0.5, Z1); SOL.add(X1 - 0.5, Z0, X1 + 0.5, Z1);
  A.b(X1 - X0, 0.3, Z1 - Z0, 0xd8d2c4, [(X0 + X1) / 2, 0, (Z0 + Z1) / 2]);
  for (let x = X0 + 10; x < X1; x += 12) A.b(0.6, H, 0.6, 0x4a4f58, [x, 0, Z0]);
  A.b(X1 - X0 + 1, 1.6, 2, FB, [(X0 + X1) / 2, H - 1.6, Z0]);
  for (let z = Z0 + 5; z <= Z1 - 3; z += 8) { A.add(new T.BoxGeometry(X1 - X0, 0.3, 8.5), 0x5a5e66, [(X0 + X1) / 2, H + 1.6, z], [-22, 0, 0]); A.b(X1 - X0, 3.2, 0.2, 0x9fc4dc, [(X0 + X1) / 2, H, z - 4]); }
  for (const x of [150, 175, 225, 250]) { A.b(3, 18, 3, 0x7a4636, [x, H, Z1 - 6]); }   // smokestacks (heritage look)
  const ov = sign(T, G, [''], {w: 16, px: 1024, pxh: 420, bg: 'none', transparent: true, p: [200, 18.6, Z0 - 0.4], ry: 180}); { const c = ov.material.map.image.getContext('2d'); c.clearRect(0, 0, 1024, 420);
    const gr = c.createRadialGradient(512, 160, 40, 512, 210, 520); gr.addColorStop(0, '#2f6fd6'); gr.addColorStop(1, '#0b2a6a'); c.fillStyle = gr; c.beginPath(); c.ellipse(512, 210, 495, 195, 0, 0, 7); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.beginPath(); c.ellipse(512, 210, 470, 172, 0, 0, 7); c.stroke(); c.fillStyle = '#ffffff'; c.font = 'italic bold 230px "Brush Script MT", "Segoe Script", cursive, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Ford', 512, 220); ov.material.map.needsUpdate = true; }
  A.b(18, 9, 0.6, 0x7a4636, [200, H - 0.5, Z0 + 0.1]);
  sign(T, G, ['FORD HERITAGE PLANT', 'The moving assembly line - Highland Park, 1913'], {w: 16, px: 1024, pxh: 200, bg: '#0b2a6a', title: '#ffffff', fg: '#cfe0ff', p: [200, 9.6, Z0 - 1.2], ry: 180});
  // conveyor + stations
  const LZ = -224, LX0 = 146, LX1 = 256; A.b(LX1 - LX0, 0.6, 3.6, 0x3a3e46, [(LX0 + LX1) / 2, 0.3, LZ]); for (const z of [LZ - 1.9, LZ + 1.9]) A.b(LX1 - LX0, 0.25, 0.2, 0xffd23f, [(LX0 + LX1) / 2, 0.9, z]);
  SOL.add(LX0, LZ - 2.2, LX1, LZ + 2.2);
  const beltT = canvasTex(T, 64, 64, (g) => { g.fillStyle = '#202226'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a3d44'; for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 6, 64); }); beltT.wrapS = beltT.wrapT = T.RepeatWrapping; beltT.repeat.set((LX1 - LX0) / 1.5, 1);
  const belt = new T.Mesh(new T.PlaneGeometry(LX1 - LX0, 3.4), new T.MeshBasicMaterial({map: beltT})); belt.rotation.x = -Math.PI / 2; belt.position.set((LX0 + LX1) / 2, 0.92, LZ); G.add(belt);
  const STN = [['1 FRAME', 152], ['2 ENGINE', 170], ['3 BODY', 188], ['4 WHEELS', 206], ['5 PAINT', 224], ['6 DONE!', 244]], Or = 0xff7a1a;
  for (const [name, x] of STN) { A.b(0.4, 7, 0.4, Or, [x - 3, 0.3, LZ + 3.4]); A.b(0.4, 7, 0.4, Or, [x + 3, 0.3, LZ + 3.4]); A.b(6.4, 0.5, 0.5, Or, [x, 7.3, LZ + 3.4]); sign(T, G, [name], {w: 3.2, px: 512, pxh: 112, bg: '#111', title: '#ffd23f', p: [x, 8.6, LZ + 3.1], ry: 180}); }
  const arms = []; for (const [, x] of STN.slice(1, 5)) { const ak = kit(T); ak.cyl(0.5, 0.6, 1.4, 0xff7a1a, [0, 0.7, 0], 10); ak.box(0.4, 2.4, 0.4, 0xff9a3a, [0, 2.4, 0.5], [30, 0, 0]); ak.box(0.35, 1.8, 0.35, 0xffb35a, [0, 3.1, 1.9], [100, 0, 0]); ak.sph(0.3, 0x333333, [0, 3.0, 2.8], null, 8);
    const m = ak.build(); m.position.set(x, 0.3, LZ + 4.6); G.add(m); arms.push(m); SOL.add(x - 1, LZ + 3.6, x + 1, LZ + 5.6); }
  // instanced chassis + bodies rolling down the line
  const N = 9, CHK = kit(T); CHK.box(4.2, 0.25, 1.6, 0x3a3a3e, [0, 0.45, 0]); for (const [x, z] of [[1.4, 0.8], [1.4, -0.8], [-1.4, 0.8], [-1.4, -0.8]]) CHK.cyl(0.36, 0.36, 0.26, 0x1b1b1e, [x, 0.36, z], 10, [90, 0, 0]); CHK.box(0.9, 0.6, 1.0, 0x8a8f96, [1.2, 0.85, 0]);
  const chb = CHK.build(), ch = new T.InstancedMesh(chb.geometry, chb.material, N); ch.frustumCulled = false; G.add(ch);
  const BDK = kit(T); car(BDK, BDK.frame(0, 0, 0, 0), {style: 'mustang', color: 0xffffff}); const bdb = BDK.build(); const bodies = new T.InstancedMesh(bdb.geometry, bdb.material, N); bodies.frustumCulled = false; G.add(bodies);
  const PAINT = [0xc8102e, 0x1f56a8, 0xf6f6f2, 0x2a2a2e, 0xffd23f, 0x2f8f4a], primer = new T.Color(0x9a9ea6), C = new T.Color(), M = new T.Matrix4(), Z = new T.Matrix4().makeScale(0, 0, 0);
  let off = 0; const lineTick = (dt, t) => { off += dt * 2.4; beltT.offset.x = -off / 1.5; const L = LX1 - LX0;
    for (let i = 0; i < N; i++) { const x = LX0 + ((off + i * L / N) % L); M.makeTranslation(x, 0.92, LZ); ch.setMatrixAt(i, M); const k = Math.floor((off + i * L / N) / L);
      if (x > 186) { M.makeTranslation(x, 0.98, LZ); bodies.setMatrixAt(i, M); bodies.setColorAt(i, x > 222 ? C.set(PAINT[(i + k) % PAINT.length]) : primer); } else bodies.setMatrixAt(i, Z); }
    ch.instanceMatrix.needsUpdate = true; bodies.instanceMatrix.needsUpdate = true; if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    arms.forEach((m, i) => { m.rotation.y = Math.PI + Math.sin(t * 1.6 + i) * 0.9; }); };
  for (let i = 0; i < N; i++) bodies.setColorAt(i, primer); lineTick(0, 0); TICKS.push(lineTick);
  crowd(T, G, (k, f) => dancer(k, f, {skin: 0xc68e5e, hair: 0x2a1c12, hairStyle: 'short', top: 0x1f56a8, bottom: 0x2b2b38, male: true, cap: 0xffd23f}), STN.map(([, x], i) => ({x: x + 1.5, z: LZ - 3.2, ry: 0, ph: i})), {amp: 0.03, speed: 2});
  // Model T + Mustang heritage display out front
  for (const [style, color, name, x] of [['modelT', 0x1a1a1a, '1908 Ford Model T', 160], ['mustang', 0xc8102e, '1964 Ford Mustang', 240]]) { A.b(6.4, 0.6, 3.4, 0xd8d2c4, [x, 0, -262]); A.b(6.6, 0.08, 3.6, 0x1f56a8, [x, 0.6, -262]); car(A, A.frame(x, 0.68, -262, 180), {style, color}); SOL.add(x - 3.3, -263.8, x + 3.3, -260.2);
    sign(T, G, [name], {w: 4.4, px: 768, pxh: 110, bg: '#0b2a6a', title: '#ffffff', p: [x, 0.42, -263.8], ry: 180}); }
  board(T, G, 'Ford and the Moving Assembly Line', "In 1913 Henry Ford's Highland Park plant started the first moving assembly line for cars. Instead of workers walking to each car, the cars rolled past the workers, and the time to build a Model T dropped from more than 12 hours to about an hour and a half. More than 15 million Model Ts were built from 1908 to 1927, putting America on wheels. Ford's giant River Rouge plant followed, and the Mustang roared in for 1964.", {p: [188, 1.7, -268.5], w: 2.6, ry: 180});
  for (let i = 0; i < 8; i++) lamp(K, 50 + i * 30, -290, 5);
}

/* ---------------- room plumbing ---------------- */
function travel() {
  const base = [['Riverfront & RenCen', () => go('river')], ['8 Mile hip-hop stage', () => go('8mile'), '#ffb3d1'], ['GM & Ford (Motor City)', () => go('auto'), '#b9d4ff'], ['Go to Chicago', () => go('chicago'), '#f3e2a8']];
  const P = (s, extra) => post(button, ROOT, SPOTS[s], [['Return to Raynham (Earth)', () => go('earth'), '#9ffcff']].concat(extra || [], base));
  P('river'); P('auto', [['GM Pavilion', () => go('gm')], ['Ford assembly line', () => go('ford')]]);
  const hb = P('8mile', [['Hip-hop beat: ON', () => music(), '#ffe14a']]); musicBtns.push(hb[1]);
}
const ROOM = {
  env: ENV, spawn: {x: SPOTS.river.x, y: 0, z: SPOTS.river.z, yaw: SPOTS.river.yaw},
  ground: () => 0,
  blocked: (x, z) => !!(SOL && !(window.JFVR && JFVR.fly) && SOL.hit(x, z)),
  async mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl; TICKS = []; musicBtns.length = 0; near = 99;
    G = new T.Group(); G.name = 'detroit'; rootEl.object3D.add(G); const t0 = performance.now();
    build(); travel(); BEAT = new Beat('boombap');
    const cam = new T.Vector3(), loc = new T.Vector3(); let t = 0, fb = 0;
    animate(rootEl, dt => { t += dt; const bb = BEAT && BEAT.beat(); fb = bb != null ? bb : fb + dt * 90 / 60; for (const f of TICKS) f(dt, t, fb);
      const c = document.querySelector('[camera]'); if (!c) return; c.object3D.getWorldPosition(cam); loc.copy(cam); rootEl.object3D.worldToLocal(loc);
      const {x0, x1, z0, z1} = LOT; const dx = Math.max(x0 - loc.x, 0, loc.x - x1), dz = Math.max(z0 - loc.z, 0, loc.z - z1); near = Math.hypot(dx, dz);
      if (musicOn && near < 30) { if (!BEAT.on) BEAT.start(); BEAT.setLevel(near < 0.5 ? 0.6 : 0.6 * Math.max(0, 1 - near / 30)); } else if (BEAT.on && near >= 30) BEAT.stop(); });
    HUD = hud2d('gl-hud', 'Detroit', [['Return to Raynham', () => go('earth'), '#9ffcff'], ['Riverfront & RenCen', () => go('river')], ['8 Mile hip-hop', () => go('8mile'), '#ffb3d1'], ['GM Pavilion', () => go('gm'), '#b9d4ff'], ['Ford assembly line', () => go('ford'), '#b9d4ff'], ['Chicago', () => go('chicago'), '#f3e2a8'], ['Hip-hop beat: ON', () => music(), '#ffe14a', 'music']]);
    musicBtns.push(HUD.btns.music); labelMusic();
    const s = spotFor(ctx.opts && ctx.opts.spot); ROOM.spawn = {x: s.x, y: 0, z: s.z, yaw: s.yaw};
    let tris = 0, meshes = 0; G.traverse(o => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); } });
    console.log('detroit: built ' + meshes + ' meshes, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms, spot ' + s.name);
    setTimeout(level, 80); if (ctx.toast) ctx.toast('Welcome to Detroit! ' + s.label);
  },
  unmount() { if (BEAT) BEAT.dispose(); BEAT = null; if (HUD) HUD.remove(); HUD = null;
    if (G) { G.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); if (G.parent) G.parent.remove(G); }
    G = null; CTX = null; ROOT = null; SC = null; TICKS = []; SOL = null; }
};
window.FP_DETROIT_ROOM = {go, music, spotFor, SPOTS, get beat() { return BEAT; }};
export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register) window.FP_ROOMS.register('detroit', ROOM);
