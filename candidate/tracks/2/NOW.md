# Track 2: where it stands, for whoever takes over
As of **Jan 1, 2027, 19:46 UTC**. Updated at every decision. Newest at `git log origin/claude/garchomp-track-2`. Reports go only to the builder (session_012Cc21XYDz7tqqmuCY71YFC), priority `later`; the rules are `../README.md`.

## The idea of this track: over
"Tell the judge what a Mega will do" was **dropped on Dec 30, 14:43 UTC** at its ceiling test, and the builder confirmed it. Line (a) failed (-9.7% [-47.8, +44.8], asked +5%; a weak test), line (c) passed (4.4% [+1.5, +7.1], asked 2%); both were needed. Page and rule: `PAGE.md`. Result: `LOG.md`, `result.txt`. Raw: `raw/*.xz`. Averaging today's and the evolved board isn't followed up (builder: about 0.3 points at equal steps, and the second network call costs more). Nothing of it is open.

Since then this machine plays jobs for the builder. **Nobody reads a score in them.**

## Jobs
| Job | State | Files |
|---|---|---|
| Perfect-judge check, part 0 (500 games) | done Jan 1, 06:10; **unread, stays so until the builder reads it with track 3's part** | `raw/judge/` (`7f697d610`) |
| Spare runs `copy2` 788 to 799 | done, sent, used by the builder | `raw/spare/` (`3ec9ec255`) |
| Spare runs `switcher2` 824 to 943 (helper 1) | done, sent, checked by the builder | `raw/spare/` (`13ea5f879`) |
| Spare runs `switcher2` 1296 to 1415 (helper 2) | done 19:44, sent | `raw/spare/` (`caf0ecf22`) |
| Spare runs `switcher2` **432 to 471 (track 1)** | done 20:49, sent | `raw/spare/`, commit `f6e98757` |
| Spare runs `switcher2` **792 to 823 (helper 1)** | done 21:32, sent | `raw/spare/`, commit `cbff346a` |
| Spare runs `switcher2` **1268 to 1295 (helper 2)** | playing since 21:32, about 22:10 to 22:20; wanted by 22:45. Cut on the builder's order at 20:50: helper 2 plays 1252 to 1267 itself, **don't play them here** | hourly copy in `raw/hourly/` |
| Fault search of `g4`, job `cleanh`, units 2601 to 2800 | **paused** after unit 2618; 18 units, 1,800 games, no fault | `raw/cleanh/`, unopened |

## Running now on the machine
1. **The spare runs:** `setsid nohup bash /root/spare3.start.sh > /root/spare3.txt 2>&1 &` (`tools/spare3.start.sh`; it is the loop of `../port/SWITCHER2.md`, and waits first for the fault search to have stopped). Program: worktree `/root/t1` at `f78fcbf9c`; script `spare.sh`: worktree `/root/hand` at `bdad724950` (not `d93e453d81`, which ignores `CHUNK`). Must print "same program b7672f8d82cf". Output `/root/spare/spare/switcher2.FIRST-END.{seen,twin}.txt`, then `.xz`. Nothing heavy beside it.
   792 to 823 plays on alone, output `/root/spare4.txt` (its loop was ended on purpose at 20:51). The last job waits for its end, output `/root/spare5.txt`:
   `setsid nohup bash -c 'until sed -n "/runs 792 to 823 of/,\$p" /root/spare4.txt | grep -q "ALL PLAYED"; do sleep 15; done; sleep 15; CHUNK=28 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 1268 1296 /root/spare' > /root/spare5.txt 2>&1 < /dev/null &`
2. **The hourly copy** of the unfinished files: `/root/hourly.sh` (from `1d5d3fa2d`, `candidate/tracks/port/`), log `/root/hourly.txt`, called `bash /root/hourly.sh track:2 FILE...` with the four unfinished jobs' `/root/spare/spare/switcher2.FIRST-END.*.txt` in quotes and the output files `/root/spare3.txt`, `spare4.txt`, `spare5.txt`, ends with `touch /root/hourly.stop`.
3. **A watcher** of the session (`tools/spare5.wait.sh FIRST-END 4` for 792-824, `5` for 1268-1296, the number of the output file, 85 minutes at most, then again). When a job is packed it commits both files unopened to `raw/spare/` and pushes. A machine whose session idles without one can go down.
4. **A timer** that touches `/root/swarm/stop` on Jan 3, 22:00 UTC. It is a mere `sleep`: a restart kills it.

