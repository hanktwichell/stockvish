# Track 2: log
## Dec 30, 09:44 to 09:57 UTC: checked before the page
- `check.sh`'s first question: this machine has **no AMX** (VNNI yes). Said to the builder; nothing with a clock here.
- `lab/setup.sh` stopped in the build: v1.4's commit isn't in a fresh shallow clone, so `git show` wrote an empty `habit.rs`. Mended here by reading the two files from GitHub; the script itself is unchanged.
- Trials for faults, no score read: seed 23 (120 positions made again without games to the end, twice, then 40), seed 929999 (40 positions, 4 games each). Without the matrix unit's rounding 42 of 120 came out the same (nearly all openings); with it in software 120 of 120.
- Both seats: closed, see `PAGE.md`.
- `read.py` tried on made-up outcomes: a planted share of 0.5 was found as 0.46, a planted 0 as -0.01.
