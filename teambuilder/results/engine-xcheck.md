# Cross-check with the Engine simulator

Engine: `results/engine/rr_search20_matrix.tsv` (search player on both sides, closed sheets). This simulator: the main tournament (`results/tournament-pool.json`), the same 17 gauntlet lists.

| Team | Engine | ± | This simulator |
|---|---|---|---|
| **tyranitar-sand** (earlier build (Staraptor / Dragapult), replaced Dec 20) | 75.3 | 2.3 | — |
| **floette-goodstuff** | 73.5 | 2.4 | 64.8 |
| engine-S | 70.3 | 2.5 | — |
| **raichu-salamence-offense** (earlier build (Gholdengo / Grassy Seed Sneasler), back to its source list Dec 20) | 54.1 | 2.7 | — |
| **froslass-eleki-veil** | 50.6 | 2.7 | 58 |
| **sun-psyterrain-tailwind** | 47.9 | 2.7 | 60.7 |
| **gardevoir-trickroom** | 47.1 | 2.7 | 55.6 |
| **salamence-kingambit-arcanine** (earlier build (Gholdengo / Dragon Pulse), Raichu back Dec 20) | 43.8 | 2.7 | — |

Agreement per team and list (68 cells): Pearson 0.4, mean absolute difference 19.3 points.

**Which matches real results?** Each list's strength (100 − our teams' average win rate against it) against its real tournament win rate (15 lists): Engine Pearson 0.58 / Spearman 0.54; this simulator -0.09 / 0.13.

| List | Real win rate | Engine strength | This simulator strength |
|---|---|---|---|
| g01-zard-whimsicott | 47.88 | 33.3 | 36.8 |
| g02-froslass-eleki-chomp | 46.77 | 32 | 53.3 |
| g03-froslass-eleki-sneasler | 47.81 | 21.8 | 43.5 |
| g04-raichu-salamence | 48.35 | 52.5 | 44.8 |
| g05-camerupt-tr | 52.45 | 21 | 30.3 |
| g06-salamence-arcanine | 75.36 | 61 | 42 |
| g07-floette-chomp-mega | 68.33 | 62.5 | 47.8 |
| g08-floette-basculegion | 67 | 70 | 46 |
| g09-whimsi-floette-zard | 65 | 29.3 | 33 |
| g10-heatran-mega-tr | 63.64 | 65.3 | 45 |
| g11-salamence-basculegion | 63.38 | 43.5 | 45 |
| g12-latios-ape-veil | 63.27 | 48.8 | 37.8 |
| g13-sun-rain-swampert | 63.2 | 32.3 | 26 |
| g14-zard-metagross-indeedee | 61.29 | 35.5 | 37 |
| g15-raichu-regirock | 60.94 | 66.5 | 35.3 |
| g16-gardevoir-gengar-tr | — | 37.3 | 34.8 |
| g17-rain-golisopod | — | 34.3 | 43.8 |
