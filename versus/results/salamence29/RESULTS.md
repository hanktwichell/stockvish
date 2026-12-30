# Dragonite v1.14.1 against Salamence v1.6, open sheets

**Dragonite 1006-1019 Salamence** (49.7% ± 2.2 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 65-70 (48.1%)
- With Dragonite as player 1: Dragonite 546-579 (48.5%)
- With Salamence as player 1: Dragonite 460-440 (51.1%)
- 8.7 turns a game

> Played December 28 and 29, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move, and 8 s or 35 searches at
> team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14.1 and Salamence v1.6 are level with open sheets**: 1,006 games to 1,019. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 46.6% to 52.6%.
> - That is close to what they are: Salamence v1.6's program, with Dragonite's patch, makes all of Dragonite v1.14.1's choices. Only the memory of the set is Dragonite's own.
>   So neither the patch nor that memory shows a gain here.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - The older versions, with AMX, were level too: Dragonite v1.14 won 50.2% against Salamence v1.5 (`../salamence27/`). The conditions differ, so the two results don't compare versions.
> - Dragonite did 0.4 points worse (± 4.5) in second and third games than in first games, which is within chance.
> - In one game of the 2,025, Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (105,256 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence29/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 348-327 Salamence** in sets (51.6% ± 3.8). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 337-338 (49.9%) |
| 2 | 335-340 (49.6%) |
| 3 | 334-341 (49.5%) |

## Trouble

- Dragonite, 23,411 decisions: none
- Salamence, 23,365 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 75-60 (56%) | 80-55 (59%) | -4 |
| 2 | Team A (run5 built-02) | 59-76 (44%) | 64-71 (47%) | -4 |
| 3 | Team B (run3 built-02) | 51-84 (38%) | 57-78 (42%) | -4 |
| 4 | Team A-Volcarona (run6 built-04) | 55-80 (41%) | 46-89 (34%) | +7 |
| 5 | Mega Floette Goodstuff | 77-58 (57%) | 77-58 (57%) | +0 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 56-79 (41%) | 64-71 (47%) | -6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 80-55 (59%) | 79-56 (59%) | +1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 57-78 (42%) | 60-75 (44%) | -2 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 84-51 (62%) | 77-58 (57%) | +5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 62-73 (46%) | 68-67 (50%) | -4 |
| 11 | Mega Tyranitar Sand | 76-59 (56%) | 79-56 (59%) | -2 |
| 12 | Mega Floette Goodstuff (Kingambit) | 82-53 (61%) | 82-53 (61%) | +0 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 79-56 (59%) | 80-55 (59%) | -1 |
| 14 | The Martyrs | 43-92 (32%) | 37-98 (27%) | +4 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 70-65 (52%) | 69-66 (51%) | +1 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-6 | 4-5 | 6-3 | 6-3 | 3-6 | 4-5 | 6-3 | 4-5 | 3-6 | 5-4 | 6-3 | 6-3 | 5-4 | 7-2 | 7-2 |
| 2. Team A (run5 built-02) | 1-8 | 4-5 | 3-6 | 6-3 | 6-3 | 5-4 | 5-4 | 4-5 | 1-8 | 6-3 | 2-7 | 4-5 | 3-6 | 7-2 | 2-7 |
| 3. Team B (run3 built-02) | 3-6 | 4-5 | 5-4 | 5-4 | 5-4 | 2-7 | 1-8 | 3-6 | 5-4 | 5-4 | 3-6 | 4-5 | 3-6 | 2-7 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 2-7 | 3-6 | 6-3 | 5-4 | 1-8 | 4-5 | 4-5 | 4-5 | 3-6 | 4-5 | 5-4 | 4-5 | 3-6 | 4-5 |
| 5. Mega Floette Goodstuff | 1-8 | 5-4 | 6-3 | 8-1 | 4-5 | 6-3 | 3-6 | 7-2 | 1-8 | 7-2 | 3-6 | 7-2 | 6-3 | 8-1 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-5 | 8-1 | 6-3 | 4-5 | 1-8 | 6-3 | 3-6 | 3-6 | 5-4 | 3-6 | 0-9 | 1-8 | 4-5 | 6-3 | 2-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 3-6 | 6-3 | 7-2 | 4-5 | 6-3 | 5-4 | 5-4 | 4-5 | 6-3 | 5-4 | 3-6 | 5-4 | 8-1 | 8-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-4 | 7-2 | 4-5 | 7-2 | 4-5 | 5-4 | 3-6 | 0-9 | 4-5 | 4-5 | 1-8 | 3-6 | 2-7 | 7-2 | 1-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-2 | 7-2 | 3-6 | 7-2 | 3-6 | 6-3 | 7-2 | 8-1 | 6-3 | 3-6 | 4-5 | 6-3 | 6-3 | 7-2 | 4-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-6 | 3-6 | 4-5 | 6-3 | 3-6 | 4-5 | 1-8 | 7-2 | 3-6 | 3-6 | 5-4 | 2-7 | 1-8 | 8-1 | 9-0 |
| 11. Mega Tyranitar Sand | 6-3 | 7-2 | 8-1 | 6-3 | 5-4 | 5-4 | 4-5 | 5-4 | 5-4 | 4-5 | 4-5 | 5-4 | 3-6 | 7-2 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-4 | 6-3 | 6-3 | 6-3 | 5-4 | 6-3 | 4-5 | 6-3 | 6-3 | 4-5 | 3-6 | 5-4 | 5-4 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 5-4 | 5-4 | 4-5 | 3-6 | 8-1 | 5-4 | 6-3 | 5-4 | 8-1 | 5-4 | 1-8 | 5-4 | 7-2 | 8-1 |
| 14. The Martyrs | 0-9 | 3-6 | 5-4 | 3-6 | 2-7 | 3-6 | 2-7 | 7-2 | 2-7 | 0-9 | 6-3 | 0-9 | 2-7 | 5-4 | 3-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-4 | 3-6 | 8-1 | 8-1 | 5-4 | 4-5 | 3-6 | 6-3 | 4-5 | 6-3 | 5-4 | 1-8 | 1-8 | 7-2 | 4-5 |
