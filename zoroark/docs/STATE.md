# Stockvish Zoroark: state

Updated: 2027-01-02 14:57 UTC
Branch: `claude/stockvish-zoroark` · Folder: `zoroark/` · Session: "Stockvish Zoroark" (session_012Cc21VQz6tm5fittQETbH1)

## In short
A rebuilt player for Showdown's `gen9randombattle` (singles); the owner's goal is 2800 Elo. Begun 2027-01-01 from a copy of Ditto singles 1.6 (`ditto/singles/`); no Zoroark version yet.
Bet 1 (model of people `p3`) is dropped as a large lever. Ditto's session released it at half strength in Ditto 1.7; no gain in games is shown.
`deep` **failed** (09:32 UTC, Jan 2): choices made by played-out games scored 35.1% +-11.3 against 1.6. `room`'s +3.03 and +1.21 points a choice do not hold in games and **must not be quoted** as what better judgement would bring.
`why` (read 14:42 UTC) found **case 1, the guesses**: a changed choice gains with guessed sets and loses in the true game. A fault in rebuilding a game (Regenerator) was found and mended.
Now running: `why2`, the same question with 1.6's whole reading and the fault mended (ends about 19:00 UTC). Next: read it by its rule; then the owner is owed the overall recommendation on 2800.
Nothing is approved for Zoroark. The owner's last message known here is "keep cooking" (about 20:20 UTC, Jan 1), which approves nothing about the ladder, money or machines.

