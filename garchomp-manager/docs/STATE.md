# Garchomp manager: state

Updated: 2026-12-29 05:07 UTC
Branch: `claude/garchomp-manager` · Folder: `garchomp-manager/` · Session: "Garchomp manager"

## In short
This session builds nothing. It reviews the builder session "Stockvish Engine - Garchomp" (branch `claude/youthful-thompson-ap1qo2`, folder `candidate/`), which is to make the strongest Pokemon VGC doubles bot. The owner wants the best bot by Jan 8 to 14, 2027, and at the least better than the newest Salamence; the aim and the six bars are unchanged. Twelve levers (ideas for more strength) are finished, one is kept: the network after eight rounds of self-play (`dcc70495`) beats the one it replaces, `c64` (`46a47ab6`), with 51.54 ± 0.65 in the simulator and 51.08 ± 0.98 in real Showdown. Not shown: a strength test on fresh teams, open sheets, machines without AMX, people. Bar 2 is not met and no way is known. Builder's odds of passing the strength test against the newest Salamence (v1.6) by Jan 7: 70%.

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
| Garchomp | no final candidate; build used in tests | builder's branch, `candidate/build/build.sh` | settings in `candidate/match/show.sh`; battle network `dcc70495` | [LOG.md](../LOG.md), Dec 28 20:30 and Dec 29 01:27 |
| Base and opponent: Salamence v1.6 | newest; v1.7 failed its tests | `8b0896f8a` | on our machines v1.5's play plus repairs | `salamence/docs/LOG.md` on `claude/determined-brown-qly6k4` |

## Running now
This machine runs only a sleep timer (about 2 hours) as a fallback wake-up: nothing to resume. Scheduled tasks are off for this account. A helper's status: `gh api "repos/hanktwichell/stockvish/contents/swarm/status.txt?ref=claude/garchomp-helper-N" -H "Accept: application/vnd.github.raw"` (a fetch can weigh over 100 MB). Exact commands, seeds and rules: builder's `candidate/docs/STATE.md` and `LOG.md`.

| Test | Where | Read | Rule |
|---|---|---|---|
| Clean games of the final build with `dcc70495` (they count only if it is the network that fights) | helpers 3, 4 | - | 4,000 without a fault |
| **`w4` (`6d5bda3a`, taught wide network) against `dcc70495`**, both 8 bits, one second, 16,000 games, seeds from 45001 | all but helper 6 | about 09:00 Dec 29, once | lower end above 50: w4 fights, otherwise `dcc70495` |
| w4 teaches the small network, with a twin | helper 6 | about 08:30 Dec 29, once | better than `dcc70495` by 0.0022 and than the twin, lower ends above 0 |
| Hunt for other faults, full logs (the illegal answer is repaired and closed) | helpers 2, 6, 7, 8 | about 05:45 Dec 29 | no score |

## Next steps
Calendar: strength test as soon as its conditions are met, about Dec 31, by Jan 7 at the latest; candidate frozen about Jan 8, final test 3.5 to 4.6 days on three machines, reserve to Jan 14.

1. Each reading: recompute from the raw file, apply its rule, add to [LOG.md](../LOG.md), tell the owner.
2. Match that decides the battle network: taught wide against `dcc70495` (50.50 ± 0.92 against `c128`, not shown, not lost), both 8 bits, one second, 16,000 games, new seeds, lower end above 50 = wide fights. If it wins, a Showdown check like the last one.
3. Keep a refused turn under 3 s in all; fault check of at least 4,000 games on the final base; explain the slowest preview (7,765 ms of 8,000).
4. Two levers before the strength test, rules in LOG.md, "two next levers approved": the wide network teaches the small one (helper 6, from about 06:00 Dec 29), the wide network at preview (after step 2). Prepared, not started: practice games played by the taught wide network, only on spare machines (`candidate/docs/WIDE_ROUNDS.md`, needs the manager's word). Due from the builder: what plays on the ladder machine (no AMX), before the final test goes to the owner.
5. Strength test: 16,000 paired Showdown games against Salamence v1.6, half open and half closed sheets, one verdict, at most two tries, the second at 99%, new seeds and teams; conditions in LOG.md, "no Salamence v1.7".
6. Put the final test to the owner; a yes is needed by Jan 7 (see below).

## Waiting on the owner (unanswered; don't nag)

- With the final test: is a gain that comes only from remembering an opponent over 50 pairs wanted, and how is it reported? (Manager's reading: allowed, reported apart.)
- (a) Accept the final test (`candidate/docs/FINAL_TEST.md`) and say which Salamence version counts in it. No final candidate before that; internal versions may be built and compared. To be asked after the strength test, by Jan 7 at the latest, together with: (1) our networks start from the ones inside v1.5, (2) how to repair the habit half of bar 3, (3) bar 2 is not met, (4) 20,000 games a sheet kind against Salamence instead of at least 2,000.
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
