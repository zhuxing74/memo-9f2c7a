const CACHE = 'eira-app-v69';
const ROOT = new URL('./', self.location.href).href;
const ASSETS = [
  ROOT,
  ROOT + 'index.html',
  ROOT + 'persona.enc?v=45',
  ROOT + 'schedule.enc?v=1',
  ROOT + 'voice.enc?v=5',
  ROOT + 'stickers.json',
  ROOT + 'manifest.webmanifest',
  ROOT + 'icon.jpg',
  ROOT + 'my_avatar.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow(self.registration.scope);
    })
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return; // DeepSeek / GitHub go straight to network
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(ROOT, copy));
        return r;
      }).catch(() => caches.match(ROOT))
    );
    return;
  }
  if (u.pathname.endsWith('/persona.enc') || u.pathname.endsWith('/schedule.enc') || u.pathname.endsWith('/voice.enc')) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      if (resp && resp.ok) {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return resp;
    }))
  );
});
