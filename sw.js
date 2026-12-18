// Bu adres artık yalnızca yönlendirme sayfası gösteriyor. Eski Namaz Yoklama
// önbelleğini temizler ve kendini kaldırır; böylece eski sayfa takılı kalmaz.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('tahsilat-shell-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(c => c.navigate(c.url));
  })());
});
