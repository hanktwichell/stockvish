# Dragonite v1.17 against Metagross v0.6, closed sheets

**Dragonite 1292-958 Metagross** (57.4% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 93-57 (62.0%)
- With Dragonite as player 1: Dragonite 661-464 (58.8%)
- With Metagross as player 1: Dragonite 631-494 (56.1%)
- 8.6 turns a game

> Played January 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.17 is stronger than Metagross v0.6 with closed sheets**: 1,292 games to 958, about 52 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 53.6% to 61.8%, so it should hold for other teams too.
> - **Metagross v0.6 shows no clear gain on v0.5.1 here**, which won 41.8% of the same pairings against the same Dragonite with the same settings (`../metagross28/`): 42.6% for v0.6, 0.8 points more, ± 2.6.
>   v0.6 is v0.5.1 with a network trained from scratch on 900,000 of its own games instead of 600,000. In its own tests that network won 51.2% against the old one, a gain too small for one match to show.
> - Both sides remember the whole match, starting with nothing. Dragonite won 56.9% of rounds 1 to 5 and 58.0% of rounds 6 to 10 (+1.1 points ± 3.5): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves go by the clock.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - In 9 games of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (115,832 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross31/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 140-85 (62.2%) |
| 2 | 121-104 (53.8%) |
| 3 | 132-93 (58.7%) |
| 4 | 126-99 (56.0%) |
| 5 | 121-104 (53.8%) |
| 6 | 122-103 (54.2%) |
| 7 | 137-88 (60.9%) |
| 8 | 132-93 (58.7%) |
| 9 | 131-94 (58.2%) |
| 10 | 130-95 (57.8%) |

## Trouble

- Dragonite, 25,644 decisions: none
- Metagross, 25,804 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 84-66 (56%) | 75-75 (50%) | +6 |
| 2 | Team A (run5 built-02) | 86-64 (57%) | 61-89 (41%) | +17 |
| 3 | Team B (run3 built-02) | 58-92 (39%) | 48-102 (32%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 77-73 (51%) | 55-95 (37%) | +15 |
| 5 | Mega Floette Goodstuff | 108-42 (72%) | 73-77 (49%) | +23 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 84-66 (56%) | 68-82 (45%) | +11 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 116-34 (77%) | 70-80 (47%) | +31 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 82-68 (55%) | 57-93 (38%) | +17 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 88-62 (59%) | 83-67 (55%) | +3 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 84-66 (56%) | 71-79 (47%) | +9 |
| 11 | Mega Tyranitar Sand | 90-60 (60%) | 66-84 (44%) | +16 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-56 (63%) | 59-91 (39%) | +23 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 102-48 (68%) | 81-69 (54%) | +14 |
| 14 | The Martyrs | 50-100 (33%) | 28-122 (19%) | +15 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 89-61 (59%) | 63-87 (42%) | +17 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 8-2 | 5-5 | 6-4 | 5-5 | 2-8 | 3-7 | 4-6 | 4-6 | 4-6 | 5-5 | 6-4 | 7-3 | 10-0 | 9-1 |
| 2. Team A (run5 built-02) | 5-5 | 6-4 | 8-2 | 5-5 | 4-6 | 7-3 | 4-6 | 4-6 | 7-3 | 5-5 | 8-2 | 5-5 | 6-4 | 8-2 | 4-6 |
| 3. Team B (run3 built-02) | 3-7 | 4-6 | 6-4 | 5-5 | 5-5 | 2-8 | 4-6 | 5-5 | 8-2 | 4-6 | 1-9 | 4-6 | 2-8 | 3-7 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 1-9 | 6-4 | 5-5 | 5-5 | 6-4 | 5-5 | 6-4 | 5-5 | 6-4 | 6-4 | 1-9 | 7-3 | 5-5 | 7-3 | 6-4 |
| 5. Mega Floette Goodstuff | 5-5 | 6-4 | 8-2 | 8-2 | 9-1 | 9-1 | 6-4 | 5-5 | 5-5 | 8-2 | 8-2 | 9-1 | 7-3 | 9-1 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 2-8 | 7-3 | 5-5 | 5-5 | 5-5 | 7-3 | 6-4 | 7-3 | 4-6 | 5-5 | 8-2 | 5-5 | 9-1 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 8-2 | 10-0 | 9-1 | 7-3 | 8-2 | 7-3 | 9-1 | 5-5 | 10-0 | 5-5 | 8-2 | 6-4 | 9-1 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 9-1 | 5-5 | 6-4 | 5-5 | 7-3 | 6-4 | 3-7 | 7-3 | 2-8 | 2-8 | 7-3 | 7-3 | 3-7 | 9-1 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 7-3 | 6-4 | 10-0 | 4-6 | 4-6 | 8-2 | 5-5 | 5-5 | 5-5 | 2-8 | 10-0 | 4-6 | 7-3 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 8-2 | 8-2 | 6-4 | 0-10 | 5-5 | 4-6 | 8-2 | 3-7 | 4-6 | 7-3 | 6-4 | 2-8 | 9-1 | 9-1 |
| 11. Mega Tyranitar Sand | 4-6 | 6-4 | 7-3 | 8-2 | 7-3 | 5-5 | 7-3 | 6-4 | 4-6 | 3-7 | 8-2 | 7-3 | 4-6 | 8-2 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 7-3 | 6-4 | 4-6 | 4-6 | 6-4 | 6-4 | 5-5 | 3-7 | 9-1 | 6-4 | 7-3 | 7-3 | 10-0 | 10-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 6-4 | 7-3 | 7-3 | 7-3 | 10-0 | 7-3 | 9-1 | 3-7 | 8-2 | 6-4 | 4-6 | 7-3 | 9-1 | 7-3 |
| 14. The Martyrs | 6-4 | 2-8 | 7-3 | 4-6 | 1-9 | 2-8 | 4-6 | 5-5 | 2-8 | 0-10 | 7-3 | 0-10 | 1-9 | 7-3 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 8-2 | 6-4 | 8-2 | 6-4 | 6-4 | 4-6 | 10-0 | 3-7 | 7-3 | 8-2 | 3-7 | 3-7 | 8-2 | 4-6 |
