// Builds playoff-engine input (lab/playoff-engine.js) from repo data, for one season, tier and week.
//   teams, divisions, credits : the Pulse's standings for that week (weekly.html WEEKS, the credit balances it printed)
//   played                    : data/MAFFL_Matchups_NoConsolation.csv regular-season rows (Ghost games included), through that week
//   remaining                 : schedule-data.js fixtures after that week (Weeks to 14)
//   insured                   : data/Credit_Log.csv rows for the season whose type or notes say insurance, approved
// Owner names resolve through data/MAFFL_Owner_Registry.csv aliases (governance rule 1). Read-only.
//
//   node _ops/scripts/playoff_input.js 2026 U 13   → prints the input JSON
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/^﻿/, "");

function csv(text) { // small RFC-4180 reader (quoted fields, commas, newlines in quotes)
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
function extract(src, marker) { // same scanner as lab/index.html extract()
  const i = src.indexOf(marker); if (i < 0) return undefined;
  const k = i + marker.length, open = src[k], close = open === "[" ? "]" : "}"; let d = 0, j = k;
  for (; j < src.length; j++) { if (src[j] === open) d++; if (src[j] === close) { d--; if (!d) break; } }
  return new Function("return " + src.slice(k, j + 1))();
}
let REG = null;
function ownerId(name) {
  if (/ghost/i.test(name || "")) return "ghost";
  if (!REG) { REG = {}; csv(read("data/MAFFL_Owner_Registry.csv")).forEach((r) => String(r.aliases || "").split("|").concat(r.canonical_name).forEach((a) => { REG[a.trim().toLowerCase()] = r.owner_id; })); }
  const id = REG[String(name || "").trim().toLowerCase()];
  if (!id) throw new Error("Owner not in the registry: " + name + " (add the spelling to data/MAFFL_Owner_Registry.csv)");
  return id;
}

function buildInput(year, tier, week, opts) {
  opts = opts || {};
  const T = tier === "L" ? "L" : "U", tierName = T === "U" ? "Upper" : "Lower";
  const WEEKS = extract(read("weekly.html"), "const WEEKS = ");
  const W = WEEKS.find((w) => w.weekNumber === week);
  if (!W) throw new Error("No Pulse standings for Week " + week);
  const teams = [];
  if (T === "U") Object.keys(W.upperTier).forEach((k) => W.upperTier[k].forEach((r) => teams.push({ id: ownerId(r.owner), owner: r.owner, team: r.team, div: k.replace(/^div/, ""), cr: r.credits, w: r.w, l: r.l })));
  else W.lowerTier.forEach((r) => teams.push(/ghost/i.test(r.team) ? { id: "ghost", team: r.team, ghost: true } : { id: ownerId(r.owner), owner: r.owner, team: r.team, cr: r.credits, w: r.w, l: r.l }));
  // purchase order = row order in the credit log (it is kept in the order spends come in); opts.insured adds teams after those
  const ins = {}; let nIns = 0; csv(read("data/Credit_Log.csv")).forEach((r) => { if (String(r.Season) === String(year) && String(r["Approved?"]).trim() === "Y" && /insurance/i.test((r["Credit Type"] || "") + " " + (r.Notes || ""))) { const id = ownerId(r.Owner); if (!ins[id]) ins[id] = ++nIns; } });
  (opts.insured || []).forEach((id) => { if (!ins[id]) ins[id] = ++nIns; });
  teams.forEach((t) => { if (!t.ghost) t.ins = ins[t.id] || false; });
  const played = csv(read("data/MAFFL_Matchups_NoConsolation.csv")).filter((r) => +r.Year === year && r.Tier === tierName && r.Is_Playoffs === "False" && +r.Week <= week && +r.Week <= 14)
    .map((r) => ({ wk: +r.Week, a: ownerId(r.Winner_Owner), b: ownerId(r.Loser_Owner), as: +r.Winner_Score, bs: +r.Loser_Score }));
  global.window = global; delete global.SCHEDULE_DATA; new Function(read("schedule-data.js"))();
  const remaining = global.SCHEDULE_DATA.games.filter((g) => g[1] === T && g[0] > week && g[0] <= 14).map((g) => ({ wk: g[0], a: ownerId(g[2]), b: ownerId(g[3]) }));
  return { year, tier: T, week, teams, played, remaining };
}
module.exports = { buildInput, ownerId };
if (require.main === module) { const [y, t, w] = process.argv.slice(2); console.log(JSON.stringify(buildInput(+y || 2026, t || "U", +w || 13), null, 1)); }
