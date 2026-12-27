# Salamence: state

Updated: 2026-12-27 11:39 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. v1.4 is on the ladder. v1.5 (two new networks) beat v1.4 in the simulator
and is in its final match on the locked teams `teams/final2.txt`. Two v1.6 trials are queued behind it on this machine.
The final match has one illegal answer by Salamence, which by rule (b)'s wording
counts against v1.5. Next: read the match at 1,200 games; whether v1.5 may still go on the ladder is **a question for the owner**.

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
| v1.5 | candidate, in the final match | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | rule (a) holds: 53.4% ± 1.5 v v1.4 (3,600 simulator games); (b) not read, one illegal answer |
| v1.4 | on the ladder | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | on the ladder (mixed) | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec and the shared memory: [HANDOFF.md](HANDOFF.md), v1.4. `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.

### 1. Final match on `teams/final2.txt`, v1.5 (rule (b))
- Started 08:05 Dec 27 on this machine. At 11:37: 954 of 1,200 games, 585 won (Dragonite v1.9 309 of 500, Tyranitar v1.10 276 of 454). Expected end about 12:35.
  Output `S/w/v15/final2`, not pushed.
- **Fault:** Tyranitar v1.10, pair 145, game 1, turn 9: Salamence answered `move 4, move 4`, found illegal; the fallback chose; game lost. Cause unknown (a wrongly
  followed Encore lock is only a suspect). The choice code is v1.4's. Logged before the result (commit `9924d1b91`); **the rule is not changed**. Dragonite v1.9 had one such fault too (pair 169, game 0).
- **Rule:** at least v1.4's 715 wins of the same 1,200 games (Dragonite v1.9 362, Tyranitar v1.10 353; `match/results/v1.4/fresh/`), without faults.
  **Don't read it before all 1,200 are played.** Failing it, v1.4 stays on the ladder.
- Partial score (for progress, not for the decision): `python3 -I S/f2.score.py S/w/v15/final2 dragonite19 tyranitar110`
- On this machine: `S/v15.final2.sh "learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own" 6 dragonite19 tyranitar110`
  (engine built from `79534031b` in `S/w/v15rel`; harness and `match/sal.sh` of commit `69a46be70` in `S/w/arena`; output `S/w/v15/final2`).
- Two processes fill the 4 cores, run nothing heavy beside it. Resumes when started again with the same command. Stop between matches: create `S/v15.stop`.
- On a new machine: make `W` with `versus/setup.sh` (from the repository root), check out `69a46be70` and `79534031b` in two more worktrees, build the second, then:
```
versus/setup.sh $W v15=059d7bc36c81a482229018bb58fb8d8dcbb82f7b d19=1d1c9eba4656e7d620798c23b54cafa4b4b3e822 \
  t110=c1970a17d1890a5bf64061f40e3d8431628a3ad0 t19=a47ea9f045a007ec1902784da81d9dc81350bfe3
R=<79534031b worktree>/salamence; cd <69a46be70 worktree>/salamence; O=<output folder>; mkdir -p $O
export TEAMS=$PWD/teams/final2.txt SEED=final2 SAL_NET=$R/nets/v15-battle.bin BIN=$R/target/release/salamence-engine SAL_SPEC=mem=MEM:mw=0.9/8@0.8:own:op:bk:
export SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"
for k in 1 2 3 4 5 6; do for o in dragonite19 tyranitar110; do
  for p in 0 1; do match/sal.sh $W $o $((k*50)) $O/un.$o $p 2 >> $O/un.$o.$p.log 2>&1 & done; wait; done; done
