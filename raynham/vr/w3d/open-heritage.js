/* Open Heritage & Raynham Revival Pavilion (Dec 1 2026). "RAYNHAM: KEYS TO THE PAST, PRESENT & FUTURE".
   A timber, granite and glass exhibition pavilion on the east shore meadow, south of the Raynham Museum, inspired by
   @greywarden100's essay "The Sealed Earth: Who Owns the Past, and Why It Is Not You" (somee.blog, 2026).
   Room I (north) Keys to the Past, Room II (centre) Keys to the Present + illuminated relief & bathymetry table of the pond
   (real terrain from W3D.terrainH, the restored outline from W3D.lakeExtent, landfill footprints from its data), Room III (south)
   Keys to the Future with pads that fly you to the Restored Pond (lake-extent) and the Drive Project Plans (drive-plans).
   Public, family-friendly, sourced; no private homes, roads or addresses. Local frame: u = world x - AX (east), v = world z - AZ (south).
   Spots: open-heritage, keys-to-the-past, keys-to-the-present, keys-to-the-future, open-heritage-entrance. Debug: FP_OPENHERITAGE.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const LITE = !!window.JFVR_LITE;
  const AX = 9300, AZ = -2180;   // Dec 2 2026 (the owner t1246u): moved off the pond meadow to the Museum & Civic Campus by the Bridgewater prison
  const onPatch = () => !!(W3D.patchH && W3D.patchH(AX, AZ) !== null);   // build only on the loaded Bridgewater detail terrain (launch.js), so the floor sits on the real ground
  const pull = () => { if (site || pull.t || !window.W3D_READY || !W3D.teleportTo || (W3D.patchH && W3D.patchH(AX, AZ) !== null) || (W3D.arrival && W3D.arrival.active)) return; pull.t = 1; W3D.teleportTo(AX - 44, undefined, AZ, -90); setTimeout(() => { pull.t = 0; }, 9000); };   // Museum Campus by the Bridgewater prison: bring the Bridgewater terrain in first

  const U0 = -14, U1 = 14, V0 = -20, V1 = 20, WH = 6.0, TK = 0.45, f = TK / 2;
  const C = {"sign":["RAYNHAM: KEYS TO THE PAST, PRESENT & FUTURE","Open Heritage & Revival Exhibition"],"intro":{"k":"WELCOME","title":"Who Holds the Keys?","sub":"An open-heritage exhibition about one pond and everyone who has held its story","body":["For thousands of years Raynham was a Wampanoag fishing, fowling and gathering ground in the Taunton River watershed.","After King Philip's War (1675-76) the pond shrank into a cedar swamp. In the 1900s its basin was ringed by landfills and fill.","Today it is being revived first in open virtual reality, so anyone can walk, measure and imagine it before a shovel moves.","Inspired by the essay \"The Sealed Earth: Who Owns the Past, and Why It Is Not You\" (@greywarden100, SoMee, 2026), this hall asks three questions:","LEFT  - Room I: Who holds the keys to the PAST?","AHEAD - Room II: Who holds the keys to the PRESENT?","RIGHT - Room III: Who holds the keys to the FUTURE?"],"cite":"Every statement is sourced. Legend and local tradition are labelled as such. Full text and sources: vr.joshfreeman.org/raynham/vr/heritage/"},"panels":[{"room":"I","k":"I · KEYS TO THE PAST","title":"A Gathering Place for Thousands of Years","sub":"Fish, fowl and people in the Taunton River watershed","body":["Raynham lies in the Taunton River watershed, at the core of Native settlement from the Early Archaic period (about 9000 BCE) to the Contact period (1500 CE).","Evidence of Native village sites dated about 1000 BCE to 1500 CE is reported near the Borden Colony lands off King Philip Street, beside the old pond.","Migratory fish and wildfowl made the area a Wampanoag center; that is how Raynham got its name.","Local people were probably tied to the Titicut settlement (Bridgewater) and, regionally, to the Pokanoket centered at Sowams (Bristol, RI)."],"cite":"Raynham Reconnaissance Report, Mass. Heritage Landscape Inventory (DCR, 2005); MHC Reconnaissance Survey Town Report: Raynham (1981); Raynham Historical Commission, Wicked Local (2011)"},{"room":"I","k":"I · KEYS TO THE PAST","title":"Metacom's Summer Seat","sub":"King Philip's hunting house on the north shore","body":["Before King Philip's War the pond was \"nearly two miles long and three quarters of a mile wide.\" (Rev. Peres Fobes, 1793)","Metacom (King Philip) kept a hunting house on the north side, living there in the best hunting season; many Native spears, tools and pots were found near the pond.","The Leonard ironworkers (forge c. 1656) traded with him and repaired muskets and tools. Local tradition holds that his friendship spared Raynham in 1675-76.","By 1793 the water was \"almost gone\": a man over 90 remembered fishing by canoe where 50-foot trees then stood. No record states why it drained."],"cite":"Fobes 1793, quoted in J. W. Barber, Historical Collections (1839); E. Sanford, History of Raynham (1870); MHC 1981; DCR 2005"},{"room":"I","k":"I · THE SEALED EARTH","title":"The Three Seals","sub":"From @greywarden100's essay \"The Sealed Earth\"","body":["1. PRESERVATION - fragile sites really do need limits on access.","2. LOOTING - unrecorded digging erases information faster than it steals objects.","3. CONCEALMENT - control of access can also mean control of the story.","\"The seal is not the finding. The seal is the question.\" A closed or unstudied site is evidence of control or neglect, not proof of what lies beneath.","At Raynham the 1981 state survey found that existing sources \"virtually ignore\" the Contact period here, and no excavation of Metacom's camp is on record. Unexamined history stays invisible by default."],"cite":"@greywarden100, \"The Sealed Earth: Who Owns the Past, and Why It Is Not You,\" somee.blog (2026); MHC Reconnaissance Survey: Raynham (1981)"},{"room":"I","k":"I · WHO HOLDS THE KEYS TO THE PAST?","title":"Keepers of the Record","sub":"Many hands, many archives","body":["The Wampanoag nations, whose oral history is older than every written page; the Mashpee Wampanoag Tribe and the Wampanoag Tribe of Gay Head (Aquinnah) keep Tribal Historic Preservation Offices.","The Massachusetts Historical Commission and the State Archaeologist, who permit fieldwork and keep the state site files (site locations are kept confidential to deter looting).","Town historians, historical commissions, libraries and the early writers - Fobes (1793), Barber (1839), Sanford (1870).","The ground itself: shoreline sand, water-rounded stones and peat that still record the old pond."],"cite":"MHC / Mass. General Laws c.9 §§26-27C; 950 CMR 70; Fobes 1793; Raynham Historical Commission"},{"room":"II","k":"II · KEYS TO THE PRESENT","title":"Who Holds the Keys Today","sub":"The pond's keys are split among many offices","body":["MassDEP - the Wetlands Protection Act (M.G.L. c.131 §40; 310 CMR 10.00) and the solid-waste and landfill rules (310 CMR 19.000).","Raynham and Taunton Conservation Commissions - permits for work in wetlands, the 100-foot buffer zone and the 200-foot riverfront area.","Massachusetts Historical Commission - permits for any archaeological investigation; review of projects that touch historic sites.","Wampanoag Tribal Historic Preservation Officers - consultation on Native cultural places (federal Section 106 review when federal permits or funds apply).","Two municipalities and many public and private owners share the old basin."],"cite":"Mass. Wetlands Protection Act; Rivers Protection Act (1996); 310 CMR 10.00, 19.000; M.G.L. c.9 §§26-27C; 36 CFR 800"},{"room":"II","k":"II · KEYS TO THE PRESENT","title":"How a Pond Became a Dump","sub":"From open water to swamp to landfill","body":["Before 1675 - open water nearly two miles long.","1700s - shrinks into a cedar and pine swamp; the pond bottom supplies bog iron to the Leonard forges \"for over four score years.\"","1870 - \"surrounded by cedar forests and cranberry meadows.\"","1900s - the basin is ringed by fill and landfills: Raynham Old Landfill on Thrasher Street (MassDEP: inactive since 1976, unlined), the capped Raynham Municipal Landfill (community solar 2018-19) and the Taunton Sanitary Landfill (closed 2020).","Local historians say the hill where Metacom camped is where the town dump now stands."],"cite":"Fobes 1793; Sanford 1870; MassDEP solid waste facility records; Raynham Historical Commission, Wicked Local (2011)"},{"room":"II","k":"II · KEYS TO THE PRESENT","title":"Why It Stayed Neglected","sub":"Sealed does not mean hidden","body":["Fragmented keys - two towns, several state programs and many owners each hold one key; nobody holds the whole historic basin.","Underfunding - like Makli Hill in the essay, a neglected site is most often one nobody is funded to study, guard or restore.","No full public survey - until 2026 there was no public reconstruction of the pre-drainage pond.","What changes it: shared open data, public attention, and every key-holder at one table."],"cite":"@greywarden100, \"The Sealed Earth\" (2026); MHC 1981; vr.joshfreeman.org/raynham restored-extent study (2026)"},{"room":"II","k":"II · TIMELINE","title":"Raynham Through Time","sub":"Selected dates","body":["c. 9000 BCE - Native people in the Taunton River watershed.","c. 1000 BCE-1500 CE - village sites near the pond.","c. 1652-56 - Leonard forge on the Two Mile (Forge) River.","1675-76 - King Philip's War; Raynham spared, by tradition.","1731 - Raynham incorporated from Taunton.","1793 - Fobes: the pond \"almost gone.\"","1976 - Thrasher Street landfill inactive.","2020 - Taunton Sanitary Landfill closed.","2026 - the pond revived in open VR."],"cite":"MHC 1981; DCR 2005; Fobes 1793; MassDEP records"},{"room":"III","k":"III · KEYS TO THE FUTURE","title":"Instruments, Not Shovels","sub":"Non-invasive tools anyone can use","body":["Aerial LiDAR - USGS 3DEP elevation data, free and public, shows the old basin and shoreline under trees.","Drone photogrammetry - maps the swamp edge in an afternoon (FAA Part 107 rules apply).","Sonar bathymetry and ground-penetrating radar - read water depth, peat and buried shorelines without digging.","Open archives - Fobes, Barber, Sanford, MHC and MassDEP records, published for all.","\"The State can guard the shovel. It cannot guard the photon, the muon, or the orbit.\" - @greywarden100"],"cite":"USGS 3D Elevation Program; NRCS Web Soil Survey; @greywarden100 (2026). Non-invasive survey still respects tribes, landowners and permits."},{"room":"III","k":"III · KEYS TO THE FUTURE","title":"Virtual Reality Revival","sub":"Walk the restored pond before a shovel moves","body":["vr.joshfreeman.org/raynham rebuilds the pre-drainage pond - roughly two miles long, matching Fobes's 1793 account - from USGS 3DEP elevations and NRCS muck and peat soils (moderate confidence).","Landfills inside the outline are left out, so the waterline follows the restored shore.","Students, families, historians and builders can walk the shore, measure it and test plans together.","Stand still on the glowing pads in this room to fly to the Restored Pond or the Drive Project Plans."],"cite":"vr.joshfreeman.org/raynham restored-extent study (2026): USGS 3DEP, NRCS soils, Fobes 1793"},{"room":"III","k":"III · WHO HOLDS THE KEYS TO THE FUTURE?","title":"You Do - Together","sub":"Five steps from record to restoration","body":["1. Learn the record - read the sources on these walls.","2. Walk the pond - explore the restored shore in VR.","3. Share open data - LiDAR, photos, maps and memories.","4. One table - towns, state agencies, the Wampanoag nations, owners and neighbors planning together.","5. Restore - clean the fill, bring the water back, and welcome the fish and the fowl home."],"cite":"An open-heritage proposal by the Raynham community."},{"room":"III","k":"SOURCES","title":"Sources & Further Reading","sub":"All public documents","body":["Fobes, P. (1793), in Barber, J. W., Historical Collections of Massachusetts (1839).","Sanford, E., History of Raynham, Mass. (1870).","Mass. Historical Commission, Reconnaissance Survey Town Report: Raynham (1981).","Mass. DCR Heritage Landscape Inventory, Raynham Reconnaissance Report (2005).","MassDEP solid waste facility records; 310 CMR 10.00 and 19.000.","\"Raynham was protected during bloody King Philip's War,\" Wicked Local (2011).","@greywarden100, \"The Sealed Earth: Who Owns the Past, and Why It Is Not You,\" somee.blog (2026)."],"cite":"Full text: vr.joshfreeman.org/raynham/vr/heritage/"}],"eras":[{"k":"past","title":"Pre-Colonial Gathering Pond","sub":"before 1675","text":["Open water nearly 2 miles long (Fobes 1793).","Wampanoag fishing, fowling and seasonal camps;","Metacom's hunting house on the north shore."]},{"k":"swamp","title":"Neglected Swamp & Dump","sub":"1700s - today","text":["Drained to cedar and pine swamp by 1793.","Grey: MassDEP landfill footprints in the basin","(Raynham, Raynham Old, Taunton)."]},{"k":"revival","title":"Open-Sensing & VR Revival","sub":"2026 -","text":["Restored outline from USGS LiDAR + NRCS soils.","Gold: the shore road. Red pin: you are here.","Walk it live at ?spot=lake-extent."]}]};
  const QS = new URLSearchParams(location.search);
  const MENU = [['open-heritage', 'Open Heritage: Keys to Raynham']];
  window.FP_OPENHERITAGE_MENU = MENU;   // menutabs.js files this under Go to > Raynham
  const ALIASES = {'open-heritage': 'open-heritage', 'keys-to-the-past': 'keys-to-the-past', 'keys-to-the-present': 'keys-to-the-present', 'keys-to-the-future': 'keys-to-the-future',
    'open-heritage-entrance': 'open-heritage-entrance', 'sealed-earth': 'open-heritage', 'fowling-pond-revival': 'open-heritage', 'heritage': 'open-heritage', 'keys': 'open-heritage'};
  let site = null, GY = 18, stats = {}, era = 0, eraUser = -1e9, PANELS = [], TABLE = null, PADS = [], BTN = [];
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 4000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const X = u => AX + u, Z = v => AZ + v;
  const tH = (x, z) => { const y = W3D.terrainH ? W3D.terrainH(x, z) : 0; return isFinite(y) ? y : 0; };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* merged vertex-coloured box kit (one draw call for the whole shell) */
  function kit(T) {
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    function g(geo, color, x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, sc);
      const n = geo.index ? geo.toNonIndexed() : geo; if (n !== geo) geo.dispose(); n.applyMatrix4(m4); parts.push([n, new T.Color(color)]); }
    const box = (x0, x1, y0, y1, z0, z1, color) => g(new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)), color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    function build() { let n = 0; parts.forEach(([p]) => { n += p.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      parts.forEach(([p, c]) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); const na = p.attributes.normal.array;
        for (let i = 0; i < p.attributes.position.count; i++) { const nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
          const k = ny > 0.5 ? 1.0 : ny < -0.5 ? 0.78 : (Math.abs(nx) > Math.abs(nz) ? 0.92 : 0.84);
          col[(o + i) * 3] = c.r * k; col[(o + i) * 3 + 1] = c.g * k; col[(o + i) * 3 + 2] = c.b * k; }
        o += p.attributes.position.count; p.dispose(); });
      parts.length = 0; const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      out.setAttribute('color', new T.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out; }
    return {g, box, build, n: () => parts.length};
  }
  function floorTex(T) {   // honey oak boards
    const c = cnv(512, 512), x = c.getContext('2d'); let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 8; i++) { const t = 0.88 + r() * 0.22; x.fillStyle = 'rgb(' + [196 * t, 150 * t, 102 * t].map(b => Math.min(255, b | 0)).join(',') + ')'; x.fillRect(0, i * 64, 512, 64);
      for (let k = 0; k < 34; k++) { x.strokeStyle = 'rgba(90,55,25,' + (0.05 + r() * 0.08) + ')'; x.beginPath(); const yy = i * 64 + r() * 64; x.moveTo(0, yy); x.lineTo(512, yy + (r() - 0.5) * 4); x.stroke(); }
      x.fillStyle = 'rgba(60,35,15,0.5)'; x.fillRect(0, i * 64, 512, 1.5); const off = r() * 400; x.fillRect(off, i * 64, 1.5, 64); x.fillRect((off + 250) % 512, i * 64, 1.5, 64); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = LITE ? 2 : 8; return t;
  }
  function wrapLines(x, txt, max) { const words = String(txt).split(/\s+/), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

  /* museum text panel: dark header band, title, subtitle, bullets that wrap and shrink to fit, citation footer */
  function drawPanel(p, w, h, px) {
    const W = Math.round(w * px), H = Math.round(h * px), c = cnv(W, H), x = c.getContext('2d'), s = W / 1400;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbf6ea'); g.addColorStop(1, '#efe6d2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(W / 2, -H * 0.2, 10, W / 2, -H * 0.2, H * 1.1); rg.addColorStop(0, 'rgba(255,214,140,0.28)'); rg.addColorStop(1, 'rgba(255,214,140,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#23302a'; x.fillRect(0, 0, W, 78 * s); x.fillStyle = '#b8924a'; x.fillRect(0, 78 * s, W, 5 * s);
    x.textBaseline = 'top'; x.textAlign = 'left'; const L = 48 * s, MAXW = W - 2 * L;
    x.font = '700 ' + Math.round(40 * s) + 'px Georgia, serif'; x.fillStyle = '#f0d98f'; x.fillText(p.k, L, 17 * s);
    x.font = '700 ' + Math.round(64 * s) + 'px Georgia, serif'; x.fillStyle = '#1a1612'; let y = 104 * s; x.fillText(p.title, L, y); y += 78 * s;
    if (p.sub) { x.font = 'italic ' + Math.round(38 * s) + 'px Georgia, serif'; x.fillStyle = '#4a3b28'; x.fillText(p.sub, L, y); y += 50 * s; }
    x.fillStyle = '#b8924a'; x.fillRect(L, y, 160 * s, 4 * s); y += 22 * s;
    const footH = 92 * s, avail = H - y - footH - 14 * s; let fs = 46, lines;
    for (; fs >= 20; fs -= 1) { x.font = Math.round(fs * s) + 'px Georgia, serif'; lines = []; let tot = 0;
      for (const b of p.body) { const ls = wrapLines(x, b, MAXW - 34 * s); lines.push(ls); tot += ls.length * fs * 1.32 * s + fs * 0.42 * s; } if (tot <= avail) break; }
    x.font = Math.round(fs * s) + 'px Georgia, serif';
    lines.forEach((ls, i) => { const b = p.body[i]; const num = /^\d\.|^[A-Z][A-Z ]+ - |^(LEFT|AHEAD|RIGHT|c\.|\d{4})/.test(b);
      if (!num) { x.fillStyle = '#9a7434'; x.beginPath(); x.arc(L + 9 * s, y + fs * 0.62 * s, 6 * s, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = /^".*"/.test(b) || /^"/.test(b) ? '#3d2f1e' : '#1f1b16'; ls.forEach(l => { x.fillText(l, L + (num ? 0 : 30 * s), y); y += fs * 1.32 * s; }); y += fs * 0.42 * s; });
    x.fillStyle = '#d9cdb2'; x.fillRect(L, H - footH - 6 * s, MAXW, 2 * s);
    x.font = 'italic ' + Math.round(25 * s) + 'px Georgia, serif'; x.fillStyle = '#4a3f30'; let cl = wrapLines(x, 'Sources: ' + p.cite, MAXW);
    if (cl.length > 2) { x.font = 'italic ' + Math.round(21 * s) + 'px Georgia, serif'; cl = wrapLines(x, 'Sources: ' + p.cite, MAXW).slice(0, 3); }
    cl.forEach((l, i) => x.fillText(l, L, H - footH + 4 * s + i * 29 * s));
    x.strokeStyle = '#8a6a35'; x.lineWidth = 6 * s; x.strokeRect(3 * s, 3 * s, W - 6 * s, H - 6 * s);
    return c;
  }
  function plateCanvas(lines, w, h, o) {
    o = o || {}; const px = o.px || 150, c = cnv(Math.round(w * px), Math.round(h * px)), x = c.getContext('2d');
    x.fillStyle = o.bg || '#23302a'; x.fillRect(0, 0, c.width, c.height);
    if (o.border !== false) { x.strokeStyle = o.line || '#b8924a'; x.lineWidth = Math.max(4, px / 30); x.strokeRect(px / 16, px / 16, c.width - px / 8, c.height - px / 8); }
    const k = px / 150, maxW = c.width - 60 * k, fo = (l, sz) => (l.italic ? 'italic ' : '') + (l.bold ? '700 ' : '400 ') + Math.round(sz) + 'px Georgia, "Times New Roman", serif';
    const rows = [];   // every line shrinks (to 72%) to fit the width, then wraps: nothing is ever cut off with "..."
    lines.forEach(l => { const base = (l.size || 30) * k; let sz = base; const txt = String(l.t || ''); x.font = fo(l, sz);
      while (x.measureText(txt).width > maxW && sz > base * 0.72) { sz -= 1; x.font = fo(l, sz); }
      if (x.measureText(txt).width > maxW) wrapLines(x, txt, maxW).forEach(t => rows.push({t, sz, l})); else rows.push({t: txt, sz, l}); });
    let total = rows.reduce((a, r) => a + r.sz * 1.3, 0); const availH = c.height - 44 * k;
    if (total > availH) { const f = availH / total; rows.forEach(r => { r.sz *= f; }); total = availH; }
    let y = (c.height - total) / 2;
    rows.forEach(r => { x.font = fo(r.l, r.sz); x.fillStyle = r.l.color || '#f2ead2'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(r.t, c.width / 2, y); y += r.sz * 1.3; });
    return c;
  }
  function texOf(T, c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = LITE ? 4 : 8; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; return t; }
  const PO = (f) => ({polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -f});   // pulls wall-mounted faces in front of the wall so they never z-fight
  function plate(T, lines, w, h, o) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial(Object.assign({map: texOf(T, plateCanvas(lines, w, h, o)), toneMapped: false}, PO(2)))); m.userData.heritage = 1; return m; }

  function build() {
    if (site || !W3D.root || typeof THREE === 'undefined') return;
    const T = THREE, K = kit(T);
    let gmax = -1e9, gmin = 1e9;
    for (let u = U0 - 8; u <= U1 + 2; u += 2) for (let v = V0 - 2; v <= V1 + 2; v += 2) { const h = tH(X(u), Z(v)); gmax = Math.max(gmax, h); gmin = Math.min(gmin, h); }
    GY = gmax + 0.45;
    const grp = new T.Group(); grp.name = 'open-heritage'; grp.userData.heritage = 1; grp.position.set(AX, GY, AZ);
    const WALL = 0xf1e9da, GRAN = 0x8a8680, GRAN_D = 0x5d5a56, TIMB = 0x8b5a34, TIMB_D = 0x6a4224, GLU = 0xb98552, BRONZE = 0x8d6b3a, PAVE = 0xbdb6aa, LIGHT = 0xfff0c8, DARK = 0x2a231c;
    const F = W3D.floors = W3D.floors || [], WL = W3D.walls = W3D.walls || [];
    const fl = (u0, u1, v0, v1, y) => F.push({x0: X(u0), x1: X(u1), z0: Z(v0), z1: Z(v1), y});
    const wa = (u0, u1, v0, v1, h) => WL.push({x0: X(Math.min(u0, u1)), x1: X(Math.max(u0, u1)), z0: Z(Math.min(v0, v1)), z1: Z(Math.max(v0, v1)), y0: GY, y1: GY + (h || WH)});
    const base = gmin - 2.5 - GY;

    /* granite podium, terrace and steps down to the shore meadow (west, facing the pond) */
    K.box(U0 - 0.8, U1 + 0.8, base, -0.02, V0 - 0.8, V1 + 0.8, GRAN);
    K.box(U0 - 0.9, U1 + 0.9, -0.12, 0.0, V0 - 0.9, V1 + 0.9, 0xa29d95);
    K.box(U0 - 8, U0 - 0.8, base, 0, -10, 10, PAVE); fl(U0 - 8, U0, -10, 10, GY);
    const gW = Math.max(gmin, tH(X(U0 - 9), Z(0)));
    let steps = 0; for (let i = 1, y = GY; y - 0.18 > gW - 0.05 && i < 40; i++) { y = GY - 0.18 * i; const a = U0 - 8 - 0.42 * i; K.box(a, a + 0.42, base, y - GY, -5, 5, PAVE); fl(a, a + 0.42, -5, 5, y); steps = i; }
    for (const vv of [-9.7, 9.7]) { K.box(U0 - 8, U0 - 0.8, 0, 0.95, vv - 0.07, vv + 0.07, GRAN_D); wa(U0 - 8, U0 - 0.8, vv - 0.12, vv + 0.12, 1.0); }
    for (const vv of [-5.2, 5.2]) { K.box(U0 - 8 - 0.42 * steps, U0 - 8, 0 - 0.18 * steps, 0.9, vv - 0.06, vv + 0.06, GRAN_D); }

    /* outer walls: granite base band, vertical timber cladding with battens, clerestory glass; west facade is a timber-framed glass curtain */
    const H0 = WH + 0.6;
    function cladU(v, a, b, out) {   // wall along u at v (solid)
      K.box(a, b, 0, 1.1, v - TK / 2 - 0.04, v + TK / 2 + 0.04, GRAN); K.box(a, b, 1.1, WH - 0.9, v - TK / 2, v + TK / 2, TIMB); K.box(a, b, WH - 0.1, H0, v - TK / 2, v + TK / 2, TIMB);
      for (let u = a + 0.3; u < b - 0.1; u += 0.62) K.box(u - 0.04, u + 0.04, 1.1, WH - 0.9, v + out * (TK / 2) - 0.03, v + out * (TK / 2 + 0.05), TIMB_D);
      K.box(a, b, WH - 0.9, WH - 0.1, v - 0.03, v + 0.03, 0xcfdde3); for (let u = a; u <= b; u += 2) K.box(u - 0.07, u + 0.07, WH - 0.9, WH - 0.1, v - TK / 2, v + TK / 2, TIMB_D);
      wa(a, b, v - TK / 2, v + TK / 2, H0); }
    function cladV(u, a, b, out) {
      K.box(u - TK / 2 - 0.04, u + TK / 2 + 0.04, 0, 1.1, a, b, GRAN); K.box(u - TK / 2, u + TK / 2, 1.1, WH - 0.9, a, b, TIMB); K.box(u - TK / 2, u + TK / 2, WH - 0.1, H0, a, b, TIMB);
      for (let v = a + 0.3; v < b - 0.1; v += 0.62) K.box(u + out * (TK / 2) - 0.03, u + out * (TK / 2 + 0.05), 1.1, WH - 0.9, v - 0.04, v + 0.04, TIMB_D);
      K.box(u - 0.03, u + 0.03, WH - 0.9, WH - 0.1, a, b, 0xcfdde3); for (let v = a; v <= b; v += 2) K.box(u - TK / 2, u + TK / 2, WH - 0.9, WH - 0.1, v - 0.07, v + 0.07, TIMB_D);
      wa(u - TK / 2, u + TK / 2, a, b, H0); }
    cladU(V0, U0, U1, -1); cladU(V1, U0, U1, 1); cladV(U1, V0, V1, 1);
    // west: glass curtain with glulam mullions, door v -3..3, timber sign band above the door
    const GL = [];   // glass rectangles (u-const planes)
    K.box(U0 - TK / 2, U0 + TK / 2, 0, 0.5, V0, -3, GRAN); K.box(U0 - TK / 2, U0 + TK / 2, 0, 0.5, 3, V1, GRAN);
    wa(U0 - TK / 2, U0 + TK / 2, V0, -3, H0); wa(U0 - TK / 2, U0 + TK / 2, 3, V1, H0);
    for (let v = V0; v <= V1 + 0.01; v += 2) { if (v > -3 && v < 3) continue; K.box(U0 - 0.12, U0 + 0.12, 0.5, H0, v - 0.1, v + 0.1, GLU); }
    for (const vv of [-3, 3]) K.box(U0 - 0.25, U0 + 0.25, 0, H0, vv - 0.25, vv + 0.25, GLU);
    K.box(U0 - 0.12, U0 + 0.12, 3.0, 3.12, V0, -3, GLU); K.box(U0 - 0.12, U0 + 0.12, 3.0, 3.12, 3, V1, GLU);
    GL.push([V0, -3, 0.5, H0], [3, V1, 0.5, H0]);
    K.box(U0 - 0.3, U0 + 0.3, 3.9, H0, -9, 9, TIMB);   // sign band (front)
    K.box(U0 - 0.3, U0 + 0.3, 3.75, 3.9, -3.2, 3.2, BRONZE);
    /* roof: deep timber overhang, fascia, glulam beams across, warm light strips */
    K.box(U0 - 3.2, U1 + 1.6, H0, H0 + 0.35, V0 - 1.6, V1 + 1.6, 0xd8d0c2);
    K.box(U0 - 3.2, U1 + 1.6, H0 + 0.35, H0 + 0.75, V0 - 1.6, V0 - 1.3, TIMB_D); K.box(U0 - 3.2, U1 + 1.6, H0 + 0.35, H0 + 0.75, V1 + 1.3, V1 + 1.6, TIMB_D);
    K.box(U0 - 3.2, U0 - 2.9, H0 + 0.35, H0 + 0.75, V0 - 1.6, V1 + 1.6, TIMB_D); K.box(U1 + 1.3, U1 + 1.6, H0 + 0.35, H0 + 0.75, V0 - 1.6, V1 + 1.6, TIMB_D);
    K.box(U0 - 3.2, U1 + 1.6, H0 - 0.02, H0, V0 - 1.6, V1 + 1.6, 0xa87a4c);   // timber soffit
    for (const uu of [U0 - 2.4, -2.4]) for (const vv of [-9, 9]) if (uu < U0) { K.box(uu - 0.18, uu + 0.18, 0, H0, vv - 0.18, vv + 0.18, GLU); wa(uu - 0.18, uu + 0.18, vv - 0.18, vv + 0.18, H0); }   // portico columns
    for (let v = V0 + 2; v < V1 - 1; v += 4) { K.box(U0 + f, U1 - f, WH - 0.55, WH, v - 0.16, v + 0.16, GLU); K.box(U0 + f + 0.5, U1 - f - 0.5, WH - 0.6, WH - 0.55, v - 0.05, v + 0.05, LIGHT); }
    K.box(U0 + f, U1 - f, WH, WH + 0.05, V0 + f, V1 - f, 0xe9dfcc);   // ceiling

    /* interior partitions at v = -7 and v = +7, openings u -3..3 */
    const PW = WALL;
    for (const vv of [-7, 7]) { K.box(U0 + f, -3, 0, WH, vv - TK / 2, vv + TK / 2, PW); K.box(3, U1 - f, 0, WH, vv - TK / 2, vv + TK / 2, PW); K.box(-3, 3, 4.2, WH, vv - TK / 2, vv + TK / 2, PW);
      wa(U0, -3, vv - TK / 2, vv + TK / 2, WH); wa(3, U1, vv - TK / 2, vv + TK / 2, WH);
      for (const uu of [-3, 3]) K.box(uu - 0.12, uu + 0.12, 0, 4.25, vv - TK / 2 - 0.02, vv + TK / 2 + 0.02, GLU); }
    // interior lining of the outer walls (warm white gallery plaster up to the clerestory)
    K.box(U0 + f, U1 - f, 0, WH - 0.9, V0 + f, V0 + f + 0.02, PW); K.box(U0 + f, U1 - f, 0, WH - 0.9, V1 - f - 0.02, V1 - f, PW); K.box(U1 - f - 0.02, U1 - f, 0, WH - 0.9, V0 + f, V1 - f, PW);
    for (const [a, b, c2, d] of [[U0 + f, U1 - f, V0 + f, V0 + f + 0.05], [U0 + f, U1 - f, V1 - f - 0.05, V1 - f], [U1 - f - 0.05, U1 - f, V0 + f, V1 - f]]) K.box(a, b, 0, 0.15, c2, d, 0x6a4a2c);   // skirting

    /* floor */
    const ft = floorTex(T); ft.repeat.set((U1 - U0) / 4, (V1 - V0) / 4);
    const floor = new T.Mesh(new T.PlaneGeometry(U1 - U0 - TK, V1 - V0 - TK), new T.MeshBasicMaterial({map: ft, color: 0xe8dcc8})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.03, 0); grp.add(floor);
    fl(U0 - f, U1 - f, V0 + f, V1 - f, GY + 0.03);
    K.box(U0 + 0.3, -3.9, 0.04, 0.065, -1.4, 1.4, 0x2c3b33);   // entry runner

    /* benches */
    const bench = (u, v, alongU) => { const L = 2.2, D = 0.55; if (alongU) { K.box(u - L / 2, u + L / 2, 0.42, 0.5, v - D / 2, v + D / 2, GLU); K.box(u - L / 2 + 0.15, u + L / 2 - 0.15, 0, 0.42, v - 0.15, v + 0.15, GRAN_D); }
      else { K.box(u - D / 2, u + D / 2, 0.42, 0.5, v - L / 2, v + L / 2, GLU); K.box(u - 0.15, u + 0.15, 0, 0.42, v - L / 2 + 0.15, v + L / 2 - 0.15, GRAN_D); } };
    bench(0, -12, true); bench(0, 13, true); bench(8.5, 0, false);

    /* panels: positions in the local frame, facing direction (normal into the room) */
    const P = C.panels, pw = 7.0, ph = 3.7, pc = 2.45;
    const slots = [];
    const roomI = P.filter(p => p.room === 'I'), roomII = P.filter(p => p.room === 'II'), roomIII = P.filter(p => p.room === 'III');
    // Room I: north wall x3, east wall x1
    [-9.2, 0, 9.2].forEach((u, i) => roomI[i] && slots.push({p: roomI[i], u, v: V0 + f + 0.09, ry: 0, w: pw, h: ph}));
    if (roomI[3]) slots.push({p: roomI[3], u: U1 - f - 0.09, v: -13.5, ry: -Math.PI / 2, w: 6.6, h: ph});
    // Room II: east wall x2 (present), partition faces: v=-7 south face at u 8.5 (why neglected), v=+7 north face at u 8.5 (timeline)
    if (roomII[0]) slots.push({p: roomII[0], u: U1 - f - 0.09, v: -3.45, ry: -Math.PI / 2, w: 6.3, h: ph});
    if (roomII[1]) slots.push({p: roomII[1], u: U1 - f - 0.09, v: 3.45, ry: -Math.PI / 2, w: 6.3, h: ph});
    if (roomII[2]) slots.push({p: roomII[2], u: 8.5, v: -7 + TK / 2 + 0.09, ry: 0, w: 6.6, h: ph});
    if (roomII[3]) slots.push({p: roomII[3], u: 8.5, v: 7 - TK / 2 - 0.09, ry: Math.PI, w: 6.6, h: ph});
    // intro (v=-7 south face, west part) and sources (v=+7 north face, west part)
    slots.push({p: C.intro, u: -8.6, v: -7 + TK / 2 + 0.09, ry: 0, w: 9.0, h: ph});
    const src = roomIII.find(p => p.k === 'SOURCES'); if (src) slots.push({p: src, u: -8.6, v: 7 - TK / 2 - 0.09, ry: Math.PI, w: 9.0, h: ph});
    // Room III: south wall x3
    roomIII.filter(p => p.k !== 'SOURCES').forEach((p, i) => { const u = [-9.2, 0, 9.2][i]; if (u !== undefined) slots.push({p, u, v: V1 - f - 0.09, ry: Math.PI, w: pw, h: ph}); });
    slots.forEach(s => {
      // facing: ry=0 -> normal +v (south) ; ry=PI -> normal -v ; ry=-PI/2 -> normal -u
      const m = new T.Mesh(new T.PlaneGeometry(s.w, s.h), new T.MeshBasicMaterial(Object.assign({color: 0xf3ecdc, toneMapped: false}, PO(2))));
      m.position.set(s.u, pc, s.v); m.rotation.y = s.ry; m.userData = {heritage: 1, slot: s, loaded: false}; grp.add(m); PANELS.push(m);
      const n = new T.Vector3(0, 0, 1).applyAxisAngle(new T.Vector3(0, 1, 0), s.ry);
      // timber frame + picture light bar
      const fr = (du, dv, w2, h2, y) => { if (Math.abs(n.x) > 0.5) K.box(s.u - n.x * 0.045 - 0.03, s.u - n.x * 0.045 + 0.03, y - h2 / 2, y + h2 / 2, s.v - w2 / 2, s.v + w2 / 2, TIMB_D); else K.box(s.u - w2 / 2, s.u + w2 / 2, y - h2 / 2, y + h2 / 2, s.v - n.z * 0.045 - 0.03, s.v - n.z * 0.045 + 0.03, TIMB_D); };
      fr(0, 0, s.w + 0.24, s.h + 0.24, pc);
      const lu = s.u + n.x * 0.5, lv = s.v + n.z * 0.5, ly = pc + s.h / 2 + 0.35;
      if (Math.abs(n.x) > 0.5) { K.box(lu - 0.06, lu + 0.06, ly, ly + 0.08, s.v - s.w * 0.4, s.v + s.w * 0.4, BRONZE); K.box(lu - 0.03, lu + 0.03, ly - 0.02, ly, s.v - s.w * 0.4, s.v + s.w * 0.4, LIGHT); }
      else { K.box(s.u - s.w * 0.4, s.u + s.w * 0.4, ly, ly + 0.08, lv - 0.06, lv + 0.06, BRONZE); K.box(s.u - s.w * 0.4, s.u + s.w * 0.4, ly - 0.02, ly, lv - 0.03, lv + 0.03, LIGHT); }
    });
    // warm light pools under each panel light (soft additive quads on the wall)
    const glowC = cnv(64, 128), gx = glowC.getContext('2d'), gg = gx.createLinearGradient(0, 0, 0, 128); gg.addColorStop(0, 'rgba(255,205,130,0.55)'); gg.addColorStop(1, 'rgba(255,205,130,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 128);
    const glowM = new T.MeshBasicMaterial({map: texOf(T, glowC), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
    PANELS.forEach(m => { const s = m.userData.slot; const q = new T.Mesh(new T.PlaneGeometry(s.w + 0.4, 1.6), glowM); q.position.copy(m.position); q.position.y = pc + s.h / 2 + 0.05;
      const n = new T.Vector3(0, 0, 1).applyAxisAngle(new T.Vector3(0, 1, 0), s.ry); q.position.x += n.x * 0.035; q.position.z += n.z * 0.035; q.rotation.y = s.ry; grp.add(q); });

    /* signs */
    const GOLD = '#d8b25e', CREAM = '#f4ecd6';
    const sgn = (mesh, u, y, v, ry) => { mesh.position.set(u, y, v); mesh.rotation.y = ry; grp.add(mesh); return mesh; };
    sgn(plate(T, [{t: C.sign[0], size: 50, bold: true, color: GOLD}, {t: C.sign[1], size: 34, italic: true, color: CREAM}], 17.4, 1.95, {bg: '#1f2a24', line: GOLD, px: 140}), U0 - 0.32, 4.95, 0, -Math.PI / 2);
    // granite monolith at the foot of the steps
    const mu = U0 - 8 - 0.42 * steps - 2.2, mgY = tH(X(mu), Z(-7.5)) - GY;
    K.box(mu - 0.35, mu + 0.35, mgY - 0.5, mgY + 2.6, -10.2, -4.8, GRAN_D); K.box(mu - 0.45, mu + 0.45, mgY - 0.5, mgY + 0.15, -10.4, -4.6, GRAN);
    sgn(plate(T, [{t: 'RAYNHAM', size: 46, bold: true, color: GOLD}, {t: 'KEYS TO THE PAST,', size: 34, bold: true, color: CREAM}, {t: 'PRESENT & FUTURE', size: 34, bold: true, color: CREAM}, {t: ' ', size: 10}, {t: 'Open Heritage & Revival Exhibition', size: 24, italic: true, color: '#d9cfb4'}, {t: 'Free and open to all', size: 20, color: '#bfb59a'}], 5.0, 2.4, {bg: '#3a3733', line: GOLD, px: 130}), mu - 0.37, mgY + 1.35, -7.5, -Math.PI / 2);
    W3D.walls.push({x0: X(mu - 0.45), x1: X(mu + 0.45), z0: Z(-10.4), z1: Z(-4.6), y0: GY + mgY - 0.5, y1: GY + mgY + 2.6});
    // room titles over the openings
    sgn(plate(T, [{t: 'ROOM I  \u00b7  KEYS TO THE PAST', size: 40, bold: true, color: GOLD}], 6.0, 0.8, {bg: '#1f2a24', line: GOLD}), 0, 5.05, -7 + TK / 2 + 0.03, 0);
    sgn(plate(T, [{t: 'ROOM III  \u00b7  KEYS TO THE FUTURE', size: 40, bold: true, color: GOLD}], 6.0, 0.8, {bg: '#1f2a24', line: GOLD}), 0, 5.05, 7 - TK / 2 - 0.03, Math.PI);
    sgn(plate(T, [{t: 'ROOM II  \u00b7  KEYS TO THE PRESENT', size: 40, bold: true, color: GOLD}], 7.0, 0.8, {bg: '#1f2a24', line: GOLD}), U1 - f - 0.05, 4.95, 0, -Math.PI / 2);
    // back sides of the room titles (seen from inside rooms I and III)
    sgn(plate(T, [{t: '\u2192  ROOM II  \u00b7  THE RELIEF TABLE', size: 34, bold: true, color: GOLD}], 6.0, 0.8, {bg: '#1f2a24', line: GOLD}), 0, 5.05, -7 - TK / 2 - 0.03, Math.PI);
    sgn(plate(T, [{t: '\u2192  ROOM II  \u00b7  THE RELIEF TABLE', size: 34, bold: true, color: GOLD}], 6.0, 0.8, {bg: '#1f2a24', line: GOLD}), 0, 5.05, 7 + TK / 2 + 0.03, 0);

    /* Room III portal pads (fly to the Restored Pond and the Drive Project Plans) */
    const padDefs = [{k: 'lake-extent', label: 'FLY TO THE RESTORED POND', sub: '?spot=lake-extent', v: 10.4}, {k: 'drive-plans', label: 'FLY TO THE DRIVE PROJECT PLANS', sub: '?spot=drive-plans', v: 15.6}];
    padDefs.forEach(d => { const u = U1 - 2.2;
      K.box(U1 - f - 0.1, U1 - f - 0.02, 1.0, 3.6, d.v - 1.7, d.v + 1.7, TIMB_D);
      sgn(plate(T, [{t: d.label, size: 30, bold: true, color: GOLD}, {t: 'Stand still on the glowing pad', size: 22, italic: true, color: CREAM}, {t: 'or click it', size: 20, color: '#cfc4a8'}, {t: 'vr.joshfreeman.org/raynham/' + d.sub, size: 18, color: '#bfb59a'}], 3.2, 2.4, {bg: '#1f2a24', line: GOLD}), U1 - f - 0.12, 2.3, d.v, -Math.PI / 2);
      const pad = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 0.04, 40), new T.MeshBasicMaterial({color: 0xf2c96b, toneMapped: false}));
      pad.position.set(u, 0.05, d.v); pad.userData = {heritage: 1, pad: d.k}; grp.add(pad); PADS.push({m: pad, k: d.k, u, v: d.v, dwell: 0, armed: true});
      const ring = new T.Mesh(new T.TorusGeometry(0.85, 0.035, 8, 48), new T.MeshBasicMaterial({color: 0x8d6b3a})); ring.rotation.x = Math.PI / 2; ring.position.set(u, 0.07, d.v); grp.add(ring); });

    /* glass */
    const glassM = new T.MeshBasicMaterial({color: 0xa9c4cf, transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide});
    GL.forEach(([a, b, y0, y1]) => { const g = new T.Mesh(new T.PlaneGeometry(b - a, y1 - y0), glassM); g.position.set(U0, (y0 + y1) / 2, (a + b) / 2); g.rotation.y = Math.PI / 2; g.renderOrder = 2; grp.add(g); });

    /* centerpiece: relief & bathymetry table */
    TABLE = buildTable(T, K, grp);

    const shell = new T.Mesh(K.build(), new T.MeshBasicMaterial({vertexColors: true})); shell.name = 'open-heritage-shell'; grp.add(shell);
    W3D.root.add(grp); site = grp;
    W3D.keepOut = W3D.keepOut || []; W3D.keepOut.push({x: X(0), z: Z(0), r: 25, name: 'the Open Heritage Pavilion'});
    W3D.slowZones = W3D.slowZones || []; W3D.slowZones.push({x0: X(U0 - 1), x1: X(U1 + 1), z0: Z(V0 - 1), z1: Z(V1 + 1), y0: GY - 1, y1: GY + 4, max: 2.4, name: 'open-heritage'});   // indoor walking speed (easymove.js): no 8 m/s ramp inside three 13 m rooms
    clearTrees(T); [3000, 9000, 20000].forEach(t => setTimeout(() => clearTrees(T), t));
    stats = {panels: PANELS.length, gy: +GY.toFixed(2), steps, table: !!TABLE};
    startLoop(T);
    setEra(0);
    console.log('open-heritage: built at', AX, GY.toFixed(1), AZ, 'panels', PANELS.length);
  }

  /* ---------- relief table ---------- */
  function buildTable(T, K, grp) {
    const LE = W3D.lakeExtent; const J = (LE && LE.data) || {};
    const pond = J.pond || {x0: -2345, x1: 1304, z0: -1394, z1: 831}, WATER = J.water || 16.5;
    const pad = 160, wx0 = pond.x0 - pad, wx1 = pond.x1 + pad, wz0 = pond.z0 - pad, wz1 = pond.z1 + pad;
    const TW = 6.6, TD = TW * (wz1 - wz0) / (wx1 - wx0), TY = 0.95, HS = 0.016;
    const tx = x => -TW / 2 + (x - wx0) / (wx1 - wx0) * TW, tz = z => -TD / 2 + (z - wz0) / (wz1 - wz0) * TD;
    // plinth: dark granite with a timber rim and a warm light line
    K.box(-TW / 2 - 0.3, TW / 2 + 0.3, 0, TY - 0.05, -TD / 2 - 0.3, TD / 2 + 0.3, 0x3c3936);
    K.box(-TW / 2 - 0.42, TW / 2 + 0.42, TY - 0.05, TY + 0.08, -TD / 2 - 0.42, TD / 2 + 0.42, 0x6a4224);
    K.box(-TW / 2 - 0.32, TW / 2 + 0.32, 0.1, 0.16, -TD / 2 - 0.32, TD / 2 + 0.32, 0xffe2a0);
    W3D.walls.push({x0: X(-TW / 2 - 0.42), x1: X(TW / 2 + 0.42), z0: Z(-TD / 2 - 0.42), z1: Z(TD / 2 + 0.42), y0: GY, y1: GY + 1.1});
    const NX = LITE ? 120 : 180, NZ = Math.round(NX * TD / TW);
    const geo = new T.PlaneGeometry(TW, TD, NX, NZ); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, n = pos.count, H = new Float32Array(n), L = new Uint8Array(n);
    let hmin = 1e9, hmax = -1e9;
    for (let i = 0; i < n; i++) { const x = wx0 + (pos.getX(i) + TW / 2) / TW * (wx1 - wx0), z = wz0 + (pos.getZ(i) + TD / 2) / TD * (wz1 - wz0);
      let h = tH(x, z); if (!isFinite(h)) h = WATER; H[i] = h; L[i] = LE && LE.inLake(x, z) ? 1 : 0; if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
    hmin = Math.max(hmin, WATER - 6); const hcap = hmin + 60;
    for (let i = 0; i < n; i++) pos.setY(i, TY + 0.1 + (Math.min(Math.max(H[i], hmin), hcap) - hmin) * HS);
    geo.computeVertexNormals();
    // landfill footprints (MassDEP) for the swamp era
    const LF = []; (J.landfills_removed || []).forEach(l => (l.rings || []).forEach(r => { if (r && r.length > 2) LF.push(r); }));
    const inPoly = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi)) c = !c; } return c; };
    const isLF = new Uint8Array(n);
    if (LF.length) for (let i = 0; i < n; i++) { const x = wx0 + (pos.getX(i) + TW / 2) / TW * (wx1 - wx0), z = wz0 + (pos.getZ(i) + TD / 2) / TD * (wz1 - wz0); for (const r of LF) if (inPoly(x, z, r)) { isLF[i] = 1; break; } }
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cols = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)], nor = geo.attributes.normal;
    const mix = (a, b, t) => a + (b - a) * t;
    for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (H[i] - hmin) / 30)), shade = 0.78 + 0.32 * Math.max(0, nor.getY(i) * 0.6 + nor.getX(i) * 0.3 - nor.getZ(i) * 0.2), j = rnd() * 0.06;
      const land = [mix(0.33, 0.62, t) + j, mix(0.45, 0.56, t) + j, mix(0.24, 0.36, t)];
      const past = L[i] ? [0.62, 0.55, 0.38] : land;
      const swamp = L[i] ? (isLF[i] ? [0.52, 0.49, 0.45] : [0.24 + j, 0.30 + j, 0.17]) : (isLF[i] ? [0.52, 0.49, 0.45] : land);
      const rev = L[i] ? [0.66, 0.6, 0.42] : land;
      [past, swamp, rev].forEach((c, e) => { cols[e][i * 3] = c[0] * shade; cols[e][i * 3 + 1] = c[1] * shade; cols[e][i * 3 + 2] = c[2] * shade; }); }
    geo.setAttribute('color', new T.BufferAttribute(cols[0].slice(), 3));
    const relief = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true})); relief.name = 'open-heritage-relief'; grp.add(relief);
    // water plane with the restored outline as an alpha mask
    const MW = 512, MH = Math.round(512 * TD / TW), mc = cnv(MW, MH), mx = mc.getContext('2d'), img = mx.createImageData(MW, MH);
    for (let yy = 0; yy < MH; yy++) for (let xx = 0; xx < MW; xx++) { const x = wx0 + (xx + 0.5) / MW * (wx1 - wx0), z = wz0 + (yy + 0.5) / MH * (wz1 - wz0); const k = (yy * MW + xx) * 4;
      if (LE && LE.inLake(x, z)) { img.data[k] = 255; img.data[k + 1] = 255; img.data[k + 2] = 255; img.data[k + 3] = 255; } }
    mx.putImageData(img, 0, 0);
    const wy = TY + 0.1 + (WATER - hmin) * HS + 0.012;
    const waterM = new T.MeshBasicMaterial({color: 0x3f7fa8, transparent: true, opacity: 0.86, alphaMap: texOf(T, mc), depthWrite: false, toneMapped: false});
    const water = new T.Mesh(new T.PlaneGeometry(TW, TD), waterM); water.rotation.x = -Math.PI / 2; water.position.y = wy; water.renderOrder = 3; grp.add(water);
    // gold shore road (revival era) and the "you are here" pin
    let road = null; const rp = (W3D.lakeRoad && W3D.lakeRoad.pts) || (J.ring && J.ring.xz) || [];
    if (rp.length > 3) { const pts = rp.filter((p, i) => i % 3 === 0).map(p => { const x = p.x !== undefined ? p.x : p[0], z = p.z !== undefined ? p.z : p[1]; return new T.Vector3(tx(x), wy + 0.03, tz(z)); });
      road = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), Math.min(900, pts.length * 2), 0.012, 5, true), new T.MeshBasicMaterial({color: 0xf2c14e, toneMapped: false})); grp.add(road); }
    const here = new T.Group(); const pu = tx(AX), pv = tz(AZ), ph = TY + 0.1 + (Math.min(Math.max(tH(AX, AZ), hmin), hcap) - hmin) * HS;
    const stem = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.32, 6), new T.MeshBasicMaterial({color: 0x333333})); stem.position.set(pu, ph + 0.16, pv); here.add(stem);
    const head = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), new T.MeshBasicMaterial({color: 0xd23b2b, toneMapped: false})); head.position.set(pu, ph + 0.34, pv); here.add(head); grp.add(here);
    // era lecterns on the west edge, facing the entrance
    const eraCols = ['#2f5d7c', '#5a5136', '#7a5a1e'];
    C.eras.forEach((e, i) => { const v = (i - 1) * 1.45, u = -TW / 2 - 0.95;
      K.box(u - 0.2, u + 0.2, 0, 0.74, v - 0.66, v + 0.66, 0x3c3936); W3D.walls.push({x0: X(u - 0.3), x1: X(u + 0.3), z0: Z(v - 0.7), z1: Z(v + 0.7), y0: GY, y1: GY + 1.0});   // solid lectern: you cannot walk through it   // top stays below the tilted plate's lower edge (0.78 m)
      const b = new T.Mesh(new T.PlaneGeometry(1.3, 0.86), new T.MeshBasicMaterial({map: texOf(T, plateCanvas([{t: e.title, size: 24, bold: true, color: '#f8f1dc'}, {t: e.sub, size: 20, italic: true, color: '#f0d98f'}, {t: 'click or step here', size: 15, color: '#e2d9c0'}], 1.3, 0.86, {bg: eraCols[i], line: '#d8b25e', px: 320})), toneMapped: false}));
      b.position.set(u - 0.03, 1.14, v); b.rotation.order = 'YXZ'; b.rotation.y = -Math.PI / 2; b.rotation.x = -0.6; b.userData = {heritage: 1, era: i}; grp.add(b); BTN.push({m: b, i, u: u - 0.6, v}); });
    // caption board above the table (two faces)
    const capM = new T.MeshBasicMaterial({toneMapped: false, side: T.FrontSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
    const caps = C.eras.map((e, i) => texOf(T, plateCanvas([{t: 'RELIEF & BATHYMETRY TABLE', size: 22, bold: true, color: '#d8b25e'}, {t: (i + 1) + ' / 3  \u00b7  ' + e.title + '  (' + e.sub + ')', size: 34, bold: true, color: '#f4ecd6'}].concat(e.text.map(t => ({t, size: 22, color: '#e6dcc2'}))).concat([{t: 'USGS 3DEP terrain, vertical \u00d7' + Math.round(HS / (TW / (wx1 - wx0))) + '; north is away from the entrance wall', size: 15, italic: true, color: '#bfb59a'}]), 5.4, 1.7, {bg: '#1f2a24', line: '#d8b25e', px: 280})));
    for (const [uu, ry] of [[-0.06, -Math.PI / 2], [0.06, Math.PI / 2]]) { const cm = new T.Mesh(new T.PlaneGeometry(5.4, 1.7), capM); cm.position.set(uu, 4.0, 0); cm.rotation.y = ry; grp.add(cm); }
    K.box(-0.06, 0.06, 4.85, WH, -2.0, -1.95, 0x8d6b3a); K.box(-0.06, 0.06, 4.85, WH, 1.95, 2.0, 0x8d6b3a);
    K.box(-0.03, 0.03, 3.13, 4.87, -2.72, 2.72, 0x1f2a24);
    // warm downlights over the table
    for (const vv of [-1.2, 0, 1.2]) for (const uu of [-2.2, 2.2]) K.box(uu - 0.25, uu + 0.25, WH - 0.62, WH - 0.55, vv - 0.25, vv + 0.25, 0xfff0c8);
    // legend plaque on the east edge
    const leg = new T.Mesh(new T.PlaneGeometry(2.0, 0.84), new T.MeshBasicMaterial({map: texOf(T, plateCanvas([{t: 'Raynham relief', size: 24, bold: true, color: '#1f1b16'}, {t: 'Blue: restored water  \u00b7  Grey: landfill footprints', size: 17, color: '#2b241a'}, {t: 'Gold: shore road  \u00b7  Red pin: this pavilion', size: 17, color: '#2b241a'}], 2.0, 0.84, {bg: '#f3ecdc', line: '#8a6a35', px: 300})), toneMapped: false}));
    leg.position.set(TW / 2 + 0.43, TY + 0.2, 0); leg.rotation.order = 'YXZ'; leg.rotation.y = Math.PI / 2; leg.rotation.x = -0.5; grp.add(leg);
    return {relief, water, road, here, cols, caps, capM, waterM, eraColHex: [0x3f7fa8, 0x3f7fa8, 0x2c9fb8], lf: LF.length};
  }
  function setEra(i) {
    era = i; if (!TABLE) return; const t = TABLE;
    t.relief.geometry.attributes.color.array.set(t.cols[i]); t.relief.geometry.attributes.color.needsUpdate = true;
    t.water.visible = i !== 1; t.waterM.color.set(i === 2 ? 0x2f9cc0 : 0x3f7fa8); if (t.road) t.road.visible = i === 2; t.here.visible = i === 2;
    t.capM.map = t.caps[i]; t.capM.needsUpdate = true;
    BTN.forEach(b => { b.m.scale.setScalar(b.i === i ? 1.12 : 1); b.m.material.color.set(b.i === i ? 0xffffff : 0x9a9a9a); });
    stats.era = C.eras[i].k;
  }

  /* ---------- loop: panel textures stream by distance, era lecterns, portal pads, auto-cycle ---------- */
  function startLoop(T) {
    const camEl = document.querySelector('[camera]'), wp = new T.Vector3(); const QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search), SMALL = LITE || QUEST;   // the headset gets lighter textures (mip chains of 2200 px boards stall its GPU)
    const PXLO = QUEST ? 200 : LITE ? 120 : 160, PXHI = QUEST ? 200 : LITE ? 230 : 340;   // headset: one sharp copy per board, made once (no re-drawing as you walk)
    let last = 0, lastT = performance.now(), lastClear = 0, nearSaved = 0, padPrev = null;
    // two sharpness levels: a light copy for the whole hall, a high-resolution copy only for the panels you are standing near
    function setPanel(m, px) { const s = m.userData.slot, old = m.material.map; m.material.map = texOf(T, drawPanel(s.p, s.w, s.h, px)); if (old) old.dispose(); m.material.color.set(0xffffff); m.material.needsUpdate = true; m.userData.loaded = true; m.userData.px = px; }
    function unloadPanel(m) { if (m.material.map) { m.material.map.dispose(); m.material.map = null; m.material.color.set(0xf3ecdc); m.material.needsUpdate = true; } m.userData.loaded = false; m.userData.px = 0; }
    setInterval(() => {
      if (!site || !camEl || !camEl.object3D) return; camEl.object3D.getWorldPosition(wp);
      const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
      const dg = Math.hypot(wp.x - AX, wp.z - AZ); site.visible = dg < 650;
      const lu = wp.x - AX, lv = wp.z - AZ;
      // trees can be planted into the hall after it is built (slow phones): keep clearing them while anyone is near
      if (dg < 90 && now - lastClear > 4000) { lastClear = now; try { clearTrees(T); } catch (e) {} }
      const inside = lu > U0 - 1 && lu < U1 && lv > V0 && lv < V1 && Math.abs(wp.y - GY - 1.6) < 2.5;
      try { const cam = camEl.getObject3D('camera'); if (cam && cam.isPerspectiveCamera) { if (inside && cam.near < 0.25) { nearSaved = cam.near; cam.near = 0.25; cam.updateProjectionMatrix(); } else if (!inside && nearSaved && cam.near === 0.25) { cam.near = nearSaved; nearSaved = 0; cam.updateProjectionMatrix(); } } } catch (e) {}
      if (dg > 110) { PANELS.forEach(m => m.userData.loaded && unloadPanel(m)); return; }
      if (dg < 70) { let n = 0; for (const m of PANELS) { const sl = m.userData.slot, d = Math.hypot(lu - sl.u, lv - sl.v), have = m.userData.px || 0;
          const want = d < 15 ? PXHI : (d > 22 || !have) ? PXLO : have; if (want === have) continue; setPanel(m, want); if (++n >= 1) break; } }
      if (inside) { for (const b of BTN) if (Math.hypot(lu - b.u, lv - b.v) < 0.7 && b.i !== era) { eraUser = now; setEra(b.i); }
        const still = padPrev && Math.hypot(lu - padPrev.u, lv - padPrev.v) < 0.06; padPrev = {u: lu, v: lv};   // the owner t1238u: walking past a pad flew him outside; now you must stop and stand on it
        for (const p of PADS) { const d = Math.hypot(lu - p.u, lv - p.v); if (d < 0.6) { if (p.armed) { p.dwell = still ? p.dwell + dt : 0; if (p.dwell > 1.6) { p.armed = false; p.dwell = 0; fly(p.k); } } } else { p.dwell = 0; p.armed = true; } } } else padPrev = null;
      if (now - eraUser > 30000 && now - last > 9000) { last = now; setEra((era + 1) % 3); }
      PADS.forEach(p => p.m.material.color.setHSL(0.11, 0.85, 0.6 + 0.12 * Math.sin(now / 400)));
    }, 200);
    // desktop / mobile click on lecterns and pads
    const sc = document.querySelector('a-scene'); const ray = new T.Raycaster(), nd = new T.Vector2();
    const onClick = ev => { if (!site || !site.visible || !sc.camera) return; const cv = sc.canvas; if (!cv) return; const r = cv.getBoundingClientRect();
      if (document.pointerLockElement) nd.set(0, 0); else nd.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(nd, sc.camera); const hits = ray.intersectObjects(BTN.map(b => b.m).concat(PADS.map(p => p.m)), false); if (!hits.length || hits[0].distance > 12) return;
      const ud = hits[0].object.userData; if (ud.era !== undefined) { eraUser = performance.now(); setEra(ud.era); hud('Relief table: ' + C.eras[ud.era].title); } else if (ud.pad) fly(ud.pad); };
    const hook = () => { if (sc && sc.canvas) sc.canvas.addEventListener('click', onClick); else setTimeout(hook, 500); }; hook();
  }
  function fly(k) { hud(k === 'lake-extent' ? 'Flying to the Restored Raynham' : 'Flying to the Drive Project Plans');
    setTimeout(() => { try { if (window.goWorld) window.goWorld(k); else if (W3D.spots[k]) W3D.spots[k](); } catch (e) { console.warn('open-heritage fly', e); } }, 300); }

  let treeSig = '', treeT = 0;
  function clearTrees(T) {
    let sig = ''; W3D.root.traverse(o => { if (o.isInstancedMesh && /^(trees|shore-)/.test(o.name || 'trees')) sig += o.id + ':' + o.count + ','; }); if (sig === treeSig && performance.now() - treeT < 20000) return 0; treeSig = sig; treeT = performance.now();   // nothing new planted: skip the instance walk
    const x0 = X(U0 - 16), x1 = X(U1 + 9), z0 = Z(V0 - 9), z1 = Z(V1 + 9), m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0); let n = 0;
    W3D.root.traverse(o => { if (!o.isInstancedMesh) return; const nm = o.name || '';
      if (!/^(trees|trees-pitchpine|trees-pitchpine-trunk|trees-scruboak|trees-bluestem|trees-swale-rush|trees-checkdam|shore-pine|shore-pine2|shore-crowns|shore-trunks|shore-vaccinium-leaves|shore-vaccinium-berries|)$/.test(nm)) return;
      if (!nm) { if (!o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 15) return; }
      let ch = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (o.parent && o.parent !== W3D.root) p.applyMatrix4(o.parent.matrixWorld);
        if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.setMatrixAt(i, zero); ch++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; n += ch; } });
    stats.treesCleared = (stats.treesCleared || 0) + n; return n;
  }

  /* spots + menus */
  function wireSpots() {
    const at = (u, v, yaw, msg, outside) => () => { if (!site) { pull(); return setTimeout(() => at(u, v, yaw, msg, outside)(), 300); } W3D.teleportTo(X(u), outside ? undefined : GY + 0.05, Z(v), yaw); hud(msg); };
    W3D.spots = W3D.spots || {};
    W3D.spots['open-heritage'] = at(-11.5, 0, -90, 'Raynham: Keys to the Past, Present & Future. Room I (Past) left, Room II (Present) ahead, Room III (Future) right');
    W3D.spots['keys-to-the-past'] = at(0, -10.5, 0, 'Room I: Keys to the Past');
    W3D.spots['keys-to-the-present'] = at(6.5, 0, -90, 'Room II: Keys to the Present. The relief table is behind you');
    W3D.spots['keys-to-the-future'] = at(0, 10.5, 180, 'Room III: Keys to the Future');
    W3D.spots['open-heritage-entrance'] = at(U0 - 30, 0, -90, 'Open Heritage & Raynham Revival Pavilion', true);
  }
  function menus() {
    const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'), bar = document.getElementById('vrbar');
    MENU.forEach(([w, label]) => {
      if (inbox && !document.querySelector('#ui button[data-w="' + w + '"]')) { const b = document.createElement('button'); b.dataset.w = w; b.type = 'button'; b.textContent = label;
        b.addEventListener('click', e => { e.stopPropagation(); if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); inbox.appendChild(b); }
      const id = 'jfv-oh-' + w; if (bar && !document.getElementById(id)) { const p = document.createElement('a-plane'); p.id = id; p.className = 'btn'; p.dataset.w = w; p.setAttribute('width', 1.3); p.setAttribute('height', 0.26); p.setAttribute('material', 'shader:flat;color:#FFD700');
        const t = document.createElement('a-text'); t.setAttribute('value', label); t.setAttribute('align', 'center'); t.setAttribute('color', '#111'); t.setAttribute('width', 1.9); t.setAttribute('position', '0 0 0.005'); p.appendChild(t);
        p.addEventListener('click', () => { if (window.goWorld) window.goWorld(w); else if (W3D.spots[w]) W3D.spots[w](); }); bar.appendChild(p); } });
  }
  function arrive() {
    const sp = ALIASES[(QS.get('spot') || '').toLowerCase()]; if (!sp) return;
    const go = n => { if (n > 1200) return; const ok = site && window.W3D_READY && !(W3D.arrival && W3D.arrival.active) && !(window.FP_ROOMS && FP_ROOMS.busy);
      if (!ok) { if (!site) pull(); return setTimeout(() => go(n + 1), 300); } setTimeout(() => W3D.spots[sp] && W3D.spots[sp](), 900); };
    go(0);
  }
  function start(mine) {
    if (!W3D.root || !W3D.terrainH || !W3D.lakeExtent || !onPatch()) return setTimeout(() => start(mine), 700);
    // build right away when this exhibition was asked for, otherwise after the world has settled (keeps first load fast)
    const run = () => { try { build(); } catch (e) { console.error('open-heritage build', e && e.stack || e); } };
    if (mine) run(); else { const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1)); setTimeout(() => idle(run, {timeout: 4000}), 6000); }
  }
  (function attach() {
    const sc = document.querySelector('a-scene'); if (!sc) return setTimeout(attach, 300);
    const mine = !!ALIASES[(QS.get('spot') || '').toLowerCase()];
    if (window.W3D_READY) start(mine); else { const iv = setInterval(() => { if (window.W3D_READY) { clearInterval(iv); start(mine); } }, 400); setTimeout(() => clearInterval(iv), 180000); }
    wireSpots(); arrive();
    const iv2 = setInterval(() => { if (document.getElementById('vrbar')) menus(); }, 1500); setTimeout(() => clearInterval(iv2), 180000);
  })();
  window.FP_OPENHERITAGE = {built: () => !!site, origin: {x: AX, z: AZ}, gy: () => GY, stats: () => Object.assign({}, stats), era: i => setEra(i), go: k => W3D.spots[k] && W3D.spots[k](),
    spots: ['open-heritage', 'keys-to-the-past', 'keys-to-the-present', 'keys-to-the-future', 'open-heritage-entrance']};
})();
