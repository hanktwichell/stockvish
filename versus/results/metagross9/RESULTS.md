# Dragonite v1.14.1 against Metagross v0.3, open sheets

**Dragonite 1135-890 Metagross** (56.0% ± 2.3 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 72-63 (53.3%)
- With Dragonite as player 1: Dragonite 620-505 (55.1%)
- With Metagross as player 1: Dragonite 515-385 (57.2%)
- 9.1 turns a game

> Played December 30, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move, and at team preview 8 s for both,
> with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14.1 beat Metagross v0.3 with open sheets**, by about 42 rating points a game. Drawing the 15 teams afresh, as if from a larger pool,
>   still leaves Dragonite ahead: 51.3% to 60.3%. It won 389 of the 675 sets.
> - Salamence v1.6 did the same against Metagross v0.3: 55.9% (`../metagross11/`). Its program, with Dragonite's patch, makes all of Dragonite v1.14.1's choices, so that is no surprise.
> - **Metagross v0.3 is made for closed sheets.** With open ones it plays without any memory, its project hasn't tested it there, and the ladder still has v0.2.
> - Dragonite remembers the earlier games of a set. It did 0.7 points better (± 4.3) in second and third games than in first games, which is within chance.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (108,872 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross9/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 389-286 Metagross** in sets (57.6% ± 3.4). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 375-300 (55.6%) |
| 2 | 390-285 (57.8%) |
| 3 | 370-305 (54.8%) |

## Trouble

- Dragonite, 24,201 decisions: none
- Metagross, 24,221 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 84-51 (62%) | 74-61 (55%) | +7 |
| 2 | Team A (run5 built-02) | 72-63 (53%) | 44-91 (33%) | +21 |
| 3 | Team B (run3 built-02) | 49-86 (36%) | 42-93 (31%) | +5 |
| 4 | Team A-Volcarona (run6 built-04) | 69-66 (51%) | 54-81 (40%) | +11 |
| 5 | Mega Floette Goodstuff | 84-51 (62%) | 81-54 (60%) | +2 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 71-64 (53%) | 60-75 (44%) | +8 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 84-51 (62%) | 74-61 (55%) | +7 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 69-66 (51%) | 47-88 (35%) | +16 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 81-54 (60%) | 61-74 (45%) | +15 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 80-55 (59%) | 53-82 (39%) | +20 |
| 11 | Mega Tyranitar Sand | 73-62 (54%) | 75-60 (56%) | -1 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-41 (70%) | 55-80 (41%) | +29 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 97-38 (72%) | 64-71 (47%) | +24 |
| 14 | The Martyrs | 46-89 (34%) | 44-91 (33%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 82-53 (61%) | 62-73 (46%) | +15 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-3 | 9-0 | 7-2 | 3-6 | 5-4 | 3-6 | 5-4 | 6-3 | 4-5 | 5-4 | 4-5 | 7-2 | 6-3 | 8-1 | 6-3 |
| 2. Team A (run5 built-02) | 3-6 | 3-6 | 5-4 | 9-0 | 3-6 | 6-3 | 5-4 | 4-5 | 5-4 | 6-3 | 2-7 | 6-3 | 6-3 | 6-3 | 3-6 |
| 3. Team B (run3 built-02) | 1-8 | 8-1 | 3-6 | 1-8 | 3-6 | 0-9 | 1-8 | 6-3 | 7-2 | 4-5 | 5-4 | 2-7 | 3-6 | 2-7 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 6-3 | 8-1 | 4-5 | 3-6 | 4-5 | 2-7 | 4-5 | 6-3 | 5-4 | 5-4 | 4-5 | 5-4 | 5-4 | 3-6 | 5-4 |
| 5. Mega Floette Goodstuff | 4-5 | 6-3 | 7-2 | 7-2 | 5-4 | 7-2 | 5-4 | 3-6 | 4-5 | 6-3 | 1-8 | 6-3 | 9-0 | 8-1 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 5-4 | 8-1 | 7-2 | 0-9 | 6-3 | 2-7 | 3-6 | 5-4 | 8-1 | 4-5 | 3-6 | 1-8 | 7-2 | 8-1 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 5-4 | 5-4 | 3-6 | 3-6 | 9-0 | 6-3 | 7-2 | 4-5 | 8-1 | 6-3 | 8-1 | 7-2 | 6-3 | 2-7 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 7-2 | 5-4 | 6-3 | 4-5 | 5-4 | 5-4 | 4-5 | 5-4 | 3-6 | 5-4 | 4-5 | 3-6 | 5-4 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-5 | 6-3 | 4-5 | 7-2 | 5-4 | 4-5 | 7-2 | 8-1 | 5-4 | 4-5 | 3-6 | 7-2 | 6-3 | 8-1 | 3-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 7-2 | 8-1 | 2-7 | 1-8 | 5-4 | 4-5 | 8-1 | 5-4 | 6-3 | 1-8 | 5-4 | 6-3 | 9-0 | 7-2 |
| 11. Mega Tyranitar Sand | 3-6 | 4-5 | 8-1 | 3-6 | 6-3 | 5-4 | 2-7 | 5-4 | 7-2 | 5-4 | 6-3 | 9-0 | 3-6 | 3-6 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-6 | 6-3 | 8-1 | 9-0 | 5-4 | 6-3 | 4-5 | 9-0 | 3-6 | 8-1 | 5-4 | 5-4 | 5-4 | 9-0 | 9-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 5-4 | 8-1 | 7-2 | 7-2 | 9-0 | 3-6 | 7-2 | 5-4 | 7-2 | 6-3 | 7-2 | 7-2 | 8-1 | 8-1 |
| 14. The Martyrs | 3-6 | 4-5 | 6-3 | 5-4 | 1-8 | 4-5 | 3-6 | 4-5 | 4-5 | 1-8 | 4-5 | 0-9 | 2-7 | 3-6 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-4 | 8-1 | 7-2 | 9-0 | 2-7 | 4-5 | 5-4 | 8-1 | 6-3 | 6-3 | 4-5 | 6-3 | 2-7 | 6-3 | 4-5 |