python3 match/score.py $O/*/
```
  (These fresh-machine commands are put together from the scripts and have not been run as written.)

### 2. Queued, v1.6 trials (`S/v16.d64.sh`, started 08:58; waits for all 1,200 final games, then runs 2a and 2b in turn)
A clone at `4a0851814` or later has `train.py --teach`. `W` = an output folder. If the final match dies, this waits for ever; 2b starts even if 2a fails.

**2a. Preview network on who won ladder games** (`S/v16.look.sh`; Dragonite's recipe, used with their leave, source to be named). Their `engine/tools/look/` at `1ac7e1736`
(`claude/cool-planck-6y2thk`, here in `S/w/look`). `games.tsv`, `ours.txt`, `foes.txt` (16,653 games) are already in `S/w/v16/look`; its README makes them with
`git archive origin/main ladder | tar -x -C DIR; python3 -I tools/look/games.py DIR/ladder/games.json DIR/ladder/logs $W` (the main commit used is not recorded). Then, from that worktree's `engine/`:
```
RUSTFLAGS="-C target-cpu=native" cargo build --release --bin lookcheck
export VGC_EVAL_WEIGHTS=$PWD/data/candidates/vnet_v16.json VGC_HUMAN=$PWD/data/candidates/human_policy_v16.json
target/release/lookcheck $W/games.tsv $W/ours.txt $W/foes.txt $W/values.tsv race=64 rec=$W/first.rec    # the script writes v.tmp and renames it
for n in c128:<salamence>/nets/round10/c128.bin c64:<salamence>/nets/round10/c64.bin r8:<salamence>/nets/salamence.bin; do
  python3 -B tools/look/train.py $W ${n#*:} $W/look_${n%%:*}.bin > $W/${n%%:*}.log 2>&1; mv $W/late.tsv $W/late.${n%%:*}.tsv; done
```
- Output `S/w/v16/look/{c128,c64,r8}.log`, `look_*.bin`, not pushed. `values.tsv` is kept if it exists; the three trainings run again.
- **Rule (set 09:00):** goes on if `c128` trained explains more of who won than `c128` as it was, over the four days together and on at least three of them;
  then it must not lose to v1.5's preview in the simulator, own previews, the interval's lower end above 48.5%. The ladder games are from main at `2e85ca889`.

**2b. `d64`: the narrow network taught by `c128`** (share 0.7 of both targets, 12,000 steps from `c64`, shards 7-18). From `salamence/train`:
```
D=""; for k in $(seq 7 18); do D="$D $SP/s$k.rec $SP/s$k.rec.val"; done     # SP = S/w/v15t/sp
python train.py tables.json $W/d64 --data $D --init ../nets/round10/c64.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 1500 --threads 4 \
  --teach big:128:3:4=../nets/round10/c128.pt=0.7
```
Then, only if training succeeded, 2,000 pairs (4,000 games) against `c64`, given leads, from `salamence/` (`S/v15.arena.sh d64_c64 ... 2000 9401`):
```
O=steps=48:mine=14:theirs=14:inner=5:floor=1; target/release/arena sal:$W/d64.bin:$O sal:nets/round10/c64.bin:$O 2000 4 9401 teams/dev.txt same
```
- Output `S/w/v15t/logs/train.d64.log`, `arena.d64_c64.log`; network `S/w/v15t/nets/d64.bin`. None pushed. Training does not resume by itself (`--start`, below).
- **Rule:** goes on if the 95% interval against `c64` is clear of 50%. v1.6 is what passes, together against v1.5: clear of 50% in the simulator, then a match in
  Showdown on a freshly drawn locked team set that v1.5 plays too.

### 3. Queued, replaying the faulty pair (`S/repro.sh 145 tyranitar110 40`, detached; starts when `v15.final2.sh` ends)
- Plays `final2` pair 145 against Tyranitar v1.10 40 times, two at a time, with v1.5's settings and engine (`S/w/v15rel`), harness copy in `S/w/repro`.
  `ENGINE_DUMP` keeps the position of each illegal answer in `S/w/repro/dump`; log `S/w/repro/log`. Not pushed.
- It runs beside 2a/2b; neither is a timed test. No rule: it is to find the cause. On a new machine: `match/sal.sh $W tyranitar110 146 <out> 145 146` in a loop, with
  the settings of 1 and `ENGINE_DUMP=<folder>`.

### 4. Ladder (other machine, run by the integrator)
- v1.2, v1.3, v1.4 shuffled with Team S snow until each has 250 games of the Snow round (v1.2 is done), then Team A Fake Out. At 11:37 Dec 27:

| Version | Won of played since 11:01:44 Dec 26 | Expected by rating | Whole Snow round |
|---|---|---|---|
| v1.2 | 35 of 56 | 37.7 | 146 of 251 |
| v1.3 | 59 of 84 | 53.3 | 93 of 149 |
| v1.4 | 52 of 84 | 53.1 | 52 of 84 |

- Not separated yet. No rule for reading it was recorded.

### 5. Other projects
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. When the final match has all 1,200 games, score it, record it in LOG.md and read it by rule (b), fault included. Then find the fault's cause (Running now, 3).
2. Read the v1.6 trials (Running now, 2) and record them in LOG.md.
3. **Waits on the owner:** whether v1.5 may still go on the ladder, given the fault (undecided). If it may (a version number only for what has passed): add its section to [HANDOFF.md](HANDOFF.md), message the integrator to put it on the ladder.
4. Report ladder results of v1.2/v1.3/v1.4 (and v1.5) to the owner.
5. v1.6 and on, in this order (each needs a freshly drawn locked set from `tools/heldout.py`, played by the older version too):
   1. preview network fine-tuned on honest first positions of ladder games (recipe `engine/tools/look/` on `claude/cool-planck-6y2thk`; ask Dragonite's session before using their network);
   2. a cheaper wide network, so battles can use it (`a128` judges 10% [5, 15] better than `b64` at twice the cost). Not tried yet: 8-bit weights, teaching a narrow
      network from the wide one, wide only at the root;
   3. why results against Tyranitar v1.10 fall in later rounds (62.3 to 57.6), and our memory weights.
   - **No self-play of our own for now** (DECISIONS D31). Small rounds only if the three items run dry, after telling Garchomp; if their test fails, our own rounds go on.
6. Ask the owner before putting v1.6 or later on the ladder.

## Open questions and known faults
- v1.5: the illegal answer above, cause unknown; the same choice code is in v1.4, on the ladder.
- Target not met; best on the first locked teams about 62%.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s1..s18.rec(.val)`: self-play, 50,000 games a shard (s1-s6 by r8, s7-s12 by `a64`, s13-s18 by `b64`) | 24 GB | `bin/gen`, command below; about 20 min a shard on 4 cores, about 6 h in all |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on (`c64.pt` and `c128.pt` are pushed in `nets/round10/`, the others are not) | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.gen.sh`, `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh` are written out here; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

Pushed: the networks of round 10 (`nets/round10/`, with the weights of `c64` and `c128`), the self-play team pools without names (`train/pool/`, see its README) and `nets/human.bin` (commit `9bc6b134f`). The data for the ladder models and the live memory files are not in the repository (names).

## How to work on it
From `salamence/`. CPU only; 4 cores; AMX makes the network several times faster. Rust 1.97, Node 22.
- Build: `RUSTFLAGS="-C target-cpu=native" cargo build --release --bins` (about 3 min).
- Match of two networks at equal steps: `target/release/arena sal:A.bin:S sal:B.bin:S PAIRS 4 SEED teams/dev.txt same`, with `S=steps=48:mine=14:theirs=14:inner=5:floor=1`.
- Self-play, one shard `$k` by network `$NET` (seed 1500+k); first `gunzip -k train/pool/*.gz`:
  `target/release/gen $NET train/pool/train_all.txt sp/s$k.rec 50000 4 $((1500+k)) other=nets/human.bin other=nets/ladder.bin more=train/pool/own.txt:0.12 more=train/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8`
- Training: `cd train && python train.py tables.json OUT --data sp/s7.rec sp/s7.rec.val ... --init X.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 2500 --threads 4`
  (`c64`: from `b64.pt`, shards 7-18. `c128`: `--net big:128:3:4 --steps 16000` from `a128.pt`, same shards). Carry on an interrupted run with `--start STEP`, `--init` the last network and another `--seed`.
- In real Showdown: `match/sal.sh` (above); score `python3 match/score.py`, two runs on the same games `match/compare.py`.
- More: [README.md](../README.md), "Running it", "Measuring it".

## What to read
- [LOG.md](LOG.md): every trial with its number and interval, failures included.
- [DECISIONS.md](DECISIONS.md): what was decided, why, by whom.
- [HANDOFF.md](HANDOFF.md): release notes for the integrator (how to build and run each version).
- [README.md](../README.md): results and how it plays.
- `../../docs/WORKING_TOGETHER.md`: folders, branches, how work reaches main.
