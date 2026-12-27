# VR · Josh Freeman

Interactive 3D and WebXR tour of reconstructed landscapes, classical palaces, capital cities, and civic rooms.

**Live tour:** [vr.joshfreeman.org](https://vr.joshfreeman.org)  
**Main site:** [joshfreeman.org](https://joshfreeman.org)

[![Danubia in the 3D tour](docs/preview.png)](https://vr.joshfreeman.org/?spot=danubia)

Open the tour in a desktop or phone browser, or enter the same worlds with a WebXR headset. The homepage loads Raynham as it may have looked about 1600. Use **All Cities & Palaces** to jump to another room, or open a direct `?spot=` link.

[Enter the tour](https://vr.joshfreeman.org) · [Danubia](https://vr.joshfreeman.org/?spot=danubia) · [Palaces](https://vr.joshfreeman.org/?spot=palaces) · [World map](https://vr.joshfreeman.org/?spot=world) · [Washington, D.C.](https://vr.joshfreeman.org/dc-vr/) · [Raynham restoration](https://vr.joshfreeman.org/raynham/) · [Raynham 2026](https://vr.joshfreeman.org/vr/2026/) · [2D map](https://vr.joshfreeman.org/map/)

## What you can explore

**Raynham.** The default view rebuilds Pine Swamp in Raynham / Taunton, Massachusetts, as open water, villages, footpaths, and old-growth woods. The shoreline is a respectful estimate. A separate [2026 Raynham world](https://vr.joshfreeman.org/vr/2026/) fills the pond again and adds the Pharøs lighthouse, King Philip Street bridges, and the railroad tunnel. The later restoration world, with the pond, bank compound, and nearby exhibits, is at [vr.joshfreeman.org/raynham/](https://vr.joshfreeman.org/raynham/).

**European capitals.** Walk [Danubia](https://vr.joshfreeman.org/?spot=danubia) on the Danube, [Nordia](https://vr.joshfreeman.org/?spot=nordia) at the Øresund, [Scandia](https://vr.joshfreeman.org/?spot=scandia) at Svinesund, [Magdeburg](https://vr.joshfreeman.org/?spot=magdeburg) on the Elbe, [Albion](https://vr.joshfreeman.org/?spot=albion) at Venonis, and [Rhenania](https://vr.joshfreeman.org/?spot=rhenania) in the Groene Hart. [Franconia](https://vr.joshfreeman.org/?spot=franconia) and [Książ Castle](https://vr.joshfreeman.org/?spot=ksiaz) currently live on the unified world map.

**Palaces and the conservatory.** The showcase holds 17 walkable palaces plus a glass-vaulted botanical conservatory, including Blenheim Palace, the Hofburg, Laxenburg and Franzensburg, and the Papal Residence in Rome. Most palaces have an exterior camera and one interior room.

**Rome and regional hubs.** Visit [Rome](https://vr.joshfreeman.org/?spot=roma), including the Temple of Vesta, then Carthage, Lugdunum, Mogontiacum, Florence, Constantinople, Prague, Warsaw, Olomouc, Wrocław, and Regensburg.

**Washington, D.C.** The separate [D.C. model](https://vr.joshfreeman.org/dc-vr/) includes the White House, State Ballroom, Oval Office, National Mall, Lincoln Memorial, U.S. Capitol, Jones Point, and the Boundary Marker Museum.

**Maps.** The in-tour [world map](https://vr.joshfreeman.org/?spot=world) places the public builds on one zoomable satellite view, with roads, high-speed rail, legions, and provinces. The [2D unified map](https://vr.joshfreeman.org/map/) is a lighter companion for the capital network, with KML and GeoJSON downloads.

## Controls

### Desktop

On the main tour, left-drag pans across the ground. Right-drag, or Shift / Ctrl / Cmd with left-drag, turns the view. Scroll to zoom, use **+** / **−**, or press WASD and the arrow keys to pan. Double-click the ground to fly to that point.

Press **Fly** or **F** to leave orbit mode. Drag to look, WASD to move, Space or E to climb, Shift or Q to descend, and hold B to boost. Press **F** again to land.

On PBR capitals, **Daylight** cycles Daylight, Golden Hour, and Dusk. Other rooms use **Night** / **Day**. The [2026 Raynham world](https://vr.joshfreeman.org/vr/2026/) and the [D.C. model](https://vr.joshfreeman.org/dc-vr/) use drag-to-orbit. In D.C., WASD walks and Shift speeds up.

### Mobile

Drag with one finger to look around. Pinch to zoom, and use two fingers to pan. The **+** / **−** buttons also zoom. Double-tap the ground to fly to that point.

Tap **Fly**, then drag to look, use the on-screen stick to move, and hold **▲**, **▼**, or **Fast** to climb, descend, or speed up.

### VR

Open the same HTTPS page in a headset browser that supports WebXR, such as the Meta Quest browser. Tap **VR** to enter.

Point and pull the trigger to teleport. The left stick walks; hold grip to move faster. The right stick snap-turns. **B** / **Y** cycles landmarks, **A** / **X** changes lighting, and a thumbstick click starts or stops flight. In flight, the left stick moves where you look, the right stick climbs or descends, and grip boosts.

Glowing portals in several worlds switch rooms without leaving the headset. If a phone or desktop browser cannot enter VR, the **VR** button explains how to open the page on a headset.

## Tech stack

This is a static site. There is no package install and no compile step.

| Layer | What the tour uses |
| --- | --- |
| Pages | HTML, CSS, and ES modules |
| 3D | [Three.js](https://threejs.org/) r160, vendored in `vr/lib/` |
| Camera | Three.js `OrbitControls`, plus a custom fly mode |
| Headset | WebXR with the bundled VR button |
| 2D map | [Leaflet](https://leafletjs.com/) 1.9.4 from a CDN |
| Hosting | GitHub Pages from `main`, custom domain `vr.joshfreeman.org` |

`CNAME` and `.nojekyll` keep Pages serving the files as they are. The homepage sets `<base href="/vr/">` so `/` and `/vr/` load the same main tour.

## Repository

| Path | Role |
| --- | --- |
| `index.html` | Public homepage for the main tour |
| `vr/` | Worlds, palaces, terrain, models, and Three.js |
| `vr/2026/` | Separate Raynham 2026 scene |
| `dc-vr/` | Washington, D.C. and White House model |
| `map/` | 2D unified map, KML, and GeoJSON |
| `docs/preview.png` | README preview captured from the Danubia view |
| `search.js`, `search-index.json` | Site search carried over with the tour |

## Preview locally

ES modules and `fetch()` need HTTP. From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Opening `index.html` as a file will not load the 3D modules. Headset VR needs a secure context, so use the live HTTPS site or localhost.

The first load of the main tour can take a while because it builds a large scene. Wait until the status text clears and the terrain is visible.

## Credits

Three.js is bundled in `vr/lib/`. Temple of Vesta models are listed in [`vr/models/CREDITS.txt`](vr/models/CREDITS.txt). Terrain and satellite notes appear in the in-world info panels. Parent pages and presentations live on [joshfreeman.org](https://joshfreeman.org).

Spotted a problem or have an idea? Use the [issue templates](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new/choose). Next polish items are listed in [ROADMAP.md](ROADMAP.md).
