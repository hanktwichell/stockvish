# Shared benchmark sets

Frozen game lists for the benchmark the Engine and the App run together (`docs/WORKING_TOGETHER.md`, step 2): how
often each search's top play is what the player clicked, on the same games.

| File | Games | Ratings (lower of the two players) | Note |
|---|---|---|---|
| `shared_regmd_30.txt` | the 30 top-rated Reg M-D Bo3 games among the 19,435 fetched by Dec 20, 2026 | 1473-1533 | the shared set |
| `heldout_regmd_30.txt` | the 30 top-rated among the 400 games held out of every Reg M-D fit (`rev_games`) | 1224-1496 | 27 have a winner |

One replay ID and rating a line: `https://replay.pokemonshowdown.com/<ID>`. Both are open-sheet Bo3 games, so every
set is known; a closed-sheet run hides what the game hadn't revealed yet.

**Keep these games out of training.** The engine's defaults on Dec 20 (value network gen 2, the human model
fitted on Reg M-A/M-B) have seen no Reg M-D game. Any model fitted on Reg M-D replays must leave out the games in
`shared_regmd_30.txt`, or its agreement on them is inflated.

## Engine results

Search 1.5 s a turn, 4 threads, open sheets, the default models (Dec 20); `review --json` then
`tools/bench_agree.py` (the App's definitions: top-1 is the whole turn's choice, both Pokémon; turns where a
Pokémon's action isn't in the log are skipped):

| Set | Side | Turns | Top-1 (95% CI) | Top-3 | Per-Pokémon |
|---|---|---|---|---|---|
| shared 30 | winner | 185 | 30.3% (24.1-37.2) | 49.7% | 48.9% |
| shared 30 | both | 333 | 26.7% (22.3-31.7) | 46.8% | 45.2% |
| held-out 30 | winner | 139 | 21.6% (15.6-29.1) | 44.6% | 42.3% |
| held-out 30 | both | 266 | 21.8% (17.3-27.1) | 46.2% | 41.3% |

The held-out games are lower-rated, and neither set trained the default models, so the gap is the players and
the sample, not a leak.

Reproduce (records from `tools/logs/ingest.js` on the replays' JSON):

```bash
./target/release/review POSITIONS.jsonl ms=1500 threads=4 --json > REVIEW.jsonl
python3 -I tools/bench_agree.py REVIEW.jsonl POSITIONS.jsonl [--side both]
```

## Per-turn rows

`results/shared_regmd_30_open_review.jsonl` and `results/heldout_regmd_30_open_review.jsonl`: `review --json`'s
rows for the runs above (open sheets, 1.5 s, 4 threads), one per side and turn. The fields: `g` (replay id),
`turn`, `side` (0 = p1), `played` and `best` (each Pokémon's action, as the review writes it), `rank` (the played
choice's place among the engine's choices by value, 1 = the best), `choices`, `same`, `slot_match` (per alive
slot, whether its action is the best choice's), `played_value`, `best_value`, `loss`, `verdict`, `played_policy`,
`p1_win`, `sims`. `tools/bench_agree.py` turns them into the table.
