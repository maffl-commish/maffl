// MAFFL season close (audit 12/16/2026): once Week 17 is final, write every team's finish credits, the season's prizes
// and next season's dues into the official files, the same way every year, so the books check can prove them.
//
// Reads (never edits) the results: data/MAFFL_Matchups_Clean.csv through Week 17, seeds and series from
// _ops/scripts/postseason_bracket.js (same rules as the Postseason Center), weekly high scores from gold Weeks 1-14.
// Writes, only with --write, and only what isn't there yet (safe to re-run; each step skips when its rows exist):
//   data/Credit_Log.csv   one "Season Result" finish row per team (rulebook credit table), tagged [season-close YYYY]
//   data/prize.csv        champion / runner-up per tier, Lower 3rd (Promotion Showdown winner), 4 division winners,
//                         weekly high-score counts, from the 67/33 pool ($100 x teams)
//   prize.html            the same payouts in the prize_events list (the page embeds them; 2025 was entered the same way)
//   data/Dues_Log.csv     next season's dues: $100 minus this season's winnings; $100+ winnings cover them (Prize-YYYY)
//   data/MAFFL_Division_History_2005_2025.csv  fills this season's alignment rows (added before the season, rank and
//                         record blank) with each team's final regular-season Division_Rank and W-L-T. Upper rank is
//                         within the division by the rulebook's division tiebreaks (the Postseason Center's); Lower rank
//                         is the Lower standings. W-L-T counts real games only (no Ghost games), like Owner_Seasons.
// Then the season-close workflow rebuilds credits.html (gen-credits.ps1 -Write), prize.html dues rows (gen-prize.ps1 -Write),
// Owner_Seasons (gen-owner-seasons.ps1 -Write) and history.html (gen-history.ps1 -Write), runs validate.ps1 and the books
// check, and commits.
// Award credits (weekly highs, Most Points, Blowout, Individual High, Survivor) are NOT written here: they go through the
// desk's To do approvals and the credit robot, like every other app credit.
//
//   node _ops/scripts/season_close.js 2026              plan: prints what it would write (Markdown)
//   node _ops/scripts/season_close.js 2026 --json       plan as JSON (the books check reads this)
//   node _ops/scripts/season_close.js 2026 --write      write the files (stops if the season isn't final)
//   node _ops/scripts/season_close.js 2026 --sim        TEST ONLY: pretend the higher seed won every postseason game
//   node _ops/scripts/season_close.js 2026 --sim-rows   TEST ONLY: print those simulated games as gold CSV lines
//   --report PATH                                       also save the plan/result as Markdown (e.g. _ops/audit/2026_season_close.md)
//   --root DIR                                          work on a copy of the repo (tests)
"use strict";
const fs = require("fs"), path = require("path");
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const has = (k) => args.includes(k);
const ROOT = path.resolve(opt("--root") || path.join(__dirname, "..", ".."));
const YEAR = +args.find((a) => /^\d{4}$/.test(a)) || 2026;
const LAST_REG = 14, FINAL_WK = 17;
const { bracket, seeds } = require(path.join(ROOT, "_ops/scripts/postseason_bracket.js"));
const { ownerId, buildInput } = require(path.join(ROOT, "_ops/scripts/playoff_input.js"));
const PO = require(path.join(ROOT, "lab/playoff-engine.js"));
const DIVHIST = "data/MAFFL_Division_History_2005_2025.csv";
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^﻿/, "");

// Finish credits (rulebook; same numbers as postseason_bracket.js CR). Credit Type names follow the 2025 rows.
const FIN = {
  champ: ["Championship Winner", 15], second: ["Championship Runner-Up", 12], semi: ["Playoff Semifinalists", 7], wc: ["Playoff Quarterfinalists", 6],
  c7: ["Safe (Non-Playoff) - Consolation Winner", 5], c8: ["Safe (Non-Playoff) - Consolation Loser", 4],
  rsw: ["Relegation Showdown Winner", 3], rsl: ["Relegation Showdown Loser / Consolation Game Winner", 1],
  c11w: ["Relegation Showdown Loser / Consolation Game Winner", 1], c11l: ["Relegated - Consolation Loser", 0],
  p1w: ["Automatic Promotion - Consolation Winner", 15], p1l: ["Automatic Promotion - Consolation Loser", 12],
  psw: ["Promotion Showdown Winner", 10], psl: ["Promotion Showdown Loser", 8], safe: ["Safe (Lower-Tier)", 5]
};
// Prize shares of each tier's pool (2025 payouts: Upper $1,407 -> 704 / 211 / 4 x 53 / 14 x 20; Lower $693 -> 347 / 104 / 104 / 14 x 10).
const SHARE = { U: { champ: 0.5, second: 0.15, div: 0.15 / 4, weekly: 0.2 / 14 }, L: { champ: 0.5, second: 0.15, third: 0.15, weekly: 0.2 / 14 } };

