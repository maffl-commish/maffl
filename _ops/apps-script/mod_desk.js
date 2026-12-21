/**
 * MAFFL HQ App backend PART: the commish desk (to-do, actions, polls, commish alerts, robot posts, credit awards) and the 15-minute tick robot + its jobs.
 * Not standalone: logic.js (the core) evaluates this file inside its own scope (see parts_ in logic.js), so it uses the
 * core's helpers by plain name and its functions are callable from every other part. Bump VERSION in logic.js when you
 * change this file. Keep it under ~90 KB.
 */
// ---------------------------------------------------------------- 🛡️ Commish desk (APP_DESIGN §10d)
// One chat room only the commish sees. Every robot and every owner action that needs him posts a card here
// (kind perk | offer | access | lock | alert | robot | note). desk_ returns the live to-do list on top of it;
// deskAct_ does the jobs that used to need the Sheet menu (unlock; issuing passphrases until 12/17) and ticks off ESPN steps.
function deskPost_(kind, text, ref, event) { try { post_("desk", BOT, kind, text, ref, event, [], ""); } catch (e) {} if (kind === "alert") alertMail_(text); }
// Review F3: an alert only on the desk is seen whenever the commish next opens the app. Email it too: at most 5 per
// 6 hours, and never when the day's mail quota is nearly gone (owner emails need it more).
function alertMail_(text) {
  try { var c = CacheService.getScriptCache(), n = Number(c.get("alertmail") || 0); if (n >= 5 || mailLeft_() < 10) return;
    c.put("alertmail", String(n + 1), 21600);
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "MAFFL HQ ⚠️ " + String(text || "").slice(0, 70), String(text || "") + "\n\nOpen the desk: " + APP_URL + "#desk" + (n === 4 ? "\n\n(That's 5 alert emails in 6 hours: the rest wait on the desk.)" : "")); } catch (e) {}
}
// Review F4: what's left of the 100-a-day email quota (Google's own count). Unknown = assume plenty.
function mailLeft_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return 100; } }
function setPhrase_(o) {
  var others = owners_().filter(function (x) { return x.pin_hash && x._row !== o._row; }), pin, tries = 0;
  do { pin = newPhrase_(); tries++; } while (tries < 50 && others.some(function (x) { return pinOk_(x, pin); }));
  var salt = Utilities.getUuid();
  setCell_("Owners", o._row, "salt", salt); o.salt = salt; // callers may hand out a token for the new salt
  setCell_("Owners", o._row, "pin_hash", hash_(salt, pin));
  setCell_("Owners", o._row, "failed_tries", 0);
  setCell_("Owners", o._row, "locked", ""); CacheService.getScriptCache().remove("of:" + norm_(o.owner));
  sheet_("Events").appendRow([new Date(), "commish", "pin_set", o.owner, "", "", ""]);
  return pin;
}
function openRequests_() { // Requests tab: ts, owner, note, status, done_ts (by position; header names vary)
  var sh = sheet_("Requests"), v = sh.getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) if (v[i][1] && String(v[i][3]).toUpperCase() === "OPEN") out.push({ row: i + 1, ts: v[i][0], owner: v[i][1], note: v[i][2] });
  return out;
}
function closeRequests_(owner) {
  var sh = sheet_("Requests"); openRequests_().forEach(function (r) { if (norm_(r.owner) === norm_(owner)) sh.getRange(r.row, 4, 1, 2).setValues([["DONE", new Date()]]); });
}
// 👻 Ghost score steps (commish 11/8, the job the Pulse robot used to flag): every final week where ESPN's Ghost score isn't the par yet.
function ghostSteps_(done, when) {
  var out = [];
  try { need_("daily"); var sn = DAILY.snapshot(), c2 = function (x) { return Math.round((Number(x) || 0) * 100); }; Object.keys(sn.tiers || {}).forEach(function (t) { var s = sn.tiers[t];
    (s.ghost || []).forEach(function (g) { var id = "ghost:" + t + ":" + g.wk + "@" + c2(g.par); if (c2(g.espn) === c2(g.par) || done[id]) return; // par in the id: a stat correction that moves the par brings the step back, even after ✓ Done (commish 11/8: past weeks get re-set regularly)
      out.push({ id: id, owner: "", tier: t, perk: "ghost", qty: 1, week: g.wk, player: "", pos: "", swapWith: "", approved: sn.at, when: when[id] || "",
        par: g.par, espnPts: g.espn, vs: ((s.teams || {})[g.vs] || {}).team || "", vsPts: g.vsPts }); }); }); } catch (e) {}
  return out;
}
// 🏁 Postseason jobs (commish 12/5: dated ESPN jobs come to To do on their day). Each Tuesday after the week before goes
// final: set that week's playoff matchups (🏁 Postseason → Playoffs → Set Week N); Week 15 also resets FAAB to $100.
// Shown under 📅 Scheduled until the day; ✓ Done (or 📅 another day) like any ESPN step.
var POST_STEPS_ = [["postsched", 15, "2026-12-15"], ["postfaab", 15, "2026-12-15"], ["postsched", 16, "2026-12-22"], ["postsched", 17, "2026-12-29"]];
function postSteps_(done, when) {
  return POST_STEPS_.filter(function (x) { return !done["post:" + x[0] + ":" + x[1]]; }).map(function (x) { var id = "post:" + x[0] + ":" + x[1];
    return { id: id, owner: "", tier: "U", perk: x[0], qty: 1, week: x[1], player: "", pos: "", swapWith: "", approved: "", when: when[id] || x[2] }; });
}
// ✋ Hand-entered ESPN steps (commish 12/10, pre-REEL): perks bought on the Google Form, not in the app. Same shape as an approved
// app perk, so the desk draws them the same way (📅 Change · ✓ Done). Never touches Perks or the credit ledger (the spend is
// already a hand row in Credit_Log.csv). ✖️2 Double Bonus: from readFrom on, the desk reads the player's points from ESPN
// (dpbRead_, mod_espn.js); once his game is final the step comes to To do with 🤖 Send +x to ESPN (dpbWrite_), like the Ghost.
var HAND_STEPS_ = [
  { id: "hand:double:2026w14:joe-reilly", owner: "Joe Reilly", tier: "U", perk: "double", week: 14, player: "Jordan Love", pos: "QB", approved: "2026-12-11T01:15:00Z",
    readFrom: "2026-12-13T18:00:00Z", when: "2026-12-14", whenFinal: "2026-12-13", // Love plays SNF (Sun Dec 13); final ≈ 11:30 PM ET
    cost: 10, affects: ["Dan Reilly"], news: true } // news: post the 💳 perk news once, like an app approval (commish 12/11)
];
// 💳 Perk news for hand-entered spends (commish 12/11: "do what would've been done"): a Google Form spend never goes through
// perkAct_, so it never posted. Each HAND_STEPS_ entry with news: true gets the same League chat post as an approved app perk
// (perkNews_), once: the post's ref is the step id, so an existing League chat row with that ref (even deleted) means done.
// Runs after the test-data reset in the same tick, so the reset can't wipe it. Form spends are real credits (no 🧪 line).
function handNews_() {
  var posted = {}; rows_("Chat").forEach(function (m) { if (m.room === "league" && m.event === "APPROVED") posted[m.ref] = 1; });
  var n = 0;
  HAND_STEPS_.forEach(function (x) { if (!x.news || posted[x.id]) return;
    perkNews_({ perk_id: x.id, owner: x.owner, perk: x.perk, cost: x.cost != null ? x.cost : (PERKS[x.perk] || {}).cost, qty: 1, week: x.week, player: x.player, pos: x.pos,
      swap_with: "", affects: JSON.stringify(x.affects || []) }, true); n++; });
  return n;
}
function handSteps_(done, when) {
  return HAND_STEPS_.filter(function (x) { return !done[x.id]; }).map(function (x) {
    var r = null; if (x.perk === "double" && Date.now() >= Date.parse(x.readFrom)) { try { r = dpbRead_(x); } catch (e) { r = { ok: false, error: "ESPN read failed" }; } }
    var dpb = { read: !!r, ok: !!(r && r.ok), pts: r && r.ok ? r.pts : null, started: !!(r && r.started), onRoster: !!(r && r.onRoster), final: !!(r && r.final), kickKnown: !!(r && r.kickKnown), kick: r && r.kick || null, adj: r && r.ok ? r.adj : null, error: r && !r.ok ? r.error : "" };
    return { id: x.id, owner: x.owner, tier: x.tier, perk: x.perk, qty: 1, week: x.week, player: x.player, pos: x.pos, swapWith: "", approved: x.approved,
      when: when[x.id] || (dpb.final && x.whenFinal ? x.whenFinal : x.when), hand: true, dpb: dpb }; });
}
function desk_(me) {
  var lite = REEL_MODE === "desk"; // desk-only mode (11/24): no trades, beta or seed panels, so skip reading them (faster open)
  var done = {}, doneAt = {}, when = {}; rows_("Events").forEach(function (e) { if (e.type === "espn_done") { done[e.ref] = e.meta || "Y"; doneAt[e.ref] = e.ts; } if (e.type === "espn_when") when[e.ref] = String(e.value).replace(/^when:/, ""); });
  var espn = rows_("Perks").filter(function (r) { return r.status === "APPROVED" && r.perk !== "insurance" && !done[r.perk_id] && !isSeedRow_(r); }).map(function (r) {
    return { id: r.perk_id, owner: r.owner, tier: r.tier, perk: r.perk, qty: Number(r.qty) || 1, week: Number(r.week) || null, player: r.player, pos: r.pos, swapWith: r.swap_with, approved: r.updated_ts, when: when[r.perk_id] || "" };
  });
  ghostSteps_(done, when).forEach(function (g) { espn.push(g); });
  postSteps_(done, when).forEach(function (g) { espn.push(g); });
  handSteps_(done, when).forEach(function (g) { espn.push(g); });
  var owners = owners_(), last = {};
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_SYNC") || "{}"); } catch (e) {}
  return { ok: true, version: VERSION,
    access: !PASSPHRASES ? [] : openRequests_().map(function (r) { var o = ownerRow_(r.owner) || {}; return { owner: r.owner, team: o.team, ts: r.ts, note: String(r.note || ""), hasPin: !!o.pin_hash }; }),
    locked: owners.filter(function (o) { return String(o.locked) === "Y"; }).map(function (o) { return o.owner; }),
    // 🔐 12/17 (passphrases retired): noPin = no linked email and no email on file, so they need an 📨 Invite (or a claim
    // you approve); onFile = not linked yet, but signing in with the email on file links them at once.
    noPin: owners.filter(function (o) { return !String(o.logins || "").trim() && !String(o.email || "").trim() && !/ghost/i.test(String(o.team || "") + String(o.owner || "")); }).map(function (o) { return o.owner; }),
    onFile: owners.filter(function (o) { return !String(o.logins || "").trim() && String(o.email || "").trim() && !/ghost/i.test(String(o.team || "") + String(o.owner || "")); }).map(function (o) { return o.owner; }),
    post: POST_STEPS_.map(function (x) { var id = "post:" + x[0] + ":" + x[1]; return { id: id, perk: x[0], week: x[1], when: when[id] || x[2], done: !!done[id], at: doneAt[id] || "" }; }), // 🗓️ Season card checklist (commish 12/15)
    espn: espn, sync: { mode: syncMode_(), last: last }, tick: tickInfo_(), daily: (function () { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_DAILY") || "{}"); } catch (e) { return {}; } })(),
    mailLeft: mailLeft_(), // review F4
    moved: lite ? [] : rows_("Events").filter(function (e) { return e.type === "espn_moved"; }).map(function (e) { return e.ref; }), trades: lite ? [] : tradeAudit_(), fb: lite ? [] : fbNotes_(), awards: awardsPending_(), offers: lite ? {} : offerCounts_(), contacts: deskContacts_(owners), mode: REEL_MODE, season: season_(), seasonAt: prop_("SEASON_AT") || "", off: offState_(), pulse: pulsePick_(), signin: signDeskInfo_(owners) };
}
// Desk dashboard counts (commish 11/9): every offer in the league, not just the commish's own. Numbers only (offers stay private).
function offerCounts_() {
  var wk = Date.now() - 7 * 864e5, c = { open: 0, review: 0, approved7: 0 };
  (sheetGet_("Offers") ? rows_("Offers") : []).forEach(function (o) { if (o.status === "PROPOSED") c.open++; else if (o.status === "ACCEPTED") c.review++;
    else if (o.status === "APPROVED" && new Date(o.updated_ts).getTime() > wk) c.approved7++; });
  return c;
}
// 👋 Welcome tour reset (commish 11/7): a new stamp in the Owners "tour" column; summary hands it to that owner's app,
// which clears its "seen" marks once per new stamp and replays the tour. "T" prefix keeps the Sheet from making it a date.
function tourStamp_(o) { ensureCol_("Owners", "tour"); setCell_("Owners", o._row, "tour", "T" + Date.now()); }
// One daily run at a time (the button and the 5 AM / 5 PM tick can overlap).
function dailyOnce_(why) {
  var c = CacheService.getScriptCache(); if (c.get("daily_running")) return { ok: false, error: "The daily run is already going. Give it a few minutes." };
  c.put("daily_running", "1", 360);
  try { need_("daily");
    try { var ds = dailyStart_(), slot = DAILY.slot(); setProp_("DAILY_START", JSON.stringify({ slot: slot, at: new Date().toISOString(), n: ds.slot === slot ? (ds.n || 0) + 1 : 1, why: why })); } catch (e) {}
    return DAILY.run(why); } finally { c.remove("daily_running"); }
}
// 🛑 Daily-run guard (audit 12/12). A run Google stops at its 6-minute limit never writes LAST_DAILY, so every tick
// would start it again and use up the day's 90 minutes of robot time (then every trigger stops). The tick gives a slot
// two tries; after that it waits for the next slot (or ▶️ Run daily now on the desk) and emails the commish once.
function dailyStart_() { try { return JSON.parse(prop_("DAILY_START") || "{}"); } catch (e) { return {}; } }
function dailyStuck_() {
  var s = dailyStart_(), slot = DAILY.slot(), last = {}; if (!slot || s.slot !== slot || (s.n || 0) < 2) return false;
  try { last = JSON.parse(prop_("LAST_DAILY") || "{}"); } catch (e) {}
  return last.slot !== slot && Date.now() - new Date(s.at).getTime() > 8 * 6e4;
}
function dailyStuckWarn_() {
  var slot = DAILY.slot();
  if (prop_("DAILY_STUCK") !== slot) { setProp_("DAILY_STUCK", slot); deskPost_("alert", "Daily run stopped twice before it finished (" + slot + "), so it won't retry until the next run. Use ▶️ Run daily now on the desk, and check Apps Script → Executions for the reason.", "", "DAILY"); }
  return { ok: false, error: "stuck", slot: slot };
}
// 🧾 Trade audit (commish 11/9): every step of every offer, straight from the append-only Events tab (offer = owner moves:
// PROPOSED / ACCEPTED / DECLINED / WITHDRAWN, meta "counter T…" when a counter declined it; commish = APPROVED / NEGATED, meta = reason),
// joined to the Offers row for who / what. Newest 300. The desk log shows them under 🤝 Trades.
function tradeAudit_() {
  var offs = {}; rows_("Offers").forEach(function (o) { offs[o.offer_id] = o; });
  var js = function (x) { try { return JSON.parse(x || "[]"); } catch (e) { return []; } };
  return rows_("Events").filter(function (e) { return (e.type === "offer" || e.type === "commish") && offs[e.ref]; }).slice(-300).map(function (e) { var o = offs[e.ref];
    return { ts: e.ts, by: e.owner, id: e.ref, st: String(e.value), meta: String(e.meta || ""), from: o.from_owner, to: o.to_owner, tier: o.tier,
      give: js(o.give), get: js(o.get), gc: Number(o.give_credits) || 0, tc: Number(o.get_credits) || 0, now: o.status }; });
}
function tickInfo_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_TICK") || "{}"); } catch (e) { return {}; } }
// 📇 Owner contacts (commish 12/12): the commish enters or pastes owners' phone numbers (and emails) from the desk. They live only in
// the Owners tab of the backend Sheet, never in the repo or on a public page; signed-in owners see them for trade texts (contacts_).
// The owner's own "texts" opt-in (Settings) starts off and only the owner changes it: the desk never touches it or notify.
function deskContacts_(owners) {
  return (owners || owners_()).filter(function (o) { return !/ghost/i.test(String(o.team || "") + String(o.owner || "")); }).map(function (o) {
    return { owner: o.owner, team: o.team, phone: String(o.phone || "").replace(/\D/g, ""), email: String(o.email || "").trim(), texts: String(o.texts || "") === "Y" }; });
}
function deskContactsSave_(me, b) {
  var rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) return { ok: false, error: "No numbers to save" };
  if (rows.length > 40) return { ok: false, error: "40 owners at most per save" };
  var plan = [], bad = [];
  rows.forEach(function (r) {
    var o = ownerRow_(r && r.owner); if (!o || /ghost/i.test(String(o.team || "") + String(o.owner || ""))) { bad.push(String((r && r.owner) || "?") + ": unknown owner"); return; }
    var x = { o: o };
    if (r.phone != null) { var d = String(r.phone).replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1);
      if (d && d.length !== 10) { bad.push(o.owner + ": phone needs 10 digits"); return; } x.phone = d; }
    if (r.email != null) { var list = String(r.email).trim().split(/[,;\s]+/).filter(String);
      if (list.length > 2 || list.some(function (e) { return !/^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(e); })) { bad.push(o.owner + ": email doesn't look right"); return; }
      x.email = list.join(", "); }
    if (x.phone == null && x.email == null) { bad.push(o.owner + ": nothing to save"); return; }
    plan.push(x); });
  if (bad.length) return { ok: false, error: bad.slice(0, 5).join(" · "), bad: bad }; // all or nothing: fix the list, save again
  ["email", "phone", "texts"].forEach(function (h) { ensureCol_("Owners", h); });
  var np = 0, ne = 0;
  plan.forEach(function (x) { var o = ownerRow_(x.o.owner);
    if (x.phone != null) { setCell_("Owners", o._row, "phone", x.phone ? "'" + x.phone : ""); np++; if (!x.phone) setCell_("Owners", o._row, "texts", ""); } // keep it text in the Sheet; no number = texts off
    if (x.email != null) { setCell_("Owners", o._row, "email", x.email); ne++; } });
  MEMO_ = {}; log_(me.owner, "contacts", "desk", "saved", "", plan.length + " owners"); // counts only: no contact data in Events
  deskPost_("note", "📇 Contacts saved for " + plan.length + " owner" + (plan.length === 1 ? "" : "s") + (np ? " · " + np + " phone" + (np === 1 ? "" : "s") : "") + (ne ? " · " + ne + " email" + (ne === 1 ? "" : "s") : "") + ". Texts stay off until each owner turns them on.", "", "CONTACTS");
  return { ok: true, n: plan.length, phones: np, emails: ne, contacts: deskContacts_() };
}
function deskAct_(me, b) {
  if (b.op === "claimok" || b.op === "claimno" || b.op === "invite" || b.op === "unlink") return signDesk_(me, b); // 🔐 mod_signin
  if (b.op === "fbclear") return fbClear_(me, b); // ✓ clear an idea from the desk list (12/21)
  if (b.op === "contacts") return deskContactsSave_(me, b); // 📇 commish enters or imports owner phone numbers (12/12)
  if (b.op === "pulsepick") return pulsePickAct_(me, b);
  if (b.op === "pulsekeep") { var pp = pulsePick_(); if (!pp || Number(b.week) !== Number(pp.week)) return { ok: false, error: "That week's headlines are gone. Refresh." };
    pp.status = "kept"; pp.picked = new Date().toISOString(); DAILY.put("pulse_pick", pp); log_(me.owner, "pulse_pick", "W" + pp.week, "keep", "", ""); deskPost_("note", "📰 Week " + pp.week + ": you kept headline " + (pp.live + 1) + ".", "", "PULSEKEEP"); return { ok: true }; }
  if (b.op === "pushtest") return pushSend_([me.owner], { title: "🔔 Test push", body: "It works. Your icon shows " + (Number(b.badge) || 0) + ".", badge: b.badge, hash: "#desk", tag: "test" });
  if ((b.op === "oldpins" || b.op === "issue") && !PASSPHRASES) return { ok: false, error: "Passphrases are retired. Use 📨 Invite to get someone in." }; // 🔐 12/17
  if (b.op === "oldpins") { // 🔐 old two-word passphrases on/off (audit 12/12: go-live step, after every owner has a new one)
    var op = b.on === true || b.on === "true" ? "on" : "off"; setProp_("OLD_PASSPHRASES", op); log_(me.owner, "oldpins", op, op, "", "");
    deskPost_("note", op === "off" ? "🔐 Old passphrases are off. Only passphrases issued from the desk work now; signed-in phones stay signed in." : "🔓 Old passphrases work again.", "", "PINS");
    return { ok: true, legacyPins: legacyOn_() }; }
  if (b.op === "season") { // 🗓️ In season / Off-season (commish 12/12: only when he flips it)
    var sv = String(b.season || ""); if (sv !== "in" && sv !== "off") return { ok: false, error: "Pick In season or Off-season" };
    if (season_() === sv) return { ok: true, season: sv, same: true };
    setProp_("SEASON", sv); setProp_("SEASON_AT", new Date().toISOString()); log_(me.owner, "season", sv, sv, "", "");
    deskPost_("note", sv === "off" ? "🗓️ MAFFL HQ is in Off-season mode. Owners see the Next season screen and the off-season feed; the daily run stops week wraps, roster moves and waiver posts." : "🗓️ MAFFL HQ is back In season. Week results, roster moves and waiver posts start again with the next daily run.", "", "SEASON");
    return { ok: true, season: sv }; }
  if (b.op === "seasonclose" || b.op === "bookscheck") { // 🏁 Season close / 📒 Books check (audit 12/16): the robot does the writing
    // (season-close.yml / books-check.yml) and posts its result to the desk through desk-notify.yml; the backend never writes gold.
    var yr = Math.round(Number(b.season)), md = b.op === "bookscheck" ? "books" : String(b.mode || "");
    if (!(yr >= 2026 && yr <= 2100)) return { ok: false, error: "Pick a season" };
    if (b.op === "seasonclose" && md !== "preview" && md !== "write") return { ok: false, error: "Pick Preview or Do it" };
    var c3 = CacheService.getScriptCache(), ck = "sclose_" + md; if (c3.get(ck)) return { ok: false, error: "That's already running. The result posts here when it's done." };
    var dr = b.op === "bookscheck" ? pushDispatch_("books-check", { season: yr }) : pushDispatch_("season-close", { season: yr, mode: md });
    if (!dr.ok) return dr;
    c3.put(ck, "1", 120); log_(me.owner, b.op, String(yr), md, "", "");
    return { ok: true, season: yr, mode: md }; }
  if (b.op === "showdown") { // ⚔️ who won a Showdown series: U = the Upper team that stays up (9 v 10), L = the Lower team that goes up (3 v 4)
    var st = offState_(), tr = String(b.tier || ""), w = String(b.winner || "").trim(); if (tr !== "U" && tr !== "L") return { ok: false, error: "Pick Upper or Lower" };
    if (st.align) return { ok: false, error: "The 2027 divisions are already posted. Take them down first to change a Showdown." };
    if (w) st.showdown[tr] = w; else delete st.showdown[tr];
    setProp_("OFFSEASON", JSON.stringify(st)); log_(me.owner, "showdown", tr, w || "(cleared)", "", "");
    return { ok: true, off: st }; }
  if (/^(alignfreeze|swapact|schedpost|schedclear|espn27|espn27sched)$/.test(String(b.op))) return offDesk_(me, b); // mod_offseason.js
  if (b.op === "alignpost" || b.op === "alignclear") { // 🛡️ post (or take down) the provisional 2027 Upper divisions
    var s2 = offState_();
    if (s2.align && s2.align.final) return { ok: false, error: "The 2027 divisions are frozen. Undo the freeze first." };
    if (b.op === "alignclear") { s2.align = null; setProp_("OFFSEASON", JSON.stringify(s2)); log_(me.owner, "align", "clear", "", "", ""); deskPost_("note", "🛡️ Provisional 2027 divisions taken down.", "", "ALIGN"); return { ok: true, off: s2 }; }
    var dv = b.divs || {}, seen = {}, bad = "";
    ["A", "B", "C", "D"].forEach(function (k) { var a = dv[k]; if (!a || a.length !== 3) bad = "Each division needs 3 teams"; else a.forEach(function (o) { o = String(o || "").trim(); if (!o || seen[o.toLowerCase()]) bad = "Each owner once, in one division"; seen[o.toLowerCase()] = 1; }); });
    if (Object.keys(dv).length !== 4) bad = bad || "Divisions A to D";
    if (bad) return { ok: false, error: bad };
    s2.align = { divs: { A: dv.A.map(String), B: dv.B.map(String), C: dv.C.map(String), D: dv.D.map(String) }, at: new Date().toISOString(), by: me.owner };
    setProp_("OFFSEASON", JSON.stringify(s2)); log_(me.owner, "align", "post", JSON.stringify(s2.align.divs), "", "");
    deskPost_("note", "🛡️ Provisional 2027 divisions posted. Owners see theirs on Match → Next season. The Division Swap window is open until the freeze on Sun Aug 22.", "", "ALIGN");
    return { ok: true, off: s2 }; }
  if (b.op === "tick") return REEL_MODE === "desk" ? deskTick_() : tickRun_(); // "Run the robot now" button (doPost already holds the lock)
  if (b.op === "daily") return dailyOnce_("button"); // "Run daily now" (doPost runs this one outside the lock)
  if (b.op === "award" || b.op === "awardall") return awardAct_(b);
  if (b.op === "poll" || b.op === "pollclose") return poll_(me, b);
  if (b.op === "announce") return announce_(me, b);
  if (b.op === "espnwhen") { // 📅 the day the commish plans to do an ESPN step (commish 11/8); "when:" keeps the Sheet from turning it into a date
    if (!b.perk_id || !/^\d{4}-\d{2}-\d{2}$/.test(String(b.when || ""))) return { ok: false, error: "Pick a date" };
    log_(me.owner, "espn_when", b.perk_id, "when:" + b.when, "", ""); return { ok: true }; }
  if (b.op === "ghostwrite") return ghostWrite_(me, String(b.perk_id || "")); // 👻 Send to ESPN (APP_DESIGN §10b)
  if (b.op === "dpbwrite") return dpbWrite_(me, String(b.perk_id || ""), b.sure === true || b.sure === "1"); // ✖️2 Send +x to ESPN (commish 12/10)
  if (b.op === "sched") return sched_(me, b); // 🗓️ Schedule: a league's weeks from ESPN (APP_DESIGN §10h)
  if (b.op === "schedsave") return schedSave_(me, b); // 🗓️ one week's pairings → ESPN, read back
  if (b.op === "fixdo" && b.act === "tradeover") return fixTradeOver_(me, b); // 🛠️ past-deadline trade as LM drops + adds (rare; reason required)
  if (b.op === "fixdo") return fixDo_(me, b); // 🛠️ one LM roster move (lineup / add / drop) → ESPN, read back
  if (b.op === "faab") return faabSet_(me, b); // 💰 reset everyone / +$N to a team → ESPN, read back
  if (b.op === "planwrite") return planWrite_(me, b); // 🏁 one postseason week → ESPN (server recomputes the plan)
  if (b.op === "espn") { if (!b.perk_id) return { ok: false, error: "Which perk?" }; log_(me.owner, "espn_done", b.perk_id, "Y", "", "Y"); return { ok: true }; }
  if (b.op === "tour" && b.target === "*") { var n = 0; owners_().forEach(function (x) { if (!/ghost/i.test(String(x.team || "") + String(x.owner || ""))) { tourStamp_(x); n++; } });
    deskPost_("note", "👋 Welcome tour reset for everyone (" + n + " owners; replays on their next open).", "", "TOUR"); return { ok: true, n: n }; }
  var o = ownerRow_(b.target); if (!o) return { ok: false, error: "Unknown owner" };
  if (b.op === "issue") {
    var pin = setPhrase_(o); closeRequests_(o.owner);
    deskPost_("note", "New passphrase issued to " + o.owner + ".", o.owner, "ISSUED");
    var c = contacts_().filter(function (x) { return norm_(x.owner) === norm_(o.owner); })[0] || {};
    var out = { ok: true, owner: o.owner, team: o.team, pin: pin, phone: c.phone || "", email: c.email || "" }; // shown once, to the commish only
    if (norm_(o.owner) === norm_(me.owner)) { out.token = token_(o); out.self = true; } // your own: keep this phone signed in
    return out;
  }
  if (b.op === "unlock") { setCell_("Owners", o._row, "failed_tries", 0); setCell_("Owners", o._row, "locked", ""); CacheService.getScriptCache().remove("of:" + norm_(o.owner)); deskPost_("note", o.owner + " unlocked.", o.owner, "UNLOCKED"); return { ok: true }; }
  if (b.op === "dismiss") { closeRequests_(o.owner); return { ok: true }; }
  if (b.op === "tour") { tourStamp_(o); deskPost_("note", "👋 Welcome tour reset for " + o.owner + " (replays on their next open).", o.owner, "TOUR"); return { ok: true }; }
  return { ok: false, error: "issue, unlock, dismiss, tour or espn" };
}
// 📊 Polls (commish 11/7): the commish posts a poll from the desk (question, 2–6 options, league or one tier, closes in N days).
// It lands in the Polls tab (summary → every owner's reel) and the bot announces it in the matching chat room.
// Owners see results only after voting (app side). op "pollclose" sets active = N.
function poll_(me, b) {
  ensureCol_("Polls", "tier");
  if (b.op === "pollclose") { var hit = rows_("Polls").filter(function (x) { return String(x.poll_id) === String(b.target); })[0]; if (!hit) return { ok: false, error: "No such poll" };
    setCell_("Polls", hit._row, "active", "N");
    var t = summary_("", "").tallies[hit.poll_id] || {}, n = 0; Object.keys(t).forEach(function (k) { n += t[k]; }); // results go to the same room the poll was announced in
    post_(hit.tier ? "tier:" + hit.tier : "league", BOT, "text", "📊 Poll closed: " + hit.question + "\n" + Object.keys(t).sort(function (x, y) { return t[y] - t[x]; }).map(function (k) { return k + " · " + Math.round(100 * t[k] / n) + "% (" + t[k] + ")"; }).join("\n") + (n ? "" : "No votes."), "", "", [], "");
    return { ok: true }; }
  var q = String(b.question || "").trim().slice(0, 140), opts = (b.options || []).map(function (o) { return String(o).replace(/\|/g, "/").trim().slice(0, 60); }).filter(String).slice(0, 6);
  if (!q || opts.length < 2) return { ok: false, error: "A question and at least 2 options" };
  var tier = b.tier === "U" || b.tier === "L" ? b.tier : "", days = Math.max(1, Math.min(14, Number(b.days) || 7)), id = "P" + Date.now().toString(36).toUpperCase();
  var vals = { poll_id: id, week: Number(b.week) || "", question: safe_(q), "options (separate with |)": safe_(opts.join("|")), "closes (ISO)": new Date(Date.now() + days * 864e5).toISOString(), active: "Y", tier: tier };
  var sh = sheet_("Polls"), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(function (h) { return vals[h] != null ? vals[h] : ""; }));
  post_(tier ? "tier:" + tier : "league", BOT, "poll", "📊 New poll: " + q + "\nVote right here or on Home. Results show once you've voted.", id, "", [], ""); // kind "poll" + id: the app draws the vote buttons in chat
  return { ok: true, id: id };
}
// 📣 Commish alert (commish 11/7): one announcement, posted by the commish into every group chat (league + both tiers)
// as kind "announce" and pinned there, so it sits on top of each room until he unpins it.
function announce_(me, b) {
  var text = String(b.text || "").trim().slice(0, CHAT_MAX); if (!text) return { ok: false, error: "Write the alert first" };
  var rooms = ["league", "tier:U", "tier:L"];
  rooms.forEach(function (room) { post_(room, me.owner, "announce", text, "", "ALERT", [], "", true); }); // pinned in the same write (review: pinning "the last row" could pin someone else's message)
  deskPost_("note", "📣 Commish alert sent to " + rooms.length + " group chats: " + text.slice(0, 80), "", "ANNOUNCE");
  var left = mailLeft_(), out = { ok: true, n: rooms.length, mailLeft: left };
  var everyone = owners_().map(function (o) { return o.owner; });
  if (left < 35) { out.emailed = false; deskPost_("note", "📣 The alert is in every chat and on phones, but NOT emailed: only " + left + " of today's 100 emails are left (Google's limit). It resets 24 h after the first send.", "", "MAILQUOTA");
    notify_(everyone, "announce", "MAFFL HQ: 📣 Commish alert", text, "#chat", me.owner, "push"); }
  else notify_(everyone, "announce", "MAFFL HQ: 📣 Commish alert", text, "#chat", me.owner); // phone alert on by default, email only if turned on (Settings)
  return out;
}
// Robots (GitHub Actions, Claude scheduled tasks) post to the desk with the shared key in Script property DESK_KEY.
// No key set = closed. Body: { action:"botpost", key, title, text, link, status: ok|fail|info }
function botPost_(b) {
  var key = PropertiesService.getScriptProperties().getProperty("DESK_KEY");
  if (!key || String(b.key || "") !== key) return { ok: false, error: "bad key" };
  var title = String(b.title || "Robot").slice(0, 80), text = String(b.text || "").slice(0, 400), link = String(b.link || "");
  if (link && !/^https:\/\//.test(link)) link = "";
  post_("desk", BOT, "robot", (title + (text ? "\n" + text : "")).slice(0, CHAT_MAX), link.slice(0, 300), String(b.status || "info").slice(0, 8).toUpperCase());
  if (/^fail/i.test(String(b.status || ""))) alertMail_("🤖 " + title + (text ? ": " + text : "") + (link ? "\n" + link : "")); // audit 12/12: a failed robot emails the commish
  return { ok: true };
}

// Credit awards (Awards tab, made by the daily run): Approve → APPROVED + sync mode → ledger push; Deny → DENIED.
function awardsPending_() { // PENDING = ready to issue (after Wk 17); EARNED = shown, nothing to do yet
  var sh = SpreadsheetApp.getActive().getSheetByName("Awards"); if (!sh) return [];
  return rows_("Awards").filter(function (a) { return a.status === "PENDING" || a.status === "EARNED"; }).map(function (a) {
    return { id: a.award_id, tier: a.tier, owner: a.owner, team: a.team, award: a.award, credits: Number(a.credits) || 0, week: a.week, detail: a.detail, status: a.status }; });
}
function awardAct_(b) {
  var list = rows_("Awards").filter(function (a) { return a.status === "PENDING" && (b.op === "awardall" || a.award_id === b.target); });
  if (!list.length) return { ok: false, error: "Nothing waiting" };
  var ok = b.decision !== "deny", mode = syncMode_();
  list.forEach(function (a) { if (ok) setCell_("Awards", a._row, "sync", mode); // review F1: before the status
    setCell_("Awards", a._row, "status", ok ? "APPROVED" : "DENIED"); setCell_("Awards", a._row, "updated_ts", new Date()); if (b.reason) setCell_("Awards", a._row, "reason", String(b.reason).slice(0, 200)); });
  deskPost_("note", (ok ? "🏅 Approved " : "Denied ") + list.length + " credit award" + (list.length === 1 ? "" : "s") + (list.length === 1 ? ": " + list[0].team + " +" + list[0].credits + " (" + list[0].award + ")" : "") + ".", "", ok ? "AWARD_OK" : "AWARD_NO");
  return { ok: true, n: list.length, sync: ok ? pushLedger_() : null };
}

// Card lines from the card-lines workflow (Claude, after each daily run). Same DESK_KEY as botpost.
function putLines_(b) {
  var key = PropertiesService.getScriptProperties().getProperty("DESK_KEY");
  if (!key || String(b.key || "") !== key) return { ok: false, error: "bad key" };
  if (!b.lines || typeof b.lines !== "object") return { ok: false, error: "no lines" };
  var s = JSON.stringify(b.lines); if (s.length > 60000) return { ok: false, error: "too long" };
  need_("daily"); var r = DAILY.putLines(b.lines); if (r && r.kept) return { ok: true, kept: r.kept }; // that week's lines are already out (drops: published once)
  var e5 = null; try { e5 = elitePost_(b.lines); } catch (e) {} return { ok: true, saved: r && r.saved, elite5: e5 };
}
// ⭐ Elite 5 on the record (commish 11/9): the first lines after a week goes final (both tiers) save that week's Elite 5,
// once per week, to Daily key elite5_hist; the 📣 Board shows it. Not posted to chat (commish 11/9, later). "Out" compares
// with the last one saved.
function elitePost_(lines) {
  var e5 = (lines.elite5 || []).slice(0, 5); if (e5.length < 5) return null;
  var T = (DAILY.snapshot() || {}).tiers || {}, wk = Math.min((T.U || {}).last || 0, (T.L || {}).last || 0); if (!wk) return null;
  var P = PropertiesService.getScriptProperties(), last = {}; try { last = JSON.parse(P.getProperty("ELITE5_POSTED") || "{}"); } catch (e) {}
  if (Number(last.wk) >= wk) return null;
  var now = e5.map(function (e) { return e.owner; }), was = (last.owners || []).filter(function (o) { return now.map(norm_).indexOf(norm_(o)) < 0; });
  var text = "⭐ Elite 5 · Week " + wk + "\n" + e5.map(function (e, k) { return (k + 1) + ". " + teamName_(e.owner); }).join("\n") +
    (was.length ? "\n⬇️ Out: " + was.map(teamName_).join(", ") : "");
  var hist = DAILY.get("elite5_hist") || []; hist.push({ wk: wk, at: new Date().toISOString(), text: text.slice(0, CHAT_MAX) }); DAILY.put("elite5_hist", hist.slice(-30));
  P.setProperty("ELITE5_POSTED", JSON.stringify({ wk: wk, owners: now }));
  return wk;
}

// ---------------------------------------------------------------- ⏱️ tick: the 15-minute robot (APP_DESIGN §10f)
// Called by a time trigger on Code.gs `tick()` every 15 minutes. Each job is independent (one failing never stops
// the others), posts to the 📥 desk at most once per thing (keys remembered in Script property TICK_SENT), and
// never changes a perk, trade or credit by itself: it reminds, checks and reports.
var HOUR = 36e5;
// The memory of what's been sent is split over TICK_SENT, TICK_SENT_1, … (Apps Script caps one property at 9 KB).
function tickSent_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty("TICK_SENT") || "", i = 1, more;
  while ((more = p.getProperty("TICK_SENT_" + i))) { s += more; i++; }
  try { return JSON.parse(s || "{}"); } catch (e) { return {}; }
}
function saveTickSent_(sent) {
  var p = PropertiesService.getScriptProperties(), s = JSON.stringify(sent), CH = 8000, n = Math.max(1, Math.ceil(s.length / CH));
  for (var i = 0; i < n; i++) p.setProperty(i ? "TICK_SENT_" + i : "TICK_SENT", s.slice(i * CH, (i + 1) * CH));
  for (var j = n; p.getProperty("TICK_SENT_" + j); j++) p.deleteProperty("TICK_SENT_" + j);
}
function once_(sent, key, fn) { if (sent[key]) return false; fn(); sent[key] = Date.now(); return true; }
function etHour_(d) { return Number(Utilities.formatDate(d || new Date(), "America/New_York", "H")); }
function etDay_(d) { return Utilities.formatDate(d || new Date(), "America/New_York", "yyyy-MM-dd"); }
function hrs_(ms) { var h = Math.round(ms / HOUR); return h <= 1 ? "1 hour" : h + " hours"; }
function tick() {
  var lock = LockService.getScriptLock(), r = { ok: false, error: "busy" };
  if (lock.tryLock(20000)) { try { r = REEL_MODE === "desk" ? deskTick_() : tickRun_(); } finally { lock.releaseLock(); } }
  // In-season daily run, 5 AM + 5 PM ET (daily.js). Outside the lock: it only writes its own tabs, and can take a minute.
  try { r.espntest = espnWriteTest_(); } catch (e) {} // one-shot, test league only (APP_DESIGN §10b)
  // 👻 Ghost steps are emailed in desk and live mode (12/11: the desk works the same after REEL went back to live).
  try { need_("daily"); if (DAILY.due()) { if (dailyStuck_()) r.daily = dailyStuckWarn_(); else { r.daily = dailyOnce_("tick"); deskGhostMail_(); } } } catch (e) { r.daily = { ok: false, error: String(e.message || e) }; deskPost_("alert", "Daily run didn't start: " + String(e.message || e).slice(0, 160), "", "DAILY"); }
  try { r.push = pushCheck_(); } catch (e) { r.push = "ERROR " + String(e.message || e).slice(0, 80); } // 🔔 after the daily run, so new Ghost steps count
  return r;
}
// ---------------------------------------------------------------- ⏱️ tick jobs
function tickRun_() {
  var props = PropertiesService.getScriptProperties(), sent = tickSent_(), now = new Date(), log = [];
  function job(name, fn) { try { var n = fn(); if (n) log.push(name + " " + n); } catch (e) { log.push(name + " ERROR " + String(e.message || e).slice(0, 80)); } }
  try {
    job("reset", function () { return testReset_(props); });
    job("handnews", function () { return handNews_(); }); // after the reset, so it stays
    job("perks", function () { return tickPerks_(sent, now); });
    job("trades", function () { return tickTrades_(sent, now); });
    job("deadline", function () { return tickDeadline_(sent, now); });
    if (etHour_(now) >= 8 && Math.floor(now.getTime() / 9e5) % 2 === 0) job("espn", function () { return tickEspnMoves_(sent, now); }); // every 30 min, 8 AM–midnight
    var day = etDay_(now);
    if (etHour_(now) >= 3 && props.getProperty("TICK_DAILY") !== day) { props.setProperty("TICK_DAILY", day); job("reconcile", function () { return tickReconcile_(sent, now); }); job("usagetrim", usageTrim_); }
    Object.keys(sent).forEach(function (k) { if (now - sent[k] > 21 * 864e5) delete sent[k]; }); // forget after 21 days (keeps the property chunks small; reminders are for 14-day windows)
    saveTickSent_(sent);
    props.setProperty("LAST_TICK", JSON.stringify({ at: now.toISOString(), log: log.slice(0, 12) }));
    return { ok: true, log: log };
  } catch (e) { return { ok: false, error: String(e) }; }
}
// Perk requests: nudge when one has waited 12 h, and warn when a Double Bonus / Matchup Swap still waiting locks in < 6 h.
function tickPerks_(sent, now) {
  var n = 0;
  rows_("Perks").filter(function (r) { return r.status === "REQUESTED"; }).forEach(function (r) {
    var name = (PERKS[r.perk] || {}).name || r.perk, who = teamName_(r.owner), wait = now - new Date(r.ts);
    if (wait > 12 * HOUR && once_(sent, "perkwait:" + r.perk_id, function () { deskPost_("note", "⏳ " + who + "'s " + name + " request has waited " + hrs_(wait) + ".", r.perk_id, "WAITING"); })) n++;
    if ((r.perk === "double" || r.perk === "swap") && Number(r.week)) {
      var left = perkDeadline_(Number(r.week)) - now;
      if (left > 0 && left < 6 * HOUR && once_(sent, "perklock:" + r.perk_id, function () { deskPost_("note", "⏰ " + who + "'s Week " + r.week + " " + name + " locks in " + hrs_(left) + ". Approve or deny before then.", r.perk_id, "LOCKSOON"); })) n++;
    }
  });
  return n;
}
// Trades: the 24-hour review is over → approve or negate now (the rule: commish decides after the review window).
function tickTrades_(sent, now) {
  var n = 0;
  rows_("Offers").filter(function (o) { return o.status === "ACCEPTED" && now - new Date(o.updated_ts) > 24 * HOUR; }).forEach(function (o) {
    if (once_(sent, "review:" + o.offer_id, function () { deskPost_("offer", "The 24-hour review is over. Approve or negate it.", o.offer_id, "REVIEWDONE"); })) n++;
  });
  return n;
}
// Trade deadline: heads-up 24 h before, to the desk and the league room (once each).
function tickDeadline_(sent, now) {
  var left = TRADE_DEADLINE - now, n = 0;
  if (left > 0 && left < 24 * HOUR) {
    var when = Utilities.formatDate(TRADE_DEADLINE, "America/New_York", "EEE MMM d 'at' h:mm a");
    if (once_(sent, "tdl:desk", function () { var open = rows_("Offers").filter(function (o) { return o.status === "PROPOSED" || o.status === "ACCEPTED"; }).length;
      deskPost_("note", "⏰ Trade deadline is " + when + " ET. " + open + " offer" + (open === 1 ? " is" : "s are") + " still open.", "", "DEADLINE"); })) n++;
    if (once_(sent, "tdl:league", function () { post_("league", BOT, "text", "⏰ Trade deadline is " + when + " ET (less than 24 hours). Offers need to be accepted before then.", "", "", [], ""); })) n++;
  }
  return n;
}
// Accepted / approved trades with players: did the players actually move on ESPN? Reads both tiers' rosters, matches
// ESPN team names to the Owners tab team names. Moved → logs `espn_moved` + a desk note. Not moved 24 h after the
// accept → one reminder in the two owners' DM and one on the desk.
function tickEspnMoves_(sent, now) {
  var moved = {}; rows_("Events").forEach(function (e) { if (e.type === "espn_moved") moved[e.ref] = 1; });
  var open = rows_("Offers").filter(function (o) { return (o.status === "ACCEPTED" || o.status === "APPROVED") && !moved[o.offer_id] && now - new Date(o.updated_ts) < 14 * 864e5 && !isSeedRow_(o); })
    .filter(function (o) { return JSON.parse(o.give || "[]").length + JSON.parse(o.get || "[]").length > 0; });
  if (!open.length) return 0;
  var rosters = {}, n = 0; // tier -> norm(team name) -> { norm(player): 1 }
  ["U", "L"].forEach(function (t) {
    if (!open.some(function (o) { return String(o.tier) === t; })) return;
    var d = espn_(LEAGUES[t], "view=mTeam&view=mRoster"); rosters[t] = {};
    (d.teams || []).forEach(function (tm) { var nm = norm_(tm.name || ((tm.location || "") + " " + (tm.nickname || "")).trim()), set = rosters[t][nm] = {};
      (((tm.roster || {}).entries) || []).forEach(function (e) { set[norm_(((e.playerPoolEntry || {}).player || {}).fullName)] = 1; }); });
  });
  open.forEach(function (o) {
    var R = rosters[String(o.tier)] || {}, fromR = R[norm_(teamName_(o.from_owner))], toR = R[norm_(teamName_(o.to_owner))];
    if (!fromR || !toR) { once_(sent, "espnname:" + o.offer_id, function () { deskPost_("note", "🤷 Can't match " + teamName_(o.from_owner) + " or " + teamName_(o.to_owner) + " to an ESPN team name, so I can't check whether the players moved. Make the Owners tab team name match ESPN.", o.offer_id, "NOMATCH"); }); return; }
    var give = JSON.parse(o.give || "[]"), get = JSON.parse(o.get || "[]");
    var done = give.every(function (p) { return toR[norm_(p)]; }) && get.every(function (p) { return fromR[norm_(p)]; });
    if (done) { log_("robot", "espn_moved", o.offer_id, "Y", "", ""); deskPost_("note", "✅ The players in " + teamName_(o.from_owner) + " ↔ " + teamName_(o.to_owner) + " moved on ESPN.", o.offer_id, "MOVED"); n++; return; }
    if (now - new Date(o.ts) > 24 * HOUR) {
      if (once_(sent, "espnwait:" + o.offer_id, function () {
        post_(roomDM_(o.from_owner, o.to_owner), BOT, "text", "Reminder: ESPN doesn't show this trade's players on the new rosters yet. One of you propose it on ESPN and the other accept, so it matches MAFFL HQ.", "", "", [], "");
        deskPost_("note", "⏳ " + teamName_(o.from_owner) + " ↔ " + teamName_(o.to_owner) + ": players still haven't moved on ESPN. I reminded them in their DM.", o.offer_id, "NOTMOVED"); })) n++;
    }
  });
  return n;
}
// Nightly: does the repo hold the same ledger the backend has (did every push land)? LIVE also checks that every
// ledger row approved 2+ hours ago is in data/Credit_Log.csv (tagged [app L-…]). Quiet when everything matches.
function tickReconcile_(sent, now) {
  var mode = syncMode_(), mine = ledger_(mode).filter(function (r) { return !r.seed; }), raw = "https://raw.githubusercontent.com/" + REPO + "/main/";
  var f = UrlFetchApp.fetch(raw + "_ops/inbox/credit_ledger" + (mode === "live" ? "" : "_test") + ".json?t=" + now.getTime(), { muteHttpExceptions: true });
  var repoIds = {}; if (f.getResponseCode() === 200) (JSON.parse(f.getContentText()).rows || []).forEach(function (r) { repoIds[r.id] = 1; });
  var problems = [], notPushed = mine.filter(function (r) { return !repoIds[r.id]; });
  if (notPushed.length) problems.push(notPushed.length + " approved credit move" + (notPushed.length === 1 ? " isn't" : "s aren't") + " in the repo's ledger file (tap Re-send ledger)");
  if (mode === "live") {
    var c = UrlFetchApp.fetch(raw + "data/Credit_Log.csv?t=" + now.getTime(), { muteHttpExceptions: true }), txt = c.getResponseCode() === 200 ? c.getContentText() : "";
    var missing = mine.filter(function (r) { return now - new Date(r.approved) > 2 * HOUR && txt.indexOf("[app " + r.id + "]") < 0; });
    if (missing.length) problems.push(missing.length + " approved move" + (missing.length === 1 ? " isn't" : "s aren't") + " in Credit_Log yet (" + missing.slice(0, 3).map(function (r) { return r.id; }).join(", ") + "); check the Credit sync run");
  }
  var noMode = rows_("Offers").filter(function (o) { return o.status === "APPROVED" && (Number(o.give_credits) || Number(o.get_credits)) && !o.sync && !isSeedRow_(o); }).length +
    rows_("Perks").filter(function (r) { return r.status === "APPROVED" && !r.sync && !isSeedRow_(r); }).length; // review F1: a half-written approval
  if (noMode) problems.push(noMode + " approved credit move" + (noMode === 1 ? " has" : "s have") + " no ledger mode (sync column empty), so the ledger skips " + (noMode === 1 ? "it" : "them") + ": type " + syncMode_() + " in that cell, then tap Re-send ledger");
  if (!problems.length) return 0;
  deskPost_("alert", "Nightly credit check (" + mode.toUpperCase() + "): " + problems.join("; ") + ".", "", "RECONCILE");
  return problems.length;
}


