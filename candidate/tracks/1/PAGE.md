# Track 1: where it stands (kept up to date; last change Jan 2, 14:42 UTC)

**For a new session: this part is enough to go on from; the plan written before the first game follows below it unchanged.** Rules: `candidate/tracks/README.md` and `../1.md`. Reports go to the builder only. What happened when: `LOG.md`.

**Decided**
| Question | Result | Word |
|---|---|---|
| Teams change every pair (bar 1) | told less twin -0.38 ± 1.66, needed +2 | **closed** |
| One six throughout (bar 3), old form, sees everything | +6.71 ± 2.88, needed +3 | went on |
| Strangers, the drawer, **old form only** | +0.21 ± 0.32, lower end needed -1 | holds; not repeated for the new form |
| Strangers, `copy` (old form) | stopped unread | its 1,600 twin and 900 learner games are read by nobody before the track is over, seed 910032 not used again |
| Gain check of the new form, sees only Showdown's log (`ceil1`, `ceil2`) | +3.71 ± 1.80, needed +3 | goes on |
| Strangers, people's copy, new form (`copy2`) | +0.35 ± 0.26, lower end +0.09 | **holds**, recounted |
| Strangers, the one who changes after three games, new form (`switcher2`) | **-0.56 ± 0.25**, lower end -0.81, needed -1 | **holds by the rule, but a real loss**; recounted |

**In every report beside the numbers:** no gain shown against n76 (+1.30 ± 2.25); closed sheets not quite shown (+2.48 ± 2.62); a true gain under +3 quite possible; the drawer was held by the old form only. `copy2`: nothing gained in the first 20 games of a run (-0.28 ± 0.52). `switcher2`: the learner loses to such a player, most in the five games after the change (-1.60 ± 0.45), and its trust hardly falls. All of it is the simulator at 1,800 steps; nothing of it says anything about people or the clock.

**First test against fooling, `copy`: holds, narrowly** (the exploiter's gain +1.88 ± 1.42, allowed +2 in the middle; by the builder's word, recounted by the manager). My part 0 is in `raw/fool/`.

**Runs now: the second and last test against fooling, `student`, part 0** (runs 0 to 7 of 80, 200 games each in both arms, seed 920202, simulator only), since Jan 2, 14:38 UTC, about 8 hours by the builder's estimate. Rule: `../port/fool/README.md`; split: `../port/fool/WHO.md`. The folders `candidate/tracks/port candidate/match candidate/build candidate/lab candidate/final/bar2 versus` are those of the builder's commit `76e4c0fb3b`. The real test holds by the builder's word.
- In this checkout, nothing else computing beside it: `setsid nohup bash candidate/tracks/port/fool/run.sh student 0 /root/foolrun > /root/foolrun.txt 2>&1 < /dev/null &`. After any stop the same command again (then `>>`), finished games are kept.
- Hourly copy, closing lines of the commit in `TRAIL`: `setsid nohup bash /root/hourly.sh track:1 "/root/foolrun/fool/student/student.0.*" > /root/hourly.txt 2>&1 < /dev/null &` (`/root/hourly.sh` is `../port/hourly.sh`). Only on this machine: the games since the last copy.
- A background command of at most 115 minutes, again and again, to look whether it runs. Nobody opens a game file.
- To the builder: the starts line, FAILED or a stop, ALL DONE. **The one look is the builder's, not ours.**

What follows is how `switcher2` was run and read, all of it done.

