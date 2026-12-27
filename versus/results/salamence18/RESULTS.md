# Salamence v1.2 against Tyranitar v1.10, closed sheets

**Salamence 1242-1008 Tyranitar** (55.2% ± 2.1 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 91-59 (60.7%)
- With Salamence as player 1: Salamence 621-504 (55.2%)
- With Tyranitar as player 1: Salamence 621-504 (55.2%)
- 8.7 turns a game

> Played December 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is stronger with closed sheets**: about 36 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives it
>   anything from 50.8% to 59.8%, so it should hold for other teams too.
> - **Tyranitar v1.10 did 2.1 points better (± 2.8) than v1.9**, against which the same Salamence won 57.3% of the same pairings (`../salamence14/`). With open
>   sheets it did 2.5 points better (± 2.8; `../salamence16/`). Either alone is within chance; both point to a small gain at most.
> - Both sides remember the whole match. Salamence won 54.9% of rounds 1 to 5 and 55.5% of rounds 6 to 10 (+0.5 points ± 3.8): neither memory gains on the other over time.
> - With open sheets Salamence won 56.1% ± 2.3, about the same as here.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,628 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence18/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 127-98 (56.4%) |
| 2 | 124-101 (55.1%) |
| 3 | 127-98 (56.4%) |
| 4 | 119-106 (52.9%) |
| 5 | 121-104 (53.8%) |
| 6 | 122-103 (54.2%) |
| 7 | 120-105 (53.3%) |
| 8 | 142-83 (63.1%) |
| 9 | 126-99 (56.0%) |
| 10 | 114-111 (50.7%) |

## Trouble

- Salamence, 25,843 decisions: none
- Tyranitar, 25,830 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-59 (61%) | 94-56 (63%) | -2 |
| 2 | Team A (run5 built-02) | 83-67 (55%) | 57-93 (38%) | +17 |
| 3 | Team B (run3 built-02) | 63-87 (42%) | 52-98 (35%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 71-79 (47%) | 47-103 (31%) | +16 |
| 5 | Mega Floette Goodstuff | 87-63 (58%) | 74-76 (49%) | +9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 82-68 (55%) | 62-88 (41%) | +13 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 88-62 (59%) | 83-67 (55%) | +3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 49-101 (33%) | +23 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 93-57 (62%) | 75-75 (50%) | +12 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 87-63 (58%) | 75-75 (50%) | +8 |
| 11 | Mega Tyranitar Sand | 91-59 (61%) | 72-78 (48%) | +13 |
| 12 | Mega Floette Goodstuff (Kingambit) | 90-60 (60%) | 70-80 (47%) | +13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 96-54 (64%) | 73-77 (49%) | +15 |
| 14 | The Martyrs | 51-99 (34%) | 62-88 (41%) | -7 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 86-64 (57%) | 63-87 (42%) | +15 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 6-4 | 9-1 | 8-2 | 7-3 | 2-8 | 7-3 | 5-5 | 6-4 | 4-6 | 7-3 | 8-2 | 6-4 | 5-5 | 6-4 |
| 2. Team A (run5 built-02) | 6-4 | 6-4 | 4-6 | 6-4 | 5-5 | 3-7 | 3-7 | 10-0 | 7-3 | 6-4 | 8-2 | 5-5 | 5-5 | 5-5 | 4-6 |
| 3. Team B (run3 built-02) | 1-9 | 9-1 | 7-3 | 5-5 | 4-6 | 7-3 | 2-8 | 1-9 | 6-4 | 3-7 | 4-6 | 4-6 | 4-6 | 2-8 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 7-3 | 4-6 | 9-1 | 5-5 | 1-9 | 5-5 | 4-6 | 4-6 | 4-6 | 6-4 | 5-5 | 5-5 | 7-3 | 2-8 |
| 5. Mega Floette Goodstuff | 3-7 | 5-5 | 6-4 | 3-7 | 6-4 | 8-2 | 5-5 | 6-4 | 5-5 | 7-3 | 6-4 | 6-4 | 5-5 | 7-3 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 6-4 | 10-0 | 9-1 | 2-8 | 5-5 | 4-6 | 5-5 | 7-3 | 3-7 | 5-5 | 5-5 | 5-5 | 5-5 | 6-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 6-4 | 10-0 | 9-1 | 6-4 | 3-7 | 4-6 | 8-2 | 4-6 | 6-4 | 6-4 | 7-3 | 6-4 | 6-4 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 7-3 | 4-6 | 7-3 | 7-3 | 6-4 | 3-7 | 7-3 | 5-5 | 6-4 | 3-7 | 6-4 | 7-3 | 5-5 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 7-3 | 2-8 | 8-2 | 7-3 | 9-1 | 3-7 | 9-1 | 5-5 | 7-3 | 5-5 | 7-3 | 6-4 | 6-4 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 5-5 | 4-6 | 6-4 | 3-7 | 9-1 | 3-7 | 6-4 | 7-3 | 10-0 | 6-4 | 2-8 | 4-6 | 9-1 | 8-2 |
| 11. Mega Tyranitar Sand | 3-7 | 6-4 | 8-2 | 6-4 | 7-3 | 7-3 | 7-3 | 7-3 | 4-6 | 3-7 | 4-6 | 7-3 | 6-4 | 9-1 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 6-4 | 7-3 | 6-4 | 6-4 | 9-1 | 4-6 | 8-2 | 3-7 | 7-3 | 3-7 | 7-3 | 6-4 | 7-3 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 3-7 | 8-2 | 8-2 | 6-4 | 8-2 | 6-4 | 9-1 | 6-4 | 6-4 | 5-5 | 7-3 | 7-3 | 8-2 | 8-2 |
| 14. The Martyrs | 2-8 | 7-3 | 7-3 | 5-5 | 0-10 | 4-6 | 5-5 | 6-4 | 4-6 | 0-10 | 2-8 | 0-10 | 2-8 | 2-8 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 7-3 | 8-2 | 8-2 | 5-5 | 7-3 | 6-4 | 10-0 | 2-8 | 3-7 | 8-2 | 4-6 | 3-7 | 5-5 | 7-3 |
