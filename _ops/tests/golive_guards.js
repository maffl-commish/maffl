// Go-live guards (audit 12/12): daily-run retry stop, health check, passphrases retired (12/17), robot-failure email,
// public week clamp. Runs the REAL backend against the mock. Prints "ok"/"FAIL" lines; exit 1 on any FAIL.
//   node _ops/tests/golive_guards.js 2>/dev/null
process.env.MAFFL_DATA = process.env.MAFFL_DATA || require("path").join(__dirname, "fixtures");
(function () { // same frozen clock as regress.js: Sat 2026-11-07 10:00 AM ET
  const Real = Date, start = Real.UTC(2026, 10, 7, 15, 0, 0), t0 = Real.now(), now = () => start + (Real.now() - t0);
  class FrozenDate extends Real { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
  global.Date = FrozenDate;
})();
const quiet = console.log; console.log = () => {};
const m = require("./mock.js").create({}); const G = (q) => m.get(q), P = (b) => m.post(b);
let fails = 0; const check = (name, cond, extra) => { quiet((cond ? "ok   " : "FAIL ") + name + (cond ? "" : "  " + JSON.stringify(extra || "").slice(0, 300))); if (!cond) fails++; };
const me = { owner: "Mike Murello", pin: m.pins()["Mike Murello"] }; // device token (passphrases retired 12/17)
m.prop("DESK_KEY", "k"); m.tick();
const slot = m.daily().slot(), ago = (min) => new Date(Date.now() - min * 6e4).toISOString();

// 🩺 health: a fresh tick, no daily yet = healthy
let h = G({ action: "health" }); check("health ok after a tick", h.healthy === true && h.dailyStuck === false, h);
// 🛑 a slot that died twice: not healthy, no third try, one alert
m.prop("LAST_DAILY", JSON.stringify({ at: ago(60 * 20), slot: "2026-11-06 pm", ver: "x" }));
m.prop("DAILY_START", JSON.stringify({ slot: slot, at: ago(20), n: 2, why: "tick" }));
const mail0 = m.mail().length;
h = G({ action: "health" }); check("health flags a stuck daily run", h.healthy === false && h.dailyStuck === true, h);
check("health emails the commish once", m.mail().length === mail0 + 1 && /health check failed/.test(m.mail()[m.mail().length - 1].subj), m.mail().slice(-2));
G({ action: "health" }); check("second health check doesn't email again", m.mail().length === mail0 + 1);
let t = m.tick(); check("tick doesn't start the daily run a third time", t.daily && t.daily.error === "stuck", t.daily);
const alerts = () => m.mail().filter((x) => /stopped twice/.test(x.subj)).length;
m.tick(); check("stuck alert sent once", alerts() === 1, alerts());
// one try only (n = 1): the tick tries again
m.prop("DAILY_START", JSON.stringify({ slot: slot, at: ago(20), n: 1, why: "tick" }));
t = m.tick(); check("a slot that died once gets one more try", !(t.daily && t.daily.error === "stuck"), t.daily);
h = G({ action: "health" }); check("healthy again after the daily run finishes", h.healthy === true && h.dailyStuck === false, h);
// a daily run older than 13½ hours = not healthy
m.prop("LAST_DAILY", JSON.stringify({ at: ago(60 * 15), slot: slot, ver: "x" }));
h = G({ action: "health" }); check("an old daily run is not healthy", h.healthy === false && h.dailyStuck === false, h);

// 🔐 passphrases retired (commish 12/17): no passphrase signs in anywhere; signed-in phones keep their device token
const phrase = m.phrases()["Mike Murello"];
check("passphrase sign-in is refused", P({ action: "login", pin: phrase }).ok !== true && P({ action: "login", owner: "Mike Murello", pin: phrase }).ok !== true);
check("a phone holding a passphrase gets no token", P({ action: "summary", owner: "Mike Murello", pin: phrase }).auth === false);
check("a phone holding a device token stays signed in", P(Object.assign({ action: "summary" }, me)).ok === true);
let r = P(Object.assign({ action: "deskact", op: "issue", target: "Ed Peters" }, me)); check("desk can't issue a passphrase", r.ok === false && !r.pin, r);
r = P(Object.assign({ action: "deskact", op: "oldpins", on: true }, me)); check("old-passphrase switch is gone", r.ok === false, r);
m.prop("OLD_PASSPHRASES", "on"); check("even with the old switch on", P({ action: "login", pin: phrase }).ok !== true);
check("passphrase requests are refused", P({ action: "request", owner: "Tony Brooks", note: "x" }).ok === false);
r = P(Object.assign({ action: "desk" }, me)); check("desk has no passphrase lists", r.ok && !r.oldPin && !r.legacyCan && (r.access || []).length === 0, { oldPin: r.oldPin, legacyCan: r.legacyCan, access: r.access });

// 🤖 a failed robot emails the commish (good key only)
const mail1 = m.mail().length;
P({ action: "botpost", key: "k", title: "ESPN weekly pull", text: "failed", status: "fail" });
check("failed robot post emails the commish", m.mail().length === mail1 + 1, m.mail().slice(-1));
P({ action: "botpost", key: "k", title: "Vault data", text: "fine", status: "ok" });
P({ action: "botpost", key: "nope", title: "x", status: "fail" });
check("ok posts and bad keys don't email", m.mail().length === mail1 + 1);

// 🔢 public week numbers outside 1–18 are ignored
const a = G({ action: "live", tier: "U", week: -5 }), b = G({ action: "live", tier: "U" });
check("live week -5 = the current week", JSON.stringify(a) === JSON.stringify(b));
const s1 = G({ action: "summary", week: "zzz" }), s2 = G({ action: "summary" });
check("summary week zzz = no week", JSON.stringify(s1) === JSON.stringify(s2));
console.log = quiet; quiet(fails ? fails + " FAILED" : "all go-live guards pass"); process.exit(fails ? 1 : 0);
