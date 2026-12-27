/* Northeast University & Ballroom Circuit (Dec 2 2026: "build out Northeastern University, Harvard, Boston University, Tufts,
   Brown, Columbia, Yale, UMass Boston ... MIT also ... a quick way between them, especially to the Ballroom dance teams and clubs ...
   at BU build out the Tennis complex").
   One lean FP_ROOMS guest room per campus (module vr/w3d/universities-rooms.js, built inside this page so Quest stays in VR): the
   school's signature landmark in its real style, a name plaque with a few facts, and a Ballroom Dance hall (sprung hardwood floor,
   mirrors, chandeliers, school-coloured banner; generic team / club names only, no people). Boston University adds the BU Tennis
   Complex (indoor + outdoor hardcourts).
   The Ballroom Circuit shuttle board: one at every campus and one in every ballroom hall. At Raynham it is menu-only
   (Dec 5 2026: the sign on Bank Hill felt too private out in the open, so the Bank terrace board was removed): Go to >
   Rooms > "Ballroom Circuit" next to Grand Ballroom (2D list, VR menu bar, and the wrist menu's Worlds & Rooms tab). One click flies you to any campus or ballroom hall.
   Spots / links: ?spot=<campus> (harvard, mit, northeastern, bu, tufts, umass-boston, brown, yale, columbia), ?spot=<campus>-ballroom,
   ?spot=bu-tennis. To add a campus: one entry in CAMPUSES here + one builder in universities-rooms.js. */
