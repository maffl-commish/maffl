#!/usr/bin/env node
// 🔐 Sign in with Google or an emailed code, and claim your team (mod_signin). Runs the real backend on the mock.
//   node _ops/tests/signin.js     → prints PASS/FAIL lines, exits 1 on any FAIL
const { create } = require("./mock");
const M = create({ quiet: true });
let fails = 0;
const ok = (c, msg, extra) => { console.log((c ? "PASS " : "FAIL ") + msg + (c || extra === undefined ? "" : "  → " + JSON.stringify(extra))); if (!c) fails++; };
const CID = "123-test.apps.googleusercontent.com";
const gtok = (claims) => "x." + Buffer.from(JSON.stringify(Object.assign({ aud: CID }, claims))).toString("base64url") + ".y";
const owners = () => { const d = M.sheet("Owners"), h = d[0]; return d.slice(1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const lastCode = (to) => { const m = M.mail().filter((x) => x.to === to).slice(-1)[0]; return m && (/(\d{6})/.exec(m.subj) || [])[1]; };
const mike = () => ({ ok: true, token: M.pins()["Mike Murello"] }); // the commish's phone, already signed in (passphrases retired 12/17)
const desk = (tok, extra) => M.post(Object.assign({ action: "deskact", owner: "Mike Murello", pin: tok }, extra));

// ---- email code: unknown address → pick a team → claim waits for the desk
let r = M.post({ action: "codesend", email: "Stranger@Example.com " });
ok(r.ok && r.minutes === 10, "code sent", r);
const code = lastCode("stranger@example.com");
ok(/^\d{6}$/.test(code || ""), "code email went to the normalized address");
ok(M.mail().slice(-1)[0].body.indexOf(code) >= 0, "code is in the email body");
r = M.post({ action: "codecheck", email: "stranger@example.com", code: code === "000000" ? "111111" : "000000" });
ok(!r.ok && /4 tries left/.test(r.error), "wrong code counts down", r);
r = M.post({ action: "codecheck", email: "stranger@example.com", code });
ok(!r.ok && r.needTeam && /^[a-f0-9]{32}$/.test(r.ticket), "right code, no team yet → asks which team", r);
const ticket = r.ticket;
r = M.post({ action: "codecheck", email: "stranger@example.com", code });
ok(!r.ok && /ran out/.test(r.error), "a code works once", r);
r = M.post({ action: "claim", ticket, owner: "Ed Peters" });
ok(!r.ok && r.pending && /^[a-f0-9]{40}$/.test(r.key), "claim for a team whose email doesn't match → pending", r);
const key = r.key;
ok(M.mail().some((m) => m.to === "commish@maffl.test" && /claims/.test(m.subj)), "commish gets an email about the claim");
ok(!M.mail().some((m) => /ed@maffl\.test/.test(m.to)), "nothing goes to the owner being claimed");
r = M.post({ action: "claimstatus", key });
ok(!r.ok && r.pending, "still pending", r);

// ---- desk sees it, approves it
const T = mike().token;
let d = M.post({ action: "desk", owner: "Mike Murello", pin: T });
ok(d.signin && d.signin.claims.length === 1 && d.signin.claims[0].email === "stranger@example.com", "desk lists the claim", d.signin);
r = desk(T, { op: "claimok", target: d.signin.claims[0].id });
ok(r.ok, "approve", r);
r = desk(T, { op: "claimok", target: d.signin.claims[0].id });
ok(!r.ok && /Already approved/.test(r.error), "approve twice says already", r);
r = M.post({ action: "claimstatus", key });
ok(r.ok && r.owner === "Ed Peters" && /^t\./.test(r.token), "approved claim signs the phone in", r);
const edTok = r.token;
ok(M.post({ action: "summary", owner: "Ed Peters", pin: edTok }).ok !== false, "Ed's new token works for the summary");
r = M.post({ action: "claimstatus", key });
ok(!r.ok && r.gone, "the claim key works once", r);
ok(String(owners().find((o) => o.owner === "Ed Peters").logins) === "stranger@example.com", "email linked on Owners");

// ---- linked email signs straight in next time
M.post({ action: "codesend", email: "stranger@example.com" });
r = M.post({ action: "codecheck", email: "stranger@example.com", code: lastCode("stranger@example.com") });
ok(r.ok && r.owner === "Ed Peters" && r.how === "email", "linked email signs straight in", r);

// ---- email on file links at once (mock: first name @maffl.test for 2 of every 3 owners)
const onFile = owners().find((o) => o.email && !o.logins && !/Murello/.test(o.owner) && !/ghost/i.test(o.team));
M.post({ action: "codesend", email: onFile.email });
r = M.post({ action: "codecheck", email: onFile.email, code: lastCode(onFile.email), owner: onFile.owner });
ok(r.ok && r.owner === onFile.owner, "address on file for the picked team links at once", r);

// ---- Google
r = M.post({ action: "gsignin", credential: gtok({ email: "g@example.com", nonce: "n1" }), nonce: "n1" });
ok(!r.ok && /wasn't for MAFFL HQ/.test(r.error), "with no script property, the built-in MAFFL HQ client ID is used", r);
M.prop("GOOGLE_CLIENT_ID", CID);
r = M.post({ action: "gsignin", credential: gtok({ email: "g@example.com", nonce: "n1" }), nonce: "n2" });
ok(!r.ok && /match this phone/.test(r.error), "nonce must match", r);
r = M.post({ action: "gsignin", credential: gtok({ email: "g@example.com", nonce: "n1", aud: "other" }), nonce: "n1" });
ok(!r.ok && /wasn't for MAFFL HQ/.test(r.error), "token for another app is refused", r);
r = M.post({ action: "gsignin", credential: gtok({ email: "g@example.com", nonce: "n1", email_verified: "false" }), nonce: "n1" });
ok(!r.ok && /verified/.test(r.error), "unverified email is refused", r);
r = M.post({ action: "gsignin", credential: gtok({ email: "g@example.com", nonce: "n1", bad: 1 }), nonce: "n1" });
ok(!r.ok && /didn't accept/.test(r.error), "Google rejects a bad token", r);

// invite link: desk makes one for Joe Reilly, Google sign-in with it links + signs in
r = desk(T, { op: "invite", target: "Joe Reilly" });
ok(r.ok && /^[A-F0-9]{12}$/.test(r.code), "desk makes an invite code", r);
const inv = r.code;
r = M.post({ action: "claimpeek", invite: inv.toLowerCase() });
ok(r.ok && r.owner === "Joe Reilly", "invite link shows whose team", r);
const g1 = gtok({ email: "Joe.R@Gmail.com", nonce: "n9" });
r = M.post({ action: "gsignin", credential: g1, nonce: "n9", invite: inv });
ok(r.ok && r.owner === "Joe Reilly" && r.how === "google", "Google + invite link signs Joe in", r);
r = M.post({ action: "gsignin", credential: g1, nonce: "n9", invite: inv });
ok(!r.ok && /already used/.test(r.error), "a Google token works once", r);
r = M.post({ action: "gsignin", credential: gtok({ email: "joe.r@gmail.com", nonce: "n10" }), nonce: "n10" });
ok(r.ok && r.owner === "Joe Reilly", "Joe's Google account signs straight in next time", r);
r = M.post({ action: "claimpeek", invite: "ABCDEF123456" });
ok(!r.ok, "a made-up invite code shows nothing", r);
r = M.post({ action: "gsignin", credential: gtok({ email: "someone@else.com", nonce: "n11" }), nonce: "n11", invite: "ABCDEF123456" });
ok(!r.ok && r.needTeam && r.inviteBad, "bad invite → asks which team, says the link didn't work", r);

// ---- turn down a claim; unlink signs the team's phones out
r = M.post({ action: "claim", ticket: r.ticket, owner: "Dan Reilly" });
ok(r.pending, "second claim pending", r);
const key2 = r.key;
d = M.post({ action: "desk", owner: "Mike Murello", pin: T });
r = desk(T, { op: "claimno", target: d.signin.claims[0].id });
ok(r.ok, "turn down", r);
r = M.post({ action: "claimstatus", key: key2 });
ok(!r.ok && r.denied, "turned-down claim says so", r);
ok(!(owners().find((o) => o.owner === "Dan Reilly").logins), "turned-down claim links nothing");
d = M.post({ action: "desk", owner: "Mike Murello", pin: T });
ok(d.signin.logins["Joe Reilly"] && d.signin.logins["Joe Reilly"][0] === "joe.r@gmail.com", "desk shows Joe's linked email", d.signin.logins);
r = desk(T, { op: "unlink", target: "Ed Peters", email: "stranger@example.com" });
ok(r.ok, "unlink", r);
r = M.post({ action: "summary", owner: "Ed Peters", pin: edTok });
ok(r.ok === false && r.auth === false, "unlink signs Ed's phones out", r);
r = M.post({ action: "login", pin: M.phrases()["Ed Peters"] });
ok(!r.ok && r.retired && !r.token, "Ed's old passphrase doesn't sign him back in (retired 12/17)", r);

// ---- owner with no passphrase at all (Tony Brooks in the mock) can sign in by email and use the app
r = desk(T, { op: "invite", target: "Tony Brooks" });
M.post({ action: "codesend", email: "tony@example.com" });
r = M.post({ action: "codecheck", email: "tony@example.com", code: lastCode("tony@example.com"), invite: r.code });
ok(r.ok && r.owner === "Tony Brooks", "owner with no passphrase signs in by email", r);
ok(M.post({ action: "summary", owner: "Tony Brooks", pin: r.token }).ok !== false, "and the app works for him");
d = M.post({ action: "desk", owner: "Mike Murello", pin: T });
ok(d.noPin.indexOf("Tony Brooks") < 0, "desk no longer lists him as needing an invite", d.noPin);

// ---- limits
for (let i = 0; i < 3; i++) M.post({ action: "codesend", email: "spam@example.com" });
r = M.post({ action: "codesend", email: "spam@example.com" });
ok(!r.ok && /last hour/.test(r.error), "4th code to one address in an hour is refused", r);
r = M.post({ action: "codesend", email: "not an email" });
ok(!r.ok, "bad email refused", r);
M.post({ action: "codesend", email: "five@example.com" });
for (let i = 0; i < 5; i++) r = M.post({ action: "codecheck", email: "five@example.com", code: "999999" === lastCode("five@example.com") ? "999998" : "999999" });
r = M.post({ action: "codecheck", email: "five@example.com", code: lastCode("five@example.com") });
ok(!r.ok, "after 5 wrong tries the right code no longer works", r);
r = M.post({ action: "desk", owner: "Ed Peters", pin: M.pins()["Ed Peters"] });
ok(!r.ok, "desk is commish only");
r = M.post({ action: "deskact", op: "invite", target: "Ed Peters", owner: "Ed Peters", pin: M.pins()["Ed Peters"] });
ok(!r.ok, "invites are commish only");
ok(!M.sheet("Events").some((e) => e.join(" ").indexOf("@example.com") >= 0), "no email address is written to Events");

// ---- co-owned team (commish 12/16: "if Brian claims the team… Ron can never get in?"): each co-owner signs in with his own
//      email; the second one's claim goes to the desk like any other, and both stay in
// ---- 👋 first sign-in email to the commish (commish 12/16): once per person, commish only, never for his own sign-ins
M.reset(); M.prop("FIRSTMAIL_FROM", "1"); M.prop("GOOGLE_CLIENT_ID", CID);
const mail0 = M.mail().length; // earlier sign-ins above also send one now that go-live (FIRSTMAIL_FROM) has passed
const first = () => M.mail().slice(mail0).filter((m) => /First sign-in/.test(m.subj));
const co = owners().filter((o) => /\//.test(o.owner) && !/ghost/i.test(o.owner + o.team))[0];
ok(!!co, "the mock has a co-owned team", co && co.owner);
const T2 = mike().token;
ok(first().length === 0, "the commish's own sign-in sends no first sign-in email", first());
const signCode = (email, extra) => { M.post({ action: "codesend", email }); return M.post(Object.assign({ action: "codecheck", email, code: lastCode(email) }, extra || {})); };
const inv2 = desk(T2, { op: "invite", target: co.owner });
r = signCode("owner1@example.com", { invite: inv2.code });
ok(r.ok && r.owner === co.owner, "co-owner 1 claims the team with the invite link", r);
ok(first().length === 1 && first()[0].to === "commish@maffl.test" && first()[0].subj.indexOf(co.owner) >= 0, "commish gets a first sign-in email", first().map((m) => m.subj));
ok(/owner1@example\.com/.test(first()[0].body) && /1 of \d+ teams/.test(first()[0].body), "it says how they signed in and how many teams are in", first()[0].body);
r = signCode("owner2@example.com");
ok(!r.ok && r.needTeam, "co-owner 2 with his own email is asked which team", r);
r = M.post({ action: "claim", ticket: r.ticket, owner: co.owner });
ok(!r.ok && r.pending, "his claim on the already-claimed team waits on the desk", r);
const k2 = r.key; d = M.post({ action: "desk", owner: "Mike Murello", pin: T2 });
r = desk(T2, { op: "claimok", target: d.signin.claims.filter((c) => c.email === "owner2@example.com")[0].id });
ok(r.ok, "commish approves co-owner 2", r);
r = M.post({ action: "claimstatus", key: k2 });
ok(r.ok && r.owner === co.owner, "co-owner 2 is in", r);
const lg = String(owners().filter((o) => o.owner === co.owner)[0].logins);
ok(lg.indexOf("owner1@example.com") >= 0 && lg.indexOf("owner2@example.com") >= 0, "both emails sign in to the team", lg);
ok(first().length === 2, "co-owner 2 gets his own first sign-in email", first().map((m) => m.subj));
r = signCode("owner1@example.com");
ok(r.ok && r.owner === co.owner && first().length === 2, "co-owner 1 signing in again sends nothing new", first().length);
r = M.post({ action: "login", pin: M.phrases()["Ed Peters"] });
ok(!r.ok && first().length === 2, "a passphrase can't sign in, so it sends no email", first().map((m) => m.subj));
ok(!first().some((m) => m.to !== "commish@maffl.test"), "first sign-in emails go to the commish only");
M.reset(); M.prop("FIRSTMAIL_FROM", String(Date.now() + 864e5)); const nf = first().length; signCode("late@example.com", { invite: desk(mike().token, { op: "invite", target: "Ed Peters" }).code });
ok(first().length === nf, "nothing before go-live (FIRSTMAIL_FROM)");

// ---- 👥 people, not teams (commish 12/21): a co-owned team is two people, each with his own email on file, in name order
M.reset(); M.prop("FIRSTMAIL_FROM", "1");
{ const O = M.sheet("Owners"), h = O[0], ri = O.findIndex((r) => /\//.test(r[h.indexOf("owner")]) && !/ghost/i.test(r.join(" "))), co2 = O[ri][h.indexOf("owner")];
  const names = co2.split("/").map((x) => x.trim()); O[ri][h.indexOf("email")] = "first@co.test, second@co.test";
  const mail1 = M.mail().length, people = () => M.post({ action: "desk", owner: "Mike Murello", pin: mike().token }).signin.people[co2];
  let ps = people();
  ok(ps.length === 2 && ps[0].name === names[0] && ps[0].email === "first@co.test" && ps[1].name === names[1] && ps[1].email === "second@co.test" && !ps[0].linked && !ps[1].linked, "desk lists both co-owners with their own emails", ps);
  r = signCode("second@co.test"); r = r.needTeam ? M.post({ action: "claim", ticket: r.ticket, owner: co2 }) : r;
  ok(r.ok && r.owner === co2, "the second co-owner picks his team and is in (email on file, no approval)", r);
  ps = people(); ok(!ps[0].linked && ps[1].linked, "only the co-owner who signed in shows as in", ps);
  const fm = M.mail().slice(mail1).filter((m) => /First sign-in/.test(m.subj));
  const teams = owners().filter((o) => o.team && !/ghost/i.test(o.owner + o.team)), ppl = teams.reduce((n, o) => n + o.owner.split("/").length, 0);
  ok(fm.length === 1 && fm[0].subj.indexOf(names[1]) >= 0 && fm[0].subj.indexOf(names[0]) < 0, "first sign-in email names the person, not both owners", fm.map((m) => m.subj));
  ok(fm.length === 1 && new RegExp("1 of " + ppl + " people in so far \\(1 of " + teams.length + " teams\\)").test(fm[0].body), "it counts people (" + ppl + ") and teams (" + teams.length + ")", fm[0] && fm[0].body); }

console.log(fails ? fails + " FAILED" : "ALL PASS");
process.exit(fails ? 1 : 0);
