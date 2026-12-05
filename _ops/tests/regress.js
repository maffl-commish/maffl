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
const pins = m.pins(), me = { owner: "Mike Murello", pin: "GRONK-PISTOL" };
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
out("login", P({ action: "login", pin: "GRONK-PISTOL" }));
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
out("deskact beta", P(Object.assign({ action: "deskact", op: "beta", target: "Sam Lavrinc", on: true }, me)));
out("deskact daily", P(Object.assign({ action: "deskact", op: "daily", target: "" }, me)));
out("feedback", P(Object.assign({ action: "feedback", mood: "up", note: "nice", kind: "button", where: "Home", ctx: "" }, me)));
{ const tb = { owner: "Dan Reilly", pin: pins["Dan Reilly"] }; // 💡 Ideas & feedback: any owner, beta or not
  out("feedback nonbeta button", P(Object.assign({ action: "feedback", mood: "up", note: "x", kind: "button", where: "Home" }, tb)));
  out("feedback rate", P(Object.assign({ action: "feedback", kind: "rate", stars: 4, note: "Love the reel", where: "Ideas & feedback" }, tb)));
  out("feedback rate empty", P(Object.assign({ action: "feedback", kind: "rate", stars: 0, note: " ", where: "Ideas & feedback" }, tb)));
  out("feedback rate desk", (P(Object.assign({ action: "chat", room: "desk" }, me)).messages || []).filter((l) => l.event === "rate").map((l) => l.text)); }
out("taplog",P(Object.assign({ action: "taplog", taps: [["tab", "home", "Home"]], session: "s1" }, me)));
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
  // 🎭 seed data: build, rebuild (wipes first), what a tester sees, wipe; nothing emails
  const mail0 = m.mail().length;
  const shape = (r) => ({ ok: r.ok, offers: r.offers > 0, perks: r.perks > 0, msgs: r.msgs > 0, block: r.block > 0, skipped: r.skipped });
  out("seed", shape(P(Object.assign({ action: "deskact", op: "seed", target: "" }, me))));
  out("reseed", (() => { const r = P(Object.assign({ action: "deskact", op: "seed", target: "" }, me)); return Object.assign(shape(r), { wipedAll: r.wiped.offers > 0 && r.wiped.msgs > 0 }); })());
  out("seed desk", (() => { const d = P(Object.assign({ action: "desk" }, me)); return { staged: d.seed.offers > 0 && d.seed.perks > 0, untagged: d.seed.untagged.offers > 0, espnNoSeed: d.espn.every((x) => !/^PSD/.test(x.id)) }; })());
  out("seed tester offers", (() => { const ch = { owner: "Charles Lavrinc", pin: pins["Charles Lavrinc"] }; return [...new Set(P(Object.assign({ action: "summary" }, ch)).offers.filter((o) => /^TSD/.test(o.id)).map((o) => o.status + (o.reason ? "/" + o.reason : "")))].sort(); })());
  out("seed ledger", (() => { const l = m.get({ action: "ledger" }); return { seedRows: l.rows.some((r) => r.seed) }; })());
  out("adopt", P(Object.assign({ action: "deskact", op: "adopt", target: "" }, me)));
  out("adopt desk", P(Object.assign({ action: "desk" }, me)).seed.untagged);
  out("unseed", (() => { const r = P(Object.assign({ action: "deskact", op: "unseed", target: "" }, me)); return { ok: r.ok, all: r.offers > 0 && r.perks > 0 && r.msgs > 0 }; })());
  out("unseed desk", P(Object.assign({ action: "desk" }, me)).seed);
  out("seed mail", m.mail().length - mail0);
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
}, 2200);
