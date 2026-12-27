// Keeps Drizzle working offline. Online, the newest files always win.
const C = 'drizzle-7', F = ['./', 'index.html', 'app.css', 'skin.css', 'skin.js', 'help.js', 'skin/lt_panel.png', 'skin/lt_key.png', 'skin/lt_key_down.png', 'skin/panel.png', 'skin/hw_key.png', 'skin/hw_key_down.png', 'skin/hw_pad.png', 'skin/hw_pad_down.png', 'skin/hw_ivory.png', 'skin/hw_ivory_down.png', 'skin/knob1.png', 'skin/knob2.png', 'skin/knob3.png', 'skin/knob4.png', 'skin/lt_knob1.png', 'skin/lt_knob2.png', 'skin/lt_knob3.png', 'skin/lt_knob4.png', 'skin/hw_screw.png', 'skin/hw_fader_cap.png', 'skin/hw_bezel.png', 'app.js', 'scenes.js', 'lfo.js', 'master.js', 'pack.js', 'backup.js', 'worklet.js', 'dsp.js', 'manifest.webmanifest', 'icon.png', 'dafonk.svg', 'donate.svg'];
const M = Array.from({ length: 10 }, (_, i) => `manual/en-${i + 1}.webp`).concat('manual/Drizzle-Manual.pdf'); // the manual follows on its own: a slow network never holds up the app
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => { M.reduce((p, u) => p.then(() => c.add(u)), Promise.resolve()).catch(() => {}); return c.addAll(F); }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
