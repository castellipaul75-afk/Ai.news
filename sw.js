// AI News Center — service worker (cache de l'interface, réseau d'abord)
const CACHE = 'ainc-shell-v11';
const SHELL = ['./', './index.html', './apropos.html', './css/app.css', './js/app.js', './js/learn.js', './js/assistant.js', './js/config.js', './js/data/glossaire.js', './js/data/histoire.js', './js/data/formation.js', './js/data/acteurs.js', './js/data/defis.js', './js/data/tips.js', './js/data/guides.js', './js/academy.js', './data/academy.json', './manifest.webmanifest', './fonts/bricolage-grotesque-latin-opsz-normal.woff2', './fonts/instrument-serif-latin-400-italic.woff2', './icons/logo-256.png', './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // flux RSS : toujours réseau
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
