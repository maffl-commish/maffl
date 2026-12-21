// MAFFL HQ backend part: 🔐 sign in with Google or an emailed code, and claim your team (commish 12/15).
// Evaluated inside logic.js's scope (see PARTS), so it uses the core's helpers by plain name. Since 12/17 this is the only way in (passphrases retired).
// Design: _ops/docs/APP_DESIGN.md §4d.
//  · Google: the app sends the phone to Google's own sign-in page (a full-page trip, no popup: Home-Screen apps on iPhone
//    break popups) and Google sends it back with an ID token. Google's tokeninfo endpoint checks the token's signature and
//    expiry; we check it was made for MAFFL HQ's client ID, the email is verified, the nonce is this phone's, and it's
//    used once.
//  · Email code: 6 digits, 10 minutes, one use, 5 tries. Only a peppered hash is kept, in the script cache. It's sent from
//    the commish's Gmail (the backend runs as him), at most 3 per address an hour and 40 an hour league-wide.
//  · A "linked" email signs straight in (Owners column "logins": lower case, comma-separated, up to 4 per team, so
//    co-owners and a second address fit). An email that isn't linked yet claims a team: with the commish's invite link
//    (one code per team, 14 days) or an address already on file for that team (Owners "email"), it links at once;
//    otherwise the claim waits on the desk (🙋 Team claims) for the commish's Approve.
//  · The phone gets the same device token the old passphrase sign-in gave (token_), so everything else in the app is unchanged.
var GOOGLE_CLIENT_ID = prop_("GOOGLE_CLIENT_ID") || "649366292906-nrlv7p9shcu4e6ovu1hknjng3uhqkr29.apps.googleusercontent.com"; // Google Auth Platform → Clients → the Web client. Not a secret. Empty = Google sign-in off.
// Set it in the lab page (GOOGLE_CLIENT_ID) and in Apps Script → Project Settings → Script properties (same name).
var CLAIM_HEAD = ["claim_id", "ts", "owner", "email", "how", "status", "decided_ts", "key_hash"];
var LOGINS_MAX = 4, INVITE_DAYS = 14, CODE_MIN = 10, CODE_TRIES = 5, CODES_PER_EMAIL = 3, CODES_PER_HOUR = 40, CLAIMS_OPEN_MAX = 30;
var SIGNIN_ACTIONS = { gsignin: 1, codesend: 1, codecheck: 1, claim: 1, claimstatus: 1, claimpeek: 1 };

function emailNorm_(e) { e = String(e || "").trim().toLowerCase(); return e.length <= 120 && /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) ? e : ""; }
function loginsOf_(o) { return String((o && o.logins) || "").toLowerCase().split(/[,;\s]+/).filter(String); }
function onFile_(o) { return String((o && o.email) || "").toLowerCase().split(/[,;\s]+/).filter(String); }
function ghostRow_(o) { return /ghost/i.test(String(o.team || "") + String(o.owner || "")); }
// 👥 The people behind a team (commish 12/21: "the user count is actually more than the amount of teams"). Co-owned teams
// list both names in `owner` ("Brian Murello/Ron Murello") and both addresses in `email`, in the same order, so person i
// gets email i. A person is signed in once their email is linked. A linked address that isn't on file (an approved claim)
// counts for the first person on that team who isn't in yet.
function peopleOf_(o) {
  var names = String((o && o.owner) || "").split("/").map(function (x) { return x.trim(); }).filter(String), file = onFile_(o), lg = loginsOf_(o);
  if (!names.length) return [];
  var out = names.map(function (n, i) { var e = file[i] || (names.length === 1 ? file[0] || "" : ""); return { name: n, email: e, linked: !!e && lg.indexOf(e) >= 0 }; });
  lg.filter(function (e) { return !out.some(function (p) { return p.email === e; }); }).forEach(function (e) {
    var p = out.filter(function (x) { return !x.linked; })[0]; if (p) { p.linked = true; p.via = e; } });
  return out;
}
function ownerByLogin_(email) { return owners_().filter(function (o) { return !ghostRow_(o) && loginsOf_(o).indexOf(email) >= 0; })[0]; }
function rand_(n) { var s = ""; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ""); return s.slice(0, n); } // UUIDs come from a secure random source
function claimsSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName("Claims");
  if (!sh) { sh = ss.insertSheet("Claims"); sh.appendRow(CLAIM_HEAD); sh.setFrozenRows(1); }
  delete MEMO_.Claims; return sh;
}
function claims_() { claimsSheet_(); return rows_("Claims"); }

