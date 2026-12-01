# Week 12 data log (robot, Windows runner)

### Append week to gold (ingest_week.py)
```
Appended week 12: 11 matchup rows (CRLF) · 63 top-performer rows (CRLF) · score_sum 3265.60
Stat corrections reported for earlier weeks: 7  → applied next by apply_corrections.py
```  exit 0

### Apply ESPN stat corrections to earlier weeks (apply_corrections.py)
```
# Week 12 — stat corrections applied to gold (robot)
Applied: 7 score change(s) in 6 row(s) · winner flips: 0
- Week 11 · Upper · Hadley's Comets 183.40 → 182.90 (vs Marco Clair Kardiac Attack, result unchanged)
- Week 11 · Upper · Marco Clair Kardiac Attack 128.68 → 129.18 (vs Hadley's Comets, result unchanged)
- Week 11 · Upper · Turkey Hat Conglomerate 148.12 → 148.62 (vs The Big Bang Theory, result unchanged)
- Week 11 · Upper · Southside Shooters 142.44 → 141.94 (vs Jake's Jagoffs, result unchanged)
- Week 11 · Lower · The V-Unit 130.94 → 130.44 (vs Tony's Talented Team, result unchanged)
- Week 11 · Lower · Portly Primates 149.58 → 150.58 (vs Sarge's Squad, result unchanged)
- Week 11 · Lower · MAFFL Ghost 133.37 → 133.44 (vs Tommy Phamclub, result unchanged)
👻 par changes: Week 11 133.37 → 133.44 — LM: re-enter in ESPN
```  exit 0

### CE-1 generator, check (expect 1 = additions)
```
  corrected NoConsolation: 2026,11,Upper,False,Regular,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,183.4,David Murello,David Murello / Michael Murello,Marco Clair Kardiac Attack,128.68 -> 2026,11,Upper,False,Regular,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,182.9,David Murello,David Murello / Michael Murello,Marco Clair Kardiac Attack,129.18
  corrected NoConsolation: 2026,11,Upper,False,Regular,Ed Peters,Edwin Peters,Turkey Hat Conglomerate,148.12,Dan Reilly,Daniel Reilly,The Big Bang Theory,134.72 -> 2026,11,Upper,False,Regular,Ed Peters,Edwin Peters,Turkey Hat Conglomerate,148.62,Dan Reilly,Daniel Reilly,The Big Bang Theory,134.72
  corrected NoConsolation: 2026,11,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,147.28,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,142.44 -> 2026,11,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,147.28,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,141.94
  corrected NoConsolation: 2026,11,Lower,False,Regular,Tony Brooks,Tony Brooks,Tony's Talented Team,132.8,Chris Johnson,Chris Johnson,The V-Unit,130.94 -> 2026,11,Lower,False,Regular,Tony Brooks,Tony Brooks,Tony's Talented Team,132.8,Chris Johnson,Chris Johnson,The V-Unit,130.44
  corrected NoConsolation: 2026,11,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,215.26,Charles Lavrinc,Charlie Lavrinc,Portly Primates,149.58 -> 2026,11,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,215.26,Charles Lavrinc,Charlie Lavrinc,Portly Primates,150.58
  corrected NoConsolation: 2026,11,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,133.37,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.22 -> 2026,11,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,133.44,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.22
  corrected matchups-data.js: [2026,11,"U","Brian Murello/ Ron Murello",183.4,"David Murello",128.68,"R"] -> [2026,11,"U","Brian Murello/ Ron Murello",182.9,"David Murello",129.18,"R"]
  corrected matchups-data.js: [2026,11,"U","Ed Peters",148.12,"Dan Reilly",134.72,"R"] -> [2026,11,"U","Ed Peters",148.62,"Dan Reilly",134.72,"R"]
  corrected matchups-data.js: [2026,11,"U","Jacob Nickman",147.28,"Jon Fetrow",142.44,"R"] -> [2026,11,"U","Jacob Nickman",147.28,"Jon Fetrow",141.94,"R"]
  corrected matchups-data.js: [2026,11,"L","Tony Brooks",132.8,"Chris Johnson",130.94,"R"] -> [2026,11,"L","Tony Brooks",132.8,"Chris Johnson",130.44,"R"]
  corrected matchups-data.js: [2026,11,"L","Nick Yankovich",215.26,"Charles Lavrinc",149.58,"R"] -> [2026,11,"L","Nick Yankovich",215.26,"Charles Lavrinc",150.58,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2858 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.76 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x12
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 6 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2510 -> 2521 rows; append-only drift check passed.
[matchups-data.js] DIFFERS -- 2499 -> 2509 rows (12 Ghost row(s) excluded); append-only drift check passed.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
check-only (no -Write); nothing written.
```  exit 1

