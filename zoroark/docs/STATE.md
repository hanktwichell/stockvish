# Stockvish Zoroark: state

Updated: 2027-01-01 10:31 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of
Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet. The ceiling test (bet 0) is read: bet 1, a model of people, goes on,
but 2800 asks for about what this engine would reach knowing the foe's whole team and every choice beforehand.
Now: the first model of people is training, then `against` (does it choose better against people's real replies?). Next: read that by its rule.

## Versions
No version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| Model of people `p1.pt` | in training, not yet in any player | data and training at `384db47ea` | Only on this machine; starts from `ditto/singles/data/seed/h9.pt` | Below; `../PLAN.md`, bet 1 |

First look at `p1.pt` (10,093 replays, 381,113 choices to learn from, 18,985 held-out choices in the comparison): after step 1116 of 2233, loss 1.2625 against
Ditto's policy sharpened 0.7 at 1.3921, difference -0.1296 +-0.0124 (`/home/user/cache/zor/p1.log`; at step 744 it was -0.1245 +-0.0107).
The rule asks for 0.10, but its formal reading is at 50,000 games or more.

## Running now
- **`p1.pt` training, then `against` (bet 1)**: does the search choose better against people's real replies when its foe is the model of people? This machine, 4 cores, no helper session.
  - Script `/home/user/cache/zor/first.sh` (not in the repository), started 10:30 UTC 2027-01-01, run from `zoroark/` as `C=/home/user/cache/zor bash $C/first.sh > $C/first.out 2>&1`. It does:
    wait for the training to finish; `head -n 13500 $C/games.jsonl > $C/g2.jsonl`; `tools/against.sh $C/g2.jsonl $C/p1.pt ag1 21 1500 60 4500`.
    It stops without running `against` if the training dies before writing its `end` line to `$C/p1.log`.
  - Training (started 10:17 UTC, some 16 minutes by its own estimate): `python -u train/folk.py /home/user/cache/zor/p1.pt 3 /home/user/cache/zor/a1.folk --seed-net ../ditto/singles/data/seed/h9.pt`, log `p1.log`.
  - `against.sh` runs `$C/against`, a copy of `target/release/against` (build first, then copy).
  - Expected end about 12:05 UTC (some 95 minutes in all; the play is 4,500 s).
  - Output: `/home/user/cache/zor/first.out` and `ag1.txt`, not pushed, no result yet.
  - Rule, set before the run: `../PLAN.md`, "Bet 1", `against`. Players 1.6, `own.5`, the model for 50%, 80% and all of the lines; best of the three, its range widened by 1.25.
    +0.3 points a choice or more with the widened range above +0.1: bet 1 is held and the model goes into play. Point below +0.3 and widened range not above nothing: dropped.
    In between: run again with a model from many more games (the same reading at 50,000, only in this case).
  - If cut off: remake the data and model (below), then the script's steps again.
- **Replay download**, for the people model.
  - Command, from the repository root: `python3 zoroark/tools/fetch.py /home/user/cache/zor/games.jsonl 200000` (public replays, newest first, one request at a time; log `/home/user/cache/zor/fetch.log`).
  - Started 09:18 UTC 2027-01-01; 13,373 games at 10:30 UTC.
  - Output holds players' names: never commit it.
  - If cut off: the same command goes on below the oldest game in the file. Without the file it starts again from the newest.

## Next steps
1. Read `against` by its rule in `PLAN.md` and enter the result there.
2. Train the model on 50,000 games and read the bet's first question (loss at least 0.10 below the sharpened policy on held-out games). At the download's rate so far (some 11,000 games an hour) the games are there after some 3.5 more hours.
3. If bet 1 is held: Rust inference of the model, so the engine can play with it.
4. Report to the owner, including the ceiling test's result (not known here whether already done).

Waits on the owner (yes not given): anything that costs money, other machines, ladder play and an account, longer move times.

## Open questions and known faults
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`). Being told the reply for certain one time in four is not the same as being a quarter surer every time.
- Bet 2 (a network from the player's own view) is to be written in detail only when bets 0 and 1 are read.

## Only on this machine
All in `/home/user/cache/zor/` unless said:
- `games.jsonl` (112 MB, growing) and `g1.jsonl` (89 MB, its first 10,326 lines): replays with players' names, never push. Remake with `fetch.py`, about 18 hours for 200,000; a later download starts from newer games, so not the same set.
- `a1.folk` (615 MB): the training data. Remake: `folk GAMES OUT.folk ../ditto/singles/data/seed/h9.bin 4` from `zoroark/` (`target/release/folk`; 4 minutes for 10,000 games).
- `p1.pt` (7 MB): the model. Remake: `python train/folk.py p1.pt 3 a1.folk --seed-net ../ditto/singles/data/seed/h9.pt`, some 16 minutes after the data.
- `first.sh`: described under "Running now".
- `ceil.*.out`: ceiling results, copied into `PLAN.md`. Again: `tools/ceiling.sh <OUTDIR>`, about 50 minutes on 4 cores.
- `arena`, `folk`, `against`, `pool-40000.bin` (a cache kept beside the binary, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `t.*`, `t1.*`: small trial files, not needed.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (times not measured here).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
