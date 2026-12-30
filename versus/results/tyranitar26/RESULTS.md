# Dragonite v1.14 against Tyranitar v1.12, closed sheets

**Dragonite 1244-1006 Tyranitar** (55.3% ± 2.2 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 93-57 (62.0%)
- With Dragonite as player 1: Dragonite 624-501 (55.5%)
- With Tyranitar as player 1: Dragonite 620-505 (55.1%)
- 9.5 turns a game

> Played December 28 and 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14 is stronger than Tyranitar v1.12 with closed sheets**: 1,244 games to 1,006, about 37 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 51.6% to 59.5%, so it should hold for other teams too.
> - **Dragonite v1.14 did better than v1.13**, which won 52.3% of the same pairings against the same Tyranitar (`../tyranitar22/`): 3.0 points more, ± 2.8, only just beyond chance.
> - Salamence v1.5's program, with 0.3 of a network trained on our ladder games mixed into its team preview, makes all of Dragonite v1.14's choices. Only the memory of the match is Dragonite's own.
>   Salamence v1.5 itself won 57.5% of these pairings (`../tyranitar24/`), 2.2 points more than Dragonite (± 2.7), which is within chance.
> - **This shows v1.14 at its best, on a machine with AMX.** The ladder's machine has none and gives its preview far fewer searches. v1.14.1 replaces it for such machines.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - Both sides remember the whole match. Dragonite won 55.8% of rounds 1 to 5 and 54.8% of rounds 6 to 10 (-1.1 points ± 3.9): neither memory clearly gains more over time.
> - With open sheets it was much the same: Dragonite won 54.9% ± 2.0 (`../tyranitar25/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,572 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar26/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 133-92 (59.1%) |
| 2 | 131-94 (58.2%) |
| 3 | 133-92 (59.1%) |
| 4 | 122-103 (54.2%) |
| 5 | 109-116 (48.4%) |
| 6 | 125-100 (55.6%) |
| 7 | 120-105 (53.3%) |
| 8 | 115-110 (51.1%) |
| 9 | 129-96 (57.3%) |
| 10 | 127-98 (56.4%) |

## Trouble

- Dragonite, 27,789 decisions: none
- Tyranitar, 27,838 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 96-54 (64%) | 80-70 (53%) | +11 |
| 2 | Team A (run5 built-02) | 78-72 (52%) | 73-77 (49%) | +3 |
| 3 | Team B (run3 built-02) | 67-83 (45%) | 51-99 (34%) | +11 |
| 4 | Team A-Volcarona (run6 built-04) | 73-77 (49%) | 56-94 (37%) | +11 |
| 5 | Mega Floette Goodstuff | 81-69 (54%) | 82-68 (55%) | -1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 69-81 (46%) | 74-76 (49%) | -3 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 85-65 (57%) | 71-79 (47%) | +9 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 85-65 (57%) | 55-95 (37%) | +20 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 104-46 (69%) | 89-61 (59%) | +10 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 95-55 (63%) | 66-84 (44%) | +19 |
| 11 | Mega Tyranitar Sand | 90-60 (60%) | 67-83 (45%) | +15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 97-53 (65%) | 72-78 (48%) | +17 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 97-53 (65%) | 76-74 (51%) | +14 |
| 14 | The Martyrs | 48-102 (32%) | 31-119 (21%) | +11 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 79-71 (53%) | 63-87 (42%) | +11 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-5 | 4-6 | 9-1 | 8-2 | 5-5 | 6-4 | 6-4 | 7-3 | 7-3 | 4-6 | 7-3 | 7-3 | 7-3 | 7-3 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 6-4 | 7-3 | 7-3 | 6-4 | 4-6 | 3-7 | 7-3 | 1-9 | 6-4 | 4-6 | 7-3 | 7-3 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 7-3 | 7-3 | 4-6 | 4-6 | 2-8 | 4-6 | 3-7 | 3-7 | 4-6 | 3-7 | 3-7 | 5-5 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 6-4 | 3-7 | 6-4 | 2-8 | 3-7 | 6-4 | 6-4 | 2-8 | 8-2 | 5-5 | 4-6 | 6-4 | 10-0 | 2-8 |
| 5. Mega Floette Goodstuff | 1-9 | 1-9 | 8-2 | 6-4 | 6-4 | 7-3 | 8-2 | 7-3 | 4-6 | 6-4 | 6-4 | 3-7 | 5-5 | 10-0 | 3-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 1-9 | 9-1 | 6-4 | 3-7 | 4-6 | 4-6 | 5-5 | 4-6 | 4-6 | 4-6 | 6-4 | 2-8 | 8-2 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 5-5 | 6-4 | 7-3 | 5-5 | 3-7 | 6-4 | 5-5 | 2-8 | 8-2 | 3-7 | 7-3 | 6-4 | 9-1 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 5-5 | 2-8 | 4-6 | 8-2 | 6-4 | 4-6 | 8-2 | 4-6 | 6-4 | 7-3 | 6-4 | 3-7 | 8-2 | 7-3 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 8-2 | 3-7 | 7-3 | 9-1 | 4-6 | 7-3 | 7-3 | 7-3 | 4-6 | 8-2 | 9-1 | 7-3 | 8-2 | 10-0 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 6-4 | 6-4 | 5-5 | 4-6 | 7-3 | 6-4 | 8-2 | 8-2 | 7-3 | 8-2 | 1-9 | 3-7 | 10-0 | 10-0 |
| 11. Mega Tyranitar Sand | 6-4 | 5-5 | 8-2 | 6-4 | 6-4 | 4-6 | 9-1 | 7-3 | 2-8 | 6-4 | 6-4 | 7-3 | 6-4 | 5-5 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 1-9 | 5-5 | 9-1 | 6-4 | 6-4 | 6-4 | 9-1 | 6-4 | 2-8 | 10-0 | 4-6 | 9-1 | 6-4 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 6-4 | 7-3 | 6-4 | 2-8 | 10-0 | 4-6 | 8-2 | 7-3 | 8-2 | 8-2 | 4-6 | 8-2 | 8-2 | 6-4 |
| 14. The Martyrs | 6-4 | 4-6 | 7-3 | 4-6 | 0-10 | 3-7 | 2-8 | 2-8 | 5-5 | 0-10 | 1-9 | 1-9 | 4-6 | 5-5 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 8-2 | 8-2 | 9-1 | 2-8 | 5-5 | 3-7 | 8-2 | 3-7 | 4-6 | 8-2 | 4-6 | 1-9 | 10-0 | 3-7 |
