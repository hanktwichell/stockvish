# Meta forecast and tournament prep

From 91 events (2026-09-13 to 2026-12-23; 11447 teams, 478 archetypes at 3+ shared Pokémon). Model: replicator dynamics on archetype shares (src/forecast.mjs).

## Backtest

Each event predicted from the ones before it; mean log-likelihood per team (higher is better). Chosen settings: half-life 4 events, eta 0, momentum 0, new-archetype mass 0.05, smoothing 0.0001 per archetype.

| Date | Event | Model | Same as last event | Uniform |
|---|---|---|---|---|
| 2026-09-19 | Maddo's Cup #12 · 100€ for the Winner · Reg M-C | -3.34 | -3.34 | -3.92 |
| 2026-09-20 | 2027 Baltimore Regional Championships | -3.39 | -3.49 | -4.48 |
| 2026-09-20 | 2027 Indonesia Premier Ball League | -4.49 | -4.46 | -4.43 |
| 2026-09-20 | VR September Challenge #2 (2026) | -3.59 | -5.37 | -4.55 |
| 2026-09-27 | 2027 Brisbane Regional Championships | -3.52 | -3.64 | -4.58 |
| 2026-09-27 | 2027 Frankfurt Regional Championships | -3.38 | -3.51 | -4.65 |
| 2026-10-04 | 2027 Recife Regional Championships | -3.53 | -3.72 | -4.77 |
| 2026-10-04 | VR October Challenge #1 (2026) | -3.61 | -3.68 | -4.70 |
| 2026-10-09 | Friday Fight Night 76! $25 Prize & Top 8 Graphic | -3.69 | -3.71 | -4.74 |
| 2026-10-11 | 2027 Louisville Regional Championships | -3.82 | -4.04 | -4.86 |
| 2026-10-11 | VR October Challenge #2 (2026) | -3.51 | -3.80 | -4.94 |
| 2026-10-16 | Friday Fight Night 77! $50 Prize & Team Report | -3.88 | -3.91 | -4.85 |
| 2026-10-17 | MetaVGC Arena #1 - Reg MC - Prizes: R$ 50 + Shiny | -3.92 | -4.07 | -4.84 |
| 2026-10-18 | 2027 Nice Regional Championships | -3.76 | -4.37 | -5.13 |
| 2026-10-18 | VR October Challenge #3 (2026) | -4.08 | -4.19 | -5.08 |
| 2026-10-23 | Friday Fight Night 78! $50 Prize & Team Report | -4.00 | -4.09 | -5.05 |
| 2026-10-24 | Maddo's Cup #13 · 100€ for the Winner · Reg M-C | -4.06 | -4.26 | -5.13 |
| 2026-10-24 | 2027 Thailand Premier Ball League | -3.41 | -3.71 | -5.22 |
| 2026-10-25 | 2027 Puebla Regional Championships | -3.72 | -4.57 | -5.20 |
| 2026-10-25 | VR October Challenge #4 (2026) | -3.80 | -4.04 | -5.13 |
| 2026-10-29 | MetaVGC Arena #3 · Reg M-C · $10 Prize + Shinies | -3.97 | -4.10 | -4.95 |
| 2026-10-30 | Friday Fight Night 79! $50 Prize & Team Report | -4.04 | -4.30 | -5.13 |
| 2026-11-01 | 2027 Gdańsk Regional Championships | -3.77 | -4.14 | -5.36 |
| 2026-11-06 | Friday Fight Night 80! $50 Prize & Team Report | -4.47 | -4.39 | -5.25 |
| 2026-11-08 | 2027 Taiwan Premier Ball League | -3.68 | -4.45 | -5.40 |
| 2026-11-08 | VR November Challenge #1 (2026) | -4.00 | -4.81 | -5.40 |
| 2026-11-12 | MetaVGC Arena #5 · Reg M-C · $10 Prize + Shinies | -4.18 | -4.22 | -5.27 |
| 2026-11-13 | Friday Fight Night 81! $50 Prize & Team Report | -4.32 | -4.46 | -5.32 |
| 2026-11-14 | ⛩️Chadweezy95 $60 VGC Champions Tourny Ep 37!⛩️ | -4.21 | -4.50 | -5.29 |
| 2026-11-15 | 2027 Buenos Aires Special Championships | -3.95 | -4.58 | -5.47 |
| 2026-11-15 | VR November Challenge #2 (2026) | -3.84 | -4.64 | -5.44 |
| 2026-11-20 | Friday Fight Night 82! $50 Prize & Team Report | -4.13 | -4.35 | -5.41 |
| 2026-11-21 | 2027 Malaysia Premier Ball League | -3.79 | -4.29 | -5.49 |
| 2026-11-22 | 2027 Latin America International Championships | -3.67 | -4.57 | -5.48 |
| 2026-11-27 | Friday Fight Night 83! $50 Prize & Team Report | -4.13 | -4.20 | -5.30 |
| 2026-11-29 | 2027 Stuttgart Regional Championships | -3.64 | -4.01 | -5.54 |
| 2026-12-02 | Alpensee Tour (Reg M-D) #86 | -3.95 | -3.86 | -4.75 |
| 2026-12-02 | 🍋Sitrus-Series🍋·Champions-MD·#85 | -4.02 | -4.00 | -4.56 |
| 2026-12-03 | Tenki's Cart Weekly #129 - Reg M-D | -4.96 | -4.66 | -5.54 |
| 2026-12-04 | Covert Cloak Champions #1 | -4.45 | -4.48 | -5.56 |
| 2026-12-04 | Friday Fight Night 84! $50 Prize & Team Report M-D | -4.37 | -4.09 | -5.44 |
| 2026-12-04 | REG. M-D·👑CROWN FIGHT Bo3 TOUR #93👑 | -4.12 | -4.18 | -5.65 |
| 2026-12-04 | Talon's FIGHT CLUB #112 POKEMON CHAMPIONS REG M-D | -4.09 | -4.47 | -5.47 |
| 2026-12-04 | VGC Indigo League #9 (Prize: Shiny Heatran) | -4.23 | -4.51 | -5.45 |
| 2026-12-05 | [$80] Donuts Grand Championship Qualifier #1 | -4.27 | -4.74 | -5.70 |
| 2026-12-05 | 🏰Fort Tournaments🏰REGULATION M-D $20+ SHINY | -4.05 | -4.32 | -5.72 |
| 2026-12-05 | 2027 Hong Kong Premier Ball League | -5.34 | -5.73 | -5.69 |
| 2026-12-05 | 🏆 METAVGC ARENA #6 · REG M-D · $10 🏆 | -4.22 | -6.07 | -5.64 |
| 2026-12-05 | ⚔️Torre Lotta Cup #5⚔️ 🏆50€ Amazon Gift Cards🏆 | -4.14 | -4.41 | -5.85 |
| 2026-12-06 | 2027 Las Vegas Regional Championships | -4.74 | -5.27 | -5.86 |
| 2026-12-06 | Sunday Showdown #8 | -4.45 | -5.70 | -5.76 |
| 2026-12-06 | ValkrixVGC Champions League #12 ·Shiny Heatran· | -4.34 | -5.00 | -5.68 |
| 2026-12-07 | Amyverse VGC Champions Arena #22 ❤️ Cash Prize! | -4.32 | -4.84 | -5.82 |
| 2026-12-07 | Intimidators Champions Challenge #58 REG M-D | -4.91 | -5.10 | -5.86 |
| 2026-12-07 | Sketch Academy Sunday Regulation M-D Tournament | -4.45 | -4.79 | -5.86 |
| 2026-12-08 | Beans VGC! #7 M-D 2x Shiny 2x Legendary Prizes | -4.32 | -4.92 | -5.84 |
| 2026-12-08 | [Shiny Rillaboom to 1st] The Grim Challenge #15 | -4.03 | -4.30 | -5.84 |
| 2026-12-09 | Alpensee Tour (Reg M-D) #87 | -4.39 | -4.78 | -5.85 |
| 2026-12-09 | 🍋Sitrus-Series🍋x USPA 2027·MD·#86·Showdown | -4.29 | -4.63 | -5.77 |
| 2026-12-10 | London Corviknights VGC Weekly Tour 25! (Reg M-D) | -4.46 | -4.76 | -5.90 |
| 2026-12-10 | Tenki's Cart Weekly #130 - Reg M-D | -4.20 | -4.77 | -5.92 |
| 2026-12-11 | Friday Fight Night 85! $50 Prize & Team Report M-D | -4.67 | -5.01 | -5.91 |
| 2026-12-11 | REG. M-D·👑CROWN FIGHT Bo3 TOUR #94👑 | -4.05 | -4.59 | -6.02 |
| 2026-12-11 | Talon's FIGHT CLUB #113 POKEMON CHAMPIONS REG M-D | -4.60 | -5.33 | -5.85 |
| 2026-12-12 | Maddo's Cup #14 · 100€ for the Winner · Reg M-D | -4.20 | -4.65 | -5.98 |
| 2026-12-12 | 🏆 METAVGC ARENA #7 · REG M-D · $10 🏆 | -4.63 | -4.81 | -5.90 |
| 2026-12-13 | ⛩️Chadweezy95 VGC $15 · SHINY REGIS · TMEp45!⛩️ | -4.55 | -4.87 | -5.99 |
| 2026-12-13 | Delites Champions Cup #6 (Reg M-D+Shinies to T4) | -4.43 | -4.84 | -5.91 |
| 2026-12-13 | Sheep Cup#16[Reg M-D](TWD600 to 1st) | -4.36 | -4.93 | -6.02 |
| 2026-12-13 | VR December Challenge #1 (2026) | -4.27 | -4.86 | -6.00 |
| 2026-12-14 | Amyverse VGC Champions Arena #23 ❤️ Cash Prize! | -4.45 | -4.66 | -5.94 |
| 2026-12-14 | Intimidators Champions Challenge #59 REG M-D | -4.48 | -4.80 | -6.05 |
| 2026-12-15 | Mons at Noon - #2 - $20 Prize! | -4.59 | -5.18 | -6.06 |
| 2026-12-16 | Alpensee Tour (Reg M-D) #88 | -4.28 | -4.78 | -6.05 |
| 2026-12-16 | 🍋Sitrus-Series🍋x USPA 2027·MD·#87·Showdown | -4.48 | -4.87 | -6.05 |
| 2026-12-17 | Tenki's Cart Weekly #131 - Reg M-D | -4.32 | -4.86 | -5.95 |
| 2026-12-18 | ⛩️Chadweezy95 M-D $20 · SHINY REGIS · TM Ep46!⛩️ | -4.59 | -4.88 | -6.02 |
| 2026-12-18 | Friday Fight Night 86! $50 Prize & Team Report M-D | -4.71 | -5.23 | -5.97 |
| 2026-12-18 | Power Creep Championship prizes for top 4 | -4.28 | -4.68 | -5.99 |
| 2026-12-18 | REG. M-D·👑CROWN FIGHT Bo3 TOUR #95👑 | -4.63 | -4.92 | -6.14 |
| 2026-12-18 | Talon's FIGHT CLUB #114 POKEMON CHAMPIONS REG M-D | -4.58 | -5.10 | -5.99 |
| 2026-12-19 | [$80] Donuts Grand Championship Qualifier #2 | -4.46 | -5.05 | -6.05 |
| 2026-12-19 | Champions League VGC December | -4.45 | -4.84 | -6.08 |
| 2026-12-19 | 🏆 METAVGC ARENA #8 · REG M-D · $10 🏆 | -4.18 | -4.66 | -5.94 |
| 2026-12-20 | ⛩️Chadweezy95-Reg M-D $30·SHINY REGIS·TM 47!⛩️ | -4.46 | -4.92 | -5.99 |
| 2026-12-20 | VGC Trainer School; champions M/D #3 ($25 for 1st) | -4.35 | -5.07 | -6.02 |
| 2026-12-20 | VR December Challenge #2 (2026) | -4.20 | -4.56 | -6.14 |
| 2026-12-21 | Charity Christmas M-D VGC Tournament ($100 Prize) | -4.39 | -4.72 | -6.12 |
| 2026-12-23 | Alpensee Tour (Reg M-D) #89 | -4.49 | -4.83 | -6.10 |
| 2026-12-23 | GLORY OF CHAMPIONS #4 - REGULATION M-D | -4.58 | -5.07 | -6.15 |
| | **Mean** | **-4.18** | -4.55 | -5.52 |

