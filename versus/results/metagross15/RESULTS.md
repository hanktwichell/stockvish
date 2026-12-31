# Dragonite v1.15 against Metagross v0.4, closed sheets

**Dragonite 1184-1066 Metagross** (52.6% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 88-62 (58.7%)
- With Dragonite as player 1: Dragonite 594-531 (52.8%)
- With Metagross as player 1: Dragonite 590-535 (52.4%)
- 8.4 turns a game

> Played December 30 and 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.15 did slightly better than Metagross v0.4 with closed sheets**: 1,184 games to 1,066, about 18 rating points, just more than chance would give on these 15 teams.
>   Drawing the teams afresh, as if from a larger pool, gives Dragonite anything from 48.5% to 58.1%, so it may not hold for others.
> - **Metagross v0.4 did as well as v0.3**, which won 48.6% of the same pairings against the same Dragonite with the same settings (`../metagross10/`): v0.4 won 47.4%, 1.2 points less, ± 2.9.
> - Over its three matches v0.4 did 0.3 points better than v0.3: 1.8 worse against Salamence v1.6 (`../metagross16/`), 3.9 better against Tyranitar v1.13 (`../metagross17/`) and 1.2 worse here. So these matches show no gain.
>   What is new in v0.4 is a team preview that expects, for half, what ladder opponents tend to bring. That was learned from people, so its worth shows on the ladder, not here.
> - Both sides remember the whole match, starting with nothing. Dragonite won 51.4% of rounds 1 to 5 and 53.9% of rounds 6 to 10 (+2.5 points ± 3.8), within chance. Against v0.3 the rise was larger, +7.6 ± 3.6.
> - Dragonite v1.15's moves were chosen for what ladder players really reply, which this match can't show either.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (114,100 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross15/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 115-110 (51.1%) |
| 2 | 114-111 (50.7%) |
| 3 | 114-111 (50.7%) |
| 4 | 115-110 (51.1%) |
| 5 | 120-105 (53.3%) |
| 6 | 116-109 (51.6%) |
| 7 | 124-101 (55.1%) |
| 8 | 123-102 (54.7%) |
| 9 | 121-104 (53.8%) |
| 10 | 122-103 (54.2%) |

## Trouble

- Dragonite, 25,248 decisions: none
- Metagross, 25,356 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 80-70 (53%) | 73-77 (49%) | +5 |
| 2 | Team A (run5 built-02) | 89-61 (59%) | 72-78 (48%) | +11 |
| 3 | Team B (run3 built-02) | 63-87 (42%) | 66-84 (44%) | -2 |
| 4 | Team A-Volcarona (run6 built-04) | 78-72 (52%) | 58-92 (39%) | +13 |
| 5 | Mega Floette Goodstuff | 94-56 (63%) | 69-81 (46%) | +17 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 70-80 (47%) | 64-86 (43%) | +4 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 119-31 (79%) | 79-71 (53%) | +27 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 66-84 (44%) | 69-81 (46%) | -2 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 83-67 (55%) | 82-68 (55%) | +1 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 68-82 (45%) | 78-72 (52%) | -7 |
| 11 | Mega Tyranitar Sand | 81-69 (54%) | 86-64 (57%) | -3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 93-57 (62%) | 82-68 (55%) | +7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 90-60 (60%) | 81-69 (54%) | +6 |
| 14 | The Martyrs | 40-110 (27%) | 33-117 (22%) | +5 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 70-80 (47%) | 74-76 (49%) | -3 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-2 | 6-4 | 5-5 | 5-5 | 8-2 | 6-4 | 8-2 | 4-6 | 1-9 | 3-7 | 4-6 | 4-6 | 4-6 | 8-2 | 6-4 |
| 2. Team A (run5 built-02) | 4-6 | 8-2 | 3-7 | 6-4 | 6-4 | 6-4 | 9-1 | 7-3 | 5-5 | 7-3 | 4-6 | 6-4 | 4-6 | 8-2 | 6-4 |
| 3. Team B (run3 built-02) | 6-4 | 4-6 | 4-6 | 3-7 | 2-8 | 1-9 | 4-6 | 5-5 | 9-1 | 3-7 | 3-7 | 6-4 | 4-6 | 6-4 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 4-6 | 6-4 | 8-2 | 7-3 | 5-5 | 4-6 | 6-4 | 2-8 | 6-4 | 3-7 | 7-3 | 6-4 | 8-2 | 3-7 |
| 5. Mega Floette Goodstuff | 6-4 | 3-7 | 5-5 | 4-6 | 8-2 | 9-1 | 6-4 | 5-5 | 4-6 | 8-2 | 6-4 | 4-6 | 7-3 | 10-0 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 8-2 | 4-6 | 8-2 | 8-2 | 1-9 | 7-3 | 2-8 | 0-10 | 8-2 | 4-6 | 5-5 | 3-7 | 3-7 | 7-3 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 9-1 | 9-1 | 10-0 | 9-1 | 9-1 | 6-4 | 6-4 | 10-0 | 6-4 | 8-2 | 7-3 | 7-3 | 6-4 | 9-1 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 3-7 | 7-3 | 8-2 | 8-2 | 7-3 | 1-9 | 4-6 | 3-7 | 3-7 | 1-9 | 3-7 | 2-8 | 6-4 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 5-5 | 3-7 | 6-4 | 6-4 | 2-8 | 7-3 | 5-5 | 7-3 | 2-8 | 4-6 | 9-1 | 6-4 | 6-4 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 5-5 | 7-3 | 4-6 | 1-9 | 7-3 | 0-10 | 7-3 | 4-6 | 4-6 | 5-5 | 1-9 | 5-5 | 9-1 | 4-6 |
| 11. Mega Tyranitar Sand | 3-7 | 8-2 | 4-6 | 5-5 | 6-4 | 5-5 | 10-0 | 6-4 | 4-6 | 4-6 | 5-5 | 4-6 | 8-2 | 8-2 | 1-9 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 3-7 | 5-5 | 6-4 | 7-3 | 8-2 | 4-6 | 5-5 | 6-4 | 8-2 | 4-6 | 6-4 | 7-3 | 10-0 | 10-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 7-3 | 7-3 | 8-2 | 6-4 | 9-1 | 6-4 | 5-5 | 3-7 | 6-4 | 3-7 | 5-5 | 5-5 | 9-1 | 8-2 |
| 14. The Martyrs | 4-6 | 3-7 | 4-6 | 3-7 | 2-8 | 2-8 | 2-8 | 5-5 | 5-5 | 0-10 | 4-6 | 1-9 | 0-10 | 5-5 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 6-4 | 6-4 | 9-1 | 4-6 | 6-4 | 2-8 | 7-3 | 1-9 | 6-4 | 6-4 | 2-8 | 2-8 | 8-2 | 3-7 |