## What comes next
1. After each job: send the builder the commit and the two sha256.
**Allowed since 21:32, comes right after the last spare job is sent, before the fault search:** the trial of the final test's programs, `candidate/final/tryall.sh`. It plays the fixed opponents; the manager wrote an exception here itself (also in `../README.md` on the builder's branch): once, trial seeds, development teams, **nobody looks at who won**, only a failed part is repeated (by the builder's repair, each repeat in the log), nothing is chosen from it, and this track doesn't work on the engine's play afterwards. About two hours, nothing beside it (hourly copy stopped first, `/root/swarm/stop` stays):
`git worktree add --detach /root/final.wt 5e92f2039244bf484cdd050917f1f17a9c8a916e`, then `setsid nohup bash /root/final.wt/candidate/final/tryall.sh /root/final > /root/tryall.out 2>&1 < /dev/null &`. Started again, it skips what is done.
At "ALL TRIED": only `/root/final/tryall.txt` and `/root/final/blind/` (winners taken out; check that none is left) go to `raw/final_trial/`. Never push or open `keep/`, `final1.trial/`, `logs/`; delete them when the builder has confirmed the trial is done. On FAILED: let it end, then send `tryall.txt` and the last 40 lines of `run.txt`, mend nothing.

2. After the last (1268 to 1295): `touch /root/hourly.stop`, then `rm /root/swarm/stop` and `cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh 2601 2800 >> /root/swarm/run.log 2>&1 &`. It goes on at unit 2619, about 21 minutes a unit. `tools/swarm.wait.sh 999` watches it, and every two hours copies the units unopened to `raw/cleanh/`.
3. Write at once if a unit reports a fault (`/root/swarm/keep/status.txt`) or the job stops. Ends Jan 3, 22:00 UTC, after the running unit, or when the builder writes; then a last message.

## After a restart of the machine
- **`/root` still there:** first see whether the processor has AMX and VNNI (`grep -c amx_tile /proc/cpuinfo`); without, play nothing and tell the builder. Spare jobs: in `/root/spare3.start.sh` leave out the jobs already sent, start it again (finished runs are skipped), then the hourly copy. If the fault search was running: its command above, and the timer: `setsid nohup bash -c 'sleep $(( $(date -ud "2027-01-03 22:00" +%s) - $(date +%s) )); touch /root/swarm/stop' > /dev/null 2>&1 &`.
- **A new, empty machine:** checkout of `claude/garchomp-track-2`; then
  - `git fetch origin claude/garchomp-track-1 claude/youthful-thompson-ap1qo2`; `git worktree add --detach /root/t1 f78fcbf9c`; `git worktree add --detach /root/hand bdad724950`; `git worktree add --detach /root/g4search 5a8398d2be`.
  - Spare jobs: unpack `raw/hourly/hourly.NAME.xz` to `/root/spare/spare/NAME` (sums in `hourly.sums`), so that finished runs are skipped. I haven't tried this way back. Then the loop directly, without `spare3.start.sh`, which would wait for a status line that isn't there.
  - Fault search: `mkdir -p /root/swarm/keep`, copy `raw/cleanh/*.txz` into it (finished units are skipped), then its command. It builds all else itself.

## Only on this machine
| What | How to get it again |
|---|---|
| Spare runs since the last hourly copy | play again: same seeds, same games |
| Status lines `/root/swarm/keep/status.txt` | the unit files on the branch hold each unit's `faults.json` |
| Track 2's positions and boards (`b.txt.raw`, `b.txt.pos`, 56 MB, and `a.txt.raw`) | `run.sh W` makes them again, about 5 hours; sha256 in `raw/SHA256`. Nobody needs them now |
| Builds, networks, worktrees | the commands above |
