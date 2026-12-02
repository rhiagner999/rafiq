/* RAFIQ service worker (Next.js build) — bump CACHE on shell changes.
   Two cache tiers: CACHE (shell + hashed build files, replaced on each deploy)
   and DATA_CACHE (question bank + meta, survives deploys so a version bump
   never forces re-downloading megabytes of data). */
const CACHE = 'rafiq-next-v29';
const DATA_CACHE = 'rafiq-data';
const SHELL = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== DATA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* pages: network first, offline falls back to the cached shell */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put('./', cp)); }
        return res;
      }).catch(() => caches.match('./').then((hit) => hit || caches.match(req)))
    );
    return;
  }

  /* meta.json is small and controls the structure: network first so new
     subjects show at once, cache when offline. */
  if (url.pathname === '/data/meta.json') {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then((res) => {
        if (res && res.ok) { const cp = res.clone(); caches.open(DATA_CACHE).then((c) => c.put(req, cp)); }
        return res;
      }).catch(() => caches.open(DATA_CACHE).then((c) => c.match(req)).then((hit) => hit || caches.match(req)))
    );
    return;
  }

  /* big data files (question bank, qmap, shards): stale-while-revalidate.
     Instant from cache; refreshed in the background for the next visit.
     Lives in DATA_CACHE which survives deploys. */
  if (url.pathname.indexOf('/data/') === 0) {
    e.respondWith(
      caches.open(DATA_CACHE).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) c.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      }))
    );
    return;
  }

  /* hashed build files and media: cache first */
  if (url.pathname.indexOf('/_next/static/') === 0 || /\.(png|webp|jpe?g|svg|ico|woff2?|mp4|apk)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
        return res;
      }))
    );
  }
});
