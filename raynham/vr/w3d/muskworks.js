/* SpaceX / Tesla / xAI facilities at their real places (Nov 30 2026: "build terafab ... where it is to be built in texas", "and also the
   starmind facility", "build starbase", "and other major spacex / tesla facilities").
   Where: each site is built around its real latitude / longitude (data origin `o`). Buildings, storage tanks, roads, water, aprons, parking
   and land cover come from OpenStreetMap (ODbL, (c) OpenStreetMap contributors), pre-baked into /raynham/vr/w3d/muskworks/<id>.json plus two
   ground images (<id>-near.webp, ~2 km either side; <id>-far.webp, 9 km either side). Hand-built hero pieces on top: Starbase's two
   integration towers with Mechazilla chopsticks, OLMs, Starship + Super Heavy, LC-39A's Falcon 9 / FSS / Starship tower, B1019 at Hawthorne,
   the AI1 Starmind satellite, building name signs (text only, no logos), and two clearly marked CONCEPTS for places not yet built:
   Terafab (Grimes County, former Gibbons Creek power-plant site) and the Gigasat Factory (SpaceX Bastrop, Starmind's AI1 satellites).
   Stage: one site at a time is built at world (200000, Y0, -200000), the same point Real Earth pins its free anchor to (RE.goGeo), so with
   Real Earth on the Google tiles of the real place stream in around it (Y0 = ground elevation + geoid, cutouts drop Google's copy inside
   the modelled core); with Real Earth off it stands on its own ground images at Y0 = 0.
   LOD: nothing is fetched or built until you go to a site (?spot=<id>, Go to > Space > SpaceX · Tesla · xAI); leaving (going home, or more
   than 25 km away) disposes it. Raynham itself is untouched. Registry for the globe: W3D.geoSites / W3D.muskWorks.SITES (real lat/lon).
   Public facts only (sources: spacex.com, tesla.com, Reuters, TechCrunch, Electrek, KBTX, KVUE, Tom's Hardware, Wikipedia, OSM), checked Nov 30 2026. */
