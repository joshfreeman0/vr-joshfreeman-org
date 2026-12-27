/* Raynham Help Chat & Talk (v1, Nov 30 2026; the owner: "add a chatbot help for typing questions in Raynham pond for visitors and for myself
   when on the computer and phone / also a talk one when on vr / and also text and talk for all including ipad / and other smart phones").
   One assistant for every device:
   - Desktop, iPad, iPhone, Android: "Ask" pill (top-left, safe-area aware) opens a chat drawer (right panel on wide screens, bottom sheet on
     phones; follows the on-screen keyboard via visualViewport). Typing never moves the camera: while focus is in the drawer every key event is
     stopped at window capture (W/A/S/D, F, G, H, Q/E, Space, Shift...). Quick-ask chips, a mic button in the drawer and on the pill.
   - Meta Quest (immersive WebXR): VR menu > People > "Talk to Guide (voice)" records a question, and a floating card in front of you shows
     what you said and the guide's answer (also spoken), with "Ask again" / "Close" buttons for the laser.
   Answers: a built-in public knowledge base (controls + public places, with "Go there" buttons) answers instantly; anything else goes to the
   existing companion Worker (/chat as the public guide Aurelia, same visitor session + Turnstile as the companion). Voice: SpeechRecognition where it works, else 16 kHz WAV to the Worker (/chat audio); replies spoken via the Worker /tts with a
   speechSynthesis fallback. Privacy: visitors never get the owner's home, road, address, family or passphrases (local filter + Worker rules).
   window.FP_HELP = {open, close, toggle, ask, talk, vrTalk, answerLocal}. ?help=0 turns it off. */
