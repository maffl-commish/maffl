/**
 * MAFFL HQ App — DAILY RUN (in-season mode). REEL replaces the weekly Pulse with this (commish, 2026-11-06).
 * Loaded on demand by logic.js (need_("daily")), evaluated INSIDE logic.js's scope, so it uses logic's helpers
 * (espn_, rows_, sheet_, owners_, deskPost_, bestLineup_, LEAGUES, POS, SLOT, PRO, ...). It exports by filling DAILY.
 * Keep it under ~90 KB (cache limit). Design: _ops/docs/APP_DESIGN.md §10g.
 *
 * Runs twice a day (5 AM + 5 PM ET) from the 15-minute tick, or from the desk's "Run daily now" button:
 *   1. scores    both tiers: every week's results, records, points, streaks, all-play, Survivor, weekly high
 *   2. coach     Coach of the Week for each decided week (best-lineup bench gap; bye / empty / 0-pt starter = out)
 *   3. rosters   fresh ESPN rosters; adds / drops / trades since the last run → Moves tab
 *   4. feedback  beta feedback + tap counts since the last run → one desk digest (only if there's something)
 *   5. health    ESPN reachable, tick running; trouble → desk alert
 * Results live in the Daily tab (key → JSON) and come back from GET ?action=daily for the app.
 */
DAILY.VER = "16"; // bump when a change should re-run at the next tick (not wait for the next 5 AM / 5 PM slot)
DAILY.HEAD = ["key", "updated", "json"];
DAILY.MOVE_HEAD = ["ts", "tier", "owner", "team", "type", "player", "pos", "nfl", "other"];

function dTab_(name) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(name === "Moves" ? DAILY.MOVE_HEAD : DAILY.HEAD); sh.setFrozenRows(1); }
  return sh;
}
// Daily tab: one row per key. JSON longer than a cell (50k) is split across columns C, D, E…
function dGet_(key) {
  var sh = dTab_("Daily"), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === key) { try { return JSON.parse(v[i].slice(2).join("")); } catch (e) { return null; } }
  return null;
}
function dPut_(key, obj) {
  var sh = dTab_("Daily"), v = sh.getDataRange().getValues(), s = JSON.stringify(obj), parts = [];
  for (var k = 0; k < s.length; k += 45000) parts.push(s.slice(k, k + 45000));
  var row = [key, new Date()].concat(parts), at = -1;
  for (var i = 1; i < v.length; i++) if (v[i][0] === key) { at = i + 1; break; }
  if (at < 0) at = sh.getLastRow() + 1; else sh.getRange(at, 1, 1, Math.max(v[0].length, row.length)).clearContent();
  sh.getRange(at, 1, 1, row.length).setValues([row]);
}

// ---- 1. scores ------------------------------------------------------------------------------------------
function dScores_(tier) {
  var d = espn_(LEAGUES[tier], "view=mMatchupScore&view=mTeam&view=mSettings");
  var byTeam = {}; owners_().forEach(function (o) { if (o.team) byTeam[norm_(o.team)] = o.owner; });
  var teams = {}; (d.teams || []).forEach(function (t) {
    var name = t.name || ((t.location || "") + " " + (t.nickname || "")).trim();
    teams[t.id] = { id: t.id, team: name, owner: byTeam[norm_(name)] || "", ghost: /ghost/i.test(name), div: t.divisionId };
  });
  var cur = (d.status && d.status.currentMatchupPeriod) || d.scoringPeriodId || 1, games = [], state = {};
  (d.schedule || []).forEach(function (m) {
    if (!m.home || !m.away) return;
    var wk = m.matchupPeriodId, h = teams[m.home.teamId], a = teams[m.away.teamId]; if (!h || !a) return;
    var done = m.winner && m.winner !== "UNDECIDED";
    (state[wk] = state[wk] || []).push(done);
    games.push({ wk: wk, po: (m.playoffTierType || "NONE") !== "NONE", h: h.id, a: a.id, hp: r2_(m.home.totalPoints), ap: r2_(m.away.totalPoints), win: done ? (m.winner === "HOME" ? h.id : m.winner === "AWAY" ? a.id : 0) : null });
  });
  var decided = Object.keys(state).map(Number).filter(function (w) { return state[w].every(Boolean); }).sort(function (x, y) { return x - y; });
  var reg = games.filter(function (g) { return !g.po && g.win !== null && decided.indexOf(g.wk) >= 0; }); // final weeks only
  var rec = {}; Object.keys(teams).forEach(function (id) { rec[id] = { w: 0, l: 0, t: 0, pf: 0, pa: 0, seq: [], apw: 0, apl: 0 }; });
  var scores = {}; // wk -> id -> pts
  reg.forEach(function (g) {
    [[g.h, g.hp, g.ap], [g.a, g.ap, g.hp]].forEach(function (x) { var r = rec[x[0]]; r.pf += x[1]; r.pa += x[2];
      var res = g.win === 0 ? "T" : g.win === x[0] ? "W" : "L"; r[res.toLowerCase()]++; r.seq.push(res); (scores[g.wk] = scores[g.wk] || {})[x[0]] = x[1]; });
  });
  var real = Object.keys(teams).filter(function (id) { return !teams[id].ghost; });
  Object.keys(scores).forEach(function (wk) { var s = scores[wk]; real.forEach(function (id) { if (s[id] == null) return;
    real.forEach(function (p) { if (p !== id && s[p] != null) { if (s[id] > s[p]) rec[id].apw++; else if (s[id] < s[p]) rec[id].apl++; } }); }); });
  var table = real.map(function (id) { var r = rec[id], st = 0;
    for (var i = r.seq.length - 1; i >= 0; i--) { var x = r.seq[i]; if (x === "T") break; if (!st) st = x === "W" ? 1 : -1; else if ((x === "W") === (st > 0)) st += st > 0 ? 1 : -1; else break; }
    return { id: +id, team: teams[id].team, owner: teams[id].owner, div: teams[id].div, w: r.w, l: r.l, t: r.t, pf: r2_(r.pf), pa: r2_(r.pa), streak: st, last5: r.seq.slice(-5).join(""), allplay: [r.apw, r.apl] }; });
  // Survivor: each decided week the single lowest real score among teams still alive goes out.
  var alive = real.slice(), out = [];
  decided.forEach(function (wk) { var s = scores[wk] || {}, c = alive.filter(function (id) { return s[id] != null; });
    if (alive.length <= 1 || !c.length) return; var low = c.reduce(function (m, id) { return s[id] < s[m] ? id : m; }, c[0]);
    out.push({ wk: wk, id: +low, pts: s[low], tie: c.filter(function (id) { return s[id] === s[low]; }).length > 1 }); alive.splice(alive.indexOf(low), 1); });
  // Weekly high per decided week, season high.
  var highs = decided.map(function (wk) { var s = scores[wk] || {}, best = null; real.forEach(function (id) { if (s[id] != null && (!best || s[id] > s[best])) best = id; });
    return best ? { wk: wk, id: +best, pts: s[best] } : null; }).filter(Boolean);
  // 👻 MAFFL Ghost (Lower, odd-sized tier): its score each week is the "par" = mean of the real scores with the week's top one
  // dropped, rounded half up to the cent (same rule as maffl_espn_pull.py). The commish enters it on ESPN as a score
  // adjustment; espn = what ESPN shows now (0 until he does). Final regular-season weeks only.
  var gid = Object.keys(teams).filter(function (id) { return teams[id].ghost; })[0], ghost = [];
  if (gid) decided.forEach(function (wk) {
    var gg = games.filter(function (g) { return g.wk === wk && !g.po; }), gm = gg.filter(function (g) { return String(g.h) === gid || String(g.a) === gid; })[0]; if (!gm) return;
    var cs = []; gg.forEach(function (g) { [[g.h, g.hp], [g.a, g.ap]].forEach(function (x) { if (String(x[0]) !== gid) cs.push(Math.round(x[1] * 100)); }); });
    if (cs.length < 2) return; cs.sort(function (a, b) { return b - a; }); var rest = cs.slice(1), sum = rest.reduce(function (a, b) { return a + b; }, 0), n = rest.length;
    var par = Math.floor((2 * sum + n) / (2 * n)) / 100, home = String(gm.h) === gid;
    ghost.push({ wk: wk, par: par, espn: home ? gm.hp : gm.ap, vs: home ? gm.a : gm.h, vsPts: home ? gm.ap : gm.hp });
  });
  return { tier: tier, week: cur, decided: decided, ghost: ghost, last: decided.length ? decided[decided.length - 1] : 0, teams: teams, table: table,
    games: games.map(function (g) { return [g.wk, g.h, g.hp, g.a, g.ap, g.win, g.po ? 1 : 0]; }), survivor: { alive: alive.map(Number), out: out }, highs: highs };
}
function r2_(x) { return Math.round((Number(x) || 0) * 100) / 100; }

