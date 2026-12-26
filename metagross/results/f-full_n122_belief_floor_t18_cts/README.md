# n122 beliefs + floor=1 vs Tyranitar v1.8, closed sheets, full time

Match machine F, 2026-12-26. Metagross build 20d7d371f, network n122, `MG_SET="belief=1:blind=0.3:floor=1"`, `MG_BOOK` = the setup's book.
Tyranitar v1.8 (dd98905) with its closed-sheet release settings (see `match.json`). Local Showdown, 2 s a move, 8 s preview, `teams/dev.txt`, SEED=dev, 200 pairs.

    MG_SET="belief=1:blind=0.3:floor=1" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SHEETS=cts SEED=dev bash match/mg.sh /home/user/w mg t18 200 results/f-full_n122_belief_floor_t18_cts 2

Result: Metagross 240-160, **60.0% [55.9, 64.1]**, 200 pairs, no ties. At 100 pairs: 120-80, 60.0% [54.1, 65.9].
No illegal moves, fallbacks or timeouts logged on either side.

Time: slowest move 2213 ms (Metagross) / 2389 ms (Tyranitar); slowest preview 8110 / 7813 ms. Metagross had a move over 2000 ms in 324 of 400 games
(over 2100 ms in 37) and one preview over 8000 ms; in the open-sheet match on this machine (`f-full_n122_floor_t18_ots`) its slowest move was 1974 ms.
With beliefs on it runs slightly past its budget.

For comparison: n76 with the default floor scored 55.8% [51.0, 60.5] in this match; the network and the belief setting differ too.
