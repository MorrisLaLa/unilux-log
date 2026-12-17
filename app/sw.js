// 一六日誌 入口網站版（k2）：由 MorrisLaLa/unilux-v6 的 tools/portal.js 產生，不要手改
var C = 'yl-app-k2', B = 'yl-page-backend';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.add(new Request('./', { cache: 'reload' })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return (k.indexOf('yl-app-') === 0 && k !== C) || k === B; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin) return;
  var scope = new URL('./', self.registration.scope).pathname;
  if (q.mode !== 'navigate' && u.pathname !== scope && u.pathname !== scope + 'index.html') return;   // 只管這一頁本身
  e.respondWith(caches.open(B).then(function (b) { return b.match('./'); }).then(function (mine) {
    if (mine) return mine;
    return caches.open(C).then(function (c) {
      return c.match('./').then(function (hit) {
        var net = fetch(new Request('./', { cache: 'no-cache' })).then(function (r) { if (r.ok) c.put('./', r.clone()); return r; });
        if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
        return net;
      });
    });
  }));
});
