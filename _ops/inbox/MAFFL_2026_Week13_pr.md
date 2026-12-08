## Week 13 draft — ready for your review
**Stat corrections applied (ESPN):**
- Week 12 · Upper · Southside Shooters 113.52 → 114.52 (vs South Hills FunShiners, result unchanged)
- Week 12 · Lower · Sarge's Squad 165.28 → 166.28 (vs Tommy Phamclub, result unchanged)
- Week 12 · Lower · MAFFL Ghost 142.76 → 142.89 (vs Steel City Champyinz, result unchanged)

`weekly.html` edits in the Week 12 object for these:
- Southside `scoreB` 113.52 → 114.52; note "33.34 win" → "32.34" (146.86 − 114.52); `couldHaveWon` lostBy 33.34 → 32.34.
- Sarge's `scoreA` 165.28 → 166.28; note "by 40.92" → "by 41.92" (166.28 − 124.36).
- Ghost `scoreA` 142.76 → 142.89; note "by 24.32" → "by 24.45" (142.89 − 118.44); `couldHaveWon` lostBy and the Steel City news item 24.32 → 24.45.
- `latestChange` "lead by 0.52" → "1.52" (Sarge's corrected 1966.28 − Burgh 1964.76).
- Left as published: Week 12 standings, creditTracker value ("1965.28"), Elite 5 notes and the Coach board (scored / leftOnBench for Southside and Sarge's).

**Headline:** The Best in The 'Burgh (Ben) won an eighth straight and is 11-2, three games clear in Lower.
**Checks:** 11 games added ✅ · validate 8/8 ✅ (data log) · JS parses ✅ · check_pulse_week ✅ (Result: ✅ all required pieces present) · editorial checklist ✅
**What I did:**
- Wrote the Week 13 object from the facts file and ESPN report (standings, 11 results, Survivor unchanged, credit tracker, highest weekly, Elite 5, Coach of the Week with calls and board, news reel, Week 14 previews).
- Two Lower credit leads moved: Burgh took Most Team Points (since 13), Ferrets took Largest Blowout with 107.20 (since 13). Individual High carried (Purdy's 37.32 is below both marks).
- Applied the Week 12 stat corrections above.
- Wrote 3 headline options to `_ops/inbox/MAFFL_2026_Week13_headlines.json` (option 1 = the page's headline).
- Date stamp: Last Updated December 8, 2026; version pill unchanged (VERSION none).
**Needs your OK / questions:**
- The Week 14 featured games include South Hills FunShiners at Bad Attitude Gang (your team). It is the Div A game (BJ 9-4 vs Mike 8-5), so I kept it; swap in Hadley's Comets at Southside Shooters if you'd rather not.
- Coach of the Week Lower: Portly Primates are out (4 byes), so Camp Kes (2 holes) and The V-Unit (3 holes) stay in contention but did not place.
- Week 12 snapshots (credit tracker, Coach board) were left unchanged on purpose, so they differ slightly from corrected gold.
**LM to-do:** set ESPN 👻 Week 13 score to 123.54, and re-enter the Week 12 👻 score as 142.89 (par changed from 142.76).

---
### The draft, as readers will see it
**The Best in The 'Burgh (Ben) won an eighth straight and is 11-2, three games clear in Lower.**
Fightin Ferrets (Troz) scored 175.80, the week's top score in either tier, in a 107.20 win over The V-Unit (Johnson).

**News reel**
🤯 Can You Believe This?
- The V-Unit (Johnson) scored 68.60, the lowest Lower score since 2025, with J. Love's 28.76 and B. Nix's 28.42 on the bench. N. Bolton's 9.5 was the best of any starter.
- Portly Primates (Charlie) scored 87.46, the 2nd-lowest Lower score since 2025, with four starters on bye and B. Mayfield's 20.36 on the bench for G. Smith's 0.0.

🔥 Hot & Not
- Jake's Jagoffs (Jake) is 8-5, its best start through Week 13 since 2015, but its 62-81 all-play is only 9th among Upper's 12 teams.

🏟️ Playoff Race
- Marco Clair Kardiac Attack (Dave) is 7-6 and the 7th seed, one spot outside the six-team field, after a 23.66 loss to South Hills FunShiners (BJ). Dave has 10 Upper division titles, the last in 2024, but trails BJ by two games in Div A.

🪙 Credit Watch
- Two Lower credit leads changed hands. The Best in The 'Burgh (Ben) passed Sarge's Squad (Nick) for Most Team Points, 2132.76 to 2104.32, and Fightin Ferrets (Troz) took Largest Blowout from Ben's 69.22 with 107.20.

**Elite 5:** 1. The Best in The 'Burgh: 11-2 on eight straight, 75-29 all-play, most points in Lower. 2. Bad Attitude Gang: 95-48 all-play, most points in Upper, 57.38 win. 3. Fightin Ferrets: 67-37 all-play, 175.80 top score, Lower blowout lead, 7-6. 4. Turkey Hat Conglomerate: 89-54 all-play, 2057.00 points, 6-7. 5. Sarge's Squad: 63-41 all-play, 2104.32 points, 8-5, level for the 2nd promotion spot.
**Coach of the Week:** Upper: South Hills FunShiners (BJ), left 0.0 on the bench, a perfect 164.98 lineup. Lower: Tony's Talented Team (Brooks), left 0.3 (scored 109.6 of 109.9). Out: Portly Primates (4 byes). Could have won: Camp Kes (lost to 👻 by 10.84, left 13.6).
**Survivor:** Nobody went out; both tiers are settled (Turkey Hat Conglomerate in Upper, The Best in The 'Burgh in Lower).
**Credit Tracker:** Two Lower leads changed hands: The Best in The 'Burgh (Ben) took Most Team Points and Fightin Ferrets (Troz) took Largest Blowout. Both Individual High marks held, as Purdy's 37.32 fell short.

**Results**
- South Hills FunShiners 164.98 def. Marco Clair Kardiac Attack 141.32: Odunze's 24.9, Cousins' 24.68 and Charbonnet's 24.5 made 164.98, the week's top Upper score and a perfect lineup, and BJ now leads Dave 13–4 all-time.
- Bad Attitude Gang 164.04 def. Hadley's Comets 106.66: Allen's 25.68 and Sanders' 24.86 made it a 57.38 win, the biggest Upper margin of the week, though Mike still trails Brian/Ron 7–9 all-time.
- Mike Vicks Dog Sitting Co. 160.30 def. Reilly's Reindeer 139.36: DeVito's 25.7 led Braiden to a 20.94 win, and Joe left Mayfield's 20.36 on the bench for Penix's 0.0.
- Turkey Hat Conglomerate 156.02 def. Southside Shooters 112.36: Chase's 20.2 and Gibbs' 18.5 led a 43.66 win that put Ed 13–12 up on Fetrow all-time and sent Fetrow to a third straight loss.
- Jake's Jagoffs 153.98 def. The Prodigal Sons 121.74: Jefferson's 28.9 and Carter's 22.0 made it a 32.24 win, cutting Jon/Rick's all-time lead to 13–12 and handing Jon/Rick a third straight loss.
- Happy Valley Hammer Time 141.24 def. The Big Bang Theory 106.46: Purdy's 37.32, the week's top individual score, and Nix's 28.42 gave Tony a 34.78 win and his first over Dan since 2024.
- Fightin Ferrets 175.80 def. The V-Unit 68.60: Allen's 25.68, Odunze's 24.9 and Charbonnet's 24.5 made 175.80, the week's top score in either tier, in a 107.20 win over Johnson, whose 68.60 was the lowest Lower score since 2025.
- The Best in The 'Burgh 168.00 def. Portly Primates 87.46: Purdy's 37.32 and Cousins' 24.68 made it an eighth straight for Ben, by 80.54, even with Tate's 24.7 on the bench for Smith-Njigba's 3.2.
- Steel City Champyinz 160.90 def. Sarge's Squad 138.04: Ward's 30.1 and Barkley's 22.8 beat Nick by 22.86, and Dom now leads him 2–1 all-time.
- Tommy Phamclub 143.00 def. Tony's Talented Team 109.60: Young's 24.2 and Q. Williams' 18.5 beat Brooks by 33.40, though Brooks's lineup left only 0.3 on the bench.
- MAFFL Ghost 123.54 def. Camp Kes 112.70: 👻 beat Bo by 10.84 for a fifth straight Camp Kes loss, with Kincaid's 10.1 on Bo's bench for Loveland's 0.0.

**Week 14 featured games**
- Jake's Jagoffs at Mike Vicks Dog Sitting Co.: Both are 8-5 in Div B, and Jake holds the division and the 2nd seed only on credits, 15 to 5, so the winner takes it outright. Jake has beaten Braiden twice in a row, including 180.24-127.08 in Week 2.
- South Hills FunShiners at Bad Attitude Gang: BJ leads Div A at 9-4 and holds the 1st seed, a game ahead of Mike at 8-5, in a Div A game. Mike won their Week 4 meeting 185.86-152.36, and they met in the 2016 championship, which Mike won 137.98-131.08.
- Happy Valley Hammer Time at Marco Clair Kardiac Attack: Both are 7-6, but Tony leads Div C and holds the 3rd seed while Dave is the 7th seed, one spot outside the field. Tony won their 2009 and 2011 playoff meetings, and Dave's Kardiac Kids took 2012 and the last meeting, in Week 5 of 2024.
- Fightin Ferrets at Portly Primates: Troz is 7-6 and a game behind the 2nd promotion spot, and Charlie is 5-8 after scoring 87.46. Troz won their Week 5 meeting 188.54-133.8.
- The Best in The 'Burgh at Tommy Phamclub: Sam holds the 2nd promotion spot at 8-5 only on credits, 8 to 5, over Sarge's Squad, and faces Ben, who is 11-2 on eight straight. Sam won their Week 5 meeting 182.34-174.78.
---

To change anything, comment on this PR starting with @claude, e.g. "@claude lead with the Reilly game".
When it looks right, click **Merge pull request**. That publishes it.