(function () {
  'use strict';
  if (window.FP_HELP) return;
  const QS = new URLSearchParams(location.search); if (QS.get('help') === '0') return;
  const PROXY = 'https://fp-companion.tesseractprogram.workers.dev/chat', BASE = PROXY.replace(/\/chat$/, ''), GUIDE = 'rafael', GNAME = 'Aurelia';
  const UA = navigator.userAgent || '';
  const IS_QUEST = /OculusBrowser|Quest|Pico/i.test(UA);
  const IS_IPAD = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const IS_PHONE = /iPhone|iPod|Android.*Mobile|Mobile.*Android|Windows Phone|BlackBerry|Opera Mini/i.test(UA);
  const TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const FINE = !!(window.matchMedia && window.matchMedia('(any-pointer: fine)').matches);
  const device = () => IS_QUEST ? 'quest' : IS_IPAD ? 'ipad' : IS_PHONE ? 'phone' : (TOUCH && !FINE) ? 'tablet' : 'desktop';
  const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, lsSet = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const ssGet = k => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, ssSet = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const scene = () => document.querySelector('a-scene');
  const inXR = () => { const s = scene(); return !!(s && (s.is('vr-mode') || s.is('ar-mode') || (s.renderer && s.renderer.xr && s.renderer.xr.isPresenting))); };
  const isOwner = () => false;   // Dec 6 2026: no owner mode on the public site (private content moved off vr.joshfreeman.org/raynham)
  const flyKey = () => window.FPDC ? 'G' : 'F';

  /* ---------------- public knowledge base (no private places, people or addresses) ---------------- */
  const CTRL = {
    desktop: () => 'On a computer: click anything to go there, drag the mouse to look, W A S D or the arrow keys to walk (hold W to speed up), Q / E to turn. Fly: press ' + flyKey() + ' (or the Fly button), then Space goes up and Shift goes down. H jumps to the pond view.',
    touch: () => 'On a phone or iPad: tap anything to go there, drag anywhere to look around, and use the round joystick at the bottom-left to walk. Tap Fly (bottom-right) to fly; Up and Down buttons appear while flying. The Go to menu at the bottom takes you straight to any place.',
    quest: () => 'On Meta Quest: left stick moves, right stick turns, point the right controller and pull the trigger to go anywhere. A or X (or the Fly button in the menu) turns flying on; push the stick forward to climb where you look. Press the left stick or Y to open the menu.'
  };
  const ctlFor = d => d === 'quest' ? CTRL.quest() : (d === 'desktop' ? CTRL.desktop() : CTRL.touch());
  const KB = [
    {id: 'move', k: ['move', 'walk', 'controls', 'control', 'navigate', 'get around', 'how do i go', 'keys', 'keyboard', 'joystick', 'wasd', 'look around', 'turn'], a: () => ctlFor(device()) + (device() === 'desktop' ? '' : ' (On a computer: W A S D to walk, mouse drag to look, ' + flyKey() + ' to fly.)')},
    {id: 'fly', k: ['fly', 'flying', 'up and down', 'go up', 'go down', 'float', 'altitude', 'higher', 'lower', 'hover'], a: () => device() === 'quest' ? 'Press A or X (or Fly in the menu) to fly. Push the left stick forward to move where you look, so look up to climb and down to descend. Press A or X again to land.' : device() === 'desktop' ? 'Press ' + flyKey() + ' (or click Fly in the controls panel or Settings) to fly. Space goes up, Shift goes down, W A S D moves. Press ' + flyKey() + ' again to land.' : 'Tap the Fly button at the bottom-right. Up and Down buttons appear while you fly; the joystick moves you. Tap Fly again to land.'},
    {id: 'quest', k: ['quest controls', 'quest', 'meta', 'headset', 'oculus', 'vr controls', 'controller', 'in vr', 'virtual reality', 'trigger'], a: () => CTRL.quest() + ' To talk to me in VR, open the menu, go to People and choose Talk to Guide.'},
    {id: 'touch', k: ['phone controls', 'ipad controls', 'phone', 'iphone', 'android', 'ipad', 'tablet', 'mobile', 'touch', 'smartphone'], a: () => CTRL.touch() + ' Tap Ask (top-left) any time to type or talk to me.'},
    {id: 'teleport', k: ['teleport', 'jump to', 'click to go', 'point and go', 'travel', 'go to menu', 'menu'], a: () => 'Open the Go to menu (bottom of the screen; in VR press Y or the left stick) and pick any place. You can also ' + (device() === 'quest' ? 'point and pull the trigger' : device() === 'desktop' ? 'click' : 'tap') + ' anything you see to go there. Ask me "where is ..." and I will give you a Go there button.'},
    {id: 'enter-vr', k: ['enter vr', 'vr mode', 'immersive', 'start vr', 'exit vr', 'leave vr', 'add to quest', 'quest home'], a: () => 'On a Quest, open vr.joshfreeman.org/raynham in the Quest Browser and press the VR goggles button (bottom-right) to step in. "Add to Quest home" (top-right) pins it to your Quest library. Press the Meta button to leave VR.'},
    {id: 'speed', k: ['speed', 'faster', 'slower', 'too fast', 'too slow'], a: () => 'Settings > Speed cycles Very slow, Slow, Medium and Fast. On a computer, holding W also speeds you up the longer you hold it.'},
    {id: 'talk', k: ['talk to you', 'voice', 'microphone', 'mic', 'speak', 'hear you', 'talk to the guide', 'talk to guide', 'aurelia', 'guide'], a: () => 'Type in this box or tap the microphone and ask out loud; I answer in writing and speak the answer. In a Quest headset open the menu, People > Talk to Guide. My guide self, ' + GNAME + ', waits on the bank terrace; the Guide button calls her to walk with you.'},
    {id: 'friends', k: ['friend', 'friends', 'multiplayer', 'other people', 'invite', 'visitors online', 'voice chat'], a: () => 'Multiplayer and visitor voice chat were taken out so Raynham loads faster. The People tab still has your account and the guide.'},
    {id: 'read', k: ['read', 'papers', 'documents', 'dia', 'tesseract', 'ledger', 'book'], a: () => 'The Read tab opens the DIA Papers reader, the Tesseract Program reader and the Bank Ledger, in 2D or in VR.', go: [['Tesseract room', {text: 'Tesseract room'}]]},
    {id: 'pond', k: ["what's around", 'whats around', 'around the pond', 'what is here', 'what can i see', 'what can i do', 'things to do', 'tour', 'overview', 'what is Raynham pond', 'about Raynham pond', 'places to go', 'what places'], a: () => 'Raynham is a restored pond in New England. Around it: the round Round temple with the Atrium house, the Palais de l\'Étang du Roi with its gardens and church, the Greenhouse and Pond Dock, a houseboat, the Pharos lighthouse, the Egyptian-style bank compound on the terrace, a pyramid park, and a launch pad with a rocket to Mars. Ask me about any of them.', go: [['Pond view', {w: 'home'}], ['Round temple', {w: 'vesta'}], ['Greenhouse', {w: 'greenhouse'}]]},
    {id: 'vesta', k: ['vesta', 'temple', 'round temple'], a: () => 'The Round temple is the round columned temple at the centre of Raynham. The Atrium house (the atrium) is beside it.', go: [['Round temple', {w: 'vesta'}], ['Atrium house', {w: 'atrium'}]]},
    {id: 'vestals', k: ['vestals', 'house of the vestals', 'atrium'], a: () => 'The Atrium house is the atrium house next to the Round temple.', go: [['Atrium house', {w: 'atrium'}]]},
    {id: 'palais', k: ['palace', 'palais', 'chateau du roi', 'etang du roi', 'étang du roi', 'king'], a: () => 'The Palais de l\'Étang du Roi is the French-style palace by the pond, with formal gardens, a church and café, a menagerie and its own spots list in Go to > Raynham > Palais.', go: [['Palais', {w: 'palais'}], ['Forecourt', {w: 'palais-forecourt'}]]},
    {id: 'church', k: ['church', 'chapel', 'eglise', 'église', 'cathedral'], a: () => 'The palace church and café sit in the Palais grounds by the pond. Other churches are in Earth places as they are added.', go: [['Palais', {w: 'palais'}], ['Église café', {w: 'church-cafeteria'}]], dyn: 1},
    {id: 'greenhouse', k: ['greenhouse', 'glasshouse', 'plants'], a: () => 'The Greenhouse is a glass house by the pond shore, next to the Pond Dock.', go: [['Greenhouse', {w: 'greenhouse'}], ['Pond Dock', {w: 'pond-dock'}]]},
    {id: 'dock', k: ['dock', 'pier', 'boat', 'boats', 'canoe', 'houseboat'], a: () => 'The Pond Dock is on the shore by the Greenhouse; the houseboat is moored on the pond (you can sleep aboard).', go: [['Pond Dock', {w: 'pond-dock'}], ['Houseboat', {w: 'houseboat'}]]},
    {id: 'lighthouse', k: ['lighthouse', 'pharos', 'light house'], a: () => 'The Pharos is the tall lighthouse on the pond (Go to > Raynham > Pharos top); there is also a Raynham lighthouse in Earth places.', go: [['Pharos top', {id: 'pharosbtn', w: 'pharos'}], ['Raynham lighthouse', {w: 'raynham-lighthouse'}]]},
    {id: 'bank', k: ['bank', 'egyptian', 'compound', 'vault', 'banking hall', 'terrace', 'sphinx', 'conservatory', 'ufo room', 'propulsion', 'wampum'], a: () => 'The Egyptian-style bank compound stands on the terrace above the pond: the terrace pavilion, the banking hall, the vault below (take the lift), the Wampum World showcase, the conservatory, the propulsion hall and the UFO room.', go: [['Bank terrace', {w: 'terrace'}], ['Banking hall', {w: 'hall'}], ['Bank vault', {w: 'vault'}]]},
    {id: 'pyramid', k: ['pyramid'], a: () => 'The pyramid park sits at Route 24 and I-495.', go: [['Pyramid park', {w: 'pyramid'}]]},
    {id: 'tennis', k: ['tennis', 'court tennis', 'real tennis', 'charleston', 'newport', 'racquet'], a: () => 'There are three court tennis rooms: Charleston, Newport and Boston. Find them in Go to > Rooms.', go: [['Charleston', {id: 'ctlink-charleston', text: 'Charleston'}], ['Newport', {id: 'ctlink-newport', text: 'Newport'}], ['Boston court', {id: 'ctlink-boston', text: 'Boston court'}]]},
    {id: 'rooms', k: ['rooms', 'room', 'ballroom', 'new zealand', 'australia', 'samoa', 'hawaii', 'royal'], a: () => 'Go to > Rooms has the ballroom, the court tennis rooms and world rooms for New Zealand, Australia, Samoa, Hawaii and the Royal Family. "Leave room" brings you back.', go: [['New Zealand', {text: 'New Zealand'}], ['Hawaii', {text: 'Hawaii'}]]},
    {id: 'library', k: ['library', 'taunton', 'carnegie', 'books', 'roof terrace'], a: () => 'The Taunton Public Library stands at its real spot on Pleasant Street in Taunton: the restored 1904 Carnegie building and its full classical limestone wing, walkable from the basement hall to the roof terrace, with a lift to every floor.', go: [['Front entrance', {w: 'taunton-library'}], ['Reading room', {w: 'taunton-library-reading'}], ['Roof terrace', {w: 'taunton-library-roof'}]]},
    {id: 'walker', k: ['walker', 'memorial'], a: () => 'Walker Memorial is in Earth places (Boston).', go: [['Walker Memorial', {w: 'walker'}]]},
    {id: 'raynham', k: ['raynham', 'town hall', 'dunkin', 'police', 'fire station'], a: () => 'Raynham Center and nearby spots (Dunkin\', the Raynham lighthouse) are in Go to > Earth places.', go: [['Raynham Center', {w: 'raynham'}], ["Dunkin'", {w: 'dunkin'}]], dyn: 1},
    {id: 'earth', k: ['earth places', 'boston', 'london', 'versailles', 'bridgewater', 'alden', 'davol', 'fenway', 'city', 'cities'], a: () => 'Earth places has Raynham Center, the Taunton Library, Walker Memorial, the Corporate Base in Bridgewater, Alden Square, Davol Park, Versailles (with the Hall of Mirrors), Boston & area (Faneuil Hall, Fenway Park, TD Garden, MIT, Harvard, Plymouth and more) and London (St Paul\'s, Tower Bridge, Big Ben).', go: [['Versailles', {w: 'versailles'}], ['Corporate Base', {w: 'bridgewater'}]], dyn: 1},
    {id: 'mars', k: ['mars', 'rocket', 'launch', 'space', 'red planet', 'mars colony', 'colony', 'dance pavilion'], a: () => 'Take the rocket to Mars from the launch pad in Bridgewater (Go to > Space > Launch pad), or visit Mars Colony. The rocket yard is next to the pad.', go: [['Launch pad', {w: 'launchpad'}], ['Mars Colony', {id: 'marsgo', text: 'Mars Colony'}], ['Rocket yard', {w: 'rockets'}]]},
    {id: 'star', k: ['star fleet', 'starfleet', 'saucer', 'ufo', 'flying saucer'], a: () => 'The Department of the Star Fleet base and the flying saucer are in Go to > Space; the saucer can fly you to other cities.', go: [['Star Fleet base', {w: 'starfleet'}], ['Flying saucer', {w: 'saucer'}]]},
    {id: 'exhibits', k: ['exhibit', 'exhibits', 'founders', 'hangar', 'drone', 'tesla', 'spacex', 'museum'], a: () => 'Exhibits has Founders Hall, the Drone Hangar with labs (H18, Tesla, SpaceX).', go: [['Founders Hall', {w: 'founders'}], ['Drone Hangar', {w: 'hangar'}]]},
    {id: 'zoo', k: ['zoo', 'animals', 'menagerie', 'deer', 'horse'], a: () => 'Animals roam the grounds, and the Palais menagerie (the zoo) is in the palace gardens.', go: [['Palais', {w: 'palais'}]]},
    {id: 'home', k: ['home', 'start', 'back to the start', 'lost', 'stuck', 'reset'], a: () => 'Lost or stuck? Press H (computer) or pick Go to > Raynham > Pond view to come back. Settings > Reload refreshes the world.', go: [['Pond view', {w: 'home'}]]},
    {id: 'lag', k: ['lag', 'slow graphics', 'laggy', 'performance', 'frame rate', 'choppy'], a: () => 'If it feels slow, try Settings > Reload, close other tabs, and on Quest keep the Quest Browser up to date. Far-away buildings load in as you get closer.'},
    {id: 'dc', k: ['washington dc', 'washington d c', 'washington', 'dc', 'd c ', 'district of columbia', 'ten miles square', 'ten mile square', '10 miles square', 'boundary stone', 'boundary stones', 'banneker', 'ellicott', 'jones point', 'retrocession', 'us capitol', 'capitol building', 'white house', 'washington monument', 'lincoln memorial', 'jefferson memorial', 'national mall', 'smithsonian', 'library of congress', 'supreme court', 'pentagon', 'arlington cemetery', 'arlington house', 'memorial bridge', 'old town alexandria', 'union station', 'train to dc', 'train to washington', 'northeast regional', 'amtrak'], a: () => 'Washington, D.C. is built as the original 1791 District of Columbia: the whole ten-mile square turned like a diamond, with Arlington and Alexandria on the Virginia side (Congress gave that part back to Virginia in 1846). A gold line and light pillars mark the boundary and all 40 boundary stones, starting at Jones Point, where a museum plaque tells how Andrew Ellicott and the astronomer Benjamin Banneker surveyed it in 1791. Visit the Capitol, the White House, the Washington Monument, the Lincoln and Jefferson Memorials, the National Mall and the Smithsonian, the Library of Congress, the Supreme Court, the Pentagon, Arlington Cemetery and Memorial Bridge, Old Town Alexandria and Union Station. A Northeast Regional train runs from Fall River Depot to Union Station, and back.', go: [['Washington DC (the Mall)', {w: 'dc'}], ['Union Station', {w: 'dc-union-station'}], ['Train from Fall River', {w: 'train-to-dc'}], ['The 1791 square from the air', {w: 'dc-aerial'}]]}
  ];
  const PRIV_Q = /\b(address|where (?:does|do|did) (?:j[o]sh|the owner|he) (?:live|stay|sleep)|(?:j[o]sh|owner)'?s (?:house|home|address|street|road|family|wife|wives|kids|children|son|daughter|girlfriend|partner|cottage)|his (?:house|home|address|wife|wives|kids|children|family|girlfriend)|wi(?:fe|ves)|girlfriends?|family compound|passphrase|password|pass ?code|owner code|secret code)\b/i;
  const PRIV_A = 'I keep personal details private, including anyone\'s home, address or family, and passphrases. I\'m happy to show you any of the public places instead.';
  const PRIV_R = /(\b\d{1,5}\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+(?:St|Street|Rd|Road|Ave|Avenue|Ln|Lane|Dr|Drive|Way|Ct|Court|Pl|Place)\b)/;
  const SAFE_ADDR = /Pleasant St(?:reet)?/i;   // public places that have a real street address (Taunton Public Library)

  const norm = s => ' ' + String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9éèàç' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  function menuFind(q) {   // live menu labels (covers places other tasks add later)
    const n = norm(q), out = [], stop = /^(go to|the|and|of|people|read|settings|hide|show menu|back|leave room|reload world)$/i, priv = /j[o]sh|residence|guest apartment|owner|account|build:|unlock|front page|show my design|reload/i;
    document.querySelectorAll('#ui button').forEach(b => { const t = (b.textContent || '').trim(); if (!t || t.length > 60 || stop.test(t) || priv.test(t) || b.classList.contains('tab')) return;
      const words = norm(t).trim().split(' ').filter(w => w.length > 3 && !/^(the|park|room|view|with|from|labs|base|area|spot|spots|main)$/.test(w));
      const hit = words.filter(w => n.indexOf(' ' + w) >= 0).length; if (hit && (hit >= 2 || hit === words.length)) out.push([hit / Math.max(1, words.length) + hit, t, b]); });
    out.sort((a, b) => b[0] - a[0]); const seen = {}; return out.filter(o => { if (seen[o[1]]) return false; seen[o[1]] = 1; return true; }).slice(0, 3).map(o => [o[1].replace(/\s*\(.*$/, ''), {text: o[1], w: (o[2].dataset && o[2].dataset.w) || undefined, id: o[2].id || undefined}]);
  }
  function answerLocal(q) {
    const n = norm(q); if (!n.trim()) return null;
    if (!isOwner() && PRIV_Q.test(q)) return {text: PRIV_A, priv: 1, score: 9};
    let best = null;
    for (const e of KB) { let s = 0; for (const k of e.k) if (n.indexOf(' ' + k) >= 0) s += (k.indexOf(' ') > 0 ? 2 : 1) + k.length / 40; if (s && (!best || s > best.s)) best = {e, s}; }
    const where = /\b(where|go to|take me|how do i get|find|show me|bring me|visit)\b/.test(n);
    let go = best && best.e.go ? best.e.go.slice() : [];
    if (where || !best || (best.e.dyn)) { const m = menuFind(q); if (m.length) { const lbl = new Set(go.map(g => g[0].toLowerCase())), ws = new Set(go.map(g => g[1].w).concat(go.map(g => g[1].id)).filter(Boolean));
      const extra = m.filter(g => !lbl.has(g[0].toLowerCase()) && !(g[1].w && ws.has(g[1].w)) && !(g[1].id && ws.has(g[1].id))); go = (best && best.e.dyn ? extra.concat(go) : go.concat(extra)).slice(0, 4);
      if (!best) return {text: 'Here\'s where to find that:', go, score: 1}; } }
    if (!best) return null;
    return {text: best.e.a(), go, score: best.s, id: best.e.id};
  }
  const strongLocal = r => r && (r.priv || r.score >= 2.5 || /^(fly|move|quest|touch|speed|teleport|enter-vr|home|tennis|library|mars|planet|vesta|vestals|greenhouse|dock|lighthouse|bank|pyramid|walker|lag|pond|dc)$/.test(r.id || ''));
  function facts(q, loc) {   // <= 600 chars for the Worker's worldDesc
    let s = 'Help mode: answer in 1-3 short sentences, practical, public info only. Device: ' + device() + '. ';
    const add = t => { if (t && s.length + t.length < 598) s += t + ' '; };
    if (loc && loc.text && !loc.priv) add(loc.text);
    add(ctlFor(device()));
    add('Places: Round temple, Atrium house, Palais and gardens, Greenhouse, Pond Dock, Pharos lighthouse, bank compound, court tennis rooms, Taunton Library, launch pad to Mars.');
    return s.slice(0, 600);
  }

  /* ---------------- Worker (shared visitor session with the companion) ---------------- */
  const GS_SITEKEY = '0x4AAAAAAGX4cqcKuDeO1b9J', GS_K = 'fpc.gsess', GS_INV = 'fpc.invite';
  const gsSession = () => { try { const o = JSON.parse(lsGet(GS_K) || 'null'); return o && o.tok && o.exp > Date.now() + 60000 ? o.tok : ''; } catch (e) { return ''; } };
  function turnstile() {
    return new Promise((resolve, reject) => {
      const go = () => { const box = document.createElement('div'); box.className = 'fph-ts';
        box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10050;background:rgba(8,10,16,.94);color:#fff;font:16px system-ui,sans-serif;padding:16px;border-radius:12px;text-align:center;display:none';
        box.innerHTML = '<div style="margin-bottom:8px">Quick check that you are a person</div><div class="w"></div>'; document.body.appendChild(box);
        let done = false, wid = null; const end = (f, v) => { if (done) return; done = true; clearTimeout(to); setTimeout(() => { try { window.turnstile.remove(wid); } catch (e) {} box.remove(); }, 50); f(v); };
        const to = setTimeout(() => end(reject, new Error('turnstile timeout')), 20000);
        try { wid = window.turnstile.render(box.querySelector('.w'), {sitekey: GS_SITEKEY, appearance: 'interaction-only', retry: 'never', 'refresh-expired': 'never', callback: t => end(resolve, t), 'error-callback': () => { setTimeout(() => end(reject, new Error('turnstile error')), 0); return true; }, 'before-interactive-callback': () => { box.style.display = 'block'; }}); } catch (e) { end(reject, e); } };
      if (window.turnstile) return go();
      const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = go; s.onerror = () => reject(new Error('turnstile load')); document.head.appendChild(s);
    });
  }
  let gsBusy = null;
  function gsStart() {
    if (gsBusy) return gsBusy;
    const once = async t => { const inv = lsGet(GS_INV);
      const r = await fetch(BASE + '/guest/session', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({turnstile: t, invite: inv || undefined})}).catch(() => null);
      const d = r ? await r.json().catch(() => ({})) : {};
      if (r && r.ok && d.session) { lsSet(GS_K, JSON.stringify({tok: d.session, exp: d.exp || Date.now() + 3600000})); return 'ok'; }
      return d.error === 'turnstile' ? 'ts' : 'no'; };
    gsBusy = (async () => { if (gsSession()) return true; let k = await once('');   // the Worker only asks for Turnstile when it enforces it
      if (k === 'ts') { let t = ''; try { t = await turnstile(); } catch (e) { t = ''; } if (t) k = await once(t); }
      return k === 'ok'; })().finally(() => { gsBusy = null; });
    return gsBusy;
  }
  function hdrs() { const h = {'Content-Type': 'application/json'}; const t = gsSession(); if (t) h['X-FP-Guest'] = t; return h; }
  async function callWorker(body, retried) {
    let r = null, d = {};
    try { r = await fetch(PROXY, {method: 'POST', headers: hdrs(), body: JSON.stringify(body)}); d = await r.json().catch(() => ({})); } catch (e) { return {error: 'network'}; }
    if (r.status === 401 && d.error === 'guest-session' && !retried) { if (await gsStart()) return callWorker(body, true); return {error: 'session'}; }
    d.status = r.status; return d;
  }

  /* ---------------- conversation ---------------- */
  const H_KEY = 'fphelp.hist';
  let hist = ssGet(H_KEY) || [];   // [{r:'u'|'a', t, go?}]
  const saveHist = () => ssSet(H_KEY, hist.slice(-40));
  let speakOn = lsGet('fphelp.speak') !== '0', busy = false;
  async function ask(text, o) {
    o = o || {}; text = String(text || '').trim(); if (!text && !o.audio) return null;
    if (busy) return null; busy = true;
    try {
      if (text) push('u', text);
      const loc = text ? answerLocal(text) : null;
      let out = null;
      if (loc && strongLocal(loc)) out = {text: loc.text, go: loc.go, src: 'local'};
      else {
        thinking(true);
        const msgs = hist.filter(m => m.r === 'u' || m.r === 'a').slice(-8).map(m => ({role: m.r === 'u' ? 'user' : 'assistant', content: String(m.t).slice(0, 700)}));
        const body = {characterId: GUIDE, messages: o.audio ? msgs : msgs, world: 'earth', worldDesc: facts(text, loc), playerName: ''};
        if (o.audio) body.audio = o.audio;
        const d = await callWorker(body);
        thinking(false);
        if (d.heard) { push('u', d.heard); o.heard = d.heard; }
        let rep = String(d.reply || '').trim();
        if (rep && !isOwner() && PRIV_R.test(rep) && !SAFE_ADDR.test(rep)) rep = PRIV_A;
        if (o.audio && !d.heard) { out = {text: d.error === 'no speech' ? 'I didn\'t catch that. Try again, or type your question.' : 'I couldn\'t hear that clearly. Try again, or type your question.', src: 'err'}; }
        else if (d.heard && strongLocal(answerLocal(d.heard))) { const l3 = answerLocal(d.heard); out = {text: l3.text, go: l3.go, src: 'local'}; }
        else if (rep) { const l2 = d.heard ? answerLocal(d.heard) : loc; out = {text: rep, go: (l2 && l2.go) || [], src: d.limited || d.resting ? 'limit' : 'ai'};
          if ((d.limited || d.resting) && l2 && l2.text) out = {text: l2.text, go: l2.go, src: 'local'}; }
        else if (loc) out = {text: loc.text, go: loc.go, src: 'local'};
        else if (d.error === 'network' || d.error === 'session' || (d.status && d.status >= 400)) { const ov = KB.find(e => e.id === 'pond'); out = {text: 'I can\'t reach my full answers right now, but here\'s a good start: ' + ov.a(), go: ov.go, src: 'fallback'}; }
        else out = {text: 'I\'m not sure about that one. Try the Go to menu, or ask me about controls, flying, or a place like the Round temple, the Taunton Library or the Mars rocket.', go: [['Pond view', {w: 'home'}]], src: 'fallback'};
      }
      push('a', out.text, out.go);
      if (o.voice || speakOn && o.speak) speak(out.text);
      vrShow(o.heard || text, out.text);
      return out;
    } finally { busy = false; thinking(false); }
  }
  function push(r, t, go) { hist.push({r, t, go: go && go.length ? go : undefined}); saveHist(); render(); }

  /* ---------------- "Go there" ---------------- */
  function goTo(spec) {
    const ui = document.getElementById('ui'); let b = null;
    if (spec.id) b = document.getElementById(spec.id);
    if (!b && spec.w) b = document.querySelector('#ui button[data-w="' + spec.w + '"]');
    if (!b && spec.text) { const t = spec.text.toLowerCase(); b = [...document.querySelectorAll('#ui button')].find(x => (x.textContent || '').trim().toLowerCase() === t) || [...document.querySelectorAll('#ui button')].find(x => (x.textContent || '').toLowerCase().indexOf(t) >= 0 && !x.classList.contains('tab')); }
    if (b && b.tagName !== 'A-PLANE') { b.click(); }
    else if (b && b.emit) b.emit('click');
    else if (spec.w && typeof window.goWorld === 'function' && window.W3D && W3D.spots && W3D.spots[spec.w]) window.goWorld(spec.w);
    else { hud('That place is still loading - try the Go to menu'); return false; }
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    if (window.innerWidth < 700) close();
    return true;
  }
  function hud(m) { try { window.JFVR && JFVR.hud && JFVR.hud(m); } catch (e) {} }

  /* ---------------- speech out ---------------- */
  let player = null, unlocked = false;
  function unlockAudio() { if (unlocked) return; unlocked = true;
    try { player = player || new Audio(); player.playsInline = true; player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; const p = player.play(); p && p.catch && p.catch(() => {}); } catch (e) {}
    try { const ss = window.speechSynthesis; if (ss) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; ss.speak(u); ss.getVoices(); } } catch (e) {} }
  function stopSpeak() { try { player && player.pause(); } catch (e) {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }
  async function speak(text) {
    text = String(text || '').replace(/[*_#`]/g, ' ').slice(0, 480); if (!text) return; stopSpeak();
    try { const r = await fetch(BASE + '/tts', {method: 'POST', headers: hdrs(), body: JSON.stringify({characterId: GUIDE, text, gender: 'female'})});
      if (r.ok && /audio/.test(r.headers.get('content-type') || '')) { const b = await r.blob(); player = player || new Audio(); player.playsInline = true; player.src = URL.createObjectURL(b); await player.play(); return; } } catch (e) {}
    try { const ss = window.speechSynthesis; if (!ss) return; const u = new SpeechSynthesisUtterance(text); const vs = ss.getVoices() || [];
      const v = vs.find(x => /Samantha|Google US English|Aria|Jenny|Zira|female/i.test(x.name) && /^en/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)); if (v) u.voice = v; u.lang = (v && v.lang) || 'en-US'; u.rate = 1; u.pitch = 1.05; ss.speak(u); } catch (e) {}
  }

  /* ---------------- speech in ---------------- */
  let rec = null; const DBG = []; const dbg = m => { DBG.push(Math.round(performance.now()) + ' ' + m); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let srBroken = IS_QUEST || /Firefox/i.test(UA);
  function listening(on, msg) { setMic(on); if (on) status(msg || 'Listening... ask your question'); else status(''); vrStatus(on ? 'Listening... ask your question, then pause.' : ''); }
  function talk() {
    unlockAudio(); stopSpeak();
    if (rec) { rec.stop(); return; }
    if (SR && !srBroken && !inXR()) return talkSR();
    return talkWav();
  }
  function talkSR() {
    let r; try { r = new SR(); } catch (e) { srBroken = true; return talkWav(); }
    r.lang = 'en-US'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let fin = '', got = false; const inp = E.inp;
    rec = {stop: () => { try { r.stop(); } catch (e) {} }};
    r.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) { s += ev.results[i][0].transcript; if (ev.results[i].isFinal) fin = s; } got = true; if (inp) inp.value = s; };
    r.onerror = ev => { rec = null; listening(false); if (/not-allowed|service-not-allowed|network|audio-capture|language-not-supported/.test(ev.error)) { srBroken = true; if (ev.error !== 'not-allowed') talkWav(); else status('Microphone is blocked. Allow it in the browser settings, or type your question.'); } };
    r.onend = () => { const was = rec; rec = null; listening(false); const t = (fin || (inp && inp.value) || '').trim(); if (inp) inp.value = ''; if (t) ask(t, {voice: true}); else if (was && !got) status('I didn\'t catch that. Tap the mic and try again.'); };
    try { r.start(); listening(true); } catch (e) { rec = null; srBroken = true; talkWav(); }
  }
  async function talkWav() {
    const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC(); const rp = ac.resume ? ac.resume().catch(() => {}) : null;   // created inside the tap/trigger gesture
    rec = {stop: () => {}}; let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); } catch (e) { rec = null; try { ac.close(); } catch (e2) {} status('I can\'t use the microphone here. Allow it, or type your question.'); vrStatus('Microphone not available. Allow it in the browser and try again.'); return; }
    dbg('gum ok'); await Promise.race([rp, new Promise(r => setTimeout(r, 800))]); dbg('ac ' + ac.state);
    if (ac.state === 'suspended') { st.getTracks().forEach(t => t.stop()); try { ac.close(); } catch (e) {} rec = null; status('Tap the microphone once more to start listening.'); vrStatus('Press Ask again to start listening.'); return; }
    const src = ac.createMediaStreamSource(st), pr = ac.createScriptProcessor(4096, 1, 1), bufs = []; let spoke = false, quiet = 0, t0 = performance.now(), done = false;
    const finish = send => { if (done) return; done = true; try { pr.disconnect(); src.disconnect(); } catch (e) {} st.getTracks().forEach(t => t.stop()); try { ac.close(); } catch (e) {} rec = null; listening(false);
      if (!send || !spoke) { status(spoke ? '' : 'I didn\'t hear anything. Tap the mic and try again.'); vrStatus(spoke ? '' : 'I didn\'t hear anything. Press Ask again and talk.'); return; }
      dbg('send ' + bufs.length); const b64 = wav16k(bufs, ac.sampleRate); status('Thinking...'); vrStatus('Thinking...'); ask('', {audio: b64, voice: true}).then(() => status('')); };
    pr.onaudioprocess = ev => { const d = ev.inputBuffer.getChannelData(0); bufs.push(new Float32Array(d)); let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * d[i]; const rms = Math.sqrt(s / (d.length / 4));
      const dt = d.length / ac.sampleRate; if (rms > 0.025) { spoke = true; quiet = 0; } else if (spoke) quiet += dt;
      const el = (performance.now() - t0) / 1000; if ((spoke && quiet > 1.3) || el > 12 || (!spoke && el > 7)) finish(true); };
    src.connect(pr); pr.connect(ac.destination); dbg('rec start');
    rec = {stop: () => finish(true)}; listening(true, 'Listening... ask your question (tap the mic again to send)');
  }
  function wav16k(bufs, rate) {
    let n = 0; for (const b of bufs) n += b.length; const all = new Float32Array(n); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
    const ratio = rate / 16000, m = Math.floor(n / ratio), pcm = new Int16Array(m); for (let i = 0; i < m; i++) { const s = Math.max(-1, Math.min(1, all[Math.floor(i * ratio)])); pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff; }
    const buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf), W = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    new Int16Array(buf, 44).set(pcm); let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(bin);
  }

  /* ---------------- 2D UI ---------------- */
  const E = {};
  const CSS = `
#fph-pill{position:fixed;z-index:31;left:calc(env(safe-area-inset-left,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;gap:0;border-radius:20px;overflow:hidden;border:1px solid #c9a24a;box-shadow:0 2px 10px rgba(0,0,0,.4);font:600 14px/1 system-ui,-apple-system,Segoe UI,sans-serif}
#fph-pill button{border:0;margin:0;background:rgba(20,30,36,.88);color:#ffe9a8;font:inherit;height:36px;padding:0 13px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#fph-pill button+button{border-left:1px solid rgba(201,162,74,.6);padding:0 11px}
#fph-pill button:hover{background:rgba(40,52,58,.95)}#fph-pill .mic.on{background:#c0392b;color:#fff}
#fph-pill svg,#fph-d svg{width:16px;height:16px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
body.fph-open #fph-pill{display:none}
#fph-d{position:fixed;z-index:1001;display:none;flex-direction:column;background:rgba(14,20,26,.96);color:#f4ead2;border:1px solid #c9a24a;box-shadow:0 8px 30px rgba(0,0,0,.55);font:15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-sizing:border-box}
body.fph-open #fph-d{display:flex}
#fph-d.wide{right:calc(env(safe-area-inset-right,0px) + 12px);top:calc(env(safe-area-inset-top,0px) + 56px);bottom:72px;width:min(400px,46vw);max-height:680px;border-radius:14px}
#fph-d.sheet{left:0;right:0;bottom:0;height:min(70vh,560px);border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);border-bottom:0}
#fph-d .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(201,162,74,.35)}
#fph-d .hd b{flex:1;color:#ffd76a;font-size:15px}#fph-d .hd small{display:block;color:#bfb38f;font-weight:400;font-size:12px}
#fph-d .ib{border:1px solid rgba(201,162,74,.6);background:transparent;color:#ffe9a8;border-radius:8px;min-width:34px;height:32px;font:600 14px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#fph-d .ib.off{opacity:.55}
#fph-d .log{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
#fph-d .m{max-width:86%;padding:8px 11px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}
#fph-d .m.u{align-self:flex-end;background:#c9a24a;color:#1a1408;border-bottom-right-radius:4px}
#fph-d .m.a{align-self:flex-start;background:rgba(255,255,255,.08);border:1px solid rgba(201,162,74,.3);border-bottom-left-radius:4px}
#fph-d .m.a .go{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
#fph-d .go button{border:0;border-radius:14px;background:#ffd700;color:#111;font:600 13px system-ui,sans-serif;padding:6px 10px;cursor:pointer}
#fph-d .m.t{opacity:.75;font-style:italic}
#fph-d .chips{display:flex;gap:6px;overflow-x:auto;padding:6px 12px 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}#fph-d .chips::-webkit-scrollbar{display:none}
#fph-d .chips button{flex:0 0 auto;border:1px solid rgba(201,162,74,.7);background:rgba(201,162,74,.12);color:#ffe9a8;border-radius:16px;padding:6px 11px;font:500 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
#fph-d .st{min-height:18px;padding:2px 14px;color:#9fe3ff;font-size:12px}
#fph-d form{display:flex;gap:6px;padding:6px 10px 10px}
#fph-d input{flex:1;min-width:0;font:16px system-ui,sans-serif;border-radius:10px;border:1px solid #c9a24a;background:rgba(0,0,0,.35);color:#fff;padding:9px 11px;outline:none}
#fph-d input:focus{border-color:#ffd76a;box-shadow:0 0 0 2px rgba(255,215,106,.25)}
#fph-d .mic,#fph-d .snd{border-radius:10px;border:1px solid #c9a24a;font:600 15px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#fph-d .mic{background:rgba(20,30,36,.9);color:#ffe9a8;width:44px}#fph-d .mic.on{background:#c0392b;color:#fff;border-color:#e74c3c}
#fph-d .snd{background:#c9a24a;color:#1a1408;padding:0 14px}
.vrmode #fph-pill,.vrmode #fph-d{display:none!important}`;
  const IC = {chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>', mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'};
  const CHIPS = [['How do I fly?', 'How do I fly?'], ['Where is Taunton Library?', 'Where is the Taunton Library?'], ['Quest controls', 'What are the Quest controls?'], ["What's around the pond?", "What's around the pond?"], ['Phone & iPad', 'How do I move on a phone or iPad?'], ['Court tennis', 'Where are the court tennis rooms?'], ['Mars rocket', 'How do I get to Mars?']];
  function build() {
    if (document.getElementById('fph-d')) return;
    const st = document.createElement('style'); st.id = 'fph-css'; st.textContent = CSS; document.head.appendChild(st);
    const p = document.createElement('div'); p.id = 'fph-pill';
    p.innerHTML = '<button type="button" class="ask" title="Help: type a question to the guide" aria-label="Ask the guide">' + IC.chat + ' Ask</button><button type="button" class="mic" title="Talk: ask the guide out loud" aria-label="Talk to the guide">' + IC.mic + '</button>';
    document.body.appendChild(p);
    const d = document.createElement('div'); d.id = 'fph-d'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Raynham help chat');
    d.innerHTML = '<div class="hd"><b>Raynham Help<small>' + GNAME + ', your guide - type or talk</small></b><button type="button" class="ib spk" title="Speak answers aloud">&#128266;</button><button type="button" class="ib clr" title="Clear the conversation">&#8634;</button><button type="button" class="ib x" title="Close" aria-label="Close">&times;</button></div>' +
      '<div class="log" aria-live="polite"></div><div class="chips"></div><div class="st"></div>' +
      '<form autocomplete="off"><button type="button" class="mic" title="Talk" aria-label="Talk">' + IC.mic + '</button><input class="inp" type="text" enterkeyhint="send" maxlength="400" placeholder="Ask anything about Raynham..." aria-label="Your question"><button type="submit" class="snd">Send</button></form>';
    document.body.appendChild(d);
    Object.assign(E, {pill: p, d, log: d.querySelector('.log'), inp: d.querySelector('.inp'), st: d.querySelector('.st'), chips: d.querySelector('.chips'), mic: d.querySelector('.mic'), pmic: p.querySelector('.mic'), spk: d.querySelector('.spk')});
    CHIPS.forEach(([l, q]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.onclick = () => { unlockAudio(); ask(q, {speak: true}); }; E.chips.appendChild(b); });
    p.querySelector('.ask').onclick = ev => { ev.stopPropagation(); unlockAudio(); open(true); };
    E.pmic.onclick = ev => { ev.stopPropagation(); unlockAudio(); open(false); talk(); };
    E.mic.onclick = ev => { ev.stopPropagation(); talk(); };
    d.querySelector('.x').onclick = () => close();
    d.querySelector('.clr').onclick = () => { hist = []; saveHist(); render(); };
    E.spk.onclick = () => { speakOn = !speakOn; lsSet('fphelp.speak', speakOn ? '1' : '0'); syncSpk(); if (!speakOn) stopSpeak(); };
    d.querySelector('form').addEventListener('submit', ev => { ev.preventDefault(); sendInput(); });
    ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'pointerup', 'mouseup', 'touchend'].forEach(t => { d.addEventListener(t, ev => ev.stopPropagation(), {passive: true}); p.addEventListener(t, ev => ev.stopPropagation(), {passive: true}); });
    // keyboard capture: nothing typed in the drawer reaches the world's key handlers (window/document listeners)
    const inDrawer = t => t && t.nodeType === 1 && (t === d || d.contains(t));
    ['keydown', 'keyup', 'keypress'].forEach(t => window.addEventListener(t, ev => { if (!inDrawer(ev.target)) { if (t === 'keydown' && ev.key === 'Escape' && document.body.classList.contains('fph-open')) close(); return; }
      if (t === 'keydown' && ev.key === 'Escape') { close(); ev.preventDefault(); }
      if (t === 'keydown' && ev.key === 'Enter' && ev.target === E.inp && !ev.isComposing) { ev.preventDefault(); sendInput(); }
      ev.stopImmediatePropagation(); }, true));
    E.inp.addEventListener('focus', () => { releaseKeys(); setTimeout(fit, 50); setTimeout(fit, 350); });
    E.inp.addEventListener('blur', () => setTimeout(fit, 100));
    window.addEventListener('resize', fit); if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    syncSpk(); fit(); render();
    const sc = scene(); if (sc) { sc.addEventListener('enter-vr', () => { close(); p.style.display = 'none'; }); sc.addEventListener('exit-vr', () => { p.style.display = ''; vrHide(); }); }
    if (IS_QUEST && !inXR()) { /* Quest 2D browser window: still show the pill */ }
  }
  function releaseKeys() {   // keys held when focus moved into the box would otherwise stay "down" in wasd-controls
    try { const rig = document.getElementById('rig'); const w = rig && rig.components && rig.components['wasd-controls']; if (w && w.keys) for (const k in w.keys) delete w.keys[k]; } catch (e) {}
    try { ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft'].forEach(c => window.dispatchEvent(new KeyboardEvent('keyup', {code: c, key: c.replace(/^Key/, '').toLowerCase()}))); } catch (e) {}
  }
  function sendInput() { const v = (E.inp.value || '').trim(); if (!v) return; E.inp.value = ''; unlockAudio(); ask(v, {speak: true}); }
  function syncSpk() { if (E.spk) { E.spk.classList.toggle('off', !speakOn); E.spk.title = speakOn ? 'Spoken answers: on (tap to mute)' : 'Spoken answers: off (tap to turn on)'; E.spk.innerHTML = speakOn ? '&#128266;' : '&#128263;'; } }
  function fit() {
    if (!E.d) return; const wide = window.innerWidth >= 700 && window.innerHeight >= 520;
    E.d.classList.toggle('wide', wide); E.d.classList.toggle('sheet', !wide);
    const vv = window.visualViewport;
    if (!wide && vv) { const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); E.d.style.bottom = kb + 'px'; E.d.style.height = Math.round(Math.min(vv.height * (kb > 40 ? 0.94 : 0.7), kb > 40 ? vv.height - 8 : 560)) + 'px'; }
    else { E.d.style.bottom = ''; E.d.style.height = ''; }
    if (E.log) E.log.scrollTop = E.log.scrollHeight;
  }
  function open(focus) { build(); document.body.classList.add('fph-open'); fit(); render(); if (focus && window.innerWidth >= 700) setTimeout(() => { try { E.inp.focus({preventScroll: true}); } catch (e) {} }, 60); }
  function close() { document.body.classList.remove('fph-open'); try { if (E.inp && document.activeElement === E.inp) E.inp.blur(); } catch (e) {} if (rec) rec.stop(); }
  function toggle() { document.body.classList.contains('fph-open') ? close() : open(true); }
  let thinkingOn = false; function thinking(on) { thinkingOn = on; render(); }
  function status(t) { if (E.st) E.st.textContent = t || ''; }
  function setMic(on) { [E.mic, E.pmic].forEach(b => b && b.classList.toggle('on', !!on)); vrMicLabel(on); }
  function render() {
    if (!E.log) return;
    const greet = {r: 'a', t: 'Hi! I\'m ' + GNAME + ', your Raynham guide. Ask me how to move, fly or use a Quest, or where any place is, and I\'ll give you a Go there button. Type below or tap the microphone to talk.'};
    const list = [greet].concat(hist.slice(-30));
    E.log.innerHTML = list.map((m, i) => '<div class="m ' + m.r + '">' + esc(m.t) + (m.go ? '<div class="go">' + m.go.map((g, j) => '<button type="button" data-i="' + (i - 1) + '" data-j="' + j + '">Go: ' + esc(g[0]) + '</button>').join('') + '</div>' : '') + '</div>').join('') + (thinkingOn ? '<div class="m a t">Thinking...</div>' : '');
    E.log.querySelectorAll('.go button').forEach(b => b.onclick = () => { const m = hist.slice(-30)[+b.dataset.i]; const g = m && m.go && m.go[+b.dataset.j]; if (g) goTo(g[1]); });
    E.log.scrollTop = E.log.scrollHeight;
  }
  function hookCompanionBar() {   // a "Help chat" entry inside the guide bar's "..." drawer (no new floating button)
    const bar = document.querySelector('.fpc-ui'); if (!bar || bar.querySelector('.fph-in')) return;
    const row = bar.querySelector('.come') && bar.querySelector('.come').parentNode; if (!row) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fph-in'; b.textContent = 'Help chat'; b.title = 'Open the help chat (type or talk)';
    b.onclick = ev => { ev.stopPropagation(); unlockAudio(); open(true); }; row.insertBefore(b, row.firstChild);
  }

  /* ---------------- Meta Quest / immersive VR ---------------- */
  let card = null, cardT = null;
  function vrMenuButton() {
    const bar = document.getElementById('vrbar'); if (!bar) return;
    let p = document.getElementById('jfv-fpc-talk');
    if (!p) { p = document.createElement('a-plane'); p.id = 'jfv-fpc-talk'; p.className = 'btn'; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#ffd9a0');
      const t = document.createElement('a-text'); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 2.0); t.setAttribute('position', '0 0 0.005'); p.appendChild(t); bar.appendChild(p); }
    if (p._fph) return; p._fph = 1;
    const setL = () => { const t = p.querySelector('a-text'); if (t) t.setAttribute('value', 'Talk to Guide (voice)'); }; setL(); setTimeout(setL, 500);
    p.setAttribute('material', 'shader:flat;color:#9fe3ff');
    p.addEventListener('click', ev => { ev.stopImmediatePropagation(); vrTalk(); }, true);
  }
  function vrTalk() { dbg('vrTalk rec=' + !!rec); unlockAudio(); vrCard(true); vrSet('', '', 'Listening... ask your question, then pause.'); if (rec) rec.stop(); else talkWav(); }
  function mkText(parent, id, y, w, col, size) { const t = document.createElement('a-text'); t.id = id; t.setAttribute('value', ''); t.setAttribute('align', 'left'); t.setAttribute('anchor', 'left'); t.setAttribute('baseline', 'top'); t.setAttribute('width', size || 1.25); t.setAttribute('wrap-count', w); t.setAttribute('color', col); t.setAttribute('position', '-0.62 ' + y + ' 0.004'); parent.appendChild(t); return t; }
  function mkBtn(parent, id, label, x, color, fn) { const b = document.createElement('a-plane'); b.id = id; b.className = 'btn'; b.setAttribute('width', 0.5); b.setAttribute('height', 0.12); b.setAttribute('material', 'shader:flat;color:' + color); b.setAttribute('position', x + ' -0.36 0.006');
    const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.1); t.setAttribute('position', '0 0 0.004'); b.appendChild(t); b.addEventListener('click', ev => { ev.stopPropagation(); fn(); }); parent.appendChild(b); return b; }
  function vrCard(place) {
    const sc = scene(); if (!sc) return null;
    if (!card) { card = document.createElement('a-entity'); card.id = 'fphelp-vrcard';
      const bg = document.createElement('a-plane'); bg.className = 'btn'; bg.dataset.blocker = '1'; bg.setAttribute('width', 1.36); bg.setAttribute('height', 0.86); bg.setAttribute('material', 'shader:flat;color:#0e161c;opacity:0.92;transparent:true'); card.appendChild(bg);
      const tt = document.createElement('a-text'); tt.setAttribute('value', 'RAYNHAM GUIDE  -  ' + GNAME.toUpperCase()); tt.setAttribute('align', 'center'); tt.setAttribute('color', '#ffd76a'); tt.setAttribute('width', 1.2); tt.setAttribute('position', '0 0.38 0.004'); card.appendChild(tt);
      E.vq = mkText(card, 'fphelp-vq', 0.31, 52, '#c9a24a', 1.15); E.va = mkText(card, 'fphelp-va', 0.2, 50, '#f4ead2', 1.2); E.vs = mkText(card, 'fphelp-vs', -0.22, 56, '#9fe3ff', 1.1);
      E.vb = mkBtn(card, 'fphelp-vtalk', 'Ask again', -0.3, '#9fe3ff', vrTalk); mkBtn(card, 'fphelp-vclose', 'Close', 0.3, '#c9a24a', vrHide);
      sc.appendChild(card); }
    card.setAttribute('visible', true); if (card.object3D) card.object3D.visible = true;
    if (place && window.JFVR && JFVR.placeInFront) JFVR.placeInFront(card, 1.35, -0.12);
    setTimeout(() => document.querySelectorAll('[raycaster]').forEach(r => r.components.raycaster && r.components.raycaster.refreshObjects()), 60);
    clearTimeout(cardT); return card;
  }
  const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 3) + '...' : s; };
  function vrSet(q, a, s) { if (!card) return; if (q !== null && E.vq) E.vq.setAttribute('value', q ? 'You: ' + clip(q, 110) : ''); if (a !== null && E.va) E.va.setAttribute('value', a ? clip(a, 330) : ''); if (E.vs) E.vs.setAttribute('value', s || ''); }
  function vrShow(q, a) { if (!inXR() && !(card && card.object3D && card.object3D.visible)) return; vrCard(!card || !card.object3D.visible); vrSet(q || '', a || '', ''); clearTimeout(cardT); cardT = setTimeout(vrHide, 60000); }
  function vrStatus(s) { if (card && card.object3D && card.object3D.visible) { if (E.vs) E.vs.setAttribute('value', s || ''); } }
  function vrMicLabel(on) { if (E.vb) { const t = E.vb.querySelector('a-text'); if (t) t.setAttribute('value', on ? 'Done - send' : 'Ask again'); } }
  function vrHide() { if (card) { card.setAttribute('visible', false); if (card.object3D) card.object3D.visible = false; } if (rec) rec.stop(); }

  /* ---------------- boot ---------------- */
  window.FP_HELP = {_dbg: () => ({rec: !!rec, busy, srBroken, log: DBG.slice(-12)}), open, close, toggle, ask, talk, vrTalk, answerLocal, speak, goTo, kb: KB, device, version: 1, _hist: () => hist};
  function dodge() {   // keep the pill clear of temporary top banners (first-visit hint) on narrow screens
    const p = E.pill; if (!p) return; p.style.top = ''; const m = p.getBoundingClientRect(); let y = 0;
    ['jf-pg-hint', 'installbox'].forEach(id => { const e = document.getElementById(id); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return; const r = e.getBoundingClientRect();
      if (r.width && r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top) y = Math.max(y, r.bottom + 8); });
    if (y) p.style.top = Math.round(y) + 'px'; }
  function boot() { build(); dodge(); setInterval(() => { hookCompanionBar(); vrMenuButton(); }, 1500); setInterval(dodge, 700); }
  (function wait(n) { if (document.body && (window.W3D_READY || n > 150)) boot(); else setTimeout(() => wait(n + 1), 200); })(0);
})();
