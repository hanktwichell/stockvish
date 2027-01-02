# Stockvish Zoroark: state

Updated: 2027-01-02 05:02 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet.
Bet 1 (model of people `p3`) is dropped as a large lever. Its small gain is in a candidate (`habit=1`): it judges single choices better against strong players, but against 1.6 it wins less than half, here and in Ditto's larger match. It is not offered for the ladder.
`room` is read (03:17 UTC, Jan 2): a faultless judge of moves would gain +3.03 points a choice, so by its rule bet 2 is to be built on played-out choices. Before days of learning, a match (`deep`) tests whether that gain wins games.
`half` is read (05:01 UTC, Jan 2): `habit=0.5` passed on strong players by Ditto's rule; the figure went to Ditto's session, which decides on a Ditto 1.7 and the ladder with the owner.
Now running: `tools/deep.sh` (part 1 ends about 09:10 UTC, part 2 about 13:20 UTC). No result yet.
Next: read `deep` by its rule and tell the owner what follows. Nothing is waiting on an answer from the owner, and Zoroark has no ladder approval.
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
- **Does the gain of played-out choices win games?** `deep` (`src/bin/deep.rs`, shared code `src/played.rs`, `train/deep.py`, `tools/deep.sh`; committed `f1eb24a81`; binary `/home/user/cache/zor/deep`, built 03:19 UTC).
  - 1.6 at 800 lines, its first choice and up to two others it gave 2% of its lines each played out 16 times (by 60-line, 16-world players), chosen by a quarter of their result and three quarters of `room`'s fit of its own figures; against 1.6 at 800 lines. No clock, some 25 s of a core a choice: a test of the idea, not a version. Teams with Illusion left out.
  - Command, from `zoroark/`: `tools/deep.sh`, detached on this machine (output to `/home/user/cache/zor/deep.out`). It waited for `half.sh`; part 1 started about 05:01 UTC: 4 hours, seed 61, 4 cores, ends about 09:10 UTC. A match uses all cores: run nothing heavy beside it. Part 2: 4 hours, seed 62, only if part 1 is not below 50%, ends about 13:20 UTC. Some 200 games in all. **No result.**
  - Outputs `deep.out`, `deep1.txt`, `deep2.txt` in `/home/user/cache/zor/`, not pushed.
  - Rule, set before the games (`../PLAN.md`, "Played out"), on the two parts read together, no games added: whole 95% range above 50%: the gain is real in games, bet 2 learns from such choices and the owner is told the cost in machine time (rough: 100,000 choices are some 8 days on these four cores). Anything else: played-out choices are not shown to win, nothing is learnt from them on this alone, and the owner is told so.
  - If cut off: no resume. Build `deep`, copy it to `/home/user/cache/zor/deep`, then `tools/deep.sh > /home/user/cache/zor/deep.out 2>&1` (overwrites `deep1.txt`, `deep2.txt`).

