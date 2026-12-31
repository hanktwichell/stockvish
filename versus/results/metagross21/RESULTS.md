# Dragonite v1.16 against Metagross v0.3, open sheets

**Dragonite 1178-847 Metagross** (58.2% ± 2.6 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 86-49 (63.7%)
- With Dragonite as player 1: Dragonite 647-478 (57.5%)
- With Metagross as player 1: Dragonite 531-369 (59.0%)
- 9.1 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at team preview for both,
> with Dragonite's preview stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.16 is clearly stronger than Metagross v0.3 with open sheets**: 1,178 games to 847, about 57 rating points, and 404 sets to 271. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 54.8% to 62.5%, so it should hold for other teams too.
> - Dragonite v1.14.1 won 56.0% of the same pairings against the same Metagross with the same settings (`../metagross9/`): 2.1 points less, ± 3.3, which is within chance.
> - **Metagross v0.3 is made for closed sheets.** With open ones it plays without any memory.
> - Dragonite remembers the earlier games of a set. It did 3.5 points better (± 4.4) in second and third games than in first games, which is within chance.
> - The machine restarted once, after 1,100 games, and came back with a different processor (a 2.1 GHz Xeon instead of a 2.6 GHz one). No game was lost and nothing else changed.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves still go by the clock, and this machine is faster than the ladder's.
> - In one game of the 2,025 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (108,660 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross21/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 404-271 Metagross** in sets (59.9% ± 3.8). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 377-298 (55.9%) |
| 2 | 387-288 (57.3%) |
| 3 | 414-261 (61.3%) |

## Trouble

- Dragonite, 24,087 decisions: none
- Metagross, 24,264 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 85-50 (63%) | 58-77 (43%) | +20 |
| 2 | Team A (run5 built-02) | 61-74 (45%) | 57-78 (42%) | +3 |
| 3 | Team B (run3 built-02) | 61-74 (45%) | 33-102 (24%) | +21 |
| 4 | Team A-Volcarona (run6 built-04) | 70-65 (52%) | 41-94 (30%) | +21 |
| 5 | Mega Floette Goodstuff | 88-47 (65%) | 72-63 (53%) | +12 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 66-69 (49%) | 53-82 (39%) | +10 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 89-46 (66%) | 78-57 (58%) | +8 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 73-62 (54%) | 48-87 (36%) | +19 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 91-44 (67%) | 59-76 (44%) | +24 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 81-54 (60%) | 54-81 (40%) | +20 |
| 11 | Mega Tyranitar Sand | 86-49 (64%) | 54-81 (40%) | +24 |
| 12 | Mega Floette Goodstuff (Kingambit) | 92-43 (68%) | 70-65 (52%) | +16 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 96-39 (71%) | 67-68 (50%) | +21 |
| 14 | The Martyrs | 53-82 (39%) | 40-95 (30%) | +10 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 86-49 (64%) | 63-72 (47%) | +17 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-1 | 7-2 | 8-1 | 5-4 | 4-5 | 4-5 | 1-8 | 7-2 | 6-3 | 8-1 | 5-4 | 4-5 | 5-4 | 8-1 | 5-4 |
| 2. Team A (run5 built-02) | 6-3 | 4-5 | 4-5 | 6-3 | 2-7 | 5-4 | 2-7 | 5-4 | 3-6 | 5-4 | 4-5 | 3-6 | 7-2 | 3-6 | 2-7 |
| 3. Team B (run3 built-02) | 3-6 | 1-8 | 6-3 | 6-3 | 5-4 | 2-7 | 1-8 | 5-4 | 7-2 | 7-2 | 3-6 | 5-4 | 4-5 | 2-7 | 4-5 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 6-3 | 4-5 | 5-4 | 4-5 | 2-7 | 5-4 | 6-3 | 5-4 | 8-1 | 6-3 | 3-6 | 3-6 | 8-1 | 0-9 |
| 5. Mega Floette Goodstuff | 6-3 | 4-5 | 7-2 | 6-3 | 5-4 | 7-2 | 4-5 | 5-4 | 6-3 | 6-3 | 6-3 | 6-3 | 5-4 | 8-1 | 7-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 5-4 | 7-2 | 6-3 | 2-7 | 7-2 | 4-5 | 6-3 | 5-4 | 1-8 | 3-6 | 4-5 | 1-8 | 4-5 | 7-2 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 6-3 | 7-2 | 6-3 | 5-4 | 5-4 | 8-1 | 9-0 | 2-7 | 9-0 | 7-2 | 4-5 | 7-2 | 5-4 | 4-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 5-4 | 6-3 | 7-2 | 5-4 | 6-3 | 2-7 | 6-3 | 5-4 | 3-6 | 4-5 | 5-4 | 3-6 | 6-3 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 6-3 | 5-4 | 9-0 | 5-4 | 3-6 | 4-5 | 9-0 | 6-3 | 7-2 | 6-3 | 5-4 | 7-2 | 9-0 | 4-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 5-4 | 8-1 | 7-2 | 4-5 | 7-2 | 4-5 | 1-8 | 4-5 | 3-6 | 7-2 | 4-5 | 4-5 | 9-0 | 8-1 |
| 11. Mega Tyranitar Sand | 6-3 | 3-6 | 9-0 | 7-2 | 5-4 | 6-3 | 3-6 | 6-3 | 7-2 | 5-4 | 6-3 | 8-1 | 4-5 | 6-3 | 5-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 6-3 | 9-0 | 3-6 | 6-3 | 8-1 | 8-1 | 5-4 | 6-3 | 8-1 | 4-5 | 5-4 | 6-3 | 9-0 | 5-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 8-1 | 7-2 | 9-0 | 4-5 | 8-1 | 6-3 | 7-2 | 5-4 | 6-3 | 7-2 | 5-4 | 4-5 | 9-0 | 7-2 |
| 14. The Martyrs | 6-3 | 4-5 | 7-2 | 5-4 | 1-8 | 4-5 | 2-7 | 2-7 | 7-2 | 1-8 | 5-4 | 2-7 | 0-9 | 5-4 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 8-1 | 8-1 | 7-2 | 6-3 | 8-1 | 3-6 | 8-1 | 2-7 | 4-5 | 8-1 | 2-7 | 8-1 | 4-5 | 8-1 |
