/* نسيم الواحة — service worker
   الصفحات: شبكة أولًا حتى يظهر أي تحديث فورًا.
   ملفات assets (اسمها فيه بصمة المحتوى): من الكاش مباشرة.
   باقي الملفات: شبكة أولًا وكاش احتياطي. */
const CACHE = 'nw-v6';
const BASE = '/naseem-alwaha/';
const INDEX = BASE + 'index.html';
const PRECACHE = [BASE, INDEX, BASE + 'logo.png', BASE + 'icon-192.png', BASE + 'icon-512.png', BASE + 'manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE).catch(() => undefined);
      // ملفات التطبيق الأساسية، عشان يشتغل أوفلاين من بعد أول زيارة
      try {
        const html = await (await fetch(INDEX, { cache: 'no-store' })).text();
        const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => m[1]);
        await cache.addAll(assets);
      } catch {
        /* هتتخزن عند أول استخدام */
      }
      await self.skipWaiting();
    })()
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

async function store(key, response) {
  const cache = await caches.open(CACHE);
  await cache.put(key, response);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase وغيره: شبكة فقط
  if (url.pathname.endsWith('/version.json')) return; // فحص التحديث لا يتخزن أبدًا

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          // لا نحفظ صفحة خطأ مكان التطبيق
          if (fresh.ok) event.waitUntil(store(INDEX, fresh.clone()));
          return fresh;
        } catch {
          return (await caches.match(INDEX)) || Response.error();
        }
      })()
    );
    return;
  }

  const hashed = url.pathname.startsWith(BASE + 'assets/');
  event.respondWith(
    (async () => {
      if (hashed) {
        const hit = await caches.match(req, { ignoreVary: true });
        if (hit) return hit;
      }
      try {
        const fresh = await fetch(req);
        if (fresh.ok) event.waitUntil(store(req, fresh.clone()));
        return fresh;
      } catch {
        return (await caches.match(req, { ignoreVary: true })) || Response.error();
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});


/* ===== إشعارات الجهاز ===== */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'نسيم الواحة', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'نسيم الواحة';
  const options = {
    body: data.body || '',
    icon: BASE + 'icon-192.png',
    badge: BASE + 'icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.tag || 'nw',
    data: { url: data.url || BASE },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || BASE;
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of all) {
        if (client.url.includes(BASE) && 'focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target);
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    })()
  );
});
