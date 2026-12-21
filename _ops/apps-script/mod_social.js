/**
 * MAFFL HQ App backend PART: feedback, app-error log, 👀 usage tracking and chat (rooms, DMs, posts, reads, moderation).
 * Not standalone: logic.js (the core) evaluates this file inside its own scope (see parts_ in logic.js), so it uses the
 * core's helpers by plain name and its functions are callable from every other part. Bump VERSION in logic.js when you
 * change this file. Keep it under ~90 KB.
 */
// ---------------------------------------------------------------- 🧪 beta feedback kit (REEL.md roadmap 3b)
// Owners with beta = "Y" (the commish always) get the Feedback button, quick prompts and the tap log. Feedback lands in
// the Feedback tab and on the desk; taps land in TapLog (batched from the phone, never posted anywhere).
var FB_HEAD = ["fb_id","ts","owner","tier","kind","mood","where","note","ctx"];
var TAP_HEAD = ["ts","owner","session","type","what","where"];
var MOOD = { up: "👍", meh: "🤔", down: "👎" };
// kind "rate" = 💡 Ideas & feedback (You tab, every signed-in owner; replaces the Speak Up / credit-request Google forms,
// commish 11/9): 1–5 stars and/or a note → Feedback tab (mood "4★") + a desk post (event "rate").
function feedback_(me, b) {
  // Every owner (commish 12/11): 💡 Ideas & feedback ("rate"), the 💬 button ("button") and the occasional one-tap question
  // ("prompt:<moment>"). Up to 12 a day per owner, so a stuck button can't flood the desk.
  var o = ownerRow_(me.owner), kind = String(b.kind || "button"), rate = kind === "rate";
  if (!o) return { ok: false, error: "Sign in first" };
  if (!rate && kind !== "button" && !/^prompt:[a-z0-9]{1,16}$/.test(kind)) return { ok: false, error: "Unknown feedback" };
  var fc = CacheService.getScriptCache(), fk = "fb_" + norm_(me.owner).replace(/[^a-z0-9]/g, ""), fn = Number(fc.get(fk) || 0);
  if (fn >= 12) return { ok: false, error: "That's plenty for today. Thanks! Send more tomorrow." }; fc.put(fk, String(fn + 1), 86400);
  var stars = rate ? Math.max(0, Math.min(5, Math.round(Number(b.stars) || 0))) : 0;
  var mood = rate ? (stars ? stars + "★" : "") : (MOOD[b.mood] ? b.mood : ""), note = String(b.note || "").trim().slice(0, 600), where = String(b.where || "").slice(0, 120);
  if (!mood && !note) return { ok: false, error: rate ? "Pick stars or write a note" : "Pick a thumb or write a note" };
  var id = "F" + Date.now().toString(36), ctx = String(b.ctx || "").slice(0, 1500);
  sheet_("Feedback").appendRow(cells_([id, new Date(), me.owner, o.tier, rate ? "rate" : String(b.kind || "button").slice(0, 20), mood, where, note, ctx]));
  var head = rate ? "💡 " + (o.team || me.owner) + " · " + (stars ? new Array(stars + 1).join("★") + new Array(6 - stars).join("☆") : "no rating")
    : (MOOD[mood] || "💬") + " " + (o.team || me.owner) + " · " + where;
  // A bare 👍 on a quick question goes to the 💡 inbox only; anything with a note, a 👎 or stars also lands in the desk log.
  if (rate || note || mood !== "up") deskPost_("feedback", (head + (note ? "\n" + note : "")).slice(0, CHAT_MAX), id, rate ? "rate" : (mood || "NOTE"));
  return { ok: true, id: id };
}
function tapLog_(me, b) {
  var o = ownerRow_(me.owner);
  var ev = (Array.isArray(b.events) ? b.events : []).slice(0, 300), sid = String(b.session || "").slice(0, 16);
  // Review F3: every owner's phone reports its app errors (not just the beta crew's taps), and the desk hears about it
  // (one note per owner an hour), so a broken screen on someone's phone doesn't stay invisible.
  var errs = ev.filter(function (e) { return String(e[1] || "") === "error"; });
  if (errs.length) { var c = CacheService.getScriptCache(), k = "apperr_" + norm_(me.owner).replace(/[^a-z0-9]/g, "");
    if (!c.get(k)) { c.put(k, "1", 3600); deskPost_("note", "🐞 App error on " + ((o && o.team) || me.owner) + "'s phone: " + String(errs[0][2] || "").slice(0, 120) + (errs.length > 1 ? " (+" + (errs.length - 1) + " more)" : ""), me.owner, "APPERR"); } }
  ev = errs.slice(0, 5); // errors only: the beta tap log is gone (12/11)
  if (!ev.length) return { ok: true, n: 0 };
  var rows = ev.map(function (e) { return cells_([new Date(Number(e[0]) || Date.now()), me.owner, sid, String(e[1] || "").slice(0, 20), String(e[2] || "").slice(0, 80), String(e[3] || "").slice(0, 60)]); });
  var sh = sheet_("TapLog"); sh.getRange(sh.getLastRow() + 1, 1, rows.length, TAP_HEAD.length).setValues(rows);
  return { ok: true, n: rows.length };
}
// ---------------------------------------------------------------- 👀 Usage (commish 12/11: "my true gold data", like SPL HQ's Usage page)
// First-party only: a signed-in owner's phone queues what it opens, which screen it is on (and for how long) and which
// buttons get tapped, and posts them here in batches ("track", no script lock). Never typed text, never a chat message,
// never a signed-out visitor. Rows land in the Usage tab:
//   open = the app opened (or came back after 30+ min away) · what = "app" (Home Screen icon) | "browser"
//   view = one stay on a screen, logged when it ends · where = screen key (home, team:roster, sheet:player, chat:dm…) ·
//          what = the reel card on Home (its label) · n = seconds
//   tap  = a button / link · what = its label (≤ 40 chars; inside chat only the button's name) · where = the screen
// Only the commish reads it: desk → 👀 Usage (action "usage", raw rows, the app does the counting). Nothing is posted,
// emailed or pushed to anyone. The 15-min robot trims rows past USAGE_KEEP_D days once a day.
var USAGE_HEAD = ["ts","owner","kind","what","where","n"], USAGE_KEEP_D = 120, USAGE_MAX_BATCH = 60, USAGE_RAW_MAX = 25000;
function clip_(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n); }
function track_(me, b) {
  var ev = Array.isArray(b && b.ev) ? b.ev.slice(0, USAGE_MAX_BATCH) : [], now = Date.now(), rows = [];
  ev.forEach(function (e) {
    if (!e || !/^(open|view|tap)$/.test(e.k)) return;
    var t = Number(e.t); if (!(t > now - 7 * 864e5 && t <= now + 6e4)) t = now; // a phone with a wrong clock or an old queue
    rows.push(cells_([new Date(t), String(me.owner), e.k, clip_(e.w, 40), clip_(e.s, 30), Math.max(0, Math.min(3600, Math.round(Number(e.n) || 0)))]));
  });
  if (rows.length) { var sh = sheet_("Usage"); sh.getRange(sh.getLastRow() + 1, 1, rows.length, USAGE_HEAD.length).setValues(rows); } // one write per batch
  return { ok: true, n: rows.length };
}
// Desk → 👀 Usage: the raw rows for the window, compact, oldest first: [ms, owner, o|v|t, what, where, n], plus every owner.
function usage_(me, b) {
  if (!me.commish) return { ok: false, error: "Commish only" };
  var days = Math.max(1, Math.min(USAGE_KEEP_D, Number(b && b.days) || 90)), since = Date.now() - days * 864e5;
  var sh = SpreadsheetApp.getActive().getSheetByName("Usage"), v = sh ? sh.getDataRange().getValues().slice(1) : [], rows = [];
  v.forEach(function (r) { var t = r[0] ? new Date(r[0]).getTime() : 0; if (t >= since) rows.push([t, String(r[1]), String(r[2]).charAt(0), String(r[3] || ""), String(r[4] || ""), Number(r[5]) || 0]); });
  rows.sort(function (a, c) { return a[0] - c[0]; });
  var capped = rows.length > USAGE_RAW_MAX; if (capped) rows = rows.slice(rows.length - USAGE_RAW_MAX);
  var people = owners_().filter(function (o) { return String(o.owner || "").trim(); }).map(function (o) { return { owner: String(o.owner), team: String(o.team || ""), tier: String(o.tier || ""), commish: String(o.is_commish) === "Y", linked: !!String(o.logins || "").trim() }; });
  return { ok: true, days: days, rows: rows, people: people, capped: capped };
}
// 15-min robot, once a day: drop rows older than USAGE_KEEP_D days (rows are appended in time order).
function usageTrim_() {
  var sh = SpreadsheetApp.getActive().getSheetByName("Usage"); if (!sh || sh.getLastRow() < 2) return 0;
  var ts = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), cut = Date.now() - USAGE_KEEP_D * 864e5, old = 0;
  while (old < ts.length && ts[old][0] && new Date(ts[old][0]).getTime() < cut) old++;
  if (old) sh.deleteRows(2, old);
  return old;
}
// Desk 💡 Ideas & feedback inbox (commish 11/11; beta crew panel removed 12/11): the last 40 Feedback rows, newest first.
function fbNotes_() {
  if (!SpreadsheetApp.getActive().getSheetByName("Feedback")) return [];
  return rows_("Feedback").filter(function (f) { return !String(f.cleared || "").trim(); }).slice(-40).reverse().map(function (f) { var o = ownerRow_(f.owner) || {};
    return { id: String(f.fb_id || ""), ts: new Date(f.ts).toISOString(), owner: String(f.owner || ""), team: String(o.team || ""), kind: String(f.kind || ""),
      mood: MOOD[f.mood] || String(f.mood || ""), where: String(f.where || ""), note: String(f.note || "") }; });
}