(function () {
'use strict';
const W3D = window.W3D = window.W3D || {};
const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
const BASE = '/raynham/vr/w3d/muskworks/', VER = '1';
const ORG = {x: 200000, z: -200000};
const D2R = Math.PI / 180;
const kxy = la => ({kx: 111412.84 * Math.cos(la * D2R) - 93.5 * Math.cos(3 * la * D2R), ky: 111132.954 - 559.822 * Math.cos(2 * la * D2R)});
const OSM = 'Map data (c) OpenStreetMap contributors (ODbL)';
/* id, co, menu label, name, data origin [lat, lon], ground elevation m, EGM96 geoid m, spots, board */
const SITES = [
 {id: 'starbase', co: 'SpaceX', label: 'Starbase, Texas', name: 'Starbase', o: [25.9915, -97.1710], elev: 3, N: -22.8,
  spots: {'starbase': {x: 1120, z: -470, tx: 1480, tz: -560}, 'starbase-pad': {x: 1585, z: -440, tx: 1662, tz: -512, pitch: 0.32},
    'starbase-build': {x: -1290, z: 770, tx: -1700, tz: 520, pitch: 0.12}, 'starbase-air': {x: -160, z: 1250, y: 640, tx: -100, tz: 0}},
  cuts: [[1500, -580, 420], [-1650, 500, 520]],
  board: ['Starbase, Texas - SpaceX', ['SpaceX\'s Starship factory and launch site at Boca Chica, on the Gulf coast at the southern tip of Texas, about 30 km east of Brownsville. Starbase became an incorporated city in May 2025.',
    'Build site (west): Starfactory and Mega Bays 1 and 2, where Super Heavy boosters and Starships are built and stacked, plus the Gigabay under construction (about 116 m tall).',
    'Launch site (east, by the beach): Pad A and Pad B, each with an integration tower about 145 m tall. Their "chopsticks" arms (Mechazilla) stack the rockets and catch returning boosters - first done on October 13, 2024 with Booster 12 on Flight 5.',
    'Starship on Super Heavy stands about 123 m tall: the largest and most powerful rocket ever flown.'], OSM + '. Hero models are simplified.']},
 {id: 'terafab', co: 'Tesla + SpaceX', label: 'Terafab (planned), Texas', name: 'Terafab', o: [30.6181, -96.0822], elev: 83, N: -28.1, concept: true,
  spots: {'terafab-texas': {x: -560, z: 1180, tx: -700, tz: 250, pitch: 0.06}, 'terafab-air': {x: -300, z: 1900, y: 560, tx: -560, tz: 300}},
  cuts: [[-500, 450, 900]],
  board: ['Terafab - Grimes County, Texas (planned)', ['A Tesla + SpaceX advanced AI-chip complex, first announced in March 2026. On August 6, 2026 the companies said it will be built here, at the Gibbons Creek Reservoir in Grimes County (the former Gibbons Creek coal power-plant site, 12824 FM 244, Anderson), with an initial phase of about $16.8 billion and more than 100 million square feet of manufacturing planned.',
    'Plan: make, package and test advanced logic and memory chips in one place - edge / inference chips for Optimus and Cybercab, and high-power chips for SpaceX\'s space-based data centers (Starmind). Water comes from the reservoir, not groundwater; the site makes its own power with on-site gas plants (county agreement, June 2026).',
    'Status (Nov 2026): land being cleared along Highway 30 / Timberwolf Trail. CONCEPT MODEL: the real building design is not public - halls, power plant and layout here are illustrative only.'], 'Sources: SpaceX, Reuters, TechCrunch, Electrek, KBTX (2026). ' + OSM]},
 {id: 'gigasat', co: 'SpaceX', label: 'Starmind: Gigasat Factory, Bastrop', name: 'Starmind - Gigasat Factory', o: [30.1560, -97.4068], elev: 120, N: -27.3, concept: true,
  spots: {'starmind-gigasat': {x: -470, z: -40, tx: 70, tz: -173, pitch: 0.05}, 'starmind-air': {x: -900, z: 1100, y: 480, tx: 0, tz: -50}},
  cuts: [[0, 0, 950]],
  board: ['Starmind - SpaceX Gigasat Factory, Bastrop, Texas', ['Starmind is SpaceX\'s planned constellation of solar-powered AI data-center satellites. The first design, AI1, has a 75 m wingspan, a 30 m deployed height and up to 250 kW of peak AI compute; heat radiates straight into space and laser links carry results to Earth through Starlink.',
    'The Gigasat Factory is being built here at SpaceX\'s Bastrop campus (FM 1209, beside the Starlink factory): about 11 million sq ft on ~1,000 acres to make solar cells, circuit boards and the AI1 satellites themselves - thousands a year, starting as soon as late 2027. Starship carries them to orbit.',
    'Shown: the existing Starlink factory (from OpenStreetMap), a full-size AI1 model on a display mast, and CONCEPT halls for the new factory (illustrative - the real layout is not public).'], 'Sources: spacex.com/spacexai/starmind, Tom\'s Hardware, KVUE (2026). ' + OSM]},
 {id: 'gigatexas', co: 'Tesla', label: 'Giga Texas, Austin', name: 'Tesla Giga Texas', o: [30.2219, -97.6188], elev: 132, N: -27.1,
  spots: {'giga-texas': {x: -360, z: 60, tx: 0, tz: 100, pitch: 0.1}, 'giga-texas-air': {x: -1200, z: 1100, y: 520, tx: 0, tz: 50}},
  cuts: [[0, 100, 750]],
  board: ['Tesla Gigafactory Texas - Austin', ['On the Colorado River east of Austin, beside State Highway 130. Tesla\'s headquarters since December 2021; the factory opened with the "Cyber Rodeo" on April 7, 2022.',
    'The main building has more than 10 million sq ft of floor space and builds Model Y and Cybertruck (deliveries from November 30, 2023). Also on the campus: the Cortex AI training clusters, a battery cathode plant, and the advanced-technology research chip fab that Tesla began in April 2026 as a precursor to Terafab.'], OSM + ' (building names as mapped).']},
 {id: 'giganevada', co: 'Tesla', label: 'Giga Nevada, Reno', name: 'Tesla Giga Nevada', o: [39.5404, -119.4391], elev: 1436, N: -23.9,
  spots: {'giga-nevada': {x: -380, z: 300, tx: -71, tz: 208, pitch: 0.08}, 'giga-nevada-air': {x: -1100, z: 1000, y: 520, tx: -150, tz: 0}},
  cuts: [[-200, -150, 800]],
  board: ['Tesla Gigafactory Nevada', ['In the Tahoe-Reno Industrial Center, Storey County, about 30 km east of Reno at 1,400 m up in the high desert. Construction began in 2014; it was Tesla\'s first Gigafactory.',
    'It makes battery cells (with Panasonic), battery packs, energy-storage products and drive units. The Tesla Semi factory is next door (to the north-west here).'], OSM]},
 {id: 'gigaberlin', co: 'Tesla', label: 'Giga Berlin, Germany', name: 'Tesla Giga Berlin-Brandenburg', o: [52.3972, 13.7948], elev: 49, N: 39.4,
  spots: {'giga-berlin': {x: -700, z: 60, tx: 0, tz: 0, pitch: 0.06}, 'giga-berlin-air': {x: -1300, z: 1200, y: 560, tx: 100, tz: 0}},
  cuts: [[250, 0, 950]],
  board: ['Tesla Gigafactory Berlin-Brandenburg', ['In Grunheide, south-east of Berlin, among the pine forests of Brandenburg. Tesla\'s first European factory, opened on March 22, 2022.',
    'It builds the Model Y; battery-pack and drive-unit production halls sit beside the main vehicle plant.'], OSM]},
 {id: 'gigashanghai', co: 'Tesla', label: 'Giga Shanghai, China', name: 'Tesla Giga Shanghai', o: [30.8739, 121.7694], elev: 4, N: 12.5,
  spots: {'giga-shanghai': {x: -380, z: -250, tx: -51, tz: -312, pitch: 0.06}, 'giga-shanghai-air': {x: -1200, z: 900, y: 520, tx: -50, tz: 0}},
  cuts: [[-80, 40, 900]],
  board: ['Tesla Gigafactory Shanghai', ['In the Lingang area of Pudong, Shanghai. Construction began in January 2019 and the first cars were delivered that December - built in under a year.',
    'Phase 1 (north) and Phase 2 (south) build Model 3 and Model Y. It has been Tesla\'s highest-volume factory.'], OSM]},
 {id: 'fremont', co: 'Tesla', label: 'Tesla Fremont Factory', name: 'Tesla Fremont Factory', o: [37.4927, -121.9415], elev: 14, N: -31.7,
  spots: {'tesla-fremont': {x: -600, z: -60, tx: -212, tz: -223, pitch: 0.06}, 'tesla-fremont-air': {x: -1000, z: 900, y: 480, tx: -100, tz: -50}},
  cuts: [[-120, -60, 700]],
  board: ['Tesla Factory - Fremont, California', ['The former General Motors / NUMMI (GM-Toyota) car plant, bought by Tesla in 2010. Model S production began here in 2012.',
    'It builds Model S, Model 3, Model X and Model Y - for years Tesla\'s main American car factory.'], OSM]},
 {id: 'hawthorne', co: 'SpaceX', label: 'SpaceX HQ, Hawthorne', name: 'SpaceX Headquarters', o: [33.9205, -118.3279], elev: 23, N: -35.8,
  spots: {'spacex-hawthorne': {x: 150, z: 140, tx: 60, tz: 20, pitch: 0.2}, 'spacex-hawthorne-air': {x: 500, z: 700, y: 360, tx: 0, tz: 0}},
  cuts: [[0, 0, 420]],
  board: ['SpaceX Headquarters - Hawthorne, California', ['1 Rocket Road, beside Hawthorne Municipal Airport in the Los Angeles area. The main building once made Boeing 747 fuselage sections for Northrop.',
    'SpaceX builds Falcon and Dragon hardware and runs mission control here. Out front stands B1019, the first orbital-class rocket booster ever to land (December 21, 2015).'], OSM]},
 {id: 'lc39a', co: 'SpaceX', label: 'Kennedy LC-39A, Florida', name: 'Launch Complex 39A', o: [28.6083, -80.6041], elev: 21, N: -29.9,
  spots: {'ksc-39a': {x: 130, z: 300, tx: 120, tz: 0, pitch: 0.18}, 'ksc-39a-air': {x: 600, z: 1100, y: 460, tx: 120, tz: 50}},
  cuts: [[120, 120, 520]],
  board: ['Launch Complex 39A - Kennedy Space Center, Florida', ['Apollo 11 lifted off from this pad on July 16, 1969, and Space Shuttles flew from it from 1981 to 2011.',
    'SpaceX leased it in 2014. Falcon 9 and Falcon Heavy launch here, including the first crewed Crew Dragon flight (Demo-2, May 30, 2020). Beside the Falcon pad and its fixed service structure stands a Starship launch tower.'], OSM + '. Hero models are simplified.']},
 {id: 'robertsroad', co: 'SpaceX', label: 'Roberts Road / HangarX, Florida', name: 'SpaceX Roberts Road', o: [28.5464, -80.6658], elev: 3, N: -29.8,
  spots: {'spacex-roberts-road': {x: 260, z: 300, tx: 60, tz: 250, pitch: 0.12}, 'spacex-roberts-road-air': {x: 700, z: 900, y: 380, tx: 0, tz: 300}},
  cuts: [[-100, 300, 450]],
  board: ['SpaceX Roberts Road - Merritt Island, Florida', ['SpaceX\'s Florida operations area beside Kennedy Space Center. HangarX and Hangar X2 store and refurbish Falcon boosters between flights.',
    'The tall building under construction is the Florida Gigabay, for building and stacking Starships on the Space Coast.'], OSM]},
 {id: 'mcgregor', co: 'SpaceX', label: 'McGregor test site, Texas', name: 'SpaceX McGregor', o: [31.4000, -97.4600], elev: 245, N: -28.6,
  spots: {'spacex-mcgregor': {x: -140, z: -640, tx: -291, tz: -800, pitch: 0.06}, 'spacex-mcgregor-air': {x: 400, z: 900, y: 650, tx: 0, tz: 0}},
  cuts: [[0, 0, 900]],
  board: ['SpaceX Rocket Development and Test Facility - McGregor, Texas', ['Near Waco, on a former Beal Aerospace test site that SpaceX has used since 2003.',
    'Merlin and Raptor engines are fired here on their test stands before they fly; the Raptor stands are at the north end.'], OSM]},
 {id: 'colossus', co: 'xAI', label: 'xAI Colossus, Memphis', name: 'xAI Colossus', o: [35.0597, -90.1576], elev: 62, N: -28.3,
  spots: {'xai-colossus': {x: -130, z: 140, tx: 131, tz: -18, pitch: 0.06}, 'xai-colossus-air': {x: -500, z: 600, y: 300, tx: 100, tz: 0}},
  cuts: [[130, -20, 330]],
  board: ['xAI Colossus - Memphis, Tennessee', ['xAI\'s AI supercomputer, built inside a former Electrolux factory in south Memphis.',
    'It came online in 2024 after about 122 days of construction, starting with 100,000 Nvidia H100 GPUs, and has grown since; it trains the Grok models.'], OSM]}
];
SITES.forEach(s => Object.assign(s, kxy(s.o[0])));

/* ---------- geometry kit: everything merged into one buffer per material ---------- */
function Kit() { this.b = {}; }
Kit.prototype.g = function (k) { return this.b[k] || (this.b[k] = {p: [], n: [], c: [], u: []}); };
Kit.prototype.tri = function (k, a, b, c, n, col, ua, ub, uc) { const g = this.g(k); col = col || [1, 1, 1];
  g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) { g.n.push(n[0], n[1], n[2]); g.c.push(col[0], col[1], col[2]); }
  g.u.push(ua ? ua[0] : 0, ua ? ua[1] : 0, ub ? ub[0] : 0, ub ? ub[1] : 0, uc ? uc[0] : 0, uc ? uc[1] : 0); };
Kit.prototype.quad = function (k, a, b, c, d, col, uv) { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
  uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(k, a, b, c, n, col, uv[0], uv[1], uv[2]); this.tri(k, a, c, d, n, col, uv[0], uv[2], uv[3]); };
// box centred at (x, y0..y1, z), size sx x sz, turned ry radians about y
Kit.prototype.box = function (k, x, y0, z, sx, h, sz, ry, col, skipBottom) { const c = Math.cos(ry || 0), s = Math.sin(ry || 0), hx = sx / 2, hz = sz / 2, y1 = y0 + h;
  const P = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c];
  const A = P(-hx, 0, -hz), B = P(hx, 0, -hz), C = P(hx, 0, hz), Dd = P(-hx, 0, hz), at = (p, y) => [p[0], y, p[2]];
  this.quad(k, at(Dd, y0), at(C, y0), at(C, y1), at(Dd, y1), col, [[0, 0], [sx, 0], [sx, h], [0, h]]); this.quad(k, at(B, y0), at(A, y0), at(A, y1), at(B, y1), col, [[0, 0], [sx, 0], [sx, h], [0, h]]);
  this.quad(k, at(C, y0), at(B, y0), at(B, y1), at(C, y1), col, [[0, 0], [sz, 0], [sz, h], [0, h]]); this.quad(k, at(A, y0), at(Dd, y0), at(Dd, y1), at(A, y1), col, [[0, 0], [sz, 0], [sz, h], [0, h]]);
  this.quad(k, at(Dd, y1), at(C, y1), at(B, y1), at(A, y1), col); if (!skipBottom) this.quad(k, at(A, y0), at(B, y0), at(C, y0), at(Dd, y0), col); };
