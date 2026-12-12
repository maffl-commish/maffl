/* =====================================================================
 * MAFFL PLAYOFF ENGINE (Playoff Center math, commish 12/12: "the math engine" first)
 * ---------------------------------------------------------------------
 * One copy of MAFFL's seeding rules plus the race math on top of it, for the app
 * (window.MAFFL_PO), the Pulse robot and GitHub Actions (require in Node), and
 * later the desk. No data loading here: the caller hands in teams and games.
 *
 * Seeding (data/MAFFL_Rules_revised.csv, rules.html; same as mod_sched.js poSeeds_):
 *   Upper: the 4 division winners take #1-4 (ordered by the general tiebreak), then
 *          2 Wild Cards (#5, #6), then the rest. Relegation Insurance: an insured
 *          team that misses the playoffs is lifted to #7 and the others shift down.
 *          When more than one insured team misses, the earliest purchase goes first
 *          (#7, then #8...; Mike, Dec 12 2026). ins may be true or a purchase order
 *          number (1 = bought first); with no order known, standings order breaks it.
 *          #1-2 bye · #3-6 Wild Card round · #7-8 Consolation · #9-10 Relegation
 *          Showdown · #11-12 relegated.
 *   Lower: one table. #1-2 promoted · #3-4 Promotion Showdown. The Ghost never takes
 *          a spot, but games against it count for the real team.
 *   General / Wild Card tiebreak: record (W/L %), credit balance, points for.
 *   Division tiebreak: record, credit balance, division record, points for.
 *
 * Input (analyze / seedNow):
 *   { tier: "U"|"L",
 *     teams: [{ id, team, div, cr, ins, ghost }],   cr = credit balance today
 *     played: [{ wk, a, b, as, bs }],               final regular-season games (ids)
 *     remaining: [{ wk, a, b }],                     regular-season games still to play
 *     picks: { "wk:a:b": winnerId } }                optional What-if picks (forced winners)
 *
 * Output (analyze): mode "exact" (every outcome of the open games checked) or "sim"
 * (a seeded simulation), per team: seed today, best / worst seed, odds per goal and
 * per seed, status per goal (clinched / out / alive), division magic number, and per
 * game of the next week: each team's odds if either side wins. scenarios() turns the
 * last week into "clinches X with" lines, the shape of the Week 14 Pulse card.
 *
 * Limits (said plainly in the output): a tied game isn't enumerated; points for can't
 * be known ahead, so a spot that comes down to points is never called clinched or out
 * (it reads "decided by points"); a points tie between two OTHER teams uses today's
 * points. In sim mode (too many open games to check them all) clinched / out come
 * only from safe record bounds.
 * ===================================================================== */
