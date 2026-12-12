// Checks lab/playoff-engine.js (Postseason Center math) against what we already trust:
//  1. Records: the engine's W-L from the gold games file = the Pulse's standings, Weeks 9-13, both tiers.
//  2. Seeds: same order as the desk's Postseason plan (mod_sched.js poSeeds_, with Relegation Insurance) on 3,000 random tables.
//  3. The Week 14 Playoff Scenarios card (weekly.html, hand-checked Dec 10 over all 64 Upper / 32 Lower outcomes):
//     the engine's scenarios() must say the same thing for every team, worked out on its own.
//  4. Joe's Week 14 credit spend (23 → 13) changes no scenario (STATUS 12/10 said so by hand).
//  5. Clinched stays clinched and out stays out from week to week (2026 Weeks 9-13).
//  6. Simulation odds land near the exact odds (Week 13); What-if picks force a result.
//  node _ops/tests/playoff_engine.js   → "playoff engine OK" or the failures
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const PO = require(path.join(ROOT, "lab/playoff-engine.js"));
const { buildInput } = require(path.join(ROOT, "_ops/scripts/playoff_input.js"));
const bad = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) bad.push(msg); };

// ---- 1. records
for (let wk = 9; wk <= 13; wk++) for (const T of ["U", "L"]) {
  const inp = buildInput(2026, T, wk), by = {}; inp.teams.forEach((t) => (by[t.id] = t));
  PO.seedNow(inp).forEach((r) => ok(r.w === by[r.id].w && r.l === by[r.id].l, `Wk ${wk} ${T}: ${r.team} engine ${r.w}-${r.l}, Pulse ${by[r.id].w}-${by[r.id].l}`));
}

// ---- 2. seeds vs the desk's poSeeds_ (lifted out of mod_sched.js as is)
{
  const src = fs.readFileSync(path.join(ROOT, "_ops/apps-script/mod_sched.js"), "utf8");
  const fn = (name) => { const i = src.indexOf("function " + name + "("); let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++) { if (src[j] === "{") d++; if (src[j] === "}") { d--; if (!d) break; } } return src.slice(i, j + 1); };
  const poSeeds_ = new Function(fn("poGen_") + fn("poDiv_") + fn("poByBuy_") + fn("poSeeds_") + "; return poSeeds_;")();
  let h = 7; const rnd = () => { h = (h * 1103515245 + 12345) % 2147483648; return h / 2147483648; }, pick = (a) => a[Math.floor(rnd() * a.length)];
  for (let k = 0; k < 3000; k++) {
    const U = k % 2 === 0, n = U ? 12 : 9, gp = pick([10, 13, 14]), rows = [];
    for (let i = 0; i < n; i++) { const w = pick([4, 5, 6, 7, 7, 8, 8, 9, 10].filter((x) => x <= gp)), t = rnd() < 0.05 ? 1 : 0, dw = pick([0, 1, 2, 3, 4]), dl = 4 - dw;
      rows.push({ id: "t" + i, div: U ? "ABCD"[i % 4] : "", w, l: gp - w - t, t, dw, dl, dt: 0, pf: pick([1800, 1850, 1900, 1900.5, 2000]), cr: pick([3, 5, 5, 7, 12]), ins: U && rnd() < 0.12 }); }
    let buy = 0; rows.map((r, i) => [rnd(), i]).sort((x, y) => x[0] - y[0]).forEach(([, i]) => { if (rows[i].ins) rows[i].ins = ++buy; }); // random purchase order
    const full = rows.some((a, i) => rows.some((b, j) => j > i && a.w === b.w && a.t === b.t && a.cr === b.cr && a.pf === b.pf));
    if (full) continue; // level on record, credits and points: the rulebook has nothing left, so either order is fair
    const seeded = PO.seedTable(U ? "U" : "L", rows), lifted = seeded.slice(6).filter((r) => rows.find((x) => x.id === r.id).ins);
    if (lifted.length > 1) { const at = lifted.map((r) => rows.find((x) => x.id === r.id).ins); ok(at.every((v, i) => !i || at[i - 1] < v), `random table ${k}: insured teams not in purchase order`); checks++; }
    const mine = seeded.map((r) => r.id).join(",");
    const desk = poSeeds_(U ? "U" : "L", rows.map((r) => ({ id: r.id, div: r.div, w: r.w, l: r.l, t: r.t, pf: r.pf, cr: r.cr, ins: r.ins,
      pct: (r.w + r.t / 2) / (r.w + r.l + r.t), dpct: (r.dw + r.dt / 2) / (r.dw + r.dl + r.dt || 1) })), {}).map((r) => r.id);
    const deskS = desk.join(","); // desk and engine both lift insured teams in purchase order (Rulebook v2.3)
    if (mine !== deskS) { ok(false, `random table ${k}: engine ${mine} vs desk ${deskS}`); break; } else checks++;
  }
}

