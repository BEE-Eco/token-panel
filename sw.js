// Her zaman önce internetteki güncel dosya; kayıtlı kopya yalnızca internet yokken kullanılır. Başka sitelere giden isteklere dokunmaz
const DEPO = 'panel-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const i = e.request, u = new URL(i.url);
  if (i.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    try {
      const y = await fetch(i);
      if (y.status === 200) {
        const k = y.clone();
        e.waitUntil((async () => {
          const d = await caches.open(DEPO);
          for (const x of await d.keys()) { const w = new URL(x.url); if (w.pathname === u.pathname && w.search !== u.search) await d.delete(x); }
          await d.put(i, k);
        })().catch(() => {}));
      }
      return y;
    } catch (h) { const k = await caches.match(i); if (k) return k; throw h; }
  })());
});
