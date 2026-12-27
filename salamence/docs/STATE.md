# Salamence: state

Updated: 2026-12-27 08:02 UTC
Branch: `claude/determined-brown-qly6k4` · Folder: `salamence/` · Session: "Stockvish Salamence"

## In short
A third VGC doubles engine (Reg M-D only) beside Dragonite and Tyranitar. v1.4 is on the ladder. v1.5 (two new networks) is frozen and in its
first test. Next: if that test passes, the final match on the locked teams `teams/final2.txt`. Then, if both pass, ask the integrator to put it on the ladder.

**Goal (owner's brief):** beat each of Dragonite v1.5 and v1.6, Tyranitar v1.2 and v1.3, in closed-sheet games in real Showdown, 2 s a move, 8 s preview,
same hardware, at least 65% each with the lower 95% bound above 60%, over 2,000+ paired games each on teams never trained or tuned on. **No version has met it.**

**Constraints:** Reg M-D only. No Showdown logins or live games by this session (only the integrator runs ladder accounts, after the owner approves).
No spending without the owner's yes. Opponents' names never in the repository. No edits to other projects' folders. Push only to this branch.
A version number is given only after its tests pass, and never changes.

**Owner's standing requests:** carry v1.5 through tests, ladder and ladder results; report v1.2/v1.3/v1.4 ladder results; keep going through v1.10.
The owner approved the shared memory for v1.4. v1.5 may go on the ladder if it passes; from v1.6 ask before each switch.

## Versions
| Version | State | Build from | Settings, network files (sha256 start) | Evidence |
|---|---|---|---|---|
| v1.5 | candidate, under test | `79534031b` | v1.4's + `pvnet=own`; `nets/v15-battle.bin` 46a47ab6, `nets/v15-preview.bin` aff47bdc | not yet |
| v1.4 | on the ladder | `a2f16218e` | `SAL_SET` below without `pvnet`; `salamence.bin` 718ef566, `ladder.bin` 85158684, `habit.json` 71f3b2e9 | level with v1.3 against engines |
| v1.3, v1.2 | on the ladder (mixed) | `c281c1019`, `975289046` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |
| v1.1, v1.0 | replaced | `58886938b`, main `a23de0de` | [HANDOFF.md](HANDOFF.md) | [LOG.md](LOG.md) |

v1.5: `SAL_SET="floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own"`.
Player spec and the shared memory: [HANDOFF.md](HANDOFF.md), v1.4. `nets/` are found from the folder the program was built in.

## Running now
`S` = `/tmp/claude-0/s/536001202522/scratchpad`, a scratch folder that dies with the machine.

### 1. Simulator match, v1.5 against v1.4 (rule (a))
- Frozen source `79534031b`. This machine, 4 threads, started about 07:13 Dec 27, expected end about 08:15. **No result at the time of writing.**
- From a clone at `79534031b` (`S/v15.build.sh` does the same):
```
cd salamence && RUSTFLAGS="-C target-cpu=native" cargo build --release --bins
Q="steps=48:mine=14:theirs=14:inner=5:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pv=1500"
target/release/arena sal:nets/v15-battle.bin:pvnet=own:$Q sal:nets/salamence.bin:$Q 1800 4 9301 teams/dev.txt
```
- Output: `S/w/v15t/logs/arena.v15_v14.9301.log`, one line at the end (no partial output, does not resume). Not pushed; put the line in LOG.md.
- **Rule (set 20:07 Dec 26):** v1.5's 95% interval clear of 50%. If not, v1.4 stays on the ladder.

### 2. Not started: final match on `teams/final2.txt` (rule (b)), right after 1 if (a) holds
- **Rule:** at least v1.4's 715 wins of the same 1,200 games (Dragonite v1.9 362, Tyranitar v1.10 353; `match/results/v1.4/fresh/`), without faults. Failing it, v1.4 stays.
- On this machine: `S/v15.final2.sh "learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own" 6 dragonite19 tyranitar110`
  (engine built from `79534031b` in `S/w/v15rel`; harness and `match/sal.sh` of commit `69a46be70` in `S/w/arena`; output `S/w/v15/final2`).
- About 4.5 hours; two processes fill the 4 cores, run nothing heavy beside it. Resumes when started again. Stop between matches: create `S/v15.stop`.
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

### 3. Ladder (other machine, run by the integrator)
- v1.2, v1.3, v1.4 shuffled with Team S snow until each has 250 games, then Team A Fake Out. Counted from `ladder/games.json` on main,
  games from 11:01:44 Dec 26, read about 08:00 Dec 27 (latest game 07:54):

| Version | Won of played since | Expected by rating | Whole round so far |
|---|---|---|---|
| v1.2 | 34 of 55 | 37.1 | 145 of 250 (round complete) |
| v1.3 | 41 of 60 | 39.3 | 75 of 125 |
| v1.4 | 38 of 61 | 39.9 | 38 of 61 |

- Not separated yet. No rule for reading it was recorded.

### 4. Other projects
- Garchomp's session (`claude/youthful-thompson-ap1qo2`) will send a preview comparison using `c128` and its score on their 3,000 truth positions (mid-morning Dec 27).

## Next steps
1. Read match 1; record it in LOG.md; if (a) holds, run match 2 and read it by rule (b).
2. If v1.5 passes: give it its number, add its section to [HANDOFF.md](HANDOFF.md), message the integrator to put it on the ladder.
3. Report ladder results of v1.2/v1.3/v1.4 (and v1.5) to the owner.
4. v1.6 and on (candidates, each needs a freshly drawn locked set from `tools/heldout.py`, played by the older version too):
   - make the wide network cheaper so battles can use it (`a128` judges 10% [5, 15] better than `b64`, at twice the cost);
   - fine-tune the preview network on honest first positions of ladder games (recipe `engine/tools/look/` on `claude/cool-planck-6y2thk`; ask Dragonite's session before using their network);
   - check whether `ladder.bin`'s policy suffers from information that came out later;
   - why results against Tyranitar v1.10 fall in later rounds (62.3 to 57.6), and our memory weights (also in sets against Dragonite);
   - more self-play rounds, while each still gains; hidden sets with closed sheets.
5. Ask the owner before putting v1.6 or later on the ladder.

## Open questions and known faults
- Target not met; best on the first locked teams about 62%.
- `ladder.bin`, `habit.json` were judged partly by our own network and picked on data they were measured on (LOG).
- Damage estimates still wrong in cases Ditto's session listed (LOG, "For a next version"); some were corrected in v1.2.

## Only on this machine
| What | Size | How to remake |
|---|---|---|
| `S/w/v15t/sp/s1..s18.rec(.val)`: self-play, 50,000 games a shard (s1-s6 by r8, s7-s12 by `a64`, s13-s18 by `b64`) | 24 GB | `bin/gen`, command below; about 20 min a shard on 4 cores, about 6 h in all |
| `.pt` checkpoints in `S/w/v15t/nets` and `S/data/nets` (r8, `human`, ...), needed to carry training on | 1-3 MB each | retrain; without the older data the early ones can't be made identically |
| `S/data/nets/human.bin` (from games between people, `other=` in self-play) | under 1 MB | `bin/human` + `train/train.py` on VGC-Bench logs; hours |
| `S/data` human logs and records | 5 GB | download the VGC-Bench logs again, then `engine/tools/logs/` and `bin/human` (`S/data/ing.sh`) |
| `S/data/train_all.txt`: 9,552 teams (9,349 ladder, the rest from the generator), 592,086 lines. Its headers hold people's names: don't commit it | 9 MB | exact command not recorded |
| `S/w/v15t/lad.txt`: 1,621 ladder opponents' teams, none with a locked or development six | 1.5 MB | `S/v15.pool.py` on ladder games with sets filled in (as `engine/tools/logs/fill_closed.js`), at most 4 versions of a six |
| `S/w/v15t/own.txt`: our 22 teams | 24 KB | copy our teams from `teams/` |
| `S/w/v15t/tables.json` | 170 KB | `target/release/tables tables.json` |
| `S/bin`, `S/w/v15rel`, `S/target-*`: builds | about 2 GB | `cargo build` from the commits above; minutes |
| `S/w/{d19,t110,v15,arena,v17,t16,t12,...}`: worktrees of the engines' versions, `S/w/sd` Showdown (`6b6a5c7b`) | GBs | `versus/setup.sh W name=commit...` (`match/ref.sh` runs a match in them, it does not make them) |
| `S/py/venv`: PyTorch 2.16.0 CPU, numpy 2.5.5 | 1 GB | `python3 -m venv`, `pip install torch numpy` |
| Scripts `S/*.sh`, `S/*.py` | small | not needed: `v15.gen.sh`, `v15.train.sh`, `v15.arena.sh`, `v15.build.sh`, `v15.final2.sh` are written out here; `v15.chain/after/c128*/stop6/wait` only sequence them; `lad.v.sh`, `lad.mix.py` count ladder games; `ens.py` compares networks' held-out loss |

The networks of round 10 are pushed (`nets/round10/`). The data for the ladder models and the live memory files are not in the repository (names).

## How to work on it
From `salamence/`. CPU only; 4 cores; AMX makes the network several times faster. Rust 1.97, Node 22.
- Build: `RUSTFLAGS="-C target-cpu=native" cargo build --release --bins` (about 3 min).
- Match of two networks at equal steps: `target/release/arena sal:A.bin:S sal:B.bin:S PAIRS 4 SEED teams/dev.txt same`, with `S=steps=48:mine=14:theirs=14:inner=5:floor=1`.
- Self-play, one shard `$k` by network `$NET` (seed 1500+k):
  `target/release/gen $NET train_all.txt sp/s$k.rec 50000 4 $((1500+k)) other=human.bin other=nets/ladder.bin more=own.txt:0.12 more=lad.txt:0.25 odd=30 full=0.3 td=0.75 steps=24 mine=12 inner=5 extra=2 fsteps=6 fmine=8`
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
