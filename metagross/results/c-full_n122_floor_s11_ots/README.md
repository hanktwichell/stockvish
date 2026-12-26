# n122 `floor=1:pfloor=1` against Salamence v1.1, open sheets, full time

Matches C, 2026-12-26. Build 20d7d371f, network n122 (sha256 7995213d…ef03efc), `MG_SET="floor=1:pfloor=1"`, Salamence v1.1 (58886938b) with its
release open-sheet settings, local Showdown, 2 s a move and 8 s of preview, `teams/dev.txt`, SEED=dev, 200 pairs, 2 games at a time, AMX present.

    MG_SET="floor=1:pfloor=1" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SEED=dev SHEETS=ots bash match/mg.sh /home/user/w mg s11 200 results/c-full_n122_floor_s11_ots 2

- At 100 pairs: 87-113, 43.5% [37.8, 49.2].
- Final: **184-216, 46.0% [41.9, 50.1]**, Elo -28 [-57, +1], 200 pairs, 10.2 turns a game.
- Slowest move 1986 ms (Metagross) / 2025 ms (Salamence); slowest preview 7868 / 8017 ms. No illegal moves, fallbacks or timeouts on either side.

For comparison, plain networks on the same teams and seed read 43.2% [38.8, 47.7] and 44.8% [40.7, 48.8]: the gain from floor=1, if any, is within the noise of 400 games.
