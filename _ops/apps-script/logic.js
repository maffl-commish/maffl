/**
 * MAFFL HQ App — backend LOGIC. Loaded at runtime by the stable loader (Code.gs) from GitHub main.
 * Ship a backend change = edit this file + push to main. Live within ~5 minutes, no redeploy.
 * Design: _ops/docs/APP_DESIGN.md §7b · guardrails: _ops/docs/TRADE_CENTER_DESIGN.md §5b
 *
 * Contract with the loader: this file is run as the body of `function (M) { ... }` and must
 * export doGet, doPost and the menu handlers on M (see the bottom). Keep it under ~90 KB.
 * Rules: passphrases (retired 12/17) were stored only as salted hashes; Events is append-only; never writes league gold.
 */
var VERSION = "1.24";
var REPO = "maffl-commish/maffl"; // GitHub repo the backend loads its parts (and daily.js) from
var TRADE_DEADLINE = new Date("2026-12-02T12:00:00-05:00");
var OFFER_HEAD = ["offer_id","ts","from_owner","to_owner","tier","give","get","give_credits","get_credits","note","status","updated_ts","reason","reasons","sync"];
var PERK_HEAD = ["perk_id","ts","owner","tier","perk","cost","qty","week","player","pos","swap_with","affects","note","status","updated_ts","reason","sync"];
// Credit perks (rules.html → Credit System → Spending Credits). Commish approves every one.
var PERKS = { faab: { name: "Extra FAAB $", cost: 1 }, double: { name: "Double Player Bonus", cost: 10 }, swap: { name: "Matchup Swap", cost: 10 },
  insurance: { name: "Relegation Insurance", cost: 25 }, divswap: { name: "Division Swap", cost: 10 } };
// More → Settings (APP_DESIGN §4b): owner email/phone + opt-in emails, all OFF by default. Contacts live only in the Owners tab.
// Owners tab "texts" = Y only when the owner turned texts on in Settings (commish 12/12: off by default; the desk can load numbers, never the opt-in).
var APP_URL = "https://maffl-commish.github.io/maffl/lab/";
var NOTIFY_KEYS = ["received", "countered", "accepted", "declined", "commish", "perks", "chat", "announce"];
var OWNER_EMAILS = "live"; // who owner emails may reach: "commish" = only the commish, "live" = every owner who turned that email on (12/12: all emails are opt-in)
var NOTIFY_DEFAULT_ON = {}; // emails: all off until the owner turns one on (commish 12/12: phone alerts are the way MAFFL HQ reaches you; no emails or texts unless you opt in)
var PUSH_DEFAULT_OFF = {}; // phone alerts (PUSH_PLAN phase 3): every kind on by default, once the owner allows alerts on a phone
var INSURANCE_CLOSES = new Date("2026-10-01T20:15:00-04:00"), INSURANCE_MAX = 3, REG_WEEKS = 14;
// Double Bonus / Matchup Swap deadline: Thursday 6:00 PM ET of that week, or 1 hour before the week's first game if earlier
// (Wk 12 = Thanksgiving, first game 12:30 PM → 11:30 AM). Week 1 Thursday = Sep 10, 2026.
function perkDeadline_(week) {
  var d = new Date(Date.UTC(2026, 8, 10 + 7 * (week - 1))), dst = d < new Date(Date.UTC(2026, 10, 1));
  var ymd = d.toISOString().slice(0, 10), hm = week === 12 ? "11:30" : "18:00";
  return new Date(ymd + "T" + hm + ":00" + (dst ? "-04:00" : "-05:00"));
}
// Older two-word passphrases (plain SHA-256, ~7,000 possibilities) still verify while this is true. Go-live switch
// (pre-launch review B6): reissue every owner still listed under "old passphrase" on the desk, then set it to false.
var LEGACY_PINS = true;
// 🔐 Go-live (audit 12/12): the commish turns old passphrases off from the desk (Owner access → Turn off old passphrases)
// once every owner has a new one. Script property OLD_PASSPHRASES = "off" wins over LEGACY_PINS; "on" puts them back.
function legacyOn_() { return LEGACY_PINS && prop_("OLD_PASSPHRASES") !== "off"; }
// 🔐 Passphrases retired (commish 12/17: "Remove them"). Sign-in is Google, an emailed code or the commish's Invite link
// (mod_signin). No passphrase is checked anywhere while this is false; phones already signed in keep their device token
// (token_ never used the passphrase), so nobody is signed out. The old pin_hash cells stay in the Sheet, unused.
var PASSPHRASES = false;
// Public GETs take a week number from anyone: only 1–18 counts, so made-up weeks can't skip the caches (audit 12/12).
function wk_(w) { var n = Math.floor(Number(w)); return n >= 1 && n <= 18 ? n : ""; }
// 💤 REEL mode (commish 11/24: REEL waits for the off-season; finish 2026 on classic MAFFL HQ).
//   "live" = everything (owners' app, robots, card lines).
//   "desk" = commish desk only: the tick + daily run do commish jobs (👻 Ghost step, 📰 Pulse headline pick, robot
//            status) and email the commish; nothing posts to owners' chat, no card lines, no owner reminders. The app
//            opens straight to the desk for the commish and shows owners a "resting" screen.
//   "off"  = nothing runs; ?action=health still reports healthy (paused:true) so the uptime monitor stays quiet.
var REEL_MODE = "live";
// 🗓️ Season switch (commish 12/12: REEL changes seasons only when he flips it, never by itself from ESPN's week).
// Script property SEASON = "off" puts every owner's app in off-season mode (Next season screen, off-season reel, 2026
// final on Team) and stops the daily run's owner posts (week wraps, roster moves, waiver bids, Tonight's math, card lines).
// Anything else (or unset) = in season. Flipped from desk → 🗓️ Season (deskAct_ op "season").
function season_() { return String(prop_("SEASON") || "") === "off" ? "off" : "in"; }
// 🗓️ Off-season steps (commish 12/12): the Showdown winners and the posted provisional 2027 divisions, kept in script
// property OFFSEASON as JSON { year, showdown: { U: owner who stayed up, L: owner who went up }, align: { divs: {A:[..]..}, at } }.
// The app works out the moves and the alignment from the rules; the backend keeps what the commish settles and posts.
function offState_() { var o = {}; try { o = JSON.parse(prop_("OFFSEASON") || "{}") || {}; } catch (e) { o = {}; }
  o.year = o.year || 2027; o.showdown = o.showdown || {}; o.align = o.align || null; return o; }
