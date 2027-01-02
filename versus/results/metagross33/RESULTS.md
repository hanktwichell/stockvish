# Metagross v0.6 against Tyranitar v1.14, closed sheets

**Metagross 1008-1242 Tyranitar** (44.8% ± 2.2 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 63-87 (42.0%)
- With Metagross as player 1: Metagross 523-602 (46.5%)
- With Tyranitar as player 1: Metagross 485-640 (43.1%)
- 9.3 turns a game

> Played January 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 is stronger than Metagross v0.6 with closed sheets**: 1,242 games to 1,008, about 36 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 39.5% to 48.9%, so it should hold for other teams too.
> - **Metagross v0.6 did as well as v0.5.1**, which won 44.6% of the same pairings against the same Tyranitar with the same settings (`../metagross30/`): 44.8% for v0.6, 0.2 points more, ± 2.7.
> - **Over its three matches v0.6 gained 0.7 points on v0.5.1**, ± 1.7, which is within chance: 0.8 against Dragonite v1.17 (`../metagross31/`), 1.0 against Salamence v1.7 (`../metagross32/`) and 0.2 here.
>   **Since v0.4 the small steps add up to 5.7 points**, ± 1.6, against the same three opponents, most of it from v0.5's new network.
> - Both sides remember the whole match, starting with nothing. Metagross won 45.3% of rounds 1 to 5 and 44.3% of rounds 6 to 10 (-1.1 points ± 3.7): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves and previews go by the clock.
> - The machine restarted once, after 415 games. The match went on from the games already played, on the same kind of processor.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (122,124 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross33/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 119-106 (52.9%) |
| 2 | 102-123 (45.3%) |
| 3 | 84-141 (37.3%) |
| 4 | 104-121 (46.2%) |
| 5 | 101-124 (44.9%) |
| 6 | 89-136 (39.6%) |
| 7 | 115-110 (51.1%) |
| 8 | 93-132 (41.3%) |
| 9 | 104-121 (46.2%) |
| 10 | 97-128 (43.1%) |

## Trouble

- Metagross, 27,468 decisions: none
- Tyranitar, 27,153 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 77-73 (51%) | 83-67 (55%) | -4 |
| 2 | Team A (run5 built-02) | 61-89 (41%) | 75-75 (50%) | -9 |
| 3 | Team B (run3 built-02) | 50-100 (33%) | 62-88 (41%) | -8 |
| 4 | Team A-Volcarona (run6 built-04) | 69-81 (46%) | 64-86 (43%) | +3 |
| 5 | Mega Floette Goodstuff | 72-78 (48%) | 99-51 (66%) | -18 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 64-86 (43%) | 87-63 (58%) | -15 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 76-74 (51%) | 114-36 (76%) | -25 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 65-85 (43%) | 66-84 (44%) | -1 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 87-63 (58%) | 93-57 (62%) | -4 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 61-89 (41%) | 87-63 (58%) | -17 |
| 11 | Mega Tyranitar Sand | 68-82 (45%) | 94-56 (63%) | -17 |
| 12 | Mega Floette Goodstuff (Kingambit) | 70-80 (47%) | 99-51 (66%) | -19 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 75-75 (50%) | 100-50 (67%) | -17 |
| 14 | The Martyrs | 49-101 (33%) | 42-108 (28%) | +5 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 64-86 (43%) | 77-73 (51%) | -9 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 4-6 | 3-7 | 7-3 | 5-5 | 3-7 | 6-4 | 5-5 | 4-6 | 5-5 | 6-4 | 5-5 | 6-4 | 8-2 | 5-5 |
| 2. Team A (run5 built-02) | 4-6 | 4-6 | 6-4 | 4-6 | 5-5 | 1-9 | 4-6 | 8-2 | 2-8 | 3-7 | 1-9 | 7-3 | 2-8 | 9-1 | 1-9 |
| 3. Team B (run3 built-02) | 4-6 | 9-1 | 2-8 | 7-3 | 2-8 | 1-9 | 0-10 | 3-7 | 6-4 | 4-6 | 2-8 | 1-9 | 2-8 | 3-7 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 7-3 | 5-5 | 4-6 | 3-7 | 4-6 | 5-5 | 5-5 | 5-5 | 4-6 | 6-4 | 3-7 | 3-7 | 7-3 | 3-7 |
| 5. Mega Floette Goodstuff | 8-2 | 3-7 | 6-4 | 6-4 | 5-5 | 6-4 | 4-6 | 3-7 | 3-7 | 5-5 | 2-8 | 4-6 | 3-7 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 8-2 | 9-1 | 4-6 | 2-8 | 4-6 | 2-8 | 5-5 | 9-1 | 0-10 | 3-7 | 2-8 | 1-9 | 7-3 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 5-5 | 7-3 | 4-6 | 3-7 | 4-6 | 2-8 | 8-2 | 3-7 | 9-1 | 1-9 | 5-5 | 2-8 | 9-1 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 1-9 | 3-7 | 8-2 | 3-7 | 5-5 | 1-9 | 6-4 | 5-5 | 3-7 | 5-5 | 6-4 | 5-5 | 7-3 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 4-6 | 7-3 | 6-4 | 7-3 | 2-8 | 2-8 | 8-2 | 2-8 | 4-6 | 5-5 | 7-3 | 8-2 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-7 | 5-5 | 5-5 | 2-8 | 1-9 | 7-3 | 1-9 | 7-3 | 3-7 | 5-5 | 5-5 | 2-8 | 0-10 | 8-2 | 7-3 |
| 11. Mega Tyranitar Sand | 2-8 | 6-4 | 9-1 | 6-4 | 6-4 | 5-5 | 1-9 | 6-4 | 4-6 | 5-5 | 4-6 | 2-8 | 3-7 | 4-6 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 2-8 | 6-4 | 9-1 | 2-8 | 5-5 | 2-8 | 6-4 | 3-7 | 7-3 | 3-7 | 2-8 | 5-5 | 8-2 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 6-4 | 7-3 | 6-4 | 4-6 | 8-2 | 1-9 | 7-3 | 3-7 | 5-5 | 3-7 | 2-8 | 6-4 | 8-2 | 7-3 |
| 14. The Martyrs | 1-9 | 5-5 | 6-4 | 5-5 | 1-9 | 4-6 | 4-6 | 2-8 | 3-7 | 2-8 | 6-4 | 0-10 | 3-7 | 5-5 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 6-4 | 7-3 | 8-2 | 2-8 | 4-6 | 1-9 | 5-5 | 2-8 | 2-8 | 4-6 | 3-7 | 1-9 | 8-2 | 7-3 |
