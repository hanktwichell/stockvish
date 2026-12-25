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
