# Week 15 data log (robot, Windows runner)

### Append week to gold (ingest_week.py)
```
Appended week 15: 8 matchup rows (CRLF) · 48 top-performer rows (CRLF) · score_sum 2344.66
Stat corrections reported for earlier weeks: none
```  exit 0

### Apply ESPN stat corrections to earlier weeks (apply_corrections.py)
```
No stat corrections.
```  exit 0

### CE-1 generator, check (expect 1 = additions)
```
[gold] MAFFL_Matchups_Clean.csv: 2888 rows, 2005-2026, all owner strings resolved.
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
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x15
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2543 -> 2545 rows; append-only drift check passed.
[matchups-data.js] DIFFERS -- 2529 -> 2531 rows (14 Ghost row(s) excluded); append-only drift check passed.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 4 updated; append-only drift check passed.
check-only (no -Write); nothing written.
```  exit 1

### CE-1 generator, write
```
[gold] MAFFL_Matchups_Clean.csv: 2888 rows, 2005-2026, all owner strings resolved.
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
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x15
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[MAFFL_Matchups_NoConsolation.csv] DIFFERS -- 2543 -> 2545 rows; append-only drift check passed.
[MAFFL_Matchups_NoConsolation.csv] WROTE.
[matchups-data.js] DIFFERS -- 2529 -> 2531 rows (14 Ghost row(s) excluded); append-only drift check passed.
[matchups-data.js] WROTE.
[MAFFL_Points_By_Season.csv] DIFFERS -- 358 -> 358 rows; append-only drift check passed.
[MAFFL_Points_By_Season.csv] WROTE.
[MAFFL_Points_AllTime.csv] DIFFERS -- 34 -> 34 rows, 4 updated; append-only drift check passed.
[MAFFL_Points_AllTime.csv] WROTE.
```  exit 1

