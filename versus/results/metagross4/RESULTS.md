# Dragonite v1.9 against Metagross v0.2, closed sheets

**Dragonite 1329-921 Metagross** (59.1% ± 2.6 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 100-50 (66.7%)
- With Dragonite as player 1: Dragonite 655-470 (58.2%)
- With Metagross as player 1: Dragonite 674-451 (59.9%)
- 7.7 turns a game

> Played December 26 and 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.9 is stronger than Metagross v0.2 with closed sheets**: about 64 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 52.6% to 66.0%, so it should hold for other teams too, though the size of the lead is uncertain.
> - **With open sheets it was the other way round**: Metagross won 55.8% ± 2.4 (`../metagross1/`). The two matches differ in more than the sheets: with closed ones Dragonite also
>   remembers the whole match instead of one set, and the engines use other settings.
> - Dragonite remembers the whole match and Metagross keeps no memory. Dragonite won 58.2% of rounds 1 to 5 and 59.9% of rounds 6 to 10 (+1.7 points ± 4.4), so no clear gain over time.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (107,004 checks), and neither engine ever needed its fallback.
> - The machine restarted several times, and the match paused for four hours before its last 25 games. No game was lost or played twice.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross4/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 126-99 (56.0%) |
| 2 | 128-97 (56.9%) |
| 3 | 126-99 (56.0%) |
| 4 | 143-82 (63.6%) |
| 5 | 132-93 (58.7%) |
| 6 | 131-94 (58.2%) |
| 7 | 135-90 (60.0%) |
| 8 | 140-85 (62.2%) |
| 9 | 136-89 (60.4%) |
| 10 | 132-93 (58.7%) |

## Trouble

- Dragonite, 23,492 decisions: none
- Metagross, 23,809 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Metagross with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 85-65 (57%) | 78-72 (52%) | +5 |
| 2 | Team A (run5 built-02) | 101-49 (67%) | 56-94 (37%) | +30 |
| 3 | Team B (run3 built-02) | 78-72 (52%) | 50-100 (33%) | +19 |
| 4 | Team A-Volcarona (run6 built-04) | 98-52 (65%) | 57-93 (38%) | +27 |
| 5 | Mega Floette Goodstuff | 94-56 (63%) | 53-97 (35%) | +27 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 73-77 (49%) | 54-96 (36%) | +13 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 120-30 (80%) | 69-81 (46%) | +34 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 52-98 (35%) | +21 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 80-70 (53%) | 78-72 (52%) | +1 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 87-63 (58%) | 67-83 (45%) | +13 |
| 11 | Mega Tyranitar Sand | 78-72 (52%) | 66-84 (44%) | +8 |
| 12 | Mega Floette Goodstuff (Kingambit) | 97-53 (65%) | 75-75 (50%) | +15 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 110-40 (73%) | 59-91 (39%) | +34 |
| 14 | The Martyrs | 84-66 (56%) | 36-114 (24%) | +32 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 61-89 (41%) | 71-79 (47%) | -7 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Metagross played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 7-3 | 5-5 | 3-7 | 6-4 | 6-4 | 5-5 | 8-2 | 3-7 | 4-6 | 6-4 | 4-6 | 9-1 | 9-1 | 6-4 |
| 2. Team A (run5 built-02) | 6-4 | 9-1 | 9-1 | 8-2 | 7-3 | 8-2 | 7-3 | 8-2 | 4-6 | 6-4 | 4-6 | 6-4 | 8-2 | 8-2 | 3-7 |
| 3. Team B (run3 built-02) | 3-7 | 7-3 | 8-2 | 6-4 | 5-5 | 2-8 | 4-6 | 5-5 | 8-2 | 6-4 | 6-4 | 6-4 | 6-4 | 4-6 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 8-2 | 9-1 | 7-3 | 7-3 | 9-1 | 3-7 | 7-3 | 7-3 | 3-7 | 7-3 | 9-1 | 5-5 | 7-3 | 8-2 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 3-7 | 3-7 | 8-2 | 10-0 | 9-1 | 6-4 | 8-2 | 1-9 | 7-3 | 5-5 | 5-5 | 7-3 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 4-6 | 8-2 | 3-7 | 4-6 | 8-2 | 5-5 | 4-6 | 7-3 | 1-9 | 7-3 | 3-7 | 4-6 | 5-5 | 5-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 8-2 | 5-5 | 9-1 | 10-0 | 8-2 | 10-0 | 7-3 | 9-1 | 7-3 | 9-1 | 7-3 | 8-2 | 10-0 | 7-3 | 6-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 2-8 | 7-3 | 7-3 | 7-3 | 4-6 | 4-6 | 6-4 | 4-6 | 5-5 | 5-5 | 4-6 | 4-6 | 10-0 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-6 | 6-4 | 7-3 | 6-4 | 8-2 | 5-5 | 7-3 | 4-6 | 7-3 | 3-7 | 2-8 | 6-4 | 3-7 | 5-5 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 8-2 | 4-6 | 6-4 | 6-4 | 4-6 | 0-10 | 8-2 | 4-6 | 6-4 | 8-2 | 4-6 | 4-6 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 1-9 | 9-1 | 8-2 | 5-5 | 5-5 | 5-5 | 5-5 | 6-4 | 2-8 | 6-4 | 6-4 | 7-3 | 6-4 | 5-5 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 7-3 | 7-3 | 9-1 | 8-2 | 9-1 | 3-7 | 6-4 | 3-7 | 9-1 | 4-6 | 6-4 | 7-3 | 9-1 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 6-4 | 6-4 | 7-3 | 6-4 | 9-1 | 8-2 | 9-1 | 7-3 | 9-1 | 7-3 | 7-3 | 7-3 | 10-0 | 7-3 |
| 14. The Martyrs | 6-4 | 6-4 | 7-3 | 2-8 | 5-5 | 8-2 | 8-2 | 8-2 | 8-2 | 4-6 | 2-8 | 2-8 | 4-6 | 7-3 | 7-3 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 6-4 | 5-5 | 6-4 | 3-7 | 6-4 | 5-5 | 2-8 | 4-6 | 1-9 | 6-4 | 2-8 | 5-5 | 7-3 | 2-8 |
