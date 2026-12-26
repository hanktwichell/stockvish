# Dragonite v1.8 against Salamence v1.2, open sheets

**Dragonite 829-1196 Salamence** (40.9% ± 2.0 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 55-80 (40.7%)
- With Dragonite as player 1: Dragonite 440-685 (39.1%)
- With Salamence as player 1: Dragonite 389-511 (43.2%)
- 8.3 turns a game

> Played December 25 and 26, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is clearly stronger with open sheets**: about 64 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 37.1% to 44.8%, so it should hold for other teams too.
> - **It did 3.3 points better (± 2.7) than v1.1**, which won 55.8% of the same pairings against the same Dragonite (`../salamence7/`). With other teams the gain
>   is less sure: anything from -1.2 to +8.4.
> - **The gain is in first games**, where there is nothing to remember: Salamence won 63.1% of them, v1.1 56.7%. In second and third games it won 57.0%, v1.1 55.3%.
> - Both sides remember the set's earlier games. Dragonite did 6.1 points better (± 4.4) in second and third games than in first games, so here its memory seems to help it
>   more than Salamence's helps Salamence. Against v1.1, which had no memory, that difference was only 1.4 (± 4.3), so chance may be part of it.
> - Salamence's memory settings for open sheets are untuned: they are the ones the other two engines use.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (101,284 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence11/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 256-419 Salamence** in sets (37.9% ± 3.6). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 249-426 (36.9%) |
| 2 | 305-370 (45.2%) |
| 3 | 275-400 (40.7%) |

## Trouble

- Dragonite, 22,451 decisions: none
- Salamence, 22,322 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 67-68 (50%) | 86-49 (64%) | -14 |
| 2 | Team A (run5 built-02) | 46-89 (34%) | 80-55 (59%) | -25 |
| 3 | Team B (run3 built-02) | 32-103 (24%) | 65-70 (48%) | -24 |
| 4 | Team A-Volcarona (run6 built-04) | 48-87 (36%) | 75-60 (56%) | -20 |
| 5 | Mega Floette Goodstuff | 72-63 (53%) | 81-54 (60%) | -7 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 51-84 (38%) | 73-62 (54%) | -16 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 70-65 (52%) | 86-49 (64%) | -12 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 59-76 (44%) | 76-59 (56%) | -13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 55-80 (41%) | 93-42 (69%) | -28 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 45-90 (33%) | 78-57 (58%) | -24 |
| 11 | Mega Tyranitar Sand | 63-72 (47%) | 90-45 (67%) | -20 |
| 12 | Mega Floette Goodstuff (Kingambit) | 76-59 (56%) | 91-44 (67%) | -11 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 71-64 (53%) | 89-46 (66%) | -13 |
| 14 | The Martyrs | 25-110 (19%) | 51-84 (38%) | -19 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 49-86 (36%) | 82-53 (61%) | -24 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-5 | 3-6 | 5-4 | 4-5 | 4-5 | 3-6 | 4-5 | 4-5 | 2-7 | 5-4 | 4-5 | 5-4 | 5-4 | 8-1 | 7-2 |
| 2. Team A (run5 built-02) | 4-5 | 4-5 | 3-6 | 4-5 | 3-6 | 2-7 | 3-6 | 2-7 | 0-9 | 4-5 | 5-4 | 4-5 | 2-7 | 5-4 | 1-8 |
| 3. Team B (run3 built-02) | 1-8 | 5-4 | 3-6 | 3-6 | 1-8 | 0-9 | 0-9 | 3-6 | 4-5 | 4-5 | 2-7 | 1-8 | 2-7 | 2-7 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 1-8 | 2-7 | 3-6 | 3-6 | 3-6 | 5-4 | 4-5 | 3-6 | 3-6 | 4-5 | 0-9 | 5-4 | 6-3 | 4-5 | 2-7 |
| 5. Mega Floette Goodstuff | 4-5 | 3-6 | 8-1 | 5-4 | 7-2 | 5-4 | 4-5 | 1-8 | 1-8 | 7-2 | 4-5 | 5-4 | 5-4 | 9-0 | 4-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 2-7 | 5-4 | 2-7 | 2-7 | 3-6 | 2-7 | 3-6 | 6-3 | 4-5 | 2-7 | 2-7 | 3-6 | 7-2 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-5 | 4-5 | 7-2 | 4-5 | 4-5 | 5-4 | 5-4 | 6-3 | 0-9 | 6-3 | 4-5 | 2-7 | 3-6 | 8-1 | 8-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 2-7 | 8-1 | 5-4 | 4-5 | 5-4 | 2-7 | 6-3 | 2-7 | 5-4 | 3-6 | 3-6 | 2-7 | 3-6 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 5-4 | 4-5 | 5-4 | 4-5 | 2-7 | 4-5 | 3-6 | 2-7 | 2-7 | 5-4 | 5-4 | 2-7 | 3-6 | 3-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-7 | 4-5 | 3-6 | 2-7 | 1-8 | 4-5 | 2-7 | 5-4 | 3-6 | 1-8 | 3-6 | 1-8 | 1-8 | 9-0 | 4-5 |
| 11. Mega Tyranitar Sand | 4-5 | 7-2 | 6-3 | 5-4 | 5-4 | 7-2 | 4-5 | 5-4 | 4-5 | 1-8 | 2-7 | 3-6 | 5-4 | 3-6 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 4-5 | 5-4 | 4-5 | 7-2 | 8-1 | 4-5 | 5-4 | 4-5 | 8-1 | 3-6 | 4-5 | 5-4 | 7-2 | 4-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-7 | 3-6 | 3-6 | 7-2 | 4-5 | 4-5 | 6-3 | 8-1 | 6-3 | 5-4 | 4-5 | 3-6 | 4-5 | 7-2 | 5-4 |
| 14. The Martyrs | 0-9 | 2-7 | 4-5 | 2-7 | 0-9 | 4-5 | 1-8 | 2-7 | 2-7 | 0-9 | 0-9 | 0-9 | 0-9 | 5-4 | 3-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 5-4 | 3-6 | 5-4 | 5-4 | 5-4 | 4-5 | 3-6 | 3-6 | 1-8 | 4-5 | 1-8 | 1-8 | 4-5 | 2-7 |
