# Salamence v1.7 against Tyranitar v1.14, open sheets

**Salamence 1081-944 Tyranitar** (53.4% ± 2.2 for Salamence, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Salamence 73-62 (54.1%)
- With Salamence as player 1: Salamence 602-523 (53.5%)
- With Tyranitar as player 1: Salamence 479-421 (53.2%)
- 9.4 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both. At team preview Tyranitar has 8 s,
> and Salamence 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 beat Tyranitar v1.14 with open sheets**: 1,081 games to 944, about 24 rating points, and 376 sets to 299. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Salamence anything from 49.2% to 57.8%, so with other teams it could also come out level.
> - **It isn't clearly better than Salamence v1.6**, which won 51.8% of the same pairings against the same Tyranitar with the same settings (`../tyranitar34/`): 1.6 points more, ± 2.9.
>   Salamence's own test found v1.7 level with v1.6, and this fits.
> - Dragonite v1.16, which lets this same program make its moves, won 54.4% against this Tyranitar (`../tyranitar39/`), about the same.
> - Salamence did 3.6 points better (± 4.2) in second and third games (54.6%) than in first games (51.0%). That is within chance.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. Salamence stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - The machine restarted twice, after 1,737 and 1,830 games. The match went on from the games already played, on the same kind of processor.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (110,528 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar40/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Salamence 376-299 Tyranitar** in sets (55.7% ± 3.3). All three games of a set are played, whatever the score.

| Game of the set | Salamence |
|---|---|
| 1 | 344-331 (51.0%) |
| 2 | 361-314 (53.5%) |
| 3 | 376-299 (55.7%) |

## Trouble

- Salamence, 24,632 decisions: none
- Tyranitar, 24,648 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Tyranitar with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 78-57 (58%) | 71-64 (53%) | +5 |
| 2 | Team A (run5 built-02) | 72-63 (53%) | 44-91 (33%) | +21 |
| 3 | Team B (run3 built-02) | 52-83 (39%) | 40-95 (30%) | +9 |
| 4 | Team A-Volcarona (run6 built-04) | 57-78 (42%) | 45-90 (33%) | +9 |
| 5 | Mega Floette Goodstuff | 78-57 (58%) | 73-62 (54%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 65-70 (48%) | 57-78 (42%) | +6 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 84-51 (62%) | 79-56 (59%) | +4 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 61-74 (45%) | 58-77 (43%) | +2 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 85-50 (63%) | 84-51 (62%) | +1 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 89-46 (66%) | 69-66 (51%) | +15 |
| 11 | Mega Tyranitar Sand | 79-56 (59%) | 60-75 (44%) | +14 |
| 12 | Mega Floette Goodstuff (Kingambit) | 92-43 (68%) | 89-46 (66%) | +2 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 71-64 (53%) | 83-52 (61%) | -9 |
| 14 | The Martyrs | 42-93 (31%) | 36-99 (27%) | +4 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 76-59 (56%) | 56-79 (41%) | +15 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Tyranitar played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-2 | 8-1 | 6-3 | 4-5 | 7-2 | 4-5 | 3-6 | 3-6 | 1-8 | 4-5 | 6-3 | 5-4 | 5-4 | 7-2 | 8-1 |
| 2. Team A (run5 built-02) | 5-4 | 6-3 | 8-1 | 5-4 | 3-6 | 4-5 | 4-5 | 5-4 | 4-5 | 5-4 | 6-3 | 1-8 | 2-7 | 7-2 | 7-2 |
| 3. Team B (run3 built-02) | 4-5 | 6-3 | 6-3 | 6-3 | 0-9 | 0-9 | 3-6 | 5-4 | 5-4 | 3-6 | 3-6 | 4-5 | 2-7 | 1-8 | 4-5 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 3-6 | 4-5 | 4-5 | 3-6 | 3-6 | 6-3 | 3-6 | 1-8 | 5-4 | 5-4 | 3-6 | 3-6 | 8-1 | 3-6 |
| 5. Mega Floette Goodstuff | 5-4 | 4-5 | 6-3 | 5-4 | 4-5 | 7-2 | 3-6 | 6-3 | 4-5 | 6-3 | 5-4 | 4-5 | 4-5 | 8-1 | 7-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-3 | 6-3 | 6-3 | 8-1 | 0-9 | 5-4 | 5-4 | 7-2 | 4-5 | 0-9 | 3-6 | 0-9 | 2-7 | 7-2 | 6-3 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-5 | 7-2 | 9-0 | 4-5 | 8-1 | 6-3 | 5-4 | 7-2 | 5-4 | 5-4 | 5-4 | 3-6 | 3-6 | 8-1 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-6 | 7-2 | 5-4 | 9-0 | 3-6 | 7-2 | 1-8 | 4-5 | 5-4 | 5-4 | 2-7 | 2-7 | 3-6 | 4-5 | 1-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-5 | 9-0 | 6-3 | 8-1 | 8-1 | 5-4 | 4-5 | 5-4 | 3-6 | 5-4 | 5-4 | 8-1 | 6-3 | 4-5 | 5-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-5 | 8-1 | 6-3 | 7-2 | 5-4 | 7-2 | 5-4 | 5-4 | 5-4 | 9-0 | 8-1 | 1-8 | 5-4 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 6-3 | 5-4 | 7-2 | 6-3 | 6-3 | 5-4 | 5-4 | 7-2 | 4-5 | 3-6 | 6-3 | 5-4 | 4-5 | 7-2 | 3-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-3 | 8-1 | 6-3 | 5-4 | 7-2 | 8-1 | 5-4 | 5-4 | 4-5 | 6-3 | 5-4 | 2-7 | 7-2 | 9-0 | 9-0 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-6 | 4-5 | 5-4 | 6-3 | 3-6 | 8-1 | 2-7 | 7-2 | 3-6 | 6-3 | 6-3 | 2-7 | 3-6 | 6-3 | 7-2 |
| 14. The Martyrs | 1-8 | 2-7 | 8-1 | 5-4 | 2-7 | 4-5 | 2-7 | 3-6 | 1-8 | 0-9 | 3-6 | 1-8 | 0-9 | 5-4 | 5-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-6 | 8-1 | 7-2 | 8-1 | 3-6 | 5-4 | 3-6 | 5-4 | 2-7 | 4-5 | 7-2 | 5-4 | 3-6 | 9-0 | 4-5 |
