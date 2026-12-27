/* Raynham - Open Cambridge & Cambridge / MIT city-data bay (Dec 26 2026). Additive module.
   A new "Open Cambridge - Cambridge & MIT" bay on the lawn west of the UnLAB wing (UnLAB wing: x 923.5-945.5, z -429.25..-449.25),
   outer faces x 901-923, z -429.5..-449.5. Its north door (x 910.1-913.9) opens on the lawn strip between the wing and the
   Rocket Pad terrace (z -449.5..-455), so you walk out of the UnLAB wing's north door and west along the lawn into this bay.
   No existing wall is cut.
   Contents: layered scale model of a real Cambridge block (Open Cambridge sample block, Berkshire Street cell 7,3: City of Cambridge
   GIS buildings, lots, roads, sidewalks, trees, lights; street-atlas water / storm / sewer / poles) with toggle buttons
   Buildings / Streets / Trees & lights / Utilities / Lots / 1916 map / 2026 aerial; Open Cambridge plaque (Burhan Azeem);
   MIT IAP & UnLAB tie-in plaque; Walker Memorial - MIT - Cambridge then & now board (1916 Bromley atlas vs 2026 aerial, slider);
   portal board with links to Open Cambridge (kept inside VR: in a headset the link is offered when you leave VR).
   Also: an Open Cambridge lectern on the lawn in front of Walker Memorial (MIT Building 50), placed in Walker's own rotated frame.
   Spots: ?spot=cambridge (aliases opencambridge, open-cambridge, cambridge-bay, cambridge-mit), ?spot=walker-cambridge.
   Public, informational. Open Cambridge code is MIT-licensed; City of Cambridge GIS data is PDDL 1.0. Not an official or endorsed exhibit. */
