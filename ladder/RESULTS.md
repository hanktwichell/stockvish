# Ladder results

The engine plays the Pokémon Showdown ladder as two bots, **Stockvish 1.0** and **Stockvishy**: [Gen 9 Champions] VGC 2026 Reg M-D, both with team S, the best team we have. Each plays up to three games at a time with closed team sheets (it declines open team sheets), the battle timer on, and each move sent 1-3 s after the request; the Version history says which engine played. Showdown never pairs two players from the same address, so the two bots do not meet each other. Written by `ladder/record.js` from the ladder client's game files.

**Record: 42-7** in 49 games (both bots).

- Stockvish 1.0: **32-7** in 39 games · ladder rating 1541
- Stockvishy: **10-0** in 10 games · ladder rating 1213

## Version history

Each version is the engine and settings that played; `ladder/versions.json` lists them.

| Version | Played (UTC) | Accounts | Engine | Record | What it was |
|---|---|---|---|---|---|
| **1.1** | 2026-12-20 17:10 – now | Stockvishy | `1f312c4` | **10-0** in 10 games · ladder rating 1213<br>arm A: 4-0<br>arm B: 6-0 | A/B test, one arm drawn at random per game: A = eng:800:cts (the 1.0 player, the control); B = the candidate: 2 s search (team preview 2.4 s) with the Reg M-D value network (weather and terrain turns) and the Reg M-D human policy, playing the search's likeliest move (pick=max) instead of drawing from its mixed strategy; Team S (ladder Snow); Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request.  |
| **1.0** | 2026-12-20 09:50 – 10:16 | Stockvish 1.0 | `43c08dd` | **32-7** in 39 games · ladder rating 1541 | engine-cts:800: search with the value network and the human-habits prior, 0.8 s a decision; Team S (ladder Snow); Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request. First ladder run: two rounds, 39 games. Stopped to register the account as a bot. |