function csv(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const cell = (v) => { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const line = (a) => a.map(cell).join(",");
const canon = {}; csv(rd("data/MAFFL_Owner_Registry.csv")).forEach((r) => { canon[r.owner_id] = r.canonical_name; });
const slashed = (name) => String(name).replace(/\s*\/\s*/g, "/");   // prize.csv / prize.html / Dues_Log spelling

// ---------------------------------------------------------------- results
function goldRows() { return csv(rd("data/MAFFL_Matchups_Clean.csv")).filter((r) => +r.Year === YEAR); }

function simRows(U, L) {   // TEST ONLY: the higher seed wins every game it needs, 150-100
  const rows = [];
  for (let wk = 15; wk <= FINAL_WK; wk++) {
    const b = bracket(YEAR, wk - 1, { rows, seedsU: U, seedsL: L });
    b.games.filter((g) => g.wk === wk && g.a && g.b).forEach((g) => {
      const [w, l] = g.a.seed < g.b.seed ? [g.a, g.b] : [g.b, g.a];
      rows.push({ Year: String(YEAR), Week: String(wk), Tier: g.tier, Is_Playoffs: g.playoffs ? "True" : "False", Game_Type: g.type, Winner_Owner: w.owner, Winner_Team: w.team, Winner_Score: "150", Loser_Owner: l.owner, Loser_Team: l.team, Loser_Score: "100" });
    });
  }
  return rows;
}

// Final regular-season standings for Division_History: Upper ranked within each division (rulebook: win %, credits,
// division win %, points for; the division winner is the Postseason Center's), Lower by the Lower standings.
function divStandings() {
  const real = {}, add = (id, k) => { real[id] = real[id] || { w: 0, l: 0, t: 0 }; real[id][k]++; };
  const reg = goldRows().filter((r) => +r.Week <= LAST_REG && r.Game_Type === "Regular");
  reg.forEach((r) => { const a = ownerId(r.Winner_Owner), b = ownerId(r.Loser_Owner);
    if (+r.Winner_Score === +r.Loser_Score) { add(a, "t"); add(b, "t"); } else { add(a, "w"); add(b, "l"); } });
  const out = [];
  ["U", "L"].forEach((T) => {
    const inp = buildInput(YEAR, T, LAST_REG), info = {}; inp.teams.forEach((t) => { info[t.id] = t; });
    const sn = PO.seedNow(inp).filter((s) => s.id !== "ghost");
    sn.forEach((s) => { if (!real[s.id]) real[s.id] = { w: 0, l: 0, t: 0 }; });
    if (T === "L") { sn.forEach((s, i) => out.push({ tier: "Lower", division: "Lower Tier", rank: i + 1, id: s.id, owner: canon[s.id] || info[s.id].owner, team: s.team, ...real[s.id] })); return; }
    const pct = (s) => (s.w + s.l + s.t ? (s.w + s.t / 2) / (s.w + s.l + s.t) : 0);
    [...new Set(sn.map((s) => info[s.id].div))].sort().forEach((d) => {
      const mates = sn.filter((s) => info[s.id].div === d), ids = new Set(mates.map((s) => s.id));
      const dr = {}; mates.forEach((s) => { dr[s.id] = { w: 0, l: 0, t: 0 }; });
      reg.forEach((r) => { const a = ownerId(r.Winner_Owner), b = ownerId(r.Loser_Owner); if (!ids.has(a) || !ids.has(b)) return;
        if (+r.Winner_Score === +r.Loser_Score) { dr[a].t++; dr[b].t++; } else { dr[a].w++; dr[b].l++; } });
      const win = mates.find((s) => s.why === "div");
      const rest = mates.filter((s) => s !== win).sort((a, b) => (pct(b) - pct(a)) || (b.cr - a.cr) || (pct(dr[b.id]) - pct(dr[a.id])) || (b.pf - a.pf));
      [win].concat(rest).forEach((s, i) => out.push({ tier: "Upper", division: "Division " + d, rank: i + 1, id: s.id, owner: canon[s.id] || info[s.id].owner, team: s.team, ...real[s.id] }));
    });
  });
  return out;
}

function plan() {
  const U = seeds(YEAR, "U"), L = seeds(YEAR, "L");
  const sim = has("--sim") ? simRows(U, L) : null;
  const gold = sim ? goldRows().concat(sim) : goldRows();
  const b = bracket(YEAR, FINAL_WK, { rows: sim ? gold.filter((r) => +r.Week > LAST_REG) : undefined, seedsU: U, seedsL: L });
  const lastWk = Math.max(0, ...gold.map((r) => +r.Week));
  const champ = b.games.find((g) => g.type === "Championship");
  const final = !!(champ && champ.result && champ.result !== "missing") && b.series.length === 5 && b.series.every((s) => s.done);
  const status = final ? "final" : lastWk <= LAST_REG ? `postseason hasn't started in gold (last week ${lastWk})` : `through Week ${lastWk}; ` + (champ && champ.result ? "" : "championship not in yet; ") + b.series.filter((s) => !s.done).map((s) => s.name + " " + s.score).join(", ");
  const team = {}; U.concat(L).forEach((t) => { team[t.team] = t; });
  const credits = [];
  const put = (teamName, k, tier) => { const t = team[teamName]; credits.push({ owner: canon[t.id] || t.owner, team: t.team, tier, type: FIN[k][0], credits: FIN[k][1], key: k }); };
  if (final) {
    put(champ.result.winner, "champ", "Upper"); put(champ.result.loser, "second", "Upper");
    b.games.filter((g) => g.type === "Semifinal").forEach((g) => put(g.result.loser, "semi", "Upper"));
    b.games.filter((g) => g.type === "Quarterfinal").forEach((g) => put(g.result.loser, "wc", "Upper"));
    const S = (n) => b.series.find((s) => s.name === n);
    const pairs = [["Consolation series #7 v #8", "c7", "c8", "Upper"], ["Relegation Showdown", "rsw", "rsl", "Upper"], ["Consolation series #11 v #12", "c11w", "c11l", "Upper"],
                   ["Promotion Consolation", "p1w", "p1l", "Lower"], ["Promotion Showdown", "psw", "psl", "Lower"]];
    pairs.forEach(([n, w, l, tier]) => { put(S(n).winner, w, tier); put(S(n).loser, l, tier); });
    L.slice(4).forEach((t) => put(t.team, "safe", "Lower"));
  }
  // prizes
  const nTeams = U.length + L.length, pool = 100 * nTeams, poolU = Math.round(pool * 0.67), poolL = pool - poolU;
  const amt = (p, s) => Math.round(p * s);
  const prizes = [];
  const pz = (owner, tier, category, detail, place, amount, count) => prizes.push({ owner: slashed(owner), tier: tier + "-Tier", category, detail, place, amount, count: count || "" });
  const own = (teamName) => team[teamName].owner;
  if (final) {
    pz(own(champ.result.winner), "Upper", "Placement", "1st Place", 1, amt(poolU, SHARE.U.champ));
    pz(own(champ.result.loser), "Upper", "Placement", "2nd Place", 2, amt(poolU, SHARE.U.second));
    const S = (n) => b.series.find((s) => s.name === n);
    pz(own(S("Promotion Consolation").winner), "Lower", "Placement", "1st Place", 1, amt(poolL, SHARE.L.champ));
    pz(own(S("Promotion Consolation").loser), "Lower", "Placement", "2nd Place", 2, amt(poolL, SHARE.L.second));
    pz(own(S("Promotion Showdown").winner), "Lower", "Placement", "3rd Place", 3, amt(poolL, SHARE.L.third));
  }
  U.slice(0, 4).forEach((t) => pz(t.owner, "Upper", "Division", "Division Winner", "", amt(poolU, SHARE.U.div)));
  // weekly high scores, Weeks 1-14 (gold team scores; a doubled Double Player Bonus score counts, commish 12/13)
  const byId = {}; U.concat(L).forEach((t) => { byId[t.id] = t; });
  const hi = {}, ties = [];
  ["Upper", "Lower"].forEach((tier) => { for (let wk = 1; wk <= LAST_REG; wk++) {
    const sc = []; gold.filter((r) => +r.Week === wk && r.Tier === tier).forEach((r) => { ["Winner", "Loser"].forEach((s) => { const id = ownerId(r[s + "_Owner"]); if (id !== "ghost") sc.push([id, +r[s + "_Score"]]); }); });
    if (!sc.length) continue; const top = Math.max(...sc.map((x) => x[1])), w = sc.filter((x) => x[1] === top);
    if (w.length > 1) ties.push(`${tier} Week ${wk}`);
    w.forEach((x) => { const k = tier + "|" + x[0]; hi[k] = (hi[k] || 0) + 1; }); } });
  Object.keys(hi).sort().forEach((k) => { const [tier, id] = k.split("|"), each = amt(tier === "Upper" ? poolU : poolL, SHARE[tier[0]].weekly);
    pz(byId[id].owner, tier, "Weekly High Score", "", "", each * hi[k], hi[k]); });
  // next season's dues
  const win = {}; prizes.forEach((p) => { win[p.owner] = (win[p.owner] || 0) + p.amount; });
  const dues = final ? U.concat(L).map((t) => { const o = slashed(t.owner), w = win[o] || 0; return { owner: o, won: w, obligation: w >= 100 ? 100 : 100 - w, covered: w >= 100 }; }) : [];
  const tot = (tier) => prizes.filter((p) => p.tier === tier + "-Tier").reduce((s, p) => s + p.amount, 0);
  return { year: YEAR, final, status, simulated: !!sim, credits, prizes, dues, ties, divisions: divStandings(), pool: { teams: nTeams, total: pool, upper: poolU, lower: poolL, paidUpper: tot("Upper"), paidLower: tot("Lower") },
           seeds: { Upper: U.map((t) => t.team), Lower: L.map((t) => t.team) } };
}

// ---------------------------------------------------------------- writing
function insertCreditRows(rows) {   // above the first empty template row (Season blank), like apply_credit_ledger.py
  const p = path.join(ROOT, "data/Credit_Log.csv"), raw = fs.readFileSync(p, "utf8"), nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const tag = `[season-close ${YEAR}]`;
  if (raw.includes(tag)) return "Credit_Log already has this season's finish rows; skipped.";
  // walk records, tracking the physical line each one ends on (quoted owner names can span two lines)
  let q = false, ln = 0, recStart = 0, firstField = "", inFirst = true, lastEnd = 1, recNo = 0;
  const text = raw.replace(/\r\n/g, "\n");
  for (let i = 0; i <= text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { i++; if (inFirst) firstField += '"'; } else q = false; } else { if (c === "\n") ln++; if (inFirst) firstField += c; } continue; }
    if (c === '"') { q = true; continue; }
    if (c === "," ) { inFirst = false; continue; }
    if (c === "\n" || c === undefined) { ln++; recNo++;
      if (recNo > 1) { if (firstField.trim() === "") break; lastEnd = ln; }
      firstField = ""; inFirst = true; continue; }
    if (inFirst) firstField += c; }
  const lines = raw.split(nl);
  const add = rows.map((r) => line([YEAR, r.owner, r.team, "Earn", r.type, r.credits, "Y", `${YEAR} Season Result ${tag}`]));
  lines.splice(lastEnd, 0, ...add);
  fs.writeFileSync(p, lines.join(nl));
  return `Credit_Log: added ${add.length} finish rows.`;
}