(function () {
  'use strict';
  if (window.__fpOpenCambridge) return; window.__fpOpenCambridge = 1;
  const W3D = window.W3D = window.W3D || {};
  const hud = t => { try { if (W3D.toast) W3D.toast(t, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(t); } catch (e) {} };
  const BASE = '/raynham/vr/w3d/opencambridge/';
  const OC = 'https://burhanazeem.github.io/open-cambridge/';
  const LINKS = [
    { label: 'Open Cambridge home', url: OC },
    { label: 'Walk: MIT / Stata', url: OC + 'walk.html#place=mit' },
    { label: 'Memorial Drive ride', url: OC + 'memorial.html' },
    { label: 'Central Sq 1916 vs today', url: OC + 'journey/central/?split=50' },
    { label: 'MIT campus view', url: OC + 'campus/?site=mit' },
    { label: 'GitHub source (MIT license)', url: 'https://github.com/burhanazeem/open-cambridge' }
  ];
  const NAVY0 = '#0a1730', NAVY1 = '#14264a', GOLD = '#d4af37', RED = '#b22234';

  /* ---------------- room ---------------- */
  const X0 = 901, X1 = 923, ZS = -429.5, ZN = -449.5;   // outer faces; walls 1 m thick
  const CX = (X0 + X1) / 2, CZ = (ZS + ZN) / 2;          // 912, -439.5
  const DOOR0 = 910.1, DOOR1 = 913.9;
  let L, M, root, y0, fy, built = false;

  const std = o => { const m = new THREE.MeshStandardMaterial(o); if (W3D.env) { m.envMap = W3D.env; m.envMapIntensity = 0.7; } return m; };
  const tex = c => { const t = L.tex(c); t.anisotropy = 8; return t; };
  function wrap(g, text, maxW) { const out = []; String(text).split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); }); return out; }
  function frame(g, W, H, col, lw) { g.strokeStyle = col; g.lineWidth = lw || 10; g.strokeRect(8, 8, W - 16, H - 16); g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48); }
  function plane(cv, w, h, x, y, z, ry, framed, parent) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: typeof cv === 'object' && cv.isTexture ? cv : tex(cv), toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; (parent || root).add(m);
    if (framed !== false) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.05), M.gold); f.position.set(x, y, z); f.rotation.y = ry || 0; f.translateZ(-0.03); (parent || root).add(f); }
    return m;
  }
  function hit(w, h, x, y, z, ry, fn, parent) {
    const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', w); e.setAttribute('height', h);
    e.setAttribute('position', x + ' ' + y + ' ' + z); e.setAttribute('rotation', '0 ' + (ry || 0) + ' 0');
    e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
    e.addEventListener('click', ev => { try { ev.stopPropagation && ev.stopPropagation(); } catch (x) {} fn(); });
    if (parent) parent.attach ? parent.attach(e.object3D) : parent.add(e.object3D);
    document.querySelector('a-scene').appendChild(e); return e;
  }

  /* ---------------- canvases ---------------- */
  function bg(g, W, H) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, NAVY0); gr.addColorStop(1, NAVY1); g.fillStyle = gr; g.fillRect(0, 0, W, H); frame(g, W, H, GOLD);
    g.fillStyle = RED; g.fillRect(26, H - 40, W - 52, 5); g.fillStyle = '#ffffff'; g.fillRect(26, H - 34, W - 52, 4); }
  function titleCv(t, sub) { const W = 1024, H = 256, c = L.canvas(W, H), g = c.getContext('2d'); bg(g, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 84px Georgia, serif'; g.fillText(t, W / 2, 118);
    g.fillStyle = '#f3e6c0'; g.font = '38px Georgia, serif'; g.fillText(sub, W / 2, 182); return c; }
  function signCv(t, sub) { const W = 1024, H = 192, c = L.canvas(W, H), g = c.getContext('2d'); g.fillStyle = NAVY0; g.fillRect(0, 0, W, H); frame(g, W, H, GOLD, 8);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 70px Georgia, serif'; g.fillText(t, W / 2, 86);
    g.fillStyle = '#f3e6c0'; g.font = '36px Georgia, serif'; g.fillText(sub, W / 2, 150); return c; }
  function noteCv(h, tag, lines, foot) { const W = 1024, H = 768, c = L.canvas(W, H), g = c.getContext('2d'); bg(g, W, H);
    g.fillStyle = '#ffd700'; g.font = 'bold 54px Georgia, serif'; g.fillText(h, 50, 96);
    if (tag) { g.font = 'bold 22px system-ui, sans-serif'; const tw = g.measureText(tag).width + 26; g.fillStyle = '#1f3f70'; g.fillRect(W - 44 - tw, 52, tw, 34); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(tag, W - 57, 77); g.textAlign = 'left'; }
    let y = 160; lines.forEach(([a, b]) => { if (a) { g.fillStyle = '#ffd700'; g.font = 'bold 32px Georgia, serif'; g.fillText(a, 50, y); y += 40; } g.fillStyle = '#f3e6c0'; g.font = '29px Georgia, serif'; wrap(g, b, W - 100).forEach(s => { g.fillText(s, 50, y); y += 36; }); y += 14; });
    if (foot) { g.fillStyle = '#b9a874'; g.font = 'italic 22px Georgia, serif'; g.fillText(foot, 50, H - 52); }
    return c; }
  function btnCv(label, on) { const W = 256, H = 80, c = L.canvas(W, H), g = c.getContext('2d'); g.fillStyle = on ? GOLD : NAVY1; g.fillRect(0, 0, W, H); g.strokeStyle = on ? '#fff4c2' : GOLD; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    g.fillStyle = on ? '#0a1730' : '#f3e6c0'; g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 30; while (g.measureText(label).width > W - 20 && fs > 14) { fs -= 2; g.font = 'bold ' + fs + 'px system-ui, sans-serif'; } g.fillText(label, W / 2, H / 2 + 1); return c; }
  function setBtn(b, on) { const o = b.mesh.material.map; b.mesh.material.map = tex(btnCv(b.label, on)); b.mesh.material.needsUpdate = true; if (o) o.dispose(); }

  /* ---------------- external links: never kick a VR user out ---------------- */
  const inXR = () => { const s = document.querySelector('a-scene'); return !!(s && s.renderer && s.renderer.xr && s.renderer.xr.isPresenting); };
  let pendingLink = null, bannerEl = null;
  function banner(url, label) { if (bannerEl) bannerEl.remove(); bannerEl = document.createElement('div'); bannerEl.id = 'oc-link-banner';
    bannerEl.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:99999;background:#0a1730;color:#f3e6c0;border:2px solid #d4af37;border-radius:10px;padding:10px 14px;font:15px system-ui,sans-serif;max-width:92vw;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open ' + label + ' ↗'; a.style.cssText = 'color:#ffd700;font-weight:bold;margin-right:12px';
    const x = document.createElement('button'); x.textContent = 'Close'; x.style.cssText = 'background:#14264a;color:#f3e6c0;border:1px solid #d4af37;border-radius:6px;padding:3px 8px'; x.onclick = () => { bannerEl.remove(); bannerEl = null; };
    bannerEl.appendChild(a); bannerEl.appendChild(x); document.body.appendChild(bannerEl); }
  function openLink(l) { if (inXR()) { pendingLink = l; hud('Saved "' + l.label + '" - it opens when you leave VR. You stay in VR.'); return; }
    let w = null; try { w = window.open(l.url, '_blank', 'noopener'); } catch (e) {} if (!w) banner(l.url, l.label); else hud('Opening ' + l.label + ' in a new tab.'); }
  (function hookExit() { const s = document.querySelector('a-scene'); if (!s) return setTimeout(hookExit, 500); s.addEventListener('exit-vr', () => { if (pendingLink) { banner(pendingLink.url, pendingLink.label); pendingLink = null; } }); })();

  /* ---------------- layered city model ---------------- */
  const layers = {}; const layerBtns = []; const state = { buildings: true, streets: true, trees: true, utilities: false, lots: false, y1916: false, aerial: false, split: 0.5 };
  const TABLE = { x: CX, z: CZ + 0.6, size: 6.4, top: 0.95 };   // model table
  const S = TABLE.size / 256;                                    // 256 m tile -> table
  function flatTris(tris, color, y, opacity) { const pos = new Float32Array(tris.length * 9); let k = 0;
    for (const t of tris) { pos[k++] = t[0]; pos[k++] = y; pos[k++] = t[1]; pos[k++] = t[2]; pos[k++] = y; pos[k++] = t[3]; pos[k++] = t[4]; pos[k++] = y; pos[k++] = t[5]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity })); }
  function linesOf(list, color, y) { const pts = []; for (const ln of list) { for (let i = 0; i + 1 < ln.length; i++) { pts.push(ln[i][0], y, ln[i][1], ln[i + 1][0], y, ln[i + 1][1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, linewidth: 2 })); }
  function outlineOf(rings, color, y) { return linesOf(rings.map(r => r.concat([r[0]])), color, y); }
  function loadTex(file, cb) { new THREE.TextureLoader().load(BASE + file, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cb(t); }, undefined, () => {}); }

  function buildModel(D) {
    const grp = new THREE.Group(); grp.position.set(TABLE.x, fy, TABLE.z); root.add(grp);
    // table: navy base, gold lip, granite top
    const base = new THREE.Mesh(new THREE.BoxGeometry(TABLE.size + 0.5, TABLE.top - 0.08, TABLE.size + 0.5), std({ color: 0x3a3128, roughness: 0.7 })); base.position.y = (TABLE.top - 0.08) / 2; grp.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(TABLE.size + 0.7, 0.08, TABLE.size + 0.7), M.granite); top.position.y = TABLE.top - 0.04; grp.add(top);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(TABLE.size + 0.74, 0.03, TABLE.size + 0.74), M.gold); lip.position.y = TABLE.top - 0.085; grp.add(lip);
    L.walls.push({ x0: TABLE.x - TABLE.size / 2 - 0.4, x1: TABLE.x + TABLE.size / 2 + 0.4, z0: TABLE.z - TABLE.size / 2 - 0.4, z1: TABLE.z + TABLE.size / 2 + 0.4, y0: fy, y1: fy + TABLE.top });
    const mdl = new THREE.Group(); mdl.scale.setScalar(S); mdl.position.y = TABLE.top + 0.002; grp.add(mdl);
    const clip = 128;
    // ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(256, 256), std({ color: 0x6f7d55, roughness: 1 })); ground.rotation.x = -Math.PI / 2; mdl.add(ground);
    layers.ground = ground;
    // 2026 aerial and 1916 Bromley atlas, same 256 m extent
    loadTex('berkshire-2026.webp', t => { const m = new THREE.Mesh(new THREE.PlaneGeometry(256, 256), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = state.aerial; mdl.add(m); layers.aerial = m; });
    loadTex('berkshire-1916.webp', t => { const m = new THREE.Mesh(new THREE.PlaneGeometry(256, 256), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, opacity: 0.92 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.visible = state.y1916; mdl.add(m); layers.y1916 = m; });
    // lots
    layers.lots = outlineOf(D.lots, 0xd4af37, 0.12); layers.lots.visible = state.lots; mdl.add(layers.lots);
    // streets: roads, sidewalks, paths, drives, parking, markings
    const st = new THREE.Group();
    st.add(flatTris(D.parking || [], 0x4d5560, 0.10)); st.add(flatTris(D.roads || [], 0x2b2f36, 0.14)); st.add(flatTris(D.drives || [], 0x555b63, 0.16));
    st.add(flatTris(D.walks || [], 0xb9b2a4, 0.18)); st.add(flatTris(D.footpaths || [], 0xa9a294, 0.18)); st.add(flatTris(D.markings || [], 0xf1ead2, 0.22));
    st.visible = state.streets; layers.streets = st; mdl.add(st);
    // buildings: extruded footprints, warm brick / limestone tones
    const bg2 = new THREE.Group(); const wallM = std({ color: 0x9c5a44, roughness: 0.85 }), outM = std({ color: 0x8a8175, roughness: 0.9 }), roofM = std({ color: 0x5d5f66, roughness: 0.8 });
    for (const b of D.buildings) { const sh = new THREE.Shape(); b.p.forEach((p, i) => { if (i === 0) sh.moveTo(p[0], -p[1]); else sh.lineTo(p[0], -p[1]); }); sh.closePath();
      const h = Math.max(2, b.h || 3); const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, [roofM, b.o ? outM : wallM]); m.castShadow = false; bg2.add(m); }
    bg2.visible = state.buildings; layers.buildings = bg2; mdl.add(bg2);
    // trees and street lights
    const tg = new THREE.Group();
    const crown = new THREE.InstancedMesh(new THREE.SphereGeometry(3.2, 8, 6), std({ color: 0x3f6b2e, roughness: 0.95 }), D.trees.length);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), std({ color: 0x5a3d28, roughness: 1 }), D.trees.length);
    const m4 = new THREE.Matrix4(); D.trees.forEach((p, i) => { m4.makeTranslation(p[0], 5.2, p[1]); crown.setMatrixAt(i, m4); m4.makeTranslation(p[0], 1.5, p[1]); trunk.setMatrixAt(i, m4); });
    tg.add(crown); tg.add(trunk);
    const lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.22, 7, 6), std({ color: 0x22262b, metalness: 0.6, roughness: 0.4 }), D.lights.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), D.lights.length);
    D.lights.forEach((p, i) => { m4.makeTranslation(p[0], 3.5, p[1]); lamps.setMatrixAt(i, m4); m4.makeTranslation(p[0], 7.2, p[1]); heads.setMatrixAt(i, m4); });
    tg.add(lamps); tg.add(heads); tg.visible = state.trees; layers.trees = tg; mdl.add(tg);
    // utilities: water (blue), storm (green), sewer/combined (brown), hydrants, manholes, poles + overhead
    const ug = new THREE.Group(); const U = D.utilities || {};
    const inb = pts => pts;
    ug.add(linesOf(U.water || [], 0x2f8fff, 0.45)); ug.add(linesOf(U.storm || [], 0x35c46a, 0.42)); ug.add(linesOf(U.sewer || [], 0xc07a3a, 0.40)); ug.add(linesOf(U.combined || [], 0xb05ad0, 0.40));
    const pts = (arr, color, r, y) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color }), Math.max(1, arr.length)); arr.forEach((p, i) => { m4.makeTranslation(p[0], y, p[1]); im.setMatrixAt(i, m4); }); if (!arr.length) im.count = 0; return im; };
    ug.add(pts(U.hydrant || [], 0xd42a2a, 1.1, 0.8)); ug.add(pts(U.manhole || [], 0xdddddd, 0.9, 0.5)); ug.add(pts(U.inlet || [], 0x88c8ff, 0.8, 0.5));
    const poles = U.poles || []; const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 10, 6), std({ color: 0x6b5136, roughness: 1 }), Math.max(1, poles.length));
    poles.forEach((p, i) => { m4.makeTranslation(p[0], 5, p[1]); pm.setMatrixAt(i, m4); }); if (!poles.length) pm.count = 0; ug.add(pm);
    ug.visible = state.utilities; layers.utilities = ug; mdl.add(ug);
    // north arrow + scale bar on the table edge
    const nc = L.canvas(256, 128), ng = nc.getContext('2d'); ng.fillStyle = NAVY0; ng.fillRect(0, 0, 256, 128); ng.strokeStyle = GOLD; ng.lineWidth = 4; ng.strokeRect(2, 2, 252, 124);
    ng.fillStyle = '#ffd700'; ng.font = 'bold 44px Georgia, serif'; ng.textAlign = 'center'; ng.fillText('N ↑', 64, 80); ng.fillStyle = '#f3e6c0'; ng.font = '26px system-ui, sans-serif'; ng.fillText('50 m', 180, 60); ng.fillRect(130, 72, 100, 6);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: tex(nc), toneMapped: false })); nm.rotation.x = -Math.PI / 2; nm.position.set(TABLE.size / 2 - 0.55, TABLE.top + 0.01, TABLE.size / 2 + 0.0); grp.add(nm);
    W3D.openCambridge.model = { layers, state, group: grp };
  }
  function applyLayers() { for (const k of ['buildings', 'streets', 'trees', 'utilities', 'lots', 'y1916', 'aerial']) if (layers[k]) layers[k].visible = !!state[k];
    // the 1916 sheet hides today's buildings so the old blocks read clearly; streets stay as a faint guide
    if (layers.buildings) layers.buildings.visible = state.buildings && !state.y1916;
    if (layers.aerial) layers.aerial.visible = state.aerial && !state.y1916;
    layerBtns.forEach(b => setBtn(b, !!state[b.key])); }
  function toggle(k) { state[k] = !state[k]; if (k === 'y1916' && state.y1916) state.aerial = false; if (k === 'aerial' && state.aerial) state.y1916 = false; applyLayers();
    const names = { buildings: 'Buildings', streets: 'Streets & sidewalks', trees: 'Trees & street lights', utilities: 'Utilities (water, storm, sewer, poles)', lots: 'Parcel lots', y1916: '1916 Bromley atlas', aerial: '2026 aerial photo' };
    hud(names[k] + (state[k] ? ' on' : ' off')); }

  /* ---------------- then & now board (Walker / MIT) ---------------- */
  const tn = { mix: 0.5, canvas: null, ctx: null, tex: null, a: null, b: null, mesh: null };
  function drawTN() { if (!tn.ctx || !tn.a || !tn.b) return; const g = tn.ctx, W = tn.canvas.width, H = tn.canvas.height; const top = 96, bot = H - 70, ih = bot - top;
    g.fillStyle = NAVY0; g.fillRect(0, 0, W, H); frame(g, W, H, GOLD);
    g.drawImage(tn.b, 0, 0, tn.b.width, tn.b.height, 24, top, W - 48, ih);
    const cut = 24 + (W - 48) * tn.mix; g.save(); g.beginPath(); g.rect(24, top, cut - 24, ih); g.clip(); g.drawImage(tn.a, 0, 0, tn.a.width, tn.a.height, 24, top, W - 48, ih); g.restore();
    g.fillStyle = '#ffd700'; g.fillRect(cut - 3, top, 6, ih);
    g.textAlign = 'center'; g.fillStyle = '#ffd700'; g.font = 'bold 46px Georgia, serif'; g.fillText('Walker Memorial & MIT on Memorial Drive - then & now', W / 2, 64);
    g.font = 'bold 30px system-ui, sans-serif'; g.fillStyle = '#fff4c2'; g.textAlign = 'left'; g.fillText('1916 Bromley atlas', 40, bot + 44); g.textAlign = 'right'; g.fillText('2026 aerial photo', W - 40, bot + 44);
    g.textAlign = 'center'; g.fillStyle = '#b9a874'; g.font = 'italic 22px Georgia, serif'; g.fillText('Cambridge GIS map services (PDDL 1.0), as used by Open Cambridge "Then & now"', W / 2, H - 8);
    if (tn.tex) tn.tex.needsUpdate = true; }
  function buildTN(w, h, x, y, z, ry, parent) { const c = L.canvas(1536, 960); tn.canvas = c; tn.ctx = c.getContext('2d'); tn.tex = new THREE.CanvasTexture(c); tn.tex.colorSpace = THREE.SRGBColorSpace;
    const m = plane(tn.tex, w, h, x, y, z, ry, true, parent); tn.mesh = m;
    const ld = new THREE.TextureLoader(); let n = 0; const done = () => { if (++n === 2) drawTN(); };
    ld.load(BASE + 'walker-1916.webp', t => { tn.a = t.image; done(); }); ld.load(BASE + 'walker-2026.webp', t => { tn.b = t.image; done(); });
    return m; }
  function setMix(v) { tn.mix = Math.max(0, Math.min(1, v)); drawTN(); }

  /* ---------------- build bay ---------------- */
  function build(rootIn) {
    if (built) return; built = true;
    L = W3D.lib; M = W3D.M; root = rootIn; y0 = L.HQ.y; fy = y0 + 0.3;
    const HR = 8, w = X1 - X0, d = ZS - ZN, stone = M.stone;
    L.box(w - 2, 0.3, d - 2, CX, y0, CZ, M.granite, { floor: true, collide: false, T: 4 });
    L.box(1, HR, d, X0 + 0.5, y0, CZ, stone, { T: 4 }); L.box(1, HR, d, X1 - 0.5, y0, CZ, stone, { T: 4 });
    L.box(w, HR, 1, CX, y0, ZS - 0.5, M.relief, { T: 6 });
    // north wall with outside doorway
    const lw = DOOR0 - X0, rw = X1 - DOOR1;
    L.box(lw, HR, 1, X0 + lw / 2, y0, ZN + 0.5, M.relief, { T: 6 }); L.box(rw, HR, 1, DOOR1 + rw / 2, y0, ZN + 0.5, M.relief, { T: 6 });
    L.box(DOOR1 - DOOR0, HR - 3.8, 1, (DOOR0 + DOOR1) / 2, y0 + 3.8, ZN + 0.5, M.relief, { collide: false, T: 6 });
    L.box(w + 1, 0.6, d + 1, CX, y0 + HR, CZ, stone, { collide: false }); L.box(w + 2, 0.5, d + 2, CX, y0 + HR + 0.6, CZ, stone, { collide: false });
    // linings + ceiling
    const linMat = std({ color: 0x14264a, roughness: 0.85 });
    const lin = (W, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, HR - 0.3), linMat); p.position.set(x, fy + (HR - 0.3) / 2, z); p.rotation.y = ry; p.receiveShadow = true; root.add(p); };
    lin(d - 2, X0 + 1.01, CZ, Math.PI / 2); lin(d - 2, X1 - 1.01, CZ, -Math.PI / 2); lin(w - 2, CX, ZS - 1.01, Math.PI);
    lin(DOOR0 - X0 - 1, (X0 + 1 + DOOR0) / 2, ZN + 1.01, 0); lin(X1 - 1 - DOOR1, (DOOR1 + X1 - 1) / 2, ZN + 1.01, 0);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, d - 2), new THREE.MeshBasicMaterial({ color: 0xd9d2c0, toneMapped: false })); ce.rotation.x = Math.PI / 2; ce.position.set(CX, fy + HR - 0.4, CZ); root.add(ce);
    const pl = new THREE.PointLight(0xffe2b8, 1.1, 30); pl.position.set(CX, fy + 6.5, CZ); root.add(pl);
    // gold / red / white trim band
    const band = (W, x, z, ry, col, yy) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.1), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); m.position.set(x, fy + yy, z); m.rotation.y = ry; root.add(m); };
    [[d - 2, X0 + 1.02, CZ, Math.PI / 2], [d - 2, X1 - 1.02, CZ, -Math.PI / 2], [w - 2, CX, ZS - 1.02, Math.PI]].forEach(([W, x, z, ry]) => { band(W, x, z, ry, 0xd4af37, 4.3); band(W, x, z, ry, 0xb22234, 4.16); band(W, x, z, ry, 0xffffff, 4.04); });
    // titles and signs
    plane(titleCv('OPEN CAMBRIDGE', 'Cambridge & MIT layered city data - Walker Memorial'), 8.5, 2.1, CX, fy + 6.0, ZS - 1.03, Math.PI);
    plane(signCv('OPEN CAMBRIDGE', 'Cambridge & MIT city data  ->'), 4.6, 0.86, (DOOR0 + DOOR1) / 2, fy + 4.6, ZN - 0.02, Math.PI);
    plane(signCv('OPEN CAMBRIDGE', 'Cambridge, MIT & Walker Memorial'), 4.6, 0.86, (DOOR0 + DOOR1) / 2, fy + 4.6, ZN + 1.03, 0);
    // lawn sign by the UnLAB wing's north door pointing west
    plane(signCv('<-  OPEN CAMBRIDGE', 'Cambridge & MIT city-data bay'), 3.6, 0.68, 929.6, fy + 2.3, -451.3, Math.PI);
    L.box(0.12, 2.0, 0.12, 928.2, fy, -451.3, M.gold, { collide: false }); L.box(0.12, 2.0, 0.12, 931.0, fy, -451.3, M.gold, { collide: false });

    // west wall: Open Cambridge plaque
    plane(noteCv('Open Cambridge', 'CAMBRIDGE, MA', [
      ['By Cambridge Vice Mayor Burhan Azeem', 'An open-source 3D model of Cambridge, block by block, "right down to the power lines".'],
      ['Layered city data', 'Buildings (City 3D models for 88% of 14,206 footprints), streets (91,030 pavement markings), 31,432 street trees, overhead wires, and under the street: 14,526 water-main records plus storm drains and sewers.'],
      ['Then & now', 'Slide the 1916 Bromley atlas over today\'s aerial photo; compare Central Square 110 years apart.'],
      ['Walk mode', 'Walk Central Square, Harvard Square, MIT and Mass Ave; change the date, time and season.'],
      ['Open data', 'City of Cambridge GIS (public domain, PDDL 1.0); code under the MIT license.']
    ], 'Independent volunteer project - not an official City exhibit.'), 5.2, 3.9, X0 + 1.03, fy + 3.3, CZ - 3.6, Math.PI / 2);
    // west wall: portal board
    plane(noteCv('Visit Open Cambridge', 'PORTAL', [
      ['', 'Pick a link below. On a phone or computer it opens in a new tab. In a VR headset the link is saved and offered when you leave VR, so you stay inside VR.']
    ]), 4.2, 3.15, X0 + 1.03, fy + 3.5, CZ + 3.4, Math.PI / 2);
    LINKS.forEach((l, i) => { const col = i % 2, row = Math.floor(i / 2); const z = CZ + 3.4 + (col ? 1.0 : -1.0); const y = fy + 2.75 - row * 0.62;
      const m = plane(btnCv(l.label, false), 1.85, 0.5, X0 + 1.06, y, z, Math.PI / 2, false); hit(1.85, 0.5, X0 + 1.1, y, z, 90, () => openLink(l)); });

    // south wall: MIT IAP & UnLAB tie-in
    plane(noteCv('MIT, UnLAB & Raynham', 'MIT IAP 2019', [
      ['MIT IAP connection', 'In January 2019 the founder of this world attended all four MIT IAP Advanced Propulsion & Energy sessions hosted by Charles Chase / UnLAB. The UnLAB wing is next door, through the Propulsion & Energy hall.'],
      ['Cambridge as a blueprint', 'Open Cambridge shows how a real city is built from layered public data: footprints and 3D models, streets, trees, utilities, transit and historic maps.'],
      ['For Raynham', 'The same method fits Raynham and Taunton (MassGIS building footprints, roads, orthophotos), and the planned cities on the world map: satellite ground, then streets, buildings, trees and utilities as layers you can switch.'],
      ['Walker Memorial', 'Open Cambridge models Walker Memorial (MIT Building 50) as a Memorial Drive landmark. See the then & now board on the east wall.']
    ]), 6.4, 4.8, CX - 4.6, fy + 3.4, ZS - 1.03, Math.PI);
    // south wall: how to use the model
    plane(noteCv('Layered block model', 'REAL CITY DATA', [
      ['', 'A real Cambridge block: Berkshire Street cell, 256 m square, from Open Cambridge\'s open sample (City of Cambridge GIS).'],
      ['', 'Use the buttons on the front of the table to switch layers: Buildings, Streets, Trees & lights, Utilities, Lots, the 1916 atlas and the 2026 aerial photo.']
    ]), 4.6, 3.45, CX + 5.4, fy + 3.2, ZS - 1.03, Math.PI);

    // east wall: Walker Memorial then & now
    buildTN(6.2, 3.9, X1 - 1.03, fy + 3.6, CZ - 2.2, -Math.PI / 2);
    [['1916', 0], ['Half', 0.5], ['2026', 1]].forEach(([lb, v], i) => { const z = CZ - 4.2 + i * 2.0; const m = plane(btnCv(lb, v === 0.5), 1.6, 0.46, X1 - 1.06, fy + 1.25, z, -Math.PI / 2, false); hit(1.6, 0.46, X1 - 1.1, fy + 1.25, z, -90, () => { setMix(v); hud('Then & now: ' + lb); }); });
    plane(noteCv('Walker Memorial - MIT - Cambridge', 'BUILDING 50', [
      ['', 'Walker Memorial (1916, William Welles Bosworth) stands on Memorial Drive by the Charles River. Open Cambridge draws it as an MIT landmark beside Killian Court and the Great Dome.'],
      ['', 'Buttons: go to Walker Memorial, MIT from above, or the UnLAB wing.']
    ]), 3.6, 2.7, X1 - 1.03, fy + 3.9, CZ + 4.6, -Math.PI / 2);
    [['Walker Memorial', 'walker'], ['MIT from above', 'bos-mit'], ['UnLAB wing', 'unlab']].forEach(([lb, sp], i) => { const y = fy + 2.55 - i * 0.6; plane(btnCv(lb, false), 2.2, 0.48, X1 - 1.06, y, CZ + 4.6, -Math.PI / 2, false);
      hit(2.2, 0.48, X1 - 1.1, y, CZ + 4.6, -90, () => goSpot(sp)); });

    // model + layer buttons on the south edge of the table
    const KEYS = [['buildings', 'Buildings'], ['streets', 'Streets'], ['trees', 'Trees & lights'], ['utilities', 'Utilities'], ['lots', 'Lots'], ['y1916', '1916 map'], ['aerial', '2026 aerial']];
    KEYS.forEach(([k, lb], i) => { const x = TABLE.x - 3.15 + i * 1.05; const z = TABLE.z + TABLE.size / 2 + 0.36;
      const m = plane(btnCv(lb, !!state[k]), 0.98, 0.32, x, fy + TABLE.top + 0.2, z, 0, false); m.rotation.x = -0.5; layerBtns.push({ mesh: m, label: lb, key: k });
      hit(0.98, 0.4, x, fy + TABLE.top + 0.2, z + 0.03, 0, () => toggle(k)); });
    fetch(BASE + 'cambridge-block.json').then(r => r.json()).then(D => { buildModel(D); applyLayers(); }).catch(e => console.warn('open cambridge block data failed', e));
    W3D.openCambridge.built = true;
  }
  function goSpot(sp) { const f = W3D.spots && W3D.spots[sp]; if (typeof f === 'function') { f(); return; } if (sp === 'unlab') hud('The UnLAB wing is next door: leave by the north door and walk east.'); }

  /* ---------------- Walker Memorial lectern ---------------- */
  let walkerDone = false;
  function buildWalker() {
    if (walkerDone) return; const WK = W3D.walker; if (!WK || !WK.P || !WK.P.ok || !WK.toW || !root) return;
    walkerDone = true;
    const gy = WK.P.y;
    // free-standing kiosk on the lawn east of the front steps (local +x = east along the facade, +z = toward Memorial Drive)
    const KL = [27.5, 41.0]; const kw = WK.toW(KL[0], KL[1]);
    const tgt = WK.toW(0, 50);                                   // faces visitors on the front walk / sidewalk
    const ry = Math.atan2(tgt[0] - kw[0], tgt[1] - kw[1]);
    const kiosk = new THREE.Group(); kiosk.name = 'walker-open-cambridge'; kiosk.position.set(kw[0], gy, kw[1]); kiosk.rotation.y = ry; root.add(kiosk);
    const post = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), M.gold); m.position.set(x, 0.62, -0.08); kiosk.add(m); };
    post(-2.1); post(2.1);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 0.5), M.granite); foot.position.set(0, 0.09, -0.08); kiosk.add(foot);
    buildTN(4.4, 2.75, 0, 2.75, 0.0, 0, kiosk);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.62), new THREE.MeshBasicMaterial({ map: tex(signCv('OPEN CAMBRIDGE', 'Cambridge, MIT & Walker Memorial - then & now')), toneMapped: false }));
    head.position.set(0, 4.5, 0.0); kiosk.add(head);
    const headB = head.clone(); headB.rotation.y = Math.PI; headB.position.z = -0.02; kiosk.add(headB);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.75), new THREE.MeshBasicMaterial({ map: tex(noteCv('Walker Memorial in Cambridge', 'MIT BUILDING 50', [
      ['', 'Walker Memorial (1916) stands on Memorial Drive beside the Charles River, part of the MIT campus that Open Cambridge maps in 3D.'],
      ['', 'Open Cambridge draws Walker Memorial as a Memorial Drive landmark next to Killian Court and the Great Dome, and its Memorial Drive ride passes the riverfront.'],
      ['', 'Search "Open Cambridge" or "Cambridge" in Raynham to visit the Cambridge city-data bay beside the UnLAB wing.']
    ])), toneMapped: false }));
    back.rotation.y = Math.PI; back.position.set(0, 2.75, -0.04); kiosk.add(back);
    L.walls.push({ x0: kw[0] - 2.3, x1: kw[0] + 2.3, z0: kw[1] - 2.3, z1: kw[1] + 2.3, y0: gy, y1: gy + 1.2 });
    const bb = [['1916', () => setMix(0)], ['Half', () => setMix(0.5)], ['2026', () => setMix(1)], ['Cambridge bay', () => goSpot('cambridge')], ['Memorial Dr ride ↗', () => openLink(LINKS[2])], ['Walk MIT ↗', () => openLink(LINKS[1])]];
    bb.forEach(([lb, fn], i) => { const x = -1.85 + i * 0.74; plane(btnCv(lb, false), 0.7, 0.28, x, 1.12, 0.04, 0, false, kiosk);
      const e = document.createElement('a-plane'); e.setAttribute('class', 'btn'); e.setAttribute('width', 0.7); e.setAttribute('height', 0.3);
      e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false'); e.setAttribute('position', x + ' 1.12 0.06'); e.addEventListener('click', fn); kiosk.add(e); });
    W3D.openCambridge.walker = { kiosk: kw, ry };
  }

  W3D.openCambridge = { state, layers, toggle, setMix, openLink, links: LINKS, built: false, room: { X0, X1, ZS, ZN, CX, CZ } };
  (function waitRoot() { if (W3D.root && W3D.lib && W3D.M && document.querySelector('a-scene')) { try { build(W3D.root); } catch (e) { console.warn('open cambridge bay failed', e); } return; } setTimeout(waitRoot, 250); })();
  (function watchWalker() { try { buildWalker(); } catch (e) { console.warn('walker open cambridge failed', e); walkerDone = true; } if (!walkerDone) setTimeout(watchWalker, 1000); })();

  /* spots */
  const addSpots = () => { if (!W3D.spots) return setTimeout(addSpots, 50);
    const go = () => { W3D.teleportTo(CX, fy !== undefined ? fy : 34.3, ZN + 3.0, 180); hud('Open Cambridge - Cambridge & MIT city-data bay. Use the buttons on the model table to switch layers.'); };
    for (const k of ['cambridge', 'opencambridge', 'open-cambridge', 'cambridge-bay', 'cambridge-mit']) if (!W3D.spots[k]) W3D.spots[k] = go;
    if (!W3D.spots['walker-cambridge']) W3D.spots['walker-cambridge'] = () => { const WK = W3D.walker; const C = W3D.cities; if (!WK || !C) return;
      C.enter('boston'); C.load('boston').then(() => { const k = WK.toW(27.5, 41.0), w = WK.toW(24.5, 47.5); W3D.teleportTo(w[0], WK.P.y + 0.1, w[1], Math.atan2(-(k[0]-w[0]), -(k[1]-w[1])) * 180 / Math.PI); hud('Walker Memorial - Open Cambridge then & now kiosk (1916 atlas vs 2026 aerial).'); }); };
  };
  addSpots();
  (function urlSpot() { const m = /[?&]spot=([^&#]+)/.exec(location.search); if (!m) return; const k = decodeURIComponent(m[1]).toLowerCase();
    if (['cambridge', 'opencambridge', 'open-cambridge', 'cambridge-bay', 'cambridge-mit', 'walker-cambridge'].indexOf(k) < 0) return;
    let n = 0; const t = setInterval(() => { n++; if (window.W3D_READY && W3D.spots && W3D.spots[k]) { clearInterval(t); setTimeout(() => { try { W3D.spots[k](); } catch (e) {} }, 800); } else if (n > 240) clearInterval(t); }, 250); })();
})();
