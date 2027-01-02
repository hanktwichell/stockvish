# Salamence: state

Updated: 2027-01-02 18:27 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. **v1.8 (`1a6589c98`) is on the normal ladder since 15:00 Jan 2** in v1.7's place (the owner's "keep going until v1.8 is on the ladder" is met). **The ladder machine has had AMX since 19:56 Dec 31** (can change back at any restart).
**v1.7 also plays best of three since 18:15 Dec 31,** in v1.6's place. Head to head it beat v1.6 with either sheets, 54.5% ± 1.9 of sets open and 53.85% ± 1.9 closed (the true gain is probably smaller, Open questions). **v1.8 is `1a6589c98`, numbered Jan 2** (v1.7 with a second opinion from a wide network). For best of three v1.8 passed its rule against v1.7 but level (50.6% ± 1.8, no gain shown); the integrator is asked to switch (not confirmed). **v1.9's first screen is running here.**
Against other engines in closed sheets v1.7 is level with v1.6 (chance alone could explain the difference from head to head). The side-by-side ladder test found v1.4 and v1.6 level. The owner, about 03:26 Dec 31: "keep going until v1.7 is on the ladder" (it is).

**Goal (owner's brief):** beat each of Dragonite v1.5 and v1.6, Tyranitar v1.2 and v1.3, in closed-sheet games in real Showdown, 2 s a move, 8 s preview,
same hardware, at least 65% each with the lower 95% bound above 60%, over 2,000+ paired games each on teams never trained or tuned on. **No version has met it.**

**Constraints:** Reg M-D only. No Showdown logins or live games by this session (only the integrator runs ladder accounts; for new versions see the standing instruction below).
No spending without the owner's yes. Opponents' names never in the repository. No edits to other projects' folders. Push only to this branch.
A version number is given only after its tests pass, and never changes.

**Owner's standing requests:** carry v1.5 through tests, ladder and ladder results; report v1.2/v1.3/v1.4 ladder results; keep going through v1.10; keep going until v1.6 is built and tested (08:56 Dec 27); "keep going until v1.7 is on the ladder" (about 03:26 Dec 31); "keep going until v1.8 is built and tested" (Jan 1); "keep going until v1.8 is on the ladder" (about 08:05 Jan 1).
The owner approved the shared memory for v1.4. v1.5 may go on the ladder if it passes.

**Standing instruction (00:03 Dec 29):** "you should always be replacing the previous version on ladder every time a new version comes out". A Salamence version that has passed its tests and has its number goes to the
integrator for the ladder without a separate question (replaces "ask before each switch"). It has to run in time on the ladder machine and be tested at its speed; the integrator's checks there stay, and the old version
stays if they fail. One that is only better with AMX isn't a new version for the ladder. It doesn't cover other engines, new teams or spending.

## Versions
| Version | State | Build from | Settings, network files (sha256 start) | Evidence |
|---|---|---|---|---|
| v1.8 | final, numbered; **on the normal ladder** since 15:00 Jan 2; best of three: passed level (50.6% ± 1.8), switch asked | `1a6589c98` | v1.7's + `top=wide:t8=1:tw=0.25`; `nets/v18-wide.bin` (Garchomp's `wr1`, `cb68851a`); repair `59f7311d1`; [HANDOFF.md](HANDOFF.md) | 52.0% ± 0.7 v v1.7's search (simulator); Showdown 1,286 v 1,227 of 2,400, +2.46 [-0.00, +4.92] |
| v1.7 | final, numbered; off the normal ladder since 15:00 Jan 2 (v1.8); **plays best of three** since 18:15 Dec 31 | `a8775b4bb` | v1.6's + `:w8=battle`; battle network `nets/v17-battle.bin` (dcc70495, Garchomp's `r8`); [HANDOFF.md](HANDOFF.md) | simulator 51.5% ± 0.65 v v1.6's battle network; Showdown 1,345 v 1,339 of 2,400, +0.25 [-2.4, +2.9] (level); best of three v v1.6 1,091 of 2,000 sets, 54.5% ± 1.9 |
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

