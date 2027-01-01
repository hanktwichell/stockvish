# Salamence v1.7 against Metagross v0.3, open sheets

**Salamence 1155-870 Metagross** (57.0% ± 1.9 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 77-58 (57.0%)
- With Salamence as player 1: Salamence 647-478 (57.5%)
- With Metagross as player 1: Salamence 508-392 (56.4%)
- 9.1 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at team preview for both,
> with Salamence's preview stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is clearly stronger than Metagross v0.3 with open sheets**: 1,155 games to 870, about 49 rating points, and 392 sets to 283. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Salamence anything from 53.7% to 60.6%, so it should hold for other teams too.
> - **v1.7 shows no clear gain on v1.6**, which won 55.9% of the same pairings against the same Metagross with the same settings (`../metagross11/`): 1.1 points more, ± 2.7, which is within chance.
> - Dragonite v1.16, which plays with the same program, did much the same: 58.2% (`../metagross21/`).
> - **Metagross v0.3 is made for closed sheets.** With open ones it plays without any memory.
> - Salamence remembers the earlier games of a set. It did 2.4 points better (± 4.3) in second and third games than in first games, which is within chance.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. Moves still go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (109,336 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross22/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Salamence 392-283 Metagross** in sets (58.1% ± 3.4). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 374-301 (55.4%) |
| 2 | 388-287 (57.5%) |
| 3 | 393-282 (58.2%) |

## Trouble

- Salamence, 24,190 decisions: none
- Metagross, 24,409 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 79-56 (59%) | 60-75 (44%) | +14 |
| 2 | Team A (run5 built-02) | 74-61 (55%) | 52-83 (39%) | +16 |
| 3 | Team B (run3 built-02) | 54-81 (40%) | 37-98 (27%) | +13 |
| 4 | Team A-Volcarona (run6 built-04) | 60-75 (44%) | 45-90 (33%) | +11 |
| 5 | Mega Floette Goodstuff | 85-50 (63%) | 70-65 (52%) | +11 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 75-60 (56%) | 42-93 (31%) | +24 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 87-48 (64%) | 82-53 (61%) | +4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 71-64 (53%) | 58-77 (43%) | +10 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 89-46 (66%) | 77-58 (57%) | +9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 89-46 (66%) | 61-74 (45%) | +21 |
| 11 | Mega Tyranitar Sand | 84-51 (62%) | 66-69 (49%) | +13 |
| 12 | Mega Floette Goodstuff (Kingambit) | 86-49 (64%) | 70-65 (52%) | +12 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 85-50 (63%) | 75-60 (56%) | +7 |
| 14 | The Martyrs | 54-81 (40%) | 23-112 (17%) | +23 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 83-52 (61%) | 52-83 (39%) | +23 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-2 | 6-3 | 6-3 | 3-6 | 8-1 | 5-4 | 5-4 | 3-6 | 2-7 | 4-5 | 5-4 | 5-4 | 6-3 | 8-1 | 6-3 |
| 2. Team A (run5 built-02) | 4-5 | 5-4 | 5-4 | 6-3 | 7-2 | 6-3 | 5-4 | 3-6 | 2-7 | 6-3 | 4-5 | 6-3 | 4-5 | 8-1 | 3-6 |
| 3. Team B (run3 built-02) | 3-6 | 6-3 | 5-4 | 5-4 | 4-5 | 0-9 | 0-9 | 8-1 | 4-5 | 4-5 | 1-8 | 3-6 | 3-6 | 4-5 | 4-5 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 4-5 | 5-4 | 3-6 | 4-5 | 3-6 | 5-4 | 4-5 | 1-8 | 5-4 | 4-5 | 5-4 | 3-6 | 7-2 | 4-5 |
| 5. Mega Floette Goodstuff | 5-4 | 6-3 | 7-2 | 6-3 | 3-6 | 9-0 | 2-7 | 5-4 | 3-6 | 7-2 | 6-3 | 4-5 | 6-3 | 9-0 | 7-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 4-5 | 9-0 | 8-1 | 2-7 | 6-3 | 3-6 | 6-3 | 8-1 | 0-9 | 4-5 | 3-6 | 1-8 | 7-2 | 9-0 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-3 | 6-3 | 7-2 | 5-4 | 7-2 | 7-2 | 5-4 | 6-3 | 1-8 | 8-1 | 5-4 | 6-3 | 6-3 | 8-1 | 4-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 4-5 | 6-3 | 9-0 | 1-8 | 8-1 | 1-8 | 4-5 | 5-4 | 5-4 | 5-4 | 6-3 | 2-7 | 6-3 | 3-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 7-2 | 5-4 | 7-2 | 6-3 | 5-4 | 4-5 | 6-3 | 7-2 | 6-3 | 5-4 | 6-3 | 6-3 | 8-1 | 5-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-2 | 7-2 | 8-1 | 7-2 | 3-6 | 9-0 | 2-7 | 2-7 | 6-3 | 6-3 | 7-2 | 2-7 | 5-4 | 9-0 | 9-0 |
| 11. Mega Tyranitar Sand | 4-5 | 6-3 | 9-0 | 6-3 | 6-3 | 5-4 | 4-5 | 5-4 | 7-2 | 5-4 | 5-4 | 7-2 | 3-6 | 7-2 | 5-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-6 | 4-5 | 7-2 | 7-2 | 6-3 | 9-0 | 3-6 | 5-4 | 2-7 | 8-1 | 5-4 | 6-3 | 5-4 | 9-0 | 7-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 6-3 | 7-2 | 6-3 | 5-4 | 8-1 | 6-3 | 8-1 | 2-7 | 7-2 | 4-5 | 3-6 | 3-6 | 8-1 | 7-2 |
| 14. The Martyrs | 6-3 | 4-5 | 6-3 | 4-5 | 1-8 | 5-4 | 3-6 | 5-4 | 4-5 | 0-9 | 3-6 | 0-9 | 3-6 | 6-3 | 4-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-4 | 8-1 | 6-3 | 8-1 | 2-7 | 8-1 | 5-4 | 7-2 | 4-5 | 3-6 | 6-3 | 3-6 | 4-5 | 8-1 | 6-3 |
