# Metagross v0.5 against Tyranitar v1.14, closed sheets

**Metagross 985-1265 Tyranitar** (43.8% ± 2.3 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 75-75 (50.0%)
- With Metagross as player 1: Metagross 475-650 (42.2%)
- With Tyranitar as player 1: Metagross 510-615 (45.3%)
- 9.3 turns a game

> Played January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 is stronger than Metagross v0.5 with closed sheets**: 1,265 games to 985, about 43 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 39.6% to 48.8%, so it should hold for other teams too.
> - **Metagross v0.5 did better than v0.4**, which won 40.4% of the same pairings against the same Tyranitar with the same settings (`../metagross19/`): 43.8% for v0.5, 3.4 points more, ± 2.7.
>   With other teams it could be anything from 2.0 points worse to 9.6 better.
> - **Over its three matches v0.5 gained 3.9 points on v0.4**, ± 1.6: 5.8 against Dragonite v1.17 (`../metagross25/`), 2.4 against Salamence v1.7 (`../metagross26/`) and 3.4 here. It still loses to all three.
> - Both sides remember the whole match, starting with nothing. Metagross won 43.6% of rounds 1 to 5 and 44.0% of rounds 6 to 10 (+0.4 points ± 3.5): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. With it v0.5's network gains less on the old one (51.0% in its own tests, 52.5% without), so the gain on the ladder may be smaller.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (122,028 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross27/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 99-126 (44.0%) |
| 2 | 103-122 (45.8%) |
| 3 | 81-144 (36.0%) |
| 4 | 113-112 (50.2%) |
| 5 | 94-131 (41.8%) |
| 6 | 96-129 (42.7%) |
| 7 | 93-132 (41.3%) |
| 8 | 101-124 (44.9%) |
| 9 | 108-117 (48.0%) |
| 10 | 97-128 (43.1%) |

## Trouble

- Metagross, 27,353 decisions: none
- Tyranitar, 27,077 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 81-69 (54%) | 74-76 (49%) | +5 |
| 2 | Team A (run5 built-02) | 68-82 (45%) | 73-77 (49%) | -3 |
| 3 | Team B (run3 built-02) | 60-90 (40%) | 67-83 (45%) | -5 |
| 4 | Team A-Volcarona (run6 built-04) | 55-95 (37%) | 69-81 (46%) | -9 |
| 5 | Mega Floette Goodstuff | 65-85 (43%) | 96-54 (64%) | -21 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 60-90 (40%) | 97-53 (65%) | -25 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 69-81 (46%) | 113-37 (75%) | -29 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 62-88 (41%) | 82-68 (55%) | -13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 80-70 (53%) | 95-55 (63%) | -10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 75-75 (50%) | 86-64 (57%) | -7 |
| 11 | Mega Tyranitar Sand | 66-84 (44%) | 88-62 (59%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 77-73 (51%) | 94-56 (63%) | -11 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 71-79 (47%) | 94-56 (63%) | -15 |
| 14 | The Martyrs | 30-120 (20%) | 50-100 (33%) | -13 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 66-84 (44%) | 87-63 (58%) | -14 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 7-3 | 5-5 | 6-4 | 8-2 | 2-8 | 3-7 | 5-5 | 3-7 | 5-5 | 5-5 | 9-1 | 5-5 | 7-3 | 6-4 |
| 2. Team A (run5 built-02) | 7-3 | 6-4 | 6-4 | 7-3 | 5-5 | 5-5 | 2-8 | 2-8 | 5-5 | 4-6 | 2-8 | 4-6 | 5-5 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 7-3 | 4-6 | 7-3 | 7-3 | 2-8 | 2-8 | 0-10 | 6-4 | 7-3 | 4-6 | 1-9 | 4-6 | 5-5 | 3-7 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 7-3 | 7-3 | 3-7 | 4-6 | 1-9 | 3-7 | 3-7 | 2-8 | 3-7 | 5-5 | 4-6 | 1-9 | 7-3 | 1-9 |
| 5. Mega Floette Goodstuff | 4-6 | 3-7 | 8-2 | 4-6 | 1-9 | 6-4 | 1-9 | 3-7 | 3-7 | 8-2 | 2-8 | 1-9 | 7-3 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 5-5 | 4-6 | 8-2 | 4-6 | 3-7 | 3-7 | 5-5 | 7-3 | 2-8 | 2-8 | 1-9 | 3-7 | 3-7 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 4-6 | 6-4 | 3-7 | 3-7 | 2-8 | 6-4 | 8-2 | 2-8 | 6-4 | 2-8 | 3-7 | 3-7 | 7-3 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 7-3 | 3-7 | 6-4 | 3-7 | 3-7 | 0-10 | 7-3 | 4-6 | 6-4 | 5-5 | 7-3 | 1-9 | 3-7 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 8-2 | 4-6 | 6-4 | 4-6 | 5-5 | 3-7 | 5-5 | 6-4 | 3-7 | 6-4 | 6-4 | 6-4 | 7-3 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-8 | 6-4 | 5-5 | 5-5 | 4-6 | 6-4 | 1-9 | 5-5 | 4-6 | 7-3 | 8-2 | 2-8 | 3-7 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 5-5 | 6-4 | 7-3 | 4-6 | 4-6 | 3-7 | 4-6 | 6-4 | 5-5 | 1-9 | 6-4 | 2-8 | 3-7 | 6-4 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 1-9 | 7-3 | 7-3 | 6-4 | 4-6 | 1-9 | 5-5 | 1-9 | 7-3 | 6-4 | 3-7 | 7-3 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 4-6 | 7-3 | 4-6 | 2-8 | 5-5 | 2-8 | 6-4 | 3-7 | 5-5 | 4-6 | 5-5 | 3-7 | 9-1 | 7-3 |
| 14. The Martyrs | 1-9 | 2-8 | 3-7 | 4-6 | 0-10 | 3-7 | 4-6 | 0-10 | 0-10 | 0-10 | 4-6 | 0-10 | 4-6 | 4-6 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 7-3 | 4-6 | 7-3 | 4-6 | 3-7 | 4-6 | 2-8 | 3-7 | 3-7 | 4-6 | 5-5 | 0-10 | 9-1 | 8-2 |