// ---------------------------------------------------------------- the one entry point (route_ → here)
function signin_(b) {
  if (b.action === "codesend") return codeSend_(b);
  if (b.action === "claimpeek") return claimPeek_(b);
  if (b.action === "claimstatus") return claimStatus_(b);
  var id;
  if (b.action === "claim") { id = ticketGet_(b.ticket); if (!id) return { ok: false, again: true, error: "That took too long. Sign in again." }; }
  else { id = b.action === "gsignin" ? googleCheck_(b) : codeCheck_(b); if (!id.ok) return id; }
  return afterId_(id, b);
}
// Who is this email? Linked → in. Invite link → link + in. A team picked whose email on file matches → link + in.
// A team picked otherwise → a claim for the desk. No team yet → the app asks which team is theirs (ticket, 30 min).
function afterId_(id, b) {
  var o = ownerByLogin_(id.email);
  if (o) return signInAs_(o, id.how, id.email);
  var inv = b.invite ? inviteOwner_(b.invite) : null;
  if (inv) { linkEmail_(inv, id.email, id.how, "invite"); return signInAs_(ownerRow_(inv.owner), id.how, id.email); }
  var pick = b.owner ? ownerRow_(b.owner) : null;
  if (pick && !ghostRow_(pick)) {
    if (onFile_(pick).indexOf(id.email) >= 0) { linkEmail_(pick, id.email, id.how, "onfile"); return signInAs_(ownerRow_(pick.owner), id.how, id.email); }
    return claimOpen_(pick, id);
  }
  return { ok: false, needTeam: true, ticket: ticketPut_(id), email: id.email, inviteBad: !!b.invite };
}
function signInAs_(o, how, email) {
  if (!o) return { ok: false, error: "Unknown owner" };
  if (String(o.locked) === "Y") return { ok: false, error: "Locked by the commish. Text him." };
  if (!o.salt) { var s = Utilities.getUuid(); setCell_("Owners", o._row, "salt", s); o.salt = s; } // no salt yet (never had a passphrase): the token needs one
  log_(o.owner, "signin", how, "", "", "");
  firstSeen_(o, how, email);
  var r = me_(o); r.token = token_(o); r.how = how; return r;
}
function linkEmail_(o, email, how, via) {
  var other = ownerByLogin_(email); if (other && norm_(other.owner) !== norm_(o.owner)) throw new Error(email + " already signs in as " + other.owner);
  var l = loginsOf_(o); if (l.indexOf(email) < 0) { if (l.length >= LOGINS_MAX) l.shift(); l.push(email); }
  ensureCol_("Owners", "logins"); setCell_("Owners", o._row, "logins", l.join(", ")); o.logins = l.join(", ");
  log_(o.owner, "login_link", how, via, "", ""); // no address in Events
  deskPost_("note", "🔐 " + (o.team || o.owner) + " (" + o.owner + ") signs in with " + (how === "google" ? "Google" : "an emailed code") + " now, as " + email +
    (via === "invite" ? ", from your invite link." : via === "onfile" ? ", the email on file." : "."), o.owner, "LINKED");
}

