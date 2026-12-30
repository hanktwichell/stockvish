# Salamence v1.6 against Metagross v0.3, open sheets

**Salamence 1132-893 Metagross** (55.9% ± 2.0 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 74-61 (54.8%)
- With Salamence as player 1: Salamence 648-477 (57.6%)
- With Metagross as player 1: Salamence 484-416 (53.8%)
- 9.1 turns a game

> Played December 30, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move, and at team preview 8 s for both,
> with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 beat Metagross v0.3 with open sheets**, by about 41 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   still leaves Salamence ahead: 52.4% to 58.8%. It won 392 of the 675 sets.
> - **Metagross v0.3 is made for closed sheets.** With open ones it plays without any memory, its project hasn't tested it there, and the ladder still has v0.2.
> - Salamence remembers the earlier games of a set. It did 3.0 points better (± 4.5) in second and third games than in first games, which is within chance.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Salamence's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - Metagross v0.2 won 47.2% against Salamence v1.4 (`../metagross2/`), with AMX. The conditions differ, so the two results don't compare versions.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (108,768 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross11/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Salamence 392-283 Metagross** in sets (58.1% ± 3.3). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 364-311 (53.9%) |
| 2 | 387-288 (57.3%) |
| 3 | 381-294 (56.4%) |

## Trouble

- Salamence, 24,118 decisions: none
- Metagross, 24,237 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 95-40 (70%) | 71-64 (53%) | +18 |
| 2 | Team A (run5 built-02) | 71-64 (53%) | 55-80 (41%) | +12 |
| 3 | Team B (run3 built-02) | 62-73 (46%) | 41-94 (30%) | +16 |
| 4 | Team A-Volcarona (run6 built-04) | 62-73 (46%) | 46-89 (34%) | +12 |
| 5 | Mega Floette Goodstuff | 92-43 (68%) | 67-68 (50%) | +19 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 73-62 (54%) | 60-75 (44%) | +10 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 86-49 (64%) | 67-68 (50%) | +14 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 63-72 (47%) | 43-92 (32%) | +15 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 88-47 (65%) | 64-71 (47%) | +18 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 70-65 (52%) | 57-78 (42%) | +10 |
| 11 | Mega Tyranitar Sand | 76-59 (56%) | 65-70 (48%) | +8 |
| 12 | Mega Floette Goodstuff (Kingambit) | 84-51 (62%) | 78-57 (58%) | +4 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 89-46 (66%) | 79-56 (59%) | +7 |
| 14 | The Martyrs | 38-97 (28%) | 37-98 (27%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 83-52 (61%) | 63-72 (47%) | +15 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-2 | 6-3 | 9-0 | 4-5 | 6-3 | 5-4 | 8-1 | 6-3 | 1-8 | 7-2 | 7-2 | 7-2 | 8-1 | 8-1 | 6-3 |
| 2. Team A (run5 built-02) | 3-6 | 7-2 | 6-3 | 6-3 | 5-4 | 6-3 | 3-6 | 6-3 | 5-4 | 7-2 | 5-4 | 4-5 | 2-7 | 4-5 | 2-7 |
| 3. Team B (run3 built-02) | 1-8 | 6-3 | 5-4 | 5-4 | 2-7 | 2-7 | 3-6 | 7-2 | 5-4 | 6-3 | 3-6 | 4-5 | 4-5 | 3-6 | 6-3 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 7-2 | 4-5 | 4-5 | 5-4 | 2-7 | 5-4 | 3-6 | 3-6 | 4-5 | 2-7 | 2-7 | 5-4 | 8-1 | 3-6 |
| 5. Mega Floette Goodstuff | 4-5 | 4-5 | 9-0 | 5-4 | 5-4 | 7-2 | 7-2 | 6-3 | 6-3 | 7-2 | 5-4 | 5-4 | 7-2 | 9-0 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-2 | 6-3 | 8-1 | 7-2 | 4-5 | 4-5 | 5-4 | 5-4 | 7-2 | 3-6 | 4-5 | 1-8 | 3-6 | 4-5 | 5-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-6 | 6-3 | 8-1 | 7-2 | 8-1 | 7-2 | 7-2 | 7-2 | 4-5 | 7-2 | 3-6 | 5-4 | 4-5 | 8-1 | 2-7 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-5 | 5-4 | 5-4 | 6-3 | 5-4 | 5-4 | 3-6 | 3-6 | 5-4 | 2-7 | 2-7 | 4-5 | 5-4 | 4-5 | 5-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 3-6 | 4-5 | 8-1 | 7-2 | 4-5 | 4-5 | 7-2 | 3-6 | 6-3 | 8-1 | 5-4 | 6-3 | 9-0 | 8-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 3-6 | 6-3 | 7-2 | 2-7 | 6-3 | 2-7 | 6-3 | 7-2 | 6-3 | 5-4 | 3-6 | 0-9 | 8-1 | 5-4 |
| 11. Mega Tyranitar Sand | 6-3 | 5-4 | 8-1 | 7-2 | 5-4 | 4-5 | 5-4 | 7-2 | 5-4 | 3-6 | 6-3 | 5-4 | 2-7 | 7-2 | 1-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 6-3 | 5-4 | 5-4 | 5-4 | 8-1 | 6-3 | 8-1 | 2-7 | 6-3 | 3-6 | 5-4 | 5-4 | 9-0 | 7-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 5-4 | 5-4 | 7-2 | 5-4 | 5-4 | 6-3 | 9-0 | 7-2 | 7-2 | 7-2 | 3-6 | 4-5 | 9-0 | 6-3 |
| 14. The Martyrs | 3-6 | 4-5 | 6-3 | 2-7 | 1-8 | 3-6 | 0-9 | 3-6 | 3-6 | 0-9 | 4-5 | 0-9 | 1-8 | 3-6 | 5-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 7-2 | 6-3 | 9-0 | 3-6 | 7-2 | 4-5 | 9-0 | 8-1 | 7-2 | 6-3 | 4-5 | 0-9 | 5-4 | 5-4 |
