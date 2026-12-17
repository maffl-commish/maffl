// Backend regression: runs every backend action against the mock (the REAL logic.js + parts + daily.js, fake Google + ESPN)
// and prints normalized results (timestamps, ids, durations masked).
//   node _ops/tests/regress.js > /tmp/out.txt && diff _ops/tests/regress_expected.txt /tmp/out.txt
// An intended behavior change → review the diff, then refresh regress_expected.txt in the same commit.
// Freeze the clock at Sat 2026-11-07 10:00 AM ET (real time still ticks forward from there), so the daily slot, the
// trade deadline and "N min ago" text don't depend on when this runs.
(function () {
  const Real = Date, start = Real.UTC(2026, 10, 7, 15, 0, 0), t0 = Real.now();
  const now = () => start + (Real.now() - t0);
  class FrozenDate extends Real { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
  global.Date = FrozenDate;
})();
// League data from the frozen fixture (Week 9, 2026), not the live repo files the robots keep changing.
process.env.MAFFL_DATA = process.env.MAFFL_DATA || require("path").join(__dirname, "fixtures");
const mockMod = require("./mock.js");
const m = mockMod.create({});
const norm = (o) => JSON.stringify(o, null, 0)
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, "<ts>")
  .replace(/"(ts|at|updated|updated_ts|last|since|kick)":\s*\d{10,}/g, '"$1":<n>')
  .replace(/\b1[6-9]\d{11}\b/g, "<ms>")
  .replace(/\b[A-Z]{1,3}[0-9A-Z]{7,}\b/g, (s) => /^[A-Z]+$/.test(s) ? s : "<id>")
  .replace(/"F[a-z0-9]{6,}"/g, "\"<fid>\"").replace(/"pin":"[^"]*"/g, '"pin":"<pin>"').replace(/"token":"t\.[0-9a-f]+"/g, '"token":"<token>"')
  .replace(/\d+ ?(s|ms)\b/g, "<dur>")
  .replace(/(\d+ (min|minutes|hours?|h) ago)/g, "<ago>");
