# Metagross v0.4 against Tyranitar v1.14, closed sheets

**Metagross 908-1342 Tyranitar** (40.4% ± 2.2 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 62-88 (41.3%)
- With Metagross as player 1: Metagross 454-671 (40.4%)
- With Tyranitar as player 1: Metagross 454-671 (40.4%)
- 9.3 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 is clearly stronger than Metagross v0.4 with closed sheets**: 1,342 games to 908, about 68 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 35.9% to 44.9%, so it should hold for other teams too.
> - **Tyranitar v1.14 won 2.8 points more (± 2.8) than v1.13 did** in the same pairings against the same Metagross with the same settings (`../metagross17/`, 56.8%). That is at the edge of chance.
>   With other teams it could be anything from 2.8 points worse to 7.3 better. Only its predictors of ladder players' moves and previews were fitted again, and against v0.3 v1.13 had won 60.7% (`../metagross14/`).
> - Both sides remember the whole match, starting with nothing. Metagross won 41.2% of rounds 1 to 5 and 39.5% of rounds 6 to 10 (-1.8 points ± 3.9): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves and previews go by the clock.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (122,172 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross19/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 101-124 (44.9%) |
| 2 | 92-133 (40.9%) |
| 3 | 88-137 (39.1%) |
| 4 | 95-130 (42.2%) |
| 5 | 88-137 (39.1%) |
| 6 | 88-137 (39.1%) |
| 7 | 90-135 (40.0%) |
| 8 | 91-134 (40.4%) |
| 9 | 87-138 (38.7%) |
| 10 | 88-137 (39.1%) |

## Trouble

- Metagross, 27,514 decisions: none
- Tyranitar, 26,982 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 61-89 (41%) | 97-53 (65%) | -24 |
| 2 | Team A (run5 built-02) | 65-85 (43%) | 81-69 (54%) | -11 |
| 3 | Team B (run3 built-02) | 44-106 (29%) | 67-83 (45%) | -15 |
| 4 | Team A-Volcarona (run6 built-04) | 56-94 (37%) | 81-69 (54%) | -17 |
| 5 | Mega Floette Goodstuff | 72-78 (48%) | 103-47 (69%) | -21 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 60-90 (40%) | 86-64 (57%) | -17 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 66-84 (44%) | 112-38 (75%) | -31 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 62-88 (41%) | 82-68 (55%) | -13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 70-80 (47%) | 91-59 (61%) | -14 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 50-100 (33%) | 93-57 (62%) | -29 |
| 11 | Mega Tyranitar Sand | 73-77 (49%) | 95-55 (63%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 64-86 (43%) | 106-44 (71%) | -28 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 69-81 (46%) | 105-45 (70%) | -24 |
| 14 | The Martyrs | 38-112 (25%) | 43-107 (29%) | -3 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 58-92 (39%) | 100-50 (67%) | -28 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 2-8 | 7-3 | 5-5 | 6-4 | 4-6 | 0-10 | 3-7 | 4-6 | 3-7 | 2-8 | 5-5 | 6-4 | 3-7 | 7-3 | 4-6 |
| 2. Team A (run5 built-02) | 2-8 | 3-7 | 7-3 | 7-3 | 3-7 | 7-3 | 2-8 | 5-5 | 3-7 | 7-3 | 3-7 | 6-4 | 1-9 | 8-2 | 1-9 |
| 3. Team B (run3 built-02) | 4-6 | 6-4 | 4-6 | 4-6 | 3-7 | 1-9 | 0-10 | 0-10 | 5-5 | 4-6 | 2-8 | 3-7 | 2-8 | 4-6 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 6-4 | 6-4 | 6-4 | 4-6 | 1-9 | 5-5 | 3-7 | 1-9 | 4-6 | 2-8 | 4-6 | 2-8 | 7-3 | 2-8 |
| 5. Mega Floette Goodstuff | 2-8 | 5-5 | 9-1 | 6-4 | 3-7 | 5-5 | 4-6 | 6-4 | 4-6 | 5-5 | 3-7 | 1-9 | 6-4 | 9-1 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 3-7 | 8-2 | 5-5 | 4-6 | 4-6 | 1-9 | 5-5 | 5-5 | 1-9 | 4-6 | 2-8 | 2-8 | 5-5 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 4-6 | 6-4 | 5-5 | 5-5 | 4-6 | 4-6 | 6-4 | 2-8 | 3-7 | 1-9 | 2-8 | 6-4 | 8-2 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 6-4 | 3-7 | 2-8 | 3-7 | 4-6 | 1-9 | 5-5 | 5-5 | 2-8 | 5-5 | 8-2 | 3-7 | 8-2 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 6-4 | 3-7 | 4-6 | 4-6 | 6-4 | 2-8 | 5-5 | 7-3 | 2-8 | 5-5 | 5-5 | 3-7 | 7-3 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-7 | 2-8 | 6-4 | 1-9 | 3-7 | 5-5 | 0-10 | 6-4 | 3-7 | 3-7 | 4-6 | 1-9 | 4-6 | 9-1 | 0-10 |
| 11. Mega Tyranitar Sand | 3-7 | 6-4 | 8-2 | 5-5 | 5-5 | 6-4 | 7-3 | 5-5 | 4-6 | 5-5 | 8-2 | 1-9 | 4-6 | 4-6 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 3-7 | 3-7 | 4-6 | 2-8 | 6-4 | 2-8 | 7-3 | 3-7 | 8-2 | 1-9 | 2-8 | 7-3 | 9-1 | 5-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 5-5 | 7-3 | 6-4 | 1-9 | 7-3 | 1-9 | 4-6 | 5-5 | 4-6 | 6-4 | 3-7 | 1-9 | 9-1 | 6-4 |
| 14. The Martyrs | 1-9 | 1-9 | 2-8 | 1-9 | 0-10 | 3-7 | 3-7 | 5-5 | 7-3 | 3-7 | 3-7 | 0-10 | 0-10 | 5-5 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 6-4 | 6-4 | 7-3 | 3-7 | 5-5 | 3-7 | 2-8 | 2-8 | 4-6 | 3-7 | 0-10 | 1-9 | 8-2 | 5-5 |
