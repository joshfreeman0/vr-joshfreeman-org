/* Dinosaur Park v2 (the owner t1570u + t1578u, Dec 5-6 2026): real, life-size, textured dinosaurs over the whole old rocket-pad area, now a living Mesozoic landscape.
   Licensed CC0 glTF models (Mint, https://mint.gg/free-3d-models/ , CC0 1.0 - see /raynham/vr/models/dino/CREDITS.txt), post-processed (posture, real-world scale, decimated, webp textures).
   1 unit = 1 m.  Every species is scaled to its real adult size (see the plaques).  20 species, ~90 animals in herds, darker natural skin colours (per species, 3 shades).
   LOD: near animals (<= NEAR m: 40 on Quest, 90 desktop) are plain meshes sharing one ~10k-tri geometry (so the laser pointer hits them); farther ones
   (<= FAR m) are drawn with ONE InstancedMesh per species of a ~1.8k-tri model; beyond FAR nothing is drawn.  Models load on demand (lo when an animal is within FAR+120 m, hi within NEAR+60 m).
   Landscape (all built in small staged tasks, only once you are near, chunked + distance-culled, instanced): ground cover overlay, two ponds and two streams, ferns, grass, cycads,
   tree ferns, conifers, rocks, reeds.  Nothing in it is hit by the laser (userData.noRay) except dinosaurs, boardwalks and plaques.
   Layout: single constant PARK (centre of the old rocket pad); boardwalk ring around it + three inner spines.  Zone B is the old pad enclosure itself. */
