# Dragonite v1.17 against Metagross v0.5.1, closed sheets

**Dragonite 1310-940 Metagross** (58.2% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 84-66 (56.0%)
- With Dragonite as player 1: Dragonite 656-469 (58.3%)
- With Metagross as player 1: Dragonite 654-471 (58.1%)
- 8.7 turns a game

> Played January 1 and 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.17 is stronger than Metagross v0.5.1 with closed sheets**: 1,310 games to 940, about 58 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 53.7% to 62.1%, so it should hold for other teams too.
> - **Metagross v0.5.1 shows no gain on v0.5 here**, which won 42.3% of the same pairings against the same Dragonite with the same settings (`../metagross25/`): 41.8% for v0.5.1, 0.5 points less, ± 2.7.
> - v0.5.1's one change is on turn 1 against an opponent who led the same two before: it partly expects what they did then. Against Salamence v1.7 v0.5.1 did 3.2 points better, ± 2.5, and mostly in the later rounds (`../metagross29/`).
>   Here it did no better in those either (41.4% of rounds 6 to 10, v0.5 41.7%).
> - Both sides remember the whole match, starting with nothing. Dragonite won 57.9% of rounds 1 to 5 and 58.6% of rounds 6 to 10 (+0.7 points ± 3.7): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves go by the clock.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - In 2 games of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,832 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross28/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 134-91 (59.6%) |
| 2 | 129-96 (57.3%) |
| 3 | 130-95 (57.8%) |
| 4 | 132-93 (58.7%) |
| 5 | 126-99 (56.0%) |
| 6 | 138-87 (61.3%) |
| 7 | 135-90 (60.0%) |
| 8 | 136-89 (60.4%) |
| 9 | 131-94 (58.2%) |
| 10 | 119-106 (52.9%) |

## Trouble

- Dragonite, 25,804 decisions: none
- Metagross, 26,063 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 89-61 (59%) | 97-53 (65%) | -5 |
| 2 | Team A (run5 built-02) | 78-72 (52%) | 48-102 (32%) | +20 |
| 3 | Team B (run3 built-02) | 76-74 (51%) | 42-108 (28%) | +23 |
| 4 | Team A-Volcarona (run6 built-04) | 72-78 (48%) | 40-110 (27%) | +21 |
| 5 | Mega Floette Goodstuff | 97-53 (65%) | 65-85 (43%) | +21 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 82-68 (55%) | 54-96 (36%) | +19 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 107-43 (71%) | 67-83 (45%) | +27 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 59-91 (39%) | +16 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 101-49 (67%) | 86-64 (57%) | +10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 86-64 (57%) | 65-85 (43%) | +14 |
| 11 | Mega Tyranitar Sand | 89-61 (59%) | 65-85 (43%) | +16 |
| 12 | Mega Floette Goodstuff (Kingambit) | 108-42 (72%) | 70-80 (47%) | +25 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 106-44 (71%) | 80-70 (53%) | +17 |
| 14 | The Martyrs | 54-96 (36%) | 39-111 (26%) | +10 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 82-68 (55%) | 63-87 (42%) | +13 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 7-3 | 6-4 | 6-4 | 8-2 | 3-7 | 5-5 | 3-7 | 3-7 | 5-5 | 6-4 | 8-2 | 8-2 | 10-0 | 5-5 |
| 2. Team A (run5 built-02) | 3-7 | 7-3 | 7-3 | 6-4 | 4-6 | 6-4 | 4-6 | 7-3 | 3-7 | 6-4 | 8-2 | 4-6 | 5-5 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 2-8 | 8-2 | 7-3 | 8-2 | 6-4 | 6-4 | 4-6 | 7-3 | 4-6 | 6-4 | 4-6 | 1-9 | 3-7 | 4-6 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 5-5 | 6-4 | 6-4 | 4-6 | 4-6 | 5-5 | 6-4 | 7-3 | 4-6 | 5-5 | 4-6 | 2-8 | 6-4 | 5-5 |
| 5. Mega Floette Goodstuff | 4-6 | 7-3 | 8-2 | 8-2 | 4-6 | 9-1 | 8-2 | 4-6 | 4-6 | 10-0 | 4-6 | 7-3 | 5-5 | 7-3 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 6-4 | 9-1 | 9-1 | 4-6 | 4-6 | 6-4 | 6-4 | 6-4 | 4-6 | 4-6 | 3-7 | 5-5 | 7-3 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 8-2 | 10-0 | 10-0 | 8-2 | 7-3 | 6-4 | 6-4 | 4-6 | 9-1 | 4-6 | 7-3 | 5-5 | 10-0 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 4-6 | 7-3 | 3-7 | 5-5 | 10-0 | 3-7 | 6-4 | 5-5 | 6-4 | 2-8 | 7-3 | 5-5 | 8-2 | 8-2 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 7-3 | 6-4 | 10-0 | 8-2 | 5-5 | 8-2 | 5-5 | 3-7 | 8-2 | 6-4 | 8-2 | 6-4 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-8 | 8-2 | 5-5 | 6-4 | 5-5 | 9-1 | 4-6 | 4-6 | 2-8 | 6-4 | 9-1 | 5-5 | 4-6 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 9-1 | 8-2 | 7-3 | 6-4 | 4-6 | 8-2 | 8-2 | 6-4 | 1-9 | 7-3 | 9-1 | 1-9 | 6-4 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 6-4 | 7-3 | 9-1 | 8-2 | 7-3 | 8-2 | 9-1 | 4-6 | 8-2 | 6-4 | 6-4 | 9-1 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 2-8 | 8-2 | 6-4 | 7-3 | 9-1 | 9-1 | 8-2 | 6-4 | 6-4 | 7-3 | 7-3 | 8-2 | 8-2 | 8-2 | 7-3 |
| 14. The Martyrs | 1-9 | 4-6 | 8-2 | 5-5 | 2-8 | 5-5 | 1-9 | 5-5 | 3-7 | 3-7 | 5-5 | 1-9 | 2-8 | 5-5 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 8-2 | 8-2 | 10-0 | 4-6 | 8-2 | 5-5 | 9-1 | 4-6 | 2-8 | 8-2 | 2-8 | 2-8 | 6-4 | 3-7 |
