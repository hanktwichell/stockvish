# Garchomp: state

Updated: 2026-12-27 08:03 UTC
Branch: `claude/youthful-thompson-ap1qo2` · Folder: `candidate/` · Session: the Garchomp builder ("Stockvish Engine - Garchomp")

## In short
Garchomp is the attempt to build the strongest VGC doubles bot. **No stronger bot exists yet:** two levers failed their tests (49.3 ± 2.4 and 51.06 ± 2.01).
The base is Salamence v1.4; the owner answered the ceiling report with "keep going". Running now: the preview check (one look at 600 pairings, expected about 09:10 UTC Dec 27),
then a queue that runs by itself. Next: report the preview check to the manager against its rule.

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
The manager's order: preview check, check 2 step 2, count (b), switches' trial, switches. On this machine `night6.sh`, then `after2.sh` (replaced `after.sh` at 08:01, before that had started anything). Copies: [`../lab/queue/`](../lab/queue/README.md); set `S` in them to your own scratch folder. All commands below run from `candidate/lab`, `R=w/mg/salamence/nets/salamence.bin`, `M=w/mg/metagross/nets/metagross.bin`, `D=w/mg/metagross/teams/dev.txt`, `N` = a folder with Salamence's round-10 networks (see "Only on this machine"), `J=../nets/J0.bin`. Binaries: build line under "How to work on it".

**1. Preview check**, running. Seed 25, 600 pairings, timed, nothing else that computes beside it. Started 04:59:55 UTC Dec 27; 441 of 600 at 08:02; expected end about 09:10. Source `lab/src/bin/leads.rs` at commit `d3d4c61e9` (from the binary's build time). Resumable per pairing: same command.
```
P=$N/c128.bin; Q=pv=6800:learn=1
leads sal:$R:$Q~0.5,sal:$R:$Q~0.5@$R+$J+mg=$M,sal:$P:$Q~0.5,sal:$P:$Q~0.5@$P+$J+mg=$M,sal:$R:$Q "sal:$R:steps=100,sal:$R:steps=100|mg:$M:steps=100:floor=1" 0,mg:$M:pv=6800 $D l25.txt 600 4 25 12 0 12 $R,$R+$J+mg=$M,$P,$P+$J+mg=$M
```
- Output `l25.txt` (here `S/truth/`), **not pushed until finished; don't look before 600**. Read once: `python3 leads.py <l25.txt> 12 4 3-2,4-0,1-0,2-0`
- Ways: 0 today's (r8), 1 r8 + n122 + `J0` averaged, 2 `c128`, 3 `c128` + n122 + `J0`, 4 no ladder model.
- Rule ([log](LOG.md), "final rule", "Four decisions"): **way 3 against 2** (decides about averaging) and **way 4 against 0**: pass at 1.0 point or more, widest interval clear of zero, above nothing against each of the two opponents; dropped if the upper end is under 1.0; else not shown. Way 1 against 0 is only described; way 2 against 0 is Salamence's gain, no lever of ours. A way-4 pass must repeat on top of `c128`. Not read if the averaged or wide judge doesn't like its own plans clearly more than r8 does.
- Follows: a pass earns one repeat on new pairings, not a match. "Not shown": back of the queue, no second long run without a new reason. Odds given: 1 in 4. Result to the manager first.

**2. Check 2 step 2**, queued in `after2.sh`. Habit reader on (`read`) and off (`base`) against players with one habit; no clock. Binary `cl` from `lab/src/bin/cl.rs`, `lab/src/fixed.rs` at commit `470a2297c`. Resumable by run (`.done` files; step 1's 36 base runs are reused).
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
- Survivors alone go to a second run (`ONLY=<hex mask>`, each on at 0.5, new seed), **only whose numbers may be quoted**; those clear of zero form one bundle (`ON=<mask> MS=1000`): 4,400 games at one second, lower end above 50, otherwise a failed lever. ([log](LOG.md), "All switches in one run", "Four decisions")
- Limits: `b64` is `c64`'s parent, and a gain must still be shown on the network we would play with. `a64` is a weaker control than `b64` was, hence the second one beside it (agreed with the manager, 08:02; log, "The controls of the switches' run, final rule"). No other change after the trial, apart from faults.

## Next steps
1. Report the preview check to the manager (above).
2. Score `c128` alone on the 3,000 truth positions (10 min, no clock), for Salamence and the manager.
3. Nothing on road 1: the 13-hour match is struck (`c128` v `c64` at 1 s: 49.3 ± 2.2), there is no v1.5 v v1.4 match here either (Salamence has its own), and the question about road 1 is withdrawn from the owner. ([log](LOG.md), "Four decisions")
4. Tell Salamence and the ladder people: 9,671 of 13,950 listed public best-of-three replays have a bot in them.
5. Update `CEILING.md` if results change it.
6. If count (b) holds (agreed): check 1's tool on real people's previews.

**Waiting on the owner**
- Accept or change [`FINAL_TEST.md`](FINAL_TEST.md) (a proposal, not accepted), and which Salamence is the opponent.
- Which of roads 2 to 4 next, if any ([log](LOG.md), "Half page for the owner"; the question about road 1 is withdrawn). Until the owner writes a choice, none of them starts.
- Copies of our older engines inside the bot (builder's advice: no). A measurement against about ten strong players. The engine's name.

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
| `truth/l25.txt` (running test) | 60 kB and growing | will be pushed; else rerun, about 4 h alone on the machine |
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
