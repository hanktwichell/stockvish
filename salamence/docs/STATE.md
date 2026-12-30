# Salamence: state

Updated: 2026-12-30 22:01 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. **v1.6 (`8b0896f8a`, for machines without AMX only, `pvgrid=1`) is on the ladder since 07:07 Dec 29** in v1.4's place; v1.5 is too slow at preview there.
**v1.6 also plays best of three, since 07:46 Dec 29,** in v1.2's place (it passed its second match against v1.2).
v1.6 (without AMX) and v1.5 (with) are the newest. v1.6's first ladder round showed no gain over v1.4 (neither weaker nor equal shown). **A v1.7 candidate (v1.6 with Garchomp's `r8` in battle) is being tested here.**
**A side-by-side ladder test of v1.4 and v1.6 has been running since 01:34 Dec 30** (owner). The owner said "keep cooking" (about 21:50 Dec 30): work on v1.7 goes on.

**Goal (owner's brief):** beat each of Dragonite v1.5 and v1.6, Tyranitar v1.2 and v1.3, in closed-sheet games in real Showdown, 2 s a move, 8 s preview,
same hardware, at least 65% each with the lower 95% bound above 60%, over 2,000+ paired games each on teams never trained or tuned on. **No version has met it.**

**Constraints:** Reg M-D only. No Showdown logins or live games by this session (only the integrator runs ladder accounts; for new versions see the standing instruction below).
No spending without the owner's yes. Opponents' names never in the repository. No edits to other projects' folders. Push only to this branch.
A version number is given only after its tests pass, and never changes.

**Owner's standing requests:** carry v1.5 through tests, ladder and ladder results; report v1.2/v1.3/v1.4 ladder results; keep going through v1.10; keep going until v1.6 is built and tested (08:56 Dec 27).
The owner approved the shared memory for v1.4. v1.5 may go on the ladder if it passes.

**Standing instruction (00:03 Dec 29):** "you should always be replacing the previous version on ladder every time a new version comes out". A Salamence version that has passed its tests and has its number goes to the
integrator for the ladder without a separate question (replaces "ask before each switch"). It has to run in time on the ladder machine and be tested at its speed; the integrator's checks there stay, and the old version
stays if they fail. One that is only better with AMX isn't a new version for the ladder. It doesn't cover other engines, new teams or spending.

## Versions
| Version | State | Build from | Settings, network files (sha256 start) | Evidence |
|---|---|---|---|---|
| v1.6 | final, numbered; **on the ladder** since 07:07 Dec 29; plays best of three too since 07:46 | `8b0896f8a` | `SAL_SET` below `+pvnet=own:pvgrid=1`; `$SAL_NET` not set; `v15-battle.bin`, `v15-preview.bin` | without AMX, v v1.4: 52.9% ± 1.5 and 55.5% ± 1.4 (simulator); Showdown 698 v 679 of 1,200, +1.6 ± 3.7 (not shown stronger) |
| v1.5 | not on the ladder: too slow at preview there | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | 53.4% ± 1.5 v v1.4 (simulator, with AMX); 733 of 1,200; one illegal answer. Without `pvnet=own`: 51.1% ± 1.5, failed |
| v1.4 | off the ladder since 07:07 Dec 29 (v1.6) | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | v1.3 on the ladder (mixed); v1.2 off since 07:46 Dec 29 | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5 (v1.4: without `pvnet`; v1.6: add `:pvgrid=1`): `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec, release notes and what to check on the ladder machine (preview info line ends in `judge both`): [HANDOFF.md](HANDOFF.md), v1.6. v1.6 is for machines without AMX; with AMX leave `pvgrid=1` out (it is then v1.5 with two repairs). `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.
`Q=steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9`

### On this machine: v1.7 candidate's first test (`S/r8.sh`, detached; since about 09:11 Dec 30, 5 of 8 lots done at 22:05, due about 03:30-06:00 Dec 31; **nothing heavy beside it**)
Candidate: v1.6 with `r8.bin` (`claude/garchomp-helper-1`, `96eb4f927`, sha256 dcc70495, checked; copy `S/w/r8/r8.bin`) and 8 bits in battle, preview as v1.6. Simulator at the ladder machine's steps for a 2 s move,
development teams, given leads (only the battle network differs): `r8` with 8 bits, 1,822 steps, against `c64` without, 1,623; 16,000 games in 8 lots, seeds 9801-9808. Build `S/bin/arena-v17a`.
- Logs `S/w/r8/lot*.log`, marker `S/w/r8/done`; rerun `S/r8.sh` to carry on (finished lots are kept). Not pushed. **Nobody reads a lot before all 8 are in.**
- **Rule, set before any counted game:** lower end above 50%: `r8` goes into the next build and on to fresh locked teams and a Showdown match with v1.6 on the same games. If not, no v1.7 for the ladder from `r8`.

### Next: v1.7's Showdown match (`S/v17.final4.sh 12`; rule and teams set 22:05 Dec 30, before any of its games)
Candidate: the repaired build `222b3263c`, with `r8` at 8 bits only if its test passes (lower end above 50%), else v1.6's network. Before it: crate's, position's and harness's tests, and a short faultless trial on development teams.
Candidate and v1.6, ladder settings, each v Dragonite v1.15 (`30ceec1c2`) and Tyranitar v1.13 (`b259b8a74`) with Versus's settings: 600 pairs each (2,400 games a version), same teams and seeds, locked `teams/final4.txt`
(210 teams, seed `final4`), real Showdown, closed, no tiles, `pn=35`, main's book at `66fb19504`, 1 s a move, 4 s preview, 50 pairs of each in turn. **Pass: at least as many wins as v1.6 and no fault of its own** (a refused answer the
request shows, crash, time-out). One look, at the end; report the difference with its interval ("at least as many" doesn't show it is stronger).
- The script wants the candidate worktree at `S/w/v17cand` and extra settings in `S/w/v17.set` (neither made yet); opponents in `S/w/{d115,t113,s16e}` are built by `S/v17.opp.sh` (running at 22:05; marker `S/w/v17.opp.ok`).

### On the ladder machine: v1.4 and v1.6 side by side, since 01:34 Dec 30 (owner: "yes, run v1.4 and v1.6 side by side")
Normal ladder, Team S Snow, 250 new games each, one account, a shuffled deck with one game of each per round, up to 5 at once, one shared memory file learning every half hour from all our bots' closed-sheet games, arm `side`.
Practice first: 10 games, no faults. A time-limited exception to always replacing the old version; v1.6's Fake Out round waits; best of three stays with v1.6.
- **Read once, at 250 each: `S/side.read.sh`** (prints only counts before that). It renames arm `side`'s versions to `salamence-1.4-side` and `-1.6-side` before `ladder_fit.py --cmp`, or earlier rounds would be added. Not pushed.
- **Rule, set before any game:** no early stop on the score. v1.6 below v1.4 with the whole 95% interval under 0: tell the owner and recommend v1.4 back; otherwise v1.6 stays. With 250 each only a fairly large difference can show.

### Finished (LOG.md has each)
- **Best of three, v1.6 against v1.2** (Dec 29): first match not passed (seed `bo3a`, 52.4% ± 3.0, 419 of 800 sets; stays reported so), second passed by itself (seed `bo3b`, 52.8% ± 1.9, 1,057 of 2,000; lower end 50.9);
  no engine fault. A small gain, at the second try. Sets in `S/w/bo3/main/` and `second/`, score with `python3 -I S/bo3.score.py DIR`.
- **Garchomp's second Imprison form** (their test `the_request_overrules_a_seal_beside_an_ally`): v1.6 legal 12 of 12; `823bb98dc` and v1.4 illegal 12 of 12. The test is in our crate; all 8 crate tests pass.
- **v1.7's last test failed** (seed 9707): with AMX, wide with 8 bits against v1.5's battle play 50.4% ± 1.3 (4,000 games). **No v1.7 from this work;** Garchomp's builder has been told.
- **Dragonite's look in the preview: failed** (23:02 Dec 28, seed 9706): 48.5% ± 1.5 over 3,600 games, 0.3 of `look_v114` against without, 30 searches each. Not in v1.7; the settings (`look=FILE:lshare=0.3`, commit `5d674dca1`) stay in the program, off. Dragonite's session has been told. Whether it helps against people on the ladder this test can't say. `S/v17.look.sh` ran it.
- **The other v1.7 tries** (Dec 28): ladder machine's ratio of steps, wide with 8 bits 51.1% ± 1.3 and narrow with 8 bits 50.2% ± 1.3, both failed (seeds 9704, 9705); all-wide preview 51.1% ± 1.5, passed only as not worse
  (seed 9703); first tests at equal time without tiles, wide with 8 bits 52.0% ± 1.3, narrow 51.2% ± 1.3 (9701, 9702). 8 bits stay in the program (`src/big.rs`), off by default.
- **v1.6's fault check** (400 games, `match/results/v1.6/repair/`): 239 won, no illegal answer or fallback. The illegal Struggle under a real Imprison seal was caught (`match/cases/imprison_struggle.json`): v1.4 and `823bb98dc` fail all six positions, `8b0896f8a` none.
- **Rule 3's match** (01:22-10:46 Dec 28, `final3`, seed `final3`; games in `match/results/v1.6/`): v1.6 candidate 698 of 1,200 (58.2% ± 2.6), v1.4 679 (56.6% ± 2.7); +1.6 ± 3.7 on the same 600 pairs.
  Dragonite v1.12: 366 v 360 of 600; Tyranitar v1.12: 332 v 319. Not fewer wins (that half met); the match alone doesn't show it stronger. Only faults: the 2 illegal answers (pair 13, game 2).
- **v1.6 slowest-counts check passed** (seed 9305): 15 searches against v1.4's 35, 55.5% ± 1.4 (3,600 games). From `salamence/`:
  `target/release/arena sal:nets/v15-battle.bin:pvnet=own:pvgrid=1:$Q:pv=60000:pn=15 sal:nets/salamence.bin:$Q:pv=60000:pn=35 1800 4 9305 teams/dev.txt`
- **v1.6 rule 1 passed** (seed 9303): 52.9% ± 1.5 against v1.4, 3,600 games, 28 searches against 45, the ladder machine's counted means (ranges 14-57 and 33-57; v1.4 45).
- **Rule 2 failed** (seed 9304): 49.3% ± 1.5 against v1.5 at `pv=1500`; decided after seeing it: `pvgrid=1` only without tiles.
- v1.5's final match: `match/results/v1.5/`.

### Ladder (other machine, run by the integrator)
- **v1.6's first round is over** (23:01 Dec 29): 170-80 (68.0%) with Team S Snow, mean opponent 1877; **no gain over v1.4 shown** (v1.4 158-92 at 2020, v1.3 155-96 at 2037, same team). `ladder_fit.py`: v1.6 against v1.4 -173 ± 106 (those intervals too narrow: few opponents, different days); within equal bands of opponents' ratings level, -0.0 ± 10.1 points of winning chance. **Neither weaker nor as strong is shown.** 2,827 decisions, no faults; previews 243 "judge both", 2 "judge battle", median 49 searches, lowest 20. It goes on with Team A Fake Out (v1.4 had 145-105).
- v1.6 went on at 07:07 Dec 29 (owner's yes 00:03) after the integrator's checks on the ladder machine. Best of three at 13:39: 52-28 matches, not adjusted for opponents.
- v1.4, off the ladder: Team S Snow 158 of 250 (63.2%); Team A Fake Out 145 of 250 (58.0%); Mega Raichu-Y and Mega Staraptor Tailwind team 170-80 (68.0%), mean opponent 1863, peak 2115, 17 distinct opponents. That third round
  had weaker opponents: by the ladder fit 214 ± 94 points **below** the Snow round (rough, few opponents).
- **Best of three:** v1.6 since 07:46 Dec 29, same team (Mega Tyranitar Sand), a new memory file of its own. The integrator's open-sheet check beside the live bots: 15 games without a fault; preview searches 9-59 (median 42),
  13 previews "judge both", 2 "judge battle" (wide network skipped on a busy machine, as built). First live game won. v1.2's final record there: 583-417 (58.3%).

### Other projects
- Versus, v1.6 (without AMX; not recounted here), closed / open: Dragonite v1.15 61.6% ± 2.2 closed; v1.14.1 (built on v1.6's play) 52.8 ± 1.7 / 50.3 (level); Tyranitar v1.13 52.2 ± 2.1 / 51.2 ± 2.3; Metagross v0.3 63.3 ± 2.0 / 55.9 ± 2.0.
  v1.5 against Dragonite v1.14: closed 52.0% ± 1.8, open 49.8%. Their Elo shows no order among our last four versions.
- Versus, v1.5 (final 10:47 Dec 28, with tiles): Tyranitar v1.12 closed 57.5% ± 2.2, open 56.2% ± 2.3; Dragonite v1.13 closed 55.2% ± 2.2, open 54.7% ± 2.0; a gain in closed games isn't shown.
- **Garchomp passed its strength test against v1.6** (their report, 08:22 Dec 30; not recounted here): 50.78% ± 0.68 over 16,000 Showdown games, 75 fresh teams, open and closed together, 2 s, with AMX; closed alone not shown; at the
  ladder machine's steps not shown (50.66 ± 0.69). **They gave the go at 09:05 Dec 30** (the owner approved their final test, which names v1.6 as the Salamence to play); `r8` may now go into a release. They want our commit when v1.7 is frozen (told: no v1.7 from this work).
- Garchomp's big self-play run does not start for now. **Tell both their builder and the manager before any second training round.** If a network of round 11 goes into v1.6, give them the commit.
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Read the side-by-side test by its rule when both have 250. Report ladder results to the owner.
2. Timed on the ladder machine (13:19 Dec 28, `8b0896f8a`, `pv=7200`, 6 recorded previews 8 times each, beside live games; only six positions): wide network used in 47 of 48, median 39 searches (12-63; v1.4 53-63), 7.19-7.36 s with start-up.
3. Measure every ladder candidate also with `SAL_NOTILES=1`. Report ladder results to the owner.
4. **v1.7:** read the `r8` test by its rule, set up the candidate, run the match (Running now), then the number if it passes.

## Open questions and known faults
- **v1.6 faults, repaired in the unnumbered build on the branch head** (not in v1.6, which stays frozen; Garchomp's `cec37ffbb` patch is already covered by it): opponents' HP about 1 too low in nearly every turn; Leech Seed, Glaive Rush, Destiny Bond, binding moves, Ghost Curse,
  the Protect counter through Baton Pass, formes changed in battle and a Mega's Trace lost when a position is rebuilt; two rare illegal answers (Struggle after Pressure; Encore on Gigaton Hammer after Struggle). Pressure's extra
  use still isn't counted for benched Pokémon or theirs. The first are Dragonite's repairs (`c9e44f272`, `87560e141`), the illegal answers Garchomp's `open_moves.patch`. Worktree `S/w/v17dev`, local branch `sal-v17`, target
  `S/target-v17`. Tests pass; **no games played with it, no number.** The simulator doesn't use this code, so only real Showdown can show what it is worth (probably little).
- v1.4 (off the ladder since 07:07 Dec 29) can answer `move 1` illegally when Imprison seals what is left (costs nothing) and, with a Zoroark on our team, after its disguise; both repaired in v1.6. It also answers illegally when the one move Showdown leaves open is one our guess at the Imprison seals, beside a choosing ally (v1.6 doesn't).
- Target (65% against each) not met; v1.4 about 62% on the first locked teams, v1.5 61.1% on `final2` against the newest two.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- `tools/heldout.py` saying "0 rejected" can mean the validator didn't start: rerun `engine/tools/validate_teams.js`.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s13..s24.rec(.val)`: self-play, 50,000 games a shard (s13-s18 by `b64`, s19-s24 by `c64`). s1-s12 (by r8 and `a64`) were **deleted** for room | about 16 GB | `bin/gen`, command below; about 20 min a shard on 4 cores |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on (`c64.pt` and `c128.pt` are pushed in `nets/round10/`, the others are not) | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/w/v16fix` (the clean v1.6 build) | small | `cargo build` at `8b0896f8a`, minutes |
| `S/w/bo3/` (best-of-three sets and settings), `S/bo3.sh`, `S/bo3.score.py` | small | only `match/bo3.js` is pushed; rerun from it |
| `S/w/v17/look_v114.bin` (Dragonite's), `S/w/v17/*.log` | 1 MB | the network is on `claude/cool-planck-6y2thk` |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{v15,arena,v17,t12,d115,t113,s16e,...}`: worktrees of engine versions (`d19`, `t110`, `t16`, `t19`, `v13rel` removed for space), `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh`, `v15.gen.sh`, `v16.r11.sh` (round 11, see DECISIONS D34) and `r11.loss.py` (held-out value loss on one shard) did round 11; `v16.d64/look/pv/pw.sh` were the failed trials (LOG.md, and this file's history); `v16.fix.sh` (the 400-game check, `v16.fixscore.py` counts it), `v16.slow.sh`, `v16.build.sh`, `v16.final3.sh` did rule 3 and its checks; `repro.sh`, `hunt.sh` were for the illusion fault; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

Pushed: the networks of round 10 (`nets/round10/`, with the weights of `c64` and `c128`), the self-play team pools without names (`train/pool/`, see its README) and `nets/human.bin` (commit `9bc6b134f`). The data for the ladder models and the live memory files are not in the repository (names).

## How to work on it
From `salamence/`. CPU only; 4 cores; AMX makes the network several times faster. Rust 1.97, Node 22.
- Build: `RUSTFLAGS="-C target-cpu=native" cargo build --release --bins` (about 3 min).
- Match of two networks at equal steps: `target/release/arena sal:A.bin:S sal:B.bin:S PAIRS 4 SEED teams/dev.txt same`, with `S=steps=48:mine=14:theirs=14:inner=5:floor=1`.
- Self-play, one shard `$k` by network `$NET` (seed 1500+k); first `gunzip -k train/pool/*.gz`:
  `target/release/gen $NET train/pool/train_all.txt sp/s$k.rec 50000 4 $((1500+k)) other=nets/human.bin other=nets/ladder.bin more=train/pool/own.txt:0.12 more=train/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8`
- Training: `cd train && python train.py tables.json OUT --data sp/s7.rec sp/s7.rec.val ... --init X.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 2500 --threads 4`
  (`c64`: from `b64.pt`, shards 7-18 (7-12 now deleted). `c128`: `--net big:128:3:4 --steps 16000` from `a128.pt`, same shards). Carry on an interrupted run with `--start STEP`, `--init` the last network and another `--seed`.
- v1.5 with another preview network `P` against v1.5, own previews (seed: the trials used 9501): `target/release/arena sal:nets/v15-battle.bin:pvnet=P:$O sal:nets/v15-battle.bin:pvnet=own:$O 1800 4 SEED teams/dev.txt`,
  with `O=steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pv=1500`.
- A final match in Showdown: `match/sal.sh` with `W` from `versus/setup.sh`; the current one is scripted in `S/v17.final4.sh` (Running now). Score `python3 match/score.py $O/*/`; compare two runs with `match/compare.py`.

## What to read
- [LOG.md](LOG.md): every trial with its number and interval, failures included. [README.md](../README.md): results and how it plays.
- [DECISIONS.md](DECISIONS.md): what was decided, why, by whom.
- [HANDOFF.md](HANDOFF.md): release notes for the integrator (how to build and run each version).
- `../../docs/WORKING_TOGETHER.md`: folders, branches, how work reaches main.
