# Salamence v1.7 against Tyranitar v1.14, closed sheets

**Salamence 1229-1021 Tyranitar** (54.6% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 85-65 (56.7%)
- With Salamence as player 1: Salamence 623-502 (55.4%)
- With Tyranitar as player 1: Salamence 606-519 (53.9%)
- 9.6 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 beat Tyranitar v1.14 with closed sheets**: 1,229 games to 1,021, about 32 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 51.6% to 57.6%, so it should hold for other teams too.
> - **It isn't clearly better than Salamence v1.6**, which won 52.0% of the same pairings against the same Tyranitar with the same settings (`../tyranitar35/`): 2.6 points more, ± 2.7, just within chance.
> - Dragonite v1.16, which lets this same program make its moves, won 51.2% against this Tyranitar (`../tyranitar38/`).
> - Both sides remember the whole match, starting with nothing. Salamence won 54.8% of rounds 1 to 5 and 54.4% of rounds 6 to 10 (-0.4 points ± 3.5): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. AMX is turned off, and Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (125,284 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar41/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 132-93 (58.7%) |
| 2 | 124-101 (55.1%) |
| 3 | 131-94 (58.2%) |
| 4 | 116-109 (51.6%) |
| 5 | 114-111 (50.7%) |
| 6 | 114-111 (50.7%) |
| 7 | 132-93 (58.7%) |
| 8 | 137-88 (60.9%) |
| 9 | 114-111 (50.7%) |
| 10 | 115-110 (51.1%) |

## Trouble

- Salamence, 27,954 decisions: none
- Tyranitar, 27,953 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 87-63 (58%) | 67-83 (45%) | +13 |
| 2 | Team A (run5 built-02) | 91-59 (61%) | 75-75 (50%) | +11 |
| 3 | Team B (run3 built-02) | 74-76 (49%) | 56-94 (37%) | +12 |
| 4 | Team A-Volcarona (run6 built-04) | 77-73 (51%) | 56-94 (37%) | +14 |
| 5 | Mega Floette Goodstuff | 89-61 (59%) | 83-67 (55%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 71-79 (47%) | 62-88 (41%) | +6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 82-68 (55%) | 80-70 (53%) | +1 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 81-69 (54%) | 63-87 (42%) | +12 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 90-60 (60%) | 77-73 (51%) | +9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 88-62 (59%) | 77-73 (51%) | +7 |
| 11 | Mega Tyranitar Sand | 81-69 (54%) | 67-83 (45%) | +9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 93-57 (62%) | 78-72 (52%) | +10 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 85-65 (57%) | 76-74 (51%) | +6 |
| 14 | The Martyrs | 51-99 (34%) | 29-121 (19%) | +15 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 89-61 (59%) | 75-75 (50%) | +9 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 5-5 | 4-6 | 4-6 | 6-4 | 5-5 | 8-2 | 3-7 | 5-5 | 6-4 | 7-3 | 6-4 | 8-2 | 8-2 | 5-5 |
| 2. Team A (run5 built-02) | 6-4 | 7-3 | 7-3 | 7-3 | 6-4 | 5-5 | 5-5 | 7-3 | 4-6 | 7-3 | 5-5 | 7-3 | 6-4 | 9-1 | 3-7 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 5-5 | 9-1 | 4-6 | 2-8 | 2-8 | 7-3 | 7-3 | 5-5 | 0-10 | 6-4 | 6-4 | 4-6 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 4-6 | 6-4 | 6-4 | 3-7 | 6-4 | 6-4 | 5-5 | 6-4 | 4-6 | 6-4 | 6-4 | 3-7 | 7-3 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 6-4 | 6-4 | 6-4 | 4-6 | 8-2 | 4-6 | 6-4 | 5-5 | 7-3 | 6-4 | 6-4 | 7-3 | 8-2 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 5-5 | 7-3 | 6-4 | 1-9 | 6-4 | 4-6 | 7-3 | 6-4 | 1-9 | 3-7 | 5-5 | 3-7 | 6-4 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 5-5 | 8-2 | 7-3 | 6-4 | 7-3 | 3-7 | 6-4 | 5-5 | 6-4 | 3-7 | 3-7 | 3-7 | 10-0 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 6-4 | 2-8 | 7-3 | 4-6 | 7-3 | 2-8 | 7-3 | 7-3 | 3-7 | 7-3 | 6-4 | 6-4 | 7-3 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 6-4 | 6-4 | 7-3 | 8-2 | 6-4 | 6-4 | 6-4 | 5-5 | 5-5 | 7-3 | 5-5 | 5-5 | 7-3 | 3-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 4-6 | 5-5 | 5-5 | 4-6 | 7-3 | 7-3 | 4-6 | 5-5 | 9-1 | 7-3 | 4-6 | 4-6 | 10-0 | 8-2 |
| 11. Mega Tyranitar Sand | 8-2 | 3-7 | 9-1 | 4-6 | 5-5 | 5-5 | 7-3 | 5-5 | 3-7 | 2-8 | 5-5 | 3-7 | 5-5 | 10-0 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 1-9 | 5-5 | 9-1 | 8-2 | 4-6 | 7-3 | 5-5 | 6-4 | 4-6 | 7-3 | 6-4 | 7-3 | 7-3 | 10-0 | 7-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-4 | 2-8 | 7-3 | 5-5 | 5-5 | 5-5 | 5-5 | 6-4 | 3-7 | 8-2 | 6-4 | 5-5 | 4-6 | 8-2 | 10-0 |
| 14. The Martyrs | 2-8 | 4-6 | 6-4 | 3-7 | 0-10 | 5-5 | 3-7 | 5-5 | 3-7 | 0-10 | 7-3 | 0-10 | 2-8 | 7-3 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 6-4 | 7-3 | 10-0 | 7-3 | 7-3 | 3-7 | 7-3 | 5-5 | 3-7 | 8-2 | 3-7 | 5-5 | 10-0 | 3-7 |
