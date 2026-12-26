# Which play style suits each team? (simulated, December 24, 2026)

17 teams played the 50 teams we meet most on the ladder, each as often as we really meet it. `run.py` played the games, `table.py` and `greedy_cautious.py` count them. The pilot was Dragonite v1.7's search at 60 ms a move, on both sides. Both sides saw the full teams, which ladder players don't.

- Blocks 1 and 2: all six styles against a greedy opponent.
- Block 3: greedy and cautious against the five other opponent styles.

```
python3 scripts/team-styles/table.py scripts/team-styles/results/block-1.tsv scripts/team-styles/results/block-2.tsv   # all six styles
python3 scripts/team-styles/greedy_cautious.py                                                                        # greedy against cautious, all files
```

Don't give `table.py` the block 3 files together with blocks 1 and 2: they hold only two of the six styles, so the averages wouldn't compare.

## Greedy against cautious

Win rates in %, with each of the six opponent styles counted equally. "±" is the 95% margin.

| Team | Greedy | Cautious | Difference | Better style |
|---|---|---|---|---|
| Mega Salamence + Kingambit + Arcanine-Hisui | 59.8 ± 4.3 | 70.7 ± 3.1 | +11.0 ± 4.5 | cautious |
| Mega Raichu-Y + Mega Salamence + Basculegion (match-built) | 57.2 ± 3.6 | 65.7 ± 4.0 | +8.4 ± 4.7 | cautious |
| Team A Fake Out (forge) | 63.9 ± 4.0 | 65.6 ± 3.7 | +1.7 ± 4.3 | too close |
| Team A (run5 built-02) | 59.9 ± 4.0 | 65.1 ± 3.6 | +5.2 ± 3.7 | cautious |
| Team S (ladder Snow) | 58.7 ± 2.9 | 63.2 ± 3.8 | +4.5 ± 4.8 | too close |
| Mega Froslass + Regieleki Aurora Veil | 57.6 ± 3.9 | 60.4 ± 4.0 | +2.8 ± 5.1 | too close |
| Team A-Volcarona (run6 built-04) | 57.3 ± 3.0 | 59.9 ± 3.3 | +2.6 ± 4.0 | too close |
| Mega Raichu-Y + Mega Salamence Offense | 59.0 ± 4.4 | 58.6 ± 4.0 | -0.4 ± 5.7 | too close |
| Mega Froslass + Mega Staraptor (MetaVGC Arena 6) | 55.6 ± 3.2 | 57.2 ± 4.4 | +1.5 ± 5.3 | too close |
| Team B (run3 built-02) | 53.6 ± 4.0 | 57.1 ± 4.4 | +3.5 ± 3.6 | too close |
| Mega Floette + Mega Garchomp-Z (Dragapult) | 54.0 ± 3.8 | 56.6 ± 3.8 | +2.6 ± 4.9 | too close |
| Mega Tyranitar Sand | 48.6 ± 3.8 | 55.5 ± 4.3 | +6.9 ± 4.5 | cautious |
| Mega Floette Goodstuff (Kingambit) | 53.5 ± 3.4 | 55.1 ± 4.3 | +1.6 ± 5.0 | too close |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 52.8 ± 4.4 | 54.3 ± 4.1 | +1.5 ± 4.8 | too close |
| Mega Gardevoir + Indeedee Trick Room | 42.7 ± 3.8 | 46.7 ± 3.0 | +4.0 ± 5.0 | too close |
| The Martyrs | 42.8 ± 3.9 | 45.9 ± 3.2 | +3.1 ± 5.3 | too close |
| Mega Gengar + Incineroar Perish Trap (Taoka) | 38.2 ± 3.4 | 40.8 ± 4.5 | +2.7 ± 4.6 | too close |

## What it says

- **Cautious is the better style in the simulator**: 57.6% against 53.8% on average, a difference of 3.7 ± 1.1 points. No team was clearly better with greedy.
- **The other four styles are worse** against a greedy opponent: lookahead 49.2, erratic 46.8, aggressive 45.0, minimax 40.2, with greedy at 51.1 and cautious at 56.3.
- **Three teams stay under 50% with either style**: Perish Trap, The Martyrs and Indeedee Trick Room.

## How far to trust it

- **Team strength carries over to the ladder reasonably well**: the correlation with Dragonite v1.5's ladder results is 0.65 over 15 teams.
- **The style result doesn't show on the ladder so far**: with the same teams, cautious did 27 ± 41 Elo worse than greedy there. The simulator's difference is worth about 26 Elo. Most ladder samples are small (about 20 games a team and style), and the opponents there are different programs and people.
