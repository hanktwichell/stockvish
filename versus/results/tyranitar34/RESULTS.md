# Salamence v1.6 against Tyranitar v1.14, open sheets

**Salamence 1048-977 Tyranitar** (51.8% ± 1.9 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 75-60 (55.6%)
- With Salamence as player 1: Salamence 572-553 (50.8%)
- With Tyranitar as player 1: Salamence 476-424 (52.9%)
- 9.3 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both. At team preview Tyranitar has 8 s,
> and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 and Tyranitar v1.14 are close to level with open sheets**: 1,048 games to 977, and 353 sets to 322. The small lead is within chance: drawing the 15 teams afresh, as if from a larger pool,
>   gives Salamence anything from 48.9% to 55.5%.
> - **Tyranitar v1.14 did as well as v1.13**, which won 48.8% of the same pairings against the same Salamence with the same settings (`../tyranitar30/`): 0.5 points less for v1.14, ± 2.9.
>   Only its predictors of ladder players' moves and previews were fitted again, so no difference was expected here.
> - Against v1.13, Salamence did 5.0 points worse in second and third games than in first games. Here the gap is gone (0.5 points better, ± 4.3), so that one was probably chance.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - This match ran on a slower processor than v1.13's. In 39 games Salamence's preview got 32 to 34 searches instead of 35, and in 17 it left out its larger preview network for lack of time.
>   That is 2.8% of the games, too few to matter for the score.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (110,340 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar34/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Salamence 353-322 Tyranitar** in sets (52.3% ± 3.1). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 347-328 (51.4%) |
| 2 | 352-323 (52.1%) |
| 3 | 349-326 (51.7%) |

## Trouble

- Salamence, 24,661 decisions: none
- Tyranitar, 24,607 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 74-61 (55%) | 79-56 (59%) | -4 |
| 2 | Team A (run5 built-02) | 65-70 (48%) | 58-77 (43%) | +5 |
| 3 | Team B (run3 built-02) | 47-88 (35%) | 46-89 (34%) | +1 |
| 4 | Team A-Volcarona (run6 built-04) | 58-77 (43%) | 44-91 (33%) | +10 |
| 5 | Mega Floette Goodstuff | 73-62 (54%) | 70-65 (52%) | +2 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 62-73 (46%) | 60-75 (44%) | +1 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 76-59 (56%) | 79-56 (59%) | -2 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 68-67 (50%) | 63-72 (47%) | +4 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 90-45 (67%) | 73-62 (54%) | +13 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 70-65 (52%) | 71-64 (53%) | -1 |
| 11 | Mega Tyranitar Sand | 70-65 (52%) | 77-58 (57%) | -5 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-41 (70%) | 81-54 (60%) | +10 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 85-50 (63%) | 73-62 (54%) | +9 |
| 14 | The Martyrs | 42-93 (31%) | 42-93 (31%) | +0 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 74-61 (55%) | 61-74 (45%) | +10 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-3 | 8-1 | 5-4 | 8-1 | 4-5 | 3-6 | 4-5 | 3-6 | 4-5 | 3-6 | 4-5 | 2-7 | 6-3 | 6-3 | 8-1 |
| 2. Team A (run5 built-02) | 2-7 | 5-4 | 7-2 | 5-4 | 6-3 | 5-4 | 3-6 | 5-4 | 5-4 | 4-5 | 3-6 | 4-5 | 3-6 | 6-3 | 2-7 |
| 3. Team B (run3 built-02) | 1-8 | 4-5 | 5-4 | 6-3 | 3-6 | 3-6 | 2-7 | 6-3 | 3-6 | 2-7 | 2-7 | 2-7 | 2-7 | 2-7 | 4-5 |
| 4. Team A-Volcarona (run6 built-04) | 0-9 | 6-3 | 4-5 | 5-4 | 4-5 | 2-7 | 2-7 | 5-4 | 4-5 | 5-4 | 3-6 | 4-5 | 4-5 | 9-0 | 1-8 |
| 5. Mega Floette Goodstuff | 3-6 | 4-5 | 4-5 | 6-3 | 6-3 | 9-0 | 2-7 | 4-5 | 0-9 | 8-1 | 3-6 | 3-6 | 6-3 | 8-1 | 7-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 7-2 | 7-2 | 8-1 | 2-7 | 5-4 | 3-6 | 4-5 | 6-3 | 2-7 | 2-7 | 1-8 | 3-6 | 3-6 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-5 | 5-4 | 6-3 | 6-3 | 5-4 | 3-6 | 4-5 | 7-2 | 4-5 | 5-4 | 4-5 | 3-6 | 8-1 | 7-2 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 4-5 | 5-4 | 8-1 | 3-6 | 6-3 | 2-7 | 5-4 | 5-4 | 4-5 | 3-6 | 4-5 | 2-7 | 7-2 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-1 | 6-3 | 6-3 | 9-0 | 5-4 | 2-7 | 8-1 | 3-6 | 7-2 | 4-5 | 5-4 | 8-1 | 6-3 | 5-4 | 8-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 3-6 | 7-2 | 5-4 | 2-7 | 6-3 | 3-6 | 6-3 | 4-5 | 5-4 | 5-4 | 4-5 | 5-4 | 8-1 | 3-6 |
| 11. Mega Tyranitar Sand | 5-4 | 4-5 | 7-2 | 2-7 | 6-3 | 6-3 | 4-5 | 4-5 | 5-4 | 5-4 | 5-4 | 5-4 | 2-7 | 7-2 | 3-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-3 | 6-3 | 6-3 | 5-4 | 8-1 | 6-3 | 5-4 | 7-2 | 5-4 | 6-3 | 4-5 | 6-3 | 8-1 | 9-0 | 7-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-7 | 5-4 | 6-3 | 7-2 | 5-4 | 7-2 | 6-3 | 6-3 | 4-5 | 6-3 | 5-4 | 4-5 | 5-4 | 8-1 | 9-0 |
| 14. The Martyrs | 1-8 | 3-6 | 7-2 | 4-5 | 1-8 | 5-4 | 5-4 | 2-7 | 3-6 | 2-7 | 3-6 | 0-9 | 1-8 | 1-8 | 4-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 7-2 | 7-2 | 7-2 | 5-4 | 7-2 | 3-6 | 5-4 | 3-6 | 3-6 | 7-2 | 4-5 | 1-8 | 7-2 | 5-4 |
