# Engine benchmarks

The native engine measured from outside, through its text protocol, on positions from its own ladder games. Measured on 21 December 2026 with v1.3's code (`main` at 8ac03b6) and the default models unless noted, on a 4-core 2.1 GHz Xeon in the cloud. Fixes that came out of this are in [`bench/HANDOFF.md`](bench/HANDOFF.md).

## What we learned

- **The engine has Sneasler's Speed wrong in 39% of v1.3's ladder decisions.** Once its seed or herb is used, the engine forgets that Unburden doubled its Speed. The fix won 583 of 1,100 paired games (53.0%, 95% interval 50.0 to 55.9), so the gain is probably small, and not yet proven.
- **Four threads do 2.3 times the work of one.** The hardware allows about 3.6 times. A patch gives 26% more work on four threads.
- **More think time shows no gain** we can measure past 0.1 s. The engine's own tests say the same.
- **Memory is not a concern:** 15 MB at most.
- **Don't trust the win chance at team preview.** It says 71% on average where the engine wins 54%.

## Speed and threads

16 ladder positions, closed sheets.

| Think time | Threads | Simulations | Per second | Against 1 thread | Time taken, median | Worst |
| --- | --- | --- | --- | --- | --- | --- |
| 0.3 s | 1 | 28,924 | 64,178 | 1.0x | 0.32 s | 1.88 s |
| 0.3 s | 2 | 29,567 | 72,304 | 1.1x | 0.33 s | 1.19 s |
| 0.3 s | 4 | 41,250 | 120,824 | 1.9x | 0.32 s | 0.85 s |
| 1 s | 1 | 51,916 | 48,709 | 1.0x | 1.02 s | 2.34 s |
| 1 s | 2 | 74,901 | 73,409 | 1.5x | 1.02 s | 1.06 s |
| 1 s | 4 | 116,290 | 113,927 | 2.3x | 1.02 s | 1.07 s |
| 3 s | 1 | 150,933 | 50,072 | 1.0x | 3.01 s | 3.07 s |
| 3 s | 2 | 216,299 | 71,651 | 1.4x | 3.02 s | 3.06 s |
| 3 s | 4 | 346,374 | 114,689 | 2.3x | 3.01 s | 3.09 s |

Four one-thread engines side by side did 192,485 simulations a second against 53,228 for one, which is where 3.6 times comes from.

With the thread patch (12 positions, 1 s): 149,213 a second on four threads, against 117,962 for the current engine on the same positions.

**Short searches run over.** The first pass over every pair of choices doesn't check the clock. Asked for 0.15 s on one thread, with four engines running at once, 1,200 positions took 0.30 s at the median, 0.82 s at the 90th percentile and 2.18 s at worst.

## Think time against strength

Each choice is scored by a long search of the same position (6 s on four threads): the win chance of its best choice less that of the choice made. 48 positions, turns 1 to 6.

| Think time | Threads | Win chance given up, points | Same choice as the long search |
| --- | --- | --- | --- |
| 0.1 s | 1 | 0.89 ±0.57 | 38% |
| 0.3 s | 1 | 0.55 ±0.41 | 48% |
| 1 s | 1 | 0.84 ±0.54 | 48% |
| 3 s | 1 | 0.78 ±0.68 | 50% |
| 0.3 s | 4 | 0.84 ±0.67 | 44% |
| 1 s | 4 | 0.82 ±0.69 | 50% |

The differences are inside the noise, so this can't rank the settings. It does say the choices are close: under a point of win chance on average, even at 0.1 s. The long search shares the engine's blind spots, so this measures search time only, not whether the evaluation is right.

## Memory

Peak resident memory after 8 searches of 1 s and a team preview: 14 MB on one thread, 15 MB on two or four. 3 MB at start.

## The Unburden fix, in games

Showdown's simulator, closed sheets, v1.3's models, 0.15 s a move, four games at a time. The patched engine against the current one, Mega Floette Goodstuff against the tournament teams, each engine playing both sides of each matchup.

| Run | Fixed engine won | Lost | Score (95%) |
| --- | --- | --- | --- |
| 1 | 226 | 174 | 56.5% (51.6 to 61.3) |
| 2 | 158 | 142 | 52.7% (47.0 to 58.2) |
| 3 | 199 | 201 | 49.8% (44.9 to 54.6) |
| All | 583 | 517 | 53.0% (50.0 to 55.9), about +21 Elo |

**Read this as a small gain, not yet proven.** The third run was even, and it was the only clean one: during the first two I was also running builds and tests on the machine, and some decisions on both sides (at least 6 per side in run 1, about 60 in run 2) timed out and fell back to the harness's simple player. The bug itself is not in doubt, since a test reproduces it.

## Is the win chance right?

What the engine said in its own ladder games (v1.2 and v1.3) against how they ended. The last column is 1 when the win chance means what it says and lower when it is too sure of itself.

| When | Games | Engine said | Won | Where it said 80-90%, won | Slope |
| --- | --- | --- | --- | --- | --- |
| Team preview | 3,084 | 71% | 54% | 62% | 0.32 ±0.09 |
| Turn 1 | 3,087 | 56% | 54% | 74% | 0.65 ±0.11 |
| Turn 2 | 3,084 | 56% | 54% | 84% | 0.89 ±0.08 |
| Turn 3 | 3,076 | 56% | 54% | 80% | 0.99 ±0.08 |
| Turn 4 | 3,022 | 56% | 54% | 82% | 1.02 ±0.08 |
| Turn 6 | 2,319 | 58% | 54% | 83% | 1.08 ±0.09 |

The ladder pairs players of similar rating, which pulls results toward 50% and accounts for some of the low slope early on.

## What the engine guesses about hidden sets

6,629 moves that opponents used for the first time, in 1,013 v1.3 games. "The 8 sets" are what the harness passes to the engine. "Its own odds" are what the harness believed.

| | The 8 sets | Its own odds |
| --- | --- | --- |
| Average chance given to the move | 84.3% | 77.0% |
| Moves given no chance at all | 4.1% | 0.1% |

Most often missed: Basculegion's Liquidation (30 times), Kingambit's Swords Dance (24) and Sneasler's Poison Jab (19).

## Run it again

Build the engine (`cargo build --release` in `engine/`) and install the app's packages (`npm install` in `app/`, for Showdown) and the harness's (`npm install` in `engine/harness/`). Then, from the repository root:

```bash
B=desktop/bench
node $B/positions.js /tmp/pos.jsonl --every 10      # rebuild ladder positions (about a minute)
node $B/bench.js /tmp/pos.jsonl speed --n 16
node $B/bench.js /tmp/pos.jsonl memory --n 8
node $B/hidden.js /tmp/pos.jsonl
node $B/hangs.js /tmp/pos.jsonl /tmp/late.jsonl     # searches that run far past their time
node $B/winchance.js
node --test $B/test.js
```

- **Strength** needs reference searches first: build `bench/reference` with `cargo build --release`, feed it each position's `state` one per line, and pass its output to `bench.js strength --ref`.
- **Testing a patch:** `calibrate.js` takes several engine binaries and scores their win chances on the same positions. `VGC_ENGINE_DIR` makes `positions.js` use a patched checkout's harness.
- **Paired games** use the engine's own `tools/sd_arena.js` with `harness:eng:150:cts:path=BINARY` for each side.
