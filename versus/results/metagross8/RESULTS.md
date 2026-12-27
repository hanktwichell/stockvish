# Metagross v0.2 against Tyranitar v1.11, closed sheets

**Metagross 836-1414 Tyranitar** (37.2% ± 2.1 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 53-97 (35.3%)
- With Metagross as player 1: Metagross 429-696 (38.1%)
- With Tyranitar as player 1: Metagross 407-718 (36.2%)
- 8.8 turns a game

> Played December 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.11 is much stronger than Metagross v0.2 with closed sheets**: about 91 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 33.4% to 40.9%, so it should hold for other teams too.
> - **Tyranitar did 5.9 points better (± 2.6) than v1.10**, which won 57.0% of the same pairings against the same Metagross (`../metagross6/`). With other teams the gain is anything from
>   +0.5 to +11.2. Part of it may come from the newer harness v1.11 plays through.
> - With open sheets the two were about level: Metagross won 48.7% ± 2.0 (`../metagross7/`). The two matches differ in more than the sheets: with closed ones Tyranitar also remembers the whole match
>   instead of one set, and the engines use other settings.
> - Tyranitar remembers the whole match and Metagross keeps no memory. Metagross won 39.0% of rounds 1 to 5 and 35.3% of rounds 6 to 10 (-3.7 points ± 4.1): it may be that Tyranitar's memory helps
>   over time, but that isn't shown.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (118,232 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross8/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 90-135 (40.0%) |
| 2 | 83-142 (36.9%) |
| 3 | 98-127 (43.6%) |
| 4 | 86-139 (38.2%) |
| 5 | 82-143 (36.4%) |
| 6 | 86-139 (38.2%) |
| 7 | 80-145 (35.6%) |
| 8 | 76-149 (33.8%) |
| 9 | 79-146 (35.1%) |
| 10 | 76-149 (33.8%) |

## Trouble

- Metagross, 26,463 decisions: none
- Tyranitar, 25,983 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 63-87 (42%) | 88-62 (59%) | -17 |
| 2 | Team A (run5 built-02) | 55-95 (37%) | 98-52 (65%) | -29 |
| 3 | Team B (run3 built-02) | 48-102 (32%) | 81-69 (54%) | -22 |
| 4 | Team A-Volcarona (run6 built-04) | 54-96 (36%) | 99-51 (66%) | -30 |
| 5 | Mega Floette Goodstuff | 50-100 (33%) | 104-46 (69%) | -36 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 49-101 (33%) | 87-63 (58%) | -25 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 63-87 (42%) | 118-32 (79%) | -37 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 52-98 (35%) | 78-72 (52%) | -17 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 63-87 (42%) | 103-47 (69%) | -27 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 57-93 (38%) | 96-54 (64%) | -26 |
| 11 | Mega Tyranitar Sand | 64-86 (43%) | 97-53 (65%) | -22 |
| 12 | Mega Floette Goodstuff (Kingambit) | 62-88 (41%) | 98-52 (65%) | -24 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-73 (51%) | 111-39 (74%) | -23 |
| 14 | The Martyrs | 28-122 (19%) | 80-70 (53%) | -35 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 51-99 (34%) | 76-74 (51%) | -17 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 5-5 | 7-3 | 4-6 | 4-6 | 3-7 | 4-6 | 5-5 | 3-7 | 3-7 | 5-5 | 2-8 | 4-6 | 4-6 | 7-3 |
| 2. Team A (run5 built-02) | 3-7 | 4-6 | 6-4 | 4-6 | 5-5 | 5-5 | 1-9 | 5-5 | 1-9 | 4-6 | 5-5 | 6-4 | 2-8 | 3-7 | 1-9 |
| 3. Team B (run3 built-02) | 3-7 | 6-4 | 4-6 | 3-7 | 2-8 | 1-9 | 3-7 | 3-7 | 7-3 | 2-8 | 0-10 | 6-4 | 4-6 | 0-10 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 1-9 | 4-6 | 3-7 | 4-6 | 5-5 | 2-8 | 3-7 | 2-8 | 5-5 | 5-5 | 5-5 | 3-7 | 7-3 | 2-8 |
| 5. Mega Floette Goodstuff | 3-7 | 1-9 | 3-7 | 1-9 | 2-8 | 5-5 | 2-8 | 4-6 | 2-8 | 9-1 | 2-8 | 2-8 | 2-8 | 6-4 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 1-9 | 8-2 | 1-9 | 0-10 | 6-4 | 1-9 | 7-3 | 4-6 | 0-10 | 5-5 | 3-7 | 2-8 | 3-7 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 6-4 | 6-4 | 2-8 | 1-9 | 2-8 | 3-7 | 1-9 | 8-2 | 2-8 | 3-7 | 1-9 | 8-2 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-7 | 3-7 | 4-6 | 2-8 | 4-6 | 6-4 | 2-8 | 4-6 | 4-6 | 2-8 | 4-6 | 3-7 | 2-8 | 3-7 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 6-4 | 1-9 | 4-6 | 4-6 | 2-8 | 2-8 | 5-5 | 5-5 | 2-8 | 3-7 | 7-3 | 5-5 | 4-6 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 2-8 | 7-3 | 2-8 | 3-7 | 7-3 | 2-8 | 6-4 | 1-9 | 2-8 | 5-5 | 0-10 | 2-8 | 7-3 | 7-3 |
| 11. Mega Tyranitar Sand | 7-3 | 2-8 | 7-3 | 3-7 | 6-4 | 4-6 | 4-6 | 6-4 | 5-5 | 2-8 | 2-8 | 3-7 | 3-7 | 5-5 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 3-7 | 1-9 | 5-5 | 3-7 | 7-3 | 3-7 | 4-6 | 3-7 | 6-4 | 4-6 | 4-6 | 3-7 | 6-4 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 7-3 | 4-6 | 6-4 | 6-4 | 2-8 | 6-4 | 1-9 | 7-3 | 3-7 | 7-3 | 5-5 | 5-5 | 4-6 | 7-3 | 7-3 |
| 14. The Martyrs | 1-9 | 3-7 | 2-8 | 2-8 | 1-9 | 2-8 | 3-7 | 4-6 | 3-7 | 1-9 | 2-8 | 0-10 | 0-10 | 2-8 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 3-7 | 3-7 | 5-5 | 4-6 | 3-7 | 0-10 | 6-4 | 3-7 | 1-9 | 4-6 | 3-7 | 2-8 | 5-5 | 6-4 |