Each game links to its replay on Showdown (uploaded at the end of the game), a replay file (download it and open it in a browser: Showdown's replay player, turn by turn) and its log (the battle protocol, every action in order). In the files here opponents' names are replaced with "Opponent"; the Showdown replays are as played.

## Games

| # | Date (UTC) | Version (arm) | Bot | Result | Turns | Rating | Opp. rating | We brought (leads first) | They brought (leads first) | Replay |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-20 09:53 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1000 | 1148 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Charizard, Kingambit, Regidrago, Basculegion | [file](replays/battle-gen9championsvgc2026regmd-2731833070.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833070.log) |
| 2 | 2026-12-20 09:54 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1000 | 1046 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Rillaboom, Heatran, Whimsicott, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2731833113.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833113.log) |
| 3 | 2026-12-20 09:54 | 1.0 | Stockvish 1.0 | **Win** | 3 | 1000 | 1055 | Raichu, Ceruledge | Rillaboom, Goodra-Hisui, Porygon-Z, Regieleki | [file](replays/battle-gen9championsvgc2026regmd-2731833179.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833179.log) |
| 4 | 2026-12-20 09:54 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1056 | 1042 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Alcremie, Blaziken, Salamence, Flamigo | [file](replays/battle-gen9championsvgc2026regmd-2731833210.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833210.log) |
| 5 | 2026-12-20 09:56 | 1.0 | Stockvish 1.0 | **Win** | 4 | 1087 | 1116 | Glimmora, Staraptor | Heatran, Rillaboom, Charizard, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2731833693.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833693.log) |
| 6 | 2026-12-20 09:56 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1111 | 1202 | Glimmora, Raichu, Kingambit, Ceruledge | Gholdengo, Milotic, Rillaboom, Salamence | [file](replays/battle-gen9championsvgc2026regmd-2731833705.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833705.log) |
| 7 | 2026-12-20 09:56 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1136 | 1212 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Incineroar, Sneasler, Basculegion, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2731833748.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833748.log) |
| 8 | 2026-12-20 09:57 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1166 | 1280 | Raichu, Ceruledge, Ninetales-Alola, Glimmora | Basculegion-F, Pelipper, Archaludon, Golisopod | [file](replays/battle-gen9championsvgc2026regmd-2731833869.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833869.log) |
| 9 | 2026-12-20 09:57 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1194 | 1314 | Kingambit, Ceruledge, Raichu, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [file](replays/battle-gen9championsvgc2026regmd-2731833916.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833916.log) |
| 10 | 2026-12-20 09:57 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1209 | 1329 | Raichu, Kingambit, Ceruledge, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [file](replays/battle-gen9championsvgc2026regmd-2731833934.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833934.log) |
| 11 | 2026-12-20 09:58 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1239 | 1303 | Ninetales-Alola, Glimmora, Raichu | Charizard, Grimmsnarl, Archaludon, Pelipper | [file](replays/battle-gen9championsvgc2026regmd-2731833977.html) · [log](logs/battle-gen9championsvgc2026regmd-2731833977.log) |
| 12 | 2026-12-20 09:58 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1269 | 1274 | Raichu, Ceruledge, Ninetales-Alola | Basculegion-F, Pelipper, Archaludon, Golisopod | [file](replays/battle-gen9championsvgc2026regmd-2731834160.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834160.log) |
| 13 | 2026-12-20 09:58 | 1.0 | Stockvish 1.0 | **Win** | 4 | 1323 | 1218 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Gholdengo, Milotic, Rillaboom, Salamence | [file](replays/battle-gen9championsvgc2026regmd-2731834210.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834210.log) |
| 14 | 2026-12-20 09:59 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1323 | 1435 | Ninetales-Alola, Ceruledge, Glimmora, Staraptor | Heatran, Sneasler, Primarina, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2731834258.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834258.log) |
| 15 | 2026-12-20 10:01 | 1.0 | Stockvish 1.0 | **Win** | 8 | 1401 → 1421 | 1409 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Incineroar, Floette-Eternal, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834640) · [file](replays/battle-gen9championsvgc2026regmd-2731834640.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834640.log) |
| 16 | 2026-12-20 10:01 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1378 → 1401 | 1431 | Ninetales-Alola, Glimmora, Ceruledge, Raichu | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834648) · [file](replays/battle-gen9championsvgc2026regmd-2731834648.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834648.log) |
| 17 | 2026-12-20 10:01 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1421 → 1435 | 1312 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834682) · [file](replays/battle-gen9championsvgc2026regmd-2731834682.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834682.log) |
| 18 | 2026-12-20 10:01 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1435 → 1448 | 1301 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834795) · [file](replays/battle-gen9championsvgc2026regmd-2731834795.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834795.log) |
| 19 | 2026-12-20 10:02 | 1.0 | Stockvish 1.0 | **Win** | 8 | 1429 → 1445 | 1364 | Raichu, Kingambit, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834894) · [file](replays/battle-gen9championsvgc2026regmd-2731834894.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834894.log) |
| 20 | 2026-12-20 10:02 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1464 → 1484 | 1492 | Ninetales-Alola, Raichu, Kingambit | Milotic, Staraptor, Tyranitar, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834907) · [file](replays/battle-gen9championsvgc2026regmd-2731834907.html) · [log](logs/battle-gen9championsvgc2026regmd-2731834907.log) |
| 21 | 2026-12-20 10:03 | 1.0 | Stockvish 1.0 | Loss | 10 | 1448 → 1429 | 1460 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Sneasler, Gengar, Regidrago, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835078) · [file](replays/battle-gen9championsvgc2026regmd-2731835078.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835078.log) |
| 22 | 2026-12-20 10:03 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1445 → 1464 | 1426 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Froslass, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835220) · [file](replays/battle-gen9championsvgc2026regmd-2731835220.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835220.log) |
| 23 | 2026-12-20 10:04 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1500 → 1510 | 1306 | Kingambit, Ceruledge, Raichu, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835350) · [file](replays/battle-gen9championsvgc2026regmd-2731835350.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835350.log) |
| 24 | 2026-12-20 10:04 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1526 → 1540 | 1445 | Glimmora, Staraptor, Ninetales-Alola, Kingambit | Swampert, Pelipper, Archaludon, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835371) · [file](replays/battle-gen9championsvgc2026regmd-2731835371.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835371.log) |
| 25 | 2026-12-20 10:04 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1484 → 1500 | 1414 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835389) · [file](replays/battle-gen9championsvgc2026regmd-2731835389.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835389.log) |
| 26 | 2026-12-20 10:04 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1510 → 1538 | 1648 | Raichu, Ceruledge, Glimmora | Sneasler, Kingambit, Farigiraf, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835510) · [file](replays/battle-gen9championsvgc2026regmd-2731835510.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835510.log) |
| 27 | 2026-12-20 10:05 | 1.0 | Stockvish 1.0 | **Win** | 7 | 1538 → 1549 | 1379 | Ninetales-Alola, Ceruledge, Glimmora, Staraptor | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835616) · [file](replays/battle-gen9championsvgc2026regmd-2731835616.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835616.log) |
| 28 | 2026-12-20 10:05 | 1.0 | Stockvish 1.0 | Loss | 5 | 1540 → 1511 | 1421 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Excadrill, Milotic, Staraptor, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835645) · [file](replays/battle-gen9championsvgc2026regmd-2731835645.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835645.log) |
| 29 | 2026-12-20 10:06 | 1.0 | Stockvish 1.0 | Loss | 10 | 1549 → 1526 | 1490 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Sneasler, Kingambit, Gengar, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835747) · [file](replays/battle-gen9championsvgc2026regmd-2731835747.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835747.log) |
| 30 | 2026-12-20 10:07 | 1.0 | Stockvish 1.0 | Loss | 7 | 1528 → 1503 | 1382 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Excadrill, Milotic, Tyranitar, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731835971) · [file](replays/battle-gen9championsvgc2026regmd-2731835971.html) · [log](logs/battle-gen9championsvgc2026regmd-2731835971.log) |
| 31 | 2026-12-20 10:07 | 1.0 | Stockvish 1.0 | Loss | 10 | 1511 → 1497 | 1628 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Farigiraf, Raichu, Kingambit, Camerupt | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836013) · [file](replays/battle-gen9championsvgc2026regmd-2731836013.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836013.log) |
| 32 | 2026-12-20 10:07 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1492 → 1510 | 1458 | Glimmora, Ceruledge, Staraptor | Froslass, Annihilape, Rotom-Wash, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836060) · [file](replays/battle-gen9championsvgc2026regmd-2731836060.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836060.log) |
| 33 | 2026-12-20 10:07 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1497 → 1509 | 1341 | Raichu, Kingambit, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836134) · [file](replays/battle-gen9championsvgc2026regmd-2731836134.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836134.log) |
| 34 | 2026-12-20 10:08 | 1.0 | Stockvish 1.0 | **Win** | 5 | 1509 → 1528 | 1486 | Kingambit, Ceruledge, Staraptor | Incineroar, Metagross, Basculegion, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836341) · [file](replays/battle-gen9championsvgc2026regmd-2731836341.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836341.log) |
| 35 | 2026-12-20 10:09 | 1.0 | Stockvish 1.0 | Loss | 5 | 1503 → 1492 | 1663 | Glimmora, Ceruledge, Kingambit, Staraptor | Kingambit, Froslass, Sneasler, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836407) · [file](replays/battle-gen9championsvgc2026regmd-2731836407.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836407.log) |
| 36 | 2026-12-20 10:09 | 1.0 | Stockvish 1.0 | **Win** | 4 | 1528 → 1545 | 1476 | Glimmora, Kingambit, Staraptor | Heatran, Garchomp, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836433) · [file](replays/battle-gen9championsvgc2026regmd-2731836433.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836433.log) |
| 37 | 2026-12-20 10:09 | 1.0 | Stockvish 1.0 | **Win** | 8 | 1510 → 1528 | 1481 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Sneasler, Gengar, Regidrago, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836550) · [file](replays/battle-gen9championsvgc2026regmd-2731836550.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836550.log) |
| 38 | 2026-12-20 10:10 | 1.0 | Stockvish 1.0 | Loss | 8 | 1545 → 1515 | 1352 | Glimmora, Raichu, Ceruledge, Staraptor | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836641) · [file](replays/battle-gen9championsvgc2026regmd-2731836641.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836641.log) |
| 39 | 2026-12-20 10:10 | 1.0 | Stockvish 1.0 | **Win** | 6 | 1515 → 1541 | 1631 | Glimmora, Ceruledge, Kingambit, Staraptor | Basculegion, Froslass, Regieleki, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731836663) · [file](replays/battle-gen9championsvgc2026regmd-2731836663.html) · [log](logs/battle-gen9championsvgc2026regmd-2731836663.log) |
| 40 | 2026-12-20 17:10 | 1.1 B | Stockvishy | **Win** | 7 | 1000 → 1050 | 1087 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Regieleki, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958624) · [file](replays/battle-gen9championsvgc2026regmd-2731958624.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958624.log) |
| 41 | 2026-12-20 17:10 | 1.1 A | Stockvishy | **Win** | 5 | 1050 → 1078 | 1000 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Heatran, Rillaboom, Sneasler, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958717) · [file](replays/battle-gen9championsvgc2026regmd-2731958717.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958717.log) |
| 42 | 2026-12-20 17:10 | 1.1 B | Stockvishy | **Win** | 2 | 1134 → 1154 | 1067 | Raichu, Kingambit | Incineroar, Luxray, Zangoose | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958742) · [file](replays/battle-gen9championsvgc2026regmd-2731958742.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958742.log) |
| 43 | 2026-12-20 17:10 | 1.1 B | Stockvishy | **Win** | 5 | 1078 → 1112 | 1149 | Ninetales-Alola, Raichu, Glimmora | Archaludon, Staraptor, Tyranitar, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958766) · [file](replays/battle-gen9championsvgc2026regmd-2731958766.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958766.log) |
| 44 | 2026-12-20 17:11 | 1.1 B | Stockvishy | **Win** | 7 | 1154 → 1176 | 1110 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958839) · [file](replays/battle-gen9championsvgc2026regmd-2731958839.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958839.log) |
| 45 | 2026-12-20 17:11 | 1.1 A | Stockvishy | **Win** | 8 | 1112 → 1134 | 1064 | Raichu, Staraptor, Glimmora | Heatran, Scrafty, Gengar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731958914) · [file](replays/battle-gen9championsvgc2026regmd-2731958914.html) · [log](logs/battle-gen9championsvgc2026regmd-2731958914.log) |
| 46 | 2026-12-20 17:12 | 1.1 A | Stockvishy | **Win** | 5 | 1176 → 1194 | 1071 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Emolga, Gholdengo, Tatsugiri, Dondozo | [file](replays/battle-gen9championsvgc2026regmd-2731959188-gtbas45of9h31b6hm3cgygn34nxo4kkpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959188-gtbas45of9h31b6hm3cgygn34nxo4kkpw.log) |
| 47 | 2026-12-20 17:12 | 1.1 A | Stockvishy | **Win** | 4 | 1213 → 1227 | 1048 | Ceruledge, Staraptor, Glimmora | Regigigas, Medicham, Heatran, Latias | [file](replays/battle-gen9championsvgc2026regmd-2731959268-1vqcfy6qrnk0b7vgcueogvg13mmvqqupw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959268-1vqcfy6qrnk0b7vgcueogvg13mmvqqupw.log) |
| 48 | 2026-12-20 17:12 | 1.1 B | Stockvishy | **Win** | 3 | 1227 → 1249 | 1189 | Ninetales-Alola, Glimmora, Staraptor | Regieleki, Sneasler, Regidrago, Greninja | [file](replays/battle-gen9championsvgc2026regmd-2731959341-lsva5s7ngnd0mj12svlfie5b6f03v50pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959341-lsva5s7ngnd0mj12svlfie5b6f03v50pw.log) |
| 49 | 2026-12-20 17:13 | 1.1 B | Stockvishy | **Win** | 4 | 1194 → 1213 | 1105 | Glimmora, Raichu, Ninetales-Alola | Farigiraf, Golisopod, Politoed, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731959793) · [file](replays/battle-gen9championsvgc2026regmd-2731959793.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959793.log) |

