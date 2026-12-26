# n122 near=0.0002 vs Tyranitar v1.8, open sheets, full time

Match machine F, 2026-12-26. Metagross build 0485be54f, network n122, `MG_SET="near=0.0002"` (draw only among choices whose value against the opponent's
strategy is within 0.0002 of the best). Tyranitar v1.8 (dd98905) with its open-sheet release settings (see `match.json`).
Local Showdown, 2 s a move, 8 s preview, `teams/dev.txt`, SEED=dev, 200 pairs.

    MG_SET="near=0.0002" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SHEETS=ots SEED=dev bash match/mg.sh /home/user/w mg t18 200 results/f-full_n122_near_t18_ots 2

Result: Metagross 232-168, **58.0% [53.8, 62.2]**, 200 pairs, no ties. At 100 pairs: 113-87, 56.5% [50.5, 62.5].
Slowest move 2001 ms (Metagross, the only one over 2000 ms) / 2051 ms (Tyranitar); slowest preview 7863 / 7575 ms. No illegal moves, fallbacks or timeouts on either side.

On the same 200 pairs: near minus floor=1 (`f-full_n122_floor_t18_ots`, 61.8%) = -3.8 points ± 5.7; near minus lean=0.6 (`f-full_n122_lean06_t18_ots`, 58.8%) = -0.8 ± 6.0.
None of the three is told apart from the others at this size.
