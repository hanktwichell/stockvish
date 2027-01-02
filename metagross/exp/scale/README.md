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

**Result (Dec 31, 02:12 UTC; 92,783 decisions, 5,000 games at 100 steps, Metagross won 49.1%; `eyes.py`).** Loss of the result against n122's 0.3577, by game:

| | All | Turn 1 | Turns 2-3 | Turns 4-5 | Turn 6 on |
|---|---|---|---|---|---|
| our round 1 | -0.0005 ± 0.0020 | +0.0020 | -0.0001 | -0.0008 | -0.0010 |
| Salamence, battle network | -0.0022 ± 0.0038 | -0.0008 | -0.0013 | -0.0062 | -0.0012 |
| Salamence, wide network (its preview) | **-0.0102 ± 0.0039** | -0.0108 | -0.0120 | -0.0141 | -0.0075 |

First guesses, loss a decision (joint choices): on choices searched by Metagross n122 2.391, its battle network 2.488; on those searched by Salamence 2.612 and 2.360. Scoring the slots apart costs at least 0.24 to 0.34 of
loss (entropy 0.91 and 0.84, best product of slots 1.15 and 1.18), but both networks are far from that floor.
- At our size our value is as good as its battle network's. **A wide network judges clearly better**, from the same kind of games.
- Search time buys us little (5 s against 2 s: nothing), so a slower, better network may cost nothing in play. Our own wide trials began from nothing and had at most 90,000 games or stopped early.

## A wide network grown from n122 (rule written Dec 31, 02:18 UTC, before any training)
`widen.py` doubles n122's width without changing what it computes (128 wide, 8 heads, 3 layers). `turn.py` shows each record in a random one of its 16 equal views (left and right exchanged; checked against the engine's own
features by `turncheck`), against learning by heart. n122 itself is nearly even between views already (0.3525 to 0.3533, mean of all 16: 0.3527), so this is for training only.
Both on round 1's 300,000 games: `t64` = n122 with `--turn`, 8,000 steps (the control: is it the width or the turning?); `t128` = the wide one with `--turn`, 10,000 steps.
- Loss on the held-out value-only records, n122 0.3525. A network goes to matches if it is at least 0.004 lower for `t128`, 0.002 for `t64`.
- `t64`'s match: 4,000 games at 100 steps against n122, 50.5% or more to go on, then 8,000 on a new seed with the range above 50%.
- `t128`'s match: **equal time, without matrix tiles** (the ladder's machine), 400 ms a move, one thread a game, 2,000 games against n122; 50.5% or more goes on to 4,000 on a new seed with the range above 50%; then full time.
- `t128` between 0.002 and 0.004 lower: 300,000 more games once, then the same limit. Under 0.002: dropped.

**Speed without tiles** (Dec 31, 02:27 UTC). `net.rs` is now compiled at both widths (`net`, `wide`; `player::judge` takes the one a file needs), and `tile.rs` has a batched way for machines without matrix tiles (`Mat::go`,
512-bit instructions) that gives the same numbers as the plain code. First timings, beside a training run and so only rough (`bin/netpair`, µs a position in batches of 25, features included): n122 32 before, 25 to 35 after;
wide 131 before, 63 to 90 after. To be measured again on an idle machine, before the match at equal time.

**Result (Dec 31, 04:08 UTC): both dropped by the rule.** Loss on the held-out value-only records: n122 0.3525, `t64` 0.3525, `t128` 0.3530; on what they learned from `t128` went down to 0.336. No matches played.
Neither games, training, width nor the exchanged places move it. Left: what the network is shown, or a bias in the comparison above, where half the moves were Salamence's own. Checked next with `eyes ... own` (Metagross plays both sides).
Speed without tiles on an idle machine (µs a position, batches of 25 / 7 / 1): n122 49.5 / 51.0 / 52.7 before, **28.9 / 27.1 / 31.2** after. The gain is real and holds for the network we play with.

**On Metagross's own games** (Dec 31, 04:24 UTC; 4,000 games, 76,178 decisions, training teams). Loss of the result against n122's 0.3730: `t64` -0.0006 ± 0.0017, `t128` -0.0009 ± 0.0022, Salamence's battle network
-0.0028 ± 0.0039, **its wide network -0.0111 ± 0.0035**, alike at every stage of the game. So it is no bias: there is something to see in these positions that ours does not see at any size.

