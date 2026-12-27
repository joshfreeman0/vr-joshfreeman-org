# VR · Josh Freeman

[vr.joshfreeman.org](https://vr.joshfreeman.org) is an interactive 3D and VR tour of [joshfreeman.org](https://joshfreeman.org). Walk reconstructed landscapes, classical palaces, capital cities, and civic rooms in the browser, then step into the same places with a WebXR headset. Created by Josh Freeman in Raynham, Massachusetts, as art, 3D/VR, and design.

[**Enter the tour**](https://vr.joshfreeman.org) · [**Fowling Pond, about 1600**](https://vr.joshfreeman.org/?spot=fowling) · [**Danubia**](https://vr.joshfreeman.org/?spot=danubia) · [**Palaces & Conservatory**](https://vr.joshfreeman.org/?spot=palaces) · [**World Map**](https://vr.joshfreeman.org/?spot=world) · [**Washington, D.C.**](https://vr.joshfreeman.org/dc-vr/) · [**Fowling Pond 2026**](https://vr.joshfreeman.org/vr/2026/) · [**Unified 2D Map**](https://vr.joshfreeman.org/map/)

[![Fowling Pond, about 1600, in the 3D tour](preview.png)](https://vr.joshfreeman.org)

Drag to look, scroll to zoom, and use **Fly** to move through a scene. On a phone, pinch and drag. In VR, point and pull the trigger, walk with the left stick, and use the glowing portals to change worlds without leaving the headset.

## Start with a room

**Home landscape.** [Fowling Pond, about 1600](https://vr.joshfreeman.org/?spot=fowling) rebuilds Pine Swamp in Raynham / Taunton as open water, villages, footpaths, and old-growth woods. The shoreline is a respectful estimate. The later [2026 Fowling Pond world](https://vr.joshfreeman.org/vr/2026/) fills the pond again and adds the Pharøs lighthouse, King Philip Street bridges, and the railroad tunnel.

**European capitals.** Walk [Danubia](https://vr.joshfreeman.org/?spot=danubia) on the Danube, [Nordia](https://vr.joshfreeman.org/?spot=nordia) at the Øresund, [Scandia](https://vr.joshfreeman.org/?spot=scandia) at Svinesund, [Magdeburg](https://vr.joshfreeman.org/?spot=magdeburg) on the Elbe, [Albion](https://vr.joshfreeman.org/?spot=albion) at Venonis, and [Rhenania](https://vr.joshfreeman.org/?spot=rhenania) in the Groene Hart. [Franconia](https://vr.joshfreeman.org/?spot=franconia) and [Książ Castle](https://vr.joshfreeman.org/?spot=ksiaz) currently live on the world map.

**Palaces and interiors.** Open [Blenheim Palace](https://vr.joshfreeman.org/?spot=blenheim-palace), the [Hofburg](https://vr.joshfreeman.org/?spot=hofburg-palace), [Laxenburg & Franzensburg](https://vr.joshfreeman.org/?spot=laxenburg-palaces), the [Papal Residence](https://vr.joshfreeman.org/?spot=papal-residence), or the [Botanical Conservatory](https://vr.joshfreeman.org/?spot=bank-conservatory). The showcase holds 17 walkable palaces plus the conservatory, each with an exterior view and a room inside.

**Rome and the regional hubs.** Visit [Rome](https://vr.joshfreeman.org/?spot=roma), including the [Temple of Vesta](https://vr.joshfreeman.org/?spot=vesta), then [Carthage](https://vr.joshfreeman.org/?spot=carthage), [Lugdunum](https://vr.joshfreeman.org/?spot=lugdunum), [Mogontiacum](https://vr.joshfreeman.org/?spot=mogontiacum), [Florence](https://vr.joshfreeman.org/?spot=florentia), [Constantinople](https://vr.joshfreeman.org/?spot=constantinople), [Prague](https://vr.joshfreeman.org/?spot=prague), [Warsaw](https://vr.joshfreeman.org/?spot=warsaw), [Olomouc](https://vr.joshfreeman.org/?spot=olomouc), [Wrocław](https://vr.joshfreeman.org/?spot=wroclaw), and [Regensburg](https://vr.joshfreeman.org/?spot=regensburg).

**Washington, D.C.** The separate [D.C. model](https://vr.joshfreeman.org/dc-vr/) includes the [White House](https://vr.joshfreeman.org/dc-vr/?spot=whitehouse), [State Ballroom](https://vr.joshfreeman.org/dc-vr/?spot=ballroom), [Oval Office](https://vr.joshfreeman.org/dc-vr/?spot=oval), [National Mall](https://vr.joshfreeman.org/dc-vr/?spot=mall), [Jones Point](https://vr.joshfreeman.org/dc-vr/?spot=jones-point), and the [Boundary Marker Museum](https://vr.joshfreeman.org/dc-vr/?spot=marker-museum).

The [world map](https://vr.joshfreeman.org/?spot=world) puts the public builds on one zoomable satellite view, with roads, high-speed rail, legions, and provinces. The [2D unified map](https://vr.joshfreeman.org/map/) is a lighter companion for the capital network.

## Help keep the tour clear

- **Spotted a problem?** [Report a broken view, control, or link](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=bug.md). A place, a device, and what you expected are enough. No coding required.
- **Have an idea?** [Suggest a new room, palace, or polish item](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=idea.md).
- **Want the next steps?** Read the [roadmap](ROADMAP.md). Coding agents should follow [AGENTS.md](AGENTS.md).

## What’s in this repository

This is a static site. GitHub Pages publishes `main` from the repository root to [https://vr.joshfreeman.org](https://vr.joshfreeman.org). There is no package install and no compile step.

| Path | Role |
| --- | --- |
| `index.html` | Public homepage. It loads the main tour from `vr/`. |
| `vr/` | Main 3D/VR worlds, palaces, terrain, models, and the bundled Three.js library. |
| `vr/2026/` | Separate Fowling Pond 2026 scene. |
| `dc-vr/` | Washington, D.C. and White House model. |
| `map/` | 2D unified map, KML, and GeoJSON. |
| `search.js`, `search-index.json` | Site search carried over with the tour. |
| `CNAME`, `.nojekyll` | Custom domain and GitHub Pages settings. Leave both in place. |

`/vr/` is the same main tour as the homepage, kept so older links still open.

## Preview locally

From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [the local tour](http://127.0.0.1:8000/), [Danubia](http://127.0.0.1:8000/?spot=danubia), [the palaces](http://127.0.0.1:8000/?spot=palaces), [Washington, D.C.](http://127.0.0.1:8000/dc-vr/), [Fowling Pond 2026](http://127.0.0.1:8000/vr/2026/), or [the 2D map](http://127.0.0.1:8000/map/). Stop the server with Ctrl+C.

The pages need HTTP. Opening `index.html` as a file will not load the 3D modules. Headset VR also needs a secure context, so use the live HTTPS site or localhost.

## Credits and reuse

Three.js is bundled in `vr/lib/`. The Temple of Vesta models are listed in [`vr/models/CREDITS.txt`](vr/models/CREDITS.txt). Terrain and satellite notes appear in the in-world info panels. Parent pages and presentations live on [joshfreeman.org](https://joshfreeman.org).
