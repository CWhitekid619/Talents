/* Service Worker — Mein Budget PWA
 * Cache-first: die App lädt vollständig aus dem Cache und funktioniert offline.
 * Cache-Version bei Datei-Änderungen erhöhen, damit Clients die neue Version ziehen.
 */
const CACHE = 'budget-v1';

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
];

// Install: alle App-Dateien vorab cachen. allSettled → ein fehlschlagendes
// CDN-Asset bricht die Installation nicht ab (wird später beim Fetch nachgecacht).
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(ASSETS.map((url) => cache.add(url)));
    self.skipWaiting();
  })());
});

// Activate: alte Cache-Versionen aufräumen.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Fetch: Cache-first. Bei Cache-Miss aus dem Netz holen und nachcachen.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;

    try {
      const res = await fetch(req);
      const cacheable = res && res.status === 200 &&
        (req.url.startsWith(self.location.origin) || req.url.includes('cdn.jsdelivr.net'));
      if (cacheable) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch (err) {
      // Offline & nicht im Cache: für Navigationen die App-Shell ausliefern.
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
