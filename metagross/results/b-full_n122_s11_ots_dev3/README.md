# n122 (floor=1 by default) against Salamence v1.1, open sheets, full time, SEED=dev3

Matches B, 2026-12-26. Build: lead tip 5e12f1177 merged, network n122, no MG_SET, no MG_BOOK, Salamence v1.1 (58886938b) at its release
open-sheet settings, 2 s a move and 8 s of preview, `teams/dev.txt`, SEED=dev3, 200 pairs, 2 games at a time, AMX present. The same pairs as
`c-full_n122_floor1_s11_ots_dev3` (machine C, build 20d7d371f, 44.8%).

- At 101 pairs: 109-93, 54.0% [47.2, 60.7].
- Final: **207-193, 51.7% [47.1, 56.4]**.
- Trouble: around 08:22 UTC the machine stalled for some seconds (the session's worker was restarted). Both engines' moves took 3 to 13.6 s
  in pairs 142, 144, 146 and 147; Salamence timed out twice (pair 144 game 1, pair 147 game 1: one fallback move each, both games won by
  Metagross) and was restarted twice. Metagross: no trouble. Without those four pairs: 201-191, 51.3% [46.6, 55.9] (196 pairs).
- Against machine C's games: same teams and sides in all 400, same winner in 244. Paired difference B minus C +7.0 [+0.9, +13.1]
  (without the four pairs +7.1 [+1.0, +13.3]). The builds differ (C: 20d7d371f), so this is not a clean machine comparison.
