# Garchomp: state

Updated: 2026-12-27 09:25 UTC
Branch: `claude/youthful-thompson-ap1qo2` · Folder: `candidate/` · Session: the Garchomp builder ("Stockvish Engine - Garchomp")

## In short
Garchomp is the attempt to build the strongest VGC doubles bot. **No stronger bot exists yet:** two levers failed their tests (49.3 ± 2.4 and 51.06 ± 2.01), and averaging judges at preview was dropped too (−0.40 ± 0.92).
**The plan since Dec 27, 08:05** ([`SWARM.md`](SWARM.md)): the owner wants the best bot by Jan 8 to 14, better than the newest Salamence at the least; the aim and the six bars are unchanged. The way there is far more self-play on helper machines (cloud sessions, at most eight). Two failed levers no longer stop the work; failures are still written down as failures.
**Now:** two helpers test whether training in eight separate parts works; here a queue runs by itself (habit reader, count (b), the switches' trial).
**Next:** read the helpers' result by its rule and send it to the manager; six more helpers start only after the manager has seen it.

## The brief (a summary; the owner has the exact text)
- Build the strongest VGC doubles bot possible: beat every engine we have, beat people, hold up against opponents who study it, first meeting and fiftieth, best of one and three, open and closed team sheets. Sound normal play by default, adapting on evidence. Measure how close to "unbeatable" it gets and say what is open. Any architecture. If the repo disagrees with the brief, the repo wins.
- Phase 1 a plan (approved by the manager). Phase 2: one lever at a time, best reachable gain first; keep-or-drop rule written before each test; leads from the simulator, decisions from real Showdown at full time (paired, sides swapped, fresh seeds, 95% intervals, at least 600 games); replay the winner of a many-way comparison on new seeds; judge networks by games, never by training loss; keep teams nothing is tuned on; log every experiment, failures too; a fresh session tries to break each claimed gain (ask the owner before starting it); two failed levers in a row: stop and report the real ceiling.
- **Done** means all six bars with the same settings, run once on a frozen build: (1) beats frozen latest Dragonite, Tyranitar, Salamence, Metagross, open and closed sheets, 2,000+ games each, lower end above 50% in all eight, goal 60%, never trained or tuned against those versions; (2) at most 55% for an exploiter with an exact copy and for one that adapts over many games; (3) clearly beats its non-adapting twin against returning opponents and players with habits, loses nothing against strangers; (4) at least as good as our best engine against human-like and simple players; (5) beats our best engine on the real ladder, same team, shuffled over the same hours, 500+ games each, best of three too; (6) no illegal moves, fallbacks, timeouts, crashes; one core a game, 1 to 3 s a move, preview under 8 s.
- **Rules:** own folder and branch only; the owner chooses the name; ask the owner before public Showdown play, spending, hardware, extra sessions, pull requests, merging to main, changes to goals or the final test. Ladder builds go through the integrator, only on accounts registered as bots, never tournaments. No player names, chat or raw replays in the repo. Report at milestones in plain words, bad news first; "not shown" is a result; never round up.

**Who decides:** the session "Garchomp manager" (branch `claude/garchomp-manager`, `garchomp-manager/`) runs development for the owner; its plan approvals and keep-or-drop decisions count as the owner's. Only the owner approves what is listed above. Message the manager before each test (the rule), after each result (commit, log path, exact command, raw per-pair files) and when blocked. The Salamence session makes networks and Salamence releases; its new networks are for measuring only, ask before one goes into another engine. The integrator does ladder builds and merges.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| Salamence v1.4 | the base (not ours) | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `candidate/match/base.sh` (`s14`); `salamence.bin` sha256 `718ef566b22bdb42e38eeb5b409ed161097985e55d0f5fc9d855b63fb6ab5ee8` | 51.9 [49.3, 54.6] v Metagross v0.2 |
| Salamence v1.5 | frozen Dec 27 07:12; becomes base and an opponent if it passes its own test (no result at 08:00) | Salamence's branch | v1.4 with `c64` in battle, `c128` at preview | `c128` v `c64` at 1 s: 49.3 ± 2.2 (Salamence's log, not checked by us) |
| Lever 1 (plan for an opponent who can't see our sets) | dropped | in the lab | `blind=0.3:bback=1` | 49.3 ± 2.4 |
| Lever 2 (judge taught from finished games) | dropped, stays dropped | | `candidate/nets/J0.bin` sha256 `3ce4868f3593a95e535b82de7e240107723f1442cbd157a12fbf5dbcf979bcbd`; the one tested was `J0.5` | `J0.5` 51.06 ± 2.01 |

Bar odds as last given (bars 1 to 6): 1%, 5%, 5% (20% if built for it), 75%, 5%, 50% ([`CEILING.md`](CEILING.md)).

## Running now
The manager's order here: check 2 step 2 (running since 09:08), count (b), switches' trial, switches; `after2.sh` does all but the last. Copies: [`../lab/queue/`](../lab/queue/README.md); set `S` in them to your own scratch folder. All commands below run from `candidate/lab`, `R=w/mg/salamence/nets/salamence.bin`, `M=w/mg/metagross/nets/metagross.bin`, `D=w/mg/metagross/teams/dev.txt`, `N` = a folder with Salamence's round-10 networks (see "Only on this machine"), `J=../nets/J0.bin`. Binaries: build line under "How to work on it".

**1. Two-helper test**, on two other machines (cloud sessions "Garchomp helper 1" and "2"). Branches `claude/garchomp-helper-1` (trains in one place) and `claude/garchomp-helper-2` (in eight parts); each is one commit that is replaced each time; read `swarm/status.txt` there. Expected end about 14:00 UTC Dec 27.
- Scripts and instructions: [`../lab/swarm/`](../lab/swarm/HELPER.md); one command a helper: `test.sh ROLE W MYBRANCH OTHERBRANCH`, resumable.
- Both make the same 350,000 games by `c64` (shards 101 to 135, 10,000 each; shard number = seed) and train from `a64`: 12,000 steps in one place, or 8 parts of 1,500 steps with an exchange every 250.
- Rule, by the *share of the gain kept*: works at 75% or more with the lower end above 50%; doesn't work below 50%; between: one repair (exchange every 100 steps). Also 16,000 quick games apart against together, not clearly below 50. If training in one place shows no gain, the test says nothing. ([log](LOG.md), "Two helpers")
- Also to report: games a second, disk, restarts, usage allowance an hour.
- **The first helper 1 had no matrix unit (AMX) in its processor and was replaced at 09:19.** Cloud machines differ; expect this again when six more start.

**Done: preview check** (09:08): averaging on `c128` −0.40 ± 0.92, dropped; no ladder model +0.56 ± 1.09, not shown, back of the queue; `c128` against v1.4's network +1.07 ± 1.04, Salamence's gain. Raw: `../results/phase1/preview/l25.txt`.

**2. Check 2 step 2**, running in `after2.sh`. Habit reader on (`read`) and off (`base`) against players with one habit; no clock. Binary `cl` from `lab/src/bin/cl.rs`, `lab/src/fixed.rs` at commit `470a2297c`. Resumable by run (`.done` files; step 1's 36 base runs are reused).
```
BIG=1 bash habits.sh base OUT <path>/cl; BIG=1 bash habits.sh read OUT <path>/cl; python3 habits.py OUT    # 216 .done files
```
- Seeds, set in `habits.sh`: habit k (0 to 9), run r: `9000+10k+r` for r < 10, else `20000+100k+r`. Eight habits 900 games each, controls 0 and 9 1,800, both arms. (`queue/habits_big.sh` is the same with this machine's path.)
- Rule: dropped if the mean gain over the eight isn't clear of zero or is under 2 points; dropped or repaired if a control loses with its upper end below zero; else built into the base, for bar 3 only. ([log](LOG.md), "Check 2", "Changes to two rules")

**3. Count (b)**, queued: do people keep the plan that won? Tools at commit `1e7cc62ba`. No seed for the data (public replays); `people.py` redraws with a fixed seed.
```
python3 people_fetch.py DIR 4000 ../../ladder/bo3.json 1000     # only if DIR is lost; about 45 min
python3 people_prep.py DIR ../../engine && people DIR/events.txt DIR/teams.txt $R DIR/fore.txt 4 && python3 people.py DIR > DIR/people.out
```
- Holds only if, after a win, among people: plan kept more than 32% (lower end) and more than v1.4's corrected forecast (lower end), G at least +1.0 with both judges and E at least +1.0 (G = 4.8 x kept - 2.0 x not kept, second judge 4.5 and 2.1; E = 7.6 x (kept - v1.4's chance)); same signs against our bots; counting every player the same too. Otherwise treated as a fail: no new sets. Totals only go to the repo. ([log](LOG.md), "Rule for (b)", "Two points ... made exact")

**4. Switches' trial**, queued: faults and speed only, plus the reader on made-up results. `many` from commit `95d32bf6b` (its reader `many.py` changed once more since, last commit that touched it), not yet run on real games. `L=w/mg/salamence/nets/ladder.bin`
```
many 100 $D try100.txt 200 4 7001 $N/b64.bin $N/a64.bin $L; many 400 $D try400.txt 50 4 7002 $N/b64.bin $N/a64.bin $L; python3 many.py --sim 40
```

**5. Switches' first run**, not started. When the trial behaves: 4 h at 100 steps (about 68,000 games), then 4 h at 400 steps (about 17,000), then tell the manager it runs. **Seeds not chosen yet: new ones, not 7001/7002.**
```
many 100 $D run100.txt PAIRS 4 SEED $N/b64.bin $N/a64.bin $L     # then 400 ... run400.txt; SECS=14400 stops it after 4 h
python3 many.py run100.txt run400.txt
```
- Base `b64`, control `a64` (`c64` is v1.5's battle network). The run counts if, in the first half (100 steps), `a64` or "a third fewer steps" is clearly below zero (95%), neither is clearly above it in either half, and neither empty switch is clear of it at 99% in either half. Both controls are reported whichever carried the run. Time is priced by "a third fewer steps" of the same half; where that isn't clearly below zero, slower switches pay the dear end of its interval and faster ones get nothing. `many.py` does all this. A switch goes on if its time-corrected gain has its lower end above zero in one half, is above zero in both and at least +0.4 on average.
- Survivors go to a second run **on our own new network** (`ONLY=<hex mask>`, each on at 0.5, new seed; the mask always gets `7<<28` added: "a third fewer steps" and both empty switches), **only whose numbers may be quoted**; those clear of zero form one bundle (`ON=<mask> MS=1000`): 4,400 games at one second, lower end above 50, otherwise a failed lever. ([log](LOG.md), "All switches in one run", "Four decisions")
- Limits: `b64` is `c64`'s parent, and a gain must still be shown on the network we would play with. `a64` is a weaker control than `b64` was, hence the second one beside it (agreed with the manager, 08:02; log, "The controls of the switches' run, final rule"). No other change after the trial, apart from faults.

## Next steps
1. Check 2 step 2, count (b), the switches' trial: read each by its rule, log, push the raw files, tell the manager. Then start the switches' first run.
2. Two-helper test: the same. If it works and the manager agrees: six more helpers, then 6 million games in three lots of 2 million, each played by the network trained on the lots before. If not: tell the manager and Salamence at once.
3. **Kill point, Dec 29:** 8,000 games at one second, two network sizes, only picks (stops if both upper ends are under +0.5); 16,000 games on new seeds decide, lower end above 50.
4. **By Dec 30:** bring [`FINAL_TEST.md`](FINAL_TEST.md) up to date (newest engines, hours on eight helpers, what was tuned on what, the starting network said openly); count fresh teams since Dec 25 and reserve the final test's set first.
5. **About Jan 5 to 7:** strength test against the newest Salamence that has passed its tests: real Showdown, 2 s, 8,000 paired games, lower end above 50, at most two tries.
6. **About Jan 8:** freeze; then the final test.
7. If count (b) holds (agreed): check 1's tool on real people's previews.
8. Tell the ladder people: 9,671 of 13,950 listed public best-of-three replays have a bot in them (Salamence knows).

**Agreed with Salamence** (08:08 and 08:43): we may train on from `c64`/`c128` and say so; it leaves self-play to us and takes nothing of ours before our strength test or Jan 7.
**Usage allowance is shared by all sessions:** one or two reading agents at a time, no fan-out while helpers run.

**Waiting on the owner**
- Accept or change [`FINAL_TEST.md`](FINAL_TEST.md); needed by Jan 7, the manager asks.
- Copies of our older engines inside the bot (builder's advice: no). A measurement against about ten strong players. The engine's name.
- Not allowed without a new word from the owner: money, rented hardware, more ladder play, pull requests, merging.

## Standing rules
- Frozen versions are met only in the final test and never in anything fitted: no v1.4 replies, no frozen Metagross network n122. Older Metagross n76, older Salamence and Dragonite v1.8 are allowed.
- On/off tests of base changes use Salamence v1.3's settings on both sides, then a check with v1.4's.
- A candidate's first Showdown match uses the 6.8 s preview. Any match rule is sent before its first game. `J0.5` stays dropped.
- No two timed matches share cores and nothing computes beside a timed one. No test cut short, one look. After a restart only unfinished pairs are replayed (check half-written last lines). Log times from `date -u`.
- To show 3 / 2 / 1 points takes about 2,000 / 4,400 / 17,500 games.

## Open questions and known faults
- How far off the move we play is from the best one was never measured; the proposal for it was withdrawn (it failed on made-up data). `lab/src/bin/arms.rs`, `arms.py` are unused.
- Anything against strong people is untested. Every network is about 14 points off perfect knowledge on who wins; that isn't known to be reachable.
- `lab/src/bin/many.rs` and `many.py` were changed at 08:01 and have run on no real games. `after2.sh` builds `many` and `people` first; a failed build stops the whole script (see `build.out` in the scratch folder).

## Only on this machine
Scratch folder of the session (`S` in the queue scripts). Sizes on Dec 27.

| What | Size | To get it again |
|---|---|---|
| `rep/p.jsonl`, `b.jsonl` (3,979 and 1,000 public replays: teams, plans, results; players as salted numbers) | 19 MB with the rest of `rep/` | `lab/people_fetch.py`, about 45 min, not the identical set. **Must not be pushed** (the second file holds names) |
| `r10/*.bin` | 7.9 MB | `salamence/nets/round10/` on `claude/determined-brown-qly6k4`, commit `5a3d13118` |
| `n76.bin` (older Metagross network) | 1 MB | from git commit `242be4308` |
| `w/mg` (linked as `lab/w`) | 765 MB | `candidate/lab/setup.sh` (Metagross at `5e12f1177` plus `lab/metagross.patch`, current) |
| `vs/` (release worktrees and Showdown setup) | 4.6 GB | see Matches below |
| `sal/`, `judge/` (lever 2's data and old judges) | 1.8 GB, 70 MB | not needed |
| `target/`, built binaries | 399 MB | build command below |

## How to work on it
Hardware: 4 cores, no graphics card.
- The queue on this machine: `bash S/night6.sh` (skips finished steps), `bash S/after2.sh`. On a new machine run the commands under "Running now" instead.
- Set up the lab: `candidate/lab/setup.sh` (from a fresh clone; `lab/w` must not exist).
- Build: `cd candidate/lab; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=<dir> cargo build --release --bin NAME`
- Matches in real Showdown: `candidate/match/base.sh W A B PAIRS OUT` (needs AMX). `W` is made by `versus/setup.sh` plus built worktrees of d18 `47d7aeb9d`, m02 `7c52c5f27`, s12 `975289046`, s13 `c281c1019`, s14 `a2f16218e`.

## What to read
- [`LOG.md`](LOG.md): every rule, result and correction, oldest first.
- [`DECISIONS.md`](DECISIONS.md): what was decided, why and by whom.
- [`CEILING.md`](CEILING.md) (sources in [`CEILING_SOURCES.md`](CEILING_SOURCES.md)): the ceiling report.
- [`FINAL_TEST.md`](FINAL_TEST.md): the proposed final test. [`LADDER.md`](LADDER.md): first ladder build (none yet).
- [`PLAN.md`](PLAN.md), [`EVIDENCE.md`](EVIDENCE.md): the Phase 1 plan and its numbers, partly history.
