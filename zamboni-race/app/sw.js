// The game moved to /rink-rally/. Devices that had it saved still run the old service worker from here;
// this one replaces it and only keeps the forwarding pages, so an old Home Screen icon still opens offline.
const CACHE = 'rink-rally-forward-1';
const PAGES = ['index.html', 'host.html', 'play.html', 'help.html', 'poster.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PAGES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  // 'zr-' caches held the old copy of the game.
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('zr-')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
