# Dragonite v1.8 against Tyranitar v1.8, closed sheets

**Dragonite 1186-1064 Tyranitar** (52.7% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 80-70 (53.3%)
- With Dragonite as player 1: Dragonite 590-535 (52.4%)
- With Tyranitar as player 1: Dragonite 596-529 (53.0%)
- 7.4 turns a game

> Played December 24 and 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move each; at team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - Dragonite v1.8 is a little stronger on these teams: about 19 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives anything
>   from 49.0% to 56.5%, so it isn't certain for other teams.
> - **Nothing new against the closest earlier match**: v1.7 won 52.1% of the same pairings against Tyranitar v1.5 (`../tyranitar6/`), +0.6 points ± 2.7 pairing
>   by pairing. With closed sheets Dragonite v1.8 is meant to play like v1.7.
> - Tyranitar v1.8 plays like v1.7 here: it only changes the team it uses as Team S on the ladder, and this match has the same 15 teams as all others.
> - With open sheets the same two versions played 53.1% ± 2.1 (`../tyranitar7/`), so the sheets make no difference between them that shows.
> - Both remember earlier games, and each met every team 70 to 80 times, far more often than on the ladder. Dragonite won 54.3% of rounds 1 to 5 and 51.1%
>   of rounds 6 to 10 (-3.2 points ± 3.8), which can be chance.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (103,948 checks), and neither engine ever needed its fallback.
> - The machine restarted once, after about 1,363 games. The match went on from there with the memories as they were.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar8/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 122-103 (54.2%) |
| 2 | 126-99 (56.0%) |
| 3 | 123-102 (54.7%) |
| 4 | 124-101 (55.1%) |
| 5 | 116-109 (51.6%) |
| 6 | 120-105 (53.3%) |
| 7 | 113-112 (50.2%) |
| 8 | 110-115 (48.9%) |
| 9 | 116-109 (51.6%) |
| 10 | 116-109 (51.6%) |

## Trouble

- Dragonite, 22,895 decisions: none
- Tyranitar, 22,852 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 99-51 (66%) | 90-60 (60%) | +6 |
| 2 | Team A (run5 built-02) | 78-72 (52%) | 70-80 (47%) | +5 |
| 3 | Team B (run3 built-02) | 66-84 (44%) | 69-81 (46%) | -2 |
| 4 | Team A-Volcarona (run6 built-04) | 77-73 (51%) | 53-97 (35%) | +16 |
| 5 | Mega Floette Goodstuff | 85-65 (57%) | 80-70 (53%) | +3 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 79-71 (53%) | 61-89 (41%) | +12 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 88-62 (59%) | 86-64 (57%) | +1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 63-87 (42%) | 63-87 (42%) | -0 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 90-60 (60%) | 84-66 (56%) | +4 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 91-59 (61%) | 66-84 (44%) | +17 |
| 11 | Mega Tyranitar Sand | 91-59 (61%) | 71-79 (47%) | +13 |
| 12 | Mega Floette Goodstuff (Kingambit) | 85-65 (57%) | 87-63 (58%) | -1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 90-60 (60%) | 83-67 (55%) | +5 |
| 14 | The Martyrs | 50-100 (33%) | 37-113 (25%) | +9 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 54-96 (36%) | 64-86 (43%) | -7 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 6-4 | 6-4 | 8-2 | 6-4 | 6-4 | 5-5 | 6-4 | 3-7 | 8-2 | 8-2 | 4-6 | 8-2 | 9-1 | 10-0 |
| 2. Team A (run5 built-02) | 5-5 | 6-4 | 5-5 | 7-3 | 8-2 | 6-4 | 3-7 | 3-7 | 5-5 | 6-4 | 8-2 | 4-6 | 4-6 | 5-5 | 3-7 |
| 3. Team B (run3 built-02) | 3-7 | 1-9 | 8-2 | 6-4 | 8-2 | 4-6 | 0-10 | 6-4 | 6-4 | 5-5 | 3-7 | 6-4 | 2-8 | 6-4 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 7-3 | 5-5 | 5-5 | 5-5 | 6-4 | 4-6 | 7-3 | 4-6 | 6-4 | 3-7 | 3-7 | 2-8 | 8-2 | 5-5 |
| 5. Mega Floette Goodstuff | 4-6 | 5-5 | 4-6 | 6-4 | 4-6 | 7-3 | 8-2 | 7-3 | 1-9 | 8-2 | 4-6 | 9-1 | 3-7 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 8-2 | 6-4 | 8-2 | 2-8 | 5-5 | 2-8 | 4-6 | 8-2 | 6-4 | 7-3 | 3-7 | 2-8 | 6-4 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 7-3 | 6-4 | 5-5 | 6-4 | 4-6 | 8-2 | 5-5 | 7-3 | 5-5 | 2-8 | 3-7 | 7-3 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 2-8 | 5-5 | 2-8 | 4-6 | 4-6 | 7-3 | 5-5 | 2-8 | 4-6 | 3-7 | 3-7 | 4-6 | 6-4 | 6-4 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 8-2 | 5-5 | 8-2 | 4-6 | 4-6 | 5-5 | 8-2 | 6-4 | 9-1 | 6-4 | 7-3 | 5-5 | 6-4 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 8-2 | 6-4 | 7-3 | 2-8 | 9-1 | 4-6 | 7-3 | 5-5 | 5-5 | 7-3 | 4-6 | 4-6 | 9-1 | 8-2 |
| 11. Mega Tyranitar Sand | 3-7 | 3-7 | 7-3 | 9-1 | 8-2 | 7-3 | 6-4 | 6-4 | 7-3 | 3-7 | 7-3 | 6-4 | 7-3 | 7-3 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 4-6 | 4-6 | 7-3 | 3-7 | 8-2 | 5-5 | 5-5 | 2-8 | 8-2 | 6-4 | 6-4 | 7-3 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 7-3 | 7-3 | 5-5 | 6-4 | 8-2 | 5-5 | 8-2 | 5-5 | 8-2 | 4-6 | 5-5 | 6-4 | 9-1 | 5-5 |
| 14. The Martyrs | 3-7 | 2-8 | 5-5 | 6-4 | 2-8 | 1-9 | 3-7 | 7-3 | 3-7 | 1-9 | 2-8 | 0-10 | 4-6 | 6-4 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 2-8 | 4-6 | 5-5 | 3-7 | 5-5 | 5-5 | 3-7 | 2-8 | 1-9 | 6-4 | 0-10 | 4-6 | 9-1 | 4-6 |
