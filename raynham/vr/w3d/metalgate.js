/* Metalwork Heritage Quarter gateway (Dec 2 2026). The quarter is vr/rooms/metalwork.js, mounted in this page by FP_ROOMS (fprooms.js),
   so Quest never leaves VR. This file adds it to the FP_ROOMS catalog at runtime, plus the ways in: spots (?spot=metalwork-heritage,
   sheffield-britannia, taunton-britannia, providence-jewelry, western-stone-setters, global-gift-outlets, fowling-pond-brand), Go to buttons
   (2D, VR bar, wrist menu via FP_METALWORK_MENU), and a walk-up sign at Raynham Junction (Taunton branch). */
(function () {
  'use strict';
  const MOD = '/raynham/vr/rooms/metalwork.js?v=2';
  const MENU = [['metalwork-heritage', 'Metalwork Heritage Quarter'], ['sheffield-britannia', 'Sheffield: Plate & Britannia'], ['taunton-britannia', 'Taunton: Reed & Barton'], ['providence-jewelry', 'Providence Jewelry District'],
    ['western-stone-setters', 'Western Stone-Setters'], ['global-gift-outlets', 'Gift & Outlet Stores'], ['fowling-pond-brand', 'Raynham Brand Profit Wall']];
  window.FP_METALWORK_MENU = MENU;
  const STATION = {'metalwork-heritage': 'entrance', 'metalwork': 'entrance', 'britannia-district': 'entrance', 'metalwork-quarter': 'entrance', 'jewelry-supply-chain': 'entrance',
    'sheffield-britannia': 'sheffield', 'sheffield': 'sheffield', 'taunton-britannia': 'taunton', 'reed-barton': 'taunton', 'reed-and-barton': 'taunton', 'taunton-silver': 'taunton',
    'providence-jewelry': 'providence', 'providence-brass': 'providence', 'western-stone-setters': 'western', 'global-gift-outlets': 'outlets', 'gift-outlets': 'outlets',
    'fowling-pond-brand': 'flagship', 'fowling-pond-analysis': 'flagship', 'brand-profit': 'flagship'};
  const hud = m => { if (window.W3D && W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  (function cat() { if (!window.FP_ROOMS || !FP_ROOMS.CATALOG) return setTimeout(cat, 300); if (!FP_ROOMS.CATALOG.metalwork) FP_ROOMS.CATALOG.metalwork = {title: 'Metalwork Heritage Quarter', module: MOD, fallbackUrl: null}; })();
  let busy = false;
  async function enter(station) { const R = window.FP_ROOMS; if (!R || !window.W3D || !W3D.root || busy) return; station = station || 'entrance';
    if (R.current === 'metalwork') { if (window.FP_METAL) window.FP_METAL.go(station); return; }
    busy = true; try { if (R.busy) return; if (R.current) await R.leave({}); window.FP_METAL_NEXT = station; hud('Entering the Metalwork Heritage Quarter...');
      const ok = await R.enter('metalwork', {via: 'menu', station}); if (!ok) hud('The Metalwork Heritage Quarter could not load - try again'); } finally { busy = false; } }
  window.JFVR_enterMetalwork = enter;
  (function reg() { if (!window.W3D || !W3D.spots) return setTimeout(reg, 300);
    Object.keys(STATION).forEach(k => { W3D.spots[k] = () => enter(STATION[k]); });
    const gw = window.goWorld;   // leave the quarter before travelling anywhere else
    if (typeof gw === 'function' && !gw._metal) { const w = function (spot) { const R = window.FP_ROOMS;
        if (R && R.current === 'metalwork') { if (STATION[spot]) { enter(STATION[spot]); return; } R.leave({spot}); return; } return gw.apply(this, arguments); }; w._metal = 1; window.goWorld = w; } })();
  const QS = new URLSearchParams(location.search), q0 = (QS.get('room') || QS.get('spot') || '').toLowerCase();
  if (STATION[q0]) (function wait(n) { if (n > 480) return; const ready = window.W3D_READY && window.W3D && W3D.root && W3D.spots && window.FP_ROOMS && !FP_ROOMS.busy && !(W3D.arrival && W3D.arrival.active);
    if (!ready) return setTimeout(() => wait(n + 1), 500); setTimeout(() => enter(STATION[q0]), 2500); })(0);
  function menus() { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, l]) => { const fn = () => enter(STATION[w]);
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = l; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); inbox.appendChild(b); }
      const id = 'jfv-mw-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#e9c46a');
        const t = document.createElement('a-text'); t.setAttribute('value', l); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.8); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); p.addEventListener('click', fn); bar.appendChild(p); } }); }
  const iv = setInterval(() => { if (document.getElementById('vrbar') || document.getElementById('ui')) menus(); }, 1500); setTimeout(() => clearInterval(iv), 180000);

  /* ---------- walk-up sign at Raynham Junction: click it (or pull the trigger) to enter ---------- */
  (function sign() { const JX = {x: -483.7, z: -2288.6}; let built = false;
    const tick = setInterval(() => { if (built) return clearInterval(tick); if (!(window.W3D_READY && window.W3D && W3D.root && window.THREE && W3D.groundAt)) return; built = true; clearInterval(tick);
      try { const T = THREE, x = JX.x + 26, z = JX.z + 22, y = W3D.groundAt(x, z, 1e4); if (!isFinite(y)) return;
        const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const k = c.getContext('2d'); k.fillStyle = '#101c36'; k.fillRect(0, 0, 1024, 512); k.strokeStyle = '#d8b45a'; k.lineWidth = 10; k.strokeRect(10, 10, 1004, 492);
        k.textAlign = 'center'; k.fillStyle = '#ffd987'; k.font = 'bold 74px Georgia, serif'; k.fillText('METALWORK HERITAGE', 512, 120); k.fillText('QUARTER', 512, 200); k.fillStyle = '#f2f0e8'; k.font = '40px Georgia, serif';
        k.fillText('Sheffield \u2192 Taunton Silver City \u2192 Providence', 512, 290); k.fillText('\u2192 Western stone-setters \u2192 Shops & Outlets', 512, 345); k.fillStyle = '#8fd0ff'; k.font = 'bold 46px Georgia, serif'; k.fillText('Click to enter', 512, 440);
        const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const dk = new T.MeshStandardMaterial({color: 0x24262a, roughness: .8}), fm = new T.MeshBasicMaterial({map: tx, toneMapped: false});
        const grp = new T.Group(); const bd = new T.Mesh(new T.BoxGeometry(3.2, 1.6, 0.1), [dk, dk, dk, dk, fm, dk]); bd.position.y = 2.6; grp.add(bd);
        for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.14, 3.4, 0.14), new T.MeshStandardMaterial({color: 0x3a2d22, roughness: .8})); p.position.set(s * 1.45, 1.7, -0.1); grp.add(p); }
        grp.position.set(x, y, z); grp.rotation.y = Math.atan2(JX.x - x, JX.z - z); grp.name = 'metalwork-sign'; W3D.root.add(grp);
        const ent = document.createElement('a-entity'); ent.setAttribute('position', x + ' ' + (y + 2.6) + ' ' + z); ent.setAttribute('rotation', '0 ' + (grp.rotation.y * 180 / Math.PI) + ' 0');
        const pl = document.createElement('a-plane'); pl.className = 'btn'; pl.setAttribute('width', 3.2); pl.setAttribute('height', 1.6); pl.setAttribute('material', 'shader:flat;opacity:0;transparent:true'); pl.setAttribute('position', '0 0 0.07'); pl.addEventListener('click', () => enter('entrance')); ent.appendChild(pl);
        document.querySelector('a-scene').appendChild(ent); W3D.spots['metalwork-sign'] = () => W3D.teleportTo(x + Math.sin(grp.rotation.y) * 7, undefined, z + Math.cos(grp.rotation.y) * 7, grp.rotation.y * 180 / Math.PI + 180);
      } catch (e) { try { console.log('metalgate sign ' + e.message); } catch (e2) {} } }, 1500); })();
})();
