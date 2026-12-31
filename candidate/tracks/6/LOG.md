# Track 6 log (UTC)
- Dec 30, 09:58. `lab/swarm/check.sh` on this machine: all checksums and the match line as `reference.txt`. AMX and VNNI there.
- Dec 30, 10:00. Trials for faults and cost: 8 previews by the clock (86 to 132 searches at 6.8 s), 8 games at 400 against 40 steps (all ended, 100 searches each, about 50 s and 6 s a preview). Score not read.
- Dec 30, 10:02. Ceiling started (`run.sh`), after PAGE.md (`2eab599ef`). Partial raw files were committed about every two hours, unread.
- Dec 31, 11:08. **Result: no. Dropped by the rule on the page** (middle under 51.0: stop). All raw files committed first (`0f30b0ded`), then read once.
  - `g3` with 400 steps a cell against `g3` with 40, 100 searches each, 4,000 games: **50.30 ± 1.35 [48.95, 51.65]**. No gain shown. Expected +0.3, ceiling under +1.
  - The deep side had about eight times the preview time (57.8 s against 7.1 s), so the real test (equal time, fewer cells) is not run.
  - Two previews of the same position with other dice, 40 steps (500 pairings, seed 960002): same four and leads **69.4% ± 4.0**, same four 84.6% ± 3.2, same leads 74.0% ± 3.8. At 400 steps (200 pairings, seed 960003): 74.5% ± 6.0, 82.5% ± 5.3, 79.0% ± 5.6. That deeper cells make the choice steadier is not shown. It is not "hardly ever" the same, so noise is not a finding of its own.
  - Limits: depth only (cells stayed 100; the spreading kernel was fitted on 40-step searches), open sheets, development teams, no memory, the same engine on both sides.
  - Seeds used: 960000 (timing, no games), 960001 to 960003, 969999 (trial, not read).
