// Chicago room (Dec 2 2026: "Build out Detroit and Chicago. Along with Chicago house music scene and world fair 1893").
// One FP_ROOMS guest room ('chicago'), all ages, mounted inside the Raynham page (same WebXR session, no page change):
//   park  - Millennium Park plaza with a Cloud Gate-style mirror "bean" (one-shot reflection probe), lawns, the Chicago flag,
//           the elevated Loop 'L' on Wabash with a moving train, Michigan Avenue street wall, and the skyline: Willis (Sears) Tower's
//           nine stepped tubes, the tapered, X-braced John Hancock Center, Aon Center and dozens more (one merged mesh)
//   lake  - Lake Michigan lakefront with sailboats
//   house - The Warehouse: Chicago house music club - glowing 8 x 8 LED dance floor, DJ booth with turntables + TR-909 / TR-808
//           style drum machines, swinging light beams, mirror ball, dancing crowd, and a procedural Chicago house beat (toggle)
//   fair  - 1893 World's Columbian Exposition: the White City Court of Honor, Grand Basin, golden-domed Administration Building,
//           colonnaded Beaux-Arts palaces, the gilded Statue of the Republic and George Ferris's turning 1893 wheel (36 cars)
// Lean for Quest: one vertex-coloured kit mesh per area, one merged skyline mesh, instanced crowd / cars / floor tiles.
import {kit, person, canvasTex, rng, windowTex, towers, sign, board, mural, car, dancer, crowd, Beat, hud2d, probe, beam, tree, lamp, pediment, solids, post, bk} from './glkit.js?v=1';
import {button, animate, skyAndLight, tag} from './common.js?v=1';

let T = null, CTX = null, ROOT = null, SC = null, G = null, HUD = null, BEAT = null, TICKS = [], musicOn = true, SOL = null, envOK = false;
export const SPOTS = {
  park: {x: 0, z: 36, yaw: 0, label: 'Millennium Park & skyline'}, bean: {x: 8, z: 6, yaw: 15, label: 'Cloud Gate (the Bean)'},
  house: {x: -137.5, z: 73, yaw: 90, label: 'House music club'}, fair: {x: -6, z: 126, yaw: 172, label: "1893 World's Fair"},
  lake: {x: 150, z: 10, yaw: -90, label: 'Lake Michigan lakefront'}, ltrain: {x: -50, z: 30, yaw: 10, label: "The Loop 'L'"}
};
const ALIAS = {chicago: 'park', millennium: 'park', skyline: 'park', cloudgate: 'bean', warehouse: 'house', housemusic: 'house', club: 'house', worldsfair: 'fair', whitecity: 'fair', ferriswheel: 'fair', expo: 'fair', lakefront: 'lake', lakemichigan: 'lake', l: 'ltrain', loop: 'ltrain'};
export function spotFor(k) { k = String(k || 'park').toLowerCase().replace(/^chicago-?/, '').replace(/[^a-z]/g, '') || 'park'; k = SPOTS[k] ? k : (ALIAS[k] || 'park'); return Object.assign({name: k}, SPOTS[k]); }
const ENV = {background: 0xc9dcec, fog: [0xcfe0ee, 420, 1700], far: 6000};

function reassert() {   // goWorld() from a menu while we're here re-shows home; put the room's world back
  if (!SC || !window.W3D) return; const s3 = SC.object3D; if (W3D.root) W3D.root.visible = false; W3D.spaceView = true; s3.background = new T.Color(ENV.background); s3.fog = new T.Fog(ENV.fog[0], ENV.fog[1], ENV.fog[2]); s3.environment = null;
  if (window.JFVR) { JFVR.fly = false; JFVR.flyRadius = 1e7; JFVR.flyMaxY = 1e5; } if (SC.camera && SC.camera.far < ENV.far) { SC.camera.far = ENV.far; SC.camera.updateProjectionMatrix(); } }
export function go(name) { if (!CTX) return; if (name === 'earth' || name === 'home') return CTX.leave({}); if (name === 'detroit') return gotoCity('detroit');
  const s = spotFor(name); reassert(); CTX.teleport(s.x, 0, s.z, s.yaw); level(); if (CTX.toast) CTX.toast('Chicago: ' + s.label); }
function gotoCity(k) { const W = window.W3D; if (W && W.greatLakes) W.greatLakes.go(k); }
function level() { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && SC && !SC.is('vr-mode')) lc.pitchObject.rotation.x = 0.04; }
function music(on) { musicOn = on == null ? !musicOn : !!on; if (!musicOn && BEAT) BEAT.stop(); if (musicOn && BEAT && near < 1) { BEAT.start(); } labelMusic(); return musicOn; }
const musicBtns = []; function labelMusic() { const t = 'House music: ' + (musicOn ? 'ON' : 'OFF'); musicBtns.forEach(b => { const x = b.querySelector && b.querySelector('a-text'); if (x) x.setAttribute('value', t); else b.textContent = t; }); }
let near = 9;

