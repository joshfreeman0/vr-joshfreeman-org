/* Raynham shared animal models (Dec 2026).
   Real textured animal models (CC0, mint.gg free model library) drawn as one InstancedMesh per species.
   Walking legs are a tiny vertex-shader swing (legs found automatically under the belly), so every
   animal of a species costs one draw call. Fish are photo-textured, thickness-mapped meshes with a tail wiggle. */
(function () {
  if (window.FPAnimals) return;
  const BASE = '/raynham/vr/w3d/animals/', VER = 'v=1';
  const T = () => window.THREE || (window.AFRAME && AFRAME.THREE);
  const U = {uFPT: {value: 0}};
  let loader = null; const cache = {};
  const t0 = performance.now(); (function tick() { U.uFPT.value = (performance.now() - t0) / 1000; requestAnimationFrame(tick); })();

  function patch(mat, mode) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uFPT = U.uFPT;
      sh.vertexShader = 'uniform float uFPT;\nattribute vec4 aLeg;\nattribute vec3 aAnim;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (mode === 'fish' ?
        '{ float tl = clamp((aLeg.y - transformed.x) / aLeg.z, 0.0, 1.0); transformed.z += sin(uFPT * aAnim.z + aAnim.x - transformed.x * aLeg.w) * aAnim.y * tl * tl * aLeg.z * 0.22; }' :
        'if (aLeg.w > 0.5) { float w = clamp((aLeg.y - transformed.y) / max(0.001, aLeg.y * 0.2), 0.0, 1.0); float an = aAnim.y * 0.42 * sin(uFPT * aAnim.z + aAnim.x + aLeg.x) * w; float c = cos(an), s = sin(an); vec2 p = transformed.yz - aLeg.yz; transformed.yz = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + aLeg.yz; }'));
    };
    mat.customProgramCacheKey = () => 'fpanim-' + mode;
    return mat;
  }
  /* legs: vertices below the belly, grouped front/back and left/right, pivot above each paw */
  function legify(geo, legs) {
    const P = geo.attributes.position, n = P.count, L = new Float32Array(n * 4);
    if (!legs) { geo.setAttribute('aLeg', new (T().BufferAttribute)(L, 4)); return; }
    geo.computeBoundingBox(); const bb = geo.boundingBox, H = bb.max.y, W = bb.max.x - bb.min.x, Lz = bb.max.z - bb.min.z, zc = (bb.max.z + bb.min.z) / 2;
    // belly height: lowest vertex in the middle of the torso, away from the legs
    let belly = H;
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(z - zc) < Lz * (legs === 2 ? 0.12 : 0.1) && Math.abs(x) < W * 0.12 && y > H * 0.04) belly = Math.min(belly, y); }
    const hip = Math.min(belly * 0.96, H * 0.62);
    // paws: z positions of feet clusters
    let zf = -1e9, zb = 1e9; for (let i = 0; i < n; i++) { const y = P.getY(i); if (y < H * 0.06) { const z = P.getZ(i); zf = Math.max(zf, z); zb = Math.min(zb, z); } }
    const zm = (zf + zb) / 2, acc = {}; const key = (x, z) => legs === 2 ? (x > 0 ? 'L' : 'R') : (z > zm ? 'F' : 'B') + (x > 0 ? 'L' : 'R');
    for (let i = 0; i < n; i++) { const y = P.getY(i); if (y < H * 0.12) { const k = key(P.getX(i), P.getZ(i)); const a = acc[k] || (acc[k] = [0, 0]); a[0] += P.getZ(i); a[1]++; } }
    const ph = {FL: 0, BR: 0, FR: Math.PI, BL: Math.PI, L: 0, R: Math.PI};
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y >= hip) continue;
      if (legs === 4 && (z < zb - Lz * 0.06 || z > zf + Lz * 0.06)) continue;   // hanging tail / chin
      const k = key(x, z), a = acc[k]; if (!a) continue; L[i * 4] = ph[k]; L[i * 4 + 1] = hip; L[i * 4 + 2] = a[0] / a[1]; L[i * 4 + 3] = 1; }
    geo.setAttribute('aLeg', new (T().BufferAttribute)(L, 4)); geo.userData.hip = hip; }

  function load(name, legs) {
    const key = name + ':' + (legs || 0);
    if (cache[key]) return cache[key];
    const THREE = T(); if (!loader) loader = new THREE.GLTFLoader();
    return (cache[key] = new Promise((res, rej) => loader.load(BASE + name + '.glb?' + VER, gl => {
      let mesh = null; gl.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); if (!mesh) return rej(new Error('no mesh ' + name));
      mesh.updateWorldMatrix(true, false); const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
      legify(geo, legs || 0); geo.computeBoundingSphere();
      const sm = mesh.material, m = new THREE.MeshLambertMaterial({map: sm.map || null, normalMap: sm.normalMap || null, color: 0xffffff});
      if (m.map) { m.map.anisotropy = 2; }
      patch(m, 'quad'); res({geo, mat: m, name, size: (geo.computeBoundingBox(), geo.boundingBox.getSize(new THREE.Vector3()))});
    }, undefined, rej)));
  }
  /* one InstancedMesh per species: cap instances, per-instance tint + walk phase/amplitude/frequency */
  function instanced(src, cap) {
    const THREE = T(), im = new THREE.InstancedMesh(src.geo, src.mat, cap); im.frustumCulled = false; im.count = 0;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const an = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); an.setUsage(THREE.DynamicDrawUsage); im.geometry = src.geo.clone(); im.geometry.setAttribute('aAnim', an);
    const c = new THREE.Color(1, 1, 1); for (let i = 0; i < cap; i++) im.setColorAt(i, c); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
    im.userData.anim = an; im.name = 'fpanimals-' + src.name; return im; }

  /* ---- fish: thickness-mapped photo cutouts, +X forward, 1 m long before scaling ---- */
  let fishTex = null;
  function fishGeo(meta, GX, GY) {
    const THREE = T(), m = meta, asp = m.asp, uv = m.uv, D = m.d, A = m.a, pos = [], uvs = [], legA = [], idx = [];
    const thick = Math.min(0.11, 0.05 + asp * 0.12);
    for (const side of [1, -1]) { const base = pos.length / 3;
      for (let gy = 0; gy <= GY; gy++) for (let gx = 0; gx <= GX; gx++) { const u = gx / GX, v = gy / GY, d = D[gy * (GX + 1) + gx];
        pos.push(u - 0.5, (0.5 - v) * asp, side * thick * Math.sqrt(Math.max(0, d)) ); uvs.push(uv[0] + u * uv[2], uv[1] + (1 - v) * uv[3]); legA.push(0, 0.2, 0.75, 9); }
      for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) { const a = gy * (GX + 1) + gx, b = a + 1, c = a + GX + 1, d = c + 1;
        if (A[a] === '0' && A[b] === '0' && A[c] === '0' && A[d] === '0') continue;
        if (side > 0) idx.push(base + a, base + c, base + b, base + b, base + c, base + d); else idx.push(base + a, base + b, base + c, base + b, base + d, base + c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('aLeg', new THREE.Float32BufferAttribute(legA, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  function fishMaterial(opts) {
    const THREE = T(); if (!fishTex) { fishTex = new THREE.TextureLoader().load(BASE + 'fish-atlas.webp?' + VER); fishTex.colorSpace = THREE.SRGBColorSpace; fishTex.anisotropy = 2; }
    const m = new THREE.MeshLambertMaterial(Object.assign({map: fishTex, alphaTest: 0.5, side: THREE.DoubleSide}, opts || {})); return patch(m, 'fish'); }

  window.FPAnimals = {load, instanced, fishGeo, fishMaterial, uniforms: U, base: BASE, license: 'CC0 1.0 (mint.gg free model library); fish textures generated for Raynham'};
})();
