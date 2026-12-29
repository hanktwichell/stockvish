# Dragonite v1.14 against Salamence v1.5, open sheets

**Dragonite 1016-1009 Salamence** (50.2% ± 2.0 for Dragonite, 95%) over 2025 games, 225 pairings of 15 teams.

Games a pairing: 9 in 225 pairings.

- Same team on both sides: Dragonite 74-61 (54.8%)
- With Dragonite as player 1: Dragonite 582-543 (51.7%)
- With Salamence as player 1: Dragonite 434-466 (48.2%)
- 8.6 turns a game

> Played December 28 and 29, 2026, as on the best-of-three ladder: Pokémon Showdown's simulator, open team sheets with natures. 2 s a move and 8 s at
> team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.14 and Salamence v1.5 are level with open sheets**: 1,016 games to 1,009, and 337 sets to 338. Drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 46.9% to 54.4%.
> - That is close to what they are: Salamence v1.5's program, with 0.3 of a network trained on our ladder games mixed into its team preview, makes all of Dragonite v1.14's choices. Only the memory of the set is Dragonite's own.
>   So neither that preview nor that memory shows a gain here.
> - **Dragonite v1.14 did better than v1.13**, which won 45.3% of the same pairings against the same Salamence (`../salamence25/`): 4.9 points more, ± 2.9.
> - **This shows v1.14 at its best, on a machine with AMX.** The ladder's machine has none and gives its preview far fewer searches. v1.14.1 replaces it for such machines.
> - Dragonite did 1.2 points worse (± 4.3) in second and third games than in first games, which is within chance.
> - A team's share is good to about ±8 points, a single pairing's nine games to about ±33.
> - Every replay's HP matches the simulator (104,324 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence27/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Sets of three

**Dragonite 337-338 Salamence** in sets (49.9% ± 3.2). All three games of a set are played, whatever the score.

| Game of the set | Dragonite |
|---|---|
| 1 | 344-331 (51.0%) |
| 2 | 328-347 (48.6%) |
| 3 | 344-331 (51.0%) |

## Trouble

- Dragonite, 23,091 decisions: none
- Salamence, 23,113 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 68-67 (50%) | 76-59 (56%) | -6 |
| 2 | Team A (run5 built-02) | 51-84 (38%) | 57-78 (42%) | -4 |
| 3 | Team B (run3 built-02) | 46-89 (34%) | 49-86 (36%) | -2 |
| 4 | Team A-Volcarona (run6 built-04) | 59-76 (44%) | 51-84 (38%) | +6 |
| 5 | Mega Floette Goodstuff | 84-51 (62%) | 71-64 (53%) | +10 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 54-81 (40%) | 61-74 (45%) | -5 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 86-49 (64%) | 89-46 (66%) | -2 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 58-77 (43%) | 62-73 (46%) | -3 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 82-53 (61%) | 76-59 (56%) | +4 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 71-64 (53%) | 62-73 (46%) | +7 |
| 11 | Mega Tyranitar Sand | 66-69 (49%) | 78-57 (58%) | -9 |
| 12 | Mega Floette Goodstuff (Kingambit) | 79-56 (59%) | 87-48 (64%) | -6 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 88-47 (65%) | 83-52 (61%) | +4 |
| 14 | The Martyrs | 39-96 (29%) | 38-97 (28%) | +1 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 85-50 (63%) | 69-66 (51%) | +12 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 5-4 | 6-3 | 6-3 | 1-8 | 6-3 | 3-6 | 4-5 | 4-5 | 0-9 | 5-4 | 5-4 | 5-4 | 4-5 | 8-1 | 6-3 |
| 2. Team A (run5 built-02) | 5-4 | 5-4 | 2-7 | 4-5 | 4-5 | 4-5 | 3-6 | 1-8 | 4-5 | 5-4 | 0-9 | 2-7 | 2-7 | 5-4 | 5-4 |
| 3. Team B (run3 built-02) | 1-8 | 3-6 | 4-5 | 5-4 | 4-5 | 0-9 | 2-7 | 5-4 | 7-2 | 3-6 | 2-7 | 4-5 | 2-7 | 3-6 | 1-8 |
| 4. Team A-Volcarona (run6 built-04) | 5-4 | 7-2 | 4-5 | 6-3 | 5-4 | 4-5 | 3-6 | 3-6 | 1-8 | 6-3 | 2-7 | 2-7 | 3-6 | 6-3 | 2-7 |
| 5. Mega Floette Goodstuff | 3-6 | 6-3 | 8-1 | 6-3 | 7-2 | 8-1 | 3-6 | 4-5 | 5-4 | 8-1 | 4-5 | 3-6 | 5-4 | 9-0 | 5-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-4 | 5-4 | 5-4 | 7-2 | 0-9 | 4-5 | 0-9 | 4-5 | 5-4 | 3-6 | 4-5 | 0-9 | 4-5 | 4-5 | 4-5 |
| 7. Mega Gardevoir + Indeedee Trick Room | 5-4 | 4-5 | 7-2 | 5-4 | 6-3 | 6-3 | 6-3 | 8-1 | 2-7 | 8-1 | 6-3 | 6-3 | 4-5 | 7-2 | 6-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-3 | 5-4 | 5-4 | 6-3 | 3-6 | 5-4 | 2-7 | 3-6 | 4-5 | 4-5 | 3-6 | 3-6 | 3-6 | 6-3 | 0-9 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-1 | 3-6 | 5-4 | 6-3 | 6-3 | 4-5 | 5-4 | 9-0 | 5-4 | 4-5 | 5-4 | 5-4 | 3-6 | 8-1 | 6-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 2-7 | 5-4 | 6-3 | 5-4 | 3-6 | 6-3 | 3-6 | 6-3 | 4-5 | 5-4 | 6-3 | 3-6 | 1-8 | 9-0 | 7-2 |
| 11. Mega Tyranitar Sand | 3-6 | 6-3 | 9-0 | 5-4 | 6-3 | 6-3 | 3-6 | 6-3 | 4-5 | 4-5 | 4-5 | 3-6 | 2-7 | 3-6 | 2-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-4 | 6-3 | 7-2 | 7-2 | 4-5 | 7-2 | 3-6 | 4-5 | 5-4 | 5-4 | 3-6 | 2-7 | 6-3 | 9-0 | 6-3 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 4-5 | 6-3 | 6-3 | 9-0 | 3-6 | 8-1 | 3-6 | 7-2 | 3-6 | 7-2 | 6-3 | 7-2 | 6-3 | 5-4 | 8-1 |
| 14. The Martyrs | 0-9 | 4-5 | 6-3 | 5-4 | 2-7 | 3-6 | 2-7 | 2-7 | 4-5 | 0-9 | 2-7 | 0-9 | 1-8 | 6-3 | 2-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 2-7 | 7-2 | 6-3 | 7-2 | 5-4 | 6-3 | 4-5 | 7-2 | 6-3 | 6-3 | 5-4 | 3-6 | 6-3 | 9-0 | 6-3 |
