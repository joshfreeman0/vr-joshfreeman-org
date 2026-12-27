/* Iceland Refuge link (Dec 1 2026) - the only Iceland code Raynham loads at startup (~10 KB, nothing built until you go near
   the launch field). The refuge itself (/raynham/vr/iceland-refuge.js) is an FP_ROOMS room that loads only when you go:
   - menu: Earth > "Iceland Refuge" (2D) / "Iceland Refuge" on the VR bar
   - Starship: walk up to the launch pad or the catch tower near Bridgewater - "Board Starship -> Fly to Iceland Refuge"
   - Flying Saucer: the Iceland shuttle saucer parked on its own pad beside the launch field, or the bank-lawn saucer (2D prompt)
   Return trips land you on the launch pad (rocket, with the arrival ride) or beside the Iceland saucer (spot iceland-saucer-pad). */
(function () {
  'use strict';
  if (window.FP_ICELAND_LINK) return; window.FP_ICELAND_LINK = 1;
  const W3D = window.W3D = window.W3D || {};
  const MOD = '/raynham/vr/iceland-refuge.js?v=1';
  const SPOTS = {iceland: 'overlook', 'iceland-refuge': 'overlook', 'iceland-inside': 'inside', 'iceland-pad': 'pad', 'iceland-study': 'study', 'iceland-spring': 'spring', 'iceland-kitchen': 'kitchen', 'iceland-bedroom': 'bedroom', 'iceland-systems': 'systems', 'iceland-overlook': 'overlook'};
  const LPAD = {x: 9617.0, z: -2976.9}, TOWER = {x: 9622, z: -2896}, BANK = {x: 1000, z: -447};
  const SP = {x: 9598, z: -3022, r: 8};            // the Iceland shuttle saucer pad, south of the launch pad (clear of the pad deck, trench and Star Fleet hall)
  const QS = new URLSearchParams(location.search);
  const toast = m => { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  function catalog() { const R = window.FP_ROOMS; if (!R || !R.CATALOG) return false; if (!R.CATALOG.iceland) R.CATALOG.iceland = {title: 'Iceland Refuge', module: MOD, fallbackUrl: null}; return true; }
  let going = false;
  async function go(k, via) {
    const sub = SPOTS[k] || (k && /^[a-z]+$/.test(k) ? k : 'overlook');
    if (!catalog()) { toast('The Iceland Refuge is still loading - try again in a moment'); return false; }
    const R = window.FP_ROOMS;
    if (R.current === 'iceland' && window.FP_ICELAND) { if (W3D.root) W3D.root.visible = false; window.FP_ICELAND.show(sub); return true; }
    if (going || R.busy) return false; going = true;
    try {
      if (W3D.saucer && W3D.saucer.seat && W3D.saucer.seat() >= 0 && W3D.saucer.leave) try { W3D.saucer.leave(true); } catch (e) {}
      if (R.current) await R.leave({});
      const ok = await R.enter('iceland', {via: via || 'menu', sub});
      if (!ok) toast('Could not open the Iceland Refuge - try again'); return ok;
    } finally { going = false; }
  }
  /* back from Iceland by saucer: beside the shuttle saucer (loads the Bridgewater patch first via the launch-pad spot) */
  function saucerPad() { if (W3D.spots && W3D.spots.launchpad) try { W3D.spots.launchpad(); } catch (e) {}
    const t = () => { if (!W3D.teleportTo) return; const x = SP.x - 13, z = SP.z + 9; W3D.teleportTo(x, undefined, z, Math.atan2(-(SP.x - x), -(SP.z - z)) * 180 / Math.PI); };
    t(); setTimeout(t, 1500); setTimeout(t, 4000); }
  W3D.iceland = {go, SPOTS, SP};
  (function reg() { if (!W3D.spots) return setTimeout(reg, 300);
    Object.keys(SPOTS).forEach(k => { if (!W3D.spots[k]) W3D.spots[k] = () => { go(k); }; });
    if (!W3D.spots['iceland-saucer-pad']) W3D.spots['iceland-saucer-pad'] = saucerPad; })();
  if (QS.get('from') === 'iceland') (function wait(n) { if (n > 200) return; if (!window.W3D_READY) return setTimeout(() => wait(n + 1), 500);
    setTimeout(() => toast('Welcome back from the Iceland Refuge'), 1500); })(0);

  /* menus: Earth tab button (2D) + VR bar plane */
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    const ge = document.getElementById('gs-earth'), gb = ge && (ge.querySelector(':scope > .jf-body') || ge.querySelector('.jf-body'));
    if (inbox && !document.querySelector('#ui button[data-w="iceland"]')) { const b = document.createElement('button'); b.dataset.w = 'iceland'; b.type = 'button'; b.textContent = 'Iceland Refuge';
      b.addEventListener('click', e => { e.stopPropagation(); go('iceland'); }); (gb || inbox).appendChild(b); }
    const id = 'jfv-iceland'; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#9ff6e8');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Iceland Refuge'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.9); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
      p.addEventListener('click', () => go('iceland')); bar.appendChild(p); } }
  const iv = setInterval(() => { catalog(); if (document.getElementById('vrbar') || document.getElementById('ui')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);

  /* ---- near the launch field: shuttle saucer pad, prompts, lift-off ---- */
  let B = null, near = null, fly = null, btn = null, lastG = 0;
  const sc = () => document.querySelector('a-scene');
  function gAt(x, z) { const g = W3D.groundAt ? W3D.groundAt(x, z, 1e4) : 0; return isFinite(g) ? g : 0; }
  function sign(text, w, color) { const T = THREE, c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(8,22,34,0.9)'; x.fillRect(0, 0, 512, 128); x.strokeStyle = color; x.lineWidth = 6; x.strokeRect(5, 5, 502, 118);
    x.fillStyle = '#eafcff'; x.font = 'bold 40px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = text.split('\n');
    L.forEach((s, i) => { x.font = (i ? '30px' : 'bold 40px') + ' system-ui,sans-serif'; x.fillStyle = i ? color : '#eafcff'; x.fillText(s, 256, 64 + (i - (L.length - 1) / 2) * 44); });
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({map: tx, toneMapped: false, side: T.DoubleSide})); }
  function build() { const T = THREE, s = sc(); if (!s || !W3D.root) return; const g = new T.Group(); g.name = 'iceland-saucer-pad';
    const y = gAt(SP.x, SP.z); g.position.set(SP.x, y, SP.z);
    const dark = new T.MeshStandardMaterial({color: 0x2b2d31, roughness: 0.85}), glow = new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false});
    const pad = new T.Mesh(new T.CylinderGeometry(SP.r, SP.r + 0.6, 0.6, 40), dark); pad.position.y = 0.05; g.add(pad);
    const ring = new T.Mesh(new T.RingGeometry(SP.r - 1.1, SP.r - 0.75, 48), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.37; g.add(ring);
    const ring2 = new T.Mesh(new T.RingGeometry(2.6, 2.9, 32), glow); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.37; g.add(ring2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.7, 8), i % 2 ? glow : new T.MeshBasicMaterial({color: 0xffc46b, toneMapped: false})); b.position.set(Math.cos(a) * (SP.r - 0.4), 0.7, Math.sin(a) * (SP.r - 0.4)); g.add(b); }
    const hull = new T.MeshStandardMaterial({color: 0xd5dde6, metalness: 0.85, roughness: 0.28}), dome = new T.MeshStandardMaterial({color: 0x9fe8ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, emissive: 0x1c6c88, emissiveIntensity: 0.5});
    const pts = [[0, -0.9], [2.2, -0.75], [4.4, -0.25], [5.2, 0], [4.4, 0.32], [2.4, 0.7], [0, 0.82]].map(p => new T.Vector2(p[0], p[1]));
    const ufo = new T.Group(); const h = new T.Mesh(new T.LatheGeometry(pts, 40), hull); ufo.add(h);
    const d = new T.Mesh(new T.SphereGeometry(1.9, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), dome); d.position.y = 0.7; ufo.add(d);
    const rim = new T.Mesh(new T.TorusGeometry(5.0, 0.09, 6, 64), glow); rim.rotation.x = Math.PI / 2; ufo.add(rim);
    const under = new T.Mesh(new T.CircleGeometry(2.0, 28), new T.MeshBasicMaterial({color: 0x7ff6ff, toneMapped: false, transparent: true, opacity: 0.85})); under.rotation.x = Math.PI / 2; under.position.y = -0.92; ufo.add(under);
    ufo.position.y = 3.0; g.add(ufo);
    const st = sign('ICELAND SHUTTLE\nBoard Flying Saucer \u2192 Fly to Iceland', 7, '#7ff6ff'); st.position.set(-SP.r + 1.5, 2.6, 4); st.rotation.y = -Math.PI / 2 + 0.9; g.add(st);
    W3D.root.add(g);
    const el = document.createElement('a-entity'); el.setAttribute('position', (SP.x - SP.r + 1.5) + ' ' + (y + 2.6) + ' ' + (SP.z + 4)); el.setAttribute('rotation', '0 ' + ((-Math.PI / 2 + 0.9) * 180 / Math.PI) + ' 0');
    const hit = document.createElement('a-plane'); hit.className = 'btn'; hit.setAttribute('width', 7); hit.setAttribute('height', 1.75); hit.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false'); hit.setAttribute('side', 'double');
    hit.addEventListener('click', () => launch('saucer')); el.appendChild(hit);
    const hit2 = document.createElement('a-entity'); hit2.className = 'btn'; hit2.setAttribute('geometry', 'primitive: cylinder; radius: 5.2; height: 2'); hit2.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false');
    hit2.setAttribute('position', '0 0 0'); const he = document.createElement('a-entity'); he.setAttribute('position', SP.x + ' ' + (y + 3) + ' ' + SP.z); he.appendChild(hit2); hit2.addEventListener('click', () => launch('saucer'));
    const rs = sign('ICELAND REFUGE\nBoard Starship \u2192 Fly to Iceland', 7, '#ffd977'); const rx = LPAD.x - 26, rz = LPAD.z + 14, ry = gAt(rx, rz) + 2.6; rs.position.set(rx, ry, rz); rs.rotation.y = Math.atan2(-(LPAD.x - 24 - rx), -(LPAD.z + 24 - rz)) + Math.PI; W3D.root.add(rs);
    const re = document.createElement('a-entity'); re.setAttribute('position', rx + ' ' + ry + ' ' + rz); re.setAttribute('rotation', '0 ' + (rs.rotation.y * 180 / Math.PI) + ' 0');
    const rh = document.createElement('a-plane'); rh.className = 'btn'; rh.setAttribute('width', 7); rh.setAttribute('height', 1.75); rh.setAttribute('material', 'opacity:0; transparent:true; depthWrite:false'); rh.setAttribute('side', 'double'); rh.addEventListener('click', () => launch('rocket')); re.appendChild(rh);
    s.appendChild(el); s.appendChild(he); s.appendChild(re);
    B = {g, ufo, under, st, rs, els: [el, he, re], y, t: 0};
  }
  function regroundSoon() { if (!B) return; const y = gAt(SP.x, SP.z); if (Math.abs(y - B.y) > 0.05) { B.g.position.y = y; B.els[0].object3D.position.y = y + 2.6; B.els[1].object3D.position.y = y + 3; B.y = y; }
    const rx = LPAD.x - 26, rz = LPAD.z + 14, ry = gAt(rx, rz) + 2.6; B.rs.position.y = ry; B.els[2].object3D.position.y = ry; }
  function ui() { if (btn) return btn; btn = document.createElement('button'); btn.id = 'icl-go'; btn.type = 'button';
    btn.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:24;display:none;padding:12px 18px;border:2px solid #7ff6ff;border-radius:999px;background:rgba(8,22,34,.86);color:#eafcff;font:700 15px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);cursor:pointer;max-width:calc(100vw - 30px)';
    btn.addEventListener('click', e => { e.stopPropagation(); if (near) launch(near); }); document.body.appendChild(btn);
    document.addEventListener('keydown', e => { if ((e.key === 'i' || e.key === 'I') && near && !fly && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) launch(near); }); return btn; }
  function prompt(k) { const b = ui(); if (!k) { b.style.display = 'none'; return; }
    b.textContent = k === 'rocket' ? '\uD83D\uDE80 Board Starship \u2192 Fly to Iceland Refuge' : '\uD83D\uDEF8 Board Flying Saucer \u2192 Fly to Iceland Refuge'; b.style.display = 'block'; }
  function setFly(on) { if (window.JFVR) JFVR.fly = !!on; }
  function launch(kind) { if (fly || going || !window.FP_ROOMS || FP_ROOMS.busy || FP_ROOMS.current) return; catalog(); prompt(null);
    const rig = document.querySelector('#rig'); if (!rig) return; const p = rig.object3D.position;
    if (kind === 'saucer' && B && Math.hypot(p.x - SP.x, p.z - SP.z) < 40) { W3D.teleportTo(SP.x, B.y + 2.4, SP.z + 0.5, 180); }
    setFly(true); fly = {kind, t: 0, y0: rig.object3D.position.y, rig, uy: B ? B.ufo.position.y : 0};
    toast(kind === 'rocket' ? 'Starship lift-off - next stop, the Iceland Refuge' : 'Saucer lift-off - heading north-east to Iceland');
    try { import(MOD).catch(() => {}); } catch (e) {} }
  function domFade(op) { let d = document.getElementById('icl-fade'); if (!d) { d = document.createElement('div'); d.id = 'icl-fade'; d.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:#000;transition:opacity .2s'; document.body.appendChild(d); } d.style.opacity = op; }
  let fadeM = null;
  function fade(op) { const s = sc(); if (!s || !s.camera) return; if (!fadeM) { fadeM = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 8), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false})); fadeM.renderOrder = 1e4 + 6; }
    if (fadeM.parent !== s.camera) s.camera.add(fadeM); fadeM.material.opacity = op; fadeM.visible = op > 0.001; domFade(op); }
  function flyTick(dt) { const f = fly; f.t += dt / 1000; const D = f.kind === 'rocket' ? 5.0 : 4.2, k = Math.min(1, f.t / D), e = k * k * (3 - 2 * k);
    const p = f.rig.object3D.position; p.y = f.y0 + (f.kind === 'rocket' ? 260 * k * k : 2 + 120 * e);
    if (f.kind === 'saucer' && B && Math.hypot(p.x - SP.x, p.z - SP.z) < 30) { B.ufo.position.y = f.uy + (p.y - f.y0); B.ufo.rotation.y += dt / 1000 * 2.5; }
    if (f.t > D - 1.2) fade(Math.min(1, (f.t - (D - 1.2)) / 1.0));
    if (k >= 1) { fly = null; setFly(false);
      go(f.kind === 'rocket' ? 'iceland-pad' : 'iceland-pad', f.kind).then(ok => { fade(0); if (B) { B.ufo.position.y = 3.0; } if (!ok) { W3D.teleportTo && W3D.spots && W3D.spots.launchpad && W3D.spots.launchpad(); } }); } }
  AFRAME.registerComponent('icl-link', { tick: function (t, dt) {
    if (!dt || !window.W3D_READY || !W3D.root) return; if (fly) { flyTick(Math.min(dt, 60)); return; }
    this.acc = (this.acc || 0) + dt; if (this.acc < 300) return; this.acc = 0;
    const s = this.el, cam = s.camera; if (!cam) return; const R = window.FP_ROOMS;
    if ((R && (R.current || R.busy)) || !W3D.root.visible) { if (near) { near = null; prompt(null); } return; }
    const p = cam.getWorldPosition(new THREE.Vector3()), dL = Math.hypot(p.x - LPAD.x, p.z - LPAD.z);
    if (!B && dL < 1400 && W3D.patchH) build();
    if (B && (lastG += 300) > 2000) { lastG = 0; regroundSoon(); }
    if (B) { B.t += 0.3; B.ufo.position.y = 3.0 + Math.sin(B.t * 1.6) * 0.12; B.ufo.rotation.y += 0.05; }
    let k = null; const ride = W3D.saucer && W3D.saucer.seat && W3D.saucer.seat() >= 0;
    if (!ride && Math.abs(p.y - gAt(p.x, p.z)) < 12) {
      if (Math.hypot(p.x - SP.x, p.z - SP.z) < 16) k = 'saucer';
      else if (dL < 40 || Math.hypot(p.x - TOWER.x, p.z - TOWER.z) < 34) k = 'rocket';
      else if (Math.hypot(p.x - BANK.x, p.z - BANK.z) < 22) k = 'saucer'; }
    if (s.is('vr-mode')) k = null;           // VR: point at the Iceland signs / saucer instead
    if (k !== near) { near = k; prompt(k); } } });
  (function attach() { const s = sc(); if (!s) return setTimeout(attach, 400); if (!s.hasAttribute('icl-link')) s.setAttribute('icl-link', ''); })();
})();
