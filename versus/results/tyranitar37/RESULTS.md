# Dragonite v1.15 against Tyranitar v1.14, closed sheets

**Dragonite 1000-1250 Tyranitar** (44.4% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 74-76 (49.3%)
- With Dragonite as player 1: Dragonite 491-634 (43.6%)
- With Tyranitar as player 1: Dragonite 509-616 (45.2%)
- 8.9 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 is clearly stronger than Dragonite v1.15 with closed sheets**: 1,250 games to 1,000, about 39 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 40.4% to 48.8%, so it should hold for other teams too.
> - **Tyranitar v1.14 won 2.6 points less (± 2.6) than v1.13 did** in the same pairings against the same Dragonite with the same settings (`../tyranitar33/`, 58.2%). That is at the edge of chance, and its other two
>   matches with closed sheets don't point the same way: 2.8 points better against Metagross v0.4 (`../metagross19/`) and 0.1 better against Salamence v1.6 (`../tyranitar35/`). Over the three it is level with v1.13.
> - Dragonite v1.15's moves were chosen for what ladder players really reply, which this match can't show. Dragonite v1.16 has since taken its place.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays its cautious style, as on the ladder, but without its book of openings.
> - Both sides remember the whole match. Dragonite won 42.9% of rounds 1 to 5 and 46.0% of rounds 6 to 10 (+3.0 points ± 4.0): neither memory clearly gains more over time.
> - In 3 games of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (117,960 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar37/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 92-133 (40.9%) |
| 2 | 98-127 (43.6%) |
| 3 | 93-132 (41.3%) |
| 4 | 106-119 (47.1%) |
| 5 | 94-131 (41.8%) |
| 6 | 98-127 (43.6%) |
| 7 | 112-113 (49.8%) |
| 8 | 99-126 (44.0%) |
| 9 | 100-125 (44.4%) |
| 10 | 108-117 (48.0%) |

## Trouble

- Dragonite, 26,446 decisions: none
- Tyranitar, 26,122 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 80-70 (53%) | 97-53 (65%) | -11 |
| 2 | Team A (run5 built-02) | 77-73 (51%) | 90-60 (60%) | -9 |
| 3 | Team B (run3 built-02) | 59-91 (39%) | 62-88 (41%) | -2 |
| 4 | Team A-Volcarona (run6 built-04) | 61-89 (41%) | 62-88 (41%) | -1 |
| 5 | Mega Floette Goodstuff | 76-74 (51%) | 90-60 (60%) | -9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 53-97 (35%) | 87-63 (58%) | -23 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 78-72 (52%) | 85-65 (57%) | -5 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 71-79 (47%) | 83-67 (55%) | -8 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 62-88 (41%) | 87-63 (58%) | -17 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 74-76 (49%) | 88-62 (59%) | -9 |
| 11 | Mega Tyranitar Sand | 62-88 (41%) | 92-58 (61%) | -20 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-71 (53%) | 90-60 (60%) | -7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 84-66 (56%) | 93-57 (62%) | -6 |
| 14 | The Martyrs | 35-115 (23%) | 58-92 (39%) | -15 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 49-101 (33%) | 86-64 (57%) | -25 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 7-3 | 9-1 | 10-0 | 4-6 | 4-6 | 2-8 | 6-4 | 1-9 | 4-6 | 4-6 | 9-1 | 5-5 | 5-5 | 5-5 |
| 2. Team A (run5 built-02) | 3-7 | 3-7 | 8-2 | 5-5 | 7-3 | 6-4 | 5-5 | 5-5 | 4-6 | 3-7 | 6-4 | 6-4 | 4-6 | 7-3 | 5-5 |
| 3. Team B (run3 built-02) | 1-9 | 5-5 | 6-4 | 6-4 | 5-5 | 1-9 | 0-10 | 4-6 | 8-2 | 6-4 | 3-7 | 2-8 | 4-6 | 4-6 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 2-8 | 4-6 | 8-2 | 2-8 | 4-6 | 5-5 | 3-7 | 4-6 | 7-3 | 6-4 | 4-6 | 4-6 | 5-5 | 1-9 |
| 5. Mega Floette Goodstuff | 5-5 | 5-5 | 5-5 | 7-3 | 4-6 | 5-5 | 6-4 | 4-6 | 3-7 | 5-5 | 3-7 | 2-8 | 8-2 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 2-8 | 5-5 | 6-4 | 6-4 | 0-10 | 4-6 | 6-4 | 5-5 | 5-5 | 3-7 | 2-8 | 1-9 | 0-10 | 4-6 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 3-7 | 5-5 | 5-5 | 3-7 | 3-7 | 7-3 | 7-3 | 2-8 | 6-4 | 3-7 | 7-3 | 5-5 | 8-2 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-2 | 4-6 | 5-5 | 7-3 | 3-7 | 3-7 | 4-6 | 6-4 | 7-3 | 6-4 | 4-6 | 2-8 | 3-7 | 5-5 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-6 | 3-7 | 4-6 | 5-5 | 4-6 | 4-6 | 6-4 | 4-6 | 4-6 | 3-7 | 4-6 | 7-3 | 3-7 | 4-6 | 3-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 7-3 | 7-3 | 5-5 | 3-7 | 7-3 | 3-7 | 4-6 | 5-5 | 2-8 | 4-6 | 3-7 | 2-8 | 9-1 | 7-3 |
| 11. Mega Tyranitar Sand | 5-5 | 1-9 | 5-5 | 9-1 | 7-3 | 4-6 | 5-5 | 1-9 | 4-6 | 4-6 | 5-5 | 6-4 | 3-7 | 3-7 | 0-10 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 2-8 | 7-3 | 5-5 | 6-4 | 5-5 | 2-8 | 8-2 | 4-6 | 6-4 | 5-5 | 6-4 | 5-5 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 6-4 | 4-6 | 5-5 | 7-3 | 8-2 | 7-3 | 4-6 | 5-5 | 7-3 | 2-8 | 3-7 | 9-1 | 8-2 | 7-3 |
| 14. The Martyrs | 1-9 | 2-8 | 5-5 | 1-9 | 0-10 | 2-8 | 5-5 | 2-8 | 5-5 | 0-10 | 3-7 | 0-10 | 2-8 | 4-6 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 5-5 | 8-2 | 4-6 | 5-5 | 3-7 | 2-8 | 4-6 | 2-8 | 0-10 | 4-6 | 2-8 | 0-10 | 7-3 | 1-9 |
