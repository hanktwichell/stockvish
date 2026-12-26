# n122 with beliefs against Dragonite v1.8, closed sheets, full time, SEED=dev3 (PARTIAL: 131 of 200 pairs)

Played 2026-12-26 on match machine E, same build (lead 5a7509698), network and settings as `../e-full_n122_d18_cts_dev2`.
**Stopped at 131 of 200 pairs** when Metagross development was halted (10:24 UTC).

**162-100, 61.8% [56.4, 67.2]** over 131 pairs, no ties. Slowest move 2221 ms (mg) / 2921 ms (d18); slowest preview 8209 / 8405 ms.
No illegal moves, fallbacks or timeouts on either side.

Three seeds together (machine A's dev 235-165, dev2 220-180, this partial): 617-445, 58.1% [55.4, 60.8] over 531 pairs
(interval from the three matches' own intervals).

To finish it: `SHEETS=cts MG_SET="belief=1:blind=0.3" MG_BOOK=W/book/book.json MG_NET=n122.bin SEED=dev3 bash match/mg.sh W mg d18 200 results/e-full_n122_d18_cts_dev3 2`
on the same build resumes at the first unplayed pair (Dragonite's memory files of this run were not kept, so it restarts without them).