## The candidate: what is and is not shown (`../PLAN.md`, "Strong players read", "Both matches read", "Ditto's match with the model")
- Against strong players (`tools/strong.sh`): 12,874 choices of 2,429 games `p3` never saw, both rated 2100 and above: `habit=1` **+0.176 +-0.090** points a choice over 1.6 (other choice in 27.7%); 2000-2200 bucket +0.191 +-0.139, 2200 and above +0.163 +-0.119. Knowing the reply: +2.17 +-0.10. It passed its rule, but it is a judgement of single choices by `h9`, not games won.
- Games against 1.6 (no person, so only the model's cost can show): 46.6% +-4.4 here. Ditto's session reported (22:56 UTC, Jan 1; not checked here) that Ditto 1.7 (`p3`, `habit=1`, `mates=1`) **failed** its match against 1.6 at 0.6 s a choice: 46.9% +-2.6 over 1,232 games, with `mates=1` alone 49.2% +-1.4. Not released, not going to the ladder. The cost against a player that is no person looks real.
- So the request to the owner for a ladder showing is **withdrawn** (`DECISIONS.md`). Nothing was approved.
- **`habit=0.5`** (half strength). Ditto's session reports 49.3% +-2.5 against 1.6 over 1,256 games (not checked here): no gain against 1.6, a small cost not ruled out. Its last step, `tools/half.sh` (`410ff3ada`), **passed** (read 05:01 UTC, Jan 2; `../PLAN.md`, "Half strength"): 13,065 choices of 2,428 games, both rated 2100 and above, **+0.112 +-0.079** points a choice over 1.6 (2000-2200 +0.079 +-0.109; 2200 and above +0.141 +-0.114). Same games as the `habit=1` run, so not independent; single choices, not games won. Sent to Ditto's session, which decides on a Ditto 1.7 and the ladder with the owner. Ditto also said it would make its local server run again at `habit=0.5` before any release.
- 1.6 at 6,400 lines against 800: 51.7% +-4.5 over 360 games, below the 57% mark: **more search is no large lever**, so no more cores or longer moves are asked for to play with.
- Ladder's top on Jan 1 (public list): first 2451, tenth 2361, 50th 2261. The goal of 2800 is some 350 above the best.

## Bet 2: to be built on played-out choices, if they win games
- `room` read at 03:17 UTC, Jan 2 (`../PLAN.md`, "Before bet 2"; its check had passed): 1,629 choices of 500 games, 2,299 other choices played out 32 times each, none broke off. A player with the same choices and no error would gain **+3.03 points a choice (2.50 to 3.47)**: above 2.3, so by the rule bet 2 is built and learns from such played-out choices.
- With no model, 16 games a move choosing and the other 16 judging: +1.21 (0.78 to 1.68), by a program figure that gives those games a quarter of the weight.
- The trap: Ditto's `deeds` (moves played out by the bare policy) also promised +0.31 a choice, and the player made from it, `roll`, lost: 40.4% +-3.3 over 676 games (`../../ditto/singles/PLAN.md`). Hence `deep` above before any learning.
- Earlier, against bet 2 as first written (a network from a player's own view): from people's results it was a no (`train/worth.py`), and Ditto found hidden sets are not the main error of the judgement. `DECISIONS.md`.

## Next steps
1. When `deep` ends (part 1 about 09:10 UTC, part 2 about 13:20 UTC): read by its rule, enter it in `PLAN.md`, tell the owner what follows (cost of learning, or that nothing is learnt from these choices on this alone).
2. `habit=0.5` is with Ditto's session; nothing more is asked of Zoroark now. No independent `p3` run from Ditto is needed (`DECISIONS.md`).

Waits on the owner: no question is open. Nothing is approved for Zoroark: releasing a version, ladder play and an account, anything that costs money, more machines, longer move times.

## Open questions and known faults
- Remark from the session while building `room`, not followed up and not in `PLAN.md`: an HP difference a player cannot see (80 or 78 of 277) can swing a position from lost to even.
- The three seeds of the search-size match gave 62.1, 48.3 and 44.0%: further apart than chance should allow (about 1 in 250), cause unknown. The range 51.7% +-4.5 may be too narrow. Ditto's own measure on people's replies points the same way (eight times the lines: at most +0.04 points a choice, 10,956 choices).
- The candidate's gain is not shown in play. `own.5` scored +0.14 +-0.08 in the same `against` run and still did not win its match in Ditto (49.2% +-2.1, told by Ditto's session, not checked here).
- `deep` meets the player whose games were played on, at more lines; people are a further test. A passed match would not show a gain against people.
- `room` tried no choice the engine gave under 2%, and its games are played on by a quick player, so what only a strong player can use is missed.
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
- `room`'s outputs `room.out`, `room.txt`, `room.check.out`, `room.check.txt`: figures are in `PLAN.md`; again with `tools/room.sh` (some 6 hours 40 minutes on 4 cores).
- `deep.sh`'s outputs `deep.out`, `deep1.txt`, `deep2.txt` (being made; see "Running now").
- `half.sh`'s outputs `half.folk`, `half.folk.f32`, `half.txt`, `half.out` (from `late.jsonl`, above; figures are in `PLAN.md`; again with `tools/half.sh > /home/user/cache/zor/half.out 2>&1` from `zoroark/`, needs `against2`, `late.jsonl`, `p3.pt`, the venv; some 100 minutes).
- `arena`, `arena2`, `folk`, `against`, `against2`, `room`, `deep`, `pool-40000.bin` (a cache, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (passed on 2027-01-01).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Dump a model for the engine: `train/folk.py ... --dump FILE`. Bet 2: `train/worth.py`.
- `vendor/pikapro-view` is pikapro-view 0.3.0 (MIT) with one field made public (`vendor/pikapro-view/SOURCE.md`), needed by `room` and `deep` (`src/played.rs`).
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
