# Dragonite v1.15 against Salamence v1.6, closed sheets

**Dragonite 863-1387 Salamence** (38.4% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 64-86 (42.7%)
- With Dragonite as player 1: Dragonite 434-691 (38.6%)
- With Salamence as player 1: Dragonite 429-696 (38.1%)
- 8.3 turns a game

> Played December 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and 8 s or 35 searches at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 is clearly stronger than Dragonite v1.15 with closed sheets**: 1,387 games to 863, about 82 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 34.9% to 42.0%, so it should hold for other teams too.
> - **Dragonite v1.15 did much worse than v1.14.1**, which won 47.2% of the same pairings against the same Salamence under the same conditions (`../salamence30/`): 8.8 points less, ± 2.9.
>   v1.15 keeps v1.14.1's team preview but chooses its battle moves itself; v1.14.1 left them to Salamence's program. The time limit on its preview, the settings of its style and nothing else differ besides, so most of the gap should be the moves.
> - Its session expected this. v1.15 was chosen because its moves do better against what ladder players really reply (0.63 ± 0.34 points a move in its study), which this match can't show. The ladder decides that.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays its cautious style, as on the ladder, but without its book of openings.
> - Both sides remember the whole match. Dragonite won 38.8% of rounds 1 to 5 and 37.9% of rounds 6 to 10 (-1.0 points ± 3.9): neither memory clearly gains more over time.
> - In eight games of the 2,250 a preview ran without its second, wide network (`preview` in `games.jsonl`): four of Dragonite's, three of Salamence's and one with both. That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (113,028 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence31/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 99-126 (44.0%) |
| 2 | 80-145 (35.6%) |
| 3 | 80-145 (35.6%) |
| 4 | 91-134 (40.4%) |
| 5 | 87-138 (38.7%) |
| 6 | 83-142 (36.9%) |
| 7 | 83-142 (36.9%) |
| 8 | 87-138 (38.7%) |
| 9 | 85-140 (37.8%) |
| 10 | 88-137 (39.1%) |

## Trouble

- Dragonite, 25,173 decisions: none
- Salamence, 24,919 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 68-82 (45%) | 103-47 (69%) | -23 |
| 2 | Team A (run5 built-02) | 67-83 (45%) | 97-53 (65%) | -20 |
| 3 | Team B (run3 built-02) | 36-114 (24%) | 86-64 (57%) | -33 |
| 4 | Team A-Volcarona (run6 built-04) | 58-92 (39%) | 84-66 (56%) | -17 |
| 5 | Mega Floette Goodstuff | 69-81 (46%) | 96-54 (64%) | -18 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 50-100 (33%) | 92-58 (61%) | -28 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 69-81 (46%) | 104-46 (69%) | -23 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 54-96 (36%) | 83-67 (55%) | -19 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 65-85 (43%) | 113-37 (75%) | -32 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 60-90 (40%) | 96-54 (64%) | -24 |
| 11 | Mega Tyranitar Sand | 56-94 (37%) | 87-63 (58%) | -21 |
| 12 | Mega Floette Goodstuff (Kingambit) | 71-79 (47%) | 103-47 (69%) | -21 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 70-80 (47%) | 99-51 (66%) | -19 |
| 14 | The Martyrs | 25-125 (17%) | 52-98 (35%) | -18 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 45-105 (30%) | 92-58 (61%) | -31 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 4-6 | 5-5 | 5-5 | 7-3 | 3-7 | 2-8 | 3-7 | 4-6 | 1-9 | 3-7 | 10-0 | 7-3 | 8-2 | 3-7 |
| 2. Team A (run5 built-02) | 4-6 | 7-3 | 4-6 | 5-5 | 7-3 | 5-5 | 3-7 | 3-7 | 3-7 | 5-5 | 7-3 | 4-6 | 2-8 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 2-8 | 6-4 | 2-8 | 2-8 | 3-7 | 0-10 | 2-8 | 5-5 | 1-9 | 3-7 | 0-10 | 3-7 | 2-8 | 4-6 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 0-10 | 0-10 | 3-7 | 7-3 | 5-5 | 5-5 | 5-5 | 4-6 | 0-10 | 7-3 | 4-6 | 2-8 | 7-3 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 3-7 | 3-7 | 6-4 | 4-6 | 4-6 | 4-6 | 3-7 | 4-6 | 3-7 | 8-2 | 3-7 | 4-6 | 6-4 | 8-2 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 3-7 | 4-6 | 4-6 | 1-9 | 5-5 | 5-5 | 4-6 | 4-6 | 1-9 | 2-8 | 1-9 | 3-7 | 6-4 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-7 | 1-9 | 7-3 | 4-6 | 5-5 | 4-6 | 6-4 | 8-2 | 3-7 | 4-6 | 4-6 | 5-5 | 5-5 | 5-5 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 3-7 | 3-7 | 6-4 | 4-6 | 3-7 | 2-8 | 5-5 | 0-10 | 5-5 | 4-6 | 4-6 | 2-8 | 5-5 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-6 | 4-6 | 2-8 | 2-8 | 3-7 | 4-6 | 6-4 | 5-5 | 4-6 | 2-8 | 7-3 | 4-6 | 4-6 | 6-4 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 4-6 | 2-8 | 3-7 | 2-8 | 5-5 | 2-8 | 6-4 | 5-5 | 1-9 | 8-2 | 1-9 | 1-9 | 10-0 | 6-4 |
| 11. Mega Tyranitar Sand | 1-9 | 3-7 | 7-3 | 6-4 | 4-6 | 5-5 | 4-6 | 5-5 | 3-7 | 1-9 | 5-5 | 1-9 | 4-6 | 6-4 | 1-9 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 4-6 | 5-5 | 6-4 | 2-8 | 6-4 | 3-7 | 2-8 | 1-9 | 9-1 | 3-7 | 6-4 | 3-7 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 7-3 | 5-5 | 5-5 | 5-5 | 8-2 | 2-8 | 3-7 | 1-9 | 4-6 | 7-3 | 2-8 | 2-8 | 9-1 | 6-4 |
| 14. The Martyrs | 2-8 | 1-9 | 3-7 | 0-10 | 1-9 | 0-10 | 0-10 | 6-4 | 0-10 | 0-10 | 2-8 | 0-10 | 2-8 | 5-5 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 3-7 | 6-4 | 7-3 | 1-9 | 1-9 | 1-9 | 4-6 | 5-5 | 3-7 | 4-6 | 0-10 | 1-9 | 4-6 | 2-8 |