/* ---------------- build ---------------- */
function build() {
  const K = bk(kit(T)), W = bk(kit(T)), I = bk(kit(T)); SOL = solids(); const r = rng(1893);
  skyAndLight(T, G, 0x4f8fd6, 0xdbe8f2, 0xa59f8e, [220, 320, 160], 1.3); const fill = new T.DirectionalLight(0xe8eeff, 0.55); fill.position.set(-200, 150, -120); G.add(fill);
  // ground: lawn base, Loop paving north, roads
  K.b(1500, 0.2, 1400, 0x7f9a5d, [-150, -0.2, -100]); K.b(560, 0.05, 520, 0xb7b1a6, [-140, -0.02, -330]);
  K.b(14, 0.06, 820, 0x46484c, [-40, 0, -200]); K.b(12, 0.06, 760, 0x46484c, [-60, 0, -230]); K.b(240, 0.06, 12, 0x46484c, [-100, 0, 100]); K.b(12, 0.06, 140, 0x46484c, [-120, 0, 40]);
  K.b(70, 0.05, 56, 0xd9d3c6, [5, 0, 0]);   // park plaza
  for (let i = 0; i < 30; i++) { const x = 30 + r() * 110, z = -50 + r() * 100; if (Math.abs(x - 5) < 38 && Math.abs(z) < 30) continue; tree(K, x, z, 0.8 + r() * 0.5); }
  for (let i = 0; i < 12; i++) { lamp(K, -30, -50 + i * 9, 4.5); }
  for (let i = 0; i < 8; i++) K.b(2, 0.45, 0.6, 0x6b4a2e, [-20 + i * 6, 0, 30]);   // benches
  // lakefront: shore, trail, Lake Michigan, sailboats
  K.b(14, 0.4, 1400, 0xcfc6b0, [160, 0, -100]); K.b(4, 0.08, 1400, 0x8f6f55, [150, 0.4, -100]);
  const lake = new T.Mesh(new T.PlaneGeometry(1240, 2600), new T.MeshPhongMaterial({color: 0x2f74a8, shininess: 90, specular: 0x9fc4e0})); lake.rotation.x = -Math.PI / 2; lake.position.set(787, 0.05, -100); G.add(lake);
  SOL.add(166, -900, 2000, 900);
  for (let i = 0; i < 9; i++) { const x = 220 + r() * 400, z = -300 + r() * 500; K.b(6, 1, 2, 0xffffff, [x, 0, z]); K.add(new T.ConeGeometry(2.2, 8, 3), 0xfafafa, [x, 5, z], [0, r() * 90, 0], [0.2, 1, 1]); K.b(0.15, 9, 0.15, 0xdddddd, [x + 0.4, 0.8, z]); }
  // Chicago flag on a pole at the plaza
  K.cyl(0.08, 0.1, 12, 0xd8d8d8, [-18, 6, 22], 6);
  const flag = sign(T, G, [''], {w: 4.2, px: 512, pxh: 320, bg: '#ffffff', p: [-15.8, 10.4, 22]}); const fc = flag.material.map.image.getContext('2d');
  fc.fillStyle = '#fff'; fc.fillRect(0, 0, 512, 320); fc.fillStyle = '#41b6e6'; fc.fillRect(0, 40, 512, 48); fc.fillRect(0, 232, 512, 48); fc.fillStyle = '#e4002b';
  for (let i = 0; i < 4; i++) star6(fc, 106 + i * 100, 160, 30); flag.material.map.needsUpdate = true;
  sign(T, G, ['CHICAGO'], {w: 16, px: 1024, pxh: 200, bg: 'none', transparent: true, title: '#e4002b', glow: '#ffffff', font: 'Georgia, serif', fs: 170, p: [5, 7.5, -48]});
  // Cloud Gate (mirror bean): reflection probe after build
  const bean = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.MeshStandardMaterial({color: 0xffffff, metalness: 1, roughness: 0.05})); bean.scale.set(10, 5, 6.5); bean.position.set(5, 5.1, -12); G.add(bean); SOL.add(-5, -18, 15, -6);
  setTimeout(() => { if (!G || !SC) return; bean.visible = false; const wp = new T.Vector3(); bean.getWorldPosition(wp); const rt = probe(T, SC, wp, 256); bean.visible = true;
    if (rt) { bean.material.envMap = rt.texture; bean.material.needsUpdate = true; bean.userData.rt = rt; } else { bean.material.metalness = 0.6; bean.material.color.set(0xaab6c4); } }, 900);
  // the Loop 'L' on Wabash (x = -60): columns, girders, rails, a station, a moving train
  const S = 0x3c5a46;
  for (let z = -420; z <= 60; z += 12) { for (const x of [-63, -57]) K.b(0.5, 7, 0.5, S, [x, 0, z]); K.b(7.4, 0.6, 0.6, S, [-60, 6.8, z]); }
  for (const x of [-63.2, -56.8]) K.b(0.6, 1.1, 484, S, [x, 6.9, -180]); K.b(7, 0.2, 484, 0x4a4a44, [-60, 7.4, -180]);
  for (const x of [-61.6, -61, -59, -58.4]) K.b(0.12, 0.15, 484, 0x9a9ea3, [x, 7.6, -180]);
  for (const x of [-65.2, -54.8]) { K.b(3, 0.3, 40, 0x8c8478, [x, 7.2, 0]); K.b(3.2, 0.2, 40, 0x6a2f2a, [x, 11, 0]); for (let z = -18; z <= 18; z += 9) K.b(0.2, 3.6, 0.2, S, [x, 7.4, z]); }
  sign(T, G, ['ADAMS / WABASH', "The Loop 'L'"], {w: 4, px: 512, pxh: 160, bg: '#4b2a1e', title: '#ffffff', fg: '#ffd76a', p: [-53.2, 10, 8], ry: 90});
  const TK = bk(kit(T)); for (let c = 0; c < 4; c++) { const z = c * 15; TK.b(2.9, 3.4, 14.4, 0xd2d6db, [0, 0, z]); TK.b(2.95, 0.7, 13.6, 0x24303a, [0, 1.9, z]); TK.b(2.96, 0.25, 14.4, 0x1f56a8, [0, 1.1, z]); TK.b(2.96, 0.12, 14.4, 0xc8102e, [0, 0.9, z]); }
  const train = TK.build(); train.position.set(-61, 7.7, 0); G.add(train); let tz = -200, dir = 1;
  TICKS.push(dt => { tz += dir * 11 * dt; if (tz > 0) { tz = 0; dir = -1; } if (tz < -420) { tz = -420; dir = 1; } train.position.z = tz; });
  // skyline (one merged mesh): street wall west of Wabash, the Loop, Streeterville to the north
  const TL = [];
  for (let gx = -100; gx >= -360; gx -= 34) for (let gz = -70; gz >= -440; gz -= 34) { if (Math.hypot(gx + 260, gz + 270) < 50) continue; const near = gz > -110; TL.push({x: gx + r() * 6, z: gz + r() * 6, w: 18 + r() * 10, d: 18 + r() * 10, h: near ? 30 + r() * 50 : 50 + r() * 170, tint: [0xffffff, 0xe8dcc8, 0xc9d3dc, 0xd8c6a8, 0xb8c0c8][(r() * 5) | 0]}); }
  for (let gx = -60; gx <= 130; gx += 36) for (let gz = -250; gz >= -620; gz -= 36) { if (Math.hypot(gx - 30, gz + 540) < 45) continue; TL.push({x: gx + r() * 8, z: gz + r() * 8, w: 18 + r() * 10, d: 18 + r() * 10, h: 40 + r() * 150, tint: [0xffffff, 0xdfe6ee, 0xcbbfa9][(r() * 3) | 0]}); }
  TL.push({x: 60, z: -250, w: 58, d: 58, h: 346, tint: 0xffffff});   // Aon Center
  TL.push({x: -40, z: -420, w: 30, d: 30, h: 262, tint: 0xd7e3ee});   // a Streeterville glass tower
  const WT = [[90, 108, 66], [90, 108, 66], [50, 90, 50]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) TL.push({x: -283 + i * 23, z: -293 + j * 23, w: 23, d: 23, h: WT[j][i] * 4.08, tint: 0x3a3a40});   // Willis (Sears) Tower bundled tubes
  G.add(towers(T, TL, windowTex(T, {seed: 7})));
  for (const x of [-268, -252]) K.cyl(0.6, 0.9, 85, 0xf0f0f0, [x, 441 + 42, -270], 6);   // Willis antennas
  // John Hancock Center: tapered, X-braced
  const hx = canvasTex(T, 256, 1024, (g, w, h) => { g.fillStyle = '#29292d'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b5763'; for (let j = 0; j < 100; j++) for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 4, j * 10.24 + 2, 24, 6);
    g.strokeStyle = '#141416'; g.lineWidth = 12; for (let k = 0; k < 5; k++) { const y0 = k * h / 5, y1 = y0 + h / 5; g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y1); g.moveTo(w, y0); g.lineTo(0, y1); g.stroke(); g.fillStyle = '#141416'; g.fillRect(0, y0, w, 8); } g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); });
  hx.wrapS = hx.wrapT = T.RepeatWrapping; hx.repeat.set(4, 1); const hg = new T.CylinderGeometry(21, 36, 344, 4, 1, false, Math.PI / 4);
  const han = new T.Mesh(hg, new T.MeshLambertMaterial({map: hx})); han.position.set(30, 172, -540); G.add(han);
  for (const x of [22, 38]) K.cyl(0.6, 1, 100, 0xe8e8e8, [x, 394, -540], 6);
  sign(T, G, ['WILLIS (SEARS) TOWER', '1,451 ft - tallest in the world 1973-1998'], {w: 30, px: 1024, pxh: 200, bg: '#10222c', p: [-215, 30, -255], ry: 60});
  sign(T, G, ['JOHN HANCOCK CENTER', '100 floors, famous X-braces'], {w: 30, px: 1024, pxh: 200, bg: '#10222c', p: [30, 40, -500], ry: 0});
  board(T, G, 'Chicago, Illinois', "Welcome to the Windy City on Lake Michigan! Behind the park rises the Loop: Willis Tower (once the Sears Tower) is nine square steel tubes bundled together, and the John Hancock Center tapers upward with giant X braces. The elevated 'L' trains have circled the Loop since 1897. The shiny Cloud Gate sculpture, nicknamed the Bean, reflects the whole skyline. Walk to The Warehouse to hear Chicago house music, or head south to the 1893 World's Fair.", {p: [-3.5, 1.7, 30.8], w: 2.6, ry: 18});

  buildHouse(K, I, r); buildFair(W, r);
  const km = K.build({jitter: 0.04}); G.add(km); const wm = W.build({jitter: 0.03}); G.add(wm); const im = I.build(); G.add(im);
  // strollers in the park
  crowd(T, G, (k, f) => person(k, f, {skin: 0xc68e5e, hair: 0x2a1c12, hairStyle: 'short', top: 0x2f6fb5, bottom: 0x2b2b38, male: true}), [{x: 12, z: 18, ry: 2}, {x: -6, z: 10, ry: 1}, {x: 22, z: -4, ry: 4}, {x: -10, z: -20, ry: 0.5}], {amp: 0});
  crowd(T, G, (k, f) => person(k, f, {skin: 0x8d5a3b, hair: 0x15100c, hairStyle: 'long', top: 0xd94f70, bottom: 0x3a3a52}), [{x: 15, z: 14, ry: 3}, {x: -2, z: 4, ry: 5}, {x: 26, z: 8, ry: 2}, {x: 0, z: -26, ry: 3}], {amp: 0});
}
function star6(c, x, y, R) { c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2, rr = i % 2 ? R * 0.5 : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

/* ---------------- The Warehouse (house music club) ---------------- */
const CLUB = {x0: -170, x1: -134, z0: 60, z1: 86, h: 9, door: [70, 76]};
function buildHouse(K, I, r) {
  const B = 0x7a3b2c, {x0, x1, z0, z1, h} = CLUB, [d0, d1] = CLUB.door, t = 0.6;
  K.b(x1 - x0, h, t, B, [(x0 + x1) / 2, 0, z0]); K.b(x1 - x0, h, t, B, [(x0 + x1) / 2, 0, z1]); K.b(t, h, z1 - z0, B, [x0, 0, (z0 + z1) / 2]);
  K.b(t, h, d0 - z0, B, [x1, 0, (z0 + d0) / 2]); K.b(t, h, z1 - d1, B, [x1, 0, (d1 + z1) / 2]); K.b(t, h - 4.2, d1 - d0, B, [x1, 4.2, (d0 + d1) / 2]);
  K.b(x1 - x0 + 1, 0.5, z1 - z0 + 1, 0x3b2f2a, [(x0 + x1) / 2, h, (z0 + z1) / 2]);
  for (let i = 0; i < 6; i++) K.b(0.2, 1.6, 2.4, 0x2a3440, [x1 + 0.35, 5.6, z0 + 3 + i * 4 + (i > 2 ? 4 : 0)]);   // windows
  SOL.add(x0 - 0.4, z0 - 0.4, x1 + 0.4, z0 + 0.4); SOL.add(x0 - 0.4, z1 - 0.4, x1 + 0.4, z1 + 0.4); SOL.add(x0 - 0.4, z0, x0 + 0.4, z1); SOL.add(x1 - 0.4, z0, x1 + 0.4, d0); SOL.add(x1 - 0.4, d1, x1 + 0.4, z1);
  sign(T, G, ['THE WAREHOUSE', 'Birthplace of Chicago House Music'], {w: 9, px: 1024, pxh: 220, bg: '#140d1c', title: '#ff5fd2', fg: '#7ff6ff', glow: '#ff5fd2', p: [x1 + 0.4, 6.4, 73], ry: 90});
  sign(T, G, ['206 S. JEFFERSON ST'], {w: 3, px: 512, pxh: 96, bg: '#1d5e3a', title: '#ffffff', p: [x1 + 0.5, 3, 78.2], ry: 90});
  // neighbouring West Loop brick warehouses
  for (const [x, z, w, d, hh] of [[-152, 40, 34, 22, 12], [-152, 108, 34, 26, 15], [-190, 73, 24, 50, 18], [-108, 132, 20, 20, 10]]) { K.b(w, hh, d, [0x8a4a36, 0x6f3a2c, 0x9a5a40][(r() * 3) | 0], [x, 0, z]); SOL.add(x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
  // interior: dark liner, floor, DJ riser + booth, speakers, mirror ball, beams
  const D = 0x17121f; I.b(x1 - x0 - 1.4, 0.05, z1 - z0 - 1.4, 0x0d0b12, [(x0 + x1) / 2, 0.01, (z0 + z1) / 2]);
  I.b(x1 - x0 - 1.4, h - 0.4, 0.1, D, [(x0 + x1) / 2, 0, z0 + 0.4]); I.b(x1 - x0 - 1.4, h - 0.4, 0.1, D, [(x0 + x1) / 2, 0, z1 - 0.4]); I.b(0.1, h - 0.4, z1 - z0 - 1.4, D, [x0 + 0.4, 0, (z0 + z1) / 2]);
  I.b(0.1, h - 0.4, d0 - z0 - 0.8, D, [x1 - 0.4, 0, (z0 + d0) / 2 + 0.2]); I.b(0.1, h - 0.4, z1 - d1 - 0.8, D, [x1 - 0.4, 0, (d1 + z1) / 2 - 0.2]); I.b(0.1, h - 4.6, d1 - d0, D, [x1 - 0.4, 4.2, (d0 + d1) / 2]);
  I.b(x1 - x0 - 1, 0.1, z1 - z0 - 1, 0x0b0a10, [(x0 + x1) / 2, h - 0.45, (z0 + z1) / 2]);
  I.b(5, 1, 14, 0x24203a, [-166.5, 0, 73]); SOL.add(-169.5, 65.5, -163.5, 80.5);   // DJ riser
  I.b(1.4, 1.0, 7, 0x2a2a30, [-164.6, 1, 73]); I.b(1.5, 0.08, 7.2, 0x9aa0a8, [-164.6, 2.0, 73]);   // booth
  I.b(0.6, 0.12, 1.1, 0xb8bcc2, [-164.6, 2.08, 73]); for (let i = 0; i < 6; i++) I.b(0.08, 0.06, 0.08, [0xff5a2a, 0xffffff][i % 2], [-164.4, 2.16, 72.6 + i * 0.16]);   // mixer
  I.b(0.7, 0.12, 1.3, 0x8d9096, [-164.6, 2.08, 75.4]); for (let i = 0; i < 16; i++) I.b(0.1, 0.05, 0.06, i % 4 === 0 ? 0xff6a00 : 0xf4f0e8, [-164.3, 2.15, 74.85 + i * 0.075]);   // "909"
  I.b(0.7, 0.12, 1.3, 0x2a2a2e, [-164.6, 2.08, 70.6]); for (let i = 0; i < 16; i++) I.b(0.1, 0.05, 0.06, [0xe03a2a, 0xf28c28, 0xf2d43a, 0xf4f0e8][(i / 4) | 0], [-164.3, 2.15, 70.05 + i * 0.075]);   // "808"
  sign(T, G, ['TR-909'], {w: 0.5, px: 256, pxh: 64, bg: '#8d9096', title: '#ff6a00', p: [-163.84, 1.75, 75.4], ry: 90}); sign(T, G, ['TR-808'], {w: 0.5, px: 256, pxh: 64, bg: '#2a2a2e', title: '#f28c28', p: [-163.84, 1.75, 70.6], ry: 90});
  for (const z of [64, 82]) { I.b(1.6, 3.2, 1.6, 0x111114, [-166, 1, z]); for (const y of [1.8, 3.2]) I.cyl(0.5, 0.5, 0.06, 0x3a3a44, [-165.18, y, z], 14, [0, 0, 90]); SOL.add(-167, z - 1, -165, z + 1); }
  for (const z of [62, 84]) for (const x of [-140, -155]) { I.b(1.2, 2.4, 1.2, 0x111114, [x, 0, z]); SOL.add(x - 0.7, z - 0.7, x + 0.7, z + 0.7); }
  mural(T, G, ['HOUSE MUSIC', 'CHICAGO'], {w: 12, p: [-152, 5.2, z0 + 0.5], seed: 11, bg1: '#2b0f3a', bg2: '#10324a', pal: ['#ff5fd2', '#7ff6ff', '#ffe066', '#7cff7a', '#ff8a3d', '#b38cff']});
  mural(T, G, ['JACK YOUR BODY', 'FEEL THE BEAT'], {w: 12, p: [-152, 5.2, z1 - 0.5], ry: 180, seed: 13, bg1: '#10324a', bg2: '#2b0f3a', pal: ['#7ff6ff', '#ff5fd2', '#ffe066', '#7cff7a', '#ff8a3d', '#b38cff']});
  sign(T, G, ['CHICAGO HOUSE'], {w: 9, px: 1024, pxh: 180, bg: 'none', transparent: true, title: '#ff5fd2', glow: '#ff2fc8', fs: 140, p: [-169.3, 5.6, 73], ry: 90});
  board(T, G, 'Chicago House Music', "House music was born in Chicago in the late 1970s and early 1980s. At The Warehouse club, DJ Frankie Knuckles - the Godfather of House - blended disco, soul and gospel with drum machines, and fans named the sound after the club. Producers used Roland TR-808 and TR-909 drum machines for the steady four-on-the-floor kick. From Chicago, house spread to Detroit, New York, London and dance floors everywhere.", {p: [-136, 1.7, 80.2], w: 2.4, ry: -90 + 180});
  // LED floor (instanced, recoloured to the beat)
  const N = 8, tile = new T.InstancedMesh(new T.BoxGeometry(1.42, 0.06, 1.42), new T.MeshBasicMaterial({color: 0xffffff, toneMapped: false}), N * N), M = new T.Matrix4(), C = new T.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { M.makeTranslation(-158 + 0.75 + i * 1.5, 0.05, 67 + 0.75 + j * 1.5); tile.setMatrixAt(i * N + j, M); tile.setColorAt(i * N + j, C.set(0x220033)); }
  G.add(tile); const PAL = [0xff2fc8, 0x2ff3ff, 0xffe14a, 0x6aff5a, 0xff7a2a, 0x8a5bff];
  let lastB = -1; TICKS.push((dt, t, b) => { const bi = Math.floor(b); if (bi === lastB) return; lastB = bi; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = (bi % 4 === 0) ? (i + j + bi) : (bi % 4 === 2 ? Math.abs(i - 3.5) + Math.abs(j - 3.5) + bi : (i * 3 + j * 5 + bi * 7)); tile.setColorAt(i * N + j, C.set(PAL[Math.floor(k) % PAL.length]).multiplyScalar(((i + j + bi) % 3 === 0) ? 0.35 : 1)); } tile.instanceColor.needsUpdate = true; });
  // beams + mirror ball
  const beams = []; for (let i = 0; i < 6; i++) { const g = new T.ConeGeometry(1.6, 8.2, 18, 1, true); g.translate(0, -4.1, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({color: PAL[i], transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false}));
    m.position.set(-158 + i * 2.6, 8.4, i % 2 ? 66 : 80); G.add(m); beams.push(m); }
  const mbT = canvasTex(T, 256, 128, (g, w, h) => { const rr = rng(4); for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const v = 120 + rr() * 135 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 10 > 255 ? 255 : v + 10) + ')'; g.fillRect(i * 8, j * 8, 7, 7); } });
  const ball = new T.Mesh(new T.SphereGeometry(0.75, 20, 14), new T.MeshBasicMaterial({map: mbT, toneMapped: false})); ball.position.set(-152, 7.2, 73); G.add(ball);
  const turn = []; for (const z of [72.25, 73.75]) { const vt = canvasTex(T, 128, 128, (g) => { g.fillStyle = '#111'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; for (let k = 20; k < 62; k += 5) { g.beginPath(); g.arc(64, 64, k, 0, 7); g.stroke(); } g.fillStyle = z < 73 ? '#ff5fd2' : '#7ff6ff'; g.beginPath(); g.arc(64, 64, 18, 0, 7); g.fill(); });
    const m = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.04, 24), [new T.MeshLambertMaterial({color: 0x111111}), new T.MeshBasicMaterial({map: vt}), new T.MeshLambertMaterial({color: 0x111111})]); m.position.set(-164.6, 2.12, z); G.add(m); turn.push(m); }
  TICKS.push((dt, t, b) => { const ph = b * Math.PI / 2; beams.forEach((m, i) => { m.rotation.x = Math.sin(ph * 0.25 + i) * 0.55; m.rotation.z = Math.cos(ph * 0.25 + i * 1.7) * 0.55; }); ball.rotation.y += dt * 0.6; turn.forEach(m => m.rotation.y += dt * 3.5); });
  // DJ + dancing crowd
  const dj = crowd(T, G, (k, f) => dancer(k, f, {skin: 0x7a4a2e, hair: 0x111111, hairStyle: 'short', top: 0xf4f4f4, bottom: 0x22222e, male: true, headphones: true}), [{x: -166.2, z: 73, y: 1, ry: Math.PI / 2, ph: 0, amp: 0.07}]);
  const cfg = [[{skin: 0xc68e5e, hair: 0x2a1c12, hairStyle: 'pony', top: 0xff5fd2, bottom: 0x23233a, up: true}, 0], [{skin: 0x8d5a3b, hair: 0x111111, hairStyle: 'short', top: 0x2ff3ff, bottom: 0x1b2a4a, male: true, up: true, cap: 0xffe14a}, 1],
    [{skin: 0xf0c8a0, hair: 0x8a5a2a, hairStyle: 'bob', top: 0xffe14a, bottom: 0x3a2a5a, dress: true}, 2], [{skin: 0x5a3a26, hair: 0x111111, hairStyle: 'long', top: 0x6aff5a, bottom: 0x24243a, up: true}, 3]];
  const crowds = cfg.map(([o, k]) => { const sp = []; for (let i = 0; i < 5; i++) { const a = (i * 5 + k) / 20 * Math.PI * 2, rr = 2.2 + ((i + k) % 3) * 1.3; sp.push({x: -152 + Math.cos(a) * rr, z: 73 + Math.sin(a) * rr, ry: -a + Math.PI / 2 + Math.PI, ph: i + k}); } return crowd(T, G, (kk, f) => dancer(kk, f, o), sp, {amp: 0.14, lean: 0.08}); });
  TICKS.push((dt, t, b) => { const k = Math.sin(b * Math.PI); dj.tick(t, Math.abs(k)); crowds.forEach((c, i) => c.tick(t, Math.abs(Math.sin(b * Math.PI + i * 0.6)))); });
}

