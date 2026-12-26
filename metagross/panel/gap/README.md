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

# Part 3 (Dec 26): long thinking

The lead's question: Metagross may think 5 s a move; is there a way of spending 2.5 times the steps that gains 3 points over
spending them as the search does now? All matches n122, likeliest move (`floor=1`), counted in steps, 600 games each, same
fours; records in `/mnt/project-files/metagross/gap2/` (`x1600s*`, `L_*`, `E3_*`, `M_*`), queues `gap/qM.txt`, `qE.txt`,
`qF.txt`, `qG.txt`.

## What more steps buy as the search stands

| match | score |
|---|---|
| 1,000 steps against our own 400 | 51.0% ± 3.1 |
| 1,000 steps against Salamence at 400 | 53.7% ± 3.3 (400 each, same pairs: 50.7%; +3.0 ± 4.2) |
| 1,600 each against Salamence, likeliest move | 49.5% ± 3.6 |
| 1,600 each, default draw | 48.5% ± 3.2 (the draw costs 1 point here, 4 to 5 at 400 steps) |
| 1,600 each, `lean=0.6` | 42.8% ± 3.4 (paired with the draw -5.7 ± 4.5: lean turns from +4 at 400 steps to a loss) |
| lead's 750 ms against Salamence's 300 ms (1,748 steps against 628) | 48.8% ± 3.4 |

## The search is at its own noise floor by about 1,000 steps

`panel/src/bin/conv.rs` (table `gap/conv1.md`, by `gap/conv.py`): 159 positions from quick self-play; each searched twice by
the plain search with 10,000 steps (the reference and its twin) and three times with each of twelve settings. Shortfall = how
much worse the reference rates a search's likeliest choice than its own (win chance, against the other side's strategy in
the reference).

| search | same move as the reference | shortfall |
|---|---|---|
| 400 steps | 44% | 0.0075 ± 0.0029 |
| 1,000 steps | 50% | 0.0041 ± 0.0016 |
| 2,500 steps | 50% | 0.0045 ± 0.0026 |
| the reference's twin (10,000 steps) | 55% | 0.0037 |

Two 10,000-step searches name the same likeliest move in 55% of positions, and what they lose to each other is what a
1,000-step search loses. The step from 400 to 1,000 (0.003 a decision, about nine decisions a game) is the 1 to 3 points
seen in games; after that, steps change which of several near-equal moves comes out and nothing else. On the same yardstick
every way of dealing the 1,000 steps differently was equal or worse than plain (paired shortfall against plain, + is
worse): `halve=1` +0.0003 ± 0.0017, `runs=4` +0.0011 ± 0.0019, `explore=0.2` +0.0013 ± 0.0025, `voi=0.03` +0.0017 ± 0.0023,
`explore=0.6` +0.0017 ± 0.0018, `widen=0.5` +0.0019 ± 0.0015, `widen=2` +0.0019 ± 0.0018, `base=4` +0.0021 ± 0.0026,
`voi=0.1` +0.0024 ± 0.0027. (The yardstick is the plain search's own opinion, so it can only show that a setting reaches
that opinion sooner, not that another opinion is better; for that, games.)

## Ways tried in games (mirrors at 1,000 steps against the plain search unless said)

| way | score | |
|---|---|---|
| `voi=0.03`: half of the root steps go to our choices close to the best | 50.2% ± 3.4 | nothing |
| `halve=1`: late root steps on our 4, then 2 likeliest | 50.2% | nothing |
| wide root menus `mine=24:theirs=20` | 50.0% | nothing |
| narrow root menus `mine=8:theirs=8` (deeper tree) | 44.7% | the width is needed |
| three networks averaged at every position (`ens:`, n122 + n110 + s128's n156) | 52.7% ± 3.4 | 3 points for three times the network cost: no better than plain steps |
| `mode=0.5` against Salamence at 400 each: answer an opponent that leans to the likeliest move of its searched strategy | 50.8% | nothing (likeliest move alone 50.7%) |
| `mode=0.25`, `mode=1` against Salamence at 400 each | 50.7%, 44.0% ± 3.3 (566 games, partial) | nothing; answering only its likeliest move loses |
| `inner=7` | 50.5% ± 4.2 (418 games, partial) | nothing so far |

Stopped here on Dec 26, 10:20 UTC (development ended). Never played: `widen=0.5:explore=0.2`, `explore=0.2`, three networks at
400 steps against one at 1,000, menus 32/28, `base=4`, `runs=4` (queues `gap/qF.txt`, `gap/qG.txt`; rerunning them resumes the
partial matches), and whether a longer think at team preview pays (`gap/qP.txt`, to be run with `SAME= bash gap/run3.sh`, alone
on the machine because it is timed).

Answer as far as it goes: no way of spending extra steps was found that gains 3 points over the plain search; the search's
answer stops improving near 1,000 steps, so beyond that the time is better left unspent. All options are off by default
(`Params.base`, `runs`, `voi`, `halve`, `mode`, `mpow`; the `ens:` judge exists only in `panel/src/bin/gap.rs`).