## Opponents' teams

### 1. Win in 5 turns (2026-12-20)

Team preview: Charizard, Whimsicott, Floette-Eternal, Basculegion, Kingambit, Regidrago

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Kingambit (fainted): Iron Head, Sucker Punch
- Regidrago (fainted): Dragon Energy, Earth Power
- Basculegion (fainted): Protect, Aqua Jet

### 2. Win in 5 turns (2026-12-20)

Team preview: Staraptor, Whimsicott, Kingambit, Rillaboom, Basculegion, Heatran

- Rillaboom (fainted): Fake Out, Grassy Glide
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Earth Power, Protect
- Whimsicott (fainted): @ Eject Button · Encore, Tailwind
- Staraptor (fainted): Intimidate

### 3. Win in 3 turns (2026-12-20)

Team preview: Regieleki, Goodra-Hisui, Ninetales-Alola, Porygon-Z, Rillaboom, Ditto

- Rillaboom (fainted)
- Goodra-Hisui: Dragon Pulse
- Porygon-Z (fainted)
- Regieleki: Electroweb

### 4. Win in 7 turns (2026-12-20)

Team preview: Alcremie, Blaziken, Salamence, Gardevoir, Flamigo, Regieleki

- Alcremie (fainted): @ Sitrus Berry · Decorate, Protect
- Blaziken: Speed Boost · Protect, High Jump Kick, Baton Pass, Flare Blitz
- Salamence (fainted): Intimidate
- Flamigo (fainted): Dual Wingbeat

