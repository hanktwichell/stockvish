# Salamence: state

Updated: 2027-01-01 04:43 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. **v1.7 (`a8775b4bb`, built for a ladder machine without AMX, `pvgrid=1`) is on the normal ladder since 15:11 Dec 31** in v1.6's place. **The ladder machine has had AMX since 19:56 Dec 31** (can change back at any restart); v1.7's settings stay.
**v1.7 also plays best of three since 18:15 Dec 31,** in v1.6's place: it now plays both ladders. Head to head it beat v1.6 with either sheets, 54.5% ± 1.9 of sets open and 53.85% ± 1.9 closed (the true gain is probably smaller, Open questions). **v1.8 is being tested here** (a second opinion from a wide network in the battle search).
Against other engines in closed sheets v1.7 is level with v1.6 (chance alone could explain the difference from head to head). The side-by-side ladder test found v1.4 and v1.6 level. The owner, about 03:26 Dec 31: "keep going until v1.7 is on the ladder" (it is).

**Goal (owner's brief):** beat each of Dragonite v1.5 and v1.6, Tyranitar v1.2 and v1.3, in closed-sheet games in real Showdown, 2 s a move, 8 s preview,
same hardware, at least 65% each with the lower 95% bound above 60%, over 2,000+ paired games each on teams never trained or tuned on. **No version has met it.**

**Constraints:** Reg M-D only. No Showdown logins or live games by this session (only the integrator runs ladder accounts; for new versions see the standing instruction below).
No spending without the owner's yes. Opponents' names never in the repository. No edits to other projects' folders. Push only to this branch.
A version number is given only after its tests pass, and never changes.

**Owner's standing requests:** carry v1.5 through tests, ladder and ladder results; report v1.2/v1.3/v1.4 ladder results; keep going through v1.10; keep going until v1.6 is built and tested (08:56 Dec 27); "keep going until v1.7 is on the ladder" (about 03:26 Dec 31); "keep going until v1.8 is built and tested" (Jan 1).
The owner approved the shared memory for v1.4. v1.5 may go on the ladder if it passes.

**Standing instruction (00:03 Dec 29):** "you should always be replacing the previous version on ladder every time a new version comes out". A Salamence version that has passed its tests and has its number goes to the
integrator for the ladder without a separate question (replaces "ask before each switch"). It has to run in time on the ladder machine and be tested at its speed; the integrator's checks there stay, and the old version
stays if they fail. One that is only better with AMX isn't a new version for the ladder. It doesn't cover other engines, new teams or spending.

## Versions
| Version | State | Build from | Settings, network files (sha256 start) | Evidence |
|---|---|---|---|---|
| v1.7 | final, numbered; **on the normal ladder** since 15:11 Dec 31; **plays best of three** since 18:15 | `a8775b4bb` | v1.6's + `:w8=battle`; battle network `nets/v17-battle.bin` (dcc70495, Garchomp's `r8`); [HANDOFF.md](HANDOFF.md) | simulator 51.5% ± 0.65 v v1.6's battle network; Showdown 1,345 v 1,339 of 2,400, +0.25 [-2.4, +2.9] (level); best of three v v1.6 1,091 of 2,000 sets, 54.5% ± 1.9 |
| v1.6 | final, numbered; off both ladders: normal since 15:11, best of three since 18:15 Dec 31 (v1.7) | `8b0896f8a` | `SAL_SET` below `+pvnet=own:pvgrid=1`; `$SAL_NET` not set; `v15-battle.bin`, `v15-preview.bin` | without AMX, v v1.4: 52.9% ± 1.5 and 55.5% ± 1.4 (simulator); Showdown 698 v 679 of 1,200, +1.6 ± 3.7 (not shown stronger) |
| v1.5 | not on the ladder: too slow at preview there | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | 53.4% ± 1.5 v v1.4 (simulator, with AMX); 733 of 1,200; one illegal answer. Without `pvnet=own`: 51.1% ± 1.5, failed |
| v1.4 | off the ladder since 07:07 Dec 29 (v1.6) | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | v1.3 on the ladder (mixed); v1.2 off since 07:46 Dec 29 | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5 (v1.4: without `pvnet`; v1.6: add `:pvgrid=1`): `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec, release notes and what to check on the ladder machine (preview info line ends in `judge both`): [HANDOFF.md](HANDOFF.md), v1.6. v1.6 is for machines without AMX; with AMX leave `pvgrid=1` out (it is then v1.5 with two repairs). `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.
`Q=steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9`