/* ---------------- 1893 World's Columbian Exposition ---------------- */
function buildFair(W, r) {
  const Wh = 0xf3efe4, Gd = 0xd9a93a, St = 0xd8d2c2;
  W.b(220, 0.06, 260, 0xd6cfbd, [0, 0, 225]);   // fair promenades
  W.b(70, 0.06, 130, 0xd6cfbd, [-72, 0, 398]); W.b(16, 0.06, 60, 0xd6cfbd, [-30, 0, 352]);   // the Midway
  const basin = new T.Mesh(new T.PlaneGeometry(44, 140), new T.MeshPhongMaterial({color: 0x3f7fa8, shininess: 100, specular: 0xbfd8ea})); basin.rotation.x = -Math.PI / 2; basin.position.set(0, 0.12, 220); G.add(basin);
  W.b(48, 0.5, 2, St, [0, 0, 149]); W.b(48, 0.5, 2, St, [0, 0, 291]); W.b(2, 0.5, 142, St, [-23, 0, 220]); W.b(2, 0.5, 142, St, [23, 0, 220]); SOL.add(-24, 148, 24, 292);
  // entrance gate
  for (const x of [-26, 14]) { W.b(5, 14, 5, Wh, [x, 0, 110]); W.b(6, 1.2, 6, St, [x, 14, 110]); W.sph(1.6, Gd, [x, 16.4, 110], null, 10); SOL.add(x - 2.6, 107.4, x + 2.6, 112.6); }
  W.b(46, 3, 3, Wh, [-6, 11, 110]);
  sign(T, G, ["1893 WORLD'S COLUMBIAN EXPOSITION", 'THE WHITE CITY  -  CHICAGO'], {w: 26, px: 1024, pxh: 150, bg: '#f3efe4', title: '#7a5a1a', fg: '#2a4a6a', font: 'Georgia, serif', p: [-6, 12.5, 111.6], ry: 180});
  sign(T, G, ["1893 WORLD'S COLUMBIAN EXPOSITION", 'THE WHITE CITY  -  CHICAGO'], {w: 26, px: 1024, pxh: 150, bg: '#f3efe4', title: '#7a5a1a', fg: '#2a4a6a', font: 'Georgia, serif', p: [-6, 12.5, 108.4]});
  // palaces both sides of the Court of Honor, with colonnades facing the basin
  const palace = (x0, x1, z0, z1, hh, face, name) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; W.b(w, hh, d, Wh, [cx, 0, cz]); W.b(w + 1, 1.2, d + 1, St, [cx, hh, cz]); SOL.add(x0 - 3, z0, x1 + 3, z1);
    const fx = face > 0 ? x1 + 2.2 : x0 - 2.2; for (let z = z0 + 3; z <= z1 - 3; z += 6) { W.cyl(0.75, 0.85, 13, Wh, [fx, 6.9, z], 10); W.b(1.9, 0.4, 1.9, St, [fx, 0, z]); }
    W.b(3.6, 1.6, d, Wh, [fx, 13.4, cz]); pediment(T, W, fx, 15, cz, 26, 7, 4, 'x', Wh); W.b(1, 4, 6, Gd, [fx + face * 1.2, 15.2, cz]);
    for (let z = z0 + 10; z < z1; z += 30) { W.sph(3.5, Wh, [cx, hh + 1, z], [1, 0.8, 1], 10); W.sph(0.8, Gd, [cx, hh + 4, z], null, 8); }
    sign(T, G, [name], {w: 16, px: 1024, pxh: 110, bg: '#f3efe4', title: '#6a4a14', font: 'Georgia, serif', p: [fx + face * 1.85, 11.2, cz], ry: face * 90}); };
  palace(30, 76, 150, 218, 20, -1, 'MANUFACTURES & LIBERAL ARTS'); palace(30, 70, 228, 296, 18, -1, 'ELECTRICITY BUILDING');
  palace(-76, -30, 150, 218, 20, 1, 'AGRICULTURE BUILDING'); palace(-70, -30, 228, 296, 18, 1, 'MACHINERY HALL');
  // Administration Building: golden dome at the far end of the basin
  W.b(64, 18, 40, Wh, [0, 0, 322]); W.b(66, 1.4, 42, St, [0, 18, 322]); for (let x = -27; x <= 27; x += 6) W.cyl(0.8, 0.9, 18, Wh, [x, 9, 300.5], 10); pediment(T, W, 0, 19.4, 301.5, 30, 7, 3, 'z', Wh);
  W.cyl(17, 18, 16, Wh, [0, 27.4, 322], 16); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; W.cyl(0.6, 0.6, 14, St, [Math.sin(a) * 18.3, 27.4, 322 + Math.cos(a) * 18.3], 6); }
  W.add(new T.SphereGeometry(17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), Gd, [0, 35.4, 322], null, [1, 1.35, 1]); W.cyl(2.2, 2.6, 6, Gd, [0, 61, 322], 10); W.sph(1.4, Gd, [0, 65, 322], null, 8); SOL.add(-34, 300, 34, 344);
  // Statue of the Republic (gilded, arms raised: globe + eagle and a staff)
  W.b(7, 5, 7, St, [0, 0, 166]); W.cyl(1.7, 3.2, 13, Gd, [0, 11.5, 166], 14); W.cyl(1.35, 1.75, 4, Gd, [0, 19.8, 166], 10); W.sph(1.15, Gd, [0, 22.2, 166], null, 10);
  beam(T, W, [1.3, 21.2, 166], [3.4, 25.8, 166], 0.8, Gd); beam(T, W, [-1.3, 21.2, 166], [-3.5, 25.8, 166], 0.8, Gd); W.sph(1, Gd, [3.8, 26.4, 166], null, 10); W.cone(0.9, 1.2, Gd, [3.8, 27.8, 166], 6);
  beam(T, W, [-3.6, 19, 166], [-3.9, 30, 166], 0.22, Gd); W.sph(0.5, Gd, [-3.9, 30.4, 166], null, 8);
  for (let z = 156; z <= 284; z += 16) for (const x of [-27, 27]) lamp(W, x, z, 6, 0xfff6d8);
  for (let i = 0; i < 6; i++) { W.b(1.2, 0.8, 1.2, St, [-36 + i * 2, 0, 120]); }
  // the 1893 Ferris Wheel on the Midway: 76 m wheel, 36 cars, two steel towers; turns slowly
  const FX = -80, FY = 44, FZ = 392, R = 38, Steel = 0x6f5a46;
  for (const sx of [-6, 6]) for (const sz of [-20, 20]) beam(T, W, [FX + sx * 1.2, 0, FZ + sz], [FX + sx, FY, FZ], 1.1, Steel);
  for (const sx of [-6, 6]) { beam(T, W, [FX + sx * 1.1, 14, FZ - 13.6], [FX + sx * 1.1, 14, FZ + 13.6], 0.6, Steel); beam(T, W, [FX + sx * 1.05, 28, FZ - 7.3], [FX + sx * 1.05, 28, FZ + 7.3], 0.6, Steel); }
  W.cyl(1.0, 1.0, 15, 0x3a3a3a, [FX, FY, FZ], 12, [0, 0, 90]); SOL.add(FX - 9, FZ - 22, FX + 9, FZ + 22);
  W.b(10, 4, 14, 0xe8dcc0, [FX + 16, 0, FZ + 30]); sign(T, G, ['FERRIS WHEEL', 'George W. G. Ferris - 1893'], {w: 8, px: 1024, pxh: 220, bg: '#6a2a1a', title: '#ffd76a', font: 'Georgia, serif', p: [FX + 21.1, 5.8, FZ + 30], ry: 90});
  const WK = kit(T); const torus = (rr) => { for (const x of [-3.7, 3.7]) WK.add(new T.TorusGeometry(rr, 0.42, 5, 72), 0x7a6450, [x, 0, 0], [0, 90, 0]); };
  torus(R); torus(R - 7);
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, cy = Math.cos(a), cz = Math.sin(a); for (const x of [-3.7, 3.7]) { beam(T, WK, [x * 0.4, cy * 1.2, cz * 1.2], [x, cy * R, cz * R], 0.14, 0x8a7a68); beam(T, WK, [x, cy * (R - 7), cz * (R - 7)], [x, Math.cos(a + 0.087) * R, Math.sin(a + 0.087) * R], 0.2, 0x7a6450); }
    beam(T, WK, [-3.7, cy * R, cz * R], [3.7, cy * R, cz * R], 0.3, 0x5a4a3a); }
  WK.cyl(2.4, 2.4, 9, 0x4a3a2e, [0, 0, 0], 12, [0, 0, 90]);
  const wheel = WK.build(); wheel.position.set(FX, FY, FZ); G.add(wheel);
  const CK = kit(T); CK.box(6.2, 2.8, 3.6, 0xe9d8a6, [0, -1.6, 0]); CK.box(6.3, 0.9, 3.7, 0x2a3a4a, [0, -0.9, 0]); CK.box(6.6, 0.35, 4, 0x8a2a1a, [0, 1.2, 0]); CK.sph(0.5, 0xd9a93a, [0, 1.6, 0], null, 6);
  const cb = CK.build(), cars = new T.InstancedMesh(cb.geometry, cb.material, 36); cars.frustumCulled = false; G.add(cars); const M = new T.Matrix4();
  let ang = 0; const wheelTick = dt => { ang += dt * Math.PI * 2 / 90; wheel.rotation.x = ang; for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2 + ang; M.makeTranslation(FX, FY + Math.cos(a) * (R + 0.2) - 1.4, FZ + Math.sin(a) * (R + 0.2)); cars.setMatrixAt(k, M); } cars.instanceMatrix.needsUpdate = true; };
  wheelTick(0); TICKS.push(wheelTick);
  // 1893 visitors
  crowd(T, G, (k, f) => dancer(k, f, {skin: 0xf0c8a0, hair: 0x6a4a2a, hairStyle: 'bob', top: 0x6a2a4a, bottom: 0x4a2a3a, dress: true, bonnet: 0xf2e6c8}), [{x: -14, z: 140, ry: 3}, {x: 12, z: 150, ry: 2.5}, {x: -30, z: 190, ry: 1}, {x: 26, z: 205, ry: 4}, {x: -60, z: 236, ry: 0.4}, {x: -18, z: 300, ry: 3}], {amp: 0.02, speed: 1.5});
  crowd(T, G, (k, f) => dancer(k, f, {skin: 0xe0b48a, hair: 0x2a1c12, hairStyle: 'short', top: 0x2a2a34, bottom: 0x23232a, male: true, tophat: true}), [{x: -12, z: 142, ry: 3.2}, {x: 14, z: 152, ry: 2.2}, {x: -28, z: 260, ry: 1.2}, {x: 27, z: 240, ry: 4.4}, {x: -70, z: 225, ry: 1.6}, {x: 16, z: 296, ry: 3}], {amp: 0.02, speed: 1.5});
  board(T, G, "1893 World's Columbian Exposition", "In 1893 Chicago hosted a World's Fair celebrating 400 years since Columbus reached the Americas. Its gleaming white Beaux-Arts palaces around the Court of Honor earned the name the White City, lit at night by new electric lights. Daniel Chester French's gilded Statue of the Republic rose 65 feet over the Grand Basin, and George Ferris built a giant wheel - 264 feet tall, with 36 cars that each carried up to 60 riders - to rival the Eiffel Tower. About 27 million visits were made in six months!", {p: [-4.0, 1.7, 129.3], w: 2.6, ry: 211});
}

