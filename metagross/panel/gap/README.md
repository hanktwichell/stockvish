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

# Part 2 (Dec 26): the gap at equal steps is the move we play

Asked by the lead: at 400 steps each Metagross scored 45.3% against Salamence where 100 steps each gave 49.5%; find the
cause and a measured fix. n122, simulator, same fours, 600 games a match unless said, `gap/run2.sh` with the queues
`gap/q*.txt`; records in `/mnt/project-files/metagross/gap2/`; every match in `tables2.md`. "Leaves": the share of our
move decisions that do not play the strategy's likeliest choice (`gap/draws.py`), which is what an exploiter can read.

## Cause
Salamence in the panel plays its strategy's likeliest choice (`floor=1`). Metagross draws from the strategy above a
0.15 floor and so leaves the likeliest choice in 26% of its move decisions (for a choice of weight 0.28 against 0.48 on
average; the same at 100, 400 and 1,600 steps).

| against Salamence, 400 steps each | seed 62 | seed 63 | both |
|---|---|---|---|
| default draw | 45.3% ± 3.2 | 45.7% ± 3.5 | 45.5% |
| `floor=1` (likeliest) | 50.7% ± 3.3 | 48.7% ± 3.5 | **49.7%** (paired +5.3 ± 4.1, +3.0 ± 4.6) |

- At 100 steps: `floor=1` 50.7% ± 3.2, default 49.5%. The likeliest move holds its level at both lengths; the draw's
  cost is 3 to 4 points and x100s was on the lucky side of it.
- Our search with Salamence's network for values and first guesses (`hyss:`, a judge adapter in `gap.rs`), `floor=1`:
  48.8% ± 3.3 at 400 steps, 50.0% ± 3.2 at 100. **No search gap is left**, and at equal steps no network gap either.
- Mirror, `floor=1` against the default draw: 52.3% ± 3.4 (400 steps), 52.0% ± 3.2 (100), the lead's 51.5% (300 ms):
  51.9% over 1,800 games. An exact equilibrium strategy could not lose that, so about 2 points of the draw's cost is
  noise in the strategy; the rest is what hedging costs against an opponent that never mixes.

## Not the cause (all at 400 steps)
- The solver inside the tree: `alt=1` against the default 46.5% ± 3.4, `alt=4` against `alt=2` 50.8% ± 3.5; `alt=2` with
  `floor=1` against Salamence 50.2% ± 3.3 (as without). The 54.3% of `alt=2` in its first mirror was luck.
- The root solver (`ralt=2`, new: in turn, twice the rounds) with `alt=2` against Salamence: 43.3% ± 3.3.
- Menus: `alt=2` with Salamence's menus against `alt=2`: 50.3% ± 3.1.

## Fixes measured against Salamence (default 45.5%, leaves 26%)

| setting | result | leaves | note |
|---|---|---|---|
| `floor=1` | 49.7% (1,200) | 0% | the lead's exploiter beats it 58.1% |
| `lean=0.6` | **49.3%** (1,200: 49.8, 48.8) | 16% | the search answers an opponent who plays the network's first guess 60% of the time; exploiter test pending |
| `near=0.0002` (new) | **48.2%** (1,200: 49.3, 47.0) | 12% | draw only among choices worth within D of the best |
| `rel=0.5` (new) | **48.2%** (1,200: 48.0, 48.3; paired +2.7 ± 2.3) | 18% | draw only among choices with half the likeliest's weight |
| `anchor=0.02` (new) | 47.4% (1,200: 48.3, 46.5) | 30% | every solve held to the first guesses; not shown; mixes more |
| `anchor=0.01`, `anchor=0.05` | 47.5%, 44.5% | 31%, 30% | |
| `near=0.001` | 46.8% (1,200: 48.3, 45.3) | 18% | not shown |
| `near=0.01` | 45.7% | 26.5% | cuts nothing: the strategy's choices are worth the same to about 0.001 already |
| `sharp=2` (new) | 46.8% (paired +1.5 ± 2.9) | 19% | weights squared; not shown |
| `floor=0.3` | 46.3% | 10% | not shown |
| `lean=0.3`, `lean=1` | 46.8%, 45.7% | , 0.3% | |
| `lean=0.6:floor=1` | 48.0% | 0% | nothing on top of either |

All new options are off by default (`src/search.rs`: `take_with`, `take_near`, `solve_anc`, `Params.ralt`, `Params.anchor`;
`src/player.rs` keys `rel`, `sharp`, `near`, `ralt`, `anchor`). Which of them stays under the exploiter's 55% is that
thread's to say; nothing here measures it.
