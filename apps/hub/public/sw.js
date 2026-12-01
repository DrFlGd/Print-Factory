/*
 * Print Factory's service worker: the app keeps working without a connection.
 *
 * Pages and offline-files.json come from the network when it is there (so a new release
 * shows up), from the cache when it isn't. Everything else has a content hash in its name,
 * so it comes from the cache first and is stored the first time it is fetched. A generator
 * opened once works offline; "Save every generator for offline use" in the hub fetches the
 * rest (the list is offline-files.json, written by the build).
 */
const CACHE = 'print-factory';
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await cache.match(req, { ignoreSearch: true })) ?? (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('offline-files.json') || url.pathname.endsWith('.webmanifest');
  e.respondWith(fresh ? networkFirst(req) : cacheFirst(req));
});

// "Save every generator for offline use": fetches every file the build lists.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-all') return;
  const port = e.ports[0];
  e.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        const files = await (await fetch('./offline-files.json', { cache: 'no-store' })).json();
        let done = 0;
        for (let i = 0; i < files.length; i += 8) {
          await Promise.all(
            files.slice(i, i + 8).map(async (f) => {
              const req = new Request(f);
              if (!(await cache.match(req))) {
                const res = await fetch(req);
                if (res.ok) await cache.put(req, res);
              }
              done++;
            }),
          );
          port?.postMessage({ done, total: files.length });
        }
        port?.postMessage({ done, total: files.length, finished: true });
      } catch (err) {
        port?.postMessage({ error: String(err) });
      }
    })(),
  );
});
