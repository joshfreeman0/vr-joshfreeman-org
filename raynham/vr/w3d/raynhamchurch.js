/* Calvary Chapel of Raynham + a generic gas station on Broadway (MA 138) + Raynham Junction (Dec 2, 2026, the owner: "add this to the game").
   Real places (OSM / Nominatim, same lat/lon -> world mapping as realearth.js):
   - Calvary Chapel of Raynham, 1002 Broadway (OSM way 215784412): world (-192.4, -3003), 41.95565 N 71.07039 W, on the WEST side of Broadway.
   - Gas station on the EAST side (pin 41.9556161, -71.0692675 = world -107.4, -2994.3): canopy (-125, -3003), convenience store (-99.5, -3000.5). Unbranded.
   - The old Old Colony / Dighton & Somerset line (OSM way 872314758, the game's own rail alignment in water_t.json) runs ~265 m WEST of the church (x about -463).
   - Raynham Junction (OSM way 775163363 starts on the main line at world -483.7, -2288.6): the Whittenton Branch leaves toward Taunton
     (OSM ways 775163363 -> 1530708673 -> 1530708672 -> 1530708671, ~4.4 km, to Whittenton Junction).
   Spots: ?spot=calvary-chapel, ?spot=raynham-junction (also 2D Go to buttons + wrist-menu "More"). Additive: nothing else in the world is changed. */
