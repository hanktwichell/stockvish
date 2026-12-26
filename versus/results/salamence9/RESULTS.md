# Dragonite v1.8 against Salamence v1.1, closed sheets

**Dragonite 1172-1078 Salamence** (52.1% ± 2.8 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 65-85 (43.3%)
- With Dragonite as player 1: Dragonite 593-532 (52.7%)
- With Salamence as player 1: Dragonite 579-546 (51.5%)
- 8.1 turns a game

> Played December 25, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - The two are close to level on these teams: Dragonite leads by about 15 rating points, inside the error. Drawing the 15 teams afresh, as if from a larger
>   pool, gives anything from 43.6% to 58.8%: the two do well with quite different teams.
> - **Salamence v1.1 did about as well as v1.0.** The same Dragonite won 53.1% of the same pairings against v1.0 (`../salamence5/`), 1.0 points more than here (± 2.5).
> - **All three closed-sheet runs of Dragonite v1.7 or v1.8 against Salamence together: Dragonite 3,502-3,248, 51.9% ± 2.3.** The versions play alike, as far as we can tell.
> - **Open sheets turn the result around.** With them the same two versions played 44.2% ± 2.5 for Dragonite (`../salamence7/`), 8 points less than here. There
>   Dragonite also remembers only the set, not the whole match.
> - **Only Dragonite remembers earlier games.** It won 52.6% of rounds 1 to 5 and 51.6% of rounds 6 to 10 (-1.1 points ± 3.9): no gain here. The two earlier
>   runs had +3.8 and +3.3, so those may have been partly chance.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (111,120 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence9/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 111-114 (49.3%) |
| 2 | 109-116 (48.4%) |
| 3 | 128-97 (56.9%) |
| 4 | 132-93 (58.7%) |
| 5 | 112-113 (49.8%) |
| 6 | 113-112 (50.2%) |
| 7 | 120-105 (53.3%) |
| 8 | 108-117 (48.0%) |
| 9 | 122-103 (54.2%) |
| 10 | 117-108 (52.0%) |

## Trouble

- Dragonite, 24,471 decisions: none
- Salamence, 24,681 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 76-74 (51%) | 87-63 (58%) | -7 |
| 2 | Team A (run5 built-02) | 91-59 (61%) | 70-80 (47%) | +14 |
| 3 | Team B (run3 built-02) | 76-74 (51%) | 42-108 (28%) | +23 |
| 4 | Team A-Volcarona (run6 built-04) | 98-52 (65%) | 62-88 (41%) | +24 |
| 5 | Mega Floette Goodstuff | 96-54 (64%) | 72-78 (48%) | +16 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 55-95 (37%) | 69-81 (46%) | -9 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 110-40 (73%) | 86-64 (57%) | +16 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 45-105 (30%) | 66-84 (44%) | -14 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 61-89 (41%) | 90-60 (60%) | -19 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 72-78 (48%) | 79-71 (53%) | -5 |
| 11 | Mega Tyranitar Sand | 75-75 (50%) | 79-71 (53%) | -3 |
| 12 | Mega Floette Goodstuff (Kingambit) | 92-58 (61%) | 83-67 (55%) | +6 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 104-46 (69%) | 74-76 (49%) | +20 |
| 14 | The Martyrs | 70-80 (47%) | 46-104 (31%) | +16 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 51-99 (34%) | 73-77 (49%) | -15 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 3-7 | 9-1 | 4-6 | 6-4 | 1-9 | 5-5 | 2-8 | 3-7 | 4-6 | 6-4 | 6-4 | 7-3 | 7-3 | 7-3 |
| 2. Team A (run5 built-02) | 1-9 | 8-2 | 8-2 | 8-2 | 7-3 | 6-4 | 5-5 | 7-3 | 6-4 | 8-2 | 5-5 | 5-5 | 4-6 | 8-2 | 5-5 |
| 3. Team B (run3 built-02) | 1-9 | 5-5 | 7-3 | 4-6 | 5-5 | 5-5 | 5-5 | 8-2 | 7-3 | 4-6 | 6-4 | 5-5 | 6-4 | 3-7 | 5-5 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 7-3 | 6-4 | 7-3 | 6-4 | 7-3 | 5-5 | 5-5 | 7-3 | 9-1 | 7-3 | 9-1 | 6-4 | 10-0 | 1-9 |
| 5. Mega Floette Goodstuff | 4-6 | 4-6 | 8-2 | 9-1 | 4-6 | 8-2 | 7-3 | 7-3 | 3-7 | 6-4 | 4-6 | 7-3 | 7-3 | 9-1 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 4-6 | 9-1 | 5-5 | 0-10 | 3-7 | 0-10 | 6-4 | 3-7 | 3-7 | 4-6 | 2-8 | 3-7 | 8-2 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 6-4 | 8-2 | 10-0 | 8-2 | 9-1 | 7-3 | 6-4 | 6-4 | 6-4 | 8-2 | 4-6 | 6-4 | 7-3 | 9-1 | 10-0 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 1-9 | 3-7 | 4-6 | 4-6 | 1-9 | 1-9 | 2-8 | 0-10 | 1-9 | 3-7 | 3-7 | 5-5 | 6-4 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 4-6 | 4-6 | 6-4 | 5-5 | 8-2 | 1-9 | 4-6 | 4-6 | 3-7 | 3-7 | 2-8 | 5-5 | 4-6 | 4-6 | 4-6 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 5-5 | 7-3 | 6-4 | 2-8 | 9-1 | 2-8 | 6-4 | 1-9 | 3-7 | 8-2 | 0-10 | 3-7 | 10-0 | 5-5 |
| 11. Mega Tyranitar Sand | 6-4 | 8-2 | 9-1 | 6-4 | 8-2 | 5-5 | 5-5 | 6-4 | 4-6 | 3-7 | 1-9 | 5-5 | 3-7 | 4-6 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 2-8 | 5-5 | 5-5 | 7-3 | 4-6 | 10-0 | 6-4 | 6-4 | 5-5 | 7-3 | 7-3 | 4-6 | 9-1 | 9-1 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-6 | 7-3 | 9-1 | 8-2 | 6-4 | 7-3 | 10-0 | 8-2 | 6-4 | 7-3 | 5-5 | 7-3 | 6-4 | 8-2 | 6-4 |
| 14. The Martyrs | 7-3 | 6-4 | 9-1 | 3-7 | 4-6 | 4-6 | 2-8 | 7-3 | 2-8 | 3-7 | 4-6 | 2-8 | 5-5 | 3-7 | 9-1 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 5-5 | 3-7 | 4-6 | 5-5 | 7-3 | 1-9 | 4-6 | 4-6 | 2-8 | 5-5 | 1-9 | 1-9 | 6-4 | 2-8 |
