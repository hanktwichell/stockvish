# n122 floor=1 vs Tyranitar v1.8, open sheets, full time

Match machine F, 2026-12-26. Metagross build 20d7d371f, network n122, `MG_SET="floor=1"` (always the likeliest choice), `MG_BOOK` = the setup's book.
Tyranitar v1.8 (dd98905) with its open-sheet release settings (see `match.json`). Local Showdown, 2 s a move, 8 s preview, `teams/dev.txt`, SEED=dev, 200 pairs.

    MG_SET="floor=1" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SHEETS=ots SEED=dev bash match/mg.sh /home/user/w mg t18 200 results/f-full_n122_floor_t18_ots 2

Result: Metagross 247-153, **61.8% [57.5, 66.0]**, 200 pairs, no ties. At 100 pairs: 124-76, 62.0% [55.9, 68.1].
Slowest move 1974 ms (Metagross) / 2050 ms (Tyranitar); slowest preview 7873 / 7582 ms. No illegal moves, fallbacks or timeouts on either side.

For comparison: n114 with the default floor scored 56.0% [51.9, 60.1] in the same match (`b-full_n114_t18_ots`); the network differs too, so the gain is not all from floor=1.
