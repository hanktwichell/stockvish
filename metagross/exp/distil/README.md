# Teaching the network the search's own judgement (Dec 29)

**Why.** `room.py`, on fresh self-play positions of n122 recorded with `td=0` (the value kept is that position's own search, nothing of the result):
a 32-step search foretells the result better than the network alone by 0.0202 ± 0.0021 of loss (0.3643 for the network, 65,949 positions, 6,000 games; positions of one game are not independent, so the true range is wider).
All retraining since n122 moved that loss by about 0.001. So there is something left to learn. A 400-step run was cut off after 7,730 positions: -0.031 ± 0.007, on other games.
(On the old records the "searched value" holds part of the result, `td=0.8`; the same sum there says nothing.)

Also measured (`soup.py`): averaging the weights of n122 and the four networks of `../hard` gives 0.3505 against n122's 0.3509 on 20,553 held-out positions: nothing worth a match.

**Trial.** Self-play of n122 where every position gets a 32-step search and keeps that search's value (`full=1 td=0`), 90,000 games, half of them with human-like openings as before. From n122, on the same games:
- `search`: the value learns the search's value only (`--lam 0`);
- `result`: the value learns the result only (`--lam 1`), the control.

**Rule, written before any training.**
1. `search` against n122, simulator, open sets, same fours, 100 steps, likeliest move, development teams, 4,000 games (seed 801), and against `result`, 4,000 games (seed 802).
2. Under 50.5% against n122: dropped. 50.5% or more: one repeat of 8,000 games against n122 on seed 803, and it goes on only if the repeat's own 95% range is above 50%.
3. Then a second round of the same (self-play by the new network), and Showdown at full time.
The match against `result` only says where a gain comes from.

`run.sh` does it all and carries on where it stopped.

## Measured while the matches run (Dec 29, 23:06-23:15 UTC; not part of the rule)
Held-out positions of the 90,000 games (`held.py`, `fit.py`), loss against results: n122 0.3520, **search 0.3543** (+0.0023), result 0.3629 (+0.0109), the 32-step search itself 0.3289.
- The network taught the search's values came no closer to them: rms distance 0.0987 held out (n122 0.0994), and only 0.0962 on the very positions it learned from. It hardly fits them, so more games of the same kind won't help this network.
- The distance is not the search's noise (`src/bin/twice.rs`): two 32-step searches of one position differ by 0.057, two 400-step ones by 0.029, and n122 from the 400-step search by 0.117.
- The search's imagined turns draw fresh dice, so it does not see the real game's (`Search::play`).
What is left: the network's size or inputs can't express what a short look ahead sees. Both were tried before only on noisier targets.

## Result (Dec 29, 23:41 UTC): dropped
`search` against n122 **50.3% ± 1.3**, against `result` 50.4% ± 1.3 (4,000 games each). Under 50.5%: dropped by the rule, no repeat.
The control is worth noting: `result` is worse by 0.0086 of loss than `search`, yet scores level with it. A better value of that size does not show in games at 100 steps.

## Next: can a larger network see it? (offline only, rule written before the training)
The same 90,000 games, search values only, from scratch: 128 wide, 4 layers, 5,000 steps (`big.sh`). Read with `held.py`'s sum on the held-out positions.
- Distance from the search 0.090 or more (n122 0.0994, noise of the search itself about 0.04): size is not what is missing; dropped, no games.
- Under 0.090: matches at **equal time**, not equal steps, since it costs about five times as much a position.

**Result (Dec 30, 00:17 UTC): dropped.** Distance from the search 0.1075 held out, loss against results 0.3580 (n122 0.0994 and 0.3520). Its loss on what it learned from, 0.334, is the
small network's too (0.333). One training from scratch with one setting; within that, size is not what is missing.
