# Dragonite v1.8 against Tyranitar v1.9, open sheets

**Dragonite 936-1089 Tyranitar** (46.2% ± 2.2 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 67-68 (49.6%)
- With Dragonite as player 1: Dragonite 543-582 (48.3%)
- With Tyranitar as player 1: Dragonite 393-507 (43.7%)
- 7.3 turns a game

> Played December 25, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move each; at
> team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.9 is stronger than Dragonite v1.8 with open sheets**: about 26 rating points a game. Drawing the 15 teams afresh, as if from a
>   larger pool, gives Dragonite anything from 43.3% to 49.9%, so it should just hold for other teams too.
> - **Tyranitar v1.9 improves on v1.8.** The same Dragonite won 53.1% against v1.8 on the same pairings (`../tyranitar7/`), so it did
>   6.9 points worse here (± 3.1). It did no better against v1.9 with any of its 15 teams.
> - Dragonite did no better in later games of a set: 46.2% of first games and 46.2% of second and third games (± 4.3).
> - Both remember only the set's earlier games: they get new names for each set.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (92,332 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar9/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 301-374 Tyranitar** in sets (44.6% ± 3.4). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 312-363 (46.2%) |
| 2 | 297-378 (44.0%) |
| 3 | 327-348 (48.4%) |

## Trouble

- Dragonite, 20,357 decisions: none
- Tyranitar, 20,280 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 56-79 (41%) | 79-56 (59%) | -17 |
| 2 | Team A (run5 built-02) | 61-74 (45%) | 66-69 (49%) | -4 |
| 3 | Team B (run3 built-02) | 46-89 (34%) | 55-80 (41%) | -7 |
| 4 | Team A-Volcarona (run6 built-04) | 51-84 (38%) | 62-73 (46%) | -8 |
| 5 | Mega Floette Goodstuff | 82-53 (61%) | 80-55 (59%) | +1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 63-72 (47%) | 73-62 (54%) | -7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 64-71 (47%) | 87-48 (64%) | -17 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 58-77 (43%) | 68-67 (50%) | -7 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 68-67 (50%) | 83-52 (61%) | -11 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 70-65 (52%) | 78-57 (58%) | -6 |
| 11 | Mega Tyranitar Sand | 68-67 (50%) | 73-62 (54%) | -4 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-56 (59%) | 90-45 (67%) | -8 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 79-56 (59%) | 85-50 (63%) | -4 |
| 14 | The Martyrs | 33-102 (24%) | 47-88 (35%) | -10 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 58-77 (43%) | 63-72 (47%) | -4 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 2-7 | 3-6 | 8-1 | 4-5 | 1-8 | 3-6 | 3-6 | 3-6 | 1-8 | 4-5 | 3-6 | 4-5 | 5-4 | 7-2 | 5-4 |
| 2. Team A (run5 built-02) | 3-6 | 8-1 | 6-3 | 3-6 | 6-3 | 2-7 | 4-5 | 2-7 | 4-5 | 3-6 | 4-5 | 4-5 | 2-7 | 5-4 | 5-4 |
| 3. Team B (run3 built-02) | 4-5 | 5-4 | 2-7 | 4-5 | 4-5 | 2-7 | 1-8 | 4-5 | 5-4 | 0-9 | 2-7 | 3-6 | 2-7 | 3-6 | 5-4 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 5-4 | 3-6 | 4-5 | 1-8 | 4-5 | 6-3 | 5-4 | 2-7 | 2-7 | 4-5 | 4-5 | 2-7 | 5-4 | 2-7 |
| 5. Mega Floette Goodstuff | 5-4 | 5-4 | 6-3 | 6-3 | 4-5 | 5-4 | 5-4 | 4-5 | 5-4 | 9-0 | 4-5 | 4-5 | 4-5 | 8-1 | 8-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-3 | 5-4 | 6-3 | 7-2 | 2-7 | 3-6 | 1-8 | 5-4 | 3-6 | 4-5 | 6-3 | 3-6 | 3-6 | 5-4 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 1-8 | 4-5 | 3-6 | 4-5 | 3-6 | 4-5 | 5-4 | 3-6 | 6-3 | 5-4 | 2-7 | 5-4 | 7-2 | 7-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 3-6 | 3-6 | 4-5 | 2-7 | 8-1 | 1-8 | 4-5 | 1-8 | 4-5 | 3-6 | 5-4 | 3-6 | 8-1 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-1 | 3-6 | 5-4 | 7-2 | 5-4 | 2-7 | 5-4 | 5-4 | 5-4 | 4-5 | 5-4 | 1-8 | 5-4 | 3-6 | 5-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 7-2 | 5-4 | 5-4 | 2-7 | 4-5 | 3-6 | 3-6 | 7-2 | 6-3 | 8-1 | 0-9 | 3-6 | 6-3 | 7-2 |
| 11. Mega Tyranitar Sand | 3-6 | 5-4 | 6-3 | 8-1 | 6-3 | 5-4 | 3-6 | 7-2 | 3-6 | 2-7 | 5-4 | 3-6 | 5-4 | 6-3 | 1-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 5-4 | 7-2 | 2-7 | 7-2 | 7-2 | 4-5 | 5-4 | 3-6 | 5-4 | 5-4 | 6-3 | 5-4 | 8-1 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-8 | 5-4 | 8-1 | 6-3 | 5-4 | 5-4 | 4-5 | 7-2 | 5-4 | 5-4 | 4-5 | 5-4 | 5-4 | 9-0 | 5-4 |
| 14. The Martyrs | 1-8 | 3-6 | 5-4 | 3-6 | 0-9 | 6-3 | 2-7 | 6-3 | 2-7 | 0-9 | 0-9 | 0-9 | 0-9 | 3-6 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 6-3 | 6-3 | 7-2 | 6-3 | 3-6 | 2-7 | 2-7 | 3-6 | 3-6 | 4-5 | 1-8 | 1-8 | 5-4 | 6-3 |