(function () {
  const V = '1';
  const TH = 1.3787, CT = Math.cos(TH), ST = Math.sin(TH);          // local x runs along Broadway (north), local z points east toward Broadway
  const CH = {x: -192.4, z: -3003}, CAN = {x: -125, z: -3003}, STO = {x: -99.5, z: -3000.5}, JX = {x: -483.7, z: -2288.6};
  const l2w = (o, lx, lz) => [o.x + lx * CT + lz * ST, o.z - lx * ST + lz * CT];
  const log = m => { try { console.log('RCR ' + m); } catch (e) {} };
  // keep generic houses / grass off the footprints (read when home3d builds its tiles, so register right away)
  if (window.W3D) W3D.keepOut = (W3D.keepOut || []).concat([
    {x: -194, z: -3003, r: 26, name: 'Calvary Chapel'}, {x: -186, z: -3040, r: 24, name: 'Calvary Chapel lot'}, {x: -125, z: -3003, r: 22, name: 'Gas station'}, {x: -100, z: -3001, r: 14, name: 'Gas station store'}]);
  // ---------- spots (registered as soon as W3D.spots exists so ?spot= and the menus work) ----------
  const goChurch = () => { const p = l2w(CAN, 3, 10); W3D.teleportTo(p[0], undefined, p[1], 90); };      // on the gas-station apron, looking west across Broadway at the church
  const goJunction = () => W3D.teleportTo(JX.x + 22, undefined, JX.z + 6, 90);                            // east of the tracks, looking west at the signs
  let spIv = setInterval(() => { if (!(window.W3D && W3D.spots && W3D.teleportTo)) return; clearInterval(spIv);
    W3D.spots['calvary-chapel'] = W3D.spots['raynham-church'] = W3D.spots['gas-station'] = goChurch; W3D.spots['raynham-junction'] = W3D.spots['whittenton-branch'] = goJunction;
    const pane = document.getElementById('pane-go');
    const addMenu = () => { const p = document.getElementById('pane-go'); if (!p || document.getElementById('go-raynham-rail')) return;
      const d = document.createElement('div'); d.className = 'grp'; d.id = 'go-raynham-rail'; d.innerHTML = '<span class="sec">Raynham (Broadway)</span>';
      for (const [w, t] of [['calvary-chapel', 'Calvary Chapel of Raynham'], ['raynham-junction', 'Raynham Junction (Taunton branch)']]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = w; b.textContent = t; d.appendChild(b); }
      const oc = document.getElementById('go-oldcolony'); if (oc && oc.nextSibling) p.insertBefore(d, oc.nextSibling); else p.insertBefore(d, p.firstChild); };
    addMenu(); setInterval(addMenu, 3000); if (pane) addMenu(); }, 100);

  // ---------- textures ----------
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const rnd = (() => { let r = 4242; return () => (r = (r * 16807) % 2147483647) / 2147483647; })();
  function build() {
    const T = window.THREE, root = W3D.root, GH = (x, z) => W3D.terrainH(x, z);
    const tex = (c, rx, ry) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || rx); return t; };
    const clap = tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#f1eee6'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = 'rgba(80,76,68,0.30)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(0, y + 2, w, 3); } for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(120,110,95,0.05)'; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 14, 1); } }));
    const roofT = tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#4a4c51'; x.fillRect(0, 0, w, h); for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) { x.fillStyle = ['#55575c', '#404247', '#4c4e53', '#46484d'][Math.floor(rnd() * 4)]; x.fillRect(c * 26 + (r % 2) * 13 - 6, r * 22, 24, 20); } }));
    const asph = tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#3b3b3e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3500; i++) { x.fillStyle = ['#2f2f32', '#4a4a4d', '#555558', '#28282b'][i % 4]; x.globalAlpha = 0.5; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } x.globalAlpha = 1; }));
    const lotT = tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#3b3b3e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = ['#2f2f32', '#4a4a4d', '#555558', '#28282b'][i % 4]; x.globalAlpha = 0.5; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } x.globalAlpha = 1;
      x.fillStyle = '#d9d9d2'; for (let i = 0; i < 9; i++) x.fillRect(30 + i * 52, 60, 4, 150); for (let i = 0; i < 9; i++) x.fillRect(30 + i * 52, 300, 4, 150); }));
    const conc = tex(cv(128, 128, (x, w, h) => { x.fillStyle = '#a3a39d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = ['#8e8e88', '#b4b4ae'][i % 2]; x.globalAlpha = 0.5; x.fillRect(rnd() * w, rnd() * h, 2, 2); } x.globalAlpha = 1; x.strokeStyle = 'rgba(60,60,55,0.5)'; x.strokeRect(0, 0, w, h); }));
    const std = o => new T.MeshStandardMaterial(Object.assign({roughness: 0.85, metalness: 0}, o));
    const MAT = {
      clap: std({map: clap, roughness: 0.8}), clap2: std({map: clap, roughness: 0.8, side: T.DoubleSide}), trim: std({color: 0xf6f3ec, roughness: 0.6}), roof: std({map: roofT, roughness: 0.9, side: T.DoubleSide}),
      glass: std({color: 0x1d2631, roughness: 0.25, metalness: 0.15}), shutter: std({color: 0x1f2b26, roughness: 0.7}), door: std({color: 0x6a2a24, roughness: 0.6}), stone: std({color: 0x8d8b84, roughness: 0.95}),
      asph: std({map: asph, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), lot: std({map: lotT, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}),
      conc: std({map: conc, roughness: 0.95}), tire: std({color: 0x161618, roughness: 0.9}), van: std({color: 0xeeeeea, roughness: 0.4, metalness: 0.2}), vglass: std({color: 0x222a33, roughness: 0.15, metalness: 0.3}),
      steel: std({color: 0x6f747a, roughness: 0.45, metalness: 0.7}), canopy: std({color: 0xdcdcd6, roughness: 0.7}), band: std({color: 0x2f4358, roughness: 0.6}), stripe: std({color: 0xe8e4d8, roughness: 0.6}),
      pump: std({color: 0xcfd3d6, roughness: 0.5, metalness: 0.2}), pumpd: std({color: 0x2c3036, roughness: 0.6}), lamp: std({color: 0xfff2d2, emissive: 0xffe2a8, emissiveIntensity: 0.55}),
      stucco: std({color: 0xd2c6ae, roughness: 0.95}), flat: std({color: 0x5b5d60, roughness: 0.95}), post: std({color: 0x3a2d22, roughness: 0.8}), car1: std({color: 0x7b1f24, roughness: 0.35, metalness: 0.4}), car2: std({color: 0x35506b, roughness: 0.35, metalness: 0.4}), wood: std({color: 0x5a4030, roughness: 0.8})
    };
    // ----- tiny geometry merger: everything built in a local frame, merged per material -----
    const bins = new Map(); let F = new T.Matrix4();
    const frame = (o) => { F = new T.Matrix4().makeRotationY(TH); F.setPosition(o.x, o.y0, o.z); };
    const add = (geo, key, m) => { let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); g.applyMatrix4(F); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(g); };
    const M4 = (x, y, z, rx, ry, rz) => { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')); m.setPosition(x, y, z); return m; };
    const box = (w, h, d, key, x, y, z, tile, ry) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      if (tile) for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * S[f][0] / tile, uv.getY(k) * S[f][1] / tile); }
      add(g, key, M4(x, y, z, 0, ry || 0, 0)); };
    const cyl = (r0, r1, h, seg, key, x, y, z, rx, rz) => add(new T.CylinderGeometry(r0, r1, h, seg), key, M4(x, y, z, rx || 0, 0, rz || 0));
    const gable = (len, wid, H, rise, key, side, pre) => { // triangular gable end filling the wall under the roof, at x = side*len/2
      const g = new T.BufferGeometry(), x = side * len / 2, hw = wid / 2;
      g.setAttribute('position', new T.Float32BufferAttribute([x, H, -hw, x, H, hw, x, H + rise, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([side, 0, 0, side, 0, 0, side, 0, 0], 3));
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, wid / 1.2, 0, wid / 2.4, rise / 1.2], 2)); g.setIndex(side > 0 ? [0, 2, 1] : [0, 1, 2]); add(g, key, pre); };
    const roofGable = (len, wid, H, rise, oh, th, key, pre) => { const hw = wid / 2 + oh, al = Math.atan(rise / (wid / 2)), sl = hw / Math.cos(al);
      for (const s of [-1, 1]) { const cz = s * hw / 2, cy = H + rise - Math.sin(al) * sl / 2 + 0.05; const g = new T.BoxGeometry(len + 2 * oh, th, sl), uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len + 2 * oh) / 2.4, uv.getY(i) * sl / 2.4); const m = M4(0, cy, cz, s * al, 0, 0); add(g, key, pre ? pre.clone().multiply(m) : m); } };
    const quadGrid = (pts, key, dy, n) => { // draped asphalt quad (corners in WORLD x,z), vertices in world coords -> no frame
      const pos = [], uv = [], idx = [], P = (a, b) => { const t0 = a / n, t1 = b / n, x = (1 - t1) * ((1 - t0) * pts[0][0] + t0 * pts[1][0]) + t1 * ((1 - t0) * pts[3][0] + t0 * pts[2][0]), z = (1 - t1) * ((1 - t0) * pts[0][1] + t0 * pts[1][1]) + t1 * ((1 - t0) * pts[3][1] + t0 * pts[2][1]); return [x, z]; };
      for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const [x, z] = P(a, b); pos.push(x, GH(x, z) + dy, z); uv.push(a / n, b / n); }
      for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const i = b * (n + 1) + a; idx.push(i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) if (nr.getY(i) < 0) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i)); const m = new T.Mesh(g, MAT[key]); m.receiveShadow = true; G.add(m); };
    const G = new T.Group(); G.name = 'raynham-calvary-chapel'; root.add(G);
    const base = (o, pts) => { let hi = -1e9; for (const [lx, lz] of pts) { const p = l2w(o, lx, lz); hi = Math.max(hi, W3D.groundAt ? W3D.groundAt(p[0], p[1], 999) : GH(p[0], p[1])); } return isFinite(hi) ? hi : GH(o.x, o.z); };

    // ================= Calvary Chapel of Raynham (white two-storey clapboard, gable roof) =================
    { const o = Object.assign({}, CH), Lc = 28, Wc = 10.4, Hc = 7.0, FB = 0.6; o.y0 = base(o, [[-15, -6], [-15, 6], [15, -6], [15, 6], [0, 0], [0, 12], [-9, -10]]); frame(o);
      box(Lc + 0.8, 1.4, Wc + 0.8, 'stone', 0, -0.1, 0, 2);                                  // foundation (also buries the slope)
      box(Lc, Hc, Wc, 'clap', 0, FB + Hc / 2, 0, 1.2);                                       // clapboard walls
      box(Lc + 0.2, 0.2, Wc + 0.2, 'trim', 0, FB + 0.1, 0); box(Lc + 0.2, 0.22, Wc + 0.2, 'trim', 0, FB + 3.55, 0); box(Lc + 0.3, 0.3, Wc + 0.3, 'trim', 0, FB + Hc, 0);   // water table, belt course, eave band
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.35, Hc, 0.35, 'trim', sx * (Lc / 2 - 0.1), FB + Hc / 2, sz * (Wc / 2 - 0.1));   // corner boards
      gable(Lc, Wc, FB + Hc, 3.6, 'clap2', 1); gable(Lc, Wc, FB + Hc, 3.6, 'clap2', -1); roofGable(Lc, Wc, FB + Hc, 3.6, 0.7, 0.22, 'roof');
      // 6 bays of tall windows on both long sides (two floors); the porch bay on the east side is left for the doors
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const lx = -11.5 + i * 4.6; if (s > 0 && Math.abs(lx - 0.1) < 2.6) continue; const z = s * (Wc / 2 + 0.03);
        for (const [y, hh] of [[FB + 1.9, 2.0], [FB + 5.2, 1.8]]) { box(1.3, hh + 0.35, 0.1, 'trim', lx, y, z + s * 0.02); box(0.95, hh, 0.08, 'glass', lx, y, z + s * 0.08); box(0.06, hh, 0.1, 'trim', lx, y, z + s * 0.1); box(0.95, 0.06, 0.1, 'trim', lx, y, z + s * 0.1);
          for (const sh of [-1, 1]) box(0.5, hh, 0.07, 'shutter', lx + sh * 0.9, y, z + s * 0.08); } }
      // entrance vestibule on the Broadway (east) side: gabled porch, burgundy double door, three steps
      { const px = 0.1, pz = Wc / 2 + 1.1, pre = M4(px, 0, pz, 0, Math.PI / 2, 0); box(4.4, 3.9, 2.4, 'clap', px, FB + 1.95, pz, 1.2);
        roofGable(2.8, 4.4, FB + 3.9, 1.5, 0.35, 0.18, 'roof', pre); gable(2.8, 4.4, FB + 3.9, 1.5, 'clap2', 1, pre); gable(2.8, 4.4, FB + 3.9, 1.5, 'clap2', -1, pre);
        box(2.0, 2.9, 0.12, 'door', px, FB + 1.5, pz + 1.22); box(0.08, 2.9, 0.14, 'trim', px, FB + 1.5, pz + 1.24); box(2.5, 0.25, 0.14, 'trim', px, FB + 3.1, pz + 1.22);
        for (const [y, d] of [[0.1, 2.15], [0.3, 1.85], [0.5, 1.55]]) box(3.0, 0.2, 0.6, 'stone', px, y, pz + d); }
      // low annex on the west side (the wing in the OSM footprint)
      { const ax = 3, az = -(Wc / 2 + 3.0); box(10, 4.6, 6, 'clap', ax, FB + 2.3, az, 1.2); roofGable(10, 6, FB + 4.6, 1.8, 0.5, 0.2, 'roof', M4(ax, 0, az, 0, 0, 0)); gable(10, 6, FB + 4.6, 1.8, 'clap2', 1, M4(ax, 0, az, 0, 0, 0)); gable(10, 6, FB + 4.6, 1.8, 'clap2', -1, M4(ax, 0, az, 0, 0, 0));
        for (const dx of [-3, 0, 3]) box(0.9, 1.5, 0.08, 'glass', ax + dx, FB + 2.4, az - 3.04); }
      // paved strip along the east side (the real driveway) with the van
      box(12, 0.12, 5.5, 'asph', 9, 0.06, Wc / 2 + 4.3, 3);
      { const vx = 9, vz = Wc / 2 + 4.3, vy = 0.12; box(5.5, 1.5, 2.0, 'van', vx, vy + 0.95, vz); box(2.4, 0.75, 1.96, 'van', vx - 0.4, vy + 2.07, vz); box(1.3, 0.55, 2.02, 'vglass', vx + 1.75, vy + 1.75, vz); box(2.0, 0.55, 2.02, 'vglass', vx - 0.7, vy + 2.07, vz);
        box(0.2, 0.35, 2.05, 'steel', vx + 2.78, vy + 0.55, vz); box(0.2, 0.3, 2.05, 'steel', vx - 2.78, vy + 0.55, vz);
        for (const wx of [-1.8, 1.9]) for (const wz of [-1, 1]) cyl(0.38, 0.38, 0.28, 16, 'tire', vx + wx, vy + 0.38, vz + wz * 0.95, Math.PI / 2, 0); }
      // sign at the driveway entrance: name + address only
      { const sg = new T.Group(); const c = cv(1024, 480, (x, w, h) => { x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5b3d27'; x.lineWidth = 14; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#2a2018'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 92px Georgia, serif'; x.fillText('CALVARY CHAPEL', w / 2, 140); x.font = 'bold 80px Georgia, serif'; x.fillText('OF RAYNHAM', w / 2, 250); x.font = '52px Georgia, serif'; x.fillText('1002 Broadway', w / 2, 370); });
        const t = tex(c), sm = new T.MeshStandardMaterial({map: t, roughness: 0.7}); const mats = [MAT.trim, MAT.trim, MAT.trim, MAT.trim, sm, sm];
        const board = new T.Mesh(new T.BoxGeometry(3.0, 1.4, 0.14), mats); board.position.set(0, 1.9, 0); sg.add(board); for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.16, 2.0, 0.16), MAT.post); p.position.set(s * 1.3, 1.0, 0); sg.add(p); }
        const wp = l2w(o, 6, Wc / 2 + 11); sg.position.set(wp[0], GH(wp[0], wp[1]), wp[1]); sg.rotation.y = TH; sg.name = 'calvary-chapel-sign'; G.add(sg); }
      // the south parking lot (OSM 470017254) with a couple of cars
      quadGrid([[-199, -3059], [-163, -3052], [-171, -3018], [-205, -3026]], 'lot', 0.14, 8);
      for (const [x, z, k, ry] of [[-184, -3033, 'car1', 0.2], [-175, -3030, 'car2', 0.2]]) { const g0 = GH(x, z) + 0.14; const car = new T.Group(); const b1 = new T.Mesh(new T.BoxGeometry(4.4, 0.75, 1.8), MAT[k]), b2 = new T.Mesh(new T.BoxGeometry(2.3, 0.65, 1.7), MAT.vglass); b1.position.y = 0.75; b2.position.set(-0.2, 1.4, 0); car.add(b1, b2);
        for (const wx of [-1.4, 1.4]) for (const wz of [-0.85, 0.85]) { const w = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.24, 14), MAT.tire); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.32, wz); car.add(w); } car.position.set(x, g0, z); car.rotation.y = TH + ry; G.add(car); }
    }
    // ================= generic gas station (east side of Broadway): canopy, two pump islands, small store, pole sign =================
    { const o = Object.assign({}, CAN); o.y0 = base(o, [[-12, -8], [12, -8], [12, 8], [-12, 8], [0, 0], [0, 24], [-5, 22], [5, 28]]); frame(o);
      box(21, 0.4, 11.5, 'conc', 0, 0.0, 0, 4);                                              // concrete pad under the canopy
      const CH2 = 4.7; for (const sx of [-8, 8]) for (const sz of [-3.4, 3.4]) box(0.5, CH2, 0.5, 'steel', sx, CH2 / 2, sz);
      box(21, 0.6, 10.2, 'canopy', 0, CH2 + 0.3, 0); box(21.2, 0.9, 10.4, 'band', 0, CH2 + 0.15, 0); box(21.3, 0.12, 10.5, 'stripe', 0, CH2 + 0.28, 0); box(21.3, 0.12, 10.5, 'stripe', 0, CH2 - 0.2, 0);
      for (const sx of [-6, 0, 6]) for (const sz of [-2.4, 2.4]) box(0.9, 0.08, 0.5, 'lamp', sx, CH2 - 0.1, sz);
      for (const sz of [-2.4, 2.4]) { box(14, 0.3, 1.2, 'stone', 0, 0.3, sz, 2); for (const sx of [-4.5, 4.5]) { box(0.9, 2.1, 0.55, 'pump', sx, 0.45 + 1.05, sz); box(0.92, 0.5, 0.58, 'pumpd', sx, 0.45 + 1.6, sz); box(0.5, 0.4, 0.6, 'pumpd', sx, 0.45 + 1.0, sz); } }
      for (const sz of [-2.4, 2.4]) for (const sx of [-8.2, 0.2, 8.2]) box(0.5, 0.9, 0.5, 'band', sx, 0.55, sz + (sz > 0 ? 1.0 : -1.0));  // bollards
      // convenience store 25 m east, door side facing the canopy
      { const sx = 2.4, sz = 25.5; box(11, 3.8, 8, 'stucco', sx, 0.1 + 1.9, sz, 2); box(11.6, 0.35, 8.6, 'flat', sx, 0.1 + 3.95, sz); box(10.4, 0.25, 7.6, 'flat', sx, 0.1 + 4.2, sz);
        box(8.2, 1.9, 0.08, 'glass', sx, 0.1 + 1.6, sz - 4.03); box(0.12, 1.9, 0.1, 'trim', sx, 0.1 + 1.6, sz - 4.05); box(9.0, 0.5, 0.2, 'band', sx, 0.1 + 3.0, sz - 4.1);
        box(3.0, 0.2, 1.4, 'band', sx, 0.1 + 3.25, sz - 4.8); for (const px of [-1.4, 1.4]) box(0.14, 3.15, 0.14, 'steel', sx + px, 0.1 + 1.55, sz - 5.4);
        box(11.4, 1.4, 8.4, 'stone', sx, -0.5, sz); }
      // price/pole sign near the road: neutral "GAS"
      { const g2 = new T.Group(), c = cv(512, 300, (x, w, h) => { x.fillStyle = '#2f4358'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8e4d8'; x.fillRect(14, 14, w - 28, 8); x.fillRect(14, h - 22, w - 28, 8); x.fillStyle = '#f3efe2'; x.font = 'bold 170px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GAS', w / 2, h / 2); });
        const t = tex(c), sm = new T.MeshStandardMaterial({map: t, roughness: 0.6, emissive: 0x111820, emissiveIntensity: 0.3}); const mats = [MAT.band, MAT.band, MAT.band, MAT.band, sm, sm];
        const b = new T.Mesh(new T.BoxGeometry(2.8, 1.6, 0.2), mats); b.position.y = 6.2; g2.add(b); const p = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 5.6, 10), MAT.steel); p.position.y = 2.8; g2.add(p);
        const wp = l2w(o, -2, -19); g2.position.set(wp[0], base({x: wp[0], z: wp[1]}, [[0, 0]]), wp[1]); g2.rotation.y = TH; g2.name = 'gas-pole-sign'; G.add(g2); } }
    // asphalt apron (world quad from the road edge to the store), draped
    { const c = l2w(CAN, 0, 0), Q = [[-16, -26], [-16, 20], [20, 20], [20, -26]].map(([lx, lz]) => l2w(CAN, lx, lz)); quadGrid([Q[0], Q[3], Q[2], Q[1]], 'asph', 0.1, 6); }
    // flush the merged meshes into the scene
    for (const [key, list] of bins) { let n = 0; for (const g of list) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o3 = 0, o2 = 0;
      for (const g of list) { pos.set(g.attributes.position.array, o3); nor.set(g.attributes.normal.array, o3); uv.set(g.attributes.uv.array, o2); o3 += g.attributes.position.count * 3; o2 += g.attributes.position.count * 2; g.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeBoundingSphere();
      const m = new T.Mesh(g, MAT[key]); m.castShadow = m.receiveShadow = false; m.name = 'rcr-' + key; G.add(m); }
    return {T, MAT, tex, G, std};
  }

  // ---------- track: Whittenton Branch (to Taunton) on its real alignment (OSM), draped like the world's own rails ----------
  const BRANCH = [[-483.7, -2288.6], [-489, -2231], [-495, -2203], [-502, -2172], [-511, -2148], [-524, -2122], [-541, -2092], [-567, -2061], [-603, -2032], [-638, -2006], [-1451, -1453], [-1750, -1251],
    [-2007, -1078], [-2070, -1028], [-2137, -971], [-2200, -906], [-2254, -837], [-2301, -769], [-2350, -690], [-2652, -49], [-2659, -38], [-2666, -26], [-2676, -13], [-2816, 173], [-2835, 201], [-2848, 228],
    [-2860, 261], [-2868, 296], [-2873, 346], [-2879, 545], [-2882, 579], [-2885, 595], [-2887, 603]];
  function branch(X) {
    const {T, G} = X, GH = (x, z) => W3D.terrainH(x, z), bal = new T.MeshLambertMaterial({color: 0x786f64}), rail = new T.MeshStandardMaterial({color: 0x6a4a3a, metalness: 0.5, roughness: 0.7});
    const strip = (pts, off, w, dy, mat) => { const pos = [], idx = []; let k = 0;
      for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 8)), tx = (bx - ax) / L, tz = (bz - az) / L;
        for (let j = (i ? 1 : 0); j <= n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n, cx = x - tz * off, cz = z + tx * off, y = GH(cx, cz) + dy;
          pos.push(cx - tz * w / 2, y, cz + tx * w / 2, cx + tz * w / 2, y, cz - tx * w / 2); if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1); k++; } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nr = g.attributes.normal;
      for (let i = 0; i < nr.count; i++) if (nr.getY(i) < 0) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i)); const m = new T.Mesh(g, mat); m.material.side = T.DoubleSide; m.receiveShadow = true; m.frustumCulled = false; G.add(m); };
    const g = new T.Group(); g.name = 'whittenton-branch'; X.G.add(g); const keep = G; X.G = g;
    strip(BRANCH, 0, 3.4, 0.28, bal); strip(BRANCH, -0.72, 0.12, 0.45, rail); strip(BRANCH, 0.72, 0.12, 0.45, rail);
    X.G = keep; g.children.forEach(c => { c.material.polygonOffset = true; c.material.polygonOffsetFactor = -1; c.material.polygonOffsetUnits = -1; });
  }
  // ---------- junction signs + plaque ----------
  function signs(X) {
    const {T, tex} = X, G = X.G;
    const wrap = (x, t, mw) => { const out = []; let ln = ''; for (const w of t.split(' ')) { const c = ln ? ln + ' ' + w : w; if (x.measureText(c).width > mw && ln) { out.push(ln); ln = w; } else ln = c; } if (ln) out.push(ln); return out; };
    const dirTex = (big, small, arrow) => tex((() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#1f3a2b'; x.fillRect(0, 0, 1024, 220); x.strokeStyle = '#d9cfb2'; x.lineWidth = 8; x.strokeRect(10, 10, 1004, 200);
      x.fillStyle = '#ece3c8'; x.textBaseline = 'middle'; x.textAlign = arrow > 0 ? 'left' : 'right'; const tx = arrow > 0 ? 50 : 974; x.font = 'bold 84px Georgia, serif'; x.fillText(big, tx, 80); x.font = '46px Georgia, serif'; x.fillText(small, tx, 155);
      x.fillStyle = '#c9a85a'; x.beginPath(); if (arrow > 0) { x.moveTo(960, 110); x.lineTo(880, 60); x.lineTo(880, 160); } else { x.moveTo(64, 110); x.lineTo(144, 60); x.lineTo(144, 160); } x.fill(); return c; })());
    const gy = (x, z) => W3D.terrainH(x, z), at = (x, z) => { const g = new T.Group(); g.position.set(x, gy(x, z), z); g.rotation.y = Math.PI / 2; G.add(g); return g; };   // +z of the group faces east
    const pole = at(JX.x + 14, JX.z - 3), dm = new T.MeshStandardMaterial({color: 0x3a2d22, roughness: 0.8}); const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 4.6, 10), dm); p.position.y = 2.3; pole.add(p);
    [[1, 'NORTH', 'Easton \u00b7 Stoughton \u00b7 Boston', 1, 4.0], [2, 'SOUTH', 'Taunton \u00b7 Fall River \u00b7 Newport', -1, 3.2], [3, 'WEST', 'Whittenton Branch to Taunton', -1, 2.4]].forEach(([i, a, b, ar, y]) => {
      const m = new T.MeshStandardMaterial({map: dirTex(a, b, ar), roughness: 0.6}), bx = new T.Mesh(new T.BoxGeometry(3.2, 0.7, 0.1), [dm, dm, dm, dm, m, dm]); bx.position.set(ar > 0 ? 1.0 : -1.0, y, 0.0); pole.add(bx); });
    // dated-facts plaque on a slanted stand
    const st = at(JX.x + 14, JX.z + 6), c = document.createElement('canvas'); c.width = 1400; c.height = 1000; const x = c.getContext('2d');
    x.fillStyle = '#1f3a2b'; x.fillRect(0, 0, 1400, 1000); x.strokeStyle = '#d9cfb2'; x.lineWidth = 10; x.strokeRect(14, 14, 1372, 972); x.strokeStyle = '#9a7a3e'; x.lineWidth = 4; x.strokeRect(34, 34, 1332, 932);
    x.fillStyle = '#ece3c8'; x.textBaseline = 'top'; x.font = 'bold 62px Georgia, serif'; x.fillText('Raynham Junction', 70, 62); x.font = '36px Georgia, serif'; x.fillStyle = '#d8bf86'; x.fillText('Old Colony / Dighton & Somerset line and the Whittenton Branch', 70, 140);
    x.fillStyle = '#ece3c8'; x.font = '33px Georgia, serif';
    const facts = ['Old Colony timetables of 1889 list a Central Division route "Boston and Newport via Taunton": north toward Easton and Boston, south and west toward Taunton, New Bedford and Fall River.',
      '1866: the Dighton & Somerset Railroad opens through Raynham.', '1881-82: the Old Colony builds the 3-mile Whittenton Branch from Whittenton Junction to Raynham, so trains can use Taunton Central station.',
      '1893: the Old Colony is leased to the New York, New Haven & Hartford.', '1897: passenger service ends at Taunton\'s Dean Street station.', '1923: a new Raynham depot opens (Feb. 16).',
      '1932: track removed between Raynham and Dean Street.', '1958: last through passenger service on the Whittenton Branch; freight continues until it closes in 1966.'];
    let yy = 205; for (const f of facts) { const lines = wrap(x, f, 1250); for (const l of lines) { x.fillText(l, 70, yy); yy += 44; } yy += 16; }
    x.font = 'italic 26px Georgia, serif'; x.fillStyle = '#b9aa85'; x.fillText('Sources: Wikipedia (Whittenton Branch; Raynham Place station), SAILS Raynham Remembers, OpenStreetMap.', 70, 930);
    const pm = new T.MeshStandardMaterial({map: tex(c), roughness: 0.6}); const slab = new T.Mesh(new T.BoxGeometry(2.6, 1.86, 0.12), [dm, dm, dm, dm, pm, dm]); slab.position.set(0, 1.55, 0.0); slab.rotation.x = -0.25; st.add(slab);
    for (const s of [-1, 1]) { const lg = new T.Mesh(new T.BoxGeometry(0.14, 1.5, 0.14), dm); lg.position.set(s * 1.1, 0.75, -0.25); st.add(lg); }
  }
  // ---------- clearing: trees on the footprints and along the rights-of-way, Google tiles off here ----------
  function clearTrees(T, circles, lines) {
    let n = 0; const dseg = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(px - a[0] - t * vx, pz - a[1] - t * vz); };
    for (const im of W3D.root.children) { if (!im.isInstancedMesh || im.count < 200 || im.position.lengthSq() > 0.01 || im.rotation.y !== 0 || im.scale.x !== 1) continue; const e = im.instanceMatrix.array; let ch = false;
      for (let i = 0; i < im.count; i++) { const o = i * 16; if (e[o] === 0 && e[o + 5] === 0) continue; const px = e[o + 12], pz = e[o + 14]; let hit = false;
        for (const [cx, cz, r] of circles) if (Math.hypot(px - cx, pz - cz) < r) { hit = true; break; }
        if (!hit) for (const [pts, w] of lines) { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; if (px < Math.min(a[0], b[0]) - w || px > Math.max(a[0], b[0]) + w || pz < Math.min(a[1], b[1]) - w || pz > Math.max(a[1], b[1]) + w) continue; if (dseg(px, pz, a, b) < w) { hit = true; break; } } if (hit) break; }
        if (hit) { e[o] = e[o + 1] = e[o + 2] = e[o + 4] = e[o + 5] = e[o + 6] = e[o + 8] = e[o + 9] = e[o + 10] = 0; ch = true; n++; } }
      if (ch) im.instanceMatrix.needsUpdate = true; }
    return n;
  }
  let mainPts = null;
  async function init() {
    const X = build(); branch(X); signs(X);
    try { const r = await fetch('/raynham/vr/w3d/water_t.json?v=9'); const j = await r.json(); mainPts = j.rail.pts.filter(p => p[1] < -1100); } catch (e) { mainPts = null; }
    const circles = [[-194, -3003, 24], [-186, -3040, 22], [-125, -3003, 20], [-100, -3001, 12], [JX.x + 14, JX.z, 14]];
    const lines = [[BRANCH, 7]]; if (mainPts) lines.push([mainPts, 7]);
    const run = () => log('trees cleared: ' + clearTrees(X.T, circles, lines)); run(); let n = 0; const iv = setInterval(() => { if (++n > 400) clearInterval(iv); if (!window.W3D_READY) return; clearInterval(iv); run(); setTimeout(run, 6000); }, 500);
    // Google tiles off over the church lot, the gas station and the junction (hand-built here instead)
    (W3D.maskHooks = W3D.maskHooks || []).push(h => { h.rect(-232, -3066, -84, -2934, 8); h.rect(JX.x - 10, JX.z - 22, JX.x + 40, JX.z + 24, 8); });
    { let k = 0; const iv2 = setInterval(() => { const RE = W3D.realEarth; if (++k > 240) clearInterval(iv2); if (!(RE && RE.rebuildMask && W3D.clipU && W3D.clipU.jfMask && W3D.clipU.jfMask.value)) return; clearInterval(iv2); RE.rebuildMask(); }, 250); }
    const q = new URLSearchParams(location.search).get('spot'); if (q === 'calvary-chapel' || q === 'raynham-junction' || q === 'raynham-church' || q === 'gas-station' || q === 'whittenton-branch') { const f = W3D.spots[q]; setTimeout(f, 300); setTimeout(f, 1800); setTimeout(f, 4000); }
    log('ready: church ' + CH.x + ',' + CH.z + ' gas ' + CAN.x + ',' + CAN.z + ' junction ' + JX.x + ',' + JX.z);
  }
  let tries = 0; const iv = setInterval(() => { if (!(window.W3D && W3D.root && W3D.spots && W3D.teleportTo && W3D.groundAt && window.THREE && W3D.terrainH && W3D.terrainH(CH.x, CH.z) > 5)) { if (++tries > 900) clearInterval(iv); return; }
    clearInterval(iv); init().catch(e => console.warn('raynham church: ' + (e && e.message || e))); }, 500);
})();