### v1.9's screen (`S/v19.screen.sh 10001 1200 a=sib=0.5 b=sib=1 c=sib=1:sk=6 d=sib=0.5:sk=0.5`, detached; started by 18:27 Jan 2, about 3 hours)
The idea: the network's error seen in the grown outcomes of a position corrects the ones not grown; costs no network time. Settings `sib` (share, 0 off), `sk` (weight of "no error", 2) in `src/search.rs`, off by default (off plays as v1.8).
v1.8's search with it against without, 300 steps each, dev teams, given leads, 2,400 games each. Program `S/bin/arena-v19a`; logs and `.ok` marks in `S/w/v19/screen/`, done mark `done.10001`; rerun to carry on.
- **Rules, set before the games (LOG.md, "v1.9"):** the two best play 4,800 more (seed 10002, 2400 pairs; ties to the earlier letter); the better of that round alone goes on if above 50, else the idea is closed. Then 16,000 games on new seeds at equal time (1,667 steps without), lower end above 50, then a Showdown match on fresh teams. The screen proves nothing.
- **Waiting for:** the integrator on best of three and on the ladder round (below); v1.8's ladder rounds; Versus's matches of v1.8, closed (about 23:15 Jan 2); Garchomp's word on `final5` (about 02:00 UTC Jan 3): until then `teams/final5.txt`
  and `results/v18-final5` (on our branch) **stay off main** (v1.8 was merged without them, `a1ada2bc33`).

### Finished (LOG.md has each)
- **Best of three, v1.8 v v1.7: passed by the rule, level** (18:20 Jan 2, seed `bo3e`, one look): 1,013 of 2,000 sets, 50.6% ± 1.8; games one to three 51.6, 52.1, 47.1. No fault; slowest move 1.20 s, preview 4.3 s. No gain shown (v1.7 had 54.5% over v1.6). `S/bo3e.sh`, `S/w/bo3/v18/`, `S/bo3e.score.py`.
- **v1.8's match: passed** (14:05 Jan 2, all 4,800 games read once): 1,286 v 1,227 wins of 2,400 each, +2.46 [-0.00, +4.92]; v Dragonite v1.17 649-551 (v1.7 602-598), v Tyranitar v1.14 637-563 (625-575). No fault. Slowest move 1.35 s, preview 4.3 s.
  Part of the difference may be the replacement repair. `S/v18.final5.sh 12`; every game: `results/v18-final5/`. **In time on the ladder machine** (integrator): moves at most 2.03 s, previews 7.21 s, at least 184 searches.
- **The second opinion passed its deciding test** (04:33 Jan 2, one look): 52.0% ± 0.7 over 16,000 games, `top=wr1:t8=1:tw=0.25` at 1,667 steps v v1.7's search at 1,822; time a turn equal. The wide network looks only at the position being grown (menus and win chance).
  `wr1` is `nets/v18-wide.bin`, used with Garchomp's leave, credited. `S/v18.test.sh wr1 tw=0.25 1667 1822`, lots in `S/w/v18/test/`; screen and second round in `S/w/v18/screen/`.
- **v1.7 v v1.6, best of three** (Dec 31): open 1,091 of 2,000 sets, 54.5% ± 1.9; closed 1,077, 53.85% ± 1.9; open minus closed +0.7 ± 2.7; no fault. Every set: `match/results/bo3_v17_v16.tsv`.
- **v1.7's match: passed, level with v1.6** (Dec 31): 1,345 v 1,339 of 2,400, +0.25 [-2.4, +2.9]; no fault; in time on the ladder machine.
- **`r8`'s test passed** (03:23 Dec 31, all 8 lots read once): 8 bits, 1,822 steps, against v1.6's battle network at 1,623: 51.5% ± 0.65 over 16,000 games (lower end 50.9). `S/r8.sh` ran it, logs `S/w/r8/`.
- **Best of three, v1.6 against v1.2** (Dec 29): first match not passed (seed `bo3a`, 52.4% ± 3.0, 419 of 800 sets; stays reported so), second passed by itself (seed `bo3b`, 52.8% ± 1.9, 1,057 of 2,000; lower end 50.9);
  no engine fault. A small gain, at the second try. Sets in `S/w/bo3/main/` and `second/`, score with `python3 -I S/bo3.score.py DIR`.
