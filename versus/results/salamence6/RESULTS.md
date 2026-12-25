# Salamence v1.0 against Tyranitar v1.8, closed sheets

**Salamence 1141-1109 Tyranitar** (50.7% ± 2.4 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 73-77 (48.7%)
- With Salamence as player 1: Salamence 570-555 (50.7%)
- With Tyranitar as player 1: Salamence 571-554 (50.8%)
- 8.7 turns a game

> Played December 24 and 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move each; at team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - The two are level on these teams. Drawing the 15 teams afresh, as if from a larger pool, gives anything from 44.6% to 56.6%.
> - **This is a second run of `../salamence2/`**: between Tyranitar v1.7 and v1.8 only Team S on the ladder changed, not the program, and the settings are
>   the same. That run ended 1,219-1,031 for Salamence (54.2%), this one is 3.5 points lower (± 2.8), a little more than chance usually gives. Nothing else
>   known differs but the machine, and games took the same time on both. **Both runs together: Salamence 2,360-2,140, 52.4% ± 1.7.**
> - So take the errors here as slightly too small: every game feeds Tyranitar's memory, so the games of one run aren't quite independent.
> - **Only Tyranitar remembers earlier games.** Here Salamence fell from 53.1% in rounds 1 to 5 to 48.4% in rounds 6 to 10 (-4.7 points ± 3.3), in the first run by only
>   1.0 (± 3.6). Tyranitar met every team 70 to 80 times, far more often than on the ladder.
> - With open sheets, and memory of only the set, Salamence won 59.4% ± 2.3 against it (`../salamence4/`), about 7 points more than in the two closed-sheet runs.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,560 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence6/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 125-100 (55.6%) |
| 2 | 116-109 (51.6%) |
| 3 | 119-106 (52.9%) |
| 4 | 118-107 (52.4%) |
| 5 | 119-106 (52.9%) |
| 6 | 115-110 (51.1%) |
| 7 | 97-128 (43.1%) |
| 8 | 110-115 (48.9%) |
| 9 | 110-115 (48.9%) |
| 10 | 112-113 (49.8%) |

## Trouble

- Salamence, 25,949 decisions: none
- Tyranitar, 25,841 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 88-62 (59%) | 76-74 (51%) | +8 |
| 2 | Team A (run5 built-02) | 62-88 (41%) | 68-82 (45%) | -4 |
| 3 | Team B (run3 built-02) | 65-85 (43%) | 75-75 (50%) | -7 |
| 4 | Team A-Volcarona (run6 built-04) | 71-79 (47%) | 95-55 (63%) | -16 |
| 5 | Mega Floette Goodstuff | 80-70 (53%) | 78-72 (52%) | +1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 72-78 (48%) | 53-97 (35%) | +13 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 89-61 (59%) | 92-58 (61%) | -2 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 73-77 (49%) | 56-94 (37%) | +11 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 102-48 (68%) | 71-79 (47%) | +21 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 68-82 (45%) | +5 |
| 11 | Mega Tyranitar Sand | 82-68 (55%) | 68-82 (45%) | +9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 90-60 (60%) | 79-71 (53%) | +7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 86-64 (57%) | 95-55 (63%) | -6 |
| 14 | The Martyrs | 31-119 (21%) | 66-84 (44%) | -23 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 74-76 (49%) | 69-81 (46%) | +3 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 4-6 | 2-8 | 3-7 | 5-5 | 7-3 | 6-4 | 4-6 | 4-6 | 9-1 | 8-2 | 8-2 | 6-4 | 6-4 | 9-1 |
| 2. Team A (run5 built-02) | 5-5 | 7-3 | 6-4 | 3-7 | 3-7 | 6-4 | 2-8 | 2-8 | 4-6 | 6-4 | 5-5 | 3-7 | 2-8 | 5-5 | 3-7 |
| 3. Team B (run3 built-02) | 3-7 | 6-4 | 3-7 | 4-6 | 4-6 | 6-4 | 0-10 | 7-3 | 6-4 | 4-6 | 7-3 | 4-6 | 3-7 | 3-7 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 7-3 | 4-6 | 4-6 | 5-5 | 5-5 | 1-9 | 8-2 | 6-4 | 5-5 | 3-7 | 5-5 | 3-7 | 7-3 | 2-8 |
| 5. Mega Floette Goodstuff | 6-4 | 5-5 | 5-5 | 3-7 | 4-6 | 9-1 | 2-8 | 7-3 | 3-7 | 6-4 | 3-7 | 6-4 | 7-3 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 8-2 | 6-4 | 4-6 | 3-7 | 5-5 | 3-7 | 8-2 | 7-3 | 3-7 | 6-4 | 3-7 | 2-8 | 4-6 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 2-8 | 8-2 | 4-6 | 8-2 | 7-3 | 8-2 | 5-5 | 4-6 | 9-1 | 4-6 | 6-4 | 5-5 | 4-6 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 7-3 | 5-5 | 4-6 | 3-7 | 7-3 | 2-8 | 5-5 | 7-3 | 6-4 | 5-5 | 5-5 | 2-8 | 5-5 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 8-2 | 3-7 | 7-3 | 8-2 | 3-7 | 7-3 | 10-0 | 8-2 | 5-5 | 9-1 | 9-1 | 4-6 | 6-4 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 1-9 | 6-4 | 6-4 | 2-8 | 4-6 | 9-1 | 2-8 | 5-5 | 3-7 | 7-3 | 9-1 | 5-5 | 2-8 | 7-3 | 8-2 |
| 11. Mega Tyranitar Sand | 6-4 | 7-3 | 7-3 | 3-7 | 8-2 | 4-6 | 7-3 | 7-3 | 6-4 | 3-7 | 2-8 | 5-5 | 9-1 | 3-7 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 4-6 | 5-5 | 3-7 | 8-2 | 10-0 | 7-3 | 7-3 | 6-4 | 7-3 | 3-7 | 4-6 | 6-4 | 8-2 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 5-5 | 6-4 | 4-6 | 4-6 | 9-1 | 3-7 | 7-3 | 7-3 | 9-1 | 5-5 | 5-5 | 3-7 | 7-3 | 9-1 |
| 14. The Martyrs | 0-10 | 2-8 | 5-5 | 0-10 | 0-10 | 3-7 | 4-6 | 2-8 | 3-7 | 0-10 | 5-5 | 1-9 | 0-10 | 3-7 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 4-6 | 4-6 | 7-3 | 5-5 | 7-3 | 4-6 | 10-0 | 5-5 | 3-7 | 8-2 | 2-8 | 1-9 | 7-3 | 3-7 |
