// MAFFL postseason bracket for the robot (Weeks 15–17): seeds, every game MAFFL plays each week, labels for gold, results so far.
// Same rules as the 🏆 Postseason Center (weekly.html pcState, lab/index.html psState):
//   Upper #1-2 bye · Wk 15 Wild Card #4v5 (winner plays #1) and #3v6 (winner plays #2) · Wk 16 semifinals · Wk 17 final + 3rd place
//   best-of-3 series (first to 2) Wks 15–17: Upper #7v8 Consolation, #9v10 Relegation Showdown, #11v12 Consolation (both relegated);
//   Lower #1v2 Promotion Consolation (both promoted), #3v4 Promotion Showdown. A series decided in 2 games has no Game 3.
// Seeds: lab/playoff-engine.js seedNow on the Week 14 Pulse standings (playoff_input.js buildInput), so they match the page.
// Results: data/MAFFL_Matchups_Clean.csv rows for Weeks 15..(through), any Game_Type, matched by owner (registry aliases).
// Gold labels (CAPTURE_SYSTEM_PROMPT "Postseason", 2025 rows): Wild Card = Quarterfinal, Semifinal, Championship, ThirdPlace
// (Is_Playoffs True); every series game and every ESPN game MAFFL doesn't need = Consolation (Is_Playoffs False).
// Read-only. Prints JSON.
//   node _ops/scripts/postseason_bracket.js 2026 14     → bracket with results through Week 14 (i.e. none): Week 15's games
//   node _ops/scripts/postseason_bracket.js 2026 15     → results through Week 15: Week 15 games with scores, Week 16's games
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const PO = require(path.join(ROOT, "lab/playoff-engine.js"));
const { buildInput, ownerId } = require("./playoff_input.js");
const LAST_REG = 14;
const CR = { U: { champ: 15, second: 12, semi: 7, wc: 6, c7: 5, c8: 4, rsw: 3, rsl: 1, c11w: 1, c11l: 0 },
             L: { p1w: 15, p1l: 12, psw: 10, psl: 8, safe: 5 } };

function csv(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}

function seeds(year, T) {
  const inp = buildInput(year, T, LAST_REG);
  const byId = {}; inp.teams.forEach((t) => { byId[t.id] = t; });
  return PO.seedNow(inp).filter((s) => s.id !== "ghost").map((s, i) => ({ seed: i + 1, id: s.id, team: byId[s.id].team, owner: byId[s.id].owner, w: s.w, l: s.l }));
}

