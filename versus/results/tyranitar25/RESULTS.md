# Dragonite v1.14 against Tyranitar v1.12, open sheets

**Dragonite 1112-913 Tyranitar** (54.9% ± 2.0 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 72-63 (53.3%)
- With Dragonite as player 1: Dragonite 615-510 (54.7%)
- With Tyranitar as player 1: Dragonite 497-403 (55.2%)
- 9.2 turns a game

> Played December 28 and 29, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14 is stronger than Tyranitar v1.12 with open sheets**: about 34 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 51.2% to 58.3%, so it should hold for other teams too.
> - **Dragonite v1.14 did better than v1.13**, which won 50.4% of the same pairings against the same Tyranitar (`../tyranitar21/`): 4.5 points more, ± 2.8. That is on these 15 teams: drawing the teams afresh
>   gives -2.0 to +10.7.
> - It did about as well as Salamence v1.5, whose program makes v1.14's choices and which won 56.2% of the same pairings (`../tyranitar23/`): 1.3 points fewer, ± 2.9.
> - **This shows v1.14 at its best, on a machine with AMX.** The ladder's machine has none and gives its preview far fewer searches. v1.14.1 replaces it for such machines.
> - Dragonite did 4.4 points better (± 4.4) in second and third games than in first games, at the edge of chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (109,168 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar25/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 379-296 Tyranitar** in sets (56.1% ± 2.9). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 351-324 (52.0%) |
| 2 | 383-292 (56.7%) |
| 3 | 378-297 (56.0%) |

## Trouble

- Dragonite, 24,302 decisions: none
- Tyranitar, 24,390 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 76-59 (56%) | 65-70 (48%) | +8 |
| 2 | Team A (run5 built-02) | 63-72 (47%) | 52-83 (39%) | +8 |
| 3 | Team B (run3 built-02) | 55-80 (41%) | 45-90 (33%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 66-69 (49%) | 52-83 (39%) | +10 |
| 5 | Mega Floette Goodstuff | 82-53 (61%) | 70-65 (52%) | +9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 68-67 (50%) | 58-77 (43%) | +7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 77-58 (57%) | 78-57 (58%) | -1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 71-64 (53%) | 43-92 (32%) | +21 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 89-46 (66%) | 72-63 (53%) | +13 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 78-57 (58%) | 61-74 (45%) | +13 |
| 11 | Mega Tyranitar Sand | 81-54 (60%) | 61-74 (45%) | +15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 87-48 (64%) | 79-56 (59%) | +6 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 80-55 (59%) | 75-60 (56%) | +4 |
| 14 | The Martyrs | 51-84 (38%) | 34-101 (25%) | +13 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 88-47 (65%) | 68-67 (50%) | +15 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-5 | 7-2 | 5-4 | 7-2 | 5-4 | 6-3 | 4-5 | 4-5 | 0-9 | 3-6 | 6-3 | 3-6 | 7-2 | 7-2 | 8-1 |
| 2. Team A (run5 built-02) | 4-5 | 2-7 | 8-1 | 5-4 | 6-3 | 6-3 | 4-5 | 4-5 | 4-5 | 3-6 | 5-4 | 3-6 | 5-4 | 3-6 | 1-8 |
| 3. Team B (run3 built-02) | 5-4 | 5-4 | 3-6 | 4-5 | 2-7 | 1-8 | 5-4 | 6-3 | 6-3 | 4-5 | 3-6 | 2-7 | 4-5 | 2-7 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 6-3 | 5-4 | 3-6 | 3-6 | 1-8 | 6-3 | 5-4 | 2-7 | 6-3 | 6-3 | 4-5 | 4-5 | 8-1 | 5-4 |
| 5. Mega Floette Goodstuff | 5-4 | 4-5 | 7-2 | 8-1 | 6-3 | 8-1 | 4-5 | 3-6 | 2-7 | 7-2 | 5-4 | 4-5 | 7-2 | 8-1 | 4-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 3-6 | 7-2 | 8-1 | 2-7 | 4-5 | 2-7 | 8-1 | 7-2 | 3-6 | 6-3 | 3-6 | 0-9 | 6-3 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 3-6 | 5-4 | 4-5 | 4-5 | 5-4 | 4-5 | 9-0 | 4-5 | 7-2 | 9-0 | 5-4 | 3-6 | 6-3 | 3-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-5 | 6-3 | 4-5 | 5-4 | 5-4 | 6-3 | 2-7 | 8-1 | 4-5 | 4-5 | 5-4 | 5-4 | 4-5 | 7-2 | 2-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 9-0 | 4-5 | 6-3 | 5-4 | 5-4 | 3-6 | 8-1 | 7-2 | 7-2 | 4-5 | 5-4 | 5-4 | 7-2 | 8-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 6-3 | 5-4 | 5-4 | 5-4 | 5-4 | 5-4 | 6-3 | 6-3 | 9-0 | 5-4 | 4-5 | 0-9 | 9-0 | 4-5 |
| 11. Mega Tyranitar Sand | 7-2 | 6-3 | 7-2 | 6-3 | 6-3 | 7-2 | 3-6 | 6-3 | 4-5 | 2-7 | 4-5 | 4-5 | 7-2 | 8-1 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 6-3 | 9-0 | 3-6 | 5-4 | 8-1 | 4-5 | 6-3 | 3-6 | 5-4 | 6-3 | 6-3 | 6-3 | 9-0 | 7-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 4-5 | 7-2 | 5-4 | 3-6 | 7-2 | 3-6 | 6-3 | 6-3 | 8-1 | 5-4 | 4-5 | 2-7 | 9-0 | 6-3 |
| 14. The Martyrs | 3-6 | 8-1 | 7-2 | 6-3 | 2-7 | 5-4 | 3-6 | 5-4 | 4-5 | 0-9 | 1-8 | 0-9 | 3-6 | 3-6 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 6-3 | 8-1 | 7-2 | 8-1 | 6-3 | 3-6 | 5-4 | 8-1 | 4-5 | 6-3 | 4-5 | 4-5 | 3-6 | 9-0 | 7-2 |
