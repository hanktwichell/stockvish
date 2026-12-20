# Meta forecast and tournament prep

From 50 events (2026-09-13 to 2026-12-19; 7407 teams, 348 archetypes at 3+ shared Pokémon). Model: replicator dynamics on archetype shares (src/forecast.mjs).

## Backtest

Each event predicted from the ones before it; mean log-likelihood per team (higher is better). Chosen settings: half-life 2 events, eta 0, momentum 0, new-archetype mass 0.05.

| Date | Event | Model | Same as last event | Uniform |
|---|---|---|---|---|
| 2026-09-19 | Maddo's Cup #12 · 100€ for the Winner · Reg M-C | -3.34 | -3.34 | -3.92 |
| 2026-09-20 | 2027 Baltimore Regional Championships | -3.42 | -3.49 | -4.48 |
| 2026-09-20 | 2027 Indonesia Premier Ball League | -4.39 | -4.46 | -4.43 |
| 2026-09-20 | VR September Challenge #2 (2026) | -3.68 | -5.37 | -4.55 |
| 2026-09-27 | 2027 Brisbane Regional Championships | -3.58 | -3.64 | -4.58 |
| 2026-09-27 | 2027 Frankfurt Regional Championships | -3.45 | -3.51 | -4.65 |
| 2026-10-04 | 2027 Recife Regional Championships | -3.61 | -3.72 | -4.77 |
| 2026-10-04 | VR October Challenge #1 (2026) | -3.61 | -3.68 | -4.70 |
| 2026-10-09 | Friday Fight Night 76! $25 Prize & Top 8 Graphic | -3.67 | -3.71 | -4.74 |
| 2026-10-11 | 2027 Louisville Regional Championships | -3.86 | -4.04 | -4.86 |
| 2026-10-11 | VR October Challenge #2 (2026) | -3.62 | -3.80 | -4.94 |
| 2026-10-16 | Friday Fight Night 77! $50 Prize & Team Report | -3.88 | -3.91 | -4.85 |
| 2026-10-17 | MetaVGC Arena #1 - Reg MC - Prizes: R$ 50 + Shiny | -3.93 | -4.07 | -4.84 |
| 2026-10-18 | 2027 Nice Regional Championships | -3.89 | -4.37 | -5.13 |
| 2026-10-18 | VR October Challenge #3 (2026) | -4.10 | -4.19 | -5.08 |
| 2026-10-23 | Friday Fight Night 78! $50 Prize & Team Report | -4.00 | -4.09 | -5.05 |
| 2026-10-24 | Maddo's Cup #13 · 100€ for the Winner · Reg M-C | -4.08 | -4.26 | -5.13 |
| 2026-10-24 | 2027 Thailand Premier Ball League | -3.57 | -3.71 | -5.22 |
| 2026-10-25 | 2027 Puebla Regional Championships | -3.82 | -4.57 | -5.20 |
| 2026-10-25 | VR October Challenge #4 (2026) | -3.88 | -4.04 | -5.13 |
| 2026-10-29 | MetaVGC Arena #3 · Reg M-C · $10 Prize + Shinies | -4.02 | -4.10 | -4.95 |
| 2026-10-30 | Friday Fight Night 79! $50 Prize & Team Report | -4.07 | -4.30 | -5.13 |
| 2026-11-01 | 2027 Gdańsk Regional Championships | -3.96 | -4.14 | -5.36 |
| 2026-11-06 | Friday Fight Night 80! $50 Prize & Team Report | -4.38 | -4.39 | -5.25 |
| 2026-11-08 | 2027 Taiwan Premier Ball League | -3.99 | -4.45 | -5.40 |
| 2026-11-08 | VR November Challenge #1 (2026) | -4.11 | -4.81 | -5.40 |
| 2026-11-12 | MetaVGC Arena #5 · Reg M-C · $10 Prize + Shinies | -4.17 | -4.22 | -5.27 |
| 2026-11-13 | Friday Fight Night 81! $50 Prize & Team Report | -4.33 | -4.46 | -5.32 |
| 2026-11-14 | ⛩️Chadweezy95 $60 VGC Champions Tourny Ep 37!⛩️ | -4.29 | -4.50 | -5.29 |
| 2026-11-15 | 2027 Buenos Aires Special Championships | -4.22 | -4.58 | -5.47 |
| 2026-11-15 | VR November Challenge #2 (2026) | -4.01 | -4.64 | -5.44 |
| 2026-11-20 | Friday Fight Night 82! $50 Prize & Team Report | -4.21 | -4.35 | -5.41 |
| 2026-11-21 | 2027 Malaysia Premier Ball League | -4.02 | -4.29 | -5.49 |
| 2026-11-22 | 2027 Latin America International Championships | -3.91 | -4.57 | -5.48 |
| 2026-11-27 | Friday Fight Night 83! $50 Prize & Team Report | -4.21 | -4.20 | -5.30 |
| 2026-11-29 | 2027 Stuttgart Regional Championships | -3.88 | -4.01 | -5.54 |
| 2026-12-04 | Friday Fight Night 84! $50 Prize & Team Report M-D | -4.39 | -4.41 | -4.57 |
| 2026-12-05 | [$80] Donuts Grand Championship Qualifier #1 | -4.47 | -4.19 | -5.44 |
| 2026-12-05 | 2027 Hong Kong Premier Ball League | -4.84 | -5.66 | -5.50 |
| 2026-12-05 | 🏆 METAVGC ARENA #6 · REG M-D · $10 🏆 | -4.22 | -5.68 | -5.22 |
| 2026-12-06 | 2027 Las Vegas Regional Championships | -4.68 | -5.22 | -5.67 |
| 2026-12-11 | Friday Fight Night 85! $50 Prize & Team Report M-D | -4.57 | -5.23 | -5.54 |
| 2026-12-12 | Maddo's Cup #14 · 100€ for the Winner · Reg M-D | -4.29 | -4.31 | -5.62 |
| 2026-12-12 | 🏆 METAVGC ARENA #7 · REG M-D · $10 🏆 | -4.42 | -4.48 | -5.48 |
| 2026-12-13 | ⛩️Chadweezy95 VGC $15 · SHINY REGIS · TMEp45!⛩️ | -4.58 | -4.75 | -5.79 |
| 2026-12-13 | VR December Challenge #1 (2026) | -4.36 | -4.47 | -5.73 |
| 2026-12-18 | ⛩️Chadweezy95 M-D $20 · SHINY REGIS · TM Ep46!⛩️ | -4.59 | -4.58 | -5.64 |
| 2026-12-18 | Friday Fight Night 86! $50 Prize & Team Report M-D | -4.45 | -4.92 | -5.61 |
| 2026-12-19 | 🏆 METAVGC ARENA #8 · REG M-D · $10 🏆 | -4.40 | -4.56 | -5.69 |
| | **Mean** | **-4.07** | -4.34 | -5.17 |

