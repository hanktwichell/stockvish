# Garchomp manager: state

Updated: 2026-12-28 20:30 UTC
Branch: `claude/garchomp-manager` · Folder: `garchomp-manager/` · Session: "Garchomp manager"

## In short
This session builds nothing. It reviews the builder session "Stockvish Engine - Garchomp" (branch `claude/youthful-thompson-ap1qo2`, folder `candidate/`), which is to make the strongest Pokemon VGC doubles bot. No Garchomp candidate exists, and the manager's and builder's judgement is that this kind of engine on one machine won't clearly beat the newest engines. Ideas are still being tested because the owner asked to keep going. On Dec 27 the owner set a date (the best bot by Jan 8 to 14, 2027) and allowed a swarm of helper sessions. Training apart missed its marks twice on Dec 27, so games are to be brought to one training machine; ten rounds of self-play training run since 14:50 UTC on Dec 27.

## The job
- Keep the builder moving without the owner. At each milestone and at least every two hours ask: was the rule written first? new seeds? real Showdown at full time? at least 600 paired games? a reachable gain or perfect knowledge? strength and exploitability at the same settings? what is the likeliest reason it fails and the cheapest test of that?
- Recompute the builder's numbers from raw result files. Keep or drop with the builder by the rule written beforehand. "Not shown" is a result. Two failed levers (ideas for more strength) in a row no longer stop the work (owner, Dec 27); log them as failed.
- Don't interrupt a running test. Reports to the owner: short, plain words, bad news first, measured numbers with intervals.
- Helper sessions for this work are allowed where needed (owner, Dec 27); at most eight running at once (14 opened, because some machines lack the AMX unit). Only the owner can approve: public Showdown or any ladder, spending, renting hardware, pull requests, merging to main, the engine's name, changes to the brief's goals or its final test. Never tell the builder the owner approved something the owner did not write. What the owner has written is in [DECISIONS.md](DECISIONS.md).
- Limits: no edits to engine code or other folders; push only to `claude/garchomp-manager`; heavy matches run on the builder's machine; no names, chat or raw replays in the repository.

## Bars the engine must meet (all with the same settings)
1. Beat the frozen latest Dragonite, Tyranitar, Salamence and Metagross with open and closed team sheets, at least 2,000 games each, lower end above 50% in all eight, goal 60%, never trained or tuned against those exact versions.
2. At most 55% for an exploiter holding an exact copy, and for one that adapts.
3. Beat its non-adapting twin against returning opponents and players with habits; lose nothing against strangers.
4. At least as good as our best engine against human-like and simple players.
5. Real ladder: beat our best engine, at least 500 games each, best of three too.
6. No faults, moves in 1 to 3 s, team preview under 8 s.

## Versions
| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Garchomp | no candidate exists | - | - | levers 1 and 2 dropped, lever 3 closed by a check without a match ([LOG.md](../LOG.md)) |
| Base: Salamence v1.4 | frozen, another project's | `a2f16218e` | `candidate/match/base.sh` on the builder's branch | 51.9% ± 2.7 against Metagross v0.2, 1,200 games, not shown ahead |

Also closed: drawing moves from the mix as a training fix, and teaching from game results alone (stopped at its first gate). The ceiling report (`candidate/docs/CEILING.md`) expects a new bot of this kind to score 50 to 52% against Salamence v1.4.

## Running now
On the builder's machine unless said otherwise. This machine runs only a sleep timer (about 2 hours, started 06:47 UTC on Dec 27) as a fallback wake-up: nothing to resume. Scheduled tasks are off for this account.

- **Two-helper test of training apart** (started 09:17 UTC on Dec 27, commit `03eace5c4`, 4 to 5 hours; helper sessions on branches `claude/garchomp-helper-1`, trains together, and `claude/garchomp-helper-2`, trains apart). Command: `candidate/lab/swarm/test.sh ROLE W MYBRANCH OTHERBRANCH`, instructions in `candidate/lab/swarm/HELPER.md`; skips finished steps after a restart. Rule: works if training in eight parts keeps at least 75% of the gain of training in one place, lower end above 50%, and 16,000 quick games aren't clearly below 50; under 50%: doesn't work; between or not: one repair, the same training with a momentum that fades to zero (LOG.md, "how the helpers' networks are averaged"). For the big run the better held-out loss decides if clear, otherwise the fixed momentum.
  - **Missed twice:** share kept 61% [46, 75], with the repair 64% [53, 75]; 75% asked. The six other helpers didn't start on this result. The separate test of training apart (LOG.md, "two-helper test between") is parked.
