# Dragonite v1.17 against Metagross v0.4, closed sheets

**Dragonite 1430-820 Metagross** (63.6% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 91-59 (60.7%)
- With Dragonite as player 1: Dragonite 721-404 (64.1%)
- With Metagross as player 1: Dragonite 709-416 (63.0%)
- 8.6 turns a game

> Played December 31, 2026 and January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.17 is much stronger than Metagross v0.4 with closed sheets**: 1,430 games to 820, about 97 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 59.3% to 67.8%, so it should hold for other teams too.
> - **It did as well as Dragonite v1.16**, which won 63.8% of the same pairings against the same Metagross with the same settings (`../metagross20/`): 0.3 points less, ± 2.8.
>   v1.17 is v1.16 with its own network's view of the matchup counting for twice as much at team preview. That makes no visible difference here.
> - Salamence v1.7, whose program makes all of Dragonite's choices, won 67.1% against this Metagross (`../metagross23/`).
> - Both sides remember the whole match, starting with nothing. Dragonite won 62.9% of rounds 1 to 5 and 64.2% of rounds 6 to 10 (+1.2 points ± 3.8): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (115,560 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross24/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 138-87 (61.3%) |
| 2 | 136-89 (60.4%) |
| 3 | 147-78 (65.3%) |
| 4 | 140-85 (62.2%) |
| 5 | 147-78 (65.3%) |
| 6 | 145-80 (64.4%) |
| 7 | 146-79 (64.9%) |
| 8 | 133-92 (59.1%) |
| 9 | 143-82 (63.6%) |
| 10 | 155-70 (68.9%) |

## Trouble

- Dragonite, 25,431 decisions: none
- Metagross, 25,866 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 99-51 (66%) | 66-84 (44%) | +22 |
| 2 | Team A (run5 built-02) | 88-62 (59%) | 49-101 (33%) | +26 |
| 3 | Team B (run3 built-02) | 59-91 (39%) | 45-105 (30%) | +9 |
| 4 | Team A-Volcarona (run6 built-04) | 84-66 (56%) | 50-100 (33%) | +23 |
| 5 | Mega Floette Goodstuff | 117-33 (78%) | 67-83 (45%) | +33 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 94-56 (63%) | 55-95 (37%) | +26 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 121-29 (81%) | 55-95 (37%) | +44 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 101-49 (67%) | 52-98 (35%) | +33 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 108-42 (72%) | 68-82 (45%) | +27 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 90-60 (60%) | 48-102 (32%) | +28 |
| 11 | Mega Tyranitar Sand | 100-50 (67%) | 65-85 (43%) | +23 |
| 12 | Mega Floette Goodstuff (Kingambit) | 107-43 (71%) | 56-94 (37%) | +34 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 106-44 (71%) | 69-81 (46%) | +25 |
| 14 | The Martyrs | 60-90 (40%) | 30-120 (20%) | +20 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 96-54 (64%) | 45-105 (30%) | +34 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 7-3 | 9-1 | 5-5 | 8-2 | 6-4 | 7-3 | 5-5 | 5-5 | 5-5 | 8-2 | 9-1 | 5-5 | 9-1 | 6-4 |
| 2. Team A (run5 built-02) | 5-5 | 7-3 | 2-8 | 7-3 | 4-6 | 10-0 | 6-4 | 6-4 | 8-2 | 8-2 | 3-7 | 4-6 | 6-4 | 7-3 | 5-5 |
| 3. Team B (run3 built-02) | 2-8 | 4-6 | 6-4 | 3-7 | 4-6 | 2-8 | 3-7 | 2-8 | 8-2 | 4-6 | 4-6 | 3-7 | 6-4 | 2-8 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 6-4 | 6-4 | 4-6 | 5-5 | 6-4 | 6-4 | 6-4 | 4-6 | 6-4 | 5-5 | 9-1 | 4-6 | 7-3 | 4-6 |
| 5. Mega Floette Goodstuff | 4-6 | 7-3 | 10-0 | 8-2 | 7-3 | 6-4 | 10-0 | 7-3 | 6-4 | 8-2 | 9-1 | 10-0 | 9-1 | 9-1 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 9-1 | 8-2 | 9-1 | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 | 6-4 | 7-3 | 6-4 | 5-5 | 2-8 | 7-3 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 8-2 | 10-0 | 6-4 | 8-2 | 8-2 | 8-2 | 6-4 | 9-1 | 5-5 | 9-1 | 7-3 | 7-3 | 10-0 | 10-0 | 10-0 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 9-1 | 6-4 | 9-1 | 10-0 | 5-5 | 5-5 | 3-7 | 6-4 | 7-3 | 6-4 | 6-4 | 8-2 | 3-7 | 10-0 | 8-2 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 10-0 | 3-7 | 8-2 | 8-2 | 5-5 | 6-4 | 7-3 | 6-4 | 9-1 | 6-4 | 8-2 | 9-1 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 5-5 | 4-6 | 6-4 | 6-4 | 9-1 | 4-6 | 9-1 | 3-7 | 7-3 | 10-0 | 2-8 | 2-8 | 9-1 | 10-0 |
| 11. Mega Tyranitar Sand | 5-5 | 6-4 | 8-2 | 8-2 | 8-2 | 6-4 | 10-0 | 6-4 | 5-5 | 5-5 | 4-6 | 8-2 | 5-5 | 8-2 | 8-2 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 7-3 | 8-2 | 6-4 | 5-5 | 6-4 | 7-3 | 9-1 | 6-4 | 10-0 | 2-8 | 8-2 | 9-1 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 7-3 | 7-3 | 7-3 | 3-7 | 9-1 | 7-3 | 10-0 | 6-4 | 8-2 | 5-5 | 8-2 | 5-5 | 9-1 | 10-0 |
| 14. The Martyrs | 6-4 | 2-8 | 9-1 | 6-4 | 0-10 | 3-7 | 6-4 | 4-6 | 3-7 | 3-7 | 4-6 | 0-10 | 4-6 | 7-3 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 9-1 | 9-1 | 8-2 | 6-4 | 8-2 | 7-3 | 6-4 | 4-6 | 7-3 | 6-4 | 5-5 | 2-8 | 8-2 | 7-3 |
