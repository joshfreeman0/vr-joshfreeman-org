/* Raynham Wildlife Trail (Dec 3 2026, the owner t1394u..t1409u): wandering wolf packs, coyotes, rabbits, skunks, opossums, chipmunks, fishers,
   songbirds + woodpeckers, dogs, cats, owls (perched + gliding), Eastern wild turkeys, and fish swimming inside the pond.
   One self-contained module. Procedural low-poly rigs merged per species/variant (vertex colours, ONE shared material), distance-culled and
   capped (nearest ~36 land animals on Quest) so draw calls stay small. Everything walks only on dry ground (raster of live W3D.lakeExtent + the
   smoothed Raynham waterline, dilated one cell) and fish only in water eroded one cell from every shore. No labels except the trailhead
   board; nothing is placed at the private compound or any home (W3D.keepOut + explicit exclusion circles).
   Spot: ?spot=wildlife (also fowling-pond-wildlife, wildlife-trail, animals, pets, owls, turkeys, pond-fish). Debug: FP_WILDLIFE.stats(). */
(function () {
  'use strict';
  const W3D = window.W3D = window.W3D || {};
  const QS = new URLSearchParams(location.search);
  const LITE = !!window.JFVR_LITE;
  const WATER = 16.5;
  const RINGS = [[[-566,803],[-563,801],[-560,800],[-556,799],[-553,799],[-550,799],[-547,800],[-544,801],[-541,803],[-538,806],[-536,810],[-534,814],[-532,819],[-531,824],[-529,830],[-528,837],[-528,845],[-527,852],[-527,859],[-527,867],[-527,875],[-528,883],[-528,891],[-529,899],[-531,907],[-532,914],[-534,920],[-536,926],[-538,930],[-541,935],[-544,938],[-547,941],[-550,943],[-553,944],[-556,945],[-560,945],[-563,944],[-566,943],[-569,941],[-572,938],[-575,935],[-577,931],[-580,927],[-582,922],[-584,916],[-585,910],[-586,904],[-587,897],[-588,890],[-589,883],[-589,876],[-589,869],[-589,862],[-588,855],[-587,849],[-586,842],[-585,835],[-584,829],[-582,824],[-580,819],[-577,815],[-575,811],[-572,808],[-569,805],[-566,803]],[[-1990,-936],[-1973,-937],[-1957,-935],[-1941,-932],[-1927,-926],[-1913,-919],[-1899,-910],[-1887,-899],[-1876,-887],[-1866,-873],[-1857,-859],[-1849,-844],[-1842,-828],[-1837,-810],[-1833,-792],[-1830,-772],[-1826,-753],[-1822,-734],[-1819,-714],[-1814,-695],[-1810,-675],[-1805,-656],[-1800,-636],[-1795,-617],[-1789,-600],[-1782,-585],[-1774,-573],[-1765,-563],[-1756,-556],[-1745,-551],[-1734,-549],[-1721,-549],[-1708,-550],[-1695,-552],[-1681,-555],[-1666,-559],[-1651,-565],[-1636,-571],[-1620,-578],[-1603,-586],[-1586,-594],[-1568,-599],[-1550,-604],[-1531,-608],[-1512,-610],[-1493,-611],[-1472,-611],[-1452,-609],[-1431,-608],[-1410,-607],[-1389,-606],[-1367,-605],[-1346,-605],[-1324,-605],[-1303,-604],[-1281,-604],[-1260,-605],[-1239,-605],[-1219,-607],[-1199,-608],[-1180,-610],[-1161,-612],[-1143,-614],[-1126,-617],[-1107,-620],[-1088,-622],[-1068,-625],[-1047,-628],[-1026,-631],[-1003,-634],[-980,-636],[-957,-639],[-932,-642],[-907,-644],[-882,-646],[-856,-649],[-830,-650],[-803,-652],[-775,-654],[-747,-655],[-721,-657],[-697,-660],[-674,-664],[-653,-669],[-634,-675],[-617,-682],[-602,-689],[-589,-697],[-576,-708],[-565,-719],[-556,-733],[-548,-748],[-541,-765],[-535,-784],[-530,-804],[-527,-827],[-522,-846],[-516,-862],[-507,-874],[-497,-884],[-485,-891],[-471,-894],[-455,-895],[-437,-892],[-421,-888],[-407,-883],[-395,-877],[-385,-870],[-376,-862],[-370,-853],[-365,-843],[-361,-832],[-358,-822],[-354,-813],[-349,-804],[-344,-796],[-338,-790],[-332,-784],[-325,-779],[-318,-775],[-309,-771],[-298,-767],[-286,-763],[-272,-760],[-256,-756],[-239,-753],[-220,-750],[-199,-747],[-179,-746],[-158,-744],[-138,-744],[-118,-745],[-98,-747],[-78,-749],[-58,-752],[-38,-756],[-19,-759],[0,-761],[19,-762],[37,-761],[55,-759],[72,-756],[89,-752],[106,-746],[122,-739],[138,-732],[154,-723],[169,-713],[185,-703],[200,-691],[214,-678],[229,-664],[243,-650],[256,-636],[269,-622],[282,-609],[294,-595],[305,-581],[316,-567],[326,-553],[338,-542],[349,-533],[362,-526],[376,-522],[390,-520],[405,-521],[421,-524],[437,-529],[453,-536],[468,-543],[482,-551],[496,-560],[509,-570],[521,-581],[532,-593],[542,-605],[550,-618],[555,-631],[558,-644],[559,-657],[557,-670],[553,-684],[546,-697],[536,-711],[528,-726],[522,-741],[516,-756],[512,-772],[509,-789],[508,-806],[507,-823],[508,-841],[508,-859],[507,-878],[505,-896],[502,-915],[498,-934],[493,-953],[487,-972],[479,-992],[473,-1010],[469,-1027],[465,-1042],[463,-1056],[462,-1068],[463,-1079],[465,-1089],[468,-1097],[472,-1103],[476,-1106],[482,-1106],[488,-1103],[495,-1097],[503,-1089],[511,-1078],[521,-1064],[529,-1050],[537,-1035],[544,-1020],[550,-1005],[556,-989],[560,-973],[564,-957],[567,-940],[572,-924],[578,-908],[585,-893],[594,-877],[604,-862],[616,-848],[629,-834],[644,-820],[658,-806],[671,-794],[684,-782],[697,-771],[708,-761],[720,-751],[731,-742],[741,-734],[752,-728],[763,-724],[774,-723],[785,-725],[797,-728],[809,-735],[821,-743],[833,-754],[846,-766],[858,-777],[870,-789],[882,-801],[894,-813],[905,-825],[917,-837],[928,-849],[940,-861],[953,-871],[966,-880],[979,-887],[993,-894],[1008,-899],[1023,-903],[1038,-906],[1053,-907],[1068,-907],[1083,-905],[1098,-901],[1112,-896],[1126,-890],[1140,-881],[1153,-872],[1165,-860],[1176,-847],[1186,-832],[1194,-815],[1201,-797],[1207,-777],[1211,-755],[1214,-731],[1217,-707],[1219,-682],[1221,-656],[1223,-630],[1224,-603],[1225,-575],[1225,-547],[1225,-518],[1225,-489],[1223,-460],[1221,-431],[1219,-403],[1216,-374],[1212,-346],[1207,-318],[1202,-291],[1196,-262],[1190,-233],[1183,-203],[1176,-173],[1168,-141],[1160,-109],[1151,-77],[1142,-44],[1133,-10],[1124,24],[1115,57],[1107,92],[1099,126],[1091,160],[1084,195],[1076,229],[1070,264],[1064,298],[1058,331],[1053,365],[1048,398],[1044,430],[1040,463],[1037,494],[1035,524],[1033,551],[1032,575],[1032,596],[1033,615],[1035,631],[1037,645],[1040,656],[1044,664],[1050,668],[1057,668],[1064,664],[1073,657],[1083,646],[1095,632],[1107,614],[1118,596],[1129,578],[1138,561],[1146,543],[1154,526],[1160,509],[1165,492],[1169,476],[1174,461],[1178,449],[1182,439],[1187,432],[1192,426],[1197,423],[1202,422],[1207,424],[1211,427],[1215,431],[1217,437],[1219,445],[1219,454],[1219,465],[1218,477],[1216,491],[1213,505],[1209,520],[1205,536],[1200,552],[1194,568],[1187,585],[1180,603],[1171,621],[1163,639],[1153,656],[1143,673],[1133,690],[1122,706],[1111,722],[1099,737],[1086,753],[1074,769],[1061,787],[1049,806],[1037,826],[1024,847],[1012,870],[999,894],[987,919],[975,944],[963,969],[952,994],[941,1019],[930,1044],[920,1069],[911,1094],[901,1119],[891,1143],[880,1167],[869,1190],[856,1213],[843,1236],[829,1258],[814,1279],[799,1300],[783,1320],[768,1340],[752,1360],[736,1380],[721,1399],[705,1417],[690,1436],[674,1454],[659,1471],[645,1487],[631,1502],[617,1516],[604,1528],[592,1540],[580,1551],[568,1561],[558,1569],[549,1574],[541,1578],[535,1581],[529,1581],[525,1579],[521,1575],[519,1570],[519,1564],[520,1557],[522,1550],[526,1542],[532,1534],[539,1526],[548,1516],[559,1507],[570,1496],[581,1484],[594,1470],[607,1456],[620,1440],[634,1423],[649,1405],[665,1385],[680,1366],[696,1346],[712,1327],[727,1307],[743,1288],[758,1269],[774,1249],[789,1230],[803,1209],[816,1188],[827,1165],[837,1141],[846,1117],[853,1091],[858,1064],[862,1037],[867,1008],[873,978],[879,947],[885,915],[893,882],[901,848],[910,813],[919,777],[927,741],[935,705],[941,669],[947,633],[952,597],[956,560],[959,524],[961,488],[963,452],[966,417],[969,382],[973,347],[977,313],[981,279],[986,245],[991,212],[997,179],[1003,145],[1009,112],[1016,79],[1023,45],[1031,12],[1039,-21],[1047,-55],[1055,-88],[1063,-120],[1070,-153],[1078,-184],[1085,-216],[1091,-247],[1098,-278],[1104,-309],[1110,-336],[1115,-360],[1120,-382],[1125,-400],[1129,-415],[1133,-426],[1137,-435],[1140,-441],[1142,-448],[1144,-458],[1146,-471],[1147,-485],[1147,-502],[1147,-521],[1147,-543],[1146,-566],[1145,-589],[1143,-610],[1141,-630],[1139,-649],[1137,-666],[1134,-682],[1131,-697],[1128,-711],[1124,-724],[1120,-737],[1114,-748],[1108,-758],[1101,-768],[1093,-776],[1085,-784],[1075,-791],[1066,-796],[1056,-800],[1047,-802],[1037,-802],[1027,-800],[1017,-796],[1006,-791],[996,-784],[986,-776],[975,-768],[965,-758],[955,-748],[944,-737],[934,-724],[924,-711],[913,-697],[903,-684],[894,-671],[885,-659],[877,-647],[869,-636],[862,-625],[855,-615],[849,-605],[842,-595],[836,-584],[829,-572],[821,-559],[814,-546],[806,-532],[798,-518],[790,-502],[782,-488],[775,-475],[768,-463],[762,-452],[756,-442],[751,-433],[746,-425],[742,-418],[737,-410],[732,-401],[727,-392],[720,-381],[714,-370],[706,-358],[699,-345],[690,-331],[682,-317],[673,-302],[665,-287],[656,-272],[647,-256],[638,-240],[629,-224],[619,-207],[610,-191],[602,-174],[594,-157],[586,-141],[578,-124],[571,-107],[565,-91],[559,-74],[552,-56],[546,-37],[539,-16],[532,6],[526,30],[519,55],[511,81],[504,109],[497,137],[489,164],[482,190],[474,217],[466,243],[458,269],[450,294],[441,319],[433,343],[423,366],[413,388],[403,408],[392,428],[381,447],[369,465],[356,481],[344,498],[331,515],[318,531],[304,548],[290,565],[276,581],[262,598],[248,615],[233,630],[218,645],[202,659],[187,673],[171,685],[155,696],[139,707],[122,717],[105,725],[86,731],[67,735],[47,738],[26,739],[4,738],[-19,736],[-43,732],[-67,728],[-90,726],[-113,724],[-136,722],[-159,721],[-181,721],[-203,722],[-225,724],[-245,725],[-264,726],[-281,728],[-296,729],[-310,731],[-323,732],[-333,733],[-343,735],[-352,736],[-361,737],[-371,739],[-380,740],[-389,742],[-399,743],[-408,744],[-417,746],[-427,747],[-435,747],[-444,747],[-452,746],[-460,745],[-468,743],[-476,741],[-483,738],[-490,735],[-498,732],[-506,728],[-514,724],[-523,719],[-532,714],[-541,709],[-550,703],[-560,698],[-569,692],[-579,686],[-589,679],[-599,673],[-609,666],[-619,660],[-629,653],[-640,646],[-651,640],[-662,634],[-674,628],[-685,623],[-697,618],[-709,614],[-722,610],[-734,606],[-747,602],[-760,599],[-773,597],[-786,594],[-799,592],[-812,590],[-826,589],[-839,589],[-852,590],[-865,592],[-877,595],[-889,600],[-901,606],[-913,613],[-924,622],[-936,629],[-947,637],[-958,643],[-969,650],[-980,655],[-990,661],[-1001,665],[-1011,669],[-1023,674],[-1035,678],[-1049,682],[-1064,686],[-1080,690],[-1098,694],[-1116,699],[-1136,703],[-1156,707],[-1176,711],[-1197,714],[-1217,718],[-1238,721],[-1260,724],[-1281,727],[-1303,730],[-1323,731],[-1342,732],[-1360,731],[-1376,729],[-1390,725],[-1404,721],[-1415,715],[-1426,708],[-1436,703],[-1446,700],[-1456,698],[-1466,698],[-1476,700],[-1485,703],[-1495,708],[-1504,715],[-1514,722],[-1525,728],[-1537,733],[-1550,738],[-1564,742],[-1579,746],[-1595,749],[-1611,752],[-1627,753],[-1642,753],[-1656,751],[-1669,748],[-1681,742],[-1692,736],[-1702,728],[-1711,718],[-1719,706],[-1726,691],[-1732,674],[-1736,655],[-1739,633],[-1740,609],[-1740,582],[-1739,553],[-1738,525],[-1737,498],[-1735,472],[-1734,447],[-1732,423],[-1730,400],[-1728,378],[-1726,357],[-1724,337],[-1722,318],[-1719,300],[-1717,282],[-1714,266],[-1711,250],[-1708,236],[-1705,222],[-1703,208],[-1703,195],[-1704,182],[-1707,170],[-1711,157],[-1716,146],[-1723,134],[-1732,123],[-1741,112],[-1750,100],[-1761,89],[-1772,77],[-1785,65],[-1798,53],[-1811,40],[-1826,28],[-1841,16],[-1856,4],[-1873,-8],[-1889,-20],[-1906,-32],[-1924,-43],[-1942,-55],[-1961,-66],[-1979,-77],[-1996,-89],[-2012,-101],[-2028,-114],[-2042,-126],[-2056,-140],[-2070,-153],[-2082,-167],[-2093,-181],[-2101,-195],[-2108,-210],[-2114,-224],[-2117,-239],[-2118,-254],[-2118,-269],[-2116,-284],[-2117,-298],[-2119,-311],[-2125,-323],[-2132,-333],[-2143,-343],[-2155,-351],[-2171,-357],[-2188,-363],[-2205,-369],[-2221,-376],[-2236,-384],[-2250,-392],[-2263,-401],[-2275,-411],[-2286,-421],[-2297,-432],[-2305,-445],[-2313,-458],[-2318,-473],[-2322,-489],[-2325,-506],[-2326,-524],[-2326,-544],[-2324,-565],[-2320,-586],[-2316,-607],[-2310,-627],[-2304,-648],[-2296,-669],[-2287,-690],[-2276,-711],[-2265,-731],[-2253,-751],[-2240,-771],[-2227,-789],[-2213,-806],[-2198,-823],[-2183,-838],[-2167,-853],[-2150,-867],[-2134,-880],[-2116,-891],[-2099,-901],[-2081,-910],[-2064,-918],[-2045,-925],[-2027,-930],[-2008,-934],[-1990,-936]]];            // smoothed Raynham waterline snapshot (metres, world x/z), used together with the live lake mask
  const ZONES = [[800,-320],[1120,-480],[1000,-120],[880,-600],[720,-120],[-200,-920],[-1480,-680],[-880,-960],[360,-960],[-600,-720],[-1240,-960],[80,-800],[720,80],[480,480],[680,320],[560,-40],[-1040,680],[-1880,440],[-720,640],[-1760,680],[-880,640],[-1880,600],[-1840,520],[-1800,600],[-2320,-200],[-2360,320],[-1920,0],[-2240,760],[-2200,80],[-2040,-1040],[-2360,-680],[-1640,-1080],[-1800,-760],[-2360,-1080],[-920,1040],[-1480,1200],[-1960,1120],[360,680],[-200,880],[-520,1120],[80,760]];            // dry wander anchors around the pond, woods, Bank Hill and shores
  const SPOT = {x: 720, z: -100, yaw: 85};   // refined after the water raster exists: a lawn ~40 m inland from the nearest shore, facing the water
  const KEY = 'wildlife', LABEL = 'Raynham Wildlife Trail';
  const NAMES = ['wildlife', 'fowling-pond-wildlife', 'wildlife-trail', 'pond-wildlife', 'animals', 'pets', 'owls', 'turkeys', 'pond-fish'];
  const CAP = LITE ? 34 : 64, CAPF = LITE ? 36 : 64, VIS = LITE ? 85 : 130, VISF = LITE ? 55 : 80, VISO = LITE ? 170 : 240;
  const stats = {built: false, buildMs: 0, ents: 0, uniqueGeos: 0, uniqueTris: 0, counts: {}, trisPer: {}, visible: 0, visFish: 0, grid: {}};
  let T = null, root = null, MAT = null, FMAT = null, building = false, scn = null;
  let seed = 20261203; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)], TAU = Math.PI * 2;
  const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const gH = (x, z) => { const h = W3D.terrainH(x, z); return isFinite(h) ? h : WATER + 2; };

  /* ---------------- merged vertex-coloured geometry kit ---------------- */
  const PR = {};
  function prim(t) { if (PR[t]) return PR[t]; let g;
    if (t === 'b') g = new T.BoxGeometry(1, 1, 1); else if (t === 's') g = new T.SphereGeometry(0.5, 6, 4); else if (t === 'c') g = new T.ConeGeometry(0.5, 1, 6, 1);
    else if (t === 'y') g = new T.CylinderGeometry(0.5, 0.5, 1, 6, 1); else g = new T.OctahedronGeometry(0.5);
    return (PR[t] = g.index ? g.toNonIndexed() : g); }
  const _m = () => ({m: null, v: null, q: null, e: null, s: null});
  let TMP = null;
  class Bld {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(t, x, y, z, sx, sy, sz, col, rx, ry, rz) {
      if (!TMP) TMP = {m: new T.Matrix4(), v: new T.Vector3(), q: new T.Quaternion(), e: new T.Euler(), s: new T.Vector3()};
      TMP.v.set(x, y, z); TMP.e.set(rx || 0, ry || 0, rz || 0, 'XYZ'); TMP.q.setFromEuler(TMP.e); TMP.s.set(sx, sy, sz); TMP.m.compose(TMP.v, TMP.q, TMP.s);
      const g = prim(t).clone(); g.applyMatrix4(TMP.m); const P = g.attributes.position.array, N = g.attributes.normal.array, k = new T.Color(col);
      for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(k.r, k.g, k.b); }
      g.dispose(); return this; }
    add2(t, x, y, z, sx, sy, sz, col, rx, ry, rz) { this.add(t, x, y, z, sx, sy, sz, col, rx, ry, rz); return this.add(t, x, y, -z, sx, sy, sz, col, -(rx || 0), -(ry || 0), rz); }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); g.userData.tris = this.p.length / 9; stats.uniqueGeos++; stats.uniqueTris += g.userData.tris; return g; }
  }
  const geoTris = g => (g && g.userData && g.userData.tris) || 0;

  /* tail: ellipsoid pair from the pivot (origin) backwards at angle u above horizontal */
  function tailInto(b, ox, oy, oz, t) { const u = t.up || 0, len = t.len, r = t.r, d = Math.PI - u, cx = Math.cos(u), sy = Math.sin(u);
    b.add('s', ox - cx * len * 0.5, oy + sy * len * 0.5, oz, len, r * 2, r * 2 * (t.flat || 1), t.col, 0, 0, d);
    if (t.tip) b.add('s', ox - cx * len * 0.9, oy + sy * len * 0.9, oz, len * 0.28, r * 1.5, r * 1.5 * (t.flat || 1), t.tip, 0, 0, d);
    if (t.base) b.add('s', ox - cx * len * 0.2, oy + sy * len * 0.2, oz, len * 0.3, r * 2.1, r * 2.1, t.base, 0, 0, d); }

  /* four-legged animal: body (head, ears, markings) + two diagonal leg pairs + optional swishing tail */
  function quad(s) {
    const L = s.L, H = s.H, W = s.W, lh = s.lh, hs = s.hs, sn = s.sn, by = lh + H * 0.5, lr = s.lr || Math.max(0.018, Math.min(0.05, L * 0.05));
    const b = new Bld(), hx = L * 0.5 + hs * 0.1, hy = by + H * (s.neck === undefined ? 0.3 : s.neck);
    b.add('s', 0, by, 0, L, H, W, s.body);
    b.add('s', L * 0.05, by - H * 0.22, 0, L * 0.82, H * 0.62, W * 0.92, s.belly || s.body);
    b.add('s', L * 0.36, by + H * 0.18, 0, L * 0.32, H * 0.85, W * 0.78, s.chest || s.body);
    b.add('s', hx, hy, 0, hs * 1.1, hs * 0.95, hs * 0.92, s.head || s.body);
    if (sn > 0) { b.add('b', hx + hs * 0.55 + sn * 0.25, hy - hs * 0.12, 0, sn, hs * 0.4, hs * 0.42, s.muzzle || s.head || s.body); b.add('b', hx + hs * 0.55 + sn * 0.78, hy - hs * 0.02, 0, hs * 0.14, hs * 0.14, hs * 0.24, s.nose || 0x161616); }
    else b.add('b', hx + hs * 0.5, hy - hs * 0.08, 0, hs * 0.14, hs * 0.14, hs * 0.2, s.nose || 0x161616);
    b.add2('b', hx + hs * 0.3, hy + hs * 0.16, hs * 0.37, hs * 0.1, hs * 0.1, hs * 0.07, s.eye || 0x16100a);
    const ec = s.earc || s.head || s.body, e = s.ear;
    if (e === 'point') b.add2('c', hx - hs * 0.08, hy + hs * 0.66, hs * 0.28, hs * 0.3, hs * (s.eh || 0.55), hs * 0.2, ec, 0, 0, 0);
    else if (e === 'tall') b.add2('b', hx - hs * 0.2, hy + hs * 0.9, hs * 0.2, hs * 0.14, hs * 0.9, hs * 0.1, ec, 0, 0, 0.08);
    else if (e === 'float') b.add2('b', hx - hs * 0.1, hy + hs * 0.05, hs * 0.55, hs * 0.38, hs * 0.55, hs * 0.08, ec, 0, 0, 0.12);
    else if (e === 'fold') b.add2('b', hx - hs * 0.05, hy + hs * 0.38, hs * 0.38, hs * 0.3, hs * 0.26, hs * 0.1, ec, 0, 0, -0.3);
    else if (e === 'round') b.add2('s', hx - hs * 0.1, hy + hs * 0.5, hs * 0.34, hs * 0.26, hs * 0.26, hs * 0.1, ec);
    if (s.extra) s.extra(b, {L, H, W, lh, by, hx, hy, hs, lr});
    const la = new Bld(), lb = new Bld(), wz = W * 0.3, fx = L * 0.3, hxl = -L * 0.3;
    const leg = (B, x, z, col) => { B.add('b', x, lh / 2 + lh * 0.04, z, lr * 2, lh * 0.92, lr * 2, col); B.add('b', x + lr * 0.5, lh * 0.07, z, lr * 2.7, lh * 0.16, lr * 2.5, s.paw || col); };
    let geoA = null, geoB = null;
    if (s.stubs) { for (const sx of [fx, hxl]) for (const sz of [wz, -wz]) b.add('b', sx, lh / 2, sz, lr * 2.2, lh, lr * 2.2, s.leg || s.body); }
    else { leg(la, fx, wz, s.legf || s.leg || s.body); leg(la, hxl, -wz, s.legb || s.leg || s.body); leg(lb, fx, -wz, s.legf || s.leg || s.body); leg(lb, hxl, wz, s.legb || s.leg || s.body); }
    const piv = [-L * 0.46, by + H * (s.tailH === undefined ? 0.28 : s.tailH), 0]; let tg = null;
    if (s.tail) { if (s.tailStatic) tailInto(b, piv[0], piv[1], 0, s.tail); else { const tb = new Bld(); tailInto(tb, 0, 0, 0, s.tail); tg = tb.geo(); } }
    if (s.stubTail) b.add('s', piv[0] - s.stubTail * 0.4, piv[1], 0, s.stubTail, s.stubTail * 0.8, s.stubTail * 0.8, s.stubCol || s.body);
    return {body: b.geo(), la: s.stubs ? null : la.geo(), lb: s.stubs ? null : lb.geo(), tail: tg, piv, lh};
  }
  /* two-segment wing pair; a = raise angle of the inner wing (rad, + up), outer tip flexes 1.3x */
  function wingPair(B, y0, sp, ch, a, c1, c2, th) { const h = sp * 0.25, b2 = a * 1.3; th = th || 0.02;
    for (const sg of [1, -1]) {
      B.add('b', 0, y0 + h * Math.sin(a), sg * h * Math.cos(a), ch, th, h * 2, c1, -sg * a, 0, 0);
      B.add('b', -ch * 0.05, y0 + 2 * h * Math.sin(a) + h * Math.sin(b2), sg * (2 * h * Math.cos(a) + h * Math.cos(b2)), ch * 0.72, th, h * 2, c2, -sg * b2, 0, 0); } }
  /* small bird: folded-wing body (head, beak, tail, legs) + three wing poses for flight */
  function bird(s) {
    const L = s.L, H = s.H, W = s.W || H * 0.8, lh = s.lh || L * 0.22, by = lh + H * 0.5, b = new Bld();
    b.add('s', 0, by, 0, L, H, W, s.body);
    b.add('s', L * 0.12, by - H * 0.18, 0, L * 0.7, H * 0.7, W * 0.88, s.belly || s.body);
    if (s.breast) b.add('s', L * 0.2, by - H * 0.02, 0, L * 0.45, H * 0.78, W * 0.9, s.breast);
    const hx = L * 0.42, hy = by + H * 0.36, hs = s.hs || H * 0.78;
    b.add('s', hx, hy, 0, hs, hs * 0.95, hs * 0.9, s.head || s.body);
    if (s.cap) b.add('s', hx - hs * 0.04, hy + hs * 0.2, 0, hs * 0.92, hs * 0.55, hs * 0.86, s.cap);
    b.add('c', hx + hs * 0.72, hy - hs * 0.06, 0, hs * 0.26, hs * (s.bl || 0.55), hs * 0.26, s.beak || 0xb08a40, 0, 0, -Math.PI / 2);
    b.add2('b', hx + hs * 0.25, hy + hs * 0.12, hs * 0.4, hs * 0.14, hs * 0.14, hs * 0.08, s.eye || 0x0c0c0c);
    if (s.crest) b.add('c', hx - hs * 0.28, hy + hs * 0.62, 0, hs * 0.42, hs * 0.75, hs * 0.18, s.crest, 0, 0, 0.55);
    if (s.mask) b.add('b', hx + hs * 0.5, hy - hs * 0.08, 0, hs * 0.3, hs * 0.42, hs * 0.5, s.mask);
    b.add('b', -L * 0.5, by + H * 0.05, 0, L * 0.5, H * 0.1, W * 0.55, s.tail || s.body, 0, 0, -0.22);
    b.add2('s', -L * 0.02, by + H * 0.04, W * 0.44, L * 0.68, H * 0.5, W * 0.14, s.wing || s.body);
    if (s.extra) s.extra(b, {L, H, W, by, hx, hy, hs});
    b.add2('b', 0, lh / 2, W * 0.16, L * 0.04, lh, L * 0.04, s.legc || 0x6b5a48);
    const wb = ph => { const w = new Bld(); wingPair(w, by + H * 0.3, s.span || L * 2.2, s.chord || L * 0.5, ph, s.wing || s.body, s.wing2 || s.wing || s.body, 0.012); return w.geo(); };
    return {body: b.geo(), wings: [wb(0.7), wb(0), wb(-0.7)], lh, by, hx, hy};
  }

  /* owl: perched body + turning head (2 meshes), and a gliding rig (body + 3 wing poses) */
  function owl(s) {
    const h = s.h, w = h * 0.5, B = new Bld(), Hd = new Bld(), F = [new Bld(), new Bld(), new Bld()];
    B.add('s', 0, h * 0.38, 0, w * 0.82, h * 0.76, w * 0.78, s.body);
    B.add('s', w * 0.13, h * 0.36, 0, w * 0.5, h * 0.66, w * 0.72, s.belly);
    for (let i = 0; i < (s.bars || 0); i++) B.add('b', w * 0.4, h * 0.56 - i * h * 0.1, 0, w * 0.05, h * 0.03, w * 0.52 - i * w * 0.02, s.bar);
    for (let i = 0; i < (s.flecks || 0); i++) B.add('b', rr(-w * 0.3, w * 0.3), h * rr(0.2, 0.6), (rnd() < 0.5 ? 1 : -1) * w * rr(0.28, 0.38), w * 0.07, h * 0.04, w * 0.05, s.fleck);
    B.add2('s', -w * 0.1, h * 0.4, w * 0.34, w * 0.58, h * 0.64, w * 0.15, s.wing);
    B.add('b', -w * 0.34, h * 0.1, 0, w * 0.34, h * 0.3, w * 0.36, s.tailc || s.wing, 0, 0, 0.35);
    B.add2('b', w * 0.15, h * 0.035, w * 0.15, w * 0.26, h * 0.07, w * 0.1, s.feet || s.belly);
    const head = (Q, ox, oy, oz) => {
      Q.add('s', ox, oy + h * 0.1, oz, w * 0.98, h * 0.4, w * 1.0, s.head);
      Q.add2('s', ox + w * 0.36, oy + h * 0.1, oz + w * 0.2, w * 0.12, h * 0.34, w * 0.38, s.disc);
      if (s.heart) { Q.add('s', ox + w * 0.42, oy + h * 0.0, oz, w * 0.1, h * 0.2, w * 0.2, s.disc); Q.add2('b', ox + w * 0.43, oy + h * 0.26, oz + w * 0.06, w * 0.05, h * 0.08, w * 0.12, s.head, 0, 0, 0); }
      Q.add2('s', ox + w * 0.44, oy + h * 0.14, oz + w * 0.2, w * 0.12, h * (s.eyeh || 0.1), w * (s.eyew || 0.12), s.eye);
      Q.add('c', ox + w * 0.52, oy + h * 0.06, oz, w * 0.11, h * 0.1, w * 0.11, s.beak, 0, 0, -Math.PI / 2);
      if (s.tufts) Q.add2('c', ox - w * 0.06, oy + h * 0.4, oz + w * 0.3, w * 0.17, h * 0.27, w * 0.17, s.tuft, 0, 0, 0.18);
      if (s.throat) Q.add('b', ox + w * 0.38, oy - h * 0.1, oz, w * 0.08, h * 0.07, w * 0.22, s.throat);
    };
    head(Hd, 0, 0, 0);
    const sp = s.span;
    const fly = (ph, k) => { const Q = F[k], fl = h * 0.95;
      Q.add('s', 0, 0, 0, fl, h * 0.34, w * 0.78, s.body); Q.add('s', w * 0.15, -h * 0.07, 0, fl * 0.7, h * 0.24, w * 0.74, s.belly);
      head(Q, fl * 0.5 + w * 0.05, h * 0.0, 0); Q.add('b', -fl * 0.55, 0, 0, fl * 0.35, h * 0.05, w * 0.5, s.tailc || s.wing, 0, 0, 0.0);
      wingPair(Q, h * 0.1, sp, sp * 0.2, ph, s.wing, s.wing2 || s.wing, 0.016); };
    fly(0.45, 0); fly(0.06, 1); fly(-0.5, 2);
    return {body: B.geo(), head: Hd.geo(), fly: F.map(q => q.geo()), neck: [0, h * 0.78, 0], h};
  }
  const OWLS = {
    horned: {h: 0.55, span: 1.35, body: 0x7a5a3a, belly: 0xcdb48e, bar: 0x4e3826, flecks: 8, fleck: 0x3c2a1c, bars: 4, wing: 0x6a4c30, wing2: 0x4e3826, head: 0x86643f, disc: 0xb9814f, eye: 0xf2b21a, beak: 0x2a221a, tuft: 0x4a3322, tufts: 1, throat: 0xf3efe4, eyew: 0.14, eyeh: 0.12},
    barred: {h: 0.5, span: 1.05, body: 0x8a7254, belly: 0xe3d8bf, bar: 0x4c3a28, bars: 4, flecks: 10, fleck: 0xeee4cc, wing: 0x7c6446, wing2: 0x5a4630, head: 0x8d7557, disc: 0xcfc2a8, eye: 0x15100c, beak: 0xe2b83a, eyew: 0.15, eyeh: 0.14},
    snowy: {h: 0.58, span: 1.5, body: 0xf3f3f0, belly: 0xfbfbf8, bar: 0x3a3a3c, bars: 2, flecks: 14, fleck: 0x3c3c3e, wing: 0xecece8, wing2: 0xd6d6d2, head: 0xf8f8f5, disc: 0xffffff, eye: 0xf0c81e, beak: 0x141414, feet: 0xe6e6e2, eyew: 0.13, eyeh: 0.12},
    barn: {h: 0.38, span: 0.98, body: 0xc99a58, belly: 0xf6f0e2, bar: 0xa5a29a, bars: 0, flecks: 10, fleck: 0x9c9a94, wing: 0xc2924f, wing2: 0xa5a29a, head: 0xd0a461, disc: 0xfaf6ea, heart: 1, eye: 0x120d0a, beak: 0xe6dcc2, eyew: 0.08, eyeh: 0.08, feet: 0xf0e8d4}
  };
  /* wild turkey: tom (fan tail toggle) or hen */
  function turkey(tom) {
    const L = 0.62, H = 0.36, W = 0.3, lh = 0.34, y0 = lh + H * 0.5, b = new Bld(), la = new Bld(), lb = new Bld();
    b.add('s', 0, y0, 0, L, H, W, tom ? 0x2e2218 : 0x4a3626);
    b.add2('s', -L * 0.05, y0 + H * 0.18, W * 0.2, L * 0.55, H * 0.42, W * 0.12, tom ? 0x7a5320 : 0x6a5236);
    b.add('s', -L * 0.02, y0 + H * 0.38, 0, L * 0.6, H * 0.2, W * 0.55, tom ? 0x24483a : 0x5c4a30);
    b.add('s', L * 0.28, y0 - H * 0.05, 0, L * 0.42, H * 0.82, W * 0.88, tom ? 0x261b12 : 0x594530);
    b.add('y', L * 0.5, y0 + H * 0.65, 0, 0.055, 0.3, 0.055, 0x9fb0d4, 0, 0, -0.32);
    b.add('s', L * 0.62, y0 + H * 0.95, 0, 0.1, 0.09, 0.09, 0xa9bde6);
    b.add('c', L * 0.69, y0 + H * 0.92, 0, 0.04, 0.05, 0.04, 0x3a3028, 0, 0, -Math.PI / 2);
    b.add('b', L * 0.64, y0 + H * 0.77, 0, 0.035, 0.07, 0.03, 0xd0242a);
    b.add('b', L * 0.68, y0 + H * 1.03, 0, 0.03, 0.07, 0.02, 0xc82020);
    b.add2('b', L * 0.64, y0 + H * 0.98, 0.04, 0.02, 0.02, 0.02, 0x101010);
    if (tom) b.add('b', L * 0.47, y0 - H * 0.2, 0, 0.025, 0.18, 0.02, 0x0c0c0c, 0, 0, 0.1);
    const fold = new Bld();
    const wedge = Q => { Q.add('b', -L * 0.56, y0 + H * 0.12, 0, L * 0.5, H * 0.14, W * 0.55, tom ? 0x3a2a1a : 0x5a4026, 0, 0, 0.3); Q.add('b', -L * 0.62, y0 + H * 0.2, 0, L * 0.1, H * 0.15, W * 0.55, 0x1a120a, 0, 0, 0.3); Q.add('b', -L * 0.82, y0 + H * 0.25, 0, L * 0.12, H * 0.14, W * 0.52, 0xc9a56a, 0, 0, 0.3); };
    let tfold = null, tfan = null;
    if (tom) { wedge(fold); tfold = fold.geo(); const fan = new Bld(), px = -L * 0.48, py = y0 + H * 0.2;
      for (let i = 0; i < 11; i++) { const th = (i - 5) / 5 * 1.25, cs = Math.cos(th), sn = Math.sin(th);
        for (const [o, len, col] of [[0.14, 0.28, 0x6a4020], [0.31, 0.07, 0x1a1008], [0.405, 0.1, 0xd6b27a]]) fan.add('b', px - 0.04, py + cs * (0.12 + o), sn * (0.12 + o), 0.012, len, 0.075, col, th, 0, 0); }
      fan.add('b', px, py + 0.04, 0, 0.1, 0.12, 0.2, 0x3a2a1a); tfan = fan.geo(); }
    else wedge(b);
    const lg = (Q, z) => { Q.add('b', 0, lh * 0.5, z, 0.035, lh, 0.035, 0xb48b7a); Q.add('b', 0.04, 0.02, z, 0.13, 0.04, 0.05, 0xa57c6c); };
    lg(la, W * 0.2); lg(lb, -W * 0.2);
    return {body: b.geo(), la: la.geo(), lb: lb.geo(), tfold, tfan};
  }
  /* fish: body along +x, ~1 m long; scaled per species/individual */
  function fish(s) {
    const L = 1, H = s.H, W = s.W || H * 0.5, b = new Bld();
    b.add('s', 0, 0, 0, L, H, W, s.body);
    b.add('s', L * 0.04, -H * 0.2, 0, L * 0.86, H * 0.55, W * 0.96, s.belly);
    b.add('s', -L * 0.02, H * 0.26, 0, L * 0.8, H * 0.38, W * 0.98, s.back || s.body);
    if (s.stripe) b.add2('s', L * 0.0, H * 0.02, W * 0.4, L * 0.78, H * 0.14, W * 0.1, s.stripe);
    if (s.bars) for (let i = 0; i < s.bars; i++) b.add('b', L * (0.22 - i * 0.13), H * 0.12, 0, L * 0.05, H * 0.7, W * 1.02, s.barc);
    if (s.spots) for (let i = 0; i < s.spots; i++) b.add2('b', L * (0.3 - i * 0.12), H * (0.15 - (i % 2) * 0.2), W * 0.46, L * 0.04, H * 0.07, W * 0.05, s.spotc);
    b.add('b', -L * 0.6, 0, 0, L * 0.05, H * (s.tail || 1.0), W * 0.16, s.fin, 0, 0, 0);
    b.add('c', -L * 0.5, 0, 0, H * 0.4, L * 0.16, W * 0.12, s.fin, 0, 0, Math.PI / 2);
    b.add('c', -L * 0.02, H * 0.56, 0, L * 0.26, H * 0.34, W * 0.06, s.dorsal || s.fin);
    b.add2('b', L * 0.2, -H * 0.3, W * 0.5, L * 0.12, H * 0.04, W * 0.2, s.fin, 0.4, 0, 0);
    b.add2('b', L * 0.38, H * 0.12, W * 0.45, L * 0.05, H * 0.1, W * 0.06, s.eye || 0x0a0a0a);
    if (s.gill) b.add2('s', L * 0.3, H * 0.0, W * 0.45, L * 0.06, H * 0.16, W * 0.05, s.gill);
    return b.geo();
  }
  const FISH = [
    {id: 'bass', n: 9, len: 0.42, H: 0.26, body: 0x6b7a3e, belly: 0xd8d8b8, back: 0x4a5a28, stripe: 0x2a3418, fin: 0x5a6a30, dorsal: 0x6a7a3a, depth: [0.28, 0.55]},
    {id: 'brook trout', n: 6, len: 0.34, H: 0.2, body: 0x5a6a48, belly: 0xe2742c, back: 0x3c4a30, spots: 5, spotc: 0xe8d8a0, fin: 0xd8641e, depth: [0.22, 0.5]},
    {id: 'rainbow trout', n: 6, len: 0.4, H: 0.19, body: 0xb8c4c4, belly: 0xf0f2ee, back: 0x6a7c6a, stripe: 0xd0606e, spots: 4, spotc: 0x2a2a2a, fin: 0x9aa8a6, depth: [0.2, 0.5]},
    {id: 'yellow perch', n: 9, len: 0.24, H: 0.24, body: 0xc8c050, belly: 0xe8e4a0, back: 0x8a8a30, bars: 5, barc: 0x3c3c1c, fin: 0xe07a24, dorsal: 0x6a6a2a, depth: [0.22, 0.5]},
    {id: 'bluegill', n: 11, len: 0.18, H: 0.38, body: 0x6a8a58, belly: 0xe89a3a, back: 0x44603a, bars: 4, barc: 0x3a5230, fin: 0x7a9a68, gill: 0x14202a, depth: [0.2, 0.45]},
    {id: 'chain pickerel', n: 5, len: 0.6, H: 0.13, body: 0x7a8a4a, belly: 0xe6e4c0, back: 0x4a5a2c, bars: 6, barc: 0x2e3a1c, fin: 0x6c7c3c, depth: [0.25, 0.55]},
    {id: 'carp', n: 5, len: 0.72, H: 0.3, body: 0xb08a3a, belly: 0xe2cc8e, back: 0x7a6226, fin: 0xa8742a, dorsal: 0x8a6a2a, depth: [0.3, 0.6]},
    {id: 'golden shiner', n: 14, len: 0.13, H: 0.2, body: 0xdcc060, belly: 0xf4efe0, back: 0x9a8a40, stripe: 0xf0e8b8, fin: 0xe8d890, depth: [0.15, 0.4]}
  ];
  /* perch props: dead snags, posts, stone ledges. slots: [x,y,z,type] type top/branch/trunk */
  function snag(tall) { const b = new Bld(), H = tall, slots = [], bark = 0x6b5b4a, dk = 0x544636;
    b.add('y', 0, H * 0.5, 0, 0.5, H, 0.5, bark); b.add('y', 0, H * 0.5, 0, 0.35, H * 1.0, 0.35, dk);
    b.add('c', 0, H + 0.2, 0, 0.3, 0.5, 0.3, bark);
    slots.push([0, H + 0.4, 0, 'top']);
    const nb = tall > 5 ? 3 : 2; for (let i = 0; i < nb; i++) { const a = i * 2.2 + 0.6, y = H * (0.55 + 0.14 * i), len = 1.4 + 0.3 * i, sx = Math.cos(a), sz = Math.sin(a);
      b.add('y', sx * len * 0.5, y + len * 0.15, sz * len * 0.5, 0.12, len, 0.12, bark, sz > 0 ? -1.2 : 1.2, 0, sx > 0 ? -1.2 : 1.2);
      slots.push([sx * len * 0.92, y + len * 0.28, sz * len * 0.92, 'branch']); }
    for (let i = 0; i < 3; i++) slots.push([0.27, H * (0.3 + i * 0.16), 0, 'trunk']);
    return {geo: b.geo(), slots}; }
  function post() { const b = new Bld(); b.add('b', 0, 0.8, 0, 0.18, 1.6, 0.18, 0x6f5b43); b.add('b', 0, 1.62, 0, 0.24, 0.05, 0.24, 0x5a4833); return {geo: b.geo(), slots: [[0, 1.67, 0, 'top']]}; }
  function ledge() { const b = new Bld(); b.add('b', 0, 0.35, 0, 2.4, 0.7, 0.8, 0x8d8a82); b.add('b', 0.2, 0.74, 0, 2.2, 0.08, 0.9, 0xa19e96); b.add('b', 0.9, 0.9, 0.1, 0.5, 0.3, 0.4, 0x7f7c75); return {geo: b.geo(), slots: [[-0.6, 0.8, 0, 'top'], [0.5, 0.8, 0.0, 'top'], [0.9, 1.1, 0.1, 'top']]}; }

  /* ---------------- species table ---------------- */
  const stripeX = (col, cols, o) => (b, d) => { for (const z of o) b.add('s', 0, d.by + d.H * 0.46, z * d.W, d.L * 0.8, d.H * 0.12, d.W * 0.18, col); };
  const WOLF = (id, c) => ({id, kind: 'wolf', q: Object.assign({L: 1.15, H: 0.44, W: 0.32, lh: 0.5, hs: 0.27, sn: 0.2, ear: 'point', eh: 0.6, lr: 0.058, neck: 0.18, tail: {len: 0.6, r: 0.1, up: -0.55}, eye: 0xd9a21b,
    extra: (b, d) => { b.add('s', 0, d.by + d.H * 0.34, 0, d.L * 0.55, d.H * 0.4, d.W * 0.8, c.saddle); b.add2('b', d.hx + d.hs * 0.18, d.hy - d.hs * 0.18, d.hs * 0.46, d.hs * 0.34, d.hs * 0.3, d.hs * 0.08, c.cheek); } }, c.q),
    sc: [0.95, 1.1], speed: 1.5, stride: 8, bob: 0.025, wag: [0.2, 1.2], w: [2, 8]});
  const DOG = (id, c, extra) => ({id, kind: 'dog', q: Object.assign({L: 0.8, H: 0.3, W: 0.23, lh: 0.34, hs: 0.2, sn: 0.12, ear: 'float', lr: 0.045, neck: 0.3, eye: 0x20140a, extra}, c), sc: [0.92, 1.08], speed: 1.35, stride: 9, bob: 0.02, wag: [0.5, 4.5], w: [1.5, 6]});
  const CAT = (id, c, extra) => ({id, kind: 'cat', q: Object.assign({L: 0.42, H: 0.15, W: 0.12, lh: 0.2, hs: 0.13, sn: 0, ear: 'point', eh: 0.62, lr: 0.016, neck: 0.3, eye: 0x7ac43c, nose: 0xe89aa0, tail: {len: 0.4, r: 0.022, up: 0.9}}, c, {extra}), sc: [0.92, 1.08], speed: 0.9, stride: 10, bob: 0.012, wag: [0.4, 2.2], w: [3, 12]});
  const patch = (b, d, col, x, y, z, sx, sy, sz) => b.add('s', x, y, z, sx, sy, sz, col);
  const SP = [
    WOLF('wolf-gray', {saddle: 0x57534d, cheek: 0xcfc8ba, q: {body: 0x7d7a74, belly: 0xcfc8ba, chest: 0x8a8680, head: 0x8a867e, muzzle: 0xb9b2a4, earc: 0x6d6a64, leg: 0x6e6b66, paw: 0x4a4743, tail: {len: 0.6, r: 0.1, up: -0.55, col: 0x6c6a66, tip: 0x2a2826}}}),
    WOLF('wolf-charcoal', {saddle: 0x161617, cheek: 0x4a4846, q: {body: 0x2b2a2c, belly: 0x4a4846, chest: 0x333234, head: 0x333234, muzzle: 0x57534d, earc: 0x232224, leg: 0x2a2a2a, paw: 0x1a1a1a, tail: {len: 0.6, r: 0.1, up: -0.55, col: 0x252426, tip: 0x0f0f10}}}),
    WOLF('wolf-silver', {saddle: 0xcfcbc2, cheek: 0xffffff, q: {body: 0xe4e1da, belly: 0xf5f3ee, chest: 0xeeece6, head: 0xeceae4, muzzle: 0xfffffb, earc: 0xd0ccc2, leg: 0xdcd8d0, paw: 0xbdb8ae, eye: 0xe0c040, tail: {len: 0.6, r: 0.1, up: -0.55, col: 0xdedad2, tip: 0xaaa59c}}}),
    {id: 'coyote', kind: 'coyote', q: {L: 0.95, H: 0.3, W: 0.2, lh: 0.44, hs: 0.2, sn: 0.19, ear: 'point', eh: 0.85, lr: 0.04, neck: 0.2, body: 0xb89a6c, belly: 0xe6dcc4, chest: 0xc4a878, head: 0xb59868, muzzle: 0xd9c8a0, earc: 0xa88a5c, leg: 0xb08a58, paw: 0x6a5a40, eye: 0xd8a820, tail: {len: 0.48, r: 0.07, up: -0.6, col: 0x9a8260, tip: 0x1c1814},
      extra: (b, d) => b.add('s', 0, d.by + d.H * 0.34, 0, d.L * 0.6, d.H * 0.4, d.W * 0.7, 0x7e7360)}, sc: [0.95, 1.08], speed: 1.7, stride: 9, bob: 0.02, wag: [0.2, 1], w: [2, 7]},
    {id: 'rabbit', kind: 'rabbit', q: {L: 0.36, H: 0.2, W: 0.16, lh: 0.05, hs: 0.12, sn: 0, ear: 'tall', lr: 0.02, neck: 0.2, stubs: 1, body: 0x8d7a64, belly: 0xe8e0d0, head: 0x94806a, earc: 0x7a6a56, eye: 0x1a0e08, nose: 0xe8a0a0, tail: {len: 0.1, r: 0.05, up: 0.3, col: 0xfaf8f2}, tailStatic: 1, tailH: 0.2, leg: 0x806c58}, sc: [0.9, 1.1], speed: 1.2, stride: 0, bob: 0.2, hop: 1, wag: [0, 0], w: [2, 9]},
    {id: 'skunk', kind: 'skunk', q: {L: 0.42, H: 0.17, W: 0.14, lh: 0.1, hs: 0.1, sn: 0.06, ear: 'round', neck: 0.25, body: 0x131313, belly: 0x1a1a1a, head: 0x161616, muzzle: 0x1c1c1c, nose: 0x2a1a1a, leg: 0x121212, lr: 0.02, tail: {len: 0.42, r: 0.075, up: 1.1, col: 0x151515, tip: 0xf4f4f0, base: 0xf8f8f4}, tailH: 0.4,
      extra: (b, d) => { for (const z of [-0.2, 0.2]) b.add('s', 0, d.by + d.H * 0.44, z * d.W, d.L * 0.78, d.H * 0.1, d.W * 0.22, 0xf8f8f4); b.add('s', d.hx + d.hs * 0.1, d.hy + d.hs * 0.4, 0, d.hs * 0.4, d.hs * 0.14, d.hs * 0.2, 0xf8f8f4); }}, sc: [0.9, 1.1], speed: 0.6, stride: 11, bob: 0.01, wag: [0.1, 1], w: [3, 12]},
    {id: 'opossum', kind: 'opossum', q: {L: 0.5, H: 0.2, W: 0.17, lh: 0.1, hs: 0.14, sn: 0.12, ear: 'round', earc: 0x2a2a2a, neck: 0.22, body: 0x9a968c, belly: 0xbdb8aa, head: 0xeee9de, muzzle: 0xf4efe4, nose: 0xe8a0a0, leg: 0x3a3836, paw: 0x2a2826, lr: 0.02, eye: 0x0a0a0a, tail: {len: 0.38, r: 0.016, up: -0.35, col: 0xe3c4ba}, tailH: 0.1}, sc: [0.9, 1.1], speed: 0.5, stride: 11, bob: 0.01, wag: [0.1, 1], w: [3, 12]},
    {id: 'chipmunk', kind: 'chipmunk', q: {L: 0.16, H: 0.07, W: 0.06, lh: 0.025, hs: 0.055, sn: 0.02, ear: 'round', neck: 0.3, body: 0xa87a48, belly: 0xf0e4c8, head: 0xa8794a, nose: 0x222, lr: 0.008, leg: 0x8a5a30, tail: {len: 0.14, r: 0.022, up: 1.2, col: 0x8a5a30, tip: 0x3a2a1a}, tailH: 0.4, eye: 0x080604,
      extra: (b, d) => { for (const z of [-0.26, 0.26]) { b.add('s', 0, d.by + d.H * 0.46, z * d.W, d.L * 0.8, d.H * 0.1, d.W * 0.12, 0x2c1a0c); b.add('s', 0, d.by + d.H * 0.4, z * d.W * 1.7, d.L * 0.7, d.H * 0.1, d.W * 0.1, 0xf4ead0); } }}, sc: [0.9, 1.1], speed: 0.9, stride: 16, bob: 0.01, wag: [0.5, 5], w: [1, 5]},
    {id: 'fisher', kind: 'fisher', q: {L: 0.78, H: 0.2, W: 0.15, lh: 0.17, hs: 0.14, sn: 0.1, ear: 'round', neck: 0.15, body: 0x2d2118, belly: 0x2a1e16, head: 0x6a5a4a, muzzle: 0x4a3c30, leg: 0x20170f, paw: 0x140e0a, lr: 0.03, nose: 0x080808, eye: 0xc89a30, tail: {len: 0.46, r: 0.06, up: -0.25, col: 0x1c1510, tip: 0x120d09}, tailH: 0.1, extra: (b, d) => b.add('s', d.L * 0.38, d.by + d.H * 0.25, 0, d.L * 0.3, d.H * 0.4, d.W * 0.7, 0x594b3d)}, sc: [0.95, 1.1], speed: 1.1, stride: 12, bob: 0.015, wag: [0.1, 1], w: [3, 10]},
    DOG('dog-golden', {L: 0.85, H: 0.34, lh: 0.4, hs: 0.2, sn: 0.14, body: 0xd9a24a, belly: 0xe2b360, chest: 0xe4b868, head: 0xdcA84e, muzzle: 0xe8c27a, earc: 0xc58f3a, leg: 0xe0ac55, paw: 0xd9a24a, tail: {len: 0.5, r: 0.075, up: 0.45, col: 0xe3b25e, base: 0xefc678}}),
    DOG('dog-boxer', {L: 0.7, H: 0.31, lh: 0.4, hs: 0.22, sn: 0.08, ear: 'fold', body: 0xb5793f, belly: 0xc78a4c, chest: 0xf3efe6, head: 0xb5793f, muzzle: 0x1d1712, earc: 0xa5682f, leg: 0xb5793f, paw: 0xf3efe6, stubTail: 0.1, nose: 0x080808}, (b, d) => b.add('s', d.hx + d.hs * 0.55, d.hy - d.hs * 0.22, 0, d.hs * 0.3, d.hs * 0.32, d.hs * 0.55, 0x1d1712)),
    DOG('dog-gsd', {L: 0.88, H: 0.3, lh: 0.42, hs: 0.2, sn: 0.15, ear: 'point', eh: 0.9, body: 0xc29a5e, belly: 0xb08a50, chest: 0xc29a5e, head: 0xc29a5e, muzzle: 0x1a1612, earc: 0x2a241d, leg: 0xc29a5e, paw: 0x9a7a44, tail: {len: 0.55, r: 0.08, up: -0.5, col: 0x3a2c1c, tip: 0x15100a}}, (b, d) => { b.add('s', -d.L * 0.05, d.by + d.H * 0.3, 0, d.L * 0.65, d.H * 0.5, d.W * 0.85, 0x1d1a17); b.add('s', d.hx + d.hs * 0.1, d.hy + d.hs * 0.3, 0, d.hs * 0.5, d.hs * 0.2, d.hs * 0.3, 0x2a241d); }),
    DOG('dog-dach-red', {L: 0.62, H: 0.18, W: 0.15, lh: 0.1, hs: 0.13, sn: 0.12, ear: 'float', neck: 0.3, body: 0x8e3f1d, belly: 0x7a3418, head: 0x8e3f1d, muzzle: 0x7a3418, earc: 0x70300f, leg: 0x7a3418, lr: 0.02, tail: {len: 0.28, r: 0.025, up: 0.4, col: 0x8e3f1d}}),
    DOG('dog-dach-bt', {L: 0.62, H: 0.18, W: 0.15, lh: 0.1, hs: 0.13, sn: 0.12, ear: 'float', neck: 0.3, body: 0x1c1814, belly: 0x1c1814, head: 0x1c1814, muzzle: 0xb0702f, earc: 0x120f0c, leg: 0xb0702f, paw: 0x9a5a22, lr: 0.02, tail: {len: 0.28, r: 0.025, up: 0.4, col: 0x1c1814}}),
    DOG('dog-lab-black', {L: 0.78, H: 0.32, lh: 0.38, hs: 0.2, sn: 0.12, body: 0x1a1a1a, belly: 0x1a1a1a, head: 0x1c1c1c, muzzle: 0x222222, earc: 0x151515, leg: 0x1a1a1a, tail: {len: 0.42, r: 0.065, up: -0.15, col: 0x161616}}),
    DOG('dog-lab-yellow', {L: 0.78, H: 0.32, lh: 0.38, hs: 0.2, sn: 0.12, body: 0xe3c07b, belly: 0xeccd90, head: 0xe6c482, muzzle: 0xf0d8a0, earc: 0xd2ab62, leg: 0xe3c07b, tail: {len: 0.42, r: 0.065, up: -0.15, col: 0xe0bb74}}),
    DOG('dog-beagle', {L: 0.6, H: 0.24, lh: 0.26, hs: 0.17, sn: 0.1, body: 0xb97b3c, belly: 0xf4f0e6, chest: 0xf4f0e6, head: 0xb97b3c, muzzle: 0xf4f0e6, earc: 0x7a4a24, leg: 0xf4f0e6, paw: 0xf4f0e6, tail: {len: 0.28, r: 0.04, up: 0.9, col: 0xb97b3c, tip: 0xffffff}}, (b, d) => b.add('s', -d.L * 0.02, d.by + d.H * 0.28, 0, d.L * 0.55, d.H * 0.5, d.W * 0.85, 0x2a2420)),
    DOG('dog-husky', {L: 0.78, H: 0.3, lh: 0.38, hs: 0.2, sn: 0.12, ear: 'point', eh: 0.6, body: 0x7a8087, belly: 0xf4f4f4, chest: 0xf4f4f4, head: 0x6a7077, muzzle: 0xf6f6f6, earc: 0x555a60, leg: 0xf0f0f0, paw: 0xf4f4f4, eye: 0x6ab8e8, tail: {len: 0.46, r: 0.09, up: 1.3, col: 0x80868d, tip: 0xf4f4f4}}, (b, d) => b.add('s', d.hx + d.hs * 0.3, d.hy - d.hs * 0.12, 0, d.hs * 0.5, d.hs * 0.5, d.hs * 0.8, 0xf6f6f6)),
    DOG('dog-collie', {L: 0.72, H: 0.27, lh: 0.36, hs: 0.18, sn: 0.12, ear: 'fold', body: 0x151515, belly: 0x181818, chest: 0xf6f6f6, head: 0x181818, muzzle: 0x202020, earc: 0x101010, leg: 0x151515, paw: 0xf6f6f6, tail: {len: 0.5, r: 0.06, up: -0.35, col: 0x151515, tip: 0xffffff}}, (b, d) => b.add('s', d.hx + d.hs * 0.35, d.hy + d.hs * 0.05, 0, d.hs * 0.25, d.hs * 0.7, d.hs * 0.2, 0xf6f6f6)),
    DOG('dog-corgi', {L: 0.6, H: 0.24, lh: 0.12, hs: 0.18, sn: 0.12, ear: 'point', eh: 1.0, body: 0xd9803a, belly: 0xf7f3ea, chest: 0xf7f3ea, head: 0xd9803a, muzzle: 0xf7f3ea, earc: 0xd9803a, leg: 0xf7f3ea, lr: 0.03, stubTail: 0.07}),
    CAT('cat-siamese', {body: 0xe9dcc2, belly: 0xf0e6d0, head: 0xeadfc6, muzzle: 0x3d2b22, earc: 0x3d2b22, leg: 0x3d2b22, paw: 0x3d2b22, eye: 0x4aa3ff, nose: 0x3d2b22, tail: {len: 0.42, r: 0.022, up: 0.9, col: 0x3d2b22}}),
    CAT('cat-black', {body: 0x0e0e10, belly: 0x0e0e10, head: 0x0e0e10, earc: 0x0e0e10, leg: 0x0e0e10, eye: 0xc4e04a, nose: 0x2a1a1a, tail: {len: 0.42, r: 0.022, up: 0.9, col: 0x0e0e10}}),
    CAT('cat-white', {body: 0xf6f6f2, belly: 0xf6f6f2, head: 0xf8f8f4, earc: 0xf0c8c8, leg: 0xf6f6f2, eye: 0x7ec8e8, tail: {len: 0.42, r: 0.024, up: 0.9, col: 0xf6f6f2}}),
    CAT('cat-calico', {body: 0xf5f2ea, belly: 0xf5f2ea, head: 0xf5f2ea, earc: 0xd9822b, leg: 0xf5f2ea, tail: {len: 0.42, r: 0.022, up: 0.9, col: 0xd9822b, tip: 0x1a1a1a}}, (b, d) => { patch(b, d, 0xd9822b, d.L * 0.08, d.by + d.H * 0.36, d.W * 0.2, d.L * 0.34, d.H * 0.3, d.W * 0.5); patch(b, d, 0x1a1a1a, -d.L * 0.22, d.by + d.H * 0.3, -d.W * 0.18, d.L * 0.3, d.H * 0.34, d.W * 0.55); patch(b, d, 0xd9822b, d.hx - d.hs * 0.1, d.hy + d.hs * 0.35, d.hs * 0.2, d.hs * 0.5, d.hs * 0.3, d.hs * 0.4); patch(b, d, 0x1a1a1a, d.hx - d.hs * 0.1, d.hy + d.hs * 0.3, -d.hs * 0.3, d.hs * 0.4, d.hs * 0.3, d.hs * 0.3); }),
    CAT('cat-orange', {body: 0xd98a3a, belly: 0xf0d6aa, head: 0xdc9040, earc: 0xc87a2c, leg: 0xd98a3a, tail: {len: 0.42, r: 0.024, up: 0.9, col: 0xd98a3a, tip: 0xb06a1e}}, (b, d) => { for (let i = 0; i < 4; i++) b.add('b', -d.L * 0.3 + i * d.L * 0.18, d.by + d.H * 0.47, 0, d.L * 0.05, d.H * 0.08, d.W * 0.7, 0xb06a1e); }),
    CAT('cat-gray', {body: 0x8a8a90, belly: 0xb8b8bc, head: 0x8c8c92, earc: 0x76767c, leg: 0x8a8a90, tail: {len: 0.42, r: 0.024, up: 0.9, col: 0x8a8a90, tip: 0x55555a}}, (b, d) => { for (let i = 0; i < 4; i++) b.add('b', -d.L * 0.3 + i * d.L * 0.18, d.by + d.H * 0.47, 0, d.L * 0.05, d.H * 0.08, d.W * 0.7, 0x55555a); }),
    CAT('cat-tuxedo', {body: 0x141414, belly: 0xf4f4f0, chest: 0xf4f4f0, head: 0x141414, earc: 0x141414, leg: 0x141414, paw: 0xf4f4f0, tail: {len: 0.42, r: 0.022, up: 0.9, col: 0x141414}}, (b, d) => b.add('s', d.hx + d.hs * 0.45, d.hy - d.hs * 0.2, 0, d.hs * 0.3, d.hs * 0.3, d.hs * 0.4, 0xf4f4f0))
  ];
  const BSP = [
    {id: 'sparrow', n: 12, b: {L: 0.13, H: 0.075, body: 0x8a6a46, belly: 0xcfc0a6, breast: 0xd8cab0, head: 0xa07a52, cap: 0x7a4a2a, beak: 0xc8b890, tail: 0x6b5033, wing: 0x7a5a38, wing2: 0x4e3a24, extra: (b, d) => b.add('s', -d.L * 0.1, d.by + d.H * 0.4, 0, d.L * 0.5, d.H * 0.15, d.W * 0.5, 0x4a3420)}},
    {id: 'robin', n: 8, b: {L: 0.2, H: 0.11, body: 0x585c60, belly: 0xf0e8dc, breast: 0xd2602a, head: 0x32363a, beak: 0xe8c040, tail: 0x3c4044, wing: 0x4a4e52}},
    {id: 'starling', n: 10, b: {L: 0.2, H: 0.1, body: 0x2b2636, belly: 0x232a33, head: 0x1f3a33, beak: 0xe8d020, tail: 0x1c1c22, wing: 0x2a3a40, wing2: 0x3a2a48, extra: (b, d) => { for (let i = 0; i < 5; i++) b.add('b', rr(-d.L * 0.3, d.L * 0.25), d.by + d.H * rr(0.3, 0.5), rr(-d.W * 0.3, d.W * 0.3), d.L * 0.04, d.H * 0.05, d.W * 0.06, 0xd8d6c8); }}},
    {id: 'bluebird', n: 6, b: {L: 0.18, H: 0.1, body: 0x2e6be0, belly: 0xf3f1ea, breast: 0xc4703a, head: 0x2e6be0, beak: 0x20202a, tail: 0x2a58c0, wing: 0x2e6be0, wing2: 0x1f4ab0}},
    {id: 'cardinal', n: 5, b: {L: 0.22, H: 0.12, body: 0xc4141c, belly: 0xc8242a, head: 0xc4141c, crest: 0xc4141c, mask: 0x1a1010, beak: 0xe8742a, tail: 0xa40e14, wing: 0xb0121a, wing2: 0x8a0c12}},
    {id: 'cardinal-f', n: 3, b: {L: 0.22, H: 0.12, body: 0xb59468, belly: 0xc8a888, head: 0xb59468, crest: 0xa87a58, mask: 0x4a3a30, beak: 0xe8742a, tail: 0xb5483a, wing: 0xb5683a, wing2: 0xb5483a}},
    {id: 'woodpecker', n: 6, b: {L: 0.22, H: 0.1, body: 0x161616, belly: 0xf2f0ea, breast: 0xf2f0ea, head: 0xf2f0ea, cap: 0xd0201a, beak: 0x262626, bl: 1.0, tail: 0x161616, wing: 0x161616, wing2: 0x262626, extra: (b, d) => { for (let i = 0; i < 3; i++) b.add2('b', -d.L * 0.1 - i * d.L * 0.12, d.by + d.H * 0.1, d.W * 0.5, d.L * 0.04, d.H * 0.1, d.W * 0.06, 0xf2f0ea); b.add('b', d.hx - d.hs * 0.4, d.by + d.H * 0.5, 0, d.L * 0.1, d.H * 0.1, d.W * 0.55, 0xd0201a); }}}
  ];

  /* ---------------- water / land raster ---------------- */
  const GX0 = -2450, GZ0 = -1450, CS = 12, NX = Math.ceil((1400 - GX0) / CS), NZ = Math.ceil((1700 - GZ0) / CS);
  let LAND = null, FSAFE = null, AV = [], gridReady = false, fishCells = [];
  const gi = (x, z) => { if (x < GX0 || z < GZ0) return -1; const i = ((x - GX0) / CS) | 0, j = ((z - GZ0) / CS) | 0; return i >= NX || j >= NZ ? -1 : j * NX + i; };
  function okLand(x, z) { const c = gi(x, z); if (c < 0 || LAND[c] !== 1) return false; if (gH(x, z) < WATER + 0.9) return false;
    for (let i = 0; i < AV.length; i++) { const a = AV[i], dx = x - a[0], dz = z - a[1]; if (dx * dx + dz * dz < a[2]) return false; } return true; }
  const fishOK = (x, z) => { const c = gi(x, z); return c >= 0 && FSAFE[c] === 1; };
  function buildGrid(done) {
    const t0 = performance.now(), cv = document.createElement('canvas'); cv.width = NX; cv.height = NZ; const cx = cv.getContext('2d');
    cx.fillStyle = '#000'; cx.fillRect(0, 0, NX, NZ); cx.fillStyle = '#fff'; cx.beginPath();
    for (const r of RINGS) r.forEach((p, i) => { const X = (p[0] - GX0) / CS, Y = (p[1] - GZ0) / CS; i ? cx.lineTo(X, Y) : cx.moveTo(X, Y); }), cx.closePath();
    cx.fill('evenodd'); const img = cx.getImageData(0, 0, NX, NZ).data, L = W3D.lakeExtent;
    const wet = new Uint8Array(NX * NZ), fr = new Uint8Array(NX * NZ); let j = 0, nLake = 0;
    const rows = () => { const te = performance.now() + 6;
      while (j < NZ && performance.now() < te) { for (let i = 0; i < NX; i++) { const x = GX0 + (i + 0.5) * CS, z = GZ0 + (j + 0.5) * CS, a = img[(j * NX + i) * 4], il = L && L.inLake ? !!L.inLake(x, z) : false;
          if (il) nLake++; if (il || a > 12) wet[j * NX + i] = 1; if (il && a > 235) fr[j * NX + i] = 1; } j++; }
      if (j < NZ) return setTimeout(rows, 16);
      LAND = new Uint8Array(NX * NZ); FSAFE = new Uint8Array(NX * NZ); let nl = 0, nf = 0;
      for (let q = 1; q < NZ - 1; q++) for (let p = 1; p < NX - 1; p++) { const c = q * NX + p; let w = 0, f = 1;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const d = c + dy * NX + dx; if (wet[d]) w = 1; if (!fr[d]) f = 0; }
        if (!w) { LAND[c] = 1; nl++; } if (f) { FSAFE[c] = 1; nf++; fishCells.push(c); } }
      stats.grid = {cell: CS, nx: NX, nz: NZ, ms: Math.round(performance.now() - t0), lakeMask: !!L, lakeCells: nLake, landCells: nl, fishCells: nf};
      gridReady = true; done(); };
    rows(); }
  function setupAvoid() { AV = [];
    for (const k of (W3D.keepOut || [])) { if (!k || /lake road|King Philip|Bridgewater|BSU|Demographic/i.test(k.name || '') || Math.abs(k.x) > 3000 || Math.abs(k.z) > 3000) continue; const r = (k.r || 5) + 12; AV.push([k.x, k.z, r * r]); }
    for (const [x, z, r] of [[-578, 905, 150], [-560, 800, 110], [-662, 735, 110], [846, -426, 17], [846, -380, 15], [920, -380, 48], [700, -100, 4]]) AV.push([x, z, r * r]); }

  /* ---------------- camera / entities ---------------- */
  const ents = [], schools = [], props = [], SLOTS = [], vis = {land: [], birds: [], owls: [], fish: []};
  let cam = {x: 0, y: 0, z: 0}, camT = 0, ts = 0, frameN = 0, ripples = [], ripT = 0, fishMeshes = [];
  const lerpA = (a, b, k) => a + (b - a) * k;
  function showE(e) { if (!e.on) { e.on = true; root.add(e.g); if (e.k === 'walk') { e.y = gH(e.x, e.z); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; } else if (e.k === 'bird' && e.state === 'ground') e.y = gH(e.x, e.z); } }
  function hideE(e) { if (e.on) { e.on = false; root.remove(e.g); } }

  function pathOk(x0, z0, x1, z1) { for (let i = 1; i < 5; i++) { const u = i / 5; if (!okLand(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u)) return false; } return true; }
  function pickTarget(e) {
    if (e.lead) { const Ld = e.lead; for (let i = 0; i < 6; i++) { const a = rnd() * TAU, r = e.off * (0.35 + rnd() * 0.9), px = Ld.x + Math.cos(a) * r, pz = Ld.z + Math.sin(a) * r; if (okLand(px, pz)) { e.tx = px; e.tz = pz; return; } } if (okLand(Ld.x, Ld.z)) { e.tx = Ld.x; e.tz = Ld.z; } return; }
    for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * e.hr, px = e.hx + Math.cos(a) * r, pz = e.hz + Math.sin(a) * r;
      if (okLand(px, pz) && pathOk(e.x, e.z, px, pz)) { e.tx = px; e.tz = pz; return; } }
    e.wait = 3; e.tx = e.x; e.tz = e.z; }
  function zonePoint(zi, rad) { const z = zi === 0 ? TRAIL : ZONES[(zi - 1) % ZONES.length];
    for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = (i < 20 ? Math.sqrt(rnd()) : rnd() * 0.5) * rad, x = z[0] + Math.cos(a) * r, zz = z[1] + Math.sin(a) * r; if (okLand(x, zz)) return [x, zz]; }
    return okLand(z[0], z[1]) ? [z[0], z[1]] : null; }
  const gcache = new Map();
  function geoOf(sp) { if (!sp.G) sp.G = quad(sp.q); return sp.G; }
  function mkWalker(sp, zi, o) {
    o = o || {}; const p = o.at || zonePoint(zi, o.rad || 90); if (!p) return null; const G = geoOf(sp), g = new T.Group(); g.rotation.order = 'YXZ';
    const body = new T.Mesh(G.body, MAT), e = {k: 'walk', sp, g, body, G, x: p[0], z: p[1], y: 0, yaw: rnd() * TAU, hx: o.hx === undefined ? p[0] : o.hx, hz: o.hz === undefined ? p[1] : o.hz, hr: o.hr || 70, tx: p[0], tz: p[1], wait: rnd() * 4, ph: rnd() * 10, spm: rr(0.85, 1.15), lead: o.lead || null, off: o.off || 8, rt: rnd(), on: false, big: !!o.big, tomFan: 0, sc: rr(sp.sc[0], sp.sc[1]) * (o.sc || 1)};
    g.add(body); if (G.la) { e.la = new T.Mesh(G.la, MAT); e.lb = new T.Mesh(G.lb, MAT); g.add(e.la, e.lb); }
    if (G.tail) { e.tail = new T.Mesh(G.tail, MAT); e.tail.position.set(G.piv[0], G.piv[1], 0); g.add(e.tail); }
    g.scale.setScalar(e.sc); e.g.rotation.y = e.yaw; ents.push(e); e.cls = sp.kind === 'rabbit' || sp.kind === 'chipmunk' || sp.kind === 'skunk' || sp.kind === 'opossum' ? 'small' : 'big';
    stats.counts[sp.id] = (stats.counts[sp.id] || 0) + 1; stats.trisPer[sp.id] = geoTris(G.body) + geoTris(G.la) + geoTris(G.lb) + geoTris(G.tail); return e; }
  let TG = null;
  function mkTurkey(tom, zi, o) { o = o || {}; const p = o.at || zonePoint(zi, o.rad || 90); if (!p) return null; if (!TG) TG = {tom: turkey(true), hen: turkey(false)}; const G = tom ? TG.tom : TG.hen, g = new T.Group(); g.rotation.order = 'YXZ';
    const sp = {id: tom ? 'turkey-tom' : 'turkey-hen', kind: 'turkey', speed: tom ? 0.9 : 0.8, stride: 9, bob: 0.02, wag: [0, 0], w: [2, 9], sc: tom ? [1.1, 1.25] : [0.9, 1.0]};
    const body = new T.Mesh(G.body, MAT), e = {k: 'walk', sp, g, body, G: {lh: 0.34}, G2: G, x: p[0], z: p[1], y: 0, yaw: rnd() * TAU, hx: o.hx === undefined ? p[0] : o.hx, hz: o.hz === undefined ? p[1] : o.hz, hr: o.hr || 80, tx: p[0], tz: p[1], wait: rnd() * 4, ph: rnd() * 10, spm: rr(0.85, 1.1), lead: o.lead || null, off: o.off || 7, rt: rnd(), on: false, tom, cls: 'big', strut: 0, strT: rr(6, 20), sc: rr(sp.sc[0], sp.sc[1])};
    g.add(body); e.la = new T.Mesh(G.la, MAT); e.lb = new T.Mesh(G.lb, MAT); g.add(e.la, e.lb);
    if (tom) { e.tailM = new T.Mesh(G.tfold, MAT); g.add(e.tailM); } g.scale.setScalar(e.sc); ents.push(e);
    stats.counts[sp.id] = (stats.counts[sp.id] || 0) + 1; stats.trisPer[sp.id] = geoTris(G.body) + geoTris(G.la) + geoTris(G.lb) + geoTris(G.tfold); return e; }

  function walkStep(e, dt, anim) {
    const s = e.sp;
    if (e.lead) { e.rt -= dt; if (e.rt <= 0) { e.rt = 1.2 + rnd(); pickTarget(e); } }
    if (e.tom) { e.strT -= dt; if (e.strT <= 0) { e.strut = e.strut ? 0 : 1; e.strT = e.strut ? rr(6, 14) : rr(10, 28); e.tailM.geometry = e.strut ? e.G2.tfan : e.G2.tfold; } }
    if (e.wait > 0) { e.wait -= dt; if (anim) idle(e, dt); return; }
    const dx = e.tx - e.x, dz = e.tz - e.z, dd = Math.hypot(dx, dz);
    if (dd < 0.7) { e.wait = rr(s.w[0], s.w[1]) * (e.lead ? 0.35 : 1); if (e.strut) e.wait *= 0.5; pickTarget(e); if (anim) idle(e, dt); return; }
    let sp = s.speed * e.spm * (e.strut ? 0.45 : 1); if (e.lead) { const ld = Math.hypot(e.lead.x - e.x, e.lead.z - e.z); sp *= ld > 16 ? 2.0 : ld > 8 ? 1.35 : 1; }
    const st = Math.min(dd, sp * dt), nx = e.x + dx / dd * st, nz = e.z + dz / dd * st;
    if (!okLand(nx, nz)) { e.wait = rr(0.4, 2); pickTarget(e); return; }
    e.x = nx; e.z = nz; e.yaw += angd(e.yaw, Math.atan2(-dz, dx)) * Math.min(1, dt * 4);
    if (!anim) return;
    e.y = gH(nx, nz); e.ph += dt * s.stride * (sp / s.speed) * 0.8; animWalk(e, sp / s.speed); }
  function animWalk(e, k) { const s = e.sp, A = e.ph, g = e.g; let by = 0;
    if (s.hop) by = Math.abs(Math.sin(A * 0.45)) * s.bob; else { by = Math.abs(Math.sin(A)) * s.bob;
      if (e.la) { const amp = e.G.lh * 0.34 * Math.min(1.4, k), lf = e.G.lh * 0.16; e.la.position.x = Math.sin(A) * amp; e.la.position.y = Math.max(0, Math.cos(A)) * lf; e.lb.position.x = -Math.sin(A) * amp; e.lb.position.y = Math.max(0, -Math.cos(A)) * lf; } }
    if (e.tail && s.wag[1]) e.tail.rotation.y = Math.sin(ts * s.wag[1] * 1.3 + e.ph) * s.wag[0] * 0.5;
    g.position.set(e.x, e.y + by * e.sc, e.z); g.rotation.y = e.yaw; g.rotation.z = s.hop ? Math.cos(A * 0.45) * 0.25 : 0; }
  function idle(e, dt) { const s = e.sp; if (e.la) { e.la.position.x *= 0.85; e.la.position.y *= 0.85; e.lb.position.x *= 0.85; e.lb.position.y *= 0.85; }
    if (e.tail && s.wag && s.wag[1]) e.tail.rotation.y = Math.sin(ts * s.wag[1] + e.ph) * s.wag[0] * (e.wait > 0 ? 1 : 0.5);
    e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; e.g.rotation.z = 0; }

  /* ---------------- birds (songbirds, woodpeckers): ground hop/peck, perch, fly arcs ---------------- */
  const BG = {};
  function takeSlot(types, x, z, maxD) { const c = []; for (let i = 0; i < SLOTS.length; i++) { const s = SLOTS[i]; if (s.occ || types.indexOf(s.type) < 0) continue; const dx = s.x - x, dz = s.z - z; if (dx * dx + dz * dz < maxD * maxD) c.push(s); }
    if (!c.length) return null; const s = c[Math.floor(rnd() * c.length)]; s.occ = true; return s; }
  function mkBird(spc, zi) { const p = zonePoint(zi, 100); if (!p) return null; const G = BG[spc.id] || (BG[spc.id] = bird(spc.b)), g = new T.Group(); g.rotation.order = 'YXZ';
    const body = new T.Mesh(G.body, MAT), wings = new T.Mesh(G.wings[1], MAT); wings.visible = false; g.add(body, wings);
    const wp = spc.id === 'woodpecker', e = {k: 'bird', id: spc.id, g, body, wings, G, x: p[0], z: p[1], y: 0, yaw: rnd() * TAU, state: 'ground', t: rr(2, 8), hopT: 0, peck: 0, wp, on: false, sc: rr(0.95, 1.1), cls: 'bird', slot: null, ph: rnd() * 9, hx: p[0], hz: p[1], pz: 0};
    g.scale.setScalar(e.sc); ents.push(e); stats.counts[spc.id] = (stats.counts[spc.id] || 0) + 1; stats.trisPer[spc.id] = geoTris(G.body) + geoTris(G.wings[1]) + ' (+wings in flight)';
    const s0 = wp ? takeSlot(['trunk'], p[0], p[1], 400) : (rnd() < 0.3 ? takeSlot(['top', 'branch'], p[0], p[1], 150) : null);
    if (s0) landOn(e, s0); else e.state = 'ground'; return e; }
  const slotY = s => s.p.y + s.dy;
  function landOn(e, s) { e.slot = s; s.occ = true; e.x = s.x; e.z = s.z; e.y = slotY(s); e.state = e.wp ? 'trunk' : 'perch'; e.t = rr(6, 18); e.wings.visible = false; e.yaw = e.wp ? 0 : rnd() * TAU; }
  function takeoff(e) { if (e.slot) { e.slot.occ = false; e.slot = null; }
    let dest = null, ds = null;
    if (e.wp) ds = takeSlot(['trunk'], e.x, e.z, 220); else if (rnd() < 0.5) ds = takeSlot(['top', 'branch'], e.x, e.z, 120);
    if (ds) dest = [ds.x, slotY(ds), ds.z]; else { for (let i = 0; i < 8; i++) { const a = rnd() * TAU, r = rr(8, 45), px = e.x + Math.cos(a) * r, pz = e.z + Math.sin(a) * r; if (okLand(px, pz)) { dest = [px, gH(px, pz), pz]; break; } } }
    if (!dest) { e.state = e.wp ? 'trunk' : 'ground'; e.t = 5; if (ds) ds.occ = false; return; }
    e.f0 = [e.x, e.y, e.z]; e.f1 = dest; e.ds = ds; const d = Math.hypot(dest[0] - e.x, dest[2] - e.z); e.fd = d / 6.5 + 0.8; e.ft = 0; e.fh = Math.min(5, 1.4 + d * 0.1); e.state = 'fly'; e.yaw = Math.atan2(-(dest[2] - e.z), dest[0] - e.x); e.wings.visible = true; }
  function birdStep(e, dt, anim) {
    const g = e.g;
    if (e.state === 'fly') { e.ft += dt; const u = Math.min(1, e.ft / e.fd);
      e.x = lerpA(e.f0[0], e.f1[0], u); e.z = lerpA(e.f0[2], e.f1[2], u); e.y = lerpA(e.f0[1], e.f1[1], u) + Math.sin(Math.PI * u) * e.fh;
      if (u >= 1) { if (e.ds) landOn(e, e.ds); else { e.state = 'ground'; e.t = rr(5, 12); e.wings.visible = false; } e.ds = null; }
      if (anim) { const k = Math.floor(ts * 16 + e.ph) % 3; e.wings.geometry = e.G.wings[k === 1 ? 1 : k === 0 ? 0 : 2]; g.position.set(e.x, e.y, e.z); g.rotation.set(0, e.yaw, 0.35 * Math.cos(Math.PI * u)); }
      return; }
    e.t -= dt; if (e.t <= 0) { takeoff(e); return; }
    if (e.state === 'ground') { e.hopT -= dt;
      if (e.hopT <= 0) { const a = rnd() * TAU, r = rr(0.15, 0.45), px = e.x + Math.cos(a) * r, pz = e.z + Math.sin(a) * r; e.hopFrom = [e.x, e.z]; if (okLand(px, pz)) { e.hx = px; e.hz = pz; e.yaw = Math.atan2(-(pz - e.z), px - e.x); } else { e.hx = e.x; e.hz = e.z; } e.hopT = rr(0.6, 2.2); e.hopP = 0.0001; e.peck = rnd() < 0.6 ? rr(0.4, 1.2) : 0; }
      if (e.hopP > 0 && e.hopP < 1) { e.hopP = Math.min(1, e.hopP + dt / 0.22); e.x = lerpA(e.hopFrom[0], e.hx, e.hopP); e.z = lerpA(e.hopFrom[1], e.hz, e.hopP); }
      if (e.peck > 0) e.peck -= dt;
      if (anim) { e.y = gH(e.x, e.z); const hp = e.hopP > 0 && e.hopP < 1 ? Math.sin(Math.PI * e.hopP) * 0.05 : 0, pk = e.peck > 0 && !(e.hopP > 0 && e.hopP < 1) ? Math.max(0, Math.sin(ts * 12 + e.ph)) * 0.7 : 0;
        g.position.set(e.x, e.y + hp, e.z); g.rotation.set(0, e.yaw, -pk); }
      return; }
    if (!anim) return;
    if (e.slot) e.y = slotY(e.slot);
    if (e.state === 'perch') { if ((Math.floor(ts * 0.7 + e.ph) % 5) === 0) e.yaw += Math.sin(ts * 3 + e.ph) * 0.01; g.position.set(e.x, e.y, e.z); g.rotation.set(0, e.yaw, 0); }
    else { const burst = Math.sin(ts * 0.9 + e.ph) > 0.2 ? Math.abs(Math.sin(ts * 17 + e.ph)) : 0; g.position.set(e.x + 0.07 - burst * 0.045, e.y, e.z); g.rotation.set(0, Math.PI, 1.48 - burst * 0.08); }
  }
  /* ---------------- owls ---------------- */
  const OG = {};
  function mkOwl(sp, glide, zi) { const O = OG[sp] || (OG[sp] = owl(OWLS[sp])), g = new T.Group(); g.rotation.order = 'YXZ';
    const e = {k: 'owl', sp, glide, g, O, on: false, cls: 'owl', x: 0, z: 0, y: 0, yaw: rnd() * TAU, ph: rnd() * 9, sc: rr(0.95, 1.1)};
    if (glide) { const c = zonePointAny(zi); e.cx = c[0]; e.cz = c[1]; e.r = rr(40, 150); e.dir = rnd() < 0.5 ? 1 : -1; e.a = rnd() * TAU; e.alt = rr(14, 34); e.v = rr(5, 8); e.fl = rr(4, 10); e.fm = new T.Mesh(O.fly[1], MAT); g.add(e.fm); g.scale.setScalar(e.sc * 0.9);
      e.x = e.cx + Math.cos(e.a) * e.r; e.z = e.cz + Math.sin(e.a) * e.r; e.base = gH(e.cx, e.cz); }
    else { const s = takeSlot(['top', 'branch'], zi === 0 ? TRAIL[0] : ZONES[(zi - 1) % ZONES.length][0], zi === 0 ? TRAIL[1] : ZONES[(zi - 1) % ZONES.length][1], 260); if (!s) return null;
      e.slot = s; e.x = s.x; e.z = s.z; e.y = slotY(s); e.bm = new T.Mesh(O.body, MAT); e.hm = new T.Mesh(O.head, MAT); e.hm.position.set(0, O.neck[1], 0); g.add(e.bm, e.hm); e.ht = 0; e.hn = rr(1, 5); g.scale.setScalar(e.sc); g.rotation.y = e.yaw; g.position.set(e.x, e.y, e.z); }
    ents.push(e); const id = 'owl-' + sp + (glide ? '-glide' : ''); stats.counts[id] = (stats.counts[id] || 0) + 1; stats.trisPer[id] = glide ? geoTris(O.fly[1]) : geoTris(O.body) + geoTris(O.head); return e; }
  function zonePointAny(zi) { const z = zi === 0 ? TRAIL : ZONES[(zi - 1) % ZONES.length]; return [z[0] + rr(-120, 120), z[1] + rr(-120, 120)]; }
  function owlStep(e, dt, anim) {
    if (e.glide) { e.a += e.dir * e.v / e.r * dt; e.x = e.cx + Math.cos(e.a) * e.r; e.z = e.cz + Math.sin(e.a) * e.r; if (!anim) return;
      const hd = Math.atan2(-(e.dir * Math.cos(e.a)), -(e.dir * Math.sin(e.a))); e.y = Math.max(e.base + e.alt, gH(e.x, e.z) + 10) + Math.sin(ts * 0.3 + e.ph) * 2;
      e.fl -= dt; let k = 1; if (e.fl < 0) { const q = -e.fl; k = [1, 0, 1, 2][Math.floor(q * 4) % 4]; if (q > 1.6) e.fl = rr(5, 12); } e.fm.geometry = e.O.fly[k];
      e.g.position.set(e.x, e.y, e.z); e.g.rotation.set(-e.dir * 0.28, hd, 0); return; }
    if (!anim) return; e.g.position.y = slotY(e.slot); e.hn -= dt; if (e.hn <= 0) { e.hn = rr(2, 7); e.ht = pick([0, 0, 0.6, -0.6, 1.4, -1.4, 2.3, -2.3, 0.3]); }
    e.hm.rotation.y += (e.ht - e.hm.rotation.y) * Math.min(1, dt * 2.2); e.hm.rotation.z = Math.sin(ts * 0.6 + e.ph) * 0.03; }

  /* ---------------- props, trailhead, population ---------------- */
  let FWD, RGT, TRAIL; function setSpot() { const f = SPOT.yaw * Math.PI / 180; FWD = [-Math.sin(f), -Math.cos(f)]; RGT = [-FWD[1], FWD[0]]; TRAIL = [SPOT.x + FWD[0] * 24, SPOT.z + FWD[1] * 24]; } setSpot();
  const rel = (f, r) => [SPOT.x + FWD[0] * f + RGT[0] * r, SPOT.z + FWD[1] * f + RGT[1] * r];
  let fishSpot = null, signRef = null;
  function deriveSpot() { let bc = -1, bd = 1e12; const ox = 720, oz = -100; for (const c of fishCells) { const x = GX0 + ((c % NX) + 0.5) * CS, z = GZ0 + (((c / NX) | 0) + 0.5) * CS, d = (x - ox) ** 2 + (z - oz) ** 2; if (d < bd) { bd = d; bc = c; } }
    if (bc < 0) return; const wx = GX0 + ((bc % NX) + 0.5) * CS, wz = GZ0 + (((bc / NX) | 0) + 0.5) * CS, dx = ox - wx, dz = oz - wz, dl = Math.hypot(dx, dz) || 1; let edge = -1;
    for (let d = 6; d < 220; d += 3) { if (okLand(wx + dx / dl * d, wz + dz / dl * d)) { edge = d; break; } } if (edge < 0) return;
    const ex = wx + dx / dl * edge, ez = wz + dz / dl * edge, yaw = Math.atan2(ex - wx, ez - wz) * 180 / Math.PI; fishSpot = {x: ex, z: ez, yaw, wx, wz};
    let sd = edge + 40; while (sd > edge + 4 && !okLand(wx + dx / dl * sd, wz + dz / dl * sd)) sd -= 6; SPOT.x = wx + dx / dl * sd; SPOT.z = wz + dz / dl * sd; SPOT.yaw = yaw; setSpot(); }
  const PG = {};
  function addProp(kind, x, z, yaw) { if (!okLand(x, z)) return null; const P = PG[kind] || (PG[kind] = kind === 'tall' ? snag(8) : kind === 'short' ? snag(4.5) : kind === 'post' ? post() : ledge());
    const m = new T.Mesh(P.geo, MAT), y = gH(x, z); yaw = kind === 'tall' || kind === 'short' ? 0 : yaw; m.position.set(x, y - 0.05, z); m.rotation.y = yaw; const c = Math.cos(yaw), sn = Math.sin(yaw);
    const pr = {m, x, z, y, on: false}; props.push(pr); for (const sl of P.slots) SLOTS.push({x: x + sl[0] * c + sl[2] * sn, dy: sl[1], z: z - sl[0] * sn + sl[2] * c, type: sl[3], occ: false, p: pr}); stats.counts['prop-' + kind] = (stats.counts['prop-' + kind] || 0) + 1; return m; }
  function signBoard() { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#4a3a28'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#e9dcc0'; x.fillRect(10, 10, 492, 236); x.strokeStyle = '#4a3a28'; x.lineWidth = 4; x.strokeRect(18, 18, 476, 220);
    x.fillStyle = '#2f2a20'; x.textAlign = 'center'; x.font = 'bold 44px Georgia,serif'; x.fillText('RAYNHAM', 256, 78); x.font = 'bold 40px Georgia,serif'; x.fillText('WILDLIFE TRAIL', 256, 126);
    x.font = '24px Georgia,serif'; x.fillText('Wolves \u00b7 Owls \u00b7 Wild Turkeys \u00b7 Fish', 256, 176); x.fillText('Dogs & Cats \u00b7 Songbirds \u00b7 Woodland Wildlife', 256, 208);
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; const p = rel(6, 4.2), y = gH(p[0], p[1]); if (!okLand(p[0], p[1])) return;
    const g = new T.Group(), board = new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({map: tex, side: T.DoubleSide}));
    board.position.y = 1.9; const bk = new Bld(); bk.add('b', 0, 0, 0, 2.5, 1.3, 0.08, 0x5a4630); bk.add('b', -1.0, -0.95, 0, 0.14, 1.4, 0.14, 0x5a4630); bk.add('b', 1.0, -0.95, 0, 0.14, 1.4, 0.14, 0x5a4630);
    const back = new T.Mesh(bk.geo(), MAT); back.position.set(0, 1.9, -0.06); g.add(back, board); g.position.set(p[0], y, p[1]); signRef = {g, x: p[0], z: p[1]}; g.rotation.y = Math.atan2(-FWD[0], -FWD[1]); root.add(g); stats.sign = true; }

  function populate(done) {
    const tasks = [], Z = ZONES.length, zr = () => 1 + Math.floor(rnd() * Z), zb = () => rnd() < 0.45 ? pick([1, 2, 3, 4, 5, 17, 18, 19, 20, 21, 22, 23, 24, 13, 14]) : zr();
    const SPB = {}; SP.forEach(s => SPB[s.id] = s);
    // trailhead cluster (arrival view) + props around every zone
    const cl = [['tall', 14, -9], ['tall', 20, 13], ['tall', 27, -3], ['short', 10, 9], ['short', 17, -17], ['short', 23, 8], ['post', 6, -5], ['post', 8, 8], ['post', 12, -2], ['post', 18, 4], ['ledge', 9, -10], ['ledge', 14, 12], ['tall', 28, 17], ['tall', 26, -15]];
    tasks.push(() => { for (const [k, f, r] of cl) { const p = rel(f, r); addProp(k, p[0], p[1], rnd() * 3); } try { signBoard(); } catch (e) { console.warn('wildlife sign', e); } });
    for (let zi = 1; zi <= Z; zi++) tasks.push(() => { for (const k of (rnd() < 0.55 ? ['tall', 'short'] : ['short', rnd() < 0.5 ? 'post' : 'ledge'])) { const p = zonePoint(zi, 90); if (p) addProp(k, p[0], p[1], rnd() * 3); } });
    const lone = (id, n, zf, hr, o) => { for (let i = 0; i < n; i++) tasks.push(() => mkWalker(SPB[id], zf(i), Object.assign({hr: hr}, o))); };
    // wolf packs: leader wanders a wide woods range, pack follows
    const pack = (id, n, zi, hr) => tasks.push(() => { const L = mkWalker(SPB[id], zi, {hr: hr || 170, rad: 70}); if (!L) return; L.speedBoost = 1; for (let i = 1; i < n; i++) { const m = mkWalker(SPB[id], zi, {at: [L.x + rr(-6, 6), L.z + rr(-6, 6)], lead: L, off: 10, hx: L.x, hz: L.z}); if (m && !okLand(m.x, m.z)) { m.x = L.x; m.z = L.z; } } });
    [['wolf-gray', 6, 2], ['wolf-gray', 6, 7], ['wolf-gray', 6, 26], ['wolf-charcoal', 5, 32], ['wolf-charcoal', 5, 39], ['wolf-silver', 4, 10], ['wolf-silver', 4, 19], ['wolf-silver', 4, 28], ['wolf-gray', 5, 14], ['wolf-charcoal', 4, 22]].forEach(a => pack(a[0], a[1], a[2]));
    for (const id of ['wolf-gray', 'wolf-charcoal', 'wolf-silver']) tasks.push(() => mkWalker(SPB[id], 0, {rad: 16, hr: 20}));
    // other wildlife
    lone('coyote', 1, () => 0, 22, {rad: 18}); lone('coyote', 7, zr, 160);
    lone('rabbit', 5, () => 0, 18, {rad: 16}); lone('rabbit', 14, zb, 40);
    lone('skunk', 5, zr, 60); lone('opossum', 5, zr, 60); lone('chipmunk', 2, () => 0, 12, {rad: 14}); lone('chipmunk', 8, zr, 30); lone('fisher', 5, zr, 140);
    const spread = (id, n, g) => { for (let i = 0; i < n; i++) tasks.push(() => mkWalker(SPB[id], i < g ? 0 : zb(), {hr: i < g ? 20 : 130, rad: i < g ? 18 : 100})); };
    [['dog-golden', 6, 1], ['dog-boxer', 4, 0], ['dog-gsd', 5, 1], ['dog-dach-red', 2, 1], ['dog-dach-bt', 2, 0], ['dog-lab-black', 2, 0], ['dog-lab-yellow', 2, 0], ['dog-beagle', 2, 0], ['dog-husky', 2, 1], ['dog-collie', 2, 0], ['dog-corgi', 2, 1],
     ['cat-siamese', 4, 1], ['cat-black', 4, 1], ['cat-white', 4, 0], ['cat-calico', 4, 1], ['cat-orange', 3, 0], ['cat-gray', 3, 0], ['cat-tuxedo', 3, 0]].forEach(a => spread(a[0], a[1], a[2]));
    // wild turkey flocks: two toms (one leads) + hens foraging together
    const flock = (zi, hens, toms) => tasks.push(() => { const L = mkTurkey(true, zi, {rad: zi === 0 ? 16 : 60, hr: zi === 0 ? 20 : 90}); if (!L) return; const at = () => [L.x + rr(-5, 5), L.z + rr(-5, 5)];
      for (let i = 0; i < hens; i++) mkTurkey(false, zi, {at: at(), lead: L, off: 8, hx: L.x, hz: L.z}); for (let i = 1; i < toms; i++) mkTurkey(true, zi, {at: at(), lead: L, off: 12, hx: L.x, hz: L.z}); });
    flock(0, 4, 1); [3, 9, 13, 20, 25, 31, 36, 40, 17].forEach(zi => flock(zi, 5, 2));
    // birds
    const GREET = {sparrow: 3, robin: 2, starling: 2, bluebird: 2, cardinal: 2, 'cardinal-f': 1, woodpecker: 2};
    for (const b of BSP) for (let i = 0; i < b.n; i++) tasks.push(() => mkBird(b, i < (GREET[b.id] || 0) ? 0 : zb()));
    // owls: perched on snags/posts/ledges and gliding overhead
    const OW = [['horned', 14, 6, 2, 1], ['barred', 14, 6, 1, 1], ['snowy', 8, 6, 1, 1], ['barn', 10, 6, 1, 1]];
    for (const [sp, np, ng, gp, gg] of OW) { for (let i = 0; i < np; i++) tasks.push(() => mkOwl(sp, false, i < gp ? 0 : zb())); for (let i = 0; i < ng; i++) tasks.push(() => mkOwl(sp, true, i < gg ? 0 : zr())); }
    tasks.push(() => spawnFish());
    let k = 0; const run = () => { const te = performance.now() + (QS.get('wlsync') ? 1e9 : 9); while (k < tasks.length && performance.now() < te) { try { tasks[k](); } catch (e) { console.warn('wildlife task', k, e && e.message); } k++; } if (k < tasks.length) setTimeout(run, 24); else done(); }; run(); }

  /* ---------------- fish ---------------- */
  const FRIP = [];
  function spawnFish() {
    if (!fishCells.length) return;
    const mkSchool = (f, geo, c, ex) => { const cx = GX0 + ((c % NX) + 0.5) * CS + rr(-3, 3), cz = GZ0 + (((c / NX) | 0) + 0.5) * CS + rr(-3, 3); if (!fishOK(cx, cz)) return;
      const n = f.len < 0.2 ? 6 + Math.floor(rnd() * 6) : f.len < 0.45 ? 4 + Math.floor(rnd() * 4) : 2 + Math.floor(rnd() * 3), s = {x: cx, z: cz, hd: rnd() * TAU, spd: rr(0.25, 0.7) * (f.len > 0.5 ? 0.7 : 1), depth: rr(f.depth[0], f.depth[1]), f, fish: [], turn: rr(1, 4), dir: rnd() < 0.5 ? 1 : -1, ex};
      for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, FMAT); m.renderOrder = 40; const sc = f.len * rr(0.85, 1.15) * 1.3; m.scale.set(sc, sc, sc); s.fish.push({m, ox: rr(-3.2, 0.8) * (f.len > 0.5 ? 1.6 : 1), oz: rr(-2.2, 2.2), oy: rr(-0.06, 0.1), ph: rnd() * 9, on: false, x: cx, z: cz}); }
      schools.push(s); stats.counts['fish-' + f.id] = (stats.counts['fish-' + f.id] || 0) + n; stats.trisPer['fish-' + f.id] = geoTris(geo); };
    const cells = fishCells.slice(); for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    let ix = 0; for (const f of FISH) { const geo = fish(f); f.geo = geo; for (let i = 0; i < f.n; i++) mkSchool(f, geo, cells[(ix++) % cells.length], 0); }
    if (fishSpot) { const wx = fishSpot.wx, wz = fishSpot.wz; const near = fishCells.filter(c => Math.hypot(GX0 + ((c % NX) + 0.5) * CS - wx, GZ0 + (((c / NX) | 0) + 0.5) * CS - wz) < 70); const fs = ['bass', 'rainbow trout', 'carp', 'yellow perch', 'bluegill', 'brook trout', 'chain pickerel', 'golden shiner'];
      for (let i = 0; i < Math.min(near.length, 16); i++) { const f = FISH.find(q => q.id === fs[i % fs.length]) || FISH[0]; mkSchool(f, f.geo, near[(i * 5) % near.length], 1); } }
    const rg = new T.RingGeometry(0.88, 1, 24); rg.rotateX(-Math.PI / 2); for (let i = 0; i < 6; i++) { const m = new T.Mesh(rg, new T.MeshBasicMaterial({color: 0xcfe6ee, transparent: true, opacity: 0, depthWrite: false})); m.visible = false; m.renderOrder = 5; FRIP.push({m, t: 9}); root.add(m); }
    stats.schools = schools.length; stats.fish = schools.reduce((a, s) => a + s.fish.length, 0); }
  function schoolStep(s, dt) { s.turn -= dt; if (s.turn <= 0) { s.turn = rr(1.5, 4.5); s.hd += rr(-0.5, 0.5); if (rnd() < 0.2) s.dir = -s.dir; }
    const cx = Math.cos(s.hd), sz = Math.sin(s.hd), nx = s.x + cx * s.spd * dt, nz = s.z + sz * s.spd * dt;
    if (fishOK(nx, nz) && fishOK(nx + cx * 16, nz + sz * 16)) { s.x = nx; s.z = nz; } else { s.hd += s.dir * dt * 2.4; if (!fishOK(s.x, s.z)) { const c = fishCells[Math.floor(rnd() * fishCells.length)]; s.x = GX0 + ((c % NX) + 0.5) * CS; s.z = GZ0 + (((c / NX) | 0) + 0.5) * CS; } } }
  function fishPlace(s, q, dt) { const c = Math.cos(s.hd), sn = Math.sin(s.hd), w = Math.sin(ts * 0.5 + q.ph) * 0.8; let x = s.x + q.ox * c - (q.oz + w) * sn, z = s.z + q.ox * sn + (q.oz + w) * c; if (!fishOK(x, z)) { x = s.x; z = s.z; } q.x = x; q.z = z;
    q.m.position.set(x, WATER - s.depth - q.oy + Math.sin(ts * 0.9 + q.ph) * 0.04, z); q.m.rotation.set(Math.sin(ts * 2 + q.ph) * 0.06, -(s.hd + Math.sin(ts * (2.2 + s.spd * 3) + q.ph) * 0.2), 0); }

  /* ---------------- selection + tick ---------------- */
  let active = [], activeFish = [], vcam = null;
  /* the pond surface is opaque, so fish are drawn see-through (no depth test); skip any fish whose view line is blocked by the shore/terrain so they never show through land */
  function fblocked(q) { const dx = q.x - cam.x, dz = q.z - cam.z; if (dx * dx + dz * dz < 36) return false; for (let k = 1; k < 6; k++) { const t = k / 6; if (gH(cam.x + dx * t, cam.z + dz * t) > cam.y + (WATER - 0.2 - cam.y) * t + 0.15) return true; } return false; }
  function select() {
    if (!scn || !scn.camera) return; if (!vcam) vcam = new T.Vector3(); scn.camera.getWorldPosition(vcam); cam.x = vcam.x; cam.y = vcam.y; cam.z = vcam.z;
    const L = [], B = [], O = [];
    for (const e of ents) { const dx = e.x - cam.x, dz = e.z - cam.z, d2 = dx * dx + dz * dz; let R;
      if (e.k === 'walk') R = e.cls === 'small' ? VIS * 0.45 : VIS; else if (e.k === 'bird') R = VIS * 0.5; else R = e.glide ? VISO : VIS * 1.2; if (d2 > R * R) continue;
      (e.k === 'walk' ? L : e.k === 'bird' ? B : O).push([d2, e]); }
    const cut = (A, n) => { A.sort((a, b) => a[0] - b[0]); return A.slice(0, n).map(a => a[1]); };
    const sel = new Set([].concat(cut(L, CAP), cut(B, LITE ? 16 : 30), cut(O, LITE ? 14 : 26)));
    active = []; for (const e of ents) { if (sel.has(e)) { if (!e.on) { showE(e); e.lt = ts; } active.push(e); } else if (e.on) hideE(e); }
    // props
    const P = []; for (const p of props) { const d2 = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2; if (d2 < 190 * 190) P.push([d2, p]); } P.sort((a, b) => a[0] - b[0]); const ps = new Set(P.slice(0, LITE ? 24 : 42).map(a => a[1]));
    for (const p of props) { if (ps.has(p)) { p.y = gH(p.x, p.z); p.m.position.y = p.y - 0.05; if (!p.on) { p.on = true; root.add(p.m); } } else if (p.on) { p.on = false; root.remove(p.m); } }
    // fish
    const F = []; for (const s of schools) { const d0 = Math.hypot(s.x - cam.x, s.z - cam.z); if (d0 > VISF + 25) { for (const q of s.fish) if (q.on) { q.on = false; root.remove(q.m); } continue; }
      for (const q of s.fish) { const d2 = (q.x - cam.x) ** 2 + (q.z - cam.z) ** 2; if (d2 < VISF * VISF) F.push([d2, q, s]); else if (q.on) { q.on = false; root.remove(q.m); } } }
    F.sort((a, b) => a[0] - b[0]); const pick = []; for (const a of F) { if (pick.length >= CAPF) break; if (!fblocked(a[1])) pick.push(a); } const fs = new Set(pick.map(a => a[1])); activeFish = [];
    for (const a of F) { const q = a[1]; if (fs.has(q)) { if (!q.on) { q.on = true; root.add(q.m); } activeFish.push(a); } else if (q.on) { q.on = false; root.remove(q.m); } }
    if (signRef) signRef.g.position.y = gH(signRef.x, signRef.z); stats.visible = active.length; stats.visFish = activeFish.length; stats.visProps = ps.size; }
  function stepE(e, dt, anim) { if (e.k === 'walk') walkStep(e, dt, anim); else if (e.k === 'bird') birdStep(e, dt, anim); else owlStep(e, dt, anim); }
  function tick(t, dtm) {
    if (!stats.built || !root || window.FP_WILDLIFE_PAUSE) return; const dt = Math.min(dtm, 100) / 1000; ts = t / 1000; frameN++; camT -= dt; if (camT <= 0 || !vcam) { camT = 0.25; select(); }
    for (const e of active) { const d = Math.min(0.25, ts - (e.lt || ts)) || dt; e.lt = ts; stepE(e, d, true); }
    const n = ents.length; for (let i = frameN % 8; i < n; i += 8) { const e = ents[i]; if (e.on) continue; const d = Math.min(4, ts - (e.lt || ts)); if (d < 0.4) continue; e.lt = ts; stepE(e, d, false); }
    for (const s of schools) schoolStep(s, dt);
    for (const a of activeFish) fishPlace(a[2], a[1], dt);
    ripT -= dt; if (ripT <= 0 && activeFish.length) { ripT = rr(0.7, 2.2); const a = activeFish[Math.floor(rnd() * Math.min(activeFish.length, 24))], r = FRIP.find(q => q.t > 1.7); if (a && r && a[2].depth < 0.5) { r.t = 0; r.m.position.set(a[1].x, WATER + 0.03, a[1].z); r.m.visible = true; } }
    realSync();
    for (const r of FRIP) { if (r.t > 1.7) continue; r.t += dt; const u = r.t / 1.7; if (u >= 1) { r.m.visible = false; r.t = 9; continue; } r.m.scale.setScalar(0.4 + u * 2.2); r.m.material.opacity = 0.22 * (1 - u); }
  }
  if (window.AFRAME && !AFRAME.components['fpwildlife']) AFRAME.registerComponent('fpwildlife', {tick: function (t, dt) { try { tick(t, dt); } catch (e) { if (!tick.err) { tick.err = 1; console.warn('wildlife tick', e); } } }});

  /* ---------------- build, spot, menu ---------------- */
  const bcbs = [];
  function build(cb) {
    if (cb) bcbs.push(cb); if (stats.built) { while (bcbs.length) setTimeout(bcbs.shift(), 0); return; } if (root || building) return; building = true; T = window.THREE; scn = document.querySelector('a-scene'); const t0 = performance.now();
    root = new T.Group(); root.name = 'fp-wildlife'; W3D.root.add(root);
    MAT = new T.MeshLambertMaterial({vertexColors: true}); FMAT = new T.MeshLambertMaterial({vertexColors: true, emissive: new T.Color(0x0e1418), color: 0xcfe6e6, transparent: true, opacity: 0.88, depthTest: false, depthWrite: false});
    setupAvoid();
    buildGrid(() => { try { deriveSpot(); } catch (e) { console.warn('wildlife spot', e); } populate(() => { stats.built = true; building = false; try { realInit(); } catch (e) { console.warn('wildlife real', e); } stats.buildMs = Math.round(performance.now() - t0); stats.ents = ents.length; scn.setAttribute('fpwildlife', ''); stats.spot = {x: Math.round(SPOT.x), z: Math.round(SPOT.z), yaw: Math.round(SPOT.yaw)}; stats.fishSpot = fishSpot ? {x: Math.round(fishSpot.x), z: Math.round(fishSpot.z)} : null;
      let tr = 0; for (const k in stats.trisPer) { const v = parseInt(stats.trisPer[k]); if (v) tr += v * (stats.counts[k] || 0); } stats.allTris = tr;
      console.log('wildlife: built', ents.length, 'land/air animals,', stats.fish, 'fish in', schools.length, 'schools,', props.length, 'perch props; unique geos', stats.uniqueGeos, 'tris', Math.round(stats.uniqueTris), 'in', stats.buildMs, 'ms; spot', JSON.stringify(stats.spot), 'grid', JSON.stringify(stats.grid)); while (bcbs.length) bcbs.shift()(); }); }); }
  const hud = m => { try { if (W3D.toast) W3D.toast(m, 5000); else if (window.JFVR && JFVR.hud) JFVR.hud(m); } catch (e) {} };
  const ready = () => !!(window.W3D_READY && W3D.root && W3D.terrainH && W3D.teleportTo && W3D.terrainH(SPOT.x, SPOT.z) > 5 && window.THREE);
  function whenReady(fn) { const t = n => { if (ready() && (W3D.lakeExtent || n > 200)) fn(); else if (n < 1200) setTimeout(() => t(n + 1), 300); }; t(0); }
  function go() { whenReady(() => { build(() => { W3D.teleportTo(SPOT.x, undefined, SPOT.z, SPOT.yaw); setTimeout(() => W3D.teleportTo(SPOT.x, undefined, SPOT.z, SPOT.yaw), 900); hud('Raynham Wildlife Trail: wolves, wild turkeys, owls, dogs and cats, songbirds. Look to the pond for fish'); }); }); }
  function goFish() { whenReady(() => { build(() => { if (fishSpot) { W3D.teleportTo(fishSpot.x, undefined, fishSpot.z, fishSpot.yaw); hud('Fish of Raynham: bass, trout, perch, bluegill, pickerel, carp and shiners'); } else go(); }); }); }
  try { if (Array.isArray(window.FP_OPENHERITAGE_MENU)) { const M = window.FP_OPENHERITAGE_MENU; if (!M.some(e => e[0] === KEY)) M.push([KEY, LABEL]); } } catch (e) {}
  function boot() {
    if (!W3D.spots || !document.querySelector('a-scene') || !window.AFRAME) return setTimeout(boot, 300);
    for (const n of NAMES) if (!W3D.spots[n]) W3D.spots[n] = n === 'pond-fish' ? goFish : go;
    const sp = (QS.get('spot') || '').toLowerCase(), want = NAMES.includes(sp);
    const wait = n => { if (!ready() || (W3D.arrival && W3D.arrival.active)) { if (n < 1200) setTimeout(() => wait(n + 1), 300); return; }
      if (want) setTimeout(sp === 'pond-fish' ? goFish : go, 1200); else setTimeout(() => build(), LITE ? 12000 : 6000); };
    wait(0);
    setTimeout(() => { const inbox = document.getElementById('jf-inbox') || document.querySelector('#ui .tools'); if (inbox && !document.querySelector('#ui button[data-w="' + KEY + '"]')) { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = KEY; b.textContent = LABEL; b.addEventListener('click', e => { e.stopPropagation(); go(); }); inbox.appendChild(b); } }, 15000);
  }
  /* ---------------- real animal models (shared FPAnimals library, CC0 mint.gg models) ----------------
     Every species is one InstancedMesh. The old procedural entity keeps doing the thinking (paths, packs, perches)
     and stays invisible; its transform is copied onto the species instance each frame. */
  const FISHMETA = {"GX":36,"GY":14,"sp":{"bass":{"uv":[0.00390625,0.7783203125,0.4921875,0.1943359375],"asp":0.3948412698412698,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.04,0.06,0.02,0.0,0.0,0.0,0.0,0.04,0.11,0.1,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.21,0.23,0.19,0.13,0.06,0.0,0.1,0.22,0.28,0.28,0.21,0.1,0.04,0.04,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.09,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.17,0.3,0.37,0.36,0.3,0.24,0.19,0.25,0.36,0.46,0.46,0.36,0.26,0.23,0.23,0.22,0.19,0.15,0.1,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.17,0.21,0.13,0.03,0.0,0.0,0.0,0.0,0.0,0.11,0.11,0.25,0.43,0.48,0.42,0.38,0.42,0.52,0.63,0.63,0.51,0.44,0.42,0.42,0.4,0.37,0.33,0.29,0.22,0.16,0.1,0.04,0.0,0.0,0.0,0.0,0.0,0.14,0.32,0.28,0.19,0.1,0.01,0.0,0.0,0.0,0.03,0.09,0.24,0.42,0.61,0.6,0.57,0.59,0.67,0.78,0.77,0.67,0.62,0.61,0.61,0.58,0.56,0.52,0.46,0.4,0.34,0.27,0.22,0.15,0.08,0.02,0.0,0.0,0.08,0.25,0.42,0.36,0.27,0.17,0.15,0.15,0.18,0.21,0.26,0.35,0.5,0.66,0.78,0.75,0.77,0.84,0.93,0.93,0.85,0.81,0.79,0.79,0.77,0.74,0.7,0.64,0.57,0.51,0.45,0.37,0.21,0.06,0.0,0.0,0.0,0.01,0.19,0.38,0.49,0.39,0.32,0.31,0.32,0.35,0.38,0.44,0.52,0.63,0.72,0.71,0.75,0.8,0.82,0.83,0.83,0.82,0.81,0.84,0.81,0.78,0.75,0.71,0.66,0.61,0.53,0.49,0.3,0.11,0.0,0.0,0.0,0.0,0.07,0.25,0.42,0.33,0.23,0.14,0.12,0.13,0.16,0.2,0.29,0.44,0.59,0.53,0.53,0.57,0.62,0.63,0.65,0.64,0.63,0.62,0.66,0.62,0.59,0.56,0.53,0.48,0.43,0.36,0.31,0.27,0.18,0.14,0.09,0.0,0.0,0.13,0.31,0.28,0.17,0.07,0.0,0.0,0.0,0.0,0.02,0.2,0.39,0.43,0.35,0.34,0.4,0.43,0.44,0.46,0.46,0.44,0.43,0.48,0.44,0.4,0.38,0.34,0.3,0.25,0.19,0.12,0.09,0.04,0.0,0.0,0.0,0.0,0.14,0.19,0.11,0.02,0.0,0.0,0.0,0.0,0.06,0.18,0.27,0.37,0.27,0.17,0.15,0.22,0.24,0.26,0.27,0.27,0.26,0.24,0.32,0.27,0.22,0.19,0.16,0.11,0.07,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.04,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.22,0.31,0.21,0.11,0.03,0.0,0.04,0.05,0.07,0.08,0.08,0.07,0.06,0.22,0.13,0.03,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.13,0.14,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.12,0.19,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000000000000000000000000000000000000111000011110000000000000000000000000111111111111111110000000000111000000111111111111111111111100000011111000001111111111111111111111110001111111001111111111111111111111111110011111111111111111111111111111111110001111111111111111111111111111111110000111111111111111111111111111111111111011111100111111111111111111111111110011111000011111111111111111111110000000110000001111111111111111111000000000000000000111110000000011100000000000000000000001000000000001100000000000000000000000000000000000100000000000000"},"brook":{"uv":[0.50390625,0.7802734375,0.4921875,0.1904296875],"asp":0.3869047619047619,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.12,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.23,0.24,0.15,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.16,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.15,0.3,0.44,0.31,0.15,0.07,0.05,0.05,0.03,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.26,0.13,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.05,0.09,0.27,0.49,0.47,0.33,0.29,0.28,0.28,0.26,0.24,0.21,0.18,0.15,0.1,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.31,0.32,0.2,0.11,0.02,0.0,0.0,0.11,0.17,0.13,0.17,0.21,0.24,0.28,0.31,0.4,0.58,0.64,0.54,0.51,0.5,0.5,0.49,0.47,0.44,0.41,0.36,0.32,0.26,0.21,0.15,0.08,0.02,0.0,0.0,0.0,0.05,0.25,0.46,0.41,0.32,0.23,0.21,0.23,0.26,0.38,0.36,0.39,0.43,0.47,0.5,0.54,0.6,0.72,0.84,0.76,0.74,0.73,0.73,0.72,0.7,0.67,0.63,0.59,0.54,0.48,0.43,0.37,0.3,0.22,0.11,0.0,0.0,0.02,0.22,0.44,0.5,0.41,0.34,0.34,0.34,0.39,0.5,0.59,0.62,0.65,0.69,0.73,0.76,0.81,0.91,0.96,0.96,0.96,0.96,0.96,0.94,0.92,0.89,0.84,0.8,0.75,0.7,0.65,0.5,0.29,0.14,0.02,0.0,0.0,0.09,0.29,0.42,0.31,0.22,0.14,0.13,0.13,0.19,0.36,0.58,0.51,0.51,0.58,0.62,0.65,0.71,0.78,0.75,0.75,0.76,0.75,0.75,0.73,0.74,0.73,0.64,0.6,0.55,0.51,0.46,0.42,0.25,0.05,0.05,0.03,0.0,0.15,0.35,0.23,0.11,0.02,0.0,0.0,0.03,0.11,0.33,0.39,0.28,0.29,0.36,0.4,0.43,0.5,0.56,0.52,0.53,0.54,0.52,0.52,0.5,0.52,0.54,0.42,0.37,0.33,0.28,0.24,0.2,0.16,0.1,0.0,0.0,0.0,0.2,0.15,0.04,0.0,0.0,0.0,0.0,0.03,0.26,0.36,0.22,0.07,0.09,0.15,0.18,0.2,0.34,0.35,0.29,0.3,0.31,0.3,0.29,0.28,0.3,0.39,0.22,0.15,0.1,0.07,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.24,0.17,0.04,0.0,0.0,0.0,0.0,0.05,0.28,0.18,0.07,0.08,0.08,0.08,0.07,0.05,0.12,0.26,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.15,0.24,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.11,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.12,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000001000000000000000000000000000000000001111000000000000000001100000000000000111110000000000000000111000000000000111111111111000000000011111000010001111111111111111111000000111111111111111111111111111111111100011111111111111111111111111111111111101111111111111111111111111111111111100111111111111111111111111111111111111011111001111111111111111111111111111011110000111111111111111111111111100001100000011110000111111111111000000000000000001110000011100000011000000000000000000000000001100000001000000000000000000000000000100000000000000000000"},"rainbow":{"uv":[0.00390625,0.537109375,0.4921875,0.17578125],"asp":0.35714285714285715,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.18,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.04,0.26,0.26,0.12,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.16,0.36,0.43,0.29,0.12,0.03,0.02,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.18,0.19,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.03,0.11,0.34,0.58,0.44,0.3,0.25,0.24,0.24,0.22,0.19,0.17,0.14,0.09,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.14,0.36,0.23,0.11,0.0,0.0,0.0,0.0,0.15,0.11,0.08,0.12,0.17,0.2,0.24,0.27,0.42,0.63,0.6,0.49,0.45,0.44,0.43,0.42,0.39,0.37,0.33,0.29,0.24,0.18,0.11,0.04,0.0,0.0,0.0,0.0,0.0,0.07,0.29,0.41,0.29,0.18,0.1,0.1,0.14,0.2,0.32,0.29,0.34,0.38,0.42,0.46,0.49,0.58,0.75,0.79,0.7,0.66,0.66,0.65,0.64,0.61,0.58,0.55,0.51,0.45,0.4,0.32,0.25,0.17,0.08,0.0,0.0,0.0,0.0,0.22,0.46,0.49,0.39,0.32,0.31,0.35,0.4,0.53,0.51,0.55,0.59,0.63,0.67,0.7,0.77,0.9,0.99,0.91,0.88,0.88,0.87,0.86,0.83,0.8,0.76,0.72,0.67,0.61,0.53,0.46,0.37,0.27,0.15,0.0,0.0,0.0,0.23,0.46,0.41,0.3,0.23,0.22,0.24,0.3,0.46,0.62,0.58,0.62,0.65,0.67,0.69,0.76,0.78,0.78,0.79,0.8,0.8,0.8,0.8,0.78,0.76,0.72,0.68,0.63,0.58,0.54,0.49,0.42,0.19,0.0,0.0,0.0,0.08,0.31,0.35,0.22,0.1,0.02,0.0,0.02,0.14,0.38,0.42,0.36,0.42,0.43,0.45,0.47,0.56,0.57,0.56,0.58,0.58,0.59,0.58,0.58,0.56,0.54,0.51,0.47,0.42,0.37,0.32,0.27,0.22,0.15,0.04,0.0,0.0,0.14,0.3,0.18,0.05,0.0,0.0,0.0,0.03,0.2,0.4,0.25,0.15,0.22,0.24,0.25,0.28,0.41,0.37,0.36,0.37,0.37,0.39,0.37,0.37,0.36,0.34,0.31,0.27,0.22,0.17,0.12,0.07,0.02,0.0,0.0,0.0,0.0,0.17,0.11,0.0,0.0,0.0,0.0,0.0,0.0,0.22,0.23,0.08,0.0,0.0,0.02,0.03,0.08,0.31,0.16,0.14,0.15,0.15,0.17,0.15,0.15,0.14,0.12,0.1,0.05,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.17,0.05,0.0,0.0,0.0,0.0,0.0,0.14,0.2,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.15,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000001000000000000000000000000000000000001110000000000000000000000000000000000111110000000000000000111000000000000111111111110000000000001110000010000111111111111111110000000111110011111111111111111111111111000011111111111111111111111111111111111001111111111111111111111111111111111110111111111111111111111111111111111111011111111111111111111111111111111111001111000111111111111111111111111110000111000011110111111111111111110000000010000000110000011100000000000000000000000000010000001100000000000000000000000000000000000100000000000000000000"},"perch":{"uv":[0.50390625,0.5126953125,0.4921875,0.2255859375],"asp":0.4583333333333333,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.09,0.14,0.14,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.14,0.21,0.28,0.32,0.3,0.22,0.12,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.04,0.14,0.08,0.0,0.0,0.0,0.07,0.21,0.32,0.39,0.47,0.53,0.49,0.36,0.2,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.14,0.28,0.24,0.16,0.07,0.0,0.13,0.29,0.44,0.57,0.64,0.71,0.58,0.43,0.29,0.2,0.16,0.1,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.09,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.26,0.4,0.42,0.33,0.24,0.21,0.25,0.37,0.52,0.68,0.83,0.83,0.68,0.56,0.46,0.4,0.36,0.29,0.22,0.14,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.21,0.14,0.07,0.01,0.0,0.0,0.0,0.0,0.01,0.17,0.34,0.51,0.49,0.42,0.4,0.42,0.5,0.62,0.76,0.91,0.94,0.82,0.71,0.64,0.59,0.54,0.47,0.39,0.3,0.22,0.15,0.08,0.0,0.0,0.0,0.0,0.0,0.1,0.25,0.26,0.2,0.14,0.11,0.12,0.15,0.19,0.26,0.39,0.55,0.67,0.62,0.61,0.62,0.68,0.77,0.81,0.81,0.81,0.84,0.84,0.8,0.76,0.73,0.65,0.57,0.48,0.41,0.34,0.26,0.17,0.08,0.0,0.0,0.0,0.05,0.22,0.33,0.26,0.19,0.16,0.16,0.18,0.21,0.25,0.34,0.47,0.48,0.48,0.52,0.57,0.6,0.61,0.62,0.62,0.62,0.65,0.66,0.6,0.57,0.54,0.5,0.46,0.41,0.35,0.31,0.27,0.14,0.04,0.04,0.0,0.0,0.14,0.24,0.16,0.08,0.01,0.0,0.0,0.0,0.02,0.08,0.24,0.35,0.28,0.28,0.34,0.38,0.41,0.42,0.43,0.43,0.43,0.47,0.49,0.42,0.38,0.35,0.31,0.27,0.23,0.17,0.12,0.08,0.03,0.0,0.0,0.0,0.06,0.14,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.17,0.28,0.21,0.09,0.09,0.14,0.17,0.2,0.22,0.22,0.22,0.22,0.3,0.34,0.22,0.18,0.15,0.11,0.07,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.04,0.2,0.16,0.07,0.0,0.0,0.0,0.0,0.01,0.02,0.02,0.02,0.04,0.21,0.24,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.27,0.16,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.14,0.04,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000000000011000000000000000000000000000000000111111000000000000000000000000000001111111110000000000000000000001111001111111111000000000000000000001111111111111111111100000001110000000111111111111111111111110000011111000011111111111111111111111110000111111111111111111111111111111111110011111111111111111111111111111111111011111100111111111111111111111111110001111000001111111111111111111111000000100000000111100011111111110000000000000000000011100000000011110000000000000000000000000000000001110000000000000000000000000000000000110000000000000"},"bluegill":{"uv":[0.0458984375,0.25390625,0.408203125,0.2421875],"asp":0.5933014354066986,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.01,0.03,0.07,0.1,0.09,0.04,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.11,0.14,0.15,0.14,0.16,0.2,0.23,0.27,0.28,0.27,0.24,0.17,0.1,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.17,0.29,0.32,0.33,0.32,0.34,0.37,0.41,0.44,0.46,0.45,0.39,0.33,0.23,0.18,0.14,0.1,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.12,0.18,0.19,0.27,0.37,0.49,0.56,0.6,0.63,0.66,0.63,0.56,0.47,0.4,0.37,0.33,0.29,0.23,0.17,0.1,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.16,0.11,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.21,0.33,0.46,0.58,0.72,0.83,0.85,0.79,0.71,0.64,0.59,0.56,0.52,0.47,0.4,0.34,0.25,0.16,0.09,0.0,0.0,0.0,0.0,0.0,0.04,0.15,0.26,0.21,0.16,0.11,0.06,0.03,0.04,0.07,0.11,0.15,0.2,0.29,0.39,0.5,0.62,0.74,0.87,0.99,0.93,0.87,0.81,0.77,0.74,0.69,0.63,0.56,0.48,0.39,0.3,0.22,0.14,0.06,0.0,0.0,0.0,0.0,0.05,0.15,0.28,0.35,0.3,0.25,0.23,0.24,0.26,0.3,0.34,0.38,0.44,0.51,0.61,0.71,0.77,0.79,0.8,0.8,0.81,0.83,0.84,0.82,0.8,0.76,0.71,0.63,0.54,0.45,0.37,0.28,0.2,0.09,0.0,0.0,0.0,0.06,0.16,0.29,0.26,0.2,0.14,0.11,0.11,0.12,0.15,0.18,0.22,0.3,0.4,0.52,0.58,0.57,0.6,0.61,0.61,0.61,0.64,0.65,0.62,0.6,0.57,0.53,0.48,0.39,0.32,0.25,0.19,0.13,0.06,0.0,0.0,0.02,0.14,0.23,0.16,0.1,0.03,0.0,0.0,0.0,0.0,0.0,0.01,0.1,0.23,0.35,0.43,0.39,0.39,0.41,0.42,0.42,0.43,0.47,0.48,0.44,0.42,0.39,0.35,0.31,0.26,0.16,0.09,0.02,0.0,0.0,0.0,0.0,0.04,0.11,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.18,0.21,0.3,0.36,0.27,0.2,0.19,0.22,0.22,0.22,0.24,0.31,0.32,0.25,0.23,0.2,0.17,0.13,0.07,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.11,0.24,0.29,0.22,0.18,0.13,0.06,0.0,0.02,0.02,0.02,0.09,0.22,0.2,0.09,0.03,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.13,0.12,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.15,0.22,0.11,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.13,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000000000100000000000000000000000000000011111111110000000000000000000000111111111111111100000000000000000000011111111111111111111000000011000000001111111111111111111111000001111110000011111111111111111111111000011111111111111111111111111111111110000111111111111111111111111111111111110011111111111111111111111111111111110011111100000111111111111111111111100001111000001111111111111111111111000000000000000111111111111111111100000000000000000001111110000111110000000000000000000000000000000011110000000000000000000000000000000000100000000000000"},"pickerel":{"uv":[0.50390625,0.310546875,0.4921875,0.12890625],"asp":0.2619047619047619,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.23,0.18,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.43,0.4,0.25,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.2,0.09,0.0,0.0,0.0,0.0,0.1,0.38,0.47,0.48,0.29,0.1,0.05,0.08,0.1,0.1,0.13,0.13,0.13,0.13,0.13,0.13,0.13,0.1,0.08,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.28,0.3,0.14,0.0,0.0,0.0,0.0,0.15,0.32,0.65,0.47,0.31,0.28,0.3,0.33,0.33,0.36,0.36,0.36,0.36,0.36,0.36,0.36,0.33,0.29,0.25,0.2,0.14,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.19,0.49,0.34,0.18,0.04,0.0,0.0,0.05,0.29,0.64,0.67,0.54,0.51,0.53,0.56,0.56,0.58,0.58,0.58,0.58,0.58,0.58,0.58,0.55,0.51,0.48,0.43,0.36,0.27,0.19,0.11,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.35,0.57,0.41,0.27,0.23,0.25,0.3,0.43,0.72,0.9,0.79,0.76,0.79,0.81,0.81,0.84,0.84,0.84,0.84,0.84,0.84,0.83,0.8,0.77,0.74,0.68,0.61,0.52,0.44,0.35,0.24,0.15,0.08,0.05,0.0,0.0,0.0,0.28,0.63,0.59,0.43,0.38,0.38,0.41,0.59,0.83,0.74,0.75,0.79,0.79,0.81,0.83,0.94,0.86,0.87,0.89,0.89,0.89,0.86,0.89,0.94,0.77,0.72,0.69,0.66,0.59,0.55,0.46,0.37,0.15,0.0,0.0,0.0,0.03,0.34,0.59,0.4,0.23,0.15,0.15,0.19,0.47,0.63,0.51,0.52,0.56,0.57,0.58,0.61,0.74,0.64,0.64,0.66,0.66,0.66,0.63,0.67,0.77,0.56,0.49,0.46,0.43,0.36,0.33,0.28,0.23,0.17,0.07,0.0,0.0,0.15,0.46,0.39,0.18,0.0,0.0,0.0,0.11,0.44,0.43,0.26,0.28,0.3,0.32,0.33,0.37,0.54,0.38,0.39,0.41,0.41,0.41,0.38,0.44,0.64,0.34,0.25,0.2,0.18,0.13,0.08,0.03,0.0,0.0,0.0,0.0,0.0,0.22,0.37,0.2,0.0,0.0,0.0,0.05,0.31,0.52,0.27,0.04,0.05,0.08,0.1,0.1,0.2,0.4,0.15,0.17,0.18,0.18,0.18,0.15,0.27,0.57,0.23,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.22,0.16,0.03,0.0,0.0,0.0,0.09,0.43,0.35,0.11,0.0,0.0,0.0,0.0,0.0,0.22,0.32,0.0,0.0,0.0,0.0,0.0,0.0,0.18,0.44,0.17,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.31,0.14,0.0,0.0,0.0,0.0,0.0,0.0,0.31,0.22,0.0,0.0,0.0,0.0,0.0,0.0,0.09,0.2,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.22,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000001100000000000000000000000000000000001111000000000000000000000000000000000111110000000000000000000000000111100011111111111111111111100000000011111001111111111111111111111110000000111111111111111111111111111111110000011111111111111111111111111111111111000111111111111111111111111111111111110111111111111111111111111111111111110011111001111111111111111111111111100001111001111111111111111111111100000000111000111100000111000001110000000000010000011100000111000000111000000000000000001110000001100000001000000000000000000000000000100000000000000000000"},"carp":{"uv":[0.00390625,0.0185546875,0.4921875,0.212890625],"asp":0.43253968253968256,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.14,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.15,0.31,0.21,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.08,0.14,0.21,0.29,0.41,0.36,0.23,0.14,0.12,0.12,0.1,0.08,0.05,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.15,0.11,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.15,0.22,0.28,0.35,0.41,0.48,0.57,0.52,0.4,0.35,0.33,0.33,0.31,0.29,0.26,0.22,0.16,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.24,0.2,0.11,0.03,0.0,0.0,0.0,0.0,0.04,0.1,0.28,0.4,0.47,0.53,0.59,0.66,0.74,0.67,0.58,0.55,0.53,0.52,0.51,0.48,0.45,0.41,0.34,0.26,0.15,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.13,0.27,0.3,0.21,0.14,0.08,0.07,0.1,0.15,0.21,0.34,0.5,0.67,0.73,0.79,0.86,0.93,0.86,0.79,0.76,0.74,0.73,0.72,0.7,0.66,0.61,0.53,0.43,0.34,0.26,0.17,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.16,0.33,0.39,0.32,0.27,0.27,0.29,0.34,0.39,0.48,0.6,0.75,0.82,0.85,0.86,0.88,0.92,0.94,0.93,0.93,0.92,0.91,0.87,0.85,0.79,0.7,0.6,0.52,0.43,0.34,0.24,0.12,0.04,0.0,0.0,0.0,0.0,0.15,0.33,0.39,0.3,0.24,0.23,0.23,0.26,0.35,0.49,0.52,0.55,0.61,0.64,0.65,0.67,0.72,0.73,0.72,0.72,0.7,0.71,0.66,0.65,0.59,0.53,0.47,0.42,0.36,0.32,0.29,0.26,0.11,0.0,0.0,0.0,0.09,0.24,0.34,0.23,0.13,0.05,0.03,0.04,0.08,0.24,0.35,0.32,0.37,0.41,0.44,0.45,0.47,0.54,0.53,0.52,0.52,0.5,0.52,0.46,0.45,0.43,0.34,0.28,0.24,0.17,0.13,0.09,0.07,0.01,0.0,0.0,0.01,0.18,0.27,0.16,0.06,0.0,0.0,0.0,0.03,0.17,0.29,0.17,0.11,0.17,0.2,0.23,0.24,0.27,0.38,0.33,0.31,0.31,0.29,0.32,0.26,0.24,0.29,0.14,0.08,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.07,0.19,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.18,0.16,0.04,0.0,0.0,0.01,0.03,0.04,0.11,0.28,0.17,0.11,0.11,0.09,0.12,0.08,0.07,0.23,0.05,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.18,0.22,0.07,0.0,0.0,0.0,0.0,0.0,0.07,0.16,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.15,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000001000000000000000000000000000000000000111000000000000000000000000000000000111110000000000000000000000000000011111111111111100000000011110000001111111111111111111110000000111110000111111111111111111111110000011111111111111111111111111111111110000111111111111111111111111111111111100011111111111111111111111111111111111001111111111111111111111111111111111001111100011111111111111111111111000000111100001111011111111111111100000000011000000111000001111000001110000000000000000000000000111000000110000000000000000000000000001000000000000000000"},"shiner":{"uv":[0.50390625,0.015625,0.4921875,0.2197265625],"asp":0.44642857142857145,"d":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.14,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.19,0.22,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.15,0.36,0.3,0.16,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.11,0.12,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.11,0.32,0.49,0.35,0.23,0.2,0.2,0.18,0.17,0.14,0.1,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.02,0.19,0.22,0.12,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.08,0.13,0.19,0.36,0.56,0.55,0.47,0.45,0.44,0.43,0.41,0.37,0.34,0.29,0.23,0.17,0.09,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.2,0.33,0.23,0.14,0.07,0.05,0.08,0.11,0.16,0.21,0.26,0.31,0.37,0.41,0.51,0.67,0.77,0.71,0.69,0.69,0.67,0.65,0.62,0.58,0.53,0.47,0.39,0.31,0.23,0.15,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.03,0.21,0.4,0.37,0.31,0.29,0.31,0.35,0.4,0.45,0.5,0.55,0.61,0.65,0.72,0.84,0.98,0.95,0.94,0.93,0.91,0.9,0.86,0.82,0.77,0.7,0.62,0.54,0.46,0.37,0.28,0.18,0.07,0.0,0.0,0.0,0.0,0.02,0.2,0.37,0.27,0.18,0.14,0.14,0.18,0.26,0.43,0.63,0.65,0.63,0.68,0.72,0.72,0.73,0.79,0.8,0.82,0.82,0.81,0.8,0.77,0.73,0.68,0.62,0.54,0.49,0.42,0.37,0.27,0.15,0.0,0.0,0.0,0.03,0.19,0.27,0.16,0.06,0.0,0.0,0.0,0.05,0.18,0.39,0.51,0.41,0.39,0.44,0.48,0.48,0.49,0.57,0.56,0.57,0.57,0.57,0.55,0.53,0.49,0.44,0.38,0.31,0.25,0.19,0.13,0.06,0.0,0.0,0.0,0.0,0.17,0.19,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.16,0.36,0.35,0.19,0.14,0.2,0.23,0.23,0.26,0.34,0.31,0.32,0.32,0.32,0.31,0.28,0.25,0.2,0.14,0.08,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.08,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.28,0.16,0.02,0.0,0.0,0.0,0.0,0.08,0.14,0.07,0.08,0.08,0.08,0.06,0.05,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.13,0.0,0.0,0.0,0.0,0.0,0.0,0.09,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.15,0.07,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],"a":"000000000000000100000000000000000000000000000000000011100000000000000000000000000000000001111100000000000000000110000000000000111111000000000000000001110000000000011111111111111000000000111110000001111111111111111111100000001111111111111111111111111111111110000011111111111111111111111111111111100001111111111111111111111111111111111001111100011111111111111111111111110001111000001111111111111111111111000000111000000011110011111111111000000000000000000001110001111000000000000000000000000000100000111000000000000000000000000000000000001000000000000000000"}}};
  const RM = {
    'wolf-gray': ['gray-wolf', 4, 1], 'wolf-charcoal': ['gray-wolf', 4, 1.02, 0x5c5c62], 'wolf-silver': ['arctic-wolf', 4, 0.98, 0xf2f2f2], coyote: ['wild-coyote', 4, 0.95],
    rabbit: ['cottontail-rabbit', 0, 1, 0xffffff, 'hop'], skunk: ['striped-skunk', 4, 1], opossum: ['virginia-opossum', 4, 1], chipmunk: ['eastern-chipmunk', 0, 1, 0xffffff, 'hop'], fisher: ['striped-skunk', 4, 1.25, 0x3a2b22],
    'dog-golden': ['golden-retriever-dog', 4, 1], 'dog-boxer': ['boxer-dog', 4, 1], 'dog-gsd': ['german-shepherd-dog', 4, 1], 'dog-dach-red': ['dachshund-dog', 4, 1], 'dog-dach-bt': ['dachshund-dog', 4, 1, 0x4c3b34],
    'dog-lab-black': ['labrador-retriever-dog', 0, 1, 0xffffff, 'sit'], 'dog-lab-yellow': ['golden-retriever-dog', 4, 1, 0xfff1d6], 'dog-beagle': ['beagle-dog', 4, 1], 'dog-husky': ['husky-dog', 4, 1], 'dog-collie': ['border-collie-sheepdog', 4, 1], 'dog-corgi': ['corgi-dog', 4, 1],
    'cat-siamese': ['siamese-cat', 0, 1, 0xffffff, 'sit'], 'cat-black': ['black-cat', 0, 1, 0xffffff, 'sit'], 'cat-white': ['ragdoll-cat', 4, 0.9], 'cat-calico': ['calico-cat', 4, 1], 'cat-orange': ['orange-tabby-cat', 0, 1, 0xffffff, 'sit'], 'cat-gray': ['tabby-house-cat', 0, 1, 0xa8a8ac, 'sit'], 'cat-tuxedo': ['tuxedo-cat', 4, 1],
    'turkey-tom': ['wild-turkey', 2, 1.05], 'turkey-hen': ['wild-turkey', 2, 0.82, 0xd2c4b4],
    sparrow: ['house-sparrow', 0, 1], robin: ['robin', 0, 1], starling: ['house-sparrow', 0, 1.15, 0x3a3a46], bluebird: ['eastern-bluebird', 0, 1], cardinal: ['red-cardinal', 0, 1], 'cardinal-f': ['red-cardinal', 0, 1, 0xc0a888], woodpecker: ['red-headed-woodpecker', 0, 1, 0xffffff, 'cling'],
    'owl-horned': ['burrowing-owl', 0, 1.15, 0xa69480], 'owl-barred': ['burrowing-owl', 0, 1.05, 0xc4bcb0], 'owl-snowy': ['snowy-owl', 0, 1], 'owl-barn': ['barn-owl', 0, 1]
  };
  const FISHMAP = {'bass': 'bass', 'brook trout': 'brook', 'rainbow trout': 'rainbow', 'yellow perch': 'perch', 'bluegill': 'bluegill', 'chain pickerel': 'pickerel', 'carp': 'carp', 'golden shiner': 'shiner'};
  const RLOD2 = (LITE ? 38 : 65) ** 2; const REAL = {}, RFISH = {}; let realOn = false, _rm = null, _fx = null, _fy = null, _rc = null;
  const rkey = e => e.k === 'walk' ? e.sp.id : e.k === 'bird' ? e.id : (e.k === 'owl' && !e.glide ? 'owl-' + e.sp : null);
  function realInit() {
    realAPI(); if (!window.FPAnimals || QS.get('blocky')) return; realOn = true; _rm = new T.Matrix4(); _fx = new T.Matrix4().makeRotationY(Math.PI / 2); _fy = new T.Matrix4(); _rc = new T.Color();
    for (const e of ents) { const k = rkey(e); if (!k || !RM[k]) continue; const R = REAL[k] || (REAL[k] = {k, def: RM[k], list: [], im: null, st: 0}); R.list.push(e); e.rj = rr(0.93, 1.07) * R.def[2];
      if (R.def[4] === 'sit') { e.wait = 1e9; e.sitR = true; } }
    stats.real = {}; for (const k in REAL) stats.real[k] = REAL[k].def[0];
    // fish: one InstancedMesh per species from the photo atlas
    const meta = FISHMETA; if (meta) { const mat = FPAnimals.fishMaterial({color: 0xd6ecec, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false});
      for (const s of schools) { const nm = FISHMAP[s.f.id]; if (!nm) continue; const F = RFISH[nm] || (RFISH[nm] = {nm, list: [], im: null}); for (const q of s.fish) F.list.push([q, s]); }
      for (const nm in RFISH) { const F = RFISH[nm], g = FPAnimals.fishGeo(meta.sp[nm], meta.GX, meta.GY); const im = FPAnimals.instanced({geo: g, mat, name: 'fish-' + nm}, F.list.length); im.renderOrder = 40; root.add(im); F.im = im; F.tris = g.index.count / 3;
        for (let i = 0; i < F.list.length; i++) im.userData.anim.setXYZ(i, rnd() * 9, rr(0.7, 1.1), rr(7, 10)); im.userData.anim.needsUpdate = true; for (const [q] of F.list) q.m.visible = false; }
      stats.fishTris = Object.fromEntries(Object.keys(RFISH).map(k => [k, RFISH[k].tris])); } }
  function realLoad(R) { R.st = 1; FPAnimals.load(R.def[0], R.def[1]).then(src => { const im = FPAnimals.instanced(src, R.list.length); im.castShadow = false;
      const c = new T.Color(R.def[3] || 0xffffff); for (let i = 0; i < R.list.length; i++) { im.setColorAt(i, c); im.userData.anim.setXYZ(i, rnd() * 6.28, 0, 9 / Math.sqrt(Math.max(0.25, src.size.z))); }
      im.instanceColor.needsUpdate = true; root.add(im); R.im = im; R.tris = src.geo.index ? src.geo.index.count / 3 : src.geo.attributes.position.count / 3; R.st = 2; for (const e of R.list) e.g.visible = false;
      (stats.realTris = stats.realTris || {})[R.k] = R.tris; }).catch(err => { R.st = 3; console.warn('real model', R.def[0], err && err.message); }); }
  function realSync() {
    if (!realOn) return;
    for (const k in REAL) { const R = REAL[k]; if (R.st === 0) { if (R.list.some(e => e.on)) realLoad(R); continue; } if (R.st !== 2) continue;
      const im = R.im, an = im.userData.anim; let n = 0;
      for (let i = 0; i < R.list.length; i++) { const e = R.list[i]; if (!e.on) continue; const g = e.g;
        // far LOD: past RLOD metres the cheap low-poly stand-in draws instead (a few pixels tall at that range)
        if ((e.x - cam.x) ** 2 + (e.z - cam.z) ** 2 > RLOD2) { g.visible = true; continue; } g.visible = false; g.updateMatrix();
        if (R.def[4] === 'cling' && e.state === 'trunk') { _rm.makeRotationY(-Math.PI / 2); _rm.setPosition(e.x + 0.13, e.y - 0.08, e.z); _fy.makeScale(e.rj, e.rj, e.rj); _rm.multiply(_fy); }
        else { const s = e.rj / (g.scale.x || 1); _fy.makeScale(s, s, s); _rm.multiplyMatrices(g.matrix, _fx).multiply(_fy); }
        im.setMatrixAt(n, _rm); if (R.def[3]) { _rc.set(R.def[3]); im.setColorAt(n, _rc); }
        const mv = e.k === 'walk' && !e.sitR && e.wait <= 0 && R.def[1] ? Math.min(1.25, e.sp.speed * (e.spm || 1) / Math.max(0.3, e.sp.speed) + 0.05) : 0;
        an.setY(n, an.getY(n) + (mv - an.getY(n)) * 0.25); an.setX(n, e.ph0 === undefined ? (e.ph0 = rnd() * 6.28) : e.ph0); n++; }
      im.count = n; im.instanceMatrix.needsUpdate = true; an.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    for (const nm in RFISH) { const F = RFISH[nm], im = F.im; let n = 0; const an = im.userData.anim;
      for (let i = 0; i < F.list.length; i++) { const q = F.list[i][0]; if (!q.on) continue; q.m.updateMatrix(); im.setMatrixAt(n, q.m.matrix); n++; }
      im.count = n; im.instanceMatrix.needsUpdate = true; } }
  function realAPI() { FP_WILDLIFE.real = () => ({on: realOn, species: Object.fromEntries(Object.keys(REAL).map(k => [k, {model: REAL[k].def[0], st: REAL[k].st, n: REAL[k].list.length, drawn: REAL[k].im ? REAL[k].im.count : 0, tris: REAL[k].tris || 0}])),
    fish: Object.fromEntries(Object.keys(RFISH).map(k => [k, {n: RFISH[k].list.length, drawn: RFISH[k].im ? RFISH[k].im.count : 0, tris: RFISH[k].tris}]))});
  FP_WILDLIFE.realSync = () => realSync(); FP_WILDLIFE.gH = gH; }
  boot();
  window.FP_WILDLIFE = {stats: () => Object.assign({}, stats, {ents: ents.length, schools: schools.length, props: props.length, slots: SLOTS.length}), go, goFish, spot: SPOT, trail: () => TRAIL, root: () => root, ents: () => ents, find: id => ents.filter(e => (e.sp && (e.sp.id === id || e.sp.kind === id)) || e.id === id || (e.k === 'owl' && ('owl-' + e.sp + (e.glide ? '-glide' : '')) === id)).map(e => ({x: e.x, y: e.y, z: e.z, on: e.on})), cam: () => cam, schools: () => schools, okLand, fishOK, fishSpot: () => fishSpot, fishNear: () => { const s = schools.find(q => q.ex) || schools[0]; return s ? {x: s.x, z: s.z, y: WATER - s.depth, sx: s.fish.length} : null; }};
})();
