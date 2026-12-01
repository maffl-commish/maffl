## Week 12 draft — ready for your review
**Stat corrections applied (ESPN):**
- Week 11 · Upper · Hadley's Comets 183.40 → 182.90 (vs Marco Clair Kardiac Attack, result unchanged)
- Week 11 · Upper · Marco Clair Kardiac Attack 128.68 → 129.18
- Week 11 · Upper · Turkey Hat Conglomerate 148.12 → 148.62 (vs The Big Bang Theory)
- Week 11 · Upper · Southside Shooters 142.44 → 141.94 (vs Jake's Jagoffs)
- Week 11 · Lower · The V-Unit 130.94 → 130.44 (vs Tony's Talented Team)
- Week 11 · Lower · Portly Primates 149.58 → 150.58 (vs Sarge's Squad)
- Week 11 · Lower · MAFFL Ghost 133.37 → 133.44 (vs Tommy Phamclub)
- 👻 par changes: Week 11 133.37 → 133.44.

`weekly.html` edits in the Week 11 object (no winners flipped):
- Scores: Hadley's 182.90, Marco 129.18, Turkey Hat 148.62, Southside 141.94, V-Unit 130.44, Portly 150.58, 👻 133.44.
- Margins recomputed from the corrected scores: 182.90 − 129.18 = 53.72 (was 54.72); 148.62 − 134.72 = 13.90 (was 13.40); 147.28 − 141.94 = 5.34 (was 4.84); 132.80 − 130.44 = 2.36 (was 1.86); 215.26 − 150.58 = 64.68 (was 65.68); 133.44 − 124.22 = 9.22 (was 9.15, in the results note, the news item and Coach "could have won").
- Southside's 142.44 → 141.94 in the subhead, the results note and the Survivor note; the Survivor gap 148.62 − 141.94 = 6.68 (was 5.68).
- Hadley's 183.40 → 182.90 in the Elite 5 note.
- Left as published: standings, creditTracker, highestWeekly (Week 11 Upper still shows 183.40), the Coach board and `scored` figures.

**Headline:** South Hills FunShiners (BJ) is 8-4 and Upper's top seed, with five teams one game behind at 7-5.
**Checks:** 11 games added ✅ · validate 8/8 ✅ (data log) · JS parses ✅ · check_pulse_week ✅ (Result: ✅ all required pieces present) · editorial checklist ✅
**What I did:**
- Wrote the Week 12 object from the facts file and the ESPN report; standings, Credit Tracker and Highest Weekly are copied from the facts file. Individual High carried forward (Gibbs' 43.2 is below 47.46 and 46.82).
- Both Survivor tiers were already settled, so nobody went out; Southside's `recent` flag is now false.
- Elite 5 follows the all-play rubric: Burgh, Bad Attitude Gang, Hadley's, Sarge's, Ferrets. The all-play numbers are in a comment above it.
- Coach of the Week and the full board come from OUTPUT 2e, with 9 missed calls (two marked as costing the game: Tony's Talented Team, Camp Kes) and 5 "could have won" teams.
- Week 13 preview uses the ESPN pairings; featured games are Marco at South Hills, Jake's at Prodigal Sons, Happy Valley at Big Bang, V-Unit at Ferrets and Sarge's at Steel City.
- Wrote three headline options to `MAFFL_2026_Week12_headlines.json` (1 = the page's, 2 = Tony's Talented Team / Stevenson, 3 = Hadley's Comets).
**Needs your OK / questions:**
- The Week 11 Coach of the Week card still shows V-Unit's `scored` 130.94 and the other corrected teams' old scores. I didn't touch it because the best-possible and bench figures aren't in the corrections file. Say if you want them updated.
- Heavy-coverage teams (Southside, Turkey Hat, Reilly's, Sarge's, Burgh, Big Bang, V-Unit, Tommy) stay out of the headline and news reel, per the Coverage section. Sarge's holds Lower's Most Team Points lead over the Burgh by only 0.52, and that is covered in the Credit Tracker line.
**LM to-do:** set ESPN 👻 Week 12 score to 142.76, and re-enter the Week 11 👻 score as 133.44 (par changed from 133.37).

---
### The draft, as readers will see it
**South Hills FunShiners (BJ) is 8-4 and Upper's top seed, with five teams one game behind at 7-5.**
Mike Vicks Dog Sitting Co. (Braiden) snapped a four-game losing streak with 178.74, the top Upper score of the week.

**News reel**
🤯 Can You Believe This?
- Tony's Talented Team (Brooks) had J. Gibbs' 43.2, the week's top individual score, and still lost by 2.00 to Portly Primates (Charlie), with R. Stevenson's 38.0 on the bench for J. Tyson's 3.8.
- Steel City Champyinz (Dom) left 52.12 on the bench, the most of any team, and lost to 👻 by 24.32. C. Ward's 26.42 sat there while M. Stafford's 2.6 started.

💸 Big Spenders
- Fightin Ferrets (Troz) spent $37 on Thursday's waivers, $21 on B. Aiyuk and $16 on M. Rudolph. Aiyuk was cut by Friday night, and Rudolph's 11.68 sat on the bench behind J. Allen's 1.54.

🏟️ Playoff Race
- Happy Valley Hammer Time (Tony) is the 4th seed at 6-6 only because it leads Div C. Three teams at 7-5 sit behind it as the 5th, 6th and 7th seeds.
- Hadley's Comets (Brian/Ron) has won three straight and holds the 3rd seed at 7-5. Its 83-49 all-play is second-best in Upper.

⚔️ Rivalry Corner
- Fightin Ferrets (Troz) beat Camp Kes (Bo) for the first time since 2016, ending a four-game losing run against him. Bo still leads the series 4–3, and his best lineup would have won by 6.2.

**Elite 5:**
1. The Best in The 'Burgh (Ben): 10-2 on seven straight wins, with a 68-28 all-play, the best of any team in either tier, and 1964.76 points. The 196.40 was the week's top score.
2. Bad Attitude Gang (Mike): an 85-47 all-play, the best in Upper, and 1919.22 points, the most in Upper. A 13.80 loss with 26.26 on the bench dropped the Gang to 7-5.
3. Hadley's Comets (Brian/Ron): an 83-49 all-play, second in Upper, with 1905.80 points and three straight wins. At 7-5 the Comets lead Div D and hold the 3rd seed.
4. Sarge's Squad (Nick): a 59-37 all-play, four straight wins and 1965.28 points, the most in either tier. At 8-4 Nick holds the 2nd promotion spot.
5. Fightin Ferrets (Troz): a 59-37 all-play, level with Sarge's Squad, and 1889.36 points, third in Lower, though the record is only 6-6. The 20.40 win over Camp Kes was the first over Bo since 2016.

**Coach of the Week:** Upper: Turkey Hat Conglomerate (Ed) left 2.8 on the bench (scored 144.58 of 147.38). Lower: The Best in The 'Burgh (Ben) left 5.46 (scored 196.4 of 201.86). Nobody was knocked out. Note: Turkey Hat Conglomerate (Ed) left 2.8 in Upper and The Best in The 'Burgh (Ben) left 5.46 in Lower on a 196.40 week. Tony's Talented Team (Brooks) left Stevenson's 38.0 on the bench and lost by 2.00.
**Survivor:** Nobody went out; both tiers are settled (Turkey Hat Conglomerate in Upper, The Best in The 'Burgh in Lower).
**Credit Tracker:** No lead changed hands. Sarge's Squad (Nick) holds Lower's Most Team Points lead by 0.52 over The Best in The 'Burgh (Ben), and Gibbs' 43.2 fell short of both Individual High marks.

**Results** (one line each):
- Mike Vicks Dog Sitting Co. 178.74 def. The Prodigal Sons 124.86: Milton's 35.74 powered the week's top Upper score and a 53.88 win, and Braiden leads the all-time series with Jon/Rick 5–1. Jon/Rick left Coker's 22.2 on the bench for Brown's 3.0.
- Reilly's Reindeer 175.34 def. Happy Valley Hammer Time 138.86: D. Smith's 32.0 and Swift's 22.2 beat Tony by 36.48 and left Joe one win behind in the all-time series, 8–9.
- The Big Bang Theory 175.06 def. Jake's Jagoffs 119.82: J. Williams' 30.3 and C. Williams' 29.3 made it a 55.24 win, the biggest Upper margin of the week, and Dan leads Jake 4–1 all-time. Jake left Darnold's 18.04 on the bench, more than any starter.
- Marco Clair Kardiac Attack 164.56 def. Bad Attitude Gang 150.76: Stevenson's 38.0 carried Dave to a 13.80 win and a 13–8 lead in the all-time series, and Mike left 26.26 on the bench, enough to have won.
- Hadley's Comets 151.38 def. Turkey Hat Conglomerate 144.58: Prescott's 28.54 and Burrow's 21.14 beat Gibbs' 43.2, the week's top individual score, by 6.80, and Brian/Ron leads Ed 8–1 all-time.
- South Hills FunShiners 146.86 def. Southside Shooters 113.52: Robinson's 24.3 led a 33.34 win that put BJ 9–3 up on Fetrow all-time, with Fetrow's 35.1 left on the bench enough to have won.
- The Best in The 'Burgh 196.40 def. The V-Unit 133.06: J. Williams' 30.3 and Irving's 27.7 made 196.40, the week's top score in either tier, and a 63.34 win for Ben's seventh straight.
- Portly Primates 180.72 def. Tony's Talented Team 178.72: Hubbard's 40.0 won it by 2.00 over Brooks, who had Gibbs' 43.2 but left Stevenson's 38.0 on the bench for Tyson's 3.8.
- Sarge's Squad 165.28 def. Tommy Phamclub 124.36: Prescott's and Stroud's 28.54 each made it four straight for Nick, by 40.92, and he now leads Sam 3–1 all-time.
- 👻 142.76 def. Steel City Champyinz 118.44: 👻 beat Dom by 24.32 even with Milton's 35.74, as Dom left Ward's 26.42 on the bench for Stafford's 2.6.
- Fightin Ferrets 130.96 def. Camp Kes 110.56: Odunze's 20.7 and Schwesinger's 19.5 gave Troz his first win over Bo since 2016, by 20.40, ending a four-game losing run against him.

**Week 13 featured games:**
- Marco Clair Kardiac Attack at South Hills FunShiners: BJ has beaten Dave eight straight in the regular season, including 168.86-114.32 in Week 3, and beat him in the 2019 title game. BJ leads Div A at 8-4 with the 1st seed, and Dave is the 6th seed at 7-5.
- Jake's Jagoffs at The Prodigal Sons: Jake leads Div B at 7-5 only on credits, 15 to 5, over Braiden, so a slip matters. He has beaten Jon/Rick five straight in the regular season, including 150.2-142.78 in Week 3, and Jon/Rick is 5-7 and 8th.
- Happy Valley Hammer Time at The Big Bang Theory: Tony leads Div C at 6-6, with Dan a game back at 5-7, so the division lead is on the line. Dan has won the last two meetings, including Week 1, 174.8-124.14.
- The V-Unit at Fightin Ferrets: both are 6-6, two games behind the 2nd promotion spot. Johnson won both playoff meetings, the 2013 semifinal by 0.86 and the 2020 semifinal by 45.84, but Troz won their Week 4 meeting 175.9-124.0.
- Sarge's Squad at Steel City Champyinz: Nick is 8-4 and holds the 2nd promotion spot by a game over Sam, with Dom two back at 6-6. Dom won their Week 4 meeting by 4.40, 166.12-161.72.
---

To change anything, comment on this PR starting with @claude, e.g. "@claude lead with the Reilly game".
When it looks right, click **Merge pull request**. That publishes it.
