# Dragonite v1.12 against Salamence v1.4, open sheets

**Dragonite 819-1206 Salamence** (40.4% ± 2.3 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 60-75 (44.4%)
- With Dragonite as player 1: Dragonite 451-674 (40.1%)
- With Salamence as player 1: Dragonite 368-532 (40.9%)
- 7.8 turns a game

> Played December 27, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is clearly stronger than Dragonite v1.12 with open sheets**: about 67 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 36.0% to 45.3%, so it should hold for other teams too.
> - **Dragonite v1.12 did as well as v1.9**, which won 40.5% of the same pairings against the same Salamence (`../salamence19/`): -0.1 points ± 2.8. Its session expected little change here.
> - Dragonite did 2.2 points better (± 4.7) in second and third games than in first games, which is within chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (97,172 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence23/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 249-426 Salamence** in sets (36.9% ± 3.8). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 263-412 (39.0%) |
| 2 | 270-405 (40.0%) |
| 3 | 286-389 (42.4%) |

## Trouble

- Dragonite, 21,540 decisions: none
- Salamence, 21,319 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 63-72 (47%) | 84-51 (62%) | -16 |
| 2 | Team A (run5 built-02) | 41-94 (30%) | 79-56 (59%) | -28 |
| 3 | Team B (run3 built-02) | 32-103 (24%) | 64-71 (47%) | -24 |
| 4 | Team A-Volcarona (run6 built-04) | 38-97 (28%) | 71-64 (53%) | -24 |
| 5 | Mega Floette Goodstuff | 70-65 (52%) | 86-49 (64%) | -12 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 62-73 (46%) | 74-61 (55%) | -9 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 63-72 (47%) | 100-35 (74%) | -27 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 57-78 (42%) | 60-75 (44%) | -2 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 52-83 (39%) | 85-50 (63%) | -24 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 59-76 (44%) | 91-44 (67%) | -24 |
| 11 | Mega Tyranitar Sand | 65-70 (48%) | 90-45 (67%) | -19 |
| 12 | Mega Floette Goodstuff (Kingambit) | 75-60 (56%) | 90-45 (67%) | -11 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-58 (57%) | 96-39 (71%) | -14 |
| 14 | The Martyrs | 32-103 (24%) | 54-81 (40%) | -16 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 33-102 (24%) | 82-53 (61%) | -36 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-6 | 5-4 | 5-4 | 6-3 | 6-3 | 4-5 | 5-4 | 5-4 | 0-9 | 3-6 | 5-4 | 4-5 | 4-5 | 3-6 | 5-4 |
| 2. Team A (run5 built-02) | 1-8 | 2-7 | 3-6 | 4-5 | 2-7 | 1-8 | 5-4 | 3-6 | 3-6 | 4-5 | 2-7 | 3-6 | 4-5 | 4-5 | 0-9 |
| 3. Team B (run3 built-02) | 1-8 | 4-5 | 2-7 | 2-7 | 1-8 | 0-9 | 0-9 | 5-4 | 7-2 | 1-8 | 2-7 | 2-7 | 1-8 | 1-8 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 0-9 | 6-3 | 3-6 | 3-6 | 2-7 | 2-7 | 3-6 | 3-6 | 0-9 | 3-6 | 1-8 | 5-4 | 2-7 | 5-4 | 0-9 |
| 5. Mega Floette Goodstuff | 6-3 | 5-4 | 5-4 | 3-6 | 6-3 | 7-2 | 3-6 | 1-8 | 2-7 | 5-4 | 3-6 | 5-4 | 5-4 | 9-0 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 6-3 | 8-1 | 8-1 | 2-7 | 5-4 | 2-7 | 5-4 | 5-4 | 3-6 | 3-6 | 1-8 | 2-7 | 6-3 | 2-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 2-7 | 3-6 | 3-6 | 1-8 | 6-3 | 5-4 | 7-2 | 3-6 | 7-2 | 6-3 | 3-6 | 1-8 | 6-3 | 4-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 1-8 | 6-3 | 5-4 | 5-4 | 4-5 | 2-7 | 4-5 | 4-5 | 3-6 | 2-7 | 3-6 | 3-6 | 6-3 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 2-7 | 4-5 | 5-4 | 4-5 | 3-6 | 2-7 | 5-4 | 6-3 | 1-8 | 2-7 | 2-7 | 3-6 | 3-6 | 4-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 1-8 | 4-5 | 4-5 | 4-5 | 3-6 | 7-2 | 0-9 | 9-0 | 3-6 | 2-7 | 4-5 | 3-6 | 1-8 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 6-3 | 4-5 | 7-2 | 5-4 | 4-5 | 5-4 | 2-7 | 5-4 | 3-6 | 0-9 | 5-4 | 3-6 | 5-4 | 8-1 | 3-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 3-6 | 7-2 | 5-4 | 4-5 | 7-2 | 3-6 | 5-4 | 4-5 | 6-3 | 2-7 | 7-2 | 4-5 | 8-1 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 5-4 | 5-4 | 6-3 | 6-3 | 6-3 | 2-7 | 9-0 | 7-2 | 6-3 | 3-6 | 3-6 | 2-7 | 7-2 | 6-3 |
| 14. The Martyrs | 2-7 | 4-5 | 6-3 | 3-6 | 1-8 | 3-6 | 0-9 | 5-4 | 1-8 | 0-9 | 2-7 | 0-9 | 1-8 | 3-6 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 3-6 | 3-6 | 2-7 | 2-7 | 1-8 | 1-8 | 4-5 | 2-7 | 0-9 | 3-6 | 1-8 | 1-8 | 3-6 | 5-4 |
