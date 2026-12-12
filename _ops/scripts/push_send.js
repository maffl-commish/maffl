// 🔔 Push sender (commish 12/5, _ops/docs/PUSH_PLAN.md). Run by .github/workflows/push.yml.
//   EVENT=push-setup → make the VAPID key pair once and store it in the app backend (pushcfg set; ignored if one exists).
//   EVENT=push       → fetch keys + subscriptions for PAYLOAD.to from the backend, send {title, body, badge, url, tag} (badge per owner from PAYLOAD.badges),
//                      report dead subscriptions (404/410) back so the backend drops them.
// Never prints keys or subscription endpoints (Actions logs on this repo are public).
const webpush = require("web-push");
const API = process.env.APP_API, KEY = process.env.DESK_KEY, EVENT = process.env.EVENT || "push";
const HOSTS = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//i;

async function call(body) {
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action: "pushcfg", key: KEY }, body)), redirect: "follow" });
  const t = await r.text(); try { return JSON.parse(t); } catch (e) { throw new Error("backend answered " + r.status + " (not JSON)"); }
}

(async () => {
  if (!API || !KEY) throw new Error("APP_API / DESK_KEY missing");
  if (EVENT === "push-setup") {
    const k = webpush.generateVAPIDKeys(), r = await call({ set: { pub: k.publicKey, priv: k.privateKey } });
    console.log(r.ok ? (r.kept ? "Keys already set; kept them." : "Push keys stored in the backend.") : "Backend refused: " + r.error);
    if (!r.ok) process.exit(1); return;
  }
  let p = {}; try { p = JSON.parse(process.env.PAYLOAD || "{}"); } catch (e) {}
  const to = Array.isArray(p.to) ? p.to.map(String).slice(0, 30) : [];
  if (!to.length) { console.log("No one to send to."); return; }
  const cfg = await call({ to });
  if (!cfg.ok) throw new Error("backend: " + cfg.error);
  if (!cfg.pub || !cfg.priv) throw new Error("push keys not set up yet");
  // badges {owner: n}: each owner's own icon number (unread + offers waiting); falls back to the one badge, or none.
  const badges = p.badges && typeof p.badges === "object" ? p.badges : {};
  const msgFor = (owner) => { const b = Object.prototype.hasOwnProperty.call(badges, owner) ? badges[owner] : p.badge;
    return JSON.stringify({ title: String(p.title || "MAFFL HQ").slice(0, 80), body: String(p.body || "").slice(0, 200),
      badge: b == null ? undefined : Math.max(0, Number(b) || 0), url: String(p.url || "./index.html").slice(0, 100), tag: String(p.tag || "maffl").slice(0, 30) }); };
  const opts = { TTL: 6 * 3600, urgency: "normal", vapidDetails: { subject: "https://maffl-commish.github.io/maffl/", publicKey: cfg.pub, privateKey: cfg.priv } };
  let sent = 0, failed = 0; const dead = [];
  for (const s of cfg.subs || []) {
    if (!HOSTS.test(String(s.endpoint || ""))) { failed++; continue; }
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, msgFor(String(s.owner || "")), opts); sent++; }
    catch (e) { failed++; if (e.statusCode === 404 || e.statusCode === 410) dead.push(s.endpoint); console.log("A phone refused it: HTTP " + (e.statusCode || "?")); }
  }
  if (dead.length) { const r = await call({ dead }); console.log("Dropped " + (r.removed || 0) + " dead subscription(s)."); }
  console.log("Sent to " + sent + " phone(s), " + failed + " failed, for " + to.length + " owner(s).");
  if (!sent && failed) process.exit(1);
})().catch((e) => { console.log("::error::" + String(e.message || e)); process.exit(1); });