### CE-1 generator, re-check (expect 0 = in sync)
```
[gold] MAFFL_Matchups_Clean.csv: 2888 rows, 2005-2026, all owner strings resolved.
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
  Registry-resolved spelling: 'Jon Fetrow/ Casey Trozzo' -> 'Jon Fetrow' (jon-fetrow) x15
  G-8: 164 owner-season(s) <= 2025 carry frozen Post_ values that differ from the matchup-derived playoff set (carried, not fixed).
[MAFFL_Matchups_NoConsolation.csv] ROUND-TRIP EXACT -- byte-identical (2545 -> 2545 rows).
[matchups-data.js] ROUND-TRIP EXACT -- byte-identical (2531 -> 2531 rows (14 Ghost row(s) excluded)).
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
# MAFFL 2026 Week 15 — Pulse facts (computed from gold)
Source: pulse_facts.py v0.2. Numbers only; copy them exactly. Sort order = rulebook tiebreak (record → credits → points).

## Standings (FINAL regular season, through Week 14; the postseason doesn't change them: copy them unchanged)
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

## Postseason after Week 15 (MAFFL bracket; the page's 🏆 Postseason Center builds itself, this is for prose)
Final Upper seeds: 1 Bad Attitude Gang · 2 Jake's Jagoffs · 3 Hadley's Comets · 4 Happy Valley Hammer Time · 5 South Hills FunShiners · 6 Marco Clair Kardiac Attack · 7 Mike Vicks Dog Sitting Co. · 8 The Prodigal Sons · 9 Turkey Hat Conglomerate · 10 Reilly's Reindeer · 11 The Big Bang Theory · 12 Southside Shooters
Final Lower seeds: 1 The Best in The 'Burgh · 2 Sarge's Squad · 3 Tommy Phamclub · 4 Fightin Ferrets · 5 Steel City Champyinz · 6 The V-Unit · 7 Tony's Talented Team · 8 Portly Primates · 9 Camp Kes
**This week's MAFFL games (Week 15)**
- Upper · Wild Card (#4 Happy Valley Hammer Time v #5 South Hills FunShiners): Happy Valley Hammer Time 146.32 def. South Hills FunShiners 94.04 · stakes: loser +6 CR (Wild Card loss)
- Upper · Wild Card (#3 Hadley's Comets v #6 Marco Clair Kardiac Attack): Marco Clair Kardiac Attack 168.76 def. Hadley's Comets 162.92 · stakes: loser +6 CR (Wild Card loss)
- Upper · Consolation series #7 v #8, Game 1 (#7 Mike Vicks Dog Sitting Co. v #8 The Prodigal Sons): Mike Vicks Dog Sitting Co. 172.50 def. The Prodigal Sons 139.30 · stakes: winner finishes 7th (+5 CR); loser 8th (+4 CR)
- Upper · Relegation Showdown, Game 1 (#9 Turkey Hat Conglomerate v #10 Reilly's Reindeer): Reilly's Reindeer 181.78 def. Turkey Hat Conglomerate 155.44 · stakes: winner stays in Upper (+3 CR); loser goes down to Lower (+1 CR)
- Upper · Consolation series #11 v #12, Game 1 (#11 The Big Bang Theory v #12 Southside Shooters): The Big Bang Theory 159.14 def. Southside Shooters 73.50 · stakes: both are relegated; winner +1 CR, loser 0
- Lower · Promotion Consolation, Game 1 (#1 The Best in The 'Burgh v #2 Sarge's Squad): The Best in The 'Burgh 184.36 def. Sarge's Squad 166.24 · stakes: both move up to Upper; winner takes the Lower title (+15 CR), loser +12 CR
- Lower · Promotion Showdown, Game 1 (#3 Tommy Phamclub v #4 Fightin Ferrets): Fightin Ferrets 177.70 def. Tommy Phamclub 122.78 · stakes: winner moves up to Upper (+10 CR); loser stays in Lower (+8 CR)
**Series after this week** (best of 3, first to 2)
- Upper · Consolation series #7 v #8: #7 Mike Vicks Dog Sitting Co. 1-0 #8 The Prodigal Sons
- Upper · Relegation Showdown: #9 Turkey Hat Conglomerate 0-1 #10 Reilly's Reindeer
- Upper · Consolation series #11 v #12: #11 The Big Bang Theory 1-0 #12 Southside Shooters
- Lower · Promotion Consolation: #1 The Best in The 'Burgh 1-0 #2 Sarge's Squad
- Lower · Promotion Showdown: #3 Tommy Phamclub 0-1 #4 Fightin Ferrets
**No-stakes games** (ESPN paired these teams; nothing rides on them, a one-line result note each is enough)
- Lower: Portly Primates 127.32 def. Camp Kes 112.56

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

(Survivor and every Credit Tracker award except Individual High are final as of Week 14: copy them unchanged from last week's object. Individual High still counts postseason games.)

## Credit Tracker leaders (status 'leading' until the award is mathematically locked)
- Most Team Points Scored — Upper: Bad Attitude Gang · 2313.60 through Wk 15 · since 6
- Most Team Points Scored — Lower: The Best in The 'Burgh · 2312.48 through Wk 15 · since 13
- Largest Blowout Victory — Upper: Bad Attitude Gang · 104.50 over South Hills FunShiners (Wk 14) · since 14
- Largest Blowout Victory — Lower: Fightin Ferrets · 107.70 over The V-Unit (Wk 13) · since 13
- Individual high THIS WEEK — Upper (MAFFL postseason games only): B. Young, The Prodigal Sons, 38.5  → compare with last week's creditTracker value; the season leader changes only if this is higher. Real player points: a Double Player Bonus never counts toward Individual High (commish ruling 12/13/2026).
- Individual high THIS WEEK — Lower (MAFFL postseason games only): J. Allen, Fightin Ferrets, 39.54  → compare with last week's creditTracker value; the season leader changes only if this is higher. Real player points: a Double Player Bonus never counts toward Individual High (commish ruling 12/13/2026).

## Highest weekly score this week
- Regular season over: no entry this week; carry highestWeekly unchanged.

## Week 16 pairings + head-to-head (all MAFFL history, by owner)
_Postseason: MAFFL's Week 16 games from the bracket (away = lower seed). The ESPN pull's OUTPUT 5 may still show ESPN's own bracket, so don't use it. Each line names the round and what rides on it._
- Upper: Happy Valley Hammer Time at Bad Attitude Gang · Semifinal (#1 v #4) · loser +7 CR (semifinal loss); winner plays for the title · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Happy Valley Hammer Time 14–18 Bad Attitude Gang · regular season Happy Valley Hammer Time 12–17 Bad Attitude Gang · current regular-season streak: Happy Valley Hammer Time ×1 · playoff meetings: 2011 ThirdPlace won by Happy Valley Hammer Time 98.5-63.5; 2017 Quarterfinal won by Happy Valley Hammer Time 140.36-129.04; 2018 Quarterfinal won by Bad Attitude Gang 141.76-107.2 · last meeting 2026 Wk 3 (Regular): Happy Valley Hammer Time 169.32-153.72
- Upper: Marco Clair Kardiac Attack at Jake's Jagoffs · Semifinal (#2 v #6) · loser +7 CR (semifinal loss); winner plays for the title · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Marco Clair Kardiac Attack 4–2 Jake's Jagoffs · regular season Marco Clair Kardiac Attack 4–2 Jake's Jagoffs · current regular-season streak: Marco Clair Kardiac Attack ×1 · last meeting 2026 Wk 9 (Regular): Marco Clair Kardiac Attack 152.06-123.24
- Upper: The Prodigal Sons at Mike Vicks Dog Sitting Co. · Consolation series #7 v #8, Game 2 (series 1-0) (#7 v #8) · winner finishes 7th (+5 CR); loser 8th (+4 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) The Prodigal Sons 1–5 Mike Vicks Dog Sitting Co. · regular season The Prodigal Sons 1–5 Mike Vicks Dog Sitting Co. · current regular-season streak: Mike Vicks Dog Sitting Co. ×2 · last meeting 2026 Wk 15 (Consolation): Mike Vicks Dog Sitting Co. 172.5-139.3
- Upper: Reilly's Reindeer at Turkey Hat Conglomerate · Relegation Showdown, Game 2 (series 0-1) (#9 v #10) · winner stays in Upper (+3 CR); loser goes down to Lower (+1 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Reilly's Reindeer 7–1 Turkey Hat Conglomerate · regular season Reilly's Reindeer 6–1 Turkey Hat Conglomerate · current regular-season streak: Turkey Hat Conglomerate ×1 · playoff meetings: 2022 ThirdPlace won by Reilly's Reindeer 68.4-48.8 · last meeting 2026 Wk 15 (Consolation): Reilly's Reindeer 181.78-155.44
- Upper: Southside Shooters at The Big Bang Theory · Consolation series #11 v #12, Game 2 (series 1-0) (#11 v #12) · both are relegated; winner +1 CR, loser 0 · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Southside Shooters 7–9 The Big Bang Theory · regular season Southside Shooters 6–8 The Big Bang Theory · current regular-season streak: Southside Shooters ×1 · playoff meetings: 2023 Quarterfinal won by The Big Bang Theory 81.56-79.34; 2024 Quarterfinal won by Southside Shooters 142.26-107.36 · last meeting 2026 Wk 15 (Consolation): The Big Bang Theory 159.14-73.5
- Lower: Sarge's Squad at The Best in The 'Burgh · Promotion Consolation, Game 2 (series 1-0) (#1 v #2) · both move up to Upper; winner takes the Lower title (+15 CR), loser +12 CR · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Sarge's Squad 1–2 The Best in The 'Burgh · regular season Sarge's Squad 1–2 The Best in The 'Burgh · current regular-season streak: The Best in The 'Burgh ×2 · last meeting 2026 Wk 15 (Consolation): The Best in The 'Burgh 184.36-166.24
- Lower: Fightin Ferrets at Tommy Phamclub · Promotion Showdown, Game 2 (series 0-1) (#3 v #4) · winner moves up to Upper (+10 CR); loser stays in Lower (+8 CR) · all-time (regular + playoffs, no consolation; matches the page's ⚔️ strip) Fightin Ferrets 1–0 Tommy Phamclub · regular season Fightin Ferrets 1–0 Tommy Phamclub · current regular-season streak: Fightin Ferrets ×1 · last meeting 2026 Wk 15 (Consolation): Fightin Ferrets 177.7-122.78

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
Week 15: 62 missed calls, 4 bench>starters, 48 top performers, 2 highs, 5 bids
```  exit 0

### Vault data (gen_vault.py; a failure here never blocks the Pulse)
```
wrote lab/vault-data.js � 24 seasons � 173 KB
```  exit 0
