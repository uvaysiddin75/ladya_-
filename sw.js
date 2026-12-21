/* Ладья: офлайн-кэш. HTML и скрипты — сначала сеть, при отсутствии интернета берём копию. */
const V = 'ladya-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/firestore|googleapis|firebase/.test(u.hostname)) return;
  e.respondWith(fetch(r).then(res => { if (res && res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)).catch(() => { }); } return res; }).catch(() => caches.match(r).then(m => m || caches.match('./index.html') || caches.match('./'))));
});
