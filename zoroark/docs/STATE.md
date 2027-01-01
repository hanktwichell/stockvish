# Stockvish Zoroark: state

Updated: 2027-01-01 09:24 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of
Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet. Running: the ceiling test (bet 0) and a replay download.
Next: read the ceiling test by its rule, then build the people model's data and train it.

## Versions
No version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |

## Running now
- **Ceiling test (bet 0)**: how far above Ditto 1.6 a player told the foe's choice and/or sets can score. Four processes, one core each.
  - Command, from `zoroark/`: `ARENA=/home/user/cache/zor/arena tools/ceiling.sh /home/user/cache/zor`. That arena is a copy of `target/release/arena` built at `f8ff84fbc`.
  - The `ARENA=` override in `tools/ceiling.sh` is an uncommitted edit on this machine. From a fresh clone: build, then `tools/ceiling.sh <OUTDIR>`.
  - Started 09:23 UTC 2027-01-01, 3,000 s, expected end about 10:15 UTC, this machine.
  - Output: `/home/user/cache/zor/ceil.*.out`, not pushed (empty when this was written).
  - Rule, set before the games: `zoroark/PLAN.md`, "Bet 0". (1) If even `mind=1:open=1` stays below 92% with its whole range, reading sets and replies cannot reach 2800: tell the owner.
    (2) If `mind=0.25` is not above 50% with its whole range and `mind=1` is below 65%, drop bet 1 before building a model; otherwise go on.
  - If cut off: run again from the start.
- **Replay download**, for the people model.
  - Command, from the repository root: `python3 zoroark/tools/fetch.py /home/user/cache/zor/games.jsonl 200000` (public replays, newest first, one request at a time; log `/home/user/cache/zor/fetch.log`).
  - Started 09:18 UTC 2027-01-01, some 10,000 games an hour, so about 20 hours for all 200,000.
  - Output holds players' names: never commit it.
  - If cut off: the same command goes on below the oldest game in the file. Without the file it starts again from the newest.

## Next steps
1. Read the ceiling test by its rule in `PLAN.md` and enter the result there.
2. If bet 1 goes on: build the people model's data (what the person saw, the turns before, rating) and train it. Drop rule in `PLAN.md`, "Bet 1".
3. Report to the owner.

Waits on the owner (yes not given): anything that costs money, other machines, ladder play and an account, longer move times.

## Open questions and known faults
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`).

## Only on this machine
- `/home/user/cache/zor/games.jsonl`: downloaded replays, 9 MB and growing. Remake with `fetch.py`, about 20 hours for 200,000; may not be pushed (names). A later download starts from newer games, so not the same set.
- `/home/user/cache/zor/ceil.*.out`: ceiling results. Remake by running the test again, about 50 minutes on 4 cores.
- `/home/user/cache/zor/arena` (14 MB) and `pool-40000.bin` (9 MB, a cache kept beside the binary, see `src/guess.rs`), and `zoroark/target`: builds, made again from the repository.
- The uncommitted `ARENA=` line in `zoroark/tools/ceiling.sh`: `${ARENA:-target/release/arena}` in place of `target/release/arena`.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (times not measured here).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
