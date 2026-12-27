/* Raynham VR - two illuminated indoor aquariums (T-176, Dec 3 2026).
   1. The Nile Aquarium: Egyptian Temple Bank (Bank Hill), hypostyle banking hall, against the south wall behind the
      south colonnade, centred x 945 (spans x 938-952), back face on the wall at z -360.75, floor y 34.3; faces north into the hall.
   2. The Palace Aquarium: Palais de l'Etang du Roi (gravel pit hill), Vestibule d'honneur, against the back (ballroom) wall at
      x 1055.0, north end of the vestibule z -28.6..-20.0, floor y 58.3; faces west toward the front doors.
   Quest-friendly: no real lights (emissive water + additive glow), instanced fish / plants / rocks, a handful of draw calls per tank,
   animated only when you are near. Fish swim on bounded paths that keep the whole fish inside the glass.
   Spots: ?spot=temple-aquarium and ?spot=palace-aquarium. Debug: FP_AQUA.stats(). */
(function () {
  'use strict';
  if (window.FP_AQUA) return;
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const QS = new URLSearchParams(location.search);
  const TANKS = [], stats = {built: [], tris: 0, meshes: 0, fish: 0, plants: 0};

  /* ---------- small canvas helpers ---------- */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  // back-of-tank glow: deep at the bottom, bright near the surface, soft distant plant silhouettes
  function backCanvas(top, mid, deep, plantCol, seed) {
    const W = 1024, H = 256, c = cv(W, H), g = c.getContext('2d'), r = rng(seed);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(0.45, mid); gr.addColorStop(1, deep); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.35; g.strokeStyle = plantCol; g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = r() * W, h = 60 + r() * 150, b = (r() - 0.5) * 40; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + b * 0.5, H - h * 0.6, x + b, H - h); g.stroke(); }
    g.globalAlpha = 0.18; g.fillStyle = '#ffffff';
    for (let i = 0; i < 14; i++) { const x = r() * W, w = 20 + r() * 50; const lg = g.createLinearGradient(0, 0, 0, H * 0.8); lg.addColorStop(0, 'rgba(255,255,255,0.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2.2, H * 0.8); g.lineTo(x + w * 1.2, H * 0.8); g.fill(); }
    g.globalAlpha = 1; return c;
  }
  // caustic net (tileable), drawn additively over the sand and the back panel
  let _caus = null;
  function causticTex() {
    if (_caus) return _caus;
    const S = 256, c = cv(S, S), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const r = rng(7); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.2;
    for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, rr = 14 + r() * 26; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); for (let k = 0; k <= 7; k++) { const a = k / 7 * Math.PI * 2, q = rr * (0.75 + 0.25 * Math.sin(k * 2.3 + i)); const px = x + ox + Math.cos(a) * q, py = y + oy + Math.sin(a) * q; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } }
    _caus = ctex(c, false); _caus.wrapS = _caus.wrapT = THREE.RepeatWrapping; return _caus;
  }
  function glowCanvas(col) {
    const S = 256, c = cv(S, S / 2), g = c.getContext('2d'); const gr = g.createRadialGradient(S / 2, 0, 4, S / 2, 0, S / 2);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S / 2); return c;
  }
  // Egyptian pedestal relief: lotus and papyrus, incised and painted (blue / green / gold on sandstone)
  function egyptPanel() {
    const W = 2048, H = 160, c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = '#d9bd8c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c9a24a'; g.fillRect(0, 0, W, 12); g.fillRect(0, H - 12, W, 12);
    g.fillStyle = '#1f4f8f'; g.fillRect(0, 12, W, 6); g.fillRect(0, H - 18, W, 6);
    const n = 28, step = W / n;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * step, lotus = i % 2 === 0, base = H - 26;
      g.strokeStyle = '#6d5530'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, base); g.lineTo(x, 58); g.stroke();
      if (lotus) { // lotus: fan of pointed petals, blue tips
        for (let k = -2; k <= 2; k++) { g.fillStyle = k === 0 ? '#2a6fb5' : '#3c8f6a'; g.beginPath(); g.moveTo(x, 62); g.quadraticCurveTo(x + k * 9 - 8, 44, x + k * 13, 24); g.quadraticCurveTo(x + k * 9 + 8, 44, x, 62); g.fill(); }
        g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x, 64, 6, 0, Math.PI * 2); g.fill();
      } else { // papyrus umbel: green fan with gold rim
        g.fillStyle = '#4f8a3c'; g.beginPath(); g.moveTo(x, 64); g.lineTo(x - 22, 28); g.quadraticCurveTo(x, 18, x + 22, 28); g.closePath(); g.fill();
        g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 22, 28); g.quadraticCurveTo(x, 18, x + 22, 28); g.stroke(); }
      g.strokeStyle = 'rgba(80,60,30,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 18, base); g.quadraticCurveTo(x - 8, base - 22, x, base - 30); g.moveTo(x + 18, base); g.quadraticCurveTo(x + 8, base - 22, x, base - 30); g.stroke(); }
    const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
  // Egyptian cornice band: vertical tongues in blue / red / green with a gold fillet
  function egyptCornice() {
    const W = 1024, H = 64, c = cv(W, H), g = c.getContext('2d'); g.fillStyle = '#d6b780'; g.fillRect(0, 0, W, H);
    const cols = ['#1f4f8f', '#b23a2a', '#3c8f6a', '#1f4f8f', '#c9a24a'];
    for (let i = 0; i < 64; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * 16 + 3, 6, 10, H - 16); }
    g.fillStyle = '#c9a24a'; g.fillRect(0, H - 8, W, 8); const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
  // Palace pedestal: limestone with raised moulded panels and brass rosettes
  function palacePanel() {
    const W = 1024, H = 128, c = cv(W, H), g = c.getContext('2d'); g.fillStyle = '#ebe3d1'; g.fillRect(0, 0, W, H);
    const n = 6, pw = W / n;
    for (let i = 0; i < n; i++) { const x = i * pw;
      g.fillStyle = '#d8ceb8'; g.fillRect(x + 14, 16, pw - 28, H - 32); g.fillStyle = '#f6f0e2'; g.fillRect(x + 20, 22, pw - 40, H - 44);
      g.strokeStyle = '#b8955a'; g.lineWidth = 3; g.strokeRect(x + 26, 28, pw - 52, H - 56);
      g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x + pw / 2, H / 2, 11, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.arc(x + pw / 2 + Math.cos(a) * 16, H / 2 + Math.sin(a) * 16, 4, 0, Math.PI * 2); g.fill(); } }
    const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
  function plaqueTex(lines, bg, fg, border) {
    const W = 1024, H = 256, c = cv(W, H), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 3; g.strokeRect(26, 26, W - 52, H - 52);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.fillStyle = l.c || fg; g.font = (l.w || '700') + ' ' + l.s + 'px Georgia, "Times New Roman", serif'; g.fillText(l.t, W / 2, l.y); });
    return ctex(c);
  }

  /* ---------- geometry helpers ---------- */
  function mergeGeos(list) { // non-indexed merge of position + normal (+ optional uv)
    const parts = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; parts.forEach(p => n += p.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); o += p.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
  }
  function tri(a, b, c) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); return g; }
  // torpedo fish, length 1 along +x (head), tail fork at -x
  function fishGeo() {
    const body = new THREE.SphereGeometry(0.5, 10, 6); body.scale(1, 0.42, 0.2);
    const tail = mergeGeos([tri([-0.42, 0, 0], [-0.7, 0.22, 0], [-0.62, 0, 0]), tri([-0.42, 0, 0], [-0.62, 0, 0], [-0.7, -0.22, 0])]);
    const dors = tri([0.1, 0.18, 0], [-0.22, 0.17, 0], [-0.12, 0.32, 0]);
    const g = mergeGeos([body, tail, dors]); g.scale(1 / 1.2, 1 / 1.2, 1 / 1.2); g.translate(0.08, 0, 0); return g;
  }
  // angelfish / discus: tall disc with long dorsal and anal fins
  function discGeo() {
    const body = new THREE.SphereGeometry(0.5, 10, 7); body.scale(0.8, 0.75, 0.14);
    const fins = mergeGeos([tri([0.05, 0.3, 0], [-0.3, 0.2, 0], [-0.25, 0.85, 0]), tri([0.05, -0.3, 0], [-0.25, -0.85, 0], [-0.3, -0.2, 0]), tri([-0.36, 0, 0], [-0.62, 0.2, 0], [-0.62, -0.2, 0])]);
    const g = mergeGeos([body, fins]); g.translate(0.12, 0, 0); return g;
  }
  // reed / papyrus blade: crossed quads, height 1, base at y 0
  function bladeGeo(w) {
    const a = new THREE.PlaneGeometry(w, 1, 1, 4); a.translate(0, 0.5, 0); const b = a.clone(); b.rotateY(Math.PI / 2);
    const g = mergeGeos([a, b]); const p = g.attributes.position; // taper to a point
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - y * 0.85; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g;
  }

  /* ---------- shared animated materials ---------- */
  const U = {uTime: {value: 0}};
  function swimMat(emit) { // instance colour + self-glow (the tank light), tail wag per fish
    const m = new THREE.MeshLambertMaterial({color: 0xffffff, side: THREE.DoubleSide});
    m.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime;
      sh.vertexShader = 'uniform float uTime;\nattribute float aPhase;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tw = max(0.0, -position.x - 0.05);\ntransformed.z += sin(uTime * 9.0 + aPhase * 6.2831) * tw * tw * 0.9;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + emit.toFixed(2) + ';'); };
    m.customProgramCacheKey = () => 'fpaqua-swim-' + emit; return m;
  }
  function swayMat(color, emit) {
    const m = new THREE.MeshLambertMaterial({color, side: THREE.DoubleSide});
    m.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime;
      sh.vertexShader = 'uniform float uTime;\nattribute float aPhase;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw = position.y * position.y;\ntransformed.x += sin(uTime * 1.3 + aPhase * 6.2831) * sw * 0.12;\ntransformed.z += cos(uTime * 1.1 + aPhase * 4.0) * sw * 0.08;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + emit.toFixed(2) + ';'); };
    m.customProgramCacheKey = () => 'fpaqua-sway-' + emit; return m;
  }

  /* ---------- one tank ---------- */
  // cfg: x, z (pedestal centre), y (floor), ry (local +z = viewer side), L, D (water), H (water height), ped (pedestal height), style
  function buildTank(cfg) {
    const S = cfg.style, r = rng(cfg.seed), root = new THREE.Group(); root.name = 'fp-aquarium-' + cfg.key;
    root.position.set(cfg.x, cfg.y, cfg.z); root.rotation.y = cfg.ry;
    const L = cfg.L, D = cfg.D, H = cfg.H, PH = cfg.ped, y0 = PH + 0.06;   // water box: x -L/2..L/2, y y0..y0+H, z -D/2..D/2
    const add = (geo, mat, x, y, z, ro) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ro) m.rotation.set(ro[0], ro[1], ro[2]); m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m); return m; };
    const env = W3D.env || null;
    const stone = new THREE.MeshStandardMaterial({color: S.stone, roughness: 0.78, envMap: env, envMapIntensity: 0.3});
    const trim = new THREE.MeshStandardMaterial({color: S.trim, metalness: 0.85, roughness: 0.3, envMap: env, envMapIntensity: 1.0, emissive: S.trim, emissiveIntensity: 0.08});
    // pedestal + relief band + trim
    const pm = S.panel(); pm.repeat.set(S.panelRep, 1);
    const pedMat = new THREE.MeshStandardMaterial({map: pm, roughness: 0.75, envMap: env, envMapIntensity: 0.25});
    add(new THREE.BoxGeometry(L + 0.5, 0.12, D + 0.5), stone, 0, 0.06, 0);
    add(new THREE.BoxGeometry(L + 0.3, PH - 0.12, D + 0.3), [stone, stone, stone, stone, pedMat, stone], 0, 0.12 + (PH - 0.12) / 2, 0);
    add(new THREE.BoxGeometry(L + 0.42, 0.07, D + 0.42), trim, 0, PH + 0.025, 0);
    // substrate (sand/slate) + caustic overlay
    const sub = new THREE.MeshLambertMaterial({color: S.sand, emissive: S.sand, emissiveIntensity: 0.25});
    add(new THREE.BoxGeometry(L, 0.16, D), sub, 0, y0 + 0.08, 0);
    const caus = causticTex(); const cm = new THREE.MeshBasicMaterial({map: caus, color: S.caustic, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
    const cs = caus.clone(); cs.needsUpdate = true; cs.repeat.set(L / 1.2, D / 1.2); const cmS = cm.clone(); cmS.map = cs;
    add(new THREE.PlaneGeometry(L - 0.02, D - 0.02), cmS, 0, y0 + 0.165, 0, [-Math.PI / 2, 0, 0]);
    // glowing back panel (the "light box" behind the aquascape) + caustics on it
    const bk = ctex(backCanvas(S.top, S.mid, S.deep, S.plantSil, cfg.seed)); bk.wrapS = THREE.RepeatWrapping; bk.repeat.set(L / 7, 1);
    add(new THREE.PlaneGeometry(L, H), new THREE.MeshBasicMaterial({map: bk, toneMapped: false}), 0, y0 + H / 2, -D / 2 + 0.01);
    const cb = caus.clone(); cb.needsUpdate = true; cb.repeat.set(L / 1.6, H / 1.6); const cmB = cm.clone(); cmB.map = cb; cmB.opacity = 0.28;
    add(new THREE.PlaneGeometry(L, H), cmB, 0, y0 + H / 2, -D / 2 + 0.02);
    // side panels tinted (inside view), slightly glowing
    const sideM = new THREE.MeshBasicMaterial({color: S.side, toneMapped: false});
    for (const s of [-1, 1]) add(new THREE.PlaneGeometry(D, H), sideM, s * (L / 2 - 0.005), y0 + H / 2, 0, [0, -s * Math.PI / 2, 0]);
    // rocks (instanced)
    const nR = Math.round(L * 2.2), rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({color: 0xffffff, emissive: S.rockGlow}), nR);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < nR; i++) { const s = 0.12 + r() * 0.3, x = (r() - 0.5) * (L - 0.8), z = -D / 2 + 0.25 + r() * D * 0.45;
      e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); sc.set(s * (1 + r() * 0.8), s * (0.6 + r() * 0.5), s); m4.compose(v.set(x, y0 + 0.16 + s * 0.3, z), q, sc); rocks.setMatrixAt(i, m4);
      rocks.setColorAt(i, col.set(S.rocks[i % S.rocks.length])); }
    root.add(rocks);
    // reeds / papyrus / plants (instanced, swaying)
    const nP = Math.round(L * (LITE ? 6 : 10)), blades = new THREE.InstancedMesh(bladeGeo(0.09), swayMat(0xffffff, 0.35), nP), phase = new Float32Array(nP);
    for (let i = 0; i < nP; i++) { const back = r() < 0.7, h = (back ? 0.9 : 0.4) * H * (0.5 + r() * 0.5), x = (r() - 0.5) * (L - 0.3), z = back ? -D / 2 + 0.1 + r() * 0.45 : -D / 2 + 0.3 + r() * (D - 0.5);
      e.set((r() - 0.5) * 0.2, r() * 3, (r() - 0.5) * 0.2); q.setFromEuler(e); sc.set(0.6 + r() * 0.8, h, 0.6 + r() * 0.8); m4.compose(v.set(x, y0 + 0.14, z), q, sc); blades.setMatrixAt(i, m4);
      blades.setColorAt(i, col.set(S.plants[i % S.plants.length])); phase[i] = r(); }
    blades.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1)); root.add(blades);
    // papyrus umbels / coral heads on some stems (static tops)
    const nTop = Math.round(nP * 0.18), tops = new THREE.InstancedMesh(S.topGeo(), new THREE.MeshLambertMaterial({color: 0xffffff, emissive: 0x111111}), nTop);
    const stems = S.topLow ? null : new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.016, 1, 4), new THREE.MeshLambertMaterial({color: 0x4f7f3a, emissive: 0x0c1a08}), nTop);
    for (let i = 0; i < nTop; i++) { const x = (r() - 0.5) * (L - 0.6), z = -D / 2 + 0.2 + r() * (D * 0.6), s = 0.12 + r() * 0.14, hh = S.topLow ? 0.16 + r() * 0.35 : H * (0.35 + r() * 0.35);
      if (stems) { m4.compose(v.set(x, y0 + 0.14 + hh / 2, z), q.identity(), sc.set(1, hh, 1)); stems.setMatrixAt(i, m4); }
      e.set(0, r() * 3, 0); q.setFromEuler(e); sc.set(s, s, s); m4.compose(v.set(x, y0 + 0.14 + hh, z), q, sc); tops.setMatrixAt(i, m4); tops.setColorAt(i, col.set(S.tops[i % S.tops.length])); }
    if (stems) root.add(stems);
    root.add(tops);
    // fish
    const fishes = []; const species = S.fish.map(f => Object.assign({}, f)); const geoT = fishGeo(), geoD = discGeo();
    const groups = {T: [], D: []};
    for (const sp of species) { const n = Math.max(2, Math.round(sp.n * (LITE ? 0.55 : 1) * (L / 10))); for (let i = 0; i < n; i++) groups[sp.disc ? 'D' : 'T'].push(sp); }
    const meshes = {};
    for (const k of ['T', 'D']) { const list = groups[k]; if (!list.length) continue;
      const im = new THREE.InstancedMesh(k === 'D' ? geoD : geoT, swimMat(0.42), list.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
      const ph = new Float32Array(list.length);
      list.forEach((sp, i) => { const s = sp.s * (0.8 + r() * 0.4), mx = s * 0.65 + 0.06, my = s * (k === 'D' ? 0.55 : 0.3) + 0.05;
        // school: species share a base path; each fish gets an offset
        if (!sp.path) { const ax = Math.max(0.3, L / 2 - 0.25 - mx - r() * L * 0.25); sp.path = {ax, cx: (r() - 0.5) * (L / 2 - 0.25 - mx - ax) * 2, cy: y0 + 0.3 + my + r() * (H - 0.8 - 2 * my), f: 0.05 + r() * 0.06 * (sp.fast || 1), p: r() * 6.28}; }
        const P = sp.path, off = {x: (r() - 0.5) * 0.6, y: (r() - 0.5) * 0.35, z: (r() - 0.5) * (D - 0.3)};
        const lim = {x0: -L / 2 + mx, x1: L / 2 - mx, y0: y0 + 0.2 + my, y1: y0 + H - 0.12 - my, z0: -D / 2 + 0.12 + s * 0.35, z1: D / 2 - 0.08 - s * 0.35};
        fishes.push({im, i, s, P, off, lim, zA: Math.min(0.25, (lim.z1 - lim.z0) * 0.3), lag: r() * 0.5, ph: r() * 6.28});
        im.setColorAt(i, col.set(sp.c[i % sp.c.length])); ph[i] = r(); });
      im.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1)); root.add(im); meshes[k] = im; }
    // bubbles: two airstones, Points rising and wobbling
    const nB = LITE ? 36 : 70, bpos = new Float32Array(nB * 3), bub = [];
    const stones = [-L * 0.3, L * 0.28];
    for (let i = 0; i < nB; i++) bub.push({x: stones[i % 2] + (r() - 0.5) * 0.1, z: -D / 2 + 0.3 + r() * 0.12, t: r(), sp: 0.25 + r() * 0.2, w: r() * 6});
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
    const bc = cv(32, 32), bx = bc.getContext('2d'); const brg = bx.createRadialGradient(16, 16, 2, 16, 16, 15); brg.addColorStop(0, 'rgba(255,255,255,0.15)'); brg.addColorStop(0.7, 'rgba(255,255,255,0.55)'); brg.addColorStop(1, 'rgba(255,255,255,0)'); bx.fillStyle = brg; bx.fillRect(0, 0, 32, 32);
    const pts = new THREE.Points(bg, new THREE.PointsMaterial({map: ctex(bc), size: 0.05, transparent: true, depthWrite: false, color: 0xe8ffff, toneMapped: false})); pts.frustumCulled = false; root.add(pts);
    for (const sx of stones) add(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 8), new THREE.MeshLambertMaterial({color: 0x6b6b70}), sx, y0 + 0.19, -D / 2 + 0.36);
    // water volume tint (front + top) and glass
    const water = new THREE.MeshBasicMaterial({color: S.water, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, side: THREE.FrontSide});
    const wv = add(new THREE.BoxGeometry(L - 0.02, H - 0.06, D - 0.02), water, 0, y0 + (H - 0.06) / 2, 0); wv.renderOrder = 2;
    const surf = add(new THREE.PlaneGeometry(L - 0.02, D - 0.02), new THREE.MeshBasicMaterial({color: S.surface, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}), 0, y0 + H - 0.06, 0, [-Math.PI / 2, 0, 0]); surf.renderOrder = 3;
    const glass = new THREE.MeshStandardMaterial({color: 0xeaffff, transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0.0, envMap: env, envMapIntensity: 1.2, depthWrite: false});
    const gl = add(new THREE.BoxGeometry(L + 0.04, H + 0.08, D + 0.04), glass, 0, y0 + H / 2, 0); gl.renderOrder = 4;
    // frame: corner posts, mullions, top and bottom rails (thin, gilded/brass)
    const fr = 0.06, nMul = Math.max(1, Math.round(L / 3.6));
    for (let k = 0; k <= nMul; k++) { const x = -L / 2 + k * L / nMul; add(new THREE.BoxGeometry(fr, H + 0.12, fr), trim, x, y0 + H / 2, D / 2 + 0.02); }
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(fr, H + 0.12, fr), trim, s * L / 2, y0 + H / 2, -D / 2);
    add(new THREE.BoxGeometry(L + 0.12, fr, fr), trim, 0, y0 - 0.02, D / 2 + 0.02); add(new THREE.BoxGeometry(L + 0.12, fr, fr), trim, 0, y0 + H + 0.03, D / 2 + 0.02);
    // hood / cornice with a glowing light strip underneath
    const hoodY = y0 + H + 0.08;
    add(new THREE.BoxGeometry(L + 0.3, 0.04, D + 0.3), new THREE.MeshBasicMaterial({color: S.strip, toneMapped: false}), 0, hoodY + 0.02, 0);
    S.hood(add, L, D, hoodY + 0.04, stone, trim);
    // end columns / pilasters
    S.ends(add, L, D, PH, H, y0, stone, trim);
    // plaque on the pedestal front
    const pl = add(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({map: plaqueTex(S.plaque, S.plaqueBg, S.plaqueFg, S.plaqueBorder), roughness: 0.5, metalness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.12, emissiveMap: null}), 0, PH * 0.55, (D + 0.3) / 2 + 0.006);
    pl.material.emissiveMap = pl.material.map;
    // floor glow (light spill from the tank) - additive decal, no real light
    const gm = new THREE.MeshBasicMaterial({map: ctex(glowCanvas(S.glow)), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4});
    add(new THREE.PlaneGeometry(L + 3, 3.2), gm, 0, 0.025, (D + 0.5) / 2 + 1.6, [-Math.PI / 2, 0, 0]);
    // count
    root.updateMatrixWorld(true);
    let tris = 0, nm = 0; root.traverse(o => { if (o.isMesh) { nm++; const g = o.geometry, c = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tris += c * (o.isInstancedMesh ? o.count : 1); } });
    (W3D.root || document.querySelector('a-scene').object3D).add(root);
    const T = {key: cfg.key, cfg, root, fishes, meshes, bub, bpos, bg, caus: [cs, cb], tris: Math.round(tris), meshesN: nm, fishN: fishes.length, plantsN: nP, near: cfg.near, vis: true};
    stats.tris += T.tris; stats.meshes += nm; stats.fish += fishes.length; stats.plants += nP; stats.built.push({key: cfg.key, tris: T.tris, meshes: nm, fish: fishes.length, at: {x: cfg.x, z: cfg.z, y: cfg.y}});
    console.log('aquariums: ' + cfg.key + ' built at ' + cfg.x + ' ' + cfg.y + ' ' + cfg.z + ', ' + T.tris + ' tris, ' + nm + ' meshes, ' + fishes.length + ' fish');
    TANKS.push(T); return T;
  }

  /* ---------- per-frame: fish, bubbles, caustics (only near a tank) ---------- */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YZX'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _cam = new THREE.Vector3();
  let last = 0;
  function tick(tms) {
    if (!TANKS.length) return; const t = tms / 1000; U.uTime.value = t; const dt = Math.min(0.1, last ? t - last : 0.016); last = t;
    const sc = document.querySelector('a-scene'); if (!sc || !sc.camera) return; sc.camera.getWorldPosition(_cam);
    for (const T of TANKS) {
      const dx = _cam.x - T.cfg.x, dz = _cam.z - T.cfg.z, dy = _cam.y - T.cfg.y, near = dx * dx + dz * dz < T.near * T.near && dy > -4 && dy < 14;
      if (T.root.visible !== near) T.root.visible = near; if (!near) continue;
      for (const f of T.fishes) { const P = f.P, a = P.f * t * 6.2831 + P.p - f.lag;
        let x = P.cx + P.ax * Math.sin(a) + f.off.x, y = P.cy + f.off.y + 0.12 * Math.sin(a * 1.7 + f.ph), z = f.off.z + f.zA * Math.sin(a * 2.3 + f.ph);
        const vx = P.ax * Math.cos(a), vz = f.zA * 2.3 * Math.cos(a * 2.3 + f.ph) * 0.6, vy = 0.12 * 1.7 * Math.cos(a * 1.7 + f.ph);
        x = Math.min(f.lim.x1, Math.max(f.lim.x0, x)); y = Math.min(f.lim.y1, Math.max(f.lim.y0, y)); z = Math.min(f.lim.z1, Math.max(f.lim.z0, z));
        const sp = Math.hypot(vx, vz) + 1e-4; _e.set(0, Math.atan2(-vz, vx), Math.atan2(vy, sp) * 0.6 + 0.04 * Math.sin(t * 2 + f.ph));
        _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(f.s, f.s, f.s)); f.im.setMatrixAt(f.i, _m); }
      for (const k in T.meshes) T.meshes[k].instanceMatrix.needsUpdate = true;
      const H = T.cfg.H, y0 = T.cfg.ped + 0.06;
      T.bub.forEach((b, i) => { b.t += dt * b.sp / H; if (b.t > 1) b.t -= 1; const yy = y0 + 0.2 + b.t * (H - 0.3);
        T.bpos[i * 3] = b.x + Math.sin(t * 3 + b.w) * 0.03 * b.t; T.bpos[i * 3 + 1] = yy; T.bpos[i * 3 + 2] = b.z + Math.cos(t * 2.5 + b.w) * 0.03 * b.t; });
      T.bg.attributes.position.needsUpdate = true;
      T.caus[0].offset.set(t * 0.03, t * 0.017); T.caus[1].offset.set(-t * 0.02, t * 0.025);
    }
  }

  /* ---------- styles ---------- */
  const EGYPT = {
    stone: 0xd8bb88, trim: 0xd4af37, sand: 0x8a7a62, caustic: 0x9ffcff, rockGlow: 0x0a1414, rocks: [0x6e6253, 0x8c7a62, 0x4f4a44, 0xa08c6c],
    top: '#7ff3f0', mid: '#1fb6c8', deep: '#08506a', plantSil: '#06343e', side: 0x1a8ea0, water: 0x40e0e8, surface: 0xb8ffff, strip: 0xcffcff, glow: 'rgba(80,230,240,0.85)',
    plants: [0x3f8f3a, 0x5aa83e, 0x2f7a46, 0x7cbf4a, 0x4a9a5a], tops: [0x6fae3f, 0x8cc24a, 0x5f9a36], topLow: false,
    topGeo: () => { const g = new THREE.ConeGeometry(1, 0.9, 7, 1, true); g.rotateX(Math.PI); g.translate(0, 0.45, 0); return g; },   // papyrus umbel
    panel: egyptPanel, panelRep: 1,
    plaque: [{t: 'THE NILE AQUARIUM', s: 76, y: 92, c: '#e8c45a'}, {t: 'Fish of the Nile and Freshwater Rivers', s: 40, w: '400', y: 160, c: '#f3e6c8'}, {t: 'Raynham · Egyptian Temple', s: 30, w: '400', y: 210, c: '#c9b48a'}],
    plaqueBg: '#14304a', plaqueFg: '#e8c45a', plaqueBorder: '#d4af37',
    fish: [ {n: 4, s: 0.55, c: [0xb9c6cc, 0xa8b8be], fast: 0.7},                                // Nile perch (big, silver)
            {n: 12, s: 0.2, c: [0xffb52e, 0xffc94a, 0xff9f1c], fast: 1.3},                      // golden cichlids
            {n: 10, s: 0.2, c: [0x2fd8d0, 0x3fb7ff, 0x2a8cff], fast: 1.3},                      // turquoise / blue cichlids
            {n: 7, s: 0.3, c: [0xeef0f6, 0xd8dce8, 0x2b2b33], disc: true, fast: 0.8},           // angelfish
            {n: 6, s: 0.42, c: [0xff6a2a, 0xfff4e8, 0xff3d1f, 0xffd27a], fast: 0.6},            // koi / carp
            {n: 26, s: 0.09, c: [0x40f0ff, 0xff3a4a, 0x7affd0], fast: 2.0} ],                    // iridescent tetras (school)
    hood(add, L, D, y, stone, trim) { // Egyptian cavetto cornice with painted tongues and a gold torus roll
      const ct = egyptCornice(); ct.repeat.set(Math.round(L / 2.5), 1);
      const cm = new THREE.MeshStandardMaterial({map: ct, roughness: 0.7});
      add(new THREE.BoxGeometry(L + 0.34, 0.12, D + 0.34), trim, 0, y + 0.06, 0);
      add(new THREE.BoxGeometry(L + 0.5, 0.34, D + 0.5), [stone, stone, stone, stone, cm, stone], 0, y + 0.29, 0);
      add(new THREE.BoxGeometry(L + 0.7, 0.08, D + 0.7), stone, 0, y + 0.5, 0); },
    ends(add, L, D, PH, H, y0, stone, trim) { // papyrus-bundle columns with gold lotus capitals at each end
      for (const s of [-1, 1]) { const x = s * (L / 2 + 0.36), hh = H + PH + 0.6;
        add(new THREE.CylinderGeometry(0.2, 0.24, hh, 10), stone, x, hh / 2, D / 2 - 0.05);
        add(new THREE.CylinderGeometry(0.32, 0.18, 0.4, 10), trim, x, hh + 0.2, D / 2 - 0.05);
        add(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10), trim, x, 0.5, D / 2 - 0.05); } }
  };
  const PALACE = {
    stone: 0xeee6d4, trim: 0xc8a050, sand: 0xc9b896, caustic: 0xb8ffe8, rockGlow: 0x0c1410, rocks: [0x8a8a86, 0xb3aa98, 0x6f7a72, 0xd9cdb5],
    top: '#9effe0', mid: '#22c9a8', deep: '#0a5a54', plantSil: '#063a30', side: 0x1fa58c, water: 0x40e8c0, surface: 0xc8fff0, strip: 0xdcfff4, glow: 'rgba(90,240,200,0.85)',
    plants: [0x3faa4a, 0x6cc84a, 0x2f8a5a, 0xa8d84a, 0xd24a6a, 0x4ac06a], tops: [0xff7a8a, 0xffb04a, 0xc86aff, 0xff5a5a, 0xffe07a], topLow: true,
    topGeo: () => new THREE.IcosahedronGeometry(1, 0),   // rounded rockery / coral heads
    panel: palacePanel, panelRep: 2,
    plaque: [{t: 'AQUARIUM DU PALAIS', s: 76, y: 92, c: '#e8c45a'}, {t: 'The Palace Aquarium · Tropical & Freshwater Fish', s: 38, w: '400', y: 160, c: '#f4efe2'}, {t: "Palais de l'Étang du Roi", s: 30, w: '400', y: 210, c: '#cbbf9e'}],
    plaqueBg: '#1d2a26', plaqueFg: '#e8c45a', plaqueBorder: '#c8a050',
    fish: [ {n: 10, s: 0.26, c: [0xff4f6e, 0xff8a3a, 0x3fb0ff], disc: true, fast: 0.8},            // discus
            {n: 8, s: 0.32, c: [0xffd54a, 0xf2f2f2, 0x2b2b33], disc: true, fast: 0.8},            // angelfish
            {n: 30, s: 0.09, c: [0x2ad8ff, 0xff2a3a, 0x7affd0], fast: 2.0},                       // neon / cardinal tetras
            {n: 12, s: 0.16, c: [0x4ac8ff, 0xffd84a, 0xff6a2a], fast: 1.4},                       // rainbowfish
            {n: 8, s: 0.2, c: [0x8a6cff, 0x5ad0ff, 0xff7ac8], fast: 1.1},                         // gouramis
            {n: 6, s: 0.42, c: [0xff6a2a, 0xfff4e8, 0xffd27a], fast: 0.6} ],                       // koi
    hood(add, L, D, y, stone, trim) { // classical entablature: brass fillet, plain frieze, moulded cornice
      add(new THREE.BoxGeometry(L + 0.34, 0.08, D + 0.34), trim, 0, y + 0.04, 0);
      add(new THREE.BoxGeometry(L + 0.4, 0.3, D + 0.4), stone, 0, y + 0.23, 0);
      add(new THREE.BoxGeometry(L + 0.44, 0.05, D + 0.44), trim, 0, y + 0.405, 0);
      add(new THREE.BoxGeometry(L + 0.62, 0.12, D + 0.62), stone, 0, y + 0.49, 0); },
    ends(add, L, D, PH, H, y0, stone, trim) { // fluted pilasters with brass capitals
      for (const s of [-1, 1]) { const x = s * (L / 2 + 0.33), hh = H + PH + 0.6;
        add(new THREE.BoxGeometry(0.4, hh, 0.4), stone, x, hh / 2, D / 2 - 0.05);
        add(new THREE.BoxGeometry(0.5, 0.18, 0.5), trim, x, hh + 0.09, D / 2 - 0.05);
        add(new THREE.BoxGeometry(0.52, 0.14, 0.52), stone, x, 0.07, D / 2 - 0.05); } }
  };

  /* ---------- placements ---------- */
  // Egyptian Temple Bank, hypostyle banking hall (world.js buildBank): hall x 925-965, z -400..-360, floor 34.3, south wall inner face z -360.75,
  // south colonnade (column collision boxes) at z -366..-364 every 6 m from x 929; doors are on the west (x 925) and north (x 931-935, 955-959) walls,
  // the centre aisle (z -382..-378) has the lift pads - the south wall is blank, so the tank stands there between the wall and the colonnade.
  const TEMPLE = {key: 'temple', x: 945, z: -361.65, y: 34.3, ry: Math.PI, L: 14, D: 1.5, H: 2.4, ped: 0.9, near: 46, seed: 31, style: EGYPT,
    spot: {x: 945, z: -367.4, yaw: 180}, wall: {x0: 937.3, x1: 952.7, z0: -362.65, z1: -360.75, y0: 34.3, y1: 38.4}};
  // Palace (palais-int.js): Vestibule d'honneur, plan a 36.75-46.6 / b -30..30 -> world x 1045.4-1055.25, z -30..30, floor Y0 + 0.3 = 58.3.
  // Back wall (shared with the stair hall stN) inner face x 1055.0; ballroom door is at z -4.5..4.5, the Salle des Gardes door in the z -29.75
  // partition spans x 1048.3-1052.3, columns at x 1053.25 / 1047.4, z +-9 / +-18. The tank fills the wall between the north column and the partition.
  const PAL = {key: 'palace', x: 942.1, z: -24.3, y: 58.3, ry: -Math.PI / 2, L: 8.6, D: 1.5, H: 2.4, ped: 0.85, near: 40, seed: 57, style: PALACE,
    spot: {x: 936.6, z: -24.3, yaw: -90}, wall: {x0: 941.15, x1: 943.0, z0: -29.2, z1: -19.4, y0: 58.3, y1: 62.4}};

  function buildTemple() { if (TEMPLE.T) return; TEMPLE.T = buildTank(TEMPLE); if (W3D.walls) W3D.walls.push(Object.assign({}, TEMPLE.wall)); }
  function buildPalace() { if (PAL.T) return; PAL.T = buildTank(PAL); const P = window.FP_PALAIS; if (P && P.wall) { const w = PAL.wall; P.wall(w.x0, w.x1, w.z0, w.z1, w.y0, w.y1); } else if (W3D.walls) W3D.walls.push(Object.assign({}, PAL.wall)); }
  const ready = () => !!(window.W3D_READY && W3D.root && W3D.teleportTo && W3D.walls);
  function startLoop() { if (startLoop.done) return; startLoop.done = true;
    if (window.AFRAME && !AFRAME.components['fp-aquariums']) AFRAME.registerComponent('fp-aquariums', {tick: function (t) { try { tick(t); } catch (e) {} }});
    const se = document.querySelector('a-scene'); if (se && window.AFRAME) se.setAttribute('fp-aquariums', ''); else { const loop = tm => { try { tick(tm); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); } }
  function buildAll() { try { buildTemple(); } catch (e) { console.warn('aquariums temple', e); } try { buildPalace(); } catch (e) { console.warn('aquariums palace', e); } startLoop(); }

  const hud = m => { try { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  function goTemple() { const run = () => { buildAll(); if (window.JFVR && JFVR.fly) { JFVR.fly = false; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: OFF'); }
      W3D.teleportTo(TEMPLE.spot.x, TEMPLE.y, TEMPLE.spot.z, TEMPLE.spot.yaw); hud('The Nile Aquarium - Egyptian Temple banking hall'); };
    if (ready()) run(); else { const w = n => { if (ready()) run(); else if (n < 400) setTimeout(() => w(n + 1), 300); }; w(0); } }
  const T_NAMES = ['temple-aquarium', 'egyptian-temple-aquarium', 'nile-aquarium', 'bank-aquarium', 'aquarium', 'aquariums'];
  const P_NAMES = ['palace-aquarium', 'palais-aquarium', 'aquarium-du-palais'];
  function boot() {
    if (!W3D.spots || !document.querySelector('a-scene')) return setTimeout(boot, 300);
    for (const n of T_NAMES) W3D.spots[n] = goTemple;
    // the palace spot goes through the palace's own spot system (fly off, waits for the palace build, lands on the vestibule floor)
    const P = window.FP_PALAIS;
    if (P && P.addSpot && !(P.spotDefs && P.spotDefs['palais-aquarium'])) {
      const goP = P.addSpot('palais-aquarium', ['palace-aquarium', 'aquarium-du-palais'], PAL.spot.x, PAL.y, PAL.spot.z, PAL.spot.yaw, "Palais de l'Étang du Roi: the Palace Aquarium (Vestibule d'honneur)", {menu: 'Palace Aquarium'});
      for (const n of P_NAMES) W3D.spots[n] = () => { buildAll(); goP(); };
    }
    try { if (Array.isArray(window.FP_OPENHERITAGE_MENU) && !window.FP_OPENHERITAGE_MENU.some(e => e[0] === 'temple-aquarium')) window.FP_OPENHERITAGE_MENU.push(['temple-aquarium', 'Nile Aquarium (Egyptian Temple)']); } catch (e) {}
    const sp = (QS.get('spot') || '').toLowerCase(), wantT = T_NAMES.includes(sp);
    const wait = n => { if (!ready() || (W3D.arrival && W3D.arrival.active)) { if (n < 1200) setTimeout(() => wait(n + 1), 300); return; }
      if (wantT) setTimeout(goTemple, 1200); else setTimeout(buildAll, LITE ? 10000 : 5000); };
    wait(0);
  }
  boot();
  window.FP_AQUA = {stats: () => Object.assign({}, stats, {visible: TANKS.map(T => T.key + ':' + T.root.visible)}), tanks: TANKS, goTemple, build: buildAll, placements: {temple: TEMPLE, palace: PAL}};
})();
