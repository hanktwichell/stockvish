# Track 5: where things stand (handover). Updated Jan 2 21:20 UTC

A new session can take over from this page. Reports go to the builder only (session_012Cc21XYDz7tqqmuCY71YFC). The rules in `candidate/tracks/README.md` bind. No score is opened here.

## The own idea: ended Dec 30
Rule 2 dropped at the pre-check; rule 1 stopped on its price (loses 1.82 [1.09, 2.55]); the manager closed the track. The half page as written before the first game is below; `LOG.md` has the figures. Since then this machine plays jobs the builder sends.

## Done Jan 1: spare runs of `switcher2` (both arms, for other helpers)
All four sent; the hourly copies are stopped. The commands below are the record.
| Runs | For | State |
|---|---|---|
| 2668 to 2831 | helper 5 | sent, checked by the builder (`e06648ac7`) |
| 3696 to 3775 | helper 7 | sent Jan 1 19:19 |
| 1784 to 1887 | helper 3 | sent Jan 1 21:27 |
| 3132 to 3179 | helper 6 | sent Jan 1 22:30 |

- The fourth job (detached; output `/root/spare4.txt`): `until sed -n "/runs 1784 to 1887 of/,\$p" /root/spare3.txt | grep -q "ALL PLAYED"; do sleep 15; done; sleep 15; CHUNK=48 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 3132 3180 /root/spare` (after a restart, if job 3 is sent: the spare.sh part alone).

- Started (detached; output `/root/spare3.txt`):
  `for j in "2668 2832" "3696 3776" "1784 1888"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done`
- After a restart: the same loop, without the jobs already sent; finished runs are skipped. "same program ..." must stand at the start of each job, else send the builder the last 20 lines of `/root/spare3.txt`.
- **Nothing else may compute beside it.** Only packing and pushing.
- After each "ALL PLAYED": copy `/root/spare/spare/switcher2.FIRST-END.{seen,twin}.txt.xz` unopened to `candidate/tracks/5/raw/spare/`, commit, push, send the commit and the two sha256.
- Hourly copies of unfinished runs (detached; output `/root/hourly.txt`; goes to `raw/hourly/`; `touch /root/hourly.stop` ends it; start again after a restart):
  `git show 1d5d3fa2d89a848d946aab1a79e577b88e560e07:candidate/tracks/port/hourly.sh > /root/hourly.sh`, then from this checkout
  `TRAIL='<closing lines of a commit>' setsid nohup bash /root/hourly.sh track:5 "/root/spare/spare/switcher2.1784-1888.*.txt" "/root/spare/spare/switcher2.3132-3180.*.txt" /root/spare3.txt /root/spare4.txt > /root/hourly.txt 2>&1 < /dev/null &`
- A background watcher (`sleep`, up to 2 hours, started again each time) must stay alive until all jobs are done: an idle session's machine can go down.

## What runs now: `student 2b` (test against fooling, second half of part 2: runs 20 to 23)
Started Jan 2 21:18 UTC from this checkout (files of `76e4c0fb3`, committed here as `8204e22cb`), program `c2ea87dbb2ca`; 7 to 10 hours, simulator only. Rule: `candidate/tracks/port/fool/README.md`, `WHO.md`. **Nothing else may compute beside it.**
- Command (the same after a restart, finished games are kept): `setsid nohup bash candidate/tracks/port/fool/run.sh student 2b /root/foolrun > /root/foolrun.txt 2>&1 < /dev/null &`; it pushes its raw files itself (to `candidate/tracks/1/raw/fool/` on this branch). A game file grows only when 200 games end (2 to 5 hours).
- Hourly copy: `cp candidate/tracks/port/hourly.sh /root/hourly.sh; rm -f /root/hourly.stop`, then with `TRAIL`: `setsid nohup bash /root/hourly.sh track:5 "/root/foolrun/fool/student/student.2b.*" > /root/hourly.txt 2>&1 < /dev/null &`
- Keep a background wait (at most 115 minutes each). Message the builder at "starts", PLAYS DIFFERENTLY, FAILED, a stop and ALL DONE. Nobody opens a file; mend nothing.

## Done Jan 2: the match `second1`, units 61 to 80 (`g6` against `g4`, both ours)
All done 21:14 UTC, from `/root/second` at `e5ba9b92c0`; 20 units pushed unread in `raw/second1/`. No fault; unit 79 had `{'trapped': 3}` in 2 games. 
## The fault search (paused for the match)
Stopped Jan 2 06:36 before unit 2441 (`/root/swarm/stop` is there; units to 2440 pushed; unit 2437 had `{'trapped': 2}`, no fault). It goes on only on the builder's word.
- `cleanh`, g4 against g4, programs `a8a2a077`. Units 2401 to 2417 done and pushed (`raw/cleanh/`), each "0 with a fault, 0 only a hidden trap or seal". **Stopped before unit 2418** by `/root/swarm/stop`.
- To start (again, also after a restart): `rm -f /root/swarm/stop`, then
  `cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh 2401 2600 >> /root/swarm/out.txt 2>&1 < /dev/null &`
  (finished units are skipped).
