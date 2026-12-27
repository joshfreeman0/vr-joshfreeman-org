/* Walker Memorial Restoration Proposal Study - exhibit stand (MIL-190, Dec 26 2026).
   Standalone, additive module. Adds a neoclassical study stand in the entrance lobby of 3D Walker Memorial
   (?spot=walker), on the east side of the lobby opposite the lobby desk, facing visitors who come in through the portico.
   The stand shows the study title, restoration highlights and the financial plan summary. Its buttons open an in-world
   study panel (stays inside VR) with links to /raynham/walker-proposal/, the Full Proposal PDF and Open Cambridge.
   Links open a new tab in 2D; inside an immersive VR session they are kept and offered when you leave VR (no kick-out).
   Placement follows walker.js's own frame: W3D.walker.P (building origin) and W3D.walker.toW (local -> world),
   local +z = out of the front (Memorial Drive side). Does not modify walker.js. */
(function () {
  'use strict';
  if (window.FP_WALKER_STUDY) return;
  const ROT = 0.4206;                       // same rotation as walker.js
  const Y1 = 2.44;                          // main floor level in walker.js
  const STAND = {x: 7.0, z: 20.6};           // lobby, east side (desk is at x -8.5..-5.5, z 20.6..21.4)
  const PAGE = '/raynham/walker-proposal/';
  const PDF = '/raynham/walker-proposal/docs/Walker-Memorial-Restoration-Proposal-Full-with-Financial-Plan-Revision.pdf';
  const OC = 'https://burhanazeem.github.io/open-cambridge/';
  const state = {built: false, group: null, hits: [], panel: null, panelHits: [], open: false, pending: null};
  window.FP_WALKER_STUDY = state;

  const sceneEl = () => document.querySelector('a-scene');
  const inXR = () => { const s = sceneEl(); return !!(s && s.renderer && s.renderer.xr && s.renderer.xr.isPresenting); };
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  const refreshRays = () => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects());

  /* ---------- links that keep you in VR ---------- */
  let bar = null;
  function banner(url, label) {
    if (!bar) { bar = document.createElement('div'); bar.id = 'wps-banner';
      bar.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99999;background:#0A1F44;color:#fff;border:2px solid #D4AF37;border-radius:8px;padding:10px 14px;font:15px Georgia,serif;display:flex;gap:10px;align-items:center;max-width:92vw';
      document.body.appendChild(bar); }
    bar.innerHTML = '';
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open ' + label; a.style.cssText = 'color:#FFD700;font-weight:bold';
    const x = document.createElement('button'); x.textContent = 'Close'; x.style.cssText = 'background:#B22234;color:#fff;border:0;border-radius:4px;padding:4px 8px';
    x.onclick = () => { bar.remove(); bar = null; };
    bar.appendChild(a); bar.appendChild(x);
  }
  function openLink(url, label) {
    if (inXR()) { state.pending = [url, label]; hud('Saved "' + label + '". It opens when you leave VR.'); return; }
    const w = window.open(url, '_blank', 'noopener'); if (!w) banner(url, label);
  }
  function hookXR() { const s = sceneEl(); if (!s) return setTimeout(hookXR, 500);
    s.addEventListener('exit-vr', () => { if (state.pending) { banner(state.pending[0], state.pending[1]); state.pending = null; } }); }

  /* ---------- canvas helpers ---------- */
  function wrap(g, text, maxW) { const words = String(text).split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Arial, Helvetica, sans-serif';

  function boardTexture() {
    return canvasTex(1024, 1360, (g, W, H) => {
      g.fillStyle = '#0A1F44'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#D4AF37'; g.lineWidth = 14; g.strokeRect(16, 16, W - 32, H - 32);
      g.strokeStyle = '#B22234'; g.lineWidth = 4; g.strokeRect(34, 34, W - 68, H - 68);
      g.textAlign = 'center';
      g.fillStyle = '#D4AF37'; g.font = 'bold 30px ' + SANS; g.fillText('MIT BUILDING 50  ·  142 MEMORIAL DRIVE, CAMBRIDGE', W / 2, 92);
      g.fillStyle = '#FFD700'; g.font = 'bold 70px ' + SERIF; g.fillText('Walker Memorial', W / 2, 180);
      g.fillText('Restoration Proposal Study', W / 2, 258);
      g.fillStyle = '#B22234'; g.fillRect(W / 2 - 90, 284, 180, 7);
      g.fillStyle = '#f1ead6'; g.font = 'italic 30px ' + SERIF; g.fillText('Full-Program Revision with Financial Plan · November 2026', W / 2, 330);
      g.textAlign = 'left'; let y = 392; const M = 70;
      const head = t => { g.fillStyle = '#FFD700'; g.font = 'bold 36px ' + SERIF; g.fillText(t, M, y); y += 44; };
      const item = t => { g.fillStyle = '#f4efe2'; g.font = '29px ' + SANS; for (const l of wrap(g, t, W - 2 * M - 30)) { g.fillText('•', M, y); g.fillText(l, M + 28, y); y += 37; } y += 4; };
      head('Restoration highlights');
      item('First priority: the upstairs Morss Hall balcony area.');
      item('Blashfield murals: five panels, 1923–1930, conservator-led.');
      item('Envelope, historic interiors and heritage plasterwork.');
      item('Step-free entry and access to every occupied level.');
      item('Building systems, security and life safety.');
      item('Basement: WMBR studios, storage, loading, catering.');
      y += 10; head('Financial plan (Section 12)');
      item('Amounts TBD until the condition assessment and cost plan.');
      item('US dollar account and UK pound account; dual approval.');
      item('Funds released by phase, at each milestone.');
      y += 10; head('Planning estimate only (Section 23)');
      item('About 80,000 gross sq ft; roughly $75 to $125 million in 2026 dollars.');
      g.textAlign = 'center'; g.fillStyle = '#D4AF37'; g.font = 'bold 30px ' + SANS;
      g.fillText('Select a button below', W / 2, H - 62);
    });
  }

  function panelTexture(page) {
    return canvasTex(1536, 1024, (g, W, H) => {
      g.fillStyle = '#FBF8F0'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0A1F44'; g.fillRect(0, 0, W, 120);
      g.fillStyle = '#D4AF37'; g.fillRect(0, 120, W, 8);
      g.textAlign = 'center'; g.fillStyle = '#FFD700'; g.font = 'bold 54px ' + SERIF;
      g.fillText('Walker Memorial Restoration Proposal Study', W / 2, 78);
      g.textAlign = 'left'; const M = 60; let y = 180;
      const head = t => { g.fillStyle = '#B22234'; g.font = 'bold 34px ' + SANS; g.fillText(t, M, y); y += 44; };
      const line = (t, bold) => { g.fillStyle = '#1b2233'; g.font = (bold ? 'bold ' : '') + '30px ' + SERIF; for (const l of wrap(g, t, W - 2 * M)) { g.fillText(l, M, y); y += 38; } };
      if (page === 0) {
        head('THE BUILDING');
        line('Walker Memorial (MIT Building 50), 142 Memorial Drive, Cambridge, MA 02139. Built 1916, William Welles Bosworth; opened 1917; MIT’s first student center from 1919.');
        line('Morss Hall (Room 50-140): five allegorical murals by Edwin Howland Blashfield, 1923–1930, the first permanently installed works of art on the MIT campus.');
        y += 12; head('WHAT IS PROPOSED');
        line('A phased, conservation-led restoration, with the upstairs balcony area as the first priority: condition assessment, design and approvals, restoration, commissioning and stewardship, with an MIT decision point at each stage.');
        y += 12; head('PHASES');
        line('1. Discovery and condition assessment   2. Planning, design and approvals');
        line('3. Restoration and implementation   4. Commissioning, reopening and stewardship');
      } else if (page === 1) {
        head('WORK PACKAGES (SECTION 23)');
        line('A. Balcony (Priority 1): water intrusion, plaster, ceilings, guards.');
        line('B. Envelope and roof: stone, mortar, roof, drainage, windows, portals.');
        line('C. Access and systems: step-free entry, elevator, MEP, fire protection, security.');
        line('D. Morss Hall and murals: interiors, terrazzo, plaster, mural treatment, AV, lighting.');
        line('E. Basement, WMBR and back of house: studios, storage, loading, catering.');
        y += 12; head('SPACE PROGRAM');
        line('Total: about 80,000 gross sq ft assumed in the companion design concept; replace with MIT data.');
      } else {
        head('FINANCIAL AND ACCOUNTING PLAN (SECTION 12)');
        line('Amounts stay TBD until the condition assessment and a cost plan are complete. Sources for discussion: MIT institutional capital; MIT Alumni Association and class gifts; US donors and foundations; UK donors and alumni (Gift Aid); preservation and conservation grants; bridge or construction financing; in-kind contributions.');
        line('Two dedicated accounts: US dollars (primary) and pounds sterling (UK gifts and UK partners). Dual approval, monthly reconciliations, restricted-fund tracking, phase-gated drawdown.');
        y += 12; head('COST FRAMEWORK, ESTIMATE ONLY (SECTION 23)');
        line('About 80,000 gross sq ft at $700 to $1,100 per sq ft: roughly $56 to $88 million hard costs; with 30 to 40 percent for soft costs and contingency, roughly $75 to $125 million in 2026 dollars. An estimate, not a quote or a bid.');
      }
      g.fillStyle = '#0A1F44'; g.fillRect(0, H - 70, W, 70);
      g.textAlign = 'center'; g.fillStyle = '#D4AF37'; g.font = 'bold 28px ' + SANS;
      g.fillText('Page ' + (page + 1) + ' of 3   ·   Expression of interest and basis for discussion; not a bid or a contract.', W / 2, H - 26);
    });
  }

  /* ---------- hit planes (class .btn so mouse, tap and lasers can select them) ---------- */
  function hit(parent, w, h, pos, onClick, store) {
    const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', w); e.setAttribute('height', h);
    e.setAttribute('material', 'shader:flat;visible:false');
    let last = 0;
    e.addEventListener('click', () => { const t = performance.now(); if (t - last < 300) return; last = t; try { onClick(); } catch (err) { console.warn('[walker-study]', err); } });
    e.addEventListener('loaded', () => { parent.add(e.object3D); e.object3D.position.set(pos[0], pos[1], pos[2]); });
    sceneEl().appendChild(e); store.push(e); return e;
  }
  function setHits(list, on) { list.forEach(e => { if (on) e.classList.add('btn'); else e.classList.remove('btn'); }); refreshRays(); }

  function label(text, w, h, bg, fg) {
    const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#D4AF37'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 64; g.font = 'bold ' + fs + 'px ' + SANS; while (g.measureText(text).width > W - 30 && fs > 14) { fs -= 2; g.font = 'bold ' + fs + 'px ' + SANS; } g.fillText(text, W / 2, H / 2 + 2); });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t}));
  }

  /* ---------- the stand ---------- */
  function build() {
    const W = W3D.walker, g = new THREE.Group(); g.name = 'walker-proposal-study';
    const oak = new THREE.MeshLambertMaterial({color: 0x6b4423}), oakD = new THREE.MeshLambertMaterial({color: 0x4a2e17});
    const gold = new THREE.MeshLambertMaterial({color: 0xd4af37, emissive: 0x3a2e08}), navy = new THREE.MeshLambertMaterial({color: 0x0a1f44});
    const stone = new THREE.MeshLambertMaterial({color: 0xe6dcc4});
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    // plinth, pedestal, cornice
    box(1.5, 0.08, 0.8, stone, 0, 0.04, 0);
    box(1.3, 0.08, 0.66, oakD, 0, 0.12, 0);
    box(1.1, 0.86, 0.52, oak, 0, 0.59, 0);
    box(1.18, 0.06, 0.58, gold, 0, 1.04, 0);
    box(1.24, 0.06, 0.62, oakD, 0, 1.10, 0);
    // board with frame and pediment
    box(1.62, 2.12, 0.08, oakD, 0, 2.22, -0.02);
    box(1.70, 0.08, 0.12, gold, 0, 3.30, -0.02);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 3, 1), oakD); ped.rotation.set(Math.PI / 2, 0, Math.PI); ped.scale.set(1, 1, 0.36); ped.position.set(0, 3.50, -0.02); g.add(ped);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.99), new THREE.MeshBasicMaterial({map: boardTexture()})); board.position.set(0, 2.22, 0.025); g.add(board);
    // three buttons on the pedestal front
    const btns = [['Read the Study', -0.37, () => showPanel(0)], ['Full Proposal PDF', 0.0, () => openLink(PDF, 'Full Proposal PDF')], ['Study Web Page', 0.37, () => openLink(PAGE, 'Walker Proposal Study page')]];
    btns.forEach(([t, x, fn]) => { const m = label(t, 0.34, 0.16, '#0A1F44', '#FFD700'); m.position.set(x, 0.72, 0.265); g.add(m);
      hit(g, 0.34, 0.18, [x, 0.72, 0.28], fn, state.hits); });
    // place in walker.js frame
    const w = W.toW(STAND.x, STAND.z);
    g.position.set(w[0], W.P.y + Y1, w[1]); g.rotation.set(0, ROT, 0);
    sceneEl().object3D.add(g); state.group = g; state.built = true;
    setTimeout(refreshRays, 300);
  }

  /* ---------- in-world study panel ---------- */
  let panelPage = 0, panelMesh = null, panelTex = [];
  function buildPanel() {
    const g = new THREE.Group(); g.name = 'walker-proposal-panel';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.25, 0.06), new THREE.MeshLambertMaterial({color: 0x4a2e17})); g.add(frame);
    panelTex = [0, 1, 2].map(panelTexture);
    panelMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 2.1), new THREE.MeshBasicMaterial({map: panelTex[0]})); panelMesh.position.z = 0.035; g.add(panelMesh);
    const items = [['Previous', -1.2, () => setPage(panelPage - 1)], ['Next page', -0.6, () => setPage(panelPage + 1)], ['Study web page', 0.05, () => openLink(PAGE, 'Walker Proposal Study page')],
      ['Full Proposal PDF', 0.72, () => openLink(PDF, 'Full Proposal PDF')], ['Open Cambridge', 1.32, () => openLink(OC, 'Open Cambridge')]];
    items.forEach(([t, x, fn]) => { const m = label(t, 0.56, 0.2, t === 'Open Cambridge' ? '#B22234' : '#0A1F44', '#FFD700'); m.position.set(x, -1.27, 0.04); g.add(m);
      hit(g, 0.56, 0.22, [x, -1.27, 0.06], fn, state.panelHits); });
    const c = label('Close', 0.4, 0.18, '#B22234', '#fff'); c.position.set(1.42, 1.25, 0.04); g.add(c);
    hit(g, 0.42, 0.2, [1.42, 1.25, 0.06], hidePanel, state.panelHits);
    g.visible = false; sceneEl().object3D.add(g); state.panel = g;
  }
  function setPage(p) { panelPage = (p + 3) % 3; panelMesh.material.map = panelTex[panelPage]; panelMesh.material.needsUpdate = true; }
  function showPanel(p) {
    if (!state.panel) buildPanel();
    setPage(p || 0);
    // float the panel in front of the visitor, facing them
    const cam = sceneEl().camera; const rig = document.querySelector('#rig');
    const cp = new THREE.Vector3(); cam.getWorldPosition(cp);
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
    const base = rig ? rig.object3D.position.y : cp.y - 1.6;
    state.panel.position.set(cp.x + dir.x * 1.9, cp.y + 0.05, cp.z + dir.z * 1.9);   // just in front of the visitor, at eye level
    state.panel.lookAt(cp.x, cp.y, cp.z);
    state.panel.visible = true; state.open = true; setHits(state.panelHits, true);
  }
  function hidePanel() { if (!state.panel) return; state.panel.visible = false; state.open = false; setHits(state.panelHits, false); }
  state.showPanel = showPanel; state.hidePanel = hidePanel;

  /* ---------- follow Walker Memorial's interior ---------- */
  let lastCheck = 0;
  function interiorOn() { const W = window.W3D && W3D.walker; if (!W || !W.stats) return false; try { return !!W.stats().interior; } catch (e) { return false; } }
  function tick(t) {
    requestAnimationFrame(tick);
    if (t - lastCheck < 400) return; lastCheck = t;
    if (!window.THREE || !sceneEl() || !window.W3D || !W3D.walker || !W3D.walker.toW || !W3D.walker.P || !W3D.walker.P.ok) return;
    const on = interiorOn();
    if (on && !state.built) build();
    if (state.group && state.group.visible !== on) { state.group.visible = on; setHits(state.hits, on); if (!on && state.open) hidePanel(); }
    if (state.open) { // close the panel if the visitor walks away from the stand
      const rig = document.querySelector('#rig'); if (rig && state.group) { const d = rig.object3D.position.distanceTo(state.group.position); if (d > 14) hidePanel(); } }
  }
  hookXR();
  requestAnimationFrame(tick);
})();
