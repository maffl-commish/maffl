/* MAFFL HQ app service worker (commish 12/5: number on the Home-Screen icon, push later).
   No fetch handler on purpose: it never caches or touches page loads, so the ✨ update check keeps working.
   Phase 1 (now): exists so the installed app can hold notification permission (iOS needs it for the badge).
   Phase 2 (planned, _ops/docs/PUSH_PLAN.md): a push carries {title, body, badge, url}; iOS requires every push
   to show a notification, so this always shows one. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  var jobs = [self.registration.showNotification(d.title || "MAFFL HQ", {
    body: d.body || "Something new on your desk",
    icon: "../maffl-logo-192.png",
    tag: d.tag || "maffl",
    data: { url: d.url || "./index.html" }
  })];
  if (typeof d.badge === "number" && self.navigator.setAppBadge)
    jobs.push(d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge());
  e.waitUntil(Promise.all(jobs).catch(function () {}));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = new URL((e.notification.data || {}).url || "./index.html", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) if (list[i].url.indexOf(self.registration.scope) === 0) return list[i].focus();
    return self.clients.openWindow(url);
  }));
});