(function () {
  'use strict';
  const MOD = '/raynham/vr/w3d/universities-rooms.js?v=1';
  // key, full name, short label, ballroom hall name, colours [primary, secondary], aliases
  const CAMPUSES = [
    ['harvard', 'Harvard University', 'Harvard', 'Harvard Ballroom Dance Team', ['#a51c30', '#ffffff'], ['harvard-yard', 'harvard-university']],
    ['mit', 'Massachusetts Institute of Technology', 'MIT', 'MIT Ballroom Dance Team', ['#a31f34', '#8a8b8c'], ['mit-dome', 'great-dome', 'killian-court']],
    ['northeastern', 'Northeastern University', 'Northeastern', 'Northeastern Ballroom', ['#c8102e', '#111111'], ['neu', 'northeastern-university']],
    ['bu', 'Boston University', 'BU', 'BU Ballroom', ['#cc0000', '#ffffff'], ['boston-university']],
    ['tufts', 'Tufts University', 'Tufts', 'Tufts Ballroom', ['#3e8ede', '#512c1d'], ['tufts-university', 'ballou-hall']],
    ['umass-boston', 'University of Massachusetts Boston', 'UMass Boston', 'UMass Boston Ballroom', ['#005a8b', '#ffffff'], ['umb', 'umassboston', 'umass-b']],
    ['brown', 'Brown University', 'Brown', 'Brown Ballroom', ['#4e3629', '#c00404'], ['brown-university', 'van-wickle-gates']],
    ['yale', 'Yale University', 'Yale', 'Yale Ballroom', ['#00356b', '#ffffff'], ['yale-university', 'harkness-tower', 'old-campus']],
    ['columbia', 'Columbia University', 'Columbia', 'Columbia Ballroom', ['#1d4f91', '#b9d9eb'], ['columbia-university', 'low-library']]];
  const roomOf = k => 'uni-' + k;
  // every destination: id -> [campus key, part ('campus' | 'ballroom' | 'tennis'), label]
  const DEST = {};
  for (const c of CAMPUSES) { DEST[c[0]] = [c[0], 'campus', c[2]]; DEST[c[0] + '-ballroom'] = [c[0], 'ballroom', c[3]]; }
  DEST['bu-tennis-room'] = ['bu', 'tennis', 'BU Tennis (concept hall)'];   // Dec 5: 'bu-tennis' = the real courts (bu-campus.js)
  const ALIAS = {};
  for (const c of CAMPUSES) { ALIAS[c[0]] = c[0]; ALIAS[c[0] + '-ballroom'] = c[0] + '-ballroom'; ALIAS[c[0] + '-ballroom-dance'] = c[0] + '-ballroom';
    for (const a of c[5]) { ALIAS[a] = c[0]; ALIAS[a + '-ballroom'] = c[0] + '-ballroom'; } }
  Object.assign(ALIAS, {'bu-tennis-room': 'bu-tennis-room', 'university-circuit': 'harvard', 'ballroom-circuit': 'harvard-ballroom'});
  const isUni = n => !!n && /^uni-/.test(n);
  const hud = m => { if (window.W3D && W3D.toast) W3D.toast(m, 3000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); };
  let back = null, pending = null;
  function catalog() { if (!window.FP_ROOMS) return false; for (const c of CAMPUSES) if (!FP_ROOMS.CATALOG[roomOf(c[0])]) FP_ROOMS.CATALOG[roomOf(c[0])] = {title: c[1], module: MOD, fallbackUrl: null}; return true; }
  (function cat() { if (!catalog()) setTimeout(cat, 300); })();
  function closeMenu() { const bar = document.getElementById('vrbar'), mt = document.querySelector('[menu-toggle]');
    if (bar && bar.object3D && bar.object3D.visible && mt && mt.components['menu-toggle']) try { mt.components['menu-toggle'].toggle(); } catch (e) {} }
  function savePose() { const cam = document.querySelector('[camera]'), rig = document.querySelector('#rig');
    if (!cam || !rig || !window.W3D || !W3D.root || !W3D.root.visible || W3D.inRoom) return null;
    const p = cam.object3D.getWorldPosition(new THREE.Vector3()); return {x: p.x, y: rig.object3D.position.y, z: p.z, yaw: rig.object3D.rotation.y * 180 / Math.PI}; }
  // go(dest): fly to a campus, its ballroom hall or the BU tennis complex
  async function go(id) {
    if (window.FP_BU && FP_BU.has(id)) { showPicker(false); closeMenu(); return FP_BU.go(id); }   // real BU places (bu-campus.js)
    const d = DEST[ALIAS[id] || id]; const R = window.FP_ROOMS; if (!d) return false;
    if (!R || R.busy || !window.W3D || !W3D.root || !catalog()) { hud('The University Circuit is still loading - try again'); return false; }
    showPicker(false); closeMenu(); const room = roomOf(d[0]);
    if (R.current === room && window.FP_UNIROOM && FP_UNIROOM.go) { FP_UNIROOM.go(d[1]); return true; }
    if (R.current) { const keep = isUni(R.current) ? back : null; await R.leave({}); back = keep || savePose(); }
    else back = savePose();
    pending = d[1]; hud('Flying to ' + d[2] + '...');
    const ok = await R.enter(room, {via: 'menu', part: d[1]});
    pending = null; if (!ok) hud(d[2] + ' could not load - try again');
    return ok;
  }
  async function home() {
    showPicker(false); const R = window.FP_ROOMS; if (!R || !R.current) return; const b = back; back = null;
    await R.leave(b ? {} : {spot: 'terrace'});
    if (b && window.W3D && W3D.teleportTo) W3D.teleportTo(b.x, b.y, b.z, b.yaw);
  }

  // ---------- the Ballroom Circuit shuttle board (A-Frame entity; used in the world, in every room and as the VR picker) ----------
  function btn(parent, label, x, y, w, color, fn, fs) {
    const p = document.createElement('a-plane'); p.className = 'btn'; p.setAttribute('width', w); p.setAttribute('height', 0.2);
    p.setAttribute('position', x + ' ' + y + ' 0.012'); p.setAttribute('material', 'shader:flat;side:double;color:' + color);
    const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111');
    t.setAttribute('width', fs || 1.55); t.setAttribute('position', '0 0 0.006'); p.appendChild(t);
    p.addEventListener('click', ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); fn(); }); parent.appendChild(p); return p;
  }
  function txt(parent, v, x, y, w, c) { const t = document.createElement('a-text'); t.setAttribute('value', v); t.setAttribute('align', 'center'); t.setAttribute('color', c);
    t.setAttribute('width', w); t.setAttribute('position', x + ' ' + y + ' 0.012'); parent.appendChild(t); return t; }
  // board(parentEl, {here, post, picker}) -> entity, 2.7 m wide x 2.9 m tall, centre at its origin; 'here' = campus key you are at
  function board(parentEl, o) {
    o = o || {}; const e = document.createElement('a-entity'); e.className = 'uni-board';
    const bg = document.createElement('a-plane'); bg.className = 'btn'; bg.dataset.blocker = '1'; bg.setAttribute('width', 2.8); bg.setAttribute('height', 2.95);
    bg.setAttribute('material', 'shader:flat;side:double;color:#0d1b2e'); e.appendChild(bg);
    const fr = document.createElement('a-plane'); fr.setAttribute('width', 2.9); fr.setAttribute('height', 3.05); fr.setAttribute('position', '0 0 -0.01');
    fr.setAttribute('material', 'shader:flat;side:double;color:#d4af37'); e.appendChild(fr);
    txt(e, 'BALLROOM CIRCUIT SHUTTLE', 0, 1.3, 3.4, '#ffd700');
    txt(e, 'Northeast universities + their ballroom dance halls. Click to fly there.', 0, 1.14, 2.3, '#e8eef8');
    txt(e, 'CAMPUS', -0.66, 0.98, 1.6, '#9ffcff'); txt(e, 'BALLROOM HALL', 0.66, 0.98, 1.6, '#ffc2e0');
    CAMPUSES.forEach((c, i) => { const y = 0.8 - i * 0.235, here = o.here === c[0];
      btn(e, (here ? '> ' : '') + c[2], -0.66, y, 1.24, here ? '#9ffcff' : '#ffd700', () => go(c[0]));
      btn(e, c[3], 0.66, y, 1.24, here ? '#ffc2e0' : '#f7d9a8', () => go(c[0] + '-ballroom'), c[3].length > 22 ? 1.35 : 1.55); });
    const yb = 0.8 - CAMPUSES.length * 0.235;
    btn(e, 'BU Campus >', -0.66, yb, 1.24, '#b8f0a0', () => showBuList(true));
    if (o.picker) btn(e, 'Close', 0.66, yb, 1.24, '#c9a24a', () => showPicker(false));
    else if (o.homeBtn !== false && (o.here || o.inRoom)) btn(e, 'Back to Raynham', 0.66, yb, 1.24, '#9ffcff', () => home());
    if (o.post) { const post = document.createElement('a-box'); post.setAttribute('width', 0.12); post.setAttribute('depth', 0.12); post.setAttribute('height', o.post);
      post.setAttribute('position', '0 ' + (-1.5 - o.post / 2) + ' -0.07'); post.setAttribute('material', 'color:#5a4a2a;roughness:0.6;metalness:0.4'); e.appendChild(post); }
    if (o.position) e.setAttribute('position', o.position); if (o.rotation) e.setAttribute('rotation', o.rotation); if (o.scale) e.setAttribute('scale', o.scale);
    parentEl.appendChild(e); refresh(); return e;
  }
  const BU_LIST = [['bu-campus', 'BU campus overview'], ['bu-gsu', 'George Sherman Union (student center)'], ['bu-marsh-chapel', 'Marsh Chapel + Marsh Plaza'], ['bu-agganis', 'Agganis Arena'], ['bu-fitrec', 'FitRec'], ['bu-case-gym', 'Case Gym / Walter Brown Arena'], ['bu-nickerson', 'Nickerson Field'], ['bu-tennis', 'Outdoor tennis courts'], ['bu-tennis-indoor', 'Track & Tennis Center'], ['bu-tennis-view', 'View from Walker Memorial'], ['bu-cas', 'College of Arts & Sciences'], ['bu-mugar', 'Mugar Library'], ['bu-cds', 'Computing & Data Sciences']];
  // BU campus sub-list (bu-campus.js places): a second board in VR, a section in the 2D picker
  let buBoard = null;
  function showBuList(on) { if (!window.FP_BU) return; if (!buBoard) { if (!on) return; const sc = document.querySelector('a-scene'); if (!sc) return; const e = document.createElement('a-entity'); e.className = 'uni-board'; const bg = document.createElement('a-plane'); bg.className = 'btn'; bg.dataset.blocker = '1'; bg.setAttribute('width', 2.8); bg.setAttribute('height', 0.45 + BU_LIST.length * 0.235); bg.setAttribute('material', 'shader:flat;side:double;color:#3a0a0a'); e.appendChild(bg); const h = BU_LIST.length * 0.235 / 2;
      txt(e, 'BOSTON UNIVERSITY CAMPUS', 0, h + 0.1, 3.0, '#ffd0d0'); BU_LIST.forEach((b, i) => btn(e, b[1], 0, h - 0.15 - i * 0.235, 2.5, '#ffd9d9', () => { showBuList(false); closeMenu(); FP_BU.go(b[0]); }, 2.2)); btn(e, 'Close', 0, -h - 0.12, 1.2, '#c9a24a', () => showBuList(false)); sc.appendChild(e); buBoard = e; e.setAttribute('scale', '0.62 0.62 0.62'); }
    if (on) { showPicker(false); const cam = document.querySelector('[camera]'); if (cam) { const p = cam.object3D.getWorldPosition(new THREE.Vector3()), q = cam.object3D.getWorldQuaternion(new THREE.Quaternion()), f = new THREE.Vector3(0, 0, -1.7).applyQuaternion(q); buBoard.object3D.position.set(p.x + f.x, p.y, p.z + f.z); buBoard.object3D.rotation.set(0, Math.atan2(-f.x, -f.z) + Math.PI, 0); } }
    buBoard.setAttribute('visible', on); buBoard.object3D.visible = on; refresh(); }
  function refresh() { setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 300); }
  // VR picker: the board in front of you
  let picker = null;
  function showPicker(on) {
    if (!picker) { if (!on) return; const sc = document.querySelector('a-scene'); if (!sc) return; picker = board(sc, {picker: true}); picker.id = 'uni-picker'; picker.setAttribute('scale', '0.62 0.62 0.62'); }
    if (on) { if (window.JFVR && JFVR.placeInFront) JFVR.placeInFront(picker, 1.7, 0.1); else { const cam = document.querySelector('[camera]'); if (cam) { const p = cam.object3D.getWorldPosition(new THREE.Vector3()), q = cam.object3D.getWorldQuaternion(new THREE.Quaternion()), f = new THREE.Vector3(0, 0, -1.7).applyQuaternion(q); picker.object3D.position.set(p.x + f.x, p.y, p.z + f.z); picker.object3D.rotation.set(0, Math.atan2(-f.x, -f.z) + Math.PI, 0); } } }
    picker.setAttribute('visible', on); picker.object3D.visible = on; refresh();
  }
  // 2D picker (desktop / phone)
  function picker2D(on) {
    let d = document.getElementById('uni-2d');
    if (!on) { if (d) d.style.display = 'none'; return; }
    if (!d) { d = document.createElement('div'); d.id = 'uni-2d';
      d.style.cssText = 'position:fixed;z-index:40;left:50%;top:50%;transform:translate(-50%,-50%);max-height:86vh;overflow:auto;background:#0d1b2e;color:#e8eef8;border:3px solid #d4af37;border-radius:12px;padding:14px 16px;font:14px system-ui,sans-serif;width:min(520px,92vw);box-shadow:0 6px 30px rgba(0,0,0,.6)';
      let h = '<div style="font:700 18px Georgia,serif;color:#ffd700;margin-bottom:4px">Ballroom Circuit shuttle</div><div style="margin-bottom:10px">Northeast universities and their ballroom dance halls. Click to fly there.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">';
      for (const c of CAMPUSES) h += '<button data-uni="' + c[0] + '" style="background:#ffd700">' + c[2] + '</button><button data-uni="' + c[0] + '-ballroom" style="background:#f7d9a8">' + c[3] + '</button>';
      h += '</div><div style="font:700 15px Georgia,serif;color:#ffb0b0;margin:12px 0 4px">Boston University campus (Commonwealth Ave)</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">'; for (const b of BU_LIST) h += '<button data-uni="' + b[0] + '" style="background:#ffd9d9">' + b[1] + '</button>'; h += '<button data-uni="close" style="background:#c9a24a">Close</button></div>';
      d.innerHTML = h; d.querySelectorAll('button').forEach(b => { b.style.cssText += ';border:0;border-radius:8px;padding:8px 6px;color:#111;font:600 13px system-ui,sans-serif;cursor:pointer';
        b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); const k = b.dataset.uni; picker2D(false); if (k !== 'close') go(k); }); });
      document.body.appendChild(d); }
    d.style.display = '';
  }

  // ---------- Raynham: no board out in the world (Dec 5 2026: removed from the Bank terrace on Bank Hill; menu entries only) ----------
  function plaza() { const old = document.getElementById('uni-board-fp'); if (old && old.parentNode) old.parentNode.removeChild(old); }
  window.FP_UNI = {CAMPUSES, DEST, ALIAS, go, home, board, picker: showPicker, picker2D, get back() { return back; }, get pending() { return pending; }};
  (function reg() { if (!window.W3D || !W3D.spots) return setTimeout(reg, 300); for (const id of Object.keys(DEST)) if (!W3D.spots[id]) W3D.spots[id] = () => go(id); })();
  // the menu's Leave room (worldrooms.js) brings you back the same way when you are on a campus
  (function wrapHome() { const WR = window.FP_WORLDROOMS; if (!WR || !WR.home) return setTimeout(wrapHome, 500); if (WR.home._uni) return;
    const og = WR.home, w = function () { if (window.FP_ROOMS && isUni(FP_ROOMS.current)) return home(); return og.apply(this, arguments); }; w._uni = 1; WR.home = w; })();
  const QS = new URLSearchParams(location.search), q = (QS.get('room') || QS.get('spot') || '').toLowerCase(), hit = ALIAS[q];
  if (hit) (function wait(n) {
    if (n > 240) return; const ready = window.W3D_READY && window.W3D && W3D.root && W3D.spots && window.FP_ROOMS && !(W3D.arrival && W3D.arrival.active);
    if (!ready) return setTimeout(() => wait(n + 1), 500);
    setTimeout(() => { const R = window.FP_ROOMS; if (R.current === roomOf(DEST[hit][0]) || R.busy) { if (window.FP_UNIROOM && FP_UNIROOM.go) FP_UNIROOM.go(DEST[hit][1]); return; } go(hit); }, 2500); })(0);
  function menus() {
    const far = document.getElementById('go-far'), bar = document.getElementById('vrbar');
    if (far && !document.getElementById('unilink')) { const b = document.createElement('button'); b.id = 'unilink'; b.type = 'button'; b.textContent = 'Ballroom Circuit';
      b.title = 'Northeast universities and their ballroom dance halls';
      b.addEventListener('click', ev => { ev.preventDefault(); picker2D(true); });
      const gb = document.getElementById('ballroomlink'); if (gb && far.contains(gb)) gb.after(b); else far.appendChild(b); }
    if (bar && !document.getElementById('jfv-uni')) { const p = document.createElement('a-plane'); p.id = 'jfv-uni'; p.className = 'btn';
      p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#f7d9a8');
      const t = document.createElement('a-text'); t.setAttribute('value', 'Ballroom Circuit'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005');
      p.appendChild(t); p.addEventListener('click', () => { closeMenu(); showPicker(true); }); bar.appendChild(p); }
  }
  function init() { menus(); plaza(); }
  const sc = document.querySelector('a-scene');
  if (!sc) document.addEventListener('DOMContentLoaded', init); else if (sc.hasLoaded) init(); else sc.addEventListener('loaded', init);
  setTimeout(menus, 4000);
})();
