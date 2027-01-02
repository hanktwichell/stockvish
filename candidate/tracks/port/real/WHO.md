# The reader's real test: who plays what

Written Jan 1, 23:38 UTC, before any score of `switcher2` and before its own first game. Rule: [`README.md`](README.md). **It starts only on the builder's word,** given when `switcher2` has been read, recounted by the manager and holds. Runner: commit `c89866a7a3`, the one the manager's go is for; `real/`, `hourly.sh`, `match/clock.py`, `died.py`, `new.sh`, `old.sh`, `build/` and `versus/setup.sh` are unchanged since.

| Part | Machine | Against | Runs |
|---|---|---|---|
| 0 | ~~track 1~~ **track 3**, with `ZERO=3` | Metagross's search, n76 | 0 to 3 |
| 0 | track 3 | the same | the same | the same | cda8300f | 7822c57b (processor model 207) |
| 1 | helper 1 | Salamence's search, a64 | 0 to 3 |
| 2 | helper 2 | Metagross's | 4 to 7 |
| 3 | helper 3 | Salamence's | 4 to 7 |
| 4 | helper 4 | Metagross's | 8 to 11 |
| 5 | helper 5 | Salamence's | 8 to 11 |
| 6 | helper 6 | Metagross's | 12 to 15 |
| 7 | helper 7 | Salamence's | 12 to 15 |
| 8 | helper 8 | Metagross's | 16 to 19 |
| 9 | track 6 | Salamence's | 16 to 19 |

Four runs of 100 games in both arms: 800 games a machine, about 3.5 hours with two games at a time, and some minutes of building before.

## Changed on Jan 2, 00:34 UTC, before its first game
- **Part 0 goes from track 1 to track 3.** The runner fetches Showdown from its own repository, and track 1's session may read ours alone; track 1 stopped and said so. Track 3's machine has Showdown and the engines from its trial. The runner ties part 0 to a branch, so it got a switch, `ZERO=3`: the branch, nothing else. Parts 1 to 9 play `c89866a7a3` unchanged. Tried with a stand-in for the games (`../decide/flow.sh`, all as it must); the manager read the whole difference and said yes (00:38), before any game of part 0 (`92e811bccd`).
- **`VS=DIR` in front of every command:** the folder with Showdown and the engines that the fault search already uses (`/root/swarm/vs` on a helper), so nothing is fetched or built twice.

## Each machine
1. Stop the fault search (`touch` its stop file) and wait until it says STOPPED. Nothing else may compute beside timed games; the runner refuses a busy machine.
2. **Helper K:**

       git fetch -q origin claude/youthful-thompson-ap1qo2
       git worktree add --detach /root/rt c89866a7a3
       cp /root/rt/candidate/tracks/port/hourly.sh /root/hourly.sh
       cd /root/rt && setsid nohup bash candidate/tracks/port/real/real.sh K /root/realrun /root/swarm > /root/realrun.txt 2>&1 < /dev/null &

   **Tracks 1 and 6** (part 0 and 9; the runner wants the track's own branch), in their checkout with nothing uncommitted:

       git fetch -q origin claude/youthful-thompson-ap1qo2
       git checkout c89866a7a3 -- candidate/tracks/port candidate/match candidate/build candidate/lab/swarm versus
       git commit -qm "the real test's runner, as on the builder's branch" && git push -q origin HEAD
       cp candidate/tracks/port/hourly.sh /root/hourly.sh
       setsid nohup bash candidate/tracks/port/real/real.sh PART /root/realrun > /root/realrun.txt 2>&1 < /dev/null &
3. After a few minutes `/root/realrun.txt` must say "starts, runs A to B". Then the hourly copy (an older one stopped first with `touch /root/hourly.stop`, the file removed again), G = `mg` for even parts, `sal` for odd ones:

       ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "/root/realrun/real/G/*.jsonl" "/root/realrun/real/G/status.K.txt" > /root/hourly.txt 2>&1 < /dev/null &

   tracks 1 and 6: `track:N` instead of `hub:/root/swarm`, without `ME`.
4. After a restart the same command again: finished games are kept. Message to the builder at "FAILED", at a stop, and at ALL DONE; never with a score, nobody opens a file.
5. After ALL DONE back to the fault search until the next word.

## Afterwards (the builder)
`bash candidate/tracks/port/watch/gather_real.sh DIR` (tried on a made-up GitHub: whole, a game short, a part not done), the files committed unread to `candidate/results/phase1/real/`, then once `python3 candidate/tracks/port/real/read_real.py DIR`. The manager recounts from the commit.

## With which Showdown and engines (asked for by the manager, Jan 2, 00:38; filled in before the look)
`VS=` skips the setup that checks out Showdown and Metagross's engine, and the runner itself checks only the book, the networks and our build. Both arms of a run meet the same ones, so this can't favour the reader, but ten machines must be one test. So every machine sends the line of [`../watch/fingerprint.sh`](../watch/fingerprint.sh). Showdown's commit and built files, m02's commit, the teams and the book must be the same everywhere, nothing changed in the two trees; the programs' sums may differ by folder and processor. **Another Showdown anywhere: the manager hears it before anyone reads a score.** Here on machine 0, which doesn't play: `sd 6b6a5c7b17 changed 0`, `m02 7c52c5f27a changed 0`, teams `b99b4aa1`, book `f96b90e9`.

| Part | Machine | Showdown, changed, built files | m02, changed | teams, book | metagross-engine | our g5 |
|---|---|---|---|---|---|---|
| 1 | helper 1 | the same | the same | the same | 2c2552c8 | ef523eb8 (processor model 167) |
| 2 | helper 2 | 6b6a5c7b17, 0, f6cf092d | 7c52c5f27a, 0 | b99b4aa1, f96b90e9 | cda8300f | 7822c57b |
| 3 | helper 3 | the same | the same | the same | cc272384 | 3b2f5ba4 (processor model 207) |
| 4 | helper 4 | the same | the same | the same | 2c2552c8 | 3b2f5ba4 |
| 5 | helper 5 | the same | the same | the same | 2c2552c8 | ef523eb8 |
| 6 | helper 6 | the same | the same | the same | cc272384 | ef523eb8 |
| 7 | helper 7 | the same | the same | the same | 2c2552c8 | ef523eb8 (processor model 167) |
| 8 | helper 8 | the same | the same | the same | 2c2552c8 | 3b2f5ba4 (processor model 207) |
| 9 | track 6 | the same | the same | the same | cc272384 | 3b2f5ba4 (processor model 207) |

**All ten are one test** (complete Jan 2, 00:55, before the look): the same Showdown, the same Metagross commit, teams and book everywhere, nothing changed in either tree. Our `g5` has three sums, and they go with folder and processor: `/root/swarm/vs` on processor model 167 (helpers 1 and 7) `ef523eb8`, on model 207 (helpers 3 and 8, track 6) `3b2f5ba4`; `/root/realrun/vs` on model 207 (track 3, helper 2 by its sum) `7822c57b`. Helpers 4, 5 and 6 answered before the line named the processor; their sums are two of these three. Metagross's program was built on earlier days, sometimes on another processor, since these machines are moved now and then; it is the same commit and both arms of a run meet the same file.
