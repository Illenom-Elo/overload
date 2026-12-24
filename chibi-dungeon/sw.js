/* Overload Chibi-Dungeon — PWA Service Worker (M6_R173: versioned cache + network-first static assets) */
const CACHE_NAME = 'overload-chibi-dungeon-m6r456-v1';
const INSTALL_LIGHT_SHELL = [
  "./manifest.json"
];

async function precacheLightShell(cache) {
  for (const url of INSTALL_LIGHT_SHELL) {
    try {
      const existing = await cache.match(url, { ignoreSearch: false });
      if (existing) continue;
      const res = await fetch(new Request(url, { cache: 'force-cache', credentials: 'same-origin' }));
      if (res && res.ok) {
        await cache.put(url, res);
      }
    } catch (_e) {}
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => precacheLightShell(cache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate' || url.pathname.endsWith('/index.html');
  if (isNav) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-cache' })).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })))
  );
});
