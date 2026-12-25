// Keeps Drizzle working offline. Online, the newest files always win.
const C = 'drizzle-3', F = ['./', 'index.html', 'app.css', 'app.js', 'scenes.js', 'lfo.js', 'pack.js', 'backup.js', 'worklet.js', 'dsp.js', 'manifest.webmanifest', 'icon.png', 'dafonk.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
