// 📥 Desk-only mode check (commish 11/24): node _ops/tests/desk_mode.js  → prints PASS or the first failure.
// Runs the real backend in REEL_MODE "desk" against the mock: clean slate, no owner posts, Ghost email. The headline pick is gone (12/29).
process.env.MAFFL_DATA = process.env.MAFFL_DATA || require("path").join(__dirname, "fixtures");
const m = require("./mock.js").create({ mode: "desk" });
const ok = (c, msg) => { if (!c) { console.log("FAIL:", msg); process.exit(1); } console.log("ok  ", msg); };
const me = { owner: "Mike Murello", pin: m.pins()["Mike Murello"] }; // device token (passphrases retired 12/17)
const rows = (n) => (m.sheet(n) || []).slice(1).filter((r) => r.join("") !== "");
m.prop("DESK_KEY", "k");
ok(rows("Offers").length + rows("Chat").length > 0, "mock starts with test offers / chat");
const sum = m.post(Object.assign({ action: "summary" }, me)); ok(sum.mode === "desk", "summary says mode desk");
const t1 = m.tick(); ok(t1.ok, "tick runs");
ok(rows("Offers").length === 0 && rows("Perks").length === 0, "clean slate: offers + perks gone");
const chat = rows("Chat"); ok(chat.length >= 1 && chat.every((r) => r[2] === "desk"), "clean slate: only the fresh desk note is left (" + chat.length + ")");
m.tick(); ok(rows("Chat").length === chat.length, "clean slate runs once");
const d = m.post(Object.assign({ action: "desk" }, me)); ok(d.ok && d.mode === "desk", "desk answers in desk mode");
// 📰 The Pulse headline pick is gone (commish 12/29): nothing stores options, emails, or asks him to pick
const before = m.mail().length;
ok(m.post({ action: "pulseopts", key: "k", week: 11, options: [{ headline: "A" }, { headline: "B" }] }).ok === false, "headline options are refused");
ok(m.mail().length === before, "no headline email");
ok(!("pulse" in m.post(Object.assign({ action: "desk" }, me))), "desk has no headline pick");
["pulsepick", "pulsekeep"].forEach((op) => ok(m.post(Object.assign({ action: "deskact", op, week: 11, pick: 1 }, me)).ok === false, op + " is refused"));
const notDesk = rows("Chat").filter((r) => r[2] !== "desk"); ok(notDesk.length === 0, "nothing posted outside the desk room");
console.log("PASS");
