const CACHE = 'venttools-v2-0-12-20261228';
const PAUSED = [
  "/fire-damper-opening-calculator/",
  "/guides/fire-damper-opening-setting-out/",
  "/guides/fire-damper-installation-qa-checklist/",
  "/engineering",
  "/pack-builder",
  "/site-sheet"
];
const CORE = [
  '/',
  '/ductwork-offset-calculator/',
  '/round-rectangular-duct-converter/',
  '/shop/',
  '/shop/shop.css?v=2.0.12',
  '/shop/shop.js?v=2.0.12',
  '/assets/kit.svg',
  '/guides/',
  '/guides/bend-takeoff-pressed-lockseamed/',
  '/guides/measuring-ductwork-offsets/',
  '/guides/round-to-rectangular-duct-conversion/',
  '/style.css?v=2.0.12',
  '/v2.css?v=2.0.12',
  '/script.js?v=2.0.12',
  '/manifest.webmanifest',
  '/icon-192.png?v=2.0.12',
  '/icon-512.png?v=2.0.12',
  '/assets/venttools-badge.webp',
  '/assets/venttools-fan.webp',
  '/assets/venttools-offset.webp',
  '/icon-maskable.png?v=2.0.12',
  '/ductulator.css?v=2.0.12',
  '/ductulator.js?v=2.0.12',
  '/assets/site-offset.webp',
  '/assets/site-square-to-round.webp',
  '/calculator-core.js?v=2.0.12',
  '/offset-view.js?v=2.0.12',
  '/offset-web.js?v=2.0.12',
  '/offset-web.css?v=2.0.12',
  ...PAUSED
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('venttools-v') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function canonicalPage(path) {
  const name = path.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/,'');
  return CORE.find(key => key.replace(/\/$/, '') === name);
}

async function localResponse(request, url) {
  const cache = await caches.open(CACHE);
  if (request.mode === 'navigate') {
    const key = canonicalPage(url.pathname);
    try {
      // Revalidate pages, including bookmarks from older installed copies.
      return await fetch(request, {cache:'no-cache'});
    } catch {
      return (key && await cache.match(key)) || await cache.match('/');
    }
  }
  if (CORE.includes(url.pathname + url.search)) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }
  return fetch(request);
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && url.origin === self.location.origin) {
    event.respondWith(localResponse(event.request,url));
  }
});
