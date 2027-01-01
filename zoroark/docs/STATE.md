# Stockvish Zoroark: state

Updated: 2027-01-01 12:54 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of
Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet. Bet 1 (a model of people) read as the middle case on its first `against` run;
the deciding run, with `p3`, is going by itself. A first look at bet 2 (`train/worth.py`) is training beside it.
Next: read both by the rules in `PLAN.md`.

## Versions
No version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| Model of people `p1.pt`, 10,093 games | read once in `against`: middle case | `384db47ea`, `58d0e1f83` | only on this machine; starts from `ditto/singles/data/seed/h9.pt` | `../PLAN.md`, bet 1 |
| Model of people `p2.pt`, 29,203 games | not tried in the search, not in any player | read in `3e07643fc`..`d099f9df8` | only on this machine; `p2.pt` sha256 `80be9eaf5bf3dc548acf389a2636ecccb85b61e80ba4baa3bbe7310fe092717a` | `../PLAN.md`, bet 1 |
| Model of people `p3.pt` | not trained yet | `258064eb6` (rules) | made by `third.sh` | none yet |

So far (`../PLAN.md` has the tables): `p1` in `against`, best (80% of the lines) +0.17 points a choice, widened range +-0.15, where holding asks for +0.3.
`p2` on 37,227 held-out choices: loss 1.2053 against `p1`'s 1.2541 and the sharpened policy's 1.4252.
`src/folk_net.rs` runs the model in the engine (checked by `folk_check`: 0 of 3,045 records off by more than 0.001, 2.1 ms a look on one core); `player.rs` does not use it.

## Running now
All on this machine (4 cores), from `zoroark/`, with `C=/home/user/cache/zor` and `H=../ditto/singles/data/seed`. Repository at `258064eb6`.

- **The deciding run of bet 1** (`third.sh`, detached, started 12:51 UTC 2027-01-01, output `$C/third.out`; script not in the repository). Expected end about 17:30 UTC. No result yet.
  It waits until `games.jsonl` has 51,500 lines (about 13:50; stops if `fetch.py` has stopped), then:
  ```
  head -n 51500 $C/games.jsonl > $C/g3.jsonl; tail -n +29886 $C/g3.jsonl > $C/g3b.jsonl
  $C/folk $C/g3b.jsonl $C/a3.folk $H/h9.bin 4
  /home/user/venv/bin/python -u $C/folk_run.py $C/p3.pt 2 $C/a1.folk $C/a2.folk $C/a3.folk --init $C/p2.pt --lr 7e-4    # about an hour
  tools/against.sh $C/g3.jsonl $C/p3.pt ag3 22 1500 30 9000    # 2.5 hours; writes $C/ag3.txt
  ```
  `$C/folk_run.py`, `$C/folk` and `$C/against` are copies of `train/folk.py`, `target/release/folk` and `target/release/against`.
  - Rule, set before the model was trained (`../PLAN.md`, "The deciding run"): best of the three models' shares, range widened by 1.25. +0.3 points a choice or more with the widened range above +0.1: held.
    Anything else: bet 1 is dropped as a large lever. If it is then still above nothing with its widened range, it goes into a candidate version as a small gain and bet 2 is the main work.
  - If cut off: remake data and models (below), then the steps above.
- **Bet 2, first look** (`train/worth.py`): who wins, from what a player knew, against `h9`'s win chance plus ratings and turn.
  - `/home/user/venv/bin/python -u train/worth.py $C/w1.pt 1 $C/a1.folk $C/a2.folk --init $C/p2.pt > $C/w1.log`
  - Started about 12:52 UTC, about 25 minutes by estimate. At 12:54: 1,195,325 positions, 2,334 steps, start line only (loss 0.5522, as the yardstick). No result yet.
  - Rule, set before the run (`../PLAN.md`, bet 2): loss lower than the yardstick by 0.020 or more: bet 2 is built. 0.010 or less: not by this road. Between: a second look with more games. A small figure can also mean too few games (look at the learning curve).
  - If cut off: start again.
- **Replay download.** From the repository root: `python3 zoroark/tools/fetch.py /home/user/cache/zor/games.jsonl 200000` (log `$C/fetch.log`).
  Started 09:18 UTC; 39,969 games at 12:54. Holds players' names: never commit it. If cut off, the same command goes on below the oldest game in the file.
- **Check by Ditto's session** (offered by it, accepted for `p3`): an independent `against` run on its own cores and on replays of Dec 10-25.
  Not started: this project first pushes the weights, the commit, the command and the rule.

## Next steps
1. Read the `worth.py` look by its rule and enter it in `PLAN.md`.
2. When `p3.pt` exists: push weights, commit, command and rule for Ditto's session (agreed before its run; not done yet).
3. Read `ag3` by the deciding run's rule; enter it in `PLAN.md`.
4. If the model is held or gives a small gain: put it into `src/player.rs` (needs the game's turns kept in play) and play a match. Otherwise, and as main work unless held: bet 2, as far as its first look allows.

Waits on the owner (yes not given): anything that costs money, other machines, ladder play and an account, longer move times.

## Open questions and known faults
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`). Being told the reply for certain one time in four is not the same as being a quarter surer every time.
- Bet 2 (a network from the player's own view) is to be written in detail only when bets 0 and 1 are read.
- `own.5` failed Ditto's match (49.2% +-2.1, 1,880 games): told by the Ditto session, not checked here. It is one of the players compared in `against`.
- The split of `against` by rating (nothing seen at 2100 and above) was looked at after the run: a hint only.
- `train/__pycache__/folk.cpython-313.pyc` is tracked in git and shows as modified.

## Only on this machine
All in `/home/user/cache/zor/` unless said:
- `games.jsonl` (327 MB at 12:54, growing) and its cuts `g1`, `g1b` (157 MB), `g2`, `g3*`: replays with players' names, never push. Remake with `fetch.py` (some 11,000 games an hour); a later download starts from newer games, so not the same set.
- `a1.folk` (615 MB, first 10,326 lines), `a2.folk` (1.07 GB, lines 10,327 to 29,885), `a3.folk` (to come): training data. Remake: `folk GAMES OUT.folk ../ditto/singles/data/seed/h9.bin 4` from `zoroark/`.
- `p1.pt`, `p2.pt` (7 MB each), `p2.net` (the same model for `folk_net.rs`), later `p3.pt`, `w1.pt`. Remake, after the data: `train/folk.py p1.pt 3 a1.folk --seed-net ../ditto/singles/data/seed/h9.pt` (some 16 minutes);
  `train/folk.py p2.pt 2 a1.folk a2.folk --init p1.pt --lr 7e-4` (about half an hour).
- `first.sh`, `second.sh` (finished), `third.sh` (steps above); `ag1.txt`, `ag1.folk*`: the first `against` run (figures in `PLAN.md`).
- `ceil.*.out`: ceiling results, copied into `PLAN.md`. Again: `tools/ceiling.sh <OUTDIR>`, about 50 minutes on 4 cores.
- `arena`, `folk`, `against`, `pool-40000.bin` (a cache kept beside the binary, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (times not measured here).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Bet 2: `train/worth.py`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
