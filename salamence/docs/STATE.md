# Salamence: state

Updated: 2026-12-28 03:21 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. v1.4 is on the ladder. v1.5 is not: its wide preview is too slow there (no AMX). The **v1.6 candidate** (`823bb98dc`) asks the
wide network about one world only; it beat v1.4 at the ladder machine's speed but not v1.5 here, so it is **an improvement for the ladder machine only**. Now: its Showdown match (rule 3), with 2 illegal answers, so the frozen candidate
`823bb98dc` does not pass it (no fault); the match runs to its end and a repair waits.

**Goal (owner's brief):** beat each of Dragonite v1.5 and v1.6, Tyranitar v1.2 and v1.3, in closed-sheet games in real Showdown, 2 s a move, 8 s preview,
same hardware, at least 65% each with the lower 95% bound above 60%, over 2,000+ paired games each on teams never trained or tuned on. **No version has met it.**

**Constraints:** Reg M-D only. No Showdown logins or live games by this session (only the integrator runs ladder accounts, after the owner approves).
No spending without the owner's yes. Opponents' names never in the repository. No edits to other projects' folders. Push only to this branch.
A version number is given only after its tests pass, and never changes.

**Owner's standing requests:** carry v1.5 through tests, ladder and ladder results; report v1.2/v1.3/v1.4 ladder results; keep going through v1.10; keep going until v1.6 is built and tested (08:56 Dec 27).
The owner approved the shared memory for v1.4. v1.5 may go on the ladder if it passes; from v1.6 ask before each switch.

## Versions
| Version | State | Build from | Settings, network files (sha256 start) | Evidence |
|---|---|---|---|---|
| v1.6 | candidate; **`823bb98dc` as frozen does not pass rule 3** | `823bb98dc` (with main `9481acd0b`) | `SAL_SET` below `+pvnet=own:pvgrid=1` on the ladder machine, `+pvnet=own` with AMX; `v15-battle.bin`, `v15-preview.bin` | rule 1: 52.9% ± 1.5 v v1.4 at 28 searches to 45 (passed). Rule 2: 49.3% ± 1.5 v v1.5 here (failed). At 15 searches to 35: 55.5% ± 1.4 (passed). Rule 3 running, 2 illegal answers |
| v1.5 | not on the ladder: too slow at preview there | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | 53.4% ± 1.5 v v1.4 (simulator, with AMX); 733 of 1,200; one illegal answer. Without `pvnet=own`: 51.1% ± 1.5, failed |
| v1.4 | on the ladder, stays | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | on the ladder (mixed) | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5 (v1.4: without `pvnet`): `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec, release notes: [HANDOFF.md](HANDOFF.md), v1.5. Don't play it with a team that has a Zoroark, or on a machine without AMX (HANDOFF.md's v1.5 section doesn't warn of this yet). `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.
`Q=steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9`

### 1. Rule 3, the Showdown match (`S/v16.final3.sh 6`, detached; started 01:22 Dec 28, expected end about 10-11)
- **Two illegal answers** (pair 13, second game, v Tyranitar v1.12, turns 26 and 27, both `move 1`; the fallback moved). Score then, same 100 pairs: v1.6 minus v1.4 -7.0 ± 8.2 points, no verdict.
  Likely cause, reproduced on constructed positions (the game left no log): the engine thinks Imprison seals all our usable moves and answers Struggle, while Showdown still lists moves as open.
  v1.4 has the same fault (also on the ladder; rare: needs Imprison and hardly any PP left).
- **What follows (decided after seeing the fault and that score):** the frozen `823bb98dc` does not pass; the match goes to its 1,200 games a version and the wins count. Fewer wins than v1.4:
  the candidate fails, no replay. At least as many: the repaired build must first play 400 more games (both opponents, `final3`, seed `final3b`) without any fault before it is numbered v1.6.
- **The repair** (take the seal off when no choice of ours fits the request; test `the_request_overrules_a_seal`): written in `src/main.rs`, **uncommitted in this machine's work tree, not built or
  tested** (no compiling while the timed match runs). Lost if the machine dies.
- Builds: v1.6 from `823bb98dc` (engine sha256 `d46da840...` here), v1.4 from `a2f16218e`. A 24-game quick trial beforehand had no faults.
- v1.6 and v1.4, each 300 pairs against Dragonite v1.12 and against Tyranitar v1.12 (1,200 games a version), 2 s / 8 s, closed sheets, `teams/final3.txt` (110 fresh locked
  teams), seed `final3`, `SAL_NOTILES=1` for both Salamences, both through the harness merged at `9481acd0b`. Six rounds, 50 pairs of each of the four in turn.
- **Rule (set before any game, not rewritten):** v1.6 passes with at least as many wins as v1.4 and no fault of its own.
- A rerun resumes; stop file `S/v16.stop`; output `S/w/v16/final3` (`done` when finished), not pushed. Nothing heavy beside it.
- By hand (`W` from `versus/setup.sh` with `v15=059d7bc36c81a482229018bb58fb8d8dcbb82f7b d112=c4dcef458b26f68b84c15c54fca088e4c74f5567 t112=fb5280ef8c84b9f03cd882c9067837fdb8edb90e`;
  `R6`, `R4` = `salamence/` of built worktrees at `823bb98dc` and `a2f16218e`; run from `R6`, `O` = output):
```
export TEAMS=$PWD/teams/final3.txt SEED=final3 SAL_NOTILES=1 SAL_SPEC=mem=MEM:mw=0.9/8@0.8:own:op:bk:
P=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9
for k in 1 2 3 4 5 6; do for o in dragonite112 tyranitar112; do for v in 16 14; do
  if [ $v = 16 ]; then export SAL_SET=$P:pvnet=own:pvgrid=1 BIN=$R6/target/release/salamence-engine; else export SAL_SET=$P BIN=$R4/target/release/salamence-engine; fi
  for p in 0 1; do match/sal.sh $W $o $((k*50)) $O/v$v.$o $p 2 >> $O/v$v.$o.$p.log 2>&1 & done; wait; done; done; done
```

### Finished (LOG.md has each)
- **v1.6 slowest-counts check passed** (seed 9305): 15 searches against v1.4's 35, 55.5% ± 1.4 (3,600 games). From `salamence/`:
  `target/release/arena sal:nets/v15-battle.bin:pvnet=own:pvgrid=1:$Q:pv=60000:pn=15 sal:nets/salamence.bin:$Q:pv=60000:pn=35 1800 4 9305 teams/dev.txt`
- **v1.6 rule 1 passed** (seed 9303): 52.9% ± 1.5 against v1.4, 3,600 games, 28 searches against 45, the ladder machine's counted means (ranges 14-57 and 33-57; v1.4 45).
- **Rule 2 failed** (seed 9304): 49.3% ± 1.5 against v1.5 at `pv=1500`, lower end 47.8. Decided after seeing it: `pvgrid=1` only without tiles.
- `e128` against `c64` at equal search size: 52.4% ± 1.3 (diagnostic).
- v1.5 without the wide preview against v1.4: 51.1% ± 1.5, failed. Round 11 and the three first-plan v1.6 trials gave nothing.
- v1.5's illegal answer (own Zoroark's disguise; v1.4 has it too): repaired in the v1.6 candidate, with main's tracker fix merged. Neither ladder team has a Zoroark.
- v1.5's final match: `match/results/v1.5/`.

