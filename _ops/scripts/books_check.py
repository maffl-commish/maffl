#!/usr/bin/env python3
"""
books_check.py v1.0 -- MAFFL HQ books check (audit 12/16/2026). Read-only: never writes gold or derived data.

One report that says whether the league's books agree with each other, so every credit, dollar and game result can
be traced from the official file to every place it shows. Runs on every data push, every Tuesday and on demand
(.github/workflows/books-check.yml), and posts its one-line result to the commish desk.

  python3 _ops/scripts/books_check.py                 # report to stdout, exit 1 if any check FAILS
  python3 _ops/scripts/books_check.py --season 2026   # season to look at (default: newest season in the matchups)
  python3 _ops/scripts/books_check.py --out _ops/audit/books_check.md   # also save the report

Sections (each line is PASS / FAIL / WARN / INFO):
  1. Credits      Credit_Log (gold) = credits.html table + registry = Owners_Sheet balance; app postings land once.
  2. Games        gold matchups for the season = the newest ESPN pull (OUTPUT 1 + OUTPUT 4 audit rows).
  3. Awards       weekly high scores recounted from gold = issued credits (once issued) = weekly prize counts.
  4. Dues         Dues_Log = prize.html dues rows; next season's dues = $100 minus last season's winnings.
  5. Prizes       prize.csv = prize.html; each season's payouts = the 67/33 pool; one 1st/2nd per tier.
  6. Season close every team has one finish-credit row, the prize placements match the bracket and Division_History has
                  every team's final rank and record (once Week 17 is final).
  7. Housekeeping every owner name resolves; no #N/A or half-blank rows.
  8. Screens      no raw true/false/null/undefined/NaN in the data the app and Pulse show.
FAIL = the books disagree (stop and fix before going live). WARN = tidy-up. INFO = context for the commish.
"""
import argparse, collections, csv, glob, io, json, math, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
D = lambda *p: os.path.join(ROOT, *p)
GHOST = "maffl ghost"
POOL_PER_TEAM = 100
UPPER_SHARE = 0.67
WEEKLY_PRIZE = {"Upper": 20, "Lower": 10}
LAST_REG = 14

# Finish credits by bracket result (rulebook; same table as _ops/scripts/postseason_bracket.js CR and season_close.js)
FINISH_TYPES = {
    "Championship Winner", "Championship Runner-Up", "Playoff Semifinalists", "Playoff Quarterfinalists",
    "Safe (Non-Playoff) - Consolation Winner", "Safe (Non-Playoff) - Consolation Loser",
    "Relegation Showdown Winner", "Relegation Showdown Loser / Consolation Game Winner", "Relegated - Consolation Loser",
    "Automatic Promotion - Consolation Winner", "Automatic Promotion - Consolation Loser",
    "Promotion Showdown Winner", "Promotion Showdown Loser", "Safe (Lower-Tier)",
}

RES = []   # (section, level, text)


def add(sec, lvl, text):
    RES.append((sec, lvl, text))


def key(s):
    return re.sub(r"\s*/\s*", "/", re.sub(r"\s+", " ", str(s or ""))).strip().lower()


