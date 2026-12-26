# PARTIAL: n122 with beliefs against Salamence v1.1, closed sheets, full time, SEED=dev4

Matches C, 2026-12-26. Stopped at 111 of 200 pairs at 10:24 UTC when Metagross development was stopped. Build 9ac4e99e1, network n122,
`MG_SET="belief=1:blind=0.3"`, Salamence v1.1 (58886938b) with its release closed-sheet settings (tp=book), local Showdown, 2 s a move and 8 s
of preview, `teams/dev.txt`, SEED=dev4, 2 games at a time, AMX present.

    MG_SET="belief=1:blind=0.3" MG_BOOK=/home/user/w/book/book.json MG_NET=/home/user/nets/n122.bin SEED=dev4 SHEETS=cts bash match/mg.sh /home/user/w mg s11 200 results/c-full_n122_s11_cts_dev4 2

- At the stop: **116-106, 52.3% [45.5, 59.1]**, 111 pairs (222 games), 9.5 turns a game. Not a final result.
- Slowest move 2227 ms (Metagross) / 2272 ms (Salamence); slowest preview 8135 / 8412 ms: both sides run a little past the limits on closed
  sheets. No illegal moves, fallbacks or timeouts on either side.
- To resume: the same command with this folder as OUT continues from pair 111. The SEED=dev5 match (`c-full_n122_s11_cts_dev5`) was never started.
