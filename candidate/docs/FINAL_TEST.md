# The final test: the page for the owner

**Accepted by the owner on Dec 30, 09:04 UTC, without the ladder part** ("yes. i approve everything"; what was asked: [`DECISIONS.md`](DECISIONS.md)). **Five changes accepted on Dec 31, 04:20 UTC** ("yes, i approve all five changes"; below). **Three additions accepted on Jan 1, 20:25 UTC** ("yes, i approve all three additions"; below). Nothing is open. **Not frozen yet:** that happens on Jan 8, together with the build. Run once.

**What this run can't say, whatever comes out.** The brief has six bars. **Five are played. Bar 5, the real ladder, isn't, and best of three is played nowhere.** Bar 2 is played in our simulator, not in Showdown. So no result of it may be called "all six bars" or "passed the final test" without that sentence beside it.

**Bad news first: a pass on all five is very unlikely, under 1 in 100.** Bar 2 alone keeps it there: an exploiter with an exact copy of us scored 65.9 ± 1.6 where 55 is allowed, and we know no way to stop that without losing strength.

| Bar | What it asks | Chance |
|---|---|---|
| 1. Beats Dragonite, Tyranitar, Salamence and Metagross in the versions below, open and closed sheets | lower end of the 95% interval above 50 in all eight matches | 29 to 11 in 100; about 5 if our edge shrinks and doesn't carry over to the other engines |
| 2. At most 55% for an exploiter with an exact copy, and for one that learns over 200 games | upper end at most 55 for both | under 2 in 100 |
| 3. Adapts: beats its twin without memory against returning opponents and against habits; loses nothing against strangers | four lines, all must pass | 5 in 100 |
| 4. Plays normal: as good as Salamence v1.6 against human-like and rule-based players | lower end of the difference above -3 | 75 in 100 |
| 6. Clean: no illegal move, fallback, timeout or crash; no move over 3 s, preview under 8 s | none in our 118,600 games of bars 1, 3 and 4 | about 25 in 100 |

**Bar 1, match by match.** Our measured edge over Salamence v1.6 is 0.78 ± 0.68, so its two matches and Dragonite's open one get many games. That makes the bot no stronger and the bar no lower; it only lets a small edge be seen. The goal of 60 is out of reach against Salamence.

| Opponent | Open sheets | Closed sheets |
|---|---|---|
| Salamence v1.6 | 20,000 games, **decides** (64 in 100). Measured: 51.1 ± 1.0 | 20,000, **decides** (64). Measured: 50.5 ± 1.0, not shown |
| Dragonite v1.14.1 open, v1.15 closed | 20,000, **decides** (65). Never played | 2,000, nearly safe |
| Tyranitar v1.13 | 8,000, better than even | 8,000, likely |
| Metagross v0.3 | 2,000, likely (95) | 2,000, nearly safe |

**The five changes of Dec 31**
1. **Tyranitar v1.13 instead of v1.12, with 8,000 games in each of its two matches** instead of 2,000; the pass line stays. v1.13 had been out for seven hours when the owner was first asked, overlooked by the builder. It is the newer and the harder one (54.1 ± 2.4 against v1.12).
2. **Bar 2 is played in our simulator,** not in real Showdown. Neither exploiter exists for Showdown.
3. **Bar 6: any move within 3 s is fine.** The brief said 1 to 3 s; we answer sooner when only one choice is left.
4. **Bar 6: a move refused for something no player could have known** (a hidden trapping ability, for example) **is listed, not counted as a fault.**
5. **The learning exploiter's 30 runs are read as 15 pairs,** because two runs each play the same two teams swapped. **Found after its entry test had been read** (without Garchomp in it). It makes both verdicts easier to reach: with that test's spread a pass needs about 51 or less instead of 47, a fail about 59 or more instead of 63.

**The three additions of Jan 1**
1. **A machine freezes:** the game is thrown out and played again, whoever was winning, by a clock program that never sees the score. Such games are counted beside the result; above 1 in 100 they are explained before anyone sees the score. It can help us: a sleeping machine would otherwise look like a slow move of ours in bar 6.
2. **An opponent's engine crashes or times out:** listed, no score until explained in writing, and Garchomp must also pass without those games. Makes a pass harder.
3. **The program that runs the match breaks:** the game is played again and handled the same way; caused by our side or by neither engine, it also counts as a fault of ours. Makes a pass harder.

**What the owner accepted that differs from the brief**
1. More games against the closest opponents; the pass line stays.
2. The opponents are the versions named above; later releases don't count. **Two are no longer the newest:** Metagross v0.4 came out on Dec 30, 16:55 UTC, and Tyranitar v1.14 on Dec 31, 04:07 UTC, 13 minutes before the second yes, which called v1.13 the newest. Neither was shown stronger than the one named (v1.14 against v1.13: 48.9 ± 3.5).
3. Bar 3, habits: four strong players with one habit each instead of eight weak ones, twice the games each. The gain must also be larger than against the same player without a habit.
4. Bar 3, strangers: lower end above -2. Asked for the simulator, now on real Showdown, which is harder to doubt.
5. Bar 4: "at least as good" means above -3 points; an equal bot fails half the time otherwise.
6. Bar 2: the learning exploiter must also have shown that learning helps it. It has (Dec 30: +6.1 ± 3.9).

**Small print the owner should have seen**
- Bar 1 is decided by the interval over pairs of games. Fifty pairs share a memory and all share 100 teams, so two wider intervals are printed beside it. If one of those reaches below 50, the match is reported in one sentence with both and never as a plain pass.
- If the learning exploiter or the copy fails its entry test, its line reads "not shown", and bar 2 can't pass.
- The copy is told our hidden sets with closed sheets, and exploiters think 10 s against our 2 s.
- "Our best engine" in bar 4 is Salamence v1.6. Rule-based and human-like players count together, open and closed sheets half each.
- Bar 3, returning: six opponents, one pair of teams each. The result speaks for these six pairings.
- Bar 3, habits: they sit on Salamence v1.3, an ancestor of ours. The four were chosen (Dec 30) while it played closed sheets without its book of sets (our mistake, repaired since); the choice stands.
- Bar 6 covers bars 1, 3 and 4 only; the simulator games of bar 2 have no Showdown to refuse a move.
- A new build from the present development takes g3's place only if its Showdown check, clean games and a strength test at 99% on new teams are all read by Jan 7. Otherwise `g3` plays.
- Dragonite v1.14.1 (open sheets) plays with the settings of its published matches. On the ladder it also has a book of pages for its own teams, which isn't tested here. This stands beside its result too.
- Our bot is built from Salamence v1.6 and its networks started from Salamence's. "Never trained against those versions" is true of the games, not of the descent.

**Teams:** 100 from tournaments since Dec 24 that no engine of ours has seen, locked away on Dec 29. The verdict is about these teams.
**Time:** 700 to 790 machine-hours: three to four days on nine machines, about two on sixteen. "Two to three days", as this page said before the yes, was too low. Frozen on Jan 8, it is over between Jan 10 and Jan 12. No money.
**If all of bar 1 passes, this can be said:** "It beats Dragonite v1.14.1 (open sheets) and v1.15 (closed), Tyranitar v1.13, Salamence v1.6 and Metagross v0.3 on 100 fresh teams at 2 s a move." Not "the newest of each", unless they still are. Against Salamence by about a point. **If a match doesn't:** "Not shown to beat X with these sheets", and the others keep what they showed. No second run on these teams.

How every bar is played and scored: [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md).
