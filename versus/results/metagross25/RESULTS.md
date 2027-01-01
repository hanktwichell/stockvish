# Dragonite v1.17 against Metagross v0.5, closed sheets

**Dragonite 1299-951 Metagross** (57.7% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 90-60 (60.0%)
- With Dragonite as player 1: Dragonite 634-491 (56.4%)
- With Metagross as player 1: Dragonite 665-460 (59.1%)
- 8.6 turns a game

> Played January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.17 is stronger than Metagross v0.5 with closed sheets**: 1,299 games to 951, about 54 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 54.0% to 62.4%, so it should hold for other teams too.
> - **Metagross v0.5 did clearly better than v0.4**, which won 36.4% of the same pairings against the same Dragonite with the same settings (`../metagross24/`): 42.3% for v0.5, 5.8 points more, ± 2.8.
>   With other teams the gain could be anything from 1.6 to 9.6 points.
> - Two things changed in v0.5: a network of a new design, which is told directly who outspeeds whom and how much damage they do to each other, and a team preview that no longer leans toward what ladder opponents tend to bring.
>   This match can't tell them apart. In Metagross's own tests without AMX the new network won 52.5% against the old one.
> - Both sides remember the whole match, starting with nothing. Dragonite won 57.2% of rounds 1 to 5 and 58.3% of rounds 6 to 10 (+1.2 points ± 4.0): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. With it v0.5's network gains less on the old one (51.0% in its own tests), so the gain on the ladder may be smaller.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - In one game of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,264 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross25/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 132-93 (58.7%) |
| 2 | 124-101 (55.1%) |
| 3 | 127-98 (56.4%) |
| 4 | 136-89 (60.4%) |
| 5 | 124-101 (55.1%) |
| 6 | 138-87 (61.3%) |
| 7 | 122-103 (54.2%) |
| 8 | 136-89 (60.4%) |
| 9 | 129-96 (57.3%) |
| 10 | 131-94 (58.2%) |

## Trouble

- Dragonite, 25,646 decisions: none
- Metagross, 25,886 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 99-51 (66%) | 76-74 (51%) | +15 |
| 2 | Team A (run5 built-02) | 75-75 (50%) | 58-92 (39%) | +11 |
| 3 | Team B (run3 built-02) | 68-82 (45%) | 56-94 (37%) | +8 |
| 4 | Team A-Volcarona (run6 built-04) | 79-71 (53%) | 49-101 (33%) | +20 |
| 5 | Mega Floette Goodstuff | 102-48 (68%) | 61-89 (41%) | +27 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 78-72 (52%) | 62-88 (41%) | +11 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 114-36 (76%) | 69-81 (46%) | +30 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 77-73 (51%) | 65-85 (43%) | +8 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 97-53 (65%) | 71-79 (47%) | +17 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 87-63 (58%) | 71-79 (47%) | +11 |
| 11 | Mega Tyranitar Sand | 90-60 (60%) | 64-86 (43%) | +17 |
| 12 | Mega Floette Goodstuff (Kingambit) | 97-53 (65%) | 70-80 (47%) | +18 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 100-50 (67%) | 86-64 (57%) | +9 |
| 14 | The Martyrs | 52-98 (35%) | 38-112 (25%) | +9 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 84-66 (56%) | 55-95 (37%) | +19 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 5-5 | 6-4 | 6-4 | 5-5 | 4-6 | 9-1 | 6-4 | 4-6 | 3-7 | 7-3 | 9-1 | 10-0 | 10-0 | 10-0 |
| 2. Team A (run5 built-02) | 4-6 | 6-4 | 3-7 | 5-5 | 6-4 | 7-3 | 3-7 | 7-3 | 6-4 | 4-6 | 4-6 | 4-6 | 4-6 | 7-3 | 5-5 |
| 3. Team B (run3 built-02) | 4-6 | 6-4 | 5-5 | 6-4 | 2-8 | 5-5 | 4-6 | 7-3 | 7-3 | 4-6 | 2-8 | 5-5 | 2-8 | 4-6 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 5-5 | 4-6 | 7-3 | 6-4 | 6-4 | 3-7 | 3-7 | 6-4 | 9-1 | 6-4 | 4-6 | 3-7 | 7-3 | 5-5 |
| 5. Mega Floette Goodstuff | 7-3 | 7-3 | 5-5 | 6-4 | 10-0 | 8-2 | 8-2 | 6-4 | 3-7 | 8-2 | 5-5 | 6-4 | 9-1 | 9-1 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 4-6 | 8-2 | 10-0 | 3-7 | 5-5 | 5-5 | 3-7 | 6-4 | 4-6 | 7-3 | 4-6 | 3-7 | 7-3 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 10-0 | 8-2 | 9-1 | 7-3 | 8-2 | 7-3 | 4-6 | 10-0 | 5-5 | 6-4 | 8-2 | 8-2 | 10-0 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 6-4 | 7-3 | 6-4 | 6-4 | 8-2 | 6-4 | 6-4 | 4-6 | 4-6 | 5-5 | 2-8 | 0-10 | 6-4 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 9-1 | 5-5 | 7-3 | 8-2 | 5-5 | 7-3 | 5-5 | 8-2 | 4-6 | 3-7 | 8-2 | 4-6 | 8-2 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 5-5 | 7-3 | 5-5 | 4-6 | 9-1 | 3-7 | 6-4 | 4-6 | 6-4 | 9-1 | 2-8 | 4-6 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 6-4 | 7-3 | 7-3 | 10-0 | 4-6 | 6-4 | 5-5 | 6-4 | 3-7 | 5-5 | 9-1 | 4-6 | 8-2 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 8-2 | 6-4 | 7-3 | 7-3 | 4-6 | 6-4 | 6-4 | 4-6 | 8-2 | 7-3 | 8-2 | 7-3 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 7-3 | 7-3 | 8-2 | 8-2 | 8-2 | 5-5 | 6-4 | 6-4 | 9-1 | 7-3 | 6-4 | 2-8 | 9-1 | 8-2 |
| 14. The Martyrs | 7-3 | 2-8 | 7-3 | 5-5 | 1-9 | 1-9 | 2-8 | 3-7 | 6-4 | 2-8 | 6-4 | 2-8 | 0-10 | 4-6 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 8-2 | 7-3 | 8-2 | 4-6 | 7-3 | 6-4 | 9-1 | 5-5 | 1-9 | 8-2 | 5-5 | 4-6 | 5-5 | 5-5 |
