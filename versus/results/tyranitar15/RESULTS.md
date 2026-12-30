# Dragonite v1.9 against Tyranitar v1.11, closed sheets

**Dragonite 958-1292 Tyranitar** (42.6% ± 2.4 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 71-79 (47.3%)
- With Dragonite as player 1: Dragonite 460-665 (40.9%)
- With Tyranitar as player 1: Dragonite 498-627 (44.3%)
- 8.3 turns a game

> Played December 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.11 is clearly stronger than Dragonite v1.9 with closed sheets**: about 52 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 38.8% to 47.5%, so it should hold for other teams too.
> - **It did 5.7 points better (± 3.0) than v1.10**, which won 51.7% of the same pairings against the same Dragonite (`../tyranitar12/`). With other teams it could be anything from
>   -0.3 to +10.6. Part of it may come from the newer harness v1.11 plays through.
> - **Dragonite v1.9 plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 42.0% of rounds 1 to 5 and 43.2% of rounds 6 to 10 (+1.2 points ± 3.5): neither memory clearly gains more over time.
> - With open sheets Tyranitar won 57.8% ± 2.3 (`../tyranitar13/`), about the same.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (112,176 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar15/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 86-139 (38.2%) |
| 2 | 101-124 (44.9%) |
| 3 | 85-140 (37.8%) |
| 4 | 103-122 (45.8%) |
| 5 | 97-128 (43.1%) |
| 6 | 103-122 (45.8%) |
| 7 | 98-127 (43.6%) |
| 8 | 102-123 (45.3%) |
| 9 | 94-131 (41.8%) |
| 10 | 89-136 (39.6%) |

## Trouble

- Dragonite, 24,943 decisions: none
- Tyranitar, 24,755 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 85-65 (57%) | 101-49 (67%) | -11 |
| 2 | Team A (run5 built-02) | 76-74 (51%) | 78-72 (52%) | -1 |
| 3 | Team B (run3 built-02) | 48-102 (32%) | 69-81 (46%) | -14 |
| 4 | Team A-Volcarona (run6 built-04) | 57-93 (38%) | 85-65 (57%) | -19 |
| 5 | Mega Floette Goodstuff | 71-79 (47%) | 89-61 (59%) | -12 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 58-92 (39%) | 91-59 (61%) | -22 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 67-83 (45%) | 99-51 (66%) | -21 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 64-86 (43%) | 78-72 (52%) | -9 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 67-83 (45%) | 93-57 (62%) | -17 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 68-82 (45%) | 99-51 (66%) | -21 |
| 11 | Mega Tyranitar Sand | 70-80 (47%) | 95-55 (63%) | -17 |
| 12 | Mega Floette Goodstuff (Kingambit) | 75-75 (50%) | 87-63 (58%) | -8 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 68-82 (45%) | 95-55 (63%) | -18 |
| 14 | The Martyrs | 34-116 (23%) | 42-108 (28%) | -5 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 50-100 (33%) | 91-59 (61%) | -27 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 6-4 | 8-2 | 5-5 | 5-5 | 2-8 | 4-6 | 4-6 | 5-5 | 4-6 | 6-4 | 8-2 | 5-5 | 9-1 | 9-1 |
| 2. Team A (run5 built-02) | 1-9 | 7-3 | 8-2 | 5-5 | 8-2 | 3-7 | 9-1 | 2-8 | 5-5 | 4-6 | 3-7 | 7-3 | 5-5 | 7-3 | 2-8 |
| 3. Team B (run3 built-02) | 2-8 | 5-5 | 4-6 | 3-7 | 3-7 | 3-7 | 2-8 | 6-4 | 7-3 | 2-8 | 1-9 | 2-8 | 3-7 | 2-8 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 8-2 | 5-5 | 4-6 | 3-7 | 1-9 | 2-8 | 2-8 | 4-6 | 2-8 | 6-4 | 5-5 | 1-9 | 10-0 | 1-9 |
| 5. Mega Floette Goodstuff | 1-9 | 6-4 | 7-3 | 7-3 | 7-3 | 3-7 | 2-8 | 5-5 | 6-4 | 6-4 | 2-8 | 5-5 | 4-6 | 7-3 | 3-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 2-8 | 6-4 | 4-6 | 3-7 | 6-4 | 2-8 | 4-6 | 5-5 | 3-7 | 3-7 | 1-9 | 2-8 | 6-4 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 2-8 | 5-5 | 7-3 | 4-6 | 3-7 | 7-3 | 2-8 | 6-4 | 1-9 | 6-4 | 5-5 | 2-8 | 7-3 | 7-3 | 3-7 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 2-8 | 7-3 | 2-8 | 4-6 | 2-8 | 4-6 | 6-4 | 3-7 | 2-8 | 3-7 | 7-3 | 5-5 | 8-2 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 5-5 | 2-8 | 5-5 | 7-3 | 4-6 | 5-5 | 4-6 | 7-3 | 2-8 | 3-7 | 6-4 | 4-6 | 2-8 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 4-6 | 5-5 | 2-8 | 3-7 | 5-5 | 3-7 | 6-4 | 3-7 | 3-7 | 9-1 | 1-9 | 1-9 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 6-4 | 4-6 | 5-5 | 5-5 | 5-5 | 6-4 | 6-4 | 4-6 | 3-7 | 5-5 | 7-3 | 3-7 | 6-4 | 1-9 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 5-5 | 3-7 | 6-4 | 4-6 | 4-6 | 4-6 | 6-4 | 1-9 | 7-3 | 3-7 | 6-4 | 7-3 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 4-6 | 4-6 | 5-5 | 2-8 | 8-2 | 3-7 | 7-3 | 3-7 | 5-5 | 3-7 | 3-7 | 3-7 | 10-0 | 6-4 |
| 14. The Martyrs | 1-9 | 6-4 | 6-4 | 3-7 | 0-10 | 0-10 | 1-9 | 3-7 | 1-9 | 0-10 | 0-10 | 2-8 | 2-8 | 5-5 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 1-9 | 5-5 | 5-5 | 4-6 | 6-4 | 2-8 | 5-5 | 2-8 | 2-8 | 3-7 | 1-9 | 3-7 | 9-1 | 1-9 |
