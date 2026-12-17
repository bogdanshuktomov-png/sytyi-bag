// Лёгкий офлайн-кэш «Сытый Бэг» - HTML/JS/CSS/JSON всегда свежие (network-first), фото мгновенно из кэша
const CACHE_NAME = 'sytyi-bag-cache-v171';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Не кэшируем внешние API (геолокация, Overpass, Open Food Facts, Telegram SDK)
  if (url.origin !== self.location.origin) return;

  // Для HTML, JS и CSS - network-first (чтобы все обновления приходили с 1-го раза, но при офлайне работало из кэша)
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.json') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(req)
        .then(resp => {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone));
          return resp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Для фото и прочих статических ресурсов - stale-while-revalidate (мгновенный старт + тихое фоновое обновление)
  event.respondWith(
    caches.match(req).then(cached => {
      const fetchPromise = fetch(req).then(resp => {
        if (resp && resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone));
        }
        return resp;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
