# Salamence v1.6 against Tyranitar v1.13, open sheets

**Salamence 1037-988 Tyranitar** (51.2% ± 2.3 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 69-66 (51.1%)
- With Salamence as player 1: Salamence 586-539 (52.1%)
- With Tyranitar as player 1: Salamence 451-449 (50.1%)
- 9.2 turns a game

> Played December 30, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both. At team preview Tyranitar has 8 s,
> and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 and Tyranitar v1.13 are level with open sheets**: 1,037 games to 988, and 346 sets to 329. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Salamence anything from 47.0% to 55.6%.
> - Dragonite v1.14.1, which plays almost the same way as Salamence v1.6, did the same against Tyranitar v1.13: 50.7% (`../tyranitar32/`).
> - Salamence did 5.0 points worse (± 3.5) in second and third games (49.6%) than in first games (54.5%). Both remember the earlier games of a set, so Tyranitar may gain more from that.
>   The matches of this round are each checked for this, so one such gap can also be chance.
> - The older versions, with AMX: Salamence v1.5 won 56.2% against Tyranitar v1.12 (`../tyranitar23/`). Both engines and the conditions differ, so the gap can't be put down to one change.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (108,836 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar30/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Salamence 346-329 Tyranitar** in sets (51.3% ± 3.8). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 368-307 (54.5%) |
| 2 | 338-337 (50.1%) |
| 3 | 331-344 (49.0%) |

## Trouble

- Salamence, 24,325 decisions: none
- Tyranitar, 24,254 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 81-54 (60%) | 72-63 (53%) | +7 |
| 2 | Team A (run5 built-02) | 54-81 (40%) | 60-75 (44%) | -4 |
| 3 | Team B (run3 built-02) | 52-83 (39%) | 39-96 (29%) | +10 |
| 4 | Team A-Volcarona (run6 built-04) | 57-78 (42%) | 56-79 (41%) | +1 |
| 5 | Mega Floette Goodstuff | 79-56 (59%) | 84-51 (62%) | -4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 62-73 (46%) | 70-65 (52%) | -6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 77-58 (57%) | 88-47 (65%) | -8 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 65-70 (48%) | 54-81 (40%) | +8 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 75-60 (56%) | 68-67 (50%) | +5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 70-65 (52%) | 67-68 (50%) | +2 |
| 11 | Mega Tyranitar Sand | 66-69 (49%) | 64-71 (47%) | +1 |
| 12 | Mega Floette Goodstuff (Kingambit) | 91-44 (67%) | 84-51 (62%) | +5 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 86-49 (64%) | 70-65 (52%) | +12 |
| 14 | The Martyrs | 40-95 (30%) | 42-93 (31%) | -1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 82-53 (61%) | 70-65 (52%) | +9 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-2 | 6-3 | 9-0 | 7-2 | 4-5 | 3-6 | 5-4 | 6-3 | 5-4 | 2-7 | 5-4 | 6-3 | 4-5 | 6-3 | 6-3 |
| 2. Team A (run5 built-02) | 2-7 | 3-6 | 7-2 | 6-3 | 2-7 | 3-6 | 1-8 | 3-6 | 5-4 | 3-6 | 5-4 | 4-5 | 1-8 | 7-2 | 2-7 |
| 3. Team B (run3 built-02) | 6-3 | 4-5 | 8-1 | 3-6 | 2-7 | 1-8 | 2-7 | 3-6 | 4-5 | 3-6 | 3-6 | 5-4 | 5-4 | 2-7 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 2-7 | 6-3 | 3-6 | 5-4 | 4-5 | 4-5 | 4-5 | 4-5 | 1-8 | 5-4 | 3-6 | 1-8 | 5-4 | 8-1 | 2-7 |
| 5. Mega Floette Goodstuff | 4-5 | 4-5 | 7-2 | 5-4 | 1-8 | 9-0 | 2-7 | 9-0 | 6-3 | 6-3 | 2-7 | 2-7 | 7-2 | 9-0 | 6-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 6-3 | 4-5 | 7-2 | 2-7 | 1-8 | 5-4 | 4-5 | 7-2 | 3-6 | 4-5 | 3-6 | 2-7 | 4-5 | 5-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 4-5 | 7-2 | 4-5 | 2-7 | 7-2 | 4-5 | 6-3 | 6-3 | 5-4 | 6-3 | 2-7 | 7-2 | 6-3 | 6-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 2-7 | 8-1 | 6-3 | 7-2 | 5-4 | 6-3 | 2-7 | 5-4 | 2-7 | 3-6 | 4-5 | 5-4 | 3-6 | 7-2 | 0-9 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 3-6 | 6-3 | 6-3 | 7-2 | 5-4 | 2-7 | 2-7 | 5-4 | 3-6 | 6-3 | 7-2 | 4-5 | 5-4 | 8-1 | 6-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 6-3 | 7-2 | 4-5 | 1-8 | 5-4 | 1-8 | 5-4 | 5-4 | 9-0 | 5-4 | 1-8 | 7-2 | 8-1 | 2-7 |
| 11. Mega Tyranitar Sand | 6-3 | 4-5 | 7-2 | 7-2 | 7-2 | 4-5 | 3-6 | 6-3 | 6-3 | 1-8 | 3-6 | 3-6 | 1-8 | 6-3 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-4 | 6-3 | 8-1 | 2-7 | 8-1 | 7-2 | 5-4 | 7-2 | 3-6 | 7-2 | 7-2 | 4-5 | 7-2 | 7-2 | 8-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-3 | 5-4 | 6-3 | 6-3 | 4-5 | 5-4 | 5-4 | 8-1 | 5-4 | 8-1 | 5-4 | 4-5 | 6-3 | 6-3 | 7-2 |
| 14. The Martyrs | 3-6 | 0-9 | 6-3 | 3-6 | 0-9 | 5-4 | 3-6 | 3-6 | 4-5 | 0-9 | 4-5 | 1-8 | 2-7 | 2-7 | 4-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 7-2 | 5-4 | 6-3 | 4-5 | 3-6 | 3-6 | 7-2 | 5-4 | 7-2 | 8-1 | 6-3 | 3-6 | 7-2 | 8-1 |
