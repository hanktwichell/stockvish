# Stockvish Zoroark: state

Updated: 2027-01-02 02:41 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet.
Bet 1 (model of people `p3`) is dropped as a large lever. Its small gain is in a candidate (`habit=1`): it judges single choices better against strong players, but against 1.6 it wins less than half, here and in Ditto's larger match. It is not offered for the ladder.
Now running: `tools/room.sh`, how much better judgement of moves could gain, before bet 2 is built (expected end about 03:20 UTC, Jan 2), and `tools/half.sh` queued behind it: `habit=0.5` on strong players, asked for by Ditto (result about 05:10 UTC).
Next: read `room` by its rule, which settles bet 2; then read `half` and send Ditto's session the figure. Nothing is waiting on an answer from the owner.
The owner wrote "keep cooking" (about 20:20 UTC, Jan 1): carry on. It approves nothing about the ladder, money or machines.

## Versions
No frozen version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| 1.6 with the model of people `p3` | candidate, not offered: passed against strong players on single choices; loses games to 1.6 | `824785743` | 1.6's settings plus `:folk=data/p3.net:habit=1:rated=2300`; `data/p3.net` sha256 `3d8a0cf989cb4c1f86690251bdf017cadd2bb964c1e8da54bce9665812ea5360` (committed, `2f0fb3e02`) | `../PLAN.md`, "The deciding run read", "Both matches read", "Strong players read" |

