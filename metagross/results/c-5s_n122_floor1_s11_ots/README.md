# n122 `floor=1` at 5 s a move against Salamence v1.1 at 2 s, open sheets

Matches C, 2026-12-26. Build 6abb62449, network n122, `MG_MS=5000 MG_SET="floor=1"`; Salamence v1.1 (58886938b) with its release open-sheet
settings at 2 s a move; 8 s of preview for both; local Showdown, `teams/dev.txt`, SEED=dev, 200 pairs, 2 games at a time, AMX present.
Played in two runs (paused at 111 pairs by the 2-hour limit of a run, resumed).

    MG_MS=5000 MG_SET="floor=1" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SEED=dev SHEETS=ots bash match/mg.sh /home/user/w mg s11 200 results/c-5s_n122_floor1_s11_ots 2

- At 50 pairs: 47-53, 47.0% [37.5, 56.5]. At 100 pairs: 89-111, 44.5% [38.3, 50.7].
- Final: **180-220, 45.0% [40.9, 49.1]**, Elo -35 [-64, -6], 200 pairs, 10.1 turns a game.
- Mean move time 4155 ms (Metagross) / 1702 ms (Salamence); slowest move 4950 / 2034 ms; slowest preview 7872 / 8025 ms.
  No illegal moves, fallbacks or timeouts on either side.

This machine's 2 s matches with floor=1 read 44.8% (SEED=dev3) and 46.0% (floor=1:pfloor=1, SEED=dev): no gain from 5 s a move here.
Machine: Intel Xeon @ 2.10GHz (KVM), 4 cores, L2 8 MiB, L3 260 MiB. `bench nets/metagross.bin teams/dev.txt` on it while idle: 15.2 µs a position
in batches of 25; 100 ms a move: 514 steps, 3492 positions judged, 23.3 µs each; search 413 µs a step, 27.0 µs a judged position.
