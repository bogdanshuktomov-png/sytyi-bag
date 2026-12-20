// Лёгкий офлайн-кэш «Сытый Бэг» - HTML/JS/CSS/JSON всегда свежие (network-first), фото мгновенно из кэша
const CACHE_NAME = 'sytyi-bag-cache-v222';
const CORE_PRECACHE = ['./', './index.html', './styles.css', './engine.js', './app.js', './manifest.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_PRECACHE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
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
    const isHtmlNav = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
    event.respondWith(
      fetch(req)
        .then(resp => {
          if (resp && resp.ok && resp.type === 'basic') {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, clone));
          }
          return resp;
        })
        .catch(() => caches.match(req, { ignoreSearch: isHtmlNav })
          .then(cached => cached || (isHtmlNav ? caches.match('./index.html', { ignoreSearch: true }) : null))
          .then(cached => cached || new Response('Offline', { status: 503, statusText: 'Offline' })))
    );
    return;
  }

  // Для фото и прочих статических ресурсов - stale-while-revalidate (мгновенный старт + тихое фоновое обновление)
  event.respondWith(
    caches.match(req).then(cached => {
      const fetchPromise = fetch(req).then(resp => {
        if (resp && resp.ok && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone));
        }
        return resp;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

// ===== PWA WEB PUSH HANDLERS =====
self.addEventListener('push', event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    try {
      data = { body: event.data ? event.data.text() : '' };
    } catch (_) {}
  }
  const title = data.title || 'Сытый Бэг — Напоминание';
  const options = {
    body: data.body || 'Загляните в план питания на сегодня.',
    icon: './brand_logo.png',
    badge: './brand_logo.png',
    tag: data.tag || 'sytyi-bag-reminder',
    renotify: true,
    data: { url: data.url || './' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(winList => {
      for (const client of winList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
