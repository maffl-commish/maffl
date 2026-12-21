/* BUILT from lab/sw.js by _ops/scripts/reel_cutover.py (the root app's service worker). Edit lab/sw.js. */
/* MAFFL HQ app service worker (commish 12/5: number on the Home-Screen icon, push later).
   No fetch handler on purpose: it never caches or touches page loads, so the ✨ update check keeps working.
   Phase 1 (now): exists so the installed app can hold notification permission (iOS needs it for the badge).
   Phase 2 (planned, _ops/docs/PUSH_PLAN.md): a push carries {title, body, badge, url}; iOS requires every push
   to show a notification, so this always shows one. */
var SW_VER = "2026-12-05b";
self.addEventListener("message", function (e) { if (e.data === "ver" && e.ports && e.ports[0]) e.ports[0].postMessage(SW_VER); });
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  var jobs = [self.registration.showNotification(d.title || "MAFFL HQ", {
    body: d.body || "Something new on your desk",
    icon: "maffl-logo-192.png",
    tag: d.tag || "maffl",
    data: { url: d.url || "./index.html" }
  })];
  if (typeof d.badge === "number" && self.navigator.setAppBadge)
    jobs.push((d.badge > 0 ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(function () {}));
  // 🩺 Remember the last push this phone got (desk → 🔔 shows it), so "it never arrived" can be told apart from
  // "it arrived but iPhone didn't show it" (Focus, notification settings).
  var rec = function (ok, err) { return caches.open("maffl-push").then(function (c) {
    return c.put("last", new Response(JSON.stringify({ at: new Date().toISOString(), title: d.title || "", ok: ok, err: err || "" }))); }).catch(function () {}); };
  e.waitUntil(Promise.all(jobs).then(function () { return rec(true); }, function (x) { return rec(false, String((x && x.message) || x)); }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = new URL((e.notification.data || {}).url || "./index.html", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) if (list[i].url.indexOf(self.registration.scope) === 0) return list[i].focus();
    return self.clients.openWindow(url);
  }));
});
