# v0.6 against v0.5.1
v0.6 = v0.5.1 with the network `nets/q900.bin`: the same design and size as `q128.bin`, trained from nothing on 900,000 games of our own self-play instead of 600,000 (the new 300,000 played by `q128`). No change to the code or settings. Rule: `../../exp/scale/README.md`, "Round 3".

| Test (Jan 1 and 2) | Limit | Result |
|---|---|---|
| Error on unseen games | 0.3451 | 0.3446 (`q128` 0.3471): passed |
| Against `q128`, 100 steps, 4,000 games (`equal.txt`, first 8) | 50.5% | 50.6% ± 1.3: passed |
| Against `q128`, 200 steps, 8,000 games (`equal.txt`, the other 16) | range above 50% | **51.2% ± 0.9**: passed |
| Full time, with tiles, closed sheets, memory, Salamence v1.3, 300 pairs an arm | -3 points | 336-264, 56.0%, against 305-295, 50.8%: **+5.2 [+0.4, +9.9]**: passed, no faults of ours |

The arms of the last match were played in turns on the same machine. Salamence had 16 choices refused in one game (a trapped Pokémon); ours none.
Head to head the gain is about 1 point; 5 against Salamence is likely luck in part.
Compare: `python3 match/compare_arms.py results/v06/full-s13-q900 results/v06/full-s13-q128`.
