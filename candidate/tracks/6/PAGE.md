# Track 6: deeper cells in the plan table (written Dec 30, before the first game)

**Checked against code and log.** In v1.6 with `g3`'s settings (`main.rs` `Table::preview`, `preview.rs`), `c128` fills all 8,100 starts, then the likeliest cells are searched again: 40 steps, menus of 12, `p.steps = 40`. A 6.8 s preview here makes 86 to 132 such searches (8 previews, open sheets). Nobody has changed their depth. (The tree's own `salamence/` is not v1.6.) One trap: a search also stops at `p.time`, 100 ms in the shipped preview, so more steps need a longer limit.

**Why the three entries don't settle it.** *4 s against 0.3 s of preview* (51.7 ± 4.0) and *"170 quick searches leave +0.0"* change **how many** cells get a 40-step search, and the calculation takes those values as the truth. *24 true games a plan* (-0.27 ± 0.67) picked among at most four plans the preview had already listed; a deeper table can list others. *Rehearsal* used games with no search. **Against:** on turn-by-turn positions 100 steps already repaired nearly all that 13 times as many did (another 10%), and the room looks small.

**What changes.** Nothing in `g3`. `deep.rs` calls `preview::preview` with the steps as an argument.

**Ceiling test.** `bash candidate/tracks/6/run.sh W`. A = `g3` with **400** steps a preview search, B = `g3` (**40**). Both 100 searches (no clock; `g3`'s own count), so A has about eight times the preview time. Both 1,822 steps a move, `r8`, open sheets, development teams, no memory. **4,000 games** (2,000 pairs, seats and teams swapped), seed 960001, this machine. Read once: `read.py play ceiling.txt`, A's score with a 95% interval by pairs, expected ± 1.3.
**Drop rule:** A's score **in the middle** under **51.0**: stop.
**Limit of this ceiling:** depth only. A deep search is still weighted as a shallow one (`KERN`, fitted on 40 steps), and the number of cells stays 100.

**Real test** (only if the ceiling passes). `g3` against itself at equal preview time: A with 160 steps and as many searches as take `g3`'s 6.8 s (counted before, then fixed), B as it is. 16,000 games, 1,822 steps a move, new seeds from 960100. **Lower end** of the 95% interval above 50: goes on to the builder's second match. Before shipping, `main.rs` needs the longer `p.time`.

**Beside it** (no games): how often two previews of one position, other dice, name the same four and leads: 500 pairings at 40 steps (seed 960002), 200 at 400 (960003). Described only; decides nothing.

**Expected:** +0.3 for A. **Odds:** ceiling passes 1 in 8; anything kept 1 in 20. **Time:** about 26 hours in all.

Trial seeds used: 960000 (timing, no games), 969999 (8 games, faults and cost, score not read).

---

# Hand-over: where this stands (written Jan 1, 18:25 UTC; the text above is the page from before the first game and stays as it was)

A new session can take over from here. Rules: `candidate/tracks/README.md`, all binding. No game file of the builder's jobs is opened and no score of theirs read. Report to the builder only, the session `session_012Cc21XYDz7tqqmuCY71YFC` (`send_message`, priority `later`). This branch: `claude/garchomp-track-6`. Bring this section up to date at every decision or change.

## My own idea: ended, no
400 steps a cell against 40: 50.30 ± 1.35 over 4,000 games, dropped by the rule above (`LOG.md`; result commit `f30b2b848`). The builder recounted and confirmed. Nothing is left to do on it.

## What this machine does now (Jan 2, 04:50 UTC)
**Part 9 of the test against fooling, stage `copy`** (`candidate/tracks/port/fool/WHO.md` on `claude/youthful-thompson-ap1qo2`; builder's GO 04:30), runs 72 to 79, about 5.5 hours or more, started 04:47. Simulator only. Files of `c89866a7a3` (with `candidate/final/bar2` and `candidate/lab`, commit `3f90ac890`). Nothing else may compute beside it; nobody opens a file.

    setsid nohup bash candidate/tracks/port/fool/run.sh copy 9 /root/foolrun > /root/foolrun.txt 2>&1 < /dev/null &
    rm -f /root/hourly.stop; setsid nohup bash /root/hourly.sh track:6 "/root/foolrun/fool/copy/copy.9.*" > /root/hourly.txt 2>&1 < /dev/null &

- `/root/foolrun.txt` must say "fool copy part 9 starts, runs 72 to 79". Set `TRAIL` before the second command.
- After a restart the same two commands; finished games are kept.
- Message the builder at `FAILED`, at a stop, and at `ALL DONE`, never with a score.
- The runner commits and pushes the raw games about hourly to `candidate/tracks/1/raw/fool/`.
- The reader's real test, part 9, was done at 03:14 (`8d2babfdc`); it holds.

## The fault search (stopped for the test against fooling)
`g4` against itself; units 1601 to 1800; done and pushed unopened: **1601 to 1618**, all "0 with a fault, 0 only a hidden trap or seal". Next: 1619. Stopped with `touch /root/swarm/stop` ("cleanh: STOPPED before unit 1619"; the script removes the stop file when it starts). Worktree `/root/g4search`, detached at `79babcf769e4e315963d8720b8d3d0ac1a918449`:

    cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh 1601 1800 >> /root/swarm/out.txt 2>&1 < /dev/null &

Results in `/root/swarm/keep/`. About every two hours: copy new `cleanh.*.txz` (and any `.rec.txz`) unopened, and `status.txt`, to `candidate/tracks/6/raw/cleanh/`, commit, push. Report at once a unit line that is not "0 with a fault, 0 only ...", `FAILED` or `STOPPED`, with the last 30 lines of `/root/swarm/out.txt`.

## Only on this machine, and how to get it again
- Fault search units finished since the last push (two hours at most); a lost one is simply played again.
- `/root/g4search`: `git fetch origin 79babcf769e4e315963d8720b8d3d0ac1a918449`, `git worktree add --detach /root/g4search FETCH_HEAD`. Before the first start copy `candidate/tracks/6/raw/cleanh/*.txz` into `/root/swarm/keep/`, so those units are not played again. Builds and networks are made by the scripts themselves.
- Everything else (`/root/t1port`, `/root/t1work`, `/root/spare`) is rebuilt by the scripts or already on a branch.

## Finished for the builder on this machine
Fault search units 1601 to 1618; part 9 of the reader's real test (Jan 2, 03:14); part 9 of the drawer stage (Jan 1, 00:07), of `ceil1` (03:15), `ceil2` (04:42) `copy2` (12:51, with the spare runs 788 to 799 added at 09:16) and `switcher2` (22:30), and spare runs 2164 to 2187 for helper 4 (23:16). The old form's copy stage was stopped at the builder's order and is unread.

## To know
Some of my commits up to `680450fab` name an AI model in their closing line, and so do the commits `run.sh` makes itself; the rules forbid that. My own new commits don't. Nothing was rewritten.
