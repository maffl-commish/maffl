# ============================================================
# MAFFL Pulse facts calculator
# VERSION: 0.3 (2026-12-12): postseason. Division seeds use the Division tiebreak (record, credits, division record, points)
#   and Relegation Insurance (Credit_Log, purchase order), like the page. Week 14 lists MAFFL's Week 15 games from the seeds
#   (not ESPN's bracket); Weeks 15-17 add a Postseason section (every game labeled, series, stakes) and next week's MAFFL games
#   from _ops/scripts/postseason_bracket.js; regular-season sections stay as of Week 14.
#   0.2 (2026-10-06): adds Coverage + Story hooks (pulse_history.py). 0.1.1 (2026-09-29): UTF-8 console output for Windows runners. 0.1 — verified: reproduces the published Week 3 object exactly
#
# Computes every NUMBER the weekly Pulse needs, straight from gold, so the drafter
# (Claude, human or robot) writes prose and never does arithmetic:
#   standings (record, season points, streak, credits, sorted by the rulebook tiebreak),
#   all-play, Survivor, credit-award leaders + "since", highest weekly, playoff seeds,
#   and head-to-head history for next week's pairings.
#
# Usage (repo root):  python _ops/scripts/pulse_facts.py 4
#   -> writes _ops/inbox/MAFFL_2026_Week04_facts.md  (and prints it)
# Reads: data/MAFFL_Matchups_Clean.csv (gold, must already contain week N),
#        data/MAFFL_Owners_Sheet_revised.csv (credit balances; they don't move in season),
#        data/MAFFL_Top_Performers_2026.csv, data/MAFFL_Schedule_2026_Upper.csv,
#        _ops/inbox/MAFFL_2026_WeekNN_espn.md (next-week pairings).
# ============================================================
import csv, json, os, re, sys
from collections import defaultdict
from decimal import Decimal, ROUND_HALF_UP

# Windows runners print with a legacy code page that can't show 👻 or →; force UTF-8 output.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

YEAR = 2026
GHOST = "MAFFL Ghost"
LAST_REG = 14
DIVISIONS = {
    "A": ["Bad Attitude Gang", "Marco Clair Kardiac Attack", "South Hills FunShiners"],
    "B": ["Jake's Jagoffs", "The Prodigal Sons", "Mike Vicks Dog Sitting Co."],
    "C": ["Happy Valley Hammer Time", "The Big Bang Theory", "Reilly's Reindeer"],
    "D": ["Hadley's Comets", "Turkey Hat Conglomerate", "Southside Shooters"],
}
UPPER = [t for d in DIVISIONS.values() for t in d]
DIV_OF = {t: d for d, ts in DIVISIONS.items() for t in ts}
# Owner name as the gold CSV writes it -> Owners Sheet name (for credit balances)
SHEET_NAME = {"Brian Murello/ Ron Murello": "Brian Murello / Ron Murello",
              "Jon Murello/ Rick Simmons": "Jon Murello / Rick Simmons",
              "Jon Fetrow/ Casey Trozzo": "Jon Fetrow"}

