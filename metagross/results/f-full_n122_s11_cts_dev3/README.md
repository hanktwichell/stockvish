# n122 beliefs (likeliest move) vs Salamence v1.1, closed sheets, full time, SEED=dev3

Match machine F, 2026-12-26. Metagross build 0ec385b6b (binary default floor=1), network n122, `MG_SET="belief=1:blind=0.3"`, `MG_BOOK` = the setup's book.
Salamence v1.1 (58886938b) with its closed-sheet release settings (see `match.json`). Local Showdown, 2 s a move, 8 s preview, `teams/dev.txt`, 200 pairs.

    MG_SET="belief=1:blind=0.3" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SHEETS=cts SEED=dev3 bash match/mg.sh /home/user/w mg s11 200 results/f-full_n122_s11_cts_dev3 2

Result: Metagross 201-199, **50.2% [45.9, 54.6]**, 200 pairs, no ties. No illegal moves, fallbacks or timeouts logged on either side.
Time: slowest move 2207 ms (Metagross) / 2294 ms (Salamence); slowest preview 8113 / 8244 ms. Metagross over 2000 ms in 340 of 400 games (over 2100 in 61),
one preview over 8000 ms; Salamence over 2000 ms in 399 games (over 2100 in 134) and over 8000 ms at preview in 353.