// beam between two points (square section w)
Kit.prototype.beam = function (k, a, b, w, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-3) return;
  const f = [d[0] / L, d[1] / L, d[2] / L], up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const rl = Math.hypot(r[0], r[1], r[2]); r = [r[0] / rl * w / 2, r[1] / rl * w / 2, r[2] / rl * w / 2];
  const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [r[0] * i + u[0] * j, r[1] * i + u[1] * j, r[2] * i + u[2] * j]);
  for (let i = 0; i < 4; i++) { const p = cs[i], q = cs[(i + 1) % 4]; this.quad(k, [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], col); } };
// cylinder / cone frustum around a vertical axis; colFn(angle) lets a side be another colour (Starship heat tiles)
Kit.prototype.cyl = function (k, x, y0, z, r0, r1, h, seg, col, caps, colFn) { const y1 = y0 + h;
  for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2, cc = colFn ? colFn(am) : col;
    const p00 = [x + r0 * Math.cos(a0), y0, z + r0 * Math.sin(a0)], p01 = [x + r0 * Math.cos(a1), y0, z + r0 * Math.sin(a1)], p10 = [x + r1 * Math.cos(a0), y1, z + r1 * Math.sin(a0)], p11 = [x + r1 * Math.cos(a1), y1, z + r1 * Math.sin(a1)];
    const sl = (r0 - r1) / h, nl = Math.hypot(1, sl), n = [Math.cos(am) / nl, sl / nl, Math.sin(am) / nl];
    this.tri(k, p01, p00, p10, n, cc, [a1 * r0, 0], [a0 * r0, 0], [a0 * r0, h]); if (r1 > 1e-4) this.tri(k, p01, p10, p11, n, cc, [a1 * r0, 0], [a0 * r0, h], [a1 * r0, h]);
    if (caps & 2 && r1 > 1e-4) this.tri(k, [x, y1, z], p11, p10, [0, 1, 0], col); if (caps & 1) this.tri(k, [x, y0, z], p00, p01, [0, -1, 0], col); } };
// flat polygon roof / floor (earcut via THREE.ShapeUtils)
Kit.prototype.poly = function (k, pts, y, col, down) { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); let tris; try { tris = THREE.ShapeUtils.triangulateShape(v, []); } catch (e) { return; }
  const cw = THREE.ShapeUtils.isClockWise(v);
  for (const t of tris) { let [a, b, c] = t.map(i => [pts[i][0], y, pts[i][1]]); // in (x, z) with z south, a CCW-from-above triangle has negative signed area in (x, z) math coords
    const cr = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if ((cr > 0) !== !!down) { const t2 = b; b = c; c = t2; }
    this.tri(k, a, b, c, [0, down ? -1 : 1, 0], col, [a[0], a[2]], [b[0], b[2]], [c[0], c[2]]); } };
Kit.prototype.flush = function (grp, M, name) { let n = 0; for (const k in this.b) { const d = this.b[k]; if (!d.p.length || !M[k]) continue; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
  g.computeBoundingSphere(); const m = new THREE.Mesh(g, M[k]); m.name = name + '-' + k; m.matrixAutoUpdate = false; m.updateMatrix(); grp.add(m); n += d.p.length / 9; } this.b = {}; return n; };
const hex = h => { const c = new THREE.Color(h); c.convertSRGBToLinear(); return [c.r, c.g, c.b]; };
const jit = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- materials (shared, made once) ---------- */
let MATS = null;
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; }
function mats() { if (MATS) return MATS;
  const ribs = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#e6e6e2'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(i, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(i + 3, 0, 1, h); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 3, w, 3); }, true); ribs.repeat.set(1 / 8, 1 / 4);   // 8 m x 4 m panels
  const office = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b6f80'; g.fillRect(0, 14, w, 26); g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < w; i += 16) g.fillRect(i, 14, 2, 26); }, true); office.repeat.set(1 / 6, 1 / 4.2);
  const solar = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#1d2b4d'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,190,230,0.45)'; g.lineWidth = 1; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let j = 0; j <= h; j += 16) { g.beginPath(); g.moveTo(0, j); g.lineTo(w, j); g.stroke(); } }, true); solar.repeat.set(1 / 6, 1 / 6);
  const L = o => new THREE.MeshLambertMaterial(Object.assign({vertexColors: true}, o));
  MATS = {wall: L({map: ribs}), office: L({map: office}), roof: L({}), plain: L({}), solar: L({map: solar}),
    steel: new THREE.MeshStandardMaterial({vertexColors: true, metalness: 0.85, roughness: 0.32}),
    dark: new THREE.MeshStandardMaterial({vertexColors: true, metalness: 0.3, roughness: 0.6}),
    glow: new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false})};
  return MATS; }
const PAL = {ind: hex('#d9d8d2'), off: hex('#dcd6cb'), house: hex('#c9b9a0'), cons: hex('#9aa0a6'), hangar: hex('#c8ccd0'), roofc: hex('#8f9296'), cont: hex('#5b7da8'), tank: hex('#e9ecee'),
  steel: hex('#c9ced3'), tower: hex('#5d646b'), conc: hex('#b9b6ae'), black: hex('#202326'), white: hex('#f4f5f6'), roof: hex('#c4c6c8'), roofd: hex('#9c9fa3'), blue: hex('#2a3a66'), dirt: hex('#a48a64'),
  orange: hex('#d8782f'), yellow: hex('#e6c34a'), red: hex('#c0392b'), crane: hex('#f2c230'), glass: hex('#6f8aa0'), green: hex('#4f7a3a')};
const WALLCOL = [PAL.ind, PAL.off, PAL.house, PAL.cons, PAL.hangar, PAL.roofc, PAL.cont];

