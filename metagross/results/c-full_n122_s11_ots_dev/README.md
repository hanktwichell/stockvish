# Machine check: n122 (floor=1 by default) against Salamence v1.1, open sheets, full time, SEED=dev

Matches C, 2026-12-26. Build 9ac4e99e1 (lead tip merged; the engine plays floor=1 with no MG_SET), network n122, Salamence v1.1 (58886938b) with its
release open-sheet settings, local Showdown, 2 s a move and 8 s of preview, `teams/dev.txt`, SEED=dev, 200 pairs, 2 games at a time, AMX present.
The same pairs as machine B's `b-full_n122_floor1_s11_ots` (49.2%). The engine ran through a wrapper (`engine | tee`) that kept its output; the
info lines are in `info.txt.gz`. The machine restarted at 59 pairs (08:19 UTC, same processor); the match resumed from its files.

    MG_BIN=/home/user/mgwrap.sh MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SEED=dev SHEETS=ots bash match/mg.sh /home/user/w mg s11 200 results/c-full_n122_s11_ots_dev 2

- Final: **196-204, 49.0% [44.9, 53.1]**, Elo -7 [-36, +22], 200 pairs, 10.0 turns a game.
- Slowest move 1992 ms (Metagross) / 2042 ms (Salamence); slowest preview 8128 / 8222 ms (two games just after the restart went past 8100 ms;
  otherwise at most 8014). No illegal moves, fallbacks or timeouts on either side.
- Against machine B's games on the same pairs: Metagross wins 196 here, 197 there; same winner in 253 of 400 games (same winner and length in 31);
  paired difference here minus there -0.2 [-6.1, +5.6]. Mean move time 1663 / 1706 ms here, 1665 / 1695 ms there.
- Positions judged a move (`sims` is a running count, so differences between a game's moves, its first move left out): mean 69,938,
  median 62,944, 10% / 90% 16,127 / 120,241 over 4,020 moves; steps a move: median 3,954.

So the machines agree. This machine's earlier 44 to 46% were other settings or pairs: `floor=1:pfloor=1` on these pairs 46.0% (-3.2 [-8.8, +2.3]
against B pair by pair), `floor=1` on SEED=dev3 44.8%, 5 s a move on these pairs 45.0%.
