# v0.5: where we lose to the newest engines, and which part of us it is
Started Dec 30, 21:59 UTC. Measuring only: Salamence's networks are a yardstick here and nothing of them goes into Metagross.

## From Versus's records of v0.3 (`loss.py CHECKOUT/versus/results`)
The mean of both engines' win chances, turn by turn, against the result. Points of win chance lost, 95% range by game:

| Match (games) | We won | At the preview | In play | Turn 1 | 2 | 3 | 4-5 | 6-8 | 9+ |
|---|---|---|---|---|---|---|---|---|---|
| Salamence v1.6, open (2,025) | 44.1% | -0.5 ± 0.6 | -5.4 ± 2.1 | -1.4 | -1.6 | -1.1 | -2.0 | +0.3 | +0.4 |
| Salamence v1.6, closed (2,250) | 36.7% | **-5.3 ± 0.6** | -7.9 ± 1.9 | -2.1 | -1.1 | -1.1 | -2.3 | -1.3 | 0.0 |
| Tyranitar v1.13, open (2,025) | 44.5% | +0.9 ± 0.6 | -6.4 ± 2.1 | -1.1 | -1.2 | -1.2 | -1.6 | -0.5 | -0.8 |
| Tyranitar v1.13, closed (2,250) | 39.3% | -1.0 ± 0.6 | **-9.7 ± 1.9** | -1.1 | -1.1 | -1.2 | -2.5 | -2.2 | -1.6 |

- A steady loss of about a point a turn through turn 5 in all four, sheets or no sheets: play, not one kind of moment. (Each engine's value may favour itself; that would move points between "preview" and "in play".)
- The preview costs us only against Salamence with closed sheets, more in rounds 6 to 10 (-6.2 ± 0.9) than in 1 to 5 (-4.5 ± 0.8): it learns us.
- Both opponents changed since we were level with them: Salamence v1.5 has a battle network from 900,000 more games of self-play, Tyranitar v1.13 a network that chooses the moves to search. Tyranitar's own swap tests
  named "which moves are considered" as its gap to Salamence (its STATE.md).

## Swap test (rule fixed before its games; only 6 pairs an arm were played, to time it)
Our search against Salamence with v1.5's battle network (that of v1.6), everything known, same random fours, 400 steps each, likeliest move, development teams, seed 701, 600 pairs an arm on the same pairs.
Arms: `mg` as we are; `hysm` their value, our first guesses at the choices; `hyms` our value, their first guesses; `hyss` both theirs. `run.sh`.
- `mg` level (range reaches 50%): the gap is not in the networks or search at equal steps but in speed without matrix tiles or in the harness side; look there.
- Otherwise the part whose arm gains clearly over `mg` on the same pairs is what v0.5 trains. Both clear: the larger. Neither alone but `hyss` clear: both. None: our search.

**Result (Dec 30, 23:25 UTC, 600 pairs an arm):**

| Arm | Against Salamence | Over `mg`, same pairs |
|---|---|---|
| `mg` | 46.4 ± 2.4 | |
| `hysm`, their value | 46.8 ± 2.4 | +0.3 ± 3.3 |
| `hyms`, their first guesses | 46.8 ± 2.3 | +0.3 ± 3.2 |
| `hyss`, both | 50.5 ± 2.4 | **+4.1 ± 3.3** |

`mg` is not level, neither part alone helps, both together do: by the rule v0.5 trains value and first guesses together. With both our search is level with theirs. Goes on in `../scale/README.md`.
