const CACHE = 'eq-v36';
const ASSETS = [
  './', './index.html', './style.css', './manifest.json',
  './js/app.js', './js/mp.js', './js/i18n.js', './js/net.js', './js/cert.js', './js/daily.js', './verify.html',
  './data/ifrs-a.js', './data/ifrs-b.js', './data/ifrs-c.js', './data/ifrs-d.js', './data/ifrs-e.js', './data/socpa-a.js', './data/socpa-b.js', './data/socpa-c.js', './data/sessions-ifrs-2021-12.js', './data/sessions-ifrs-2022-06.js', './data/sessions-ifrs-2022-12.js', './data/sessions-ifrs-2023-06.js', './data/sessions-ifrs-2023-12.js', './data/sessions-ifrs-2024-06.js', './data/sessions-ifrs-2024-12.js', './data/sessions-ifrs-2025-06.js', './data/sessions-socpa-2022.js', './data/sessions-socpa-2023.js', './data/sessions-socpa-2024.js', './data/sessions-socpa-2025.js', './data/sessions-zz-en-socpa-2023.js', './data/sessions-zz-en-socpa-2024.js',
  './data/socpa-a.js', './data/socpa-b.js', './data/socpa-c.js', './data/sessions-ifrs-2021-12.js',
  './assets/logo-320.jpg', './assets/icon-192.png', './assets/icon-512.png', './assets/apple-touch-icon.png', './assets/logo-1024.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(() => { }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => { });
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => { });
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