## Predicted field at the next event

New archetypes not seen yet: 5.0%.

| Archetype | Predicted | Last event | Decayed average | Win rate | Full-set list |
|---|---|---|---|---|---|
| Mega Froslass / Heatran / Primarina / Regieleki | 5.4 | 4.1 | 6.0 | 43.7 | g02-froslass-eleki-chomp |
| Mega Charizard X / Mega Floette / Basculegion / Floette-Eternal | 5.2 | 1.0 | 5.7 | 45.0 | g07-floette-chomp-mega |
| Mega Absol Z / Mega Metagross / Charizard / Indeedee-F | 5.0 | 4.1 | 5.5 | 40.5 | g14-zard-metagross-indeedee |
| Mega Floette / Mega Salamence / Basculegion / Floette-Eternal | 4.8 | 6.2 | 5.3 | 42.5 | g15-raichu-regirock |
| Mega Tyranitar / Excadrill / Gholdengo / Milotic | 4.1 | 5.2 | 4.5 | 42.1 | h04-tzegu-ttar-sand |
| Mega Salamence / Heatran / Primarina / Raichu | 3.7 | 5.2 | 4.1 | 44.8 | g04-raichu-salamence |
| Mega Raichu Y / Camerupt / Farigiraf / Incineroar | 3.4 | 3.1 | 3.8 | 43.5 | g05-camerupt-tr |
| Mega Metagross / Mega Salamence / Basculegion / Floette-Eternal | 3.3 | 6.2 | 3.7 | 51.4 | q04-irwin-zard-dragapult-milotic |
| Mega Charizard Y / Mega Glimmora / Basculegion / Floette-Eternal | 3.2 | 2.1 | 3.5 | 46.8 | g09-whimsi-floette-zard |
| Mega Raichu Y / Mega Staraptor / Arcanine-Hisui / Gholdengo | 3.0 | 1.0 | 3.3 | 39.9 | p04-pereira-raichu-staraptor-arcanine |
| Mega Charizard Y / Gholdengo / Regidrago / Rillaboom | 2.8 | 2.1 | 3.1 | 40.2 | g01-zard-whimsicott |
| Mega Tyranitar / Mega Salamence / Excadrill / Primarina | 1.9 | 3.1 | 2.1 | 43.6 | q09-loseto-ttar-salamence-primarina |
| Mega Delphox / Mega Heracross / Floette-Eternal / Incineroar | 1.4 | 3.1 | 1.6 | 54.1 | q01-vasquez-delphox-floette-sinistcha |
| Mega Staraptor / Basculegion / Heatran / Raichu | 1.3 | 3.1 | 1.5 | 43.9 | — |
| Mega Golisopod / Mega Alakazam / Archaludon / Basculegion-F | 1.3 | 2.1 | 1.4 | 43.7 | — |

## Prep: our teams against the predicted field

Expected win rate against the predicted field, over the archetypes we have engine results for ("coverage" is their share of the predicted field).

| Team | Expected win rate | Coverage |
|---|---|---|
| floette-goodstuff | 64.3 | 60.3% |
| garchomp-z-floette | 63.0 | 60.3% |
| froslass-eleki-veil | 61.8 | 60.3% |
| tyranitar-sand | 61.0 | 60.3% |
| sun-psyterrain-tailwind | 59.5 | 60.3% |
| salamence-kingambit-arcanine | 55.8 | 60.3% |
| zard-aerodactyl-hybrid | 54.1 | 60.3% |
| garchomp-z-offense | 53.6 | 60.3% |
| raichu-salamence-offense | 52.6 | 60.3% |
| gardevoir-trickroom | 52.2 | 60.3% |
| delphox-floette-balance | 51.4 | 60.3% |
| raichu-staraptor-tailwind | 48.6 | 60.3% |
| forge-floette-kingambit | — | 0.0% |
