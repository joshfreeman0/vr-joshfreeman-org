/* Raynham top search bar (Dec 26 2026). Additive, 2D page only (desktop + phone 3D); never runs in a VR session,
   on the phone quick-glance card or the Iceland direct page. A compact gold/navy search pill at the top right of the world.
   Index = the world's own Go-to menu entries (every public spot, landmark, building, museum and exhibit the menu offers, including
   the ones menutabs.js keeps in its hidden inbox) + the public subpages. Picking a result clicks the real menu entry, so it uses
   exactly the world's existing go/teleport behaviour. Private / owner-only / excluded names are filtered out.
   Keys typed in the box never reach the movement controls (A-Frame listens on window, bubble phase); Esc closes; click outside closes. */
(function () {
  'use strict';
  if (window.FP_SEARCH) return;
  const ua = navigator.userAgent || '', QS = new URLSearchParams(location.search);
  if (window.FP_MGATE || window.FP_ICELAND_DIRECT || QS.get('search') === '0') return;
  if (/OculusBrowser|Quest|Pico|Wolvic|Mobile VR/i.test(ua) || QS.get('quest') === '1') return;
  window.FP_SEARCH = {version: 3};

  /* names that must never show up in search (private places, owner/family references, adult venue) */
  const BLOCK = /vesta|compound|family[\s-]*home|familyhome|josh|freeman|red[\s-]*planet|\brpl\b|owner|private|duettmann|michael\s*r(oa)?d|\bparcel\b|family\s*tree/i;
  const SKIP_ID = /^(speedbtn|hidebtn|helpbtn|buildbtn|tiltbtn|skybtn|seasonbtn|nsndbtn|watersoundbtn|realearthbtn|ng-gfx|fpabtn|friendsbtn|mpvoice|mpcount|voicerange|invitebtn|jf-fpc-come|jf-fpc-talk|wr-home2d|jf-frontpage|homebtn2d)$/;
  const PAGES = [
    ['Photos & PDF guide', '/raynham/guide/', 'Page'],
    ['Photo gallery', '/raynham/photos/', 'Page'],
    ['Quick tour (mobile)', '/raynham/mobile/', 'Page'],
    ['About & Restoration Plan', '/raynham/about/', 'Page'],
    ['Master plan & live progress', '/raynham/vr/plan/', 'Page'],
    ['Raynham structure & budget', '/raynham/vr/structure/', 'Page'],
    ['Credits & licenses', '/raynham/credits/', 'Page'],
    ['School & Education Network', '/raynham/vr/civic/school-network/', 'Page'],
    ['Civic desk (spots, events, guestbook)', '/raynham/civic/', 'Page']
  ];

  const css = document.createElement('style');
  css.textContent = `
#fps{position:fixed;top:calc(10px + env(safe-area-inset-top));right:calc(var(--fps-right, 12px) + env(safe-area-inset-right));z-index:2147483000;font:14px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;width:min(320px,calc(100vw - 24px));pointer-events:none}
#fps *{box-sizing:border-box}
#fps .fps-box{pointer-events:auto;display:flex;align-items:center;gap:6px;background:rgba(14,26,44,.86);border:1.5px solid #c9a24a;border-radius:999px;padding:0 6px 0 12px;height:40px;box-shadow:0 2px 10px rgba(0,0,0,.35);backdrop-filter:blur(4px)}
#fps .fps-box:focus-within{border-color:#ffd700;box-shadow:0 0 0 3px rgba(255,215,0,.25),0 2px 10px rgba(0,0,0,.35)}
#fps .fps-ic{flex:none;width:18px;height:18px;color:#ffd977}
#fps input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:15px/1.2 inherit;font-size:15px;padding:0;-webkit-appearance:none;appearance:none}
#fps input::placeholder{color:#cdbf95}
#fps input::-webkit-search-cancel-button{display:none}
#fps .fps-x{flex:none;display:none;border:0;background:transparent;color:#ffe9a8;font-size:20px;line-height:1;width:30px;height:30px;border-radius:50%;cursor:pointer;padding:0}
#fps.open .fps-x{display:block}
#fps .fps-list{pointer-events:auto;display:none;margin:6px 0 0;padding:4px;list-style:none;background:rgba(12,22,38,.96);border:1.5px solid #c9a24a;border-radius:12px;max-height:min(60vh,440px);overflow-y:auto;box-shadow:0 6px 20px rgba(0,0,0,.45)}
#fps.open .fps-list{display:block}
#fps .fps-list li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 10px;border-radius:8px;color:#fff;cursor:pointer}
#fps .fps-list li.sel,#fps .fps-list li:hover{background:rgba(255,215,0,.18)}
#fps .fps-list li .s{flex:none;font-size:11px;color:#ffe9a8;opacity:.8;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#fps .fps-list li.none{color:#cdbf95;cursor:default;justify-content:center}
#fps .fps-list li.none:hover{background:transparent}
#fps .fps-btn{display:none}
#fpux-wel .fps-wel{position:relative;margin:4px 0 14px;text-align:left}
#fpux-wel .fps-wel .fps-box{display:flex;align-items:center;gap:8px;background:rgba(8,18,32,.75);border:1.5px solid #c9a24a;border-radius:999px;padding:0 14px;height:48px;box-sizing:border-box}
#fpux-wel .fps-wel .fps-box:focus-within{border-color:#ffd700;box-shadow:0 0 0 3px rgba(255,215,0,.25)}
#fpux-wel .fps-wel .fps-ic{flex:none;width:20px;height:20px;color:#ffd977}
#fpux-wel .fps-wel input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:16px/1.2 inherit;padding:0;-webkit-appearance:none;appearance:none}
#fpux-wel .fps-wel input::placeholder{color:#cdbf95}
#fpux-wel .fps-wel input::-webkit-search-cancel-button{display:none}
#fpux-wel .fps-wel .fps-list{display:none;position:absolute;left:0;right:0;top:54px;z-index:5;margin:0;padding:4px;list-style:none;background:rgba(10,20,36,.98);border:1.5px solid #c9a24a;border-radius:12px;max-height:min(46vh,360px);overflow-y:auto;box-shadow:0 10px 28px rgba(0,0,0,.55);box-sizing:border-box}
#fpux-wel .fps-wel.open .fps-list{display:block}
#fpux-wel .fps-wel .fps-list li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 10px;border-radius:8px;color:#fff;cursor:pointer;font-size:15px}
#fpux-wel .fps-wel .fps-list li.sel,#fpux-wel .fps-wel .fps-list li:hover{background:rgba(255,215,0,.18)}
#fpux-wel .fps-wel .fps-list li .s{flex:none;font-size:11px;color:#ffe9a8;opacity:.8;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#fpux-wel .fps-wel .fps-list li.none{color:#cdbf95;cursor:default;justify-content:center;text-align:center}
#fpux-wel .fps-wel .fps-list li.none:hover{background:transparent}
#fpux-wel .fps-wel .fps-list li.hint{color:#cdbf95;cursor:default;justify-content:center;font-size:13px}
#fpux-wel .c{overflow:visible}
@media (max-width:700px){
 #fps{width:auto}
 #fps .fps-btn{pointer-events:auto;display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;border:1.5px solid #c9a24a;background:rgba(14,26,44,.86);color:#ffd977;padding:0;margin-left:auto;box-shadow:0 2px 10px rgba(0,0,0,.35)}
 #fps .fps-btn svg{width:20px;height:20px}
 #fps .fps-box{display:none}
 #fps.mopen{left:calc(10px + env(safe-area-inset-left));right:calc(10px + env(safe-area-inset-right))}
 #fps.mopen .fps-btn{display:none}
 #fps.mopen .fps-box{display:flex}
}
@media (pointer:coarse){#fps .fps-list li{padding:12px 10px;font-size:16px}}
`;
  (document.head || document.documentElement).appendChild(css);

  const ICON = '<svg class="fps-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg>';
  const root = document.createElement('div'); root.id = 'fps';
  root.innerHTML = '<button type="button" class="fps-btn" aria-label="Search places" title="Search places">' + ICON.replace('fps-ic', '') + '</button>'
    + '<div class="fps-box" role="search">' + ICON + '<input type="search" placeholder="Search places\u2026" aria-label="Search Raynham places and pages" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false" aria-controls="fps-list" aria-autocomplete="list"><button type="button" class="fps-x" aria-label="Close search">\u00d7</button></div>'
    + '<ul class="fps-list" id="fps-list" role="listbox"></ul>';
  const input = root.querySelector('input'), list = root.querySelector('.fps-list'), btn = root.querySelector('.fps-btn'), xbtn = root.querySelector('.fps-x');

  const CATALOG = [{"label":"Flying Saucer Behind the Bank","sec":"Raynham","w":"bank-saucer","kw":"flying saucer behind the bank bank saucer saucer mars obelisks"},{"label":"London - Cleopatra's Needle (Thames)","sec":"Earth places","w":"london-obelisk","kw":"cleopatra's needle cleopatras needle london thames embankment egyptian obelisk"},{"label":"Paris - Luxor Obelisk (Place de la Concorde)","sec":"Earth places","w":"paris-obelisk","kw":"luxor obelisk paris concorde egyptian obelisk"},{"label":"New York - Cleopatra's Needle (Central Park)","sec":"Earth places","w":"newyork-obelisk","kw":"cleopatra's needle new york central park egyptian obelisk"},{"label":"Thebes - Luxor Temple Obelisk","sec":"Earth places","w":"thebes-obelisk","kw":"thebes luxor temple obelisk egypt"},{"label":"Rome - Pantheon Obelisk","sec":"Earth places","w":"rome-obelisk","kw":"pantheon obelisk rome macuteo piazza della rotonda"},{"label":"Heliopolis - Obelisk of Senusret I","sec":"Earth places","w":"heliopolis-obelisk","kw":"heliopolis senusret obelisk al-masalla cairo"},{"label":"Egypt's New Administrative Capital","sec":"Earth places","w":"egypt-new-capital","kw":"egypt new administrative capital new capital iconic tower cairo nac"},{"label":"Walker Memorial Restoration Proposal Study","sec":"Walker Memorial · Page","href":"/raynham/walker-proposal/","kw":"walker proposal walker proposal study walker memorial building 50 morss hall restoration financial plan mit cambridge memorial drive bosworth blashfield"},{"label":"Open Cambridge: Cambridge & MIT city-data bay","sec":"Bank & Offices","w":"cambridge","kw":"Open Cambridge OpenCambridge Cambridge MIT Burhan Azeem Cambridge MA city data buildings streets trees utilities 1916 2026 Berkshire Street historical overlay"},{"label":"Walker Memorial: Open Cambridge then & now (1916 vs 2026)","sec":"Earth places","w":"walker-cambridge","kw":"Walker Cambridge Walker Memorial Open Cambridge then and now 1916 Bromley atlas 2026 aerial MIT Building 50 Memorial Drive Cambridge"},{"label":"Open Cambridge MIT & Memorial Drive corridor (BU Bridge to Kendall)","sec":"Earth places","w":"mit-corridor","kw":"Open Cambridge MIT corridor Memorial Drive BU Bridge Walker Memorial Kendall Stata Cambridge MA real buildings streets trees street lights"},{"label":"UnLAB exhibit","sec":"Bank & Offices","w":"unlab","kw":"UnLAB Unlab UnLAB Inc UnLAB LLC Charles Chase Fluctuation Flow Propulsion Resonant Tunneling Diode RTD MIT IAP SBIR Sandia UCLA"},{"label":"Raynham history: Keys to the Pond","sec":"Area History","id":"jf-h-fp-keys"},{"label":"The pond in the past","sec":"Area History","id":"jf-h-fp-past"},{"label":"The pond today","sec":"Area History","id":"jf-h-fp-now"},{"label":"Restoring the pond","sec":"Area History","id":"jf-h-fp-future"},{"label":"Restoration plan & timeline","sec":"Area History","id":"jf-h-fp-plan"},{"label":"Restored lake overview","sec":"Area History","href":"/raynham/?spot=restored-lake"},{"label":"Raynham Center","sec":"Area History","id":"jf-h-ray-center"},{"label":"Raynham Stone Church","sec":"Area History","id":"jf-h-ray-church"},{"label":"Raynham Town Hall","sec":"Area History","w":"raynham-town-hall"},{"label":"American Legion Post 405","sec":"Area History","w":"legion405","id":"legion405link"},{"label":"Memorial Plaza","sec":"Area History","id":"jf-h-memorial"},{"label":"First Light Welcome Center","sec":"Area History","id":"jf-h-welcome-center"},{"label":"Museum of the Wampanoag","sec":"Area History","id":"jf-h-wamp-museum"},{"label":"Taunton Library","sec":"Area History","w":"taunton-library"},{"label":"Metalwork Heritage Quarter","sec":"Area History","w":"metalwork-heritage"},{"label":"Bridgewater Heritage Hall","sec":"Area History","id":"jf-h-bw-heritage"},{"label":"Wampanoag history (Honor Wall)","sec":"Area History","id":"jf-h-native"},{"label":"Pyramid park (24/495)","sec":"Raynham & Restoration Plan","w":"pyramid"},{"label":"Houseboat (sleep aboard)","sec":"Raynham & Restoration Plan","w":"houseboat"},{"label":"Greenhouse","sec":"Raynham & Restoration Plan","w":"greenhouse"},{"label":"Pond Dock","sec":"Raynham & Restoration Plan","w":"pond-dock"},{"label":"Pond view (H)","sec":"Raynham & Restoration Plan","w":"home"},{"label":"Railroad Tunnel Portal (Thrasher St)","sec":"Raynham & Restoration Plan","w":"railroad-tunnel"},{"label":"Palace Suite Directory","sec":"Raynham & Restoration Plan","w":"palace-suites"},{"label":"Windsor Tower Suites","sec":"Raynham & Restoration Plan","w":"windsor-suites"},{"label":"Debutante Hotel Suites","sec":"Raynham & Restoration Plan","w":"hotel-suites"},{"label":"Pharos top","sec":"Raynham & Restoration Plan","id":"pharosbtn"},{"label":"Rocket Pad (by the Bank)","sec":"Raynham & Restoration Plan","w":"rocket-pad","id":"rocketpad-go"},{"label":"Dinosaur Park","sec":"Raynham & Restoration Plan","w":"dinosaurs","id":"dinos-go"},{"label":"Hockomock Swamp Dinosaur","sec":"Raynham & Restoration Plan","w":"dinosaur","id":"dino-go"},{"label":"Art Museum & Exhibition Hall","sec":"Raynham & Restoration Plan","w":"multi-artist-gallery"},{"label":"Open Heritage: Keys to Raynham","sec":"Raynham & Restoration Plan","w":"open-heritage"},{"label":"Raynham Wildlife Trail","sec":"Raynham & Restoration Plan","w":"wildlife"},{"label":"Raynham Farm","sec":"Raynham & Restoration Plan","w":"farm"},{"label":"Pond Walk (0.31-mile loop)","sec":"Raynham & Restoration Plan","w":"pond-walk"},{"label":"Pond Walk: Geese, Ducks & Gulls","sec":"Raynham & Restoration Plan","w":"pond-walk-geese"},{"label":"Memorial Plaza (7 emblems + Honor Wall)","sec":"Raynham & Restoration Plan","w":"pond-walk-memorial"},{"label":"Pond Walk: Stone Rotunda","sec":"Raynham & Restoration Plan","w":"pond-walk-rotunda"},{"label":"Pond Walk: Bandstand","sec":"Raynham & Restoration Plan","w":"pond-walk-bandstand"},{"label":"Pond Walk: North Overlook","sec":"Raynham & Restoration Plan","w":"pond-walk-overlook"},{"label":"Pond Walk: Ballfield","sec":"Raynham & Restoration Plan","w":"pond-walk-baseball"},{"label":"Pond Walk: Tennis Courts","sec":"Raynham & Restoration Plan","w":"pond-walk-tennis"},{"label":"Pond Walk: Playground","sec":"Raynham & Restoration Plan","w":"pond-walk-playground"},{"label":"Pond Walk: Recreation Office","sec":"Raynham & Restoration Plan","w":"pond-walk-recreation"},{"label":"Palais: forecourt","sec":"Palais de l'Étang du Roi","match":"forecourt"},{"label":"Palais: aerial over the hill","sec":"Palais de l'Étang du Roi","match":"aerial over the hill"},{"label":"the Palace Aquarium (Vestibule d'honneur)","sec":"Palais de l'Étang du Roi","match":"the Palace Aquarium (Vestibule d'honneur)"},{"label":"Palais: Église: basement kitchen & cafeteria","sec":"Palais de l'Étang du Roi","match":"Église: basement kitchen & cafeteria"},{"label":"Next-Gen Living Promenade (Demo)","sec":"Raynham & Restoration Plan","id":"ng-demo"},{"label":"Palais de l'Étang du Roi (Raynham)","sec":"Raynham & Restoration Plan","id":"palaislink"},{"label":"Bank terrace","sec":"Bank compound","w":"terrace"},{"label":"Banking hall","sec":"Bank compound","w":"hall"},{"label":"Bank vault","sec":"Bank compound","w":"vault"},{"label":"Wampum World showcase","sec":"Bank compound","w":"showcase"},{"label":"Executive office","sec":"Bank compound","w":"office"},{"label":"Upper suite (bank tower L6)","sec":"Bank compound","w":"residence"},{"label":"Guest apartment (bank tower L5)","sec":"Bank compound","w":"guest"},{"label":"Conservatory","sec":"Bank compound","w":"conservatory"},{"label":"Propulsion hall","sec":"Bank compound","w":"propulsion"},{"label":"UFO room","sec":"Bank compound","w":"ufo"},{"label":"Grand Ballroom","sec":"Rooms","id":"ballroomlink"},{"label":"Ballroom Circuit","sec":"Rooms","id":"unilink"},{"label":"Court tennis: Charleston","sec":"Rooms","id":"ctlink-charleston"},{"label":"Court tennis: Newport","sec":"Rooms","id":"ctlink-newport"},{"label":"Court tennis: Boston","sec":"Rooms","id":"ctlink-boston"},{"label":"New Zealand","sec":"Rooms","room":"nz"},{"label":"Australia","sec":"Rooms","room":"australia"},{"label":"Samoa","sec":"Rooms","room":"samoa"},{"label":"Hawaii","sec":"Rooms","room":"hawaii"},{"label":"Royal Family","sec":"Rooms","room":"royal"},{"label":"Founders Hall (projects & people)","sec":"Exhibits","w":"founders"},{"label":"Drone Hangar (H18)","sec":"Exhibits","w":"hangar"},{"label":"Planet Labs","sec":"Exhibits","w":"planet","id":"jf-x-planet"},{"label":"Starmind","sec":"Exhibits","w":"starmind","id":"jf-x-starmind"},{"label":"Terafab","sec":"Exhibits","w":"terafab","id":"jf-x-terafab"},{"label":"Tesla","sec":"Exhibits","w":"tesla","id":"jf-x-tesla"},{"label":"Boring Loop","sec":"Exhibits","w":"boring","id":"jf-x-boring"},{"label":"SolarCity","sec":"Exhibits","w":"solarcity","id":"jf-x-solarcity"},{"label":"Demographic Futures & Family Program","sec":"Exhibits","w":"demographic-futures"},{"label":"Family Economics & Relationship Insurance","sec":"Exhibits","w":"relationship-insurance"},{"label":"Schools, Dinosaurs & Hockomock Swamp","sec":"Exhibits","w":"schools-dinosaurs"},{"label":"Family Media Studio (movies, TV, music)","sec":"Exhibits","w":"family-media"},{"label":"Structure & budget exhibit","sec":"Exhibits","w":"structure","id":"structurebtn"},{"label":"Lake plan, timeline & progress","sec":"Exhibits","w":"plan","id":"planbtn"},{"label":"Show my design","sec":"Exhibits","id":"designbtn"},{"label":"Château (front court)","sec":"Versailles","w":"versailles"},{"label":"Gardens","sec":"Versailles","w":"versailles-gardens"},{"label":"Grand Canal","sec":"Versailles","w":"versailles-canal"},{"label":"Trianon","sec":"Versailles","w":"versailles-trianon"},{"label":"Town","sec":"Versailles","w":"versailles-town"},{"label":"Hall of Mirrors","sec":"Versailles","w":"versailles-mirrors"},{"label":"King's bedroom","sec":"Versailles","w":"versailles-bedroom"},{"label":"State Apartments","sec":"Versailles","w":"versailles-apartments"},{"label":"Chapel","sec":"Versailles","w":"versailles-chapel"},{"label":"Opera","sec":"Versailles","w":"versailles-opera"},{"label":"Jeu de Paume","sec":"Versailles","w":"versailles-jeudepaume"},{"label":"Faneuil Hall","sec":"Boston & area","w":"bos-faneuil","id":"jf-b-faneuil"},{"label":"State House","sec":"Boston & area","w":"bos-statehouse","id":"jf-b-statehouse"},{"label":"Common & Public Garden","sec":"Boston & area","w":"bos-common","id":"jf-b-common"},{"label":"Old North Church","sec":"Boston & area","w":"bos-oldnorth","id":"jf-b-oldnorth"},{"label":"Bunker Hill","sec":"Boston & area","w":"bos-bunkerhill","id":"jf-b-bunkerhill"},{"label":"USS Constitution","sec":"Boston & area","w":"bos-constitution","id":"jf-b-constitution"},{"label":"Harbor & Seaport","sec":"Boston & area","w":"bos-teaparty","id":"jf-b-teaparty"},{"label":"Back Bay & Copley","sec":"Boston & area","w":"bos-backbay","id":"jf-b-backbay"},{"label":"Fenway Park","sec":"Boston & area","w":"bos-fenway","id":"jf-b-fenway"},{"label":"MIT","sec":"Boston & area","w":"bos-mit","id":"jf-b-mit"},{"label":"Harvard","sec":"Boston & area","w":"bos-harvard","id":"jf-b-harvard"},{"label":"Quincy","sec":"Boston & area","w":"bos-quincy","id":"jf-b-quincy"},{"label":"Brockton","sec":"Boston & area","w":"bos-brockton","id":"jf-b-brockton"},{"label":"North Easton","sec":"Boston & area","w":"bos-easton","id":"jf-b-easton"},{"label":"Bridgewater","sec":"Boston & area","w":"bos-bridgewater","id":"jf-b-bridgewater"},{"label":"Plymouth","sec":"Boston & area","w":"bos-plymouth","id":"jf-b-plymouth"},{"label":"Tonight: South Station","sec":"Boston & area","w":"bos-night","id":"jf-b-night"},{"label":"St. Cecilia's (walk in)","sec":"Boston & area","w":"bos-cecilia","id":"jf-b-cecilia"},{"label":"Loretta's Last Call (room)","sec":"Boston & area","w":"bos-loretta","id":"jf-b-loretta"},{"label":"Fenway Park field (Red Sox)","sec":"Boston & area","w":"bos-ballpark","id":"jf-b-ballpark"},{"label":"Downtown Crossing: Macy's, T.J.Maxx","sec":"Boston & area","w":"bos-dtx","id":"jf-b-dtx"},{"label":"Public Garden & Common","sec":"Boston & area","w":"bos-garden","id":"jf-b-garden"},{"label":"TD Garden (Celtics / Bruins)","sec":"Boston & area","w":"bos-tdgarden","id":"jf-b-tdgarden"},{"label":"Gillette Stadium (Patriots)","sec":"Boston & area","w":"bos-gillette","id":"jf-b-gillette"},{"label":"Cathedral of the Holy Cross","sec":"Boston & area","w":"bos-holycross","id":"jf-b-holycross"},{"label":"St Paul's Cathedral","sec":"London","w":"ldn-stpauls","id":"jf-l-stpauls"},{"label":"Bank of England","sec":"London","w":"ldn-bank","id":"jf-l-bank"},{"label":"City towers","sec":"London","w":"ldn-towers","id":"jf-l-towers"},{"label":"The Monument","sec":"London","w":"ldn-monument","id":"jf-l-monument"},{"label":"Guildhall","sec":"London","w":"ldn-guildhall","id":"jf-l-guildhall"},{"label":"Tower of London","sec":"London","w":"ldn-tower","id":"jf-l-tower"},{"label":"Tower Bridge","sec":"London","w":"ldn-towerbridge","id":"jf-l-towerbridge"},{"label":"Millennium Bridge & Tate","sec":"London","w":"ldn-millennium","id":"jf-l-millennium"},{"label":"Parliament & Big Ben","sec":"London","w":"ldn-parliament","id":"jf-l-parliament"},{"label":"Buckingham Palace","sec":"London","w":"ldn-palace","id":"jf-l-palace"},{"label":"Trafalgar Square","sec":"London","w":"ldn-trafalgar","id":"jf-l-trafalgar"},{"label":"Corporate Base (Bridgewater)","sec":"Earth places","w":"bridgewater"},{"label":"Alden Square viewpoint","sec":"Earth places","w":"aldensquare"},{"label":"Raynham Center & routes","sec":"Earth places","w":"raynham"},{"label":"Dunkin' (Broadway, Raynham)","sec":"Earth places","w":"dunkin"},{"label":"Walker Memorial (Boston)","sec":"Earth places","w":"walker"},{"label":"Drive Plans Concourse (all plans)","sec":"Drive Project Plans","w":"drive-plans"},{"label":"Widett Circle Stadium & Park (plans room)","sec":"Drive Project Plans","w":"widett-plans"},{"label":"Widett Circle Stadium in Boston (3D, South Boston)","sec":"Earth places","w":"widett-stadium","kw":"Widett Widett Circle Stadium football stadium soccer stadium Boston stadium arch retractable roof AMOVRVS high-speed rail stadium platform"},{"label":"Widett Circle stadium station (high-speed platform)","sec":"Earth places","w":"widett-station","kw":"Widett station platform high speed train stadium station Red Line commuter rail"},{"label":"Ama rail hub (I-495 / Route 24) - high-speed spine to Walker","sec":"Earth places","w":"ama-rail","kw":"Ama Ama rail Ama rail hub western capital pyramid I-495 Route 24 high speed electric rail spine Walker"},{"label":"Walker Memorial rail end (Ama - Widett - Walker spine)","sec":"Earth places","w":"walker-rail","kw":"Walker rail Walker Memorial MIT Kendall high speed rail spine Ama Widett"},{"label":"Red Line upgrade: Widett Circle hub to Kendall/MIT","sec":"Earth places","w":"widett-station","kw":"Red Line redline MBTA subway Andrew Broadway Widett Kendall MIT Harvard"},{"label":"Commuter Rail upgrade: Widett Circle to South Station","sec":"Earth places","w":"widett-station","kw":"Commuter Rail commuter MBTA electric 25 kV South Station Widett Old Colony Fairmount Stoughton"},{"label":"The Barn of Animals (all ages)","sec":"Drive Project Plans","w":"barn-of-animals"},{"label":"Calf Pasture Pumping Station","sec":"Drive Project Plans","w":"calf-pasture"},{"label":"Linden Street Court Tennis","sec":"Drive Project Plans","w":"linden-court-tennis"},{"label":"King Philip Tennis Courts","sec":"Drive Project Plans","w":"king-philip-tennis"},{"label":"Raynham Tennis Courts","sec":"Drive Project Plans","w":"raynham-ms-tennis"},{"label":"BSU Tennis Complex","sec":"Drive Project Plans","w":"bsu-tennis"},{"label":"Taunton State Hospital Regeneration","sec":"Drive Project Plans","w":"taunton-state-hospital"},{"label":"Ados Israel Synagogue","sec":"Drive Project Plans","w":"ados-israel"},{"label":"Goodmayes Complex Upgrade","sec":"Drive Project Plans","w":"goodmayes"},{"label":"NHS Mental Health: model ward","sec":"Drive Project Plans","w":"nhs-model-ward"},{"label":"London: Vacant & At-Risk Buildings","sec":"Drive Project Plans","w":"london-at-risk"},{"label":"Aquaponics City Farm","sec":"Drive Project Plans","w":"aquaponics-farm"},{"label":"Cohousing (12 homes)","sec":"Drive Project Plans","w":"cohousing"},{"label":"Thermae Vita bathhouse","sec":"Drive Project Plans","w":"thermae-vita"},{"label":"Barnyard Pets & Kitchen Garden","sec":"Drive Project Plans","w":"barnyard-garden"},{"label":"All plans: catalog page","sec":"Drive Project Plans","id":"dpcat2d"},{"label":"Gamle Stavanger & Sailing Club","sec":"Earth places","w":"gamle-stavanger"},{"label":"Stavanger: Vågen Old Harbour","sec":"Earth places","w":"stavanger-harbor"},{"label":"Stavanger: Sailing Club dock","sec":"Earth places","w":"stavanger-sailing-club"},{"label":"Iceland Refuge","sec":"Earth places","w":"iceland"},{"label":"Lighthouse (Raynham)","sec":"Earth places","w":"raynham-lighthouse"},{"label":"Davol Park pickleball (Taunton)","sec":"Earth places","w":"davol-park"},{"label":"Taunton Library: reading room","sec":"Earth places","w":"taunton-library-reading"},{"label":"Taunton Library: upper gallery","sec":"Earth places","w":"taunton-library-gallery"},{"label":"Taunton Library: basement hall","sec":"Earth places","w":"taunton-library-basement"},{"label":"Taunton Library: stack wing","sec":"Earth places","w":"taunton-library-wing"},{"label":"Holy Cross Cathedral (Boston)","sec":"Earth places","w":"holy-cross"},{"label":"Holy Cross: nave & altar","sec":"Earth places","w":"holy-cross-nave"},{"label":"St. Mary's, Taunton","sec":"Earth places","w":"st-marys-taunton"},{"label":"St. Mary's: nave","sec":"Earth places","w":"st-marys-taunton-nave"},{"label":"St. Jude, Taunton","sec":"Earth places","w":"st-jude-taunton"},{"label":"St. Jude: nave","sec":"Earth places","w":"st-jude-taunton-nave"},{"label":"Raynham: Stone Church","sec":"Earth places","w":"raynham-church"},{"label":"Raynham Police","sec":"Earth places","w":"raynham-police"},{"label":"Raynham Fire","sec":"Earth places","w":"raynham-fire"},{"label":"BSU: Campus + Boyden Hall","sec":"Earth places","w":"bsu-campus"},{"label":"BSU: Bridgewater Station","sec":"Earth places","w":"bsu-station"},{"label":"BSU: Tinsley Center","sec":"Earth places","w":"bsu-tinsley-center"},{"label":"BSU: Indoor Athletic Complex","sec":"Earth places","w":"bsu-sporting-center"},{"label":"BSU: Wellness + Recovery Spa","sec":"Earth places","w":"bsu-spa"},{"label":"BSU: Tennis Complex","sec":"Earth places","w":"bsu-tennis-center"},{"label":"BSU: Dance Complex","sec":"Earth places","w":"bsu-dance"},{"label":"BSU: Swenson Field","sec":"Earth places","w":"bsu-swenson"},{"label":"Chicago (Millennium Park & skyline)","sec":"Earth places","w":"chicago"},{"label":"Chicago House Music (The Warehouse)","sec":"Earth places","w":"chicago-house"},{"label":"Chicago 1893 World's Fair","sec":"Earth places","w":"chicago-fair"},{"label":"Detroit (Riverfront & RenCen)","sec":"Earth places","w":"detroit"},{"label":"Detroit 8 Mile Hip-Hop Stage","sec":"Earth places","w":"detroit-8mile"},{"label":"Detroit Motor City: GM & Ford","sec":"Earth places","w":"detroit-auto"},{"label":"Rome: Colosseum & Forum","sec":"Earth places","w":"rome"},{"label":"Paris: Eiffel Tower","sec":"Earth places","w":"paris"},{"label":"Kyoto: Torii, Pagoda & Zen Garden","sec":"Earth places","w":"kyoto"},{"label":"Gothenburg & West Coast Archipelago","sec":"Earth places","w":"gothenburg"},{"label":"Giza: Pyramids & Sphinx","sec":"Earth places","w":"giza"},{"label":"Swiss Alps: Matterhorn","sec":"Earth places","w":"matterhorn"},{"label":"Machu Picchu, Peru","sec":"Earth places","w":"machu-picchu"},{"label":"Sheffield: Plate & Britannia","sec":"Earth places","w":"sheffield-britannia"},{"label":"Taunton: Reed & Barton","sec":"Earth places","w":"taunton-britannia"},{"label":"Providence Jewelry District","sec":"Earth places","w":"providence-jewelry"},{"label":"Western Stone-Setters","sec":"Earth places","w":"western-stone-setters"},{"label":"Gift & Outlet Stores","sec":"Earth places","w":"global-gift-outlets"},{"label":"Raynham Brand Profit Wall","sec":"Earth places","w":"fowling-pond-brand"},{"label":"Places (Real Earth)","sec":"Earth places","id":"placesbtn"},{"label":"Whole Earth (fly anywhere)","sec":"Earth places","id":"globeearth"},{"label":"Fly to any place…","sec":"Earth places","id":"globefind"},{"label":"My builds on Earth","sec":"Earth places","id":"globebuilds"},{"label":"Launch pad (Bridgewater)","sec":"Space & SpaceX","w":"launchpad"},{"label":"Department of the Star Fleet (base)","sec":"Space & SpaceX","w":"starfleet"},{"label":"Flying saucer","sec":"Space & SpaceX","w":"saucer"},{"label":"Rocket yard (18)","sec":"Space & SpaceX","w":"rockets"},{"label":"Mars Colony","sec":"Space & SpaceX","id":"marsgo"},{"label":"Starbase, Texas","sec":"SpaceX · Tesla · xAI sites","w":"starbase"},{"label":"Terafab (planned), Texas","sec":"SpaceX · Tesla · xAI sites","w":"terafab-texas"},{"label":"Starmind: Gigasat Factory, Bastrop","sec":"SpaceX · Tesla · xAI sites","w":"starmind-gigasat"},{"label":"Giga Texas, Austin","sec":"SpaceX · Tesla · xAI sites","w":"giga-texas"},{"label":"Giga Nevada, Reno","sec":"SpaceX · Tesla · xAI sites","w":"giga-nevada"},{"label":"Giga Berlin, Germany","sec":"SpaceX · Tesla · xAI sites","w":"giga-berlin"},{"label":"Giga Shanghai, China","sec":"SpaceX · Tesla · xAI sites","w":"giga-shanghai"},{"label":"Tesla Fremont Factory","sec":"SpaceX · Tesla · xAI sites","w":"tesla-fremont"},{"label":"SpaceX HQ, Hawthorne","sec":"SpaceX · Tesla · xAI sites","w":"spacex-hawthorne"},{"label":"Kennedy LC-39A, Florida","sec":"SpaceX · Tesla · xAI sites","w":"ksc-39a"},{"label":"Roberts Road / HangarX, Florida","sec":"SpaceX · Tesla · xAI sites","w":"spacex-roberts-road"},{"label":"McGregor test site, Texas","sec":"SpaceX · Tesla · xAI sites","w":"spacex-mcgregor"},{"label":"xAI Colossus, Memphis","sec":"SpaceX · Tesla · xAI sites","w":"xai-colossus"},{"label":"Tesseract room","sec":"Space & SpaceX","id":"tessroomlink","href":"?room=tesseract"},{"label":"Moon Base (Shackleton Rim)","sec":"Space & SpaceX","w":"moon-base"},{"label":"Solar System Transport Network","sec":"Space & SpaceX","w":"solar-network"},{"label":"Jupiter System (Callisto hub)","sec":"Space & SpaceX","w":"jupiter-hub"},{"label":"Saturn System (station)","sec":"Space & SpaceX","w":"saturn-hub"},{"label":"Network map (2D page)","sec":"Space & SpaceX","id":"snmap2d"},{"label":"Tesseract SI Crew Training","sec":"Space & SpaceX","w":"tesseract-si","id":"tsilink"},{"label":"SpaceX","sec":"Space & SpaceX","w":"spacex"},{"label":"Starship Orbital Catch Tower","sec":"Space & SpaceX","w":"starship-catch"},{"label":"Gemini XII & Spaceflight Artifacts","sec":"Space & SpaceX","w":"gemini-xii"},{"label":"Space & Future Tech Museum","sec":"Space & SpaceX","w":"frontier-tech"},{"label":"SpaceX, Tesla & xAI Wing","sec":"Space & SpaceX","w":"musk-display"},{"label":"Starlink V3 Scale Model","sec":"Space & SpaceX","w":"starlink-v3"},{"label":"Tech Spotlight: Robotaxi, Blindsight, Orbital Compute","sec":"Space & SpaceX","w":"tech-spotlight"},{"label":"Flying Saucer Port","sec":"Space & SpaceX","w":"saucer-port"},{"label":"Earth Orbital Space Station","sec":"Space & SpaceX","w":"earth-station"},{"label":"Lunar Orbital Station","sec":"Space & SpaceX","w":"lunar-station"},{"label":"Mars Orbital Station","sec":"Space & SpaceX","w":"mars-station"},{"label":"Jupiter Orbital Station","sec":"Space & SpaceX","w":"jupiter-station"},{"label":"Europa (Jupiter): Ice & Ocean","sec":"Space & SpaceX","w":"europa-ice"},{"label":"Titan (Saturn): Methane Lakes","sec":"Space & SpaceX","w":"titan-lakes"},{"label":"DIA Papers (37 DIRDs)","sec":"","id":"diabtn"},{"label":"Topographic Maps","sec":"","id":"topomapsbtn"},{"label":"Tesseract Program","sec":"","id":"tesseractlink","href":"https://tesseractprogram.pages.dev/"},{"label":"Bank Ledger (look up a bill)","sec":"","id":"bankledgerlink","href":"https://vr.joshfreeman.org/raynham/vr/bank/"},{"label":"Raynham structure & budget","sec":"","id":"structlink","href":"/raynham/vr/structure/"},{"label":"Master plan & live progress","sec":"","id":"planlink","href":"/raynham/vr/plan/"},{"label":"Design overlay (satellite + Street View)","sec":"","id":"overlaylink","href":"/raynham/vr/plan/overlay/"},{"label":"School & Education Network","sec":"","w":"school-network"},{"label":"School Network: teacher & parent guide","sec":"","id":"schguide2d"},{"label":"Fly over the pond","sec":"","w":"pond"},{"label":"Board the rocket at the launch pad","sec":"","w":"launchpad"},{"label":"Raynham depot (train)","sec":"Old Colony Railroad"},{"label":"Board & ride the network","sec":"Old Colony Railroad"},{"label":"Oak Glade: White Oaks, Red Oaks & Deer","sec":"","w":"oaks-deer"},{"label":"Photos & PDF guide","sec":"Page","href":"/raynham/guide/"},{"label":"Photo gallery","sec":"Page","href":"/raynham/photos/"},{"label":"Quick tour (mobile)","sec":"Page","href":"/raynham/mobile/"},{"label":"About & Restoration Plan","sec":"Page","href":"/raynham/about/"},{"label":"Credits & licenses","sec":"Page","href":"/raynham/credits/"},{"label":"Front page (worlds, events, guestbook)","sec":"Page","href":"/raynham/"}];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  function secName(elm) {
    const d = elm.closest && elm.closest('details.jf-sec');
    if (d) { const sm = d.querySelector(':scope > summary'); if (sm) { const c = sm.cloneNode(true); c.querySelectorAll('.n,.fpux-bd').forEach(x => x.remove()); return clean(c.textContent); } }
    const g = elm.closest && elm.closest('.grp'); const sc = g && g.querySelector('.sec'); if (sc) return clean(sc.textContent);
    const det = elm.closest && elm.closest('details'); if (det) { const sm = det.querySelector('summary'); if (sm) return clean(sm.textContent); }
    return '';
  }
  function collect() {
    const out = [], seen = new Set();
    const nodes = document.querySelectorAll('#ui button, #ui a, #jf-inbox button, #jf-inbox a');
    nodes.forEach(elm => {
      if (elm.closest('#tabbar') || elm.closest('#fps') || elm.closest('#note') || elm.closest('.fpux-res') || elm.closest('#gs-start')) return;
      if (elm.id && SKIP_ID.test(elm.id)) return;
      if (elm.dataset && (elm.dataset.speed || elm.dataset.reload || elm.dataset.tab || elm.dataset.t)) return;
      if (elm.closest('#pane-people')) return;
      if (elm.closest('#pane-set') && !(elm.dataset && elm.dataset.w) && !/link$/.test(elm.id || '')) return;   // Settings > More also holds some place buttons
      let label = clean(elm.textContent); if (!label || label.length > 90) return;
      const pdet = elm.closest('details'); if (pdet && /palais/i.test((pdet.querySelector('summary') || {}).textContent || '') && !/palais|palace/i.test(label)) label = "Palais: " + label;
      const href = elm.tagName === 'A' ? (elm.getAttribute('href') || '') : '';
      if (/^(mailto:|tel:)/i.test(href)) return;
      const sec = secName(elm);
      const key = elm.dataset && (elm.dataset.w || elm.dataset.room) || '';
      const kw = elm.dataset && elm.dataset.kw || '';   // optional extra search keywords (data-kw), e.g. UnLAB
      if (BLOCK.test(label) || BLOCK.test(key) || BLOCK.test(href)) return;
      const dk = norm(label); if (seen.has(dk)) return; seen.add(dk);
      out.push({label, sec, elm, key: norm(label + ' ' + sec + ' ' + key.replace(/-/g, ' ') + ' ' + kw)});
    });
    PAGES.forEach(([label, href, sec]) => { const dk = norm(label); if (seen.has(dk)) return; seen.add(dk); out.push({label, sec, href, key: norm(label + ' page')}); });
    /* built-in catalog (same public places) fills in anything whose menu button is not built yet, e.g. while the welcome card is up */
    CATALOG.forEach(c => { const dk = norm(c.label); if (seen.has(dk) || BLOCK.test(c.label) || BLOCK.test(c.w || '')) return; seen.add(dk);
      out.push({label: c.label, sec: c.sec || '', cat: c, key: norm(c.label + ' ' + (c.sec || '') + ' ' + String(c.w || c.room || '').replace(/-/g, ' ') + ' ' + (c.kw || ''))}); });
    return out;
  }
  function score(it, q, words) {
    const l = norm(it.label);
    if (l === q) return 0;
    if (l.startsWith(q)) return 1;
    if (l.split(/[^a-z0-9]+/).some(w => w.startsWith(q))) return 2;
    if (l.includes(q)) return 3;
    if (words.every(w => it.key.includes(w))) return 4;
    return -1;
  }
  let hits = [], sel = -1;
  function render() {
    const q = norm(input.value); list.innerHTML = ''; hits = []; sel = -1;
    if (!q) { close(false); return; }
    const words = q.split(' ').filter(Boolean);
    hits = collect().map((it, i) => [score(it, q, words), it, i]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || (a[0] >= 4 ? a[2] - b[2] : a[1].label.length - b[1].label.length)).slice(0, 40).map(x => x[1]);
    if (!hits.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'No places match "' + clean(input.value) + '"'; list.appendChild(li); }
    hits.forEach((it, i) => { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.dataset.i = i;
      const a = document.createElement('span'); a.textContent = it.label; li.appendChild(a);
      if (it.sec) { const s = document.createElement('span'); s.className = 's'; s.textContent = it.sec; li.appendChild(s); }
      list.appendChild(li); });
    open();
    if (hits.length) mark(0);
  }
  function mark(i) { sel = i; [...list.children].forEach((li, k) => li.classList.toggle('sel', k === i)); const li = list.children[i]; if (li && li.scrollIntoView) li.scrollIntoView({block: 'nearest'}); }
  function open() { root.classList.add('open'); input.setAttribute('aria-expanded', 'true'); }
  function close(blur) { root.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); if (blur) { input.value = ''; list.innerHTML = ''; hits = []; input.blur(); if (root.classList.contains('mopen')) { root.classList.remove('mopen'); } } }

  /* ---------- shareable address: /raynham/?spot=<slug> (or /?room=<room>) after picking a place ---------- */
  const VALID_SPOTS = new Set(["bank-saucer","saucer-behind-bank","flying-saucer-behind-bank","london-obelisk","paris-obelisk","newyork-obelisk","thebes-obelisk","rome-obelisk","heliopolis-obelisk","egypt-new-capital","new-administrative-capital","egypt-new-administrative-capital","cleopatras-needle","luxor-obelisk","pantheon-obelisk","mit-corridor","memorial-drive","mit-memorial-drive","open-cambridge-corridor","cambridge-corridor","mit-cambridge-corridor","opencambridge-corridor","walker-proposal","","ados-israel","alden","alden-square","aldensquare","aldi","aldi-guide","aldi-in","aldi-raynham","american-legion","ankylosaurus","aquaponics-farm","argentinosaurus","arlington-cemetery","arlington-house","ballroom","ballroom-circuit","bank","barn-of-animals","barnyard-garden","base","birth-rate","boca-chica","boring","boston-university-tennis","bridgewater","bridgewater-state","brown","brown-ballroom","bsu","bsu-atc","bsu-boyden","cambridge","cambridge-bay","cambridge-mit","bsu-campus","bsu-commuter-garage","bsu-dance","bsu-dance-ballroom","bsu-dance-studios","bsu-fieldhouse","bsu-garage","bsu-iac","bsu-iac-courts","bsu-iac-mezzanine","bsu-indoor-athletic","bsu-outdoor-courts","bsu-parking-garage","bsu-spa","bsu-spa-pool","bsu-sporting-center","bsu-station","bsu-swenson","bsu-tennis","bsu-tennis-center","bsu-tennis-court","bsu-tennis-courts","bsu-tennis-indoor","bsu-tennis-mezzanine","bsu-tinsley","bsu-tinsley-center","bsu-tinsley-court","bsu-tinsley-pool","bsu-tinsley-track","bsu-train","bsu-wellness","bu","bu-agganis","bu-ballroom","bu-campus","bu-campus-overview","bu-cas","bu-case-gym","bu-cds","bu-fitrec","bu-gsu","bu-marsh-chapel","bu-marsh-plaza","bu-mugar","bu-nickerson","bu-student-center","bu-tennis","bu-tennis-center","bu-tennis-complex","bu-tennis-indoor","bu-tennis-outdoor","bu-tennis-view","calf-pasture","campus","cathedral-of-the-holy-cross","chateau","chicago","chicago-fair","chicago-house","cohousing","colossus","columbia","columbia-ballroom","conservatory","courthouse","ct-boston","ct-charleston","ct-newport","davol-park","dc","dc-aerial","dc-alexandria","dc-arlington","dc-arlington-cemetery","dc-boundary-stone","dc-capitol","dc-capitol-east","dc-east-corner","dc-jefferson","dc-jones-point","dc-library-of-congress","dc-lincoln","dc-lincoln-inside","dc-mall","dc-mall-aerial","dc-masonic","dc-memorial-bridge","dc-monument","dc-north-corner","dc-pentagon","dc-smithsonian","dc-south-corner","dc-supreme-court","dc-train-ride","dc-train-to-fall-river","dc-union-station","dc-union-station-hall","dc-union-station-platform","dc-west-corner","dc-white-house","dc-white-house-north","debhotel","debutante","debutante-hotel","demographic-futures","demographics","detroit","detroit-8mile","detroit-auto","dino-park","dino-park-brachiosaurus","dino-park-herd","dino-park-pad","dino-park-pond","dino-park-trex","dino-walk","dinopark","dinos","dinosaur","dinosaur-park","dinosaur-scale","dinosaur-walk","dinosaur-wide","dinosaurs","dock","dock-end","drive-plans","drone","drone-hangar","dunkin","earth-station","east-taunton","eglise-sous-sol","elon-ideas","elon-musk","europa-ice","fall-river-depot","fall-river-station","family-agencies","family-biotech","family-courts","family-economics","family-media","family-network","family-program","family-studio","farm","field-trips","first-congregational-raynham","first-light","first-light-welcome-center","founders","founders-hall","fowling-pond-brand","fowling-pond-museum","fowling-pond-revival","fremont-factory","frontier-tech","gallery","gamle-stavanger","gemini-xii","giga-berlin","giga-berlin-air","giga-nevada","giga-nevada-air","giga-shanghai","giga-shanghai-air","giga-texas","giga-texas-air","gigafactory-berlin","gigafactory-nevada","gigafactory-shanghai","gigafactory-texas","gigasat","gigasat-factory","giza","global-gift-outlets","goodmayes","gothenburg","green-house","greenhouse","grok-bot-ideas","grokbot-ideas","guest","h18","hall","hall-of-mirrors","hangar","hangarx","harvard","harvard-ballroom","historic-lake","hockomock-dinosaur","hockomock-learning","hockomock-swamp-learning","holy-cross","holy-cross-cathedral","holy-cross-nave","holy-cross-sanctuary","holycross","hotel-suites","house-boat","houseboat","iceland","iceland-inside","iceland-pad","iceland-refuge","iceland-saucer-pad","ironworks","ironworks-ceilidh","ironworks-dam","ironworks-garrison","ironworks-history","jefferson-memorial","jeu-de-paume","johnsons-pond","jones-point","jupiter-hub","jupiter-station","justice","justicewalk","keys-to-the-future","keys-to-the-past","keys-to-the-present","king-philip-tennis","ksc-39a","ksc-39a-air","kyoto","lake-extent","lakeextent","launch-pad","launchpad","lc-39a","lc39a","learning-rotunda","legion","legion-405","legion405","legion405-field","legion405-firepit","legion405-gazebo","legion405-pavilion","legion405-porch","library-of-congress","lighthouse","lincoln-memorial","linden-court-tennis","london-at-risk","loop","lunar-station","machu-picchu","marker","market-basket","market-basket-guide","market-basket-in","marketbasket","mars","mars-station","marsh-plaza","matterhorn","mcgregor","metalwork-heritage","mit","mit-ballroom","moon-base","multi-artist","multi-artist-gallery","museum-of-the-wampanoag","museum-wampanoag","musk-display","national-mall","neonatal-research","nextgen-demo","nhs-model-ward","northeastern","northeastern-ballroom","oaks-deer","office","old-town-alexandria","open-cambridge","opencambridge","open-heritage","open-heritage-entrance","pad","palace-suites","palais","palais-aerial","palais-aquarium","palais-colline","palais-forecourt","paris","pentagon","pharos","pier","plan","planet","planet-ai","planetai","planetary-intel","planetary-intelligence","podokesaurus","pond","pond-dock","pond-walk","pond-walk-bandstand","pond-walk-baseball","pond-walk-geese","pond-walk-memorial","pond-walk-overlook","pond-walk-playground","pond-walk-recreation","pond-walk-rotunda","pond-walk-tennis","pondside-museum","post-405","post405","prehistoric-scale","propulsion","providence-jewelry","pteranodon","pyramid","railroad-tunnel","raynham","raynham-church","raynham-church-sanctuary","raynham-fire","raynham-fire-bay","raynham-fire-station","raynham-lighthouse","raynham-ms-tennis","raynham-police","raynham-police-lobby","raynham-police-station","raynham-public-safety","raynham-stone-church","raynham-town-hall","raynham-town-hall-meeting","raynham-townhall","real-saucers","red-planet","relationship-insurance","residence","restored-lake","roberts-road","rocket-pad","rockets","rome","saturn-hub","saucer","saucer-builds","saucer-display","saucer-port","saucers","school-field-trips","school-network","schools-dinosaurs","sealed-earth","sheffield-britannia","showcase","smithsonian","solar-city","solar-network","solarcity","spacex","spacex-bastrop","spacex-hawthorne","spacex-hawthorne-air","spacex-hq","spacex-mcgregor","spacex-mcgregor-air","spacex-roberts-road","spacex-roberts-road-air","st-jude","st-jude-taunton","st-jude-taunton-nave","st-jude-the-apostle","st-marys","st-marys-church","st-marys-taunton","st-marys-taunton-nave","star-fleet","starbase","starbase-air","starbase-build","starbase-launch","starbase-pad","starbase-starfactory","starfleet","starlink-v3","starmind","starmind-air","starmind-bastrop","starmind-facility","starmind-gigasat","starship-catch","stavanger-harbor","stavanger-sailing-club","stegosaurus","stem-field-trips","stone-church","structure","swamp-dinosaur","t-rex","taunton-britannia","taunton-library","taunton-library-archives","taunton-library-basement","taunton-library-gallery","taunton-library-reading","taunton-library-roof","taunton-library-wing","taunton-public-library","taunton-state-hospital","tauntonlibrary","tech-spotlight","temple","temple-aquarium","ten-miles-square","terafab","terafab-air","terafab-grimes","terafab-site","terafab-texas","terrace","tesla","tesla-fremont","tesla-fremont-air","tesseract-si","tesseract-si-airlock","tesseract-si-cabin","tesseract-si-hab","thermae-vita","titan-lakes","tower","train-to-dc","train-to-fall-river","trex","triceratops","tsi","tufts","tufts-ballroom","ufo","unlab","unlab-wing","un-lab","fluctuation-flow","charles-chase","umass-boston","umass-boston-ballroom","union-station","university-circuit","us-capitol","vault","versailles","versailles-apartments","versailles-bedroom","versailles-canal","versailles-chapel","versailles-court","versailles-gardens","versailles-jeudepaume","versailles-mirrors","versailles-opera","versailles-queen","versailles-town","versailles-trianon","visiting-artists","walker","walker-bu-tennis","walker-cambridge","walker-memorial","wampanoag-museum","washington","washington-dc","washington-monument","watchhouse","welcome-center","western-stone-setters","white-house","widett-stadium","wildlife","windsor-suites","xai-colossus","xai-colossus-air","xw-bunk","xw-corridor","xw-forge","xw-gushee","xw-hewitt","xw-johnson","xw-marsh","xw-nippenicket","xw-white-st","yale","yale-ballroom","ama-rail","ama","ama-rail-hub","widett-station","widett","stadium","widett-circle","widett-boston","walker-rail","widett-plans"]);
  const SPOT_BY_ID = {'jf-h-fp-keys': 'open-heritage', 'jf-h-fp-past': 'keys-to-the-past', 'jf-h-fp-now': 'keys-to-the-present', 'jf-h-fp-future': 'keys-to-the-future', 'jf-h-fp-plan': 'plan', 'jf-h-fp-lake': 'lake-extent', 'jf-h-ray-center': 'raynham', 'jf-h-ray-church': 'raynham-church', 'jf-h-ray-hall': 'raynham-town-hall', 'jf-h-ray-legion': 'legion405', 'jf-h-memorial': 'pond-walk-memorial', 'jf-h-welcome-center': 'first-light', 'jf-h-wamp-museum': 'wampanoag-museum', 'jf-h-taunton-lib': 'taunton-library', 'jf-h-metalwork': 'metalwork-heritage', 'jf-h-bw-heritage': 'bridgewater', 'jf-h-native': 'pond-walk-memorial',
    pharosbtn: 'pharos', palaislink: 'palais', 'ng-demo': 'nextgen-demo', ballroomlink: 'ballroom', 'ctlink-charleston': 'ct-charleston', 'ctlink-newport': 'ct-newport', 'ctlink-boston': 'ct-boston', dclink: 'dc', marketbasketlink: 'market-basket', aldilink: 'aldi', debhotellink: 'debutante-hotel', legion405link: 'legion405', gallerylink: 'gallery'};
  const SPOT_BY_LABEL = {'forecourt': 'palais-forecourt', 'aerial over the hill': 'palais-aerial', "the palace aquarium (vestibule d'honneur)": 'palais-aquarium', "eglise: basement kitchen & cafeteria": 'eglise-sous-sol'};
  const ROOMS_OK = {nz: 1, australia: 1, samoa: 1, hawaii: 1, royal: 1};
  function shareFor(it) {
    const e = it.elm, c = it.cat || {};
    const href = (e && e.tagName === 'A' ? e.getAttribute('href') : '') || c.href || it.href || '';
    const m = /[?&]spot=([^&#]+)/.exec(href); if (m) { const k = decodeURIComponent(m[1]).toLowerCase(); return VALID_SPOTS.has(k) ? {spot: k} : null; }
    const mr = /[?&]room=([^&#]+)/.exec(href); if (mr) return {room: decodeURIComponent(mr[1]).toLowerCase()};
    if (href && href !== '#' && !/^javascript:/i.test(href)) return null;   // a real page link: the browser navigates to its own URL
    const room = (e && e.dataset && e.dataset.room) || c.room || '';
    if (room && ROOMS_OK[room]) return {room};
    if (e && e.id === 'tessroomlink') return {room: 'tesseract'};
    const w = ((e && e.dataset && e.dataset.w) || c.w || '').toLowerCase();
    if (w && (VALID_SPOTS.has(w) || /^(bos|ldn)-[a-z]+$/.test(w))) return {spot: w};
    const id = (e && e.id) || c.id || '';
    if (id && SPOT_BY_ID[id] && VALID_SPOTS.has(SPOT_BY_ID[id])) return {spot: SPOT_BY_ID[id]};
    const lab = norm(c.match || it.label).replace(/^palais: /, '');
    if (SPOT_BY_LABEL[lab]) return {spot: SPOT_BY_LABEL[lab]};
    return null;
  }
  function setShare(it) {
    try {
      const sh = shareFor(it); if (!sh || !window.history || !history.replaceState) return;
      const u = new URL(location.href);
      u.searchParams.delete('spot'); u.searchParams.delete('room');
      if (sh.spot) u.searchParams.set('spot', sh.spot); else u.searchParams.set('room', sh.room);
      const path = /^\/(vr\/?)?(index\.html)?$/.test(u.pathname) ? '/' : u.pathname;
      history.replaceState(history.state, '', path + u.search + u.hash);
      window.FP_SEARCH.lastShare = path + u.search;
    } catch (x) { console.warn('fpsearch url', x); }
  }
  function dismissWelcome() { const w = document.getElementById('fpux-wel'); if (!w) return; const g = w.querySelector('[data-a=go]'); if (g) g.click(); else w.remove(); }
  function findLive(c) {
    const nodes = [...document.querySelectorAll('#ui button, #ui a, #jf-inbox button, #jf-inbox a')];
    if (c.id) { const e = document.getElementById(c.id); if (e && !e.closest('#fps')) return e; }
    if (c.w) { const e = nodes.find(n => n.dataset && n.dataset.w === c.w); if (e) return e; }
    if (c.room) { const e = nodes.find(n => n.dataset && n.dataset.room === c.room); if (e) return e; }
    const want = norm(c.match || c.label);
    return nodes.find(n => norm(n.textContent) === want) || null;
  }
  function goCatalog(c, tries) {
    const e = findLive(c);
    if (e) { e.click(); return; }
    if (c.href && !c.w && !c.room) { location.assign(c.href); return; }
    if (c.w && window.W3D_READY && typeof window.goWorld === 'function' && window.W3D && W3D.spots && W3D.spots[c.w]) { window.goWorld(c.w); return; }
    if ((tries || 0) < 40) { setTimeout(() => goCatalog(c, (tries || 0) + 1), 500); return; }   // menu still building: wait up to 20 s
    if (c.w) location.assign('/raynham/?spot=' + encodeURIComponent(c.w)); else if (c.href) location.assign(c.href);
  }
  function pick(i) {
    const it = hits[i]; if (!it) return;
    close(true);
    dismissWelcome();
    setShare(it);
    if (!it.elm && it.cat) { try { goCatalog(it.cat, 0); } catch (e) { console.warn('fpsearch', e); } return; }
    try {
      if (it.elm) { if (!it.elm.isConnected) { const again = collect().find(x => norm(x.label) === norm(it.label)); if (again && again.elm) again.elm.click(); return; } it.elm.click(); }
      else if (it.href) location.assign(it.href);
    } catch (e) { console.warn('fpsearch', e); }
  }

  /* keep typing away from the world's movement / shortcut keys */
  ['keydown', 'keyup', 'keypress'].forEach(t => input.addEventListener(t, e => {
    e.stopPropagation();
    if (t !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (hits.length) mark((sel + 1) % hits.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) mark((sel - 1 + hits.length) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); if (hits.length) pick(sel >= 0 ? sel : 0); }
  }));
  let t0 = 0; input.addEventListener('input', () => { clearTimeout(t0); t0 = setTimeout(render, 60); });
  input.addEventListener('focus', () => { if (norm(input.value)) render(); });
  list.addEventListener('pointerdown', e => e.preventDefault());   // keep focus in the box until the click lands
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li && li.dataset.i != null) pick(+li.dataset.i); });
  xbtn.addEventListener('click', () => close(true));
  btn.addEventListener('click', () => { root.classList.add('mopen'); setTimeout(() => input.focus(), 30); });
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) { if (root.classList.contains('open') || root.classList.contains('mopen') || document.activeElement === input) close(true); } }, true);
  /* '/' focuses search on desktop, like many sites; ignored while typing elsewhere */
  window.addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || (a && a.isContentEditable)) return; if (document.querySelector('a-scene') && document.querySelector('a-scene').is('vr-mode')) return; e.preventDefault(); root.classList.add('mopen'); input.focus(); } });

  function mount() { if (document.body && !root.isConnected) document.body.appendChild(root); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  /* hide while in an immersive VR session */
  const hook = () => { const sc = document.querySelector('a-scene'); if (!sc) return false; sc.addEventListener('enter-vr', () => { root.style.display = 'none'; }); sc.addEventListener('exit-vr', () => { root.style.display = ''; }); return true; };
  if (!hook()) document.addEventListener('DOMContentLoaded', hook);
  window.FP_SEARCH.collect = collect;
  /* ---------- keep the top search clear of "Add to Quest home" (top right) ---------- */
  function placeTop() {
    const ib = document.getElementById('installbtn'), box = document.getElementById('installbox');
    let right = 12;
    if (ib && box && getComputedStyle(ib).display !== 'none' && ib.offsetWidth > 0) { const r = box.getBoundingClientRect(); right = Math.max(12, Math.round(innerWidth - r.left) + 10); }
    root.style.setProperty('--fps-right', right + 'px');
  }
  placeTop();
  const ib0 = document.getElementById('installbtn');
  if (ib0 && window.MutationObserver) new MutationObserver(placeTop).observe(ib0, {attributes: true, attributeFilter: ['style', 'class']});
  window.addEventListener('resize', placeTop); window.addEventListener('beforeinstallprompt', () => setTimeout(placeTop, 50));
  setInterval(placeTop, 2000);

  /* ---------- search inside the welcome card (desktop first load) ---------- */
  function welcomeSearch() {
    const wel = document.getElementById('fpux-wel'); if (!wel || wel.querySelector('.fps-wel')) return;
    const card = wel.querySelector('.c'), btns = card && card.querySelector('.b'); if (!card || !btns) return;
    const w = document.createElement('div'); w.className = 'fps-wel';
    w.innerHTML = '<div class="fps-box" role="search">' + ICON + '<input type="search" placeholder="Search places, buildings, pages..." aria-label="Search Raynham places, buildings and pages" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false" aria-autocomplete="list"></div><ul class="fps-list" role="listbox"></ul>';
    card.insertBefore(w, btns);
    const inp = w.querySelector('input'), lst = w.querySelector('.fps-list');
    let wh = [], ws = -1;
    const wmark = i => { ws = i; [...lst.children].forEach((li, k) => li.classList.toggle('sel', k === i)); const li = lst.children[i]; if (li && li.scrollIntoView) li.scrollIntoView({block: 'nearest'}); };
    const wclose = () => { w.classList.remove('open'); inp.setAttribute('aria-expanded', 'false'); };
    const wrender = () => {
      const q = norm(inp.value); lst.innerHTML = ''; wh = []; ws = -1;
      if (!q) { wclose(); return; }
      const words = q.split(' ').filter(Boolean);
      wh = collect().map((it, i) => [score(it, q, words), it, i]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || (a[0] >= 4 ? a[2] - b[2] : a[1].label.length - b[1].label.length)).slice(0, 30).map(x => x[1]);
      if (!wh.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'No places match "' + clean(inp.value) + '"'; lst.appendChild(li); }
      wh.forEach((it, i) => { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.dataset.i = i;
        const a = document.createElement('span'); a.textContent = it.label; li.appendChild(a);
        if (it.sec) { const sp = document.createElement('span'); sp.className = 's'; sp.textContent = it.sec; li.appendChild(sp); }
        lst.appendChild(li); });
      w.classList.add('open'); inp.setAttribute('aria-expanded', 'true');
      if (wh.length) wmark(0);
    };
    const wpick = i => {
      const it = wh[i]; if (!it) return;
      wclose();
      hits = wh;
      pick(i);
    };
    ['keydown', 'keyup', 'keypress'].forEach(t => inp.addEventListener(t, e => {
      e.stopPropagation();
      if (t !== 'keydown') return;
      if (e.key === 'Escape') { e.preventDefault(); if (w.classList.contains('open')) { inp.value = ''; wrender(); } else inp.blur(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (wh.length) wmark((ws + 1) % wh.length); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (wh.length) wmark((ws - 1 + wh.length) % wh.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (wh.length) wpick(ws >= 0 ? ws : 0); }
    }));
    let wt = 0; inp.addEventListener('input', () => { clearTimeout(wt); wt = setTimeout(wrender, 60); });
    lst.addEventListener('pointerdown', e => e.preventDefault());
    lst.addEventListener('click', e => { const li = e.target.closest('li'); if (li && li.dataset.i != null) wpick(+li.dataset.i); });
    wel.addEventListener('pointerdown', e => { if (!w.contains(e.target)) wclose(); });
    /* the welcome card focuses "Explore 3D Pond" 50 ms after it opens; put the cursor in the search box right after that */
    setTimeout(() => { try { inp.focus({preventScroll: true}); } catch (e) { inp.focus(); } }, 120);
    window.FP_SEARCH.welcome = w;
  }
  welcomeSearch();
  if (window.MutationObserver) new MutationObserver(welcomeSearch).observe(document.documentElement, {childList: true, subtree: true});

})();
