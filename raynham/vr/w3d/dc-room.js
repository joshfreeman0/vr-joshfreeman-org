/* Washington, D.C. room (Dec 4 2026, the owner: "We could build Washington DC next but make it the original 10 miles square." and
   "And make the train from Fall River to Washington DC. Build Union station in dc.").
   Loaded on demand by roomloader.js (room "dc"). Registers the city with cities.js (the city itself is /raynham/vr/w3d/city/dc.js, built only
   when you go there, one city in memory at a time), the dc-* spots, an in-city jump that does not rebuild the city, and keeps the city
   loaded anywhere inside the 1791 square (it is 14 km corner to corner) and in its Fall River Depot / train-ride scenes. */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const DEF = {name: 'Washington DC', x: 240000, z: 140000, yaw: 0, v: 1};
  // spot name -> local spot id in the city module (or a ride)
  const MAP = {
    'dc': 'mall', 'washington-dc': 'mall', 'washington': 'mall', 'dc-mall': 'mall', 'national-mall': 'mall', 'dc-aerial': 'aerial', 'ten-miles-square': 'aerial', 'dc-mall-aerial': 'mall-aerial',
    'dc-capitol': 'capitol', 'us-capitol': 'capitol', 'dc-capitol-east': 'capitol-east', 'dc-white-house': 'white-house', 'white-house': 'white-house', 'dc-white-house-north': 'white-house-north',
    'dc-monument': 'monument', 'washington-monument': 'monument', 'dc-lincoln': 'lincoln', 'lincoln-memorial': 'lincoln', 'dc-lincoln-inside': 'lincoln-inside', 'dc-jefferson': 'jefferson', 'jefferson-memorial': 'jefferson',
    'dc-smithsonian': 'smithsonian', 'smithsonian': 'smithsonian', 'dc-library-of-congress': 'library-of-congress', 'library-of-congress': 'library-of-congress', 'dc-supreme-court': 'supreme-court',
    'dc-pentagon': 'pentagon', 'pentagon': 'pentagon', 'dc-arlington': 'arlington', 'arlington-house': 'arlington', 'dc-arlington-cemetery': 'arlington-cemetery', 'arlington-cemetery': 'arlington-cemetery',
    'dc-memorial-bridge': 'memorial-bridge', 'dc-alexandria': 'alexandria', 'old-town-alexandria': 'alexandria', 'dc-masonic': 'masonic', 'dc-jones-point': 'jones-point', 'jones-point': 'jones-point',
    'dc-boundary-stone': 'boundary-stone', 'dc-north-corner': 'north-corner', 'dc-east-corner': 'east-corner', 'dc-west-corner': 'west-corner', 'dc-south-corner': 'south-corner',
    'dc-union-station': 'union-station', 'union-station': 'union-station', 'dc-union-station-hall': 'union-station-hall', 'dc-union-station-platform': 'union-station-platform',
    'fall-river-depot': 'fall-river-depot', 'fall-river-station': 'fall-river-depot',
    'train-to-dc': 'ride:dc', 'dc-train-ride': 'ride:dc', 'dc-train-to-fall-river': 'ride:fr', 'train-to-fall-river': 'ride:fr'
  };
  window.FP_DC_SPOTS = Object.keys(MAP);
  const hud = t => { if (window.JFVR && JFVR.hud) JFVR.hud(t); };
  const inDC = () => { const C = W3D.cities; return !!(C && C.current && C.current() === 'dc' && C.isReady('dc')); };
  function run(k) { const m = W3D.dcCity, id = MAP[k]; if (!m || !id) return; if (id.startsWith('ride:')) { const dir = id.slice(5); m.go(dir === 'dc' ? 'fall-river-depot' : 'union-station-platform'); setTimeout(() => m.board(dir), 700); } else m.go(id); }
  function spot(k) { const f = function () { const C = W3D.cities; if (!C) return; if (!C.DEFS.dc) C.DEFS.dc = DEF; if (inDC()) return run(k);
      if (W3D.saucer && W3D.saucer.seat && W3D.saucer.seat() >= 0) try { W3D.saucer.leave(true); } catch (e) {}
      hud("Building Raynham's 3D graphics: Washington, D.C. (1791)\u2026"); C.enter('dc');
      Promise.resolve(C.load('dc')).then(() => { const t0 = performance.now(); (function w() { if (!W3D.dcCity || (W3D.arrival && W3D.arrival.active)) { if (performance.now() - t0 < 60000) setTimeout(w, 150); return; } run(k); })(); }); };
    f.__dc = 1; return f; }
  function reg() {
    if (!W3D.cities || !W3D.spots) return setTimeout(reg, 80);
    if (!W3D.cities.DEFS.dc) W3D.cities.DEFS.dc = DEF;
    for (const k in MAP) if (!W3D.spots[k] || !W3D.spots[k].__dc) W3D.spots[k] = spot(k);
    // jumps between D.C. spots while you are in D.C.: no rebuild (goWorld would unload the city first)
    if (typeof window.goWorld === 'function' && !window.goWorld.__dc) { const gw = window.goWorld; const w = function (s) { if (MAP[s] && inDC()) { try { const lc = document.querySelector('[camera]'); const L = lc && lc.components['look-controls']; if (L && !document.querySelector('a-scene').is('vr-mode')) L.pitchObject.rotation.x = 0; } catch (e) {} return run(s); } return gw.apply(this, arguments); }; w.__dc = 1; Object.keys(gw).forEach(p => { w[p] = gw[p]; }); window.goWorld = w; }
    if (!W3D.cityKeep || !W3D.cityKeep.__dc) { const prev = W3D.cityKeep; const k = function (x, z) { const C = W3D.cities; if (C && C.current && C.current() === 'dc') { const lx = x - DEF.x, lz = z - DEF.z;
        if (Math.hypot(lx, lz) < 26000 || Math.hypot(lx + 30000, lz) < 5000 || Math.hypot(lx - 30000, lz) < 5000) return true; } return prev ? prev(x, z) : false; }; k.__dc = 1; W3D.cityKeep = k; }
  }
  reg();
  // world.js may rebuild W3D.spots / other rooms may re-wrap goWorld after us: keep ours for a while
  let n = 0; const iv = setInterval(() => { reg(); if (++n > 120) clearInterval(iv); }, 1000);
  // ?spot= deep link (roomloader loads this room; run the spot if nothing else did)
  const sp = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
  if (MAP[sp]) { const t0 = performance.now(); (function w() { if (!window.W3D_READY || !W3D.spots || !W3D.cities) return setTimeout(w, 250); setTimeout(() => { const C = W3D.cities; if (!(C.current && C.current() === 'dc')) W3D.spots[sp](); }, 1500); })(); }
})();
