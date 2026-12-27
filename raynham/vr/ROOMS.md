# FP_ROOMS: guest worlds inside the Raynham page

Quest Browser drops out of VR when a page changes to another website, and even a same-site page change has to start drawing within about 5 seconds. FP_ROOMS avoids both by never changing page. A guest world (Mars Colony, the Tesseract room) is an ES module that Raynham imports and builds inside its own `<a-scene>`, using the same renderer and the same XR session.

Loader: `vr/w3d/fprooms.js` (`window.FP_ROOMS`). Test room: `vr/rooms/stub.js`.

## What Raynham does for you

`FP_ROOMS.enter(name)`:

1. Fades to black, hides the home world (`W3D.root`) and Real Earth (`W3D.spaceView = true`), unloads any saucer city, and trims Real Earth's tile cache to free memory. It never loads a new `root.json`.
2. Imports your module (if not registered yet) and waits for `register()` (20 s timeout).
3. Creates `<a-entity id="fproom-NAME">` at `FP_ROOMS.ROOM_ORIGIN` (`0 0 400000`, far from everything at home) and waits for it to load.
4. Applies `env`: background colour, fog, camera far plane.
5. Routes walking physics to your `ground` / `blocked` functions.
6. Calls `mount(sceneEl, rootEl, ctx)` (it may return a Promise), teleports the rig to `spawn`, and fades in.

If anything throws, it rolls back and returns `false`. The rocket then uses the old `/raynham/vr/mars/` hand-off.

`FP_ROOMS.leave({arrive: true})`:

1. Calls your `unmount()`, removes `rootEl`, and disposes every geometry, material and texture under it.
2. Restores sky, fog, physics, fly limits and the home world.
3. With `arrive: true`, plays the rocket ride home (deep space, Moon, Earth, landing on the Bridgewater pad). Without it, you land on the pad directly, or at `{spot: 'name'}`.

## The contract

```js
// your-room.js  (ES module, loaded with import(url) from vr.joshfreeman.org/raynham/vr/)
const ROOM = {
  env:   { background: 0xc77a52, fog: [0xc77a52, 40, 400], far: 20000 },   // all optional; fog: null = no fog
  spawn: { x: 0, y: 0, z: 6, yaw: 0 },                                     // room-local metres, yaw in degrees
  ground(x, z, y) { return 0; },          // optional: floor height under (x, z), room-local (default 0)
  blocked(x, z, y) { return false; },     // optional: true = a wall here (walking only)
  async mount(sceneEl, rootEl, ctx) { /* build everything under rootEl (rootEl.object3D for raw three.js) */ },
  async unmount() { /* stop your timers, audio, network; FP disposes rootEl's meshes */ }
};
window.FP_ROOMS.register(window.FP_ROOMS.pending || 'mars', ROOM);
```

`ctx` gives you:

- `THREE`, `AFRAME`
- `origin`: world position of rootEl
- `lite`: phone tier
- `quest`
- `opts`: `{via: 'rocket'}`
- `leave(opts)`: e.g. `ctx.leave({arrive: true})` for the Return to Earth shuttle
- `toast(msg)`
- `teleport(x, y, z, yaw)`: room-local

Rules for a guest module:

- **No own scene or renderer.** Don't create an `<a-scene>`, a `WebGLRenderer`, a canvas, or call `renderer.setAnimationLoop`. Per-frame work goes in an A-Frame component/system `tick` on something under `rootEl`, or one `sceneEl.addEventListener` you remove in `unmount()`.
- **Don't touch the XR session.** Never call `navigator.xr.requestSession`, `session.end()` or `exitVR`. Don't change `renderer.xr` settings or the reference space.
- **Leave the player alone.** Don't move or replace the camera or `#rig`; use `ctx.teleport`. Controllers: listen on `sceneEl` for `triggerdown` / `abuttondown` and so on, or give clickable meshes an A-Frame entity with class `btn` (the lasers raycast `.btn`).
- **Lights live under `rootEl`.** Your lights, sky dome and stars go under `rootEl`; home lights are hidden with the home world.
- **Loading:** assets load relative to `import.meta.url`, and must be CORS-readable (`Access-Control-Allow-Origin: *`) if served from another site.
- **Memory:** keep it to about 150 MB GPU on Quest 3S, much less on lite (iPhone 12).
- **Clean up everything in `unmount()`:** audio, WebRTC (Trystero) rooms, intervals, DOM you added.

