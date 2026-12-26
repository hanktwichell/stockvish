# Salamence v1.1 against Tyranitar v1.9, open sheets

**Salamence 1081-944 Tyranitar** (53.4% ± 2.4 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 66-69 (48.9%)
- With Salamence as player 1: Salamence 604-521 (53.7%)
- With Tyranitar as player 1: Salamence 477-423 (53.0%)
- 8.7 turns a game

> Played December 25, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move each; at
> team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.1 is stronger than Tyranitar v1.9 on these 15 teams**: about 24 rating points a game. Drawing the 15 teams afresh, as if from a
>   larger pool, gives anything from 47.8% to 58.6%, so with other teams it could turn out level.
> - **The gap is about half of what it was.** Salamence v1.0 won 59.4% of the same pairings against Tyranitar v1.8 (`../salamence4/`), 6.0 points more
>   than here (± 2.9). Both engines have new versions, so this match alone can't say which one made the difference. Tyranitar v1.9 gained as much
>   against an unchanged Dragonite v1.8 (`../tyranitar9/`).
> - With the same team on both sides they are level, 66-69 for Salamence, but that is only 135 games.
> - **Only Tyranitar remembers the set's earlier games.** Salamence won 55.4% of first games and 52.4% of second and third games (-3.0 points ± 4.1): no clear
>   gain from the memory.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (104,928 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence8/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Salamence 367-308 Tyranitar** in sets (54.4% ± 4.0). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 374-301 (55.4%) |
| 2 | 348-327 (51.6%) |
| 3 | 359-316 (53.2%) |

## Trouble

- Salamence, 23,277 decisions: none
- Tyranitar, 23,260 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 87-48 (64%) | 77-58 (57%) | +7 |
| 2 | Team A (run5 built-02) | 72-63 (53%) | 42-93 (31%) | +22 |
| 3 | Team B (run3 built-02) | 63-72 (47%) | 39-96 (29%) | +18 |
| 4 | Team A-Volcarona (run6 built-04) | 71-64 (53%) | 54-81 (40%) | +13 |
| 5 | Mega Floette Goodstuff | 81-54 (60%) | 75-60 (56%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 61-74 (45%) | 56-79 (41%) | +4 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 66-69 (49%) | 74-61 (55%) | -6 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 74-61 (55%) | 47-88 (35%) | +20 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 87-48 (64%) | 74-61 (55%) | +10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 73-62 (54%) | 68-67 (50%) | +4 |
| 11 | Mega Tyranitar Sand | 62-73 (46%) | 74-61 (55%) | -9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 85-50 (63%) | 79-56 (59%) | +4 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 81-54 (60%) | 79-56 (59%) | +1 |
| 14 | The Martyrs | 43-92 (32%) | 49-86 (36%) | -4 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 75-60 (56%) | 57-78 (42%) | +13 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-4 | 8-1 | 7-2 | 6-3 | 7-2 | 5-4 | 6-3 | 6-3 | 5-4 | 5-4 | 6-3 | 3-6 | 6-3 | 7-2 | 5-4 |
| 2. Team A (run5 built-02) | 3-6 | 7-2 | 5-4 | 5-4 | 4-5 | 4-5 | 8-1 | 8-1 | 3-6 | 3-6 | 3-6 | 3-6 | 5-4 | 6-3 | 5-4 |
| 3. Team B (run3 built-02) | 3-6 | 6-3 | 6-3 | 5-4 | 4-5 | 1-8 | 4-5 | 6-3 | 5-4 | 2-7 | 3-6 | 5-4 | 3-6 | 2-7 | 8-1 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 8-1 | 6-3 | 2-7 | 7-2 | 3-6 | 6-3 | 4-5 | 2-7 | 6-3 | 7-2 | 3-6 | 3-6 | 6-3 | 3-6 |
| 5. Mega Floette Goodstuff | 2-7 | 4-5 | 6-3 | 7-2 | 3-6 | 7-2 | 3-6 | 7-2 | 5-4 | 8-1 | 3-6 | 5-4 | 8-1 | 8-1 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 5-4 | 8-1 | 7-2 | 2-7 | 3-6 | 4-5 | 4-5 | 6-3 | 2-7 | 4-5 | 4-5 | 1-8 | 2-7 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 2-7 | 7-2 | 5-4 | 6-3 | 6-3 | 8-1 | 4-5 | 6-3 | 0-9 | 5-4 | 1-8 | 4-5 | 2-7 | 7-2 | 3-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-1 | 8-1 | 7-2 | 5-4 | 4-5 | 6-3 | 1-8 | 8-1 | 3-6 | 5-4 | 3-6 | 3-6 | 5-4 | 4-5 | 4-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-3 | 6-3 | 6-3 | 7-2 | 5-4 | 8-1 | 6-3 | 4-5 | 8-1 | 4-5 | 4-5 | 5-4 | 4-5 | 7-2 | 7-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 6-3 | 7-2 | 3-6 | 3-6 | 7-2 | 2-7 | 5-4 | 7-2 | 5-4 | 6-3 | 2-7 | 1-8 | 8-1 | 7-2 |
| 11. Mega Tyranitar Sand | 4-5 | 7-2 | 6-3 | 5-4 | 1-8 | 3-6 | 4-5 | 3-6 | 6-3 | 3-6 | 1-8 | 6-3 | 5-4 | 4-5 | 4-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-4 | 6-3 | 7-2 | 6-3 | 5-4 | 7-2 | 5-4 | 7-2 | 2-7 | 5-4 | 4-5 | 5-4 | 8-1 | 7-2 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 4-5 | 5-4 | 6-3 | 4-5 | 8-1 | 4-5 | 9-0 | 5-4 | 8-1 | 4-5 | 3-6 | 2-7 | 8-1 | 8-1 |
| 14. The Martyrs | 0-9 | 4-5 | 6-3 | 3-6 | 2-7 | 3-6 | 3-6 | 4-5 | 2-7 | 1-8 | 3-6 | 1-8 | 1-8 | 4-5 | 6-3 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 7-2 | 9-0 | 8-1 | 3-6 | 6-3 | 1-8 | 7-2 | 2-7 | 5-4 | 9-0 | 4-5 | 2-7 | 6-3 | 3-6 |
