# _ops/tests — check the app and its backend without the real Google Sheet or ESPN

Cloud sessions can't reach the Apps Script backend or ESPN, so these run the **real** backend code locally against
stand-ins. Use them before every push that touches `lab/` or `_ops/apps-script/`.

| File | What it does |
|---|---|
| `mock.js` | A stand-in backend. Runs the real `logic.js` (+ its `mod_*.js` parts + `daily.js`) with in-memory Google services (Sheet, cache, properties, mail) and a fake ESPN built from repo data: 2026 teams, rosters from the draft CSV, Weeks 1–8 real scores, Week 9 live. Seeds owners, chat, offers, trade block, perks, desk. `node mock.js 8765` serves it on a port; `require("./mock.js").create()` uses it in-process. |
| `regress.js` | Calls every backend action once and prints normalized results. Compare with `regress_expected.txt`. |
| `fixtures/` | Frozen league data for the regression (Week 9, 2026): `weekly.html` data literals, 2026 draft rows, top performers, Credit_Log, registry, schedule, ESPN pull files. `regress.js` reads it (`MAFFL_DATA`), so the regression doesn't drift every Tuesday. Refresh it only on purpose (copy the files in, regenerate `regress_expected.txt`, same commit). `mock.js` / `shoot.py` still use the live repo files. |
| `contract.js` | The REEL data contract: fails if `WEEKS`, `SHORT_NAMES`, `REGISTRY_DATA`, `MAFFL`, `OWNERS_DATA` or the rulebook classes go missing. Runs in CI (`backend-check.yml`), the Pulse robot and credit sync. |
| `postseason_rows.py` | The Weeks 15–17 gold labels the ESPN pull writes (Wild Card/Semifinal/Championship/3rd place vs series and no-stakes games, ties, 👻, missing games). `python3 _ops/tests/postseason_rows.py`. |
| `news.js` | 🗞️🚨 The Tuesday Edition's League chat post and Breaking news (`daily.js`) on the real 2026 playoff field with a made-up Week 17: what counts as decided, when it's too early to say, once each, off-season. `node _ops/tests/news.js`. |
| `regress_expected.txt` | The expected output. Refresh it (in the same commit) only when a behavior change is intended. |
| `signin.js` | 🔐 Google / emailed-code sign-in and claim your team (`mod_signin.js`) on the mock: codes, limits, Google token checks (fake tokeninfo), invite links, desk approve / turn down / unlink. `node _ops/tests/signin.js`. |
| `shoot.py` | Phone screenshots (390×844 @2x, iPhone) of `lab/index.html` against the mock, signed in as Mike (commish). Prints JS errors. |

```
node _ops/tests/regress.js > /tmp/out.txt 2>/dev/null && diff _ops/tests/regress_expected.txt /tmp/out.txt && echo "backend OK"
node _ops/tests/golive_guards.js 2>/dev/null        # health, stuck daily run, old-passphrase switch, robot-failure email, week limits
python3 _ops/scripts/reel_cutover.py check          # Jan 6 switch dry run on a temp copy (writes nothing)
python3 _ops/tests/shoot.py home --tab home            # → /tmp/maffl-shots/home.png
python3 _ops/tests/shoot.py trades --tab team --js 'click("#tseg [data-sub=trades]")'
python3 _ops/tests/shoot.py tour --tab team --tour     # let the first-time tour run
```

Lessons (keep them): test taps by position as well as by code (`document.elementFromPoint`): a hidden layer once ate
every tap while code-level `.click()` tests passed. `--js` with a `;` runs as a function body, so `return` your promise.
