# Stockvish Zoroark: state

Updated: 2027-01-01 20:37 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet.
Bet 1 (model of people `p3`) is dropped as a large lever and its small gain is in a candidate (`habit=1`). The two matches after it are read: the candidate stays by the rule, barely, and more search is no large lever.
Now running: the test against strong players only (`tools/strong.sh`, expected end about 21:00 UTC), and `tools/room.sh` queued behind it: how much better judgement of moves could gain, measured before bet 2 is built (expected end about 03:30 UTC, Jan 2).
Next: read `strong.sh` by its rule and send the result to Ditto's session; then read `room`, whose rule settles bet 2.
The owner wrote "keep cooking" (about 20:20 UTC, Jan 1): carry on. It approves nothing about the ladder, money or machines.

## Versions
No frozen version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| 1.6 with the model of people `p3` | candidate, no gain shown in play | `824785743` | 1.6's settings plus `:folk=data/p3.net:habit=1:rated=2300`; `data/p3.net` sha256 `3d8a0cf989cb4c1f86690251bdf017cadd2bb964c1e8da54bce9665812ea5360` (committed, `2f0fb3e02`) | `../PLAN.md`, "The deciding run read" and "Both matches read" |

The deciding run (17:44 UTC; `against`, 15,412 choices of 854 games, points a choice less 1.6's own): best `folk1` +0.256 +-0.096 (widened +-0.120); at 2200 and above +0.06 +-0.27; knowing the reply +2.36 +-0.12.
Held-out loss 1.1809 against the sharpened `h9` policy's 1.4200. Full tables in `../PLAN.md`.
Against 1.6 (no person, so only its cost can show): 46.6% +-4.4 over 416 games, 227 against 144 ms a decision. 50% is just inside the range.
The engine side is `folk=FILE:habit=H:rated=R` (`5db5af72a`; `src/folk.rs`, `folk_net.rs`, `player.rs`, `search.rs`, `world.rs`). `cargo test --release` passed (exit 0, as reported by the session, about 17:46 UTC).

## Running now
- **Does `habit=1` help against players rated 2100 and above?** `tools/strong.sh` (detached; script and rule committed in `c8fe9f92b`). `against` on lines 51,501 to 94,622 of `games.jsonl` (43,122 replays older than all `p3` learned from; `ALL=1`, 2,429 games), 15 choices a game, seed 41, 5,400 s, 1.6 against `folk=1:habit=1` only, so no widening.
  - Command, from `zoroark/`: `tools/strong.sh > /home/user/cache/zor/strong.out 2>&1` (`C=` sets the folder; it needs the binary `against2`, `games.jsonl` and `p3.pt` there). This machine.
  - In its working part since 19:17 UTC (it waited for the matches); expected end about 21:00 UTC. **No result.**
  - Outputs in `/home/user/cache/zor/`, not pushed: `strong.out`, `late.jsonl`, `late.folk`, table `late.txt`.
  - Rule, set before the run (`../PLAN.md`, "After bet 1", 3): whole range above nothing: the candidate is worth showing on the ladder, if the owner agrees. Otherwise: no gain shown where it matters, and the model is not offered as strength.
  - If cut off: run the command again (`late.jsonl` is reused if present).

- **How much could a faultless judge of moves gain?** `room` (`src/bin/room.rs`, `train/room.py`, `tools/room.sh`; commit `5d6cf24d1`), before bet 2 is built: Ditto's later networks judge positions better and play no better, and nobody has measured errors about moves by games between searching players.
  - Command, from `zoroark/`: `tools/room.sh`, detached on this machine (`C=` sets the folder). It runs the binary `$C/room` (built from `src/bin/room.rs`), started 20:37 UTC.
  - Order: waits for `strong.sh`; a check of 900 s (seed 50) that gates the run (rebuilt games must win as often as the originals, the range of the difference holding zero, else no run); then 21,600 s on 4 cores, seed 51, some 1,500 choices. Expected end about 03:30 UTC, Jan 2. **No result.**
  - Outputs in `/home/user/cache/zor/`, not pushed: `room.out`, `room.check.txt`, `room.check.out`, `room.txt`. Whether the redirect to `room.out` holds the script's whole output is as the session set it (the file is empty while the script waits).
  - Rule, set before the run (`../PLAN.md`, "Before bet 2"), on the points a choice a faultless judge would gain: whole range below 1.15: bet 2 is dropped unbuilt and the owner is told no 100-point lever is known. Whole range above 2.3: bet 2 is built and learns from such played-out choices. Otherwise: no build on this alone; the owner gets the figure and what learning it would cost.
  - Limits: the games played on are a quick player's (60 lines), and choices given under 2% are not tried.
  - If cut off: start again with `tools/room.sh` (no resume; it overwrites `room.txt`). Build `room` first and copy it to `$C/room`.

## What the two matches said (19:17 UTC; `../PLAN.md`, "Both matches read")
- Candidate against 1.6: 46.6% +-4.4. It stays in the candidate by the rule. A model of people may cost something against a player that is none.
- 1.6 at 6,400 lines against 800: 51.7% +-4.5 over 360 games (1,077 against 142 ms). Below the 57% mark: **more search is no large lever**, so no more cores or longer moves are asked for to play with.
- Ladder's top on Jan 1 (public list): first 2451, tenth 2361, 50th 2261. The goal of 2800 is some 350 above the best.

## Bet 2: weak support, not yet decided
From `../../ditto/singles/PLAN.md`:
- `truth2`: hidden sets are not the main error of the judgement; it is the judgement itself.
- 40,000 more self-play games taught `h7` nothing that shows.
- `h9` judges better than `m67` and wins 51.0% +-1.8 over 2,670 games at equal lines.

So bet 2 as written (a network from a player's own view in place of guessed worlds) has weak support. `room` is run first, and its rule above decides (`DECISIONS.md`).

## Next steps
1. When `strong.sh` ends: read it by its rule, enter it in `PLAN.md`, tell the owner, and **send the result to Ditto's session** (it asked for it).
   Ditto's session proposes releasing the model as Ditto 1.7 if the test passes, and says it has the owner's standing yes for Ditto versions (its statement, not checked here). Zoroark has no such yes and told Ditto's session so.
2. When `room.sh` ends (about 03:30 UTC, Jan 2): check that the check passed, read `room.txt`'s figures by the rule, enter them in `PLAN.md`.
3. No independent `p3` run from Ditto is needed (`DECISIONS.md`).

Waits on the owner (nothing approved for Zoroark): releasing a version, ladder play and an account, anything that costs money, more machines, longer move times.

## Open questions and known faults
- Remark from the session while building `room`, not followed up and not in `PLAN.md`: an HP difference a player cannot see (80 or 78 of 277) can swing a position from lost to even.
- The three seeds of the search-size match gave 62.1, 48.3 and 44.0%: further apart than chance should allow (about 1 in 250), cause unknown. The range 51.7% +-4.5 may be too narrow. Ditto's own measure on people's replies points the same way (eight times the lines: at most +0.04 points a choice, 10,956 choices).
- The candidate's gain is not shown in play. `own.5` scored +0.14 +-0.08 in the same `against` run and still did not win its match in Ditto (49.2% +-2.1, told by Ditto's session, not checked here).
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`). Being told the reply for certain one time in four is not the same as being a quarter surer every time.
- Bet 2's first look (`train/worth.py`): no from people's results (best -0.0023 +-0.0025 against a yardstick of 0.5522, then overfit). Whether a player's view holds more takes some 100,000 or more self-play games with views to test: days on 4 cores.

## Only on this machine
All in `/home/user/cache/zor/` unless said:
- `games.jsonl` (772 MB, 94,622 lines; download stopped about 17:45: bet 1, its only use, was dropped as a large lever, and this is plenty for what is left) and its cuts `g1`, `g1b`, `g2`, `g3`, `g3b`: replays with players' names, never push. Remake with `python3 zoroark/tools/fetch.py <file> 200000` from the repository root (some 11,000 games an hour; a later download starts from newer games, so not the same set). The same command goes on below the oldest game in the file.
- `a1.folk` (first 10,326 lines), `a2.folk` (lines 10,327 to 29,885), `a3.folk` (lines 29,886 to 51,500), about 2.9 GB of training data. Remake: `folk GAMES OUT.folk ../ditto/singles/data/seed/h9.bin 4` from `zoroark/`.
- `p1.pt`, `p2.pt`, `p3.pt`, `p2.net`, `w1.pt` (7 MB each). `p3.net` is in the repository as `zoroark/data/p3.net`; `p3.pt` (needed to train on from `p3`) is not. Remake, after the data: `train/folk.py p1.pt 3 a1.folk --seed-net ../ditto/singles/data/seed/h9.pt`;
  `train/folk.py p2.pt 2 a1.folk a2.folk --init p1.pt --lr 7e-4`; `train/folk.py p3.pt 2 a1.folk a2.folk a3.folk --init p2.pt --lr 7e-4` (some 70 minutes).
- `first.sh`, `second.sh`, `third.sh` (finished; `third.sh`'s steps: the `train/folk.py` line above, then `tools/against.sh g3.jsonl p3.pt ag3 22 1500 30 9000`, `g3` = first 51,500 lines of `games.jsonl`); `third.out`, `ag3.txt` (figures in `PLAN.md`).
- `late.jsonl` (352 MB, players' names, never push) and `late.folk`: `strong.sh`'s data, made again by running it.
- `aft.*.out`, `after1.out`: the two matches' outputs; figures are in `PLAN.md`; again with `tools/after1.sh <OUTDIR>` (some 90 minutes on 4 cores).
- `ceil.*.out`: copied into `PLAN.md`; again with `tools/ceiling.sh <OUTDIR>` (about 50 minutes on 4 cores).
- `arena`, `arena2`, `folk`, `against`, `against2`, `room`, `pool-40000.bin` (a cache, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (passed on 2027-01-01).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Dump a model for the engine: `train/folk.py ... --dump FILE`. Bet 2: `train/worth.py`.
- `vendor/pikapro-view` is pikapro-view 0.3.0 (MIT) with one field made public (`vendor/pikapro-view/SOURCE.md`), needed by `room`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
