# v0.5 against v0.4
v0.5 = network `nets/q128.bin` with v0.3's settings (no `pk=0.5`). Rules and the whole story: `../../exp/scale/README.md`, from "A network told what each Pokémon can do to each" on.

Equal-time matches (`equal.txt`): 400 ms a move, one thread, same random fours, both networks in the same build, against n122 (v0.2 to v0.4's network).

| Match | Games | Score of `q128` |
|---|---|---|
| without AMX, first build (seed 95) | 2,000 | 49.6% ± 1.7: failed |
| without AMX, 8-bit (seed 99) | 2,000 | 52.7% ± 1.8: passed |
| without AMX, 8-bit, confirmation (seed 100) | 4,000 | **52.5% ± 1.3**: passed |
| with AMX, 8-bit (seed 103), 1.5 times n122's cost | 2,000 | 50.0% ± 1.8: failed |
| with AMX, faster build (seed 104), 1.3 times n122's cost | 4,000 | **51.0% ± 1.3**: passed its 50.5%; the range still holds 50% |

Full time (2 s, 8 s of preview), closed sheets, memory, our side without AMX, Salamence v1.3, 300 pairs (`full-s13-v05`): 317-283, 52.8% [49.1, 56.5], no faults. On the same pairs, played a day apart: +5.2 [-0.1, +10.5] against v0.3, +4.3 [-0.9, +9.5] against v0.4.
With AMX, 12 games each: 7-5 (`check-tiles-before`) and 4-8 with the final build (`check-final`); four practice games before the full-time match 0-4. No faults in any. Too few to say anything of strength.
