# Garchomp: state

Updated: 2026-12-28 00:46 UTC
Branch: `claude/youthful-thompson-ap1qo2` · Folder: `candidate/` · Session: the Garchomp builder ("Stockvish Engine - Garchomp")

## In short
Garchomp is the attempt to build the strongest VGC doubles bot. **No stronger bot exists yet:** two levers failed their tests (49.3 ± 2.4 and 51.06 ± 2.01), averaging judges at preview was dropped too (−0.40 ± 0.92), and so was the habit reader (+0.92 ± 0.63, needed 2).
**Bar 2 is not met by the present engine:** an opponent with an exact copy scores 65.9 ± 1.6 against it (allowed: 55), and still 58.8 ± 1.6 when it draws its moves on four kinds of turn (quick games, Dec 28).
**The plan since Dec 27, 08:05** ([`SWARM.md`](SWARM.md)): the owner wants the best bot by Jan 8 to 14, better than the newest Salamence at the least; the aim and the six bars are unchanged. The way there is far more self-play on helper machines (cloud sessions, at most eight). Two failed levers no longer stop the work; failures are still written down as failures.
**Now:** training in separate parts missed its marks twice (61%, 64% of the gain; asked 75%) and is parked. Eight times the games do make a stronger player (51.5 ± 0.45, quick games). So games are brought together on one machine: helper 1 plays ten rounds of 600,000 games (round 1: 49.8 ± 1.8 against its parent, no gain shown). Whole games are used; thin ones teach nothing. Helper 2 tests an exploiter against drawing. **Helpers 3 to 6 were created at 23:44** (the owner: "add some morehelpers.") and share the switches' full-time run with this machine.
**Next:** round 2 and the exploiter's test about 01:00 Dec 28; the switches about 05:15; **kill point late on Dec 29**.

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

Bar odds as last given (bars 1 to 6): 15%, 5%, 5% as written, 75%, 10%, 60%; better than the newest Salamence, shown by Jan 8: 40% since Salamence plans its own round, 17:23 ([`SWARM.md`](SWARM.md) and log).

## Running now
On this machine only the switches' first run. Copies: [`../lab/queue/`](../lab/queue/README.md); set `S` in them to your own scratch folder. All commands below run from `candidate/lab`, `R=w/mg/salamence/nets/salamence.bin`, `M=w/mg/metagross/nets/metagross.bin`, `D=w/mg/metagross/teams/dev.txt`, `N` = a folder with Salamence's round-10 networks (see "Only on this machine"), `J=../nets/J0.bin`. Binaries: build line under "How to work on it".

**1. Two-helper test**, on two other machines (cloud sessions "Garchomp helper 1" and "2"). Branches `claude/garchomp-helper-1` (trains in one place) and `claude/garchomp-helper-2` (in eight parts); each is one commit that is replaced each time; read `swarm/status.txt` there. 
- Scripts and instructions: [`../lab/swarm/`](../lab/swarm/HELPER.md); one command a helper: `test.sh ROLE W MYBRANCH OTHERBRANCH`, resumable.
- Both make the same 350,000 games by `c64` (shards 101 to 135, 10,000 each; shard number = seed) and train from `a64`: 12,000 steps in one place, or 8 parts of 1,500 steps with an exchange every 250.
- Rule, by the *share of the gain kept*: works at 75% or more with the lower end above 50%; doesn't work below 50%; otherwise one repair, the fading run below, by the same marks. Also 16,000 quick games apart against together, not clearly below 50. If training in one place shows no gain, the test says nothing. ([log](LOG.md), "Two helpers")
- Also to report: games a second, disk, restarts, usage allowance an hour.
- **Read at 12:07: not passed, "between".** Share kept 61% [46, 75]; 16,000 quick games 49.70 ± 0.64. Raw: `../results/phase1/swarm/`.
- **The repair (fading momentum) missed too, read 12:37:** 64% [53, 75], quick games 50.7 ± 0.9 against one place.
- **Eight times the games (13:36): passes**, 51.5 [51.0, 52.0].
- **Thin games (14:48): missed outright**, −4% [−29, 15] of the gain.
- **`together` against its parent (14:17): 51.3 ± 0.6**, round 1 may start. Helper 2 makes games again: `rounds/make.sh W MYBRANCH 5001 5060` with `LEAD`, `AFTER=send.sh`, packed in `W/out`, nothing sent as long as `W/store.txt` doesn't exist; done about 17:45.
- **Running since 14:52 on helper 1: ten rounds**, from the top of the repository: `KIND=whole AFTER="bash $PWD/candidate/lab/rounds/round.sh" bash candidate/lab/rounds/make.sh W MYBRANCH 1001 1700`; a round about 4 hours alone, 2 with helper 2. `rounds.txt` on its branch: one line a round (number, shards so far, shards in the window, parent, network, score, on or worse). Rule and seeds: log, "Ten small rounds on two machines".
- **Training games travel on the helpers' own branches** (the owner, Dec 28: "just make a branch instead of a new repo"; a draft release and deleting branches are refused to these sessions). `rounds/store.py` with `own:W:N`: files wait in `swarm/games/` on `claude/garchomp-helper-N`, what has arrived is listed in `swarm/taken.txt` on helper 1's branch. Helper 1 takes them in from round 4 (`W/store.txt`: `own:/root/swarm:1 whole`), helpers 3 to 6 make them with `rounds/games.sh W MYBRANCH N FIRST LAST` (shards 6001, 7001, 8001, 9001 up). At the end `store.py own:W:N clear` on each machine. The owner may delete the empty `claude/garchomp-games-trial-1` and `-2`. **These branches can weigh 100 MB or more: read a status with `gh api "repos/hanktwichell/vgc-engine/contents/swarm/status.txt?ref=BRANCH" -H "Accept: application/vnd.github.raw"`, not with a fetch.** Log, "Changed before use".
- Parked: `swarm/third.sh` (the separate test of training apart), only if the owner refuses games on GitHub. `../lab/big/` is the older plan with eight machines, not used now.
- **The first helper 1 had no matrix unit (AMX) in its processor and was replaced at 09:19.** Cloud machines differ; expect this again when six more start.