## Predicted field at the next event

New archetypes not seen yet: 5.0%.

| Archetype | Predicted | Last event | Decayed average | Win rate | Full-set list |
|---|---|---|---|---|---|
| Mega Charizard Y / Mega Aerodactyl / Gholdengo / Regidrago | 5.5 | 11.1 | 9.5 | 42.4 | g01-zard-whimsicott |
| Mega Froslass / Garchomp / Heatran / Primarina | 4.2 | 6.9 | 7.3 | 32.8 | g02-froslass-eleki-chomp |
| Mega Raichu Y / Camerupt / Farigiraf / Incineroar | 2.8 | 2.8 | 4.8 | 48.4 | g05-camerupt-tr |
| Mega Charizard X / Mega Floette / Floette-Eternal / Garchomp | 2.8 | 5.6 | 4.8 | 44.9 | g07-floette-chomp-mega |
| Mega Floette / Mega Salamence / Basculegion / Floette-Eternal | 2.6 | 2.8 | 4.5 | 43.4 | g15-raichu-regirock |
| Mega Salamence / Heatran / Primarina / Raichu | 2.5 | 5.6 | 4.3 | 45.2 | g04-raichu-salamence |
| Mega Metagross / Mega Salamence / Basculegion / Floette-Eternal | 2.3 | 5.6 | 4.0 | 47.6 | g08-floette-basculegion |
| Mega Tyranitar / Excadrill / Gholdengo / Milotic | 2.1 | 8.3 | 3.6 | 50.2 | h04-tzegu-ttar-sand |
| Mega Raichu Y / Mega Staraptor / Arcanine-Hisui / Gholdengo | 1.9 | 2.8 | 3.2 | 39.0 | p04-pereira-raichu-staraptor-arcanine |
| Mega Froslass / Basculegion / Kingambit / Lycanroc-Dusk | 1.1 | 2.8 | 1.8 | 47.2 | p07-pietrusinski-froslass-salamence-volcarona |
| Mega Golisopod / Mega Alakazam / Archaludon / Basculegion-F | 1.1 | 1.4 | 1.8 | 52.1 | — |
| Mega Froslass / Mega Latias / Heatran / Regidrago | 1.1 | 2.8 | 1.7 | 41.1 | built from known sets |
| Mega Metagross / Mega Gengar / Basculegion / Incineroar | 1.1 | 2.8 | 1.7 | 47.5 | built from known sets |
| Mega Heatran / Mega Raichu Y / Annihilape / Latios | 1.0 | 1.4 | 1.6 | 48.1 | g12-latios-ape-veil |
| Mega Charizard Y / Mega Glimmora / Basculegion / Floette-Eternal | 0.9 | 0.0 | 1.5 | 46.1 | g09-whimsi-floette-zard |
| Mega Gengar / Hippowdon / Incineroar / Kingambit | 0.8 | 1.4 | 1.3 | 46.2 | — |
| Mega Pyroar / Mega Raichu Y / Basculegion / Gholdengo | 0.7 | 1.4 | 1.1 | 57.6 | h01-maruki-whimsi-ghold-raichu |
| Mega Charizard Y / Mega Golisopod / Archaludon / Garchomp | 0.6 | 0.0 | 0.9 | 48.0 | g13-sun-rain-swampert |
| Mega Delphox / Mega Heracross / Floette-Eternal / Incineroar | 0.6 | 1.4 | 0.9 | 50.5 | q01-vasquez-delphox-floette-sinistcha |
| Mega Garchomp Z / Mega Raichu Y / Talonflame / Basculegion | 0.6 | 0.0 | 0.9 | 50.0 | — |
| Mega Staraptor / Mega Floette / Basculegion / Farigiraf | 0.6 | 0.0 | 0.9 | 42.7 | g10-heatran-mega-tr |
| Mega Camerupt / Kingambit / Incineroar / Farigiraf | 0.6 | 1.4 | 0.8 | 43.0 | — |
| Mega Gardevoir / Gengar / Indeedee-F / Regidrago | 0.6 | 1.4 | 0.8 | 51.1 | g16-gardevoir-gengar-tr |
| Mega Charizard Y / Mega Aerodactyl / Kingambit / Farigiraf | 0.6 | 1.4 | 0.8 | 51.9 | h02-darxzy-zard-sun-tr |
| Mega Staraptor / Mega Glimmora / Gholdengo / Incineroar | 0.5 | 1.4 | 0.8 | 38.3 | — |

## Prep: our teams against the predicted field

Expected win rate against the predicted field, over the archetypes we have engine results for ("coverage" is their share of the predicted field).

| Team | Expected win rate | Coverage |
|---|---|---|
| floette-goodstuff | 65.8 | 26.7% |
| salamence-kingambit-arcanine | 63.5 | 26.7% |
| raichu-salamence-offense | 63.1 | 26.7% |
| tyranitar-sand | 61.4 | 26.7% |
| sun-psyterrain-tailwind | 60.2 | 26.7% |
| gardevoir-trickroom | 56.4 | 26.7% |
