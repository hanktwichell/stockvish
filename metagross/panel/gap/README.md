# What thinking time buys Metagross and Salamence (simulator only)

Swarm piece 2, stopped early on Dec 25 at 21:00 UTC when the swarm was cut to two sessions. **Unfinished: 4 of 14 matches
are complete, a fifth is half played, and the position-by-position study was written but never run.** Network n107,
Salamence v1.1's network and search as on this branch, `teams/dev.txt`, both sides' sets open, 4 games at once on 4 cores.
Nothing here is trained or tuned on; `src/` is untouched.

## Results so far (seed 20261225, the same pairs of teams and fours in every match)

| match | games | result |
|---|---|---|
| Metagross against Salamence, 100 ms each, same fours | 600 | **46.0% ± 3.5** |
| the same at 300 ms | 600 | **44.3% ± 3.4** |
| the same at 1000 ms | 326 (stopped; under the 600 rule) | 51.5% ± 4.9 |
| Metagross at 300 ms against Metagross at 100 ms | 600 | **52.3% ± 3.4** |
| Salamence at 300 ms against Salamence at 100 ms | 600 | **57.8% ± 3.3** |

- No sign that the gap to Salamence widens with time: 46.0, 44.3 and (too few games) 51.5. In the simulator Metagross
  is about 5 points behind at 100 and 300 ms, which is also where real Showdown at 2 s puts it (44.8% [40.7, 48.8]).
- Three times the time is worth more to Salamence (57.8) than to Metagross (52.3): a difference of 5.5 ± 4.7. Suggestive,
  one comparison, not confirmed at 1000 or 2000 ms.
- Per move the two searches now do nearly the same number of growth steps (352 against 368 at 300 ms, 1,176 against
  1,252 at 1000 ms); Salamence judges 1.4 times the positions (its grown positions are 6x6, ours 5x5). Mean depth of a
  step is 1.2 at 100 ms and 1.6 at 1000 ms for both: neither depth limit (6, 8) is reached.
- The searched win chance is as accurate for both (log loss by turn bucket within 0.01 in every match).
- **The matrix solvers are not the cause** (`bin/solvecheck`, table below): Salamence's alternating regret matching is
  5 to 10 times closer in the rounds given, but ours is already within 0.001 of a game's value in a grown position.

Full tables: `tables.md`, `solvecheck.md`. Records of every decision: `/mnt/project-files/metagross/gap/*.jsonl`.

## Differences between the two searches that remain untested at long times
The two searches are the same design. What differs: menus (ours 16/14 at the root and 5 inside, Salamence 24/16 and 6),
exploring share (0.4 / 0.5), the move played (ours drawn from the strategy above a 0.15 floor, Salamence in the panel
always its likeliest), and Salamence lists hits on its own partner as choices where ours leaves them out. The log's
tests of these were all at 100 ms. The planned tests, each against the default at 1000 ms over 600 games: `floor=1`;
`mine=24:theirs=16`; `inner=8`; all of Salamence's settings together.

## Not done
- 1000 ms: the rest of `x1000`, `m1000`, `s1000`. 2000 ms: `x2000`, `m2000`, `s2000`. With previews: `p100` to `p2000`.
  `BUDGET=6600 bash gap/run.sh` goes on where the records stop (about 9 hours of this machine in all).
- `bin/shape` + `gap/shape.py` (tree shape, samples of chance, what the menus cut, how far a search is from the same
  engine's long answer): built and tried on two positions only. Planned run, about 35 minutes with nothing else running:
  `./target/release/shape NET ../../salamence/nets/salamence.bin ../teams/dev.txt 150 4 1 OUT 3 100 300 1000 2000 ref=8000`

## Tools
- `src/bin/gap.rs`: the panel's arena, recording every decision; resumable. `gap/run.sh`, `gap/queue.txt`, `gap/analyze.py`.
- `src/searchx.rs`: copy of `src/search.rs` at 4ab9d0c47 that also reports the tree's shape (`gap/check_copy.sh` shows the difference).
- `src/bin/shape.rs`, `gap/shape.py`, `src/bin/solvecheck.rs`.