- **Dragonite's look in the preview: failed** (23:02 Dec 28, seed 9706): 48.5% ± 1.5 over 3,600 games, 0.3 of `look_v114` against without, 30 searches each. Not in v1.7; the settings (`look=FILE:lshare=0.3`, commit `5d674dca1`) stay in the program, off. Dragonite's session has been told. Whether it helps against people on the ladder this test can't say. `S/v17.look.sh` ran it.
- **The 8-bit and wide-network tries for v1.7** (Dec 28-29) all failed or showed only no harm (seeds 9701-9707; LOG.md). 8 bits stay in the program (`src/big.rs`).
- **v1.6's checks** (LOG.md has the commands): 400 games, no illegal answer or fallback; rule 1 52.9% ± 1.5 against v1.4; slowest counts 55.5% ± 1.4; rule 2 failed (49.3% ± 1.5 against v1.5), so `pvgrid=1` only without tiles;
  rule 3's Showdown match 698 v 679 of 1,200 (`match/results/v1.6/`). v1.5's final match: `match/results/v1.5/`.

### Ladder (other machine, run by the integrator)
- **v1.8 on the normal ladder since 15:00 Jan 2:** Team S Snow (250), then Team A Fake Out, then team-08 (Mega Raichu-Y and Mega Staraptor). 16 practice games before it, 15-1, no fault, `judge both` in every preview.
  **Open:** main's `ladder/games.json` shows 24 games, 16 won, the last at 15:51; the integrator is asked whether the round is paused.
- **v1.7 on the normal ladder, finished: 512-241 (68.0%)** in three rounds. First, Team S Snow: 172-78, 7 opponents (two are most of the games), performance about 2286; 67.7% before the machine change, 69.3% after; fit +56 ± 64 v v1.6, +17 ± 66 v v1.4, no difference shown. Peak 2453 in it.
- **v1.7's second round: 162-90 (64.3%)** with Team A Fake Out (13:18 Jan 1), 10 opponents (two in two thirds of games), performance 2186 ± 47; v1.4 had 146-105 with it. Fit +112 ± 100 over v1.4 (games only, different days and speeds, so wider). No faults.
  **Third round** (team-08): **178-73** (70.9%), 9 opponents (one is 147 of the 251 games), mean opponent 2104, performance 2270 ± 49, peak 2448. Metagross v0.3 with the same team 136-114; fit +211 ± 101 over it (games, not the few opponents). Logged; report to the owner if not done.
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
- **Best of three: v1.8 is to take v1.7's place** (asked about 18:25 Jan 2, not confirmed; v1.7 stays if the integrator's checks fail).
- **Best of three: v1.7 since 18:15 Dec 31** (Mega Tyranitar Sand, a new memory file of its own, Dragonite v1.16's client). Practice: 12 games in open-sheet sets, no fallback, time-out or refused choice; previews 12-71 searches,
  one with 0 ("judge both") while two copies ran beside the live bots. v1.6's final record there: 360-198 matches (64.5%) against 25 opponents (v1.2's was 583-417; other days and opponents, so not a comparison).

