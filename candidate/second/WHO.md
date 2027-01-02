# `g6`: who plays what (Jan 2)
The rule is [`../docs/SECOND_OPINION.md`](../docs/SECOND_OPINION.md). Tracks 2, 3, 4 and 5: no fixed opponent takes part, both sides are our own builds. Nobody looks at who won.

## Step 1: trial, then speed (about 50 minutes, 20 of them building)
1. Pause the fault search: `touch /root/swarm/stop`, wait for "cleanh: STOPPED". Push the finished units as before. From then on nothing else computes.
2. `git fetch -q origin claude/youthful-thompson-ap1qo2 && git worktree add --detach /root/second COMMIT` (the commit in the message).
3. `cd /root/second && bash candidate/match/pairs.sh /root/swarm none secondtry 1 2` with its output in `/root/swarm/secondtry.txt`. It keeps the folder `/root/swarm`, in which `g4` played its clean games, builds `g6` beside it and plays two units of four games. No winner is kept.
4. **Tracks 4 and 3 only,** when that is over, nothing beside it: `V=/root/swarm/vs; python3 candidate/second/cost.py $V/g4/salamence/target/release/salamence-engine $V/g6/salamence/target/release/salamence-engine /root/swarm/nets/r8.bin /root/swarm/nets/wr1.bin candidate/second/rec/*.xz` (about 17 minutes).
5. Send the builder: the lines of `/root/swarm/keep/status.txt` with "secondtry", the output of step 4, `tail -5 /root/swarm/logs/build.g6.txt`. Then start the fault search again as before (`rm /root/swarm/stop` first) until step 2's order comes.

Something refuses or fails: send the last 20 lines, mend nothing.

## Step 2: the match `second1`, only on the builder's word
It starts when the manager has said go. Commit and command come with that word.

| Track | Units |
|---|---|
| 2 | 1 to 20 |
| 3 | 21 to 40 |
| 4 | 41 to 60 |
| 5 | 61 to 80 |

- `bash candidate/match/pairs.sh /root/swarm none second1 FROM TO`, detached; about 45 minutes a unit, 14 to 16 hours in all. After a restart the same command: finished pairs are skipped. Keep a background watcher of your own running.
- Before every unit it asks `pairs.py` whether the unit is what the rule says, and plays nothing if not.
- Results: `/root/swarm/keep/second1.U.txz`. Copy them **unopened** to `candidate/tracks/N/raw/second1/` on your branch every two hours and at the end, commit, push.
- Write to the builder at the start (the "starts" line), at once for FAILED or a unit line that isn't "0 with a fault", and at ALL DONE. A fault is no reason to stop. Nobody computes a score.