def D(x): return Decimal(str(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
def f2(x): return f"{D(x):.2f}"
def norm(s): return re.sub(r"\s+", " ", s or "").strip()

def load(path):
    with open(path, encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))

def bracket(root, through):
    """MAFFL postseason bracket with gold results through `through` (postseason_bracket.js)."""
    import subprocess
    out = subprocess.run(["node", os.path.join(root, "_ops", "scripts", "postseason_bracket.js"), str(YEAR), str(through)],
                         capture_output=True, text=True, timeout=60, cwd=root)
    if out.returncode != 0: raise RuntimeError((out.stderr or out.stdout).strip()[-300:])
    return json.loads(out.stdout)

def main(week):
    root = os.getcwd()
    POST = week > LAST_REG
    all_hist = load(os.path.join(root, "data", "MAFFL_Matchups_Clean.csv"))
    games = [r for r in all_hist
             if r["Year"] == str(YEAR) and r["Game_Type"] in ("Regular", "Ghost") and int(r["Week"]) <= min(week, LAST_REG)]
    if not any(int(r["Week"]) == week for r in all_hist if r["Year"] == str(YEAR)):
        raise SystemExit(f"Week {week} isn't in MAFFL_Matchups_Clean.csv yet. Append it (CE-1) first.")
    sheet = {norm(r["Owners"]).replace("/ ", " / ").replace(" /", " /"): r
             for r in load(os.path.join(root, "data", "MAFFL_Owners_Sheet_revised.csv")) if norm(r["Owners"])}
    sheet = {re.sub(r"\s*/\s*", " / ", k): v for k, v in sheet.items()}

    tier_of, owner_of = {}, {}
    for r in games:
        for s in ("Winner", "Loser"):
            tier_of[r[s + "_Team"]] = r["Tier"]; owner_of[r[s + "_Team"]] = r[s + "_Owner"]
    lower = sorted(t for t, tr in tier_of.items() if tr == "Lower" and t != GHOST)

    def credits(team):
        if team == GHOST: return 0
        o = SHEET_NAME.get(owner_of[team], owner_of[team])
        o = re.sub(r"\s*/\s*", " / ", o)
        row = sheet.get(o)
        return int(float(row["Current Credit Balance"])) if row and row["Current Credit Balance"].strip() else 0

    # per-week results
    wk_scores = defaultdict(dict)       # week -> team -> score
    wk_result = defaultdict(dict)       # week -> team -> (W/L/T, opp, margin)
    for r in games:
        w = int(r["Week"]); a, b = r["Winner_Team"], r["Loser_Team"]
        sa, sb = D(r["Winner_Score"]), D(r["Loser_Score"])
        wk_scores[w][a] = sa; wk_scores[w][b] = sb
        res = "T" if sa == sb else "W"
        wk_result[w][a] = (res, b, sa - sb); wk_result[w][b] = ("T" if sa == sb else "L", a, sb - sa)
    weeks = sorted(wk_scores)

    def record_through(k):
        rec = {}
        for t in tier_of:
            w = l = tt = 0; pts = Decimal(0); seq = []
            for wk in weeks:
                if wk > k or t not in wk_result[wk]: continue
                res = wk_result[wk][t][0]; pts += wk_scores[wk][t]; seq.append(res)
                w += res == "W"; l += res == "L"; tt += res == "T"
            streak = 0
            for res in reversed(seq):
                if res == "T": break
                if streak == 0: streak = 1 if res == "W" else -1
                elif (res == "W") == (streak > 0): streak += 1 if streak > 0 else -1
                else: break
            rec[t] = dict(w=w, l=l, t=tt, points=pts, streak=streak, credits=credits(t))
        return rec

    rec = record_through(week)
    key = lambda t: (-rec[t]["w"], -rec[t]["credits"], -rec[t]["points"])   # rulebook: record -> credits -> points

    # all-play (real teams only, within tier)
    allplay = {}
    for t in tier_of:
        if t == GHOST: continue
        peers = [p for p in tier_of if tier_of[p] == tier_of[t] and p not in (t, GHOST)]
        w = l = 0
        for wk in weeks:
            if t not in wk_scores[wk]: continue
            for p in peers:
                if p in wk_scores[wk]:
                    w += wk_scores[wk][t] > wk_scores[wk][p]; l += wk_scores[wk][t] < wk_scores[wk][p]
        allplay[t] = (w, l)

    # Survivor: each week the single lowest real score among active teams goes out
    surv = {}
    for tier, pool in (("Upper", UPPER), ("Lower", lower)):
        active, out = list(pool), []
        for wk in weeks:
            cands = [t for t in active if t in wk_scores[wk]]
            if len(active) <= 1 or not cands: break
            low = min(cands, key=lambda t: wk_scores[wk][t])
            ties = [t for t in cands if wk_scores[wk][t] == wk_scores[wk][low]]
            out.append((wk, low, wk_scores[wk][low], ties if len(ties) > 1 else None))
            active.remove(low)
        surv[tier] = (active, out)

    # credit-award leaders with "since" (leader after each week; since = start of current run)
    def leaders(fn):
        hist = [(k, fn(k)) for k in weeks]
        cur = hist[-1][1]; since = hist[-1][0]
        for k, v in reversed(hist):
            if v and cur and v[0] == cur[0]: since = k
            else: break
        return cur, since
    def most_points(tier):
        def f(k):
            r = record_through(k); pool = [t for t in r if tier_of[t] == tier and t != GHOST]
            t = max(pool, key=lambda t: r[t]["points"]); return (t, r[t]["points"])
        return leaders(f)
    def blowout(tier):
        def f(k):
            best = None
            for wk in weeks:
                if wk > k: continue
                for t, (res, opp, m) in wk_result[wk].items():
                    if res == "W" and t != GHOST and tier_of[t] == tier and (best is None or m > best[1]):
                        best = (t, m, opp, wk)
            return best
        return leaders(f)
    top3_path = os.path.join(root, "data", "MAFFL_Top_Performers_2026.csv")
    top3 = [r for r in load(top3_path) if r["Year"] == str(YEAR)] if os.path.exists(top3_path) else []
    ind_high, ind_nostakes = {}, {}
    # Postseason: Individual High counts playoff, consolation, promotion and relegation games (Credit Overview),
    # so only MAFFL bracket games; a bigger score in an ESPN no-stakes game is listed for the commissioner to rule on.
    mteams = None
    if POST:
        mteams = {g[s]["team"] for g in bracket(root, week)["games"] if g["wk"] == week and g["a"] and g["b"] for s in ("a", "b")}
    for tier in ("Upper", "Lower"):
        r1 = [r for r in top3 if r["Tier"] == tier and r["Rank"] == "1" and int(r["Week"]) == week]
        mine = [r for r in r1 if mteams is None or r["Team"] in mteams]
        if mine:
            mx = max(D(r["Points"]) for r in mine)
            ind_high[tier] = [(r["Player"], r["Team"], r["Points"]) for r in mine if D(r["Points"]) == mx]
        other = [r for r in r1 if mteams is not None and r["Team"] not in mteams]
        if other and (not mine or max(D(r["Points"]) for r in other) > max(D(r["Points"]) for r in mine)):
            mo = max(D(r["Points"]) for r in other)
            ind_nostakes[tier] = [(r["Player"], r["Team"], r["Points"]) for r in other if D(r["Points"]) == mo]

    # seeds (same rules as the page and lab/playoff-engine.js)
    def div_pct(t):     # division record: regular-season games against the other two teams in the division
        w = g = 0
        for wk in weeks:
            res = wk_result[wk].get(t)
            if res and res[1] in DIVISIONS[DIV_OF[t]] and res[1] != t:
                g += 1; w += 1 if res[0] == "W" else 0.5 if res[0] == "T" else 0
        return w / g if g else 0
    div_key = lambda t: (-rec[t]["w"], -rec[t]["credits"], -div_pct(t), -rec[t]["points"])   # Division tiebreak
    div_rank = {d: sorted(ts, key=div_key) for d, ts in DIVISIONS.items()}
    winners = sorted([v[0] for v in div_rank.values()], key=key)
    rest = sorted([t for t in UPPER if t not in winners], key=key)
    upper_seeds = winners + rest
    insured = []        # Relegation Insurance: insured non-playoff teams take #7 down, in purchase order (Credit_Log row order)
    cl = os.path.join(root, "data", "Credit_Log.csv")
    for r in (load(cl) if os.path.exists(cl) else []):
        if r.get("Season") == str(YEAR) and (r.get("Approved?") or "").strip() == "Y" and \
                re.search("insurance", (r.get("Credit Type") or "") + " " + (r.get("Notes") or ""), re.I) and r.get("Team") in upper_seeds[6:] \
                and r["Team"] not in insured:
            insured.append(r["Team"])
    if insured:
        upper_seeds = upper_seeds[:6] + insured + [t for t in upper_seeds[6:] if t not in insured]
    lower_seeds = sorted(lower, key=key)

    # next week pairings (from the ESPN pull report) + head-to-head history
    pairs = {"Upper": [], "Lower": []}
    inbox = os.path.join(root, "_ops", "inbox", f"MAFFL_{YEAR}_Week{week:02d}_espn.md")
    if os.path.exists(inbox):
        txt = open(inbox, encoding="utf-8").read()
        m = re.search(r"## OUTPUT 5.*?\n(.*?)(?:\nUpper vs schedule|\nSTATUS|\Z)", txt, re.S)
        tier = None
        for line in (m.group(1).splitlines() if m else []):
            if line.startswith("**Upper"): tier = "Upper"
            elif line.startswith("**Lower"): tier = "Lower"
            elif line.startswith("- ") and " at " in line and tier:
                a, h = line[2:].split(" at ", 1); pairs[tier].append((a.strip(), h.strip()))
    post_info, pair_label = [], {}
    if week >= LAST_REG:
        # Postseason games come from the MAFFL bracket, never ESPN's (the commish sets ESPN's games on Tuesday)
        pairs = {"Upper": [], "Lower": []}
        if week == LAST_REG:
            U, Lw = upper_seeds, lower_seeds
            nxt = [("Upper", U[3], U[4], "Wild Card (#4 v #5), winner plays #1 in Week 16"),
                   ("Upper", U[2], U[5], "Wild Card (#3 v #6), winner plays #2 in Week 16"),
                   ("Upper", U[6], U[7], "Consolation series #7 v #8, Game 1 (winner 7th +5 CR, loser 8th +4 CR)"),
                   ("Upper", U[8], U[9], "Relegation Showdown #9 v #10, Game 1 (winner stays in Upper +3 CR, loser goes down +1 CR)"),
                   ("Upper", U[10], U[11], "Consolation series #11 v #12, Game 1 (both relegated; winner +1 CR)"),
                   ("Lower", Lw[0], Lw[1], "Promotion Consolation #1 v #2, Game 1 (both move up; winner takes the Lower title +15 CR, loser +12 CR)"),
                   ("Lower", Lw[2], Lw[3], "Promotion Showdown #3 v #4, Game 1 (winner moves up +10 CR, loser stays in Lower +8 CR)")]
            for tier, hi, lo, lab in nxt:
                pairs[tier].append((lo, hi)); pair_label[(lo, hi)] = lab
            post_info.append("Byes: #1 " + U[0] + ", #2 " + U[1] + " (they play the Wild Card winners in Week 16). "
                             "Lower #5 and below: season over, +5 CR each (safe).")
        elif week < 17:
            try:
                br = bracket(root, week)
                for g in br["games"]:
                    if g["wk"] != week + 1: continue
                    if not (g["a"] and g["b"]):
                        post_info.append(f"Week {week + 1} {g['round']}: {(g['a'] or {}).get('team') or g['aWait']} v "
                                         f"{(g['b'] or {}).get('team') or g['bWait']} (not set yet)"); continue
                    lab = g["round"] + (f", Game {g['game']} (series {g['seriesBefore']})" if g.get("game") else "") + \
                          f" (#{g['a']['seed']} v #{g['b']['seed']})" + (f" · {g['stakes']}" if g.get("stakes") else "")
                    pairs[g["tier"]].append((g["b"]["team"], g["a"]["team"])); pair_label[(g["b"]["team"], g["a"]["team"])] = lab
            except Exception as e:
                post_info.append(f"⚠️ The MAFFL bracket couldn't be built ({e}); say so in the summary and skip matchupPreviews.")
    # owner identity across years via the Owner Registry aliases (e.g. "Jon Fetrow" == "Jon Fetrow/ Casey Trozzo")
    slash = lambda o: re.sub(r"\s*/\s*", "/", norm(o)).lower()
    alias_to_id = {}
    for r in load(os.path.join(root, "data", "MAFFL_Owner_Registry.csv")):
        for a in [r["canonical_name"]] + r["aliases"].split("|"):
            if a.strip(): alias_to_id[slash(a)] = r["owner_id"]
    def owner_key(o): return alias_to_id.get(slash(o), slash(o))
    def h2h(a, b):
        ka, kb = owner_key(owner_of.get(a, a)), owner_key(owner_of.get(b, b))
        return [r for r in all_hist if {owner_key(r["Winner_Owner"]), owner_key(r["Loser_Owner"])} == {ka, kb}]

    # ------------------------------------------------------------ output
    L = [f"# MAFFL {YEAR} Week {week} — Pulse facts (computed from gold)",
         f"Source: pulse_facts.py v0.2. Numbers only; copy them exactly. Sort order = rulebook tiebreak (record → credits → points).\n"]
    L.append("## Standings (season totals through this week)" if not POST else
             f"## Standings (FINAL regular season, through Week {LAST_REG}; the postseason doesn't change them: copy them unchanged)")
    for d, ts in div_rank.items():
        L.append(f"**Upper Div {d}**")
        for t in ts:
            r = rec[t]; ap = allplay[t]
            L.append(f"- {t} · {r['w']}-{r['l']}" + (f"-{r['t']}" if r['t'] else "") +
                     f" · points {f2(r['points'])} · streak {r['streak']:+d} · credits {r['credits']} · all-play {ap[0]}-{ap[1]}")
    L.append("**Lower** (👻 always listed last on the page)")
    for t in lower_seeds + [GHOST]:
        r = rec[t]; ap = allplay.get(t)
        L.append(f"- {t} · {r['w']}-{r['l']}" + (f"-{r['t']}" if r['t'] else "") +
                 f" · points {f2(r['points'])} · streak {r['streak']:+d} · credits {r['credits']}" +
                 (f" · all-play {ap[0]}-{ap[1]}" if ap else ""))
    if POST:
        try:
            br = bracket(root, week)
            L.append(f"\n## Postseason after Week {week} (MAFFL bracket; the page's 🏆 Postseason Center builds itself, this is for prose)")
            L.append("Final Upper seeds: " + " · ".join(f"{s['seed']} {s['team']}" for s in br["seeds"]["Upper"]))
            L.append("Final Lower seeds: " + " · ".join(f"{s['seed']} {s['team']}" for s in br["seeds"]["Lower"]))
            L.append(f"**This week's MAFFL games (Week {week})**")
            for g in [g for g in br["games"] if g["wk"] == week and g["a"] and g["b"]]:
                r = g["result"]
                res = (f"{r['winner']} {f2(r['ws'])} def. {r['loser']} {f2(r['ls'])}"
                       + (" (tied; won on the higher single starter)" if float(r['ws']) == float(r['ls']) else "")
                       if isinstance(r, dict) else
                       "⚠️ NOT IN GOLD (ESPN didn't have this game): don't write a result for it; say so in the summary")
                tag = g["round"] + (f", Game {g['game']}" if g.get("game") else "")
                L.append(f"- {g['tier']} · {tag} (#{g['a']['seed']} {g['a']['team']} v #{g['b']['seed']} {g['b']['team']}): {res}"
                         + (f" · stakes: {g['stakes']}" if g.get("stakes") else ""))
            L.append("**Series after this week** (best of 3, first to 2)")
            for sr in br["series"]:
                st = (f"{sr['winner']} wins it {sr['score'] if sr['a']['team'] == sr['winner'] else sr['score'][::-1]}" if sr["done"]
                      else f"#{sr['a']['seed']} {sr['a']['team']} {sr['score']} #{sr['b']['seed']} {sr['b']['team']}"
                      + (" · Game 3 next week decides it" if sr["score"] == "1-1" else ""))
                L.append(f"- {sr['tier']} · {sr['name']}: {st}")
            if br.get("champion"): L.append(f"🏆 {YEAR} champion: {br['champion']}")
            matched = {frozenset((g['a']['team'], g['b']['team'])) for g in br["games"] if g["wk"] == week and g["a"] and g["b"]}
            extra = [r for r in all_hist if r["Year"] == str(YEAR) and int(r["Week"]) == week
                     and frozenset((r["Winner_Team"], r["Loser_Team"])) not in matched]
            if extra:
                L.append("**No-stakes games** (ESPN paired these teams; nothing rides on them, a one-line result note each is enough)")
                L += [f"- {r['Tier']}: {r['Winner_Team']} {r['Winner_Score']} def. {r['Loser_Team']} {r['Loser_Score']}" for r in extra]
        except Exception as e:
            L.append(f"\n## Postseason\n⚠️ The MAFFL bracket couldn't be built ({e}). Say so in the summary.")
    else:
        L.append("\n## Playoff picture (page builds this itself; for prose only)")
        L.append("Upper seeds: " + " · ".join(f"{i+1} {t}" + (" (div)" if i < 4 else " (WC)" if i < 6 else "") for i, t in enumerate(upper_seeds)))
        L.append(f"Upper relegation spots (11–12): {upper_seeds[10]}, {upper_seeds[11]}")
        L.append("Lower order: " + " · ".join(f"{i+1} {t}" for i, t in enumerate(lower_seeds)) + "  (promotion line = top 2)")
        if insured: L.append("Relegation Insurance (lifted to #7 down, purchase order): " + ", ".join(insured))
    L.append("\n## Survivor")
    for tier in ("Upper", "Lower"):
        active, out = surv[tier]
        L.append(f"**{tier}** — {len(active)} alive: " + ", ".join(active))
        for wk, t, s, ties in reversed(out):
            L.append(f"- Week {wk}: {t} out with {f2(s)}" + ("  ⚠️ TIE for lowest: " + ", ".join(ties) if ties else ""))
        if out and out[-1][0] == week:
            wk_real = sorted((wk_scores[week][t], t) for t in active + [out[-1][1]] if t in wk_scores[week])
            if len(wk_real) > 1: L.append(f"  margin: {out[-1][1]} was {f2(wk_real[1][0] - wk_real[0][0])} behind {wk_real[1][1]}")
    if POST: L.append(f"\n(Survivor and every Credit Tracker award except Individual High are final as of Week {LAST_REG}: copy them unchanged "
                      "from last week's object. Individual High still counts postseason games.)")
    L.append("\n## Credit Tracker leaders (status 'leading' until the award is mathematically locked)")
    for tier in ("Upper", "Lower"):
        (t, pts), since = most_points(tier)
        L.append(f"- Most Team Points Scored — {tier}: {t} · {f2(pts)} through Wk {week} · since {since}")
    for tier in ("Upper", "Lower"):
        (t, m, opp, wk), since = blowout(tier)
        L.append(f"- Largest Blowout Victory — {tier}: {t} · {f2(m)} over {'👻' if opp == GHOST else opp} (Wk {wk}) · since {since}")
    for tier in ("Upper", "Lower"):
        h = ind_high.get(tier)
        L.append(f"- Individual high THIS WEEK — {tier}" + (" (MAFFL postseason games only)" if POST else "") + ": "
                 + ("; ".join(f"{p}, {t}, {pts}" for p, t, pts in h) if h else "n/a") +
                 "  → compare with last week's creditTracker value; the season leader changes only if this is higher."
                 " Real player points: a Double Player Bonus never counts toward Individual High (commish ruling 12/13/2026).")
        if ind_nostakes.get(tier):
            L.append(f"  ⚠️ Higher in an ESPN no-stakes game: " + "; ".join(f"{p}, {t}, {pts}" for p, t, pts in ind_nostakes[tier])
                     + ". It doesn't count unless the commissioner says so: don't use it, ask in the summary.")
    L.append("\n## Highest weekly score this week")
    if POST: L.append("- Regular season over: no entry this week; carry highestWeekly unchanged.")
    for tier in (() if POST else ("Upper", "Lower")):
        pool = [(s, t) for t, s in wk_scores[week].items() if t != GHOST and tier_of[t] == tier]
        s, t = max(pool); L.append(f"- {tier}: {t} · {f2(s)}")
    if not POST: L.append("\n## This week's games (winner first) with context")
    for tier in (() if POST else ("Upper", "Lower")):
        for t, (res, opp, m) in sorted(wk_result[week].items(), key=lambda kv: -wk_scores[week][kv[0]]):
            if tier_of[t] != tier or res != "W": continue
            L.append(f"- {tier}: {t} {f2(wk_scores[week][t])} def. {opp} {f2(wk_scores[week][opp])} · margin {f2(m)}")
    L.append(f"\n## Week {week + 1} pairings + head-to-head (all MAFFL history, by owner)")
    if week >= LAST_REG:
        L.append(f"_Postseason: MAFFL's Week {week + 1} games from the bracket (away = lower seed). The ESPN pull's OUTPUT 5 may still show "
                 f"ESPN's own bracket, so don't use it. Each line names the round and what rides on it._" if week < 17 else "Season over.")
        L += post_info
    if not any(pairs.values()) and week < LAST_REG: L.append("(no pairings found in the ESPN pull report)")
    for tier in ("Upper", "Lower"):
        for a, h in pairs[tier]:
            if GHOST in (a, h):
                L.append(f"- {tier}: {a} at {h} · 👻 game"); continue
            rows = h2h(a, h)
            ka = owner_key(owner_of.get(a, a))
            reg = [r for r in rows if r["Game_Type"] == "Regular"]
            po = [r for r in rows if r["Game_Type"] not in ("Regular", "Consolation", "Ghost")]
            aw = sum(owner_key(r["Winner_Owner"]) == ka for r in reg)
            streak_team, streak_n = None, 0
            for r in sorted(reg, key=lambda r: (int(r["Year"]), int(r["Week"])), reverse=True):
                wn = r["Winner_Team"] if owner_key(r["Winner_Owner"]) == ka else "other"
                if streak_team is None: streak_team, streak_n = wn, 1
                elif wn == streak_team: streak_n += 1
                else: break
            same_div = tier == "Upper" and DIV_OF.get(a) == DIV_OF.get(h)
            last = max(rows, key=lambda r: (int(r["Year"]), int(r["Week"]))) if rows else None
            L.append(f"- {tier}: {a} at {h}" + (f" · {pair_label[(a, h)]}" if (a, h) in pair_label else "") +
                     (f" · Div {DIV_OF[a]} game" if same_div and week < LAST_REG else "") +
                     f" · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) {a} {aw + sum(owner_key(r['Winner_Owner']) == ka for r in po)}–{len(reg) + len(po) - aw - sum(owner_key(r['Winner_Owner']) == ka for r in po)} {h}" +
                     f" · regular season {a} {aw}–{len(reg) - aw} {h}" +
                     (f" · current regular-season streak: {'%s' % (a if streak_team != 'other' else h)} ×{streak_n}" if reg else " · first meeting") +
                     (" · playoff meetings: " + "; ".join(f"{r['Year']} {r['Game_Type']} won by {r['Winner_Team']} {r['Winner_Score']}-{r['Loser_Score']}" for r in po) if po else "") +
                     (f" · last meeting {last['Year']} Wk {last['Week']} ({last['Game_Type']}): {last['Winner_Team']} {last['Winner_Score']}-{last['Loser_Score']}" if last else ""))
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from pulse_history import history_sections
        L.append(history_sections(root, YEAR, min(week, LAST_REG), owner_key))
    except Exception as e:      # history is a bonus: never let it block the week
        L.append(f"\n## Story hooks\n(history hooks failed: {type(e).__name__}: {e})")
    out = "\n".join(L) + "\n"
    dest = os.path.join(root, "_ops", "inbox", f"MAFFL_{YEAR}_Week{week:02d}_facts.md")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "w", encoding="utf-8").write(out)
    print(out)

if __name__ == "__main__":
    if len(sys.argv) < 2: raise SystemExit("Usage: python _ops/scripts/pulse_facts.py <week>")
    main(int(sys.argv[1]))