/* ---------------- room plumbing ---------------- */
function travel() {
  const P = (s, extra) => post(button, ROOT, SPOTS[s], [['Return to Raynham (Earth)', () => go('earth'), '#9ffcff']].concat(extra || [], [
    ['Millennium Park', () => go('park')], ['House music club', () => go('house'), '#ff9be6'], ["1893 World's Fair", () => go('fair'), '#f3e2a8'], ['Lakefront', () => go('lake')], ['Go to Detroit', () => go('detroit'), '#b9d4ff']].filter(x => !x[0].startsWith(SPOTS[s].label.slice(0, 6)))));
  P('park'); P('fair'); P('lake');
  const hb = P('house', [['House music: ON', () => music(), '#ffe14a']]); musicBtns.push(hb[1]);
}
const ROOM = {
  env: ENV, spawn: {x: SPOTS.park.x, y: 0, z: SPOTS.park.z, yaw: SPOTS.park.yaw},
  ground: () => 0,
  blocked: (x, z) => !!(SOL && !(window.JFVR && JFVR.fly) && SOL.hit(x, z)),
  async mount(sceneEl, rootEl, ctx) {
    T = ctx.THREE; CTX = ctx; ROOT = rootEl; SC = sceneEl; TICKS = []; musicBtns.length = 0; near = 9;
    G = new T.Group(); G.name = 'chicago'; rootEl.object3D.add(G); const t0 = performance.now();
    build(); travel(); BEAT = new Beat('house');
    const cam = new T.Vector3(), loc = new T.Vector3(); let t = 0, fb = 0;
    animate(rootEl, dt => { t += dt; const bb = BEAT && BEAT.beat(); fb = bb != null ? bb : fb + dt * 124 / 60; for (const f of TICKS) f(dt, t, fb);
      const c = document.querySelector('[camera]'); if (!c) return; c.object3D.getWorldPosition(cam); loc.copy(cam); rootEl.object3D.worldToLocal(loc);
      const {x0, x1, z0, z1} = CLUB; const dx = Math.max(x0 - loc.x, 0, loc.x - x1), dz = Math.max(z0 - loc.z, 0, loc.z - z1); near = Math.hypot(dx, dz);
      if (musicOn && near < 25) { if (!BEAT.on) BEAT.start(); BEAT.setLevel(near < 0.5 ? 0.6 : 0.6 * Math.max(0, 1 - near / 25)); } else if (BEAT.on && near >= 25) BEAT.stop(); });
    HUD = hud2d('gl-hud', 'Chicago', [['Return to Raynham', () => go('earth'), '#9ffcff'], ['Park & skyline', () => go('park')], ['House music club', () => go('house'), '#ff9be6'], ["1893 World's Fair", () => go('fair'), '#f3e2a8'], ['Lakefront', () => go('lake')], ['Detroit', () => go('detroit'), '#b9d4ff'], ['House music: ON', () => music(), '#ffe14a', 'music']]);
    musicBtns.push(HUD.btns.music); labelMusic();
    const s = spotFor(ctx.opts && ctx.opts.spot); ROOM.spawn = {x: s.x, y: 0, z: s.z, yaw: s.yaw};
    let tris = 0, meshes = 0; G.traverse(o => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); } });
    console.log('chicago: built ' + meshes + ' meshes, ' + (tris | 0) + ' tris, ' + Math.round(performance.now() - t0) + ' ms, spot ' + s.name);
    setTimeout(level, 80); if (ctx.toast) ctx.toast('Welcome to Chicago! ' + s.label);
  },
  unmount() { if (BEAT) BEAT.dispose(); BEAT = null; if (HUD) HUD.remove(); HUD = null;
    if (G) { G.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map) m.map.dispose(); if (m.envMap) m.envMap.dispose(); m.dispose(); }); if (o.userData.rt) o.userData.rt.dispose(); }); if (G.parent) G.parent.remove(G); }
    G = null; CTX = null; ROOT = null; SC = null; TICKS = []; SOL = null; }
};
window.FP_CHICAGO_ROOM = {go, music, spotFor, SPOTS, get beat() { return BEAT; }};
export default ROOM;
if (window.FP_ROOMS && window.FP_ROOMS.register) window.FP_ROOMS.register('chicago', ROOM);
