# Salamence: state

Updated: 2026-12-27 14:06 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. v1.4 is on the ladder. v1.5 (two new networks) finished its final match: enough wins,
but one illegal answer, so rule (b) is not met by its wording. **Whether v1.5 goes on the ladder was put to the owner and is undecided.** The illegal answer's cause is found and repaired for v1.6.
Now running: the first two v1.6 trials.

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

(The final match ended 12:32 Dec 27: Dragonite v1.9 369-231, Tyranitar v1.10 364-236; v1.5 minus v1.4 on the same pairs +1.5 points [-2.0, +5.0]; no move over 3 s.
Games pushed in `match/results/v1.5/`, commit `43d652720`; full entry in LOG.md. The fault: Tyranitar v1.10, pair 145, game 1, turn 9, `move 4, move 4`.)

**Its cause (14:04, LOG.md):** our own Zoroark-Hisui, disguised as our Regidrago beside the real one: the harness's tracker follows Pokémon by name, merged the two and gave the
real Regidrago a Choice lock it did not have. Not Encore. v1.4 has the fault too (3 of 3 on the position; v1.5 6 of 6). Repaired for v1.6 in `salamence/src/main.rs`
(`relock`, commit `e8ad27070`: legal 6 of 6), position in `match/cases/illusion_lock.json`; `a95bbd37d` also fixes the check for a lone right-hand replacement. The tracker
(`engine/harness/tracker.js`, Dragonite's folder) still mixes them up. Neither ladder team has a Zoroark, so it can't happen on the ladder with them. The hunts are over.

### 1. v1.6 trials (`S/v16.d64.sh`; 2a's first half is done, 2b is training)
A clone at `4a0851814` or later has `train.py --teach`. `W` = an output folder. 2b starts even if 2a fails.

**2a. Preview network on who won ladder games, first half: passed, narrowly** (13:35). From `c128`, 10,166 games, share of who won explained: alone 1.18% as it was, 1.23%
trained (better on three days of four); with the race 1.32% and 1.57% (four of four). The rule did not say which; met either way. The trained values are too far apart
(LOG.md). Output `S/w/v16/look/` (`look_c128.bin`, logs), not pushed. To remake it (`S/v16.look.sh`; Dragonite's recipe with their leave, source to be named): their
`engine/tools/look/` at `1ac7e1736` (`claude/cool-planck-6y2thk`, here `S/w/look`), games from main at `2e85ca889`; `games.tsv`, `ours.txt`, `foes.txt` are made with
`git archive 2e85ca889 ladder | tar -x -C DIR; python3 -I tools/look/games.py DIR/ladder/games.json DIR/ladder/logs $W`. Then, from that worktree's `engine/`:
```
RUSTFLAGS="-C target-cpu=native" cargo build --release --bin lookcheck
export VGC_EVAL_WEIGHTS=$PWD/data/candidates/vnet_v16.json VGC_HUMAN=$PWD/data/candidates/human_policy_v16.json
target/release/lookcheck $W/games.tsv $W/ours.txt $W/foes.txt $W/values.tsv race=64 rec=$W/first.rec    # the script writes v.tmp and renames it
for n in c128:<salamence>/nets/round10/c128.bin c64:<salamence>/nets/round10/c64.bin r8:<salamence>/nets/salamence.bin; do
  python3 -B tools/look/train.py $W ${n#*:} $W/look_${n%%:*}.bin > $W/${n%%:*}.log 2>&1; mv $W/late.tsv $W/late.${n%%:*}.tsv; done
```


**2b. `d64` (training at 14:05): the narrow network taught by `c128`** (share 0.7 of both targets, 12,000 steps from `c64`, shards 7-18). From `salamence/train`:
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

### 2. Queued: second half of the preview trial (`S/v16.pv.sh`; starts by itself after `v16.d64.sh`)
- v1.5 with `look_c128.bin` at preview against v1.5, own previews, 3,600 games, seed 9501. Result expected about 16:30 Dec 27. From `salamence/`, engine of `79534031b`:
```
O=steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pv=1500
target/release/arena sal:nets/v15-battle.bin:pvnet=$W/look_c128.bin:$O sal:nets/v15-battle.bin:pvnet=own:$O 1800 4 9501 teams/dev.txt
```
- Output `S/w/v15t/logs/arena.look_v15.log` (one line at the end), not pushed.
- **Rule (set 09:00):** the interval's lower end above 48.5%.
- **Second candidate `look64`** (`c64` trained, `S/w/v16/look/look_c64.bin`; added 14:12 per LOG.md, before either had played): queued detached, `S/v16.pw.sh`, after
  `v16.pv.sh`. The same command with `pvnet=$W/look_c64.bin`; log `S/w/v15t/logs/arena.look64_v15.log`, not pushed. Same mark. **If both pass, `look64` goes on**
  (it explains more of who won alone), whatever the two match scores.

### 3. Ladder (other machine, run by the integrator)
- v1.2, v1.3, v1.4 shuffled with Team S snow until each has 250 games of the Snow round (v1.2 is done), then Team A Fake Out. At 13:34 Dec 27:

| Version | Won of played since 11:01:44 Dec 26 | Expected by rating |
|---|---|---|
| v1.2 | 36 of 57 | 38.6 |
| v1.3 | 72 of 104 | 65.6 |
| v1.4 | 61 of 101 | 63.7 |

- Not separated yet. No rule for reading it was recorded.

### 4. Other projects
- Versus: v1.4 against Metagross v0.2, closed 1,521-729 (67.6% ± 2.4), open 1,069-956 (52.8% ± 2.3).
- Garchomp's big self-play run does not start for now; the agreement below is unchanged.
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) measured `c128` at preview against v1.4's network: +1.07 ± 1.04 points of winning chance (600 pairings; LOG.md).
- **Agreed with them 08:43 Dec 27:** larger self-play is Garchomp's job, starting from our `c64`/`c128` (with `train/pool/` and `nets/human.bin`). Their networks come into
  Salamence only after their strength test, by January 7 at the latest, so that they don't measure against themselves. If their test in eight parts fails, they tell us.

## Next steps
1. Read the v1.6 trials (Running now, 1 and 2) and record them in LOG.md.
2. **Waits on the owner:** whether v1.5 goes on the ladder although rule (b) is not met by its wording. README.md and [HANDOFF.md](HANDOFF.md) are **not yet updated** for v1.5; if it goes, add both and message the integrator.
3. Report ladder results of v1.2/v1.3/v1.4 (and v1.5) to the owner.
4. v1.6 and on, in this order (each needs a freshly drawn locked set from `tools/heldout.py`, played by the older version too):
   1. preview network fine-tuned on honest first positions of ladder games (recipe `engine/tools/look/` on `claude/cool-planck-6y2thk`; ask Dragonite's session before using their network);
   2. a cheaper wide network, so battles can use it (`a128` judges 10% [5, 15] better than `b64` at twice the cost). Not tried yet: 8-bit weights, teaching a narrow
      network from the wide one, wide only at the root;
   3. why results against Tyranitar v1.10 fall in later rounds (62.3 to 57.6), and our memory weights.
   - **No self-play of our own for now** (DECISIONS D31). Small rounds only if the three items run dry, after telling Garchomp; if their test fails, our own rounds go on.
5. Ask the owner before putting v1.6 or later on the ladder.

## Open questions and known faults
- v1.4 and v1.5 answer illegally when our own Zoroark's disguise merges two Pokémon in the tracker (repaired for v1.6 only; needs a Zoroark on our team).
- Target (65% against each) not met; v1.4 about 62% on the first locked teams, v1.5 61.1% on `final2` against the newest two.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s1..s18.rec(.val)`: self-play, 50,000 games a shard (s1-s6 by r8, s7-s12 by `a64`, s13-s18 by `b64`) | 24 GB | `bin/gen`, command below; about 20 min a shard on 4 cores, about 6 h in all |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on (`c64.pt` and `c128.pt` are pushed in `nets/round10/`, the others are not) | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/w/repro` (the hunts), `S/w/look`, `S/w/v16` (trial inputs, output, `look_*.bin`), `S/w/v15/final2` (match logs) | 200 MB+ | rerun; see Running now |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.gen.sh`, `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh`, `v16.*.sh` are written out here; `repro.sh`, `hunt.sh` were for the illusion fault; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

Pushed: the networks of round 10 (`nets/round10/`, with the weights of `c64` and `c128`), the self-play team pools without names (`train/pool/`, see its README) and `nets/human.bin` (commit `9bc6b134f`). The data for the ladder models and the live memory files are not in the repository (names).

## How to work on it
From `salamence/`. CPU only; 4 cores; AMX makes the network several times faster. Rust 1.97, Node 22.
- Build: `RUSTFLAGS="-C target-cpu=native" cargo build --release --bins` (about 3 min).
- Match of two networks at equal steps: `target/release/arena sal:A.bin:S sal:B.bin:S PAIRS 4 SEED teams/dev.txt same`, with `S=steps=48:mine=14:theirs=14:inner=5:floor=1`.
- Self-play, one shard `$k` by network `$NET` (seed 1500+k); first `gunzip -k train/pool/*.gz`:
  `target/release/gen $NET train/pool/train_all.txt sp/s$k.rec 50000 4 $((1500+k)) other=nets/human.bin other=nets/ladder.bin more=train/pool/own.txt:0.12 more=train/pool/lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8`
- Training: `cd train && python train.py tables.json OUT --data sp/s7.rec sp/s7.rec.val ... --init X.pt --lam 1 --net big:64:2:2 --steps 12000 --lr 1e-3 --every 2500 --threads 4`
  (`c64`: from `b64.pt`, shards 7-18. `c128`: `--net big:128:3:4 --steps 16000` from `a128.pt`, same shards). Carry on an interrupted run with `--start STEP`, `--init` the last network and another `--seed`.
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
