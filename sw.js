/* Estoque 99 · service worker: abre sem internet e permite instalar como app. */
const CACHE_PREFIX = 'estoque99-';
const CACHE = 'estoque99-v183';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './css/base.css',
  './css/vendor/flatpickr.css',
  './css/theme.css',
  './css/mobile.css',
  './js/vendor/zxing.js',
  './js/vendor/fuse.js',
  './js/vendor/flatpickr.js',
  './js/vendor/flatpickr-pt.js',
  './js/theme.js',
  './js/app.js',
  './js/alerts.js',
  './js/assistant.js',
  './js/plans.js',
  './js/auth.js',
  './js/nfs.js',
  './js/consultas.js',
  './js/sound.js',
  './js/ai.js',
  './js/learn.js',
  './js/sync.js',
  './js/effects.js',
  './js/device.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Página: busca a versão mais nova na internet; sem conexão, usa a cópia salva.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 6000));
    const response = await Promise.race([fetch(request), timeout]);
    if (response && response.ok && !response.redirected) cache.put('./index.html', response.clone());
    return response;
  } catch (err) {
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // consultas externas (CEP, CNPJ) passam direto

  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(
    caches.match(request).then((hit) => hit || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return response;
    }))
  );
});

// Toque na notificação: abre o site na central de alertas.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        client.postMessage({ type: 'open-alerts' });
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow('./');
    })
  );
});