// The tick's ESPN job only runs every other 15-minute window (and DMs owners when it does): mask it so the result
// doesn't depend on the clock.
const clockFree = (k, v) => k === "deskact tick" ? JSON.parse(JSON.stringify(v).replace(/"espn \d+",?/g, "")) : v;
const pins = m.pins(), me = { owner: "Mike Murello", pin: pins["Mike Murello"] }; // device tokens: passphrases retired 12/17
const out = (k, r) => console.log(k.padEnd(28), norm(clockFree(k, r)).slice(0, 4000));
const G = (q) => m.get(q), P = (b) => m.post(b);
out("get version", G({}));
out("get daily", G({ action: "daily" }));
out("daily drops", (G({ action: "daily" }).drops || []).map((d) => [d.id, d.type, d.tier, d.items.length, d.items[0].bid, d.items[0].lost.length]));
out("math drop", m.daily().mathDrop(true));
out("math drop again", m.daily().mathDrop(true));
out("math drop data", (G({ action: "daily" }).drops || []).filter((d) => d.type === "math").map((d) => [d.id, d.games.length, d.games[0].tier, d.games[0].a.left.length, d.games[0].b.left.length]));
out("get rosters U", G({ action: "rosters", tier: "U" }));
out("get rosters L", G({ action: "rosters", tier: "L" }));
out("get live U", G({ action: "live", tier: "U" }));
out("get live U wk8", G({ action: "live", tier: "U", week: 8 }));
out("get ledger", G({ action: "ledger" }));
out("login", P({ action: "login", pin: m.phrases()["Mike Murello"] })); // 🔐 retired 12/17: refused
out("login bad", P({ action: "login", pin: "NOPE-NOPE" }));
let s = P(Object.assign({ action: "summary" }, me)); out("summary", s);
out("settings", P(Object.assign({ action: "settings" }, me)));
out("savesettings", P(Object.assign({ action: "savesettings", email: "m@x.test", phone: "4125550000", notify: { offer: true } }, me)));
out("inbox", P(Object.assign({ action: "inbox" }, me)));
out("chat league", P(Object.assign({ action: "chat", room: "league" }, me)));
const sent = P(Object.assign({ action: "chatsend", room: "league", text: "regression hello", mentions: [] }, me)); out("chatsend", sent);
out("chatmod pin", P(Object.assign({ action: "chatmod", msg_id: sent.id || "", op: "pin" }, me)));
out("react", P(Object.assign({ action: "react", ref: "inbox:coach", emoji: "🔥", on: true, week: 8 }, me)));
const poll = (s.polls || [])[0]; if (poll) out("vote", P(Object.assign({ action: "vote", poll: poll.id, choice: "x", week: poll.week }, me)))
if (poll) out("vote again", P(Object.assign({ action: "vote", poll: poll.id, choice: "y", week: poll.week }, me)));
out("block on", P(Object.assign({ action: "block", player: "U:Josh Allen", on: true, note: "test" }, me)));
const offers = s.offers || [];
const toMe = offers.filter((o) => o.status === "PROPOSED" && o.to === "Mike Murello")[0], fromMe = offers.filter((o) => o.status === "PROPOSED" && o.from === "Mike Murello")[0];
const rev = offers.filter((o) => o.status === "ACCEPTED")[0];
if (toMe) out("respond accept", P(Object.assign({ action: "respond", offer_id: toMe.id, decision: "accept" }, me)));
if (fromMe) out("respond withdraw", P(Object.assign({ action: "respond", offer_id: fromMe.id, decision: "withdraw" }, me)));
if (rev) out("commish approve", P(Object.assign({ action: "commish", offer_id: rev.id, decision: "approve" }, me)));
out("perk faab", P(Object.assign({ action: "perk", perk: "faab", qty: 1 }, me)));
s = P(Object.assign({ action: "summary" }, me));
const pk = (s.perks || []).filter((p) => p.status === "REQUESTED")[0]; if (pk) out("perkact approve", P(Object.assign({ action: "perkact", perk_id: pk.id, decision: "approve" }, me)));
out("desk", P(Object.assign({ action: "desk" }, me)));
out("deskact tick", P(Object.assign({ action: "deskact", op: "tick", target: "" }, me)));
out("deskact poll", P(Object.assign({ action: "deskact", op: "poll", target: "", question: "Q?", options: ["A", "B"], tier: "", days: 7, week: 8 }, me)));
out("deskact announce", P(Object.assign({ action: "deskact", op: "announce", target: "", text: "Dues are due Friday." }, me)));
{ const d0 = P(Object.assign({ action: "desk" }, me)); const e0 = (d0.espn || [])[0];
  if (e0) { out("deskact espnwhen", P(Object.assign({ action: "deskact", op: "espnwhen", target: "", perk_id: e0.id, when: "2026-11-17" }, me)));
    out("deskact espnwhen bad", P(Object.assign({ action: "deskact", op: "espnwhen", target: "", perk_id: e0.id, when: "soon" }, me)));
    out("desk espn when", (P(Object.assign({ action: "desk" }, me)).espn || []).map(function (x) { return x.perk + ":" + x.when; })); } }
out("chat league after announce", P(Object.assign({ action: "chat", room: "league" }, me)).pinned);
out("board", P(Object.assign({ action: "board" }, me)));
out("deskact beta (gone)", P(Object.assign({ action: "deskact", op: "beta", target: "Sam Lavrinc", on: true }, me)).error);
out("deskact daily", P(Object.assign({ action: "deskact", op: "daily", target: "" }, me)));
out("feedback", P(Object.assign({ action: "feedback", mood: "up", note: "nice", kind: "button", where: "Home", ctx: "" }, me)));
{ const tb = { owner: "Dan Reilly", pin: pins["Dan Reilly"] }; // 💬 feedback: any owner (button, quick question, 💡 Ideas & feedback)
  out("feedback prompt up", P(Object.assign({ action: "feedback", mood: "up", note: "", kind: "prompt:offer", where: "Team" }, tb)).ok);
  out("feedback bad kind", P(Object.assign({ action: "feedback", mood: "up", note: "x", kind: "hack" }, tb)).error);
  out("feedback any owner button", P(Object.assign({ action: "feedback", mood: "up", note: "x", kind: "button", where: "Home" }, tb)));
  out("feedback rate", P(Object.assign({ action: "feedback", kind: "rate", stars: 4, note: "Love the reel", where: "Ideas & feedback" }, tb)));
  out("feedback rate empty", P(Object.assign({ action: "feedback", kind: "rate", stars: 0, note: " ", where: "Ideas & feedback" }, tb)));
  out("feedback rate desk", (P(Object.assign({ action: "chat", room: "desk" }, me)).messages || []).filter((l) => l.event === "rate").map((l) => l.text)); }