// ---------------------------------------------------------------- 👋 first sign-in email to the commish (commish 12/16)
// "Email me upon each person's first login… first impressions." From go-live (FIRSTMAIL_FROM, Mon Dec 21 2026 midnight ET:
// launch moved up from Jan 5 (commish 12/21, "send out later in the day");
// a Script property of that name moves it), the first time each person signs in, the commish (and only the commish) gets
// one email. A person = an email address (Google and a code with the same address count once). The commish's own
// sign-ins never send one. (Passphrase sign-ins counted once per team until passphrases were retired 12/17.)
// Who's been counted lives in the FIRST_SEEN Script property as hashed keys (no addresses), so nothing is sent twice.
var FIRSTMAIL_FROM = Date.UTC(2026, 11, 21, 5);
function firstSeen_(o, how, email) {
  try {
    if (!o || String(o.is_commish) === "Y" || ghostRow_(o)) return;
    var from = Number(prop_("FIRSTMAIL_FROM")) || FIRSTMAIL_FROM; if (Date.now() < from) return;
    var em = emailNorm_(email), key = em ? "e" + hmac_("fs:" + em, pepper_(true)).slice(0, 16) : "p" + hmac_("fp:" + norm_(o.owner), pepper_(true)).slice(0, 16);
    var seen = {}; try { seen = JSON.parse(prop_("FIRST_SEEN") || "{}"); } catch (e) {}
    if (seen[key]) return;
    seen[key] = norm_(o.owner); setProp_("FIRST_SEEN", JSON.stringify(seen));
    var people = Object.keys(seen).length, teams = {}; Object.keys(seen).forEach(function (k) { teams[seen[k]] = 1; });
    var live = owners_().filter(function (x) { return !ghostRow_(x) && x.team; }), all = live.length, nt = Object.keys(teams).length;
    var allPeople = live.reduce(function (n, x) { return n + Math.max(1, peopleOf_(x).length); }, 0);
    var when = Utilities.formatDate(new Date(), "America/New_York", "EEE MMM d, h:mm a"), via = how === "google" ? "Google" : "an emailed code";
    if (mailLeft_() < 20) return;
    var who = (peopleOf_(o).filter(function (p) { return em && p.email === em; })[0] || {}).name || o.owner;
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "MAFFL HQ 👋 First sign-in: " + who + " (" + (o.team || o.owner) + ")",
      who + " just signed in to MAFFL HQ for the first time.\n\n" +
      "Team: " + (o.team || o.owner) + (o.tier ? " (" + (String(o.tier) === "U" ? "Upper" : "Lower") + ")" : "") + "\n" +
      "When: " + when + " ET\n" +
      "How: " + via + (em ? ", as " + em : "") + "\n\n" +
      "That's " + people + " of " + allPeople + " people in so far (" + nt + " of " + all + " teams).\n" +
      "What they open from here: 📥 desk → 👀 Usage. Who's still out: 📥 desk → 👥 Owners → Owner access.\n" + APP_URL);
  } catch (e) {} // never let the email get in the way of signing in
}

// ---------------------------------------------------------------- Google
function googleCheck_(b) {
  if (!GOOGLE_CLIENT_ID) return { ok: false, error: "Google sign-in isn't set up yet. Use an emailed code." };
  var t = String(b.credential || "");
  if (t.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]*$/.test(t)) return { ok: false, error: "That Google sign-in didn't come through. Try again." };
  var c = CacheService.getScriptCache(), used = "gid:" + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t)).slice(0, 40);
  if (c.get(used)) return { ok: false, error: "That Google sign-in was already used. Tap Sign in with Google again." };
  var r = null; try { r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(t), { muteHttpExceptions: true }); } catch (e) {}
  if (!r) return { ok: false, error: "Couldn't reach Google. Try again." };
  if (r.getResponseCode() !== 200) return { ok: false, error: "Google didn't accept that sign-in. Try again." };
  var p = {}; try { p = JSON.parse(r.getContentText()); } catch (e) { return { ok: false, error: "Google sent back something odd. Try again." }; }
  if (p.aud !== GOOGLE_CLIENT_ID || (p.iss !== "accounts.google.com" && p.iss !== "https://accounts.google.com")) return { ok: false, error: "That sign-in wasn't for MAFFL HQ." };
  if (!b.nonce || String(p.nonce || "") !== String(b.nonce)) return { ok: false, error: "That Google sign-in didn't match this phone. Try again." };
  if (!(Number(p.exp) * 1000 > Date.now())) return { ok: false, error: "That Google sign-in ran out. Try again." };
  if (String(p.email_verified) !== "true") return { ok: false, error: "Google hasn't verified that email. Use an emailed code instead." };
  var email = emailNorm_(p.email); if (!email) return { ok: false, error: "Google didn't share an email. Use an emailed code instead." };
  c.put(used, "1", 3600);
  return { ok: true, email: email, how: "google" };
}

