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

## What this machine does now
**Part 9 of `switcher2`** (track 1's strangers' test in the form we could ship; split: `candidate/tracks/port/SWITCHER2.md` on `claude/youthful-thompson-ap1qo2` at `bdad724950`). Started Jan 1, 13:56 UTC; runs 4248 to 4719, 20 games a run, 9,440 games an arm. Nothing else may compute beside it. The checkout is this repository's, standing on this branch (`/home/user/vgc-engine`):

    setsid nohup bash candidate/tracks/port/run.sh switcher2 9 /root/t1port > /root/t1port.sw2.out.txt 2>&1 < /dev/null &

- Work folder `/root/t1port/switcher2/` (`switcher2.9.status`, `switcher2.9.twin.txt`, `switcher2.9.seen.txt`, `err.txt`). Program `7a13f2579f7f`. It commits and pushes the packed, unread games about hourly to `candidate/tracks/1/raw/strangers/`.
- Is it running: `pgrep -af 'run.sh switcher2'`; `wc -l` of the two files. At least every two hours. A watcher keeps the machine awake: a background call `sleep 6900; date -u`, timeout 7200000, a new one each time one ends.
- After a restart of the machine: the same command again (finished games are kept), and the hourly copy below.
- **Hourly copy** of the unfinished files (order of Jan 1, 18:19 UTC), to `candidate/tracks/6/raw/hourly/`: `/root/hourly.sh` is `candidate/tracks/port/hourly.sh` at `1d5d3fa2d89a848d946aab1a79e577b88e560e07`. `rm -f /root/hourly.stop`, set `TRAIL` to the closing lines of a commit, then `setsid nohup bash /root/hourly.sh track:6 "/root/t1port/switcher2/switcher2.9.*" > /root/hourly.txt 2>&1 < /dev/null &`. Only for a lost machine; what is read in the end is the runner's own file.
- **Spare runs:** runs 4564 to 4719 (track 4, `a9cbaaaf6`) added to both files at 19:52 UTC, 3,120 games each, program not stopped. My program skips them; nothing more to do. If a lost machine's copies lack them, add them again with `spare_add.py` (`candidate/tracks/port/` on `claude/youthful-thompson-ap1qo2`): `FILE.xz TARGET 4564 4720 20`.

## After my part: 24 runs for helper 4 (order of Jan 1, 19:25 UTC, cut from 44 at 20:50; plan in `candidate/docs/LOG.md`)
Runs 2164 to 2187 (track 3 takes 2188 to 2207), wanted before 23:25 UTC. Queued again at 20:51, starts by itself after `ALL DONE` (`/root/hand`: `git worktree add --detach /root/hand bdad724950`):

    setsid nohup bash -c 'until grep -q "ALL DONE" /root/t1port/switcher2/switcher2.9.status; do sleep 15; done; sleep 30; CHUNK=24 bash /root/hand/candidate/tracks/port/spare.sh /home/user/vgc-engine/candidate/tracks/port switcher2 2164 2188 /root/spare' > /root/spare4.txt 2>&1 < /dev/null &

It must say "same program ...". Watch `/root/spare4.txt`. After "ALL PLAYED", at once: the two `.xz` from `/root/spare/spare/`, unopened, into `candidate/tracks/6/raw/spare/`, commit, push, message the builder the commit and the two sha256. The hourly copy also covers this job (second pattern `"/root/spare/spare/switcher2.2164-*.txt"`).

The machine restarted about 20:39 UTC; `switcher2`, the queued job and the hourly copy were started again with the same commands at 20:40.

## At `ALL DONE` (the status file; only then does the branch hold the same bytes)
1. One message to the builder. 2. The spare job above. 3. `touch /root/hourly.stop`. 4. The fault search again, with the command below.

## The fault search (paused for `switcher2`)
`g4` against itself; units 1601 to 1800; done and pushed unopened: **1601 to 1610**, all "0 with a fault, 0 only a hidden trap or seal". Next: 1611. Stopped with `touch /root/swarm/stop` ("cleanh: STOPPED before unit 1611"; the script removes the stop file when it starts). Worktree `/root/g4search`, detached at `79babcf769e4e315963d8720b8d3d0ac1a918449`:

    cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh 1601 1800 >> /root/swarm/out.txt 2>&1 < /dev/null &

Results in `/root/swarm/keep/`. About every two hours: copy new `cleanh.*.txz` (and any `.rec.txz`) unopened, and `status.txt`, to `candidate/tracks/6/raw/cleanh/`, commit, push. Report at once a unit line that is not "0 with a fault, 0 only ...", `FAILED` or `STOPPED`, with the last 30 lines of `/root/swarm/out.txt`.

## Only on this machine, and how to get it again
- Games of `switcher2` since the last push (an hour at most). On a new machine: unpack the newest of `candidate/tracks/1/raw/strangers/switcher2.9.*.xz` and `candidate/tracks/6/raw/hourly/hourly.switcher2.9.*.xz` (the longer file) into `/root/t1port/switcher2/` under the names above, then the same command; it plays what is missing. Tell the builder that this was done.
- `/root/g4search`: `git fetch origin 79babcf769e4e315963d8720b8d3d0ac1a918449`, `git worktree add --detach /root/g4search FETCH_HEAD`. Before the first start copy `raw/cleanh/*.txz` into `/root/swarm/keep/`, so those units are not played again. Builds and networks are made by the scripts themselves.
- `/root/t1port`, `/root/t1work` (builds, networks, work folders of the finished stages), `/root/spare`: rebuilt by the scripts or already on a branch. `candidate/tracks/1`, `lab` and `port` are on this branch as the builder named them (`19c3e78bf`, `a4df65f08`).

## Finished for the builder on this machine
Fault search units 1601 to 1610; part 9 of the drawer stage (Jan 1, 00:07), of `ceil1` (03:15), `ceil2` (04:42) and `copy2` (12:51, with the spare runs 788 to 799 added at 09:16). The old form's copy stage was stopped at the builder's order and is unread.

## To know
Some of my commits up to `680450fab` name an AI model in their closing line, and so do the commits `run.sh` makes itself; the rules forbid that. My own new commits don't. Nothing was rewritten.