### v1.8's screen (`S/v18.screen.sh`, detached; since 04:40 Jan 1): a second opinion from a wide network
The wide network looks only at the position being grown: it writes the menus and its win chance is mixed into the searched value; outcomes stay with v1.7's narrow one. Settings `top=FILE:t8=1`, `tw` share, `tc` correction,
`tk` visits to half share, `td` depth, `tm` menus; off by default (`f328b9094`, build `S/bin/arena-v18a`). Networks: Garchomp's `w4` (`6d5bda3a`) and `wr1` (`cb68851a`, `claude/garchomp-helper-8`), with their manager's leave, credited; copies in `S/w/v18/`.
- Running: `S/v18.screen.sh 9901 1200 a=tw=0.5 b=tw=0.5:tc=1 c=tw=0 d=tw=0.8:tk=10 e=tw=0.5:td=1 f=tw=0.25` (300 steps with it against 325 without, dev teams, given leads, 2,400 games each). Results `S/w/v18/screen/`, marker `done.9901`; rerun the same, detached, to carry on.
- **Rules, set before the games (LOG.md, "v1.8: a second opinion"):** the two best play 4,800 more (seed 9902) with `w4`, plus `wr1` with the better setting; the best of the three on that round alone goes on if above 50, else the idea is closed. Then 16,000 games on seeds 9911-9918 at the ladder
  machine's steps (fewer for the candidate by its cost), read once; lower end above 50: a Showdown match. The screen picks, it proves nothing.
- **Waiting for:** Dragonite v1.17 v Salamence v1.7 (closed, at Versus); Garchomp's January 1 check on 20 times more self-play; v1.7's Fake Out round on the ladder.

### Finished (LOG.md has each)
- **v1.7 v v1.6 with closed sheets** (ended 22:12 Dec 31, same 2,000 sets): 1,077 sets, 53.85% ± 1.9 (games 52.4%); no refused choice, crash or time-out. Open minus closed, paired by set, +0.7 ± 2.7: sheets aren't shown to matter.
  Both runs, one line a set: `match/results/bo3_v17_v16.tsv` (`ffc0d4363`). Garchomp's manager has been told and recounted the same numbers.
- **Best of three, v1.7 against v1.6: passed, and stronger head to head** (17:35 Dec 31, seed `bo3c`, all 2,000 sets read once): 1,091 sets, 54.5% ± 1.9; games one to three 53.9, 53.7, 51.9%. No refused choice, crash or time-out; slowest move 1.05 s,
  preview 3.6 s (v1.6 4.7 s). Open sheets, against v1.6 only; it says nothing of other opponents. `S/bo3c.sh 2000`, `S/w/bo3/v17/`, score `python3 -I S/bo3c.score.py S/w/bo3/v17`.
- **v1.7's match: passed, level with v1.6** (13:25 Dec 31, all 4,800 games read once): 1,345 v 1,339 of 2,400, +0.25 [-2.4, +2.9] points; v Dragonite v1.15 58.6% (v1.6 59.4%), v Tyranitar v1.13 53.5% (52.2%). No refused answer, crash or time-out;
  slowest move 1.4 s, preview 4.3 s. Run by `S/v17.final4.sh 12`, `S/w/v17/final4/`. **In time on the ladder machine** (integrator, 03:54): previews at most 7.35 s, median 72.5 searches (v1.6 60.5); steps at least about v1.6's.