def rd(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def num(x):
    try:
        v = float(str(x).replace("$", "").replace(",", "").strip())
        return None if math.isnan(v) else v
    except (TypeError, ValueError):
        return None


def registry():
    out, canon = {}, []
    for r in rd(D("data", "MAFFL_Owner_Registry.csv")):
        canon.append(r)
        for a in [r["canonical_name"]] + (r.get("aliases") or "").split("|"):
            if a.strip():
                out[key(a)] = r["canonical_name"]
    return out, canon


REG, REG_ROWS = registry()


def who(name):
    return REG.get(key(name))


# ---------------------------------------------------------------- 1. Credits
def credits():
    S = "1. Credits"
    log = rd(D("data", "Credit_Log.csv"))
    bal, rows = collections.Counter(), []
    for x in log:
        if (x.get("Approved?") or "").strip() != "Y" or not (x.get("Season") or "").strip():
            continue
        n = num(x.get("Credit +/-"))
        o = who(x["Owner"])
        if n is None or not o:
            continue
        bal[o] += round(n)
        rows.append(x)
    h = open(D("credits.html"), encoding="utf-8").read()
    tab = {}
    for m in re.finditer(r'<tr><td><a href="power-rankings.html">([^<]+)</a></td><td>(-?\d+)</td></tr>', h):
        tab[who(m.group(1)) or m.group(1)] = int(m.group(2))
    m = re.search(r"const REGISTRY_DATA = (\[.*?\n  \]);", h, re.S)
    reg = json.loads(m.group(1)) if m else []
    rb = collections.Counter()
    for x in reg:
        if x.get("approved"):
            rb[who(x["owner"]) or x["owner"]] += x["amount"]
    sheet = {who(x["Owners"]) or x["Owners"]: num(x.get("Current Credit Balance")) for x in rd(D("data", "MAFFL_Owners_Sheet_revised.csv")) if (x.get("Active?") or "").strip() == "Y"}
    active = [r["canonical_name"] for r in REG_ROWS if (r.get("active") or "").strip() == "Y"]
    bad = []
    for o in active:
        want = bal.get(o, 0)
        got = {"credits.html table": tab.get(o), "credits.html registry": rb.get(o, 0), "Owners_Sheet": sheet.get(o)}
        diff = [f"{k} {v}" for k, v in got.items() if v is None or round(v) != want]
        if diff:
            bad.append(f"{o}: official log {want}, " + ", ".join(diff))
    if bad:
        add(S, "FAIL", "Credit balances disagree: " + "; ".join(bad))
    else:
        add(S, "PASS", f"{len(active)} credit balances agree in the official log, credits.html (table and registry) and the Owners sheet.")
    lk = collections.Counter((str(x["Season"]).strip(), who(x["Owner"]), (x["Credit Type"] or "").strip(), round(num(x["Credit +/-"]))) for x in rows if not (x.get("Notes") or "").startswith("Keep this line"))
    rk = collections.Counter((str(x["season"]), who(x["owner"]) or x["owner"], (x.get("creditType") or "").strip(), x["amount"]) for x in reg if x.get("approved") and not str(x.get("notes", "")).startswith("Keep this line"))
    if lk != rk:
        miss, extra = lk - rk, rk - lk
        add(S, "FAIL", f"credits.html registry rows differ from the official log ({sum(miss.values())} missing, {sum(extra.values())} extra): rebuild credits.html (gen-credits.ps1 -Write). " + "; ".join(map(str, list(miss)[:3] + list(extra)[:3])))
    else:
        add(S, "PASS", f"Every approved credit row ({sum(lk.values())}) shows on the credit page exactly once.")
    # app postings: [app L-xxxx] ids land once; a live ledger's rows are all in the log
    ids = collections.Counter(m.group(1) for x in log for m in re.finditer(r"\[app (L-[^\]]+)\]", x.get("Notes") or ""))
    dup = [i for i, c in ids.items() if c > 1]
    add(S, "FAIL" if dup else "PASS", ("App credits posted twice: " + ", ".join(dup)) if dup else f"{len(ids)} app-posted credit rows, none posted twice.")
    for f, mode in [("credit_ledger.json", "live"), ("credit_ledger_test.json", "test")]:
        p = D("_ops", "inbox", f)
        if not os.path.exists(p):
            continue
        try:
            L = json.load(open(p, encoding="utf-8"))
        except Exception as e:
            add(S, "FAIL", f"{f} doesn't read as JSON: {e}")
            continue
        lr = L.get("rows") or []
        if mode == "live":
            missing = [r.get("id") for r in lr if r.get("id") and r["id"] not in ids]
            add(S, "FAIL" if missing else "PASS", (f"{len(missing)} approved app credits are not in the official log yet: run Credit sync. " + ", ".join(missing[:5])) if missing else f"Live ledger: all {len(lr)} app credits are in the official log.")
        else:
            add(S, "INFO", f"Test ledger holds {len(lr)} rows (test runs never post). Credit sync must be switched to live before awards are approved for real.")
    return bal


# ---------------------------------------------------------------- 2. Games
def gold_games(season):
    return [r for r in rd(D("data", "MAFFL_Matchups_Clean.csv")) if (r.get("Year") or "").strip() == str(season)]


def games(season):
    S = "2. Games"
    gold = gold_games(season)
    pulls = sorted(glob.glob(D("_ops", "inbox", f"MAFFL_{season}_Week*_espn.md")), key=lambda p: int(re.search(r"Week(\d+)", p).group(1)))
    if not pulls:
        add(S, "INFO", f"No ESPN pull for {season} in _ops/inbox; games not compared.")
        return gold
    newest = pulls[-1]
    wk_new = int(re.search(r"Week(\d+)", newest).group(1))
    lines = [l for l in open(newest, encoding="utf-8").read().splitlines() if l.startswith(f"{season},") and l.count(",") == 12]
    k = lambda p: (int(p[1]), key(p[7]), key(p[11]), round(float(p[8]), 2), round(float(p[12]), 2))
    ek = {k(l.split(",")) for l in lines}
    weeks = {e[0] for e in ek}
    gk = {k([r[c] for c in ["Year", "Week", "Tier", "Is_Playoffs", "Game_Type", "Winner_Owner", "Winner_Owner_ESPN", "Winner_Team", "Winner_Score", "Loser_Owner", "Loser_Owner_ESPN", "Loser_Team", "Loser_Score"]]) for r in gold if int(r["Week"]) in weeks}
    a, b = sorted(ek - gk), sorted(gk - ek)
    if a or b:
        add(S, "FAIL", f"Gold games differ from the Week {wk_new} ESPN pull: {len(a)} only in ESPN, {len(b)} only in gold. ESPN: {a[:3]} Gold: {b[:3]}")
    else:
        add(S, "PASS", f"{len(gk)} games in Weeks {min(weeks)}–{max(weeks)} match the Week {wk_new} ESPN pull exactly (stat corrections included).")
    gw = {int(r["Week"]) for r in gold}
    nc = sorted(gw - weeks)
    if nc:
        add(S, "INFO", f"Gold weeks not covered by the newest pull: {nc}.")
    return gold


# ---------------------------------------------------------------- 3. Awards
def team_scores(gold, reg_only=True):
    sc = collections.defaultdict(dict)   # (tier) -> {(wk, owner): (score, team)}
    for r in gold:
        wk = int(r["Week"])
        if reg_only and wk > LAST_REG:
            continue
        for side in ("Winner", "Loser"):
            if key(r[side + "_Team"]) == GHOST or key(r[side + "_Owner"]).startswith("maffl ghost"):
                continue
            o = who(r[side + "_Owner"]) or r[side + "_Owner"]
            sc[r["Tier"]][(wk, o)] = (float(r[side + "_Score"]), r[side + "_Team"])
    return sc


def weekly_highs(gold):
    sc = team_scores(gold)
    out = {}
    for tier, m in sc.items():
        for wk in sorted({w for w, _ in m}):
            best = max(v[0] for (w, _), v in m.items() if w == wk)
            out[(tier, wk)] = sorted(o for (w, o), v in m.items() if w == wk and v[0] == best), best
    return out


def awards(season, gold):
    S = "3. Awards"
    highs = weekly_highs(gold)
    ties = [f"{t} Wk {w}" for (t, w), (os_, _) in highs.items() if len(os_) > 1]
    if ties:
        add(S, "WARN", "Tied weekly high scores (rulebook tiebreak needed): " + ", ".join(ties))
    log = [x for x in rd(D("data", "Credit_Log.csv")) if (x.get("Season") or "").strip() == str(season) and (x.get("Approved?") or "").strip() == "Y"]
    issued = collections.defaultdict(list)
    for x in log:
        if (x.get("Credit Type") or "").strip() == "Highest Weekly Score":
            m = re.search(r"(Upper|Lower)-Tier Week (\d+)", x.get("Notes") or "")
            if m:
                issued[(m.group(1), int(m.group(2)))].append(who(x["Owner"]))
    if not issued:
        add(S, "INFO", f"{len(highs)} weekly high-score credits earned in {season}, none issued yet (they post when the commish approves them in To do).")
    else:
        bad = [f"{t} Wk {w}: earned {highs[(t, w)][0]}, issued {issued.get((t, w))}" for (t, w) in sorted(highs) if sorted(issued.get((t, w)) or []) != highs[(t, w)][0]]
        extra = [f"{t} Wk {w}" for (t, w) in issued if (t, w) not in highs]
        if bad or extra:
            add(S, "FAIL", "Weekly high-score credits don't match the games: " + "; ".join(bad + extra))
        else:
            add(S, "PASS", f"All {len(highs)} weekly high-score credits match the games.")
    # Most Team Points: both readings (rulebook question still open, 12/16)
    for reg_only, label in [(True, "regular season"), (False, "whole season")]:
        sc = team_scores(gold, reg_only)
        line = []
        for tier in ("Upper", "Lower"):
            tot = collections.Counter()
            for (_, o), (s, _) in sc.get(tier, {}).items():
                tot[o] += s
            if tot:
                (o1, s1), (o2, s2) = (tot.most_common(2) + [("—", 0)])[:2]
                line.append(f"{tier} {o1} {s1:.2f} (next {o2} {s2:.2f})")
        add(S, "INFO", f"Most Team Points, {label}: " + "; ".join(line))
    return highs


# ---------------------------------------------------------------- 4. Dues and 5. Prizes
def prize_html():
    h = open(D("prize.html"), encoding="utf-8").read()
    m = re.search(r"const MAFFL = (\{.*?\n\});", h, re.S)
    return json.loads(re.sub(r"/\*.*?\*/", "", m.group(1), flags=re.S))


def winnings_by_year():
    win = collections.defaultdict(collections.Counter)
    for r in rd(D("data", "prize.csv")):
        a = num(r.get("Amount"))
        if a is None or not (r.get("Year") or "").strip():
            continue
        win[int(r["Year"])][who(r["Owner"]) or r["Owner"]] += a
    return win


def dues(M):
    S = "4. Dues"
    log = [x for x in rd(D("data", "Dues_Log.csv")) if (x.get("Approved?") or "").strip() == "Y"]
    by = collections.defaultdict(lambda: collections.defaultdict(lambda: {"ob": 0, "pay": 0, "date": "", "method": ""}))
    for x in log:
        y, o, a = int(x["Season"]), who(x["Owner"]) or x["Owner"], num(x["Amount"]) or 0
        d = by[y][o]
        if x["Entry Type"].strip() == "Obligation":
            d["ob"] += a
        elif x["Entry Type"].strip() == "Payment":
            d["pay"] += a
            if x["Date"] >= d["date"]:
                d["date"], d["method"] = x["Date"], x["Method"]
    page = {s["year"]: {who(r["owner"]) or r["owner"]: r for r in s.get("rows", [])} for s in M.get("dues_seasons", [])}
    win = winnings_by_year()
    for y in sorted(by):
        rows, bad = by[y], []
        pg = page.get(y, {})
        for o, d in rows.items():
            owed = max(0, d["ob"] - d["pay"])
            p = pg.get(o)
            if not p:
                bad.append(f"{o} missing on prize.html")
                continue
            if round(p["amount"]) != round(d["ob"]) or round(p.get("owed", 0)) != round(owed) or p.get("status") != ("PAID" if owed <= 0 else "UNPAID"):
                bad.append(f"{o}: log {d['ob']}/{owed} owed, page {p['amount']}/{p.get('owed')} {p.get('status')}")
        bad += [f"{o} on prize.html but not in Dues_Log" for o in pg if o not in rows]
        tot_ob, tot_pay = sum(d["ob"] for d in rows.values()), sum(d["pay"] for d in rows.values())
        if bad:
            add(S, "FAIL", f"{y} dues: prize.html differs from Dues_Log (rebuild with gen-prize.ps1 -Write): " + "; ".join(bad))
        else:
            add(S, "PASS", f"{y} dues: {len(rows)} teams, ${tot_ob:,.0f} assessed, ${tot_pay:,.0f} paid, ${max(0, tot_ob - tot_pay):,.0f} still owed; prize.html matches.")
        # rule: dues = $100 minus last season's winnings; winnings of $100+ cover them (method Prize-<year>)
        if y - 1 in win:
            rb = []
            for o, d in rows.items():
                w = win[y - 1].get(o, 0)
                want = POOL_PER_TEAM if w >= POOL_PER_TEAM else POOL_PER_TEAM - w
                if round(d["ob"]) != round(want):
                    rb.append(f"{o} assessed {d['ob']:.0f}, rule says {want:.0f} ({y - 1} winnings {w:.0f})")
            add(S, "FAIL" if rb else "PASS", (f"{y} dues don't follow the $100-minus-winnings rule: " + "; ".join(rb)) if rb else f"{y} dues follow the rule: $100 minus {y - 1} winnings, covered in full at $100+.")
    for s in M.get("dues_seasons", []):
        if s["year"] not in by and s.get("rows"):
            add(S, "FAIL", f"{s['year']} dues rows on prize.html have no Dues_Log rows behind them.")


def prizes(M, season):
    S = "5. Prizes"
    csvr = [r for r in rd(D("data", "prize.csv")) if (r.get("Year") or "").strip()]
    pk = lambda y, o, era, cat, place, amt: (y, who(o) or o, era, cat, place, round(amt))
    def norm_cat(cat, era, place):
        if cat == "Promotion Showdown" or (cat == "Placement" and era == "Lower-Tier" and place == 3):
            return "Placement", 3
        return cat, place
    a = collections.Counter()
    for r in csvr:
        y = int(r["Year"])
        if y < 2025:
            continue
        pl = int(r["Place"]) if (r.get("Place") or "").strip() else None
        c, pl = norm_cat(r["Prize Category"], r["League/Tier"], pl)
        a[pk(y, r["Owner"], r["League/Tier"], c, pl, num(r["Amount"]))] += 1
    b = collections.Counter()
    for e in M["prize_events"]:
        if e["year"] < 2025:
            continue
        c, pl = norm_cat(e["prize_type"], e["era"], e.get("place"))
        b[pk(e["year"], e["owner"], e["era"], c, pl, e["amount"])] += 1
    if a != b:
        add(S, "FAIL", f"prize.csv and prize.html differ for 2025+: only in prize.csv {list((a - b))[:4]}; only on prize.html {list((b - a))[:4]}")
    else:
        add(S, "PASS", f"prize.csv and prize.html agree on every 2025+ payout ({sum(a.values())} rows).")
    teams_by_year = collections.Counter(int(x["Season"]) for x in rd(D("data", "Dues_Log.csv")) if x["Entry Type"].strip() == "Obligation" and (x.get("Approved?") or "").strip() == "Y")
    years = sorted({k[0] for k in a})
    for y in years:
        rows = [k for k in a.elements() if k[0] == y]
        n = teams_by_year.get(y) or 21
        pool = n * POOL_PER_TEAM
        up_t, lo_t = round(pool * UPPER_SHARE), pool - round(pool * UPPER_SHARE)
        up = sum(k[5] for k in rows if k[2] == "Upper-Tier")
        lo = sum(k[5] for k in rows if k[2] == "Lower-Tier")
        msg = f"{y} prizes: Upper ${up:,} (pool share ${up_t:,}), Lower ${lo:,} (pool share ${lo_t:,}), total ${up + lo:,} of ${pool:,}."
        lvl = "PASS" if abs(up - up_t) <= 2 and abs(lo - lo_t) <= 2 else "FAIL"
        if lvl == "PASS" and (up != up_t or lo != lo_t):
            lvl, msg = "INFO", msg + " The $1–2 gap is rounding of the weekly pool."
        add(S, lvl, msg)
        pl = collections.Counter((k[2], k[4]) for k in rows if k[3] == "Placement")
        need = {("Upper-Tier", 1): 1, ("Upper-Tier", 2): 1, ("Lower-Tier", 1): 1, ("Lower-Tier", 2): 1, ("Lower-Tier", 3): 1}
        wrong = [f"{t} place {p}: {pl.get((t, p), 0)}" for (t, p), c in need.items() if pl.get((t, p), 0) != c]
        div = sum(1 for k in rows if k[3] == "Division")
        if div != 4:
            wrong.append(f"{div} division winners (want 4)")
        add(S, "FAIL" if wrong else "PASS", (f"{y} placements are off: " + "; ".join(wrong)) if wrong else f"{y}: one champion and runner-up per tier, a Lower 3rd place and 4 division winners.")
    if season not in years:
        add(S, "INFO", f"No {season} prizes recorded yet. They're written by the season close step once Week 17 is final.")


# ---------------------------------------------------------------- 6. Season close
def season_close(season, gold, highs):
    S = "6. Season close"
    final = {r["Tier"] for r in gold if int(r["Week"]) == 17}
    log = [x for x in rd(D("data", "Credit_Log.csv")) if (x.get("Season") or "").strip() == str(season) and (x.get("Approved?") or "").strip() == "Y"]
    fin = collections.defaultdict(list)
    for x in log:
        if (x.get("Credit Type") or "").strip() in FINISH_TYPES:
            fin[who(x["Owner"])].append((x["Credit Type"].strip(), round(num(x["Credit +/-"]) or 0)))
    try:
        out = subprocess.run(["node", D("_ops", "scripts", "season_close.js"), str(season), "--json"], capture_output=True, text=True, encoding="utf-8", timeout=120)
        plan = json.loads(out.stdout) if out.returncode == 0 else None
        err = out.stderr.strip()[:300]
    except Exception as e:
        plan, err = None, str(e)
    if plan is None:
        add(S, "WARN", f"Couldn't work out the {season} bracket to compare finishes: {err}")
        return
    if not plan.get("final"):
        add(S, "INFO", f"{season} season isn't final yet ({plan.get('status')}). Finish credits and prizes are checked once Week 17 is in.")
        if fin:
            add(S, "WARN", f"{sum(map(len, fin.values()))} finish-credit rows are already in the log before the season is final: {dict(fin)}")
        return
    want = {who(r["owner"]): (r["type"], r["credits"]) for r in plan["credits"]}
    bad = []
    for o, (t, c) in want.items():
        got = fin.get(o, [])
        if got != [(t, c)]:
            bad.append(f"{o}: want {t} +{c}, log has {got or 'nothing'}")
    bad += [f"{o}: finish rows {v} but no finish in the bracket" for o, v in fin.items() if o not in want]
    add(S, "FAIL" if bad else "PASS", (f"{season} finish credits don't match the bracket: " + "; ".join(bad)) if bad else f"{season}: all {len(want)} teams have exactly one finish-credit row, and each matches the bracket.")
    pz = collections.Counter((who(r["Owner"]) or r["Owner"], r["League/Tier"], r["Prize Category"], (r.get("Place") or "").strip(), round(num(r["Amount"]) or 0)) for r in rd(D("data", "prize.csv")) if (r.get("Year") or "").strip() == str(season))
    pw = collections.Counter((who(r["owner"]) or r["owner"], r["tier"], r["category"], str(r.get("place") or ""), r["amount"]) for r in plan["prizes"])
    if pz != pw:
        add(S, "FAIL", f"{season} prize rows don't match the bracket and weekly highs: missing {list(pw - pz)[:4]}; unexpected {list(pz - pw)[:4]}")
    else:
        add(S, "PASS", f"{season} prize rows match the bracket, division winners and weekly highs ({sum(pw.values())} rows).")
    dh = [r for r in rd(D("data", "MAFFL_Division_History_2005_2025.csv")) if (r.get("Year") or "").strip() == str(season)]
    have = collections.Counter((who(r["Owner"]) or r["Owner"], r["Tier"], r["Division"], (r.get("Division_Rank") or "").strip(), (r.get("W") or "").strip(), (r.get("L") or "").strip(), (r.get("T") or "").strip()) for r in dh)
    need = collections.Counter((who(d["owner"]) or d["owner"], d["tier"], d["division"], str(d["rank"]), str(d["w"]), str(d["l"]), str(d["t"])) for d in plan.get("divisions") or [])
    if have != need:
        add(S, "FAIL", f"{season} Division_History rows don't match the final standings: missing {list(need - have)[:3]}; unexpected {list(have - need)[:3]}")
    else:
        add(S, "PASS", f"{season} Division_History has every team's final division rank and record ({len(dh)} rows).")


# ---------------------------------------------------------------- 7. Housekeeping
def housekeeping():
    S = "7. Housekeeping"
    unk, ph_only = collections.defaultdict(set), collections.defaultdict(set)
    for f, col in [("Credit_Log.csv", "Owner"), ("Dues_Log.csv", "Owner"), ("prize.csv", "Owner")]:
        for r in rd(D("data", f)):
            o = (r.get(col) or "").strip()
            if o and not who(o) and key(o) not in ("#n/a", "totals"):
                placeholder = (r.get("Notes") or "").startswith("Keep this line") and (num(r.get("Credit +/-")) or 0) == 0
                (ph_only if placeholder else unk)[f].add(o)
    for f in list(ph_only):
        ph_only[f] -= unk.get(f, set())
        if not ph_only[f]:
            del ph_only[f]
    add(S, "FAIL" if unk else "PASS", ("Owner names that don't match the registry: " + "; ".join(f"{f}: {sorted(v)}" for f, v in unk.items())) if unk else "Every owner name on a real row of Credit_Log, Dues_Log and prize.csv matches the owner registry.")
    if ph_only:
        add(S, "WARN", "Names not in the owner registry, only on zero-credit placeholder rows: " + "; ".join(f"{f}: {sorted(v)}" for f, v in ph_only.items()) + ". Add them to the registry or drop those rows.")
    log = rd(D("data", "Credit_Log.csv"))
    na = sum(1 for r in log if any((v or "").strip() == "#N/A" for v in r.values()))
    half = sum(1 for r in log if not (r.get("Season") or "").strip() and any((v or "").strip() and (v or "").strip() != "#N/A" for k, v in r.items() if k != "Season"))
    ph = sum(1 for r in log if (r.get("Notes") or "").startswith("Keep this line"))
    nl = sum(1 for r in log if "\n" in (r.get("Owner") or ""))
    if na or half:
        add(S, "INFO", f"Credit_Log keeps {na} empty template rows from the old Google Sheet (#N/A, no season). They count for nothing; the credit robot adds new rows just above them.")
    if ph:
        add(S, "INFO", f"Credit_Log keeps {ph} zero-credit placeholder rows (\"Keep this line…\") so the old Sheet never shows a blank; they add 0.")
    if nl:
        add(S, "INFO", f"{nl} Credit_Log rows split a co-owned team's name over two lines (\"Jon Murello/⏎Rick Simmons\"); they still resolve through the registry.")


# ---------------------------------------------------------------- 8. Screens
RAW = re.compile(r"^\s*(true|false|null|undefined|NaN)\s*$|\bundefined\b|\bNaN\b|\[object Object\]")
WALK = r"""
const fs=require('fs'),vm=require('vm');const out=[];
function walk(v,p){ if(v===null) return; if(typeof v==='number'){ if(!isFinite(v)) out.push(p+' = '+v); return;}
 if(typeof v==='string'){ if(RX.test(v)) out.push(p+' = '+JSON.stringify(v).slice(0,60)); return;}
 if(Array.isArray(v)) return v.forEach((x,i)=>walk(x,p+'['+i+']')); if(typeof v==='object') for(const k in v) walk(v[k],p+'.'+k);}
const RX=/^\s*(true|false|null|undefined|NaN)\s*$|\bundefined\b|\bNaN\b|\[object Object\]/;
const [kind,file]=process.argv.slice(1);const src=fs.readFileSync(file,'utf8');const ctx={window:{}};vm.createContext(ctx);
if(kind==='weeks'){const i=src.indexOf('const WEEKS = ['),j=src.indexOf('\n];',i);vm.runInContext('window.W='+src.slice(i+14,j+3),ctx);walk(ctx.window.W,'WEEKS');}
else{vm.runInContext(src,ctx);for(const k in ctx.window) walk(ctx.window[k],k);}
console.log(JSON.stringify(out));
"""


def screens():
    S = "8. Screens"
    hits = {}
    for kind, f in [("weeks", D("weekly.html")), ("win", D("lab", "weekfacts-data.js")), ("win", D("lab", "vault-data.js"))]:
        if not os.path.exists(f):
            continue
        try:
            r = subprocess.run(["node", "-e", WALK, kind, f], capture_output=True, text=True, encoding="utf-8", timeout=120)
            h = json.loads(r.stdout) if r.returncode == 0 else ["(couldn't read: " + r.stderr.strip()[:120] + ")"]
        except Exception as e:
            h = [f"(couldn't read: {e})"]
        if h:
            hits[os.path.relpath(f, ROOT)] = h
    if hits:
        add(S, "FAIL", "Raw values that would show on a card or list: " + "; ".join(f"{f}: {v[:4]}" for f, v in hits.items()))
    else:
        add(S, "PASS", "No raw true/false/null/undefined/NaN text in the Pulse weeks, week facts or Vault data. The app also blanks any that slip through and logs a 🐞 note on the desk.")


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--season", type=int)
    ap.add_argument("--out")
    a = ap.parse_args()
    season = a.season or max(int(r["Year"]) for r in rd(D("data", "MAFFL_Matchups_Clean.csv")) if (r.get("Year") or "").strip().isdigit())
    credits()
    gold = games(season)
    highs = awards(season, gold)
    M = prize_html()
    dues(M)
    prizes(M, season)
    season_close(season, gold, highs)
    housekeeping()
    screens()
    n = collections.Counter(l for _, l, _ in RES)
    head = f"Books check {season}: " + ("✅ books agree" if not n["FAIL"] else f"❌ {n['FAIL']} check(s) failed") + f" · {n['PASS']} pass" + (f" · {n['WARN']} to tidy" if n["WARN"] else "")
    icon = {"PASS": "✅", "FAIL": "❌", "WARN": "⚠️", "INFO": "ℹ️"}
    lines = [f"# {head}", "", f"Read-only report from `_ops/scripts/books_check.py` (season {season}).", ""]
    sec = None
    for s, l, t in RES:
        if s != sec:
            lines += ["", f"## {s}"]
            sec = s
        lines.append(f"- {icon[l]} **{l}** {t}")
    rep = "\n".join(lines) + "\n"
    sys.stdout.write(rep)
    if a.out:
        os.makedirs(os.path.dirname(os.path.join(ROOT, a.out)) or ".", exist_ok=True)
        open(os.path.join(ROOT, a.out), "w", encoding="utf-8").write(rep)
    gh = os.environ.get("GITHUB_OUTPUT")
    if gh:
        with open(gh, "a", encoding="utf-8") as f:
            f.write(f"summary={head}\nfails={n['FAIL']}\n")
    sys.exit(1 if n["FAIL"] else 0)


if __name__ == "__main__":
    main()
