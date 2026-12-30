# Dragonite v1.12 against Salamence v1.4, closed sheets

**Dragonite 797-1453 Salamence** (35.4% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 56-94 (37.3%)
- With Dragonite as player 1: Dragonite 381-744 (33.9%)
- With Salamence as player 1: Dragonite 416-709 (37.0%)
- 8.0 turns a game

> Played December 27, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is much stronger than Dragonite v1.12 with closed sheets**: about 104 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 31.0% to 40.2%, so it should hold for other teams too.
> - **Dragonite v1.12 did no better than v1.9**, which won 37.2% of the same pairings against the same Salamence (`../salamence21/`): 1.8 points fewer, ± 2.8, which is within chance.
>   Its session expected this: v1.12 mostly changes team preview, and its own short test gave 34% ± 7.
> - **Dragonite v1.12 plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 36.6% of rounds 1 to 5 and 34.2% of rounds 6 to 10 (-2.4 points ± 3.2): neither memory clearly gains more over time.
> - With open sheets Salamence won 59.6% ± 2.3 (`../salamence23/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (108,992 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence24/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 75-150 (33.3%) |
| 2 | 85-140 (37.8%) |
| 3 | 88-137 (39.1%) |
| 4 | 88-137 (39.1%) |
| 5 | 76-149 (33.8%) |
| 6 | 77-148 (34.2%) |
| 7 | 66-159 (29.3%) |
| 8 | 83-142 (36.9%) |
| 9 | 76-149 (33.8%) |
| 10 | 83-142 (36.9%) |

## Trouble

- Dragonite, 24,282 decisions: none
- Salamence, 23,902 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 72-78 (48%) | 110-40 (73%) | -25 |
| 2 | Team A (run5 built-02) | 57-93 (38%) | 90-60 (60%) | -22 |
| 3 | Team B (run3 built-02) | 39-111 (26%) | 85-65 (57%) | -31 |
| 4 | Team A-Volcarona (run6 built-04) | 51-99 (34%) | 89-61 (59%) | -25 |
| 5 | Mega Floette Goodstuff | 69-81 (46%) | 104-46 (69%) | -23 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 48-102 (32%) | 86-64 (57%) | -25 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 57-93 (38%) | 111-39 (74%) | -36 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 40-110 (27%) | 104-46 (69%) | -43 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 52-98 (35%) | 109-41 (73%) | -38 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 54-96 (36%) | 106-44 (71%) | -35 |
| 11 | Mega Tyranitar Sand | 64-86 (43%) | 97-53 (65%) | -22 |
| 12 | Mega Floette Goodstuff (Kingambit) | 64-86 (43%) | 104-46 (69%) | -27 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 58-92 (39%) | 97-53 (65%) | -26 |
| 14 | The Martyrs | 39-111 (26%) | 61-89 (41%) | -15 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 33-117 (22%) | 100-50 (67%) | -45 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 6-4 | 7-3 | 7-3 | 6-4 | 3-7 | 3-7 | 3-7 | 0-10 | 2-8 | 6-4 | 6-4 | 7-3 | 6-4 | 4-6 |
| 2. Team A (run5 built-02) | 3-7 | 5-5 | 6-4 | 3-7 | 6-4 | 3-7 | 1-9 | 3-7 | 3-7 | 3-7 | 3-7 | 5-5 | 4-6 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 1-9 | 6-4 | 3-7 | 5-5 | 1-9 | 0-10 | 1-9 | 3-7 | 6-4 | 3-7 | 2-8 | 1-9 | 5-5 | 1-9 | 1-9 |
| 4. Team A-Volcarona (run6 built-04) | 0-10 | 3-7 | 3-7 | 4-6 | 2-8 | 6-4 | 4-6 | 2-8 | 1-9 | 8-2 | 2-8 | 4-6 | 2-8 | 8-2 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 4-6 | 4-6 | 7-3 | 6-4 | 7-3 | 2-8 | 2-8 | 2-8 | 6-4 | 1-9 | 3-7 | 5-5 | 9-1 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 4-6 | 3-7 | 6-4 | 3-7 | 1-9 | 3-7 | 1-9 | 2-8 | 4-6 | 3-7 | 4-6 | 1-9 | 2-8 | 9-1 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 8-2 | 5-5 | 3-7 | 4-6 | 3-7 | 1-9 | 5-5 | 4-6 | 2-8 | 2-8 | 3-7 | 4-6 | 5-5 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 1-9 | 1-9 | 2-8 | 3-7 | 5-5 | 6-4 | 1-9 | 3-7 | 0-10 | 0-10 | 3-7 | 3-7 | 5-5 | 6-4 | 1-9 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 1-9 | 1-9 | 2-8 | 5-5 | 4-6 | 4-6 | 5-5 | 4-6 | 2-8 | 4-6 | 6-4 | 4-6 | 5-5 | 0-10 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 1-9 | 6-4 | 3-7 | 4-6 | 0-10 | 6-4 | 3-7 | 3-7 | 4-6 | 2-8 | 6-4 | 2-8 | 1-9 | 6-4 | 7-3 |
| 11. Mega Tyranitar Sand | 4-6 | 5-5 | 4-6 | 4-6 | 2-8 | 4-6 | 6-4 | 4-6 | 4-6 | 1-9 | 7-3 | 6-4 | 4-6 | 6-4 | 3-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 4-6 | 7-3 | 4-6 | 2-8 | 3-7 | 4-6 | 3-7 | 1-9 | 6-4 | 3-7 | 2-8 | 5-5 | 7-3 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 4-6 | 4-6 | 6-4 | 3-7 | 6-4 | 3-7 | 2-8 | 3-7 | 5-5 | 4-6 | 3-7 | 2-8 | 7-3 | 5-5 |
| 14. The Martyrs | 1-9 | 1-9 | 7-3 | 3-7 | 0-10 | 7-3 | 2-8 | 6-4 | 2-8 | 1-9 | 2-8 | 0-10 | 2-8 | 5-5 | 0-10 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 3-7 | 3-7 | 3-7 | 3-7 | 3-7 | 3-7 | 0-10 | 3-7 | 0-10 | 4-6 | 1-9 | 1-9 | 3-7 | 3-7 |
