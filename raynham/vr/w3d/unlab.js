/* Raynham - UnLAB wing (Dec 26 2026). Additive module: a new UnLAB - Fluctuation Flow Propulsion wing built
   directly behind (north of) the Propulsion & Energy hall, joined to it by a new doorway in the hall's north wall (rooms.js).
   Contents: asymmetric Resonant Tunneling Diode (RTD) quantum-vacuum test rig on a navy/gold pedestal; three interactive lecterns
   (Two Entities, Fluctuation Flow Propulsion, Connection & Plan) that open an in-world briefing board with tabs; the four plan pillars
   can be stepped through. Everything stays inside the same 3D page / VR session (class "btn" raycast targets, no links).
   Spots: ?spot=unlab (aliases unlab-wing, un-lab, fluctuation-flow, charles-chase). Public, informational; not an official or endorsed exhibit. */
(function () {
  'use strict';
  if (window.__fpUnlab) return; window.__fpUnlab = 1;
  const W3D = window.W3D = window.W3D || {};
  const hud = t => { try { if (W3D.toast) W3D.toast(t, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(t); } catch (e) {} };

  /* ---------------- content ---------------- */
  const TABS = [
    { id: 'entities', tab: 'Two Entities', title: 'Two Separate Entities', tag: 'GOVERNANCE & STRUCTURE', blocks: [
      { h: 'UnLAB Inc. - 501(c)(3) non-profit', t: 'Dedicated to open research collaboration, the MIT IAP Advanced Propulsion & Energy sessions, and scientific outreach.' },
      { h: 'UnLAB LLC - for-profit venture', t: 'Focused on Fluctuation Flow Propulsion: commercializing quantum vacuum fluctuation thrust using asymmetric Resonant Tunneling Diodes (RTDs). Holds NSF SBIR Phase I funding and collaborates with Sandia National Laboratories and UCLA.' },
      { h: 'Strict entity separation', t: 'A governance firewall keeps the non-profit research and outreach work of UnLAB Inc. cleanly separate from the for-profit IP and commercialization of UnLAB LLC.' } ] },
    { id: 'tech', tab: 'The Tech', title: 'Fluctuation Flow Propulsion', tag: 'RESEARCH CONCEPT - NOT YET PROVEN', blocks: [
      { h: 'The idea', t: 'Use quantum vacuum fluctuations coupled with asymmetric Resonant Tunneling Diodes (RTDs) to explore potential propellantless thrust - thrust with no propellant carried on board.' },
      { h: 'Why asymmetric RTDs', t: 'A resonant tunneling diode passes current through quantum tunneling. An asymmetric device is studied to see whether it can interact with vacuum fluctuations in a directional way.' },
      { h: 'Experimental validation roadmap', t: '1. RTD fabrication.   2. Noise and asymmetry characterization.   3. Precision thrust / force measurements with the Sandia and UCLA collaborators.' },
      { h: 'Status', t: 'An open research question. Results depend on careful measurement that rules out heat, vibration and electromagnetic side effects.' } ] },
    { id: 'josh', tab: 'Connection', title: 'Connection & Practical Plan', tag: 'MIT IAP - FINANCE - PLAN', blocks: [
      { h: 'MIT IAP connection', t: 'The founder of this world attended all four MIT IAP Advanced Propulsion & Energy sessions hosted by Charles Chase / UnLAB.' },
      { h: 'Finance leadership need', t: 'Charles Chase is looking for dedicated support to handle the finance side.' },
      { h: 'Practical plan - four pillars', t: 'Finance Support, Technical Milestones, Funding Paths, and Entity Separation. Click a pillar lectern button or "Next pillar" to step through them.' } ] },
    { id: 'plan', tab: 'Plan Pillars', title: 'Practical Plan - Four Pillars', tag: 'PLAN', pillars: [
      { h: 'Pillar 1 - Finance Support', t: 'Financial structuring, grant and compliance tracking, budgeting, and investor readiness.' },
      { h: 'Pillar 2 - Technical Milestones', t: 'Disciplined RTD experimental validation milestones that drive each funding gate.' },
      { h: 'Pillar 3 - Funding Paths', t: 'NSF SBIR Phase II, additional federal and foundation research grants, and private investment.' },
      { h: 'Pillar 4 - Entity Separation', t: 'Clean accounting, IP and compliance separation between UnLAB Inc. (501(c)(3)) and UnLAB LLC (for-profit).' } ] }
  ];

  /* ---------------- geometry ---------------- */
  const X0 = 923.5, X1 = 945.5, ZS = -429.25, ZN = -449.25;   // outer faces; walls 1 m thick
  const CX = 934.5, DX = 931.6   // DX: doorway from the Propulsion hall (x 930.1-933.1, between the left north panel and the appreciation plaque);
  const CZ = (ZS + ZN) / 2;
  const anim = [];
  let L, M, root, y0, fy, built = false;
  const std = o => { const m = new THREE.MeshStandardMaterial(o); if (W3D.env) { m.envMap = W3D.env; m.envMapIntensity = 0.7; } return m; };
  const glow = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: op !== undefined, opacity: op === undefined ? 1 : op, blending: op !== undefined ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: op === undefined, side: THREE.DoubleSide, toneMapped: false });
  const add = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  function wrap(g, text, maxW) { const out = []; String(text).split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); }); return out; }
  function frame(g, W, H, col, lw) { g.strokeStyle = col; g.lineWidth = lw || 10; g.strokeRect(8, 8, W - 16, H - 16); g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48); }
  const tex = c => { const t = L.tex(c); t.anisotropy = 8; return t; };
  function plane(cv, w, h, x, y, z, ry, framed) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(cv), toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; root.add(m);
    if (framed !== false) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.05), M.gold); f.position.set(x, y, z); f.rotation.y = ry || 0; f.translateZ(-0.03); root.add(f); }
    return m;
  }
  // invisible-ish click target in front of a mesh (A-Frame entity, class btn, picked up by the mouse cursor and both VR lasers)
  function hit(w, h, x, y, z, ry, fn, hoverMesh) {
    const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', w); e.setAttribute('height', h);
    e.setAttribute('position', x + ' ' + y + ' ' + z); e.setAttribute('rotation', '0 ' + (ry || 0) + ' 0');
    e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
    e.addEventListener('click', ev => { try { ev.stopPropagation && ev.stopPropagation(); } catch (x) {} fn(); });
    if (hoverMesh) { e.addEventListener('mouseenter', () => hoverMesh.scale.setScalar(1.04)); e.addEventListener('mouseleave', () => hoverMesh.scale.setScalar(1)); }
    document.querySelector('a-scene').appendChild(e); return e;
  }
  const place = (m, x, y, z, ry) => { const a = (ry || 0) * Math.PI / 180; m.position.set(x + Math.sin(a) * 0.03, y, z + Math.cos(a) * 0.03); };

  /* ---------------- canvases ---------------- */
  const NAVY0 = '#0a1428', NAVY1 = '#13264a';
  function titleCv(t, sub) { const W = 1024, H = 256, c = L.canvas(W, H), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, NAVY0); gr.addColorStop(1, NAVY1); g.fillStyle = gr; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37');
    g.fillStyle = '#b22234'; g.fillRect(40, H - 44, W - 80, 6); g.fillStyle = '#f5f5f5'; g.fillRect(40, H - 36, W - 80, 4);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; let fs = 78; do { g.font = 'bold ' + fs + 'px Georgia, serif'; fs -= 4; } while (g.measureText(t).width > W - 90); g.fillText(t, W / 2, 112);
    g.fillStyle = '#f3e6c0'; g.font = 'italic 36px Georgia, serif'; g.fillText(sub, W / 2, 176); return c; }
  function signCv(t, sub) { const W = 1024, H = 192, c = L.canvas(W, H), g = c.getContext('2d'); g.fillStyle = NAVY0; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37', 8);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 64px Georgia, serif'; g.fillText(t, W / 2, sub ? 92 : 120); if (sub) { g.fillStyle = '#f3e6c0'; g.font = '34px Georgia, serif'; g.fillText(sub, W / 2, 150); } return c; }
  function lecternCv(tb, i) { const W = 512, H = 320, c = L.canvas(W, H), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, NAVY0); gr.addColorStop(1, NAVY1); g.fillStyle = gr; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37', 8);
    g.textAlign = 'center'; g.fillStyle = '#d4af37'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText('DISPLAY ' + (i + 1), W / 2, 70);
    g.fillStyle = '#ffd700'; g.font = 'bold 44px Georgia, serif'; wrap(g, tb.title, W - 80).forEach((s, k) => g.fillText(s, W / 2, 130 + k * 50));
    g.fillStyle = '#f3e6c0'; g.font = '26px Georgia, serif'; g.fillText('Click / point + trigger to read', W / 2, 270); return c; }
  function btnCv(label, on) { const W = 256, H = 80, c = L.canvas(W, H), g = c.getContext('2d'); g.fillStyle = on ? '#d4af37' : NAVY1; g.fillRect(0, 0, W, H); g.strokeStyle = on ? '#fff4c2' : '#d4af37'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.textAlign = 'center'; g.fillStyle = on ? '#1b1408' : '#ffe9a8'; let fs = 34; do { g.font = 'bold ' + fs + 'px Georgia, serif'; fs -= 2; } while (g.measureText(label).width > W - 24); g.fillText(label, W / 2, 52); return c; }
  function rigLabelCv() { const W = 1024, H = 200, c = L.canvas(W, H), g = c.getContext('2d'); g.fillStyle = NAVY0; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37', 8);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 46px Georgia, serif'; g.fillText('Asymmetric RTD Quantum Vacuum Test Rig', W / 2, 84);
    g.fillStyle = '#f3e6c0'; g.font = '32px Georgia, serif'; g.fillText('Fluctuation Flow Propulsion chamber - illustrative model', W / 2, 146); return c; }

  /* briefing board state */
  let board = null, state = { tab: 0, pillar: 0 }, tabBtns = [];
  function boardCv() {
    const W = 2048, H = 1152, c = L.canvas(W, H), g = c.getContext('2d'); const tb = TABS[state.tab];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, NAVY0); gr.addColorStop(1, NAVY1); g.fillStyle = gr; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37', 12);
    g.fillStyle = '#b22234'; g.fillRect(44, 150, W - 88, 7); g.fillStyle = '#f5f5f5'; g.fillRect(44, 159, W - 88, 5);
    g.textAlign = 'left'; g.fillStyle = '#d4af37'; g.font = 'bold 30px system-ui, sans-serif'; g.fillText('UNLAB  -  FLUCTUATION FLOW PROPULSION', 70, 80);
    g.fillStyle = '#ffd700'; g.font = 'bold 76px Georgia, serif'; g.fillText(tb.title, 70, 140);
    if (tb.tag) { g.font = 'bold 28px system-ui, sans-serif'; const w = g.measureText(tb.tag).width + 36; g.fillStyle = '#1f3f70'; g.fillRect(W - 70 - w, 50, w, 46); g.strokeStyle = '#d4af37'; g.lineWidth = 2; g.strokeRect(W - 70 - w, 50, w, 46); g.fillStyle = '#fff'; g.fillText(tb.tag, W - 52 - w, 83); }
    let y = 225;
    if (tb.pillars) {
      // four pillar cards in a row, the selected one highlighted
      const cw = (W - 140 - 3 * 24) / 4;
      tb.pillars.forEach((p, i) => { const x = 70 + i * (cw + 24), on = i === state.pillar;
        g.fillStyle = on ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.05)'; g.fillRect(x, y, cw, 560); g.strokeStyle = on ? '#ffd700' : '#6b5a2a'; g.lineWidth = on ? 6 : 2; g.strokeRect(x, y, cw, 560);
        g.fillStyle = on ? '#ffd700' : '#d4af37'; g.font = 'bold 34px Georgia, serif'; wrap(g, p.h, cw - 40).forEach((s, k) => g.fillText(s, x + 20, y + 56 + k * 42));
        g.fillStyle = '#f3e6c0'; g.font = '32px Georgia, serif'; wrap(g, p.t, cw - 40).forEach((s, k) => g.fillText(s, x + 20, y + 170 + k * 42)); });
      y += 610; const p = tb.pillars[state.pillar];
      g.fillStyle = '#ffffff'; g.font = 'bold 40px Georgia, serif'; g.fillText(p.h, 70, y + 40);
      g.fillStyle = '#f3e6c0'; g.font = '36px Georgia, serif'; wrap(g, p.t, W - 140).forEach((s, k) => g.fillText(s, 70, y + 96 + k * 46));
    } else {
      tb.blocks.forEach(b => { g.fillStyle = '#ffd700'; g.font = 'bold 44px Georgia, serif'; g.fillText(b.h, 70, y + 44); y += 60;
        g.fillStyle = '#f3e6c0'; g.font = '38px Georgia, serif'; const ls = wrap(g, b.t, W - 150); ls.forEach((s, k) => g.fillText(s, 80, y + 40 + k * 48)); y += ls.length * 48 + 34; });
    }
    g.fillStyle = '#9fb3d1'; g.font = 'italic 26px Georgia, serif'; g.fillText('Informational display. Use the gold buttons below to change section.', 70, H - 44);
    return c;
  }
  function refresh() { if (!board) return; const c = boardCv(); const t = tex(c); const old = board.material.map; board.material.map = t; board.material.needsUpdate = true; if (old) old.dispose();
    tabBtns.forEach((b, i) => { const on = i === state.tab || (i === 4 && state.tab === 3); const cv = btnCv(b.label, on && i < 4); const nt = tex(cv); const o = b.mesh.material.map; b.mesh.material.map = nt; b.mesh.material.needsUpdate = true; if (o) o.dispose(); }); }
  function show(tab, pillar) { state.tab = tab; if (pillar !== undefined) state.pillar = pillar; refresh(); }

  /* ---------------- the RTD test rig ---------------- */
  function rig(x, z) {
    const navy = std({ color: 0x0e1c38, roughness: 0.35, metalness: 0.15 }), gold = M.gold;
    // pedestal: stepped navy marble with gold trim
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 3.4), M.granite); base.position.set(x, fy + 0.09, z); base.receiveShadow = true; root.add(base);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 2.6), navy); ped.position.set(x, fy + 0.18 + 0.475, z); ped.castShadow = true; ped.receiveShadow = true; root.add(ped);
    for (const yy of [0.2, 1.1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 2.7), gold); t.position.set(x, fy + yy, z); root.add(t); }
    L.walls.push({ x0: x - 1.7, x1: x + 1.7, z0: z - 1.7, z1: z + 1.7, y0: fy, y1: fy + 1.15 });
    const top = fy + 1.15;
    const g = new THREE.Group(); g.position.set(x, top, z); root.add(g);
    const steel = std({ color: 0xb8bec6, metalness: 0.95, roughness: 0.25 }), dark = std({ color: 0x23262b, metalness: 0.6, roughness: 0.45 }), brass = std({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
    // optical breadboard
    add(g, new THREE.BoxGeometry(2.2, 0.08, 2.2), dark, 0, 0.04, 0);
    // vacuum chamber: stainless cylinder with glass view band, gold flanges
    const ch = new THREE.Group(); ch.position.set(-0.25, 0.08, 0); g.add(ch);
    add(ch, new THREE.CylinderGeometry(0.52, 0.56, 0.08, 48), steel, 0, 0.04, 0);
    add(ch, new THREE.CylinderGeometry(0.5, 0.5, 0.22, 48), steel, 0, 0.19, 0);
    add(ch, new THREE.CylinderGeometry(0.5, 0.5, 0.7, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xcfeef5, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0, transmission: 0.6, depthWrite: false, side: THREE.DoubleSide }), 0, 0.65, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(ch, new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), steel, Math.cos(a) * 0.5, 0.65, Math.sin(a) * 0.5); }
    add(ch, new THREE.CylinderGeometry(0.5, 0.5, 0.2, 48), steel, 0, 1.1, 0);
    for (const yy of [0.3, 1.0]) add(ch, new THREE.TorusGeometry(0.53, 0.035, 10, 64), brass, 0, yy, 0).rotation.x = Math.PI / 2;
    add(ch, new THREE.CylinderGeometry(0.56, 0.52, 0.08, 48), steel, 0, 1.24, 0);
    add(ch, new THREE.CylinderGeometry(0.07, 0.07, 0.25, 16), steel, 0, 1.4, 0);   // top port
    add(ch, new THREE.CylinderGeometry(0.06, 0.06, 0.3, 16), steel, 0.62, 0.65, 0).rotation.z = Math.PI / 2;   // side port to pump line
    // inside: sample stage and the asymmetric RTD chip (small die on a carrier), faint vacuum glow
    add(ch, new THREE.CylinderGeometry(0.26, 0.3, 0.12, 32), brass, 0, 0.36, 0);
    add(ch, new THREE.BoxGeometry(0.2, 0.025, 0.2), std({ color: 0x2c3e66, metalness: 0.3, roughness: 0.2 }), 0, 0.435, 0);
    add(ch, new THREE.BoxGeometry(0.07, 0.012, 0.05), std({ color: 0xd8c27a, metalness: 0.8, roughness: 0.25 }), 0, 0.455, 0);
    for (const s of [-1, 1]) { const w = add(ch, new THREE.CylinderGeometry(0.004, 0.004, 0.3, 6), gold, s * 0.06, 0.5, 0.08); w.rotation.x = 0.5; }
    const vg = add(ch, new THREE.SphereGeometry(0.3, 24, 16), glow(0x7fd8ff, 0.16), 0, 0.62, 0);
    // turbo pump + vacuum line on the right
    add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.55, 12), steel, 0.62, 0.73, 0).rotation.z = Math.PI / 2;
    add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.5, 32), steel, 0.88, 0.5, 0);
    add(g, new THREE.CylinderGeometry(0.19, 0.19, 0.05, 32), brass, 0.88, 0.77, 0);
    // instrument rack at the back: source-measure unit, spectrum analyser, lock-in, with screens
    const rack = new THREE.Group(); rack.position.set(0.1, 0.08, -0.78); g.add(rack);
    add(rack, new THREE.BoxGeometry(1.7, 0.95, 0.42), std({ color: 0x3a3f47, metalness: 0.5, roughness: 0.5 }), 0, 0.475, 0);
    const screens = [];
    for (let i = 0; i < 3; i++) { const yy = 0.2 + i * 0.3; add(rack, new THREE.BoxGeometry(1.6, 0.26, 0.02), dark, 0, yy + 0.1, 0.215);
      const sc = L.canvas(256, 64), sg = sc.getContext('2d'); const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.18), new THREE.MeshBasicMaterial({ map: tex(sc), toneMapped: false })); sm.position.set(-0.42, yy + 0.1, 0.23); rack.add(sm); screens.push({ sc, sg, sm, i });
      for (let k = 0; k < 3; k++) add(rack, new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), brass, 0.25 + k * 0.12, yy + 0.1, 0.225).rotation.x = Math.PI / 2;
      add(rack, new THREE.SphereGeometry(0.018, 8, 6), glow(i === 1 ? 0x66ff99 : 0xffd36a), 0.7, yy + 0.1, 0.23); }
    let last = 0;
    anim.push(t => { vg.material.opacity = 0.12 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.0015));
      if (t - last < 120) return; last = t;
      screens.forEach(s => { const { sg, i } = s; sg.fillStyle = '#04140c'; sg.fillRect(0, 0, 256, 64); sg.strokeStyle = i === 2 ? '#ffd36a' : '#5dff9a'; sg.lineWidth = 2; sg.beginPath();
        for (let px = 0; px < 256; px += 2) { const u = px / 256; let v; if (i === 0) v = 32 - 22 * Math.tanh((u - 0.5) * 9) + Math.sin(px * 0.7 + t * 0.01) * 1.2; else if (i === 1) v = 56 - 44 * Math.exp(-Math.pow((u - 0.42) * 9, 2)) - 18 * Math.exp(-Math.pow((u - 0.7) * 14, 2)) + Math.random() * 2; else v = 32 + Math.sin(u * 30 + t * 0.004) * 14 * Math.exp(-u * 1.5); px ? sg.lineTo(px, v) : sg.moveTo(px, v); }
        sg.stroke(); s.sm.material.map.needsUpdate = true; }); });
    // cable runs from chamber feedthroughs to the rack
    for (const dx of [-0.12, 0.0, 0.12]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.25 + dx, 1.5, 0), new THREE.Vector3(-0.2 + dx, 1.35, -0.45), new THREE.Vector3(0.1 + dx, 1.05, -0.62)]); add(g, new THREE.TubeGeometry(c, 16, 0.012, 6), dark); }
    // label on the front of the pedestal
    plane(rigLabelCv(), 2.2, 0.43, x, fy + 0.66, z + 1.31, 0);
  }

  /* ---------------- lecterns ---------------- */
  function lectern(x, z, ry, tb, i) {
    const g = new THREE.Group(); g.position.set(x, fy, z); g.rotation.y = ry * Math.PI / 180; root.add(g);
    const navy = std({ color: 0x0e1c38, roughness: 0.35, metalness: 0.15 });
    add(g, new THREE.BoxGeometry(0.9, 0.06, 0.6), M.granite, 0, 0.03, 0);
    add(g, new THREE.BoxGeometry(0.5, 0.95, 0.36), navy, 0, 0.53, 0);
    add(g, new THREE.BoxGeometry(0.56, 0.04, 0.42), M.gold, 0, 1.0, 0);
    const top = add(g, new THREE.BoxGeometry(0.86, 0.05, 0.6), navy, 0, 1.08, 0.02); top.rotation.x = -0.42;
    L.walls.push({ x0: x - 0.45, x1: x + 0.45, z0: z - 0.35, z1: z + 0.35, y0: fy, y1: fy + 1.1 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.49), new THREE.MeshBasicMaterial({ map: tex(lecternCv(tb, i)), toneMapped: false })); p.position.set(0, 1.12, 0.05); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.PI; top.add(p); p.position.set(0, 0.03, 0);
    // world-space click target above the lectern top
    const a = ry * Math.PI / 180; hit(0.95, 0.8, x + Math.sin(a) * 0.05, fy + 1.2, z + Math.cos(a) * 0.05, ry, () => { show(i === 2 ? 2 : i); hud(tb.title + ' - see the briefing board on the north wall'); });
  }

  /* ---------------- build ---------------- */
  function build(rootIn) {
    if (built) return; built = true;
    L = W3D.lib; M = W3D.M; root = rootIn; y0 = L.HQ.y; fy = y0 + 0.3;
    const HR = 8, w = X1 - X0, d = ZS - ZN, stone = M.stone;
    // shell
    L.box(w - 2, 0.3, d - 2, CX, y0, CZ, M.granite, { floor: true, collide: false, T: 4 });
    L.box(1, HR, d, X0 + 0.5, y0, CZ, stone, { T: 4 }); L.box(1, HR, d, X1 - 0.5, y0, CZ, stone, { T: 4 });
    // north wall with an outside doorway (x 932.6-936.4) to the lawn toward the Rocket Pad
    L.box(8.6, HR, 1, 928.3, y0, ZN + 0.5, M.relief, { T: 6 }); L.box(8.6, HR, 1, 940.7, y0, ZN + 0.5, M.relief, { T: 6 });
    L.box(3.8, HR - 3.8, 1, CX, y0 + 3.8, ZN + 0.5, M.relief, { collide: false, T: 6 });
    L.box(w + 1, 0.6, d + 1, CX, y0 + HR, CZ, stone, { collide: false }); L.box(w + 2, 0.5, d + 2, CX, y0 + HR + 0.6, CZ, stone, { collide: false });
    // linings + ceiling
    const linMat = std({ color: 0x14264a, roughness: 0.85 });
    const lin = (W, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, HR - 0.3), linMat); p.position.set(x, fy + (HR - 0.3) / 2, z); p.rotation.y = ry; p.receiveShadow = true; root.add(p); };
    lin(d - 2, X0 + 1.01, CZ, Math.PI / 2); lin(d - 2, X1 - 1.01, CZ, -Math.PI / 2); lin(w - 2, CX, ZN + 1.01, 0); lin(6.6 - 1, X0 + 1 + 2.8, ZS - 0.01, Math.PI); lin(w - 2 - 9.6, X1 - 1 - (w - 2 - 9.6) / 2, ZS - 0.01, Math.PI);   // south lining split around the doorway
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, d - 2), new THREE.MeshBasicMaterial({ color: 0xd9d2c0, toneMapped: false })); ce.rotation.x = Math.PI / 2; ce.position.set(CX, fy + HR - 0.4, CZ); root.add(ce);
    const pl = new THREE.PointLight(0xffe2b8, 1.1, 30); pl.position.set(CX, fy + 6.5, CZ); root.add(pl);
    // gold / red / white trim band around the walls
    const band = (W, x, z, ry, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.12), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); m.position.set(x, fy + 4.3, z); m.rotation.y = ry; root.add(m); };
    band(d - 2, X0 + 1.02, CZ, Math.PI / 2, 0xd4af37); band(d - 2, X1 - 1.02, CZ, -Math.PI / 2, 0xd4af37);

    // title over the south doorway (seen when entering from the Propulsion hall) and on the north wall
    plane(titleCv('UNLAB', 'Fluctuation Flow Propulsion - UnLAB Inc. & UnLAB LLC'), 7, 1.75, CX, fy + 6.2, ZS - 0.03, Math.PI);
    plane(titleCv('UNLAB', 'Fluctuation Flow Propulsion'), 6.4, 1.6, CX, fy + 6.3, ZN + 1.03, 0);
    // signs: inside the Propulsion hall above the new doorway, and outside above the wing's north door
    plane(signCv('UNLAB wing', 'Fluctuation Flow Propulsion  ->'), 2.9, 0.62, DX, fy + 4.6, ZS + 1.02, 0);
    plane(signCv('UNLAB wing', 'Fluctuation Flow Propulsion'), 4.2, 0.8, CX, fy + 4.6, ZN - 0.02, Math.PI);

    // centrepiece
    rig(CX, CZ - 0.6);

    // briefing board on the north wall, west and east of the outside door -> one wide board above the door, and side boards
    board = plane(boardCv(), 8.4, 4.7, CX, fy + 3.0, ZN + 1.03, 0);
    // tab buttons under the board (on the wall, above the door lintel is 3.8 -> buttons sit at 0.95 beside the door)
    const labels = ['Two Entities', 'The Tech', 'Connection', 'Plan Pillars', 'Next pillar'];
    labels.forEach((lb, i) => {
      const side = i < 3 ? -1 : 1, k = i < 3 ? i : i - 3; const x = CX + side * (2.6 + k * 1.55), y = fy + 1.75;
      const m = plane(btnCv(lb, i === 0), 1.4, 0.44, x, y, ZN + 1.04, 0, false); tabBtns.push({ mesh: m, label: lb });
      hit(1.45, 0.5, x, y, ZN + 1.08, 0, () => { if (i < 4) show(i); else { if (state.tab !== 3) show(3, 0); else show(3, (state.pillar + 1) % 4); } }, m);
    });
    refresh();

    // three lecterns in front of the rig, facing the entrance from the Propulsion hall
    lectern(CX - 3.6, CZ + 3.6, 180, TABS[0], 0);
    lectern(CX, CZ + 4.4, 180, TABS[1], 1);
    lectern(CX + 3.6, CZ + 3.6, 180, TABS[2], 2);
    // side wall notes
    const note = (h, lines, tag) => { const W = 1024, H = 512, c = L.canvas(W, H), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, NAVY0); gr.addColorStop(1, NAVY1); g.fillStyle = gr; g.fillRect(0, 0, W, H); frame(g, W, H, '#d4af37');
      g.fillStyle = '#ffd700'; g.font = 'bold 50px Georgia, serif'; g.fillText(h, 50, 92); if (tag) { g.font = 'bold 22px system-ui, sans-serif'; const tw = g.measureText(tag).width + 26; g.fillStyle = '#1f3f70'; g.fillRect(W - 44 - tw, 52, tw, 34); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(tag, W - 57, 76); g.textAlign = 'left'; }
      let y = 150; lines.forEach(([a, b]) => { g.fillStyle = '#ffd700'; g.font = 'bold 32px Georgia, serif'; g.fillText(a, 50, y); y += 40; g.fillStyle = '#f3e6c0'; g.font = '29px Georgia, serif'; wrap(g, b, W - 100).forEach(s => { g.fillText(s, 50, y); y += 36; }); y += 14; }); return c; };
    plane(note('UnLAB Inc. and UnLAB LLC', [['UnLAB Inc. - 501(c)(3)', 'Non-profit for research collaboration, the MIT IAP Advanced Propulsion & Energy sessions, and outreach.'], ['UnLAB LLC - for-profit', 'Fluctuation Flow Propulsion with asymmetric RTDs. NSF SBIR Phase I; collaborating with Sandia and UCLA.'], ['Firewall', 'Research and outreach stay separate from for-profit IP and commercialization.']], 'STRUCTURE'), 4.2, 2.1, X0 + 1.03, fy + 2.3, CZ - 1.5, Math.PI / 2);
    plane(note('From MIT IAP to a working plan', [['MIT IAP', 'The founder of this world attended all four MIT IAP Advanced Propulsion & Energy sessions hosted by Charles Chase / UnLAB.'], ['Finance side', 'Charles Chase is looking for someone to handle the finance side.'], ['Plan', 'Finance support, RTD technical milestones, funding paths (SBIR Phase II, grants, investment), entity separation.']], 'CONNECTION'), 4.2, 2.1, X1 - 1.03, fy + 2.3, CZ - 1.5, -Math.PI / 2);
    W3D.unlab = { show, state, built: true };
  }
  (function waitRoot() { if (W3D.root && W3D.lib && W3D.M && document.querySelector('a-scene')) { try { build(W3D.root); } catch (e) { console.warn('unlab wing failed', e); } return; } setTimeout(waitRoot, 250); })();

  W3D.tickUnlab = null;
  (function tick() { requestAnimationFrame(tick); if (!anim.length) return; const cam = document.querySelector('[camera]'); if (cam) { const p = cam.object3D.getWorldPosition(new THREE.Vector3()); if (Math.hypot(p.x - CX, p.z - CZ) > 60) return; } const t = performance.now(); for (const f of anim) f(t); })();

  /* spots: inside the wing just inside the Propulsion-hall doorway, facing north toward the rig and board */
  const addSpots = () => { if (!W3D.spots) return setTimeout(addSpots, 50);
    const go = () => { W3D.teleportTo(CX, fy !== undefined ? fy : 34.3, -431.6, 0); hud('UnLAB wing - Fluctuation Flow Propulsion. Click a lectern or the gold buttons to read the briefing.'); };
    for (const k of ['unlab', 'unlab-wing', 'un-lab', 'fluctuation-flow', 'charles-chase']) if (!W3D.spots[k]) W3D.spots[k] = go; };
  addSpots();
})();
