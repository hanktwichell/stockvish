# Metagross v0.3 against Tyranitar v1.14, open sheets

**Metagross 930-1095 Tyranitar** (45.9% ± 2.2 for Metagross, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Metagross 59-76 (43.7%)
- With Metagross as player 1: Metagross 515-610 (45.8%)
- With Tyranitar as player 1: Metagross 415-485 (46.1%)
- 9.5 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at team preview for both,
> without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 beat Metagross v0.3 with open sheets**, by about 28 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   still leaves Tyranitar ahead: Metagross gets 41.5% to 49.2%. Tyranitar won 375 of the 675 sets.
> - **Tyranitar v1.14 did about as well as v1.13**, which won 55.5% of the same pairings against the same Metagross (`../metagross13/`): 1.4 points less for v1.14, ± 2.7, which is within chance.
>   Its two other matches with open sheets say the same: 0.2 points better against Dragonite v1.14.1 (`../tyranitar36/`) and 0.5 worse against Salamence v1.6 (`../tyranitar34/`).
> - **Metagross v0.3 is made for closed sheets.** With open ones it plays without any memory. v0.4 would play as v0.3 did here but for a repair, so v0.3 played, as against v1.13.
> - Tyranitar remembers the earlier games of a set, but did no better in second and third games than in first games (0.0 points, ± 4.4).
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves and previews go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (111,620 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross18/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Metagross 300-375 Tyranitar** in sets (44.4% ± 3.6). All three games of a set are played, whatever the score.

| Game of the set | Metagross |
|---|---|
| 1 | 310-365 (45.9%) |
| 2 | 295-380 (43.7%) |
| 3 | 325-350 (48.1%) |

## Trouble

- Metagross, 25,065 decisions: none
- Tyranitar, 24,871 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 61-74 (45%) | 75-60 (56%) | -10 |
| 2 | Team A (run5 built-02) | 57-78 (42%) | 66-69 (49%) | -7 |
| 3 | Team B (run3 built-02) | 41-94 (30%) | 64-71 (47%) | -17 |
| 4 | Team A-Volcarona (run6 built-04) | 57-78 (42%) | 66-69 (49%) | -7 |
| 5 | Mega Floette Goodstuff | 80-55 (59%) | 82-53 (61%) | -1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 48-87 (36%) | 67-68 (50%) | -14 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 83-52 (61%) | 84-51 (62%) | -1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 58-77 (43%) | 60-75 (44%) | -1 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 73-62 (54%) | 86-49 (64%) | -10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 57-78 (42%) | 79-56 (59%) | -16 |
| 11 | Mega Tyranitar Sand | 73-62 (54%) | 70-65 (52%) | +2 |
| 12 | Mega Floette Goodstuff (Kingambit) | 81-54 (60%) | 79-56 (59%) | +1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 76-59 (56%) | 90-45 (67%) | -10 |
| 14 | The Martyrs | 24-111 (18%) | 50-85 (37%) | -19 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 61-74 (45%) | 77-58 (57%) | -12 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-4 | 5-4 | 6-3 | 3-6 | 4-5 | 3-6 | 5-4 | 3-6 | 2-7 | 3-6 | 3-6 | 3-6 | 6-3 | 3-6 | 7-2 |
| 2. Team A (run5 built-02) | 4-5 | 5-4 | 4-5 | 4-5 | 1-8 | 3-6 | 3-6 | 8-1 | 2-7 | 2-7 | 6-3 | 5-4 | 2-7 | 6-3 | 2-7 |
| 3. Team B (run3 built-02) | 2-7 | 5-4 | 3-6 | 5-4 | 2-7 | 0-9 | 2-7 | 6-3 | 7-2 | 1-8 | 2-7 | 1-8 | 2-7 | 0-9 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 5-4 | 5-4 | 3-6 | 4-5 | 4-5 | 1-8 | 5-4 | 1-8 | 5-4 | 4-5 | 6-3 | 2-7 | 4-5 | 3-6 |
| 5. Mega Floette Goodstuff | 5-4 | 5-4 | 6-3 | 7-2 | 3-6 | 8-1 | 4-5 | 5-4 | 1-8 | 9-0 | 5-4 | 7-2 | 3-6 | 6-3 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-6 | 5-4 | 7-2 | 6-3 | 0-9 | 7-2 | 1-8 | 4-5 | 4-5 | 1-8 | 3-6 | 2-7 | 1-8 | 3-6 | 1-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-5 | 3-6 | 5-4 | 5-4 | 6-3 | 5-4 | 5-4 | 7-2 | 3-6 | 7-2 | 7-2 | 6-3 | 7-2 | 8-1 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-6 | 2-7 | 4-5 | 3-6 | 5-4 | 5-4 | 2-7 | 5-4 | 4-5 | 3-6 | 4-5 | 7-2 | 3-6 | 6-3 | 2-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 6-3 | 5-4 | 6-3 | 6-3 | 2-7 | 5-4 | 6-3 | 5-4 | 4-5 | 4-5 | 7-2 | 3-6 | 6-3 | 2-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 3-6 | 2-7 | 4-5 | 1-8 | 5-4 | 3-6 | 4-5 | 5-4 | 4-5 | 6-3 | 3-6 | 0-9 | 8-1 | 5-4 |
| 11. Mega Tyranitar Sand | 2-7 | 6-3 | 6-3 | 4-5 | 6-3 | 8-1 | 6-3 | 5-4 | 3-6 | 4-5 | 3-6 | 3-6 | 4-5 | 7-2 | 6-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 7-2 | 5-4 | 5-4 | 5-4 | 5-4 | 7-2 | 2-7 | 4-5 | 4-5 | 8-1 | 5-4 | 2-7 | 8-1 | 9-0 | 5-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 7-2 | 6-3 | 6-3 | 2-7 | 5-4 | 4-5 | 7-2 | 5-4 | 4-5 | 6-3 | 2-7 | 2-7 | 9-0 | 6-3 |
| 14. The Martyrs | 1-8 | 2-7 | 2-7 | 2-7 | 1-8 | 3-6 | 4-5 | 2-7 | 0-9 | 1-8 | 1-8 | 0-9 | 1-8 | 3-6 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-5 | 5-4 | 5-4 | 6-3 | 7-2 | 3-6 | 4-5 | 4-5 | 3-6 | 0-9 | 6-3 | 2-7 | 1-8 | 7-2 | 4-5 |
