# Dragonite v1.17 against Tyranitar v1.14, closed sheets

**Dragonite 1149-1101 Tyranitar** (51.1% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 85-65 (56.7%)
- With Dragonite as player 1: Dragonite 562-563 (50.0%)
- With Tyranitar as player 1: Dragonite 587-538 (52.2%)
- 9.4 turns a game

> Played December 31, 2026 and January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.17 and Tyranitar v1.14 are close to level with closed sheets**: 1,149 games to 1,101. The small lead is within chance: drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 47.8% to 55.3%.
> - **It did as well as Dragonite v1.16**, which won 51.2% of the same pairings against the same Tyranitar with the same settings (`../tyranitar38/`): 0.1 points less, ± 2.7.
>   v1.17 is v1.16 with its own network's view of the matchup counting for twice as much at team preview. That makes no visible difference here.
> - Salamence v1.7, whose program makes all of Dragonite's choices, won 54.6% against this Tyranitar (`../tyranitar41/`).
> - Both sides remember the whole match, starting with nothing. Dragonite won 51.3% of rounds 1 to 5 and 50.8% of rounds 6 to 10 (-0.4 points ± 4.4): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. AMX is turned off, and Dragonite stops a preview at 35 searches.
>   Moves still go by the clock.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,056 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar42/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 114-111 (50.7%) |
| 2 | 123-102 (54.7%) |
| 3 | 108-117 (48.0%) |
| 4 | 124-101 (55.1%) |
| 5 | 108-117 (48.0%) |
| 6 | 113-112 (50.2%) |
| 7 | 112-113 (49.8%) |
| 8 | 116-109 (51.6%) |
| 9 | 120-105 (53.3%) |
| 10 | 111-114 (49.3%) |

## Trouble

- Dragonite, 27,666 decisions: none
- Tyranitar, 27,556 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 90-60 (60%) | 76-74 (51%) | +9 |
| 2 | Team A (run5 built-02) | 75-75 (50%) | 72-78 (48%) | +2 |
| 3 | Team B (run3 built-02) | 55-95 (37%) | 64-86 (43%) | -6 |
| 4 | Team A-Volcarona (run6 built-04) | 69-81 (46%) | 67-83 (45%) | +1 |
| 5 | Mega Floette Goodstuff | 77-73 (51%) | 94-56 (63%) | -11 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 73-77 (49%) | 71-79 (47%) | +1 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 82-68 (55%) | 88-62 (59%) | -4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 74-76 (49%) | 65-85 (43%) | +6 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 91-59 (61%) | 82-68 (55%) | +6 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 69-81 (46%) | 76-74 (51%) | -5 |
| 11 | Mega Tyranitar Sand | 94-56 (63%) | 78-72 (52%) | +11 |
| 12 | Mega Floette Goodstuff (Kingambit) | 92-58 (61%) | 85-65 (57%) | +5 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 85-65 (57%) | 89-61 (59%) | -3 |
| 14 | The Martyrs | 50-100 (33%) | 32-118 (21%) | +12 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 73-77 (49%) | 62-88 (41%) | +7 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 9-1 | 8-2 | 7-3 | 4-6 | 5-5 | 3-7 | 2-8 | 3-7 | 5-5 | 9-1 | 6-4 | 6-4 | 10-0 | 8-2 |
| 2. Team A (run5 built-02) | 1-9 | 6-4 | 0-10 | 3-7 | 3-7 | 4-6 | 7-3 | 6-4 | 5-5 | 6-4 | 7-3 | 5-5 | 6-4 | 9-1 | 7-3 |
| 3. Team B (run3 built-02) | 2-8 | 3-7 | 6-4 | 5-5 | 3-7 | 1-9 | 3-7 | 6-4 | 4-6 | 4-6 | 4-6 | 5-5 | 3-7 | 1-9 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 4-6 | 4-6 | 3-7 | 6-4 | 6-4 | 6-4 | 6-4 | 5-5 | 2-8 | 3-7 | 6-4 | 7-3 | 7-3 | 1-9 |
| 5. Mega Floette Goodstuff | 4-6 | 3-7 | 6-4 | 6-4 | 3-7 | 7-3 | 4-6 | 5-5 | 4-6 | 7-3 | 4-6 | 5-5 | 5-5 | 10-0 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 6-4 | 8-2 | 5-5 | 2-8 | 7-3 | 3-7 | 8-2 | 7-3 | 2-8 | 1-9 | 3-7 | 3-7 | 6-4 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 4-6 | 6-4 | 8-2 | 4-6 | 6-4 | 4-6 | 7-3 | 5-5 | 5-5 | 2-8 | 3-7 | 7-3 | 9-1 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-2 | 7-3 | 3-7 | 5-5 | 3-7 | 6-4 | 3-7 | 5-5 | 7-3 | 6-4 | 2-8 | 5-5 | 2-8 | 9-1 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 6-4 | 3-7 | 7-3 | 6-4 | 5-5 | 6-4 | 5-5 | 7-3 | 6-4 | 6-4 | 5-5 | 4-6 | 9-1 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 3-7 | 5-5 | 5-5 | 2-8 | 8-2 | 1-9 | 4-6 | 3-7 | 6-4 | 9-1 | 0-10 | 1-9 | 9-1 | 6-4 |
| 11. Mega Tyranitar Sand | 7-3 | 8-2 | 9-1 | 6-4 | 5-5 | 8-2 | 7-3 | 8-2 | 3-7 | 5-5 | 9-1 | 5-5 | 5-5 | 5-5 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 7-3 | 6-4 | 10-0 | 6-4 | 5-5 | 5-5 | 5-5 | 5-5 | 3-7 | 6-4 | 4-6 | 6-4 | 4-6 | 10-0 | 10-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 4-6 | 6-4 | 7-3 | 3-7 | 6-4 | 5-5 | 7-3 | 5-5 | 9-1 | 2-8 | 6-4 | 5-5 | 9-1 | 8-2 |
| 14. The Martyrs | 2-8 | 4-6 | 8-2 | 5-5 | 0-10 | 0-10 | 3-7 | 4-6 | 2-8 | 1-9 | 5-5 | 1-9 | 2-8 | 7-3 | 6-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 5-5 | 4-6 | 5-5 | 7-3 | 5-5 | 2-8 | 7-3 | 5-5 | 4-6 | 5-5 | 4-6 | 1-9 | 8-2 | 6-4 |