// ✓ Clear (commish 12/21: "Add a clear button"): takes an idea off the desk list once he's seen it. The row stays in the
// Feedback tab with the time it was cleared (column `cleared`), so nothing is lost. target = an fb_id, or "*" for all.
function fbClear_(me, b) {
  if (!SpreadsheetApp.getActive().getSheetByName("Feedback")) return { ok: true, n: 0 };
  var all = String(b.target || "") === "*", id = String(b.target || ""), now = new Date(), n = 0;
  if (!all && !id) return { ok: false, error: "Which one?" };
  ensureCol_("Feedback", "cleared"); delete MEMO_.Feedback;
  rows_("Feedback").forEach(function (f) { if (String(f.cleared || "").trim() || (!all && String(f.fb_id) !== id)) return; setCell_("Feedback", f._row, "cleared", now); n++; });
  log_(me.owner, "fb_clear", all ? "*" : id, String(n), "", "");
  return { ok: true, n: n };
}

// ---------------------------------------------------------------- chat (test Sheet only)
// Rooms: "league" (everyone signed in) · "tier:U" / "tier:L" (that tier's group; the commish sees both to moderate)
// · "dm:<a>|<b>" (two owners, normalized names sorted; only those two). Trade offers post themselves into the two
// owners' DM as cards (kind "offer", ref = offer id, event = PROPOSED/COUNTER/ACCEPTED/…); accepted trades also go
// to the tier group, approved trades to the league room. Chat rows can be soft-deleted or pinned; Reads keeps each
// owner's last-read time per room (unread dots). Reactions on messages ride the normal "react" action (ref chat:<id>).
var CHAT_HEAD = ["msg_id","ts","room","owner","kind","text","ref","event","mentions","reply_to","deleted","pinned"];
var READS_HEAD = ["owner","room","ts"], BOT = "MAFFL HQ", CHAT_KEEP = 150, CHAT_MAX = 500;
function safe_(s) { s = String(s == null ? "" : s); return /^[=+\-@]/.test(s) ? "'" + s : s; } // never let text become a Sheet formula
function roomDM_(a, b) { return "dm:" + [norm_(a), norm_(b)].sort().join("|"); }
function meOf_(o) { return { owner: o.owner, tier: String(o.tier), commish: String(o.is_commish) === "Y" || o.commish === true }; }
function canRoom_(me, room) {
  room = String(room || "");
  if (room === "league") return true;
  if (room === "desk") return !!me.commish; // 🛡️ Commish desk: the robots' to-do feed, commish only
  if (room === "tier:U" || room === "tier:L") return String(me.tier) === room.slice(5) || !!me.commish;
  if (room.indexOf("dm:") === 0) { var two = room.slice(3).split("|"); return room.length <= 140 && two.length === 2 && two[0] !== two[1] && two.indexOf(norm_(me.owner)) >= 0; } // exactly you + one other (review: no made-up group DMs)
  return false;
}
function post_(room, owner, kind, text, ref, event, mentions, replyTo, pinned) {
  var id = "M" + Utilities.getUuid().replace(/-/g, "").slice(0, 10).toUpperCase(), now = new Date();
  sheet_("Chat").appendRow(cells_([id, now, room, owner, kind, safe_(String(text || "").slice(0, CHAT_MAX)), ref || "", event || "", JSON.stringify(mentions || []), replyTo || "", "", pinned ? "Y" : ""])); // cells_: every string column is formula-guarded, not just the text
  return { id: id, ts: now };
}
function markRead_(owner, room, ts) {
  var lock = LockService.getScriptLock(), mine = lock.hasLock();
  if (!mine && !lock.tryLock(1500)) return; // chat reads run without the script lock; marking read can wait for the next poll
  try { markRead0_(owner, room, ts); } finally { if (!mine) lock.releaseLock(); }
}
function markRead0_(owner, room, ts) {
  var hit = rows_("Reads").filter(function (r) { return norm_(r.owner) === norm_(owner) && r.room === room; })[0];
  if (hit) { if (new Date(hit.ts) < ts) setCell_("Reads", hit._row, "ts", ts); }
  else sheet_("Reads").appendRow([owner, room, ts]);
}
function offerSnap_(o) {
  if (!o) return null;
  var js = function (s) { try { return JSON.parse(s || "[]"); } catch (e) { return []; } };
  return { id: o.offer_id, ts: o.ts, from: o.from_owner, to: o.to_owner, tier: o.tier, give: js(o.give), get: js(o.get), giveCredits: Number(o.give_credits) || 0,
    getCredits: Number(o.get_credits) || 0, note: o.note, status: o.status, updated: o.updated_ts, reason: o.reason, reasons: js(o.reasons) };
}
function msgOut_(r, offers) {
  var del = String(r.deleted) === "Y", m = [];
  try { m = JSON.parse(r.mentions || "[]"); } catch (e) {}
  var out = { id: r.msg_id, ts: r.ts, room: r.room, owner: r.owner, kind: r.kind, text: del ? "" : String(r.text), event: r.event, ref: r.ref,
    mentions: m, reply_to: r.reply_to, deleted: del, pinned: String(r.pinned) === "Y" };
  if (r.kind === "offer" && offers) out.offer = offerSnap_(offers[r.ref]);
  return out;
}
// One room's last messages (+ reactions, pinned) and mark it read.
function chat_(meRaw, b) {
  var me = meOf_(meRaw), room = b.to ? roomDM_(me.owner, (ownerRow_(b.to) || {}).owner || b.to) : String(b.room || "");
  if (!canRoom_(me, room)) return { ok: false, error: "That chat isn't yours to read" };
  var all = rows_("Chat").filter(function (r) { return r.room === room; }), list = all.slice(-CHAT_KEEP), offers = {};
  rows_("Offers").forEach(function (o) { offers[o.offer_id] = o; });
  var refs = {}; list.forEach(function (r) { refs["chat:" + r.msg_id] = 1; });
  var state = {}; rows_("Events").forEach(function (e) { if (e.type === "react" && refs[e.ref]) state[norm_(e.owner) + "|" + e.ref + "|" + e.value] = { on: e.meta === "on", owner: e.owner }; });
  var counts = {}, mine = {}, who = {};
  Object.keys(state).forEach(function (k) {
    var s = state[k]; if (!s.on) return; var p = k.split("|"), emo = p[p.length - 1], ref = p.slice(1, -1).join("|");
    counts[ref] = counts[ref] || {}; counts[ref][emo] = (counts[ref][emo] || 0) + 1;
    who[ref] = who[ref] || {}; (who[ref][emo] = who[ref][emo] || []).push(s.owner);
    if (p[0] === norm_(me.owner)) { mine[ref] = mine[ref] || {}; mine[ref][emo] = true; }
  });
  if (b.mark !== false && list.length) markRead_(me.owner, room, new Date(list[list.length - 1].ts));
  var pinned = all.filter(function (r) { return String(r.pinned) === "Y" && String(r.deleted) !== "Y"; }).slice(-3).map(function (r) { return msgOut_(r, offers); });
  var msgs = list.map(function (r) { return msgOut_(r, offers); });
  if (room === "desk") { var pk = {}; rows_("Perks").forEach(function (r) { pk[r.perk_id] = r; });
    msgs.forEach(function (m) { var r = m.kind === "perk" && pk[m.ref]; if (r) m.perk = { id: r.perk_id, ts: r.ts, owner: r.owner, tier: r.tier, perk: r.perk, cost: Number(r.cost) || 0, qty: Number(r.qty) || 1,
      week: Number(r.week) || null, player: r.player, pos: r.pos, swapWith: r.swap_with, note: r.note, status: r.status, reason: r.reason }; }); }
  return { ok: true, room: room, messages: msgs, pinned: pinned, counts: counts, mine: mine, who: who, more: all.length > list.length };
}
// 🏷️ Handles (commish 11/9): every owner has an @handle. Default = the registry's short name (data/MAFFL_Owner_Registry.csv
// short_name, letters/digits only: "Jon/Rick" → @JonRick); owners can pick their own in Settings (Owners column "handle").
// Unique, case-insensitive, 2–20 letters/digits/_ starting with a letter. Cached 10 min; saving one clears it.
var HANDLE_RE = /^[A-Za-z][A-Za-z0-9_]{1,19}$/, HANDLE_RESERVED = ["everyone", "all", "here", "league", "commish", "mafflhq", "upper", "lower", "admin"];
function handleClean_(s) { return String(s || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 20); }
function handles_() {
  var c = CacheService.getScriptCache(), hit = c.get("handles"); if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var short = {}; try { var r = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/data/MAFFL_Owner_Registry.csv", { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) { var rows = Utilities.parseCsv(r.getContentText()), H = rows[0], ci = H.indexOf("canonical_name"), si = H.indexOf("short_name"), ai = H.indexOf("aliases");
      rows.slice(1).forEach(function (x) { if (!x[si]) return; [x[ci]].concat(String(x[ai] || "").split("|")).forEach(function (n) { if (n) short[norm_(n)] = x[si]; }); }); } } catch (e) {}
  var out = {}, used = {}, os = owners_();
  os.forEach(function (o) { var h = handleClean_(o.handle); if (h && HANDLE_RE.test(h) && !used[h.toLowerCase()]) { out[o.owner] = h; used[h.toLowerCase()] = 1; } });
  os.forEach(function (o) { if (out[o.owner]) return; var base = handleClean_(short[norm_(o.owner)] || String(o.owner).split(/[\s\/]+/)[0]) || "Owner", h = base, k = 2;
    while (used[h.toLowerCase()]) h = base + k++; out[o.owner] = h; used[h.toLowerCase()] = 1; });
  c.put("handles", JSON.stringify(out), 600); return out;
}
function at_(owner) { var o = ownerRow_(owner); return "@" + ((o && handles_()[o.owner]) || String(owner || "").split(" ")[0]); }
function ownersFromText_(text) { // "@Handle" in a message → owners (case-insensitive)
  var by = {}, h = handles_(); Object.keys(h).forEach(function (o) { by[h[o].toLowerCase()] = o; });
  return (String(text).match(/@[A-Za-z][A-Za-z0-9_]{1,19}/g) || []).map(function (t) { return by[t.slice(1).toLowerCase()]; }).filter(Boolean);
}
function setHandle_(me, want) {
  var h = handleClean_(String(want || "").replace(/^@/, "")); if (h === "") return null;
  if (!HANDLE_RE.test(h)) return "Handles are 2–20 letters or numbers, starting with a letter";
  if (HANDLE_RESERVED.indexOf(h.toLowerCase()) >= 0) return "@" + h + " is reserved";
  var all = handles_(), mine = all[(ownerRow_(me.owner) || {}).owner];
  if (Object.keys(all).some(function (o) { return norm_(o) !== norm_(me.owner) && all[o].toLowerCase() === h.toLowerCase(); })) return "@" + h + " is taken";
  if (mine === h) return null;
  ensureCol_("Owners", "handle"); setCell_("Owners", ownerRow_(me.owner)._row, "handle", h); CacheService.getScriptCache().remove("handles"); MEMO_ = {};
  return null;
}
function chatSend_(meRaw, b) {
  var me = meOf_(meRaw), room = String(b.room || "");
  if (b.to) { var t = ownerRow_(b.to); if (!t || norm_(t.owner) === norm_(me.owner)) return { ok: false, error: "Pick someone to message" }; room = roomDM_(me.owner, t.owner); }
  if (!canRoom_(me, room)) return { ok: false, error: "You can't post there" };
  var text = String(b.text || "").replace(/\s+$/, "").replace(/^\s+/, "");
  if (!text) return { ok: false, error: "Type a message" };
  if (text.length > CHAT_MAX) return { ok: false, error: "Keep it under " + CHAT_MAX + " characters" };
  var cache = CacheService.getScriptCache(), rk = "chat_" + norm_(me.owner).replace(/[^a-z0-9]/g, "");
  if (cache.get(rk)) return { ok: false, error: "Easy, one second between messages" };
  cache.put(rk, "1", 2);
  var mentions = (b.mentions || []).concat(ownersFromText_(text)).slice(0, 12).map(function (n) { return ownerRow_(n); }).filter(function (o) { return o && canRoom_(meOf_(o), room) && norm_(o.owner) !== norm_(me.owner); })
    .map(function (o) { return o.owner; }).filter(function (o, i, a) { return a.indexOf(o) === i; }).slice(0, 8);
  var replyTo = String(b.reply_to || "").slice(0, 20); if (!/^M[A-Z0-9]+$/.test(replyTo)) replyTo = ""; // a message id or nothing (it comes back to every reader of the room)
  var m = post_(room, me.owner, "text", text, matchRef_(b.match), "", mentions, replyTo);
  markRead_(me.owner, room, m.ts);
  chatNotify_(me.owner, room, text, mentions);
  return { ok: true, id: m.id, room: room };
}
// ⚔️ Talk trash (commish 12/13): a message can carry a matchup ("mt|U|14|<team>") in its ref; the app draws it as a
// live score card that opens that game. Anything else is dropped, never an error.
function matchRef_(s) { s = String(s || ""); return /^mt\|[UL]\|\d{1,2}\|[^\n|]{1,60}$/.test(s) ? s : ""; }
// A DM to you, or an @mention of you: a 🔔 phone alert (on by default, at most one per person per chat every 5 minutes)
// and the opt-in "chat" email (Settings; at most one per person per chat every 30 minutes), so a busy thread can't
// flood a phone or an inbox. Best-effort; never blocks the send.
function chatNotify_(from, room, text, mentions) {
  try {
    var to = (mentions || []).slice(), dm = room.indexOf("dm:") === 0, pair = dm ? room.slice(3).split("|") : [];
    if (dm) owners_().forEach(function (o) { if (pair.indexOf(norm_(o.owner)) >= 0 && norm_(o.owner) !== norm_(from)) to.push(o.owner); });
    var cache = CacheService.getScriptCache(), where = room === "league" ? "league chat" : room === "tier:U" ? "the Upper tier chat" : room === "tier:L" ? "the Lower tier chat" : "";
    var subj = dm ? "MAFFL HQ: message from " + from : "MAFFL HQ: " + from + " mentioned you in " + where, subs = pushSubs_(), push = [];
    to.filter(function (n, i) { return to.indexOf(n) === i; }).forEach(function (n) {
      var o = ownerRow_(n); if (!o) return;
      var tag = (norm_(n) + "_" + room).replace(/[^a-z0-9_]/g, "").slice(0, 190);
      if ((subs[o.owner] || []).length && pushPrefs_(o).chat && !cache.get("cp_" + tag)) { cache.put("cp_" + tag, "1", 300); push.push(o.owner); }
      if (!prefs_(o).chat || !String(o.email || "").trim() || cache.get("cn_" + tag)) return;
      cache.put("cn_" + tag, "1", 1800);
      notify_([n], "chat", subj, from + ": " + String(text).slice(0, 300) + "\n\n(One email per chat every 30 minutes. Reply in the app.)", "", from, "email");
    });
    if (push.length) notify_(push, "chat", subj, from + ": " + String(text).slice(0, 160), "#chat", from, "push");
  } catch (err) {}
}
// Delete: your own message, or any (commish). Pin / unpin: commish only.
function chatMod_(meRaw, b) {
  var me = meOf_(meRaw), r = rows_("Chat").filter(function (x) { return x.msg_id === b.msg_id; })[0];
  if (!r || !canRoom_(me, r.room)) return { ok: false, error: "Message not found" };
  if (b.op === "delete") {
    if (norm_(r.owner) !== norm_(me.owner) && !me.commish) return { ok: false, error: "You can only delete your own messages" };
    if (r.kind === "offer") return { ok: false, error: "Trade cards stay in the thread" };
    setCell_("Chat", r._row, "deleted", "Y"); log_(me.owner, "chatmod", r.msg_id, "delete", "", r.room); return { ok: true };
  }
  if (b.op === "pin" || b.op === "unpin") {
    if (!me.commish) return { ok: false, error: "Commish only" };
    setCell_("Chat", r._row, "pinned", b.op === "pin" ? "Y" : ""); log_(me.owner, "chatmod", r.msg_id, b.op, "", r.room); return { ok: true };
  }
  return { ok: false, error: "delete, pin or unpin" };
}
// Your chats: league room, your tier's group (commish: both), and every DM you're in, with unread counts and @mentions.
// 📣 League board (commish 11/9): the Vault's record of everything that went out league-wide, all season. No new
// storage: it's the Chat tab's MAFFL HQ posts (week wraps, perk news, polls, trade reviews, deadline) and commish alerts
// in the league room and the tier rooms you can see. A commish alert (3 rooms) or a trade update shows once. Newest first.
function board_(meRaw) {
  var me = meOf_(meRaw), rooms = ["league", "tier:U", "tier:L"].filter(function (r) { return canRoom_(me, r); }), offers = {}, seen = {}, out = [];
  rows_("Offers").forEach(function (o) { offers[o.offer_id] = o; });
  rows_("Chat").forEach(function (r) {
    if (rooms.indexOf(r.room) < 0 || String(r.deleted) === "Y" || !(r.owner === BOT || r.kind === "announce")) return;
    var m = msgOut_(r, offers);
    if (r.kind === "offer") { var ko = "o|" + r.ref + "|" + r.event; if (seen[ko]) return; seen[ko] = 1; } // one trade update, shown once
    if (r.kind === "announce") { var k = r.owner + "|" + String(r.text); if (seen[k] && Math.abs(new Date(r.ts) - seen[k].t) < 6e5) return; seen[k] = { t: new Date(r.ts).getTime() }; }
    out.push(m);
  });
  try { need_("daily"); out = out.concat(DAILY.boardItems(["U", "L"].filter(function (t) { return canRoom_(me, "tier:" + t); }))); } catch (e) {} // 🗞️ published drops (headlines, Elite 5, waiver auctions)
  out.sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); });
  return { ok: true, posts: out.reverse().slice(0, 300) };
}
function inbox_(meRaw) {
  var me = meOf_(meRaw), reads = {}, names = {}, rooms = {}, mentions = [];
  rows_("Reads").forEach(function (r) { if (norm_(r.owner) === norm_(me.owner)) reads[r.room] = new Date(r.ts).getTime(); });
  owners_().forEach(function (o) { names[norm_(o.owner)] = o.owner; });
  (me.commish ? ["desk"] : []).concat(["league", "tier:" + me.tier], me.commish ? ["tier:" + (me.tier === "U" ? "L" : "U")] : []).forEach(function (k) { rooms[k] = { room: k, unread: 0, at: 0, mentions: 0 }; });
  rows_("Chat").forEach(function (r) {
    if (!canRoom_(me, r.room)) return;
    var x = rooms[r.room] = rooms[r.room] || { room: r.room, unread: 0, at: 0, mentions: 0 }, t = new Date(r.ts).getTime(), mineMsg = norm_(r.owner) === norm_(me.owner);
    if (String(r.deleted) !== "Y") x.last = { owner: r.owner, kind: r.kind, event: r.event, text: String(r.text).slice(0, 90), ts: r.ts };
    x.at = t;
    var isNew = !mineMsg && t > (reads[r.room] || 0) && String(r.deleted) !== "Y";
    if (isNew) x.unread++;
    var m = []; try { m = JSON.parse(r.mentions || "[]"); } catch (e) {}
    if (m.some(function (n) { return norm_(n) === norm_(me.owner); }) && String(r.deleted) !== "Y") {
      if (isNew) x.mentions++;
      mentions.push({ id: r.msg_id, room: r.room, owner: r.owner, text: String(r.text).slice(0, 140), ts: r.ts, unread: isNew });
    }
  });
  var list = Object.keys(rooms).map(function (k) {
    var x = rooms[k]; if (k.indexOf("dm:") === 0) { var other = k.slice(3).split("|").filter(function (n) { return n !== norm_(me.owner); })[0]; x.with = names[other] || other; }
    return x;
  }).sort(function (a, b) { var fixed = function (x) { return x.room === "desk" ? -1 : x.room === "league" ? 0 : x.room.indexOf("tier:") === 0 ? 1 : 2; }; return fixed(a) - fixed(b) || b.at - a.at; });
  var unread = list.reduce(function (n, x) { return n + x.unread; }, 0);
  return { rooms: list, unread: unread, mentions: mentions.slice(-30).reverse(), mentionsUnread: mentions.filter(function (m) { return m.unread; }).length };
}

