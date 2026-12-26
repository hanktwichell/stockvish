# Salamence v1.0 against Tyranitar v1.8, open sheets

**Salamence 1203-822 Tyranitar** (59.4% ± 2.3 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 84-51 (62.2%)
- With Salamence as player 1: Salamence 665-460 (59.1%)
- With Tyranitar as player 1: Salamence 538-362 (59.8%)
- 8.7 turns a game

> Played December 24 and 25, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move each; at
> team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.0 is clearly stronger with open sheets**: about 66 rating points a game. Drawing the 15 teams afresh, as if from a larger pool, gives
>   anything from 55.4% to 64.1%. It did better than Tyranitar with every one of the 15 teams.
> - With closed sheets it won 54.2% of the same pairings against Tyranitar v1.7 (`../salamence2/`), so it did 5.2 points better here (± 3.2). Besides the
>   sheets, what Tyranitar could remember differs between the two.
> - **Tyranitar v1.8 plays like v1.7 here.** It only changes the team it uses as Team S on the ladder; this match has the same 15 teams as all others.
> - **Only Tyranitar remembers the set's earlier games**, and there is no sign that it gained from it: Salamence won 60.6% of first games and 58.8% of second
>   and third games (-1.8 points ± 4.0). Salamence doesn't read the natures on the sheet either.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (104,472 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence4/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Salamence 422-253 Tyranitar** in sets (62.5% ± 3.6). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 409-266 (60.6%) |
| 2 | 385-290 (57.0%) |
| 3 | 409-266 (60.6%) |

## Trouble

- Salamence, 23,186 decisions: none
- Tyranitar, 23,302 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 92-43 (68%) | 59-76 (44%) | +24 |
| 2 | Team A (run5 built-02) | 71-64 (53%) | 45-90 (33%) | +19 |
| 3 | Team B (run3 built-02) | 60-75 (44%) | 38-97 (28%) | +16 |
| 4 | Team A-Volcarona (run6 built-04) | 68-67 (50%) | 54-81 (40%) | +10 |
| 5 | Mega Floette Goodstuff | 88-47 (65%) | 70-65 (52%) | +13 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 78-57 (58%) | 55-80 (41%) | +17 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 97-38 (72%) | 88-47 (65%) | +7 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 79-56 (59%) | 39-96 (29%) | +30 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 96-39 (71%) | 56-79 (41%) | +30 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 83-52 (61%) | 45-90 (33%) | +28 |
| 11 | Mega Tyranitar Sand | 76-59 (56%) | 52-83 (39%) | +18 |
| 12 | Mega Floette Goodstuff (Kingambit) | 95-40 (70%) | 54-81 (40%) | +30 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 96-39 (71%) | 76-59 (56%) | +15 |
| 14 | The Martyrs | 46-89 (34%) | 29-106 (21%) | +13 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 78-57 (58%) | 62-73 (46%) | +12 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-4 | 7-2 | 8-1 | 7-2 | 6-3 | 5-4 | 4-5 | 5-4 | 4-5 | 7-2 | 7-2 | 7-2 | 3-6 | 9-0 | 8-1 |
| 2. Team A (run5 built-02) | 5-4 | 5-4 | 4-5 | 5-4 | 6-3 | 7-2 | 1-8 | 8-1 | 4-5 | 5-4 | 3-6 | 6-3 | 2-7 | 5-4 | 5-4 |
| 3. Team B (run3 built-02) | 5-4 | 5-4 | 7-2 | 6-3 | 3-6 | 2-7 | 0-9 | 4-5 | 5-4 | 5-4 | 3-6 | 5-4 | 3-6 | 2-7 | 5-4 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 5-4 | 6-3 | 3-6 | 4-5 | 2-7 | 4-5 | 3-6 | 7-2 | 5-4 | 4-5 | 7-2 | 2-7 | 8-1 | 3-6 |
| 5. Mega Floette Goodstuff | 7-2 | 9-0 | 5-4 | 6-3 | 4-5 | 5-4 | 8-1 | 5-4 | 5-4 | 8-1 | 2-7 | 3-6 | 7-2 | 8-1 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-1 | 7-2 | 8-1 | 8-1 | 3-6 | 5-4 | 1-8 | 6-3 | 5-4 | 5-4 | 6-3 | 4-5 | 5-4 | 4-5 | 3-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 2-7 | 6-3 | 7-2 | 6-3 | 5-4 | 9-0 | 7-2 | 9-0 | 6-3 | 6-3 | 6-3 | 7-2 | 6-3 | 9-0 | 6-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-2 | 5-4 | 8-1 | 6-3 | 3-6 | 6-3 | 1-8 | 6-3 | 5-4 | 8-1 | 4-5 | 5-4 | 6-3 | 7-2 | 2-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-1 | 8-1 | 4-5 | 7-2 | 5-4 | 7-2 | 3-6 | 7-2 | 7-2 | 8-1 | 7-2 | 8-1 | 5-4 | 9-0 | 3-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 5-4 | 7-2 | 6-3 | 2-7 | 7-2 | 1-8 | 8-1 | 7-2 | 5-4 | 9-0 | 4-5 | 2-7 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 7-2 | 5-4 | 7-2 | 2-7 | 6-3 | 2-7 | 2-7 | 8-1 | 2-7 | 4-5 | 7-2 | 6-3 | 4-5 | 8-1 | 6-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-6 | 7-2 | 7-2 | 4-5 | 8-1 | 6-3 | 5-4 | 6-3 | 5-4 | 8-1 | 6-3 | 9-0 | 6-3 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 8-1 | 6-3 | 8-1 | 5-4 | 8-1 | 4-5 | 9-0 | 7-2 | 6-3 | 7-2 | 6-3 | 6-3 | 6-3 | 6-3 |
| 14. The Martyrs | 1-8 | 2-7 | 6-3 | 2-7 | 2-7 | 4-5 | 5-4 | 5-4 | 3-6 | 3-6 | 4-5 | 0-9 | 0-9 | 4-5 | 5-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 6-3 | 7-2 | 5-4 | 3-6 | 5-4 | 1-8 | 7-2 | 7-2 | 7-2 | 8-1 | 4-5 | 2-7 | 9-0 | 4-5 |