### 4. Ladder (other machine, run by the integrator)
- Team S Snow is over: v1.4 158 of 250 (63.2%), v1.3 155 of 251; v1.4 over v1.3 +18 ± 66 rating points, no difference shown. **v1.4 has begun Team A Fake Out** (250 games).
  v1.5 stays off the ladder. Any v1.6 switch needs the owner's yes first (also the integrator's suggestion to shuffle it with v1.4).

### 5. Other projects
- Versus, v1.4 against the newest (final 00:30 Dec 28): Tyranitar v1.12 closed 55.2% ± 2.2, open 51.6% ± 2.2; Dragonite v1.12 closed 64.6% ± 2.1, open 59.6% ± 2.3; no fallbacks. Versus is starting v1.5 against Tyranitar v1.12 and Dragonite v1.13.
- Versus earlier: v1.4 against Metagross v0.2, closed 67.6% ± 2.4, open 52.8% ± 2.3; against Tyranitar v1.11, closed 53.9% ± 1.9, open 50.4% ± 2.2 (against v1.10: 60.0% and 54.9%).
- Dragonite's v1.13 candidate plays Salamence v1.4's moves with v1.12's preview (59.0% ± 4.8 against v1.12).
- Garchomp's big self-play run does not start for now; no objection to round 11 (session 17:23-17:25, manager 17:26). **Tell both builder and manager before any second round.** If a network of round 11 goes into v1.6, give them the commit; their strength test stays against `c64`.
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. When the match is done, score both versions on the same games (`match/compare.py`, `match/score.py`), record in LOG.md. Then build and test the repair and commit it; if the wins are
   at least v1.4's, play the 400 games (`final3b`) with the repaired build.
2. If v1.6 passes: number it, describe it as an improvement for the ladder machine only (not stronger than v1.5 with tiles), write its HANDOFF.md section. **Ask the owner** before any switch,
   and about the integrator's suggestion to shuffle it with v1.4.
3. Measure every ladder candidate also with `SAL_NOTILES=1`. Report ladder results to the owner.
4. Later version: 8-bit weights (AMX int8 here, VNNI on the ladder machine), so that battles can use the wide network.
5. Late rounds against Tyranitar v1.10: not seen in our own `final2` matches (v1.4 +6.3 ± 7.0, v1.5 +3.3 ± 7.4 points, second half minus first); nothing changed for it.

## Open questions and known faults
- v1.4 (on the ladder), and the v1.6 candidate, can answer `move 1` illegally under Imprison (above); repair written, untested.
- Without AMX the wide network is too slow at preview: v1.0's notes warned of it; v1.5 was handed over without being tried that way.
- v1.4 and v1.5 answer illegally when our own Zoroark's disguise merges two Pokémon in the tracker (repaired in the v1.6 candidate only; needs a Zoroark on our team). 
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
| The seal repair: uncommitted change to `salamence/src/main.rs` in `S/w/dev` | small | rewrite from the description in LOG.md and test it |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh`, `v15.gen.sh`, `v16.r11.sh` (round 11, see DECISIONS D34) and `r11.loss.py` (held-out value loss on one shard) did round 11; `v16.d64/look/pv/pw.sh` were the failed trials (LOG.md, and this file's history); `v16.slow.sh`, `v16.build.sh`, `v16.final3.sh` are written out under Running now; `repro.sh`, `hunt.sh` were for the illusion fault; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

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
