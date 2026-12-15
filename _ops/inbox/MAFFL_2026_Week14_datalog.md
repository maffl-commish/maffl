# Week 14 data log (robot, Windows runner)

### Append week to gold (ingest_week.py)
```
Appended week 14: 11 matchup rows (CRLF) · 63 top-performer rows (CRLF) · score_sum 3401.46
Stat corrections reported for earlier weeks: 5  → applied next by apply_corrections.py
```  exit 0

### Apply ESPN stat corrections to earlier weeks (apply_corrections.py)
```
# Week 14 — stat corrections applied to gold (robot)
Applied: 5 score change(s) in 5 row(s) · winner flips: 0
- Week 13 · Upper · Hadley's Comets 106.66 → 105.66 (vs Bad Attitude Gang, result unchanged)
- Week 13 · Upper · Jake's Jagoffs 153.98 → 152.98 (vs The Prodigal Sons, result unchanged)
- Week 13 · Upper · The Big Bang Theory 106.46 → 105.96 (vs Happy Valley Hammer Time, result unchanged)
- Week 13 · Lower · The V-Unit 68.60 → 68.10 (vs Fightin Ferrets, result unchanged)
- Week 13 · Lower · MAFFL Ghost 123.54 → 123.48 (vs Camp Kes, result unchanged)
👻 par changes: Week 13 123.54 → 123.48 — LM: re-enter in ESPN
```  exit 0

### CE-1 generator, check (expect 1 = additions)
```
  corrected NoConsolation: 2026,13,Upper,False,Regular,Mike Murello,Michael Murello,Bad Attitude Gang,164.04,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,106.66 -> 2026,13,Upper,False,Regular,Mike Murello,Michael Murello,Bad Attitude Gang,164.04,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,105.66
  corrected NoConsolation: 2026,13,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,153.98,Jon Murello/ Rick Simmons,Jon Murello / Rick Simmons,The Prodigal Sons,121.74 -> 2026,13,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,152.98,Jon Murello/ Rick Simmons,Jon Murello / Rick Simmons,The Prodigal Sons,121.74
  corrected NoConsolation: 2026,13,Upper,False,Regular,Tony Trozzo,Tony Trozzo,Happy Valley Hammer Time,141.24,Dan Reilly,Daniel Reilly,The Big Bang Theory,106.46 -> 2026,13,Upper,False,Regular,Tony Trozzo,Tony Trozzo,Happy Valley Hammer Time,141.24,Dan Reilly,Daniel Reilly,The Big Bang Theory,105.96
  corrected NoConsolation: 2026,13,Lower,False,Regular,Todd Trozzo,Todd Trozzo,Fightin Ferrets,175.8,Chris Johnson,Chris Johnson,The V-Unit,68.6 -> 2026,13,Lower,False,Regular,Todd Trozzo,Todd Trozzo,Fightin Ferrets,175.8,Chris Johnson,Chris Johnson,The V-Unit,68.1
  corrected NoConsolation: 2026,13,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,123.54,Bob Keslar,Bob Keslar / Bo Kes,Camp Kes,112.7 -> 2026,13,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,123.48,Bob Keslar,Bob Keslar / Bo Kes,Camp Kes,112.7
  corrected matchups-data.js: [2026,13,"U","Mike Murello",164.04,"Brian Murello/ Ron Murello",106.66,"R"] -> [2026,13,"U","Mike Murello",164.04,"Brian Murello/ Ron Murello",105.66,"R"]
  corrected matchups-data.js: [2026,13,"U","Jacob Nickman",153.98,"Jon Murello/ Rick Simmons",121.74,"R"] -> [2026,13,"U","Jacob Nickman",152.98,"Jon Murello/ Rick Simmons",121.74,"R"]
  corrected matchups-data.js: [2026,13,"U","Tony Trozzo",141.24,"Dan Reilly",106.46,"R"] -> [2026,13,"U","Tony Trozzo",141.24,"Dan Reilly",105.96,"R"]
  corrected matchups-data.js: [2026,13,"L","Todd Trozzo",175.8,"Chris Johnson",68.6,"R"] -> [2026,13,"L","Todd Trozzo",175.8,"Chris Johnson",68.1,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2880 rows, 2005-2026, all owner strings resolved.
  Ghost row: 2026 wk 1 Lower: Charles Lavrinc W 168.72-151.28 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 2 Lower: Sam Lavrinc W 198.92-138.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 3 Lower: Dominic Nicastro W 168.08-151.47 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 4 Lower: Bob Keslar L 124.88-145.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 5 Lower: Nick Yankovich L 157.88-162.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 6 Lower: Tony Brooks L 134.44-141.25 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 7 Lower: Ben Funari W 165.02-145.98 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 8 Lower: Todd Trozzo W 162.02-147.81 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 9 Lower: Chris Johnson W 166.9-147.04 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 10 Lower: Charles Lavrinc L 122.38-147.14 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 11 Lower: Sam Lavrinc L 124.22-133.44 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.89 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.48 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 14 Lower: Nick Yankovich W 156.16-147.34 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x14
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 5 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2532 -> 2543 rows; append-only drift check passed.
[matchups-data.js] DIFFERS -- 2519 -> 2529 rows (14 Ghost row(s) excluded); append-only drift check passed.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
check-only (no -Write); nothing written.
```  exit 1

