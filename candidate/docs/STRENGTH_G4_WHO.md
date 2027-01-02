# The strength test of `g4`: who plays what

Written Jan 2, 01:52 UTC, before the draw and before any game. Rule: [`STRENGTH_G4.md`](STRENGTH_G4.md). **It starts only on the builder's word,** after the draw on Jan 3, the trial below and the manager's go.

Track 1's session can't fetch Showdown, and machine 0 has no matrix tiles; the other 13 have both. 80 units of about 43 minutes, two games at a time: about 5 hours.

| | Machine | Trial units (`strength2try`) | Units (`strength2`) |
|---|---|---|---|
| 1 | helper 1 | 1, 2 | 1 to 7 |
| 2 | helper 2 | 3, 4 | 8 to 14 |
| 3 | helper 3 | 5, 6 | 15 to 20 |
| 4 | helper 4 | 7, 8 | 21 to 26 |
| 5 | helper 5 | 9, 10 | 27 to 32 |
| 6 | helper 6 | 11, 12 | 33 to 38 |
| 7 | helper 7 | 13, 14 | 39 to 44 |
| 8 | helper 8 | 15, 16 | 45 to 50 |
| 9 | track 2 | 17, 18 | 51 to 56 |
| 10 | track 3 | 19, 20 | 57 to 62 |
| 11 | track 4 | 21, 22 | 63 to 68 |
| 12 | track 5 | 23, 24 | 69 to 74 |
| 13 | track 6 | 25, 26 | 75 to 80 |

## Trial: does it run? (four games a unit on development teams, no winner is kept)
In the gap after the real test on helpers 1 to 8 and tracks 3 and 6, between two units of the fault search on tracks 2, 4 and 5. Nothing else may compute beside it. COMMIT is named in the order; `pairs.js`, `pairs.sh` and the clock in it are the match's own, only the teams follow with the draw.

    git fetch -q origin claude/youthful-thompson-ap1qo2
    git worktree add --detach /root/st COMMIT
    cd /root/st && bash candidate/match/pairs.sh /root/swarm WHERE strength2try FROM TO

`WHERE` is `claude/garchomp-helper-K` on a helper and `none` on a track. It builds `v16` and, where missing, `g3` and `g4` in `/root/swarm/vs`: always this folder, because the program's sum depends on it. The machine reports the line "starts, units ..., programs A and B" and the last line. **A must be one of the `g4` sums in [`../final/programs.txt`](../final/programs.txt)**; if it isn't, the builder hears it before anything is played (a machine may have moved to another processor). Any fault in these games is reported like one in the match.

## The match
The same with the commit of the draw (`git -C /root/st checkout -q COMMIT`), job `strength2` and the machine's units, in the background:

    cd /root/st && setsid nohup bash candidate/match/pairs.sh /root/swarm WHERE strength2 FROM TO > /root/strength2.txt 2>&1 < /dev/null &

- After a restart the same command again: finished pairs are kept.
- Helpers' units go to their branches by themselves. A track copies every finished `/root/swarm/keep/strength2.U.txz` unopened to `candidate/tracks/N/raw/strength2/` and pushes it, after every unit.
- Message to the builder at FAILED, at a stop, at ALL DONE; nobody opens a file, nobody names a score.

## Before the go
1. `candidate/lab/draw2.sh` (once, Jan 3): count, draw, record. Tried on Jan 2 with a date after which there is no event: stores, tools and record work, nothing was counted.
2. 30 or more fresh teams: `match/teams/try2.txt` is that list; fewer: the first try's 75. Its sha256 into `match/pairs.py` (`strength2`, `teams=`).
3. `LIST=1 ONCE=1`: no two teams twice within a memory, over all 8,000 pairs.
4. `match/madeup.py` once more with the new sum.
5. Commit; the manager looks at it and gives the go.

## Afterwards
All 80 units committed unread to `candidate/results/phase1/strength2/`, then once `python3 candidate/match/pairs.py candidate/results/phase1/strength2 strength2 80`. The manager recounts.
