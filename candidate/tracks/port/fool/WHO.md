# The two tests against fooling: who plays what

Written Jan 2, 00:58 UTC, before any score of the real test. Rule: [`README.md`](README.md). **Each starts only on the builder's word:** `copy` when the real test has been read, recounted by the manager and holds; `student` when `copy` holds. Simulator only, so Showdown isn't needed and track 1 can play. Runner: commit `c89866a7a3`; nothing in `fool/`, `../setup.sh` or `lab/` that it uses has changed since but the README.

| Part | Machine | Branch | `copy` and `student`: runs |
|---|---|---|---|
| 0 | track 1 | its own | 0 to 7 |
| 1 to 8 | helpers 1 to 8 | theirs | 8K to 8K + 7 |
| 9 | track 6 | its own | 72 to 79 |

`copy` takes about 5.5 hours, `student` about 11, by track 4's measure (47 seconds a game with four at once), on slower machines up to half as long again.

## `student`: three parts in two halves (Jan 2, 14:08 UTC, before its first game; the manager's proposal of 14:01)
The machines differ by more than half: by `copy`, whole parts of `student` would have ended between 23:00 and about 08:00. So the slowest helpers play only the first four runs of their part, a track the last four as soon as `second1` is over (about 21:30).

| Part | First half | Second half |
|---|---|---|
| 2 | `2a`, helper 2: runs 16 to 19 | `2b`, track 5: runs 20 to 23 |
| 6 | `6a`, helper 6: runs 48 to 51 | `6b`, track 3: runs 52 to 55 |
| 8 | `8a`, helper 8: runs 64 to 67 | `8b`, track 4: runs 68 to 71 |

- All other parts as in the table above. Track 2 takes a half only if one of the three machines fails; then it is written here first.
- Both arms of a run and both runs of a pair of teams (2k, 2k + 1) stay on one machine. Program (`src.sum`), check on every machine (`same.sum`), steps, seeds and games are the same. The split stands in [`halves.txt`](halves.txt); the runner refuses a whole part where a half is due, and the other way round.
- `gather_fool.sh` and `fool.py` still want all 80 runs in both arms, each once. Tried on made-up files: with whole parts the old and the new reader print the same, for both stages; the same games in halves give the same again; eight damages refused (a half or an arm missing, a game short, runs of the other half, a run twice, whole and halves side by side). The runner was tried with a stand-in program and repository: 6a on a helper, 6b on a track, killed in the middle and started again.
- **Commands:** helpers 2, 6 and 8 write `2a`, `6a`, `8a` for K in `run.sh student K` and in the hourly copy's file names, tracks 3, 4 and 5 write `6b`, `8b`, `2b`, and work like tracks 1 and 6 (own branch, files of the commit named in the order, hourly copy with `track:N`). Raw files of the tracks stand in `candidate/tracks/1/raw/fool/` on their own branches.

## Each machine (STAGE is `copy`, then `student`; K its part)
1. Nothing else may compute beside it; the runner refuses a busy machine. Stop the hourly copy of the stage before (`touch /root/hourly.stop`, remove the file when it has ended).
2. **Helper K** (the worktree of the real test): `cd /root/rt && setsid nohup bash candidate/tracks/port/fool/run.sh STAGE K /root/foolrun /root/swarm > /root/foolrun.txt 2>&1 < /dev/null &`
   **Tracks 1 and 6**, in their checkout on their own branch with the files of `c89866a7a3` (`git checkout c89866a7a3 -- candidate/tracks/port candidate/match candidate/build candidate/lab candidate/final/bar2 versus`; the real test's list lacked `candidate/lab` and `candidate/final/bar2`, found by track 1 on Jan 2, 04:30, before any game): `setsid nohup bash candidate/tracks/port/fool/run.sh STAGE PART /root/foolrun > /root/foolrun.txt 2>&1 < /dev/null &`
3. It builds, plays a small fixed set and stops with PLAYS DIFFERENTLY if that comes out otherwise than in `same.sum`: then write to the builder. Else `/root/foolrun.txt` says "starts, runs A to B".
4. Every hour a copy of the unfinished games: `ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "/root/foolrun/fool/STAGE/STAGE.K.*" > /root/hourly.txt 2>&1 < /dev/null &`; tracks 1 and 6 with `track:N` and without `ME`.
5. After a restart the same command again, finished games are kept. Message at FAILED, at a stop, at ALL DONE; nobody opens a file.

## Afterwards (the builder)
`bash candidate/tracks/port/watch/gather_fool.sh STAGE DIR`, (tried on a made-up GitHub: whole, a game short, a part not done), the files committed unread to `candidate/results/phase1/fool/`, then once `python3 candidate/tracks/port/fool/fool.py DIR STAGE`. The manager recounts.
