/* Space & Frontier Tech Pavilion + Starship Orbital Catch Tower (Dec 1 2026: "You can make a musk display in Raynham pond also.").
   Where: the open field south of the Bridgewater launch pad (pad 9617, -2976.9; T-30 exhibit rows lie north of the pad).
   1 Starship Orbital Catch Tower  (?spot=starship-catch): 1:1 illustrative Mechazilla-style steel truss tower (140 m) with carriage and
     chopstick arms holding Starship (Ship 42, Flight 15, Nov 14 2026), orbital launch mount, flame deflector + trench, service gantry,
     tank farm and a museum plaque.  Tower origin TX, TZ.
   2 Gemini XII 60th & Spaceflight Artifacts (?spot=gemini-xii): west wing of a glass-and-steel pavilion (origin PX, PZ):
     Gemini reentry-module replica + four artifact pedestals (Aldrin's EVA flashlight, exposure dial, computer-failure cue cards, 1959 Agena engine).
   3 Space & Future Tech Museum / Next-Generation Tech (?spot=frontier-tech): centre hall, boards drawn from /raynham/vr/tech/frontier-watch.json
     (companies[hall='frontier'], latest[] = the "Latest Watched Companies" slot).
   4 Elon Musk Tech & Companies (?spot=musk-display, alias elon-musk): east wing, companies[hall='musk'] + insights[] ("Tech Insights &
     Raynham Upgrades").  Routines append to the JSON only; the hall re-draws itself from it.
   Load: nothing is built until you come within 900 m (or open one of these spots); hidden beyond 1300 m; board textures are drawn at low
   resolution first and in full resolution only when you walk within ~26 m. Replica models, vector / canvas graphics only, no logos.
   Public facts only; quotes are the exact text of the linked public posts. Debug: FP_JURVSPACE.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!(window.JFVR_LITE || /[?&]lite=1/.test(location.search));
  const TX = 9598, TZ = -2900;      // tower centre (mount centre is TX + 24)
  const PX = 9650, PZ = -2835;      // pavilion centre
  const CX = 9630, CZ = -2870, LOAD = 900, DROP = 1300;
  const U0 = -24, U1 = 24, V0 = -13, V1 = 13, WH = 7.2, TK = 0.35;
  const DATA_URL = '/raynham/vr/tech/frontier-watch.json';
  const FALLBACK = {"name":"Raynham Space & Future Tech Museum","version":1,"updated":"2026-12-02","about":"Data for the Space & Future Tech Museum on the Bridgewater launch field (vr.joshfreeman.org/raynham/?spot=frontier-tech and ?spot=musk-display). Boards are drawn from this file at run time. To add a company or insight, append an object to `companies` or `insights` (newest last is fine; the hall sorts by date) and redeploy only /raynham/vr/tech/frontier-watch.json. Every quote must be the exact public text of the linked post. Family-friendly, public facts only.","schema":{"companies[]":"{id, name, hall: 'frontier'|'musk', watched_by: ['frontier'|'elon'], kicker, tagline, color, facts: [string], quote?: {text, who, date, url}, fp_upgrade?: string, sources: [string], added}","insights[]":"{id, date, who: 'elon'|'frontier', topic, text (exact quote or a clearly labelled summary), kind: 'quote'|'summary', url, fp_upgrade, company?, added}","latest[]":"{date, who, name, note, url} - the 'Latest Watched Companies' slot on the Planetary Intelligence board; routines append here first"},"watchers":{"elon":{"name":"Elon Musk","role":"SpaceX, Tesla, Neuralink, The Boring Company, xAI","feed":"https://x.com/elonmusk"},"frontier":{"name":"Frontier watch","role":"Public posts on space and frontier technology","feed":""}},"companies":[{"id":"spacex","name":"SpaceX","hall":"frontier","watched_by":["frontier","elon"],"kicker":"REUSABLE LAUNCH","color":"#1d2a3a","tagline":"Starship caught from orbit on the first try","facts":["Flight 15, November 14, 2026: Ship 42 flew to orbit, came back to Starbase, Texas, and was caught by the launch tower's 'chopstick' arms on the first attempt.","Super Heavy boosters have been caught by the tower since October 2024. Catching the ship too means every part of the rocket can fly again.","A widely shared photo of the catch was captioned 'Starship caught on the first try.'","Walk outside to see the 1:1 catch tower and ship replica (?spot=starship-catch). The SpaceX, Tesla & xAI wing next door tells the full SpaceX story, from Falcon 1 to Starship and Mars."],"quote":{"text":"If both are successful, it will mark the first time that all parts of an orbital rocket return to Earth intact.","who":"Elon Musk","date":"2026-11-06","url":"https://x.com/elonmusk/status/2118732082843435305"},"sources":["Photo caption, Nov 14 2026: 'Starship caught on the first try.'","x.com/elonmusk/status/2118732082843435305","x.com/elonmusk/status/2122114284779925897"],"added":"2026-12-01"},{"id":"anthropic","name":"Anthropic","hall":"frontier","watched_by":["frontier"],"kicker":"AI FRONTIER","color":"#3b2f27","tagline":"AI safety and research company, maker of the Claude models","facts":["Founded in 2021 to build AI systems that are safe, reliable and understandable.","On MOONSHOTS EP #314, \"The Singularity IPO\" (Nov 22, 2026), Anthropic was named one of the three AI companies that matter most in the long run, with SpaceX and Google."],"sources":["MOONSHOTS EP #314 (youtube.com/watch?v=_7FICfOHTV8)","anthropic.com/company"],"added":"2026-12-01"},{"id":"google","name":"Google","hall":"frontier","watched_by":["frontier"],"kicker":"AI FRONTIER","color":"#203a2c","tagline":"Search, Gemini models and Google DeepMind","facts":["Google DeepMind's AlphaFold predicts the 3D shapes of proteins; Demis Hassabis and John Jumper shared the 2024 Nobel Prize in Chemistry for it.","On MOONSHOTS EP #314, Google was grouped with SpaceX and Anthropic as the long-term AI frontier."],"sources":["MOONSHOTS EP #314 (youtube.com/watch?v=_7FICfOHTV8)","nobelprize.org (Chemistry 2024)"],"added":"2026-12-01"},{"id":"longevity","name":"Longevity & Superintelligence","hall":"frontier","watched_by":["frontier"],"kicker":"BIG QUESTIONS · PUBLIC SCIENCE","color":"#2e2a45","tagline":"Could AI help people live much longer, healthier lives?","facts":["'Inverse Doomers' (Nov 25, 2026): philosopher Nick Bostrom argues the bigger risk may be NOT building superintelligence, because without it aging stays unsolved.","With it, Bostrom suggests, healthy lifespans of about 1,400 years might one day be possible. Scientists debate this; it is an idea, not a result.","The post was paired with a short video on Jack Hidary's book AI or Die.","Ask yourself: which problems would you want AI to help solve first?"],"sources":["Nick Bostrom","Jack Hidary, AI or Die"],"added":"2026-12-01"},{"id":"frontier-overview","name":"Planetary Intelligence & Next-Gen Tech","hall":"frontier","watched_by":["frontier"],"kicker":"OVERVIEW","color":"#1f3340","tagline":"Space, AI, longevity and the companies shaping the future","facts":["This museum gathers spaceflight artifacts, reusable rockets, and the companies pushing AI, biology and planetary science.","Planetary Intelligence (Nov 5, 2026): ten years of daily satellite pictures of the whole Earth. See the Planetary Intelligence deck at Raynham (?spot=planetary-intelligence).","Flown Gemini XII artifacts are on display in the west wing.","New companies from the space and tech watch appear below."],"sources":[],"added":"2026-12-01"},{"id":"starship","name":"SpaceX · From Falcon 1 to Starship","hall":"musk","watched_by":["elon","frontier"],"kicker":"SPACEX · REUSABLE SPACEFLIGHT","color":"#1d2a3a","tagline":"Falcon, Dragon, Starship and a path to Mars","facts":["Founded in 2002 by Elon Musk. In 2008, Falcon 1 became the first privately developed liquid-fuel rocket to reach Earth orbit.","Falcon 9 first landed an orbital-class booster in December 2015, then flew used boosters again — a breakthrough that cut the cost of getting to space.","Dragon was the first private spacecraft to visit the ISS (2012). Crew Dragon Demo-2 in 2020 carried NASA astronauts to the station: the first private crewed orbital mission.","Super Heavy plus Starship is the largest rocket ever flown, built to make life multiplanetary, with Mars as the long-term goal. Flight 15 (Nov 14, 2026): the tower caught Ship 42 after a trip to orbit.","Walk outside to the 1:1 catch tower (?spot=starship-catch). Starlink, SpaceX's global satellite internet, has its own board in this hall."],"quote":{"text":"Starship is the most powerful moving object of any kind made by humans","who":"Elon Musk","date":"2026-11-07","url":"https://x.com/elonmusk/status/2118875601654436061"},"sources":["x.com/elonmusk/status/2118875601654436061","x.com/elonmusk/status/2122408454325416322"],"added":"2026-12-01"},{"id":"xai","name":"xAI · Grok · Colossus","hall":"musk","watched_by":["elon"],"kicker":"FRONTIER AI & SUPERCOMPUTERS","color":"#202020","tagline":"Grok, Grok Bots and the Colossus supercomputer","facts":["xAI, founded in 2023, builds Grok — a frontier AI assistant — and Grok Bots that can take specialised roles, with a manager bot coordinating them.","Colossus is xAI's training supercomputer. Colossus 2 is being connected to the TVA power grid; a Colossus 3 site is planned in Arizona.","Visit the Colossus site exhibit on this field (?spot=xai-colossus)."],"quote":{"text":"The goal with Grok Bots is to enable you to build a whole company!","who":"Elon Musk","date":"2026-11-27","url":"https://x.com/elonmusk/status/2126428324012446090"},"sources":["x.com/elonmusk/status/2126428324012446090","x.com/elonmusk/status/2127108500866126131","x.com/elonmusk/status/2125667762324541673"],"added":"2026-12-01"},{"id":"tesla","name":"Tesla & Optimus","hall":"musk","watched_by":["elon"],"kicker":"ELECTRIC CARS · ENERGY · HUMANOID ROBOT","color":"#3a1f22","tagline":"Model Y, Megapack, FSD and the Optimus robot","facts":["Tesla, with Elon Musk as CEO, makes electric cars used worldwide. The Model Y has been the world's best-selling car; the lineup also includes the Model 3, Model S, Model X, Cybertruck and Semi.","Tesla Energy builds Megapack utility-scale batteries and Powerwall home storage, plus solar, so clean electricity can be stored and used when the grid needs it.","Full Self-Driving (FSD) is Tesla's camera-based driver-assistance software, improved by learning from the fleet.","Optimus is Tesla's humanoid robot. Elon Musk (Nov 22, 2026): 'Optimus is awesome. It will be our finest product ever and (I think) the best product of all time of any kind.' A model stands in the Tesla exhibit (?spot=tesla)."],"quote":{"text":"Tesla Model Y is the best-selling car on Earth","who":"Elon Musk","date":"2026-11-29","url":"https://x.com/elonmusk/status/2126959524456079404"},"sources":["x.com/elonmusk/status/2126959524456079404","x.com/elonmusk/status/2124466805263470612"],"added":"2026-12-01"},{"id":"starlink","name":"Starlink","hall":"musk","watched_by":["elon"],"kicker":"GLOBAL SATELLITE INTERNET","color":"#16263a","tagline":"Internet from space for schools, ships and remote places","facts":["Starlink is SpaceX's constellation of low-Earth-orbit satellites, built to bring internet to places fiber and cell towers cannot easily reach.","Shared by Elon Musk: Honduras plans to connect 8,000 schools with Starlink (Dec 1, 2026), and every rural school in Tamaulipas, Mexico is now connected (Nov 28).","Shared rescues: stranded travellers in Kazakhstan's snow and a drifting yacht crew reached help through Starlink."],"quote":{"text":"Starlink connects schools","who":"Elon Musk","date":"2026-12-01","url":"https://x.com/elonmusk/status/2127648715968328164"},"sources":["x.com/elonmusk/status/2127648715968328164","x.com/elonmusk/status/2126813848846123230","x.com/elonmusk/status/2127773957495595124","x.com/elonmusk/status/2127428344585114036"],"added":"2026-12-01"},{"id":"neuralink","name":"Neuralink","hall":"musk","watched_by":["elon"],"kicker":"BRAIN-COMPUTER INTERFACES","color":"#2b2340","tagline":"Helping people move, communicate and see","facts":["Neuralink, founded in 2016, builds brain-computer interfaces. The first human implant was placed in 2024, so a person with paralysis could control a computer by thought.","Blindsight is Neuralink's implant for the visual cortex, meant to help people who are blind to see. Elon Musk (Nov 20, 2026): it is now waiting for regulatory approval.","Elon Musk (Nov 7, 2026): 'In the coming years, @Neuralink will enable people to walk and use their hands again.'"],"quote":{"text":"Neuralink’s Blindsight product is now just waiting for regulatory approval","who":"Elon Musk","date":"2026-11-20","url":"https://x.com/elonmusk/status/2123817232849567933"},"sources":["x.com/elonmusk/status/2123817232849567933","x.com/elonmusk/status/2118884500201787770"],"added":"2026-12-01"},{"id":"boring","name":"The Boring Company","hall":"musk","watched_by":["elon"],"kicker":"HIGH-SPEED UNDERGROUND TUNNELS","color":"#3a2f1d","tagline":"Loop tunnels under Las Vegas — and a faster way to move cities","facts":["The Boring Company, founded in 2016, digs tunnels for electric vehicles so traffic can move underground at high speed.","Shared Nov 26, 2026: new twin tunnels run 2.3 miles from the Westgate Resort to UNLV's Thomas & Mack Center, with 14 more Loop stations to open with them. Elon Musk: 'Boring Co has built a lot of tunnels under Vegas.'","Ride a model Loop tunnel on this field (?spot=boring)."],"quote":{"text":"Boring Co has built a lot of tunnels under Vegas","who":"Elon Musk","date":"2026-11-26","url":"https://x.com/elonmusk/status/2125877031816630636"},"sources":["x.com/elonmusk/status/2125877031816630636"],"added":"2026-12-01"}],"insights":[{"id":"bot-roles","date":"2026-11-27","who":"elon","topic":"Specialised AI teams","kind":"quote","company":"xai","text":"When using Grok Bots, it is important to create Bots with specialized roles, just like a human company. You can then have a manager bot oversee and coordinate their work.","url":"https://x.com/elonmusk/status/2126413886576590925","fp_upgrade":"Raynham is built by specialised bots: builder, watcher and verifier routines, each with its own job, checked before every deploy."},{"id":"full-reuse","date":"2026-11-06","who":"elon","topic":"Reuse everything","kind":"quote","company":"starship","text":"If both are successful, it will mark the first time that all parts of an orbital rocket return to Earth intact.","url":"https://x.com/elonmusk/status/2118732082843435305","fp_upgrade":"Reusable exhibit kits: the same modules mount anywhere in Raynham (and on Mars) instead of being rebuilt."},{"id":"schools","date":"2026-12-01","who":"elon","topic":"Connect every school","kind":"quote","company":"starlink","text":"Starlink connects schools","url":"https://x.com/elonmusk/status/2127648715968328164","fp_upgrade":"School-safe and light: exhibits load only when you walk up, so classrooms on slow links still get in fast."},{"id":"power","date":"2026-11-29","who":"elon","topic":"Power is the limit","kind":"quote","company":"xai","text":"Connecting @SpaceX Colossus 2 to TVA at half a megavolt! ⚡️ This will provide almost a gigawatt of additional power.","url":"https://x.com/elonmusk/status/2127108500866126131","fp_upgrade":"Do more with less: merged geometry and lazy textures keep this whole pavilion to a handful of draw calls."},{"id":"weekly","date":"2026-11-27","who":"elon","topic":"Ship every week","kind":"quote","company":"xai","text":"Major improvements land every week for Grok Bot","url":"https://x.com/elonmusk/status/2126426934431404067","fp_upgrade":"Weekday watch routines read Elon Musk's public posts and append new spotlights to this wall."}],"latest":[{"date":"2026-12-01","who":"elon","name":"Starlink","note":"Starlink connects schools","url":"https://x.com/elonmusk/status/2127648715968328164"},{"date":"2026-11-29","who":"elon","name":"xAI · Colossus 2","note":"Almost a gigawatt of additional power","url":"https://x.com/elonmusk/status/2127108500866126131"}],"gemini_xii":{"credit":"Replica models of hardware flown on Gemini XII, shown for the mission's 60th anniversary (November 2026).","url":""}};
  const QS = new URLSearchParams(location.search);
  const MENU = [['spacex', 'SpaceX'], ['starship-catch', 'Starship Orbital Catch Tower'], ['gemini-xii', 'Gemini XII & Spaceflight Artifacts'], ['frontier-tech', 'Space & Future Tech Museum'], ['musk-display', 'SpaceX, Tesla & xAI Wing']];   // Dec 5 2026 (owner): company names, not a person
  window.FP_FRONTIER_MENU = MENU;   // menutabs.js files these under Go to > Space
  const ALIASES = {'starship-catch': 'starship-catch', 'starship': 'starship-catch', 'mechazilla': 'starship-catch', 'gemini-xii': 'gemini-xii', 'gemini': 'gemini-xii', 'gemini-12': 'gemini-xii',
    'frontier-tech': 'frontier-tech', 'musk-display': 'musk-display', 'elon-musk': 'musk-display', 'musk': 'musk-display', 'spacex': 'spacex', 'spacex-wing': 'musk-display', 'starbase-replica': 'spacex'};
  let DATA = FALLBACK, site = null, tower = null, pav = null, boardsGrp = null, GT = 11, GP = 11.5, vis = false, building = false;
  const BOARDS = [], REC = {t: [], p: []}, stats = {}; let SAT = null;
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 4500); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, w | 0); c.height = Math.max(2, h | 0); return c; };
  const gnd = (x, z) => { let y = null; try { if (W3D.groundAt) y = W3D.groundAt(x, z, 400); } catch (e) {} if (!(isFinite(y))) { try { y = W3D.terrainH ? W3D.terrainH(x, z) : null; } catch (e) {} } return isFinite(y) ? y : null; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtD = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? MON[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : (d || ''); };
  const WHO = k => k === 'elon' ? 'Elon Musk' : (k && k !== 'frontier' && DATA.watchers && DATA.watchers[k] && DATA.watchers[k].name) || '';

  /* merged vertex-coloured kit (one draw call per kit) */
  function kit(T) {
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    function g(geo, color, x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); m4.compose(v, q, sc);
      const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); if (n.attributes.uv) n.deleteAttribute('uv'); n.applyMatrix4(m4); parts.push([n, new T.Color(color)]); }
    const box = (x0, x1, y0, y1, z0, z1, color) => g(new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    // a straight bar between two points (square section t)
    const bar = (a, b, t, color) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-3) return;
      const geo = new T.BoxGeometry(t, L, t); const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      m4.compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), qq, sc); const n = geo.toNonIndexed(); geo.dispose(); n.deleteAttribute('uv'); n.applyMatrix4(m4); parts.push([n, new T.Color(color)]); };
    function build() { let n = 0; parts.forEach(([p]) => { n += p.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      parts.forEach(([p, c]) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); const na = p.attributes.normal.array;
        for (let i = 0; i < p.attributes.position.count; i++) { const nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
          const k = 0.8 + 0.2 * ny + 0.1 * nx - 0.04 * nz; const kk = Math.max(0.62, Math.min(1.08, k));
          col[(o + i) * 3] = Math.min(1, c.r * kk); col[(o + i) * 3 + 1] = Math.min(1, c.g * kk); col[(o + i) * 3 + 2] = Math.min(1, c.b * kk); }
        o += p.attributes.position.count; p.dispose(); });
      parts.length = 0; const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      out.setAttribute('color', new T.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out; }
    return {g, box, bar, build, n: () => parts.length};
  }
  const texOf = (T, c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = LITE ? 2 : 8; return t; };

  /* ---------- text drawing ---------- */
  function wrap(x, txt, max) { const words = String(txt).split(/\s+/), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
  // generic museum board. b = {kicker, title, sub, color, bullets[], quote{text,who,date,url}, rows[{h,t,s}], rowsTitle, foot}
  function drawBoard(b, w, h, px) {
    const W = Math.round(w * px), H = Math.round(h * px), c = cnv(W, H), x = c.getContext('2d'), s = Math.min(W / 1000, H / 560);
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fbfaf6'); bg.addColorStop(1, '#eceae3'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const hb = 150 * s; x.fillStyle = b.color || '#1d2a3a'; x.fillRect(0, 0, W, hb); x.fillStyle = '#c9a24a'; x.fillRect(0, hb, W, 6 * s);
    x.textBaseline = 'top'; x.textAlign = 'left'; const L = 40 * s, MW = W - 2 * L;
    x.font = '700 ' + Math.round(24 * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = '#e9cf8a'; x.fillText(String(b.kicker || '').toUpperCase(), L, 22 * s);
    let fsT = 56; x.font = '700 ' + Math.round(fsT * s) + 'px Helvetica, Arial, sans-serif'; while (x.measureText(b.title || '').width > MW && fsT > 26) { fsT -= 2; x.font = '700 ' + Math.round(fsT * s) + 'px Helvetica, Arial, sans-serif'; }
    x.fillStyle = '#ffffff'; x.fillText(b.title || '', L, 58 * s);
    let y = hb + 26 * s;
    if (b.sub) { x.font = 'italic ' + Math.round(30 * s) + 'px Georgia, serif'; x.fillStyle = '#4a4036'; wrap(x, b.sub, MW).slice(0, 2).forEach(l => { x.fillText(l, L, y); y += 38 * s; }); y += 8 * s; }
    const footH = b.foot ? 70 * s : 20 * s;
    // measure quote block
    const qBlock = (fs, doDraw, y0) => { if (!b.quote) return 0; x.font = 'italic ' + Math.round(fs * s) + 'px Georgia, serif'; const ql = wrap(x, '\u201c' + b.quote.text + '\u201d', MW - 50 * s); const lh = fs * 1.28 * s;
      const hh = ql.length * lh + 64 * s; if (doDraw) { x.fillStyle = 'rgba(201,162,74,0.16)'; x.fillRect(L, y0, MW, hh); x.fillStyle = '#c9a24a'; x.fillRect(L, y0, 8 * s, hh);
        x.fillStyle = '#2b241c'; x.font = 'italic ' + Math.round(fs * s) + 'px Georgia, serif'; ql.forEach((l, i) => x.fillText(l, L + 28 * s, y0 + 14 * s + i * lh));
        x.font = '700 ' + Math.round(20 * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = '#6a5526'; x.fillText('\u2014 ' + b.quote.who + ', ' + fmtD(b.quote.date) + (b.quote.url ? '  \u00b7  ' + b.quote.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60) : ''), L + 28 * s, y0 + 20 * s + ql.length * lh); }
      return hh + 18 * s; };
    const avail = H - y - footH - 10 * s; let fs = b.maxFs || 42, lay = null;
    for (; fs >= 13; fs -= 1) { x.font = Math.round(fs * s) + 'px Helvetica, Arial, sans-serif'; let tot = 0; const bl = (b.bullets || []).map(t => { const ls = wrap(x, t, MW - 30 * s); tot += ls.length * fs * 1.3 * s + fs * 0.5 * s; return ls; });
      let rl = []; if (b.rows) { tot += 46 * s; x.font = Math.round(fs * s) + 'px Helvetica, Arial, sans-serif'; rl = b.rows.map(r => { const a = wrap(x, r.t, MW - 30 * s); const sb = r.s ? wrap(x, r.s, MW - 30 * s) : []; tot += (a.length + sb.length) * fs * 1.28 * s + fs * 1.6 * s; return [a, sb]; }); }
      const qh = qBlock(Math.min(36, fs + 2), false); tot += qh; lay = {bl, rl}; if (tot <= avail) break; }
    fs = Math.max(13, fs); x.save(); x.beginPath(); x.rect(0, 0, W, H - footH - 4 * s); x.clip();
    x.font = Math.round(fs * s) + 'px Helvetica, Arial, sans-serif';
    lay.bl.forEach(ls => { x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(L + 8 * s, y + fs * 0.62 * s, 5.5 * s, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1e1b17'; ls.forEach(l => { x.fillText(l, L + 28 * s, y); y += fs * 1.3 * s; }); y += fs * 0.5 * s; });
    if (b.quote) { y += 4 * s; y += qBlock(Math.min(36, fs + 2), true, y); }
    if (b.rows) { x.fillStyle = b.color || '#1d2a3a'; x.fillRect(L, y, MW, 38 * s); x.font = '700 ' + Math.round(22 * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = '#e9cf8a'; x.fillText(b.rowsTitle || '', L + 14 * s, y + 8 * s); y += 46 * s;
      lay.rl.forEach(([a, sb], i) => { const r = b.rows[i]; x.font = '700 ' + Math.round(fs * 0.82 * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = r.open ? '#9a8a6a' : '#7a5c1e'; x.fillText(r.h || '', L + 14 * s, y); y += fs * 1.05 * s;
        x.font = (r.open ? 'italic ' : '700 ') + Math.round(fs * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = r.open ? '#8d8576' : '#1e1b17'; a.forEach(l => { x.fillText(l, L + 14 * s, y); y += fs * 1.28 * s; });
        x.font = 'italic ' + Math.round(fs * 0.92 * s) + 'px Georgia, serif'; x.fillStyle = '#3f5a3a'; sb.forEach(l => { x.fillText(l, L + 14 * s, y); y += fs * 1.28 * s; });
        if (r.open) { x.setLineDash([10 * s, 8 * s]); x.strokeStyle = '#b9ad94'; x.lineWidth = 2 * s; x.strokeRect(L + 4 * s, y - (a.length + 1) * fs * 1.3 * s - 6 * s, MW - 8 * s, (a.length + 1) * fs * 1.3 * s + 8 * s); x.setLineDash([]); }
        y += fs * 0.55 * s; x.fillStyle = '#d8d2c2'; x.fillRect(L, y - fs * 0.3 * s, MW, 1.5 * s); }); }
    x.restore();
    if (b.foot) { x.fillStyle = '#d4cdbd'; x.fillRect(L, H - footH, MW, 2 * s); x.font = Math.round(17 * s) + 'px Helvetica, Arial, sans-serif'; x.fillStyle = '#6b6252';
      wrap(x, b.foot, MW).slice(0, 2).forEach((l, i) => x.fillText(l, L, H - footH + 12 * s + i * 22 * s)); }
    x.strokeStyle = '#9b8456'; x.lineWidth = 5 * s; x.strokeRect(2.5 * s, 2.5 * s, W - 5 * s, H - 5 * s);
    return c;
  }
  function bandCanvas(lines, w, h, px, o) { o = o || {}; const c = cnv(w * px, h * px), x = c.getContext('2d'); x.fillStyle = o.bg || '#15202b'; x.fillRect(0, 0, c.width, c.height);
    if (o.line !== false) { x.fillStyle = o.line || '#c9a24a'; x.fillRect(0, c.height - Math.max(3, px * 0.04), c.width, Math.max(3, px * 0.04)); }
    const tot = lines.reduce((a, l) => a + l.size * 1.25, 0) * px / 100; let y = (c.height - tot) / 2; x.textAlign = 'center'; x.textBaseline = 'top';
    lines.forEach(l => { let sz = l.size * px / 100; x.font = (l.bold ? '700 ' : '400 ') + (l.italic ? 'italic ' : '') + Math.round(sz) + 'px ' + (l.serif ? 'Georgia, serif' : 'Helvetica, Arial, sans-serif');
      while (x.measureText(l.t).width > c.width * 0.94 && sz > 6) { sz -= 1; x.font = (l.bold ? '700 ' : '400 ') + (l.italic ? 'italic ' : '') + Math.round(sz) + 'px ' + (l.serif ? 'Georgia, serif' : 'Helvetica, Arial, sans-serif'); }
      if (l.ls) x.letterSpacing = l.ls + 'px'; x.fillStyle = l.color || '#f4efe2'; x.fillText(l.t, c.width / 2, y); x.letterSpacing = '0px'; y += l.size * 1.25 * px / 100; });
    return c; }

  /* a lazily sharpened board: low-res now, full-res when the visitor is near */
  function addBoard(T, parent, spec, w, h, pos, ry, origin, tilt) {
    const draw = px => spec.canvas ? spec.canvas(px) : drawBoard(spec, w, h, px);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: texOf(T, draw(LITE ? 22 : 30)), toneMapped: false, transparent: false, depthWrite: true}));
    m.position.set(pos[0], pos[1], pos[2]); m.rotation.order = 'YXZ'; m.rotation.y = ry || 0; m.rotation.x = tilt || 0; parent.add(m);
    const back = new T.Mesh(new T.PlaneGeometry(w + 0.12, h + 0.12), new T.MeshBasicMaterial({color: 0x23272b, transparent: false, depthWrite: true})); back.position.copy(m.position); back.rotation.order = 'YXZ'; back.rotation.y = m.rotation.y; back.rotation.x = m.rotation.x;
    const nrm = new T.Vector3(0, 0, 1).applyEuler(m.rotation); back.position.addScaledVector(nrm, -0.012); parent.add(back);
    const rec = {m, draw, hi: false, wx: origin.x + pos[0], wz: origin.z + pos[2], name: spec.title || spec.name || ''}; BOARDS.push(rec); return rec;
  }
  function sharpen(rec) { if (rec.hi) return; rec.hi = true; const T = THREE; const old = rec.m.material.map; rec.m.material.map = texOf(T, rec.draw(LITE ? 130 : 210)); rec.m.material.needsUpdate = true; if (old) old.dispose(); }

  /* ---------- 1. Starship catch tower ---------- */
  function buildTower(T) {
    const K = kit(T), grp = new T.Group(); grp.name = 'jurv-starship-catch';
    const ST = 0xa3a8ad, STD = 0x5f656b, STL = 0xc4c8cc, CON = 0xb3aea4, COND = 0x8d897f, DARK = 0x2a2b2d, TILE = 0x1b1c1e, SS = 0xd5d9dd, RED = 0xb8372e;
    let gmin = 1e9, gmax = -1e9; for (let u = -24; u <= 50; u += 6) for (let v = -26; v <= 36; v += 6) { const h = gnd(TX + u, TZ + v); if (h != null) { gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); } }
    if (gmin > 1e8) { gmin = gmax = 11; } GT = gmax + 0.25; const base = gmin - 1.5 - GT;
    const MX = 24;   // mount centre (local x)
    // pad slab + plaza
    K.box(-24, 52, base, 0.0, -26, 26, CON); K.box(-24, 52, -0.02, 0.02, -26, 26, 0xbdb8ae);
    K.box(MX - 30, MX + 30, base, 0.0, 26, 40, 0xc4bfb5);
    for (let x = -24; x <= 52; x += 6) K.box(x - 0.04, x + 0.04, 0.02, 0.03, -26, 26, COND);
    for (let z = -26; z <= 26; z += 6) K.box(-24, 52, 0.02, 0.03, z - 0.04, z + 0.04, COND);
    // ---- the tower: 10 m square steel truss, 140 m ----
    const HTW = 140, hw = 5, step = 7;
    K.box(-7, 7, 0, 1.6, -7, 7, CON);
    for (const sx of [-hw, hw]) for (const sz of [-hw, hw]) K.box(sx - 0.7, sx + 0.7, 1.6, HTW, sz - 0.7, sz + 0.7, ST);
    for (let y = 1.6; y <= HTW + 0.01; y += step) { K.box(-hw, hw, y - 0.35, y + 0.35, -hw - 0.45, -hw + 0.45, STD); K.box(-hw, hw, y - 0.35, y + 0.35, hw - 0.45, hw + 0.45, STD);
      K.box(-hw - 0.45, -hw + 0.45, y - 0.35, y + 0.35, -hw, hw, STD); K.box(hw - 0.45, hw + 0.45, y - 0.35, y + 0.35, -hw, hw, STD); }
    for (let y = 1.6; y < HTW - 0.1; y += step) { const y1 = Math.min(HTW, y + step);
      K.bar([-hw, y, -hw], [hw, y1, -hw], 0.4, STD); K.bar([hw, y, -hw], [-hw, y1, -hw], 0.4, STD);
      K.bar([-hw, y, hw], [hw, y1, hw], 0.4, STD); K.bar([hw, y, hw], [-hw, y1, hw], 0.4, STD);
      K.bar([-hw, y, -hw], [-hw, y1, hw], 0.4, STD); K.bar([-hw, y, hw], [-hw, y1, -hw], 0.4, STD);
      K.bar([hw, y, -hw], [hw, y1, hw], 0.4, STD); K.bar([hw, y, hw], [hw, y1, -hw], 0.4, STD); }
    // stair / elevator core and top deck, lightning mast, beacons
    K.box(-2.2, 2.2, 1.6, HTW, -2.2, 2.2, 0x7e848a);
    K.box(-6, 6, HTW, HTW + 0.8, -6, 6, STD); K.box(-0.5, 0.5, HTW + 0.8, HTW + 14, -0.5, 0.5, STL); K.box(-0.15, 0.15, HTW + 14, HTW + 20, -0.15, 0.15, STL);
    for (const sx of [-5.8, 5.8]) for (const sz of [-5.8, 5.8]) K.box(sx - 0.3, sx + 0.3, HTW + 0.8, HTW + 1.4, sz - 0.3, sz + 0.3, RED);
    // carriage + chopstick arms holding the ship
    const AY = 93.5, ATOP = 97.0;
    if (!W3D.starshipLaunch) {   // starship.js builds the working chopsticks + carriage
    K.box(-6.4, 6.4, AY - 3, AY - 1.8, -6.4, 6.4, STL); K.box(-6.4, 6.4, ATOP + 1.2, ATOP + 2.4, -6.4, 6.4, STL);
    for (const sx of [-6.1, 6.1]) for (const sz of [-6.1, 6.1]) K.box(sx - 0.35, sx + 0.35, AY - 3, ATOP + 2.4, sz - 0.35, sz + 0.35, STL);
    for (const zc of [-5.5, 5.5]) { const z0 = zc - 0.9, z1 = zc + 0.9;
      K.box(5.6, MX + 13, AY, ATOP, z0, z1, ST);                                     // arm body
      K.box(5.6, MX + 13, ATOP, ATOP + 0.45, zc - (zc > 0 ? 0.9 : 0.2), zc + (zc > 0 ? 0.2 : 0.9), 0xd9b038);   // yellow catch rail on the inboard top edge
      for (let x = 7; x < MX + 12; x += 3) { const zo = zc > 0 ? z1 + 0.02 : z0 - 0.02; K.bar([x, AY + 0.2, zo], [x + 3, ATOP - 0.2, zo], 0.22, STD); K.bar([x + 3, AY + 0.2, zo], [x, ATOP - 0.2, zo], 0.22, STD); }
      K.box(MX + 13, MX + 14, AY - 0.4, ATOP + 0.6, z0 - 0.1, z1 + 0.1, STD);           // arm tip
      K.box(4.8, 7.0, AY - 1.4, ATOP + 1.4, zc - 1.2, zc + 1.2, STD); }                  // hinge housing
    }
    // ship quick-disconnect arm (swung clear) + booster QD
    K.box(5.6, 15.5, 64.5, 66.5, -1.2, 1.2, ST); K.box(15.5, 16.5, 63.5, 67.5, -1.6, 1.6, STD);
    K.box(5.6, 9, 24, 27, -2, 2, ST);
    // ---- orbital launch mount ----
    const LH = 20;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, lx = MX + Math.cos(a) * 9.5, lz = Math.sin(a) * 9.5;
      K.box(lx - 1.5, lx + 1.5, 0, LH - 2, lz - 1.5, lz + 1.5, CON); K.box(lx - 1.6, lx + 1.6, LH - 2.2, LH - 1.6, lz - 1.6, lz + 1.6, COND); }
    K.g(new T.CylinderGeometry(11.5, 11.5, 3.2, 40, 1, true), ST, MX, LH - 0.2, 0); K.g(new T.CylinderGeometry(5.6, 5.6, 3.2, 40, 1, true), STD, MX, LH - 0.2, 0);
    K.g(new T.RingGeometry(5.6, 11.5, 40), STL, MX, LH + 1.4, 0, -Math.PI / 2); K.g(new T.RingGeometry(5.6, 11.5, 40), STD, MX, LH - 1.8, 0, Math.PI / 2);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = 6.4; K.box(MX + Math.cos(a) * r - 0.4, MX + Math.cos(a) * r + 0.4, LH + 1.4, LH + 2.6, Math.sin(a) * r - 0.4, Math.sin(a) * r + 0.4, STD); }
    K.g(new T.CylinderGeometry(8.5, 9.5, 1.4, 40), 0x55595e, MX, 0.7, 0);                    // water-cooled steel flame deflector
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.box(MX + Math.cos(a) * 8.9 - 0.15, MX + Math.cos(a) * 8.9 + 0.15, 1.4, 1.6, Math.sin(a) * 8.9 - 0.15, Math.sin(a) * 8.9 + 0.15, 0x3b3f44); }
    // flame trench running east, concrete side walls and dark scorched floor
    K.box(MX + 9, MX + 28, 0.03, 0.06, -5, 5, 0x3a3734); K.box(MX + 9, MX + 28, 0, 2.2, -6.2, -5, CON); K.box(MX + 9, MX + 28, 0, 2.2, 5, 6.2, CON);
    K.box(MX + 27.6, MX + 28.4, 0, 3.0, -6.2, 6.2, COND);
    // service gantry (south-east) with a walkway to the mount table
    const GXc = MX + 18, GZc = -16;
    for (const sx of [-3, 3]) for (const sz of [-3, 3]) K.box(GXc + sx - 0.35, GXc + sx + 0.35, 0, 30, GZc + sz - 0.35, GZc + sz + 0.35, ST);
    for (let y = 5; y <= 30; y += 5) { K.box(GXc - 3, GXc + 3, y - 0.2, y + 0.2, GZc - 3.3, GZc - 2.7, STD); K.box(GXc - 3, GXc + 3, y - 0.2, y + 0.2, GZc + 2.7, GZc + 3.3, STD); K.box(GXc - 3.3, GXc - 2.7, y - 0.2, y + 0.2, GZc - 3, GZc + 3, STD); K.box(GXc + 2.7, GXc + 3.3, y - 0.2, y + 0.2, GZc - 3, GZc + 3, STD);
      K.bar([GXc - 3, y - 5, GZc - 3], [GXc + 3, y, GZc - 3], 0.25, STD); K.bar([GXc + 3, y - 5, GZc + 3], [GXc - 3, y, GZc + 3], 0.25, STD); }
    K.bar([GXc - 3, LH + 1.4, GZc + 3], [MX + 6, LH + 1.4, -8.5], 1.2, ST);
    // tank farm (west)
    for (const [tx, tz] of [[-17, -14], [-17, -6], [-17, 2]]) { K.g(new T.CylinderGeometry(3, 3, 16, 28), 0xe3e3de, tx, 8.4, tz); K.g(new T.SphereGeometry(3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xe3e3de, tx, 16.4, tz);
      K.box(tx - 3.4, tx + 3.4, 0, 0.4, tz - 3.4, tz + 3.4, CON); K.g(new T.CylinderGeometry(3.03, 3.03, 0.5, 28, 1, true), 0x9aa0a6, tx, 4, tz); }
    K.box(-21, -13, 1.0, 1.5, 8, 9, 0x8e949a); K.box(-14, -7, 0.6, 1.1, 8, 9, 0x8e949a);
    const shell = new T.Mesh(K.build(), new T.MeshBasicMaterial({vertexColors: true})); shell.name = 'jurv-tower-shell'; grp.add(shell);

    // ---- Starship (Ship 42) held by the arms: stainless body, heat-shield tiles on the +x half, flaps, Raptors ----
    const SB = ATOP + 0.5 - 44, SH = 44;   // body 44 m + 8 m nose = 52 m
    const KS = kit(T), KT = kit(T);
    KS.g(new T.CylinderGeometry(4.5, 4.5, SH, 48, 1, true), SS, MX, SB + SH / 2, 0);
    const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(4.5 * Math.sqrt(Math.max(0, 1 - t * t * t * 0.98)) * (1 - 0.05 * t), SB + SH + t * 8)); }
    KS.g(new T.LatheGeometry(prof, 48), SS, MX, 0, 0);
    for (let k = 1; k < 8; k++) KS.g(new T.CylinderGeometry(4.53, 4.53, 0.06, 48, 1, true), 0xb9bdc1, MX, SB + k * 5.5, 0);
    KT.g(new T.CylinderGeometry(4.56, 4.56, SH - 0.5, 48, 1, true, 0, Math.PI), TILE, MX, SB + SH / 2 + 0.25, 0);
    KT.g(new T.LatheGeometry(prof.map(p => new T.Vector2(p.x + 0.05, p.y)), 48, 0, Math.PI), TILE, MX, 0, 0);
    for (const sz of [-1, 1]) { KT.box(MX - 0.9, MX + 0.9, SB + SH + 0.6, SB + SH + 6.2, sz > 0 ? 4.3 : -6.9, sz > 0 ? 6.9 : -4.3, 0x2b2c2e);   // forward flaps
      KT.box(MX - 1.3, MX + 1.3, SB + 0.8, SB + 10, sz > 0 ? 4.3 : -8.6, sz > 0 ? 8.6 : -4.3, 0x2b2c2e);   // aft flaps
      KS.box(MX - 0.6, MX + 0.6, ATOP + 0.0, ATOP + 0.9, sz > 0 ? 4.4 : -5.4, sz > 0 ? 5.4 : -4.4, 0x8a8f94); }   // catch pins resting on the rails
    KS.g(new T.CircleGeometry(4.5, 40), 0x6c7075, MX, SB, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; KT.g(new T.CylinderGeometry(0.45, 0.75, 2.4, 20, 1, true), 0x3a3a3c, MX + Math.cos(a) * 1.3, SB - 1.2, Math.sin(a) * 1.3); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 3; KT.g(new T.CylinderGeometry(0.6, 1.25, 3.4, 20, 1, true), 0x343436, MX + Math.cos(a) * 3.0, SB - 1.7, Math.sin(a) * 3.0); }
    const shipMat = new T.MeshStandardMaterial({vertexColors: true, metalness: 0.55, roughness: 0.32, envMapIntensity: 1.0});
    const ship = new T.Mesh(KS.build(), shipMat); ship.name = 'jurv-starship'; grp.add(ship);
    const tiles = new T.Mesh(KT.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.1, roughness: 0.85, side: T.DoubleSide})); tiles.name = 'jurv-starship-tiles'; grp.add(tiles);

    // museum plaque on the plaza (faces south, toward the pavilion)
    const KP = kit(T); KP.box(MX - 3.2, MX - 2.9, 0, 3.9, 31.85, 32.15, 0x3b3f44); KP.box(MX + 2.9, MX + 3.2, 0, 3.9, 31.85, 32.15, 0x3b3f44); KP.box(MX - 3.3, MX + 3.3, 0, 0.3, 31.6, 32.4, 0x8a8680);
    grp.add(new T.Mesh(KP.build(), new T.MeshBasicMaterial({vertexColors: true})));
    const plaque = {kicker: 'SPACEX \u00b7 STARSHIP ORBITAL CATCH', title: 'Caught on the First Try', color: '#14202c',
      sub: 'Flight 15 \u00b7 November 14, 2026 \u00b7 Starbase, Texas',
      bullets: ['Ship 42 flew to orbit, came home and was caught by the launch tower\u2019s two \u201cchopstick\u201d arms on the first attempt: the first catch of a Starship upper stage.',
        'Super Heavy boosters have been caught by the tower since October 2024. Catching the ship too means the whole rocket can fly again, like an airliner.',
        'Starship: stainless steel, about 9 m wide and 52 m tall; black heat-shield tiles protect it on the way back through the atmosphere.',
        'This is a 1:1 illustrative replica of a catch tower, launch mount and flame trench. It is not the real Starbase site (Go to > Space > Starbase, Texas).'],
      quote: {text: 'If both are successful, it will mark the first time that all parts of an orbital rocket return to Earth intact.', who: 'Elon Musk', date: '2026-11-06', url: 'https://x.com/elonmusk/status/2118732082843435305'},
      foot: 'Sources: photo caption \u201cStarship caught on the first try\u201d (Nov 14 2026); Elon Musk on X (Nov 6, Nov 16 2026). Replica model, no logos.'};
    addBoard(T, grp, plaque, 5.6, 3.6, [MX, 2.0, 32.17], 0, {x: TX, z: TZ});
    addBoard(T, grp, plaque, 5.6, 3.6, [MX, 2.0, 31.83], Math.PI, {x: TX, z: TZ});
    grp.position.set(TX, GT, TZ);
    // colliders
    const W = W3D.walls = W3D.walls || [], F = W3D.floors = W3D.floors || [];
    const wa = (x0, x1, z0, z1, y0, y1) => { const r = {x0: TX + x0, x1: TX + x1, z0: TZ + z0, z1: TZ + z1, y0: GT + y0, y1: GT + y1}; W.push(r); REC.t.push(r); };
    const fl = (x0, x1, z0, z1, y) => { const r = {x0: TX + x0, x1: TX + x1, z0: TZ + z0, z1: TZ + z1, y: GT + y}; F.push(r); REC.t.push(r); };
    fl(-24, 52, -26, 26, 0.02); fl(MX - 30, MX + 30, 26, 40, 0.0);
    wa(-7, 7, -7, 7, 0, HTW); wa(MX - 9.5, MX + 9.5, -9.5, 9.5, 0, 1.6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, lx = MX + Math.cos(a) * 9.5, lz = Math.sin(a) * 9.5; wa(lx - 1.6, lx + 1.6, lz - 1.6, lz + 1.6, 0, LH); }
    for (const [tx, tz] of [[-17, -14], [-17, -6], [-17, 2]]) wa(tx - 3.2, tx + 3.2, tz - 3.2, tz + 3.2, 0, 19.5);
    wa(MX + 9, MX + 28, -6.2, -5, 0, 2.2); wa(MX + 9, MX + 28, 5, 6.2, 0, 2.2); wa(MX + 27.6, MX + 28.4, -6.2, 6.2, 0, 3);
    wa(GXc - 3.3, GXc + 3.3, GZc - 3.3, GZc + 3.3, 0, 30); wa(MX - 3.3, MX + 3.3, 31.6, 32.4, 0, 3.9);
    return grp;
  }

  /* ---------- 2-4. the pavilion ---------- */
  function floorTex(T) { const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#dcdad4'; x.fillRect(0, 0, 256, 256); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (120 + r() * 60 | 0) + ',' + (118 + r() * 60 | 0) + ',' + (112 + r() * 60 | 0) + ',0.35)'; x.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    x.fillStyle = 'rgba(120,118,110,0.6)'; x.fillRect(0, 0, 256, 2); x.fillRect(0, 0, 2, 256);
    const t = texOf(T, c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(24, 13); return t; }
  function dialTex(T) { const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#e9e5da'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.fill();
    x.strokeStyle = '#1b1b1b'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 112 : 104; x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); x.stroke(); }
    x.fillStyle = '#f0ece2'; x.font = '700 15px Helvetica, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['2.8', '4', '5.6', '8', '11', '16', '22'].forEach((t, i) => { const a = -Math.PI * 0.9 + i * Math.PI * 0.3; x.fillText(t, 128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78); });
    x.fillStyle = '#c9a24a'; x.beginPath(); x.moveTo(128, 30); x.lineTo(121, 48); x.lineTo(135, 48); x.fill(); x.fillStyle = '#8c8c8c'; x.beginPath(); x.arc(128, 128, 14, 0, 7); x.fill(); return texOf(T, c); }
  function cardTex(T) { const c = cnv(160, 240), x = c.getContext('2d'); x.fillStyle = '#efe9d6'; x.fillRect(0, 0, 160, 240); x.fillStyle = '#7a1f1f'; x.fillRect(10, 12, 140, 18);
    x.fillStyle = '#555'; for (let i = 0; i < 15; i++) x.fillRect(14 + (i % 3) * 4, 42 + i * 12.5, 70 + ((i * 37) % 60), 2.4); x.strokeStyle = '#999'; x.strokeRect(4, 4, 152, 232); return texOf(T, c); }

  function buildPavilion(T) {
    const K = kit(T), grp = new T.Group(); grp.name = 'jurv-frontier-pavilion';
    let gmin = 1e9, gmax = -1e9; for (let u = U0 - 2; u <= U1 + 2; u += 3) for (let v = V0 - 8; v <= V1 + 2; v += 3) { const h = gnd(PX + u, PZ + v); if (h != null) { gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); } }
    if (gmin > 1e8) gmin = gmax = 11; GP = gmax + 0.45; const base = gmin - 1.5 - GP;
    const W = W3D.walls = W3D.walls || [], F = W3D.floors = W3D.floors || [];
    const wa = (u0, u1, v0, v1, y0, y1) => { const r = {x0: PX + Math.min(u0, u1), x1: PX + Math.max(u0, u1), z0: PZ + Math.min(v0, v1), z1: PZ + Math.max(v0, v1), y0: GP + (y0 || 0), y1: GP + (y1 == null ? WH : y1)}; W.push(r); REC.p.push(r); };
    const fl = (u0, u1, v0, v1, y) => { const r = {x0: PX + u0, x1: PX + u1, z0: PZ + v0, z1: PZ + v1, y: GP + y}; F.push(r); REC.p.push(r); };
    const WHT = 0xf1f1ee, STL = 0x3c4148, STL2 = 0x5c636b, GRN = 0x77736c, CON = 0xc3bfb6, GOLD = 0xc9a24a;
    // podium, entrance terrace (north) and steps
    K.box(U0 - 0.6, U1 + 0.6, base, -0.05, V0 - 0.6, V1 + 0.6, GRN); K.box(U0 - 0.7, U1 + 0.7, -0.15, 0, V0 - 0.7, V1 + 0.7, 0x9a968e);
    K.box(-12, 12, base, 0, V0 - 6, V0 - 0.6, CON); fl(-12, 12, V0 - 6, V0, 0); fl(U0, U1, V0, V1, 0);
    const gN = Math.max(gmin, gnd(PX, PZ + V0 - 9) == null ? gmin : gnd(PX, PZ + V0 - 9)); let steps = 0;
    for (let i = 1, y = 0; GP + y - 0.17 > gN - 0.05 && i < 30; i++) { y = -0.17 * i; const a = V0 - 6 - 0.4 * i; K.box(-8, 8, base, y, a, a + 0.4, CON); fl(-8, 8, a, a + 0.4, y); steps = i; }
    // floor (textured plane) + walls
    const floor = new T.Mesh(new T.PlaneGeometry(U1 - U0, V1 - V0), new T.MeshBasicMaterial({map: floorTex(T), toneMapped: false})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.012, 0); grp.add(floor);
    const H0 = WH;
    // back (south) and side walls: white panels, steel base band, clerestory glass strip
    const solidU = (v, a, b) => { K.box(a, b, 0, 0.5, v - TK / 2 - 0.03, v + TK / 2 + 0.03, STL); K.box(a, b, 0.5, H0 - 1.1, v - TK / 2, v + TK / 2, WHT); K.box(a, b, H0 - 0.2, H0, v - TK / 2, v + TK / 2, STL);
      for (let u = a; u <= b + 0.01; u += 3) K.box(u - 0.04, u + 0.04, 0.5, H0 - 1.1, v - TK / 2 - 0.02, v + TK / 2 + 0.02, 0xd9d9d4); wa(a, b, v - TK / 2, v + TK / 2, 0, H0); };
    const solidV = (u, a, b) => { K.box(u - TK / 2 - 0.03, u + TK / 2 + 0.03, 0, 0.5, a, b, STL); K.box(u - TK / 2, u + TK / 2, 0.5, H0 - 1.1, a, b, WHT); K.box(u - TK / 2, u + TK / 2, H0 - 0.2, H0, a, b, STL);
      for (let v = a; v <= b + 0.01; v += 3) K.box(u - TK / 2 - 0.02, u + TK / 2 + 0.02, 0.5, H0 - 1.1, v - 0.04, v + 0.04, 0xd9d9d4); wa(u - TK / 2, u + TK / 2, a, b, 0, H0); };
    solidU(V1, U0, U1); solidV(U0, V0, V1); solidV(U1, V0, V1);
    const GL = [];   // glass panes [axis, c, a, b, y0, y1]
    GL.push(['u', V1, U0, U1, H0 - 1.1, H0 - 0.2], ['v', U0, V0, V1, H0 - 1.1, H0 - 0.2], ['v', U1, V0, V1, H0 - 1.1, H0 - 0.2]);
    // north facade: full-height glass curtain, steel mullions, doors u -3..3
    for (let u = U0; u <= U1 + 0.01; u += 2) { if (u > -3 && u < 3) continue; K.box(u - 0.08, u + 0.08, 0, H0, V0 - 0.1, V0 + 0.1, STL); }
    for (const uu of [-3, 3]) K.box(uu - 0.18, uu + 0.18, 0, H0, V0 - 0.18, V0 + 0.18, STL);
    K.box(U0, -3, 0, 0.3, V0 - 0.12, V0 + 0.12, STL); K.box(3, U1, 0, 0.3, V0 - 0.12, V0 + 0.12, STL); K.box(U0, U1, 3.0, 3.12, V0 - 0.1, V0 + 0.1, STL);
    GL.push(['u', V0, U0, -3, 0.3, H0], ['u', V0, 3, U1, 0.3, H0], ['u', V0, -3, 3, 3.3, H0]);
    wa(U0, -3, V0 - 0.15, V0 + 0.15, 0, H0); wa(3, U1, V0 - 0.15, V0 + 0.15, 0, H0);
    K.box(-3, 3, 3.12, 3.3, V0 - 0.15, V0 + 0.15, STL);
    // roof: thin white slab with a steel fascia, deep canopy over the entrance, skylight strip
    K.box(U0 - 0.8, U1 + 0.8, H0, H0 + 0.5, V0 - 0.8, V1 + 0.8, 0xe9e9e6); K.box(U0 - 0.8, U1 + 0.8, H0 + 0.5, H0 + 1.0, V0 - 0.9, V0 - 0.6, STL);
    K.box(U0 - 0.9, U1 + 0.9, H0 + 0.5, H0 + 1.0, V1 + 0.6, V1 + 0.9, STL); K.box(U0 - 0.9, U0 - 0.6, H0 + 0.5, H0 + 1.0, V0 - 0.9, V1 + 0.9, STL); K.box(U1 + 0.6, U1 + 0.9, H0 + 0.5, H0 + 1.0, V0 - 0.9, V1 + 0.9, STL);
    K.box(-9, 9, H0 - 0.4, H0, V0 - 6, V0, 0xe9e9e6); for (const uu of [-8.6, 8.6]) K.box(uu - 0.2, uu + 0.2, 0, H0 - 0.4, V0 - 5.8, V0 - 5.4, STL);
    K.box(U0, U1, H0 - 0.05, H0 - 0.01, V0, V1, 0xf6f6f3);
    for (let u = U0 + 4; u < U1; u += 8) K.box(u - 0.15, u + 0.15, H0 - 0.75, H0 - 0.05, V0, V1, 0xd6d6d1);   // ceiling beams
    for (let u = U0 + 2; u < U1; u += 4) for (const vv of [-8, 0, 8]) K.box(u - 0.9, u + 0.9, H0 - 0.09, H0 - 0.06, vv - 0.12, vv + 0.12, 0xfff6dc);   // light strips
    // partitions between the wings (u = -8 and u = 8, from v -3 to the back wall)
    for (const pu of [-8, 8]) { K.box(pu - 0.15, pu + 0.15, 0, 5.2, -3, V1 - TK / 2, 0xe7e6e1); K.box(pu - 0.17, pu + 0.17, 5.2, 5.35, -3, V1 - TK / 2, STL); wa(pu - 0.15, pu + 0.15, -3, V1, 0, 5.3); }
    // sign band over the entrance (outside and inside)
    const sign = new T.Mesh(new T.PlaneGeometry(16, 1.5), new T.MeshBasicMaterial({map: texOf(T, bandCanvas([{t: 'SPACE & FUTURE TECH MUSEUM', size: 46, bold: true, ls: 3}, {t: 'SpaceX  \u00b7  Starlink  \u00b7  Gemini XII  \u00b7  Next-Generation Tech', size: 22, italic: true, serif: true, color: '#e9cf8a'}], 16, 1.5, 100)), toneMapped: false}));
    sign.position.set(0, H0 - 0.95, V0 - 6.03); sign.rotation.y = Math.PI; grp.add(sign);
    const sign2 = new T.Mesh(sign.geometry, sign.material); sign2.position.set(0, 4.25, V0 + 0.14); sign2.scale.set(0.62, 0.62, 1); grp.add(sign2);
    // ---- West wing: Gemini XII ----
    const GU = -16, GV = 3;
    K.g(new T.CylinderGeometry(2.6, 2.8, 0.6, 40), 0x2e3238, GU, 0.3, GV); K.g(new T.CylinderGeometry(2.62, 2.62, 0.06, 40), GOLD, GU, 0.62, GV); wa(GU - 2.6, GU + 2.6, GV - 2.6, GV + 2.6, 0, 1.0);
    // pedestals: [u, v, label]
    const PED = [[-21.5, -6.5], [-10.5, -6.5], [-21.5, 9.0], [-10.5, 9.0]];
    PED.forEach(([u, v], i) => { const big = i === 3; const hw = big ? 1.0 : 0.5, ph = big ? 0.45 : 1.05;
      K.box(u - hw, u + hw, 0, ph, v - hw, v + hw, 0x2e3238); K.box(u - hw - 0.03, u + hw + 0.03, ph, ph + 0.04, v - hw - 0.03, v + hw + 0.03, GOLD); wa(u - hw, u + hw, v - hw, v + hw, 0, big ? 2.8 : 1.9);
      // lectern with the label
      const lu = u - hw - 0.75, lv = v - hw + 0.1; K.box(lu - 0.35, lu + 0.35, 0, 1.0, lv - 0.12, lv + 0.12, 0x2e3238); K.box(lu - 0.42, lu + 0.42, 0.95, 1.02, lv - 0.3, lv + 0.12, 0x2e3238); wa(lu - 0.42, lu + 0.42, lv - 0.3, lv + 0.12, 0, 1.1); });
    // Gemini wing wall panel
    const GEM = DATA.gemini_xii || {};
    const shellM = new T.Mesh(K.build(), new T.MeshBasicMaterial({vertexColors: true})); shellM.name = 'jurv-pavilion-shell'; grp.add(shellM);
    const glassM = new T.MeshBasicMaterial({color: 0xa8c3cf, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide});
    GL.forEach(([ax, cc, a, b, y0, y1]) => { const g = new T.Mesh(new T.PlaneGeometry(b - a, y1 - y0), glassM); g.renderOrder = 2;
      if (ax === 'u') g.position.set((a + b) / 2, (y0 + y1) / 2, cc); else { g.position.set(cc, (y0 + y1) / 2, (a + b) / 2); g.rotation.y = Math.PI / 2; } grp.add(g); });

    // artifacts (shiny / textured, separate small meshes)
    const MS = (c, m, r) => new T.MeshStandardMaterial({color: c, metalness: m, roughness: r});
    // Gemini reentry module replica (about 3.4 m long, 2.3 m heat-shield diameter), cone up, slight tilt
    const cap = new T.Group(); const capProf = [new T.Vector2(0.01, 0), new T.Vector2(1.15, 0.05), new T.Vector2(1.16, 0.2), new T.Vector2(0.72, 1.9), new T.Vector2(0.52, 2.0), new T.Vector2(0.5, 3.0), new T.Vector2(0.35, 3.25), new T.Vector2(0.01, 3.3)];
    const capM = new T.Mesh(new T.LatheGeometry(capProf, 40), MS(0x3a3d42, 0.5, 0.4)); cap.add(capM);
    const hs = new T.Mesh(new T.CylinderGeometry(1.15, 1.18, 0.12, 40), MS(0x6b4a2e, 0.1, 0.9)); hs.position.y = 0.02; cap.add(hs);
    for (const sx of [-1, 1]) { const hatch = new T.Mesh(new T.BoxGeometry(0.62, 0.95, 0.05), MS(0x34373b, 0.4, 0.5)); hatch.position.set(sx * 0.33, 1.1, 0.92); hatch.rotation.x = -0.24; cap.add(hatch);
      const win = new T.Mesh(new T.BoxGeometry(0.22, 0.3, 0.04), MS(0x0d1b26, 0.9, 0.08)); win.position.set(sx * 0.33, 1.42, 0.86); win.rotation.x = -0.24; cap.add(win); }
    cap.position.set(GU, 0.66, GV); grp.add(cap);
    // 1 EVA flashlight (replica, shown 2.5x)
    const fl1 = new T.Group(); const body = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.42, 24), MS(0x8d9095, 0.85, 0.3)); body.rotation.z = Math.PI / 2; fl1.add(body);
    const headF = new T.Mesh(new T.CylinderGeometry(0.085, 0.07, 0.12, 24), MS(0x9fa3a8, 0.9, 0.25)); headF.rotation.z = Math.PI / 2; headF.position.x = 0.26; fl1.add(headF);
    const lens = new T.Mesh(new T.CircleGeometry(0.075, 24), new T.MeshBasicMaterial({color: 0xfff3c4})); lens.rotation.y = Math.PI / 2; lens.position.x = 0.321; fl1.add(lens);
    const clip = new T.Mesh(new T.BoxGeometry(0.3, 0.02, 0.05), MS(0x54575b, 0.6, 0.4)); clip.position.set(-0.02, 0.07, 0); fl1.add(clip);
    const strap = new T.Mesh(new T.TorusGeometry(0.07, 0.008, 6, 20), MS(0x7a6a4a, 0, 0.9)); strap.position.set(-0.24, 0, 0); strap.rotation.y = Math.PI / 2; fl1.add(strap);
    fl1.position.set(PED[0][0], 1.22, PED[0][1]); fl1.rotation.y = 0.5; grp.add(fl1);
    // 2 exposure dial
    const dl = new T.Group(); const disk = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.03, 40), [MS(0x4a4d52, 0.7, 0.4), new T.MeshBasicMaterial({map: dialTex(T)}), MS(0x4a4d52, 0.7, 0.4)]); dl.add(disk);
    dl.position.set(PED[1][0], 1.2, PED[1][1]); dl.rotation.x = 0.9; dl.rotation.order = 'YXZ'; dl.rotation.y = Math.PI; grp.add(dl);
    // 3 computer-failure cue cards (fanned, abstract lines)
    const ct = cardTex(T); for (let k = 0; k < 3; k++) { const cd = new T.Mesh(new T.PlaneGeometry(0.26, 0.39), new T.MeshBasicMaterial({map: ct, side: T.DoubleSide})); cd.rotation.x = -Math.PI / 2 + 0.25; cd.rotation.z = (k - 1) * 0.28;
      cd.position.set(PED[2][0] + (k - 1) * 0.12, 1.1 + k * 0.006, PED[2][1] + 0.02 * k); grp.add(cd); }
    const ring = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 6, 16), MS(0xb0b3b7, 0.9, 0.3)); ring.position.set(PED[2][0] - 0.1, 1.12, PED[2][1] - 0.18); ring.rotation.x = Math.PI / 2; grp.add(ring);
    // vitrines over the three small artifacts
    const vitM = new T.MeshBasicMaterial({color: 0xd5e6ee, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide});
    PED.slice(0, 3).forEach(([u, v]) => { const vb = new T.Mesh(new T.BoxGeometry(0.9, 0.75, 0.9), vitM); vb.position.set(u, 1.09 + 0.375, v); vb.renderOrder = 3; grp.add(vb);
      const ed = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(0.9, 0.75, 0.9)), new T.LineBasicMaterial({color: 0x8d969e})); ed.position.copy(vb.position); grp.add(ed); });
    // 4 Agena engine (1959, test-fired) on a steel stand: nozzle down, chamber, turbopump, gimbal
    const ag = new T.Group(); const nozProf = []; for (let i = 0; i <= 16; i++) { const t = i / 16; nozProf.push(new T.Vector2(0.48 - 0.36 * Math.pow(t, 0.7), t * 1.25)); }
    const noz = new T.Mesh(new T.LatheGeometry(nozProf, 40), new T.MeshStandardMaterial({color: 0x5e4a36, metalness: 0.7, roughness: 0.45, side: T.DoubleSide})); ag.add(noz);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const rib = new T.Mesh(new T.BoxGeometry(0.012, 1.2, 0.012), MS(0x3f3326, 0.6, 0.5)); rib.position.set(Math.cos(a) * 0.32, 0.62, Math.sin(a) * 0.32); rib.rotation.z = Math.cos(a) * 0.27; rib.rotation.x = -Math.sin(a) * 0.27; ag.add(rib); }
    const ch = new T.Mesh(new T.CylinderGeometry(0.17, 0.13, 0.42, 28), MS(0x7d7466, 0.8, 0.35)); ch.position.y = 1.45; ag.add(ch);
    const inj = new T.Mesh(new T.CylinderGeometry(0.22, 0.2, 0.12, 28), MS(0x8d8a84, 0.8, 0.3)); inj.position.y = 1.72; ag.add(inj);
    const tp = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.36, 24), MS(0x9a9993, 0.85, 0.3)); tp.position.set(0.34, 1.62, 0); ag.add(tp);
    const tb = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.26, 20), MS(0x7f7a70, 0.8, 0.35)); tb.rotation.z = Math.PI / 2; tb.position.set(0.32, 1.86, 0.12); ag.add(tb);
    const exh = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.9, 12), MS(0x6b6257, 0.7, 0.5)); exh.position.set(0.5, 1.2, 0.05); exh.rotation.z = 0.12; ag.add(exh);
    for (const a of [0.6, 2.4, 4.2]) { const ln = new T.Mesh(new T.TorusGeometry(0.2, 0.018, 8, 20, Math.PI), MS(0xb08d57, 0.85, 0.3)); ln.position.set(Math.cos(a) * 0.12, 1.66, Math.sin(a) * 0.12); ln.rotation.y = a; ag.add(ln); }
    const gim = new T.Mesh(new T.BoxGeometry(0.34, 0.14, 0.34), MS(0x45484c, 0.7, 0.4)); gim.position.y = 1.86; ag.add(gim);
    const stand = kit(T); for (const sx of [-0.7, 0.7]) stand.box(sx - 0.05, sx + 0.05, 0, 2.05, -0.05, 0.05, 0x2f3338); stand.box(-0.75, 0.75, 2.0, 2.08, -0.06, 0.06, 0x2f3338); stand.box(-0.06, 0.06, 1.9, 2.0, -0.06, 0.06, 0x2f3338);
    ag.add(new T.Mesh(stand.build(), new T.MeshBasicMaterial({vertexColors: true})));
    ag.position.set(PED[3][0], 0.49 + 0.22, PED[3][1]); ag.rotation.y = 0.35; grp.add(ag);
    // lectern labels
    const LAB = [
      {kicker: 'FLOWN ON GEMINI XII \u00b7 NOV 1966', title: 'Buzz Aldrin\u2019s EVA Flashlight', bullets: ['Carried by Buzz Aldrin on the mission whose three EVAs (about 5\u00bd hours in all) proved astronauts could do real work outside a spacecraft.', 'Replica model, shown enlarged 2.5\u00d7.'], foot: 'Flown hardware \u00b7 replica model'},
      {kicker: 'FLOWN ON GEMINI XII \u00b7 NOV 1966', title: 'Photographic Exposure Dial', bullets: ['A hand dial for working out camera settings. The crew photographed Earth, their Agena target and the total solar eclipse of November 12, 1966.', 'Replica model, shown enlarged 2.5\u00d7.'], foot: 'Flown hardware \u00b7 replica model'},
      {kicker: 'FLOWN ON GEMINI XII \u00b7 NOV 1966', title: 'Computer Failure Cue Cards', bullets: ['Backup cards telling the crew what to do if the onboard computer failed. When the rendezvous radar lost lock, Aldrin worked out the rendezvous by hand with a sextant and charts.', 'Replica, enlarged; card text not reproduced.'], foot: 'Flown hardware \u00b7 replica model'},
      {kicker: '1959 \u00b7 TEST-FIRED', title: 'Agena Rocket Engine', bullets: ['Agena upper stages flew from 1959. On Gemini XII, Lovell and Aldrin docked with an Agena Target Vehicle: practice for the docking Apollo needed on the way to the Moon.', 'Replica model, about life size.'], foot: 'Flown hardware \u00b7 replica model'}];
    PED.forEach(([u, v], i) => { const big = i === 3, hw = big ? 1.0 : 0.5; const lu = u - hw - 0.75, lv = v - hw + 0.1; const b = Object.assign({color: '#14202c'}, LAB[i]);
      addBoard(T, grp, b, 0.82, 0.56, [lu, 1.16, lv - 0.12], Math.PI, {x: PX, z: PZ}, -0.62); });
    // big wall panels for the Gemini wing
    addBoard(T, grp, {kicker: 'GEMINI XII \u00b7 60TH ANNIVERSARY', title: 'The Last Gemini Before Apollo', color: '#14202c', sub: 'November 11\u201315, 1966 \u00b7 Jim Lovell (command pilot) & Buzz Aldrin (pilot)',
      bullets: ['The tenth and final crewed Gemini flight. Four days in orbit to practise what Apollo would need to reach the Moon.', 'Rendezvous and docking with an Agena Target Vehicle; Aldrin finished the rendezvous by hand when the radar lost lock.', 'Three EVAs (about 5\u00bd hours): with handholds, foot restraints, rest breaks and underwater training, Aldrin showed spacewalks no longer had to exhaust astronauts.', 'Splashdown in the Atlantic on November 15, 1966; recovered by USS Wasp.'],
      foot: 'Sources: NASA History Office, Gemini XII mission summary. Replica models.'}, 7.4, 4.0, [U0 + TK / 2 + 0.03, 2.9, 2.5], Math.PI / 2, {x: PX, z: PZ});
    addBoard(T, grp, {kicker: 'GEMINI & SPACEFLIGHT ARTIFACTS', title: 'Flown Hardware from the Space Age', color: '#1f3340', sub: 'Replica models of hardware that flew on Gemini XII, November 1966',
      bullets: [(GEM.credit || 'Replica models of hardware flown on Gemini XII, shown for the mission\u2019s 60th anniversary (November 2026).'), 'Next door: Next-Generation Tech and the SpaceX, Tesla & xAI wing \u2014 SpaceX, Tesla, xAI, Neuralink and The Boring Company. Outside: the Starship catch tower.'],
      foot: 'Replica models'}, 5.4, 3.4, [-8 - 0.16, 2.6, 5.2], -Math.PI / 2, {x: PX, z: PZ});
    grp.position.set(PX, GP, PZ);
    stats.steps = steps;
    return grp;
  }

  /* data-driven boards for the Frontier hall and the Musk wing (re-run when the JSON arrives) */
  function companyBoard(c) { const b = {kicker: c.kicker, title: c.name, sub: c.tagline, color: c.color, bullets: (c.facts || []).slice(), quote: c.quote || null,
      foot: (c.sources && c.sources.length ? 'Sources: ' + c.sources.join('; ') : '')};
    return b; }
  let modelWall = null;
  const wa2 = (u0, u1, v0, v1, y0, y1) => { if (modelWall) return; modelWall = {x0: PX + u0, x1: PX + u1, z0: PZ + v0, z1: PZ + v1, y0: GP + y0, y1: GP + y1}; (W3D.walls = W3D.walls || []).push(modelWall); REC.p.push(modelWall); };
  function makeBoards(T) {
    if (!pav) return; if (boardsGrp) { boardsGrp.traverse(o => { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.geometry) o.geometry.dispose(); }); pav.remove(boardsGrp);
      for (let i = BOARDS.length - 1; i >= 0; i--) if (BOARDS[i].dyn) BOARDS.splice(i, 1); }
    const g = new T.Group(); g.name = 'jurv-boards'; boardsGrp = g; pav.add(g); const O = {x: PX, z: PZ};
    const n0 = BOARDS.length;
    const comps = (DATA.companies || []).filter(c => c && c.name);
    const fr = comps.filter(c => c.hall !== 'musk'), mk = comps.filter(c => c.hall === 'musk');
    const overview = fr.find(c => c.id === 'frontier-overview'), frBack = fr.filter(c => c !== overview);
    // centre hall header
    const hdr = new T.Mesh(new T.PlaneGeometry(15.2, 1.1), new T.MeshBasicMaterial({map: texOf(T, bandCanvas([{t: 'NEXT-GENERATION TECH', size: 44, bold: true, ls: 2}, {t: 'Space, AI, longevity and the companies shaping the future', size: 20, italic: true, serif: true, color: '#e9cf8a'}], 15.2, 1.1, 90)), toneMapped: false}));
    hdr.position.set(0, 5.75, V1 - TK / 2 - 0.03); hdr.rotation.y = Math.PI; g.add(hdr);
    // back wall boards: up to 4 fit (3.6 m each); more go to the second row of the overview wall
    const nb = Math.min(4, frBack.length), bw = nb ? Math.min(3.6, (15.4 - 0.25 * (nb - 1)) / nb) : 3.6;
    frBack.slice(0, nb).forEach((c, i) => { const u = -(i - (nb - 1) / 2) * (bw + 0.25); addBoard(T, g, companyBoard(c), bw, 4.1, [u, 2.95, V1 - TK / 2 - 0.03], Math.PI, O); });
    // overview + Latest Watched Companies slot (partition u=-8, east face)
    const extra = frBack.slice(nb);
    const latest = (DATA.latest || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
    const rows = latest.map(l => ({h: fmtD(l.date) + (WHO(l.who) ? ' \u00b7 ' + WHO(l.who) : ''), t: l.name + ' \u2014 ' + l.note})).concat(extra.map(c => ({h: 'Also on this wall', t: c.name + ' \u2014 ' + (c.tagline || '')})));
    rows.push({h: 'OPEN SLOT', t: 'Next company from the space and tech watch appears here', open: true});
    const ov = overview ? companyBoard(overview) : {kicker: 'OVERVIEW', title: 'Planetary Intelligence & Next-Gen Tech', color: '#1f3340', bullets: []};
    ov.rows = rows; ov.rowsTitle = 'LATEST WATCHED COMPANIES'; ov.foot = 'Data: vr.joshfreeman.org/raynham/vr/tech/frontier-watch.json (updated ' + fmtD(DATA.updated) + ')';
    addBoard(T, g, ov, 6.6, 4.4, [-8 + 0.16, 2.75, 5.0], Math.PI / 2, O);
    // ---- SpaceX, Tesla & xAI wing (was the Musk wing; retitled Dec 5 2026) ----
    const mh = new T.Mesh(new T.PlaneGeometry(14.6, 1.1), new T.MeshBasicMaterial({map: texOf(T, bandCanvas([{t: 'SPACEX \u00b7 TESLA \u00b7 xAI \u00b7 ENGINEERING MILESTONES', size: 42, bold: true, ls: 2}, {t: 'SpaceX, Tesla, xAI, Neuralink and The Boring Company \u00b7 public posts and sources', size: 18, italic: true, serif: true, color: '#e9cf8a'}], 14.6, 1.1, 90, {bg: '#111418'})), toneMapped: false}));
    mh.position.set(16, 5.75, V1 - TK / 2 - 0.03); mh.rotation.y = Math.PI; g.add(mh);
    const back = mk.slice(0, 3), side = mk.slice(3, 6);
    back.forEach((c, i) => addBoard(T, g, companyBoard(c), 4.3, 4.1, [20.4 - i * 4.6, 2.95, V1 - TK / 2 - 0.03], Math.PI, O));
    addBoard(T, g, {kicker: 'SPACEX \u00b7 TESLA \u00b7 xAI', title: 'Engineering Milestones', color: '#111418', sub: 'SpaceX, Tesla, xAI, Neuralink and The Boring Company',
      bullets: [
        '2002\u20132008 \u00b7 SpaceX. Elon Musk founded the company to make life multiplanetary. In 2008, Falcon 1 became the first privately developed liquid-fuel rocket to reach Earth orbit.',
        '2004\u2013today \u00b7 Tesla. As CEO he scaled electric cars (the Model Y became the world\u2019s best-selling car), Megapack clean-energy storage, Full Self-Driving software, and the Optimus humanoid robot.',
        '2012\u20132020 \u00b7 Dragon, then Crew Dragon. The first private spacecraft to visit the ISS, then the first private crewed orbital mission, carrying NASA astronauts in 2020.',
        '2015\u2013today \u00b7 Reuse and Starlink. Falcon 9 landed and reflown boosters, slashing launch cost. Starlink now provides satellite internet to schools, ships and remote places worldwide.',
        '2016\u2013today \u00b7 Neuralink and The Boring Company. Brain-computer interfaces to help people move, communicate and see; high-speed underground Loop tunnels, including under Las Vegas.',
        '2023\u2013today \u00b7 xAI and Grok. Frontier AI, plus the Colossus supercomputer. 2024\u201326: the tower caught Super Heavy, then Starship itself (Flight 15, Nov 14, 2026) \u2014 a fully reusable path toward Mars.'
      ],
      foot: 'Public facts and dated quotes from Elon Musk on X. Family-friendly overview for schools and visitors.', maxFs: 28}, 11.4, 5.2, [16.0, 3.0, V0 + TK / 2 + 0.04], 0, O);

    side.forEach((c, i) => addBoard(T, g, companyBoard(c), 4.3, 4.1, [U1 - TK / 2 - 0.03, 2.95, 0.4 + i * 4.6], -Math.PI / 2, O));
    // insights board (partition u=8, east face)
    const ins = (DATA.insights || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
    const ib = {kicker: 'TECH INSIGHTS \u2192 RAYNHAM UPGRADES', title: 'What We Learn From the Posts', color: '#111418',
      rows: ins.map(i => ({h: fmtD(i.date) + (WHO(i.who) ? ' \u00b7 ' + WHO(i.who) : '') + ' \u00b7 ' + (i.topic || ''), t: (i.kind === 'quote' ? '\u201c' + i.text + '\u201d' : i.text), s: i.fp_upgrade ? '\u2192 ' + i.fp_upgrade : ''})),
      rowsTitle: 'NEWEST FIRST \u00b7 EACH POST \u2192 AN UPGRADE TO HOW RAYNHAM IS BUILT', foot: 'Quotes are the exact text of public posts (links in /raynham/vr/tech/frontier-watch.json). New insights are appended by the weekday routines.'};
    addBoard(T, g, ib, 7.4, 4.8, [8 + 0.16, 2.65, 5.2], Math.PI / 2, O);
    // small models: Starship + Super Heavy (1:40) in the centre hall, Starlink satellite (hanging) in the Musk wing
    const MU = -4.5, MV = -8.5; const KM = kit(T); KM.box(MU - 0.9, MU + 0.9, 0, 0.8, MV - 0.9, MV + 0.9, 0x2e3238); KM.box(MU - 0.92, MU + 0.92, 0.8, 0.84, MV - 0.92, MV + 0.92, GOLD_C);
    const shipK = kit(T); shipK.g(new T.CylinderGeometry(0.225, 0.225, 1.78, 28), 0xd5d9dd, MU, 0.84 + 0.89, MV); shipK.g(new T.CylinderGeometry(0.225, 0.225, 1.1, 28), 0xd5d9dd, MU, 0.84 + 1.78 + 0.55, MV);
    shipK.g(new T.ConeGeometry(0.225, 0.2, 28), 0xd5d9dd, MU, 0.84 + 2.88 + 0.1, MV); shipK.box(MU - 0.24, MU + 0.24, 0.84 + 1.5, 0.84 + 1.66, MV - 0.24, MV + 0.24, 0x2b2c2e);
    g.add(new T.Mesh(KM.build(), new T.MeshBasicMaterial({vertexColors: true}))); g.add(new T.Mesh(shipK.build(), new T.MeshStandardMaterial({vertexColors: true, metalness: 0.5, roughness: 0.35})));
    const sat = kit(T); sat.box(-0.5, 0.5, -0.05, 0.05, -0.8, 0.8, 0x5c6066); sat.box(0.5, 3.2, -0.02, 0.02, -0.7, 0.7, 0x1c2a44); for (let x = 0.7; x < 3.2; x += 0.3) sat.box(x - 0.01, x + 0.01, 0.021, 0.026, -0.7, 0.7, 0x8a96a8);
    for (const z of [-0.5, 0.5]) sat.box(-0.01, 0.01, 0.05, 1.5, z - 0.01, z + 0.01, 0x8a8f94);
    const satM = new T.Mesh(sat.build(), new T.MeshBasicMaterial({vertexColors: true})); satM.position.set(15.5, 5.6, 2.5); satM.rotation.y = 0.4; g.add(satM); SAT = satM;
    wa2(MU - 0.9, MU + 0.9, MV - 0.9, MV + 0.9, 0, 1.2);
    const ml = addBoard(T, g, {canvas: px => bandCanvas([{t: 'STARSHIP + SUPER HEAVY', size: 17, bold: true}, {t: '1:40 scale model \u00b7 over 120 m tall in real life', size: 11, italic: true, serif: true, color: '#e9cf8a'}], 1.7, 0.42, px)}, 1.7, 0.42, [MU, 0.5, MV - 0.93], Math.PI, O);
    BOARDS.slice(n0).forEach(r => r.dyn = true);
    stats.boards = BOARDS.length; stats.companies = comps.length; stats.insights = (DATA.insights || []).length;
    W3D.keepOut = W3D.keepOut || [];
  }
  const GOLD_C = 0xc9a24a;

  function loadData(T) {
    fetch(DATA_URL + '?t=' + Math.floor(Date.now() / 600000), {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(d => {
      if (!d || !Array.isArray(d.companies) || !d.companies.length) return; const same = JSON.stringify(d) === JSON.stringify(DATA); DATA = d; stats.data = 'live ' + (d.updated || ''); if (!same && pav) makeBoards(T); }).catch(e => { stats.data = 'fallback'; });
  }

  function clearTrees(T) {
    const boxes = [[TX - 30, TX + 58, TZ - 32, TZ + 44], [PX + U0 - 3, PX + U1 + 3, PZ + V0 - 14, PZ + V1 + 3]], m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
    W3D.root.traverse(o => { if (!o.isInstancedMesh || (o.name || '').indexOf('jurv') === 0) return; if (!o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 20) return;
      let ch = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (o.parent && o.parent !== W3D.root) p.applyMatrix4(o.parent.matrixWorld);
        if (boxes.some(b => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3])) { o.setMatrixAt(i, zero); ch++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } });
    stats.treesCleared = (stats.treesCleared || 0) + n; }

  function build() {
    if (site || building || !W3D.root || typeof THREE === 'undefined') return; building = true;
    const T = THREE; const t0 = performance.now();
    try {
      site = new T.Group(); site.name = 'jurv-space-frontier';
      tower = buildTower(T); site.add(tower);
      pav = buildPavilion(T); site.add(pav);
      makeBoards(T);
      W3D.root.add(site); vis = true;
      W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: TX + 14, z: TZ + 4, r: 44, name: 'the Starship catch tower'}, {x: PX, z: PZ - 3, r: 30, name: 'the Space & Future Tech Museum'});
      clearTrees(T); [3000, 10000].forEach(t => setTimeout(() => clearTrees(T), t));
      loadData(T);
      stats.buildMs = Math.round(performance.now() - t0); stats.gt = +GT.toFixed(2); stats.gp = +GP.toFixed(2);
      console.log('frontier-space: built tower at', TX, GT.toFixed(1), TZ, 'pavilion at', PX, GP.toFixed(1), PZ, 'in', stats.buildMs, 'ms');
    } catch (e) { console.warn('frontier-space build', e && e.stack || e); }
    building = false;
  }
  // keep both pieces on the detailed ground once the launch-site patch has loaded
  function relevel() {
    if (!site) return; const F = W3D.floors || [];
    const mine = new Set(REC.t.concat(REC.p)); const saved = F.filter(r => mine.has(r)); saved.forEach(r => F.splice(F.indexOf(r), 1));
    let tmax = -1e9, pmax = -1e9;
    for (let u = -24; u <= 50; u += 6) for (let v = -26; v <= 36; v += 6) { const h = gnd(TX + u, TZ + v); if (h != null) tmax = Math.max(tmax, h); }
    for (let u = U0 - 2; u <= U1 + 2; u += 3) for (let v = V0 - 8; v <= V1 + 2; v += 3) { const h = gnd(PX + u, PZ + v); if (h != null) pmax = Math.max(pmax, h); }
    saved.forEach(r => F.push(r));
    const shift = (recs, d) => recs.forEach(r => { if ('y' in r) r.y += d; else { r.y0 += d; r.y1 += d; } });
    if (tmax > -1e8) { const n = tmax + 0.25; if (Math.abs(n - GT) > 0.15) { shift(REC.t, n - GT); GT = n; tower.position.y = GT; stats.gt = +GT.toFixed(2); } }
    if (pmax > -1e8) { const n = pmax + 0.45; if (Math.abs(n - GP) > 0.15) { shift(REC.p, n - GP); GP = n; pav.position.y = GP; stats.gp = +GP.toFixed(2); } }
  }
  const _c = typeof THREE !== 'undefined' ? new THREE.Vector3() : null; let tick = 0;
  function loop() {
    setInterval(() => {
      if (!window.W3D_READY || !W3D.root) return; const sc = document.querySelector('a-scene'); const cam = sc && sc.camera; if (!cam || !_c) return;
      cam.getWorldPosition(_c); const d = Math.hypot(_c.x - CX, _c.z - CZ), act = W3D.active !== false;
      if (act && d < LOAD && !site) build();
      if (!site) return;
      const want = act && d < DROP; if (want !== vis) { vis = want; site.visible = want; }
      if (!vis) return;
      if (++tick % 6 === 0 && tick < 600) relevel();
      let n = 0; for (const b of BOARDS) { if (!b.hi && Math.hypot(_c.x - b.wx, _c.z - b.wz) < 26) { sharpen(b); if (++n >= 2) break; } }
      if (SAT) SAT.rotation.y += 0.02;
    }, 400);
  }

  /* spots + menus */
  function spawn(k) {
    const S = {'starship-catch': ['t', 80, 105, 14, 'Starship launch site: press LAUNCH STARSHIP (laser trigger or click) for a full launch, booster catch and ship landing', 6],
      'gemini-xii': ['p', -16, -12.2, 180, 'Gemini XII 60th anniversary & spaceflight artifacts'],
      'frontier-tech': ['p', 0, 1.5, 180, 'Space & Future Tech Museum: Next-Generation Tech, SpaceX, AI and longevity'],
      'musk-display': ['p', 16, -6.2, 0, 'SpaceX, Tesla & xAI wing: SpaceX, Starlink, Tesla, xAI, Neuralink and The Boring Company'],
      'spacex': ['t', 80, 105, 14, 'SpaceX: Starship and Super Heavy on the Starbase-style catch tower (press LAUNCH STARSHIP). Starbase, Starlink and SpaceX sites are in Space & Science', 6]}[k];
    return S;
  }
  function go(k) { return () => {
    const s = spawn(k); if (!s) return; if (W3D.spots.launchpad) { try { W3D.spots.launchpad(); } catch (e) {} }
    if (!site) build();
    const tp = () => { const ox = s[0] === 't' ? TX : PX, oz = s[0] === 't' ? TZ : PZ, oy = s[0] === 't' ? GT : GP; W3D.teleportTo(ox + s[1], oy + 0.05 + (s[5] || 0), oz + s[2], s[3]); };
    setTimeout(tp, 60); setTimeout(tp, 1600); setTimeout(() => { relevel(); tp(); hud(s[4]); }, 4200); }; }
  function wireSpots() { (function reg() { if (!W3D.spots) return setTimeout(reg, 200);
    for (const k of ['spacex', 'starship-catch', 'gemini-xii', 'frontier-tech', 'musk-display']) W3D.spots[k] = go(k);
    W3D.spots['frontier-space'] = go('frontier-tech'); W3D.spots['elon-musk'] = go('musk-display'); W3D.spots['spacex-wing'] = go('musk-display'); })(); }
  function menus() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => {
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); inbox.appendChild(b); }
      const id = 'jfv-ft-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
        const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.9); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); bar.appendChild(p); } });
  }
  function arrive() {
    const sp = ALIASES[(QS.get('spot') || '').toLowerCase()]; if (!sp) return;
    const t = n => { if (n > 600) return; const ok = window.W3D_READY && W3D.root && !(W3D.arrival && W3D.arrival.active) && !(window.FP_ROOMS && FP_ROOMS.busy);
      if (!ok) return setTimeout(() => t(n + 1), 300); build(); setTimeout(() => W3D.spots[sp] && W3D.spots[sp](), 900); };
    t(0);
  }
  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    wireSpots(); arrive(); loop();
    const iv2 = setInterval(() => { if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv2), 180000);
  })();
  window.FP_JURVSPACE = {built: () => !!site, tower: {x: TX, z: TZ}, pavilion: {x: PX, z: PZ}, gt: () => GT, gp: () => GP, data: () => DATA, rebuildBoards: () => makeBoards(THREE),
    sharpenAll: () => BOARDS.forEach(sharpen), stats: () => Object.assign({}, stats, {boards: BOARDS.length, hi: BOARDS.filter(b => b.hi).length, visible: vis}), spots: MENU.map(m => m[0]).concat(['frontier-space', 'elon-musk', 'spacex-wing'])};
})();
