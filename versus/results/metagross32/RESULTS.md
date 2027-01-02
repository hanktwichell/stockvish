# Salamence v1.7 against Metagross v0.6, closed sheets

**Salamence 1362-888 Metagross** (60.5% ± 2.3 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 97-53 (64.7%)
- With Salamence as player 1: Salamence 678-447 (60.3%)
- With Metagross as player 1: Salamence 684-441 (60.8%)
- 8.7 turns a game

> Played January 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is stronger than Metagross v0.6 with closed sheets**: 1,362 games to 888, about 74 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 56.3% to 65.8%, so it should hold for other teams too.
> - **Metagross v0.6 shows no clear gain on v0.5.1 here**, which won 38.5% of the same pairings against the same Salamence with the same settings (`../metagross29/`): 39.5% for v0.6, 1.0 points more, ± 2.8.
>   Against v0.5 (35.3%, `../metagross26/`) it is further on.
> - Both sides remember the whole match, starting with nothing. Salamence won 58.9% of rounds 1 to 5 and 62.1% of rounds 6 to 10 (+3.2 points ± 3.4): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves go by the clock.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,972 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross32/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 129-96 (57.3%) |
| 2 | 125-100 (55.6%) |
| 3 | 141-84 (62.7%) |
| 4 | 134-91 (59.6%) |
| 5 | 134-91 (59.6%) |
| 6 | 143-82 (63.6%) |
| 7 | 143-82 (63.6%) |
| 8 | 140-85 (62.2%) |
| 9 | 131-94 (58.2%) |
| 10 | 142-83 (63.1%) |

## Trouble

- Salamence, 25,801 decisions: none
- Metagross, 26,106 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 82-68 (55%) | 69-81 (46%) | +9 |
| 2 | Team A (run5 built-02) | 73-77 (49%) | 66-84 (44%) | +5 |
| 3 | Team B (run3 built-02) | 74-76 (49%) | 39-111 (26%) | +23 |
| 4 | Team A-Volcarona (run6 built-04) | 75-75 (50%) | 62-88 (41%) | +9 |
| 5 | Mega Floette Goodstuff | 99-51 (66%) | 71-79 (47%) | +19 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 80-70 (53%) | 50-100 (33%) | +20 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 119-31 (79%) | 68-82 (45%) | +34 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 62-88 (41%) | +14 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 105-45 (70%) | 64-86 (43%) | +27 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 95-55 (63%) | 53-97 (35%) | +28 |
| 11 | Mega Tyranitar Sand | 97-53 (65%) | 60-90 (40%) | +25 |
| 12 | Mega Floette Goodstuff (Kingambit) | 105-45 (70%) | 64-86 (43%) | +27 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 115-35 (77%) | 72-78 (48%) | +29 |
| 14 | The Martyrs | 56-94 (37%) | 32-118 (21%) | +16 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 104-46 (69%) | 56-94 (37%) | +32 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 5-5 | 9-1 | 6-4 | 4-6 | 4-6 | 4-6 | 4-6 | 4-6 | 3-7 | 7-3 | 5-5 | 7-3 | 9-1 | 8-2 |
| 2. Team A (run5 built-02) | 6-4 | 7-3 | 4-6 | 7-3 | 6-4 | 5-5 | 3-7 | 5-5 | 4-6 | 5-5 | 3-7 | 5-5 | 5-5 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 6-4 | 5-5 | 9-1 | 5-5 | 3-7 | 3-7 | 4-6 | 6-4 | 4-6 | 5-5 | 6-4 | 4-6 | 6-4 | 5-5 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 6-4 | 4-6 | 7-3 | 5-5 | 7-3 | 4-6 | 3-7 | 3-7 | 8-2 | 6-4 | 6-4 | 4-6 | 5-5 | 4-6 |
| 5. Mega Floette Goodstuff | 4-6 | 5-5 | 6-4 | 6-4 | 6-4 | 10-0 | 7-3 | 4-6 | 6-4 | 8-2 | 7-3 | 7-3 | 8-2 | 9-1 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 9-1 | 5-5 | 10-0 | 4-6 | 2-8 | 4-6 | 7-3 | 4-6 | 9-1 | 5-5 | 5-5 | 3-7 | 0-10 | 8-2 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 9-1 | 7-3 | 8-2 | 9-1 | 7-3 | 6-4 | 8-2 | 8-2 | 8-2 | 8-2 | 8-2 | 10-0 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 5-5 | 7-3 | 4-6 | 6-4 | 8-2 | 4-6 | 9-1 | 3-7 | 6-4 | 4-6 | 7-3 | 4-6 | 7-3 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 4-6 | 7-3 | 2-8 | 7-3 | 8-2 | 8-2 | 7-3 | 9-1 | 8-2 | 9-1 | 8-2 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 5-5 | 8-2 | 6-4 | 4-6 | 9-1 | 3-7 | 6-4 | 5-5 | 7-3 | 8-2 | 4-6 | 4-6 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 3-7 | 4-6 | 8-2 | 4-6 | 10-0 | 6-4 | 9-1 | 6-4 | 7-3 | 8-2 | 4-6 | 8-2 | 5-5 | 9-1 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 9-1 | 10-0 | 4-6 | 8-2 | 8-2 | 7-3 | 5-5 | 5-5 | 7-3 | 6-4 | 5-5 | 8-2 | 9-1 | 10-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 7-3 | 7-3 | 8-2 | 7-3 | 8-2 | 9-1 | 5-5 | 9-1 | 9-1 | 9-1 | 7-3 | 6-4 | 6-4 | 8-2 | 10-0 |
| 14. The Martyrs | 3-7 | 3-7 | 7-3 | 4-6 | 1-9 | 5-5 | 2-8 | 6-4 | 6-4 | 4-6 | 2-8 | 1-9 | 2-8 | 7-3 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 6-4 | 8-2 | 10-0 | 6-4 | 6-4 | 8-2 | 7-3 | 6-4 | 5-5 | 9-1 | 8-2 | 3-7 | 8-2 | 9-1 |
