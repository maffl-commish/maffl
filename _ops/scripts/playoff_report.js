// Readable Postseason Center report for one week: seeds, odds, clinched / out, magic numbers, next week's stakes and, for the last
// week, every team's scenarios. Read-only; prints to the terminal.
//   node _ops/scripts/playoff_report.js 2026 U 13          (season, tier, standings through that week)
//   node _ops/scripts/playoff_report.js 2026 L 12 --exact 20
"use strict";
const path = require("path");
const PO = require(path.join(__dirname, "..", "..", "lab/playoff-engine.js"));
const { buildInput } = require("./playoff_input.js");
const a = process.argv.slice(2), year = +a[0] || 2026, tier = a[1] === "L" ? "L" : "U", week = +a[2] || 13;
const ex = a.indexOf("--exact") >= 0 ? +a[a.indexOf("--exact") + 1] : 18;
const inp = buildInput(year, tier, week), A = PO.analyze(inp, { exactMax: ex }), name = {}; inp.teams.forEach((t) => (name[t.id] = t.ghost ? "MAFFL Ghost" : t.team));
const mark = { clinched: "✓", out: "✗", alive: "" };
console.log(`${year} ${tier === "U" ? "Upper" : "Lower"} after Week ${week}: ${A.open} games left, ${A.mode === "exact" ? "every one of " + A.outcomes.toLocaleString() + " outcomes checked" : A.outcomes.toLocaleString() + " simulated seasons"}\n`);
console.log("Seed Team                          W-L   Cr  Range  " + A.goals.map((g) => g.k.padStart(9)).join("") + (tier === "U" ? "  Div magic" : ""));
A.teams.slice().sort((x, y) => x.seedNow - y.seedNow).forEach((t) => console.log(
  String(t.seedNow).padStart(4) + " " + t.team.padEnd(29) + (t.w + "-" + t.l).padStart(5) + String(t.cr).padStart(5) + ("  " + t.best + "-" + t.worst).padEnd(8) +
  A.goals.map((g) => (mark[t.status[g.k]] + t.odds[g.k] + "%").padStart(9)).join("") + (tier === "U" ? String(t.magic == null ? "–" : t.magic).padStart(11) : "") + (t.points ? "  (points can decide)" : "")));
console.log(`\nWeek ${A.week} games, what rides on each (odds if the first team wins → if the second wins):`);
A.games.forEach((g) => { console.log(`  ${name[g.a]} v ${name[g.b]}  (${g.pA}% / ${Math.round((100 - g.pA) * 10) / 10}%)`);
  Object.keys(g.stakes).forEach((id) => console.log("     " + name[id].padEnd(28) + Object.keys(g.stakes[id]).map((k) => k + " " + g.stakes[id][k][0] + " → " + g.stakes[id][k][1]).join(" · "))); });
if (A.mode === "exact" && A.open <= 12 && inp.remaining.every((g) => g.wk === A.week)) {
  console.log("\nScenarios:");
  PO.scenarios(inp).teams.forEach((t) => { console.log(`  ${t.team}` + (t.clinched.length ? "  ✓ " + t.clinched.join(", ") : "") + (t.ifWin ? `  (win: #${t.ifWin.join("-#")}, lose: #${t.ifLose.join("-#")})` : ""));
    t.goals.filter((g) => g.kind !== "seed").forEach((g) => console.log(`     ${g.label} with ` + (g.when ? (g.when.anyOf ? g.when.anyOf.map((x) => x.join(" and ")).join("; or ") : g.when.items.join(g.when.any ? " or " : " and ")) : g.note))); });
}