- About every two hours: new `/root/swarm/keep/cleanh.*.txz` unopened to `raw/cleanh/`, commit, push. A unit line that says anything else, FAILED, or an unasked STOPPED goes to the builder at once (with the last 30 lines of `/root/swarm/out.txt`); repair nothing.
- `touch /root/swarm/stop` on Jan 3 at 22:00 UTC or when asked.

## Only on this machine, and how to get it again
- Worktrees (fetch `claude/youthful-thompson-ap1qo2` and `claude/garchomp-track-1`, then `git worktree add --detach DIR COMMIT`): `/root/hand` at `bdad724950` (spare.sh), `/root/t1` at `f78fcbf9c` (the program), `/root/g4search` at `7ca9f3caa` (fault search).
- `/root/spare` (build, networks, run files) and `/root/swarm` (bench, builds, networks, `keep/`) are rebuilt by `spare.sh` and `pairs.sh`. Lost with the machine: runs since the last hourly copy, and units not yet pushed.

## Also
- Finished and pushed, unread: `repair1` units 1 to 24, `tune` (6 settings), the copy's entry test, part 3 of the judge check, spare runs of `copy2` (384 to 399, 456 to 479). The copy at equal search is unfinished (1309 of 4,000 pairs, `raw/equal.partial.xz`).
- **Against the rules:** this branch's commit messages up to `e06648ac7` name an AI model in their closing lines. History is not rewritten; later commits leave the name out.
- The remote answers a push with "This repository moved" (to `hanktwichell/stockvish`); pushes to the old address still arrive. The remote is unchanged.

---

# Track 5: draw only where it costs nothing (bar 2). Written Dec 30, before the first game whose result counts

**The idea and where it lives.** The player takes the likeliest move of the search's mix (`take`). Two other rules, built into a copy of the bench's `many.rs` (`draw.rs` here; `build.sh`), with `Found.each` (win chance of a move against the opponent's solved mix) and `Found.game` (the table). Candidates: the likeliest move, and every other with a share of 0.15 or more whose `each` is at most 0.01 below the likeliest one's.
- **Rule 1:** draw among the candidates by their shares.
- **Rule 2:** play the candidate whose worst column is best (loses least if they know it).

**Checked against code and log.** Neither rule was tried. Two things speak against them.
- In a solved game every move of the mix is worth the same against the opponent's mix, up to the solver's and the dice's noise. So rule 1's "costs nothing" is what the search already believes of the whole mix, and drawing from that mix has cost 1.71 ± 0.41 (four kinds of turn, 400 steps). The value filter helps only if a longer search's values are good enough to leave out the moves that cost.
- The manager closed drawing on Dec 28 ("that road ends"). This track reopens it only for choosing by value, which that did not cover.
- `b64` in the log, **`r8` here** (our battle network). No ladder model in the bench's player, as in the log: `g3` leans on one, so its `each` differs.

**Before anything** (recording, 300 pairs of self-play each, both sides' every choice of moves): share of choices with two candidates or more, and share in which the best worst case among candidates is 5 points or more above the likeliest one's. 400 steps, seed 950100, decides; 100 steps, seed 950101, is shown beside. `RULE=0 STEPS=400 draw rec r8 dev.txt OUT 300 4 950100`.
**Drop, on the point estimate:** rule 1 if two candidates exist in under 1 choice in 5; rule 2 if the better worst case exists in under 1 in 10.

**Ceiling** (no clock, fixed steps; player at 400 steps = "values from a four times longer search"; random fours, open sheets, development teams). For each rule still in, the test most likely to end it comes first; if it does, the other is not run.
| | First | Then |
|---|---|---|
| Rule 1 | price | exploiter |
| Rule 2 | exploiter | price |
- **Price:** the rule against the likeliest move, both 400 steps, 6,000 pairs (12,000 games, about ± 0.75), seeds 950201 (rule 1), 950202 (rule 2). **Stop if the point estimate of the loss is over 0.7.**
- **Exploiter:** exact copy, rule included, asked 6 times, its own search 1,600 steps, 2,000 pairs, seeds 950301, 950302. The log had 4,000 pairs over trust 0, 0.5, 0.75, 1; to fit both rules before the deadline, **4,000 pairs as in the log if only one rule is still in; 2,000 pairs for each if both are** (`draw.rs` draws the four levels either way; about ± 3 and ± 2). "Reading gains" = mean of the three trusts above 0, less trust 0. **Stop if its point estimate is over 6 points.**
- Point estimates on both, so that a stop needs no proof and a pass is only a pass to the real test.

**Beside it:** the copy's score when both search equally long: likeliest move, player 100 steps, exploiter 100 steps and 6 asks, 4,000 pairs, seed 950400, all four trusts. Highest level and reading gain with 95% intervals. No rule rests on it.

**Real test** (only for a rule that passes the ceiling): the same at 100 steps (our own values), then the builder's deciding match as the brief says (copy's score down by 3 or more; 16,000 games at one second against `g3`, lower end above 49.5).

**What I expect.** Two candidates in about 4 choices in 10; a 5-point better worst case in 1 to 3 in 10. Rule 1: price 1.0 (0.3 to 1.7), stopped. Rule 2: price 0.3 (-0.5 to 1.5); reading gains 9 (6 to 13), stopped. **Odds that a rule passes the ceiling: 1 in 7; that bar 2's 55 is ever met by this: under 1 in 20.**
