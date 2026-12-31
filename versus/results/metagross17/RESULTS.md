# Metagross v0.4 against Tyranitar v1.13, closed sheets

**Metagross 972-1278 Tyranitar** (43.2% ± 2.0 for Metagross, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Metagross 60-90 (40.0%)
- With Metagross as player 1: Metagross 494-631 (43.9%)
- With Tyranitar as player 1: Metagross 478-647 (42.5%)
- 9.2 turns a game

> Played December 30 and 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.13 is clearly stronger than Metagross v0.4 with closed sheets**: 1,278 games to 972, about 48 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Metagross
>   anything from 38.6% to 46.8%, so it should hold for other teams too.
> - **Metagross v0.4 did better than v0.3**, which won 39.3% of the same pairings against the same Tyranitar with the same settings (`../metagross14/`): 3.9 points more, ± 2.7.
>   With other teams it could be anything from 0.7 points worse to 8.3 better, and against Salamence v1.6 v0.4 did 1.8 points worse than v0.3 (± 2.5, `../metagross16/`), so take the two together.
>   What is new in v0.4 is a team preview that expects, for half, what ladder opponents tend to bring, learned from people.
> - This match's machine had no AMX at all, while v0.3's had it turned off: a different processor, so part of the gap may be the machine's speed.
> - Both sides remember the whole match, starting with nothing. Metagross won 42.8% of rounds 1 to 5 and 43.6% of rounds 6 to 10 (+0.7 points ± 3.7): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Moves and previews go by the clock.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (121,420 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross17/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Metagross |
|---|---|
| 1 | 108-117 (48.0%) |
| 2 | 82-143 (36.4%) |
| 3 | 99-126 (44.0%) |
| 4 | 99-126 (44.0%) |
| 5 | 94-131 (41.8%) |
| 6 | 98-127 (43.6%) |
| 7 | 94-131 (41.8%) |
| 8 | 91-134 (40.4%) |
| 9 | 99-126 (44.0%) |
| 10 | 108-117 (48.0%) |

## Trouble

- Metagross, 27,214 decisions: none
- Tyranitar, 26,955 decisions: none

## Each team, by who played it

| # | Team | Metagross with it | Tyranitar with it | Metagross's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 80-70 (53%) | 92-58 (61%) | -8 |
| 2 | Team A (run5 built-02) | 46-104 (31%) | 71-79 (47%) | -17 |
| 3 | Team B (run3 built-02) | 51-99 (34%) | 57-93 (38%) | -4 |
| 4 | Team A-Volcarona (run6 built-04) | 64-86 (43%) | 66-84 (44%) | -1 |
| 5 | Mega Floette Goodstuff | 73-77 (49%) | 96-54 (64%) | -15 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 63-87 (42%) | 84-66 (56%) | -14 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 81-69 (54%) | 116-34 (77%) | -23 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 56-94 (37%) | 80-70 (53%) | -16 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 83-67 (55%) | 102-48 (68%) | -13 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 68-82 (45%) | 83-67 (55%) | -10 |
| 11 | Mega Tyranitar Sand | 74-76 (49%) | 87-63 (58%) | -9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 65-85 (43%) | 103-47 (69%) | -25 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 76-74 (51%) | 95-55 (63%) | -13 |
| 14 | The Martyrs | 36-114 (24%) | 53-97 (35%) | -11 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 56-94 (37%) | 93-57 (62%) | -25 |

## Every pairing

Metagross's wins and losses. Rows: the team Metagross played. Columns: the team Tyranitar played (numbers as above).

| Metagross's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 9-1 | 9-1 | 4-6 | 5-5 | 2-8 | 3-7 | 6-4 | 1-9 | 5-5 | 5-5 | 6-4 | 4-6 | 8-2 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 2-8 | 6-4 | 6-4 | 3-7 | 4-6 | 1-9 | 3-7 | 0-10 | 4-6 | 4-6 | 4-6 | 1-9 | 3-7 | 1-9 |
| 3. Team B (run3 built-02) | 2-8 | 4-6 | 8-2 | 6-4 | 4-6 | 1-9 | 0-10 | 2-8 | 6-4 | 3-7 | 1-9 | 4-6 | 5-5 | 4-6 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 2-8 | 6-4 | 7-3 | 3-7 | 5-5 | 5-5 | 2-8 | 4-6 | 3-7 | 5-5 | 4-6 | 4-6 | 5-5 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 2-8 | 7-3 | 7-3 | 5-5 | 3-7 | 5-5 | 2-8 | 4-6 | 3-7 | 6-4 | 3-7 | 4-6 | 7-3 | 9-1 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 3-7 | 9-1 | 7-3 | 1-9 | 3-7 | 2-8 | 5-5 | 6-4 | 4-6 | 4-6 | 1-9 | 1-9 | 6-4 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 4-6 | 7-3 | 9-1 | 5-5 | 4-6 | 7-3 | 4-6 | 2-8 | 9-1 | 3-7 | 3-7 | 7-3 | 7-3 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 3-7 | 2-8 | 7-3 | 2-8 | 4-6 | 2-8 | 5-5 | 3-7 | 6-4 | 5-5 | 3-7 | 3-7 | 4-6 | 1-9 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 7-3 | 4-6 | 4-6 | 5-5 | 6-4 | 3-7 | 6-4 | 5-5 | 7-3 | 3-7 | 4-6 | 5-5 | 8-2 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 5-5 | 4-6 | 5-5 | 4-6 | 7-3 | 2-8 | 6-4 | 3-7 | 4-6 | 6-4 | 2-8 | 2-8 | 8-2 | 6-4 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 8-2 | 6-4 | 5-5 | 5-5 | 5-5 | 4-6 | 7-3 | 2-8 | 5-5 | 4-6 | 3-7 | 7-3 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 0-10 | 5-5 | 7-3 | 6-4 | 3-7 | 7-3 | 3-7 | 5-5 | 1-9 | 3-7 | 6-4 | 1-9 | 4-6 | 9-1 | 5-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 7-3 | 6-4 | 4-6 | 4-6 | 4-6 | 2-8 | 7-3 | 3-7 | 7-3 | 5-5 | 6-4 | 6-4 | 8-2 | 6-4 |
| 14. The Martyrs | 3-7 | 6-4 | 5-5 | 7-3 | 0-10 | 3-7 | 0-10 | 2-8 | 2-8 | 0-10 | 6-4 | 0-10 | 1-9 | 1-9 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 7-3 | 4-6 | 5-5 | 5-5 | 6-4 | 0-10 | 7-3 | 3-7 | 2-8 | 3-7 | 1-9 | 1-9 | 9-1 | 1-9 |