### CE-1 generator, write
```
  corrected NoConsolation: 2026,11,Upper,False,Regular,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,183.4,David Murello,David Murello / Michael Murello,Marco Clair Kardiac Attack,128.68 -> 2026,11,Upper,False,Regular,Brian Murello/ Ron Murello,Ron Murello,Hadley's Comets,182.9,David Murello,David Murello / Michael Murello,Marco Clair Kardiac Attack,129.18
  corrected NoConsolation: 2026,11,Upper,False,Regular,Ed Peters,Edwin Peters,Turkey Hat Conglomerate,148.12,Dan Reilly,Daniel Reilly,The Big Bang Theory,134.72 -> 2026,11,Upper,False,Regular,Ed Peters,Edwin Peters,Turkey Hat Conglomerate,148.62,Dan Reilly,Daniel Reilly,The Big Bang Theory,134.72
  corrected NoConsolation: 2026,11,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,147.28,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,142.44 -> 2026,11,Upper,False,Regular,Jacob Nickman,Jacob Nickman,Jake's Jagoffs,147.28,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,141.94
  corrected NoConsolation: 2026,11,Lower,False,Regular,Tony Brooks,Tony Brooks,Tony's Talented Team,132.8,Chris Johnson,Chris Johnson,The V-Unit,130.94 -> 2026,11,Lower,False,Regular,Tony Brooks,Tony Brooks,Tony's Talented Team,132.8,Chris Johnson,Chris Johnson,The V-Unit,130.44
  corrected NoConsolation: 2026,11,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,215.26,Charles Lavrinc,Charlie Lavrinc,Portly Primates,149.58 -> 2026,11,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,215.26,Charles Lavrinc,Charlie Lavrinc,Portly Primates,150.58
  corrected NoConsolation: 2026,11,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,133.37,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.22 -> 2026,11,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,133.44,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.22
  corrected matchups-data.js: [2026,11,"U","Brian Murello/ Ron Murello",183.4,"David Murello",128.68,"R"] -> [2026,11,"U","Brian Murello/ Ron Murello",182.9,"David Murello",129.18,"R"]
  corrected matchups-data.js: [2026,11,"U","Ed Peters",148.12,"Dan Reilly",134.72,"R"] -> [2026,11,"U","Ed Peters",148.62,"Dan Reilly",134.72,"R"]
  corrected matchups-data.js: [2026,11,"U","Jacob Nickman",147.28,"Jon Fetrow",142.44,"R"] -> [2026,11,"U","Jacob Nickman",147.28,"Jon Fetrow",141.94,"R"]
  corrected matchups-data.js: [2026,11,"L","Tony Brooks",132.8,"Chris Johnson",130.94,"R"] -> [2026,11,"L","Tony Brooks",132.8,"Chris Johnson",130.44,"R"]
  corrected matchups-data.js: [2026,11,"L","Nick Yankovich",215.26,"Charles Lavrinc",149.58,"R"] -> [2026,11,"L","Nick Yankovich",215.26,"Charles Lavrinc",150.58,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2858 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.76 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x12
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 6 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2510 -> 2521 rows; append-only drift check passed.
[MAFFL_Matchups_NoConsolation.csv] WROTE.
[matchups-data.js] DIFFERS -- 2499 -> 2509 rows (12 Ghost row(s) excluded); append-only drift check passed.
[matchups-data.js] WROTE.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_By_Season.csv] WROTE.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
[MAFFL_Points_AllTime.csv] WROTE.
```  exit 1

