# Forgetting a turn in which one of ours had to be replaced (Jan 1, 2027)

**The gap.** The engine keeps a belief about what kind of player it faces and leans its play on it. On Showdown it learns from each turn only when the next one begins (`oppdid`). If one of ours has to be replaced in between, the search for the replacement overwrites what the engine expected of that turn (`g.last` in `salamence/src/main.rs`), and the turn teaches nothing. Found by reading, by the builder and by track 1. The simulator doesn't have the gap. It is in Salamence v1.6 (`8b0896f8a`), v1.7 (`a8775b4bb`), `g3`, `g4` and both arms of the reader's tests.

**How often** (200 recordings of first games between engines on real Showdown, 1,563 turns that showed something): **363 turns forgotten, 23%**. 170 of them because one of ours fell, 193 because one of ours left in another way (U-turn, Parting Shot, an item).

**Rule, written before any score is played or looked at**
1. **Count first, no scores** (`count.sh`): three beliefs side by side in the same games, told every turn, as on Showdown, and never told anything. How far is the lean of the second from that of the first, at every choice from turn 2 on?
2. **The estimate:** that distance, as a share of the whole lean (at most 0.5), times what leaning at all was worth in Salamence's own test (+6.0 ± 3.5 against a player made from people's games, +3.1 ± 3.5 against Dragonite's search; 24 steps, `salamence/docs/LOG.md`). It takes the worth to grow in proportion to the lean, so it is a rough figure, **not measured in games**.
3. **Under 0.7 points against both: no games.** 16,000 games a side can't see less (their interval is about ± 0.7), and that many against a searching engine cost 18 hours on three machines. The mend then waits for after Jan 8 and goes into the next version as a plain repair, with that version's own no-harm match. The upper ends (+9.5 and +6.6) are printed beside it.
4. **0.7 or more against either:** `gap` against `twin`, 16,000 games a side against that opponent, 1,800 steps, new teams every second game, on the free tracks' machines, one look. Middle +0.5 or more and lower end above 0: proposed to the manager. Else it waits as in 3.

**Seen before this rule was finished** (80 trial games at 60 steps, no score looked at): the lean differs by 0.03 of 0.5 against the people's player and by 0.06 against n76. My first draft asked for games already from 0.5 with the upper ends; those trial numbers would have met it against engines. I changed it because such a test couldn't show what it looks for, not to avoid a result.

**Expected:** 0.03 and 0.05, worth 0.2 to 0.5 points (an estimate, not measured in games), so no games.

`make.py DIR` writes the program (`../port/src` with the arms `gap` and `deaf`); `twin` plays the port's own games move for move.

**The count** (Jan 1, 08:15 UTC; 600 steps, 800 games, no score looked at; `../../results/phase1/gap/count.txt`)
| Opponent | Turns forgotten | Lean told every turn | As on Showdown | Distance at a choice | Estimate, not measured in games | With the upper end |
|---|---|---|---|---|---|---|
| people's player | 17.3% | 0.489 | 0.488 | 0.021 | 0.25 points | 0.39 |
| a64 | 21.2% | 0.412 | 0.421 | 0.075 | 0.47 | 0.99 |
| n76 | 19.5% | 0.422 | 0.422 | 0.069 | 0.43 | 0.91 |

**All under 0.7: no games.** The mend waits for after Jan 8. The estimate is on the kind side: it counts every difference as a loss, but on average the lean hardly moves (0.009 at most), so the errors go both ways.

**A repair exists** (07:53 UTC, by the manager's word; not read or tried by me yet): Salamence's session, `59f7311d1` on `claude/determined-brown-qly6k4`, with a test. Not measured in games either. `g4` stays as it is; after Jan 8 it can be taken from there.
