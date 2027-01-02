# Metagross v0.5.1 against Tyranitar v1.14, closed sheets

**Metagross 1004-1246 Tyranitar** (44.6% ± 2.3 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 76-74 (50.7%)
- With Metagross as player 1: Metagross 490-635 (43.6%)
- With Tyranitar as player 1: Metagross 514-611 (45.7%)
- 9.4 turns a game

> Played January 1 and 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.14 is stronger than Metagross v0.5.1 with closed sheets**: 1,246 games to 1,004, about 38 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 40.5% to 49.6%, so it should hold for other teams too.
> - **Metagross v0.5.1 shows no clear gain on v0.5 here**, which won 43.8% of the same pairings against the same Tyranitar with the same settings (`../metagross27/`): 44.6% for v0.5.1, 0.8 points more, ± 2.8.
> - **Over its three matches v0.5.1 gained 1.2 points on v0.5**, ± 1.6, which is within chance: 0.5 less against Dragonite v1.17 (`../metagross28/`), 3.2 more against Salamence v1.7 (`../metagross29/`) and 0.8 more here.
>   Its one change is on turn 1 against an opponent who led the same two before: it partly expects what they did then. So these matches don't show that this helps, nor that it harms.
> - Both sides remember the whole match, starting with nothing. Metagross won 44.0% of rounds 1 to 5 and 45.2% of rounds 6 to 10 (+1.2 points ± 4.1): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves and previews go by the clock.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (122,952 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross30/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 98-127 (43.6%) |
| 2 | 101-124 (44.9%) |
| 3 | 92-133 (40.9%) |
| 4 | 99-126 (44.0%) |
| 5 | 105-120 (46.7%) |
| 6 | 107-118 (47.6%) |
| 7 | 101-124 (44.9%) |
| 8 | 109-116 (48.4%) |
| 9 | 94-131 (41.8%) |
| 10 | 98-127 (43.6%) |

## Trouble

- Metagross, 27,625 decisions: none
- Tyranitar, 27,351 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 85-65 (57%) | 90-60 (60%) | -3 |
| 2 | Team A (run5 built-02) | 68-82 (45%) | 78-72 (52%) | -7 |
| 3 | Team B (run3 built-02) | 52-98 (35%) | 60-90 (40%) | -5 |
| 4 | Team A-Volcarona (run6 built-04) | 63-87 (42%) | 69-81 (46%) | -4 |
| 5 | Mega Floette Goodstuff | 78-72 (52%) | 100-50 (67%) | -15 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 60-90 (40%) | 87-63 (58%) | -18 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 64-86 (43%) | 110-40 (73%) | -31 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 63-87 (42%) | 70-80 (47%) | -5 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 71-79 (47%) | 94-56 (63%) | -15 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 83-67 (55%) | 76-74 (51%) | +5 |
| 11 | Mega Tyranitar Sand | 71-79 (47%) | 82-68 (55%) | -7 |
| 12 | Mega Floette Goodstuff (Kingambit) | 73-77 (49%) | 101-49 (67%) | -19 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 75-75 (50%) | 96-54 (64%) | -14 |
| 14 | The Martyrs | 35-115 (23%) | 53-97 (35%) | -12 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 63-87 (42%) | 80-70 (53%) | -11 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 7-3 | 7-3 | 5-5 | 7-3 | 5-5 | 2-8 | 6-4 | 4-6 | 7-3 | 5-5 | 3-7 | 7-3 | 6-4 | 8-2 |
| 2. Team A (run5 built-02) | 2-8 | 4-6 | 7-3 | 6-4 | 3-7 | 4-6 | 4-6 | 3-7 | 3-7 | 8-2 | 5-5 | 7-3 | 4-6 | 8-2 | 0-10 |
| 3. Team B (run3 built-02) | 2-8 | 4-6 | 7-3 | 9-1 | 3-7 | 0-10 | 0-10 | 5-5 | 4-6 | 4-6 | 2-8 | 3-7 | 2-8 | 3-7 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 4-6 | 7-3 | 5-5 | 4-6 | 1-9 | 3-7 | 4-6 | 2-8 | 4-6 | 7-3 | 5-5 | 2-8 | 6-4 | 5-5 |
| 5. Mega Floette Goodstuff | 4-6 | 7-3 | 2-8 | 8-2 | 5-5 | 6-4 | 1-9 | 5-5 | 3-7 | 7-3 | 4-6 | 2-8 | 6-4 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 3-7 | 8-2 | 7-3 | 1-9 | 5-5 | 0-10 | 3-7 | 5-5 | 2-8 | 6-4 | 1-9 | 4-6 | 8-2 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 7-3 | 8-2 | 1-9 | 1-9 | 2-8 | 6-4 | 7-3 | 3-7 | 9-1 | 5-5 | 2-8 | 3-7 | 2-8 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 7-3 | 4-6 | 4-6 | 4-6 | 4-6 | 0-10 | 8-2 | 2-8 | 4-6 | 2-8 | 6-4 | 3-7 | 6-4 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 5-5 | 2-8 | 6-4 | 5-5 | 4-6 | 5-5 | 4-6 | 3-7 | 5-5 | 2-8 | 5-5 | 6-4 | 6-4 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 4-6 | 5-5 | 6-4 | 1-9 | 9-1 | 3-7 | 8-2 | 5-5 | 8-2 | 9-1 | 1-9 | 2-8 | 8-2 | 7-3 |
| 11. Mega Tyranitar Sand | 6-4 | 5-5 | 8-2 | 5-5 | 5-5 | 5-5 | 5-5 | 5-5 | 7-3 | 3-7 | 4-6 | 2-8 | 2-8 | 7-3 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 4-6 | 8-2 | 7-3 | 2-8 | 5-5 | 2-8 | 5-5 | 5-5 | 4-6 | 3-7 | 4-6 | 6-4 | 7-3 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 3-7 | 5-5 | 3-7 | 4-6 | 4-6 | 1-9 | 7-3 | 5-5 | 6-4 | 8-2 | 4-6 | 5-5 | 9-1 | 9-1 |
| 14. The Martyrs | 1-9 | 2-8 | 7-3 | 4-6 | 0-10 | 3-7 | 6-4 | 3-7 | 1-9 | 1-9 | 3-7 | 1-9 | 1-9 | 2-8 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 6-4 | 5-5 | 5-5 | 5-5 | 6-4 | 2-8 | 7-3 | 4-6 | 2-8 | 3-7 | 3-7 | 1-9 | 9-1 | 4-6 |
