# PARTIAL (174 of 200 pairs): n122 `floor=1` on build 20d7d371f against Salamence v1.1, open sheets, full time, SEED=dev3

Matches B, 2026-12-26. Stopped at 174 pairs at 10:21 UTC when Metagross development was halted. A replay of machine C's match
(`c-full_n122_floor1_s11_ots_dev3`, 44.8%) with C's exact build and settings, to separate machine from build: separate checkout of
20d7d371f (OLD), `MG_SET="floor=1"`, MG_BOOK set, network n122, 2 s a move and 8 s of preview, `teams/dev.txt`, 2 games at a time.

- At 174 pairs: **168-180, 48.3% [43.4, 53.1]**. No illegal moves, fallbacks or timeouts on either side; slowest move 2,008 ms / 2,024 ms.
- Same 348 games on machine C, same build: same winner in 220; paired B minus C **+3.4 [-3.0, +9.9]**.
- Same 348 games on this machine with the tip build (`b-full_n122_s11_ots_dev3`): same winner in 197; paired old minus tip -3.7 [-10.9, +3.5].
- Reading: neither a machine effect nor a build effect is shown; the 7 points between B (tip) and C split about evenly and both parts are inside noise.

To finish the last 26 pairs: in a checkout of 20d7d371f, built with `cargo build --release` in `metagross/` and `npm ci` in `engine/harness`,
copy `games.*.jsonl` back into an OUT folder (with its absolute paths restored in nothing: match.json is rewritten) and run

    SHEETS=ots MG_SET="floor=1" MG_BOOK=W/book/book.json MG_NET=n122.bin SEED=dev3 bash match/mg.sh W mg s11 200 OUT 2