**`switcher2`, part 0, is over since 00:05 UTC on Jan 2, its files are on this branch; How it ran: part 0 (runs 0 to 471 of 4,720, 20 games each, both arms, seed 910043).** Rule and sizes: `../port/README.md`, `../port/size.txt`. Split over the machines: `candidate/tracks/port/SWITCHER2.md` on the builder's branch `claude/youthful-thompson-ap1qo2` (`bdad724950`).
- In the checkout on `claude/garchomp-track-1` (here `/home/user/vgc-engine`), nothing else computing beside it. Program sources as at `f78fcbf9c`:
  `setsid nohup env -u NETS -u PV bash candidate/tracks/port/run.sh switcher2 0 /root/t1port >> /root/switcher2.log 2>&1 < /dev/null &`
  (here the log is `w.switcher2.log` in the session's scratch folder). After any stop the same command again: finished games are kept.
- Beside it the hourly copy to `raw/hourly/` (`hourly.sh` at `1d5d3fa2d8` on the builder's branch, saved as `/root/hourly.sh`), with the commit's closing lines in `TRAIL`:
  `setsid nohup bash /root/hourly.sh track:1 "/root/t1port/switcher2/switcher2.0.*" > /root/hourly.txt 2>&1 < /dev/null &`
- A background command that ends after at most 115 minutes, again and again until ALL DONE: without one the machine may be put to sleep while the session is idle (the builder's explanation of the standstill; here it went down with one running). At each end: does the program run, how many lines, is `err.txt` empty. Nothing else is looked at.
- Runs 432 to 471 were played on track 2's machine and put into my files at 20:50 UTC (track 2's commit `f6e987571`); my program skips them.
- **Standstill:** the machine was down from some time after 16:02 to 17:10 UTC on Jan 1, started again 17:12, up to 70 minutes lost, no finished game.

**At ALL DONE**
1. My part says "ALL DONE switcher2 part 0": tell the builder. **Nobody reads before all ten parts say so and the builder writes that it is time.**
2. Fetch the other parts unopened into `raw/strangers/`: `swarm/switcher2.K.{seen,twin}.txt.xz` and `.status` from `claude/garchomp-helper-K` (K 1 to 8), `candidate/tracks/1/raw/strangers/switcher2.9.*` from `claude/garchomp-track-6`. Compare each with the branch's blob, 9,440 lines a file. Commit and push unread.
3. One look: `python3 candidate/tracks/port/strangers.py candidate/tracks/1/raw/strangers switcher2 | tee candidate/tracks/1/raw/strangers/result.switcher2.txt`. Log, this page, push, whole output unchanged to the builder, who recounts.
4. Lower end at least -1: the strangers' test is held, and the builder decides about the real test on Showdown (`PORT.md`, `REVIEW.md`). Lower end under -1: **the track is over.** No second try, no more games, no retuning.

**Only on this machine, and how to get it again**
- `/root/t1port/switcher2/`: the games since the last hourly copy, an hour's worth at most. On a new machine: unpack `raw/hourly/hourly.switcher2.0.{seen,twin}.txt.xz` to `/root/t1port/switcher2/switcher2.0.{seen,twin}.txt` and the status file likewise, compare with `hourly.sums`, then the command above. (`raw/strangers/switcher2.0.*` is the runner's own copy; take the one with more lines.) Going on from the files after a stop has happened here twice; from a copy on another machine is **not tried**.
- `/root/t1port/target` and `nets`: `run.sh` makes them anew and plays the fixed games before it goes on.
- The unread games of the stopped `copy` stage, in the session's scratch folder under `w/copy/`. Not needed for anything; lost if the machine is.

---

# Track 1: give `g3` the student's learning (page written before the first game)

**Checked first, against code and log**
- **`g3` remembers nothing across teams.** Its memory is filed under name *and six* (`opp_memory.js`, `keyOf`). In bar 1 two new teams come every pair, so it only has something when a six comes back (among 100 teams, about one game in three over 50 pairs), and the program forgets its guess at the kind of opponent after every game (`main.rs`, `fresh`). So in bar 1 a reading of replies that carries over from six to six would be new, not a repeat.
- **The student's +6.1 can't be split from its files.** Its twin had no memory of sets, leads or results. `g3` has. That part must come off.
- **Not tried before in this form.** Closed: full trust for everybody, and full trust after telling an engine in time. Not closed: trust in degrees, earned on turns seen. The nearest numbers: +3.84 ± 1.08 (an engine), -10.9 and -11.2 (people's copy, a drawer).

**What changes, if it is ever built:** `salamence/src/main.rs` (the choice after the search), `past.rs`, `engine/harness/opp_memory.js` (a file by name alone).

**Built for the ceiling** (`src/`): `g3` in the simulator with `r8`, `c128` and the ladder model at preview, and its own memory by six as the harness keeps it: shown sets, leads, fours, own results, turn 1. *Left out of both sides:* the memory's guess at the unseen back two, the stat points, the 6.8 s preview (0.3 s here). Search 16 bits, which at fixed steps changes next to nothing.
- **twin:** `g3` with that memory. **learn:** the same, and the student's reading of replies, starting from nothing in every run. **full:** the same with the student's own preview instead of `g3`'s. **told:** the reading fitted beforehand on 1,500 other games against this very engine, trust too. Nobody could know that in a match: it is the ceiling of this kind of reading.

**Engines, two lists**
| List | Engine | Kin to the five fixed ones |
|---|---|---|
| Ceiling and all tuning | Metagross's search with n76 (`242be4308`; search of the bench tree `5e12f1177`) | n76 is the network before n122, the search nearly v0.2's: close to Metagross v0.3 |
| | Salamence's search with a64 (`5a3d13118`), v1.3's settings | nearly our own search: close to Salamence v1.6, and to Dragonite v1.14.1 and v1.15, which play Salamence's moves |
| Deciding match only, not met before | **Dragonite v1.12** (`c4dcef458b26f68b84c15c54fca088e4c74f5567`), **Tyranitar v1.10** (`c1970a17d1890a5bf64061f40e3d8431628a3ad0`, through the harness of v1.9, `a47ea9f045a007ec1902784da81d9dc81350bfe3`) | forerunners of the fixed ones, see below |

*Second list changed on Dec 30, 10:50 UTC, at the manager's word, while the ceiling runs and with no score read. Before: Dragonite and Tyranitar v1.8, which are among bar 3's returning opponents. No game is played against the new two before the deciding match.*
- **Why these.** Dragonite v1.12 is the last that chooses its own moves; v1.13 plays Salamence v1.4's. Tyranitar v1.11 has exactly the match settings of v1.12, a fixed opponent, so it would be nearly that opponent; v1.10 has an older judge and lost to v1.11 712-888.
- **Not quite untouched:** no match of ours has used either. But our log has quoted results of Versus against Tyranitar v1.10, and counted from recorded games how often it repeats its first action (53 ± 8%). Nothing was fitted on it.
- **To stand beside the result of the deciding match** (the manager's condition, Dec 30): the results of Versus against Tyranitar v1.10 that our log quotes. Score of Salamence, from `candidate/docs/LOG.md` and `EVIDENCE.md`: v1.4 60.0 ± 2.0 closed, 54.9 ± 2.1 open; v1.2 55.2 closed, 56.1 open; also v1.11 against v1.10, 55.5 ± 2.4 (its session, simulator).
- **Settings, from their own matches on main (`69d7349aa`):** `versus/results/salamence23/run.sh` (Dragonite v1.12, open; `A_SPEC`) and `salamence24/run.sh` (closed; `A_SPEC`); `salamence20/run.sh` (Tyranitar v1.10, open; `B_SPEC`, `TYR_TRUST=0.3/0.05/0.5/0.95`) and `salamence22/run.sh` (closed; `B_SPEC`, `TYR_TRUST=0.65/0.05/0.2/0.95`). Whether they build and start in our runner is tried after the ceiling's games are over.

**The ceiling test.** Fixed steps, **1,800** a move on both sides (written as 1,200 at first; raised after the trial for speed, before the first counted game and with no score read: see the log), development teams, own previews, half the runs open, half closed sheets, runs of 100 games. The opponents remember nothing. Command: `ceiling.sh PROGRAM NETS OUT`; read once by `read.py OUT` when everything is there and committed.

| Part | Arms | Runs an arm and engine | Games | Seeds |
|---|---|---|---|---|
| Teams change every pair (bar 1) | twin, told | 30 | 12,000 | 910001, 910002 |
| One pair of teams throughout (bar 3) | twin, learn, full | 24 | 14,400 | 910011, 910012 |

`told` is fitted on the twin's own runs, the even runs' on the odd ones and the other way round, so no run is played by something that saw it.

**What is compared:** an arm less the twin, run by run on the same teams and seats, both engines together; 95% interval from the runs. Expected size: ± 1.7 (changing), ± 3 (one six).

**Drop rule. In every line the MIDDLE counts, not an end:**
- Changing teams: told less twin **under +2**: bar 1's part is closed.
- One six: the better of learn and full, less the twin, **under +3**: bar 3's part is closed. (The better of two flatters by about a point; a ceiling may be kind.)
- Both closed: the track is over. No second form, no more games.
- Printed beside it, deciding nothing: the first 10 pairs and all 50, each engine, open and closed, how much better replies are guessed.

**The real test, if a part passes:** real Showdown, 2 s, the port, against `g3` with its own memory, first list; 4,000 games a side, new seeds. **Dropped** if the middle of the gain is under +1. **Dropped** if the lower end is below -1 against people's copy, against a player drawing from `a64`'s policy, or against one who plays like an engine for three games and then like people's copy; those three in the simulator with enough games for ± 0.7 (about 20,000 a side). Fooling: the exact-copy exploiter and the student may gain at most 2 points more against it than against `g3` (middle). The deciding match, by the builder, as the brief says.

**What the ceiling can't show:** 1,800 steps are under a third of a 2 s move, and leaning paid more with longer searches (-0.3 at 100 steps, +1.6 at 400, +4.3 at one second). So a result just under the bar is a weaker "no" than it looks; it closes the part all the same. It says nothing about people.

**I expect:** told +2.5 (0 to 5) with changing teams; with one six +3 (-1 to 7). **Odds:** bar 1's part goes on 55%, bar 3's 45%. Kept in the end, either part: **8%**; the likeliest end is people's copy and the drawer, or two engines never met.

**Cost:** about 26,000 games, about 23 hours on this machine alone (AMX and VNNI both there). A trial of a few games with seed 910900 comes first, for faults and speed only. If the trial shows it can't be over by Dec 31, 14:00 UTC, the steps are lowered, before the first counted game, and it is written in the log.
