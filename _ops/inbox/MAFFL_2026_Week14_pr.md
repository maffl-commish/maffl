## Week 14 draft — ready for your review
**Stat corrections applied (ESPN):**
- Week 13 · Upper · Hadley's Comets 106.66 → 105.66 · Jake's Jagoffs 153.98 → 152.98 · The Big Bang Theory 106.46 → 105.96 (no results changed)
- Week 13 · Lower · The V-Unit 68.60 → 68.10 · MAFFL Ghost 123.54 → 123.48 (no results changed)
- 👻 par changes: Week 13 123.54 → 123.48 (LM: re-enter in ESPN)

`weekly.html` edits to the Week 13 object for these (margins recomputed as the two corrected scores subtracted):
- `scoreB` Hadley's 105.66, `scoreA` Jake's 152.98, `scoreB` Big Bang 105.96, `scoreB` V-Unit 68.10, `scoreA` 👻 123.48.
- Bad Attitude Gang over Hadley's: 164.04 − 105.66 = 58.38 (was 57.38), in the Results note and the Elite 5 note.
- Jake's over Prodigal Sons: 152.98 − 121.74 = 31.24 (was 32.24).
- Happy Valley over Big Bang: 141.24 − 105.96 = 35.28 (was 34.78).
- Ferrets over V-Unit: 175.80 − 68.10 = 107.70 (was 107.20), in the subhead, the Results note, the Elite 5 note and the Credit Watch item. The V-Unit's 68.10 is quoted in the Results note and the Can You Believe This? item.
- 👻 over Camp Kes: 123.48 − 112.70 = 10.78 (was 10.84), in the Results note, couldHaveWon `lostBy` and the Coach note.
- Left as published: Week 13's standings, creditTracker (Lower Largest Blowout still reads 107.20 there), highestWeekly, and the Coach `board` `scored` values. Week 14 carries 107.70.

**Headline:** The bracket is set: Jake's Jagoffs (Jake) and Bad Attitude Gang (Mike) take Upper's two byes.
**Checks:** 11 games added ✅ · validate 8/8 ✅ (data log) · JS parses ✅ · check_pulse_week ✅ (Result: ✅ all required pieces present, no balance notes) · editorial checklist ✅
**What I did:**
- Corrected the Week 13 object for the five ESPN stat changes (above).
- Wrote the Week 14 object from the facts file and ESPN report: standings, 11 results, Survivor (unchanged), Credit Tracker, highestWeekly, Elite 5, Coach of the Week with board and calls, news reel, and Week 15 previews from MAFFL's bracket (not ESPN's OUTPUT 5).
- Covered both commish notes. The Double Player Bonus has a Credit Watch item and the Reilly's Reindeer Results note. The bracket has three 🏆 The Bracket items, the last sentence of one pointing to the Postseason Center. No bracket data or `postseasonNote` is written. I left out the Week 13 `scenarios` card.
- The bonus is in the score: Reilly's Reindeer's 180.40 is the 145.12 Coach "Scored" plus J. Love's 35.28, so the ESPN adjustment was made. The win was by 40.78, bigger than the bonus, so I wrote that it didn't decide the game. Individual High uses Love's real 35.28 and stays unchanged.
- Stamped the date pill: Last Updated December 15, 2026. I did not bump the version; there was no VERSION line, so the default is none.
- Headline options 2 and 3 are in `_ops/inbox/MAFFL_2026_Week14_headlines.json`. Option 2 leads with the credit spend and option 3 with the Lower title game.
**Needs your OK / questions:**
- Highest Weekly is Bad Attitude Gang's 230.34, not Reilly's Reindeer's 180.40, so the note's "ask before awarding" case didn't come up.
- I let Fightin Ferrets, The Best in The 'Burgh and Sarge's Squad into the reel (all already heavy) because your notes ask for the Lower bracket. Bad Attitude Gang is in the headline and one reel item; the item is record-level (the highest Upper score since 2025).
- `check_pulse_week.py` also wrote `_ops/inbox/MAFFL_2026_Week14_check.md`.
**LM to-do:** set ESPN 👻 Week 14 score to 147.34, and re-enter Week 13's 👻 as 123.48 (was 123.54).

---
### The draft, as readers will see it
**The bracket is set: Jake's Jagoffs (Jake) and Bad Attitude Gang (Mike) take Upper's two byes.**
The Prodigal Sons (Jon/Rick) beat Turkey Hat Conglomerate (Ed) to stay safe from relegation and sent Ed into the Relegation Showdown.