// 🧹 One-time test-data reset (commish 12/11: beta crew out, every test offer, perk, chat, poll, reaction, feedback and
// tap log gone). The 15-min tick runs it once when the Script property TEST_RESET differs from this value.
var TEST_RESET = "2026-12-11";
var MAX_FAILS_PER_HOUR = 60; // league-wide guess limit for passphrase-only sign-in (raised 11/7: phrases now ~6 million, phones use tokens)

// Passphrases are two football words and 3 digits, e.g. GRONK-PISTOL-427 (older ones: two words). Case, spaces and dashes don't matter when typing.
var WORDS_A = ["GRONK","BLITZ","PISTOL","HAIL","WILDCAT","SHOTGUN","NICKEL","DIME","REDZONE","AUDIBLE","SPIKE","LAMBEAU",
  "PYLON","STIFFARM","JUKE","SACK","PICKSIX","ONSIDE","FLEAFLICKER","BOOTLEG","CHEESE","FROZEN","TUNDRA","PRIMETIME",
  "TURKEY","GRIDIRON","TOUCHBACK","FUMBLE","WAIVER","BYEWEEK","SLEEPER","HANDCUFF","FLEX","STACK","BOOM","BUST",
  "MONEYBALL","BULLDOZER","TRUCK","HURDLE","DIVE","BLINDSIDE","GOALLINE","HASHMARK","HUDDLE","ENDZONE","BOMB","COUNTER",
  "BLOCKBUSTER","CHAINGANG","COFFIN","DRAWPLAY","FAIRCATCH","FIRSTDOWN","FOURTHDOWN","HAILMARY","HOTROUTE","JUMBO","KNEEL",
  "LATERAL","MUDDY","PLAYBOOK","POCKET","PUNTRETURN","QBSNEAK","REVERSE","ROOKIE","RUSHER","SCRAMBLE","SNAP","SWEEP",
  "TAILGATE","TRICKPLAY","TWOMINUTE","UPBACK","WISHBONE","ZEBRA","SIDELINE","FACEMASK","CHINSTRAP","SUNDAY","MONDAY"];
var WORDS_B = ["PISTOL","HAMMER","TORNADO","EXPRESS","RAMPAGE","CANNON","THUNDER","STAMPEDE","LIGHTNING","BULLDOG","MACHINE",
  "ROCKET","BLIZZARD","GRIZZLY","HURRICANE","JACKPOT","WRECKER","DYNAMO","PRESSURE","FURY","STALLION","TITAN","VORTEX",
  "COMET","AVALANCHE","RHINO","TANK","SPARTAN","VIKING","OUTLAW","MAVERICK","BANDIT","PANTHER","COBRA","FALCON","GLADIATOR",
  "WARHORSE","JUGGERNAUT","BOOMSTICK","DAGGER","HAYMAKER","SLINGSHOT","BRAWLER","ROCKSLIDE","FIREBALL","SNOWPLOW","MONSOON","GOLIATH",
  "BARRACUDA","BISON","BOBCAT","BRONCO","BUZZSAW","CHAINSAW","CYCLONE","DRAGON","EAGLE","EARTHQUAKE","FREIGHTTRAIN","GATOR",
  "GHOST","HAWK","HYENA","JAGUAR","KRAKEN","LANDSLIDE","LION","MAMMOTH","MONGOOSE","MUSTANG","PHANTOM","PIRATE","PYTHON",
  "RAPTOR","RATTLER","SHARK","SLEDGEHAMMER","SPITFIRE","STORM","TIGER","TOMAHAWK","TYPHOON","WOLF","WOLVERINE","YETI"];
function newPhrase_() {
  var a = WORDS_A[Math.floor(Math.random() * WORDS_A.length)], b;
  do { b = WORDS_B[Math.floor(Math.random() * WORDS_B.length)]; } while (b === a);
  return a + "-" + b + "-" + (100 + Math.floor(Math.random() * 900)); // + 3 digits: ~6 million phrases
}
function normPin_(pin) { return String(pin || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }

// ---------------------------------------------------------------- HTTP
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === "summary") { // public counts: cached a minute so anonymous calls can't keep the Sheet busy
      var pc = CacheService.getScriptCache(); p.week = wk_(p.week); var pk = "pubsum:" + p.week, hit = pc.get(pk); if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
      var pub = JSON.stringify(summary_(p.week, null)); try { pc.put(pk, pub, 60); } catch (e) {} return ContentService.createTextOutput(pub).setMimeType(ContentService.MimeType.JSON); }
    if (p.action === "live") { try { return json(live_(p.tier, wk_(p.week))); } catch (err) { return json({ ok: false, setup: /^SETUP/.test(String(err.message)), error: String(err.message).replace(/^SETUP: /, "") }); } } // public counts only; private data needs POST + a signed-in phone
    if (p.action === "rosters") { try { return json(rosters_(p.tier)); } catch (err) { return json({ ok: false, setup: /^SETUP/.test(String(err.message)), error: String(err.message).replace(/^SETUP: /, "") }); } } // what ESPN shows on each roster (public to the league anyway)
    if (p.action === "daily") { need_("daily"); return json(DAILY.view()); } // scores, standings, Coach, Survivor, moves, card lines (league-public)
    if (p.action === "ledger") return json({ ok: true, mode: syncMode_(), rows: ledger_(p.mode === "live" ? "live" : p.mode === "test" ? "test" : syncMode_()) }); // credit moves are public anyway
    if (p.action === "espntest") return json(JSON.parse(PropertiesService.getScriptProperties().getProperty("ESPN_WTEST_RESULT") || '{"ok":false,"pending":true}')); // ESPN write test result (test league only)
    if (p.action === "schedpeek") { try { return json(schedPeek_()); } catch (err) { return json({ ok: false, error: String(err.message || err) }); } } // ESPN schedule shape, Week 12+ (read-only)
    if (p.action === "health") return json(health_()); // uptime monitor: keyword "healthy":true (review §6)
    if (p.action === "owners") return json({ ok: true, owners: owners_().map(function (o) { return { owner: o.owner, team: o.team, tier: o.tier, hasPin: !!o.pin_hash }; }) });
    return json({ ok: true, version: VERSION, logic: "repo" });
  } catch (err) { return json({ ok: false, error: String(err) }); }
}