### 5. Win in 4 turns (2026-12-20)

Team preview: Charizard, Heatran, Rillaboom, Scrafty, Primarina, Wyrdeer

- Heatran (fainted): Flash Cannon
- Rillaboom (fainted): Wood Hammer
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Primarina (fainted): @ Sitrus Berry

### 6. Win in 7 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect
- Milotic (fainted)
- Rillaboom (fainted): Grassy Glide
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice, Protect

### 7. Win in 6 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Sneasler (fainted): @ White Herb · Dire Claw, Protect, Close Combat
- Basculegion (fainted): Liquidation, Protect, Aqua Jet
- Rillaboom (fainted): Fake Out

### 8. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): @ Focus Sash · Muddy Water
- Pelipper (fainted)
- Archaludon (fainted): Stamina
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Sucker Punch, Iron Head

### 9. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon (fainted): Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted)

### 10. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted)

### 11. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect, Spirit Break, Parting Shot
- Archaludon (fainted): Stamina · Flash Cannon
- Pelipper (fainted)

### 12. Win in 5 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): @ Focus Sash · Muddy Water
- Pelipper (fainted)
- Archaludon (fainted): Stamina
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head

### 13. Win in 4 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Shadow Ball, Make It Rain
- Milotic (fainted)
- Rillaboom (fainted): Grassy Glide
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor

