# Metagross: matches in real Showdown

Played by `match/mg.sh` on 4 Xeon vCPUs with AMX, two games at once, nothing else running. Development teams (`teams/dev.txt`), closed sheets,
each side through its own harness at its release settings. Intervals are 95%, worked out over pairs. `mg/NAME/` holds each match's settings
(`match.json`) and games. "Fast" is 0.5 s a move and 2 s of preview: Dragonite is below its release strength there, so it is a trend line.

| Match | Network | Settings | Games | Score of Metagross | Trouble |
|---|---|---|---|---|---|
| fast_n0_d18 | n0 | plain | 200 | 34.0% [27.3, 40.7] | none |
| fast_n2_d18 | n2 | plain | 200 | 48.5% [41.8, 55.2] | none |
| fast_n4_d18 | n4 | plain | 200 | 55.0% [48.8, 61.2] | none |
| ab_n6_plain | n6 | plain | 200 | 55.0% [48.4, 61.6] | none |
| ab_n6_belief | n6 | `belief=1` | 200 | 52.0% [45.8, 58.2]; to plain -3.0 [-11.7, +5.7] | none |
| ab_n6_blind | n6 | `belief=1:blind=0.3` | 200 | 52.5% [46.7, 58.3]; to plain -2.5 [-11.6, +6.6] | none |
| ab_n6_habit | n6 | `habit=0.5` | 200 | 51.0% [44.8, 57.2]; to plain -4.0 [-13.3, +5.3] | none |
| fast_n11_d18 | n11 | plain | 200 | 55.0% [48.5, 61.5] | none |
| **full_n15_d18** (2 s, 8 s) | n15 | plain | 400 | **52.5% [47.9, 57.1]** | none; slowest move 2.36 s, preview 8.19 s |
| belief1 (fast, mirror) | n31 | `belief=1:blind=0.3` against plain Metagross | 1,000 | 52.6% [49.8, 55.4] | none |
| **full_n44_s11_ots** (2 s, 8 s, open sheets, against Salamence v1.1) | n44 | plain | 400 | **44.8% [40.7, 48.8]** | none |
| worlds1 (fast, open-sheet mirror) | n64 | `worlds=1:pworlds=1` against plain (six guesses) | 1,000 | 48.5% [45.8, 51.2] | none |
| **full_n76_t18_cts** (2 s, 8 s, closed sheets, against Tyranitar v1.8; faster network code of 72846b081) | n76 | `belief=1:blind=0.3` | 400 | **55.8% [51.0, 60.5]** | none |
| **full_n93_s11_ots** (2 s, 8 s, open sheets, against Salamence v1.1; build 72846b081) | n93 | plain | 400 | **43.2% [38.8, 47.7]**; to n44 on the same pairs -1.5 [-7.4, +4.4] | none |
| **full_n114_s11_cts** (2 s, 8 s, closed sheets, against Salamence v1.1) | n114 | `belief=1:blind=0.3` | 400 | **53.0% [48.6, 57.4]** | none |
| partial_n112_d18_cts (2 s, 8 s, closed; stopped, another machine played it) | n112 | `belief=1:blind=0.3` | 48 | 56.2% [45.5, 67.0] | none |
| **full_n114_d18_ots** (2 s, 8 s, open sheets, against Dragonite v1.8) | n114 | plain | 400 | **52.2% [47.9, 56.6]** | none |
| belief3 (fast, closed mirror, lead's head at d68633e06) | n122 | `belief=1:blind=0.3` with the new belief reading against the same with `MG_BELIEF=harness_points=0` | 1,000 | 48.4% [45.5, 51.3] | none |
| **full_n122_d18_cts** (2 s, 8 s, closed sheets, against Dragonite v1.8; lead's 20d7d371f) | n122 | `belief=1:blind=0.3` | 400 | **51.5% [47.0, 56.0]** | none |
| **full_n122_d18_cts_floor** (2 s, 8 s, closed sheets, against Dragonite v1.8; lead's 20d7d371f; same pairs as the row above) | n122 | `belief=1:blind=0.3:floor=1` | 400 | **58.8% [54.4, 63.1]**; floor=1 is +7.2 [+1.1, +13.4] points on the same pairs | none |
| **full_n122_d18_ots_lean** (2 s, 8 s, open sheets, against Dragonite v1.8; lead's 92e8e52af) | n122 | `lean=0.6` | 400 | **54.5% [49.7, 59.3]**; on the same pairs +2.2 [-4.2, +8.7] against the default draw (n114) and -6.2 [-12.5, -0.0] against `floor=1` (machine E) | none |
| **full_n122_d18_ots_near** (2 s, 8 s, open sheets, against Dragonite v1.8; lead's 45f6d377e) | n122 | `near=0.0002` | 400 | **60.5% [56.4, 64.6]**; on the same pairs +8.2 [+2.5, +14.0] against the default draw (n114), -0.2 [-6.1, +5.6] against `floor=1` (machine E), +6.0 [+0.0, +12.0] against `lean=0.6` | none |
| **full_n122_s11_ots_theirs** (2 s, 8 s, open sheets, against Salamence v1.1; lead's 5e12f1177, floor=1 by default) | n122 | `theirs=24` | 400 | **46.0% [41.7, 50.3]**; on the same pairs -3.2 [-9.3, +2.8] against plain `floor=1` (machine B) | none |
| **full_n122_t18_ots_dev2** (2 s, 8 s, open sheets, against Tyranitar v1.8; lead's 12327e971, floor=1 by default; SEED=dev2) | n122 | none | 400 | **64.0% [59.6, 68.4]**; pooled with machine F's SEED=dev match (61.8%): 503-297, 62.9% [59.8, 65.9] over 800 games | none |
| ref/s11_t18_cts, PARTIAL (reference: Salamence v1.1 against Tyranitar v1.8, closed sheets, SEED=ref; stopped at 95 of 500 pairs when development stopped, 2026-12-26 10:20 UTC) | - | release settings on both sides | 190 | 56.8% [50.2, 63.5] for Salamence | none |

Against Dragonite v1.8 unless the row says otherwise.

Search per move in that last match (32 games replayed with `INFO=1`): Metagross a median 1,824 steps and 26,200 positions judged over 6 worlds;
Salamence a median 2,944 steps and 62,600 over 4.5 worlds. "Trouble" counts fallbacks, illegal or rejected answers, engine errors, timeouts, crashes and restarts of either side.

Found on the way (both fixed in `src/main.rs` by the lead): the request check misread a move request with one empty slot (99 cases in 34 games,
none changed a move); team preview ran up to 2.2 s over a 2 s budget.

`ref/`: Salamence v1.1 against Dragonite v1.8 and Tyranitar v1.8 on the same teams, the numbers Metagross has to beat.

| Reference | Games | Score of Salamence | Trouble |
|---|---|---|---|
| s11_d18_cts: closed sheets, full time, against Dragonite v1.8 (stopped early: enough to know) | 174 | 60.9% [53.9, 68.0] | none |

## Where this stood when development stopped (2026-12-26 10:20 UTC)

- Not played: n122 with `belief=1:blind=0.3` against Tyranitar v1.8, closed sheets, SEED=dev2, 200 pairs (stopped after 4 games, not kept). To play it: `MG_SET="belief=1:blind=0.3" MG_BOOK=W/book/book.json MG_NET=n122.bin SHEETS=cts SEED=dev2 bash match/mg.sh W mg t18 200 OUT 2`.
- Partial: `ref/s11_t18_cts` (95 of 500 pairs). Rerunning `SHEETS=cts SEED=ref bash match/mg.sh W s11 t18 500 results/ref/s11_t18_cts 2` resumes it from its games files.
- Never started: the open-sheet references in sets of three (`SETS=3 SHEETS=ots`, s11 against d18 and t18).
- `W` is the folder made by `versus/setup.sh` (full commit ids for d18 and t18).