/* ---------- OSM buildings + tanks ---------- */
function buildOSM(S, D, K) { const R = rnd(7); let nb = 0;
  S.foot = [];   // [x0, z0, x1, z1, h, pts] for collision
  for (const b of D.B) { const h = b[0], cl = b[1], mh = b[2] || 0; let pts = []; for (let i = 3; i < b.length; i += 2) pts.push([b[i], b[i + 1]]);
    if (pts.length < 3) continue; let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } if (A > 0) pts.reverse();
    const base = WALLCOL[cl] || PAL.ind, col = jit(base, 0.88 + R() * 0.16), key = cl === 1 || cl === 2 ? 'office' : 'wall';
    if (cl === 3) { // under construction: steel frame columns + a partial roof edge
      for (let i = 0; i < pts.length; i++) { const p = pts[i]; K.box('dark', p[0], mh, p[1], 1.2, h, 1.2, 0, PAL.tower); }
      const step = 18; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (let s = step; s < L - 4; s += step) { const t = s / L; K.box('dark', p[0] + (q[0] - p[0]) * t, mh, p[1] + (q[1] - p[1]) * t, 0.9, h, 0.9, 0, PAL.tower); }
        K.beam('dark', [p[0], h, p[1]], [q[0], h, q[1]], 1.1, PAL.tower); K.beam('dark', [p[0], h * 0.5, p[1]], [q[0], h * 0.5, q[1]], 0.7, PAL.tower); }
      K.poly('plain', pts, mh + 0.15, PAL.conc); }
    else { let u = 0;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        K.quad(key, [p[0], mh, p[1]], [q[0], mh, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], col, [[u, mh], [u + L, mh], [u + L, h], [u, h]]); u += L; }
      K.poly('roof', pts, h, cl === 5 ? jit(PAL.roofd, 0.95) : jit(PAL.roof, 0.9 + R() * 0.12)); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    if (cl !== 3 && cl !== 5 && mh < 1) S.foot.push([x0, z0, x1, z1, h, pts]); nb++; }
  for (const t of D.T) { const [x, z, r, h, kind] = t;
    if (kind === 1) { const top = Math.min(h, r * 6); K.cyl('steel', x, 0, z, r, r, h - (r > 3 ? r * 1.6 : 0), 20, PAL.steel, 1); if (r > 3) K.cyl('steel', x, h - r * 1.6, z, r, 0.4, r * 1.6, 20, PAL.steel, 0); }
    else { K.cyl('plain', x, 0, z, r, r, h, r > 6 ? 24 : 12, PAL.tank, 2); }
    S.foot.push([x - r, z - r, x + r, z + r, h, null, r]); }
  return nb; }

/* ---------- hero pieces ---------- */
// lattice launch tower: square w, height h, at (x, z); arms (chopsticks) point along (dx, dz) toward the mount
function tower(K, x, z, w, h, dx, dz, o) { o = o || {}; const hw = w / 2, col = PAL.tower, cs = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
  cs.forEach(c => K.beam('dark', [x + c[0], 0, z + c[1]], [x + c[0], h, z + c[1]], 1.6, col));
  const lv = 9; for (let y = lv; y <= h; y += lv) for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4];
    K.beam('dark', [x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], 0.8, col); K.beam('dark', [x + a[0], y - lv, z + a[1]], [x + b[0], y, z + b[1]], 0.5, col); }
  K.box('dark', x, h, z, w + 1, 2, w + 1, 0, col); K.beam('dark', [x, h + 2, z], [x, h + 14, z], 0.6, col);   // crown + lightning mast
  if (o.chop) { const L = Math.hypot(dx, dz), fx = dx / L, fz = dz / L, px = -fz, pz = fx, cy = o.chopY || h * 0.62, arm = o.arm || 36;
    K.box('dark', x + fx * (hw + 1.5), cy - 3, z + fz * (hw + 1.5), Math.abs(fx) > 0.5 ? 3 : w + 2, 8, Math.abs(fx) > 0.5 ? w + 2 : 3, 0, PAL.tower);   // carriage
    for (const s of [-1, 1]) { const a = [x + fx * (hw + 2) + px * s * (w / 2 + 1), cy, z + fz * (hw + 2) + pz * s * (w / 2 + 1)], b = [a[0] + fx * arm + px * s * 3.5, cy, a[2] + fz * arm + pz * s * 3.5];
      K.beam('dark', a, b, 2.6, PAL.tower); K.beam('dark', [a[0], cy - 1.6, a[2]], [b[0], cy - 1.6, b[2]], 1.2, PAL.yellow); K.box('dark', b[0], cy - 2.5, b[2], 3, 4, 3, 0, PAL.tower); }
    // ship quick-disconnect arm higher up
    const qy = o.qdY || h * 0.88; K.beam('dark', [x + fx * hw, qy, z + fz * hw], [x + fx * (hw + 24), qy, z + fz * (hw + 24)], 2.2, PAL.tower); }
  if (o.fss) { for (let y = 20; y < h - 10; y += 25) K.beam('dark', [x + hw, y, z], [x + hw + o.fss, y, z], 1.6, PAL.red); } }
// orbital launch mount: ring table on legs (Pad A), or a low mount over the flame trench (Pad B)
function olm(K, x, z, legs) { const top = legs ? 20 : 13, r = 10.5;
  if (legs) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.box('plain', x + Math.cos(a) * 9.5, 0, z + Math.sin(a) * 9.5, 3.2, top, 3.2, -a, PAL.conc); } }
  else { K.box('plain', x - 11, 0, z, 6, top, 26, 0, PAL.conc); K.box('plain', x + 11, 0, z, 6, top, 26, 0, PAL.conc); }
  K.cyl('dark', x, top - 3, z, r + 1.5, r + 1.5, 3, 24, PAL.tower, 3); K.cyl('dark', x, top - 3.2, z, r - 1.5, r - 1.5, 3.6, 24, PAL.black, 0);
  K.box('plain', x, -0.2, z, 46, 0.4, 46, 0, PAL.conc); return top; }
// Super Heavy (+ optional Starship) standing at (x, y0, z); heat-tile side faces +x rotated by face (rad)
function starship(K, x, y0, z, withShip, face) { const r = 4.5, BH = 71, SH = 52, f = face || 0;
  K.cyl('steel', x, y0, z, r, r, BH - 2, 28, PAL.steel, 1);
  K.cyl('dark', x, y0 + BH - 2, z, r, r, 2, 28, PAL.black, 0);   // vented hot-staging ring
  for (let i = 0; i < 4; i++) { const a = f + Math.PI / 4 + i * Math.PI / 2; K.box('dark', x + Math.cos(a) * (r + 1.6), y0 + BH - 8, z + Math.sin(a) * (r + 1.6), 0.5, 5, 3.4, -a, PAL.tower); }   // grid fins
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.box('dark', x + Math.cos(a) * (r + 0.5), y0, z + Math.sin(a) * (r + 0.5), 0.8, 9, 0.8, -a, PAL.tower); }   // chines / skirt detail
  if (!withShip) { K.cyl('steel', x, y0 + BH, z, r, r * 0.8, 1.5, 28, PAL.steel, 2); return BH; }
  const y1 = y0 + BH, tile = a => Math.cos(a - f) > 0.05 ? PAL.black : PAL.steel;
  K.cyl('steel', x, y1, z, r, r, 34, 28, PAL.steel, 0, tile);
  const ogive = [[0, 1], [4, 0.98], [8, 0.9], [11, 0.78], [14, 0.58], [16, 0.38], [17.4, 0.16], [18, 0]];
  for (let i = 0; i < ogive.length - 1; i++) K.cyl('steel', x, y1 + 34 + ogive[i][0], z, r * ogive[i][1], r * ogive[i + 1][1], ogive[i + 1][0] - ogive[i][0], 28, PAL.steel, 0, tile);
  const c = Math.cos(f), s = Math.sin(f);
  for (const k of [-1, 1]) { const px = -s * k, pz = c * k;   // flaps on the sides (perpendicular to the tile face)
    K.box('dark', x + px * (r + 1.4), y1 + 2, z + pz * (r + 1.4), 0.6, 9, 4.5, Math.atan2(pz, px) * -1 + Math.PI / 2, PAL.black);
    K.box('dark', x + px * (r + 0.9), y1 + 40, z + pz * (r + 0.9), 0.5, 6, 2.4, Math.atan2(pz, px) * -1 + Math.PI / 2, PAL.black); }
  return BH + SH; }
