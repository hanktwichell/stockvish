# Salamence v1.4 against Tyranitar v1.11, closed sheets

**Salamence 1212-1038 Tyranitar** (53.9% ± 1.9 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 72-78 (48.0%)
- With Salamence as player 1: Salamence 598-527 (53.2%)
- With Tyranitar as player 1: Salamence 614-511 (54.6%)
- 9.5 turns a game

> Played December 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is stronger than Tyranitar v1.11 with closed sheets on these teams**: about 27 rating points. The lead is modest: drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 50.0% to 56.6%.
> - **Tyranitar did 6.1 points better (± 2.3) than v1.10**, which won 40.0% of the same pairings against the same Salamence (`../salamence22/`). With other teams the gain is anything from
>   +1.7 to +11.1. Part of it may come from the newer harness v1.11 plays through.
> - Both sides remember the whole match. Salamence won 53.2% of rounds 1 to 5 and 54.5% of rounds 6 to 10 (+1.2 points ± 4.0): neither memory clearly gains more over time.
> - With open sheets the two were level: Salamence won 50.4% ± 2.2 (`../tyranitar14/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,348 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar16/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 113-112 (50.2%) |
| 2 | 116-109 (51.6%) |
| 3 | 120-105 (53.3%) |
| 4 | 125-100 (55.6%) |
| 5 | 125-100 (55.6%) |
| 6 | 133-92 (59.1%) |
| 7 | 123-102 (54.7%) |
| 8 | 117-108 (52.0%) |
| 9 | 117-108 (52.0%) |
| 10 | 123-102 (54.7%) |

## Trouble

- Salamence, 27,740 decisions: none
- Tyranitar, 27,751 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 96-54 (64%) | 77-73 (51%) | +13 |
| 2 | Team A (run5 built-02) | 84-66 (56%) | 79-71 (53%) | +3 |
| 3 | Team B (run3 built-02) | 70-80 (47%) | 53-97 (35%) | +11 |
| 4 | Team A-Volcarona (run6 built-04) | 70-80 (47%) | 70-80 (47%) | +0 |
| 5 | Mega Floette Goodstuff | 88-62 (59%) | 63-87 (42%) | +17 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 80-70 (53%) | 70-80 (47%) | +7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 81-69 (54%) | 74-76 (49%) | +5 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 66-84 (44%) | 60-90 (40%) | +4 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 93-57 (62%) | 82-68 (55%) | +7 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 78-72 (52%) | 83-67 (55%) | -3 |
| 11 | Mega Tyranitar Sand | 84-66 (56%) | 71-79 (47%) | +9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 95-55 (63%) | 74-76 (49%) | +14 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 92-58 (61%) | 80-70 (53%) | +8 |
| 14 | The Martyrs | 56-94 (37%) | 43-107 (29%) | +9 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 79-71 (53%) | 59-91 (39%) | +13 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 5-5 | 10-0 | 8-2 | 7-3 | 4-6 | 5-5 | 4-6 | 4-6 | 6-4 | 6-4 | 8-2 | 7-3 | 8-2 | 8-2 |
| 2. Team A (run5 built-02) | 4-6 | 4-6 | 5-5 | 7-3 | 6-4 | 6-4 | 5-5 | 8-2 | 4-6 | 4-6 | 5-5 | 5-5 | 7-3 | 8-2 | 6-4 |
| 3. Team B (run3 built-02) | 5-5 | 8-2 | 4-6 | 7-3 | 7-3 | 3-7 | 3-7 | 6-4 | 6-4 | 2-8 | 3-7 | 5-5 | 6-4 | 2-8 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 1-9 | 4-6 | 7-3 | 3-7 | 6-4 | 1-9 | 4-6 | 7-3 | 4-6 | 8-2 | 6-4 | 4-6 | 5-5 | 6-4 | 4-6 |
| 5. Mega Floette Goodstuff | 6-4 | 6-4 | 6-4 | 6-4 | 6-4 | 8-2 | 4-6 | 8-2 | 4-6 | 5-5 | 4-6 | 3-7 | 8-2 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 4-6 | 9-1 | 5-5 | 5-5 | 6-4 | 7-3 | 7-3 | 6-4 | 3-7 | 2-8 | 4-6 | 1-9 | 7-3 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 6-4 | 8-2 | 4-6 | 7-3 | 4-6 | 3-7 | 6-4 | 4-6 | 9-1 | 5-5 | 3-7 | 4-6 | 8-2 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 3-7 | 4-6 | 4-6 | 5-5 | 6-4 | 5-5 | 3-7 | 5-5 | 3-7 | 4-6 | 4-6 | 5-5 | 3-7 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 7-3 | 4-6 | 7-3 | 7-3 | 5-5 | 8-2 | 6-4 | 7-3 | 3-7 | 7-3 | 8-2 | 3-7 | 6-4 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-2 | 1-9 | 4-6 | 5-5 | 6-4 | 7-3 | 2-8 | 7-3 | 3-7 | 3-7 | 7-3 | 4-6 | 3-7 | 9-1 | 9-1 |
| 11. Mega Tyranitar Sand | 8-2 | 4-6 | 8-2 | 2-8 | 7-3 | 8-2 | 7-3 | 4-6 | 6-4 | 3-7 | 3-7 | 9-1 | 4-6 | 8-2 | 3-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 4-6 | 7-3 | 7-3 | 7-3 | 5-5 | 9-1 | 3-7 | 4-6 | 10-0 | 5-5 | 7-3 | 6-4 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 4-6 | 7-3 | 4-6 | 6-4 | 5-5 | 6-4 | 8-2 | 4-6 | 5-5 | 8-2 | 8-2 | 6-4 | 9-1 | 8-2 |
| 14. The Martyrs | 3-7 | 5-5 | 7-3 | 4-6 | 1-9 | 6-4 | 4-6 | 4-6 | 5-5 | 0-10 | 6-4 | 0-10 | 2-8 | 5-5 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 6-4 | 7-3 | 7-3 | 4-6 | 6-4 | 4-6 | 9-1 | 2-8 | 3-7 | 8-2 | 4-6 | 3-7 | 9-1 | 6-4 |