**Done: preview check** (09:08): averaging on `c128` −0.40 ± 0.92, dropped; no ladder model +0.56 ± 1.09, not shown, back of the queue; `c128` against v1.4's network +1.07 ± 1.04, Salamence's gain. Raw: `../results/phase1/preview/l25.txt`.

**Done: check 2 step 2** (09:35): the habit reader gains +0.92 ± 0.63 over eight habits, rule asked for 2: dropped. Raw: `../results/phase1/habits/`.

**Done: count (b)** (09:37): fails; people repeat a winning plan 38% of the time against 25% expected by v1.4, worth +0.99 [+0.54, +1.45] points a preview by one measure and +0.43 to +0.60 by the other; asked was +1.0 on both. Totals: `../results/phase1/people/people.out`.

**2. Switches' first run**, since 09:41 UTC Dec 27, end about 18:00. All switches at once, 34,000 pairs at 100 steps (seed 7011), then 8,500 at 400 (seed 7012). Resumable, same command: `bash candidate/lab/queue/switches1.sh` (needs `S/many1` built from `lab/src/bin/many.rs` and `N/b64.bin`, `N/a64.bin`). Output `S/many/run100.txt`, `run400.txt`; **one look, when both are complete**: `python3 many.py run100.txt run400.txt`.
- The trial went through without faults (log, "Switches: trial through").
- Base `b64`, control `a64` (`c64` is v1.5's battle network). The run counts if, in the first half (100 steps), `a64` or "a third fewer steps" is clearly below zero (95%), neither is clearly above it in either half, and neither empty switch is clear of it at 99% in either half. Both controls are reported whichever carried the run. Time is priced by "a third fewer steps" of the same half; where that isn't clearly below zero, slower switches pay the dear end of its interval and faster ones get nothing. `many.py` does all this. A switch goes on if its time-corrected gain has its lower end above zero in one half, is above zero in both and at least +0.4 on average.
- Survivors go to a second run **on our own new network** (`ONLY=<hex mask>`, each on at 0.5, new seed; the mask always gets `7<<28` added: "a third fewer steps" and both empty switches), **only whose numbers may be quoted**; those clear of zero form one bundle (`ON=<mask> MS=1000`): 4,400 games at one second, lower end above 50, otherwise a failed lever. ([log](LOG.md), "All switches in one run", "Four decisions")
- Limits: `b64` is `c64`'s parent, and a gain must still be shown on the network we would play with. `a64` is a weaker control than `b64` was, hence the second one beside it (agreed with the manager, 08:02; log, "The controls of the switches' run, final rule"). No other change after the trial, apart from faults.

## Next steps
00. **Full-time run on five machines** (log, "The full-time run on five machines"): this machine pairs 0 to 3679, helper 3: 3680 to 5259, helper 4: 5260 to 6839, helper 5: 6840 to 8419, helper 6: 8420 to 9999 (`swarm/pairs.sh W MYBRANCH FIRST LAST`, results `swarm/pairs.FIRST.txt` and `slow.FIRST.txt` on branches `claude/garchomp-helper-3` to `-6`). When this machine has all of 0 to 3679, stop `many2` here; join with `swarm/join.py` (each pair only from the machine its range belongs to), then `full.py` once. After that this machine is free: build the fault check of our build (Zoroark repair e8ad27070, a95bbd37d) and bar 3's habit half, and hand them to helpers.
0. **Switches, first run read 17:43 (counts; four go on, leads only).** Now running: the full-time run in two arms (`lab/queue/switches2.sh`, 10,000 pairs at one second, seed 7013, about 29 hours, out: `S/many/full.txt`, `slow.txt`; rule in the log, "The full-time run: the manager's design"). It replaces the 400-step second run named above. Check time after 200 pairs with `full.py --time`; read once with `full.py`; then 8,000 games on our own network. Nothing else computes beside it.
0b. **Exploiter with a copy, read 00:45 Dec 28:** 65.9 ± 1.6 against us when we always play the likeliest move, 58.8 ± 1.6 when we draw on four kinds of turn; drawing costs 3.4 [1.0, 5.8] against one that doesn't listen. Counts, drawing goes on; bar 2 (55) not met. Second step: 4,000 pairs, seed 7602, `swarm/copy2.sh W MYBRANCH FIRST LAST`: helper 2 plays 0 to 2059, this machine 2060 to 3999 after its part of the full-time run. Join, read once with `exploiter.py FILE 4000`: a lead if the highest level is at 53 or less with its upper end below 55.
0c. **Price of drawing** (log, same name): 20,000 pairs at 400 steps, seed 7603, `swarm/price.sh W MYBRANCH FIRST LAST`, helpers 7 (0 to 9999) and 8 (10000 to 19999), started through `swarm/ready.sh`; read once with `price.py`. Out if it loses more than 1 point.
1. Round 1 read at 20:00: 49.8 ± 1.8 against its parent, goes on; training 46 minutes, nothing changed for round 2 (34 GB, 60 to 70 minutes expected). Round 2 read 00:45 Dec 28: 50.3 ± 1.9, goes on, training 43 minutes. Round 10 ends about 19:30 on Dec 28 with five machines, 15:00 on Dec 29 on helper 1 alone. Loss on unseen games better by 0.00065 (a) and 0.00147 (b), both clear of zero (`lab/rounds/loss.py` runs on helper 1 after every round). Odds of the kill point 47%.
2. After round 5 one look for drift (8,000 quick games against `c64`; can only stop). After round 10 the wide network once, for preview only, from `c128`.
3. **Kill point, result late on Dec 29 if split over seven machines:** the network still playing after round 10 against `c64`, 16,000 games at one second (`../lab/big/match.sh`, seeds from 40000), lower end above 50; after half it may stop for failure only (upper end under +0.5). Before or after it: the switches' second run on that network.
4. **Dec 30 and Jan 3:** [`FINAL_TEST.md`](FINAL_TEST.md) is at its fifth version (Dec 27, 16:20); check the newest engines again, count fresh teams, reserve the final test's set first. If games go through a draft release, `store.txt` must name the repository `hanktwichell/vgc-engine` (the new name is refused from here).
5. **About Jan 5 to 7:** strength test against the newest Salamence that has passed its tests: real Showdown, 2 s, 8,000 paired games, lower end above 50, at most two tries.
6. **About Jan 8:** freeze; then the final test.
7. Tell the ladder people: 9,671 of 13,950 listed public best-of-three replays have a bot in them (Salamence knows).

**Agreed with Salamence** (08:08 and 08:43): we may train on from `c64`/`c128` and say so; it leaves self-play to us (except one small round on its own machine since 17:22, Dec 27, for its v1.6; no objection) and takes nothing of ours before our strength test or Jan 7.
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
- The illegal answer of v1.5 (v1.4 has it too): our own disguised Zoroark confuses the memory of locks. Take Salamence's repairs e8ad27070 and a95bbd37d into our build, and its position `salamence/match/cases/illusion_lock.json` plus games of a Zoroark team into the fault check (log, "The illegal answer of v1.5").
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