The deciding run (17:44 UTC; `against`, 15,412 choices of 854 games, points a choice less 1.6's own): best `folk1` +0.256 +-0.096 (widened +-0.120); at 2200 and above +0.06 +-0.27; knowing the reply +2.36 +-0.12.
Held-out loss 1.1809 against the sharpened `h9` policy's 1.4200. Full tables in `../PLAN.md`.
Against 1.6 (no person, so only its cost can show): 46.6% +-4.4 over 416 games, 227 against 144 ms a decision. 50% is just inside the range. Ditto's larger match below points the same way.
The engine side is `folk=FILE:habit=H:rated=R` (`5db5af72a`; `src/folk.rs`, `folk_net.rs`, `player.rs`, `search.rs`, `world.rs`). `cargo test --release` passed (exit 0, as reported by the session, about 17:46 UTC).

## Running now
- **How much could a faultless judge of moves gain?** `room` (`src/bin/room.rs`, `train/room.py`, `tools/room.sh`; commit `5d6cf24d1`), before bet 2 is built: Ditto's later networks judge positions better and play no better, and nobody has measured errors about moves by games between searching players.
  - Command, from `zoroark/`: `tools/room.sh`, detached on this machine (`C=` sets the folder). It runs the binary `$C/room` (built from `src/bin/room.rs`), started 20:37 UTC (script), its check at 21:00 UTC.
  - The gate check **passed** at 21:15 UTC, Jan 1 (900 s, seed 50): 682 positions, rebuilt games win 50.8% against 50.3% in the games themselves, difference +0.48 +-3.04.
  - The six-hour run (seed 51, 4 cores, some 1,500 choices) started 21:15 UTC. Expected end about 03:20 UTC, Jan 2. **No result.**
  - Outputs in `/home/user/cache/zor/`, not pushed: `room.out` (the script's whole output), `room.check.txt`, `room.check.out`, `room.txt`.
  - Rule, set before the run (`../PLAN.md`, "Before bet 2"), on the points a choice a faultless judge would gain: whole range below 1.15: bet 2 is dropped unbuilt and the owner is told no 100-point lever is known. Whole range above 2.3: bet 2 is built and learns from such played-out choices. Otherwise: no build on this alone; the owner gets the figure and what learning it would cost.
  - Limits: the games played on are a quick player's (60 lines), and choices given under 2% are not tried.
  - If cut off: start again with `tools/room.sh` (no resume; it overwrites `room.txt`). Build `room` first and copy it to `$C/room`.
- **`habit=0.5` on strong players** (`tools/half.sh`, commit `410ff3ada`), asked for by Ditto's session at 02:40 UTC, Jan 2: the last step of its rule for the model at half strength.
  - Command, from `zoroark/`: `tools/half.sh`, detached on this machine. It waits for `room.sh` to end (about 03:20 UTC), asks the model for fresh choices (seed 42) on the same unseen games of `late.jsonl`, both players 2100 and above, then plays them for 5,400 s on 4 cores at 800 lines. Result about 05:10 UTC. **No result.**
  - Outputs in `/home/user/cache/zor/`, not pushed: `half.out` (the script's output, empty while it waits), `half.txt`, `half.folk`.
  - Rule, set before the run (`../PLAN.md`, "Half strength"): `habit=0.5` less 1.6, whole printed 95% range above nothing: passed. Anything else: the model stays out of Ditto in every strength. One run, no extension.
  - Then: send Ditto's session the figure, the number of choices and the split at 2200.
  - If cut off: start again with `tools/half.sh > /home/user/cache/zor/half.out 2>&1` (no resume). It needs `against2`, `late.jsonl`, `p3.pt` and the venv, all on this machine only.

## The candidate: what is and is not shown (`../PLAN.md`, "Strong players read", "Both matches read", "Ditto's match with the model")
- Against strong players (`tools/strong.sh`): 12,874 choices of 2,429 games `p3` never saw, both rated 2100 and above: `habit=1` **+0.176 +-0.090** points a choice over 1.6 (other choice in 27.7%); 2000-2200 bucket +0.191 +-0.139, 2200 and above +0.163 +-0.119. Knowing the reply: +2.17 +-0.10. It passed its rule, but it is a judgement of single choices by `h9`, not games won.
- Games against 1.6 (no person, so only the model's cost can show): 46.6% +-4.4 here. Ditto's session reported (22:56 UTC, Jan 1; not checked here) that Ditto 1.7 (`p3`, `habit=1`, `mates=1`) **failed** its match against 1.6 at 0.6 s a choice: 46.9% +-2.6 over 1,232 games, with `mates=1` alone 49.2% +-1.4. Not released, not going to the ladder. The cost against a player that is no person looks real.
- So the request to the owner for a ladder showing is **withdrawn** (`DECISIONS.md`). Nothing was approved.
- Ditto's session reports `habit=0.5` against 1.6 at 49.3% +-2.5 over 1,256 games: its first step passed (no gain against 1.6, a small cost not ruled out). Its next step is the `half` run above; it also says it will make its local server run again at `habit=0.5` before any release.
- 1.6 at 6,400 lines against 800: 51.7% +-4.5 over 360 games, below the 57% mark: **more search is no large lever**, so no more cores or longer moves are asked for to play with.
- Ladder's top on Jan 1 (public list): first 2451, tenth 2361, 50th 2261. The goal of 2800 is some 350 above the best.

## Bet 2: weak support, not yet decided
From `../../ditto/singles/PLAN.md`:
- `truth2`: hidden sets are not the main error of the judgement; it is the judgement itself.
- 40,000 more self-play games taught `h7` nothing that shows.
- `h9` judges better than `m67` and wins 51.0% +-1.8 over 2,670 games at equal lines.

So bet 2 as written (a network from a player's own view in place of guessed worlds) has weak support. `room` is run first, and its rule above decides (`DECISIONS.md`).

## Next steps
1. When `room.sh` ends (about 03:20 UTC, Jan 2): read `room.txt`'s figures (end of `room.out`) by the rule, enter them in `PLAN.md`.
2. When `half.sh` ends (about 05:10 UTC): read it by its rule, enter it in `PLAN.md`, send Ditto's session the figure, number of choices and split at 2200.
3. No independent `p3` run from Ditto is needed (`DECISIONS.md`).

Waits on the owner: no question is open. Nothing is approved for Zoroark: releasing a version, ladder play and an account, anything that costs money, more machines, longer move times.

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
- `strong.sh`'s data and outputs: `late.jsonl` (352 MB, players' names, never push), `late.folk` (1.3 GB), `late.folk.ix`, `late.folk.f32`, `late.txt`, `strong.out`. Figures are in `PLAN.md`; made again by `tools/strong.sh > /home/user/cache/zor/strong.out 2>&1` from `zoroark/` (needs `against2`, `games.jsonl`, `p3.pt` there; the working part took some 100 minutes; delete `late.jsonl` only to cut it again).
- `aft.*.out`, `after1.out`: the two matches' outputs; figures are in `PLAN.md`; again with `tools/after1.sh <OUTDIR>` (some 90 minutes on 4 cores).
- `ceil.*.out`: copied into `PLAN.md`; again with `tools/ceiling.sh <OUTDIR>` (about 50 minutes on 4 cores).
- `half.sh`'s outputs `half.folk`, `half.folk.f32`, `half.txt`, `half.out` (from `late.jsonl`, above).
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