// ---- 2. Coach of the Week — same rule as the ESPN pull robot (maffl_espn_pull.py COTW, commish 2026-10-06): fewest points
// left on the bench; a "hole" = a starter on bye, a starter who didn't play (no stats that week) or an empty slot; out of
// contention at 4+ holes (a starter who played and scored 0 is NOT a hole). Tie → higher team score.
var COTW_HOLES = 4;
var D_SLOTS_ = {};
function dCoach_(tier, wk, teams) {
  var base = D_SLOTS_[tier] = D_SLOTS_[tier] || espn_(LEAGUES[tier], "view=mSettings"), counts = ((base.settings || {}).rosterSettings || {}).lineupSlotCounts || {}, slots = [];
  Object.keys(counts).forEach(function (s) { var id = +s; if (id !== 20 && id !== 21) for (var c = 0; c < counts[s]; c++) slots.push(id); });
  var box = espn_(LEAGUES[tier], "view=mMatchupScore&view=mBoxscore&scoringPeriodId=" + wk), pro = {};
  try { pro = proGames_(wk); } catch (e) {}
  var board = [], pwk = {}, tops = {}, started = {}; // started: player id -> 1 started / 0 benched or IR that week (commish 11/7: started-or-benched on the player chart)
  (box.schedule || []).filter(function (g) { return g.matchupPeriodId === wk; }).forEach(function (g) {
    [g.home, g.away].forEach(function (sd) {
      if (!sd || !teams[sd.teamId] || teams[sd.teamId].ghost) return;
      var ents = ((sd.rosterForCurrentScoringPeriod || sd.rosterForMatchupPeriod || {}).entries) || [], out = "";
      var ps = ents.map(function (e) { var pl = (e.playerPoolEntry || {}).player || {}, st = pl.stats || [];
        var act = st.filter(function (x) { return x.scoringPeriodId === wk && x.statSourceId === 0; })[0];
        var pts = act ? act.appliedTotal : ((e.playerPoolEntry || {}).appliedStatTotal || 0);
        var bye = !!pl.proTeamId && Object.keys(pro || {}).length > 0 && !pro[pl.proTeamId];
        if (pl.id) { pwk[pl.id] = r2_(act ? act.appliedTotal : 0); started[pl.id] = e.lineupSlotId !== 20 && e.lineupSlotId !== 21 ? 1 : 0; }
        if (act && (e.lineupSlotId !== 20 && e.lineupSlotId !== 21) && (!tops[sd.teamId] || act.appliedTotal > tops[sd.teamId].pts)) tops[sd.teamId] = { t: sd.teamId, n: pl.fullName || "?", pts: r2_(act.appliedTotal) };
        return { n: pl.fullName || "?", sid: e.lineupSlotId, pts: r2_(pts), el: pl.eligibleSlots || [], bye: bye, dnp: !bye && !act }; });
      var starters = ps.filter(function (x) { return x.sid !== 20 && x.sid !== 21; }), pool = ps.filter(function (x) { return x.sid !== 21; });
      var why = [], empty = Math.max(0, slots.length - starters.length);
      starters.forEach(function (x) { if (x.bye) why.push(x.n + " on bye"); else if (x.dnp) why.push(x.n + " didn't play"); });
      if (empty) why.push(empty + " empty slot" + (empty > 1 ? "s" : ""));
      var holes = why.length - (empty ? 1 : 0) + empty; if (holes >= COTW_HOLES) out = holes + " holes: " + why.join(", ");
      var sum = starters.reduce(function (a, x) { return a + x.pts; }, 0), best = bestLineup_(slots, pool.map(function (x) { return [x.pts, x.el]; }));
      var bp = Math.max(best.pts, sum);
      board.push({ id: sd.teamId, scored: r2_(sum), best: r2_(bp), gap: r2_(bp - sum), holes: holes, out: out });
    });
  });
  board.sort(function (a, b) { return (a.out ? 1 : 0) - (b.out ? 1 : 0) || a.gap - b.gap || b.scored - a.scored; });
  return { wk: wk, board: board, winner: board[0] && !board[0].out ? board[0].id : null, pts: pwk, st: started, top: Object.keys(tops).map(function (k) { return tops[k]; }) };
}