// ---------------------------------------------------------------- emailed code
function codeKey_(email) { return hmac_("ek:" + email, pepper_(true)).slice(0, 32); }
function codeSend_(b) {
  var email = emailNorm_(b.email); if (!email) return { ok: false, error: "That email doesn't look right" };
  var c = CacheService.getScriptCache(), ek = codeKey_(email), n = Number(c.get("ecn:" + ek) || 0), all = Number(c.get("ecall") || 0);
  if (n >= CODES_PER_EMAIL) return { ok: false, error: "We've sent " + CODES_PER_EMAIL + " codes to that email in the last hour. Use the newest one, or wait a bit." };
  if (all >= CODES_PER_HOUR || mailLeft_() < 20) return { ok: false, error: "Email codes are paused for a bit. Try again later, or sign in another way." };
  var code = ("00000" + (parseInt(rand_(12), 16) % 1000000)).slice(-6), exp = Date.now() + CODE_MIN * 6e4;
  c.put("ec:" + ek, JSON.stringify({ h: hmac_("ec:" + email + ":" + code, pepper_(true)), n: 0, exp: exp }), CODE_MIN * 60);
  c.put("ecn:" + ek, String(n + 1), 3600); c.put("ecall", String(all + 1), 3600);
  MailApp.sendEmail(email, "Your MAFFL HQ code: " + code,
    code + " is your MAFFL HQ sign-in code. It works once, for the next " + CODE_MIN + " minutes.\n\nGo back to MAFFL HQ and type it in.\n\n" +
    "Didn't ask for a code? You can ignore this email. Nobody gets in without it.", { name: "MAFFL HQ" });
  log_("", "code_sent", "email", "", "", ""); // no address in Events
  return { ok: true, minutes: CODE_MIN };
}
function codeCheck_(b) {
  var email = emailNorm_(b.email), code = String(b.code || "").replace(/\D/g, "");
  if (!email) return { ok: false, error: "That email doesn't look right" };
  if (code.length !== 6) return { ok: false, error: "Type the 6-digit code from the email" };
  var c = CacheService.getScriptCache(), ek = codeKey_(email), raw = c.get("ec:" + ek), s = null;
  try { s = JSON.parse(raw || "null"); } catch (e) {}
  if (!s || !(s.exp > Date.now())) return { ok: false, error: "That code ran out. Send a new one." };
  if (s.n >= CODE_TRIES) { c.remove("ec:" + ek); return { ok: false, error: "Too many wrong tries. Send a new code." }; }
  if (s.h !== hmac_("ec:" + email + ":" + code, pepper_(true))) {
    s.n++; var left = CODE_TRIES - s.n;
    if (left <= 0) c.remove("ec:" + ek); else c.put("ec:" + ek, JSON.stringify(s), Math.max(1, Math.ceil((s.exp - Date.now()) / 1000)));
    return { ok: false, error: left > 0 ? "That code didn't match. " + left + (left === 1 ? " try" : " tries") + " left." : "Too many wrong tries. Send a new code." };
  }
  c.remove("ec:" + ek); // one use
  return { ok: true, email: email, how: "email" };
}