## A network told what each Pokémon can do to each (rule written Dec 31, 04:26 UTC, before its training)
`train/pairs.py`, a design of our own after an idea in Salamence's log (its attention with a bias from pair facts beat plain networks of its size on the same games: 0.3639 against 0.3727 and 0.3767):
- who moves first, best damage and knock-out, both ways, of two opposing Pokémon go straight into the attention between them (ours had them by place number inside a Pokémon's row);
- either side has a field token, and one side's value is exactly the other's turned round; what a set is goes through a layer of its own first.
128 wide, 3 layers, from nothing, on round 1's 300,000 games with `--turn`, 12,000 steps (`fit.py --net pairs --amp`). Same records, no new inputs.
- Held-out value-only loss 0.3485 or lower (n122 0.3525): it is built into the engine and plays `t128`'s matches (equal time without tiles, 50.5% of 2,000, then 4,000 on a new seed with the range above 50%, then full time).
- 0.3485 to 0.3520: better but short: 300,000 more games once, training carried on, same limit. Above 0.3520: dropped.

**First run void (Dec 31, 05:49 UTC): 0.3757, by a fault in the training code, not counted for or against the design.** The loss of the choices rose from 1.6 to 1,230 (every other network: 1.2). `--amp` had the options' scores in half
precision; rounded that coarsely their gradient was wrong, the scoring weights ran away (scores up to 1.8 million), and as gradients are clipped together the result was hardly learned either. Both heads are now in whole precision
(`pairs.py`). Same seed, steps, games and limits as above, decided before the second run was started; it is void again only if the loss of the choices goes above 2 after step 500. A second run that is sound counts, whatever it shows.

**Second run, sound (Dec 31, 07:34 UTC): 0.3524 value-only (n122 0.3525), choices 1.2139 (n122 1.2041): dropped by the rule, never played.** From nothing and on 300,000 games alone it judges as well as n122, but no better.
Its loss on the games it learned from was 0.331: it learns games by heart much more than n122 does (0.341).

## Would more games help the pair-facts network? (rule written Dec 31, before the run)
Salamence's wide network, the only one seen to judge better here, learned from about 900,000 games; `p128` had 300,000. Round 1 showed that more games do nothing for n122, not for this design.
`half.sh`: the same network on half the games (`g1-01..06`) for half the steps, so every game is seen equally often; both on the same held-out value-only records of all twelve files (`curve.py`).
- Half the games is worse by 0.0030 or more: 300,000 more games are played by n122 and it is trained from nothing on all 600,000 with 24,000 steps. The old limit then stands: 0.3485 or lower to be built in; above that the design is closed.
- Worse by less than 0.0030: a doubling cannot bring the 0.004 that is missing; the design is closed now.

**Result (Dec 31, 08:28 UTC): yes. Half the games 0.3611, all 0.3524: worse by 0.0087 ± 0.0019.** So `more.sh`: 300,000 more games by n122, then `q128` from nothing on 600,000, 24,000 steps.
The limit is read on the same records as before (the last 2% of round 1's twelve files, `curve.py`), where n122 has 0.3525: 0.3485 or lower to be built in, above that the design is closed.

While its games are played, the design is already in the engine (`src/pairs.rs`; `player::judge` sees from the file which network it is): `train/check.py` with `p128` on 3,000 recorded positions, win chance within 1e-6 and scores within 1e-5 of PyTorch,
with tiles, without, and by the plain code. To be timed when the machine is idle.

**Result (Dec 31, 14:35 UTC): passed. `q128` 0.3471 on round 1's held-out records (n122 0.3525; `p128` 0.3524, better by 0.0054 ± 0.0015).** Kept as `nets/q128.bin`, sha256 `2806b9e91a3c2010d5c967ce11d6940f96ee2cb74ddfa980b90c7c100b345073`.
Same numbers in the engine to 1e-6. Idle, without tiles, features included, batches of 25/7/1: 66/75/124 µs a position against n122's 34/37/39 (103/114/149 before the places of fainted Pokémon were left out of the sums).

## `q128` in play (the rule of `t128`'s matches, as set above)
`match.sh`: 400 ms a move for both, no tiles, 2,000 games (seed 95). 50.5% or more: 4,000 more on seed 96, whose 95% range must lie above 50%. Then full time against v0.4 before it is offered for the ladder.

**Result (Dec 31, 15:50 UTC): 49.6% ± 1.7 (50.1 and 49.1 in the two halves): under 50.5%, so `q128` does not replace n122 in battle at equal time.**

## Is it the judging or the cost? (written Dec 31, before the runs)
Same two networks, same fours, equal numbers of steps instead of equal time, each 4,000 games at 100 steps (seed 97) and 2,000 at 400 steps (seed 98). Measuring only: neither puts anything on the ladder.
- 95% range above 50% at either: it judges better and its cost eats that up. Next is a cheaper network of the design (64 wide, same 600,000 games), and `q128` for the team preview, each with its own rule.
- Not above 50% at both: a better forecast of the result does not make better play here, and no further network of this kind is trained for battle.

**Result (Dec 31, 16:59 UTC): the cost.** At equal steps `q128` wins **52.4% ± 1.3** (100 steps, 4,000 games) and **52.5% ± 1.8** (400 steps, 2,000 games): the first network since n122 that plays better.

## Making it cheaper (rules written Dec 31, before either exists)
1. **`q128` in 8-bit whole numbers** where there are no tiles (`tile.rs`): the same network, rounded. It must keep its held-out loss (at most 0.0005 worse) and is then a new candidate for the equal-time match, on new seeds: 2,000 games against n122 at 400 ms (seed 99), 50.5% or more;
   then 4,000 (seed 100) with the 95% range above 50%.
2. **`q64`**: the same design 64 wide, on the same 600,000 games, 24,000 steps (`q64.sh`). Held-out 0.3505 or lower (n122 0.3525) and it plays the same two matches (seeds 101, 102); above that it is dropped.
Whichever does better against n122 goes on to full time against v0.4.

**1 is built (Dec 31, 17:20 UTC; `tile.rs`, `Bytes`).** Held-out loss of `q128` in 8-bit whole numbers +0.00013 (limit 0.0005), win chance off by 0.0027 on average (`rounded.py`). With aligned weights and a better attention loop the network itself takes 37 µs a position
against 48 at first; whole cost with features about 1.3 times n122's instead of 2. The match (seed 99) started then; `q64`'s training waits for it. `MG_NOBYTES=1` turns the rounding off.

**Result (Dec 31, 18:32 UTC): the first match is passed. 8-bit `q128` against n122 at equal time (400 ms, no tiles, seed 99): 52.7% ± 1.8** (2,000 games; 52.6 and 52.7 in the two halves). The 4,000 games on seed 100 started at 18:33.

## Full time (rule written Dec 31, 18:45 UTC, with the seed-100 match just begun and unread)
Only if seed 100 passes. `full.sh`: 8-bit `q128` at 2 s a move and 8 s of preview, closed sheets with memory, against Salamence v1.3 on the same 300 pairs (seed `v04`) that v0.3 (47.7%) and v0.4 (48.5%) played on Dec 30.
- Settings: v0.3's, without v0.4's `pk=0.5`. The preview lean's gain was only ever our own network's estimate, and v0.4's first two ladder rounds were no better than v0.3's.
- Passed: not worse than v0.3 by more than 3 points (the limit v0.4 had) and no illegal, late or fallback moves of its own making. It is a check for harm: the strength itself is shown by the matches at equal time.
- The comparison is with games played a day earlier, by an older build, not side by side: written here so that nobody takes it for more.
- Changed from above: `q128` does not wait for `q64`. If `q64` is better it becomes a later version, by its own matches.
Passed, it is v0.5 and goes to PR 3 for the integrator's checks. `src/main.rs` is then built from the same commit.

**Result (Dec 31, 21:08 UTC): confirmed. `q128` 52.5% ± 1.3 against n122 at equal time (seed 100, 4,000 games; 52.7, 52.3, 50.4, 54.5).** The full-time test follows.

**Result (Dec 31, 23:30 UTC): passed. 317-283, 52.8% [49.1, 56.5] against Salamence v1.3; on the same pairs +5.2 [-0.1, +10.5] against v0.3 and +4.3 [-0.9, +9.5] against v0.4; no illegal, late or fallback moves.** Records: `../../results/v05/`.
`python3 match/compare_arms.py results/v05/full-s13-v05 results/ladder-model/full-s13-v03`.

## The ladder's machine has tiles now (rule written Dec 31, 23:34 UTC, before the match)
The integrator (21:29 UTC): since 19:56 UTC the ladder machine has AMX. Everything above was tested without it. With tiles n122 cost 24 to 26 µs a position and `q128` 45 (1.9 times as much; without them 1.4 times): the tiles were still fed 16-bit floats.
Now they take the 8-bit numbers (`Bytes::tiles`, the same results to the last bit as without tiles, tested): 38 µs, 1.5 times n122's.
- `TILES=1 match.sh`: `q128` against n122 at equal time with tiles, 400 ms, 2,000 games, seed 103. 50.5% or more: v0.5 is offered. Less: not offered for this machine until it is faster.

**Result (Jan 1, 00:47 UTC): failed. 50.0% ± 1.8 (49.2 and 50.8): v0.5 is not offered yet.** With tiles the gain in judging is still eaten by the cost. Twelve full-time games of the same build with tiles against Salamence v1.3: 7-5, no faults. Next: where the time goes with tiles.

**Made faster (Jan 1, 2027), same numbers** (`netcheck` unchanged on 3,000 positions, PyTorch within 1e-6): buffers kept between calls, a block of weights used for all rows before the next, sums written straight where they are needed, pair facts four heads at a time.
`q128` with tiles 33.5 µs a position against n122's 26 (1.3 times; 1.5 in the failed match, 1.9 before), without tiles 42 against 34 (1.25 times). Whole games at 300 steps took 1.3 times as long before the last of these changes.

**Second try (rule written before it starts):** `TILES=1 match.sh`, seed 104, **4,000 games**, twice as many as before because it is a second try. 50.5% or more: v0.5 is offered. Less: closed for this machine, no third try with this network at this cost.

**Result (Jan 1, 03:52 UTC): passed. 51.0% ± 1.3 over 4,000 games (50.3, 53.4, 51.7, 48.7).** Above the 50.5% asked for, though the range still holds 50%: with AMX the gain is small, without it clear (52.5% ± 1.3). Final build, 12 games at full time with tiles: 4-8, no faults. Offered as v0.5. All of it: `../../results/v05/README.md`.

## `q64`: its matches changed (written Jan 1, 05:58 UTC, before its training ended and its held-out loss was read)
The limit on unseen games stays 0.3505. Since the plan was written v0.5 (`q128`) went into play and the ladder's machine got tiles, so `q64` has to beat `q128`, not n122:
- equal time, 400 ms, with tiles: 2,000 games on seed 101, 50.5% or more; then 4,000 on seed 102 with the whole range above 50%;
- then 2,000 games without tiles (seed 105), not below 49%, as Versus runs without; then full time as v0.5 did.
Fails any: dropped.

**Result (Jan 1, 06:13 UTC): `q64` 0.3515 on unseen games, limit 0.3505: dropped by the rule, never played.** It is better than n122 (0.3525) but worse than `q128` by 0.0044 ± 0.0015: the design needs its width.

## Round 3: games played by `q128` (rule written Jan 1, 06:16 UTC, before its games)
Going from 300,000 to 600,000 games took this design from 0.3524 to 0.3471, and `q128` still learns its games by heart (0.331 on those). `round3.sh`: 300,000 more games, now played by `q128` itself (settings as before, new seeds), then `q900`,
the same design and size from nothing on all 900,000, 36,000 steps, so that every game is seen as often as before. Same records to judge by as before (`curve.py`, round 1's last 2%).
- **0.3451 or lower** (0.0020 better than `q128`): it is played. Above: dropped, and more games of this kind are no longer the way.
- It costs the same as `q128`, so equal steps are equal time: against `q128`, 4,000 games at 100 steps (seed 106), 50.5% or more; then 8,000 at 200 steps (seed 107) with the whole range above 50%.
- Then full time against Salamence v1.3 on the pairs of `v04`, **with tiles**: not more than 3 points worse than v0.5, which plays them with tiles too, and no illegal, late or fallback moves of its own making. Passed: offered as v0.6.

`round3m.sh eq1 | eq2 | full` plays these matches. Changed on Jan 1, 20:30 UTC, before `q900` was trained or judged: both networks play the last match with v0.5.1's settings (`open=1`, now on the ladder), not v0.5's, so that what is tested is what would be offered. Limits as they were.

**Step 1 (Jan 1, 21:36 UTC): passed.** On unseen games `q900` 0.3446, `q128` 0.3471: 0.0024 ± 0.0013 better (limit 0.3451). `eq1` started.

**Step 2, `eq1` (Jan 1, 21:56 UTC): passed, barely.** 50.6% ± 1.3 over 4,000 games at 100 steps (limit 50.5%); no gain shown by it. `eq2` started.

**Step 3, `eq2` (Jan 1, 23:08 UTC): passed.** 51.2% ± 0.9 over 8,000 games at 200 steps. `full` started; its limit is on the measured difference (-3 or better), as in v0.4's and v0.5's tests, not on the low end of the range.

**Step 4, `full` (Jan 2, 03:44 UTC): passed.** +5.2 [+0.4, +9.9] points on the same pairs, no faults. All passed: offered as v0.6 (`../../results/v06/README.md`).