// 🩺 Health (pre-launch review, observability): one cheap public call an uptime monitor can poll every 5 minutes.
// healthy = this code loaded and the 15-minute robot ran in the last 40 minutes. No private data.
function health_() {
  var age = function (k) { try { var a = JSON.parse(prop_(k) || "{}").at; return a ? Math.round((Date.now() - new Date(a).getTime()) / 6e4) : null; } catch (e) { return null; } };
  var tick = age("LAST_TICK"), daily = age("LAST_DAILY"), sync = {}; try { sync = JSON.parse(prop_("LAST_SYNC") || "{}"); } catch (e) {}
  var mail = null; try { mail = MailApp.getRemainingDailyQuota(); } catch (e) {}
  if (REEL_MODE === "off") return { ok: true, healthy: true, paused: true, version: VERSION, tickMin: tick, dailyMin: daily };
  // Audit 12/12: the daily run (5 AM + 5 PM ET) counts too. More than 13½ hours since the last one, or a run that
  // died and won't be retried (dailyStuck_), means not healthy, so the uptime monitor tells the commish.
  var stuck = false; try { need_("daily"); stuck = dailyStuck_(); } catch (e) {}
  var dailyOk = (daily === null || daily <= 810) && !stuck, healthy = tick !== null && tick <= 40 && dailyOk;
  if (!healthy) try { var hc = CacheService.getScriptCache(); if (!hc.get("healthwarn")) { hc.put("healthwarn", "1", 21600);
    alertMail_("MAFFL HQ health check failed: " + (tick === null || tick > 40 ? "the 15-minute robot last ran " + (tick === null ? "never" : tick + " min ago") + ". Check Apps Script → Triggers. " : "") + (dailyOk ? "" : stuck ? "today's daily run died and won't retry on its own. " : "the daily run last ran " + Math.round(daily / 60) + " hours ago.")); } } catch (e) {}
  return { ok: true, healthy: healthy, version: VERSION, tickMin: tick, dailyMin: daily, dailyStuck: stuck, syncOk: sync.ok !== false, mailLeft: mail };
}

