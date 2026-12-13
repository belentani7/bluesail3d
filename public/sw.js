const CACHE_NAME = 'blue-sail-app-shell-v1';
const SHELL_FILES = [
  '/',
  '/manifest.webmanifest',
  '/icons/blue-sail-pwa-192.png',
  '/icons/blue-sail-pwa-512.png',
  '/images/bluesail-velero.jpg',
  '/images/cala-ilustracion.svg',
  '/images/atardecer-ilustracion.svg',
];
const APP_ASSET_MANIFEST = '/assets-manifest.json';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL_FILES);

    // Vite emits this inventory at build time so lazy-loaded scene chunks are offline-ready too.
    try {
      const response = await fetch(APP_ASSET_MANIFEST, { cache: 'no-store' });
      if (response.ok) {
        const inventory = await response.json();
        const files = new Set();
        for (const entry of Object.values(inventory)) {
          if (!entry || typeof entry !== 'object') continue;
          if (typeof entry.file === 'string') files.add(`/${entry.file.replace(/^\//, '')}`);
          for (const group of ['css', 'assets']) {
            if (Array.isArray(entry[group])) {
              for (const file of entry[group]) {
                if (typeof file === 'string' && !file.startsWith('data:')) files.add(`/${file.replace(/^\//, '')}`);
              }
            }
          }
        }
        await Promise.allSettled([...files].map(async (url) => {
          const asset = await fetch(url, { cache: 'no-store' });
          if (asset.ok) await cache.put(url, asset);
        }));
      }
    } catch {
      // Keep the HTML shell usable even if optional chunk precaching is unavailable.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('blue-sail-app-shell-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Never cache API data; keep responses fresh and avoid stale tour or availability claims.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('/', response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }

  const isAppResource = url.pathname.startsWith('/assets/')
    || url.pathname.startsWith('/images/')
    || url.pathname.startsWith('/icons/')
    || url.pathname === '/manifest.webmanifest';
  if (!isAppResource) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return Response.error();
    }
  })());
});
