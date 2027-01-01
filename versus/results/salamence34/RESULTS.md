# Dragonite v1.17 against Salamence v1.7, closed sheets

**Dragonite 1018-1232 Salamence** (45.2% ± 1.8 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 73-77 (48.7%)
- With Dragonite as player 1: Dragonite 509-616 (45.2%)
- With Salamence as player 1: Dragonite 509-616 (45.2%)
- 8.9 turns a game

> Played December 31, 2026 and January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both, and 8 s or 35 searches at team preview, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is stronger than Dragonite v1.17 with closed sheets**: 1,232 games to 1,018, about 33 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 42.6% to 48.7%, so it should hold for other teams too.
> - **Dragonite v1.17 shows no gain on v1.16 here**, which won 47.4% of the same pairings against the same Salamence with the same settings (`../salamence32/`): 2.1 points less, ± 2.7, which is within chance.
>   v1.17 is v1.16 with its own network's view of the matchup counting for twice as much at team preview. In Dragonite's own test that won 51.5% against v1.16.
> - Salamence v1.7's program makes all of Dragonite's choices in both versions. Dragonite adds its own look at team preview and its own memory of the opponent, and against Salamence itself those don't help.
> - Both sides remember the whole match, starting with nothing. Dragonite won 46.2% of rounds 1 to 5 and 44.3% of rounds 6 to 10 (-2.0 points ± 3.7): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine had to do without until December 31, 2026. AMX is turned off, and both stop a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, so this isn't what they do on the ladder.
> - In 3 games of the 2,250 a preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (119,064 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence34/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 112-113 (49.8%) |
| 2 | 106-119 (47.1%) |
| 3 | 101-124 (44.9%) |
| 4 | 102-123 (45.3%) |
| 5 | 99-126 (44.0%) |
| 6 | 100-125 (44.4%) |
| 7 | 95-130 (42.2%) |
| 8 | 107-118 (47.6%) |
| 9 | 102-123 (45.3%) |
| 10 | 94-131 (41.8%) |

## Trouble

- Dragonite, 26,503 decisions: none
- Salamence, 26,319 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 78-72 (52%) | 87-63 (58%) | -6 |
| 2 | Team A (run5 built-02) | 78-72 (52%) | 79-71 (53%) | -1 |
| 3 | Team B (run3 built-02) | 54-96 (36%) | 81-69 (54%) | -18 |
| 4 | Team A-Volcarona (run6 built-04) | 66-84 (44%) | 75-75 (50%) | -6 |
| 5 | Mega Floette Goodstuff | 78-72 (52%) | 84-66 (56%) | -4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 62-88 (41%) | 79-71 (53%) | -11 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 69-81 (46%) | 88-62 (59%) | -13 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 57-93 (38%) | 78-72 (52%) | -14 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 75-75 (50%) | 94-56 (63%) | -13 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 68-82 (45%) | 91-59 (61%) | -15 |
| 11 | Mega Tyranitar Sand | 70-80 (47%) | 88-62 (59%) | -12 |
| 12 | Mega Floette Goodstuff (Kingambit) | 74-76 (49%) | 93-57 (62%) | -13 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 87-63 (58%) | 89-61 (59%) | -1 |
| 14 | The Martyrs | 35-115 (23%) | 45-105 (30%) | -7 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 67-83 (45%) | 81-69 (54%) | -9 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 8-2 | 6-4 | 3-7 | 8-2 | 1-9 | 2-8 | 5-5 | 3-7 | 4-6 | 6-4 | 5-5 | 7-3 | 7-3 | 7-3 |
| 2. Team A (run5 built-02) | 4-6 | 4-6 | 3-7 | 5-5 | 6-4 | 6-4 | 3-7 | 8-2 | 4-6 | 5-5 | 6-4 | 5-5 | 7-3 | 8-2 | 4-6 |
| 3. Team B (run3 built-02) | 5-5 | 3-7 | 4-6 | 5-5 | 4-6 | 1-9 | 4-6 | 3-7 | 5-5 | 5-5 | 4-6 | 3-7 | 4-6 | 2-8 | 2-8 |
| 4. Team A-Volcarona (run6 built-04) | 4-6 | 3-7 | 3-7 | 4-6 | 5-5 | 5-5 | 4-6 | 3-7 | 3-7 | 2-8 | 6-4 | 3-7 | 8-2 | 7-3 | 6-4 |
| 5. Mega Floette Goodstuff | 2-8 | 4-6 | 6-4 | 5-5 | 6-4 | 7-3 | 5-5 | 7-3 | 4-6 | 7-3 | 2-8 | 6-4 | 6-4 | 8-2 | 3-7 |
| 6. Mega Froslass + Regieleki Aurora Veil | 7-3 | 5-5 | 7-3 | 7-3 | 1-9 | 4-6 | 4-6 | 5-5 | 6-4 | 2-8 | 2-8 | 2-8 | 1-9 | 7-3 | 2-8 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 7-3 | 5-5 | 6-4 | 2-8 | 5-5 | 4-6 | 3-7 | 2-8 | 7-3 | 2-8 | 3-7 | 5-5 | 9-1 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 3-7 | 5-5 | 5-5 | 4-6 | 3-7 | 8-2 | 3-7 | 1-9 | 3-7 | 2-8 | 2-8 | 4-6 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 7-3 | 6-4 | 4-6 | 7-3 | 6-4 | 4-6 | 5-5 | 3-7 | 3-7 | 5-5 | 4-6 | 6-4 | 4-6 | 6-4 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 2-8 | 4-6 | 3-7 | 2-8 | 7-3 | 5-5 | 7-3 | 5-5 | 3-7 | 5-5 | 5-5 | 0-10 | 9-1 | 7-3 |
| 11. Mega Tyranitar Sand | 5-5 | 3-7 | 5-5 | 5-5 | 7-3 | 6-4 | 4-6 | 4-6 | 4-6 | 4-6 | 4-6 | 6-4 | 5-5 | 5-5 | 3-7 |
| 12. Mega Floette Goodstuff (Kingambit) | 3-7 | 6-4 | 5-5 | 7-3 | 5-5 | 5-5 | 5-5 | 3-7 | 1-9 | 6-4 | 4-6 | 5-5 | 3-7 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 7-3 | 5-5 | 4-6 | 4-6 | 7-3 | 4-6 | 6-4 | 5-5 | 8-2 | 6-4 | 4-6 | 6-4 | 9-1 | 9-1 |
| 14. The Martyrs | 2-8 | 2-8 | 3-7 | 2-8 | 0-10 | 4-6 | 6-4 | 2-8 | 2-8 | 0-10 | 3-7 | 0-10 | 2-8 | 6-4 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 1-9 | 6-4 | 6-4 | 7-3 | 5-5 | 5-5 | 4-6 | 5-5 | 6-4 | 0-10 | 5-5 | 2-8 | 1-9 | 8-2 | 6-4 |
