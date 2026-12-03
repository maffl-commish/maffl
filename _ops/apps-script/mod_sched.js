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
var SCHED_WRITE = { test: true, U: false, L: false }; // real leagues: flip after the test league proves playoff-week edits (APP_DESIGN §10h)
var SCHED_SHAPES = ["min", "full"]; // min: {id, home, away} · full: + matchupPeriodId + playoffTierType

function schedLid_(k) { return k === "test" ? TEST_LEAGUE : k === "U" ? LEAGUES.U : k === "L" ? LEAGUES.L : null; }
function schedGames_(d) {
  return (d.schedule || []).map(function (g) {
    var side = function (x) { return x && x.teamId != null ? { t: Number(x.teamId), pts: Number(x.totalPoints) || 0, adj: Number(x.adjustment) || 0, why: String(x.adjustmentReason || "") } : null; };
    return { id: Number(g.id), wk: Number(g.matchupPeriodId), tier: String(g.playoffTierType || "NONE"), home: side(g.home), away: side(g.away),
      final: !!g.winner && g.winner !== "UNDECIDED" };
  }).filter(function (g) { return g.wk > 0 && (g.home || g.away); });
}
function schedLoad_(k) {
  var lid = schedLid_(k); if (!lid) throw new Error("Pick a league");
  var d = espn_(lid, "view=mMatchupScore&view=mTeam&view=mSettings&view=mStatus"), ss = (d.settings || {}).scheduleSettings || {}, byTeam = {};
  owners_().forEach(function (o) { if (o.team) byTeam[norm_(o.team)] = o.owner; });
  var teams = (d.teams || []).slice().sort(function (a, b) { return a.id - b.id; }).map(function (t) {
    var name = t.name || ((t.location || "") + " " + (t.nickname || "")).trim(); return { id: t.id, team: name, abbrev: t.abbrev || "", owner: k === "test" ? "" : (byTeam[norm_(name)] || ""), seed: t.playoffSeed || 0 }; });
  return { k: k, lid: lid, d: d, games: schedGames_(d), teams: teams, cur: Number((d.status || {}).currentMatchupPeriod) || 1,
    reg: Number(ss.matchupPeriodCount) || 14, poTeams: Number(ss.playoffTeamCount) || 0 };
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
  var c = CacheService.getScriptCache(), gk = "schedsave:" + k + ":" + wk; if (c.get(gk)) return { ok: false, error: "Week " + wk + " was just saved. Give it a minute, then refresh." };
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
  c.put(gk, "1", 60); // before the write: a double tap never sends twice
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
