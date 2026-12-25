# Dragonite v1.8 against Tyranitar v1.9, closed sheets

**Dragonite 1061-1189 Tyranitar** (47.2% ± 2.3 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 72-78 (48.0%)
- With Dragonite as player 1: Dragonite 519-606 (46.1%)
- With Tyranitar as player 1: Dragonite 542-583 (48.2%)
- 7.4 turns a game

> Played December 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move each; at team preview 8 s for Dragonite and 7.5 s for Tyranitar. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.9 is a little stronger on these teams**: about 20 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 43.0% to 51.4%, so it isn't certain for other teams.
> - **Tyranitar v1.9 improves on v1.8 with closed sheets too.** The same Dragonite won 52.7% of the same pairings against v1.8 (`../tyranitar8/`), 5.6 points more
>   than here (± 2.8).
> - With open sheets the same two versions played 46.2% ± 2.2 for Dragonite (`../tyranitar9/`), so the sheets make no difference between them that shows.
> - Both remember earlier games, and each met every team 70 to 80 times, far more often than on the ladder. Dragonite won 45.9% of rounds 1 to 5 and 48.4%
>   of rounds 6 to 10 (+2.6 points ± 3.5), which can be chance.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (103,508 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar10/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 93-132 (41.3%) |
| 2 | 111-114 (49.3%) |
| 3 | 91-134 (40.4%) |
| 4 | 112-113 (49.8%) |
| 5 | 109-116 (48.4%) |
| 6 | 104-121 (46.2%) |
| 7 | 109-116 (48.4%) |
| 8 | 101-124 (44.9%) |
| 9 | 117-108 (52.0%) |
| 10 | 114-111 (50.7%) |

## Trouble

- Dragonite, 22,848 decisions: none
- Tyranitar, 22,640 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 80-70 (53%) | 82-68 (55%) | -1 |
| 2 | Team A (run5 built-02) | 80-70 (53%) | 76-74 (51%) | +3 |
| 3 | Team B (run3 built-02) | 68-82 (45%) | 67-83 (45%) | +1 |
| 4 | Team A-Volcarona (run6 built-04) | 65-85 (43%) | 68-82 (45%) | -2 |
| 5 | Mega Floette Goodstuff | 83-67 (55%) | 90-60 (60%) | -5 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 71-79 (47%) | 73-77 (49%) | -1 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 85-65 (57%) | 91-59 (61%) | -4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 61-89 (41%) | 78-72 (52%) | -11 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 81-69 (54%) | 94-56 (63%) | -9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 78-72 (52%) | 84-66 (56%) | -4 |
| 11 | Mega Tyranitar Sand | 78-72 (52%) | 84-66 (56%) | -4 |
| 12 | Mega Floette Goodstuff (Kingambit) | 77-73 (51%) | 88-62 (59%) | -7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 82-68 (55%) | 84-66 (56%) | -1 |
| 14 | The Martyrs | 37-113 (25%) | 52-98 (35%) | -10 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 35-115 (23%) | 78-72 (52%) | -29 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 6-4 | 9-1 | 8-2 | 3-7 | 6-4 | 1-9 | 3-7 | 4-6 | 6-4 | 5-5 | 6-4 | 7-3 | 8-2 | 5-5 |
| 2. Team A (run5 built-02) | 6-4 | 6-4 | 7-3 | 6-4 | 3-7 | 2-8 | 6-4 | 6-4 | 4-6 | 7-3 | 5-5 | 5-5 | 8-2 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 6-4 | 4-6 | 5-5 | 7-3 | 6-4 | 4-6 | 0-10 | 5-5 | 5-5 | 6-4 | 4-6 | 5-5 | 3-7 | 5-5 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 7-3 | 3-7 | 3-7 | 4-6 | 5-5 | 7-3 | 3-7 | 4-6 | 7-3 | 5-5 | 4-6 | 3-7 | 5-5 | 3-7 |
| 5. Mega Floette Goodstuff | 5-5 | 7-3 | 4-6 | 8-2 | 4-6 | 4-6 | 7-3 | 2-8 | 3-7 | 9-1 | 4-6 | 7-3 | 4-6 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 3-7 | 9-1 | 7-3 | 1-9 | 7-3 | 3-7 | 5-5 | 6-4 | 5-5 | 4-6 | 2-8 | 6-4 | 3-7 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 9-1 | 7-3 | 7-3 | 6-4 | 5-5 | 5-5 | 3-7 | 4-6 | 7-3 | 4-6 | 5-5 | 2-8 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 4-6 | 5-5 | 5-5 | 6-4 | 4-6 | 1-9 | 7-3 | 4-6 | 0-10 | 2-8 | 4-6 | 3-7 | 5-5 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 7-3 | 4-6 | 4-6 | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 | 7-3 | 4-6 | 4-6 | 5-5 | 5-5 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 9-1 | 3-7 | 5-5 | 5-5 | 4-6 | 7-3 | 3-7 | 4-6 | 2-8 | 7-3 | 7-3 | 1-9 | 5-5 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 4-6 | 4-6 | 6-4 | 4-6 | 2-8 | 7-3 | 4-6 | 5-5 | 6-4 | 2-8 | 5-5 | 9-1 | 5-5 | 9-1 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 1-9 | 3-7 | 4-6 | 5-5 | 5-5 | 6-4 | 4-6 | 6-4 | 2-8 | 5-5 | 7-3 | 3-7 | 6-4 | 10-0 | 10-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 7-3 | 5-5 | 4-6 | 7-3 | 5-5 | 7-3 | 5-5 | 7-3 | 4-6 | 0-10 | 4-6 | 6-4 | 5-5 | 9-1 | 7-3 |
| 14. The Martyrs | 1-9 | 2-8 | 6-4 | 2-8 | 1-9 | 4-6 | 6-4 | 5-5 | 2-8 | 1-9 | 1-9 | 1-9 | 1-9 | 3-7 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 5-5 | 3-7 | 4-6 | 3-7 | 2-8 | 1-9 | 2-8 | 1-9 | 0-10 | 2-8 | 1-9 | 0-10 | 8-2 | 3-7 |
