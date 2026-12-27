/* Thrasher St railroad tunnel + Old Colony Greenway (Dec 2 2026; trimmed Dec 6 2026). Additive script (w3d/fowlinggreen.js).
   World frame of geo.json: x = (lon + 71.06797287) * 82938.78, z = (41.92865815 - lat) * 111071.94.
   - Railroad: the Old Colony line stays underground from King Philip St to a south portal at 41.913821,-71.078100 = world
     (-839.9, 1648) on the real right-of-way, ~480 m south of Thrasher St.
     The portal itself is moved in water_t.json (world.js carves the cut and draws the rails); this file dresses the portal and the greenway.
   Dec 6 2026: the buildings, lots, lawns, gate, light tower, path signs and the roadside board that stood on the wooded block by
   E Britannia St were removed from the public site (the woods there are left as they are). Spots and menu entries kept:
   railroad-tunnel, palace-suites, windsor-suites, hotel-suites. Family-friendly; no real names or addresses on any sign. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const log = m => { try { console.log('FGC ' + m); } catch (e) {} };
  const hud = m => { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const PORTAL = {x: -839.9, z: 1648.0, a: 2.8778808191275274};
  const PATHS = [
    {id: 'greenway', name: 'Old Colony Greenway', note: 'Public walk over the buried railroad, from Thrasher St to the tunnel portal', pts: [[-712, 1172], [-740, 1280], [-770, 1395], [-800, 1505], [-826, 1600], [-835, 1630]]}
  ];
  const PATH = (id) => PATHS.find(q => q.id === id);
  window.FP_FGC_PATHS = PATHS.map(p => [p.id, p.name]);
  const MENU_ALL = [['railroad-tunnel', 'Railroad Tunnel Portal (Thrasher St)'],
    ['palace-suites', 'Palace Suite Directory'], ['windsor-suites', 'Windsor Tower Suites'], ['hotel-suites', 'Debutante Hotel Suites']];
  window.FP_FGC_MENU = MENU_ALL.slice();

  // keep generic houses off the woods by Thrasher St, the portal cut and the greenway (read when home3d builds its tiles, so register right away)
  W3D.keepOut = (W3D.keepOut || []).concat([{x: -662, z: 735, r: 70, name: 'Thrasher woods'}, {x: -578, z: 905, r: 85, name: 'Thrasher woods'}, {x: -548, z: 795, r: 45, name: 'Thrasher woods'},
    {x: -668, z: 1075, r: 72, name: 'Thrasher woods'}, {x: -700, z: 900, r: 30, name: 'Thrasher woods'}, {x: -845, z: 1700, r: 70, name: 'Thrasher St tunnel cut'},
    {x: -760, z: 1330, r: 40, name: 'Old Colony Greenway'}, {x: -805, z: 1500, r: 40, name: 'Old Colony Greenway'}]);

  const visibleMenu = () => MENU_ALL;
  const syncFgcMenu = () => { window.FP_FGC_MENU = visibleMenu(); try { if (window.JFVR_ingestFgc) window.JFVR_ingestFgc(); } catch (e) {} };
  const pitch = d => { setTimeout(() => { const c = document.querySelector('[camera]'), lc = c && c.components['look-controls']; if (lc && lc.pitchObject) lc.pitchObject.rotation.x = d * Math.PI / 180; }, 60); };
  const fly = on => { if (window.JFVR) JFVR.fly = on; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', on ? 'Fly: ON' : 'Fly: OFF'); };
  let G = null, ST = null;   // root group, state

  /* ---------- spots ---------- */
  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
  const SPOTS = {
    'railroad-tunnel': () => { fly(false); const ux = -Math.sin(PORTAL.a), uz = -Math.cos(PORTAL.a); W3D.teleportTo(PORTAL.x + ux * 20, undefined, PORTAL.z + uz * 20, -15.2); hud('Thrasher St Tunnel - south portal of the Old Colony line'); },
    'palace-suites': () => { const b = ST && ST.boards && ST.boards.palais; if (!b) return (W3D.spots.palais || (() => {}))(); fly(false); W3D.teleportTo(b.x - 5.5, b.y + 0.05, b.z, -90); hud('Palais de l\u2019\u00c9tang du Roi - Family Wing suite directory'); },
    'windsor-suites': () => { const b = ST && ST.boards && ST.boards.windsor; if (!b) return (W3D.spots['palais-windsor'] || (() => {}))(); fly(false); W3D.teleportTo(b.x, b.y + 0.05, b.z + 5.5, 0); hud('Windsor Ward - Tour Ronde suite directory'); },
    'hotel-suites': () => { const b = ST && ST.boards && ST.boards.hotel; fly(false); W3D.teleportTo(-766, undefined, 658, 90); hud('Debutante Hotel - Royal Floor suite directory'); }
  };
  const ALIAS = {'thrasher-tunnel': 'railroad-tunnel', 'tunnel-portal': 'railroad-tunnel', 'old-colony-greenway': 'railroad-tunnel', 'palais-suites': 'palace-suites', 'palace-apartments': 'palace-suites',
    'castle-suites': 'windsor-suites', 'tour-ronde-suites': 'windsor-suites', 'debutante-suites': 'hotel-suites'};
  (function reg() { if (!(W3D.spots && W3D.teleportTo)) return setTimeout(reg, 300);
    Object.keys(SPOTS).forEach(k => { W3D.spots[k] = SPOTS[k]; }); Object.keys(ALIAS).forEach(k => { W3D.spots[k] = SPOTS[ALIAS[k]]; });
    const q = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(), k = SPOTS[q] ? q : ALIAS[q];
    if (k) (function wait(n) { if (n > 600) return;
      if (!(window.W3D_READY && G && !(W3D.arrival && W3D.arrival.active)) || (/suites/.test(k) && k !== 'hotel-suites' && !(ST.boards[k === 'palace-suites' ? 'palais' : 'windsor']) && n < 200)) return setTimeout(() => wait(n + 1), 500);
      const f = SPOTS[k]; f(); setTimeout(f, 1500); setTimeout(f, 4000); })(0);
    menus(); })();
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    syncFgcMenu();
    const vis = new Set(visibleMenu().map(([id]) => id));
    MENU_ALL.forEach(([w, l]) => { const fn = () => { const f = W3D.spots[w]; if (f) f(); };
      const btn = document.querySelector('#ui button[data-w="' + w + '"]') || (inbox && inbox.querySelector('button[data-w="' + w + '"]'));
      const id = 'jfv-fg-' + w, pl = document.getElementById(id);
      if (!vis.has(w)) { if (btn) btn.remove(); if (pl) pl.remove(); return; }
      if (inbox && !btn) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); inbox.appendChild(b); }
      if (bar && !pl) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#e9c46a');
        const t = document.createElement('a-text'); t.setAttribute('value', l); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.8); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', fn); bar.appendChild(p); } }); }
  /* Dec 6 2026 (load speed): re-run menus() only when one of its buttons is actually missing (it rebuilt the VR menu every 1.5 s for 3 minutes) */
  const menuGap = () => { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    return visibleMenu().some(([w]) => (inbox && !(document.querySelector('#ui button[data-w="' + w + '"]') || inbox.querySelector('button[data-w="' + w + '"]'))) || (bar && !document.getElementById('jfv-fg-' + w))); };
  const miv = setInterval(() => { if ((document.getElementById('vrbar') || document.getElementById('ui')) && menuGap()) menus(); }, 1500); setTimeout(() => clearInterval(miv), 180000);
  setInterval(() => { const next = visibleMenu(); const cur = window.FP_FGC_MENU || []; if (next.length !== cur.length || next.some((e, i) => !cur[i] || e[0] !== cur[i][0])) menus(); }, 2000);

  /* ---------- Real Earth: our own ground along the greenway and the portal cut ---------- */
  (W3D.maskHooks = W3D.maskHooks || []).push(h => { h.line(PATH('greenway').pts.concat([[PORTAL.x, PORTAL.z]]), 40);
    h.rect(PORTAL.x - 45, PORTAL.z - 25, PORTAL.x + 25, PORTAL.z + 160, 10); });

  /* ---------- build ---------- */
  const tick = setInterval(() => { if (G) return clearInterval(tick); if (!(window.W3D_READY && W3D.root && window.THREE && W3D.terrainH)) return; clearInterval(tick);
    try { build(); } catch (e) { log('build failed ' + (e && e.stack || e)); } }, 1000);

  function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function tex(c, rep) { const T = THREE, t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || t.colorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
  function noiseTex(base, var1, n, w) { return tex(cv(w || 256, w || 256, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { x.fillStyle = var1[i % var1.length]; x.globalAlpha = 0.25 + (i % 7) / 14; const s = 1 + (i % 4); x.fillRect((i * 7919) % W, (i * 104729) % H, s, s); } x.globalAlpha = 1; }), true); }

  function build() {
    const T = THREE; G = new T.Group(); G.name = 'thrasher-tunnel-greenway'; W3D.root.add(G);
    ST = {T, G, btns: [], boards: {}};
    const stubBoard = o => ({g: new T.Group(), c: null, t: null, redraw() {}, y: o.y || 0, x: o.x, z: o.z, W: 0, H: 0});   // invisible anchors for the suite spots
    const M = {
      grass: new T.MeshLambertMaterial({map: noiseTex('#3b5a2b', ['#335226', '#456634', '#3f5f2f', '#4b6b37'], 2600)}),
      lime: new T.MeshStandardMaterial({color: 0xd9ccb0, roughness: 0.85}), lime2: new T.MeshStandardMaterial({color: 0xa89a80, roughness: 0.9}),
      granite: new T.MeshStandardMaterial({color: 0x9b968d, roughness: 0.9}), brick: new T.MeshStandardMaterial({color: 0x8e4a36, roughness: 0.85}),
      iron: new T.MeshStandardMaterial({color: 0x23211f, roughness: 0.6, metalness: 0.5}), timber: new T.MeshStandardMaterial({color: 0x7a5a3c, roughness: 0.85}),
      black: new T.MeshBasicMaterial({color: 0x0b0b0b})
    };
    const corridor = (x, z) => { const P = PATH('greenway').pts.concat([[PORTAL.x, PORTAL.z]]); for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
      if (Math.hypot(x - ax - ex * t, z - az - ez * t) < 11) return true; } return false; };
    const clearTrees = () => { const m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
      W3D.root.traverse(o => { if (!o.isInstancedMesh || !/^trees/.test(o.name || '')) return; let ch = 0;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x < -870 || p.x > -440 || p.z < 1100 || p.z > 1700) continue; if (corridor(p.x, p.z)) { o.setMatrixAt(i, zero); ch++; } }
        if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } }); return n; };
    const nT = clearTrees(); [4000, 12000, 30000].forEach(t => setTimeout(clearTrees, t));

    function lift(x, z, dy) { const a = tH(x - 6, z), b = tH(x + 6, z), c = tH(x, z - 6), d = tH(x, z + 6), h = tH(x, z); return dy + 0.12 + Math.min(3, 0.5 * (Math.max(a, b, c, d, h) - Math.min(a, b, c, d, h))); }
    function strip(pts, off, w, dy, mat, parent, name) {
      const pos = [], uv = [], idx = []; let k = 0, run = 0;
      for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 3)), tx = (bx - ax) / L, tz = (bz - az) / L;
        for (let j = (i ? 1 : 0); j <= n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n, cx = x - tz * off, cz = z + tx * off;
          const lx = cx - tz * w / 2, lz = cz + tx * w / 2, rx = cx + tz * w / 2, rz = cz - tx * w / 2; run += (j ? L / n : 0);
          pos.push(lx, tH(lx, lz) + lift(lx, lz, dy), lz, rx, tH(rx, rz) + lift(rx, rz, dy), rz); uv.push(0, run / 3, w / 3, run / 3);
          if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1); k++; } }
      if (k < 2) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) if (nr.getY(i) < 0) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i));
      const m = new T.Mesh(g, mat); m.name = name || 'fgc-strip'; m.receiveShadow = true; (parent || G).add(m); return m;
    }
    strip(PATH('greenway').pts.concat([[PORTAL.x + 3, PORTAL.z - 8]]), 0, 20, 0.06, M.grass, G, 'fgc-greenway-meadow');

    /* tunnel portal facade (south portal moved here in water_t.json): granite jambs, brick voussoir arch, keystone, nameplate, parapet */
    { const yF = tH(PORTAL.x, PORTAL.z), P = new T.Group(); P.name = 'fgc-tunnel-portal'; P.position.set(PORTAL.x, yF, PORTAL.z); P.rotation.y = PORTAL.a; G.add(P);
      const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; P.add(m); return m; };
      for (const s of [-1, 1]) { add(new T.BoxGeometry(0.9, 3.1, 0.7), M.granite, s * 3.25, 1.55, -0.3); add(new T.BoxGeometry(1.4, 8.4, 0.9), M.lime2, s * 6.2, 4.2, -0.35); }
      const ring = add(new T.TorusGeometry(3.25, 0.45, 8, 28, Math.PI), M.brick, 0, 3.1, -0.3); ring.scale.z = 1.6;
      add(new T.BoxGeometry(0.8, 1.0, 0.8), M.granite, 0, 6.4, -0.4);
      add(new T.BoxGeometry(5.6, 3.0, 0.1), M.black, 0, 4.4, 0.05);   // dark fill above the world's arch
      add(new T.BoxGeometry(14, 0.5, 1.0), M.granite, 0, 8.3, -0.4);
      const np = tex(cv(1024, 160, (x, W, H) => { x.fillStyle = '#d9ccb0'; x.fillRect(0, 0, W, H); x.strokeStyle = '#6d5f48'; x.lineWidth = 6; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = '#3a3026'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 74px Georgia, serif'; x.fillText('THRASHER STREET TUNNEL', W / 2, 62); x.font = '40px Georgia, serif'; x.fillText('OLD COLONY LINE \u00b7 SOUTH PORTAL', W / 2, 122); }));
      const plate = add(new T.PlaneGeometry(5.6, 0.88), new T.MeshStandardMaterial({map: np, roughness: 0.8}), 0, 7.35, -0.86); plate.rotation.y = Math.PI;
      ST.portal = {x: PORTAL.x, y: yF, z: PORTAL.z, P}; }

    /* signs, plaques, boards (canvas) + VR-clickable planes */
    const scene = document.querySelector('a-scene');
    const btn = (wx, wy, wz, ry, w, h, fn) => { if (!scene) return; const ent = document.createElement('a-entity'); ent.setAttribute('position', wx.toFixed(2) + ' ' + wy.toFixed(2) + ' ' + wz.toFixed(2)); ent.setAttribute('rotation', '0 ' + (ry * 180 / Math.PI).toFixed(1) + ' 0');
      const pl = document.createElement('a-plane'); pl.className = 'btn'; pl.setAttribute('width', w); pl.setAttribute('height', h); pl.setAttribute('material', 'shader:flat;opacity:0;transparent:true;depthWrite:false'); pl.setAttribute('position', '0 0 0.06');
      pl.addEventListener('click', e => { if (e && e.stopPropagation) e.stopPropagation(); fn(); }); ent.appendChild(pl); scene.appendChild(ent); ST.btns.push(ent); return ent; };
    const board = (o) => { // o: {x, z, y?, ry, w, h, post, draw(ctx,W,H), name, parent}
      const W = o.cw || 1024, H = Math.round(W * o.h / o.w), c = cv(W, H, (x) => o.draw(x, W, H)), t = tex(c), face = new T.MeshStandardMaterial({map: t, roughness: 0.9, color: 0xdedede, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4}), dk = M.timber;
      const g = new T.Group(); g.name = o.name || 'fgc-sign'; const y0 = o.y != null ? o.y : tH(o.x, o.z), lift = o.lift != null ? o.lift : 1.6;
      const bd = new T.Mesh(new T.BoxGeometry(o.w, o.h, 0.08), [dk, dk, dk, dk, face, dk]); bd.position.y = lift; g.add(bd);
      if (o.post !== false) for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.1, lift + o.h / 2, 0.1), M.iron); p.position.set(s * (o.w / 2 - 0.08), (lift + o.h / 2) / 2, -0.06); g.add(p); }
      g.position.set(o.x, y0, o.z); g.rotation.y = o.ry; (o.parent || G).add(g);
      const b = {g, c, t, redraw: fn => { const x = c.getContext('2d'); x.clearRect(0, 0, W, H); (fn || o.draw)(x, W, H); t.needsUpdate = true; }, y: y0, x: o.x, z: o.z, W, H};
      if (o.click) btn(o.x + Math.sin(o.ry) * 0.05, y0 + lift, o.z + Math.cos(o.ry) * 0.05, o.ry, o.w, o.h, o.click); return b; };
    const frame = (x, W, H, bg, edge) => { x.fillStyle = bg || '#efe6d2'; x.fillRect(0, 0, W, H); x.strokeStyle = edge || '#6b5034'; x.lineWidth = Math.max(8, W / 90); x.strokeRect(x.lineWidth / 2 + 4, x.lineWidth / 2 + 4, W - x.lineWidth - 8, H - x.lineWidth - 8); x.textAlign = 'center'; x.textBaseline = 'middle'; };
    // detail card (one, re-used): pops up over whatever was clicked
    const card = (() => { const W = 1024, H = 720, c = cv(W, H, () => {}), t = tex(c), m = new T.Mesh(new T.PlaneGeometry(2.4, 1.69), new T.MeshBasicMaterial({map: t, side: T.DoubleSide, toneMapped: false})); m.visible = false; m.name = 'fgc-card'; G.add(m);
      let timer = 0; return {show(x, y, z, lines) { const k = c.getContext('2d'); frame(k, W, H, '#f6efdf', '#8a6a3a'); k.textAlign = 'left'; let yy = 70;
          lines.forEach(([s, f, col]) => { k.font = f; k.fillStyle = col || '#2b2118'; String(s).split('\n').forEach(l => { k.fillText(l, 52, yy); yy += parseInt(f.match(/(\d+)px/)[1], 10) * 1.28; }); }); t.needsUpdate = true;
          const cam = document.querySelector('[camera]'), cp = new T.Vector3(); cam.object3D.getWorldPosition(cp); m.position.set(x, y, z); m.lookAt(cp.x, y, cp.z); m.visible = true; clearTimeout(timer); timer = setTimeout(() => { m.visible = false; }, 30000); },
        hide() { m.visible = false; }}; })();
    ST.card = card;
    { const ux = -Math.sin(PORTAL.a), uz = -Math.cos(PORTAL.a), x = PORTAL.x + ux * 22 + uz * 7, z = PORTAL.z + uz * 22 - ux * 7, y = tH(x, z);
      board({x, z, y, ry: Math.atan2(ux, uz), w: 2.2, h: 1.3, lift: 1.4, cw: 1024, name: 'fgc-tunnel-sign', draw: (k, W, H) => { frame(k, W, H, '#14243a', '#d8b45a'); k.fillStyle = '#ffd987'; k.font = 'bold 84px Georgia, serif'; k.fillText('THRASHER ST TUNNEL', W / 2, H * 0.2);
        k.fillStyle = '#f2f0e8'; k.font = '42px Georgia, serif'; ['The Old Colony line runs underground from here,', 'under Thrasher St and the pond,', 'to its north portal under King Philip St.', 'Above it: the Old Colony Greenway (open to all).'].forEach((l, i) => k.fillText(l, W / 2, H * (0.42 + i * 0.13))); },
        click: () => { card.show(x, y + 3.6, z, [['Thrasher Street Tunnel', 'bold 58px Georgia, serif', '#14243a'], ['South portal \u00b7 41.913821 N, 71.078100 W', '36px Georgia, serif'], ['~480 m south of Thrasher St on the real right-of-way', '32px Georgia, serif'], ['Granite jambs, brick arch, keystone, parapet', '32px Georgia, serif'], ['Surface above: the Old Colony Greenway', 'italic 30px Georgia, serif']]); hud('Thrasher Street Tunnel - south portal'); }}); }


    /* invisible anchors for the suite spots: Debutante Hotel, palace and Windsor ward (nothing drawn) */
    { const y = (W3D.groundAt ? W3D.groundAt(-772, 657, tH(-772, 657) + 3) : tH(-772, 657)); ST.boards.hotel = stubBoard({x: -772, z: 657, y}); }
    (function palaceBoards(n) { if (n > 240) return; const P = window.FP_PALAIS; if (!(P && P.X && W3D.spots && W3D.spots.palais && W3D.groundAt)) return setTimeout(() => palaceBoards(n + 1), 1000);
      try { const X = P.X, Z = P.Z, Y0 = P.Y0 || 58; let x = X(137), z = Z(0) + 12; let y = W3D.groundAt(x, z, Y0 + 3); if (!isFinite(y) || Math.abs(y - Y0) > 6) y = Y0;
        ST.boards.palais = stubBoard({x, z, y});
        x = X(60); z = Z(-140) - 7; y = W3D.groundAt(x, z, tH(x, z) + 4); if (!isFinite(y)) y = tH(x, z);
        ST.boards.windsor = stubBoard({x: x + 4, z, y});
        log('suite anchors ok'); } catch (e) { log('suite anchors ' + e.message); } })(0);

    /* per-frame: distance culling */
    const cam = document.querySelector('[camera]'), cp = new T.Vector3();
    (function loop() { requestAnimationFrame(loop); const now = performance.now();
      if (cam && (now | 0) % 8 === 0) { cam.object3D.getWorldPosition(cp); const d = Math.hypot(cp.x + 780, cp.z - 1400); G.visible = d < 2600; } })();
    W3D.fowlingGreen = {version: 2, paths: PATHS.map(p => p.name), portal: PORTAL, state: ST, refreshOwner() {}};
    if (W3D.realEarth && W3D.realEarth.rebuildMask) try { W3D.realEarth.rebuildMask(); } catch (e) {}
    log('built: tunnel portal + greenway, trees cleared ' + nT);
  }
})();
