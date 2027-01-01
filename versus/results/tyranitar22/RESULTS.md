# Dragonite v1.13 against Tyranitar v1.12, closed sheets

**Dragonite 1176-1074 Tyranitar** (52.3% ± 2.0 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 76-74 (50.7%)
- With Dragonite as player 1: Dragonite 582-543 (51.7%)
- With Tyranitar as player 1: Dragonite 594-531 (52.8%)
- 9.3 turns a game

> Played December 28, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.13 came out slightly ahead of Tyranitar v1.12 with closed sheets**: about 16 rating points, just beyond chance on these 15 teams. Drawing the teams afresh, as if from a larger pool,
>   gives Dragonite anything from 49.2% to 55.2%, so with other teams they could be level.
> - **Dragonite v1.13 did clearly better than v1.12**, which won 43.3% of the same pairings against the same Tyranitar (`../tyranitar19/`): 8.9 points more, ± 2.9. v1.13 plays every battle with
>   Salamence v1.4's moves, and only team preview and memory are Dragonite's own.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - Both sides remember the whole match. Dragonite won 51.5% of rounds 1 to 5 and 53.1% of rounds 6 to 10 (+1.6 points ± 4.2): neither memory clearly gains more over time.
> - With open sheets they were level: Dragonite won 50.4% ± 2.3 (`../tyranitar21/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (122,200 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar22/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 119-106 (52.9%) |
| 2 | 116-109 (51.6%) |
| 3 | 110-115 (48.9%) |
| 4 | 124-101 (55.1%) |
| 5 | 110-115 (48.9%) |
| 6 | 109-116 (48.4%) |
| 7 | 119-106 (52.9%) |
| 8 | 118-107 (52.4%) |
| 9 | 124-101 (55.1%) |
| 10 | 127-98 (56.4%) |

## Trouble

- Dragonite, 27,306 decisions: none
- Tyranitar, 27,214 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 96-54 (64%) | 88-62 (59%) | +5 |
| 2 | Team A (run5 built-02) | 71-79 (47%) | 62-88 (41%) | +6 |
| 3 | Team B (run3 built-02) | 64-86 (43%) | 53-97 (35%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 74-76 (49%) | 76-74 (51%) | -1 |
| 5 | Mega Floette Goodstuff | 81-69 (54%) | 68-82 (45%) | +9 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 66-84 (44%) | 74-76 (49%) | -5 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 94-56 (63%) | 89-61 (59%) | +3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 70-80 (47%) | 71-79 (47%) | -1 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 90-60 (60%) | 76-74 (51%) | +9 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 76-74 (51%) | 72-78 (48%) | +3 |
| 11 | Mega Tyranitar Sand | 83-67 (55%) | 80-70 (53%) | +2 |
| 12 | Mega Floette Goodstuff (Kingambit) | 97-53 (65%) | 82-68 (55%) | +10 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 91-59 (61%) | 76-74 (51%) | +10 |
| 14 | The Martyrs | 48-102 (32%) | 39-111 (26%) | +6 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 75-75 (50%) | 68-82 (45%) | +5 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 9-1 | 7-3 | 8-2 | 5-5 | 6-4 | 4-6 | 7-3 | 7-3 | 4-6 | 6-4 | 5-5 | 8-2 | 7-3 | 6-4 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 6-4 | 8-2 | 4-6 | 5-5 | 4-6 | 4-6 | 2-8 | 3-7 | 5-5 | 3-7 | 6-4 | 6-4 | 8-2 | 3-7 |
| 3. Team B (run3 built-02) | 2-8 | 6-4 | 3-7 | 8-2 | 5-5 | 2-8 | 1-9 | 3-7 | 8-2 | 4-6 | 3-7 | 3-7 | 5-5 | 4-6 | 7-3 |
| 4. Team A-Volcarona (run6 built-04) | 0-10 | 5-5 | 4-6 | 4-6 | 7-3 | 4-6 | 4-6 | 6-4 | 6-4 | 7-3 | 8-2 | 2-8 | 6-4 | 9-1 | 2-8 |
| 5. Mega Floette Goodstuff | 4-6 | 7-3 | 5-5 | 5-5 | 6-4 | 7-3 | 5-5 | 3-7 | 2-8 | 6-4 | 3-7 | 6-4 | 8-2 | 10-0 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 5-5 | 8-2 | 4-6 | 6-4 | 3-7 | 7-3 | 5-5 | 5-5 | 1-9 | 4-6 | 1-9 | 3-7 | 8-2 | 1-9 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-5 | 7-3 | 7-3 | 6-4 | 6-4 | 4-6 | 3-7 | 8-2 | 6-4 | 10-0 | 5-5 | 4-6 | 6-4 | 9-1 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 6-4 | 6-4 | 4-6 | 6-4 | 7-3 | 3-7 | 5-5 | 3-7 | 6-4 | 2-8 | 5-5 | 1-9 | 6-4 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 7-3 | 6-4 | 5-5 | 10-0 | 4-6 | 6-4 | 7-3 | 4-6 | 4-6 | 4-6 | 8-2 | 6-4 | 8-2 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 3-7 | 5-5 | 3-7 | 4-6 | 7-3 | 2-8 | 7-3 | 3-7 | 6-4 | 9-1 | 2-8 | 2-8 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 5-5 | 6-4 | 8-2 | 6-4 | 6-4 | 5-5 | 4-6 | 5-5 | 7-3 | 4-6 | 5-5 | 6-4 | 6-4 | 4-6 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 6-4 | 6-4 | 8-2 | 5-5 | 5-5 | 5-5 | 8-2 | 6-4 | 7-3 | 9-1 | 3-7 | 5-5 | 9-1 | 9-1 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 1-9 | 4-6 | 7-3 | 4-6 | 6-4 | 9-1 | 5-5 | 8-2 | 6-4 | 7-3 | 7-3 | 4-6 | 7-3 | 9-1 | 7-3 |
| 14. The Martyrs | 2-8 | 8-2 | 9-1 | 5-5 | 1-9 | 6-4 | 1-9 | 2-8 | 4-6 | 0-10 | 3-7 | 1-9 | 1-9 | 2-8 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 5-5 | 5-5 | 6-4 | 3-7 | 5-5 | 1-9 | 5-5 | 6-4 | 3-7 | 6-4 | 7-3 | 1-9 | 9-1 | 8-2 |
