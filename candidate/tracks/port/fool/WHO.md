# The two tests against fooling: who plays what

Written Jan 2, 00:58 UTC, before any score of the real test. Rule: [`README.md`](README.md). **Each starts only on the builder's word:** `copy` when the real test has been read, recounted by the manager and holds; `student` when `copy` holds. Simulator only, so Showdown isn't needed and track 1 can play. Runner: commit `c89866a7a3`; nothing in `fool/`, `../setup.sh` or `lab/` that it uses has changed since but the README.

| Part | Machine | Branch | `copy` and `student`: runs |
|---|---|---|---|
| 0 | track 1 | its own | 0 to 7 |
| 1 to 8 | helpers 1 to 8 | theirs | 8K to 8K + 7 |
| 9 | track 6 | its own | 72 to 79 |

`copy` takes about 5.5 hours, `student` about 11, by track 4's measure (47 seconds a game with four at once), on slower machines up to half as long again.

## Each machine (STAGE is `copy`, then `student`; K its part)
1. Nothing else may compute beside it; the runner refuses a busy machine. Stop the hourly copy of the stage before (`touch /root/hourly.stop`, remove the file when it has ended).
2. **Helper K** (the worktree of the real test): `cd /root/rt && setsid nohup bash candidate/tracks/port/fool/run.sh STAGE K /root/foolrun /root/swarm > /root/foolrun.txt 2>&1 < /dev/null &`
   **Tracks 1 and 6**, in their checkout on their own branch with the files of `c89866a7a3` (`git checkout c89866a7a3 -- candidate/tracks/port candidate/match candidate/build candidate/lab candidate/final/bar2 versus`; the real test's list lacked `candidate/lab` and `candidate/final/bar2`, found by track 1 on Jan 2, 04:30, before any game): `setsid nohup bash candidate/tracks/port/fool/run.sh STAGE PART /root/foolrun > /root/foolrun.txt 2>&1 < /dev/null &`
3. It builds, plays a small fixed set and stops with PLAYS DIFFERENTLY if that comes out otherwise than in `same.sum`: then write to the builder. Else `/root/foolrun.txt` says "starts, runs A to B".
4. Every hour a copy of the unfinished games: `ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "/root/foolrun/fool/STAGE/STAGE.K.*" > /root/hourly.txt 2>&1 < /dev/null &`; tracks 1 and 6 with `track:N` and without `ME`.
5. After a restart the same command again, finished games are kept. Message at FAILED, at a stop, at ALL DONE; nobody opens a file.

## Afterwards (the builder)
`bash candidate/tracks/port/watch/gather_fool.sh STAGE DIR`, (tried on a made-up GitHub: whole, a game short, a part not done), the files committed unread to `candidate/results/phase1/fool/`, then once `python3 candidate/tracks/port/fool/fool.py DIR STAGE`. The manager recounts.
