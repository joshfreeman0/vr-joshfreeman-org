/* Palais de l'Étang du Roi - Chapelle Saint-Georges undercroft café (the owner, Mon Nov 30 2026): "underneath the church can be a cafeteria and
   kitchen with tables to sit at, and a staircase and elevator to get there under the main chapel area". A lean vaulted lower hall under the
   Windsor-ward chapel: cafeteria serving counter, kitchen behind it, tables with chairs, warm lamps. Reached by a real walkable staircase
   (opening in the chapel floor, west aisle) and an elevator (east aisle: step into the car, it goes down / up; stand at the door to call it).
   Procedural, merged per material, culled beyond 70 m. Spot: ?spot=palais-chapelle-cafe. Load after palais-estate.js, before palais-boot.js. */
(function () {
  'use strict';
  const P = window.FP_PALAIS; if (!P || !P.register) return; const W3D = window.W3D = window.W3D || {};
  const X = P.X, Z = P.Z, A = x => P.XB - x;                        // local a <-> world x (x = 1092 - a), b = z
  const SLAB = {a0: 82, a1: 102, b0: -210, b1: -186};               // chapel footprint (floor slab)
  const IN = {a0: 83.2, a1: 100.8, b0: -208.8, b1: -187.2};         // chapel interior (main floor)
  const R = {a0: 83, a1: 101, b0: -209, b1: -187};                  // undercroft room (inside its walls)
  const ST = {a0: 85.2, a1: 88.2, bTop: -191.5, bBot: -199.5};      // staircase: top at the south end (near the door), down northwards
  const EL = {a0: 95.4, a1: 98.2, b0: -191.6, b1: -188.8};          // elevator shaft; door on the a0 side (facing the centre aisle)
  const CAR = {a0: 95.6, a1: 98.0, b0: -191.35, b1: -189.05};       // standing area inside the car
  const DOOR = {a0: 95.1, a1: 95.7, b0: -190.9, b1: -189.5};        // door gap through the a0 wall
  const CALL = {a0: 93.4, a1: 95.4, b0: -191.0, b1: -189.4};        // stand here to call the car
  const PART = -203, SERV = {a0: 88.5, a1: 97.5}, KDOOR = {a0: 99.0, a1: 100.6};
  const TABLES = [[91, -198.3], [94.8, -198.3], [98.6, -198.3], [91, -194.6], [94.8, -194.6], [98.6, -194.6], [91, -190.2], [86.6, -189.0]];
  const C = P.cafe = {ready: false, Y: null, YB: null, carY: null, state: 'top', stats: {}};
  let Y = 0, YB = 0, CEIL = 0, g = null, carG = null, doorTop = null, doorBot = null;
  const inR = (r, a, b, m) => { m = m || 0; return a > r.a0 - m && a < r.a1 + m && b > r.b0 - m && b < r.b1 + m; };
  const stairH = b => Y - Math.max(0, Math.min(1, (ST.bTop - b) / (ST.bTop - ST.bBot))) * (Y - YB);
  const OB = [];                                                     // undercroft obstacles (local rects, top height above YB)
  const ob = (a0, a1, b0, b1, top) => OB.push({a0: Math.min(a0, a1), a1: Math.max(a0, a1), b0: Math.min(b0, b1), b1: Math.max(b0, b1), top: top == null ? 3 : top});
  function minus(r, holes) { // split rect r into pieces that avoid the hole rects
    const as = [r.a0, r.a1], bs = [r.b0, r.b1]; holes.forEach(h => { as.push(Math.max(r.a0, Math.min(r.a1, h.a0)), Math.max(r.a0, Math.min(r.a1, h.a1))); bs.push(Math.max(r.b0, Math.min(r.b1, h.b0)), Math.max(r.b0, Math.min(r.b1, h.b1))); });
    const ua = [...new Set(as)].sort((p, q) => p - q), ub = [...new Set(bs)].sort((p, q) => p - q), out = [];
    for (let i = 0; i < ua.length - 1; i++) for (let j = 0; j < ub.length - 1; j++) { const ma = (ua[i] + ua[i + 1]) / 2, mb = (ub[j] + ub[j + 1]) / 2; if (holes.some(h => ma > h.a0 && ma < h.a1 && mb > h.b0 && mb < h.b1)) continue; out.push({a0: ua[i], a1: ua[i + 1], b0: ub[j], b1: ub[j + 1]}); }
    return out; }
  const HOLES = [{a0: ST.a0, a1: ST.a1, b0: ST.bBot, b1: ST.bTop}, {a0: EL.a0, a1: EL.a1, b0: EL.b0, b1: EL.b1}];
  function AB(K, key, col, a0, a1, b0, b1, y0, y1) { K.wbox(key, col, X(Math.max(a0, a1)), X(Math.min(a0, a1)), y0, y1, Z(Math.min(b0, b1)), Z(Math.max(b0, b1))); }
  function warm(grp, em) { grp.traverse(o => { if (o.isMesh && o.material && o.material.isMeshLambertMaterial) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(/:cream$/.test(o.name) ? 0x8a7050 : em); } }); return grp; }
  function sign(txt, w, h, a, y, b, ry, opts) { const s = P.label(txt, w, h, Object.assign({bg: 'rgba(42,26,12,0.95)', color: '#f3d27a'}, opts || {})); s.position.set(X(a), y, Z(b)); s.rotation.y = ry || 0; g.add(s); return s; }

  /* ---------- build ---------- */
  function build() {
    const c = P.windsorChapel; if (!c) throw new Error('no windsor chapel');
    Y = C.Y = c.y; YB = C.YB = +(Y - 4.85).toFixed(3); CEIL = Y - 0.35; C.carY = Y; g = new THREE.Group(); g.name = 'palais-chapel-cafe'; g.userData.palais = 1;
    const K = P.Kit(), KW = P.Kit(), H = CEIL - YB;
    const STONE = 0xe8d6b4, PLASTER = 0xf3e2c4, OAK = 0x9a6a3c, STEEL = 0xc9cdd0;
    // floor (warm marble), walls, pilasters
    AB(K, 'checker', 0xefe2cc, R.a0, R.a1, R.b0, PART, YB - 0.2, YB + 0.005); AB(K, 'marbled', 0xe9cfae, R.a0, R.a1, PART, R.b1, YB - 0.2, YB);  // kitchen / café floors
    AB(K, 'stone', STONE, SLAB.a0, R.a0, SLAB.b0, SLAB.b1, YB - 0.2, CEIL + 0.3); AB(K, 'stone', STONE, R.a1, SLAB.a1, SLAB.b0, SLAB.b1, YB - 0.2, CEIL + 0.3);
    AB(K, 'stone', STONE, R.a0, R.a1, SLAB.b0, R.b0, YB - 0.2, CEIL + 0.3); AB(K, 'stone', STONE, R.a0, R.a1, R.b1, SLAB.b1, YB - 0.2, CEIL + 0.3);
    for (const b of [-206, -200.3, -195.2, -191.0, -187.6]) for (const a of [R.a0, R.a1]) AB(K, 'stone', 0xdcc8a4, a === R.a0 ? a : a - 0.45, a === R.a0 ? a + 0.45 : a, b - 0.35, b + 0.35, YB, YB + 2.3);
    // ceiling (with the stair and lift openings) + ribbed vault: transverse segmental arches and a centre rib
    minus({a0: R.a0, a1: R.a1, b0: R.b0, b1: R.b1}, HOLES).forEach(r => AB(K, 'cream', PLASTER, r.a0, r.a1, r.b0, r.b1, CEIL, CEIL + 0.05));
    for (const h of HOLES) { AB(K, 'stone', STONE, h.a0 - 0.1, h.a0, h.b0, h.b1, CEIL - 0.25, Y - 0.3); AB(K, 'stone', STONE, h.a1, h.a1 + 0.1, h.b0, h.b1, CEIL - 0.25, Y - 0.3); AB(K, 'stone', STONE, h.a0, h.a1, h.b0 - 0.1, h.b0, CEIL - 0.25, Y - 0.3); AB(K, 'stone', STONE, h.a0, h.a1, h.b1, h.b1 + 0.1, CEIL - 0.25, Y - 0.3); }
    const span = (R.a1 - R.a0) / 2, rise = H - 2.3 - 0.12, ac = (R.a0 + R.a1) / 2;
    for (const b of [-206, -200.3, -187.6]) { const geo = new THREE.TorusGeometry(span, 0.2, 5, 18, Math.PI); K.add('stone', geo, 0xdcc8a4, X(ac), YB + 2.3, Z(b), 0, 0, 0, 1, rise / span, 1); }
    AB(K, 'stone', 0xdcc8a4, ac - 0.25, ac + 0.25, R.b0, R.b1, CEIL - 0.3, CEIL);
    // staircase: solid stone flight (26 risers) + oak handrails; landing marks
    const n = 26, rr = (Y - YB) / n, run = (ST.bTop - ST.bBot) / n; for (let i = 0; i < n; i++) { const b1 = ST.bTop - i * run; AB(K, 'stone', i % 2 ? 0xe2d2b2 : 0xdcc9a6, ST.a0, ST.a1, b1 - run, b1, YB - 0.1, Y - (i + 0.5) * rr); }
    for (const a of [ST.a0 + 0.08, ST.a1 - 0.08]) { const L = Math.hypot(ST.bTop - ST.bBot, Y - YB), ang = Math.atan2(Y - YB, ST.bTop - ST.bBot); KW.add('wood', new THREE.BoxGeometry(0.08, 0.08, L), OAK, X(a), (Y + YB) / 2 + 0.95, Z((ST.bTop + ST.bBot) / 2), -ang, 0, 0); }
    // main-floor balustrade around the stair opening (open at the south end where you step on)
    AB(KW, 'wood', OAK, ST.a0 - 0.12, ST.a0, ST.bBot - 0.12, ST.bTop, Y, Y + 1.0); AB(KW, 'wood', OAK, ST.a1, ST.a1 + 0.12, ST.bBot - 0.12, ST.bTop, Y, Y + 1.0); AB(KW, 'wood', OAK, ST.a0, ST.a1, ST.bBot - 0.12, ST.bBot, Y, Y + 1.0);
    // elevator: shaft walls (both levels), main-floor cabin housing, lintels
    const sh = (y0, y1) => { AB(K, 'stone', STONE, EL.a0, EL.a1, EL.b0 - 0.2, EL.b0, y0, y1); AB(K, 'stone', STONE, EL.a0, EL.a1, EL.b1, EL.b1 + 0.2, y0, y1); AB(K, 'stone', STONE, EL.a1, EL.a1 + 0.2, EL.b0 - 0.2, EL.b1 + 0.2, y0, y1);
      AB(K, 'stone', STONE, EL.a0 - 0.2, EL.a0, EL.b0 - 0.2, DOOR.b0, y0, y1); AB(K, 'stone', STONE, EL.a0 - 0.2, EL.a0, DOOR.b1, EL.b1 + 0.2, y0, y1); };
    sh(YB, Y + 2.9); AB(K, 'stone', STONE, EL.a0 - 0.2, EL.a0, DOOR.b0, DOOR.b1, YB + 2.5, CEIL); AB(K, 'stone', STONE, EL.a0 - 0.2, EL.a0, DOOR.b0, DOOR.b1, Y + 2.5, Y + 2.9);
    AB(K, 'stone', STONE, EL.a0 - 0.2, EL.a1 + 0.2, EL.b0 - 0.2, EL.b1 + 0.2, Y + 2.9, Y + 3.1); AB(K, 'stone', STONE, EL.a0, EL.a1, EL.b0, EL.b1, YB - 0.4, YB - 0.2);
    AB(K, 'gold', 0xd9b24c, EL.a0 - 0.24, EL.a0 - 0.2, DOOR.b0 - 0.15, DOOR.b1 + 0.15, Y + 2.45, Y + 2.55); AB(K, 'gold', 0xd9b24c, EL.a0 - 0.24, EL.a0 - 0.2, DOOR.b0 - 0.15, DOOR.b1 + 0.15, YB + 2.45, YB + 2.55);
    // cafeteria: partition with serving pass-through and kitchen door; steel serving counter, tray rail, sneeze guard, food pans
    AB(K, 'stone', PLASTER, R.a0, SERV.a0, PART - 0.15, PART + 0.15, YB, CEIL); AB(K, 'stone', PLASTER, SERV.a1, KDOOR.a0, PART - 0.15, PART + 0.15, YB, CEIL); AB(K, 'stone', PLASTER, KDOOR.a1, R.a1, PART - 0.15, PART + 0.15, YB, CEIL);
    AB(K, 'stone', PLASTER, SERV.a0, SERV.a1, PART - 0.15, PART + 0.15, YB + 2.25, CEIL); AB(K, 'stone', PLASTER, KDOOR.a0, KDOOR.a1, PART - 0.15, PART + 0.15, YB + 2.3, CEIL); AB(K, 'stone', PLASTER, SERV.a0, SERV.a1, PART - 0.15, PART + 0.15, YB, YB + 0.9);
    AB(K, 'silver', STEEL, SERV.a0, SERV.a1, PART + 0.15, PART + 1.05, YB, YB + 0.92); AB(K, 'silver', STEEL, SERV.a0, SERV.a1, PART + 1.05, PART + 1.4, YB + 0.8, YB + 0.84); AB(K, 'silver', STEEL, SERV.a0, SERV.a1, PART + 0.5, PART + 0.55, YB + 1.25, YB + 1.3);
    for (let i = 0; i < 7; i++) { const a = SERV.a0 + 0.9 + i * 1.18; AB(K, i % 2 ? 'red' : 'silver', i % 2 ? 0xc66a32 : 0x9aa0a6, a - 0.45, a + 0.45, PART + 0.3, PART + 0.9, YB + 0.92, YB + 0.98); }
    AB(K, 'wood', 0xb8875a, SERV.a1 - 0.9, SERV.a1 - 0.3, PART + 1.05, PART + 1.45, YB + 0.84, YB + 1.1); ob(SERV.a0, SERV.a1, PART - 0.2, PART + 1.45, 1.2);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(SERV.a1 - SERV.a0, 0.42), new THREE.MeshBasicMaterial({color: 0xd8ecf0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false}));
    glass.position.set(X((SERV.a0 + SERV.a1) / 2), YB + 1.3, Z(PART + 0.75)); glass.rotation.x = -0.35; g.add(glass);
    ob(R.a0 - 2, KDOOR.a0, PART - 0.2, PART + 0.2); ob(KDOOR.a1, R.a1 + 2, PART - 0.2, PART + 0.2);
    // kitchen: back-wall counters, range + hood, sink, prep island, walk-in cooler, shelving with pots
    AB(K, 'silver', STEEL, R.a0, 97.8, R.b0, R.b0 + 0.75, YB, YB + 0.9); ob(R.a0, 97.8, R.b0 - 1, R.b0 + 0.85, 1.2);
    AB(K, 'stone', 0x2e2e30, 90.2, 93.6, R.b0, R.b0 + 0.8, YB, YB + 0.94); for (let i = 0; i < 6; i++) K.cyl('stone', 0x1c1c1c, X(90.8 + (i % 3) * 1.1), YB + 0.96, Z(R.b0 + 0.25 + Math.floor(i / 3) * 0.35), 0.17, 0.17, 0.03, 10);
    AB(K, 'silver', STEEL, 89.9, 93.9, R.b0, R.b0 + 1.1, YB + 2.0, YB + 2.5); AB(K, 'stone', 0x262626, 85.4, 86.8, R.b0 + 0.1, R.b0 + 0.6, YB + 0.86, YB + 0.92);
    for (const [a, r, h] of [[91, 0.25, 0.32], [92.8, 0.2, 0.24]]) K.cyl('silver', STEEL, X(a), YB + 0.96 + h / 2, Z(R.b0 + 0.4), r, r * 0.95, h, 12);
    AB(K, 'silver', STEEL, 88.5, 94.5, -206.6, -205.4, YB, YB + 0.9); ob(88.5, 94.5, -206.6, -205.4, 1.2); AB(K, 'wood', 0xc09060, 89.5, 91.5, -206.4, -205.6, YB + 0.9, YB + 0.95);
    AB(K, 'cream', 0xf2f0ea, 98.0, R.a1, R.b0, -205.8, YB, YB + 2.6); AB(K, 'silver', 0x8a8f94, 97.95, 98.0, -208.4, -207.2, YB + 1.0, YB + 1.15); ob(98.0, R.a1, R.b0, -205.8);
    for (let y = 0.4; y < 2; y += 0.45) AB(K, 'silver', STEEL, R.a0, R.a0 + 0.5, -207.6, -203.6, YB + y, YB + y + 0.04); ob(R.a0, R.a0 + 0.55, -207.6, -203.6);
    for (let y = 0.44; y < 2; y += 0.45) for (let k = 0; k < 4; k++) K.cyl('silver', 0xa9aeb3, X(R.a0 + 0.25), YB + y + 0.12, Z(-207.1 + k * 0.95), 0.14, 0.14, 0.2, 10);
    // tables (round, oak) with 4 chairs each; pendant lamps over each table
    const tg = [], cg = [], lamps = [];
    TABLES.forEach(([a, b]) => { K.cyl('wood', OAK, X(a), YB + 0.74, Z(b), 0.62, 0.62, 0.05, 16); K.cyl('wood', 0x5a3a20, X(a), YB + 0.37, Z(b), 0.07, 0.07, 0.72, 6); K.cyl('wood', 0x5a3a20, X(a), YB + 0.02, Z(b), 0.32, 0.32, 0.04, 10); ob(a - 0.65, a + 0.65, b - 0.65, b + 0.65, 0.8);
      for (const [da, db] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) { const ca = a + da, cb = b + db, ry = Math.atan2(-db, da);
        K.box('wood', 0x7a4e2a, X(ca), YB + 0.45, Z(cb), 0.44, 0.05, 0.44); for (const [la, lb] of [[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]]) K.box('wood', 0x5a3a20, X(ca + la), YB + 0.22, Z(cb + lb), 0.04, 0.45, 0.04);
        const bx = X(ca + Math.sign(da) * 0.2), bz = Z(cb + Math.sign(db) * 0.2); K.box('wood', 0x7a4e2a, bx, YB + 0.75, bz, da ? 0.05 : 0.44, 0.55, da ? 0.44 : 0.05); }
      lamps.push([a, b]); K.cyl('silver', 0x3a3026, X(a), CEIL - 0.6, Z(b), 0.01, 0.01, 1.2, 4); });
    // serving / kitchen lamps and wall sconces
    for (let i = 0; i < 4; i++) lamps.push([SERV.a0 + 1.2 + i * 2.3, PART + 0.7]); for (const a of [88, 92, 96]) lamps.push([a, -206.8]);
    const LG = new THREE.Group(); LG.name = 'cafe-lamps';
    const shade = new THREE.CylinderGeometry(0.16, 0.34, 0.26, 12, 1, true), bulb = new THREE.SphereGeometry(0.11, 8, 6);
    const shM = new THREE.MeshLambertMaterial({color: 0x8a5a2a, emissive: 0x3a2208, side: THREE.DoubleSide}), buM = new THREE.MeshBasicMaterial({color: 0xffd9a0}), glowM = new THREE.MeshBasicMaterial({color: 0xffc070, transparent: true, opacity: 0.16, depthWrite: false});
    const iS = new THREE.InstancedMesh(shade, shM, lamps.length), iB = new THREE.InstancedMesh(bulb, buM, lamps.length), m4 = new THREE.Matrix4();
    lamps.forEach(([a, b], i) => { const yy = i < TABLES.length ? CEIL - 1.25 : CEIL - 0.9; m4.makeTranslation(X(a), yy, Z(b)); iS.setMatrixAt(i, m4); m4.makeTranslation(X(a), yy - 0.1, Z(b)); iB.setMatrixAt(i, m4); });
    LG.add(iS, iB);
    const pool = new THREE.CircleGeometry(1.3, 20).rotateX(-Math.PI / 2), iP = new THREE.InstancedMesh(pool, glowM, TABLES.length);
    TABLES.forEach(([a, b], i) => { m4.makeTranslation(X(a), YB + 0.78, Z(b)); iP.setMatrixAt(i, m4); }); LG.add(iP);
    const sconce = []; for (const b of [-195.2, -191.0, -187.6, -200.3]) for (const a of [R.a0 + 0.47, R.a1 - 0.47]) sconce.push([a, b]);
    const iC = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 8, 6), buM, sconce.length); sconce.forEach(([a, b], i) => { m4.makeTranslation(X(a), YB + 2.05, Z(b)); iC.setMatrixAt(i, m4); }); LG.add(iC);
    g.add(LG);
    // signs
    sign(['CAFÉ SAINT-GEORGES'], 4.2, 0.6, (SERV.a0 + SERV.a1) / 2, YB + 2.75, PART + 0.17, 0);
    sign(['Cuisine · Kitchen'], 1.5, 0.32, (KDOOR.a0 + KDOOR.a1) / 2, YB + 2.55, PART + 0.17, 0, {color: '#ffffff'});
    sign(['Ascenseur · Elevator', 'step in: up to the chapel'], 2.0, 0.5, EL.a0 - 0.22, YB + 2.95, (EL.b0 + EL.b1) / 2, -Math.PI / 2 + Math.PI, {color: '#ffffff'});
    sign(['Escalier ↑ Chapelle'], 1.8, 0.35, (ST.a0 + ST.a1) / 2, YB + 2.7, ST.bBot - 0.05, Math.PI, {color: '#ffffff'});
    sign(['Café ↓ Escalier · Stairs'], 2.4, 0.42, (ST.a0 + ST.a1) / 2, Y + 1.45, ST.bTop + 0.05, 0);
    sign(['Café ↓ Ascenseur · Elevator', 'step in to go down'], 2.2, 0.55, EL.a0 - 0.22, Y + 3.0, (EL.b0 + EL.b1) / 2, -Math.PI / 2 + Math.PI);
    // assemble (warm-tinted copies of the shared materials so the hall reads as lamp-lit)
    const mass = warm(K.build('chapel-cafe'), 0x2a1a0a), wood = warm(KW.build('chapel-cafe-wood'), 0x24140a); g.add(mass, wood);
    // elevator car + doors
    carG = new THREE.Group(); carG.name = 'cafe-lift-car'; const KC = P.Kit();
    AB(KC, 'wood', 0x8a5a32, EL.a0 + 0.05, EL.a1 - 0.05, EL.b0 + 0.05, EL.b1 - 0.05, -0.18, 0.0); AB(KC, 'wood', 0x9a6a3c, EL.a1 - 0.12, EL.a1 - 0.05, EL.b0 + 0.05, EL.b1 - 0.05, 0, 2.45);
    AB(KC, 'wood', 0x9a6a3c, EL.a0 + 0.05, EL.a1 - 0.05, EL.b0 + 0.05, EL.b0 + 0.12, 0, 2.45); AB(KC, 'wood', 0x9a6a3c, EL.a0 + 0.05, EL.a1 - 0.05, EL.b1 - 0.12, EL.b1 - 0.05, 0, 2.45);
    AB(KC, 'wood', 0x7a4e2a, EL.a0 + 0.05, EL.a1 - 0.05, EL.b0 + 0.05, EL.b1 - 0.05, 2.45, 2.55); AB(KC, 'gold', 0xd9b24c, EL.a1 - 0.14, EL.a1 - 0.12, -190.6, -189.8, 0.95, 1.0);
    AB(KC, 'gold', 0xd9b24c, EL.a1 - 0.15, EL.a1 - 0.12, -190.35, -190.05, 1.25, 1.55);
    const cm = warm(KC.build('cafe-lift'), 0x2a1a0a); carG.add(cm); const cl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.9), buM); cl.position.set(X((EL.a0 + EL.a1) / 2), 2.43, Z((EL.b0 + EL.b1) / 2)); carG.add(cl);
    carG.position.y = Y; g.add(carG);
    const doorM = new THREE.MeshLambertMaterial({color: 0xb89a5a, emissive: 0x2a1e08});
    const mk = y0 => { const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.45, DOOR.b1 - DOOR.b0 + 0.3), doorM); d.position.set(X(EL.a0 - 0.1), y0 + 1.25, Z((DOOR.b0 + DOOR.b1) / 2)); g.add(d); return d; };
    doorTop = mk(Y); doorBot = mk(YB); doorTop.visible = false;
    W3D.root.add(g); P.cafeGroup = g; P.addLOD(g, 70, X(92), Z(-198));
    P.addSpot('palais-chapelle-cafe', ['chapel-cafe', 'windsor-chapel-cafe', 'chapelle-cafe'], X(92.5), YB + 0.02, Z(-193.2), 0, 'Chapelle Saint-Georges: café below', {menu: 'Chapelle Saint-Georges: café below'});
    let tris = 0; g.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); C.stats.tris = Math.round(tris);
    let draws = 0; g.traverse(o => { if (o.isMesh) draws++; }); C.stats.draws = draws;
  }

  /* ---------- openings: chapel floor slab and the hill surface under it ---------- */
  function openings() {
    const wg = P.windsorGroup; let slab = null; if (wg) wg.traverse(o => { if (o.isMesh && o.name === 'windsor-mass:marble') slab = o; });
    if (slab && slab.geometry.attributes.position.count === 36) { const K = P.Kit(); minus(SLAB, HOLES).forEach(r => AB(K, 'marble', 0xffffff, r.a0, r.a1, r.b0, r.b1, Y - 0.3, Y));
      const grp = K.build('x'), m = grp.children[0]; const old = slab.geometry; slab.geometry = m.geometry; old.dispose(); C.stats.slab = 'cut'; }
    else C.stats.slab = slab ? 'unexpected ' + slab.geometry.attributes.position.count : 'missing';
    let hill = null; W3D.root.traverse(o => { if (o.isMesh && o.name === 'palais-hill') hill = o; });
    if (!hill) { C.stats.hill = 'missing'; return; }
    // every hill triangle that overlaps an opening is replaced by its pieces outside the opening (clipped, attributes interpolated)
    const geo = hill.geometry, pos = geo.attributes.position, idx = geo.index, names = Object.keys(geo.attributes), sizes = names.map(k => geo.attributes[k].itemSize), tot = sizes.reduce((p, q) => p + q, 0);
    const H2 = HOLES.map(h => ({a0: h.a0 - 0.02, a1: h.a1 + 0.02, b0: h.b0 - 0.02, b1: h.b1 + 0.02}));
    const vert = i => { const d = new Float32Array(tot); let o = 0; names.forEach((k, n) => { const at = geo.attributes[k]; for (let c = 0; c < sizes[n]; c++) d[o++] = at.array[i * sizes[n] + c]; }); return {a: A(pos.getX(i)), b: pos.getZ(i), d}; };
    const lerp = (p, q, t) => { const d = new Float32Array(tot); for (let k = 0; k < tot; k++) d[k] = p.d[k] + (q.d[k] - p.d[k]) * t; return {a: p.a + (q.a - p.a) * t, b: p.b + (q.b - p.b) * t, d}; };
    const clip = (poly, ax, val, less) => { const out = [], ins = v => less ? v[ax] <= val : v[ax] >= val; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], pi = ins(p), qi = ins(q);
      if (pi) out.push(p); if (pi !== qi) out.push(lerp(p, q, (val - p[ax]) / (q[ax] - p[ax]))); } return out; };
    const sub = (poly, h) => { const res = []; let r = clip(poly, 'a', h.a0, true); if (r.length > 2) res.push(r); r = clip(poly, 'a', h.a1, false); if (r.length > 2) res.push(r);
      let mid = clip(clip(poly, 'a', h.a0, false), 'a', h.a1, true); if (mid.length > 2) { r = clip(mid, 'b', h.b0, true); if (r.length > 2) res.push(r); r = clip(mid, 'b', h.b1, false); if (r.length > 2) res.push(r); } return res; };
    const nT = (idx ? idx.count : pos.count) / 3, outV = []; let cut = 0; const v = [0, 0, 0];
    for (let t = 0; t < nT; t++) { for (let k = 0; k < 3; k++) v[k] = idx ? idx.getX(t * 3 + k) : t * 3 + k;
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const i of v) { const a = A(pos.getX(i)), b = pos.getZ(i); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      if (!H2.some(h => a1 > h.a0 && a0 < h.a1 && b1 > h.b0 && b0 < h.b1)) continue;
      let polys = [[vert(v[0]), vert(v[1]), vert(v[2])]]; for (const h of H2) { const nx = []; polys.forEach(pl => sub(pl, h).forEach(q => nx.push(q))); polys = nx; }
      polys.forEach(pl => { for (let k = 1; k < pl.length - 1; k++) outV.push(pl[0], pl[k], pl[k + 1]); });
      if (idx) { idx.setX(t * 3 + 1, v[0]); idx.setX(t * 3 + 2, v[0]); } else { for (const i of [v[1], v[2]]) pos.setXYZ(i, pos.getX(v[0]), pos.getY(v[0]), pos.getZ(v[0])); }
      cut++; }
    if (idx) idx.needsUpdate = true; else pos.needsUpdate = true;
    if (outV.length) { const ng = new THREE.BufferGeometry(); let o = 0; names.forEach((k, n) => { const arr = new Float32Array(outV.length * sizes[n]); outV.forEach((p, i) => { for (let c = 0; c < sizes[n]; c++) arr[i * sizes[n] + c] = p.d[o + c]; }); o += sizes[n]; ng.setAttribute(k, new THREE.BufferAttribute(arr, sizes[n], geo.attributes[k].normalized)); });
      ng.computeBoundingSphere(); const m = new THREE.Mesh(ng, hill.material); m.name = 'palais-hill-chapel-cut'; m.matrixAutoUpdate = hill.matrixAutoUpdate; m.position.copy(hill.position); m.quaternion.copy(hill.quaternion); m.scale.copy(hill.scale); m.renderOrder = hill.renderOrder; m.receiveShadow = hill.receiveShadow; m.updateMatrix(); hill.parent.add(m); }
    C.stats.hill = {cut, pieces: outV.length / 3};
  }

  /* ---------- collision ---------- */
  function gHook(x, z, y) {
    if (!C.ready) return null; const a = A(x), b = z; if (!inR(SLAB, a, b)) return null;
    if (inR(EL, a, b) && y > YB - 1 && y < Y + 2.5) return C.carY;
    if (a > ST.a0 && a < ST.a1 && b > ST.bBot && b < ST.bTop && y > YB - 1 && y < Y + 1) return stairH(b);
    if (inR(R, a, b, 0.6) && y < Y - 1.5 && y > YB - 3) return YB;
    if (inR(IN, a, b, 0.3) && y >= Y - 1.5 && y < Y + 3) return Y;
    return null; }
  function bHook(x, z, y) {
    if (!C.ready) return false; const a = A(x), b = z; if (!inR(SLAB, a, b, 1) || y < YB - 1 || y > Y + 2.5) return false;
    // elevator: walls all round, the door gap only while the car stands at your level
    if (inR(EL, a, b, 0.25)) { const here = Math.abs(y - C.carY) < 0.7, still = C.state === 'top' || C.state === 'bottom';
      if (inR(CAR, a, b)) return !here || (!still && !C.rider);
      if (inR(DOOR, a, b)) return !(here && still);
      return true; }
    // staircase: you can only be on it at its own height; railings along the sides and the north end
    const inSt = a > ST.a0 && a < ST.a1 && b > ST.bBot && b < ST.bTop;
    if (inSt) return Math.abs(y - stairH(b)) > 0.65;
    if (b > ST.bBot - 0.35 && b < ST.bTop && ((a > ST.a0 - 0.35 && a <= ST.a0) || (a >= ST.a1 && a < ST.a1 + 0.35)) && y > YB + 0.6 && y < Y + 0.5 && b < ST.bTop - 0.8) return true;
    if (b > ST.bBot - 0.35 && b <= ST.bBot && a > ST.a0 - 0.35 && a < ST.a1 + 0.35 && y > Y - 0.6) return true;
    if (y < Y - 1.5) { // undercroft
      if (!inR(R, a, b, 0.6)) return false;
      if (a < R.a0 + 0.3 || a > R.a1 - 0.3 || b < R.b0 + 0.3 || b > R.b1 - 0.3) return true;
      for (const o of OB) if (a > o.a0 - 0.25 && a < o.a1 + 0.25 && b > o.b0 - 0.25 && b < o.b1 + 0.25 && y + 0.35 < YB + o.top) return true; }
    return false; }

  /* ---------- elevator ---------- */
  const rigPos = () => { const r = document.querySelector('#rig'); return r ? r.object3D.position : null; };
  let dwell = 0, call = 0, armed = true, from = 0, to = 0;
  function go(target, riding) { from = C.carY; to = target; C.state = 'moving'; C.rider = !!riding; doorTop.visible = doorBot.visible = true; if (riding) P.hud(target < from ? 'Elevator: going down to the café' : 'Elevator: going up to the chapel'); }
  function step(dt) {
    if (!C.ready || !carG) return; const p = rigPos(); if (!p) return; const a = A(p.x), b = p.z;
    const inCar = inR(CAR, a, b, 0.05) && Math.abs(p.y - C.carY) < 0.6;
    if (C.state === 'moving') { const d = to - C.carY, s = Math.sign(d) * Math.min(Math.abs(d), 1.3 * dt);
      C.carY += s; carG.position.y = C.carY; if (C.rider && inCar && s > 0 && p.y < C.carY) p.y = C.carY;
      if (Math.abs(to - C.carY) < 1e-3) { C.carY = to; carG.position.y = to; C.state = to === Y ? 'top' : 'bottom'; armed = !C.rider; doorTop.visible = C.state !== 'top'; doorBot.visible = C.state !== 'bottom';
        if (C.rider) P.hud(C.state === 'bottom' ? 'Chapelle Saint-Georges: café below' : 'Chapelle Saint-Georges'); C.rider = false; dwell = 0; } return; }
    if (inCar) { if (!armed) return; dwell += dt; if (dwell > 1.0) { dwell = 0; go(C.state === 'top' ? YB : Y, true); } return; }
    armed = true; dwell = 0;
    const other = C.state === 'top' ? YB : Y; if (inR(CALL, a, b) && Math.abs(p.y - other) < 0.6) { call += dt; if (call > 0.8) { call = 0; go(other, false); P.hud('Elevator coming…'); } } else call = 0; }
  C.debug = {go, step, gHook, bHook, stairH, ST, EL, CAR, R, IN, A};

  P.register('chapel-cafe', 51, function () { build(); });
  function arm() { if (C.ready || !P.cafeGroup) return; openings(); W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || []; W3D.gHooks.push(gHook); W3D.bHooks.push(bHook); C.ready = true; console.log('chapel-cafe ready', JSON.stringify(C.stats)); }
  window.addEventListener('fp-palais-ready', () => { try { arm(); } catch (e) { console.error('chapel-cafe', e); } });
  if (window.AFRAME) AFRAME.registerSystem('palais-cafe-lift', {tick: function (t, dt) { if (!dt) return; try { step(Math.min(dt, 100) / 1000); } catch (e) {} }});
})();
