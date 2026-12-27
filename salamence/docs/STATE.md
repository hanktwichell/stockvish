# Salamence: state

Updated: 2026-12-27 22:48 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. **v1.4 stays on the ladder; v1.5 is not on it.** The ladder machine has no AMX, so v1.5's wide preview network leaves it
almost no preview searches: the integrator stopped the switch, and the owner's "yes" (20:13 Dec 27), given for that setting, is void in practice. v1.5 without the wide network failed against v1.4.
Next: v1.6's second plan, a wide preview the ladder machine can afford, waiting for the integrator's search count.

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
| v1.5 | **not on the ladder**: too slow at preview there | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | 53.4% ± 1.5 v v1.4 (simulator, with AMX); 733 of 1,200; one illegal answer. Without `pvnet=own`: 51.1% ± 1.5, failed |
| v1.4 | on the ladder, stays | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | on the ladder (mixed) | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec, release notes: [HANDOFF.md](HANDOFF.md), v1.5. Don't play it with a team that has a Zoroark, or on a machine without AMX (HANDOFF.md's v1.5 section doesn't warn of this yet). `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.

### 1. Diagnostic: `e128` against `c64` at equal search size (`S/v16.e128.sh`, detached; started about 22:43 Dec 27)
4,000 games, seed 9601. From `salamence/`: `O=steps=48:mine=14:theirs=14:inner=5:floor=1; target/release/arena sal:E128.bin:$O sal:nets/round10/c64.bin:$O 2000 4 9601 teams/dev.txt same`.
Log `S/w/v15t/logs/arena.e128_c64.log`, not pushed. No pass mark: it decides whether an 8-bit (VNNI) wide network is worth building for battles. `e128.bin` exists only in `S/w/v15t/nets`.

### 2. Waiting: v1.6, the second plan (`pvnet=own:pvgrid=1`, commit `d08099d32`; LOG.md "v1.6, the second plan")
The battle network judges the 90 x 90 starts in all four worlds, `c128` in the likeliest only and corrects the table; searches are the battle network's. `pn=N` limits the preview searches. Builds: `S/bin/arena-v16b`,
`S/bin/salamence-engine-v16b`. **Waits for the integrator's count of searches on the ladder machine** (35 if there is none when this machine is free). Rules, set beforehand:
1. v1.5's battle network with this preview (`pn` = that count) against v1.4 as on the ladder (`pn=50`), 3,600 games, seed 9303: interval clear of 50%. Both sides `pvnet`/`pvgrid` aside have the full ladder settings; `pv` not yet fixed.
2. Not losing to v1.5 as frozen here: lower end above 48.5%, 3,600 games at `pv=1500`.
3. Then freeze (with the lock repair and speed check) and play the Showdown match on a freshly drawn locked set with `SAL_NOTILES=1`, v1.4 on the same games: not fewer wins, no faults.
This is the second comparison with v1.4 for the ladder machine (the first failed); bear that in mind if it only just passes.

### 3. Finished (LOG.md has each)
- **Ladder machine:** no AMX. Their preview searches: v1.4 45-55, v1.5 0-17, v1.5 without `pvnet=own` 48-56. `SAL_NOTILES=1` turns the tiles off here (still faster than that machine).
- v1.5 without the wide preview (`c64` for both) v v1.4: 51.1% ± 1.5, 3,600 games, seed 9302: not clear of 50%.
- **Round 11 gave nothing:** `e64` 50.0% ± 1.2 against `c64`; `e128` held-out loss +0.0002 ± 0.0025 against `c128` (preview match not played). No more self-play rounds like it.
- All three v1.6 first-plan trials failed (`d64` 50.5% ± 1.3; trained preview networks 46.9%).
- v1.5's illegal answer (own Zoroark's disguise merged with a teammate in the harness's tracker; v1.4 has it too): repaired in `src/main.rs` for v1.6 (`e8ad27070`, `a95bbd37d`;
  `match/cases/illusion_lock.json`). Tracker fix `4723cdafb` is on main; merge for v1.6. Neither ladder team has a Zoroark.
- v1.5's final match: games in `match/results/v1.5/` (commit `43d652720`).