function falcon9(K, x, y0, z, upper) { const r = 1.83, h1 = 41.2;
  K.cyl('plain', x, y0, z, r, r, h1, 18, PAL.white, 1); K.cyl('plain', x, y0 + h1 - 6, z, r + 0.02, r + 0.02, 6, 18, PAL.black, 0);   // first stage + black interstage
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; K.beam('dark', [x + Math.cos(a) * r, y0 + 1, z + Math.sin(a) * r], [x + Math.cos(a) * (r + 0.3), y0 + 9, z + Math.sin(a) * (r + 0.3)], 0.5, PAL.black);
    K.box('dark', x + Math.cos(a) * (r + 0.4), y0 + h1 - 7.5, z + Math.sin(a) * (r + 0.4), 0.2, 1.4, 1.2, -a, PAL.black); }
  if (!upper) return h1; K.cyl('plain', x, y0 + h1, z, r, r, 13, 18, PAL.white, 0); K.cyl('plain', x, y0 + h1 + 13, z, 2.6, 2.6, 8, 18, PAL.white, 0);
  K.cyl('plain', x, y0 + h1 + 21, z, 2.6, 0.3, 5, 18, PAL.white, 2); return h1 + 26; }
function crane(K, x, z, h, jib, ang) { const c = Math.cos(ang), s = Math.sin(ang);
  K.box('dark', x, 0, z, 2.2, h, 2.2, 0, PAL.crane); K.beam('dark', [x - c * 14, h + 1, z - s * 14], [x + c * jib, h + 1, z + s * jib], 1.4, PAL.crane);
  K.box('dark', x - c * 12, h - 1, z - s * 12, 4, 3, 3, -ang, PAL.conc); K.beam('dark', [x, h + 1, z], [x, h + 8, z], 0.8, PAL.crane);
  K.beam('dark', [x + c * jib * 0.6, h + 1, z + s * jib * 0.6], [x + c * jib * 0.6, h - 25, z + s * jib * 0.6], 0.15, PAL.black); }
function ai1(K, x, y, z, ry) { const c = Math.cos(ry), s = Math.sin(ry);   // AI1: 30 m spine, 75 m wingspan, radiators edge-on
  K.box('steel', x, y - 15, z, 2.2, 30, 2.2, ry, PAL.steel);
  for (const k of [-1, 1]) { K.box('solar', x + c * k * 19.6, y + 5.9, z - s * k * 19.6, 35, 0.2, 12, ry, PAL.white); K.box('steel', x + c * k * 1.8, y + 5.8, z - s * k * 1.8, 1.6, 0.4, 0.4, ry, PAL.steel); }
  for (const yy of [-12, -6, 0]) K.box('plain', x, y + yy - 2.5, z, 0.15, 5, 14, ry, PAL.white);
  K.cyl('steel', x, y + 15, z, 0.6, 0.6, 0.8, 10, PAL.yellow, 3); K.cyl('steel', x, y - 15.8, z, 0.6, 0.6, 0.8, 10, PAL.yellow, 3); }
// a fab hall with rooftop air handlers / exhaust stacks (concepts)
function fabHall(K, x0, z0, x1, z1, h, col, units) { const pts = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; let u = 0;
  for (let i = 0; i < 4; i++) { const p = pts[i], q = pts[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]); K.quad('wall', [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], col, [[u, 0], [u + L, 0], [u + L, h], [u, h]]); u += L; }
  K.poly('roof', pts, h, PAL.roof);
  if (units) for (let x = x0 + 25; x < x1 - 20; x += 45) for (let z = z0 + 30; z < z1 - 25; z += 60) { K.box('plain', x, h, z, 14, 4, 22, 0, PAL.roofd); K.cyl('plain', x + 10, h, z + 14, 1.4, 1.4, 9, 8, PAL.steel, 2); } }
function solarRoof(K, x0, z0, x1, z1, y, gap) { gap = gap || 6; for (let x = x0; x < x1 - 10; x += 34 + gap) for (let z = z0; z < z1 - 10; z += 24 + gap) K.box('solar', x + 17, y + 0.1, z + 12, 34, 0.35, 24, 0, PAL.white, true); }

/* ---------- per-site hero pieces (local metres: x east, z south, y up from the site ground) ---------- */
const SIGNS = [];   // [text, x, y, z, ry, width, height, colour, bg]
const HERO = {
  starbase(K, D, S) {
    const T1 = D.TW.find(t => /Tower 1/.test(t[4])) || [1628, -514, 143, 12], T2 = D.TW.find(t => /Tower 2/.test(t[4])) || [1295, -616, 144.5, 12];
    const A = [1662, -512], B = [1295, -578];   // Pad A mount (over the flame trench east of Tower 1), Pad B mount (Pad 2 / OLM 2 south of Tower 2)
    tower(K, T1[0], T1[1], 12, T1[2], A[0] - T1[0], A[1] - T1[1], {chop: true, chopY: 96, qdY: 128, arm: 34});
    tower(K, T2[0], T2[1], 12, T2[2], B[0] - T2[0], B[1] - T2[1], {chop: true, chopY: 98, qdY: 130, arm: 34});
    const ta = olm(K, A[0], A[1], true), tb = olm(K, B[0], B[1], false);
    starship(K, A[0], ta, A[1], true, Math.PI);       // full stack on Pad A, heat tiles facing the tower side (west)
    starship(K, B[0], tb, B[1], false, 0);            // a Super Heavy booster on Pad B
    S.sign('STARBASE', -1829, 4, 935, Math.PI / 5, 30, 6, '#f2f2f2', 'rgba(20,24,30,0.0)', 3);
    S.label('Pad A', A[0], ta + 135, A[1]); S.label('Pad B', B[0], tb + 85, B[1]); S.label('Tank farm', 1632, 30, -640);
    S.pads.push([A[0], A[1], 23, ta], [B[0], B[1], 23, tb]); },
  terafab(K, D, S) {   // CONCEPT: phase-1 halls on the cleared land west of the old plant; illustrative only
    const C = jit(PAL.white, 0.95);
    fabHall(K, -1120, -260, -720, 420, 34, C, true); S.label('Fab 1 (concept)', -920, 70, 80);
    // Fab 2: steel frame going up, with tower cranes
    const F2 = [-660, -260, -260, 420]; for (let x = F2[0]; x <= F2[2]; x += 40) for (let z = F2[1]; z <= F2[3]; z += 40) K.box('dark', x, 0, z, 1.4, 30, 1.4, 0, PAL.tower);
    for (let x = F2[0]; x <= F2[2]; x += 40) K.beam('dark', [x, 30, F2[1]], [x, 30, F2[3]], 1.2, PAL.tower); for (let z = F2[1]; z <= F2[3]; z += 80) K.beam('dark', [F2[0], 30, z], [F2[2], 30, z], 1.2, PAL.tower);
    K.poly('plain', [[F2[0], F2[3]], [F2[2], F2[3]], [F2[2], F2[1]], [F2[0], F2[1]]], 0.25, PAL.conc); S.label('Fab 2 (concept, under construction)', -460, 60, 80);
    [[-600, -120, 0.4], [-420, 120, 2.2], [-320, 330, 3.6], [-560, 300, 1.1]].forEach(c => crane(K, c[0], c[1], 62, 60, c[2]));
    fabHall(K, -1120, 520, -260, 780, 22, jit(PAL.off, 1), true); S.label('Packaging + test (concept)', -690, 50, 650);
    fabHall(K, -200, -260, -40, 120, 24, jit(PAL.ind, 0.95), false); for (let i = 0; i < 6; i++) K.cyl('plain', -120, 24, -220 + i * 60, 9, 7, 14, 16, PAL.conc, 0); S.label('Central utilities (concept)', -120, 60, -60);
    for (let i = 0; i < 5; i++) { const z = -60 + i * 46; K.box('wall', 120, 0, z, 34, 16, 26, 0, jit(PAL.ind, 0.9)); K.cyl('plain', 150, 0, z, 3.2, 2.8, 45, 12, PAL.steel, 2); }
    S.label('Gas power plant (concept)', 140, 70, 40);
    for (let i = 0; i < 4; i++) K.cyl('plain', -60 + (i % 2) * 70, 0, 940 + Math.floor(i / 2) * 70, 26, 26, 4, 28, PAL.conc, 2); K.box('wall', 40, 0, 1010, 40, 8, 30, 0, PAL.ind); S.label('Wastewater plant (concept)', 0, 30, 980);
    K.box('wall', 640, 0, -140, 30, 10, 20, 0, PAL.ind); K.beam('plain', [600, 1.2, -140], [-40, 1.2, -100], 2.4, PAL.steel); S.label('Reservoir water intake (concept)', 640, 30, -140);
    K.box('office', -1150, 0, 960, 40, 9, 26, 0, PAL.red); S.label('Fire station (concept)', -1150, 22, 960);
    S.sign('TERAFAB', -920, 22, 421, 0, 90, 12, '#1b1d21', 'rgba(255,255,255,0)'); },
  gigasat(K, D, S) {   // CONCEPT Gigasat halls + AI1 on a display mast
    fabHall(K, 330, 150, 890, 400, 24, jit(PAL.white, 0.95), true); S.label('Solar cell plant (concept)', 610, 50, 275);
    fabHall(K, 380, -420, 820, -110, 26, jit(PAL.white, 0.92), true); S.label('AI1 production line (concept)', 600, 52, -265);
    fabHall(K, -1120, 260, -560, 560, 20, jit(PAL.off, 1), true); S.label('Circuit boards + electronics (concept)', -840, 45, 410);
    [[600, 470, 0.6], [760, -40, 2.5]].forEach(c => crane(K, c[0], c[1], 55, 50, c[2]));
    const mx = -400, mz = -60; K.cyl('plain', mx, 0, mz, 1.2, 0.9, 40, 12, PAL.steel, 2); K.box('plain', mx, -0.2, mz, 14, 0.5, 14, 0, PAL.conc); ai1(K, mx, 58, mz, 0.3);
    S.label('AI1 satellite (full-size model)', mx, 88, mz); S.sign('GIGASAT FACTORY', 610, 15, 401, 0, 80, 9, '#1b1d21', 'rgba(255,255,255,0)'); S.pads.push([mx, mz, 7, 0.3]); },
  gigatexas(K, D, S) { solarRoof(K, -170, -470, 165, 660, 27);
     },
  giganevada(K, D, S) { solarRoof(K, -200, -200, 60, 660, 21);  },
  gigaberlin(K, D, S) {  },
  gigashanghai(K, D, S) {  },
  fremont(K, D, S) {  },
  hawthorne(K, D, S) { falcon9(K, 96, 0, 65, false); K.box('plain', 96, -0.2, 65, 10, 0.5, 10, 0, PAL.conc); S.label('B1019 - first landed booster', 96, 52, 65); S.pads.push([96, 65, 5, 0]); },
  lc39a(K, D, S) { const F = D.TW.find(t => /FSS/.test(t[4])) || [-36, 2, 100, 13], T = D.TW.find(t => /Integration Tower/.test(t[4])) || [289, 6, 144.5, 11];
    tower(K, F[0], F[1], 12, F[2], 1, 0, {fss: 20}); K.box('plain', 0, -0.2, -7, 40, 0.5, 30, 0, PAL.conc); falcon9(K, 0, 9, -7, true); K.box('plain', -10, 0, -7, 3, 70, 3, 0, PAL.steel);   // transporter-erector strongback
    K.box('plain', 0, 0, -7, 14, 9, 14, 0, PAL.conc);
    tower(K, T[0], T[1], 12, T[2], 0, -1, {chop: true, chopY: 96, qdY: 128, arm: 34}); const top = olm(K, T[0], T[1] - 36, false);
    S.label('Falcon 9 pad (39A)', 0, 112, -7); S.label('Starship tower', T[0], T[2] + 22, T[1]); S.pads.push([0, -7, 8, 9], [T[0], T[1] - 36, 23, top]); },
  robertsroad(K, D, S) { },
  mcgregor(K, D, S) { [[-291, -745, 32], [-289, -866, 14], [-209, 138, 38], [-331, 154, 30], [348, 871, 22]].forEach(([x, z, h]) => { tower(K, x, z, 8, h, 1, 0, {}); }); },
  colossus(K, D, S) { }
};

