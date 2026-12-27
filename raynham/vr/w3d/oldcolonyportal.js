/* Old Colony Railroad portal at the bank-terrace pavilion (where visitors arrive). Additive only: a small brick depot arch with a
   lit sign on the terrace, front-right of the arrival spot, plus "Old Colony Railroad" entries in the 2D menu (Go to + Other worlds)
   and the VR menu. Clicking (mouse, tap, or either Quest laser trigger) opens the railroad room at /raynham/oldcolony/.
   Spot: ?spot=oldcolony (or railroad) puts you in front of the arch. Nothing else in the world is changed. */
(function () {
  const URL_ = '/raynham/oldcolony/', X = 839.6, Z = -385.0, Y = 34.1, K = 0.85;   // terrace floor; spawn is (846, -380) facing the pond
  const RY = Math.atan2(846 - X, -380 - Z);                          // arch faces the arrival spot
  function go() {
    const s = document.querySelector('a-scene');
    try { if (window.JFVR && JFVR.hud) JFVR.hud('All aboard - opening the Old Colony Railroad...'); } catch (e) {}
    const nav = () => { location.href = URL_ + '?from=pavilion'; };
    if (s && s.is && s.is('vr-mode') && s.exitVR) { Promise.resolve(s.exitVR()).catch(() => {}).then(() => setTimeout(nav, 150)); } else nav();
  }
  function signTex(T) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#1c2b22'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#d4af37'; x.lineWidth = 12; x.strokeRect(10, 10, 1004, 236);
    x.textAlign = 'center'; x.fillStyle = '#ffd700'; x.font = 'bold 92px Georgia, serif'; x.fillText('OLD COLONY RAILROAD', 512, 118);
    x.fillStyle = '#f4ecd8'; x.font = '44px Georgia, serif'; x.fillText('All aboard!  161 stations \u00b7 30 lines \u00b7 click to ride', 512, 200);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function build() {
    const T = window.THREE, g = new T.Group(); g.name = 'oldcolony-portal'; g.position.set(X, Y, Z); g.rotation.y = RY; g.scale.setScalar(K);
    const lam = c => new T.MeshLambertMaterial({color: c}), brick = lam(0x8a2a20), stone = lam(0xd8cdb0), dark = lam(0x2e2a26), wood = lam(0x4a3626);
    const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    for (const s of [-1, 1]) { box(0.7, 3.6, 0.7, brick, s * 1.75, 1.8, 0); box(0.9, 0.25, 0.9, stone, s * 1.75, 3.72, 0); box(0.9, 0.3, 0.9, stone, s * 1.75, 0.15, 0); }
    box(4.4, 0.35, 0.8, stone, 0, 3.95, 0);
    { const r1 = box(2.6, 0.12, 1.3, dark, -1.1, 4.55, 0); r1.rotation.z = 0.5; const r2 = box(2.6, 0.12, 1.3, dark, 1.1, 4.55, 0); r2.rotation.z = -0.5; }
    const sign = new T.Mesh(new T.PlaneGeometry(4.0, 1.0), new T.MeshBasicMaterial({map: signTex(T), toneMapped: false})); sign.position.set(0, 3.15, 0.36); g.add(sign);
    const back = sign.clone(); back.rotation.y = Math.PI; back.position.z = -0.36; g.add(back);
    // a short length of track running through the arch, so it reads as a station from across the terrace
    for (let i = -6; i <= 6; i++) box(2.4, 0.08, 0.22, wood, 0, 0.04, i * 0.55);
    for (const s of [-0.72, 0.72]) box(0.08, 0.1, 7.2, lam(0x5b5650), s, 0.13, 0);
    // window into the railroad (the room's own map + bridge picture)
    const win = new T.Mesh(new T.PlaneGeometry(2.8, 2.6), new T.MeshBasicMaterial({color: 0xffffff, toneMapped: false}));
    new T.TextureLoader().load('/raynham/oldcolony/og.jpg?v=6', tx => { tx.colorSpace = T.SRGBColorSpace; tx.repeat.set(0.62, 1); tx.offset.set(0.36, 0); win.material.map = tx; win.material.needsUpdate = true; });
    win.position.set(0, 1.5, 0.05); g.add(win);
    W3D.root.add(g);
    // click targets (A-Frame .btn so desktop clicks and Quest lasers hit them); hidden whenever the home world is hidden
    const scene = document.querySelector('a-scene'), els = [];
    const mkHit = (w, h, y, z, label, color) => {   // A-Frame planes re-parented into the portal group, so they stay on the arch whatever W3D.root's transform
      const p = document.createElement('a-plane'); p.setAttribute('class', 'btn'); p.setAttribute('width', w); p.setAttribute('height', h);
      p.setAttribute('material', label ? `shader: flat; side: double; color: ${color}` : 'shader: flat; opacity: 0; transparent: true; depthWrite: false');
      if (label) { const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', w * 0.92); t.setAttribute('wrap-count', Math.max(label.length + 2, 18)); t.setAttribute('position', '0 0 0.01'); p.appendChild(t); }
      const place = () => { g.add(p.object3D); p.object3D.position.set(0, y, z); p.object3D.rotation.set(0, 0, 0); };
      if (p.hasLoaded) place(); else p.addEventListener('loaded', place, {once: true});
      p.addEventListener('click', go); scene.appendChild(p); els.push(p); return p; };
    mkHit(3.0, 3.9, 1.95, 0.12).id = 'oc-arch-hit';                                    // the whole arch opening + sign
    mkHit(2.2, 0.34, 0.75, 1.2, 'RIDE THE OLD COLONY RAILROAD', '#9ffcff').id = 'oc-ride-btn';
    setInterval(() => { const on = !!(W3D.root && W3D.root.visible && W3D.active !== false && !W3D.inRoom); for (const e of els) { if (e.object3D.visible !== on) { e.object3D.visible = on; if (on) e.classList.add('btn'); else e.classList.remove('btn'); } } }, 500);
  }
  function menus() {
    const add2d = (paneId, id) => { const pane = document.getElementById(paneId); if (!pane || document.getElementById(id)) return;
      const d = document.createElement('div'); d.className = 'grp'; d.id = id; d.innerHTML = '<span class="sec">Old Colony Railroad (161 stations, 30 lines)</span>';
      const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Ride the Old Colony Railroad'; b1.style.background = '#9ffcff'; b1.addEventListener('click', go);
      const b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Railroad portal at the pavilion'; b2.addEventListener('click', () => W3D.spots.oldcolony && W3D.spots.oldcolony());
      d.appendChild(b1); d.appendChild(b2); pane.insertBefore(d, pane.firstChild); };
    add2d('pane-go', 'go-oldcolony'); add2d('pane-worlds', 'worlds-oldcolony');
    const bar = document.getElementById('vrbar');
    if (bar && !document.getElementById('vr-oldcolony')) { const p = document.createElement('a-plane'); p.id = 'vr-oldcolony'; p.setAttribute('class', 'btn');
      p.setAttribute('position', '0 0.62 0'); p.setAttribute('width', 2.4); p.setAttribute('height', 0.28); p.setAttribute('material', 'shader:flat;color:#9ffcff');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Ride the Old Colony Railroad'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.6); p.appendChild(t);
      p.addEventListener('click', go); bar.appendChild(p); }
  }
  function ready() { return window.W3D && W3D.root && W3D.spots && W3D.teleportTo && window.THREE && document.querySelector('a-scene'); }
  let tries = 0;
  const iv = setInterval(() => { if (!ready()) { if (++tries > 600) clearInterval(iv); return; } clearInterval(iv);
    W3D.spots.oldcolony = W3D.spots.railroad = () => W3D.teleportTo(X + 5.2 * Math.sin(RY), Y + 0.2, Z + 5.2 * Math.cos(RY), RY * 180 / Math.PI);
    try { build(); } catch (e) { console.warn('oldcolony portal: ' + e); }
    const m = () => { try { menus(); } catch (e) { console.warn('oldcolony menus: ' + e); } }; m(); setInterval(m, 2000);   // other scripts rebuild menu panes
    window.FP_OLDCOLONY = {go, url: URL_};
  }, 500);
})();
