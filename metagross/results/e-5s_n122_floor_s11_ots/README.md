# n122 `floor=1` against Salamence v1.1, open sheets, 5 s a move for both sides

Played 2026-12-26 on match machine E (Intel Xeon 2.10 GHz with AMX, 4 CPUs). Metagross build at 6abb62449, network n122, `MG_SET="floor=1"`;
Salamence v1.1 (58886938) with its open-sheet release settings. Local Showdown, 5 s a move and 8 s of preview for both sides,
`teams/dev.txt`, SEED=dev, 200 pairs (the pairs of the 2 s match, which scored 49.2%).

    SHEETS=ots MS=5000 PV=8000 MG_SET="floor=1" MG_BOOK=W/book/book.json MG_NET=n122.bin SEED=dev bash match/mg.sh W mg s11 200 results/e-5s_n122_floor_s11_ots 2

**184-216, 46.0% [41.6, 50.4]** (Elo -28 [-59, +3]), 200 pairs, no ties. At 50 pairs: 42.0% [33.0, 51.0]; at 100 pairs: 84-116, 42.0% [35.8, 48.2].
Average move time 4.20 s (mg) / 4.29 s (s11); slowest move 4974 / 5092 ms; slowest preview 7884 / 8026 ms.
No illegal moves, fallbacks or timeouts on either side. Played in two runs (stopped at 106 pairs by the 110-minute limit and resumed).