/* ======================= runtime: one site at a time on the stage, collision, Real Earth, spots, boards, menus ======================= */
let cur = null, loading = null; const cache = {};
const RE_ = () => W3D.realEarth;
const sceneEl = () => document.querySelector('a-scene');
const byId = {}; SITES.forEach(s => { byId[s.id] = s; });
const SPOT2SITE = {}; SITES.forEach(s => Object.keys(s.spots).forEach(k => { SPOT2SITE[k] = s; }));
const mainSpot = s => Object.keys(s.spots)[0];
function geo(s, x, z) { return {lat: s.o[0] - z / s.ky, lon: s.o[1] + x / s.kx}; }
function fetchData(s) { if (cache[s.id]) return cache[s.id];
  return (cache[s.id] = fetch(BASE + s.id + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error('muskworks ' + s.id + ' ' + r.status); return r.json(); }).catch(e => { delete cache[s.id]; throw e; })); }
function tex(url) { return new Promise(res => { new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = QUEST ? 4 : 8; res(t); }, undefined, () => res(null)); }); }
function textTex(text, color, bg, font, w, h) { return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); }); }
function labelSprite(text) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = 'bold 44px system-ui, sans-serif'; const tw = Math.ceil(g.measureText(text).width) + 40; c.width = tw; c.height = 72;
  g.fillStyle = 'rgba(14,22,32,0.78)'; g.fillRect(0, 0, tw, 72); g.fillStyle = '#ffe9a8'; g.fillRect(0, 66, tw, 6); g.font = 'bold 44px system-ui, sans-serif'; g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText(text, 20, 37);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, fog: false, toneMapped: false, depthWrite: false}));
  sp.scale.set(7 * tw / 72, 7, 1); sp.center.set(0.5, 0); sp.renderOrder = 3; return sp; }

function build(s, D, tN, tF) {
  const grp = new THREE.Group(); grp.name = 'mxw-' + s.id; const K = new Kit(), M = mats();
  const S = {pads: [], labels: [], signs: [],
    label: (t, x, y, z) => S.labels.push([t, x, y, z]),
    sign: (t, x, y, z, ry, w, h, col, bg, posts) => S.signs.push([t, x, y, z, ry, w, h, col, bg, posts])};
  // ground: near image over +-near, far image as four strips around it (no overlap, no z-fight)
  const [NX, NZ] = D.near, FR = D.far;
  const gm = new THREE.MeshLambertMaterial({map: tN, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8}); s._gm = gm;
  const near = new THREE.Mesh(new THREE.PlaneGeometry(2 * NX, 2 * NZ), gm); near.rotation.x = -Math.PI / 2; near.name = 'mxw-ground'; grp.add(near);
  const fm = new THREE.MeshLambertMaterial({map: tF, color: 0xffffff}), far = new THREE.Group(); far.name = 'mxw-far';
  const strip = (x0, z0, x1, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv, P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = (x0 + x1) / 2 + P.getX(i), z = (z0 + z1) / 2 - P.getY(i); uv.setXY(i, (x + FR) / (2 * FR), 1 - (z + FR) / (2 * FR)); }
    const m = new THREE.Mesh(g, fm); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, -0.06, (z0 + z1) / 2); far.add(m); };
  strip(-FR, -FR, FR, -NZ + 1); strip(-FR, NZ - 1, FR, FR); strip(-FR, -NZ + 1, -NX + 1, NZ - 1); strip(NX - 1, -NZ + 1, FR, NZ - 1); grp.add(far); s._far = far;
  const nb = buildOSM(S, D, K); (HERO[s.id] || (() => {}))(K, D, S);
  // the viewing pad + monument sign at the main spot
  const sp = s.spots[mainSpot(s)], dx = sp.tx - sp.x, dz = sp.tz - sp.z, dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl;
  K.box('plain', sp.x, -0.25, sp.z, 16, 0.4, 16, Math.atan2(-fx, -fz), PAL.conc); S.pads.push([sp.x, sp.z, 7.5, 0.15]);
  const mx = sp.x + fx * 5 + fz * 11, mz = sp.z + fz * 5 - fx * 11, ry = Math.atan2(-(sp.x - mx), -(sp.z - mz)) + Math.PI;   // front-left of the pad, turned to face it
  K.box('plain', mx, 0, mz, 6.2, 0.5, 1, ry, PAL.conc);
  S.signs.push([s.name, mx, 0.5, mz, ry, 6, 1.4, '#ffffff', '#1c2a3a', 0, true]);
  const ll = s.o, sub = (s.concept ? 'Planned - concept model  |  ' : '') + s.co + '  |  ' + Math.abs(ll[0]).toFixed(4) + (ll[0] >= 0 ? ' N, ' : ' S, ') + Math.abs(ll[1]).toFixed(4) + (ll[1] >= 0 ? ' E' : ' W');
  S.signs.push([sub, mx, 1.9, mz, ry, 6, 0.45, '#ffe9a8', '#1c2a3a', 0, true]);
  const tris = K.flush(grp, M, 'mxw-' + s.id);
  // signs: canvas planes (both sides readable)
  for (const g of S.signs) { const [t, x, y, z, r, w, h, col, bg, posts, mono] = g; const px = Math.round(Math.min(2048, 128 * w / h)), tx = textTex(t, col, bg, 'bold ' + Math.round(128 * (mono ? 0.5 : 0.78)) + 'px system-ui, sans-serif', Math.max(px, 256), 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tx, transparent: /rgba\(.*,\s*0(\.0)?\)/.test(bg), side: THREE.DoubleSide, toneMapped: false}));
    m.position.set(x, y + h / 2, z); m.rotation.y = r; m.name = 'mxw-sign'; grp.add(m); }
  for (const l of S.labels.concat(D.L.map(a => [a[0], a[1], a[3], a[2]]))) { const sp2 = labelSprite(l[0]); sp2.position.set(l[1], l[2], l[3]); sp2.name = 'mxw-label'; grp.add(sp2); }
  S.grid = {}; const C = 50; S.foot.forEach((f, i) => { for (let gx = Math.floor(f[0] / C); gx <= Math.floor(f[2] / C); gx++) for (let gz = Math.floor(f[1] / C); gz <= Math.floor(f[3] / C); gz++) (S.grid[gx + ',' + gz] = S.grid[gx + ',' + gz] || []).push(i); });
  grp.userData = {tris, nb, S}; return grp; }

