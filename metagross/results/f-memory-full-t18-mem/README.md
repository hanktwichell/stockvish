# PARTIAL: ladder-memory check, memory arm, vs Tyranitar v1.8, closed sheets, full time

Match machine F, 2026-12-26. Stopped at 233 of 300 pairs when Hank ended Metagross development (10:19 UTC). **The base arm was never played, so there is no
paired difference at full time.** Build 5215d172b (lead 0ec385b6b + memory branch e635cc4bd), network n122, likeliest-move play.
Six returning teams (D01 to D06 of `teams/dev.txt` as `pool6.txt`), SEED=pool, memory lasting the whole match (per part); Tyranitar v1.8 with its closed-sheet release settings and its own memory.

    MG_BOOK=$W/book/book.json MG_NET=n122.bin MG_SET="belief=1:blind=0.3:past=1:own=1:recall=1" MG_SPEC="mem=MEM:bk:own:" TEAMS=pool6.txt SHEETS=cts SEED=pool bash match/mg.sh $W mg t18 300 results/f-memory-full-t18-mem 2

At 233 pairs: Metagross 309-157, **66.3% [62.3, 70.3]**, no ties. No illegal moves, fallbacks or timeouts logged on either side.
Slowest move 2209 ms (Metagross) / 2232 ms (Tyranitar); preview 8095 / 7808 ms; Metagross over 2000 ms in 290 of 466 games (over 2100 in 18).
For scale only, not the same pairs or teams: without memory, n122 with beliefs scored 60.0% against Tyranitar closed on all dev teams (`f-full_n122_belief_floor_t18_cts`);
at fast time on these six teams the arms were 55.7% without and 65.8% with memory (`results/memory/README.md`).

To resume: the memory files (`mem/`, not in git) and `pool6.txt` are saved in `/mnt/project-files/metagross/f-memory-full-t18-mem/`; put `mem/` back in this folder and rerun the command
(the match was killed mid-game, with all 233 pairs complete in the games files). Base arm: the same command with `MG_SET="belief=1:blind=0.3"`, no MG_SPEC,
into `results/f-memory-full-t18-base`; then `python3 match/compare_arms.py MEM_DIR BASE_DIR`.