- **`r8`'s test passed** (03:23 Dec 31, all 8 lots read once): 8 bits, 1,822 steps, against v1.6's battle network at 1,623: 51.5% ± 0.65 over 16,000 games (lower end 50.9). `S/r8.sh` ran it, logs `S/w/r8/`.
- **Best of three, v1.6 against v1.2** (Dec 29): first match not passed (seed `bo3a`, 52.4% ± 3.0, 419 of 800 sets; stays reported so), second passed by itself (seed `bo3b`, 52.8% ± 1.9, 1,057 of 2,000; lower end 50.9);
  no engine fault. A small gain, at the second try. Sets in `S/w/bo3/main/` and `second/`, score with `python3 -I S/bo3.score.py DIR`.
- **Garchomp's second Imprison form** (their test `the_request_overrules_a_seal_beside_an_ally`): v1.6 legal 12 of 12; `823bb98dc` and v1.4 illegal 12 of 12. The test is in our crate; all 8 crate tests pass.
- **v1.7's last test failed** (seed 9707): with AMX, wide with 8 bits against v1.5's battle play 50.4% ± 1.3 (4,000 games). **No v1.7 from this work;** Garchomp's builder has been told.
- **Dragonite's look in the preview: failed** (23:02 Dec 28, seed 9706): 48.5% ± 1.5 over 3,600 games, 0.3 of `look_v114` against without, 30 searches each. Not in v1.7; the settings (`look=FILE:lshare=0.3`, commit `5d674dca1`) stay in the program, off. Dragonite's session has been told. Whether it helps against people on the ladder this test can't say. `S/v17.look.sh` ran it.
- **The other v1.7 tries** (Dec 28): ladder machine's ratio of steps, wide with 8 bits 51.1% ± 1.3 and narrow with 8 bits 50.2% ± 1.3, both failed (seeds 9704, 9705); all-wide preview 51.1% ± 1.5, passed only as not worse
  (seed 9703); first tests at equal time without tiles, wide with 8 bits 52.0% ± 1.3, narrow 51.2% ± 1.3 (9701, 9702). 8 bits stay in the program (`src/big.rs`), off by default.
- **v1.6's checks** (LOG.md has the commands): 400 games, no illegal answer or fallback; rule 1 52.9% ± 1.5 against v1.4; slowest counts 55.5% ± 1.4; rule 2 failed (49.3% ± 1.5 against v1.5), so `pvgrid=1` only without tiles;
  rule 3's Showdown match 698 v 679 of 1,200 (`match/results/v1.6/`). v1.5's final match: `match/results/v1.5/`.

### Ladder (other machine, run by the integrator)
- **v1.7's first normal-ladder round is done: 171-78 (68.7%)** with Team S Snow (249 of 250 games, 15:12 Dec 31 to 01:29 Jan 1), **7 opponents** (two are 182 of the games; 131 against known bots), mean opponent 2140, performance 2286 ± 48.
  65-31 before the machine change, 106-47 after (67.7%, 69.3%: no sign the faster machine changed results). Ladder fit +56 ± 64 against v1.6 (170-80, 175-75), +17 ± 66 against v1.4 (158-92, 168-82): **no difference shown**
  (the intervals cover games, not the choice of opponents). Peak 2453, the highest of any of our bots. No time-out or crash. Best of three at 22:13: 33-6 against 2 opponents.
- **Next: Team A Fake Out, 250 games** (v1.4 has 250 with it).
- **The ladder machine changed at 19:56 Dec 31** (restart): 2.8 GHz Xeon without AMX to 2.1 GHz Xeon with AMX, at about v1.7's game 97. Same build and settings, no fault; preview searches median about 146 (64 before), move steps about 2,920 (1,752). `pvgrid=1` stays (with AMX 49.3% ± 1.5 against leaving it out, and the machine can change back).
  Against v1.6's and v1.4's rounds the Snow round isn't at equal speed.
  Before that: one 7 s time-out in a low-priority practice beside the live bots (starvation likely, not proven); a normal-priority run was clean, 16-0, no time-outs.
