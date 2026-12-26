# Dragonite v1.7 against Tyranitar v1.4

**Dragonite 1209-1041 Tyranitar** (53.7% ± 2.0 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 80-70 (53.3%)
- With Dragonite as player 1: Dragonite 605-520 (53.8%)
- With Tyranitar as player 1: Dragonite 604-521 (53.7%)
- 7.6 turns a game

> Played December 23 and 24, 2026, as on the ladder: Pokémon Showdown's simulator, neither side seeing the other's sets, spreads or picks. 2 s a
> move each; at team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - Dragonite v1.7 is stronger on these teams: about 26 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives
>   anything from 50.0% to 57.4%, so it is likely but not certain for other teams.
> - **Both remember earlier games**, and each met every team 70 to 80 times, far more often than on the ladder. There is no sign that either gained on the
>   other from it: Dragonite won 54.2% of rounds 1 to 5 and 53.2% of rounds 6 to 10 (-1.0 points ± 3.9).
> - **Dragonite v1.6 did worse in the same games** (`../tyranitar5/`): 46.7%, so v1.7 is +7.1 points ± 2.8 pairing by pairing
>   (+2.1 to +11.9 with the teams drawn afresh), about 49 rating points against this opponent.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (105,024 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar4/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 119-106 (52.9%) |
| 2 | 118-107 (52.4%) |
| 3 | 126-99 (56.0%) |
| 4 | 118-107 (52.4%) |
| 5 | 129-96 (57.3%) |
| 6 | 136-89 (60.4%) |
| 7 | 115-110 (51.1%) |
| 8 | 116-109 (51.6%) |
| 9 | 116-109 (51.6%) |
| 10 | 116-109 (51.6%) |

## Trouble

- Dragonite, 23,111 decisions: none
- Tyranitar, 23,176 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 93-57 (62%) | 84-66 (56%) | +6 |
| 2 | Team A (run5 built-02) | 85-65 (57%) | 63-87 (42%) | +15 |
| 3 | Team B (run3 built-02) | 67-83 (45%) | 58-92 (39%) | +6 |
| 4 | Team A-Volcarona (run6 built-04) | 75-75 (50%) | 67-83 (45%) | +5 |
| 5 | Mega Floette Goodstuff | 89-61 (59%) | 57-93 (38%) | +21 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 79-71 (53%) | 68-82 (45%) | +7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 96-54 (64%) | 86-64 (57%) | +7 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 77-73 (51%) | 65-85 (43%) | +8 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 82-68 (55%) | 71-79 (47%) | +7 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 87-63 (58%) | 69-81 (46%) | +12 |
| 11 | Mega Tyranitar Sand | 91-59 (61%) | 73-77 (49%) | +12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 86-64 (57%) | 76-74 (51%) | +7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 94-56 (63%) | 91-59 (61%) | +2 |
| 14 | The Martyrs | 43-107 (29%) | 43-107 (29%) | +0 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 65-85 (43%) | 70-80 (47%) | -3 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 7-3 | 3-7 | 6-4 | 9-1 | 6-4 | 4-6 | 7-3 | 6-4 | 7-3 | 7-3 | 4-6 | 7-3 | 7-3 | 8-2 |
| 2. Team A (run5 built-02) | 3-7 | 6-4 | 6-4 | 7-3 | 7-3 | 2-8 | 4-6 | 5-5 | 5-5 | 7-3 | 7-3 | 7-3 | 7-3 | 7-3 | 5-5 |
| 3. Team B (run3 built-02) | 4-6 | 7-3 | 4-6 | 8-2 | 4-6 | 2-8 | 0-10 | 7-3 | 8-2 | 3-7 | 4-6 | 8-2 | 2-8 | 3-7 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 2-8 | 6-4 | 7-3 | 8-2 | 4-6 | 6-4 | 4-6 | 4-6 | 5-5 | 4-6 | 5-5 | 4-6 | 9-1 | 3-7 |
| 5. Mega Floette Goodstuff | 5-5 | 5-5 | 4-6 | 5-5 | 8-2 | 8-2 | 6-4 | 5-5 | 5-5 | 7-3 | 2-8 | 8-2 | 3-7 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 7-3 | 7-3 | 5-5 | 6-4 | 6-4 | 6-4 | 3-7 | 6-4 | 5-5 | 3-7 | 5-5 | 2-8 | 6-4 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 10-0 | 9-1 | 5-5 | 7-3 | 3-7 | 3-7 | 8-2 | 6-4 | 7-3 | 7-3 | 6-4 | 4-6 | 6-4 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 4-6 | 6-4 | 6-4 | 6-4 | 5-5 | 7-3 | 4-6 | 5-5 | 4-6 | 4-6 | 6-4 | 3-7 | 7-3 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 9-1 | 6-4 | 5-5 | 6-4 | 4-6 | 5-5 | 6-4 | 6-4 | 5-5 | 6-4 | 4-6 | 3-7 | 4-6 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-8 | 8-2 | 7-3 | 7-3 | 2-8 | 8-2 | 1-9 | 7-3 | 6-4 | 8-2 | 5-5 | 3-7 | 6-4 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 4-6 | 7-3 | 8-2 | 7-3 | 8-2 | 6-4 | 9-1 | 7-3 | 3-7 | 7-3 | 7-3 | 4-6 | 6-4 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 6-4 | 7-3 | 2-8 | 7-3 | 8-2 | 6-4 | 4-6 | 3-7 | 7-3 | 6-4 | 3-7 | 7-3 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 6-4 | 9-1 | 4-6 | 6-4 | 8-2 | 6-4 | 7-3 | 3-7 | 9-1 | 5-5 | 5-5 | 5-5 | 9-1 | 8-2 |
| 14. The Martyrs | 2-8 | 1-9 | 6-4 | 3-7 | 3-7 | 4-6 | 3-7 | 5-5 | 5-5 | 1-9 | 4-6 | 2-8 | 0-10 | 4-6 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 5-5 | 5-5 | 5-5 | 7-3 | 6-4 | 1-9 | 4-6 | 4-6 | 3-7 | 6-4 | 1-9 | 2-8 | 9-1 | 4-6 |
