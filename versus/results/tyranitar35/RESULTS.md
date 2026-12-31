# Salamence v1.6 against Tyranitar v1.14, closed sheets

**Salamence 1171-1079 Tyranitar** (52.0% ± 1.9 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 68-82 (45.3%)
- With Salamence as player 1: Salamence 570-555 (50.7%)
- With Tyranitar as player 1: Salamence 601-524 (53.4%)
- 9.5 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 did slightly better than Tyranitar v1.14 with closed sheets**: 1,171 games to 1,079, about 14 rating points, just more than chance would give on these 15 teams.
>   Drawing the teams afresh, as if from a larger pool, gives Salamence anything from 48.6% to 54.6%, so it may not hold for others.
> - **Tyranitar v1.14 did as well as v1.13**, which won 47.8% of the same pairings against the same Salamence with the same settings (`../tyranitar31/`): 0.1 points more for v1.14, ± 2.7.
> - Both sides remember the whole match, starting with nothing. Salamence won 51.5% of rounds 1 to 5 and 52.6% of rounds 6 to 10 (+1.2 points ± 4.1): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - In 4 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,212 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar35/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 110-115 (48.9%) |
| 2 | 119-106 (52.9%) |
| 3 | 115-110 (51.1%) |
| 4 | 119-106 (52.9%) |
| 5 | 116-109 (51.6%) |
| 6 | 118-107 (52.4%) |
| 7 | 114-111 (50.7%) |
| 8 | 108-117 (48.0%) |
| 9 | 115-110 (51.1%) |
| 10 | 137-88 (60.9%) |

## Trouble

- Salamence, 27,819 decisions: none
- Tyranitar, 27,698 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 93-57 (62%) | 79-71 (53%) | +9 |
| 2 | Team A (run5 built-02) | 71-79 (47%) | 68-82 (45%) | +2 |
| 3 | Team B (run3 built-02) | 66-84 (44%) | 61-89 (41%) | +3 |
| 4 | Team A-Volcarona (run6 built-04) | 75-75 (50%) | 62-88 (41%) | +9 |
| 5 | Mega Floette Goodstuff | 87-63 (58%) | 77-73 (51%) | +7 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 63-87 (42%) | 63-87 (42%) | -0 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 86-64 (57%) | 73-77 (49%) | +9 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 74-76 (49%) | 68-82 (45%) | +4 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 81-69 (54%) | 91-59 (61%) | -7 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 85-65 (57%) | 82-68 (55%) | +2 |
| 11 | Mega Tyranitar Sand | 83-67 (55%) | 78-72 (52%) | +3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 84-66 (56%) | 82-68 (55%) | +1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 96-54 (64%) | 80-70 (53%) | +11 |
| 14 | The Martyrs | 51-99 (34%) | 41-109 (27%) | +7 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 76-74 (51%) | 74-76 (49%) | +1 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-2 | 8-2 | 7-3 | 7-3 | 8-2 | 4-6 | 7-3 | 5-5 | 0-10 | 6-4 | 6-4 | 5-5 | 5-5 | 8-2 | 9-1 |
| 2. Team A (run5 built-02) | 2-8 | 4-6 | 8-2 | 6-4 | 4-6 | 6-4 | 3-7 | 3-7 | 3-7 | 5-5 | 6-4 | 7-3 | 6-4 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 4-6 | 5-5 | 6-4 | 2-8 | 3-7 | 4-6 | 4-6 | 6-4 | 8-2 | 5-5 | 2-8 | 5-5 | 5-5 | 4-6 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 6-4 | 6-4 | 4-6 | 5-5 | 6-4 | 8-2 | 3-7 | 2-8 | 3-7 | 6-4 | 5-5 | 5-5 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 6-4 | 8-2 | 5-5 | 3-7 | 6-4 | 7-3 | 6-4 | 5-5 | 3-7 | 7-3 | 3-7 | 6-4 | 7-3 | 10-0 | 5-5 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 4-6 | 8-2 | 5-5 | 3-7 | 4-6 | 5-5 | 2-8 | 6-4 | 1-9 | 4-6 | 4-6 | 2-8 | 7-3 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 4-6 | 8-2 | 6-4 | 5-5 | 5-5 | 3-7 | 10-0 | 4-6 | 7-3 | 5-5 | 5-5 | 6-4 | 6-4 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 7-3 | 2-8 | 7-3 | 5-5 | 8-2 | 6-4 | 3-7 | 4-6 | 4-6 | 4-6 | 2-8 | 7-3 | 7-3 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 4-6 | 9-1 | 3-7 | 3-7 | 5-5 | 7-3 | 4-6 | 3-7 | 6-4 | 6-4 | 6-4 | 7-3 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 5-5 | 5-5 | 7-3 | 3-7 | 9-1 | 5-5 | 6-4 | 5-5 | 3-7 | 7-3 | 2-8 | 3-7 | 9-1 | 9-1 |
| 11. Mega Tyranitar Sand | 5-5 | 5-5 | 8-2 | 6-4 | 7-3 | 8-2 | 6-4 | 6-4 | 7-3 | 3-7 | 2-8 | 4-6 | 4-6 | 7-3 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 3-7 | 6-4 | 5-5 | 8-2 | 7-3 | 6-4 | 7-3 | 1-9 | 7-3 | 7-3 | 5-5 | 5-5 | 9-1 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 7-3 | 6-4 | 7-3 | 7-3 | 6-4 | 6-4 | 8-2 | 2-8 | 7-3 | 7-3 | 6-4 | 7-3 | 9-1 | 7-3 |
| 14. The Martyrs | 0-10 | 7-3 | 5-5 | 7-3 | 0-10 | 3-7 | 3-7 | 6-4 | 5-5 | 1-9 | 2-8 | 1-9 | 1-9 | 5-5 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 5-5 | 5-5 | 7-3 | 6-4 | 7-3 | 4-6 | 5-5 | 5-5 | 6-4 | 5-5 | 5-5 | 1-9 | 9-1 | 4-6 |