### CE-1 generator, write
```
  corrected NoConsolation: 2026,13,Upper,False,Regular,Mike Murello,Michael Murello,Bad Attitude Gang,164.04,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,106.66 -> 2026,13,Upper,False,Regular,Mike Murello,Michael Murello,Bad Attitude Gang,164.04,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,105.66
  corrected NoConsolation: 2026,13,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,153.98,Jon Murello/ Rick Simmons,Jon Murello / Rick Simmons,The Prodigal Sons,121.74 -> 2026,13,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,152.98,Jon Murello/ Rick Simmons,Jon Murello / Rick Simmons,The Prodigal Sons,121.74
  corrected NoConsolation: 2026,13,Upper,False,Regular,Tony Trozzo,Tony Trozzo,Happy Valley Hammer Time,141.24,Dan Reilly,Daniel Reilly,The Big Bang Theory,106.46 -> 2026,13,Upper,False,Regular,Tony Trozzo,Tony Trozzo,Happy Valley Hammer Time,141.24,Dan Reilly,Daniel Reilly,The Big Bang Theory,105.96
  corrected NoConsolation: 2026,13,Lower,False,Regular,Todd Trozzo,Todd Trozzo,Fightin Ferrets,175.8,Chris Johnson,Chris Johnson,The V-Unit,68.6 -> 2026,13,Lower,False,Regular,Todd Trozzo,Todd Trozzo,Fightin Ferrets,175.8,Chris Johnson,Chris Johnson,The V-Unit,68.1
  corrected NoConsolation: 2026,13,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,123.54,Bob Keslar,Bob Keslar / Bo Kes,Camp Kes,112.7 -> 2026,13,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,123.48,Bob Keslar,Bob Keslar / Bo Kes,Camp Kes,112.7
  corrected matchups-data.js: [2026,13,"U","Mike Murello",164.04,"Brian Murello/ Ron Murello",106.66,"R"] -> [2026,13,"U","Mike Murello",164.04,"Brian Murello/ Ron Murello",105.66,"R"]
  corrected matchups-data.js: [2026,13,"U","Jacob Nickman",153.98,"Jon Murello/ Rick Simmons",121.74,"R"] -> [2026,13,"U","Jacob Nickman",152.98,"Jon Murello/ Rick Simmons",121.74,"R"]
  corrected matchups-data.js: [2026,13,"U","Tony Trozzo",141.24,"Dan Reilly",106.46,"R"] -> [2026,13,"U","Tony Trozzo",141.24,"Dan Reilly",105.96,"R"]
  corrected matchups-data.js: [2026,13,"L","Todd Trozzo",175.8,"Chris Johnson",68.6,"R"] -> [2026,13,"L","Todd Trozzo",175.8,"Chris Johnson",68.1,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2880 rows, 2005-2026, all owner strings resolved.
  Ghost row: 2026 wk 1 Lower: Charles Lavrinc W 168.72-151.28 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 2 Lower: Sam Lavrinc W 198.92-138.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 3 Lower: Dominic Nicastro W 168.08-151.47 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 4 Lower: Bob Keslar L 124.88-145.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 5 Lower: Nick Yankovich L 157.88-162.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 6 Lower: Tony Brooks L 134.44-141.25 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 7 Lower: Ben Funari W 165.02-145.98 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 8 Lower: Todd Trozzo W 162.02-147.81 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 9 Lower: Chris Johnson W 166.9-147.04 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 10 Lower: Charles Lavrinc L 122.38-147.14 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 11 Lower: Sam Lavrinc L 124.22-133.44 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.89 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.48 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 14 Lower: Nick Yankovich W 156.16-147.34 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x14
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 5 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2532 -> 2543 rows; append-only drift check passed.
[MAFFL_Matchups_NoConsolation.csv] WROTE.
[matchups-data.js] DIFFERS -- 2519 -> 2529 rows (14 Ghost row(s) excluded); append-only drift check passed.
[matchups-data.js] WROTE.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_By_Season.csv] WROTE.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
[MAFFL_Points_AllTime.csv] WROTE.
```  exit 1

