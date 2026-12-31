# Dragonite v1.16 against Metagross v0.4, closed sheets

**Dragonite 1436-814 Metagross** (63.8% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 91-59 (60.7%)
- With Dragonite as player 1: Dragonite 723-402 (64.3%)
- With Metagross as player 1: Dragonite 713-412 (63.4%)
- 8.8 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.16 is much stronger than Metagross v0.4 with closed sheets**: 1,436 games to 814, about 99 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 59.4% to 67.5%, so it should hold for other teams too.
> - **It did far better than Dragonite v1.15**, which won 52.6% of the same pairings against the same Metagross with the same settings (`../metagross15/`): 11.2 points more, ± 3.1.
>   With other teams the gain could be anything from 3.8 to 17.0 points.
> - The reason is most likely who chooses the moves. v1.15 chose its own, aimed at what ladder players really reply; v1.16 leaves every choice to Salamence v1.7's program.
>   Salamence v1.6 did about as well against this Metagross: 65.1% (`../metagross16/`). v1.14.1, which also played Salamence's moves, never met v0.4.
> - Both sides remember the whole match, starting with nothing. Dragonite won 63.6% of rounds 1 to 5 and 64.1% of rounds 6 to 10 (+0.5 points ± 3.4): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,868 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross20/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 151-74 (67.1%) |
| 2 | 140-85 (62.2%) |
| 3 | 137-88 (60.9%) |
| 4 | 139-86 (61.8%) |
| 5 | 148-77 (65.8%) |
| 6 | 136-89 (60.4%) |
| 7 | 150-75 (66.7%) |
| 8 | 147-78 (65.3%) |
| 9 | 137-88 (60.9%) |
| 10 | 151-74 (67.1%) |

## Trouble

- Dragonite, 25,773 decisions: none
- Metagross, 26,245 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 102-48 (68%) | 62-88 (41%) | +27 |
| 2 | Team A (run5 built-02) | 82-68 (55%) | 65-85 (43%) | +11 |
| 3 | Team B (run3 built-02) | 63-87 (42%) | 35-115 (23%) | +19 |
| 4 | Team A-Volcarona (run6 built-04) | 84-66 (56%) | 40-110 (27%) | +29 |
| 5 | Mega Floette Goodstuff | 100-50 (67%) | 69-81 (46%) | +21 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 89-61 (59%) | 49-101 (33%) | +27 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 121-29 (81%) | 63-87 (42%) | +39 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 92-58 (61%) | 53-97 (35%) | +26 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 109-41 (73%) | 56-94 (37%) | +35 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 97-53 (65%) | 46-104 (31%) | +34 |
| 11 | Mega Tyranitar Sand | 113-37 (75%) | 68-82 (45%) | +30 |
| 12 | Mega Floette Goodstuff (Kingambit) | 113-37 (75%) | 68-82 (45%) | +30 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 107-43 (71%) | 61-89 (41%) | +31 |
| 14 | The Martyrs | 63-87 (42%) | 30-120 (20%) | +22 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 101-49 (67%) | 49-101 (33%) | +35 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 4-6 | 7-3 | 8-2 | 7-3 | 5-5 | 7-3 | 8-2 | 2-8 | 8-2 | 6-4 | 8-2 | 7-3 | 10-0 | 10-0 |
| 2. Team A (run5 built-02) | 9-1 | 3-7 | 7-3 | 9-1 | 5-5 | 6-4 | 5-5 | 3-7 | 6-4 | 4-6 | 5-5 | 4-6 | 5-5 | 6-4 | 5-5 |
| 3. Team B (run3 built-02) | 2-8 | 4-6 | 6-4 | 5-5 | 2-8 | 2-8 | 0-10 | 6-4 | 10-0 | 8-2 | 2-8 | 4-6 | 5-5 | 6-4 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 3-7 | 8-2 | 4-6 | 4-6 | 8-2 | 5-5 | 7-3 | 6-4 | 4-6 | 7-3 | 4-6 | 5-5 | 8-2 | 5-5 |
| 5. Mega Floette Goodstuff | 3-7 | 7-3 | 8-2 | 6-4 | 8-2 | 5-5 | 8-2 | 3-7 | 5-5 | 8-2 | 7-3 | 7-3 | 8-2 | 9-1 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 5-5 | 10-0 | 8-2 | 2-8 | 6-4 | 8-2 | 5-5 | 8-2 | 6-4 | 4-6 | 4-6 | 5-5 | 5-5 | 6-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 9-1 | 7-3 | 10-0 | 9-1 | 9-1 | 7-3 | 7-3 | 9-1 | 7-3 | 9-1 | 3-7 | 9-1 | 8-2 | 10-0 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 7-3 | 7-3 | 7-3 | 9-1 | 2-8 | 7-3 | 8-2 | 6-4 | 7-3 | 2-8 | 5-5 | 7-3 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 8-2 | 6-4 | 8-2 | 5-5 | 3-7 | 7-3 | 9-1 | 8-2 | 7-3 | 9-1 | 8-2 | 7-3 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 8-2 | 7-3 | 5-5 | 5-5 | 8-2 | 3-7 | 7-3 | 6-4 | 6-4 | 7-3 | 4-6 | 5-5 | 9-1 | 10-0 |
| 11. Mega Tyranitar Sand | 7-3 | 8-2 | 7-3 | 9-1 | 7-3 | 7-3 | 10-0 | 8-2 | 6-4 | 7-3 | 4-6 | 10-0 | 7-3 | 8-2 | 8-2 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 7-3 | 10-0 | 9-1 | 4-6 | 8-2 | 8-2 | 6-4 | 5-5 | 9-1 | 8-2 | 8-2 | 8-2 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 7-3 | 6-4 | 7-3 | 8-2 | 9-1 | 9-1 | 3-7 | 7-3 | 8-2 | 10-0 | 3-7 | 5-5 | 6-4 | 9-1 | 10-0 |
| 14. The Martyrs | 1-9 | 3-7 | 6-4 | 5-5 | 4-6 | 8-2 | 5-5 | 5-5 | 6-4 | 5-5 | 3-7 | 0-10 | 3-7 | 7-3 | 2-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 7-3 | 9-1 | 10-0 | 3-7 | 10-0 | 9-1 | 7-3 | 3-7 | 7-3 | 7-3 | 5-5 | 5-5 | 8-2 | 6-4 |
