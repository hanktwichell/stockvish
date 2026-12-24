# Dragonite v1.6 against Tyranitar v1.4

**Dragonite 1050-1200 Tyranitar** (46.7% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 68-82 (45.3%)
- With Dragonite as player 1: Dragonite 532-593 (47.3%)
- With Tyranitar as player 1: Dragonite 518-607 (46.0%)
- 7.5 turns a game

> Played December 23 and 24, 2026, as on the ladder: Pokémon Showdown's simulator, neither side seeing the other's sets, spreads or picks. 2 s a
> move each; at team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - Tyranitar v1.4 is stronger on these teams: about 23 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives
>   Dragonite anything from 42.7% to 50.3%, so it is likely but not certain for other teams.
> - **Dragonite v1.7 did better in the same games**, with the same teams, sides and opponent (`../tyranitar4/`): 53.7% against 46.7%, or
>   **+7.1 points ± 2.8** pairing by pairing (+2.1 to +11.9 with the teams drawn afresh). That is about 49 rating points against this opponent.
> - Both remember earlier games, and each met every team 70 to 80 times, far more often than on the ladder. There is no sign that either gained on the
>   other from it: 46.7% in rounds 1 to 5 and 46.7% in rounds 6 to 10 (0.0 points ± 3.7).
> - v1.6 won 55.2% against Tyranitar v1.3 (`../tyranitar3/`), which had no memory.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (104,112 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar5/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 100-125 (44.4%) |
| 2 | 99-126 (44.0%) |
| 3 | 108-117 (48.0%) |
| 4 | 115-110 (51.1%) |
| 5 | 103-122 (45.8%) |
| 6 | 103-122 (45.8%) |
| 7 | 112-113 (49.8%) |
| 8 | 102-123 (45.3%) |
| 9 | 109-116 (48.4%) |
| 10 | 99-126 (44.0%) |

## Trouble

- Dragonite, 23,061 decisions: none
- Tyranitar, 22,826 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 75-75 (50%) | 99-51 (66%) | -16 |
| 2 | Team A (run5 built-02) | 67-83 (45%) | 78-72 (52%) | -7 |
| 3 | Team B (run3 built-02) | 52-98 (35%) | 70-80 (47%) | -12 |
| 4 | Team A-Volcarona (run6 built-04) | 60-90 (40%) | 77-73 (51%) | -11 |
| 5 | Mega Floette Goodstuff | 76-74 (51%) | 85-65 (57%) | -6 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 59-91 (39%) | 63-87 (42%) | -3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 91-59 (61%) | 97-53 (65%) | -4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 61-89 (41%) | 70-80 (47%) | -6 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 82-68 (55%) | 77-73 (51%) | +3 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 80-70 (53%) | 92-58 (61%) | -8 |
| 11 | Mega Tyranitar Sand | 90-60 (60%) | 83-67 (55%) | +5 |
| 12 | Mega Floette Goodstuff (Kingambit) | 76-74 (51%) | 93-57 (62%) | -11 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 83-67 (55%) | 89-61 (59%) | -4 |
| 14 | The Martyrs | 41-109 (27%) | 57-93 (38%) | -11 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 57-93 (38%) | 70-80 (47%) | -9 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 1-9 | 7-3 | 6-4 | 2-8 | 5-5 | 7-3 | 3-7 | 4-6 | 4-6 | 5-5 | 6-4 | 3-7 | 8-2 | 6-4 | 8-2 |
| 2. Team A (run5 built-02) | 1-9 | 6-4 | 3-7 | 7-3 | 8-2 | 2-8 | 4-6 | 5-5 | 3-7 | 5-5 | 7-3 | 4-6 | 3-7 | 7-3 | 2-8 |
| 3. Team B (run3 built-02) | 1-9 | 1-9 | 7-3 | 4-6 | 3-7 | 3-7 | 0-10 | 6-4 | 5-5 | 2-8 | 2-8 | 8-2 | 5-5 | 3-7 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 6-4 | 7-3 | 5-5 | 3-7 | 3-7 | 1-9 | 2-8 | 4-6 | 4-6 | 7-3 | 4-6 | 6-4 | 4-6 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 6-4 | 6-4 | 5-5 | 4-6 | 8-2 | 2-8 | 3-7 | 6-4 | 7-3 | 3-7 | 7-3 | 5-5 | 5-5 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 6-4 | 5-5 | 4-6 | 5-5 | 7-3 | 2-8 | 4-6 | 7-3 | 1-9 | 2-8 | 1-9 | 2-8 | 3-7 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 5-5 | 8-2 | 7-3 | 5-5 | 3-7 | 8-2 | 10-0 | 5-5 | 6-4 | 5-5 | 6-4 | 1-9 | 7-3 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 1-9 | 3-7 | 4-6 | 4-6 | 8-2 | 3-7 | 4-6 | 4-6 | 4-6 | 2-8 | 5-5 | 4-6 | 4-6 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 6-4 | 2-8 | 6-4 | 4-6 | 8-2 | 4-6 | 8-2 | 6-4 | 5-5 | 6-4 | 5-5 | 3-7 | 7-3 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-2 | 6-4 | 5-5 | 7-3 | 2-8 | 7-3 | 2-8 | 7-3 | 7-3 | 2-8 | 9-1 | 1-9 | 1-9 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 3-7 | 5-5 | 7-3 | 6-4 | 9-1 | 8-2 | 7-3 | 7-3 | 6-4 | 5-5 | 4-6 | 5-5 | 7-3 | 7-3 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 5-5 | 4-6 | 4-6 | 5-5 | 9-1 | 4-6 | 3-7 | 3-7 | 7-3 | 4-6 | 1-9 | 7-3 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 4-6 | 4-6 | 4-6 | 3-7 | 9-1 | 7-3 | 7-3 | 7-3 | 5-5 | 4-6 | 6-4 | 5-5 | 9-1 | 7-3 |
| 14. The Martyrs | 3-7 | 4-6 | 7-3 | 3-7 | 0-10 | 1-9 | 4-6 | 5-5 | 3-7 | 0-10 | 2-8 | 0-10 | 2-8 | 2-8 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 4-6 | 6-4 | 5-5 | 5-5 | 4-6 | 2-8 | 5-5 | 3-7 | 0-10 | 4-6 | 1-9 | 2-8 | 9-1 | 6-4 |
