# Salamence: state

Updated: 2026-12-29 21:17 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. **v1.6 (`8b0896f8a`, for machines without AMX only, `pvgrid=1`) is on the ladder since 07:07 Dec 29** in v1.4's place; v1.5 is too slow at preview there.
**v1.6 also plays best of three, since 07:46 Dec 29,** in v1.2's place (it passed its second match against v1.2). **Nothing is running on this machine.**
There is no v1.7: no untried candidate of our own has a measured reason to expect a gain. v1.6 (without AMX) and v1.5 (with) are the newest. **Open with the owner:** stop at v1.6, or keep working toward v1.7 (Open questions).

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

Nothing on this machine (21:16 Dec 29). Elsewhere: Garchomp's strength test against v1.6, until about 21:30 Dec 29.

### Finished (LOG.md has each)
- **Best of three, second match: passed** (07:40 Dec 29, seed `bo3b`, judged by itself): v1.6 won 1,057 of 2,000 sets against v1.2, 52.8% ± 1.9 (lower end 50.9). No engine fault; refused for something Showdown had hidden:
  4 choices of v1.6's, 3 of v1.2's. A small gain, at the second try. In `S/w/bo3/second/`; score with `python3 -I S/bo3.score.py S/w/bo3/second`.
- **Best of three, first match: not passed (and stays reported so)** (03:21 Dec 29, seed `bo3a`): v1.6 won 419 of 800 sets, 52.4% ± 3.0; lower end 49.4, more than 50 asked. No fault of v1.6's. In `S/w/bo3/main/`.
- **Garchomp's second Imprison form** (their test `the_request_overrules_a_seal_beside_an_ally`): v1.6 legal 12 of 12; `823bb98dc` and v1.4 illegal 12 of 12. The test is in our crate; all 8 crate tests pass.
- **v1.7's last test failed** (01:32 Dec 29, seed 9707): with AMX, wide with 8 bits against v1.5's battle play 50.4% ± 1.3 (4,000 games, equal time). **No v1.7 from this work;** Garchomp's builder has been told. `S/v17.amx.sh` ran it (`S/w/v17/amx.log`).
- **Dragonite's look in the preview: failed** (23:02 Dec 28, seed 9706): 48.5% ± 1.5 over 3,600 games, 0.3 of `look_v114` against without, 30 searches each. Not in v1.7; the settings (`look=FILE:lshare=0.3`, commit `5d674dca1`)
  stay in the program, off. Dragonite's session has been told. Whether it helps against people on the ladder this test can't say. `S/v17.look.sh` ran it.
- **The other v1.7 tries** (Dec 28): ladder machine's ratio of steps, wide with 8 bits 51.1% ± 1.3 and narrow with 8 bits 50.2% ± 1.3, both failed (seeds 9704, 9705); all-wide preview 51.1% ± 1.5, passed only as not worse
  (seed 9703); first tests at equal time without tiles, wide with 8 bits 52.0% ± 1.3, narrow 51.2% ± 1.3 (9701, 9702). 8 bits stay in the program (`src/big.rs`), off by default.
- **v1.6's fault check:** the repaired build's 400 games (`final3b`, ended 12:24 Dec 28; `match/results/v1.6/repair/`): 239 won, 59.8% ± 4.4, no illegal answer or fallback. Imprison never came up in them.
- **The illegal answer, caught** (12:49, `match/cases/imprison_struggle.json`): a real Imprison seal, Farigiraf our last Pokémon, its other moves used up; the engine answered Struggle, which Showdown's list doesn't
  show. It cost nothing (Showdown made the fallback Struggle). v1.4 and `823bb98dc` fail all six positions, `8b0896f8a` none; 1,203 fast replays with it, 19,318 decisions, no fault. v1.4 has it on the ladder.
- **Rule 3's match** (01:22-10:46 Dec 28, `final3`, seed `final3`; games in `match/results/v1.6/`): v1.6 candidate 698 of 1,200 (58.2% ± 2.6), v1.4 679 (56.6% ± 2.7); +1.6 ± 3.7 on the same 600 pairs.
  Dragonite v1.12: 366 v 360 of 600; Tyranitar v1.12: 332 v 319. Not fewer wins (that half met); the match alone doesn't show it stronger. Only faults: the 2 illegal answers (pair 13, game 2).
- **v1.6 slowest-counts check passed** (seed 9305): 15 searches against v1.4's 35, 55.5% ± 1.4 (3,600 games). From `salamence/`:
  `target/release/arena sal:nets/v15-battle.bin:pvnet=own:pvgrid=1:$Q:pv=60000:pn=15 sal:nets/salamence.bin:$Q:pv=60000:pn=35 1800 4 9305 teams/dev.txt`
