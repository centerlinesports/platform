/* Golf Stats service worker: lets the app open with no internet.
   Strategy: answer from the cache right away, then check the network in the
   background. If the app itself changed (APP_FILES), store the new copy, bring
   the other files along, and tell the page, which shows the "Update ready" popup
   (the page also checks that golf.js has a new VERSION first). Other files, like
   the guide that 💬 Ask a question reads, are updated quietly: a change there is
   not a new app version, and announcing it showed the popup on the current
   version. Same rule as the hockey and soccer planners. */
const CACHE = 'golf-stats-v26';
const APP_FILES = ['./', 'index.html', 'golf.js', 'courselist.js', 'installguide.js', 'appshome.js'];
const FILES = ['./', 'index.html', 'how-to.html', 'golf.js', 'courselist.js', 'gistsync.js', 'helpchat.js', 'installguide.js', 'appshome.js', 'manifest.webmanifest', 'icon.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

let pendingUpdate = false;
self.addEventListener('message', e => {
  if (e.data === 'hello' && pendingUpdate && e.source) e.source.postMessage({ type: 'update-ready' });
});

const isApp = url => url.origin === location.origin && url.pathname.startsWith(new URL('./', location).pathname);

async function refresh(req, cached) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (!res.ok || res.type !== 'basic') return res;
    const cache = await caches.open(CACHE);
    if (cached && /\.(html|js)$|\/$/.test(new URL(req.url).pathname)) {
      const [a, b] = await Promise.all([cached.text(), res.clone().text()]);
      if (a !== b) {
        await cache.put(req, res.clone());
        const scope = new URL('./', location).pathname, rel = new URL(req.url).pathname.slice(scope.length) || './';
        if (!APP_FILES.includes(rel)) return res;   // the guide, helpchat.js...: no popup
        // A new app version: bring the guide and the rest along now, so they match it.
        await cache.addAll(FILES.filter(f => f !== rel).map(f => new Request(f, { cache: 'reload' }))).catch(() => {});
        pendingUpdate = true;
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach(c => c.postMessage({ type: 'update-ready' }));
        return res;
      }
    }
    await cache.put(req, res.clone());
    return res;
  } catch (err) {
    return null;
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!isApp(url)) return;
  // The shared course list is always read from the network; the app keeps its own copy for offline use.
  if (/\/courses\.json$/.test(url.pathname)) return;
  // The page's address can carry a shared drill after #; the cache key ignores it.
  const key = new Request(url.origin + url.pathname, { credentials: 'same-origin' });
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key, { ignoreSearch: true });
    if (req.mode === 'navigate') pendingUpdate = false;
    const net = refresh(key, cached && cached.clone());
    if (cached) { e.waitUntil(net); return cached; }
    const res = await net;
    return res || new Response('Offline, and this page is not saved yet.', { status: 503, headers: { 'content-type': 'text/plain' } });
  })());
});
