# Dragonite v1.15 against Tyranitar v1.12, closed sheets

**Dragonite 1026-1224 Tyranitar** (45.6% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 66-84 (44.0%)
- With Dragonite as player 1: Dragonite 530-595 (47.1%)
- With Tyranitar as player 1: Dragonite 496-629 (44.1%)
- 9.0 turns a game

> Played December 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.12 is stronger than Dragonite v1.15 with closed sheets**: 1,224 games to 1,026, about 31 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 40.9% to 49.4%, so it should hold for other teams too.
> - **Dragonite v1.15 did much worse than v1.14.1**, which won 54.1% of the same pairings against the same Tyranitar with the same settings (`../tyranitar28/`): 8.5 points less, ± 3.0.
>   v1.15 keeps v1.14.1's team preview but chooses its battle moves itself; v1.14.1 left them to Salamence's program. The gap is about the same as against Salamence v1.6 (`../salamence31/`).
> - Its session expected this. v1.15 was chosen because its moves do better against what ladder players really reply (0.63 ± 0.34 points a move in its study), which this match can't show. The ladder decides that.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock. This match's machine has no AMX at all, unlike v1.14.1's, where it was turned off.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays its cautious style, as on the ladder, but without its book of openings.
> - Both sides remember the whole match. Dragonite won 46.5% of rounds 1 to 5 and 44.7% of rounds 6 to 10 (-1.8 points ± 4.1): neither memory clearly gains more over time.
> - In 64 games of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`), more often than in the other matches. It won 30 of them, 47%, so that made no visible difference.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (119,096 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar29/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 112-113 (49.8%) |
| 2 | 108-117 (48.0%) |
| 3 | 96-129 (42.7%) |
| 4 | 99-126 (44.0%) |
| 5 | 108-117 (48.0%) |
| 6 | 95-130 (42.2%) |
| 7 | 105-120 (46.7%) |
| 8 | 109-116 (48.4%) |
| 9 | 109-116 (48.4%) |
| 10 | 85-140 (37.8%) |

## Trouble

- Dragonite, 26,692 decisions: none
- Tyranitar, 26,446 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 79-71 (53%) | 87-63 (58%) | -5 |
| 2 | Team A (run5 built-02) | 77-73 (51%) | 89-61 (59%) | -8 |
| 3 | Team B (run3 built-02) | 52-98 (35%) | 56-94 (37%) | -3 |
| 4 | Team A-Volcarona (run6 built-04) | 59-91 (39%) | 75-75 (50%) | -11 |
| 5 | Mega Floette Goodstuff | 64-86 (43%) | 77-73 (51%) | -9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 66-84 (44%) | 76-74 (51%) | -7 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 85-65 (57%) | 90-60 (60%) | -3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 57-93 (38%) | 78-72 (52%) | -14 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 82-68 (55%) | 92-58 (61%) | -7 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 86-64 (57%) | -7 |
| 11 | Mega Tyranitar Sand | 65-85 (43%) | 92-58 (61%) | -18 |
| 12 | Mega Floette Goodstuff (Kingambit) | 88-62 (59%) | 92-58 (61%) | -3 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 87-63 (58%) | 88-62 (59%) | -1 |
| 14 | The Martyrs | 40-110 (27%) | 57-93 (38%) | -11 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 49-101 (33%) | 89-61 (59%) | -27 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 6-4 | 7-3 | 9-1 | 6-4 | 4-6 | 4-6 | 5-5 | 2-8 | 4-6 | 5-5 | 6-4 | 7-3 | 7-3 | 4-6 |
| 2. Team A (run5 built-02) | 3-7 | 6-4 | 7-3 | 7-3 | 8-2 | 5-5 | 4-6 | 8-2 | 1-9 | 4-6 | 3-7 | 6-4 | 3-7 | 9-1 | 3-7 |
| 3. Team B (run3 built-02) | 3-7 | 4-6 | 7-3 | 5-5 | 4-6 | 2-8 | 1-9 | 5-5 | 3-7 | 4-6 | 2-8 | 1-9 | 5-5 | 3-7 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 3-7 | 5-5 | 5-5 | 5-5 | 6-4 | 4-6 | 1-9 | 5-5 | 5-5 | 5-5 | 3-7 | 3-7 | 6-4 | 0-10 |
| 5. Mega Floette Goodstuff | 3-7 | 3-7 | 6-4 | 5-5 | 4-6 | 5-5 | 3-7 | 0-10 | 1-9 | 7-3 | 1-9 | 3-7 | 6-4 | 8-2 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 4-6 | 7-3 | 2-8 | 4-6 | 4-6 | 5-5 | 7-3 | 8-2 | 1-9 | 6-4 | 2-8 | 1-9 | 7-3 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 8-2 | 6-4 | 10-0 | 5-5 | 5-5 | 5-5 | 7-3 | 8-2 | 2-8 | 6-4 | 4-6 | 6-4 | 5-5 | 4-6 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 3-7 | 4-6 | 4-6 | 5-5 | 4-6 | 4-6 | 4-6 | 4-6 | 3-7 | 1-9 | 4-6 | 1-9 | 6-4 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 3-7 | 1-9 | 7-3 | 7-3 | 4-6 | 7-3 | 6-4 | 6-4 | 4-6 | 6-4 | 9-1 | 7-3 | 4-6 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 5-5 | 7-3 | 3-7 | 3-7 | 7-3 | 1-9 | 4-6 | 4-6 | 5-5 | 8-2 | 2-8 | 5-5 | 9-1 | 6-4 |
| 11. Mega Tyranitar Sand | 7-3 | 2-8 | 3-7 | 1-9 | 7-3 | 5-5 | 8-2 | 3-7 | 7-3 | 5-5 | 2-8 | 2-8 | 7-3 | 4-6 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 3-7 | 8-2 | 5-5 | 6-4 | 8-2 | 7-3 | 6-4 | 3-7 | 8-2 | 5-5 | 7-3 | 4-6 | 10-0 | 5-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 6-4 | 8-2 | 6-4 | 3-7 | 8-2 | 2-8 | 9-1 | 5-5 | 7-3 | 4-6 | 5-5 | 5-5 | 8-2 | 8-2 |
| 14. The Martyrs | 2-8 | 4-6 | 7-3 | 7-3 | 2-8 | 3-7 | 2-8 | 3-7 | 1-9 | 0-10 | 2-8 | 0-10 | 1-9 | 1-9 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 3-7 | 7-3 | 4-6 | 4-6 | 4-6 | 1-9 | 3-7 | 6-4 | 1-9 | 4-6 | 2-8 | 2-8 | 7-3 | 0-10 |
