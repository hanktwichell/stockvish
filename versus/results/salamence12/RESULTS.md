# Salamence v1.2 against Tyranitar v1.9, open sheets

**Salamence 1188-837 Tyranitar** (58.7% ± 2.1 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 83-52 (61.5%)
- With Salamence as player 1: Salamence 652-473 (58.0%)
- With Tyranitar as player 1: Salamence 536-364 (59.6%)
- 8.5 turns a game

> Played December 25 and 26, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move each; at
> team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is clearly stronger than Tyranitar v1.9 with open sheets**: about 61 rating points a game. Drawing the 15 teams afresh, as if from
>   a larger pool, gives anything from 54.2% to 63.1%, so it should hold for other teams too.
> - **It did 5.3 points better (± 2.5) than v1.1**, which won 53.4% of the same pairings against the same Tyranitar (`../salamence8/`).
> - **The gain isn't only its new memory.** First games of a set, where there is nothing to remember, also went better: 60.9%, against v1.1's 55.4%. v1.2 also
>   learns more from its search at team preview and estimates damage better.
> - Both sides remember the set's earlier games. Salamence won 60.9% of first games and 57.6% of second and third games (-3.3 points ± 4.5): neither side
>   clearly gains more from it.
> - Salamence's memory settings for open sheets are untuned: they are the ones the other two engines use.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (103,036 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence12/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Salamence 416-259 Tyranitar** in sets (61.6% ± 3.5). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 411-264 (60.9%) |
| 2 | 394-281 (58.4%) |
| 3 | 383-292 (56.7%) |

## Trouble

- Salamence, 22,840 decisions: none
- Tyranitar, 22,935 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-44 (67%) | 59-76 (44%) | +24 |
| 2 | Team A (run5 built-02) | 81-54 (60%) | 46-89 (34%) | +26 |
| 3 | Team B (run3 built-02) | 59-76 (44%) | 36-99 (27%) | +17 |
| 4 | Team A-Volcarona (run6 built-04) | 77-58 (57%) | 47-88 (35%) | +22 |
| 5 | Mega Floette Goodstuff | 88-47 (65%) | 65-70 (48%) | +17 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 74-61 (55%) | 60-75 (44%) | +10 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 80-55 (59%) | 78-57 (58%) | +1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 84-51 (62%) | 39-96 (29%) | +33 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 88-47 (65%) | 69-66 (51%) | +14 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-59 (56%) | 56-79 (41%) | +15 |
| 11 | Mega Tyranitar Sand | 74-61 (55%) | 57-78 (42%) | +13 |
| 12 | Mega Floette Goodstuff (Kingambit) | 90-45 (67%) | 71-64 (53%) | +14 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 93-42 (69%) | 72-63 (53%) | +16 |
| 14 | The Martyrs | 54-81 (40%) | 38-97 (28%) | +12 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 79-56 (59%) | 44-91 (33%) | +26 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-1 | 7-2 | 9-0 | 3-6 | 6-3 | 1-8 | 3-6 | 8-1 | 5-4 | 8-1 | 5-4 | 7-2 | 6-3 | 8-1 | 7-2 |
| 2. Team A (run5 built-02) | 4-5 | 5-4 | 7-2 | 6-3 | 8-1 | 5-4 | 6-3 | 6-3 | 6-3 | 7-2 | 4-5 | 5-4 | 3-6 | 6-3 | 3-6 |
| 3. Team B (run3 built-02) | 3-6 | 6-3 | 5-4 | 6-3 | 4-5 | 0-9 | 3-6 | 5-4 | 5-4 | 5-4 | 5-4 | 2-7 | 2-7 | 1-8 | 7-2 |
| 4. Team A-Volcarona (run6 built-04) | 4-5 | 6-3 | 5-4 | 7-2 | 5-4 | 3-6 | 8-1 | 4-5 | 4-5 | 6-3 | 5-4 | 6-3 | 4-5 | 6-3 | 4-5 |
| 5. Mega Floette Goodstuff | 6-3 | 6-3 | 6-3 | 7-2 | 4-5 | 6-3 | 4-5 | 5-4 | 3-6 | 7-2 | 5-4 | 6-3 | 7-2 | 8-1 | 8-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-1 | 6-3 | 9-0 | 7-2 | 3-6 | 5-4 | 4-5 | 6-3 | 5-4 | 5-4 | 3-6 | 3-6 | 2-7 | 3-6 | 5-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 7-2 | 5-4 | 6-3 | 5-4 | 6-3 | 2-7 | 9-0 | 6-3 | 3-6 | 5-4 | 3-6 | 4-5 | 8-1 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 9-0 | 8-1 | 8-1 | 6-3 | 5-4 | 2-7 | 6-3 | 2-7 | 4-5 | 5-4 | 6-3 | 5-4 | 6-3 | 6-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-4 | 5-4 | 5-4 | 7-2 | 5-4 | 5-4 | 6-3 | 8-1 | 6-3 | 6-3 | 5-4 | 6-3 | 5-4 | 7-2 | 7-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-4 | 6-3 | 7-2 | 6-3 | 2-7 | 6-3 | 3-6 | 6-3 | 5-4 | 3-6 | 7-2 | 2-7 | 3-6 | 9-0 | 6-3 |
| 11. Mega Tyranitar Sand | 5-4 | 7-2 | 8-1 | 2-7 | 6-3 | 5-4 | 1-8 | 6-3 | 4-5 | 4-5 | 7-2 | 5-4 | 5-4 | 4-5 | 5-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 4-5 | 7-2 | 7-2 | 5-4 | 9-0 | 4-5 | 7-2 | 3-6 | 7-2 | 5-4 | 5-4 | 7-2 | 8-1 | 8-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 4-5 | 3-6 | 5-4 | 6-3 | 9-0 | 8-1 | 9-0 | 6-3 | 8-1 | 5-4 | 3-6 | 5-4 | 9-0 | 8-1 |
| 14. The Martyrs | 4-5 | 4-5 | 8-1 | 7-2 | 0-9 | 4-5 | 2-7 | 4-5 | 1-8 | 1-8 | 5-4 | 1-8 | 2-7 | 7-2 | 4-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 7-2 | 7-2 | 4-5 | 5-4 | 6-3 | 1-8 | 7-2 | 5-4 | 5-4 | 7-2 | 4-5 | 3-6 | 7-2 | 8-1 |
