# n122 `floor=1` against Dragonite v1.8, open sheets, full time

Played 2026-12-26 on match machine E. Metagross build at 134c4698b, network n122 (sha256 7995213d…), `MG_SET="floor=1"`;
Dragonite v1.8 (47d7aeb9) with its open-sheet release settings from `match/mg.sh`. Local Showdown, 2 s a move, 8 s preview,
`teams/dev.txt`, SEED=dev, 200 pairs.

    SHEETS=ots MG_SET="floor=1" MG_BOOK=W/book/book.json MG_NET=n122.bin SEED=dev bash match/mg.sh W mg d18 200 results/e-full_n122_floor_d18_ots 2

**243-157, 60.8% [56.5, 65.0]** (Elo +76 [+45, +108]), 200 pairs, no ties. At 100 pairs: 123-77, 61.5% [55.6, 67.4].
Slowest move 1990 ms (mg) / 2078 ms (d18); slowest preview 7877 / 8068 ms. No illegal moves, fallbacks or timeouts on either side.
The default floor (0.15) scored 52.2% [47.9, 56.6] in the same pairing.
