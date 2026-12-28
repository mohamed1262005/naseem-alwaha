/* نسيم الواحة — service worker
   شبكة أولًا حتى يظهر أي تحديث فورًا، وكاش احتياطي لما النت يقطع.
   عند التحديث: يمسح أي كاش قديم (بما فيه amlak-v1 من النسخ السابقة) ويستلم التحكم فورًا. */
const VERSION = 'nw-v3';
const CACHE = `nw-${VERSION}`;
const PRECACHE = [
  '/naseem-alwaha/',
  '/naseem-alwaha/index.html',
  '/naseem-alwaha/logo.png',
  '/naseem-alwaha/icon-192.png',
  '/naseem-alwaha/icon-512.png',
  '/naseem-alwaha/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE).catch(() => undefined)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase وغيره: شبكة فقط

  // التنقل: شبكة أولًا ثم النسخة المحفوظة ثم index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          const cache = await caches.open(CACHE);
          cache.put('/naseem-alwaha/index.html', fresh.clone());
          return fresh;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(req)) || (await cache.match('/naseem-alwaha/index.html')) || Response.error();
        }
      })()
    );
    return;
  }

  // الملفات: شبكة أولًا، وكاش احتياطي
  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          cache.put(req, fresh.clone());
        }
        return fresh;
      } catch {
        const cached = await caches.match(req);
        return cached || Response.error();
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
