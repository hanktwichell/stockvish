# Garchomp: state

Updated: Jan 1, 20:55 UTC (`switcher2`, the last stage before the reader's Showdown tests, plays on 14 machines until about 00:20; result about 00:50 to 01:50)
Branch: `claude/youthful-thompson-ap1qo2` · Folder: `candidate/` · Session: the Garchomp builder ("Stockvish Engine - Garchomp")

## In short
Garchomp is the attempt to build the strongest VGC doubles bot. **It beat Salamence v1.6, by a little, and isn't shown to be better than the newest, v1.7:** 50.78 ± 0.68 [50.09, 51.46] over 16,000 games in real Showdown on 75 fresh teams, first try, recounted by the manager (Dec 29). The only wording to use: "The build of `0afe0c6af` beats Salamence v1.6 on fresh teams at 2 s on machines with AMX, by 0.8 ± 0.7 points, both sheet kinds together. Closed sheets alone: not shown." That is about one game in 130. **Salamence v1.7 (`a8775b4bb`, final since Dec 31, 13:25) has taken over that gain: it and our `g4` are the same engine but for the rounding of two networks** ([`SALAMENCE_17.md`](SALAMENCE_17.md)). Garchomp isn't shown to be better than v1.7, and isn't expected to be. In v1.7's own Showdown match it was level with v1.6 (+0.25 [-2.4, +2.9]). It isn't the final test and not a version yet; nothing is shown against people, nor at the ladder machine's number of steps (50.66 ± 0.69, missed by a hair).
**14 levers have failed, 1 is kept** (the small network after eight rounds of self-play, `r8`, `dcc70495`: 51.54 ± 0.65 against Salamence's at one second in the simulator). Failed: planning for an opponent who can't see our sets, the judge taught from finished games, averaging judges at preview, the habit reader, keeping what won before, the three switches, drawing moves, longer searches in training games, answering everybody's likeliest reply, telling an engine in time, rehearsing plans at preview, the wide network as a teacher, the taught wide network itself (`w4`), the wide network's own practice games. Numbers: [`LOG.md`](LOG.md).
**The final test as written: about 1 in 100 for bar 1, well under 1 in 100 for all six** ([`FINAL_TEST.md`](FINAL_TEST.md)). Bar 2 is not met (exact copy: 65.9 ± 1.6 against us, 59 when we draw our moves; allowed: 55) and no way is known that keeps bar 1.
The owner wants the best bot by Jan 8 to 14, better than the newest Salamence at the least; aim and six bars are unchanged. Eight helper sessions; up to eight more since Dec 30.

**The build now, `g3`** ([`../build/`](../build/README.md)): v1.6, 8-bit weights, `r8` in battle, `c128` (`aff47bdc`) at preview, and since 23:00 the repair of the strength test's two faults ([`../repair/`](../repair/README.md)). Old and repaired program answer alike in every recorded turn but the odd ones; one file shifts after its odd turn, cause shown. The manager carried the strength result over (22:57), to be quoted as: "won by `0afe0c6af`; carried over to `g3`, whose second repair condition was met except for shifted random draws after one odd turn, judged after the score".

**The check at the ladder machine's number of steps: not shown** (Dec 30, 00:22): 50.66 ± 0.69 [49.98, 51.35], 16,200 simulator games ([`LADDER_MACHINE.md`](LADDER_MACHINE.md)). Nothing changes because of it.

**20,100 clean games of `g3`: no fault** (Dec 30, 15:57): 429,135 moves, none mended or odd, slowest move 2,448 ms, preview 7,007 ms. Rarer than 1 fault in 6,700 games (95%). Raw: `results/phase1/clean3/` and `clean16/`.

**The wide rounds are closed** (Dec 30, 08:20, [`WIDE_ROUNDS.md`](WIDE_ROUNDS.md)): round 1 51.19 ± 0.64, round 2 50.52 ± 0.64 [49.89, 51.16] against their start `w4`, needed a lower end above 50.5. No match at one second, no second strength test: **`g3` is the candidate.**

**Dec 30, 09:04: the owner accepted the final test without the ladder part** ("yes. i approve everything", [`DECISIONS.md`](DECISIONS.md)). **Dec 31, 04:20: five changes accepted** ("yes, i approve all five changes"): Tyranitar v1.13 with 8,000 games in both matches, bar 2 in the simulator, any move within 3 s is fine, refusals nobody could foresee are listed, the student's interval over 15 pairs of runs. **Jan 1, 20:25: three additions accepted** ("yes, i approve all three additions"): games in which a machine froze are played again, faults of an opponent and breaks of the runner are listed and a pass must hold without them. Nothing is open; frozen on Jan 8 with the build; before that `play.sh` and `meet.sh` are tried as a whole on a machine with AMX. Metagross v0.4 and Tyranitar v1.14 have come out since and are not opponents. **09:05: "mega swarm development"**: up to eight more helpers (the manager's number), one idea each. **Six track sessions run since 09:43** ("Garchomp track 1" to "6", branches `claude/garchomp-track-N`, rules in [`../tracks/`](../tracks/README.md), ranking in [`MEGA_SWARM.md`](MEGA_SWARM.md)); each has committed its page and drop rule; ceilings are due Dec 31, 18:00 UTC; deciding matches start by Jan 4. `g3` stays the candidate unless something beats it in 16,000 games (99%). **The final test's runners and readers** ([`../final/`](../final/)) are all written, bar 2's too ([`../final/bar2/`](../final/bar2/README.md)). The miniature of bars 1, 3 and 4 ran without a fault on our side (11:01). All seven opponent programs, rebuilt from their commits, are bit for bit the ones we play. **Two older opponents of bar 3 had been set below their strength on closed sheets** (Metagross v0.2, Salamence v1.3; ours, found by the manager's check, no counted game touched): repaired and played again without a fault (13:10). Details in [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md).

**`g4` = `g3` and track 3's six repairs of what the search believes** (`PATCH=g4.patch bash build/build.sh DIR`). It passed its match against `g3` (Dec 30): 50.29 ± 0.69, **no harm, no gain shown**. **Its 4,000 clean games had no fault** (Dec 31, 04:33): 85,455 moves, slowest 2,335 ms, preview 6,959 ms (`results/phase1/cleang/`). Still to come: the strength test against Salamence v1.6 at 99% on new teams, read by Jan 7. Until then `g3` is the candidate.

**Tracks 2 to 6 are closed** (dropped by their rules; track 3's repairs live on in `g4`). **Track 6 too** (Dec 31, 11:08): searches ten times as deep in the preview table gave 50.30 ± 1.35, under its 51.0. **Track 1 is half closed** (Dec 31, 12:13, read once by its rule, recounted). *Changing teams (bar 1): closed*, a reading of the opponent fitted beforehand gave -0.38 ± 1.66, needed +2. *One six throughout (bar 3): goes on*, the student's reading of replies gave **+6.71 ± 2.88**, needed +3. That is a ceiling in the simulator, against engines that remember nothing and never change; strangers' test, stage 1 of 3 HOLDS (Jan 1, 00:09, recounted): against a drawer +0.21 ± 0.32, no gain shown. **the old form's copy stage, begun 00:11, is stopped unread. From here on the form that sees only Showdown's log plays ([`../tracks/port/`](../tracks/port/README.md), arm `seen`): `ceil1` and `ceil2` (gain over the twin, one look, middle +3 or more, else the track ends) **read Jan 1, 04:57: +3.71 ± 1.80 [1.91, 5.51], goes on; n76 alone +1.30 ± 2.25 not shown, a64 +6.12 ± 2.54, closed sheets +2.48 ± 2.62**, then **`copy2` HOLDS (Jan 1, 13:48, recounted): +0.35 ± 0.26 [0.09, 0.62]** against a people-like player both sides beat 93% of the time: no harm, little more (closed sheets not shown, nothing in the first 20 games); then `switcher2` (ordered 13:52, who plays what: [`SWITCHER2.md`](../tracks/port/SWITCHER2.md); lower end -1 or more). `bash candidate/tracks/port/run.sh STAGE PART WORKDIR [HUBW]`, read by `ceiling.py DIR` and `strangers.py DIR STAGE`. The drawer was held by the old form and isn't repeated; every report says so. Before that: The test: a player who draws (`drawer`), then people's copy (`copy`), then one who changes after three games (`switcher`); 80,000 games a side each, 1,800 steps, lower end at least -1 in each, one look each, first miss ends it (`candidate/tracks/1/STRANGERS.md` on `claude/garchomp-track-1`, runner `dfa5acaef`). Parts: 0 track 1, 1 to 8 the helpers (from `/root/t1`, saved as `swarm/STAGE.PART.*`), 9 track 6. About 8 hours a stage; each next stage needs the builder's start on every machine after the recount. All read by the evening of Jan 2. A Showdown port only if those three pass; its deciding match has to start by Jan 4.

**The perfect-judge check is done: dropped** (Jan 1, 07:58, one look at 2,000 games): the moves that long rows of quick games prefer to ours are worth -0.87 ± 4.76 points a game [-5.63, +3.89], needed 7.2 in the middle. So no 900 machine-hours for 20 times more training games. Rule and program: [`../judge/`](../judge/README.md); raw and result: `results/phase1/judge/`. The idea and two others: [`BIGGER_IDEAS.md`](BIGGER_IDEAS.md).

**The fault search of `g4`** (`cleanh`, helpers 1 to 8 and track 6's machine, until Jan 3): **16,600 games, no fault** (Dec 31, 13:45; `results/phase1/cleanh/look2.txt`), with the 4,000 before 20,600: at 95% fewer than one game in 6,800 has a fault. Slowest move 2,389 ms, preview 7,031 ms. Paused for track 1; goes on when that is over, next look at 320 units (first `rm W/stop`). Machine 0 added units 1801 to 1806 without a fault (172 units in all); then its container came back on a processor without AMX (Dec 31, 20:35), so timed matches with tiles can't run there. **`g4` without tiles: 600 clean games, no fault** (`cleanp`, 22:48; `results/phase1/cleanp/`), the check it would need before any ladder play; not a step to the ladder by itself. Now `cleanq` on machine 0, the same search without tiles, counted beside the search: units 2001 to 2004 clean (2005 stopped, doesn't count), 2008 to 2012 clean, 900 games; 2005, 2006, 2007 cut, don't count; goes on from 2013. Tracks 4 and 5 play `cleanh` units 2201 to 2600.

**What runs now (Jan 1, 20:55 UTC).** `switcher2`: ten parts (helpers 1 to 8, tracks 1 and 6) and four machines that play spare runs for the slower parts (tracks 2 to 5); who plays what, with every command: [`SWITCHER2.md`](../tracks/port/SWITCHER2.md). **Nobody has read a score.**
- **Six of the ten parts stood still this afternoon** (0, 1, 2, 4, 6, 8, up to 70 minutes, machines gone down between about 16:02 and 16:20; cause not known); all go on since 17:12 at the latest, no finished game lost. Machine 0 too.
- **Spare runs in place** (20:55): parts 0 (432 to 471), 1 (824 to 943), 2 (1296 to 1415), 5 (2668 to 2831), 6 (3180 to 3303), 7 (3652 to 3775), 8 (4124 to 4247), 9 (4564 to 4719). **Still to come**, with the latest time at which each still helps: from track 5 part 3 (1784 to 1887, 22:20) and 6 (3132 to 3179, 23:00); from track 4 part 3 (1740 to 1783, 22:20) and 8 (4076 to 4123, 22:45); from track 2 part 1 (792 to 823, 22:25) and 2 (1268 to 1295, 22:45); from track 3 part 4 (2208 to 2359, as soon as it is done, and 2188 to 2207, 23:25); from track 6 part 4 (2164 to 2187, 23:25). All ten parts then end about 00:20. When a track reports one: check sha256, number of lines and that no game is missing or double, (`watch/spare_check.sh`), then order the part's machine to add it with `watch/take.sh` while its program runs. A part that has begun such a run itself refuses it, and its own games count.
- **Every hour all 14 machines send their unfinished games** to their own branch (`hourly.sh`, files `hourly.*`, sums in `hourly.sums`). A lost machine: unpack its copies into `switcher2/` and start the same command; finished games are skipped.
- **Then:** all ten "ALL DONE"; track 1 reads once (`strangers.py DIR switcher2`), I recount (`results/phase1/strangers/recount.py DIR switcher2 4720 20 3 seen`), the manager recounts. Lower 95% end at -1 or more: the real test ([`real/`](../tracks/port/real/README.md)), whose runner had three holes, closed and tried (`results/phase1/still/`, 20:05); the manager's go for it is given on that condition (19:17). Otherwise the reader ends and `g4` goes its way alone.
- **Helpers' fault search** is paused before units 29, 227, 429, 629, 831, 1026, 1227, 1427 (track 4: 2232) and goes on after `switcher2`. **Machine 0** plays `cleanq` (`g4` without tiles): 39 counted units, 3,900 games, no fault, up to unit 2043; on to 2100 since 20:05, a worktree of its own.
- **Jan 3:** count and draw fresh teams (`lab/fresh.py`), then `g4`'s strength test before anything of the reader's. **Jan 4:** last start of a deciding match. **Jan 7:** look at the engines again. **Jan 8:** freeze.

**Bar 2: both exploiters passed their entry tests and count.** Against Metagross v0.2, needed 55: the student 69.57 ± 3.77 by 15 pairs of runs (`results/phase1/student2/`), the exact copy **71.60 ± 2.42** (6 questions of 1 s, trust 0.75; read Dec 31, 10:43; `results/phase1/copy2/`). Bar 2 is as good as certainly not met.

**Garchomp plays on Stockvish Bot again (the owner, Jan 1, 04:32 UTC):** `g3` now, without a limit, later builds replace it there as the engine is updated; normal ladder and this account only. `g4` is ready for it ([`LADDER_G4.md`](LADDER_G4.md)); named by the manager at 04:47; missing only the integrator's timing check, `g3` plays until then. Only our current build goes there, only after 600 clean games; nothing is tuned or chosen on the ladder's score.

**The early ladder test of `g3` is over** (Dec 31, 08:33 to 17:11 UTC, Stockvish Bot, 250 games, 165-85): 2,914 decisions all its own, no fault, slowest move 2,082 ms, slowest preview 7,377 ms. All nine opponents were bots. No strength claim, nothing tuned on the score; its one planned reading comes from the integrator. Page: [`LADDER_HANDOVER.md`](LADDER_HANDOVER.md). The count of our first guesses: [`../ladder/`](../ladder/README.md).

**E1b is done** (Dec 31): its 24 hours found no better network than `r8`, so E1a plays E1's line, and E1a's entry test stands for both. Scores unread until the final test. **It counts for `g4` too:** `g3` and `g4` play the same 240 games in the simulator ([`../final/twobuilds/`](../final/twobuilds/README.md)). Nothing of bar 2 is left to prepare before the freeze.

**On machine 0, before:**
- **Strong habit players** ([`../habit/`](../habit/README.md)): **stopped by the rule** (Dec 30, 06:20): only four of twelve count (1, 2, 4, 8), six were needed. Using the four is a change of the final test, the owner's choice. No Showdown games of them until then.
- **The student exploiter** ([`../student/`](../student/README.md)): **counts** (09:28): 64.6 ± 8.1, learning +6.1 ± 3.9. Bar 2's second line can be played: it also reached 55 at 10 s against 2 s (Dec 31).

**Next, in the manager's order (21:12 and 21:22):**
1. The clean games: done.
2. The wide rounds: closed on Dec 30.
3. [`FINAL_TEST.md`](FINAL_TEST.md) finished by the evening of Dec 30.
4. Half a page on memory of a returning opponent, after the student's look; nothing played for it before the manager's go.
5. Salamence gets `r8` as soon as the owner has answered the final-test question, on Jan 7 at the latest (told on Dec 30).
6. About Jan 8: freeze.

The 100 teams of the final test are locked away: on this machine (`S/draw1/reserved.txt`, never opened) and, since Dec 29, 14:04, a copy with the owner. They must not be pushed in the clear, the repository is public. **If both are lost, the same file can be drawn again:** the record [`../match/teams/draw1.json`](../match/teams/draw1.json) holds the 25 events with a hash of each one's lists, the commits of the tool, of the team stores and of the ladder's games, and the sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1` to check against. With a checkout STORES of the commit named `stores` there and Showdown set up: `SHOWDOWN_DIR=... python3 candidate/lab/fresh.py STORES EMPTYCACHE 2026-12-24 draw:OUT:100 same:candidate/match/teams/draw1.json` (OUT outside the repository), then `sha256sum OUT/reserved.txt`. Tried on Dec 29 with everything downloaded again: byte for byte the same. It rests on the public site keeping those lists; `fresh.py` names any event whose lists have changed.

## The brief (a summary; the owner has the exact text)
- Build the strongest VGC doubles bot possible: beat every engine we have, beat people, hold up against opponents who study it, first meeting and fiftieth, best of one and three, open and closed team sheets. Sound normal play by default, adapting on evidence. Measure how close to "unbeatable" it gets and say what is open. Any architecture. If the repo disagrees with the brief, the repo wins.
- Phase 1 a plan (approved by the manager). Phase 2: one lever at a time, best reachable gain first; keep-or-drop rule written before each test; leads from the simulator, decisions from real Showdown at full time (paired, sides swapped, fresh seeds, 95% intervals, at least 600 games); replay the winner of a many-way comparison on new seeds; judge networks by games, never by training loss; keep teams nothing is tuned on; log every experiment, failures too; a fresh session tries to break each claimed gain (ask the owner before starting it); two failed levers in a row: stop and report the real ceiling.
- **Done** means all six bars with the same settings, run once on a frozen build: (1) beats frozen latest Dragonite, Tyranitar, Salamence, Metagross, open and closed sheets, 2,000+ games each, lower end above 50% in all eight, goal 60%, never trained or tuned against those versions; (2) at most 55% for an exploiter with an exact copy and for one that adapts over many games; (3) clearly beats its non-adapting twin against returning opponents and players with habits, loses nothing against strangers; (4) at least as good as our best engine against human-like and simple players; (5) beats our best engine on the real ladder, same team, shuffled over the same hours, 500+ games each, best of three too; (6) no illegal moves, fallbacks, timeouts, crashes; one core a game, 1 to 3 s a move, preview under 8 s.
- **Rules:** own folder and branch only; the owner chooses the name; ask the owner before public Showdown play, spending, hardware, extra sessions, pull requests, merging to main, changes to goals or the final test. Ladder builds go through the integrator, only on accounts registered as bots, never tournaments. No player names, chat or raw replays in the repo. Report at milestones in plain words, bad news first; "not shown" is a result; never round up.

**Who decides:** the session "Garchomp manager" (branch `claude/garchomp-manager`, `garchomp-manager/`) runs development for the owner; its plan approvals and keep-or-drop decisions count as the owner's. Only the owner approves what is listed above. Message the manager before each test (the rule), after each result (commit, log path, exact command, raw per-pair files) and when blocked. The Salamence session makes networks and Salamence releases; its new networks are for measuring only, ask before one goes into another engine. The integrator does ladder builds and merges.

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| Salamence v1.4 | the first base (not ours) | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `candidate/match/base.sh` (`s14`); `salamence.bin` sha256 `718ef566b22bdb42e38eeb5b409ed161097985e55d0f5fc9d855b63fb6ab5ee8` | 51.9 [49.3, 54.6] v Metagross v0.2 |
| Salamence v1.5 | history | Salamence's branch | v1.4 with `c64` in battle, `c128` at preview | |
| **Salamence v1.6** | our base and the opponent to beat | `8b0896f8ad117529aa256e08ba48906280168b40` | as v1.5 | |
| **Our build `g2`** | passed the strength test | `0afe0c6af` | `r8`, `c128`, `$BASIC:w8=1` of `match/pairs.sh` | 50.78 ± 0.68 against v1.6 |
| **Our build `g3`** | `g2` and the repair; clean games to come | `ffbab97ce` | the same | see [`../repair/`](../repair/README.md) |
| Lever 1 (plan for an opponent who can't see our sets) | dropped | in the lab | `blind=0.3:bback=1` | 49.3 ± 2.4 |
| Lever 2 (judge taught from finished games) | dropped, stays dropped | | `candidate/nets/J0.bin` sha256 `3ce4868f3593a95e535b82de7e240107723f1442cbd157a12fbf5dbcf979bcbd`; the one tested was `J0.5` | `J0.5` 51.06 ± 2.01 |

Bar odds (Dec 29): [`FINAL_TEST.md`](FINAL_TEST.md).

## How the running work is arranged
- **Helpers** are cloud sessions, each with one branch `claude/garchomp-helper-N` that is one commit, replaced each time. `swarm/status.txt` there says what each does. Scripts: [`../lab/swarm/`](../lab/swarm/HELPER.md) and `../lab/rounds/`; every one can be started again after a stop.
- **Helper 1** trains (`rounds/round.sh` after every four shards of `make.sh`; `rounds.txt`: number, shards so far, shards in the window, parent, network, score, on or worse). After each round `rounds/loss.py` reads the loss on unseen games.
- **Training games travel on the helpers' own branches** (the owner, Dec 28: "just make a branch instead of a new repo"; a draft release and deleting branches are refused to these sessions). `rounds/store.py` with `own:W:N`: files wait in `swarm/games/` on `claude/garchomp-helper-N`, what has arrived is listed in `swarm/taken.txt` on helper 1's branch. Helper 1 takes them in from round 4 (`W/store.txt`: `own:/root/swarm:1 whole`), helpers 3 to 6 make them with `rounds/games.sh W MYBRANCH N FIRST LAST` (shards 6001, 7001, 8001, 9001 up). At the end `store.py own:W:N clear` on each machine. The owner may delete the empty `claude/garchomp-games-trial-1` and `-2`. **These branches can weigh 100 MB or more: read a status with `gh api "repos/hanktwichell/vgc-engine/contents/swarm/status.txt?ref=BRANCH" -H "Accept: application/vnd.github.raw"`, not with a fetch.** Log, "Changed before use".
- Cloud machines differ: one without the matrix unit (AMX) can't play the same games. `swarm/check.sh` finds out.
- Finished tests are in the log only, their raw files under `../results/phase1/`.

## Also owed
- Before the final test: E1b is trained (no better network, see above); its scores stay unread until the final test.
- `store.py own:W:N clear` on every helper at the very end.
- Jan 3: check the newest engines and count fresh teams again (`lab/fresh.py`); look at the best-of-three forecast.
- Tell the ladder people: 9,671 of 13,950 listed public best-of-three replays have a bot in them (Salamence knows).

**Agreed with Salamence** (08:08 and 08:43): we may train on from `c64`/`c128` and say so; it leaves self-play to us (except one small round on its own machine since 17:22, Dec 27, for its v1.6; no objection) and takes nothing of ours before our strength test or Jan 7.
**Usage allowance is shared by all sessions:** one or two reading agents at a time, no fan-out while helpers run.

**Waiting on the owner**
- Whether "better than Salamence" means v1.6 or always the newest (the manager asks). The ladder part of the final test.
- Copies of our older engines inside the bot (builder's advice: no). A measurement against about ten strong players. The engine's name.
- Not allowed without a new word from the owner: money, rented hardware, more ladder play, pull requests, merging.

## Standing rules
- Frozen versions are met only in the final test, with two exceptions: Salamence v1.6 (or its network in the simulator) is also what our own matches are played against (the check of `r8` and the strength test on Dec 29, the ladder-steps check, `g4`'s strength test to come), and track 2 tries the final test's programs once with about 40 games against all five, whose results nobody sees (the manager, Jan 1, 21:32). Never in anything fitted: no v1.4 replies, no frozen Metagross network n122. Older Metagross n76, older Salamence and Dragonite v1.8 are allowed.
- On/off tests of base changes use Salamence v1.3's settings on both sides, then a check with v1.4's.
- A candidate's first Showdown match uses the 6.8 s preview. Any match rule is sent before its first game. `J0.5` stays dropped.
- No two timed matches share cores and nothing computes beside a timed one. No test cut short, one look. After a restart only unfinished pairs are replayed (check half-written last lines). Log times from `date -u`.
- To show 3 / 2 / 1 points takes about 2,000 / 4,400 / 17,500 games.

## Open questions and known faults
- Both known illegal answers (own disguised Zoroark in v1.5, guessed Imprison in v1.6's candidate) are repaired in v1.6, our base.
- How far off the move we play is from the best one was never measured; the proposal for it was withdrawn (it failed on made-up data). `lab/src/bin/arms.rs`, `arms.py` are unused.
- Anything against strong people is untested. The networks measured on Dec 26 (Salamence v1.4's 14.8, Metagross's 14.1) are about 14 points off perfect knowledge on who wins; that isn't known to be reachable, and our `r8` was measured on other positions (12.6, track 2, Dec 30), so not to be compared.
- Two rare faults of the strength test (one a side in 16,000 games) are repaired in `g3`; 4,100 games since then without a fault. Our count of uses left out what Pressure takes; for benched and enemy Pokémon it still does (Salamence knows).
- `lab/src/bin/many.rs` and `many.py` were changed on Dec 27 and have run on no real games.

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
- Set up the lab: `candidate/lab/setup.sh` (from a fresh clone; `lab/w` must not exist).
- Build: `cd candidate/lab; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=<dir> cargo build --release --bin NAME`
- Matches in real Showdown: `candidate/match/base.sh W A B PAIRS OUT` (needs AMX). `W` is made by `versus/setup.sh` plus built worktrees of d18 `47d7aeb9d`, m02 `7c52c5f27`, s12 `975289046`, s13 `c281c1019`, s14 `a2f16218e`.

## What to read
- [`LOG.md`](LOG.md): every rule, result and correction, oldest first.
- [`DECISIONS.md`](DECISIONS.md): what was decided, why and by whom.
- [`CEILING.md`](CEILING.md) (sources in [`CEILING_SOURCES.md`](CEILING_SOURCES.md)): the ceiling report.
- [`FINAL_TEST.md`](FINAL_TEST.md): the proposed final test. [`LADDER.md`](LADDER.md): first ladder build (none yet).
- [`PLAN.md`](PLAN.md), [`EVIDENCE.md`](EVIDENCE.md): the Phase 1 plan and its numbers, partly history.
