# Salamence v1.4 against Tyranitar v1.12, closed sheets

**Salamence 1241-1009 Tyranitar** (55.2% ± 2.2 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 74-76 (49.3%)
- With Salamence as player 1: Salamence 616-509 (54.8%)
- With Tyranitar as player 1: Salamence 625-500 (55.6%)
- 9.5 turns a game

> Played December 27 and 28, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is stronger than Tyranitar v1.12 with closed sheets on these teams**: about 36 rating points. The lead is modest: drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 50.2% to 58.5%.
> - **Tyranitar v1.12 did about as well as v1.11**, which won 46.1% of the same pairings against the same Salamence (`../tyranitar16/`): 1.3 points fewer, ± 2.9. Its session expected no gain against engines.
> - Tyranitar plays with v1.11's match settings, not with those v1.12 has on the ladder.
> - Both sides remember the whole match. Salamence won 55.7% of rounds 1 to 5 and 54.6% of rounds 6 to 10 (-1.2 points ± 3.6): neither memory clearly gains more over time.
> - With open sheets the two were about level: Salamence won 51.6% ± 2.2 (`../tyranitar18/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,788 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar20/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 135-90 (60.0%) |
| 2 | 125-100 (55.6%) |
| 3 | 114-111 (50.7%) |
| 4 | 121-104 (53.8%) |
| 5 | 132-93 (58.7%) |
| 6 | 123-102 (54.7%) |
| 7 | 109-116 (48.4%) |
| 8 | 131-94 (58.2%) |
| 9 | 126-99 (56.0%) |
| 10 | 125-100 (55.6%) |

## Trouble

- Salamence, 27,876 decisions: none
- Tyranitar, 27,895 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 86-64 (57%) | 82-68 (55%) | +3 |
| 2 | Team A (run5 built-02) | 79-71 (53%) | 71-79 (47%) | +5 |
| 3 | Team B (run3 built-02) | 70-80 (47%) | 61-89 (41%) | +6 |
| 4 | Team A-Volcarona (run6 built-04) | 86-64 (57%) | 50-100 (33%) | +24 |
| 5 | Mega Floette Goodstuff | 83-67 (55%) | 79-71 (53%) | +3 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 87-63 (58%) | 59-91 (39%) | +19 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 100-50 (67%) | 81-69 (54%) | +13 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 77-73 (51%) | 60-90 (40%) | +11 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 98-52 (65%) | 73-77 (49%) | +17 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 90-60 (60%) | 66-84 (44%) | +16 |
| 11 | Mega Tyranitar Sand | 80-70 (53%) | 74-76 (49%) | +4 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-56 (63%) | 70-80 (47%) | +16 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 80-70 (53%) | 77-73 (51%) | +2 |
| 14 | The Martyrs | 52-98 (35%) | 45-105 (30%) | +5 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 79-71 (53%) | 61-89 (41%) | +12 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 9-1 | 6-4 | 7-3 | 5-5 | 4-6 | 3-7 | 3-7 | 1-9 | 4-6 | 9-1 | 9-1 | 5-5 | 8-2 | 7-3 |
| 2. Team A (run5 built-02) | 2-8 | 2-8 | 9-1 | 7-3 | 7-3 | 6-4 | 4-6 | 3-7 | 5-5 | 5-5 | 6-4 | 6-4 | 7-3 | 6-4 | 4-6 |
| 3. Team B (run3 built-02) | 6-4 | 3-7 | 3-7 | 7-3 | 5-5 | 4-6 | 1-9 | 8-2 | 7-3 | 6-4 | 3-7 | 5-5 | 6-4 | 1-9 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 5-5 | 7-3 | 6-4 | 4-6 | 4-6 | 4-6 | 6-4 | 6-4 | 6-4 | 8-2 | 5-5 | 8-2 | 9-1 | 4-6 |
| 5. Mega Floette Goodstuff | 5-5 | 5-5 | 7-3 | 8-2 | 7-3 | 6-4 | 3-7 | 4-6 | 5-5 | 6-4 | 3-7 | 4-6 | 5-5 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 7-3 | 7-3 | 7-3 | 4-6 | 4-6 | 9-1 | 4-6 | 7-3 | 5-5 | 4-6 | 6-4 | 3-7 | 8-2 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 4-6 | 9-1 | 10-0 | 8-2 | 5-5 | 3-7 | 7-3 | 6-4 | 9-1 | 4-6 | 5-5 | 8-2 | 8-2 | 10-0 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 6-4 | 6-4 | 4-6 | 3-7 | 7-3 | 3-7 | 7-3 | 6-4 | 2-8 | 5-5 | 6-4 | 4-6 | 7-3 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 8-2 | 5-5 | 6-4 | 5-5 | 7-3 | 7-3 | 8-2 | 6-4 | 6-4 | 7-3 | 7-3 | 6-4 | 8-2 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 6-4 | 7-3 | 6-4 | 3-7 | 9-1 | 5-5 | 7-3 | 5-5 | 7-3 | 8-2 | 3-7 | 4-6 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 6-4 | 2-8 | 3-7 | 6-4 | 6-4 | 6-4 | 10-0 | 7-3 | 6-4 | 6-4 | 1-9 | 6-4 | 4-6 | 4-6 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 7-3 | 7-3 | 4-6 | 5-5 | 10-0 | 8-2 | 6-4 | 2-8 | 9-1 | 4-6 | 8-2 | 5-5 | 9-1 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 4-6 | 5-5 | 7-3 | 4-6 | 8-2 | 3-7 | 4-6 | 6-4 | 6-4 | 7-3 | 4-6 | 5-5 | 6-4 | 9-1 |
| 14. The Martyrs | 3-7 | 5-5 | 4-6 | 5-5 | 2-8 | 6-4 | 3-7 | 7-3 | 6-4 | 2-8 | 2-8 | 0-10 | 1-9 | 2-8 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 6-4 | 4-6 | 10-0 | 3-7 | 5-5 | 3-7 | 9-1 | 3-7 | 5-5 | 5-5 | 6-4 | 2-8 | 9-1 | 7-3 |