function inPoly(pts, x, z) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function footAt(lx, lz) { const S = cur.grp.userData.S, L = S.grid[Math.floor(lx / 50) + ',' + Math.floor(lz / 50)], out = []; if (!L) return out;
  for (const i of L) { const f = S.foot[i]; if (lx < f[0] || lx > f[2] || lz < f[1] || lz > f[3]) continue; if (f[5] ? inPoly(f[5], lx, lz) : Math.hypot(lx - (f[0] + f[2]) / 2, lz - (f[1] + f[3]) / 2) < f[6]) out.push(f); } return out; }
function gHook(x, z, y) { if (!cur || !cur.grp) return null; const lx = x - ORG.x, lz = z - ORG.z, FR = cur.D.far; if (Math.abs(lx) > FR || Math.abs(lz) > FR) return null;
  const ly = y - cur.Y0 + 0.65; let g = 0;
  for (const f of footAt(lx, lz)) if (f[4] <= ly && f[4] > g) g = f[4];
  for (const p of cur.grp.userData.S.pads) if (Math.hypot(lx - p[0], lz - p[1]) < p[2] && p[3] <= ly + 0.5 && p[3] > g) g = p[3];
  return cur.Y0 + g; }
function bHook(x, z, y) { if (!cur || !cur.grp) return false; const lx = x - ORG.x, lz = z - ORG.z, ly = y - cur.Y0; if (Math.abs(lx) > cur.D.near[0] || Math.abs(lz) > cur.D.near[1]) return false;
  for (const f of footAt(lx, lz)) if (ly < f[4] - 0.4 && ly > -2) return true; return false; }
function hooks() { W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; if (W3D.gHooks.indexOf(gHook) < 0) W3D.gHooks.push(gHook); if (W3D.bHooks.indexOf(bHook) < 0) W3D.bHooks.push(bHook); }

// Full Earth globe (globe.js, no Google): Terrarium heights are above sea level and the free frame has sy 0, so the site sits at its elevation.
// Google 3D tiles (Real Earth): ground is at ellipsoidal height, elevation + geoid N.
const GLB = () => { const G = W3D.globe; return !!(G && G.enabled && G.on); };
function reY(s) { const RE = RE_(); if (GLB()) return s.elev; return RE && RE.on && RE.goGeo ? s.elev + s.N : 0; }
function pinRE(s) { const RE = RE_(); if (!(RE && RE.on && RE.goGeo)) return; const sc = sceneEl(), rig = document.querySelector('#rig'); const keep = rig ? rig.object3D.position.clone() : null;
  try { RE.goGeo(s.o[0], s.o[1], s.elev + s.N + 300); } catch (e) { console.warn('muskworks: Real Earth pin failed', e); }
  if (keep && rig) { rig.object3D.position.copy(keep); const ph = rig.components['w3d-physics']; if (ph && ph.prev) ph.prev.copy(keep); }
  if (GLB()) return;   // the globe needs no cuts; our near ground draws on top of its tiles (polygon offset)
  if (!s._cuts && RE.addCut) { s._cuts = true; (s.cuts || []).slice(0, 2).forEach(c => { const g = geo(s, c[0], c[1]); RE.addCut({lat: g.lat, lon: g.lon, half: c[2], need: new RegExp('^mxw-' + s.id + '$')}); }); }
  if (s._gm && RE.clipOurs && !s._gm.userData.jfClip) RE.clipOurs(s._gm); }
function lights() { if (!cur || !cur.grp.userData.LG) return; const v = !(W3D.root && W3D.root.visible); if (cur.grp.userData.LG.visible !== v) cur.grp.userData.LG.visible = v; }
function place(s) { if (!cur) return; const y = reY(s), RE = RE_(); cur.Y0 = y; cur.reOn = !!(RE && RE.on) || GLB(); cur.grp.position.set(ORG.x, y, ORG.z); cur.grp.updateMatrixWorld(true); if (s._far) s._far.visible = !cur.reOn; if (cur.reOn) pinRE(s); }
function dispose() { if (!cur) return; const g = cur.grp; if (g) { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== MATS.wall && !Object.values(MATS).includes(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
  console.log('muskworks: ' + cur.s.id + ' disposed'); cur.s._gm = null; cur.s._far = null; cur = null; dropBoard(); }
function ensure(s) { if (cur && cur.s === s) return Promise.resolve(cur); if (loading && loading.s === s) return loading.p;
  const p = Promise.all([fetchData(s), tex(BASE + s.id + '-near.webp?v=' + VER), tex(BASE + s.id + '-far.webp?v=' + VER)]).then(([D, tN, tF]) => {
    if (loading && loading.s !== s) return null; dispose(); const t0 = performance.now(); const grp = build(s, D, tN, tF);
    // own lights, used only when the globe hides the home world (and its sun) while we are away from home
    const LG = new THREE.Group(); LG.name = 'mxw-lights'; LG.add(new THREE.HemisphereLight(0xe4eefa, 0x8a8170, 1.25));
    const dl = new THREE.DirectionalLight(0xfff4e6, 1.7); dl.position.set(400, 900, 250); dl.target.position.set(0, 0, 0); LG.add(dl); LG.add(dl.target); grp.add(LG); grp.userData.LG = LG;
    const sc = sceneEl(); sc.object3D.add(grp); cur = {s, D, grp, Y0: 0}; place(s); hooks(); lights(); loading = null;
    console.log('muskworks: ' + s.id + ' built, ' + (grp.userData.tris | 0) + ' tris, ' + grp.userData.nb + ' OSM buildings, ' + Math.round(performance.now() - t0) + ' ms');
    return cur; }).catch(e => { loading = null; console.warn('muskworks: ' + s.id + ' failed to load', e && e.message); if (window.JFVR && JFVR.hud) JFVR.hud(s.name + ' could not load - try again'); return null; });
  loading = {s, p}; return p; }

/* ---------- arrival board (public facts, in front of you, gone when you walk 80 m away) ---------- */
let board = null;
function wrap(g, t, w) { const out = []; let line = ''; t.split(' ').forEach(wd => { const n = line ? line + ' ' + wd : wd; if (g.measureText(n).width > w && line) { out.push(line); line = wd; } else line = n; }); if (line) out.push(line); return out; }
function dropBoard() { if (!board) return; board.parent && board.parent.remove(board); board.geometry.dispose(); board.material.map.dispose(); board.material.dispose(); board = null; }
function showBoard(s) { dropBoard(); const sc = sceneEl(); if (!sc || !sc.camera) return; const [title, lines, foot] = s.board;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680; const g = c.getContext('2d'); g.fillStyle = 'rgba(12,22,34,0.93)'; g.fillRect(0, 0, 1024, 680); g.strokeStyle = s.concept ? '#ff9f43' : '#9fd3ff'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 660);
  g.fillStyle = '#ffe08a'; g.font = 'bold 36px system-ui, sans-serif'; wrap(g, title, 950).slice(0, 2).forEach((r, i) => g.fillText(r, 36, 60 + i * 40)); let y = title.length > 46 ? 140 : 104;
  g.fillStyle = '#eef4f6'; g.font = '22px system-ui, sans-serif'; lines.forEach(l => { wrap(g, l, 952).forEach(r => { if (y < 630) g.fillText(r, 36, y); y += 28; }); y += 8; });
  g.fillStyle = '#9fb4bd'; g.font = '17px system-ui, sans-serif'; g.fillText(foot.slice(0, 120), 36, 656);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.26), new THREE.MeshBasicMaterial({map: t, fog: false, toneMapped: false, side: THREE.DoubleSide})); board.name = 'mxw-board';
  const cam = sc.camera, p = cam.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
  board.position.set(p.x + f.x * 4.6 + f.z * 2.3, p.y - 0.25, p.z + f.z * 4.6 - f.x * 2.3); board.lookAt(p.x, p.y - 0.25, p.z); sc.object3D.add(board); }

