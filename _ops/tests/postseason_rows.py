# Test for _ops/scripts/postseason_rows.py (the Weeks 15-17 labels the ESPN pull writes to gold).
# No ESPN, no node: a hand-made MAFFL bracket. Run: python3 _ops/tests/postseason_rows.py
import os, sys
from decimal import Decimal, ROUND_HALF_UP
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import postseason_rows as PS

D = lambda x: Decimal(str(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
fmt = lambda x: str(float(D(x)))
who = lambda t: (f"{t} owner", f"{t} owner")
seed = lambda n, t: {"seed": n, "team": t}
G = lambda tier, rnd, typ, po, a, b, game=None, before="0-0": {
    "wk": 15, "tier": tier, "round": rnd, "type": typ, "playoffs": po, "a": a, "b": b, "game": game, "seriesBefore": before}
br = {"games": [
    G("Upper", "Wild Card", "Quarterfinal", True, seed(4, "U4"), seed(5, "U5")),
    G("Upper", "Wild Card", "Quarterfinal", True, seed(3, "U3"), seed(6, "U6")),
    G("Upper", "Relegation Showdown", "Consolation", False, seed(9, "U9"), seed(10, "U10"), game=1),
    G("Lower", "Promotion Showdown", "Consolation", False, seed(3, "L3"), seed(4, "L4"), game=1),
    {"wk": 16, "tier": "Upper", "round": "Semifinal", "type": "Semifinal", "playoffs": True, "a": seed(1, "U1"), "b": None},
]}
exp = PS.expected_games(br, 15)
assert len(exp) == 4, exp   # the semifinal has no opponent yet, so it isn't expected in Week 15

games = [  # (tier, espn_playoff, home, hs, away, as_, decided)
    ("Upper", True, "U5", 120.5, "U4", 101.25, True),
    ("Upper", True, "U3", 99.0, "U6", 99.0, True),           # tie: the higher single starter wins
    ("Upper", False, "U9", 130.0, "U10", 140.0, True),
    ("Upper", False, "U7", 100.0, "U8", 90.0, True),          # ESPN's own pairing: no stakes
    ("Lower", False, "L1", 111.0, PS.GHOST, 80.0, True),      # 👻 game: dropped
]
rows, blocks, flags, notes, labels = PS.post_rows(games, 15, 2026, exp, who, fmt, D, starter_top={"U3": 30.0, "U6": 41.2})
by = {(r[7], r[11]): r for r in rows}
assert not blocks, blocks
assert by[("U5", "U4")][3:5] == ["True", "Quarterfinal"]
assert by[("U6", "U3")][3:5] == ["True", "Quarterfinal"], rows                   # U6 won the tie on 41.2 vs 30.0
assert by[("U10", "U9")][3:5] == ["False", "Consolation"]
assert by[("U7", "U8")][3:5] == ["False", "Consolation"] and "no-stakes" in " ".join(labels)
assert not any(PS.GHOST in (r[7], r[11]) for r in rows) and any("👻" in n for n in notes)
assert len(flags) == 1 and "L3 v L4" in flags[0], flags                         # Lower Promotion Showdown missing on ESPN
assert all(len(r) == 13 for r in rows)

# A tie nobody can break blocks the week; a team twice blocks too.
_, b2, *_ = PS.post_rows([("Upper", True, "U4", 99.0, "U5", 99.0, True)], 15, 2026, exp, who, fmt, D)
assert b2 and "TIE" in b2[0], b2
_, b3, *_ = PS.post_rows([("Upper", True, "U4", 99.0, "U5", 98.0, True), ("Upper", False, "U4", 90.0, "U7", 80.0, True)],
                         15, 2026, exp, who, fmt, D)
assert any("plays twice" in b for b in b3), b3
# Audits keep the winner already in gold, even on a tie.
r4, b4, *_ = PS.post_rows([("Upper", True, "U3", 99.0, "U6", 99.0, True)], 15, 2026, exp, who, fmt, D,
                          gold_winner={frozenset(("U3", "U6")): "U3"})
assert not b4 and r4[0][7] == "U3"
# No bracket: label from ESPN's winners bracket and ask the commissioner.
r5, b5, f5, *_ = PS.post_rows([("Upper", True, "U4", 99.0, "U5", 98.0, True)], 16, 2026, {}, who, fmt, D, fallback=True)
assert r5[0][4] == "Semifinal" and any("CONFIRM" in f for f in f5)
print("postseason_rows OK")