**News reel**
🪙 Credit Watch
- Reilly's Reindeer (Joe) made the first credit spend since credits began in 2025: 10 on a Double Player Bonus. J. Love's 35.28 counted twice in a 180.40-139.62 win over The Big Bang Theory (Dan), Joe's brother, but the margin was 40.78, so the bonus didn't decide it.
- Bad Attitude Gang (Mike) scored 230.34, the highest Upper score of 336 since 2025, and its 104.50 win over South Hills FunShiners (BJ) took Upper's Largest Blowout lead.

🏆 The Bracket
- The Upper Wild Cards are South Hills FunShiners at Happy Valley Hammer Time (Tony) and Marco Clair Kardiac Attack (Dave) at Hadley's Comets (Brian/Ron). The winners play the two byes in Week 16.
- Turkey Hat Conglomerate (Ed) hosts the #10 seed in the Relegation Showdown, and The Big Bang Theory and Southside Shooters (Fetrow) are relegated. Every game, series and credit at stake is in the 🏆 Postseason Center at the top of this Pulse.
- In Lower, The Best in The 'Burgh (Ben) and Sarge's Squad (Nick) are both promoted and meet for the Lower title, and Fightin Ferrets (Troz) at Tommy Phamclub (Sam) is the Promotion Showdown.

🤯 Can You Believe This?
- The V-Unit (Johnson) beat Camp Kes (Bo) 128.58-92.82 with J. Love's 35.28 on the bench, more than any starter, whose best was J. Burrow's 13.68.

**Elite 5:**
1. The Best in The 'Burgh (Ben): 12-2 on nine straight wins, with an 82-30 all-play, the best of any team in either tier, and 2312.48 points, the most in Lower. The 179.72 beat Tommy Phamclub by 20.98.
2. Bad Attitude Gang (Mike): A 106-48 all-play, the best in Upper, and 2313.60 points, the most of any team in either tier. The 230.34 was the week's top score and a 104.50 win.
3. Fightin Ferrets (Troz): A 75-37 all-play, second in Lower, and 2256.94 points. The 191.78 was Lower's top score of the week in a 43.16 win, and the 8-6 record earned the Promotion Showdown.
4. Turkey Hat Conglomerate (Ed): A 96-58 all-play and 2217.06 points, both second in Upper, though the record is 6-8 and a 35.90 loss to The Prodigal Sons put Ed in the Relegation Showdown. Ed is also the Upper Survivor winner.
5. Sarge's Squad (Nick): A 67-45 all-play and 2260.48 points, second in Lower. At 9-5 Nick takes the #2 seed after the 8.82 win over 👻.

**Coach of the Week:**
- Upper: Marco Clair Kardiac Attack (Dave) left 1.6 on the bench (scored 143.6 of 145.2). Next: Jake's Jagoffs 4.1, Hadley's Comets 4.9.
- Lower: Sarge's Squad (Nick) left 7.7 on the bench (scored 156.16 of 163.86). Next: The Best in The 'Burgh 11.2, Steel City Champyinz 17.64. Out: Camp Kes (4 holes).
- 🔄 Could have won: Portly Primates (lost by 43.16, left 54.6) and Happy Valley Hammer Time (lost by 0.46, left 12.9).
- Biggest calls: The V-Unit benched J. Love's 35.28 for T. Lawrence's 9.7 (25.58); The Big Bang Theory benched A. Richardson Sr.'s 32.5 for F. Mendoza's 10.34 (22.16); Portly Primates benched J. Herbert's 37.58 for G. Smith's 15.44 (22.14); Bad Attitude Gang benched S. Rattler's 32.88 for S. Sanders' 17.7 (15.18); Happy Valley Hammer Time benched B. Tuten's 13.9 for J. Downs' 2.2 (11.7, cost the game).

