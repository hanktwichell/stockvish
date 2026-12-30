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
