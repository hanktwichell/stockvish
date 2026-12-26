# n122 lean=0.6 vs Tyranitar v1.8, open sheets, full time

Match machine F, 2026-12-26. Metagross build 92e8e52af, network n122, `MG_SET="lean=0.6"` (default draw; the search expects the opponent to follow
the network's first guess for 60% of its play). Tyranitar v1.8 (dd98905) with its open-sheet release settings (see `match.json`).
Local Showdown, 2 s a move, 8 s preview, `teams/dev.txt`, SEED=dev, 200 pairs.

    MG_SET="lean=0.6" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SHEETS=ots SEED=dev bash match/mg.sh /home/user/w mg t18 200 results/f-full_n122_lean06_t18_ots 2

Result: Metagross 235-165, **58.8% [54.2, 63.3]**, 200 pairs, no ties. At 101 pairs: 126-76, 62.4% [56.1, 68.6].
Slowest move 1975 ms (Metagross) / 2078 ms (Tyranitar); slowest preview 7871 / 7583 ms. No illegal moves, fallbacks or timeouts on either side.
Games average 7.8 turns (8.6 with floor=1).

Against `f-full_n122_floor_t18_ots` (floor=1, 61.8%, build 20d7d371f) on the same 200 pairs: lean minus floor = -3.0 points ± 6.3, so the two are not told apart.
The default draw scored 56.0% [51.9, 60.1] with n114 (`b-full_n114_t18_ots`).