out("taplog",P(Object.assign({ action: "taplog", taps: [["tab", "home", "Home"]], session: "s1" }, me)));
{ const tb = { owner: "Dan Reilly", pin: pins["Dan Reilly"] }, now = Date.now(); // 👀 usage: any owner tracks; only the commish reads
  out("track", P(Object.assign({ action: "track", ev: [{ k: "open", w: "app", t: now - 5000 }, { k: "view", s: "home", w: "📰 The wire", n: 42, t: now - 4000 }, { k: "tap", s: "home", w: "=HYPERLINK(\"x\")", t: now - 3000 }, { k: "bogus", w: "x" }, { k: "view", s: "team:roster", n: 99999, t: 5 }] }, tb)));
  out("track signed out", P({ action: "track", owner: "Dan Reilly", pin: "nope", ev: [{ k: "open", w: "app" }] }).ok);
  out("usage owner", P(Object.assign({ action: "usage" }, tb)).error);
  const u = P(Object.assign({ action: "usage", days: 7 }, me));
  out("usage commish", { ok: u.ok, days: u.days, rows: (u.rows || []).map((r) => r.slice(1)), people: (u.people || []).length, noPass: (u.people || []).filter((p) => !p.linked).map((p) => p.owner), commish: (u.people || []).filter((p) => p.commish).map((p) => p.owner) }); }
