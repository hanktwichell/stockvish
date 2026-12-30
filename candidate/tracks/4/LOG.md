# Track 4: log
- **Dec 30, 09:44 to 09:58 UTC.** Set up. AMX and VNNI there; `swarm/check.sh` gives the same line as `reference.txt`. Trials on 8 positions of seeds 949000 to 949700 for faults and speed. Found and mended before any real game: the judge's second look ran against replies that never answered it, so a move could look 2 points better than it was; now both sides are solved again eight times on the way. With the new settings off, 12 games of fixed steps come out the same with and without the patch. The reader finds a planted 1.6 points in made-up runs and refuses an unfinished file.
- **Dec 30, 09:58 to 19:52 UTC. Ceiling test: no. No cause reaches 1.0 point a game, so the track stops here and nothing is built.** 600 positions, seeds 940000 to 940599 (games), 941000 to 941599 (2 s), 942000 to 942599 (long). Raw files committed before reading: `all.pos.xz`, `clock.out.xz` (aa8b54ec0), `long.out.xz` (051372275). Points a game for one side, 95%:

  | | expected | found | interval |
  |---|---|---|---|
  | all causes together | +0.8 | +0.72 ± 0.46 | +0.26 to +1.18 |
  | 1, cut moves | +0.3 | +0.24 ± 0.40 | -0.16 to +0.64 |
  | 2, endgames | +0.2 | -0.12 ± 0.29 | -0.41 to +0.17 |
  | 3, dice and time | +0.3 | +0.42 ± 0.46 | -0.04 to +0.88 |
  | 4, inner lists | 0 | +0.18 ± 0.24 | -0.06 to +0.42 |
  | information: whole lists at 2 s | | -0.99 ± 0.82 | -1.81 to -0.16 |
  | information: same dice at 2 s | | -0.06 ± 0.42 | -0.48 to +0.36 |
  | information: `g3` against the judge's own best, too high | | +1.74 ± 0.43 | +1.31 to +2.17 |

  **Reading.** A search far longer and wider finds something (all together is above 0), but no single cause is shown to be above 0. At 2 s whole lists come out worse than cut ones: the cut looks worth keeping.
  **Fault of mine: the wide searches were shorter than the page says.** `steps=` also sets a limit of 60 s, which I missed. With 5 or more standing, W took 44,420 steps in the middle instead of 80,000 (397 of 485 fell short), the judge 44,168 before its extra steps instead of 100,000 (411 of 485). L fell short on 122 of 600 and F on 145, both 120,000 in the middle. So "all together" and cause 4 may be understated, and the judge is weaker than planned. Not run again: the rule was set beforehand, and a test isn't lengthened because of its score.
  **The reader was mended after the raw files were in, before any gain was seen.** It took the first line of a position for the judge's, which is wrong when judge and long runs share a file; it stopped with an error after the line with the counts. One line changed (c376b89e5), checked on made-up runs in that same layout.
  **Limits as on the page:** the network itself is the judge, sound replies only, open sheets, no replacements.
- **Dropped:** causes 1 to 4. The real test (seeds 945000 up) was not run; those seeds are unused.
