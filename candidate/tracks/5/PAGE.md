# Track 5: draw only where it costs nothing (bar 2). Written Dec 30, before the first game whose result counts

**The idea and where it lives.** The player takes the likeliest move of the search's mix (`take`). Two other rules, built into a copy of the bench's `many.rs` (`draw.rs` here; `build.sh`), with `Found.each` (win chance of a move against the opponent's solved mix) and `Found.game` (the table). Candidates: the likeliest move, and every other with a share of 0.15 or more whose `each` is at most 0.01 below the likeliest one's.
- **Rule 1:** draw among the candidates by their shares.
- **Rule 2:** play the candidate whose worst column is best (loses least if they know it).

**Checked against code and log.** Neither rule was tried. Two things speak against them.
- In a solved game every move of the mix is worth the same against the opponent's mix, up to the solver's and the dice's noise. So rule 1's "costs nothing" is what the search already believes of the whole mix, and drawing from that mix has cost 1.71 ± 0.41 (four kinds of turn, 400 steps). The value filter helps only if a longer search's values are good enough to leave out the moves that cost.
- The manager closed drawing on Dec 28 ("that road ends"). This track reopens it only for choosing by value, which that did not cover.
- `b64` in the log, **`r8` here** (our battle network). No ladder model in the bench's player, as in the log: `g3` leans on one, so its `each` differs.

**Before anything** (recording, 300 pairs of self-play each, both sides' every choice of moves): share of choices with two candidates or more, and share in which the best worst case among candidates is 5 points or more above the likeliest one's. 400 steps, seed 950100, decides; 100 steps, seed 950101, is shown beside. `RULE=0 STEPS=400 draw rec r8 dev.txt OUT 300 4 950100`.
**Drop, on the point estimate:** rule 1 if two candidates exist in under 1 choice in 5; rule 2 if the better worst case exists in under 1 in 10.

**Ceiling** (no clock, fixed steps; player at 400 steps = "values from a four times longer search"; random fours, open sheets, development teams). For each rule still in, the test most likely to end it comes first; if it does, the other is not run.
| | First | Then |
|---|---|---|
| Rule 1 | price | exploiter |
| Rule 2 | exploiter | price |
- **Price:** the rule against the likeliest move, both 400 steps, 6,000 pairs (12,000 games, about ± 0.75), seeds 950201 (rule 1), 950202 (rule 2). **Stop if the point estimate of the loss is over 0.7.**
- **Exploiter:** exact copy, rule included, asked 6 times, its own search 1,600 steps, 2,000 pairs, seeds 950301, 950302. The log had 4,000 pairs over trust 0, 0.5, 0.75, 1; to fit both rules before the deadline, **4,000 pairs as in the log if only one rule is still in; 2,000 pairs for each if both are** (`draw.rs` draws the four levels either way; about ± 3 and ± 2). "Reading gains" = mean of the three trusts above 0, less trust 0. **Stop if its point estimate is over 6 points.**
- Point estimates on both, so that a stop needs no proof and a pass is only a pass to the real test.

**Beside it:** the copy's score when both search equally long: likeliest move, player 100 steps, exploiter 100 steps and 6 asks, 4,000 pairs, seed 950400, all four trusts. Highest level and reading gain with 95% intervals. No rule rests on it.

**Real test** (only for a rule that passes the ceiling): the same at 100 steps (our own values), then the builder's deciding match as the brief says (copy's score down by 3 or more; 16,000 games at one second against `g3`, lower end above 49.5).

**What I expect.** Two candidates in about 4 choices in 10; a 5-point better worst case in 1 to 3 in 10. Rule 1: price 1.0 (0.3 to 1.7), stopped. Rule 2: price 0.3 (-0.5 to 1.5); reading gains 9 (6 to 13), stopped. **Odds that a rule passes the ceiling: 1 in 7; that bar 2's 55 is ever met by this: under 1 in 20.**