### CE-1 generator, re-check (expect 0 = in sync)
```
[gold] MAFFL_Matchups_Clean.csv: 2880 rows, 2005-2026, all owner strings resolved.
  Ghost row: 2026 wk 1 Lower: Charles Lavrinc W 168.72-151.28 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 2 Lower: Sam Lavrinc W 198.92-138.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 3 Lower: Dominic Nicastro W 168.08-151.47 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 4 Lower: Bob Keslar L 124.88-145.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 5 Lower: Nick Yankovich L 157.88-162.02 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 6 Lower: Tony Brooks L 134.44-141.25 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 7 Lower: Ben Funari W 165.02-145.98 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 8 Lower: Todd Trozzo W 162.02-147.81 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 9 Lower: Chris Johnson W 166.9-147.04 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 10 Lower: Charles Lavrinc L 122.38-147.14 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 11 Lower: Sam Lavrinc L 124.22-133.44 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.89 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.48 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Ghost row: 2026 wk 14 Lower: Nick Yankovich W 156.16-147.34 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x14
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 0 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] ROUND-TRIP EXACT -- byte-identical (2543 -> 2543 rows).
[matchups-data.js] ROUND-TRIP EXACT -- byte-identical (2529 -> 2529 rows (14 Ghost row(s) excluded)).
[MAFFL_Points_By_Season.csv] ROUND-TRIP EXACT -- byte-identical (358 -> 358 rows).
[MAFFL_Points_AllTime.csv] ROUND-TRIP EXACT -- byte-identical (34 -> 34 rows, 0 updated).
```  exit 0

### validate (expect 0 = 8/8)
```

==================== MAFFL validate() -- Step 1 ====================
[PASS] Gate 1: Championship flags == 25
        sum(Champ)=25 (expected 25; 2002 co-champ counts as 2 -- whitelisted)
[PASS] Gate 2: Recomputed W/L/T == published
        all 34 owners match (Matchups_Clean, Regular, 2005-2025)
[PASS] Gate 3: Win% == W/(W+L+T)
        all match within 1pt
[PASS] Gate 4: Credit balance == sum(Credit_Log approved)
        all sheeted balances reconcile
[PASS] Gate 5: Prize pool 67/33 split reconciles
        teams=21 pool=USD2100 -> Upper(67pct)=USD1407 + Lower(33pct)=USD693
[PASS] Gate 6: Zero Kickers drafted 2025+
        K picks 2025+ = 0 (rows=6336)
[PASS] Gate 7: All owner names resolve to canonical
        all names across 4 files resolve
[PASS] Gate 8: Power ranks unique 1..N; owners exist
        ranks=32 unique=True contiguous=True badNames=0
--------------------------------------------------------------------
ALL GATES PASS (8/8)
====================================================================
```  exit 0

