# Dragonite v1.9 against Salamence v1.2, closed sheets

**Dragonite 988-1262 Salamence** (43.9% ± 2.3 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 78-72 (52.0%)
- With Dragonite as player 1: Dragonite 508-617 (45.2%)
- With Salamence as player 1: Dragonite 480-645 (42.7%)
- 8.3 turns a game

> Played December 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is stronger with closed sheets**: about 43 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 39.3% to 49.4%, so it should hold for other teams too.
> - **Dragonite v1.9 did 4.1 points better (± 2.8) than v1.8**, which won 39.8% of the same pairings against the same Salamence (`../salamence13/`). With other
>   teams it could be anything from -0.2 to +9.0. With open sheets it gained 2.6 points (± 2.5; `../salamence15/`). Against Tyranitar it gained about nothing
>   (`../tyranitar12/`, `../tyranitar11/`), and its own test against v1.8 was level, so the gain may be against Salamence only.
> - Both sides remember the whole match. Dragonite won 45.0% of rounds 1 to 5 and 42.8% of rounds 6 to 10 (-2.1 points ± 3.4): neither memory clearly gains more over time.
> - With open sheets Salamence won 56.5% ± 2.1, about the same as here.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (112,668 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence17/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 104-121 (46.2%) |
| 2 | 101-124 (44.9%) |
| 3 | 105-120 (46.7%) |
| 4 | 88-137 (39.1%) |
| 5 | 108-117 (48.0%) |
| 6 | 101-124 (44.9%) |
| 7 | 93-132 (41.3%) |
| 8 | 107-118 (47.6%) |
| 9 | 98-127 (43.6%) |
| 10 | 83-142 (36.9%) |

## Trouble

- Dragonite, 25,012 decisions: none
- Salamence, 24,914 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 65-85 (43%) | 92-58 (61%) | -18 |
| 2 | Team A (run5 built-02) | 53-97 (35%) | 80-70 (53%) | -18 |
| 3 | Team B (run3 built-02) | 43-107 (29%) | 64-86 (43%) | -14 |
| 4 | Team A-Volcarona (run6 built-04) | 58-92 (39%) | 73-77 (49%) | -10 |
| 5 | Mega Floette Goodstuff | 80-70 (53%) | 90-60 (60%) | -7 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 55-95 (37%) | 88-62 (59%) | -22 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 95-55 (63%) | 84-66 (56%) | +7 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 56-94 (37%) | 84-66 (56%) | -19 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 75-75 (50%) | 101-49 (67%) | -17 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 81-69 (54%) | -3 |
| 11 | Mega Tyranitar Sand | 77-73 (51%) | 87-63 (58%) | -7 |
| 12 | Mega Floette Goodstuff (Kingambit) | 83-67 (55%) | 102-48 (68%) | -13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 93-57 (62%) | 93-57 (62%) | +0 |
| 14 | The Martyrs | 44-106 (29%) | 58-92 (39%) | -9 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 35-115 (23%) | 85-65 (57%) | -33 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 1-9 | 7-3 | 5-5 | 5-5 | 2-8 | 4-6 | 2-8 | 2-8 | 3-7 | 6-4 | 7-3 | 5-5 | 8-2 | 4-6 |
| 2. Team A (run5 built-02) | 2-8 | 7-3 | 3-7 | 4-6 | 3-7 | 4-6 | 4-6 | 4-6 | 1-9 | 2-8 | 3-7 | 5-5 | 2-8 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 2-8 | 5-5 | 4-6 | 5-5 | 2-8 | 0-10 | 1-9 | 5-5 | 4-6 | 3-7 | 1-9 | 2-8 | 4-6 | 3-7 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 5-5 | 4-6 | 4-6 | 2-8 | 2-8 | 5-5 | 2-8 | 2-8 | 7-3 | 4-6 | 2-8 | 5-5 | 7-3 | 1-9 |
| 5. Mega Floette Goodstuff | 3-7 | 5-5 | 5-5 | 6-4 | 7-3 | 6-4 | 4-6 | 5-5 | 4-6 | 6-4 | 4-6 | 5-5 | 6-4 | 10-0 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 4-6 | 7-3 | 7-3 | 3-7 | 5-5 | 4-6 | 3-7 | 1-9 | 3-7 | 2-8 | 2-8 | 2-8 | 3-7 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 7-3 | 10-0 | 8-2 | 6-4 | 3-7 | 5-5 | 9-1 | 7-3 | 7-3 | 7-3 | 2-8 | 2-8 | 7-3 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 0-10 | 6-4 | 5-5 | 5-5 | 5-5 | 4-6 | 4-6 | 4-6 | 4-6 | 2-8 | 2-8 | 2-8 | 6-4 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 6-4 | 4-6 | 7-3 | 3-7 | 6-4 | 6-4 | 6-4 | 5-5 | 4-6 | 4-6 | 5-5 | 3-7 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 5-5 | 9-1 | 3-7 | 2-8 | 5-5 | 5-5 | 6-4 | 4-6 | 6-4 | 6-4 | 0-10 | 2-8 | 9-1 | 8-2 |
| 11. Mega Tyranitar Sand | 4-6 | 4-6 | 3-7 | 7-3 | 4-6 | 9-1 | 8-2 | 4-6 | 4-6 | 4-6 | 5-5 | 5-5 | 6-4 | 4-6 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 5-5 | 5-5 | 4-6 | 6-4 | 7-3 | 3-7 | 3-7 | 4-6 | 8-2 | 6-4 | 6-4 | 6-4 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 9-1 | 7-3 | 7-3 | 6-4 | 5-5 | 9-1 | 5-5 | 2-8 | 8-2 | 5-5 | 6-4 | 7-3 | 7-3 | 7-3 |
| 14. The Martyrs | 1-9 | 4-6 | 8-2 | 1-9 | 0-10 | 3-7 | 2-8 | 8-2 | 4-6 | 2-8 | 3-7 | 0-10 | 2-8 | 5-5 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 5-5 | 2-8 | 7-3 | 2-8 | 3-7 | 2-8 | 0-10 | 0-10 | 1-9 | 5-5 | 0-10 | 1-9 | 4-6 | 3-7 |
