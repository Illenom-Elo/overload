/* Overload Chibi-Dungeon — PWA Service Worker (M5_R49 Dedup Cold-Start + 10 Atlases: 20 assets) */
const CACHE_NAME = 'overload-chibi-dungeon-m5r53-v1';
const CORE_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./dd_rpg/dd_base.css?v=m5r49",
  "./dd_rpg/dd_mobile_ux.css?v=m5r49",
  "./dd_rpg/dd_event_bus.js?v=m5r40",
  "./dd_rpg/dd_core_data.bundle.js?v=m5r49",
  "./dd_rpg/dd_combat_systems.bundle.js?v=m5r49",
  "./dd_rpg/dd_ui_polish.bundle.js?v=m5r53",
  "./dd_rpg/dd_app_main.bundle.js?v=m5r53",
  "../assets/dd_atlases/atlas_class_relics.webp",
  "../assets/dd_atlases/atlas_eq_ancient_cradle.webp",
  "../assets/dd_atlases/atlas_eq_celtic_mists.webp",
  "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp",
  "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp",
  "../assets/dd_atlases/atlas_eq_northern_frost.webp",
  "../assets/dd_atlases/atlas_eq_q.webp",
  "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp",
  "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp",
  "../assets/dd_atlases/atlas_slot_icons.webp"
];

async function precacheShellDedup(cache) {
  for (const url of CORE_SHELL) {
    try {
      const existing = await cache.match(url, { ignoreSearch: false });
      if (existing) continue;
      // Use force-cache so assets already fetched during initial page load are reused from HTTP cache without duplicate network requests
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
      .then((cache) => precacheShellDedup(cache))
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
      fetch(req).then((res) => {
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
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