### Other projects
- Told of v1.7: Versus, Dragonite, Garchomp's builder. Dragonite v1.16 plays its moves with `a8775b4bb` (their report: 619 of 1,200 against v1.14.1).
- **Versus, v1.7** (complete 23:20 Dec 31; their pages, not recounted; no AMX, 225 pairings), closed / open: Dragonite v1.16 (plays v1.7's moves) 52.6 ± 2.0 / 49.7 ± 2.1; Tyranitar v1.14 54.6 ± 2.0 / 53.4 ± 2.2; Metagross v0.4 closed 67.1 ± 2.0; v0.3 open 57.0 ± 1.9.
  Against v1.6 on the same pairings each difference is within chance; the four together +1.8 ± 1.3 (our own unplanned sum, same 15 teams). Elo 1950 ± 23. The brief's 65% isn't met against Dragonite or Tyranitar.
- Versus (Jan 1-2, not recounted), closed: v1.7 beats Dragonite v1.17 54.8% ± 1.8 (v1.16: 52.6); Metagross v0.5 64.7 ± 2.0, v0.5.1 61.5 ± 1.9, v0.6 60.5 ± 2.3.
- Versus, v1.6 (without AMX; not recounted here), closed / open: Dragonite v1.15 61.6% ± 2.2 closed; v1.14.1 (built on v1.6's play) 52.8 ± 1.7 / 50.3 (level); Tyranitar v1.13 52.2 ± 2.1 / 51.2 ± 2.3; Metagross v0.3 63.3 ± 2.0 / 55.9 ± 2.0.
  v1.5 against Dragonite v1.14: closed 52.0% ± 1.8, open 49.8%. Their Elo shows no order among our last four versions.
- **Garchomp passed its strength test against v1.6** (their report, 08:22 Dec 30; not recounted here): 50.78% ± 0.68 over 16,000 Showdown games, 75 fresh teams, open and closed together, 2 s, with AMX; closed alone not shown; at the
  ladder machine's steps not shown (50.66 ± 0.69). **They gave the go at 09:05 Dec 30** (the owner approved their final test, which names v1.6 as the Salamence to play); `r8` may now go into a release, and v1.7 has it.
- Garchomp's big self-play run does not start for now. **Tell both their builder and the manager before any second training round.** If a network of round 11 goes into v1.6, give them the commit.
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Report v1.7's ladder totals and v1.8's rounds to the owner, with the number of opponents.
2. Measure every ladder candidate also with `SAL_NOTILES=1` (the ladder machine's CPU changes).
3. **v1.9:** carry the screen (Running now) through by its rules; if v1.9 happens it also takes Garchomp's harness repair for Imprison. Ruled out, don't repeat: a wide battle network in 8 bits in place of the narrow one (seeds 9704, 9707); what Garchomp did (self-play from `r8`, retrained wide preview; LOG.md).

## Open questions and known faults
- **How much v1.7 gained over v1.6:** better with open sheets, but probably about 2 points a game and 2 to 3 a set, not 4.5. Garchomp's matches (neither side had the repairs in the first; the second: repairs against none, 50.29% ± 0.69, no gain shown) put network, 8 bits and repairs together at about 51.75% ± 1.3 a game; our first games (53.9% ± 2.2) lie 2.2 ± 2.6 above that, within chance.
- **v1.6 faults, repaired in v1.7** (not in v1.6, which stays frozen; Garchomp's `cec37ffbb` patch is already covered by it): opponents' HP about 1 too low in nearly every turn; Leech Seed, Glaive Rush, Destiny Bond, binding moves, Ghost Curse,
  the Protect counter through Baton Pass, formes changed in battle and a Mega's Trace lost when a position is rebuilt; two rare illegal answers (Struggle after Pressure; Encore on Gigaton Hammer after Struggle). Pressure's extra
  use still isn't counted for benched Pokémon or theirs. The first are Dragonite's repairs (`c9e44f272`, `87560e141`), the illegal answers Garchomp's `open_moves.patch`. Worktree `S/w/v17dev`, local branch `sal-v17`, target
  `S/target-v17`. Tests pass. The simulator doesn't use this code, so only real Showdown can show what it is worth (probably little).
- **For the next version:** a move sealed by Imprison isn't shown for the right-hand Pokémon, Showdown refuses it and `engine_player.js` can try it again (5 of 118,805 games; not checked here; harness repair `candidate/build/told.patch` at `00a83acd8f`, Garchomp's).
- **v1.6 and v1.7** (v1.7 on best of three until the switch): a replacement in mid-turn wipes what was expected of the turn, so the belief doesn't learn from it on Showdown (not in the simulator). Repaired at `59f7311d1` (unit test, not measured in games); in v1.8.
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