function appendPrizeCsv(prizes) {
  const p = path.join(ROOT, "data/prize.csv"), raw = fs.readFileSync(p, "utf8");
  if (csv(raw.replace(/^﻿/, "")).some((r) => +r.Year === YEAR)) return "prize.csv already has this season; skipped.";
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const add = prizes.map((z) => line([YEAR, z.tier, z.owner, z.category, z.detail, z.place, z.amount, z.count]));
  fs.writeFileSync(p, raw.replace(/\s*$/, "") + nl + add.join(nl) + nl);
  return `prize.csv: added ${add.length} rows.`;
}

function insertPrizeHtml(prizes) {
  const p = path.join(ROOT, "prize.html"), h = fs.readFileSync(p, "utf8");
  if (h.includes(`{"year":${YEAR},"owner"`)) return "prize.html already has this season's payouts; skipped.";
  const start = h.indexOf('"prize_events": ['), end = h.indexOf("\n ],", start);
  if (start < 0 || end < 0) throw new Error("prize.html: prize_events list not found");
  const ev = prizes.map((z) => {
    const e = { year: YEAR, owner: z.owner, era: z.tier };
    if (z.category === "Placement" && z.tier === "Lower-Tier" && z.place === 3) Object.assign(e, { prize_type: "Promotion Showdown", amount: z.amount });
    else { e.prize_type = z.category; e.amount = z.amount; if (z.place) e.place = z.place; if (z.count) e.count = z.count; }
    return "  " + JSON.stringify(e);
  });
  fs.writeFileSync(p, h.slice(0, end) + ",\n" + ev.join(",\n") + h.slice(end));
  return `prize.html: added ${ev.length} payouts.`;
}

