# Salamence v1.4 against Tyranitar v1.10, closed sheets

**Salamence 1349-901 Tyranitar** (60.0% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 88-62 (58.7%)
- With Salamence as player 1: Salamence 666-459 (59.2%)
- With Tyranitar as player 1: Salamence 683-442 (60.7%)
- 8.1 turns a game

> Played December 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is clearly stronger with closed sheets**: about 70 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives it
>   anything from 56.1% to 63.2%, so it should hold for other teams too.
> - **It did 4.8 points better (± 2.7) than v1.2**, which won 55.2% of the same pairings against the same Tyranitar (`../salamence18/`). With other teams it could
>   be anything from -0.1 to +8.6. In its own test v1.4 was level with v1.3, and v1.3 at most a little ahead of v1.2, so this is more than expected. The two versions also
>   weigh their memories differently here (`mw=0.9/8@0.8` for v1.4, `mw=0.9/4` for v1.2), so the gain is that of the version with its settings.
> - **Its lead shrank as the memories filled**: 62.3% of rounds 1 to 5 and 57.6% of rounds 6 to 10 (-4.7 points ± 3.7). Tyranitar's memory of the match seems to
>   help it more than Salamence's helps Salamence. v1.2 showed no such drop.
> - With open sheets it won 54.9% ± 2.1 (`../salamence20/`), 5 points less than here. Its model of what opponents pick was fitted to closed-sheet games.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (109,980 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence22/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 139-86 (61.8%) |
| 2 | 142-83 (63.1%) |
| 3 | 137-88 (60.9%) |
| 4 | 148-77 (65.8%) |
| 5 | 135-90 (60.0%) |
| 6 | 125-100 (55.6%) |
| 7 | 122-103 (54.2%) |
| 8 | 134-91 (59.6%) |
| 9 | 133-92 (59.1%) |
| 10 | 134-91 (59.6%) |

## Trouble

- Salamence, 24,283 decisions: none
- Tyranitar, 24,421 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 110-40 (73%) | 84-66 (56%) | +17 |
| 2 | Team A (run5 built-02) | 90-60 (60%) | 57-93 (38%) | +22 |
| 3 | Team B (run3 built-02) | 70-80 (47%) | 53-97 (35%) | +11 |
| 4 | Team A-Volcarona (run6 built-04) | 78-72 (52%) | 55-95 (37%) | +15 |
| 5 | Mega Floette Goodstuff | 89-61 (59%) | 53-97 (35%) | +24 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 82-68 (55%) | 55-95 (37%) | +18 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 103-47 (69%) | 84-66 (56%) | +13 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 53-97 (35%) | +20 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 104-46 (69%) | 66-84 (44%) | +25 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 90-60 (60%) | 62-88 (41%) | +19 |
| 11 | Mega Tyranitar Sand | 101-49 (67%) | 59-91 (39%) | +28 |
| 12 | Mega Floette Goodstuff (Kingambit) | 99-51 (66%) | 78-72 (52%) | +14 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 104-46 (69%) | 62-88 (41%) | +28 |
| 14 | The Martyrs | 52-98 (35%) | 29-121 (19%) | +15 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 94-56 (63%) | 51-99 (34%) | +29 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 8-2 | 9-1 | 2-8 | 8-2 | 8-2 | 8-2 | 6-4 | 6-4 | 9-1 | 9-1 | 7-3 | 10-0 | 7-3 | 10-0 |
| 2. Team A (run5 built-02) | 4-6 | 6-4 | 5-5 | 5-5 | 8-2 | 6-4 | 5-5 | 7-3 | 7-3 | 6-4 | 5-5 | 7-3 | 8-2 | 9-1 | 2-8 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 2-8 | 9-1 | 6-4 | 2-8 | 1-9 | 7-3 | 5-5 | 4-6 | 3-7 | 5-5 | 6-4 | 3-7 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 5-5 | 4-6 | 9-1 | 7-3 | 3-7 | 4-6 | 3-7 | 6-4 | 7-3 | 7-3 | 2-8 | 6-4 | 8-2 | 4-6 |
| 5. Mega Floette Goodstuff | 3-7 | 5-5 | 8-2 | 7-3 | 7-3 | 7-3 | 5-5 | 6-4 | 4-6 | 7-3 | 3-7 | 3-7 | 7-3 | 10-0 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 4-6 | 9-1 | 5-5 | 5-5 | 9-1 | 4-6 | 6-4 | 5-5 | 5-5 | 6-4 | 2-8 | 3-7 | 8-2 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 8-2 | 6-4 | 10-0 | 8-2 | 2-8 | 5-5 | 9-1 | 6-4 | 8-2 | 7-3 | 5-5 | 7-3 | 10-0 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 6-4 | 6-4 | 6-4 | 4-6 | 6-4 | 2-8 | 7-3 | 8-2 | 5-5 | 4-6 | 4-6 | 5-5 | 6-4 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 7-3 | 7-3 | 5-5 | 9-1 | 6-4 | 5-5 | 6-4 | 7-3 | 6-4 | 6-4 | 9-1 | 6-4 | 9-1 | 9-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 4-6 | 7-3 | 5-5 | 3-7 | 9-1 | 2-8 | 8-2 | 5-5 | 7-3 | 9-1 | 4-6 | 2-8 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 8-2 | 6-4 | 9-1 | 7-3 | 8-2 | 7-3 | 7-3 | 4-6 | 7-3 | 3-7 | 5-5 | 7-3 | 7-3 | 8-2 | 8-2 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 7-3 | 8-2 | 6-4 | 9-1 | 9-1 | 5-5 | 5-5 | 5-5 | 8-2 | 6-4 | 5-5 | 5-5 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 8-2 | 4-6 | 6-4 | 8-2 | 8-2 | 7-3 | 9-1 | 7-3 | 8-2 | 8-2 | 5-5 | 6-4 | 10-0 | 7-3 |
| 14. The Martyrs | 1-9 | 5-5 | 5-5 | 4-6 | 0-10 | 6-4 | 4-6 | 6-4 | 4-6 | 0-10 | 5-5 | 1-9 | 3-7 | 4-6 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 7-3 | 8-2 | 9-1 | 7-3 | 7-3 | 2-8 | 8-2 | 2-8 | 5-5 | 8-2 | 6-4 | 7-3 | 9-1 | 6-4 |
