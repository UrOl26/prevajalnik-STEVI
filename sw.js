// Lets the app open without internet (translating itself needs it).
// Network first, so a new version is used right away; the saved copy is the fallback.
const CACHE = 'prevajalnik-v1';
const FILES = [
  './', 'style.css', 'app.js', 'claude.js', 'activation.js', 'word.js',
  'vendor/docx-9.5.1.js', 'vendor/jsqr-1.4.0.js', 'manifest.webmanifest',
  'fonts/albert-sans-latin-wght-normal.woff2', 'fonts/albert-sans-latin-ext-wght-normal.woff2', 'icons/icon.svg',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  // Only the app's own files: calls to the Claude API are never touched or saved.
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(request.url, { cache: 'no-cache' });
        if (res.ok) e.waitUntil(cache.put(request.url, res.clone()));
        return res;
      } catch (err) {
        const hit = await cache.match(request, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    })(),
  );
});
