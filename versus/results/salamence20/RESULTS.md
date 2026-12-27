# Salamence v1.4 against Tyranitar v1.10, open sheets

**Salamence 1112-913 Tyranitar** (54.9% ± 2.1 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 80-55 (59.3%)
- With Salamence as player 1: Salamence 609-516 (54.1%)
- With Tyranitar as player 1: Salamence 503-397 (55.9%)
- 8.0 turns a game

> Played December 26, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is stronger with open sheets**: about 34 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives it anything from 50.6% to 59.9%, so it should hold for other teams too.
> - **It did about as well as v1.2**, which won 56.1% of the same pairings against the same Tyranitar (`../salamence16/`): 1.2 points fewer (± 2.7), within chance.
>   Its model of what opponents pick was fitted to closed-sheet ladder games only; here it neither helped nor clearly hurt.
> - First, second and third games of a set went about the same way (54.2%, 56.1% and 54.4%), so neither memory helped more than the other's.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (99,420 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence20/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Salamence 378-297 Tyranitar** in sets (56.0% ± 3.7). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 366-309 (54.2%) |
| 2 | 379-296 (56.1%) |
| 3 | 367-308 (54.4%) |

## Trouble

- Salamence, 21,947 decisions: none
- Tyranitar, 21,951 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 78-57 (58%) | 63-72 (47%) | +11 |
| 2 | Team A (run5 built-02) | 81-54 (60%) | 65-70 (48%) | +12 |
| 3 | Team B (run3 built-02) | 64-71 (47%) | 39-96 (29%) | +19 |
| 4 | Team A-Volcarona (run6 built-04) | 79-56 (59%) | 47-88 (35%) | +24 |
| 5 | Mega Floette Goodstuff | 80-55 (59%) | 72-63 (53%) | +6 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 68-67 (50%) | 64-71 (47%) | +3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 74-61 (55%) | 76-59 (56%) | -1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 73-62 (54%) | 45-90 (33%) | +21 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 96-39 (71%) | 67-68 (50%) | +21 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-59 (56%) | 62-73 (46%) | +10 |
| 11 | Mega Tyranitar Sand | 76-59 (56%) | 65-70 (48%) | +8 |
| 12 | Mega Floette Goodstuff (Kingambit) | 73-62 (54%) | 75-60 (56%) | -1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-58 (57%) | 69-66 (51%) | +6 |
| 14 | The Martyrs | 47-88 (35%) | 36-99 (27%) | +8 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 70-65 (52%) | 68-67 (50%) | +1 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-1 | 4-5 | 8-1 | 4-5 | 6-3 | 4-5 | 5-4 | 4-5 | 2-7 | 6-3 | 6-3 | 5-4 | 7-2 | 5-4 | 4-5 |
| 2. Team A (run5 built-02) | 7-2 | 6-3 | 6-3 | 7-2 | 6-3 | 5-4 | 6-3 | 8-1 | 3-6 | 4-5 | 2-7 | 6-3 | 5-4 | 7-2 | 3-6 |
| 3. Team B (run3 built-02) | 3-6 | 6-3 | 6-3 | 7-2 | 2-7 | 1-8 | 2-7 | 4-5 | 6-3 | 8-1 | 2-7 | 4-5 | 4-5 | 3-6 | 6-3 |
| 4. Team A-Volcarona (run6 built-04) | 4-5 | 4-5 | 4-5 | 8-1 | 6-3 | 2-7 | 7-2 | 6-3 | 6-3 | 7-2 | 6-3 | 5-4 | 5-4 | 7-2 | 2-7 |
| 5. Mega Floette Goodstuff | 5-4 | 6-3 | 6-3 | 4-5 | 4-5 | 6-3 | 3-6 | 6-3 | 6-3 | 6-3 | 3-6 | 4-5 | 8-1 | 8-1 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 3-6 | 8-1 | 8-1 | 2-7 | 5-4 | 3-6 | 4-5 | 7-2 | 2-7 | 4-5 | 3-6 | 3-6 | 5-4 | 6-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-6 | 5-4 | 7-2 | 5-4 | 3-6 | 7-2 | 3-6 | 7-2 | 5-4 | 5-4 | 4-5 | 4-5 | 3-6 | 8-1 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 9-0 | 7-2 | 6-3 | 5-4 | 5-4 | 3-6 | 1-8 | 5-4 | 6-3 | 3-6 | 8-1 | 4-5 | 3-6 | 4-5 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-0 | 5-4 | 5-4 | 6-3 | 7-2 | 3-6 | 7-2 | 8-1 | 7-2 | 7-2 | 5-4 | 8-1 | 9-0 | 6-3 | 4-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 4-5 | 7-2 | 7-2 | 4-5 | 6-3 | 5-4 | 5-4 | 5-4 | 5-4 | 4-5 | 2-7 | 2-7 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 5-4 | 3-6 | 8-1 | 5-4 | 7-2 | 6-3 | 3-6 | 5-4 | 3-6 | 4-5 | 7-2 | 5-4 | 7-2 | 6-3 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-7 | 4-5 | 5-4 | 5-4 | 3-6 | 7-2 | 5-4 | 6-3 | 2-7 | 7-2 | 5-4 | 3-6 | 4-5 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 6-3 | 6-3 | 8-1 | 4-5 | 7-2 | 4-5 | 7-2 | 3-6 | 6-3 | 4-5 | 2-7 | 2-7 | 9-0 | 6-3 |
| 14. The Martyrs | 0-9 | 2-7 | 7-2 | 3-6 | 1-8 | 4-5 | 2-7 | 7-2 | 3-6 | 2-7 | 4-5 | 1-8 | 3-6 | 5-4 | 3-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 5-4 | 7-2 | 6-3 | 3-6 | 5-4 | 3-6 | 8-1 | 4-5 | 1-8 | 6-3 | 4-5 | 1-8 | 8-1 | 6-3 |
