/**
 * MAFFL HQ — backend part mod_sched.js (🗓️ Schedule from the Commish desk; commish 12/2: "I don't want to do administration of
 * ESPN anymore"). Ported from SPL HQ's mod_sched (proven there 11/29 on its test league), MAFFL-shaped: three leagues (the throwaway
 * test league, Upper, Lower), owners matched by ESPN team name (same rule as rosters_), log rows on Events (append-only).
 * Evaluated by logic.js (parts_) inside the core's own scope. Pushing it = deploying it. Bump VERSION in logic.js with any change.
 *
 * Week editor: swap teams between games (ESPN's own "Edit H2H Schedule → switch teams") or flip home/away. One LM `POST …/schedule`
 * with every changed game (the endpoint proven 11/25 for the 👻 Ghost score: same rows, new team ids, each team keeps its own score
 * adjustment), then ESPN is read back and compared game by game.
 * Guards: SCHED_WRITE says which leagues may be written (test league only until a real write is proven and the commish says go);
 * a week with a final game is locked; the week in progress needs an explicit "live" OK; the save carries the week as the phone saw it
 * and is refused if ESPN changed since; one save per league-week per minute (set before the write); no retries (a 400/409 = refused,
 * nothing changed, so the second body shape below is not a retry of a write that landed).
 */
var SCHED_WRITE = { test: true, U: true, L: true }; // Upper/Lower on 12/5 after the commish swapped test-league Week 14 from the desk // real leagues: flip after the test league proves playoff-week edits (APP_DESIGN §10h)
var SCHED_SHAPES = ["min", "full"]; // min: {id, home, away} · full: + matchupPeriodId + playoffTierType

// One ESPN write at a time per thing (a league-week, a team, a league's budgets): a second tap within GUARD_S seconds gets
// { wait: n } and the app re-sends it by itself after n seconds (commish 12/5: no "give it a minute" messages to catch).
// The real protection against doing a change twice is the "ESPN changed since you opened it" check each write makes.
var GUARD_S = 8;
function espnGuard_(key) {
  var c = CacheService.getScriptCache(), until = Number(c.get("eg:" + key) || 0), now = Date.now();
  if (until > now) { var n = Math.max(1, Math.ceil((until - now) / 1000)); return { ok: false, wait: n, error: "ESPN is still finishing the last change. Sending this one in " + n + "s." }; }
  c.put("eg:" + key, String(now + GUARD_S * 1000), GUARD_S + 2); return null;
}
function schedLid_(k) { return k === "test" ? TEST_LEAGUE : k === "U" ? LEAGUES.U : k === "L" ? LEAGUES.L : null; }
function schedGames_(d) {
  return (d.schedule || []).map(function (g) {
    var side = function (x) { return x && x.teamId != null ? { t: Number(x.teamId), pts: Number(x.totalPoints) || 0, adj: Number(x.adjustment) || 0, why: String(x.adjustmentReason || "") } : null; };
    return { id: Number(g.id), wk: Number(g.matchupPeriodId), tier: String(g.playoffTierType || "NONE"), home: side(g.home), away: side(g.away),
      final: !!g.winner && g.winner !== "UNDECIDED", win: String(g.winner || "") };
  }).filter(function (g) { return g.wk > 0 && (g.home || g.away); });
}
function schedLoad_(k) {
  var lid = schedLid_(k); if (!lid) throw new Error("Pick a league");
  var d = espn_(lid, "view=mMatchupScore&view=mTeam&view=mSettings&view=mStatus"), ss = (d.settings || {}).scheduleSettings || {}, byTeam = {};
  owners_().forEach(function (o) { if (o.team) byTeam[norm_(o.team)] = o.owner; });
  var teams = (d.teams || []).slice().sort(function (a, b) { return a.id - b.id; }).map(function (t) {
    var name = t.name || ((t.location || "") + " " + (t.nickname || "")).trim(); return { id: t.id, team: name, abbrev: t.abbrev || "", owner: k === "test" ? "" : (byTeam[norm_(name)] || ""), seed: t.playoffSeed || 0, div: t.divisionId, ghost: /ghost/i.test(name),
      faab: { spent: Number((t.transactionCounter || {}).acquisitionBudgetSpent) || 0 } }; });
  return { k: k, lid: lid, d: d, games: schedGames_(d), teams: teams, cur: Number((d.status || {}).currentMatchupPeriod) || 1,
    reg: Number(ss.matchupPeriodCount) || 14, poTeams: Number(ss.playoffTeamCount) || 0, divNames: (ss.divisions || []).reduce(function (m, x) { m[x.id] = x.name; return m; }, {}),
    budget: Number((((d.settings || {}).acquisitionSettings) || {}).acquisitionBudget) || 0 };
}
// A week's state: locked (has a final game or is behind the current week), live (in progress), open.
function schedWeekState_(L, wk) {
  var gs = L.games.filter(function (g) { return g.wk === wk; });
  if (gs.some(function (g) { return g.final; }) || wk < L.cur) return "locked";
  return wk === L.cur ? "live" : "open";
}
function schedKey_(g) { return g.id + ":" + (g.home ? g.home.t : "-") + ":" + (g.away ? g.away.t : "-"); }
// One LM write for the changed games. Refused (400/409) = nothing changed on ESPN, so the next shape is not a retry of a write that
// landed; anything else stops. The shape that works is remembered (ESPN_SCHED_SHAPE).
function schedPush_(lid, rows) {
  var body = function (shape) { return rows.map(function (r) { var o = { id: r.id }; if (r.home) o.home = r.home; if (r.away) o.away = r.away;
    if (shape === "full") { o.matchupPeriodId = r._wk; o.playoffTierType = r._tier; } return o; }); };
  var known = prop_("ESPN_SCHED_SHAPE"), order = (known ? [known] : []).concat(SCHED_SHAPES.filter(function (x) { return x !== known; })), w = null, used = "";
  for (var i = 0; i < order.length; i++) {
    used = order[i]; w = espnW_(lid, "/schedule", { sched: true, rows: body(used) });
    if (w.code === 200 || !(w.code === 400 || w.code === 409)) break;
  }
  return { w: w, used: used };
}
function schedLog_(k) {
  try { return rows_("Events").filter(function (r) { return r.type === "schedsave" && String(r.ref).split(" ")[0] === k; }).slice(-15).reverse().map(function (r) {
    var m = {}; try { m = JSON.parse(String(r.meta || "{}")); } catch (e) {}
    return { ts: r.ts || r.timestamp, by: String(r.owner || ""), week: Number(r.week) || 0, res: String(r.value || ""), before: m.b || "", after: m.a || "", msg: m.m || "", note: m.n || "" }; }); } catch (e) { return []; }
}

// deskact op "sched" {league} → that league's schedule (every week), the editable state of each week, the last saves.
function sched_(me, b) {
  var k = String(b.league || "test"), L = schedLoad_(k), weeks = {};
  L.games.forEach(function (g) { weeks[g.wk] = 1; });
  return { ok: true, league: k, lid: L.lid, name: (L.d.settings || {}).name || "", write: !!SCHED_WRITE[k], cur: L.cur, reg: L.reg, poTeams: L.poTeams, teams: L.teams,
    weeks: Object.keys(weeks).map(Number).sort(function (a, b) { return a - b; }).map(function (w) { return { wk: w, state: schedWeekState_(L, w) }; }),
    games: L.games.map(function (g) { return { id: g.id, wk: g.wk, tier: g.tier, home: g.home ? g.home.t : null, away: g.away ? g.away.t : null, hp: g.home ? g.home.pts : 0, ap: g.away ? g.away.pts : 0, final: g.final }; }),
    log: schedLog_(k) };
}