function bracket(year, through, opts) {
  opts = opts || {};
  const U = opts.seedsU || seeds(year, "U"), L = opts.seedsL || seeds(year, "L");
  const rows = (opts.rows || csv(fs.readFileSync(path.join(ROOT, "data/MAFFL_Matchups_Clean.csv"), "utf8").replace(/^﻿/, "")))
    .filter((r) => +r.Year === year && +r.Week > LAST_REG && +r.Week <= through);
  const play = (wk, a, b) => {
    if (!a || !b || wk > through) return null;
    const r = rows.find((x) => +x.Week === wk && ((ownerId(x.Winner_Owner) === a.id && ownerId(x.Loser_Owner) === b.id) || (ownerId(x.Winner_Owner) === b.id && ownerId(x.Loser_Owner) === a.id)));
    if (!r) return { missing: true };
    const aWon = ownerId(r.Winner_Owner) === a.id;
    return { w: aWon ? a : b, l: aWon ? b : a, ws: +r.Winner_Score, ls: +r.Loser_Score, type: r.Game_Type };
  };
  const ok = (r) => r && !r.missing;
  const u = (n) => U[n - 1], l = (n) => L[n - 1];
  const games = [];   // every game MAFFL needs, by week
  const add = (g) => { games.push(g); return g; };
  const q1 = add({ wk: 15, tier: "Upper", round: "Wild Card", type: "Quarterfinal", playoffs: true, a: u(4), b: u(5), next: "winner plays #1 in Week 16", r: play(15, u(4), u(5)) });
  const q2 = add({ wk: 15, tier: "Upper", round: "Wild Card", type: "Quarterfinal", playoffs: true, a: u(3), b: u(6), next: "winner plays #2 in Week 16", r: play(15, u(3), u(6)) });
  const s1 = add({ wk: 16, tier: "Upper", round: "Semifinal", type: "Semifinal", playoffs: true, a: u(1), b: ok(q1.r) ? q1.r.w : null, bWait: "winner of #4 v #5", next: "winner plays for the title" });
  const s2 = add({ wk: 16, tier: "Upper", round: "Semifinal", type: "Semifinal", playoffs: true, a: u(2), b: ok(q2.r) ? q2.r.w : null, bWait: "winner of #3 v #6", next: "winner plays for the title" });
  s1.r = play(16, s1.a, s1.b); s2.r = play(16, s2.a, s2.b);
  const hiLo = (x, y) => (U.indexOf(x) < U.indexOf(y) ? [x, y] : [y, x]);
  const both = ok(s1.r) && ok(s2.r), fin = both ? hiLo(s1.r.w, s2.r.w) : [null, null], third = both ? hiLo(s1.r.l, s2.r.l) : [null, null];
  const f = add({ wk: 17, tier: "Upper", round: "Championship", type: "Championship", playoffs: true, a: fin[0], b: fin[1], aWait: "semifinal winner", bWait: "semifinal winner", stakes: `champion +${CR.U.champ} CR, runner-up +${CR.U.second} CR` });
  const t3 = add({ wk: 17, tier: "Upper", round: "3rd place", type: "ThirdPlace", playoffs: true, a: third[0], b: third[1], aWait: "semifinal loser", bWait: "semifinal loser", stakes: `bragging rights (both semifinal losers already have +${CR.U.semi} CR)` });
  f.r = play(17, f.a, f.b); t3.r = play(17, t3.a, t3.b);
  q1.stakes = q2.stakes = `loser +${CR.U.wc} CR (Wild Card loss)`; s1.stakes = s2.stakes = `loser +${CR.U.semi} CR (semifinal loss); winner plays for the title`;

  const series = [];
  const mk = (tier, a, b, name, stakes, crs) => {
    if (!a || !b) return;
    const s = { tier, name, a, b, stakes, cr: crs, wa: 0, wb: 0, games: [] };
    [15, 16, 17].forEach((wk) => {
      if (s.wa >= 2 || s.wb >= 2 || wk > through + 1) return;   // later games depend on results not in yet
      const before = `${s.wa}-${s.wb}`;
      const g = add({ wk, tier, round: name, type: "Consolation", playoffs: false, a, b, series: name, game: s.games.length + 1, seriesBefore: before,
        stakes: s.wa === 1 && s.wb === 1 ? "Game 3 decides it: " + stakes.join("; ") : stakes.join("; ") });
      if (wk > through) return;
      g.r = play(wk, a, b);
      if (!ok(g.r)) return;
      s.games.push({ wk, w: g.r.w.team, ws: g.r.ws, ls: g.r.ls });
      if (g.r.w === a) s.wa++; else s.wb++;
    });
    s.done = s.wa >= 2 || s.wb >= 2;
    if (s.done) { s.winner = (s.wa >= 2 ? a : b).team; s.loser = (s.wa >= 2 ? b : a).team; }
    series.push(s);
  };
  mk("Upper", u(7), u(8), "Consolation series #7 v #8", ["winner finishes 7th (+5 CR)", "loser 8th (+4 CR)"], [CR.U.c7, CR.U.c8]);
  mk("Upper", u(9), u(10), "Relegation Showdown", ["winner stays in Upper (+3 CR)", "loser goes down to Lower (+1 CR)"], [CR.U.rsw, CR.U.rsl]);
  mk("Upper", u(11), u(12), "Consolation series #11 v #12", ["both are relegated", "winner +1 CR, loser 0"], [CR.U.c11w, CR.U.c11l]);
  mk("Lower", l(1), l(2), "Promotion Consolation", ["both move up to Upper", "winner takes the Lower title (+15 CR), loser +12 CR"], [CR.L.p1w, CR.L.p1l]);
  mk("Lower", l(3), l(4), "Promotion Showdown", ["winner moves up to Upper (+10 CR)", "loser stays in Lower (+8 CR)"], [CR.L.psw, CR.L.psl]);

  const lite = (t) => (t ? { seed: t.seed, team: t.team, owner: t.owner } : null);
  const out = (g) => ({ wk: g.wk, tier: g.tier, round: g.round, type: g.type, playoffs: g.playoffs,
    a: lite(g.a), b: lite(g.b), aWait: g.aWait || null, bWait: g.bWait || null, game: g.game || null, seriesBefore: g.seriesBefore || null,
    stakes: g.stakes || null, next: g.next || null,
    result: ok(g.r) ? { winner: g.r.w.team, ws: g.r.ws, loser: g.r.l.team, ls: g.r.ls, goldType: g.r.type } : g.r && g.r.missing ? "missing" : null });
  return {
    year, through,
    seeds: { Upper: U.map(lite), Lower: L.map(lite) },
    games: games.sort((x, y) => x.wk - y.wk).map(out),
    series: series.map((s) => ({ tier: s.tier, name: s.name, a: lite(s.a), b: lite(s.b), score: `${s.wa}-${s.wb}`, done: s.done, winner: s.winner || null, loser: s.loser || null, games: s.games })),
    champion: ok(f.r) ? f.r.w.team : null
  };
}

module.exports = { bracket, seeds };
if (require.main === module) {
  const [y, t] = process.argv.slice(2);
  console.log(JSON.stringify(bracket(+y || 2026, +t || LAST_REG), null, 1));
}