(function (root) {
  "use strict";
  var VERSION = "0.2";
  var GOALS = {
    U: [{ k: "div", label: "Division title" }, { k: "bye", label: "Top 2 seed and a bye" }, { k: "playoff", label: "Playoff spot" },
        { k: "safe", label: "Safe from relegation (top 8)" }, { k: "showdown", label: "Out of automatic relegation (top 10)" }],
    L: [{ k: "seed1", label: "The #1 seed" }, { k: "promo", label: "Promotion (top 2)" }, { k: "top4", label: "Promotion Showdown at least (top 4)" }]
  };
  var EPS = 1e-9;

  // ------------------------------------------------------------ helpers
  function key(g) { return g.wk + ":" + g.a + ":" + g.b; }
  function mulberry(seed) { var h = seed >>> 0; return function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function phi(z) { // standard normal CDF (Abramowitz-Stegun 7.1.26)
    var s = z < 0 ? -1 : 1, x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return 0.5 * (1 + s * y);
  }
  function meanSd(xs, fallback) {
    if (!xs.length) return fallback;
    var m = xs.reduce(function (s, x) { return s + x; }, 0) / xs.length, v = xs.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / Math.max(1, xs.length - 1);
    return { mu: m, sd: Math.max(18, Math.sqrt(v) || 25) };
  }

  // ------------------------------------------------------------ the table
  // Builds the base state from final games. Arrays indexed by team slot (real teams only).
  function build(input) {
    var tier = input.tier === "L" ? "L" : "U", S = { tier: tier, ids: [], team: [], div: [], cr: [], ins: [], insAt: [], idx: {}, ghost: {} };
    (input.teams || []).forEach(function (t) {
      if (t.ghost) { S.ghost[t.id] = 1; return; }
      S.idx[t.id] = S.ids.length; S.ids.push(t.id); S.team.push(t.team || t.id); S.div.push(tier === "U" ? String(t.div || "") : "");
      S.cr.push(Number(t.cr) || 0); S.ins.push(!!t.ins); S.insAt.push(typeof t.ins === "number" ? t.ins : Infinity);
    });
    var n = S.ids.length; S.n = n;
    ["w", "l", "t", "dw", "dl", "dt", "pf"].forEach(function (f) { S[f] = new Float64Array(n); });
    var scores = []; for (var i = 0; i < n; i++) scores.push([]);
    var ghostScores = [];
    var slot = function (id) { return S.idx[id] == null ? -1 : S.idx[id]; };
    (input.played || []).forEach(function (g) {
      var i = slot(g.a), j = slot(g.b), as = Number(g.as) || 0, bs = Number(g.bs) || 0, same = i >= 0 && j >= 0 && S.div[i] && S.div[i] === S.div[j];
      [[i, as, bs], [j, bs, as]].forEach(function (x) {
        if (x[0] < 0) { ghostScores.push(x[1]); return; }
        var k = x[0], r = x[1] > x[2] ? "w" : x[1] < x[2] ? "l" : "t"; S[r][k]++; if (same) S["d" + r][k]++; S.pf[k] += x[1]; scores[k].push(x[1]);
      });
    });
    var all = [].concat.apply([], scores), lg = meanSd(all, { mu: 120, sd: 25 });
    S.model = scores.map(function (xs) { var m = meanSd(xs, lg); // shrink a short sample toward the league
      var wgt = Math.min(1, xs.length / 8); return { mu: wgt * m.mu + (1 - wgt) * lg.mu, sd: wgt * m.sd + (1 - wgt) * lg.sd }; });
    S.ghostModel = ghostScores.length ? meanSd(ghostScores, lg) : lg;
    S.divList = {}; for (i = 0; i < n; i++) if (S.div[i]) (S.divList[S.div[i]] = S.divList[S.div[i]] || []).push(i);
    S.divKeys = Object.keys(S.divList).sort();
    return S;
  }
  function gameOf(S, g) {
    var i = S.idx[g.a] == null ? -1 : S.idx[g.a], j = S.idx[g.b] == null ? -1 : S.idx[g.b];
    var ma = i >= 0 ? S.model[i] : S.ghostModel, mb = j >= 0 ? S.model[j] : S.ghostModel;
    var p = phi((ma.mu - mb.mu) / Math.sqrt(ma.sd * ma.sd + mb.sd * mb.sd));
    return { wk: g.wk, a: g.a, b: g.b, i: i, j: j, same: i >= 0 && j >= 0 && !!S.div[i] && S.div[i] === S.div[j], p: Math.min(0.97, Math.max(0.03, p)), ma: ma, mb: mb };
  }
  // Apply a result to a working state: aWins true / false (no ties in the math).
  function apply(st, G, aWins, ptsA, ptsB) {
    var win = aWins ? G.i : G.j, lose = aWins ? G.j : G.i;
    if (win >= 0) { st.w[win]++; if (G.same) st.dw[win]++; }
    if (lose >= 0) { st.l[lose]++; if (G.same) st.dl[lose]++; }
    if (ptsA != null) { if (G.i >= 0) st.pf[G.i] += ptsA; if (G.j >= 0) st.pf[G.j] += ptsB; }
  }
  function copy(S) { var st = {}; ["w", "l", "t", "dw", "dl", "dt", "pf"].forEach(function (f) { st[f] = new Float64Array(S[f]); }); return st; }
  function reset(st, S) { ["w", "l", "t", "dw", "dl", "dt", "pf"].forEach(function (f) { st[f].set(S[f]); }); }

  // ------------------------------------------------------------ seeding
  // Returns { order: [slot by seed], seedOf: Int32Array, why: [], pts: bool }.
  // fav / favUp: when a tie reaches points for, team `fav` goes ahead (favUp) or behind; pts flags that points decided something.
  function seed(S, st, fav, favUp) {
    var n = S.n, pct = new Float64Array(n), dpct = new Float64Array(n), out = { pts: false, tied: [] };
    for (var i = 0; i < n; i++) { var g = st.w[i] + st.l[i] + st.t[i], dg = st.dw[i] + st.dl[i] + st.dt[i];
      pct[i] = g ? (st.w[i] + st.t[i] / 2) / g : 0; dpct[i] = dg ? (st.dw[i] + st.dt[i] / 2) / dg : 0; }
    var byPts = function (a, b) { out.pts = true; if (out.tied.indexOf(a) < 0) out.tied.push(a); if (out.tied.indexOf(b) < 0) out.tied.push(b);
      if (fav != null && fav >= 0) { if (a === fav) return favUp ? -1 : 1; if (b === fav) return favUp ? 1 : -1; }
      return (st.pf[b] - st.pf[a]) || (a - b); };
    var gen = function (a, b) { var d = pct[b] - pct[a]; if (Math.abs(d) > EPS) return d; d = S.cr[b] - S.cr[a]; if (d) return d; return byPts(a, b); };
    var dvc = function (a, b) { var d = pct[b] - pct[a]; if (Math.abs(d) > EPS) return d; d = S.cr[b] - S.cr[a]; if (d) return d; d = dpct[b] - dpct[a]; if (Math.abs(d) > EPS) return d; return byPts(a, b); };
    var why = new Array(n), order;
    if (S.tier === "U" && S.divKeys.length) {
      var winners = S.divKeys.map(function (k) { var w = S.divList[k].slice().sort(dvc)[0]; why[w] = "div"; return w; }).sort(gen);
      var rest = []; for (i = 0; i < n; i++) if (why[i] !== "div") rest.push(i);
      rest.sort(gen); rest.slice(0, 2).forEach(function (x) { why[x] = "wc"; });
      var others = rest.slice(2), insd = others.filter(function (x) { return S.ins[x]; }), non = others.filter(function (x) { return !S.ins[x]; });
      insd.sort(function (a, b) { return S.insAt[a] === S.insAt[b] ? 0 : S.insAt[a] < S.insAt[b] ? -1 : 1; }); // earliest purchase first; stable, so standings order otherwise
      insd.forEach(function (x) { why[x] = "ins"; });
      order = winners.concat(rest.slice(0, 2), insd, non);
    } else { order = []; for (i = 0; i < n; i++) order.push(i); order.sort(gen); }
    var seedOf = new Int32Array(n); order.forEach(function (x, k) { seedOf[x] = k + 1; });
    out.order = order; out.seedOf = seedOf; out.why = why; return out;
  }
  function bits(S, s, why) { // goal bits for one team: bit k = GOALS[tier][k]
    if (S.tier === "U") return (why === "div" ? 1 : 0) | (s <= 2 ? 2 : 0) | (s <= 6 ? 4 : 0) | (s <= 8 ? 8 : 0) | (s <= 10 ? 16 : 0);
    return (s === 1 ? 1 : 0) | (s <= 2 ? 2 : 0) | (s <= 4 ? 4 : 0);
  }

  // ------------------------------------------------------------ prepare: forced picks vs open games
  function prepare(input) {
    var S = build(input), picks = input.picks || {}, forced = [], open = [];
    (input.remaining || []).forEach(function (g) { var G = gameOf(S, g), pk = picks[key(g)];
      if (pk != null && (pk === g.a || pk === g.b)) { G.forcedA = pk === g.a; forced.push(G); } else open.push(G); });
    var base = copy(S); forced.forEach(function (G) { apply(base, G, G.forcedA); });
    var wk = open.length ? Math.min.apply(null, open.map(function (G) { return G.wk; })) : null;
    return { S: S, base: base, open: open, forced: forced, week: wk };
  }

  // Seeds as of now (plus any picks), no math. Used by Standings.
  function seedNow(input) {
    var P = prepare(input), r = seed(P.S, P.base);
    return r.order.map(function (x, k) { return { seed: k + 1, id: P.S.ids[x], team: P.S.team[x], w: P.base.w[x], l: P.base.l[x], t: P.base.t[x], pf: Math.round(P.base.pf[x] * 100) / 100, cr: P.S.cr[x], why: r.why[x] || "" }; });
  }

  // ------------------------------------------------------------ analyze
  function analyze(input, opts) {
    opts = opts || {};
    var P = prepare(input), S = P.S, n = S.n, open = P.open, m = open.length, G = GOALS[S.tier], nG = G.length;
    var exact = m <= (opts.exactMax == null ? 16 : opts.exactMax); // 2^16 outcomes ≈ 1 s on a phone; Actions can pass 20
    var odds = [], seedOdds = [], best = new Int32Array(n).fill(99), worst = new Int32Array(n), allPes = new Int32Array(n).fill(-1), anyOpt = new Int32Array(n), ptsHit = new Uint8Array(n);
    for (var i = 0; i < n; i++) { odds.push(new Float64Array(nG)); seedOdds.push(new Float64Array(n + 1)); }
    var wkIdx = []; open.forEach(function (Gm, k) { if (Gm.wk === P.week) wkIdx.push(k); });
    var stake = wkIdx.map(function () { return [new Float64Array(n * nG), new Float64Array(n * nG), new Float64Array(n), new Float64Array(n)]; }); // goal odds if a / b wins, seed sums if a / b wins
    var sideW = wkIdx.map(function () { return [0, 0]; });
    var keep = exact && m <= (opts.keepMax || 10), table = keep ? [] : null; // per-outcome bits for scenarios()
    var st = copy(S), total = 0;
    var tally = function (r, p, mask, pesR, optR, aWinsOf) {
      total += p;
      for (var t = 0; t < n; t++) {
        var s = r.seedOf[t], b = bits(S, s, r.why[t]);
        for (var k = 0; k < nG; k++) if (b & (1 << k)) odds[t][k] += p;
        seedOdds[t][s] += p;
        var sp = pesR ? pesR[t].s : s, so = optR ? optR[t].s : s, bp = pesR ? pesR[t].b : b, bo = optR ? optR[t].b : b;
        if (so < best[t]) best[t] = so; if (sp > worst[t]) worst[t] = sp; allPes[t] &= bp; anyOpt[t] |= bo;
        if (pesR && (bp !== bo || sp !== so)) ptsHit[t] = 1;
        for (var q = 0; q < wkIdx.length; q++) { var side = aWinsOf(wkIdx[q]) ? 0 : 1, acc = stake[q][side]; stake[q][2 + side][t] += p * s;
          for (k = 0; k < nG; k++) if (b & (1 << k)) acc[t * nG + k] += p; }
      }
      for (var q2 = 0; q2 < wkIdx.length; q2++) sideW[q2][aWinsOf(wkIdx[q2]) ? 0 : 1] += p;
      if (table) table.push({ mask: mask, p: p, pes: pesR, opt: optR, seed: Array.prototype.slice.call(r.seedOf) });
    };
    var variants = function (r) { // a points tie touched this outcome: best and worst case for each team in a points tie
      // (a points tie between two other teams can't move a team's own seed: the pair is level on record and credits)
      var pes = [], opt = [];
      for (var t = 0; t < n; t++) { var s0 = r.seedOf[t], b0 = bits(S, s0, r.why[t]); pes.push({ s: s0, b: b0 }); opt.push({ s: s0, b: b0 }); }
      r.tied.forEach(function (t) { var lo = seed(S, st, t, false), hi = seed(S, st, t, true);
        pes[t] = { s: lo.seedOf[t], b: bits(S, lo.seedOf[t], lo.why[t]) }; opt[t] = { s: hi.seedOf[t], b: bits(S, hi.seedOf[t], hi.why[t]) }; });
      return [pes, opt];
    };
    if (exact) {
      var N = Math.pow(2, m);
      for (var mask = 0; mask < N; mask++) {
        reset(st, P.base); var p = 1;
        for (var k = 0; k < m; k++) { var aw = !!(mask & (1 << k)); apply(st, open[k], aw); p *= aw ? open[k].p : 1 - open[k].p; }
        var r = seed(S, st), V = r.pts ? variants(r) : null;
        tally(r, p, mask, V && V[0], V && V[1], function (k2) { return !!(mask & (1 << k2)); });
      }
    } else {
      var rnd = mulberry(opts.seed || 20270101), sims = opts.sims || 20000, z = function () { var u = rnd() || 1e-12, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      var won = new Uint8Array(m);
      for (var sIx = 0; sIx < sims; sIx++) {
        reset(st, P.base);
        for (k = 0; k < m; k++) { var Gm = open[k], pa = Gm.ma.mu + Gm.ma.sd * z(), pb = Gm.mb.mu + Gm.mb.sd * z(); won[k] = pa >= pb ? 1 : 0; apply(st, Gm, pa >= pb, pa, pb); }
        var r2 = seed(S, st);
        tally(r2, 1, -1, null, null, function (k2) { return !!won[k2]; });
      }
    }
    // ---- results
    var status = [];
    for (i = 0; i < n; i++) { var row = {};
      G.forEach(function (g, k) { row[g.k] = exact ? ((allPes[i] & (1 << k)) ? "clinched" : !(anyOpt[i] & (1 << k)) ? "out" : "alive") : "alive"; });
      status.push(row); }
    if (!exact) bounds(S, P, status);
    var now = seed(S, P.base);
    var teams = S.ids.map(function (id, t) {
      var o = {}; G.forEach(function (g, k) { o[g.k] = Math.round(1000 * odds[t][k] / total) / 10; });
      var so = []; for (var s = 1; s <= n; s++) so.push(Math.round(1000 * seedOdds[t][s] / total) / 10);
      return { id: id, team: S.team[t], seedNow: now.seedOf[t], whyNow: now.why[t] || "", w: P.base.w[t], l: P.base.l[t], t: P.base.t[t], cr: S.cr[t], ins: S.ins[t],
        best: best[t], worst: worst[t], odds: o, seedOdds: so, status: status[t], points: !!ptsHit[t], magic: S.tier === "U" ? magic(S, P, t, status[t]) : null };
    });
    var games = wkIdx.map(function (k, q) { var Gm = open[k], sw = sideW[q], st2 = {};
      S.ids.forEach(function (id, t) { var row = {}, moved = false;
        G.forEach(function (g, gi) { var a = sw[0] ? stake[q][0][t * nG + gi] / sw[0] : 0, b = sw[1] ? stake[q][1][t * nG + gi] / sw[1] : 0;
          if (Math.abs(a - b) > 0.0005) { row[g.k] = [Math.round(1000 * a) / 10, Math.round(1000 * b) / 10]; moved = true; } });
        var sa = sw[0] ? stake[q][2][t] / sw[0] : 0, sb = sw[1] ? stake[q][3][t] / sw[1] : 0;
        if (Math.abs(sa - sb) > 0.005) { row.seed = [Math.round(10 * sa) / 10, Math.round(10 * sb) / 10]; moved = true; }
        if (moved) st2[id] = row; });
      // stakes[team] = { goal: [odds if a wins, odds if b wins], seed: [average seed if a wins, if b wins] }, only what moves
      return { wk: Gm.wk, a: Gm.a, b: Gm.b, pA: Math.round(1000 * Gm.p) / 10, stakes: st2 };
    });
    var out = { version: VERSION, tier: S.tier, mode: exact ? "exact" : "sim", open: m, picked: P.forced.length, outcomes: exact ? Math.pow(2, m) : (opts.sims || 20000),
      week: P.week, goals: G, teams: teams, games: games };
    if (table) out._ctx = { S: S, P: P, table: table };
    return out;
  }

  // Safe record bounds for sim mode (too many open games to check every outcome). Only clear-cut calls.
  function bounds(S, P, status) {
    var n = S.n, left = new Float64Array(n), base = P.base;
    P.open.forEach(function (G) { if (G.i >= 0) left[G.i]++; if (G.j >= 0) left[G.j]++; });
    var g = function (t) { return base.w[t] + base.l[t] + base.t[t] + left[t]; };
    var lo = function (t) { return (base.w[t] + base.t[t] / 2) / g(t); }, hi = function (t) { return (base.w[t] + left[t] + base.t[t] / 2) / g(t); };
    for (var x = 0; x < n; x++) {
      var ahead = [], maybe = [];
      for (var y = 0; y < n; y++) if (y !== x) { if (lo(y) > hi(x) + EPS) ahead.push(y); if (hi(y) >= lo(x) - EPS) maybe.push(y); }
      if (S.tier === "L") {
        [["seed1", 1], ["promo", 2], ["top4", 4]].forEach(function (z) { if (ahead.length >= z[1]) status[x][z[0]] = "out"; else if (maybe.length < z[1]) status[x][z[0]] = "clinched"; });
        continue;
      }
      var mates = S.divList[S.div[x]] || [x], divOut = mates.some(function (y) { return y !== x && lo(y) > hi(x) + EPS; }),
          divIn = mates.every(function (y) { return y === x || hi(y) < lo(x) - EPS; });
      if (divOut) status[x].div = "out"; if (divIn) status[x].div = "clinched";
      if (divIn) { status[x].playoff = status[x].safe = status[x].showdown = "clinched"; }
      if (divOut) {
        var per = {}; ahead.forEach(function (y) { per[S.div[y]] = (per[S.div[y]] || 0) + 1; });
        var nonWin = Object.keys(per).reduce(function (s, d) { return s + per[d] - 1; }, 0);
        if (nonWin >= 2) status[x].playoff = "out";
        status[x].bye = "out";
        if (!S.ins[x]) { if (ahead.length >= 8) status[x].safe = "out"; if (ahead.length >= 10) status[x].showdown = "out"; }
      }
      if (S.divKeys.filter(function (d) { return d !== S.div[x] && ahead.some(function (y) { return S.div[y] === d; }); }).length >= 2) status[x].bye = "out"; // two other division winners already ahead
      if (S.ins[x]) status[x].safe = status[x].showdown = "clinched";
      else if (!divIn) { // teams that might sit above it: anyone who can match its record, any possible division winner elsewhere, insured teams
        var above = {}; maybe.forEach(function (y) { above[y] = 1; });
        S.divKeys.forEach(function (d) { if (d === S.div[x]) return; S.divList[d].forEach(function (y) { if (!S.divList[d].some(function (z) { return z !== y && lo(z) > hi(y) + EPS; })) above[y] = 1; }); });
        for (y = 0; y < n; y++) if (S.ins[y] && y !== x) above[y] = 1;
        var na = Object.keys(above).length; if (na < 8) status[x].safe = "clinched"; if (na < 10) status[x].showdown = "clinched";
      }
    }
  }

  // Division magic number: wins by this team plus losses by its rivals that lock the division. A rival is passed when this
  // team has more wins, or the same and more credits (credits don't move once the playoff math matters; equal credits go
  // to division record and points, so they count as one more). null when the division is out of reach.
  function magic(S, P, x, st) {
    if (st && st.div === "out") return null;
    var base = P.base, left = new Float64Array(S.n); P.open.forEach(function (G) { if (G.i >= 0) left[G.i]++; if (G.j >= 0) left[G.j]++; });
    var M = 0; (S.divList[S.div[x]] || []).forEach(function (y) { if (y === x) return;
      M = Math.max(M, base.w[y] + left[y] - base.w[x] + (S.cr[x] > S.cr[y] ? 0 : 1)); });
    return M;
  }

  // ------------------------------------------------------------ scenarios (the last open week, Sleeper-style)
  // For every team: what's clinched, what's out, and for each live goal the fewest conditions that lock it
  // ("Win", "Win, or X beats Y"). Uses each team's worst points case, so a points tiebreak never reads as a clinch.
  function scenarios(input, opts) {
    var A = analyze(input, Object.assign({ exactMax: 12, keepMax: 12 }, opts || {}));
    if (A.mode !== "exact" || !A._ctx) return { ok: false, error: "Too many open games for scenarios (" + A.open + ")." };
    var C = A._ctx, S = C.S, open = C.P.open, m = open.length, N = Math.pow(2, m), G = GOALS[S.tier];
    var name = function (id) { return S.idx[id] == null ? "MAFFL Ghost" : S.team[S.idx[id]]; };
    var byMask = new Array(N); C.table.forEach(function (r) { byMask[r.mask] = r; });
    var lit = function (k, aw) { return { game: k, winner: aw ? open[k].a : open[k].b, loser: aw ? open[k].b : open[k].a }; };
    var text = function (L, id) { return L.winner === id ? "Win" : L.loser === id ? "Lose" : name(L.winner) + " beats " + name(L.loser); };
    var out = { tier: S.tier, week: A.week, games: open.map(function (g) { return { a: g.a, b: g.b, aName: name(g.a), bName: name(g.b) }; }), teams: [] };
    S.ids.forEach(function (id, t) {
      // goal sets (worst points case) and exact-seed sets
      var targets = G.map(function (g, k) { return { kind: g.k, label: g.label, test: function (r) { var v = r.pes ? r.pes[t].b : bitsOf(r, t); return !!(v & (1 << k)); }, maybe: function (r) { var v = r.opt ? r.opt[t].b : bitsOf(r, t); return !!(v & (1 << k)); } }; });
      // exact seeds (Lower's #1 is already a goal)
      for (var s = S.tier === "L" ? 2 : 1; s <= S.n; s++) (function (s) { targets.push({ kind: "seed", seed: s, label: "The #" + s + " seed", test: function (r) { return (r.pes ? r.pes[t].s : r.seed[t]) === s && (r.opt ? r.opt[t].s : r.seed[t]) === s; }, maybe: function (r) { return (r.opt ? r.opt[t].s : r.seed[t]) <= s && (r.pes ? r.pes[t].s : r.seed[t]) >= s; } }); })(s);
      var row = { id: id, team: S.team[t], clinched: [], out: [], goals: [], seeds: [], ifWin: null, ifLose: null };
      targets.forEach(function (T) {
        var yes = [], any = false; for (var mk = 0; mk < N; mk++) { if (T.test(byMask[mk])) yes.push(mk); if (T.maybe(byMask[mk])) any = true; }
        if (T.kind === "seed") { if (any) row.seeds.push(T.seed); if (yes.length && yes.length < N) row.goals.push({ kind: "seed", seed: T.seed, label: T.label, when: cover(yes, m, lit, text, id, t, open) });
          else if (yes.length === N) row.clinched.push(T.label); return; }
        if (yes.length === N) row.clinched.push(T.label); else if (!any) row.out.push(T.label);
        else { var g = { kind: T.kind, label: T.label, when: yes.length ? cover(yes, m, lit, text, id, t, open) : null }; if (!yes.length) g.note = "Only on points"; row.goals.push(g); }
      });
      var mine = -1; open.forEach(function (g, k) { if (g.a === id || g.b === id) mine = k; });
      if (mine >= 0) ["ifWin", "ifLose"].forEach(function (f) { var lo = 99, hi = 0;
        for (var mk = 0; mk < N; mk++) { var aw = !!(mk & (1 << mine)), iWon = open[mine].a === id ? aw : !aw; if ((f === "ifWin") !== iWon) continue;
          var r = byMask[mk], a = r.opt ? r.opt[t].s : r.seed[t], b = r.pes ? r.pes[t].s : r.seed[t]; lo = Math.min(lo, a); hi = Math.max(hi, b); }
        row[f] = [lo, hi]; });
      out.teams.push(row);
    });
    out.teams.sort(function (x, y) { return A.teams.filter(function (q) { return q.id === x.id; })[0].seedNow - A.teams.filter(function (q) { return q.id === y.id; })[0].seedNow; });
    return out;
    function bitsOf(r, tt) { return bits(S, r.seed[tt], null) | (whyDiv(r, tt) ? 1 : 0); }
    function whyDiv(r, tt) { return S.tier === "U" && r.seed[tt] <= 4; } // seeds 1-4 are always division winners in Upper
  }
  // Fewest conditions (sub-cubes of the outcome space) that cover the outcomes where a goal locks.
  function cover(yes, m, lit, text, id, t, open) {
    var N = Math.pow(2, m), inS = new Uint8Array(N); yes.forEach(function (x) { inS[x] = 1; });
    var cubes = [];
    var total3 = Math.pow(3, m);
    for (var c = 0; c < total3; c++) { // each game: 0 = free, 1 = a wins, 2 = b wins
      var care = 0, val = 0, x = c, lits = 0;
      for (var k = 0; k < m; k++) { var d = x % 3; x = (x - d) / 3; if (d) { care |= 1 << k; lits++; if (d === 1) val |= 1 << k; } }
      var ok = true, cnt = 0; for (var mk = 0; mk < N && ok; mk++) if ((mk & care) === val) { if (!inS[mk]) ok = false; else cnt++; }
      if (ok && cnt) cubes.push({ care: care, val: val, lits: lits, cnt: cnt });
    }
    cubes = cubes.filter(function (a) { return !cubes.some(function (b) { return b !== a && b.lits < a.lits && (a.care & b.care) === b.care && (a.val & b.care) === b.val; }); }); // prime only
    var left = {}, picked = []; yes.forEach(function (x) { left[x] = 1; });
    var own = -1; open.forEach(function (g, k) { if (g.a === id || g.b === id) own = k; });
    while (Object.keys(left).length) {
      var bestC = null, bestN = -1;
      cubes.forEach(function (cb) { var nn = 0; Object.keys(left).forEach(function (x) { if ((x & cb.care) === cb.val) nn++; });
        var better = nn > bestN || (nn === bestN && bestC && (cb.lits < bestC.lits || (cb.lits === bestC.lits && own >= 0 && (cb.care & (1 << own)) && !(bestC.care & (1 << own)))));
        if (nn && better) { bestC = cb; bestN = nn; } });
      if (!bestC) break; picked.push(bestC); Object.keys(left).forEach(function (x) { if ((x & bestC.care) === bestC.val) delete left[x]; });
    }
    var terms = picked.map(function (cb) { var items = []; for (var k = 0; k < m; k++) if (cb.care & (1 << k)) items.push(lit(k, !!(cb.val & (1 << k))));
      items.sort(function (p, q) { return (q.game === own) - (p.game === own); }); return items.map(function (L) { return text(L, id); }); });
    if (terms.length === 1) return { any: false, items: terms[0] };
    if (terms.every(function (x) { return x.length === 1; })) return { any: true, items: terms.map(function (x) { return x[0]; }).sort(function (p, q) { return (q === "Win") - (p === "Win"); }) };
    return { anyOf: terms };
  }

  // Seeds from a finished table (rows: id, div, w, l, t, dw, dl, dt, pf, cr, ins). For tests and for callers that already
  // have records; returns [{ seed, id, why }].
  function seedTable(tier, rows) {
    var S = build({ tier: tier, teams: rows.map(function (r) { return { id: r.id, team: r.team || r.id, div: r.div, cr: r.cr, ins: r.ins }; }) }), st = copy(S);
    rows.forEach(function (r) { var i = S.idx[r.id]; ["w", "l", "t", "dw", "dl", "dt", "pf"].forEach(function (f) { st[f][i] = Number(r[f]) || 0; }); });
    var r = seed(S, st); return r.order.map(function (x, k) { return { seed: k + 1, id: S.ids[x], why: r.why[x] || "" }; });
  }

  var API = { VERSION: VERSION, GOALS: GOALS, seedNow: seedNow, seedTable: seedTable, analyze: analyze, scenarios: scenarios, gameKey: key };
  if (typeof module === "object" && module.exports) module.exports = API; else root.MAFFL_PO = API;
})(typeof window !== "undefined" ? window : this);