// ---------------------------------------------------------------- 📥 desk-only mode (commish 11/24)
// REEL waits for the off-season; the commish keeps the desk. The tick does commish jobs only: a one-time clean slate
// (every beta/seed/test offer, perk, chat message and trade-block listing goes), then 👻 Ghost steps are emailed as they
// appear (after each daily run). Owner reminders, trade clock and the credit check are off (no owner activity).
function deskTick_() {
  var props = PropertiesService.getScriptProperties(), now = new Date(), log = [];
  try { if (!props.getProperty("CLEAN_SLATE")) { var c = cleanSlate_(); props.setProperty("CLEAN_SLATE", now.toISOString()); log.push("clean slate " + JSON.stringify(c)); } }
  catch (e) { log.push("clean slate ERROR " + String(e.message || e).slice(0, 80)); }
  props.setProperty("LAST_TICK", JSON.stringify({ at: now.toISOString(), log: log.slice(0, 12), mode: "desk" }));
  return { ok: true, log: log };
}
// 🧹 Clean slate (commish 11/24: "wipe all the fake stuff"): tag everything as staged, wipe it, then empty the Chat tab
// (desk log included, so the desk starts fresh). Owners, passphrases, Awards, Feedback, Events (append-only) stay.
function cleanSlate_() {
  if (syncMode_() === "live") return { skipped: "credits are LIVE" };
  seedAdopt_(); var w = seedWipe_(); w.desklog = seedKeep_("Chat", function () { return false; });
  var rq = openRequests_(); if (rq.length) { var sh = sheet_("Requests"); rq.forEach(function (r) { sh.getRange(r.row, 4, 1, 2).setValues([["DONE", new Date()]]); }); } w.requests = rq.length; // owners can't use the app in desk mode
  deskPost_("note", "🧹 Fresh start: desk-only mode. Beta and seed data wiped (" + w.offers + " offers, " + w.perks + " perk requests, " + (w.msgs + w.desklog) + " messages, " + w.block + " trade-block listings, " + w.requests + " passphrase requests). Owners, passphrases and credit awards kept.", "", "CLEAN");
  return w;
}
// One email per new batch of 👻 Ghost steps (each step id once), linking to the desk.
function deskGhostMail_() {
  var done = {}; rows_("Events").forEach(function (e) { if (e.type === "espn_done") done[e.ref] = 1; });
  var sent = tickSent_(), fresh = ghostSteps_(done, {}).filter(function (g) { return !sent["mail:" + g.id]; });
  if (!fresh.length) return 0;
  var lines = fresh.map(function (g) { return "👻 Week " + g.week + " (" + (g.tier === "L" ? "Lower" : "Upper") + "): set the MAFFL Ghost's score to " + Number(g.par).toFixed(2) + (g.espnPts != null ? " (ESPN shows " + Number(g.espnPts).toFixed(2) + ")" : "") + (g.vs ? " · plays " + g.vs : ""); });
  if (commishMail_("MAFFL HQ 👻 Ghost score for Week " + fresh.map(function (g) { return g.week; }).join(", "), lines.join("\n") + "\n\nOn the desk: 🤖 Send to ESPN does it for you (and checks it), or ✓ Done if you entered it yourself:\n" + APP_URL + "#desk")) {
    fresh.forEach(function (g) { sent["mail:" + g.id] = Date.now(); }); saveTickSent_(sent); }
  return fresh.length;
}
function commishMail_(subject, body) {
  try { if (mailLeft_() < 5) return false; MailApp.sendEmail(Session.getEffectiveUser().getEmail(), String(subject).slice(0, 120), String(body)); return true; } catch (e) { return false; }
}
// 📰 Pulse headline pick (commish 11/24): after the Tuesday Pulse publishes with option 1, the robot sends its 3 headline
// options (action "pulseopts", DESK_KEY). The commish taps another on the desk → GitHub "pulse-headline" swaps it into
// weekly.html. No tap = option 1 stays. Stored in Daily key pulse_pick.
function pulsePick_() { try { need_("daily"); var p = DAILY.get("pulse_pick"); return p && p.options ? p : null; } catch (e) { return null; } }
function pulseOpts_(b) {
  var key = PropertiesService.getScriptProperties().getProperty("DESK_KEY");
  if (!key || String(b.key || "") !== key) return { ok: false, error: "bad key" };
  var wk = Number(b.week), opts = (Array.isArray(b.options) ? b.options : []).slice(0, 4).map(function (o) { return { headline: String((o || {}).headline || "").slice(0, 300), subhead: String((o || {}).subhead || "").slice(0, 400) }; }).filter(function (o) { return o.headline; });
  if (!wk || opts.length < 2) return { ok: false, error: "need a week and 2+ options" };
  need_("daily"); DAILY.put("pulse_pick", { week: wk, options: opts, live: 0, at: new Date().toISOString(), status: "open" });
  deskPost_("note", "📰 Week " + wk + " Pulse is live with headline 1. Want a different one? Pick it in To do.", "", "PULSEOPTS");
  commishMail_("MAFFL HQ 📰 Week " + wk + " headline: keep it or pick another?", opts.map(function (o, i) { return (i + 1) + (i === 0 ? " (live now)" : "") + ". " + o.headline; }).join("\n\n") +
    "\n\nDo nothing and 1 stays. To swap, tap one on the desk:\n" + APP_URL + "#desk");
  return { ok: true, week: wk, options: opts.length };
}
function pulsePickAct_(me, b) {
  var p = pulsePick_(), i = Number(b.pick);
  if (!p || Number(b.week) !== Number(p.week)) return { ok: false, error: "That week's headlines are gone. Refresh." };
  if (!(i >= 0 && i < p.options.length)) return { ok: false, error: "Which headline?" };
  if (i === p.live) return { ok: false, error: "That one is already live." };
  var token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN"); if (!token) return { ok: false, error: "GITHUB_TOKEN Script property is missing" };
  var r = UrlFetchApp.fetch("https://api.github.com/repos/" + REPO + "/dispatches", { method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }, payload: JSON.stringify({ event_type: "pulse-headline", client_payload: { week: p.week, pick: i } }) });
  if (r.getResponseCode() >= 300) return { ok: false, error: "GitHub said " + r.getResponseCode() + ". Try again in a minute." };
  p.live = i; p.status = "picked"; p.picked = new Date().toISOString(); DAILY.put("pulse_pick", p);
  log_(me.owner, "pulse_pick", "W" + p.week, String(i + 1), "", "");
  deskPost_("note", "📰 Week " + p.week + ": you picked headline " + (i + 1) + ". The robot is swapping it into the Pulse (live in ~3 min).", "", "PULSEPICK");
  return { ok: true, live: i };
}