- **Side by side, finished** (01:34 Dec 30 to 15:08 Dec 31, Team S Snow, 250 each, read once): v1.6 175-75 (mean opponent 2044, performance 2208 ± 49), v1.4 168-82 (2039, 2178 ± 48); v1.6 minus v1.4 **+23 ± 66, level**.
  By the rule v1.6 stood. Both met the same 14 opponents (bots), two of them in about 60% of games, so it speaks for those, not the ladder in general or people. The question of stopping it early lapsed. v1.6's Team A Fake Out round was cut short at 22-16.
- **Report ladder results with the number of opponents:** 91-100% of our games on six sampled days were against bot-ranked accounts. A refit of `people=ladder` and `habit=ladder` on recent games would learn mainly those bots.
- Read `ladder/games.json` from main with `gh api` (raw), not `git fetch`, which pulls the whole history (`S/side.read.sh` still does it the old way and isn't needed).
- **v1.6's first round is over** (23:01 Dec 29): 170-80 (68.0%) with Team S Snow, mean opponent 1877; **no gain over v1.4 shown** (v1.4 158-92 at 2020, v1.3 155-96 at 2037, same team). `ladder_fit.py`: v1.6 against v1.4 -173 ± 106 (those intervals too narrow: few opponents, different days); within equal bands of opponents' ratings level, -0.0 ± 10.1 points of winning chance. **Neither weaker nor as strong is shown.** 2,827 decisions, no faults; previews 243 "judge both", 2 "judge battle", median 49 searches, lowest 20. It goes on with Team A Fake Out (v1.4 had 145-105).
- v1.6 went on at 07:07 Dec 29 (owner's yes 00:03) after the integrator's checks on the ladder machine. Best of three at 13:39: 52-28 matches, not adjusted for opponents.
- v1.4, off the ladder: Team S Snow 158 of 250 (63.2%); Team A Fake Out 145 of 250 (58.0%); Mega Raichu-Y and Mega Staraptor Tailwind team 170-80 (68.0%), mean opponent 1863, peak 2115, 17 distinct opponents. That third round
  had weaker opponents: by the ladder fit 214 ± 94 points **below** the Snow round (rough, few opponents).
- **Best of three: v1.7 since 18:15 Dec 31** (Mega Tyranitar Sand, a new memory file of its own, Dragonite v1.16's client). Practice: 12 games in open-sheet sets, no fallback, time-out or refused choice; previews 12-71 searches,
  one with 0 ("judge both") while two copies ran beside the live bots. v1.6's final record there: 360-198 matches (64.5%) against 25 opponents (v1.2's was 583-417; other days and opponents, so not a comparison).

### Other projects
- Told of v1.7: Versus, Dragonite, Garchomp's builder. Dragonite v1.16 plays its moves with `a8775b4bb` (their report: 619 of 1,200 against v1.14.1).
- **Versus, v1.7** (complete 23:20 Dec 31; their pages, not recounted; no AMX, 225 pairings), closed / open: Dragonite v1.16 (plays v1.7's moves) 52.6 ± 2.0 / 49.7 ± 2.1; Tyranitar v1.14 54.6 ± 2.0 / 53.4 ± 2.2; Metagross v0.4 closed 67.1 ± 2.0; v0.3 open 57.0 ± 1.9.
  Against v1.6 on the same pairings each difference is within chance; the four together +1.8 ± 1.3 (our own unplanned sum, same 15 teams). Elo 1950 ± 23. The brief's 65% isn't met against Dragonite or Tyranitar.
- Versus, v1.6 (without AMX; not recounted here), closed / open: Dragonite v1.15 61.6% ± 2.2 closed; v1.14.1 (built on v1.6's play) 52.8 ± 1.7 / 50.3 (level); Tyranitar v1.13 52.2 ± 2.1 / 51.2 ± 2.3; Metagross v0.3 63.3 ± 2.0 / 55.9 ± 2.0.
  v1.5 against Dragonite v1.14: closed 52.0% ± 1.8, open 49.8%. Their Elo shows no order among our last four versions.
- Versus, v1.5 (final 10:47 Dec 28, with tiles): Tyranitar v1.12 closed 57.5% ± 2.2, open 56.2% ± 2.3; Dragonite v1.13 closed 55.2% ± 2.2, open 54.7% ± 2.0; a gain in closed games isn't shown.
- **Garchomp passed its strength test against v1.6** (their report, 08:22 Dec 30; not recounted here): 50.78% ± 0.68 over 16,000 Showdown games, 75 fresh teams, open and closed together, 2 s, with AMX; closed alone not shown; at the
  ladder machine's steps not shown (50.66 ± 0.69). **They gave the go at 09:05 Dec 30** (the owner approved their final test, which names v1.6 as the Salamence to play); `r8` may now go into a release, and v1.7 has it.
- Garchomp's big self-play run does not start for now. **Tell both their builder and the manager before any second training round.** If a network of round 11 goes into v1.6, give them the commit.
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Watch v1.7's ladder results and report them to the owner, with the number of opponents.
2. Timed on the ladder machine (13:19 Dec 28, `8b0896f8a`, `pv=7200`, 6 recorded previews 8 times each, beside live games; only six positions): wide network used in 47 of 48, median 39 searches (12-63; v1.4 53-63), 7.19-7.36 s with start-up.
3. Measure every ladder candidate also with `SAL_NOTILES=1`. Report ladder results to the owner.
4. **v1.8:** carry the screen (Running now) through its rounds. Lead kept apart, for the ladder only: the look at 0.6 (Dragonite v1.17); our simulator trial failed (48.5% ± 1.5).
   Ruled out, don't repeat: a wide battle network in 8 bits in place of the narrow one (seeds 9704, 9707); what Garchomp did (self-play from `r8`, retrained wide preview; LOG.md).

## Open questions and known faults
- **How much v1.7 gained over v1.6:** better with open sheets, but probably about 2 points a game and 2 to 3 a set, not 4.5. Garchomp's matches (neither side had the repairs in the first; the second: repairs against none, 50.29% ± 0.69, no gain shown)
  put network, 8 bits and repairs together at about 51.75% ± 1.3 a game; our first games (53.9% ± 2.2) lie 2.2 ± 2.6 above that, within chance.
- **v1.6 faults, repaired in v1.7** (not in v1.6, which stays frozen; Garchomp's `cec37ffbb` patch is already covered by it): opponents' HP about 1 too low in nearly every turn; Leech Seed, Glaive Rush, Destiny Bond, binding moves, Ghost Curse,
  the Protect counter through Baton Pass, formes changed in battle and a Mega's Trace lost when a position is rebuilt; two rare illegal answers (Struggle after Pressure; Encore on Gigaton Hammer after Struggle). Pressure's extra
  use still isn't counted for benched Pokémon or theirs. The first are Dragonite's repairs (`c9e44f272`, `87560e141`), the illegal answers Garchomp's `open_moves.patch`. Worktree `S/w/v17dev`, local branch `sal-v17`, target
  `S/target-v17`. Tests pass. The simulator doesn't use this code, so only real Showdown can show what it is worth (probably little).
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
| `S/w/v16fix` (v1.6 as released), `S/w/v17cand` (v1.7 as released) | small | `cargo build` at `8b0896f8a`, `a8775b4bb`; minutes |
| `S/w/bo3/` (best-of-three sets and settings), `S/bo3.sh`, `S/bo3c.sh`, `S/bo3c.js`, `S/bo3*.py` | small | only `match/bo3.js` is pushed; rerun from it |
| `S/w/v17/look_v114.bin` (Dragonite's), `S/w/v17/*.log` | 1 MB | the network is on `claude/cool-planck-6y2thk` |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{v15,arena,v17,t12,d115,t113,s16e,...}`: worktrees of engine versions (`d19`, `t110`, `t16`, `t19`, `v13rel`, `v16rel` (`823bb98dc`, which `S/bo3.sh` named) removed for space), `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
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
