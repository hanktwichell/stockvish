# Salamence v1.6 against Tyranitar v1.13, closed sheets

**Salamence 1174-1076 Tyranitar** (52.2% ± 2.1 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 83-67 (55.3%)
- With Salamence as player 1: Salamence 575-550 (51.1%)
- With Tyranitar as player 1: Salamence 599-526 (53.2%)
- 9.6 turns a game

> Played December 30, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 did slightly better than Tyranitar v1.13 with closed sheets**: 1,174 games to 1,076, about 15 rating points, just more than chance would give on these 15 teams.
>   Drawing the teams afresh, as if from a larger pool, gives Salamence anything from 48.3% to 56.1%, so it may not hold for others.
> - Salamence won 50.2% of rounds 1 to 5 and 54.1% of rounds 6 to 10 (+3.9 points ± 3.7). Both sides remember the whole match, starting with nothing: Salamence may gain a little more from that,
>   but the gap is only just outside chance.
> - The older versions, with AMX: Salamence v1.5 won 57.5% against Tyranitar v1.12 (`../tyranitar24/`). Both engines and the conditions differ, so the gap can't be put down to one change.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - In 6 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (125,220 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar31/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 110-115 (48.9%) |
| 2 | 115-110 (51.1%) |
| 3 | 120-105 (53.3%) |
| 4 | 111-114 (49.3%) |
| 5 | 109-116 (48.4%) |
| 6 | 127-98 (56.4%) |
| 7 | 118-107 (52.4%) |
| 8 | 122-103 (54.2%) |
| 9 | 118-107 (52.4%) |
| 10 | 124-101 (55.1%) |

## Trouble

- Salamence, 28,043 decisions: none
- Tyranitar, 27,913 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 82-68 (55%) | 82-68 (55%) | +0 |
| 2 | Team A (run5 built-02) | 88-62 (59%) | 59-91 (39%) | +19 |
| 3 | Team B (run3 built-02) | 65-85 (43%) | 52-98 (35%) | +9 |
| 4 | Team A-Volcarona (run6 built-04) | 78-72 (52%) | 67-83 (45%) | +7 |
| 5 | Mega Floette Goodstuff | 85-65 (57%) | 79-71 (53%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 74-76 (49%) | 74-76 (49%) | +0 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 85-65 (57%) | 89-61 (59%) | -3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 65-85 (43%) | 63-87 (42%) | +1 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 87-63 (58%) | 93-57 (62%) | -4 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 90-60 (60%) | 75-75 (50%) | +10 |
| 11 | Mega Tyranitar Sand | 82-68 (55%) | 69-81 (46%) | +9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 94-56 (63%) | 76-74 (51%) | +12 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 82-68 (55%) | 86-64 (57%) | -3 |
| 14 | The Martyrs | 41-109 (27%) | 45-105 (30%) | -3 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 76-74 (51%) | 67-83 (45%) | +6 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 10-0 | 9-1 | 6-4 | 3-7 | 3-7 | 6-4 | 7-3 | 1-9 | 3-7 | 7-3 | 4-6 | 6-4 | 6-4 | 4-6 |
| 2. Team A (run5 built-02) | 4-6 | 5-5 | 9-1 | 3-7 | 8-2 | 4-6 | 2-8 | 8-2 | 3-7 | 7-3 | 6-4 | 9-1 | 5-5 | 10-0 | 5-5 |
| 3. Team B (run3 built-02) | 6-4 | 6-4 | 4-6 | 6-4 | 5-5 | 0-10 | 3-7 | 5-5 | 4-6 | 5-5 | 2-8 | 4-6 | 6-4 | 4-6 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 6-4 | 6-4 | 5-5 | 5-5 | 5-5 | 3-7 | 4-6 | 5-5 | 6-4 | 6-4 | 5-5 | 7-3 | 8-2 | 3-7 |
| 5. Mega Floette Goodstuff | 4-6 | 6-4 | 7-3 | 4-6 | 6-4 | 6-4 | 4-6 | 6-4 | 3-7 | 6-4 | 4-6 | 8-2 | 7-3 | 10-0 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 6-4 | 9-1 | 5-5 | 2-8 | 6-4 | 5-5 | 4-6 | 8-2 | 4-6 | 4-6 | 2-8 | 0-10 | 7-3 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 1-9 | 7-3 | 9-1 | 5-5 | 7-3 | 3-7 | 4-6 | 7-3 | 3-7 | 8-2 | 7-3 | 7-3 | 4-6 | 7-3 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 7-3 | 6-4 | 6-4 | 2-8 | 5-5 | 2-8 | 6-4 | 5-5 | 3-7 | 3-7 | 4-6 | 3-7 | 6-4 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 5-5 | 2-8 | 8-2 | 6-4 | 3-7 | 7-3 | 6-4 | 7-3 | 3-7 | 6-4 | 7-3 | 6-4 | 6-4 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 7-3 | 5-5 | 4-6 | 5-5 | 8-2 | 4-6 | 10-0 | 6-4 | 8-2 | 5-5 | 4-6 | 2-8 | 9-1 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 5-5 | 5-5 | 6-4 | 6-4 | 8-2 | 8-2 | 3-7 | 4-6 | 3-7 | 6-4 | 5-5 | 6-4 | 8-2 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 5-5 | 9-1 | 7-3 | 5-5 | 6-4 | 4-6 | 8-2 | 2-8 | 8-2 | 5-5 | 6-4 | 6-4 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 4-6 | 7-3 | 6-4 | 5-5 | 8-2 | 4-6 | 6-4 | 3-7 | 7-3 | 7-3 | 3-7 | 5-5 | 5-5 | 8-2 |
| 14. The Martyrs | 2-8 | 5-5 | 8-2 | 4-6 | 0-10 | 5-5 | 3-7 | 1-9 | 1-9 | 1-9 | 5-5 | 1-9 | 0-10 | 1-9 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 7-3 | 3-7 | 8-2 | 6-4 | 6-4 | 2-8 | 6-4 | 2-8 | 3-7 | 8-2 | 5-5 | 1-9 | 8-2 | 7-3 |
