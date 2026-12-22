# Ratings from tournament records, Reg M-D

Made by `scripts/record-rating.py` from 1644 team records in `meta/events` (9062 match results, each match counted once per player), starting from the Reg M-C ratings (5731 records). On players left out of the fit, the ratings predict records better than each event's average by 33.7 in log-likelihood (5 folds).

**What it is good for:** a check that does not come from any simulator. It sees only the six Pokemon, not sets, spreads, how they fit together or who played them.

## Teams

Rating: the sum of the six, in log odds. Percentile: against the real teams in these events.

| Team | Rating | ± | Percentile | Not rated |
|---|---|---|---|---|
| forge-floette-kingambit | +0.82 | 0.12 | 99 |  |
| delphox-floette-balance | +0.66 | 0.15 | 95 |  |
| gardevoir-trickroom | +0.65 | 0.15 | 93 |  |
| r26-basculeg-dragalge-kingambi | +0.65 | 0.14 | 93 | Dragalge |
| r35-basculeg-chandelu-kingambi | +0.65 | 0.14 | 93 | Chandelure |
| salamence-kingambit-arcanine | +0.61 | 0.16 | 92 |  |
| floette-goodstuff | +0.61 | 0.12 | 91 |  |
| raichu-staraptor-tailwind | +0.50 | 0.16 | 79 |  |
| tyranitar-sand | +0.48 | 0.14 | 76 |  |
| garchomp-z-floette | +0.48 | 0.13 | 73 |  |
| sun-psyterrain-tailwind | +0.47 | 0.13 | 72 |  |
| raichu-salamence-offense | +0.42 | 0.11 | 61 |  |
| garchomp-z-offense | +0.33 | 0.15 | 44 |  |
| zard-aerodactyl-hybrid | +0.26 | 0.16 | 32 |  |
| froslass-eleki-veil | +0.02 | 0.11 | 7 |  |

## Pokemon on 30 or more teams

| Pokemon | Rating | ± | Teams |
|---|---|---|---|
| Archaludon | +0.25 | 0.08 | 88 |
| Staraptor | +0.22 | 0.06 | 185 |
| Gengar | +0.21 | 0.07 | 76 |
| Sneasler | +0.19 | 0.04 | 724 |
| Basculegion | +0.19 | 0.05 | 383 |
| Metagross | +0.17 | 0.07 | 98 |
| Kingambit | +0.16 | 0.05 | 269 |
| Volcarona | +0.15 | 0.08 | 44 |
| Floette | +0.14 | 0.06 | 200 |
| Salamence | +0.14 | 0.06 | 173 |
| Excadrill | +0.13 | 0.08 | 78 |
| Farigiraf | +0.13 | 0.06 | 273 |
| Venusaur | +0.11 | 0.08 | 47 |
| Raichu | +0.11 | 0.05 | 417 |
| Incineroar | +0.09 | 0.05 | 338 |
| Glimmora | +0.09 | 0.07 | 84 |
| Annihilape | +0.09 | 0.09 | 32 |
| Milotic | +0.08 | 0.08 | 59 |
| Froslass | +0.08 | 0.06 | 285 |
| Sinistcha | +0.08 | 0.08 | 67 |
| Ninetales-Alola | +0.07 | 0.07 | 112 |
| Charizard | +0.07 | 0.06 | 244 |
| Talonflame | +0.07 | 0.09 | 34 |
| Regidrago | +0.06 | 0.06 | 357 |
| Gardevoir | +0.05 | 0.08 | 39 |
| Dragapult | +0.05 | 0.07 | 70 |
| Sylveon | +0.04 | 0.08 | 62 |
| Indeedee | +0.04 | 0.07 | 164 |
| Primarina | +0.04 | 0.05 | 424 |
| Rillaboom | +0.04 | 0.05 | 997 |
| Camerupt | +0.04 | 0.08 | 84 |
| Dragonite | +0.03 | 0.08 | 31 |
| Tatsugiri | +0.03 | 0.08 | 76 |
| Armarouge | +0.03 | 0.09 | 37 |
| Pelipper | +0.02 | 0.08 | 84 |
| Tyranitar | +0.00 | 0.08 | 88 |
| Regieleki | -0.01 | 0.06 | 277 |
| Delphox | -0.01 | 0.08 | 34 |
| Latias | -0.01 | 0.07 | 114 |
| Gholdengo | -0.02 | 0.06 | 171 |
| Grimmsnarl | -0.03 | 0.08 | 44 |
| Dondozo | -0.03 | 0.08 | 68 |
| Garchomp | -0.05 | 0.05 | 297 |
| Golisopod | -0.05 | 0.08 | 66 |
| Flamigo | -0.05 | 0.08 | 35 |
| Whimsicott | -0.05 | 0.06 | 387 |
| Torkoal | -0.06 | 0.09 | 30 |
| Terrakion | -0.06 | 0.09 | 31 |
| Heatran | -0.09 | 0.05 | 634 |
| Latios | -0.13 | 0.08 | 57 |