## Mars Colony (all-ages, Dec 2 2026)

Mars is an in-page room: `CATALOG.mars.module` = `/raynham/vr/rooms/mars.js`, an adapter that mounts the all-ages Mars Colony from `/raynham/vr/marscolony/colony.js` inside the Raynham page (same renderer, same XR session). Nothing is loaded from any other website.

- **Ways in:** the rocket at the Bridgewater launch pad, `W3D.goMars()` (the Mars Colony buttons, the saucer's Mars trip, the Tesseract link), and the links `?room=mars` / `?spot=mars` (also `red-planet`, or `mars-<spot>` such as `?room=mars-djstage`; you land at the launch pad first, then go to Mars once the world is ready).
- **Way out:** the Return to Earth shuttle fires an exit request; the adapter calls `FP_ROOMS.leave({arrive: true})`: rocket ride home onto the launch pad. In 2D there is also a "Return to Earth" button at the bottom of the screen.
- **While mounted** the adapter pauses the Raynham controls, hides the home world and Real Earth, and puts all of it back on unmount.
- **Fallback:** if the module fails to load, FP_ROOMS rolls back and the rocket uses the same-origin `/raynham/vr/mars/` page, which only redirects into the Raynham page.
- **Tested** headless with `realearth=0`: rocket, menu and direct-link entries, mount / ready / exit three times in a row, XR session kept throughout (IWER Quest 3 emulation). `?room_mars=/raynham/vr/rooms/stub.js` still swaps in the stub room.

## Tesseract room (built Nov 27 2026, T-21)

`vr/rooms/tesseract.js`, entered from the walk-in gateway in the Star Fleet base, the "Tesseract room" portal on the bank terrace, the menu (Go to > Space), `W3D.spots.tesseract`, or `https://vr.joshfreeman.org/raynham/vr/?room=tesseract` (also `?spot=tesseract`). Gateways: `vr/w3d/tesseractgate.js`. Inside: Tesseract website bays (DIRDs via the DIA Papers reader, AAWSAP, UnLAB, Roswell/claims via the Tesseract reader), the propulsion lab corner, the multiverse map hub. Doors home lead to the Star Fleet base or the bank terrace.

### Original plan

The Tesseract site, repo, branding and artwork stay exactly as they are. The room only reads the live public pages (https://tesseractprogram.pages.dev/), the way the in-world reader already does.

1. **Room `tesseract`** in `vr/rooms/tesseract.js`, our own module, in Raynham style: a walk-in hall with a central exhibit. Reach it from the menu (Go to > Space), and from the Star Fleet base door (`?spot=starfleet`).
2. **Content:** fetch the live pages' HTML at mount, extract headings, paragraphs and images, and show them on in-world panels (canvas text). Same approach as the reader, so it always matches the site, and nothing from it is copied into our repo. Images are shown as published, not edited.
3. **Sections:** one panel bay per site section (Star Fleet, programs, history). A "read more" button opens the in-world reader on that page.
4. **Later (Saturday or after):** the walk-in propulsion-science lab and multiverse plan (T-21) as further bays, built from the same live content.
5. **Size:** about half a day for B. No change on the Tesseract side.

## Grand Ballroom (built Nov 27 2026)

`vr/rooms/ballroom.js`, a shared module: `export default ROOM`, and it also calls `FP_ROOMS.register(FP_ROOMS.pending || 'ballroom', ROOM)` when loaded by FP_ROOMS. `vr/w3d/ballroomgate.js` adds `CATALOG.ballroom` at runtime (fprooms.js unchanged), the "Grand Ballroom" Go to button (2D and VR), `W3D.spots.ballroom`, and `?room=ballroom` / `?spot=ballroom`. Inside: gilded balconies, crystal chandeliers, parquet dance floor, orchestra on a proscenium stage, a U.S. Coast Guard dress-blues honor guard with a sword arch at the entrance, waltzing couples, and one fact-checked history panel. Music is "On the Beautiful Blue Danube" (Johann Strauss II, 1866-67, public domain), synthesized with WebAudio from a note list in the file (no recording); Music ON/OFF button by the entrance. All procedural: ~20 draw calls, ~30k triangles, 4 small canvas textures; lite drops point/spot lights, the back orchestra row and half the dancers. To mount elsewhere (Mars): `import ROOM from '/raynham/vr/rooms/ballroom.js?v=1'`, then `ROOM.mount(sceneEl, rootEl, ctx)` with the ctx described above (`THREE`, `AFRAME`, `lite`, `leave`, `toast`, `teleport`), and `ROOM.unmount()`.

## Memory note (Quest 3S)

While away, the home world is hidden but its meshes stay in GPU memory. Real Earth's tile cache is trimmed. If a big room (Mars Colony) runs out of memory on Quest, the next step is to dispose the heaviest home layers (street-level houses, grass, cover-up planting) on `enter()` and rebuild them on `leave()`.

## Shared exhibit modules (FPX, T-30): hangar, labs, space + Musk campus

These are world-agnostic. They don't have their own `a-scene`, renderer or XR session, and they load assets by relative path (`FPX.base`, the folder `kit.js` was loaded from). The same files run in Raynham and can be mounted in any other room.

**Files** (load `kit.js` first, then any module; three r158 / A-Frame 1.5 globals):

- `vr/w3d/exhibits/kit.js`: the shared `window.FPX` kit. It provides panels, merged parts, buttons, WebAudio tones, a VR-safe `FPX.link`, `FPX.drone` (the flyable camera drone), `FPX.ride` (scripted rides), `FPX.mount` and `FPX.setVisible`.
- `vr/w3d/exhibits/hangar.js`: `hangar` (Drone Hangar, patrol quadcopters, the flyable camera drone and the H18 Defense panel).
- `vr/w3d/exhibits/spacecampus.js`: `planet`, `starmind`, `terafab`, `tesla`, `boring` (with the Loop tunnel ride) and `solarcity`.
- `vr/w3d/exhibits/img/`: NASA public-domain Blue Marble and the ISS Dove photo.
- `vr/w3d/t30site.js`: Raynham only. It places all nine modules north of the launch pad, levels them on the ground, adds colliders and steps, and registers the spots.

**API**

```js
const h = FPX.mount(name, sceneEl, rootEl, {position: {x, y, z}, rotationY: 0, lite: false, groundAt: (x, z) => y, radius: 320});
FPX.setVisible(h, false);   // hide + disable its buttons
h.unmount();                // dispose geometry, textures, buttons
```

- `rootEl` can be an A-Frame entity or a THREE.Object3D (the default is the scene).
- Each module's origin is at ground level, with its open side facing +z.
- `h.inst` exposes `footprint`, `walls` (local rects), `floorY`, `spawn {x, z, yawDeg}` and `update(t)`, which the kit ticks automatically. The hangar also has `fly()`, and boring has `ride()`.

**The drone needs:**

- the host rig to be `#rig`, with a camera child;
- buttons raycast on `.btn`.

**While the drone is active**, the kit pauses `thumbstick-move`, `wasd-controls`, `w3d-physics` and `w3d-keys` (where they exist), then restores the rig on exit.

**Drone controls:**

- **Quest:** left stick moves; right stick turns and climbs; B exits.
- **Keyboard:** WASD, Q/E, Space/C, Esc.
- **Touch:** on-screen buttons.

**In another room:**

```html
<script src="https://vr.joshfreeman.org/raynham/vr/w3d/exhibits/kit.js?v=1"></script>
<script src="https://vr.joshfreeman.org/raynham/vr/w3d/exhibits/hangar.js?v=1"></script>
```

Then call `FPX.mount('hangar', sceneEl, roomRoot, {position: {...}, groundAt: groundFn})`. Pass your own `groundAt` so the drone keeps above the terrain.

**Raynham spots:**

- `?spot=hangar` (also `drone`, `h18`)
- `planet`
- `starmind`
- `terafab`
- `tesla` (also `campus`)
- `boring` (also `loop`)
- `solarcity`

**Menu:** one entry, "Drone Hangar + labs".

## Menus (v2, Nov 27 2026)

`vr/w3d/menutabs.js` lays out both the 2D menu and the in-headset menu as **Go to | People | Read | Settings**. Go to has six
sections: Raynham, Bank compound, Rooms, Earth places, Space, Exhibits (Versailles' spots are a sub-list / sub-page under
Earth places). Modules keep adding buttons the old way (`#ui .tools`, the old group ids such as `worlds-links`, or `#vrbar`); the
file files each by key (`P2` for 2D, `PV` for VR) and anything unknown lands in Settings > More, so add a new room's key there.
The left-wrist panel ends in four favourites: Home (family house, where the page has one) or Bank terrace, Pond view, DIA Papers,
and More (opens the menu).

## Court tennis rooms (built Nov 30 2026)

`vr/rooms/courttennis.js`, one module that registers three FP_ROOMS rooms: `ct-charleston` (Charleston Racquet Club, 2045 Meeting Street Road, Charleston SC: modern court with grey walls, dark steel trusses, rows of LED fittings, small clerestory openings on the main wall, blue-grey floor, and glass-backed blue squash courts behind the lounge), `ct-newport` (National Tennis Club, Court Tennis Building at the Newport Casino / International Tennis Hall of Fame: dark green walls, terracotta floor, timber king-post trusses, ridge skylight, clerestory windows, public upper gallery) and `ct-boston` (The Tennis & Racquet Club, 939 Boylston Street: slate walls and floor, tall arched clerestory windows, green steel girders, laylight skylight). `vr/w3d/courttennisgate.js` adds them to `FP_ROOMS.CATALOG` at runtime (fprooms.js unchanged), the Go to > Rooms buttons (2D `ctlink-*`, VR `jfv-ct-*`, filed by menutabs.js v20), `W3D.spots['ct-charleston' | 'ct-newport' | 'ct-boston']`, `window.FP_COURTTENNIS.enter(name)` / `.home()`, and links `?room=` (or `?spot=`) `ct-charleston` / `charleston`, `ct-newport` / `newport-court-tennis`, `ct-boston` / `boston-court-tennis`.

- Court: 33.5 m x 11.6 m wall to wall, 2.13 m penthouses on three sides (sloping to 3.2 m), playing floor about 29.3 m x 9.5 m; side galleries (last, second, door, first, line | line, first, door, second, winning), dedans, grille, tambour, sagging net (1.52 m / 0.91 m), chase lines. You spawn on the floor at the service end facing the net.
- Walking: floor is y = 0 everywhere; `blocked` keeps you to the playing floor, the gallery corridor (through the two door galleries), the dedans, the lounge (and the squash courts in Charleston, through their glass doors). Desktop/phone point-and-go is handled inside the room (easymove.js skips rooms); Quest point-and-go uses the room ground as usual.
- Ways out: the travel stand by the spawn and in the lounge (Return to Raynham, or the other two courts), the 2D "Return to Raynham" button, the menu's Leave room, or any Go to button. Return puts you back where you were before you went in (the Round temple if unknown).
- Lean: about 4,000-6,500 triangles and ~15 draw calls per room; lights are one hemisphere, one ambient and one directional. No people and no personal names in the rooms.
