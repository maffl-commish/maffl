# Push + icon badge plan (commish 12/5)

Reverses the 11/2 "no web push" line (APP_DESIGN §4b) for the Home-Screen app. Texts stay out.

## What iOS allows (16.4+)

A site added to the Home Screen can (1) show a number on its icon (`navigator.setAppBadge`) and (2) get real
push notifications, even while closed. Conditions:
- Only in the Home-Screen app, never in a Safari tab.
- The owner taps a button and then Allow. If they tap Don't Allow, the site can't ask again. They'd have to
  allow it in iPhone Settings → Notifications → MAFFL HQ.
- On iPhone the badge works only when notifications are allowed.
- Every push must show a notification (no silent pushes), or iOS cancels the subscription.

## Phase 1: badge from the open app ✅ (12/5, app only)

- `lab/sw.js`: a service worker with no fetch handler, so it never caches and the ✨ update check is untouched.
  It already handles `push` (`{title, body, badge, url, tag}`) and taps, ready for phase 2.
- `lab/manifest.json`: standalone, scope `lab/`.
- Desk → 🔔 Icon badge → Turn on. After Allow, every desk-count change (`deskBadge()`) sets the icon number.
  The number updates only while the app is open.
- Test: commish's phone. Open the Home-Screen app, then desk → 🔔 → Turn on → Allow. Close the app: the icon
  shows the To do count. Do a to-do, reopen and close: the number drops.

## Phase 2: push to the commish ✅ (12/5, backend v0.89)

- **Keys:** the first 🔔 Turn on alerts asks the backend for the public key (`pushkey`). If there isn't one, the backend
  dispatches `push-setup`; `push.yml` makes the VAPID pair and stores it in Script properties `VAPID_PUBLIC` /
  `VAPID_PRIVATE` (`pushcfg` set, DESK_KEY, only if none). Never in the repo or a log. Tap again a minute later.
- **Subscribe:** the app subscribes this phone and sends it (`pushsub`, commish only for now) → Script property
  `PUSH_SUBS` {owner: [up to 3 phones]}. Endpoints must be Apple / Google / Mozilla / Microsoft push hosts.
- **Send:** `pushSend_(owners, msg)` → repository_dispatch `push` {to, title, body, badge, url, tag} → `push.yml` runs
  `_ops/scripts/push_send.js` (Node web-push), which fetches keys + subscriptions (`pushcfg`, DESK_KEY), sends, and
  reports 404/410 phones back (`pushcfg` dead) so they're dropped. Logs show counts only.
- **When:** every tick (15 min, after the daily run) `pushCheck_()` counts the desk with `deskCount_()` (server copy of
  the app's `deskTodo()`; keep them in step) and pushes "📥 N on your desk · item · item" when the count goes up
  (`PUSH_LAST`). Never on the way down: doing a to-do in the app resets the icon.
- **Test:** desk → 🔔 → Send a test alert (`deskact pushtest`, badge = the app's count incl. 🧪 test to-dos).
- Delay: tick (≤15 min) + Action start (~20–60 s).

**Verified 12/5** on the commish's iPhone. Troubleshooting: desk → 🔔 → 🩺 Check this phone (each link in the chain,
plus a local test alert) and the "last alert reached this phone" line. Gotcha: a Focus (e.g. Personal) silences
alerts from apps it doesn't allow, so they go quietly to Notification Center. Allow MAFFL HQ in that Focus. Tell
owners this at launch.

## Phase 3: owners (with the REEL off-season launch)

Settings gets one 🔔 Push row next to the email toggles, using the same triggers as the emails: trade offer to
you, offer answered, approvals, DM/@mention, 📣 commish alerts. Badge = unread chat + offers waiting on you.
Owners who never added MAFFL HQ to their Home Screen keep email only. Built 12/11: the sign-in screen on a phone browser shows an Add to Home Screen card first, and a 🔔 Turn on alerts card follows the welcome tour (iPhone asks once; Focus note). It shows for owners once `OWNER_ALERTS = true` in lab/index.html: flip it in the same push that opens `pushkey` / `pushsub` to owners and adds their triggers.