## Versions
No frozen version yet.

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Starting point: Ditto singles 1.6 | base to beat | `f8ff84fbc` (copy) | `mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800`; `zoroark/data/m67.bin` sha256 `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | `ditto/singles/PLAN.md` |
| 1.6 with the model of people `p3` | candidate, not offered: passed against strong players on single choices; loses games to 1.6 | `824785743` | 1.6's settings plus `:folk=data/p3.net:habit=1:rated=2300`; `data/p3.net` sha256 `3d8a0cf989cb4c1f86690251bdf017cadd2bb964c1e8da54bce9665812ea5360` (committed, `2f0fb3e02`) | `../PLAN.md`, "The deciding run read", "Both matches read", "Strong players read" |
| Ditto 1.7 (Ditto's version, not Zoroark's): 1.6 + `mates=1` + `p3` at `habit=0.5` | released by Ditto's session; on the ladder since 05:18 UTC Jan 2 by Ditto's `STATE.md` | `d309d69de` | spec in `ditto/docs/STATE.md` on Ditto's branch | no gain in games shown: 49.3% +-2.5 against 1.6 over 1,256 games (Ditto's figure) |

The deciding run (17:44 UTC; `against`, 15,412 choices of 854 games, points a choice less 1.6's own): best `folk1` +0.256 +-0.096 (widened +-0.120); at 2200 and above +0.06 +-0.27; knowing the reply +2.36 +-0.12.
Held-out loss 1.1809 against the sharpened `h9` policy's 1.4200. Full tables in `../PLAN.md`.
Against 1.6 (no person, so only its cost can show): 46.6% +-4.4 over 416 games, 227 against 144 ms a decision. 50% is just inside the range. Ditto's larger match below points the same way.
The engine side is `folk=FILE:habit=H:rated=R` (`5db5af72a`; `src/folk.rs`, `folk_net.rs`, `player.rs`, `search.rs`, `world.rs`). `cargo test --release` passed (exit 0, as reported by the session, about 17:46 UTC).

## Running now
- **Do choices by played-out games gain once the guessing is 1.6's whole and Regenerator is mended?** `why2` (`src/bin/why2.rs`, `train/why2.py`, `tools/why2.sh`; committed `6215a06b1`, pushed; binary `/home/user/cache/zor/why2`). The chooser reads the foe's turns (`read=0.3:again=1`). Three conditions, the quick player replying and playing on, 16 games each: a) guessed sets; r) the true sets in a game rebuilt as for a guess; b) the true game.
  - Command, from `zoroark/`: `tools/why2.sh > /home/user/cache/zor/why2.out 2>&1`, detached on this machine. Settings in the script: 14,400 s, 4 cores, seed 72, one choice in 16.
  - Started 14:57 UTC Jan 2, ends about 19:00 UTC. All four cores: run nothing heavy beside it. No helper sessions.
  - Outputs `why2.out` and `why2.txt` (`train/why2.py 16` sums it) in `/home/user/cache/zor/`, not pushed. **No result.**
  - Rule, set before the run (`../PLAN.md`, "Once more, with 1.6's whole guessing"), by the 95% ranges, first that fits: (1) b wholly above nothing: the gain is real now; `deep` is played again with both changes, against 1.6 with the same reading and mending, rule first. (2) else b less r wholly below nothing: rebuilding still misleads; look for the fault. (3) else r less a wholly below nothing: the guesses still mislead; put what a better guesser could bring beside its cost before building. (4) else: no cause to work on; choices by played-out games are given up and the owner gets the overall advice.
  - A one-minute trial was seen before the run, too small to say anything.
  - Before a second `deep`: `src/bin/deep.rs` does not yet let the players read turns (`read=`/`again=` have no effect there).
  - If cut off: `cargo build --release`, copy `target/release/why2` to `/home/user/cache/zor/why2`, run the command again (overwrites; a partial `why2.txt` is not read).

## Last reads
- **`why`** (14:42 UTC, Jan 2; `../PLAN.md`, "Why it lost"): 747 choices of 136 games, 300 made otherwise. Points a changed choice: as the chooser believed **+2.96** (1.44 to 4.55), the true game **-2.04** (-4.04 to -0.09), difference **-5.00** (-7.26 to -2.60). The quick foe's replies may take some as well (-2.01, -4.07 to +0.01). `why` was run without 1.6's reading of the foe's turns.
- **`calib`** (`src/bin/calib.rs`, `train/calib.py`; 516 games, 10,831 positions; a look, no rule): the guesses are nearly calibrated, a little too sure (said 56, true 53). `read=0.3:again=1`, left out of `room`, `deep` and `why`, makes them clearly sharper (loss, moves not shown 0.623 to 0.582; items 0.603 to 0.490).
- **Fault, mended** (`rested`, `src/world.rs`, `6215a06b1`): a foe's benched Regenerator Pokemon was rebuilt without its healed third. `cargo test --release` passed after it (as reported by the session). Ditto has the same fault; its session was told Jan 2; its effect in games is not measured.
- **`deep`** (09:32 UTC, Jan 2; `../PLAN.md`, "Played out"): **failed**, 35.1% +-11.3 over 74 games, other choice than 1.6's in 32.4% of 2,729, 22.1 s a choice. Part 2 not played.
- `room` (03:17 UTC) had said +3.03 points a choice (2.50 to 3.47): from inside the measurement's own world. Ditto's `roll` (40.4% +-3.3 over 676 games) fell into the same hole.
- Earlier, against bet 2 from a player's own view: `train/worth.py` said no from people's results.

## The candidate: what is and is not shown (`../PLAN.md`, "Strong players read", "Both matches read", "Ditto's match with the model")
- Against strong players (`tools/strong.sh`): 12,874 choices of 2,429 games `p3` never saw, both rated 2100 and above: `habit=1` **+0.176 +-0.090** points a choice over 1.6 (other choice in 27.7%); 2000-2200 bucket +0.191 +-0.139, 2200 and above +0.163 +-0.119. Knowing the reply: +2.17 +-0.10. It passed its rule, but it is a judgement of single choices by `h9`, not games won.
- Games against 1.6 (no person, so only the model's cost can show): 46.6% +-4.4 here. Ditto's session reported (22:56 UTC, Jan 1; not checked here) that Ditto 1.7 (`p3`, `habit=1`, `mates=1`) **failed** its match against 1.6 at 0.6 s a choice: 46.9% +-2.6 over 1,232 games, with `mates=1` alone 49.2% +-1.4. That first form of 1.7 was not released (the released 1.7 has `habit=0.5`). The cost against a player that is no person looks real.
- So the request to the owner for a ladder showing is **withdrawn** (`DECISIONS.md`). Nothing was approved.
- **`habit=0.5`** (half strength; now in Ditto 1.7). Ditto's session reports 49.3% +-2.5 against 1.6 over 1,256 games (not checked here): no gain against 1.6, a small cost not ruled out. Its last step, `tools/half.sh` (`410ff3ada`), **passed** (read 05:01 UTC, Jan 2; `../PLAN.md`, "Half strength"): 13,065 choices of 2,428 games, both rated 2100 and above, **+0.112 +-0.079** points a choice over 1.6 (2000-2200 +0.079 +-0.109; 2200 and above +0.141 +-0.114). Same games as the `habit=1` run, so not independent; single choices, not games won. Sent to Ditto's session, which released Ditto 1.7 with it (`d309d69de`).
- 1.6 at 6,400 lines against 800: 51.7% +-4.5 over 360 games, below the 57% mark: **more search is no large lever**, so no more cores or longer moves are asked for to play with.
- Ladder's top on Jan 1 (public list): first 2451, tenth 2361, 50th 2261. The goal of 2800 is some 350 above the best.

## Next steps
1. When `why2` ends (about 19:00 UTC): read by its rule and enter it in `PLAN.md`.
2. Then give the owner the overall recommendation on the goal of 2800, still owed to them (also tell them that played-out choices lost in games and what was found, if not yet done).
3. What else follows depends on the case (rule under "Running now"). Until `why2` is read, no measure of choices by played-out games is trusted, nor a network taught by them.

Waits on the owner: no question is open. Nothing is approved for Zoroark: releasing a version, ladder play and an account, anything that costs money, more machines or cores, longer move times.

## Open questions and known faults
- Remark from the session while building `room`, not followed up and not in `PLAN.md`: an HP difference a player cannot see (80 or 78 of 277) can swing a position from lost to even.
- The three seeds of the search-size match gave 62.1, 48.3 and 44.0%: further apart than chance should allow (about 1 in 250), cause unknown. The range 51.7% +-4.5 may be too narrow. Ditto's own measure on people's replies points the same way (eight times the lines: at most +0.04 points a choice, 10,956 choices).
- The candidate's gain is not shown in play. `own.5` scored +0.14 +-0.08 in the same `against` run and still did not win its match in Ditto (49.2% +-2.1, told by Ditto's session, not checked here).
- `room` against `deep`: `why` points at the guessed sets; whether the Regenerator fault and the missing reading explain it is what `why2` tests. What neither covers is mostly sleep turns, which nobody can know.
- `src/bin/deep.rs` ignores `read=`/`again=`.
- `deep` met the player whose games were played on, at more lines, and left out teams with Illusion; it says nothing directly about play against people.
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
- `deep.sh`'s outputs `deep.out`, `deep1.txt` (figures are in `PLAN.md`; again with `tools/deep.sh`, 4 hours on 4 cores a part).
- `why.sh`'s outputs `why.out`, `why.txt` (figures are in `PLAN.md`; again with `tools/why.sh`, 5 hours on 4 cores).
- `why2.sh`'s outputs `why2.out`, `why2.txt` (being made; see "Running now"; 4 hours on 4 cores to make again).
- `calib`'s output `calib.txt` (115 MB; figures are in `PLAN.md`; again with `calib SECONDS THREADS SEED PLAY READ...`, then `train/calib.py`; the arguments used are not recorded).
- `half.sh`'s outputs `half.folk`, `half.folk.f32`, `half.txt`, `half.out` (from `late.jsonl`, above; figures are in `PLAN.md`; again with `tools/half.sh > /home/user/cache/zor/half.out 2>&1` from `zoroark/`, needs `against2`, `late.jsonl`, `p3.pt`, the venv; some 100 minutes).
- `arena`, `arena2`, `folk`, `against`, `against2`, `room`, `deep`, `why`, `why2`, `calib`, `pool-40000.bin` (a cache, see `src/guess.rs`) and `zoroark/target`: builds, made again from the repository.
- `/home/user/venv`: Python with torch 2.16 (CPU) and numpy; install again with pip.

## How to work on it
- From `zoroark/`: `cargo build --release`; tests: `cargo test --release` (passed on 2027-01-01).
- Matches: `target/release/arena`, used as in `tools/ceiling.sh`. Training code: `train/`. People model: `tools/fetch.py`, `src/folk.rs`, `train/folk.py`, `tools/against.sh`; in the engine `src/folk_net.rs`, `src/bin/folk_check.rs`. Dump a model for the engine: `train/folk.py ... --dump FILE`. Bet 2: `train/worth.py`.
- `vendor/pikapro-view` is pikapro-view 0.3.0 (MIT) with one field made public (`vendor/pikapro-view/SOURCE.md`), needed by `room`, `deep`, `why` and `why2` (`src/played.rs`).
- Hardware here: 4 cores, 15 GB, no GPU.

## What to read
- [`../PLAN.md`](../PLAN.md): goal, the three bets with their rules, results.
- [`DECISIONS.md`](DECISIONS.md): what was decided and by whom.
- [`../../ditto/singles/PLAN.md`](../../ditto/singles/PLAN.md): what was already tried on the code this starts from (Ditto's branch may be newer).
