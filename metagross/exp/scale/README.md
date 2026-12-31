# v0.5: self-play on a larger scale
Started Dec 30, 23:35 UTC, after the swap test (`../swap/README.md`): our search is as good as Salamence's; its two networks together, value and first guesses, are the gap (+4.1 ± 3.3).

**What is new against our earlier self-play, which gave n122 nothing.** Those trials had 50,000 to 125,000 games and 2,500 to 4,000 steps of 1,024 at a low rate. Now, a round:
- 300,000 games, 8,000 steps of 2,048 at 1e-3 (six times the examples);
- 30% of previews at random (15% before): the preview compares thousands of starts that self-play hardly showed;
- 25% of teams from the 1,621 our ladder opponents play, 12% our engines' own 22 (`pools.py`; no six of a development or final-test team);
- quick decisions searched a little better (6 steps on 8 options, before 2 on 6); in half the games the first turns are partly human-like, by either of two networks of ours (`human.bin`, `ladder.bin`).

The scale and the previews at random are learned from Salamence's log (its round 10: +2.4, +1.4, +1.8). The games, the values and the networks are ours alone.

**Rule, written before any of its games.** Simulator, open sheets, same fours, 100 steps, likeliest move, development teams.
1. Round k's network against the one that played its games: 4,000 games, seed 900+k. Under 50.5%: that network is dropped and the rounds end. Otherwise it plays the next round's games; round k trains from it on the newest two rounds. At most three rounds.
2. The last network kept against n122: 8,000 games, seed 950. It goes on only if this match's own 95% range is above 50%.
3. Then full time in Showdown, closed sheets, without matrix tiles (the ladder's machine has none), v0.4 with the new network against v0.4: its rule is written before it starts.
For information only: the kept network in the swap test's `mg` arm, same 600 pairs.

`run.sh ROUND` does a round and carries on where it stopped; output in `data/scale/`.

## Result (Dec 31, 01:50 UTC): round 1 dropped, rounds ended
| | n122 | round 1 |
|---|---|---|
| Held-out loss of the result, whole / value-only records | 0.3551 / 0.3525 | 0.3549 / 0.3525 |
| Held-out loss of the choices | 1.2041 | 1.2063 |
| Match, 4,000 games | | **50.3% ± 1.3** |

Under 50.5%: dropped by the rule. Six times the examples did not move the loss on unseen games at all, while the loss on what it learned from fell from 0.349 to 0.341: it learned those games by heart and nothing else.
So neither amount nor variety of self-play is what holds this network back.

## Next: what Salamence's network sees that ours does not (measuring only)
`panel/src/bin/eyes.rs`: both engines' networks on the same positions of 5,000 games between the two: loss of the result, and loss of each engine's searched choices. It also reports the best that scoring the two
slots apart could do: our network scores a joint choice as the sum of its two halves, theirs has a term for the pair.
