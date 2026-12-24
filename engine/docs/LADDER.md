# Ladder results: Stockvish Dragonite v1.3, v1.4, v1.5, v1.6, v1.7

Made by `tools/ladder_table.py` from `ladder/games.json` (games up to 2026-12-23 19:04 UTC). Don't edit by hand.

Every row says which version played it; no row mixes two. Compare the **performance rating**: the rating at which
the opponents met would give that many wins. ± is two standard deviations: two rows differ only if the gap is clearly
larger than either. **Wins over expectation** says whether a row beat the ratings it was playing with; once the
account's rating settles it goes to zero for any version, so it can't show which version is stronger.

**Who the opponents are:** almost all other bots. Showdown pairs a registered bot with other bots and with players who
opted in to meeting them. v1.3 80%, v1.4 90%, v1.5 88%, v1.6 82%, v1.7 75% of the games were against accounts with the bot rank (`oppBot`).
So this table says how a version does against that field, not against people.

Between versions, performance ratings mislead when the opponents' averages differ: on our games a rating gap is worth
about a third of what Elo assumes. `tools/ladder_diff.py` compares two versions with opponents and teams accounted for.

The style column is the run's own label. `aceN` is one account's Nth round (`ladder/versions.json`): `ace1` and `ace2` are the greedy style.

## By version

