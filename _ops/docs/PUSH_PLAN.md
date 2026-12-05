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

## Phase 2: push to the commish (next)

The static site can't send pushes; something must sign them (VAPID, ES256) and encrypt them. Apps Script can't
do ES256 within the 90 KB file limit. So:

1. **Subscribe:** 🔔 also calls `pushManager.subscribe` with the VAPID public key (in the page). The app sends
   the subscription to a new backend action `pushsub` (signed-in, stored in a `Push` Sheet tab: owner, endpoint,
   keys, created). It's never in the repo.
2. **Send:** new workflow `push-send.yml` (repository_dispatch `push`, payload = who + title/body/badge only).
   It fetches the subscriptions from the backend with DESK_KEY and sends them with Node `web-push`. The VAPID
   private key is a repo secret. Never log endpoints: Actions logs are public. A dead subscription (404/410)
   gets reported back and deleted.
3. **Trigger:** the 15-min tick works out the desk To do count on the server (same rules as the app's
   `deskTodo()`). When it goes up, it dispatches one push: "📥 2 on your desk · Ghost score for Week 14". It
   also pushes when the count drops to zero (badge 0, quiet text) so the icon clears.
4. Delay: tick (≤15 min) + Action start (~20–60 s). That's fine for desk work. A Cloudflare Worker would be
   faster (~1 s) but adds a service to run. Revisit for chat in the off-season.

New things to set up: a VAPID key pair (made once in the cloud workspace; the public key goes in the page and
the private key goes in the `VAPID_PRIVATE` secret), the Sheet tab and the workflow. `Code.gs` doesn't change.

## Phase 3: owners (with the REEL off-season launch)

Settings gets one 🔔 Push row next to the email toggles, using the same triggers as the emails: trade offer to
you, offer answered, approvals, DM/@mention, 📣 commish alerts. Badge = unread chat + offers waiting on you.
Owners who never added MAFFL HQ to their Home Screen keep email only. The welcome tour should say how to add it.
