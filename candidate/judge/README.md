# How much would a perfect judge win? (check of idea 1, `docs/BIGGER_IDEAS.md`)

**Done (Jan 1, 2027, 07:58 UTC): -0.87 ± 4.76 points a game, needed 7.2: DROPPED.** Output: `../results/phase1/judge/result.txt`. Below is the page as it stood before.

**Question.** Is there enough left to win from a better judge that 20 times more training games could bring 1.5 points? Approved by the manager as a check only. Rule written Dec 31 before the first game that counts; four trial games (seed 1, `trial.txt`) were seen.

**What is played** (`src/main.rs`; simulator, development teams, seed 95100, used by nothing else, 2,000 games):
1. Our search with our network `r8` plays itself with **1,822 steps a move, what it gets done in one second**. Even games have open sheets (the back two hidden), odd ones closed sheets (30% of the sets known, about as good as our real guesses). One turn of one side is drawn at random from all with a choice.
2. Its move and its two next best are each played 2,000 **quick games** to the end, 24 steps a move, from what that side could guess, against the reply its search expects. (Most of `r8`'s own training moves had 6 steps, the rest 24.) A move three standard errors behind is dropped early.
3. If another move won more often, both are played in **150 new games each** at 100 steps, from the true position, against what the real opponent would do there (eight new searches from its seat). About 240,000 in all if two turns in five disagree. Only these count.

**Rule.** Gain of a game = (the other move's share - ours) x that side's number of turns; 0 where the quick games agree with us. The number is the mean over all games, 95% interval by games, `read.py`, one look when all 2,000 are there. **Middle at or above 7.2 points a game: the idea stays alive, and the manager decides about its 900 machine-hours. Below: dropped.** If the interval still holds 7.2, "dropped, not ruled out" is said. No games are added.

## The manager's three questions
1. **Why 7.2, not 3 or 6?** Two halvings were mixed up.
   - *"Half is lost at one second" doesn't apply here:* our move is chosen with a full second's steps, so only what that search still misses is counted.
   - *"A network reaches half" was a guess and wrong.* Measured on 3,000 positions whose ends are known (`lab/share.py`): five times the games, `c64` to `r8`, took 12% [4, 19] of the squared error away inside a search. Carried on to 20 times: **21%** (33% with the interval's upper end). 1.5 / 0.21 = **7.2** (4.6 with the upper end). Rule and script were pushed before that look (deec108838).
2. **Do quick games name moves that only work in quick play?** In one of eight pairs of games every disagreement is also played 40 times a move at 1,822 steps, about 100 disagreements. Both numbers are given; described only.
3. **Is the choice flattering itself?** The quick games that choose are thrown away. The new games have their own dice. The interval is by game, one turn each.

## What it can't say
- It is no pure upper limit. Three moves are looked at, not all, and a better judge would also help the search look ahead: too low. The best answer to an opponent who doesn't adapt: too high. 2,000 games a move still miss differences under about 3 points: too low.
- Previews and replacements aren't in it. Our memory of an opponent is off. The search is the bench's (Salamence's before v1.6) with our network.
- That lost points shrink like the squared error is assumed.

**Expected.** 4 points (1 to 9); 1 in 5 that it passes. The record alone would say more: `r8` took 12% of the error and won 1.54 ± 0.65, so everything together would be worth about 11, with a very wide interval. I don't believe that the whole error can be turned into points. So it isn't near certain to fail, and it is run.

**Cost.** About 50 machine-hours, 13 hours on four track machines: `run.sh K W TRACK`, K = 0 to 3. Every machine first plays the four trial games and must match `same.sum`.
