# Dragonite v1.16 against Salamence v1.7, open sheets

**Dragonite 1018-1007 Salamence** (50.3% ± 2.1 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 69-66 (51.1%)
- With Dragonite as player 1: Dragonite 579-546 (51.5%)
- With Salamence as player 1: Dragonite 439-461 (48.8%)
- 8.6 turns a game

> Played December 31, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move for both, and 8 s or 35 searches at team preview,
> without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.16 and Salamence v1.7 are level with open sheets**: 1,018 games to 1,007, and 344 sets to 331. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 46.3% to 54.7%.
> - That is close to what they are: Salamence v1.7's program makes all of Dragonite v1.16's choices. Dragonite adds a look of its own at team preview and its own memory of the set, and neither shows a gain here.
> - The versions before them were level too: Dragonite v1.14.1 won 49.7% against Salamence v1.6 in the same pairings with the same settings (`../salamence29/`), 0.6 points less, ± 2.9.
> - Dragonite did 1.5 points worse (± 4.9) in second and third games than in first games, which is within chance.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - In 3 games of the 2,025 one side's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (104,404 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence33/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Sets of three

**Dragonite 344-331 Salamence** in sets (51.0% ± 3.3). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 346-329 (51.3%) |
| 2 | 326-349 (48.3%) |
| 3 | 346-329 (51.3%) |

## Trouble

- Dragonite, 23,182 decisions: none
- Salamence, 23,152 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 70-65 (52%) | 75-60 (56%) | -4 |
| 2 | Team A (run5 built-02) | 52-83 (39%) | 59-76 (44%) | -5 |
| 3 | Team B (run3 built-02) | 55-80 (41%) | 51-84 (38%) | +3 |
| 4 | Team A-Volcarona (run6 built-04) | 51-84 (38%) | 63-72 (47%) | -9 |
| 5 | Mega Floette Goodstuff | 81-54 (60%) | 75-60 (56%) | +4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 56-79 (41%) | 61-74 (45%) | -4 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 75-60 (56%) | 75-60 (56%) | +0 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 53-82 (39%) | 66-69 (49%) | -10 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 88-47 (65%) | 77-58 (57%) | +8 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 71-64 (53%) | 69-66 (51%) | +1 |
| 11 | Mega Tyranitar Sand | 82-53 (61%) | 69-66 (51%) | +10 |
| 12 | Mega Floette Goodstuff (Kingambit) | 75-60 (56%) | 89-46 (66%) | -10 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 99-36 (73%) | 75-60 (56%) | +18 |
| 14 | The Martyrs | 37-98 (27%) | 36-99 (27%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 73-62 (54%) | 67-68 (50%) | +4 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-6 | 6-3 | 7-2 | 5-4 | 5-4 | 4-5 | 5-4 | 5-4 | 3-6 | 3-6 | 5-4 | 3-6 | 5-4 | 6-3 | 5-4 |
| 2. Team A (run5 built-02) | 6-3 | 3-6 | 2-7 | 2-7 | 6-3 | 3-6 | 5-4 | 4-5 | 2-7 | 3-6 | 5-4 | 0-9 | 2-7 | 6-3 | 3-6 |
| 3. Team B (run3 built-02) | 2-7 | 7-2 | 7-2 | 3-6 | 3-6 | 2-7 | 3-6 | 2-7 | 6-3 | 5-4 | 3-6 | 1-8 | 4-5 | 4-5 | 3-6 |
| 4. Team A-Volcarona (run6 built-04) | 3-6 | 3-6 | 5-4 | 5-4 | 2-7 | 3-6 | 2-7 | 6-3 | 3-6 | 4-5 | 2-7 | 3-6 | 3-6 | 4-5 | 3-6 |
| 5. Mega Floette Goodstuff | 4-5 | 4-5 | 6-3 | 4-5 | 5-4 | 9-0 | 8-1 | 6-3 | 2-7 | 6-3 | 3-6 | 4-5 | 7-2 | 8-1 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-6 | 5-4 | 8-1 | 6-3 | 1-8 | 7-2 | 3-6 | 1-8 | 5-4 | 3-6 | 1-8 | 2-7 | 3-6 | 5-4 | 3-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 3-6 | 4-5 | 5-4 | 6-3 | 4-5 | 5-4 | 5-4 | 6-3 | 3-6 | 8-1 | 5-4 | 4-5 | 6-3 | 6-3 | 5-4 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 3-6 | 5-4 | 5-4 | 7-2 | 5-4 | 5-4 | 1-8 | 2-7 | 2-7 | 1-8 | 2-7 | 3-6 | 4-5 | 7-2 | 1-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-1 | 7-2 | 3-6 | 6-3 | 4-5 | 6-3 | 7-2 | 6-3 | 2-7 | 6-3 | 7-2 | 6-3 | 5-4 | 7-2 | 8-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-3 | 5-4 | 6-3 | 4-5 | 2-7 | 6-3 | 3-6 | 4-5 | 5-4 | 5-4 | 4-5 | 4-5 | 3-6 | 9-0 | 5-4 |
| 11. Mega Tyranitar Sand | 5-4 | 6-3 | 6-3 | 5-4 | 6-3 | 5-4 | 4-5 | 4-5 | 7-2 | 3-6 | 7-2 | 4-5 | 5-4 | 9-0 | 6-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-5 | 5-4 | 6-3 | 5-4 | 6-3 | 5-4 | 3-6 | 4-5 | 3-6 | 8-1 | 2-7 | 4-5 | 4-5 | 9-0 | 7-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-4 | 7-2 | 8-1 | 4-5 | 5-4 | 9-0 | 3-6 | 9-0 | 5-4 | 8-1 | 8-1 | 6-3 | 5-4 | 9-0 | 8-1 |
| 14. The Martyrs | 1-8 | 3-6 | 5-4 | 4-5 | 2-7 | 1-8 | 2-7 | 4-5 | 4-5 | 0-9 | 5-4 | 0-9 | 1-8 | 4-5 | 1-8 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 4-5 | 6-3 | 5-4 | 6-3 | 4-5 | 4-5 | 6-3 | 6-3 | 6-3 | 3-6 | 7-2 | 2-7 | 3-6 | 6-3 | 5-4 |
