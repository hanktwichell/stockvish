# Salamence v1.7 against Metagross v0.4, closed sheets

**Salamence 1509-741 Metagross** (67.1% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 103-47 (68.7%)
- With Salamence as player 1: Salamence 762-363 (67.7%)
- With Metagross as player 1: Salamence 747-378 (66.4%)
- 8.6 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is much stronger than Metagross v0.4 with closed sheets**: 1,509 games to 741, about 124 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 63.6% to 70.6%, so it should hold for other teams too.
> - **It isn't clearly better than Salamence v1.6**, which won 65.1% of the same pairings against the same Metagross with the same settings (`../metagross16/`): 2.0 points more, ± 2.5, which is within chance.
> - Dragonite v1.16, which lets this same program make its moves, won 63.8% against this Metagross (`../metagross20/`).
> - Both sides remember the whole match, starting with nothing. Salamence won 65.7% of rounds 1 to 5 and 68.4% of rounds 6 to 10 (+2.8 points ± 3.6): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. Salamence's preview stops at 35 searches, a little under what the ladder's machine usually manages,
>   while Metagross's has no such limit. Moves go by the clock, and this machine is faster than the ladder's.
> - In 6 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,328 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross23/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 147-78 (65.3%) |
| 2 | 137-88 (60.9%) |
| 3 | 155-70 (68.9%) |
| 4 | 153-72 (68.0%) |
| 5 | 147-78 (65.3%) |
| 6 | 163-62 (72.4%) |
| 7 | 156-69 (69.3%) |
| 8 | 147-78 (65.3%) |
| 9 | 157-68 (69.8%) |
| 10 | 147-78 (65.3%) |

## Trouble

- Salamence, 25,584 decisions: none
- Metagross, 25,998 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 108-42 (72%) | 51-99 (34%) | +38 |
| 2 | Team A (run5 built-02) | 98-52 (65%) | 37-113 (25%) | +41 |
| 3 | Team B (run3 built-02) | 101-49 (67%) | 39-111 (26%) | +41 |
| 4 | Team A-Volcarona (run6 built-04) | 83-67 (55%) | 43-107 (29%) | +27 |
| 5 | Mega Floette Goodstuff | 113-37 (75%) | 58-92 (39%) | +37 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 86-64 (57%) | 38-112 (25%) | +32 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 118-32 (79%) | 58-92 (39%) | +40 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 90-60 (60%) | 46-104 (31%) | +29 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 102-48 (68%) | 61-89 (41%) | +27 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 99-51 (66%) | 61-89 (41%) | +25 |
| 11 | Mega Tyranitar Sand | 103-47 (69%) | 60-90 (40%) | +29 |
| 12 | Mega Floette Goodstuff (Kingambit) | 120-30 (80%) | 62-88 (41%) | +39 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 118-32 (79%) | 56-94 (37%) | +41 |
| 14 | The Martyrs | 69-81 (46%) | 27-123 (18%) | +28 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 101-49 (67%) | 44-106 (29%) | +38 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 9-1 | 6-4 | 10-0 | 7-3 | 9-1 | 8-2 | 5-5 | 5-5 | 4-6 | 8-2 | 6-4 | 6-4 | 7-3 | 9-1 | 9-1 |
| 2. Team A (run5 built-02) | 5-5 | 8-2 | 6-4 | 6-4 | 8-2 | 8-2 | 7-3 | 8-2 | 5-5 | 6-4 | 6-4 | 5-5 | 5-5 | 9-1 | 6-4 |
| 3. Team B (run3 built-02) | 7-3 | 7-3 | 7-3 | 7-3 | 6-4 | 6-4 | 6-4 | 7-3 | 8-2 | 7-3 | 6-4 | 7-3 | 5-5 | 6-4 | 9-1 |
| 4. Team A-Volcarona (run6 built-04) | 7-3 | 7-3 | 3-7 | 5-5 | 3-7 | 6-4 | 5-5 | 6-4 | 7-3 | 5-5 | 6-4 | 5-5 | 8-2 | 5-5 | 5-5 |
| 5. Mega Floette Goodstuff | 6-4 | 8-2 | 8-2 | 5-5 | 9-1 | 10-0 | 6-4 | 8-2 | 4-6 | 10-0 | 8-2 | 7-3 | 9-1 | 8-2 | 7-3 |
| 6. Mega Froslass + Regieleki Aurora Veil | 9-1 | 9-1 | 9-1 | 9-1 | 1-9 | 7-3 | 6-4 | 4-6 | 3-7 | 2-8 | 4-6 | 3-7 | 6-4 | 8-2 | 6-4 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 10-0 | 10-0 | 6-4 | 7-3 | 6-4 | 6-4 | 9-1 | 5-5 | 10-0 | 7-3 | 6-4 | 10-0 | 10-0 | 9-1 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 8-2 | 8-2 | 4-6 | 9-1 | 8-2 | 8-2 | 3-7 | 5-5 | 7-3 | 4-6 | 3-7 | 5-5 | 4-6 | 8-2 | 6-4 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 5-5 | 6-4 | 8-2 | 8-2 | 6-4 | 9-1 | 6-4 | 8-2 | 6-4 | 4-6 | 7-3 | 7-3 | 9-1 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 8-2 | 8-2 | 6-4 | 4-6 | 8-2 | 4-6 | 7-3 | 6-4 | 7-3 | 8-2 | 6-4 | 3-7 | 9-1 | 9-1 |
| 11. Mega Tyranitar Sand | 4-6 | 7-3 | 10-0 | 8-2 | 7-3 | 7-3 | 9-1 | 6-4 | 8-2 | 3-7 | 5-5 | 9-1 | 5-5 | 8-2 | 7-3 |
| 12. Mega Floette Goodstuff (Kingambit) | 9-1 | 9-1 | 8-2 | 9-1 | 8-2 | 10-0 | 7-3 | 8-2 | 6-4 | 7-3 | 6-4 | 8-2 | 7-3 | 10-0 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 6-4 | 8-2 | 5-5 | 8-2 | 8-2 | 9-1 | 7-3 | 10-0 | 7-3 | 8-2 | 9-1 | 7-3 | 7-3 | 9-1 | 10-0 |
| 14. The Martyrs | 5-5 | 4-6 | 8-2 | 4-6 | 1-9 | 4-6 | 7-3 | 7-3 | 7-3 | 0-10 | 4-6 | 3-7 | 3-7 | 7-3 | 5-5 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 3-7 | 9-1 | 9-1 | 10-0 | 5-5 | 9-1 | 5-5 | 8-2 | 4-6 | 6-4 | 8-2 | 4-6 | 8-2 | 8-2 | 5-5 |
