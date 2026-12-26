# n122 `floor=1` against Salamence v1.1, open sheets, full time, SEED=dev3

Matches C, 2026-12-26. Build 20d7d371f, network n122, `MG_SET="floor=1"` (preview mixing at its default), Salamence v1.1 (58886938b) with its
release open-sheet settings, local Showdown, 2 s a move and 8 s of preview, `teams/dev.txt`, SEED=dev3, 200 pairs, 2 games at a time, AMX present.

    MG_SET="floor=1" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SEED=dev3 SHEETS=ots bash match/mg.sh /home/user/w mg s11 200 results/c-full_n122_floor1_s11_ots_dev3 2

- At 100 pairs: 87-113, 43.5% [37.0, 50.0].
- Final: **179-221, 44.8% [40.1, 49.4]**, Elo -37 [-70, -4], 200 pairs, 10.3 turns a game.
- Slowest move 1984 ms (Metagross) / 2023 ms (Salamence); slowest preview 7875 / 8014 ms. No illegal moves, fallbacks or timeouts on either side.
