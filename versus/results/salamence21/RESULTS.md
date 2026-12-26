# Dragonite v1.9 against Salamence v1.4, closed sheets

**Dragonite 838-1412 Salamence** (37.2% ± 2.4 for Dragonite, 95%) over 2250 games, 225 pairings of 15 teams.

Games a pairing: 10 in 225 pairings.

- Same team on both sides: Dragonite 54-96 (36.0%)
- With Dragonite as player 1: Dragonite 416-709 (37.0%)
- With Salamence as player 1: Dragonite 422-703 (37.5%)
- 7.8 turns a game

> Played December 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is much stronger with closed sheets**: about 91 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 31.6% to 42.2%, so it should hold for other teams too.
> - **It did 6.7 points better (± 2.8) than v1.2**, which won 56.1% of the same pairings against the same Dragonite (`../salamence17/`), and 4.8 points better
>   against Tyranitar v1.10 (`../salamence22/`). With other teams the gain is anything from +2.0 to +13.7. In its own test, against older engines, v1.4 was level with v1.3,
>   and v1.3 at most a little ahead of v1.2. The two versions also weigh their memories differently here (`mw=0.9/8@0.8` for v1.4, `mw=0.9/4` for v1.2), so the gain is that of the version
>   with its settings.
> - **Dragonite v1.9 plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 37.8% of rounds 1 to 5 and 36.7% of rounds 6 to 10 (-1.1 points ± 3.6): neither memory clearly gains more over time.
> - With open sheets Salamence won 59.5% ± 2.1 (`../salamence19/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (107,788 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence21/. `games.logs.jsonl.gz` has Showdown's own log of each.

## Round by round

Each round is every pairing once. The memories last the whole match, one for each half of the pairings.

| Round | Dragonite |
|---|---|
| 1 | 93-132 (41.3%) |
| 2 | 89-136 (39.6%) |
| 3 | 74-151 (32.9%) |
| 4 | 83-142 (36.9%) |
| 5 | 86-139 (38.2%) |
| 6 | 84-141 (37.3%) |
| 7 | 77-148 (34.2%) |
| 8 | 82-143 (36.4%) |
| 9 | 86-139 (38.2%) |
| 10 | 84-141 (37.3%) |

## Trouble

- Dragonite, 23,912 decisions: none
- Salamence, 23,653 decisions: none

## Each team, by who played it

| # | Team | Dragonite with it | Salamence with it | Dragonite's edge |
|---|---|---|---|---|
| 1 | Team S (ladder Snow) | 58-92 (39%) | 103-47 (69%) | -30 |
| 2 | Team A (run5 built-02) | 51-99 (34%) | 77-73 (51%) | -17 |
| 3 | Team B (run3 built-02) | 32-118 (21%) | 85-65 (57%) | -35 |
| 4 | Team A-Volcarona (run6 built-04) | 68-82 (45%) | 78-72 (52%) | -7 |
| 5 | Mega Floette Goodstuff | 72-78 (48%) | 108-42 (72%) | -24 |
| 6 | Mega Froslass + Regieleki Aurora Veil | 47-103 (31%) | 89-61 (59%) | -28 |
| 7 | Mega Gardevoir + Indeedee Trick Room | 70-80 (47%) | 116-34 (77%) | -31 |
| 8 | Mega Raichu-Y + Mega Salamence Offense | 50-100 (33%) | 94-56 (63%) | -29 |
| 9 | Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 52-98 (35%) | 111-39 (74%) | -39 |
| 10 | Mega Salamence + Kingambit + Arcanine-Hisui | 64-86 (43%) | 104-46 (69%) | -27 |
| 11 | Mega Tyranitar Sand | 64-86 (43%) | 92-58 (61%) | -19 |
| 12 | Mega Floette Goodstuff (Kingambit) | 74-76 (49%) | 102-48 (68%) | -19 |
| 13 | Mega Floette + Mega Garchomp-Z (Dragapult) | 70-80 (47%) | 96-54 (64%) | -17 |
| 14 | The Martyrs | 32-118 (21%) | 57-93 (38%) | -17 |
| 15 | Mega Gengar + Incineroar Perish Trap (Taoka) | 34-116 (23%) | 100-50 (67%) | -44 |

## Every pairing

Dragonite's wins and losses. Rows: the team Dragonite played. Columns: the team Salamence played (numbers as above).

| Dragonite's team | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Team S (ladder Snow) | 3-7 | 1-9 | 6-4 | 4-6 | 5-5 | 1-9 | 2-8 | 3-7 | 1-9 | 2-8 | 5-5 | 6-4 | 7-3 | 7-3 | 5-5 |
| 2. Team A (run5 built-02) | 1-9 | 6-4 | 3-7 | 7-3 | 0-10 | 5-5 | 2-8 | 1-9 | 3-7 | 5-5 | 5-5 | 4-6 | 6-4 | 3-7 | 0-10 |
| 3. Team B (run3 built-02) | 1-9 | 4-6 | 2-8 | 4-6 | 3-7 | 2-8 | 1-9 | 1-9 | 4-6 | 2-8 | 2-8 | 2-8 | 2-8 | 2-8 | 0-10 |
| 4. Team A-Volcarona (run6 built-04) | 3-7 | 7-3 | 6-4 | 6-4 | 4-6 | 2-8 | 5-5 | 6-4 | 3-7 | 4-6 | 3-7 | 5-5 | 2-8 | 7-3 | 5-5 |
| 5. Mega Floette Goodstuff | 5-5 | 2-8 | 5-5 | 7-3 | 5-5 | 7-3 | 0-10 | 5-5 | 3-7 | 6-4 | 5-5 | 3-7 | 5-5 | 8-2 | 6-4 |
| 6. Mega Froslass + Regieleki Aurora Veil | 3-7 | 4-6 | 7-3 | 4-6 | 2-8 | 6-4 | 0-10 | 5-5 | 2-8 | 3-7 | 1-9 | 1-9 | 3-7 | 5-5 | 1-9 |
| 7. Mega Gardevoir + Indeedee Trick Room | 4-6 | 5-5 | 5-5 | 5-5 | 3-7 | 4-6 | 2-8 | 6-4 | 3-7 | 4-6 | 5-5 | 4-6 | 8-2 | 7-3 | 5-5 |
| 8. Mega Raichu-Y + Mega Salamence Offense | 2-8 | 0-10 | 6-4 | 7-3 | 3-7 | 3-7 | 2-8 | 4-6 | 2-8 | 3-7 | 4-6 | 3-7 | 2-8 | 7-3 | 2-8 |
| 9. Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 5-5 | 5-5 | 1-9 | 4-6 | 3-7 | 1-9 | 6-4 | 3-7 | 1-9 | 0-10 | 5-5 | 6-4 | 1-9 | 6-4 | 5-5 |
| 10. Mega Salamence + Kingambit + Arcanine-Hisui | 4-6 | 10-0 | 5-5 | 3-7 | 0-10 | 7-3 | 2-8 | 6-4 | 3-7 | 1-9 | 7-3 | 1-9 | 2-8 | 8-2 | 5-5 |
| 11. Mega Tyranitar Sand | 5-5 | 4-6 | 5-5 | 5-5 | 5-5 | 5-5 | 3-7 | 4-6 | 4-6 | 3-7 | 3-7 | 6-4 | 3-7 | 7-3 | 2-8 |
| 12. Mega Floette Goodstuff (Kingambit) | 5-5 | 9-1 | 5-5 | 5-5 | 4-6 | 6-4 | 6-4 | 2-8 | 3-7 | 5-5 | 3-7 | 1-9 | 7-3 | 9-1 | 4-6 |
| 13. Mega Floette + Mega Garchomp-Z (Dragapult) | 3-7 | 6-4 | 4-6 | 5-5 | 3-7 | 7-3 | 1-9 | 5-5 | 3-7 | 7-3 | 4-6 | 4-6 | 6-4 | 6-4 | 6-4 |
| 14. The Martyrs | 3-7 | 4-6 | 5-5 | 2-8 | 1-9 | 3-7 | 0-10 | 3-7 | 1-9 | 1-9 | 2-8 | 1-9 | 0-10 | 5-5 | 1-9 |
| 15. Mega Gengar + Incineroar Perish Trap (Taoka) | 0-10 | 6-4 | 0-10 | 4-6 | 1-9 | 2-8 | 2-8 | 2-8 | 3-7 | 0-10 | 4-6 | 1-9 | 0-10 | 6-4 | 3-7 |
