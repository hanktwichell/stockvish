# Garchomp: state

Updated: 2026-12-29 14:43 UTC
Branch: `claude/youthful-thompson-ap1qo2` · Folder: `candidate/` · Session: the Garchomp builder ("Stockvish Engine - Garchomp")

## In short
Garchomp is the attempt to build the strongest VGC doubles bot. **Our first gain is proven in the simulator:** the network after eight rounds of self-play, `r8` (`dcc70495`), beats `c64` (v1.5's battle network) with **51.54 ± 0.65** over 16,000 games at one second a move. In real Showdown at two seconds it has **51.08 ± 0.98** [50.10, 52.05] over 8,000 games: shown, by a hair. Not yet shown: anything against people. That match was, but for one rare repair, our build against Salamence v1.6 on development teams.
**13 levers have failed, 1 is kept.** Failed: planning for an opponent who can't see our sets, the judge taught from finished games, averaging judges at preview, the habit reader, keeping what won before, the three switches, drawing moves, longer searches in training games, answering everybody's likeliest reply (+3.84 against an engine, **-10.86** against the copy of people), telling an engine in time, rehearsing plans at preview (-0.17 ± 0.56), the wide network as a teacher of the small one (+0.00023 of loss, needed 0.0022), the taught wide network itself (`w4`: in battle 50.35 ± 0.65, at preview 50.43 ± 0.69). Numbers: [`LOG.md`](LOG.md).
**Bar 2 is not met and no way is known that keeps bar 1:** an opponent with an exact copy scores 65.9 ± 1.6 against us, 59 when we draw our moves (allowed: 55).
**The plan** ([`PAST_SALAMENCE.md`](PAST_SALAMENCE.md)): there will be no Salamence v1.7 (Dec 29); **v1.6 (`8b0896f8a`) is our base and the opponent to beat.** Our own difference is what we teach its networks. The owner wants the best bot by Jan 8 to 14, better than the newest Salamence at the least; the aim and the six bars are unchanged. Eight helper sessions, no more.

**Running since 14:40 UTC, Dec 29: the strength test's first try** ([`STRENGTH_TEST.md`](STRENGTH_TEST.md)) on all nine machines, commit `0afe0c6af`, until about 21:30. Units: machine 0 has 1 to 9 (`S/pairsrun`, checkout `S/pairscode`), helper N 9N + 1 to 9N + 9, helper 8 73 to 80. **Nobody opens a games file before all 80 units are there.** Then one look: `python3 candidate/match/pairs.py DIR strength1 80`, and the raw files' commit and the output go to the manager, who recomputes before anybody calls it passed or failed. Until then no commit touches `candidate/match` or `candidate/build`. After a stop: the same command again plays only unfinished pairs.

**Settled today:** the final build is fixed: `g2`, `r8` (`dcc70495`) in battle with 8 bits, `c128` (`aff47bdc`) at preview. The preview match: 50.43 ± 0.69 for `w4`, missed (16,200 games). `w4` against it: **50.35 ± 0.65**, not shown (16,000 games). `r8` against `c128`: 50.50 ± 0.92, not shown (8,000). Fault hunt: 4,160 games, only the known fault, repaired. Practice games by the wide network ([`WIDE_ROUNDS.md`](WIDE_ROUNDS.md)): the manager says yes, after the strength test's first try; over by Jan 4.

The illegal answer in 1 of 8,000 games is explained, repaired in v1.6 and closed (`results/phase1/faults_show/`).

**Next, in this order:** (1) done at 14:39: 4,100 clean games of the final build, no fault; (2) done at 13:53: teams drawn, 100 locked away (only on this machine, `S/draw1/reserved.txt`, and with the owner), 75 for the first try; (3) the strength test against v1.6 (running); (4) if it passes: the check at the ladder machine's number of steps ([`LADDER_MACHINE.md`](LADDER_MACHINE.md), three hours), then the wide rounds; if it misses: the wide rounds first. A piece that slips past Jan 2 is left out. Where more than a point could still come from: [`LARGER_GAINS.md`](LARGER_GAINS.md).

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

Bar odds as last given (bars 1 to 6): 15%, 2%, 5% as written, 75%, 10%, 60%; better than the newest Salamence (v1.6), shown by Jan 7: 55% with 8,000 games, 70% with 16,000 (Dec 29, 01:40; older page: [`PAST_SALAMENCE.md`](PAST_SALAMENCE.md)).

## How the running work is arranged
- **Helpers** are cloud sessions, each with one branch `claude/garchomp-helper-N` that is one commit, replaced each time. `swarm/status.txt` there says what each does. Scripts: [`../lab/swarm/`](../lab/swarm/HELPER.md) and `../lab/rounds/`; every one can be started again after a stop.
- **Helper 1** trains (`rounds/round.sh` after every four shards of `make.sh`; `rounds.txt`: number, shards so far, shards in the window, parent, network, score, on or worse). After each round `rounds/loss.py` reads the loss on unseen games.
- **Training games travel on the helpers' own branches** (the owner, Dec 28: "just make a branch instead of a new repo"; a draft release and deleting branches are refused to these sessions). `rounds/store.py` with `own:W:N`: files wait in `swarm/games/` on `claude/garchomp-helper-N`, what has arrived is listed in `swarm/taken.txt` on helper 1's branch. Helper 1 takes them in from round 4 (`W/store.txt`: `own:/root/swarm:1 whole`), helpers 3 to 6 make them with `rounds/games.sh W MYBRANCH N FIRST LAST` (shards 6001, 7001, 8001, 9001 up). At the end `store.py own:W:N clear` on each machine. The owner may delete the empty `claude/garchomp-games-trial-1` and `-2`. **These branches can weigh 100 MB or more: read a status with `gh api "repos/hanktwichell/vgc-engine/contents/swarm/status.txt?ref=BRANCH" -H "Accept: application/vnd.github.raw"`, not with a fetch.** Log, "Changed before use".
- Cloud machines differ: one without the matrix unit (AMX) can't play the same games. `swarm/check.sh` finds out.
- Finished tests are in the log only, their raw files under `../results/phase1/`.

## Next steps
1. Read the running test by its rule (table above), log, send to the manager.
2. The final build is [`../build/`](../build/README.md) (`g2`: v1.6 with 8-bit weights and a shorter second asking); `r8` goes in, with 8 bits.
3. Fault check at full time: clean (600 games, Dec 28); again after every change of base. Still owed: bar 3's habit half; `store.py own:W:N clear` on every helper at the end.
4. **Dec 30 and Jan 3:** [`FINAL_TEST.md`](FINAL_TEST.md) is at its fifth version (Dec 27, 16:20); check the newest engines again, count fresh teams, reserve the final test's set first. If games go through a draft release, `store.txt` must name the repository `hanktwichell/vgc-engine` (the new name is refused from here).
5. **As soon as the build has its 4,000 clean games:** strength test against Salamence v1.6: real Showdown, 2 s, 16,000 paired games (half closed, half open sheets, one verdict), lower end above 50; a second try at 99%.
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
- Both known illegal answers (own disguised Zoroark in v1.5, guessed Imprison in v1.6's candidate) are repaired in v1.6, our base.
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
