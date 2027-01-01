# Dragonite v1.16 against Salamence v1.7, closed sheets

**Dragonite 1066-1184 Salamence** (47.4% ± 2.0 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 73-77 (48.7%)
- With Dragonite as player 1: Dragonite 536-589 (47.6%)
- With Salamence as player 1: Dragonite 530-595 (47.1%)
- 8.9 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both, and 8 s or 35 searches at team preview, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is slightly stronger than Dragonite v1.16 with closed sheets**: 1,184 games to 1,066, about 18 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 42.9% to 52.0%, so with other teams it could come out level.
> - Salamence v1.7's program makes all of Dragonite v1.16's choices. Dragonite adds a look of its own at team preview and its own memory of the opponent, and together they cost a little here instead of helping.
> - That repeats the versions before them: Dragonite v1.14.1 won 47.2% against Salamence v1.6 in the same pairings with the same settings (`../salamence30/`), 0.2 points less, ± 2.7,
>   and v1.14 won 48.0% against v1.5 (`../salamence28/`). With open sheets v1.16 and v1.7 were level, 50.3% ± 2.1 for Dragonite (`../salamence33/`).
> - Both sides remember the whole match, starting with nothing. Dragonite won 47.7% of rounds 1 to 5 and 47.0% of rounds 6 to 10 (-0.7 points ± 3.7): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - In 7 games of the 2,250 one side's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (119,636 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence32/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 119-106 (52.9%) |
| 2 | 111-114 (49.3%) |
| 3 | 104-121 (46.2%) |
| 4 | 104-121 (46.2%) |
| 5 | 99-126 (44.0%) |
| 6 | 123-102 (54.7%) |
| 7 | 111-114 (49.3%) |
| 8 | 102-123 (45.3%) |
| 9 | 103-122 (45.8%) |
| 10 | 90-135 (40.0%) |

## Trouble

- Dragonite, 26,613 decisions: none
- Salamence, 26,492 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 69-81 (46%) | 97-53 (65%) | -19 |
| 2 | Team A (run5 built-02) | 73-77 (49%) | 82-68 (55%) | -6 |
| 3 | Team B (run3 built-02) | 58-92 (39%) | 70-80 (47%) | -8 |
| 4 | Team A-Volcarona (run6 built-04) | 73-77 (49%) | 71-79 (47%) | +1 |
| 5 | Mega Floette Goodstuff | 73-77 (49%) | 94-56 (63%) | -14 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 65-85 (43%) | 68-82 (45%) | -2 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 81-69 (54%) | 95-55 (63%) | -9 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 69-81 (46%) | 74-76 (49%) | -3 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 87-63 (58%) | 76-74 (51%) | +7 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 69-81 (46%) | 78-72 (52%) | -6 |
| 11 | Mega Tyranitar Sand | 71-79 (47%) | 87-63 (58%) | -11 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-71 (53%) | 93-57 (62%) | -9 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 93-57 (62%) | 79-71 (53%) | +9 |
| 14 | The Martyrs | 27-123 (18%) | 51-99 (34%) | -16 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 79-71 (53%) | 69-81 (46%) | +7 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 6-4 | 4-6 | 2-8 | 3-7 | 6-4 | 5-5 | 5-5 | 4-6 | 5-5 | 5-5 | 5-5 | 4-6 | 6-4 | 5-5 |
| 2. Team A (run5 built-02) | 3-7 | 2-8 | 7-3 | 5-5 | 4-6 | 4-6 | 5-5 | 5-5 | 5-5 | 7-3 | 4-6 | 3-7 | 7-3 | 6-4 | 6-4 |
| 3. Team B (run3 built-02) | 1-9 | 3-7 | 4-6 | 7-3 | 4-6 | 4-6 | 4-6 | 7-3 | 6-4 | 3-7 | 0-10 | 4-6 | 5-5 | 3-7 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 4-6 | 7-3 | 7-3 | 3-7 | 4-6 | 6-4 | 3-7 | 6-4 | 6-4 | 4-6 | 4-6 | 3-7 | 6-4 | 5-5 |
| 5. Mega Floette Goodstuff | 4-6 | 6-4 | 4-6 | 6-4 | 4-6 | 7-3 | 2-8 | 3-7 | 1-9 | 6-4 | 3-7 | 4-6 | 7-3 | 10-0 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 4-6 | 7-3 | 8-2 | 4-6 | 7-3 | 2-8 | 5-5 | 6-4 | 2-8 | 5-5 | 2-8 | 1-9 | 5-5 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 5-5 | 7-3 | 4-6 | 4-6 | 6-4 | 3-7 | 6-4 | 5-5 | 5-5 | 4-6 | 6-4 | 7-3 | 6-4 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 4-6 | 6-4 | 6-4 | 5-5 | 4-6 | 3-7 | 5-5 | 5-5 | 3-7 | 3-7 | 6-4 | 4-6 | 5-5 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 6-4 | 5-5 | 7-3 | 5-5 | 4-6 | 6-4 | 6-4 | 6-4 | 5-5 | 9-1 | 6-4 | 7-3 | 7-3 | 3-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 3-7 | 3-7 | 3-7 | 3-7 | 7-3 | 2-8 | 6-4 | 3-7 | 6-4 | 6-4 | 3-7 | 1-9 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 3-7 | 3-7 | 5-5 | 4-6 | 4-6 | 6-4 | 3-7 | 4-6 | 7-3 | 5-5 | 6-4 | 5-5 | 6-4 | 5-5 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 1-9 | 6-4 | 7-3 | 4-6 | 4-6 | 7-3 | 3-7 | 4-6 | 7-3 | 8-2 | 3-7 | 2-8 | 6-4 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 7-3 | 6-4 | 6-4 | 4-6 | 6-4 | 5-5 | 6-4 | 6-4 | 7-3 | 7-3 | 5-5 | 8-2 | 8-2 | 7-3 |
| 14. The Martyrs | 1-9 | 2-8 | 3-7 | 2-8 | 0-10 | 3-7 | 1-9 | 5-5 | 1-9 | 0-10 | 0-10 | 1-9 | 2-8 | 3-7 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 7-3 | 5-5 | 8-2 | 5-5 | 7-3 | 5-5 | 6-4 | 6-4 | 4-6 | 4-6 | 1-9 | 3-7 | 9-1 | 6-4 |
