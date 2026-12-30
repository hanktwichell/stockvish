# Dragonite v1.13 against Salamence v1.5, closed sheets

**Dragonite 1007-1243 Salamence** (44.8% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 66-84 (44.0%)
- With Dragonite as player 1: Dragonite 498-627 (44.3%)
- With Salamence as player 1: Dragonite 509-616 (45.2%)
- 8.8 turns a game

> Played December 28, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.5 is stronger than Dragonite v1.13 with closed sheets**: about 37 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 40.9% to 48.7%, so it should hold for other teams too.
> - Dragonite v1.13 plays every battle with Salamence v1.4's moves, so the two differ in team preview, in memory and in v1.4's networks against v1.5's. This match doesn't say how much each counts.
> - **The gap is much smaller than in the last round**, where Dragonite v1.12 won 35.4% of the same pairings against Salamence v1.4 (`../salamence24/`): 9.3 points more, ± 2.8. Both engines are new here,
>   so that isn't a clean measure of either.
> - **Dragonite v1.13 plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 45.2% of rounds 1 to 5 and 44.3% of rounds 6 to 10 (-1.0 points ± 3.6): neither memory clearly gains more over time.
> - With open sheets Salamence won 54.7% ± 2.0 (`../salamence25/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (117,612 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence26/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 106-119 (47.1%) |
| 2 | 98-127 (43.6%) |
| 3 | 100-125 (44.4%) |
| 4 | 104-121 (46.2%) |
| 5 | 101-124 (44.9%) |
| 6 | 107-118 (47.6%) |
| 7 | 101-124 (44.9%) |
| 8 | 102-123 (45.3%) |
| 9 | 90-135 (40.0%) |
| 10 | 98-127 (43.6%) |

## Trouble

- Dragonite, 26,181 decisions: none
- Salamence, 26,040 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 72-78 (48%) | 105-45 (70%) | -22 |
| 2 | Team A (run5 built-02) | 68-82 (45%) | 88-62 (59%) | -13 |
| 3 | Team B (run3 built-02) | 52-98 (35%) | 76-74 (51%) | -16 |
| 4 | Team A-Volcarona (run6 built-04) | 67-83 (45%) | 74-76 (49%) | -5 |
| 5 | Mega Floette Goodstuff | 70-80 (47%) | 85-65 (57%) | -10 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 69-81 (46%) | 77-73 (51%) | -5 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 82-68 (55%) | 92-58 (61%) | -7 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 59-91 (39%) | 67-83 (45%) | -5 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 77-73 (51%) | 98-52 (65%) | -14 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 74-76 (49%) | 77-73 (51%) | -2 |
| 11 | Mega Tyranitar Sand | 75-75 (50%) | 86-64 (57%) | -7 |
| 12 | Mega Floette Goodstuff (Kingambit) | 73-77 (49%) | 98-52 (65%) | -17 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-73 (51%) | 101-49 (67%) | -16 |
| 14 | The Martyrs | 33-117 (22%) | 34-116 (23%) | -1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 59-91 (39%) | 85-65 (57%) | -17 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 5-5 | 4-6 | 3-7 | 7-3 | 1-9 | 6-4 | 3-7 | 2-8 | 6-4 | 5-5 | 7-3 | 5-5 | 10-0 | 4-6 |
| 2. Team A (run5 built-02) | 2-8 | 0-10 | 3-7 | 5-5 | 5-5 | 5-5 | 3-7 | 5-5 | 3-7 | 4-6 | 8-2 | 7-3 | 4-6 | 10-0 | 4-6 |
| 3. Team B (run3 built-02) | 2-8 | 3-7 | 5-5 | 4-6 | 3-7 | 0-10 | 2-8 | 8-2 | 7-3 | 3-7 | 2-8 | 3-7 | 2-8 | 4-6 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 3-7 | 4-6 | 8-2 | 6-4 | 3-7 | 3-7 | 8-2 | 3-7 | 4-6 | 4-6 | 4-6 | 3-7 | 7-3 | 5-5 |
| 5. Mega Floette Goodstuff | 4-6 | 1-9 | 6-4 | 5-5 | 6-4 | 6-4 | 2-8 | 7-3 | 1-9 | 7-3 | 3-7 | 4-6 | 5-5 | 7-3 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 1-9 | 5-5 | 6-4 | 6-4 | 3-7 | 5-5 | 5-5 | 4-6 | 7-3 | 4-6 | 4-6 | 4-6 | 4-6 | 9-1 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 7-3 | 8-2 | 7-3 | 4-6 | 3-7 | 3-7 | 6-4 | 3-7 | 8-2 | 7-3 | 4-6 | 4-6 | 8-2 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 2-8 | 5-5 | 4-6 | 6-4 | 3-7 | 6-4 | 2-8 | 6-4 | 4-6 | 3-7 | 1-9 | 3-7 | 3-7 | 8-2 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 2-8 | 5-5 | 6-4 | 8-2 | 5-5 | 7-3 | 5-5 | 5-5 | 6-4 | 3-7 | 2-8 | 9-1 | 2-8 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 3-7 | 3-7 | 4-6 | 4-6 | 9-1 | 6-4 | 7-3 | 3-7 | 6-4 | 7-3 | 1-9 | 1-9 | 10-0 | 5-5 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 6-4 | 5-5 | 5-5 | 5-5 | 6-4 | 5-5 | 4-6 | 3-7 | 6-4 | 5-5 | 3-7 | 8-2 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 6-4 | 4-6 | 6-4 | 5-5 | 6-4 | 5-5 | 3-7 | 1-9 | 6-4 | 3-7 | 3-7 | 6-4 | 9-1 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 6-4 | 7-3 | 3-7 | 5-5 | 7-3 | 4-6 | 6-4 | 3-7 | 9-1 | 4-6 | 2-8 | 4-6 | 7-3 | 9-1 |
| 14. The Martyrs | 0-10 | 4-6 | 7-3 | 3-7 | 2-8 | 5-5 | 1-9 | 2-8 | 2-8 | 1-9 | 1-9 | 0-10 | 1-9 | 3-7 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 6-4 | 5-5 | 6-4 | 1-9 | 4-6 | 5-5 | 6-4 | 4-6 | 4-6 | 3-7 | 2-8 | 2-8 | 7-3 | 2-8 |
