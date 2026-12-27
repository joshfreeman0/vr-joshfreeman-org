/* Raynham Museum: Pondside Multi-Artist Gallery (Dec 1 2026). A second building beside the Raynham Art Gallery, between the
   gallery and the pond: the North Gallery wing (north room, the artist's own drawings, paintings and digital works - real artwork only, no
   stand-ins) and four Visiting Artist Galleries (south alcoves) for other artists, each shown only with the artist's consent.
   Manifest: /raynham/vr/gallery/wings.json (artists[] + visiting[] slots; images in /raynham/vr/gallery/<dir> with 256 px thumbnails in <dir>t/).
   Public site, family-friendly, no private zone nearby. Local frame: u = world x - AX (east), v = world z - AZ (south).
   Spots: north-gallery, multi-artist-gallery, visiting-artists, pondside-museum. Debug: FP_GALLERYWINGS.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const AX = 9288, AZ = -2283, BASE = '/raynham/vr/gallery/';   // Dec 2 2026 (the owner t1246u): Museum & Civic Campus by the Bridgewater prison
  const onPatch = () => !!(W3D.patchH && W3D.patchH(AX, AZ) !== null);   // build only on the loaded Bridgewater detail terrain (launch.js), so the floor sits on the real ground
  const pull = () => { if (site || pull.t || !window.W3D_READY || !W3D.teleportTo || (W3D.patchH && W3D.patchH(AX, AZ) !== null) || (W3D.arrival && W3D.arrival.active)) return; pull.t = 1; W3D.teleportTo(AX - 30, undefined, AZ, -90); setTimeout(() => { pull.t = 0; }, 9000); };   // Museum Campus by the Bridgewater prison: bring the Bridgewater terrain in first

  const U0 = -24, U1 = 24, V0 = -24, V1 = 24, WH = 4.6, TK = 0.4, EYE = 1.62, f = TK / 2;
  const QS = new URLSearchParams(location.search);
  const MENU = [['multi-artist-gallery', 'Art Museum & Exhibition Hall']];
  window.FP_GALLERYWINGS_MENU = MENU;   // menutabs.js files these under Go to > Raynham
  const ALIASES = {'north-gallery': 'north-gallery', 'north-wing': 'north-gallery', 'guest-artist': 'north-gallery',
    'multi-artist-gallery': 'multi-artist-gallery', 'multi-artist': 'multi-artist-gallery', 'artists-gallery': 'multi-artist-gallery', 'artist-directory': 'multi-artist-gallery',
    'visiting-artists': 'visiting-artists', 'visiting-artist-gallery': 'visiting-artists', 'visiting-gallery': 'visiting-artists',
    'pondside-museum': 'pondside-museum', 'fowling-pond-museum': 'pondside-museum', 'pondside-gallery': 'pondside-museum'};
  let site = null, GY = 19, ART = [], stats = {};
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 3500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const X = u => AX + u, Z = v => AZ + v;
  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* merged vertex-coloured box kit: the whole shell is one draw call */
  function kit(T) {
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    function g(geo, color, x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, sc);
      const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); n.applyMatrix4(m4); parts.push([n, new T.Color(color)]); }
    const box = (x0, x1, y0, y1, z0, z1, color) => g(new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    function build() { let n = 0; parts.forEach(([p]) => { n += p.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      parts.forEach(([p, c]) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); const na = p.attributes.normal.array;
        for (let i = 0; i < p.attributes.position.count; i++) { const nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
          const k = ny > 0.5 ? 1.0 : ny < -0.5 ? 0.86 : (Math.abs(nx) > Math.abs(nz) ? 0.93 : 0.82);
          col[(o + i) * 3] = c.r * k; col[(o + i) * 3 + 1] = c.g * k; col[(o + i) * 3 + 2] = c.b * k; }
        o += p.attributes.position.count; p.dispose(); });
      parts.length = 0; const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      out.setAttribute('color', new T.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out; }
    return {g, box, build};
  }
  function floorTex(T) {   // pale oak boards
    const c = cnv(512, 512), x = c.getContext('2d'); let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 8; i++) { const t = 0.9 + r() * 0.2; x.fillStyle = 'rgb(' + [226 * t, 204 * t, 168 * t].map(b => Math.min(255, b | 0)).join(',') + ')'; x.fillRect(0, i * 64, 512, 64);
      for (let k = 0; k < 34; k++) { x.strokeStyle = 'rgba(120,85,45,' + (0.04 + r() * 0.08) + ')'; x.beginPath(); const yy = i * 64 + r() * 64; x.moveTo(0, yy); x.lineTo(512, yy + (r() - 0.5) * 4); x.stroke(); }
      x.fillStyle = 'rgba(80,55,25,0.45)'; x.fillRect(0, i * 64, 512, 1.5); const off = r() * 400; x.fillRect(off, i * 64, 1.5, 64); x.fillRect((off + 250) % 512, i * 64, 1.5, 64); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; return t;
  }
  /* text plate: lines = [{t, size, color, bold, italic}] */
  function plate(T, lines, w, h, o) {
    o = o || {}; const px = o.px || 230, k = px / 160, c = cnv(Math.round(w * px), Math.round(h * px)), x = c.getContext('2d');
    x.fillStyle = o.bg || '#f4f1ea'; x.fillRect(0, 0, c.width, c.height);
    if (o.border !== false) { x.strokeStyle = o.line || '#b8975a'; x.lineWidth = 5 * k; x.strokeRect(8 * k, 8 * k, c.width - 16 * k, c.height - 16 * k); }
    const total = lines.reduce((a, l) => a + (l.size || 30) * k * 1.3, 0); let y = (c.height - total) / 2;
    lines.forEach(l => { let sz = (l.size || 30) * k; const fnt = () => x.font = (l.italic ? 'italic ' : '') + (l.bold ? '700 ' : '400 ') + sz + 'px Georgia, "Times New Roman", serif'; x.fillStyle = l.color || '#1d1b18';
      x.textAlign = o.left ? 'left' : 'center'; x.textBaseline = 'top'; let txt = l.t || '';
      fnt(); for (let sh = 0; sh < 8 && x.measureText(txt).width > c.width - 48 * k; sh++) { sz *= 0.94; fnt(); }
      while (x.measureText(txt).width > c.width - 48 * k && txt.length > 4) txt = txt.slice(0, -2); if (txt !== l.t) txt = txt.replace(/\s+$/, '') + '…';
      x.fillText(txt, o.left ? 30 * k : c.width / 2, y); y += sz * 1.3; });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); m.userData.gallery = 1; return m;
  }

  /* hanging walls: start (u,v), direction along the wall, normal into the room */
  const seg = (u, v, du, dv, nu, nv, len, room) => ({u, v, du, dv, nu, nv, len, room});
  const ALC = [[-24, -12], [-12, 0], [0, 12], [12, 24]];   // visiting alcoves (u ranges), v 4..24
  function chrisWalls() {
    const S = [];
    S.push(seg(-24, -24 + f, 1, 0, 0, 1, 48, 'north'));          // north wall, west -> east
    S.push(seg(24 - f, -24, 0, 1, -1, 0, 20, 'north'));           // east wall, north -> south
    for (const pu of [8, -8]) { S.push(seg(pu + f, -9, 0, -1, 1, 0, 9, 'north')); S.push(seg(pu - f, -18, 0, 1, -1, 0, 9, 'north')); }   // freestanding panels v -18..-9
    S.push(seg(24, -4 - f, -1, 0, 0, -1, 20, 'north'));           // corridor wall (wing side), east part u 24 -> 4
    S.push(seg(-4, -4 - f, -1, 0, 0, -1, 20, 'north'));           // corridor wall, west part u -4 -> -24
    S.push(seg(-24 + f, -4, 0, -1, 1, 0, 20, 'north'));           // west wall, south -> north
    return S;
  }
  function alcoveWalls(a, b, room) {
    return [seg(a, 24 - f, 1, 0, 0, -1, b - a, room), seg(a + f, 4, 0, 1, 1, 0, 20, room), seg(b - f, 24, 0, -1, -1, 0, 20, room)];
  }
  function place(items, segs, maxH, maxW, gap) {
    const out = []; let si = 0, off = 0; const M = 1.1;
    const dim = it => { const a = it.w / it.h; const h = Math.min(maxH, maxW / a); return {w: h * a, h}; };
    for (const it of items) { const d = dim(it);
      while (si < segs.length) { const s = segs[si]; const start = off === 0 ? M : off + gap;
        if (start + d.w <= s.len - M) { out.push({it, u: s.u + s.du * (start + d.w / 2), v: s.v + s.dv * (start + d.w / 2), nu: s.nu, nv: s.nv, w: d.w, h: d.h, room: s.room}); off = start + d.w; break; }
        si++; off = 0; }
      if (si >= segs.length) break; }
    return out;
  }

  function build(data) {
    if (site || !W3D.root || typeof THREE === 'undefined') return;
    const T = THREE, K = kit(T);
    let gmax = -1e9, gmin = 1e9;
    for (let u = U0 - 10; u <= U1 + 8; u += 3) for (let v = V0 - 3; v <= V1 + 3; v += 3) { const h = tH(X(u), Z(v)); gmax = Math.max(gmax, h); gmin = Math.min(gmin, h); }
    const gal = window.FP_GALLERY && FP_GALLERY.built && FP_GALLERY.built() && FP_GALLERY.gy ? FP_GALLERY.gy() : 19.74;   // 19.74 = the Art Gallery's settled floor, used when the museum is built first (direct link)
    GY = Math.max(gmax + 0.45, gal && Math.abs(gal - gmax) < 2.5 ? gal : 0);
    const grp = new T.Group(); grp.name = 'gallery-wings'; grp.userData.gallery = 1; grp.position.set(AX, GY, AZ);
    const WHITE = 0xf6f3ec, STONE = 0xede6d6, TRIM = 0xcdc3ad, DARK = 0x2a2119, RAIL = 0x2b2b2e, WOOD = 0x7b522f, PAVE = 0xd3ccbc, NAVY = 0x1f2a44;
    const F = W3D.floors = W3D.floors || [], WL = W3D.walls = W3D.walls || [], added = {floors: [], walls: []};
    const fl = (u0, u1, v0, v1, y) => { const o = {x0: X(u0), x1: X(u1), z0: Z(v0), z1: Z(v1), y}; F.push(o); added.floors.push(o); };
    const wa = (u0, u1, v0, v1, h) => { const o = {x0: X(Math.min(u0, u1)), x1: X(Math.max(u0, u1)), z0: Z(Math.min(v0, v1)), z1: Z(Math.max(v0, v1)), y0: GY, y1: GY + (h || WH)}; WL.push(o); added.walls.push(o); };
    function wallV(u, a, b, gaps, h, col) { const pts = [a]; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(g => pts.push(g[0], g[1])); pts.push(b);
      for (let i = 0; i < pts.length; i += 2) { const s0 = pts[i], s1 = pts[i + 1]; if (s1 - s0 < 0.05) continue; K.box(u - TK / 2, u + TK / 2, 0, h, s0, s1, col); wa(u - TK / 2, u + TK / 2, s0, s1, h); }
      gaps.forEach(g => K.box(u - TK / 2, u + TK / 2, 3.4, Math.min(h, WH), g[0], g[1], col)); }
    function wallU(v, a, b, gaps, h, col) { const pts = [a]; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(g => pts.push(g[0], g[1])); pts.push(b);
      for (let i = 0; i < pts.length; i += 2) { const s0 = pts[i], s1 = pts[i + 1]; if (s1 - s0 < 0.05) continue; K.box(s0, s1, 0, h, v - TK / 2, v + TK / 2, col); wa(s0, s1, v - TK / 2, v + TK / 2, h); }
      gaps.forEach(g => K.box(g[0], g[1], 3.4, Math.min(h, WH), v - TK / 2, v + TK / 2, col)); }

    /* plinth, outer walls (doors east to the courtyard and west to the pond terrace), cornice, roof with a lantern over the corridor */
    K.box(U0 - 0.6, U1 + 0.6, gmin - 2.5 - GY, -0.03, V0 - 0.6, V1 + 0.6, 0xbfb6a2);
    const OW = WH + 0.9;
    wallU(V0, U0, U1, [], OW, STONE); wallU(V1, U0, U1, [], OW, STONE);
    wallV(U0, V0, V1, [[-2.5, 2.5]], OW, STONE); wallV(U1, V0, V1, [[-2.5, 2.5]], OW, STONE);
    for (const uu of [U0, U1]) K.box(uu - TK / 2, uu + TK / 2, WH, OW, -2.5, 2.5, STONE);
    K.box(U0 - 0.35, U1 + 0.35, OW, OW + 0.3, V0 - 0.35, V0 + 0.15, TRIM); K.box(U0 - 0.35, U1 + 0.35, OW, OW + 0.3, V1 - 0.15, V1 + 0.35, TRIM);
    K.box(U0 - 0.35, U0 + 0.15, OW, OW + 0.3, V0, V1, TRIM); K.box(U1 - 0.15, U1 + 0.35, OW, OW + 0.3, V0, V1, TRIM);
    K.box(U0 - 0.25, U1 + 0.25, 0.9, 1.1, V0 - 0.25, V0, TRIM); K.box(U0 - 0.25, U1 + 0.25, 0.9, 1.1, V1, V1 + 0.25, TRIM);
    K.box(U0, U1, WH, WH + 0.25, V0, -4, WHITE); K.box(U0, U1, WH, WH + 0.25, 4, V1, WHITE);
    K.box(U0, U1, WH + 1.3, WH + 1.5, -4.2, 4.2, WHITE);                                       // lantern roof over the corridor
    for (const vv of [-4, 4]) { K.box(U0, U1, WH, WH + 0.25, vv - 0.2, vv + 0.2, WHITE); for (let u = U0; u <= U1; u += 3) K.box(u - 0.08, u + 0.08, WH + 0.25, WH + 1.3, vv - 0.08, vv + 0.08, 0xe9e4d8); }
    K.box(U0, U1, WH + 0.25, WH + 1.3, -4.02, -3.98, 0xcfe0ea); K.box(U0, U1, WH + 0.25, WH + 1.3, 3.98, 4.02, 0xcfe0ea);   // clerestory glass
    // exterior windows (north and south faces)
    for (const fixed of [V0 - TK / 2, V1 + TK / 2]) for (let u = U0 + 4; u < U1 - 3; u += 6) { K.box(u - 1.0, u + 1.0, 1.4, 3.9, fixed - 0.06, fixed + 0.06, 0xf0ece0); K.box(u - 0.85, u + 0.85, 1.55, 3.75, fixed - 0.09, fixed + 0.09, 0x6f8294); }

    /* interior: corridor walls (v = -4 wing side, v = +4 alcoves), alcove partitions, freestanding panels in the North Gallery wing */
    wallU(-4, U0 + TK / 2, U1 - TK / 2, [[-4, 4]], WH, WHITE);
    wallU(4, U0 + TK / 2, U1 - TK / 2, ALC.map(([a, b]) => [(a + b) / 2 - 2.2, (a + b) / 2 + 2.2]), WH, WHITE);
    for (const pu of [-12, 0, 12]) wallV(pu, 4 + TK / 2, V1 - TK / 2, [], WH, WHITE);
    for (const pu of [-8, 8]) { K.box(pu - TK / 2, pu + TK / 2, 0, 3.6, -18, -9, WHITE); wa(pu - TK / 2, pu + TK / 2, -18, -9, 3.6); }
    const skirt = (u0, u1, v0, v1) => K.box(u0, u1, 0, 0.14, v0, v1, 0xd9d2c2);
    skirt(U0 + f, U1 - f, V0 + f, V0 + f + 0.03); skirt(U0 + f, U1 - f, V1 - f - 0.03, V1 - f);

    /* floors: oak inside, stone paving on the pond terrace (west) and the courtyard (east, towards the Art Gallery) */
    const ft = floorTex(T); ft.repeat.set((U1 - U0) / 4, (V1 - V0) / 4);
    const floor = new T.Mesh(new T.PlaneGeometry(U1 - U0 - TK, V1 - V0 - TK), new T.MeshBasicMaterial({map: ft, color: 0xe2dccf})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.03, 0); grp.add(floor);
    fl(U0 + f, U1 - f, V0 + f, V1 - f, GY + 0.03);
    K.box(-22, 22, 0.03, 0.045, -1.6, 1.6, 0x1f3a5a);                                          // corridor runner
    const gB = Math.max(gmin, Math.min(gmax, tH(X(U0 - 8), Z(0))));
    // pond terrace
    K.box(U0 - 7, U0, gmin - 2.5 - GY, 0, -9, 9, PAVE); fl(U0 - 7, U0, -9, 9, GY);
    for (let i = 1, y = GY; y - 0.18 > gB - 0.05 && i < 30; i++) { y = GY - 0.18 * i; const a = U0 - 7 - 0.45 * i; K.box(a, a + 0.45, gmin - 2.5 - GY, y - GY, -6, 6, PAVE); fl(a, a + 0.45, -6, 6, y); }
    for (const vv of [-8.6, 8.6]) { K.box(U0 - 7, U0, 0, 0.95, vv - 0.06, vv + 0.06, RAIL); wa(U0 - 7, U0, vv - 0.1, vv + 0.1, 1.0); }
    // courtyard (between this building and the Art Gallery), garden beds and a path south
    K.box(U1, U1 + 9.4, gmin - 2.5 - GY, 0, -24, 24, PAVE); fl(U1, U1 + 9.4, -24, 24, GY);
    for (const vv of [-16, -8, 8, 16]) K.box(U1 + 2.2, U1 + 7.2, 0, 0.35, vv - 2.2, vv + 2.2, 0x4f6b3a);
    const gS = tH(X(U1 + 4.7), Z(V1 + 6));
    for (let i = 1, y = GY; y - 0.18 > gS - 0.05 && i < 30; i++) { y = GY - 0.18 * i; const b = V1 + 0.45 * i; K.box(U1 + 1, U1 + 8.4, gmin - 2.5 - GY, y - GY, b - 0.45, b, PAVE); fl(U1 + 1, U1 + 8.4, b - 0.45, b, y); }

    /* hang the work */
    const artists = (data.artists || []).filter(a => a.works && a.works.length);
    const nwing = artists.find(a => a.room === 'north') || {name: 'Guest Artist', works: [], dir: 'guest/'};
    const cw = nwing.works.map(it => Object.assign({}, it, {artist: nwing.name, dir: nwing.dir}));
    let hungC = [];
    for (const mh of [1.5, 1.35, 1.2, 1.05]) { hungC = place(cw, chrisWalls(), mh, 1.9, 1.3); if (hungC.length === cw.length) break; }
    const vis = (data.visiting || []).slice(0, 4); const hungV = []; const filled = [];
    ALC.forEach(([a, b], i) => { const s = vis[i]; if (!s || !s.works || !s.works.length || !s.name) { filled.push(false); return; }
      filled.push(true); place(s.works.map(it => Object.assign({}, it, {artist: s.name, dir: s.dir, key: 'g'})), alcoveWalls(a, b, "v" + (i + 1)), 1.4, 1.8, 1.3).forEach(p => hungV.push(p)); });
    const hung = hungC.concat(hungV);
    const artMeshes = [];
    hung.forEach((p, idx) => {
      const nu = p.nu, nv = p.nv, yaw = Math.atan2(nu, nv), y = EYE + (p.h > 1.3 ? 0.08 : 0);
      const mk = (w, h, d, off, col) => { const cu = p.u + nu * off, cv = p.v + nv * off;
        if (Math.abs(nu) > 0.5) K.box(cu - d / 2, cu + d / 2, y - h / 2, y + h / 2, cv - w / 2, cv + w / 2, col); else K.box(cu - w / 2, cu + w / 2, y - h / 2, y + h / 2, cv - d / 2, cv + d / 2, col); };
      mk(p.w + 0.2, p.h + 0.2, 0.05, 0.03, 0x1b1714); mk(p.w + 0.12, p.h + 0.12, 0.05, 0.045, 0xf3efe6);   // black frame, white mat
      const m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshBasicMaterial({color: 0xe9e5da, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
      m.position.set(p.u + nu * 0.095, y, p.v + nv * 0.095); m.rotation.y = yaw; m.userData = {gallery: 1, idx, level: 0, loading: false, p}; grp.add(m); artMeshes.push(m);
      const lb = new T.Mesh(new T.PlaneGeometry(1.0, 0.469), new T.MeshBasicMaterial({color: 0xf4f1ea, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}));
      const side = p.w / 2 + 0.66, lu = p.u + nu * 0.035 + (Math.abs(nu) > 0.5 ? 0 : side * (nv > 0 ? 1 : -1)), lv = p.v + nv * 0.035 + (Math.abs(nu) > 0.5 ? side * (nu > 0 ? -1 : 1) : 0);
      lb.position.set(lu, 1.35, lv); lb.rotation.y = yaw; lb.userData = {gallery: 1}; grp.add(lb); m.userData.label = lb;
      // picture light above every work
      const pu = p.u + nu * 0.16, pv = p.v + nv * 0.16, top = y + p.h / 2 + 0.2;
      if (Math.abs(nu) > 0.5) K.box(pu - 0.05, pu + 0.05, top, top + 0.06, p.v - Math.min(0.45, p.w * 0.35), p.v + Math.min(0.45, p.w * 0.35), 0xb08d4a);
      else K.box(p.u - Math.min(0.45, p.w * 0.35), p.u + Math.min(0.45, p.w * 0.35), top, top + 0.06, pv - 0.05, pv + 0.05, 0xb08d4a);
    });
    // track lights on the ceiling of every room
    for (let u = -20; u <= 20; u += 8) { K.box(u - 0.03, u + 0.03, WH - 0.05, WH, -22, -6, 0x9a958c); K.box(u - 0.03, u + 0.03, WH - 0.05, WH, 6, 22, 0x9a958c); }
    // benches
    const bench = (u, v, alongU) => { const L = 1.9, D = 0.5; if (alongU) { K.box(u - L / 2, u + L / 2, 0.42, 0.49, v - D / 2, v + D / 2, WOOD); K.box(u - L / 2 + 0.1, u - L / 2 + 0.16, 0, 0.42, v - D / 2 + 0.05, v + D / 2 - 0.05, DARK); K.box(u + L / 2 - 0.16, u + L / 2 - 0.1, 0, 0.42, v - D / 2 + 0.05, v + D / 2 - 0.05, DARK); }
      else { K.box(u - D / 2, u + D / 2, 0.42, 0.49, v - L / 2, v + L / 2, WOOD); K.box(u - D / 2 + 0.05, u + D / 2 - 0.05, 0, 0.42, v - L / 2 + 0.1, v - L / 2 + 0.16, DARK); K.box(u - D / 2 + 0.05, u + D / 2 - 0.05, 0, 0.42, v + L / 2 - 0.16, v + L / 2 - 0.1, DARK); } };
    bench(0, -13.5, false); bench(-16, -13.5, true); bench(16, -13.5, true);
    ALC.forEach(([a, b]) => bench((a + b) / 2, 16, true));
    // directory stand in the corridor (u = 0): two faces, east and west
    K.box(-0.25, 0.25, 0, 2.9, -1.9, 1.9, NAVY); K.box(-0.32, 0.32, 0, 0.12, -2.0, 2.0, 0x8a7a55); wa(-0.3, 0.3, -1.95, 1.95, 2.9);

    const shell = new T.Mesh(K.build(), new T.MeshBasicMaterial({vertexColors: true})); shell.name = 'gallery-wings-shell'; grp.add(shell);

    /* signs */
    const sgn = (mesh, u, y, v, rotY) => { mesh.position.set(u, y, v); mesh.rotation.y = rotY; grp.add(mesh); return mesh; };
    const GOLD = '#c9a24a', CREAM = '#f2ead2';
    for (const [uu, ry] of [[U0 - TK / 2 - 0.03, -Math.PI / 2], [U1 + TK / 2 + 0.03, Math.PI / 2]])
      sgn(plate(T, [{t: 'RAYNHAM MUSEUM', size: 44, bold: true, color: GOLD}, {t: 'Multi-Artist Gallery', size: 30, color: CREAM}], 9, 1.05, {bg: '#1f2a44', line: GOLD}), uu, 4.25, 0, ry);
    const dir = [{t: 'RAYNHAM MUSEUM', size: 34, bold: true, color: GOLD}, {t: 'Artist Directory', size: 26, italic: true, color: CREAM}, {t: ' ', size: 10}];
    (data.artists || []).forEach(a => dir.push({t: a.name + (a.room === 'main' ? ': Main Hall (Art Gallery, east)' : a.room === 'north' ? ': North Gallery (this building)' : ''), size: 21, color: CREAM}));
    vis.forEach((s, i) => dir.push({t: 'Visiting Artist Gallery ' + (i + 1) + ': ' + (s && s.name && filled[i] ? s.name : 'open for a guest artist'), size: 19, color: '#d9cfb4'}));
    dir.push({t: ' ', size: 10}, {t: 'Every work is credited and shown with the artist\'s consent.', size: 15, italic: true, color: '#bfb59a'});
    sgn(plate(T, dir, 3.6, 2.6, {bg: '#1f2a44', line: GOLD}), 0.27, 1.55, 0, Math.PI / 2);
    sgn(plate(T, dir, 3.6, 2.6, {bg: '#1f2a44', line: GOLD}), -0.27, 1.55, 0, -Math.PI / 2);
    // North Gallery wing: title over the opening (corridor side) and the intro panel inside
    sgn(plate(T, [{t: 'NORTH GALLERY', size: 40, bold: true, color: GOLD}, {t: 'Works by ' + nwing.name, size: 24, color: CREAM}], 4.2, 0.8, {bg: '#1f2a44', line: GOLD}), 0, 3.95, -4 + f + 0.02, 0);
    sgn(plate(T, [{t: 'North Gallery', size: 44, bold: true}, {t: nwing.blurb || 'Drawings, paintings and digital works', size: 24, italic: true}, {t: ' ', size: 10},
      {t: cw.length + ' works: notebook drawings in ink and marker,', size: 20}, {t: 'works on paper, and digital drawings.', size: 20}, {t: 'Shown with the artist\'s permission.', size: 18, color: '#6b6258'}], 4.6, 2.0), 6.5, 1.75, -4 + f + 0.02 - 0.45, Math.PI);
    sgn(plate(T, [{t: 'NORTH GALLERY  \u2192', size: 30, bold: true}, {t: 'Works by ' + nwing.name, size: 22}], 2.6, 0.75), 3.2, 2.0, -4 + f + 0.02, 0).position.x = -6.5;
    // visiting alcoves: title over each opening; a curator board on the back wall of any alcove still waiting for its artist
    ALC.forEach(([a, b], i) => { const s = vis[i] || {}; const c = (a + b) / 2;
      sgn(plate(T, [{t: 'VISITING ARTIST GALLERY ' + (i + 1), size: 28, bold: true, color: GOLD}, {t: s.name && filled[i] ? s.name : 'Open', size: 22, color: CREAM}], 4.0, 0.75, {bg: '#1f2a44', line: GOLD}), c, 3.95, 4 - f - 0.02, Math.PI);
      if (!filled[i]) sgn(plate(T, [{t: 'Visiting Artist Gallery ' + (i + 1), size: 40, bold: true}, {t: 'Ready for a guest artist\'s collection', size: 26, italic: true}, {t: ' ', size: 12},
        {t: 'This room is kept for one of the Raynham', size: 20}, {t: 'community\'s artist friends.', size: 20}, {t: 'Works hang here only with the artist\'s consent.', size: 20}, {t: 'Coming soon', size: 24, bold: true, color: '#9a7a35'}], 5.4, 2.4), c, 1.9, 24 - f - 0.03, Math.PI); });

    W3D.root.add(grp); site = grp; ART = artMeshes;
    stats = {nwing: hungC.length, nwingTotal: cw.length, visiting: hungV.length, openSlots: filled.filter(x => !x).length, gy: +GY.toFixed(2)};
    W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: X(0), z: Z(0), r: 36, name: 'the Raynham Museum'});
    clearTrees(T); [3000, 9000, 20000].forEach(t => setTimeout(() => clearTrees(T), t));
    startStreaming(T);
    console.log('gallerywings: built at', AX, GY.toFixed(1), AZ, 'north', hungC.length + '/' + cw.length, 'visiting', hungV.length);
  }

  function clearTrees(T) {
    const x0 = X(U0 - 14), x1 = X(U1 + 14), z0 = Z(V0 - 9), z1 = Z(V1 + 12), m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
    W3D.root.traverse(o => { if (!o.isInstancedMesh || !/^(trees|trees-pitchpine|trees-pitchpine-trunk|trees-scruboak|trees-bluestem|trees-swale-rush|trees-checkdam|shore-pine|shore-pine2|shore-crowns|shore-trunks|palais-trees)$/.test(o.name)) return; let ch = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.setMatrixAt(i, zero); ch++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } });
    return n;
  }

  /* textures stream by distance: 256 px thumbnail within 34 m, full 1024 px within 12 m, released beyond 46 m */
  function startStreaming(T) {
    const camEl = document.querySelector('[camera]'), wp = new T.Vector3(), loader = new T.TextureLoader(); loader.crossOrigin = 'anonymous';
    let busy = 0; const THUMB = 34, FULL = 12, DROP = 46;
    function labelTex(p) { const it = p.it, W = 640, H = 300, c = cnv(W, H), x = c.getContext('2d');
      x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, W, H); x.strokeStyle = '#b8975a'; x.lineWidth = 5; x.strokeRect(5, 5, W - 10, H - 10);
      const fit = (txt, font, max) => { x.font = font; let t = String(txt); while (x.measureText(t).width > max && t.length > 4) t = t.slice(0, -2); return t === String(txt) ? t : t.replace(/\s+$/, '') + '\u2026'; };
      const size = (txt, w, s0, s1, st) => { let s = s0; x.font = st.replace('#', s); while (x.measureText(txt).width > 590 && s > s1) { s -= 2; x.font = st.replace('#', s); } return s; };
      x.textAlign = 'left'; x.textBaseline = 'top'; const L = 26;
      const artist = it.artist || it.credit || 'Unknown artist', title = it.t || 'Untitled', med = it.m || '', yr = it.y ? String(it.y) : '';
      const sa = size(artist, 590, 56, 34, '700 #px Georgia, serif'), st = size(title, 590, 46, 30, 'italic #px Georgia, serif');
      const lines = [[artist, '700 ' + sa + 'px Georgia, serif', '#0f0d0b'], [title, 'italic ' + st + 'px Georgia, serif', '#1a1714'], [med, '38px Georgia, serif', '#2b2620'], [yr, '38px Georgia, serif', '#2b2620']];
      if (it.key === 'g') lines.push(['Shown with the artist\'s permission', 'italic 22px Georgia, serif', '#7a6f60']);
      let y = 22; lines.forEach((l, i) => { if (!l[0]) return; x.font = l[1]; x.fillStyle = l[2]; x.fillText(fit(l[0], l[1], 590), L, y); y += parseInt(l[1].match(/(\d+)px/)[1], 10) * 1.3;
        if (i === 0) { x.fillStyle = '#b8975a'; x.fillRect(L, y - 4, 120, 3); y += 8; } });
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; return t; }
    function load(m, level) { const d = m.userData; d.loading = true; busy++;
      const url = BASE + d.p.it.dir + (level === 1 ? 't/' : '') + d.p.it.f;
      loader.load(url, tex => { busy--; d.loading = false; if (!site) { tex.dispose(); return; }
        tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = LITE ? 2 : 4; const old = m.material.map; m.material.map = tex; m.material.color.set(0xffffff); m.material.needsUpdate = true; if (old) old.dispose();
        d.level = level; if (!d.label.material.map) { d.label.material.map = labelTex(d.p); d.label.material.color.set(0xffffff); d.label.material.needsUpdate = true; } },
        undefined, () => { busy--; d.loading = false; d.failed = (d.failed || 0) + 1; }); }
    function unload(m) { const d = m.userData, lb = d.label; if (m.material.map) { m.material.map.dispose(); m.material.map = null; m.material.color.set(0xe9e5da); m.material.needsUpdate = true; }
      if (lb.material.map) { lb.material.map.dispose(); lb.material.map = null; lb.material.color.set(0xf4f1ea); lb.material.needsUpdate = true; } d.level = 0; }
    setInterval(() => {
      if (!site || !camEl || !camEl.object3D) return; camEl.object3D.getWorldPosition(wp);
      const dg = Math.hypot(wp.x - AX, wp.z - AZ); site.visible = dg < 520; if (!site.visible) { try { const c0 = camEl.getObject3D('camera'); if (c0 && c0.near === 0.25 && window._fpNearSaved) { c0.near = window._fpNearSaved; window._fpNearSaved = 0; c0.updateProjectionMatrix(); } } catch (e) {} for (const m of ART) if (m.userData.level) unload(m); return; }
      try { const cam = camEl.getObject3D('camera'); const ins = Math.abs(wp.x - AX) < U1+1 && Math.abs(wp.z - AZ) < V1+1 && Math.abs(wp.y - GY - 1.6) < 2.6;
        if (cam && cam.isPerspectiveCamera) { if (ins && cam.near < 0.25) { window._fpNearSaved = cam.near; cam.near = 0.25; cam.updateProjectionMatrix(); } else if (!ins && cam.near === 0.25 && window._fpNearSaved) { cam.near = window._fpNearSaved; window._fpNearSaved = 0; cam.updateProjectionMatrix(); } } } catch (e) {}
      if (dg < 170 && performance.now() - (window._fpClear_gw || 0) > 5000) { window._fpClear_gw = performance.now(); try { clearTrees(T); } catch (e) {} }   // trees can be planted in after the build on slow phones

      const cand = [];
      for (const m of ART) { const d = m.userData; const dd = Math.hypot(wp.x - (AX + d.p.u), wp.z - (AZ + d.p.v)), near = Math.abs(wp.y - GY) < 9;
        if (d.level && dd > DROP) { unload(m); continue; }
        if (d.loading || (d.failed || 0) >= 3 || !near) continue;
        const want = dd < FULL ? 2 : dd < THUMB ? 1 : 0; if (want > d.level) cand.push([dd, m, want]); }
      cand.sort((a, b) => a[0] - b[0]); for (const [, m, want] of cand) { if (busy >= (WANT ? 8 : 3)) break; load(m, want); }
    }, 300);
  }

  /* spots + menus */
  function wireSpots() {
    const at = (u, v, yaw, msg, outside) => () => { if (!site) { pull(); return setTimeout(() => at(u, v, yaw, msg, outside)(), 300); } W3D.teleportTo(X(u), outside ? undefined : GY + 0.05, Z(v), yaw); hud(msg); };
    W3D.spots = W3D.spots || {};
    W3D.spots['north-gallery'] = at(0, -6, 0, 'Raynham Art Museum: North Gallery');
    W3D.spots['multi-artist-gallery'] = at(20, 0, 90, 'Raynham Art Museum & Exhibition Hall. Artist directory ahead; North Gallery to the right, visiting artist galleries to the left');
    W3D.spots['visiting-artists'] = at(-6, 12, 180, 'Raynham Museum: Visiting Artist Galleries');
    W3D.spots['pondside-museum'] = at(U0 - 4, 0, -90, 'Raynham Art Museum: Museum & Civic Campus by the Bridgewater prison', true);
  }
  function menus() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => {
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); inbox.appendChild(b); }
      const id = 'jfv-gw-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
        const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); bar.appendChild(p); } });
  }
  const WANT = !!ALIASES[(QS.get('spot') || '').toLowerCase()];
  // direct museum link: fetch the hanging list now and build the museum the instant the world finishes loading,
  // before the rest of the town's buildings queue up, so the visitor arrives straight inside it
  let WINGS = WANT ? fetch(BASE + 'wings.json?v=1').then(r => r.json()) : null, started = false;
  // ...and warm the browser cache with the room's thumbnails so the frames fill in as soon as the visitor lands
  if (WINGS) WINGS.then(d => (d.artists || []).forEach(a => (a.works || []).forEach(it => { const im = new Image(); im.decoding = 'async'; im.src = BASE + a.dir + 't/' + it.f; }))).catch(() => {});
  function startOnce() { if (started) return; started = true; start(); }
  if (WANT) { (function hook() { const W = window.W3D;
      if (W && typeof W.build === 'function' && !W.build._gw) { const ob = W.build; W.build = function () { return ob.apply(this, arguments).then(r => { try { startOnce(); } catch (e) { console.error('gallerywings early start', e); } return r; }); }; W.build._gw = 1; }
      else if (!window.W3D_READY) setTimeout(hook, 50); })(); }
  let banner = null;
  function showBanner() { try { if (banner || !document.body) return; banner = document.createElement('div'); banner.id = 'fp-gw-opening';
      banner.setAttribute('style', 'position:fixed;left:50%;top:calc(18px + env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483001;background:rgba(31,42,68,.94);color:#f2ead2;border:2px solid #c9a24a;border-radius:12px;padding:10px 18px;font:600 16px/1.35 Georgia,serif;text-align:center;max-width:86vw;pointer-events:none');
      banner.innerHTML = '<span style="color:#e2bf63;letter-spacing:.06em">RAYNHAM ART MUSEUM</span><br>Opening the exhibition\u2026'; document.body.appendChild(banner);
      setTimeout(hideBanner, 240000); } catch (e) {} }
  function hideBanner() { if (banner) { const b = banner; banner = null; b.style.transition = 'opacity .6s'; b.style.opacity = '0'; setTimeout(() => b.remove(), 700); } }
  function arrive() {
    const sp = ALIASES[(QS.get('spot') || '').toLowerCase()]; if (!sp) return;
    const go = n => { if (n > 3000) return; const ok = site && window.W3D_READY && W3D.teleportTo && !(W3D.arrival && W3D.arrival.active) && !(window.FP_ROOMS && FP_ROOMS.busy);
      if (!ok) { if (!site) pull(); return setTimeout(() => go(n + 1), 200); } W3D.spots[sp] && W3D.spots[sp](); setTimeout(() => W3D.spots[sp] && W3D.spots[sp](), 1500); hideBanner(); };
    showBanner(); go(0);
  }
  function start() {
    if (!W3D.root || !W3D.terrainH || !onPatch()) return setTimeout(start, 700);
    const run = () => (WINGS || (WINGS = fetch(BASE + 'wings.json?v=1').then(r => r.json()))).then(d => { try { build(d); } catch (e) { console.error('gallerywings build', e && e.stack || e); } }).catch(e => console.error('gallerywings wings.json', e));
    // let the Art Gallery settle its floor height first so the two buildings line up
    if (WANT) return run(); let n = 0; (function wait() { if ((window.FP_GALLERY && FP_GALLERY.built()) || n++ > 40) run(); else setTimeout(wait, 500); })();
  }
  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    if (window.W3D_READY) startOnce(); else { const iv = setInterval(() => { if (window.W3D_READY) { clearInterval(iv); startOnce(); } }, WANT ? 50 : 400); setTimeout(() => clearInterval(iv), 900000); }
    wireSpots(); arrive();
    const iv2 = setInterval(() => { if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv2), 180000);
  })();
  window.FP_GALLERYWINGS = {built: () => !!site, origin: {x: AX, z: AZ}, gy: () => GY, stats: () => Object.assign({loaded: ART.filter(m => m.userData.level).length, full: ART.filter(m => m.userData.level === 2).length}, stats),
    spots: ['north-gallery', 'multi-artist-gallery', 'visiting-artists', 'pondside-museum'], go: k => W3D.spots[k] && W3D.spots[k]()};
})();
