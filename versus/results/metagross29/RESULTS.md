# Salamence v1.7 against Metagross v0.5.1, closed sheets

**Salamence 1384-866 Metagross** (61.5% ± 1.9 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 83-67 (55.3%)
- With Salamence as player 1: Salamence 697-428 (62.0%)
- With Metagross as player 1: Salamence 687-438 (61.1%)
- 8.6 turns a game

> Played January 1 and 2, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is stronger than Metagross v0.5.1 with closed sheets**: 1,384 games to 866, about 81 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 58.1% to 64.7%, so it should hold for other teams too.
> - **Metagross v0.5.1 did better than v0.5**, which won 35.3% of the same pairings against the same Salamence with the same settings (`../metagross26/`): 38.5% for v0.5.1, 3.2 points more, ± 2.5.
>   With other teams it could be anything from 0.8 points worse to 9.1 better.
> - v0.5.1's one change is on turn 1 against an opponent who led the same two before: it partly expects what they did then. So it should help more the longer a match goes on, and it did:
>   in rounds 1 to 5 v0.5.1 won about as much as v0.5 (37.4% against 37.2%), in rounds 6 to 10 more (39.6% against 33.4%). Halves of a match vary by several points from chance alone, so this is a hint, no proof.
> - Both sides remember the whole match, starting with nothing. Salamence won 62.6% of rounds 1 to 5 and 60.4% of rounds 6 to 10 (-2.1 points ± 3.8).
> - **On the ladder it may help less**: here the same opponent comes back with the same team ten times.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves go by the clock.
> - In 2 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (115,676 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross29/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 145-80 (64.4%) |
| 2 | 138-87 (61.3%) |
| 3 | 140-85 (62.2%) |
| 4 | 133-92 (59.1%) |
| 5 | 148-77 (65.8%) |
| 6 | 134-91 (59.6%) |
| 7 | 125-100 (55.6%) |
| 8 | 146-79 (64.9%) |
| 9 | 139-86 (61.8%) |
| 10 | 136-89 (60.4%) |

## Trouble

- Salamence, 25,536 decisions: none
- Metagross, 25,871 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 91-59 (61%) | 63-87 (42%) | +19 |
| 2 | Team A (run5 built-02) | 91-59 (61%) | 50-100 (33%) | +27 |
| 3 | Team B (run3 built-02) | 74-76 (49%) | 46-104 (31%) | +19 |
| 4 | Team A-Volcarona (run6 built-04) | 75-75 (50%) | 48-102 (32%) | +18 |
| 5 | Mega Floette Goodstuff | 108-42 (72%) | 71-79 (47%) | +25 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 80-70 (53%) | 56-94 (37%) | +16 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 120-30 (80%) | 79-71 (53%) | +27 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 83-67 (55%) | 55-95 (37%) | +19 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 115-35 (77%) | 65-85 (43%) | +33 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 98-52 (65%) | 58-92 (39%) | +27 |
| 11 | Mega Tyranitar Sand | 92-58 (61%) | 59-91 (39%) | +22 |
| 12 | Mega Floette Goodstuff (Kingambit) | 107-43 (71%) | 66-84 (44%) | +27 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 105-45 (70%) | 74-76 (49%) | +21 |
| 14 | The Martyrs | 56-94 (37%) | 18-132 (12%) | +25 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 89-61 (59%) | 58-92 (39%) | +21 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 7-3 | 5-5 | 7-3 | 9-1 | 7-3 | 4-6 | 4-6 | 6-4 | 3-7 | 5-5 | 5-5 | 5-5 | 7-3 | 9-1 | 8-2 |
| 2. Team A (run5 built-02) | 7-3 | 7-3 | 4-6 | 5-5 | 6-4 | 7-3 | 5-5 | 7-3 | 6-4 | 8-2 | 7-3 | 7-3 | 3-7 | 8-2 | 4-6 |
| 3. Team B (run3 built-02) | 4-6 | 7-3 | 4-6 | 7-3 | 3-7 | 3-7 | 1-9 | 7-3 | 8-2 | 2-8 | 4-6 | 8-2 | 3-7 | 7-3 | 6-4 |
| 4. Team A-Volcarona (run6 built-04) | 6-4 | 6-4 | 3-7 | 4-6 | 6-4 | 6-4 | 5-5 | 4-6 | 4-6 | 5-5 | 5-5 | 4-6 | 4-6 | 9-1 | 4-6 |
| 5. Mega Floette Goodstuff | 5-5 | 8-2 | 8-2 | 6-4 | 6-4 | 10-0 | 6-4 | 7-3 | 5-5 | 8-2 | 7-3 | 7-3 | 7-3 | 10-0 | 8-2 |
| 6. Mega Froslass + Regieleki Aurora Veil | 6-4 | 7-3 | 8-2 | 7-3 | 2-8 | 6-4 | 4-6 | 4-6 | 7-3 | 7-3 | 6-4 | 4-6 | 2-8 | 6-4 | 4-6 |
| 7. Mega Gardevoir + Indeedee Trick Room | 8-2 | 10-0 | 8-2 | 8-2 | 6-4 | 8-2 | 4-6 | 10-0 | 8-2 | 10-0 | 7-3 | 8-2 | 7-3 | 10-0 | 8-2 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 8-2 | 6-4 | 6-4 | 7-3 | 3-7 | 3-7 | 4-6 | 4-6 | 8-2 | 4-6 | 6-4 | 8-2 | 5-5 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 6-4 | 8-2 | 6-4 | 9-1 | 10-0 | 5-5 | 9-1 | 7-3 | 9-1 | 8-2 | 6-4 | 7-3 | 6-4 | 10-0 | 9-1 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 5-5 | 6-4 | 9-1 | 9-1 | 4-6 | 6-4 | 2-8 | 9-1 | 6-4 | 4-6 | 9-1 | 5-5 | 6-4 | 10-0 | 8-2 |
| 11. Mega Tyranitar Sand | 6-4 | 9-1 | 7-3 | 5-5 | 8-2 | 4-6 | 7-3 | 8-2 | 5-5 | 3-7 | 4-6 | 6-4 | 4-6 | 9-1 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 7-3 | 8-2 | 7-3 | 8-2 | 4-6 | 8-2 | 7-3 | 5-5 | 5-5 | 10-0 | 7-3 | 4-6 | 8-2 | 10-0 | 9-1 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-4 | 5-5 | 7-3 | 10-0 | 6-4 | 7-3 | 5-5 | 6-4 | 4-6 | 8-2 | 9-1 | 9-1 | 8-2 | 9-1 | 6-4 |
| 14. The Martyrs | 2-8 | 3-7 | 8-2 | 1-9 | 1-9 | 6-4 | 6-4 | 5-5 | 8-2 | 2-8 | 3-7 | 1-9 | 1-9 | 8-2 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 6-4 | 6-4 | 10-0 | 8-2 | 4-6 | 7-3 | 3-7 | 7-3 | 3-7 | 8-2 | 4-6 | 5-5 | 4-6 | 9-1 | 5-5 |
