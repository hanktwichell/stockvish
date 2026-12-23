# Dragonite v1.3.2 against v1.3.1

**v1.3.2 1184-1066 v1.3.1** (52.6% ± 1.9 for v1.3.2, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: v1.3.2 72-78 (48.0%)
- With v1.3.2 as player 1: v1.3.2 598-527 (53.2%)
- With v1.3.1 as player 1: v1.3.2 586-539 (52.1%)
- 7.0 turns a game

> Played December 22-23, 2026, as on the ladder: Pokémon Showdown's simulator, closed team sheets, both remembering the opponents they
> had met. 2 s a move each; at team preview 8 s for v1.3.2 and 2.4 s for v1.3.1, their own settings. `run.sh` repeats it.
>
> How to read it:
>
> - v1.3.2 is a little stronger on these teams: about 18 rating points. Dragonite's own 400 games said the same (54.75%, 49.9 to 59.6).
> - It isn't shown for other teams. Drawing the 15 teams afresh, as if from a larger pool, gives anything from 48.6% to 55.6%.
> - Nothing says memory is where the gain comes from: v1.3.2 did no better once it had met every team. Both have a memory; v1.3.2
>   uses its own more. In these blocks an opponent never changes its habits on purpose, as people do.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP and positions match the simulator (99,132 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/v132/.

## As the memories fill

Each block of the match starts with both memories empty.

| Games of a block | v1.3.2 | Its games against a team it had met | v1.3.1's |
|---|---|---|---|
| 1-75 | 405-345 (54.0%) | 80% | 80% |
| 76-150 | 390-360 (52.0%) | 100% | 100% |
| 151-225 | 389-361 (51.9%) | 100% | 100% |

## Trouble

- v1.3.2, 21,837 decisions: none
- v1.3.1, 21,977 decisions: none

## Each team, by who played it

| # | Team | v1.3.2 with it | v1.3.1 with it | v1.3.2's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 94-56 (63%) | 86-64 (57%) | +5 |
| 2 | Team A (run5 built-02) | 84-66 (56%) | 83-67 (55%) | +1 |
| 3 | Team B (run3 built-02) | 67-83 (45%) | 55-95 (37%) | +8 |
| 4 | Team A-Volcarona (run6 built-04) | 84-66 (56%) | 64-86 (43%) | +13 |
| 5 | Mega Floette Goodstuff | 79-71 (53%) | 74-76 (49%) | +3 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 79-71 (53%) | 75-75 (50%) | +3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 93-57 (62%) | 93-57 (62%) | +0 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 72-78 (48%) | 56-94 (37%) | +11 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 71-79 (47%) | 79-71 (53%) | -5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 77-73 (51%) | 73-77 (49%) | +3 |
| 11 | Mega Tyranitar Sand | 85-65 (57%) | 80-70 (53%) | +3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 85-65 (57%) | 76-74 (51%) | +6 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 81-69 (54%) | 80-70 (53%) | +1 |
| 14 | The Martyrs | 69-81 (46%) | 40-110 (27%) | +19 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 64-86 (43%) | 52-98 (35%) | +8 |

## Every pairing

v1.3.2's wins and losses. Rows: the team v1.3.2 played. Columns: the team v1.3.1 played (numbers as above).

| v1.3.2's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 6-4 | 8-2 | 7-3 | 7-3 | 6-4 | 4-6 | 5-5 | 4-6 | 5-5 | 7-3 | 6-4 | 9-1 | 9-1 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 4-6 | 5-5 | 7-3 | 6-4 | 6-4 | 6-4 | 6-4 | 5-5 | 6-4 | 5-5 | 4-6 | 6-4 | 9-1 | 5-5 |
| 3. Team B (run3 built-02) | 4-6 | 3-7 | 6-4 | 6-4 | 4-6 | 3-7 | 2-8 | 8-2 | 7-3 | 4-6 | 3-7 | 6-4 | 5-5 | 1-9 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 5-5 | 7-3 | 7-3 | 5-5 | 2-8 | 2-8 | 7-3 | 5-5 | 5-5 | 7-3 | 7-3 | 8-2 | 6-4 | 7-3 |
| 5. Mega Floette Goodstuff | 6-4 | 4-6 | 4-6 | 7-3 | 6-4 | 4-6 | 4-6 | 6-4 | 4-6 | 5-5 | 3-7 | 6-4 | 4-6 | 8-2 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 4-6 | 10-0 | 7-3 | 3-7 | 3-7 | 5-5 | 4-6 | 5-5 | 6-4 | 5-5 | 4-6 | 4-6 | 8-2 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 4-6 | 10-0 | 9-1 | 7-3 | 5-5 | 3-7 | 8-2 | 7-3 | 9-1 | 3-7 | 4-6 | 3-7 | 8-2 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 6-4 | 1-9 | 7-3 | 7-3 | 3-7 | 5-5 | 4-6 | 6-4 | 2-8 | 5-5 | 2-8 | 6-4 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 4-6 | 8-2 | 4-6 | 4-6 | 3-7 | 4-6 | 5-5 | 1-9 | 6-4 | 2-8 | 9-1 | 2-8 | 8-2 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-8 | 4-6 | 4-6 | 5-5 | 5-5 | 6-4 | 1-9 | 7-3 | 4-6 | 6-4 | 8-2 | 4-6 | 2-8 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 7-3 | 3-7 | 8-2 | 6-4 | 6-4 | 8-2 | 5-5 | 2-8 | 6-4 | 5-5 | 9-1 | 7-3 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 3-7 | 1-9 | 6-4 | 3-7 | 7-3 | 7-3 | 8-2 | 4-6 | 7-3 | 8-2 | 5-5 | 7-3 | 9-1 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 6-4 | 4-6 | 7-3 | 4-6 | 6-4 | 6-4 | 8-2 | 4-6 | 4-6 | 3-7 | 4-6 | 6-4 | 7-3 | 9-1 |
| 14. The Martyrs | 6-4 | 4-6 | 9-1 | 3-7 | 3-7 | 5-5 | 3-7 | 8-2 | 6-4 | 3-7 | 5-5 | 3-7 | 1-9 | 5-5 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 7-3 | 6-4 | 7-3 | 4-6 | 6-4 | 1-9 | 1-9 | 6-4 | 3-7 | 3-7 | 2-8 | 2-8 | 9-1 | 5-5 |
