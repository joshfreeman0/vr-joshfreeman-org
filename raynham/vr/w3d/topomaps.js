/* Topographic Maps viewer (Nov 30 2026; the owner: "make them accessible on the website and in vr").
   The three printable Raynham topographic sheets (also at vr.joshfreeman.org/raynham/maps/) inside the world.
   Nothing loads at startup: each sheet's 2048 px view image is fetched only when the viewer opens on it, and the headset
   texture is freed again on close, so startup and Quest memory are unchanged.
   Headset: a panel ~1.1 m in front of you, < Sheet / Sheet >, Bigger / Smaller, Closer / Farther, Close; Full size, Print PDF
   and Maps page leave immersive mode and open the file in the browser. Desktop / phone: an overlay with the same sheets.
   Open: menu Read > Topographic Maps (2D and headset). */
(function () {
  'use strict';
  const PDF = '/raynham/maps/Raynham_Topographic_Markup_Map.pdf', PAGE = '/raynham/maps/';
  const SHEETS = [
    {t: 'Sheet 1 \u00b7 Lake & Ring Road', s: '2 m contours \u00b7 250 m grid A\u2013P \u00d7 1\u201310', v: '/raynham/maps/sheet-1-lake-ring-road-view.jpg', f: '/raynham/maps/sheet-1-lake-ring-road.png'},
    {t: 'Sheet 2 \u00b7 East Shore & Palace Detail', s: '1 m contours \u00b7 100 m grid A\u2013K \u00d7 1\u201311 \u00b7 Atrium house at E8', v: '/raynham/maps/sheet-2-east-shore-detail-view.jpg', f: '/raynham/maps/sheet-2-east-shore-detail.png'},
    {t: 'Sheet 3 \u00b7 Wider Raynham Area', s: '5 m contours \u00b7 1 km grid A\u2013I \u00d7 1\u20137', v: '/raynham/maps/sheet-3-wider-raynham-view.jpg', f: '/raynham/maps/sheet-3-wider-raynham.png'}];
  const AR = 1583 / 2048, W0 = 1.6;
  const S = {i: 0, el: null, mesh: null, tex: null, title: null, sub: null, scale: 1, open: false, loading: 0};
  // the headset font has no middle dot, en dash or times sign
  const ascii = t => t.replace(/ \u00b7 /g, '  -  ').replace(/\u2013/g, '-').replace(/\u00d7/g, 'x');
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const scene = () => document.querySelector('a-scene');
  function inXR() { const sc = scene(); return !!(sc && sc.renderer && sc.renderer.xr && sc.renderer.xr.isPresenting); }
  function refresh() { document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()); }
  /* ---------- headset panel ---------- */
  function btn(parent, label, x, y, w, color, fn) { const p = document.createElement('a-plane'); p.className = 'btn'; p.setAttribute('width', w); p.setAttribute('height', 0.085); p.setAttribute('position', x + ' ' + y + ' 0.01');
    p.setAttribute('material', 'shader:flat;color:' + color); const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.2); t.setAttribute('position', '0 0 0.002');
    p.appendChild(t); p.addEventListener('click', ev => { ev.stopPropagation && ev.stopPropagation(); fn(); }); parent.appendChild(p); return p; }
  function txt(parent, v, y, color, w) { const t = document.createElement('a-text'); t.setAttribute('value', v); t.setAttribute('align', 'center'); t.setAttribute('color', color); t.setAttribute('width', w); t.setAttribute('position', '0 ' + y + ' 0.01'); parent.appendChild(t); return t; }
  function build() { if (S.el) return S.el; const sc = scene(); const e = S.el = document.createElement('a-entity'); e.id = 'topo-viewer'; sc.appendChild(e); e.object3D.visible = false;
    const H = W0 * AR;
    const back = document.createElement('a-plane'); back.className = 'btn'; back.dataset.blocker = '1'; back.setAttribute('width', W0 + 0.1); back.setAttribute('height', H + 0.46); back.setAttribute('position', '0 -0.06 -0.01');
    back.setAttribute('material', 'shader:flat;color:#0d1a14;side:double'); e.appendChild(back);
    const frame = document.createElement('a-plane'); frame.setAttribute('width', W0 + 0.03); frame.setAttribute('height', H + 0.03); frame.setAttribute('position', '0 0 -0.004'); frame.setAttribute('material', 'shader:flat;color:#e8c56b'); e.appendChild(frame);
    S.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W0, H), new THREE.MeshBasicMaterial({color: 0x333333, toneMapped: false, fog: false})); e.object3D.add(S.mesh);
    S.title = txt(e, '', H / 2 + 0.12, '#e8c56b', 1.8); S.sub = txt(e, '', H / 2 + 0.05, '#c9bf9f', 1.2);
    const y1 = -H / 2 - 0.07, y2 = y1 - 0.1, X = [-0.64, -0.32, 0, 0.32, 0.64], w = 0.3;
    btn(e, '< Sheet', X[0], y1, w, '#e8c56b', () => show(S.i - 1)); btn(e, 'Sheet >', X[1], y1, w, '#e8c56b', () => show(S.i + 1));
    btn(e, 'Bigger', X[2], y1, w, '#9ffcff', () => zoom(1.25)); btn(e, 'Smaller', X[3], y1, w, '#9ffcff', () => zoom(0.8)); btn(e, 'Close', X[4], y1, w, '#ff8a80', close);
    btn(e, 'Full size', X[0], y2, w, '#c9a24a', () => leave(SHEETS[S.i].f)); btn(e, 'Print PDF', X[1], y2, w, '#c9a24a', () => leave(PDF)); btn(e, 'Maps page', X[2], y2, w, '#c9a24a', () => leave(PAGE));
    btn(e, 'Closer', X[3], y2, w, '#9ffcff', () => dist(-0.25)); btn(e, 'Farther', X[4], y2, w, '#9ffcff', () => dist(0.25));
    return e; }
  function cam() { return scene().camera; }
  function face(o) { const c = cam().getWorldPosition(new THREE.Vector3()); o.up.set(0, 1, 0); o.lookAt(c.x, o.position.y, c.z); }
  function dist(d) { const o = S.el.object3D, c = cam().getWorldPosition(new THREE.Vector3()), v = o.position.clone().sub(c); const L = Math.max(0.5, Math.min(4, v.length() + d)); o.position.copy(c).add(v.setLength(L)); face(o); }
  function zoom(k) { S.scale = Math.max(0.6, Math.min(2.6, S.scale * k)); S.el.object3D.scale.setScalar(S.scale); }
  function loadTex(i) { const tok = ++S.loading; S.title.setAttribute('value', ascii(SHEETS[i].t) + '   (' + (i + 1) + ' of 3)'); S.sub.setAttribute('value', 'Loading...');
    new THREE.TextureLoader().load(SHEETS[i].v, tx => { if (tok !== S.loading || !S.open) { tx.dispose(); return; }
      if ('colorSpace' in tx) tx.colorSpace = THREE.SRGBColorSpace; else tx.encoding = THREE.sRGBEncoding;
      tx.anisotropy = 4; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter;
      const m = S.mesh.material; if (S.tex) S.tex.dispose(); S.tex = tx; m.map = tx; m.color.set(0xffffff); m.needsUpdate = true;
      S.sub.setAttribute('value', ascii(SHEETS[i].s)); }, undefined, () => { if (tok === S.loading) S.sub.setAttribute('value', 'Could not load this sheet - try again, or open vr.joshfreeman.org/raynham/maps/'); }); }
  function freeTex() { S.loading++; if (S.mesh) { const m = S.mesh.material; m.map = null; m.color.set(0x333333); m.needsUpdate = true; } if (S.tex) { S.tex.dispose(); S.tex = null; } }
  function openVR() { const e = build(); S.open = true; S.scale = 1; e.object3D.scale.setScalar(1);
    const place = () => { const c = cam(), p = c.getWorldPosition(new THREE.Vector3()), q = c.getWorldQuaternion(new THREE.Quaternion());
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
      e.object3D.position.copy(p).addScaledVector(f, 1.15); e.object3D.position.y = p.y - 0.05; face(e.object3D); e.object3D.visible = true; refresh(); loadTex(S.i); };
    if (e.hasLoaded) place(); else e.addEventListener('loaded', place, {once: true}); }
  // links can't open inside immersive mode: try a new tab from the trigger press, then leave VR and show the 2D viewer with real links
  function leave(url) { let w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (e) {}
    const sc = scene(); try { if (sc && sc.is && sc.is('vr-mode')) sc.exitVR(); } catch (e) {}
    if (S.el) S.el.object3D.visible = false; freeTex(); setTimeout(() => { open2D(); if (!w) hud('Tap the link to open it'); }, 400); }
  /* ---------- desktop / phone overlay ---------- */
  function open2D() { let m = document.getElementById('topomodal');
    if (!m) { m = document.createElement('div'); m.id = 'topomodal';
      m.innerHTML = '<style>#topomodal{position:fixed;inset:0;z-index:82;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;font-family:Georgia,serif}' +
        '#topomodal .tw{background:#0d1a14;color:#f3ecd9;border:2px solid #e8c56b;border-radius:12px;width:min(1180px,97vw);max-height:96vh;display:flex;flex-direction:column}' +
        '#topomodal .th{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid #e8c56b44;flex-wrap:wrap}#topomodal .th b{color:#e8c56b;font-size:19px;flex:1;min-width:160px}' +
        '#topomodal button,#topomodal a.b{font:600 15px system-ui,sans-serif;padding:8px 12px;border-radius:7px;border:1px solid #e8c56b;background:transparent;color:#e8c56b;cursor:pointer;text-decoration:none;white-space:nowrap}' +
        '#topomodal button.on,#topomodal a.p{background:#e8c56b;color:#0d1a14}#topomodal .x{border-color:#ff8a80;color:#ff8a80}' +
        '#topomodal .tb{overflow:auto;padding:10px 12px;text-align:center}#topomodal .tb a{display:block;background:#f7f2e6;line-height:0;border-radius:4px}#topomodal .tb img{width:100%;height:auto;max-height:70vh;object-fit:contain}' +
        '#topomodal .ts{color:#c9bf9f;font-size:14px;margin:6px 0 0}#topomodal .tf{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;padding:0 12px 12px}</style>' +
        '<div class="tw" role="dialog" aria-label="Topographic Maps"><div class="th"><b>Topographic Maps</b><button type="button" data-s="0">Sheet 1</button><button type="button" data-s="1">Sheet 2</button><button type="button" data-s="2">Sheet 3</button><button type="button" class="x">Close</button></div>' +
        '<div class="tb"><a class="im" target="_blank" rel="noopener" title="Open full size"><img alt=""></a><p class="ts"></p></div>' +
        '<div class="tf"><a class="b fs" target="_blank" rel="noopener">Open full size</a><a class="b p" href="' + PDF + '" target="_blank" rel="noopener">Print / Download 3-Page PDF</a><a class="b" href="' + PAGE + '" target="_blank" rel="noopener">Open Maps Page</a></div></div>';
      document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m) close(); }); m.querySelector('.x').onclick = close;
      m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => show(+b.dataset.s)); }
    m.style.display = 'flex'; S.open = true; render2D(); }
  function render2D() { const m = document.getElementById('topomodal'); if (!m || m.style.display === 'none') return; const sh = SHEETS[S.i];
    m.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === S.i));
    const img = m.querySelector('.tb img'); img.src = sh.v; img.alt = sh.t; m.querySelector('.im').href = sh.f; m.querySelector('.fs').href = sh.f; m.querySelector('.ts').textContent = sh.t + ' \u00b7 ' + sh.s; }
  function show(i) { S.i = (i + SHEETS.length) % SHEETS.length; if (S.el && S.el.object3D.visible) loadTex(S.i); render2D(); }
  function open(i) { if (typeof i === 'number') S.i = i; S.open = true; if (inXR()) { hud('Topographic Maps - you stay in Raynham'); openVR(); } else open2D(); }
  function close() { S.open = false; if (S.el) S.el.object3D.visible = false; freeTex(); const m = document.getElementById('topomodal'); if (m) { m.style.display = 'none'; const img = m.querySelector('.tb img'); if (img) img.removeAttribute('src'); } refresh(); }
  window.JFVR_topoMaps = {open, close, show, open2D, openVR, sheets: SHEETS, state: () => ({i: S.i, open: S.open, vr: !!(S.el && S.el.object3D.visible), tex: !!S.tex, overlay: !!(document.getElementById('topomodal') && document.getElementById('topomodal').style.display !== 'none')})};
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) close(); });
  const sc = scene(); if (sc) sc.addEventListener('exit-vr', () => { if (S.el && S.el.object3D.visible) { S.el.object3D.visible = false; freeTex(); } });
  // 2D menu button (menutabs.js files it under Read as "Topographic Maps"); the headset button is made by menutabs.js
  function menu() { const host = document.getElementById('worlds-links'); if (!host || document.getElementById('topomapsbtn')) return; const b = document.createElement('button'); b.id = 'topomapsbtn'; b.type = 'button'; b.textContent = 'Topographic Maps'; b.onclick = () => open(); host.appendChild(b); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', menu); else menu();
})();
