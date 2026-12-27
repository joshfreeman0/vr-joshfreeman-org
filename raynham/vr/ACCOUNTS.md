# Raynham accounts (used by Raynham)

Backend: Cloudflare Worker `fp-accounts` + D1 database `fp-accounts` (free tier), https://fp-accounts.tesseractprogram.workers.dev
Source of the Worker is kept off this public repo. CORS allows the legacy site origins, *.tesseractprogram.pages.dev and localhost. Auth is a bearer token (no cookies). Admin = the site admin account (verified email).

## Client (no scene, no DOM)
```html
<script src="https://vr.joshfreeman.org/raynham/vr/fpacct.js"></script>      <!-- API: window.FPA -->
<script src="https://vr.joshfreeman.org/raynham/vr/fpacct-ui.js"></script>   <!-- optional 2D panel: window.FPAUI -->
<script>FPA.init({world: 'mars'}); FPAUI.mount(/* optional toolbar element */);</script>
```
Events on `window`: `fpa-user` (detail = me or null), `fpa-inbox` (detail = inbox, polled every 30 s).
Same login in both worlds: the token lives in localStorage per site; `FPA.handoff(url)` adds `#fpa=<token>` for the other site, which `fpacct.js` reads and strips on load.

| Area | Calls |
|---|---|
| Session | `init({world, spot})`, `signedIn()`, `me`, `refresh()`, `ensure()` (guest if needed), `signInGuest()`, `renderGoogle(el)`, `googleCredential(jwt)`, `emailLink(email, returnUrl)`, `signOut()`, `deleteAccount()`, `loadConfig()`, `handoff(url)` |
| Profile | `saveProfile({display_name, avatar, bio, interests, role: visitor/maker/backer, building, skills, help_wanted, visible})`, `avatarUrl(id, avatar)`, `shrinkImage(file, maxPx)` |
| People | `people(q, role)`, `person(id)`, `block(id)`, `unblock(id)`, `blocks()`, `report(type, id, reason)` |
| Friends | `friends()` -> `{friends:[{id,name,online,world,spot}], incoming, outgoing}`, `requestFriend`, `acceptFriend`, `declineFriend`, `removeFriend` |
| Presence | `setPresence(world, spot)` (heartbeat every 60 s; online = seen in the last 150 s) |
| Invites | `invite(friendId, {world, url, note})` (default url per world: Earth `https://vr.joshfreeman.org/raynham/vr/?join=<my id>`, Mars `https://vr.joshfreeman.org/raynham/vr/?room=mars&join=<my id>`; `FPA.joinUrl(world)`, `FPA.WORLD_URL`), `acceptInvite(id)` -> `{url, world, from_id}`, `declineInvite(id)`, `inbox`, `pollInbox()` |
| Founders Hall | `projects()`, `project(id)`, `createProject({title, description, link, poster, open_hours})`, `updateProject`, `deleteProject`, `posterUrl(p)`, `follow`, `unfollow`, `encourage(id, text)`, `offer(id, text)`, `openBooth(id, minutes, url)` (invites followers), `closeBooth(id)` |
| Intros | `intros()`, `askIntro(to, note, projectId)`, `introYes(id)`, `introNo(id)`; admin: `FPA.admin.intros()`, `.approve(id)`, `.decline(id)`, `.reports()`, `.resolve(id)`, `.ban(id, unban)`, `.stats()` |

Intro flow: A asks -> B says yes -> the admin approves (wrist panel or Account > Intros) -> A and B become friends. Set the Worker var
`INTRO_ADMIN_APPROVAL=off` to skip the admin step later. No money handling anywhere.

Joining: in Raynham, `?join=<account id>` (or Join on an invite) finds that person in the shared multiplayer room (mp.js sends the
account id as `a`) and puts you beside them, on the same page, so a Quest stays in VR. Mars Colony handles `?join=` through the same host.
`window.FPJOIN(id)` (founders.js) is the host's in-place join; if the in-page Mars Colony room is open it leaves it first (FP_ROOMS.leave). A `?room=mars&join=` link opens Mars Colony and joins after it loads.

Note: the exhibit kit (`vr/w3d/exhibits/kit.js`, FPX) assumes A-Frame (`AFRAME.registerComponent`, `<a-plane>` buttons, `a-scene`);
fpacct.js / fpacct-ui.js do not. A non-A-Frame host has to shim those.