### Facts calculator
```
# MAFFL 2026 Week 14 — Pulse facts (computed from gold)
Source: pulse_facts.py v0.2. Numbers only; copy them exactly. Sort order = rulebook tiebreak (record → credits → points).

## Standings (season totals through this week)
**Upper Div A**
- Bad Attitude Gang · 9-5 · points 2313.60 · streak +2 · credits 27 · all-play 106-48
- South Hills FunShiners · 9-5 · points 1989.34 · streak -1 · credits 4 · all-play 68-86
- Marco Clair Kardiac Attack · 8-6 · points 2043.14 · streak +1 · credits 12 · all-play 84-70
**Upper Div B**
- Jake's Jagoffs · 9-5 · points 1979.82 · streak +2 · credits 15 · all-play 71-83
- Mike Vicks Dog Sitting Co. · 8-6 · points 2054.86 · streak -1 · credits 5 · all-play 86-68
- The Prodigal Sons · 6-8 · points 2045.40 · streak +1 · credits 24 · all-play 77-77
**Upper Div C**
- Happy Valley Hammer Time · 7-7 · points 2000.70 · streak -1 · credits 17 · all-play 65-89
- Reilly's Reindeer · 5-9 · points 2043.72 · streak +1 · credits 13 · all-play 75-79
- The Big Bang Theory · 5-9 · points 1921.40 · streak -2 · credits 6 · all-play 60-94
**Upper Div D**
- Hadley's Comets · 8-6 · points 2162.74 · streak +1 · credits 7 · all-play 89-65
- Turkey Hat Conglomerate · 6-8 · points 2217.06 · streak -1 · credits 7 · all-play 96-58
- Southside Shooters · 4-10 · points 1803.94 · streak -4 · credits 7 · all-play 47-107
**Lower** (👻 always listed last on the page)
- The Best in The 'Burgh · 12-2 · points 2312.48 · streak +9 · credits 6 · all-play 82-30
- Sarge's Squad · 9-5 · points 2260.48 · streak +1 · credits 5 · all-play 67-45
- Tommy Phamclub · 8-6 · points 2140.46 · streak -1 · credits 8 · all-play 61-51
- Fightin Ferrets · 8-6 · points 2256.94 · streak +3 · credits 1 · all-play 75-37
- Steel City Champyinz · 7-7 · points 2030.80 · streak -1 · credits 6 · all-play 50-62
- The V-Unit · 7-7 · points 1961.92 · streak +1 · credits 0 · all-play 46-66
- Tony's Talented Team · 5-9 · points 2127.30 · streak +1 · credits 10 · all-play 56-56
- Portly Primates · 5-9 · points 2015.32 · streak -2 · credits 6 · all-play 48-64
- Camp Kes · 2-12 · points 1712.08 · streak -6 · credits 1 · all-play 19-93
- MAFFL Ghost · 7-7 · points 2024.70 · streak -1 · credits 0

## Playoff picture (page builds this itself; for prose only)
Upper seeds: 1 Bad Attitude Gang (div) · 2 Jake's Jagoffs (div) · 3 Hadley's Comets (div) · 4 Happy Valley Hammer Time (div) · 5 South Hills FunShiners (WC) · 6 Marco Clair Kardiac Attack (WC) · 7 Mike Vicks Dog Sitting Co. · 8 The Prodigal Sons · 9 Turkey Hat Conglomerate · 10 Reilly's Reindeer · 11 The Big Bang Theory · 12 Southside Shooters
Upper relegation spots (11–12): The Big Bang Theory, Southside Shooters
Lower order: 1 The Best in The 'Burgh · 2 Sarge's Squad · 3 Tommy Phamclub · 4 Fightin Ferrets · 5 Steel City Champyinz · 6 The V-Unit · 7 Tony's Talented Team · 8 Portly Primates · 9 Camp Kes  (promotion line = top 2)

## Survivor
**Upper** — 1 alive: Turkey Hat Conglomerate
- Week 11: Southside Shooters out with 141.94
- Week 10: Mike Vicks Dog Sitting Co. out with 105.40
- Week 9: South Hills FunShiners out with 127.44
- Week 8: The Prodigal Sons out with 124.24
- Week 7: Jake's Jagoffs out with 84.76
- Week 6: Hadley's Comets out with 100.30
- Week 5: Bad Attitude Gang out with 102.24
- Week 4: Reilly's Reindeer out with 103.30
- Week 3: Marco Clair Kardiac Attack out with 114.32
- Week 2: The Big Bang Theory out with 88.72
- Week 1: Happy Valley Hammer Time out with 124.14
**Lower** — 1 alive: The Best in The 'Burgh
- Week 8: Sarge's Squad out with 136.52
- Week 7: Fightin Ferrets out with 145.96
- Week 6: Tony's Talented Team out with 134.44
- Week 5: Portly Primates out with 133.80
- Week 4: Camp Kes out with 124.88
- Week 3: Tommy Phamclub out with 135.94
- Week 2: The V-Unit out with 124.74
- Week 1: Steel City Champyinz out with 116.34

## Credit Tracker leaders (status 'leading' until the award is mathematically locked)
- Most Team Points Scored — Upper: Bad Attitude Gang · 2313.60 through Wk 14 · since 6
- Most Team Points Scored — Lower: The Best in The 'Burgh · 2312.48 through Wk 14 · since 13
- Largest Blowout Victory — Upper: Bad Attitude Gang · 104.50 over South Hills FunShiners (Wk 14) · since 14
- Largest Blowout Victory — Lower: Fightin Ferrets · 107.70 over The V-Unit (Wk 13) · since 13
- Individual high THIS WEEK — Upper: J. Allen, Bad Attitude Gang, 42.14  → compare with last week's creditTracker value; the season leader changes only if this is higher. Real player points: a Double Player Bonus never counts toward Individual High (commish ruling 12/13/2026).
- Individual high THIS WEEK — Lower: J. Allen, Fightin Ferrets, 42.14  → compare with last week's creditTracker value; the season leader changes only if this is higher. Real player points: a Double Player Bonus never counts toward Individual High (commish ruling 12/13/2026).

## Highest weekly score this week
- Upper: Bad Attitude Gang · 230.34
- Lower: Fightin Ferrets · 191.78

## This week's games (winner first) with context
- Upper: Bad Attitude Gang 230.34 def. South Hills FunShiners 125.84 · margin 104.50
- Upper: The Prodigal Sons 195.96 def. Turkey Hat Conglomerate 160.06 · margin 35.90
- Upper: Jake's Jagoffs 191.72 def. Mike Vicks Dog Sitting Co. 118.98 · margin 72.74
- Upper: Reilly's Reindeer 180.40 def. The Big Bang Theory 139.62 · margin 40.78
- Upper: Hadley's Comets 151.28 def. Southside Shooters 102.70 · margin 48.58
- Upper: Marco Clair Kardiac Attack 143.60 def. Happy Valley Hammer Time 143.14 · margin 0.46
- Lower: Fightin Ferrets 191.78 def. Portly Primates 148.62 · margin 43.16
- Lower: The Best in The 'Burgh 179.72 def. Tommy Phamclub 158.74 · margin 20.98
- Lower: Tony's Talented Team 166.66 def. Steel City Champyinz 147.40 · margin 19.26
- Lower: Sarge's Squad 156.16 def. MAFFL Ghost 147.34 · margin 8.82
- Lower: The V-Unit 128.58 def. Camp Kes 92.82 · margin 35.76

## Week 15 pairings + head-to-head (all MAFFL history, by owner)
_Postseason: MAFFL's Week 15 games from the bracket (away = lower seed). The ESPN pull's OUTPUT 5 may still show ESPN's own bracket, so don't use it. Each line names the round and what rides on it._
Byes: #1 Bad Attitude Gang, #2 Jake's Jagoffs (they play the Wild Card winners in Week 16). Lower #5 and below: season over, +5 CR each (safe).
- Upper: South Hills FunShiners at Happy Valley Hammer Time · Wild Card (#4 v #5), winner plays #1 in Week 16 · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) South Hills FunShiners 9–12 Happy Valley Hammer Time · regular season South Hills FunShiners 8–12 Happy Valley Hammer Time · current regular-season streak: South Hills FunShiners ×1 · playoff meetings: 2006 Quarterfinal won by Wilkinsburg N'@s 160.0-96.0 · last meeting 2026 Wk 7 (Regular): South Hills FunShiners 145.18-135.0
- Upper: Marco Clair Kardiac Attack at Hadley's Comets · Wild Card (#3 v #6), winner plays #2 in Week 16 · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Marco Clair Kardiac Attack 10–10 Hadley's Comets · regular season Marco Clair Kardiac Attack 8–10 Hadley's Comets · current regular-season streak: Hadley's Comets ×2 · playoff meetings: 2009 ThirdPlace won by Kardiac Kids 113.5-76.0; 2012 Championship won by Kardiac Kids 132.0-113.0 · last meeting 2026 Wk 11 (Regular): Hadley's Comets 182.9-129.18
- Upper: The Prodigal Sons at Mike Vicks Dog Sitting Co. · Consolation series #7 v #8, Game 1 (winner 7th +5 CR, loser 8th +4 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The Prodigal Sons 1–5 Mike Vicks Dog Sitting Co. · regular season The Prodigal Sons 1–5 Mike Vicks Dog Sitting Co. · current regular-season streak: Mike Vicks Dog Sitting Co. ×2 · last meeting 2026 Wk 12 (Regular): Mike Vicks Dog Sitting Co. 178.74-124.86
- Upper: Reilly's Reindeer at Turkey Hat Conglomerate · Relegation Showdown #9 v #10, Game 1 (winner stays in Upper +3 CR, loser goes down +1 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Reilly's Reindeer 7–1 Turkey Hat Conglomerate · regular season Reilly's Reindeer 6–1 Turkey Hat Conglomerate · current regular-season streak: Turkey Hat Conglomerate ×1 · playoff meetings: 2022 ThirdPlace won by Reilly's Reindeer 68.4-48.8 · last meeting 2026 Wk 3 (Regular): Turkey Hat Conglomerate 181.8-123.26
- Upper: Southside Shooters at The Big Bang Theory · Consolation series #11 v #12, Game 1 (both relegated; winner +1 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Southside Shooters 7–9 The Big Bang Theory · regular season Southside Shooters 6–8 The Big Bang Theory · current regular-season streak: Southside Shooters ×1 · playoff meetings: 2023 Quarterfinal won by The Big Bang Theory 81.56-79.34; 2024 Quarterfinal won by Southside Shooters 142.26-107.36 · last meeting 2026 Wk 9 (Regular): Southside Shooters 144.28-132.18
- Lower: Sarge's Squad at The Best in The 'Burgh · Promotion Consolation #1 v #2, Game 1 (both move up; winner takes the Lower title +15 CR, loser +12 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Sarge's Squad 1–2 The Best in The 'Burgh · regular season Sarge's Squad 1–2 The Best in The 'Burgh · current regular-season streak: The Best in The 'Burgh ×2 · last meeting 2026 Wk 8 (Regular): The Best in The 'Burgh 169.52-136.52
- Lower: Fightin Ferrets at Tommy Phamclub · Promotion Showdown #3 v #4, Game 1 (winner moves up +10 CR, loser stays in Lower +8 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Fightin Ferrets 1–0 Tommy Phamclub · regular season Fightin Ferrets 1–0 Tommy Phamclub · current regular-season streak: Fightin Ferrets ×1 · last meeting 2026 Wk 6 (Regular): Fightin Ferrets 172.0-151.24

## Coverage (spread the wealth — editorial §4a)
_Headline + subhead + news reel mentions in Weeks 11–13._
- **Not written about in 3 Pulses (give at least 2 of these a news item this week):** Bad Attitude Gang (U), The Prodigal Sons (U)
- **Already heavy (≥3 mentions — needs a record or a first-ever to make the reel again):** Fightin Ferrets (L) ×4, Portly Primates (L) ×3, Sarge's Squad (L) ×3, Steel City Champyinz (L) ×3, The Best in The 'Burgh (L) ×3
- **In a headline/subhead the last 2 weeks (don't lead with them again unless it's a record):** Fightin Ferrets (L), Mike Vicks Dog Sitting Co. (U), South Hills FunShiners (U), The Best in The 'Burgh (L), The V-Unit (L)

## Story hooks (history from gold; every team has some, so quiet teams get a turn)
_One or two per team are plenty. Use them for news items, Results notes and Coach of the Week notes. Score ranks compare only 2025-on games (scoring changed in 2025). Owner history follows the person across team names. Copy wording loosely, numbers exactly._
- **Bad Attitude Gang** (U, W vs South Hills FunShiners): all-time series with South Hills FunShiners (by owner, regular + playoffs) now 5–3 · playoff history: 2016 Championship won by Bad Attitude Gang · best start through Week 14 since 2021 · 230.34 is the 1st-highest Upper score of 336 since 2025 · trophy case: 1 title (last 2016); Lower-Tier title 2025; 5 Upper division titles (last 2021) · won Coach of the Week 11 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Camp Kes** (L, L vs The V-Unit): all-time series with The V-Unit (by owner, regular + playoffs) now 4–3 · 92.82 is the 3rd-lowest Lower score of 238 since 2025 · lost 5 straight regular-season games (career long: 8) · trophy case: 1 title (last 2023); 2 Upper division titles (last 2019) · won Coach of the Week 6 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Fightin Ferrets** (L, W vs Portly Primates): all-time series with Portly Primates (by owner, regular + playoffs) now 2–0 · 8-6 is this owner's best start through Week 14 in 6 seasons · won 3 straight regular-season games (career long: 8) · trophy case: 2 titles (last 2015); 5 Upper division titles (last 2020) · won Coach of the Week 18 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Hadley's Comets** (U, W vs Southside Shooters): all-time series with Southside Shooters (by owner, regular + playoffs) now 4–5 · playoff history: 2025 Quarterfinal won by Southside Shooters · trophy case: 2 titles (last 2007); 7 Upper division titles (last 2023) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Happy Valley Hammer Time** (U, L vs Marco Clair Kardiac Attack): all-time series with Marco Clair Kardiac Attack (by owner, regular + playoffs) now 14–10 · playoff history: 2009 Semifinal won by Happy Valley Hammer Time; 2011 Quarterfinal won by Happy Valley Hammer Time; 2012 Semifinal won by Kardiac Kids · trophy case: 3 titles (last 2017); 7 Upper division titles (last 2022) · won Coach of the Week 13 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Jake's Jagoffs** (U, W vs Mike Vicks Dog Sitting Co.): all-time series with Mike Vicks Dog Sitting Co. (by owner, regular + playoffs) now 3–2 · 9-5 is this owner's best start through Week 14 in 5 seasons · trophy case: 2 titles (last 2021); 3 Upper division titles (last 2021) · won Coach of the Week 10 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Marco Clair Kardiac Attack** (U, W vs Happy Valley Hammer Time): all-time series with Happy Valley Hammer Time (by owner, regular + playoffs) now 10–14 · playoff history: 2009 Semifinal won by Happy Valley Hammer Time; 2011 Quarterfinal won by Happy Valley Hammer Time; 2012 Semifinal won by Kardiac Kids · trophy case: 1 title (last 2012); 10 Upper division titles (last 2024) · won Coach of the Week 3 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Mike Vicks Dog Sitting Co.** (U, L vs Jake's Jagoffs): all-time series with Jake's Jagoffs (by owner, regular + playoffs) now 2–3 · no MAFFL title yet · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Portly Primates** (L, L vs Fightin Ferrets): all-time series with Fightin Ferrets (by owner, regular + playoffs) now 0–2 · no MAFFL title yet
- **Reilly's Reindeer** (U, W vs The Big Bang Theory): all-time series with The Big Bang Theory (by owner, regular + playoffs) now 7–7 · trophy case: 3 titles (last 2024); 8 Upper division titles (last 2025) · won Coach of the Week 19 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Sarge's Squad** (L, W vs 👻): no MAFFL title yet
- **South Hills FunShiners** (U, L vs Bad Attitude Gang): all-time series with Bad Attitude Gang (by owner, regular + playoffs) now 3–5 · playoff history: 2016 Championship won by Bad Attitude Gang · trophy case: 1 title (last 2019); 5 Upper division titles (last 2024) · won Coach of the Week 4 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Southside Shooters** (U, L vs Hadley's Comets): all-time series with Hadley's Comets (by owner, regular + playoffs) now 5–4 · playoff history: 2025 Quarterfinal won by Southside Shooters · lost 4 straight regular-season games (career long: 6) · trophy case: 2 Upper division titles (last 2025) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Steel City Champyinz** (L, L vs Tony's Talented Team): all-time series with Tony's Talented Team (by owner, regular + playoffs) now 1–2 · no MAFFL title yet
- **The Best in The 'Burgh** (L, W vs Tommy Phamclub): all-time series with Tommy Phamclub (by owner, regular + playoffs) now 2–1 · won 8 straight regular-season games (career long: 8) · no MAFFL title yet
- **The Big Bang Theory** (U, L vs Reilly's Reindeer): all-time series with Reilly's Reindeer (by owner, regular + playoffs) now 7–7 · trophy case: 4 Upper division titles (last 2024) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The Prodigal Sons** (U, W vs Turkey Hat Conglomerate): all-time series with Turkey Hat Conglomerate (by owner, regular + playoffs) now 18–9 · snapped a 2-game losing run against them; first win over them since 2024 · playoff history: 2022 Semifinal won by The Prodigal Sons · 195.96 is the 10th-highest Upper score of 336 since 2025 · trophy case: 3 titles (last 2025); 5 Upper division titles (last 2025) · won Coach of the Week 5 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The V-Unit** (L, W vs Camp Kes): all-time series with Camp Kes (by owner, regular + playoffs) now 3–4 · one win from career regular-season win No. 125 (career 124-166) · trophy case: 2 titles (last 2020); 3 Upper division titles (last 2017) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Tommy Phamclub** (L, L vs The Best in The 'Burgh): all-time series with The Best in The 'Burgh (by owner, regular + playoffs) now 1–2 · no MAFFL title yet
- **Tony's Talented Team** (L, W vs Steel City Champyinz): all-time series with Steel City Champyinz (by owner, regular + playoffs) now 2–1 · trophy case: 1 Upper division title (last 2023) · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Turkey Hat Conglomerate** (U, L vs The Prodigal Sons): all-time series with The Prodigal Sons (by owner, regular + playoffs) now 9–18 · loss ended a 2-game winning run against them · playoff history: 2022 Semifinal won by The Prodigal Sons · trophy case: 3 Upper division titles (last 2025) · won Coach of the Week 7 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
```  exit 0

### Lab week facts for the quiz cards (gen_lab_weekfacts.py)
```
Week 1: 46 missed calls, 1 bench>starters, 63 top performers, 2 highs, 5 bids
Week 2: 51 missed calls, 4 bench>starters, 63 top performers, 2 highs, 5 bids
Week 3: 0 missed calls, 5 bench>starters, 63 top performers, 2 highs, 5 bids
Week 4: 56 missed calls, 4 bench>starters, 63 top performers, 2 highs, 5 bids
Week 5: 41 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 6: 39 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 7: 40 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 8: 39 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 9: 45 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 10: 41 missed calls, 1 bench>starters, 63 top performers, 2 highs, 5 bids
Week 11: 33 missed calls, 1 bench>starters, 63 top performers, 2 highs, 5 bids
Week 12: 55 missed calls, 2 bench>starters, 63 top performers, 2 highs, 5 bids
Week 13: 42 missed calls, 1 bench>starters, 63 top performers, 2 highs, 5 bids
Week 14: 49 missed calls, 4 bench>starters, 63 top performers, 2 highs, 5 bids
```  exit 0

### Vault data (gen_vault.py; a failure here never blocks the Pulse)
```
wrote lab/vault-data.js � 24 seasons � 173 KB
```  exit 0