// ---- 2b. credit races (rulebook "League bonus credits"): leaders now, and the week each lead began.
//   Most Team Points +5 (regular season) · Largest Blowout +3 (regular season, Ghost games count, the winner must be real)
//   · Individual High Score +3 (one player's week, playoffs included) · Survivor Bonus +5 · Highest Weekly Score +1 each week.
var REG_WEEKS = 14;
function dRaces_(s, coach) {
  var real = {}; Object.keys(s.teams).forEach(function (id) { if (!s.teams[id].ghost) real[id] = 1; });
  var regDone = s.decided.filter(function (w) { return w <= REG_WEEKS; }), games = s.games.filter(function (g) { return !g[6] && g[5] !== null && regDone.indexOf(g[0]) >= 0; });
  // Most points: leader after each final week; "since" = the week the current leader took over.
  var pf = {}, leadBy = [];
  regDone.forEach(function (wk) { games.filter(function (g) { return g[0] === wk; }).forEach(function (g) { pf[g[1]] = (pf[g[1]] || 0) + g[2]; pf[g[3]] = (pf[g[3]] || 0) + g[4]; });
    var best = null; Object.keys(pf).forEach(function (id) { if (real[id] && (best === null || pf[id] > pf[best])) best = id; }); leadBy.push([wk, best]); });
  var since = function (arr) { var cur = arr.length ? arr[arr.length - 1][1] : null, w = null; for (var i = arr.length - 1; i >= 0 && arr[i][1] === cur; i--) w = arr[i][0]; return w; };
  var ptsL = leadBy.length ? leadBy[leadBy.length - 1][1] : null;
  // Largest blowout so far
  var blow = null; games.forEach(function (g) { var w = g[5], l = w === g[1] ? g[3] : g[1], m = Math.abs(g[2] - g[4]); if (w && real[w] && (!blow || m > blow.m)) blow = { wk: g[0], t: w, o: l, m: r2_(m) }; });
  // Individual high: best single-player week in the tier (any final week, playoffs included)
  var ind = null; Object.keys(coach || {}).forEach(function (wk) { (coach[wk].top || []).forEach(function (x) { if (real[x.t] && (!ind || x.pts > ind.pts)) ind = { wk: +wk, t: x.t, n: x.n, pts: x.pts }; }); });
  // 💳 Credit Tracker page (commish 12/14 "Build the page"): the next-best mark by a DIFFERENT team, so owners see who's chasing.
  var ptsN = null; Object.keys(pf).forEach(function (id) { if (real[id] && id !== String(ptsL) && (ptsN === null || pf[id] > pf[ptsN])) ptsN = id; });
  var blowN = null; games.forEach(function (g) { var w = g[5], l = w === g[1] ? g[3] : g[1], m = Math.abs(g[2] - g[4]); if (w && real[w] && blow && w !== blow.t && (!blowN || m > blowN.m)) blowN = { wk: g[0], t: w, o: l, m: r2_(m) }; });
  var indN = null; Object.keys(coach || {}).forEach(function (wk) { (coach[wk].top || []).forEach(function (x) { if (real[x.t] && ind && x.t !== ind.t && (!indN || x.pts > indN.pts)) indN = { wk: +wk, t: x.t, n: x.n, pts: x.pts }; }); });
  var sv = s.survivor || { alive: [] };
  return {
    pts: ptsL ? { t: +ptsL, value: r2_(pf[ptsL]), since: since(leadBy), final: regDone.indexOf(REG_WEEKS) >= 0, next: ptsN !== null ? { t: +ptsN, value: r2_(pf[ptsN]) } : null } : null,
    blow: blow ? { t: blow.t, value: blow.m, over: blow.o, wk: blow.wk, since: blow.wk, final: regDone.indexOf(REG_WEEKS) >= 0, next: blowN ? { t: blowN.t, value: blowN.m, over: blowN.o, wk: blowN.wk } : null } : null,
    ind: ind ? { t: ind.t, value: ind.pts, player: ind.n, wk: ind.wk, since: ind.wk, final: s.decided.indexOf(17) >= 0, next: indN ? { t: indN.t, value: indN.pts, player: indN.n, wk: indN.wk } : null } : null,
    surv: { alive: sv.alive.length, t: sv.alive.length === 1 ? sv.alive[0] : null, final: sv.alive.length === 1 }
  };
}