function appendDues(dues) {
  const p = path.join(ROOT, "data/Dues_Log.csv"), raw = fs.readFileSync(p, "utf8"), next = YEAR + 1;
  if (csv(raw.replace(/^﻿/, "")).some((r) => +r.Season === next && r["Entry Type"] === "Obligation")) return `Dues_Log already has ${next} dues; skipped.`;
  const nl = raw.includes("\r\n") ? "\r\n" : "\n", day = new Date().toISOString().slice(0, 10);
  const add = [];
  dues.forEach((d) => add.push(line([next, d.owner, "Obligation", d.obligation, day, "", "Y", d.covered ? `${next} dues assessed` : `${next} dues assessed ($100 minus ${YEAR} winnings of $${d.won})`])));
  dues.filter((d) => d.covered).forEach((d) => add.push(line([next, d.owner, "Payment", 100, day, `Prize-${YEAR}`, "Y", `${next} dues covered by ${YEAR} prize winnings`])));
  fs.writeFileSync(p, raw.replace(/\s*$/, "") + nl + add.join(nl) + nl);
  return `Dues_Log: added ${add.length} ${next} rows.`;
}

function fillDivisionHistory(divs) {   // fills the season's alignment rows in place; never adds or removes a row
  const p = path.join(ROOT, DIVHIST), raw = fs.readFileSync(p, "utf8"), nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const lines = raw.split(nl), hdr = lines[0].replace(/^\uFEFF/, ""), H = hdr.split(",");
  const col = (k) => { const i = H.indexOf(k); if (i < 0) throw new Error(DIVHIST + ": no " + k + " column"); return i; };
  const cY = col("Year"), cT = col("Tier"), cD = col("Division"), cR = col("Division_Rank"), cTm = col("Team"), cO = col("Owner"), cW = col("W"), cL = col("L"), cX = col("T");
  const mine = []; lines.forEach((ln, i) => { if (ln.startsWith(YEAR + ",")) mine.push(i); });
  if (!mine.length) throw new Error(`${DIVHIST}: no ${YEAR} alignment rows to fill (they're added when the season's divisions are set)`);
  const parsed = mine.map((i) => ({ i, f: csv(hdr + "\n" + lines[i] + "\n")[0] }));
  if (parsed.some((x) => String(x.f.Division_Rank || "").trim() !== "")) return `Division_History already has ${YEAR} standings; skipped.`;
  if (parsed.length !== divs.length) throw new Error(`${DIVHIST}: ${parsed.length} ${YEAR} rows but ${divs.length} teams in the standings`);
  const used = new Set();
  divs.forEach((d) => {
    const hit = parsed.filter((x) => ownerId(x.f.Owner) === d.id);
    if (hit.length !== 1) throw new Error(`${DIVHIST}: ${hit.length} ${YEAR} rows for ${d.team}`);
    const x = hit[0], f = H.map((k) => x.f[k]);
    if (x.f.Tier !== d.tier || x.f.Division !== d.division) throw new Error(`${DIVHIST}: ${d.team} is ${x.f.Tier} ${x.f.Division} in the file but ${d.tier} ${d.division} in the standings`);
    f[cR] = d.rank; f[cW] = d.w; f[cL] = d.l; f[cX] = d.t; lines[x.i] = line(f); used.add(x.i);
  });
  if (used.size !== parsed.length) throw new Error(`${DIVHIST}: some ${YEAR} rows match no team`);
  // earlier seasons list each division best to worst: do the same when the season's rows sit together
  if (mine[mine.length - 1] - mine[0] === mine.length - 1) {
    const key = (ln) => { const f = csv(hdr + "\n" + ln + "\n")[0]; return [f.Tier === "Upper" ? 0 : 1, f.Division, +f.Division_Rank]; };
    const cmp = (a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) || x[2] - y[2]; };
    lines.splice(mine[0], mine.length, ...mine.map((i) => lines[i]).sort(cmp));
  }
  fs.writeFileSync(p, lines.join(nl));
  return `Division_History: filled ${used.size} ${YEAR} rows (rank and W-L-T).`;
}

