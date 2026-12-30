# Dragonite v1.12 against Tyranitar v1.12, closed sheets

**Dragonite 975-1275 Tyranitar** (43.3% ± 2.3 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 77-73 (51.3%)
- With Dragonite as player 1: Dragonite 482-643 (42.8%)
- With Tyranitar as player 1: Dragonite 493-632 (43.8%)
- 8.3 turns a game

> Played December 27 and 28, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Tyranitar v1.12 is clearly stronger than Dragonite v1.12 with closed sheets on these teams**: about 47 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 38.4% to 49.1%, so it probably holds for other teams too, but the lead could be small.
> - **About the same as between the last versions**: Dragonite v1.9 won 42.6% of the same pairings against Tyranitar v1.11 (`../tyranitar15/`), a difference of 0.8 points ± 2.9. Both engines changed,
>   so this shows only that the gap between them didn't. Both sessions expected little change against engines.
> - Tyranitar plays with v1.11's match settings, not with those v1.12 has on the ladder. **Dragonite plays without the memory our ladder bots share**, as every memory starts empty.
> - Both sides remember the whole match. Dragonite won 43.0% of rounds 1 to 5 and 43.6% of rounds 6 to 10 (+0.6 points ± 4.0): neither memory clearly gains more over time.
> - With open sheets Tyranitar won 57.7% ± 2.1 (`../tyranitar17/`), about the same.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (112,156 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar19/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 90-135 (40.0%) |
| 2 | 102-123 (45.3%) |
| 3 | 95-130 (42.2%) |
| 4 | 91-134 (40.4%) |
| 5 | 106-119 (47.1%) |
| 6 | 97-128 (43.1%) |
| 7 | 98-127 (43.6%) |
| 8 | 100-125 (44.4%) |
| 9 | 93-132 (41.3%) |
| 10 | 103-122 (45.8%) |

## Trouble

- Dragonite, 24,986 decisions: none
- Tyranitar, 24,717 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 76-74 (51%) | 93-57 (62%) | -11 |
| 2 | Team A (run5 built-02) | 68-82 (45%) | 76-74 (51%) | -5 |
| 3 | Team B (run3 built-02) | 56-94 (37%) | 74-76 (49%) | -12 |
| 4 | Team A-Volcarona (run6 built-04) | 65-85 (43%) | 74-76 (49%) | -6 |
| 5 | Mega Floette Goodstuff | 59-91 (39%) | 88-62 (59%) | -19 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 59-91 (39%) | 78-72 (52%) | -13 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 78-72 (52%) | 103-47 (69%) | -17 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 77-73 (51%) | 73-77 (49%) | +3 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 66-84 (44%) | 110-40 (73%) | -29 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 52-98 (35%) | 92-58 (61%) | -27 |
| 11 | Mega Tyranitar Sand | 69-81 (46%) | 87-63 (58%) | -12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 86-64 (57%) | 97-53 (65%) | -7 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 77-73 (51%) | 87-63 (58%) | -7 |
| 14 | The Martyrs | 35-115 (23%) | 47-103 (31%) | -8 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 52-98 (35%) | 96-54 (64%) | -29 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-2 | 7-3 | 6-4 | 6-4 | 5-5 | 7-3 | 5-5 | 5-5 | 0-10 | 3-7 | 6-4 | 2-8 | 6-4 | 6-4 | 4-6 |
| 2. Team A (run5 built-02) | 1-9 | 7-3 | 4-6 | 3-7 | 7-3 | 5-5 | 4-6 | 6-4 | 2-8 | 4-6 | 5-5 | 4-6 | 7-3 | 7-3 | 2-8 |
| 3. Team B (run3 built-02) | 0-10 | 7-3 | 3-7 | 7-3 | 4-6 | 2-8 | 0-10 | 6-4 | 5-5 | 4-6 | 0-10 | 4-6 | 6-4 | 6-4 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 3-7 | 4-6 | 5-5 | 3-7 | 3-7 | 3-7 | 7-3 | 3-7 | 6-4 | 8-2 | 2-8 | 4-6 | 7-3 | 3-7 |
| 5. Mega Floette Goodstuff | 2-8 | 5-5 | 5-5 | 3-7 | 3-7 | 7-3 | 4-6 | 2-8 | 2-8 | 2-8 | 3-7 | 4-6 | 6-4 | 8-2 | 3-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 4-6 | 9-1 | 6-4 | 2-8 | 3-7 | 5-5 | 3-7 | 5-5 | 3-7 | 1-9 | 2-8 | 2-8 | 6-4 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 7-3 | 8-2 | 4-6 | 4-6 | 7-3 | 5-5 | 7-3 | 4-6 | 7-3 | 4-6 | 2-8 | 5-5 | 7-3 | 3-7 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 5-5 | 6-4 | 5-5 | 3-7 | 4-6 | 6-4 | 3-7 | 9-1 | 3-7 | 4-6 | 5-5 | 7-3 | 2-8 | 8-2 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 2-8 | 3-7 | 8-2 | 5-5 | 3-7 | 3-7 | 5-5 | 3-7 | 1-9 | 5-5 | 8-2 | 4-6 | 6-4 | 3-7 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 1-9 | 5-5 | 1-9 | 2-8 | 6-4 | 2-8 | 2-8 | 2-8 | 3-7 | 5-5 | 3-7 | 2-8 | 9-1 | 4-6 |
| 11. Mega Tyranitar Sand | 7-3 | 4-6 | 4-6 | 6-4 | 8-2 | 2-8 | 5-5 | 6-4 | 4-6 | 1-9 | 4-6 | 4-6 | 6-4 | 4-6 | 4-6 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 6-4 | 5-5 | 9-1 | 7-3 | 6-4 | 5-5 | 6-4 | 1-9 | 8-2 | 6-4 | 8-2 | 2-8 | 9-1 | 5-5 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 6-4 | 3-7 | 9-1 | 3-7 | 9-1 | 3-7 | 7-3 | 3-7 | 7-3 | 5-5 | 2-8 | 6-4 | 5-5 | 8-2 |
| 14. The Martyrs | 2-8 | 4-6 | 6-4 | 2-8 | 0-10 | 2-8 | 0-10 | 3-7 | 1-9 | 1-9 | 2-8 | 1-9 | 3-7 | 7-3 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-8 | 5-5 | 6-4 | 4-6 | 5-5 | 4-6 | 0-10 | 3-7 | 2-8 | 4-6 | 4-6 | 0-10 | 2-8 | 8-2 | 3-7 |