(function () {
  'use strict';
  if (window.FP_DINOREAL) return;
  const R = window.FP_DINOREAL = {ready: false, errors: [], species: {}, tris: 0, count: 0, version: 2, padFree: false, forceFree: /[?&]dinopad=free/.test(location.search), env: {}};
  const W3D = window.W3D = window.W3D || {};
  const THREE = window.THREE || (window.AFRAME && AFRAME.THREE);
  if (!THREE) return;
  const UA = navigator.userAgent || '';
  const LITE = !!window.JFVR_LITE || /OculusBrowser|Quest|Pico|Wolvic/i.test(UA) || /iPhone|iPod|Android.+Mobile/i.test(UA);
  const NEAR = LITE ? 40 : 90, FAR = LITE ? 280 : 460, PI = Math.PI;
  const PARK = {x: 538, z: 908};                       // centre of the old rocket pad  <- the ONE constant to move the whole park
  const RING = {x0: PARK.x - 76, x1: PARK.x + 84, z0: PARK.z - 143, z1: PARK.z + 132};     // boardwalk ring (world x/z): x 462-622, z 765-1040
  const AREA = {x0: PARK.x - 102, x1: PARK.x + 110, z0: PARK.z - 156, z1: PARK.z + 144};   // landscape overlay: x 436-648, z 752-1052
  const BASE = '/raynham/vr/models/dino/';
  const TK = (/[?&]dtint=([\d.]+)/.exec(location.search) || [0, 0.78])[1] * 1;   // global skin-darkness trim (debug)
  /* real adult sizes. col = walk-blocking radius, rad = footprint radius used for layout, t = natural skin tint (linear RGB multiplier of the model texture) */
  const SPECIES = {
    trex: {name: 'Tyrannosaurus rex', say: 'tie-RAN-oh-SAWR-us rex', era: 'Late Cretaceous, 68–66 million years ago', size: '12.3 m (40 ft) long  ·  head about 6 m (20 ft) up  ·  8–9 tons', diet: 'Meat-eater (apex predator)', col: 2.4,
      facts: ['Its bite was among the strongest of any land animal ever. Each big tooth was as long as a banana.', 'It walked on two legs with its body held level and its long tail stretched out behind to balance.', 'It lived in western North America at the very end of the dinosaur age.']},
    triceratops: {name: 'Triceratops', say: 'try-SEH-rah-tops  (“three-horned face”)', era: 'Late Cretaceous, 68–66 million years ago', size: '8.8 m (29 ft) long  ·  about 3 m (10 ft) at the hips  ·  6–10 tons', diet: 'Plant-eater', col: 2.0,
      facts: ['A bony frill guarded its neck, and its two long brow horns were over a meter long.', 'It shared its world with Tyrannosaurus rex.', 'Many skulls have been found, so we know it well.']},
    stegosaurus: {name: 'Stegosaurus', say: 'STEG-oh-SAWR-us  (“roof lizard”)', era: 'Late Jurassic, about 155–150 million years ago', size: '9 m (30 ft) long  ·  plates reach about 4 m (13 ft)  ·  5–7 tons', diet: 'Plant-eater', col: 2.0,
      facts: ['Two rows of big plates ran down its back, probably for display and to help control heat.', 'Its tail spikes are called a thagomizer.', 'Its brain was only about the size of a lime.']},
    ankylosaurus: {name: 'Ankylosaurus', say: 'an-KY-loh-SAWR-us  (“fused lizard”)', era: 'Late Cretaceous, 68–66 million years ago', size: '7 m (23 ft) long  ·  about 2 m (6 ft) tall  ·  2.5 m wide  ·  6 tons', diet: 'Plant-eater', col: 1.8,
      facts: ['A living tank: bony armor covered its back, and even its eyelids were armored.', 'The heavy bony club on its tail could break an attacker’s legs.', 'It lived at the same time as T. rex and Triceratops.']},
    brachiosaurus: {name: 'Brachiosaurus', say: 'BRAK-ee-oh-SAWR-us  (“arm lizard”)', era: 'Late Jurassic, about 154–150 million years ago', size: 'Head about 13 m (43 ft) high — as tall as a four-story building  ·  28–58 tons', diet: 'Plant-eater (treetops)', col: 2.8,
      facts: ['Its front legs were longer than its back legs, so its body sloped up toward the neck.', 'It could reach leaves higher than any other animal of its day.', 'It had to eat hundreds of pounds of plants every day.']},
    parasaurolophus: {name: 'Parasaurolophus', say: 'PAIR-uh-saw-ROL-uh-fus  (“near crested lizard”)', era: 'Late Cretaceous, about 76–73 million years ago', size: '9.5 m (31 ft) long  ·  head about 5.5 m (18 ft) up  ·  about 3 tons', diet: 'Plant-eater', col: 2.0,
      facts: ['Its hollow head crest worked like a horn. It could honk to call the herd.', 'It lived in herds and could walk on two legs or four.', 'Fossils come from Alberta, New Mexico and Utah.']},
    velociraptor: {name: 'Velociraptor', say: 'veh-LOSS-ih-RAP-tor  (“swift thief”)', era: 'Late Cretaceous, about 75–71 million years ago', size: 'About 2 m (6 ft) long  ·  about 0.5 m (1.6 ft) at the hip  ·  15 kg (33 lb)', diet: 'Small animals (meat-eater)', col: 0.6,
      facts: ['Much smaller than in the movies: about the size of a turkey, or a big dog.', 'It had feathers, like a bird, and a big curved claw on each foot.', 'Fossils were found in the Gobi Desert of Mongolia.']},
    centrosaurus: {name: 'Centrosaurus', say: 'SEN-troh-SAWR-us  (“pointed lizard”)', era: 'Late Cretaceous, about 76–75 million years ago', size: '6 m (20 ft) long  ·  about 2 m (6.5 ft) at the hips  ·  2–3 tons', diet: 'Plant-eater', col: 1.6,
      facts: ['One big nose horn, and a frill edged with small hooks.', 'Bone beds in Alberta hold thousands of animals, so they lived in huge herds.', 'Herds probably walked together along rivers.']},
    styracosaurus: {name: 'Styracosaurus', say: 'sty-RACK-oh-SAWR-us  (“spiked lizard”)', era: 'Late Cretaceous, about 75 million years ago', size: '5.5 m (18 ft) long  ·  about 1.8 m (6 ft) at the hips  ·  about 3 tons', diet: 'Plant-eater', col: 1.5,
      facts: ['Its frill had a crown of long spikes, some about half a meter long.', 'The spikes were likely for show, to look big and impress other Styracosaurus.', 'Fossils come from Alberta, Canada.']},
    carnotaurus: {name: 'Carnotaurus', say: 'KAR-no-TAWR-us  (“meat-eating bull”)', era: 'Late Cretaceous, about 72–69 million years ago', size: '7.5 m (25 ft) long  ·  about 3.5 m (12 ft) at the head  ·  1.5 tons', diet: 'Meat-eater', col: 1.8,
      facts: ['It had two small horns above its eyes, like a bull.', 'Its arms were tiny, even smaller than a T. rex’s.', 'Its fossils come from Argentina, in South America.']},
    pachycephalosaurus: {name: 'Pachycephalosaurus', say: 'PAK-ee-SEF-uh-low-SAWR-us  (“thick-headed lizard”)', era: 'Late Cretaceous, 68–66 million years ago', size: '4.5 m (15 ft) long  ·  about 2 m (6.5 ft) tall  ·  400 kg (900 lb)', diet: 'Plants, fruit and small animals', col: 1.1,
      facts: ['The dome on top of its skull was up to 25 cm (10 in) of solid bone.', 'It walked on two legs, with its tail held out straight.', 'It lived in North America beside T. rex.']},
    edmontosaurus: {name: 'Edmontosaurus', say: 'ed-MON-toh-SAWR-us  (“lizard from Edmonton”)', era: 'Late Cretaceous, 73–66 million years ago', size: '9 m (30 ft) long  ·  about 2.7 m (9 ft) at the hips  ·  3–4 tons', diet: 'Plant-eater', col: 2.0,
      facts: ['A “duck-billed” dinosaur with hundreds of tiny teeth for grinding plants.', 'It was one of the favorite meals of Tyrannosaurus rex.', 'It lived in big herds across western North America.']},
    kentrosaurus: {name: 'Kentrosaurus', say: 'KEN-troh-SAWR-us  (“spiked lizard”)', era: 'Late Jurassic, about 155–150 million years ago', size: '4.5 m (15 ft) long  ·  about 1.5 m (5 ft) at the hips  ·  1–2 tons', diet: 'Plant-eater', col: 1.3,
      facts: ['A smaller cousin of Stegosaurus, with plates in front and long spikes along its back and tail.', 'Fossils come from Tanzania, in East Africa.', 'It swung its spiked tail at anything that got too close.']},
    euoplocephalus: {name: 'Euoplocephalus', say: 'YOU-oh-plo-SEF-uh-lus  (“well-armored head”)', era: 'Late Cretaceous, about 76–75 million years ago', size: '6 m (20 ft) long  ·  about 1.7 m (5.5 ft) tall  ·  2 tons', diet: 'Plant-eater', col: 1.6,
      facts: ['An armored dinosaur with a bony club on its tail.', 'Even its eyelids had bone armor.', 'Fossils come from Alberta, Canada.']},
    spinosaurus: {name: 'Spinosaurus', say: 'SPY-no-SAWR-us  (“spine lizard”)', era: 'Late Cretaceous, about 99–93 million years ago', size: 'About 14 m (46 ft) long  ·  sail about 6 m (20 ft) up  ·  7 tons or more', diet: 'Mostly fish (meat-eater)', col: 3.0,
      facts: ['The longest meat-eating dinosaur we know, even longer than T. rex.', 'It had a tall sail on its back and a long, crocodile-like snout.', 'It lived along the rivers of North Africa and was a very good swimmer.']}
,
    allosaurus: {name: 'Allosaurus', say: 'AL-oh-SAWR-us  (“different lizard”)', era: 'Late Jurassic, about 155–145 million years ago', size: '9.7 m (32 ft) long  ·  head about 4.5 m (15 ft) up  ·  about 2 tons', diet: 'Meat-eater', col: 2.2,
      facts: ['The top predator of its day, 80 million years before T. rex.', 'Many skeletons were found together in Utah, at the Cleveland-Lloyd Quarry.', 'It had three sharp claws on each hand and crests above its eyes.']},
    iguanodon: {name: 'Iguanodon', say: 'ig-WAH-noh-don  (“iguana tooth”)', era: 'Early Cretaceous, about 126–122 million years ago', size: '9 m (30 ft) long  ·  head about 3.5 m (11 ft) up  ·  3–4 tons', diet: 'Plant-eater', col: 2.0,
      facts: ['One of the very first dinosaurs ever named, in 1825.', 'Each thumb had a sharp spike, good for defense.', 'It could walk on two legs or on all fours. Fossils come from England, Belgium and Germany.']},
    dilophosaurus: {name: 'Dilophosaurus', say: 'dy-LOAF-oh-SAWR-us  (“two-crested lizard”)', era: 'Early Jurassic, about 193 million years ago', size: '7 m (23 ft) long  ·  head about 2.8 m (9 ft) up  ·  400 kg (900 lb)', diet: 'Meat-eater (fish and small animals)', col: 1.7,
      facts: ['Two thin crests on its head were probably for show, to impress other Dilophosaurus.', 'Its skeleton was found in Arizona, on Navajo land.', 'It was light and fast, much lighter than a T. rex.']},
    pentaceratops: {name: 'Pentaceratops', say: 'PEN-tuh-SEH-ruh-tops  (“five-horned face”)', era: 'Late Cretaceous, about 76–73 million years ago', size: '6.8 m (22 ft) long  ·  about 3 m (10 ft) at the frill  ·  about 5 tons', diet: 'Plant-eater', col: 1.9,
      facts: ['Its skull, with the huge frill, was about 3 m (10 ft) long, one of the biggest skulls of any land animal.', 'Despite the name it has three horns. The “five” counts the spikes on its cheeks.', 'Fossils come from New Mexico.']},
    nodosaurus: {name: 'Nodosaurus', say: 'NOH-doh-SAWR-us  (“knobby lizard”)', era: 'Late Cretaceous, about 110–100 million years ago', size: '5.5 m (18 ft) long  ·  about 1.7 m (5.5 ft) tall  ·  about 1.5 tons', diet: 'Plant-eater', col: 1.5,
      facts: ['A relative of Ankylosaurus with armor, but no tail club.', 'Rows of bony knobs, the “nodes” in its name, ran down its back.', 'Its fossils come from Wyoming and Kansas.']}
  };
  const PROP = {   // rad = layout footprint radius (m), t = skin tint (linear multiplier of the model texture; darker + natural: olive/brown/slate)
    trex: {rad: 5.2, t: [0.36, 0.33, 0.25]}, triceratops: {rad: 3.7, t: [0.30, 0.25, 0.19]}, stegosaurus: {rad: 3.8, t: [0.36, 0.40, 0.28]}, ankylosaurus: {rad: 3.0, t: [0.38, 0.31, 0.23]},
    brachiosaurus: {rad: 6.0, t: [0.30, 0.33, 0.29]}, parasaurolophus: {rad: 4.0, t: [0.29, 0.39, 0.24]}, velociraptor: {rad: 1.0, t: [0.42, 0.33, 0.25]}, centrosaurus: {rad: 2.6, t: [0.27, 0.21, 0.16]},
    styracosaurus: {rad: 2.3, t: [0.28, 0.2, 0.15]}, carnotaurus: {rad: 3.2, t: [0.42, 0.23, 0.18]}, pachycephalosaurus: {rad: 1.9, t: [0.30, 0.25, 0.19]}, edmontosaurus: {rad: 3.8, t: [0.27, 0.32, 0.27]},
    kentrosaurus: {rad: 1.9, t: [0.35, 0.35, 0.27]}, euoplocephalus: {rad: 2.5, t: [0.35, 0.31, 0.24]}, spinosaurus: {rad: 6.0, t: [0.26, 0.32, 0.37]}, allosaurus: {rad: 4.1, t: [0.40, 0.36, 0.31]},
    iguanodon: {rad: 3.8, t: [0.30, 0.29, 0.2]}, dilophosaurus: {rad: 3.0, t: [0.29, 0.36, 0.26]}, pentaceratops: {rad: 2.9, t: [0.28, 0.22, 0.17]}, nodosaurus: {rad: 2.3, t: [0.27, 0.23, 0.18]}
  };
  const SHADE = [1.0, 0.8, 1.18];
  /* groups: id, row, box = [x0, x1, z0, z1] (world) the herd is scattered in, n animals, heading h (deg, 0 = east, 90 = south).  Rows decide which boardwalk the plaque stands at. */
  const GROUPS = [
    {id: 'trex', row: 'N1', box: [470, 520, 777, 806], n: 3, h: 70}, {id: 'triceratops', row: 'N1', box: [524, 580, 777, 808], n: 8, h: 95}, {id: 'edmontosaurus', row: 'N1', box: [584, 618, 777, 812], n: 8, h: 110},
    {id: 'allosaurus', row: 'N2', box: [470, 507, 812, 831], n: 2, h: 40}, {id: 'iguanodon', row: 'N2', box: [510, 553, 812, 831], n: 6, h: 140}, {id: 'pachycephalosaurus', row: 'N2', box: [556, 589, 814, 831], n: 5, h: 20},
    {id: 'kentrosaurus', row: 'N2', box: [592, 618, 814, 831], n: 4, h: 200},
    {id: 'parasaurolophus', row: 'B1', box: [470, 512, 859, 885], n: 9, h: 30}, {id: 'centrosaurus', row: 'B1', box: [514, 548, 859, 885], n: 8, h: 335}, {id: 'styracosaurus', row: 'B1', box: [550, 580, 859, 885], n: 5, h: 280},
    {id: 'pentaceratops', row: 'B1', box: [582, 612, 862, 885], n: 5, h: 250},
    {id: 'dilophosaurus', row: 'B2', box: [470, 520, 898, 920], n: 3, h: 330}, {id: 'velociraptor', row: 'B2', box: [550, 610, 898, 920], n: 7, h: 260},
    {id: 'ankylosaurus', row: 'B3', box: [470, 505, 932, 962], n: 3, h: 20}, {id: 'nodosaurus', row: 'B3', box: [507, 535, 932, 962], n: 3, h: 340}, {id: 'euoplocephalus', row: 'B3', box: [537, 567, 932, 962], n: 3, h: 200},
    {id: 'carnotaurus', row: 'B3', box: [569, 612, 932, 962], n: 3, h: 150},
    {id: 'brachiosaurus', row: 'S', box: [470, 532, 1011, 1030], n: 3, h: 0}, {id: 'spinosaurus', row: 'S', box: [536, 566, 1005, 1029], n: 1, h: 170}, {id: 'stegosaurus', row: 'S', box: [570, 618, 1007, 1030], n: 4, h: 180}
  ];
  const ROWS = {N1: {z: RING.z0 + 3.6, fz: RING.z0, zone: 'N'}, N2: {z: 834.4, fz: 838, zone: 'N'}, B1: {z: PARK.z - 19.6, fz: PARK.z - 16, zone: 'B'}, B2: {z: PARK.z - 12.4, fz: PARK.z - 16, zone: 'B'},
    B3: {z: PARK.z + 20.6, fz: PARK.z + 17, zone: 'B'}, S: {z: RING.z1 - 3.6, fz: RING.z1, zone: 'S'}};
  const SP0 = 838, SP1 = PARK.z - 16, SP2 = PARK.z + 17;
  // boardwalk segments [x1, z1, x2, z2] (used for layout clearance and building)
  const PATHS = [[RING.x0, RING.z0, RING.x1, RING.z0], [RING.x1, RING.z0, RING.x1, RING.z1], [RING.x1, RING.z1, RING.x0, RING.z1], [RING.x0, RING.z1, RING.x0, RING.z0], [PARK.x - 91, 904, RING.x0, 904],
    [RING.x0, SP0, RING.x1, SP0], [RING.x0, SP1, RING.x1, SP1], [RING.x0, SP2, RING.x1, SP2], [PARK.x, SP1, PARK.x, SP2]];
  const STREAMS = [{pts: [[436, 850], [470, 845], [505, 852], [540, 846], [575, 850]], w: 3.4}, {pts: [[510, 994], [545, 999], [580, 992], [615, 998], [648, 990]], w: 3.8}];
  const PONDS = [{x: 590, z: 849, rx: 15, rz: 7.5, ph: 0.7}, {x: 498, z: 994, rx: 12, rz: 7.5, ph: 2.1}];
  function segD(x, z, a, b, c, d) { const dx = c - a, dz = d - b, L2 = dx * dx + dz * dz; let t = L2 ? ((x - a) * dx + (z - b) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - a - dx * t, z - b - dz * t); }
  function pathD(x, z) { let d = 1e9; for (let i = 0; i < PATHS.length; i++) { const s = PATHS[i]; d = Math.min(d, segD(x, z, s[0], s[1], s[2], s[3])); } return d; }
  function waterD(x, z) { let d = 1e9;
    STREAMS.forEach(s => { for (let i = 0; i < s.pts.length - 1; i++) d = Math.min(d, segD(x, z, s.pts[i][0], s.pts[i][1], s.pts[i + 1][0], s.pts[i + 1][1]) - s.w / 2); });
    PONDS.forEach(p => { const e = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz); d = Math.min(d, (e - 1.08) * Math.min(p.rx, p.rz)); });
    return d; }
  function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const animals = [], ids = Object.keys(SPECIES), plaquePts = [];
  GROUPS.forEach(g => { g.c = [(g.box[0] + g.box[1]) / 2, (g.box[2] + g.box[3]) / 2]; g.zone = ROWS[g.row].zone; plaquePts.push([g.c[0], ROWS[g.row].z]); });
  let relaxed = 0;
  GROUPS.forEach((g, gi) => {
    const rr = rnd(5000 + gi * 131), P0 = PROP[g.id], mine = [];
    for (let i = 0; i < g.n; i++) {
      let best = null, ok = false;
      for (let tries = 0; tries < 700 && !ok; tries++) {
        const k = tries < 300 ? 1 : tries < 500 ? 0.75 : 0.55;
        const x = g.box[0] + rr() * (g.box[1] - g.box[0]), z = g.box[2] + rr() * (g.box[3] - g.box[2]); if (g.n === 1 && tries === 0) { }
        if (pathD(x, z) < 5.2 + 0.3 * P0.rad || waterD(x, z) < 2.8 + 0.4 * P0.rad) continue;
        if (plaquePts.some(p => Math.hypot(p[0] - x, p[1] - z) < P0.rad + 2.5)) continue;
        let fine = true; for (let j = 0; j < animals.length && fine; j++) { const o = animals[j]; if (Math.hypot(o.x - x, o.z - z) < (P0.rad + PROP[o.id].rad) * 0.9 * k + 1.2) fine = false; }
        if (fine) { best = [x, z]; ok = true; if (k < 1) relaxed++; } }
      if (!best) { best = [g.c[0] + (rr() - 0.5) * 6, g.c[1] + (rr() - 0.5) * 6]; relaxed += 10; }
      const a = {id: g.id, zone: g.zone, x: best[0], z: best[1], yaw: -((g.h + (rr() - 0.5) * 60) * PI / 180), s: 0.95 + rr() * 0.1, v: Math.floor(rr() * 3), ph: rr() * 6.28, y: 12, st: 0, hi: null};
      animals.push(a);
    }
  });
  R.groups = GROUPS; R.park = PARK; R.ring = RING; R.animals = animals; R.relaxed = relaxed; R.streams = STREAMS; R.ponds = PONDS;

  /* ---------- plaque ---------- */
  const SM = (c, r) => new THREE.MeshStandardMaterial({color: c, roughness: r == null ? 0.85 : r, metalness: 0});
  const stone = SM(0x7a7060, 0.92), slate = SM(0x3a342c, 0.82), planks = SM(0x7a5a38, 0.95), planksDk = SM(0x5a4026, 0.95);
  function plaqueCanvas(info) {
    const W = LITE ? 768 : 1024, H = LITE ? 480 : 640, k = W / 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.scale(k, k);
    const w = 1024, h = 640; c.fillStyle = '#2a241c'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a7a5c'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h);
    c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = '#e8dcc0'; c.font = 'bold 50px system-ui, sans-serif'; c.fillText(info.name, 48, 30, w - 96);
    c.fillStyle = '#c8b896'; c.font = 'italic 27px system-ui, sans-serif'; c.fillText(info.say, 48, 94, w - 96);
    c.fillStyle = '#8a7a5c'; c.fillRect(48, 136, w - 96, 3);
    let y = 154; [['Period', info.era], ['Shown at', info.size], ['Diet', info.diet]].forEach(([k2, v]) => { c.fillStyle = '#d4b56a'; c.font = 'bold 24px system-ui, sans-serif'; c.fillText(k2, 48, y);
      c.fillStyle = '#e8dcc0'; c.font = '24px system-ui, sans-serif'; const words = v.split(' '); let line = '', ln = 0; words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w - 270) { c.fillText(line, 196, y + ln * 29, w - 250); ln++; line = wd; } else line = t; }); c.fillText(line, 196, y + ln * 29, w - 250); y += 38 + ln * 29; });
    c.fillStyle = '#8a7a5c'; c.fillRect(48, y + 2, w - 96, 2); y += 18; c.fillStyle = '#e8dcc0'; c.font = '26px system-ui, sans-serif';
    info.facts.forEach(f => { const words = f.split(' '); let line = '', lines = []; words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w - 96) { lines.push(line); line = wd; } else line = t; }); if (line) lines.push(line);
      lines.forEach(l => { c.fillText('·  ' + l, 48, y, w - 96); y += 31; }); y += 4; });
    const tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = LITE ? 2 : 4; return tex; }
  const plaques = [];
  function addPlaque(root, id, x, z, faceX, faceZ, gy) {
    const ped = new THREE.Group(); ped.position.set(x, gy, z); ped.rotation.y = Math.atan2(faceX - x, faceZ - z); ped.name = 'dino-park-plaque-' + id; ped.userData.noFar = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.08, 0.55), stone); b.position.y = 0.54; ped.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.9, 0.08), slate); s.position.set(0, 1.45, 0); ped.add(s);
    const mat = new THREE.MeshStandardMaterial({color: 0x2a241c, roughness: 0.7, metalness: 0, emissive: new THREE.Color(0xe8dcc0), emissiveIntensity: 0.06});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.82), mat); face.position.set(0, 1.45, 0.045); face.name = 'dino-park-plaque-face-' + id; ped.add(face);
    ped.traverse(o => { o.userData.noFar = true; o.userData.noCull = true; }); root.add(ped); plaques.push({ped, face, mat, id, x, z, done: false}); return ped; }
  function plaqueTick(cx, cz) { for (const q of plaques) { if (q.done || !q.ped.visible) continue; if (Math.hypot(q.x - cx, q.z - cz) < 70) { q.done = true; const t = plaqueCanvas(SPECIES[q.id]); q.mat.map = t; q.mat.emissiveMap = t; q.mat.color.set(0xffffff); q.mat.needsUpdate = true; } } }

  /* ---------- boardwalk ---------- */
  function boardwalk(root, a, b, wdt, gyf, name) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, wdt), planks); mesh.position.set(m[0], gyf(m[0], m[1]) + 0.07, m[1]); mesh.rotation.y = -Math.atan2(dz, dx); mesh.name = name; mesh.userData.noFar = mesh.userData.noCull = true; mesh.userData.jfSolid = true; root.add(mesh);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(L, 0.2, 0.18), planksDk); edge.userData.noFar = edge.userData.noCull = true; const nx = -dz / L, nz = dx / L;
    [1, -1].forEach(s => { const e = edge.clone(); e.position.set(m[0] + nx * s * (wdt / 2), gyf(m[0], m[1]) + 0.08, m[1] + nz * s * (wdt / 2)); e.rotation.y = mesh.rotation.y; e.userData = {noFar: true, noCull: true}; root.add(e); });
    return mesh; }

  /* ---------- state ---------- */
  const loader = () => new THREE.GLTFLoader();
  const sp = {};
  const tintOf = (id, v) => { const t = PROP[id].t, k = SHADE[v] * TK, c = new THREE.Color(); c.setRGB(t[0] * k, t[1] * k, t[2] * k, THREE.LinearSRGBColorSpace); return c; };
  ids.forEach(id => sp[id] = {id, hiGeo: null, hiMat: null, hiMats: [], loGeo: null, loMat: null, inst: null, loading: false, hiLoading: false, n: animals.filter(a => a.id === id).length});
  let root = null, built = false, th = (x, z) => { try { const h = W3D.terrainH(x, z); return isFinite(h) ? h : 12; } catch (e) { return 12; } };
  const dummy = new THREE.Object3D(), shadeCol = SHADE.map(s => new THREE.Color().setRGB(s, s, s, THREE.LinearSRGBColorSpace));
  function loadGlb(url, cb) { loader().load(url, g => { let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); if (!mesh) { R.errors.push('no mesh ' + url); return; } cb(mesh); }, undefined, e => R.errors.push('load ' + url + ' ' + (e && e.message || e))); }
  function ensureLo(id) { const s = sp[id]; if (s.loading) return; s.loading = true;
    loadGlb(BASE + id + '-lo.glb', m => { s.loGeo = m.geometry; s.loMat = m.material; s.loMat.side = THREE.FrontSide; s.loMat.color.copy(tintOf(id, 0)); s.inst = new THREE.InstancedMesh(s.loGeo, s.loMat, s.n); s.inst.setColorAt(0, shadeCol[0]); s.inst.count = 0; s.inst.frustumCulled = false; s.inst.name = 'dino-park-inst-' + id; s.inst.userData.noFar = s.inst.userData.noCull = true; root.add(s.inst); R.tris += (s.loGeo.index ? s.loGeo.index.count / 3 : 0); lastX = 1e9; }); }
  function ensureHi(id) { const s = sp[id]; if (s.hiLoading) return; s.hiLoading = true;
    loadGlb(BASE + id + '-hi.glb', m => { s.hiGeo = m.geometry; s.hiMat = m.material; s.hiMat.side = THREE.FrontSide; for (let v = 0; v < 3; v++) { const mm = v === 0 ? s.hiMat : s.hiMat.clone(); mm.color.copy(tintOf(id, v)); s.hiMats[v] = mm; } if (!s.hiGeo.boundingSphere) s.hiGeo.computeBoundingSphere(); R.tris += (s.hiGeo.index ? s.hiGeo.index.count / 3 : 0); }); }
  function place(a, obj) { obj.position.set(a.x, a.y, a.z); obj.rotation.set(0, a.yaw, 0); obj.scale.setScalar(a.s); }
  function freeCheck() {
    if (R.forceFree) return true; if (!W3D.root) return false; let any = false;
    W3D.root.traverse(o => { if (any) return; const n = o.name || ''; if (/^lancement|palais-lancement|launchpad|launch-pad/i.test(n) && !/dino/.test(n)) { let v = true, p = o; while (p) { if (p.visible === false) { v = false; break; } p = p.parent; } if (v) any = true; } });
    return !any; }
  function hideOld() {
    const D = window.FP_DINOWORLD; if (!D || !D.walk) return false;
    ['trex', 'triceratops', 'stegosaurus', 'ankylosaurus'].forEach(id => { const g = D.walk.getObjectByName('walk-' + id); if (g) g.visible = false; const f = D.walk.getObjectByName('plaque-' + id); if (f && f.parent) f.parent.visible = false; });
    return true; }

  /* ---------- landscape ---------- */
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = sm(x - i), fz = sm(z - j); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; }
  const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 7, z * 2.1 + 3) * 0.3 + vnoise(x * 4.3 + 1, z * 4.3 + 9) * 0.15;
  const lin = c => c * c;   // sRGB-ish 0..1 -> linear for vertex colours
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const mkTex = (cv, rep) => { const t = new THREE.CanvasTexture(cv); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = LITE ? 2 : 4; return t; };
  const E = {tex: {}, mats: {}, chunks: [], water: [], tasks: [], counts: {}, started: false};
  R.env = E;
  const NOCAST = o => { o.userData.noRay = true; o.userData.noFar = true; o.userData.noCull = true; return o; };
  function texGround() { const cv = mkCanvas(256, 256), c = cv.getContext('2d'), r = rnd(11); c.fillStyle = '#9a9a92'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 100 + (r() * 110) | 0; c.fillStyle = 'rgba(' + v + ',' + (v - 4) + ',' + (v - 14) + ',0.55)'; const x = r() * 256, y = r() * 256, w = 1 + r() * 3, h = 1 + r() * 5; c.fillRect(x, y, w, h); c.fillRect(x - 256, y, w, h); c.fillRect(x, y - 256, w, h); }
    c.lineCap = 'round'; for (let i = 0; i < 700; i++) { const x = r() * 256, y = r() * 256, l = 3 + r() * 7, a = -1.57 + (r() - 0.5) * 1.2; c.strokeStyle = 'rgba(' + (90 + r() * 80 | 0) + ',' + (95 + r() * 90 | 0) + ',60,0.5)'; c.lineWidth = 1 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    return mkTex(cv, true); }
  function texRipple() { const cv = mkCanvas(256, 256), c = cv.getContext('2d'), r = rnd(23); c.fillStyle = '#9fb0ac'; c.fillRect(0, 0, 256, 256); c.lineCap = 'round';
    for (let i = 0; i < 160; i++) { const x = r() * 256, y = r() * 256, l = 8 + r() * 30; c.strokeStyle = 'rgba(' + (r() < 0.5 ? '235,245,240' : '60,90,90') + ',' + (0.12 + r() * 0.18) + ')'; c.lineWidth = 1 + r() * 2.5; [0, 256].forEach(o => { c.beginPath(); c.moveTo(x - o, y); c.quadraticCurveTo(x + l / 2 - o, y + (r() - 0.5) * 4, x + l - o, y); c.stroke(); }); }
    return mkTex(cv, true); }
  function leafCanvas(kind) {   // a frond / branch / grass card, base at the bottom centre
    const W = kind === 'grass' ? 128 : 256, H = kind === 'grass' ? 128 : 256, cv = mkCanvas(W, H), c = cv.getContext('2d'), r = rnd(kind.length * 97 + 5); c.lineCap = 'round'; c.clearRect(0, 0, W, H);
    if (kind === 'grass') { for (let i = 0; i < 26; i++) { const x0 = W * (0.15 + r() * 0.7), x1 = x0 + (r() - 0.5) * 50, h = H * (0.55 + r() * 0.43), g = 45 + r() * 70 | 0, dr = r() < 0.3; c.strokeStyle = dr ? 'rgb(' + (g * 1.25 + 25 | 0) + ',' + (g * 1.1 + 15 | 0) + ',' + (g * 0.45 | 0) + ')' : 'rgb(' + (g * 0.62 + 10 | 0) + ',' + g + ',' + (g * 0.34 | 0) + ')'; c.lineWidth = 2 + r() * 2.2;
        c.beginPath(); c.moveTo(x0, H); c.quadraticCurveTo(x0 + (x1 - x0) * 0.3, H - h * 0.6, x1, H - h); c.stroke(); } }
    else { const conif = kind === 'conifer', n = conif ? 30 : 24;
      c.strokeStyle = conif ? '#3b3022' : '#3f5a2a'; c.lineWidth = conif ? 5 : 4; c.beginPath(); c.moveTo(W / 2, H - 2); c.lineTo(W / 2, 6); c.stroke();
      for (let i = 0; i < n; i++) { const t = i / n, y = H - 10 - (H - 22) * t, len = (conif ? 0.5 : 0.46) * W * (1 - Math.pow(t, conif ? 1.8 : 1.4)) + 8, ang = conif ? 0.35 : 0.8;
        [-1, 1].forEach(sd => { const ex = W / 2 + sd * Math.cos(ang) * len, ey = y - Math.sin(ang) * len * 0.8, g = (conif ? 48 : 52) + r() * (conif ? 34 : 50) | 0;
          c.strokeStyle = conif ? 'rgb(' + (g * 0.45 | 0) + ',' + g + ',' + (g * 0.5 | 0) + ')' : 'rgb(' + (g * 0.4 | 0) + ',' + g + ',' + (g * 0.28 | 0) + ')'; c.lineWidth = conif ? 7 : 6 - 3 * t;
          c.beginPath(); c.moveTo(W / 2, y); c.quadraticCurveTo(W / 2 + sd * len * 0.5, y - len * 0.25, ex, ey); c.stroke();
          if (conif) { for (let k = 1; k < 5; k++) { const px = W / 2 + sd * len * k / 5, py = y - len * 0.25 * (k / 5) * (2 - k / 5) * 0.8; c.lineWidth = 5; c.beginPath(); c.moveTo(px, py); c.lineTo(px + sd * 6, py - 18 * (1 - t * 0.5)); c.stroke(); } } }); } }
    return cv; }
  function cardGeo(parts) {   // parts: [{ox,oy,oz,yaw,e0,k,L,W,segs}] -> merged BufferGeometry (cards along a bending arc, up-facing normals)
    const pos = [], uv = [], nor = [], idx = []; let base = 0;
    parts.forEach(p => { const segs = p.segs || 2, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw); let x = p.ox, y = p.oy, z = p.oz, ang = p.e0;
      for (let j = 0; j <= segs; j++) { const t = j / segs, w = p.W * 0.5 * (1 - 0.35 * t * t), wx = -sy * w, wz = cy * w;
        pos.push(x - wx, y, z - wz, x + wx, y, z + wz); uv.push(0, t, 1, t); nor.push(0, 1, 0, 0, 1, 0);
        if (j < segs) { const a = ang - p.k * (j + 0.5) / segs, st = p.L / segs; x += Math.cos(a) * cy * st; z += Math.cos(a) * sy * st; y += Math.sin(a) * st; } }
      for (let j = 0; j < segs; j++) { const a = base + j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } base += (segs + 1) * 2; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g; }
  function crown(n, L, W, e0, k, oy, r, segs, yawOff) { const a = []; for (let i = 0; i < n; i++) a.push({ox: 0, oy, oz: 0, yaw: yawOff + i * 2 * PI / n + (r() - 0.5) * 0.35, e0: e0 + (r() - 0.5) * 0.25, k: k + (r() - 0.5) * 0.3, L: L * (0.8 + r() * 0.4), W, segs}); return a; }
  function trunkGeo(rt, rb, h, seg) { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, true); g.translate(0, h / 2, 0); return g; }
  function rockGeo(seed) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, r = rnd(seed); const ph = [r() * 9, r() * 9, r() * 9];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.78 + 0.5 * vnoise(x * 1.6 + ph[0], z * 1.6 + ph[1]) + 0.25 * vnoise(y * 2.5 + ph[2], x * 2.5); p.setXYZ(i, x * n * 1.15, Math.max(y, -0.35) * n * 0.7, z * n); }
    g.computeVertexNormals(); return g; }
  const camP = new THREE.Vector3();
  function chunkOf(x, z, nc, nr) { const cx = Math.min(nc - 1, Math.max(0, Math.floor((x - AREA.x0) / (AREA.x1 - AREA.x0) * nc))), cz = Math.min(nr - 1, Math.max(0, Math.floor((z - AREA.z0) / (AREA.z1 - AREA.z0) * nr))); return cz * nc + cx; }
  function addInstances(name, geo, mat, list, nc, nr, dist, opts) {   // list [{x,y,z,s,sy,yaw,c}] -> one InstancedMesh per chunk, distance culled
    const by = {}; list.forEach(o => { (by[chunkOf(o.x, o.z, nc, nr)] = by[chunkOf(o.x, o.z, nc, nr)] || []).push(o); }); let n = 0;
    Object.keys(by).forEach(k => { const arr = by[k], im = new THREE.InstancedMesh(geo, mat, arr.length); im.name = 'dino-park-env-' + name; NOCAST(im); im.userData.noRay = true;
      const col = new THREE.Color(); let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
      arr.forEach((o, i) => { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(o.rx || 0, o.yaw, o.rz || 0); dummy.scale.set(o.s, o.sy || o.s, o.s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (o.c) { col.setRGB(o.c[0], o.c[1], o.c[2], THREE.LinearSRGBColorSpace); im.setColorAt(i, col); } bx0 = Math.min(bx0, o.x); bx1 = Math.max(bx1, o.x); bz0 = Math.min(bz0, o.z); bz1 = Math.max(bz1, o.z); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = true; root.add(im); E.chunks.push({im, dist, x0: bx0, x1: bx1, z0: bz0, z1: bz1, name}); n += arr.length; });
    E.counts[name] = n; }
  function okVeg(x, z, kind, rg) {
    if (x < AREA.x0 + 7 || x > AREA.x1 - 7 || z < AREA.z0 + 5 || z > AREA.z1 - 5) return false;
    const pd = pathD(x, z), wd = waterD(x, z);
    if (kind === 'conifer') { if (pd < 7 || wd < 4) return false; }
    else if (kind === 'tall') { if (pd < 4.5 || wd < 2.5) return false; }
    else if (kind === 'rock') { if (pd < 3.5 || wd < -1.2) return false; }
    else { if (pd < 2.5 || wd < 0.1) return false; }
    for (let i = 0; i < plaquePts.length; i++) { const p = plaquePts[i], rz = ROWS[GROUPS[i].row].z; if (Math.hypot(p[0] - x, rz - z) < (kind === 'grass' || kind === 'fern' ? 1.6 : 3)) return false; }
    const k = kind === 'grass' || kind === 'fern' ? 0.45 : kind === 'rock' ? 0.9 : kind === 'conifer' ? 1.35 : 1.05, pad = kind === 'grass' || kind === 'fern' ? 0.2 : 1.6;
    for (let i = 0; i < animals.length; i++) { const a = animals[i]; if (Math.hypot(a.x - x, a.z - z) < PROP[a.id].rad * k + pad) return false; }
    return true; }
  function scatter(n, kind, r, region, fnc, maxTry) { const out = []; let tr = 0; maxTry = maxTry || n * 30;
    while (out.length < n && tr++ < maxTry) { const x = region[0] + r() * (region[1] - region[0]), z = region[2] + r() * (region[3] - region[2]); if (!okVeg(x, z, kind)) continue; const o = fnc(x, z); if (o) out.push(o); }
    return out; }
  function envTasks() {
    const r = rnd(777), gy = th, Q = LITE ? 0.5 : 1;
    E.tasks.push(['textures', () => { E.tex.ground = texGround(); E.tex.ripple = texRipple(); E.tex.ripple.repeat.set(1, 1);
      const mk = (cv, extra) => new THREE.MeshStandardMaterial(Object.assign({map: mkTex(cv), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95, metalness: 0}, extra || {}));
      E.mats.fern = mk(leafCanvas('fern'), {color: new THREE.Color().setRGB(0.6, 0.72, 0.48, THREE.LinearSRGBColorSpace)}); E.mats.grass = mk(leafCanvas('grass'), {color: new THREE.Color().setRGB(0.7, 0.8, 0.55, THREE.LinearSRGBColorSpace)});
      E.mats.conifer = mk(leafCanvas('conifer'), {color: new THREE.Color().setRGB(0.6, 0.75, 0.6, THREE.LinearSRGBColorSpace)}); E.mats.frond = E.mats.fern;
      E.mats.bark = new THREE.MeshStandardMaterial({color: 0x4a3a2a, roughness: 1}); E.mats.rock = new THREE.MeshStandardMaterial({color: 0x4c4741, roughness: 0.95, flatShading: false}); }]);
    E.tasks.push(['ground', () => { const nx = Math.round((AREA.x1 - AREA.x0) / 5), nz = Math.round((AREA.z1 - AREA.z0) / 5), cnt = (nx + 1) * (nz + 1), pos = new Float32Array(cnt * 3), col = new Float32Array(cnt * 4), uv = new Float32Array(cnt * 2), idx = [];
      const cx = (AREA.x0 + AREA.x1) / 2, cz = (AREA.z0 + AREA.z1) / 2, hx = (AREA.x1 - AREA.x0) / 2, hz = (AREA.z1 - AREA.z0) / 2;
      const moss = [0.15, 0.24, 0.09], grass = [0.23, 0.31, 0.11], dry = [0.38, 0.32, 0.16], dirt = [0.33, 0.24, 0.15], mud = [0.14, 0.10, 0.07], fern = [0.11, 0.21, 0.08];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = AREA.x0 + i * 5, z = AREA.z0 + j * 5; pos[k * 3] = x; pos[k * 3 + 1] = gy(x, z) + 0.07; pos[k * 3 + 2] = z; uv[k * 2] = x / 7; uv[k * 2 + 1] = z / 7;
        const n1 = fbm(x / 23, z / 23), n2 = fbm(x / 9 + 40, z / 9 + 11), pd = pathD(x, z), wd = waterD(x, z); let c = n1 < 0.38 ? moss : n1 < 0.58 ? grass : dry; const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        c = mix(mix(moss, grass, Math.min(1, n1 * 1.6)), dry, Math.max(0, (n1 - 0.55) * 3)); c = mix(c, fern, Math.max(0, (n2 - 0.55) * 1.6)); if (pd < 6) c = mix(c, dirt, 0.55 * (1 - pd / 6)); if (wd < 5) c = mix(c, mud, 0.85 * (1 - Math.max(0, wd) / 5));
        const sh = 0.8 + n2 * 0.4; col[k * 4] = lin(c[0] * sh); col[k * 4 + 1] = lin(c[1] * sh); col[k * 4 + 2] = lin(c[2] * sh);
        const ex = 1 - Math.abs(x - cx) / hx, ez = 1 - Math.abs(z - cz) / hz, e = Math.min(ex * hx, ez * hz) / 30 + (fbm(x / 16 + 3, z / 16 + 8) - 0.5) * 1.3; col[k * 4 + 3] = Math.max(0, Math.min(1, e)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c2 = a + nx + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.MeshStandardMaterial({map: E.tex.ground, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
      const mesh = new THREE.Mesh(g, m); mesh.name = 'dino-park-ground'; NOCAST(mesh); mesh.renderOrder = 1; root.add(mesh); E.ground = mesh; E.counts.ground = idx.length / 3; }]);
    E.tasks.push(['water', () => { const wm = new THREE.MeshStandardMaterial({color: new THREE.Color().setRGB(0.06, 0.12, 0.12, THREE.LinearSRGBColorSpace), map: E.tex.ripple, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.2, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
      const mm = new THREE.MeshStandardMaterial({color: new THREE.Color().setRGB(0.16, 0.12, 0.08, THREE.LinearSRGBColorSpace), vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
      E.water.push(wm);
      const build = (rings, mat, name, order) => {   // rings: [{pts:[[x,z]..], a:alpha}] with the same count -> strip between consecutive rings (closed or open) ; returns mesh
        const pos = [], col = [], uvs = [], idx = []; const n = rings[0].pts.length; rings.forEach(rg => rg.pts.forEach(p => { pos.push(p[0], p[2], p[1]); col.push(1, 1, 1, rg.a); uvs.push(p[0] / 6, p[1] / 6); }));
        for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n - 1 + (rings[0].closed ? 1 : 0); i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = (k + 1) * n + i, d = (k + 1) * n + (i + 1) % n; idx.push(a, c, b, b, c, d); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat); m.name = name; NOCAST(m); m.renderOrder = order; root.add(m); return m; };
      PONDS.forEach((p, pi) => { const N = 48, ring = f => { const o = []; for (let i = 0; i < N; i++) { const t = i / N * 2 * PI, q = 1 + 0.1 * Math.sin(3 * t + p.ph) + 0.06 * Math.sin(5 * t + p.ph * 2), x = p.x + Math.cos(t) * p.rx * q * f, z = p.z + Math.sin(t) * p.rz * q * f; o.push([x, z]); } return o; };
        let hmax = -1e9; ring(1.3).forEach(q => { hmax = Math.max(hmax, gy(q[0], q[1])); }); hmax = Math.max(hmax, gy(p.x, p.z)); p.y = hmax + 0.06;
        const withY = (pts, y) => pts.map(q => [q[0], q[1], y]);
        const c0 = withY([[p.x, p.z]].concat(Array(N - 1).fill([p.x, p.z])), p.y);
        build([{pts: withY(ring(1.0), p.y + 0.0), a: 0.5, closed: true}, {pts: withY(ring(1.32), p.y - 0.03), a: 0, closed: true}], mm, 'dino-park-shore', 2);
        build([{pts: c0, a: 0.96, closed: true}, {pts: withY(ring(0.7), p.y), a: 0.95, closed: true}, {pts: withY(ring(1.0), p.y), a: 0.62, closed: true}], wm, 'dino-park-pond-' + pi, 3); });
      STREAMS.forEach((s, si) => { const curve = new THREE.CatmullRomCurve3(s.pts.map(q => new THREE.Vector3(q[0], 0, q[1]))), M = 44, L = [], C = [], Rr = []; let ymin = 1e9;
        for (let i = 0; i <= M; i++) { const t = i / M, pt = curve.getPoint(t), tg = curve.getTangent(t), nx = -tg.z, nz = tg.x, ww = s.w * (0.8 + 0.25 * Math.sin(t * 9 + si)) * (0.5 + 0.5 * Math.min(1, Math.min(t, 1 - t) * 8)); const y = gy(pt.x, pt.z) + 0.06; ymin = Math.min(ymin, y);
          L.push([pt.x - nx * ww / 2, pt.z - nz * ww / 2, y]); C.push([pt.x, pt.z, y]); Rr.push([pt.x + nx * ww / 2, pt.z + nz * ww / 2, y]); }
        const ex = (arr, f, dy) => arr.map((q, i) => { const c = C[i]; return [c[0] + (q[0] - c[0]) * f, c[1] + (q[1] - c[1]) * f, q[2] + dy]; });
        // shore: left outer, left edge, right edge, right outer as one open strip pattern
        const lo = ex(L, 1.9, -0.02), ro = ex(Rr, 1.9, -0.02);
        build([{pts: lo, a: 0}, {pts: L, a: 0.55}], mm, 'dino-park-bank-L' + si, 2); build([{pts: Rr, a: 0.55}, {pts: ro, a: 0}], mm, 'dino-park-bank-R' + si, 2);
        build([{pts: L, a: 0.62}, {pts: C, a: 0.95}, {pts: Rr, a: 0.62}], wm, 'dino-park-stream-' + si, 3); }); E.counts.water = 4; }]);
    const gcol = (a, b) => { const t = r(); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    const full = [AREA.x0, AREA.x1, AREA.z0, AREA.z1], y0 = (x, z) => gy(x, z) + 0.02; E.pl = {};
    E.tasks.push(['plants-grass', () => { const pl = E.pl;
      pl.grass = scatter(Math.round(4500 * Q), 'grass', r, full, (x, z) => { const n = fbm(x / 17 + 5, z / 17); if (n < 0.28 && r() < 0.7) return null; return {x, z, y: y0(x, z), s: 0.8 + r() * 0.7, yaw: r() * 6.28, c: gcol([0.7, 0.8, 0.45], [1.15, 1.0, 0.6])}; });
    }]);
    E.tasks.push(['plants-reed', () => { const pl = E.pl;
      pl.reed = []; for (let i = 0; i < 600 * Q; i++) { const p = PONDS[i % 2], t = r() * 6.28, f = 1.05 + r() * 0.35, x = p.x + Math.cos(t) * p.rx * f, z = p.z + Math.sin(t) * p.rz * f; if (okVeg(x, z, 'grass')) pl.reed.push({x, z, y: y0(x, z), s: 1.3 + r() * 1.0, sy: 1.8 + r() * 1.3, yaw: r() * 6.28, c: gcol([0.6, 0.75, 0.35], [0.95, 0.95, 0.5])}); }
      STREAMS.forEach((s, si) => { for (let k = 0; k < 90 * Q; k++) { const i = Math.floor(r() * (s.pts.length - 1)), t = r(), x = s.pts[i][0] + (s.pts[i + 1][0] - s.pts[i][0]) * t + (r() - 0.5) * 8, z = s.pts[i][1] + (s.pts[i + 1][1] - s.pts[i][1]) * t + (r() - 0.5) * 8; if (okVeg(x, z, 'grass') && waterD(x, z) < 3) pl.reed.push({x, z, y: y0(x, z), s: 1.2 + r() * 0.9, sy: 1.6 + r() * 1.2, yaw: r() * 6.28, c: gcol([0.6, 0.75, 0.35], [0.95, 0.95, 0.5])}); } });
    }]);
    E.tasks.push(['plants-fern', () => { const pl = E.pl;
      pl.fern = scatter(Math.round(900 * Q), 'fern', r, full, (x, z) => { const n = fbm(x / 11 + 90, z / 11 + 4); if (n < 0.4 && r() < 0.8) return null; return {x, z, y: y0(x, z), s: 0.8 + r() * 1.0, yaw: r() * 6.28, c: gcol([0.6, 0.8, 0.5], [1.1, 1.0, 0.65])}; });
    }]);
    E.tasks.push(['plants-cycad', () => { const pl = E.pl;
      pl.cycad = scatter(Math.round(46 * Q), 'tall', r, full, (x, z) => ({x, z, y: gy(x, z) - 0.05, s: 0.8 + r() * 0.7, yaw: r() * 6.28, c: gcol([0.75, 0.9, 0.6], [1.1, 1.0, 0.7])}), 4000);
      pl.tfern = scatter(Math.round(28 * Q), 'tall', r, full, (x, z) => { if (waterD(x, z) > 22 && r() < 0.6) return null; return {x, z, y: gy(x, z) - 0.05, s: 0.8 + r() * 0.6, yaw: r() * 6.28, c: gcol([0.7, 0.9, 0.6], [1.1, 1.0, 0.7])}; }, 4000);
    }]);
    E.tasks.push(['plants-conifer', () => { const pl = E.pl;
      const ringBand = [[AREA.x0, RING.x0 - 5, AREA.z0, AREA.z1], [RING.x1 + 5, AREA.x1, AREA.z0, AREA.z1], [RING.x0 - 5, RING.x1 + 5, AREA.z0, RING.z0 - 5], [RING.x0 - 5, RING.x1 + 5, RING.z1 + 5, AREA.z1]];
      pl.conifer = []; ringBand.forEach((b, bi) => { const n = Math.round([26, 26, 8, 8][bi] * Q); scatter(n, 'conifer', r, b, (x, z) => { const o = {x, z, y: gy(x, z) - 0.1, s: 15 + r() * 11, yaw: r() * 6.28, c: gcol([0.75, 0.9, 0.7], [1.1, 1.05, 0.85])}; pl.conifer.push(o); return o; }, 600); });
      scatter(Math.round(16 * Q), 'conifer', r, [RING.x0 + 4, RING.x1 - 4, RING.z0 + 4, RING.z1 - 4], (x, z) => { const o = {x, z, y: gy(x, z) - 0.1, s: 13 + r() * 9, yaw: r() * 6.28, c: gcol([0.75, 0.9, 0.7], [1.1, 1.05, 0.85])}; pl.conifer.push(o); return o; }, 3000);
    }]);
    E.tasks.push(['plants-rock', () => { const pl = E.pl;
      pl.rock = scatter(Math.round(110 * Q), 'rock', r, full, (x, z) => { const wd = waterD(x, z); if (wd > 5 && r() < 0.5) return null; const s = 0.35 + Math.pow(r(), 2.2) * 2.4, g = 0.8 + r() * 0.5; return {x, z, y: gy(x, z) + s * 0.05, s, sy: s * (0.5 + r() * 0.4), yaw: r() * 6.28, c: [g * 0.95, g * 0.92, g * 0.85]}; }, 5000);
    }]);
    E.tasks.push(['grass', () => { const g = cardGeo([0, 1].flatMap(k => { const a = []; for (let i = 0; i < 3; i++) a.push({ox: 0, oy: 0, oz: 0, yaw: k * 1.57 + i * 0.5, e0: 1.45, k: 0.5, L: 0.8, W: 0.65, segs: 2}); return a; }).slice(0, 4));
      addInstances('grass', g, E.mats.grass, E.pl.grass, 3, 4, LITE ? 90 : 140); addInstances('reed', g, E.mats.grass, E.pl.reed, 2, 2, LITE ? 140 : 230); }]);
    E.tasks.push(['ferns', () => { const f = crown(8, 1.35, 0.7, 0.95, 1.2, 0.05, rnd(5), 2, 0.2); addInstances('fern', cardGeo(f), E.mats.fern, E.pl.fern, 3, 4, LITE ? 130 : 230); }]);
    E.tasks.push(['cycads', () => { const rr2 = rnd(6), tr = trunkGeo(0.16, 0.3, 1.5, 7);
      addInstances('cycad-trunk', tr, E.mats.bark, E.pl.cycad, 2, 2, 380); addInstances('cycad-crown', cardGeo(crown(14, 2.7, 1.0, 0.8, 1.5, 1.5, rr2, 3, 0)), E.mats.fern, E.pl.cycad, 2, 2, 380);
      const t2 = trunkGeo(0.12, 0.2, 4.2, 7); addInstances('treefern-trunk', t2, E.mats.bark, E.pl.tfern, 2, 2, 380); addInstances('treefern-crown', cardGeo(crown(12, 2.6, 0.95, 0.85, 1.5, 4.2, rr2, 3, 0.3)), E.mats.fern, E.pl.tfern, 2, 2, 380); }]);
    E.tasks.push(['conifers', () => { const rr3 = rnd(8), parts = []; const layers = LITE ? 9 : 12;
      for (let i = 0; i < layers; i++) { const y = 0.16 + 0.82 * (i / (layers - 1)), L = 0.3 * (1 - y) + 0.035, n = LITE ? 5 : 6; for (let k = 0; k < n; k++) parts.push({ox: 0, oy: y, oz: 0, yaw: k * 2 * PI / n + (i % 2) * 0.5 + (rr3() - 0.5) * 0.4, e0: 0.12 + (rr3() - 0.5) * 0.2, k: 0.7, L: L * (0.85 + rr3() * 0.3), W: L * 1.0, segs: 2}); }
      const gt = trunkGeo(0.004, 0.032, 1, 6); addInstances('conifer-trunk', gt, E.mats.bark, E.pl.conifer, 2, 3, 700); addInstances('conifer-crown', cardGeo(parts), E.mats.conifer, E.pl.conifer, 2, 3, 700); }]);
    E.tasks.push(['rocks', () => { const cols = []; for (let v = 0; v < 3; v++) cols.push(rockGeo(31 + v * 17)); const by = [[], [], []]; E.pl.rock.forEach((o, i) => by[i % 3].push(o)); by.forEach((l, i) => addInstances('rock' + i, cols[i], E.mats.rock, l, 2, 3, 330)); }]);
    E.tasks.push(['done', () => { E.done = true; E.counts.chunks = E.chunks.length; }]);
  }
  let envT = 0;
  function envTick(t, cx, cz) {
    if (!E.started) { if (/[?&]dinoenv=0/.test(location.search)) { E.started = E.done = true; return; } E.started = true; envTasks(); }
    if (E.tasks.length && t - envT > 40) { envT = t; const tk = E.tasks.shift(); try { tk[1](); } catch (e) { R.errors.push('env ' + tk[0] + ': ' + (e && e.stack || e)); } return; }
    if (!E.done) return;
    for (let i = 0; i < E.chunks.length; i++) { const c = E.chunks[i], dx = Math.max(c.x0 - cx, 0, cx - c.x1), dz = Math.max(c.z0 - cz, 0, cz - c.z1); c.im.visible = dx * dx + dz * dz < c.dist * c.dist; }
    if (E.tex.ripple && Math.hypot(cx - PARK.x, cz - PARK.z) < 260) { E.tex.ripple.offset.x = (t / 1000 * 0.012) % 1; E.tex.ripple.offset.y = (t / 1000 * 0.02) % 1; } }

  function build() {
    if (built || !W3D.root || !W3D.terrainH) return false; built = true; root = new THREE.Group(); root.name = 'dino-park'; root.userData.noFar = root.userData.noCull = true; W3D.root.add(root);
    animals.forEach(a => { a.y = th(a.x, a.z) - 0.03; });
    R.padFree = freeCheck();   // right away, so the flag is correct from the first frame
    const gy = (x, z) => th(x, z);
    // ring boardwalk
    const C = [[RING.x0, RING.z0], [RING.x1, RING.z0], [RING.x1, RING.z1], [RING.x0, RING.z1]];
    for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 40);
      for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; boardwalk(root, [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1 + (b[0] - a[0]) / L * 0.2, a[1] + (b[1] - a[1]) * t1 + (b[1] - a[1]) / L * 0.2], 3.2, gy, 'dino-park-walk'); } }
    boardwalk(root, [PATHS[4][0], 904], [RING.x0, 904], 3.2, gy, 'dino-park-gate');          // from the old dinosaur walk
    boardwalk(root, [RING.x0, SP0], [RING.x1, SP0], 3.2, gy, 'dino-park-spine0');           // north-middle spine (always shown)
    R.zoneB = new THREE.Group(); R.zoneB.name = 'dino-park-zoneB'; R.zoneB.userData.noFar = R.zoneB.userData.noCull = true; root.add(R.zoneB);
    [SP1, SP2].forEach(zz => boardwalk(R.zoneB, [RING.x0, zz], [RING.x1, zz], 3.2, gy, 'dino-park-spine'));
    boardwalk(R.zoneB, [PARK.x, SP1], [PARK.x, SP2], 3.2, gy, 'dino-park-spine');
    GROUPS.forEach(g => { const rw = ROWS[g.row], x = g.c[0]; addPlaque(rw.zone === 'B' ? R.zoneB : root, g.id, x, rw.z, x, rw.fz, gy(x, rw.z)); R.species[g.id] = Object.assign(R.species[g.id] || {}, {plaque: [+x.toFixed(1), +rw.z.toFixed(1)], n: g.n}); });
    R.zoneB.visible = R.padFree;
    R.built = true; return true; }
  // collisions: you cannot walk through a dinosaur (zone B ones only while shown)
  W3D.bHooks = W3D.bHooks || []; W3D.bHooks.push((x, z) => { if (!built) return false; if (Math.abs(x - PARK.x) > 140 || Math.abs(z - PARK.z) > 190) return false;
    for (let i = 0; i < animals.length; i++) { const a = animals[i]; if (a.zone === 'B' && !R.padFree) continue; const dx = x - a.x, dz = z - a.z, r = SPECIES[a.id].col * a.s; if (dx * dx + dz * dz < r * r) return true; } return false; });

  let nf = 0, camV = new THREE.Vector3(), lastX = 1e9, lastZ = 1e9, lastFree = 0, hid = false;
  function update(t, cam) {
    cam.getWorldPosition(camV); const cx = camV.x, cz = camV.z, dp = Math.hypot(cx - PARK.x, cz - PARK.z);
    if (dp > 800) { if (root) root.visible = false; return; } if (root) root.visible = true;
    if (!hid) hid = hideOld();
    if (t - lastFree > 3000) { lastFree = t; const f = freeCheck(); if (f !== R.padFree) { R.padFree = f; if (R.zoneB) R.zoneB.visible = f; lastX = 1e9; } }
    if (dp < 650) envTick(t, cx, cz);
    plaqueTick(cx, cz);
    let near = 0; const dmin = {};
    for (let i = 0; i < animals.length; i++) { const a = animals[i], s = sp[a.id];
      if (a.zone === 'B' && !R.padFree) { if (a.hi) a.hi.visible = false; a.st = 0; continue; }
      const d = Math.hypot(a.x - cx, a.z - cz); if (dmin[a.id] === undefined || d < dmin[a.id]) dmin[a.id] = d;
      const want = d < NEAR ? 2 : d < FAR ? 1 : 0;
      const st = want === 2 && s.hiGeo ? 2 : want >= 1 && s.loGeo ? 1 : 0;
      if (st === 2) { if (!a.hi) { a.hi = new THREE.Mesh(s.hiGeo, s.hiMats[a.v]); a.hi.name = 'dino-park-' + a.id; a.hi.userData.noFar = a.hi.userData.noCull = true; a.hi.userData.jfSolid = true; place(a, a.hi); root.add(a.hi); }
        a.hi.visible = true; const b = 1 + Math.sin(t / 1000 * 1.25 + a.ph) * 0.004; a.hi.scale.set(a.s, a.s * b, a.s); a.hi.rotation.y = a.yaw + Math.sin(t / 1000 * 0.35 + a.ph) * 0.012; near++; }
      else if (a.hi) a.hi.visible = false;
      if (st !== a.st) { a.st = st; lastX = 1e9; } }
    ids.forEach(id => { const d = dmin[id]; if (d === undefined) return; if (d < FAR + 120 && !sp[id].loading) ensureLo(id); if (d < NEAR + 60 && !sp[id].hiLoading) ensureHi(id); });
    R.near = near;
    if (Math.hypot(cx - lastX, cz - lastZ) > 3 || lastX === 1e9) { lastX = cx; lastZ = cz;
      ids.forEach(id => { const s = sp[id]; if (!s.inst) return; let n = 0; for (let i = 0; i < animals.length; i++) { const a = animals[i]; if (a.id !== id || a.st !== 1) continue; place(a, dummy); dummy.updateMatrix(); s.inst.setMatrixAt(n++, dummy.matrix); s.inst.setColorAt(n - 1, shadeCol[a.v]); }
        s.inst.count = n; s.inst.instanceMatrix.needsUpdate = true; if (s.inst.instanceColor) s.inst.instanceColor.needsUpdate = true; }); }
    R.count = animals.filter(a => a.st > 0).length; }
  if (window.AFRAME && !AFRAME.components['fp-dino-real']) AFRAME.registerComponent('fp-dino-real', {tick: function (tm) {
    if (!built) { if ((nf++ & 15) === 0 && W3D_ready()) { try { if (build()) R.ready = true; } catch (e) { R.errors.push(String(e && e.stack || e)); console.error('dino-real', e); built = true; } } return; }
    if ((nf++ & 3) !== 0 && !R.near && !(E.tasks && E.tasks.length)) return; const c = this.el.camera; if (!c) return; try { update(tm, c); } catch (e) { if (R.errors.length < 5) R.errors.push(String(e && e.stack || e)); } }});
  function W3D_ready() { return !!(window.W3D_READY && W3D.root && W3D.terrainH); }
  (function attach() { const sc = document.querySelector('a-scene'); if (!sc || !window.AFRAME) return setTimeout(attach, 300); sc.setAttribute('fp-dino-real', ''); })();
  // spots
  (function reg() { if (!W3D.spots || !W3D.teleportTo) return setTimeout(reg, 400);
    const go = (x, z, tx, tz) => () => { const yaw = Math.atan2(-(tx - x), -(tz - z)) * 180 / PI; W3D.teleportTo(x, undefined, z, yaw); if (window.JFVR && JFVR.hud) try { JFVR.hud('Dinosaur Park: everything here is life-size. The signs tell you who is who.'); } catch (e) {} };
    const g = id => GROUPS.find(q => q.id === id), C = id => g(id).c;
    W3D.spots['dino-park'] = W3D.spots['dinopark'] = W3D.spots['dinosaur-park'] = go(PARK.x - 40, RING.z0 - 1.5, PARK.x - 52, RING.z0 + 28);
    W3D.spots['dino-park-trex'] = go(C('trex')[0] + 6, RING.z0 - 1.5, C('trex')[0], C('trex')[1]);
    W3D.spots['dino-park-brachiosaurus'] = go(C('brachiosaurus')[0], RING.z1 + 1.5, C('brachiosaurus')[0], C('brachiosaurus')[1]);
    W3D.spots['dino-park-pad'] = go(RING.x0 + 2, 904, PARK.x, 904);
    W3D.spots['dino-park-pond'] = go(PONDS[0].x - 4, SP0 + 1.2, PONDS[0].x + 4, PONDS[0].z);
    W3D.spots['dino-park-herd'] = go(C('centrosaurus')[0] + 4, SP1 + 1.2, C('centrosaurus')[0], C('centrosaurus')[1]);
  })();
  W3D.dinoReal = R;
})();
