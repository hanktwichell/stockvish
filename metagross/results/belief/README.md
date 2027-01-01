# The belief over hidden sets: measurements (Dec 25, 2026)

`src/belief.rs` against what the engine used before it: the harness's own guesses (`engine/harness/infer.js` with the book of
real teams, as `match/mg.sh` runs it), from which `vgc::position::determinizations` draws its worlds.

## How it was measured

- 600 local Showdown games between two `heuristic-cts:0.3` players on `teams/dev.txt` (seed 20261225, 6.1 turns on average),
  closed sheets. For each side, the state at team preview and at the first request of every turn: 8,534 decisions.
- The book: `engine/data/teams_md.json` through `engine/tools/held_book.js` with the development teams (none of the 100 was in it).
- Scored per Pokémon the other side really brought and that had not fainted, on what was still hidden at that decision.
- The teams were split in two by a hash of their six. The knobs (`Params::default`) were set on one half (3,966 decisions). The
  numbers below are from the other half, used once: 4,568 decisions, 14,343 Pokémon, 50 teams.
- Intervals: 95%, from resampling whole teams 2,000 times (`tools/belief/compare.py`).

## Result (the half not used for the knobs)

Mean probability given to the truth, all decisions:

| | harness (before) | belief.rs, default | belief.rs, `sharpen=1` (honest chances) | belief.rs without the harness's item chances |
|---|---|---|---|---|
| item | 0.669 | **0.693** | 0.602 | 0.643 |
| ability | 0.929 | 0.926 | 0.906 | 0.927 |
| nature | **0.635** | 0.620 | 0.544 | 0.617 |
| stat points exact | 0.467 | **0.519** | 0.372 | 0.517 |
| speed stat exact | 0.641 | **0.660** | 0.561 | 0.660 |
| each unseen move | 0.797 | **0.805** | 0.755 | 0.800 |
| the four moves | 0.488 | **0.505** | 0.392 | 0.498 |
| set (item, ability, moves) | 0.385 | **0.396** | 0.275 | 0.375 |
| set with nature and points | 0.192 | **0.244** | 0.120 | 0.234 |
| the likeliest set is the true one | **0.475** | 0.426 | 0.436 | 0.411 |
| the true set has no chance at all | 0.280 | 0.144 | **0.056** | 0.156 |
| log loss of the set (lower is better) | 3.217 | 2.977 | **2.623** | 3.028 |
| calibration error, item claims | 0.106 | 0.023 | **0.004** | 0.021 |
| calibration error, move claims | 0.085 | 0.027 | **0.009** | 0.025 |

Default against the harness, with intervals:

| | difference | 95% interval | verdict |
|---|---|---|---|
| chance on the true set (item, ability, moves) | +0.011 | [-0.004, +0.024] | not shown to be better |
| chance on the true set with nature and points | +0.051 | [+0.032, +0.072] | better |
| log loss of the set | -0.241 | [-0.385, -0.106] | better |

By phase, chance on the true set (item, ability, moves): preview 0.303 -> 0.329, turn 1 0.311 -> 0.330, turns 2-3 0.361 -> 0.376,
turn 4 and later 0.489 -> 0.483. The full tables are in `harness.txt`, `default.txt`, `honest.txt`, `state_only.txt`.