// ---------------------------------------------------------------- report
function md(P, done) {
  const L = [`# ${P.year} season close${P.simulated ? " (SIMULATED TEST: higher seed wins every game)" : ""}`, "",
    P.final ? "Week 17 is final. " + (done ? "Written to the official files:" : "Plan (nothing written yet):") : `Not final yet: ${P.status}. Nothing can be written until Week 17 is in.`, ""];
  if (done) L.push(...done.map((d) => "- " + d), "");
  if (P.credits.length) { L.push("## Finish credits", "", "| Owner | Team | Finish | Credits |", "|---|---|---|---|");
    P.credits.forEach((c) => L.push(`| ${c.owner} | ${c.team} | ${c.type} | +${c.credits} |`)); L.push(""); }
  L.push("## Prizes", "", `Pool: ${P.pool.teams} teams x $100 = $${P.pool.total}; Upper share $${P.pool.upper}, Lower share $${P.pool.lower}. Paid: Upper $${P.pool.paidUpper}, Lower $${P.pool.paidLower}` + (P.final ? "" : " so far (division winners and weekly highs; placements once final)") + ".", "",
    "| Owner | Tier | Prize | Amount |", "|---|---|---|---|");
  P.prizes.forEach((z) => L.push(`| ${z.owner} | ${z.tier} | ${z.category}${z.detail ? " · " + z.detail : ""}${z.count ? " x" + z.count : ""} | $${z.amount} |`));
  if (P.ties.length) L.push("", "Tied weekly high scores (each tied team got the week): " + P.ties.join(", "));
  if (P.divisions && P.divisions.length) { L.push("", "## Final standings for Division_History", "", "| Tier | Division | Rank | Team | W-L-T |", "|---|---|---|---|---|");
    P.divisions.forEach((d) => L.push(`| ${d.tier} | ${d.division} | ${d.rank} | ${d.team} | ${d.w}-${d.l}-${d.t} |`)); }
  if (P.dues.length) { L.push("", `## ${P.year + 1} dues`, "", "| Owner | ${P.year} winnings | Dues |".replace("${P.year}", P.year), "|---|---|---|");
    P.dues.forEach((d) => L.push(`| ${d.owner} | $${d.won} | ${d.covered ? "$100, covered by winnings" : "$" + d.obligation} |`)); }
  return L.join("\n") + "\n";
}

