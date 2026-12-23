/* K-POP STAGEGRID — service worker (v5.5)
 * Network-first so updates always show promptly; falls back to the cached
 * app shell when the device is offline.
 * v5.4.3: rooms/room-*.jpg and rooms/2f-walk/f001..f063.jpg are NOT precached at
 * install (they are heavy); they use runtime network-first caching — fetched fresh
 * whenever online and only served from cache if the request fails, then kept in
 * the current cache for offline use. Old caches are deleted on activate.
 * v5.5: 5-language i18n (KO/EN/JA/ZH/VI) app shell; cache stagegrid-shell-v14.
 */
const CACHE = 'stagegrid-shell-v14';
const SHELL = [
  './',
  './index.html',
  './hq-tower.jpg',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './intro-team.png',
  './intro-k1.png',
  './intro-k2.png',
  './intro-k3.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const shell = (await caches.match('./index.html')) || (await caches.match('./'));
          if (shell) return shell;
        }
        return Response.error();
      })
  );
});
