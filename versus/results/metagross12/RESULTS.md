# Salamence v1.6 against Metagross v0.3, closed sheets

**Salamence 1424-826 Metagross** (63.3% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 88-62 (58.7%)
- With Salamence as player 1: Salamence 696-429 (61.9%)
- With Metagross as player 1: Salamence 728-397 (64.7%)
- 8.5 turns a game

> Played December 30, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.6 is much stronger than Metagross v0.3 with closed sheets**: 1,424 games to 826, about 95 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 59.3% to 66.1%, so it should hold for other teams too.
> - With open sheets Salamence won 55.9% ± 2.0 (`../metagross11/`). The two matches differ in more than the sheets: with closed ones both remember
>   the whole match, and the engines use other settings.
> - Both sides remember the whole match, starting with nothing. Salamence won 61.7% of rounds 1 to 5 and 64.9% of rounds 6 to 10 (+3.2 points ± 3.6), so Metagross's new memory shows no gain on Salamence's over time.
> - Metagross v0.2 won 32.4% against Salamence v1.4 (`../metagross5/`), with AMX. Both engines and the conditions differ, so the two results don't measure what v0.3 gained.
> - **This is play without AMX**, a processor feature the ladder's machine lacks (this match's machine has none at all). Salamence's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock.
> - In 24 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). It won 20 of them; without those games its share would be 63.1%.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (114,964 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross12/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 132-93 (58.7%) |
| 2 | 142-83 (63.1%) |
| 3 | 141-84 (62.7%) |
| 4 | 137-88 (60.9%) |
| 5 | 142-83 (63.1%) |
| 6 | 149-76 (66.2%) |
| 7 | 138-87 (61.3%) |
| 8 | 153-72 (68.0%) |
| 9 | 143-82 (63.6%) |
| 10 | 147-78 (65.3%) |

## Trouble

- Salamence, 25,331 decisions: none
- Metagross, 25,752 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 99-51 (66%) | 66-84 (44%) | +22 |
| 2 | Team A (run5 built-02) | 82-68 (55%) | 50-100 (33%) | +21 |
| 3 | Team B (run3 built-02) | 81-69 (54%) | 39-111 (26%) | +28 |
| 4 | Team A-Volcarona (run6 built-04) | 79-71 (53%) | 50-100 (33%) | +19 |
| 5 | Mega Floette Goodstuff | 103-47 (69%) | 63-87 (42%) | +27 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 94-56 (63%) | 53-97 (35%) | +27 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 120-30 (80%) | 65-85 (43%) | +37 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 98-52 (65%) | 54-96 (36%) | +29 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 105-45 (70%) | 66-84 (44%) | +26 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 104-46 (69%) | 54-96 (36%) | +33 |
| 11 | Mega Tyranitar Sand | 91-59 (61%) | 61-89 (41%) | +20 |
| 12 | Mega Floette Goodstuff (Kingambit) | 106-44 (71%) | 64-86 (43%) | +28 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 109-41 (73%) | 62-88 (41%) | +31 |
| 14 | The Martyrs | 58-92 (39%) | 31-119 (21%) | +18 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 95-55 (63%) | 48-102 (32%) | +31 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 8-2 | 9-1 | 7-3 | 6-4 | 5-5 | 8-2 | 5-5 | 3-7 | 8-2 | 5-5 | 5-5 | 8-2 | 8-2 | 8-2 |
| 2. Team A (run5 built-02) | 3-7 | 4-6 | 2-8 | 6-4 | 8-2 | 7-3 | 5-5 | 4-6 | 5-5 | 8-2 | 6-4 | 6-4 | 9-1 | 7-3 | 2-8 |
| 3. Team B (run3 built-02) | 6-4 | 7-3 | 3-7 | 6-4 | 4-6 | 2-8 | 3-7 | 6-4 | 7-3 | 5-5 | 3-7 | 5-5 | 8-2 | 8-2 | 8-2 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 3-7 | 7-3 | 7-3 | 6-4 | 6-4 | 5-5 | 7-3 | 3-7 | 6-4 | 6-4 | 5-5 | 5-5 | 6-4 | 3-7 |
| 5. Mega Floette Goodstuff | 3-7 | 7-3 | 9-1 | 6-4 | 7-3 | 9-1 | 7-3 | 3-7 | 6-4 | 8-2 | 6-4 | 8-2 | 7-3 | 9-1 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 9-1 | 6-4 | 9-1 | 8-2 | 2-8 | 4-6 | 7-3 | 9-1 | 7-3 | 4-6 | 4-6 | 5-5 | 5-5 | 6-4 | 9-1 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 9-1 | 10-0 | 7-3 | 7-3 | 8-2 | 6-4 | 6-4 | 8-2 | 10-0 | 8-2 | 7-3 | 7-3 | 10-0 | 10-0 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 6-4 | 8-2 | 8-2 | 8-2 | 8-2 | 6-4 | 5-5 | 8-2 | 5-5 | 8-2 | 7-3 | 2-8 | 8-2 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 3-7 | 7-3 | 8-2 | 7-3 | 8-2 | 5-5 | 6-4 | 8-2 | 7-3 | 9-1 | 6-4 | 9-1 | 8-2 | 8-2 | 6-4 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 8-2 | 9-1 | 8-2 | 8-2 | 6-4 | 8-2 | 5-5 | 7-3 | 5-5 | 7-3 | 8-2 | 4-6 | 4-6 | 10-0 | 7-3 |
| 11. Mega Tyranitar Sand | 8-2 | 6-4 | 9-1 | 3-7 | 7-3 | 7-3 | 7-3 | 9-1 | 3-7 | 2-8 | 5-5 | 6-4 | 6-4 | 7-3 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 5-5 | 7-3 | 7-3 | 5-5 | 9-1 | 5-5 | 6-4 | 7-3 | 9-1 | 6-4 | 8-2 | 7-3 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 8-2 | 5-5 | 7-3 | 8-2 | 4-6 | 8-2 | 7-3 | 7-3 | 6-4 | 9-1 | 8-2 | 6-4 | 6-4 | 10-0 | 10-0 |
| 14. The Martyrs | 2-8 | 9-1 | 8-2 | 3-7 | 2-8 | 5-5 | 4-6 | 6-4 | 5-5 | 1-9 | 3-7 | 0-10 | 3-7 | 4-6 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-6 | 9-1 | 7-3 | 9-1 | 7-3 | 6-4 | 4-6 | 8-2 | 4-6 | 5-5 | 7-3 | 5-5 | 3-7 | 8-2 | 9-1 |
