# Dragonite v1.14.1 against Salamence v1.6, closed sheets

**Dragonite 1062-1188 Salamence** (47.2% ± 1.7 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 72-78 (48.0%)
- With Dragonite as player 1: Dragonite 542-583 (48.2%)
- With Salamence as player 1: Dragonite 520-605 (46.2%)
- 8.9 turns a game

> Played December 28 and 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and 8 s or 35 searches at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 is slightly stronger than Dragonite v1.14.1 with closed sheets**: 1,188 games to 1,062, about 19 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 44.1% to 50.5%, so with other teams it could come out level.
> - Salamence v1.6's program, with Dragonite's patch, makes all of Dragonite v1.14.1's choices. Only the memory of the match is Dragonite's own.
>   So neither the patch nor that memory shows a gain here.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - The older versions, with AMX, gave much the same: Dragonite v1.14 won 48.0% against Salamence v1.5 (`../salamence28/`). The conditions differ, so the two results don't compare versions.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - Both sides remember the whole match. Dragonite won 47.9% of rounds 1 to 5 and 46.5% of rounds 6 to 10 (-1.4 points ± 4.0): neither memory clearly gains more over time.
> - With open sheets the two were level, 49.7% ± 2.2 for Dragonite (`../salamence29/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (119,120 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence30/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 122-103 (54.2%) |
| 2 | 105-120 (46.7%) |
| 3 | 92-133 (40.9%) |
| 4 | 106-119 (47.1%) |
| 5 | 114-111 (50.7%) |
| 6 | 112-113 (49.8%) |
| 7 | 103-122 (45.8%) |
| 8 | 93-132 (41.3%) |
| 9 | 111-114 (49.3%) |
| 10 | 104-121 (46.2%) |

## Trouble

- Dragonite, 26,547 decisions: none
- Salamence, 26,489 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 79-71 (53%) | 90-60 (60%) | -7 |
| 2 | Team A (run5 built-02) | 68-82 (45%) | 86-64 (57%) | -12 |
| 3 | Team B (run3 built-02) | 63-87 (42%) | 60-90 (40%) | +2 |
| 4 | Team A-Volcarona (run6 built-04) | 67-83 (45%) | 75-75 (50%) | -5 |
| 5 | Mega Floette Goodstuff | 69-81 (46%) | 90-60 (60%) | -14 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 66-84 (44%) | 78-72 (52%) | -8 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 82-68 (55%) | 90-60 (60%) | -5 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 67-83 (45%) | 81-69 (54%) | -9 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 77-73 (51%) | 96-54 (64%) | -13 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 73-77 (49%) | 80-70 (53%) | -5 |
| 11 | Mega Tyranitar Sand | 77-73 (51%) | 73-77 (49%) | +3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 82-68 (55%) | 86-64 (57%) | -3 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 81-69 (54%) | 82-68 (55%) | -1 |
| 14 | The Martyrs | 41-109 (27%) | 40-110 (27%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 70-80 (47%) | 81-69 (54%) | -7 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 4-6 | 6-4 | 5-5 | 6-4 | 2-8 | 6-4 | 3-7 | 2-8 | 7-3 | 7-3 | 4-6 | 8-2 | 7-3 | 6-4 |
| 2. Team A (run5 built-02) | 5-5 | 2-8 | 6-4 | 5-5 | 5-5 | 4-6 | 2-8 | 5-5 | 4-6 | 6-4 | 5-5 | 4-6 | 4-6 | 9-1 | 2-8 |
| 3. Team B (run3 built-02) | 1-9 | 2-8 | 6-4 | 8-2 | 5-5 | 1-9 | 1-9 | 6-4 | 5-5 | 6-4 | 4-6 | 5-5 | 5-5 | 4-6 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 6-4 | 4-6 | 6-4 | 5-5 | 4-6 | 6-4 | 4-6 | 3-7 | 6-4 | 4-6 | 6-4 | 4-6 | 5-5 | 2-8 |
| 5. Mega Floette Goodstuff | 5-5 | 4-6 | 6-4 | 6-4 | 3-7 | 3-7 | 3-7 | 2-8 | 1-9 | 7-3 | 6-4 | 5-5 | 5-5 | 9-1 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 3-7 | 8-2 | 3-7 | 6-4 | 4-6 | 6-4 | 3-7 | 4-6 | 2-8 | 3-7 | 3-7 | 3-7 | 7-3 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 7-3 | 7-3 | 5-5 | 3-7 | 7-3 | 4-6 | 5-5 | 2-8 | 6-4 | 6-4 | 6-4 | 6-4 | 8-2 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-7 | 5-5 | 5-5 | 5-5 | 5-5 | 7-3 | 4-6 | 5-5 | 3-7 | 2-8 | 6-4 | 3-7 | 5-5 | 7-3 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 7-3 | 4-6 | 6-4 | 7-3 | 4-6 | 4-6 | 5-5 | 4-6 | 4-6 | 4-6 | 8-2 | 5-5 | 5-5 | 2-8 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 4-6 | 6-4 | 2-8 | 2-8 | 6-4 | 4-6 | 3-7 | 5-5 | 4-6 | 9-1 | 2-8 | 4-6 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 3-7 | 9-1 | 5-5 | 4-6 | 4-6 | 7-3 | 5-5 | 7-3 | 2-8 | 5-5 | 6-4 | 3-7 | 7-3 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 4-6 | 4-6 | 6-4 | 3-7 | 7-3 | 5-5 | 7-3 | 1-9 | 10-0 | 2-8 | 6-4 | 6-4 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 5-5 | 6-4 | 4-6 | 2-8 | 6-4 | 5-5 | 9-1 | 3-7 | 7-3 | 6-4 | 4-6 | 5-5 | 9-1 | 8-2 |
| 14. The Martyrs | 3-7 | 1-9 | 8-2 | 1-9 | 2-8 | 6-4 | 1-9 | 2-8 | 3-7 | 0-10 | 4-6 | 0-10 | 2-8 | 7-3 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 7-3 | 5-5 | 8-2 | 2-8 | 7-3 | 2-8 | 5-5 | 7-3 | 1-9 | 6-4 | 2-8 | 3-7 | 6-4 | 5-5 |
