// 🗞️🚨 The Tuesday Edition's League chat post and Breaking news (daily.js), 1/1/2027. Runs the real daily.js + mod_sched.js bracket
// code on the real 2026 playoff field (Weeks 15–16 results from weekly.html), with a made-up Week 17.  node _ops/tests/news.js
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../.."), rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
let bad = 0; const ok = (name, yes, got) => { if (!yes) bad++; console.log((yes ? "ok   " : "FAIL ") + name + (yes ? "" : " → " + JSON.stringify(got))); };
function weeks() { const t = rd("weekly.html"), m = "const WEEKS = ", i = t.indexOf(m) + m.length; let d = 0, j = i; for (; j < t.length; j++) { if (t[j] === "[") d++; if (t[j] === "]" && !--d) break; } return new Function("return " + t.slice(i, j + 1))(); }
const WK = weeks(), norm = (s) => String(s || "").replace(/\s*\/\s*/g, "/").trim().toLowerCase();
const SEEDS = { U: ["Bad Attitude Gang", "Jake's Jagoffs", "Hadley's Comets", "Happy Valley Hammer Time", "South Hills FunShiners", "Marco Clair Kardiac Attack", "Mike Vicks Dog Sitting Co.", "The Prodigal Sons", "Turkey Hat Conglomerate", "Reilly's Reindeer", "The Big Bang Theory", "Southside Shooters"],
  L: ["The Best in The 'Burgh", "Sarge's Squad", "Tommy Phamclub", "Fightin Ferrets", "Steel City Champyinz", "The V-Unit", "Tony's Talented Team", "Portly Primates", "Camp Kes"] };
const w16 = WK.find((w) => w.weekNumber === 16), own = {};
Object.values(w16.upperTier).forEach((d) => d.forEach((t) => (own[t.team] = t.owner))); w16.lowerTier.forEach((t) => (own[t.team] = t.owner));

function world(o) {
  const S = { store: {}, posts: [], desk: [], html: o.html || "", season: o.season || "in", dbl: o.dbl || [], live: o.live || {}, lives: 0 };
  const L = {}, mk = (tier) => { const id = (t) => SEEDS[tier].indexOf(t) + 1, games = [];
    [15, 16].forEach((wk) => (WK.find((w) => w.weekNumber === wk).results || []).filter((r) => r.tier === tier && id(r.teamA) && id(r.teamB)).forEach((r) =>
      games.push({ id: games.length, wk, home: { t: id(r.teamA), pts: r.scoreA }, away: { t: id(r.teamB), pts: r.scoreB }, final: true, win: "HOME", tier: "WINNERS" })));
    ((o.w17 || {})[tier] || []).forEach((g) => games.push({ id: games.length, wk: 17, home: { t: id(g[0]), pts: g[1] }, away: { t: id(g[2]), pts: g[3] }, final: !!g[4], win: g[4] ? (g[1] > g[3] ? "HOME" : "AWAY") : "UNDECIDED", tier: "WINNERS" }));
    return { games, teams: SEEDS[tier].map((t, i) => ({ id: i + 1, team: t, owner: own[t] })), divNames: {}, reg: 14 }; };
  ["U", "L"].forEach((t) => (L[t] = mk(t)));
  const env = { SEASON: 2026, REPO: "x/y", REEL_MODE: "live", BOT: "MAFFL HQ", CHAT_MAX: 500, norm_: norm, etHour_: (d) => +d.toLocaleString("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }),
    season_: () => S.season, post_: (...a) => S.posts.push(a), deskPost_: (...a) => S.desk.push(a), dpbPublic_: () => S.dbl,
    Utilities: { formatDate: (d, tz, f) => (f === "EEE" ? d.toLocaleDateString("en-US", { timeZone: tz, weekday: "short" }) : "") },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => (S.html ? 200 : 500), getContentText: () => S.html }) },
    live_: (t) => { S.lives++; return S.live[t] || null; } };
  const src = rd("_ops/apps-script/mod_sched.js") + "\n;\n" + rd("_ops/apps-script/daily.js") + `
    ;dGet_ = function (k) { return S.store[k] == null ? null : JSON.parse(S.store[k]); }; dPut_ = function (k, v) { S.store[k] = JSON.stringify(v); };
    poBuild_ = function (t) { var sd = SEEDS[t].map(function (n, i) { return { seed: i + 1, id: i + 1, team: n }; }); return { L: L[t], S: sd, P: poPlan_(t, L[t], sd) }; }; return DAILY;`;
  const D = new Function("DAILY", "S", "L", "SEEDS", ...Object.keys(env), src)({}, S, L, SEEDS, ...Object.values(env));
  const snap = (wk, last) => (S.store.snapshot = JSON.stringify({ tiers: { U: { week: wk, last }, L: { week: wk, last } } })); snap(17, 16);
  return { S, D, L, snap };
}
const T = (s) => Date.parse(s), side = (team, pts, kicks) => ({ team, pts, players: kicks.map((k, i) => ({ n: "P" + i, slot: "RB", opp: "@X", kick: T(k) })).concat([{ n: "bench", slot: "BE", opp: "@X", kick: T("2027-01-05T01:15:00Z") }]) });
const SUN = "2027-01-03T18:00:00Z", MNF = "2027-01-05T01:15:00Z", sunNight = T("2027-01-04T01:30:00Z"), monLate = T("2027-01-05T06:00:00Z"), tue = T("2027-01-05T10:15:00Z");
const MIKE = "Bad Attitude Gang", DAVE = "Marco Clair Kardiac Attack", field = { U: [[MIKE, 0, DAVE, 0], ["Jake's Jagoffs", 0, "Happy Valley Hammer Time", 0], ["Mike Vicks Dog Sitting Co.", 0, "The Prodigal Sons", 0]], L: [["The Best in The 'Burgh", 0, "Sarge's Squad", 0]] };
const live = (a, b) => ({ U: { ok: true, week: 17, games: [{ home: a, away: b }] }, L: { ok: true, week: 17, games: [] } });