- **Eight times the games: passed** (51.5% ± 0.45, 32,000 quick games), but the comparison network was worse than its parent. Together against its parent a64: 51.3% ± 0.6 (16,000), so round 1 may start.
- **Thin games dropped** (kept -4% [-29, 15] of the gain). **Ten rounds with whole games** (`candidate/lab/rounds/`) run since about 14:50 on Dec 27; rounds 1 to 6 read (round 6: 51.9 ± 1.8 against its parent, player 304b8391; round 7: 50.0 ± 1.8, neither loss reading clear, player 7863906f; round 8: 49.5 ± 1.7, no clear gain either: **the ordinary rounds are over** and its network dcc70495 **beat c64 51.54 ± 0.65** over 16,000 games at one second and is kept); look after round 5: 51.1 ± 0.9 against c64 over 8,000 quick games, goes on; each round teaches less. The kill point is passed. Ten rounds of 600,000 games on two machines, no more helpers for now; conditions in LOG.md, "two machines first". Games travel through a draft release, never published, files deleted after use: **the owner said yes late on Dec 27, but the cloud sessions may not create releases (HTTP 403), so nothing was sent. The owner chose branches instead: games wait in `swarm/games/` on the helpers' own branches (public while they wait; read a helper's status with `gh api repos/hanktwichell/stockvish/contents/swarm/status.txt?ref=BRANCH`, a fetch can weigh over 100 MB). The owner may delete the empty `claude/garchomp-games-trial-1` and `-2`. From round 4 on (about 05:20 on Dec 28) five machines make games; round 10 about 19:30 on Dec 28, deciding match about 20:30 after.** The owner also asked for more helpers; the builder was told up to six, game making first, joining only at a round's start; **helpers 3 to 6** (branches `claude/garchomp-helper-3` to `-6`) were created 23:44 on Dec 27, share the full-time switches run until about 05:15 on Dec 28 (split: builder's LOG.md, "The full-time run on five machines"), then make games from round 4. Helpers 7 and 8 measure the price of drawing (20,000 pairs, seed 7603, ready in the morning of Dec 28 UTC). Eight helpers is the limit.
- **Exploiter with an exact copy** (bar 2): done 00:45 on Dec 28. It scores 65.9 without drawing, 58.8 with; at most 55 allowed, so **bar 2 is not met, and no way to it is known that keeps bar 1**. Drawing is dropped: it costs 1.71 ± 0.41 points in normal play (1 allowed). A second step still finishes for knowledge only (4,000 pairs, seed 7602, helper 2 and the builder's machine, about 10:00 UTC; lead if the highest level is at most 53, upper end below 55). Drawing cost 3.4 [1.0, 5.8] points against an exploiter that ignores the copy. LOG.md, "an exact copy wins 66 in 100".
- Finished 09:08 UTC on Dec 27: the preview check. Averaging dropped, no ladder model not shown (LOG.md).
- **Prepared for weights, to be changed for games, not started: the big run** (`candidate/lab/big/run.sh K N W`, eight helpers, three lots of 2 million games, about 10 hours). First the test's results are copied off the helper branches. The scripts are read and accepted (LOG.md). Reading rule: narrow against wide 8,000 games at one second picks; the winner against c64, 16,000 games on new seeds, lower end above 50, decides.
- **Then, by itself** (`candidate/lab/queue/after2.sh`):
  1. Done 09:35: check 2 step 2, the reader of opponents' habits, dropped (+0.92 ± 0.62 points, 2 needed; LOG.md).
  2. Done 09:37: count (b), do people keep a plan that won, fails (LOG.md). About Jan 3: one check whether a small correction of the best-of-three forecast holds on new public sets.
  3. "All switches in one run": first run read 17:49 on Dec 27, it counts, four leads. **Second run at one second: failed** (50.24 ± 0.83, Dec 28), lever closed. New lever from it, "lean on their likeliest move" (54.25 ± 0.82 against our own twin, the best case): tested alone against Metagross's search with n76 (5,000 pairs with, the same without) and the copy of people (2,500 and 2,500); rule in LOG.md, "switches at full time FAIL".
  4. The free training run that learns from results alone: **only with the manager's OK**.

## Next steps
Calendar: final candidate frozen about Jan 8, final tests Jan 8 to 11, reserve to Jan 14.

0. Swarm plan (`candidate/docs/SWARM.md`, checked with changes, see LOG.md): the builder starts two helper sessions for a 4-hour test of training apart. Six more start when it passes; check the raw files at once. First kill point about Dec 29, strength test Jan 5 to 7. The final test, brought up to date by Dec 30, goes to the owner, who must say yes by Jan 7.
1. Each queued test: recompute from the raw file, apply its rule, add to [LOG.md](../LOG.md), tell the owner.
2. Next readings (UTC, Dec 28): exploiter's second step (knowledge only), longer-search test DROPPED (50.10 ± 0.45), no more training rounds whatever the deciding match says, leaning test DROPPED (-10.9 against the copy of people, no guard match), rehearsal check at preview about 20:40 (rule in LOG.md), check "tell an engine in time" about 21:00 (rule in LOG.md), deciding match **PASSED: 51.54 ± 0.65**, dcc70495 goes into the candidate; the wide network is taught once on helper 1; a check on teams outside the training games is asked for. The plan for both outcomes is accepted (LOG.md, "drawing costs too much, OUT").
3. Salamence v1.5 won 733 of 1,200 (enough) but gave one illegal answer, so its rule is not met; v1.4 stays the base until the owner or a repaired version settles it. Follow its tests (its log, `salamence/docs/LOG.md` on `claude/determined-brown-qly6k4`). If it passes, it is the new base and an opponent in the final test.

## Waiting on the owner (unanswered; don't nag)

- With the final test: is a gain that comes only from remembering an opponent over 50 pairs wanted, and how is it reported? (Manager's reading: allowed, reported apart.)
- (a) Accept the final test (`candidate/docs/FINAL_TEST.md`) and say which Salamence version counts in it. No final candidate before that; internal versions may be built and compared. To be asked once Salamence v1.5's result is in, by Jan 7 at the latest, together with: (1) our networks start from the ones inside v1.5, (2) how to repair the habit half of bar 3.
- (b) Whether wins using copies of our older engines count (treated as no).
- (c) Three strong players playing ten sets each against Salamence v1.4.
- Withdrawn on Dec 27, 08:01: whether Garchomp's machine should run test matches for Salamence. The match it was for has been played by Salamence itself. The four roads and their costs: builder's log, "Half page for the owner: which road next". None has been started.

## Only on this machine
- Scratch scripts that recompute the builder's intervals (`odds.py`, `c23chk.py`, `w23chk.py`, `c1chk.py`, `room.py`, `ev.py`). A few kB; rewrite in minutes from the rules in the builder's log.

## How to work on it
No build or matches here. To check a number (seconds; some scripts need numpy):
```
git fetch origin claude/youthful-thompson-ap1qo2
d=$(mktemp -d); git archive FETCH_HEAD candidate/lab candidate/results/phase1 | tar -x -C "$d"; cd "$d"
python3 -I candidate/lab/habits.py candidate/results/phase1/habits   # example; each script's head says what it takes
```
Then compute the mean and interval yourself, over **pairs** of games, not single games.

## What to read
- [DECISIONS.md](DECISIONS.md): what is still in force.
- [LOG.md](../LOG.md): every review, with numbers.
- Builder's branch, `git show FETCH_HEAD:<path>` after the fetch above: `candidate/docs/LOG.md` (all tests and rules), `CEILING.md`, `FINAL_TEST.md`, `PLAN.md`, `LADDER.md`, `EVIDENCE.md` in the same folder. The builder's own `candidate/docs/STATE.md` and `DECISIONS.md` hold its state; they were not on its branch at `4e38145bf`.
- The project-wide hand-over page: `docs/HANDOFF.md`.
