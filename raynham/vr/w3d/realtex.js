/* Real surface textures (Dec 7 2026: "add more textures so the shapes look more real").
   Additive, runtime only: finds existing meshes by name after the world is built and adds photo detail in their shaders
   (no geometry rebuilt, no new meshes, no new draw calls; 1 extra texture fetch on the patched surfaces).
   Textures: w3d/tex/real/*.webp (generated seamless tiles, 512-1024 px).
   - roads (road-ribbons): asphalt grain + patching in world XZ; painted lines kept
   - bridge decks: concrete grain
   - 3D houses (houses-*): lap-siding detail on walls (windows untouched), shingles on pitched roofs, gravel on flat roofs
   - tree trunks + bare limbs (trees, *trunk*): bark
   - shore benches / boardwalk wood: weathered boards; shore stones + path kerbs: fieldstone
   - Versailles garden hill (palais-hill), garden lawns (*lawn), parterres (*-mass:v, *parterre, *broderie; green parts only): green turns to real dormant late-fall grass while the season kit says the grass is dormant
     (W3D.seasonKit uDorm), paths get gravel grain. Spring / summer keep the original colours.
   Detail fades out with distance (no shimmer far away). ?notex=1 turns all of it off. */
(function () {
  'use strict';
  if (/[?&]notex=1/.test(location.search)) return;
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
  const DIR = '/raynham/vr/w3d/tex/real/', V = '?v=1';
  // linear-space mean colour of each tile (detail = tex / mean keeps the surface's own colour on average)
  const MEAN = {asphalt: [0.129, 0.126, 0.115], bark: [0.158, 0.132, 0.102], clapboard: [0.805, 0.797, 0.775], fallgrass: [0.174, 0.112, 0.054],
    fieldstone: [0.242, 0.226, 0.174], gravel: [0.222, 0.208, 0.172], shingles: [0.104, 0.106, 0.097], woodboards: [0.218, 0.175, 0.135]};
  const TEX = {};
  function tex(n) {
    if (TEX[n]) return TEX[n];
    const t = new THREE.TextureLoader().load(DIR + n + '.webp' + V);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : QUEST ? 4 : 8;
    return TEX[n] = t;
  }
  const mv = n => 'vec3(' + MEAN[n].map(x => x.toFixed(3)).join(',') + ')';
  const VDECL = 'varying vec3 rtW; varying vec3 rtN; varying vec3 rtL;\n';
  const VBODY = '\n{ vec4 rw = vec4(transformed, 1.0); vec3 rn = normal;\n#ifdef USE_INSTANCING\n rw = instanceMatrix * rw; rn = mat3(instanceMatrix) * rn;\n#endif\n' +
    ' rw = modelMatrix * rw; rtW = rw.xyz; rtN = mat3(modelMatrix) * rn; rtL = position; }\n';
  const FHEAD = 'varying vec3 rtW; varying vec3 rtN; varying vec3 rtL;\n' +
    'vec3 rtD(sampler2D t, vec2 uv, vec3 mean, float k) { return mix(vec3(1.0), texture2D(t, uv).rgb / mean, k); }\n' +
    'float rtFade(float a, float b) { return 1.0 - smoothstep(a, b, length(rtW - cameraPosition)); }\n';
  // GLSL per mode; runs after the material's own colour (map + vertex colours) is in diffuseColor
  const MODES = {
    road: {t: ['asphalt'], g: 'float k = 0.9 * rtFade(60.0, 260.0) * (1.0 - smoothstep(0.25, 0.5, dot(diffuseColor.rgb, vec3(0.33))));\n' +
      'vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * rtW.xz;\n' +
      'diffuseColor.rgb *= rtD(rt0, rtW.xz / 3.2, MEAN0, k) * mix(1.0, 0.9 + 0.2 * texture2D(rt0, q / 41.0).r / MEAN0.r * 0.5, k);'},
    concrete: {t: ['gravel'], g: 'diffuseColor.rgb *= rtD(rt0, rtW.xz / 2.0, MEAN0, 0.45 * rtFade(40.0, 200.0));'},
    house: {t: ['clapboard', 'shingles', 'gravel'], g:
      'vec3 n = normalize(rtN); float fd = rtFade(50.0, 320.0);\n' +
      'if (n.y < 0.45) { vec2 h = normalize(n.xz + vec2(1e-5)); vec2 uv = vec2(dot(rtW.xz, vec2(-h.y, h.x)), rtW.y) / 1.17;\n' +
      '  float side = 1.0;\n#ifdef USE_MAP\n  side = smoothstep(0.62, 0.78, texture2D(map, vMapUv).g);\n#endif\n' +
      '  diffuseColor.rgb *= rtD(rt0, uv, MEAN0, 0.9 * fd * side); }\n' +
      'else if (n.y < 0.97) { vec2 h = normalize(n.xz); float s = length(n.xz); vec2 uv = vec2(dot(rtW.xz, vec2(-h.y, h.x)), -dot(rtW.xz, h) * n.y + rtW.y * s) / 1.6;\n' +
      '  diffuseColor.rgb *= rtD(rt1, uv, MEAN1, 0.85 * fd); }\n' +
      'else { diffuseColor.rgb *= rtD(rt2, rtW.xz / 2.5, MEAN2, 0.6 * fd); }'},
    bark: {t: ['bark'], g: 'float a = atan(rtL.x, rtL.z) / 6.2832; diffuseColor.rgb *= rtD(rt0, vec2(a * 2.0, rtL.y / 1.4), MEAN0, 0.95 * rtFade(30.0, 140.0));'},
    wood: {t: ['woodboards'], g: 'vec3 n = abs(normalize(rtN + vec3(1e-5))); vec2 uv = n.y > max(n.x, n.z) ? rtW.xz : (n.x > n.z ? rtW.zy : rtW.xy);\n' +
      'diffuseColor.rgb *= rtD(rt0, uv / 1.2, MEAN0, 0.85 * rtFade(20.0, 120.0));'},
    stone: {t: ['fieldstone'], g: 'vec3 n = abs(normalize(rtN + vec3(1e-5))); vec2 uv = n.y > max(n.x, n.z) ? rtW.xz : (n.x > n.z ? rtW.zy : rtW.xy);\n' +
      'diffuseColor.rgb *= rtD(rt0, uv / 0.9, MEAN0, 0.8 * rtFade(20.0, 120.0));'},
    dormant: {t: ['fallgrass'], u: true, g:
      'vec3 c = diffuseColor.rgb; float green = smoothstep(0.015, 0.06, c.g - max(c.r, c.b));\n' +
      'vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * rtW.xz; vec3 fg = mix(texture2D(rt0, rtW.xz / 3.0).rgb, texture2D(rt0, q / 11.0).rgb, 0.35);\n' +
      'float lum = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.02); vec3 dorm = fg * (lum / dot(MEAN0, vec3(0.3, 0.59, 0.11))) * 0.85;\n' +
      'diffuseColor.rgb = mix(c, dorm, green * uDorm);'},
    hill: {t: ['fallgrass', 'gravel'], u: true, g:
      'vec3 c = diffuseColor.rgb; float green = smoothstep(0.015, 0.06, c.g - max(c.r, c.b));\n' +
      'vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * rtW.xz; vec3 fg = mix(texture2D(rt0, rtW.xz / 3.0).rgb, texture2D(rt0, q / 11.0).rgb, 0.35);\n' +
      'float lum = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.02); vec3 dorm = fg * (lum / dot(MEAN0, vec3(0.3, 0.59, 0.11))) * 0.85;\n' +
      'c = mix(c, dorm, green * uDorm * (1.0 - uSnow * 0.0));\n' +
      'c *= mix(rtD(rt1, rtW.xz / 2.2, MEAN1, 0.55 * rtFade(40.0, 200.0)), vec3(1.0), green);\n' +
      'diffuseColor.rgb = c;'}
  };
  const done = new WeakSet(); let count = {};
  function patch(mat, mode) {
    if (!mat || done.has(mat) || mat.userData.rtMode) return; const M = MODES[mode]; if (!M) return;
    done.add(mat); mat.userData.rtMode = mode; count[mode] = (count[mode] || 0) + 1;
    const ob = mat.onBeforeCompile, oc = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      if (ob) ob.call(this, sh, r);
      M.t.forEach((n, i) => { sh.uniforms['rt' + i] = {value: tex(n)}; });
      const SK = W3D.seasonKit; if (M.u) { sh.uniforms.uDorm = SK ? SK.U.uDorm : {value: 1}; sh.uniforms.uSnow = SK ? SK.U.uSnow : {value: 0}; }
      let decl = FHEAD + M.t.map((n, i) => 'uniform sampler2D rt' + i + ';\n#define MEAN' + i + ' ' + mv(n) + '\n').join('');
      if (M.u && !/uniform float uDorm/.test(sh.fragmentShader)) decl += 'uniform float uDorm;\n'; if (M.u && !/uniform float uSnow/.test(sh.fragmentShader)) decl += 'uniform float uSnow;\n';
      sh.vertexShader = VDECL + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + VBODY);
      const hook = sh.fragmentShader.includes('#include <color_fragment>') ? '#include <color_fragment>' : '#include <map_fragment>';
      sh.fragmentShader = decl + sh.fragmentShader.replace(hook, hook + '\n{\n' + M.g + '\n}\n');
    };
    mat.customProgramCacheKey = function () { return (oc ? oc.call(mat) : '') + '|rt-' + mode; };
    mat.needsUpdate = true;
  }
  const mats = o => Array.isArray(o.material) ? o.material : [o.material];
  function brownish(m) { const c = m.color; return c && !m.map && c.r > c.g && c.g >= c.b * 0.95 && c.r < 0.6 && c.r > 0.05; }
  function classify(o) {
    const n = o.name || '';
    if (n === 'road-ribbons') return 'road';
    if (n === 'bridge-decks') return 'concrete';
    if (/^houses-?/.test(n) && !/dunkin|flag|menu|barista/.test(n)) { const m = o.material; return m && !Array.isArray(m) && m.vertexColors ? 'house' : null; }
    if (n === 'trees' || /trunk/i.test(n)) return mats(o).every(brownish) ? 'bark' : null;
    if (/^(shore-bench|shore-bench-legs|vh-wood|shore-boardwalk|boardwalk|footbridge)$/.test(n)) return mats(o).every(m => !m.map) ? 'wood' : null;
    if (/^(shore-stone|vesta-path-kerb)$/.test(n)) return mats(o).every(m => !m.map) ? 'stone' : null;
    if (n === 'palais-hill' || /(^|[-:])lawn$/.test(n)) return 'hill';
    if (/-mass:v$|(^|[-:])(parterre|broderie)$/.test(n)) return 'dormant';   // garden parterres: only green turns dormant, stone / paths untouched
    return null;
  }
  function scan() {
    const root = W3D.root; if (!root || !root.parent) return;
    root.parent.traverse(o => { if (!o.isMesh || !o.material) return; const mode = classify(o); if (mode) mats(o).forEach(m => patch(m, mode)); });
  }
  function start() {
    scan(); console.log('realtex: patched', JSON.stringify(count));
    setInterval(scan, 8000);   // houses / shore / gardens that build later (cheap: one traverse, already-patched materials skipped)
    W3D.realTex = {scan, count: () => count, MODES};
  }
  (function wait() { if (window.W3D_READY && W3D.root) start(); else setTimeout(wait, 500); })();
})();
