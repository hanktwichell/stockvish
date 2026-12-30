# Dragonite v1.14.1 against Tyranitar v1.13, open sheets

**Dragonite 1027-998 Tyranitar** (50.7% ± 2.0 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 65-70 (48.1%)
- With Dragonite as player 1: Dragonite 557-568 (49.5%)
- With Tyranitar as player 1: Dragonite 470-430 (52.2%)
- 9.1 turns a game

> Played December 30, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both. At team preview Tyranitar has 8 s,
> and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14.1 and Tyranitar v1.13 are level with open sheets**: 1,027 games to 998, and 343 sets to 332. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 47.3% to 54.3%.
> - **Tyranitar v1.13 did better than v1.12**, which won 46.2% of the same pairings against the same Dragonite with the same settings (`../tyranitar27/`): 3.1 points more, ± 2.9.
>   That is only just more than chance would give, and with other teams it could be anything from 1.3 points worse to 9.2 better. What changed is a network of its own that chooses the moves to search.
> - Salamence v1.6's program, with Dragonite's patch, makes all of Dragonite v1.14.1's choices. Only the memory of the set is Dragonite's own.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - Dragonite did 3.0 points worse (± 4.3) in second and third games than in first games, which is within chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (108,072 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar32/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 343-332 Tyranitar** in sets (50.8% ± 3.4). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 356-319 (52.7%) |
| 2 | 354-321 (52.4%) |
| 3 | 317-358 (47.0%) |

## Trouble

- Dragonite, 24,105 decisions: none
- Tyranitar, 24,027 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 80-55 (59%) | 64-71 (47%) | +12 |
| 2 | Team A (run5 built-02) | 59-76 (44%) | 68-67 (50%) | -7 |
| 3 | Team B (run3 built-02) | 48-87 (36%) | 50-85 (37%) | -1 |
| 4 | Team A-Volcarona (run6 built-04) | 51-84 (38%) | 52-83 (39%) | -1 |
| 5 | Mega Floette Goodstuff | 85-50 (63%) | 79-56 (59%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 59-76 (44%) | 63-72 (47%) | -3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 78-57 (58%) | 73-62 (54%) | +4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 60-75 (44%) | 57-78 (42%) | +2 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 89-46 (66%) | 70-65 (52%) | +14 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 72-63 (53%) | 75-60 (56%) | -2 |
| 11 | Mega Tyranitar Sand | 75-60 (56%) | 79-56 (59%) | -3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 81-54 (60%) | 89-46 (66%) | -6 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 81-54 (60%) | 71-64 (53%) | +7 |
| 14 | The Martyrs | 41-94 (30%) | 39-96 (29%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 68-67 (50%) | 69-66 (51%) | -1 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-3 | 5-4 | 8-1 | 6-3 | 5-4 | 3-6 | 5-4 | 4-5 | 5-4 | 3-6 | 4-5 | 8-1 | 5-4 | 7-2 | 6-3 |
| 2. Team A (run5 built-02) | 2-7 | 3-6 | 5-4 | 4-5 | 4-5 | 4-5 | 4-5 | 3-6 | 4-5 | 4-5 | 3-6 | 5-4 | 5-4 | 7-2 | 2-7 |
| 3. Team B (run3 built-02) | 2-7 | 4-5 | 3-6 | 7-2 | 2-7 | 1-8 | 3-6 | 5-4 | 6-3 | 5-4 | 1-8 | 2-7 | 2-7 | 1-8 | 4-5 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 4-5 | 6-3 | 5-4 | 4-5 | 3-6 | 2-7 | 3-6 | 2-7 | 5-4 | 2-7 | 2-7 | 2-7 | 5-4 | 3-6 |
| 5. Mega Floette Goodstuff | 4-5 | 5-4 | 7-2 | 7-2 | 3-6 | 8-1 | 5-4 | 8-1 | 6-3 | 5-4 | 3-6 | 4-5 | 6-3 | 9-0 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-2 | 6-3 | 3-6 | 4-5 | 1-8 | 5-4 | 7-2 | 4-5 | 7-2 | 0-9 | 5-4 | 0-9 | 2-7 | 5-4 | 3-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 3-6 | 8-1 | 5-4 | 4-5 | 7-2 | 3-6 | 8-1 | 3-6 | 8-1 | 5-4 | 3-6 | 3-6 | 7-2 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 3-6 | 4-5 | 3-6 | 4-5 | 4-5 | 5-4 | 5-4 | 3-6 | 4-5 | 4-5 | 2-7 | 5-4 | 6-3 | 2-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-2 | 8-1 | 0-9 | 7-2 | 8-1 | 2-7 | 6-3 | 5-4 | 6-3 | 3-6 | 6-3 | 6-3 | 9-0 | 8-1 | 8-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-1 | 4-5 | 6-3 | 6-3 | 0-9 | 6-3 | 1-8 | 6-3 | 6-3 | 5-4 | 4-5 | 2-7 | 4-5 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 5-4 | 3-6 | 7-2 | 7-2 | 6-3 | 5-4 | 6-3 | 5-4 | 5-4 | 7-2 | 4-5 | 2-7 | 5-4 | 6-3 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-4 | 5-4 | 6-3 | 5-4 | 5-4 | 7-2 | 5-4 | 4-5 | 3-6 | 5-4 | 4-5 | 5-4 | 5-4 | 9-0 | 8-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 5-4 | 8-1 | 7-2 | 6-3 | 8-1 | 3-6 | 7-2 | 4-5 | 4-5 | 3-6 | 3-6 | 5-4 | 8-1 | 7-2 |
| 14. The Martyrs | 3-6 | 3-6 | 8-1 | 4-5 | 0-9 | 4-5 | 3-6 | 5-4 | 1-8 | 0-9 | 2-7 | 0-9 | 3-6 | 3-6 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-5 | 6-3 | 6-3 | 6-3 | 4-5 | 5-4 | 4-5 | 6-3 | 4-5 | 2-7 | 6-3 | 2-7 | 3-6 | 6-3 | 4-5 |
