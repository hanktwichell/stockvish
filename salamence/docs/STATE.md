# Salamence: state

Updated: 2026-12-27 19:04 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. v1.4 is on the ladder. v1.5 finished its final match: enough wins, but one illegal answer, so rule (b)
is not met by its wording; **whether v1.5 replaces v1.4 on the ladder has had no answer from the owner; v1.4 stays until then.** All three v1.6 trials failed. Now running: a small round 11 of self-play,
for a better battle or preview network.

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
| v1.5 | candidate, waits on the owner | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | (a) holds: 53.4% ± 1.5 v v1.4 (simulator). (b): 733 of 1,200 (715 needed), 61.1% [58.5, 63.7], one illegal answer: not met by its wording |
| v1.4 | on the ladder | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | on the ladder (mixed) | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec and the shared memory: [HANDOFF.md](HANDOFF.md), v1.4. `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.

### 1. Round 11 of self-play (`S/v16.r11.sh`, detached, this machine; started about 17:23 Dec 27)
Now: the 300,000 games (s19-s24) finished 19:03; `e64` is training since 19:03 (12,000 steps). Then `e64` against `c64` (4,000 games, seed 9601), then `e128`'s training.
Steps in turn: (a) 300,000 games by `c64`, shards s19-s24 (about 100 min); (b) train `e64` from `c64`; (c) `e64` against `c64`; (d) train `e128` from `c128`. Engine work tree as v1.5.
From `salamence/`, after `gunzip -k train/pool/*.gz` (`SP` = the shard folder, `W` = output):
```
for k in $(seq 19 24); do target/release/gen nets/round10/c64.bin train/pool/train_all.txt $SP/s$k.rec 50000 4 $((1500+k)) other=nets/human.bin other=nets/ladder.bin \
  more=train/pool/own.txt:0.12 more=train/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8; done
cd train; D=""; for k in $(seq 13 24); do D="$D $SP/s$k.rec $SP/s$k.rec.val"; done
python train.py tables.json $W/e64 --data $D --init ../nets/round10/c64.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 2500 --threads 4
cd ..; O=steps=48:mine=14:theirs=14:inner=5:floor=1; target/release/arena sal:$W/e64.bin:$O sal:nets/round10/c64.bin:$O 2000 4 9601 teams/dev.txt same
cd train; python train.py tables.json $W/e128 --data $D --init ../nets/round10/c128.pt --lam 1 --net big:128:3:4 --steps 12000 --lr 1e-3 --every 2500 --threads 4
```
- Output, none pushed: shards `S/w/v15t/sp`, networks `S/w/v15t/nets/e64.*`, `e128.*`, logs `S/w/v15t/logs/` (`gen.s19..24.log`, `train.e64.log`, `arena.e64_c64.log`, `train.e128.log`).
- Cut off: start the script again; it skips finished shards, trainings and the match (`.ok` files), and redoes the unfinished step from its start. Failure marker `S/w/v15t/r11.fail`
  (not removed by the script).
- **Rules (LOG.md "Round 11"):** `e64` becomes the battle network if its interval against `c64` is clear of 50% (4,000 games). `e128` becomes the preview network if its held-out
  loss on the newest part is lower than `c128`'s and v1.5 with it at preview does not lose to v1.5 (3,600 games, own previews, lower end above 48.5%; **not in the script**,
  run it after, with the preview-match command under "How to work on it"). v1.6 is what passes plus the lock repair: against v1.5 in the simulator clear of 50%, then a
  Showdown match on a freshly drawn locked team set that v1.5 plays too.

### 2. v1.6 so far (finished; full entries in LOG.md)
- `d64` (narrow network taught by `c128`): 50.5% ± 1.3 against `c64`, not clear of 50%: failed.
- Preview network trained on who won ladder games: from `c128` 46.9% ± 1.4, from `c64` (`look64`) 46.9% ± 1.5 against v1.5 (mark: lower end above 48.5%): both failed.
- Left: only the lock repair below, which gets no number by itself.

### 3. The illegal answer of v1.5's final match (Tyranitar v1.10, pair 145, game 1, turn 9, `move 4, move 4`)
Cause (14:04): our own Zoroark-Hisui disguised as our Regidrago beside the real one; the harness's tracker merged the two and gave the real one a Choice lock. v1.4 has it too.
Repaired for v1.6 in `src/main.rs` (`relock`, commit `e8ad27070`; lone right-hand replacement check `a95bbd37d`), position in `match/cases/illusion_lock.json`. Dragonite fixed
the tracker itself at `4723cdafb` (`claude/cool-planck-6y2thk`, not on main yet; Salamence doesn't have it). Neither ladder team has a Zoroark, so it can't happen on the ladder with them.
The final match itself: 733 of 1,200, games in `match/results/v1.5/` (commit `43d652720`).

### 4. Ladder (other machine, run by the integrator)
- v1.2, v1.3, v1.4 shuffled with Team S snow until each has 250 games of the Snow round (v1.2 is done), then Team A Fake Out. At 17:26 Dec 27:

| Version | Won of played since 11:01:44 Dec 26 | Expected by rating |
|---|---|---|
| v1.2 | 36 of 58 | 39.4 |
| v1.3 | 90 of 136 | 84.9 |
| v1.4 | 83 of 134 | 84.9 |

- Not separated yet. No rule for reading it was recorded.

### 5. Other projects
- Versus: v1.4 against Metagross v0.2, closed 67.6% ± 2.4, open 52.8% ± 2.3; against Tyranitar v1.11, closed 53.9% ± 1.9, open 50.4% ± 2.2 (against v1.10: 60.0% and 54.9%).
- Dragonite's v1.13 candidate plays Salamence v1.4's moves with v1.12's preview (59.0% ± 4.8 against v1.12).
- Garchomp's big self-play run does not start for now; no objection to round 11 (session 17:23-17:25, manager 17:26). **Tell both builder and manager before any second round.** If a network of round 11 goes into v1.6, give them the commit; their strength test stays against `c64`.
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Read round 11 by its rules (Running now, 1), run `e128`'s preview match, record it all in LOG.md.
2. **Waits on the owner:** whether v1.5 goes on the ladder although rule (b) is not met by its wording. README.md and [HANDOFF.md](HANDOFF.md) are **not yet updated** for v1.5; if it goes, add both and message the integrator.
3. Report ladder results of v1.2/v1.3/v1.4 (and v1.5) to the owner.
4. v1.6: what passes round 11, plus the lock repair; freshly drawn locked set from `tools/heldout.py`, played by v1.5 too. Ask the owner before putting v1.6 or later on the ladder.
5. Not tried: 8-bit weights, the wide network only at the root. Late rounds against Tyranitar v1.10: not seen in our own `final2` matches (second half minus first, v1.4 +6.3 ± 7.0,
   v1.5 +3.3 ± 7.4 points), so Versus's -4.7 ± 3.7 is not confirmed there; nothing changed for it.

## Open questions and known faults
- v1.4 and v1.5 answer illegally when our own Zoroark's disguise merges two Pokémon in the tracker (repaired for v1.6 only; needs a Zoroark on our team).
- Target (65% against each) not met; v1.4 about 62% on the first locked teams, v1.5 61.1% on `final2` against the newest two.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s7..s24.rec(.val)`: self-play, 50,000 games a shard (s7-s12 by `a64`, s13-s18 by `b64`, s19-s24 by `c64`, being made). s1-s6 (by r8) were **deleted** for room, 17 GB free | 16 GB before s19 | `bin/gen`, command below; about 20 min a shard on 4 cores |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on (`c64.pt` and `c128.pt` are pushed in `nets/round10/`, the others are not) | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh`, `v15.gen.sh`, `v16.r11.sh` are written out here; `v16.d64/look/pv/pw.sh` were the failed trials (LOG.md, and this file's history); `repro.sh`, `hunt.sh` were for the illusion fault; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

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