### 14. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Earth Power, Heat Wave
- Sneasler (fainted): @ White Herb · Gunk Shot, Fake Out
- Primarina (fainted)
- Rillaboom (fainted): Grassy Glide

### 15. Win in 8 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Salamence, Sneasler

- Incineroar (fainted): Intimidate · Snarl, Flare Blitz
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Dazzling Gleam
- Rillaboom (fainted): Fake Out
- Basculegion (fainted): @ Focus Sash · Liquidation, Last Respects, Aqua Jet, Protect

### 16. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted): Protect, Hyper Voice
- Rillaboom (fainted): Fake Out

### 17. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina
- Pelipper (fainted)

### 18. Win in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Flash Cannon
- Pelipper (fainted)

### 19. Win in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina
- Pelipper (fainted)

### 20. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Milotic (fainted): @ Sitrus Berry · Scald, Protect
- Staraptor (fainted): Intimidate
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Protect
- Sinistcha (fainted): Protect

### 21. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler (fainted): Fake Out
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Shadow Ball, Protect
- Regidrago (fainted): Dragon Energy
- Kingambit: Sucker Punch, Kowtow Cleave

### 22. Win in 7 turns (2026-12-20)

Team preview: Froslass, Heatran, Kingambit, Regieleki, Rillaboom, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball
- Sneasler (fainted): Fake Out, Protect, Dire Claw
- Heatran (fainted): Earth Power
- Rillaboom (fainted): High Horsepower, Grassy Glide

