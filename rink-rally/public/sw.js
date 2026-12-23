// Service worker: lets Rink Rally open from the Home Screen even on a shaky
// connection. Network first, so an update shows up right away; the cache is only
// a fallback. CACHE must match VERSION in src/version.js (a test checks it).
const CACHE = 'rr-1.14.0';
const SHELL = [
  './',
  'index.html',
  'host.html',
  'play.html',
  'help.html',
  'style.css',
  'host.js',
  'play.js',
  'resurfacer.js',
  'net.js',
  'p2p.js',
  'tilt.js',
  'whatsnew.js',
  'sound.js',
  'haptics.js',
  'sharecard.js',
  'stats.js',
  'poster.html',
  'access.js',
  'pwa.js',
  'appshome.js',
  'version.js',
  'race.js',
  'tracks.js',
  'rooms.js',
  'protocol.js',
  'transport.js',
  'manifest.webmanifest',
  'play.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'vendor/three.module.js',
  'vendor/three.core.js',
  'vendor/peerjs.min.js',
  'vendor/qrcode.mjs',
];

self.addEventListener('install', (e) => {
  // Best effort: a file the server doesn't have (say, the Node version) is skipped.
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rr-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Only our own files; the matchmaking service, WebSockets and QR images go straight through.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/qr.svg')) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })),
  );
});