// ---- 3. the hand-checked Week 14 card
function card(tier, credits) {
  const inp = buildInput(2026, tier, 13); if (credits) inp.teams.forEach((t) => { if (credits[t.id] != null) t.cr = credits[t.id]; });
  const sc = PO.scenarios(inp), by = {}; sc.teams.forEach((t) => (by[t.team] = t)); return by;
}
const when = (t, label) => { const g = (t.goals || []).find((x) => x.label === label); return g && g.when ? (g.when.anyOf ? g.when.anyOf.map((x) => x.join(" & ")).join(" | ") : g.when.items.join(g.when.any ? " | " : " & ")) : null; };
const U = card("U"), L = card("L");
const expect = [ // [team, kind, label, expected] straight from weekly.html's Week 13 `scenarios`
  [U, "South Hills FunShiners", "clinched", "Playoff spot"], [U, "South Hills FunShiners", "when", "The #1 seed", "Win"], [U, "South Hills FunShiners", "when", "The #5 seed", "Lose"],
  [U, "Jake's Jagoffs", "clinched", "Playoff spot"], [U, "Jake's Jagoffs", "when", "The #2 seed", "Win"], [U, "Jake's Jagoffs", "when", "The #6 seed", "Lose"],
  [U, "Happy Valley Hammer Time", "clinched", "Division title"], [U, "Happy Valley Hammer Time", "when", "The #3 seed", "Win | Southside Shooters beats Hadley's Comets"],
  [U, "Hadley's Comets", "clinched", "Division title"], [U, "Hadley's Comets", "when", "The #3 seed", "Win & Marco Clair Kardiac Attack beats Happy Valley Hammer Time"],
  [U, "Bad Attitude Gang", "clinched", "Playoff spot"], [U, "Bad Attitude Gang", "when", "The #1 seed", "Win"], [U, "Bad Attitude Gang", "when", "The #5 seed", "Lose"],
  [U, "Mike Vicks Dog Sitting Co.", "clinched", "Safe from relegation (top 8)"], [U, "Mike Vicks Dog Sitting Co.", "when", "Top 2 seed and a bye", "Win"],
  [U, "Mike Vicks Dog Sitting Co.", "when", "Playoff spot", "Win | Happy Valley Hammer Time beats Marco Clair Kardiac Attack"],
  [U, "Marco Clair Kardiac Attack", "clinched", "Safe from relegation (top 8)"], [U, "Marco Clair Kardiac Attack", "when", "The #6 seed", "Win & Jake's Jagoffs beats Mike Vicks Dog Sitting Co."],
  [U, "Marco Clair Kardiac Attack", "out", "Division title"],
  [U, "Turkey Hat Conglomerate", "out", "Playoff spot"], [U, "Turkey Hat Conglomerate", "when", "The #8 seed", "Win"], [U, "Turkey Hat Conglomerate", "when", "The #9 seed", "Lose"],
  [U, "The Prodigal Sons", "out", "Playoff spot"], [U, "The Prodigal Sons", "when", "The #8 seed", "Win"], [U, "The Prodigal Sons", "seeds", "8,9,10"],
  [U, "The Big Bang Theory", "when", "Out of automatic relegation (top 10)", "Win"], [U, "The Big Bang Theory", "seeds", "9,10,11,12"],
  [U, "Reilly's Reindeer", "when", "The #10 seed", "Win"], [U, "Reilly's Reindeer", "seeds", "10,11,12"],
  [U, "Southside Shooters", "out", "Out of automatic relegation (top 10)"], [U, "Southside Shooters", "seeds", "11,12"],
  [L, "The Best in The 'Burgh", "clinched", "The #1 seed"], [L, "The Best in The 'Burgh", "clinched", "Promotion (top 2)"],
  [L, "Tommy Phamclub", "clinched", "Promotion Showdown at least (top 4)"], [L, "Tommy Phamclub", "when", "Promotion (top 2)", "Win | MAFFL Ghost beats Sarge's Squad"], [L, "Tommy Phamclub", "seeds", "2,3"],
  [L, "Sarge's Squad", "clinched", "Promotion Showdown at least (top 4)"], [L, "Sarge's Squad", "when", "Promotion (top 2)", "Win & The Best in The 'Burgh beats Tommy Phamclub"], [L, "Sarge's Squad", "seeds", "2,3,4"],
  [L, "Steel City Champyinz", "when", "Promotion Showdown at least (top 4)", "Win | Portly Primates beats Fightin Ferrets"],
  [L, "Fightin Ferrets", "when", "Promotion Showdown at least (top 4)", "Win & Tony's Talented Team beats Steel City Champyinz"],
  ...["The V-Unit", "Portly Primates", "Tony's Talented Team", "Camp Kes"].map((t) => [L, t, "out", "Promotion Showdown at least (top 4)"])
];
function verify(U2, L2, tag) {
  expect.forEach(([B0, team, kind, label, want]) => { const t = (B0 === U ? U2 : L2)[team];
    if (!t) return ok(false, `${tag}${team}: missing`);
    if (kind === "clinched" || kind === "out") ok(t[kind].includes(label), `${tag}${team}: expected ${kind} "${label}", got ${kind}: ${t[kind].join("; ")}`);
    else if (kind === "seeds") ok(t.seeds.join(",") === label, `${tag}${team}: seeds ${t.seeds.join(",")} vs card ${label}`);
    else ok(when(t, label) === want, `${tag}${team}: "${label}" with ${when(t, label)} vs card ${want}`); });
}
verify(U, L, "");
// ---- 4. Joe's spend: 23 → 13 credits
verify(card("U", { "joe-reilly": 13 }), L, "Joe at 13 credits: ");
// points never decided a Week 14 spot (the card's footnote)
{ const A = PO.analyze(buildInput(2026, "U", 13)); ok(A.teams.every((t) => !t.points), "Week 14 Upper: points shouldn't decide a spot"); ok(A.mode === "exact" && A.outcomes === 64, "Week 14 Upper: 64 outcomes"); }