// ---------------------------------------------------------------- 🎭 seed data (commish 11/9, desk → Go-live)
// Pretend league activity on the real ESPN rosters, so the beta crew opens an app that's already busy (commish 11/9: real
// owners in it too, all pretend): every tester gets an offer waiting, a counter waiting and an old declined offer from
// other owners, with DM banter; testers in the same tier get one between them; a couple of private offers between other
// owners; tier + league chat from all over; trade-block listings. Nothing seeded is ACCEPTED (no review items), nothing emails.
// Tagged so Wipe / Reseed can find it: Offers ids "TSD…", Chat ids "MSD…" (plus any chat card pointing at a TSD offer),
// trade-block Events with week "seed" (Events stays append-only: wiping appends "off" rows).
var SEED_OFFER = "TSD", SEED_MSG = "MSD", SEED_PERK = "PSD", SEED_RE = /^(TSD|MSD|PSD)/;
// Staged = made by the seed (id prefix) or tagged later (Offers / Perks / Chat column "stage" = seed: the tinkering before the beta).
function isSeedRow_(r) { return !!r && (SEED_RE.test(String(r.offer_id || r.perk_id || r.msg_id || "")) || String(r.stage || "") === "seed"); }
function seedId_(pre) { return pre + Utilities.getUuid().replace(/-/g, "").slice(0, 8).toUpperCase(); }
function seedBlock_() { // seeded listings still on the block: ref -> owner
  var on = {}; rows_("Events").forEach(function (e) { if (e.type !== "block") return;
    if (e.value === "on") { if (String(e.week) === "seed") on[e.ref] = e.owner; else delete on[e.ref]; } else if (on[e.ref] && norm_(on[e.ref]) === norm_(e.owner)) delete on[e.ref]; });
  return on;
}
// Keep only the rows `keep` says yes to: one read, one write (Sheet text is re-guarded so nothing turns into a formula).
function seedKeep_(name, keep) {
  if (!sheetGet_(name)) return 0;
  var sh = sheet_(name), v = sh.getDataRange().getValues(), head = v.shift(), kept = [], gone = 0;
  v.forEach(function (row, i) { var o = { _row: i + 2 }; head.forEach(function (h, k) { o[h] = row[k]; }); if (row.join("") === "" ) return; if (keep(o)) kept.push(cells_(row)); else gone++; });
  if (!gone) return 0;
  if (kept.length) sh.getRange(2, 1, kept.length, head.length).setValues(kept); // write what stays first, then clear the tail:
  sh.getRange(2 + kept.length, 1, v.length - kept.length, head.length).clearContent(); // a failure in between leaves extra rows, never an empty tab
  delete MEMO_[name]; return gone;
}
function seedWipe_() {
  var ids = {}; rows_("Offers").filter(isSeedRow_).forEach(function (r) { ids[r.offer_id] = 1; });
  if (sheetGet_("Perks")) rows_("Perks").filter(isSeedRow_).forEach(function (r) { ids[r.perk_id] = 1; });
  var out = { offers: seedKeep_("Offers", function (r) { return !isSeedRow_(r); }), perks: seedKeep_("Perks", function (r) { return !isSeedRow_(r); }),
    msgs: seedKeep_("Chat", function (r) { return !isSeedRow_(r) && !ids[r.ref] && !SEED_RE.test(String(r.ref || "")); }), block: 0 };
  var bl = seedBlock_(); Object.keys(bl).forEach(function (ref) { sheet_("Events").appendRow(cells_([new Date(), bl[ref], "block", ref, "off", "seed", ""])); out.block++; });
  PropertiesService.getScriptProperties().deleteProperty("SEED_AT");
  return out;
}
// 🏷️ Tag the tinkering (commish 11/9): every offer, perk request (= the test credit moves) and chat message that isn't staged
// yet becomes staged (column "stage" = seed), so Wipe takes it out. The desk log stays. Trade-block listings get re-listed as
// staged (Events is append-only). Beta-only: never run this after go-live.
function seedAdopt_() {
  var out = { offers: 0, perks: 0, msgs: 0, block: 0 };
  [["Offers", "offers"], ["Perks", "perks"], ["Chat", "msgs"]].forEach(function (t) {
    if (!sheetGet_(t[0])) return; ensureCol_(t[0], "stage");
    var sh = sheet_(t[0]), v = sh.getDataRange().getValues(), head = v.shift(), c = head.indexOf("stage"), room = head.indexOf("room");
    if (c < 0 || !v.length) return;
    var col = v.map(function (row) { var tag = String(row[c] || ""); if (tag !== "seed" && row.join("") !== "" && !(room >= 0 && row[room] === "desk")) { tag = "seed"; if (!SEED_RE.test(String(row[0]))) out[t[1]]++; } return [tag]; });
    sh.getRange(2, c + 1, col.length, 1).setValues(col); delete MEMO_[t[0]];
  });
  var bl = {}; try { bl = trades_("").block || {}; } catch (e) {} var sb = seedBlock_();
  Object.keys(bl).forEach(function (ref) { if (sb[ref]) return; sheet_("Events").appendRow(cells_([new Date(), bl[ref].owner, "block", ref, "on", "seed", bl[ref].note || ""])); out.block++; });
  return out;
}
// 🧹 One-time test-data reset (commish 12/11, before everyone moves onto REEL): the beta crew is removed and every piece
// of beta / seed / test activity goes: offers, perk requests (the test credit moves), chat outside the desk log, trade-block
// listings, polls, feedback, the tap log and read marks; reactions are switched off (Events stays append-only, so "off"
// rows are added). Kept: owners, passphrases, credit awards, the desk log, ESPN write records. Then the empty TEST
// ledger is pushed so the repo's test ledger file matches. Runs once per TEST_RESET value; never once credits are LIVE.
function testReset_(props) {
  if (props.getProperty("TEST_RESET") === TEST_RESET) return 0;
  props.setProperty("TEST_RESET", TEST_RESET); // first, so a failure can't make it repeat every 15 minutes
  if (syncMode_() === "live") { deskPost_("alert", "Test-data reset skipped: credits are LIVE, so offers and perks may be real.", "", "RESET"); return 0; }
  var out = { beta: 0 };
  owners_().forEach(function (o) { if (String(o.beta || "").toUpperCase() === "Y") { setCell_("Owners", o._row, "beta", ""); out.beta++; } });
  seedAdopt_(); var w = seedWipe_(); out.offers = w.offers; out.perks = w.perks; out.msgs = w.msgs; out.block = w.block;
  out.polls = seedKeep_("Polls", function () { return false; }); out.feedback = seedKeep_("Feedback", function () { return false; });
  out.taps = seedKeep_("TapLog", function () { return false; }); out.reads = seedKeep_("Reads", function () { return false; });
  var on = {}; rows_("Events").forEach(function (e) { if (e.type === "react") { var k = e.owner + "\u0001" + e.ref + "\u0001" + e.value; if (e.meta === "on") on[k] = e; else delete on[k]; } });
  out.reactions = 0; Object.keys(on).forEach(function (k) { var e = on[k]; log_(e.owner, "react", e.ref, e.value, e.week, "off"); out.reactions++; });
  try { var L = pushLedger_(); out.ledger = L.ok ? "ok" : "error"; } catch (e) { out.ledger = "error"; }
  deskPost_("note", "🧹 Test data reset: beta crew removed (" + out.beta + "); wiped " + out.offers + " offers, " + out.perks + " perk requests, " + out.msgs + " messages, " + out.block + " trade-block listings, " +
    out.polls + " polls, " + out.feedback + " feedback notes, " + out.reactions + " reactions. Owners, passphrases, credit awards and this desk log kept." + (out.ledger === "ok" ? "" : " The test ledger file didn't update: tap Re-send ledger."), "", "RESET");
  return 1;
}

