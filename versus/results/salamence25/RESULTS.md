# Dragonite v1.13 against Salamence v1.5, open sheets

**Dragonite 917-1108 Salamence** (45.3% ± 2.0 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 63-72 (46.7%)
- With Dragonite as player 1: Dragonite 500-625 (44.4%)
- With Salamence as player 1: Dragonite 417-483 (46.3%)
- 8.6 turns a game

> Played December 28, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.5 is stronger than Dragonite v1.13 with open sheets**: about 33 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 42.6% to 48.2%, so it should hold for other teams too.
> - Dragonite v1.13 plays every battle with Salamence v1.4's moves, so the two differ in team preview, in memory and in v1.4's networks against v1.5's. This match doesn't say how much each counts.
> - **The gap is smaller than in the last round**, where Dragonite v1.12 won 40.4% of the same pairings against Salamence v1.4 (`../salamence23/`): 4.8 points more, ± 2.9. Both engines are new here,
>   so that isn't a clean measure of either.
> - Dragonite did 4.1 points better (± 4.4) in second and third games than in first games, which is within chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (104,224 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence25/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 289-386 Salamence** in sets (42.8% ± 3.2). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 287-388 (42.5%) |
| 2 | 320-355 (47.4%) |
| 3 | 310-365 (45.9%) |

## Trouble

- Dragonite, 23,195 decisions: none
- Salamence, 23,094 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 70-65 (52%) | 78-57 (58%) | -6 |
| 2 | Team A (run5 built-02) | 49-86 (36%) | 65-70 (48%) | -12 |
| 3 | Team B (run3 built-02) | 40-95 (30%) | 52-83 (39%) | -9 |
| 4 | Team A-Volcarona (run6 built-04) | 55-80 (41%) | 57-78 (42%) | -1 |
| 5 | Mega Floette Goodstuff | 68-67 (50%) | 87-48 (64%) | -14 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 64-71 (47%) | 65-70 (48%) | -1 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 80-55 (59%) | 93-42 (69%) | -10 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 54-81 (40%) | 72-63 (53%) | -13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 67-68 (50%) | 83-52 (61%) | -12 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 58-77 (43%) | 72-63 (53%) | -10 |
| 11 | Mega Tyranitar Sand | 61-74 (45%) | 81-54 (60%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 74-61 (55%) | 85-50 (63%) | -8 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 69-66 (51%) | 85-50 (63%) | -12 |
| 14 | The Martyrs | 46-89 (34%) | 52-83 (39%) | -4 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 62-73 (46%) | 81-54 (60%) | -14 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-5 | 6-3 | 6-3 | 3-6 | 4-5 | 2-7 | 3-6 | 6-3 | 2-7 | 4-5 | 3-6 | 6-3 | 6-3 | 8-1 | 7-2 |
| 2. Team A (run5 built-02) | 1-8 | 3-6 | 4-5 | 6-3 | 6-3 | 3-6 | 3-6 | 1-8 | 5-4 | 3-6 | 3-6 | 4-5 | 2-7 | 4-5 | 1-8 |
| 3. Team B (run3 built-02) | 3-6 | 5-4 | 4-5 | 6-3 | 1-8 | 0-9 | 1-8 | 3-6 | 4-5 | 5-4 | 0-9 | 1-8 | 3-6 | 1-8 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 5-4 | 5-4 | 3-6 | 3-6 | 2-7 | 3-6 | 2-7 | 4-5 | 4-5 | 4-5 | 4-5 | 6-3 | 4-5 | 3-6 |
| 5. Mega Floette Goodstuff | 3-6 | 3-6 | 8-1 | 8-1 | 6-3 | 7-2 | 3-6 | 2-7 | 1-8 | 6-3 | 5-4 | 3-6 | 4-5 | 7-2 | 2-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-3 | 5-4 | 9-0 | 8-1 | 0-9 | 5-4 | 1-8 | 5-4 | 5-4 | 4-5 | 4-5 | 0-9 | 2-7 | 8-1 | 2-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-5 | 5-4 | 5-4 | 4-5 | 7-2 | 7-2 | 4-5 | 9-0 | 6-3 | 8-1 | 3-6 | 5-4 | 4-5 | 5-4 | 4-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 2-7 | 4-5 | 4-5 | 2-7 | 8-1 | 2-7 | 4-5 | 2-7 | 1-8 | 4-5 | 4-5 | 2-7 | 6-3 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-4 | 6-3 | 4-5 | 5-4 | 5-4 | 4-5 | 5-4 | 5-4 | 4-5 | 3-6 | 3-6 | 3-6 | 4-5 | 5-4 | 6-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 3-6 | 2-7 | 3-6 | 2-7 | 7-2 | 5-4 | 4-5 | 4-5 | 4-5 | 3-6 | 1-8 | 2-7 | 9-0 | 3-6 |
| 11. Mega Tyranitar Sand | 4-5 | 5-4 | 6-3 | 5-4 | 3-6 | 5-4 | 2-7 | 3-6 | 5-4 | 3-6 | 4-5 | 4-5 | 3-6 | 5-4 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-6 | 5-4 | 6-3 | 6-3 | 4-5 | 6-3 | 4-5 | 4-5 | 4-5 | 7-2 | 3-6 | 6-3 | 4-5 | 8-1 | 4-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-3 | 5-4 | 7-2 | 4-5 | 1-8 | 6-3 | 3-6 | 6-3 | 1-8 | 7-2 | 5-4 | 4-5 | 5-4 | 4-5 | 5-4 |
| 14. The Martyrs | 2-7 | 6-3 | 7-2 | 5-4 | 2-7 | 6-3 | 0-9 | 3-6 | 2-7 | 0-9 | 5-4 | 0-9 | 1-8 | 4-5 | 3-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 6-3 | 6-3 | 8-1 | 2-7 | 2-7 | 3-6 | 6-3 | 3-6 | 4-5 | 5-4 | 5-4 | 2-7 | 5-4 | 3-6 |
