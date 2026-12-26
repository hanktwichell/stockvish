# Dragonite v1.9 against Salamence v1.2, open sheets

**Dragonite 881-1144 Salamence** (43.5% ± 2.1 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 62-73 (45.9%)
- With Dragonite as player 1: Dragonite 483-642 (42.9%)
- With Salamence as player 1: Dragonite 398-502 (44.2%)
- 8.3 turns a game

> Played December 26, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is stronger with open sheets**: about 45 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 39.8% to 47.2%, so it should hold for other teams too.
> - **Dragonite v1.9 did 2.6 points better (± 2.5) than v1.8**, which won 40.9% of the same pairings against the same Salamence (`../salamence11/`). That is only
>   just outside chance, and with other teams it could be anything from -1.7 to +6.9. Against Tyranitar with open sheets v1.9 showed no gain (`../tyranitar11/`).
> - Dragonite did 3.9 points better (± 4.6) in second and third games than in first games. That is within chance, but v1.8 did the same against this Salamence
>   (6.1 points, ± 4.4), and so did v1.9 against Tyranitar (4.4 points, ± 4.5): its memory of the set probably helps it a little.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (101,368 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence15/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 280-395 Salamence** in sets (41.5% ± 3.2). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 276-399 (40.9%) |
| 2 | 299-376 (44.3%) |
| 3 | 306-369 (45.3%) |

## Trouble

- Dragonite, 22,459 decisions: none
- Salamence, 22,367 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 70-65 (52%) | 83-52 (61%) | -10 |
| 2 | Team A (run5 built-02) | 59-76 (44%) | 79-56 (59%) | -15 |
| 3 | Team B (run3 built-02) | 41-94 (30%) | 52-83 (39%) | -8 |
| 4 | Team A-Volcarona (run6 built-04) | 45-90 (33%) | 67-68 (50%) | -16 |
| 5 | Mega Floette Goodstuff | 72-63 (53%) | 73-62 (54%) | -1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 63-72 (47%) | 81-54 (60%) | -13 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 58-77 (43%) | 89-46 (66%) | -23 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 54-81 (40%) | 78-57 (58%) | -18 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 53-82 (39%) | 85-50 (63%) | -24 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 61-74 (45%) | 69-66 (51%) | -6 |
| 11 | Mega Tyranitar Sand | 58-77 (43%) | 78-57 (58%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 71-64 (53%) | 90-45 (67%) | -14 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 85-50 (63%) | 90-45 (67%) | -4 |
| 14 | The Martyrs | 35-100 (26%) | 50-85 (37%) | -11 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 56-79 (41%) | 80-55 (59%) | -18 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-4 | 6-3 | 7-2 | 3-6 | 6-3 | 3-6 | 6-3 | 4-5 | 2-7 | 3-6 | 4-5 | 2-7 | 6-3 | 5-4 | 8-1 |
| 2. Team A (run5 built-02) | 3-6 | 3-6 | 5-4 | 5-4 | 4-5 | 2-7 | 3-6 | 3-6 | 4-5 | 6-3 | 3-6 | 4-5 | 4-5 | 6-3 | 4-5 |
| 3. Team B (run3 built-02) | 2-7 | 5-4 | 5-4 | 5-4 | 2-7 | 0-9 | 0-9 | 2-7 | 6-3 | 6-3 | 1-8 | 3-6 | 2-7 | 1-8 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 0-9 | 5-4 | 3-6 | 3-6 | 4-5 | 1-8 | 5-4 | 2-7 | 0-9 | 4-5 | 3-6 | 4-5 | 5-4 | 6-3 | 0-9 |
| 5. Mega Floette Goodstuff | 2-7 | 5-4 | 7-2 | 7-2 | 5-4 | 6-3 | 3-6 | 5-4 | 3-6 | 8-1 | 3-6 | 2-7 | 4-5 | 9-0 | 3-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-3 | 5-4 | 9-0 | 6-3 | 2-7 | 4-5 | 2-7 | 2-7 | 6-3 | 5-4 | 3-6 | 2-7 | 1-8 | 7-2 | 3-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-6 | 1-8 | 6-3 | 5-4 | 5-4 | 2-7 | 4-5 | 5-4 | 2-7 | 6-3 | 4-5 | 3-6 | 2-7 | 4-5 | 6-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 0-9 | 5-4 | 3-6 | 7-2 | 2-7 | 1-8 | 5-4 | 3-6 | 5-4 | 3-6 | 4-5 | 2-7 | 5-4 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-4 | 5-4 | 3-6 | 5-4 | 5-4 | 0-9 | 4-5 | 3-6 | 4-5 | 5-4 | 4-5 | 2-7 | 1-8 | 4-5 | 3-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 2-7 | 3-6 | 4-5 | 3-6 | 6-3 | 3-6 | 5-4 | 4-5 | 2-7 | 8-1 | 2-7 | 2-7 | 9-0 | 4-5 |
| 11. Mega Tyranitar Sand | 5-4 | 6-3 | 7-2 | 5-4 | 3-6 | 4-5 | 3-6 | 3-6 | 2-7 | 0-9 | 4-5 | 5-4 | 4-5 | 3-6 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 3-6 | 6-3 | 5-4 | 5-4 | 7-2 | 2-7 | 1-8 | 2-7 | 9-0 | 3-6 | 4-5 | 5-4 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 6-3 | 6-3 | 7-2 | 6-3 | 7-2 | 4-5 | 8-1 | 6-3 | 7-2 | 4-5 | 5-4 | 5-4 | 6-3 | 5-4 |
| 14. The Martyrs | 2-7 | 0-9 | 8-1 | 2-7 | 0-9 | 4-5 | 2-7 | 4-5 | 3-6 | 0-9 | 2-7 | 0-9 | 0-9 | 6-3 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 4-5 | 3-6 | 3-6 | 5-4 | 6-3 | 4-5 | 5-4 | 3-6 | 0-9 | 8-1 | 3-6 | 2-7 | 5-4 | 3-6 |
