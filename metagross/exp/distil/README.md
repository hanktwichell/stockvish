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