### 4. Ladder (other machine, run by the integrator)
- Team S Snow: v1.3 finished, 155 of 250 (62.0%); v1.2 147 of 253; v1.4 114 of 184 and goes on. Integrator's fit, allowing for opponents: v1.3 over v1.2 +73 ± 68 rating points,
  v1.4 over v1.3 +1 ± 71. Then Team A Fake Out. The integrator suggests shuffling the next version with v1.4: **needs the owner's yes**.

### 5. Other projects
- Versus: v1.4 against Metagross v0.2, closed 67.6% ± 2.4, open 52.8% ± 2.3; against Tyranitar v1.11, closed 53.9% ± 1.9, open 50.4% ± 2.2 (against v1.10: 60.0% and 54.9%).
- Dragonite's v1.13 candidate plays Salamence v1.4's moves with v1.12's preview (59.0% ± 4.8 against v1.12).
- Garchomp's big self-play run does not start for now; no objection to round 11 (session 17:23-17:25, manager 17:26). **Tell both builder and manager before any second round.** If a network of round 11 goes into v1.6, give them the commit; their strength test stays against `c64`.
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Get the integrator's search count, then run v1.6's test 1 by its rules (Running now, 2); read the `e128` diagnostic. Record both in LOG.md.
2. Measure every ladder candidate also with `SAL_NOTILES=1` before handing it over.
3. Report ladder results to the owner. Ask the owner before any switch, and about shuffling the next version with v1.4.
4. v1.6 if it passes: also merge main's tracker fix; freshly drawn locked set from `tools/heldout.py`, played by v1.4 too.
5. Not tried: 8-bit weights (waits for the diagnostic). Late rounds against Tyranitar v1.10: not seen in our own `final2` matches (second half minus first, v1.4 +6.3 ± 7.0,
   v1.5 +3.3 ± 7.4 points), so Versus's -4.7 ± 3.7 is not confirmed there; nothing changed for it.

## Open questions and known faults
- Without AMX the wide network is too slow at preview: v1.0's notes warned of it; v1.5 was handed over without being tried that way.
- v1.4 and v1.5 answer illegally when our own Zoroark's disguise merges two Pokémon in the tracker (repaired for v1.6 only; needs a Zoroark on our team). 
- Target (65% against each) not met; v1.4 about 62% on the first locked teams, v1.5 61.1% on `final2` against the newest two.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s7..s24.rec(.val)`: self-play, 50,000 games a shard (s7-s12 by `a64`, s13-s18 by `b64`, s19-s24 by `c64`). s1-s6 (by r8) were **deleted** for room, 17 GB free | 16 GB before s19 | `bin/gen`, command below; about 20 min a shard on 4 cores |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on (`c64.pt` and `c128.pt` are pushed in `nets/round10/`, the others are not) | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh`, `v15.gen.sh`, `v16.r11.sh` (round 11, see DECISIONS D34) and `r11.loss.py` (held-out value loss on one shard) did round 11; `v16.d64/look/pv/pw.sh` were the failed trials (LOG.md, and this file's history); `repro.sh`, `hunt.sh` were for the illusion fault; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

Pushed: the networks of round 10 (`nets/round10/`, with the weights of `c64` and `c128`), the self-play team pools without names (`train/pool/`, see its README) and `nets/human.bin` (commit `9bc6b134f`). The data for the ladder models and the live memory files are not in the repository (names).

## How to work on it
From `salamence/`. CPU only; 4 cores; AMX makes the network several times faster. Rust 1.97, Node 22.
- Build: `RUSTFLAGS="-C target-cpu=native" cargo build --release --bins` (about 3 min).
- Match of two networks at equal steps: `target/release/arena sal:A.bin:S sal:B.bin:S PAIRS 4 SEED teams/dev.txt same`, with `S=steps=48:mine=14:theirs=14:inner=5:floor=1`.
- Self-play, one shard `$k` by network `$NET` (seed 1500+k); first `gunzip -k train/pool/*.gz`:
  `target/release/gen $NET train/pool/train_all.txt sp/s$k.rec 50000 4 $((1500+k)) other=nets/human.bin other=nets/ladder.bin more=train/pool/own.txt:0.12 more=train/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8`
- Training: `cd train && python train.py tables.json OUT --data sp/s7.rec sp/s7.rec.val ... --init X.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 2500 --threads 4`
  (`c64`: from `b64.pt`, shards 7-18. `c128`: `--net big:128:3:4 --steps 16000` from `a128.pt`, same shards). Carry on an interrupted run with `--start STEP`, `--init` the last network and another `--seed`.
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
