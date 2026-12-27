# Salamence v1.4 against Metagross v0.2, closed sheets

**Salamence 1521-729 Metagross** (67.6% ± 2.4 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 104-46 (69.3%)
- With Salamence as player 1: Salamence 755-370 (67.1%)
- With Metagross as player 1: Salamence 766-359 (68.1%)
- 8.4 turns a game

> Played December 26 and 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is much stronger with closed sheets**: about 128 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 62.8% to 73.2%, so it should hold for other teams too.
> - With open sheets Salamence won only 52.8% ± 2.3 (`../metagross2/`). The two matches differ in more than the sheets: with closed ones Salamence also remembers
>   the whole match instead of one set, and the engines use other settings.
> - Salamence remembers the whole match and Metagross keeps no memory. Salamence won 66.6% of rounds 1 to 5 and 68.6% of rounds 6 to 10 (+2.0 points ± 3.7), so no clear gain over time.
>   In round 1, with the least to remember, it won 63.6%.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (113,224 checks), and neither engine ever needed its fallback.
> - The machine restarted twice. No game was lost or played twice.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross5/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 143-82 (63.6%) |
| 2 | 155-70 (68.9%) |
| 3 | 151-74 (67.1%) |
| 4 | 150-75 (66.7%) |
| 5 | 150-75 (66.7%) |
| 6 | 155-70 (68.9%) |
| 7 | 162-63 (72.0%) |
| 8 | 147-78 (65.3%) |
| 9 | 149-76 (66.2%) |
| 10 | 159-66 (70.7%) |

## Trouble

- Salamence, 24,838 decisions: none
- Metagross, 25,398 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 101-49 (67%) | 69-81 (46%) | +21 |
| 2 | Team A (run5 built-02) | 107-43 (71%) | 46-104 (31%) | +41 |
| 3 | Team B (run3 built-02) | 95-55 (63%) | 38-112 (25%) | +38 |
| 4 | Team A-Volcarona (run6 built-04) | 109-41 (73%) | 39-111 (26%) | +47 |
| 5 | Mega Floette Goodstuff | 108-42 (72%) | 49-101 (33%) | +39 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 78-72 (52%) | 38-112 (25%) | +27 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 115-35 (77%) | 40-110 (27%) | +50 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 92-58 (61%) | 49-101 (33%) | +29 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 109-41 (73%) | 70-80 (47%) | +26 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 91-59 (61%) | 48-102 (32%) | +29 |
| 11 | Mega Tyranitar Sand | 98-52 (65%) | 58-92 (39%) | +27 |
| 12 | Mega Floette Goodstuff (Kingambit) | 114-36 (76%) | 60-90 (40%) | +36 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 108-42 (72%) | 68-82 (45%) | +27 |
| 14 | The Martyrs | 102-48 (68%) | 19-131 (13%) | +55 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 94-56 (63%) | 38-112 (25%) | +37 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-2 | 8-2 | 7-3 | 6-4 | 7-3 | 6-4 | 6-4 | 6-4 | 3-7 | 5-5 | 6-4 | 8-2 | 7-3 | 8-2 | 10-0 |
| 2. Team A (run5 built-02) | 5-5 | 7-3 | 8-2 | 6-4 | 10-0 | 6-4 | 10-0 | 6-4 | 5-5 | 8-2 | 7-3 | 7-3 | 5-5 | 9-1 | 8-2 |
| 3. Team B (run3 built-02) | 6-4 | 8-2 | 9-1 | 7-3 | 8-2 | 3-7 | 7-3 | 6-4 | 7-3 | 6-4 | 3-7 | 8-2 | 6-4 | 4-6 | 7-3 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 5-5 | 3-7 | 7-3 | 10-0 | 7-3 | 10-0 | 10-0 | 4-6 | 10-0 | 7-3 | 7-3 | 7-3 | 10-0 | 5-5 |
| 5. Mega Floette Goodstuff | 3-7 | 4-6 | 9-1 | 10-0 | 7-3 | 8-2 | 9-1 | 8-2 | 3-7 | 10-0 | 6-4 | 3-7 | 9-1 | 10-0 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 7-3 | 8-2 | 7-3 | 2-8 | 7-3 | 7-3 | 0-10 | 7-3 | 5-5 | 3-7 | 4-6 | 3-7 | 7-3 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 5-5 | 6-4 | 10-0 | 10-0 | 9-1 | 8-2 | 8-2 | 5-5 | 9-1 | 6-4 | 7-3 | 9-1 | 10-0 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 5-5 | 10-0 | 3-7 | 9-1 | 7-3 | 6-4 | 7-3 | 8-2 | 5-5 | 4-6 | 4-6 | 9-1 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 9-1 | 5-5 | 7-3 | 6-4 | 9-1 | 5-5 | 9-1 | 7-3 | 6-4 | 9-1 | 7-3 | 6-4 | 10-0 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 7-3 | 8-2 | 4-6 | 3-7 | 7-3 | 3-7 | 6-4 | 7-3 | 4-6 | 9-1 | 7-3 | 4-6 | 10-0 | 8-2 |
| 11. Mega Tyranitar Sand | 6-4 | 7-3 | 9-1 | 7-3 | 8-2 | 5-5 | 9-1 | 6-4 | 3-7 | 5-5 | 4-6 | 7-3 | 6-4 | 7-3 | 9-1 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 8-2 | 10-0 | 7-3 | 9-1 | 10-0 | 9-1 | 9-1 | 4-6 | 9-1 | 5-5 | 7-3 | 2-8 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 7-3 | 6-4 | 7-3 | 8-2 | 9-1 | 9-1 | 6-4 | 3-7 | 10-0 | 8-2 | 6-4 | 7-3 | 9-1 | 9-1 |
| 14. The Martyrs | 4-6 | 9-1 | 10-0 | 7-3 | 4-6 | 8-2 | 7-3 | 8-2 | 10-0 | 4-6 | 8-2 | 5-5 | 3-7 | 9-1 | 6-4 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 8-2 | 9-1 | 9-1 | 6-4 | 9-1 | 4-6 | 7-3 | 5-5 | 3-7 | 6-4 | 3-7 | 4-6 | 9-1 | 7-3 |