if (has("--sim-rows")) {   // TEST ONLY: print the simulated Weeks 15-17 as gold CSV lines (to append to a copy's matchups)
  const H = ["Year", "Week", "Tier", "Is_Playoffs", "Game_Type", "Winner_Owner", "Winner_Owner_ESPN", "Winner_Team", "Winner_Score", "Loser_Owner", "Loser_Owner_ESPN", "Loser_Team", "Loser_Score"];
  simRows(seeds(YEAR, "U"), seeds(YEAR, "L")).forEach((r) => { r.Winner_Owner_ESPN = r.Winner_Owner; r.Loser_Owner_ESPN = r.Loser_Owner; process.stdout.write(line(H.map((k) => r[k])) + "\n"); });
  process.exit(0);
}
const P = plan();
if (has("--json")) { process.stdout.write(JSON.stringify(P, null, 1) + "\n"); process.exit(0); }
let done = null;
if (has("--write")) {
  if (!P.final) { process.stderr.write(`Season ${YEAR} isn't final (${P.status}); nothing written.\n`); process.exit(2); }
  if (P.simulated && !opt("--root")) { process.stderr.write("--sim results are for tests: use --root on a copy.\n"); process.exit(2); }
  done = [insertCreditRows(P.credits), appendPrizeCsv(P.prizes), insertPrizeHtml(P.prizes), appendDues(P.dues), fillDivisionHistory(P.divisions)];
}
const out = md(P, done);
process.stdout.write(out);
if (opt("--report")) { const rp = path.join(ROOT, opt("--report")); fs.mkdirSync(path.dirname(rp), { recursive: true }); fs.writeFileSync(rp, out); }
