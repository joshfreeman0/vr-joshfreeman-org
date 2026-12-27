/* Planetary Intelligence - Earth Observation (the owner, Mon Nov 30 2026: "add it as you feel best", after the Planet AI / "Planetary
   Intelligence" post about ten years of daily satellite imagery). An open-air observation deck on the launch field, east of the Mars
   launch complex's gate (rocket at x 538 z 908; deck centre x 648 z 884, outside the perimeter wall at x 611).
   - Curved Earth Observation Display Wall (13.9 m arc x 5 m) with a 10-year time slider (2016-2026) and three view modes:
     1 Raynham & Watershed (10-Year Change): real aerial epochs of the site (USGS / MassGIS orthoimagery 2013-14, 2019, 2021, 2023,
       2025, public), side by side with a change-detection layer computed in the browser; the Raynham (VR) shoreline is dashed.
     2 5-Year Crop & Vegetation Plots: six field plots on the farm fields south of the launch field, greenness index (VARI) measured from
       each real epoch, 5-year window synced to the slider, plus 2025 NDVI from the MassGIS colour-infrared flight.
     3 10-Year Snow & Ice + RGB Parallax: NASA GIBS MODIS Terra January mean snow cover over the Northeast for 2016-2026 (real) and an
       animated, clearly-labelled illustrative RGB parallax tracker (aircraft + stratospheric balloon rainbow offsets).
   - Illuminated orbital globe (NASA Blue Marble) with two sun-synchronous orbit rings and satellites, a telemetry panel, a tilted control
     desk (mode buttons, play, year slider, "Planet AI" link button -> https://ai.planet.com on desktop / phone), and an entrance plaque.
   Solid deck floor + steps (gHooks), rails / desk / wall block walking (bHooks); point-and-go lands on the deck. Hidden beyond 900 m;
   imagery loads only within 400 m; the animated parallax panel updates only in mode 3 within 90 m. Go-to: "Planetary Intelligence"
   (?spot=planetary-intelligence, also planet-ai). No names of people on any plaque. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const A = {x: 648, z: 884};                      // site centre (local frame = world axes; local +x = east, toward the display wall)
  const DK = {x0: -11, x1: 11, z0: -11, z1: 11};   // deck
  const SCR = {cx: -2, R: 11.5, L: 1.22, H: 5.0, bottom: 0.9};   // display wall arc: centre, radius, arc angle, height, bottom above deck
  const DESK = {x: 4.3, w: 5.2, d: 0.8, h: 0.95, tilt: 30 * Math.PI / 180};
  const GLOBE = {x: 3.2, z: -7.4, r: 1.0}, TELE = {x: 3.6, z: 7.6};
  const YEARS = []; for (let y = 2016; y <= 2026; y++) YEARS.push(y);
  const EPOCH = ['2013-14', '2019', '2021', '2023', '2025'], EP_Y = [2014, 2019, 2021, 2023, 2025];
  const ep = y => y <= 2017 ? 0 : y <= 2020 ? 1 : y <= 2022 ? 2 : y <= 2024 ? 3 : 4;
  const MODES = ['Raynham & Watershed', '5-Year Crop & Vegetation', 'Snow & Ice + RGB Parallax'];
  const DATA = {"lake":[[[0.0331,0.6079],[0.0348,0.6231],[0.0462,0.6359],[0.0372,0.6659],[0.0438,0.6859],[0.0583,0.6966],[0.0593,0.7186],[0.0634,0.7231],[0.1628,0.71],[0.2866,0.6831],[0.3166,0.6741],[0.3214,0.6548],[0.3321,0.6486],[0.3393,0.6493],[0.3452,0.6545],[0.3466,0.6731],[0.3748,0.6824],[0.4238,0.6838],[0.4486,0.7021],[0.4979,0.7262],[0.5083,0.7255],[0.549,0.7117],[0.6514,0.7276],[0.6624,0.7272],[0.6745,0.7221],[0.6155,0.6617],[0.5759,0.6462],[0.5634,0.6493],[0.5131,0.6948],[0.5083,0.6948],[0.5066,0.6883],[0.51,0.6731],[0.481,0.6448],[0.4707,0.6483],[0.4579,0.6459],[0.45,0.651],[0.4407,0.651],[0.43,0.6614],[0.4252,0.6614],[0.411,0.6486],[0.3848,0.6376],[0.3845,0.6262],[0.3924,0.6166],[0.3838,0.6038],[0.3448,0.5659],[0.33,0.5617],[0.33,0.5569],[0.3452,0.5417],[0.3417,0.5217],[0.3307,0.51],[0.3324,0.5007],[0.3076,0.4755],[0.3055,0.46],[0.3097,0.4521],[0.3059,0.4421],[0.3269,0.4117],[0.3486,0.4069],[0.3762,0.3793],[0.3741,0.3586],[0.3793,0.3483],[0.371,0.3362],[0.371,0.3297],[0.3772,0.32],[0.3772,0.2934],[0.3993,0.2845],[0.431,0.2514],[0.4259,0.2455],[0.4093,0.2486],[0.409,0.2428],[0.401,0.2424],[0.399,0.2503],[0.3797,0.2538],[0.3662,0.2448],[0.349,0.2393],[0.319,0.2383],[0.3045,0.2245],[0.2648,0.2255],[0.2617,0.2331],[0.2683,0.2472],[0.2683,0.2583],[0.2486,0.2879],[0.2397,0.2945],[0.2279,0.3114],[0.2183,0.3176],[0.2124,0.3383],[0.1824,0.3741],[0.1693,0.3762],[0.1576,0.391],[0.1552,0.3983],[0.1634,0.4121],[0.1607,0.4228],[0.1459,0.4366],[0.1238,0.4355],[0.0907,0.4776],[0.0924,0.4917],[0.0879,0.5059],[0.0693,0.5317],[0.071,0.5476],[0.0672,0.5593],[0.0521,0.5697]],[[0.7807,0.3076],[0.7669,0.321],[0.7717,0.3393],[0.7772,0.3924],[0.7686,0.4],[0.7607,0.4186],[0.7438,0.4207],[0.7176,0.4469],[0.7241,0.4579],[0.7231,0.4659],[0.6824,0.4897],[0.6524,0.521],[0.6652,0.5697],[0.6679,0.5931],[0.651,0.6121],[0.671,0.6369],[0.6755,0.6507],[0.6879,0.6679],[0.6883,0.689],[0.6959,0.6972],[0.6959,0.7028],[0.7034,0.7034],[0.8121,0.5917],[0.8341,0.559],[0.8466,0.5217],[0.85,0.491],[0.841,0.4717],[0.8293,0.4607],[0.8276,0.4424],[0.8141,0.4217],[0.8176,0.4086],[0.8231,0.4017],[0.839,0.3997],[0.8428,0.3952],[0.8259,0.3566]]],"plots":[{"name":"North field","r":[0.5859,0.1367,0.8789,0.3906],"vari":[-0.057,-0.103,-0.071,-0.023,-0.048],"ndvi25":0.097},{"name":"South field","r":[0.5664,0.4297,0.8203,0.7031],"vari":[-0.088,-0.112,-0.086,-0.046,-0.067],"ndvi25":0.113},{"name":"Ball fields","r":[0.3802,0.4792,0.5078,0.6445],"vari":[0.154,-0.066,-0.071,0.01,-0.028],"ndvi25":0.265},{"name":"West meadow","r":[0.0586,0.332,0.3516,0.5859],"vari":[-0.024,-0.113,-0.098,-0.047,-0.066],"ndvi25":0.079},{"name":"SW pasture","r":[0.2148,0.7031,0.4492,0.8789],"vari":[0.065,-0.098,-0.083,-0.022,-0.054],"ndvi25":0.143},{"name":"North lawn","r":[0.3711,0.224,0.4883,0.332],"vari":[0.129,-0.06,-0.038,0.047,0.007],"ndvi25":0.297}],"snow":[{"y":2016,"sne":0.274,"sneHi":0.096,"ne":0.737},{"y":2017,"sne":0.252,"sneHi":0.051,"ne":0.731},{"y":2018,"sne":0.411,"sneHi":0.235,"ne":0.737},{"y":2019,"sne":0.249,"sneHi":0.099,"ne":0.738},{"y":2020,"sne":0.275,"sneHi":0.105,"ne":0.75},{"y":2021,"sne":0.272,"sneHi":0.167,"ne":0.768},{"y":2022,"sne":0.42,"sneHi":0.359,"ne":0.77},{"y":2023,"sne":0.279,"sneHi":0.117,"ne":0.75},{"y":2024,"sne":0.374,"sneHi":0.157,"ne":0.713},{"y":2025,"sne":0.358,"sneHi":0.142,"ne":0.753},{"y":2026,"sne":0.591,"sneHi":0.866,"ne":0.772}]};
  const toWorld = (lx, lz) => [A.x + lx, A.z + lz], toLocal = (x, z) => [x - A.x, z - A.z];
  const st = W3D.planetIntel = {ready: false, mode: 0, year: 2026, play: false, toWorld, toLocal};
  W3D.keepOut = (W3D.keepOut || []).concat([{x: A.x, z: A.z, r: 19, name: 'Planetary Intelligence'}]);   // no grass / plants / builds on the deck
  const floors = [], walls = [];
  const IMG = {};
  const BASE = '/raynham/vr/fx/planetintel/';

  function wait(fn) { const t0 = Date.now(); (function go() {
    if (window.W3D_READY && W3D.root && W3D.groundAt && W3D.terrainH && window.THREE) return setTimeout(fn, 1500);
    if (Date.now() - t0 > 240000) return; setTimeout(go, 300); })(); }
  const hud = m => { if (window.JFVR && JFVR.hud) JFVR.hud(m); };

  /* ---------------- imagery (loaded on approach) ---------------- */
  function loadImages() { if (st.loading) return; st.loading = true;
    for (const k of ['watershed', 'fields', 'snow']) { const im = new Image(); im.onload = () => { IMG[k] = im; if (k === 'watershed') st.change = {}; draw(); }; im.src = BASE + k + '.jpg?v=1'; } }
  function tile(k, i) { return [(i % 3) * 512, Math.floor(i / 3) * 512, 512, 512]; }
  // change detection between the 2013-14 baseline and epoch e: per-pixel |normalised luma difference|, computed once per epoch
  function changeMask(e) { if (!IMG.watershed) return null; st.change = st.change || {}; if (st.change[e]) return st.change[e];
    const N = 256, lum = i => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.drawImage(IMG.watershed, ...tile('w', i), 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); let s = 0, s2 = 0; for (let p = 0; p < N * N; p++) { const v = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2]; L[p] = v; s += v; s2 += v * v; }
      const m = s / (N * N), sd = Math.sqrt(Math.max(1, s2 / (N * N) - m * m)); for (let p = 0; p < N * N; p++) L[p] = (L[p] - m) / sd; return L; };
    const a = lum(0), b = lum(e), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), out = g.createImageData(N, N); let n = 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = (y + j) * N + x + i; s += Math.abs(a[p] - b[p]); }
      const p = y * N + x; if (s / 9 > 1.05) { out.data[p * 4] = 255; out.data[p * 4 + 1] = 40; out.data[p * 4 + 2] = 220; out.data[p * 4 + 3] = 200; n++; } }
    g.putImageData(out, 0, 0); return (st.change[e] = {c, pct: e ? 100 * n / (N * N) : 0}); }

  /* ---------------- drawing helpers ---------------- */
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  function txt(g, s, x, y, size, col, align, weight) { g.font = (weight || 500) + ' ' + size + 'px ' + FONT; g.fillStyle = col || '#e8f1ff'; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function panel(g, x, y, w, h, title) { g.fillStyle = 'rgba(10,22,38,0.92)'; rr(g, x, y, w, h, 10); g.fill(); g.strokeStyle = 'rgba(110,190,255,0.35)'; g.lineWidth = 2; g.stroke();
    if (title) txt(g, title, x + 14, y + 20, 19, '#9fd4ff', 'left', 600); }
  function img(g, k, i, x, y, w, h) { if (!IMG[k]) { g.fillStyle = '#0d1a2b'; g.fillRect(x, y, w, h); txt(g, 'Loading imagery…', x + w / 2, y + h / 2, 26, '#6f8fb0', 'center'); return false; }
    g.drawImage(IMG[k], ...(k === 'snow' ? [(i % 4) * 500, Math.floor(i / 4) * 300, 500, 300] : tile(k, i)), x, y, w, h); return true; }
  const ramp = v => { const t = Math.max(0, Math.min(1, (v + 0.15) / 0.4)); const c = [[140, 90, 50], [205, 175, 90], [150, 200, 80], [40, 150, 60]]; const f = t * 3, i = Math.min(2, Math.floor(f)), u = f - i; return 'rgb(' + c[i].map((a, k) => Math.round(a + (c[i + 1][k] - a) * u)).join(',') + ')'; };

  /* ---------------- the display wall canvas (2048 x 776 virtual) ---------------- */
  const CW = 2048, CH = 776, SCALE = LITE ? 0.75 : 1;
  let wallCv, wallTex, deskCv, deskTex, parCv, parTex, parMesh, teleCv, teleTex;
  function draw() { if (!wallCv) return; const g = wallCv.getContext('2d'); g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#06101e'); bg.addColorStop(1, '#0a1a2e'); g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
    g.strokeStyle = 'rgba(80,150,220,0.08)'; g.lineWidth = 1; for (let x = 0; x < CW; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, CH); g.stroke(); } for (let y = 0; y < CH; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
    // header
    txt(g, 'PLANETARY INTELLIGENCE', 28, 30, 34, '#ffffff', 'left', 700); txt(g, 'EARTH OBSERVATION · inspired by Planet AI (ai.planet.com)', 28, 60, 19, '#8fb8dd', 'left', 500);
    MODES.forEach((m, i) => { const x = 700 + i * 380; g.fillStyle = i === st.mode ? '#2d8cff' : 'rgba(40,70,110,0.7)'; rr(g, x, 16, 360, 48, 24); g.fill(); txt(g, (i + 1) + '  ' + m, x + 180, 41, 21, i === st.mode ? '#fff' : '#b9d3ee', 'center', 600); });
    txt(g, String(st.year), CW - 30, 42, 46, '#ffd15c', 'right', 700);
    [drawWatershed, drawCrops, drawSnow][st.mode](g);
    // footer: 10-year slider
    const fx0 = 150, fx1 = CW - 150, fy = 728; txt(g, 'TIME', 40, fy, 22, '#8fb8dd', 'left', 700); txt(g, st.play ? '▶ PLAYING' : 'SLIDER', CW - 40, fy, 20, st.play ? '#7dff9a' : '#8fb8dd', 'right', 700);
    g.strokeStyle = '#2b4a6e'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx0, fy); g.lineTo(fx1, fy); g.stroke();
    const kx = fx0 + (st.year - 2016) / 10 * (fx1 - fx0); g.strokeStyle = '#2d8cff'; g.beginPath(); g.moveTo(fx0, fy); g.lineTo(kx, fy); g.stroke();
    YEARS.forEach((y, i) => { const x = fx0 + i / 10 * (fx1 - fx0); g.fillStyle = y === st.year ? '#ffd15c' : '#6f93ba'; g.beginPath(); g.arc(x, fy, y === st.year ? 15 : 7, 0, 7); g.fill(); txt(g, String(y), x, fy + 32, 18, y === st.year ? '#ffd15c' : '#8fb8dd', 'center', y === st.year ? 700 : 500); });
    if (wallTex) wallTex.needsUpdate = true; drawDesk(); }

  function drawWatershed(g) { const e = ep(st.year), S = 560, y0 = 92, xs = [24, 604, 1184];
    panel(g, xs[0] - 6, y0 - 6 + 0, S + 12, S + 40); panel(g, xs[1] - 6, y0 - 6, S + 12, S + 40); panel(g, xs[2] - 6, y0 - 6, S + 12, S + 40);
    const ok = img(g, 'watershed', 0, xs[0], y0 + 28, S, S - 4); img(g, 'watershed', e, xs[1], y0 + 28, S, S - 4);
    txt(g, 'Baseline · ' + EPOCH[0] + ' aerial', xs[0] + 8, y0 + 12, 19, '#9fd4ff', 'left', 600); txt(g, st.year + ' · nearest real epoch ' + EPOCH[e], xs[1] + 8, y0 + 12, 19, '#9fd4ff', 'left', 600);
    txt(g, 'Change detection vs ' + EPOCH[0], xs[2] + 8, y0 + 12, 19, '#9fd4ff', 'left', 600);
    if (ok) { g.save(); g.globalAlpha = 0.55; img(g, 'watershed', e, xs[2], y0 + 28, S, S - 4); g.restore(); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(xs[2], y0 + 28, S, S - 4);
      const cm = changeMask(e); if (cm && e) { g.imageSmoothingEnabled = true; g.drawImage(cm.c, xs[2], y0 + 28, S, S - 4); } if (!e) txt(g, 'Baseline year - move the slider to 2018+', xs[2] + S / 2, y0 + 28 + S / 2, 24, '#ffd15c', 'center', 600); }
    // Raynham (VR) shoreline, dashed, on all three
    for (const x of xs) { g.save(); g.beginPath(); g.rect(x, y0 + 28, S, S - 4); g.clip(); g.setLineDash([10, 7]); g.strokeStyle = '#43e3ff'; g.lineWidth = 2.5;
      for (const P of DATA.lake) { g.beginPath(); P.forEach((p, i) => { const px = x + p[0] * S, py = y0 + 28 + p[1] * (S - 4); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.stroke(); }
      g.setLineDash([]); g.restore(); }
    txt(g, '- - Raynham (VR shoreline)', xs[0] + 10, y0 + S + 18, 17, '#43e3ff', 'left', 600);
    const ix = 1764; panel(g, ix, y0 - 6, 260, S + 40, 'WATERSHED · 2.9 km');
    const cm = e ? changeMask(e) : null; const L = [['Epoch', EPOCH[e]], ['Changed area', cm ? cm.pct.toFixed(1) + ' %' : e ? '…' : '0 %'], ['Frame', '2.9 x 2.9 km'], ['North', 'up']];
    L.forEach((r, i) => { txt(g, r[0], ix + 16, y0 + 66 + i * 64, 17, '#7fa3c8'); txt(g, r[1], ix + 16, y0 + 92 + i * 64, 27, '#ffffff', 'left', 700); });
    ['Magenta = surface change', '(solar arrays, clearing,', 'regrowth, new grading).', '', 'Imagery: USGS / MassGIS', 'orthoimagery 2013-2025', '(public). Slider years map', 'to the nearest flight.'].forEach((s, i) => txt(g, s, ix + 16, y0 + 340 + i * 26, 17, i < 3 ? '#ff7be6' : '#9bb4cf'));
  }

  function drawCrops(g) { const e = ep(st.year), S = 580, x0 = 24, y0 = 90; panel(g, x0 - 6, y0 - 6, S + 12, S + 40);
    txt(g, 'Farm fields south of the launch field · ' + EPOCH[e], x0 + 8, y0 + 12, 19, '#9fd4ff', 'left', 600);
    const ok = img(g, 'fields', e, x0, y0 + 28, S, S - 4);
    DATA.plots.forEach((p, i) => { const r = p.r, X = x0 + r[0] * S, Y = y0 + 28 + r[1] * (S - 4), w = (r[2] - r[0]) * S, h = (r[3] - r[1]) * (S - 4);
      g.fillStyle = ramp(p.vari[e]); g.globalAlpha = ok ? 0.42 : 0.8; g.fillRect(X, Y, w, h); g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(X, Y, w, h); txt(g, String(i + 1), X + 14, Y + 16, 22, '#fff', 'left', 800); });
    // chart: greenness per plot, 5-year window ending at the slider year
    const cx = 640, cy = y0 - 6, cw = 1380, ch = 620; panel(g, cx, cy, cw, ch, '5-YEAR VEGETATION PLOTS · greenness index (VARI) per field · window ' + (st.year - 4) + '-' + st.year);
    const gx0 = cx + 90, gx1 = cx + cw - 300, gy0 = cy + 70, gy1 = cy + ch - 70, vmin = -0.16, vmax = 0.2;
    const Xof = y => gx0 + (y - 2013) / (2026 - 2013) * (gx1 - gx0), Yof = v => gy1 - (v - vmin) / (vmax - vmin) * (gy1 - gy0);
    g.fillStyle = 'rgba(45,140,255,0.16)'; g.fillRect(Xof(st.year - 4), gy0, Xof(st.year) - Xof(st.year - 4), gy1 - gy0);
    g.strokeStyle = 'rgba(140,180,230,0.25)'; g.lineWidth = 1; for (let v = -0.15; v <= 0.2001; v += 0.05) { g.beginPath(); g.moveTo(gx0, Yof(v)); g.lineTo(gx1, Yof(v)); g.stroke(); txt(g, v.toFixed(2), gx0 - 12, Yof(v), 16, '#7fa3c8', 'right'); }
    for (let y = 2014; y <= 2026; y += 2) txt(g, String(y), Xof(y), gy1 + 22, 16, '#7fa3c8', 'center');
    const COL = ['#ffd15c', '#ff8a5c', '#7dff9a', '#5cc8ff', '#d68cff', '#ff5ca8'];
    DATA.plots.forEach((p, i) => { g.strokeStyle = COL[i]; g.lineWidth = 3; g.beginPath(); EP_Y.forEach((y, k) => { const X = Xof(y), Y = Yof(p.vari[k]); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke();
      EP_Y.forEach((y, k) => { const inW = y >= st.year - 4 && y <= st.year; g.fillStyle = inW ? COL[i] : 'rgba(150,170,200,0.6)'; g.beginPath(); g.arc(Xof(y), Yof(p.vari[k]), inW ? 8 : 5, 0, 7); g.fill(); }); });
    g.strokeStyle = '#ffd15c'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(Xof(st.year), gy0); g.lineTo(Xof(st.year), gy1); g.stroke(); g.setLineDash([]);
    const lx = gx1 + 30; txt(g, 'Plot', lx, gy0 + 4, 17, '#7fa3c8', 'left', 700); txt(g, EPOCH[e], lx + 150, gy0 + 4, 17, '#7fa3c8', 'left', 700); txt(g, 'NDVI 25', lx + 220, gy0 + 4, 17, '#7fa3c8', 'left', 700);
    DATA.plots.forEach((p, i) => { const y = gy0 + 44 + i * 46; g.fillStyle = COL[i]; g.fillRect(lx, y - 9, 18, 18); txt(g, (i + 1) + ' ' + p.name, lx + 26, y, 18, '#e8f1ff'); txt(g, p.vari[e].toFixed(2), lx + 150, y, 18, '#ffffff', 'left', 700); txt(g, p.ndvi25.toFixed(2), lx + 222, y, 18, '#9dffb0', 'left', 700); });
    ['Greenness (VARI) measured from each real spring', 'aerial flight; NDVI from the 2025 colour-infrared', 'flight (MassGIS). Leaf-off imagery: low values.'].forEach((s, i) => txt(g, s, lx, gy0 + 340 + i * 26, 16, '#9bb4cf'));
  }

  function drawSnow(g) { const i = st.year - 2016, x0 = 24, y0 = 90, w = 1030, h = 618; panel(g, x0 - 6, y0 - 6, w + 12, h + 12);
    img(g, 'snow', i, x0, y0, w, h); txt(g, 'January snow cover · ' + st.year + ' · MODIS Terra monthly (NASA GIBS)', x0 + 14, y0 + 22, 21, '#ffffff', 'left', 700);
    // 10-year bar chart (southern New England January snow index), in the Atlantic corner
    const bx = x0 + w - 430, by = y0 + h - 230; g.fillStyle = 'rgba(6,16,30,0.82)'; rr(g, bx, by, 410, 214, 10); g.fill();
    txt(g, 'S. New England January snow index', bx + 14, by + 20, 17, '#9fd4ff', 'left', 600);
    DATA.snow.forEach((s, k) => { const X = bx + 22 + k * 35, H = s.sne * 230; g.fillStyle = s.y === st.year ? '#ffd15c' : '#cfe6ff'; g.fillRect(X, by + 180 - H, 24, H); txt(g, String(s.y).slice(2), X + 12, by + 196, 14, s.y === st.year ? '#ffd15c' : '#7fa3c8', 'center'); });
    const cur = DATA.snow[i]; txt(g, Math.round(cur.sne * 100) + '', bx + 395, by + 22, 22, '#ffd15c', 'right', 800);
    txt(g, 'white = more of January snow-covered', x0 + 14, y0 + h - 18, 17, '#dfeaff');
    panel(g, 1078, y0 - 6, 946, h + 12); txt(g, 'RGB PARALLAX TRACKER', 1092, y0 + 14, 19, '#9fd4ff', 'left', 700);
  }

  /* ---------------- animated RGB parallax panel (mode 3, separate small texture) ---------------- */
  const PW = 640, PH = 408; let pbg = null;
  function drawParallax(t) { if (!parCv) return; const g = parCv.getContext('2d');
    if (!pbg && IMG.fields) { pbg = document.createElement('canvas'); pbg.width = PW; pbg.height = PH; const b = pbg.getContext('2d'); b.drawImage(IMG.fields, 512, 512, 512, 512 * PH / PW, 0, 0, PW, PH);   // 2025 epoch tile
      const d = b.getImageData(0, 0, PW, PH); for (let p = 0; p < d.data.length; p += 4) { const v = (0.3 * d.data[p] + 0.59 * d.data[p + 1] + 0.11 * d.data[p + 2]) * 0.55; d.data[p] = v * 0.95; d.data[p + 1] = v; d.data[p + 2] = v * 1.05; } b.putImageData(d, 0, 0); }
    if (pbg) g.drawImage(pbg, 0, 0); else { g.fillStyle = '#1a2230'; g.fillRect(0, 0, PW, PH); }
    g.fillStyle = 'rgba(0,10,25,0.55)'; g.fillRect(0, 0, PW, 30); txt(g, 'Illustrative: R, G, B bands are captured a moment apart', 10, 15, 14, '#cfe6ff');
    g.globalCompositeOperation = 'lighter';
    const plane = (x, y, ang, s, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(9 * s, 0); g.lineTo(-7 * s, -1.4 * s); g.lineTo(-7 * s, 1.4 * s); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(1 * s, 0); g.lineTo(-3 * s, -8 * s); g.lineTo(-5 * s, -8 * s); g.lineTo(-3 * s, 0); g.lineTo(-5 * s, 8 * s); g.lineTo(-3 * s, 8 * s); g.closePath(); g.fill(); g.fillRect(-8 * s, -3 * s, 2 * s, 6 * s); g.restore(); };
    const CH3 = ['#ff0000', '#00ff00', '#0000ff'], tracks = [];
    // two airliners (offset = ground speed x band delay -> along the flight direction) and one stratospheric balloon (offset = altitude parallax, along the satellite track)
    for (const [k, sp, ang, y0, s, alt, kmh] of [[0, 0.055, -0.12, 150, 1.6, 10.7, 850], [1, 0.04, Math.PI + 0.35, 270, 1.3, 11.6, 790]]) {
      const u = ((t * sp + k * 0.47) % 1.2) - 0.1, cx = k ? PW * (1 - u) : PW * u, cy = y0 + (k ? -1 : 1) * u * 40, dx = Math.cos(ang), dy = Math.sin(ang), off = 13 + k * 2;
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(235,240,255,0.30)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - dx * 18, cy - dy * 18); g.lineTo(cx - dx * 210, cy - dy * 210); g.stroke(); g.globalCompositeOperation = 'lighter';
      for (let c = 0; c < 3; c++) plane(cx + dx * off * (c - 1), cy + dy * off * (c - 1), ang, s, CH3[c]);
      tracks.push({x: cx, y: cy, label: 'Aircraft · ~' + alt + ' km · ~' + kmh + ' km/h (est.)'}); }
    { const bx = 470 + Math.sin(t * 0.05) * 14, by = 330 + Math.cos(t * 0.04) * 6, off = 9; for (let c = 0; c < 3; c++) { g.fillStyle = CH3[c]; g.beginPath(); g.arc(bx, by + off * (c - 1), 6.5, 0, 7); g.fill(); }
      tracks.push({x: bx, y: by, label: 'Stratospheric balloon · ~19 km · drifting'}); }
    g.globalCompositeOperation = 'source-over';
    for (const tr of tracks) { if (tr.x < -20 || tr.x > PW + 20) continue; g.strokeStyle = '#ffd15c'; g.lineWidth = 1.6; g.strokeRect(tr.x - 26, tr.y - 26, 52, 52);
      const lx = Math.min(PW - 250, Math.max(4, tr.x - 120)), ly = tr.y + (tr.y > PH - 70 ? -44 : 40); g.fillStyle = 'rgba(0,10,25,0.75)'; g.fillRect(lx, ly - 11, 248, 22); txt(g, tr.label, lx + 6, ly, 13, '#ffd15c'); }
    g.fillStyle = 'rgba(0,10,25,0.6)'; g.fillRect(0, PH - 26, PW, 26); txt(g, 'Moving or high objects split into a red-green-blue "rainbow" trail', 10, PH - 13, 14, '#cfe6ff');
    if (parTex) parTex.needsUpdate = true; }

  /* ---------------- desk (control surface) ---------------- */
  const DW = 1040, DH = 160;
  // button layout in desk uv (u 0..1 left->right as seen from the deck, v 0..1 far->near)
  const BTN = [{id: 'm0', u0: 0.015, u1: 0.20, v0: 0.06, v1: 0.44, label: '1 Watershed'}, {id: 'm1', u0: 0.21, u1: 0.395, v0: 0.06, v1: 0.44, label: '2 Crops'},
    {id: 'm2', u0: 0.405, u1: 0.59, v0: 0.06, v1: 0.44, label: '3 Snow + RGB'}, {id: 'play', u0: 0.60, u1: 0.72, v0: 0.06, v1: 0.44, label: 'Play'},
    {id: 'link', u0: 0.73, u1: 0.985, v0: 0.06, v1: 0.44, label: 'Planet AI ↗'}];
  YEARS.forEach((y, i) => BTN.push({id: 'y' + y, u0: 0.04 + i * 0.0836, u1: 0.04 + (i + 1) * 0.0836, v0: 0.52, v1: 0.96, label: String(y), year: y}));
  function drawDesk() { if (!deskCv) return; const g = deskCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b1626'; g.fillRect(0, 0, DW, DH);
    for (const b of BTN) { const x = b.u0 * DW, y = b.v0 * DH, w = (b.u1 - b.u0) * DW - 6, h = (b.v1 - b.v0) * DH - 4;
      if (b.year) continue; const on = (b.id === 'm' + st.mode) || (b.id === 'play' && st.play);
      g.fillStyle = b.id === 'link' ? '#123d2a' : on ? '#2d8cff' : '#1d3555'; rr(g, x, y, w, h, 12); g.fill(); g.strokeStyle = b.id === 'link' ? '#5dffa0' : 'rgba(140,200,255,0.5)'; g.lineWidth = 2; g.stroke();
      txt(g, b.id === 'play' ? (st.play ? '❚❚ Pause' : '▶ Play') : b.label, x + w / 2, y + h / 2 + 1, 24, b.id === 'link' ? '#9dffc0' : '#fff', 'center', 700); }
    const sy = 0.74 * DH, sx0 = 0.04 * DW + 0.0418 * DW, sx1 = sx0 + 10 * 0.0836 * DW; g.strokeStyle = '#2b4a6e'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx0, sy); g.lineTo(sx1, sy); g.stroke();
    const kx = sx0 + (st.year - 2016) / 10 * (sx1 - sx0); g.strokeStyle = '#2d8cff'; g.beginPath(); g.moveTo(sx0, sy); g.lineTo(kx, sy); g.stroke();
    YEARS.forEach((y, i) => { const x = sx0 + i / 10 * (sx1 - sx0); txt(g, String(y), x, sy - 26, 17, y === st.year ? '#ffd15c' : '#8fb8dd', 'center', y === st.year ? 800 : 500); g.fillStyle = y === st.year ? '#ffd15c' : '#6f93ba'; g.beginPath(); g.arc(x, sy, y === st.year ? 14 : 6, 0, 7); g.fill(); });
    txt(g, '10-YEAR TIME SLIDER', DW - 10, DH - 12, 13, '#6f93ba', 'right', 700);
    if (deskTex) deskTex.needsUpdate = true; if (st.knob) st.knob.position.x = (0.04 + 0.0418 + (st.year - 2016) * 0.0836 - 0.5) * DESK.w; }

  function act(id) { if (id === 'link') { const sc = document.querySelector('a-scene'), xr = sc && sc.renderer && sc.renderer.xr && sc.renderer.xr.isPresenting;
      if (xr) hud('Planet AI: open ai.planet.com in your phone or desktop browser'); else { const w = window.open('https://ai.planet.com', '_blank', 'noopener'); if (!w) hud('Planet AI: https://ai.planet.com'); } return; }
    if (id === 'play') { st.play = !st.play; draw(); return; }
    if (/^m\d$/.test(id)) { st.mode = +id[1]; hud(MODES[st.mode]); draw(); updPar(); return; }
    if (/^y\d{4}$/.test(id)) { st.year = +id.slice(1); st.play = false; draw(); return; } }
  st.setMode = i => act('m' + i); st.setYear = y => act('y' + y); st.act = act; st.buttons = BTN;
  function updPar() { if (parMesh) parMesh.visible = st.mode === 2; }

  /* ---------------- telemetry panel ---------------- */
  function drawTele() { if (!teleCv) return; const g = teleCv.getContext('2d'), W = 512, H = 288; g.fillStyle = '#07111f'; g.fillRect(0, 0, W, H);
    txt(g, 'ORBITAL TELEMETRY', 18, 24, 22, '#9fd4ff', 'left', 700); const d = new Date();
    txt(g, d.toISOString().slice(11, 19) + ' UTC', W - 16, 24, 20, '#ffd15c', 'right', 700);
    const rows = [['Constellation', 'Sun-synchronous, ~475-525 km'], ['Ground sample', '~3 m per pixel'], ['Revisit', 'Daily, whole landmass'], ['Archive', '2016 - 2026 (10 years)'], ['Satellites shown', String(st.sats || 0) + ' in 2 planes'], ['Pass over site', 'about 10:30 local']];
    rows.forEach((r, i) => { txt(g, r[0], 18, 70 + i * 35, 17, '#7fa3c8'); txt(g, r[1], 200, 70 + i * 35, 18, '#ffffff', 'left', 600); });
    if (teleTex) teleTex.needsUpdate = true; }

  /* ---------------- build ---------------- */
  function cvTex(w, h, flip) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (flip) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; } return [c, t]; }
  function boxW(grp, mat, lx0, lx1, y0, y1, lz0, lz1, name, block) { const m = new THREE.Mesh(new THREE.BoxGeometry(lx1 - lx0, y1 - y0, lz1 - lz0), mat); m.position.set((lx0 + lx1) / 2, (y0 + y1) / 2, (lz0 + lz1) / 2); if (name) m.name = name; grp.add(m);
    if (block) walls.push({x0: lx0, x1: lx1, z0: lz0, z1: lz1, y0, y1}); return m; }
  function merge(geos) { const BU = THREE.BufferGeometryUtils; if (BU && BU.mergeGeometries) return BU.mergeGeometries(geos); if (BU && BU.mergeBufferGeometries) return BU.mergeBufferGeometries(geos);
    return null; }
  function build() {
    if (st.ready || st.building) return; st.building = true;
    let gmin = 1e9, gmax = -1e9; for (let lx = DK.x0; lx <= DK.x1; lx += 1) for (let lz = DK.z0; lz <= DK.z1; lz += 1) { const h = W3D.terrainH(A.x + lx, A.z + lz); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
    const Y = +(gmax + 0.45).toFixed(2); st.floor = Y; st.ground = [gmin, gmax];
    const mk = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
    const mats = {deck: mk({color: 0x9aa1a8, roughness: 0.78, metalness: 0.1}, 'pi-deck'), edge: mk({color: 0x5a6168, roughness: 0.6, metalness: 0.4}, 'pi-edge'),
      steel: mk({color: 0x2b3036, roughness: 0.45, metalness: 0.75}, 'pi-steel'), steelD: (() => { const m = new THREE.MeshStandardMaterial({color: 0x23282e, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide}); m.name = 'pi-steel2'; return m; })(), bright: mk({color: 0xc9ced3, roughness: 0.3, metalness: 0.85}, 'pi-bright'),
      glass: new THREE.MeshStandardMaterial({color: 0xbfd8ea, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, depthWrite: false}),
      led: new THREE.MeshBasicMaterial({color: 0x46b4ff}), stone: mk({color: 0xd9d4c8, roughness: 0.85}, 'pi-stone'), gravel: mk({color: 0xb7aa92, roughness: 1}, 'pi-gravel')};
    // deck texture: composite planks with joints
    { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#7d848a'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#80878d' : '#767d83'; g.fillRect(0, i * 16, 256, 15); g.fillStyle = '#5d6369'; g.fillRect(0, i * 16 + 15, 256, 1); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(40,44,50,' + Math.random() * 0.12 + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 1); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mats.deck.map = t; mats.deck.color.set(0xffffff); }
    const grp = new THREE.Group(); grp.name = 'pi-planetary-intelligence'; grp.position.set(A.x, 0, A.z); W3D.root.add(grp);
    // deck slab (skirt down into the ground), steel fascia, LED edge
    const slab = boxW(grp, mats.deck, DK.x0, DK.x1, gmin - 0.6, Y, DK.z0, DK.z1, 'pi-deck-floor'); slab.receiveShadow = true;
    floors.push({x0: DK.x0, x1: DK.x1, z0: DK.z0, z1: DK.z1, y: Y});
    for (const [a, b, c, d] of [[DK.x0 - 0.12, DK.x1 + 0.12, DK.z0 - 0.12, DK.z0], [DK.x0 - 0.12, DK.x1 + 0.12, DK.z1, DK.z1 + 0.12], [DK.x0 - 0.12, DK.x0, DK.z0, DK.z1], [DK.x1, DK.x1 + 0.12, DK.z0, DK.z1]]) boxW(grp, mats.edge, a, b, gmin - 0.4, Y + 0.02, c, d, 'pi-fascia');
    // west steps (to the launch complex gate path)
    const rise = Y - W3D.terrainH(A.x + DK.x0 - 1, A.z), nst = Math.max(1, Math.ceil(rise / 0.17)), sh = rise / nst;
    for (let i = 0; i < nst; i++) { const top = Y - (i + 1) * sh, x1 = DK.x0 - i * 0.32, x0 = x1 - 0.32; boxW(grp, mats.stone, x0, x1, gmin - 0.5, top, -2.6, 2.6, 'pi-step'); floors.push({x0, x1, z0: -2.6, z1: 2.6, y: top}); }
    // railings (gap at the west steps): posts, top rail, glass infill; blocks walking
    const railY = Y + 1.05, rails = [[DK.x0, DK.x1, DK.z0, DK.z0], [DK.x0, DK.x1, DK.z1, DK.z1], [DK.x1, DK.x1, DK.z0, DK.z1], [DK.x0, DK.x0, DK.z0, -2.6], [DK.x0, DK.x0, 2.6, DK.z1]];
    const postG = [], railG = [], glassG = [];
    for (const [x0, x1, z0, z1] of rails) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), ax = x1 > x0;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; const g = new THREE.BoxGeometry(0.07, 1.05, 0.07); g.translate(x, Y + 0.525, z); postG.push(g); }
      const r = new THREE.BoxGeometry(ax ? L : 0.08, 0.06, ax ? 0.08 : L); r.translate((x0 + x1) / 2, railY, (z0 + z1) / 2); railG.push(r);
      const gl = new THREE.BoxGeometry(ax ? L : 0.02, 0.8, ax ? 0.02 : L); gl.translate((x0 + x1) / 2, Y + 0.55, (z0 + z1) / 2); glassG.push(gl);
      const le = new THREE.BoxGeometry(ax ? L : 0.03, 0.03, ax ? 0.03 : L); le.translate((x0 + x1) / 2 + (ax ? 0 : (x0 < 0 ? 0.06 : -0.06)), Y + 0.06, (z0 + z1) / 2 + (ax ? (z0 < 0 ? 0.06 : -0.06) : 0)); railG.push(le);
      walls.push({x0: Math.min(x0, x1) - 0.05, x1: Math.max(x0, x1) + 0.05, z0: Math.min(z0, z1) - 0.05, z1: Math.max(z0, z1) + 0.05, y0: Y, y1: railY}); }
    const addM = (geos, mat, name) => { const g = merge(geos); if (g) { const m = new THREE.Mesh(g, mat); m.name = name; grp.add(m); return m; } const gg = new THREE.Group(); gg.name = name; geos.forEach(x => gg.add(new THREE.Mesh(x, mat))); grp.add(gg); return gg; };
    addM(postG, mats.bright, 'pi-rail-posts'); addM(railG, mats.bright, 'pi-rail'); addM(glassG, mats.glass, 'pi-rail-glass');
    // ---- the curved display wall ----
    const th0 = Math.PI / 2 - SCR.L / 2, yc = Y + SCR.bottom + SCR.H / 2;
    [wallCv, wallTex] = cvTex(Math.round(CW * SCALE), Math.round(CH * SCALE), true);
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(SCR.R, SCR.R, SCR.H, LITE ? 32 : 48, 1, true, th0, SCR.L), new THREE.MeshBasicMaterial({map: wallTex, side: THREE.DoubleSide, toneMapped: false}));
    scr.position.set(SCR.cx, yc, 0); scr.name = 'pi-display-wall'; grp.add(scr);
    const bez = new THREE.Mesh(new THREE.CylinderGeometry(SCR.R + 0.12, SCR.R + 0.12, SCR.H + 0.36, LITE ? 32 : 48, 1, true, th0 - 0.02, SCR.L + 0.04), mats.steelD); bez.position.copy(scr.position); bez.name = 'pi-wall-back'; grp.add(bez);
    // top light bar + supports behind the wall
    const sup = []; for (let k = 0; k <= 6; k++) { const a = th0 + SCR.L * k / 6, x = SCR.cx + Math.sin(a) * (SCR.R + 0.45), z = Math.cos(a) * (SCR.R + 0.45); const g = new THREE.BoxGeometry(0.22, SCR.H + SCR.bottom + 0.5, 0.22); g.translate(x, Y + (SCR.H + SCR.bottom + 0.5) / 2, z); sup.push(g);
      const br = new THREE.BoxGeometry(0.5, 0.12, 0.12); br.translate(x - Math.sin(a) * 0.25, yc + SCR.H * 0.3, z - Math.cos(a) * 0.25); sup.push(br); const br2 = br.clone(); br2.translate(0, -SCR.H * 0.6, 0); sup.push(br2); }
    addM(sup, mats.steel, 'pi-wall-supports');
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(SCR.R + 0.02, SCR.R + 0.02, 0.06, LITE ? 32 : 48, 1, true, th0, SCR.L), new THREE.MeshBasicMaterial({color: 0x46b4ff, side: THREE.DoubleSide})); lb.position.set(SCR.cx, yc + SCR.H / 2 + 0.12, 0); grp.add(lb);
    for (let k = 0; k < 6; k++) { const a0 = th0 + SCR.L * k / 6, a1 = th0 + SCR.L * (k + 1) / 6; const xa = SCR.cx + Math.sin(a0) * SCR.R, xb = SCR.cx + Math.sin(a1) * SCR.R, za = Math.cos(a0) * SCR.R, zb = Math.cos(a1) * SCR.R;
      walls.push({x0: Math.min(xa, xb) - 0.2, x1: Math.max(xa, xb) + 0.6, z0: Math.min(za, zb), z1: Math.max(za, zb), y0: Y, y1: Y + 7}); }
    // parallax overlay (mode 3 only): right part of the canvas, x 1086..2016 / y 96..702
    [parCv, parTex] = cvTex(PW, PH, true); { const u0 = 1086 / CW, u1 = 2016 / CW, v0 = 96 / CH, v1 = 702 / CH, ts = th0 + (1 - u1) * SCR.L, tl = (u1 - u0) * SCR.L, hh = (v1 - v0) * SCR.H;
      parMesh = new THREE.Mesh(new THREE.CylinderGeometry(SCR.R - 0.03, SCR.R - 0.03, hh, 24, 1, true, ts, tl), new THREE.MeshBasicMaterial({map: parTex, side: THREE.DoubleSide, toneMapped: false}));
      parMesh.position.set(SCR.cx, yc + SCR.H / 2 - (v0 + v1) / 2 * SCR.H, 0); parMesh.name = 'pi-parallax'; grp.add(parMesh); }
    // ---- control desk ----
    { const t = DESK.tilt, ex = new THREE.Vector3(0, 0, 1), ey = new THREE.Vector3(Math.cos(t), Math.sin(t), 0), ez = new THREE.Vector3().crossVectors(ex, ey), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
      [deskCv, deskTex] = cvTex(DW, DH, false);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(DESK.w, DESK.d), new THREE.MeshBasicMaterial({map: deskTex, toneMapped: false})); top.quaternion.copy(q); top.position.set(DESK.x, Y + DESK.h, 0); top.name = 'pi-desk-top'; grp.add(top); st.deskTop = top;
      const body = new THREE.Mesh(new THREE.BoxGeometry(DESK.d * Math.cos(t) + 0.14, DESK.h - 0.05, DESK.w + 0.14), mats.steel); body.position.set(DESK.x + 0.02, Y + (DESK.h - 0.05) / 2, 0); body.name = 'pi-desk'; grp.add(body);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(DESK.d + 0.1, 0.05, DESK.w + 0.12), mats.bright); lip.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0)); lip.rotation.set(0, 0, t); lip.position.set(DESK.x, Y + DESK.h - 0.04, 0); grp.add(lip);
      walls.push({x0: DESK.x - 0.45, x1: DESK.x + 0.45, z0: -DESK.w / 2 - 0.1, z1: DESK.w / 2 + 0.1, y0: Y, y1: Y + DESK.h + 0.3});
      // slider knob (moves with the year)
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), new THREE.MeshBasicMaterial({color: 0xffd15c})); kn.rotation.x = Math.PI / 2; const kg = new THREE.Group(); kg.add(kn); kn.position.set(0, (0.5 - 0.74) * DESK.d, 0.03);
      top.add(kg); st.knob = kg; }
    // ---- orbital globe on a pedestal ----
    { const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 1.0, 24), mats.steel); ped.position.set(GLOBE.x, Y + 0.5, GLOBE.z); ped.name = 'pi-globe-pedestal'; grp.add(ped);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.03, 6, 40), mats.led); ring.rotation.x = Math.PI / 2; ring.position.set(GLOBE.x, Y + 1.0, GLOBE.z); grp.add(ring);
      walls.push({x0: GLOBE.x - 1, x1: GLOBE.x + 1, z0: GLOBE.z - 1, z1: GLOBE.z + 1, y0: Y, y1: Y + 3});
      const et = new THREE.TextureLoader().load(BASE + 'earth.jpg?v=1'); et.colorSpace = THREE.SRGBColorSpace;
      const gl = new THREE.Mesh(new THREE.SphereGeometry(GLOBE.r, LITE ? 32 : 48, LITE ? 20 : 32), new THREE.MeshBasicMaterial({map: et, toneMapped: false})); gl.position.set(GLOBE.x, Y + 2.25, GLOBE.z); gl.rotation.z = 0.41; gl.name = 'pi-globe'; grp.add(gl); st.globe = gl;
      const atm = new THREE.Mesh(new THREE.SphereGeometry(GLOBE.r * 1.07, 32, 20), new THREE.MeshBasicMaterial({color: 0x5ab4ff, transparent: true, opacity: 0.18, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false})); atm.position.copy(gl.position); grp.add(atm);
      const orb = new THREE.Group(); orb.position.copy(gl.position); grp.add(orb); st.orbits = orb; const SATS = []; st.sats = 0;
      for (const [p, ph] of [[0.35, 0], [-0.5, 1.4]]) { const pl = new THREE.Group(); pl.rotation.set(0, p, 97 * Math.PI / 180 - Math.PI / 2); orb.add(pl);
        const tor = new THREE.Mesh(new THREE.TorusGeometry(GLOBE.r * 1.3, 0.006, 4, 80), new THREE.MeshBasicMaterial({color: 0x9fd4ff, transparent: true, opacity: 0.55})); pl.add(tor);
        for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.08), new THREE.MeshBasicMaterial({color: 0xffe08a})); s.userData.a = ph + i * Math.PI / 4; s.userData.r = GLOBE.r * 1.3; pl.add(s); SATS.push(s); st.sats++; } }
      st.SATS = SATS; }
    // ---- telemetry panel ----
    { [teleCv, teleTex] = cvTex(512, 288, false); const fr = new THREE.Group(); fr.position.set(TELE.x, Y, TELE.z); fr.rotation.y = Math.atan2(-(-2 - TELE.x), -(0 - TELE.z)) + Math.PI; grp.add(fr);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), new THREE.MeshBasicMaterial({map: teleTex, toneMapped: false})); p.position.set(0, 1.9, 0.04); p.name = 'pi-telemetry'; fr.add(p);
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.5, 0.08), mats.steel); b.position.set(0, 1.9, 0); fr.add(b); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), mats.steel); leg.position.set(0, 0.6, -0.02); fr.add(leg);
      walls.push({x0: TELE.x - 1.2, x1: TELE.x + 1.2, z0: TELE.z - 0.5, z1: TELE.z + 0.5, y0: Y, y1: Y + 2.7}); }
    // ---- entrance plaque (west steps, facing arrivals from the launch complex gate) ----
    { const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'); g.fillStyle = '#0c1828'; g.fillRect(0, 0, 768, 384); g.strokeStyle = '#46b4ff'; g.lineWidth = 6; g.strokeRect(10, 10, 748, 364);
      txt(g, 'PLANETARY INTELLIGENCE', 384, 82, 54, '#ffffff', 'center', 800); txt(g, 'EARTH OBSERVATION', 384, 140, 36, '#9fd4ff', 'center', 600);
      txt(g, 'Ten years of the Earth, one slider: 2016 – 2026', 384, 205, 26, '#e8f1ff', 'center'); txt(g, 'Inspired by Planet AI  ·  ai.planet.com', 384, 250, 26, '#5dffa0', 'center', 600);
      txt(g, 'Imagery: USGS / MassGIS orthoimagery · NASA GIBS MODIS · NASA Blue Marble', 384, 318, 19, '#8fb8dd', 'center'); txt(g, 'RGB parallax panel is an illustrative simulation', 384, 346, 17, '#6f93ba', 'center');
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const fr = new THREE.Group(); const px = DK.x0 - nst * 0.32 - 2.2, pz = 4.6; fr.position.set(px, W3D.terrainH(A.x + px, A.z + pz), pz); fr.rotation.y = -Math.PI / 2; grp.add(fr);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({map: t})); p.position.set(0, 1.55, 0.05); fr.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.45, 0.1), mats.steel); b.position.set(0, 1.55, 0); fr.add(b);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), mats.steel); l.position.set(s * 1.1, 0.45, 0); fr.add(l); } }
    // ---- gravel path from the launch complex gate (x 611, z 908) to the steps ----
    { const pts = [[614, 908], [622, 902], [630, 893], [A.x + DK.x0 - nst * 0.32 - 0.2, A.z]], w = 2.4, pos = [], idx = [];
      const seq = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L); for (let k = 0; k < n; k++) seq.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } seq.push(pts[pts.length - 1]);
      seq.forEach((p, i) => { const q = seq[Math.min(seq.length - 1, i + 1)], o = seq[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[1] - o[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
        for (const s of [-1, 1]) { const x = p[0] + nx * s, z = p[1] + nz * s; pos.push(x - A.x, W3D.terrainH(x, z) + 0.05, z - A.z); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: 0x9a8e76, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2})); m.name = 'pi-path'; grp.add(m); }
    grp.updateMatrixWorld(true);
    // ---- walking: floors and walls (local frame = world offset) ----
    W3D.gHooks = W3D.gHooks || []; W3D.bHooks = W3D.bHooks || [];
    const near = (x, z) => Math.abs(x - A.x) < 22 && Math.abs(z - A.z) < 22;
    W3D.gHooks.push((x, z, y, g) => { if (!near(x, z)) return null; const lx = x - A.x, lz = z - A.z; let best = null;
      for (const f of floors) if (lx >= f.x0 && lx <= f.x1 && lz >= f.z0 && lz <= f.z1 && f.y <= y + 0.65 && f.y > g && (best === null || f.y > best)) best = f.y; return best; });
    W3D.bHooks.push((x, z, y) => { if (!near(x, z)) return false; const lx = x - A.x, lz = z - A.z;
      for (const w of walls) if (lx > w.x0 - 0.2 && lx < w.x1 + 0.2 && lz > w.z0 - 0.2 && lz < w.z1 + 0.2 && w.y1 > y + 0.35 && w.y0 < y + 1.7) return true; return false; });
    // ---- clickable controls (A-Frame .btn entities over the desk buttons; VR lasers + desktop mouse) ----
    const sc = document.querySelector('a-scene'); const wq = new THREE.Quaternion(); st.deskTop.getWorldQuaternion(wq); const eu = new THREE.Euler().setFromQuaternion(wq, 'YXZ');
    st.btnEls = [];
    if (sc) for (const b of BTN) { const cu = (b.u0 + b.u1) / 2, cv = (b.v0 + b.v1) / 2, p = st.deskTop.localToWorld(new THREE.Vector3((cu - 0.5) * DESK.w, (0.5 - cv) * DESK.d, 0.02));
      const e = document.createElement('a-entity'); e.setAttribute('class', 'btn'); e.setAttribute('id', 'pi-' + b.id); e.setAttribute('position', p.x.toFixed(3) + ' ' + p.y.toFixed(3) + ' ' + p.z.toFixed(3));
      e.setAttribute('rotation', (eu.x * 180 / Math.PI).toFixed(2) + ' ' + (eu.y * 180 / Math.PI).toFixed(2) + ' ' + (eu.z * 180 / Math.PI).toFixed(2));
      e.setAttribute('geometry', 'primitive: box; width: ' + ((b.u1 - b.u0) * DESK.w).toFixed(3) + '; height: ' + ((b.v1 - b.v0) * DESK.d).toFixed(3) + '; depth: 0.05');
      e.setAttribute('material', 'shader: flat; transparent: true; opacity: 0; depthWrite: false');
      e.addEventListener('click', () => act(b.id)); sc.appendChild(e); st.btnEls.push(e); }
    // ---- live loop: visibility, imagery on approach, globe + satellites, play, parallax ----
    const cam = new THREE.Vector3(); let lastPlay = 0, lastTele = 0, dist = 1e9;
    const dCam = () => { const s = document.querySelector('a-scene'); if (!s || !s.camera) return 1e9; s.camera.getWorldPosition(cam); return Math.hypot(cam.x - A.x, cam.z - A.z); };
    setInterval(() => { dist = dCam(); const v = dist < 900; if (grp.visible !== v) grp.visible = v; if (st.btnEls) for (const e of st.btnEls) { const o = e.object3D; if (o && o.visible !== (dist < 60)) o.visible = dist < 60; }
      if (dist < 400) loadImages(); }, 1000);
    let t0 = performance.now(); const tick = () => { const now = performance.now(), t = (now - t0) / 1000;
      if (grp.visible && dist < 250) { st.globe.rotation.y = t * 0.12; for (const s of st.SATS) { const a = s.userData.a + t * 0.35; s.position.set(Math.cos(a) * s.userData.r, Math.sin(a) * s.userData.r, 0); s.rotation.z = a; }
        if (st.play && now - lastPlay > 1600) { lastPlay = now; st.year = st.year >= 2026 ? 2016 : st.year + 1; draw(); }
        if (now - lastTele > 1000 && dist < 80) { lastTele = now; drawTele(); }
        if (st.mode === 2 && dist < 90) drawParallax(t); }
      setTimeout(tick, st.mode === 2 && dist < 90 ? 80 : 160); }; tick();
    draw(); drawTele(); drawParallax(0); updPar();
    let tris = 0, meshes = 0; grp.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n; } });
    st.tris = Math.round(tris); st.meshes = meshes; st.floors = floors; st.walls = walls; st.group = grp; st.ready = true;
    console.log('planetintel ready', JSON.stringify({tris: st.tris, meshes, floor: Y, ground: [+gmin.toFixed(2), +gmax.toFixed(2)], steps: nst}));
  }
  /* ---------------- spots ---------------- */
  W3D.spots = W3D.spots || {};
  const go = (lx, lz, yaw, msg) => () => { if (!st.ready) return setTimeout(go(lx, lz, yaw, msg), 400); loadImages();
    if (window.JFVR && JFVR.fly) { JFVR.fly = false; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', 'Fly: OFF'); }
    W3D.teleportTo(A.x + lx, st.floor, A.z + lz, yaw); hud(msg); };
  W3D.spots['planetary-intelligence'] = go(-1.5, 0, -90, 'Planetary Intelligence - Earth Observation. Use the desk: 3 view modes, Play, and the 2016-2026 time slider');
  W3D.spots['planet-ai'] = W3D.spots['planetary-intelligence'];
  wait(() => { try { build(); } catch (e) { console.error('planetintel', e && e.stack || e); } });
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (/^(planetary-intelligence|planet-ai)$/.test(sp)) wait(() => setTimeout(() => { const f = W3D.spots[sp]; if (f) f(); }, 2500));
})();