// Body is sent as text/plain JSON (avoids a CORS preflight from GitHub Pages).
function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json({ ok: false, error: "bad json" }); }
  // Reads that change nothing (summary, inbox) skip the script lock, so one owner's slow call never queues the
  // whole league behind it. (Until 12/17 a phone still holding a passphrase got its token back with the summary.)
  if (LOCK_FREE[b.action]) {
    var fast = auth_(b.owner, b.pin);
    if (!fast.ok) return json(fast);
    try {
      if (b.action === "chat") return json(chat_(fast, b)); // marks the room read with a short lock of its own (markRead_)
      if (b.action !== "summary") return json({ ok: true, chat: inbox_(fast) });
      var sum = summary_(b.week, fast.owner); if (fast.viaPhrase) sum.token = token_(fast.viaPhrase);
      return json(sum);
    } catch (err) { return json({ ok: false, error: String(err) }); }
  }
  // Reads and appends that never read-modify-write a row skip the lock too (review F2: one lock serialized everything).
  if (NO_LOCK[b.action]) { try { return json(route_(b)); } catch (err) { return json({ ok: false, error: String(err) }); } }
  // "Run daily now" can take minutes of ESPN calls: run it outside the lock (it only writes its own tabs), like the tick does.
  if (b.action === "deskact" && (b.op === "sched" || b.op === "plan" || b.op === "espnhub" || b.op === "fix" || b.op === "fixfind")) return json(withAuth_(b, function (o) { return !o.commish ? { ok: false, error: "Commish only" } : b.op === "plan" ? plan_(o, b) : b.op === "espnhub" ? espnHub_(o) : b.op === "fix" ? fix_(o, b) : b.op === "fixfind" ? fixFind_(o, b) : sched_(o, b); })); // 🗓️🏁🏈 read-only ESPN pulls: no lock
  if (b.action === "deskact" && b.op === "daily") return json(withAuth_(b, function (o) { return o.commish ? dailyOnce_("button") : { ok: false, error: "Commish only" }; }));
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (err) { return json({ ok: false, busy: true, error: "The league server is busy. Try again in a few seconds." }); }
  try { return json(route_(b)); }
  catch (err) { return json({ ok: false, error: String(err) }); }
  finally { lock.releaseLock(); }
}
function route_(b) {
    switch (b.action) {
      case "login":   return (login_(b.owner, b.pin));
      case "request": return (request_(b.owner, b.note));
      case "gsignin": case "codesend": case "codecheck": case "claim": case "claimstatus": case "claimpeek": return signin_(b); // 🔐 mod_signin
      case "react":   return (withAuth_(b, function (o) { return /[<>]/.test(String(b.emoji || "")) ? { ok: false, error: "Pick an emoji" } : log_(o.owner, "react", b.ref, b.emoji, b.week, b.on ? "on" : "off"); })); // the value is shown to other owners: never markup
      case "vote":    return (withAuth_(b, function (o) { return vote_(o.owner, b.poll, b.choice, b.week); }));
      case "summary": return (withAuth_(b, function (o) { return summary_(b.week, o.owner); }));
      case "block":   return (withAuth_(b, function (o) { return log_(o.owner, "block", b.player, b.on ? "on" : "off", "", String(b.note || "").slice(0, 80)); }));
      case "offer":   return (withAuth_(b, function (o) { return offer_(o, b); }));
      case "respond": return (withAuth_(b, function (o) { return respond_(o, b.offer_id, b.decision, !!b.counter); }));
      case "commish": return (withAuth_(b, function (o) { return commish_(o, b.offer_id, b.decision, b.reason); }));
      case "perk":    return (withAuth_(b, function (o) { return perk_(o, b); }));
      case "perkact": return (withAuth_(b, function (o) { return perkAct_(o, b.perk_id, b.decision, b.reason); }));
      case "settings": return (withAuth_(b, function (o) { return settings_(o); }));
      case "savesettings": return (withAuth_(b, function (o) { return saveSettings_(o, b); }));
      case "resync":  return (withAuth_(b, function (o) { return o.commish ? pushLedger_() : { ok: false, error: "Commish only" }; }));
      case "chat":     return (withAuth_(b, function (o) { return chat_(o, b); }));
      case "chatsend": return (withAuth_(b, function (o) { return chatSend_(o, b); }));
      case "chatmod":  return (withAuth_(b, function (o) { return chatMod_(o, b); }));
      case "board":    return (withAuth_(b, board_));
      case "inbox":    return (withAuth_(b, function (o) { return { ok: true, chat: inbox_(o) }; }));
      case "desk":     return (withAuth_(b, function (o) { return o.commish ? desk_(o) : { ok: false, error: "Commish only" }; }));
      case "deskact":  return (withAuth_(b, function (o) { return o.commish ? deskAct_(o, b) : { ok: false, error: "Commish only" }; }));
      case "feedback": return (withAuth_(b, function (o) { return feedback_(o, b); }));
      case "taplog":   return (withAuth_(b, function (o) { return tapLog_(o, b); }));
      case "track":    return (withAuth_(b, function (o) { return track_(o, b); })); // 👀 what owners open + tap (mod_social)
      case "usage":    return (withAuth_(b, function (o) { return usage_(o, b); })); // 👀 desk Usage page (commish only)
      case "botpost":  return (botPost_(b));
      case "putlines": return (putLines_(b));
      case "pulseopts": return (pulseOpts_(b));
      case "pushcfg":  return (pushCfg_(b)); // 🔔 push.yml (DESK_KEY)
      case "pushkey":  return (withAuth_(b, function (o) { return pushKey_(o); }));
      case "pushsub":  return (withAuth_(b, function (o) { return pushSub_(o, b); }));
      default:        return { ok: false, error: "unknown action" };
    }
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------------------------------------------------------------- data helpers
// Each web request evaluates this file fresh, so MEMO_ lives for one request: a tab is read from the Sheet once
// per call (summary used to read Owners five times). Asking for a tab with sheet_() (every write does) drops its memo.
var MEMO_ = {};
function sheet_(name) { delete MEMO_[name]; return sheetGet_(name); }
function sheetGet_(name) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh && name === "Offers") { sh = ss.insertSheet("Offers"); sh.appendRow(OFFER_HEAD); sh.setFrozenRows(1); }
  if (!sh && name === "Perks") { sh = ss.insertSheet("Perks"); sh.appendRow(PERK_HEAD); sh.setFrozenRows(1); }
  if (sh && name === "Offers" && sh.getLastColumn() < OFFER_HEAD.length) sh.getRange(1, 1, 1, OFFER_HEAD.length).setValues([OFFER_HEAD]); // add new columns
  if (sh && name === "Perks" && sh.getLastColumn() < PERK_HEAD.length) sh.getRange(1, 1, 1, PERK_HEAD.length).setValues([PERK_HEAD]);
  if (!sh && name === "Chat") { sh = ss.insertSheet("Chat"); sh.appendRow(CHAT_HEAD); sh.setFrozenRows(1); }
  if (!sh && name === "Reads") { sh = ss.insertSheet("Reads"); sh.appendRow(READS_HEAD); sh.setFrozenRows(1); }
  if (!sh && name === "Feedback") { sh = ss.insertSheet("Feedback"); sh.appendRow(FB_HEAD); sh.setFrozenRows(1); }
  if (!sh && name === "TapLog") { sh = ss.insertSheet("TapLog"); sh.appendRow(TAP_HEAD); sh.setFrozenRows(1); }
  if (!sh && name === "Usage") { sh = ss.insertSheet("Usage"); sh.appendRow(USAGE_HEAD); sh.setFrozenRows(1); }
  return sh;
}
function rows_(name) {
  if (!MEMO_[name]) {
    var v = sheetGet_(name).getDataRange().getValues(), head = v.shift();
    MEMO_[name] = v.map(function (r, i) {
      var o = { _row: i + 2, _blank: r.join("") === "" }; head.forEach(function (h, k) { o[h] = r[k]; }); return o;
    }).filter(function (o) { return !o._blank; });
  }
  return MEMO_[name].map(function (o) { return Object.assign({}, o); }); // copies: callers may change their rows
}
function norm_(s) { return String(s || "").replace(/\s*\/\s*/g, "/").trim().toLowerCase(); }
function owners_() { return rows_("Owners"); }
function ownerRow_(owner) { var n = norm_(owner); return owners_().filter(function (o) { return norm_(o.owner) === n; })[0]; }
// Passphrase hashes. New ones (setPhrase_) are "h2:" + HMAC-SHA256 with a secret pepper kept in Script Properties, so the
// Sheet alone can't be used to test guesses. Older plain SHA-256 hashes still verify until the commish issues a new phrase.
function hex_(bytes) { return bytes.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join(""); }
// Script properties, read once per request (Properties reads are capped at 50,000 a day; every poll used to read several).
var PROPS_ = null;
function prop_(k) { if (!PROPS_) PROPS_ = PropertiesService.getScriptProperties().getProperties(); return PROPS_[k] == null ? null : PROPS_[k]; }
function setProp_(k, v) { PropertiesService.getScriptProperties().setProperty(k, v); if (PROPS_) PROPS_[k] = v; }
// The pepper is also kept in the script cache (6 h), so the chat / inbox polls don't read Properties at all.
function pepper_(make) {
  var c = CacheService.getScriptCache(), k = c.get("pin_pepper");
  if (!k) { k = prop_("PIN_PEPPER"); if (!k && make) { k = Utilities.getUuid() + Utilities.getUuid(); setProp_("PIN_PEPPER", k); } if (k) c.put("pin_pepper", k, 21600); }
  return k || "";
}
function hmac_(text, key) { return hex_(Utilities.computeHmacSha256Signature(text, key)); }
function hashV1_(salt, pin) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ":" + normPin_(pin))); }
function hash_(salt, pin) { return "h2:" + hmac_(salt + ":" + normPin_(pin), pepper_(true)); }
function pinOk_(o, pin) {
  if (!PASSPHRASES) return false; // retired 12/17
  var h = String(o.pin_hash || ""); if (!h || !normPin_(pin)) return false;
  if (h.indexOf("h2:") !== 0) return legacyOn_() && hashV1_(o.salt, pin) === h;
  var k = pepper_(false); return !!k && "h2:" + hmac_(o.salt + ":" + normPin_(pin), k) === h;
}
// Device token: handed out at sign-in and kept on the phone instead of the passphrase. Tied to the owner's salt, so a
// new passphrase signs every old device out. Checking it writes nothing and is never rate-limited.
// "tokv" (optional, mod_signin unlink) signs a team's phones out without touching its passphrase; empty = the old token.
function tokSeed_(o) { return "tok:" + o.salt + (o.tokv ? ":" + o.tokv : "") + ":" + norm_(o.owner); }
function token_(o) { return "t." + hmac_(tokSeed_(o), pepper_(true)).slice(0, 40); }
function tokenOk_(o, t) { var k = pepper_(false); return !!k && !!o.salt && String(t) === "t." + hmac_(tokSeed_(o), k).slice(0, 40); }
// Never let typed text become a Sheet formula: a string starting with = + - @ is stored with a leading ' (as text).
function safe_(s) { s = String(s == null ? "" : s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function cells_(row) { return row.map(function (v) { return typeof v === "string" ? safe_(v) : v; }); }
function setCell_(name, row, header, value) {
  var sh = sheet_(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.getRange(row, head.indexOf(header) + 1).setValue(typeof value === "string" ? safe_(value) : value);
}

// ---------------------------------------------------------------- auth
// One way in since 12/17: a device token (every call from a signed-in phone; handed out by mod_signin after Google, an
// emailed code or an invite). Until then a passphrase also worked; with PASSPHRASES = true the notes below apply again.
// Wrong tokens and wrong passphrases never lock an owner out for good (anyone could do that to anyone). Instead:
//  · passphrase-only sign-in: MAX_FAILS_PER_HOUR wrong guesses league-wide pauses passphrase checks for the hour
//    (signed-in phones keep working on their tokens) and alerts the commish;
//  · owner + passphrase: OWNER_FAILS wrong per owner per hour, then that owner's passphrase checks pause for the hour.
// The commish can still lock someone by hand (Owners "locked" = Y).
var OWNER_FAILS = 3, LOCK_FREE = { summary: 1, inbox: 1, chat: 1 }, NO_LOCK = { login: 1, board: 1, settings: 1, desk: 1, react: 1, track: 1, usage: 1, codesend: 1, claimpeek: 1 }; // codesend: cache + mail only; claimpeek: a read
function me_(o) { return { ok: true, owner: o.owner, team: o.team, tier: o.tier, commish: String(o.is_commish) === "Y" }; }
function signedOut_(msg) { return { ok: false, auth: false, error: msg || "You've been signed out. Sign in again." }; }
var RETIRED_ = "Passphrases are retired. Sign in with Google or an emailed code.";
function loginByPhrase_(pin) {
  var cache = CacheService.getScriptCache(), fails = Number(cache.get("fails") || 0);
  if (fails >= MAX_FAILS_PER_HOUR) return { ok: false, paused: true, error: "Too many wrong tries league-wide, so sign-in needs your name too for a bit. Pick your name and try again." }; // review F6: the app then signs in by name (3 tries an hour per owner)
  if (normPin_(pin).length < 4) return { ok: false, error: "Type your passphrase" };
  var hit = owners_().filter(function (o) { return String(o.locked) !== "Y" && pinOk_(o, pin); })[0];
  if (!hit) {
    cache.put("fails", String(fails + 1), 3600);
    if (fails + 1 === MAX_FAILS_PER_HOUR) { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "MAFFL HQ: sign-in guesses paused",
      MAX_FAILS_PER_HOUR + " wrong passphrases in the last hour. New sign-ins are paused for an hour (signed-in phones keep working). If that wasn't owners fumbling, consider issuing new passphrases.");
      deskPost_("alert", MAX_FAILS_PER_HOUR + " wrong passphrases in the last hour, so new sign-ins are paused for an hour. Signed-in phones keep working. If that wasn't owners fumbling, issue new passphrases.", "", "GUESSES"); }
    return { ok: false, error: "That passphrase doesn't match anyone" };
  }
  return me_(hit);
}
// Write-free check (safe outside the script lock). Returns the signed-in owner, or { ok:false, … }.
function auth_(owner, pin) {
  if (!owner) return signedOut_("Sign in first.");
  var o = ownerRow_(owner);
  if (!o) return { ok: false, auth: false, error: "Unknown owner" };
  if (String(o.locked) === "Y") return signedOut_("Locked by the commish. Text him.");
  if (/^t\./.test(String(pin || ""))) return tokenOk_(o, pin) ? me_(o) : signedOut_();
  if (!PASSPHRASES) return signedOut_(); // 🔐 retired 12/17: only a device token (Google / emailed code / invite) gets in
  var cache = CacheService.getScriptCache(), key = "of:" + norm_(o.owner), n = Number(cache.get(key) || 0);
  if (n >= OWNER_FAILS) return signedOut_("Too many wrong tries. Wait an hour, or text the commish.");
  if (!o.pin_hash) return signedOut_("No passphrase yet. Request one on the sign-in screen.");
  if (pinOk_(o, pin)) { var r = me_(o); r.viaPhrase = o; return r; }
  cache.put(key, String(n + 1), 3600);
  return signedOut_("That passphrase didn't work. Sign in again.");
}
function login_(owner, pin) {
  if (!PASSPHRASES) return { ok: false, retired: true, error: RETIRED_ }; // 🔐 12/17
  var r = owner ? auth_(owner, pin) : loginByPhrase_(pin);
  if (!r.ok) return r;
  var o = r.viaPhrase || ownerRow_(r.owner); delete r.viaPhrase;
  r.token = token_(o); // the phone keeps this instead of the passphrase
  if (typeof firstSeen_ === "function") firstSeen_(o, "passphrase", ""); // 👋 mod_signin: first sign-in email to the commish
  return r;
}
function withAuth_(b, fn) {
  var r = auth_(b.owner, b.pin);
  if (!r.ok) return r;
  delete r.viaPhrase;
  return fn(r);
}

// ---------------------------------------------------------------- writes
function log_(owner, type, ref, value, week, meta) {
  if (!ref) return { ok: false, error: "missing ref" };
  sheet_("Events").appendRow(cells_([new Date(), String(owner || ""), String(type || ""), String(ref).slice(0, 120), String(value || "").slice(0, 40), week || "", String(meta || "")]));
  return { ok: true };
}
function vote_(owner, poll, choice, week) {
  var p = rows_("Polls").filter(function (x) { return String(x.poll_id) === String(poll); })[0];
  if (!p || String(p.active) !== "Y") return { ok: false, error: "Poll is closed" };
  if (p["closes (ISO)"] && new Date() > new Date(p["closes (ISO)"])) return { ok: false, error: "Poll is closed" };
  if (rows_("Events").some(function (e) { return e.type === "vote" && String(e.ref) === String(poll) && norm_(e.owner) === norm_(owner); }))
    return { ok: false, error: "Your vote is in. Votes can't be changed." }; // commish 11/7: one vote per owner per poll
  return log_(owner, "vote", poll, choice, week, "");
}
function request_(owner, note) {
  if (!PASSPHRASES) return { ok: false, retired: true, error: RETIRED_ }; // 🔐 12/17: nothing to request any more
  var o = ownerRow_(owner);
  if (!o) return { ok: false, error: "Pick your name from the list" };
  var dayAgo = Date.now() - 864e5, v = sheet_("Requests").getDataRange().getValues(), recent = 0; // by position: ts, owner (header names vary)
  for (var i = 1; i < v.length; i++) if (norm_(v[i][1]) === norm_(o.owner) && new Date(v[i][0]).getTime() > dayAgo) recent++;
  if (recent >= 3) return { ok: false, error: "Already requested. The commish will text you." };
  sheet_("Requests").appendRow(cells_([new Date(), o.owner, String(note || "").slice(0, 300), "OPEN", "", ""]));
  var cache = CacheService.getScriptCache(), sentHr = Number(cache.get("reqmail") || 0); // at most 10 request emails an hour (the desk still gets every one)
  if (sentHr < 10 && mailLeft_() >= 35) try { cache.put("reqmail", String(sentHr + 1), 3600); var to = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(to, "MAFFL HQ: passphrase request from " + o.owner,
    o.owner + " (" + o.team + ") asked for their PIN.\n\nNote: " + (note || "—") +
    "\n\nTo finish: open the MAFFL HQ App Sheet → MAFFL menu → Set / reset a passphrase, text it to them, then MAFFL → Mark request done.\n" +
    SpreadsheetApp.getActive().getUrl()); } catch (e) {}
  deskPost_("access", String(note || "").slice(0, 300), o.owner, "REQUEST");
  return { ok: true };
}

// ---------------------------------------------------------------- settings + contacts (§4b)
function ensureCol_(name, header) {
  var sh = sheet_(name), last = sh.getLastColumn(), head = sh.getRange(1, 1, 1, last).getValues()[0];
  if (head.indexOf(header) < 0) sh.getRange(1, last + 1).setValue(header);
}
function prefs_(o) {
  var p = {}; try { p = JSON.parse((o && o.notify) || "{}"); } catch (e) {}
  var out = {}; NOTIFY_KEYS.forEach(function (k) { out[k] = (k in p) ? p[k] === true : !!NOTIFY_DEFAULT_ON[k]; }); return out;
}
// 🔔 Phone alert kinds (same keys as the emails), Owners column "push" (JSON). Missing = on.
function pushPrefs_(o) {
  var p = {}; try { p = JSON.parse((o && o.push) || "{}"); } catch (e) {}
  var out = {}; NOTIFY_KEYS.forEach(function (k) { out[k] = (k in p) ? p[k] === true : !PUSH_DEFAULT_OFF[k]; }); return out;
}
function settings_(me) {
  var o = ownerRow_(me.owner); if (!o) return { ok: false, error: "Unknown owner" };
  return { ok: true, email: String(o.email || ""), phone: String(o.phone || ""), texts: String(o.texts || "") === "Y", notify: prefs_(o), push: pushPrefs_(o), phones: (pushSubs_()[o.owner] || []).length, keys: NOTIFY_KEYS, handle: handles_()[o.owner] || "" };
}
function saveSettings_(me, b) {
  var email = String(b.email || "").trim().slice(0, 120), digits = String(b.phone || "").replace(/\D/g, "");
  if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
  var list = email ? email.split(/[,;\s]+/).filter(String) : []; // co-owned teams: up to 2 addresses, comma-separated
  if (list.length > 2) return { ok: false, error: "Two emails at most" };
  if (list.some(function (e) { return !/^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(e); })) return { ok: false, error: "That email doesn't look right" };
  email = list.join(", ");
  if (digits && digits.length !== 10) return { ok: false, error: "Phone needs 10 digits" };
  var n = {}, any = false; NOTIFY_KEYS.forEach(function (k) { n[k] = !!(b.notify || {})[k]; any = any || (n[k] && !NOTIFY_DEFAULT_ON[k]); });
  if (any && !email) return { ok: false, error: "Add your email to turn on emails" };
  if (b.handle != null) { var he = setHandle_(me, b.handle); if (he) return { ok: false, error: he }; } // 🏷️ @handle (commish 11/9)
  var pu = null; if (b.push && typeof b.push === "object") { pu = {}; NOTIFY_KEYS.forEach(function (k) { pu[k] = b.push[k] !== false; }); }
  ["email", "phone", "notify", "texts"].concat(pu ? ["push"] : []).forEach(function (h) { ensureCol_("Owners", h); });
  var o = ownerRow_(me.owner);
  if (b.texts != null) setCell_("Owners", o._row, "texts", b.texts === true && digits ? "Y" : ""); // 📱 texts opt-in: off until the owner turns it on (commish 12/12); no number = off
  setCell_("Owners", o._row, "email", email);
  setCell_("Owners", o._row, "phone", digits ? "'" + digits : ""); // keep it text in the Sheet
  setCell_("Owners", o._row, "notify", JSON.stringify(n));
  if (pu) setCell_("Owners", o._row, "push", JSON.stringify(pu));
  log_(me.owner, "settings", "settings", "saved", "", NOTIFY_KEYS.filter(function (k) { return n[k]; }).join(",")); // no contact data in Events
  return settings_(me);
}
// Signed-in owners only (summary POST): every owner's email + phone. Never on the public GET.
function contacts_() {
  return owners_().filter(function (o) { return o.email || o.phone; }).map(function (o) {
    return { owner: o.owner, email: String(o.email || "").trim(), phone: String(o.phone || "").replace(/\D/g, "") }; });
}

// ---------------------------------------------------------------- reads
// Reaction counts per ref, which ones this owner has on, and poll tallies.
function summary_(week, owner) {
  var ev = rows_("Events").filter(function (e) { return !week || String(e.week) === String(week); });
  var state = {}; // owner|ref|emoji -> on/off (last write wins)
  var votes = {}; // poll|owner -> choice
  ev.forEach(function (e) {
    if (e.type === "react") state[norm_(e.owner) + "|" + e.ref + "|" + e.value] = e.meta === "on";
    if (e.type === "vote") votes[e.ref + "|" + norm_(e.owner)] = e.value;
  });
  var counts = {}, mine = {}, who = {}, display = {};
  owners_().forEach(function (o) { display[norm_(o.owner)] = o.owner; });
  Object.keys(state).forEach(function (k) {
    if (!state[k]) return;
    var p = k.split("|"), ref = p.slice(1, -1).join("|"), emo = p[p.length - 1];
    counts[ref] = counts[ref] || {}; counts[ref][emo] = (counts[ref][emo] || 0) + 1;
    if (ref.indexOf(":quiz:") < 0) { who[ref] = who[ref] || {}; (who[ref][emo] = who[ref][emo] || []).push(display[p[0]] || p[0]); } // quiz picks stay anonymous
    if (owner && p[0] === norm_(owner)) { mine[ref] = mine[ref] || {}; mine[ref][emo] = true; }
  });
  var tallies = {}, myVotes = {};
  Object.keys(votes).forEach(function (k) {
    var p = k.split("|"), poll = p[0]; tallies[poll] = tallies[poll] || {};
    tallies[poll][votes[k]] = (tallies[poll][votes[k]] || 0) + 1;
    if (owner && p[1] === norm_(owner)) myVotes[poll] = votes[k];
  });
  var polls = rows_("Polls").filter(function (p) { return String(p.active) === "Y" && (!week || String(p.week) === String(week)); })
    .map(function (p) { return { id: p.poll_id, week: p.week, q: p.question, options: p["options (separate with |)"], closes: p["closes (ISO)"], tier: p.tier || "" }; });
  var t = trades_(owner);
  var meRow = owner ? ownerRow_(owner) : null, pk = perks_(owner);
  var last = {}; try { last = JSON.parse(prop_("LAST_SYNC") || "{}"); } catch (e) {}
  return { ok: true, handles: (function () { try { return handles_(); } catch (e) { return {}; } })(), contacts: owner ? contacts_() : [], perks: pk.perks, dpbAll: (function () { try { return dpbPublic_(); } catch (e) { return []; } })(), insuranceLeft: pk.insuranceLeft, moves: pendingMoves_(), sync: { mode: syncMode_(), last: last }, counts: counts, mine: mine, who: who, tallies: tallies, myVotes: myVotes, polls: polls, offers: t.offers, block: t.block, deadline: TRADE_DEADLINE.toISOString(),
    mode: REEL_MODE, season: season_(), off: offState_(), commish: !!(meRow && String(meRow.is_commish) === "Y"), tour: meRow && meRow.tour ? String(meRow.tour) : "", chat: meRow ? inbox_(meRow) : null };
}

// ---------------------------------------------------------------- extra modules (room past the 95 KB cache limit)
// need_("daily") fetches _ops/apps-script/daily.js from main (cached 5 min) and evaluates it in THIS scope, so it can use
// every helper here. Modules export by filling their object (DAILY). Pushing daily.js = deploying it, like logic.js.
var DAILY = {}, MODS_ = {};
function need_(name) {
  if (MODS_[name]) return; var c = CacheService.getScriptCache(), k = "mod_" + name, src = c.get(k);
  if (!src) { var r = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/_ops/apps-script/" + name + ".js?t=" + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200 && compiles_(r.getContentText())) { src = r.getContentText(); if (src.length < 95000) { c.put(k, src, 300); c.put("mod_last_" + name, src, 21600); } }
    else { src = c.get("mod_last_" + name); if (!src) throw new Error("Couldn't load " + name + ".js (" + r.getResponseCode() + ")"); badPush_(name, r); } } // GitHub hiccup or a push that won't compile: last good copy (6 h)
  eval(src); MODS_[name] = 1;
}
// ---------------------------------------------------------------- commish menu
function pickOwner_(title) {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt(title, "Owner name exactly as in the Owners tab:", ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  var o = ownerRow_(r.getResponseText());
  if (!o) { ui.alert("No owner named \"" + r.getResponseText() + "\"."); return null; }
  return o;
}
function menuSetPin() {
  if (!PASSPHRASES) { SpreadsheetApp.getUi().alert("Passphrases are retired (12/17). Owners sign in with Google or an emailed code. To get someone in, open the app's desk → Owner access → 📨 Invite."); return; }
  var ui = SpreadsheetApp.getUi(), o = pickOwner_("Set / reset a passphrase");
  if (!o) return;
  if (o.pin_hash && ui.alert("Replace " + o.owner + "'s existing passphrase?", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var pin = setPhrase_(o);
  ui.alert("Passphrase for " + o.owner + ":\n\n" + pin + "\n\nText it to them now. It isn't stored anywhere, so this is the only time you'll see it.");
}
function menuRequestDone() {
  var sh = SpreadsheetApp.getActiveSheet(), ui = SpreadsheetApp.getUi();
  if (sh.getName() !== "Requests") { ui.alert("Go to the Requests tab and select the request's row first."); return; }
  var row = sh.getActiveRange().getRow(); if (row < 2) return;
  sh.getRange(row, 4, 1, 2).setValues([["DONE", new Date()]]);
}
function menuUnlock() {
  var o = pickOwner_("Unlock an owner"); if (!o) return;
  setCell_("Owners", o._row, "failed_tries", 0); setCell_("Owners", o._row, "locked", ""); CacheService.getScriptCache().remove("of:" + norm_(o.owner));
  SpreadsheetApp.getUi().alert(o.owner + " is unlocked.");
}

// ---------------------------------------------------------------- parts: the rest of the backend, in this same scope
// logic.js is the CORE (routing, data helpers, sign-in, settings, the summary read, the commish menu). The other parts live
// next to it as mod_*.js and are evaluated HERE, inside this same function scope, so every function stays callable by plain
// name across files (no namespaces, no rewrites). Why: Apps Script caches one file only while it's under 95 KB, and
// logic.js had grown to 91 KB. Each part is cached under this VERSION (bump VERSION when you change any part, so the
// change and the core load together) and a last good copy is kept 6 h, so a GitHub hiccup doesn't take sign-in down.
// ⚡ (commish 12/13, slow app open) The VERSION-keyed copy is kept 6 h, not 5 min: a part can only change with a VERSION
// bump, and a new VERSION is a new key, so nothing goes stale. Before, every call after 5 quiet minutes fetched all six
// parts from GitHub one after another before it could answer (the summary behind the desk button included).
// A part pushed WITHOUT a VERSION bump now waits up to 6 h to go live: always bump.
// daily.js stays lazy (need_("daily")). Keep every file under ~90 KB.
var PARTS = ["mod_trades", "mod_espn", "mod_social", "mod_desk", "mod_sched", "mod_offseason", "mod_signin"];
// Pre-launch review B4: a part with a syntax error used to be cached as the "last good" copy and then take sign-in down.
// Now it's compiled (not run) first; a broken one is skipped and the last good copy (6 h) is used instead.
function compiles_(src) { try { new Function(src); return true; } catch (e) { return false; } }
function badPush_(name, r) { // tell the commish once an hour; he can't see Apps Script logs from his phone
  if (!r || r.getResponseCode() !== 200) return; var c = CacheService.getScriptCache(); if (c.get("badpush_" + name)) return; c.put("badpush_" + name, "1", 3600);
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "MAFFL HQ: " + name + ".js on main doesn't compile", "The backend is running the last good copy of " + name + ".js (kept 6 hours). Revert or fix the last push to _ops/apps-script/" + name + ".js."); } catch (e) {}
}
function parts_() {
  var c = CacheService.getScriptCache(), out = [];
  PARTS.forEach(function (p) {
    var k = "part_" + p + "@" + VERSION, src = c.get(k);
    if (!src) {
      var r = null; try { r = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/_ops/apps-script/" + p + ".js?t=" + Date.now(), { muteHttpExceptions: true }); } catch (e) {}
      if (r && r.getResponseCode() === 200 && compiles_(r.getContentText())) { src = r.getContentText(); if (src.length < 95000) { c.put(k, src, 21600); c.put("part_last_" + p, src, 21600); } }
      else { src = c.get("part_last_" + p); if (!src) throw new Error("Couldn't load " + p + ".js (" + (r ? r.getResponseCode() : "network") + ")"); badPush_(p, r); }
    }
    out.push(src);
  });
  return out.join("\n;\n");
}
eval(parts_()); // direct eval at the top level of this scope: the parts' functions and vars join it

// ---------------------------------------------------------------- exports for the loader
M.VERSION = VERSION;
M.doGet = doGet;
M.doPost = doPost;
M.menuSetPin = menuSetPin;
M.menuRequestDone = menuRequestDone;
M.menuUnlock = menuUnlock;
M.tick = function () { return REEL_MODE === "off" ? { ok: true, paused: true } : tick(); };
