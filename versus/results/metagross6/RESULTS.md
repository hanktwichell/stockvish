# Metagross v0.2 against Tyranitar v1.10, closed sheets

**Metagross 968-1282 Tyranitar** (43.0% ± 2.2 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 66-84 (44.0%)
- With Metagross as player 1: Metagross 469-656 (41.7%)
- With Tyranitar as player 1: Metagross 499-626 (44.4%)
- 7.9 turns a game

> Played December 26 and 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.10 is stronger than Metagross v0.2 with closed sheets**: about 49 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 36.8% to 49.0%, so it probably holds for other teams too, but the lead could be small.
> - **With open sheets it was the other way round**: Metagross won 54.3% ± 2.1 (`../metagross3/`). The two matches differ in more than the sheets: with closed ones Tyranitar also
>   remembers the whole match instead of one set, and the engines use other settings.
> - Tyranitar remembers the whole match and Metagross keeps no memory. Metagross won 42.5% of rounds 1 to 5 and 43.6% of rounds 6 to 10 (+1.1 points ± 3.9): Tyranitar's memory shows no gain over time.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (109,188 checks), and neither engine ever needed its fallback.
> - The machine restarted twice. No game was lost or played twice.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross6/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 93-132 (41.3%) |
| 2 | 102-123 (45.3%) |
| 3 | 95-130 (42.2%) |
| 4 | 101-124 (44.9%) |
| 5 | 87-138 (38.7%) |
| 6 | 103-122 (45.8%) |
| 7 | 98-127 (43.6%) |
| 8 | 95-130 (42.2%) |
| 9 | 96-129 (42.7%) |
| 10 | 98-127 (43.6%) |

## Trouble

- Metagross, 24,263 decisions: none
- Tyranitar, 23,940 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 77-73 (51%) | 91-59 (61%) | -9 |
| 2 | Team A (run5 built-02) | 59-91 (39%) | 87-63 (58%) | -19 |
| 3 | Team B (run3 built-02) | 55-95 (37%) | 85-65 (57%) | -20 |
| 4 | Team A-Volcarona (run6 built-04) | 59-91 (39%) | 104-46 (69%) | -30 |
| 5 | Mega Floette Goodstuff | 72-78 (48%) | 91-59 (61%) | -13 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 62-88 (41%) | 53-97 (35%) | +6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 68-82 (45%) | 120-30 (80%) | -35 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 53-97 (35%) | 66-84 (44%) | -9 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 75-75 (50%) | 83-67 (55%) | -5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 76-74 (51%) | +0 |
| 11 | Mega Tyranitar Sand | 65-85 (43%) | 89-61 (59%) | -16 |
| 12 | Mega Floette Goodstuff (Kingambit) | 71-79 (47%) | 99-51 (66%) | -19 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-73 (51%) | 99-51 (66%) | -15 |
| 14 | The Martyrs | 35-115 (23%) | 79-71 (53%) | -29 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 64-86 (43%) | 60-90 (40%) | +3 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 4-6 | 5-5 | 5-5 | 7-3 | 6-4 | 1-9 | 6-4 | 5-5 | 6-4 | 5-5 | 3-7 | 7-3 | 3-7 | 10-0 |
| 2. Team A (run5 built-02) | 3-7 | 5-5 | 5-5 | 3-7 | 5-5 | 6-4 | 1-9 | 7-3 | 3-7 | 2-8 | 2-8 | 4-6 | 4-6 | 5-5 | 4-6 |
| 3. Team B (run3 built-02) | 4-6 | 3-7 | 4-6 | 3-7 | 6-4 | 3-7 | 1-9 | 2-8 | 4-6 | 2-8 | 4-6 | 7-3 | 5-5 | 1-9 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 1-9 | 4-6 | 3-7 | 6-4 | 7-3 | 2-8 | 4-6 | 8-2 | 6-4 | 2-8 | 5-5 | 1-9 | 5-5 | 1-9 |
| 5. Mega Floette Goodstuff | 4-6 | 3-7 | 3-7 | 3-7 | 6-4 | 7-3 | 4-6 | 5-5 | 3-7 | 7-3 | 2-8 | 5-5 | 6-4 | 7-3 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 3-7 | 8-2 | 2-8 | 3-7 | 6-4 | 2-8 | 7-3 | 4-6 | 4-6 | 4-6 | 2-8 | 1-9 | 3-7 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 4-6 | 4-6 | 3-7 | 2-8 | 6-4 | 2-8 | 7-3 | 7-3 | 9-1 | 5-5 | 2-8 | 2-8 | 5-5 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 2-8 | 1-9 | 3-7 | 2-8 | 4-6 | 7-3 | 0-10 | 5-5 | 3-7 | 8-2 | 4-6 | 4-6 | 2-8 | 4-6 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 5-5 | 4-6 | 6-4 | 5-5 | 5-5 | 2-8 | 9-1 | 5-5 | 5-5 | 5-5 | 4-6 | 3-7 | 3-7 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 6-4 | 5-5 | 3-7 | 3-7 | 7-3 | 1-9 | 7-3 | 3-7 | 6-4 | 6-4 | 3-7 | 4-6 | 8-2 | 8-2 |
| 11. Mega Tyranitar Sand | 4-6 | 5-5 | 4-6 | 4-6 | 2-8 | 9-1 | 5-5 | 7-3 | 3-7 | 3-7 | 5-5 | 1-9 | 4-6 | 4-6 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 5-5 | 5-5 | 2-8 | 4-6 | 9-1 | 3-7 | 4-6 | 5-5 | 6-4 | 2-8 | 4-6 | 3-7 | 8-2 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 5-5 | 4-6 | 4-6 | 2-8 | 8-2 | 2-8 | 7-3 | 6-4 | 8-2 | 4-6 | 4-6 | 4-6 | 8-2 | 9-1 |
| 14. The Martyrs | 3-7 | 5-5 | 3-7 | 0-10 | 1-9 | 6-4 | 1-9 | 2-8 | 5-5 | 0-10 | 4-6 | 0-10 | 1-9 | 1-9 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 8-2 | 4-6 | 3-7 | 3-7 | 5-5 | 3-7 | 5-5 | 3-7 | 2-8 | 7-3 | 3-7 | 4-6 | 6-4 | 6-4 |
