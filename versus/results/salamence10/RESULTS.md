# Salamence v1.1 against Tyranitar v1.9, closed sheets

**Salamence 1074-1176 Tyranitar** (47.7% ± 2.9 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 58-92 (38.7%)
- With Salamence as player 1: Salamence 554-571 (49.2%)
- With Tyranitar as player 1: Salamence 520-605 (46.2%)
- 8.5 turns a game

> Played December 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move each; at team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.9 won, but only just**: about 16 rating points, and 50% is still inside the error. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Salamence anything from 39.7% to 53.9%, so for other teams it is open.
> - **Salamence did worse than v1.0 did against Tyranitar v1.7 and v1.8**, which play alike: 52.4% of the same pairings in those two runs together
>   (`../salamence2/`, `../salamence6/`), 4.7 points more than here (± 2.8). Tyranitar v1.9 gained about as much against an unchanged Dragonite (`../tyranitar10/`).
> - **Only Tyranitar remembers earlier games, and that decided this match.** Salamence won 50.0% of rounds 1 to 5 and 45.5% of rounds 6 to 10 (-4.4 points ± 3.6), much as
>   in `../salamence6/` (-4.7 ± 3.3). Tyranitar met every team 70 to 80 times, far more often than on the ladder, so there the two should be closer to level.
> - **Open sheets turn the result around.** With them, and memory of only the set, Salamence won 53.4% ± 2.4 (`../salamence8/`).
> - With the same team on both sides Tyranitar won 92-58, but that is only 150 games.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (114,996 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence10/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 117-108 (52.0%) |
| 2 | 109-116 (48.4%) |
| 3 | 110-115 (48.9%) |
| 4 | 116-109 (51.6%) |
| 5 | 110-115 (48.9%) |
| 6 | 109-116 (48.4%) |
| 7 | 113-112 (50.2%) |
| 8 | 99-126 (44.0%) |
| 9 | 104-121 (46.2%) |
| 10 | 87-138 (38.7%) |

## Trouble

- Salamence, 25,567 decisions: none
- Tyranitar, 25,411 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-59 (61%) | 84-66 (56%) | +5 |
| 2 | Team A (run5 built-02) | 70-80 (47%) | 100-50 (67%) | -20 |
| 3 | Team B (run3 built-02) | 55-95 (37%) | 68-82 (45%) | -9 |
| 4 | Team A-Volcarona (run6 built-04) | 70-80 (47%) | 101-49 (67%) | -21 |
| 5 | Mega Floette Goodstuff | 71-79 (47%) | 86-64 (57%) | -10 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 64-86 (43%) | 53-97 (35%) | +7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 79-71 (53%) | 107-43 (71%) | -19 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 75-75 (50%) | 58-92 (39%) | +11 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 86-64 (57%) | 72-78 (48%) | +9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 67-83 (45%) | 68-82 (45%) | -1 |
| 11 | Mega Tyranitar Sand | 85-65 (57%) | 73-77 (49%) | +8 |
| 12 | Mega Floette Goodstuff (Kingambit) | 73-77 (49%) | 92-58 (61%) | -13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 69-81 (46%) | 95-55 (63%) | -17 |
| 14 | The Martyrs | 37-113 (25%) | 64-86 (43%) | -18 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 82-68 (55%) | 55-95 (37%) | +18 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 3-7 | 9-1 | 7-3 | 5-5 | 3-7 | 5-5 | 5-5 | 6-4 | 7-3 | 8-2 | 7-3 | 7-3 | 5-5 | 9-1 |
| 2. Team A (run5 built-02) | 2-8 | 6-4 | 5-5 | 3-7 | 6-4 | 9-1 | 2-8 | 7-3 | 2-8 | 6-4 | 5-5 | 5-5 | 6-4 | 2-8 | 4-6 |
| 3. Team B (run3 built-02) | 3-7 | 5-5 | 1-9 | 2-8 | 4-6 | 3-7 | 2-8 | 4-6 | 7-3 | 5-5 | 3-7 | 5-5 | 2-8 | 2-8 | 7-3 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 3-7 | 7-3 | 1-9 | 4-6 | 8-2 | 4-6 | 6-4 | 6-4 | 7-3 | 4-6 | 4-6 | 1-9 | 5-5 | 3-7 |
| 5. Mega Floette Goodstuff | 3-7 | 1-9 | 6-4 | 2-8 | 3-7 | 9-1 | 3-7 | 6-4 | 4-6 | 7-3 | 7-3 | 2-8 | 5-5 | 6-4 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 3-7 | 6-4 | 5-5 | 3-7 | 5-5 | 0-10 | 6-4 | 6-4 | 1-9 | 7-3 | 3-7 | 4-6 | 4-6 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 2-8 | 8-2 | 3-7 | 6-4 | 6-4 | 3-7 | 9-1 | 6-4 | 8-2 | 3-7 | 4-6 | 1-9 | 8-2 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 0-10 | 8-2 | 3-7 | 4-6 | 5-5 | 1-9 | 5-5 | 5-5 | 6-4 | 6-4 | 6-4 | 5-5 | 7-3 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 2-8 | 1-9 | 4-6 | 8-2 | 7-3 | 6-4 | 8-2 | 7-3 | 5-5 | 8-2 | 4-6 | 7-3 | 8-2 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 3-7 | 5-5 | 4-6 | 2-8 | 1-9 | 7-3 | 0-10 | 8-2 | 7-3 | 6-4 | 1-9 | 2-8 | 1-9 | 10-0 | 10-0 |
| 11. Mega Tyranitar Sand | 5-5 | 3-7 | 5-5 | 2-8 | 9-1 | 8-2 | 5-5 | 7-3 | 8-2 | 2-8 | 5-5 | 6-4 | 6-4 | 8-2 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 3-7 | 5-5 | 4-6 | 2-8 | 9-1 | 3-7 | 4-6 | 4-6 | 9-1 | 7-3 | 3-7 | 3-7 | 6-4 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 5-5 | 4-6 | 1-9 | 4-6 | 7-3 | 1-9 | 6-4 | 5-5 | 8-2 | 4-6 | 2-8 | 2-8 | 7-3 | 9-1 |
| 14. The Martyrs | 2-8 | 0-10 | 4-6 | 2-8 | 1-9 | 3-7 | 7-3 | 4-6 | 3-7 | 0-10 | 2-8 | 1-9 | 1-9 | 1-9 | 6-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 9-1 | 9-1 | 8-2 | 4-6 | 8-2 | 1-9 | 7-3 | 2-8 | 5-5 | 7-3 | 4-6 | 4-6 | 7-3 | 5-5 |
