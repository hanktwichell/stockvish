# Garchomp manager: state

Updated: 2026-12-27 08:42 UTC
Branch: `claude/garchomp-manager` · Folder: `garchomp-manager/` · Session: "Garchomp manager"

## In short
This session builds nothing. It reviews the builder session "Stockvish Engine - Garchomp" (branch `claude/youthful-thompson-ap1qo2`, folder `candidate/`), which is to make the strongest Pokemon VGC doubles bot. No Garchomp candidate exists, and the manager's and builder's judgement is that this kind of engine on one machine won't clearly beat the newest engines. Ideas are still being tested because the owner asked to keep going. On Dec 27 the owner set a date (the best bot by Jan 8 to 14, 2027) and allowed a swarm of helper sessions. Next step: the preview check's result, then the result of the two-helper test.

## The job
- Keep the builder moving without the owner. At each milestone and at least every two hours ask: was the rule written first? new seeds? real Showdown at full time? at least 600 paired games? a reachable gain or perfect knowledge? strength and exploitability at the same settings? what is the likeliest reason it fails and the cheapest test of that?
- Recompute the builder's numbers from raw result files. Keep or drop with the builder by the rule written beforehand. "Not shown" is a result. Two failed levers (ideas for more strength) in a row no longer stop the work (owner, Dec 27); log them as failed.
- Don't interrupt a running test. Reports to the owner: short, plain words, bad news first, measured numbers with intervals.
- Helper sessions for this work are allowed where needed (owner, Dec 27); at most eight for now. Only the owner can approve: public Showdown or any ladder, spending, renting hardware, pull requests, merging to main, the engine's name, changes to the brief's goals or its final test. Never tell the builder the owner approved something the owner did not write. What the owner has written is in [DECISIONS.md](DECISIONS.md).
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
All on the builder's machine. This machine runs only a sleep timer (about 2 hours, started 06:47 UTC on Dec 27) as a fallback wake-up: nothing to resume. Scheduled tasks are off for this account.

- **Preview check**: does another way of choosing the four and the leads gain points? It tries Salamence's newer network c128 (a wider network meant for its next version) at team preview, alone and averaged with others, and today's way without the ladder model.
  - Started 04:59:55 UTC 2026-12-27; 600 pairings, seed 25; half the games against Salamence v1.4, half against Metagross v0.2; quick simulator games, not Showdown. 116 done at 05:48; end expected about 09:15.
  - Command: not in the builder's log. It is the last `leads4` line of `candidate/lab/queue/night6.sh` on the builder's branch. Resumes by pairing; read only when all 600 are done.
  - Rule: **pass** at 1.0 points or more with the widest interval clear of zero and above nothing against both opponents; **dropped** if the upper end is under 1.0; else not shown, back of the queue. A pass earns one repeat on new pairings, then a place in a bundle of small gains, not a candidate.
  - Which comparisons it is applied to: ways 1 and 4 against today's (0), way 3 against way 2 (c128 averaged against c128 alone). Salamence v1.5, frozen for testing at 07:12 UTC on Dec 27, does use c128 at preview, so 3 against 2 decides about averaging and 1 against 0 is only described (builder's log, "Preview check, final rule"). 2 against 0 is Salamence's gain, not a lever of ours. A pass of way 4 has to repeat on top of c128.
- **Then, by itself** (`candidate/lab/queue/after2.sh`):
  1. Check 2 step 2, a reader of opponents' habits: dropped if the mean gain isn't clear of zero or is under 2 points, or a control loses with its upper end below zero. 900 games a habit, 1,800 a control.
  2. Count (b), do people keep a plan that won: 3,979 replays from 1,207 players fetched, nothing counted. Rule in the builder's log ("Rule for (b)").
  3. "All switches in one run" (many search settings switched at random in every game): first a trial; the run only if the trial behaves. Rule in the builder's log, commits `580252337` and `b68cbf06c`, with one change ordered at 08:01 UTC on Dec 27: base network **b64**, control **a64**, not c64, because c64 is now v1.5's battle network. It is in the script. What makes the run count: LOG.md, "control rule for the switches". A failed bundle would be a third failed lever.
  4. The free training run that learns from results alone: **only with the manager's OK**.

## Next steps
Calendar: final candidate frozen about Jan 8, final tests Jan 8 to 11, reserve to Jan 14.

0. Swarm plan (`candidate/docs/SWARM.md`, checked with changes, see LOG.md): the builder starts two helper sessions for a 4-hour test of training apart. Check its result; only then six more. First kill point about Dec 29, strength test Jan 5 to 7. The final test, brought up to date by Dec 30, goes to the owner, who must say yes by Jan 7.
1. Preview result: recompute, apply the rule, add to [LOG.md](../LOG.md), tell the owner. The same for each queued test.
2. Approve or refuse the switches' run if its trial misbehaves.
3. Follow Salamence v1.5's tests (its log, `salamence/docs/LOG.md` on `claude/determined-brown-qly6k4`). If it passes, it is the new base and an opponent in the final test.

## Waiting on the owner (unanswered; don't nag)
- (a) Accept the final test (`candidate/docs/FINAL_TEST.md`) and say which Salamence version counts in it. No final candidate before that; internal versions may be built and compared.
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