out("resync", P(Object.assign({ action: "resync" }, me)));
out("request", P({ action: "request", owner: "Tony Brooks", note: "pls" }));
out("botpost badkey", P({ action: "botpost", key: "nope", title: "x" }));
m.prop("DESK_KEY", "k1"); const E5 = { elite5: ["Mike Murello", "Joe Reilly", "Braiden Snyder", "Dominic Nicastro", "Tony Brooks"].map((o) => ({ owner: o, note: "x" })) };
out("putlines wk out", P({ action: "putlines", key: "k1", lines: E5 }));
out("putlines wk out again", P({ action: "putlines", key: "k1", lines: E5 }));
// Drops (11/9): the seeded Week 8 lines are already out, so putlines keeps them (and saves no new Elite 5).
out("board elite5", (P(Object.assign({ action: "board" }, me)).posts || []).filter((x) => x.event === "ELITE5").map((x) => x.text));
out("board drops", (P(Object.assign({ action: "board" }, me)).posts || []).filter((x) => /NEWS|FAAB|ELITE5/.test(x.event)).map((x) => [x.event, x.room, x.text.split("\n")[0]]));
out("summary end", P(Object.assign({ action: "summary" }, me)));
out("sheet Polls", m.sheet("Polls"));
out("sheet Events len", (m.sheet("Events") || []).length);
out("sheet Chat rows (room != dm)", (m.sheet("Chat") || []).filter((r) => !/^dm:/.test(r[2])).length); // DMs vary with the tick's ESPN window
// 🏷️ Handles (11/9), last so the 1-second chat limit and Mike's new handle don't touch the checks above
setTimeout(() => {
  out("handle taken", P(Object.assign({ action: "savesettings", email: "m@x.test", handle: "Joe" }, me)).error);
  out("handle bad", P(Object.assign({ action: "savesettings", email: "m@x.test", handle: "1x" }, me)).error);
  out("handle set", P(Object.assign({ action: "savesettings", email: "m@x.test", handle: "@Commish_Mike" }, me)).handle);
  out("handles", P(Object.assign({ action: "summary" }, me)).handles);
  out("chat @handle", (() => { P(Object.assign({ action: "chatsend", room: "league", text: "@Joe you up? cc @braiden" }, me)); const c = P(Object.assign({ action: "chat", room: "league" }, me)); return c.messages[c.messages.length - 1].mentions; })());
  out("chat match card", (() => { // ⚔️ Talk trash: a good matchup ref is kept, anything else is dropped
    P({ action: "chatsend", room: "league", text: "Down 10, Allen left", match: "mt|U|9|Turkey Hat Conglomerate", owner: "Ed Peters", pin: pins["Ed Peters"] }); // other owners: one second between messages
    P({ action: "chatsend", room: "league", text: "bad ref", match: "=HYPERLINK(1)", owner: "Dan Reilly", pin: pins["Dan Reilly"] });
    const c = P(Object.assign({ action: "chat", room: "league" }, me)); return c.messages.slice(-2).map(m => [m.text, m.ref]); })());
  // 🗓️ Schedule (mod_sched): read, save a swap on the test league (mock maps it to Lower), guards, the log
  const sr = P(Object.assign({ action: "deskact", op: "sched", league: "test" }, me));
  out("sched read", { ok: sr.ok, write: sr.write, cur: sr.cur, weeks: sr.weeks.map((w) => w.wk + ":" + w.state).join(" "), teams: sr.teams.length, games: sr.games.length });
  const swk = sr.weeks.filter((w) => w.state === "open")[0].wk, sgs = sr.games.filter((g) => g.wk === swk), want = sgs.map((g) => ({ id: g.id, home: g.home, away: g.away })), sb = sgs.map((g) => g.id + ":" + g.home + ":" + g.away);
  const tmp = want[0].away; want[0].away = want[1].away; want[1].away = tmp;
  out("sched save", P(Object.assign({ action: "deskact", op: "schedsave", league: "test", week: swk, games: want, base: sb, note: "regress" }, me)));
  out("sched again", P(Object.assign({ action: "deskact", op: "schedsave", league: "test", week: swk, games: want, base: sb }, me)));
  out("sched stale", P(Object.assign({ action: "deskact", op: "schedsave", league: "test", week: swk + 1, games: [], base: [] }, me)));
  out("sched live", P(Object.assign({ action: "deskact", op: "schedsave", league: "test", week: sr.cur, games: [], base: [] }, me)));
  out("sched upper off", P(Object.assign({ action: "deskact", op: "schedsave", league: "U", week: swk, games: want, base: sb }, me)));
  out("sched dup team", P(Object.assign({ action: "deskact", op: "schedsave", league: "test", week: swk + 2, games: sr.games.filter((g) => g.wk === swk + 2).map((g, i, a) => ({ id: g.id, home: g.home, away: a[0].home })), base: sr.games.filter((g) => g.wk === swk + 2).map((g) => g.id + ":" + g.home + ":" + g.away) }, me)));
  out("sched log", P(Object.assign({ action: "deskact", op: "sched", league: "test" }, me)).log.map((l) => [l.week, l.res, l.msg, l.note]));
  out("sched writes", m.writes().length);
  // 🏁 Postseason plan + 🏈 ESPN hub (read-only; the mock has no Week 15–17 games, so every week is "none")
  const pu = P(Object.assign({ action: "deskact", op: "plan", tier: "U" }, me)), pl = P(Object.assign({ action: "deskact", op: "plan", tier: "L" }, me));
  out("plan U", { ok: pu.ok, final: pu.final, last: pu.last, write: pu.write, seeds: pu.seeds.map((x) => x.seed + ":" + x.owner + ":" + x.why), weeks: pu.weeks.map((w) => w.wk + ":" + w.state + ":" + w.games.length) });
  out("plan L", { ok: pl.ok, seeds: pl.seeds.length, weeks: pl.weeks.map((w) => w.wk + ":" + w.state + ":" + w.games.map((g) => g.label).join("|")) });
  out("planwrite off", P(Object.assign({ action: "deskact", op: "planwrite", tier: "U", week: 15, base: "" }, me)));
  const hub = P(Object.assign({ action: "deskact", op: "espnhub" }, me));
  const fb = P(Object.assign({ action: "deskact", op: "espnhub" }, me)).faab.test, fbase = {}; fb.teams.forEach((t) => { fbase[t.id] = t.left; });
  out("faab add", P(Object.assign({ action: "deskact", op: "faab", op2: "add", league: "test", teamId: fb.teams[0].id, amount: 15, base: fbase }, me)));
  out("faab guard", P(Object.assign({ action: "deskact", op: "faab", op2: "reset", league: "test", base: fbase }, me)));
  out("faab upper off", P(Object.assign({ action: "deskact", op: "faab", op2: "reset", league: "U", base: {} }, me)));
  // 🛠️ Fix a team: read, a lineup swap (bench ↔ starter), a drop, stale + eligibility guards
  const fx0 = P(Object.assign({ action: "deskact", op: "fix", league: "U" }, me)), ftm = fx0.teams[0].id;
  const fx = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: ftm }, me));
  out("fix read", { ok: fx.ok, write: fx.write, sp: fx.sp, slots: fx.slots.map((x) => x.name + x.n).join(" "), teams: fx.teams.length, roster: fx.roster.length });
  const fst = fx.roster.filter((r) => r.slot !== 20 && r.slot !== 21 && fx.roster.some((b) => b.slot === 20 && b.elig.indexOf(r.slot) >= 0))[0], fbn = fst && fx.roster.filter((b) => b.slot === 20 && b.elig.indexOf(fst.slot) >= 0)[0];
  out("fix swap", P(Object.assign({ action: "deskact", op: "fixdo", league: "U", team: ftm, sp: fx.sp, act: "move", items: [{ pid: fbn.pid, to: fst.slot }, { pid: fst.pid, to: 20 }], sig: fx.sig, note: "regress" }, me)));
  out("fix stale", P(Object.assign({ action: "deskact", op: "fixdo", league: "U", team: ftm, sp: fx.sp, act: "drop", pid: fbn.pid, sig: fx.sig }, me)));
  const fx2 = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: ftm }, me)), fqb = fx2.roster.filter((r) => r.elig.indexOf(0) < 0 && r.slot === 20)[0];
  out("fix elig", P(Object.assign({ action: "deskact", op: "fixdo", league: "U", team: ftm, sp: fx2.sp, act: "move", items: [{ pid: fqb.pid, to: 0 }], sig: fx2.sig }, me)));
  const ft = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[3].id }, me)), fm = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[2].id }, me));
  out("fix trade", P(Object.assign({ action: "deskact", op: "fixdo", league: "U", team: fx0.teams[2].id, sp: fm.sp, act: "trade", other: fx0.teams[3].id, give: [fm.roster[fm.roster.length - 1].pid], get: [ft.roster[ft.roster.length - 1].pid], sig: fm.sig, osig: ft.sig, note: "regress" }, me)));
  const fo1 = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[5].id }, me)), fo2 = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[6].id }, me));
  const fover = { action: "deskact", op: "fixdo", act: "tradeover", league: "U", team: fx0.teams[5].id, other: fx0.teams[6].id, sp: fo1.sp, give: [fo1.roster[fo1.roster.length - 1].pid], get: [fo2.roster[fo2.roster.length - 1].pid], sig: fo1.sig, osig: fo2.sig };
  out("fix override no reason", P(Object.assign({}, fover, me)));
  out("fix override", P(Object.assign({}, fover, { note: "regress: past the deadline" }, me)));
  const fo3 = P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[6].id }, me));
  out("fix override moved", fo3.roster.some((r) => r.pid === fover.give[0]));
  out("fix rename", P(Object.assign({ action: "deskact", op: "fixdo", league: "U", team: fx0.teams[4].id, act: "rename", abbrev: "ZZ", sig: P(Object.assign({ action: "deskact", op: "fix", league: "U", team: fx0.teams[4].id }, me)).sig }, me)));
  out("espnhub", { ok: hub.ok, can: hub.can.length, faabU: hub.faab.U.teams.length, budget: hub.faab.U.budget, left0: hub.faab.U.teams[0].left, log: hub.log.map((l) => l.what + ":" + l.res) });
  // 🧹 One-time test-data reset (commish 12/11): clear its marker, run the robot; offers, perks, chat, polls, feedback and
  // reactions go, the desk log, owners and awards stay, nothing emails; a second robot run does nothing.
  out("test reset", (() => { const mail0 = m.mail().length, desk = () => (P(Object.assign({ action: "chat", room: "desk" }, me)).messages || []).filter((l) => l.event === "RESET");
    const rows = (n) => (m.sheet(n) || [[]]).slice(1).filter((x) => x.join("") !== ""), b4 = { offers: rows("Offers").length, perks: rows("Perks").length, fb: rows("Feedback").length };
    m.prop("TEST_RESET", ""); m.tick(); const n1 = desk().length; m.tick();
    return { before: { offers: b4.offers > 0, perks: b4.perks > 0, fb: b4.fb > 0 }, after: { offers: rows("Offers").length, perks: rows("Perks").length, chat: rows("Chat").filter((x) => String(x[2]) !== "desk").length,
      polls: rows("Polls").length, fb: rows("Feedback").length, taps: rows("TapLog").length, beta: m.sheet("Owners")[0].indexOf("beta") < 0 || m.sheet("Owners").slice(1).every((x) => !x[m.sheet("Owners")[0].indexOf("beta")]) },
      note: (desk()[0] || {}).text, once: n1 === 1 && desk().length === 1, mail: m.mail().length - mail0, summaryOffers: P(Object.assign({ action: "summary" }, me)).offers.length }; })());
  // 🗓️ Season switch (commish 12/12): only the desk flips it; off-season stops the daily run's owner posts.
  out("season", (() => { const flip = (v) => P(Object.assign({ action: "deskact", op: "season", season: v, target: "" }, me)), mail0 = m.mail().length;
    const lg = () => (P(Object.assign({ action: "chat", room: "league" }, me)).messages || []).length;
    const before = P(Object.assign({ action: "summary" }, me)).season, bad = flip("maybe"), off = flip("off"), again = flip("off"), sum = P(Object.assign({ action: "summary" }, me)).season;
    const desk = P(Object.assign({ action: "desk" }, me)).season, l0 = lg(); m.prop("LAST_DAILY", ""); const run = P(Object.assign({ action: "deskact", op: "daily", target: "" }, me)), l1 = lg();
    const lines = (G({ action: "daily" }).run || {}).lines, back = flip("in"), after = P(Object.assign({ action: "summary" }, me)).season;
    return { before, bad, off, again, sum, desk, run: run.ok, leaguePosts: l1 - l0, lines, back, after, mail: m.mail().length - mail0 }; })());
  // 🗓️ Off-season steps (commish 12/12): Showdown winners, then post the provisional 2027 divisions (owners read them in summary).
  out("offseason", (() => { const A = (o) => P(Object.assign({ action: "deskact", target: "" }, o, me)), mail0 = m.mail().length;
    const badTier = A({ op: "showdown", tier: "X", winner: "a" }), su = A({ op: "showdown", tier: "U", winner: "Ed Peters" }), sl = A({ op: "showdown", tier: "L", winner: "Tony Trozzo" });
    const short = A({ op: "alignpost", divs: { A: ["a", "b"], B: ["c", "d", "e"], C: ["f", "g", "h"], D: ["i", "j", "k"] } });
    const dup = A({ op: "alignpost", divs: { A: ["a", "b", "c"], B: ["c", "d", "e"], C: ["f", "g", "h"], D: ["i", "j", "k"] } });
    const good = A({ op: "alignpost", divs: { A: ["a", "b", "c"], B: ["d", "e", "f"], C: ["g", "h", "i"], D: ["j", "k", "l"] } });
    const locked = A({ op: "showdown", tier: "U", winner: "Dan Reilly" }), owner = P({ action: "summary", owner: "Ben Funari", pin: "x" });
    const sum = P(Object.assign({ action: "summary" }, me)).off, notOwner = P({ action: "deskact", op: "alignclear", owner: "Ben Funari", pin: "x" }).ok;
    const frz = A({ op: "alignfreeze", ranks: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"] }), frzClear = A({ op: "alignclear" }).error, unfrz = A({ op: "alignfreeze", on: false }), clear = A({ op: "alignclear" }), frzNone = A({ op: "alignfreeze" }).error;
    A({ op: "showdown", tier: "U", winner: "" }); A({ op: "showdown", tier: "L", winner: "" });
    return { badTier, su: su.off.showdown, sl: sl.off.showdown, short: short.error, dup: dup.error, good: good.ok && good.off.align.divs.D, locked: locked.error, sumAlign: !!(sum.align && sum.align.divs.A.length === 3),
      notOwner, frozen: !!(frz.ok && frz.off.align.final), frzClear, unfrozen: unfrz.ok && !unfrz.off.align.final, frzNone, cleared: clear.ok && clear.off.align === null, end: P(Object.assign({ action: "summary" }, me)).off.showdown, mail: m.mail().length - mail0 }; })());
  out("divswap", (() => { // 🔁 Division Swap requests → commish approve → freeze (fee) → 2027 Upper schedule release; no mail
    const A = (o) => P(Object.assign({ action: "deskact", target: "" }, o, me)), mail0 = m.mail().length;
    const U = ["Mike Murello", "BJ Funari", "David Murello", "Braiden Snyder", "Jacob Nickman", "Tony Trozzo", "Dan Reilly", "Joe Reilly", "Ed Peters", "Jon Fetrow", "Ben Funari", "Sam Lavrinc"];
    const as = (o) => ({ owner: o, pin: pins[o] }), req = (o, b) => P(Object.assign({ action: "perk", perk: "divswap" }, b, as(o)));
    const before = req("David Murello", { swapWith: "Tony Trozzo" }).error;
    A({ op: "alignpost", divs: { A: U.slice(0, 3), B: U.slice(3, 6), C: U.slice(6, 9), D: U.slice(9, 12) } });
    const same = req("David Murello", { swapWith: "Mike Murello" }).error, outsider = req("Chris Johnson", { swapWith: "Mike Murello" }).error, short = req("Ben Funari", { swapWith: "Mike Murello" }).error;
    const r1 = req("David Murello", { swapWith: "Tony Trozzo" }), r2 = req("David Murello", { swapWith: "Dan Reilly" }), r3 = req("Jacob Nickman", { swapWith: "Sam Lavrinc" });
    const cancel = req("Jacob Nickman", { cancel: true }), cancelNone = req("Jacob Nickman", { cancel: true }).error, r4 = req("Tony Trozzo", { swapWith: "Jon Fetrow" });
    const sw = (r4.off.swaps || []).map((x) => x.owner + ">" + x.with + ":" + x.status);
    const deny = A({ op: "swapact", id: r1.id, decision: "approve" }).error, ok = A({ op: "swapact", id: r2.id, decision: "approve" });
    const eff = P(Object.assign({ action: "summary" }, me)).off;
    const noRanks = A({ op: "alignfreeze" }).error, frz = A({ op: "alignfreeze", ranks: U });
    const fee = (G({ action: "ledger" }).rows || []).filter((r) => r.type === "Division Swap").map((r) => [r.owner, r.amount, r.season, r.notes.replace(/\(DS\w+\)/, "")]);
    const after = req("Ed Peters", { swapWith: "Mike Murello" }).error;
    const R = U.slice(), rounds = []; for (let r = 0; r < 11; r++) { const w = []; for (let i = 0; i < 6; i++) w.push([R[i], R[11 - i]]); rounds.push(w); R.splice(1, 0, R.pop()); }
    const weeks = rounds.concat(rounds.slice(0, 3)), bad = A({ op: "schedpost", weeks: weeks.slice(0, 13) }).error;
    const twice = A({ op: "schedpost", weeks: weeks.map((w, i) => i === 0 ? [w[0], w[0], w[1], w[2], w[3], w[4]] : w) }).error, rel = A({ op: "schedpost", weeks, seed: 7 });
    const chk = A({ op: "espn27" }).check, e27 = A({ op: "espn27sched" }).error; // mock 2027 = the 2026 league with games played
    const unfrzBlocked = A({ op: "alignfreeze", on: false }).error, sc = A({ op: "schedclear" }), unfrz = A({ op: "alignfreeze", on: false });
    const feeGone = (G({ action: "ledger" }).rows || []).filter((r) => r.type === "Division Swap").length;
    A({ op: "alignclear" });
    return { before, same, outsider, short, r1: r1.ok, r2: r2.ok, r3: r3.ok, cancel: cancel.ok, cancelNone, sw, deny: !!deny, ok: ok.ok, effA: eff.align && eff.align.divs.A, swaps: (eff.swaps || []).map((x) => x.status),
      noRanks, frozen: frz.ok && frz.off.align.final.divs, fees: frz.off.align.final.fees.length, fee, after, bad, twice, released: rel.ok && rel.off.sched.weeks.length,
      chkU: chk && chk.U && [chk.U.renewed, chk.U.teams, chk.U.ghost, chk.U.reg, chk.U.started, (chk.U.missing || []).length, chk.U.divsMatch, chk.U.schedWeeks, chk.U.draft.type],
      chkL: chk && chk.L && [chk.L.renewed, chk.L.teams, chk.L.ghost, (chk.L.wrongTier || []).length], e27, unfrzBlocked, schedGone: sc.ok && !sc.off.sched, reopened: unfrz.ok && unfrz.off.swaps.map((x) => x.status), feeGone, mail: m.mail().length - mail0 }; })());
  out("contacts", (() => { // 📇 desk loads owner phone numbers (all or nothing), never the owner's texts opt-in; owners opt in themselves; no mail
    const A = (o) => P(Object.assign({ action: "deskact", target: "" }, o, me)), mail0 = m.mail().length, as = (o) => ({ owner: o, pin: pins[o] });
    const none = A({ op: "contacts", rows: [] }).error, badPh = A({ op: "contacts", rows: [{ owner: "Joe Reilly", phone: "555-1234" }, { owner: "Dan Reilly", phone: "4125550101" }] }).error;
    const who = A({ op: "contacts", rows: [{ owner: "Nobody Here", phone: "4125550101" }] }).error, notOwner = P(Object.assign({ action: "deskact", op: "contacts", target: "", rows: [{ owner: "Dan Reilly", phone: "4125550101" }] }, as("Joe Reilly"))).error;
    const ok = A({ op: "contacts", rows: [{ owner: "Joe Reilly", phone: "+1 (412) 555-0100" }, { owner: "Dan Reilly", phone: "412.555.0101", email: "dan@x.test" }] });
    const pick = (cs, o) => (cs || []).filter((c) => c.owner === o)[0];
    const desk = P(Object.assign({ action: "desk" }, me)), joe = pick(desk.contacts, "Joe Reilly"), ghost = (desk.contacts || []).some((c) => /ghost/i.test(c.team + c.owner));
    const set0 = P(Object.assign({ action: "settings" }, as("Joe Reilly"))), on = P(Object.assign({ action: "savesettings", phone: "4125550100", email: "", texts: true, notify: {} }, as("Joe Reilly")));
    const keep = A({ op: "contacts", rows: [{ owner: "Joe Reilly", phone: "4125550199" }] }), joe2 = pick(keep.contacts, "Joe Reilly");
    const seen = pick(P(Object.assign({ action: "summary" }, as("Dan Reilly"))).contacts, "Joe Reilly"), pub = JSON.stringify(G({ action: "owners" })).indexOf("555") >= 0;
    const clr = A({ op: "contacts", rows: [{ owner: "Joe Reilly", phone: "" }] }), joe3 = pick(clr.contacts, "Joe Reilly");
    const noNum = P(Object.assign({ action: "savesettings", phone: "", email: "", texts: true, notify: {} }, as("Joe Reilly"))).texts;
    const logs = (P(Object.assign({ action: "desk" }, me)).contacts || []).length;
    return { none, badPh, who, notOwner, ok: [ok.ok, ok.n, ok.phones, ok.emails], joe, ghost, texts0: set0.texts, on: on.texts, keptOptIn: joe2 && [joe2.phone, joe2.texts], seen, pub, cleared: joe3 && [joe3.phone, joe3.texts], noNum, logs, mail: m.mail().length - mail0 }; })());
}, 2200);
