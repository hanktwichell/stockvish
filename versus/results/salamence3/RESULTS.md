# Dragonite v1.8 against Salamence v1.0, open sheets

**Dragonite 867-1158 Salamence** (42.8% ± 2.3 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 67-68 (49.6%)
- With Dragonite as player 1: Dragonite 489-636 (43.5%)
- With Salamence as player 1: Dragonite 378-522 (42.0%)
- 8.2 turns a game

> Played December 24 and 25, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.0 is clearly stronger with open sheets**: about 50 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 38.8% to 48.3%, so it should hold for other teams too.
> - With closed sheets Dragonite v1.7 was level with Salamence on the same pairings, 50.4% (`../salamence1/`). Dragonite did 7.6 points worse here (± 3.3).
>   Besides the sheets, the version (v1.8, meant to play like v1.7 with closed sheets) and what Dragonite could remember differ between the two.
> - Dragonite does about as well as Salamence when both have the same team in one game, 67-68, but that is only 135 games.
> - **Only Dragonite remembers the set's earlier games.** It won 41.3% of first games and 43.6% of second and third games (+2.2 points ± 4.4): no clear gain.
>   Salamence doesn't read the natures on the sheet either.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (100,488 checks), and neither engine ever needed its fallback.
> - The machine restarted once, after 980 games. The match went on from there with the memories as they were.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence3/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 270-405 Salamence** in sets (40.0% ± 3.4). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 279-396 (41.3%) |
| 2 | 294-381 (43.6%) |
| 3 | 294-381 (43.6%) |

## Trouble

- Dragonite, 22,295 decisions: none
- Salamence, 22,211 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 65-70 (48%) | 84-51 (62%) | -14 |
| 2 | Team A (run5 built-02) | 46-89 (34%) | 72-63 (53%) | -19 |
| 3 | Team B (run3 built-02) | 29-106 (21%) | 56-79 (41%) | -20 |
| 4 | Team A-Volcarona (run6 built-04) | 48-87 (36%) | 61-74 (45%) | -10 |
| 5 | Mega Floette Goodstuff | 75-60 (56%) | 82-53 (61%) | -5 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 50-85 (37%) | 69-66 (51%) | -14 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 88-47 (65%) | 88-47 (65%) | +0 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 46-89 (34%) | 82-53 (61%) | -27 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 64-71 (47%) | 88-47 (65%) | -18 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 62-73 (46%) | 91-44 (67%) | -21 |
| 11 | Mega Tyranitar Sand | 61-74 (45%) | 81-54 (60%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 72-63 (53%) | 89-46 (66%) | -13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 69-66 (51%) | 84-51 (62%) | -11 |
| 14 | The Martyrs | 46-89 (34%) | 48-87 (36%) | -1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 46-89 (34%) | 83-52 (61%) | -27 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-5 | 4-5 | 6-3 | 5-4 | 2-7 | 6-3 | 5-4 | 1-8 | 3-6 | 2-7 | 5-4 | 5-4 | 6-3 | 7-2 | 4-5 |
| 2. Team A (run5 built-02) | 1-8 | 4-5 | 4-5 | 5-4 | 4-5 | 2-7 | 2-7 | 1-8 | 3-6 | 6-3 | 1-8 | 4-5 | 3-6 | 3-6 | 3-6 |
| 3. Team B (run3 built-02) | 1-8 | 3-6 | 2-7 | 3-6 | 1-8 | 0-9 | 0-9 | 1-8 | 4-5 | 1-8 | 2-7 | 3-6 | 3-6 | 3-6 | 2-7 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 3-6 | 2-7 | 7-2 | 3-6 | 1-8 | 6-3 | 4-5 | 2-7 | 2-7 | 2-7 | 3-6 | 2-7 | 7-2 | 2-7 |
| 5. Mega Floette Goodstuff | 5-4 | 3-6 | 6-3 | 4-5 | 5-4 | 6-3 | 6-3 | 3-6 | 1-8 | 7-2 | 6-3 | 7-2 | 3-6 | 9-0 | 4-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 2-7 | 3-6 | 9-0 | 6-3 | 0-9 | 6-3 | 1-8 | 5-4 | 3-6 | 2-7 | 3-6 | 2-7 | 1-8 | 4-5 | 3-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 2-7 | 6-3 | 8-1 | 3-6 | 6-3 | 7-2 | 9-0 | 6-3 | 5-4 | 4-5 | 5-4 | 4-5 | 8-1 | 7-2 | 8-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 1-8 | 7-2 | 6-3 | 5-4 | 4-5 | 0-9 | 2-7 | 3-6 | 0-9 | 2-7 | 3-6 | 1-8 | 4-5 | 2-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-4 | 6-3 | 4-5 | 7-2 | 4-5 | 1-8 | 5-4 | 2-7 | 3-6 | 2-7 | 5-4 | 5-4 | 6-3 | 4-5 | 5-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-6 | 5-4 | 6-3 | 5-4 | 2-7 | 5-4 | 4-5 | 8-1 | 6-3 | 2-7 | 6-3 | 0-9 | 0-9 | 8-1 | 2-7 |
| 11. Mega Tyranitar Sand | 5-4 | 6-3 | 6-3 | 5-4 | 4-5 | 7-2 | 2-7 | 4-5 | 2-7 | 4-5 | 5-4 | 2-7 | 3-6 | 5-4 | 1-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 5-4 | 8-1 | 5-4 | 7-2 | 6-3 | 1-8 | 3-6 | 4-5 | 4-5 | 0-9 | 5-4 | 5-4 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 8-1 | 1-8 | 6-3 | 3-6 | 5-4 | 4-5 | 4-5 | 3-6 | 5-4 | 5-4 | 2-7 | 5-4 | 7-2 | 6-3 |
| 14. The Martyrs | 4-5 | 2-7 | 7-2 | 3-6 | 3-6 | 6-3 | 0-9 | 4-5 | 5-4 | 0-9 | 4-5 | 0-9 | 2-7 | 5-4 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 4-5 | 3-6 | 4-5 | 4-5 | 4-5 | 2-7 | 5-4 | 0-9 | 3-6 | 3-6 | 1-8 | 3-6 | 5-4 | 3-6 |
