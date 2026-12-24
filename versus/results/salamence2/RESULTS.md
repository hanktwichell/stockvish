# Salamence v1.0 against Tyranitar v1.7

**Salamence 1219-1031 Tyranitar** (54.2% ± 2.4 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 84-66 (56.0%)
- With Salamence as player 1: Salamence 623-502 (55.4%)
- With Tyranitar as player 1: Salamence 596-529 (53.0%)
- 8.7 turns a game

> Played December 24, 2026, as on the ladder: Pokémon Showdown's simulator, neither side seeing the other's sets, spreads or picks. 2 s a
> move each; at team preview 8 s for Salamence and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - Salamence v1.0 is stronger on these teams: about 29 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives
>   anything from 49.2% to 59.8%, so it is likely but not certain for other teams.
> - **Tyranitar v1.7 plays like v1.5 here.** What changed since is for best-of-three with open team sheets, or for games past turn 40. v1.8 only
>   changes the team it uses as Team S on the ladder; this match has the same 15 teams as all others.
> - Dragonite v1.7 won 52.1% of the same pairings against Tyranitar v1.5 (`../tyranitar6/`). Salamence did 2.1 points better (± 3.2), which can be chance,
>   and the two are level with each other (`../salamence1/`).
> - **Only Tyranitar remembers earlier games**, and it met every team 70 to 80 times, far more often than on the ladder. There is no sign that it gained
>   from it: Salamence won 54.7% of rounds 1 to 5 and 53.7% of rounds 6 to 10 (-1.0 points ± 3.6).
> - Salamence isn't prepared for Tyranitar: its models of other engines were off.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,664 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence2/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 119-106 (52.9%) |
| 2 | 120-105 (53.3%) |
| 3 | 123-102 (54.7%) |
| 4 | 136-89 (60.4%) |
| 5 | 117-108 (52.0%) |
| 6 | 114-111 (50.7%) |
| 7 | 133-92 (59.1%) |
| 8 | 116-109 (51.6%) |
| 9 | 131-94 (58.2%) |
| 10 | 110-115 (48.9%) |

## Trouble

- Salamence, 25,937 decisions: none
- Tyranitar, 25,909 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-59 (61%) | 69-81 (46%) | +15 |
| 2 | Team A (run5 built-02) | 77-73 (51%) | 71-79 (47%) | +4 |
| 3 | Team B (run3 built-02) | 73-77 (49%) | 63-87 (42%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 64-86 (43%) | 83-67 (55%) | -13 |
| 5 | Mega Floette Goodstuff | 77-73 (51%) | 67-83 (45%) | +7 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 85-65 (57%) | 47-103 (31%) | +25 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 94-56 (63%) | 101-49 (67%) | -5 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 75-75 (50%) | 56-94 (37%) | +13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 93-57 (62%) | 78-72 (52%) | +10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 78-72 (52%) | 71-79 (47%) | +5 |
| 11 | Mega Tyranitar Sand | 96-54 (64%) | 63-87 (42%) | +22 |
| 12 | Mega Floette Goodstuff (Kingambit) | 78-72 (52%) | 65-85 (43%) | +9 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 100-50 (67%) | 79-71 (53%) | +14 |
| 14 | The Martyrs | 47-103 (31%) | 56-94 (37%) | -6 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 91-59 (61%) | 62-88 (41%) | +19 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 7-3 | 6-4 | 7-3 | 7-3 | 8-2 | 3-7 | 9-1 | 4-6 | 6-4 | 7-3 | 7-3 | 5-5 | 5-5 | 7-3 |
| 2. Team A (run5 built-02) | 7-3 | 5-5 | 5-5 | 3-7 | 5-5 | 7-3 | 2-8 | 8-2 | 6-4 | 3-7 | 4-6 | 7-3 | 4-6 | 6-4 | 5-5 |
| 3. Team B (run3 built-02) | 4-6 | 6-4 | 5-5 | 6-4 | 6-4 | 7-3 | 1-9 | 4-6 | 7-3 | 6-4 | 5-5 | 6-4 | 4-6 | 3-7 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 4-6 | 2-8 | 5-5 | 4-6 | 4-6 | 2-8 | 3-7 | 2-8 | 4-6 | 6-4 | 7-3 | 6-4 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 2-8 | 3-7 | 6-4 | 2-8 | 5-5 | 9-1 | 2-8 | 7-3 | 3-7 | 6-4 | 4-6 | 6-4 | 7-3 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 9-1 | 6-4 | 4-6 | 3-7 | 7-3 | 5-5 | 3-7 | 4-6 | 2-8 | 6-4 | 8-2 | 4-6 | 7-3 | 9-1 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 4-6 | 9-1 | 4-6 | 5-5 | 3-7 | 6-4 | 10-0 | 8-2 | 10-0 | 8-2 | 5-5 | 5-5 | 6-4 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 4-6 | 6-4 | 6-4 | 4-6 | 5-5 | 3-7 | 9-1 | 5-5 | 2-8 | 5-5 | 7-3 | 4-6 | 4-6 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 6-4 | 4-6 | 5-5 | 8-2 | 9-1 | 4-6 | 8-2 | 4-6 | 6-4 | 7-3 | 7-3 | 6-4 | 8-2 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 7-3 | 6-4 | 3-7 | 6-4 | 8-2 | 0-10 | 4-6 | 4-6 | 6-4 | 7-3 | 3-7 | 1-9 | 8-2 | 10-0 |
| 11. Mega Tyranitar Sand | 7-3 | 6-4 | 7-3 | 5-5 | 8-2 | 7-3 | 6-4 | 8-2 | 6-4 | 4-6 | 7-3 | 9-1 | 6-4 | 4-6 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 6-4 | 7-3 | 6-4 | 5-5 | 6-4 | 4-6 | 5-5 | 1-9 | 8-2 | 2-8 | 3-7 | 8-2 | 6-4 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 5-5 | 6-4 | 3-7 | 6-4 | 9-1 | 5-5 | 6-4 | 8-2 | 10-0 | 8-2 | 4-6 | 8-2 | 9-1 | 8-2 |
| 14. The Martyrs | 2-8 | 2-8 | 6-4 | 1-9 | 1-9 | 5-5 | 5-5 | 4-6 | 4-6 | 0-10 | 3-7 | 0-10 | 1-9 | 6-4 | 7-3 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 8-2 | 5-5 | 6-4 | 7-3 | 10-0 | 9-1 | 1-9 | 6-4 | 6-4 | 6-4 | 8-2 | 6-4 | 2-8 | 6-4 | 5-5 |
