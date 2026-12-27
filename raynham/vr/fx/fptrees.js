/* Raynham realistic native woodland + white-tailed deer (Dec 3 2026: "make the trees look as real as possible, white oaks and red oaks
   with deer underneath them ... different types of trees that support deer and wildlife").
   Replaces fpreal.js's two-card impostors (and Fowling Green's faceted crowns) tree-for-tree, so every clearing other code made (roads, ring
   road, buildings, shore paths, the farm's goat pen) carries over: positions come from the same source instance matrices, re-synced when they change.
   Species (native to southeastern Massachusetts, all mast / browse / cover trees for deer and wildlife):
     white oak, northern red oak, black oak, shagbark hickory, American beech, black cherry, red maple, sugar maple, gray birch,
     eastern white pine, pitch pine, eastern hemlock, serviceberry, flowering dogwood, apple / crabapple.
   Rendering: near trees = real 3D models (textured bark + alpha-cut leaf sprays, InstancedMesh per species part, triangle budget);
   far trees = one instanced draw of camera-facing impostors baked from those same models (8 views per species, plus leafless views for
   deciduous trees), dithered cross-fade between the two. Season-aware (seasons.js): leaf-out, fall colour by species, bare winter limbs,
   oaks and beech hold dry brown leaves into winter (marcescence). Leaf litter + acorns under the nearest oaks.
   Deer: rigged white-tailed deer (bucks, does, fawns) grazing / walking under the oaks at the Oak Glade; land only, never at homes,
   Fowling Green, the farm or the monuments.
   Models: tevy.dev (CC0) sugar maple, European beech, aspen, Norway spruce, rowan, hazel, apple, silver birch, roe deer (re-coated + re-racked
   as white-tailed deer); EZ-Tree procedural generator (MIT, Daniel Greenheck) for the oaks, hickory and pines, with Poly Haven CC0 bark;
   Poly Haven CC0 forest-leaves litter. Opt out: ?trees=0 (or ?real=0). Spot: ?spot=oaks-deer. Debug: FPTREES.stats(). */
