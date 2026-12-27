# Dragonite v1.8 against Salamence v1.2, closed sheets

**Dragonite 896-1354 Salamence** (39.8% ± 2.3 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 64-86 (42.7%)
- With Dragonite as player 1: Dragonite 455-670 (40.4%)
- With Salamence as player 1: Dragonite 441-684 (39.2%)
- 8.2 turns a game

> Played December 25 and 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is clearly stronger with closed sheets**: about 72 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 34.8% to 45.1%, so it should hold for other teams too.
> - **It did 12.3 points better (± 3.2) than v1.1**, which won 47.9% of the same pairings against the same Dragonite (`../salamence9/`). Against Tyranitar v1.9 it
>   gained 9.6 points (`../salamence14/`).
> - **Most of the gain is there from the start**: Salamence won 60.9% of round 1, where v1.1 won 50.7%. Its memory fills during the first round, but it also guesses
>   hidden sets better, learns more from its search at team preview and estimates damage better.
> - Both sides remember the whole match. Dragonite won 38.8% of rounds 1 to 5 and 40.8% of rounds 6 to 10 (+2.0 points ± 4.3): neither memory clearly gains more over time.
> - With open sheets Salamence won 59.1% ± 2.0 (`../salamence11/`), about the same as here. Closed sheets used to cost it 8 points.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (111,792 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence13/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 88-137 (39.1%) |
| 2 | 81-144 (36.0%) |
| 3 | 95-130 (42.2%) |
| 4 | 90-135 (40.0%) |
| 5 | 83-142 (36.9%) |
| 6 | 97-128 (43.1%) |
| 7 | 96-129 (42.7%) |
| 8 | 87-138 (38.7%) |
| 9 | 93-132 (41.3%) |
| 10 | 86-139 (38.2%) |

## Trouble

- Dragonite, 24,845 decisions: none
- Salamence, 24,620 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 67-83 (45%) | 88-62 (59%) | -14 |
| 2 | Team A (run5 built-02) | 51-99 (34%) | 93-57 (62%) | -28 |
| 3 | Team B (run3 built-02) | 45-105 (30%) | 75-75 (50%) | -20 |
| 4 | Team A-Volcarona (run6 built-04) | 59-91 (39%) | 78-72 (52%) | -13 |
| 5 | Mega Floette Goodstuff | 64-86 (43%) | 101-49 (67%) | -25 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 41-109 (27%) | 91-59 (61%) | -33 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 81-69 (54%) | 104-46 (69%) | -15 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 52-98 (35%) | 91-59 (61%) | -26 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 62-88 (41%) | 111-39 (74%) | -33 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 89-61 (59%) | -9 |
| 11 | Mega Tyranitar Sand | 76-74 (51%) | 94-56 (63%) | -12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 57-93 (38%) | 95-55 (63%) | -25 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 82-68 (55%) | 100-50 (67%) | -12 |
| 14 | The Martyrs | 48-102 (32%) | 54-96 (36%) | -4 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 35-115 (23%) | 90-60 (60%) | -37 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 2-8 | 5-5 | 4-6 | 8-2 | 3-7 | 5-5 | 1-9 | 0-10 | 4-6 | 6-4 | 6-4 | 4-6 | 8-2 | 5-5 |
| 2. Team A (run5 built-02) | 5-5 | 6-4 | 1-9 | 3-7 | 3-7 | 3-7 | 4-6 | 1-9 | 4-6 | 3-7 | 4-6 | 4-6 | 2-8 | 7-3 | 1-9 |
| 3. Team B (run3 built-02) | 2-8 | 4-6 | 5-5 | 5-5 | 2-8 | 1-9 | 1-9 | 4-6 | 5-5 | 2-8 | 2-8 | 0-10 | 2-8 | 9-1 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 5-5 | 6-4 | 6-4 | 2-8 | 3-7 | 4-6 | 2-8 | 3-7 | 6-4 | 2-8 | 3-7 | 6-4 | 5-5 | 4-6 |
| 5. Mega Floette Goodstuff | 3-7 | 5-5 | 8-2 | 4-6 | 2-8 | 6-4 | 4-6 | 4-6 | 0-10 | 5-5 | 2-8 | 3-7 | 3-7 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 2-8 | 4-6 | 5-5 | 2-8 | 2-8 | 2-8 | 4-6 | 1-9 | 4-6 | 2-8 | 2-8 | 1-9 | 1-9 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 4-6 | 8-2 | 7-3 | 5-5 | 3-7 | 6-4 | 7-3 | 4-6 | 8-2 | 3-7 | 8-2 | 4-6 | 5-5 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 1-9 | 4-6 | 3-7 | 4-6 | 5-5 | 0-10 | 5-5 | 2-8 | 4-6 | 6-4 | 3-7 | 3-7 | 4-6 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 2-8 | 3-7 | 4-6 | 3-7 | 2-8 | 1-9 | 6-4 | 3-7 | 3-7 | 6-4 | 5-5 | 5-5 | 5-5 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-7 | 6-4 | 6-4 | 4-6 | 2-8 | 8-2 | 4-6 | 6-4 | 5-5 | 4-6 | 5-5 | 3-7 | 4-6 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 4-6 | 5-5 | 8-2 | 8-2 | 3-7 | 5-5 | 4-6 | 3-7 | 4-6 | 4-6 | 4-6 | 9-1 | 5-5 | 7-3 | 3-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 1-9 | 2-8 | 6-4 | 3-7 | 4-6 | 3-7 | 5-5 | 3-7 | 3-7 | 7-3 | 2-8 | 4-6 | 1-9 | 9-1 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 8-2 | 6-4 | 3-7 | 7-3 | 4-6 | 8-2 | 5-5 | 5-5 | 3-7 | 6-4 | 5-5 | 3-7 | 5-5 | 8-2 | 6-4 |
| 14. The Martyrs | 4-6 | 4-6 | 7-3 | 5-5 | 2-8 | 4-6 | 0-10 | 5-5 | 1-9 | 1-9 | 4-6 | 0-10 | 3-7 | 4-6 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 3-7 | 1-9 | 4-6 | 3-7 | 3-7 | 1-9 | 3-7 | 1-9 | 0-10 | 3-7 | 2-8 | 2-8 | 4-6 | 2-8 |
