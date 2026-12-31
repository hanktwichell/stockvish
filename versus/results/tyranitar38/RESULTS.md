# Dragonite v1.16 against Tyranitar v1.14, closed sheets

**Dragonite 1152-1098 Tyranitar** (51.2% ± 2.1 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 70-80 (46.7%)
- With Dragonite as player 1: Dragonite 582-543 (51.7%)
- With Tyranitar as player 1: Dragonite 570-555 (50.7%)
- 9.5 turns a game

> Played December 31, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move for both. At team preview Tyranitar has 8 s, and Dragonite 8 s or 35 searches, without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Dragonite v1.16 and Tyranitar v1.14 are close to level with closed sheets**: 1,152 games to 1,098. The small lead is within chance: drawing the 15 teams afresh, as if from a larger pool,
>   gives Dragonite anything from 46.1% to 55.1%.
> - **It did clearly better than Dragonite v1.15**, which won 44.4% of the same pairings against the same Tyranitar with the same settings (`../tyranitar37/`): 6.8 points more, ± 3.0.
>   With other teams the gain could be anything from 0.9 to 12.5 points. Against Metagross v0.4 it was 11.2 points (`../metagross20/`).
> - The reason is most likely who chooses the moves. v1.15 chose its own, aimed at what ladder players really reply; v1.16 leaves every choice to Salamence v1.7's program.
>   Salamence v1.6 did about the same against this Tyranitar: 52.0% (`../tyranitar35/`).
> - Both sides remember the whole match, starting with nothing. Dragonite won 51.4% of rounds 1 to 5 and 51.0% of rounds 6 to 10 (-0.4 points ± 3.8): neither memory clearly gains more over time.
> - **This is play without AMX**, a processor feature the ladder's machine lacks. AMX is turned off, and Dragonite stops a preview at 35 searches, a little under what the ladder's machine usually manages.
>   Moves still go by the clock, and this machine is faster than the ladder's.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty, and Dragonite's memory has our matches' settings (`mw=0.9/4`), not the ladder's. It plays without its book of openings.
> - The machine restarted once, after about 1,570 games. No game was lost, and both memories went on where they were (`met` in `games.jsonl`).
> - In one game of the 2,250 Dragonite's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (124,460 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/tyranitar38/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 117-108 (52.0%) |
| 2 | 114-111 (50.7%) |
| 3 | 109-116 (48.4%) |
| 4 | 126-99 (56.0%) |
| 5 | 112-113 (49.8%) |
| 6 | 105-120 (46.7%) |
| 7 | 116-109 (51.6%) |
| 8 | 117-108 (52.0%) |
| 9 | 128-97 (56.9%) |
| 10 | 108-117 (48.0%) |

## Trouble

- Dragonite, 27,784 decisions: none
- Tyranitar, 27,744 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Tyranitar with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 84-66 (56%) | 66-84 (44%) | +12 |
| 2 | Team A (run5 built-02) | 76-74 (51%) | 82-68 (55%) | -4 |
| 3 | Team B (run3 built-02) | 69-81 (46%) | 58-92 (39%) | +7 |
| 4 | Team A-Volcarona (run6 built-04) | 66-84 (44%) | 63-87 (42%) | +2 |
| 5 | Mega Floette Goodstuff | 80-70 (53%) | 86-64 (57%) | -4 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 63-87 (42%) | 87-63 (58%) | -16 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 82-68 (55%) | 86-64 (57%) | -3 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 71-79 (47%) | 64-86 (43%) | +5 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 87-63 (58%) | 84-66 (56%) | +2 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 79-71 (53%) | 73-77 (49%) | +4 |
| 11 | Mega Tyranitar Sand | 96-54 (64%) | 71-79 (47%) | +17 |
| 12 | Mega Floette Goodstuff (Kingambit) | 81-69 (54%) | 79-71 (53%) | +1 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 91-59 (61%) | 81-69 (54%) | +7 |
| 14 | The Martyrs | 41-109 (27%) | 45-105 (30%) | -3 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 86-64 (57%) | 73-77 (49%) | +9 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Tyranitar played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 6-4 | 4-6 | 6-4 | 7-3 | 6-4 | 2-8 | 6-4 | 4-6 | 3-7 | 6-4 | 8-2 | 5-5 | 7-3 | 7-3 | 7-3 |
| 2. Team A (run5 built-02) | 5-5 | 3-7 | 5-5 | 4-6 | 4-6 | 4-6 | 4-6 | 7-3 | 5-5 | 7-3 | 7-3 | 4-6 | 9-1 | 5-5 | 3-7 |
| 3. Team B (run3 built-02) | 6-4 | 3-7 | 8-2 | 8-2 | 3-7 | 1-9 | 6-4 | 8-2 | 6-4 | 6-4 | 5-5 | 1-9 | 2-8 | 2-8 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 3-7 | 4-6 | 6-4 | 2-8 | 1-9 | 5-5 | 3-7 | 5-5 | 6-4 | 3-7 | 5-5 | 7-3 | 7-3 | 4-6 |
| 5. Mega Floette Goodstuff | 3-7 | 4-6 | 7-3 | 6-4 | 3-7 | 4-6 | 4-6 | 5-5 | 4-6 | 7-3 | 5-5 | 8-2 | 6-4 | 10-0 | 4-6 |
| 6. Mega Froslass + Regieleki Aurora Veil | 10-0 | 8-2 | 9-1 | 3-7 | 2-8 | 2-8 | 2-8 | 3-7 | 5-5 | 4-6 | 7-3 | 3-7 | 1-9 | 4-6 | 0-10 |
| 7. Mega Gardevoir + Indeedee Trick Room | 2-8 | 7-3 | 5-5 | 8-2 | 8-2 | 5-5 | 3-7 | 7-3 | 2-8 | 7-3 | 5-5 | 5-5 | 7-3 | 7-3 | 4-6 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 6-4 | 5-5 | 6-4 | 8-2 | 2-8 | 6-4 | 4-6 | 6-4 | 2-8 | 5-5 | 5-5 | 6-4 | 3-7 | 4-6 | 3-7 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 8-2 | 4-6 | 5-5 | 7-3 | 5-5 | 4-6 | 6-4 | 5-5 | 4-6 | 2-8 | 8-2 | 8-2 | 5-5 | 8-2 | 8-2 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 6-4 | 5-5 | 5-5 | 4-6 | 3-7 | 5-5 | 4-6 | 5-5 | 7-3 | 4-6 | 6-4 | 4-6 | 5-5 | 9-1 | 7-3 |
| 11. Mega Tyranitar Sand | 9-1 | 4-6 | 10-0 | 3-7 | 8-2 | 7-3 | 6-4 | 7-3 | 7-3 | 3-7 | 4-6 | 6-4 | 4-6 | 9-1 | 9-1 |
| 12. Mega Floette Goodstuff (Kingambit) | 4-6 | 4-6 | 7-3 | 7-3 | 4-6 | 4-6 | 5-5 | 7-3 | 4-6 | 8-2 | 2-8 | 4-6 | 5-5 | 10-0 | 6-4 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 5-5 | 5-5 | 5-5 | 7-3 | 6-4 | 4-6 | 7-3 | 5-5 | 7-3 | 5-5 | 7-3 | 7-3 | 10-0 | 8-2 |
| 14. The Martyrs | 6-4 | 2-8 | 3-7 | 5-5 | 2-8 | 4-6 | 1-9 | 3-7 | 3-7 | 1-9 | 3-7 | 0-10 | 0-10 | 4-6 | 4-6 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 7-3 | 7-3 | 6-4 | 5-5 | 8-2 | 4-6 | 9-1 | 4-6 | 4-6 | 6-4 | 5-5 | 1-9 | 9-1 | 6-4 |
