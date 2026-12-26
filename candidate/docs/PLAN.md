# Plan (Phase 1, Dec 26)

**Bad news first.** I put the odds of meeting every bar at under 1 in 100. Bar 1 needs a true 54.5% against all four engines, so we would have to become about 4.5 points stronger than Salamence v1.3. The best lever I found is worth about 3 points, and only with closed sheets. With open sheets I have no proven lever. Most ideas in your list gain nothing against engines.
Every number is in `EVIDENCE.md`; raw games and the rules written before each test are in `results/phase1/` and `LOG.md`.

## 1. What is wrong or out of date in the prompt
- The repo is now `vgc-engine`. The newest releases are Dragonite v1.9, Tyranitar v1.10, Salamence v1.3 and Metagross v0.2. Salamence v1.4 is in its final match today.
- **Being told the opponent's move** gives 84.0 ± 2.8, not 79. Told only as well as our best predictor could, it gains nothing between engines (48.8 ± 3.4).
- **The exploiter's 57.5%** was measured in the simulator, with open sheets and little thinking time. Nobody has measured it at full time.
- **Remembering opponents** was only ever shown to help against versions with no memory. Three of our four engines already remember.
- **Metagross's untouched team list is not untouched.** 20 of its 125 teams were known elsewhere.
- **500 ladder games can't decide bar 5.** They leave about ±9 points for each engine. Registered bots now meet almost only bots, so the ladder also says little about people.
- **Bars 1 and 2 pull against each other.** For Metagross v0.2 you chose the stronger way of playing, which is the easier one to read.

## 2. What to build from
**Salamence v1.3.** Its predecessor v1.2 is ahead of the newest Dragonite and Tyranitar in all four running matches (@@VS@@). v1.3 is not shown to be stronger than v1.2 (+2.3 [-1.3, +6.0]). Metagross v0.2 is level with Salamence v1.1 and has never met v1.3. That match, 1,200 games, comes next; Metagross becomes the base only if it wins at 95%.
**Setup check:** @@PROOF@@

## 3. The levers, ranked by what we can really reach
In points of win rate. My tests are in our simulator with little thinking time, 600 games unless said; I expect about half of a gain to survive in Showdown. Hours are for one 4-core machine, to build and to decide.

| | Lever | With perfect knowledge | What we can really reach | Helps against | Hours | Odds |
|---|---|---|---|---|---|---|
| 1 | **Plan for an opponent who can't see our sets** | +10.8 ± 3.4 | **+2.8 ± 3.6** on new seeds, +4.4 ± 2.5 before; Metagross in Showdown +2.6 [-0.2, +5.4]. Open sheets: -2.5 ± 2.8 | everyone, closed sheets | 25 | 45% |
| 2 | **A judge of positions taught by playing them out** | +8.0 ± 5.2 with 32 playouts@@ROLL@@ | Tyranitar v1.10 gained +3.1 ± 2.4 this way, but showed nothing against other engines | everyone | 60 | 20% |
| 3 | **Mix moves only when our best move is Protect** | | @@MIX@@ | an exploiter | 25 | @@MIXODDS@@ |
| 4 | Memory of regulars: shared memory, own first turns | +10.8 ± 3.4 | knowing sets as after one or two meetings: +3.7 ± 3.3. Salamence v1.3 already has most of it | regulars | 25 | 25% |
| 5 | This opponent's habits, trusted as they prove right | +34 | +3 to +6 against human-like players, +0.2 ± 4.6 against Salamence. On top of what v1.3 has: +1.1 ± 1.5 | people | 20 | 20% |
| 6 | Longer or exact endgames | | +4.0 ± 3.2, but at 2 s we already search that deep | everyone | 15 | 10% |
| 7 | Preview that learns; best-of-three memory | +7.8 ± 3.3 | nothing shown in games | regulars | 25 | 10% |
| – | Copies of our older engines as opponent models | +34 | +4.5 ± 4.7, not shown | our engines only | 20 | your call |

**Closed, by rules written before each test:** training on only what a player can know (49.1 ± 0.9, 10,000 games); learning from results (50.1 ± 0.8 after 480,000 games); a network trained against one engine (+3.9 without search, 47.3 ± 3.5 with it), and so a league; noticing that we are being read (takes over 100 games); moves the search never considers (50.2 ± 3.2).
**No, without a test:** faster hardware or deeper search (past half a second more time buys nothing); more human data (none public for this regulation); teams and spreads (they help on the ladder, but both sides share teams in bars 1 to 5).
**Would these hours do more elsewhere?** For ladder rating yes, in better teams. For strength, levers 1 and 2 are improvements to Salamence, whatever we call the result.

## 4. The first lever
**Lever 1 in Salamence v1.3's search**: 30% of the opponent we answer plays without knowing our sets. Most of the code exists.
- **One-day test that could kill it:** real Showdown, 2 s a move, closed sheets, development teams, on against off. Both sides run v1.2's settings, so neither is a frozen version. 2,000 games on fresh seeds, about 8 hours.
- **Keep** if the lower end is above 50%. **Drop** if the score is under 51%. **In between:** 2,000 more games, once; then drop it unless it is shown. 2,000 games find a true 3 points four times in five.
- It must also be no easier to exploit than without it.
- Then lever 2, then 3. If two in a row fail, I stop and tell you the ceiling.
- **The likeliest way all of this fails** is that simulator gains vanish at full time. This test is also the cheapest check of that.

## 5. The final test
It is written out in `FINAL_TEST.md`: exact commits, sizes, exploiters and pass marks. It takes about 200 machine-hours before the ladder. The teams will be new ones from events after the freeze.

| Bar | My odds | Why |
|---|---|---|
| 1. Beats all four, open and closed | 3% | no lever for open sheets but the judge. 60% everywhere: under 1% |
| 2. Hard to exploit | 30% | needs mixing, which costs strength |
| 3. Adapts | 45% | memory and habits do beat having none |
| 4. Plays normal | 75% | |
| 5. Ladder | 10% | 500 games can't show less than about 9 points |
| 6. Clean | 75% | one crash in 30,000 games fails it |

## What I need from you
1. Your OK to build lever 1.
2. The engine's name.
3. May it carry copies of our older engines? I'd say no: that wins matches against ourselves, not against people.
4. Your choices marked in `FINAL_TEST.md`, above all a margin of 2 to 3 points for "loses nothing" and "at least as good".
