# Dragonite v1.16 against Tyranitar v1.14, open sheets

**Dragonite 1102-923 Tyranitar** (54.4% ± 1.9 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 73-62 (54.1%)
- With Dragonite as player 1: Dragonite 621-504 (55.2%)
- With Tyranitar as player 1: Dragonite 481-419 (53.4%)
- 9.3 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both. At team preview Tyranitar has 8 s,
> and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.16 beat Tyranitar v1.14 with open sheets**: 1,102 games to 923, about 31 rating points, and 370 sets to 305. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 51.3% to 57.5%, so it should hold for other teams too.
> - **It did better than Dragonite v1.14.1**, which won 50.5% of the same pairings against the same Tyranitar with the same settings (`../tyranitar36/`): 3.9 points more, ± 2.9.
>   With other teams it could be anything from 1.2 points worse to 6.7 better. What changed is the battle network in Salamence v1.7's program, which makes all of its choices.
> - In Dragonite's own test v1.16 won 621-579 (51.8%) against v1.14.1 with open sheets, so the gain may be smaller than it looks here.
> - Dragonite did 3.9 points worse (± 4.0) in second and third games (53.1%) than in first games (57.0%). Both remember the earlier games of a set. That is at the edge of chance.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - In 8 games of the 2,025 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (109,640 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar39/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 370-305 Tyranitar** in sets (54.8% ± 3.1). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 385-290 (57.0%) |
| 2 | 363-312 (53.8%) |
| 3 | 354-321 (52.4%) |

## Trouble

- Dragonite, 24,430 decisions: none
- Tyranitar, 24,533 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 78-57 (58%) | 69-66 (51%) | +7 |
| 2 | Team A (run5 built-02) | 53-82 (39%) | 55-80 (41%) | -1 |
| 3 | Team B (run3 built-02) | 57-78 (42%) | 38-97 (28%) | +14 |
| 4 | Team A-Volcarona (run6 built-04) | 59-76 (44%) | 49-86 (36%) | +7 |
| 5 | Mega Floette Goodstuff | 85-50 (63%) | 62-73 (46%) | +17 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 67-68 (50%) | 59-76 (44%) | +6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 83-52 (61%) | 72-63 (53%) | +8 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 68-67 (50%) | 59-76 (44%) | +7 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 91-44 (67%) | 72-63 (53%) | +14 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 79-56 (59%) | 70-65 (52%) | +7 |
| 11 | Mega Tyranitar Sand | 83-52 (61%) | 65-70 (48%) | +13 |
| 12 | Mega Floette Goodstuff (Kingambit) | 91-44 (67%) | 75-60 (56%) | +12 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 87-48 (64%) | 78-57 (58%) | +7 |
| 14 | The Martyrs | 47-88 (35%) | 30-105 (22%) | +13 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 74-61 (55%) | 70-65 (52%) | +3 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-2 | 6-3 | 8-1 | 7-2 | 6-3 | 4-5 | 2-7 | 5-4 | 5-4 | 3-6 | 2-7 | 4-5 | 4-5 | 8-1 | 7-2 |
| 2. Team A (run5 built-02) | 5-4 | 3-6 | 5-4 | 5-4 | 2-7 | 2-7 | 3-6 | 2-7 | 3-6 | 5-4 | 3-6 | 4-5 | 2-7 | 6-3 | 3-6 |
| 3. Team B (run3 built-02) | 3-6 | 7-2 | 7-2 | 5-4 | 2-7 | 1-8 | 2-7 | 5-4 | 7-2 | 4-5 | 3-6 | 4-5 | 1-8 | 4-5 | 2-7 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 5-4 | 6-3 | 6-3 | 6-3 | 5-4 | 4-5 | 2-7 | 2-7 | 3-6 | 4-5 | 4-5 | 2-7 | 7-2 | 1-8 |
| 5. Mega Floette Goodstuff | 4-5 | 6-3 | 7-2 | 5-4 | 5-4 | 8-1 | 5-4 | 3-6 | 5-4 | 7-2 | 3-6 | 8-1 | 4-5 | 9-0 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-2 | 4-5 | 8-1 | 7-2 | 2-7 | 4-5 | 5-4 | 5-4 | 5-4 | 3-6 | 3-6 | 1-8 | 3-6 | 6-3 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-6 | 2-7 | 7-2 | 4-5 | 6-3 | 5-4 | 6-3 | 7-2 | 8-1 | 6-3 | 6-3 | 3-6 | 8-1 | 7-2 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 5-4 | 4-5 | 6-3 | 8-1 | 7-2 | 2-7 | 4-5 | 4-5 | 4-5 | 3-6 | 6-3 | 2-7 | 5-4 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-2 | 7-2 | 5-4 | 8-1 | 8-1 | 5-4 | 6-3 | 6-3 | 2-7 | 2-7 | 8-1 | 5-4 | 7-2 | 8-1 | 7-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-7 | 5-4 | 6-3 | 6-3 | 4-5 | 7-2 | 4-5 | 5-4 | 5-4 | 5-4 | 9-0 | 4-5 | 1-8 | 9-0 | 7-2 |
| 11. Mega Tyranitar Sand | 5-4 | 5-4 | 9-0 | 6-3 | 5-4 | 6-3 | 6-3 | 8-1 | 4-5 | 3-6 | 6-3 | 6-3 | 4-5 | 6-3 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-3 | 5-4 | 8-1 | 5-4 | 6-3 | 8-1 | 6-3 | 4-5 | 2-7 | 6-3 | 6-3 | 6-3 | 8-1 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 9-0 | 6-3 | 4-5 | 7-2 | 6-3 | 3-6 | 8-1 | 4-5 | 8-1 | 6-3 | 2-7 | 5-4 | 9-0 | 7-2 |
| 14. The Martyrs | 3-6 | 3-6 | 7-2 | 3-6 | 2-7 | 5-4 | 5-4 | 3-6 | 3-6 | 2-7 | 3-6 | 0-9 | 2-7 | 5-4 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-5 | 8-1 | 4-5 | 9-0 | 4-5 | 3-6 | 4-5 | 9-0 | 4-5 | 4-5 | 5-4 | 3-6 | 4-5 | 7-2 | 2-7 |
