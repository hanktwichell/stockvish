# Cross-check with the Engine simulator

Engine: `results/engine/rr_search20_matrix.tsv` (search player on both sides, closed sheets). This simulator: the main tournament (`results/tournament-pool.json`), the same 17 gauntlet lists.

| Team | Engine | ± | This simulator |
|---|---|---|---|
| **tyranitar-sand** (earlier build (Staraptor / Dragapult), replaced Dec 20) | 75.3 | 2.3 | — |
| **floette-goodstuff** | 73.5 | 2.4 | 64.4 |
| engine-S | 70.3 | 2.5 | — |
| **raichu-salamence-offense** | 54.1 | 2.7 | 63.2 |
| **froslass-eleki-veil** | 50.6 | 2.7 | 60.3 |
| **sun-psyterrain-tailwind** | 47.9 | 2.7 | 62.5 |
| **gardevoir-trickroom** | 47.1 | 2.7 | 53.8 |
| **salamence-kingambit-arcanine** | 43.8 | 2.7 | 59 |

Agreement per team and list (102 cells): Pearson 0.32, mean absolute difference 20.3 points.

**Which matches real results?** Each list's strength (100 − our teams' average win rate against it) against its real tournament win rate (15 lists): Engine Pearson 0.51 / Spearman 0.57; this simulator -0.03 / 0.29.

| List | Real win rate | Engine strength | This simulator strength |
|---|---|---|---|
| g01-zard-whimsicott | 47.88 | 35.2 | 39.2 |
| g02-froslass-eleki-chomp | 46.77 | 36 | 50.3 |
| g03-froslass-eleki-sneasler | 47.81 | 30.3 | 37.7 |
| g04-raichu-salamence | 48.35 | 56.7 | 41.8 |
| g05-camerupt-tr | 52.45 | 37.5 | 34.8 |
| g06-salamence-arcanine | 75.36 | 61 | 43.7 |
| g07-floette-chomp-mega | 68.33 | 65.3 | 45.2 |
| g08-floette-basculegion | 67 | 59.2 | 40.7 |
| g09-whimsi-floette-zard | 65 | 35.3 | 41.5 |
| g10-heatran-mega-tr | 63.64 | 67.7 | 41 |
| g11-salamence-basculegion | 63.38 | 44.7 | 40.7 |
| g12-latios-ape-veil | 63.27 | 51.7 | 39.2 |
| g13-sun-rain-swampert | 63.2 | 36.3 | 28.5 |
| g14-zard-metagross-indeedee | 61.29 | 26.5 | 32 |
| g15-raichu-regirock | 60.94 | 61.7 | 31.8 |
| g16-gardevoir-gengar-tr | — | 38.3 | 37.5 |
| g17-rain-golisopod | — | 36.7 | 45.3 |