### CE-1 generator, re-check (expect 0 = in sync)
```
[gold] MAFFL_Matchups_Clean.csv: 2858 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 12 Lower: Dominic Nicastro L 118.44-142.76 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x12
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 0 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] ROUND-TRIP EXACT -- byte-identical (2521 -> 2521 rows).
[matchups-data.js] ROUND-TRIP EXACT -- byte-identical (2509 -> 2509 rows (12 Ghost row(s) excluded)).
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
# MAFFL 2026 Week 12 — Pulse facts (computed from gold)
Source: pulse_facts.py v0.2. Numbers only; copy them exactly. Sort order = rulebook tiebreak (record → credits → points).

## Standings (season totals through this week)
**Upper Div A**
- South Hills FunShiners · 8-4 · points 1698.52 · streak +2 · credits 4 · all-play 55-77
- Bad Attitude Gang · 7-5 · points 1919.22 · streak -1 · credits 27 · all-play 85-47
- Marco Clair Kardiac Attack · 7-5 · points 1758.22 · streak +1 · credits 12 · all-play 73-59
**Upper Div B**
- Jake's Jagoffs · 7-5 · points 1635.12 · streak -1 · credits 15 · all-play 55-77
- Mike Vicks Dog Sitting Co. · 7-5 · points 1775.58 · streak +1 · credits 5 · all-play 76-56
- The Prodigal Sons · 5-7 · points 1727.70 · streak -2 · credits 24 · all-play 64-68
**Upper Div C**
- Happy Valley Hammer Time · 6-6 · points 1716.32 · streak -1 · credits 17 · all-play 56-76
- The Big Bang Theory · 5-7 · points 1675.82 · streak +1 · credits 6 · all-play 56-76
- Reilly's Reindeer · 4-8 · points 1723.96 · streak +1 · credits 23 · all-play 63-69
**Upper Div D**
- Hadley's Comets · 7-5 · points 1905.80 · streak +3 · credits 7 · all-play 83-49
- Turkey Hat Conglomerate · 5-7 · points 1900.98 · streak -1 · credits 7 · all-play 81-51
- Southside Shooters · 4-8 · points 1587.88 · streak -2 · credits 7 · all-play 45-87
**Lower** (👻 always listed last on the page)
- The Best in The 'Burgh · 10-2 · points 1964.76 · streak +7 · credits 6 · all-play 68-28
- Sarge's Squad · 8-4 · points 1965.28 · streak +4 · credits 5 · all-play 59-37
- Tommy Phamclub · 7-5 · points 1838.72 · streak -2 · credits 8 · all-play 51-45
- Steel City Champyinz · 6-6 · points 1722.50 · streak -1 · credits 6 · all-play 42-54
- Fightin Ferrets · 6-6 · points 1889.36 · streak +1 · credits 1 · all-play 59-37
- The V-Unit · 6-6 · points 1765.24 · streak -3 · credits 0 · all-play 45-51
- Portly Primates · 5-7 · points 1779.24 · streak +1 · credits 6 · all-play 44-52
- Tony's Talented Team · 4-8 · points 1851.04 · streak -1 · credits 10 · all-play 48-48
- Camp Kes · 2-10 · points 1506.56 · streak -4 · credits 1 · all-play 16-80
- MAFFL Ghost · 6-6 · points 1753.75 · streak +3 · credits 0

## Playoff picture (page builds this itself; for prose only)
Upper seeds: 1 South Hills FunShiners (div) · 2 Jake's Jagoffs (div) · 3 Hadley's Comets (div) · 4 Happy Valley Hammer Time (div) · 5 Bad Attitude Gang (WC) · 6 Marco Clair Kardiac Attack (WC) · 7 Mike Vicks Dog Sitting Co. · 8 The Prodigal Sons · 9 Turkey Hat Conglomerate · 10 The Big Bang Theory · 11 Reilly's Reindeer · 12 Southside Shooters
Upper relegation spots (11–12): Reilly's Reindeer, Southside Shooters
Lower order: 1 The Best in The 'Burgh · 2 Sarge's Squad · 3 Tommy Phamclub · 4 Steel City Champyinz · 5 Fightin Ferrets · 6 The V-Unit · 7 Portly Primates · 8 Tony's Talented Team · 9 Camp Kes  (promotion line = top 2)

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
- Most Team Points Scored — Upper: Bad Attitude Gang · 1919.22 through Wk 12 · since 6
- Most Team Points Scored — Lower: Sarge's Squad · 1965.28 through Wk 12 · since 11
- Largest Blowout Victory — Upper: Turkey Hat Conglomerate · 76.14 over Jake's Jagoffs (Wk 8) · since 8
- Largest Blowout Victory — Lower: The Best in The 'Burgh · 69.22 over Camp Kes (Wk 10) · since 10
- Individual high THIS WEEK — Upper: J. Gibbs, Turkey Hat Conglomerate, 43.2  → compare with last week's creditTracker value; the season leader changes only if this is higher.
- Individual high THIS WEEK — Lower: J. Gibbs, Tony's Talented Team, 43.2  → compare with last week's creditTracker value; the season leader changes only if this is higher.

## Highest weekly score this week
- Upper: Mike Vicks Dog Sitting Co. · 178.74
- Lower: The Best in The 'Burgh · 196.40

## This week's games (winner first) with context
- Upper: Mike Vicks Dog Sitting Co. 178.74 def. The Prodigal Sons 124.86 · margin 53.88
- Upper: Reilly's Reindeer 175.34 def. Happy Valley Hammer Time 138.86 · margin 36.48
- Upper: The Big Bang Theory 175.06 def. Jake's Jagoffs 119.82 · margin 55.24
- Upper: Marco Clair Kardiac Attack 164.56 def. Bad Attitude Gang 150.76 · margin 13.80
- Upper: Hadley's Comets 151.38 def. Turkey Hat Conglomerate 144.58 · margin 6.80
- Upper: South Hills FunShiners 146.86 def. Southside Shooters 113.52 · margin 33.34
- Lower: The Best in The 'Burgh 196.40 def. The V-Unit 133.06 · margin 63.34
- Lower: Portly Primates 180.72 def. Tony's Talented Team 178.72 · margin 2.00
- Lower: Sarge's Squad 165.28 def. Tommy Phamclub 124.36 · margin 40.92
- Lower: MAFFL Ghost 142.76 def. Steel City Champyinz 118.44 · margin 24.32
- Lower: Fightin Ferrets 130.96 def. Camp Kes 110.56 · margin 20.40

## Week 13 pairings + head-to-head (all MAFFL history, by owner)
- Upper: Bad Attitude Gang at Hadley's Comets · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Bad Attitude Gang 6–9 Hadley's Comets · regular season Bad Attitude Gang 5–7 Hadley's Comets · current regular-season streak: Bad Attitude Gang ×3 · playoff meetings: 2007 Semifinal won by ONE HOUSE DIVIDED 98.0-85.5; 2009 Quarterfinal won by Swissvale GallopingGhosts 110.5-110.0; 2011 Quarterfinal won by Bad Attitude Gang 100.5-81.0 · last meeting 2021 Wk 17 (Consolation): Bad Attitude Gang 79.48-66.8
- Upper: Marco Clair Kardiac Attack at South Hills FunShiners · Div A game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Marco Clair Kardiac Attack 5–12 South Hills FunShiners · regular season Marco Clair Kardiac Attack 4–11 South Hills FunShiners · current regular-season streak: South Hills FunShiners ×8 · playoff meetings: 2019 Championship won by Fort Myers Sunshiners 143.46-93.0; 2021 ThirdPlace won by Kardiac Kids 157.24-88.68 · last meeting 2026 Wk 3 (Regular): South Hills FunShiners 168.86-114.32
- Upper: Turkey Hat Conglomerate at Southside Shooters · Div D game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Turkey Hat Conglomerate 12–12 Southside Shooters · regular season Turkey Hat Conglomerate 12–12 Southside Shooters · current regular-season streak: Turkey Hat Conglomerate ×2 · last meeting 2026 Wk 2 (Regular): Turkey Hat Conglomerate 170.46-112.06
- Upper: Mike Vicks Dog Sitting Co. at Reilly's Reindeer · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Mike Vicks Dog Sitting Co. 3–1 Reilly's Reindeer · regular season Mike Vicks Dog Sitting Co. 3–1 Reilly's Reindeer · current regular-season streak: Reilly's Reindeer ×1 · last meeting 2025 Wk 12 (Regular): Reilly's Reindeer 221.0-112.76
- Upper: Jake's Jagoffs at The Prodigal Sons · Div B game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Jake's Jagoffs 12–13 The Prodigal Sons · regular season Jake's Jagoffs 11–13 The Prodigal Sons · current regular-season streak: Jake's Jagoffs ×5 · playoff meetings: 2015 ThirdPlace won by Jake's Jagoffs 112.2-107.94 · last meeting 2026 Wk 3 (Regular): Jake's Jagoffs 150.2-142.78
- Upper: Happy Valley Hammer Time at The Big Bang Theory · Div C game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Happy Valley Hammer Time 14–11 The Big Bang Theory · regular season Happy Valley Hammer Time 14–11 The Big Bang Theory · current regular-season streak: The Big Bang Theory ×2 · last meeting 2026 Wk 1 (Regular): The Big Bang Theory 174.8-124.14
- Lower: Camp Kes at MAFFL Ghost · 👻 game
- Lower: The V-Unit at Fightin Ferrets · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The V-Unit 10–10 Fightin Ferrets · regular season The V-Unit 8–10 Fightin Ferrets · current regular-season streak: Fightin Ferrets ×2 · playoff meetings: 2013 Semifinal won by The V-Unit 97.32-96.46; 2020 Semifinal won by The V-Unit 128.04-82.2 · last meeting 2026 Wk 4 (Regular): Fightin Ferrets 175.9-124.0
- Lower: Sarge's Squad at Steel City Champyinz · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Sarge's Squad 1–1 Steel City Champyinz · regular season Sarge's Squad 1–1 Steel City Champyinz · current regular-season streak: Steel City Champyinz ×1 · last meeting 2026 Wk 4 (Regular): Steel City Champyinz 166.12-161.72
- Lower: Portly Primates at The Best in The 'Burgh · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Portly Primates 1–1 The Best in The 'Burgh · regular season Portly Primates 1–1 The Best in The 'Burgh · current regular-season streak: Portly Primates ×1 · last meeting 2026 Wk 4 (Regular): Portly Primates 147.32-146.74
- Lower: Tony's Talented Team at Tommy Phamclub · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Tony's Talented Team 1–1 Tommy Phamclub · regular season Tony's Talented Team 1–1 Tommy Phamclub · current regular-season streak: Tommy Phamclub ×1 · last meeting 2026 Wk 4 (Regular): Tommy Phamclub 155.9-137.66

## Coverage (spread the wealth — editorial §4a)
_Headline + subhead + news reel mentions in Weeks 9–11._
- **Not written about in 3 Pulses (give at least 2 of these a news item this week):** none
- **Already heavy (≥3 mentions — needs a record or a first-ever to make the reel again):** Southside Shooters (U) ×4, Turkey Hat Conglomerate (U) ×4, Reilly's Reindeer (U) ×3, Sarge's Squad (L) ×3, The Best in The 'Burgh (L) ×3, The Big Bang Theory (U) ×3, The V-Unit (L) ×3, Tommy Phamclub (L) ×3
- **In a headline/subhead the last 2 weeks (don't lead with them again unless it's a record):** Bad Attitude Gang (U), Camp Kes (L), Sarge's Squad (L), Southside Shooters (U), The Best in The 'Burgh (L), Turkey Hat Conglomerate (U)

## Story hooks (history from gold; every team has some, so quiet teams get a turn)
_One or two per team are plenty. Use them for news items, Results notes and Coach of the Week notes. Score ranks compare only 2025-on games (scoring changed in 2025). Owner history follows the person across team names. Copy wording loosely, numbers exactly._
- **Bad Attitude Gang** (U, L vs Marco Clair Kardiac Attack): all-time series with Marco Clair Kardiac Attack (by owner, regular + playoffs) now 8–13 · playoff history: 2018 Semifinal won by Bad Attitude Gang; 2019 Semifinal won by Kardiac Kids · best start through Week 12 since 2022 · trophy case: 1 title (last 2016); Lower-Tier title 2025; 5 Upper division titles (last 2021) · won Coach of the Week 11 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Camp Kes** (L, L vs Fightin Ferrets): all-time series with Fightin Ferrets (by owner, regular + playoffs) now 4–3 · loss ended a 4-game winning run against them · 110.56 is the 10th-lowest Lower score of 220 since 2025 · lost 4 straight regular-season games (career long: 8) · trophy case: 1 title (last 2023); 2 Upper division titles (last 2019) · won Coach of the Week 6 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Fightin Ferrets** (L, W vs Camp Kes): all-time series with Camp Kes (by owner, regular + playoffs) now 3–4 · snapped a 4-game losing run against them; first win over them since 2016 · trophy case: 2 titles (last 2015); 5 Upper division titles (last 2020) · won Coach of the Week 18 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Hadley's Comets** (U, W vs Turkey Hat Conglomerate): all-time series with Turkey Hat Conglomerate (by owner, regular + playoffs) now 8–1 · won 3 straight regular-season games (career long: 11) · trophy case: 2 titles (last 2007); 7 Upper division titles (last 2023) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Happy Valley Hammer Time** (U, L vs Reilly's Reindeer): all-time series with Reilly's Reindeer (by owner, regular + playoffs) now 9–8 · playoff history: 2012 Quarterfinal won by Happy Valley Hammer Time · trophy case: 3 titles (last 2017); 7 Upper division titles (last 2022) · won Coach of the Week 13 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Jake's Jagoffs** (U, L vs The Big Bang Theory): all-time series with The Big Bang Theory (by owner, regular + playoffs) now 1–4 · best start through Week 12 since 2021 · trophy case: 2 titles (last 2021); 3 Upper division titles (last 2021) · won Coach of the Week 10 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Marco Clair Kardiac Attack** (U, W vs Bad Attitude Gang): all-time series with Bad Attitude Gang (by owner, regular + playoffs) now 13–8 · playoff history: 2018 Semifinal won by Bad Attitude Gang; 2019 Semifinal won by Kardiac Kids · trophy case: 1 title (last 2012); 10 Upper division titles (last 2024) · won Coach of the Week 3 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Mike Vicks Dog Sitting Co.** (U, W vs The Prodigal Sons): all-time series with The Prodigal Sons (by owner, regular + playoffs) now 5–1 · no MAFFL title yet · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Portly Primates** (L, W vs Tony's Talented Team): all-time series with Tony's Talented Team (by owner, regular + playoffs) now 2–1 · no MAFFL title yet
- **Reilly's Reindeer** (U, W vs Happy Valley Hammer Time): all-time series with Happy Valley Hammer Time (by owner, regular + playoffs) now 8–9 · playoff history: 2012 Quarterfinal won by Happy Valley Hammer Time · trophy case: 3 titles (last 2024); 8 Upper division titles (last 2025) · won Coach of the Week 19 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Sarge's Squad** (L, W vs Tommy Phamclub): all-time series with Tommy Phamclub (by owner, regular + playoffs) now 3–1 · won 4 straight regular-season games (career long: 4) · no MAFFL title yet
- **South Hills FunShiners** (U, W vs Southside Shooters): all-time series with Southside Shooters (by owner, regular + playoffs) now 9–3 · trophy case: 1 title (last 2019); 5 Upper division titles (last 2024) · won Coach of the Week 4 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Southside Shooters** (U, L vs South Hills FunShiners): all-time series with South Hills FunShiners (by owner, regular + playoffs) now 3–9 · trophy case: 2 Upper division titles (last 2025) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Steel City Champyinz** (L, L vs 👻): no MAFFL title yet
- **The Best in The 'Burgh** (L, W vs The V-Unit): all-time series with The V-Unit (by owner, regular + playoffs) now 2–0 · 196.40 is the 8th-highest Lower score of 220 since 2025 · won 6 straight regular-season games (career long: 6) · no MAFFL title yet
- **The Big Bang Theory** (U, W vs Jake's Jagoffs): all-time series with Jake's Jagoffs (by owner, regular + playoffs) now 4–1 · trophy case: 4 Upper division titles (last 2024) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The Prodigal Sons** (U, L vs Mike Vicks Dog Sitting Co.): all-time series with Mike Vicks Dog Sitting Co. (by owner, regular + playoffs) now 1–5 · trophy case: 3 titles (last 2025); 5 Upper division titles (last 2025) · won Coach of the Week 5 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The V-Unit** (L, L vs The Best in The 'Burgh): all-time series with The Best in The 'Burgh (by owner, regular + playoffs) now 0–2 · lost 3 straight regular-season games (career long: 9) · trophy case: 2 titles (last 2020); 3 Upper division titles (last 2017) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Tommy Phamclub** (L, L vs Sarge's Squad): all-time series with Sarge's Squad (by owner, regular + playoffs) now 1–3 · no MAFFL title yet
- **Tony's Talented Team** (L, L vs Portly Primates): all-time series with Portly Primates (by owner, regular + playoffs) now 1–2 · trophy case: 1 Upper division title (last 2023) · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Turkey Hat Conglomerate** (U, L vs Hadley's Comets): all-time series with Hadley's Comets (by owner, regular + playoffs) now 1–8 · trophy case: 3 Upper division titles (last 2025) · won Coach of the Week 7 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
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
```  exit 0

### Vault data (gen_vault.py; a failure here never blocks the Pulse)
```
wrote lab/vault-data.js � 24 seasons � 173 KB
```  exit 0
