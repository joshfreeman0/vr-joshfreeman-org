# Roadmap

The tour is already public at [vr.joshfreeman.org](https://vr.joshfreeman.org). The next work is polish: make every room easy to open, keep the published site intact, and deepen the places that are still map-only or lightly finished.

[Open the tour](https://vr.joshfreeman.org) · [Report a problem](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=bug.md) · [Suggest a room or feature](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=idea.md)

## First · Keep the visit reliable

**Custom domain and HTTPS.** GitHub Pages serves `main` from the repository root with `CNAME` set to `vr.joshfreeman.org`. Confirm the custom domain loads over HTTPS, and turn on Enforce HTTPS in the Pages settings once the certificate is ready.

**Share images and icons.** The homepage metadata points at `https://vr.joshfreeman.org/og-vr-v2.jpg`, while the file currently lives at `/vr/og-vr-v2.jpg`. Put the share image and favicon on the URLs the pages already advertise, without renaming the working `/vr/` copies until those links are updated together.

**Deep links.** Every public room should open from a stable address: `/?spot=danubia`, `/?spot=blenheim-palace`, `/dc-vr/?spot=oval`, `/vr/2026/`, `/map/`. Check phone, desktop, and headset entry for the worlds in the **All Cities & Palaces** menu.

**Copy that matches the rooms.** The info panel still describes 14 palaces in some places, while the menu and palace list include 17 palaces plus the conservatory. Align titles, counts, and portal names with what a visitor can actually enter.

## Next · Finish the thinner rooms

**Map-only builds.** [Franconia](https://vr.joshfreeman.org/?spot=franconia) and [Książ Castle](https://vr.joshfreeman.org/?spot=ksiaz) appear on the world map and do not yet have a full walkable world. Give each one a ground-level visit, or label it clearly as a map study until that visit exists.

**D.C. as a first-class stop.** Washington, D.C. is a separate page at [`/dc-vr/`](https://vr.joshfreeman.org/dc-vr/). Keep the jump from the world map, add a matching info panel on the main tour, and make the return path obvious.

**Fowling Pond 2026.** The [2026 world](https://vr.joshfreeman.org/vr/2026/) is a complete second scene. Link it from the homepage chrome as clearly as the 1600 landscape, and keep its canonical URL on this subdomain.

**Palace interiors.** Each showcase palace already has an exterior and one interior camera. Add a second room, a clearer doorway, or a short caption where a visitor can get lost.

## Then · The wider map and the parent site

**Links that left joshfreeman.org.** Several buttons still point at parent-site paths such as `/danubia/`, `/nordia/`, and `/albion/`. On this subdomain those paths are missing. Point presentation links at `https://joshfreeman.org/...`, and keep VR links on `https://vr.joshfreeman.org/...`.

**Search.** `search.js` and `search-index.json` still describe the parent site. Either refresh the index for this tour’s rooms or hide search here until the index matches.

**2D map.** [`/map/`](https://vr.joshfreeman.org/map/) still uses the parent-site canonical URL and footer links. Update those to this tour, and keep the KML / GeoJSON downloads working.

**Load weight.** The main tour pulls a large set of worlds, terrain images, and `world.json`. Lazy-load distant cities, keep the first view of Fowling Pond quick, and avoid shipping unused copies of the same texture.

## Later · New rooms

Add a room only when it can be walked, named, and linked. Good candidates are a fuller Franconia visit, a walkable Książ Castle, more palace rooms, and any new civic interior Josh wants to show beside the current capitals. Keep reconstructions labeled as estimates where the source is interpretive, especially at Fowling Pond.

## How to use this list

Pick one item, open a [bug](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=bug.md) or [idea](https://github.com/joshfreeman0/vr-joshfreeman-org/issues/new?template=idea.md), and keep the live tour working while the change is in review. After a visual edit, compare the same camera on the live site and in a local preview before publishing.
