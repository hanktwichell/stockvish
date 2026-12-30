# Metagross v0.3 against Tyranitar v1.13, closed sheets

**Metagross 885-1365 Tyranitar** (39.3% ± 2.1 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 59-91 (39.3%)
- With Metagross as player 1: Metagross 441-684 (39.2%)
- With Tyranitar as player 1: Metagross 444-681 (39.5%)
- 9.1 turns a game

> Played December 30, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.13 is much stronger than Metagross v0.3 with closed sheets**: 1,365 games to 885, about 75 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 35.5% to 42.6%, so it should hold for other teams too.
> - With open sheets Metagross won 44.5% ± 2.1 (`../metagross13/`). The two matches differ in more than the sheets: with closed ones both remember
>   the whole match, and the engines use other settings.
> - Both sides remember the whole match, starting with nothing. Metagross won 41.0% of rounds 1 to 5 and 37.7% of rounds 6 to 10 (-3.3 points ± 4.0), so its new memory shows no gain on Tyranitar's over time.
> - Metagross v0.2, which has no memory, won 37.2% against Tyranitar v1.11 (`../metagross8/`), with AMX. Both engines and the conditions differ, so the two results don't measure what v0.3 gained.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves and previews go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (120,744 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross14/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 99-126 (44.0%) |
| 2 | 94-131 (41.8%) |
| 3 | 94-131 (41.8%) |
| 4 | 93-132 (41.3%) |
| 5 | 81-144 (36.0%) |
| 6 | 92-133 (40.9%) |
| 7 | 84-141 (37.3%) |
| 8 | 80-145 (35.6%) |
| 9 | 83-142 (36.9%) |
| 10 | 85-140 (37.8%) |

## Trouble

- Metagross, 27,102 decisions: none
- Tyranitar, 26,675 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 74-76 (49%) | 101-49 (67%) | -18 |
| 2 | Team A (run5 built-02) | 50-100 (33%) | 85-65 (57%) | -23 |
| 3 | Team B (run3 built-02) | 37-113 (25%) | 66-84 (44%) | -19 |
| 4 | Team A-Volcarona (run6 built-04) | 45-105 (30%) | 75-75 (50%) | -20 |
| 5 | Mega Floette Goodstuff | 75-75 (50%) | 94-56 (63%) | -13 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 55-95 (37%) | 88-62 (59%) | -22 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 67-83 (45%) | 123-27 (82%) | -37 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 57-93 (38%) | 87-63 (58%) | -20 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 62-88 (41%) | 101-49 (67%) | -26 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 70-80 (47%) | 90-60 (60%) | -13 |
| 11 | Mega Tyranitar Sand | 63-87 (42%) | 98-52 (65%) | -23 |
| 12 | Mega Floette Goodstuff (Kingambit) | 74-76 (49%) | 102-48 (68%) | -19 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 79-71 (53%) | 102-48 (68%) | -15 |
| 14 | The Martyrs | 28-122 (19%) | 64-86 (43%) | -24 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 49-101 (33%) | 89-61 (59%) | -27 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 2-8 | 7-3 | 8-2 | 7-3 | 3-7 | 2-8 | 3-7 | 4-6 | 0-10 | 6-4 | 5-5 | 7-3 | 5-5 | 5-5 | 10-0 |
| 2. Team A (run5 built-02) | 2-8 | 6-4 | 3-7 | 3-7 | 8-2 | 2-8 | 0-10 | 5-5 | 2-8 | 4-6 | 4-6 | 2-8 | 3-7 | 5-5 | 1-9 |
| 3. Team B (run3 built-02) | 3-7 | 4-6 | 6-4 | 4-6 | 4-6 | 0-10 | 1-9 | 2-8 | 1-9 | 2-8 | 1-9 | 3-7 | 3-7 | 1-9 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 5-5 | 2-8 | 3-7 | 4-6 | 2-8 | 2-8 | 3-7 | 3-7 | 6-4 | 1-9 | 5-5 | 1-9 | 5-5 | 0-10 |
| 5. Mega Floette Goodstuff | 2-8 | 3-7 | 9-1 | 8-2 | 5-5 | 8-2 | 1-9 | 4-6 | 4-6 | 5-5 | 5-5 | 2-8 | 3-7 | 10-0 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 5-5 | 6-4 | 8-2 | 1-9 | 2-8 | 2-8 | 5-5 | 7-3 | 2-8 | 2-8 | 2-8 | 0-10 | 5-5 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 6-4 | 5-5 | 3-7 | 5-5 | 7-3 | 3-7 | 5-5 | 3-7 | 8-2 | 3-7 | 3-7 | 5-5 | 4-6 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-7 | 5-5 | 6-4 | 4-6 | 2-8 | 8-2 | 1-9 | 5-5 | 2-8 | 4-6 | 1-9 | 6-4 | 3-7 | 4-6 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 3-7 | 6-4 | 5-5 | 2-8 | 2-8 | 5-5 | 4-6 | 2-8 | 5-5 | 4-6 | 4-6 | 5-5 | 3-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-7 | 5-5 | 6-4 | 6-4 | 1-9 | 8-2 | 0-10 | 7-3 | 3-7 | 4-6 | 7-3 | 2-8 | 2-8 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 7-3 | 5-5 | 4-6 | 5-5 | 3-7 | 3-7 | 4-6 | 2-8 | 5-5 | 2-8 | 5-5 | 5-5 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 3-7 | 8-2 | 5-5 | 4-6 | 3-7 | 4-6 | 5-5 | 3-7 | 7-3 | 3-7 | 3-7 | 7-3 | 10-0 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 2-8 | 7-3 | 4-6 | 3-7 | 9-1 | 4-6 | 7-3 | 4-6 | 7-3 | 6-4 | 5-5 | 4-6 | 5-5 | 9-1 |
| 14. The Martyrs | 2-8 | 1-9 | 3-7 | 2-8 | 2-8 | 2-8 | 0-10 | 1-9 | 5-5 | 0-10 | 2-8 | 1-9 | 0-10 | 4-6 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 5-5 | 5-5 | 7-3 | 5-5 | 2-8 | 1-9 | 2-8 | 4-6 | 1-9 | 2-8 | 1-9 | 3-7 | 8-2 | 3-7 |
