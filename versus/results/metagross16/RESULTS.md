# Salamence v1.6 against Metagross v0.4, closed sheets

**Salamence 1464-786 Metagross** (65.1% ± 1.9 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 93-57 (62.0%)
- With Salamence as player 1: Salamence 718-407 (63.8%)
- With Metagross as player 1: Salamence 746-379 (66.3%)
- 8.7 turns a game

> Played December 30 and 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 is much stronger than Metagross v0.4 with closed sheets**: 1,464 games to 786, about 108 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 61.2% to 68.2%, so it should hold for other teams too.
> - **Metagross v0.4 shows no gain on v0.3**, which won 36.7% of the same pairings against the same Salamence with the same settings (`../metagross12/`): v0.4 won 34.9%, 1.8 points less, ± 2.5, which is within chance.
>   What is new in v0.4 is a team preview that expects, for half, what ladder opponents tend to bring. That was learned from people, and Salamence doesn't choose as they do, so this match can't show what it is worth on the ladder.
> - Both sides remember the whole match, starting with nothing. Salamence won 64.0% of rounds 1 to 5 and 66.1% of rounds 6 to 10 (+2.1 points ± 3.9): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Salamence's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - In 5 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (117,020 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross16/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 151-74 (67.1%) |
| 2 | 150-75 (66.7%) |
| 3 | 137-88 (60.9%) |
| 4 | 134-91 (59.6%) |
| 5 | 148-77 (65.8%) |
| 6 | 156-69 (69.3%) |
| 7 | 139-86 (61.8%) |
| 8 | 155-70 (68.9%) |
| 9 | 143-82 (63.6%) |
| 10 | 151-74 (67.1%) |

## Trouble

- Salamence, 25,760 decisions: none
- Metagross, 26,214 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 115-35 (77%) | 70-80 (47%) | +30 |
| 2 | Team A (run5 built-02) | 98-52 (65%) | 42-108 (28%) | +37 |
| 3 | Team B (run3 built-02) | 83-67 (55%) | 35-115 (23%) | +32 |
| 4 | Team A-Volcarona (run6 built-04) | 73-77 (49%) | 52-98 (35%) | +14 |
| 5 | Mega Floette Goodstuff | 113-37 (75%) | 60-90 (40%) | +35 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 91-59 (61%) | 48-102 (32%) | +29 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 114-36 (76%) | 65-85 (43%) | +33 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 88-62 (59%) | 41-109 (27%) | +31 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 108-42 (72%) | 62-88 (41%) | +31 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 104-46 (69%) | 52-98 (35%) | +35 |
| 11 | Mega Tyranitar Sand | 104-46 (69%) | 64-86 (43%) | +27 |
| 12 | Mega Floette Goodstuff (Kingambit) | 107-43 (71%) | 64-86 (43%) | +29 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 106-44 (71%) | 54-96 (36%) | +35 |
| 14 | The Martyrs | 56-94 (37%) | 23-127 (15%) | +22 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 104-46 (69%) | 54-96 (36%) | +33 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 10-0 | 10-0 | 7-3 | 7-3 | 8-2 | 5-5 | 9-1 | 4-6 | 8-2 | 7-3 | 8-2 | 8-2 | 9-1 | 8-2 |
| 2. Team A (run5 built-02) | 4-6 | 6-4 | 5-5 | 7-3 | 7-3 | 8-2 | 5-5 | 7-3 | 7-3 | 7-3 | 7-3 | 6-4 | 9-1 | 9-1 | 4-6 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 7-3 | 5-5 | 7-3 | 3-7 | 0-10 | 7-3 | 7-3 | 7-3 | 3-7 | 6-4 | 8-2 | 6-4 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 5-5 | 6-4 | 4-6 | 2-8 | 4-6 | 2-8 | 5-5 | 5-5 | 7-3 | 4-6 | 5-5 | 9-1 | 9-1 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 7-3 | 7-3 | 7-3 | 9-1 | 9-1 | 9-1 | 8-2 | 6-4 | 8-2 | 5-5 | 7-3 | 9-1 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 7-3 | 9-1 | 9-1 | 3-7 | 7-3 | 4-6 | 6-4 | 5-5 | 6-4 | 7-3 | 2-8 | 3-7 | 10-0 | 7-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 9-1 | 9-1 | 9-1 | 7-3 | 9-1 | 5-5 | 6-4 | 8-2 | 7-3 | 5-5 | 9-1 | 7-3 | 8-2 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 7-3 | 8-2 | 5-5 | 6-4 | 7-3 | 3-7 | 9-1 | 6-4 | 6-4 | 6-4 | 4-6 | 3-7 | 9-1 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 9-1 | 6-4 | 8-2 | 8-2 | 4-6 | 8-2 | 8-2 | 6-4 | 7-3 | 7-3 | 9-1 | 6-4 | 8-2 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 7-3 | 9-1 | 5-5 | 6-4 | 7-3 | 5-5 | 9-1 | 8-2 | 6-4 | 7-3 | 6-4 | 6-4 | 10-0 | 8-2 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 9-1 | 8-2 | 9-1 | 7-3 | 10-0 | 9-1 | 7-3 | 6-4 | 5-5 | 8-2 | 2-8 | 8-2 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 8-2 | 10-0 | 5-5 | 7-3 | 7-3 | 9-1 | 6-4 | 8-2 | 8-2 | 4-6 | 5-5 | 7-3 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 7-3 | 6-4 | 9-1 | 6-4 | 8-2 | 7-3 | 7-3 | 3-7 | 9-1 | 8-2 | 5-5 | 8-2 | 9-1 | 9-1 |
| 14. The Martyrs | 5-5 | 5-5 | 5-5 | 3-7 | 0-10 | 5-5 | 6-4 | 5-5 | 2-8 | 1-9 | 5-5 | 2-8 | 3-7 | 4-6 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 6-4 | 10-0 | 9-1 | 7-3 | 6-4 | 9-1 | 7-3 | 8-2 | 6-4 | 5-5 | 6-4 | 4-6 | 8-2 | 8-2 | 5-5 |
