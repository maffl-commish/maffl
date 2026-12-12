// Postseason reel cards (lab/index.html psState / psMyCard / psBracketCard / psCards): pulls those functions out of the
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
has(14, "U1", "series", /bye.*host the winner of #4 U4 v #5 U5/); has(14, "U2", "series", /#3 U3 v #6 U6/);
has(14, "U4", "series", /Wild Card: you vs #5 U5.*Win and you play #1 U1 .*\+7 credits.*Lose and your season ends, \+6 credits/);
has(14, "U9", "series", /Relegation Showdown · Game 1.*Game 1 vs #10 U10, first to 2.*you stay in Upper, \+3 credits.*you go down to Lower, \+1 credit\b/);
has(14, "U11", "series", /Consolation series.*you finish 11th.*both move down to Lower either way/);
has(14, "L1", "series", /Promotion Consolation.*the Lower title, \+15.*\+12.*both move up to Upper either way/);
has(14, "L3", "series", /Promotion Showdown · Game 1.*you move up to Upper, \+10.*you stay in Lower, \+8/);
none(14, "L5", "series"); has(14, "U7", "bracket", /#3 U3 v #6 U6, winner plays #2 U2/); has(14, "L5", "bracket", /Promotion Showdown starts.*#3 L3 v #4 L4/);
has(14, "U1", "bracket", /Wild Card round.*#4 U4 v #5 U5, winner plays you.*Relegation Showdown: #9 U9 v #10 U10/);
// Week 16 being played (W=15)
has(15, "U1", "series", /Semifinal: you vs #5 U5.*play for the title.*\+12 credits at least.*3rd place, \+7/);
none(15, "U4", "series"); none(15, "U6", "series");
has(15, "U9", "series", /You lead #10 U10 1–0.*Win and you stay in Upper.*Lose the series and you go down/); has(15, "U10", "series", /You trail #9 U9 0–1.*Win the series and you stay.*Lose and you go down/);
has(15, "U7", "series", /You trail #8 U8 0–1/);
has(15, "U1", "bracket", /Semifinals: #5 U5 and #3 U3 won their Wild Card games.*You v #5 U5/);
has(15, "L3", "bracket", /#4 L4 leads the Promotion Showdown 1–0/);
// Week 17 being played (W=16)
has(16, "U3", "series", /For the title: you vs #1 U1.*2026 champion, \+15.*runner-up, \+12/); has(16, "U2", "series", /3rd place game: you vs #5 U5/);
has(16, "U9", "series", /won the Relegation Showdown 2–0.*You stay in Upper.*\+3 credits.*No Game 3 needed/);
has(16, "U10", "series", /lost the Relegation Showdown 2–0.*go down to Lower.*\+1 credit\b/);
has(16, "U7", "series", /Tied 1–1 with #8 U8\. This game decides it/);
has(16, "L1", "series", /won the Promotion Consolation 2–0.*take the Lower title, and you move up to Upper either way.*\+15/);
has(16, "L3", "bracket", /Promotion Showdown tied 1–1: Game 3 decides/);
has(16, "U6", "bracket", /#1 U1 and #3 U3 play for the title.*3rd place: #2 U2 v #5 U5.*#9 U9 won the Relegation Showdown 2–0.*#7 U7 1–1 #8 U8, Game 3/); has(16, "U1", "bracket", /You and #3 U3 play for the title/); has(16, "U3", "bracket", /#1 U1 and you play for the title/);
// The season is over (W=17)
has(17, "U3", "series", /Your 2026 finish.*won the 2026 championship.*\+15/); has(17, "U1", "series", /finished second.*\+12/);
has(17, "U2", "series", /won the 3rd place game.*\+7/); has(17, "U5", "series", /finished 4th.*#2 U2 took 3rd/); has(17, "U4", "series", /Wild Card round.*\+6/);
has(17, "U7", "series", /won the Consolation series 2–1.*\+5.*safe/); has(17, "U8", "series", /lost the Consolation series 2–1.*\+4/);
has(17, "U10", "series", /lost the Relegation Showdown.*move down to Lower/); has(17, "U12", "series", /won the Consolation series 2–1.*\+1 credit\b.*move down to Lower for 2027/); has(17, "U11", "series", /No credits for your finish/); has(17, "U11", "bracket", /Down to Lower: #10 U10, you, #12 U12/); has(17, "L3", "bracket", /#4 L4 beat you 2–1/); has(15, "U3", "bracket", /#5 U5 and you won their Wild Card/);
has(17, "L4", "series", /won the Promotion Showdown 2–1.*\+10.*move up to Upper/); none(17, "L6", "series");
has(17, "U6", "bracket", /#3 U3 won the 2026 championship.*Champion: #3 U3.*Runner-up: #1 U1.*3rd place: #2 U2.*Down to Lower: #10 U10, #11 U11, #12 U12.*#9 U9 stays up/);
has(17, "L6", "bracket", /#4 L4 wins the last spot in Upper.*Up to Upper: #1 L1, #2 L2, #4 L4.*Lower title: #1 L1/);
// after Week 17 nothing new
none(18, "U3", "series"); none(18, "U3", "bracket");
console.log(fails ? fails + " of " + checks + " checks failed" : "series cards: " + checks + " checks passed");
process.exit(fails ? 1 : 0);
