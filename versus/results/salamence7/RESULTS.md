# Dragonite v1.8 against Salamence v1.1, open sheets

**Dragonite 895-1130 Salamence** (44.2% ± 2.5 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 62-73 (45.9%)
- With Dragonite as player 1: Dragonite 490-635 (43.6%)
- With Salamence as player 1: Dragonite 405-495 (45.0%)
- 8.2 turns a game

> Played December 25, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.1 is clearly stronger with open sheets**: about 41 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 39.8% to 48.4%, so it should hold for other teams too.
> - **Salamence v1.1 did about as well as v1.0.** The same Dragonite won 42.8% of the same pairings against v1.0 (`../salamence3/`), 1.4 points less than
>   here (± 2.9). That fits Salamence's own tests, which show no gain in strength.
> - Pooled with the match against v1.0, Salamence leads 2,288-1,762 (56.5%).
> - **Only Dragonite remembers the set's earlier games.** It won 43.3% of first games and 44.7% of second and third games (+1.4 points ± 4.3): no clear gain.
>   Salamence doesn't read the natures on the sheet either.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (101,000 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence7/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 282-393 Salamence** in sets (41.8% ± 3.8). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 292-383 (43.3%) |
| 2 | 289-386 (42.8%) |
| 3 | 314-361 (46.5%) |

## Trouble

- Dragonite, 22,382 decisions: none
- Salamence, 22,332 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 67-68 (50%) | 80-55 (59%) | -10 |
| 2 | Team A (run5 built-02) | 50-85 (37%) | 66-69 (49%) | -12 |
| 3 | Team B (run3 built-02) | 51-84 (38%) | 55-80 (41%) | -3 |
| 4 | Team A-Volcarona (run6 built-04) | 42-93 (31%) | 69-66 (51%) | -20 |
| 5 | Mega Floette Goodstuff | 70-65 (52%) | 71-64 (53%) | -1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 57-78 (42%) | 69-66 (51%) | -9 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 81-54 (60%) | 92-43 (68%) | -8 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 46-89 (34%) | 76-59 (56%) | -22 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 60-75 (44%) | 82-53 (61%) | -16 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 64-71 (47%) | 76-59 (56%) | -9 |
| 11 | Mega Tyranitar Sand | 66-69 (49%) | 82-53 (61%) | -12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 74-61 (55%) | 91-44 (67%) | -13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 83-52 (61%) | 88-47 (65%) | -4 |
| 14 | The Martyrs | 36-99 (27%) | 47-88 (35%) | -8 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 48-87 (36%) | 86-49 (64%) | -28 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-1 | 7-2 | 6-3 | 2-7 | 4-5 | 5-4 | 1-8 | 2-7 | 2-7 | 3-6 | 6-3 | 4-5 | 4-5 | 8-1 | 5-4 |
| 2. Team A (run5 built-02) | 4-5 | 6-3 | 4-5 | 3-6 | 2-7 | 5-4 | 4-5 | 0-9 | 3-6 | 3-6 | 3-6 | 4-5 | 3-6 | 5-4 | 1-8 |
| 3. Team B (run3 built-02) | 2-7 | 5-4 | 3-6 | 5-4 | 3-6 | 1-8 | 2-7 | 3-6 | 7-2 | 2-7 | 5-4 | 3-6 | 5-4 | 4-5 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 3-6 | 4-5 | 2-7 | 3-6 | 0-9 | 1-8 | 5-4 | 2-7 | 5-4 | 2-7 | 1-8 | 4-5 | 5-4 | 3-6 |
| 5. Mega Floette Goodstuff | 3-6 | 5-4 | 7-2 | 6-3 | 4-5 | 7-2 | 1-8 | 6-3 | 3-6 | 6-3 | 3-6 | 4-5 | 5-4 | 7-2 | 3-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 4-5 | 8-1 | 4-5 | 3-6 | 3-6 | 0-9 | 6-3 | 5-4 | 3-6 | 3-6 | 3-6 | 2-7 | 5-4 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 3-6 | 6-3 | 5-4 | 4-5 | 3-6 | 4-5 | 9-0 | 4-5 | 9-0 | 5-4 | 3-6 | 4-5 | 8-1 | 8-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-6 | 3-6 | 4-5 | 6-3 | 5-4 | 4-5 | 1-8 | 3-6 | 1-8 | 2-7 | 3-6 | 2-7 | 2-7 | 4-5 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 3-6 | 5-4 | 4-5 | 6-3 | 3-6 | 4-5 | 4-5 | 4-5 | 4-5 | 2-7 | 6-3 | 4-5 | 2-7 | 3-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-7 | 8-1 | 5-4 | 4-5 | 3-6 | 7-2 | 2-7 | 3-6 | 6-3 | 4-5 | 4-5 | 1-8 | 1-8 | 8-1 | 6-3 |
| 11. Mega Tyranitar Sand | 5-4 | 4-5 | 7-2 | 4-5 | 7-2 | 4-5 | 6-3 | 6-3 | 4-5 | 1-8 | 4-5 | 0-9 | 6-3 | 6-3 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-7 | 6-3 | 5-4 | 6-3 | 7-2 | 8-1 | 6-3 | 4-5 | 2-7 | 9-0 | 2-7 | 4-5 | 1-8 | 9-0 | 3-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 5-4 | 6-3 | 8-1 | 6-3 | 6-3 | 5-4 | 4-5 | 7-2 | 7-2 | 3-6 | 5-4 | 6-3 | 7-2 | 5-4 |
| 14. The Martyrs | 4-5 | 2-7 | 8-1 | 5-4 | 1-8 | 4-5 | 1-8 | 2-7 | 1-8 | 0-9 | 2-7 | 1-8 | 0-9 | 5-4 | 0-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-8 | 5-4 | 2-7 | 2-7 | 6-3 | 6-3 | 5-4 | 2-7 | 2-7 | 1-8 | 6-3 | 3-6 | 0-9 | 5-4 | 2-7 |
