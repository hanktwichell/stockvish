# The strength test against Salamence v1.6: rule of the first try (draft, Dec 29; nothing drawn, no game played)

Set by the manager at 01:42 and 08:55 UTC on Dec 29. It decides whether our bot is better than the newest Salamence. It is not the final test.

| | |
|---|---|
| **Games** | 16,000 in real Showdown (`6b6a5c7b`), 80 units of 100 pairs: odd units closed sheets (8,000 games), even units open sheets (8,000) |
| **Pairs** | two games with the teams swapped, sides of the table in turn; memories start empty every 50 pairs; two games at once on a machine, nothing else beside them |
| **Time** | 2 s a move, 6.8 s for the preview, both sides alike; both are warmed up on an invented position before the first clock |
| **Ours** ("new") | build `g2` (`candidate/build/`, base v1.6), network `r8` (`dcc70495`) with 8-bit weights, preview network Salamence's own (`aff47bdc`) unless the preview match changes it, settings `$BASIC:w8=1` |
| **Salamence** ("old") | commit `8b0896f8ad117529aa256e08ba48906280168b40` built without any change, network `c64` (`46a47ab6`), its own preview network, settings `$BASIC` (the same as ours but for `w8`), 16-bit weights as it plays today |
| **For both** | the same harness files, a refused choice is answered again in 0.7 s |
| **Teams** | the first try's: every fresh team not reserved for the final test, **at least 70**, from tournaments since Dec 24, no team in any store of ours or Salamence's; `candidate/match/teams/try1.txt`, sha256 below |
| **Seeds** | `strength1` + unit number |
| **Machines** | nine, cloud, four cores with AMX and VNNI: 0 plays units 1 to 9, helper N units 9N + 1 to 9N + 9, helper 8 73 to 80. The program files may differ between machines, never inside a unit |
| **Cost** | about 57 machine-hours, 6 to 7 hours on nine machines |

**Verdict:** all 16,000 games together, by pairs, 95% interval. **Passed: lower end above 50.** Closed and open sheets apart, memories and machines are described only.
**One look,** when all 80 units are there: `python3 candidate/match/pairs.py DIR strength1 80`. It prints refusals and faults before any score and refuses to read an incomplete match. No peek before that; the machines' status lines show faults only.
**A fault** (illegal answer, stand-in, crash, a turn over 3 s in all) doesn't stop the match. It is reported with the result, gets a cause and a repair, and the clean games start again.
**After a stop** of a machine only unfinished pairs are played again, with the same seeds.
**A second try,** at 99%, needs a changed bot, new seeds and only teams that turned up after this draw.

**What it can see** (interval ± 0.65 to 0.7): a true edge of 0.5 points passes about 3 times in 10, 1.0 about 8 in 10, 1.5 nearly always, none at all 1 time in 40. Our best estimate of the edge is 1.1 (51.08 ± 0.98, development teams).

**It starts** when these are there, and the manager has said go:
- [ ] preview match read, preview network fixed
- [ ] 4,000 clean games of exactly this build, closed and open
- [ ] teams drawn: ... for the final test (sha256 ...), ... for this try (sha256 ...)
- [ ] this file committed with the build's commit: ...
