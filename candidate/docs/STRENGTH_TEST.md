# The strength test against Salamence v1.6: rule of the first try (Dec 29)

**Result: passed at the first try, 50.78 ± 0.68 [50.09, 51.46]** (played from 14:40 UTC, read at 21:07; manager's recount the same). Raw files and output: [`../results/phase1/strength1/`](../results/phase1/strength1/). The rule below is as it stood before the first game.

Set by the manager at 01:42 and 08:55 UTC on Dec 29. It decides whether our bot is better than the newest Salamence. It is not the final test.

| | |
|---|---|
| **Games** | 16,000 in real Showdown (`6b6a5c7b`), 80 units of 100 pairs: odd units closed sheets (8,000 games), even units open sheets (8,000) |
| **Pairs** | two games with the teams swapped, sides of the table in turn; memories start empty every 50 pairs; two games at once on a machine, nothing else beside them |
| **Time** | 2 s a move, 6.8 s for the preview, both sides alike; both are warmed up on an invented position before the first clock |
| **Ours** ("new") | build `g2` (`candidate/build/`, base v1.6), network `r8` (`dcc70495`) with 8-bit weights, preview network Salamence's own (`aff47bdc`), settings `$BASIC:w8=1` |
| **Salamence** ("old") | commit `8b0896f8ad117529aa256e08ba48906280168b40` built without any change, network `c64` (`46a47ab6`), its own preview network, settings `$BASIC` (the same as ours but for `w8`), 16-bit weights as it plays today |
| **For both** | the same harness files, a refused choice is answered again in 0.7 s |
| **Teams** | the first try's: all **75** fresh teams not reserved for the final test (at least 70 were asked for), from tournaments since Dec 24, no team in any store of ours or Salamence's; `candidate/match/teams/try1.txt`, sha256 below |
| **Seeds** | `strength1` + unit number |
| **Machines** | nine, cloud, four cores with AMX and VNNI: 0 plays units 1 to 9, helper N units 9N + 1 to 9N + 9, helper 8 73 to 80. The program files may differ between machines, never inside a unit |
| **Cost** | about 57 machine-hours, 6 to 7 hours on nine machines |

**Verdict:** all 16,000 games together, by pairs, 95% interval. **Passed: lower end above 50.** Closed and open sheets apart and machines are described only.
**Memories:** fifty pairs share a memory, so pairs aren't quite independent. The verdict stays by pairs. If the lower end by memories is at or below 50 while the one by pairs is above, both stand in the same sentence wherever the result is told.
**What a pass would show:** our whole build beats Salamence v1.6 on fresh teams, on cloud machines at 2 s. Two things differ between the sides: the battle network (`r8`) and Salamence's own 8-bit weights, which let it think more in the same time; so it would not show how much is `r8` alone. The 0.7 s for a second asking is given to both sides (v1.6 as released takes the full time again there; it happens only after a hidden trap or seal). It says nothing about machines without AMX, such as the ladder's.
**One look,** when all 80 units are there: `python3 candidate/match/pairs.py DIR strength1 80`. It refuses an incomplete match, and one whose networks, settings, teams, time, pairs or runner aren't those of this rule (they stand in `pairs.py` by hand, not taken from the runner) or whose two sides ran the same program. It prints faults and pairs begun again before any score. No peek before that; the machines' status lines show faults only.
**A fault** (illegal answer, stand-in, crash, a turn over 3 s in all) doesn't stop the match. It is reported with the result, gets a cause and a repair, and the clean games start again.
**After a stop** of a machine only unfinished pairs are played again, with the same seeds. An engine that dies doesn't stop its game: it is started again, the game goes on and counts, and the crash counts as a fault of its side. If the runner itself dies or is stopped, its open pair is played again; every such pair is listed with the result: how often it was begun, in whose answer the runner died, and who had won its first game if that was over. If a machine is lost with its disk, the unit starts from zero; the status file shows that, and I say so with the result.
**A second try,** at 99%, needs a changed bot, new seeds and only teams that turned up after this draw.

**What it can see** (interval ± 0.65 to 0.7): a true edge of 0.5 points passes about 3 times in 10, 1.0 about 8 in 10, 1.5 nearly always, none at all 1 time in 40. Our best estimate of the edge is 1.1 (51.08 ± 0.98, development teams).

**It starts** when these are there, and the manager has said go:
- [x] preview match read (13:30 UTC, Dec 29): 50.43 ± 0.69, missed; Salamence's own `c128` chooses four and leads on both sides
- [x] 4,000 clean games of exactly this build (14:39 UTC, Dec 29): units 1 to 40 and one more, 4,100 games, 2,100 closed and 2,000 open, 86,963 moves, no fault of any kind, slowest move 2,444 ms, slowest preview 6,980 ms, nothing begun again; `results/phase1/clean/`, `python3 candidate/match/clean.py candidate/results/phase1/clean cleanr 41`
- [x] teams drawn once (13:53 UTC, Dec 29): 100 for the final test, locked away outside the repository (sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1`), 75 for this try (sha256 `eaba6b1fcb7fce2c8d16221b9b6556a34b9e83dc83dcbc1a1442a9756ab2e416`); no six in both
- [x] the teams' sha256 written into `pairs.py`
- [x] every machine's program file among those of the clean games
- [x] this file committed; build and runner are the folders `candidate/build/` and `candidate/match/` of the same commit (runner's mark in every unit: `57c29d22`)
- [x] the manager's go (14:40 UTC, Dec 29), with commit `0afe0c6af6b2f8eb3dbefa584068dc95a0db7d1a` on all nine machines
