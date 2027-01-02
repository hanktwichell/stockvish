# The reader's deciding match: who plays what

Written Jan 2, 01:54 UTC, before any score of the real test. Rule: [`README.md`](README.md). **It starts only on the builder's word,** with the manager's go, when the real test, both tests against fooling and `g4`'s strength test have been read and hold; by Jan 4, 24:00 UTC or not at all.

13 machines (helpers 1 to 8, tracks 2 to 6): a pair of runs is 400 games, about an hour and a half; seven pairs about 10.5 hours, six about nine. Track 1's session can't fetch Showdown, machine 0 has no tiles. The opponents, Dragonite v1.12 and Tyranitar v1.10, aren't among the five fixed ones that [`../../README.md`](../../README.md) forbids.

| Machine | WHO | Pairs, Dragonite v1.12 | Pairs, Tyranitar v1.10 |
|---|---|---|---|
| helper 1 | `helper:1` | 0 1 2 3 | 40 41 42 |
| helper 2 | `helper:2` | 4 5 6 | 43 44 45 46 |
| helper 3 | `helper:3` | 7 8 9 | 47 48 49 |
| helper 4 | `helper:4` | 10 11 12 | 50 51 52 |
| helper 5 | `helper:5` | 13 14 15 | 53 54 55 |
| helper 6 | `helper:6` | 16 17 18 | 56 57 58 |
| helper 7 | `helper:7` | 19 20 21 | 59 60 61 |
| helper 8 | `helper:8` | 22 23 24 | 62 63 64 |
| track 2 | `track:2` | 25 26 27 | 65 66 67 |
| track 3 | `track:3` | 28 29 30 | 68 69 70 |
| track 4 | `track:4` | 31 32 33 | 71 72 73 |
| track 5 | `track:5` | 34 35 36 | 74 75 76 |
| track 6 | `track:6` | 37 38 39 | 77 78 79 |

Even pairs are open, odd ones closed; each machine has both kinds and both engines.

## Each machine
1. Nothing else may compute beside it: the fault search stopped with its stop file (wait for STOPPED), an older hourly copy ended.
2. In a worktree of the commit named in the order (a track: its own branch with the files of that commit, as in [`../real/WHO.md`](../real/WHO.md)):

       VS=/root/swarm/vs setsid nohup bash candidate/tracks/port/decide/decide.sh WHO /root/deciderun HUBW PAIRS > /root/deciderun.txt 2>&1 < /dev/null &

   `HUBW` is `/root/swarm` on a helper and `-` on a track; track 3 and helper 2 have their Showdown in `/root/realrun/vs`. Showdown, teams, book and the two engines must be those of `decide.sh`'s own check; what is missing is built first (about 20 minutes).
3. `/root/deciderun.txt` must say "starts, pairs ..., programs A B C". Every machine sends that line and the one of [`../watch/fingerprint.sh`](../watch/fingerprint.sh) before the look: one Showdown everywhere.
4. Every hour the copy of unfinished games: [`../hourly.sh`](../hourly.sh) with `"/root/deciderun/decide/*/*.jsonl"`.
5. After a restart the same command: finished games are kept. A machine that falls behind gives a pair away with `touch /root/deciderun/skip.P` before it has begun it, on the builder's word only.
6. Message at FAILED, at a stop, at ALL DONE. Nobody opens a file or names a score.

## Afterwards (the builder)
`bash candidate/tracks/port/decide/gather.sh DIR helper:1 ... helper:8 track:2 ... track:6`, the files committed unread to `candidate/results/phase1/decide/`, then once `python3 candidate/tracks/port/decide/read_decide.py DIR`. The manager recounts.