// ---- 5. statuses only firm up
for (const T of ["U", "L"]) { let prev = null;
  for (let wk = 9; wk <= 13; wk++) { const A = PO.analyze(buildInput(2026, T, wk), { exactMax: 18 }), now = {}; A.teams.forEach((t) => (now[t.id] = t));
    if (prev) A.teams.forEach((t) => Object.keys(t.status).forEach((g) => { const was = prev[t.id].status[g];
      if (was !== "alive") ok(t.status[g] === was, `${T} ${t.team}: ${g} was ${was} after Week ${wk - 1}, ${t.status[g]} after Week ${wk}`);
      if (was === "clinched") ok(t.odds[g] === 100, `${T} ${t.team}: ${g} clinched but odds ${t.odds[g]}`); if (was === "out") ok(t.odds[g] === 0, `${T} ${t.team}: ${g} out but odds ${t.odds[g]}`); }));
    prev = now; } }

// ---- 6. sim vs exact, and What-if picks
{ const inp = buildInput(2026, "U", 13), E = PO.analyze(inp), M = PO.analyze(inp, { exactMax: 0, sims: 40000 });
  E.teams.forEach((t, i) => Object.keys(t.odds).forEach((g) => ok(Math.abs(t.odds[g] - M.teams[i].odds[g]) <= 2.5, `sim vs exact ${t.team} ${g}: ${M.teams[i].odds[g]} vs ${t.odds[g]}`)));
  const g = inp.remaining.find((x) => x.a === "mike-murello" || x.b === "mike-murello");
  const P = PO.analyze(Object.assign({}, inp, { picks: { [PO.gameKey(g)]: "mike-murello" } })), me = P.teams.find((t) => t.id === "mike-murello");
  ok(P.picked === 1 && me.status.div === "clinched" && me.best === 1 && me.worst === 1, "What-if: Mike beats BJ → Div A and the #1 seed");
  ok(E.games.length === 6 && E.games.every((x) => Object.keys(x.stakes).length), "Week 14: six games, each with stakes");
  const hs = E.games.find((x) => x.a === "brian-ron-murello"); ok(hs && hs.stakes["tony-trozzo"] && hs.stakes["tony-trozzo"].seed, "Hadley v Southside moves Happy Valley's seed"); }

// ---- 7. two insured teams miss: earliest purchase takes #7 (Mike, Dec 12 2026)
{ const rows = []; for (let i = 0; i < 12; i++) rows.push({ id: "t" + i, div: "ABCD"[i % 4], w: 12 - i, l: 2 + i, t: 0, dw: 2, dl: 2, dt: 0, pf: 2000 - i, cr: 5, ins: false });
  rows[7].ins = 2; rows[10].ins = 1; // t7 is higher in the standings but bought second
  const s = PO.seedTable("U", rows).map((r) => r.id); ok(s[6] === "t10" && s[7] === "t7", "earliest insurance purchase takes #7: " + s.join(",")); checks++;
  rows[10].ins = true; rows[7].ins = true; const s2 = PO.seedTable("U", rows).map((r) => r.id); ok(s2[6] === "t7" && s2[7] === "t10", "no purchase order known: standings order"); checks++; }

