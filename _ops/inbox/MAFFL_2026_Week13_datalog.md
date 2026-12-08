# Week 13 data log (robot, Windows runner)

### Append week to gold (ingest_week.py)
```
Appended week 13: 11 matchup rows (CRLF) · 63 top-performer rows (CRLF) · score_sum 2956.10
Stat corrections reported for earlier weeks: 3  → applied next by apply_corrections.py
```  exit 0

### Apply ESPN stat corrections to earlier weeks (apply_corrections.py)
```
# Week 13 — stat corrections applied to gold (robot)
Applied: 3 score change(s) in 3 row(s) · winner flips: 0
- Week 12 · Upper · Southside Shooters 113.52 → 114.52 (vs South Hills FunShiners, result unchanged)
- Week 12 · Lower · Sarge's Squad 165.28 → 166.28 (vs Tommy Phamclub, result unchanged)
- Week 12 · Lower · MAFFL Ghost 142.76 → 142.89 (vs Steel City Champyinz, result unchanged)
👻 par changes: Week 12 142.76 → 142.89 — LM: re-enter in ESPN
```  exit 0

### CE-1 generator, check (expect 1 = additions)
```
  corrected NoConsolation: 2026,12,Upper,False,Regular,BJ Funari,Bryan Funari,South Hills FunShiners,146.86,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,113.52 -> 2026,12,Upper,False,Regular,BJ Funari,Bryan Funari,South Hills FunShiners,146.86,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,114.52
  corrected NoConsolation: 2026,12,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,165.28,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.36 -> 2026,12,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,166.28,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.36
  corrected NoConsolation: 2026,12,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,142.76,Dominic Nicastro,Dominic Nicastro,Steel City Champyinz,118.44 -> 2026,12,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,142.89,Dominic Nicastro,Dominic Nicastro,Steel City Champyinz,118.44
  corrected matchups-data.js: [2026,12,"U","BJ Funari",146.86,"Jon Fetrow",113.52,"R"] -> [2026,12,"U","BJ Funari",146.86,"Jon Fetrow",114.52,"R"]
  corrected matchups-data.js: [2026,12,"L","Nick Yankovich",165.28,"Sam Lavrinc",124.36,"R"] -> [2026,12,"L","Nick Yankovich",166.28,"Sam Lavrinc",124.36,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2869 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x13
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 3 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2521 -> 2532 rows; append-only drift check passed.
[matchups-data.js] DIFFERS -- 2509 -> 2519 rows (13 Ghost row(s) excluded); append-only drift check passed.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
check-only (no -Write); nothing written.
```  exit 1

### CE-1 generator, write
```
  corrected NoConsolation: 2026,12,Upper,False,Regular,BJ Funari,Bryan Funari,South Hills FunShiners,146.86,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,113.52 -> 2026,12,Upper,False,Regular,BJ Funari,Bryan Funari,South Hills FunShiners,146.86,Jon Fetrow/ Casey Trozzo,John Fetrow / Casey Trozzo,Southside Shooters,114.52
  corrected NoConsolation: 2026,12,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,165.28,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.36 -> 2026,12,Lower,False,Regular,Nick Yankovich,Nick Yankovich,Sarge's Squad,166.28,Sam Lavrinc,Sam Lavrinc,Tommy Phamclub,124.36
  corrected NoConsolation: 2026,12,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,142.76,Dominic Nicastro,Dominic Nicastro,Steel City Champyinz,118.44 -> 2026,12,Lower,False,Ghost,MAFFL Ghost,MAFFL Ghost,MAFFL Ghost,142.89,Dominic Nicastro,Dominic Nicastro,Steel City Champyinz,118.44
  corrected matchups-data.js: [2026,12,"U","BJ Funari",146.86,"Jon Fetrow",113.52,"R"] -> [2026,12,"U","BJ Funari",146.86,"Jon Fetrow",114.52,"R"]
  corrected matchups-data.js: [2026,12,"L","Nick Yankovich",165.28,"Sam Lavrinc",124.36,"R"] -> [2026,12,"L","Nick Yankovich",166.28,"Sam Lavrinc",124.36,"R"]
[gold] MAFFL_Matchups_Clean.csv: 2869 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x13
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 3 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2521 -> 2532 rows; append-only drift check passed.
[MAFFL_Matchups_NoConsolation.csv] WROTE.
[matchups-data.js] DIFFERS -- 2509 -> 2519 rows (13 Ghost row(s) excluded); append-only drift check passed.
[matchups-data.js] WROTE.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_By_Season.csv] WROTE.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 21 updated; append-only drift check passed.
[MAFFL_Points_AllTime.csv] WROTE.
```  exit 1

