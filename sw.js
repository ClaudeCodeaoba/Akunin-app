/* 悪人同盟：通知を受けて表示する。通知を押したら、そのお店を開く */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var j = {};
  try { j = e.data ? e.data.json() : {}; } catch (x) { j = { data: { body: e.data ? e.data.text() : '' } }; }
  var d = j.data || (j.notification) || j || {};
  var title = d.title || '悪人同盟', n = parseInt(d.badge, 10);
  var jobs = [self.registration.showNotification(title, { body: d.body || '', icon: 'icon-e1-192.png', badge: 'icon-e1-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { key: d.key || '', kind: d.kind || '' } })];
  if (!isNaN(n) && self.navigator && self.navigator.setAppBadge) jobs.push(n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge());
  e.waitUntil(Promise.all(jobs).catch(function () {}));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var key = (e.notification.data || {}).key || '', url = self.registration.scope + (key ? '?open=' + encodeURIComponent(key) : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (L) {
    for (var i = 0; i < L.length; i++) { if (L[i].url.indexOf(self.registration.scope) === 0) { L[i].postMessage({ t: 'open', key: key }); return L[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
