# Dragonite v1.15 against Tyranitar v1.13, closed sheets

**Dragonite 941-1309 Tyranitar** (41.8% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 74-76 (49.3%)
- With Dragonite as player 1: Dragonite 481-644 (42.8%)
- With Tyranitar as player 1: Dragonite 460-665 (40.9%)
- 8.9 turns a game

> Played December 30, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.13 is clearly stronger than Dragonite v1.15 with closed sheets**: 1,309 games to 941, about 57 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 39.2% to 45.9%, so it should hold for other teams too.
> - **Tyranitar v1.13 did better than v1.12**, which won 54.4% of the same pairings against the same Dragonite with the same settings (`../tyranitar29/`): 3.8 points more, ± 3.0.
>   With other teams it could be anything from 1.4 points worse to 7.6 better. With open sheets, against Dragonite v1.14.1, the gain was much the same: 3.1 points, ± 2.9 (`../tyranitar32/`).
>   What changed is a network of its own that chooses the moves to search.
> - Dragonite v1.15's moves were chosen for what ladder players really reply, which this match can't show.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays its cautious style, as on the ladder, but without its book of openings.
> - Both sides remember the whole match. Dragonite won 41.2% of rounds 1 to 5 and 42.4% of rounds 6 to 10 (+1.2 points ± 4.0): neither memory clearly gains more over time.
> - In one game of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (117,632 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar33/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 102-123 (45.3%) |
| 2 | 85-140 (37.8%) |
| 3 | 95-130 (42.2%) |
| 4 | 92-133 (40.9%) |
| 5 | 90-135 (40.0%) |
| 6 | 94-131 (41.8%) |
| 7 | 98-127 (43.6%) |
| 8 | 97-128 (43.1%) |
| 9 | 96-129 (42.7%) |
| 10 | 92-133 (40.9%) |

## Trouble

- Dragonite, 26,356 decisions: none
- Tyranitar, 26,130 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 71-79 (47%) | 104-46 (69%) | -22 |
| 2 | Team A (run5 built-02) | 72-78 (48%) | 85-65 (57%) | -9 |
| 3 | Team B (run3 built-02) | 55-95 (37%) | 74-76 (49%) | -13 |
| 4 | Team A-Volcarona (run6 built-04) | 64-86 (43%) | 74-76 (49%) | -7 |
| 5 | Mega Floette Goodstuff | 65-85 (43%) | 86-64 (57%) | -14 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 61-89 (41%) | 84-66 (56%) | -15 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 71-79 (47%) | 99-51 (66%) | -19 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 58-92 (39%) | 77-73 (51%) | -13 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 67-83 (45%) | 97-53 (65%) | -20 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 65-85 (43%) | 92-58 (61%) | -18 |
| 11 | Mega Tyranitar Sand | 65-85 (43%) | 95-55 (63%) | -20 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-71 (53%) | 101-49 (67%) | -15 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 75-75 (50%) | 100-50 (67%) | -17 |
| 14 | The Martyrs | 30-120 (20%) | 55-95 (37%) | -17 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 43-107 (29%) | 86-64 (57%) | -29 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 6-4 | 7-3 | 7-3 | 6-4 | 4-6 | 3-7 | 3-7 | 0-10 | 4-6 | 5-5 | 3-7 | 5-5 | 5-5 | 6-4 |
| 2. Team A (run5 built-02) | 1-9 | 5-5 | 4-6 | 7-3 | 5-5 | 4-6 | 4-6 | 4-6 | 3-7 | 6-4 | 6-4 | 6-4 | 5-5 | 9-1 | 3-7 |
| 3. Team B (run3 built-02) | 3-7 | 4-6 | 7-3 | 8-2 | 4-6 | 0-10 | 1-9 | 5-5 | 9-1 | 1-9 | 1-9 | 2-8 | 5-5 | 1-9 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 2-8 | 7-3 | 4-6 | 5-5 | 5-5 | 3-7 | 3-7 | 4-6 | 6-4 | 5-5 | 3-7 | 6-4 | 7-3 | 1-9 |
| 5. Mega Floette Goodstuff | 2-8 | 4-6 | 2-8 | 3-7 | 6-4 | 5-5 | 2-8 | 4-6 | 5-5 | 7-3 | 2-8 | 6-4 | 5-5 | 9-1 | 3-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 5-5 | 9-1 | 6-4 | 2-8 | 3-7 | 5-5 | 4-6 | 5-5 | 4-6 | 4-6 | 1-9 | 1-9 | 3-7 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 1-9 | 6-4 | 9-1 | 3-7 | 2-8 | 1-9 | 5-5 | 7-3 | 4-6 | 7-3 | 3-7 | 5-5 | 4-6 | 9-1 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 6-4 | 3-7 | 6-4 | 5-5 | 5-5 | 4-6 | 5-5 | 2-8 | 3-7 | 3-7 | 1-9 | 2-8 | 5-5 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 3-7 | 3-7 | 4-6 | 4-6 | 5-5 | 4-6 | 7-3 | 3-7 | 3-7 | 6-4 | 3-7 | 3-7 | 7-3 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 3-7 | 5-5 | 3-7 | 1-9 | 9-1 | 2-8 | 7-3 | 4-6 | 3-7 | 4-6 | 1-9 | 2-8 | 9-1 | 7-3 |
| 11. Mega Tyranitar Sand | 0-10 | 7-3 | 6-4 | 4-6 | 5-5 | 3-7 | 4-6 | 4-6 | 4-6 | 3-7 | 6-4 | 3-7 | 3-7 | 5-5 | 8-2 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 5-5 | 5-5 | 8-2 | 5-5 | 5-5 | 5-5 | 5-5 | 3-7 | 6-4 | 2-8 | 9-1 | 4-6 | 10-0 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 6-4 | 2-8 | 5-5 | 7-3 | 8-2 | 5-5 | 8-2 | 3-7 | 4-6 | 1-9 | 4-6 | 5-5 | 8-2 | 5-5 |
| 14. The Martyrs | 0-10 | 1-9 | 4-6 | 5-5 | 0-10 | 3-7 | 1-9 | 5-5 | 3-7 | 0-10 | 3-7 | 1-9 | 0-10 | 2-8 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 2-8 | 3-7 | 3-7 | 7-3 | 6-4 | 3-7 | 2-8 | 1-9 | 1-9 | 4-6 | 1-9 | 0-10 | 6-4 | 4-6 |