### 23. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted)

### 24. Win in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Protect, Wave Crash
- Pelipper (fainted): Hurricane
- Archaludon (fainted): Stamina · Flash Cannon
- Grimmsnarl (fainted): Light Screen, Spirit Break, Parting Shot

### 25. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted): Hyper Voice, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide

### 26. Win in 7 turns (2026-12-20)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler (fainted): Fake Out
- Kingambit (fainted): Sucker Punch
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic
- Torkoal (fainted): Eruption, Weather Ball

### 27. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Flash Cannon, Heat Wave, Earth Power, Protect
- Sneasler (fainted): Fake Out
- Primarina (fainted)
- Rillaboom (fainted): Fake Out

### 28. Loss in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): High Horsepower
- Milotic (fainted)
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect
- Tyranitar: Rock Slide

### 29. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Kingambit: Iron Head, Kowtow Cleave
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect
- Regidrago (fainted)

### 30. Loss in 7 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): High Horsepower, Protect
- Milotic (fainted)
- Tyranitar: Rock Slide, Dragon Dance, Protect, Knock Off
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 31. Loss in 10 turns (2026-12-20)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Farigiraf (fainted): Trick Room, Psychic
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast
- Kingambit (fainted): Iron Head, Kowtow Cleave, Sucker Punch
- Camerupt: Earth Power, Protect

### 32. Win in 5 turns (2026-12-20)

Team preview: Froslass, Regice, Rillaboom, Annihilape, Heatran, Rotom-Wash

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect, Blizzard
- Annihilape (fainted): Defiant · Rage Fist
- Rotom-Wash (fainted)
- Heatran (fainted): @ Shuca Berry · Will-O-Wisp

### 33. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted)

### 34. Win in 5 turns (2026-12-20)

Team preview: Primarina, Basculegion, Rillaboom, Garchomp, Incineroar, Metagross

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat, Parting Shot, Fake Out
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Protect
- Basculegion (fainted)
- Garchomp (fainted): Protect, Stomping Tantrum

### 35. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Sneasler, Kingambit, Heatran, Basculegion, Rillaboom

- Kingambit (fainted): Sucker Punch, Swords Dance
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Sneasler: Close Combat
- Basculegion: Last Respects, Aqua Jet

### 36. Win in 4 turns (2026-12-20)

Team preview: Basculegion, Regieleki, Rillaboom, Heatran, Froslass, Garchomp

- Heatran (fainted): @ Shuca Berry · Heat Wave
- Garchomp (fainted): Earth Power, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide
- Basculegion (fainted)

### 37. Win in 8 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Protect
- Regidrago (fainted): Earth Power
- Kingambit (fainted): Sucker Punch, Iron Head, Kowtow Cleave, Protect

### 38. Loss in 8 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Earth Power
- Sneasler (fainted): @ White Herb · Close Combat
- Primarina: Hyper Voice, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide

### 39. Win in 6 turns (2026-12-20)

Team preview: Regieleki, Basculegion, Rillaboom, Sneasler, Froslass, Heatran