**Who is in the back** is not improved: both draw the unseen uniformly (or from `backs` when the harness's memory gives them), so
the chance on the true back pair is the same as before.

## What it says

- The harness's guesses were already good, and overconfident: what it called 98% sure happened 90% of the time, and the true
  set was outside its eight listed sets for 28% of the Pokémon. The new belief keeps up to 400 sets per Pokémon.
- With honest chances (`sharpen=1`) the belief is calibrated to under one point, and its log loss is far lower, but a drawn
  world is the true one less often than a draw from the harness's eight. The default squares the weights (`sharpen=2`), which
  draws the truth as often as the harness or more, and still says less nonsense (calibration error 0.02 against 0.09 to 0.11).
- The clear gain is in stat points: the exact spread 52% against 47%, the whole set with its points 24% against 19%.
- Not better: naming the single likeliest set (43% against 48%), and the nature (62% against 64%).
- The belief reads no damage rolls, move order or untriggered items itself. By default it takes the harness's item chances
  (`itemProbs`) as its evidence on items; without them (last column) it is level with the harness on the set and still ahead on
  the points. Reading that evidence in Rust is the next step (`Belief::weigh` is ready for it).

## Limits

- The games are between heuristic players and short. Engine games last longer and show more; the later turns are where the
  harness's evidence counts most, so the comparison there may differ.
- One half of 100 teams: 50 teams. Differences of a point are inside the noise.
- Not measured: whether worlds from this belief win more games. That needs a match (`MG_BOOK=$W/book/book.json`), and the
  honest and the sharpened setting should both be tried (`MG_BELIEF=sharpen=1`).
- `mirror` guesses what the other side has seen of us from our own entries (PP used, item gone, on the field or hurt); the
  state does not say it, nor which six we showed at team preview. It is not measured.
- For the final test the book must leave out the final teams: `node engine/tools/held_book.js metagross/teams/final.txt BOOK.json`.

## Speed

A belief takes about 7 ms to build for a state (the first of a game about 40 ms more, for the priors), a world 0.2 ms to draw.

## Again

```bash
cd engine && SHOWDOWN_DIR=... node harness/battle.js --p1 heuristic-cts:0.3 --p2 heuristic-cts:0.3 --games 600 --teams ../metagross/teams/dev.txt --seed 20261225 --jobs 4 --logs GAMES
node tools/held_book.js ../metagross/teams/dev.txt BOOK.json
node ../metagross/tools/belief/dump.js GAMES DUMP.jsonl --book BOOK.json
cd ../metagross/tools/belief && cargo test --release && cargo build --release
./target/release/sets DUMP.jsonl BOOK.json SETS.jsonl [name=value,...]
python3 score.py DUMP.jsonl --half 1 --rows A.tsv                       # the harness
python3 score.py DUMP.jsonl --half 1 --sets SETS.jsonl --rows B.tsv     # belief.rs
python3 compare.py A.tsv B.tsv
```

---

# What play reveals: natures and stat points now sharpen during a game (Dec 25, 2026, evening)

Before this change the belief's chance on the true nature and stat points stood still through a game (nature 0.62 at team
preview and 0.63 on turn 4 and later), while the harness's own guesses improved (0.62 to 0.66): the harness reads damage
rolls and move order from the battle log, and the belief took over only its item chances.

A state holds no events, so `belief.rs` cannot read damage or move order itself. Two routes were built and measured:

1. **From the state as it is** (`harness_points=1`, now the default): the natures and points of the harness's eight listed
   sets, which already carry what it read from damage and move order, pull the belief's own points and natures for a
   Pokémon that has been seen. Needs nothing changed outside `belief.rs`.
2. **Likelihoods from the harness** (`tools/belief/evidence.js`, `ev_points=1`): the harness's inference is made to keep, per
   hypothesis, what play alone has said, and hands it over per item, per ability and per nature with points, its own prior
   taken out. Cleaner, but it needs the harness to pass an `evidence` field on, which it does not today (`engine/harness/state.js`
   copies only `sets` and the three chance tables). `dump.js` adds the field for measuring.

## Measured

600 new games (same players and teams, seed 20261226; 8,492 decisions). Knobs were set on the old games' first half of the
teams; the numbers are from the new games' other half, used once: 12,406 Pokémon, 50 teams. Mean chance on the truth:

| | harness | belief before | **belief now (route 1)** | route 2 |
|---|---|---|---|---|
| item | 0.671 | 0.692 | 0.694 | 0.692 |
| ability | 0.916 | 0.913 | 0.916 | 0.916 |
| nature | 0.638 | 0.626 | **0.660** | 0.649 |
| stat points exact | 0.467 | 0.522 | **0.562** | 0.559 |
| speed stat exact | 0.633 | 0.652 | **0.682** | 0.676 |
| set (item, ability, moves) | 0.368 | 0.382 | 0.382 | 0.382 |
| set with nature and points | 0.192 | 0.244 | **0.259** | 0.259 |
| the likeliest set is the true one | **0.454** | 0.412 | 0.403 | 0.409 |
| log loss of the set | 3.426 | 3.162 | 3.170 | 3.172 |

Turn 4 and later: nature 0.637 -> 0.695, points 0.530 -> 0.606, speed 0.666 -> 0.721, set with nature and points 0.291 -> 0.322.

| against the belief before | difference | 95% interval | verdict |
|---|---|---|---|
| chance on the true set (item, ability, moves) | -0.000 | [-0.003, +0.002] | unchanged |
| chance on the true set with nature and points | +0.015 | [+0.010, +0.021] | better |
| log loss of the set | +0.008 | [-0.004, +0.021] | not shown to differ |

