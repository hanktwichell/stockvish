# The strength test of `g4`: who plays what

Written Jan 2, 01:52 UTC, before the draw and before any game. Rule: [`STRENGTH_G4.md`](STRENGTH_G4.md). **It starts only on the builder's word,** after the draw on Jan 3, the trial below and the manager's go.

**Helpers 1 to 8 alone, as in the first strength test.** 80 units of about 43 minutes, two games at a time: about 7 hours.

| Machine | Trial units (`strength2try`) | Units (`strength2`) |
|---|---|---|
| helper 1 | 1, 2 | 1 to 10 |
| helper 2 | 3, 4 | 11 to 20 |
| helper 3 | 5, 6 | 21 to 30 |
| helper 4 | 7, 8 | 31 to 40 |
| helper 5 | 9, 10 | 41 to 50 |
| helper 6 | 11, 12 | 51 to 60 |
| helper 7 | 13, 14 | 61 to 70 |
| helper 8 | 15, 16 | 71 to 80 |

**Changed on Jan 2, 01:52 UTC, before any game.** The first version of this page (`edfbc2bea9`) also gave units to tracks 2 to 6. [`../tracks/README.md`](../tracks/README.md) forbids them Salamence v1.6 "in any game, fit or look" and the first try's 75 teams, which this match falls back on if fewer than 30 are fresh. Track 2 refused the trial and said why; the builder had overlooked it, for the second time. The same README says since Jan 1 that helpers stay away from the fixed opponents too, so the manager was asked: **yes for helpers 1 to 8** (01:55 UTC), for `strength2try` after the real test and, with a separate go after the draw, for `strength2`; written into that README. The tracks stay with the fault search, which needs them anyway.

## Trial: does it run? (four games a unit on development teams, no winner is kept)
After the real test. No winner is looked at, nothing is chosen from it, only a failed part is repeated, and that is logged. Nothing else may compute beside it. COMMIT is named in the order; `pairs.js`, `pairs.sh` and the clock in it are the match's own, only the teams follow with the draw.

    git fetch -q origin claude/youthful-thompson-ap1qo2
    git worktree add --detach /root/st COMMIT
    cd /root/st && bash candidate/match/pairs.sh /root/swarm claude/garchomp-helper-K strength2try FROM TO

It builds `v16` and, where missing, `g3` and `g4` in `/root/swarm/vs`: always this folder, because the program's sum depends on it. The machine reports the line "starts, units ..., programs A and B" and the last line. **A must be one of the `g4` sums in [`../final/programs.txt`](../final/programs.txt)**; if it isn't, the builder hears it before anything is played (a machine may have moved to another processor). Any fault in these games is reported like one in the match.

**Once more on Jan 2, 14:12 UTC, with the final runner** (the manager, 14:08; `pairs.js` and `pairs.sh` have changed since the first trial, and from now on they stay as they are unless there is a fault): commit `76e4c0fb3b`, units 17 and 18 on helper 1, 19 and 20 on helper 2 and so on to 31 and 32 on helper 8; helper 6 (27, 28) only after its part of `copy`. Two units of four games each against Salamence v1.6, no winner kept or looked at; only faults, times, warm-up lines, harness sums and refusals are read. If `g6` plays, `strength2btry` follows with units of the same numbers.

**Start one by one (the manager, 14:08):** each helper may start its units when its own trial is without a fault and the manager has given the go for the draw, the pair list and the made-up cases. The same commit on all eight; units stay as assigned; nobody sees a score before all 80 units are committed unread; which build plays is fixed for all eight before the first unit; no unit before `second1` has been read and recounted.

**Handing units over (Jan 2, 20:24 UTC, before the draw, before any game and before `second1` is read; the manager, 20:22, asked for a rule if units are to move).** Helpers 2, 6 and 8 end their part of the fooling test hours before 1, 3, 4, 5 and 7.
1. **Helpers 2, 6 and 8 start with their ten units as in the table.** Helpers 1, 3, 4, 5 and 7 are ordered when they come free, and each gets only as many of its own ten, from the lowest number up, as it can end by the time at which all are to end. The rest of its ten, the highest numbers, go to helpers 2, 6 and 8, which play them after their own.
2. **Who has a unit stands in the table below and nowhere else.** A change is committed here before the order goes out. A unit is *taken* from the moment an order names it to a machine, whether it has begun or not.
3. **A unit that is taken doesn't move,** and never one that has begun. The one exception is a machine that is lost for good: then the manager is asked first, and the unit is played anew from its first pair on another machine.
4. **Only the clock decides** how many units move: when a machine came free and the 43 minutes a unit takes. Nobody knows a score. Program, commit, seeds, teams and games of a unit are the same wherever it is played; every machine asks for its program's sum before every unit.
5. [`match/gather.sh`](../match/gather.sh) `DIR strength2 80` (or `strength2b`) collects the units unopened. A unit on two branches or a missing one: it refuses, there is no look, and the manager is asked.

| Helper | Free since | Units ordered (UTC) | Handed over |
|---|---|---|---|
| 2 | | | |
| 6 | | | |
| 8 | | | |
| 1 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 7 | | | |

## The match
The same with the commit of the draw (`git -C /root/st checkout -q COMMIT`), job `strength2` and the machine's units, in the background:

    cd /root/st && setsid nohup bash candidate/match/pairs.sh /root/swarm claude/garchomp-helper-K strength2 FROM TO > /root/strength2.txt 2>&1 < /dev/null &

- After a restart the same command again: finished pairs are kept.
- The units go to the helper's branch by themselves.
- Message to the builder at FAILED, at a stop, at ALL DONE; nobody opens a file, nobody names a score.

## Before the go
1. `candidate/lab/draw2.sh` (once, Jan 3): count, draw, record. Tried on Jan 2 with a date after which there is no event: stores, tools and record work, nothing was counted.
2. 30 or more fresh teams: `match/teams/try2.txt` is that list; fewer: the first try's 75. Its sha256 into `match/pairs.py` (`strength2`, `teams=`).
3. `LIST=1 ONCE=1`: no two teams twice within a memory, over all 8,000 pairs.
4. `match/madeup.py` once more with the new sum.
5. Commit; the manager looks at it and gives the go.

## Afterwards
All 80 units committed unread to `candidate/results/phase1/strength2/`, then once `python3 candidate/match/pairs.py candidate/results/phase1/strength2 strength2 80`. The manager recounts.

## If `g6` plays it (Jan 2, before the draw)
Only if `g6` has held its match `second1`, been recounted, and played 600 clean games on each kind of machine (job `cleani`; its sums into [`../final/programs.txt`](../final/programs.txt)). Then the job is `strength2b` in `strength2`'s place, its trial `strength2btry`, the same units on the same machines, `python3 candidate/match/pairs.py DIR strength2b 80`; the teams' sha256 goes into `strength2b`, `teams=`. One of the two jobs is played, never both.
