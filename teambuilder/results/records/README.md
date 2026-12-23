# Ratings from tournament records, Reg M-D

Made by `scripts/record-rating.py` from 5469 team records in `meta/events` (28592 match results, each match counted once per player), starting from the Reg M-C ratings (5731 records). On players left out of the fit, the ratings predict records better than each event's average by 140.8 in log-likelihood (5 folds).

**What it is good for:** a check that does not come from any simulator. It sees only the six Pokemon, not sets, spreads, how they fit together or who played them.

## Teams

Rating: the sum of the six, in log odds. Percentile: against the real teams in these events.

| Team | Rating | ± | Percentile | Not rated |
|---|---|---|---|---|
| floette-kingambit | +0.92 | 0.09 | 99 |  |
| salamence-kingambit | +0.88 | 0.12 | 99 |  |
| team-a-volcarona | +0.78 | 0.12 | 94 |  |
| snow | +0.78 | 0.14 | 94 |  |
| froslass-staraptor | +0.70 | 0.10 | 86 |  |
| garchomp-z | +0.68 | 0.10 | 84 |  |
| team-a | +0.66 | 0.12 | 82 |  |
| raichu-staraptor | +0.66 | 0.11 | 82 |  |
| gardevoir | +0.65 | 0.11 | 80 |  |
| perish | +0.61 | 0.14 | 73 |  |
| raichu-salamence | +0.59 | 0.08 | 71 |  |
| team-b | +0.54 | 0.13 | 57 |  |
| sand | +0.53 | 0.10 | 56 |  |
| froslass-veil | +0.29 | 0.08 | 18 |  |

## Pokemon on 30 or more teams

| Pokemon | Rating | ± | Teams |
|---|---|---|---|
| Floette | +0.25 | 0.04 | 743 |
| Annihilape | +0.24 | 0.07 | 107 |
| Gengar | +0.22 | 0.05 | 238 |
| Metagross | +0.22 | 0.05 | 306 |
| Staraptor | +0.22 | 0.04 | 632 |
| Sneasler | +0.22 | 0.03 | 2308 |
| Archaludon | +0.22 | 0.06 | 357 |
| Raichu | +0.18 | 0.03 | 1386 |
| Charizard | +0.17 | 0.04 | 844 |
| Basculegion | +0.17 | 0.03 | 1358 |
| Excadrill | +0.17 | 0.07 | 283 |
| Froslass | +0.17 | 0.04 | 875 |
| Kingambit | +0.15 | 0.03 | 886 |
| Arcanine-Hisui | +0.14 | 0.07 | 87 |
| Venusaur | +0.12 | 0.06 | 148 |
| Salamence | +0.12 | 0.04 | 614 |
| Glimmora | +0.12 | 0.05 | 254 |
| Farigiraf | +0.11 | 0.04 | 836 |
| Milotic | +0.11 | 0.06 | 241 |
| Armarouge | +0.11 | 0.07 | 109 |
| Volcarona | +0.10 | 0.06 | 172 |
| Gallade | +0.10 | 0.09 | 31 |
| Ninetales-Alola | +0.10 | 0.05 | 367 |
| Regidrago | +0.10 | 0.04 | 1135 |
| Sinistcha | +0.10 | 0.05 | 323 |
| Scovillain | +0.09 | 0.07 | 72 |
| Swampert | +0.09 | 0.07 | 106 |
| Talonflame | +0.09 | 0.07 | 109 |
| Toxapex | +0.09 | 0.08 | 38 |
| Clefable | +0.09 | 0.08 | 44 |
| Primarina | +0.09 | 0.03 | 1328 |
| Incineroar | +0.08 | 0.04 | 1166 |
| Dragapult | +0.08 | 0.05 | 209 |
| Golisopod | +0.06 | 0.06 | 236 |
| Camerupt | +0.06 | 0.06 | 231 |
| Gardevoir | +0.05 | 0.06 | 162 |
| Blastoise | +0.05 | 0.09 | 33 |
| Tatsugiri-Droopy | +0.05 | 0.08 | 63 |
| Kommo-o | +0.04 | 0.09 | 30 |
| Grimmsnarl | +0.04 | 0.06 | 201 |
| Rillaboom | +0.04 | 0.03 | 3242 |
| Regieleki | +0.04 | 0.04 | 858 |
| Registeel | +0.04 | 0.07 | 67 |
| Dragonite | +0.03 | 0.06 | 114 |
| Delphox | +0.03 | 0.07 | 109 |
| Mamoswine | +0.03 | 0.08 | 54 |
| Gyarados | +0.03 | 0.08 | 36 |
| Tyranitar | +0.02 | 0.07 | 322 |
| Tatsugiri | +0.02 | 0.06 | 266 |
| Meganium | +0.02 | 0.07 | 78 |
| Typhlosion-Hisui | +0.02 | 0.09 | 34 |
| Regice | +0.02 | 0.07 | 72 |
| Dondozo | +0.01 | 0.06 | 251 |
| Tsareena | +0.01 | 0.08 | 39 |
| Blaziken | +0.01 | 0.07 | 73 |
| Garchomp | +0.00 | 0.03 | 940 |
| Cobalion | -0.00 | 0.08 | 66 |
| Indeedee | -0.03 | 0.05 | 562 |
| Gholdengo | -0.03 | 0.04 | 669 |
| Hatterene | -0.03 | 0.09 | 31 |
| Sylveon | -0.04 | 0.06 | 212 |
| Politoed | -0.04 | 0.08 | 64 |
| Pelipper | -0.04 | 0.06 | 347 |
| Whimsicott | -0.05 | 0.04 | 1251 |
| Heatran | -0.05 | 0.03 | 1947 |
| Latias | -0.05 | 0.05 | 325 |
| Flamigo | -0.05 | 0.07 | 102 |
| Corviknight | -0.06 | 0.08 | 34 |
| Regirock | -0.07 | 0.08 | 45 |
| Terrakion | -0.08 | 0.07 | 117 |
| Latios | -0.08 | 0.06 | 189 |
| Zangoose | -0.09 | 0.07 | 86 |
| Maushold | -0.10 | 0.08 | 51 |
| Torkoal | -0.10 | 0.07 | 83 |
| Tatsugiri-Stretchy | -0.11 | 0.09 | 32 |
| Aerodactyl | -0.11 | 0.08 | 55 |
| Sceptile | -0.12 | 0.09 | 37 |
| Kangaskhan | -0.13 | 0.09 | 36 |
| Lucario | -0.16 | 0.09 | 32 |
| Greninja | -0.17 | 0.09 | 34 |
| Meowscarada | -0.18 | 0.08 | 37 |
| Sableye | -0.19 | 0.08 | 36 |