// ---------------------------------------------------------------- claim your team
// A verified email with no team yet gets a ticket (30 min) so the app can ask which team is theirs without signing in again.
function ticketPut_(id) { var t = rand_(32); CacheService.getScriptCache().put("tk:" + t, JSON.stringify({ email: id.email, how: id.how }), 1800); return t; }
function ticketGet_(t) { if (!/^[a-f0-9]{32}$/.test(String(t || ""))) return null; try { return JSON.parse(CacheService.getScriptCache().get("tk:" + t) || "null"); } catch (e) { return null; } }
function claimKeyHash_(key) { return hmac_("ck:" + key, pepper_(true)).slice(0, 40); }
function claimOpen_(o, id) {
  var key = rand_(40), kh = claimKeyHash_(key), list = claims_();
  var open = list.filter(function (r) { return r.status === "PENDING" && norm_(r.owner) === norm_(o.owner) && String(r.email) === id.email; })[0];
  if (open) { var ks = String(open.key_hash || "").split(" ").filter(String).slice(-2); ks.push(kh); setCell_("Claims", open._row, "key_hash", ks.join(" ")); } // another phone, same claim
  else {
    if (list.filter(function (r) { return r.status === "PENDING"; }).length >= CLAIMS_OPEN_MAX) return { ok: false, error: "The commish has a pile of claims to get through. Text him." };
    claimsSheet_().appendRow(cells_(["C" + Date.now().toString(36).toUpperCase(), new Date(), o.owner, id.email, id.how, "PENDING", "", kh]));
    deskPost_("note", "🙋 " + id.email + " wants to claim " + (o.team || o.owner) + " (" + o.owner + "). Approve it under 🙋 Team claims if that's them.", o.owner, "CLAIM");
    var cache = CacheService.getScriptCache(), sent = Number(cache.get("claimmail") || 0); // the commish hears right away (10 emails an hour at most; the desk gets every one)
    if (sent < 10 && mailLeft_() >= 35) try { cache.put("claimmail", String(sent + 1), 3600);
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "MAFFL HQ: " + id.email + " claims " + (o.team || o.owner),
        id.email + " signed in with " + (id.how === "google" ? "Google" : "an emailed code") + " and says they're " + o.owner + " (" + o.team + ").\n\n" +
        "If that's right, open MAFFL HQ → 📥 desk → 🙋 Team claims → Approve. They're in the next time they open the app.\n" + APP_URL); } catch (e) {}
  }
  return { ok: false, pending: true, key: key, owner: o.owner, team: o.team };
}
function claimStatus_(b) {
  var key = String(b.key || ""); if (!/^[a-f0-9]{40}$/.test(key)) return { ok: false, gone: true };
  var kh = claimKeyHash_(key), c = claims_().filter(function (r) { return String(r.key_hash || "").split(" ").indexOf(kh) >= 0; })[0];
  if (!c) return { ok: false, gone: true, error: "That claim isn't open anymore. Sign in again." };
  var o = ownerRow_(c.owner) || {};
  if (c.status === "PENDING") return { ok: false, pending: true, owner: c.owner, team: o.team };
  if (c.status === "DENIED") return { ok: false, denied: true, error: "The commish said that claim wasn't right. Text him." };
  setCell_("Claims", c._row, "key_hash", String(c.key_hash || "").split(" ").filter(function (k) { return k && k !== kh; }).join(" ")); // each phone's key works once
  return signInAs_(ownerRow_(c.owner), String(c.how || "email"), String(c.email || ""));
}

// ---------------------------------------------------------------- invite links (desk → "Text the invite")
// One code per team, kept as a peppered hash + expiry in Owners "invite". A new invite replaces the old one. Whoever opens the
// link and signs in (Google or email) gets that team, so the commish sends it only to that owner (co-owners: same link).
function inviteHash_(code) { return hmac_("inv:" + String(code || "").toUpperCase(), pepper_(true)).slice(0, 40); }
function inviteMake_(o) {
  var code = rand_(12).toUpperCase(), exp = new Date(Date.now() + INVITE_DAYS * 864e5);
  ensureCol_("Owners", "invite"); setCell_("Owners", o._row, "invite", inviteHash_(code) + "|" + exp.toISOString());
  return { code: code, expires: exp.toISOString() };
}
function inviteOwner_(code) {
  code = String(code || "").toUpperCase(); if (!/^[A-F0-9]{12}$/.test(code)) return null;
  var h = inviteHash_(code);
  return owners_().filter(function (o) { var p = String(o.invite || "").split("|"); return p[0] === h && new Date(p[1]).getTime() > Date.now() && !ghostRow_(o); })[0] || null;
}
function claimPeek_(b) { var o = inviteOwner_(b.invite); return o ? { ok: true, owner: o.owner, team: o.team } : { ok: false, error: "That invite link ran out. Text the commish for a new one." }; }

