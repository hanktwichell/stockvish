# Dragonite v1.14.1 against Tyranitar v1.12, closed sheets

**Dragonite 1217-1033 Tyranitar** (54.1% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 91-59 (60.7%)
- With Dragonite as player 1: Dragonite 590-535 (52.4%)
- With Tyranitar as player 1: Dragonite 627-498 (55.7%)
- 9.4 turns a game

> Played December 28 and 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14.1 is stronger than Tyranitar v1.12 with closed sheets**: 1,217 games to 1,033, about 28 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 51.3% to 57.7%, so it should hold for other teams too.
> - Salamence v1.6's program, with Dragonite's patch, makes all of Dragonite v1.14.1's choices. Only the memory of the match is Dragonite's own.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - The older version, with AMX, gave much the same: Dragonite v1.14 won 55.3% (`../tyranitar26/`). The conditions differ, so the two results don't compare versions.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - Both sides remember the whole match. Dragonite won 53.4% of rounds 1 to 5 and 54.8% of rounds 6 to 10 (+1.3 points ± 4.0): neither memory clearly gains more over time.
> - With open sheets it was much the same: Dragonite won 53.8% ± 2.1 (`../tyranitar27/`).
> - In two games of the 2,250, both lost, Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (123,184 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar28/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 114-111 (50.7%) |
| 2 | 131-94 (58.2%) |
| 3 | 121-104 (53.8%) |
| 4 | 112-113 (49.8%) |
| 5 | 123-102 (54.7%) |
| 6 | 134-91 (59.6%) |
| 7 | 125-100 (55.6%) |
| 8 | 123-102 (54.7%) |
| 9 | 107-118 (47.6%) |
| 10 | 127-98 (56.4%) |

## Trouble

- Dragonite, 27,522 decisions: none
- Tyranitar, 27,478 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 101-49 (67%) | 85-65 (57%) | +11 |
| 2 | Team A (run5 built-02) | 84-66 (56%) | 72-78 (48%) | +8 |
| 3 | Team B (run3 built-02) | 66-84 (44%) | 52-98 (35%) | +9 |
| 4 | Team A-Volcarona (run6 built-04) | 63-87 (42%) | 69-81 (46%) | -4 |
| 5 | Mega Floette Goodstuff | 87-63 (58%) | 75-75 (50%) | +8 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 73-77 (49%) | 69-81 (46%) | +3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 86-64 (57%) | 85-65 (57%) | +1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 75-75 (50%) | 60-90 (40%) | +10 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 98-52 (65%) | 80-70 (53%) | +12 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 84-66 (56%) | 73-77 (49%) | +7 |
| 11 | Mega Tyranitar Sand | 90-60 (60%) | 72-78 (48%) | +12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 90-60 (60%) | 73-77 (49%) | +11 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 89-61 (59%) | 77-73 (51%) | +8 |
| 14 | The Martyrs | 44-106 (29%) | 30-120 (20%) | +9 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 87-63 (58%) | 61-89 (41%) | +17 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 7-3 | 6-4 | 9-1 | 7-3 | 6-4 | 5-5 | 7-3 | 2-8 | 9-1 | 7-3 | 7-3 | 9-1 | 6-4 | 8-2 |
| 2. Team A (run5 built-02) | 5-5 | 5-5 | 5-5 | 6-4 | 7-3 | 4-6 | 5-5 | 7-3 | 7-3 | 6-4 | 5-5 | 6-4 | 4-6 | 8-2 | 4-6 |
| 3. Team B (run3 built-02) | 4-6 | 5-5 | 6-4 | 7-3 | 4-6 | 2-8 | 1-9 | 4-6 | 5-5 | 6-4 | 5-5 | 5-5 | 3-7 | 5-5 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 2-8 | 4-6 | 4-6 | 6-4 | 2-8 | 4-6 | 3-7 | 5-5 | 6-4 | 4-6 | 6-4 | 2-8 | 8-2 | 4-6 |
| 5. Mega Floette Goodstuff | 3-7 | 3-7 | 8-2 | 5-5 | 8-2 | 7-3 | 4-6 | 2-8 | 7-3 | 7-3 | 3-7 | 3-7 | 9-1 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 5-5 | 7-3 | 5-5 | 2-8 | 7-3 | 6-4 | 7-3 | 2-8 | 2-8 | 2-8 | 6-4 | 3-7 | 8-2 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 7-3 | 10-0 | 5-5 | 4-6 | 4-6 | 6-4 | 6-4 | 4-6 | 7-3 | 4-6 | 4-6 | 7-3 | 8-2 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 5-5 | 6-4 | 6-4 | 5-5 | 6-4 | 3-7 | 7-3 | 4-6 | 3-7 | 5-5 | 7-3 | 1-9 | 8-2 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 7-3 | 6-4 | 6-4 | 8-2 | 3-7 | 5-5 | 5-5 | 4-6 | 7-3 | 8-2 | 8-2 | 7-3 | 9-1 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-2 | 2-8 | 6-4 | 4-6 | 1-9 | 7-3 | 3-7 | 6-4 | 7-3 | 7-3 | 9-1 | 2-8 | 5-5 | 9-1 | 8-2 |
| 11. Mega Tyranitar Sand | 7-3 | 6-4 | 5-5 | 7-3 | 7-3 | 3-7 | 8-2 | 7-3 | 6-4 | 5-5 | 5-5 | 4-6 | 7-3 | 8-2 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 7-3 | 7-3 | 5-5 | 5-5 | 9-1 | 6-4 | 8-2 | 4-6 | 5-5 | 6-4 | 7-3 | 5-5 | 9-1 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 6-4 | 5-5 | 4-6 | 4-6 | 8-2 | 3-7 | 8-2 | 8-2 | 6-4 | 5-5 | 6-4 | 5-5 | 10-0 | 10-0 |
| 14. The Martyrs | 0-10 | 6-4 | 8-2 | 1-9 | 0-10 | 5-5 | 3-7 | 4-6 | 2-8 | 0-10 | 3-7 | 1-9 | 1-9 | 7-3 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 5-5 | 9-1 | 7-3 | 7-3 | 8-2 | 3-7 | 9-1 | 3-7 | 1-9 | 7-3 | 5-5 | 5-5 | 7-3 | 7-3 |