// ---- 8. card(): Week 14 in words, as the Postseason Center and the reel card show it (2026 Week 13 data)
{ const CU = PO.card(buildInput(2026, "U", 13)), CL = PO.card(buildInput(2026, "L", 13)), row = (C, n) => C.teams.find((t) => t.team === n);
  ok(CU.ok !== false && /^Week 14 still decides both byes, the last playoff spot and the last relegation spot\.$/.test(CU.headline), "card U headline: " + CU.headline);
  const sh = row(CU, "South Hills FunShiners"); ok(sh && sh.goals[0] && sh.goals[0].label === "Div A, the #1 seed and a bye with" && sh.goals[0].items.join() === "Win", "card: South Hills wins Div A and #1 with a win");
  ok(sh && sh.otherwise === "Lose and it's the #5 seed, in the Wild Card round.", "card: South Hills otherwise: " + (sh && sh.otherwise));
  const ss = row(CU, "Southside Shooters"); ok(ss && /^Spoiler role: a win over Hadley's Comets helps Happy Valley Hammer Time\.$/.test(ss.otherwise || ""), "card: Southside spoiler line");
  ok(CU.games.length === 5 && CU.games.every((g) => g.stakes.length), "card: the five games with something on the line (Hadley v Southside only moves a seed)");
  ok(CL.ok !== false && /promotion spot/.test(CL.headline), "card L headline: " + CL.headline);
  const tp = row(CL, "Tommy Phamclub"); ok(tp && tp.goals[0] && tp.goals[0].any && tp.goals[0].items.length === 2, "card: Tommy Phamclub moves up with a win or a Ghost win");
  const C12 = PO.card(buildInput(2026, "U", 12)); ok(C12.ok === false, "card: refuses when more than one week is open"); }

// ---- 9. What If points picks (commish 12/12 "What if extras"): a points tie can be picked
{ const inp = { tier: "L", teams: ["a", "b", "c", "d", "e"].map((id) => ({ id, team: id.toUpperCase(), cr: id === "e" ? 1 : 5 })),
    played: [{ wk: 1, a: "a", b: "c", as: 120, bs: 100 }, { wk: 1, a: "b", b: "d", as: 110, bs: 100 }, { wk: 1, a: "e", b: "c", as: 90, bs: 80 }],
    remaining: [{ wk: 2, a: "a", b: "d" }, { wk: 2, a: "b", b: "c" }], picks: { "2:a:d": "a", "2:b:c": "b" } };
  const R = PO.analyze(inp), A = R.teams.find((t) => t.id === "a"), B = R.teams.find((t) => t.id === "b");
  const ab = (L) => L.filter((x) => [x.a, x.b].sort().join() === "a,b"); ok(R.ptsTies.length === 2 && ab(R.ptsTies).length === 1 && ab(R.ptsTies)[0].p === 100, "points ties a v b (and c v d) found: " + JSON.stringify(R.ptsTies));
  ok(A.points && B.points && A.best === 1 && A.worst === 2 && B.best === 1 && B.worst === 2, "points tie: both range #1–2");
  const R2 = PO.analyze(Object.assign({}, inp, { ptsPicks: { "a|b": "b" } })), A2 = R2.teams.find((t) => t.id === "a"), B2 = R2.teams.find((t) => t.id === "b");
  ok(!ab(R2.ptsTies).length && R2.ptsTies.length === 1 && B2.best === 1 && B2.worst === 1 && A2.best === 2 && A2.worst === 2 && !A2.points, "points pick: b takes #1, a #2");
  const R3 = PO.analyze(Object.assign({}, inp, { ptsPicks: { "a|b": "zzz" } })); ok(ab(R3.ptsTies).length === 1, "a points pick for a team not in the pair is ignored");
  const S2 = PO.seedNow(Object.assign({}, inp, { ptsPicks: { "a|b": "b" } })); ok(S2[0].id === "b", "seedNow takes the points pick too"); }

if (bad.length) { console.log(bad.slice(0, 40).join("\n")); console.log(`${bad.length} of ${checks} checks failed`); process.exit(1); }
console.log(`playoff engine OK (${checks} checks)`);
