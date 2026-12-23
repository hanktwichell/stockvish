# Dragonite v1.4 against Tyranitar v0.1

**Dragonite 1507-743 Tyranitar** (67.0% ± 1.9 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 108-42 (72.0%)
- With Dragonite as player 1: Dragonite 774-351 (68.8%)
- With Tyranitar as player 1: Dragonite 733-392 (65.2%)
- 7.7 turns a game; Tyranitar actions the referee couldn't take as given: 0 of 34640

Played December 22, 2026: Dragonite v1.4 (`d26eae8d`) with its ladder settings, about 2 s a move, against Tyranitar `3b5b5abc`
with the setting its session measured as its best (`width=12:200:0`, 5,000 preview games), about 0.01 s a move. Same teams and
spreads on both sides, full information, player 1 alternating, no memory of earlier games. `run.sh` repeats it.

How to read it:

- It compares how the two engines *play*. Tyranitar is built to tune spreads and its pilot looks one turn ahead, so this says nothing
  about its spreads.
- The referee is the simulator Dragonite searches with, so any rule it has wrong favours Dragonite.
- Dragonite's ladder settings expect a human opponent, which probably costs it a little here.
- The total is solid. A team's share is good to about ±8 points, and a single pairing's ten games to about ±30.
- Watch any game at https://hanktwichell.github.io/stockvish/versus/.

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 107-43 (71%) | 57-93 (38%) | +33 |
| 2 | Team A (run5 built-02) | 101-49 (67%) | 50-100 (33%) | +34 |
| 3 | Team B (run3 built-02) | 97-53 (65%) | 41-109 (27%) | +37 |
| 4 | Team A-Volcarona (run6 built-04) | 104-46 (69%) | 47-103 (31%) | +38 |
| 5 | Mega Floette Goodstuff | 111-39 (74%) | 52-98 (35%) | +39 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 90-60 (60%) | 36-114 (24%) | +36 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 102-48 (68%) | 43-107 (29%) | +39 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 102-48 (68%) | 68-82 (45%) | +23 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 105-45 (70%) | 58-92 (39%) | +31 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 106-44 (71%) | 57-93 (38%) | +33 |
| 11 | Mega Tyranitar Sand | 102-48 (68%) | 52-98 (35%) | +33 |
| 12 | Mega Floette Goodstuff (Kingambit) | 107-43 (71%) | 60-90 (40%) | +31 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 104-46 (69%) | 61-89 (41%) | +29 |
| 14 | The Martyrs | 79-71 (53%) | 26-124 (17%) | +35 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 90-60 (60%) | 35-115 (23%) | +37 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 9-1 | 8-2 | 9-1 | 6-4 | 9-1 | 5-5 | 9-1 | 3-7 | 4-6 | 7-3 | 10-0 | 7-3 | 5-5 | 8-2 | 8-2 |
| 2. Team A (run5 built-02) | 4-6 | 8-2 | 6-4 | 8-2 | 8-2 | 8-2 | 7-3 | 7-3 | 8-2 | 3-7 | 6-4 | 7-3 | 7-3 | 9-1 | 5-5 |
| 3. Team B (run3 built-02) | 6-4 | 6-4 | 7-3 | 6-4 | 5-5 | 6-4 | 9-1 | 5-5 | 8-2 | 7-3 | 5-5 | 8-2 | 8-2 | 7-3 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 9-1 | 8-2 | 7-3 | 7-3 | 8-2 | 5-5 | 8-2 | 8-2 | 9-1 | 7-3 | 6-4 | 7-3 | 3-7 | 9-1 | 3-7 |
| 5. Mega Floette Goodstuff | 7-3 | 6-4 | 7-3 | 6-4 | 6-4 | 9-1 | 8-2 | 4-6 | 6-4 | 8-2 | 7-3 | 8-2 | 9-1 | 10-0 | 10-0 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 7-3 | 9-1 | 9-1 | 6-4 | 7-3 | 5-5 | 5-5 | 6-4 | 4-6 | 5-5 | 5-5 | 1-9 | 7-3 | 8-2 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 3-7 | 8-2 | 4-6 | 9-1 | 8-2 | 7-3 | 5-5 | 5-5 | 5-5 | 9-1 | 7-3 | 8-2 | 9-1 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-2 | 6-4 | 7-3 | 8-2 | 8-2 | 9-1 | 7-3 | 5-5 | 9-1 | 5-5 | 4-6 | 5-5 | 5-5 | 9-1 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 | 9-1 | 6-4 | 8-2 | 9-1 | 6-4 | 8-2 | 8-2 | 5-5 | 9-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 7-3 | 5-5 | 6-4 | 5-5 | 8-2 | 7-3 | 6-4 | 8-2 | 9-1 | 8-2 | 6-4 | 7-3 | 9-1 | 10-0 |
| 11. Mega Tyranitar Sand | 6-4 | 6-4 | 9-1 | 8-2 | 5-5 | 9-1 | 7-3 | 6-4 | 5-5 | 5-5 | 7-3 | 6-4 | 5-5 | 9-1 | 9-1 |
| 12. Mega Floette Goodstuff (Kingambit) | 7-3 | 8-2 | 10-0 | 9-1 | 6-4 | 7-3 | 6-4 | 5-5 | 3-7 | 7-3 | 3-7 | 8-2 | 9-1 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-4 | 7-3 | 6-4 | 7-3 | 8-2 | 10-0 | 7-3 | 7-3 | 6-4 | 8-2 | 7-3 | 4-6 | 3-7 | 9-1 | 9-1 |
| 14. The Martyrs | 3-7 | 5-5 | 8-2 | 5-5 | 4-6 | 8-2 | 5-5 | 6-4 | 5-5 | 3-7 | 8-2 | 0-10 | 5-5 | 8-2 | 6-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 9-1 | 5-5 | 8-2 | 4-6 | 9-1 | 6-4 | 4-6 | 2-8 | 6-4 | 7-3 | 4-6 | 6-4 | 6-4 | 9-1 |