Against the harness the belief now stands at +0.014 [+0.002, +0.026] on the set and +0.067 [+0.048, +0.088] on the set with
nature and points. Tables: `play_before.txt`, `play_default.txt`, `play_evidence.txt`, `play_harness.txt`.

## What it says

- The gain is all in natures, stat points and speed. Item, ability and moves do not move: what play says about items was
  already in the belief through the harness's item chances, and neither route found more.
- Route 2 is no better than route 1 (+0.015 both), so nothing outside this folder needs changing. `evidence.js` stays as a
  tool; `ev_points` is off by default.
- Tried on the tuning half without gain: pulling abilities towards the harness's ability chances (`harness_abilities`), the pull
  at half or double strength, a smaller floor (`points_eps`).
- **Expect little from this in matches.** The lead's ceiling test (LOG, 08:10) found that knowing items, abilities and moves
  is worth about 15 points and knowing stat points and natures nothing visible. This change improves only the second kind.
  The part that would matter, the set's item and moves, is where the belief did not improve. Whether worlds with better
  speeds win games is for a mirror to say.
- Not possible from this file alone: reading what the opponent's *choices* say about its set (a state has no history of
  choices). That needs the engine to hand the belief its own record of the game.

## Limits

- Same kind of games as above: heuristic players, 6.1 turns. Engine games are longer, and the later turns are where this
  helps most (turn 4 and later).
- The development teams' second half was used once before, on other games, for the first table of this file.
- A belief takes 4.8 ms to build (about as before).

## Again

```bash
node harness/battle.js ... --seed 20261226 --logs GAMES2          # as above
node ../metagross/tools/belief/dump.js GAMES2 DUMP2.jsonl --book BOOK.json [--part I/N]
./target/release/sets DUMP2.jsonl BOOK.json OLD.jsonl harness_points=0,ev_abilities=0
./target/release/sets DUMP2.jsonl BOOK.json NEW.jsonl
./target/release/sets DUMP2.jsonl BOOK.json EV.jsonl harness_points=0,ev_points=1
python3 score.py DUMP2.jsonl --half 1 --sets NEW.jsonl --rows NEW.tsv ; python3 compare.py OLD.tsv NEW.tsv
```

---

# Reading sets from the opponent's choices (Dec 25, 2026, 21:00 UTC; stopped early, not adopted)

`belief::Record` (`choices=T`, off by default): after each turn the record takes what each of their Pokémon did, asks the
network how likely every candidate move was against the one chosen in that position, and `Belief::read` weighs each set by
the chance that it would have chosen so. A repeated move counts for a Choice item. `tools/belief/dump.js` now writes the
harness's `oppdid` per turn and `sets --net NET` replays the record as the engine would.

Measured only on the tuning half of the first 600 games (rule-of-thumb players, 9,776 choices read, network
`nets/metagross.bin`): **no change.** Chance on the true set (item, ability, moves) at `choices=1`: -0.0001 [-0.0012, +0.0011];
at `choices=0.5`: +0.0002 [-0.0005, +0.0008]; set log loss -0.003 [-0.010, +0.003]. Unseen moves 0.733 both.

Not done, because the session was closed: the same measurement on Metagross's own games, whose choices the network should
predict far better than a rule-of-thumb player's (300 mirror games at 150 ms were played for it, not yet dumped); a
held-out run; the wiring into `src/main.rs` (keep a `Record` per game, call `belief::observe` in the `oppdid` handler with the
position of the last `go`, and `belief::worlds_after` in `guesses`); a match. Until that is done `choices` stays 0 and the
engine's answers are unchanged.

---

# Reading sets from choices, on Metagross's own games (Dec 26, 2026): no gain, dropped

480 closed-sheet games of Metagross against itself (n122, `belief=1:blind=0.3:steps=300`, dev teams, seed 20261227, book without them),
9,318 decisions, 12,060 choices read with the same network. Scored on the tuning half (14,160 Pokémon with a hidden set, 50 teams), against `choices=0`:

| | chance on the true set (item, ability, moves) | log loss of the set |
|---|---|---|
| `choices=0.5` | +0.0005 [-0.0000, +0.0010] | -0.0025 [-0.0046, -0.0006] |
| `choices=1` | +0.0004 [-0.0004, +0.0013] | -0.0022 [-0.0067, +0.0019] |

True item 0.668 in all three; an unseen move 0.760, 0.761, 0.761. Even for a player the network knows best, choices say next to nothing
about the set, so it is not wired into the engine and no match was played. The held-out half was not used.
