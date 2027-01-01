# Salamence v1.7 against Metagross v0.5, closed sheets

**Salamence 1456-794 Metagross** (64.7% ± 2.0 for Salamence, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Salamence 108-42 (72.0%)
- With Salamence as player 1: Salamence 715-410 (63.6%)
- With Metagross as player 1: Salamence 741-384 (65.9%)
- 8.7 turns a game

> Played January 1, 2027, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move, and at team preview 8 s for both, with Salamence's stopped at 35 searches. All without AMX. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.7 is much stronger than Metagross v0.5 with closed sheets**: 1,456 games to 794, about 105 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Salamence
>   anything from 61.4% to 69.2%, so it should hold for other teams too.
> - **Metagross v0.5 shows no clear gain on v0.4 here**, which won 32.9% of the same pairings against the same Salamence with the same settings (`../metagross23/`): 35.3% for v0.5, 2.4 points more, ± 2.6, just within chance.
>   Against Dragonite v1.17 it gained 5.8 points, ± 2.8 (`../metagross25/`). The two results don't contradict each other.
> - Both sides remember the whole match, starting with nothing. Salamence won 62.8% of rounds 1 to 5 and 66.6% of rounds 6 to 10 (+3.7 points ± 3.7).
>   Its memory may gain it a little more over time, but that is at the edge of chance.
> - **This is play without AMX**, a processor feature the ladder's machine has had since December 31, 2026. Moves go by the clock.
> - **Neither engine has here the memory its ladder bots share**, as every memory starts empty.
> - The machine restarted once, after 90 games. The match went on from the games already played, with both memories where they were.
> - In 4 games of the 2,250 Salamence's preview ran without its second, wide network (`preview` in `games.jsonl`). That is too little to matter.
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (116,696 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/metagross26/. `games.logs.jsonl.gz` has Showdown's own log of each.
## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Salamence |
|---|---|
| 1 | 133-92 (59.1%) |
| 2 | 146-79 (64.9%) |
| 3 | 135-90 (60.0%) |
| 4 | 144-81 (64.0%) |
| 5 | 149-76 (66.2%) |
| 6 | 159-66 (70.7%) |
| 7 | 144-81 (64.0%) |
| 8 | 147-78 (65.3%) |
| 9 | 154-71 (68.4%) |
| 10 | 145-80 (64.4%) |

## Trouble

- Salamence, 25,724 decisions: none
- Metagross, 26,130 decisions: none

## Each team, by who played it

| # | Team | Salamence with it | Metagross with it | Salamence's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 97-53 (65%) | 60-90 (40%) | +25 |
| 2 | Team A (run5 built-02) | 88-62 (59%) | 49-101 (33%) | +26 |
| 3 | Team B (run3 built-02) | 74-76 (49%) | 44-106 (29%) | +20 |
| 4 | Team A-Volcarona (run6 built-04) | 95-55 (63%) | 49-101 (33%) | +31 |
| 5 | Mega Floette Goodstuff | 118-32 (79%) | 55-95 (37%) | +42 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 86-64 (57%) | 43-107 (29%) | +29 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 119-31 (79%) | 60-90 (40%) | +39 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 93-57 (62%) | 48-102 (32%) | +30 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 109-41 (73%) | 70-80 (47%) | +26 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 95-55 (63%) | 60-90 (40%) | +23 |
| 11 | Mega Tyranitar Sand | 108-42 (72%) | 48-102 (32%) | +40 |
| 12 | Mega Floette Goodstuff (Kingambit) | 115-35 (77%) | 63-87 (42%) | +35 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 101-49 (67%) | 62-88 (41%) | +26 |
| 14 | The Martyrs | 57-93 (38%) | 26-124 (17%) | +21 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 101-49 (67%) | 57-93 (38%) | +29 |

## Every pairing

Salamence's wins and losses. Rows: the team Salamence played. Columns: the team Metagross played (numbers as above).

| Salamence's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 8-2 | 6-4 | 8-2 | 9-1 | 7-3 | 6-4 | 5-5 | 4-6 | 6-4 | 4-6 | 7-3 | 5-5 | 9-1 | 7-3 | 6-4 |
| 2. Team A (run5 built-02) | 7-3 | 7-3 | 4-6 | 3-7 | 8-2 | 7-3 | 4-6 | 7-3 | 6-4 | 7-3 | 4-6 | 7-3 | 6-4 | 7-3 | 4-6 |
| 3. Team B (run3 built-02) | 7-3 | 4-6 | 5-5 | 6-4 | 6-4 | 4-6 | 5-5 | 4-6 | 7-3 | 6-4 | 5-5 | 6-4 | 3-7 | 2-8 | 4-6 |
| 4. Team A-Volcarona (run6 built-04) | 5-5 | 7-3 | 6-4 | 5-5 | 9-1 | 4-6 | 4-6 | 4-6 | 6-4 | 8-2 | 10-0 | 7-3 | 6-4 | 10-0 | 4-6 |
| 5. Mega Floette Goodstuff | 7-3 | 7-3 | 8-2 | 7-3 | 9-1 | 10-0 | 7-3 | 8-2 | 7-3 | 8-2 | 7-3 | 6-4 | 10-0 | 8-2 | 9-1 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 6-4 | 8-2 | 8-2 | 3-7 | 8-2 | 7-3 | 6-4 | 7-3 | 3-7 | 2-8 | 4-6 | 4-6 | 9-1 | 8-2 |
| 7. Mega Gardevoir + Indeedee Trick Room | 7-3 | 8-2 | 10-0 | 10-0 | 7-3 | 7-3 | 10-0 | 9-1 | 4-6 | 9-1 | 9-1 | 6-4 | 7-3 | 9-1 | 7-3 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 4-6 | 9-1 | 9-1 | 7-3 | 8-2 | 7-3 | 7-3 | 5-5 | 4-6 | 3-7 | 6-4 | 5-5 | 6-4 | 9-1 | 4-6 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 9-1 | 7-3 | 6-4 | 7-3 | 6-4 | 6-4 | 8-2 | 9-1 | 8-2 | 5-5 | 7-3 | 8-2 | 6-4 | 10-0 | 7-3 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 7-3 | 5-5 | 7-3 | 7-3 | 3-7 | 9-1 | 5-5 | 9-1 | 2-8 | 6-4 | 8-2 | 6-4 | 2-8 | 10-0 | 9-1 |
| 11. Mega Tyranitar Sand | 5-5 | 8-2 | 9-1 | 8-2 | 8-2 | 9-1 | 8-2 | 9-1 | 6-4 | 3-7 | 8-2 | 8-2 | 4-6 | 9-1 | 6-4 |
| 12. Mega Floette Goodstuff (Kingambit) | 8-2 | 8-2 | 8-2 | 6-4 | 6-4 | 9-1 | 7-3 | 8-2 | 5-5 | 9-1 | 8-2 | 7-3 | 9-1 | 9-1 | 8-2 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 5-5 | 7-3 | 5-5 | 6-4 | 7-3 | 9-1 | 5-5 | 8-2 | 3-7 | 10-0 | 7-3 | 5-5 | 8-2 | 9-1 | 7-3 |
| 14. The Martyrs | 3-7 | 5-5 | 5-5 | 5-5 | 4-6 | 5-5 | 3-7 | 4-6 | 4-6 | 0-10 | 5-5 | 1-9 | 3-7 | 7-3 | 3-7 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 5-5 | 7-3 | 8-2 | 7-3 | 4-6 | 7-3 | 5-5 | 8-2 | 5-5 | 9-1 | 9-1 | 6-4 | 5-5 | 9-1 | 7-3 |