// ---------------------------------------------------------------- 🔔 push (commish 12/5, _ops/docs/PUSH_PLAN.md phase 2)
// The Home-Screen app subscribes (pushkey → pushsub); subscriptions live in Script property PUSH_SUBS {owner: [sub]}.
// Sending needs VAPID signing + payload encryption, which Apps Script can't do, so the backend sends repository_dispatch
// "push" {to, title, body, badge, url, tag} and push.yml (Node web-push) fetches keys + subscriptions here (pushcfg, DESK_KEY)
// and sends. The VAPID key pair is made once by push.yml ("push-setup") and stored here; it is never in the repo or a log.
// Phase 2 = commish: the tick pushes when the desk To do count goes up. Phase 3 (12/12) = every owner: notify_ and
// chatNotify_ alert phones for the same things as the emails (trade offers, answers, approvals, perks, DMs/@mentions, 📣).
var PUSH_HOSTS_ = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//i;
function pushSubs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("PUSH_SUBS") || "{}"); } catch (e) { return {}; } }
function pushSaveSubs_(s) { PropertiesService.getScriptProperties().setProperty("PUSH_SUBS", JSON.stringify(s)); }
function pushDispatch_(type, payload) {
  var token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN"); if (!token) return { ok: false, error: "GITHUB_TOKEN Script property is missing" };
  var r = UrlFetchApp.fetch("https://api.github.com/repos/" + REPO + "/dispatches", { method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }, payload: JSON.stringify({ event_type: type, client_payload: payload || {} }) });
  return r.getResponseCode() < 300 ? { ok: true } : { ok: false, error: "GitHub said " + r.getResponseCode() };
}
function pushKey_(me) {
  var pub = PropertiesService.getScriptProperties().getProperty("VAPID_PUBLIC"); if (pub) return { ok: true, pub: pub };
  var c = CacheService.getScriptCache(); if (!c.get("push_setup")) { c.put("push_setup", "1", 600); pushDispatch_("push-setup", {}); }
  return { ok: false, pending: true, error: "Setting up push. Try again in a minute." };
}
function pushSub_(me, b) {
  var s = b.sub || {}, k = s.keys || {}, ep = String(s.endpoint || "");
  if (!PUSH_HOSTS_.test(ep) || ep.length > 600 || !/^[\w-]{20,200}$/.test(String(k.p256dh || "")) || !/^[\w-]{8,60}$/.test(String(k.auth || ""))) return { ok: false, error: "That subscription doesn't look right" };
  var all = pushSubs_(), mine = (all[me.owner] || []).filter(function (x) { return x.endpoint !== ep; });
  mine.unshift({ endpoint: ep, keys: { p256dh: String(k.p256dh), auth: String(k.auth) }, at: new Date().toISOString() });
  all[me.owner] = mine.slice(0, 3); pushSaveSubs_(all);
  log_(me.owner, "push", "sub", "on", "", ep.replace(/^https:\/\/([^/]+).*/, "$1"));
  return { ok: true, phones: all[me.owner].length };
}
function pushCfg_(b) {
  var props = PropertiesService.getScriptProperties(), key = props.getProperty("DESK_KEY");
  if (!key || String(b.key || "") !== key) return { ok: false, error: "bad key" };
  if (b.set) { if (props.getProperty("VAPID_PUBLIC")) return { ok: true, kept: true };
    var pub = String(b.set.pub || ""), priv = String(b.set.priv || "");
    if (!/^[\w-]{80,100}$/.test(pub) || !/^[\w-]{40,50}$/.test(priv)) return { ok: false, error: "bad keys" };
    props.setProperty("VAPID_PUBLIC", pub); props.setProperty("VAPID_PRIVATE", priv); deskPost_("note", "🔔 Push is set up. Desk → 🔔 Icon badge → Turn on alerts.", "", "PUSHSETUP"); return { ok: true, set: true }; }
  if (Array.isArray(b.dead) && b.dead.length) { var all = pushSubs_(), n = 0;
    Object.keys(all).forEach(function (o) { var k2 = all[o].filter(function (x) { return b.dead.indexOf(x.endpoint) < 0; }); n += all[o].length - k2.length; if (k2.length) all[o] = k2; else delete all[o]; });
    pushSaveSubs_(all); return { ok: true, removed: n }; }
  var subs = pushSubs_(), to = Array.isArray(b.to) ? b.to : Object.keys(subs), out = [];
  to.forEach(function (o) { (subs[o] || []).forEach(function (x) { out.push({ endpoint: x.endpoint, keys: x.keys, owner: o }); }); }); // owner: per-phone icon number (badges)
  return { ok: true, pub: props.getProperty("VAPID_PUBLIC") || "", priv: props.getProperty("VAPID_PRIVATE") || "", subs: out };
}
function pushSend_(owners, msg) {
  var subs = pushSubs_(); owners = (owners || []).filter(function (o) { return (subs[o] || []).length; });
  if (!owners.length) return { ok: false, error: "No phone has alerts on yet" };
  var badges = null; if (msg.badges) { badges = {}; owners.forEach(function (o) { var n = msg.badges[o]; if (n != null) badges[o] = Math.max(0, Math.round(Number(n) || 0)); }); }
  return pushDispatch_("push", { to: owners, title: String(msg.title || "MAFFL HQ").slice(0, 80), body: String(msg.body || "").slice(0, 200),
    badge: msg.badge == null ? null : Math.max(0, Math.round(Number(msg.badge) || 0)), badges: badges, url: "./index.html" + (msg.hash || ""), tag: String(msg.tag || "maffl").slice(0, 30) });
}
// 🔴 The number on an owner's MAFFL HQ icon (commish 12/12: "Add the number"). Server copy of the app's iconTotal():
// trade offers waiting on you + unread chat messages (every room but the desk log) + desk to-dos for the commish.
// The app sets it whenever these change while it's open; every alert carries the owner's own number so it's right
// while the app is closed. null = couldn't count (the alert then leaves the icon as it is).
function iconCount_(owner) {
  try {
    var o = ownerRow_(owner); if (!o) return null;
    var n = 0, me = meOf_(o);
    if (sheetGet_("Offers")) rows_("Offers").forEach(function (r) { if (r.status === "PROPOSED" && norm_(r.to_owner) === norm_(o.owner) && !isSeedRow_(r)) n++; });
    n += (inbox_(o).rooms || []).reduce(function (k, x) { return k + (x.room === "desk" ? 0 : x.unread || 0); }, 0);
    if (me.commish) n += deskCount_().length;
    return n;
  } catch (e) { return null; }
}
function iconCounts_(owners) { var out = {}; (owners || []).forEach(function (o) { var n = iconCount_(o); if (n != null) out[o] = n; }); return out; }
// Server copy of the app's deskTodo() (keep the two in step): perks REQUESTED, trades ACCEPTED, sign-in help requests (none since 12/17),
// lockouts, ESPN steps due today or earlier, a failed credit sync, credit awards PENDING, an open headline pick (3 days).
function deskCount_() {
  var d = desk_({}), today = etDay_(new Date()), out = [];
  var tue = function (w) { return new Date(Date.UTC(2026, 8, 15 + 7 * (w - 1))).toISOString().slice(0, 10); };
  var due = function (p) { return p.when || ((p.perk === "double" || p.perk === "ghost") && p.week ? tue(p.week) : p.perk === "swap" && p.week ? tue(p.week - 1) : etDay_(new Date(p.approved || Date.now()))); };
  rows_("Perks").forEach(function (r) { if (r.status === "REQUESTED" && !isSeedRow_(r)) out.push("🎟️ Perk to approve"); });
  if (sheetGet_("Offers")) rows_("Offers").forEach(function (r) { if (r.status === "ACCEPTED" && !isSeedRow_(r)) out.push("🤝 Trade to approve"); });
  (d.access || []).forEach(function () { out.push("🔑 Sign-in help request"); });
  (d.locked || []).forEach(function () { out.push("🔒 Owner locked out"); });
  (d.espn || []).forEach(function (p) { if (due(p) <= today) out.push(p.perk === "ghost" ? "👻 Week " + p.week + " Ghost score" : p.perk === "postsched" ? "🏁 Set Week " + p.week + " matchups" : p.perk === "postfaab" ? "💰 Reset FAAB to $100" : "🏈 Step on ESPN"); });
  if (d.sync && d.sync.last && d.sync.last.ok === false) out.push("💳 Credit sync failed");
  (d.awards || []).forEach(function (a) { if (a.status === "PENDING") out.push("🏅 Credit award to issue"); });
  var p = d.pulse; if (p && p.status === "open" && Date.now() - new Date(p.at).getTime() < 3 * 864e5) out.push("📰 Week " + p.week + " headline pick");
  return out;
}
// Each tick: push the commish when the count goes up (never on the way down: doing a to-do in the app resets the icon).
function pushCheck_() {
  var subs = pushSubs_(), cm = owners_().filter(function (o) { return String(o.is_commish) === "Y" && (subs[o.owner] || []).length; }).map(function (o) { return o.owner; });
  if (!cm.length) return "";
  var props = PropertiesService.getScriptProperties(), items = deskCount_(), n = items.length, last = Number(props.getProperty("PUSH_LAST")) || 0;
  props.setProperty("PUSH_LAST", String(n));
  if (n <= last) return "";
  var r = pushSend_(cm, { title: "📥 " + n + " on your desk", body: items.slice(0, 3).join(" · ") + (n > 3 ? " · +" + (n - 3) + " more" : ""), badge: n, badges: iconCounts_(cm), hash: "#desk", tag: "desk" });
  return "push " + n + (r.ok ? "" : " ERROR " + r.error);
}
