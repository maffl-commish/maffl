# ============================================================
# MAFFL postseason rows (Weeks 15-17) for the ESPN pull: labels each ESPN game the way gold does.
# VERSION: 0.1.0 (2026-12-12): first version (commish 12/12 "Push and check 15-17").
#
# ESPN's own bracket can't express MAFFL's postseason, so the commish sets each week's games from the desk
# (Postseason plan) and ESPN slots MAFFL doesn't need get the leftover teams ("no-stakes" games).
# The MAFFL bracket comes from _ops/scripts/postseason_bracket.js (seeds from the Week 14 Pulse standings,
# results from gold), so the labels match the Postseason Center:
#   Wild Card = Quarterfinal, Semifinal, Championship, 3rd place = ThirdPlace   (Is_Playoffs True)
#   every best-of-3 series game and every no-stakes game = Consolation           (Is_Playoffs False)
# Ghost games are dropped (no par in the postseason). A tied postseason game goes to the higher single
# starter score (rulebook); if that ties too the week is BLOCKED.
# Pure functions plus one node call; maffl_espn_pull.py imports this. Test: _ops/tests/postseason_rows.py
# ============================================================
import json, os, subprocess
from decimal import Decimal

LAST_REG = 14
GHOST = "MAFFL Ghost"


def run_bracket(year, through, root=None):
    """The MAFFL bracket with gold results through `through` (dict from postseason_bracket.js)."""
    root = root or os.getcwd()
    script = os.path.join(root, "_ops", "scripts", "postseason_bracket.js")
    out = subprocess.run(["node", script, str(year), str(through)], capture_output=True, text=True, timeout=60, cwd=root)
    if out.returncode != 0:
        raise RuntimeError((out.stderr or out.stdout).strip().splitlines()[-1] if (out.stderr or out.stdout).strip() else "node failed")
    return json.loads(out.stdout)


def expected_games(br, week):
    """MAFFL games for `week` whose two teams are known: {(tier, frozenset(teams)): game}."""
    exp = {}
    for g in br.get("games", []):
        if g["wk"] == week and g.get("a") and g.get("b"):
            exp[(g["tier"], frozenset((g["a"]["team"], g["b"]["team"])))] = g
    return exp


def describe(g):
    """Short label for the report: 'Wild Card (#4 v #5)', 'Relegation Showdown, Game 2 (series 1-0)'."""
    seeds = f"#{g['a']['seed']} v #{g['b']['seed']}"
    if g.get("game"):
        return f"{g['round']}, Game {g['game']} ({seeds}, series {g['seriesBefore']} before this game)"
    return f"{g['round']} ({seeds})"


def post_rows(week_games, wk, year, expected, who, fmt, D, starter_top=None, gold_winner=None, fallback=False):
    """Gold rows for one postseason week.
    week_games: [(tier, espn_playoff, home, hs, away, as_, decided)] from the pull.
    expected: expected_games(...) for this week, or {} with fallback=True (labels from ESPN's winners bracket).
    starter_top: {team: top starter points} for the week (tiebreak); gold_winner: {frozenset: winner} for audits.
    Returns rows, blocks, flags, notes, labels (list of report lines)."""
    rows, blocks, flags, notes, labels = [], [], [], [], []
    seen = set()
    for tier in ("Upper", "Lower"):
        for (t, po, hk, hs, ak, as_, dec) in [g for g in week_games if g[0] == tier]:
            if GHOST in (hk, ak):
                notes.append(f"Week {wk}: {hk if ak == GHOST else ak} vs 👻 on ESPN is a no-stakes game; not added to gold (no 👻 par in the postseason).")
                continue
            for k in (hk, ak):
                if k in seen: blocks.append(f"[POSTSEASON: {k} plays twice in week {wk}]")
                seen.add(k)
            pair = frozenset((hk, ak))
            if D(hs) != D(as_):
                w, ws, l, ls = (hk, hs, ak, as_) if D(hs) > D(as_) else (ak, as_, hk, hs)
                how = ""
            else:
                tb = None
                if gold_winner and pair in gold_winner:
                    tb = gold_winner[pair]
                elif starter_top and hk in starter_top and ak in starter_top and starter_top[hk] != starter_top[ak]:
                    tb = hk if starter_top[hk] > starter_top[ak] else ak
                if tb is None:
                    blocks.append(f"[TIE: {hk} vs {ak}, week {wk}: equal scores and no starter tiebreak]")
                    tb = hk
                w, ws, l, ls = (hk, hs, ak, as_) if tb == hk else (ak, as_, hk, hs)
                how = f" · TIED {fmt(hs)}, {w} wins on the higher single starter"
                if starter_top and w in starter_top and l in starter_top:
                    how += f" ({fmt(starter_top[w])} to {fmt(starter_top[l])})"
                notes.append(f"Week {wk}: {w} vs {l} tied; {w} advances on the starter tiebreak.")
            g = expected.get((tier, pair))
            if g:
                gtype, gpo, what = g["type"], g["playoffs"], describe(g)
            elif fallback and po:
                gtype = {15: "Quarterfinal", 16: "Semifinal", 17: "Championship"}.get(wk, "Consolation") if tier == "Upper" else "Consolation"
                gpo = gtype != "Consolation"
                what = f"ESPN winners bracket ({gtype}) [CONFIRM POSTSEASON LABELS]"
            else:
                gtype, gpo, what = "Consolation", False, "no-stakes game (not part of MAFFL's postseason)"
            rows.append([str(year), str(wk), tier, str(gpo), gtype, *who(w), w, fmt(ws), *who(l), l, fmt(ls)])
            labels.append(f"- {tier}: {w} {fmt(ws)} def. {l} {fmt(ls)} · {gtype} · {what}{how}")
    if not fallback:
        got = {(r[2], frozenset((r[7], r[11]))) for r in rows}
        for key, g in expected.items():
            if key not in got:
                flags.append(f"[POSTSEASON GAME MISSING ON ESPN: week {wk} {g['tier']} {describe(g)}: "
                             f"{g['a']['team']} v {g['b']['team']}] Its result can't reach the Postseason Center.")
    else:
        flags.append(f"[CONFIRM POSTSEASON LABELS] week {wk}: the MAFFL bracket couldn't be built, so labels follow ESPN's bracket.")
    return rows, blocks, flags, notes, labels
