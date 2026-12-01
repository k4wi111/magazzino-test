const CACHE_NAME = 'rabbocchi-v8-protezione-archivio';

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
    const previousVersions = keys.filter(key => key.startsWith('rabbocchi-') && key !== CACHE_NAME);
    await Promise.all(previousVersions.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, response.clone()).catch(() => {});
      }
      return response;
    } catch (e) {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') {
        return (await cache.match('./index.html')) || (await cache.match('./'));
      }
      throw e;
    }
  })());
});