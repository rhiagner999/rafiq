/* RAFIQ service worker (Next.js build) — bump CACHE on shell changes.
   Two cache tiers: CACHE (shell + hashed build files, replaced on each deploy)
   and DATA_CACHE (question bank + meta, survives deploys so a version bump
   never forces re-downloading megabytes of data). */
const CACHE = 'rafiq-next-v41';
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

  /* big data files (question bank, qmap, shards): conditional revalidation.
     We revalidate every load with the cached ETag/Last-Modified, so unchanged
     files cost a tiny 304 and updated data shows on THIS load, not the next
     one. Offline (or any network failure) falls back to the cached copy.
     Lives in DATA_CACHE which survives deploys. */
  if (url.pathname.indexOf('/data/') === 0) {
    e.respondWith(
      caches.open(DATA_CACHE).then((c) => c.match(req).then((hit) => {
        const cond = {};
        if (hit) {
          const et = hit.headers.get('ETag');
          const lm = hit.headers.get('Last-Modified');
          if (et) cond['If-None-Match'] = et;
          else if (lm) cond['If-Modified-Since'] = lm;
        }
        return fetch(req, { headers: cond, cache: 'no-store' }).then((res) => {
          if (res && res.status === 304 && hit) return hit;
          if (res && res.ok) { c.put(req, res.clone()); return res; }
          return hit || res;
        }).catch(() => hit || Response.error());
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
