/* Raynham UX pass (Dec 12 2026, the owner: "Build the top fixes on vr.joshfreeman.org/raynham, leading with the real Raynham restoration plan").
   Additive only, 2D page only (desktop and phone 3D); nothing here runs inside a VR session or changes VR controls.
   1. Welcome card over the 3D load on desktop (bare / only; any ?spot= ?room= ?vr= ?3d= ... link, a #hash, phones, Quest/VR browsers
      and ?quest=1 skip it). Real progress: scripts loaded on the page + the world's own load stages (FP_INSTANT marks, W3D_READY).
   2. 4-stop "Start here" tour (Next / Exit), using the world's own spots: home (pond view), thrasher-tunnel, kp-bridge, terrace. ?tour=1 starts it.
   3. Go-to menu: "Start here" section, live search box, Restoration Plan / Architectural Concept / Space & Sci-Fi badges and one-line
      notes on each section. Buttons stay where menutabs.js files them (no ids or data-w on anything added here, so it never refiles them).
   4. "Concept exhibit - play money" signs standing in the banking hall and the vault.
   ?ux=0 turns all of it off. */
(function () {
  'use strict';
  if (window.FP_UX || /[?&]ux=0/.test(location.search) || window.FP_MGATE || window.FP_ICELAND_DIRECT) return;
  const UX = window.FP_UX = {};
  const ua = navigator.userAgent || '', QS = new URLSearchParams(location.search);
  const VRUA = /OculusBrowser|Quest|Pico|Wolvic|Mobile VR/i.test(ua) || QS.get('quest') === '1';
  const el = (t, a, h) => { const e = document.createElement(t); if (a) for (const k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; };
  const css = el('style', {}, [
    '#fpux-wel{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;background:rgba(12,28,44,.45);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}',
    '#fpux-wel .c{width:min(92vw,620px);box-sizing:border-box;padding:24px 26px 18px;border-radius:18px;background:rgba(16,34,54,.94);border:1px solid rgba(255,215,0,.55);color:#f4f1e6;box-shadow:0 14px 40px rgba(0,0,0,.35)}',
    '#fpux-wel .k{font:700 13px/1 Georgia,serif;letter-spacing:.2em;color:#ffd977}#fpux-wel h1{font:700 26px/1.25 Georgia,serif;margin:8px 0 10px;color:#fff}',
    '#fpux-wel p{margin:0 0 14px;color:#dfe8f0}#fpux-wel .b{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 14px}',
    '#fpux-wel .b button{flex:1 1 170px;padding:11px 14px;border-radius:999px;border:1px solid #c9a24a;background:transparent;color:#ffe9a8;font:700 15px/1.2 inherit;cursor:pointer}',
    '#fpux-wel .b button.p{background:#c9a24a;color:#1b2430}#fpux-wel .b button:hover{filter:brightness(1.12)}',
    '#fpux-wel .pg{height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}#fpux-wel .pg i{display:block;height:100%;width:3%;background:#ffd700;transition:width .4s}',
    '#fpux-wel .st{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:#cfd8e2;margin:6px 0 10px}',
    '#fpux-wel .f{font-size:12.5px;color:#aab6c4;border-top:1px solid rgba(255,255,255,.12);padding-top:9px}#fpux-wel .f a{color:#ffd977}',
    '#fpux-tour{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:2147481000;width:min(94vw,560px);box-sizing:border-box;padding:12px 16px;border-radius:14px;background:rgba(16,34,54,.93);border:1px solid rgba(255,215,0,.5);color:#f4f1e6;font:15px/1.45 -apple-system,system-ui,sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.3)}',
    '#fpux-tour b{color:#ffd977}#fpux-tour .r{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}#fpux-tour button{padding:8px 14px;border-radius:999px;border:1px solid #c9a24a;background:transparent;color:#ffe9a8;font-weight:700;cursor:pointer}#fpux-tour button.p{background:#c9a24a;color:#1b2430}',
    '#ui .fpux-top{margin:4px 0 6px}#ui .fpux-q{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,215,0,.5);background:rgba(255,255,255,.95);color:#1b2430;font-size:15px}',
    '#ui .fpux-bd{display:inline-block;font:700 10.5px/1 system-ui,sans-serif;padding:3px 7px;border-radius:999px;margin-left:8px;vertical-align:2px;letter-spacing:.02em}',
    '#ui .fpux-bd.r{background:#d5ecd9;color:#1d5a2c}#ui .fpux-bd.a{background:#efe0c2;color:#6b4a10}#ui .fpux-bd.s{background:#d9dcf5;color:#2b3480}#ui .fpux-bd.m{background:#dde8f2;color:#20466b}',
    '#ui .fpux-d{order:-100;flex:1 1 100%;width:100%;font-size:12.5px;line-height:1.35;color:#cfd8e2;margin:0 4px 4px;font-weight:400}',
    '#ui .fpux-b,#ui .fpux-r{text-decoration:none}#ui .fpux-b.p{font-weight:700}#ui .fpux-none{font-size:13px;color:#ffe9a8;margin:6px 4px;display:none}#ui .fpux-res{margin-top:6px}#ui .fpux-res:empty{display:none}#ui .fpux-rs{opacity:.6;font-size:12px;font-weight:400}'
  ].join(''));
  document.head.appendChild(css);
  const go = w => { if (typeof window.goWorld === 'function') window.goWorld(w); };
  const ready = fn => { if (window.W3D_READY) return fn(); const t = setInterval(() => { if (window.W3D_READY) { clearInterval(t); fn(); } }, 400); };

  /* ---------- tour ---------- */
  const STOPS = [
    ['home', 'Raynham overlook', 'The restored pond seen from above. Raynham was once about two miles long; by the 1790s it had shrunk to a swamp. Restoration Plan v6 brings the water back on the real USGS terrain.'],
    ['thrasher-tunnel', 'Restoration works: Thrasher St &amp; rail tunnel', 'Part of Restoration Plan v6: Thrasher St is relocated and the rail line runs through a tunnel to make room for the pond, its wetlands and a herring passage.'],
    ['kp-bridge', "King's Pond &amp; shoreline", "King's Pond is joined to the main pond in the plan, with a ring road, a stone bridge and a planted shoreline on the regraded landfill and quarry ground."],
    ['terrace', 'Bank &amp; concept exhibits', 'The Bank of the United States compound is a creative architectural concept with play money only, not a real bank. Versailles, SpaceX and the Mars Colony are in the menu under their own badges.']];
  let ti = -1, tp = null;
  function tourShow() {
    if (!tp) { tp = el('div', {id: 'fpux-tour', role: 'dialog', 'aria-label': 'Raynham tour'}); document.body.appendChild(tp); }
    const s = STOPS[ti];
    tp.innerHTML = '<div><b>Stop ' + (ti + 1) + ' of 4: ' + s[1] + '</b></div><div>' + s[2] + '</div><div class="r"><button type="button" class="x">Exit tour</button>' +
      (ti < 3 ? '<button type="button" class="p n">Next stop</button>' : '<button type="button" class="p d">Finish</button>') + '</div>';
    tp.querySelector('.x').onclick = tourEnd; const n = tp.querySelector('.n'), d = tp.querySelector('.d');
    if (n) n.onclick = () => { ti++; tourGo(); }; if (d) d.onclick = tourEnd;
  }
  function tourGo() { go(STOPS[ti][0]); tourShow(); }
  function tourEnd() { ti = -1; if (tp) { tp.remove(); tp = null; } }
  UX.tour = () => ready(() => { ti = 0; tourGo(); });
  UX.tourEnd = tourEnd;
  document.addEventListener('DOMContentLoaded', () => { const sc = document.querySelector('a-scene'); if (sc) sc.addEventListener('enter-vr', tourEnd); });
  if (QS.get('tour') === '1' && !VRUA) UX.tour();

  /* ---------- welcome card ---------- */
  const skipKeys = [...QS.keys()].some(k => !/^(utm_|fbclid|gclid|ref$)/i.test(k));
  const showWel = !VRUA && !window.FP_PHONE && !skipKeys && location.hash.length < 2 && /^\/(vr\/?)?(index\.html)?$/.test(location.pathname);
  function welcome() {
    if (!document.body) return setTimeout(welcome, 30);
    const w = el('div', {id: 'fpux-wel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fpux-h'}, '<div class="c">' +
      '<div class="k">RAYNHAM &middot; RAYNHAM &amp; TAUNTON, MA</div>' +
      '<h1 id="fpux-h">A historic pond, and a plan to bring it back</h1>' +
      '<p>Raynham was once a pond about two miles long on the Raynham&ndash;Taunton line. By the 1790s it had shrunk to a wooded swamp. ' +
      'The Raynham Restoration Plan v6 proposes restoring the pond and its wetlands, with a herring passage, King&rsquo;s Pond and a regraded landfill and quarry. Here you can see the plan in 3D on real USGS terrain.</p>' +
      '<div class="b"><button type="button" class="p" data-a="go">Explore 3D Pond</button><button type="button" data-a="plan">Read Restoration Plan</button><button type="button" data-a="tour">Take 4-Stop Tour</button></div>' +
      '<div class="pg" role="progressbar" aria-label="3D world loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="3"><i></i></div>' +
      '<div class="st"><span class="s">Loading the 3D world...</span><span>Desktop &middot; Mobile &middot; Meta Quest</span></div>' +
      '<div class="f">Last updated: Dec 12, 2026 &middot; <a href="mailto:raynham@gmail.com">raynham@gmail.com</a> &middot; <a href="/raynham/about/">About</a> &middot; <a href="/raynham/credits/">Credits &amp; licenses</a></div></div>');
    document.body.appendChild(w);
    const bar = w.querySelector('.pg i'), pgr = w.querySelector('.pg'), st = w.querySelector('.s');
    const close = () => { w.remove(); clearInterval(tick); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    w.querySelector('[data-a=go]').onclick = close;
    w.querySelector('[data-a=plan]').onclick = () => { location.href = '/raynham/about/'; };
    w.querySelector('[data-a=tour]').onclick = () => { close(); UX.tour(); };
    setTimeout(() => { try { w.querySelector('[data-a=go]').focus(); } catch (e) {} }, 50);
    const total = () => document.querySelectorAll('script[src]').length || 1;
    const tick = setInterval(() => {
      let p;
      if (window.W3D_READY) p = 100;
      else {
        const done = performance.getEntriesByType('resource').filter(r => r.initiatorType === 'script').length;
        const m = (window.FP_INSTANT && FP_INSTANT.marks) || {};
        p = Math.min(70, 70 * done / total()) + (m.core != null ? 10 : 0) + (m.spawnShown != null ? 10 : 0);
        p = Math.max(3, Math.min(97, p));
      }
      bar.style.width = p.toFixed(0) + '%'; pgr.setAttribute('aria-valuenow', p.toFixed(0));
      if (p >= 100) st.textContent = '3D world ready';
      else { const l = document.getElementById('load'); const t = l && l.offsetParent !== null && l.textContent.trim(); st.textContent = (t && t.length < 90 ? t : 'Loading the 3D world...') + ' ' + p.toFixed(0) + '%'; }
    }, 500);
  }
  if (showWel) welcome();

  /* ---------- Go-to menu: start here, search, badges ---------- */
  const B = {r: 'Restoration Plan', a: 'Architectural Concept', s: 'Space &amp; Sci-Fi', m: 'Real places'};
  const SEC = {
    'gs-pond': ['r', 'Raynham &amp; Restoration Plan', 'The real pond on USGS terrain, the restored shoreline in Restoration Plan v6, and nearby concept buildings.'],
    'gs-hist': ['r', 'Area History', "Raynham's own history first, then Raynham and the area."],
    'gs-bank': ['a', null, 'A creative concept compound with play money only. Not a real bank or financial institution.'],
    'gs-rooms': ['a', null, 'Themed concept rooms you can visit.'],
    'gs-exh': ['a', null, 'Concept exhibit halls about projects, technology and design.'],
    'gs-earth': ['m', null, 'Real towns and landmarks, shown as simple 3D impressions.'],
    'gs-vers': ['a', null, 'A concept recreation of the palace, gardens and rooms.'],
    'gs-space': ['s', 'Space &amp; SpaceX', 'Rockets, the launch pad, Mars Colony and other space and sci-fi exhibits. Fictional or based on public information.'],
    'gs-msk': ['s', null, 'Real SpaceX, Tesla and xAI sites around the world.'],
    'gs-dp': ['r', null, 'Project plan drawings.'],
    'gs-bos': ['m', null, null], 'gs-ldn': ['m', null, null]};
  function decorate() {
    const pg = document.getElementById('pane-go'); if (!pg) return false;
    Object.keys(SEC).forEach(id => {
      const d = document.getElementById(id); if (!d || d.dataset.fpux) return; const sm = d.querySelector(':scope > summary'), bd = d.querySelector(':scope > .jf-body'); if (!sm || !bd) return;
      d.dataset.fpux = 1; const [k, label, note] = SEC[id];
      if (label) { const n = sm.querySelector('.n'); sm.innerHTML = label; if (n) sm.appendChild(n); else sm.appendChild(el('span', {class: 'n'})); }
      const n = sm.querySelector('.n'); sm.insertBefore(el('span', {class: 'fpux-bd ' + k}, B[k]), n);
      if (note) bd.insertBefore(el('div', {class: 'fpux-d'}, note), bd.firstChild);
    });
    if (!document.getElementById('gs-start')) {
      const exh = document.getElementById('gs-exh'), earth = document.getElementById('gs-earth'); if (exh && earth && earth.parentNode === pg) pg.insertBefore(exh, earth);   // concept exhibits ahead of world landmarks and space
      const top = el('div', {class: 'jf-grp fpux-top'}); const q = el('input', {class: 'fpux-q', type: 'search', placeholder: 'Search places (e.g. pond, bank, Versailles, SpaceX)', 'aria-label': 'Search places'});
      top.appendChild(q); const none = el('div', {class: 'fpux-none'}, 'No places match.'); top.appendChild(none);
      const st = el('details', {class: 'jf-sec', id: 'gs-start'}); st.open = true;
      st.appendChild(el('summary', {}, 'Start here<span class="fpux-bd r">Restoration Plan</span><span class="n"></span>'));
      const bd = el('div', {class: 'jf-body'}); st.appendChild(bd);
      bd.appendChild(el('div', {class: 'fpux-d'}, 'New here? Take the short tour, or read what the Raynham Restoration Plan is.'));
      /* links with real hrefs, not buttons: wristmenu.js mirrors #pane-go buttons into the headset menu, and skips links, so nothing
         here (e.g. a page change that would end the VR session) ever shows up inside VR. No ids / data-w, so menutabs.js leaves them here. */
      const btn = (t, href, f, p) => { const b = el('a', {href, class: 'fpux-b' + (p ? ' p' : '')}); b.innerHTML = t; if (f) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); f(); }); bd.appendChild(b); };
      btn('Take the 4-stop tour', '/raynham/?tour=1', () => UX.tour(), 1);
      btn('Pond overlook', '/raynham/?spot=home', () => go('home'));
      btn("King's Pond", '/raynham/?spot=kp-bridge', () => go('kp-bridge'));
      btn('Restored lake overview', '/raynham/?spot=restored-lake', () => go('restored-lake'));
      btn('Read the Restoration Plan', '/raynham/about/');
      btn('Full plan, budget &amp; timeline', '/raynham/vr/plan/');
      pg.insertBefore(st, pg.firstChild); pg.insertBefore(top, st);
      /* search shows a flat result list of stand-in buttons that click the real ones (the real buttons and their sections are left
         exactly where menutabs.js put them; opening several sections at once would fight its one-section-open rule) */
      const res = el('div', {class: 'jf-body fpux-res'}); top.appendChild(res);
      const nameOf = d => { const sm = d && d.querySelector(':scope > summary'); if (!sm) return ''; const c = sm.cloneNode(true); c.querySelectorAll('.n,.fpux-bd').forEach(x => x.remove()); return c.textContent.trim(); };
      const run = () => {
        const v = q.value.trim().toLowerCase(); res.innerHTML = '';
        pg.querySelectorAll(':scope > details.jf-sec').forEach(d => { d.style.display = v ? 'none' : ''; });
        if (!v) { none.style.display = 'none'; return; }
        const items = [...pg.querySelectorAll('details.jf-sec .jf-body > button, details.jf-sec .jf-body > a, details.jf-sec .jf-body > span.vsub a')].filter(it => !it.closest('#gs-start'));
        let hits = 0; const seen = new Set();
        items.forEach(it => { const t = it.textContent.trim(), d = it.closest('details'), sec = nameOf(d), bd = d && d.querySelector(':scope > summary .fpux-bd');
          if (!t || it.style.display === 'none' && !it.dataset.fpuxHid) return;
          if (!(t.toLowerCase().includes(v) || sec.toLowerCase().includes(v) || (bd && bd.textContent.toLowerCase().includes(v)))) return;
          const key = t + '|' + sec; if (seen.has(key) || hits >= 80) return; seen.add(key); hits++;
          const b = el('a', {href: '#search', class: 'fpux-r'}); b.textContent = t; if (sec) b.appendChild(el('span', {class: 'fpux-rs'}, ' · ' + sec));
          b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); it.click(); }); res.appendChild(b); });
        none.style.display = hits ? 'none' : 'block';
      };
      let qt = 0; q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(run, 120); });
      q.addEventListener('keydown', e => e.stopPropagation());   // typing W/A/S/D in the box must not walk the camera
      q.addEventListener('keyup', e => e.stopPropagation());
    }
    return true;
  }
  const wait = setInterval(() => { if (decorate() && window.W3D_READY) { decorate(); setTimeout(decorate, 4000); setTimeout(decorate, 15000); clearInterval(wait); } }, 700);

  /* ---------- bank: concept / play money signs ---------- */
  function sign() {
    const sc = document.querySelector('a-scene'); if (!sc || !window.THREE) return;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 400; const g = cv.getContext('2d');
    g.fillStyle = '#122236'; g.fillRect(0, 0, 1024, 400); g.strokeStyle = '#d4af37'; g.lineWidth = 14; g.strokeRect(14, 14, 996, 372);
    g.fillStyle = '#ffd977'; g.textAlign = 'center'; g.font = 'bold 54px Georgia, serif'; g.fillText('CONCEPT EXHIBIT \u00B7 PLAY MONEY', 512, 105);
    g.fillStyle = '#ffffff'; g.font = '36px system-ui, sans-serif';
    ['The Bank of the United States here is a creative', 'architectural concept. It is not a real bank or', 'financial institution. All money and balances', 'shown in this building are play money.'].forEach((t, i) => g.fillText(t, 512, 172 + i * 50));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false, fog: false});
    const post = new THREE.MeshStandardMaterial({color: 0x3a2a12, roughness: .6, metalness: .4});
    const geo = new THREE.PlaneGeometry(1.3, 0.51), pg = new THREE.CylinderGeometry(0.025, 0.035, 1, 10);
    const grp = new THREE.Group(); grp.name = 'fpux-bank-signs';
    [[930, 34.3, -380, -90, 2.6], [931.5, 24.0, -380, -65, 2.2]].forEach(([x, y, z, yaw, d]) => {
      const a = yaw * Math.PI / 180, fx = -Math.sin(a), fz = -Math.cos(a), s = new THREE.Group();
      s.position.set(x + fx * d, y, z + fz * d); s.rotation.y = a;
      const m = new THREE.Mesh(geo, mat); m.position.y = 1.15; m.rotation.x = -0.12; s.add(m);
      const back = new THREE.Mesh(geo, post); back.position.set(0, 1.15, -0.01); back.rotation.set(-0.12, Math.PI, 0); s.add(back);
      const p = new THREE.Mesh(pg, post); p.position.y = 0.45; s.add(p);
      grp.add(s);
    });
    sc.object3D.add(grp); UX.bankSigns = grp;
    // only drawn while you are in the bank building (keeps draw calls off the rest of the world)
    const rig = document.querySelector('#rig');   // setInterval, not requestAnimationFrame: window rAF does not run during a WebXR session
    const chk = () => { if (!rig) return; const p = rig.object3D.position; grp.visible = Math.abs(p.x - 925) < 60 && Math.abs(p.z + 380) < 60 && p.y < 60 && (!window.W3D || W3D.active !== false); };
    grp.visible = false; chk(); setInterval(chk, 500);
  }
  ready(() => { try { sign(); } catch (e) { console.warn('fpux sign', e); } });
})();
