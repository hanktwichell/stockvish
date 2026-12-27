# Plan (Phase 1, Dec 26)

**Update, 12:30 UTC: lever 1 is dropped.** At full search depth it scored 49.3 ± 2.4 (1,200 games; the rule was under 50%). So there is no first ladder build yet, and lever 2's kill test comes next, after the base match. If that fails too, I stop and tell you the ceiling. The rest is the plan as it was sent.

**Update, 18:10 UTC: the base is Salamence v1.4.** It scored 51.9 [49.3, 54.6] against Metagross v0.2 over 1,200 full games: not shown to be stronger, but Metagross would have had to be clearly ahead. Lever 2 is taught in Salamence; its judge met its mark (1.7 points less error), and its games came next.

**Update, 21:55 UTC: lever 2 is dropped too, and I have stopped.** Salamence with the taught judge scored 51.1 ± 2.0 against itself over 1,800 simulator games; the lower end had to be above 50. That is two failed levers in a row. The rest of this file is history: read `CEILING.md`. One thing in it was wrong: v1.4 *is* clearly better than v1.2 with closed sheets against the newest Dragonite and Tyranitar (+5.7 ± 2.0 in Versus's matches, which ended after this was written).

**Bad news first.** Nothing I tested is worth 3 points or more on top of what our best engine, Salamence v1.4, already has. I put the odds of passing your whole list far below 1 in 1,000, and of bar 1 alone at about 1 in 100, because of Salamence and Metagross. Passing bar 1 nine times in ten needs a bot about 4 points better than both of them, with closed **and** open sheets. For open sheets, half of that bar, lever 2 is the only real idea.
**The price:** about 105 machine-hours to build and test levers 1 and 2, for a bit less than an even chance of one improvement worth 1 to 3 points. The final test takes 240 to 330 hours more. If that isn't worth it to you, say so now.

*A point is one more win in 100 games, not ladder rating. x ± y: the truth is very likely within y of x. Not shown: it could still be zero.*

## 1. What is wrong or out of date in the prompt
- The repo is `vgc-engine` now. Newest: Dragonite v1.9, Tyranitar v1.10, Salamence v1.4 (out since 11:01 UTC today), Metagross v0.2.
- **Told the opponent's move:** your 79% is a ceiling (I get 84.0 ± 2.8). Real predictors name the exact turn 34% of the time against Salamence and 12% against our model of ladder players. Even one that is right 41% of the time gained nothing between engines (48.8 ± 3.4).
- **The 57.5% exploiter** was measured with open sheets and little thinking time, never at full time.
- **Remembering opponents** was only shown to beat the same engine without memory. Three of our four engines already remember.
- **Metagross's untouched team list isn't:** 20 of its 125 teams were known elsewhere.
- **500 ladder games can't decide bar 5:** they leave ±9 to ±13 points on the difference.

## 2. What to build from
**Salamence v1.4.** Its forerunner v1.2 leads the newest Dragonite and Tyranitar in all four running matches (54.8 to 57.0%, each ± 2.4 to 2.7, not final). But v1.4 isn't shown to be stronger than v1.2 (+2.1 ± 3.6), has met none of the newest three, and has never played open sheets in Showdown. Its match with Metagross v0.2 comes next, 1,200 games. Metagross becomes the base only if it wins by more than luck explains (about 53%).
**Setup check:** two recorded simulator results reproduced to the digit. In real Showdown Salamence v1.2 beat Dragonite v1.8 in 55.8 ± 7.8% of 120 games (on record 60.2), with no faults. That only shows that the setup is sound.

## 3. The levers, ranked by what we can really reach
Simulator tests on Metagross's engine, **not yet on Salamence**, with little thinking time, mostly 600 games. Those find a true 5 points four times in five; 3 points usually ends "not shown". I expect about half of a simulator gain to survive in real Showdown. Hours: one 4-core machine, build and decide.

| | Lever | With perfect knowledge | Reachable against engines | Against human-like bots | Hours | Odds I keep it |
|---|---|---|---|---|---|---|
| 1 | **Plan for an opponent who can't see our sets** | – | closed sheets +2.8 ± 3.6 over itself on new seeds, open sheets +0.7 ± 2.4; nothing shown against Dragonite (-2.5 ± 9) | not measured | 45 | 35% |
| 2 | **Teach the network that says who is winning from finished games** | +4.5 ± 6.4 on new seeds | Tyranitar v1.10 in Showdown: +3.1 ± 2.4 over itself, nothing shown against others | not measured | 60 | 15% |
| 3 | **Draw at random only when our move is a Protect** (for bar 2) | | an exploiter with an exact copy falls from 59.2 to 56.2 (-3.0 ± 3.9); it costs us 0.8 ± 4.4 | not measured | 25 | 15% |
| 4 | Learn this opponent's habits | +34 | +0.2 ± 4.6 | +1.1 ± 1.5 on top of a general model of people, which v1.4 has (+3 to +6 without one) | 20 | 10% |
| 5 | Memory: what we learned from our own first turns | | untested in Salamence | +1.0 ± 0.7 a game on replays (Tyranitar) | 25 | 10% |
| 6 | Guess hidden sets better | +10.8 ± 3.4 | items right 72% of the time instead of 60%: +4.2 ± 3.3. But our engines are at 70 to 76% already, from damage, speed and items, so I expect 1 to 2 points at most. Choices not made: untested | not measured | 30 | 10% |
| 7 | Longer or exact endgames | | +4.0 ± 3.2, but at 2 s we already search that deep | not measured | 15 | 10% |

**Closed at our scale:** training on only what a player can know (49.1 ± 0.9 against its twin); learning to play from results (50.1 ± 0.8 after 480,000 games); a network trained to beat one engine (47.3 ± 3.5 inside the search), so I ran no league; noticing that we are being read (takes over 200 games); moves the search never considers (longer lists: -1.5 ± 4.5 against Salamence, -3.7 ± 2.7 against human-like play); trusting a guess at their four and leads that is right one time in four (46.2 ± 3.6).
**No for now:** longer thinking (0.5 to 2 s: 50.9 ± 4.2, not shown); more hardware, unless it is enough to train hundreds of times more, as the Stratego and StarCraft programs did; more human data (no larger set found); preview that learns from results and best-of-three memory (v1.4 has both; no gain from more of either was shown).
**Better use of the hours?** For your ladder rating, yes: a better team gained 5.9 ± 3.1 and tuned spreads about 4, in simulation with Dragonite playing. Nothing here has shown as much. It can't help bars 1 to 5, where both sides share teams.

## 4. The first lever
**Lever 1:** when the engine works out the opponent's reply, 30% of the weight goes to a version of them that has to guess our sets.
1. **Today, about 2 hours:** the same simulator test at the depth we really search, 1,200 games. **Under 50%: dropped.**
2. **Within a day (16 hours):** I build it into the base as one switch. On against off, both with v1.3's settings so that no final opponent is used, real Showdown, 2 s a move, closed sheets, 4,000 games, one look. **Kept if the lower end is above 50% (about 51.5%), otherwise dropped.** A true 3 points passes nearly always, a true 1.5 half the time, a useless lever 1 time in 40.
3. It is also dropped if an exploiter with an exact copy that knows our sets gains 3 points or more from it (closed sheets, 2,000 simulator games with and without). Then a check that it breaks nothing with v1.4's settings.

**If Metagross becomes the base,** it already has lever 1. The first lever is then its own memory of opponents, finished but unreleased (+7.7 ± 5.0 and +10.2 ± 4.7 over itself without it, in fast games). (Added Dec 27: at full time it isn't shown, +1.1 [-4.4, +6.7] against Dragonite v1.8.)
**Lever 2 gets a kill test too,** half a day: teach the network from 600,000 quick games, then play it against the present one inside the full search, 1,200 simulator games. It goes on only if the lower end is above 50%. I can't show that it would do better than Tyranitar's, hence 15%.
**Likeliest way all this fails:** three earlier levers like lever 1 looked better in the simulator and none was shown at full time. Step 1 is the cheapest check. A lever dropped at its first cheap test counts as failed. After two failures in a row I stop and tell you the ceiling.

**First ladder build** (the manager says you want one early; the integrator plays it, not me): the base plus lever 1, if step 1 doesn't drop it. If it does, I have nothing worth playing yet. Earliest: early Dec 27 UTC, if you have accepted the final test by then, after the base match (5 hours), the build (about 4) and a health check against three older engines (600 games, 2 hours). It shares its team and hours with Salamence v1.4, 250 games each. That can show faults, how real players behave, and differences above 15 points, nothing finer. Details: `LADDER.md`.

## 5. The final test
`FINAL_TEST.md` has the exact commits, sizes, exploiters and pass marks. One build with one settings line plays every part. Teams come from events after the freeze; their fingerprint is published before the first game.

| Bar | My odds | Why |
|---|---|---|
| 1. Beats all four, open and closed | 1% | needs about 4 points over v1.4 and Metagross; your 60% goal: far under 1% |
| 2. Hard to exploit | 5% | needs random moves, which cost strength in bar 1 |
| 3. Adapts | 5% | needs lever 4; about 20% if I build that whatever happens to levers 1 to 3 |
| 4. Plays normal | 75% | |
| 5. Ladder | 5% | too few games to show a real lead |
| 6. Clean | 50% | one crash or late preview in some 30,000 games fails it |

## What I need from you
1. Accept or change `FINAL_TEST.md`; your choices are marked there. I build nothing before that; until then the first test and the base match run.
2. The engine's name (it can wait until something has passed).
3. May it carry copies of our older engines to predict them (+4.5 ± 4.7, not shown)? I'd say no: that beats ourselves, not people.
