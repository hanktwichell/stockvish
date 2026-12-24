# Dragonite v1.7 against Tyranitar v1.5

**Dragonite 1172-1078 Tyranitar** (52.1% ± 2.3 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 86-64 (57.3%)
- With Dragonite as player 1: Dragonite 578-547 (51.4%)
- With Tyranitar as player 1: Dragonite 594-531 (52.8%)
- 7.6 turns a game

> Played December 24, 2026, as on the ladder: Pokémon Showdown's simulator, neither side seeing the other's sets, spreads or picks. 2 s a
> move each; at team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - Dragonite v1.7 came out ahead by about 15 rating points, but **that can still be chance**: on these teams, level play is
>   barely inside the range (49.8% to 54.4%). Drawing the 15 teams afresh, as if from a larger pool, gives anything from 47.4% to 57.5%.
> - **Tyranitar v1.5 isn't shown to be better than v1.4**, which lost the same games 1,041-1,209 (`../tyranitar4/`): +1.6 points ± 2.9 pairing by
>   pairing (-3.6 to +6.6 with the teams drawn afresh).
> - Both remember earlier games, and each met every team 70 to 80 times, far more often than on the ladder. There is no sign that either gained on the
>   other from it: Dragonite won 52.4% of rounds 1 to 5 and 51.8% of rounds 6 to 10 (-0.5 points ± 3.7).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (105,004 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar6/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 106-119 (47.1%) |
| 2 | 119-106 (52.9%) |
| 3 | 121-104 (53.8%) |
| 4 | 121-104 (53.8%) |
| 5 | 122-103 (54.2%) |
| 6 | 113-112 (50.2%) |
| 7 | 116-109 (51.6%) |
| 8 | 123-102 (54.7%) |
| 9 | 113-112 (50.2%) |
| 10 | 118-107 (52.4%) |

## Trouble

- Dragonite, 23,201 decisions: none
- Tyranitar, 23,135 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-59 (61%) | 68-82 (45%) | +15 |
| 2 | Team A (run5 built-02) | 87-63 (58%) | 67-83 (45%) | +13 |
| 3 | Team B (run3 built-02) | 54-96 (36%) | 60-90 (40%) | -4 |
| 4 | Team A-Volcarona (run6 built-04) | 74-76 (49%) | 76-74 (51%) | -1 |
| 5 | Mega Floette Goodstuff | 75-75 (50%) | 78-72 (52%) | -2 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 72-78 (48%) | 65-85 (43%) | +5 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 105-45 (70%) | 86-64 (57%) | +13 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 73-77 (49%) | 67-83 (45%) | +4 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 88-62 (59%) | 70-80 (47%) | +12 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 91-59 (61%) | 64-86 (43%) | +18 |
| 11 | Mega Tyranitar Sand | 94-56 (63%) | 77-73 (51%) | +11 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-71 (53%) | 89-61 (59%) | -7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 88-62 (59%) | 80-70 (53%) | +5 |
| 14 | The Martyrs | 47-103 (31%) | 59-91 (39%) | -8 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 54-96 (36%) | 72-78 (48%) | -12 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 6-4 | 5-5 | 6-4 | 7-3 | 8-2 | 3-7 | 6-4 | 4-6 | 7-3 | 5-5 | 6-4 | 8-2 | 8-2 | 5-5 |
| 2. Team A (run5 built-02) | 7-3 | 7-3 | 5-5 | 9-1 | 4-6 | 5-5 | 1-9 | 4-6 | 9-1 | 8-2 | 7-3 | 8-2 | 4-6 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 5-5 | 4-6 | 5-5 | 3-7 | 0-10 | 5-5 | 3-7 | 3-7 | 2-8 | 3-7 | 4-6 | 3-7 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 5-5 | 5-5 | 6-4 | 5-5 | 3-7 | 7-3 | 6-4 | 7-3 | 3-7 | 6-4 | 3-7 | 5-5 | 4-6 | 5-5 |
| 5. Mega Floette Goodstuff | 3-7 | 7-3 | 6-4 | 6-4 | 6-4 | 5-5 | 7-3 | 5-5 | 1-9 | 8-2 | 3-7 | 3-7 | 4-6 | 7-3 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 6-4 | 8-2 | 4-6 | 1-9 | 4-6 | 4-6 | 6-4 | 10-0 | 6-4 | 3-7 | 4-6 | 4-6 | 6-4 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 8-2 | 8-2 | 5-5 | 8-2 | 8-2 | 6-4 | 10-0 | 8-2 | 9-1 | 6-4 | 5-5 | 6-4 | 5-5 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 9-1 | 2-8 | 6-4 | 3-7 | 6-4 | 7-3 | 4-6 | 3-7 | 3-7 | 3-7 | 3-7 | 3-7 | 5-5 | 7-3 | 9-1 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 3-7 | 3-7 | 5-5 | 5-5 | 6-4 | 7-3 | 8-2 | 6-4 | 8-2 | 7-3 | 7-3 | 5-5 | 3-7 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 6-4 | 8-2 | 7-3 | 4-6 | 6-4 | 0-10 | 6-4 | 8-2 | 8-2 | 8-2 | 3-7 | 4-6 | 9-1 | 8-2 |
| 11. Mega Tyranitar Sand | 5-5 | 5-5 | 9-1 | 4-6 | 7-3 | 6-4 | 6-4 | 7-3 | 7-3 | 4-6 | 8-2 | 5-5 | 6-4 | 7-3 | 8-2 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 5-5 | 4-6 | 2-8 | 3-7 | 6-4 | 5-5 | 2-8 | 3-7 | 10-0 | 6-4 | 5-5 | 7-3 | 8-2 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 8-2 | 6-4 | 7-3 | 5-5 | 8-2 | 6-4 | 9-1 | 5-5 | 6-4 | 3-7 | 4-6 | 5-5 | 6-4 | 6-4 |
| 14. The Martyrs | 4-6 | 4-6 | 7-3 | 2-8 | 2-8 | 4-6 | 8-2 | 2-8 | 3-7 | 1-9 | 1-9 | 0-10 | 1-9 | 6-4 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 4-6 | 5-5 | 4-6 | 4-6 | 6-4 | 0-10 | 4-6 | 3-7 | 2-8 | 5-5 | 2-8 | 2-8 | 6-4 | 4-6 |