// ---------------------------------------------------------------- desk
function signDeskInfo_(owners) {
  var logins = {}; (owners || owners_()).forEach(function (o) { var l = loginsOf_(o); if (l.length) logins[o.owner] = l; });
  var claims = []; try { claims = (SpreadsheetApp.getActive().getSheetByName("Claims") ? rows_("Claims") : []).filter(function (r) { return r.status === "PENDING"; })
    .map(function (r) { var o = ownerRow_(r.owner) || {}; return { id: r.claim_id, owner: r.owner, team: o.team || r.owner, email: String(r.email), how: r.how, ts: r.ts }; }); } catch (e) {}
  var people = {}; (owners || owners_()).forEach(function (o) { if (!ghostRow_(o) && o.team) people[o.owner] = peopleOf_(o); });
  return { google: !!GOOGLE_CLIENT_ID, logins: logins, claims: claims, people: people };
}
function signDesk_(me, b) {
  if (b.op === "claimok" || b.op === "claimno") {
    var c = claims_().filter(function (r) { return String(r.claim_id) === String(b.target); })[0];
    if (!c) return { ok: false, error: "That claim is gone. Refresh." };
    if (c.status !== "PENDING") return { ok: false, error: "Already " + String(c.status).toLowerCase() + "." };
    var o = ownerRow_(c.owner); if (!o) return { ok: false, error: "Unknown owner" };
    if (b.op === "claimok") { var other = ownerByLogin_(String(c.email));
      if (other && norm_(other.owner) !== norm_(o.owner)) return { ok: false, error: c.email + " already signs in as " + other.owner + ". Unlink it there first." };
      linkEmail_(o, String(c.email), String(c.how || "email"), "approved"); }
    setCell_("Claims", c._row, "status", b.op === "claimok" ? "APPROVED" : "DENIED"); setCell_("Claims", c._row, "decided_ts", new Date());
    log_(me.owner, "claim", c.claim_id, b.op === "claimok" ? "approved" : "denied", "", c.owner);
    if (b.op === "claimno") deskPost_("note", "🙅 Claim for " + (o.team || o.owner) + " turned down.", o.owner, "CLAIMNO");
    return { ok: true };
  }
  var o2 = ownerRow_(b.target); if (!o2 || ghostRow_(o2)) return { ok: false, error: "Unknown owner" };
  if (b.op === "invite") {
    var inv = inviteMake_(o2), ct = contacts_().filter(function (x) { return norm_(x.owner) === norm_(o2.owner); })[0] || {};
    log_(me.owner, "invite", o2.owner, "made", "", inv.expires.slice(0, 10));
    return { ok: true, owner: o2.owner, team: o2.team, code: inv.code, expires: inv.expires, phone: ct.phone || "", email: ct.email || "" }; // the code is shown once, to the commish
  }
  if (b.op === "unlink") { // take an email off a team, and sign that team's phones out
    var em = emailNorm_(b.email), l = loginsOf_(o2); if (!em || l.indexOf(em) < 0) return { ok: false, error: "That email isn't on " + (o2.team || o2.owner) };
    setCell_("Owners", o2._row, "logins", l.filter(function (x) { return x !== em; }).join(", "));
    ensureCol_("Owners", "tokv"); setCell_("Owners", o2._row, "tokv", rand_(8));
    log_(me.owner, "login_unlink", o2.owner, "", "", "");
    deskPost_("note", "🔐 " + em + " can't sign in as " + (o2.team || o2.owner) + " anymore. Their phones were signed out.", o2.owner, "UNLINKED");
    return { ok: true };
  }
  return { ok: false, error: "claimok, claimno, invite or unlink" };
}