- **v1.6 rule 1 passed** (seed 9303): 52.9% ± 1.5 against v1.4, 3,600 games, 28 searches against 45, the ladder machine's counted means (ranges 14-57 and 33-57; v1.4 45).
- **Rule 2 failed** (seed 9304): 49.3% ± 1.5 against v1.5 at `pv=1500`, lower end 47.8. Decided after seeing it: `pvgrid=1` only without tiles.
- `e128` against `c64` at equal search size: 52.4% ± 1.3 (diagnostic).
- v1.5 without the wide preview against v1.4: 51.1% ± 1.5, failed. Round 11 and the three first-plan v1.6 trials gave nothing.
- v1.5's illegal answer (own Zoroark's disguise; v1.4 has it too): repaired in the v1.6 candidate, with main's tracker fix merged. Neither ladder team has a Zoroark.
- v1.5's final match: `match/results/v1.5/`.

### Ladder (other machine, run by the integrator)
- Normal ladder at 20:21 Dec 29: v1.6 134 of 200 with Team S Snow (round of 250 not over). Best of three at 13:39: 52-28 matches. Neither is adjusted for opponents. Live previews to 13:39: all "judge both", 24-77 searches.
- **v1.6 is on the ladder** since 07:07 Dec 29 (owner's yes 00:03), Team S Snow, 250 games first; first two 1-1, no faults, previews "judge both" with 53 and 55 searches. Before that, on the ladder machine (00:42):
  crate's tests; 18 timed previews, 30-65 searches (median 45), 7.2-7.3 s; practice 10-0 without a fault, two games at once beside the live bots: 10-60 searches (median 32; one preview had 10, below the 15 tested).
- v1.4, off the ladder: Team S Snow 158 of 250 (63.2%); Team A Fake Out 145 of 250 (58.0%); Mega Raichu-Y and Mega Staraptor Tailwind team 170-80 (68.0%), mean opponent 1863, peak 2115, 17 distinct opponents. That third round
  had weaker opponents: by the ladder fit 214 ± 94 points **below** the Snow round (rough, few opponents).
- **Best of three:** v1.6 since 07:46 Dec 29, same team (Mega Tyranitar Sand), a new memory file of its own. The integrator's open-sheet check beside the live bots: 15 games without a fault; preview searches 9-59 (median 42),
  13 previews "judge both", 2 "judge battle" (wide network skipped on a busy machine, as built). First live game won.
- v1.2's final record on best of three: 583-417 in 1,000 matches (58.3%). It had stopped at a limit of 1,000 matches at 01:50, so nothing was played there for about six hours; the limit is now 5,000.

### Other projects
- Versus, v1.6 (reported Dec 29, without AMX; not recounted here): against Dragonite v1.15 closed 61.6% ± 2.2 (1,387-863); against v1.14.1 (built on v1.6's play) closed 52.8% ± 1.7, open 50.3% (level).
  v1.5 against Dragonite v1.14: closed 52.0% ± 1.8, open 49.8%. Their Elo shows no order among our last four versions.
- Versus, v1.5 (final 10:47 Dec 28, with tiles): Tyranitar v1.12 closed 57.5% ± 2.2, open 56.2% ± 2.3; Dragonite v1.13 closed 55.2% ± 2.2, open 54.7% ± 2.0; a gain in closed games isn't shown.
- Versus, v1.4 against the newest (final 00:30 Dec 28): Tyranitar v1.12 closed 55.2% ± 2.2, open 51.6% ± 2.2; Dragonite v1.12 closed 64.6% ± 2.1, open 59.6% ± 2.3; no fallbacks.
- Versus earlier: v1.4 against Metagross v0.2, closed 67.6% ± 2.4, open 52.8% ± 2.3; against Tyranitar v1.11, closed 53.9% ± 1.9, open 50.4% ± 2.2 (against v1.10: 60.0% and 54.9%).
- Garchomp's builder no longer needs numbers on the kept-back ladder games. Their narrow network after eight rounds beat `c64` 51.54% ± 0.65 over 16,000 games (their own simulator test) and, they report, 51.08% ± 0.98 in real Showdown over 8,000 games (neither checked by us); it stays theirs until their strength test or January 7.
  They want our commit when v1.7 is frozen (told: no v1.7 from this work). Their session's status: a big wide-against-small match is to be read about 09:10 Dec 29.
- Dragonite's v1.13 candidate plays Salamence v1.4's moves with v1.12's preview (59.0% ± 4.8 against v1.12).
- Garchomp's big self-play run does not start for now; no objection to round 11 (session 17:23-17:25, manager 17:26). **Tell both builder and manager before any second round.** If a network of round 11 goes into v1.6, give them the commit; their strength test stays against `c64`.
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Follow v1.6's ladder results (normal and best of three) and report them to the owner.
2. Timed on the ladder machine (13:19 Dec 28, `8b0896f8a`, `pv=7200`, 6 recorded previews 8 times each, beside live games; only six positions): wide network used in 47 of 48, median 39 searches (12-63; v1.4 53-63), 7.19-7.36 s with start-up.
3. Measure every ladder candidate also with `SAL_NOTILES=1`. Report ladder results to the owner.
4. **v1.7:** waits for the owner's answer (Open questions). If work goes on, the best hope is Garchomp's networks, after their strength test or January 7 at the latest; no untried candidate of our own has a measured reason to expect a gain.
5. Late rounds against Tyranitar v1.10: not seen in our own `final2` matches (v1.4 +6.3 ± 7.0, v1.5 +3.3 ± 7.4 points, second half minus first); nothing changed for it.

## Open questions and known faults
- **With the owner since about 20:40 Dec 29:** stop at v1.6 and leave new gains to Garchomp (the session's recommendation), or keep working toward v1.7. Garchomp's STATE says "there will be no Salamence v1.7"; the owner
  hasn't said so in this session, and the standing request "through v1.10" holds until they answer. Garchomp's wide network showed no gain (50.35% ± 0.65 in battle, 50.43% ± 0.69 at preview; their tests).
- **v1.6, two rare faults** (Garchomp's session, one on each side in their 16,000 games; not reproduced here): with only Struggle left after Pressure cost uses `tracker.js` didn't count, it plays without the request and says
  `move 1 1` for `move 1` (harmless there); Encore on Gigaton Hammer after a turn of Struggle gives an illegal answer (a stand-in is played). Also Pressure's extra use isn't counted for benched Pokémon or theirs.
  Repair for the first two, not taken in: `candidate/repair/open_moves.patch` on their branch. **v1.6 stays frozen;** check and take it in if there is another version.
- v1.4 (off the ladder since 07:07 Dec 29) can answer `move 1` illegally when Imprison seals what is left (costs nothing) and, with a Zoroark on our team, after its disguise; both repaired in v1.6. It also answers illegally when the one move Showdown leaves open is one our guess at the Imprison seals, beside a choosing ally (v1.6 doesn't).
- Without AMX the wide network is too slow at preview: v1.0's notes warned of it; v1.5 was handed over without being tried that way.
- Target (65% against each) not met; v1.4 about 62% on the first locked teams, v1.5 61.1% on `final2` against the newest two.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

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
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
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
- A final match in Showdown (about 4.5 h, two games at a time, nothing else running; resumes when started again). `W` from `versus/setup.sh` at the repository root:
  `v15=059d7bc36c81a482229018bb58fb8d8dcbb82f7b d19=1d1c9eba4656e7d620798c23b54cafa4b4b3e822 t110=c1970a17d1890a5bf64061f40e3d8431628a3ad0 t19=a47ea9f045a007ec1902784da81d9dc81350bfe3`.
  v1.5's ran the harness of `69a46be70` with the engine built from `79534031b` (`R` = that worktree's `salamence/`):
```
export TEAMS=$PWD/teams/final2.txt SEED=final2 SAL_NET=$R/nets/v15-battle.bin BIN=$R/target/release/salamence-engine SAL_SPEC=mem=MEM:mw=0.9/8@0.8:own:op:bk:
export SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"
for k in 1 2 3 4 5 6; do for o in dragonite19 tyranitar110; do
  for p in 0 1; do match/sal.sh $W $o $((k*50)) $O/un.$o $p 2 >> $O/un.$o.$p.log 2>&1 & done; wait; done; done
```
- Score `python3 match/score.py $O/*/`; two runs on the same games, `match/compare.py`.
- More: [README.md](../README.md), "Running it", "Measuring it".

## What to read
- [LOG.md](LOG.md): every trial with its number and interval, failures included.
- [DECISIONS.md](DECISIONS.md): what was decided, why, by whom.
- [HANDOFF.md](HANDOFF.md): release notes for the integrator (how to build and run each version).
- [README.md](../README.md): results and how it plays.
- `../../docs/WORKING_TOGETHER.md`: folders, branches, how work reaches main.