### CE-1 generator, re-check (expect 0 = in sync)
```
[gold] MAFFL_Matchups_Clean.csv: 2869 rows, 2005-2026, all owner strings resolved.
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
  Ghost row: 2026 wk 13 Lower: Bob Keslar L 112.7-123.54 vs MAFFL Ghost (kept in NoConsolation, dropped from matchups-data.js)
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x13
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[correct] 0 NoConsolation row(s) corrected in season(s) 2026; 0 finished-season By_Season row(s)
[MAFFL_Matchups_NoConsolation.csv] ROUND-TRIP EXACT -- byte-identical (2532 -> 2532 rows).
[matchups-data.js] ROUND-TRIP EXACT -- byte-identical (2519 -> 2519 rows (13 Ghost row(s) excluded)).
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
# MAFFL 2026 Week 13 — Pulse facts (computed from gold)
Source: pulse_facts.py v0.2. Numbers only; copy them exactly. Sort order = rulebook tiebreak (record → credits → points).

## Standings (season totals through this week)
**Upper Div A**
- South Hills FunShiners · 9-4 · points 1863.50 · streak +3 · credits 4 · all-play 66-77
- Bad Attitude Gang · 8-5 · points 2083.26 · streak +1 · credits 27 · all-play 95-48
- Marco Clair Kardiac Attack · 7-6 · points 1899.54 · streak -1 · credits 12 · all-play 79-64
**Upper Div B**
- Jake's Jagoffs · 8-5 · points 1789.10 · streak +1 · credits 15 · all-play 62-81
- Mike Vicks Dog Sitting Co. · 8-5 · points 1935.88 · streak +2 · credits 5 · all-play 85-58
- The Prodigal Sons · 5-8 · points 1849.44 · streak -3 · credits 24 · all-play 67-76
**Upper Div C**
- Happy Valley Hammer Time · 7-6 · points 1857.56 · streak +1 · credits 17 · all-play 61-82
- The Big Bang Theory · 5-8 · points 1782.28 · streak -1 · credits 6 · all-play 56-87
- Reilly's Reindeer · 4-9 · points 1863.32 · streak -1 · credits 23 · all-play 67-76
**Upper Div D**
- Hadley's Comets · 7-6 · points 2012.46 · streak -1 · credits 7 · all-play 84-59
- Turkey Hat Conglomerate · 6-7 · points 2057.00 · streak +1 · credits 7 · all-play 89-54
- Southside Shooters · 4-9 · points 1701.24 · streak -3 · credits 7 · all-play 47-96
**Lower** (👻 always listed last on the page)
- The Best in The 'Burgh · 11-2 · points 2132.76 · streak +8 · credits 6 · all-play 75-29
- Tommy Phamclub · 8-5 · points 1981.72 · streak +1 · credits 8 · all-play 56-48
- Sarge's Squad · 8-5 · points 2104.32 · streak -1 · credits 5 · all-play 63-41
- Steel City Champyinz · 7-6 · points 1883.40 · streak +1 · credits 6 · all-play 48-56
- Fightin Ferrets · 7-6 · points 2065.16 · streak +2 · credits 1 · all-play 67-37
- The V-Unit · 6-7 · points 1833.84 · streak -4 · credits 0 · all-play 45-59
- Portly Primates · 5-8 · points 1866.70 · streak -1 · credits 6 · all-play 45-59
- Tony's Talented Team · 4-9 · points 1960.64 · streak -2 · credits 10 · all-play 50-54
- Camp Kes · 2-11 · points 1619.26 · streak -5 · credits 1 · all-play 19-85
- MAFFL Ghost · 7-6 · points 1877.42 · streak +4 · credits 0

## Playoff picture (page builds this itself; for prose only)
Upper seeds: 1 South Hills FunShiners (div) · 2 Jake's Jagoffs (div) · 3 Happy Valley Hammer Time (div) · 4 Hadley's Comets (div) · 5 Bad Attitude Gang (WC) · 6 Mike Vicks Dog Sitting Co. (WC) · 7 Marco Clair Kardiac Attack · 8 Turkey Hat Conglomerate · 9 The Prodigal Sons · 10 The Big Bang Theory · 11 Reilly's Reindeer · 12 Southside Shooters
Upper relegation spots (11–12): Reilly's Reindeer, Southside Shooters
Lower order: 1 The Best in The 'Burgh · 2 Tommy Phamclub · 3 Sarge's Squad · 4 Steel City Champyinz · 5 Fightin Ferrets · 6 The V-Unit · 7 Portly Primates · 8 Tony's Talented Team · 9 Camp Kes  (promotion line = top 2)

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
- Most Team Points Scored — Upper: Bad Attitude Gang · 2083.26 through Wk 13 · since 6
- Most Team Points Scored — Lower: The Best in The 'Burgh · 2132.76 through Wk 13 · since 13
- Largest Blowout Victory — Upper: Turkey Hat Conglomerate · 76.14 over Jake's Jagoffs (Wk 8) · since 8
- Largest Blowout Victory — Lower: Fightin Ferrets · 107.20 over The V-Unit (Wk 13) · since 13
- Individual high THIS WEEK — Upper: B. Purdy, Happy Valley Hammer Time, 37.32  → compare with last week's creditTracker value; the season leader changes only if this is higher.
- Individual high THIS WEEK — Lower: B. Purdy, The Best in The 'Burgh, 37.32  → compare with last week's creditTracker value; the season leader changes only if this is higher.

## Highest weekly score this week
- Upper: South Hills FunShiners · 164.98
- Lower: Fightin Ferrets · 175.80

## This week's games (winner first) with context
- Upper: South Hills FunShiners 164.98 def. Marco Clair Kardiac Attack 141.32 · margin 23.66
- Upper: Bad Attitude Gang 164.04 def. Hadley's Comets 106.66 · margin 57.38
- Upper: Mike Vicks Dog Sitting Co. 160.30 def. Reilly's Reindeer 139.36 · margin 20.94
- Upper: Turkey Hat Conglomerate 156.02 def. Southside Shooters 112.36 · margin 43.66
- Upper: Jake's Jagoffs 153.98 def. The Prodigal Sons 121.74 · margin 32.24
- Upper: Happy Valley Hammer Time 141.24 def. The Big Bang Theory 106.46 · margin 34.78
- Lower: Fightin Ferrets 175.80 def. The V-Unit 68.60 · margin 107.20
- Lower: The Best in The 'Burgh 168.00 def. Portly Primates 87.46 · margin 80.54
- Lower: Steel City Champyinz 160.90 def. Sarge's Squad 138.04 · margin 22.86
- Lower: Tommy Phamclub 143.00 def. Tony's Talented Team 109.60 · margin 33.40
- Lower: MAFFL Ghost 123.54 def. Camp Kes 112.70 · margin 10.84

## Week 14 pairings + head-to-head (all MAFFL history, by owner)
- Upper: Jake's Jagoffs at Mike Vicks Dog Sitting Co. · Div B game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Jake's Jagoffs 2–2 Mike Vicks Dog Sitting Co. · regular season Jake's Jagoffs 2–2 Mike Vicks Dog Sitting Co. · current regular-season streak: Jake's Jagoffs ×2 · last meeting 2026 Wk 2 (Regular): Jake's Jagoffs 180.24-127.08
- Upper: The Prodigal Sons at Turkey Hat Conglomerate · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The Prodigal Sons 17–9 Turkey Hat Conglomerate · regular season The Prodigal Sons 16–9 Turkey Hat Conglomerate · current regular-season streak: Turkey Hat Conglomerate ×2 · playoff meetings: 2022 Semifinal won by The Prodigal Sons 108.2-89.88 · last meeting 2025 Wk 4 (Regular): Turkey Hat Conglomerate 154.54-151.38
- Upper: South Hills FunShiners at Bad Attitude Gang · Div A game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) South Hills FunShiners 3–4 Bad Attitude Gang · regular season South Hills FunShiners 3–3 Bad Attitude Gang · current regular-season streak: Bad Attitude Gang ×1 · playoff meetings: 2016 Championship won by Bad Attitude Gang 137.98-131.08 · last meeting 2026 Wk 4 (Regular): Bad Attitude Gang 185.86-152.36
- Upper: Happy Valley Hammer Time at Marco Clair Kardiac Attack · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Happy Valley Hammer Time 14–9 Marco Clair Kardiac Attack · regular season Happy Valley Hammer Time 12–8 Marco Clair Kardiac Attack · current regular-season streak: Marco Clair Kardiac Attack ×1 · playoff meetings: 2009 Semifinal won by Happy Valley Hammer Time 119.0-79.0; 2011 Quarterfinal won by Happy Valley Hammer Time 132.5-124.5; 2012 Semifinal won by Kardiac Kids 94.5-89.0 · last meeting 2024 Wk 5 (Regular): Kids Mixon with Lamar 119.02-105.5
- Upper: The Big Bang Theory at Reilly's Reindeer · Div C game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The Big Bang Theory 7–6 Reilly's Reindeer · regular season The Big Bang Theory 7–6 Reilly's Reindeer · current regular-season streak: The Big Bang Theory ×1 · last meeting 2026 Wk 4 (Regular): The Big Bang Theory 150.72-103.3
- Upper: Hadley's Comets at Southside Shooters · Div D game · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Hadley's Comets 3–5 Southside Shooters · regular season Hadley's Comets 3–4 Southside Shooters · current regular-season streak: Hadley's Comets ×1 · playoff meetings: 2025 Quarterfinal won by Southside Shooters 160.14-141.84 · last meeting 2026 Wk 3 (Regular): Hadley's Comets 172.02-130.46
- Lower: The V-Unit at Camp Kes · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The V-Unit 2–5 Camp Kes · regular season The V-Unit 2–4 Camp Kes · current regular-season streak: The V-Unit ×1 · playoff meetings: 2014 ThirdPlace won by Camp Kes 119.66-96.7 · last meeting 2026 Wk 5 (Regular): The V-Unit 163.94-146.46
- Lower: MAFFL Ghost at Sarge's Squad · 👻 game
- Lower: Fightin Ferrets at Portly Primates · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Fightin Ferrets 1–0 Portly Primates · regular season Fightin Ferrets 1–0 Portly Primates · current regular-season streak: Fightin Ferrets ×1 · last meeting 2026 Wk 5 (Regular): Fightin Ferrets 188.54-133.8
- Lower: Steel City Champyinz at Tony's Talented Team · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Steel City Champyinz 1–1 Tony's Talented Team · regular season Steel City Champyinz 1–1 Tony's Talented Team · current regular-season streak: Tony's Talented Team ×1 · last meeting 2026 Wk 5 (Regular): Tony's Talented Team 190.84-148.42
- Lower: The Best in The 'Burgh at Tommy Phamclub · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The Best in The 'Burgh 1–1 Tommy Phamclub · regular season The Best in The 'Burgh 1–1 Tommy Phamclub · current regular-season streak: Tommy Phamclub ×1 · last meeting 2026 Wk 5 (Regular): Tommy Phamclub 182.34-174.78

## Coverage (spread the wealth — editorial §4a)
_Headline + subhead + news reel mentions in Weeks 10–12._
- **Not written about in 3 Pulses (give at least 2 of these a news item this week):** Jake's Jagoffs (U), Marco Clair Kardiac Attack (U)
- **Already heavy (≥3 mentions — needs a record or a first-ever to make the reel again):** Camp Kes (L) ×3, Fightin Ferrets (L) ×3, Southside Shooters (U) ×3, Steel City Champyinz (L) ×3, Turkey Hat Conglomerate (U) ×3
- **In a headline/subhead the last 2 weeks (don't lead with them again unless it's a record):** Mike Vicks Dog Sitting Co. (U), Sarge's Squad (L), South Hills FunShiners (U), Southside Shooters (U), Turkey Hat Conglomerate (U)

## Story hooks (history from gold; every team has some, so quiet teams get a turn)
_One or two per team are plenty. Use them for news items, Results notes and Coach of the Week notes. Score ranks compare only 2025-on games (scoring changed in 2025). Owner history follows the person across team names. Copy wording loosely, numbers exactly._
- **Bad Attitude Gang** (U, W vs Hadley's Comets): all-time series with Hadley's Comets (by owner, regular + playoffs) now 7–9 · playoff history: 2007 Semifinal won by ONE HOUSE DIVIDED; 2009 Quarterfinal won by Swissvale GallopingGhosts; 2011 Quarterfinal won by Bad Attitude Gang · best start through Week 13 since 2022 · trophy case: 1 title (last 2016); Lower-Tier title 2025; 5 Upper division titles (last 2021) · won Coach of the Week 11 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Camp Kes** (L, L vs 👻): lost 4 straight regular-season games (career long: 8) · trophy case: 1 title (last 2023); 2 Upper division titles (last 2019) · won Coach of the Week 6 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Fightin Ferrets** (L, W vs The V-Unit): all-time series with The V-Unit (by owner, regular + playoffs) now 11–10 · playoff history: 2013 Semifinal won by The V-Unit; 2020 Semifinal won by The V-Unit · best start through Week 13 since 2020 · trophy case: 2 titles (last 2015); 5 Upper division titles (last 2020) · won Coach of the Week 18 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Hadley's Comets** (U, L vs Bad Attitude Gang): all-time series with Bad Attitude Gang (by owner, regular + playoffs) now 9–7 · playoff history: 2007 Semifinal won by ONE HOUSE DIVIDED; 2009 Quarterfinal won by Swissvale GallopingGhosts; 2011 Quarterfinal won by Bad Attitude Gang · trophy case: 2 titles (last 2007); 7 Upper division titles (last 2023) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Happy Valley Hammer Time** (U, W vs The Big Bang Theory): all-time series with The Big Bang Theory (by owner, regular + playoffs) now 15–11 · snapped a 2-game losing run against them; first win over them since 2024 · best start through Week 13 since 2022 · trophy case: 3 titles (last 2017); 7 Upper division titles (last 2022) · won Coach of the Week 13 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Jake's Jagoffs** (U, W vs The Prodigal Sons): all-time series with The Prodigal Sons (by owner, regular + playoffs) now 12–13 · best start through Week 13 since 2015 · trophy case: 2 titles (last 2021); 3 Upper division titles (last 2021) · won Coach of the Week 10 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Marco Clair Kardiac Attack** (U, L vs South Hills FunShiners): all-time series with South Hills FunShiners (by owner, regular + playoffs) now 4–13 · playoff history: 2019 Championship won by Fort Myers Sunshiners · trophy case: 1 title (last 2012); 10 Upper division titles (last 2024) · won Coach of the Week 3 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Mike Vicks Dog Sitting Co.** (U, W vs Reilly's Reindeer): all-time series with Reilly's Reindeer (by owner, regular + playoffs) now 4–1 · no MAFFL title yet · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Portly Primates** (L, L vs The Best in The 'Burgh): all-time series with The Best in The 'Burgh (by owner, regular + playoffs) now 1–2 · 87.46 is the 2nd-lowest Lower score of 229 since 2025 · no MAFFL title yet
- **Reilly's Reindeer** (U, L vs Mike Vicks Dog Sitting Co.): all-time series with Mike Vicks Dog Sitting Co. (by owner, regular + playoffs) now 1–4 · trophy case: 3 titles (last 2024); 8 Upper division titles (last 2025) · won Coach of the Week 19 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Sarge's Squad** (L, L vs Steel City Champyinz): all-time series with Steel City Champyinz (by owner, regular + playoffs) now 1–2 · no MAFFL title yet
- **South Hills FunShiners** (U, W vs Marco Clair Kardiac Attack): all-time series with Marco Clair Kardiac Attack (by owner, regular + playoffs) now 13–4 · playoff history: 2019 Championship won by Fort Myers Sunshiners · won 3 straight regular-season games (career long: 9) · trophy case: 1 title (last 2019); 5 Upper division titles (last 2024) · won Coach of the Week 4 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Southside Shooters** (U, L vs Turkey Hat Conglomerate): all-time series with Turkey Hat Conglomerate (by owner, regular + playoffs) now 12–13 · lost 3 straight regular-season games (career long: 6) · trophy case: 2 Upper division titles (last 2025) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Steel City Champyinz** (L, W vs Sarge's Squad): all-time series with Sarge's Squad (by owner, regular + playoffs) now 2–1 · no MAFFL title yet
- **The Best in The 'Burgh** (L, W vs Portly Primates): all-time series with Portly Primates (by owner, regular + playoffs) now 2–1 · won 7 straight regular-season games (career long: 7) · no MAFFL title yet
- **The Big Bang Theory** (U, L vs Happy Valley Hammer Time): all-time series with Happy Valley Hammer Time (by owner, regular + playoffs) now 11–15 · loss ended a 2-game winning run against them · trophy case: 4 Upper division titles (last 2024) · won Coach of the Week 9 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The Prodigal Sons** (U, L vs Jake's Jagoffs): all-time series with Jake's Jagoffs (by owner, regular + playoffs) now 13–12 · lost 3 straight regular-season games (career long: 6) · trophy case: 3 titles (last 2025); 5 Upper division titles (last 2025) · won Coach of the Week 5 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **The V-Unit** (L, L vs Fightin Ferrets): all-time series with Fightin Ferrets (by owner, regular + playoffs) now 10–11 · playoff history: 2013 Semifinal won by The V-Unit; 2020 Semifinal won by The V-Unit · 68.60 is the 1st-lowest Lower score of 229 since 2025 · lost 4 straight regular-season games (career long: 9) · trophy case: 2 titles (last 2020); 3 Upper division titles (last 2017) · won Coach of the Week 12 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Tommy Phamclub** (L, W vs Tony's Talented Team): all-time series with Tony's Talented Team (by owner, regular + playoffs) now 2–1 · no MAFFL title yet
- **Tony's Talented Team** (L, L vs Tommy Phamclub): all-time series with Tommy Phamclub (by owner, regular + playoffs) now 1–2 · trophy case: 1 Upper division title (last 2023) · won Coach of the Week once back in 2013–22 (old award; it's bragging rights only now, so never mention money)
- **Turkey Hat Conglomerate** (U, W vs Southside Shooters): all-time series with Southside Shooters (by owner, regular + playoffs) now 13–12 · trophy case: 3 Upper division titles (last 2025) · won Coach of the Week 7 times back in 2013–22 (old award; it's bragging rights only now, so never mention money)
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
```  exit 0

### Vault data (gen_vault.py; a failure here never blocks the Pulse)
```
wrote lab/vault-data.js � 24 seasons � 173 KB
```  exit 0
