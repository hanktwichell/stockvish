# Dragonite v1.15 against Metagross v0.3, closed sheets

**Dragonite 1157-1093 Metagross** (51.4% ± 2.4 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 73-77 (48.7%)
- With Dragonite as player 1: Dragonite 563-562 (50.0%)
- With Metagross as player 1: Dragonite 594-531 (52.8%)
- 8.4 turns a game

> Played December 30, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Dragonite's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.15 and Metagross v0.3 are about level over these ten rounds with closed sheets**: 1,157 games to 1,093. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 45.6% to 56.8%.
> - **Dragonite did better the longer the match went on.** It won 47.6% of rounds 1 to 5 and 55.2% of rounds 6 to 10: +7.6 points, ± 3.6, more than chance would explain.
>   Both sides remember the whole match, starting with nothing, so Dragonite seems to gain more from its memory than Metagross does. The score therefore depends on how long the match is.
> - Metagross did better here than against Salamence v1.6 (36.7%, `../metagross12/`) and Tyranitar v1.13 (39.3%, `../metagross14/`). Dragonite v1.15 also did worse against Salamence v1.6
>   (`../salamence31/`) and Tyranitar v1.12 (`../tyranitar29/`) than v1.14.1, whose battle moves were Salamence's program's. v1.15 chooses its own.
> - Dragonite v1.15's moves were chosen for what ladder players really reply, which this match can't show.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays its cautious style, as on the ladder, but without its book of openings.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (113,792 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross10/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 109-116 (48.4%) |
| 2 | 116-109 (51.6%) |
| 3 | 99-126 (44.0%) |
| 4 | 106-119 (47.1%) |
| 5 | 106-119 (47.1%) |
| 6 | 116-109 (51.6%) |
| 7 | 120-105 (53.3%) |
| 8 | 131-94 (58.2%) |
| 9 | 129-96 (57.3%) |
| 10 | 125-100 (55.6%) |

## Trouble

- Dragonite, 25,148 decisions: none
- Metagross, 25,290 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 79-71 (53%) | 87-63 (58%) | -5 |
| 2 | Team A (run5 built-02) | 62-88 (41%) | 71-79 (47%) | -6 |
| 3 | Team B (run3 built-02) | 60-90 (40%) | 56-94 (37%) | +3 |
| 4 | Team A-Volcarona (run6 built-04) | 72-78 (48%) | 69-81 (46%) | +2 |
| 5 | Mega Floette Goodstuff | 92-58 (61%) | 80-70 (53%) | +8 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 69-81 (46%) | 63-87 (42%) | +4 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 107-43 (71%) | 66-84 (44%) | +27 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 78-72 (52%) | 77-73 (51%) | +1 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 80-70 (53%) | 88-62 (59%) | -5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 75-75 (50%) | 83-67 (55%) | -5 |
| 11 | Mega Tyranitar Sand | 83-67 (55%) | 80-70 (53%) | +2 |
| 12 | Mega Floette Goodstuff (Kingambit) | 96-54 (64%) | 73-77 (49%) | +15 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 100-50 (67%) | 77-73 (51%) | +15 |
| 14 | The Martyrs | 44-106 (29%) | 41-109 (27%) | +2 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 60-90 (40%) | 82-68 (55%) | -15 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 6-4 | 5-5 | 7-3 | 7-3 | 4-6 | 6-4 | 0-10 | 2-8 | 5-5 | 4-6 | 5-5 | 8-2 | 8-2 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 3-7 | 3-7 | 5-5 | 4-6 | 7-3 | 7-3 | 3-7 | 2-8 | 6-4 | 2-8 | 5-5 | 3-7 | 6-4 | 2-8 |
| 3. Team B (run3 built-02) | 6-4 | 5-5 | 2-8 | 3-7 | 3-7 | 2-8 | 2-8 | 7-3 | 3-7 | 3-7 | 5-5 | 5-5 | 5-5 | 5-5 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 0-10 | 5-5 | 4-6 | 7-3 | 6-4 | 5-5 | 7-3 | 8-2 | 3-7 | 4-6 | 5-5 | 4-6 | 7-3 | 7-3 | 0-10 |
| 5. Mega Floette Goodstuff | 5-5 | 3-7 | 9-1 | 5-5 | 10-0 | 8-2 | 9-1 | 1-9 | 2-8 | 6-4 | 4-6 | 7-3 | 6-4 | 9-1 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 2-8 | 9-1 | 7-3 | 2-8 | 4-6 | 4-6 | 6-4 | 7-3 | 1-9 | 3-7 | 5-5 | 3-7 | 9-1 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 8-2 | 10-0 | 5-5 | 5-5 | 7-3 | 7-3 | 9-1 | 6-4 | 10-0 | 5-5 | 8-2 | 7-3 | 8-2 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 6-4 | 7-3 | 4-6 | 6-4 | 8-2 | 4-6 | 4-6 | 4-6 | 4-6 | 4-6 | 7-3 | 3-7 | 7-3 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 2-8 | 5-5 | 3-7 | 7-3 | 4-6 | 3-7 | 7-3 | 7-3 | 6-4 | 1-9 | 5-5 | 9-1 | 8-2 | 6-4 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 9-1 | 7-3 | 3-7 | 1-9 | 6-4 | 6-4 | 3-7 | 7-3 | 2-8 | 7-3 | 2-8 | 4-6 | 9-1 | 3-7 |
| 11. Mega Tyranitar Sand | 1-9 | 6-4 | 8-2 | 8-2 | 6-4 | 7-3 | 5-5 | 8-2 | 4-6 | 3-7 | 6-4 | 7-3 | 5-5 | 5-5 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 6-4 | 6-4 | 9-1 | 6-4 | 9-1 | 5-5 | 4-6 | 6-4 | 9-1 | 3-7 | 6-4 | 6-4 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-4 | 6-4 | 6-4 | 4-6 | 6-4 | 8-2 | 8-2 | 7-3 | 5-5 | 10-0 | 8-2 | 4-6 | 5-5 | 8-2 | 9-1 |
| 14. The Martyrs | 4-6 | 4-6 | 9-1 | 1-9 | 0-10 | 4-6 | 5-5 | 3-7 | 3-7 | 1-9 | 5-5 | 2-8 | 0-10 | 3-7 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 5-5 | 6-4 | 6-4 | 4-6 | 5-5 | 2-8 | 3-7 | 2-8 | 2-8 | 4-6 | 1-9 | 3-7 | 9-1 | 3-7 |