**Survivor:** Both tiers are settled, so nobody went out this week (Turkey Hat Conglomerate in Upper, The Best in The 'Burgh in Lower).
**Credit Tracker:** Upper's Largest Blowout changed hands: Bad Attitude Gang (Mike) took it with 104.50 over South Hills FunShiners. Most Team Points held in both tiers and both Individual High marks held, as Allen's 42.14 fell short.

**Results** (one line each):
- Bad Attitude Gang 230.34 def. South Hills FunShiners 125.84: Allen's 42.14, Hubbard's 37.5 and Smith-Njigba's 35.1 made 230.34, the week's top score in either tier, in a 104.50 win that put Mike 5–3 up on BJ all-time.
- The Prodigal Sons 195.96 def. Turkey Hat Conglomerate 160.06: Herbert's 37.58 and Young's 36.18 made it a 35.90 win, Jon/Rick's first over Ed since 2024, and it left Ed in the Relegation Showdown.
- Jake's Jagoffs 191.72 def. Mike Vicks Dog Sitting Co. 118.98: Darnold's 39.36 led a 72.74 win that took Div B and a bye for Jake, who now leads Braiden 3–2 all-time.
- Reilly's Reindeer 180.40 def. The Big Bang Theory 139.62: Joe's Double Player Bonus counted J. Love's 35.28 twice, but the win was 40.78, so the bonus didn't decide it. Dan left A. Richardson Sr.'s 32.5 on the bench and is relegated.
- Hadley's Comets 151.28 def. Southside Shooters 102.70: Dalton's 22.0 and Simpson's 15.0 led a 48.58 win that took Div D and the #3 seed, and Fetrow ended with a fourth straight loss.
- Marco Clair Kardiac Attack 143.60 def. Happy Valley Hammer Time 143.14: Ward's 25.54 and Olave's 20.6 made it a 0.46 win, and Tony left B. Tuten's 13.9 on the bench for J. Downs' 2.2.
- Fightin Ferrets 191.78 def. Portly Primates 148.62: Allen's 42.14 and Goff's 29.84 made 191.78, Lower's top score, in a 43.16 win, and Charlie left J. Herbert's 37.58 on the bench.
- The Best in The 'Burgh 179.72 def. Tommy Phamclub 158.74: Smith-Njigba's 35.1 and Purdy's 23.48 made it a 20.98 win and a ninth straight for Ben, who finished 12-2.
- Tony's Talented Team 166.66 def. Steel City Champyinz 147.40: Darnold's 39.36 and A. Richardson Sr.'s 32.5 made a 19.26 win for Brooks and left Dom at 7-7, outside the top four.
- Sarge's Squad 156.16 def. 👻 147.34: Golden's 21.4 and Olave's 20.6 beat 👻 by 8.82 and gave Nick the #2 seed.
- The V-Unit 128.58 def. Camp Kes 92.82: Burrow's 13.68 led a 35.76 win with J. Love's 35.28 on Johnson's bench, and Bo finished 2-12 on a sixth straight loss.

**Week 15 featured games:**
- South Hills FunShiners at Happy Valley Hammer Time (Wild Card, #5 at #4): the winner plays top seed Bad Attitude Gang in Week 16. BJ won their Week 7 meeting 145.18-135.0, and Tony arrives off a 0.46 loss in which B. Tuten's 13.9 sat on his bench.
- Marco Clair Kardiac Attack at Hadley's Comets (Wild Card, #6 at #3): the winner plays 2nd seed Jake's Jagoffs. Brian/Ron has won their last two, including 182.9-129.18 in Week 11, but Dave's Kardiac Kids took the 2009 third-place game and the 2012 championship between them.
- Reilly's Reindeer at Turkey Hat Conglomerate (Relegation Showdown, #10 at #9, Game 1): the winner stays in Upper (+3 credits) and the loser goes down (+1). Ed won their Week 3 meeting 181.8-123.26, but Joe won the 2022 third-place game between them.
- Sarge's Squad at The Best in The 'Burgh (Promotion Consolation, Game 1): both move up, and the winner takes the Lower title and +15 credits, the loser +12. Ben won their Week 8 meeting 169.52-136.52 and arrives on nine straight wins.
- Fightin Ferrets at Tommy Phamclub (Promotion Showdown, #4 at #3, Game 1): the winner moves up (+10 credits) and the loser stays in Lower (+8). Troz won their Week 6 meeting 172.0-151.24 and arrives off Lower's top score of the week, 191.78.
- Also previewed, not featured: The Prodigal Sons at Mike Vicks Dog Sitting Co. (Consolation series #7 v #8) and Southside Shooters at The Big Bang Theory (Consolation series #11 v #12).
---

To change anything, comment on this PR starting with @claude, e.g. "@claude lead with the Reilly game".
When it looks right, click **Merge pull request**. That publishes it.
