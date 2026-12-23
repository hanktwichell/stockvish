# Ladder results: Stockvish Dragonite v1.3, v1.3.1, v1.3.2

Made by `tools/ladder_table.py` from `ladder/games.json` (games up to 2026-12-23 05:32 UTC). Don't edit by hand.

Every row says which version played it; no row mixes two. Compare the **performance rating**: the rating at which
the opponents met would give that many wins. ± is two standard deviations: two rows differ only if the gap is clearly
larger than either. **Wins over expectation** says whether a row beat the ratings it was playing with; once the
account's rating settles it goes to zero for any version, so it can't show which version is stronger.

**Who the opponents are:** almost all other bots. Showdown pairs a registered bot with other bots and with players who
opted in to meeting them. v1.3 80%, v1.3.1 90%, v1.3.2 96% of the games were against accounts with the bot rank (`oppBot`).
So this table says how a version does against that field, not against people.

Between versions, performance ratings mislead when the opponents' averages differ: on our games a rating gap is worth
about a third of what Elo assumes. `tools/ladder_diff.py` compares two versions with opponents and teams accounted for.

## By version

| Version | Games | Record | Won | Average opponent | Performance rating | Wins over expectation |
|---|---|---|---|---|---|---|
| **v1.3** | 4,188 | 2,172-2,016 | 51.9% | 1,563 | **1,578** ±12 | +3.7 ±61.6 |
| **v1.3.1** | 1,700 | 922-778 | 54.2% | 1,661 | **1,696** ±18 | +3.1 ±39.4 |
| **v1.3.2** | 1,164 | 731-433 | 62.8% | 1,644 | **1,741** ±22 | +9.8 ±32.0 |

## By team and style