// deskact op "schedsave" {league, week, games:[{id, home, away}], base:["id:home:away", …], live:true?, note}
function schedSave_(me, b) {
  var k = String(b.league || ""), wk = Number(b.week), want = Array.isArray(b.games) ? b.games : [], note = String(b.note || "").slice(0, 200).trim();
  if (!schedLid_(k)) return { ok: false, error: "Pick a league first." };
  if (!(wk >= 1 && wk <= 18)) return { ok: false, error: "Pick a week first." };
  if (!SCHED_WRITE[k]) return { ok: false, error: (k === "U" ? "Upper" : "Lower") + " schedule writes are off until the test league proves them. Set it on ESPN by hand for now: LM Tools → Edit Schedule." };
  var L = schedLoad_(k), now = L.games.filter(function (g) { return g.wk === wk; }), st = schedWeekState_(L, wk);
  if (!now.length) return { ok: false, error: "ESPN has no Week " + wk + " games yet (playoff weeks appear once ESPN seeds them)." };
  if (st === "locked") return { ok: false, error: "Week " + wk + " is in the books: a final game can't be moved." };
  if (st === "live" && b.live !== true) return { ok: false, live: true, error: "Week " + wk + " is being played right now. Saving moves live scores with the teams." };
  var base = (Array.isArray(b.base) ? b.base : []).map(String).sort().join("|");
  if (base !== now.map(schedKey_).sort().join("|")) return { ok: false, stale: true, error: "ESPN's Week " + wk + " changed since you opened it. Refresh and try again." };
  // The new week: same games, same teams, each team once, nobody plays himself.
  var byId = {}; now.forEach(function (g) { byId[g.id] = g; });
  var seen = {}, rows = [], next = [], bad = "";
  if (want.length !== now.length) bad = "Week " + wk + " has " + now.length + " games on ESPN.";
  want.forEach(function (x) {
    var g = byId[Number(x && x.id)], h = x && x.home != null ? Number(x.home) : null, a = x && x.away != null ? Number(x.away) : null;
    if (bad) return; if (!g) { bad = "A game isn't on ESPN's Week " + wk + "."; return; }
    if (h == null && a == null) { bad = "A game has no teams."; return; }
    if (h != null && h === a) { bad = "A team can't play itself."; return; }
    [h, a].forEach(function (t) { if (t != null) { if (seen[t]) bad = "A team is in two games."; seen[t] = 1; } });
    next.push({ id: g.id, home: h, away: a });
  });
  var was = {}; now.forEach(function (g) { [g.home, g.away].forEach(function (s) { if (s) was[s.t] = s; }); });
  if (!bad && Object.keys(seen).sort().join() !== Object.keys(was).sort().join()) bad = "Every team that plays Week " + wk + " has to stay in it, once.";
  if (bad) return { ok: false, error: bad };
  var side = function (t) { var s = was[t]; return t == null ? undefined : { teamId: t, adjustment: s ? s.adj : 0, adjustmentReason: s ? s.why : "" }; };
  next.forEach(function (x) { var g = byId[x.id]; if ((g.home ? g.home.t : null) === x.home && (g.away ? g.away.t : null) === x.away) return;
    var r = { id: x.id }; if (x.home != null) r.home = side(x.home); if (x.away != null) r.away = side(x.away); r._wk = wk; r._tier = g.tier; rows.push(r); });
  if (!rows.length) return { ok: true, same: true, msg: "No changes to save." };
  var gd = espnGuard_("sched:" + k + ":" + wk); if (gd) return gd; // before the write
  var nm = function (t) { var x = L.teams.filter(function (y) { return y.id === t; })[0]; return x ? (x.owner || x.team) : "Team " + t; };
  var pairs = function (gs) { return gs.map(function (g) { var h = g.home && g.home.t != null ? g.home.t : g.home, a = g.away && g.away.t != null ? g.away.t : g.away; return h != null && a != null ? nm(a) + " @ " + nm(h) : nm(h != null ? h : a) + " (bye)"; }).join(" · "); };
  var P = schedPush_(L.lid, rows), w = P.w, used = P.used;
  // Read back: ESPN's Week N now has to be exactly the new week.
  var back = [], match = false; try { back = schedGames_(espn_(L.lid, "view=mMatchupScore")).filter(function (g) { return g.wk === wk; });
    var got = {}; back.forEach(function (g) { got[g.id] = [g.home ? g.home.t : null, g.away ? g.away.t : null].join(); });
    match = next.every(function (x) { return got[x.id] === [x.home, x.away].join(); }); } catch (e) {}
  if (w.code === 200 && match) setProp_("ESPN_SCHED_SHAPE", used);
  var res = w.code === 200 && match ? "done" : w.code === 200 ? "mismatch" : "refused", lg = k === "test" ? "Test league" : k === "U" ? "Upper" : "Lower";
  var before = pairs(now), after = pairs(next.map(function (x) { return { home: x.home, away: x.away }; })), po = now.some(function (g) { return g.tier !== "NONE"; });
  var msg = w.code === 200 ? (match ? "read back ✓ (" + used + (po ? ", playoff week" : "") + ")" : "ESPN said OK but shows something else") : "ESPN said " + w.code + ": " + String(w.text || "").slice(0, 120);
  log_(me.owner, "schedsave", k + " wk" + wk, res, wk, JSON.stringify({ b: before, a: after, m: msg, n: note }).slice(0, 1500));
  deskPost_(res === "done" ? "note" : "alert", "🗓️ " + lg + " Week " + wk + (po ? " (playoff week)" : "") + (res === "done" ? " set on ESPN ✓: " + after : res === "mismatch" ? ": ESPN took the change but reads back different. Check LM Tools → Edit Schedule." : ": ESPN refused the change (" + w.code + "). Nothing changed.") + (note ? " · " + note : ""), "", "SCHED");
  if (res === "done") return { ok: true, week: wk, after: after, used: used, games: back.map(function (g) { return { id: g.id, home: g.home ? g.home.t : null, away: g.away ? g.away.t : null }; }) };
  return { ok: false, espn: res, error: res === "mismatch" ? "ESPN took it but Week " + wk + " reads back different. Check ESPN (LM Tools → Edit Schedule) and fix it there." :
    "ESPN refused the change (" + w.code + "). Nothing changed on ESPN. Set it there by hand: LM Tools → Edit Schedule → Week " + wk + "." };
}

// ================================================================ 🏁 Postseason plan (commish 12/2: "you tell me exactly what needs to
// change, I hit the button"). The app works out MAFFL's seeds from ESPN's regular-season results (rules.html: Upper = division winners
// seeds 1–4, then two Wild Cards; General tiebreak = record, credit balance, points for; Division tiebreak = record, credit balance,
// division record, points for; Relegation Insurance = a non-playoff insured team takes #7, others shift down; several insured
// teams below the line go in the order they bought it, Rulebook v2.3) and builds Weeks 15–17:
//   Upper  Wk15: #3 v #6 and #4 v #5 (Wild Card; #1, #2 bye) · Wk16: #1 v W(4/5), #2 v W(3/6) (Semis) · Wk17: Championship + 3rd place
//          3-game series Wks 15–17 (first to 2): #7 v #8 (Consolation), #9 v #10 (Relegation Showdown), #11 v #12 (Consolation)
//   Lower  3-game series Wks 15–17: #1 v #2 (Promotion Consolation), #3 v #4 (Promotion Showdown)
// Then it compares each week with what ESPN shows and, when they differ, lists the exact changes for one tap (planwrite).
// Before Week 14 is final it's a projection ("if the season ended today"). Higher seed is home.
var INSURED = []; // owners with 2026 Relegation Insurance, if the Credit_Log doesn't show it (canonical names). None recorded as of 12/2.
var PO_WEEKS = [15, 16, 17];

