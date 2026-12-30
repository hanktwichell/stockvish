# The final test: the page for the owner

**Accepted by the owner on Dec 30, 09:04 UTC, without the ladder part** ("yes. i approve everything"; what was asked: [`DECISIONS.md`](DECISIONS.md)). **Not frozen yet: four points wait for the owner's word** (marked *open* below). Frozen on Jan 8, run once.

**What this run can't say, whatever comes out.** The brief has six bars. **Five are played. Bar 5, the real ladder, isn't, and best of three is played nowhere.** Bar 2 is played in our simulator, not in Showdown. So no result of it may be called "all six bars" or "passed the final test" without that sentence beside it.

**Bad news first: a pass on all five is very unlikely, under 1 in 100.** Bar 2 alone keeps it there: an exploiter with an exact copy of us scored 65.9 ± 1.6 where 55 is allowed, and we know no way to stop that without losing strength.

| Bar | What it asks | Chance |
|---|---|---|
| 1. Beats the newest Dragonite, Tyranitar, Salamence, Metagross, open and closed sheets | lower end of the 95% interval above 50 in all eight matches | 22 to 7 in 100; 29 to 11 with 8,000 Tyranitar games (*open*); 3 and 5 if our edge shrinks and doesn't carry over to the other engines |
| 2. At most 55% for an exploiter with an exact copy, and for one that learns over 200 games | upper end at most 55 for both | under 2 in 100 |
| 3. Adapts: beats its twin without memory against returning opponents and against habits; loses nothing against strangers | four lines, all must pass | 5 in 100 |
| 4. Plays normal: as good as Salamence v1.6 against human-like and rule-based players | lower end of the difference above -3 | 75 in 100 |
| 6. Clean: no illegal move, fallback, timeout or crash; at most 3 s a move, preview under 8 s | none in the 100,000 games or more of bars 1, 3 and 4 | about 25 in 100 |

**Bar 1, match by match.** Our measured edge over Salamence v1.6 is 0.78 ± 0.68, so its two matches and Dragonite's open one get many games. That makes the bot no stronger and the bar no lower; it only lets a small edge be seen. The goal of 60 is out of reach against Salamence.

| Opponent | Open sheets | Closed sheets |
|---|---|---|
| Salamence v1.6 | 20,000 games, **decides** (64 in 100). Measured: 51.1 ± 1.0 | 20,000, **decides** (64). Measured: 50.5 ± 1.0, not shown |
| Dragonite v1.14.1 open, v1.15 closed | 20,000, **decides** (65). Never played | 2,000, nearly safe |
| Tyranitar v1.13 (*open*) | 2,000 (68 in 100) or 8,000 (*open*) | 2,000 (87) or 8,000 |
| Metagross v0.3 | 2,000, likely (95) | 2,000, nearly safe |

**The four open points**
1. **Tyranitar v1.13 instead of v1.12.** The owner was asked with v1.12; v1.13 had been out for seven hours by then, overlooked by the builder. It is the newer and the harder one (54.1 ± 2.4 against v1.12). Recommended with 8,000 games instead of 2,000 in both its matches, pass line unchanged. The runners stand on v1.13.
2. **Bar 2 in the simulator.** Neither exploiter exists for Showdown.
Until the last two are answered, both are read word for word, and both counts are printed either way:
3. **Bar 6, "1 to 3 seconds".** Proposed: any answer up to 3 s is fine. We answer sooner when only one choice is left, so word for word **this fails for certain**.
4. **Bar 6, refusals.** Proposed: a move refused for something no player could see (a hidden trapping ability) is listed, not counted as illegal.

**What the owner accepted that differs from the brief**
1. More games against the closest opponents; the pass line stays.
2. "Newest" means newest on the day of the yes. Later releases don't count.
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
**Time:** 660 to 750 machine-hours, 700 to 790 with 8,000 Tyranitar games: three to four days on nine machines, about two on sixteen. "Two to three days", as this page said before the yes, was too low. Frozen on Jan 8, it is over between Jan 10 and Jan 12. No money.
**If all of bar 1 passes, this can be said:** "It beats the newest version of each of our four engines, with open and closed sheets, on 100 fresh teams at 2 s a move." Against Salamence by about a point. **If a match doesn't:** "Not shown to beat X with these sheets", and the others keep what they showed. No second run on these teams.

How every bar is played and scored: [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md).
