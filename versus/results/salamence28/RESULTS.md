# Dragonite v1.14 against Salamence v1.5, closed sheets

**Dragonite 1079-1171 Salamence** (48.0% ± 1.8 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 76-74 (50.7%)
- With Dragonite as player 1: Dragonite 541-584 (48.1%)
- With Salamence as player 1: Dragonite 538-587 (47.8%)
- 9.0 turns a game

> Played December 28 and 29, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.5 is slightly stronger than Dragonite v1.14 with closed sheets**: 1,171 games to 1,079, about 14 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 44.4% to 51.9%, so with other teams it could come out level.
> - Salamence v1.5's program, with 0.3 of a network trained on our ladder games mixed into its team preview, makes all of Dragonite v1.14's choices. Only the memory of the match is Dragonite's own.
>   So neither that preview nor that memory shows a gain here.
> - **Dragonite v1.14 did better than v1.13**, which won 44.8% of the same pairings against the same Salamence (`../salamence26/`): 3.2 points more, ± 3.0, only just beyond chance.
> - **This shows v1.14 at its best, on a machine with AMX.** The ladder's machine has none and gives its preview far fewer searches. v1.14.1 replaces it for such machines.
> - **Dragonite plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 47.4% of rounds 1 to 5 and 48.5% of rounds 6 to 10 (+1.2 points ± 3.9): neither memory clearly gains more over time.
> - With open sheets the two were level, 50.2% ± 2.0 for Dragonite (`../salamence27/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (119,532 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence28/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 110-115 (48.9%) |
| 2 | 109-116 (48.4%) |
| 3 | 97-128 (43.1%) |
| 4 | 105-120 (46.7%) |
| 5 | 112-113 (49.8%) |
| 6 | 108-117 (48.0%) |
| 7 | 115-110 (51.1%) |
| 8 | 110-115 (48.9%) |
| 9 | 107-118 (47.6%) |
| 10 | 106-119 (47.1%) |

## Trouble

- Dragonite, 26,664 decisions: none
- Salamence, 26,609 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 73-77 (49%) | 89-61 (59%) | -11 |
| 2 | Team A (run5 built-02) | 61-89 (41%) | 76-74 (51%) | -10 |
| 3 | Team B (run3 built-02) | 60-90 (40%) | 59-91 (39%) | +1 |
| 4 | Team A-Volcarona (run6 built-04) | 66-84 (44%) | 85-65 (57%) | -13 |
| 5 | Mega Floette Goodstuff | 81-69 (54%) | 82-68 (55%) | -1 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 69-81 (46%) | 70-80 (47%) | -1 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 70-80 (47%) | 75-75 (50%) | -3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 69-81 (46%) | 73-77 (49%) | -3 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 89-61 (59%) | 97-53 (65%) | -5 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 85-65 (57%) | 76-74 (51%) | +6 |
| 11 | Mega Tyranitar Sand | 70-80 (47%) | 93-57 (62%) | -15 |
| 12 | Mega Floette Goodstuff (Kingambit) | 86-64 (57%) | 92-58 (61%) | -4 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 88-62 (59%) | 95-55 (63%) | -5 |
| 14 | The Martyrs | 36-114 (24%) | 39-111 (26%) | -2 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 76-74 (51%) | 70-80 (47%) | +4 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 4-6 | 6-4 | 6-4 | 2-8 | 7-3 | 5-5 | 3-7 | 4-6 | 1-9 | 5-5 | 4-6 | 4-6 | 7-3 | 8-2 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 2-8 | 4-6 | 3-7 | 7-3 | 4-6 | 4-6 | 5-5 | 6-4 | 3-7 | 2-8 | 5-5 | 3-7 | 6-4 | 3-7 |
| 3. Team B (run3 built-02) | 5-5 | 7-3 | 7-3 | 3-7 | 2-8 | 3-7 | 5-5 | 5-5 | 4-6 | 6-4 | 1-9 | 2-8 | 3-7 | 4-6 | 3-7 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 5-5 | 4-6 | 3-7 | 4-6 | 4-6 | 6-4 | 2-8 | 3-7 | 7-3 | 3-7 | 6-4 | 6-4 | 6-4 | 1-9 |
| 5. Mega Floette Goodstuff | 3-7 | 4-6 | 9-1 | 4-6 | 6-4 | 9-1 | 7-3 | 5-5 | 4-6 | 5-5 | 2-8 | 1-9 | 6-4 | 9-1 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 5-5 | 5-5 | 7-3 | 4-6 | 5-5 | 6-4 | 5-5 | 4-6 | 6-4 | 2-8 | 5-5 | 2-8 | 2-8 | 8-2 | 3-7 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 8-2 | 5-5 | 5-5 | 3-7 | 2-8 | 5-5 | 8-2 | 1-9 | 7-3 | 3-7 | 4-6 | 1-9 | 9-1 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 7-3 | 6-4 | 4-6 | 4-6 | 3-7 | 7-3 | 4-6 | 2-8 | 4-6 | 5-5 | 5-5 | 4-6 | 3-7 | 5-5 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 7-3 | 4-6 | 7-3 | 7-3 | 4-6 | 6-4 | 7-3 | 6-4 | 6-4 | 3-7 | 6-4 | 6-4 | 8-2 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 6-4 | 5-5 | 7-3 | 3-7 | 7-3 | 5-5 | 6-4 | 2-8 | 8-2 | 8-2 | 4-6 | 1-9 | 10-0 | 8-2 |
| 11. Mega Tyranitar Sand | 2-8 | 3-7 | 9-1 | 4-6 | 5-5 | 5-5 | 7-3 | 5-5 | 1-9 | 2-8 | 5-5 | 5-5 | 5-5 | 7-3 | 5-5 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 3-7 | 9-1 | 5-5 | 5-5 | 9-1 | 5-5 | 5-5 | 2-8 | 8-2 | 3-7 | 6-4 | 7-3 | 10-0 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 4-6 | 6-4 | 5-5 | 5-5 | 7-3 | 6-4 | 9-1 | 5-5 | 7-3 | 5-5 | 5-5 | 3-7 | 9-1 | 9-1 |
| 14. The Martyrs | 2-8 | 1-9 | 5-5 | 3-7 | 3-7 | 2-8 | 2-8 | 3-7 | 4-6 | 0-10 | 4-6 | 0-10 | 0-10 | 4-6 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 7-3 | 7-3 | 6-4 | 3-7 | 6-4 | 5-5 | 7-3 | 4-6 | 3-7 | 4-6 | 4-6 | 2-8 | 8-2 | 9-1 |
