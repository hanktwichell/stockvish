# The final test: the page for the owner (for the manager's last look, Dec 30, 02:20 UTC)

**Bad news first.** With the edge we have, the final test as the brief has it will almost surely not be passed.

| Bar 1, all eight matches won at once | Chance, kind to careful | Bar 1 alone, on nine machines |
|---|---|---|
| As written: 2,000 games each | **1 in 100 or less** | 56 machine-hours, a quarter of a day |
| *Proposal A:* 20,000 games a sheet kind against Salamence, the rest as written | **16 to 6 in 100** | 182, under a day |
| *Proposal B:* the same, and 20,000 against Dragonite with open sheets | **34 to 14 in 100** | 245, a day and a bit |

More games don't make the bot stronger or the bar lower (lower end above 50% in all eight). They only let a small edge be seen. The goal of 60% is out of reach against Salamence: we have 50.8.

**Two assumptions carry these numbers.** The kind end takes our edge over Salamence as measured (0.78 ± 0.68) and counts it in full against the other three. (1) Nobody has measured that it carries over: if none of it does, 0.3 / 6 / 18 in 100. (2) It comes from the one test that passed, by nine hundredths of a point, and such results tend to shrink: with 0.5 ± 0.55, 0.2 / 6 / 14. If both are wrong: 0.1 / 3 / 8.

**How they are computed** ([`../match/odds.py`](../match/odds.py), every number changeable; the manager got the same by another method): the edge and what Salamence scored against each engine are drawn from their intervals, each match gets the error our Showdown matches had (± 1.9 with 2,000 games, ± 0.6 with 20,000), and all eight must have a lower end above 50.

**The recommendation: B.** It keeps the pass line of the brief; A leaves Dragonite with open sheets as a coin toss that seven more hours can avoid; as written, a bot that really is one point better fails almost always.
- *Price:* more games also give a rare fault more chances to show (bar 6). With bars 2 to 4 two to three days on nine machines, from the freeze on Jan 8 to about Jan 11; the ladder 2 to 4 days more. No money.
- *If all eight pass, this can be said:* "It beats the newest version of each of our four engines, with open and closed sheets, on 100 fresh teams at 2 s a move." By how much each cell says; against Salamence it will be about a point. Not: that it beats people, or is hard to exploit.
- *If one doesn't:* "Not shown to beat X with these sheets", and the others keep what they showed. The older result, better than Salamence v1.6 with both sheet kinds together, stays what it is. No second run on these teams.

| Opponent (newest on Dec 30, 00:30 UTC) | Open sheets | Closed sheets |
|---|---|---|
| **Salamence v1.6** `8b0896f8a` | **decides,** 13 in 100 with 2,000 games, 64 with 20,000. Measured: 51.1 ± 1.0 | **decides,** the same odds. Measured: 50.5 ± 1.0, not shown |
| **Dragonite** v1.14.1 `669ed34f` (open), v1.15 `30ceec1c2` (closed) | **decides,** 29 in 100 with 2,000 games, 65 with 20,000. Never played. It plays Salamence v1.6's own moves and was level with it (Salamence 50.3 ± 2.2) | nearly safe. Never played. Salamence v1.6 had 61.6 ± 2.2 |
| **Tyranitar v1.12** `fb5280ef` | nearly safe. Never played. Salamence v1.5 had 56.2 ± 2.3 | nearly safe. Never played. Salamence v1.5 had 57.5 ± 2.2 |
| **Metagross v0.3** `54f7c92e` | likely (95 in 100). Never played. Salamence v1.4 had 52.8 ± 2.3 against v0.2; v1.5 is stronger (+2 ± 3 assumed) | nearly safe. Never played. Salamence v1.4 had 67.6 ± 2.4 against v0.2 |

The Dragonite figures were played without AMX, a processor feature that cloud machines have and the ladder's machine lacks. If Dragonite v1.14.1 counts for closed sheets too, that is a fourth match that decides (Salamence had 52.8 ± 1.7).

**The other bars, honestly**

| Bar | State | Chance |
|---|---|---|
| 2. At most 55% for an exploiter | **Not met.** One with an exact copy scores 65.9 ± 1.6, and 59.0 ± 1.7 if we draw our moves at random. No way is known that keeps bar 1. The second exploiter, a student that adapts over many games, is built but **not tested**; since Dec 30, after this page was sent, it must also show that learning is what helps it, which can only turn a "pass" into "not shown" | under 2 in 100 |
| 3. Adapts | Against strangers and returning teams: ready to test. **The half about habits can't be passed as written:** the habit players are so weak that nothing is left to win, and a bot could pass without reading a habit. Of twelve strong habit players built since, only **four of the eight needed** are good enough (Dec 30, see 3 below) | 5 in 100 |
| 4. Plays normal | Ready to test | 75 in 100 |
| 5. Better on the real ladder | 500 games a side can only show about ten points; our edge is about one. **At the ladder machine's number of steps it is not shown:** 50.66 ± 0.69 [49.98, 51.35], 16,200 simulator games | 4 in 100 |
| 6. Clean | The strength test had two rare faults in 16,000 games, one on each side. Both are repaired; 4,100 games since then without any fault, slowest move 2.4 s, slowest preview 7.0 s. That can't rule out another fault as rare as those, and B's 70,000 games would find one more easily | 50 in 100 as written, about 25 with B |

**All six together: well under 1 in 100.** What is within reach: "better than the newest Salamence", shown once already (by the build before the repair; the manager carried it over after the score was known); bars 4 and 6; bar 1 with more games.

**Where this differs from the brief** (nothing changes without the owner's own words)
1. *Proposal, recommended:* more games against the closest opponents (B). The pass line stays.
2. *Proposal:* "newest versions" are those on the day of the yes. Dragonite plays v1.14.1 with open and v1.15 with closed sheets, as its project made them.
3. *Proposal for bar 3:* the habits are laid over a strong player, and the gain has to be larger than against the same player without a habit. **New since this page was sent (Dec 30):** the builder made twelve from an older engine, and by the rule written beforehand only four count (opens with Protect, never protects, never switches, attacks the weaker one); fewer than six meant stop. An engine told the habit gains 7.35 ± 1.14 points against the four, so there is something to win. *Proposal:* these four instead of eight, with the same number of games in all. That is a change made after seeing the players' results, though never with the candidate; without the owner's yes this half stays unpassable as written.
4. *Proposal for bar 4:* "at least as good" means the lower end of the difference above -3 points. Word for word, an equal bot fails half the time.
5. *Proposal for bar 3, strangers:* played in the simulator (12,000 games a side), the only decision taken there.
6. To know, not to decide: our bot is built from Salamence v1.6 and its networks started from Salamence's, so "never trained against those versions" is true of the games, not of the descent.

**Teams:** 100 from tournaments since Dec 24 that no engine of ours has seen, drawn once and locked away on Dec 29 (sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1`). The verdict is about these 100 teams: the intervals don't include how other teams would have turned out.
**Dates:** yes needed by Jan 7; frozen on Jan 8; bar 1 takes 6, 20 or 27 hours on nine machines; bars 2 to 4 about 180 to 270 machine-hours more (20 to 30 hours); the ladder 2 to 4 days, only with the owner's word. It runs once.

How every bar is played and scored: [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md).
