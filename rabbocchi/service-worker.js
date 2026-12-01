const CACHE_PREFIX = `rabbocchi:${self.registration.scope}:`;
const CACHE_NAME = CACHE_PREFIX + 'v9';
const LEGACY_CACHES = new Set([
  'rabbocchi-v3-linde-image',
  'rabbocchi-v4-controlli',
  'rabbocchi-v5-parziale',
  'rabbocchi-v6-priorita',
  'rabbocchi-v7-ultimo-rabbocco',
  'rabbocchi-v8-protezione-archivio'
]);

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './service-worker.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/vehicles/aisle.webp',
  './images/vehicles/linde-v2.webp',
  './images/vehicles/e30.webp',
  './images/vehicles/elettrico.webp',
  './images/vehicles/lungo.webp',
  './images/vehicles/armanni.webp'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const previousVersions = keys.filter(key =>
      key !== CACHE_NAME && (key.startsWith(CACHE_PREFIX) || LEGACY_CACHES.has(key))
    );
    await Promise.all(previousVersions.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    let response, networkError;
    const navigation = event.request.mode === 'navigate';
    try {
      response = await fetch(event.request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, response.clone()).catch(() => {});
      }
      if (!navigation || response.status < 500) return response;
    } catch (e) {
      networkError = e;
    }

    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) return cached;
    if (navigation) {
      const fallback = (await cache.match('./index.html')) || (await cache.match('./'));
      if (fallback) return fallback;
    }
    if (response) return response;
    throw networkError;
  })());
});