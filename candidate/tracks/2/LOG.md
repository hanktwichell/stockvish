# Track 2: log
## Dec 30, 09:44 to 09:57 UTC: checked before the page
- `check.sh`'s first question: this machine has **no AMX** (VNNI yes). Said to the builder; nothing with a clock here.
- `lab/setup.sh` stopped in the build: v1.4's commit isn't in a fresh shallow clone, so `git show` wrote an empty `habit.rs`. Mended here by reading the two files from GitHub; the script itself is unchanged.
- Trials for faults, no score read: seed 23 (120 positions made again without games to the end, twice, then 40), seed 929999 (40 positions, 4 games each). Without the matrix unit's rounding 42 of 120 came out the same (nearly all openings); with it in software 120 of 120.
- Both seats: closed, see `PAGE.md`.
- `read.py` tried on made-up outcomes: a planted share of 0.5 was found as 0.46, a planted 0 as -0.01.
## Dec 30, 14:43 UTC: the ceiling test, read once. **Dropped**
Raw files committed first (`97f58a08`); output in `result.txt`. Set A: 3,000 of 3,000 positions made again exactly. Set B: 10,000 of 10,000, no fault, 257 minutes.
- **(a) fails.** Boards where both sides can still evolve: `r8`'s squared error is 9.7% *lower* than where none can [-47.8, +44.8]. Asked: at least +5%. Expected: +10%. By the rule the track stops.
- **(a) was a poor test.** I promised an interval of about ± 15 and got about ± 46, because after turn 1 few boards have two Megas to come and on turn 1 few have none. It doesn't show that `r8` reads such boards as well as others; it only fails to show that it reads them worse.
- **(c) passes by itself.** On 5,936 boards with a Mega to come, the seven numbers remove 4.4% of the squared error [+1.5, +7.1]. Asked: 2%. Expected: 1%. So I was wrong there: `r8` does miss something.
- What it misses isn't what the brief named. Today's board with the evolved **facts** (damage, Speed, order): +0.5% [-0.4, +1.5], not shown. `r8`'s answer to the **evolved board**, mixed in at a weight of about 0.4: +5.0% [+2.3, +7.6]. Used without the mixing both make it worse (35.7% and 10.4% more error). The 5.0% was a reported line, not a deciding one.
- 5% of the squared error is a typical error of about 12.2 instead of 12.5 points, on games `r8` played against itself at 100 fixed steps. Nothing shows that it wins games.
- The rule asked for both. (a)'s weakness was mine to see before the test; I don't change the rule after the look. The idea as briefed is **not shown** and stops here. Nothing else was run.
- Both seats: closed, zero (13,000 positions, at most 0.000004 apart).
## Dec 31 to Jan 1: jobs for the builder (no score read in any of them)
- Dec 31, 10:08. The machine had changed: now with AMX. My own patch taken out of the lab tree. Perfect-judge check, part 0: 500 games, 10:14 to Jan 1, 06:10 UTC, 19.9 hours instead of 13, no fault.
- Jan 1, 06:28. Fault search of `g4` (`cleanh`, units 2601 on). Paused 07:49 to 09:14 for `copy2`, and from 14:12 on for `switcher2`. 18 units, 1,800 games, no fault.
- Jan 1, 07:59 to 09:13. `copy2`, runs 788 to 799.
- Jan 1, 13:51. `spare.sh` at the commit named for it ignores `CHUNK`; told the builder, moved to `bdad724950` with their word.
- Jan 1, 14:12 to 16:59. `switcher2`, runs 824 to 943. Runs 1296 to 1415 since 17:00.
- Jan 1, 18:19. Hourly copies of unfinished runs start; `NOW.md` written.
- Jan 1, 19:25. Two more spare jobs of `switcher2` from the builder, 792 to 823 and 1252 to 1295, queued behind the others; hourly copies cover them.
- Jan 1, 17:00 to 19:44. `switcher2`, runs 1296 to 1415, sent. Runs 432 to 471: 19:45 to 20:49, sent. Runs 792 to 823 since then. At 20:51, on the order of the builder, the last job was cut from 1252 to 1295 to 1268 to 1295, before its first game; helper 2 plays the other 16 itself.
- Jan 1, 21:33. Builder asked for a trial of the final test's programs (`tryall.sh`, `d8c4e0bb5`). Not accepted as it stands: it plays the fixed opponents. Wrote what would be allowed here and what an exception needs. 51 GB free.
- Jan 1, 21:32. Runs 792 to 823 done, sent. Runs 1268 to 1295 since then. The builder withdrew the trial and asked the manager.
- Jan 1, 21:33. The manager allowed the trial once, in a message to this session, on conditions (see NOW.md). Accepted; it starts after runs 1268 to 1295, from `5e92f2039`, where `blind.py` takes the winners out.
- Jan 1, 22:08. Runs 1268 to 1295 done, sent; the last spare job. Hourly copy ended. 22:10: the final test's trial `tryall.sh` (`5e92f2039`) started, about two hours.
- Jan 1, 22:32. The trial ended by itself after its first match: the script waits 60 s before the standstill, the four games were over sooner, its `kill` found nothing and ended it. Setup done (21 minutes), sal-closed played without a fault, standstill not tried. Nothing repeated, builder told.
- Jan 1, 22:42. Builder's repair `34032e405` (only `tryall.sh`): the blow comes after 15 s, the standstill moves to sal-open. Started again in the same folder; sal-closed isn't repeated.
- Jan 1, 23:14. **The trial: the reader (`read.py`) refused all three bars, "not our build".** It knows the program files of `g4` by checksum, and the one built here in `/root/final` is `71dc3f79`; the same sources (compared file by file) and patch gave `5b0040e4` in `/root/swarm` on this machine. The folder's path stands in the program, the likeliest cause, not proven. So nothing beyond its counts of faults and void games was tried. The rest went as it should: 28 units, 112 games, no fault, slowest move 2,295 ms, preview 8,098 ms; 4 void games from the two standstills, played again; both kills, went on; no broken start. Nobody looked at who won; `blind.py` took the winners out, I found none left. Runs: 22:10 (stopped by the script), 22:42 (to the end), nothing played twice but what the script voids or kills on purpose.
- Jan 1, 23:16. Fault search goes on from unit 2619.
- Jan 1, 23:35. The builder confirmed the cause (the folder's path in the program) and repaired the reader (`5599dbbac`). Read again between two units, no new game, no score shown: all three bars are read, our side clean, 317, 285 and 57 moves, and the unknown build is named, as the builder expected. **Trial accepted.** `keep/`, `final1.trial/`, `logs/` deleted unopened. Fault search: unit 2619 without a fault, on from 2620.
- Jan 2, 01:55. The builder ordered a trial of `g4`'s strength test here (`strength2try`, `edfbc2bea`). **Not started:** it plays Salamence v1.6, forbidden to the tracks, and the exception of Jan 1 was used up. The manager then ruled that only helpers 1 to 8 play it, no track.
- Jan 2, 05:16. Trial `secondtry` (`6be9ac177`, page `candidate/second/WHO.md`): `g6` against `g4`, both our builds, two units of four games on development teams. No fault, slowest move 2,157 ms, preview 6,856 ms, programs `fd2de769` and `5b0040e4`. No winner kept or looked for. Fault search: units 2601 to 2635 (3,500 games) without a fault, on from 2636 since 05:16.
- Jan 2, 06:41. Fault search paused on the builder's order after unit 2639: 39 units, 3,900 games, no fault. **Match `second1` started**, units 1 to 20 of 80 (`g6` against `g4`, rule `candidate/docs/SECOND_OPINION.md`), from `e5ba9b92c`, programs `fd2de769` and `5b0040e4`; the manager's go of 06:28 stands in the builder's log. Nobody looks at a score.