function poInsured_() { // in purchase order (Credit_Log rows are kept in the order spends come in), INSURED after
  var out = INSURED.slice();
  try { var c = CacheService.getScriptCache(), hit = c.get("po_ins"); if (hit) return JSON.parse(hit).concat(out);
    var res = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/main/data/Credit_Log.csv?t=" + Date.now(), { muteHttpExceptions: true }), list = [];
    if (res.getResponseCode() === 200) { var rows = Utilities.parseCsv(res.getContentText()), h = rows[0] || [], iS = h.indexOf("Season"), iO = h.indexOf("Owner"), iT = h.indexOf("Credit Type"), iN = h.indexOf("Notes"), iY = h.indexOf("Approved?");
      rows.slice(1).forEach(function (r) { if (String(r[iS]) === String(SEASON) && String(r[iY] || "").trim() === "Y" && /insurance/i.test(String(r[iT] || "") + " " + String(r[iN] || ""))) list.push(String(r[iO]).replace(/\s+/g, " ").trim()); }); }
    c.put("po_ins", JSON.stringify(list), 600); return list.concat(out); } catch (e) { return out; }
}
// Regular-season table from ESPN's own games (final weeks only).
function poTable_(L) {
  var off = null; try { off = officialCredits_(); } catch (e) {}
  var ins = {}; poInsured_().forEach(function (o, i) { if (!ins[norm_(o)]) ins[norm_(o)] = i + 1; }); // 1 = bought first
  var T = {}; L.teams.forEach(function (t) { if (!t.ghost) T[t.id] = { id: t.id, owner: t.owner, team: t.team, div: t.div, w: 0, l: 0, t: 0, pf: 0, dw: 0, dl: 0, dt: 0,
    cr: off && t.owner ? (off.bal[norm_(t.owner)] || 0) : 0, ins: (t.owner && ins[norm_(t.owner)]) || false }; });
  var divOf = {}; L.teams.forEach(function (t) { divOf[t.id] = t.div; });
  var last = 0;
  L.games.forEach(function (g) {
    if (g.tier !== "NONE" || !g.final || g.wk > L.reg || !g.home || !g.away) return; last = Math.max(last, g.wk);
    var same = divOf[g.home.t] === divOf[g.away.t];
    [[g.home, g.away, "HOME"], [g.away, g.home, "AWAY"]].forEach(function (x) { var r = T[x[0].t]; if (!r) return; r.pf += x[0].pts;
      var res = g.win === "TIE" ? "t" : g.win === x[2] ? "w" : "l"; r[res]++; if (same) r["d" + res]++; });
  });
  var rows = Object.keys(T).map(function (k) { var r = T[k], n = r.w + r.l + r.t, dn = r.dw + r.dl + r.dt; r.pct = n ? (r.w + r.t / 2) / n : 0; r.dpct = dn ? (r.dw + r.dt / 2) / dn : 0; r.pf = Math.round(r.pf * 100) / 100; return r; });
  return { rows: rows, last: last };
}
function poGen_(a, b) { return (b.pct - a.pct) || (b.cr - a.cr) || (b.pf - a.pf); }
function poDiv_(a, b) { return (b.pct - a.pct) || (b.cr - a.cr) || (b.dpct - a.dpct) || (b.pf - a.pf); }
// Insured teams below the playoff line: earliest purchase first (ins = 1, 2, 3; true = order unknown, keeps standings order).
function poByBuy_(list) { return list.map(function (r, i) { return [typeof r.ins === "number" ? r.ins : 1e9, i, r]; })
  .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
function poSeeds_(tier, rows, divNames) {
  var why = {}, seeds;
  if (tier === "U") {
    var divs = {}; rows.forEach(function (r) { (divs[r.div] = divs[r.div] || []).push(r); });
    var winners = Object.keys(divs).map(function (d) { var w = divs[d].slice().sort(poDiv_)[0]; why[w.id] = "Division " + String(divNames[d] || d).replace(/^Division\s+/i, "") + " winner"; return w; }).sort(poGen_);
    var rest = rows.filter(function (r) { return winners.indexOf(r) < 0; }).sort(poGen_), wc = rest.slice(0, 2); wc.forEach(function (r) { why[r.id] = "Wild Card"; });
    var others = rest.slice(2), insd = others.filter(function (r) { return r.ins; }), non = others.filter(function (r) { return !r.ins; });
    insd = poByBuy_(insd); insd.forEach(function (r) { why[r.id] = "Relegation Insurance"; });
    seeds = winners.concat(wc, insd, non);
  } else seeds = rows.slice().sort(poGen_);
  return seeds.map(function (r, i) { return { seed: i + 1, id: r.id, owner: r.owner, team: r.team, w: r.w, l: r.l, t: r.t, pf: r.pf, cr: r.cr, why: why[r.id] || "" }; });
}
// ESPN's game between two teams in a week (either way round), or null.
function poGame_(L, wk, a, b) { return L.games.filter(function (g) { return g.wk === wk && g.home && g.away && ((g.home.t === a && g.away.t === b) || (g.home.t === b && g.away.t === a)); })[0] || null; }
function poWinner_(L, wk, a, b) { var g = poGame_(L, wk, a, b); if (!g || !g.final) return null; if (g.win === "TIE") return { tie: true };
  var w = g.win === "HOME" ? g.home.t : g.away.t; return { w: w, l: w === a ? b : a }; }
// The plan: every week's games with labels; a game whose teams aren't known yet has a/b null and a "who" text.
function poPlan_(tier, L, S) {
  var by = {}; S.forEach(function (s) { by[s.seed] = s; }); var id = function (n) { return by[n] ? by[n].id : null; };
  var weeks = {}; PO_WEEKS.forEach(function (w) { weeks[w] = []; });
  var series = tier === "U" ? [[7, 8, "Consolation series"], [9, 10, "Relegation Showdown"], [11, 12, "Consolation series"]] : [[1, 2, "Promotion Consolation"], [3, 4, "Promotion Showdown"]];
  var out = { series: [] };
  series.forEach(function (x) { var a = id(x[0]), b = id(x[1]); if (a == null || b == null) return; var wins = {}; wins[a] = 0; wins[b] = 0; var done = null;
    PO_WEEKS.forEach(function (w, i) { var lbl = x[2] + " · Game " + (i + 1) + " of 3" + (done ? " (series decided)" : "");
      weeks[w].push({ a: b, b: a, home: a, label: lbl, kind: "series" });
      var r = poWinner_(L, w, a, b); if (r && !r.tie) { wins[r.w]++; if (!done && wins[r.w] >= 2) done = r.w; } });
    out.series.push({ label: x[2], hi: x[0], lo: x[1], a: a, b: b, wins: [wins[a], wins[b]], winner: done }); });
  if (tier === "U") {
    var qf = [[4, 5, 1], [3, 6, 2]], semis = [];
    qf.forEach(function (q) { var a = id(q[0]), b = id(q[1]); weeks[15].push({ a: b, b: a, home: a, label: "Wild Card · #" + q[0] + " v #" + q[1], kind: "playoff" });
      var r = poWinner_(L, 15, a, b), top = id(q[2]), opp = r && !r.tie ? r.w : null;
      weeks[16].push({ a: opp, b: top, home: top, label: "Semifinal · #" + q[2] + " v winner of #" + q[0] + "/#" + q[1], kind: "playoff", who: opp ? "" : (r && r.tie ? "Wild Card tie: decide by the playoff tiebreak" : "Winner of #" + q[0] + " v #" + q[1]) });
      semis.push({ top: top, opp: opp }); });
    var res = semis.map(function (sm) { return sm.opp ? poWinner_(L, 16, sm.top, sm.opp) : null; });
    var seedOf = {}; S.forEach(function (s) { seedOf[s.id] = s.seed; });
    var ord = function (x, y) { return x == null || y == null ? [x, y] : seedOf[x] < seedOf[y] ? [x, y] : [y, x]; };
    var W = res.map(function (r) { return r && !r.tie ? r.w : null; }), Lz = res.map(function (r) { return r && !r.tie ? r.l : null; });
    var f = ord(W[0], W[1]), t3 = ord(Lz[0], Lz[1]);
    weeks[17].push({ a: f[1], b: f[0], home: f[0], label: "🏆 MAFFL Championship", kind: "playoff", who: W[0] != null && W[1] != null ? "" : "Semifinal winners" });
    weeks[17].push({ a: t3[1], b: t3[0], home: t3[0], label: "3rd place game", kind: "playoff", who: Lz[0] != null && Lz[1] != null ? "" : "Semifinal losers" });
  }
  out.weeks = PO_WEEKS.map(function (w) { return { wk: w, games: weeks[w].filter(function (g) { return g.kind === "playoff"; }).concat(weeks[w].filter(function (g) { return g.kind !== "playoff"; })) }; }); // bracket first
  return out;
}
// Compare one planned week with ESPN's: what's already right, and the rows to send if not. Every planned game goes into one of ESPN's
// game slots for that week (a slot that already holds the pair keeps it); slots left over get the other teams ESPN has that week
// (ESPN needs every slot filled; those are no-stakes games). Returns { state, rows, slots } — state: none (ESPN has no games yet),
// wait (a team isn't known yet), ok (ESPN matches), change, short (ESPN made fewer games than MAFFL needs).
function poDiff_(L, wk, games) {
  var espn = L.games.filter(function (g) { return g.wk === wk; });
  if (!espn.length) return { state: "none" };
  if (games.some(function (g) { return g.a == null || g.b == null; })) return { state: "wait" };
  var have = function (g) { return !!poGame_(L, wk, g.a, g.b); };
  if (games.every(have)) return { state: "ok" };
  if (espn.some(function (g) { return g.final || (g.home && g.home.pts > 0) || (g.away && g.away.pts > 0); })) return { state: "locked" }; // started or done: hands off
  if (espn.length < games.length) return { state: "short", espn: espn.length, need: games.length };
  // 12/15 (commish): ESPN's playoff weeks hold one-team slots (byes). A planned game goes only into a two-team slot (one that holds one
  // of its teams first, then a slot of the same kind: bracket for playoff games); a slot none of whose teams MAFFL needs stays as ESPN
  // has it (a bye stays a bye); the teams moved out fill what's left, one per one-team slot, two per two-team slot.
  var slots = espn.slice().sort(function (x, y) { return x.id - y.id; }), used = {}, put = {}, plan = [], bad = "";
  var two = function (x) { return !!(x.home && x.away); }, tms = function (x) { return [x.home, x.away].filter(Boolean).map(function (sd) { return sd.t; }); };
  var bracket = function (x) { return /WINNER/.test(x.tier); };
  games.forEach(function (g) { var e = poGame_(L, wk, g.a, g.b); if (e && !put[e.id]) { put[e.id] = { home: e.home.t, away: e.away.t, label: g.label }; used[g.a] = used[g.b] = 1; } });
  games.forEach(function (g) { if (used[g.a]) return;
    var free = slots.filter(function (x) { return !put[x.id] && two(x); }), rank = function (x) { var t = tms(x); return (t.indexOf(g.a) >= 0 || t.indexOf(g.b) >= 0 ? 2 : 0) + (bracket(x) === (g.kind === "playoff") ? 1 : 0); };
    var s = free.slice().sort(function (x, y) { return rank(y) - rank(x) || x.id - y.id; })[0];
    if (!s) { bad = bad || "ESPN has fewer two-team Week " + wk + " games than MAFFL needs."; return; }
    put[s.id] = { home: g.home, away: g.home === g.a ? g.b : g.a, label: g.label }; used[g.a] = used[g.b] = 1; });
  slots.forEach(function (x) { if (put[x.id] || tms(x).some(function (t) { return used[t]; })) return; // untouched: leave it as ESPN has it
    put[x.id] = { home: x.home ? x.home.t : null, away: x.away ? x.away.t : null, label: two(x) ? "No-stakes game (ESPN needs every slot filled)" : "Bye" }; tms(x).forEach(function (t) { used[t] = 1; }); });
  var spare = []; slots.forEach(function (x) { tms(x).forEach(function (t) { if (!used[t]) { spare.push(t); used[t] = 1; } }); });
  slots.forEach(function (x) { if (put[x.id] || bad) return;
    if (!two(x)) { var t = spare.shift(); if (t == null) { bad = "ESPN has more Week " + wk + " games than teams left to fill them."; return; } put[x.id] = { home: t, away: null, label: "Bye" }; return; }
    var h = spare.shift(), a = spare.shift(); if (h == null || a == null) { bad = "ESPN has more Week " + wk + " games than teams left to fill them."; return; } put[x.id] = { home: h, away: a, label: "No-stakes game (ESPN needs every slot filled)" }; });
  if (!bad && spare.length) bad = "Week " + wk + " would leave a team with no ESPN slot.";
  if (bad) return { state: "short", why: bad };
  var was = {}; espn.forEach(function (g) { [g.home, g.away].forEach(function (sd) { if (sd) was[sd.t] = sd; }); });
  var side = function (t) { var s = was[t]; return { teamId: t, adjustment: s ? s.adj : 0, adjustmentReason: s ? s.why : "" }; };
  var rows = [];
  slots.forEach(function (x) { var p = put[x.id]; plan.push({ id: x.id, home: p.home, away: p.away, label: p.label, was: [x.away ? x.away.t : null, x.home ? x.home.t : null] });
    if ((x.home ? x.home.t : null) === p.home && (x.away ? x.away.t : null) === p.away) return;
    rows.push({ id: x.id, home: side(p.home), away: p.away == null ? null : side(p.away), _wk: wk, _tier: x.tier }); });
  return { state: "change", rows: rows, slots: plan, base: espn.map(schedKey_).sort().join("|") };
}
// deskact op "plan" {tier} → seeds + the three weeks + what ESPN needs (read-only).
function poBuild_(tier) {
  var L = schedLoad_(tier), tb = poTable_(L), S = poSeeds_(tier, tb.rows, L.divNames), P = poPlan_(tier, L, S);
  return { L: L, tb: tb, S: S, P: P };
}
function plan_(me, b) {
  var tier = b.tier === "L" ? "L" : "U", X = poBuild_(tier), L = X.L;
  var nm = function (t) { var x = L.teams.filter(function (y) { return y.id === t; })[0]; return x ? (x.owner || x.team) : null; };
  return { ok: true, tier: tier, cur: L.cur, reg: L.reg, last: X.tb.last, final: X.tb.last >= L.reg, write: !!SCHED_WRITE[tier], insured: poInsured_(),
    seeds: X.S, series: X.P.series.map(function (s) { return { label: s.label, hi: s.hi, lo: s.lo, a: nm(s.a), b: nm(s.b), wins: s.wins, winner: s.winner ? nm(s.winner) : "" }; }),
    weeks: X.P.weeks.map(function (w) { var d = poDiff_(L, w.wk, w.games);
      return { wk: w.wk, state: d.state, espn: d.espn || 0, need: d.need || 0, why: d.why || "", base: d.base || "", changes: (d.rows || []).length,
        games: w.games.map(function (g) { return { away: nm(g.home === g.a ? g.b : g.a), home: nm(g.home), label: g.label, who: g.who || "" }; }),
        slots: (d.slots || []).map(function (x) { return { id: x.id, away: nm(x.away), home: nm(x.home), label: x.label, was: [nm(x.was[0]), nm(x.was[1])] }; }) }; }) };
}
// deskact op "planwrite" {tier, week, base} → recomputes the plan on the server, checks ESPN hasn't changed, sends the rows, reads back.
function planWrite_(me, b) {
  var tier = b.tier === "L" ? "L" : "U", wk = Number(b.week), lg = tier === "U" ? "Upper" : "Lower";
  if (PO_WEEKS.indexOf(wk) < 0) return { ok: false, error: "Pick Week 15, 16 or 17." };
  if (!SCHED_WRITE[tier]) return { ok: false, error: lg + " ESPN writes are off until we've proven one. Set it on ESPN by hand: LM Tools → Edit Schedule → Week " + wk + "." };
  var X = poBuild_(tier), L = X.L, w = X.P.weeks.filter(function (x) { return x.wk === wk; })[0], d = poDiff_(L, wk, w.games);
  if (d.state === "ok") return { ok: true, same: true, msg: "ESPN already has Week " + wk + " right." };
  if (d.state !== "change") return { ok: false, error: { none: "ESPN hasn't created Week " + wk + " yet.", wait: "Week " + wk + " depends on games that aren't final yet.", locked: "Week " + wk + " has started on ESPN.", short: d.why || ("ESPN made " + d.espn + " Week " + wk + " games; MAFFL needs " + d.need + ". Set it by hand for now.") }[d.state] };
  if (String(b.base || "") !== d.base) return { ok: false, stale: true, error: "ESPN's Week " + wk + " changed since you opened it. Refresh and look again." };
  var gd = espnGuard_("sched:" + tier + ":" + wk); if (gd) return gd;
  var P = schedPush_(L.lid, d.rows), wr = P.w;
  var back = [], match = false; try { var L2 = { games: schedGames_(espn_(L.lid, "view=mMatchupScore")) }; match = w.games.every(function (g) { return !!poGame_(L2, wk, g.a, g.b); }); } catch (e) {}
  if (wr.code === 200 && match) setProp_("ESPN_SCHED_SHAPE", P.used);
  var res = wr.code === 200 && match ? "done" : wr.code === 200 ? "mismatch" : "refused";
  var nm = function (t) { var x = L.teams.filter(function (y) { return y.id === t; })[0]; return x ? (x.owner || x.team) : "Team " + t; };
  var after = w.games.map(function (g) { return nm(g.home === g.a ? g.b : g.a) + " @ " + nm(g.home); }).join(" · ");
  var msg = wr.code === 200 ? (match ? "read back ✓ (" + P.used + ")" : "ESPN said OK but shows something else") : "ESPN said " + wr.code + ": " + String(wr.text || "").slice(0, 120);
  log_(me.owner, "schedsave", tier + " wk" + wk, res, wk, JSON.stringify({ b: "", a: after, m: msg, n: "🏁 postseason plan" }).slice(0, 1500));
  deskPost_(res === "done" ? "note" : "alert", "🏁 " + lg + " Week " + wk + (res === "done" ? " set on ESPN ✓: " + after : res === "mismatch" ? ": ESPN took it but reads back different. Check LM Tools → Edit Schedule." : ": ESPN refused (" + wr.code + "). Nothing changed. Set it by hand: LM Tools → Edit Schedule."), "", "SCHED");
  if (res === "done") return { ok: true, week: wk, after: after };
  return { ok: false, espn: res, error: res === "mismatch" ? "ESPN took it but Week " + wk + " reads back different. Check ESPN (LM Tools → Edit Schedule)." : "ESPN refused (" + wr.code + "). Nothing changed. Set it by hand: LM Tools → Edit Schedule → Week " + wk + "." };
}

// ================================================================ 🏈 ESPN controls hub (desk): FAAB read-out + every ESPN write MAFFL HQ made.
var ESPN_CAN = [ // what MAFFL HQ can do on ESPN (APP_DESIGN §10b/§10h); status: live · built · proven · capture
  ["👻", "Ghost score (score adjustment)", "live", "Lower, from each Ghost step"],
  ["🗓️", "Matchups (schedule)", "live", "All leagues (test-league Week 14 swap 12/5)"],
  ["🏁", "Postseason plan → ESPN", "live", "Same schedule write; first playoff-week use Dec 15 (by hand if ESPN refuses bracket games)"],
  ["🤝", "Commish trade (executes at once)", "live", "Fix ESPN → Trade (test-league trade 12/5); past the deadline: drops + adds"],
  ["🛠️", "Fix a team (lineup, add, drop)", "live", "For rulings; a locked week's lineup too (captured 12/4)"],
  ["💰", "FAAB budgets (reset, ± $)", "live", "All leagues; Week 15 reset is one tap"],
  ["✏️", "Team names", "parked", "Captured 12/5; owners rename on ESPN (backend can, no desk button)"]];
function espnHub_(me) {
  var faab = {}, err = {};
  ["test", "U", "L"].forEach(function (k) { try { var L = schedLoad_(k); faab[k] = { budget: L.budget, teams: L.teams.filter(function (t) { return !t.ghost; }).map(function (t) {
      return { id: t.id, owner: t.owner, team: t.team, spent: t.faab.spent, left: L.budget ? L.budget - t.faab.spent : null }; }).sort(function (a, b) { return (b.left || 0) - (a.left || 0); }) }; }
    catch (e) { err[k] = String(e.message || e).slice(0, 120); } });
  var log = []; try { log = rows_("Events").filter(function (r) { return r.type === "schedsave" || r.type === "ghost_write" || r.type === "faab_write" || r.type === "roster_write"; }).slice(-20).reverse().map(function (r) {
    var m = {}; try { m = JSON.parse(String(r.meta || "{}")); } catch (e) {}
    return { ts: r.ts, by: String(r.owner || ""), what: r.type === "ghost_write" ? "👻 Ghost score Wk " + r.week : r.type === "faab_write" ? "💰 " + String(r.ref) : r.type === "roster_write" ? "🛠️ " + String(r.ref) : "🗓️ " + String(r.ref), res: String(r.value || ""), msg: m.m || (m.code ? "ESPN " + m.code : ""), after: m.a || "" }; }); } catch (e) {}
  return { ok: true, can: ESPN_CAN, write: SCHED_WRITE, faabWrite: FAAB_WRITE, faab: faab, err: err, log: log, resetTo: true }; // resetTo: faab reset takes b.to (v1.17)
}

// ================================================================ 💰 FAAB budgets → ESPN (captured 12/3 on the test league: LM Tools → Budget Summary → Save sends
// POST …/teams?scoringPeriodId=0 [{id, transactionCounter:{acquisitionBudgetSpent}}] for the changed teams; a team's budget left =
// league budget − spent, so "$150 left" = spent −50). Reset sets everyone back to the league budget (spent 0, e.g. the Week 15 reset to $100);
// add gives one team +$N (Extra FAAB perk). Guards like the schedule: FAAB_WRITE per league; the phone's view must match ESPN; 1-min guard;
// one write, read back team by team, Events faab_write + desk note.
var FAAB_WRITE = { test: true, U: true, L: true }; // Upper/Lower on 12/4 after the commish ran reset + ±$ on the test league
function faabSet_(me, b) {
  var k = String(b.league || ""), op = String(b.op2 || ""), lg = k === "test" ? "Test league" : k === "U" ? "Upper" : k === "L" ? "Lower" : "";
  if (!schedLid_(k)) return { ok: false, error: "Pick a league first." };
  if (!FAAB_WRITE[k]) return { ok: false, error: lg + " FAAB writes are off until the test league proves them. Set it on ESPN: League → Budget Summary → Edit." };
  var L = schedLoad_(k), bud = L.budget; if (!bud) return { ok: false, error: "ESPN shows no FAAB budget for " + lg + "." };
  var base = b.base || {}, stale = L.teams.some(function (t) { return base[t.id] != null && Number(base[t.id]) !== bud - t.faab.spent; });
  if (stale) return { ok: false, stale: true, error: "ESPN's budgets changed since you opened them. Refresh and try again." };
  var want = {}, note = "";
  if (op === "reset") { // 12/15 (commish): the Week 15 playoff reset is to $100 left, not the $200 season budget; b.to sets the amount left
    var to = b.to == null || b.to === "" ? bud : Math.round(Number(b.to)); if (!(to >= 0 && to <= bud)) return { ok: false, error: "Pick an amount from $0 to $" + bud + "." };
    L.teams.forEach(function (t) { if (!t.ghost && t.faab.spent !== bud - to) want[t.id] = bud - to; }); note = "everyone reset to $" + to; }
  else if (op === "add") { var amt = Math.round(Number(b.amount)), t = L.teams.filter(function (x) { return x.id === Number(b.teamId); })[0];
    if (!t) return { ok: false, error: "Pick a team." }; if (!(amt >= -500 && amt <= 500 && amt !== 0)) return { ok: false, error: "Enter an amount between -$500 and $500." };
    if (bud - t.faab.spent + amt < 0) return { ok: false, error: "That would leave " + (t.owner || t.team) + " below $0." };
    want[t.id] = t.faab.spent - amt; note = (amt > 0 ? "+$" : "−$") + Math.abs(amt) + " to " + (t.owner || t.team) + " ($" + (bud - t.faab.spent + amt) + " left)"; }
  else return { ok: false, error: "Unknown FAAB action." };
  var ids = Object.keys(want); if (!ids.length) return { ok: true, same: true, msg: "ESPN already has that." };
  var gd = espnGuard_("faab:" + k); if (gd) return gd;
  var rows = ids.map(function (id) { return { id: Number(id), transactionCounter: { acquisitionBudgetSpent: want[id] } }; });
  var w = espnW_(L.lid, "/teams?scoringPeriodId=0", { faab: true, rows: rows }), match = false;
  try { var L2 = schedLoad_(k), now = {}; L2.teams.forEach(function (t) { now[t.id] = t.faab.spent; }); match = ids.every(function (id) { return now[id] === want[id]; }); } catch (e) {}
  var res = w.code === 200 && match ? "done" : w.code === 200 ? "mismatch" : "refused";
  var msg = w.code === 200 ? (match ? "read back ✓" : "ESPN said OK but shows something else") : "ESPN said " + w.code + ": " + String(w.text || "").slice(0, 120);
  log_(me.owner, "faab_write", k + " " + op, res, 0, JSON.stringify({ m: msg, n: note, rows: rows }).slice(0, 1500));
  deskPost_(res === "done" ? "note" : "alert", "💰 " + lg + " FAAB" + (res === "done" ? " on ESPN ✓: " + note : res === "mismatch" ? ": ESPN took it but reads back different. Check League → Budget Summary." : ": ESPN refused (" + w.code + "). Nothing changed."), "", "FAAB");
  return res === "done" ? { ok: true, msg: note } : { ok: false, espn: res, error: res === "mismatch" ? "ESPN took it but reads back different. Check League → Budget Summary." : "ESPN refused (" + w.code + "). Nothing changed. Do it on ESPN: League → Budget Summary → Edit." };
}

// ================================================================ 🛠️ Fix a team (commish 12/4, after Braiden's hijacked roster): the three League Manager roster
// moves ESPN's LM Tools → Roster Moves makes, captured 12/4 on the test league. All POST …/transactions/ with isLeagueManager true,
// executionType EXECUTE, isActingAsTeamOwner false, skipTransactionCounters false:
//   add     type FREEAGENT, items [{playerId, type:"ADD", toTeamId}] (bypasses waivers; lands on the bench)
//   lineup  type ROSTER + memberId, items [{playerId, type:"LINEUP", fromLineupSlotId, toLineupSlotId}] (works on a locked week, e.g. Walker)
//   drop    type ROSTER + memberId, items [{playerId, type:"DROP", fromTeamId}] (ESPN refuses a player whose game has started)
// The desk shows a team's lineup for a week; the phone sends one move with the roster as it saw it; refused if ESPN changed since; one
// write, read back, Events roster_write + desk note (with the commish's reason).
var ROSTER_WRITE = { test: true, U: true, L: true };
function fixLoad_(k, sp) {
  var lid = schedLid_(k); if (!lid) throw new Error("Pick a league");
  var d = espn_(lid, "view=mRoster&view=mTeam&view=mSettings&view=mStatus" + (sp ? "&scoringPeriodId=" + sp : "")), st = d.status || {};
  var cur = Number(st.latestScoringPeriod) || Number(st.currentMatchupPeriod) || 1, counts = (((d.settings || {}).rosterSettings) || {}).lineupSlotCounts || {}, byTeam = {};
  owners_().forEach(function (o) { if (o.team) byTeam[norm_(o.team)] = o.owner; });
  return { lid: lid, d: d, sp: Number(sp) || cur, cur: cur, counts: counts, teams: (d.teams || []).map(function (t) { var name = t.name || ((t.location || "") + " " + (t.nickname || "")).trim();
    return { id: t.id, team: name, abbrev: t.abbrev || "", owner: k === "test" ? "" : (byTeam[norm_(name)] || ""), entries: ((t.roster || {}).entries) || [] }; }) };
}
function fixRoster_(F, teamId) {
  var t = F.teams.filter(function (x) { return x.id === Number(teamId); })[0]; if (!t) return null;
  var ok = {}; Object.keys(F.counts).forEach(function (s) { if (Number(F.counts[s]) > 0) ok[s] = 1; });
  return t.entries.map(function (e) { var ppe = e.playerPoolEntry || {}, pl = ppe.player || {}, stt = (pl.stats || []).filter(function (x) { return x.scoringPeriodId === F.sp && x.statSourceId === 0; })[0];
    return { pid: e.playerId, name: pl.fullName || "?", pos: POS[pl.defaultPositionId] || "", slot: e.lineupSlotId,
      elig: (pl.eligibleSlots || []).filter(function (x) { return ok[x] && x !== 20 && x !== 21; }), locked: !!ppe.lineupLocked, rlocked: !!ppe.rosterLocked,
      pts: stt ? Math.round(stt.appliedTotal * 100) / 100 : null, inj: pl.injuryStatus && pl.injuryStatus !== "ACTIVE" ? String(pl.injuryStatus).replace(/_/g, " ").toLowerCase() : "" }; });
}
function fixSig_(ros) { return ros.map(function (r) { return r.pid + ":" + r.slot; }).sort().join("|"); }
// deskact op "fix" {league, team?, sp?} → teams, slot counts, weeks, and the team's roster for that week (read-only).
function fix_(me, b) {
  var k = String(b.league || "test"), F = fixLoad_(k, Number(b.sp) || 0), ros = b.team ? fixRoster_(F, b.team) : null;
  var slots = Object.keys(F.counts).map(Number).filter(function (s) { return Number(F.counts[s]) > 0 && s !== 20 && s !== 21; }).sort(function (a, b) { var O = [0, 1, 2, 3, 4, 5, 6, 23, 7, 16, 17, 18, 19, 8, 9, 10, 11, 12, 13, 14, 15, 24]; return O.indexOf(a) - O.indexOf(b); })
    .map(function (s) { return { id: s, name: SLOT[s] || String(s), n: Number(F.counts[s]) }; });
  return { ok: true, league: k, write: !!ROSTER_WRITE[k], sp: F.sp, cur: F.cur, slots: slots, teams: F.teams.map(function (t) { return { id: t.id, team: t.team, abbrev: t.abbrev, owner: t.owner }; }),
    team: b.team ? Number(b.team) : null, roster: ros, sig: ros ? fixSig_(ros) : "" };
}
// deskact op "fixfind" {league, q} → free agents / waiver players whose name matches (from ESPN's 400 most-rostered available players).
function fixFind_(me, b) {
  var k = String(b.league || "test"), lid = schedLid_(k), q = norm_(String(b.q || "")); if (!lid) return { ok: false, error: "Pick a league." };
  if (q.length < 2) return { ok: false, error: "Type at least 2 letters of the name." };
  var f = { players: { filterStatus: { value: ["FREEAGENT", "WAIVERS"] }, limit: 400, sortPercOwned: { sortPriority: 1, sortAsc: false } } };
  var all = PropertiesService.getScriptProperties().getProperties(), s2 = cookie_(all, "ESPNS2", "U", lid), swid = cookie_(all, "SWID", "U", lid);
  var r = UrlFetchApp.fetch("https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/" + SEASON + "/segments/0/leagues/" + lid + "?view=kona_player_info",
    { headers: { Cookie: "espn_s2=" + s2 + "; SWID=" + swid, "x-fantasy-filter": JSON.stringify(f) }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, error: "ESPN didn't answer the search (" + r.getResponseCode() + ")." };
  var list = (JSON.parse(r.getContentText()).players || []).filter(function (p) { return norm_((p.player || {}).fullName || "").indexOf(q) >= 0; }).slice(0, 10)
    .map(function (p) { var pl = p.player || {}; return { pid: p.id, name: pl.fullName, pos: POS[pl.defaultPositionId] || "", status: String(p.status || "").toLowerCase() }; });
  return { ok: true, players: list };
}
// deskact op "fixdo" {league, team, sp, act: move|add|drop, items:[{pid, to}] (move: 1 or 2), pid (add/drop), sig, note}
function fixDo_(me, b) {
  var k = String(b.league || ""), act = String(b.act || ""), note = String(b.note || "").slice(0, 200).trim(), lg = k === "test" ? "Test league" : k === "U" ? "Upper" : k === "L" ? "Lower" : "";
  if (!schedLid_(k)) return { ok: false, error: "Pick a league first." };
  if (!ROSTER_WRITE[k]) return { ok: false, error: lg + " roster moves are off. Do it on ESPN: LM Tools → Roster Moves." };
  var F = fixLoad_(k, Number(b.sp) || 0), ros = fixRoster_(F, b.team), t = F.teams.filter(function (x) { return x.id === Number(b.team); })[0];
  if (!ros) return { ok: false, error: "Pick a team." };
  if (String(b.sig || "") !== fixSig_(ros)) return { ok: false, stale: true, error: "That roster changed on ESPN since you opened it. Refresh and try again." };
  var by = {}; ros.forEach(function (r) { by[r.pid] = r; });
  var nm = function (pid) { return (by[pid] || {}).name || "Player " + pid; }, who = t.owner || t.team;
  var tx = { isLeagueManager: true, teamId: t.id, scoringPeriodId: F.sp, executionType: "EXECUTE", isActingAsTeamOwner: false, skipTransactionCounters: false }, what = "", check;
  if (act === "move") {
    var items = (Array.isArray(b.items) ? b.items : []).slice(0, 2), next = {}; ros.forEach(function (r) { next[r.pid] = r.slot; });
    if (!items.length) return { ok: false, error: "Nothing to move." };
    for (var i = 0; i < items.length; i++) { var it = items[i], r = by[Number(it.pid)], to = Number(it.to);
      if (!r) return { ok: false, error: "A player isn't on " + who + "'s roster." };
      if (to !== 20 && to !== 21 && r.elig.indexOf(to) < 0) return { ok: false, error: r.name + " can't play " + (SLOT[to] || to) + "." };
      next[r.pid] = to; }
    var used = {}; Object.keys(next).forEach(function (p) { used[next[p]] = (used[next[p]] || 0) + 1; });
    var over = Object.keys(used).filter(function (s) { return s !== "20" && s !== "21" && used[s] > Number(F.counts[s] || 0); })[0];
    if (over != null) return { ok: false, error: "Too many players at " + (SLOT[over] || over) + ". Move someone out of that slot in the same change." };
    tx.type = "ROSTER"; tx.memberId = "SWID"; tx.items = items.map(function (it) { return { playerId: Number(it.pid), type: "LINEUP", fromLineupSlotId: by[Number(it.pid)].slot, toLineupSlotId: Number(it.to) }; });
    what = items.map(function (it) { return nm(Number(it.pid)) + " → " + (SLOT[Number(it.to)] || it.to); }).join(", ");
    check = function (r2) { var m = {}; r2.forEach(function (x) { m[x.pid] = x.slot; }); return items.every(function (it) { return m[Number(it.pid)] === Number(it.to); }); };
  } else if (act === "drop") {
    var d = by[Number(b.pid)]; if (!d) return { ok: false, error: "That player isn't on " + who + "'s roster." };
    if (d.rlocked) return { ok: false, error: "ESPN won't drop " + d.name + " this week: his game has started." };
    tx.type = "ROSTER"; tx.memberId = "SWID"; tx.items = [{ playerId: d.pid, type: "DROP", fromTeamId: t.id }]; what = "drop " + d.name;
    check = function (r2) { return !r2.some(function (x) { return x.pid === d.pid; }); };
  } else if (act === "add") {
    var pid = Number(b.pid); if (!pid) return { ok: false, error: "Pick a player to add." };
    if (F.teams.some(function (x) { return x.entries.some(function (e) { return e.playerId === pid; }); })) return { ok: false, error: "That player is already on a roster." };
    tx.type = "FREEAGENT"; tx.items = [{ playerId: pid, type: "ADD", toTeamId: t.id }]; what = "add " + String(b.name || ("player " + pid)).slice(0, 60);
    check = function (r2) { return r2.some(function (x) { return x.pid === pid; }); };
  } else if (act === "trade") { // 🤝 commish trade: goes through at once (proven 11/25 on the test league: TRADE_PROPOSAL + EXECUTE)
    var o = F.teams.filter(function (x) { return x.id === Number(b.other); })[0]; if (!o || o.id === t.id) return { ok: false, error: "Pick the other team." };
    var oros = fixRoster_(F, o.id), oby = {}; oros.forEach(function (r) { oby[r.pid] = r; });
    if (String(b.osig || "") !== fixSig_(oros)) return { ok: false, stale: true, error: "The other roster changed on ESPN since you opened it. Refresh and try again." };
    var give = (Array.isArray(b.give) ? b.give : []).map(Number), get = (Array.isArray(b.get) ? b.get : []).map(Number);
    if (!give.length && !get.length) return { ok: false, error: "Pick at least one player." };
    if (give.some(function (p) { return !by[p]; }) || get.some(function (p) { return !oby[p]; })) return { ok: false, error: "A player isn't on the roster he's traded from." };
    var ow = o.owner || o.team;
    tx.type = "TRADE_PROPOSAL"; tx.memberId = "SWID"; tx.expirationDate = null; tx.comment = "MAFFL HQ commish" + (note ? ": " + note : "");
    tx.items = give.map(function (p) { return { playerId: p, type: "TRADE", fromTeamId: t.id, toTeamId: o.id }; }).concat(get.map(function (p) { return { playerId: p, type: "TRADE", fromTeamId: o.id, toTeamId: t.id }; }));
    what = "trade with " + ow + ": " + (give.map(function (p) { return by[p].name; }).join(", ") || "nothing") + " ⇄ " + (get.map(function (p) { return oby[p].name; }).join(", ") || "nothing");
    check = function (r2) { var mine = {}; r2.forEach(function (x) { mine[x.pid] = 1; }); return get.every(function (p) { return mine[p]; }) && give.every(function (p) { return !mine[p]; }); };
  } else if (act === "rename") { // ✏️ team name / abbreviation (captured 12/5: POST …/teams [{id:"2", name}], [{id:"1", abbrev}] — changed fields only)
    var nn = String(b.name || "").replace(/\s+/g, " ").trim(), ab = String(b.abbrev || "").replace(/\s+/g, "").toUpperCase(), row = { id: String(t.id) };
    if (nn && nn !== t.team) { if (nn.length > 40) return { ok: false, error: "Team names are 40 characters at most." }; row.name = nn; }
    if (ab && ab !== String((F.d.teams || []).filter(function (x) { return x.id === t.id; })[0].abbrev || "")) { if (!/^[A-Z0-9]{2,4}$/.test(ab)) return { ok: false, error: "Abbreviations are 2–4 letters or numbers." }; row.abbrev = ab; }
    if (!row.name && !row.abbrev) return { ok: true, same: true, msg: "Nothing changed." };
    var path = "/teams", body = [row]; what = "rename " + t.team + (row.name ? " → " + row.name : "") + (row.abbrev ? " (" + row.abbrev + ")" : "");
    var gR = espnGuard_("fix:" + k + ":" + t.id); if (gR) return gR;
    var wR = espnW_(F.lid, path, { roster: true, rows: body }), okR = false;
    try { var Lr = fixLoad_(k, F.sp).d.teams.filter(function (x) { return x.id === t.id; })[0] || {}; okR = (!row.name || Lr.name === row.name) && (!row.abbrev || Lr.abbrev === row.abbrev); } catch (e) {}
    var resR = wR.code === 200 && okR ? "done" : wR.code === 200 ? "mismatch" : "refused";
    log_(me.owner, "roster_write", k + " " + who + ": " + what, resR, F.sp, JSON.stringify({ m: wR.code === 200 ? (okR ? "read back ✓" : "reads back different") : "ESPN said " + wR.code, n: note, body: body }).slice(0, 1500));
    deskPost_(resR === "done" ? (k === "test" ? "note" : "alert") : "alert", "✏️ " + lg + " · " + what + (resR === "done" ? " ✓" + (k === "test" || !row.name ? "" : " · MAFFL HQ matches owners by team name: ask Claude to update " + who + "'s team in the Owners list") : " (ESPN " + (resR === "refused" ? "refused, nothing changed" : "reads back different, check it") + ")"), "", "FIX");
    return resR === "done" ? { ok: true, msg: what } : { ok: false, espn: resR, error: resR === "refused" ? "ESPN refused (" + wR.code + "). Nothing changed." : "ESPN took it but reads back different. Check ESPN." };
  } else return { ok: false, error: "Unknown move." };
  var gd = espnGuard_("fix:" + k + ":" + t.id); if (gd) return gd; // before the write
  var w = espnW_(F.lid, "/transactions/", { roster: true, rows: tx }), match = false;
  try { match = check(fixRoster_(fixLoad_(k, F.sp), t.id) || []); } catch (e) {}
  var res = w.code === 200 && match ? "done" : w.code === 200 ? "mismatch" : "refused";
  var msg = w.code === 200 ? (match ? "read back ✓" : "ESPN said OK but shows something else") : "ESPN said " + w.code + ": " + String(w.text || "").slice(0, 160);
  log_(me.owner, "roster_write", k + " " + who + " wk" + F.sp + ": " + what, res, F.sp, JSON.stringify({ m: msg, n: note, tx: tx }).slice(0, 1500));
  deskPost_(res === "done" ? "note" : "alert", "🛠️ " + lg + " · " + who + " · Week " + F.sp + ": " + what + (res === "done" ? " ✓" : res === "mismatch" ? " (ESPN reads back different, check it)" : " (ESPN refused, nothing changed)") + (note ? " · " + note : ""), "", "FIX");
  if (res === "done") return { ok: true, msg: what };
  var why = (String(w.text || "").match(/"message"\s*:\s*"([^"]{1,140})/) || [])[1];
  // Past the trade deadline ESPN refuses a trade even from the LM. The desk then offers the rare override: the same players moved as
  // League Manager drops + adds (ESPN's activity shows drops/adds, not a trade, so the commish gives the reason for the log).
  var tdl = Number((((F.d.settings || {}).tradeSettings) || {}).deadlineDate) || 0;
  var dl = act === "trade" && res === "refused" && (/deadline/i.test(String(w.text || "") + " " + (why || "")) || (tdl > 0 && Date.now() > tdl));
  return { ok: false, espn: res, deadline: dl, error: res === "mismatch" ? "ESPN took it but reads back different. Check the team on ESPN." : "ESPN refused (" + w.code + ")" + (why ? ": " + why : "") + ". Nothing changed." };
}
// deskact op "fixdo" act "tradeover" {team, other, give, get, sig, osig, note (required)}: past-deadline override. Checks every player can be
// dropped (game not started) first, then: drop each from his team, add each to the other (LM moves, no waivers). Stops at the first refusal
// and says exactly what is done and what isn't.
function fixTradeOver_(me, b) {
  var k = String(b.league || ""), lg = k === "test" ? "Test league" : k === "U" ? "Upper" : "Lower", note = String(b.note || "").slice(0, 200).trim();
  if (!ROSTER_WRITE[k]) return { ok: false, error: "Roster moves are off for " + lg + "." };
  if (!note) return { ok: false, error: "Give the reason: ESPN will show drops and adds, not a trade, so the log has to say why." };
  var F = fixLoad_(k, Number(b.sp) || 0), A = F.teams.filter(function (x) { return x.id === Number(b.team); })[0], O = F.teams.filter(function (x) { return x.id === Number(b.other); })[0];
  if (!A || !O || A.id === O.id) return { ok: false, error: "Pick both teams." };
  var ra = fixRoster_(F, A.id), ro = fixRoster_(F, O.id);
  if (String(b.sig || "") !== fixSig_(ra) || String(b.osig || "") !== fixSig_(ro)) return { ok: false, stale: true, error: "A roster changed on ESPN since you opened it. Refresh and try again." };
  var ba = {}, bo = {}; ra.forEach(function (r) { ba[r.pid] = r; }); ro.forEach(function (r) { bo[r.pid] = r; });
  var give = (b.give || []).map(Number), get = (b.get || []).map(Number);
  if (give.some(function (p) { return !ba[p]; }) || get.some(function (p) { return !bo[p]; })) return { ok: false, error: "A player isn't on the roster he's moving from." };
  var locked = give.map(function (p) { return ba[p]; }).concat(get.map(function (p) { return bo[p]; })).filter(function (r) { return r.rlocked; });
  if (locked.length) return { ok: false, error: "ESPN won't drop " + locked.map(function (r) { return r.name; }).join(", ") + " until his game is over this week. Try again after." };
  var gd = espnGuard_("fix:" + k + ":" + A.id); if (gd) return gd;
  var base = { isLeagueManager: true, scoringPeriodId: F.sp, executionType: "EXECUTE", isActingAsTeamOwner: false, skipTransactionCounters: false };
  var steps = [], fail = "";
  var run = function (label, tx) { if (fail) return; var w = espnW_(F.lid, "/transactions/", { roster: true, rows: Object.assign({}, base, tx) }); if (w.code === 200) steps.push(label); else fail = label + " (ESPN " + w.code + ")"; };
  give.forEach(function (p) { run("drop " + ba[p].name, { teamId: A.id, type: "ROSTER", memberId: "SWID", items: [{ playerId: p, type: "DROP", fromTeamId: A.id }] }); });
  get.forEach(function (p) { run("drop " + bo[p].name, { teamId: O.id, type: "ROSTER", memberId: "SWID", items: [{ playerId: p, type: "DROP", fromTeamId: O.id }] }); });
  give.forEach(function (p) { run("add " + ba[p].name + " to " + (O.owner || O.team), { teamId: O.id, type: "FREEAGENT", items: [{ playerId: p, type: "ADD", toTeamId: O.id }] }); });
  get.forEach(function (p) { run("add " + bo[p].name + " to " + (A.owner || A.team), { teamId: A.id, type: "FREEAGENT", items: [{ playerId: p, type: "ADD", toTeamId: A.id }] }); });
  var what = "deadline override (drops + adds) " + (A.owner || A.team) + " ⇄ " + (O.owner || O.team) + ": " + steps.join(", ");
  log_(me.owner, "roster_write", k + " " + what, fail ? "partial" : "done", F.sp, JSON.stringify({ m: fail ? "stopped at " + fail : "all steps ✓", n: note }).slice(0, 1500));
  deskPost_("alert", "🛠️ " + lg + " · " + what + (fail ? " · ⚠️ STOPPED at " + fail + ": finish it on ESPN (LM Tools → Roster Moves)" : " ✓") + " · " + note, "", "FIX");
  return fail ? { ok: false, partial: true, error: "Stopped at " + fail + ". Done so far: " + (steps.join(", ") || "nothing") + ". Finish the rest on ESPN: LM Tools → Roster Moves." } : { ok: true, msg: "moved as drops + adds" };
}
