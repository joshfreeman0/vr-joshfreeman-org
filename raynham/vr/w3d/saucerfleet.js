/* Flying Saucer fleet (Dec 2 2026: "I want more flying saucers all over the place that bring you to different destinations all over the
   earth, not just earth, but the other planets and the other moons ... a space station that flies around earth ... the moon ... Mars and Jupiter.
   But I definitely want more places on earth to visit.")
   Startup weight: this file only. Saucer ports (pad, hovering saucer, light beam, opaque sign + departures board) are built lazily when you come
   within ~1.4 km of a hub and live in W3D.root. The destinations are FP_ROOMS rooms 'sw-<id>' in /raynham/vr/rooms/saucerworlds.js (imported on the first
   trip; each scene is built on arrival and disposed on leave). Every destination has a return saucer that flies you back to the port you left from.
   Spots: ?spot=<destination> (rome, paris, kyoto, gothenburg, giza, matterhorn, machu-picchu, earth-station, lunar-station, mars-station,
   jupiter-station, europa-ice, titan-lakes + aliases) and ?spot=saucer-port[-<hub>]. Menus: Go to > Earth places / Space (2D) and the VR bar. */
(function () {
  'use strict';
  if (window.FP_SAUCERS) return;
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/rooms/saucerworlds.js?v=2';
  const DESTS = [
    {id: 'rome', label: 'Rome: Colosseum & Forum', short: 'Rome', tab: 'earth', alias: ['roman-forum', 'colosseum', 'rome-colosseum']},
    {id: 'paris', label: 'Paris: Eiffel Tower', short: 'Paris', tab: 'earth', alias: ['eiffel-tower', 'champ-de-mars', 'paris-eiffel']},
    {id: 'kyoto', label: 'Kyoto: Torii, Pagoda & Zen Garden', short: 'Kyoto', tab: 'earth', alias: ['kyoto-japan', 'japan', 'torii', 'zen-garden']},
    {id: 'gothenburg', label: 'Gothenburg & West Coast Archipelago', short: 'Gothenburg', tab: 'earth', alias: ['goteborg', 'gothenburg-archipelago', 'swedish-west-coast', 'west-sweden', 'archipelago']},
    {id: 'giza', label: 'Giza: Pyramids & Sphinx', short: 'Giza', tab: 'earth', alias: ['giza-pyramids', 'pyramids-of-giza', 'great-pyramid', 'egypt']},
    {id: 'matterhorn', label: 'Swiss Alps: Matterhorn', short: 'Matterhorn', tab: 'earth', alias: ['swiss-alps', 'zermatt', 'gornergrat', 'alps']},
    {id: 'machu-picchu', room: 'machupicchu', label: 'Machu Picchu, Peru', short: 'Machu Picchu', tab: 'earth', alias: ['machupicchu', 'peru']},
    {id: 'earth-station', label: 'Earth Orbital Space Station', short: 'Earth Station', tab: 'space', alias: ['space-station', 'earth-orbit', 'orbital-station', 'iss']},
    {id: 'lunar-station', label: 'Lunar Orbital Station', short: 'Moon Station', tab: 'space', alias: ['moon-station', 'moon-orbit', 'lunar-orbit']},
    {id: 'mars-station', label: 'Mars Orbital Station', short: 'Mars Station', tab: 'space', alias: ['mars-orbit', 'mars-orbital-station']},
    {id: 'jupiter-station', label: 'Jupiter Orbital Station', short: 'Jupiter Station', tab: 'space', alias: ['jupiter-orbit', 'jupiter-orbital-station']},
    {id: 'europa-ice', label: 'Europa (Jupiter): Ice & Ocean', short: 'Europa', tab: 'space', alias: ['europa-surface', 'europa-moon', 'europa-astrobiology']},
    {id: 'titan-lakes', label: 'Titan (Saturn): Methane Lakes', short: 'Titan', tab: 'space', alias: ['titan-surface', 'titan-moon']}
  ];
  const roomOf = d => 'sw-' + (d.room || d.id);
  const byKey = {}; DESTS.forEach(d => { byKey[d.id] = d; d.alias.forEach(a => { byKey[a] = d; }); });
  // saucer ports: c = search centre (a flat, clear spot is found near it when the patch has loaded)
  const HUBS = [
    // Dec 5 2026 (owner): ports at Palace Plaza, Raynham Shore, Museum District, BSU and Raynham Center removed - saucers only by the rocket pad
    {id: 'launchpad', name: 'Rocket Launch Pad', c: [9545, -3005], at: [9529, -2989]}
  ];
  const HUB = id => HUBS.find(h => h.id === id) || HUBS[0];
  const QS = new URLSearchParams(location.search);
  const toast = m => { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const label = id => (byKey[id] || {}).label || id;
  function catalog() { const R = window.FP_ROOMS; if (!R || !R.CATALOG) return false; DESTS.forEach(d => { const n = roomOf(d); if (!R.CATALOG[n]) R.CATALOG[n] = {title: d.label, module: MOD, fallbackUrl: null}; }); return true; }
  let going = false, lastHub = 'launchpad';
  async function go(key, via) {
    const d = byKey[key]; if (!d) return false; if (!catalog()) { toast('The saucer fleet is still loading - try again in a moment'); return false; }
    const R = window.FP_ROOMS; if (R.current === roomOf(d)) return true;
    if (going || R.busy) return false; going = true;
    try { if (W3D.saucer && W3D.saucer.seat && W3D.saucer.seat() >= 0 && W3D.saucer.leave) try { W3D.saucer.leave(true); } catch (e) {}
      if (R.current) await R.leave({spot: 'saucer-transit'});
      const ok = await R.enter(roomOf(d), {via: via || 'menu'});
      if (!ok) toast('Could not open ' + d.label + ' - try again'); return ok;
    } finally { going = false; } }
  async function leaveThen(fn) { const R = window.FP_ROOMS; if (!R || going || R.busy) return; going = true;
    try { if (R.current) await R.leave({spot: 'saucer-transit'}); } finally { going = false; } try { fn && fn(); } catch (e) {} }
  function home() { const R = window.FP_ROOMS; if (R && R.current) R.leave({spot: 'saucer-port-' + lastHub}); else portSpot(lastHub); }
  function portSpot(id) { const h = HUB(id); lastHub = h.id;
    const t = () => { if (!W3D.teleportTo) return; const p = h.p || (h.at ? {x: h.at[0], z: h.at[1]} : {x: h.c[0], z: h.c[1]}); const x = p.x + 12, z = p.z + 12; W3D.teleportTo(x, undefined, z, Math.atan2(-(p.x - x), -(p.z - z)) * 180 / Math.PI); };
    if (window.JFVR) JFVR.fly = false; t(); setTimeout(t, 1500); setTimeout(t, 4000); }
  window.FP_SAUCERS = W3D.saucerFleet = {DESTS, HUBS, go, home, leaveThen, label, portSpot, get lastHub() { return lastHub; }, built: () => HUBS.filter(h => h.B).map(h => ({id: h.id, x: h.p.x, y: +h.p.y.toFixed(2), z: h.p.z}))};
  window.FP_SAUCERWORLDS_MENU = [['saucer-port', 'Flying Saucer Port', 'space']].concat(DESTS.map(d => [d.id, d.label, d.tab]));   // menutabs.js files these
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300);
    Object.keys(byKey).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; });
    W3D.spots['saucer-transit'] = () => {};
    W3D.spots['saucer-port'] = () => portSpot('launchpad'); HUBS.forEach(h => { W3D.spots['saucer-port-' + h.id] = () => portSpot(h.id); }); ['palace', 'pond', 'museum', 'bsu', 'raynham'].forEach(k => { W3D.spots['saucer-port-' + k] = () => portSpot('launchpad'); }); })();
  const sp = (QS.get('spot') || '').toLowerCase();
  if (byKey[sp] || /^saucer-port(-[a-z]+)?$/.test(sp)) (function wait(n) { if (n > 400) return;
    const ok = window.W3D_READY && W3D.root && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ok) return setTimeout(() => wait(n + 1), 400);
    setTimeout(() => { if (byKey[sp]) go(sp); else portSpot(sp === 'saucer-port' ? 'launchpad' : sp.slice(12)); }, 600); })(0);

  /* ---- menus: 2D buttons (data-w, filed by menutabs.js) + VR bar planes ---- */
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    window.FP_SAUCERWORLDS_MENU.forEach(([w, l, tab]) => {
      const fn = () => { if (w === 'saucer-port') portSpot('launchpad'); else go(w); };
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l;
        b.addEventListener('click', e => { e.stopPropagation(); fn(); }); inbox.appendChild(b); }
      const id = 'jfv-sw-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26);
        p.setAttribute('material', 'shader:flat;color:' + (tab === 'space' ? '#d4c6ff' : '#ffe39a'));
        const t = document.createElement('a-text'); t.setAttribute('value', l); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.8); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', fn); bar.appendChild(p); } }); }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar') || document.getElementById('ui')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);

  /* ---- saucer ports in the home world ---- */
  const sc = () => document.querySelector('a-scene');
  const gAt = (x, z) => { const g = W3D.groundAt ? W3D.groundAt(x, z, 1e4) : 0; return isFinite(g) ? g : 0; };
  function findFlat(cx, cz, maxR, dry) {
    const ok = (x, z) => { const g0 = gAt(x, z); let lo = g0, hi = g0; if (dry && (g0 < 17.6 || (W3D.terrainH && W3D.terrainH(x, z) < 17.4))) return null;
      for (let a = 0; a < 12; a++) for (const r of [5, 9, 14]) { const g = gAt(x + Math.sin(a / 12 * 6.283) * r, z + Math.cos(a / 12 * 6.283) * r); lo = Math.min(lo, g); hi = Math.max(hi, g); if (dry && g < 17.4) return null; }
      if (hi - lo > 0.9) return null;
      if (W3D.blocked) for (let a = 0; a < 12; a++) for (const r of [4, 8, 13]) if (W3D.blocked(x + Math.sin(a / 12 * 6.283) * r, z + Math.cos(a / 12 * 6.283) * r, g0 + 1.2)) return null;
      for (const f of (W3D.floors || [])) if (f && isFinite(f.x0) && x + 16 > f.x0 && x - 16 < f.x1 && z + 16 > f.z0 && z - 16 < f.z1) return null;
      return g0; };
    for (let r = 0; r <= maxR; r += 6) for (let a = 0, n = Math.max(1, Math.round(r / 6) * 6); a < n; a++) {
      const x = cx + Math.sin(a / n * 6.283) * r, z = cz + Math.cos(a / n * 6.283) * r, y = ok(x, z); if (y !== null) return {x: +x.toFixed(1), z: +z.toFixed(1), y}; }
    return {x: cx, z: cz, y: gAt(cx, cz)}; }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function saucerModel() { const T = THREE, ufo = new T.Group();
    const hull = new T.MeshStandardMaterial({color: 0xd5dde6, metalness: 0.8, roughness: 0.3}), glow = new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false});
    ufo.add(new T.Mesh(new T.LatheGeometry([[0, -0.9], [2.2, -0.75], [4.4, -0.25], [5.2, 0], [4.4, 0.32], [2.4, 0.7], [0, 0.82]].map(q => new T.Vector2(q[0], q[1])), 40), hull));
    const dome = new T.Mesh(new T.SphereGeometry(1.9, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({color: 0x9fe8ff, metalness: 0.1, roughness: 0.1, emissive: 0x1c6c88, emissiveIntensity: 0.6})); dome.position.y = 0.7; ufo.add(dome);
    const rim = new T.Mesh(new T.TorusGeometry(5.0, 0.09, 6, 64), glow); rim.rotation.x = Math.PI / 2; ufo.add(rim);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, l = new T.Mesh(new T.SphereGeometry(0.16, 8, 4), i % 2 ? glow : new T.MeshBasicMaterial({color: 0xffc46b, toneMapped: false})); l.position.set(Math.cos(a) * 4.6, -0.1, Math.sin(a) * 4.6); ufo.add(l); }
    const under = new T.Mesh(new T.CircleGeometry(2.0, 28), glow); under.rotation.x = Math.PI / 2; under.position.y = -0.92; ufo.add(under); return ufo; }
  const COLS = [DESTS.filter(d => d.tab === 'earth'), DESTS.filter(d => d.tab === 'space')];
  const ROWH = 0.36, BW = 5.6;   // departures board: 2 columns x 7 rows of destinations under a title band
  function boardTex(hub) { return canvasTex(1024, 768, (x, W, H) => { x.fillStyle = '#0b1a2a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#7ff6ff'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eafcff'; x.font = 'bold 54px system-ui,sans-serif'; x.fillText('FLYING SAUCER PORT', W / 2, 56);
    x.fillStyle = '#7ff6ff'; x.font = '34px system-ui,sans-serif'; x.fillText(hub.name + ' \u00B7 click a destination to board', W / 2, 108);
    COLS.forEach((list, ci) => { const x0 = ci ? W * 0.51 : W * 0.03, cw = W * 0.46; x.textAlign = 'left'; x.fillStyle = ci ? '#c8b6ff' : '#ffd977'; x.font = 'bold 32px system-ui,sans-serif'; x.fillText(ci ? 'SPACE' : 'EARTH', x0 + 14, 162);
      list.forEach((d, i) => { const y = 196 + i * 78; x.fillStyle = ci ? '#2a2350' : '#3a2f12'; x.fillRect(x0, y, cw, 66); x.strokeStyle = ci ? '#c8b6ff' : '#ffd977'; x.lineWidth = 3; x.strokeRect(x0, y, cw, 66);
        x.fillStyle = '#ffffff'; x.font = '30px system-ui,sans-serif'; let t = d.label; while (x.measureText(t).width > cw - 30 && t.length > 4) t = t.slice(0, -2); x.fillText(t === d.label ? t : t + '\u2026', x0 + 14, y + 34); }); }); }); }
  function build(h) { const T = THREE, s = sc(); if (!s || !W3D.root) return;
    const p = h.at ? {x: h.at[0], z: h.at[1], y: gAt(h.at[0], h.at[1])} : findFlat(h.c[0], h.c[1], 90, h.dry); h.p = p; const g = new T.Group(); g.name = 'saucer-port-' + h.id; g.position.set(p.x, p.y, p.z);
    const dark = new T.MeshStandardMaterial({color: 0x2b2d31, roughness: 0.85}), glow = new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false});
    const pad = new T.Mesh(new T.CylinderGeometry(8, 8.6, 0.6, 40), dark); pad.position.y = 0.05; g.add(pad);
    const ring = new T.Mesh(new T.RingGeometry(6.9, 7.3, 48), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.37; g.add(ring);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.7, 8), i % 2 ? glow : new T.MeshBasicMaterial({color: 0xffc46b, toneMapped: false})); b.position.set(Math.cos(a) * 7.6, 0.7, Math.sin(a) * 7.6); g.add(b); }
    const beam = new T.Mesh(new T.CylinderGeometry(1.9, 3.2, 3.6, 24, 1, true), new T.MeshBasicMaterial({color: 0x9ffcff, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false}));
    beam.position.y = 2.1; g.add(beam);
    const ufo = saucerModel(); ufo.position.y = 4.4; g.add(ufo);
    // opaque departures board on two posts, south-east of the pad, facing the approach
    const bd = new T.Mesh(new T.PlaneGeometry(BW, BW * 0.75), new T.MeshBasicMaterial({map: boardTex(h), side: T.DoubleSide, toneMapped: false}));
    const bx = 11.5, bz = 4, by = 0.9 + BW * 0.375, ry = Math.atan2(bx, bz) + 0.35; bd.position.set(bx, by, bz); bd.rotation.y = ry; g.add(bd);
    for (const sx of [-1, 1]) { const post = new T.Mesh(new T.BoxGeometry(0.16, by, 0.16), new T.MeshStandardMaterial({color: 0x2c3440})); post.position.set(bx + Math.cos(ry) * sx * (BW / 2 - 0.2), by / 2 - 0.3, bz - Math.sin(ry) * sx * (BW / 2 - 0.2)); post.translateZ(-0.06); g.add(post); }
    W3D.root.add(g);
    // laser / mouse targets: one invisible plane per destination row + the saucer itself
    const el = document.createElement('a-entity'); el.setAttribute('position', (p.x + bx) + ' ' + (p.y + by) + ' ' + (p.z + bz)); el.setAttribute('rotation', '0 ' + (ry * 180 / Math.PI) + ' 0');
    const BH = BW * 0.75, px = u => (u - 0.5) * BW, py = v => (0.5 - v) * BH;
    COLS.forEach((list, ci) => list.forEach((d, i) => { const hp = document.createElement('a-plane'); hp.className = 'btn';
      const u0 = ci ? 0.51 : 0.03, v0 = (196 + i * 78) / 768; hp.setAttribute('width', BW * 0.46); hp.setAttribute('height', BH * 66 / 768);
      hp.setAttribute('position', px(u0 + 0.23) + ' ' + py(v0 + 33 / 768) + ' 0.02'); hp.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false'); hp.setAttribute('side', 'double');
      hp.addEventListener('click', () => launch(h, d.id)); el.appendChild(hp); }));
    const ue = document.createElement('a-entity'); ue.setAttribute('position', p.x + ' ' + (p.y + 4.4) + ' ' + p.z);
    const uh = document.createElement('a-entity'); uh.className = 'btn'; uh.setAttribute('geometry', 'primitive: cylinder; radius: 5.2; height: 2.2'); uh.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false');
    uh.addEventListener('click', () => { if (!sc().is('vr-mode')) openPicker(h); else toast('Point at a destination on the Flying Saucer Port board to board the saucer'); }); ue.appendChild(uh);
    s.appendChild(el); s.appendChild(ue);
    h.B = {g, ufo, beam, els: [el, ue], t: Math.random() * 6, by, bx, bz};
    try { console.log('saucerfleet: port ' + h.id + ' at ' + p.x + ' ' + p.y.toFixed(1) + ' ' + p.z); } catch (e) {}
  }
  function reground(h) { if (!h.B) return; const y = gAt(h.p.x, h.p.z); if (Math.abs(y - h.p.y) < 0.05) return; h.p.y = y; h.B.g.position.y = y;
    h.B.els[0].object3D.position.y = y + h.B.by; h.B.els[1].object3D.position.y = y + 4.4; }
  /* ---- prompt + picker (desktop / phone) ---- */
  let near = null, btn = null, pick = null, fly = null;
  function ui() { if (btn) return btn; btn = document.createElement('button'); btn.id = 'swf-go'; btn.type = 'button';
    btn.style.cssText = 'position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:24;display:none;padding:12px 18px;border:2px solid #7ff6ff;border-radius:999px;background:rgba(8,22,34,.88);color:#eafcff;font:700 15px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);cursor:pointer;max-width:calc(100vw - 30px)';
    btn.addEventListener('click', e => { e.stopPropagation(); if (near) openPicker(near); }); document.body.appendChild(btn); return btn; }
  function openPicker(h) { closePicker(); const d = document.createElement('div'); d.id = 'swf-pick';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;background:rgba(8,22,34,.96);border:2px solid #7ff6ff;border-radius:16px;padding:16px 18px;color:#eafcff;font:15px system-ui,sans-serif;max-width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.5)';
    const hd = document.createElement('div'); hd.style.cssText = 'font:700 18px system-ui,sans-serif;margin-bottom:4px'; hd.textContent = '\uD83D\uDEF8 Flying Saucer Port \u00B7 ' + h.name; d.appendChild(hd);
    const sub = document.createElement('div'); sub.style.cssText = 'opacity:.8;margin-bottom:10px'; sub.textContent = 'Pick a destination - the saucer lifts off right away.'; d.appendChild(sub);
    COLS.forEach((list, ci) => { const t = document.createElement('div'); t.style.cssText = 'font:700 13px system-ui,sans-serif;letter-spacing:.08em;margin:8px 0 6px;color:' + (ci ? '#c8b6ff' : '#ffd977'); t.textContent = ci ? 'SPACE' : 'EARTH'; d.appendChild(t);
      const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px'; d.appendChild(grid);
      list.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.label; b.style.cssText = 'text-align:left;padding:9px 10px;border-radius:10px;border:1px solid ' + (ci ? '#c8b6ff' : '#ffd977') + ';background:' + (ci ? '#2a2350' : '#3a2f12') + ';color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer';
        b.addEventListener('click', e => { e.stopPropagation(); closePicker(); launch(h, x.id); }); grid.appendChild(b); }); });
    const c = document.createElement('button'); c.type = 'button'; c.textContent = 'Close'; c.style.cssText = 'margin-top:12px;padding:8px 14px;border-radius:999px;border:1px solid #7ff6ff;background:transparent;color:#eafcff;cursor:pointer';
    c.addEventListener('click', e => { e.stopPropagation(); closePicker(); }); d.appendChild(c);
    d.addEventListener('click', e => e.stopPropagation()); document.body.appendChild(d); pick = d; }
  function closePicker() { if (pick) { pick.remove(); pick = null; } }
  function prompt(h) { const b = ui(); if (!h) { b.style.display = 'none'; closePicker(); return; } b.textContent = '\uD83D\uDEF8 Board Flying Saucer \u2192 choose a destination (Earth, Moon, Mars, Jupiter...)'; b.style.display = 'block'; }
  /* ---- lift-off ---- */
  function domFade(op) { let d = document.getElementById('swf-fade'); if (!d) { d = document.createElement('div'); d.id = 'swf-fade'; d.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:#000;transition:opacity .2s'; document.body.appendChild(d); } d.style.opacity = op; }
  let fadeM = null;
  function fade(op) { const s = sc(); if (!s || !s.camera) return; if (!fadeM) { fadeM = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 8), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false})); fadeM.renderOrder = 1e4 + 6; }
    if (fadeM.parent !== s.camera) s.camera.add(fadeM); fadeM.material.opacity = op; fadeM.visible = op > 0.001; domFade(op); }
  function launch(h, dest) { if (fly || going || !window.FP_ROOMS || FP_ROOMS.busy || FP_ROOMS.current || !h.B) return; catalog(); prompt(null); lastHub = h.id;
    const rig = document.querySelector('#rig'); if (!rig) return;
    W3D.teleportTo(h.p.x, h.p.y + 3.6, h.p.z + 0.01, undefined); if (window.JFVR) JFVR.fly = true;
    fly = {h, dest, t: 0, y0: rig.object3D.position.y, rig}; toast('Saucer lift-off - next stop: ' + label(dest));
    try { import(MOD).catch(() => {}); } catch (e) {} }
  function flyTick(dt) { const f = fly, B = f.h.B; f.t += dt / 1000; const D = 4.2, k = Math.min(1, f.t / D), e = k * k * (3 - 2 * k);
    f.rig.object3D.position.y = f.y0 + 140 * e; B.ufo.position.y = 4.4 + 140 * e; B.ufo.rotation.y += dt / 1000 * 3;
    if (f.t > D - 1.2) fade(Math.min(1, (f.t - (D - 1.2)) / 1.0));
    if (k >= 1 && !f.done) { f.done = true; if (window.JFVR) JFVR.fly = false;
      go(f.dest, 'saucer').then(ok => { fade(0); B.ufo.position.y = 4.4; fly = null; if (!ok) portSpot(f.h.id); }); } }
  AFRAME.registerComponent('sw-fleet', { tick: function (t, dt) {
    if (!dt || !window.W3D_READY || !W3D.root) return; if (fly) { flyTick(Math.min(dt, 60)); return; }
    for (const h of HUBS) if (h.B) { h.B.t += dt / 1000; h.B.ufo.position.y = 4.4 + Math.sin(h.B.t * 1.6) * 0.15; h.B.ufo.rotation.y += dt / 1000 * 0.5; h.B.beam.material.opacity = 0.16 + Math.sin(h.B.t * 2.2) * 0.06; }
    this.acc = (this.acc || 0) + dt; if (this.acc < 400) return; this.acc = 0;
    const cam = this.el.camera; if (!cam) return; const R = window.FP_ROOMS;
    if ((R && (R.current || R.busy)) || !W3D.root.visible) { if (near) { near = null; prompt(null); } return; }
    const p = cam.getWorldPosition(new THREE.Vector3()); let k = null;
    this.rg = (this.rg || 0) + 1;
    for (const h of HUBS) { const c = h.p || {x: h.c[0], z: h.c[1]}, d = Math.hypot(p.x - c.x, p.z - c.z);
      if (!h.B && d < 1400 && (!W3D.patchH || W3D.patchH(h.c[0], h.c[1]) != null)) build(h);
      if (h.B && this.rg % 5 === 0 && d < 1400) reground(h);
      if (h.B && d < 20 && Math.abs(p.y - h.p.y) < 14) k = h; }
    if (this.el.is('vr-mode')) k = null;
    if (k !== near) { near = k; prompt(k); } } });
  (function attach() { const s = sc(); if (!s || !window.AFRAME) return setTimeout(attach, 400); if (!s.hasAttribute('sw-fleet')) s.setAttribute('sw-fleet', ''); })();
})();