(function () {
  'use strict';
  const QS = new URLSearchParams(location.search); if (QS.get('trees') === '0' || QS.get('real') === '0') return;
  const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || QS.get('quest') === '1';
  const LITE = !!(window.JFVR_LITE || /lite=1/.test(location.search) || (/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) && !QUEST));
  const HI = !LITE && !QUEST;
  const BASE = '/raynham/vr/assets/fptrees/', VER = '?v=1';
  const NEAR_R = LITE ? 32 : QUEST ? 48 : 75, BUDGET = LITE ? 110000 : QUEST ? 300000 : 950000, FADE = 8;
  const FT = window.FPTREES = {on: true, quest: QUEST, lite: LITE, ready: false};
  const stats = {sources: {}, trees: 0, species: {}, near: 0, nearTris: 0, nearR: 0, drawNear: 0, deer: 0, deerVisible: 0, oaksLitter: 0, acorns: 0, glade: null, errors: []};
  // id, height m, evergreen, marcescent hold (0..1), fall colour, winter-held leaf colour
  const SP = [
    ['white-oak', 20, 0, 0.42, 0x7a2a22, 0x75654a], ['red-oak', 23, 0, 0.36, 0x9c3018, 0x66503c], ['black-oak', 18, 0, 0.32, 0x8a4422, 0x62503c],
    ['shagbark-hickory', 22, 0, 0, 0xc8961e, 0], ['eastern-white-pine', 25, 1, 0, 0, 0], ['american-beech', 19, 0, 0.5, 0xc08a34, 0xa88c64],
    ['black-cherry', 17, 0, 0, 0xd2742a, 0], ['red-maple', 16, 0, 0, 0xcc2216, 0], ['sugar-maple', 20, 0, 0, 0xe46c18, 0],
    ['pitch-pine', 15, 1, 0, 0, 0], ['eastern-hemlock', 17, 1, 0, 0, 0], ['serviceberry', 7, 0, 0, 0xd44a24, 0],
    ['flowering-dogwood', 6, 0, 0, 0x9c1826, 0], ['apple', 6, 0, 0, 0xb4a43a, 0], ['gray-birch', 13, 0, 0, 0xdcb82c, 0]];
  const SPI = {}; SP.forEach((s, i) => { SPI[s[0]] = i; });
  const GAIN = {'white-oak': 0.85, 'red-oak': 0.8, 'black-oak': 0.8, 'shagbark-hickory': 0.85, 'eastern-white-pine': 0.9, 'pitch-pine': 0.9, 'american-beech': 1.45, 'black-cherry': 1.35, 'red-maple': 1.4, 'sugar-maple': 1.4, 'eastern-hemlock': 1.3, 'serviceberry': 1.3, 'flowering-dogwood': 1.3, 'apple': 1.3, 'gray-birch': 1.3};
  const MIX_CON = [['eastern-white-pine', 45], ['pitch-pine', 33], ['eastern-hemlock', 22]];
  const MIX_DEC = [['white-oak', 17], ['red-oak', 19], ['black-oak', 8], ['shagbark-hickory', 8], ['american-beech', 7], ['black-cherry', 8], ['red-maple', 13], ['sugar-maple', 5], ['gray-birch', 5], ['serviceberry', 4], ['flowering-dogwood', 4], ['apple', 2]];
  const hash = (x, z, s) => { const h = Math.sin(x * 12.9898 + z * 78.233 + (s || 0) * 37.719) * 43758.5453; return h - Math.floor(h); };
  const pickW = (L, u) => { let t = 0; for (const e of L) t += e[1]; let a = u * t; for (const e of L) { a -= e[1]; if (a <= 0) return e[0]; } return L[L.length - 1][0]; };
  // which instanced meshes become trees: [name, geometry type, kind, crown-centre height above the base per unit scale]
  const MAP = [['trees', 'ConeGeometry', 'con', 0], ['trees', 'IcosahedronGeometry', 'dec', 0], ['shore-pine', 'ConeGeometry', 'con', 5], ['shore-crowns', 'IcosahedronGeometry', 'dec', 6.5],
    ['trees-pitchpine', 'BufferGeometry', 'pitch', 0], ['fgc-tree-crowns', 'IcosahedronGeometry', 'dec', 6], ['fgc-birch-crowns', 'IcosahedronGeometry', 'birch', 7.2]];
  const HIDE = /^(trees|shore-pine|shore-pine2|shore-crowns|shore-trunks|trees-pitchpine|trees-pitchpine-trunk|fgc-tree-trunks|fgc-tree-crowns|fgc-birch-trunks|fgc-birch-crowns|trees-real)$/;
  // never put deer here (homes, Fowling Green, farm, monuments) - plus every W3D.keepOut site
  const NODEER = [[-578, 905, 230], [-560, 800, 190], [-662, 735, 190], [-668, 1075, 150], [-700, 900, 150], [-1535, -925, 260], [846, -426, 80], [846, -380, 80], [920, -380, 110], [700, -100, 60], [1000, -120, 110], [1053, -28, 120], [945, -362, 90]];
  const GLADES = [[980, -600], [620, 280], [1060, -560], [940, -600], [740, -360]];

  let T = null, root = null, J = null, atlasTex = null, specGLB = null, deerGLB = {};
  const srcs = []; // {mesh, kind, off, start, n, ver}
  let N = 0, CAP = 0, aT = null, aS = null, impGeo = null, impMesh = null, uNear = {value: NEAR_R}, glade = null;
  let X, Y, Z, H, S, YW, RN, grid = new Map(); const GC = 32;
  const SU = () => (window.W3D && W3D.seasonKit && W3D.seasonKit.U) || null;
  const U = {uLeaf: {value: 0}, uFall: {value: 0}, uSnow: {value: 0}, fpT: {value: 0}};
  function linkSeason() { const s = SU(); if (s) { U.uLeaf = s.uLeaf; U.uFall = s.uFall; U.uSnow = s.uSnow || U.uSnow; } if (W3D.waterU && W3D.waterU.wT) U.fpT = W3D.waterU.wT; }

  /* ---------------- species assignment ---------------- */
  function wetAt(x, z, m) { try { if (W3D.fpw && W3D.fpw.wet(x, z, m)) return true; } catch (e) {} try { if (W3D.lakeExtent && W3D.lakeExtent.inLake && W3D.lakeExtent.inLake(x, z)) return true; } catch (e) {} return false; }
  function speciesFor(kind, x, z, i) {
    if (kind === 'pitch') return SPI['pitch-pine']; if (kind === 'birch') return SPI['gray-birch'];
    if (glade) { const d = Math.hypot(x - glade.x, z - glade.z); if (d < 75 && (kind === 'dec' || d < 45)) return SPI[hash(x, z, 5) < 0.55 ? 'white-oak' : 'red-oak']; }
    const cx = Math.floor(x / 40), cz = Math.floor(z / 40), stand = hash(cx, cz, kind === 'con' ? 2 : 3) < 0.55;
    const u = stand ? hash(cx, cz, 9) : hash(x, z, 11);
    let L = kind === 'con' ? MIX_CON : MIX_DEC;
    if (kind === 'dec' && wetAt(x, z, -40)) L = L.map(e => [e[0], e[0] === 'red-maple' ? e[1] * 4 : e[0] === 'black-oak' || e[0] === 'shagbark-hickory' ? e[1] * 0.3 : e[1]]);   // red maple loves the pond edge
    return SPI[pickW(L, u)];
  }

  /* ---------------- impostors ---------------- */
  const COLS = () => J.cols, ROWS = () => J.rows;
  // daylight fill: a little extra light on the woodland's own materials (bark, leaves, litter, deer) so oak shade reads as sunny late-fall woods, not a dark cave.
  // Scaled by the sun's intensity every frame, so it fades out at night. Stronger near the Oak Glade.
  const FILL = {value: 0}; let sunL = null, hemiL = null;
  function addFill(m) { const prev = m.onBeforeCompile; const pk = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uFill = FILL; sh.fragmentShader = 'uniform float uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFill;'); };
    m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|fill1'; }; m.needsUpdate = true; return m; }
  function updateFill(cam) { if (!sunL) { const sc = document.querySelector('a-scene'); if (sc && sc.object3D) sc.object3D.traverse(o => { if (o.isDirectionalLight && (!sunL || o.intensity > sunL.intensity)) sunL = o; if (o.isHemisphereLight && !hemiL) hemiL = o; }); if (!sunL) return; }
    const day = Math.max(0, Math.min(1, sunL.intensity / 1.5)) * (sunL.visible === false ? 0 : 1); const g = glade ? Math.hypot(cam.x - glade.x, cam.z - glade.z) : 1e9; const near = g < 90 ? 1 : g > 220 ? 0 : 1 - (g - 90) / 130;
    FILL.value = day * (0.16 + 0.24 * near); }
  function impMaterial() {
    const m = new T.MeshLambertMaterial({map: atlasTex, alphaTest: 0.5, side: T.DoubleSide}); if (QUEST) m.alphaToCoverage = true;
    const A = [], B = []; for (const s of SP) { const e = J.sp[s[0]]; A.push(new T.Vector4(e.L, s[2] ? -1 : e.B, e.S, s[2])); const c = new T.Color(s[4] || 0); const w = new T.Color(s[5] || 0); B.push(new T.Vector4(c.r, c.g, c.b, s[3])); B.push(new T.Vector4(w.r, w.g, w.b, GAIN[s[0]] || 1)); }
    const NS = SP.length;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, {uSpA: {value: A}, uSpB: {value: B}, uNear: uNear, uLeaf: U.uLeaf, uFall: U.uFall, uSnow: U.uSnow});
      const head = `#define FCOLS ${J.cols}.0\n#define FROWS ${J.rows}.0\nuniform vec4 uSpA[${NS}]; uniform vec4 uSpB[${NS * 2}]; uniform float uNear; uniform float uLeaf; uniform float uFall; uniform float uSnow;
        varying vec2 vCellL; varying vec2 vCellB; varying float vDist; varying float vRnd; varying float vDens; varying float vLt; varying vec3 vRg; varying vec3 vDd; varying vec4 vFall; varying vec4 vHold; varying float vEver;\n`;
      sh.vertexShader = head + 'attribute vec4 aT; attribute vec3 aS;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        vec3 tb = aT.xyz; float th = aT.w; vec3 tc = cameraPosition - tb; float vd = length(tc.xz); vec2 dd = tc.xz / max(vd, 0.001);
        vec3 rg = vec3(dd.y, 0.0, -dd.x); int si = int(aS.x + 0.5); vec4 A = uSpA[si]; vFall = uSpB[si * 2]; vHold = uSpB[si * 2 + 1];
        float lt = clamp(uLeaf * 1.25 - (aS.z * 0.25), 0.0, 1.0); float dens = A.w > 0.5 ? 1.0 : max(lt, vFall.w * (1.0 - lt));
        bool four = A.y >= 0.0 && dens < 0.999;
        float az = atan(dd.x, dd.y) - aS.y; float k = mod(floor(az / 0.7853982 + 0.5), 8.0); float kb = mod(floor(az / 1.5707963 + 0.5), 4.0); if (four) k = 2.0 * kb;
        float cl = A.x + k, cb = A.y + kb; vCellL = vec2(mod(cl, FCOLS), floor(cl / FCOLS)); vCellB = four ? vec2(mod(cb, FCOLS), floor(cb / FCOLS)) : vec2(-1.0);
        float Sz = A.z * th; vec3 wp = tb + rg * (position.x * Sz) + vec3(0.0, position.y * Sz - 0.25, 0.0);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = th < 0.01 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * mvPosition;
        vDist = vd; vRnd = aS.z; vDens = dens; vLt = lt; vRg = rg; vDd = vec3(dd.x, 0.0, dd.y); vEver = A.w;`);
      sh.fragmentShader = head + `vec2 fpCell(vec2 c, vec2 l) { l = clamp(l, vec2(0.006), vec2(0.994)); return vec2((c.x + l.x) / FCOLS, 1.0 - (c.y + 1.0 - l.y) / FROWS); }\n` + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec4 tL = texture2D(map, fpCell(vCellL, vMapUv)); vec4 tx = tL; float leafPix = 0.0;
          if (vCellB.x >= 0.0) { vec4 tB = texture2D(map, fpCell(vCellB, vMapUv)); leafPix = (tB.a < 0.5 || distance(tB.rgb, tL.rgb) > 0.06) ? 1.0 : 0.0;
            float hv = fract(sin(dot(floor(vMapUv * 46.0) + vRnd * 17.0, vec2(12.9898, 78.233))) * 43758.5453);
            if (leafPix > 0.5 && hv > vDens) { tx = tB; leafPix = 0.0; } }
          if (tx.a < 0.5) discard;
          vec3 fc = tx.rgb;
          if (leafPix > 0.5) { float l = dot(fc, vec3(0.3, 0.59, 0.11));
            fc = mix(fc, vFall.rgb * l * 2.4, uFall * smoothstep(0.15, 0.8, fract(vRnd * 5.3) + 0.25));
            fc = mix(fc, vHold.rgb * (0.45 + l * 1.5), (1.0 - vLt) * step(0.001, vFall.w)); }
          fc *= (0.88 + 0.24 * fract(vRnd * 13.1));
          float fpf = smoothstep(uNear - ${FADE}.0, uNear, vDist); float dth = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (dth > fpf) discard;
          diffuseColor.rgb *= fc;`)
        .replace('#include <normal_fragment_begin>', `float faceDirection = 1.0;
          vec2 fq = vMapUv - vec2(0.5, 0.45); vec3 nb = normalize(vec3(fq.x * 1.5, fq.y * 0.9 + 0.3, 0.65));
          vec3 nw = normalize(vRg * nb.x + vec3(0.0, nb.y, 0.0) + vDd * nb.z); vec3 normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); vec3 nonPerturbedNormal = normal;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.93), uSnow * 0.55 * smoothstep(0.55, 0.95, nb.y) * vEver);`);
    };
    m.customProgramCacheKey = () => 'fptreesImp1';
    return addFill(m);
  }
  function buildImpostors() {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aT', aT); g.setAttribute('aS', aS); g.instanceCount = N; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e7);
    impGeo = g; impMesh = new T.Mesh(g, impMaterial()); impMesh.name = 'fptrees-impostors'; impMesh.frustumCulled = false; impMesh.matrixAutoUpdate = false; root.add(impMesh);
  }
  function grow(n) { if (n <= CAP) return; const c = Math.max(n, Math.ceil(CAP * 1.5), 4096);
    const nt = new T.InstancedBufferAttribute(new Float32Array(c * 4), 4), ns = new T.InstancedBufferAttribute(new Float32Array(c * 3), 3);
    if (aT) { nt.array.set(aT.array); ns.array.set(aS.array); }
    const nx = a => { const b = new Float32Array(c); if (a) b.set(a); return b; }; X = nx(X); Y = nx(Y); Z = nx(Z); H = nx(H); S = nx(S); YW = nx(YW); RN = nx(RN);
    aT = nt; aS = ns; CAP = c; if (impGeo) { impGeo.setAttribute('aT', aT); impGeo.setAttribute('aS', aS); } }

  /* ---------------- sources (the world's tree meshes) ---------------- */
  const m4 = () => new T.Matrix4();
  let M4, P3, Q4, S3;
  function syncSource(s) {
    const im = s.mesh; for (let j = 0; j < s.n; j++) { const i = s.start + j; im.getMatrixAt(j, M4); M4.decompose(P3, Q4, S3); const sc = s.off ? S3.y : S3.x;
      let h = 0; const x = P3.x, z = P3.z; let y = P3.y;
      if (sc > 1e-3 && !(s.kind !== 'birch' && wetAt(x, z, -12))) { if (s.off) y -= s.off * S3.y; else y += 0.35; const sp = S[i]; const base = SP[sp][1];
        h = base * Math.min(1.35, Math.max(0.7, s.kind === 'pitch' ? 1 : sc / 1.05)) * (0.86 + 0.28 * RN[i]); }
      X[i] = x; Y[i] = y; Z[i] = z; H[i] = h; aT.setXYZW(i, x, y, z, h); }
    aT.needsUpdate = true; s.ver = im.instanceMatrix.version; FT.dirty = true; }
  function addSource(im, kind, off) {
    const s = {mesh: im, kind, off, start: N, n: im.count, ver: -1}; grow(N + s.n);
    for (let j = 0; j < s.n; j++) { const i = N + j; im.getMatrixAt(j, M4); M4.decompose(P3, Q4, S3); RN[i] = hash(P3.x, P3.z, 1); YW[i] = hash(P3.x, P3.z, 4) * 6.2832;
      S[i] = speciesFor(kind, P3.x, P3.z, i); aS.setXYZ(i, S[i], YW[i], RN[i]); stats.species[SP[S[i]][0]] = (stats.species[SP[S[i]][0]] || 0) + 1; }
    N += s.n; aS.needsUpdate = true; srcs.push(s); syncSource(s); rebuildGrid(); if (impGeo) impGeo.instanceCount = N;
    stats.sources[im.name + ':' + kind] = s.n; stats.trees = N; }
  function rebuildGrid() { grid = new Map(); for (let i = 0; i < N; i++) { const k = Math.floor(X[i] / GC) + ',' + Math.floor(Z[i] / GC); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); } }
  function scan() {
    let added = 0; const hide = [];
    W3D.root.traverse(o => { if (!o.isInstancedMesh) return; if (o.userData.fptDone) { if (o.visible && o.userData.fptHidden) o.visible = false; return; } if (o === impMesh || (o.name || '').startsWith('fptrees')) return;
      if (HIDE.test(o.name)) { o.userData.fptDone = 1; hide.push(o); const m = MAP.find(e => e[0] === o.name && e[1] === o.geometry.type); if (m && o.name !== 'trees-real') { addSource(o, m[2], m[3]); added++; } return; }
      const PT = W3D.parkInfo && W3D.parkInfo.trees; if (!o.name && PT && o.count === PT) { o.userData.fptDone = 1; hide.push(o); if (o.geometry.type === 'IcosahedronGeometry') { addSource(o, 'dec', 0); added++; } } });
    for (const o of hide) { o.visible = false; o.userData.fptHidden = 1; }
    for (const s of srcs) if (s.mesh.instanceMatrix.version !== s.ver) syncSource(s);
    return added; }

  /* ---------------- near LOD: real 3D models ---------------- */
  const NEAR = []; // per species: {parts: [{mesh, tris}], tris}
  function nearMaterial(src, sp, role) {
    const leaf = role === 'leaf', s = SP[sp];
    const m = new T.MeshLambertMaterial({map: src.map, normalMap: src.normalMap || null, vertexColors: !!src.vertexColors, alphaTest: leaf || role === 'fruit' ? 0.5 : 0, side: leaf ? T.DoubleSide : T.FrontSide});
    if (QUEST && leaf) m.alphaToCoverage = true; if (leaf) m.color.setScalar(GAIN[s[0]] || 1); else if (src.color) m.color.copy(src.color);
    const fall = new T.Color(s[4] || 0), hold = new T.Color(s[5] || 0);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, {uNear: uNear, uLeaf: U.uLeaf, uFall: U.uFall, uSnow: U.uSnow, fpT: U.fpT, fFall: {value: fall}, fHold: {value: hold}, fMarc: {value: s[3]}, fEver: {value: s[2]}});
      const head = 'uniform float uNear; uniform float uLeaf; uniform float uFall; uniform float uSnow; uniform float fpT; uniform vec3 fFall; uniform vec3 fHold; uniform float fMarc; uniform float fEver; varying float vDist; varying float vRnd; varying vec3 vLp;\n';
      sh.vertexShader = head + 'attribute float aRnd;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz; vRnd = aRnd; vLp = position;
        float sw = position.y * position.y * ${leaf ? '0.010' : '0.004'} * (0.6 + aRnd);
        transformed.x += sin(fpT * (0.9 + aRnd * 0.5) + ip.x * 0.05 + position.y * 2.0) * sw; transformed.z += cos(fpT * (0.7 + aRnd * 0.4) + ip.z * 0.05) * sw;
        ${leaf ? 'transformed += normal * sin(fpT * 3.1 + dot(position, vec3(31.0, 17.0, 23.0))) * 0.0012;' : ''}
        vDist = length((cameraPosition - ip).xz);`);
      sh.fragmentShader = head + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float fpf = smoothstep(uNear - ${FADE}.0, uNear, vDist); float dth = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (dth < fpf) discard;
        ${leaf ? `float lt = clamp(uLeaf * 1.25 - vRnd * 0.25, 0.0, 1.0); float dens = fEver > 0.5 ? 1.0 : max(lt, fMarc * (1.0 - lt));
        float hv = fract(sin(dot(floor(vLp * vec3(7.0, 9.0, 7.0)), vec3(12.9898, 78.233, 37.719)) + vRnd * 17.0) * 43758.5453); if (hv > dens) discard;
        float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, fFall * l * 2.4, uFall * (1.0 - fEver) * smoothstep(0.15, 0.8, fract(vRnd * 5.3) + 0.25));
        diffuseColor.rgb = mix(diffuseColor.rgb, fHold * (0.45 + l * 1.5), (1.0 - lt) * step(0.001, fMarc));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.93), uSnow * 0.5 * fEver * smoothstep(0.3, 0.9, vNormal.y));` : ''}
        diffuseColor.rgb *= 0.88 + 0.24 * fract(vRnd * 13.1);`)
        .replace('#include <normal_fragment_begin>', leaf ? THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection;/, '') : '#include <normal_fragment_begin>');
    };
    m.customProgramCacheKey = () => 'fptreesNear1' + role + sp;
    return addFill(m);
  }
  function floatGeo(geo, mtx) { // de-quantise and bake the node transform
    const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = geo.attributes[k]; if (!a) continue; const n = a.count, sz = a.itemSize, f = new Float32Array(n * sz);
      for (let i = 0; i < n; i++) { f[i * sz] = a.getX(i); if (sz > 1) f[i * sz + 1] = a.getY(i); if (sz > 2) f[i * sz + 2] = a.getZ(i); if (sz > 3) f[i * sz + 3] = a.getW(i); } g.setAttribute(k, new T.BufferAttribute(f, sz)); }
    if (geo.index) g.setIndex(geo.index.clone()); g.applyMatrix4(mtx); return g; }
  function buildNear() {
    let top = specGLB.scene; while (top.children.length === 1 && !SPI.hasOwnProperty(top.children[0].name)) top = top.children[0];
    top.updateMatrixWorld(true);
    for (const grp of top.children) { const sp = SPI[grp.name]; if (sp === undefined) continue; const inv = new T.Matrix4().copy(grp.matrixWorld).invert(); const E = {parts: [], tris: 0};
      grp.traverse(o => { if (!o.isMesh) return; const role = /_leaf/.test(o.name) ? 'leaf' : /_fruit/.test(o.name) ? 'fruit' : 'bark';
        const mtx = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); const g = floatGeo(o.geometry, mtx); const cap = LITE ? 40 : QUEST ? 90 : 220;
        g.setAttribute('aRnd', new T.InstancedBufferAttribute(new Float32Array(cap), 1));
        const im = new T.InstancedMesh(g, nearMaterial(o.material, sp, role), cap); im.count = 0; im.visible = false; im.frustumCulled = false; im.name = 'fptrees-near-' + o.name;
        if (HI && role === 'bark') im.castShadow = true;   // canopy casts no shadow: the scene's one sun shadow map is too coarse and made blocky black patches
        const tris = (g.index ? g.index.count : g.attributes.position.count) / 3; E.parts.push({mesh: im, tris}); E.tris += tris; root.add(im); });
      NEAR[sp] = E; }
  }
  let lastCam = null, nearList = [];
  function updateNear(cam) {
    if (!NEAR.length) return; const R = NEAR_R; const cx = Math.floor(cam.x / GC), cz = Math.floor(cam.z / GC), rc = Math.ceil(R / GC); const cand = [];
    for (let i = -rc; i <= rc; i++) for (let j = -rc; j <= rc; j++) { const a = grid.get((cx + i) + ',' + (cz + j)); if (!a) continue; for (const t of a) { if (H[t] < 0.01) continue; const d = Math.hypot(X[t] - cam.x, Z[t] - cam.z); if (d < R) cand.push(Math.floor(d * 16) * 1e6 + t); } }
    cand.sort((a, b) => a - b); let tris = 0, reff = R; const per = SP.map(() => []);
    for (const c of cand) { const t = c % 1e6, d = Math.floor(c / 1e6) / 16; const e = NEAR[S[t]]; if (!e) continue; if (tris + e.tris > BUDGET || per[S[t]].length >= e.parts[0].mesh.instanceMatrix.count) { reff = Math.max(10, d - 1); break; } tris += e.tris; per[S[t]].push(t); }
    const mm = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), Yax = new T.Vector3(0, 1, 0); let draws = 0, n = 0; nearList = [];
    for (let sp = 0; sp < SP.length; sp++) { const e = NEAR[sp]; if (!e) continue; const L = per[sp]; n += L.length;
      for (const part of e.parts) { const im = part.mesh, ar = im.geometry.attributes.aRnd;
        L.forEach((t, k) => { q.setFromAxisAngle(Yax, YW[t]); p.set(X[t], Y[t] - 0.25, Z[t]); s.setScalar(H[t]); mm.compose(p, q, s); im.setMatrixAt(k, mm); ar.setX(k, RN[t]); });
        im.count = L.length; im.visible = L.length > 0; im.instanceMatrix.needsUpdate = true; ar.needsUpdate = true; if (im.visible) draws++; }
      for (const t of L) nearList.push(t); }
    uNear.value = reff; stats.near = n; stats.nearTris = tris; stats.nearR = +reff.toFixed(1); stats.drawNear = draws;
    updateGround(cam);
  }

  /* ---------------- leaf litter + acorns under the nearest oaks ---------------- */
  let litter = null, acorns = null, litterTex = null;
  const OAKS = new Set([SPI['white-oak'], SPI['red-oak'], SPI['black-oak']]);
  function acornGeo() {
    const nut = new T.SphereGeometry(0.011, 7, 5); nut.scale(1, 1.45, 1); nut.translate(0, 0.012, 0);
    const cap = new T.SphereGeometry(0.0125, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.5); cap.scale(1, 0.7, 1); cap.translate(0, 0.022, 0);
    const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const parts = [col(nut.toNonIndexed(), 0x7a5228), col(cap.toNonIndexed(), 0x8c7a56)];
    const pos = [], nor = [], cl = []; for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); cl.push(...g.attributes.color.array); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); return g; }
  function updateGround(cam) {
    if (!litterTex) return; const oaks = nearList.filter(t => OAKS.has(S[t]) && Math.hypot(X[t] - cam.x, Z[t] - cam.z) < (QUEST ? 40 : 55) && !roadNear(X[t], Z[t], H[t] * 0.45 + 9) && roadD(X[t], Z[t]) > H[t] * 0.45 + 12).slice(0, LITE ? 4 : QUEST ? 9 : 16);
    const key = oaks.join(','); if (key === updateGround.k) return; updateGround.k = key;
    const pos = [], uv = [], idx = []; const RINGS = 4, SEG = 18; let v0 = 0;
    for (const t of oaks) { const r = H[t] * 0.42 * (0.85 + RN[t] * 0.3);
      for (let ri = 0; ri <= RINGS; ri++) for (let si = 0; si < (ri ? SEG : 1); si++) { const rr = r * ri / RINGS * (ri === RINGS ? 0.9 + 0.2 * hash(t, si, 7) : 1), a = si / SEG * 6.2832; const x = X[t] + Math.cos(a) * rr, z = Z[t] + Math.sin(a) * rr;
        pos.push(x, W3D.terrainH(x, z) + 0.06, z); uv.push(x / 3.2, z / 3.2, ri / RINGS); }
      for (let si = 0; si < SEG; si++) idx.push(v0, v0 + 1 + si, v0 + 1 + (si + 1) % SEG);
      for (let ri = 1; ri < RINGS; ri++) for (let si = 0; si < SEG; si++) { const a = v0 + 1 + (ri - 1) * SEG + si, b = v0 + 1 + (ri - 1) * SEG + (si + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, c, d, a, d, b); }
      v0 += 1 + RINGS * SEG; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv.filter((_, i) => i % 3 < 2), 2)); g.setAttribute('ring', new T.Float32BufferAttribute(uv.filter((_, i) => i % 3 === 2), 1)); g.setIndex(idx); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    if (!litter) { const m = new T.MeshLambertMaterial({map: litterTex, alphaTest: 0.5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
      m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float ring; varying float vRing;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRing = ring;');
        sh.fragmentShader = 'varying float vRing;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a = 1.0 - smoothstep(0.86, 1.0, vRing); diffuseColor.rgb *= 1.05;'); };
      m.customProgramCacheKey = () => 'fptreesLitter2'; addFill(m); litter = new T.Mesh(g, m); litter.name = 'fptrees-litter'; litter.frustumCulled = false; litter.receiveShadow = false; root.add(litter); }
    else { litter.geometry.dispose(); litter.geometry = g; }
    // acorns
    const per = LITE ? 30 : QUEST ? 60 : 110, n = oaks.length * per;
    if (!acorns || acorns.instanceMatrix.count < n) { if (acorns) { root.remove(acorns); acorns.dispose(); } acorns = new T.InstancedMesh(acornGeo(), new T.MeshLambertMaterial({vertexColors: true}), Math.max(n, 64)); acorns.name = 'fptrees-acorns'; acorns.frustumCulled = false; root.add(acorns); }
    const mm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(); let k = 0;
    for (const t of oaks) { const r = H[t] * 0.36; for (let j = 0; j < per; j++) { const a = hash(t, j, 21) * 6.2832, rr = Math.sqrt(hash(t, j, 22)) * r; const x = X[t] + Math.cos(a) * rr, z = Z[t] + Math.sin(a) * rr;
      e.set(hash(t, j, 23) > 0.5 ? Math.PI / 2 : 0.2, a * 3, 0); q.setFromEuler(e); const sc = 1.2 + hash(t, j, 24) * 0.6; s.set(sc, sc, sc); p.set(x, W3D.terrainH(x, z) + 0.012 * sc + 0.04, z); mm.compose(p, q, s); acorns.setMatrixAt(k++, mm); } }
    acorns.count = k; acorns.instanceMatrix.needsUpdate = true; stats.oaksLitter = oaks.length; stats.acorns = k; }

  /* ---------------- white-tailed deer ---------------- */
  const deer = []; let deerRoot = null;
  function cloneSkinned(src) { const clone = src.clone(true); const sb = new Map(), cb = new Map();
    (function par(a, b) { sb.set(b, a); cb.set(a, b); for (let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i]); })(src, clone);
    clone.traverse(n => { if (!n.isSkinnedMesh) return; const sm = sb.get(n); n.skeleton = new T.Skeleton(sm.skeleton.bones.map(b => cb.get(b)), sm.skeleton.boneInverses); n.bind(n.skeleton, sm.bindMatrix); });
    return clone; }
  function roadD(x, z) { const R = W3D.lakeRoad; if (!R || !R.pts || !R.pts.length) return 1e9; const P = R.pts, g = i => { const p = P[i]; return Array.isArray(p) ? p : [p.x, p.z !== undefined ? p.z : p.y]; };
    let best = 1e18; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = g(i), [bx, bz] = g(i + 1); if (Math.abs(ax - x) > 80 && Math.abs(bx - x) > 80) continue; const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - x, ez = az + dz * t - z, d = ex * ex + ez * ez; if (d < best) best = d; }
    return Math.sqrt(best); }
  let RV = null, RVkey = '';   // vertices of the street ribbons (streets.js 'road-ribbons'), so deer, litter and acorns stay off every road
  function refreshRoads() { const ms = []; W3D.root.traverse(o => { if (o.isMesh && o.name === 'road-ribbons' && o.geometry && o.geometry.attributes.position) ms.push(o); });
    const key = ms.length + ':' + ms.reduce((a, m) => a + m.geometry.attributes.position.count, 0); if (key === RVkey) return false; RVkey = key; RV = new Map(); const v = new T.Vector3();
    for (const m of ms) { m.updateWorldMatrix(true, false); const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); const k = Math.floor(v.x / 16) * 65537 + Math.floor(v.z / 16); let a = RV.get(k); if (!a) RV.set(k, a = []); a.push(v.x, v.z); } } return true; }
  function roadNear(x, z, R) { if (!RV) return false; const c = Math.ceil(R / 16), cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const a = RV.get((cx + i) * 65537 + cz + j); if (a) for (let k = 0; k < a.length; k += 2) if (Math.hypot(a[k] - x, a[k + 1] - z) < R) return true; } return false; }
  FT.roadNear = roadNear; FT.refreshRoads = refreshRoads;
  function okDeer(x, z) {
    if (!isFinite(W3D.terrainH(x, z)) || wetAt(x, z, -8) || roadD(x, z) < (W3D.lakeRoad && W3D.lakeRoad.halfWidth || 5.2) + 6 || roadNear(x, z, 15)) return false;
    for (const [a, b, r] of NODEER) if (Math.hypot(x - a, z - b) < r) return false;
    for (const k of (W3D.keepOut || [])) { if (!k || /lake road|King Philip St link/i.test(k.name || '')) continue; if (Math.hypot(x - k.x, z - k.z) < (k.r || 5) + 25) return false; }
    const h0 = W3D.terrainH(x, z), h1 = W3D.terrainH(x + 3, z), h2 = W3D.terrainH(x, z + 3); return Math.abs(h1 - h0) < 1.6 && Math.abs(h2 - h0) < 1.6; }
  let farTrees = null; // formal-garden / scrub-oak meshes that stay as they are: keep the glade clear of them
  function nearOtherTrees(x, z, R) { if (!farTrees) { farTrees = []; W3D.root.traverse(o => { if (o.isInstancedMesh && /^(palais-trees|trees-scruboak)$/.test(o.name || '')) { const m = new T.Matrix4(), v = new T.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); farTrees.push(v.x, v.z); } } }); }
    for (let i = 0; i < farTrees.length; i += 2) if (Math.hypot(farTrees[i] - x, farTrees[i + 1] - z) < R) return true; return false; }
  FT.okDeer = (x, z) => okDeer(x, z); FT.nearOther = (x, z, R) => nearOtherTrees(x, z, R);
  function chooseGlade() {
    for (const [x, z] of GLADES) { let ok = 0, n = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, r = 8 + (i % 3) * 9; n++; if (okDeer(x + Math.cos(a) * r, z + Math.sin(a) * r)) ok++; } if (ok / n > 0.7 && okDeer(x, z) && !nearOtherTrees(x, z, 90)) return {x, z}; }
    return null; }
  function deerMat(src) { const m = new T.MeshLambertMaterial({map: src.map, normalMap: src.normalMap || null}); return addFill(m); }
  function spawnDeer() {
    if (!glade || !deerGLB.buck || !deerGLB.doe) return; deerRoot = new T.Group(); deerRoot.name = 'fptrees-deer'; root.add(deerRoot);
    const mats = {}; const prep = (gl, k) => { gl.scene.traverse(o => { if (o.isMesh) { mats[k] = mats[k] || deerMat(o.material); o.material = mats[k]; o.frustumCulled = false; o.castShadow = HI; } }); };
    prep(deerGLB.buck, 'buck'); prep(deerGLB.doe, 'doe');
    const herd = [['buck', 1.32], ['buck', 1.28], ['buck', 1.22], ['doe', 1.12], ['doe', 1.15], ['doe', 1.1], ['doe', 1.14], ['doe', 1.08], ['doe', 1.12], ['fawn', 0.86], ['fawn', 0.9], ['fawn', 0.82]];
    const want = LITE ? 6 : herd.length; let seed = 7;
    for (let i = 0; i < want; i++) { const [kind, sc] = herd[i]; const gl = kind === 'buck' ? deerGLB.buck : deerGLB.doe; const o = cloneSkinned(gl.scene); o.scale.setScalar(sc);
      let x = glade.x, z = glade.z; for (let k = 0; k < 30; k++) { const a = hash(i, k, 31) * 6.2832, r = 4 + hash(i, k, 32) * 22; const px = glade.x + Math.cos(a) * r, pz = glade.z + Math.sin(a) * r; if (okDeer(px, pz)) { x = px; z = pz; break; } }
      const mx = new T.AnimationMixer(o); const clips = {}; for (const c of gl.animations) clips[c.name] = mx.clipAction(c);
      const d = {o, mx, clips, kind, sc, x, z, yaw: hash(i, 3, 33) * 6.2832, tx: x, tz: z, state: 'graze', t: 2 + hash(i, 4, 34) * 6, cur: null, phase: hash(i, 5, 35)};
      play(d, 'graze'); d.mx.update(d.phase * 5); o.position.set(x, W3D.terrainH(x, z), z); o.rotation.y = d.yaw; deerRoot.add(o); deer.push(d); }
    stats.deer = deer.length; }
  function play(d, name) { const a = d.clips[name]; if (!a || d.cur === a) return; a.reset(); a.play(); if (d.cur) d.cur.crossFadeTo(a, 0.4, false); d.cur = a; }
  function stepDeer(dt, cam) {
    let vis = 0;
    for (const d of deer) { const dist = Math.hypot(d.x - cam.x, d.z - cam.z); const on = dist < (LITE ? 90 : QUEST ? 130 : 200); d.o.visible = on; if (!on) continue; vis++;
      d.t -= dt;
      if (d.state === 'walk') { const dx = d.tx - d.x, dz = d.tz - d.z, L = Math.hypot(dx, dz);
        if (L < 0.4) { d.state = hash(d.x, d.z, 41) < 0.7 ? 'graze' : 'idle'; d.t = 4 + hash(d.x, d.z, 42) * 9; play(d, d.state); }
        else { const want = Math.atan2(dx, dz); let da = want - d.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); d.yaw += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
          const sp = 1.1 * d.sc * (Math.abs(da) > 0.8 ? 0.4 : 1); const nx = d.x + Math.sin(d.yaw) * sp * dt, nz = d.z + Math.cos(d.yaw) * sp * dt; if (okDeer(nx, nz)) { d.x = nx; d.z = nz; } else { d.tx = d.x; d.tz = d.z; } } }
      else if (d.t <= 0) { // next move: a short walk to another spot under the oaks, never far from the glade
        for (let k = 0; k < 8; k++) { const a = Math.random() * 6.2832, r = 3 + Math.random() * 9; let px = d.x + Math.cos(a) * r, pz = d.z + Math.sin(a) * r; if (Math.hypot(px - glade.x, pz - glade.z) > 34) { px = glade.x + (px - glade.x) * 0.5; pz = glade.z + (pz - glade.z) * 0.5; }
          if (okDeer(px, pz)) { d.tx = px; d.tz = pz; d.state = 'walk'; play(d, 'walk'); break; } }
        if (d.state !== 'walk') { d.t = 3; } }
      const y = W3D.terrainH(d.x, d.z); d.o.position.set(d.x, y, d.z); d.o.rotation.y = d.yaw;
      if (dist < 45 || (frame + deer.indexOf(d)) % 3 === 0) d.mx.update(dist < 45 ? dt : dt * 3); }
    stats.deerVisible = vis; }

  /* ---------------- spot + menu ---------------- */
  const KEY = 'oaks-deer', LABEL = 'Oak Glade: White Oaks, Red Oaks & Deer';
  const NAMES = ['oaks-deer', 'oak-glade', 'oaks', 'white-oaks', 'red-oaks', 'deer', 'white-tailed-deer', 'native-trees', 'forest', 'woods'];
  function spotPose() { if (!glade) return null; // stand at the glade edge, deer and oaks in front
    let best = null; for (let i = 0; i < 48; i++) { const a = (i % 16) / 16 * 6.2832, rr = 8 + Math.floor(i / 16) * 4, x = glade.x + Math.cos(a) * rr, z = glade.z + Math.sin(a) * rr; if (okDeer(x, z)) { let clear = true; for (let k = 0; k < N; k++) if (H[k] > 0 && Math.abs(X[k] - x) < 4.5 && Math.abs(Z[k] - z) < 4.5 && Math.hypot(X[k] - x, Z[k] - z) < 4.5) { clear = false; break; } if (!clear) continue; best = {x, z, yaw: Math.atan2(glade.x - x, glade.z - z) * 180 / Math.PI + 180}; break; } }
    return best || {x: glade.x - 20, z: glade.z, yaw: 270}; }
  // 5 deer in the near foreground, 8-20 m in front of the spot camera, under the oaks among the acorns; the rest stay in the glade
  function foreDeer(p) { const dx = glade.x - p.x, dz = glade.z - p.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, base = Math.atan2(fx, fz);
    const SL = [[9, -0.42], [11.5, 0.3], [14, -0.12], [16.5, 0.48], [19, 0.08]], order = [3, 0, 4, 9, 1];
    SL.forEach(([r, off], k) => { const d = deer[order[k] % deer.length]; if (!d) return;
      for (let j = 0; j < 12; j++) { const a = base + off + (j ? (hash(k, j, 61) - 0.5) * 0.5 : 0), rr = r + (j ? (hash(k, j, 62) - 0.5) * 3 : 0); const x = p.x + Math.sin(a) * rr, z = p.z + Math.cos(a) * rr;
        if (!okDeer(x, z)) continue; d.x = d.tx = x; d.z = d.tz = z; d.yaw = base + Math.PI / 2 * (k % 2 ? 1 : -1) + (hash(k, 7, 63) - 0.5) * 0.8; d.state = k === 2 ? 'idle' : 'graze'; if (d.cur && d.cur !== d.clips[d.state]) { d.cur.stop(); d.cur = null; } play(d, d.state); d.t = 40 + k * 8; break; } }); }
  function go() { const t = n => { if (!FT.ready || !glade) { if (n < 600) setTimeout(() => t(n + 1), 300); return; } const p = spotPose(); FT.pose = p;
    W3D.teleportTo(p.x, undefined, p.z, p.yaw); setTimeout(() => W3D.teleportTo(p.x, undefined, p.z, p.yaw), 900);
    const fg = n => { if (!deer.length) { if (n < 80) setTimeout(() => fg(n + 1), 500); return; } foreDeer(p); }; fg(0);
    try { if (W3D.toast) W3D.toast('Oak Glade: white oaks and red oaks with acorns underfoot, and white-tailed deer browsing beneath them', 6000); } catch (e) {} }; t(0); }
  try { if (Array.isArray(window.FP_OPENHERITAGE_MENU)) { const M = window.FP_OPENHERITAGE_MENU; if (!M.some(e => e[0] === KEY)) M.push([KEY, LABEL]); } } catch (e) {}
  function bootSpots() { if (!window.W3D || !W3D.spots) return setTimeout(bootSpots, 400); for (const n of NAMES) if (!W3D.spots[n]) W3D.spots[n] = go;
    const sp = (QS.get('spot') || '').toLowerCase(); if (NAMES.includes(sp)) { const w = n => { if (W3D.arrival && W3D.arrival.active && n < 200) return setTimeout(() => w(n + 1), 300); setTimeout(go, 800); }; w(0); }
    setTimeout(() => { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'); if (inbox && !document.querySelector('#ui button[data-w="' + KEY + '"]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = KEY; b.textContent = LABEL; b.addEventListener('click', e => { e.stopPropagation(); go(); }); inbox.appendChild(b); } }, 15000); }
  bootSpots();

  /* ---------------- boot ---------------- */
  let frame = 0, lastT = 0;
  function loadAll() {
    const tl = new T.TextureLoader(), L = new T.GLTFLoader(); const sz = LITE ? 128 : QUEST ? 192 : 256;
    const pj = fetch(BASE + 'atlas.json' + VER).then(r => r.json()).then(j => { J = j; });
    const pa = new Promise((res, rej) => { atlasTex = tl.load(BASE + 'atlas-' + sz + '.webp' + VER, res, undefined, rej); }).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; });
    litterTex = tl.load(BASE + 'litter-512.webp' + VER); litterTex.colorSpace = T.SRGBColorSpace; litterTex.wrapS = litterTex.wrapT = T.RepeatWrapping;
    return Promise.all([pj, pa]).then(() => {
      M4 = new T.Matrix4(); P3 = new T.Vector3(); Q4 = new T.Quaternion(); S3 = new T.Vector3();
      glade = chooseGlade(); stats.glade = glade && {x: glade.x, z: glade.z};
      grow(16384); buildImpostors(); scan(); FT.ready = true; FT.impostorsAt = Math.round(performance.now());
      console.log('[fptrees] impostors', N, 'trees,', Object.keys(stats.sources).join(' '), 'glade', JSON.stringify(stats.glade));
      L.load(BASE + 'species.glb' + VER, gl => { specGLB = gl; try { buildNear(); FT.dirty = true; console.log('[fptrees] near models ready'); } catch (e) { stats.errors.push('near ' + e.message); console.warn('[fptrees] near', e); } }, undefined, e => { stats.errors.push('species.glb'); console.warn('[fptrees] species.glb', e); });
      const dl = k => new Promise(res => L.load(BASE + 'whitetail-' + k + '.glb' + VER, gl => { deerGLB[k] = gl; res(); }, undefined, e => { stats.errors.push('deer ' + k); console.warn('[fptrees] deer', e); res(); }));
      Promise.all([dl('buck'), dl('doe')]).then(() => { try { spawnDeer(); } catch (e) { stats.errors.push('deer ' + e.message); console.warn('[fptrees] deer', e); } });
    });
  }
  let tries = 0;
  (function wait() {
    if (!window.W3D_READY || !window.W3D || !W3D.root || !W3D.terrainH || !window.THREE || !window.AFRAME) { if (++tries < 3000) setTimeout(wait, 200); return; }
    T = window.THREE; linkSeason(); root = new T.Group(); root.name = 'fptrees'; W3D.root.add(root);
    loadAll().catch(e => { stats.errors.push('load ' + (e && e.message || e)); console.warn('[fptrees] load', e); FT.on = false; });
    setInterval(() => { if (!FT.ready) return; try { linkSeason(); if (scan()) FT.dirty = true; if (refreshRoads()) updateGround.k = ''; } catch (e) { console.warn('[fptrees] scan', e); } }, 3000);
    AFRAME.registerComponent('fptrees-tick', {tick: function (t) { if (!FT.ready) return; const dt = Math.min(0.1, lastT ? (t - lastT) / 1000 : 0.016); lastT = t; frame++;
      const c = this.el.sceneEl.camera; if (!c) return; c.getWorldPosition(P3); const cam = {x: P3.x, z: P3.z};
      if (frame % 15 === 0 || FT.dirty) { if (FT.dirty || !lastCam || Math.hypot(cam.x - lastCam.x, cam.z - lastCam.z) > 3) { FT.dirty = false; lastCam = cam; updateNear(cam); } }
      if (frame % 10 === 0) updateFill(cam);
      if (deer.length) stepDeer(dt, cam); }});
    const sc = document.querySelector('a-scene'); if (sc) sc.setAttribute('fptrees-tick', '');
  })();
  FT.stats = () => Object.assign({}, stats, {uNear: uNear.value, season: window.W3D && W3D.season ? {leaf: W3D.season.leaf, fall: W3D.season.fall} : null});
  FT.glade = () => glade; FT.go = go; FT.deer = () => deer.map(d => ({kind: d.kind, x: +d.x.toFixed(1), z: +d.z.toFixed(1), state: d.state, vis: d.o.visible}));
  FT.treeAt = (x, z, r) => { const o = []; for (let i = 0; i < N; i++) if (H[i] > 0 && Math.hypot(X[i] - x, Z[i] - z) < (r || 30)) o.push({sp: SP[S[i]][0], x: +X[i].toFixed(1), z: +Z[i].toFixed(1), h: +H[i].toFixed(1)}); return o; };
  FT.countIn = (test) => { let n = 0; for (let i = 0; i < N; i++) if (H[i] > 0 && test(X[i], Z[i])) n++; return n; };
})();
