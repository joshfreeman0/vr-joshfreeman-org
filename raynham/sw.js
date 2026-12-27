/* Raynham cache: cache-first for versioned files (?v=...) and the pinned A-Frame build, network for everything else.
   A newer ?v= replaces the older copy of the same file, so the cache never grows past one copy per file.
   v2 (Dec 2 2026, "make it load fast like apps typically do"): the world page itself (/ and /raynham/vr/) is network-first with a 2.5 s
   fallback to the last copy, so tapping the Quest app icon on a slow or offline connection still opens at once (a fresh page still
   arrives whenever the network answers in time, and the stored copy is refreshed in the background), and the A-Frame text fonts
   (cdn.aframe.io) are cached too. */
const CACHE = 'raynham-live-v1', PAGES = 'raynham-page-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('raynham-live-') && k !== CACHE) || (k.startsWith('raynham-page-') && k !== PAGES)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
function cacheable(u) {
  if (u.origin === self.location.origin) {
    if (!/[?&]v=/.test(u.search) || /[?&](nocache|t)=/.test(u.search)) return false;
    if (/\.(html?)$|\/$/.test(u.pathname) || /\/priv\/|\.enc$|\/api\//.test(u.pathname)) return false;
    return true;
  }
  if (u.host === 'cdn.aframe.io' && /^\/fonts\//.test(u.pathname)) return true;
  return u.host === 'aframe.io' && /^\/releases\/\d/.test(u.pathname);
}
/* the world page: only the plain page paths, never private, account or API pages */
function isWorldPage(u) { return u.origin === self.location.origin && /^\/raynham\/(vr\/?|vr\/index\.html|index\.html)?$/.test(u.pathname) && !/[?&](nocache|nosw)=/.test(u.search); }
function page(e, u) {
  const key = new Request(self.location.origin + (u.pathname.indexOf('/raynham/vr') === 0 ? '/raynham/vr/' : '/raynham/'));
  const net = fetch(e.request).then(res => { if (res && res.ok && res.type === 'basic' && !res.redirected) { const copy = res.clone(); caches.open(PAGES).then(c => c.put(key, copy)).catch(() => {}); } return res; });
  e.waitUntil(net.then(() => {}, () => {}));
  return caches.open(PAGES).then(c => c.match(key)).then(hit => {
    if (!hit) return net;
    return Promise.race([net.then(r => r && r.ok ? r : hit, () => hit), new Promise(r => setTimeout(() => r(hit), 2500))]);
  }).catch(() => net);
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return;
  let u; try { u = new URL(q.url); } catch (x) { return; }
  if (q.mode === 'navigate' || q.destination === 'document') { if (isWorldPage(u)) e.respondWith(page(e, u)); return; }
  if (!cacheable(u)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(q, {ignoreVary: true}).then(hit => hit || fetch(q).then(res => {
    if (res && res.ok && res.type !== 'opaque') { const copy = res.clone();
      c.keys().then(ks => Promise.all(ks.filter(k => { const ku = new URL(k.url); return ku.origin === u.origin && ku.pathname === u.pathname && k.url !== q.url; }).map(k => c.delete(k)))).then(() => c.put(q, copy)).catch(() => {}); }
    return res; }))));
});
