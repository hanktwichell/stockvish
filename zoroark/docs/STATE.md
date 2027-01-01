# Stockvish Zoroark: state

Updated: 2027-01-01 14:52 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of
Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet. Bet 1's deciding run (model of people `p3`) is going by itself, expected end about 18:00 UTC.
The model now also runs inside the engine. Bet 2's first look read: no, not from people's results.
Next: read the deciding run by the rule in `PLAN.md`, record it, tell the owner.

## Versions
No version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| Model of people `p1.pt`, 10,093 games | read once in `against`: middle case | `384db47ea`, `58d0e1f83` | only on this machine; starts from `ditto/singles/data/seed/h9.pt` | `../PLAN.md`, bet 1 |
| Model of people `p2.pt`, 29,203 games | not tried in the search, not in any player | read in `3e07643fc`..`d099f9df8` | only on this machine; `p2.pt` sha256 `80be9eaf5bf3dc548acf389a2636ecccb85b61e80ba4baa3bbe7310fe092717a` | `../PLAN.md`, bet 1 |
| Model of people `p3.pt`, 50,323 games | in training at 14:52; deciding run not read | `258064eb6` (rules) | made by `third.sh`, only on this machine; no final sha256 yet | training only, see Running now |

So far (`../PLAN.md` has the tables): `p1` in `against`, best (80% of the lines) +0.17 points a choice, widened range +-0.15, where holding asks for +0.3.
`p2` on 37,227 held-out choices: loss 1.2053 against `p1`'s 1.2541 and the sharpened policy's 1.4252.
In the engine (`5db5af72a`): player option `folk=FILE:habit=H:rated=R` (a dumped model, the share of the search's lines it answers for, the rating told for both sides), in `src/folk.rs`, `folk_net.rs`, `player.rs`, `search.rs`, `world.rs`.
As reported by the session: Rust agrees with PyTorch on 3,045 records (worst 0.000001), 2.1 ms a look, about 0.1 s more a decision at 800 lines. 14 trial games only show it runs; they say nothing about strength. **`cargo test` has not been run on the crate since.**

## Running now
All on this machine (4 cores), from `zoroark/`, with `C=/home/user/cache/zor` and `H=../ditto/singles/data/seed`.

- **The deciding run of bet 1** (`$C/third.sh`, detached, started 12:51 UTC 2027-01-01 with the repository at `258064eb6`, output `$C/third.out`; script not in the repository). Expected end about 18:00 UTC. **No result yet.**
  It takes the first 51,500 lines of `games.jsonl`, then:
  ```
  head -n 51500 $C/games.jsonl > $C/g3.jsonl; tail -n +29886 $C/g3.jsonl > $C/g3b.jsonl
  $C/folk $C/g3b.jsonl $C/a3.folk $H/h9.bin 4
  /home/user/venv/bin/python -u $C/folk_run.py $C/p3.pt 2 $C/a1.folk $C/a2.folk $C/a3.folk --init $C/p2.pt --lr 7e-4
  tools/against.sh $C/g3.jsonl $C/p3.pt ag3 22 1500 30 9000    # 9,000 s of judging; writes $C/ag3.txt
  ```
  `$C/folk_run.py`, `$C/folk` and `$C/against` are copies made at 12:51 of `train/folk.py`, `target/release/folk` and `target/release/against`. `against.sh` also runs the repository's `train/folk.py` and `train/replies.py`, so leave them be until it ends.
  - At 14:52: training (50,323 games, 2,104,268 choices, 107,753 held out). At step 5,476 of 8,219, on 36,284 held-out choices: loss 1.1827 against 1.4184 for the sharpened `h9` policy, first choice right 56.3% against 48.7%.
    This is a training figure, **not** the deciding result. The `p3.pt` on disk now is a mid-training save.
  - Rule, set before the model was trained (`../PLAN.md`, "The deciding run"): best of folk.5, folk.8 and folk1, range widened by 1.25. +0.3 points a choice or more with the widened range above +0.1: held.
    Anything else: bet 1 is dropped as a large lever. If it is then still above nothing with its widened range, it goes into a candidate version as a small gain and bet 2 is the main work.
  - If cut off: remake data and models (below), then the steps above.
- **Replay download.** From the repository root: `python3 zoroark/tools/fetch.py /home/user/cache/zor/games.jsonl 200000` (log `$C/fetch.log`).
  Started 09:18 UTC; 62,136 lines at 14:52. Holds players' names: never commit it. If cut off, the same command goes on below the oldest game in the file.
- **Check by Ditto's session** (offered by it, accepted for `p3`): an independent `against` run on its own cores and on replays of Dec 10-25.
  Not started: this project first pushes the weights, the commit, the command and the rule.

## Next steps
1. When `third.sh` ends: read `$C/ag3.txt` by the deciding run's rule, enter it in `PLAN.md`, tell the owner.
2. If held or a small gain: dump the model (`train/folk.py x 0 $C/a3.folk --init $C/p3.pt --dump $C/p3.net`), and write a match rule against Ditto 1.6 in `PLAN.md` **before** any games; run `cargo test --release` on the engine change.
3. Push `p3`'s weights, commit, command and rule, and message Ditto's session for its independent run (agreed before that run; not done).
4. Bet 2: main work unless bet 1 is held. Not from people's results (first look); see Open questions.

Waits on the owner (no approval given): ladder play and an account, anything that costs money, more machines, longer move times.

## Open questions and known faults
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`). Being told the reply for certain one time in four is not the same as being a quarter surer every time.
- Bet 2 (a network from the player's own view) is not yet written in detail. First look (`train/worth.py`, read 13:12 UTC): no by this road. Best held-out difference from the yardstick (loss 0.5522) was -0.0023 +-0.0025, then overfit to +0.018 +-0.012.
  It used people's results only, too few to tell whether a player's view holds more. Testing that takes some 100,000 or more self-play games with views: days on 4 cores.
- `cargo test` not run since `5db5af72a`.
- `own.5` failed Ditto's match (49.2% +-2.1, 1,880 games): told by the Ditto session, not checked here. It is one of the players compared in `against`.
- The split of `against` by rating (nothing seen at 2100 and above) was looked at after the run: a hint only.

## Only on this machine
All in `/home/user/cache/zor/` unless said:
- `games.jsonl` (507 MB at 14:52, growing) and its cuts `g1`, `g1b` (157 MB), `g2`, `g3*`: replays with players' names, never push. Remake with `fetch.py` (some 11,000 games an hour); a later download starts from newer games, so not the same set.
- `a1.folk` (615 MB, first 10,326 lines), `a2.folk` (1.07 GB, lines 10,327 to 29,885), `a3.folk` (1.2 GB, lines 29,886 to 51,500): training data. Remake: `folk GAMES OUT.folk ../ditto/singles/data/seed/h9.bin 4` from `zoroark/`.
- `p1.pt`, `p2.pt` (7 MB each), `p2.net` (the same model for `folk_net.rs`), `p3.pt` (in training), `w1.pt` (bet 2's look; read no). Remake, after the data: `train/folk.py p1.pt 3 a1.folk --seed-net ../ditto/singles/data/seed/h9.pt` (some 16 minutes);
  `train/folk.py p2.pt 2 a1.folk a2.folk --init p1.pt --lr 7e-4` (about half an hour).
- `first.sh`, `second.sh` (finished), `third.sh` (steps above); `w1.log`, `ag1.txt`, `ag1.folk*`: the first `against` run (figures in `PLAN.md`).
- `ceil.*.out`: ceiling results, copied into `PLAN.md`. Again: `tools/ceiling.sh <OUTDIR>`, about 50 minutes on 4 cores.
- `arena`, `folk`, `against`, `pool-40000.bin` (a cache kept beside the binary, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (times not measured here).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Dump a model for the engine: `train/folk.py ... --dump FILE`. Bet 2: `train/worth.py`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
