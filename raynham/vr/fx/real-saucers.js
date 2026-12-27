/* Real Saucers You Can Build (Dec 5 2026). Public display on the launch field south of the Space & Future Tech Museum.
   Four low-poly, life-size models of real, buildable saucer-shaped craft (fans, rotors, air cushion; no antigravity), each with a sign:
   name, size, rough cost, and whether it really flies. Spot: ?spot=saucers (aliases real-saucers, saucer-builds, saucer-display).
   Debug: FP_REAL_SAUCERS. */
(function () {
  'use strict';
  const W = window, W3D = W.W3D = W.W3D || {};
  const CX = 1025, CZ = -450, LOAD = 800, DROP = 1200;
  const ST = W.FP_REAL_SAUCERS = {built: false, tris: 0, ms: 0, y: null};
  const log = m => { try { console.log('real-saucers: ' + m); } catch (e) {} };
  const gnd = (x, z) => { let y = null; try { if (W3D.groundAt) y = W3D.groundAt(x, z, 400); } catch (e) {} if (!isFinite(y)) { try { y = W3D.terrainH ? W3D.terrainH(x, z) : null; } catch (e) {} } return isFinite(y) ? y : null; };
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 5000); else if (W.JFVR && W.JFVR.hud) W.JFVR.hud(m); } catch (e) {} };

  // model slots, west -> east. x offset from CX, model radius r (m)
  const ITEMS = [
    {id: 'a', dx: 19, r: 0.6, title: 'Disc drone with hidden rotors', tag: 'A', flies: 'YES', fc: '#46d36b',
      lines: [['Size', '30-35 cm across, under 250 g (shown life size)'], ['Rough cost', '$250-450 with radio and charger'], ['Really flies?', 'YES - a small RC drone, 4-6 minute flights'],
        ['Rules', 'Flying for fun: free FAA TRUST test. Under 250 g: no registration']]},
    {id: 'b', dx: 8, r: 1.2, title: 'Ducted-fan disc (unmanned)', tag: 'B', flies: 'YES', fc: '#46d36b',
      lines: [['Size', '1.2-1.5 m across, 6-12 kg'], ['Rough cost', '$1,500-4,000'], ['Really flies?', 'YES - unmanned, 8-15 minutes. Cannot carry a person'],
        ['Rules', 'Register with the FAA ($5), Remote ID, TRUST or Part 107']]},
    {id: 'c', dx: -3.5, r: 1.45, title: 'Ride-on hovercraft saucer', tag: 'C', flies: 'NO', fc: '#f2c744',
      lines: [['Size', '2.4 m (8 ft) round, one rider'], ['Rough cost', '$1,200-3,500 (indoor leaf-blower disc $150-300)'], ['Really flies?', 'NO - rides on an air cushion 15-25 cm up'],
        ['Rules', 'Not an aircraft. Register as a motorboat for public water in MA']]},
    {id: 'd', dx: -17, r: 2.5, title: 'Part 103 ultralight saucer (concept)', tag: 'D', flies: 'YES*', fc: '#ef9a50',
      lines: [['Size', '4-5 m ring, 8 electric rotors, one seat'], ['Rough cost', '$40,000-150,000+'], ['Really flies?', 'YES in principle - expert build only, very risky'],
        ['Rules', 'Under 254 lb empty incl. batteries, 55 kt max, daylight, no towns']]}
  ];

  const HEAD = "Cinzel,'Trajan Pro',Georgia,serif", BODY = "Inter,'Helvetica Neue',Arial,sans-serif";
  function canvasTex(T, w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function wrap(g, s, maxW) { const out = []; let line = ''; for (const w of String(s).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; }
  function signTex(T, it) {
    return canvasTex(T, 900, 600, (g, w, h) => {
      g.fillStyle = '#14181d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b77e'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#d9b77e'; g.beginPath(); g.arc(70, 72, 38, 0, Math.PI * 2); g.fill(); g.fillStyle = '#14181d'; g.font = `700 46px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.tag, 70, 75);
      g.textAlign = 'left'; g.fillStyle = '#f1e6d0'; let fs = 40; g.font = `600 ${fs}px ${HEAD}`; while (g.measureText(it.title).width > w - 345 && fs > 22) { fs -= 2; g.font = `600 ${fs}px ${HEAD}`; } g.fillText(it.title, 125, 74);
      let y = 140;
      for (const [k, v] of it.lines) {
        g.font = `600 24px ${BODY}`; g.fillStyle = k === 'Really flies?' ? it.fc : '#d9b77e'; g.fillText(k.toUpperCase(), 40, y); y += 34;
        g.font = `400 30px ${BODY}`; g.fillStyle = '#f1e6d0'; for (const ln of wrap(g, v, w - 80)) { g.fillText(ln, 40, y); y += 36; } y += 12;
      }
      g.fillStyle = it.fc; g.fillRect(w - 190, 30, 160, 56); g.fillStyle = '#14181d'; g.font = `700 30px ${BODY}`; g.textAlign = 'center'; g.fillText('FLIES: ' + it.flies, w - 110, 60);
    });
  }
  function headerTex(T) {
    return canvasTex(T, 1400, 360, (g, w, h) => {
      g.fillStyle = '#14181d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b77e'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d9b77e'; g.font = `600 70px ${HEAD}`; g.fillText('REAL SAUCERS YOU CAN BUILD', w / 2, 110);
      g.fillStyle = '#f1e6d0'; g.font = `400 38px ${BODY}`; g.fillText('Fans, rotors and air cushions: real, tested physics.', w / 2, 205);
      g.fillText('No tested antigravity or UFO drive exists yet. These four do work.', w / 2, 258);
      g.fillStyle = '#9aa3ad'; g.font = `400 26px ${BODY}`; g.fillText('Sizes and costs are rough Dec 2026 estimates. FAA: faa.gov/uas', w / 2, 315);
    });
  }

  function build() {
    if (ST.built || !W3D.root || typeof THREE === 'undefined') return; const T = THREE, t0 = performance.now();
    try {
      const L = (c, o) => new T.MeshLambertMaterial(Object.assign({color: c}, o || {}));
      const M = {shell: L(0xc9ced4), dark: L(0x2a2e33), mid: L(0x6d747c), white: L(0xeef0f2), rubber: L(0x1b1c1e), wood: L(0xb08a5a), red: L(0xb3261e), glow: new T.MeshBasicMaterial({color: 0x7fe7ff}),
        blur: new T.MeshBasicMaterial({color: 0x222222, transparent: true, opacity: 0.35, depthWrite: false}), glass: L(0x88b4cc, {transparent: true, opacity: 0.45}), gravel: L(0x9c958a), post: L(0x3a3d42), gold: L(0xd9b77e)};
      const site = new T.Group(); site.name = 'real-saucers';
      const add = (p, geo, mat, x, y, z, rx, ry, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; p.add(m); return m; };
      const cyl = (rt, rb, h, s) => new T.CylinderGeometry(rt, rb, h, s || 16);
      const spinners = [];
      const rotor = (p, x, y, z, R, blades) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g);
        for (let k = 0; k < (blades || 2); k++) add(g, new T.BoxGeometry(R * 2, 0.01 + R * 0.02, R * 0.16), M.dark, 0, 0, 0, 0, k * Math.PI / (blades || 2));
        add(g, cyl(R * 0.12, R * 0.12, R * 0.12, 8), M.mid); add(g, new T.CircleGeometry(R, 16), M.blur, 0, 0.004, 0, -Math.PI / 2); spinners.push(g); return g; };
      const duct = (p, x, y, z, R, h, mat) => add(p, new T.CylinderGeometry(R + 0.04 * R + 0.01, R + 0.04 * R + 0.01, h, 20, 1, true), mat || M.shell, x, y, z).material.side = T.DoubleSide;

      // A: small disc drone, 0.34 m, hovering over a pedestal
      function mkA(g) {
        add(g, cyl(0.25, 0.32, 1.05, 12), M.post, 0, 0.525, 0); add(g, cyl(0.34, 0.34, 0.04, 16), M.gold, 0, 1.07, 0);
        const d = new T.Group(); d.position.y = 1.32; g.add(d); const R = 0.17;
        add(d, cyl(R, R * 0.92, 0.035, 24), M.shell, 0, 0, 0); add(d, new T.SphereGeometry(R * 0.38, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 0.017, 0);
        add(d, new T.TorusGeometry(R, 0.006, 4, 24), M.glow, 0, -0.005, 0, Math.PI / 2);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * R * 0.58, z = Math.sin(a) * R * 0.58; add(d, cyl(0.055, 0.055, 0.04, 14), M.dark, x, 0.001, z); rotor(d, x, 0.012, z, 0.05, 2); }
        ST.bobA = d;
      }
      // B: 1.4 m ducted-fan disc on legs
      function mkB(g) {
        const R = 0.7, y0 = 0.45; const d = new T.Group(); d.position.y = y0; g.add(d);
        add(d, cyl(R, R * 0.9, 0.14, 28), M.white); add(d, cyl(R * 0.36, R * 0.42, 0.16, 16), M.mid, 0, 0.12, 0); add(d, new T.SphereGeometry(R * 0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 0, 0.2, 0);
        add(d, new T.TorusGeometry(R, 0.012, 4, 28), M.glow, 0, -0.03, 0, Math.PI / 2);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.cos(a) * R * 0.62, z = Math.sin(a) * R * 0.62; add(d, cyl(0.2, 0.2, 0.15, 18), M.dark, x, 0.004, z); rotor(d, x, 0.05, z, 0.18, 2); }
        for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.5; add(g, cyl(0.02, 0.02, y0, 6), M.mid, Math.cos(a) * R * 0.5, y0 / 2, Math.sin(a) * R * 0.5); add(g, cyl(0.05, 0.05, 0.02, 8), M.dark, Math.cos(a) * R * 0.5, 0.01, Math.sin(a) * R * 0.5); }
        add(d, new T.BoxGeometry(0.12, 0.05, 0.06), M.red, R * 0.35, 0.22, 0);   // Remote ID module
      }
      // C: 2.4 m hovercraft saucer
      function mkC(g) {
        const R = 1.2; add(g, new T.CylinderGeometry(R + 0.12, R + 0.02, 0.26, 24), M.rubber, 0, 0.13, 0); add(g, new T.TorusGeometry(R + 0.04, 0.13, 6, 24), M.rubber, 0, 0.2, 0, Math.PI / 2);
        add(g, cyl(R, R, 0.06, 24), M.wood, 0, 0.32, 0); add(g, new T.TorusGeometry(R, 0.03, 4, 24), M.red, 0, 0.35, 0, Math.PI / 2);
        duct(g, 0, 0.5, 0.35, 0.33, 0.3); add(g, new T.CircleGeometry(0.33, 16), M.blur, 0, 0.44, 0.35, -Math.PI / 2); rotor(g, 0, 0.45, 0.35, 0.3, 4);   // lift fan
        add(g, new T.BoxGeometry(0.3, 0.25, 0.3), M.dark, 0.45, 0.48, 0.35);   // small engine
        add(g, new T.BoxGeometry(0.45, 0.08, 0.4), M.dark, 0, 0.42, -0.25); add(g, new T.BoxGeometry(0.45, 0.4, 0.08), M.dark, 0, 0.62, -0.06);   // seat
        add(g, cyl(0.02, 0.02, 0.6, 6), M.mid, 0, 0.62, -0.62, 0.35); add(g, new T.BoxGeometry(0.5, 0.03, 0.03), M.mid, 0, 0.9, -0.73);   // handlebar
        const th = new T.Group(); th.position.set(0, 0.85, 0.9); g.add(th); const tr = new T.Group(); tr.rotation.x = Math.PI / 2; th.add(tr);
        duct(tr, 0, 0, 0, 0.42, 0.22); rotor(tr, 0, 0, 0, 0.4, 3);
        add(th, new T.BoxGeometry(0.03, 0.8, 0.3), M.white, -0.15, 0, 0.25); add(th, new T.BoxGeometry(0.03, 0.8, 0.3), M.white, 0.15, 0, 0.25);   // rudders
        add(g, cyl(0.03, 0.03, 0.55, 6), M.mid, -0.32, 0.6, 0.85); add(g, cyl(0.03, 0.03, 0.55, 6), M.mid, 0.32, 0.6, 0.85);
      }
      // D: 4.6 m Part 103 octocopter ring with a seat pod
      function mkD(g) {
        const R = 2.3, y0 = 1.05; const d = new T.Group(); d.position.y = y0; g.add(d);
        add(d, new T.TorusGeometry(R, 0.09, 6, 32), M.white, 0, 0, 0, Math.PI / 2);
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8, x = Math.cos(a) * R * 0.66, z = Math.sin(a) * R * 0.66;
          add(d, new T.BoxGeometry(R, 0.06, 0.08), M.mid, Math.cos(a) * R * 0.5, 0, Math.sin(a) * R * 0.5, 0, -a);
          add(d, cyl(0.1, 0.12, 0.16, 10), M.dark, x, 0.06, z); rotor(d, x, 0.16, z, 0.62, 2); }
        add(d, cyl(0.55, 0.45, 0.5, 16), M.shell, 0, -0.05, 0); add(d, new T.BoxGeometry(0.5, 0.1, 0.5), M.dark, 0, 0.25, 0.05); add(d, new T.BoxGeometry(0.5, 0.55, 0.1), M.dark, 0, 0.5, -0.2);
        add(d, new T.SphereGeometry(0.62, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2.4), M.glass, 0, 0.2, 0);
        add(d, new T.BoxGeometry(0.22, 0.22, 0.22), M.red, 0, 0.95, -0.25);   // ballistic parachute pack
        for (const s of [-1, 1]) { add(g, new T.BoxGeometry(0.06, 0.06, 1.8), M.mid, s * 0.55, 0.04, 0); add(g, cyl(0.03, 0.03, y0 - 0.25, 6), M.mid, s * 0.5, (y0 - 0.25) / 2 + 0.05, 0.6, 0, 0, s * 0.15); add(g, cyl(0.03, 0.03, y0 - 0.25, 6), M.mid, s * 0.5, (y0 - 0.25) / 2 + 0.05, -0.6, 0, 0, s * 0.15); }
      }
      const MK = {a: mkA, b: mkB, c: mkC, d: mkD};
      ST.groups = [];
      const padGeo = cyl(1, 1, 0.12, 20), postGeo = new T.BoxGeometry(0.1, 1, 0.1);
      for (const it of ITEMS) {
        const x = CX + it.dx, z = CZ, g = new T.Group(); g.name = 'real-saucers-' + it.id; g.position.set(x, gnd(x, z) || 34, z);
        const pad = add(g, padGeo, M.gravel, 0, 0.02, 0); const pr = it.r + 1.6; pad.scale.set(pr, 1, pr);
        const mg = new T.Group(); mg.rotation.y = 0.4; g.add(mg); MK[it.id](mg);
        // sign on two posts, north of the model, facing north (toward the museum path)
        const sg = new T.Group(); sg.position.set(0, 0, -(it.r + 1.9)); sg.rotation.y = Math.PI; g.add(sg);
        const sw = 2.7, sh = 1.8;
        const face = add(sg, new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({map: signTex(T, it), toneMapped: false}), 0, 1.0 + sh / 2, 0.03); face.name = 'real-saucers-sign-' + it.id;
        add(sg, new T.BoxGeometry(sw + 0.1, sh + 0.1, 0.05), M.post, 0, 1.0 + sh / 2, 0);
        for (const s of [-1, 1]) { const p = add(sg, postGeo, M.post, s * (sw / 2 - 0.15), 0.5, -0.02); }
        site.add(g); ST.groups.push({g, x, z, r: it.r});
      }
      // header board high on two posts at the centre, readable from the approach
      const hg = new T.Group(); hg.name = 'real-saucers-header'; const hx = CX + 1, hz = CZ + 8; hg.position.set(hx, gnd(hx, hz) || 34, hz); hg.rotation.y = Math.PI;
      add(hg, new T.PlaneGeometry(7, 1.8), new T.MeshBasicMaterial({map: headerTex(T), toneMapped: false}), 0, 4.6, 0.04);
      add(hg, new T.BoxGeometry(7.15, 1.95, 0.06), M.post, 0, 4.6, 0);
      for (const s of [-1, 1]) add(hg, new T.BoxGeometry(0.16, 5.6, 0.16), M.post, s * 3.4, 2.8, -0.03);
      site.add(hg); ST.groups.push({g: hg, x: hx, z: hz, r: 3.6});
      // spin rotors and bob the two flyers, only while on screen
      const anchor = ST.groups[0].g.children[0]; let last = 0;
      anchor.onBeforeRender = () => { const t = performance.now(); if (t - last < 16) return; last = t; const s = t * 0.02; for (let i = 0; i < spinners.length; i++) spinners[i].rotation.y = s * (i % 2 ? 1 : -1);
        if (ST.bobA) ST.bobA.position.y = 1.32 + Math.sin(t * 0.002) * 0.05; };
      site.traverse(o => { if (o.isMesh) { o.userData = o.userData || {}; o.userData.jfSolid = true; if (o.geometry) { const g = o.geometry; ST.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } } });
      ST.tris = Math.round(ST.tris);
      W3D.root.add(site); ST.site = site; ST.built = true; ST.vis = true;
      W3D.keepOut = W3D.keepOut || []; for (const q of ST.groups) W3D.keepOut.push({x: q.x, z: q.z, r: q.r + 0.6, name: 'a saucer model'});
      ST.ms = Math.round(performance.now() - t0); log('built ' + ITEMS.length + ' models, ' + ST.tris + ' tris in ' + ST.ms + ' ms');
    } catch (e) { log('build failed ' + (e && e.stack || e)); }
  }
  function relevel() { if (!ST.built) return; for (const q of ST.groups) { const h = gnd(q.x, q.z); if (h != null && Math.abs(h - q.g.position.y) > 0.05) q.g.position.y = h; } ST.y = +ST.groups[0].g.position.y.toFixed(2); }

  // spot
  const SPOT_X = CX + 1, SPOT_Z = CZ - 15;
  function go() {
    build();
    const tp = () => { const y = gnd(SPOT_X, SPOT_Z); W3D.teleportTo(SPOT_X, (y == null ? 34 : y) + 0.05, SPOT_Z, 180); };
    setTimeout(tp, 80); setTimeout(tp, 1600); setTimeout(() => { relevel(); tp(); hud('Real Saucers You Can Build: four real, buildable saucer-shaped craft (fans, rotors, air cushion)'); }, 4200);
  }
  const KEYS = ['saucers', 'real-saucers', 'saucer-builds', 'saucer-display'];
  (function reg() { if (!W3D.spots) return setTimeout(reg, 200); for (const k of KEYS) W3D.spots[k] = go; })();
  const q = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (KEYS.indexOf(q) >= 0) { let n = 0; const iv = setInterval(() => { if (++n > 400) return clearInterval(iv); if (W.W3D_READY && W3D.root && W3D.teleportTo && typeof THREE !== 'undefined') { clearInterval(iv); setTimeout(go, 1500); } }, 300); }

  // build / show only near the launch field
  let tick = 0; const _c = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
  setInterval(() => {
    if (!W.W3D_READY || !W3D.root || !_c) return; const sc = document.querySelector('a-scene'), cam = sc && sc.camera; if (!cam) return;
    cam.getWorldPosition(_c); const d = Math.hypot(_c.x - CX, _c.z - CZ), act = W3D.active !== false;
    if (act && d < LOAD && !ST.built) build();
    if (!ST.built) return; const want = act && d < DROP; if (want !== ST.vis) { ST.vis = want; ST.site.visible = want; }
    if (want && ++tick % 5 === 0 && tick < 300) relevel();
  }, 1000);
})();