| Team | Style | Version | Games | Record | Won | Average opponent | Performance rating | Wins over expectation |
|---|---|---|---|---|---|---|---|---|
| Mega Floette Goodstuff | greedy | **v1.3** | 200 | 102-98 | 51.0% | 1,510 | **1,516** ±52 | +1.0 ±13.5 |
| Mega Floette Goodstuff | lookahead | **v1.3** | 200 | 97-103 | 48.5% | 1,561 | **1,550** ±52 | -2.0 ±13.4 |
| Mega Floette Goodstuff | minimax | **v1.3** | 200 | 104-96 | 52.0% | 1,512 | **1,526** ±52 | +1.6 ±13.4 |
| Mega Floette Goodstuff | aggressive | **v1.3** | 200 | 109-91 | 54.5% | 1,588 | **1,622** ±52 | +3.5 ±13.5 |
| Mega Floette Goodstuff | cautious | **v1.3** | 200 | 98-102 | 49.0% | 1,633 | **1,627** ±51 | -2.3 ±13.6 |
| Mega Floette Goodstuff | erratic | **v1.3** | 200 | 102-98 | 51.0% | 1,560 | **1,567** ±52 | +1.1 ±13.5 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | greedy | **v1.3** | 200 | 113-87 | 56.5% | 1,655 | **1,704** ±52 | +1.6 ±13.3 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | greedy | **v1.3.1** | 100 | 58-42 | 58.0% | 1,676 | **1,739** ±74 | +6.0 ±9.6 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | greedy | **v1.3.2** | 195 | 122-73 | 62.6% | 1,649 | **1,744** ±53 | +2.9 ±13.1 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | lookahead | **v1.3** | 200 | 103-97 | 51.5% | 1,593 | **1,603** ±53 | -1.4 ±13.3 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | minimax | **v1.3** | 200 | 100-100 | 50.0% | 1,509 | **1,508** ±51 | -3.5 ±13.5 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | aggressive | **v1.3** | 200 | 115-85 | 57.5% | 1,499 | **1,555** ±52 | +4.8 ±13.3 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | cautious | **v1.3** | 200 | 115-85 | 57.5% | 1,507 | **1,563** ±53 | -3.0 ±13.1 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | erratic | **v1.3** | 200 | 106-94 | 53.0% | 1,511 | **1,534** ±52 | +0.2 ±13.4 |
| Team S (ladder Snow) | greedy | **v1.3** | 200 | 104-96 | 52.0% | 1,625 | **1,640** ±51 | +2.4 ±13.6 |
| Team S (ladder Snow) | greedy | **v1.3.1** | 100 | 67-33 | 67.0% | 1,664 | **1,801** ±77 | +13.3 ±9.6 |
| Team S (ladder Snow) | greedy | **v1.3.2** | 194 | 121-73 | 62.4% | 1,650 | **1,743** ±53 | +2.3 ±13.1 |
| Team S (ladder Snow) | lookahead | **v1.3** | 195 | 93-102 | 47.7% | 1,631 | **1,614** ±53 | +1.1 ±13.2 |
| Team S (ladder Snow) | minimax | **v1.3** | 200 | 106-94 | 53.0% | 1,680 | **1,703** ±51 | +0.4 ±13.5 |
| Team S (ladder Snow) | minimax | **v1.3.1** | 100 | 56-44 | 56.0% | 1,659 | **1,708** ±75 | +1.5 ±9.6 |
| Team S (ladder Snow) | aggressive | **v1.3** | 200 | 106-94 | 53.0% | 1,576 | **1,599** ±52 | +3.5 ±13.5 |
| Team S (ladder Snow) | cautious | **v1.3** | 200 | 101-99 | 50.5% | 1,660 | **1,664** ±51 | +1.5 ±13.5 |
| Team S (ladder Snow) | cautious | **v1.3.1** | 100 | 63-37 | 63.0% | 1,676 | **1,781** ±75 | +10.2 ±9.7 |
| Team S (ladder Snow) | cautious | **v1.3.2** | 193 | 120-73 | 62.2% | 1,644 | **1,735** ±53 | -0.7 ±13.0 |
| Team S (ladder Snow) | erratic | **v1.3** | 200 | 104-96 | 52.0% | 1,626 | **1,640** ±51 | -1.4 ±13.5 |
| Team S (ladder Snow) | erratic | **v1.3.1** | 100 | 59-41 | 59.0% | 1,681 | **1,752** ±73 | +7.4 ±9.7 |
| Team S (ladder Snow) | erratic | **v1.3.2** | 193 | 118-75 | 61.1% | 1,642 | **1,725** ±53 | -2.6 ±13.0 |
| The Martyrs | greedy | **v1.3** | 93 | 40-53 | 43.0% | 1,542 | **1,485** ±77 | -4.8 ±9.1 |
| The Martyrs | lookahead | **v1.3** | 100 | 48-52 | 48.0% | 1,510 | **1,493** ±74 | -1.7 ±9.5 |
| The Martyrs | minimax | **v1.3** | 100 | 50-50 | 50.0% | 1,310 | **1,310** ±71 | -1.0 ±9.7 |
| The Martyrs | aggressive | **v1.3** | 100 | 57-43 | 57.0% | 1,386 | **1,437** ±72 | +3.5 ±9.6 |
| The Martyrs | cautious | **v1.3** | 100 | 49-51 | 49.0% | 1,582 | **1,573** ±75 | -0.5 ±9.5 |
| The Martyrs | erratic | **v1.3** | 100 | 50-50 | 50.0% | 1,451 | **1,448** ±74 | -0.9 ±9.5 |
| Mega Floette Goodstuff (Kingambit) | greedy | **v1.3.1** | 100 | 48-52 | 48.0% | 1,650 | **1,636** ±73 | -7.8 ±9.6 |
| Team A (run5 built-02) | greedy | **v1.3.1** | 100 | 59-41 | 59.0% | 1,665 | **1,739** ±75 | +5.4 ±9.5 |
| Team A (run5 built-02) | greedy | **v1.3.2** | 193 | 143-50 | 74.1% | 1,639 | **1,830** ±58 | +22.8 ±13.0 |
| Mega Froslass + Regieleki Aurora Veil | greedy | **v1.3.1** | 100 | 45-55 | 45.0% | 1,669 | **1,632** ±74 | -8.2 ±9.6 |
| Team B (run3 built-02) | greedy | **v1.3.1** | 100 | 46-54 | 46.0% | 1,669 | **1,641** ±73 | -7.0 ±9.5 |
| Mega Tyranitar Sand | greedy | **v1.3.1** | 100 | 55-45 | 55.0% | 1,665 | **1,706** ±74 | +1.9 ±9.5 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | greedy | **v1.3.1** | 100 | 49-51 | 49.0% | 1,663 | **1,658** ±73 | -4.3 ±9.6 |
| Team A-Volcarona (run6 built-04) | greedy | **v1.3.1** | 100 | 52-48 | 52.0% | 1,663 | **1,679** ±73 | -1.6 ±9.6 |
| Mega Raichu-Y + Mega Salamence Offense | greedy | **v1.3.1** | 100 | 48-52 | 48.0% | 1,649 | **1,635** ±74 | -7.4 ±9.5 |
| Mega Salamence + Kingambit + Arcanine-Hisui | greedy | **v1.3.1** | 100 | 50-50 | 50.0% | 1,648 | **1,650** ±74 | -5.7 ±9.5 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | greedy | **v1.3.1** | 100 | 51-49 | 51.0% | 1,659 | **1,669** ±73 | -2.7 ±9.5 |
| Mega Gardevoir + Indeedee Trick Room | greedy | **v1.3.1** | 100 | 59-41 | 59.0% | 1,662 | **1,736** ±75 | +4.7 ±9.4 |
| Mega Gardevoir + Indeedee Trick Room | greedy | **v1.3.2** | 196 | 107-89 | 54.6% | 1,642 | **1,677** ±51 | -15.0 ±13.1 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | greedy | **v1.3.1** | 100 | 57-43 | 57.0% | 1,616 | **1,669** ±72 | -2.6 ±9.5 |