// ---- 2c. credit awards (APP_DESIGN §10g). Credits are EARNED during the season but only ISSUED after Week 17
// (rulebook key dates; commish 11/6), so rows start as EARNED (shown on the desk, nothing to do). Once Week 17 is final
// in both tiers they flip to PENDING: approve cards on the desk; Approve → the ledger, like perks. One row per award. Weekly high: each final regular-season week, per tier. Season awards when they
// become final. Never creates an award the official Credit_Log already has (2026 "Highest Weekly Score" for that tier + week).
DAILY.AWARD_HEAD = ["award_id", "ts", "tier", "owner", "team", "award", "credits", "week", "detail", "status", "updated_ts", "reason", "sync"];
function dAwardsTab_() { var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName("Awards"); if (!sh) { sh = ss.insertSheet("Awards"); sh.appendRow(DAILY.AWARD_HEAD); sh.setFrozenRows(1); } return sh; }
function dLogged_() { // keys like "U:9" for 2026 weekly-high rows already in data/Credit_Log.csv on main
  var out = {}; try { var r = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/data/Credit_Log.csv?t=" + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    Utilities.parseCsv(r.getContentText()).forEach(function (x) { if (String(x[0]).trim() !== "2026" || !/highest weekly/i.test(x[4] || "")) return;
      var m = /(Upper|Lower)[^0-9]*Week\s*(\d+)/i.exec(x[7] || ""); if (m) out[(m[1][0].toUpperCase()) + ":" + (+m[2])] = 1; }); } catch (e) { return null; }
  return out;
}
function dAwards_(snap) {
  var sh = dAwardsTab_(), have = {}, vals = sh.getDataRange().getValues(), H = DAILY.AWARD_HEAD;
  vals.slice(1).forEach(function (r, i) { if (r[0]) have[r[0]] = { row: i + 2, owner: String(r[3]), team: String(r[4]), wk: String(r[7]), detail: String(r[8]), status: String(r[9]) }; });
  var logged = dLogged_(); if (logged === null) return 0; // can't see the official log: don't risk a double award
  var rows = [], now = new Date(), TN = { U: "Upper", L: "Lower" }, fixed = [];
  var add = function (id, tier, teamId, award, cr, wk, detail) { if (teamId == null) return; var t = snap.tiers[tier].teams[teamId] || {}; if (!t.owner) return;
    var h = have[id];
    if (h) { // audit 12/16: an ESPN stat correction after the row was written left two award notes with the old score
      // (Hadley's Wk 11, Sarge Wk 10). Refresh an award that hasn't been issued yet; an issued one is in the official log.
      if (h.status !== "EARNED" && h.status !== "PENDING") return;
      if (h.owner === t.owner && h.team === t.team && h.detail === detail && h.wk === String(wk || "")) return;
      sh.getRange(h.row, H.indexOf("owner") + 1, 1, 2).setValues([[t.owner, t.team]]);
      sh.getRange(h.row, H.indexOf("week") + 1, 1, 2).setValues([[wk || "", detail]]);
      sh.getRange(h.row, H.indexOf("updated_ts") + 1).setValue(now);
      fixed.push(award + " (" + (h.owner !== t.owner ? h.owner + " → " + t.owner : detail) + ")"); h.owner = t.owner; h.team = t.team; h.detail = detail; h.wk = String(wk || ""); return; }
    rows.push([id, now, tier, t.owner, t.team, award, cr, wk || "", detail, "EARNED", now, "", ""]); have[id] = { row: 0, owner: t.owner, team: t.team, wk: String(wk || ""), detail: detail, status: "EARNED" }; };
  Object.keys(snap.tiers).forEach(function (tier) { var S = snap.tiers[tier], R = S.races || {};
    (S.highs || []).forEach(function (h) { if (h.wk <= REG_WEEKS && !logged[tier + ":" + h.wk]) add("AW" + tier + ("0" + h.wk).slice(-2), tier, h.id, "Highest Weekly Score", 1, h.wk, TN[tier] + "-Tier Week " + h.wk + " · " + h.pts.toFixed(2)); });
    if (R.pts && R.pts.final) add("AW" + tier + "PTS", tier, R.pts.t, "Most Team Points Scored", 5, "", TN[tier] + "-Tier · " + R.pts.value.toFixed(2) + " regular-season points");
    if (R.blow && R.blow.final) add("AW" + tier + "BLOW", tier, R.blow.t, "Largest Blowout Victory", 3, R.blow.wk, TN[tier] + "-Tier · Week " + R.blow.wk + " · " + R.blow.value.toFixed(2) + " over " + ((S.teams[R.blow.over] || {}).team || "?"));
    if (R.ind && R.ind.final) add("AW" + tier + "IND", tier, R.ind.t, "Individual High Score", 3, R.ind.wk, TN[tier] + "-Tier · Week " + R.ind.wk + " · " + R.ind.player + " " + R.ind.value.toFixed(2));
    if (R.surv && R.surv.final) add("AW" + tier + "SURV", tier, R.surv.t, "Survivor Bonus", 5, "", TN[tier] + "-Tier Survivor winner");
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, DAILY.AWARD_HEAD.length).setValues(rows);
  if (fixed.length) { MEMO_.Awards = null; deskPost_("note", "🏅 ESPN changed a score, so " + fixed.length + " award" + (fixed.length === 1 ? " was" : "s were") + " updated before issuing: " + fixed.join("; ") + ".", "", "AWARDS_FIX"); }
  var seasonDone = Object.keys(snap.tiers).every(function (t) { return snap.tiers[t].decided.indexOf(17) >= 0; }), flipped = 0;
  if (seasonDone) rows_("Awards").forEach(function (a) { if (a.status === "EARNED") { setCell_("Awards", a._row, "status", "PENDING"); flipped++; } });
  if (flipped) deskPost_("note", "🏅 Season's over: " + flipped + " credit award" + (flipped === 1 ? " is" : "s are") + " ready to issue. Approve them in To do.", "", "AWARDS_READY");
  return rows.length;
}

// ---- 3. rosters + moves ---------------------------------------------------------------------------------
// A roster diff can't tell a trade from a drop and a later pickup by another team (commish 12/12: Lower chat said
// "Trade on ESPN" for Maxx Crosby, really a Ferrets waiver drop picked up later by Sarge's Squad). So: a player counts as
// traded only when the two teams swapped players with each other in the same run (both directions), and only when the
// last look is recent. An older baseline (robot off in desk-only mode, an outage) logs the changes as adds and drops and
// posts nothing. One-way moves are always an add + a drop. Trades REEL already approved (Offers, last 7 days) don't post
// again: the app announced them to the whole league.
var MOVES_GAP_H = 36;
function dMoves_(tier) {
  CacheService.getScriptCache().remove("rost_" + tier);
  var r = rosters_(tier); if (!r.ok || r.stale) throw new Error("ESPN rosters didn't come back for " + tier);
  var now = {}, info = {}; r.teams.forEach(function (t) { now[t.team] = {}; t.players.forEach(function (p) { now[t.team][p.id] = 1; info[p.id] = p; }); });
  var key = "roster_ids_" + tier, prev = dGet_(key), moves = [];
  if (prev) {
    var gapH = prev.at ? (Date.now() - new Date(prev.at).getTime()) / 36e5 : Infinity, catchUp = !(gapH <= MOVES_GAP_H);
    var lost = {}, got = {};
    Object.keys(now).forEach(function (team) { var was = (prev.ids || {})[team] || {};
      Object.keys(now[team]).forEach(function (id) { if (!was[id]) got[id] = team; });
      Object.keys(was).forEach(function (id) { if (!now[team][id]) lost[id] = team; }); });
    var owner = {}; r.teams.forEach(function (t) { owner[t.team] = t.owner; });
    var pinfo = Object.assign({}, prev.info || {}, info), dir = {};
    Object.keys(got).forEach(function (id) { if (lost[id]) dir[lost[id] + "\u0001" + got[id]] = 1; });
    var trades = [];
    Object.keys(got).forEach(function (id) { var p = pinfo[id] || {}, to = got[id], from = lost[id], row = function (team, type, other) { return [new Date(), tier, owner[team] || "", team, type, p.n || id, p.pos || "", p.tm || "", other || ""]; };
      if (from && !catchUp && dir[to + "\u0001" + from]) { moves.push(row(to, "trade", from)); trades.push({ id: id, n: p.n || id, to: to, from: from }); }
      else { moves.push(row(to, "add")); if (from) moves.push(row(from, "drop")); }
      delete lost[id]; });
    Object.keys(lost).forEach(function (id) { var p = pinfo[id] || {}; moves.push([new Date(), tier, owner[lost[id]] || "", lost[id], "drop", p.n || id, p.pos || "", p.tm || "", ""]); });
    if (moves.length) { var sh = dTab_("Moves"); sh.getRange(sh.getLastRow() + 1, 1, moves.length, DAILY.MOVE_HEAD.length).setValues(moves); }
    var TN = tier === "U" ? "Upper" : "Lower";
    if (catchUp && moves.length) { try { deskPost_("note", "🔁 " + TN + " rosters caught up: " + moves.length + " changes since " + (prev.at ? Utilities.formatDate(new Date(prev.at), "America/New_York", "MMM d") : "the last look") + " logged as adds and drops. No trade post, since the robot wasn't looking in between.", "", "MOVESGAP"); } catch (e) {} }
    // 📰 the tier's chat hears about trades only (commish 11/7: free-agent adds and drops were too much noise; they stay in Moves)
    var posted = dAppTrades_(tier), pairs = {};
    trades.forEach(function (t) { var k = [t.to, t.from].sort().join("\u0001"); (pairs[k] = pairs[k] || []).push(t); });
    var blocks = Object.keys(pairs).filter(function (k) { return !pairs[k].every(function (t) { return posted[String(t.id)] || posted[norm_(t.n)]; }); }).slice(0, 4).map(function (k) {
      var ab = k.split("\u0001"), side = function (team) { return team + " gets " + pairs[k].filter(function (t) { return t.to === team; }).map(function (t) { return t.n; }).join(", "); };
      return "🔁 Trade on ESPN: " + ab[0] + " ⇄ " + ab[1] + "\n" + side(ab[0]) + "\n" + side(ab[1]); });
    if (blocks.length) { try { post_("tier:" + tier, BOT, "text", blocks.join("\n\n"), "", "", [], ""); } catch (e) {} }
  }
  var slim = {}; Object.keys(info).forEach(function (id) { slim[id] = { n: info[id].n, pos: info[id].pos, tm: info[id].tm }; });
  dPut_(key, { at: new Date().toISOString(), ids: now, info: slim });
  return moves.length;
}
// Players in trades REEL approved in the last 7 days for this tier, by id and by name (the app already told the league).
function dAppTrades_(tier) {
  var out = {}, since = Date.now() - 7 * 864e5, js = function (s) { try { return JSON.parse(s || "[]"); } catch (e) { return []; } };
  try { rows_("Offers").forEach(function (o) { if (o.status !== "APPROVED" || (o.tier && o.tier !== tier) || new Date(o.updated_ts || o.ts).getTime() < since) return;
    js(o.give).concat(js(o.get)).forEach(function (x) { x = x && typeof x === "object" ? (x.id || x.n || "") : x; if (x) { out[String(x)] = 1; out[norm_(String(x))] = 1; } }); }); } catch (e) {}
  return out;
}
// 💰 Waiver auction (commish 11/9: the wire should be the FAAB report, not every add and drop): ESPN's waiver claims
// for this week and last (view=mTransactions2), winners and, when ESPN shows them, the losing bids. Kept 3 weeks under
// Daily key faab_<tier>; names from the rosters dMoves_ just saved (run it after dMoves_).
function dFaab_(tier, s) {
  var key = "faab_" + tier, old = dGet_(key) || {}, byId = {}, names = (dGet_("roster_ids_" + tier) || {}).info || {}, teams = s.teams || {}, n = 0;
  (old.list || []).forEach(function (x) { byId[x.id] = x; });
  var cur = Number(s.week) || (Number(s.last) || 0) + 1;
  [cur, cur - 1].forEach(function (sp) { if (sp < 1) return;
    var d = espn_(LEAGUES[tier], "view=mTransactions2&scoringPeriodId=" + sp);
    (d.transactions || []).forEach(function (t) {
      if (t.type !== "WAIVER" || !/^(EXECUTED|FAILED)/.test(String(t.status || ""))) return;
      var add = (t.items || []).filter(function (i) { return i.type === "ADD"; })[0]; if (!add) return;
      var id = String(t.id), was = byId[id] || {}, p = names[add.playerId] || {}, tm = teams[t.teamId] || {};
      if (!byId[id]) n++;
      byId[id] = { id: id, at: Number(t.processDate || t.proposedDate) || Date.now(), wk: sp, team: tm.team || was.team || "", owner: tm.owner || was.owner || "",
        bid: Number(t.bidAmount) || 0, won: t.status === "EXECUTED", pid: add.playerId, n: p.n || was.n || "", pos: p.pos || was.pos || "", tm: p.tm || was.tm || "" };
    });
  });
  var list = Object.keys(byId).map(function (k) { return byId[k]; }).filter(function (x) { return Date.now() - x.at < 21 * 864e5; })
    .sort(function (a, b) { return b.at - a.at; }).slice(0, 400);
  var nameless = list.filter(function (x) { return !x.n && x.pid; }); // players on no MAFFL roster now (commish 11/9: 17 blank rows)
  if (nameless.length) { var pn = dNames_(nameless.map(function (x) { return x.pid; }));
    nameless.forEach(function (x) { var p = pn[x.pid]; if (p) { x.n = p.n; x.pos = x.pos || p.pos; x.tm = x.tm || p.tm; } }); }
  dPut_(key, { at: new Date().toISOString(), list: list });
  try { dFaabDrop_(tier, list); } catch (e) {}
  return n;
}
// Names for players ESPN has on no MAFFL roster (dropped, lost claims): one public ESPN players lookup for the missing ids
// (no league cookies needed), kept under Daily key "pnames" (last 400) so each id is looked up once.
function dNames_(ids) {
  var cache = dGet_("pnames") || {}, miss = ids.filter(function (id, i) { return id && !cache[id] && ids.indexOf(id) === i; }).slice(0, 100);
  if (!miss.length) return cache;
  try {
    var r = UrlFetchApp.fetch("https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/" + SEASON + "/players?view=players_wl",
      { headers: { "X-Fantasy-Filter": JSON.stringify({ filterActive: null, filterIds: { value: miss } }) }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return cache;
    var j = JSON.parse(r.getContentText()), got = 0;
    (Array.isArray(j) ? j : j.players || []).forEach(function (p) { p = p.player || p;
      if (p && p.id && p.fullName) { cache[p.id] = { n: p.fullName, pos: POS[p.defaultPositionId] || "", tm: PRO[p.proTeamId] || "FA" }; got++; } });
    if (got) { var k = Object.keys(cache); k.slice(0, Math.max(0, k.length - 400)).forEach(function (x) { delete cache[x]; }); dPut_("pnames", cache); }
  } catch (e) {}
  return cache;
}
// 🗞️ Drops step 2 (commish 11/9): a waiver run becomes a 💰 Waiver auction drop, published once with the bids as they
// stood and kept (Daily key "drops", newest first, 60 days). A run = claims processed within 12 h of the newest one;
// published when it has a winner who spent $1+. The app's card and the Board read the drop, never the live claims.
function dFaabDrop_(tier, list) {
  if (!list.length) return null;
  var last = Math.max.apply(null, list.map(function (x) { return x.at; })), id = "faab:" + tier + ":" + last;
  var drops = dGet_("drops") || []; if (drops.some(function (d) { return d.id === id || (d.type === "faab" && d.tier === tier && Math.abs(d.run - last) < 12 * 3600e3); })) return null; // a run is published once
  var run = list.filter(function (x) { return last - x.at < 12 * 3600e3; }), by = {};
  run.forEach(function (x) { (by[x.pid] = by[x.pid] || []).push(x); });
  var items = Object.keys(by).map(function (k) { var b = by[k].sort(function (p, q) { return q.bid - p.bid; }), w = b.filter(function (x) { return x.won; })[0];
    return w && w.bid > 0 ? { pid: w.pid, n: w.n, pos: w.pos, tm: w.tm, bid: w.bid, owner: w.owner, team: w.team,
      lost: b.filter(function (x) { return !x.won; }).map(function (x) { return { owner: x.owner, team: x.team, bid: x.bid }; }) } : null; })
    .filter(Boolean).sort(function (p, q) { return q.bid - p.bid; });
  if (!items.length) return null;
  drops.unshift({ id: id, type: "faab", tier: tier, at: new Date().toISOString(), run: last, items: items });
  var cut = Date.now() - 60 * 864e5; dPut_("drops", drops.filter(function (d) { return new Date(d.at).getTime() > cut; }).slice(0, 200));
  return id;
}
// 🗞️ Drops step 3 (commish 11/9): 🧮 Tonight's math. The Monday afternoon run (5 PM ET, or the desk's Run it now on a
// Monday) reads the live scoreboards and publishes, once per week, every game still alive for Monday night: both
// scores, and each side's starters yet to play with their projections. The app turns it into "you need 20.1 from Josh
// Allen". Ghost games are left out. force = publish now whatever the day (tests).
DAILY.mathDrop = function (force) {
  var now = new Date();
  if (!force && !(Utilities.formatDate(now, "America/New_York", "EEE") === "Mon" && etHour_(now) >= 12)) return null;
  var drops = dGet_("drops") || [], games = [], wk = 0, owner = {}, cache = CacheService.getScriptCache();
  owners_().forEach(function (o) { if (o.team) owner[norm_(o.team)] = o.owner; });
  ["U", "L"].forEach(function (tier) {
    cache.remove("live_" + tier); var L = live_(tier, 0); if (!L || !L.ok) return; wk = wk || L.week;
    var sd = function (x) { var left = (x.players || []).filter(function (p) { return p.slot !== "BE" && p.slot !== "IR" && !p.played && p.opp && p.opp !== "BYE"; });
      return { team: x.team, owner: owner[norm_(x.team)] || "", pts: x.pts, adj: Number(x.adj) || 0, left: left.map(function (p) { return { n: p.n, pos: p.pos, tm: p.tm, opp: p.opp, kick: p.kick, proj: p.proj }; }), // + the NFL game (11/9 infographic)
        lp: Math.round(left.reduce(function (a, p) { return a + (Number(p.proj) || 0); }, 0) * 10) / 10 }; };
    (L.games || []).forEach(function (g) { if (!g.home || !g.away || /ghost/i.test(g.home.team + g.away.team)) return;
      var a = sd(g.home), b = sd(g.away); if (a.left.length || b.left.length) games.push({ tier: tier, a: a, b: b }); });
  });
  if (!wk || !games.length || drops.some(function (d) { return d.id === "math:" + wk; })) return null;
  drops.unshift({ id: "math:" + wk, type: "math", wk: wk, at: now.toISOString(), games: games }); dPut_("drops", drops.slice(0, 200));
  return games.length;
};
function dRecentMoves_(days) {
  var sh = SpreadsheetApp.getActive().getSheetByName("Moves"); if (!sh || sh.getLastRow() < 2) return [];
  var since = Date.now() - days * 864e5, n = Math.min(400, sh.getLastRow() - 1);
  return sh.getRange(sh.getLastRow() - n + 1, 1, n, DAILY.MOVE_HEAD.length).getValues().filter(function (r) { return new Date(r[0]).getTime() > since; })
    .map(function (r) { return { ts: new Date(r[0]).toISOString(), tier: r[1], owner: r[2], team: r[3], type: r[4], player: r[5], pos: r[6], nfl: r[7], other: r[8] }; }).reverse();
}

// ---- the run ------------------------------------------------------------------------------------------------
DAILY.run = function (why) {
  var desk = REEL_MODE === "desk"; // 📥 desk-only mode (11/24): scores, Coach, Ghost par and awards only; nothing posts to owners, no card lines
  var off = season_() === "off"; // 🗓️ Off-season (commish 12/12): scores, Coach and awards still run; no week wraps, moves, waiver bids, math or card lines
  var t0 = Date.now(), log = [], problems = [], props = PropertiesService.getScriptProperties(), last = {};
  try { last = JSON.parse(props.getProperty("LAST_DAILY") || "{}"); } catch (e) {}
  var snap = { at: new Date().toISOString(), tiers: {} };
  ["U", "L"].forEach(function (tier) {
    try {
      var s = dScores_(tier), coach = dGet_("coach4_" + tier) || {};
      s.decided.forEach(function (wk) { if ((!coach[wk] || !coach[wk].st) && Date.now() - t0 < 200000) { try { coach[wk] = dCoach_(tier, wk, s.teams); } catch (e) { problems.push("Coach " + tier + " wk " + wk + ": " + e.message); } } });
      dPut_("coach4_" + tier, coach);
      var pw = {}; Object.keys(coach).forEach(function (wk) { var p = coach[wk].pts || {}; Object.keys(p).forEach(function (id) { (pw[id] = pw[id] || {})[wk] = p[id]; }); });
      dPut_("pweeks_" + tier, pw);
      var ps = {}; Object.keys(coach).forEach(function (wk) { var x = coach[wk].st || {}; Object.keys(x).forEach(function (id) { ps[id] = ps[id] || []; if (x[id]) ps[id].push(+wk); }); }); // [] = rostered but never started
      dPut_("pstart_" + tier, ps); // id -> weeks he was in that week's starting lineup
      var slim = {}; Object.keys(coach).forEach(function (wk) { slim[wk] = { wk: coach[wk].wk, board: coach[wk].board, winner: coach[wk].winner }; });
      s.coach = slim; s.races = dRaces_(s, coach); snap.tiers[tier] = s;
      var prevLast = (last.weeks || {})[tier] || 0;
      if (s.last > prevLast && prevLast) { log.push((tier === "U" ? "Upper" : "Lower") + " week " + s.last + " is final");
        // The league room's week post is one headline for the whole league now (🗞️ DAILY.edition, commish 1/1/2027), not one "Week N is final" per tier.
      }
    } catch (e) { problems.push((tier === "U" ? "Upper" : "Lower") + " scores: " + e.message); }
    if (!desk && !off) try { var m = dMoves_(tier); if (m) log.push(m + " roster move" + (m === 1 ? "" : "s") + " (" + (tier === "U" ? "Upper" : "Lower") + ")"); }
    catch (e) { problems.push((tier === "U" ? "Upper" : "Lower") + " rosters: " + e.message); }
    if (!desk && !off) try { if (snap.tiers[tier]) { var fb = dFaab_(tier, snap.tiers[tier]); if (fb) log.push(fb + " waiver bid" + (fb === 1 ? "" : "s") + " (" + (tier === "U" ? "Upper" : "Lower") + ")"); } }
    catch (e) { problems.push((tier === "U" ? "Upper" : "Lower") + " waivers: " + e.message); }
  });
  if (Object.keys(snap.tiers).length) dPut_("snapshot", snap);
  if (!desk && !off) try { var mg = DAILY.mathDrop(); if (mg) log.push("🧮 tonight's math: " + mg + " game" + (mg === 1 ? "" : "s") + " alive"); } catch (e) { problems.push("Tonight's math: " + e.message); }
  try { var na = Object.keys(snap.tiers).length === 2 ? dAwards_(snap) : 0; if (na) log.push(na + " credit award" + (na === 1 ? "" : "s") + " earned (issued after Wk 17)"); } catch (e) { problems.push("Awards: " + e.message); }
  var tk = tickInfo_(), tkAge = tk.at ? (Date.now() - new Date(tk.at).getTime()) / 6e4 : null;
  if (why === "tick" ? false : tkAge === null || tkAge > 60) problems.push("the 15-minute robot hasn't run in " + (tkAge === null ? "ever" : Math.round(tkAge) + " min"));
  var weeks = {}; Object.keys(snap.tiers).forEach(function (t) { weeks[t] = snap.tiers[t].last; });
  var lines = desk ? "off: desk-only mode" : off ? "off: off-season mode" : "skipped"; if (Object.keys(snap.tiers).length && !desk && !off) { try { lines = DAILY.afterRun(); } catch (e) { lines = "error: " + e.message; } }
  props.setProperty("LAST_DAILY", JSON.stringify({ at: snap.at, why: why || "", slot: DAILY.slot(), ver: DAILY.VER, lines: lines, weeks: Object.keys(weeks).length ? weeks : (last.weeks || {}), log: log.slice(0, 20), problems: problems.slice(0, 20), secs: Math.round((Date.now() - t0) / 1000) }));
  if (log.length) deskPost_("robot", ("🌅 Daily run: " + log.join(" · ")).slice(0, CHAT_MAX), "", "OK");
  if (problems.length) deskPost_("alert", "Daily run trouble: " + problems.join(" · "), "", "DAILY");
  return { ok: !problems.length, log: log, problems: problems };
};
// Two slots a day in Eastern time: "YYYY-MM-DD am" from 5 AM, "pm" from 5 PM. null before 5 AM.
DAILY.slot = function () {
  var d = new Date(), day = Utilities.formatDate(d, "America/New_York", "yyyy-MM-dd"), h = +Utilities.formatDate(d, "America/New_York", "H");
  return h >= 17 ? day + " pm" : h >= 5 ? day + " am" : null;
};
DAILY.due = function () {
  var s = DAILY.slot(); if (!s) return false; var last = {};
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_DAILY") || "{}"); } catch (e) {}
  return last.slot !== s || last.ver !== DAILY.VER;
};
// Week-by-week fantasy points per ESPN player id for a tier (only weeks the player was on a roster in that tier).
DAILY.playerWeeks = function (tier) { return dGet_("pweeks_" + tier) || {}; };
DAILY.playerStarts = function (tier) { return dGet_("pstart_" + tier) || {}; };
DAILY.snapshot = function () { return dGet_("snapshot") || {}; }; // the desk reads the 👻 Ghost par list from it
// What the app reads (GET ?action=daily): the snapshot + the last 7 days of moves + the card lines + run info.
DAILY.view = function () {
  var snap = dGet_("snapshot"), info = {};
  try { info = JSON.parse(PropertiesService.getScriptProperties().getProperty("LAST_DAILY") || "{}"); } catch (e) {}
  var faab = {}; ["U", "L"].forEach(function (t) { var f = dGet_("faab_" + t); if (f) faab[t] = f.list || []; });
  var hd = {}; try { hd = handles_(); } catch (e) {} // 🏷️ owners' @handles, for the card-lines robot (11/9)
  return { ok: !!snap, snapshot: snap, handles: hd, moves: dRecentMoves_(7), faab: faab, drops: (dGet_("drops") || []).slice(0, 40), news: DAILY.newsView(), lines: dGet_("lines") || null, run: info };
};
// After a run: ask GitHub to start the card-lines workflow (Claude writes the lines, posts them back via putlines).
// Uses the GITHUB_TOKEN Script property (contents: write is enough for repository_dispatch).
// 🗞️ Drops, step 1 (commish 11/9: the Week 8 headline changed between runs): card lines are published ONCE per final week
// and then kept. The first lines after a week goes final (both tiers) are saved as lines_w<N>; later runs don't start the
// card-lines robot again, and a late putlines for a week that's out is ignored. Lines written before this change are
// adopted as that week's drop (no rewrite).
function dFinalWk_() { var T = (dGet_("snapshot") || {}).tiers || {}; return Math.min((T.U || {}).last || 0, (T.L || {}).last || 0); }
DAILY.afterRun = function () {
  var wk = dFinalWk_();
  if (wk) { if (dGet_("lines_w" + wk)) return "kept: Week " + wk + " lines are out";
    var cur = dGet_("lines"); if (cur && cur.week == null) { cur.week = wk; cur.published = cur.at || new Date().toISOString(); dPut_("lines_w" + wk, cur); dPut_("lines", cur); try { elitePost_(cur); } catch (e) {} return "kept: adopted Week " + wk + " lines"; } }
  var token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN"); if (!token) return "off: add the GITHUB_TOKEN Script property";
  var r = UrlFetchApp.fetch("https://api.github.com/repos/" + REPO + "/dispatches", { method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }, payload: JSON.stringify({ event_type: "daily-lines" }) });
  if (r.getResponseCode() >= 300) { deskPost_("alert", "Couldn't start the card-lines robot (GitHub said " + r.getResponseCode() + "). Cards show plain facts until it works.", "", "DAILY"); return "GitHub said " + r.getResponseCode(); }
  return "started";
};
DAILY.putLines = function (lines) {
  var wk = dFinalWk_(); if (wk && dGet_("lines_w" + wk)) return { kept: wk };
  lines.week = wk || null; lines.published = new Date().toISOString(); if (wk) dPut_("lines_w" + wk, lines); dPut_("lines", lines); return { saved: wk };
};
// 🗞️ Drops step 4 (commish 11/9): what the 📣 Board shows from the Daily tab, read once: each week's published tier
// headlines (lines_w<N>), ⭐ Elite 5 (elite5_hist) and 💰 Waiver auction drops for the tiers you can see. As Board posts
// (MAFFL HQ, league room), newest first by publish time. Tonight's math is personal: never on the Board.
DAILY.boardItems = function (tiers) {
  var v = dTab_("Daily").getDataRange().getValues(), val = function (r) { try { return JSON.parse(r.slice(2).join("")); } catch (e) { return null; } }, out = [];
  var post = function (id, ts, room, text, ev) { out.push({ id: id, ts: ts, room: room, owner: BOT, kind: "text", text: String(text).slice(0, CHAT_MAX), event: ev, ref: "", mentions: [], reply_to: "", deleted: false, pinned: false }); };
  var TN = { U: "Upper", L: "Lower" }, team = function (o, t) { return t || teamName_(o) || o; };
  for (var i = 1; i < v.length; i++) { var k = String(v[i][0]), x;
    if (/^lines_w\d+$/.test(k) && (x = val(v[i]))) { var wk = k.slice(7), ts = x.published || x.at || v[i][1];
      ["U", "L"].forEach(function (t) { var h = ((x.tiers || {})[t] || {}).headline; if (h) post("news-" + t + wk, ts, "league", "📰 " + TN[t] + " · Week " + wk + "\n" + h, "NEWS"); }); }
    if (k === "elite5_hist" && (x = val(v[i]))) x.forEach(function (e) { post("e5-" + e.wk, e.at, "league", e.text, "ELITE5"); });
    if (k === "drops" && (x = val(v[i]))) x.forEach(function (d) { if (d.type !== "faab" || tiers.indexOf(d.tier) < 0) return;
      var spent = d.items.reduce(function (a, it) { return a + it.bid; }, 0);
      post(d.id, d.at, "tier:" + d.tier, "💰 Waiver auction · " + TN[d.tier] + " · " + d.items.length + " won · $" + spent + "\n" + d.items.slice(0, 8).map(function (it) {
        return "$" + it.bid + " " + it.n + " → " + team(it.owner, it.team) + (it.lost && it.lost.length ? " (lost: " + it.lost.map(function (y) { return "$" + y.bid; }).join(", ") + ")" : ""); }).join("\n"), "FAAB"); });
  }
  return out;
};
// ---- 🗞️ The Tuesday Edition in League chat (commish 1/1/2027: "like reading some sort of newly published thing") -----------------
// One post a week for the whole league, once: the edition's headline, a tap from the full paper (event EDITION, ref "ed:<week>").
// It waits for the Tuesday robot to publish that week's `edition` in weekly.html on main; if that hasn't happened 7 hours after the
// week went final (about noon), it goes out with the daily run's own headline. Runs from the 15-minute tick, off-season too: the title
// edition lands the same morning the commish switches seasons. Weeks up to ED_DONE are never posted (they got the old per-tier posts).
var ED_DONE = { season: 2026, wk: 16 }, ED_WAIT_H = 7;
DAILY.edition = function (now) {
  if (REEL_MODE !== "live") return null; now = now || Date.now();
  var wk = dFinalWk_(), st = dGet_("edition") || { season: ED_DONE.season, wk: ED_DONE.wk };
  if (!wk || wk > 17 || SEASON < st.season || (SEASON === st.season && wk <= st.wk) || (SEASON > st.season && wk > 3)) return null; // > 3: last season's snapshot, not a new week
  if (!st.seen || st.seen.wk !== wk) { st.seen = { wk: wk, at: now }; dPut_("edition", st); }
  var r = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/weekly.html?t=" + now, { muteHttpExceptions: true });
  var e = r.getResponseCode() === 200 ? DAILY.editionIn(r.getContentText(), wk) : null;
  if (!e) { if (now - st.seen.at < ED_WAIT_H * 36e5) return null;
    var L = dGet_("lines_w" + wk) || {}, T = L.tiers || {}; e = { headline: (T.U || {}).headline || "Week " + wk + " is final", deck: (T.L || {}).headline || "" }; }
  dPut_("edition", { season: SEASON, wk: wk, at: new Date(now).toISOString() }); // before the post: a failed post is a missing line, never two
  post_("league", BOT, "text", ("🗞️ The Tuesday Edition · Week " + wk + "\n" + e.headline + (e.deck ? "\n" + e.deck : "")).slice(0, CHAT_MAX), "ed:" + wk, "EDITION", [], "");
  return wk;
};
// The week's headline and deck out of weekly.html's text (strings only, nothing is run).
DAILY.editionIn = function (html, wk) {
  var i = html.search(new RegExp("\\n\\s*\"?weekNumber\"?:\\s*" + wk + "\\s*,")); if (i < 0) return null;
  var rest = html.slice(i + 5), j = rest.search(/\n\s*"?weekNumber"?:\s*\d+\s*,/), w = j < 0 ? rest : rest.slice(0, j), k = w.search(/\n\s*"?edition"?:\s*\{/); if (k < 0) return null;
  w = w.slice(k); var str = function (key) { var m = new RegExp("[{,]\\s*\"?" + key + "\"?:\\s*(\"(?:[^\"\\\\]|\\\\.)*\")").exec(w); if (!m) return ""; try { return JSON.parse(m[1]); } catch (e) { return ""; } };
  var h = str("headline"); return h ? { headline: h, deck: str("deck") } : null;
};

// ---- 🚨 Breaking news (commish 1/1/2027): what got decided in MAFFL's Weeks 15–17, as facts -----------------------------------------
// Every game that settles something (Wild Card, semifinal, title, 3rd place, the game that ends a best-of-3 series) is published once,
// the moment it's safe to say: ESPN has it final, or earlier, when the losing side has nobody left to play. Early means every one of
// its starters' games kicked off 4¼ hours ago or more, a lead of 3+ points (10+ while the winner still has players), and no Double
// Player Bonus in that game (ESPN's score doesn't have it yet). The app writes the words and shows one card on Home; nothing goes to
// chat, email or phones. Checks every 30 minutes from Sunday 4 PM to Tuesday noon ET, only while something is undecided.
var NEWS_FROM = { 2026: 17 }, NEWS_GAME_H = 4.25; // 2026 Weeks 15–16 were told before this existed
var NEWS_SERIES = { U: [[9, 10, "relegation"], [7, 8, "place7"], [11, 12, "place11"]], L: [[3, 4, "promotion"], [1, 2, "lower"]] };
DAILY.newsView = function () { var cut = Date.now() - 14 * 864e5; return (dGet_("news") || []).filter(function (n) { return new Date(n.at).getTime() > cut; }).slice(0, 20); };
// The games of week wk that settle something: [{ key, k, tier, wk, a, b (team ids), sa, sb (series wins before this week) }].
DAILY.newsPlan = function (tier, wk, B) {
  var by = {}, out = []; B.S.forEach(function (s) { by[s.seed] = s; });
  (NEWS_SERIES[tier] || []).forEach(function (x) { var a = by[x[0]], b = by[x[1]]; if (!a || !b) return; var n = {}; n[a.id] = 0; n[b.id] = 0;
    for (var w = 15; w < wk; w++) { var r = poWinner_(B.L, w, a.id, b.id); if (r && !r.tie) n[r.w]++; }
    if (n[a.id] > 1 || n[b.id] > 1 || (!n[a.id] && !n[b.id])) return; // already over, or nobody can end it this week
    out.push({ key: SEASON + ":" + wk + ":" + x[2], k: x[2], tier: tier, wk: wk, a: a.id, b: b.id, sa: n[a.id], sb: n[b.id] }); });
  var week = (B.P.weeks || []).filter(function (w) { return w.wk === wk; })[0];
  ((week && week.games) || []).forEach(function (g) { if (g.kind !== "playoff" || g.a == null || g.b == null) return;
    var k = /Championship/.test(g.label) ? "final" : /3rd place/.test(g.label) ? "third" : /^Semifinal/.test(g.label) ? "semi" : "wc";
    out.push({ key: SEASON + ":" + wk + ":" + k + ":" + Math.min(g.a, g.b), k: k, tier: tier, wk: wk, a: g.a, b: g.b, sa: null, sb: null }); });
  return out;
};
// Who has won it, if it's safe to say from the live scoreboard. x, y = the two sides of live_()'s game. Returns "x", "y" or null.
DAILY.newsCall = function (x, y, now) {
  // (most starters must show a kickoff: when ESPN's NFL schedule can't be read, everyone looks like a bye)
  var st = function (s) { return (s.players || []).filter(function (p) { return p.slot !== "BE" && p.slot !== "IR"; }); };
  var done = function (s) { var L = st(s); return L.filter(function (p) { return p.kick; }).length * 2 > L.length && L.every(function (p) { return p.opp === "BYE" || !p.opp || (p.kick && now - p.kick > NEWS_GAME_H * 36e5); }); };
  var gap = x.pts - y.pts, win = gap > 0 ? x : y, lose = gap > 0 ? y : x, m = Math.abs(gap);
  if (!(m >= 3) || !done(lose) || (!done(win) && m < 10)) return null;
  return win === x ? "x" : "y";
};
DAILY.news = function (now, force) {
  if (REEL_MODE !== "live" || season_() === "off") return 0; now = now || Date.now();
  var d = new Date(now), day = Utilities.formatDate(d, "America/New_York", "EEE"), h = etHour_(d);
  if (!force && (!((day === "Sun" && h >= 16) || day === "Mon" || (day === "Tue" && h < 12)) || Math.floor(now / 9e5) % 2)) return 0;
  var T = (dGet_("snapshot") || {}).tiers || {}, cur = Math.max((T.U || {}).week || 0, (T.L || {}).week || 0); if (cur < 15) return 0;
  var news = dGet_("news") || [], have = {}, plans = dGet_("newsplan") || {}, n = 0, from = NEWS_FROM[SEASON] || 15; news.forEach(function (x) { have[x.key] = 1; });
  ["U", "L"].forEach(function (tier) {
    for (var wk = Math.max(from, 15, cur - 1); wk <= Math.min(17, cur); wk++) {
      var pk = SEASON + ":" + tier + ":" + wk, B = null;
      if (!plans[pk]) { B = poBuild_(tier); plans[pk] = DAILY.newsPlan(tier, wk, B); dPut_("newsplan", plans); } // kept: seeds can't move under a game that's being played
      var open = plans[pk].filter(function (g) { return !have[g.key]; }); if (!open.length) continue;
      B = B || poBuild_(tier); var live = null, tm = {}, dbl = {}; B.L.teams.forEach(function (t) { tm[t.id] = t; });
      dpbPublic_().forEach(function (p) { if (Number(p.week) === wk) dbl[norm_(p.owner)] = 1; });
      open.forEach(function (g) {
        var r = poWinner_(B.L, wk, g.a, g.b), eg = poGame_(B.L, wk, g.a, g.b), w = null, pts = null, early = false;
        if (r && r.tie) return; // the tiebreak is the commish's call: the edition tells it
        if (r) { w = r.w; pts = { }; pts[eg.home.t] = eg.home.pts; pts[eg.away.t] = eg.away.pts; }
        else if (wk === cur && eg && !dbl[norm_(tm[g.a].owner)] && !dbl[norm_(tm[g.b].owner)]) {
          live = live || live_(tier, 0); if (!live || !live.ok || Number(live.week) !== wk) return;
          var nm = function (id) { return norm_(tm[id].team); }, m = live.games.filter(function (x) { return x.home && x.away && ((norm_(x.home.team) === nm(g.a) && norm_(x.away.team) === nm(g.b)) || (norm_(x.home.team) === nm(g.b) && norm_(x.away.team) === nm(g.a))); })[0]; if (!m) return;
          var c = DAILY.newsCall(m.home, m.away, now); if (!c) return; var ws = c === "x" ? m.home : m.away; w = norm_(ws.team) === nm(g.a) ? g.a : g.b; early = true;
          pts = {}; pts[w] = ws.pts; pts[w === g.a ? g.b : g.a] = (c === "x" ? m.away : m.home).pts; }
        if (w == null) return; var l = w === g.a ? g.b : g.a, sw = null, sl = null;
        if (g.sa != null) { sw = (w === g.a ? g.sa : g.sb) + 1; sl = w === g.a ? g.sb : g.sa; if (sw < 2) { if (!early) { have[g.key] = 1; } return; } } // evens the series: nothing settled
        var who = function (id) { return { team: tm[id].team, owner: tm[id].owner }; };
        news.unshift({ key: g.key, k: g.k, tier: tier, wk: wk, at: new Date(now).toISOString(), live: early, w: who(w), l: who(l), ws: pts[w], ls: pts[l], sw: sw, sl: sl }); have[g.key] = 1; n++; }); }
  });
  if (n) { dPut_("news", news.slice(0, 40)); deskPost_("robot", "🚨 Breaking news on Home: " + news.slice(0, n).map(function (x) { return x.w.team + " beat " + x.l.team + (x.sw ? " " + x.sw + "-" + x.sl : ""); }).join(" · "), "", "OK"); }
  return n;
};

DAILY.get = function (k) { return dGet_(k); }; DAILY.put = function (k, v) { dPut_(k, v); }; // the Daily tab, for the core and parts (⭐ elite5_hist)
