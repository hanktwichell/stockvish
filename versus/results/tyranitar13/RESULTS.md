# Dragonite v1.9 against Tyranitar v1.11, open sheets

**Dragonite 855-1170 Tyranitar** (42.2% ± 2.3 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 66-69 (48.9%)
- With Dragonite as player 1: Dragonite 456-669 (40.5%)
- With Tyranitar as player 1: Dragonite 399-501 (44.3%)
- 8.0 turns a game

> Played December 27, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.11 is clearly stronger than Dragonite v1.9 with open sheets**: about 54 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 37.2% to 47.6%, so it should hold for other teams too.
> - **It did 3.1 points better (± 2.9) than v1.10**, which won 54.7% of the same pairings against the same Dragonite (`../tyranitar11/`). That is only just outside chance, and
>   with other teams it could be anything from -3.0 to +8.9. Part of it may come from the newer harness v1.11 plays through.
> - Dragonite did 0.7 points worse (± 4.6) in second and third games than in first games, which is within chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (98,716 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar13/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 272-403 Tyranitar** in sets (40.3% ± 3.7). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 288-387 (42.7%) |
| 2 | 296-379 (43.9%) |
| 3 | 271-404 (40.1%) |

## Trouble

- Dragonite, 21,963 decisions: none
- Tyranitar, 21,779 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 69-66 (51%) | 84-51 (62%) | -11 |
| 2 | Team A (run5 built-02) | 44-91 (33%) | 67-68 (50%) | -17 |
| 3 | Team B (run3 built-02) | 38-97 (28%) | 71-64 (53%) | -24 |
| 4 | Team A-Volcarona (run6 built-04) | 47-88 (35%) | 61-74 (45%) | -10 |
| 5 | Mega Floette Goodstuff | 66-69 (49%) | 85-50 (63%) | -14 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 56-79 (41%) | 83-52 (61%) | -20 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 64-71 (47%) | 83-52 (61%) | -14 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 44-91 (33%) | 73-62 (54%) | -21 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 70-65 (52%) | 82-53 (61%) | -9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 67-68 (50%) | 73-62 (54%) | -4 |
| 11 | Mega Tyranitar Sand | 51-84 (38%) | 88-47 (65%) | -27 |
| 12 | Mega Floette Goodstuff (Kingambit) | 85-50 (63%) | 91-44 (67%) | -4 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 79-56 (59%) | 81-54 (60%) | -1 |
| 14 | The Martyrs | 34-101 (25%) | 59-76 (44%) | -19 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 41-94 (30%) | 89-46 (66%) | -36 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-3 | 5-4 | 5-4 | 3-6 | 5-4 | 3-6 | 6-3 | 2-7 | 4-5 | 3-6 | 4-5 | 3-6 | 8-1 | 6-3 | 6-3 |
| 2. Team A (run5 built-02) | 3-6 | 6-3 | 3-6 | 5-4 | 3-6 | 1-8 | 2-7 | 3-6 | 3-6 | 2-7 | 3-6 | 3-6 | 3-6 | 3-6 | 1-8 |
| 3. Team B (run3 built-02) | 1-8 | 3-6 | 2-7 | 4-5 | 4-5 | 1-8 | 2-7 | 4-5 | 5-4 | 3-6 | 1-8 | 3-6 | 3-6 | 1-8 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 4-5 | 5-4 | 2-7 | 4-5 | 2-7 | 1-8 | 3-6 | 2-7 | 6-3 | 1-8 | 4-5 | 2-7 | 5-4 | 5-4 | 1-8 |
| 5. Mega Floette Goodstuff | 2-7 | 6-3 | 4-5 | 5-4 | 4-5 | 6-3 | 1-8 | 4-5 | 5-4 | 8-1 | 2-7 | 5-4 | 3-6 | 8-1 | 3-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 3-6 | 9-0 | 7-2 | 1-8 | 3-6 | 4-5 | 5-4 | 3-6 | 4-5 | 0-9 | 1-8 | 5-4 | 6-3 | 1-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 5-4 | 5-4 | 3-6 | 2-7 | 6-3 | 8-1 | 5-4 | 2-7 | 7-2 | 6-3 | 0-9 | 3-6 | 3-6 | 4-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-5 | 0-9 | 0-9 | 4-5 | 3-6 | 4-5 | 2-7 | 5-4 | 2-7 | 2-7 | 2-7 | 5-4 | 2-7 | 6-3 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-4 | 8-1 | 3-6 | 5-4 | 6-3 | 4-5 | 7-2 | 4-5 | 3-6 | 3-6 | 3-6 | 6-3 | 6-3 | 2-7 | 5-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-2 | 4-5 | 4-5 | 5-4 | 1-8 | 5-4 | 3-6 | 4-5 | 4-5 | 9-0 | 6-3 | 1-8 | 2-7 | 7-2 | 5-4 |
| 11. Mega Tyranitar Sand | 0-9 | 5-4 | 7-2 | 5-4 | 3-6 | 3-6 | 3-6 | 7-2 | 2-7 | 3-6 | 2-7 | 4-5 | 4-5 | 3-6 | 0-9 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 7-2 | 6-3 | 6-3 | 5-4 | 4-5 | 5-4 | 5-4 | 6-3 | 6-3 | 7-2 | 6-3 | 4-5 | 9-0 | 5-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 6-3 | 5-4 | 5-4 | 8-1 | 5-4 | 3-6 | 6-3 | 3-6 | 7-2 | 3-6 | 5-4 | 4-5 | 8-1 | 7-2 |
| 14. The Martyrs | 1-8 | 1-8 | 6-3 | 5-4 | 1-8 | 2-7 | 3-6 | 3-6 | 3-6 | 0-9 | 1-8 | 0-9 | 2-7 | 3-6 | 3-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-8 | 4-5 | 3-6 | 8-1 | 2-7 | 4-5 | 0-9 | 3-6 | 2-7 | 4-5 | 3-6 | 0-9 | 0-9 | 6-3 | 1-8 |
