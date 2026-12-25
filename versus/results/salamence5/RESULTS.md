# Dragonite v1.8 against Salamence v1.0, closed sheets

**Dragonite 1195-1055 Salamence** (53.1% ± 2.8 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 82-68 (54.7%)
- With Dragonite as player 1: Dragonite 592-533 (52.6%)
- With Salamence as player 1: Dragonite 603-522 (53.6%)
- 8.2 turns a game

> Played December 24 and 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - Dragonite v1.8 is a little stronger on these teams: about 22 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives anything from
>   44.1% to 61.2%, so for other teams it is open: the two do well with quite different teams.
> - **Open sheets turn the result around.** With them the same two versions played 42.8% ± 2.3 for Dragonite (`../salamence3/`), 10 points less than here. There
>   Dragonite also remembers only the set, not the whole match.
> - v1.7 won 50.4% of the same pairings (`../salamence1/`). v1.8 did 2.7 points better (± 2.9), which can be chance: with closed sheets it is meant to play like v1.7.
>   Both runs together: Dragonite 2,330-2,170, 51.8% ± 2.0.
> - **Only Dragonite remembers earlier games**, and it met every team 70 to 80 times, far more often than on the ladder. It won 51.2% of rounds 1 to 5 and 55.0% of
>   rounds 6 to 10 (+3.8 points ± 3.9); in v1.7's run it was +3.3 (± 3.6). So the memory probably helps it in a match this long.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (111,676 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence5/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 126-99 (56.0%) |
| 2 | 117-108 (52.0%) |
| 3 | 116-109 (51.6%) |
| 4 | 106-119 (47.1%) |
| 5 | 111-114 (49.3%) |
| 6 | 126-99 (56.0%) |
| 7 | 117-108 (52.0%) |
| 8 | 135-90 (60.0%) |
| 9 | 122-103 (54.2%) |
| 10 | 119-106 (52.9%) |

## Trouble

- Dragonite, 24,637 decisions: none
- Salamence, 24,751 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 86-64 (57%) | 69-81 (46%) | +11 |
| 2 | Team A (run5 built-02) | 93-57 (62%) | 77-73 (51%) | +11 |
| 3 | Team B (run3 built-02) | 81-69 (54%) | 58-92 (39%) | +15 |
| 4 | Team A-Volcarona (run6 built-04) | 95-55 (63%) | 60-90 (40%) | +23 |
| 5 | Mega Floette Goodstuff | 98-52 (65%) | 70-80 (47%) | +19 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 54-96 (36%) | 66-84 (44%) | -8 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 104-46 (69%) | 80-70 (53%) | +16 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 55-95 (37%) | 78-72 (52%) | -15 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 75-75 (50%) | 92-58 (61%) | -11 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 81-69 (54%) | 77-73 (51%) | +3 |
| 11 | Mega Tyranitar Sand | 81-69 (54%) | 74-76 (49%) | +5 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-56 (63%) | 76-74 (51%) | +12 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 93-57 (62%) | 61-89 (41%) | +21 |
| 14 | The Martyrs | 71-79 (47%) | 35-115 (23%) | +24 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 34-116 (23%) | 82-68 (55%) | -32 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 4-6 | 3-7 | 4-6 | 7-3 | 4-6 | 7-3 | 2-8 | 3-7 | 7-3 | 5-5 | 7-3 | 8-2 | 9-1 | 9-1 |
| 2. Team A (run5 built-02) | 7-3 | 9-1 | 6-4 | 8-2 | 4-6 | 7-3 | 5-5 | 7-3 | 5-5 | 5-5 | 6-4 | 6-4 | 6-4 | 9-1 | 3-7 |
| 3. Team B (run3 built-02) | 6-4 | 5-5 | 5-5 | 5-5 | 4-6 | 3-7 | 4-6 | 9-1 | 6-4 | 6-4 | 4-6 | 7-3 | 10-0 | 6-4 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 6-4 | 5-5 | 9-1 | 9-1 | 4-6 | 7-3 | 6-4 | 5-5 | 8-2 | 5-5 | 7-3 | 8-2 | 10-0 | 1-9 |
| 5. Mega Floette Goodstuff | 4-6 | 2-8 | 6-4 | 7-3 | 7-3 | 7-3 | 7-3 | 4-6 | 5-5 | 10-0 | 7-3 | 7-3 | 8-2 | 10-0 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 1-9 | 5-5 | 3-7 | 3-7 | 4-6 | 4-6 | 4-6 | 4-6 | 3-7 | 4-6 | 2-8 | 3-7 | 8-2 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 8-2 | 6-4 | 10-0 | 6-4 | 9-1 | 9-1 | 5-5 | 9-1 | 7-3 | 7-3 | 6-4 | 5-5 | 6-4 | 4-6 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-2 | 2-8 | 5-5 | 4-6 | 5-5 | 5-5 | 2-8 | 0-10 | 3-7 | 1-9 | 4-6 | 4-6 | 4-6 | 5-5 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 5-5 | 7-3 | 5-5 | 5-5 | 3-7 | 6-4 | 4-6 | 1-9 | 4-6 | 5-5 | 5-5 | 6-4 | 6-4 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 5-5 | 9-1 | 6-4 | 3-7 | 7-3 | 0-10 | 6-4 | 5-5 | 4-6 | 10-0 | 3-7 | 3-7 | 9-1 | 4-6 |
| 11. Mega Tyranitar Sand | 7-3 | 7-3 | 7-3 | 9-1 | 7-3 | 5-5 | 4-6 | 4-6 | 2-8 | 0-10 | 8-2 | 6-4 | 5-5 | 5-5 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 5-5 | 6-4 | 7-3 | 4-6 | 8-2 | 5-5 | 4-6 | 5-5 | 8-2 | 4-6 | 7-3 | 9-1 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 6-4 | 7-3 | 7-3 | 4-6 | 7-3 | 10-0 | 7-3 | 5-5 | 8-2 | 3-7 | 4-6 | 7-3 | 10-0 | 7-3 |
| 14. The Martyrs | 4-6 | 6-4 | 8-2 | 6-4 | 5-5 | 5-5 | 3-7 | 5-5 | 1-9 | 2-8 | 4-6 | 4-6 | 5-5 | 8-2 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 4-6 | 3-7 | 4-6 | 4-6 | 6-4 | 1-9 | 1-9 | 1-9 | 0-10 | 1-9 | 0-10 | 1-9 | 6-4 | 1-9 |
