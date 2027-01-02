# Track 2: where it stands, for whoever takes over
As of **Jan 2, 2027, 06:45 UTC**. Updated at every decision. Newest at `git log origin/claude/garchomp-track-2`. Reports go only to the builder (session_012Cc21XYDz7tqqmuCY71YFC), priority `later`; the rules are `../README.md`.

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
| Spare runs `switcher2` **1268 to 1295 (helper 2)** | done 22:08 (1252 to 1267 by helper 2), sent | `raw/spare/`, commit `9ade0497` |
| Fault search of `g4`, job `cleanh`, units 2601 to 2800 | **paused** since Jan 2, 06:41 for `second1`; units 2601 to 2639, 3,900 games, no fault; on from 2640 afterwards | `raw/cleanh/`, unopened |
| Trial `secondtry` (`g6` against `g4`, 8 games) | done Jan 2, 05:16, no fault, builder told | none kept; `LOG.md` |
| Match `second1`, units 1 to 20 | **playing** since Jan 2, 06:41, about 15 hours; `candidate/second/WHO.md`, tree `/root/second` at `e5ba9b92c` | `raw/second1/`, unopened, every two hours |
| Trial of the final test's programs | **accepted** Jan 1, 23:35; no fault; the reader first refused our build, the builder repaired it (`5599dbbac`) | `raw/final_trial/`, winners taken out |

## Running now on the machine
The spare runs, their loops and the hourly copy have ended; their commands stand in this file's history (`9ade0497`) and in `tools/`.
1. **The match `second1`**, nothing beside it, not both this and the fault search. Again after a stop or restart (finished pairs are kept): `cd /root/second && setsid nohup bash candidate/match/pairs.sh /root/swarm none second1 1 20 > /root/swarm/second1.txt 2>&1 < /dev/null &`. To the builder at once: FAILED, a unit line that isn't "0 with a fault", ALL DONE. A fault doesn't stop it. Nobody opens a unit file.
2. **A watcher** of the session (now `/root/second.wait.sh`, copy in `tools/`; for the fault search `/root/swarm.wait.sh 999`; 115 minutes at most, then again; each pushes the finished units unopened). A machine whose session idles without one can go down.
3. **A timer** that touches `/root/swarm/stop` on Jan 3, 22:00 UTC. It is a mere `sleep`: a restart kills it.

## What comes next
**The trial of the final test's programs is over and accepted.** Its games against the fixed opponents are deleted unopened; the manager's exception is used up, the rule holds again in full: no game against them here. This track doesn't work on the engine's play. The built engines stay in `/root/final/vs`.

2. The fault search was started with: `rm /root/swarm/stop` and `cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh 2601 2800 >> /root/swarm/run.log 2>&1 &`. It goes on at the first unfinished unit, about 21 minutes a unit. `tools/swarm.wait.sh 999` watches it, and every two hours copies the units unopened to `raw/cleanh/`.
3. Write at once if a unit reports a fault (`/root/swarm/keep/status.txt`) or the job stops. Ends Jan 3, 22:00 UTC, after the running unit, or when the builder writes; then a last message.

## After a restart of the machine
- **`/root` still there:** first see whether the processor has AMX and VNNI (`grep -c amx_tile /proc/cpuinfo`); without, play nothing and tell the builder. All spare jobs are sent: play none again. **First the match `second1`, if it isn't done** (command above). Else the fault search: its command above, and the timer: `setsid nohup bash -c 'sleep $(( $(date -ud "2027-01-03 22:00" +%s) - $(date +%s) )); touch /root/swarm/stop' > /dev/null 2>&1 &`.
- **A new, empty machine:** checkout of `claude/garchomp-track-2`; then
  - `git fetch origin claude/garchomp-track-1 claude/youthful-thompson-ap1qo2`; `git worktree add --detach /root/g4search 5a8398d2be`.
  - Match first: `git worktree add --detach /root/second e5ba9b92c`, `mkdir -p /root/swarm/keep`, copy `raw/second1/*.txz` into it, then its command.
  - Fault search: `mkdir -p /root/swarm/keep`, copy `raw/cleanh/*.txz` into it (finished units are skipped), then its command. It builds all else itself.

## Only on this machine
| What | How to get it again |
|---|---|
| Status lines `/root/swarm/keep/status.txt` | the unit files on the branch hold each unit's `faults.json` |
| Track 2's positions and boards (`b.txt.raw`, `b.txt.pos`, 56 MB, and `a.txt.raw`) | `run.sh W` makes them again, about 5 hours; sha256 in `raw/SHA256`. Nobody needs them now |
| Builds, networks, worktrees | the commands above |
