/* OpenPlay service worker: installable app shell with fresh schedule data. */
const CACHE_NAME = 'openplay-shell-v2';
const SHELL_URLS = [
  '/',
  '/privacy',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Account and schedule APIs always use the network: no stale scores or logins.
  if (url.pathname.startsWith('/api/')) return;

  // Page visits: network first. Save the home shell and privacy page separately
  // so an offline visit does not show the wrong page.
  if (request.mode === 'navigate') {
    const cacheKey = url.pathname === '/privacy' ? '/privacy' : '/';
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          if (cacheKey === '/privacy') {
            const privacy = await caches.match('/privacy');
            if (privacy) return privacy;
          }
          return (await caches.match('/')) || Response.error();
        }),
    );
    return;
  }

  // Built static files (JS, CSS, fonts, icons): cache first, then update quietly.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fresh = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached || Response.error());
        return cached || fresh;
      }),
    );
  }
});