// --- what's on the line in Week 17
let w = world({ w17: field }); w.D.news(sunNight, true);
const plan = Object.values(JSON.parse(w.S.store.newsplan)).flat().map((g) => g.k).sort().join(",");
ok("Week 17 settles the title, 3rd place, 7th and the Lower title, and nothing already decided", plan === "final,lower,place7,third", plan);
// --- live calls
w = world({ w17: field, live: live(side(MIKE, 150, [SUN, MNF]), side(DAVE, 120, [SUN, SUN])) }); w.D.news(sunNight, true);
ok("Sunday night: the loser is done and trails by 30 → called early", w.S.store.news && JSON.parse(w.S.store.news)[0].k === "final" && JSON.parse(w.S.store.news)[0].w.owner === "Mike Murello" && JSON.parse(w.S.store.news)[0].live === true, w.S.store.news);
w.D.news(monLate, true); ok("…and only once", JSON.parse(w.S.store.news).length === 1, w.S.store.news);
w = world({ w17: field, live: live(side(MIKE, 150, [SUN, SUN]), side(DAVE, 120, [SUN, MNF])) }); w.D.news(sunNight, true); ok("the trailing side still has a Monday player → wait", !w.S.store.news, w.S.store.news);
w = world({ w17: field, live: live(side(MIKE, 127, [SUN, MNF]), side(DAVE, 120, [SUN, SUN])) }); w.D.news(sunNight, true); ok("a 7-point lead with a player left → wait", !w.S.store.news, w.S.store.news);
w = world({ w17: field, live: live(side(MIKE, 121.5, [SUN]), side(DAVE, 120, [SUN])) }); w.D.news(monLate, true); ok("1.5 points apart → wait for the official score", !w.S.store.news, w.S.store.news);
w = world({ w17: field, dbl: [{ owner: "David Murello", week: 17 }], live: live(side(MIKE, 150, [SUN]), side(DAVE, 120, [SUN])) }); w.D.news(monLate, true); ok("a Double Player Bonus in the game → wait", !w.S.store.news, w.S.store.news);
const noSched = side(DAVE, 120, [SUN, SUN]); noSched.players.forEach((p) => { p.opp = "BYE"; p.kick = null; });
w = world({ w17: field, live: live(side(MIKE, 150, [SUN]), noSched) }); w.D.news(monLate, true); ok("NFL schedule unreadable → wait", !w.S.store.news, w.S.store.news);
// --- official finals
const fin = { U: [[MIKE, 140, DAVE, 150, 1], ["Jake's Jagoffs", 130, "Happy Valley Hammer Time", 120, 1], ["Mike Vicks Dog Sitting Co.", 99, "The Prodigal Sons", 101, 1]], L: [["The Best in The 'Burgh", 111, "Sarge's Squad", 110, 1]] };
w = world({ w17: fin }); let n = w.D.news(tue, true), N = JSON.parse(w.S.store.news);
ok("Tuesday: all four finals, with winners, scores and series", n === 4 && N.find((x) => x.k === "final").w.team === DAVE && N.find((x) => x.k === "final").ws === 150 && N.find((x) => x.k === "place7").w.team === "The Prodigal Sons" && N.find((x) => x.k === "place7").sw === 2 && N.find((x) => x.k === "place7").sl === 1 && N.find((x) => x.k === "lower").l.team === "Sarge's Squad", N);
ok("one line on the desk, nothing in League chat", w.S.desk.length === 1 && !w.S.posts.length, w.S);
ok("a second look adds nothing", w.D.news(tue, true) === 0); ok("no ESPN scoreboard call once it's all known", w.S.lives === 0, w.S.lives);
w = world({ w17: fin, season: "off" }); ok("off-season: no new bulletins", w.D.news(tue, true) === 0 && !w.S.store.news);
w = world({ w17: fin }); w.snap(16, 15); ok("Weeks 15–16 are never told again", w.D.news(tue, true) === 0 && !w.S.store.news, w.S.store.news);
w = world({ w17: fin }); ok("quiet hours: no check on a Friday", w.D.news(T("2027-01-08T17:00:00Z")) === 0 && !w.S.store.newsplan);
// --- the League chat headline
const real = rd("weekly.html"), e16 = w.D.editionIn(real, 16); ok("reads the real Week 16 edition", e16 && e16.headline === w16.edition.headline && e16.deck === w16.edition.deck, e16); ok("a week without one reads as none", w.D.editionIn(real, 15) === null);
w = world({ html: real }); ok("Week 16 isn't posted again", w.D.edition(tue) === null && !w.S.posts.length, w.S.posts);
const html17 = real.replace("const WEEKS = [", 'const WEEKS = [\n  {\n    weekNumber: 17,\n    edition: {\n      headline: "Dave \\"wins\\" it all",\n      deck: "The deck.",\n      stories: [{ kicker: "a", headline: "not this one" }]\n    },\n    headline: "old"\n  },');
w = world({ html: real }); w.snap(17, 17); ok("Week 17 final, edition not out yet → wait", w.D.edition(tue) === null && !w.S.posts.length);
w.S.html = html17; w.S.season = "off"; ok("the edition lands after the off-season switch → posted", w.D.edition(tue + 36e5) === 17 && w.S.posts.length === 1, w.S.posts);
ok("headline, deck, tap-through", w.S.posts[0][3] === '🗞️ The Tuesday Edition · Week 17\nDave "wins" it all\nThe deck.' && w.S.posts[0][4] === "ed:17" && w.S.posts[0][5] === "EDITION", w.S.posts[0]);
w.D.edition(tue + 72e5); ok("once", w.S.posts.length === 1);
w = world({ html: real }); w.snap(17, 17); w.S.store.lines_w17 = JSON.stringify({ tiers: { U: { headline: "Upper line" }, L: { headline: "Lower line" } } }); w.D.edition(tue); w.D.edition(tue + 6 * 36e5); const early = w.S.posts.length; w.D.edition(tue + 7.1 * 36e5);
ok("no edition by noon → the daily run's headline goes out", early === 0 && w.S.posts.length === 1 && /Upper line\nLower line$/.test(w.S.posts[0][3]), w.S.posts);
console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