- Basculegion (fainted): Flip Turn
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Regieleki (fainted)
- Heatran (fainted): Heat Wave, Earth Power, Protect

### 40. Win in 7 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Electroweb
- Sneasler (fainted): @ Grassy Seed · Dire Claw, Rock Tomb
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): Earth Power, Protect

### 41. Win in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Flash Cannon, Earth Power
- Rillaboom (fainted)
- Sneasler (fainted)
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball

### 42. Win in 2 turns (2026-12-20)

Team preview: Incineroar, Meowscarada, Luxray, Meowstic-F, Perrserker, Zangoose

- Incineroar: Intimidate · Flare Blitz
- Luxray (fainted): Intimidate
- Zangoose (fainted): Fake Out

### 43. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Archaludon, Staraptor, Gholdengo

- Archaludon (fainted): Stamina · Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Tyranitar (fainted): Protect
- Excadrill (fainted): Iron Head, Protect, Rock Slide

### 44. Win in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted): @ Sitrus Berry

### 45. Win in 8 turns (2026-12-20)

Team preview: Charizard, Heatran, Rillaboom, Scrafty, Primarina, Gengar

- Heatran (fainted)
- Scrafty (fainted): Intimidate · Fake Out, Knock Off
- Gengar (fainted)
- Rillaboom (fainted): Fake Out, Wood Hammer

### 46. Win in 5 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri, Gholdengo, Incineroar, Sneasler, Emolga

- Emolga (fainted): @ Focus Sash · Discharge
- Gholdengo (fainted): Make It Rain
- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Protect, Surf
- Dondozo (fainted): Liquidation

### 47. Win in 4 turns (2026-12-20)

Team preview: Regigigas, Medicham, Latias, Heatran, Ninetales-Alola, Registeel

- Regigigas (fainted): Double-Edge
- Medicham (fainted): Skill Swap, Helping Hand
- Heatran (fainted): @ Heatranite · → Heatran-Mega
- Latias (fainted): @ Weakness Policy · Mist Ball

### 48. Win in 3 turns (2026-12-20)

Team preview: Regidrago, Regieleki, Sneasler, Absol, Heatran, Greninja

- Regieleki (fainted): Explosion
- Sneasler (fainted): @ Chilan Berry · Rock Slide
- Regidrago: Dragon Energy
- Greninja (fainted): @ Greninjite · → Greninja-Mega · Dark Pulse

### 49. Win in 4 turns (2026-12-20)

Team preview: Grimmsnarl, Farigiraf, Golisopod, Charizard, Archaludon, Politoed

- Farigiraf (fainted): @ Sitrus Berry · Protect, Trick Room, Psychic
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega
- Politoed (fainted)
- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse

## Our team: Recommended S (ladder Snow)

```
Ninetales-Alola @ Never-Melt Ice
Ability: Snow Warning
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Blizzard
- Freeze-Dry
- Encore
- Protect

Glimmora @ Focus Sash
Ability: Toxic Debris
Level: 50
EVs: 2 HP / 16 Def / 21 SpA / 3 SpD / 24 Spe
Modest Nature
- Earth Power
- Sludge Bomb
- Power Gem
- Spiky Shield

Raichu @ Raichunite Y
Ability: Lightning Rod
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Zap Cannon
- Focus Blast
- Fake Out
- Protect

Kingambit @ Black Glasses
Ability: Defiant
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Sucker Punch
- Iron Head
- Kowtow Cleave
- Protect

Ceruledge @ Sitrus Berry
Ability: Flash Fire
Level: 50
EVs: 32 Atk / 22 SpD / 12 Spe
Adamant Nature
- Ally Switch
- Bitter Blade
- Shadow Sneak
- Protect

Staraptor @ Staraptite
Ability: Intimidate
Level: 50
EVs: 29 HP / 1 Atk / 4 SpD / 32 Spe
Jolly Nature
- Close Combat
- Tailwind
- Brave Bird
- Protect
```
