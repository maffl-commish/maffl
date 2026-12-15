// Postseason reel cards and the postseason What If (lab/index.html psState / psMyCard / psBracketCard / psCards /
// psWiFinish / psWiFill): pulls those functions out of the
// page and runs them on a made-up postseason, Weeks 15–17, for every seed in both tiers. Run: node _ops/tests/series_cards.js
// (VERBOSE=1 prints every card).
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "../../lab/index.html"), "utf8");
const a = html.indexOf("  var PS_CR = "), b = html.indexOf("  function lStandings() {");
if (a < 0 || b < a) { console.error("FAIL: the postseason card code wasn't found in lab/index.html"); process.exit(1); }
const src = html.slice(a, b);
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; console.error("FAIL:", m); } };
// A made-up postseason. Upper: #5 beats #4 and #3 beats #6 (Wk 15); #1 beats #5 and #3 beats #2 (Wk 16); #3 wins the
// title over #1 and #2 takes 3rd over #5 (Wk 17). 7v8 goes 8,7,7; 9v10 goes 9,9 (decided in Week 16); 11v12 goes 12,11,12.
// Lower: 1v2 goes 1,1; 3v4 goes 4,3,4.
const T = [];
for (let r = 1; r <= 12; r++) T.push({ tier: "U", rank: r, owner: "U" + r + " Owner", team: "Upper Team " + r, div: "ABCD"[(r - 1) % 4] });
for (let r = 1; r <= 10; r++) T.push({ tier: "L", rank: r, owner: "L" + r + " Owner", team: "Lower Team " + r, div: "" });
const o = (t, r) => t + r + " Owner", G = {};
const win = (wk, tier, w, l) => { G[wk + "|" + [o(tier, w), o(tier, l)].sort().join("|")] = { w: o(tier, w), ws: 120, ls: 100, tie: false }; };
win(15, "U", 5, 4); win(15, "U", 3, 6); win(16, "U", 1, 5); win(16, "U", 3, 2); win(17, "U", 3, 1); win(17, "U", 2, 5);
win(15, "U", 8, 7); win(16, "U", 7, 8); win(17, "U", 7, 8); win(15, "U", 9, 10); win(16, "U", 9, 10); win(15, "U", 12, 11); win(16, "U", 11, 12); win(17, "U", 12, 11);
win(15, "L", 1, 2); win(16, "L", 1, 2); win(15, "L", 4, 3); win(16, "L", 3, 4); win(17, "L", 4, 3);
function run(wkFinal, meOwner) {
  const env = { TEAMS: T, W: { weekNumber: wkFinal }, ME: { owner: meOwner } };
  const fn = new Function("TEAMS", "W", "ME", `
    var TN = { U: "Upper", L: "Lower" }, PS_NAME = "Postseason Center", window = {};
    function norm(s) { return String(s || "").trim().toLowerCase(); }
    function isMe(x) { return norm(x) === norm(ME.owner); }
    function sameO(x, y) { return norm(x) === norm(y); }
    function esc(s) { return String(s); }
    function shortOf(x) { return String(x).split(" ")[0]; }
    function psPost() { return W.weekNumber >= 14; }
    function pcBtn(s) { return '<button data-lgo="post:' + s + '">Center</button>'; }
    var GM = arguments[3];
    function lGame(wk, a, b) { if (wk > W.weekNumber) return null; return GM[wk + "|" + [a, b].sort().join("|")] || null; }
    ${src}
    var me = TEAMS.filter(function (t) { return isMe(t.owner); })[0], all = [];
    psCards(all, me); return all;`);
  return fn(env.TEAMS, env.W, env.ME, G);
}
const text = c => (c.c.eb + " | " + c.c.face).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,.])/g, "$1").trim();
const CARD = {}; // wk|owner → { series, bracket }
for (const wk of [13, 14, 15, 16, 17, 18]) for (const t of T) {
  const cs = run(wk, t.owner), m = {}; cs.forEach(c => { m[c.id] = text(c); ok(c.c.face.split('class="frow').length - 1 <= 6, "too many rows: " + c.id + " wk" + wk); }); CARD[wk + "|" + t.tier + t.rank] = m;
  if (process.env.VERBOSE && (wk < 18 || t.rank <= 12)) cs.forEach(c => console.log("W" + wk, t.tier + t.rank, c.id, "::", text(c)));
}
const has = (wk, who, id, re) => { const s = (CARD[wk + "|" + who] || {})[id]; ok(s && re.test(s), `W${wk} ${who} ${id} should match ${re}: ${s}`); };
const none = (wk, who, id) => { const s = (CARD[wk + "|" + who] || {})[id]; ok(!s, `W${wk} ${who} should have no ${id} card: ${s}`); };
// regular season: nothing
none(13, "U1", "series"); none(13, "U1", "bracket");
// Week 15 being played (W=14)
// Week 15 being played (W=14): 🏁 Where you stand (commish 12/15). Test league: 22 teams, so a $2,200 pool (Upper $1,474, Lower $726).
has(14, "U1", "series", /Where you stand · #1 in Upper.*playoffs with a bye.*safe for 2027.*host the winner of #4 U4 v #5 U5.*title: \$737 and \+15.*final: \$221 and \+12.*semifinal: \+7/); has(14, "U2", "series", /#3 U3 v #6 U6/);
has(14, "U4", "series", /in the playoffs.*safe for 2027.*Wild Card vs #5 U5, one game.*Win and you play #1 U1 .*\+7 credits.*Lose and your season ends, \+6 credits.*champion gets \$737/);
has(14, "U9", "series", /Upper spot is on the line.*Relegation Showdown vs #10 U10, best of 3 \(first to 2 wins\)\. Game 1 is this week.*you stay in Upper, \+3 credits.*you go down to Lower, \+1 credit\b/); has(14, "U7", "series", /safe in Upper for 2027.*consolation series vs #8 U8.*7th place, \+5.*8th place, \+4/);
has(14, "U11", "series", /move down to Lower for 2027.*That's set.*consolation series vs #12 U12.*11th place, \+1 credit\b.*12th place, no credits/);
has(14, "L1", "series", /#1 in Lower.*Congrats! You've clinched a move up to Upper for 2027.*don't need another win.*Promotion Consolation vs #2 L2, best of 3.*Lower title, \$363 and \+15.*second in Lower, \$109 and \+12/); has(14, "L2", "series", /Congrats.*vs #1 L1/);
has(14, "L3", "series", /shot at Upper is on the line.*Promotion Showdown vs #4 L4.*move up to Upper, \$109 and \+10.*stay in Lower, \+8 credits/);
// One postseason card each (12/15): owners with their own game or series get no bracket card until the season is over.
// Everyone has a Where you stand card in Week 15, so nobody gets the bracket card that week.
has(14, "L5", "series", /season is done\. You stay in Lower for 2027.*#1 L1 and #2 L2 move up.*\(\$363\).*#3 L3 v #4 L4.*last spot in Upper \(\$109\)/); none(14, "U7", "bracket"); none(14, "L5", "bracket");
none(14, "U1", "bracket");
// Week 16 being played (W=15)
has(15, "U1", "series", /Semifinal: you vs #5 U5.*play for the title.*\+12 credits at least.*3rd place, \+7/);
none(15, "U4", "series"); none(15, "U6", "series");
has(15, "U9", "series", /You lead #10 U10 1–0.*Win and you stay in Upper.*Lose the series and you go down/); has(15, "U10", "series", /You trail #9 U9 0–1.*Win the series and you stay.*Lose and you go down/);
has(15, "U7", "series", /You trail #8 U8 0–1/);
none(15, "U1", "bracket"); has(15, "U4", "bracket", /Semifinals: #5 U5 and #3 U3 won their Wild Card games.*#1 U1 v #5 U5/);
none(15, "L3", "bracket"); has(15, "L5", "bracket", /#4 L4 leads the Promotion Showdown 1–0/);
// Week 17 being played (W=16)
has(16, "U3", "series", /For the title: you vs #1 U1.*2026 champion, \$737 and \+15.*runner-up, \$221 and \+12/); has(16, "U2", "series", /3rd place game: you vs #5 U5/); has(15, "U1", "series", /play for the title in Week 17, \$221 and \+12 credits at least/);
has(16, "U9", "series", /won the Relegation Showdown 2–0.*You stay in Upper.*\+3 credits.*No Game 3 needed/);
has(16, "U10", "series", /lost the Relegation Showdown 2–0.*go down to Lower.*\+1 credit\b/);
has(16, "U7", "series", /Tied 1–1 with #8 U8\. This game decides it/);
has(16, "L1", "series", /won the Promotion Consolation 2–0.*take the Lower title, and you move up to Upper either way.*\$363 and \+15 credits for your finish/); has(15, "L1", "series", /Lower title, \$363 and \+15/);
none(16, "L3", "bracket"); has(16, "L5", "bracket", /Promotion Showdown tied 1–1: Game 3 decides/);
has(16, "U6", "bracket", /#1 U1 and #3 U3 play for the title.*3rd place: #2 U2 v #5 U5.*#9 U9 won the Relegation Showdown 2–0.*#7 U7 1–1 #8 U8, Game 3/); none(16, "U1", "bracket"); none(16, "U3", "bracket");
// The season is over (W=17)
has(17, "U3", "series", /Your 2026 finish.*won the 2026 championship.*\$737 and \+15/); has(17, "U1", "series", /finished second.*\$221 and \+12/); has(17, "U2", "series", /won the 3rd place game.*\+7 credits for/);
has(17, "U2", "series", /won the 3rd place game.*\+7/); has(17, "U5", "series", /finished 4th.*#2 U2 took 3rd/); has(17, "U4", "series", /Wild Card round.*\+6/);
has(17, "U7", "series", /won the Consolation series 2–1.*\+5.*safe/); has(17, "U8", "series", /lost the Consolation series 2–1.*\+4/);
has(17, "U10", "series", /lost the Relegation Showdown.*move down to Lower/); has(17, "U12", "series", /won the Consolation series 2–1.*\+1 credit\b.*move down to Lower for 2027/); has(17, "U11", "series", /No credits for your finish/); has(17, "U11", "bracket", /Down to Lower: #10 U10, you, #12 U12/); has(17, "L3", "bracket", /#4 L4 beat you 2–1/); none(15, "U3", "bracket"); has(15, "U6", "bracket", /#5 U5 and #3 U3 won their Wild Card/);
none(17, "U3", "bracket"); none(17, "U1", "bracket"); // the title game's two teams: their finish card says it
none(14, "L5", "bracket");
has(17, "L4", "series", /won the Promotion Showdown 2–1.*\+10.*move up to Upper/); none(17, "L6", "series"); has(17, "L4", "series", /\$109 and \+10/); has(17, "L2", "series", /\$109 and \+12/);
has(17, "U6", "bracket", /#3 U3 won the 2026 championship.*Champion: #3 U3.*Runner-up: #1 U1.*3rd place: #2 U2.*Down to Lower: #10 U10, #11 U11, #12 U12.*#9 U9 stays up/);
has(17, "L6", "bracket", /#4 L4 wins the last spot in Upper.*Up to Upper: #1 L1, #2 L2, #4 L4.*Lower title: #1 L1/);
// after Week 17 nothing new
none(18, "U3", "series"); none(18, "U3", "bracket");
// 🔮 Postseason What If (psState with picks, psWiFinish, psWiFill): finals always beat a pick; a pick for a team that
// isn't in that game is ignored; every finish gets its rulebook credits.
function wi(wkFinal, tier, pk, fill, meOwner) {
  const LS = {}, fn = new Function("TEAMS", "W", "ME", `
    var TN = { U: "Upper", L: "Lower" }, PS_NAME = "Postseason Center", window = {}, LSX = arguments[4];
    function norm(s) { return String(s || "").trim().toLowerCase(); }
    function isMe(x) { return norm(x) === norm(ME.owner); }
    function sameO(x, y) { return norm(x) === norm(y); }
    function esc(s) { return String(s); }
    function shortOf(x) { return String(x).split(" ")[0]; }
    function psPost() { return W.weekNumber >= 14; }
    function pcBtn(s) { return ''; }
    function store(k, v) { if (v === undefined) return LSX[k] || null; LSX[k] = v; }
    var GM = arguments[3];
    function lGame(wk, a, b) { if (wk > W.weekNumber) return null; return GM[wk + "|" + [a, b].sort().join("|")] || null; }
    ${src}
    var pk = arguments[5], fill = arguments[6];
    if (fill) { if (pk) { PSW.picks[arguments[7]] = pk; } psWiFill(arguments[7], fill); pk = psWiPicks(arguments[7]); }
    var S = psState(arguments[7], pk); return { S: S, F: psWiFinish(S), pk: pk };`);
  return fn(T, { weekNumber: wkFinal }, { owner: meOwner || "nobody" }, G, LS, pk, fill, tier);
}
const fin = R => { const m = {}; R.F.forEach(x => { m[x.t.rank] = x.open ? "open" : x.lab + ":" + x.cr + (x.mv ? ":" + x.mv : ""); }); return m; };
const eq = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ": got " + JSON.stringify(got));
const ow = r => "u" + r + " owner", lw = r => "l" + r + " owner";
// Week 15 not played yet, higher seeds win everything
let R = wi(14, "U", { wc1: ow(4), wc2: ow(3), sf1: ow(1), sf2: ow(2), f: ow(1), t3: ow(3), s7: ow(7), s9: ow(9), s11: ow(11) });
eq(fin(R), { 1: "1st:15", 2: "2nd:12", 3: "3rd:7", 4: "4th:7", 5: "WC:6", 6: "WC:6", 7: "7th:5", 8: "8th:4", 9: "9th:3", 10: "10th:1:down", 11: "11th:1:down", 12: "12th:0:down" }, "higher seeds win");
ok(R.S.games.every(g => g.pick), "every game is a pick in Week 15");
// no picks: everyone open, #11 and #12 down either way
R = wi(14, "U", {}); ok(R.F.every(x => x.open), "no picks, all open"); ok(R.F.filter(x => x.mv === "down").map(x => x.t.rank).join() === "11,12", "11 and 12 down either way");
// a semifinal pick with its Wild Card game open is ignored
R = wi(14, "U", { sf1: ow(1), wc2: ow(6) }); ok(!R.S.games[2].r, "sf1 pick ignored while #4 v #5 is open"); ok(R.S.games[3].b && R.S.games[3].b.rank === 6, "#6 into the semifinal by pick");
ok(fin(R)[3] === "WC:6", "#3 out in the Wild Card round by pick");
// finals win over picks: Week 15 is final (#5 beat #4, #3 beat #6); a pick of #4 is ignored, a pick of #5 in the semi counts
R = wi(15, "U", { wc1: ow(4), sf1: ow(5), sf2: ow(2), f: ow(5), t3: ow(1) });
ok(R.S.games[0].r[0].rank === 5 && !R.S.games[0].pick, "final Wild Card result beats the pick");
ok(fin(R)[5] === "1st:15" && fin(R)[2] === "2nd:12" && fin(R)[1] === "3rd:7" && fin(R)[3] === "4th:7" && fin(R)[4] === "WC:6", "picks on top of Week 15 finals: " + JSON.stringify(fin(R)));
// a decided series can't be picked the other way (9v10 decided 2–0 for #9 after Week 16)
R = wi(16, "U", { s9: ow(10), s7: ow(8) }); ok(fin(R)[9] === "9th:3" && fin(R)[10] === "10th:1:down", "decided Relegation Showdown stays");
ok(fin(R)[8] === "7th:5" && fin(R)[7] === "8th:4", "open 7v8 (1–1) follows the pick");
// Lower: #2 takes the title, #4 wins the Promotion Showdown, #5+ get 5
R = wi(14, "L", { s1: lw(2), s3: lw(4) });
eq(fin(R), { 1: "2nd:12:up", 2: "1st:15:up", 3: "4th:8", 4: "3rd:10:up", 5: "#5:5", 6: "#6:5", 7: "#7:5", 8: "#8:5", 9: "#9:5", 10: "#10:5" }, "Lower picks");
R = wi(14, "L", {}); ok(R.F.filter(x => x.open).length === 4 && fin(R)[5] === "#5:5", "Lower with no picks: 1–4 open, #5+ set");
// Fill: higher seeds win; I win out (#5) keeps my run to the title
R = wi(14, "U", null, "fav"); eq(fin(R)[1], "1st:15", "fav fill: #1 champion"); ok(Object.keys(R.pk).length === 9, "fav fill picks all 9: " + JSON.stringify(R.pk));
R = wi(14, "U", null, "me", "U5 Owner"); ok(R.pk.wc1 === ow(5) && R.pk.sf1 === ow(5) && R.pk.f === ow(5) && R.pk.sf2 === ow(2) && fin(R)[5] === "1st:15" && R.F.every(x => !x.open), "me fill: #5 wins it all, the rest go to the higher seed: " + JSON.stringify(R.pk));
R = wi(14, "U", { wc2: ow(6), sf2: ow(6), s9: ow(10) }, "me", "U5 Owner"); ok(R.pk.f === ow(5) && R.pk.sf2 === ow(6) && R.pk.s9 === ow(10) && fin(R)[6] === "2nd:12", "me fill keeps other picks: " + JSON.stringify(R.pk));
R = wi(15, "U", null, "fav"); ok(!R.pk.wc1 && !R.pk.wc2 && R.pk.sf1 === ow(1), "fav fill doesn't pick final games");
R = wi(14, "L", null, "clear"); ok(Object.keys(R.pk).length === 0, "clear empties picks");
// ❓ What does this mean? (psMean): two plain sentences per seed group, with the rulebook money and credits.
{ const mf = new Function("TEAMS", "W", `var window = {}; function psPost() { return true; } ${src}; return psMean;`)(T, { weekNumber: 14 });
  const M = (t, r) => mf(t, r);
  ok(/\$737 and \+15/.test(M("U", 1)) && /skip the one-game Wild Card/.test(M("U", 2)), "U1-2 meaning: " + M("U", 1));
  ok(/#3 to #6 start in a one-game Wild Card/.test(M("U", 5)), "U5 meaning");
  ok(/\+5 for 7th, \+4 for 8th/.test(M("U", 8)), "U8 meaning");
  ok(/Relegation Showdown/.test(M("U", 9)) && /no matter what/.test(M("U", 12)), "U9/U12 meaning");
  ok(/no playoff win is needed/.test(M("L", 2)) && /\$363 and \+15/.test(M("L", 2)) && /\$109 and \+12/.test(M("L", 1)), "L1-2 meaning: " + M("L", 2));
  ok(/\$109 and \+10/.test(M("L", 3)) && /\+8/.test(M("L", 4)), "L3-4 meaning: " + M("L", 3));
  ok(/Everyone else stays in Lower/.test(M("L", 7)), "L7 meaning");
  ["U", "L"].forEach(t => { for (let r = 1; r <= (t === "U" ? 12 : 9); r++) ok((M(t, r).match(/[.!?](\s|$)/g) || []).length <= 2, "two sentences " + t + r + ": " + M(t, r)); }); }
console.log(fails ? fails + " of " + checks + " checks failed" : "series cards: " + checks + " checks passed");
process.exit(fails ? 1 : 0);