| Version | Games | Record | Won | Average opponent | Performance rating | Wins over expectation |
|---|---|---|---|---|---|---|
| **v1.3** | 4,188 | 2,172-2,016 | 51.9% | 1,563 | **1,578** ±12 | +3.7 ±61.6 |
| **v1.4** | 1,700 | 922-778 | 54.2% | 1,661 | **1,696** ±18 | +3.1 ±39.4 |
| **v1.5** | 2,177 | 1,345-832 | 61.8% | 1,655 | **1,747** ±16 | +31.1 ±44.1 |
| **v1.6** | 250 | 169-81 | 67.6% | 1,759 | **1,891** ±48 | -6.9 ±14.1 |
| **v1.7** | 4 | 1-3 | 25.0% | 1,603 | **1,400** ±410 | -1.6 ±1.8 |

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
| Mega Floette + Mega Garchomp-Z (Dragapult) | greedy | **v1.4** | 99 | 57-42 | 57.6% | 1,676 | **1,736** ±74 | +5.4 ±9.6 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | greedy | **v1.5** | 220 | 134-86 | 60.9% | 1,657 | **1,739** ±49 | +0.7 ±14.0 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | lookahead | **v1.3** | 200 | 103-97 | 51.5% | 1,593 | **1,603** ±53 | -1.4 ±13.3 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | lookahead | **v1.5** | 4 | 3-1 | 75.0% | 1,725 | **1,918** ±403 | +1.0 ±2.0 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | minimax | **v1.3** | 200 | 100-100 | 50.0% | 1,509 | **1,508** ±51 | -3.5 ±13.5 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | minimax | **v1.5** | 5 | 4-1 | 80.0% | 1,698 | **1,955** ±396 | +1.3 ±2.2 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | aggressive | **v1.3** | 200 | 115-85 | 57.5% | 1,499 | **1,555** ±52 | +4.8 ±13.3 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | aggressive | **v1.5** | 7 | 2-5 | 28.6% | 1,645 | **1,478** ±297 | -1.8 ±2.6 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | cautious | **v1.3** | 200 | 115-85 | 57.5% | 1,507 | **1,563** ±53 | -3.0 ±13.1 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | cautious | **v1.5** | 7 | 4-3 | 57.1% | 1,677 | **1,730** ±275 | +0.3 ±2.6 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | erratic | **v1.3** | 200 | 106-94 | 53.0% | 1,511 | **1,534** ±52 | +0.2 ±13.4 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | erratic | **v1.5** | 3 | 2-1 | 66.7% | 1,653 | **1,787** ±455 | +0.3 ±1.7 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | - | **v1.4** | 1 | 0-1 | 0.0% | 1,769 | - | -0.3 ±0.9 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | - | **v1.5** | 3 | 1-2 | 33.3% | 1,688 | **1,566** ±429 | -0.9 ±1.6 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | dragonite | **v1.5** | 33 | 16-17 | 48.5% | 1,697 | **1,686** ±123 | -4.9 ±5.4 |
| Team S (ladder Snow) | greedy | **v1.3** | 200 | 104-96 | 52.0% | 1,625 | **1,640** ±51 | +2.4 ±13.6 |
| Team S (ladder Snow) | greedy | **v1.4** | 101 | 68-33 | 67.3% | 1,664 | **1,803** ±77 | +13.7 ±9.6 |
| Team S (ladder Snow) | greedy | **v1.5** | 213 | 134-79 | 62.9% | 1,653 | **1,750** ±50 | +3.4 ±13.8 |
| Team S (ladder Snow) | lookahead | **v1.3** | 195 | 93-102 | 47.7% | 1,631 | **1,614** ±53 | +1.1 ±13.2 |
| Team S (ladder Snow) | lookahead | **v1.5** | 8 | 5-3 | 62.5% | 1,695 | **1,789** ±261 | +0.6 ±2.8 |
| Team S (ladder Snow) | minimax | **v1.3** | 200 | 106-94 | 53.0% | 1,680 | **1,703** ±51 | +0.4 ±13.5 |
| Team S (ladder Snow) | minimax | **v1.4** | 100 | 56-44 | 56.0% | 1,659 | **1,708** ±75 | +1.5 ±9.6 |
| Team S (ladder Snow) | minimax | **v1.5** | 8 | 5-3 | 62.5% | 1,719 | **1,814** ±266 | +0.3 ±2.7 |
| Team S (ladder Snow) | aggressive | **v1.3** | 200 | 106-94 | 53.0% | 1,576 | **1,599** ±52 | +3.5 ±13.5 |
| Team S (ladder Snow) | aggressive | **v1.5** | 4 | 1-3 | 25.0% | 1,726 | **1,530** ±406 | -1.0 ±1.9 |
| Team S (ladder Snow) | cautious | **v1.3** | 200 | 101-99 | 50.5% | 1,660 | **1,664** ±51 | +1.5 ±13.5 |
| Team S (ladder Snow) | cautious | **v1.4** | 96 | 59-37 | 61.5% | 1,675 | **1,768** ±76 | +8.0 ±9.5 |
| Team S (ladder Snow) | cautious | **v1.5** | 219 | 138-81 | 63.0% | 1,657 | **1,756** ±50 | +2.6 ±13.9 |
| Team S (ladder Snow) | erratic | **v1.3** | 200 | 104-96 | 52.0% | 1,626 | **1,640** ±51 | -1.4 ±13.5 |
| Team S (ladder Snow) | erratic | **v1.4** | 100 | 59-41 | 59.0% | 1,681 | **1,752** ±73 | +7.4 ±9.7 |
| Team S (ladder Snow) | erratic | **v1.5** | 208 | 125-83 | 60.1% | 1,648 | **1,723** ±50 | -3.9 ±13.5 |
| Team S (ladder Snow) | - | **v1.4** | 2 | 2-0 | 100.0% | 1,624 | - | +1.0 ±1.4 |
| Team S (ladder Snow) | - | **v1.5** | 5 | 3-2 | 60.0% | 1,635 | **1,707** ±320 | -0.4 ±2.1 |
| Team S (ladder Snow) | dragonite | **v1.5** | 33 | 25-8 | 75.8% | 1,675 | **1,879** ±143 | +3.6 ±5.4 |
| The Martyrs | greedy | **v1.3** | 93 | 40-53 | 43.0% | 1,542 | **1,485** ±77 | -4.8 ±9.1 |
| The Martyrs | lookahead | **v1.3** | 100 | 48-52 | 48.0% | 1,510 | **1,493** ±74 | -1.7 ±9.5 |
| The Martyrs | minimax | **v1.3** | 100 | 50-50 | 50.0% | 1,310 | **1,310** ±71 | -1.0 ±9.7 |
| The Martyrs | aggressive | **v1.3** | 100 | 57-43 | 57.0% | 1,386 | **1,437** ±72 | +3.5 ±9.6 |
| The Martyrs | cautious | **v1.3** | 100 | 49-51 | 49.0% | 1,582 | **1,573** ±75 | -0.5 ±9.5 |
| The Martyrs | erratic | **v1.3** | 100 | 50-50 | 50.0% | 1,451 | **1,448** ±74 | -0.9 ±9.5 |
| Mega Floette Goodstuff (Kingambit) | greedy | **v1.4** | 100 | 48-52 | 48.0% | 1,650 | **1,636** ±73 | -7.8 ±9.6 |
| Mega Floette Goodstuff (Kingambit) | greedy | **v1.5** | 3 | 2-1 | 66.7% | 1,558 | **1,679** ±426 | +0.1 ±1.6 |
| Mega Floette Goodstuff (Kingambit) | lookahead | **v1.5** | 7 | 5-2 | 71.4% | 1,624 | **1,784** ±292 | +0.7 ±2.5 |
| Mega Floette Goodstuff (Kingambit) | minimax | **v1.5** | 12 | 8-4 | 66.7% | 1,697 | **1,822** ±217 | +1.5 ±3.4 |
| Mega Floette Goodstuff (Kingambit) | erratic | **v1.5** | 6 | 3-3 | 50.0% | 1,634 | **1,634** ±287 | -0.6 ±2.4 |
| Mega Floette Goodstuff (Kingambit) | aggressive | **v1.5** | 5 | 3-2 | 60.0% | 1,691 | **1,766** ±326 | +0.4 ±2.2 |
| Mega Floette Goodstuff (Kingambit) | cautious | **v1.5** | 5 | 3-2 | 60.0% | 1,739 | **1,813** ±329 | +0.2 ±2.2 |
| Team A (run5 built-02) | greedy | **v1.4** | 100 | 59-41 | 59.0% | 1,665 | **1,739** ±75 | +5.4 ±9.5 |
| Team A (run5 built-02) | greedy | **v1.5** | 212 | 156-56 | 73.6% | 1,643 | **1,831** ±55 | +23.9 ±13.7 |
| Team A (run5 built-02) | - | **v1.4** | 1 | 1-0 | 100.0% | 1,647 | - | +0.6 ±1.0 |
| Team A (run5 built-02) | - | **v1.5** | 2 | 2-0 | 100.0% | 1,310 | - | +0.8 ±1.3 |
| Team A (run5 built-02) | dragonite | **v1.5** | 34 | 27-7 | 79.4% | 1,673 | **1,917** ±149 | +5.0 ±5.4 |
| Team A (run5 built-02) | ace1 | **v1.5** | 168 | 126-42 | 75.0% | 1,576 | **1,828** ±67 | +22.1 ±12.1 |
| Team A (run5 built-02) | ace1 | **v1.6** | 250 | 169-81 | 67.6% | 1,759 | **1,891** ±48 | -6.9 ±14.1 |
| Team A (run5 built-02) | ace1 | **v1.7** | 4 | 1-3 | 25.0% | 1,603 | **1,400** ±410 | -1.6 ±1.8 |
| Team A (run5 built-02) | erratic | **v1.5** | 6 | 5-1 | 83.3% | 1,719 | **2,016** ±391 | +1.9 ±2.4 |
| Team A (run5 built-02) | cautious | **v1.5** | 16 | 10-6 | 62.5% | 1,609 | **1,704** ±185 | +0.8 ±3.9 |
| Team A (run5 built-02) | aggressive | **v1.5** | 6 | 5-1 | 83.3% | 1,666 | **1,959** ±387 | +1.4 ±2.4 |
| Team A (run5 built-02) | lookahead | **v1.5** | 9 | 6-3 | 66.7% | 1,765 | **1,893** ±252 | +1.8 ±2.9 |
| Team A (run5 built-02) | minimax | **v1.5** | 2 | 2-0 | 100.0% | 1,746 | - | +1.0 ±1.3 |
| Mega Froslass + Regieleki Aurora Veil | greedy | **v1.4** | 97 | 44-53 | 45.4% | 1,668 | **1,634** ±75 | -7.5 ±9.4 |
| Mega Froslass + Regieleki Aurora Veil | greedy | **v1.5** | 2 | 0-2 | 0.0% | 1,556 | - | -1.5 ±1.2 |
| Mega Froslass + Regieleki Aurora Veil | - | **v1.4** | 1 | 0-1 | 0.0% | 1,818 | - | -0.4 ±1.0 |
| Mega Froslass + Regieleki Aurora Veil | cautious | **v1.5** | 6 | 3-3 | 50.0% | 1,604 | **1,606** ±294 | -0.5 ±2.3 |
| Mega Froslass + Regieleki Aurora Veil | aggressive | **v1.5** | 9 | 3-6 | 33.3% | 1,650 | **1,526** ±249 | -1.8 ±3.0 |
| Mega Froslass + Regieleki Aurora Veil | lookahead | **v1.5** | 7 | 5-2 | 71.4% | 1,748 | **1,919** ±299 | +1.3 ±2.6 |
| Mega Froslass + Regieleki Aurora Veil | erratic | **v1.5** | 8 | 5-3 | 62.5% | 1,678 | **1,770** ±261 | +0.9 ±2.8 |
| Mega Froslass + Regieleki Aurora Veil | minimax | **v1.5** | 10 | 3-7 | 30.0% | 1,733 | **1,571** ±250 | -2.0 ±3.0 |
| Team B (run3 built-02) | greedy | **v1.4** | 100 | 46-54 | 46.0% | 1,669 | **1,641** ±73 | -7.0 ±9.5 |
| Team B (run3 built-02) | greedy | **v1.5** | 7 | 4-3 | 57.1% | 1,711 | **1,769** ±275 | +0.1 ±2.6 |
| Team B (run3 built-02) | - | **v1.4** | 2 | 1-1 | 50.0% | 1,750 | **1,749** ±503 | +0.2 ±1.4 |
| Team B (run3 built-02) | minimax | **v1.5** | 5 | 5-0 | 100.0% | 1,693 | - | +2.3 ±2.1 |
| Team B (run3 built-02) | cautious | **v1.5** | 10 | 8-2 | 80.0% | 1,644 | **1,901** ±282 | +2.4 ±3.1 |
| Team B (run3 built-02) | erratic | **v1.5** | 14 | 10-4 | 71.4% | 1,677 | **1,845** ±210 | +1.8 ±3.6 |
| Team B (run3 built-02) | aggressive | **v1.5** | 8 | 6-2 | 75.0% | 1,676 | **1,886** ±293 | +1.4 ±2.7 |
| Team B (run3 built-02) | lookahead | **v1.5** | 2 | 2-0 | 100.0% | 1,738 | - | +1.2 ±1.3 |
| Mega Tyranitar Sand | greedy | **v1.4** | 100 | 55-45 | 55.0% | 1,665 | **1,706** ±74 | +1.9 ±9.5 |
| Mega Tyranitar Sand | greedy | **v1.5** | 17 | 8-9 | 47.1% | 1,690 | **1,668** ±178 | -1.5 ±3.9 |
| Mega Tyranitar Sand | - | **v1.4** | 1 | 1-0 | 100.0% | 1,556 | - | +0.3 ±0.9 |
| Mega Tyranitar Sand | lookahead | **v1.5** | 3 | 3-0 | 100.0% | 1,681 | - | +1.3 ±1.7 |
| Mega Tyranitar Sand | cautious | **v1.5** | 5 | 1-4 | 20.0% | 1,731 | **1,472** ±395 | -1.2 ±2.1 |
| Mega Tyranitar Sand | minimax | **v1.5** | 5 | 2-3 | 40.0% | 1,644 | **1,571** ±324 | -1.0 ±2.1 |
| Mega Tyranitar Sand | aggressive | **v1.5** | 4 | 2-2 | 50.0% | 1,663 | **1,663** ±351 | -0.6 ±1.9 |
| Mega Tyranitar Sand | erratic | **v1.5** | 2 | 2-0 | 100.0% | 1,724 | - | +1.0 ±1.4 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | greedy | **v1.4** | 94 | 47-47 | 50.0% | 1,664 | **1,667** ±75 | -3.4 ±9.3 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | greedy | **v1.5** | 6 | 4-2 | 66.7% | 1,661 | **1,784** ±303 | +0.4 ±2.3 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | - | **v1.4** | 2 | 2-0 | 100.0% | 1,652 | - | +1.1 ±1.4 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | erratic | **v1.5** | 13 | 4-9 | 30.8% | 1,664 | **1,519** ±211 | -4.3 ±3.4 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | lookahead | **v1.5** | 5 | 3-2 | 60.0% | 1,595 | **1,671** ±324 | -0.0 ±2.1 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | minimax | **v1.5** | 8 | 1-7 | 12.5% | 1,679 | **1,336** ±373 | -3.2 ±2.8 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | cautious | **v1.5** | 11 | 2-9 | 18.2% | 1,685 | **1,400** ±282 | -3.9 ±3.2 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | aggressive | **v1.5** | 6 | 2-4 | 33.3% | 1,723 | **1,602** ±302 | -0.9 ±2.4 |
| Team A-Volcarona (run6 built-04) | greedy | **v1.4** | 100 | 52-48 | 52.0% | 1,663 | **1,679** ±73 | -1.6 ±9.6 |
| Team A-Volcarona (run6 built-04) | greedy | **v1.5** | 5 | 4-1 | 80.0% | 1,702 | **1,946** ±391 | +1.2 ±2.1 |
| Team A-Volcarona (run6 built-04) | minimax | **v1.5** | 5 | 3-2 | 60.0% | 1,617 | **1,692** ±334 | -0.0 ±2.1 |
| Team A-Volcarona (run6 built-04) | aggressive | **v1.5** | 6 | 1-5 | 16.7% | 1,749 | **1,461** ±385 | -2.5 ±2.4 |
| Team A-Volcarona (run6 built-04) | lookahead | **v1.5** | 8 | 5-3 | 62.5% | 1,665 | **1,756** ±257 | +0.7 ±2.8 |
| Team A-Volcarona (run6 built-04) | cautious | **v1.5** | 7 | 4-3 | 57.1% | 1,747 | **1,801** ±275 | +0.5 ±2.5 |
| Team A-Volcarona (run6 built-04) | erratic | **v1.5** | 3 | 2-1 | 66.7% | 1,658 | **1,780** ±429 | +0.4 ±1.7 |
| Mega Raichu-Y + Mega Salamence Offense | greedy | **v1.4** | 99 | 47-52 | 47.5% | 1,651 | **1,633** ±74 | -7.7 ±9.5 |
| Mega Raichu-Y + Mega Salamence Offense | greedy | **v1.5** | 3 | 2-1 | 66.7% | 1,677 | **1,798** ±426 | +0.1 ±1.6 |
| Mega Raichu-Y + Mega Salamence Offense | - | **v1.4** | 1 | 1-0 | 100.0% | 1,521 | - | +0.3 ±0.9 |
| Mega Raichu-Y + Mega Salamence Offense | minimax | **v1.5** | 7 | 2-5 | 28.6% | 1,725 | **1,559** ±297 | -1.8 ±2.6 |
| Mega Raichu-Y + Mega Salamence Offense | aggressive | **v1.5** | 18 | 6-12 | 33.3% | 1,717 | **1,596** ±174 | -5.6 ±4.0 |
| Mega Raichu-Y + Mega Salamence Offense | erratic | **v1.5** | 6 | 3-3 | 50.0% | 1,716 | **1,715** ±289 | -0.3 ±2.4 |
| Mega Raichu-Y + Mega Salamence Offense | lookahead | **v1.5** | 3 | 3-0 | 100.0% | 1,770 | - | +1.5 ±1.6 |
| Mega Raichu-Y + Mega Salamence Offense | cautious | **v1.5** | 3 | 1-2 | 33.3% | 1,698 | **1,577** ±426 | -0.6 ±1.7 |
| Mega Salamence + Kingambit + Arcanine-Hisui | greedy | **v1.4** | 99 | 49-50 | 49.5% | 1,648 | **1,646** ±74 | -6.2 ±9.5 |
| Mega Salamence + Kingambit + Arcanine-Hisui | greedy | **v1.5** | 7 | 4-3 | 57.1% | 1,687 | **1,744** ±272 | -0.0 ±2.5 |
| Mega Salamence + Kingambit + Arcanine-Hisui | - | **v1.4** | 1 | 0-1 | 0.0% | 1,632 | - | -0.5 ±1.0 |
| Mega Salamence + Kingambit + Arcanine-Hisui | aggressive | **v1.5** | 9 | 7-2 | 77.8% | 1,655 | **1,877** ±280 | +1.6 ±2.9 |
| Mega Salamence + Kingambit + Arcanine-Hisui | lookahead | **v1.5** | 12 | 6-6 | 50.0% | 1,675 | **1,675** ±212 | -0.9 ±3.3 |
| Mega Salamence + Kingambit + Arcanine-Hisui | minimax | **v1.5** | 8 | 5-3 | 62.5% | 1,679 | **1,772** ±258 | +1.1 ±2.7 |
| Mega Salamence + Kingambit + Arcanine-Hisui | erratic | **v1.5** | 9 | 6-3 | 66.7% | 1,677 | **1,806** ±256 | +1.0 ±2.9 |
| Mega Salamence + Kingambit + Arcanine-Hisui | cautious | **v1.5** | 4 | 3-1 | 75.0% | 1,655 | **1,852** ±407 | +0.5 ±1.9 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | greedy | **v1.4** | 100 | 51-49 | 51.0% | 1,659 | **1,669** ±73 | -2.7 ±9.5 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | greedy | **v1.5** | 7 | 3-4 | 42.9% | 1,777 | **1,723** ±272 | -1.2 ±2.5 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | aggressive | **v1.5** | 5 | 3-2 | 60.0% | 1,733 | **1,804** ±319 | +0.7 ±2.2 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | erratic | **v1.5** | 8 | 4-4 | 50.0% | 1,749 | **1,750** ±254 | -0.4 ±2.7 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | cautious | **v1.5** | 9 | 6-3 | 66.7% | 1,614 | **1,749** ±261 | +0.3 ±2.8 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | lookahead | **v1.5** | 6 | 4-2 | 66.7% | 1,644 | **1,771** ±311 | +0.2 ±2.3 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | minimax | **v1.5** | 3 | 1-2 | 33.3% | 1,617 | **1,496** ±426 | -0.8 ±1.7 |
| Mega Gardevoir + Indeedee Trick Room | greedy | **v1.4** | 100 | 59-41 | 59.0% | 1,662 | **1,736** ±75 | +4.7 ±9.4 |
| Mega Gardevoir + Indeedee Trick Room | greedy | **v1.5** | 217 | 117-100 | 53.9% | 1,650 | **1,680** ±49 | -16.5 ±13.8 |
| Mega Gardevoir + Indeedee Trick Room | - | **v1.4** | 3 | 1-2 | 33.3% | 1,641 | **1,520** ±426 | -0.7 ±1.7 |
| Mega Gardevoir + Indeedee Trick Room | - | **v1.5** | 2 | 1-1 | 50.0% | 1,696 | **1,696** ±493 | -0.3 ±1.4 |
| Mega Gardevoir + Indeedee Trick Room | erratic | **v1.5** | 7 | 3-4 | 42.9% | 1,634 | **1,580** ±272 | -0.9 ±2.6 |
| Mega Gardevoir + Indeedee Trick Room | aggressive | **v1.5** | 16 | 9-7 | 56.2% | 1,668 | **1,713** ±183 | +0.0 ±3.8 |
| Mega Gardevoir + Indeedee Trick Room | lookahead | **v1.5** | 10 | 8-2 | 80.0% | 1,704 | **1,962** ±279 | +1.5 ±3.0 |
| Mega Gardevoir + Indeedee Trick Room | minimax | **v1.5** | 4 | 2-2 | 50.0% | 1,701 | **1,705** ±385 | -0.1 ±1.9 |
| Mega Gardevoir + Indeedee Trick Room | cautious | **v1.5** | 3 | 1-2 | 33.3% | 1,634 | **1,510** ±431 | -0.8 ±1.7 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | greedy | **v1.4** | 100 | 57-43 | 57.0% | 1,616 | **1,669** ±72 | -2.6 ±9.5 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | greedy | **v1.5** | 4 | 2-2 | 50.0% | 1,680 | **1,679** ±350 | -0.2 ±1.9 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | cautious | **v1.5** | 7 | 6-1 | 85.7% | 1,654 | **1,986** ±382 | +1.6 ±2.5 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | minimax | **v1.5** | 7 | 4-3 | 57.1% | 1,632 | **1,691** ±279 | -0.5 ±2.4 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | aggressive | **v1.5** | 13 | 5-8 | 38.5% | 1,648 | **1,559** ±206 | -2.7 ±3.4 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | lookahead | **v1.5** | 4 | 2-2 | 50.0% | 1,722 | **1,723** ±355 | +0.0 ±2.0 |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | erratic | **v1.5** | 3 | 1-2 | 33.3% | 1,669 | **1,539** ±437 | -0.5 ±1.7 |
| Mega Tyranitar Sand; Tyranitar spreads | greedy | **v1.5** | 7 | 3-4 | 42.9% | 1,728 | **1,675** ±280 | -1.0 ±2.5 |
| Mega Gardevoir + Indeedee Trick Room; Tyranitar spreads | greedy | **v1.5** | 9 | 6-3 | 66.7% | 1,698 | **1,828** ±253 | +0.6 ±2.8 |
| Mega Floette + Mega Garchomp-Z (Dragapult); Tyranitar spreads | greedy | **v1.5** | 8 | 4-4 | 50.0% | 1,682 | **1,682** ±253 | -1.2 ±2.6 |
| Team S (ladder Snow); Tyranitar spreads | greedy | **v1.5** | 8 | 5-3 | 62.5% | 1,715 | **1,808** ±259 | +0.1 ±2.7 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | greedy | **v1.5** | 5 | 3-2 | 60.0% | 1,678 | **1,750** ±320 | +0.1 ±2.2 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | cautious | **v1.5** | 9 | 4-5 | 44.4% | 1,759 | **1,718** ±244 | -0.3 ±2.9 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | lookahead | **v1.5** | 5 | 2-3 | 40.0% | 1,701 | **1,620** ±328 | -0.4 ±2.2 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | aggressive | **v1.5** | 13 | 10-3 | 76.9% | 1,619 | **1,836** ±232 | +2.5 ±3.5 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | minimax | **v1.5** | 6 | 4-2 | 66.7% | 1,551 | **1,674** ±304 | -0.1 ±2.2 |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | erratic | **v1.5** | 3 | 2-1 | 66.7% | 1,691 | **1,821** ±445 | +0.4 ±1.6 |
