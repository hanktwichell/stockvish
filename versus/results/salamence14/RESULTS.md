# Salamence v1.2 against Tyranitar v1.9, closed sheets

**Salamence 1289-961 Tyranitar** (57.3% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 90-60 (60.0%)
- With Salamence as player 1: Salamence 653-472 (58.0%)
- With Tyranitar as player 1: Salamence 636-489 (56.5%)
- 8.7 turns a game

> Played December 25 and 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move each; at team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.2 is clearly stronger than Tyranitar v1.9 with closed sheets**: about 51 rating points. Drawing the 15 teams afresh, as if from a larger
>   pool, gives anything from 54.1% to 60.9%, so it should hold for other teams too.
> - **It did 9.6 points better (± 3.2) than v1.1**, which won 47.7% of the same pairings against the same Tyranitar (`../salamence10/`).
> - **Tyranitar's memory no longer pulls it ahead.** v1.1, which remembered nothing, was level in rounds 1 to 5 (50.0%) and fell to 45.5% in rounds 6 to 10. v1.2
>   remembers its opponents too and won 57.2% and 57.3%.
> - **Memory isn't the whole gain**: v1.2 was already 7 points better in rounds 1 to 5. It also guesses hidden sets better, learns more from its search at team
>   preview and estimates damage better.
> - With open sheets it won 58.7% ± 2.1 (`../salamence12/`), about the same. v1.1 was 6 points worse with closed sheets than with open ones.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (117,244 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence14/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 139-86 (61.8%) |
| 2 | 120-105 (53.3%) |
| 3 | 114-111 (50.7%) |
| 4 | 131-94 (58.2%) |
| 5 | 140-85 (62.2%) |
| 6 | 124-101 (55.1%) |
| 7 | 126-99 (56.0%) |
| 8 | 129-96 (57.3%) |
| 9 | 134-91 (59.6%) |
| 10 | 132-93 (58.7%) |

## Trouble

- Salamence, 25,957 decisions: none
- Tyranitar, 26,067 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 96-54 (64%) | 79-71 (53%) | +11 |
| 2 | Team A (run5 built-02) | 91-59 (61%) | 59-91 (39%) | +21 |
| 3 | Team B (run3 built-02) | 73-77 (49%) | 49-101 (33%) | +16 |
| 4 | Team A-Volcarona (run6 built-04) | 74-76 (49%) | 49-101 (33%) | +17 |
| 5 | Mega Floette Goodstuff | 85-65 (57%) | 66-84 (44%) | +13 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 70-80 (47%) | 61-89 (41%) | +6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 97-53 (65%) | 78-72 (52%) | +13 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 79-71 (53%) | 61-89 (41%) | +12 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 103-47 (69%) | 63-87 (42%) | +27 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 81-69 (54%) | 63-87 (42%) | +12 |
| 11 | Mega Tyranitar Sand | 95-55 (63%) | 68-82 (45%) | +18 |
| 12 | Mega Floette Goodstuff (Kingambit) | 93-57 (62%) | 82-68 (55%) | +7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 97-53 (65%) | 70-80 (47%) | +18 |
| 14 | The Martyrs | 61-89 (41%) | 49-101 (33%) | +8 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 94-56 (63%) | 64-86 (43%) | +20 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 6-4 | 7-3 | 10-0 | 6-4 | 4-6 | 8-2 | 6-4 | 4-6 | 6-4 | 8-2 | 8-2 | 6-4 | 6-4 | 8-2 |
| 2. Team A (run5 built-02) | 2-8 | 7-3 | 6-4 | 6-4 | 8-2 | 7-3 | 6-4 | 4-6 | 7-3 | 9-1 | 6-4 | 3-7 | 9-1 | 6-4 | 5-5 |
| 3. Team B (run3 built-02) | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 | 1-9 | 1-9 | 5-5 | 8-2 | 5-5 | 6-4 | 2-8 | 5-5 | 3-7 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 5-5 | 8-2 | 7-3 | 5-5 | 3-7 | 3-7 | 6-4 | 4-6 | 6-4 | 7-3 | 4-6 | 5-5 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 5-5 | 2-8 | 8-2 | 6-4 | 5-5 | 9-1 | 6-4 | 6-4 | 3-7 | 7-3 | 1-9 | 7-3 | 6-4 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 6-4 | 6-4 | 8-2 | 4-6 | 7-3 | 4-6 | 2-8 | 6-4 | 2-8 | 4-6 | 4-6 | 3-7 | 5-5 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 7-3 | 10-0 | 6-4 | 7-3 | 4-6 | 8-2 | 7-3 | 4-6 | 7-3 | 4-6 | 5-5 | 4-6 | 8-2 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 8-2 | 5-5 | 6-4 | 5-5 | 3-7 | 4-6 | 8-2 | 6-4 | 5-5 | 2-8 | 4-6 | 6-4 | 5-5 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 7-3 | 6-4 | 7-3 | 9-1 | 7-3 | 8-2 | 8-2 | 6-4 | 7-3 | 6-4 | 7-3 | 4-6 | 9-1 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-2 | 6-4 | 4-6 | 5-5 | 1-9 | 10-0 | 1-9 | 8-2 | 5-5 | 4-6 | 5-5 | 3-7 | 4-6 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 5-5 | 8-2 | 7-3 | 6-4 | 9-1 | 7-3 | 5-5 | 6-4 | 7-3 | 4-6 | 7-3 | 7-3 | 6-4 | 7-3 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 8-2 | 8-2 | 7-3 | 7-3 | 9-1 | 2-8 | 3-7 | 7-3 | 9-1 | 4-6 | 4-6 | 6-4 | 9-1 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 3-7 | 3-7 | 7-3 | 7-3 | 8-2 | 6-4 | 9-1 | 7-3 | 8-2 | 6-4 | 3-7 | 9-1 | 8-2 | 8-2 |
| 14. The Martyrs | 3-7 | 6-4 | 9-1 | 5-5 | 1-9 | 2-8 | 6-4 | 6-4 | 4-6 | 1-9 | 6-4 | 2-8 | 2-8 | 4-6 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 6-4 | 8-2 | 8-2 | 4-6 | 8-2 | 4-6 | 5-5 | 9-1 | 7-3 | 10-0 | 5-5 | 5-5 | 6-4 | 5-5 |
