# Dragonite v1.7 against Salamence v1.0

**Dragonite 1135-1115 Salamence** (50.4% ± 2.7 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 67-83 (44.7%)
- With Dragonite as player 1: Dragonite 566-559 (50.3%)
- With Salamence as player 1: Dragonite 569-556 (50.6%)
- 8.2 turns a game

> Played December 24, 2026, as on the ladder: Pokémon Showdown's simulator, neither side seeing the other's sets, spreads or picks. 2 s a
> move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **The two are level on these teams**: 20 games apart in 2,250, where chance alone would often give more. The range, 47.7% to 53.1%, leaves
>   room for about 20 rating points either way.
> - **They are good with different teams**, so other teams could give another answer: drawing the 15 afresh, as if from a larger pool, gives Dragonite anything from 42.6%
>   to 57.2%. Dragonite did much better with The Martyrs and both Team A versions, Salamence with Raichu-Y Staraptor and Perish Trap.
> - In Salamence's own test it won 115 of 200 against this Dragonite, with other teams (`salamence/match/results/`, unfinished when this was written).
> - Dragonite did 1.6 points worse here than against Tyranitar v1.5 (± 3.6, `../tyranitar6/`) and 3.3 worse than against v1.4 (± 3.2, `../tyranitar4/`), in the same pairings.
> - **Only Dragonite remembers earlier games**, and it met every team 70 to 80 times, far more often than on the ladder. It won 48.8% of
>   rounds 1 to 5 and 52.1% of rounds 6 to 10 (+3.3 points ± 3.6), which can be chance.
> - Salamence isn't prepared for Dragonite: its models of other engines were off.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (112,088 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence1/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 114-111 (50.7%) |
| 2 | 95-130 (42.2%) |
| 3 | 119-106 (52.9%) |
| 4 | 114-111 (50.7%) |
| 5 | 107-118 (47.6%) |
| 6 | 116-109 (51.6%) |
| 7 | 112-113 (49.8%) |
| 8 | 127-98 (56.4%) |
| 9 | 114-111 (50.7%) |
| 10 | 117-108 (52.0%) |

## Trouble

- Dragonite, 24,752 decisions: none
- Salamence, 24,830 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 75-75 (50%) | 84-66 (56%) | -6 |
| 2 | Team A (run5 built-02) | 98-52 (65%) | 74-76 (49%) | +16 |
| 3 | Team B (run3 built-02) | 80-70 (53%) | 60-90 (40%) | +13 |
| 4 | Team A-Volcarona (run6 built-04) | 82-68 (55%) | 55-95 (37%) | +18 |
| 5 | Mega Floette Goodstuff | 93-57 (62%) | 79-71 (53%) | +9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 43-107 (29%) | 61-89 (41%) | -12 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 99-51 (66%) | 83-67 (55%) | +11 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 46-104 (31%) | 67-83 (45%) | -14 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 60-90 (40%) | 91-59 (61%) | -21 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 67-83 (45%) | 89-61 (59%) | -15 |
| 11 | Mega Tyranitar Sand | 91-59 (61%) | 82-68 (55%) | +6 |
| 12 | Mega Floette Goodstuff (Kingambit) | 91-59 (61%) | 93-57 (62%) | -1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 90-60 (60%) | 81-69 (54%) | +6 |
| 14 | The Martyrs | 73-77 (49%) | 39-111 (26%) | +23 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 47-103 (31%) | 77-73 (51%) | -20 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 2-8 | 5-5 | 7-3 | 5-5 | 7-3 | 5-5 | 4-6 | 2-8 | 2-8 | 4-6 | 6-4 | 5-5 | 5-5 | 8-2 | 8-2 |
| 2. Team A (run5 built-02) | 5-5 | 5-5 | 8-2 | 6-4 | 10-0 | 7-3 | 8-2 | 8-2 | 6-4 | 4-6 | 5-5 | 8-2 | 7-3 | 9-1 | 2-8 |
| 3. Team B (run3 built-02) | 4-6 | 5-5 | 5-5 | 7-3 | 2-8 | 5-5 | 5-5 | 5-5 | 8-2 | 6-4 | 3-7 | 2-8 | 10-0 | 6-4 | 7-3 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 | 3-7 | 7-3 | 6-4 | 7-3 | 5-5 | 6-4 | 5-5 | 3-7 | 9-1 | 0-10 |
| 5. Mega Floette Goodstuff | 5-5 | 4-6 | 6-4 | 7-3 | 7-3 | 7-3 | 3-7 | 7-3 | 1-9 | 8-2 | 5-5 | 6-4 | 7-3 | 10-0 | 10-0 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 6-4 | 3-7 | 3-7 | 2-8 | 5-5 | 1-9 | 3-7 | 3-7 | 2-8 | 2-8 | 3-7 | 1-9 | 4-6 | 0-10 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 7-3 | 10-0 | 9-1 | 6-4 | 6-4 | 6-4 | 8-2 | 9-1 | 8-2 | 3-7 | 3-7 | 7-3 | 8-2 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 1-9 | 4-6 | 1-9 | 3-7 | 7-3 | 0-10 | 1-9 | 3-7 | 2-8 | 2-8 | 3-7 | 3-7 | 6-4 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 3-7 | 4-6 | 1-9 | 5-5 | 5-5 | 5-5 | 4-6 | 7-3 | 4-6 | 2-8 | 5-5 | 1-9 | 4-6 | 5-5 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 4-6 | 4-6 | 8-2 | 1-9 | 6-4 | 4-6 | 6-4 | 2-8 | 2-8 | 8-2 | 3-7 | 2-8 | 8-2 | 5-5 |
| 11. Mega Tyranitar Sand | 6-4 | 8-2 | 9-1 | 7-3 | 7-3 | 6-4 | 9-1 | 8-2 | 3-7 | 2-8 | 3-7 | 7-3 | 7-3 | 5-5 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 7-3 | 7-3 | 6-4 | 5-5 | 9-1 | 3-7 | 3-7 | 4-6 | 9-1 | 7-3 | 5-5 | 3-7 | 9-1 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 5-5 | 7-3 | 10-0 | 6-4 | 8-2 | 7-3 | 8-2 | 1-9 | 6-4 | 4-6 | 3-7 | 5-5 | 10-0 | 6-4 |
| 14. The Martyrs | 3-7 | 4-6 | 8-2 | 8-2 | 0-10 | 6-4 | 3-7 | 7-3 | 6-4 | 1-9 | 5-5 | 2-8 | 5-5 | 7-3 | 8-2 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 5-5 | 5-5 | 6-4 | 4-6 | 4-6 | 3-7 | 4-6 | 0-10 | 0-10 | 4-6 | 1-9 | 0-10 | 7-3 | 3-7 |
