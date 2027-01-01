# Stockvish Zoroark: state

Updated: 2027-01-01 17:50 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet.
Bet 1 (model of people `p3`) is read: +0.256 points a choice, widened range +-0.120, below the +0.3 asked for, so it is dropped as a large lever. The small gain goes into a candidate (`habit=1`); bet 2 is the main work.
Two matches are running (started 17:46 UTC, expected end about 19:16), then a test against strong players only (`tools/strong.sh`, about 1 h 45 min). Next: read all three by their rules and design bet 2.
The owner is being told bet 1's result in the session's message at the end of the turn that wrote this update.

## Versions
No frozen version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| 1.6 with the model of people `p3` | candidate, not yet shown in play | `824785743` | 1.6's settings plus `:folk=data/p3.net:habit=1:rated=2300`; `data/p3.net` sha256 `3d8a0cf989cb4c1f86690251bdf017cadd2bb964c1e8da54bce9665812ea5360` (committed, `2f0fb3e02`) | `../PLAN.md`, "The deciding run read" |

The deciding run (17:44 UTC; `against`, 15,412 choices of 854 games, points a choice less 1.6's own): best `folk1` +0.256 +-0.096 (widened +-0.120); at 2200 and above +0.06 +-0.27; knowing the reply +2.36 +-0.12.
Held-out loss 1.1809 against the sharpened `h9` policy's 1.4200. Full tables in `../PLAN.md`.
The engine side is `folk=FILE:habit=H:rated=R` (`5db5af72a`; `src/folk.rs`, `folk_net.rs`, `player.rs`, `search.rs`, `world.rs`). `cargo test --release` passed (exit 0, as reported by the session, about 17:46 UTC).

## Running now
On this machine, all four cores: `tools/after1.sh /home/user/cache/zor` (detached), with the binary `/home/user/cache/zor/arena2` (`ARENA=`), crate as of `824785743`.
Started 17:46 UTC, 5,400 s each, expected end about 19:16. **No result yet.** Outputs in `/home/user/cache/zor/`, not pushed: `aft.folk.out`, `aft.long32.out`, `aft.long33.out`, `aft.long34.out`, `after1.out` (the tails of all four).
If cut off, start again from `zoroark/` after `cargo build --release`: `tools/after1.sh <OUTDIR>` (some 90 minutes).
Rules, set before the games (`../PLAN.md`, "After bet 1: two matches"):

1. **Does the candidate do harm?** (seed 31, one core) 1.6 with `folk=data/p3.net:habit=1:rated=2300` against 1.6, 800 lines each. 1.6 is no person, so only the model's cost can show.
   Whole range below 50%: not in this form (one more try with `habit=0.5`, new seed). Otherwise it stays in the candidate. A gain can only be shown against people.
2. **What is more search worth?** (seeds 32 to 34) 1.6 at 6,400 lines against 1.6 at 800. 64% (100 points) or more: search size is a large lever, put to the owner with its cost.
   Below 57% (50 points): it is not, and more cores are worth asking for only to train. Between: reported as it stands.

**Queued, detached:** `tools/strong.sh` (committed and pushed, `c8fe9f92b`, with the `ALL` switch in `src/bin/against.rs` and the rule in `../PLAN.md`). Started about 17:50 UTC; it waits for `after1.sh` to end (about 19:16), then runs about 1 h 45 min. **No result.**
Does `habit=1` help against players rated 2100 and above? `against` on lines 51,501 to 94,622 of `games.jsonl` (43,122 replays older than all `p3` learned from; `ALL=1`), 15 choices a game, seed 41, 5,400 s, 1.6 against `folk=1:habit=1` only, so no widening.
Rule: whole range above nothing: the candidate is worth showing on the ladder, if the owner agrees. Otherwise: no gain shown where it matters, and the model is not offered as strength.
Command, from `zoroark/`: `tools/strong.sh > /home/user/cache/zor/strong.out 2>&1` (`C=` sets the folder; it needs the binary `against2`, `games.jsonl` and `p3.pt` there). In `/home/user/cache/zor/`: output `strong.out`, data `late.jsonl`, `late.folk`, table `late.txt`.
Its path was tried on a small sample and works (as reported by the session; the sample's figures mean nothing).

## Next steps
1. When the matches end: read each by its rule, enter it in `PLAN.md`, tell the owner. Then the same for `strong.sh`'s run.
2. Design bet 2 (main work): a network taught by self-play from a player's own view, with a cheap first look and its rule written before it runs. Not from people's results (first look).
3. Possibly: a reasoned estimate for the owner on what more cores or a GPU would buy.
4. No independent `p3` run from Ditto: its session was told bet 1's result and that the run is not needed (`DECISIONS.md`).

Waits on the owner (nothing approved): ladder play and an account, anything that costs money, more machines, longer move times.

## Open questions and known faults
- The candidate's gain is not shown in play. `own.5` scored +0.14 +-0.08 in the same `against` run and still did not win its match in Ditto (49.2% +-2.1, told by Ditto's session, not checked here).
- The ceiling test is against Ditto itself, not people, and does not bound better long-term judgement (`PLAN.md`). Being told the reply for certain one time in four is not the same as being a quarter surer every time.
- Bet 2 is not yet written in detail. First look (`train/worth.py`): no from people's results (best -0.0023 +-0.0025 against a yardstick of 0.5522, then overfit). Too few games to tell whether a player's view holds more;
  testing it takes some 100,000 or more self-play games with views: days on 4 cores.

## Only on this machine
All in `/home/user/cache/zor/` unless said:
- `games.jsonl` (772 MB, 94,622 lines; download stopped about 17:45: bet 1, its only use, was dropped as a large lever, and this is plenty for what is left) and its cuts `g1`, `g1b`, `g2`, `g3`, `g3b`: replays with players' names, never push. Remake with `python3 zoroark/tools/fetch.py <file> 200000` from the repository root (some 11,000 games an hour; a later download starts from newer games, so not the same set). The same command goes on below the oldest game in the file.
- `a1.folk` (first 10,326 lines), `a2.folk` (lines 10,327 to 29,885), `a3.folk` (lines 29,886 to 51,500), about 2.9 GB of training data. Remake: `folk GAMES OUT.folk ../ditto/singles/data/seed/h9.bin 4` from `zoroark/`.
- `p1.pt`, `p2.pt`, `p3.pt`, `p2.net`, `w1.pt` (7 MB each). `p3.net` is in the repository as `zoroark/data/p3.net`; `p3.pt` (needed to train on from `p3`) is not. Remake, after the data: `train/folk.py p1.pt 3 a1.folk --seed-net ../ditto/singles/data/seed/h9.pt`;
  `train/folk.py p2.pt 2 a1.folk a2.folk --init p1.pt --lr 7e-4`; `train/folk.py p3.pt 2 a1.folk a2.folk a3.folk --init p2.pt --lr 7e-4` (some 70 minutes).
- `first.sh`, `second.sh`, `third.sh` (finished; `third.sh`'s steps: the `train/folk.py` line above, then `tools/against.sh g3.jsonl p3.pt ag3 22 1500 30 9000`, `g3` = first 51,500 lines of `games.jsonl`); `third.out`, `ag3.txt` (figures in `PLAN.md`).
- `ceil.*.out`: copied into `PLAN.md`; again with `tools/ceiling.sh <OUTDIR>` (about 50 minutes on 4 cores).
- `arena`, `arena2`, `folk`, `against`, `pool-40000.bin` (a cache, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (passed on 2027-01-01).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Dump a model for the engine: `train/folk.py ... --dump FILE`. Bet 2: `train/worth.py`.
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