/* ---------- spots ---------- */
const level = (pitch) => { const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls'], sc = sceneEl(); if (lc && sc && !sc.is('vr-mode')) lc.pitchObject.rotation.x = pitch || 0; };
function setFly(on) { if (!window.JFVR) return; JFVR.fly = on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: ' + (on ? 'ON' : 'OFF')); }
function goSpot(k) { const s = SPOT2SITE[k], sp = s.spots[k], air = !!sp.y; const yaw = Math.atan2(-(sp.tx - sp.x), -(sp.tz - sp.z)) * 180 / Math.PI;
  const guessY = reY(s); setFly(true); W3D.teleportTo(ORG.x + sp.x, guessY + (sp.y || 2), ORG.z + sp.z, yaw);
  if (W3D.toast) W3D.toast(s.name + (s.concept ? ' (planned)' : '') + ' - loading', 2500); else if (window.JFVR && JFVR.hud) JFVR.hud(s.name);
  ensure(s).then(c => { if (!c || c.s !== s) return; const fin = () => { const y = air ? c.Y0 + sp.y : gHook(ORG.x + sp.x, ORG.z + sp.z, c.Y0 + 3) + 0.05;
      W3D.teleportTo(ORG.x + sp.x, y, ORG.z + sp.z, yaw); setFly(air); level(air ? -Math.atan2(sp.y, Math.hypot(sp.tx - sp.x, sp.tz - sp.z)) : (sp.pitch || 0)); };
    fin(); setTimeout(fin, 700); if (!air) setTimeout(() => showBoard(s), 1100); }); }
const SP = {}; Object.keys(SPOT2SITE).forEach(k => { SP[k] = () => goSpot(k); });
// aliases
const ALIAS = {'starbase-launch': 'starbase-pad', 'starbase-starfactory': 'starbase-build', 'boca-chica': 'starbase', 'terafab-site': 'terafab-texas', 'terafab-grimes': 'terafab-texas',
  'starmind-facility': 'starmind-gigasat', 'gigasat': 'starmind-gigasat', 'gigasat-factory': 'starmind-gigasat', 'starmind-bastrop': 'starmind-gigasat', 'spacex-bastrop': 'starmind-gigasat',
  'gigafactory-texas': 'giga-texas', 'gigafactory-nevada': 'giga-nevada', 'gigafactory-berlin': 'giga-berlin', 'gigafactory-shanghai': 'giga-shanghai', 'fremont-factory': 'tesla-fremont',
  'spacex-hq': 'spacex-hawthorne', 'lc-39a': 'ksc-39a', 'lc39a': 'ksc-39a', 'hangarx': 'spacex-roberts-road', 'roberts-road': 'spacex-roberts-road', 'mcgregor': 'spacex-mcgregor', 'colossus': 'xai-colossus'};
Object.keys(ALIAS).forEach(a => { SP[a] = SP[ALIAS[a]]; });
(function reg() { if (!W3D.spots) return setTimeout(reg, 300); Object.assign(W3D.spots, SP); })();

/* ---------- LOD / Real Earth watch ---------- */
AFRAME.registerComponent('w3d-muskworks', { tick: function (t) { if ((this.t || 0) > t - 250) return; this.t = t; if (!cur) return; const sc = this.el; if (!sc.camera) return;
  const v = sc.camera.getWorldPosition(new THREE.Vector3()), d = Math.hypot(v.x - ORG.x, v.z - ORG.z);
  if (!W3D.active || d > 25000) { dispose(); return; }
  const RE = RE_(), on = !!(RE && RE.on) || GLB(); if (on !== cur.reOn) { const y0 = cur.Y0; place(cur.s); const rig = document.querySelector('#rig'); if (rig) rig.object3D.position.y += cur.Y0 - y0; }
  lights(); if (board && v.distanceTo(board.position) > 80) dropBoard();
  const far = d > 6000; cur.grp.children.forEach(o => { if (o.name === 'mxw-label') o.visible = !far; }); } });
(function attach() { const sc = sceneEl(); if (!sc) return setTimeout(attach, 300); sc.setAttribute('w3d-muskworks', ''); })();

/* ---------- menus: 2D Go to > Space > "SpaceX · Tesla · xAI" sub-list, VR Space section ---------- */
const MENU = SITES.map(s => [mainSpot(s), s.label]);
function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
  const gs = document.getElementById('gs-space'), gb = gs && (gs.querySelector(':scope > .jf-body') || gs.querySelector('.jf-body'));
  if (gb && !document.getElementById('gs-msk')) { const d = document.createElement('details'); d.className = 'jf-sec jf-sub'; d.id = 'gs-msk'; d.style.order = 9;
    const sm = document.createElement('summary'); sm.innerHTML = 'SpaceX &middot; Tesla &middot; xAI sites<span class="n"></span>'; d.appendChild(sm); const b = document.createElement('div'); b.className = 'jf-body'; d.appendChild(b); gb.appendChild(d); }
  MENU.forEach(([w, label], i) => { if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
      b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); }); (document.querySelector('#gs-msk .jf-body') || inbox).appendChild(b); }
    const id = 'jfv-mx-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#a8d8ff');
      const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); }); bar.appendChild(p); } }); }
const iv = setInterval(() => { if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);

/* ---------- registry (real coordinates) for the globe / other modules ---------- */
W3D.geoSites = W3D.geoSites || [];
SITES.forEach(s => { if (!W3D.geoSites.some(g => g.id === s.id)) W3D.geoSites.push({id: s.id, name: s.name, company: s.co, lat: s.o[0], lon: s.o[1], elev: s.elev, spot: mainSpot(s), concept: !!s.concept, go: () => goSpot(mainSpot(s))}); });
window.FP_MUSKWORKS = MENU;
W3D.muskWorks = {SITES, ORG, go: goSpot, hideBoard: dropBoard, ensure: id => ensure(byId[id]), dispose, stats: () => cur ? {id: cur.s.id, Y0: cur.Y0, reOn: cur.reOn, tris: cur.grp.userData.tris, osm: cur.grp.userData.nb, labels: cur.grp.children.filter(o => o.name === 'mxw-label').length} : {id: null, loading: loading && loading.s.id},
  geo: (id, x, z) => geo(byId[id], x, z), local: () => { const sc = sceneEl(), v = sc.camera.getWorldPosition(new THREE.Vector3()); return {x: v.x - ORG.x, y: v.y - (cur ? cur.Y0 : 0), z: v.z - ORG.z}; }};
})();
