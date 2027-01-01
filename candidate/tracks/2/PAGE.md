# Track 2, the page: does the judge misread boards whose Megas are still to come?
> **Ended Dec 30: dropped at the ceiling test. What this machine does now, and how to take over: [`NOW.md`](NOW.md).** The page below stands as written before the test.

Written Dec 30, 09:57 UTC, before any of its numbers. Machine: 4 cores, VNNI, **no AMX**: nothing with a clock is played here.

**Checked first (code and log)**
- The brief is right about the code: `enc.rs` `snap`, `facts.rs` `Card`, `damage`, `speed` and `option_feats` use the base form until the Mega has happened. Nobody has tried to change it (logs of Garchomp, Salamence, Tyranitar).
- **"Both seats" is closed without a test.** That was so for the older small networks. `r8` is of the attention kind: `model.py` `Big` gives (v0 - v1) / 2 already, "swapping the sides swaps the outputs exactly". On 80 boards the two answers differ by at most 0.000003. Gain: zero.
- **The brief's "`r8`" is another network.** In `results/phase1/truth/` "r8" is Salamence v1.4's (`718ef566`), not `g3`'s `r8` (`dcc70495`). So the 14.8 points are not `g3`'s. I make the 3,000 positions again and ask the right one.
- The positions weren't kept. They come out the same only with the matrix unit's rounding, so I repeat its arithmetic in software (`megafacts.patch`, `SAL_EMU`): 120 of 120 trial positions agree to the last digit written. All 3,000 must, or set A is dropped.

**What would change (only if it passes):** `snap` gets, for a side that can still evolve, Speed, damage, knock-outs and order of its evolved Pokémon beside today's; `option_feats` uses them for "attack and Mega Evolve". Networks have to be taught anew.

**The ceiling test** (`run.sh`, read by `read.py`)
- Set A: the 3,000 positions of seed 23, truth as recorded (8 games each, two players). Only read, nothing fitted on it: half of its games are n122's.
- Set B: 10,000 new positions, seed 920001, development teams, `r8` in the lab's search at 100 steps on both sides, 4 games each to the end. No fixed opponent plays.
- **(a)** Squared error of `r8`, dice taken out, on boards where both sides can still evolve against boards where none can, inside the same set, turn and kind. Expected interval about ± 15 points of a percent.
- **(c), added by me,** because (a) can't tell cause from company (such boards may just be harder): on set B's boards with a Mega to come, a seven-number correction of `r8`, tenfold, tested on what was left out: `r8`'s own answer when given the evolved facts, its answer to the evolved board, and what evolving changes in damage, knock-outs, first moves and Speed. How much squared error does it remove, against `r8` merely stretched? Expected interval ± 2.

**Drop rule. The middle decides in both; the ends are only reported.**
- (a) under +5%: stop.
- (c) under 2%: stop. The real test asks 5% of a taught network; if seven numbers made for the purpose find less than 2%, I don't believe it. A taught network could find more than such a correction: that is the weak spot of (c), and why its line is lower.
- Both reached: passes; I report and ask for machines (about 12 shards, each written in both ways) before the real test.
- One look, when both sets are complete.

**The real test, if it comes to that:** as in the brief. Same games written with old and new facts, `r8` taught on both with the same steps; loss on unseen positions with Megas to come at least 5% better, by the middle; then 16,000 quick games at fixed steps, new facts against old, seeds from 921000, interval ± 0.65, lower end above 50. Then the builder's match at one second.

**I expect:** (a) +10%, mostly because such boards are more open; (c) about 1%. The flag, the species and the stone tell the network which Mega comes, and eight rounds of self-play had time to teach the rest. **Odds:** passes the ceiling 1 in 5; ends up in the bot 1 in 30.
