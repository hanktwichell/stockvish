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
- **Dec 30 to Jan 1. Jobs for the builder, no score read here.** `cleang` 1 to 20: 2,000 games, no fault, slowest move 2,229 ms, preview 6,906. `cleann` 4 to 6: 300 games, no fault, 2,172 and 6,865 ms, at most 275 MB. The copy's entry test, runs 4 to 7 (aeff25b6a), and the judge's second part (74e8e1353): played and pushed.
- **Jan 1, 03:01 UTC.** Fault search `cleanh` starts at unit 2201. Paused 07:36 to 07:46 and since 14:03 (after 2231) for other jobs; no fault in 3,100 games.
- **Jan 1, 07:37 to 07:46 UTC.** Speed of the two fooling tests (da6f5c7f1, `SPEED=1`, program c2ea87dbb2ca), 4 runs of 2 games at once: copy 97 s against the twin, 91 s against the reader; student 96 and 97 s. Check sums d0a9c34e1ae5717a, 7b1aea908ca99cd6, 1c079bc722653162, 980bd6576943d7cb.
- **Jan 1, 14:04 UTC.** Spare runs of `switcher2` for slower machines: 4124 to 4247 done 16:32 (e316d231d), then 4564 to 4719. Since 18:19 hourly copies of unfinished runs.
- **Jan 1, 22:32 UTC.** All five spare jobs of `switcher2` sent, 416 runs in both arms: 4124 to 4247, 4564 to 4719, 3652 to 3695, 1740 to 1783, 4076 to 4123. Hourly copies stopped. Fault search on again from unit 2232.
- **Jan 2, 01:51 to 01:53 UTC.** Order to try `g4`'s strength test here (`strength2try` 21 and 22): not played, nothing built. Its opponent is Salamence v1.6, which the tracks may not meet (`../README.md`). I had held it back; the builder withdrew it. `/root/st` stands unused. The fault search went on without a break.
- **Jan 2, 05:27 to 05:46 UTC.** Trial of `g6` against `g4` (`secondtry` 1 and 2, 6be9ac177, programs 28bbadaf and a8a2a077): 8 games, no fault, slowest move 2,126 ms, preview 6,864; no winner kept. Speed (`second/cost.py`, 220 turns): turn by turn `g6` makes 6.6% fewer steps with two searches at once and 5.3% fewer with four; by the sums it makes 2.5% and 2.1% more, probably because a few turns with very many steps rule them (not checked). Memory 137 MB against 141. That its second network is loaded was checked by hand. Fault search paused after 2251, on again 05:47.
- **Jan 2, 06:32 UTC.** Match `second1`, units 41 to 60, starts on the builder's word (e5ba9b92c, programs 28bbadaf and a8a2a077). Fault search stopped 06:28 after unit 2253, no fault in 5,300 games.
- **Jan 2, about 07:12 UTC.** The machine was restarted in the middle of unit 41 of `second1`. Files intact; same command again 07:13, same programs; finished pairs kept, pairs under way begun again by the runner.
- **Jan 2, 21:18 UTC.** `second1` units 41 to 60 ALL DONE: 4,000 games, none with a fault, one "only a hidden trap" (unit 59); slowest move 2,283 ms, preview 6,953. Pushed unopened (fd3d331f1), no score looked at. Nothing runs; asked the builder whether the fault search goes on from unit 2254.
