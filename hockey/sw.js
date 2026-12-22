/* Hockey Practice Planner service worker: lets the app open with no internet.
   Strategy: answer from the cache right away, then check the network in the
   background. If hockey.html changed, store the new copy and tell the page,
   which shows the "Update ready" popup. Other pages (the guide, the short-link
   index.html) are updated quietly: a change there is not a new app version, and
   announcing it made the popup appear right after updating (opening the guide). */
const CACHE = 'hockey-planner-v1';
const APP = 'hockey.html';
// three.js for the 🧊 3D view lives in /shared/ so every planner can use the same copy.
const THREE = '../shared/vendor/three/three.min.js';
// The Lifelike 3D players' model (rig3d.js), beside it.
const MODEL = '../shared/vendor/models/athlete.glb', MODEL_HD = '../shared/vendor/models/athlete-hd.glb', MODEL_OFF = '../shared/vendor/models/athlete-official.glb';
// The real referees and linespersons (official-real3d.js): about 2 to 5 MB, so saved the first time a drill shows one in 3D,
// not at install. Offline before that, the small drawn official (MODEL_OFF) stands in.
const HUMAN = '../shared/vendor/models/human/';
const FILES = ['./', 'index.html', 'hockey.html', 'how-to.html', 'manifest.webmanifest', 'officials.webmanifest', 'officials-180.png', 'officials-192.png', 'icon.png', 'apple-touch-icon.png', THREE, MODEL, MODEL_HD, MODEL_OFF];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// The app's version, from APP_VERSION='2026.12.19.3' in the built page; compared part by part.
const verOf = t => { const m = /APP_VERSION='([\d.]+)'/.exec(t); return m ? m[1] : ''; };
const cmpVer = (x, y) => { const a = x.split('.').map(Number), b = y.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
let pendingUpdate = false;
self.addEventListener('message', e => {
  if (e.data === 'hello' && pendingUpdate && e.source) e.source.postMessage({ type: 'update-ready' });
});

const isApp = url => url.origin === location.origin && (url.pathname.startsWith(new URL('./', location).pathname) || url.pathname === new URL(THREE, location).pathname || url.pathname === new URL(MODEL, location).pathname || url.pathname === new URL(MODEL_HD, location).pathname || url.pathname === new URL(MODEL_OFF, location).pathname || url.pathname.startsWith(new URL(HUMAN, location).pathname));

async function refresh(req, cached) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (!res.ok || res.type !== 'basic') return res;
    const cache = await caches.open(CACHE);
    if (cached && /\.html$|\/$/.test(new URL(req.url).pathname)) {
      const [a, b] = await Promise.all([cached.text(), res.clone().text()]);
      if (a !== b) {
        const isAppPage = new URL(req.url).pathname.endsWith('/' + APP);
        // Right after a release, GitHub Pages' servers can for a few minutes answer some
        // requests with the old copy and some with the new one. Comparing whole files then
        // flip-flopped: each change of copy looked like an update, so Update ready kept
        // coming back, sometimes offering the older version. Only a NEWER APP_VERSION counts;
        // an older copy is ignored and the same version is stored quietly.
        if (isAppPage) {
          const va = verOf(a), vb = verOf(b), c = va && vb ? cmpVer(vb, va) : 1;
          if (c < 0) return res;                                         // an older copy: keep ours
          if (c === 0) { await cache.put(req, res.clone()); return res; } // same version: no popup
        }
        await cache.put(req, res.clone());
        if (!isAppPage) return res; // not the app itself: no popup
        // A new app version: bring the guide and the rest along now, so they match it.
        await cache.addAll(FILES.filter(f => f !== APP).map(f => new Request(f, { cache: 'reload' }))).catch(() => {});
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
