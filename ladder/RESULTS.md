# Ladder results

The engine plays the Pokémon Showdown ladder as two bots, **Stockvish 1.0** and **Stockvishy**: [Gen 9 Champions] VGC 2026 Reg M-D, playing team S, the best team we have, or (from Stockvishy's second 1.1 run on) a rotation of all 11 of our teams, one dealt per game. Each plays up to three games at a time with closed team sheets (it declines open team sheets), the battle timer on, and each move sent 1-3 s after the request, or as soon as the engine decides when the move is obvious (the Version history says which engine played and when). Showdown never pairs two players from the same address, so the two bots do not meet each other. Written by `ladder/record.js` from the ladder client's game files.

**Record: 689-714** in 1403 games (both bots).

- Stockvish 1.0: **44-32** in 76 games · ladder rating 1104
- Stockvishy: **645-682** in 1327 games · ladder rating 1105

## Version history

Each version is the engine and settings that played; `ladder/versions.json` lists them.

| Version | Played (UTC) | Accounts | Engine | Record | What it was |
|---|---|---|---|---|---|
| **Pilot campaign** | 2026-12-20 19:46 – now | Stockvishy | `f34204f` | **175-343** in 518 games · ladder rating 1105<br>greedy: 78-140<br>lookahead: 23-34<br>aggressive: 20-45<br>cautious: 11-40<br>minimax: 21-42<br>erratic: 22-42 | The teambuilder's six play styles (teambuilder/src/ai.mjs, ported to Showdown as teambuilder/showdown/pilots.cjs), not the engine: one style and one of our 11 teams dealt per game from a shuffled deck of every team × style pair; rotation of all 11 of our teams (teams/showdown-teams.txt); Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent as soon as the style picks it. Goal: about 1,000 games per team, about 167 per team × style pair (11 teams × 6 styles, about 11,000 games). Engine versions pause on Stockvishy while it runs (Showdown allows one search per account). Its games are kept out of the engine versions' records. From v1.2's start the deck also deals v1.2's six engine-backed styles (11 teams × 12 styles). Styles refrozen at 7cbb24f from Stockvishy's next connection after 21:45 UTC: opponents' formes the styles don't know (e.g. Sinistcha-Masterpiece) now play as their base species instead of falling back to a random move. The choices themselves are unchanged. Refrozen at 3e88bd7 from 03:50 UTC Dec 21: an opponent's Mega Floette no longer breaks the opponent model (before, it made the style fall back to a random move). From Dec 21 (the owner): one combo at a time, 10 games at once, 250 games per combo; a combo that loses 126 games before 250 is marked unviable and dropped. |
| **1.2** | 2026-12-20 21:31 – now | Stockvishy, Stockvish 1.0 | `f732bc5` | **306-197** in 503 games · ladder rating 1618<br>arm greedy: 162-133<br>arm lookahead: 29-11<br>arm minimax: 34-12<br>arm aggressive: 35-9<br>arm cautious: 23-13<br>arm erratic: 23-19 | The six play styles backed by the engine: each runs the 2 s search (team preview 2.4 s) with the Reg M-D value network and human policy, an adaptive prior (ad) and a memory of opponents met before (sets, picks and leads by name; kept local), and picks from the search's result in its style's character. greedy is the 1.1 candidate plus memory and the adaptive prior; rotation of all 11 of our teams (teams/showdown-teams.txt), one team × style pair dealt per game from a shuffled deck; Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, or as soon as decided when obvious. Plays in one deck with the pilot campaign (the owner doubled it): 11 teams × 12 styles, the teambuilder's six and these six, dealt evenly, about 167 games per team × style pair each, about 22,000 games in all. From Dec 21 (the owner): one team × style combo at a time, 10 games at once, 250 games per combo, then the next combo; a combo that loses 126 games before 250 is marked unviable and dropped. |
| **1.1** | 2026-12-20 17:10 – now | Stockvishy | `1f312c4` | **176-167** in 343 games · ladder rating 1492<br>arm A: 84-84<br>arm B: 92-83 | A/B test, one arm drawn at random per game: A = eng:800:cts (the 1.0 player, the control); B = the candidate: 2 s search (team preview 2.4 s) with the Reg M-D value network (weather and terrain turns) and the Reg M-D human policy, playing the search's likeliest move (pick=max) instead of drawing from its mixed strategy; Team S for Stockvishy's first run; from its second run, a rotation of all 11 of our teams (teams/showdown-teams.txt), one dealt per game from a shuffled deck; Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request; from Stockvishy's second run, an obvious move (the only legal choice, a search at least 95% sure of one choice, or a decided game) is sent as soon as the engine decides. The plateau rule (switch after 100 games without a new high) was dropped on Dec 20. |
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
| 50 | 2026-12-20 17:14 | 1.1 A | Stockvishy | **Win** | 6 | 1293 → 1319 | 1306 | Kingambit, Ceruledge, Raichu, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731959895) · [file](replays/battle-gen9championsvgc2026regmd-2731959895.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959895.log) |
| 51 | 2026-12-20 17:14 | 1.1 A | Stockvishy | **Win** | 2 | 1249 → 1271 | 1211 | Glimmora, Staraptor | Gallade, Torkoal, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731959945) · [file](replays/battle-gen9championsvgc2026regmd-2731959945.html) · [log](logs/battle-gen9championsvgc2026regmd-2731959945.log) |
| 52 | 2026-12-20 17:14 | 1.1 A | Stockvishy | **Win** | 8 | 1271 → 1293 | 1235 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960052) · [file](replays/battle-gen9championsvgc2026regmd-2731960052.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960052.log) |
| 53 | 2026-12-20 17:15 | 1.1 A | Stockvishy | **Win** | 4 | 1339 → 1356 | 1282 | Kingambit, Staraptor, Glimmora, Ceruledge | Blaziken, Farigiraf, Kingambit, Latios | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960483) · [file](replays/battle-gen9championsvgc2026regmd-2731960483.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960483.log) |
| 54 | 2026-12-20 17:15 | 1.1 A | Stockvishy | **Win** | 9 | 1319 → 1339 | 1323 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Latias, Primarina, Heatran, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960580) · [file](replays/battle-gen9championsvgc2026regmd-2731960580.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960580.log) |
| 55 | 2026-12-20 17:16 | 1.1 B | Stockvishy | **Win** | 6 | 1426 → 1444 | 1397 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Excadrill, Staraptor, Gholdengo, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960608) · [file](replays/battle-gen9championsvgc2026regmd-2731960608.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960608.log) |
| 56 | 2026-12-20 17:16 | 1.1 A | Stockvishy | **Win** | 4 | 1380 → 1403 | 1430 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Armarouge, Indeedee-F, Dondozo, Tatsugiri-Droopy | [file](replays/battle-gen9championsvgc2026regmd-2731960736-wn1vnfnr0hglcry9hf6vlp5hk553suspw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960736-wn1vnfnr0hglcry9hf6vlp5hk553suspw.log) |
| 57 | 2026-12-20 17:16 | 1.1 B | Stockvishy | **Win** | 5 | 1356 → 1380 | 1422 | Kingambit, Staraptor, Glimmora, Ninetales-Alola | Blaziken, Farigiraf, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960820) · [file](replays/battle-gen9championsvgc2026regmd-2731960820.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960820.log) |
| 58 | 2026-12-20 17:17 | 1.1 A | Stockvishy | **Win** | 6 | 1403 → 1426 | 1451 | Glimmora, Kingambit, Ninetales-Alola | Sneasler, Gengar, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731960998) · [file](replays/battle-gen9championsvgc2026regmd-2731960998.html) · [log](logs/battle-gen9championsvgc2026regmd-2731960998.log) |
| 59 | 2026-12-20 17:17 | 1.1 B | Stockvishy | **Win** | 7 | 1444 → 1462 | 1402 | Ninetales-Alola, Ceruledge, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961038) · [file](replays/battle-gen9championsvgc2026regmd-2731961038.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961038.log) |
| 60 | 2026-12-20 17:17 | 1.1 B | Stockvishy | Loss | 8 | 1448 → 1422 | 1343 | Glimmora, Kingambit, Ninetales-Alola, Staraptor | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961127) · [file](replays/battle-gen9championsvgc2026regmd-2731961127.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961127.log) |
| 61 | 2026-12-20 17:17 | 1.1 B | Stockvishy | Loss | 5 | 1462 → 1448 | 1574 | Glimmora, Ceruledge, Staraptor, Kingambit | Kingambit, Sneasler, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961172) · [file](replays/battle-gen9championsvgc2026regmd-2731961172.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961172.log) |
| 62 | 2026-12-20 17:17 | 1.1 A | Stockvishy | Loss | 6 | 1422 → 1402 | 1397 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Excadrill, Staraptor, Tyranitar, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961238) · [file](replays/battle-gen9championsvgc2026regmd-2731961238.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961238.log) |
| 63 | 2026-12-20 17:19 | 1.1 B | Stockvishy | **Win** | 11 | 1419 → 1446 | 1499 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Regidrago, Rillaboom, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961719) · [file](replays/battle-gen9championsvgc2026regmd-2731961719.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961719.log) |
| 64 | 2026-12-20 17:19 | 1.1 A | Stockvishy | **Win** | 11 | 1402 → 1419 | 1344 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Heatran, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731961874) · [file](replays/battle-gen9championsvgc2026regmd-2731961874.html) · [log](logs/battle-gen9championsvgc2026regmd-2731961874.log) |
| 65 | 2026-12-20 17:20 | 1.1 B | Stockvishy | **Win** | 5 | 1446 → 1471 | 1514 | Ninetales-Alola, Glimmora, Staraptor | Heatran, Regidrago, Basculegion, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962088) · [file](replays/battle-gen9championsvgc2026regmd-2731962088.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962088.log) |
| 66 | 2026-12-20 17:20 | 1.1 B | Stockvishy | **Win** | 7 | 1471 → 1492 | 1443 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Staraptor, Gholdengo, Excadrill, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962127) · [file](replays/battle-gen9championsvgc2026regmd-2731962127.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962127.log) |
| 67 | 2026-12-20 17:20 | 1.1 A | Stockvishy | Loss | 8 | 1490 → 1471 | 1542 | Ninetales-Alola, Kingambit, Staraptor, Glimmora | Gengar, Raichu, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962409) · [file](replays/battle-gen9championsvgc2026regmd-2731962409.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962409.log) |
| 68 | 2026-12-20 17:21 | 1.1 A | Stockvishy | **Win** | 7 | 1492 → 1508 | 1420 | Kingambit, Staraptor, Ceruledge, Glimmora | Blaziken, Farigiraf, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962667) · [file](replays/battle-gen9championsvgc2026regmd-2731962667.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962667.log) |
| 69 | 2026-12-20 17:21 | 1.1 B | Stockvishy | **Win** | 8 | 1448 → 1473 | 1505 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Gholdengo, Raichu, Incineroar, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962687) · [file](replays/battle-gen9championsvgc2026regmd-2731962687.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962687.log) |
| 70 | 2026-12-20 17:22 | 1.1 B | Stockvishy | Loss | 5 | 1508 → 1490 | 1551 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Floette-Eternal, Sneasler, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731962888) · [file](replays/battle-gen9championsvgc2026regmd-2731962888.html) · [log](logs/battle-gen9championsvgc2026regmd-2731962888.log) |
| 71 | 2026-12-20 17:22 | 1.1 B | Stockvishy | Loss | 5 | 1471 → 1448 | 1422 | Glimmora, Raichu, Ceruledge, Staraptor | Raichu, Kommo-o | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963047) · [file](replays/battle-gen9championsvgc2026regmd-2731963047.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963047.log) |
| 72 | 2026-12-20 17:22 | 1.1 A | Stockvishy | Loss | 6 | 1473 → 1450 | 1420 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Heatran, Staraptor, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963061) · [file](replays/battle-gen9championsvgc2026regmd-2731963061.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963061.log) |
| 73 | 2026-12-20 17:23 | 1.1 A | Stockvishy | Loss | 5 | 1435 → 1416 | 1454 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Tyranitar, Excadrill, Gholdengo, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963209) · [file](replays/battle-gen9championsvgc2026regmd-2731963209.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963209.log) |
| 74 | 2026-12-20 17:23 | 1.1 A | Stockvishy | Loss | 10 | 1450 → 1435 | 1495 | Ninetales-Alola, Kingambit, Staraptor, Glimmora | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963258) · [file](replays/battle-gen9championsvgc2026regmd-2731963258.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963258.log) |
| 75 | 2026-12-20 17:24 | 1.1 B | Stockvishy | **Win** | 5 | 1421 → 1443 | 1451 | Glimmora, Raichu, Ninetales-Alola, Ceruledge | Gardevoir, Indeedee-F, Sneasler, Rotom-Heat | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963786) · [file](replays/battle-gen9championsvgc2026regmd-2731963786.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963786.log) |
| 76 | 2026-12-20 17:24 | 1.1 B | Stockvishy | Loss | 6 | 1416 → 1404 | 1530 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Regidrago, Gholdengo, Raichu, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963858) · [file](replays/battle-gen9championsvgc2026regmd-2731963858.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963858.log) |
| 77 | 2026-12-20 17:25 | 1.1 A | Stockvishy | Loss | 5 | 1404 → 1390 | 1496 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Excadrill, Staraptor, Tyranitar, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731963937) · [file](replays/battle-gen9championsvgc2026regmd-2731963937.html) · [log](logs/battle-gen9championsvgc2026regmd-2731963937.log) |
| 78 | 2026-12-20 17:26 | 1.1 A | Stockvishy | **Win** | 6 | 1390 → 1421 | 1554 | Raichu, Staraptor, Ceruledge | Raichu, Heatran, Gholdengo, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731964289) · [file](replays/battle-gen9championsvgc2026regmd-2731964289.html) · [log](logs/battle-gen9championsvgc2026regmd-2731964289.log) |
| 79 | 2026-12-20 17:27 | 1.1 B | Stockvishy | Loss | 4 | 1451 → 1429 | 1422 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Heatran, Staraptor, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731964713) · [file](replays/battle-gen9championsvgc2026regmd-2731964713.html) · [log](logs/battle-gen9championsvgc2026regmd-2731964713.log) |
| 80 | 2026-12-20 17:27 | 1.1 B | Stockvishy | **Win** | 6 | 1443 → 1459 | 1363 | Glimmora, Raichu, Kingambit, Ceruledge | Grimmsnarl, Archaludon, Farigiraf, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731964780) · [file](replays/battle-gen9championsvgc2026regmd-2731964780.html) · [log](logs/battle-gen9championsvgc2026regmd-2731964780.log) |
| 81 | 2026-12-20 17:27 | 1.1 A | Stockvishy | Loss | 9 | 1459 → 1439 | 1465 | Ninetales-Alola, Kingambit, Staraptor, Raichu | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731964817) · [file](replays/battle-gen9championsvgc2026regmd-2731964817.html) · [log](logs/battle-gen9championsvgc2026regmd-2731964817.log) |
| 82 | 2026-12-20 17:27 | 1.1 A | Stockvishy | Loss | 7 | 1464 → 1451 | 1564 | Ninetales-Alola, Ceruledge, Raichu, Glimmora | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731964936) · [file](replays/battle-gen9championsvgc2026regmd-2731964936.html) · [log](logs/battle-gen9championsvgc2026regmd-2731964936.log) |
| 83 | 2026-12-20 17:27 | 1.1 B | Stockvishy | **Win** | 5 | 1439 → 1464 | 1533 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Charizard, Regidrago, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965037) · [file](replays/battle-gen9championsvgc2026regmd-2731965037.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965037.log) |
| 84 | 2026-12-20 17:28 | 1.1 B | Stockvishy | **Win** | 6 | 1429 → 1457 | 1572 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Whimsicott, Heatran, Regidrago, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965176) · [file](replays/battle-gen9championsvgc2026regmd-2731965176.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965176.log) |
| 85 | 2026-12-20 17:29 | 1.1 A | Stockvishy | **Win** | 7 | 1508 → 1519 | 1331 | Glimmora, Ceruledge, Staraptor, Ninetales-Alola | Heatran, Regieleki, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965511) · [file](replays/battle-gen9championsvgc2026regmd-2731965511.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965511.log) |
| 86 | 2026-12-20 17:29 | 1.1 B | Stockvishy | **Win** | 7 | 1457 → 1473 | 1382 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965600) · [file](replays/battle-gen9championsvgc2026regmd-2731965600.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965600.log) |
| 87 | 2026-12-20 17:29 | 1.1 B | Stockvishy | Loss | 8 | 1501 → 1486 | 1558 | Glimmora, Kingambit, Staraptor, Ceruledge | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965613) · [file](replays/battle-gen9championsvgc2026regmd-2731965613.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965613.log) |
| 88 | 2026-12-20 17:30 | 1.1 B | Stockvishy | **Win** | 5 | 1473 → 1501 | 1610 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Camerupt, Farigiraf, Kingambit, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731965873) · [file](replays/battle-gen9championsvgc2026regmd-2731965873.html) · [log](logs/battle-gen9championsvgc2026regmd-2731965873.log) |
| 89 | 2026-12-20 17:30 | 1.1 B | Stockvishy | **Win** | 7 | 1486 → 1500 | 1387 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Heatran, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966008) · [file](replays/battle-gen9championsvgc2026regmd-2731966008.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966008.log) |
| 90 | 2026-12-20 17:30 | 1.1 B | Stockvishy | Loss | 7 | 1500 → 1480 | 1538 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966109) · [file](replays/battle-gen9championsvgc2026regmd-2731966109.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966109.log) |
| 91 | 2026-12-20 17:31 | 1.1 A | Stockvishy | **Win** | 7 | 1480 → 1508 | 1588 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Heatran, Basculegion, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966256) · [file](replays/battle-gen9championsvgc2026regmd-2731966256.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966256.log) |
| 92 | 2026-12-20 17:32 | 1.1 B | Stockvishy | **Win** | 8 | 1556 → 1573 | 1525 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Milotic, Staraptor, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966785) · [file](replays/battle-gen9championsvgc2026regmd-2731966785.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966785.log) |
| 93 | 2026-12-20 17:32 | 1.1 A | Stockvishy | Loss | 6 | 1541 → 1528 | 1590 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Gholdengo, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966823) · [file](replays/battle-gen9championsvgc2026regmd-2731966823.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966823.log) |
| 94 | 2026-12-20 17:32 | 1.1 B | Stockvishy | **Win** | 6 | 1519 → 1541 | 1556 | Glimmora, Raichu, Ceruledge | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731966854) · [file](replays/battle-gen9championsvgc2026regmd-2731966854.html) · [log](logs/battle-gen9championsvgc2026regmd-2731966854.log) |
| 95 | 2026-12-20 17:33 | 1.1 A | Stockvishy | **Win** | 8 | 1528 → 1556 | 1622 | Raichu, Kingambit, Glimmora | Regidrago, Gholdengo, Raichu, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731967082) · [file](replays/battle-gen9championsvgc2026regmd-2731967082.html) · [log](logs/battle-gen9championsvgc2026regmd-2731967082.log) |
| 96 | 2026-12-20 17:34 | 1.1 A | Stockvishy | **Win** | 9 | 1551 → 1570 | 1538 | Raichu, Ceruledge, Ninetales-Alola, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731967523) · [file](replays/battle-gen9championsvgc2026regmd-2731967523.html) · [log](logs/battle-gen9championsvgc2026regmd-2731967523.log) |
| 97 | 2026-12-20 17:34 | 1.1 B | Stockvishy | Loss | 6 | 1570 → 1554 | 1678 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Gholdengo, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731967602) · [file](replays/battle-gen9championsvgc2026regmd-2731967602.html) · [log](logs/battle-gen9championsvgc2026regmd-2731967602.log) |
| 98 | 2026-12-20 17:34 | 1.1 B | Stockvishy | Loss | 6 | 1573 → 1551 | 1530 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Pelipper, Archaludon, Basculegion, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731967744) · [file](replays/battle-gen9championsvgc2026regmd-2731967744.html) · [log](logs/battle-gen9championsvgc2026regmd-2731967744.log) |
| 99 | 2026-12-20 17:35 | 1.1 B | Stockvishy | **Win** | 8 | 1547 → 1576 | 1638 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Gholdengo, Raichu, Regidrago, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731967919) · [file](replays/battle-gen9championsvgc2026regmd-2731967919.html) · [log](logs/battle-gen9championsvgc2026regmd-2731967919.log) |
| 100 | 2026-12-20 17:35 | 1.1 B | Stockvishy | Loss | 3 | 1554 → 1547 | 1811 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Metagross, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731968074) · [file](replays/battle-gen9championsvgc2026regmd-2731968074.html) · [log](logs/battle-gen9championsvgc2026regmd-2731968074.log) |
| 101 | 2026-12-20 17:35 | 1.1 B | Stockvishy | Loss | 7 | 1621 → 1592 | 1465 | Glimmora, Staraptor, Ninetales-Alola, Kingambit | Pelipper, Grimmsnarl, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731968100) · [file](replays/battle-gen9championsvgc2026regmd-2731968100.html) · [log](logs/battle-gen9championsvgc2026regmd-2731968100.log) |
| 102 | 2026-12-20 17:36 | 1.1 B | Stockvishy | **Win** | 10 | 1596 → 1621 | 1665 | Glimmora, Ceruledge, Kingambit, Staraptor | Basculegion, Raichu, Floette-Eternal, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731968266) · [file](replays/battle-gen9championsvgc2026regmd-2731968266.html) · [log](logs/battle-gen9championsvgc2026regmd-2731968266.log) |
| 103 | 2026-12-20 17:36 | 1.1 A | Stockvishy | **Win** | 8 | 1576 → 1596 | 1575 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731968504) · [file](replays/battle-gen9championsvgc2026regmd-2731968504.html) · [log](logs/battle-gen9championsvgc2026regmd-2731968504.log) |
| 104 | 2026-12-20 17:37 | 1.1 B | Stockvishy | **Win** | 6 | 1592 → 1615 | 1678 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Gholdengo, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731968702) · [file](replays/battle-gen9championsvgc2026regmd-2731968702.html) · [log](logs/battle-gen9championsvgc2026regmd-2731968702.log) |
| 105 | 2026-12-20 17:38 | 1.1 B | Stockvishy | **Win** | 7 | 1573 → 1590 | 1509 | Ninetales-Alola, Raichu, Staraptor, Glimmora | Swampert, Archaludon, Pelipper, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969058) · [file](replays/battle-gen9championsvgc2026regmd-2731969058.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969058.log) |
| 106 | 2026-12-20 17:38 | 1.1 A | Stockvishy | **Win** | 6 | 1590 → 1606 | 1523 | Glimmora, Raichu, Ceruledge, Kingambit | Gardevoir, Indeedee-F, Talonflame, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969072) · [file](replays/battle-gen9championsvgc2026regmd-2731969072.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969072.log) |
| 107 | 2026-12-20 17:38 | 1.1 B | Stockvishy | Loss | 6 | 1615 → 1596 | 1613 | Glimmora, Kingambit, Staraptor, Ceruledge | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969175) · [file](replays/battle-gen9championsvgc2026regmd-2731969175.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969175.log) |
| 108 | 2026-12-20 17:39 | 1.1 A | Stockvishy | Loss | 8 | 1596 → 1573 | 1536 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Whimsicott, Garchomp, Charizard, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969680) · [file](replays/battle-gen9championsvgc2026regmd-2731969680.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969680.log) |
| 109 | 2026-12-20 17:40 | 1.1 A | Stockvishy | Loss | 5 | 1588 → 1562 | 1472 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Heatran, Staraptor, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969832-4ijizayf144q0mhlkqq6eqc4hou70zapw) · [file](replays/battle-gen9championsvgc2026regmd-2731969832.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969832.log) |
| 110 | 2026-12-20 17:40 | 1.1 A | Stockvishy | Loss | 6 | 1606 → 1588 | 1645 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Raichu, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731969927) · [file](replays/battle-gen9championsvgc2026regmd-2731969927.html) · [log](logs/battle-gen9championsvgc2026regmd-2731969927.log) |
| 111 | 2026-12-20 17:41 | 1.1 B | Stockvishy | Loss | 8 | 1539 → 1516 | 1485 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Raichu, Basculegion, Sneasler, Sylveon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731970149) · [file](replays/battle-gen9championsvgc2026regmd-2731970149.html) · [log](logs/battle-gen9championsvgc2026regmd-2731970149.log) |
| 112 | 2026-12-20 17:41 | 1.1 A | Stockvishy | Loss | 6 | 1562 → 1551 | 1731 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Indeedee-F, Sneasler, Salamence, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731970407) · [file](replays/battle-gen9championsvgc2026regmd-2731970407.html) · [log](logs/battle-gen9championsvgc2026regmd-2731970407.log) |
| 113 | 2026-12-20 17:42 | 1.1 B | Stockvishy | Loss | 6 | 1551 → 1539 | 1671 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Whimsicott, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731970482) · [file](replays/battle-gen9championsvgc2026regmd-2731970482.html) · [log](logs/battle-gen9championsvgc2026regmd-2731970482.log) |
| 114 | 2026-12-20 17:43 | 1.1 B | Stockvishy | Loss | 4 | 1472 → 1456 | 1483 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Tyranitar, Staraptor, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731970899) · [file](replays/battle-gen9championsvgc2026regmd-2731970899.html) · [log](logs/battle-gen9championsvgc2026regmd-2731970899.log) |
| 115 | 2026-12-20 17:43 | 1.1 A | Stockvishy | Loss | 7 | 1516 → 1498 | 1555 | Ninetales-Alola, Staraptor, Ceruledge, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971118) · [file](replays/battle-gen9championsvgc2026regmd-2731971118.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971118.log) |
| 116 | 2026-12-20 17:43 | 1.1 A | Stockvishy | **Win** | 6 | 1456 → 1487 | 1701 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Raichu, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971177) · [file](replays/battle-gen9championsvgc2026regmd-2731971177.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971177.log) |
| 117 | 2026-12-20 17:44 | 1.1 A | Stockvishy | Loss | 5 | 1498 → 1472 | 1398 | Glimmora, Kingambit, Ceruledge, Staraptor | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971282) · [file](replays/battle-gen9championsvgc2026regmd-2731971282.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971282.log) |
| 118 | 2026-12-20 17:44 | 1.1 A | Stockvishy | Loss | 5 | 1506 → 1489 | 1548 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Tyranitar, Staraptor, Excadrill, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971502) · [file](replays/battle-gen9championsvgc2026regmd-2731971502.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971502.log) |
| 119 | 2026-12-20 17:45 | 1.1 A | Stockvishy | **Win** | 6 | 1487 → 1496 | 1269 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Sneasler, Gengar, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971716) · [file](replays/battle-gen9championsvgc2026regmd-2731971716.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971716.log) |
| 120 | 2026-12-20 17:45 | 1.1 B | Stockvishy | Loss | 4 | 1520 → 1506 | 1634 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Heatran, Staraptor, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971728) · [file](replays/battle-gen9championsvgc2026regmd-2731971728.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971728.log) |
| 121 | 2026-12-20 17:45 | 1.1 B | Stockvishy | **Win** | 9 | 1496 → 1520 | 1560 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Garchomp, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731971854) · [file](replays/battle-gen9championsvgc2026regmd-2731971854.html) · [log](logs/battle-gen9championsvgc2026regmd-2731971854.log) |
| 122 | 2026-12-20 17:46 | 1.1 B | Stockvishy | Loss | 9 | 1472 → 1463 | 1628 | Glimmora, Raichu, Ceruledge, Kingambit | Gholdengo, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972063) · [file](replays/battle-gen9championsvgc2026regmd-2731972063.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972063.log) |
| 123 | 2026-12-20 17:47 | 1.1 A | Stockvishy | Loss | 6 | 1404 → 1392 | 1558 | Glimmora, Raichu, Ninetales-Alola, Staraptor | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972363) · [file](replays/battle-gen9championsvgc2026regmd-2731972363.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972363.log) |
| 124 | 2026-12-20 17:47 | 1.1 A | Stockvishy | Loss | 4 | 1489 → 1472 | 1560 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Armarouge, Indeedee-F, Raichu, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972387) · [file](replays/battle-gen9championsvgc2026regmd-2731972387.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972387.log) |
| 125 | 2026-12-20 17:47 | 1.1 B | Stockvishy | Loss | 6 | 1463 → 1442 | 1439 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972561) · [file](replays/battle-gen9championsvgc2026regmd-2731972561.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972561.log) |
| 126 | 2026-12-20 17:48 | 1.1 B | Stockvishy | Loss | 3 | 1422 → 1404 | 1454 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Primarina, Indeedee-F, Armarouge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972727) · [file](replays/battle-gen9championsvgc2026regmd-2731972727.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972727.log) |
| 127 | 2026-12-20 17:48 | 1.1 A | Stockvishy | Loss | 5 | 1442 → 1422 | 1447 | Ninetales-Alola, Kingambit, Staraptor, Glimmora | Raichu, Kommo-o, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972744) · [file](replays/battle-gen9championsvgc2026regmd-2731972744.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972744.log) |
| 128 | 2026-12-20 17:48 | 1.1 A | Stockvishy | **Win** | 8 | 1358 → 1376 | 1328 | Ninetales-Alola, Kingambit, Raichu, Glimmora | Grimmsnarl, Archaludon, Metagross, Politoed | [file](replays/battle-gen9championsvgc2026regmd-2731972908-pm7sog53jenekjbljbtpaavlwbi4dvipw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972908-pm7sog53jenekjbljbtpaavlwbi4dvipw.log) |
| 129 | 2026-12-20 17:48 | 1.1 B | Stockvishy | Loss | 4 | 1392 → 1379 | 1516 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Heatran, Staraptor, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731972982) · [file](replays/battle-gen9championsvgc2026regmd-2731972982.html) · [log](logs/battle-gen9championsvgc2026regmd-2731972982.log) |
| 130 | 2026-12-20 17:49 | 1.1 A | Stockvishy | Loss | 3 | 1379 → 1358 | 1358 | Glimmora, Staraptor, Raichu, Kingambit | Indeedee-F, Armarouge, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2731973224-xlqr7sghrfuxfai1i7t7o7jguh00njlpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731973224-xlqr7sghrfuxfai1i7t7o7jguh00njlpw.log) |
| 131 | 2026-12-20 17:50 | 1.1 A | Stockvishy | Loss | 4 | 1376 → 1362 | 1490 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Primarina, Indeedee-F, Armarouge, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731973670) · [file](replays/battle-gen9championsvgc2026regmd-2731973670.html) · [log](logs/battle-gen9championsvgc2026regmd-2731973670.log) |
| 132 | 2026-12-20 17:50 | 1.1 B | Stockvishy | **Win** | 6 | 1366 → 1385 | 1353 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Talonflame, Garchomp, Indeedee-F, Gardevoir | [file](replays/battle-gen9championsvgc2026regmd-2731973755-cdbxqlsf6tjjrytr9laxyi7xlh1uxkhpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731973755-cdbxqlsf6tjjrytr9laxyi7xlh1uxkhpw.log) |
| 133 | 2026-12-20 17:50 | 1.1 A | Stockvishy | Loss | 8 | 1362 → 1348 | 1470 | Glimmora, Raichu, Ceruledge, Staraptor | Raichu, Kommo-o, Gengar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731973881) · [file](replays/battle-gen9championsvgc2026regmd-2731973881.html) · [log](logs/battle-gen9championsvgc2026regmd-2731973881.log) |
| 134 | 2026-12-20 17:51 | 1.1 B | Stockvishy | **Win** | 10 | 1348 → 1366 | 1320 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Sneasler, Kingambit, Regidrago, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731974019) · [file](replays/battle-gen9championsvgc2026regmd-2731974019.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974019.log) |
| 135 | 2026-12-20 17:51 | 1.1 B | Stockvishy | **Win** | 7 | 1367 → 1386 | 1354 | Glimmora, Kingambit, Staraptor, Raichu | Primarina, Excadrill, Tyranitar, Volcarona | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731974080) · [file](replays/battle-gen9championsvgc2026regmd-2731974080.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974080.log) |
| 136 | 2026-12-20 17:51 | 1.1 B | Stockvishy | Loss | 7 | 1386 → 1363 | 1330 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Kingambit, Raichu, Dragapult, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2731974233-7a89yapfittmkcm2cfejs2l2yt70nw4pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974233-7a89yapfittmkcm2cfejs2l2yt70nw4pw.log) |
| 137 | 2026-12-20 17:52 | 1.1 A | Stockvishy | Loss | 4 | 1385 → 1367 | 1422 | Ninetales-Alola, Kingambit, Staraptor, Glimmora | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731974434) · [file](replays/battle-gen9championsvgc2026regmd-2731974434.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974434.log) |
| 138 | 2026-12-20 17:52 | 1.1 B | Stockvishy | Loss | 6 | 1363 → 1341 | 1329 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Salamence, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731974547) · [file](replays/battle-gen9championsvgc2026regmd-2731974547.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974547.log) |
| 139 | 2026-12-20 17:53 | 1.1 B | Stockvishy | **Win** | 9 | 1341 → 1364 | 1386 | Ninetales-Alola, Ceruledge, Glimmora, Staraptor | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731974773) · [file](replays/battle-gen9championsvgc2026regmd-2731974773.html) · [log](logs/battle-gen9championsvgc2026regmd-2731974773.log) |
| 140 | 2026-12-20 17:54 | 1.1 B | Stockvishy | **Win** | 5 | 1364 → 1376 | 1212 | Glimmora, Ceruledge, Staraptor | Regieleki, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975056) · [file](replays/battle-gen9championsvgc2026regmd-2731975056.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975056.log) |
| 141 | 2026-12-20 17:54 | 1.1 A | Stockvishy | **Win** | 4 | 1376 → 1390 | 1262 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Charizard, Whimsicott, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975091) · [file](replays/battle-gen9championsvgc2026regmd-2731975091.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975091.log) |
| 142 | 2026-12-20 17:54 | 1.1 A | Stockvishy | Loss | 5 | 1376 → 1350 | 1265 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Milotic, Raichu, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975138) · [file](replays/battle-gen9championsvgc2026regmd-2731975138.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975138.log) |
| 143 | 2026-12-20 17:54 | 1.1 B | Stockvishy | **Win** | 8 | 1369 → 1381 | 1222 | Glimmora, Ceruledge, Staraptor, Kingambit | Registeel, Rillaboom, Indeedee, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975302) · [file](replays/battle-gen9championsvgc2026regmd-2731975302.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975302.log) |
| 144 | 2026-12-20 17:55 | 1.1 A | Stockvishy | Loss | 11 | 1390 → 1369 | 1380 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975456) · [file](replays/battle-gen9championsvgc2026regmd-2731975456.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975456.log) |
| 145 | 2026-12-20 17:55 | 1.1 B | Stockvishy | **Win** | 5 | 1363 → 1376 | 1239 | Glimmora, Raichu | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975683) · [file](replays/battle-gen9championsvgc2026regmd-2731975683.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975683.log) |
| 146 | 2026-12-20 17:56 | 1.1 A | Stockvishy | Loss | 5 | 1381 → 1363 | 1409 | Ninetales-Alola, Kingambit, Glimmora, Staraptor | Froslass, Kingambit, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731975972) · [file](replays/battle-gen9championsvgc2026regmd-2731975972.html) · [log](logs/battle-gen9championsvgc2026regmd-2731975972.log) |
| 147 | 2026-12-20 17:56 | 1.1 B | Stockvishy | **Win** | 6 | 1390 → 1414 | 1462 | Glimmora, Raichu, Ceruledge, Ninetales-Alola | Primarina, Whimsicott, Raichu, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2731976171-llpt3a9ueocd0ukysc97do10v9ecln0pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731976171-llpt3a9ueocd0ukysc97do10v9ecln0pw.log) |
| 148 | 2026-12-20 17:57 | 1.1 A | Stockvishy | Loss | 7 | 1350 → 1328 | 1317 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731976268) · [file](replays/battle-gen9championsvgc2026regmd-2731976268.html) · [log](logs/battle-gen9championsvgc2026regmd-2731976268.log) |
| 149 | 2026-12-20 17:57 | 1.1 A | Stockvishy | **Win** | 3 | 1352 → 1371 | 1331 | Raichu, Ceruledge, Kingambit | Farigiraf, Rillaboom, Charizard | [file](replays/battle-gen9championsvgc2026regmd-2731976287-ddnirpxb08ethcnl22d0j864oxt1r71pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731976287-ddnirpxb08ethcnl22d0j864oxt1r71pw.log) |
| 150 | 2026-12-20 17:57 | 1.1 B | Stockvishy | **Win** | 6 | 1328 → 1352 | 1398 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731976548) · [file](replays/battle-gen9championsvgc2026regmd-2731976548.html) · [log](logs/battle-gen9championsvgc2026regmd-2731976548.log) |
| 151 | 2026-12-20 17:58 | 1.1 B | Stockvishy | **Win** | 8 | 1371 → 1390 | 1351 | Ninetales-Alola, Ceruledge, Glimmora, Staraptor | Heatran, Rillaboom, Staraptor, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731976696) · [file](replays/battle-gen9championsvgc2026regmd-2731976696.html) · [log](logs/battle-gen9championsvgc2026regmd-2731976696.log) |
| 152 | 2026-12-20 17:59 | 1.1 A | Stockvishy | **Win** | 9 | 1421 → 1447 | 1516 | Glimmora, Staraptor, Ninetales-Alola, Kingambit | Swampert, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977094) · [file](replays/battle-gen9championsvgc2026regmd-2731977094.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977094.log) |
| 153 | 2026-12-20 17:59 | 1.1 B | Stockvishy | **Win** | 10 | 1431 → 1454 | 1475 | Glimmora, Raichu, Ceruledge | Raichu, Kommo-o, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977214) · [file](replays/battle-gen9championsvgc2026regmd-2731977214.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977214.log) |
| 154 | 2026-12-20 17:59 | 1.1 A | Stockvishy | **Win** | 5 | 1414 → 1431 | 1353 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Raichu, Rillaboom, Arcanine-Hisui, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977242) · [file](replays/battle-gen9championsvgc2026regmd-2731977242.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977242.log) |
| 155 | 2026-12-20 18:00 | 1.1 B | Stockvishy | Loss | 6 | 1459 → 1442 | 1523 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977407) · [file](replays/battle-gen9championsvgc2026regmd-2731977407.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977407.log) |
| 156 | 2026-12-20 18:00 | 1.1 B | Stockvishy | **Win** | 5 | 1454 → 1472 | 1415 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Heatran, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977435) · [file](replays/battle-gen9championsvgc2026regmd-2731977435.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977435.log) |
| 157 | 2026-12-20 18:00 | 1.1 B | Stockvishy | Loss | 4 | 1472 → 1459 | 1606 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Salamence, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977645) · [file](replays/battle-gen9championsvgc2026regmd-2731977645.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977645.log) |
| 158 | 2026-12-20 18:01 | 1.1 A | Stockvishy | Loss | 7 | 1442 → 1421 | 1420 | Ninetales-Alola, Kingambit, Glimmora, Staraptor | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731977931) · [file](replays/battle-gen9championsvgc2026regmd-2731977931.html) · [log](logs/battle-gen9championsvgc2026regmd-2731977931.log) |
| 159 | 2026-12-20 18:01 | 1.1 A | Stockvishy | **Win** | 9 | 1461 → 1486 | 1531 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Staraptor, Gholdengo, Excadrill, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978062) · [file](replays/battle-gen9championsvgc2026regmd-2731978062.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978062.log) |
| 160 | 2026-12-20 18:02 | 1.1 B | Stockvishy | Loss | 4 | 1447 → 1425 | 1420 | Glimmora, Kingambit, Staraptor, Ceruledge | Froslass, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978158) · [file](replays/battle-gen9championsvgc2026regmd-2731978158.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978158.log) |
| 161 | 2026-12-20 18:02 | 1.1 A | Stockvishy | **Win** | 5 | 1425 → 1446 | 1446 | Ninetales-Alola, Raichu | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978209) · [file](replays/battle-gen9championsvgc2026regmd-2731978209.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978209.log) |
| 162 | 2026-12-20 18:02 | 1.1 A | Stockvishy | **Win** | 7 | 1446 → 1461 | 1359 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Heatran, Rillaboom, Sneasler, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978292) · [file](replays/battle-gen9championsvgc2026regmd-2731978292.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978292.log) |
| 163 | 2026-12-20 18:02 | 1.1 A | Stockvishy | **Win** | 4 | 1486 → 1499 | 1353 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Primarina, Dragapult, Raichu, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2731978372-c71f7d9gmkwwbwtf8f4n5w6uji0kfwgpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978372-c71f7d9gmkwwbwtf8f4n5w6uji0kfwgpw.log) |
| 164 | 2026-12-20 18:03 | 1.1 B | Stockvishy | Loss | 7 | 1487 → 1476 | 1677 | Glimmora, Raichu, Ceruledge, Ninetales-Alola | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978811) · [file](replays/battle-gen9championsvgc2026regmd-2731978811.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978811.log) |
| 165 | 2026-12-20 18:04 | 1.1 A | Stockvishy | Loss | 9 | 1499 → 1469 | 1315 | Ninetales-Alola, Glimmora, Ceruledge, Raichu | Basculegion-F, Pelipper, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731978909) · [file](replays/battle-gen9championsvgc2026regmd-2731978909.html) · [log](logs/battle-gen9championsvgc2026regmd-2731978909.log) |
| 166 | 2026-12-20 18:04 | 1.1 B | Stockvishy | Loss | 6 | 1476 → 1459 | 1517 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Tyranitar, Excadrill, Gholdengo, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731979034) · [file](replays/battle-gen9championsvgc2026regmd-2731979034.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979034.log) |
| 167 | 2026-12-20 18:04 | 1.1 A | Stockvishy | **Win** | 7 | 1469 → 1487 | 1426 | Glimmora, Kingambit, Ceruledge, Staraptor | Froslass, Kingambit, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731979179) · [file](replays/battle-gen9championsvgc2026regmd-2731979179.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979179.log) |
| 168 | 2026-12-20 18:05 | 1.1 B | Stockvishy | Loss | 5 | 1434 → 1422 | 1581 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Heatran, Staraptor, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731979315) · [file](replays/battle-gen9championsvgc2026regmd-2731979315.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979315.log) |
| 169 | 2026-12-20 18:05 | 1.1 A | Stockvishy | Loss | 8 | 1459 → 1434 | 1372 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731979543) · [file](replays/battle-gen9championsvgc2026regmd-2731979543.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979543.log) |
| 170 | 2026-12-20 18:06 | 1.1 A | Stockvishy | **Win** | 5 | 1422 → 1448 | 1550 | Raichu, Kingambit, Ninetales-Alola, Staraptor | Tyranitar, Staraptor, Excadrill, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731979613) · [file](replays/battle-gen9championsvgc2026regmd-2731979613.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979613.log) |
| 171 | 2026-12-20 18:06 | 1.1 A | Stockvishy | Loss | 7 | 1460 → 1432 | 1315 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Kingambit, Raichu, Dragapult, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2731979827-8qu9mvbyjsb8xkdwan01g9xjj3b9r8opw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731979827-8qu9mvbyjsb8xkdwan01g9xjj3b9r8opw.log) |
| 172 | 2026-12-20 18:07 | 1.1 A | Stockvishy | **Win** | 8 | 1448 → 1460 | 1299 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Sneasler, Gengar, Regidrago, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980151) · [file](replays/battle-gen9championsvgc2026regmd-2731980151.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980151.log) |
| 173 | 2026-12-20 18:07 | 1.1 B | Stockvishy | **Win** | 6 | 1432 → 1452 | 1426 | Kingambit, Ceruledge, Glimmora, Staraptor | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980212) · [file](replays/battle-gen9championsvgc2026regmd-2731980212.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980212.log) |
| 174 | 2026-12-20 18:08 | 1.1 B | Stockvishy | Loss | 7 | 1452 → 1427 | 1358 | Ninetales-Alola, Kingambit, Raichu, Staraptor | Raichu, Kommo-o, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980455) · [file](replays/battle-gen9championsvgc2026regmd-2731980455.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980455.log) |
| 175 | 2026-12-20 18:08 | 1.1 B | Stockvishy | **Win** | 10 | 1501 → 1514 | 1368 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Milotic, Incineroar, Rillaboom, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980547) · [file](replays/battle-gen9championsvgc2026regmd-2731980547.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980547.log) |
| 176 | 2026-12-20 18:08 | 1.1 A | Stockvishy | **Win** | 7 | 1427 → 1445 | 1388 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Salamence, Rillaboom, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980631) · [file](replays/battle-gen9championsvgc2026regmd-2731980631.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980631.log) |
| 177 | 2026-12-20 18:08 | 1.1 A | Stockvishy | **Win** | 6 | 1463 → 1488 | 1497 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Swampert, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731980644) · [file](replays/battle-gen9championsvgc2026regmd-2731980644.html) · [log](logs/battle-gen9championsvgc2026regmd-2731980644.log) |
| 178 | 2026-12-20 18:10 | 1.1 B | Stockvishy | **Win** | 7 | 1445 → 1463 | 1405 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Heatran, Sneasler, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981227) · [file](replays/battle-gen9championsvgc2026regmd-2731981227.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981227.log) |
| 179 | 2026-12-20 18:10 | 1.1 A | Stockvishy | **Win** | 6 | 1488 → 1501 | 1364 | Ninetales-Alola, Raichu, Ceruledge, Staraptor | Charizard, Whimsicott, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981422) · [file](replays/battle-gen9championsvgc2026regmd-2731981422.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981422.log) |
| 180 | 2026-12-20 18:10 | 1.1 A | Stockvishy | **Win** | 9 | 1514 → 1539 | 1605 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Raichu, Sylveon, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981503) · [file](replays/battle-gen9championsvgc2026regmd-2731981503.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981503.log) |
| 181 | 2026-12-20 18:11 | 1.1 B | Stockvishy | Loss | 8 | 1547 → 1527 | 1528 | Glimmora, Raichu, Staraptor, Ninetales-Alola | Swampert, Archaludon, Pelipper, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981563) · [file](replays/battle-gen9championsvgc2026regmd-2731981563.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981563.log) |
| 182 | 2026-12-20 18:11 | 1.1 A | Stockvishy | Loss | 7 | 1558 → 1547 | 1723 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Gholdengo, Raichu, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981693) · [file](replays/battle-gen9championsvgc2026regmd-2731981693.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981693.log) |
| 183 | 2026-12-20 18:11 | 1.1 B | Stockvishy | **Win** | 4 | 1539 → 1558 | 1522 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Regidrago, Sneasler, Gengar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981818) · [file](replays/battle-gen9championsvgc2026regmd-2731981818.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981818.log) |
| 184 | 2026-12-20 18:12 | 1.1 B | Stockvishy | **Win** | 4 | 1547 → 1570 | 1601 | Ninetales-Alola, Raichu | Regidrago, Sneasler, Farigiraf, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731981942) · [file](replays/battle-gen9championsvgc2026regmd-2731981942.html) · [log](logs/battle-gen9championsvgc2026regmd-2731981942.log) |
| 185 | 2026-12-20 18:12 | 1.1 B | Stockvishy | **Win** | 8 | 1546 → 1576 | 1717 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Gholdengo, Incineroar, Regidrago, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731982127) · [file](replays/battle-gen9championsvgc2026regmd-2731982127.html) · [log](logs/battle-gen9championsvgc2026regmd-2731982127.log) |
| 186 | 2026-12-20 18:12 | 1.1 B | Stockvishy | Loss | 3 | 1570 → 1547 | 1520 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Primarina, Indeedee-F, Armarouge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731982176) · [file](replays/battle-gen9championsvgc2026regmd-2731982176.html) · [log](logs/battle-gen9championsvgc2026regmd-2731982176.log) |
| 187 | 2026-12-20 18:13 | 1.1 A | Stockvishy | **Win** | 7 | 1527 → 1546 | 1541 | Ninetales-Alola, Ceruledge, Kingambit, Staraptor | Whimsicott, Glimmora, Kingambit, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731982459) · [file](replays/battle-gen9championsvgc2026regmd-2731982459.html) · [log](logs/battle-gen9championsvgc2026regmd-2731982459.log) |
| 188 | 2026-12-20 18:13 | 1.1 A | Stockvishy | **Win** | 3 | 1576 → 1587 | 1409 | Raichu, Kingambit | Excadrill, Regieleki, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731982561) · [file](replays/battle-gen9championsvgc2026regmd-2731982561.html) · [log](logs/battle-gen9championsvgc2026regmd-2731982561.log) |
| 189 | 2026-12-20 18:13 | 1.1 A | Stockvishy | **Win** | 5 | 1587 → 1612 | 1682 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Raichu, Volcarona, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731982636) · [file](replays/battle-gen9championsvgc2026regmd-2731982636.html) · [log](logs/battle-gen9championsvgc2026regmd-2731982636.log) |
| 190 | 2026-12-20 18:16 | 1.1 B | Stockvishy | Loss | 5 | 1591 → 1576 | 1727 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Heatran, Basculegion, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731983471) · [file](replays/battle-gen9championsvgc2026regmd-2731983471.html) · [log](logs/battle-gen9championsvgc2026regmd-2731983471.log) |
| 191 | 2026-12-20 18:16 | 1.1 A | Stockvishy | **Win** | 6 | 1549 → 1570 | 1573 | Regidrago, Indeedee-F, Sneasler, Kingambit | Excadrill, Staraptor, Milotic, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731983486) · [file](replays/battle-gen9championsvgc2026regmd-2731983486.html) · [log](logs/battle-gen9championsvgc2026regmd-2731983486.log) |
| 192 | 2026-12-20 18:16 | 1.1 B | Stockvishy | Loss | 8 | 1612 → 1591 | 1600 | Farigiraf, Sneasler, Kingambit, Dragonite | Basculegion, Floette-Eternal, Kingambit, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731983512) · [file](replays/battle-gen9championsvgc2026regmd-2731983512.html) · [log](logs/battle-gen9championsvgc2026regmd-2731983512.log) |
| 193 | 2026-12-20 18:17 | 1.1 A | Stockvishy | Loss | 6 | 1570 → 1549 | 1552 | Raichu, Heatran, Salamence, Gholdengo | Primarina, Armarouge, Indeedee-F, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731983909) · [file](replays/battle-gen9championsvgc2026regmd-2731983909.html) · [log](logs/battle-gen9championsvgc2026regmd-2731983909.log) |
| 194 | 2026-12-20 18:17 | 1.1 A | Stockvishy | Loss | 5 | 1576 → 1549 | 1458 | Kingambit, Sneasler, Dragonite, Basculegion | Froslass, Kingambit, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984087) · [file](replays/battle-gen9championsvgc2026regmd-2731984087.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984087.log) |
| 195 | 2026-12-20 18:17 | 1.1 B | Stockvishy | Loss | 5 | 1549 → 1534 | 1701 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Gholdengo, Raichu, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984170) · [file](replays/battle-gen9championsvgc2026regmd-2731984170.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984170.log) |
| 196 | 2026-12-20 18:17 | 1.1 B | Stockvishy | Loss | 7 | 1534 → 1515 | 1562 | Annihilape, Arcanine-Hisui, Salamence, Kingambit | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984203) · [file](replays/battle-gen9championsvgc2026regmd-2731984203.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984203.log) |
| 197 | 2026-12-20 18:19 | 1.1 A | Stockvishy | **Win** | 8 | 1502 → 1531 | 1637 | Floette-Eternal, Rillaboom, Sneasler, Basculegion | Staraptor, Heatran, Regidrago, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984667) · [file](replays/battle-gen9championsvgc2026regmd-2731984667.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984667.log) |
| 198 | 2026-12-20 18:19 | 1.1 B | Stockvishy | Loss | 6 | 1515 → 1502 | 1645 | Froslass, Heatran, Garchomp, Regieleki | Regidrago, Whimsicott, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984795) · [file](replays/battle-gen9championsvgc2026regmd-2731984795.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984795.log) |
| 199 | 2026-12-20 18:19 | 1.1 A | Stockvishy | Loss | 5 | 1511 → 1497 | 1652 | Dragonite, Sneasler, Rillaboom, Basculegion | Rillaboom, Gengar, Raichu, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731984943) · [file](replays/battle-gen9championsvgc2026regmd-2731984943.html) · [log](logs/battle-gen9championsvgc2026regmd-2731984943.log) |
| 200 | 2026-12-20 18:20 | 1.1 A | Stockvishy | Loss | 6 | 1531 → 1511 | 1526 | Tyranitar, Sneasler, Excadrill, Rillaboom | Rillaboom, Farigiraf, Camerupt, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985326) · [file](replays/battle-gen9championsvgc2026regmd-2731985326.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985326.log) |
| 201 | 2026-12-20 18:20 | 1.1 B | Stockvishy | **Win** | 5 | 1511 → 1537 | 1588 | Gardevoir, Indeedee-F, Regidrago | Heatran, Basculegion, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985345) · [file](replays/battle-gen9championsvgc2026regmd-2731985345.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985345.log) |
| 202 | 2026-12-20 18:21 | 1.1 A | Stockvishy | **Win** | 5 | 1488 → 1512 | 1589 | Salamence, Annihilape | Excadrill, Staraptor, Gholdengo, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985440) · [file](replays/battle-gen9championsvgc2026regmd-2731985440.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985440.log) |
| 203 | 2026-12-20 18:21 | 1.1 A | Stockvishy | **Win** | 7 | 1497 → 1511 | 1391 | Indeedee-F, Dragonite, Basculegion, Sneasler | Regidrago, Garchomp, Kingambit, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985532) · [file](replays/battle-gen9championsvgc2026regmd-2731985532.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985532.log) |
| 204 | 2026-12-20 18:21 | 1.1 B | Stockvishy | Loss | 5 | 1537 → 1510 | 1418 | Indeedee-F, Sneasler, Charizard, Regidrago | Salamence, Sneasler, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985722) · [file](replays/battle-gen9championsvgc2026regmd-2731985722.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985722.log) |
| 205 | 2026-12-20 18:21 | 1.1 B | Stockvishy | Loss | 5 | 1512 → 1499 | 1598 | Raichu, Sneasler, Gholdengo, Rillaboom | Staraptor, Gholdengo, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985768) · [file](replays/battle-gen9championsvgc2026regmd-2731985768.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985768.log) |
| 206 | 2026-12-20 18:22 | 1.1 B | Stockvishy | Loss | 5 | 1510 → 1488 | 1470 | Ninetales-Alola, Kingambit, Glimmora, Staraptor | Froslass, Kingambit, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731985856) · [file](replays/battle-gen9championsvgc2026regmd-2731985856.html) · [log](logs/battle-gen9championsvgc2026regmd-2731985856.log) |
| 207 | 2026-12-20 18:22 | 1.1 B | Stockvishy | **Win** | 5 | 1495 → 1516 | 1554 | Regieleki, Garchomp, Froslass, Rillaboom | Tyranitar, Sinistcha, Gholdengo, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986086) · [file](replays/battle-gen9championsvgc2026regmd-2731986086.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986086.log) |
| 208 | 2026-12-20 18:23 | 1.1 A | Stockvishy | **Win** | 6 | 1499 → 1516 | 1444 | Floette-Eternal, Incineroar, Sneasler, Basculegion | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986328) · [file](replays/battle-gen9championsvgc2026regmd-2731986328.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986328.log) |
| 209 | 2026-12-20 18:23 | 1.1 A | Stockvishy | Loss | 7 | 1569 → 1545 | 1512 | Volcarona, Sneasler, Dragonite, Basculegion | Swampert, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986463) · [file](replays/battle-gen9championsvgc2026regmd-2731986463.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986463.log) |
| 210 | 2026-12-20 18:24 | 1.1 B | Stockvishy | Loss | 6 | 1516 → 1495 | 1502 | Milotic, Sneasler, Basculegion, Rillaboom | Froslass, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986610) · [file](replays/battle-gen9championsvgc2026regmd-2731986610.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986610.log) |
| 211 | 2026-12-20 18:24 | 1.1 B | Stockvishy | **Win** | 4 | 1516 → 1531 | 1426 | Gholdengo, Sneasler, Tyranitar | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986778) · [file](replays/battle-gen9championsvgc2026regmd-2731986778.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986778.log) |
| 212 | 2026-12-20 18:24 | 1.1 B | Stockvishy | **Win** | 5 | 1513 → 1539 | 1629 | Salamence, Annihilape, Arcanine-Hisui, Kingambit | Froslass, Staraptor, Kingambit, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986899) · [file](replays/battle-gen9championsvgc2026regmd-2731986899.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986899.log) |
| 213 | 2026-12-20 18:24 | 1.1 B | Stockvishy | Loss | 6 | 1531 → 1513 | 1559 | Dragonite, Basculegion, Sneasler, Milotic | Whimsicott, Glimmora, Metagross, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731986905) · [file](replays/battle-gen9championsvgc2026regmd-2731986905.html) · [log](logs/battle-gen9championsvgc2026regmd-2731986905.log) |
| 214 | 2026-12-20 18:25 | 1.1 B | Stockvishy | **Win** | 6 | 1539 → 1569 | 1661 | Froslass, Regieleki, Garchomp, Rillaboom | Basculegion, Whimsicott, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731987037) · [file](replays/battle-gen9championsvgc2026regmd-2731987037.html) · [log](logs/battle-gen9championsvgc2026regmd-2731987037.log) |
| 215 | 2026-12-20 18:26 | 1.1 B | Stockvishy | **Win** | 11 | 1560 → 1574 | 1492 | Charizard, Indeedee-F, Sneasler, Regidrago | Tyranitar, Excadrill, Gholdengo, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731987574) · [file](replays/battle-gen9championsvgc2026regmd-2731987574.html) · [log](logs/battle-gen9championsvgc2026regmd-2731987574.log) |
| 216 | 2026-12-20 18:26 | 1.1 A | Stockvishy | Loss | 5 | 1545 → 1533 | 1689 | Tyranitar, Excadrill, Sneasler, Salamence | Whimsicott, Regidrago, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731987645) · [file](replays/battle-gen9championsvgc2026regmd-2731987645.html) · [log](logs/battle-gen9championsvgc2026regmd-2731987645.log) |
| 217 | 2026-12-20 18:27 | 1.1 A | Stockvishy | **Win** | 12 | 1574 → 1587 | 1502 | Rillaboom, Sneasler, Garchomp, Basculegion | Milotic, Gholdengo, Excadrill, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731987703) · [file](replays/battle-gen9championsvgc2026regmd-2731987703.html) · [log](logs/battle-gen9championsvgc2026regmd-2731987703.log) |
| 218 | 2026-12-20 18:28 | 1.1 B | Stockvishy | **Win** | 13 | 1533 → 1560 | 1696 | Ninetales-Alola, Staraptor, Kingambit, Glimmora | Heatran, Staraptor, Regidrago, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731988121) · [file](replays/battle-gen9championsvgc2026regmd-2731988121.html) · [log](logs/battle-gen9championsvgc2026regmd-2731988121.log) |
| 219 | 2026-12-20 18:29 | 1.1 B | Stockvishy | **Win** | 6 | 1581 → 1593 | 1459 | Incineroar, Sneasler, Regidrago, Gardevoir | Swampert, Pelipper, Archaludon, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731988612) · [file](replays/battle-gen9championsvgc2026regmd-2731988612.html) · [log](logs/battle-gen9championsvgc2026regmd-2731988612.log) |
| 220 | 2026-12-20 18:30 | 1.1 B | Stockvishy | **Win** | 4 | 1593 → 1609 | 1523 | Rillaboom, Gholdengo | Registeel, Grimmsnarl, Garchomp, Latias | [file](replays/battle-gen9championsvgc2026regmd-2731988851-ooqgnmvcjtfasg16jcfwhgdqkj8ia42pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731988851-ooqgnmvcjtfasg16jcfwhgdqkj8ia42pw.log) |
| 221 | 2026-12-20 18:30 | 1.1 A | Stockvishy | Loss | 5 | 1587 → 1581 | 1888 | Basculegion, Dragonite, Sneasler, Kingambit | Regidrago, Garchomp, Metagross, Sinistcha-Masterpiece | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989016) · [file](replays/battle-gen9championsvgc2026regmd-2731989016.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989016.log) |
| 222 | 2026-12-20 18:31 | 1.1 A | Stockvishy | Loss | 7 | 1609 → 1584 | 1518 | Basculegion, Dragonite, Kingambit, Sneasler | Pelipper, Basculegion-F, Archaludon, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989231) · [file](replays/battle-gen9championsvgc2026regmd-2731989231.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989231.log) |
| 223 | 2026-12-20 18:31 | 1.1 A | Stockvishy | Loss | 7 | 1563 → 1544 | 1600 | Salamence, Annihilape, Arcanine-Hisui, Kingambit | Regidrago, Ninetales-Alola, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989248) · [file](replays/battle-gen9championsvgc2026regmd-2731989248.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989248.log) |
| 224 | 2026-12-20 18:31 | 1.1 B | Stockvishy | **Win** | 9 | 1536 → 1563 | 1668 | Indeedee-F, Sneasler, Regidrago, Charizard | Incineroar, Sneasler, Farigiraf, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989291) · [file](replays/battle-gen9championsvgc2026regmd-2731989291.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989291.log) |
| 225 | 2026-12-20 18:31 | 1.1 A | Stockvishy | Loss | 5 | 1584 → 1561 | 1524 | Heatran, Gholdengo, Salamence, Sneasler | Kingambit, Salamence, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989385) · [file](replays/battle-gen9championsvgc2026regmd-2731989385.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989385.log) |
| 226 | 2026-12-20 18:31 | 1.1 A | Stockvishy | Loss | 7 | 1561 → 1536 | 1475 | Indeedee-F, Regidrago, Gengar, Sneasler | Regieleki, Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989485) · [file](replays/battle-gen9championsvgc2026regmd-2731989485.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989485.log) |
| 227 | 2026-12-20 18:32 | 1.1 A | Stockvishy | Loss | 5 | 1530 → 1515 | 1574 | Farigiraf, Dragonite, Basculegion, Sneasler | Staraptor, Gholdengo, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989600) · [file](replays/battle-gen9championsvgc2026regmd-2731989600.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989600.log) |
| 228 | 2026-12-20 18:32 | 1.1 B | Stockvishy | Loss | 7 | 1544 → 1530 | 1648 | Regieleki, Garchomp, Froslass, Rillaboom | Heatran, Rillaboom, Basculegion, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989793) · [file](replays/battle-gen9championsvgc2026regmd-2731989793.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989793.log) |
| 229 | 2026-12-20 18:32 | 1.1 A | Stockvishy | Loss | 6 | 1557 → 1543 | 1593 | Milotic, Dragonite, Basculegion, Sneasler | Staraptor, Whimsicott, Gholdengo, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731989863) · [file](replays/battle-gen9championsvgc2026regmd-2731989863.html) · [log](logs/battle-gen9championsvgc2026regmd-2731989863.log) |
| 230 | 2026-12-20 18:33 | 1.1 A | Stockvishy | **Win** | 5 | 1515 → 1536 | 1526 | Tyranitar, Excadrill, Rillaboom, Sneasler | Kingambit, Garchomp, Metagross, Glimmora | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990022) · [file](replays/battle-gen9championsvgc2026regmd-2731990022.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990022.log) |
| 231 | 2026-12-20 18:33 | 1.1 B | Stockvishy | **Win** | 7 | 1528 → 1557 | 1626 | Kingambit, Sneasler, Dragonite, Basculegion | Floette-Eternal, Basculegion, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990110) · [file](replays/battle-gen9championsvgc2026regmd-2731990110.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990110.log) |
| 232 | 2026-12-20 18:33 | 1.1 B | Stockvishy | **Win** | 5 | 1536 → 1557 | 1558 | Incineroar, Sneasler, Rillaboom, Garchomp | Froslass, Kingambit, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990212) · [file](replays/battle-gen9championsvgc2026regmd-2731990212.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990212.log) |
| 233 | 2026-12-20 18:34 | 1.1 A | Stockvishy | Loss | 9 | 1543 → 1528 | 1635 | Raichu, Ceruledge, Kingambit, Glimmora | Heatran, Raichu, Basculegion, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990332) · [file](replays/battle-gen9championsvgc2026regmd-2731990332.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990332.log) |
| 234 | 2026-12-20 18:34 | 1.1 A | Stockvishy | Loss | 10 | 1592 → 1577 | 1660 | Regidrago, Gengar, Incineroar, Sneasler | Gholdengo, Heatran, Staraptor, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990437) · [file](replays/battle-gen9championsvgc2026regmd-2731990437.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990437.log) |
| 235 | 2026-12-20 18:34 | 1.1 A | Stockvishy | **Win** | 11 | 1557 → 1575 | 1527 | Farigiraf, Kingambit, Dragonite, Basculegion | Sneasler, Froslass, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990523) · [file](replays/battle-gen9championsvgc2026regmd-2731990523.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990523.log) |
| 236 | 2026-12-20 18:35 | 1.1 B | Stockvishy | **Win** | 7 | 1575 → 1592 | 1516 | Charizard, Indeedee-F, Regidrago, Sneasler | Indeedee-F, Runerigus, Heatran, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990720) · [file](replays/battle-gen9championsvgc2026regmd-2731990720.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990720.log) |
| 237 | 2026-12-20 18:35 | 1.1 A | Stockvishy | **Win** | 8 | 1577 → 1604 | 1697 | Floette-Eternal, Rillaboom, Sneasler, Basculegion | Heatran, Basculegion, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731990772) · [file](replays/battle-gen9championsvgc2026regmd-2731990772.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990772.log) |
| 238 | 2026-12-20 18:35 | 1.1 A | Stockvishy | Loss | 5 | 1604 → 1576 | 1452 | Kingambit, Indeedee-F, Dragonite, Basculegion | Weavile, Incineroar, Staraptor, Sinistcha | [file](replays/battle-gen9championsvgc2026regmd-2731990996-4j09l07bv2asgbtw7iqsf62ajdo34q0pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731990996-4j09l07bv2asgbtw7iqsf62ajdo34q0pw.log) |
| 239 | 2026-12-20 18:36 | 1.1 A | Stockvishy | Loss | 6 | 1576 → 1564 | 1687 | Raichu, Staraptor, Ceruledge, Glimmora | Raichu, Primarina, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991106) · [file](replays/battle-gen9championsvgc2026regmd-2731991106.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991106.log) |
| 240 | 2026-12-20 18:36 | 1.1 B | Stockvishy | Loss | 4 | 1564 → 1546 | 1607 | Froslass, Regieleki, Garchomp, Rillaboom | Primarina, Armarouge, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991327) · [file](replays/battle-gen9championsvgc2026regmd-2731991327.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991327.log) |
| 241 | 2026-12-20 18:36 | 1.1 B | Stockvishy | Loss | 5 | 1546 → 1535 | 1675 | Dragonite, Rillaboom, Basculegion, Sneasler | Whimsicott, Regidrago, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991343) · [file](replays/battle-gen9championsvgc2026regmd-2731991343.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991343.log) |
| 242 | 2026-12-20 18:37 | 1.1 B | Stockvishy | Loss | 7 | 1535 → 1517 | 1553 | Tyranitar, Excadrill, Sneasler, Rillaboom | Basculegion, Incineroar, Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991853) · [file](replays/battle-gen9championsvgc2026regmd-2731991853.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991853.log) |
| 243 | 2026-12-20 18:38 | 1.1 A | Stockvishy | **Win** | 11 | 1554 → 1567 | 1420 | Raichu, Sneasler, Rillaboom, Heatran | Tyranitar, Excadrill, Gholdengo, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991897) · [file](replays/battle-gen9championsvgc2026regmd-2731991897.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991897.log) |
| 244 | 2026-12-20 18:38 | 1.1 A | Stockvishy | **Win** | 4 | 1494 → 1525 | 1735 | Gholdengo, Rillaboom, Kingambit | Volcarona, Raichu, Basculegion, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731991908) · [file](replays/battle-gen9championsvgc2026regmd-2731991908.html) · [log](logs/battle-gen9championsvgc2026regmd-2731991908.log) |
| 245 | 2026-12-20 18:38 | 1.1 A | Stockvishy | Loss | 4 | 1517 → 1494 | 1456 | Kingambit, Indeedee-F, Basculegion, Dragonite | Grimmsnarl, Staraptor, Incineroar, Sinistcha | [file](replays/battle-gen9championsvgc2026regmd-2731992042-98pg2kklta2aac86y0dvi7fuve64ldhpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731992042-98pg2kklta2aac86y0dvi7fuve64ldhpw.log) |
| 246 | 2026-12-20 18:39 | 1.1 B | Stockvishy | Loss | 9 | 1596 → 1565 | 1412 | Sneasler, Rillaboom, Tyranitar, Excadrill | Swampert, Pelipper, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731992386) · [file](replays/battle-gen9championsvgc2026regmd-2731992386.html) · [log](logs/battle-gen9championsvgc2026regmd-2731992386.log) |
| 247 | 2026-12-20 18:39 | 1.1 A | Stockvishy | **Win** | 13 | 1525 → 1554 | 1697 | Floette-Eternal, Basculegion, Sneasler, Rillaboom | Rillaboom, Heatran, Basculegion, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731992393) · [file](replays/battle-gen9championsvgc2026regmd-2731992393.html) · [log](logs/battle-gen9championsvgc2026regmd-2731992393.log) |
| 248 | 2026-12-20 18:40 | 1.1 A | Stockvishy | **Win** | 11 | 1550 → 1576 | 1666 | Gardevoir, Incineroar, Gengar, Sneasler | Primarina, Armarouge, Salamence, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731992851) · [file](replays/battle-gen9championsvgc2026regmd-2731992851.html) · [log](logs/battle-gen9championsvgc2026regmd-2731992851.log) |
| 249 | 2026-12-20 18:40 | 1.1 A | Stockvishy | **Win** | 6 | 1567 → 1596 | 1667 | Dragonite, Sneasler, Rillaboom, Basculegion | Rillaboom, Gengar, Raichu, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731993013) · [file](replays/battle-gen9championsvgc2026regmd-2731993013.html) · [log](logs/battle-gen9championsvgc2026regmd-2731993013.log) |
| 250 | 2026-12-20 18:41 | 1.1 B | Stockvishy | Loss | 8 | 1565 → 1550 | 1656 | Annihilape, Gholdengo, Kingambit, Arcanine-Hisui | Delphox, Kingambit, Sylveon, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731993389) · [file](replays/battle-gen9championsvgc2026regmd-2731993389.html) · [log](logs/battle-gen9championsvgc2026regmd-2731993389.log) |
| 251 | 2026-12-20 18:42 | 1.1 B | Stockvishy | **Win** | 6 | 1609 → 1633 | 1715 | Charizard, Whimsicott, Kingambit | Heatran, Farigiraf, Whimsicott, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731993557) · [file](replays/battle-gen9championsvgc2026regmd-2731993557.html) · [log](logs/battle-gen9championsvgc2026regmd-2731993557.log) |
| 252 | 2026-12-20 18:42 | 1.1 B | Stockvishy | **Win** | 7 | 1576 → 1609 | 1851 | Raichu, Heatran, Salamence, Gholdengo | Metagross, Dragonite, Regidrago, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731993722) · [file](replays/battle-gen9championsvgc2026regmd-2731993722.html) · [log](logs/battle-gen9championsvgc2026regmd-2731993722.log) |
| 253 | 2026-12-20 18:43 | 1.1 A | Stockvishy | **Win** | 8 | 1582 → 1594 | 1434 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Regidrago, Dondozo, Tatsugiri | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731993891) · [file](replays/battle-gen9championsvgc2026regmd-2731993891.html) · [log](logs/battle-gen9championsvgc2026regmd-2731993891.log) |
| 254 | 2026-12-20 18:43 | 1.1 A | Stockvishy | Loss | 5 | 1642 → 1623 | 1688 | Farigiraf, Dragonite, Sneasler, Basculegion | Primarina, Raichu, Gengar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731994033) · [file](replays/battle-gen9championsvgc2026regmd-2731994033.html) · [log](logs/battle-gen9championsvgc2026regmd-2731994033.log) |
| 255 | 2026-12-20 18:44 | 1.1 A | Stockvishy | **Win** | 10 | 1633 → 1642 | 1408 | Froslass, Heatran, Regieleki, Rillaboom | Meowscarada, Heatran, Indeedee-F, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731994344) · [file](replays/battle-gen9championsvgc2026regmd-2731994344.html) · [log](logs/battle-gen9championsvgc2026regmd-2731994344.log) |
| 256 | 2026-12-20 18:44 | 1.1 A | Stockvishy | Loss | 7 | 1598 → 1582 | 1643 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Regidrago, Rillaboom, Heatran, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731994452) · [file](replays/battle-gen9championsvgc2026regmd-2731994452.html) · [log](logs/battle-gen9championsvgc2026regmd-2731994452.log) |
| 257 | 2026-12-20 18:44 | 1.1 A | Stockvishy | Loss | 6 | 1623 → 1598 | 1545 | Farigiraf, Basculegion, Dragonite, Kingambit | Farigiraf, Sneasler, Torkoal, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731994547) · [file](replays/battle-gen9championsvgc2026regmd-2731994547.html) · [log](logs/battle-gen9championsvgc2026regmd-2731994547.log) |
| 258 | 2026-12-20 18:45 | 1.1 B | Stockvishy | **Win** | 7 | 1570 → 1597 | 1684 | Milotic, Dragonite, Basculegion, Rillaboom | Ninetales-Alola, Staraptor, Farigiraf, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731994704) · [file](replays/battle-gen9championsvgc2026regmd-2731994704.html) · [log](logs/battle-gen9championsvgc2026regmd-2731994704.log) |
| 259 | 2026-12-20 18:46 | 1.1 B | Stockvishy | Loss | 7 | 1594 → 1570 | 1516 | Sneasler, Rillaboom, Salamence, Excadrill | Annihilape, Dragapult, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995097) · [file](replays/battle-gen9championsvgc2026regmd-2731995097.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995097.log) |
| 260 | 2026-12-20 18:46 | 1.1 B | Stockvishy | **Win** | 6 | 1567 → 1595 | 1676 | Charizard, Indeedee-F, Regidrago, Sneasler | Primarina, Gengar, Incineroar, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995109) · [file](replays/battle-gen9championsvgc2026regmd-2731995109.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995109.log) |
| 261 | 2026-12-20 18:46 | 1.1 A | Stockvishy | Loss | 5 | 1597 → 1567 | 1417 | Basculegion, Garchomp, Floette-Eternal, Rillaboom | Meowscarada, Heatran, Indeedee-F, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995394) · [file](replays/battle-gen9championsvgc2026regmd-2731995394.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995394.log) |
| 262 | 2026-12-20 18:47 | 1.1 A | Stockvishy | **Win** | 6 | 1595 → 1618 | 1677 | Salamence, Rillaboom, Arcanine-Hisui, Annihilape | Whimsicott, Regidrago, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995427) · [file](replays/battle-gen9championsvgc2026regmd-2731995427.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995427.log) |
| 263 | 2026-12-20 18:47 | 1.1 B | Stockvishy | **Win** | 7 | 1631 → 1650 | 1610 | Glimmora, Kingambit, Staraptor, Ceruledge | Primarina, Rillaboom, Incineroar, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995565) · [file](replays/battle-gen9championsvgc2026regmd-2731995565.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995565.log) |
| 264 | 2026-12-20 18:47 | 1.1 B | Stockvishy | **Win** | 8 | 1618 → 1631 | 1488 | Rillaboom, Heatran, Sneasler, Raichu | Weavile, Sylveon, Staraptor, Grimmsnarl | [file](replays/battle-gen9championsvgc2026regmd-2731995618-iotu0n46jud5t57n1jr5cw92e71rlc9pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995618-iotu0n46jud5t57n1jr5cw92e71rlc9pw.log) |
| 265 | 2026-12-20 18:48 | 1.1 B | Stockvishy | Loss | 14 | 1650 → 1632 | 1689 | Farigiraf, Dragonite, Sneasler, Basculegion | Incineroar, Regidrago, Charizard, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731995890) · [file](replays/battle-gen9championsvgc2026regmd-2731995890.html) · [log](logs/battle-gen9championsvgc2026regmd-2731995890.log) |
| 266 | 2026-12-20 18:48 | 1.1 B | Stockvishy | Loss | 5 | 1611 → 1591 | 1627 | Regieleki, Garchomp, Froslass, Heatran | Heatran, Primarina, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996087) · [file](replays/battle-gen9championsvgc2026regmd-2731996087.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996087.log) |
| 267 | 2026-12-20 18:49 | 1.1 B | Stockvishy | Loss | 5 | 1632 → 1611 | 1606 | Regidrago, Whimsicott, Charizard, Sneasler | Armarouge, Sneasler, Indeedee-F, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996341) · [file](replays/battle-gen9championsvgc2026regmd-2731996341.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996341.log) |
| 268 | 2026-12-20 18:49 | 1.1 B | Stockvishy | Loss | 7 | 1573 → 1557 | 1594 | Raichu, Heatran, Salamence, Gholdengo | Staraptor, Incineroar, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996393) · [file](replays/battle-gen9championsvgc2026regmd-2731996393.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996393.log) |
| 269 | 2026-12-20 18:49 | 1.1 A | Stockvishy | Loss | 5 | 1557 → 1541 | 1628 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Heatran, Staraptor, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996488) · [file](replays/battle-gen9championsvgc2026regmd-2731996488.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996488.log) |
| 270 | 2026-12-20 18:50 | 1.1 A | Stockvishy | Loss | 9 | 1591 → 1573 | 1627 | Dragonite, Basculegion, Milotic, Sneasler | Whimsicott, Glimmora, Garchomp, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996662) · [file](replays/battle-gen9championsvgc2026regmd-2731996662.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996662.log) |
| 271 | 2026-12-20 18:50 | 1.1 A | Stockvishy | Loss | 8 | 1541 → 1528 | 1637 | Regidrago, Sneasler, Gengar, Incineroar | Floette-Eternal, Volcarona, Raichu, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731996849) · [file](replays/battle-gen9championsvgc2026regmd-2731996849.html) · [log](logs/battle-gen9championsvgc2026regmd-2731996849.log) |
| 272 | 2026-12-20 18:52 | 1.1 B | Stockvishy | Loss | 6 | 1528 → 1513 | 1614 | Basculegion, Sneasler, Dragonite, Kingambit | Camerupt, Farigiraf, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731997336) · [file](replays/battle-gen9championsvgc2026regmd-2731997336.html) · [log](logs/battle-gen9championsvgc2026regmd-2731997336.log) |
| 273 | 2026-12-20 18:52 | 1.1 A | Stockvishy | **Win** | 9 | 1541 → 1565 | 1616 | Rillaboom, Sneasler, Incineroar, Basculegion | Froslass, Rillaboom, Sneasler, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731997408) · [file](replays/battle-gen9championsvgc2026regmd-2731997408.html) · [log](logs/battle-gen9championsvgc2026regmd-2731997408.log) |
| 274 | 2026-12-20 18:52 | 1.1 A | Stockvishy | **Win** | 5 | 1513 → 1541 | 1661 | Tyranitar, Excadrill, Sneasler, Rillaboom | Rillaboom, Raichu, Basculegion, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731997555) · [file](replays/battle-gen9championsvgc2026regmd-2731997555.html) · [log](logs/battle-gen9championsvgc2026regmd-2731997555.log) |
| 275 | 2026-12-20 18:52 | 1.1 A | Stockvishy | Loss | 8 | 1565 → 1538 | 1414 | Basculegion, Dragonite, Kingambit, Sneasler | Swampert, Pelipper, Archaludon, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731997602) · [file](replays/battle-gen9championsvgc2026regmd-2731997602.html) · [log](logs/battle-gen9championsvgc2026regmd-2731997602.log) |
| 276 | 2026-12-20 18:53 | 1.1 A | Stockvishy | Loss | 4 | 1538 → 1510 | 1383 | Salamence, Annihilape, Gholdengo, Kingambit | Regidrago, Gholdengo, Tsareena | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731997982) · [file](replays/battle-gen9championsvgc2026regmd-2731997982.html) · [log](logs/battle-gen9championsvgc2026regmd-2731997982.log) |
| 277 | 2026-12-20 18:54 | 1.1 B | Stockvishy | **Win** | 5 | 1510 → 1526 | 1440 | Froslass, Regieleki, Garchomp, Rillaboom | Heatran, Rillaboom, Sneasler, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731998355) · [file](replays/battle-gen9championsvgc2026regmd-2731998355.html) · [log](logs/battle-gen9championsvgc2026regmd-2731998355.log) |
| 278 | 2026-12-20 18:55 | 1.1 B | Stockvishy | **Win** | 6 | 1526 → 1553 | 1625 | Farigiraf, Dragonite, Basculegion, Kingambit | Staraptor, Basculegion, Heatran, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731998491) · [file](replays/battle-gen9championsvgc2026regmd-2731998491.html) · [log](logs/battle-gen9championsvgc2026regmd-2731998491.log) |
| 279 | 2026-12-20 18:55 | 1.1 B | Stockvishy | Loss | 8 | 1530 → 1505 | 1475 | Dragonite, Sneasler, Basculegion, Milotic | Swampert, Pelipper, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731998581) · [file](replays/battle-gen9championsvgc2026regmd-2731998581.html) · [log](logs/battle-gen9championsvgc2026regmd-2731998581.log) |
| 280 | 2026-12-20 18:56 | 1.1 A | Stockvishy | Loss | 7 | 1553 → 1530 | 1494 | Tyranitar, Excadrill, Gholdengo, Sneasler | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731998934) · [file](replays/battle-gen9championsvgc2026regmd-2731998934.html) · [log](logs/battle-gen9championsvgc2026regmd-2731998934.log) |
| 281 | 2026-12-20 18:56 | 1.1 A | Stockvishy | **Win** | 8 | 1523 → 1537 | 1447 | Regidrago, Indeedee-F, Kingambit, Sneasler | Staraptor, Gholdengo, Tyranitar, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731998972) · [file](replays/battle-gen9championsvgc2026regmd-2731998972.html) · [log](logs/battle-gen9championsvgc2026regmd-2731998972.log) |
| 282 | 2026-12-20 18:57 | 1.1 B | Stockvishy | **Win** | 5 | 1505 → 1523 | 1468 | Regidrago, Sneasler, Incineroar, Gardevoir | Primarina, Incineroar, Latios, Meganium | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731999317) · [file](replays/battle-gen9championsvgc2026regmd-2731999317.html) · [log](logs/battle-gen9championsvgc2026regmd-2731999317.log) |
| 283 | 2026-12-20 18:58 | 1.1 A | Stockvishy | **Win** | 7 | 1537 → 1563 | 1591 | Ninetales-Alola, Ceruledge, Kingambit, Staraptor | Raichu, Regidrago, Incineroar, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731999625) · [file](replays/battle-gen9championsvgc2026regmd-2731999625.html) · [log](logs/battle-gen9championsvgc2026regmd-2731999625.log) |
| 284 | 2026-12-20 18:59 | 1.1 A | Stockvishy | **Win** | 6 | 1534 → 1549 | 1438 | Floette-Eternal, Rillaboom, Sneasler, Basculegion | Staraptor, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000068) · [file](replays/battle-gen9championsvgc2026regmd-2732000068.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000068.log) |
| 285 | 2026-12-20 18:59 | 1.1 A | Stockvishy | Loss | 5 | 1563 → 1553 | 1755 | Raichu, Heatran, Salamence, Gholdengo | Regidrago, Gengar, Dragonite, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000080) · [file](replays/battle-gen9championsvgc2026regmd-2732000080.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000080.log) |
| 286 | 2026-12-20 18:59 | 1.1 A | Stockvishy | Loss | 5 | 1549 → 1532 | 1649 | Volcarona, Dragonite, Kingambit, Basculegion | Whimsicott, Regidrago, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000181) · [file](replays/battle-gen9championsvgc2026regmd-2732000181.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000181.log) |
| 287 | 2026-12-20 18:59 | 1.1 A | Stockvishy | Loss | 6 | 1553 → 1534 | 1568 | Froslass, Heatran, Regieleki, Primarina | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000300) · [file](replays/battle-gen9championsvgc2026regmd-2732000300.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000300.log) |
| 288 | 2026-12-20 19:00 | 1.1 B | Stockvishy | Loss | 5 | 1532 → 1506 | 1422 | Salamence, Annihilape, Kingambit, Rillaboom | Staraptor, Regidrago, Heatran, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000426) · [file](replays/battle-gen9championsvgc2026regmd-2732000426.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000426.log) |
| 289 | 2026-12-20 19:00 | 1.1 A | Stockvishy | Loss | 9 | 1506 → 1490 | 1602 | Milotic, Dragonite, Basculegion, Rillaboom | Ninetales-Alola, Regidrago, Farigiraf, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000665) · [file](replays/battle-gen9championsvgc2026regmd-2732000665.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000665.log) |
| 290 | 2026-12-20 19:00 | 1.1 A | Stockvishy | Loss | 7 | 1490 → 1477 | 1619 | Rillaboom, Garchomp, Sneasler, Basculegion | Rillaboom, Sneasler, Talonflame, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000702) · [file](replays/battle-gen9championsvgc2026regmd-2732000702.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000702.log) |
| 291 | 2026-12-20 19:01 | 1.1 B | Stockvishy | **Win** | 9 | 1477 → 1504 | 1626 | Indeedee-F, Sneasler, Charizard, Regidrago | Raichu, Primarina, Incineroar, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732000915) · [file](replays/battle-gen9championsvgc2026regmd-2732000915.html) · [log](logs/battle-gen9championsvgc2026regmd-2732000915.log) |
| 292 | 2026-12-20 19:02 | 1.1 B | Stockvishy | **Win** | 5 | 1485 → 1500 | 1394 | Sneasler, Rillaboom, Tyranitar, Excadrill | Swampert, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732001499) · [file](replays/battle-gen9championsvgc2026regmd-2732001499.html) · [log](logs/battle-gen9championsvgc2026regmd-2732001499.log) |
| 293 | 2026-12-20 19:03 | 1.1 B | Stockvishy | **Win** | 8 | 1479 → 1507 | 1596 | Salamence, Rillaboom, Heatran, Sneasler | Farigiraf, Regidrago, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732001552) · [file](replays/battle-gen9championsvgc2026regmd-2732001552.html) · [log](logs/battle-gen9championsvgc2026regmd-2732001552.log) |
| 294 | 2026-12-20 19:03 | 1.1 B | Stockvishy | Loss | 4 | 1504 → 1479 | 1417 | Gholdengo, Arcanine-Hisui, Annihilape, Salamence | Regidrago, Heatran, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732001692) · [file](replays/battle-gen9championsvgc2026regmd-2732001692.html) · [log](logs/battle-gen9championsvgc2026regmd-2732001692.log) |
| 295 | 2026-12-20 19:04 | 1.1 A | Stockvishy | Loss | 7 | 1507 → 1485 | 1475 | Indeedee-F, Dragonite, Sneasler, Basculegion | Regidrago, Rillaboom, Kingambit, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002109) · [file](replays/battle-gen9championsvgc2026regmd-2732002109.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002109.log) |
| 296 | 2026-12-20 19:04 | 1.1 B | Stockvishy | Loss | 8 | 1513 → 1498 | 1565 | Froslass, Garchomp, Primarina, Heatran | Regidrago, Raichu, Whimsicott, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002255) · [file](replays/battle-gen9championsvgc2026regmd-2732002255.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002255.log) |
| 297 | 2026-12-20 19:04 | 1.1 A | Stockvishy | **Win** | 7 | 1500 → 1513 | 1373 | Sneasler, Gengar | Froslass, Primarina, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002273) · [file](replays/battle-gen9championsvgc2026regmd-2732002273.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002273.log) |
| 298 | 2026-12-20 19:05 | 1.1 B | Stockvishy | **Win** | 6 | 1471 → 1494 | 1519 | Volcarona, Dragonite, Kingambit | Archaludon, Pelipper, Farigiraf, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002357) · [file](replays/battle-gen9championsvgc2026regmd-2732002357.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002357.log) |
| 299 | 2026-12-20 19:05 | 1.1 B | Stockvishy | Loss | 6 | 1484 → 1471 | 1611 | Ninetales-Alola, Kingambit, Raichu, Staraptor | Raichu, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002704) · [file](replays/battle-gen9championsvgc2026regmd-2732002704.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002704.log) |
| 300 | 2026-12-20 19:06 | 1.1 A | Stockvishy | Loss | 4 | 1498 → 1484 | 1609 | Tyranitar, Excadrill, Rillaboom, Sneasler | Basculegion, Salamence, Kingambit, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732002745) · [file](replays/battle-gen9championsvgc2026regmd-2732002745.html) · [log](logs/battle-gen9championsvgc2026regmd-2732002745.log) |
| 301 | 2026-12-20 19:06 | 1.1 A | Stockvishy | **Win** | 5 | 1469 → 1499 | 1656 | Milotic, Dragonite, Rillaboom, Basculegion | Primarina, Armarouge, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003008) · [file](replays/battle-gen9championsvgc2026regmd-2732003008.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003008.log) |
| 302 | 2026-12-20 19:07 | 1.1 B | Stockvishy | Loss | 7 | 1494 → 1469 | 1404 | Volcarona, Farigiraf, Sneasler, Basculegion | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003222) · [file](replays/battle-gen9championsvgc2026regmd-2732003222.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003222.log) |
| 303 | 2026-12-20 19:07 | 1.1 A | Stockvishy | Loss | 6 | 1499 → 1487 | 1620 | Froslass, Heatran, Garchomp, Regieleki | Regidrago, Raichu, Whimsicott, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003280) · [file](replays/battle-gen9championsvgc2026regmd-2732003280.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003280.log) |
| 304 | 2026-12-20 19:07 | 1.1 B | Stockvishy | **Win** | 3 | 1497 → 1513 | 1430 | Glimmora, Raichu, Ninetales-Alola | Armarouge, Staraptor, Kingambit, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003422) · [file](replays/battle-gen9championsvgc2026regmd-2732003422.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003422.log) |
| 305 | 2026-12-20 19:08 | 1.1 A | Stockvishy | **Win** | 9 | 1487 → 1497 | 1303 | Charizard, Indeedee-F, Sneasler, Regidrago | Indeedee-F, Runerigus, Heatran, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003658) · [file](replays/battle-gen9championsvgc2026regmd-2732003658.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003658.log) |
| 306 | 2026-12-20 19:08 | 1.1 A | Stockvishy | Loss | 7 | 1513 → 1502 | 1645 | Incineroar, Sneasler, Gengar, Regidrago | Floette-Eternal, Volcarona, Basculegion, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003663) · [file](replays/battle-gen9championsvgc2026regmd-2732003663.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003663.log) |
| 307 | 2026-12-20 19:08 | 1.1 B | Stockvishy | Loss | 5 | 1541 → 1523 | 1584 | Raichu, Sneasler, Rillaboom, Heatran | Froslass, Basculegion, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732003885) · [file](replays/battle-gen9championsvgc2026regmd-2732003885.html) · [log](logs/battle-gen9championsvgc2026regmd-2732003885.log) |
| 308 | 2026-12-20 19:09 | 1.1 A | Stockvishy | **Win** | 5 | 1502 → 1520 | 1468 | Annihilape, Gholdengo, Salamence | Floette-Eternal, Incineroar, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004112) · [file](replays/battle-gen9championsvgc2026regmd-2732004112.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004112.log) |
| 309 | 2026-12-20 19:09 | 1.1 B | Stockvishy | **Win** | 7 | 1523 → 1548 | 1609 | Farigiraf, Dragonite, Sneasler | Primarina, Armarouge, Salamence, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004164) · [file](replays/battle-gen9championsvgc2026regmd-2732004164.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004164.log) |
| 310 | 2026-12-20 19:09 | 1.1 A | Stockvishy | **Win** | 7 | 1520 → 1541 | 1539 | Basculegion, Garchomp, Incineroar, Floette-Eternal | Indeedee-F, Sneasler, Staraptor, Armarouge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004227) · [file](replays/battle-gen9championsvgc2026regmd-2732004227.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004227.log) |
| 311 | 2026-12-20 19:10 | 1.1 A | Stockvishy | Loss | 7 | 1548 → 1538 | 1702 | Farigiraf, Dragonite, Basculegion, Kingambit | Regidrago, Ninetales-Alola, Heatran, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004390) · [file](replays/battle-gen9championsvgc2026regmd-2732004390.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004390.log) |
| 312 | 2026-12-20 19:11 | 1.1 B | Stockvishy | Loss | 5 | 1559 → 1544 | 1639 | Raichu, Gholdengo, Heatran, Salamence | Indeedee-F, Regidrago, Sneasler, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004709) · [file](replays/battle-gen9championsvgc2026regmd-2732004709.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004709.log) |
| 313 | 2026-12-20 19:11 | 1.1 A | Stockvishy | **Win** | 6 | 1579 → 1593 | 1478 | Charizard, Sneasler, Kingambit, Regidrago | Archaludon, Pelipper, Farigiraf, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004800) · [file](replays/battle-gen9championsvgc2026regmd-2732004800.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004800.log) |
| 314 | 2026-12-20 19:11 | 1.1 A | Stockvishy | **Win** | 6 | 1538 → 1559 | 1552 | Farigiraf, Dragonite, Basculegion, Kingambit | Arcanine-Hisui, Gholdengo, Staraptor, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004834) · [file](replays/battle-gen9championsvgc2026regmd-2732004834.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004834.log) |
| 315 | 2026-12-20 19:11 | 1.1 B | Stockvishy | **Win** | 2 | 1565 → 1579 | 1460 | Annihilape, Arcanine-Hisui, Rillaboom | Primarina, Kingambit, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732004978) · [file](replays/battle-gen9championsvgc2026regmd-2732004978.html) · [log](logs/battle-gen9championsvgc2026regmd-2732004978.log) |
| 316 | 2026-12-20 19:12 | 1.1 B | Stockvishy | **Win** | 7 | 1544 → 1565 | 1546 | Glimmora, Kingambit, Ninetales-Alola, Raichu | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732005306) · [file](replays/battle-gen9championsvgc2026regmd-2732005306.html) · [log](logs/battle-gen9championsvgc2026regmd-2732005306.log) |
| 317 | 2026-12-20 19:12 | 1.1 A | Stockvishy | Loss | 5 | 1593 → 1571 | 1562 | Gardevoir, Incineroar, Sneasler, Gengar | Primarina, Armarouge, Regidrago, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732005467) · [file](replays/battle-gen9championsvgc2026regmd-2732005467.html) · [log](logs/battle-gen9championsvgc2026regmd-2732005467.log) |
| 318 | 2026-12-20 19:13 | 1.1 B | Stockvishy | **Win** | 10 | 1571 → 1599 | 1743 | Salamence, Rillaboom, Sneasler, Excadrill | Regidrago, Staraptor, Whimsicott, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732005520) · [file](replays/battle-gen9championsvgc2026regmd-2732005520.html) · [log](logs/battle-gen9championsvgc2026regmd-2732005520.log) |
| 319 | 2026-12-20 19:14 | 1.1 B | Stockvishy | Loss | 10 | 1618 → 1586 | 1376 | Milotic, Dragonite, Rillaboom, Basculegion | Raichu, Dragapult, Staraptor, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732006034-snci6icflu8sy1o51354f0spkd6ollmpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006034-snci6icflu8sy1o51354f0spkd6ollmpw.log) |
| 320 | 2026-12-20 19:14 | 1.1 A | Stockvishy | **Win** | 7 | 1579 → 1605 | 1691 | Basculegion, Garchomp, Sneasler, Rillaboom | Primarina, Gholdengo, Staraptor, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732006181) · [file](replays/battle-gen9championsvgc2026regmd-2732006181.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006181.log) |
| 321 | 2026-12-20 19:15 | 1.1 B | Stockvishy | **Win** | 5 | 1599 → 1618 | 1582 | Regieleki, Heatran, Froslass | Raichu, Kingambit, Staraptor, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732006314) · [file](replays/battle-gen9championsvgc2026regmd-2732006314.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006314.log) |
| 322 | 2026-12-20 19:15 | 1.1 B | Stockvishy | Loss | 5 | 1586 → 1579 | 1844 | Gholdengo, Arcanine-Hisui, Salamence, Kingambit | Regidrago, Garchomp, Kingambit, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732006468) · [file](replays/battle-gen9championsvgc2026regmd-2732006468.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006468.log) |
| 323 | 2026-12-20 19:16 | 1.1 A | Stockvishy | Loss | 10 | 1560 → 1544 | 1636 | Regidrago, Indeedee-F, Sneasler, Charizard | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732006618) · [file](replays/battle-gen9championsvgc2026regmd-2732006618.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006618.log) |
| 324 | 2026-12-20 19:16 | 1.1 A | Stockvishy | Loss | 5 | 1605 → 1588 | 1681 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Regidrago, Incineroar, Raichu, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732006728) · [file](replays/battle-gen9championsvgc2026regmd-2732006728.html) · [log](logs/battle-gen9championsvgc2026regmd-2732006728.log) |
| 325 | 2026-12-20 19:17 | 1.1 A | Stockvishy | Loss | 6 | 1588 → 1560 | 1451 | Raichu, Rillaboom, Sneasler, Gholdengo | Regieleki, Basculegion, Sneasler, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732007007) · [file](replays/battle-gen9championsvgc2026regmd-2732007007.html) · [log](logs/battle-gen9championsvgc2026regmd-2732007007.log) |
| 326 | 2026-12-20 19:17 | 1.1 A | Stockvishy | Loss | 7 | 1544 → 1532 | 1677 | Incineroar, Sneasler, Regidrago, Gengar | Floette-Eternal, Rillaboom, Basculegion, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732007282) · [file](replays/battle-gen9championsvgc2026regmd-2732007282.html) · [log](logs/battle-gen9championsvgc2026regmd-2732007282.log) |
| 327 | 2026-12-20 19:18 | 1.1 B | Stockvishy | **Win** | 9 | 1560 → 1573 | 1448 | Rillaboom, Garchomp, Sneasler, Basculegion | Staraptor, Gholdengo, Milotic, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732007577) · [file](replays/battle-gen9championsvgc2026regmd-2732007577.html) · [log](logs/battle-gen9championsvgc2026regmd-2732007577.log) |
| 328 | 2026-12-20 19:18 | 1.1 A | Stockvishy | **Win** | 9 | 1532 → 1560 | 1686 | Milotic, Dragonite, Sneasler, Basculegion | Rillaboom, Gholdengo, Primarina, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732007676) · [file](replays/battle-gen9championsvgc2026regmd-2732007676.html) · [log](logs/battle-gen9championsvgc2026regmd-2732007676.log) |
| 329 | 2026-12-20 19:18 | 1.1 A | Stockvishy | **Win** | 8 | 1573 → 1596 | 1628 | Volcarona, Kingambit, Dragonite, Basculegion | Froslass, Basculegion, Kingambit, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732007780) · [file](replays/battle-gen9championsvgc2026regmd-2732007780.html) · [log](logs/battle-gen9championsvgc2026regmd-2732007780.log) |
| 330 | 2026-12-20 19:20 | 1.1 B | Stockvishy | **Win** | 6 | 1584 → 1597 | 1455 | Basculegion, Dragonite, Kingambit, Farigiraf | Regidrago, Tsareena, Whimsicott, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732008308) · [file](replays/battle-gen9championsvgc2026regmd-2732008308.html) · [log](logs/battle-gen9championsvgc2026regmd-2732008308.log) |
| 331 | 2026-12-20 19:20 | 1.1 B | Stockvishy | **Win** | 8 | 1596 → 1620 | 1656 | Tyranitar, Excadrill, Rillaboom, Sneasler | Rillaboom, Primarina, Gengar, Kommo-o | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732008427) · [file](replays/battle-gen9championsvgc2026regmd-2732008427.html) · [log](logs/battle-gen9championsvgc2026regmd-2732008427.log) |
| 332 | 2026-12-20 19:21 | 1.1 B | Stockvishy | Loss | 5 | 1620 → 1592 | 1466 | Froslass, Heatran, Rillaboom, Regieleki | Heatran, Primarina, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732008700) · [file](replays/battle-gen9championsvgc2026regmd-2732008700.html) · [log](logs/battle-gen9championsvgc2026regmd-2732008700.log) |
| 333 | 2026-12-20 19:22 | 1.1 B | Stockvishy | Loss | 6 | 1592 → 1584 | 1842 | Salamence, Arcanine-Hisui, Annihilape, Kingambit | Sneasler, Charizard, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009111) · [file](replays/battle-gen9championsvgc2026regmd-2732009111.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009111.log) |
| 334 | 2026-12-20 19:22 | 1.1 B | Stockvishy | Loss | 10 | 1610 → 1590 | 1640 | Tyranitar, Excadrill, Rillaboom, Sneasler | Floette-Eternal, Basculegion, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009186) · [file](replays/battle-gen9championsvgc2026regmd-2732009186.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009186.log) |
| 335 | 2026-12-20 19:23 | 1.1 B | Stockvishy | Loss | 5 | 1617 → 1596 | 1607 | Volcarona, Dragonite, Basculegion, Sneasler | Regidrago, Sneasler, Farigiraf, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009395) · [file](replays/battle-gen9championsvgc2026regmd-2732009395.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009395.log) |
| 336 | 2026-12-20 19:23 | 1.1 A | Stockvishy | **Win** | 6 | 1597 → 1617 | 1601 | Basculegion, Sneasler, Dragonite | Whimsicott, Charizard, Garchomp, Glimmora | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009429) · [file](replays/battle-gen9championsvgc2026regmd-2732009429.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009429.log) |
| 337 | 2026-12-20 19:23 | 1.1 B | Stockvishy | Loss | 5 | 1590 → 1572 | 1636 | Dragonite, Rillaboom, Basculegion, Sneasler | Whimsicott, Regidrago, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009567) · [file](replays/battle-gen9championsvgc2026regmd-2732009567.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009567.log) |
| 338 | 2026-12-20 19:24 | 1.1 A | Stockvishy | **Win** | 5 | 1596 → 1610 | 1483 | Sneasler, Gengar, Incineroar | Froslass, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009750) · [file](replays/battle-gen9championsvgc2026regmd-2732009750.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009750.log) |
| 339 | 2026-12-20 19:24 | 1.1 B | Stockvishy | **Win** | 12 | 1581 → 1604 | 1651 | Froslass, Regieleki, Primarina, Rillaboom | Heatran, Staraptor, Farigiraf, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009924) · [file](replays/battle-gen9championsvgc2026regmd-2732009924.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009924.log) |
| 340 | 2026-12-20 19:24 | 1.1 B | Stockvishy | **Win** | 6 | 1604 → 1618 | 1463 | Raichu, Sneasler, Rillaboom, Heatran | Tyranitar, Gholdengo, Excadrill, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732009938) · [file](replays/battle-gen9championsvgc2026regmd-2732009938.html) · [log](logs/battle-gen9championsvgc2026regmd-2732009938.log) |
| 341 | 2026-12-20 19:24 | 1.1 A | Stockvishy | Loss | 8 | 1572 → 1555 | 1627 | Regidrago, Indeedee-F, Charizard, Sneasler | Arcanine-Hisui, Gholdengo, Kingambit, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010008) · [file](replays/battle-gen9championsvgc2026regmd-2732010008.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010008.log) |
| 342 | 2026-12-20 19:25 | 1.1 B | Stockvishy | **Win** | 6 | 1555 → 1581 | 1628 | Glimmora, Raichu, Ceruledge, Staraptor | Raichu, Primarina, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010146) · [file](replays/battle-gen9championsvgc2026regmd-2732010146.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010146.log) |
| 343 | 2026-12-20 19:26 | 1.1 A | Stockvishy | **Win** | 5 | 1618 → 1637 | 1608 | Floette-Eternal, Basculegion, Incineroar, Sneasler | Sneasler, Regidrago, Charizard, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010658) · [file](replays/battle-gen9championsvgc2026regmd-2732010658.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010658.log) |
| 344 | 2026-12-20 19:26 | 1.1 B | Stockvishy | **Win** | 6 | 1637 → 1657 | 1634 | Salamence, Annihilape, Kingambit, Rillaboom | Heatran, Farigiraf, Regidrago, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010675) · [file](replays/battle-gen9championsvgc2026regmd-2732010675.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010675.log) |
| 345 | 2026-12-20 19:26 | 1.1 A | Stockvishy | **Win** | 6 | 1702 → 1711 | 1497 | Rillaboom, Gholdengo, Sneasler, Salamence | Floette-Eternal, Incineroar, Salamence, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010881) · [file](replays/battle-gen9championsvgc2026regmd-2732010881.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010881.log) |
| 346 | 2026-12-20 19:27 | 1.1 A | Stockvishy | **Win** | 5 | 1686 → 1702 | 1611 | Froslass, Regieleki, Heatran, Primarina | Heatran, Farigiraf, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732010952) · [file](replays/battle-gen9championsvgc2026regmd-2732010952.html) · [log](logs/battle-gen9championsvgc2026regmd-2732010952.log) |
| 347 | 2026-12-20 19:27 | 1.1 B | Stockvishy | **Win** | 9 | 1657 → 1686 | 1831 | Charizard, Whimsicott, Regidrago, Kingambit | Metagross, Basculegion, Garchomp, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732011121) · [file](replays/battle-gen9championsvgc2026regmd-2732011121.html) · [log](logs/battle-gen9championsvgc2026regmd-2732011121.log) |
| 348 | 2026-12-20 19:28 | 1.1 A | Stockvishy | **Win** | 8 | 1711 → 1723 | 1597 | Incineroar, Sneasler, Floette-Eternal, Basculegion | Staraptor, Primarina, Gholdengo, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732011471) · [file](replays/battle-gen9championsvgc2026regmd-2732011471.html) · [log](logs/battle-gen9championsvgc2026regmd-2732011471.log) |
| 349 | 2026-12-20 19:29 | 1.1 B | Stockvishy | Loss | 7 | 1723 → 1692 | 1497 | Incineroar, Sneasler, Gengar, Regidrago | Pelipper, Grimmsnarl, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732011799) · [file](replays/battle-gen9championsvgc2026regmd-2732011799.html) · [log](logs/battle-gen9championsvgc2026regmd-2732011799.log) |
| 350 | 2026-12-20 19:29 | 1.1 A | Stockvishy | **Win** | 21 | 1692 → 1705 | 1568 | Volcarona, Dragonite, Basculegion, Kingambit | Incineroar, Regidrago, Staraptor, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732011903) · [file](replays/battle-gen9championsvgc2026regmd-2732011903.html) · [log](logs/battle-gen9championsvgc2026regmd-2732011903.log) |
| 351 | 2026-12-20 19:29 | 1.1 A | Stockvishy | Loss | 6 | 1705 → 1680 | 1610 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Delphox, Kingambit, Sneasler, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732012067) · [file](replays/battle-gen9championsvgc2026regmd-2732012067.html) · [log](logs/battle-gen9championsvgc2026regmd-2732012067.log) |
| 352 | 2026-12-20 19:31 | 1.1 A | Stockvishy | **Win** | 9 | 1667 → 1685 | 1630 | Milotic, Dragonite, Basculegion, Rillaboom | Sneasler, Sylveon, Basculegion, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732012585) · [file](replays/battle-gen9championsvgc2026regmd-2732012585.html) · [log](logs/battle-gen9championsvgc2026regmd-2732012585.log) |
| 353 | 2026-12-20 19:31 | 1.1 B | Stockvishy | Loss | 5 | 1680 → 1667 | 1815 | Tyranitar, Excadrill, Rillaboom, Sneasler | Kingambit, Garchomp, Metagross, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732012647) · [file](replays/battle-gen9championsvgc2026regmd-2732012647.html) · [log](logs/battle-gen9championsvgc2026regmd-2732012647.log) |
| 354 | 2026-12-20 19:31 | 1.1 B | Stockvishy | **Win** | 6 | 1685 → 1699 | 1595 | Farigiraf, Dragonite, Basculegion, Sneasler | Staraptor, Gholdengo, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732012794) · [file](replays/battle-gen9championsvgc2026regmd-2732012794.html) · [log](logs/battle-gen9championsvgc2026regmd-2732012794.log) |
| 355 | 2026-12-20 19:32 | 1.1 B | Stockvishy | **Win** | 7 | 1699 → 1711 | 1552 | Farigiraf, Dragonite, Kingambit, Basculegion | Sneasler, Froslass, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732013213) · [file](replays/battle-gen9championsvgc2026regmd-2732013213.html) · [log](logs/battle-gen9championsvgc2026regmd-2732013213.log) |
| 356 | 2026-12-20 19:32 | 1.1 B | Stockvishy | **Win** | 12 | 1682 → 1698 | 1609 | Salamence, Annihilape, Kingambit, Arcanine-Hisui | Heatran, Basculegion, Farigiraf, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732013226) · [file](replays/battle-gen9championsvgc2026regmd-2732013226.html) · [log](logs/battle-gen9championsvgc2026regmd-2732013226.log) |
| 357 | 2026-12-20 19:33 | 1.1 A | Stockvishy | Loss | 6 | 1711 → 1682 | 1560 | Sneasler, Rillaboom, Salamence, Excadrill | Annihilape, Dragapult, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732013589) · [file](replays/battle-gen9championsvgc2026regmd-2732013589.html) · [log](logs/battle-gen9championsvgc2026regmd-2732013589.log) |
| 358 | 2026-12-20 19:34 | 1.1 A | Stockvishy | **Win** | 6 | 1698 → 1724 | 1797 | Sneasler, Gengar, Incineroar, Regidrago | Froslass, Kingambit, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732013727) · [file](replays/battle-gen9championsvgc2026regmd-2732013727.html) · [log](logs/battle-gen9championsvgc2026regmd-2732013727.log) |
| 359 | 2026-12-20 19:34 | 1.1 B | Stockvishy | Loss | 6 | 1695 → 1671 | 1610 | Basculegion, Dragonite, Kingambit, Sneasler | Rillaboom, Farigiraf, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732013752) · [file](replays/battle-gen9championsvgc2026regmd-2732013752.html) · [log](logs/battle-gen9championsvgc2026regmd-2732013752.log) |
| 360 | 2026-12-20 19:35 | 1.1 B | Stockvishy | Loss | 6 | 1724 → 1695 | 1555 | Dragonite, Basculegion, Milotic, Sneasler | Whimsicott, Glimmora, Metagross, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014155) · [file](replays/battle-gen9championsvgc2026regmd-2732014155.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014155.log) |
| 361 | 2026-12-20 19:35 | 1.1 A | Stockvishy | Loss | 6 | 1645 → 1626 | 1608 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Heatran, Staraptor, Basculegion, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014342) · [file](replays/battle-gen9championsvgc2026regmd-2732014342.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014342.log) |
| 362 | 2026-12-20 19:36 | 1.1 A | Stockvishy | Loss | 8 | 1671 → 1645 | 1565 | Froslass, Garchomp, Heatran, Regieleki | Indeedee-F, Kingambit, Staraptor, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014466) · [file](replays/battle-gen9championsvgc2026regmd-2732014466.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014466.log) |
| 363 | 2026-12-20 19:36 | 1.1 B | Stockvishy | **Win** | 9 | 1626 → 1647 | 1662 | Regidrago, Indeedee-F, Sneasler, Charizard | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014479) · [file](replays/battle-gen9championsvgc2026regmd-2732014479.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014479.log) |
| 364 | 2026-12-20 19:36 | 1.1 B | Stockvishy | **Win** | 6 | 1647 → 1664 | 1595 | Incineroar, Garchomp, Floette-Eternal, Basculegion | Indeedee-F, Metagross, Farigiraf, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014781) · [file](replays/battle-gen9championsvgc2026regmd-2732014781.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014781.log) |
| 365 | 2026-12-20 19:37 | 1.1 B | Stockvishy | Loss | 8 | 1640 → 1612 | 1490 | Rillaboom, Sneasler, Salamence, Heatran | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732014893) · [file](replays/battle-gen9championsvgc2026regmd-2732014893.html) · [log](logs/battle-gen9championsvgc2026regmd-2732014893.log) |
| 366 | 2026-12-20 19:37 | 1.1 B | Stockvishy | Loss | 5 | 1664 → 1640 | 1674 | Charizard, Indeedee-F, Sneasler, Regidrago | Heatran, Staraptor, Basculegion, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732015137) · [file](replays/battle-gen9championsvgc2026regmd-2732015137.html) · [log](logs/battle-gen9championsvgc2026regmd-2732015137.log) |
| 367 | 2026-12-20 19:38 | 1.1 B | Stockvishy | **Win** | 9 | 1612 → 1633 | 1629 | Basculegion, Dragonite, Farigiraf, Kingambit | Farigiraf, Sneasler, Kingambit, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732015566) · [file](replays/battle-gen9championsvgc2026regmd-2732015566.html) · [log](logs/battle-gen9championsvgc2026regmd-2732015566.log) |
| 368 | 2026-12-20 19:39 | 1.1 B | Stockvishy | Loss | 6 | 1633 → 1613 | 1602 | Salamence, Rillaboom, Arcanine-Hisui, Annihilape | Gholdengo, Heatran, Staraptor, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732015628) · [file](replays/battle-gen9championsvgc2026regmd-2732015628.html) · [log](logs/battle-gen9championsvgc2026regmd-2732015628.log) |
| 369 | 2026-12-20 19:39 | 1.1 A | Stockvishy | Loss | 5 | 1574 → 1562 | 1714 | Froslass, Heatran, Garchomp, Regieleki | Heatran, Kingambit, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732015765) · [file](replays/battle-gen9championsvgc2026regmd-2732015765.html) · [log](logs/battle-gen9championsvgc2026regmd-2732015765.log) |
| 370 | 2026-12-20 19:39 | 1.1 B | Stockvishy | Loss | 6 | 1613 → 1596 | 1607 | Milotic, Sneasler, Dragonite, Basculegion | Staraptor, Whimsicott, Gholdengo, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732015852) · [file](replays/battle-gen9championsvgc2026regmd-2732015852.html) · [log](logs/battle-gen9championsvgc2026regmd-2732015852.log) |
| 371 | 2026-12-20 19:40 | 1.1 B | Stockvishy | Loss | 8 | 1596 → 1574 | 1567 | Gholdengo, Rillaboom, Sneasler, Salamence | Indeedee-F, Kingambit, Staraptor, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732016282) · [file](replays/battle-gen9championsvgc2026regmd-2732016282.html) · [log](logs/battle-gen9championsvgc2026regmd-2732016282.log) |
| 372 | 2026-12-20 19:40 | 1.1 B | Stockvishy | **Win** | 10 | 1576 → 1604 | 1691 | Raichu, Rillaboom, Sneasler, Gholdengo | Gengar, Incineroar, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732016299) · [file](replays/battle-gen9championsvgc2026regmd-2732016299.html) · [log](logs/battle-gen9championsvgc2026regmd-2732016299.log) |
| 373 | 2026-12-20 19:41 | 1.1 A | Stockvishy | **Win** | 8 | 1562 → 1576 | 1470 | Volcarona, Dragonite, Sneasler, Basculegion | Indeedee-F, Regidrago, Sneasler, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732016570) · [file](replays/battle-gen9championsvgc2026regmd-2732016570.html) · [log](logs/battle-gen9championsvgc2026regmd-2732016570.log) |
| 374 | 2026-12-20 19:41 | 1.1 B | Stockvishy | Loss | 7 | 1581 → 1566 | 1703 | Basculegion, Garchomp, Floette-Eternal, Rillaboom | Staraptor, Gholdengo, Incineroar, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732016801) · [file](replays/battle-gen9championsvgc2026regmd-2732016801.html) · [log](logs/battle-gen9championsvgc2026regmd-2732016801.log) |
| 375 | 2026-12-20 19:42 | 1.1 B | Stockvishy | Loss | 5 | 1604 → 1581 | 1575 | Glimmora, Raichu, Ceruledge, Staraptor | Farigiraf, Kingambit, Torkoal, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732016863) · [file](replays/battle-gen9championsvgc2026regmd-2732016863.html) · [log](logs/battle-gen9championsvgc2026regmd-2732016863.log) |
| 376 | 2026-12-20 19:42 | 1.1 A | Stockvishy | Loss | 10 | 1566 → 1553 | 1689 | Incineroar, Sneasler, Gengar, Regidrago | Floette-Eternal, Volcarona, Basculegion, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017057) · [file](replays/battle-gen9championsvgc2026regmd-2732017057.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017057.log) |
| 377 | 2026-12-20 19:42 | 1.1 A | Stockvishy | Loss | 7 | 1553 → 1532 | 1529 | Volcarona, Dragonite, Basculegion, Sneasler | Primarina, Armarouge, Salamence, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017094) · [file](replays/battle-gen9championsvgc2026regmd-2732017094.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017094.log) |
| 378 | 2026-12-20 19:43 | 1.1 B | Stockvishy | Loss | 14 | 1507 → 1499 | 1752 | Basculegion, Garchomp, Rillaboom, Incineroar | Metagross, Sinistcha-Masterpiece, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017384) · [file](replays/battle-gen9championsvgc2026regmd-2732017384.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017384.log) |
| 379 | 2026-12-20 19:43 | 1.1 B | Stockvishy | Loss | 6 | 1532 → 1507 | 1448 | Salamence, Rillaboom, Sneasler, Heatran | Raichu, Regidrago, Whimsicott, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017570) · [file](replays/battle-gen9championsvgc2026regmd-2732017570.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017570.log) |
| 380 | 2026-12-20 19:44 | 1.1 B | Stockvishy | Loss | 5 | 1492 → 1472 | 1490 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Swampert, Archaludon, Pelipper, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017732) · [file](replays/battle-gen9championsvgc2026regmd-2732017732.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017732.log) |
| 381 | 2026-12-20 19:44 | 1.1 A | Stockvishy | Loss | 11 | 1499 → 1475 | 1428 | Sneasler, Rillaboom, Gholdengo, Excadrill | Meowscarada, Staraptor, Heatran, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017816) · [file](replays/battle-gen9championsvgc2026regmd-2732017816.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017816.log) |
| 382 | 2026-12-20 19:44 | 1.1 A | Stockvishy | **Win** | 7 | 1475 → 1492 | 1423 | Indeedee-F, Dragonite, Sneasler, Basculegion | Raichu, Incineroar, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732017887) · [file](replays/battle-gen9championsvgc2026regmd-2732017887.html) · [log](logs/battle-gen9championsvgc2026regmd-2732017887.log) |
| 383 | 2026-12-20 19:46 | pilots greedy | Stockvishy | Loss | 4 | 1427 → 1412 | 1528 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Staraptor, Gholdengo, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732018603) · [file](replays/battle-gen9championsvgc2026regmd-2732018603.html) · [log](logs/battle-gen9championsvgc2026regmd-2732018603.log) |
| 384 | 2026-12-20 19:46 | pilots lookahead | Stockvishy | Loss | 10 | 1472 → 1450 | 1432 | Salamence, Rillaboom, Heatran, Sneasler | Gengar, Raichu, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732018617) · [file](replays/battle-gen9championsvgc2026regmd-2732018617.html) · [log](logs/battle-gen9championsvgc2026regmd-2732018617.log) |
| 385 | 2026-12-20 19:46 | pilots minimax | Stockvishy | **Win** | 4 | 1450 → 1472 | 1491 | Staraptor, Ninetales-Alola, Kingambit | Heatran, Regice, Primarina, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732018639) · [file](replays/battle-gen9championsvgc2026regmd-2732018639.html) · [log](logs/battle-gen9championsvgc2026regmd-2732018639.log) |
| 386 | 2026-12-20 19:46 | pilots minimax | Stockvishy | Loss | 4 | 1449 → 1427 | 1409 | Indeedee-F, Gardevoir, Regidrago, Incineroar | Froslass, Primarina, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732018734) · [file](replays/battle-gen9championsvgc2026regmd-2732018734.html) · [log](logs/battle-gen9championsvgc2026regmd-2732018734.log) |
| 387 | 2026-12-20 19:47 | pilots aggressive | Stockvishy | Loss | 10 | 1472 → 1449 | 1418 | Salamence, Rillaboom, Sneasler, Gholdengo | Raichu, Kommo-o, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732018979) · [file](replays/battle-gen9championsvgc2026regmd-2732018979.html) · [log](logs/battle-gen9championsvgc2026regmd-2732018979.log) |
| 388 | 2026-12-20 19:47 | pilots lookahead | Stockvishy | Loss | 7 | 1374 → 1363 | 1551 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Primarina, Armarouge, Salamence, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019168) · [file](replays/battle-gen9championsvgc2026regmd-2732019168.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019168.log) |
| 389 | 2026-12-20 19:48 | pilots cautious | Stockvishy | Loss | 6 | 1394 → 1374 | 1395 | Salamence, Rillaboom, Sneasler, Heatran | Salamence, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019196) · [file](replays/battle-gen9championsvgc2026regmd-2732019196.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019196.log) |
| 390 | 2026-12-20 19:48 | pilots lookahead | Stockvishy | Loss | 6 | 1412 → 1394 | 1442 | Dragonite, Rillaboom, Basculegion, Sneasler | Meowscarada, Staraptor, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019212) · [file](replays/battle-gen9championsvgc2026regmd-2732019212.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019212.log) |
| 391 | 2026-12-20 19:48 | pilots greedy | Stockvishy | Loss | 8 | 1341 → 1321 | 1338 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019393) · [file](replays/battle-gen9championsvgc2026regmd-2732019393.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019393.log) |
| 392 | 2026-12-20 19:48 | pilots lookahead | Stockvishy | Loss | 5 | 1321 → 1298 | 1269 | Raichu, Rillaboom, Salamence, Arcanine-Hisui | Maushold, Spiritomb, Annihilape, Mawile | [file](replays/battle-gen9championsvgc2026regmd-2732019462-kk69d3b667jn0cndb1n6og3vjpr0vg5pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019462-kk69d3b667jn0cndb1n6og3vjpr0vg5pw.log) |
| 393 | 2026-12-20 19:49 | pilots minimax | Stockvishy | Loss | 6 | 1363 → 1341 | 1323 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Raichu, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019852) · [file](replays/battle-gen9championsvgc2026regmd-2732019852.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019852.log) |
| 394 | 2026-12-20 19:49 | pilots aggressive | Stockvishy | Loss | 4 | 1204 → 1189 | 1357 | Dragonite, Sneasler, Basculegion, Rillaboom | Salamence, Regidrago, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732019945) · [file](replays/battle-gen9championsvgc2026regmd-2732019945.html) · [log](logs/battle-gen9championsvgc2026regmd-2732019945.log) |
| 395 | 2026-12-20 19:50 | pilots lookahead | Stockvishy | Loss | 5 | 1298 → 1266 | 1202 | Staraptor, Ninetales-Alola, Kingambit, Ceruledge | Sneasler, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020222) · [file](replays/battle-gen9championsvgc2026regmd-2732020222.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020222.log) |
| 396 | 2026-12-20 19:50 | pilots lookahead | Stockvishy | Loss | 5 | 1266 → 1249 | 1387 | Salamence, Rillaboom, Gholdengo, Sneasler | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020290) · [file](replays/battle-gen9championsvgc2026regmd-2732020290.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020290.log) |
| 397 | 2026-12-20 19:51 | pilots minimax | Stockvishy | Loss | 8 | 1249 → 1223 | 1241 | Dragonite, Rillaboom, Basculegion, Sneasler | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020352) · [file](replays/battle-gen9championsvgc2026regmd-2732020352.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020352.log) |
| 398 | 2026-12-20 19:51 | pilots minimax | Stockvishy | Loss | 6 | 1223 → 1204 | 1302 | Dragonite, Sneasler, Kingambit, Basculegion | Farigiraf, Primarina, Rillaboom, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020396) · [file](replays/battle-gen9championsvgc2026regmd-2732020396.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020396.log) |
| 399 | 2026-12-20 19:52 | pilots aggressive | Stockvishy | **Win** | 6 | 1166 → 1186 | 1092 | Dragonite, Sneasler, Basculegion, Kingambit | Kingambit, Rillaboom, Incineroar, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020902) · [file](replays/battle-gen9championsvgc2026regmd-2732020902.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020902.log) |
| 400 | 2026-12-20 19:52 | pilots greedy | Stockvishy | Loss | 7 | 1189 → 1167 | 1230 | Farigiraf, Dragonite, Kingambit, Basculegion | Gholdengo, Milotic, Salamence, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732020924) · [file](replays/battle-gen9championsvgc2026regmd-2732020924.html) · [log](logs/battle-gen9championsvgc2026regmd-2732020924.log) |
| 401 | 2026-12-20 19:53 | pilots cautious | Stockvishy | Loss | 4 | 1167 → 1146 | 1219 | Indeedee-F, Dragonite, Milotic, Rillaboom | Gengar, Regidrago, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732021092) · [file](replays/battle-gen9championsvgc2026regmd-2732021092.html) · [log](logs/battle-gen9championsvgc2026regmd-2732021092.log) |
| 402 | 2026-12-20 19:53 | pilots aggressive | Stockvishy | **Win** | 4 | 1146 → 1166 | 1075 | Salamence, Rillaboom, Heatran, Sneasler | Sneasler, Hippowdon, Gengar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732021135) · [file](replays/battle-gen9championsvgc2026regmd-2732021135.html) · [log](logs/battle-gen9championsvgc2026regmd-2732021135.log) |
| 403 | 2026-12-20 19:53 | pilots greedy | Stockvishy | Loss | 6 | 1108 → 1081 | 1085 | Salamence, Rillaboom, Excadrill, Sneasler | Whimsicott, Altaria, Archaludon, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732021168) · [file](replays/battle-gen9championsvgc2026regmd-2732021168.html) · [log](logs/battle-gen9championsvgc2026regmd-2732021168.log) |
| 404 | 2026-12-20 19:56 | pilots cautious | Stockvishy | Loss | 5 | 1186 → 1168 | 1289 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Whimsicott, Regidrago, Gengar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732022229) · [file](replays/battle-gen9championsvgc2026regmd-2732022229.html) · [log](logs/battle-gen9championsvgc2026regmd-2732022229.log) |
| 405 | 2026-12-20 19:56 | pilots aggressive | Stockvishy | Loss | 12 | 1081 → 1067 | 1214 | Gardevoir, Incineroar, Regidrago, Sneasler | Sylveon, Talonflame, Raichu, Registeel | [file](replays/battle-gen9championsvgc2026regmd-2732022276-dxp0iiiw6bu35hjkfgb1csfpyd0nw4gpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732022276-dxp0iiiw6bu35hjkfgb1csfpyd0nw4gpw.log) |
| 406 | 2026-12-20 19:56 | pilots erratic | Stockvishy | Loss | 6 | 1168 → 1138 | 1098 | Staraptor, Kingambit, Ceruledge, Glimmora | Oranguru, Kangaskhan, Camerupt, Toxtricity-Low-Key | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732022344) · [file](replays/battle-gen9championsvgc2026regmd-2732022344.html) · [log](logs/battle-gen9championsvgc2026regmd-2732022344.log) |
| 407 | 2026-12-20 19:57 | pilots greedy | Stockvishy | Loss | 3 | 1138 → 1108 | 1061 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Regieleki, Garchomp, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732022859) · [file](replays/battle-gen9championsvgc2026regmd-2732022859.html) · [log](logs/battle-gen9championsvgc2026regmd-2732022859.log) |
| 408 | 2026-12-20 19:58 | pilots minimax | Stockvishy | **Win** | 4 | 1123 → 1155 | 1226 | Salamence, Rillaboom, Tyranitar | Chandelure, Whimsicott, Regidrago, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732023034-l299p55lw9w795cp36xg0n2b6dsbs05pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732023034-l299p55lw9w795cp36xg0n2b6dsbs05pw.log) |
| 409 | 2026-12-20 19:58 | pilots minimax | Stockvishy | **Win** | 4 | 1067 → 1097 | 1067 | Rillaboom, Froslass | Whimsicott, Greninja, Ninetales-Alola, Zangoose | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732023291) · [file](replays/battle-gen9championsvgc2026regmd-2732023291.html) · [log](logs/battle-gen9championsvgc2026regmd-2732023291.log) |
| 410 | 2026-12-20 20:00 | pilots cautious | Stockvishy | **Win** | 13 | 1097 → 1123 | 1104 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Sneasler, Heatran, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732023865) · [file](replays/battle-gen9championsvgc2026regmd-2732023865.html) · [log](logs/battle-gen9championsvgc2026regmd-2732023865.log) |
| 411 | 2026-12-20 20:00 | pilots greedy | Stockvishy | Loss | 6 | 1137 → 1114 | 1171 | Rillaboom, Garchomp, Incineroar, Sneasler | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024028) · [file](replays/battle-gen9championsvgc2026regmd-2732024028.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024028.log) |
| 412 | 2026-12-20 20:01 | pilots minimax | Stockvishy | Loss | 6 | 1155 → 1137 | 1252 | Rillaboom, Incineroar, Basculegion, Garchomp | Rillaboom, Milotic, Salamence, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024138) · [file](replays/battle-gen9championsvgc2026regmd-2732024138.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024138.log) |
| 413 | 2026-12-20 20:01 | pilots cautious | Stockvishy | Loss | 6 | 1137 → 1119 | 1240 | Rillaboom, Garchomp, Floette-Eternal, Incineroar | Dondozo, Regidrago, Tatsugiri-Stretchy, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024150) · [file](replays/battle-gen9championsvgc2026regmd-2732024150.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024150.log) |
| 414 | 2026-12-20 20:01 | pilots cautious | Stockvishy | **Win** | 6 | 1114 → 1137 | 1087 | Charizard, Indeedee-F, Kingambit | Aerodactyl, Whimsicott, Alakazam, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024305) · [file](replays/battle-gen9championsvgc2026regmd-2732024305.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024305.log) |
| 415 | 2026-12-20 20:02 | pilots erratic | Stockvishy | **Win** | 9 | 1054 → 1095 | 1161 | Salamence, Rillaboom, Raichu, Sneasler | Rillaboom, Charizard, Farfetch’d, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024531) · [file](replays/battle-gen9championsvgc2026regmd-2732024531.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024531.log) |
| 416 | 2026-12-20 20:03 | pilots lookahead | Stockvishy | Loss | 16 | 1119 → 1098 | 1173 | Charizard, Whimsicott, Kingambit, Regidrago | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732024935) · [file](replays/battle-gen9championsvgc2026regmd-2732024935.html) · [log](logs/battle-gen9championsvgc2026regmd-2732024935.log) |
| 417 | 2026-12-20 20:04 | pilots minimax | Stockvishy | Loss | 6 | 1077 → 1054 | 1049 | Charizard, Regidrago, Sneasler, Indeedee-F | Charizard, Venusaur, Sylveon, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732025307) · [file](replays/battle-gen9championsvgc2026regmd-2732025307.html) · [log](logs/battle-gen9championsvgc2026regmd-2732025307.log) |
| 418 | 2026-12-20 20:04 | pilots minimax | Stockvishy | Loss | 7 | 1098 → 1077 | 1156 | Rillaboom, Salamence, Sneasler, Heatran | Farigiraf, Kangaskhan, Camerupt, Toxtricity-Low-Key | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732025527) · [file](replays/battle-gen9championsvgc2026regmd-2732025527.html) · [log](logs/battle-gen9championsvgc2026regmd-2732025527.log) |
| 419 | 2026-12-20 20:06 | pilots aggressive | Stockvishy | **Win** | 5 | 1118 → 1147 | 1169 | Farigiraf, Dragonite, Kingambit, Basculegion | Weavile, Gengar, Garchomp, Blaziken | [file](replays/battle-gen9championsvgc2026regmd-2732026033-o3rra7wh6dct23ougtnig9uhxjv3bn9pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732026033-o3rra7wh6dct23ougtnig9uhxjv3bn9pw.log) |
| 420 | 2026-12-20 20:06 | pilots erratic | Stockvishy | **Win** | 6 | 1095 → 1118 | 1057 | Salamence, Rillaboom, Kingambit, Annihilape | Regieleki, Sneasler, Rillaboom, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732026156) · [file](replays/battle-gen9championsvgc2026regmd-2732026156.html) · [log](logs/battle-gen9championsvgc2026regmd-2732026156.log) |
| 421 | 2026-12-20 20:06 | pilots erratic | Stockvishy | Loss | 6 | 1147 → 1120 | 1125 | Rillaboom, Garchomp, Incineroar, Sneasler | Staraptor, Milotic, Sinistcha, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732026198) · [file](replays/battle-gen9championsvgc2026regmd-2732026198.html) · [log](logs/battle-gen9championsvgc2026regmd-2732026198.log) |
| 422 | 2026-12-20 20:07 | pilots cautious | Stockvishy | Loss | 7 | 1120 → 1106 | 1291 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732026553) · [file](replays/battle-gen9championsvgc2026regmd-2732026553.html) · [log](logs/battle-gen9championsvgc2026regmd-2732026553.log) |
| 423 | 2026-12-20 20:08 | pilots lookahead | Stockvishy | **Win** | 3 | 1091 → 1113 | 1039 | Rillaboom, Froslass, Garchomp | Sneasler, Rillaboom, Gengar, Hippowdon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732026986) · [file](replays/battle-gen9championsvgc2026regmd-2732026986.html) · [log](logs/battle-gen9championsvgc2026regmd-2732026986.log) |
| 424 | 2026-12-20 20:09 | pilots aggressive | Stockvishy | Loss | 8 | 1106 → 1091 | 1249 | Charizard, Indeedee-F, Regidrago, Sneasler | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732027258) · [file](replays/battle-gen9championsvgc2026regmd-2732027258.html) · [log](logs/battle-gen9championsvgc2026regmd-2732027258.log) |
| 425 | 2026-12-20 20:09 | pilots erratic | Stockvishy | **Win** | 6 | 1136 → 1157 | 1080 | Gardevoir, Incineroar, Sneasler | Farigiraf, Vivillon, Sneasler, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732027480) · [file](replays/battle-gen9championsvgc2026regmd-2732027480.html) · [log](logs/battle-gen9championsvgc2026regmd-2732027480.log) |
| 426 | 2026-12-20 20:09 | pilots erratic | Stockvishy | **Win** | 3 | 1113 → 1136 | 1088 | Rillaboom, Froslass, Heatran, Garchomp | Regieleki, Froslass, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732027528) · [file](replays/battle-gen9championsvgc2026regmd-2732027528.html) · [log](logs/battle-gen9championsvgc2026regmd-2732027528.log) |
| 427 | 2026-12-20 20:18 | pilots lookahead | Stockvishy | **Win** | 3 | 1128 → 1149 | 1071 | Farigiraf, Kingambit | Regieleki, Sylveon, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732030746) · [file](replays/battle-gen9championsvgc2026regmd-2732030746.html) · [log](logs/battle-gen9championsvgc2026regmd-2732030746.log) |
| 428 | 2026-12-20 20:18 | pilots erratic | Stockvishy | Loss | 5 | 1157 → 1128 | 1105 | Salamence, Rillaboom, Kingambit, Annihilape | Froslass, Rillaboom, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732030761) · [file](replays/battle-gen9championsvgc2026regmd-2732030761.html) · [log](logs/battle-gen9championsvgc2026regmd-2732030761.log) |
| 429 | 2026-12-20 20:18 | pilots erratic | Stockvishy | Loss | 5 | 1126 → 1103 | 1149 | Staraptor, Ninetales-Alola, Kingambit, Ceruledge | Flamigo, Primarina, Heatran, Latias | [file](replays/battle-gen9championsvgc2026regmd-2732030801-ynjn9yogfjq9shda97yxw11lg1c8t8spw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732030801-ynjn9yogfjq9shda97yxw11lg1c8t8spw.log) |
| 430 | 2026-12-20 20:18 | pilots minimax | Stockvishy | Loss | 9 | 1160 → 1127 | 1040 | Dragonite, Sneasler, Kingambit, Basculegion | Farigiraf, Tatsugiri, Sylveon, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732030869) · [file](replays/battle-gen9championsvgc2026regmd-2732030869.html) · [log](logs/battle-gen9championsvgc2026regmd-2732030869.log) |
| 431 | 2026-12-20 20:19 | pilots cautious | Stockvishy | Loss | 11 | 1149 → 1126 | 1180 | Salamence, Rillaboom, Gholdengo, Excadrill | Incineroar, Floette-Eternal, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732031204) · [file](replays/battle-gen9championsvgc2026regmd-2732031204.html) · [log](logs/battle-gen9championsvgc2026regmd-2732031204.log) |
| 432 | 2026-12-20 20:19 | pilots erratic | Stockvishy | **Win** | 2 | 1103 → 1137 | 1239 | Froslass, Rillaboom | Regieleki, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732031371) · [file](replays/battle-gen9championsvgc2026regmd-2732031371.html) · [log](logs/battle-gen9championsvgc2026regmd-2732031371.log) |
| 433 | 2026-12-20 20:20 | pilots aggressive | Stockvishy | **Win** | 9 | 1137 → 1160 | 1112 | Dragonite, Sneasler, Milotic, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732031603) · [file](replays/battle-gen9championsvgc2026regmd-2732031603.html) · [log](logs/battle-gen9championsvgc2026regmd-2732031603.log) |
| 434 | 2026-12-20 20:21 | pilots lookahead | Stockvishy | Loss | 7 | 1133 → 1113 | 1210 | Indeedee-F, Rillaboom, Milotic, Dragonite | Garchomp, Whimsicott, Rillaboom, Floette-Eternal | [file](replays/battle-gen9championsvgc2026regmd-2732032138-1cdi1o4vtlapxn4aabsn6v89oed29uupw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732032138-1cdi1o4vtlapxn4aabsn6v89oed29uupw.log) |
| 435 | 2026-12-20 20:21 | pilots erratic | Stockvishy | **Win** | 7 | 1127 → 1153 | 1144 | Dragonite, Sneasler, Kingambit, Basculegion | Gengar, Incineroar, Politoed, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732032167) · [file](replays/battle-gen9championsvgc2026regmd-2732032167.html) · [log](logs/battle-gen9championsvgc2026regmd-2732032167.log) |
| 436 | 2026-12-20 20:22 | pilots aggressive | Stockvishy | Loss | 4 | 1153 → 1122 | 1066 | Salamence, Rillaboom, Primarina, Sneasler | Dragapult, Ninetales-Alola, Raichu | [file](replays/battle-gen9championsvgc2026regmd-2732032561-17sp3i0pb7m2qrqgq76nsekd1ogq491pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732032561-17sp3i0pb7m2qrqgq76nsekd1ogq491pw.log) |
| 437 | 2026-12-20 20:23 | pilots greedy | Stockvishy | **Win** | 1 | 1098 → 1133 | 1236 | Salamence, Rillaboom | Garchomp, Porygon-Z | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033042) · [file](replays/battle-gen9championsvgc2026regmd-2732033042.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033042.log) |
| 438 | 2026-12-20 20:24 | pilots greedy | Stockvishy | Loss | 5 | 1122 → 1098 | 1138 | Gardevoir, Incineroar, Regidrago, Sneasler | Regieleki, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033102) · [file](replays/battle-gen9championsvgc2026regmd-2732033102.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033102.log) |
| 439 | 2026-12-20 20:24 | pilots greedy | Stockvishy | **Win** | 7 | 1089 → 1119 | 1131 | Farigiraf, Dragonite, Kingambit, Basculegion | Goodra-Hisui, Rillaboom, Flamigo, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033189) · [file](replays/battle-gen9championsvgc2026regmd-2732033189.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033189.log) |
| 440 | 2026-12-20 20:24 | pilots minimax | Stockvishy | Loss | 7 | 1113 → 1089 | 1122 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033454) · [file](replays/battle-gen9championsvgc2026regmd-2732033454.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033454.log) |
| 441 | 2026-12-20 20:24 | pilots lookahead | Stockvishy | Loss | 8 | 1119 → 1096 | 1145 | Dragonite, Sneasler, Kingambit, Basculegion | Farigiraf, Incineroar, Hatterene, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033496) · [file](replays/battle-gen9championsvgc2026regmd-2732033496.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033496.log) |
| 442 | 2026-12-20 20:26 | pilots aggressive | Stockvishy | Loss | 5 | 1096 → 1071 | 1082 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Regieleki, Ninetales-Alola, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732033992) · [file](replays/battle-gen9championsvgc2026regmd-2732033992.html) · [log](logs/battle-gen9championsvgc2026regmd-2732033992.log) |
| 443 | 2026-12-20 20:26 | pilots lookahead | Stockvishy | **Win** | 8 | 1056 → 1092 | 1107 | Rillaboom, Froslass, Heatran, Primarina | Indeedee-F, Gardevoir, Rhyperior, Aromatisse | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732034220) · [file](replays/battle-gen9championsvgc2026regmd-2732034220.html) · [log](logs/battle-gen9championsvgc2026regmd-2732034220.log) |
| 444 | 2026-12-20 20:27 | pilots cautious | Stockvishy | Loss | 7 | 1073 → 1058 | 1178 | Staraptor, Ninetales-Alola, Glimmora, Raichu | Garchomp, Regieleki, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732034366) · [file](replays/battle-gen9championsvgc2026regmd-2732034366.html) · [log](logs/battle-gen9championsvgc2026regmd-2732034366.log) |
| 445 | 2026-12-20 20:28 | pilots erratic | Stockvishy | Loss | 10 | 1071 → 1056 | 1165 | Salamence, Rillaboom, Heatran, Sneasler | Incineroar, Floette-Eternal, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732034669) · [file](replays/battle-gen9championsvgc2026regmd-2732034669.html) · [log](logs/battle-gen9championsvgc2026regmd-2732034669.log) |
| 446 | 2026-12-20 20:28 | pilots minimax | Stockvishy | Loss | 7 | 1092 → 1073 | 1161 | Indeedee-F, Rillaboom, Dragonite, Basculegion | Regidrago, Whimsicott, Indeedee-F, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732034754) · [file](replays/battle-gen9championsvgc2026regmd-2732034754.html) · [log](logs/battle-gen9championsvgc2026regmd-2732034754.log) |
| 447 | 2026-12-20 20:29 | pilots lookahead | Stockvishy | Loss | 9 | 1173 → 1136 | 1000 | Staraptor, Glimmora, Kingambit, Ceruledge | Hippowdon, Incineroar, Gengar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732035266) · [file](replays/battle-gen9championsvgc2026regmd-2732035266.html) · [log](logs/battle-gen9championsvgc2026regmd-2732035266.log) |
| 448 | 2026-12-20 20:30 | pilots cautious | Stockvishy | **Win** | 2 | 1058 → 1091 | 1078 | Dragonite, Sneasler | Pincurchin, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732035520) · [file](replays/battle-gen9championsvgc2026regmd-2732035520.html) · [log](logs/battle-gen9championsvgc2026regmd-2732035520.log) |
| 449 | 2026-12-20 20:31 | pilots cautious | Stockvishy | **Win** | 7 | 1091 → 1123 | 1167 | Dragonite, Sneasler, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732035822) · [file](replays/battle-gen9championsvgc2026regmd-2732035822.html) · [log](logs/battle-gen9championsvgc2026regmd-2732035822.log) |
| 450 | 2026-12-20 20:31 | pilots lookahead | Stockvishy | **Win** | 4 | 1123 → 1149 | 1135 | Salamence, Rillaboom, Sneasler | Farigiraf, Heatran, Rillaboom, Goodra-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732036005) · [file](replays/battle-gen9championsvgc2026regmd-2732036005.html) · [log](logs/battle-gen9championsvgc2026regmd-2732036005.log) |
| 451 | 2026-12-20 20:32 | pilots greedy | Stockvishy | **Win** | 1 | 1149 → 1173 | 1132 | Incineroar, Rillaboom | Latios, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732036280-rtox5eua2grna52a6ru3eqwy96yvig9pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732036280-rtox5eua2grna52a6ru3eqwy96yvig9pw.log) |
| 452 | 2026-12-20 20:33 | pilots erratic | Stockvishy | **Win** | 0 | 1136 → 1156 | 1064 |  |  | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732036691) · [file](replays/battle-gen9championsvgc2026regmd-2732036691.html) · [log](logs/battle-gen9championsvgc2026regmd-2732036691.log) |
| 453 | 2026-12-20 20:34 | pilots greedy | Stockvishy | **Win** | 4 | 1191 → 1210 | 1100 | Salamence, Sneasler, Heatran | Meganium, Sableye, Mamoswine, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732036968) · [file](replays/battle-gen9championsvgc2026regmd-2732036968.html) · [log](logs/battle-gen9championsvgc2026regmd-2732036968.log) |
| 454 | 2026-12-20 20:34 | pilots aggressive | Stockvishy | Loss | 5 | 1156 → 1135 | 1218 | Salamence, Rillaboom, Gholdengo, Sneasler | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037100) · [file](replays/battle-gen9championsvgc2026regmd-2732037100.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037100.log) |
| 455 | 2026-12-20 20:34 | pilots minimax | Stockvishy | Loss | 5 | 1135 → 1112 | 1158 | Salamence, Rillaboom, Arcanine-Hisui, Annihilape | Garchomp, Froslass, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037303) · [file](replays/battle-gen9championsvgc2026regmd-2732037303.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037303.log) |
| 456 | 2026-12-20 20:34 | pilots aggressive | Stockvishy | **Win** | 7 | 1112 → 1141 | 1172 | Gardevoir, Indeedee-F, Regidrago | Latios, Annihilape, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037371) · [file](replays/battle-gen9championsvgc2026regmd-2732037371.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037371.log) |
| 457 | 2026-12-20 20:35 | pilots minimax | Stockvishy | **Win** | 11 | 1252 → 1267 | 1106 | Rillaboom, Incineroar, Sneasler, Floette-Eternal | Heatran, Incineroar, Latias, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037614) · [file](replays/battle-gen9championsvgc2026regmd-2732037614.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037614.log) |
| 458 | 2026-12-20 20:35 | pilots aggressive | Stockvishy | **Win** | 9 | 1141 → 1170 | 1203 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Sneasler, Heatran, Rillaboom, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037660) · [file](replays/battle-gen9championsvgc2026regmd-2732037660.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037660.log) |
| 459 | 2026-12-20 20:35 | pilots erratic | Stockvishy | **Win** | 7 | 1170 → 1191 | 1121 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Charizard, Rillaboom, Regidrago, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037725) · [file](replays/battle-gen9championsvgc2026regmd-2732037725.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037725.log) |
| 460 | 2026-12-20 20:36 | pilots minimax | Stockvishy | **Win** | 7 | 1241 → 1262 | 1179 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Staraptor, Gholdengo, Rillaboom, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037800) · [file](replays/battle-gen9championsvgc2026regmd-2732037800.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037800.log) |
| 461 | 2026-12-20 20:36 | pilots erratic | Stockvishy | **Win** | 7 | 1210 → 1241 | 1299 | Dragonite, Rillaboom, Sneasler, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732037927) · [file](replays/battle-gen9championsvgc2026regmd-2732037927.html) · [log](logs/battle-gen9championsvgc2026regmd-2732037927.log) |
| 462 | 2026-12-20 20:37 | pilots aggressive | Stockvishy | **Win** | 8 | 1224 → 1252 | 1261 | Rillaboom, Garchomp, Basculegion, Floette-Eternal | Garchomp, Porygon-Z, Annihilape, Lycanroc-Dusk | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732038298) · [file](replays/battle-gen9championsvgc2026regmd-2732038298.html) · [log](logs/battle-gen9championsvgc2026regmd-2732038298.log) |
| 463 | 2026-12-20 20:37 | pilots greedy | Stockvishy | Loss | 4 | 1262 → 1240 | 1309 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Raichu, Gholdengo, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732038351) · [file](replays/battle-gen9championsvgc2026regmd-2732038351.html) · [log](logs/battle-gen9championsvgc2026regmd-2732038351.log) |
| 464 | 2026-12-20 20:38 | pilots aggressive | Stockvishy | Loss | 6 | 1240 → 1224 | 1367 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Incineroar, Rillaboom, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732038715) · [file](replays/battle-gen9championsvgc2026regmd-2732038715.html) · [log](logs/battle-gen9championsvgc2026regmd-2732038715.log) |
| 465 | 2026-12-20 20:38 | pilots greedy | Stockvishy | **Win** | 9 | 1267 → 1284 | 1157 | Staraptor, Raichu, Kingambit, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732038960) · [file](replays/battle-gen9championsvgc2026regmd-2732038960.html) · [log](logs/battle-gen9championsvgc2026regmd-2732038960.log) |
| 466 | 2026-12-20 20:45 | pilots greedy | Stockvishy | Loss | 5 | 1284 → 1255 | 1234 | Salamence, Rillaboom, Excadrill, Gholdengo | Heatran, Rillaboom, Garchomp, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732041680) · [file](replays/battle-gen9championsvgc2026regmd-2732041680.html) · [log](logs/battle-gen9championsvgc2026regmd-2732041680.log) |
| 467 | 2026-12-20 20:46 | pilots erratic | Stockvishy | **Win** | 7 | 1255 → 1293 | 1397 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Tyranitar, Milotic, Gholdengo, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732041700) · [file](replays/battle-gen9championsvgc2026regmd-2732041700.html) · [log](logs/battle-gen9championsvgc2026regmd-2732041700.log) |
| 468 | 2026-12-20 20:54 | pilots cautious | Stockvishy | Loss | 6 | 1291 → 1268 | 1316 | Rillaboom, Incineroar, Garchomp, Basculegion | Salamence, Sneasler, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732044896) · [file](replays/battle-gen9championsvgc2026regmd-2732044896.html) · [log](logs/battle-gen9championsvgc2026regmd-2732044896.log) |
| 469 | 2026-12-20 20:54 | pilots lookahead | Stockvishy | **Win** | 6 | 1293 → 1318 | 1288 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Whimsicott, Regidrago, Metagross, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732044930) · [file](replays/battle-gen9championsvgc2026regmd-2732044930.html) · [log](logs/battle-gen9championsvgc2026regmd-2732044930.log) |
| 470 | 2026-12-20 20:54 | pilots aggressive | Stockvishy | Loss | 5 | 1318 → 1291 | 1196 | Rillaboom, Incineroar, Basculegion, Garchomp | Garchomp, Rillaboom, Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045002) · [file](replays/battle-gen9championsvgc2026regmd-2732045002.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045002.log) |
| 471 | 2026-12-20 20:54 | pilots erratic | Stockvishy | Loss | 4 | 1268 → 1254 | 1440 | Gardevoir, Incineroar, Regidrago, Sneasler | Gengar, Kingambit, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045124) · [file](replays/battle-gen9championsvgc2026regmd-2732045124.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045124.log) |
| 472 | 2026-12-20 20:55 | pilots aggressive | Stockvishy | Loss | 6 | 1254 → 1235 | 1334 | Salamence, Rillaboom, Sneasler, Heatran | Kingambit, Sneasler, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045252) · [file](replays/battle-gen9championsvgc2026regmd-2732045252.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045252.log) |
| 473 | 2026-12-20 20:55 | pilots aggressive | Stockvishy | Loss | 4 | 1235 → 1212 | 1256 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Garchomp, Rillaboom, Regieleki, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045292) · [file](replays/battle-gen9championsvgc2026regmd-2732045292.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045292.log) |
| 474 | 2026-12-20 20:55 | pilots minimax | Stockvishy | **Win** | 7 | 1200 → 1235 | 1353 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Gengar, Regidrago, Ninetales-Alola, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045453) · [file](replays/battle-gen9championsvgc2026regmd-2732045453.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045453.log) |
| 475 | 2026-12-20 20:55 | pilots aggressive | Stockvishy | Loss | 5 | 1212 → 1187 | 1216 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045471) · [file](replays/battle-gen9championsvgc2026regmd-2732045471.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045471.log) |
| 476 | 2026-12-20 20:55 | pilots erratic | Stockvishy | Loss | 4 | 1187 → 1171 | 1321 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Salamence, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045513) · [file](replays/battle-gen9championsvgc2026regmd-2732045513.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045513.log) |
| 477 | 2026-12-20 20:56 | pilots lookahead | Stockvishy | **Win** | 3 | 1171 → 1200 | 1227 | Rillaboom, Froslass | Garchomp, Rillaboom, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045633) · [file](replays/battle-gen9championsvgc2026regmd-2732045633.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045633.log) |
| 478 | 2026-12-20 20:56 | pilots minimax | Stockvishy | **Win** | 9 | 1198 → 1217 | 1115 | Indeedee-F, Farigiraf, Dragonite, Kingambit | Charizard, Venusaur, Swampert, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732045728) · [file](replays/battle-gen9championsvgc2026regmd-2732045728.html) · [log](logs/battle-gen9championsvgc2026regmd-2732045728.log) |
| 479 | 2026-12-20 20:57 | pilots lookahead | Stockvishy | Loss | 5 | 1235 → 1216 | 1298 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Salamence, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732046088) · [file](replays/battle-gen9championsvgc2026regmd-2732046088.html) · [log](logs/battle-gen9championsvgc2026regmd-2732046088.log) |
| 480 | 2026-12-20 20:57 | pilots aggressive | Stockvishy | **Win** | 7 | 1226 → 1244 | 1126 | Dragonite, Indeedee-F, Basculegion, Sneasler | Swalot, Scovillain, Farigiraf, Zangoose | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732046279) · [file](replays/battle-gen9championsvgc2026regmd-2732046279.html) · [log](logs/battle-gen9championsvgc2026regmd-2732046279.log) |
| 481 | 2026-12-20 20:57 | pilots erratic | Stockvishy | Loss | 8 | 1216 → 1198 | 1311 | Froslass, Rillaboom, Garchomp, Heatran | Rillaboom, Incineroar, Salamence, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732046321) · [file](replays/battle-gen9championsvgc2026regmd-2732046321.html) · [log](logs/battle-gen9championsvgc2026regmd-2732046321.log) |
| 482 | 2026-12-20 20:58 | pilots minimax | Stockvishy | **Win** | 7 | 1244 → 1259 | 1103 | Staraptor, Glimmora, Ceruledge, Kingambit | Froslass, Arcanine-Hisui, Rillaboom, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732046640-u03ka47r1jb684it9pipenqj0noga1fpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732046640-u03ka47r1jb684it9pipenqj0noga1fpw.log) |
| 483 | 2026-12-20 21:00 | pilots aggressive | Stockvishy | Loss | 7 | 1217 → 1196 | 1277 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Salamence, Rillaboom, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047126) · [file](replays/battle-gen9championsvgc2026regmd-2732047126.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047126.log) |
| 484 | 2026-12-20 21:00 | pilots aggressive | Stockvishy | **Win** | 7 | 1196 → 1226 | 1265 | Farigiraf, Dragonite, Kingambit, Basculegion | Froslass, Heatran, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047331) · [file](replays/battle-gen9championsvgc2026regmd-2732047331.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047331.log) |
| 485 | 2026-12-20 21:00 | pilots minimax | Stockvishy | Loss | 8 | 1299 → 1271 | 1251 | Farigiraf, Kingambit, Dragonite, Basculegion | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047460) · [file](replays/battle-gen9championsvgc2026regmd-2732047460.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047460.log) |
| 486 | 2026-12-20 21:01 | pilots erratic | Stockvishy | **Win** | 6 | 1278 → 1299 | 1228 | Rillaboom, Garchomp, Basculegion, Incineroar | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047591) · [file](replays/battle-gen9championsvgc2026regmd-2732047591.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047591.log) |
| 487 | 2026-12-20 21:01 | pilots greedy | Stockvishy | **Win** | 6 | 1259 → 1278 | 1176 | Froslass, Rillaboom, Heatran, Regieleki | Archaludon, Pelipper, Basculegion-F, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047729) · [file](replays/battle-gen9championsvgc2026regmd-2732047729.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047729.log) |
| 488 | 2026-12-20 21:02 | pilots aggressive | Stockvishy | **Win** | 6 | 1271 → 1298 | 1302 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732047939) · [file](replays/battle-gen9championsvgc2026regmd-2732047939.html) · [log](logs/battle-gen9championsvgc2026regmd-2732047939.log) |
| 489 | 2026-12-20 21:02 | pilots greedy | Stockvishy | Loss | 7 | 1331 → 1309 | 1301 | Indeedee-F, Rillaboom, Dragonite, Basculegion | Incineroar, Rillaboom, Basculegion, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048031) · [file](replays/battle-gen9championsvgc2026regmd-2732048031.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048031.log) |
| 490 | 2026-12-20 21:02 | pilots aggressive | Stockvishy | **Win** | 9 | 1298 → 1331 | 1414 | Rillaboom, Froslass, Heatran, Garchomp | Gengar, Incineroar, Kommo-o, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048046) · [file](replays/battle-gen9championsvgc2026regmd-2732048046.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048046.log) |
| 491 | 2026-12-20 21:02 | pilots erratic | Stockvishy | Loss | 7 | 1230 → 1211 | 1310 | Salamence, Rillaboom, Sneasler, Excadrill | Rillaboom, Blaziken, Kingambit, Ninetales-Alola | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048178) · [file](replays/battle-gen9championsvgc2026regmd-2732048178.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048178.log) |
| 492 | 2026-12-20 21:03 | pilots erratic | Stockvishy | Loss | 3 | 1309 → 1287 | 1267 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Regieleki, Garchomp, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048226) · [file](replays/battle-gen9championsvgc2026regmd-2732048226.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048226.log) |
| 493 | 2026-12-20 21:03 | pilots greedy | Stockvishy | **Win** | 6 | 1287 → 1314 | 1313 | Staraptor, Ceruledge, Glimmora, Kingambit | Gholdengo, Milotic, Salamence, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048290) · [file](replays/battle-gen9championsvgc2026regmd-2732048290.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048290.log) |
| 494 | 2026-12-20 21:03 | pilots greedy | Stockvishy | Loss | 5 | 1314 → 1300 | 1430 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Regidrago, Sneasler, Charizard, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048404) · [file](replays/battle-gen9championsvgc2026regmd-2732048404.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048404.log) |
| 495 | 2026-12-20 21:03 | pilots lookahead | Stockvishy | Loss | 7 | 1285 → 1253 | 1187 | Rillaboom, Incineroar, Garchomp, Sneasler | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048518) · [file](replays/battle-gen9championsvgc2026regmd-2732048518.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048518.log) |
| 496 | 2026-12-20 21:03 | pilots greedy | Stockvishy | Loss | 4 | 1300 → 1285 | 1440 | Salamence, Rillaboom, Sneasler, Heatran | Froslass, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048535) · [file](replays/battle-gen9championsvgc2026regmd-2732048535.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048535.log) |
| 497 | 2026-12-20 21:04 | pilots minimax | Stockvishy | Loss | 7 | 1253 → 1230 | 1285 | Salamence, Rillaboom, Arcanine-Hisui, Raichu | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048905) · [file](replays/battle-gen9championsvgc2026regmd-2732048905.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048905.log) |
| 498 | 2026-12-20 21:04 | pilots cautious | Stockvishy | Loss | 6 | 1211 → 1194 | 1324 | Staraptor, Ninetales-Alola, Raichu, Kingambit | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732048957) · [file](replays/battle-gen9championsvgc2026regmd-2732048957.html) · [log](logs/battle-gen9championsvgc2026regmd-2732048957.log) |
| 499 | 2026-12-20 21:05 | pilots lookahead | Stockvishy | Loss | 5 | 1147 → 1121 | 1133 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Archaludon, Heatran, Altaria | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732049297) · [file](replays/battle-gen9championsvgc2026regmd-2732049297.html) · [log](logs/battle-gen9championsvgc2026regmd-2732049297.log) |
| 500 | 2026-12-20 21:05 | pilots greedy | Stockvishy | **Win** | 6 | 1149 → 1178 | 1205 | Farigiraf, Kingambit, Dragonite, Basculegion | Weavile, Mamoswine, Chandelure, Latias | [file](replays/battle-gen9championsvgc2026regmd-2732049313-gr5dsc93fwenm95uqeoha9jbluo7d83pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732049313-gr5dsc93fwenm95uqeoha9jbluo7d83pw.log) |
| 501 | 2026-12-20 21:06 | pilots erratic | Stockvishy | Loss | 8 | 1194 → 1173 | 1249 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Sneasler, Salamence, Milotic, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732049556) · [file](replays/battle-gen9championsvgc2026regmd-2732049556.html) · [log](logs/battle-gen9championsvgc2026regmd-2732049556.log) |
| 502 | 2026-12-20 21:07 | pilots erratic | Stockvishy | Loss | 9 | 1173 → 1149 | 1192 | Farigiraf, Kingambit, Basculegion, Dragonite | Raichu, Primarina, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732049761) · [file](replays/battle-gen9championsvgc2026regmd-2732049761.html) · [log](logs/battle-gen9championsvgc2026regmd-2732049761.log) |
| 503 | 2026-12-20 21:07 | pilots greedy | Stockvishy | Loss | 5 | 1178 → 1147 | 1099 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Basculegion, Pelipper, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732049943) · [file](replays/battle-gen9championsvgc2026regmd-2732049943.html) · [log](logs/battle-gen9championsvgc2026regmd-2732049943.log) |
| 504 | 2026-12-20 21:09 | pilots cautious | Stockvishy | Loss | 7 | 1091 → 1079 | 1271 | Farigiraf, Dragonite, Kingambit, Basculegion | Gholdengo, Milotic, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732050681) · [file](replays/battle-gen9championsvgc2026regmd-2732050681.html) · [log](logs/battle-gen9championsvgc2026regmd-2732050681.log) |
| 505 | 2026-12-20 21:09 | pilots cautious | Stockvishy | Loss | 5 | 1121 → 1091 | 1050 | Salamence, Rillaboom, Sneasler, Gholdengo | Charizard, Kingambit, Sneasler, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732050718) · [file](replays/battle-gen9championsvgc2026regmd-2732050718.html) · [log](logs/battle-gen9championsvgc2026regmd-2732050718.log) |
| 506 | 2026-12-20 21:16 | pilots minimax | Stockvishy | Loss | 6 | 1079 → 1066 | 1226 | Salamence, Rillaboom, Gholdengo, Sneasler | Staraptor, Gholdengo, Rillaboom, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732053278) · [file](replays/battle-gen9championsvgc2026regmd-2732053278.html) · [log](logs/battle-gen9championsvgc2026regmd-2732053278.log) |
| 507 | 2026-12-20 21:16 | pilots aggressive | Stockvishy | Loss | 5 | 1092 → 1063 | 1018 | Rillaboom, Incineroar, Floette-Eternal, Sneasler | Indeedee-F, Krookodile, Abomasnow | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732053355) · [file](replays/battle-gen9championsvgc2026regmd-2732053355.html) · [log](logs/battle-gen9championsvgc2026regmd-2732053355.log) |
| 508 | 2026-12-20 21:16 | pilots erratic | Stockvishy | Loss | 6 | 1063 → 1043 | 1048 | Dragonite, Sneasler, Kingambit, Basculegion | Farigiraf, Primarina, Baxcalibur, Blaziken | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732053373) · [file](replays/battle-gen9championsvgc2026regmd-2732053373.html) · [log](logs/battle-gen9championsvgc2026regmd-2732053373.log) |
| 509 | 2026-12-20 21:16 | pilots minimax | Stockvishy | Loss | 7 | 1066 → 1048 | 1092 | Salamence, Rillaboom, Sneasler, Raichu | Sneasler, Incineroar, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732053511) · [file](replays/battle-gen9championsvgc2026regmd-2732053511.html) · [log](logs/battle-gen9championsvgc2026regmd-2732053511.log) |
| 510 | 2026-12-20 21:17 | pilots cautious | Stockvishy | **Win** | 5 | 1048 → 1092 | 1166 | Salamence, Rillaboom, Gholdengo | Heatran, Rillaboom, Froslass, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732053736) · [file](replays/battle-gen9championsvgc2026regmd-2732053736.html) · [log](logs/battle-gen9championsvgc2026regmd-2732053736.log) |
| 511 | 2026-12-20 21:31 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1031 → 1075 | 1116 | Floette-Eternal, Rillaboom, Incineroar, Sneasler | Farigiraf, Incineroar, Golisopod, Abomasnow | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732059182) · [file](replays/battle-gen9championsvgc2026regmd-2732059182.html) · [log](logs/battle-gen9championsvgc2026regmd-2732059182.log) |
| 512 | 2026-12-20 21:31 | pilots cautious | Stockvishy | Loss | 5 | 1075 → 1057 | 1133 | Raichu, Staraptor, Kingambit, Glimmora | Kingambit, Blaziken, Regieleki, Baxcalibur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732059194) · [file](replays/battle-gen9championsvgc2026regmd-2732059194.html) · [log](logs/battle-gen9championsvgc2026regmd-2732059194.log) |
| 513 | 2026-12-20 21:31 | pilots erratic | Stockvishy | Loss | 6 | 1043 → 1031 | 1146 | Froslass, Rillaboom, Garchomp, Heatran | Heatran, Rillaboom, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732059220) · [file](replays/battle-gen9championsvgc2026regmd-2732059220.html) · [log](logs/battle-gen9championsvgc2026regmd-2732059220.log) |
| 514 | 2026-12-20 21:32 | pilots erratic | Stockvishy | Loss | 6 | 1057 → 1039 | 1059 | Sneasler, Volcarona, Kingambit, Farigiraf | Drampa, Incineroar, Indeedee-F, Armarouge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732059468) · [file](replays/battle-gen9championsvgc2026regmd-2732059468.html) · [log](logs/battle-gen9championsvgc2026regmd-2732059468.log) |
| 515 | 2026-12-20 21:33 | pilots greedy | Stockvishy | **Win** | 7 | 1078 → 1107 | 1092 | Farigiraf, Basculegion, Kingambit, Dragonite | Sneasler, Archaludon, Heatran, Altaria | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732059803) · [file](replays/battle-gen9championsvgc2026regmd-2732059803.html) · [log](logs/battle-gen9championsvgc2026regmd-2732059803.log) |
| 516 | 2026-12-20 21:34 | pilots aggressive | Stockvishy | **Win** | 8 | 1039 → 1078 | 1092 | Farigiraf, Kingambit, Dragonite, Basculegion | Latias, Chandelure, Cobalion, Mamoswine | [file](replays/battle-gen9championsvgc2026regmd-2732060207-fnoxbws7jhtdxic1hixf44cjq3gm9sppw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732060207-fnoxbws7jhtdxic1hixf44cjq3gm9sppw.log) |
| 517 | 2026-12-20 21:35 | pilots lookahead | Stockvishy | **Win** | 8 | 1107 → 1129 | 1069 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Dragalge, Indeedee-F, Slowking-Galar, Araquanid | [file](replays/battle-gen9championsvgc2026regmd-2732060600-jftqlqv9ofek0h2ultq07iv5hbco66opw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732060600-jftqlqv9ofek0h2ultq07iv5hbco66opw.log) |
| 518 | 2026-12-20 21:38 | 1.2 erratic | Stockvishy | Loss | 6 | 1129 → 1097 | 1029 | Indeedee-F, Dragonite, Sneasler, Basculegion | Rillaboom, Regieleki, Latias, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732061439) · [file](replays/battle-gen9championsvgc2026regmd-2732061439.html) · [log](logs/battle-gen9championsvgc2026regmd-2732061439.log) |
| 519 | 2026-12-20 21:38 | pilots aggressive | Stockvishy | **Win** | 2 | 1075 → 1110 | 1155 | Salamence, Sneasler | Regidrago, Sneasler, Floette-Eternal | [file](replays/battle-gen9championsvgc2026regmd-2732061740-hwc3ys6xifforj1p4foxgyks7lelo1apw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732061740-hwc3ys6xifforj1p4foxgyks7lelo1apw.log) |
| 520 | 2026-12-20 21:39 | pilots erratic | Stockvishy | **Win** | 5 | 1075 → 1099 | 1016 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Golurk, Farigiraf, Zoroark-Hisui, Mawile | [file](replays/battle-gen9championsvgc2026regmd-2732061892-0sp75rx3gielxcx16mplsmv68rofyjbpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732061892-0sp75rx3gielxcx16mplsmv68rofyjbpw.log) |
| 521 | 2026-12-20 21:39 | pilots greedy | Stockvishy | Loss | 3 | 1097 → 1075 | 1132 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Regieleki, Garchomp, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732061927) · [file](replays/battle-gen9championsvgc2026regmd-2732061927.html) · [log](logs/battle-gen9championsvgc2026regmd-2732061927.log) |
| 522 | 2026-12-20 21:39 | pilots lookahead | Stockvishy | Loss | 5 | 1107 → 1075 | 1000 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Indeedee-F, Regidrago, Sneasler, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732061987) · [file](replays/battle-gen9championsvgc2026regmd-2732061987.html) · [log](logs/battle-gen9championsvgc2026regmd-2732061987.log) |
| 523 | 2026-12-20 21:39 | pilots aggressive | Stockvishy | **Win** | 8 | 1110 → 1142 | 1209 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Raichu, Gholdengo, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062117) · [file](replays/battle-gen9championsvgc2026regmd-2732062117.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062117.log) |
| 524 | 2026-12-20 21:40 | pilots cautious | Stockvishy | Loss | 7 | 1142 → 1125 | 1250 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062305) · [file](replays/battle-gen9championsvgc2026regmd-2732062305.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062305.log) |
| 525 | 2026-12-20 21:41 | pilots minimax | Stockvishy | Loss | 6 | 1125 → 1107 | 1231 | Rillaboom, Staraptor, Arcanine-Hisui, Milotic | Garchomp, Farigiraf, Camerupt, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062603) · [file](replays/battle-gen9championsvgc2026regmd-2732062603.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062603.log) |
| 526 | 2026-12-20 21:41 | pilots greedy | Stockvishy | Loss | 5 | 1099 → 1075 | 1116 | Sneasler, Garchomp, Basculegion, Incineroar | Greninja, Incineroar, Farigiraf, Clefable | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062770) · [file](replays/battle-gen9championsvgc2026regmd-2732062770.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062770.log) |
| 527 | 2026-12-20 21:41 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1146 → 1172 | 1158 | Froslass, Regieleki, Primarina, Heatran | Corviknight, Ninetales-Alola, Arcanine-Hisui, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062805) · [file](replays/battle-gen9championsvgc2026regmd-2732062805.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062805.log) |
| 528 | 2026-12-20 21:41 | 1.2 cautious | Stockvishy | Loss | 10 | 1112 → 1090 | 1160 | Froslass, Heatran, Regieleki, Garchomp | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732062875) · [file](replays/battle-gen9championsvgc2026regmd-2732062875.html) · [log](logs/battle-gen9championsvgc2026regmd-2732062875.log) |
| 529 | 2026-12-20 21:42 | 1.2 greedy | Stockvishy | **Win** | 4 | 1075 → 1112 | 1180 | Kingambit, Sneasler, Basculegion, Dragonite | Sneasler, Heatran, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063103) · [file](replays/battle-gen9championsvgc2026regmd-2732063103.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063103.log) |
| 530 | 2026-12-20 21:43 | pilots greedy | Stockvishy | **Win** | 7 | 1076 → 1120 | 1289 | Salamence, Rillaboom, Gholdengo, Excadrill | Salamence, Rillaboom, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063374) · [file](replays/battle-gen9championsvgc2026regmd-2732063374.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063374.log) |
| 531 | 2026-12-20 21:43 | 1.2 cautious | Stockvishy | Loss | 5 | 1090 → 1076 | 1231 | Basculegion, Garchomp, Sneasler, Rillaboom | Kingambit, Staraptor, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063462) · [file](replays/battle-gen9championsvgc2026regmd-2732063462.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063462.log) |
| 532 | 2026-12-20 21:43 | 1.2 minimax | Stockvishy | **Win** | 7 | 1120 → 1146 | 1132 | Regieleki, Heatran, Froslass, Rillaboom | Garchomp, Rillaboom, Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063597) · [file](replays/battle-gen9championsvgc2026regmd-2732063597.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063597.log) |
| 533 | 2026-12-20 21:44 | pilots minimax | Stockvishy | Loss | 12 | 1143 → 1114 | 1089 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Floette-Eternal, Incineroar, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063647) · [file](replays/battle-gen9championsvgc2026regmd-2732063647.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063647.log) |
| 534 | 2026-12-20 21:44 | pilots lookahead | Stockvishy | **Win** | 2 | 1172 → 1190 | 1066 | Farigiraf, Kingambit, Basculegion | Gardevoir, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732063777) · [file](replays/battle-gen9championsvgc2026regmd-2732063777.html) · [log](logs/battle-gen9championsvgc2026regmd-2732063777.log) |
| 535 | 2026-12-20 21:45 | pilots erratic | Stockvishy | Loss | 7 | 1190 → 1171 | 1252 | Rillaboom, Incineroar, Basculegion, Garchomp | Salamence, Incineroar, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732064168) · [file](replays/battle-gen9championsvgc2026regmd-2732064168.html) · [log](logs/battle-gen9championsvgc2026regmd-2732064168.log) |
| 536 | 2026-12-20 21:46 | pilots erratic | Stockvishy | Loss | 17 | 1165 → 1139 | 1158 | Staraptor, Raichu, Kingambit, Ceruledge | Raichu, Regieleki, Terrakion, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732064402) · [file](replays/battle-gen9championsvgc2026regmd-2732064402.html) · [log](logs/battle-gen9championsvgc2026regmd-2732064402.log) |
| 537 | 2026-12-20 21:46 | pilots aggressive | Stockvishy | Loss | 6 | 1171 → 1143 | 1126 | Salamence, Rillaboom, Sneasler, Gholdengo | Pelipper, Basculegion-F, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732064491) · [file](replays/battle-gen9championsvgc2026regmd-2732064491.html) · [log](logs/battle-gen9championsvgc2026regmd-2732064491.log) |
| 538 | 2026-12-20 21:46 | 1.2 lookahead | Stockvishy | **Win** | 0 | 1114 → 1141 | 1145 |  |  | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732064602) · [file](replays/battle-gen9championsvgc2026regmd-2732064602.html) · [log](logs/battle-gen9championsvgc2026regmd-2732064602.log) |
| 539 | 2026-12-20 21:48 | pilots minimax | Stockvishy | **Win** | 5 | 1141 → 1165 | 1125 | Salamence, Rillaboom, Gholdengo, Tyranitar | Metagross, Whimsicott, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065103) · [file](replays/battle-gen9championsvgc2026regmd-2732065103.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065103.log) |
| 540 | 2026-12-20 21:48 | 1.2 lookahead | Stockvishy | **Win** | 4 | 1155 → 1181 | 1166 | Arcanine-Hisui, Rillaboom, Raichu, Gholdengo | Pelipper, Swampert, Farigiraf, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065129) · [file](replays/battle-gen9championsvgc2026regmd-2732065129.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065129.log) |
| 541 | 2026-12-20 21:48 | pilots aggressive | Stockvishy | Loss | 5 | 1181 → 1152 | 1122 | Staraptor, Kingambit, Ceruledge, Glimmora | Farigiraf, Spiritomb, Golisopod, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065257) · [file](replays/battle-gen9championsvgc2026regmd-2732065257.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065257.log) |
| 542 | 2026-12-20 21:48 | 1.2 greedy | Stockvishy | **Win** | 0 | 1139 → 1155 | 1014 |  |  | [file](replays/battle-gen9championsvgc2026regmd-2732065452-kt3fh6ub0teb6abomac641831jvbllwpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065452-kt3fh6ub0teb6abomac641831jvbllwpw.log) |
| 543 | 2026-12-20 21:49 | pilots aggressive | Stockvishy | Loss | 7 | 1152 → 1134 | 1246 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065611) · [file](replays/battle-gen9championsvgc2026regmd-2732065611.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065611.log) |
| 544 | 2026-12-20 21:49 | 1.2 cautious | Stockvishy | **Win** | 5 | 1134 → 1172 | 1338 | Dragonite, Rillaboom, Basculegion, Sneasler | Salamence, Incineroar, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065800) · [file](replays/battle-gen9championsvgc2026regmd-2732065800.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065800.log) |
| 545 | 2026-12-20 21:50 | pilots greedy | Stockvishy | Loss | 5 | 1170 → 1143 | 1145 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Primarina, Rillaboom, Salamence, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732065906) · [file](replays/battle-gen9championsvgc2026regmd-2732065906.html) · [log](logs/battle-gen9championsvgc2026regmd-2732065906.log) |
| 546 | 2026-12-20 21:50 | pilots cautious | Stockvishy | **Win** | 6 | 1168 → 1183 | 1028 | Gardevoir, Incineroar, Sneasler, Regidrago | Meganium, Tyranitar, Sneasler, Mamoswine | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066074) · [file](replays/battle-gen9championsvgc2026regmd-2732066074.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066074.log) |
| 547 | 2026-12-20 21:50 | 1.2 erratic | Stockvishy | Loss | 4 | 1172 → 1143 | 1122 | Volcarona, Dragonite, Basculegion, Sneasler | Regidrago, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066087) · [file](replays/battle-gen9championsvgc2026regmd-2732066087.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066087.log) |
| 548 | 2026-12-20 21:51 | 1.2 minimax | Stockvishy | **Win** | 7 | 1143 → 1170 | 1176 | Gholdengo, Rillaboom, Sneasler, Tyranitar | Kingambit, Floette-Eternal, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066397) · [file](replays/battle-gen9championsvgc2026regmd-2732066397.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066397.log) |
| 549 | 2026-12-20 21:52 | 1.2 aggressive | Stockvishy | **Win** | 4 | 1161 → 1180 | 1070 | Farigiraf, Dragonite, Basculegion | Staraptor, Regieleki, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066544) · [file](replays/battle-gen9championsvgc2026regmd-2732066544.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066544.log) |
| 550 | 2026-12-20 21:52 | 1.2 minimax | Stockvishy | **Win** | 4 | 1143 → 1168 | 1138 | Raichu, Arcanine-Hisui, Milotic | Froslass, Rillaboom, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066686) · [file](replays/battle-gen9championsvgc2026regmd-2732066686.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066686.log) |
| 551 | 2026-12-20 21:52 | pilots cautious | Stockvishy | Loss | 7 | 1183 → 1161 | 1231 | Froslass, Rillaboom, Garchomp, Heatran | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732066788) · [file](replays/battle-gen9championsvgc2026regmd-2732066788.html) · [log](logs/battle-gen9championsvgc2026regmd-2732066788.log) |
| 552 | 2026-12-20 21:53 | 1.2 erratic | Stockvishy | **Win** | 9 | 1193 → 1227 | 1300 | Gholdengo, Rillaboom, Tyranitar, Excadrill | Salamence, Sneasler, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067134) · [file](replays/battle-gen9championsvgc2026regmd-2732067134.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067134.log) |
| 553 | 2026-12-20 21:53 | pilots cautious | Stockvishy | Loss | 6 | 1180 → 1162 | 1277 | Dragonite, Rillaboom, Indeedee-F, Sneasler | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067232) · [file](replays/battle-gen9championsvgc2026regmd-2732067232.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067232.log) |
| 554 | 2026-12-20 21:53 | 1.2 minimax | Stockvishy | **Win** | 6 | 1162 → 1193 | 1254 | Raichu, Arcanine-Hisui, Annihilape, Kingambit | Raichu, Gholdengo, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067250) · [file](replays/battle-gen9championsvgc2026regmd-2732067250.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067250.log) |
| 555 | 2026-12-20 21:54 | 1.2 aggressive | Stockvishy | **Win** | 8 | 1227 → 1246 | 1145 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067421) · [file](replays/battle-gen9championsvgc2026regmd-2732067421.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067421.log) |
| 556 | 2026-12-20 21:54 | pilots cautious | Stockvishy | **Win** | 13 | 1246 → 1269 | 1221 | Rillaboom, Garchomp, Incineroar, Sneasler | Scovillain, Kingambit, Tatsugiri, Dondozo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067496) · [file](replays/battle-gen9championsvgc2026regmd-2732067496.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067496.log) |
| 557 | 2026-12-20 21:54 | pilots lookahead | Stockvishy | **Win** | 9 | 1246 → 1267 | 1185 | Salamence, Rillaboom, Excadrill, Sneasler | Gogoat, Incineroar, Raichu, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067565) · [file](replays/battle-gen9championsvgc2026regmd-2732067565.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067565.log) |
| 558 | 2026-12-20 21:55 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1270 → 1297 | 1298 | Tyranitar, Excadrill, Rillaboom, Sneasler | Charizard, Whimsicott, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732067792) · [file](replays/battle-gen9championsvgc2026regmd-2732067792.html) · [log](logs/battle-gen9championsvgc2026regmd-2732067792.log) |
| 559 | 2026-12-20 21:56 | pilots erratic | Stockvishy | Loss | 4 | 1267 → 1247 | 1338 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Whimsicott, Regidrago, Sneasler, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732068333) · [file](replays/battle-gen9championsvgc2026regmd-2732068333.html) · [log](logs/battle-gen9championsvgc2026regmd-2732068333.log) |
| 560 | 2026-12-20 21:56 | 1.2 erratic | Stockvishy | **Win** | 7 | 1247 → 1270 | 1221 | Basculegion, Garchomp, Rillaboom, Sneasler | Staraptor, Gholdengo, Rillaboom, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732068389) · [file](replays/battle-gen9championsvgc2026regmd-2732068389.html) · [log](logs/battle-gen9championsvgc2026regmd-2732068389.log) |
| 561 | 2026-12-20 21:57 | 1.2 greedy | Stockvishy | Loss | 8 | 1285 → 1257 | 1249 | Rillaboom, Sneasler, Garchomp, Floette-Eternal | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732068606) · [file](replays/battle-gen9championsvgc2026regmd-2732068606.html) · [log](logs/battle-gen9championsvgc2026regmd-2732068606.log) |
| 562 | 2026-12-20 21:58 | pilots cautious | Stockvishy | Loss | 5 | 1297 → 1264 | 1184 | Salamence, Rillaboom, Gholdengo, Sneasler | Metagross, Whimsicott, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069007) · [file](replays/battle-gen9championsvgc2026regmd-2732069007.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069007.log) |
| 563 | 2026-12-20 21:59 | pilots erratic | Stockvishy | Loss | 7 | 1264 → 1246 | 1368 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Whimsicott, Regidrago, Gengar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069173) · [file](replays/battle-gen9championsvgc2026regmd-2732069173.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069173.log) |
| 564 | 2026-12-20 21:59 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1269 → 1285 | 1141 | Dragonite, Sneasler, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069258) · [file](replays/battle-gen9championsvgc2026regmd-2732069258.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069258.log) |
| 565 | 2026-12-20 21:59 | pilots aggressive | Stockvishy | Loss | 5 | 1257 → 1225 | 1162 | Gardevoir, Incineroar, Regidrago, Sneasler | Regieleki, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069471) · [file](replays/battle-gen9championsvgc2026regmd-2732069471.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069471.log) |
| 566 | 2026-12-20 22:00 | pilots lookahead | Stockvishy | Loss | 9 | 1225 → 1201 | 1237 | Rillaboom, Incineroar, Sneasler, Garchomp | Pelipper, Golisopod, Basculegion-F, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069641) · [file](replays/battle-gen9championsvgc2026regmd-2732069641.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069641.log) |
| 567 | 2026-12-20 22:00 | pilots cautious | Stockvishy | Loss | 4 | 1201 → 1171 | 1126 | Rillaboom, Staraptor, Arcanine-Hisui, Gholdengo | Farigiraf, Incineroar, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069654) · [file](replays/battle-gen9championsvgc2026regmd-2732069654.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069654.log) |
| 568 | 2026-12-20 22:00 | pilots aggressive | Stockvishy | Loss | 6 | 1171 → 1152 | 1256 | Rillaboom, Incineroar, Garchomp, Sneasler | Sylveon, Farigiraf, Heatran, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069675) · [file](replays/battle-gen9championsvgc2026regmd-2732069675.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069675.log) |
| 569 | 2026-12-20 22:00 | 1.2 cautious | Stockvishy | Loss | 7 | 1152 → 1137 | 1323 | Salamence, Annihilape, Rillaboom, Kingambit | Sneasler, Floette-Eternal, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732069838) · [file](replays/battle-gen9championsvgc2026regmd-2732069838.html) · [log](logs/battle-gen9championsvgc2026regmd-2732069838.log) |
| 570 | 2026-12-20 22:01 | pilots minimax | Stockvishy | Loss | 15 | 1116 → 1104 | 1314 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Heatran, Dragapult, Rillaboom, Glimmora | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732070139) · [file](replays/battle-gen9championsvgc2026regmd-2732070139.html) · [log](logs/battle-gen9championsvgc2026regmd-2732070139.log) |
| 571 | 2026-12-20 22:01 | pilots erratic | Stockvishy | Loss | 29 | 1137 → 1119 | 1241 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Raichu, Gholdengo, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732070183) · [file](replays/battle-gen9championsvgc2026regmd-2732070183.html) · [log](logs/battle-gen9championsvgc2026regmd-2732070183.log) |
| 572 | 2026-12-20 22:02 | 1.2 greedy | Stockvishy | **Win** | 4 | 1119 → 1136 | 1000 | Rillaboom, Heatran, Primarina, Raichu | Armarouge, Indeedee-F, Latios, Conkeldurr | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732070288) · [file](replays/battle-gen9championsvgc2026regmd-2732070288.html) · [log](logs/battle-gen9championsvgc2026regmd-2732070288.log) |
| 573 | 2026-12-20 22:02 | pilots cautious | Stockvishy | **Win** | 6 | 1136 → 1161 | 1131 | Salamence, Rillaboom, Arcanine-Hisui | Staraptor, Rillaboom, Incineroar, Latias | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732070422) · [file](replays/battle-gen9championsvgc2026regmd-2732070422.html) · [log](logs/battle-gen9championsvgc2026regmd-2732070422.log) |
| 574 | 2026-12-20 22:04 | pilots cautious | Stockvishy | Loss | 6 | 1161 → 1143 | 1255 | Salamence, Sneasler, Rillaboom, Primarina | Rillaboom, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732071101) · [file](replays/battle-gen9championsvgc2026regmd-2732071101.html) · [log](logs/battle-gen9championsvgc2026regmd-2732071101.log) |
| 575 | 2026-12-20 22:04 | pilots lookahead | Stockvishy | Loss | 6 | 1143 → 1116 | 1118 | Dragonite, Sneasler, Milotic, Basculegion | Typhlosion-Hisui, Whimsicott, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732071205) · [file](replays/battle-gen9championsvgc2026regmd-2732071205.html) · [log](logs/battle-gen9championsvgc2026regmd-2732071205.log) |
| 576 | 2026-12-20 22:05 | 1.2 aggressive | Stockvishy | Loss | 6 | 1104 → 1081 | 1132 | Incineroar, Sneasler, Gengar, Regidrago | Jolteon, Primarina, Kingambit, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732071347) · [file](replays/battle-gen9championsvgc2026regmd-2732071347.html) · [log](logs/battle-gen9championsvgc2026regmd-2732071347.log) |
| 577 | 2026-12-20 22:07 | pilots greedy | Stockvishy | **Win** | 5 | 1107 → 1129 | 1069 | Indeedee-F, Farigiraf, Kingambit | Rillaboom, Heatran, Salamence, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732072079-laant56p56ll6hhgnofh821ur6ilvu7pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732072079-laant56p56ll6hhgnofh821ur6ilvu7pw.log) |
| 578 | 2026-12-20 22:08 | 1.2 erratic | Stockvishy | **Win** | 2 | 1081 → 1107 | 1054 | Arcanine-Hisui, Rillaboom | Bastiodon, Tsareena, Zoroark-Hisui, Indeedee | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732072448) · [file](replays/battle-gen9championsvgc2026regmd-2732072448.html) · [log](logs/battle-gen9championsvgc2026regmd-2732072448.log) |
| 579 | 2026-12-20 22:08 | 1.2 lookahead | Stockvishy | Loss | 7 | 1129 → 1103 | 1110 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732072710) · [file](replays/battle-gen9championsvgc2026regmd-2732072710.html) · [log](logs/battle-gen9championsvgc2026regmd-2732072710.log) |
| 580 | 2026-12-20 22:09 | pilots minimax | Stockvishy | Loss | 7 | 1127 → 1098 | 1064 | Farigiraf, Dragonite, Kingambit, Basculegion | Tatsugiri, Regieleki, Dondozo, Meowscarada | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732072949) · [file](replays/battle-gen9championsvgc2026regmd-2732072949.html) · [log](logs/battle-gen9championsvgc2026regmd-2732072949.log) |
| 581 | 2026-12-20 22:09 | pilots lookahead | Stockvishy | **Win** | 3 | 1103 → 1127 | 1092 | Froslass, Heatran, Garchomp | Torkoal, Venusaur, Vileplume, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732073041) · [file](replays/battle-gen9championsvgc2026regmd-2732073041.html) · [log](logs/battle-gen9championsvgc2026regmd-2732073041.log) |
| 582 | 2026-12-20 22:09 | 1.2 greedy | Stockvishy | Loss | 11 | 1098 → 1070 | 1047 | Sneasler, Rillaboom, Salamence, Excadrill | Incineroar, Salamence, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732073079) · [file](replays/battle-gen9championsvgc2026regmd-2732073079.html) · [log](logs/battle-gen9championsvgc2026regmd-2732073079.log) |
| 583 | 2026-12-20 22:11 | pilots erratic | Stockvishy | **Win** | 3 | 1104 → 1132 | 1148 | Salamence, Sneasler, Primarina | Sneasler, Archaludon, Heatran, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732073715) · [file](replays/battle-gen9championsvgc2026regmd-2732073715.html) · [log](logs/battle-gen9championsvgc2026regmd-2732073715.log) |
| 584 | 2026-12-20 22:11 | pilots greedy | Stockvishy | **Win** | 8 | 1132 → 1149 | 1022 | Froslass, Rillaboom, Heatran, Garchomp | Ninetales-Alola, Garchomp, Gholdengo, Baxcalibur | [file](replays/battle-gen9championsvgc2026regmd-2732073761-69euwrwbkgokw257g6nd7tfm8o7xoslpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732073761-69euwrwbkgokw257g6nd7tfm8o7xoslpw.log) |
| 585 | 2026-12-20 22:13 | 1.2 greedy | Stockvishy | **Win** | 4 | 1070 → 1104 | 1129 | Annihilape, Rillaboom, Arcanine-Hisui | Farigiraf, Greninja, Camerupt, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732074587) · [file](replays/battle-gen9championsvgc2026regmd-2732074587.html) · [log](logs/battle-gen9championsvgc2026regmd-2732074587.log) |
| 586 | 2026-12-20 22:14 | 1.2 lookahead | Stockvishy | Loss | 11 | 1149 → 1126 | 1178 | Dragonite, Sneasler, Volcarona, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732074943) · [file](replays/battle-gen9championsvgc2026regmd-2732074943.html) · [log](logs/battle-gen9championsvgc2026regmd-2732074943.log) |
| 587 | 2026-12-20 22:14 | pilots lookahead | Stockvishy | **Win** | 7 | 1126 → 1153 | 1160 | Staraptor, Kingambit, Glimmora, Ceruledge | Espathra, Incineroar, Politoed, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732074964) · [file](replays/battle-gen9championsvgc2026regmd-2732074964.html) · [log](logs/battle-gen9championsvgc2026regmd-2732074964.log) |
| 588 | 2026-12-20 22:15 | 1.2 greedy | Stockvishy | **Win** | 9 | 1153 → 1184 | 1231 | Raichu, Arcanine-Hisui, Staraptor, Rillaboom | Whimsicott, Zangoose, Staraptor, Cinderace | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732075054) · [file](replays/battle-gen9championsvgc2026regmd-2732075054.html) · [log](logs/battle-gen9championsvgc2026regmd-2732075054.log) |
| 589 | 2026-12-20 22:16 | pilots erratic | Stockvishy | Loss | 12 | 1244 → 1215 | 1183 | Salamence, Rillaboom, Gholdengo, Sneasler | Scovillain, Zangoose, Tatsugiri, Dondozo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732075499) · [file](replays/battle-gen9championsvgc2026regmd-2732075499.html) · [log](logs/battle-gen9championsvgc2026regmd-2732075499.log) |
| 590 | 2026-12-20 22:17 | pilots lookahead | Stockvishy | **Win** | 4 | 1240 → 1260 | 1168 | Salamence, Sneasler, Primarina | Weavile, Mamoswine, Whimsicott, Chandelure | [file](replays/battle-gen9championsvgc2026regmd-2732076018-uo93pnypgha2pfvgjp0jrwuw2c0u676pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732076018-uo93pnypgha2pfvgjp0jrwuw2c0u676pw.log) |
| 591 | 2026-12-20 22:18 | 1.2 cautious | Stockvishy | **Win** | 7 | 1184 → 1211 | 1208 | Tyranitar, Excadrill, Gholdengo, Rillaboom | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732076455) · [file](replays/battle-gen9championsvgc2026regmd-2732076455.html) · [log](logs/battle-gen9championsvgc2026regmd-2732076455.log) |
| 592 | 2026-12-20 22:19 | 1.2 minimax | Stockvishy | **Win** | 4 | 1211 → 1244 | 1321 | Basculegion, Sneasler, Dragonite | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732076624) · [file](replays/battle-gen9championsvgc2026regmd-2732076624.html) · [log](logs/battle-gen9championsvgc2026regmd-2732076624.log) |
| 593 | 2026-12-20 22:19 | 1.2 erratic | Stockvishy | **Win** | 5 | 1266 → 1287 | 1212 | Gardevoir, Indeedee-F, Regidrago | Regidrago, Flamigo, Dondozo, Tatsugiri-Stretchy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732076826) · [file](replays/battle-gen9championsvgc2026regmd-2732076826.html) · [log](logs/battle-gen9championsvgc2026regmd-2732076826.log) |
| 594 | 2026-12-20 22:20 | 1.2 erratic | Stockvishy | **Win** | 6 | 1215 → 1240 | 1216 | Regieleki, Garchomp, Froslass, Heatran | Archaludon, Pelipper, Basculegion-F, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732076977) · [file](replays/battle-gen9championsvgc2026regmd-2732076977.html) · [log](logs/battle-gen9championsvgc2026regmd-2732076977.log) |
| 595 | 2026-12-20 22:20 | 1.2 minimax | Stockvishy | **Win** | 19 | 1260 → 1286 | 1275 | Sneasler, Heatran, Salamence, Rillaboom | Salamence, Sneasler, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732077156) · [file](replays/battle-gen9championsvgc2026regmd-2732077156.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077156.log) |
| 596 | 2026-12-20 22:20 | 1.2 greedy | Stockvishy | **Win** | 6 | 1254 → 1289 | 1399 | Basculegion, Dragonite, Sneasler, Kingambit | Swampert, Venusaur, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732077212) · [file](replays/battle-gen9championsvgc2026regmd-2732077212.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077212.log) |
| 597 | 2026-12-20 22:22 | pilots erratic | Stockvishy | Loss | 5 | 1286 → 1266 | 1355 | Indeedee-F, Dragonite, Milotic, Rillaboom | Gengar, Regidrago, Kingambit, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732077631) · [file](replays/battle-gen9championsvgc2026regmd-2732077631.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077631.log) |
| 598 | 2026-12-20 22:22 | 1.2 cautious | Stockvishy | Loss | 7 | 1287 → 1254 | 1179 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Heatran, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732077702) · [file](replays/battle-gen9championsvgc2026regmd-2732077702.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077702.log) |
| 599 | 2026-12-20 22:22 | pilots minimax | Stockvishy | **Win** | 7 | 1328 → 1341 | 1207 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Rillaboom, Latias, Heatran, Flamigo | [file](replays/battle-gen9championsvgc2026regmd-2732077897-qsyxds9vlll7gopqfa126l7i6lxctqipw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077897-qsyxds9vlll7gopqfa126l7i6lxctqipw.log) |
| 600 | 2026-12-20 22:23 | 1.2 greedy | Stockvishy | **Win** | 8 | 1341 → 1360 | 1318 | Dragonite, Sneasler, Milotic, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732077976) · [file](replays/battle-gen9championsvgc2026regmd-2732077976.html) · [log](logs/battle-gen9championsvgc2026regmd-2732077976.log) |
| 601 | 2026-12-20 22:23 | 1.2 erratic | Stockvishy | **Win** | 6 | 1289 → 1307 | 1187 | Glimmora, Staraptor, Ninetales-Alola | Basculegion-F, Pelipper, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078031) · [file](replays/battle-gen9championsvgc2026regmd-2732078031.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078031.log) |
| 602 | 2026-12-20 22:23 | 1.2 greedy | Stockvishy | **Win** | 5 | 1307 → 1328 | 1322 | Ninetales-Alola, Glimmora | Incineroar, Rillaboom, Sneasler, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078199) · [file](replays/battle-gen9championsvgc2026regmd-2732078199.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078199.log) |
| 603 | 2026-12-20 22:24 | 1.2 minimax | Stockvishy | Loss | 5 | 1360 → 1346 | 1466 | Incineroar, Rillaboom, Sneasler, Basculegion | Staraptor, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078445) · [file](replays/battle-gen9championsvgc2026regmd-2732078445.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078445.log) |
| 604 | 2026-12-20 22:25 | pilots minimax | Stockvishy | Loss | 13 | 1347 → 1326 | 1350 | Rillaboom, Froslass, Heatran, Garchomp | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078647) · [file](replays/battle-gen9championsvgc2026regmd-2732078647.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078647.log) |
| 605 | 2026-12-20 22:25 | pilots aggressive | Stockvishy | Loss | 6 | 1346 → 1326 | 1347 | Rillaboom, Froslass, Garchomp, Primarina | Charizard, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078738) · [file](replays/battle-gen9championsvgc2026regmd-2732078738.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078738.log) |
| 606 | 2026-12-20 22:25 | pilots lookahead | Stockvishy | **Win** | 10 | 1340 → 1362 | 1344 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Staraptor, Gholdengo, Sinistcha, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732078906) · [file](replays/battle-gen9championsvgc2026regmd-2732078906.html) · [log](logs/battle-gen9championsvgc2026regmd-2732078906.log) |
| 607 | 2026-12-20 22:26 | 1.2 cautious | Stockvishy | **Win** | 4 | 1326 → 1347 | 1337 | Indeedee-F, Sneasler, Gardevoir, Regidrago | Gengar, Kingambit, Garchomp, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732079072) · [file](replays/battle-gen9championsvgc2026regmd-2732079072.html) · [log](logs/battle-gen9championsvgc2026regmd-2732079072.log) |
| 608 | 2026-12-20 22:26 | 1.2 erratic | Stockvishy | Loss | 3 | 1362 → 1334 | 1208 | Salamence, Arcanine-Hisui, Rillaboom, Kingambit | Tatsugiri-Stretchy, Regidrago, Flamigo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732079285) · [file](replays/battle-gen9championsvgc2026regmd-2732079285.html) · [log](logs/battle-gen9championsvgc2026regmd-2732079285.log) |
| 609 | 2026-12-20 22:27 | 1.2 cautious | Stockvishy | **Win** | 7 | 1326 → 1340 | 1186 | Dragonite, Sneasler, Farigiraf, Basculegion | Salamence, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732079719) · [file](replays/battle-gen9championsvgc2026regmd-2732079719.html) · [log](logs/battle-gen9championsvgc2026regmd-2732079719.log) |
| 610 | 2026-12-20 22:28 | 1.2 cautious | Stockvishy | **Win** | 5 | 1338 → 1357 | 1326 | Kingambit, Dragonite, Basculegion, Sneasler | Incineroar, Regidrago, Primarina, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732079891) · [file](replays/battle-gen9championsvgc2026regmd-2732079891.html) · [log](logs/battle-gen9championsvgc2026regmd-2732079891.log) |
| 611 | 2026-12-20 22:28 | 1.2 minimax | Stockvishy | **Win** | 6 | 1332 → 1354 | 1369 | Sneasler, Gengar, Regidrago, Gardevoir | Swampert, Pelipper, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080002) · [file](replays/battle-gen9championsvgc2026regmd-2732080002.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080002.log) |
| 612 | 2026-12-20 22:28 | pilots lookahead | Stockvishy | Loss | 8 | 1334 → 1308 | 1225 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080075) · [file](replays/battle-gen9championsvgc2026regmd-2732080075.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080075.log) |
| 613 | 2026-12-20 22:29 | 1.2 aggressive | Stockvishy | **Win** | 4 | 1308 → 1332 | 1384 | Dragonite, Sneasler, Kingambit | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080284) · [file](replays/battle-gen9championsvgc2026regmd-2732080284.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080284.log) |
| 614 | 2026-12-20 22:30 | pilots minimax | Stockvishy | Loss | 9 | 1354 → 1338 | 1426 | Staraptor, Ninetales-Alola, Ceruledge, Glimmora | Floette-Eternal, Garchomp, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080552) · [file](replays/battle-gen9championsvgc2026regmd-2732080552.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080552.log) |
| 615 | 2026-12-20 22:30 | 1.2 aggressive | Stockvishy | **Win** | 8 | 1339 → 1358 | 1344 | Dragonite, Rillaboom, Sneasler, Basculegion | Pelipper, Venusaur, Archaludon, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080587) · [file](replays/battle-gen9championsvgc2026regmd-2732080587.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080587.log) |
| 616 | 2026-12-20 22:30 | pilots aggressive | Stockvishy | Loss | 6 | 1336 → 1314 | 1294 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080642) · [file](replays/battle-gen9championsvgc2026regmd-2732080642.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080642.log) |
| 617 | 2026-12-20 22:30 | pilots aggressive | Stockvishy | Loss | 5 | 1357 → 1336 | 1341 | Indeedee-F, Rillaboom, Dragonite, Basculegion | Regieleki, Garchomp, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732080686) · [file](replays/battle-gen9championsvgc2026regmd-2732080686.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080686.log) |
| 618 | 2026-12-20 22:30 | 1.2 minimax | Stockvishy | **Win** | 3 | 1314 → 1339 | 1412 | Volcarona, Farigiraf, Kingambit | Froslass, Basculegion, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732080767-30dmf6g0vm45nk5rg1ujl1i5o9lugmypw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732080767-30dmf6g0vm45nk5rg1ujl1i5o9lugmypw.log) |
| 619 | 2026-12-20 22:31 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1358 → 1370 | 1220 | Raichu, Sneasler | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081032) · [file](replays/battle-gen9championsvgc2026regmd-2732081032.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081032.log) |
| 620 | 2026-12-20 22:32 | 1.2 lookahead | Stockvishy | **Win** | 2 | 1347 → 1361 | 1240 | Tyranitar, Sneasler, Excadrill | Farigiraf, Tatsugiri | [file](replays/battle-gen9championsvgc2026regmd-2732081282-3rpir902l6kvubhg8mdjeaw6ctxa1ctpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081282-3rpir902l6kvubhg8mdjeaw6ctxa1ctpw.log) |
| 621 | 2026-12-20 22:32 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1325 → 1344 | 1328 | Annihilape, Raichu, Kingambit, Rillaboom | Excadrill, Staraptor, Milotic, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081394) · [file](replays/battle-gen9championsvgc2026regmd-2732081394.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081394.log) |
| 622 | 2026-12-20 22:32 | pilots greedy | Stockvishy | Loss | 8 | 1370 → 1347 | 1312 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Sneasler, Salamence, Milotic, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081418) · [file](replays/battle-gen9championsvgc2026regmd-2732081418.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081418.log) |
| 623 | 2026-12-20 22:33 | 1.2 minimax | Stockvishy | Loss | 10 | 1340 → 1325 | 1432 | Rillaboom, Sneasler, Dragonite, Basculegion | Salamence, Basculegion, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081656) · [file](replays/battle-gen9championsvgc2026regmd-2732081656.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081656.log) |
| 624 | 2026-12-20 22:33 | pilots minimax | Stockvishy | Loss | 5 | 1361 → 1340 | 1342 | Rillaboom, Incineroar, Basculegion, Garchomp | Garchomp, Rillaboom, Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081687) · [file](replays/battle-gen9championsvgc2026regmd-2732081687.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081687.log) |
| 625 | 2026-12-20 22:33 | 1.2 lookahead | Stockvishy | **Win** | 6 | 1344 → 1368 | 1416 | Primarina, Rillaboom, Salamence, Sneasler | Gengar, Raichu, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081781) · [file](replays/battle-gen9championsvgc2026regmd-2732081781.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081781.log) |
| 626 | 2026-12-20 22:34 | 1.2 cautious | Stockvishy | **Win** | 6 | 1348 → 1364 | 1290 | Staraptor, Milotic, Arcanine-Hisui | Staraptor, Gholdengo, Milotic, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081913) · [file](replays/battle-gen9championsvgc2026regmd-2732081913.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081913.log) |
| 627 | 2026-12-20 22:34 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1350 → 1372 | 1380 | Sneasler, Gengar, Regidrago | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732081934) · [file](replays/battle-gen9championsvgc2026regmd-2732081934.html) · [log](logs/battle-gen9championsvgc2026regmd-2732081934.log) |
| 628 | 2026-12-20 22:34 | 1.2 erratic | Stockvishy | Loss | 6 | 1368 → 1350 | 1410 | Rillaboom, Heatran, Salamence, Sneasler | Gengar, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082028) · [file](replays/battle-gen9championsvgc2026regmd-2732082028.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082028.log) |
| 629 | 2026-12-20 22:34 | pilots greedy | Stockvishy | Loss | 7 | 1372 → 1348 | 1309 | Salamence, Rillaboom, Heatran, Sneasler | Gholdengo, Sneasler, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082169) · [file](replays/battle-gen9championsvgc2026regmd-2732082169.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082169.log) |
| 630 | 2026-12-20 22:35 | 1.2 aggressive | Stockvishy | Loss | 6 | 1352 → 1326 | 1271 | Annihilape, Raichu, Rillaboom, Kingambit | Excadrill, Staraptor, Gholdengo, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082276) · [file](replays/battle-gen9championsvgc2026regmd-2732082276.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082276.log) |
| 631 | 2026-12-20 22:35 | 1.2 cautious | Stockvishy | **Win** | 1 | 1350 → 1369 | 1340 | Sneasler, Heatran | Charizard, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082378) · [file](replays/battle-gen9championsvgc2026regmd-2732082378.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082378.log) |
| 632 | 2026-12-20 22:35 | 1.2 aggressive | Stockvishy | Loss | 7 | 1364 → 1350 | 1464 | Arcanine-Hisui, Rillaboom, Staraptor, Milotic | Rillaboom, Primarina, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082489) · [file](replays/battle-gen9championsvgc2026regmd-2732082489.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082489.log) |
| 633 | 2026-12-20 22:36 | 1.2 greedy | Stockvishy | **Win** | 4 | 1326 → 1342 | 1249 | Indeedee-F, Sneasler, Gardevoir, Regidrago | Spiritomb, Mawile, Politoed, Annihilape | [file](replays/battle-gen9championsvgc2026regmd-2732082630-4d39k2wc792tcmbfg2aexdekg8is07mpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082630-4d39k2wc792tcmbfg2aexdekg8is07mpw.log) |
| 634 | 2026-12-20 22:36 | 1.2 minimax | Stockvishy | Loss | 4 | 1369 → 1352 | 1427 | Glimmora, Kingambit, Ceruledge, Staraptor | Froslass, Heatran, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082739) · [file](replays/battle-gen9championsvgc2026regmd-2732082739.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082739.log) |
| 635 | 2026-12-20 22:36 | pilots minimax | Stockvishy | Loss | 4 | 1328 → 1306 | 1289 | Dragonite, Sneasler, Rillaboom, Indeedee-F | Dondozo, Regidrago, Tatsugiri-Stretchy, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732082911) · [file](replays/battle-gen9championsvgc2026regmd-2732082911.html) · [log](logs/battle-gen9championsvgc2026regmd-2732082911.log) |
| 636 | 2026-12-20 22:37 | pilots greedy | Stockvishy | Loss | 4 | 1342 → 1328 | 1445 | Gardevoir, Incineroar, Regidrago, Sneasler | Regidrago, Gengar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732083057) · [file](replays/battle-gen9championsvgc2026regmd-2732083057.html) · [log](logs/battle-gen9championsvgc2026regmd-2732083057.log) |
| 637 | 2026-12-20 22:38 | pilots greedy | Stockvishy | **Win** | 4 | 1313 → 1338 | 1403 | Staraptor, Glimmora, Ceruledge, Kingambit | Raichu, Volcarona, Staraptor, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732083443) · [file](replays/battle-gen9championsvgc2026regmd-2732083443.html) · [log](logs/battle-gen9championsvgc2026regmd-2732083443.log) |
| 638 | 2026-12-20 22:38 | pilots minimax | Stockvishy | **Win** | 1 | 1306 → 1325 | 1294 | Salamence, Rillaboom | Charizard, Grimmsnarl | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732083618) · [file](replays/battle-gen9championsvgc2026regmd-2732083618.html) · [log](logs/battle-gen9championsvgc2026regmd-2732083618.log) |
| 639 | 2026-12-20 22:39 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1338 → 1357 | 1327 | Froslass, Heatran, Regieleki, Primarina | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732083807) · [file](replays/battle-gen9championsvgc2026regmd-2732083807.html) · [log](logs/battle-gen9championsvgc2026regmd-2732083807.log) |
| 640 | 2026-12-20 22:39 | pilots cautious | Stockvishy | Loss | 7 | 1325 → 1313 | 1468 | Farigiraf, Dragonite, Kingambit, Basculegion | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732083963) · [file](replays/battle-gen9championsvgc2026regmd-2732083963.html) · [log](logs/battle-gen9championsvgc2026regmd-2732083963.log) |
| 641 | 2026-12-20 22:40 | 1.2 erratic | Stockvishy | Loss | 5 | 1357 → 1335 | 1317 | Kingambit, Sneasler, Basculegion, Dragonite | Garchomp, Sneasler, Rillaboom, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732084241) · [file](replays/battle-gen9championsvgc2026regmd-2732084241.html) · [log](logs/battle-gen9championsvgc2026regmd-2732084241.log) |
| 642 | 2026-12-20 22:40 | 1.2 lookahead | Stockvishy | Loss | 8 | 1360 → 1337 | 1290 | Milotic, Indeedee-F, Sneasler, Rillaboom | Tyranitar, Sinistcha, Gholdengo, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732084342) · [file](replays/battle-gen9championsvgc2026regmd-2732084342.html) · [log](logs/battle-gen9championsvgc2026regmd-2732084342.log) |
| 643 | 2026-12-20 22:40 | 1.2 greedy | Stockvishy | **Win** | 8 | 1335 → 1360 | 1415 | Annihilape, Arcanine-Hisui, Rillaboom, Salamence | Incineroar, Primarina, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732084355) · [file](replays/battle-gen9championsvgc2026regmd-2732084355.html) · [log](logs/battle-gen9championsvgc2026regmd-2732084355.log) |
| 644 | 2026-12-20 22:49 | pilots cautious | Stockvishy | Loss | 8 | 1321 → 1307 | 1433 | Farigiraf, Kingambit, Basculegion, Dragonite | Froslass, Primarina, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732087394) · [file](replays/battle-gen9championsvgc2026regmd-2732087394.html) · [log](logs/battle-gen9championsvgc2026regmd-2732087394.log) |
| 645 | 2026-12-20 22:49 | 1.2 greedy | Stockvishy | Loss | 5 | 1337 → 1321 | 1406 | Kingambit, Dragonite, Basculegion, Sneasler | Raichu, Kommo-o, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732087459) · [file](replays/battle-gen9championsvgc2026regmd-2732087459.html) · [log](logs/battle-gen9championsvgc2026regmd-2732087459.log) |
| 646 | 2026-12-20 22:49 | pilots erratic | Stockvishy | Loss | 3 | 1307 → 1291 | 1375 | Dragonite, Sneasler, Rillaboom, Basculegion | Dondozo, Regidrago, Rillaboom, Tatsugiri-Stretchy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732087484) · [file](replays/battle-gen9championsvgc2026regmd-2732087484.html) · [log](logs/battle-gen9championsvgc2026regmd-2732087484.log) |
| 647 | 2026-12-20 22:50 | pilots minimax | Stockvishy | **Win** | 5 | 1370 → 1379 | 1161 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Sneasler, Archaludon, Heatran, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732087750) · [file](replays/battle-gen9championsvgc2026regmd-2732087750.html) · [log](logs/battle-gen9championsvgc2026regmd-2732087750.log) |
| 648 | 2026-12-20 22:50 | 1.2 greedy | Stockvishy | **Win** | 7 | 1291 → 1315 | 1307 | Arcanine-Hisui, Rillaboom, Annihilape, Raichu | Pelipper, Archaludon, Charizard, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732087977) · [file](replays/battle-gen9championsvgc2026regmd-2732087977.html) · [log](logs/battle-gen9championsvgc2026regmd-2732087977.log) |
| 649 | 2026-12-20 22:51 | 1.2 aggressive | Stockvishy | **Win** | 8 | 1315 → 1334 | 1300 | Raichu, Arcanine-Hisui, Gholdengo, Staraptor | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732088342) · [file](replays/battle-gen9championsvgc2026regmd-2732088342.html) · [log](logs/battle-gen9championsvgc2026regmd-2732088342.log) |
| 650 | 2026-12-20 22:52 | 1.2 erratic | Stockvishy | **Win** | 6 | 1355 → 1370 | 1253 | Excadrill, Rillaboom, Tyranitar, Sneasler | Swampert, Pelipper, Venusaur, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732088565) · [file](replays/battle-gen9championsvgc2026regmd-2732088565.html) · [log](logs/battle-gen9championsvgc2026regmd-2732088565.log) |
| 651 | 2026-12-20 22:53 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1334 → 1355 | 1349 | Basculegion, Sneasler, Indeedee-F, Dragonite | Regieleki, Garchomp, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732088804) · [file](replays/battle-gen9championsvgc2026regmd-2732088804.html) · [log](logs/battle-gen9championsvgc2026regmd-2732088804.log) |
| 652 | 2026-12-20 22:53 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1379 → 1395 | 1308 | Ninetales-Alola, Raichu, Glimmora | Flamigo, Incineroar, Gengar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732088939) · [file](replays/battle-gen9championsvgc2026regmd-2732088939.html) · [log](logs/battle-gen9championsvgc2026regmd-2732088939.log) |
| 653 | 2026-12-20 22:54 | 1.2 erratic | Stockvishy | Loss | 7 | 1418 → 1395 | 1362 | Annihilape, Raichu, Arcanine-Hisui, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732089188) · [file](replays/battle-gen9championsvgc2026regmd-2732089188.html) · [log](logs/battle-gen9championsvgc2026regmd-2732089188.log) |
| 654 | 2026-12-20 22:55 | pilots greedy | Stockvishy | **Win** | 9 | 1395 → 1418 | 1448 | Salamence, Rillaboom, Sneasler, Heatran | Gengar, Raichu, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732089624) · [file](replays/battle-gen9championsvgc2026regmd-2732089624.html) · [log](logs/battle-gen9championsvgc2026regmd-2732089624.log) |
| 655 | 2026-12-20 22:55 | 1.2 lookahead | Stockvishy | **Win** | 7 | 1395 → 1420 | 1493 | Raichu, Gholdengo, Arcanine-Hisui, Rillaboom | Floette-Eternal, Basculegion, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732089715) · [file](replays/battle-gen9championsvgc2026regmd-2732089715.html) · [log](logs/battle-gen9championsvgc2026regmd-2732089715.log) |
| 656 | 2026-12-20 22:55 | pilots minimax | Stockvishy | Loss | 9 | 1416 → 1391 | 1287 | Salamence, Rillaboom, Raichu, Arcanine-Hisui | Pelipper, Archaludon, Venusaur, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732089810) · [file](replays/battle-gen9championsvgc2026regmd-2732089810.html) · [log](logs/battle-gen9championsvgc2026regmd-2732089810.log) |
| 657 | 2026-12-20 22:56 | pilots lookahead | Stockvishy | **Win** | 6 | 1420 → 1436 | 1344 | Gardevoir, Incineroar, Regidrago, Sneasler | Garchomp, Froslass, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090003) · [file](replays/battle-gen9championsvgc2026regmd-2732090003.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090003.log) |
| 658 | 2026-12-20 22:56 | pilots aggressive | Stockvishy | Loss | 5 | 1436 → 1416 | 1428 | Indeedee-F, Gardevoir, Incineroar, Regidrago | Froslass, Kingambit, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090132) · [file](replays/battle-gen9championsvgc2026regmd-2732090132.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090132.log) |
| 659 | 2026-12-20 22:56 | 1.2 cautious | Stockvishy | Loss | 6 | 1384 → 1362 | 1352 | Raichu, Ceruledge, Staraptor, Glimmora | Raichu, Kingambit, Primarina, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732090202-dcp6dnkb0uiaf3kimwu39g92rssqnkxpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090202-dcp6dnkb0uiaf3kimwu39g92rssqnkxpw.log) |
| 660 | 2026-12-20 22:56 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1373 → 1398 | 1468 | Incineroar, Basculegion, Floette-Eternal, Sneasler | Rillaboom, Sneasler, Heatran, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090239) · [file](replays/battle-gen9championsvgc2026regmd-2732090239.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090239.log) |
| 661 | 2026-12-20 22:57 | pilots lookahead | Stockvishy | Loss | 8 | 1391 → 1373 | 1420 | Rillaboom, Froslass, Garchomp, Heatran | Gengar, Kommo-o, Incineroar, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090415) · [file](replays/battle-gen9championsvgc2026regmd-2732090415.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090415.log) |
| 662 | 2026-12-20 22:57 | pilots erratic | Stockvishy | Loss | 10 | 1398 → 1384 | 1497 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090500) · [file](replays/battle-gen9championsvgc2026regmd-2732090500.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090500.log) |
| 663 | 2026-12-20 22:58 | pilots greedy | Stockvishy | Loss | 9 | 1326 → 1306 | 1362 | Salamence, Rillaboom, Sneasler, Excadrill | Staraptor, Gholdengo, Milotic, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090671) · [file](replays/battle-gen9championsvgc2026regmd-2732090671.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090671.log) |
| 664 | 2026-12-20 22:58 | pilots aggressive | Stockvishy | Loss | 4 | 1362 → 1339 | 1314 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090767) · [file](replays/battle-gen9championsvgc2026regmd-2732090767.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090767.log) |
| 665 | 2026-12-20 22:58 | pilots erratic | Stockvishy | **Win** | 6 | 1322 → 1339 | 1275 | Rillaboom, Incineroar, Basculegion, Floette-Eternal | Incineroar, Farigiraf, Conkeldurr, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732090936-x3wyxtth9ho9y51o7mcs9dd34cqy693pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090936-x3wyxtth9ho9y51o7mcs9dd34cqy693pw.log) |
| 666 | 2026-12-20 22:59 | pilots erratic | Stockvishy | Loss | 6 | 1339 → 1320 | 1351 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Froslass, Heatran, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732090981) · [file](replays/battle-gen9championsvgc2026regmd-2732090981.html) · [log](logs/battle-gen9championsvgc2026regmd-2732090981.log) |
| 667 | 2026-12-20 22:59 | pilots greedy | Stockvishy | Loss | 7 | 1320 → 1296 | 1248 | Incineroar, Sneasler, Regidrago, Gardevoir | Farigiraf, Incineroar, Sylveon, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091083) · [file](replays/battle-gen9championsvgc2026regmd-2732091083.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091083.log) |
| 668 | 2026-12-20 22:59 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1296 → 1326 | 1362 | Milotic, Sneasler, Basculegion, Dragonite | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091162) · [file](replays/battle-gen9championsvgc2026regmd-2732091162.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091162.log) |
| 669 | 2026-12-20 23:00 | 1.2 lookahead | Stockvishy | **Win** | 4 | 1306 → 1322 | 1228 | Tyranitar, Excadrill, Gholdengo, Sneasler | Staraptor, Gholdengo, Rillaboom, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091540) · [file](replays/battle-gen9championsvgc2026regmd-2732091540.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091540.log) |
| 670 | 2026-12-20 23:00 | 1.2 lookahead | Stockvishy | **Win** | 12 | 1375 → 1392 | 1353 | Raichu, Sneasler, Heatran, Rillaboom | Tyranitar, Gholdengo, Sinistcha, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091592) · [file](replays/battle-gen9championsvgc2026regmd-2732091592.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091592.log) |
| 671 | 2026-12-20 23:01 | 1.2 cautious | Stockvishy | **Win** | 5 | 1358 → 1375 | 1300 | Tyranitar, Sneasler, Rillaboom | Garchomp, Greninja, Whimsicott, Ceruledge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091770) · [file](replays/battle-gen9championsvgc2026regmd-2732091770.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091770.log) |
| 672 | 2026-12-20 23:01 | pilots aggressive | Stockvishy | Loss | 5 | 1339 → 1317 | 1301 | Dragonite, Sneasler, Kingambit, Basculegion | Farigiraf, Camerupt, Sylveon, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091794) · [file](replays/battle-gen9championsvgc2026regmd-2732091794.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091794.log) |
| 673 | 2026-12-20 23:01 | 1.2 erratic | Stockvishy | **Win** | 6 | 1317 → 1335 | 1275 | Froslass, Garchomp, Regieleki, Heatran | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732091850) · [file](replays/battle-gen9championsvgc2026regmd-2732091850.html) · [log](logs/battle-gen9championsvgc2026regmd-2732091850.log) |
| 674 | 2026-12-20 23:03 | 1.2 erratic | Stockvishy | **Win** | 5 | 1335 → 1358 | 1389 | Incineroar, Sneasler, Garchomp, Basculegion | Garchomp, Rillaboom, Sneasler, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732092370) · [file](replays/battle-gen9championsvgc2026regmd-2732092370.html) · [log](logs/battle-gen9championsvgc2026regmd-2732092370.log) |
| 675 | 2026-12-20 23:03 | 1.2 greedy | Stockvishy | **Win** | 5 | 1407 → 1427 | 1400 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Glimmora, Floette-Eternal, Dondozo, Tatsugiri | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732092541) · [file](replays/battle-gen9championsvgc2026regmd-2732092541.html) · [log](logs/battle-gen9championsvgc2026regmd-2732092541.log) |
| 676 | 2026-12-20 23:04 | 1.2 erratic | Stockvishy | **Win** | 4 | 1392 → 1407 | 1311 | Basculegion, Sneasler, Dragonite | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732092741) · [file](replays/battle-gen9championsvgc2026regmd-2732092741.html) · [log](logs/battle-gen9championsvgc2026regmd-2732092741.log) |
| 677 | 2026-12-20 23:04 | pilots cautious | Stockvishy | Loss | 6 | 1427 → 1400 | 1299 | Froslass, Rillaboom, Garchomp, Primarina | Staraptor, Gholdengo, Milotic, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732092820) · [file](replays/battle-gen9championsvgc2026regmd-2732092820.html) · [log](logs/battle-gen9championsvgc2026regmd-2732092820.log) |
| 678 | 2026-12-20 23:05 | 1.2 greedy | Stockvishy | Loss | 6 | 1400 → 1385 | 1495 | Froslass, Regieleki, Garchomp, Rillaboom | Kingambit, Sneasler, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732093230) · [file](replays/battle-gen9championsvgc2026regmd-2732093230.html) · [log](logs/battle-gen9championsvgc2026regmd-2732093230.log) |
| 679 | 2026-12-20 23:05 | pilots lookahead | Stockvishy | Loss | 7 | 1385 → 1369 | 1456 | Salamence, Rillaboom, Sneasler, Heatran | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732093320) · [file](replays/battle-gen9championsvgc2026regmd-2732093320.html) · [log](logs/battle-gen9championsvgc2026regmd-2732093320.log) |
| 680 | 2026-12-20 23:06 | 1.2 greedy | Stockvishy | Loss | 6 | 1369 → 1350 | 1378 | Indeedee-F, Regidrago, Gardevoir, Sneasler | Salamence, Kingambit, Sylveon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732093448) · [file](replays/battle-gen9championsvgc2026regmd-2732093448.html) · [log](logs/battle-gen9championsvgc2026regmd-2732093448.log) |
| 681 | 2026-12-20 23:06 | pilots cautious | Stockvishy | Loss | 12 | 1374 → 1353 | 1354 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Staraptor, Gholdengo, Milotic, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732093541) · [file](replays/battle-gen9championsvgc2026regmd-2732093541.html) · [log](logs/battle-gen9championsvgc2026regmd-2732093541.log) |
| 682 | 2026-12-20 23:06 | 1.2 erratic | Stockvishy | **Win** | 12 | 1323 → 1346 | 1368 | Raichu, Arcanine-Hisui, Staraptor, Milotic | Dondozo, Rillaboom, Heatran, Tatsugiri-Stretchy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732093564) · [file](replays/battle-gen9championsvgc2026regmd-2732093564.html) · [log](logs/battle-gen9championsvgc2026regmd-2732093564.log) |
| 683 | 2026-12-20 23:08 | 1.2 minimax | Stockvishy | **Win** | 6 | 1350 → 1374 | 1420 | Farigiraf, Kingambit, Sneasler, Basculegion | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732094360) · [file](replays/battle-gen9championsvgc2026regmd-2732094360.html) · [log](logs/battle-gen9championsvgc2026regmd-2732094360.log) |
| 684 | 2026-12-20 23:09 | 1.2 erratic | Stockvishy | Loss | 6 | 1353 → 1338 | 1434 | Gardevoir, Indeedee-F, Regidrago, Sneasler | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732094543) · [file](replays/battle-gen9championsvgc2026regmd-2732094543.html) · [log](logs/battle-gen9championsvgc2026regmd-2732094543.log) |
| 685 | 2026-12-20 23:09 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1328 → 1345 | 1279 | Tyranitar, Gholdengo, Rillaboom, Excadrill | Incineroar, Farigiraf, Conkeldurr, Dragalge | [file](replays/battle-gen9championsvgc2026regmd-2732094551-lapisp5bnpkvjfcqy74ffngmoicb8bcpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732094551-lapisp5bnpkvjfcqy74ffngmoicb8bcpw.log) |
| 686 | 2026-12-20 23:09 | pilots cautious | Stockvishy | Loss | 5 | 1338 → 1323 | 1430 | Incineroar, Rillaboom, Sneasler, Garchomp | Froslass, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732094774) · [file](replays/battle-gen9championsvgc2026regmd-2732094774.html) · [log](logs/battle-gen9championsvgc2026regmd-2732094774.log) |
| 687 | 2026-12-20 23:10 | pilots minimax | Stockvishy | Loss | 4 | 1346 → 1328 | 1376 | Froslass, Rillaboom, Garchomp, Heatran | Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732095173) · [file](replays/battle-gen9championsvgc2026regmd-2732095173.html) · [log](logs/battle-gen9championsvgc2026regmd-2732095173.log) |
| 688 | 2026-12-20 23:11 | pilots minimax | Stockvishy | Loss | 11 | 1320 → 1296 | 1254 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Whimsicott, Staraptor, Heatran, Indeedee | [file](replays/battle-gen9championsvgc2026regmd-2732095288-01a2x58illasj0gd4yu9ls6g14o46c4pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732095288-01a2x58illasj0gd4yu9ls6g14o46c4pw.log) |
| 689 | 2026-12-20 23:11 | pilots greedy | Stockvishy | Loss | 5 | 1345 → 1320 | 1256 | Rillaboom, Froslass, Heatran, Garchomp | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732095349) · [file](replays/battle-gen9championsvgc2026regmd-2732095349.html) · [log](logs/battle-gen9championsvgc2026regmd-2732095349.log) |
| 690 | 2026-12-20 23:11 | pilots lookahead | Stockvishy | **Win** | 10 | 1296 → 1327 | 1379 | Salamence, Rillaboom, Excadrill, Gholdengo | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732095401) · [file](replays/battle-gen9championsvgc2026regmd-2732095401.html) · [log](logs/battle-gen9championsvgc2026regmd-2732095401.log) |
| 691 | 2026-12-20 23:13 | pilots erratic | Stockvishy | **Win** | 8 | 1349 → 1364 | 1259 | Salamence, Rillaboom, Sneasler, Gholdengo | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732096032) · [file](replays/battle-gen9championsvgc2026regmd-2732096032.html) · [log](logs/battle-gen9championsvgc2026regmd-2732096032.log) |
| 692 | 2026-12-20 23:13 | 1.2 greedy | Stockvishy | **Win** | 6 | 1327 → 1349 | 1359 | Raichu, Arcanine-Hisui, Gholdengo, Rillaboom | Froslass, Rillaboom, Garchomp, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732096106) · [file](replays/battle-gen9championsvgc2026regmd-2732096106.html) · [log](logs/battle-gen9championsvgc2026regmd-2732096106.log) |
| 693 | 2026-12-20 23:13 | 1.2 minimax | Stockvishy | Loss | 9 | 1344 → 1321 | 1295 | Sneasler, Salamence, Primarina, Rillaboom | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732096119) · [file](replays/battle-gen9championsvgc2026regmd-2732096119.html) · [log](logs/battle-gen9championsvgc2026regmd-2732096119.log) |
| 694 | 2026-12-20 23:13 | pilots cautious | Stockvishy | Loss | 4 | 1364 → 1344 | 1371 | Salamence, Rillaboom, Gholdengo, Sneasler | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732096260) · [file](replays/battle-gen9championsvgc2026regmd-2732096260.html) · [log](logs/battle-gen9championsvgc2026regmd-2732096260.log) |
| 695 | 2026-12-20 23:20 | 1.2 erratic | Stockvishy | Loss | 8 | 1321 → 1306 | 1403 | Gardevoir, Indeedee-F, Sneasler, Regidrago | Gengar, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732098653) · [file](replays/battle-gen9championsvgc2026regmd-2732098653.html) · [log](logs/battle-gen9championsvgc2026regmd-2732098653.log) |
| 696 | 2026-12-20 23:21 | 1.2 greedy | Stockvishy | **Win** | 5 | 1306 → 1336 | 1486 | Sneasler, Salamence, Rillaboom, Heatran | Salamence, Sneasler, Heatran, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732098817) · [file](replays/battle-gen9championsvgc2026regmd-2732098817.html) · [log](logs/battle-gen9championsvgc2026regmd-2732098817.log) |
| 697 | 2026-12-20 23:21 | pilots aggressive | Stockvishy | Loss | 5 | 1336 → 1310 | 1231 | Froslass, Rillaboom, Heatran, Garchomp | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732098826) · [file](replays/battle-gen9championsvgc2026regmd-2732098826.html) · [log](logs/battle-gen9championsvgc2026regmd-2732098826.log) |
| 698 | 2026-12-20 23:22 | pilots aggressive | Stockvishy | Loss | 5 | 1296 → 1281 | 1440 | Staraptor, Glimmora, Ceruledge, Kingambit | Primarina, Sneasler, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099282) · [file](replays/battle-gen9championsvgc2026regmd-2732099282.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099282.log) |
| 699 | 2026-12-20 23:22 | 1.2 erratic | Stockvishy | **Win** | 6 | 1305 → 1324 | 1286 | Rillaboom, Sneasler, Floette-Eternal, Basculegion | Whimsicott, Staraptor, Sneasler, Indeedee | [file](replays/battle-gen9championsvgc2026regmd-2732099293-b66d13ghlk3b5ftx0o3dv7got033ldgpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099293-b66d13ghlk3b5ftx0o3dv7got033ldgpw.log) |
| 700 | 2026-12-20 23:22 | pilots lookahead | Stockvishy | Loss | 10 | 1310 → 1296 | 1411 | Salamence, Rillaboom, Sneasler, Heatran | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099306) · [file](replays/battle-gen9championsvgc2026regmd-2732099306.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099306.log) |
| 701 | 2026-12-20 23:23 | 1.2 minimax | Stockvishy | **Win** | 9 | 1281 → 1305 | 1270 | Milotic, Dragonite, Rillaboom, Basculegion | Sneasler, Rillaboom, Basculegion, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099509) · [file](replays/battle-gen9championsvgc2026regmd-2732099509.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099509.log) |
| 702 | 2026-12-20 23:23 | pilots cautious | Stockvishy | Loss | 7 | 1324 → 1307 | 1385 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099748) · [file](replays/battle-gen9championsvgc2026regmd-2732099748.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099748.log) |
| 703 | 2026-12-20 23:24 | pilots greedy | Stockvishy | Loss | 8 | 1307 → 1292 | 1388 | Farigiraf, Dragonite, Basculegion, Kingambit | Salamence, Volcarona, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099947) · [file](replays/battle-gen9championsvgc2026regmd-2732099947.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099947.log) |
| 704 | 2026-12-20 23:24 | 1.2 erratic | Stockvishy | Loss | 6 | 1292 → 1275 | 1406 | Farigiraf, Sneasler, Kingambit, Basculegion | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732099967) · [file](replays/battle-gen9championsvgc2026regmd-2732099967.html) · [log](logs/battle-gen9championsvgc2026regmd-2732099967.log) |
| 705 | 2026-12-20 23:24 | 1.2 lookahead | Stockvishy | **Win** | 7 | 1349 → 1365 | 1276 | Sneasler, Gengar, Incineroar, Regidrago | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100100) · [file](replays/battle-gen9championsvgc2026regmd-2732100100.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100100.log) |
| 706 | 2026-12-20 23:24 | pilots minimax | Stockvishy | Loss | 9 | 1328 → 1306 | 1285 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100182) · [file](replays/battle-gen9championsvgc2026regmd-2732100182.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100182.log) |
| 707 | 2026-12-20 23:25 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1275 → 1294 | 1189 | Basculegion, Sneasler, Dragonite, Milotic | Regieleki, Garchomp, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100232) · [file](replays/battle-gen9championsvgc2026regmd-2732100232.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100232.log) |
| 708 | 2026-12-20 23:25 | pilots lookahead | Stockvishy | **Win** | 7 | 1294 → 1328 | 1422 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Gengar, Raichu, Rillaboom, Kommo-o | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100339) · [file](replays/battle-gen9championsvgc2026regmd-2732100339.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100339.log) |
| 709 | 2026-12-20 23:25 | pilots minimax | Stockvishy | **Win** | 9 | 1306 → 1332 | 1416 | Rillaboom, Froslass, Heatran, Garchomp | Froslass, Sneasler, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100447) · [file](replays/battle-gen9championsvgc2026regmd-2732100447.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100447.log) |
| 710 | 2026-12-20 23:25 | pilots cautious | Stockvishy | Loss | 9 | 1351 → 1326 | 1266 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100545) · [file](replays/battle-gen9championsvgc2026regmd-2732100545.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100545.log) |
| 711 | 2026-12-20 23:26 | 1.2 lookahead | Stockvishy | **Win** | 6 | 1332 → 1349 | 1275 | Kingambit, Sneasler, Dragonite, Basculegion | Gholdengo, Milotic, Salamence, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100587) · [file](replays/battle-gen9championsvgc2026regmd-2732100587.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100587.log) |
| 712 | 2026-12-20 23:26 | 1.2 cautious | Stockvishy | **Win** | 7 | 1365 → 1389 | 1428 | Raichu, Rillaboom, Arcanine-Hisui, Gholdengo | Meowscarada, Staraptor, Heatran, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100848) · [file](replays/battle-gen9championsvgc2026regmd-2732100848.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100848.log) |
| 713 | 2026-12-20 23:27 | pilots minimax | Stockvishy | Loss | 4 | 1389 → 1364 | 1305 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Whimsicott, Charizard, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100952) · [file](replays/battle-gen9championsvgc2026regmd-2732100952.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100952.log) |
| 714 | 2026-12-20 23:27 | 1.2 aggressive | Stockvishy | Loss | 8 | 1364 → 1351 | 1474 | Kingambit, Sneasler, Basculegion, Dragonite | Blaziken, Farigiraf, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732100988) · [file](replays/battle-gen9championsvgc2026regmd-2732100988.html) · [log](logs/battle-gen9championsvgc2026regmd-2732100988.log) |
| 715 | 2026-12-20 23:27 | 1.2 lookahead | Stockvishy | **Win** | 6 | 1326 → 1343 | 1281 | Sneasler, Heatran, Raichu, Primarina | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101082) · [file](replays/battle-gen9championsvgc2026regmd-2732101082.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101082.log) |
| 716 | 2026-12-20 23:27 | 1.2 aggressive | Stockvishy | **Win** | 7 | 1343 → 1367 | 1388 | Gholdengo, Rillaboom, Arcanine-Hisui, Raichu | Sneasler, Archaludon, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101199) · [file](replays/battle-gen9championsvgc2026regmd-2732101199.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101199.log) |
| 717 | 2026-12-20 23:28 | pilots aggressive | Stockvishy | **Win** | 5 | 1367 → 1384 | 1313 | Salamence, Rillaboom, Heatran | Metagross, Whimsicott, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101309) · [file](replays/battle-gen9championsvgc2026regmd-2732101309.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101309.log) |
| 718 | 2026-12-20 23:28 | 1.2 greedy | Stockvishy | **Win** | 4 | 1384 → 1399 | 1296 | Sneasler, Rillaboom, Tyranitar | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101371) · [file](replays/battle-gen9championsvgc2026regmd-2732101371.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101371.log) |
| 719 | 2026-12-20 23:28 | pilots lookahead | Stockvishy | **Win** | 9 | 1437 → 1446 | 1232 | Salamence, Rillaboom, Gholdengo, Excadrill | Whimsicott, Staraptor, Heatran, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732101466-exe5ky717ncjcy1prhh5058crqh8w6ypw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101466-exe5ky717ncjcy1prhh5058crqh8w6ypw.log) |
| 720 | 2026-12-20 23:29 | 1.2 lookahead | Stockvishy | **Win** | 4 | 1399 → 1418 | 1381 | Regieleki, Garchomp, Froslass | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101580) · [file](replays/battle-gen9championsvgc2026regmd-2732101580.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101580.log) |
| 721 | 2026-12-20 23:29 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1446 → 1465 | 1422 | Indeedee-F, Regidrago, Incineroar, Gardevoir | Volcarona, Ninetales-Alola, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101811) · [file](replays/battle-gen9championsvgc2026regmd-2732101811.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101811.log) |
| 722 | 2026-12-20 23:30 | 1.2 cautious | Stockvishy | **Win** | 8 | 1418 → 1437 | 1394 | Dragonite, Sneasler, Milotic, Basculegion | Meowscarada, Staraptor, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732101940) · [file](replays/battle-gen9championsvgc2026regmd-2732101940.html) · [log](logs/battle-gen9championsvgc2026regmd-2732101940.log) |
| 723 | 2026-12-20 23:30 | 1.2 minimax | Stockvishy | Loss | 14 | 1485 → 1466 | 1584 | Raichu, Arcanine-Hisui, Annihilape, Rillaboom | Pelipper, Grimmsnarl, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102085) · [file](replays/battle-gen9championsvgc2026regmd-2732102085.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102085.log) |
| 724 | 2026-12-20 23:30 | 1.2 greedy | Stockvishy | **Win** | 7 | 1465 → 1485 | 1483 | Arcanine-Hisui, Milotic, Rillaboom, Staraptor | Raichu, Volcarona, Basculegion, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102209) · [file](replays/battle-gen9championsvgc2026regmd-2732102209.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102209.log) |
| 725 | 2026-12-20 23:31 | pilots minimax | Stockvishy | Loss | 7 | 1485 → 1461 | 1415 | Salamence, Rillaboom, Heatran, Sneasler | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102345) · [file](replays/battle-gen9championsvgc2026regmd-2732102345.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102345.log) |
| 726 | 2026-12-20 23:31 | pilots aggressive | Stockvishy | **Win** | 5 | 1461 → 1477 | 1394 | Rillaboom, Froslass, Garchomp, Heatran | Gengar, Incineroar, Raichu, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102384) · [file](replays/battle-gen9championsvgc2026regmd-2732102384.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102384.log) |
| 727 | 2026-12-20 23:31 | pilots aggressive | Stockvishy | Loss | 5 | 1477 → 1451 | 1362 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Meowscarada, Staraptor, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102457) · [file](replays/battle-gen9championsvgc2026regmd-2732102457.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102457.log) |
| 728 | 2026-12-20 23:31 | 1.2 cautious | Stockvishy | **Win** | 5 | 1491 → 1513 | 1536 | Indeedee-F, Regidrago, Sneasler, Gengar | Tyranitar, Milotic, Excadrill, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102507) · [file](replays/battle-gen9championsvgc2026regmd-2732102507.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102507.log) |
| 729 | 2026-12-20 23:31 | 1.2 greedy | Stockvishy | **Win** | 7 | 1451 → 1469 | 1421 | Basculegion, Garchomp, Sneasler, Incineroar | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102613) · [file](replays/battle-gen9championsvgc2026regmd-2732102613.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102613.log) |
| 730 | 2026-12-20 23:32 | 1.2 cautious | Stockvishy | **Win** | 12 | 1469 → 1491 | 1463 | Farigiraf, Dragonite, Kingambit, Basculegion | Raichu, Incineroar, Regidrago, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732102846) · [file](replays/battle-gen9championsvgc2026regmd-2732102846.html) · [log](logs/battle-gen9championsvgc2026regmd-2732102846.log) |
| 731 | 2026-12-20 23:33 | 1.2 aggressive | Stockvishy | Loss | 5 | 1513 → 1485 | 1375 | Annihilape, Raichu, Arcanine-Hisui, Rillaboom | Meowscarada, Staraptor, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103179) · [file](replays/battle-gen9championsvgc2026regmd-2732103179.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103179.log) |
| 732 | 2026-12-20 23:33 | pilots minimax | Stockvishy | **Win** | 6 | 1488 → 1509 | 1523 | Farigiraf, Kingambit, Dragonite, Basculegion | Excadrill, Staraptor, Milotic, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103233) · [file](replays/battle-gen9championsvgc2026regmd-2732103233.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103233.log) |
| 733 | 2026-12-20 23:34 | pilots greedy | Stockvishy | **Win** | 5 | 1466 → 1488 | 1500 | Salamence, Rillaboom, Kingambit | Basculegion, Froslass, Sneasler, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103507) · [file](replays/battle-gen9championsvgc2026regmd-2732103507.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103507.log) |
| 734 | 2026-12-20 23:34 | 1.2 minimax | Stockvishy | Loss | 10 | 1467 → 1446 | 1458 | Basculegion, Dragonite, Sneasler, Kingambit | Froslass, Primarina, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103550) · [file](replays/battle-gen9championsvgc2026regmd-2732103550.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103550.log) |
| 735 | 2026-12-20 23:34 | pilots cautious | Stockvishy | Loss | 8 | 1509 → 1486 | 1459 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Archaludon, Pelipper, Sinistcha, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103608) · [file](replays/battle-gen9championsvgc2026regmd-2732103608.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103608.log) |
| 736 | 2026-12-20 23:35 | 1.2 erratic | Stockvishy | Loss | 4 | 1486 → 1467 | 1496 | Arcanine-Hisui, Rillaboom, Kingambit, Raichu | Arcanine-Hisui, Gholdengo, Staraptor, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103856) · [file](replays/battle-gen9championsvgc2026regmd-2732103856.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103856.log) |
| 737 | 2026-12-20 23:35 | pilots erratic | Stockvishy | Loss | 6 | 1426 → 1415 | 1598 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Primarina, Indeedee-F, Armarouge, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732103979) · [file](replays/battle-gen9championsvgc2026regmd-2732103979.html) · [log](logs/battle-gen9championsvgc2026regmd-2732103979.log) |
| 738 | 2026-12-20 23:36 | 1.2 greedy | Stockvishy | Loss | 4 | 1446 → 1431 | 1541 | Raichu, Arcanine-Hisui, Kingambit, Salamence | Whimsicott, Glimmora, Kingambit, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104060) · [file](replays/battle-gen9championsvgc2026regmd-2732104060.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104060.log) |
| 739 | 2026-12-20 23:36 | pilots lookahead | Stockvishy | Loss | 6 | 1431 → 1408 | 1387 | Dragonite, Rillaboom, Basculegion, Sneasler | Meowscarada, Staraptor, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104258) · [file](replays/battle-gen9championsvgc2026regmd-2732104258.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104258.log) |
| 740 | 2026-12-20 23:36 | 1.2 greedy | Stockvishy | **Win** | 6 | 1408 → 1426 | 1371 | Raichu, Sneasler, Heatran, Rillaboom | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104273) · [file](replays/battle-gen9championsvgc2026regmd-2732104273.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104273.log) |
| 741 | 2026-12-20 23:36 | pilots erratic | Stockvishy | **Win** | 5 | 1389 → 1409 | 1397 | Salamence, Rillaboom, Gholdengo, Tyranitar | Scizor, Raichu, Dragapult, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732104355-jbidmikfaqpgfes53diuf4mfhom46ydpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104355-jbidmikfaqpgfes53diuf4mfhom46ydpw.log) |
| 742 | 2026-12-20 23:37 | 1.2 erratic | Stockvishy | **Win** | 5 | 1369 → 1389 | 1365 | Basculegion, Sneasler, Dragonite | Froslass, Rillaboom, Sneasler, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104447) · [file](replays/battle-gen9championsvgc2026regmd-2732104447.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104447.log) |
| 743 | 2026-12-20 23:37 | pilots aggressive | Stockvishy | Loss | 5 | 1415 → 1391 | 1336 | Salamence, Rillaboom, Sneasler, Gholdengo | Pelipper, Basculegion-F, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104504) · [file](replays/battle-gen9championsvgc2026regmd-2732104504.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104504.log) |
| 744 | 2026-12-20 23:37 | 1.2 aggressive | Stockvishy | Loss | 6 | 1391 → 1369 | 1350 | Garchomp, Heatran, Rillaboom, Froslass | Gengar, Primarina, Incineroar, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104627) · [file](replays/battle-gen9championsvgc2026regmd-2732104627.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104627.log) |
| 745 | 2026-12-20 23:38 | 1.2 cautious | Stockvishy | **Win** | 11 | 1433 → 1460 | 1496 | Regieleki, Rillaboom, Heatran, Froslass | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104839) · [file](replays/battle-gen9championsvgc2026regmd-2732104839.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104839.log) |
| 746 | 2026-12-20 23:38 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1409 → 1430 | 1423 | Floette-Eternal, Basculegion, Rillaboom, Garchomp | Basculegion, Regidrago, Whimsicott, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732104854) · [file](replays/battle-gen9championsvgc2026regmd-2732104854.html) · [log](logs/battle-gen9championsvgc2026regmd-2732104854.log) |
| 747 | 2026-12-20 23:38 | 1.2 minimax | Stockvishy | **Win** | 7 | 1430 → 1447 | 1369 | Glimmora, Raichu, Ceruledge | Heatran, Sneasler, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105072) · [file](replays/battle-gen9championsvgc2026regmd-2732105072.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105072.log) |
| 748 | 2026-12-20 23:38 | 1.2 lookahead | Stockvishy | Loss | 7 | 1447 → 1421 | 1338 | Rillaboom, Sneasler, Incineroar, Floette-Eternal | Pelipper, Golisopod, Basculegion-F, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105084) · [file](replays/battle-gen9championsvgc2026regmd-2732105084.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105084.log) |
| 749 | 2026-12-20 23:39 | 1.2 erratic | Stockvishy | **Win** | 6 | 1397 → 1414 | 1346 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105326) · [file](replays/battle-gen9championsvgc2026regmd-2732105326.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105326.log) |
| 750 | 2026-12-20 23:39 | pilots erratic | Stockvishy | Loss | 7 | 1421 → 1397 | 1350 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Raichu, Primarina, Rillaboom, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105359) · [file](replays/battle-gen9championsvgc2026regmd-2732105359.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105359.log) |
| 751 | 2026-12-20 23:40 | 1.2 cautious | Stockvishy | **Win** | 5 | 1460 → 1474 | 1351 | Dragonite, Sneasler, Indeedee-F | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105510) · [file](replays/battle-gen9championsvgc2026regmd-2732105510.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105510.log) |
| 752 | 2026-12-20 23:40 | pilots aggressive | Stockvishy | **Win** | 7 | 1414 → 1433 | 1405 | Farigiraf, Dragonite, Kingambit, Basculegion | Salamence, Volcarona, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105704) · [file](replays/battle-gen9championsvgc2026regmd-2732105704.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105704.log) |
| 753 | 2026-12-20 23:41 | pilots greedy | Stockvishy | Loss | 7 | 1364 → 1353 | 1531 | Salamence, Rillaboom, Sneasler, Heatran | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105895) · [file](replays/battle-gen9championsvgc2026regmd-2732105895.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105895.log) |
| 754 | 2026-12-20 23:41 | pilots cautious | Stockvishy | Loss | 5 | 1474 → 1459 | 1560 | Farigiraf, Dragonite, Kingambit, Basculegion | Incineroar, Basculegion, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105913) · [file](replays/battle-gen9championsvgc2026regmd-2732105913.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105913.log) |
| 755 | 2026-12-20 23:41 | pilots minimax | Stockvishy | Loss | 8 | 1459 → 1433 | 1364 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Froslass, Regieleki, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105923) · [file](replays/battle-gen9championsvgc2026regmd-2732105923.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105923.log) |
| 756 | 2026-12-20 23:41 | pilots greedy | Stockvishy | Loss | 4 | 1409 → 1386 | 1355 | Salamence, Rillaboom, Sneasler, Gholdengo | Froslass, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732105992) · [file](replays/battle-gen9championsvgc2026regmd-2732105992.html) · [log](logs/battle-gen9championsvgc2026regmd-2732105992.log) |
| 757 | 2026-12-20 23:41 | pilots aggressive | Stockvishy | Loss | 7 | 1433 → 1409 | 1360 | Indeedee-F, Farigiraf, Dragonite, Kingambit | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732106110) · [file](replays/battle-gen9championsvgc2026regmd-2732106110.html) · [log](logs/battle-gen9championsvgc2026regmd-2732106110.log) |
| 758 | 2026-12-20 23:41 | pilots aggressive | Stockvishy | Loss | 4 | 1386 → 1364 | 1353 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Whimsicott, Charizard, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732106178) · [file](replays/battle-gen9championsvgc2026regmd-2732106178.html) · [log](logs/battle-gen9championsvgc2026regmd-2732106178.log) |
| 759 | 2026-12-20 23:50 | 1.2 greedy | Stockvishy | **Win** | 6 | 1375 → 1388 | 1249 | Basculegion, Sneasler, Kingambit | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109121) · [file](replays/battle-gen9championsvgc2026regmd-2732109121.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109121.log) |
| 760 | 2026-12-20 23:50 | pilots erratic | Stockvishy | **Win** | 6 | 1353 → 1375 | 1395 | Salamence, Rillaboom, Gholdengo, Sneasler | Staraptor, Gholdengo, Rillaboom, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109131) · [file](replays/battle-gen9championsvgc2026regmd-2732109131.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109131.log) |
| 761 | 2026-12-20 23:50 | 1.2 erratic | Stockvishy | **Win** | 8 | 1409 → 1419 | 1213 | Tyranitar, Gholdengo, Rillaboom, Excadrill | Rillaboom, Floette-Eternal, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109253) · [file](replays/battle-gen9championsvgc2026regmd-2732109253.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109253.log) |
| 762 | 2026-12-20 23:50 | 1.2 erratic | Stockvishy | Loss | 6 | 1419 → 1398 | 1402 | Kingambit, Sneasler, Basculegion, Dragonite | Froslass, Terrakion, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109261) · [file](replays/battle-gen9championsvgc2026regmd-2732109261.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109261.log) |
| 763 | 2026-12-20 23:50 | pilots greedy | Stockvishy | **Win** | 7 | 1388 → 1409 | 1402 | Salamence, Rillaboom, Sneasler, Primarina | Meowscarada, Indeedee-F, Heatran, Runerigus | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109428) · [file](replays/battle-gen9championsvgc2026regmd-2732109428.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109428.log) |
| 764 | 2026-12-20 23:51 | pilots greedy | Stockvishy | Loss | 6 | 1398 → 1376 | 1357 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Raichu, Regidrago, Whimsicott, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109516) · [file](replays/battle-gen9championsvgc2026regmd-2732109516.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109516.log) |
| 765 | 2026-12-20 23:51 | 1.2 greedy | Stockvishy | Loss | 6 | 1397 → 1386 | 1568 | Farigiraf, Basculegion, Sneasler, Dragonite | Swampert, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109541) · [file](replays/battle-gen9championsvgc2026regmd-2732109541.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109541.log) |
| 766 | 2026-12-20 23:51 | 1.2 aggressive | Stockvishy | **Win** | 10 | 1395 → 1417 | 1357 | Sneasler, Gengar, Incineroar | Tatsugiri, Incineroar, Dondozo, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109626) · [file](replays/battle-gen9championsvgc2026regmd-2732109626.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109626.log) |
| 767 | 2026-12-20 23:51 | 1.2 lookahead | Stockvishy | **Win** | 6 | 1376 → 1395 | 1361 | Regidrago, Gengar, Sneasler, Incineroar | Indeedee-F, Heatran, Primarina, Runerigus | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109768) · [file](replays/battle-gen9championsvgc2026regmd-2732109768.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109768.log) |
| 768 | 2026-12-20 23:52 | pilots greedy | Stockvishy | Loss | 5 | 1417 → 1396 | 1391 | Staraptor, Glimmora, Ceruledge, Ninetales-Alola | Raichu, Kommo-o, Primarina, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109978) · [file](replays/battle-gen9championsvgc2026regmd-2732109978.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109978.log) |
| 769 | 2026-12-20 23:52 | pilots minimax | Stockvishy | Loss | 9 | 1396 → 1377 | 1415 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732109996) · [file](replays/battle-gen9championsvgc2026regmd-2732109996.html) · [log](logs/battle-gen9championsvgc2026regmd-2732109996.log) |
| 770 | 2026-12-20 23:52 | pilots erratic | Stockvishy | **Win** | 6 | 1377 → 1397 | 1408 | Staraptor, Raichu, Ceruledge, Kingambit | Sneasler, Heatran, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732110069) · [file](replays/battle-gen9championsvgc2026regmd-2732110069.html) · [log](logs/battle-gen9championsvgc2026regmd-2732110069.log) |
| 771 | 2026-12-20 23:59 | 1.2 minimax | Stockvishy | **Win** | 7 | 1386 → 1408 | 1420 | Gholdengo, Sneasler, Tyranitar, Excadrill | Pelipper, Basculegion-F, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112475) · [file](replays/battle-gen9championsvgc2026regmd-2732112475.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112475.log) |
| 772 | 2026-12-20 23:59 | 1.2 lookahead | Stockvishy | **Win** | 7 | 1408 → 1428 | 1401 | Floette-Eternal, Basculegion, Sneasler, Rillaboom | Floette-Eternal, Sneasler, Garchomp, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112526) · [file](replays/battle-gen9championsvgc2026regmd-2732112526.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112526.log) |
| 773 | 2026-12-20 23:59 | 1.2 aggressive | Stockvishy | **Win** | 10 | 1443 → 1456 | 1313 | Volcarona, Farigiraf, Basculegion, Sneasler | Heatran, Rillaboom, Primarina, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112608) · [file](replays/battle-gen9championsvgc2026regmd-2732112608.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112608.log) |
| 774 | 2026-12-21 00:00 | 1.2 minimax | Stockvishy | **Win** | 7 | 1447 → 1463 | 1368 | Raichu, Arcanine-Hisui, Annihilape, Rillaboom | Sneasler, Farigiraf, Primarina, Camerupt | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112701) · [file](replays/battle-gen9championsvgc2026regmd-2732112701.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112701.log) |
| 775 | 2026-12-21 00:00 | pilots lookahead | Stockvishy | **Win** | 5 | 1428 → 1447 | 1407 | Salamence, Rillaboom, Sneasler, Gholdengo | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112752) · [file](replays/battle-gen9championsvgc2026regmd-2732112752.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112752.log) |
| 776 | 2026-12-21 00:00 | 1.2 cautious | Stockvishy | Loss | 8 | 1455 → 1444 | 1568 | Glimmora, Kingambit, Ninetales-Alola, Raichu | Swampert, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732112815) · [file](replays/battle-gen9championsvgc2026regmd-2732112815.html) · [log](logs/battle-gen9championsvgc2026regmd-2732112815.log) |
| 777 | 2026-12-21 00:01 | pilots erratic | Stockvishy | Loss | 6 | 1463 → 1443 | 1456 | Rillaboom, Incineroar, Sneasler, Garchomp | Froslass, Sneasler, Regieleki, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113142) · [file](replays/battle-gen9championsvgc2026regmd-2732113142.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113142.log) |
| 778 | 2026-12-21 00:01 | 1.2 minimax | Stockvishy | **Win** | 5 | 1456 → 1475 | 1438 | Sneasler, Garchomp, Basculegion, Incineroar | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113250) · [file](replays/battle-gen9championsvgc2026regmd-2732113250.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113250.log) |
| 779 | 2026-12-21 00:02 | 1.2 lookahead | Stockvishy | Loss | 6 | 1475 | 1572 | Froslass, Regieleki, Rillaboom, Garchomp | Heatran, Primarina, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732113418.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113418.log) |
| 780 | 2026-12-21 00:02 | pilots erratic | Stockvishy | Loss | 8 | 1475 → 1453 | 1444 | Salamence, Rillaboom, Annihilape, Arcanine-Hisui | Raichu, Primarina, Kommo-o, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113448) · [file](replays/battle-gen9championsvgc2026regmd-2732113448.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113448.log) |
| 781 | 2026-12-21 00:02 | 1.2 greedy | Stockvishy | **Win** | 6 | 1453 → 1468 | 1357 | Indeedee-F, Regidrago, Sneasler, Gardevoir | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113517) · [file](replays/battle-gen9championsvgc2026regmd-2732113517.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113517.log) |
| 782 | 2026-12-21 00:03 | 1.2 greedy | Stockvishy | Loss | 5 | 1444 → 1421 | 1383 | Floette-Eternal, Rillaboom, Sneasler, Garchomp | Floette-Eternal, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113734) · [file](replays/battle-gen9championsvgc2026regmd-2732113734.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113734.log) |
| 783 | 2026-12-21 00:03 | 1.2 cautious | Stockvishy | **Win** | 5 | 1421 → 1446 | 1514 | Staraptor, Milotic, Arcanine-Hisui, Rillaboom | Sneasler, Kingambit, Delphox, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113758) · [file](replays/battle-gen9championsvgc2026regmd-2732113758.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113758.log) |
| 784 | 2026-12-21 00:03 | 1.2 cautious | Stockvishy | Loss | 8 | 1437 → 1416 | 1412 | Salamence, Annihilape, Arcanine-Hisui, Kingambit | Staraptor, Rillaboom, Ninetales-Alola, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113921) · [file](replays/battle-gen9championsvgc2026regmd-2732113921.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113921.log) |
| 785 | 2026-12-21 00:03 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1446 → 1460 | 1338 | Sneasler, Gengar, Regidrago, Incineroar | Gardevoir, Sneasler, Indeedee-F, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732113974) · [file](replays/battle-gen9championsvgc2026regmd-2732113974.html) · [log](logs/battle-gen9championsvgc2026regmd-2732113974.log) |
| 786 | 2026-12-21 00:03 | pilots lookahead | Stockvishy | **Win** | 3 | 1416 → 1439 | 1471 | Rillaboom, Froslass, Garchomp | Regieleki, Heatran, Regidrago, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114038) · [file](replays/battle-gen9championsvgc2026regmd-2732114038.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114038.log) |
| 787 | 2026-12-21 00:05 | pilots cautious | Stockvishy | Loss | 7 | 1460 → 1437 | 1401 | Indeedee-F, Gardevoir, Regidrago, Incineroar | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114433) · [file](replays/battle-gen9championsvgc2026regmd-2732114433.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114433.log) |
| 788 | 2026-12-21 00:05 | 1.2 minimax | Stockvishy | Loss | 8 | 1472 → 1448 | 1401 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Raichu, Kommo-o, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114618) · [file](replays/battle-gen9championsvgc2026regmd-2732114618.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114618.log) |
| 789 | 2026-12-21 00:05 | 1.2 erratic | Stockvishy | **Win** | 4 | 1439 → 1455 | 1374 | Kingambit, Sneasler, Basculegion | Basculegion-F, Pelipper, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114632) · [file](replays/battle-gen9championsvgc2026regmd-2732114632.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114632.log) |
| 790 | 2026-12-21 00:06 | pilots minimax | Stockvishy | **Win** | 5 | 1455 → 1472 | 1395 | Staraptor, Rillaboom | Floette-Eternal, Kingambit, Rillaboom, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114745) · [file](replays/battle-gen9championsvgc2026regmd-2732114745.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114745.log) |
| 791 | 2026-12-21 00:06 | 1.2 lookahead | Stockvishy | **Win** | 3 | 1392 → 1415 | 1448 | Tyranitar, Excadrill, Rillaboom | Sneasler, Dragapult, Primarina, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114797) · [file](replays/battle-gen9championsvgc2026regmd-2732114797.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114797.log) |
| 792 | 2026-12-21 00:06 | pilots greedy | Stockvishy | Loss | 5 | 1448 → 1429 | 1463 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Sneasler, Delphox, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114926) · [file](replays/battle-gen9championsvgc2026regmd-2732114926.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114926.log) |
| 793 | 2026-12-21 00:06 | pilots aggressive | Stockvishy | Loss | 5 | 1429 → 1407 | 1398 | Farigiraf, Kingambit, Dragonite, Basculegion | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732114993) · [file](replays/battle-gen9championsvgc2026regmd-2732114993.html) · [log](logs/battle-gen9championsvgc2026regmd-2732114993.log) |
| 794 | 2026-12-21 00:06 | 1.2 erratic | Stockvishy | Loss | 8 | 1407 → 1392 | 1482 | Arcanine-Hisui, Rillaboom, Gholdengo, Staraptor | Dragapult, Raichu, Farigiraf, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115095) · [file](replays/battle-gen9championsvgc2026regmd-2732115095.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115095.log) |
| 795 | 2026-12-21 00:07 | 1.2 lookahead | Stockvishy | Loss | 5 | 1415 → 1391 | 1350 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Gholdengo, Staraptor, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115139) · [file](replays/battle-gen9championsvgc2026regmd-2732115139.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115139.log) |
| 796 | 2026-12-21 00:07 | pilots greedy | Stockvishy | **Win** | 8 | 1391 → 1414 | 1435 | Salamence, Rillaboom, Gholdengo, Sneasler | Heatran, Rillaboom, Froslass, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115277) · [file](replays/battle-gen9championsvgc2026regmd-2732115277.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115277.log) |
| 797 | 2026-12-21 00:07 | pilots erratic | Stockvishy | Loss | 6 | 1426 → 1409 | 1470 | Staraptor, Ninetales-Alola, Kingambit, Raichu | Regieleki, Charizard, Dondozo, Tatsugiri | [file](replays/battle-gen9championsvgc2026regmd-2732115417-g47kbpdns953bt2qmcjdvss2tho1590pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115417-g47kbpdns953bt2qmcjdvss2tho1590pw.log) |
| 798 | 2026-12-21 00:08 | pilots minimax | Stockvishy | **Win** | 6 | 1395 → 1409 | 1288 | Salamence, Rillaboom, Arcanine-Hisui, Raichu | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115477) · [file](replays/battle-gen9championsvgc2026regmd-2732115477.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115477.log) |
| 799 | 2026-12-21 00:09 | pilots greedy | Stockvishy | Loss | 4 | 1414 → 1395 | 1436 | Salamence, Rillaboom, Sneasler, Heatran | Salamence, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115817) · [file](replays/battle-gen9championsvgc2026regmd-2732115817.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115817.log) |
| 800 | 2026-12-21 00:09 | 1.2 erratic | Stockvishy | **Win** | 6 | 1409 → 1426 | 1362 | Ninetales-Alola, Raichu, Ceruledge | Charizard, Whimsicott, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732115928) · [file](replays/battle-gen9championsvgc2026regmd-2732115928.html) · [log](logs/battle-gen9championsvgc2026regmd-2732115928.log) |
| 801 | 2026-12-21 00:09 | 1.2 erratic | Stockvishy | Loss | 5 | 1409 → 1386 | 1363 | Raichu, Heatran, Sneasler, Salamence | Gengar, Kommo-o, Incineroar, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116007) · [file](replays/battle-gen9championsvgc2026regmd-2732116007.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116007.log) |
| 802 | 2026-12-21 00:09 | 1.2 erratic | Stockvishy | Loss | 10 | 1409 → 1399 | 1565 | Dragonite, Basculegion, Sneasler, Rillaboom | Venusaur, Grimmsnarl, Farigiraf, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116069) · [file](replays/battle-gen9championsvgc2026regmd-2732116069.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116069.log) |
| 803 | 2026-12-21 00:09 | pilots lookahead | Stockvishy | **Win** | 4 | 1386 → 1409 | 1441 | Farigiraf, Kingambit, Dragonite, Basculegion | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116125) · [file](replays/battle-gen9championsvgc2026regmd-2732116125.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116125.log) |
| 804 | 2026-12-21 00:10 | pilots erratic | Stockvishy | Loss | 6 | 1341 → 1319 | 1313 | Salamence, Rillaboom, Excadrill, Gholdengo | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116261) · [file](replays/battle-gen9championsvgc2026regmd-2732116261.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116261.log) |
| 805 | 2026-12-21 00:10 | pilots lookahead | Stockvishy | Loss | 7 | 1399 → 1379 | 1405 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116374) · [file](replays/battle-gen9championsvgc2026regmd-2732116374.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116374.log) |
| 806 | 2026-12-21 00:10 | 1.2 minimax | Stockvishy | **Win** | 5 | 1319 → 1339 | 1326 | Gardevoir, Indeedee-F, Sneasler, Regidrago | Flamigo, Incineroar, Primarina, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116410) · [file](replays/battle-gen9championsvgc2026regmd-2732116410.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116410.log) |
| 807 | 2026-12-21 00:10 | pilots erratic | Stockvishy | Loss | 3 | 1379 → 1358 | 1365 | Salamence, Rillaboom, Sneasler, Heatran | Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116500) · [file](replays/battle-gen9championsvgc2026regmd-2732116500.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116500.log) |
| 808 | 2026-12-21 00:11 | 1.2 cautious | Stockvishy | Loss | 6 | 1358 → 1341 | 1412 | Rillaboom, Basculegion, Sneasler, Garchomp | Salamence, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116595) · [file](replays/battle-gen9championsvgc2026regmd-2732116595.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116595.log) |
| 809 | 2026-12-21 00:11 | 1.2 aggressive | Stockvishy | Loss | 8 | 1301 → 1286 | 1396 | Sneasler, Rillaboom, Heatran, Salamence | Raichu, Volcarona, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116794) · [file](replays/battle-gen9championsvgc2026regmd-2732116794.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116794.log) |
| 810 | 2026-12-21 00:12 | 1.2 aggressive | Stockvishy | **Win** | 7 | 1286 → 1305 | 1194 | Dragonite, Sneasler, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732116929) · [file](replays/battle-gen9championsvgc2026regmd-2732116929.html) · [log](logs/battle-gen9championsvgc2026regmd-2732116929.log) |
| 811 | 2026-12-21 00:12 | pilots cautious | Stockvishy | Loss | 4 | 1339 → 1318 | 1315 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Salamence, Rillaboom, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117062) · [file](replays/battle-gen9championsvgc2026regmd-2732117062.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117062.log) |
| 812 | 2026-12-21 00:13 | pilots cautious | Stockvishy | Loss | 6 | 1318 → 1301 | 1364 | Salamence, Sneasler, Rillaboom, Heatran | Sneasler, Garchomp, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117243) · [file](replays/battle-gen9championsvgc2026regmd-2732117243.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117243.log) |
| 813 | 2026-12-21 00:13 | 1.2 cautious | Stockvishy | **Win** | 6 | 1305 → 1322 | 1247 | Dragonite, Sneasler, Basculegion, Kingambit | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117419) · [file](replays/battle-gen9championsvgc2026regmd-2732117419.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117419.log) |
| 814 | 2026-12-21 00:13 | pilots lookahead | Stockvishy | **Win** | 6 | 1398 → 1419 | 1407 | Salamence, Rillaboom, Primarina | Raichu, Heatran, Ninetales-Alola, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117428) · [file](replays/battle-gen9championsvgc2026regmd-2732117428.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117428.log) |
| 815 | 2026-12-21 00:13 | pilots cautious | Stockvishy | **Win** | 11 | 1327 → 1343 | 1261 | Farigiraf, Kingambit, Basculegion, Dragonite | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117529) · [file](replays/battle-gen9championsvgc2026regmd-2732117529.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117529.log) |
| 816 | 2026-12-21 00:14 | pilots minimax | Stockvishy | **Win** | 6 | 1322 → 1348 | 1422 | Gardevoir, Incineroar, Sneasler, Regidrago | Sneasler, Kingambit, Garchomp, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117704) · [file](replays/battle-gen9championsvgc2026regmd-2732117704.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117704.log) |
| 817 | 2026-12-21 00:14 | pilots lookahead | Stockvishy | Loss | 4 | 1348 → 1327 | 1337 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Charizard, Whimsicott, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117757) · [file](replays/battle-gen9championsvgc2026regmd-2732117757.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117757.log) |
| 818 | 2026-12-21 00:15 | 1.2 erratic | Stockvishy | **Win** | 6 | 1346 → 1368 | 1382 | Gardevoir, Gengar, Incineroar, Sneasler | Raichu, Metagross, Whimsicott, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732117969) · [file](replays/battle-gen9championsvgc2026regmd-2732117969.html) · [log](logs/battle-gen9championsvgc2026regmd-2732117969.log) |
| 819 | 2026-12-21 00:15 | 1.2 lookahead | Stockvishy | **Win** | 9 | 1343 → 1364 | 1353 | Dragonite, Sneasler, Volcarona, Basculegion | Sneasler, Garchomp, Kingambit, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732118123) · [file](replays/battle-gen9championsvgc2026regmd-2732118123.html) · [log](logs/battle-gen9championsvgc2026regmd-2732118123.log) |
| 820 | 2026-12-21 00:16 | 1.2 lookahead | Stockvishy | Loss | 6 | 1364 → 1346 | 1399 | Raichu, Gholdengo, Arcanine-Hisui, Milotic | Whimsicott, Charizard, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732118371) · [file](replays/battle-gen9championsvgc2026regmd-2732118371.html) · [log](logs/battle-gen9championsvgc2026regmd-2732118371.log) |
| 821 | 2026-12-21 00:16 | pilots erratic | Stockvishy | Loss | 4 | 1368 → 1354 | 1484 | Froslass, Rillaboom, Heatran, Garchomp | Delphox, Tsareena, Regidrago, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732118576) · [file](replays/battle-gen9championsvgc2026regmd-2732118576.html) · [log](logs/battle-gen9championsvgc2026regmd-2732118576.log) |
| 822 | 2026-12-21 00:18 | 1.2 minimax | Stockvishy | **Win** | 6 | 1354 → 1375 | 1369 | Primarina, Heatran, Sneasler | Metagross, Whimsicott, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732119117) · [file](replays/battle-gen9championsvgc2026regmd-2732119117.html) · [log](logs/battle-gen9championsvgc2026regmd-2732119117.log) |
| 823 | 2026-12-21 00:18 | 1.2 greedy | Stockvishy | **Win** | 4 | 1385 → 1398 | 1262 | Annihilape, Raichu, Rillaboom | Raichu, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732119192) · [file](replays/battle-gen9championsvgc2026regmd-2732119192.html) · [log](logs/battle-gen9championsvgc2026regmd-2732119192.log) |
| 824 | 2026-12-21 00:18 | 1.2 minimax | Stockvishy | **Win** | 7 | 1375 → 1403 | 1516 | Dragonite, Sneasler, Farigiraf, Basculegion | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732119273) · [file](replays/battle-gen9championsvgc2026regmd-2732119273.html) · [log](logs/battle-gen9championsvgc2026regmd-2732119273.log) |
| 825 | 2026-12-21 00:19 | pilots cautious | Stockvishy | Loss | 6 | 1403 → 1385 | 1437 | Rillaboom, Incineroar, Floette-Eternal, Basculegion | Raichu, Dragapult, Scizor, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732119459-agva29dspjifahhqjs6hqtuyt2kfibkpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732119459-agva29dspjifahhqjs6hqtuyt2kfibkpw.log) |
| 826 | 2026-12-21 00:20 | 1.2 greedy | Stockvishy | Loss | 4 | 1420 → 1396 | 1346 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Metagross, Indeedee-F, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732119860) · [file](replays/battle-gen9championsvgc2026regmd-2732119860.html) · [log](logs/battle-gen9championsvgc2026regmd-2732119860.log) |
| 827 | 2026-12-21 00:22 | 1.2 greedy | Stockvishy | **Win** | 5 | 1419 → 1436 | 1370 | Sneasler, Salamence, Heatran | Sneasler, Garchomp, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732120314) · [file](replays/battle-gen9championsvgc2026regmd-2732120314.html) · [log](logs/battle-gen9championsvgc2026regmd-2732120314.log) |
| 828 | 2026-12-21 00:22 | 1.2 erratic | Stockvishy | Loss | 7 | 1436 → 1420 | 1502 | Raichu, Rillaboom, Annihilape, Arcanine-Hisui | Dragapult, Kingambit, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732120378) · [file](replays/battle-gen9championsvgc2026regmd-2732120378.html) · [log](logs/battle-gen9championsvgc2026regmd-2732120378.log) |
| 829 | 2026-12-21 00:22 | 1.2 minimax | Stockvishy | **Win** | 6 | 1396 → 1419 | 1455 | Froslass, Regieleki, Primarina | Heatran, Regice, Pawmot, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732120522) · [file](replays/battle-gen9championsvgc2026regmd-2732120522.html) · [log](logs/battle-gen9championsvgc2026regmd-2732120522.log) |
| 830 | 2026-12-21 00:22 | pilots cautious | Stockvishy | **Win** | 4 | 1416 → 1432 | 1346 | Indeedee-F, Farigiraf, Dragonite, Kingambit | Flamigo, Incineroar, Gengar, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732120553) · [file](replays/battle-gen9championsvgc2026regmd-2732120553.html) · [log](logs/battle-gen9championsvgc2026regmd-2732120553.log) |
| 831 | 2026-12-21 00:22 | pilots greedy | Stockvishy | Loss | 7 | 1419 → 1390 | 1243 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732120636) · [file](replays/battle-gen9championsvgc2026regmd-2732120636.html) · [log](logs/battle-gen9championsvgc2026regmd-2732120636.log) |
| 832 | 2026-12-21 00:24 | 1.2 aggressive | Stockvishy | **Win** | 4 | 1390 → 1416 | 1504 | Ninetales-Alola, Raichu, Kingambit | Flamigo, Regidrago, Gengar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732121008) · [file](replays/battle-gen9championsvgc2026regmd-2732121008.html) · [log](logs/battle-gen9championsvgc2026regmd-2732121008.log) |
| 833 | 2026-12-21 00:24 | 1.2 erratic | Stockvishy | Loss | 5 | 1432 → 1406 | 1326 | Basculegion, Dragonite, Kingambit, Sneasler | Pelipper, Basculegion-F, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732121127) · [file](replays/battle-gen9championsvgc2026regmd-2732121127.html) · [log](logs/battle-gen9championsvgc2026regmd-2732121127.log) |
| 834 | 2026-12-21 00:24 | 1.2 greedy | Stockvishy | Loss | 7 | 1406 → 1391 | 1490 | Froslass, Garchomp, Heatran, Regieleki | Floette-Eternal, Incineroar, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732121148) · [file](replays/battle-gen9championsvgc2026regmd-2732121148.html) · [log](logs/battle-gen9championsvgc2026regmd-2732121148.log) |
| 835 | 2026-12-21 00:31 | 1.2 erratic | Stockvishy | Loss | 3 | 1391 → 1379 | 1540 | Raichu, Rillaboom, Staraptor, Arcanine-Hisui | Heatran, Sneasler, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732123527) · [file](replays/battle-gen9championsvgc2026regmd-2732123527.html) · [log](logs/battle-gen9championsvgc2026regmd-2732123527.log) |
| 836 | 2026-12-21 00:31 | pilots greedy | Stockvishy | **Win** | 4 | 1379 → 1394 | 1289 | Dragonite, Indeedee-F, Basculegion, Sneasler | Flamigo, Incineroar, Regidrago, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732123610) · [file](replays/battle-gen9championsvgc2026regmd-2732123610.html) · [log](logs/battle-gen9championsvgc2026regmd-2732123610.log) |
| 837 | 2026-12-21 00:31 | 1.2 lookahead | Stockvishy | **Win** | 7 | 1375 → 1397 | 1409 | Raichu, Primarina, Rillaboom, Heatran | Glimmora, Dragapult, Tatsugiri-Droopy, Dondozo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732123634) · [file](replays/battle-gen9championsvgc2026regmd-2732123634.html) · [log](logs/battle-gen9championsvgc2026regmd-2732123634.log) |
| 838 | 2026-12-21 00:31 | pilots minimax | Stockvishy | Loss | 4 | 1394 → 1375 | 1418 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Grimmsnarl, Charizard, Archaludon, Politoed | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732123688) · [file](replays/battle-gen9championsvgc2026regmd-2732123688.html) · [log](logs/battle-gen9championsvgc2026regmd-2732123688.log) |
| 839 | 2026-12-21 00:32 | pilots aggressive | Stockvishy | Loss | 5 | 1397 → 1371 | 1283 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Salamence, Kingambit, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732124051) · [file](replays/battle-gen9championsvgc2026regmd-2732124051.html) · [log](logs/battle-gen9championsvgc2026regmd-2732124051.log) |
| 840 | 2026-12-21 00:33 | 1.2 greedy | Stockvishy | **Win** | 5 | 1349 → 1364 | 1268 | Sneasler, Heatran, Raichu, Primarina | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732124251) · [file](replays/battle-gen9championsvgc2026regmd-2732124251.html) · [log](logs/battle-gen9championsvgc2026regmd-2732124251.log) |
| 841 | 2026-12-21 00:33 | pilots aggressive | Stockvishy | Loss | 4 | 1371 → 1349 | 1338 | Froslass, Rillaboom, Garchomp, Primarina | Metagross, Indeedee-F, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732124261) · [file](replays/battle-gen9championsvgc2026regmd-2732124261.html) · [log](logs/battle-gen9championsvgc2026regmd-2732124261.log) |
| 842 | 2026-12-21 00:41 | 1.2 lookahead | Stockvishy | **Win** | 6 | 1364 → 1382 | 1327 | Arcanine-Hisui, Milotic, Staraptor, Rillaboom | Kingambit, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732126924) · [file](replays/battle-gen9championsvgc2026regmd-2732126924.html) · [log](logs/battle-gen9championsvgc2026regmd-2732126924.log) |
| 843 | 2026-12-21 00:41 | 1.2 aggressive | Stockvishy | Loss | 12 | 1394 → 1374 | 1400 | Froslass, Regieleki, Garchomp, Primarina | Glimmora, Maushold, Tatsugiri-Droopy, Dondozo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732126981) · [file](replays/battle-gen9championsvgc2026regmd-2732126981.html) · [log](logs/battle-gen9championsvgc2026regmd-2732126981.log) |
| 844 | 2026-12-21 00:41 | pilots cautious | Stockvishy | Loss | 8 | 1356 → 1338 | 1384 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Rillaboom, Raichu, Basculegion, Blaziken | [file](replays/battle-gen9championsvgc2026regmd-2732127013-a9dse2dhamcvqnjmpmkbl6tks1syhk8pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732127013-a9dse2dhamcvqnjmpmkbl6tks1syhk8pw.log) |
| 845 | 2026-12-21 00:42 | 1.2 erratic | Stockvishy | **Win** | 5 | 1382 → 1394 | 1236 | Dragonite, Sneasler, Farigiraf | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732127225) · [file](replays/battle-gen9championsvgc2026regmd-2732127225.html) · [log](logs/battle-gen9championsvgc2026regmd-2732127225.log) |
| 846 | 2026-12-21 00:43 | pilots aggressive | Stockvishy | **Win** | 10 | 1360 → 1379 | 1351 | Staraptor, Kingambit, Ceruledge, Glimmora | Charizard, Whimsicott, Regidrago, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732127637) · [file](replays/battle-gen9championsvgc2026regmd-2732127637.html) · [log](logs/battle-gen9championsvgc2026regmd-2732127637.log) |
| 847 | 2026-12-21 00:43 | pilots aggressive | Stockvishy | Loss | 6 | 1374 → 1360 | 1479 | Garchomp, Rillaboom, Incineroar, Basculegion | Kingambit, Sneasler, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732127659) · [file](replays/battle-gen9championsvgc2026regmd-2732127659.html) · [log](logs/battle-gen9championsvgc2026regmd-2732127659.log) |
| 848 | 2026-12-21 00:44 | pilots erratic | Stockvishy | Loss | 5 | 1379 → 1356 | 1320 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732127938) · [file](replays/battle-gen9championsvgc2026regmd-2732127938.html) · [log](logs/battle-gen9championsvgc2026regmd-2732127938.log) |
| 849 | 2026-12-21 00:44 | 1.2 greedy | Stockvishy | **Win** | 10 | 1387 → 1399 | 1245 | Dragonite, Sneasler, Milotic, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128096) · [file](replays/battle-gen9championsvgc2026regmd-2732128096.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128096.log) |
| 850 | 2026-12-21 00:44 | pilots erratic | Stockvishy | **Win** | 5 | 1365 → 1387 | 1398 | Farigiraf, Dragonite, Basculegion, Kingambit | Pelipper, Basculegion, Golisopod, Farigiraf | [file](replays/battle-gen9championsvgc2026regmd-2732128112-lieew1yknpqrrj1qjswrgpbnc7shhffpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128112-lieew1yknpqrrj1qjswrgpbnc7shhffpw.log) |
| 851 | 2026-12-21 00:45 | pilots lookahead | Stockvishy | **Win** | 4 | 1338 → 1365 | 1464 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Gholdengo, Staraptor, Rillaboom, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128360) · [file](replays/battle-gen9championsvgc2026regmd-2732128360.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128360.log) |
| 852 | 2026-12-21 00:46 | 1.2 lookahead | Stockvishy | **Win** | 8 | 1399 → 1424 | 1491 | Kingambit, Sneasler, Dragonite, Basculegion | Blaziken, Farigiraf, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128682) · [file](replays/battle-gen9championsvgc2026regmd-2732128682.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128682.log) |
| 853 | 2026-12-21 00:46 | 1.2 cautious | Stockvishy | Loss | 5 | 1448 → 1418 | 1252 | Basculegion, Sneasler, Dragonite, Kingambit | Archaludon, Grimmsnarl, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128841) · [file](replays/battle-gen9championsvgc2026regmd-2732128841.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128841.log) |
| 854 | 2026-12-21 00:46 | 1.2 greedy | Stockvishy | **Win** | 7 | 1424 → 1448 | 1487 | Tyranitar, Excadrill, Rillaboom | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128895) · [file](replays/battle-gen9championsvgc2026regmd-2732128895.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128895.log) |
| 855 | 2026-12-21 00:46 | 1.2 minimax | Stockvishy | **Win** | 6 | 1364 → 1384 | 1370 | Indeedee-F, Dragonite, Sneasler | Gengar, Raichu, Kommo-o, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732128905) · [file](replays/battle-gen9championsvgc2026regmd-2732128905.html) · [log](logs/battle-gen9championsvgc2026regmd-2732128905.log) |
| 856 | 2026-12-21 00:47 | 1.2 lookahead | Stockvishy | Loss | 6 | 1444 → 1429 | 1534 | Raichu, Rillaboom, Annihilape, Arcanine-Hisui | Basculegion, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732129026) · [file](replays/battle-gen9championsvgc2026regmd-2732129026.html) · [log](logs/battle-gen9championsvgc2026regmd-2732129026.log) |
| 857 | 2026-12-21 00:47 | 1.2 cautious | Stockvishy | **Win** | 6 | 1418 → 1444 | 1534 | Regieleki, Garchomp, Heatran, Froslass | Kingambit, Regidrago, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732129153) · [file](replays/battle-gen9championsvgc2026regmd-2732129153.html) · [log](logs/battle-gen9championsvgc2026regmd-2732129153.log) |
| 858 | 2026-12-21 00:48 | pilots erratic | Stockvishy | Loss | 9 | 1429 → 1402 | 1306 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732129284) · [file](replays/battle-gen9championsvgc2026regmd-2732129284.html) · [log](logs/battle-gen9championsvgc2026regmd-2732129284.log) |
| 859 | 2026-12-21 00:48 | pilots minimax | Stockvishy | Loss | 9 | 1370 → 1360 | 1565 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Milotic, Gholdengo, Tyranitar, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732129482) · [file](replays/battle-gen9championsvgc2026regmd-2732129482.html) · [log](logs/battle-gen9championsvgc2026regmd-2732129482.log) |
| 860 | 2026-12-21 00:49 | pilots greedy | Stockvishy | Loss | 3 | 1402 → 1389 | 1503 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Indeedee-F, Regidrago, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732129951) · [file](replays/battle-gen9championsvgc2026regmd-2732129951.html) · [log](logs/battle-gen9championsvgc2026regmd-2732129951.log) |
| 861 | 2026-12-21 00:50 | pilots minimax | Stockvishy | Loss | 4 | 1389 → 1370 | 1404 | Rillaboom, Garchomp, Incineroar, Basculegion | Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130024) · [file](replays/battle-gen9championsvgc2026regmd-2732130024.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130024.log) |
| 862 | 2026-12-21 00:51 | pilots greedy | Stockvishy | Loss | 8 | 1379 → 1356 | 1321 | Salamence, Rillaboom, Gholdengo, Excadrill | Camerupt, Farigiraf, Regidrago, Rhyperior | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130340) · [file](replays/battle-gen9championsvgc2026regmd-2732130340.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130340.log) |
| 863 | 2026-12-21 00:51 | 1.2 minimax | Stockvishy | **Win** | 8 | 1360 → 1379 | 1334 | Dragonite, Sneasler, Volcarona, Basculegion | Latias, Incineroar, Primarina, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130413) · [file](replays/battle-gen9championsvgc2026regmd-2732130413.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130413.log) |
| 864 | 2026-12-21 00:51 | pilots aggressive | Stockvishy | **Win** | 3 | 1346 → 1367 | 1366 | Gardevoir, Incineroar, Regidrago, Sneasler | Regieleki, Dragapult, Sneasler, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130607) · [file](replays/battle-gen9championsvgc2026regmd-2732130607.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130607.log) |
| 865 | 2026-12-21 00:52 | pilots greedy | Stockvishy | **Win** | 5 | 1356 → 1373 | 1300 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Raichu, Gholdengo, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130838) · [file](replays/battle-gen9championsvgc2026regmd-2732130838.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130838.log) |
| 866 | 2026-12-21 00:52 | pilots lookahead | Stockvishy | Loss | 6 | 1373 → 1346 | 1251 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Whimsicott, Regidrago, Sneasler, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732130967) · [file](replays/battle-gen9championsvgc2026regmd-2732130967.html) · [log](logs/battle-gen9championsvgc2026regmd-2732130967.log) |
| 867 | 2026-12-21 00:53 | pilots greedy | Stockvishy | Loss | 6 | 1391 → 1364 | 1268 | Froslass, Rillaboom, Garchomp, Primarina | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131048) · [file](replays/battle-gen9championsvgc2026regmd-2732131048.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131048.log) |
| 868 | 2026-12-21 00:53 | 1.2 aggressive | Stockvishy | **Win** | 8 | 1367 → 1391 | 1466 | Salamence, Heatran, Rillaboom, Primarina | Basculegion, Regidrago, Raichu, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131313) · [file](replays/battle-gen9championsvgc2026regmd-2732131313.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131313.log) |
| 869 | 2026-12-21 00:54 | 1.2 greedy | Stockvishy | Loss | 6 | 1382 → 1360 | 1353 | Raichu, Ceruledge, Glimmora, Ninetales-Alola | Mamoswine, Indeedee-F, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131514) · [file](replays/battle-gen9championsvgc2026regmd-2732131514.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131514.log) |
| 870 | 2026-12-21 00:54 | pilots aggressive | Stockvishy | **Win** | 12 | 1384 → 1406 | 1445 | Farigiraf, Dragonite, Kingambit, Basculegion | Salamence, Incineroar, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131546) · [file](replays/battle-gen9championsvgc2026regmd-2732131546.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131546.log) |
| 871 | 2026-12-21 00:55 | pilots cautious | Stockvishy | Loss | 8 | 1406 → 1382 | 1331 | Salamence, Rillaboom, Annihilape, Arcanine-Hisui | Incineroar, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131854) · [file](replays/battle-gen9championsvgc2026regmd-2732131854.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131854.log) |
| 872 | 2026-12-21 00:55 | pilots aggressive | Stockvishy | Loss | 6 | 1317 → 1309 | 1511 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Charizard, Venusaur, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732131903) · [file](replays/battle-gen9championsvgc2026regmd-2732131903.html) · [log](logs/battle-gen9championsvgc2026regmd-2732131903.log) |
| 873 | 2026-12-21 00:56 | pilots minimax | Stockvishy | Loss | 9 | 1360 → 1333 | 1235 | Indeedee-F, Gardevoir, Regidrago, Incineroar | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132031) · [file](replays/battle-gen9championsvgc2026regmd-2732132031.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132031.log) |
| 874 | 2026-12-21 00:56 | pilots cautious | Stockvishy | Loss | 8 | 1333 → 1317 | 1411 | Dragonite, Rillaboom, Basculegion, Sneasler | Blaziken, Latios, Farigiraf, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132161) · [file](replays/battle-gen9championsvgc2026regmd-2732132161.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132161.log) |
| 875 | 2026-12-21 00:56 | 1.2 cautious | Stockvishy | **Win** | 5 | 1309 → 1334 | 1395 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132229) · [file](replays/battle-gen9championsvgc2026regmd-2732132229.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132229.log) |
| 876 | 2026-12-21 00:56 | 1.2 greedy | Stockvishy | **Win** | 8 | 1334 → 1349 | 1243 | Dragonite, Sneasler, Volcarona, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132269) · [file](replays/battle-gen9championsvgc2026regmd-2732132269.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132269.log) |
| 877 | 2026-12-21 00:57 | pilots erratic | Stockvishy | **Win** | 6 | 1349 → 1364 | 1253 | Staraptor, Ninetales-Alola, Kingambit, Glimmora | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132566) · [file](replays/battle-gen9championsvgc2026regmd-2732132566.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132566.log) |
| 878 | 2026-12-21 00:57 | 1.2 erratic | Stockvishy | **Win** | 12 | 1345 → 1364 | 1329 | Volcarona, Dragonite, Sneasler, Basculegion | Regidrago, Whimsicott, Cobalion, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732132671-cfeb3kh4olytbv317q2x7oiixgp5ae5pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132671-cfeb3kh4olytbv317q2x7oiixgp5ae5pw.log) |
| 879 | 2026-12-21 00:58 | pilots lookahead | Stockvishy | Loss | 6 | 1369 → 1343 | 1255 | Rillaboom, Froslass, Garchomp, Heatran | Gengar, Rillaboom, Incineroar, Basculegion | [file](replays/battle-gen9championsvgc2026regmd-2732132714-kr73jdl5wuq8srm5hqpxdk2f3tfyb09pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132714-kr73jdl5wuq8srm5hqpxdk2f3tfyb09pw.log) |
| 880 | 2026-12-21 00:58 | pilots lookahead | Stockvishy | Loss | 7 | 1364 → 1345 | 1386 | Salamence, Rillaboom, Heatran, Sneasler | Latias, Incineroar, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732132735) · [file](replays/battle-gen9championsvgc2026regmd-2732132735.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132735.log) |
| 881 | 2026-12-21 00:58 | 1.2 aggressive | Stockvishy | **Win** | 7 | 1347 → 1372 | 1429 | Glimmora, Raichu, Staraptor, Kingambit | Whimsicott, Raichu, Basculegion, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732132803-l7ue6py0b3d2g4gj59g78njfqs5ddajpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732132803-l7ue6py0b3d2g4gj59g78njfqs5ddajpw.log) |
| 882 | 2026-12-21 00:59 | pilots minimax | Stockvishy | Loss | 6 | 1364 → 1350 | 1468 | Salamence, Rillaboom, Sneasler, Heatran | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133096) · [file](replays/battle-gen9championsvgc2026regmd-2732133096.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133096.log) |
| 883 | 2026-12-21 00:59 | 1.2 minimax | Stockvishy | **Win** | 7 | 1350 → 1369 | 1329 | Basculegion, Garchomp, Sneasler, Floette-Eternal | Gengar, Sneasler, Rillaboom, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133193) · [file](replays/battle-gen9championsvgc2026regmd-2732133193.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133193.log) |
| 884 | 2026-12-21 00:59 | 1.2 minimax | Stockvishy | Loss | 7 | 1343 → 1329 | 1425 | Basculegion, Sneasler, Dragonite, Farigiraf | Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133369) · [file](replays/battle-gen9championsvgc2026regmd-2732133369.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133369.log) |
| 885 | 2026-12-21 01:00 | 1.2 cautious | Stockvishy | **Win** | 3 | 1329 → 1347 | 1293 | Arcanine-Hisui, Rillaboom, Staraptor | Floette-Eternal, Heatran, Sneasler, Registeel | [file](replays/battle-gen9championsvgc2026regmd-2732133391-vawyu6bpet9wc1ep65u0xbj4bsnlv4gpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133391-vawyu6bpet9wc1ep65u0xbj4bsnlv4gpw.log) |
| 886 | 2026-12-21 01:00 | pilots cautious | Stockvishy | Loss | 7 | 1391 → 1365 | 1281 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133520) · [file](replays/battle-gen9championsvgc2026regmd-2732133520.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133520.log) |
| 887 | 2026-12-21 01:00 | pilots lookahead | Stockvishy | Loss | 10 | 1394 → 1374 | 1399 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Glimmora, Maushold, Dondozo, Tatsugiri-Droopy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133649) · [file](replays/battle-gen9championsvgc2026regmd-2732133649.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133649.log) |
| 888 | 2026-12-21 01:01 | 1.2 minimax | Stockvishy | **Win** | 6 | 1372 → 1391 | 1358 | Raichu, Sneasler, Salamence | Latias, Rillaboom, Sneasler, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732133973) · [file](replays/battle-gen9championsvgc2026regmd-2732133973.html) · [log](logs/battle-gen9championsvgc2026regmd-2732133973.log) |
| 889 | 2026-12-21 01:02 | 1.2 greedy | Stockvishy | **Win** | 6 | 1365 → 1394 | 1532 | Dragonite, Sneasler, Kingambit, Basculegion | Excadrill, Gholdengo, Tyranitar, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732134086) · [file](replays/battle-gen9championsvgc2026regmd-2732134086.html) · [log](logs/battle-gen9championsvgc2026regmd-2732134086.log) |
| 890 | 2026-12-21 01:02 | pilots minimax | Stockvishy | **Win** | 6 | 1388 → 1404 | 1312 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Kingambit, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732134200) · [file](replays/battle-gen9championsvgc2026regmd-2732134200.html) · [log](logs/battle-gen9championsvgc2026regmd-2732134200.log) |
| 891 | 2026-12-21 01:02 | 1.2 minimax | Stockvishy | Loss | 10 | 1374 → 1361 | 1505 | Ninetales-Alola, Kingambit, Raichu, Ceruledge | Grimmsnarl, Archaludon, Farigiraf, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732134224) · [file](replays/battle-gen9championsvgc2026regmd-2732134224.html) · [log](logs/battle-gen9championsvgc2026regmd-2732134224.log) |
| 892 | 2026-12-21 01:02 | 1.2 lookahead | Stockvishy | **Win** | 5 | 1361 → 1388 | 1481 | Tyranitar, Excadrill, Gholdengo, Sneasler | Froslass, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732134309) · [file](replays/battle-gen9championsvgc2026regmd-2732134309.html) · [log](logs/battle-gen9championsvgc2026regmd-2732134309.log) |
| 893 | 2026-12-21 01:03 | pilots minimax | Stockvishy | Loss | 5 | 1404 → 1380 | 1330 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732134418) · [file](replays/battle-gen9championsvgc2026regmd-2732134418.html) · [log](logs/battle-gen9championsvgc2026regmd-2732134418.log) |
| 894 | 2026-12-21 01:07 | 1.2 minimax | Stockvishy | **Win** | 9 | 1380 → 1394 | 1268 | Volcarona, Dragonite, Kingambit, Basculegion | Salamence, Incineroar, Rillaboom, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732135802) · [file](replays/battle-gen9championsvgc2026regmd-2732135802.html) · [log](logs/battle-gen9championsvgc2026regmd-2732135802.log) |
| 895 | 2026-12-21 01:07 | pilots minimax | Stockvishy | Loss | 9 | 1376 → 1355 | 1350 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Salamence, Sneasler, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732135819) · [file](replays/battle-gen9championsvgc2026regmd-2732135819.html) · [log](logs/battle-gen9championsvgc2026regmd-2732135819.log) |
| 896 | 2026-12-21 01:07 | pilots lookahead | Stockvishy | Loss | 6 | 1394 → 1376 | 1436 | Rillaboom, Incineroar, Garchomp, Sneasler | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732135836) · [file](replays/battle-gen9championsvgc2026regmd-2732135836.html) · [log](logs/battle-gen9championsvgc2026regmd-2732135836.log) |
| 897 | 2026-12-21 01:07 | 1.2 erratic | Stockvishy | Loss | 5 | 1355 → 1339 | 1421 | Sneasler, Salamence, Rillaboom, Heatran | Salamence, Volcarona, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732135974) · [file](replays/battle-gen9championsvgc2026regmd-2732135974.html) · [log](logs/battle-gen9championsvgc2026regmd-2732135974.log) |
| 898 | 2026-12-21 01:08 | pilots aggressive | Stockvishy | Loss | 5 | 1319 → 1293 | 1220 | Staraptor, Glimmora, Ceruledge, Ninetales-Alola | Staraptor, Heatran, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136059) · [file](replays/battle-gen9championsvgc2026regmd-2732136059.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136059.log) |
| 899 | 2026-12-21 01:08 | pilots cautious | Stockvishy | Loss | 10 | 1339 → 1319 | 1338 | Salamence, Rillaboom, Annihilape, Arcanine-Hisui | Incineroar, Heatran, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136083) · [file](replays/battle-gen9championsvgc2026regmd-2732136083.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136083.log) |
| 900 | 2026-12-21 01:08 | pilots greedy | Stockvishy | **Win** | 4 | 1297 → 1330 | 1416 | Farigiraf, Kingambit, Dragonite, Volcarona | Raichu, Sylveon, Regidrago, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136133) · [file](replays/battle-gen9championsvgc2026regmd-2732136133.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136133.log) |
| 901 | 2026-12-21 01:08 | 1.2 greedy | Stockvishy | **Win** | 7 | 1293 → 1312 | 1209 | Volcarona, Dragonite, Sneasler, Basculegion | Indeedee-F, Reuniclus, Conkeldurr, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136283) · [file](replays/battle-gen9championsvgc2026regmd-2732136283.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136283.log) |
| 902 | 2026-12-21 01:09 | pilots cautious | Stockvishy | Loss | 8 | 1312 → 1286 | 1198 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Gholdengo, Milotic, Salamence, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136425) · [file](replays/battle-gen9championsvgc2026regmd-2732136425.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136425.log) |
| 903 | 2026-12-21 01:09 | pilots erratic | Stockvishy | Loss | 6 | 1318 → 1297 | 1303 | Garchomp, Incineroar, Basculegion, Rillaboom | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136653) · [file](replays/battle-gen9championsvgc2026regmd-2732136653.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136653.log) |
| 904 | 2026-12-21 01:10 | 1.2 lookahead | Stockvishy | **Win** | 8 | 1286 → 1318 | 1391 | Raichu, Heatran, Rillaboom, Sneasler | Gengar, Kommo-o, Raichu, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732136775) · [file](replays/battle-gen9championsvgc2026regmd-2732136775.html) · [log](logs/battle-gen9championsvgc2026regmd-2732136775.log) |
| 905 | 2026-12-21 01:10 | pilots erratic | Stockvishy | Loss | 5 | 1356 → 1339 | 1400 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Raichu, Dragapult, Scizor, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732137007-ead4esw2rmt8oj0g8ba3hu68ph4sa0rpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137007-ead4esw2rmt8oj0g8ba3hu68ph4sa0rpw.log) |
| 906 | 2026-12-21 01:11 | 1.2 minimax | Stockvishy | **Win** | 9 | 1315 → 1339 | 1390 | Sneasler, Salamence, Heatran, Rillaboom | Latias, Incineroar, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137043) · [file](replays/battle-gen9championsvgc2026regmd-2732137043.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137043.log) |
| 907 | 2026-12-21 01:11 | 1.2 minimax | Stockvishy | Loss | 4 | 1330 → 1315 | 1425 | Indeedee-F, Dragonite, Rillaboom, Basculegion | Froslass, Regieleki, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137073) · [file](replays/battle-gen9championsvgc2026regmd-2732137073.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137073.log) |
| 908 | 2026-12-21 01:11 | 1.2 erratic | Stockvishy | **Win** | 5 | 1339 → 1356 | 1292 | Dragonite, Basculegion, Sneasler, Milotic | Gengar, Rillaboom, Regidrago, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137165) · [file](replays/battle-gen9championsvgc2026regmd-2732137165.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137165.log) |
| 909 | 2026-12-21 01:11 | pilots erratic | Stockvishy | **Win** | 4 | 1322 → 1343 | 1345 | Salamence, Rillaboom, Gholdengo, Tyranitar | Regidrago, Primarina, Sneasler, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137255) · [file](replays/battle-gen9championsvgc2026regmd-2732137255.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137255.log) |
| 910 | 2026-12-21 01:11 | pilots erratic | Stockvishy | Loss | 5 | 1339 → 1317 | 1311 | Salamence, Rillaboom, Sneasler, Raichu | Charizard, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137305) · [file](replays/battle-gen9championsvgc2026regmd-2732137305.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137305.log) |
| 911 | 2026-12-21 01:12 | 1.2 minimax | Stockvishy | **Win** | 12 | 1317 → 1339 | 1346 | Tyranitar, Excadrill, Rillaboom, Gholdengo | Latias, Heatran, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137440) · [file](replays/battle-gen9championsvgc2026regmd-2732137440.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137440.log) |
| 912 | 2026-12-21 01:12 | pilots lookahead | Stockvishy | Loss | 7 | 1339 → 1322 | 1392 | Indeedee-F, Rillaboom, Basculegion, Dragonite | Salamence, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732137544) · [file](replays/battle-gen9championsvgc2026regmd-2732137544.html) · [log](logs/battle-gen9championsvgc2026regmd-2732137544.log) |
| 913 | 2026-12-21 01:14 | 1.2 aggressive | Stockvishy | **Win** | 4 | 1337 → 1348 | 1158 | Kingambit, Sneasler | Delphox, Sylveon, Regieleki, Goodra-Hisui | [file](replays/battle-gen9championsvgc2026regmd-2732138055-xu9vccot8949qrn0a0xvgp4vxy17v9lpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138055-xu9vccot8949qrn0a0xvgp4vxy17v9lpw.log) |
| 914 | 2026-12-21 01:14 | 1.2 aggressive | Stockvishy | **Win** | 14 | 1314 → 1337 | 1369 | Regidrago, Gengar, Sneasler, Incineroar | Raichu, Glimmora, Tatsugiri-Droopy, Dondozo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138063) · [file](replays/battle-gen9championsvgc2026regmd-2732138063.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138063.log) |
| 915 | 2026-12-21 01:14 | 1.2 cautious | Stockvishy | **Win** | 6 | 1343 → 1362 | 1331 | Kingambit, Sneasler, Dragonite, Basculegion | Froslass, Kingambit, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138081) · [file](replays/battle-gen9championsvgc2026regmd-2732138081.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138081.log) |
| 916 | 2026-12-21 01:14 | pilots aggressive | Stockvishy | Loss | 6 | 1362 → 1335 | 1231 | Salamence, Rillaboom, Arcanine-Hisui, Kingambit | Whimsicott, Regidrago, Sneasler, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138296) · [file](replays/battle-gen9championsvgc2026regmd-2732138296.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138296.log) |
| 917 | 2026-12-21 01:14 | pilots greedy | Stockvishy | Loss | 5 | 1335 → 1314 | 1317 | Staraptor, Glimmora, Ceruledge, Raichu | Raichu, Kommo-o, Primarina, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138370) · [file](replays/battle-gen9championsvgc2026regmd-2732138370.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138370.log) |
| 918 | 2026-12-21 01:15 | 1.2 greedy | Stockvishy | **Win** | 7 | 1348 → 1371 | 1394 | Annihilape, Raichu, Kingambit, Arcanine-Hisui | Salamence, Sneasler, Basculegion, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138455) · [file](replays/battle-gen9championsvgc2026regmd-2732138455.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138455.log) |
| 919 | 2026-12-21 01:15 | 1.2 lookahead | Stockvishy | **Win** | 8 | 1371 → 1389 | 1342 | Milotic, Dragonite, Basculegion, Rillaboom | Froslass, Kingambit, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138675) · [file](replays/battle-gen9championsvgc2026regmd-2732138675.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138675.log) |
| 920 | 2026-12-21 01:16 | 1.2 cautious | Stockvishy | **Win** | 6 | 1439 → 1453 | 1336 | Dragonite, Basculegion, Milotic, Rillaboom | Raichu, Kingambit, Armarouge, Indeedee-F | [file](replays/battle-gen9championsvgc2026regmd-2732138788-268nhaw8jyvmuge2tnu5l7i7wgf1vr4pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138788-268nhaw8jyvmuge2tnu5l7i7wgf1vr4pw.log) |
| 921 | 2026-12-21 01:16 | 1.2 lookahead | Stockvishy | **Win** | 10 | 1389 → 1415 | 1494 | Rillaboom, Garchomp, Sneasler, Basculegion | Excadrill, Gholdengo, Staraptor, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138802) · [file](replays/battle-gen9championsvgc2026regmd-2732138802.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138802.log) |
| 922 | 2026-12-21 01:16 | pilots minimax | Stockvishy | **Win** | 10 | 1415 → 1439 | 1486 | Indeedee-F, Farigiraf, Kingambit, Dragonite | Blaziken, Farigiraf, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732138897) · [file](replays/battle-gen9championsvgc2026regmd-2732138897.html) · [log](logs/battle-gen9championsvgc2026regmd-2732138897.log) |
| 923 | 2026-12-21 01:17 | 1.2 cautious | Stockvishy | Loss | 8 | 1458 → 1445 | 1594 | Raichu, Sneasler, Rillaboom, Heatran | Froslass, Basculegion, Staraptor, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732139143) · [file](replays/battle-gen9championsvgc2026regmd-2732139143.html) · [log](logs/battle-gen9championsvgc2026regmd-2732139143.log) |
| 924 | 2026-12-21 01:17 | pilots greedy | Stockvishy | Loss | 7 | 1467 → 1440 | 1340 | Rillaboom, Garchomp, Sneasler, Incineroar | Staraptor, Excadrill, Tyranitar, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732139212) · [file](replays/battle-gen9championsvgc2026regmd-2732139212.html) · [log](logs/battle-gen9championsvgc2026regmd-2732139212.log) |
| 925 | 2026-12-21 01:17 | 1.2 minimax | Stockvishy | **Win** | 7 | 1453 → 1469 | 1381 | Floette-Eternal, Rillaboom, Sneasler, Basculegion | Salamence, Sneasler, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732139240) · [file](replays/battle-gen9championsvgc2026regmd-2732139240.html) · [log](logs/battle-gen9championsvgc2026regmd-2732139240.log) |
| 926 | 2026-12-21 01:18 | pilots lookahead | Stockvishy | Loss | 6 | 1469 | 1623 | Indeedee-F, Milotic, Dragonite, Basculegion | Regidrago, Whimsicott, Gardevoir, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732139590.html) · [log](logs/battle-gen9championsvgc2026regmd-2732139590.log) |
| 927 | 2026-12-21 01:18 | 1.2 minimax | Stockvishy | **Win** | 7 | 1443 → 1467 | 1525 | Glimmora, Raichu, Kingambit, Staraptor | Tyranitar, Excadrill, Milotic, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732139723) · [file](replays/battle-gen9championsvgc2026regmd-2732139723.html) · [log](logs/battle-gen9championsvgc2026regmd-2732139723.log) |
| 928 | 2026-12-21 01:19 | pilots erratic | Stockvishy | Loss | 6 | 1445 → 1428 | 1502 | Salamence, Rillaboom, Sneasler, Gholdengo | Floette-Eternal, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732140084) · [file](replays/battle-gen9championsvgc2026regmd-2732140084.html) · [log](logs/battle-gen9championsvgc2026regmd-2732140084.log) |
| 929 | 2026-12-21 01:20 | 1.2 minimax | Stockvishy | **Win** | 8 | 1428 → 1443 | 1348 | Froslass, Rillaboom, Regieleki, Heatran | Salamence, Rillaboom, Sneasler, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732140196) · [file](replays/battle-gen9championsvgc2026regmd-2732140196.html) · [log](logs/battle-gen9championsvgc2026regmd-2732140196.log) |
| 930 | 2026-12-21 01:21 | pilots erratic | Stockvishy | Loss | 7 | 1426 → 1412 | 1492 | Salamence, Rillaboom, Raichu, Kingambit | Excadrill, Staraptor, Tyranitar, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732140524) · [file](replays/battle-gen9championsvgc2026regmd-2732140524.html) · [log](logs/battle-gen9championsvgc2026regmd-2732140524.log) |
| 931 | 2026-12-21 01:21 | 1.2 lookahead | Stockvishy | Loss | 7 | 1354 → 1336 | 1386 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Espeon, Basculegion, Blaziken, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732140547-mcfovedtkb0oarlbgswvt70oqflr0qxpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732140547-mcfovedtkb0oarlbgswvt70oqflr0qxpw.log) |
| 932 | 2026-12-21 01:21 | 1.2 lookahead | Stockvishy | Loss | 4 | 1440 → 1426 | 1540 | Tyranitar, Excadrill, Gholdengo, Rillaboom | Froslass, Basculegion, Sneasler, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732140687) · [file](replays/battle-gen9championsvgc2026regmd-2732140687.html) · [log](logs/battle-gen9championsvgc2026regmd-2732140687.log) |
| 933 | 2026-12-21 01:23 | 1.2 minimax | Stockvishy | Loss | 11 | 1412 → 1398 | 1515 | Rillaboom, Sneasler, Milotic, Basculegion | Metagross, Whimsicott, Regidrago, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141204) · [file](replays/battle-gen9championsvgc2026regmd-2732141204.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141204.log) |
| 934 | 2026-12-21 01:23 | 1.2 lookahead | Stockvishy | **Win** | 10 | 1319 → 1344 | 1393 | Regieleki, Garchomp, Froslass, Rillaboom | Raichu, Glimmora, Dondozo, Tatsugiri-Droopy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141292) · [file](replays/battle-gen9championsvgc2026regmd-2732141292.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141292.log) |
| 935 | 2026-12-21 01:23 | pilots greedy | Stockvishy | Loss | 6 | 1398 → 1374 | 1322 | Froslass, Rillaboom, Garchomp, Heatran | Sneasler, Gengar, Rillaboom, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141384) · [file](replays/battle-gen9championsvgc2026regmd-2732141384.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141384.log) |
| 936 | 2026-12-21 01:24 | pilots cautious | Stockvishy | Loss | 4 | 1374 → 1354 | 1369 | Incineroar, Rillaboom, Basculegion, Garchomp | Froslass, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141550) · [file](replays/battle-gen9championsvgc2026regmd-2732141550.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141550.log) |
| 937 | 2026-12-21 01:24 | pilots aggressive | Stockvishy | Loss | 6 | 1344 → 1325 | 1360 | Salamence, Rillaboom, Sneasler, Heatran | Kingambit, Raichu, Indeedee-F, Armarouge | [file](replays/battle-gen9championsvgc2026regmd-2732141619-r6gs0qnqk83b6ijifsyrdm5qaax84jppw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141619-r6gs0qnqk83b6ijifsyrdm5qaax84jppw.log) |
| 938 | 2026-12-21 01:25 | pilots lookahead | Stockvishy | Loss | 7 | 1336 → 1319 | 1393 | Salamence, Rillaboom, Sneasler, Primarina | Froslass, Kingambit, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141877) · [file](replays/battle-gen9championsvgc2026regmd-2732141877.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141877.log) |
| 939 | 2026-12-21 01:25 | 1.2 minimax | Stockvishy | **Win** | 11 | 1325 → 1350 | 1415 | Arcanine-Hisui, Milotic, Staraptor, Gholdengo | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732141949) · [file](replays/battle-gen9championsvgc2026regmd-2732141949.html) · [log](logs/battle-gen9championsvgc2026regmd-2732141949.log) |
| 940 | 2026-12-21 01:26 | 1.2 greedy | Stockvishy | Loss | 6 | 1350 → 1329 | 1318 | Milotic, Sneasler, Basculegion, Dragonite | Salamence, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142269) · [file](replays/battle-gen9championsvgc2026regmd-2732142269.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142269.log) |
| 941 | 2026-12-21 01:26 | 1.2 greedy | Stockvishy | **Win** | 4 | 1329 → 1348 | 1311 | Sneasler, Rillaboom, Tyranitar | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142359) · [file](replays/battle-gen9championsvgc2026regmd-2732142359.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142359.log) |
| 942 | 2026-12-21 01:26 | 1.2 aggressive | Stockvishy | **Win** | 4 | 1327 → 1349 | 1368 | Dragonite, Sneasler, Farigiraf | Clefable, Azumarill, Charizard, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142450) · [file](replays/battle-gen9championsvgc2026regmd-2732142450.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142450.log) |
| 943 | 2026-12-21 01:27 | 1.2 cautious | Stockvishy | Loss | 4 | 1348 → 1327 | 1332 | Glimmora, Raichu, Ninetales-Alola, Staraptor | Sneasler, Gengar, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142549) · [file](replays/battle-gen9championsvgc2026regmd-2732142549.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142549.log) |
| 944 | 2026-12-21 01:27 | pilots erratic | Stockvishy | Loss | 8 | 1345 → 1322 | 1290 | Gardevoir, Indeedee-F, Regidrago, Incineroar | Volcarona, Incineroar, Hippowdon, Gengar | [file](replays/battle-gen9championsvgc2026regmd-2732142560-nh9dbko9up9vs66ar3xqkvgs1r822h5pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142560-nh9dbko9up9vs66ar3xqkvgs1r822h5pw.log) |
| 945 | 2026-12-21 01:27 | pilots minimax | Stockvishy | **Win** | 7 | 1349 → 1363 | 1240 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Sneasler, Salamence, Milotic, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142730) · [file](replays/battle-gen9championsvgc2026regmd-2732142730.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142730.log) |
| 946 | 2026-12-21 01:28 | pilots greedy | Stockvishy | **Win** | 5 | 1351 → 1364 | 1226 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Raichu, Gholdengo, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142839) · [file](replays/battle-gen9championsvgc2026regmd-2732142839.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142839.log) |
| 947 | 2026-12-21 01:28 | pilots lookahead | Stockvishy | Loss | 5 | 1363 → 1351 | 1512 | Staraptor, Rillaboom, Arcanine-Hisui, Gholdengo | Incineroar, Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142867) · [file](replays/battle-gen9championsvgc2026regmd-2732142867.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142867.log) |
| 948 | 2026-12-21 01:28 | 1.2 cautious | Stockvishy | Loss | 11 | 1365 → 1345 | 1372 | Rillaboom, Sneasler, Basculegion, Garchomp | Raichu, Glimmora, Dondozo, Tatsugiri-Droopy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732142938) · [file](replays/battle-gen9championsvgc2026regmd-2732142938.html) · [log](logs/battle-gen9championsvgc2026regmd-2732142938.log) |
| 949 | 2026-12-21 01:28 | pilots minimax | Stockvishy | Loss | 6 | 1364 → 1343 | 1355 | Salamence, Rillaboom, Gholdengo, Excadrill | Salamence, Rillaboom, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143062) · [file](replays/battle-gen9championsvgc2026regmd-2732143062.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143062.log) |
| 950 | 2026-12-21 01:29 | pilots greedy | Stockvishy | **Win** | 5 | 1343 → 1365 | 1370 | Salamence, Rillaboom, Gholdengo, Excadrill | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143313) · [file](replays/battle-gen9championsvgc2026regmd-2732143313.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143313.log) |
| 951 | 2026-12-21 01:30 | 1.2 minimax | Stockvishy | **Win** | 7 | 1322 → 1346 | 1399 | Basculegion, Dragonite, Kingambit, Sneasler | Salamence, Incineroar, Rillaboom, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143528) · [file](replays/battle-gen9championsvgc2026regmd-2732143528.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143528.log) |
| 952 | 2026-12-21 01:30 | 1.2 cautious | Stockvishy | Loss | 8 | 1346 → 1331 | 1434 | Raichu, Milotic, Staraptor, Arcanine-Hisui | Heatran, Sneasler, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143647) · [file](replays/battle-gen9championsvgc2026regmd-2732143647.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143647.log) |
| 953 | 2026-12-21 01:31 | pilots lookahead | Stockvishy | Loss | 8 | 1356 → 1336 | 1353 | Rillaboom, Incineroar, Basculegion, Garchomp | Sneasler, Kingambit, Indeedee-F, Garchomp | [file](replays/battle-gen9championsvgc2026regmd-2732143796-cnx0xn051hf1194d6otw144pdwphjxipw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143796-cnx0xn051hf1194d6otw144pdwphjxipw.log) |
| 954 | 2026-12-21 01:31 | 1.2 erratic | Stockvishy | **Win** | 5 | 1331 → 1348 | 1278 | Dragonite, Rillaboom, Milotic | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143874) · [file](replays/battle-gen9championsvgc2026regmd-2732143874.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143874.log) |
| 955 | 2026-12-21 01:31 | 1.2 greedy | Stockvishy | Loss | 8 | 1348 → 1333 | 1433 | Rillaboom, Basculegion, Sneasler, Garchomp | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732143884) · [file](replays/battle-gen9championsvgc2026regmd-2732143884.html) · [log](logs/battle-gen9championsvgc2026regmd-2732143884.log) |
| 956 | 2026-12-21 01:31 | 1.2 erratic | Stockvishy | **Win** | 6 | 1333 → 1356 | 1389 | Farigiraf, Dragonite, Sneasler, Basculegion | Salamence, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144027) · [file](replays/battle-gen9championsvgc2026regmd-2732144027.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144027.log) |
| 957 | 2026-12-21 01:31 | 1.2 greedy | Stockvishy | **Win** | 5 | 1321 → 1341 | 1320 | Farigiraf, Kingambit, Dragonite | Dragapult, Salamence, Sneasler, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144057) · [file](replays/battle-gen9championsvgc2026regmd-2732144057.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144057.log) |
| 958 | 2026-12-21 01:32 | 1.2 erratic | Stockvishy | Loss | 7 | 1336 → 1321 | 1425 | Farigiraf, Sneasler, Dragonite, Basculegion | Salamence, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144223) · [file](replays/battle-gen9championsvgc2026regmd-2732144223.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144223.log) |
| 959 | 2026-12-21 01:32 | 1.2 greedy | Stockvishy | **Win** | 7 | 1325 → 1345 | 1330 | Sneasler, Gengar, Regidrago | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144270) · [file](replays/battle-gen9championsvgc2026regmd-2732144270.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144270.log) |
| 960 | 2026-12-21 01:32 | pilots minimax | Stockvishy | Loss | 6 | 1341 → 1325 | 1382 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Rillaboom, Floette-Eternal, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144426) · [file](replays/battle-gen9championsvgc2026regmd-2732144426.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144426.log) |
| 961 | 2026-12-21 01:33 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1328 → 1344 | 1261 | Sneasler, Heatran, Raichu, Rillaboom | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144583) · [file](replays/battle-gen9championsvgc2026regmd-2732144583.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144583.log) |
| 962 | 2026-12-21 01:33 | pilots cautious | Stockvishy | **Win** | 5 | 1320 → 1344 | 1394 | Staraptor, Ceruledge | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144627) · [file](replays/battle-gen9championsvgc2026regmd-2732144627.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144627.log) |
| 963 | 2026-12-21 01:33 | pilots aggressive | Stockvishy | Loss | 5 | 1345 → 1320 | 1258 | Dragonite, Rillaboom, Sneasler, Indeedee-F | Raichu, Kommo-o, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144661) · [file](replays/battle-gen9championsvgc2026regmd-2732144661.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144661.log) |
| 964 | 2026-12-21 01:33 | pilots minimax | Stockvishy | Loss | 7 | 1344 → 1328 | 1420 | Staraptor, Rillaboom, Gholdengo, Arcanine-Hisui | Salamence, Rillaboom, Basculegion, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144726) · [file](replays/battle-gen9championsvgc2026regmd-2732144726.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144726.log) |
| 965 | 2026-12-21 01:34 | pilots cautious | Stockvishy | Loss | 9 | 1344 → 1319 | 1247 | Salamence, Rillaboom, Heatran, Sneasler | Gholdengo, Sneasler, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144786) · [file](replays/battle-gen9championsvgc2026regmd-2732144786.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144786.log) |
| 966 | 2026-12-21 01:34 | pilots minimax | Stockvishy | **Win** | 6 | 1319 → 1335 | 1240 | Rillaboom, Froslass, Heatran | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732144998) · [file](replays/battle-gen9championsvgc2026regmd-2732144998.html) · [log](logs/battle-gen9championsvgc2026regmd-2732144998.log) |
| 967 | 2026-12-21 01:34 | pilots aggressive | Stockvishy | Loss | 8 | 1361 → 1336 | 1266 | Gardevoir, Indeedee-F, Incineroar, Regidrago | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732145009) · [file](replays/battle-gen9championsvgc2026regmd-2732145009.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145009.log) |
| 968 | 2026-12-21 01:34 | 1.2 minimax | Stockvishy | **Win** | 9 | 1335 → 1361 | 1447 | Farigiraf, Kingambit, Sneasler, Basculegion | Salamence, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732145077) · [file](replays/battle-gen9championsvgc2026regmd-2732145077.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145077.log) |
| 969 | 2026-12-21 01:35 | 1.2 cautious | Stockvishy | **Win** | 8 | 1336 → 1361 | 1423 | Tyranitar, Excadrill, Gholdengo, Rillaboom | Salamence, Sneasler, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732145144) · [file](replays/battle-gen9championsvgc2026regmd-2732145144.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145144.log) |
| 970 | 2026-12-21 01:35 | pilots lookahead | Stockvishy | Loss | 7 | 1361 → 1339 | 1333 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732145306) · [file](replays/battle-gen9championsvgc2026regmd-2732145306.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145306.log) |
| 971 | 2026-12-21 01:35 | 1.2 lookahead | Stockvishy | Loss | 4 | 1355 → 1335 | 1351 | Farigiraf, Dragonite, Sneasler, Basculegion | Kingambit, Armarouge, Indeedee-F, Garchomp | [file](replays/battle-gen9championsvgc2026regmd-2732145401-2nrh9wx7gkc4s8qb5c4bed01qymwfqjpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145401-2nrh9wx7gkc4s8qb5c4bed01qymwfqjpw.log) |
| 972 | 2026-12-21 01:35 | 1.2 greedy | Stockvishy | **Win** | 7 | 1339 → 1355 | 1263 | Dragonite, Sneasler, Kingambit, Basculegion | Archaludon, Grimmsnarl, Charizard, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732145433) · [file](replays/battle-gen9championsvgc2026regmd-2732145433.html) · [log](logs/battle-gen9championsvgc2026regmd-2732145433.log) |
| 973 | 2026-12-21 01:43 | pilots erratic | Stockvishy | **Win** | 7 | 1335 → 1354 | 1321 | Salamence, Rillaboom, Gholdengo, Sneasler | Gengar, Incineroar, Kommo-o, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732147843) · [file](replays/battle-gen9championsvgc2026regmd-2732147843.html) · [log](logs/battle-gen9championsvgc2026regmd-2732147843.log) |
| 974 | 2026-12-21 01:43 | pilots greedy | Stockvishy | Loss | 6 | 1354 → 1329 | 1274 | Salamence, Rillaboom, Heatran, Sneasler | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732147858) · [file](replays/battle-gen9championsvgc2026regmd-2732147858.html) · [log](logs/battle-gen9championsvgc2026regmd-2732147858.log) |
| 975 | 2026-12-21 01:49 | 1.2 lookahead | Stockvishy | **Win** | 8 | 1329 → 1356 | 1448 | Sneasler, Heatran, Rillaboom, Raichu | Raichu, Regidrago, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150119) · [file](replays/battle-gen9championsvgc2026regmd-2732150119.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150119.log) |
| 976 | 2026-12-21 01:50 | 1.2 minimax | Stockvishy | Loss | 10 | 1356 → 1332 | 1286 | Staraptor, Milotic, Rillaboom, Arcanine-Hisui | Salamence, Rillaboom, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150132) · [file](replays/battle-gen9championsvgc2026regmd-2732150132.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150132.log) |
| 977 | 2026-12-21 01:50 | 1.2 aggressive | Stockvishy | **Win** | 9 | 1336 → 1356 | 1333 | Sneasler, Gengar, Regidrago, Incineroar | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150149) · [file](replays/battle-gen9championsvgc2026regmd-2732150149.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150149.log) |
| 978 | 2026-12-21 01:50 | 1.2 aggressive | Stockvishy | **Win** | 9 | 1332 → 1352 | 1330 | Kingambit, Dragonite, Sneasler, Basculegion | Raichu, Incineroar, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150313) · [file](replays/battle-gen9championsvgc2026regmd-2732150313.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150313.log) |
| 979 | 2026-12-21 01:50 | 1.2 greedy | Stockvishy | Loss | 4 | 1352 → 1336 | 1427 | Sneasler, Rillaboom, Excadrill, Salamence | Meowscarada, Indeedee-F, Staraptor, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150408) · [file](replays/battle-gen9championsvgc2026regmd-2732150408.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150408.log) |
| 980 | 2026-12-21 01:50 | pilots greedy | Stockvishy | Loss | 8 | 1335 → 1313 | 1316 | Froslass, Rillaboom, Garchomp, Regieleki | Rillaboom, Sneasler, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150466) · [file](replays/battle-gen9championsvgc2026regmd-2732150466.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150466.log) |
| 981 | 2026-12-21 01:51 | 1.2 minimax | Stockvishy | **Win** | 12 | 1249 → 1278 | 1299 | Tyranitar, Sneasler, Rillaboom, Excadrill | Incineroar, Gengar, Toxapex, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732150564-g6lf4rlj7ysjiifl1b38rq95vla59abpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150564-g6lf4rlj7ysjiifl1b38rq95vla59abpw.log) |
| 982 | 2026-12-21 01:51 | pilots greedy | Stockvishy | Loss | 6 | 1356 → 1335 | 1337 | Dragonite, Rillaboom, Sneasler, Indeedee-F | Gengar, Raichu, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150606) · [file](replays/battle-gen9championsvgc2026regmd-2732150606.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150606.log) |
| 983 | 2026-12-21 01:51 | pilots aggressive | Stockvishy | Loss | 4 | 1313 → 1298 | 1400 | Salamence, Rillaboom, Kingambit, Arcanine-Hisui | Meowscarada, Staraptor, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150701) · [file](replays/battle-gen9championsvgc2026regmd-2732150701.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150701.log) |
| 984 | 2026-12-21 01:51 | pilots greedy | Stockvishy | Loss | 11 | 1298 → 1275 | 1324 | Salamence, Rillaboom, Sneasler, Gholdengo | Rillaboom, Floette-Eternal, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150765) · [file](replays/battle-gen9championsvgc2026regmd-2732150765.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150765.log) |
| 985 | 2026-12-21 01:52 | 1.2 aggressive | Stockvishy | **Win** | 6 | 1250 → 1275 | 1250 | Dragonite, Sneasler, Basculegion, Kingambit | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732150870) · [file](replays/battle-gen9championsvgc2026regmd-2732150870.html) · [log](logs/battle-gen9championsvgc2026regmd-2732150870.log) |
| 986 | 2026-12-21 01:52 | pilots erratic | Stockvishy | Loss | 6 | 1275 → 1250 | 1269 | Rillaboom, Garchomp, Sneasler, Incineroar | Staraptor, Gholdengo, Arcanine-Hisui, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732151095) · [file](replays/battle-gen9championsvgc2026regmd-2732151095.html) · [log](logs/battle-gen9championsvgc2026regmd-2732151095.log) |
| 987 | 2026-12-21 01:53 | pilots aggressive | Stockvishy | Loss | 5 | 1328 → 1307 | 1304 | Indeedee-F, Rillaboom, Dragonite, Basculegion | Espeon, Raichu, Rillaboom, Basculegion | [file](replays/battle-gen9championsvgc2026regmd-2732151235-n8jn5o4rrmujrf1677r8e36fkkukctopw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732151235-n8jn5o4rrmujrf1677r8e36fkkukctopw.log) |
| 988 | 2026-12-21 01:53 | pilots aggressive | Stockvishy | Loss | 6 | 1275 → 1249 | 1264 | Salamence, Rillaboom, Heatran, Sneasler | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732151361) · [file](replays/battle-gen9championsvgc2026regmd-2732151361.html) · [log](logs/battle-gen9championsvgc2026regmd-2732151361.log) |
| 989 | 2026-12-21 01:54 | 1.2 minimax | Stockvishy | **Win** | 4 | 1288 → 1314 | 1306 | Ninetales-Alola, Ceruledge, Kingambit, Staraptor | Ninetales-Alola, Garchomp, Chandelure, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732151604-qhkfexj3yhien4apnataqqyhhe7r9vppw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732151604-qhkfexj3yhien4apnataqqyhhe7r9vppw.log) |
| 990 | 2026-12-21 01:54 | 1.2 aggressive | Stockvishy | **Win** | 7 | 1278 → 1305 | 1301 | Sneasler, Rillaboom, Tyranitar, Gholdengo | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732151817) · [file](replays/battle-gen9championsvgc2026regmd-2732151817.html) · [log](logs/battle-gen9championsvgc2026regmd-2732151817.log) |
| 991 | 2026-12-21 01:55 | pilots greedy | Stockvishy | **Win** | 11 | 1305 → 1328 | 1364 | Farigiraf, Kingambit, Dragonite, Basculegion | Raichu, Kommo-o, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152093) · [file](replays/battle-gen9championsvgc2026regmd-2732152093.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152093.log) |
| 992 | 2026-12-21 01:55 | pilots minimax | Stockvishy | Loss | 7 | 1307 → 1288 | 1317 | Staraptor, Glimmora, Ninetales-Alola, Kingambit | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152158) · [file](replays/battle-gen9championsvgc2026regmd-2732152158.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152158.log) |
| 993 | 2026-12-21 01:56 | 1.2 greedy | Stockvishy | Loss | 7 | 1337 → 1315 | 1304 | Dragonite, Sneasler, Farigiraf, Volcarona | Archaludon, Grimmsnarl, Pelipper, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152297) · [file](replays/battle-gen9championsvgc2026regmd-2732152297.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152297.log) |
| 994 | 2026-12-21 01:56 | 1.2 aggressive | Stockvishy | **Win** | 8 | 1330 → 1349 | 1316 | Froslass, Regieleki, Heatran, Garchomp | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152336) · [file](replays/battle-gen9championsvgc2026regmd-2732152336.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152336.log) |
| 995 | 2026-12-21 01:56 | pilots greedy | Stockvishy | **Win** | 9 | 1314 → 1337 | 1360 | Gardevoir, Incineroar, Regidrago, Sneasler | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152362) · [file](replays/battle-gen9championsvgc2026regmd-2732152362.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152362.log) |
| 996 | 2026-12-21 01:57 | 1.2 minimax | Stockvishy | **Win** | 7 | 1357 → 1367 | 1168 | Farigiraf, Kingambit, Basculegion | Froslass, Rillaboom, Heatran, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732152591-mcslou6blx3cnsp4hl3emuro0fg85jlpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152591-mcslou6blx3cnsp4hl3emuro0fg85jlpw.log) |
| 997 | 2026-12-21 01:57 | 1.2 greedy | Stockvishy | **Win** | 5 | 1315 → 1330 | 1234 | Dragonite, Rillaboom, Milotic, Basculegion | Gholdengo, Milotic, Incineroar, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152627) · [file](replays/battle-gen9championsvgc2026regmd-2732152627.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152627.log) |
| 998 | 2026-12-21 01:58 | 1.2 aggressive | Stockvishy | **Win** | 7 | 1349 → 1373 | 1411 | Arcanine-Hisui, Milotic, Staraptor, Rillaboom | Raichu, Regidrago, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152847) · [file](replays/battle-gen9championsvgc2026regmd-2732152847.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152847.log) |
| 999 | 2026-12-21 01:58 | 1.2 aggressive | Stockvishy | **Win** | 5 | 1373 → 1386 | 1251 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Incineroar, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732152867) · [file](replays/battle-gen9championsvgc2026regmd-2732152867.html) · [log](logs/battle-gen9championsvgc2026regmd-2732152867.log) |
| 1000 | 2026-12-21 01:58 | 1.2 aggressive | Stockvishy | Loss | 6 | 1385 → 1357 | 1240 | Annihilape, Raichu, Salamence, Arcanine-Hisui | Sneasler, Whimsicott, Metagross | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732153116) · [file](replays/battle-gen9championsvgc2026regmd-2732153116.html) · [log](logs/battle-gen9championsvgc2026regmd-2732153116.log) |
| 1001 | 2026-12-21 01:59 | pilots aggressive | Stockvishy | Loss | 5 | 1386 → 1362 | 1314 | Rillaboom, Froslass, Heatran, Garchomp | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732153240) · [file](replays/battle-gen9championsvgc2026regmd-2732153240.html) · [log](logs/battle-gen9championsvgc2026regmd-2732153240.log) |
| 1002 | 2026-12-21 02:00 | pilots lookahead | Stockvishy | **Win** | 7 | 1362 → 1385 | 1417 | Indeedee-F, Farigiraf, Dragonite, Kingambit | Indeedee-F, Heatran, Primarina, Runerigus | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732153521) · [file](replays/battle-gen9championsvgc2026regmd-2732153521.html) · [log](logs/battle-gen9championsvgc2026regmd-2732153521.log) |
| 1003 | 2026-12-21 02:00 | 1.2 cautious | Stockvishy | **Win** | 6 | 1367 → 1381 | 1261 | Tyranitar, Excadrill, Gholdengo, Sneasler | Sneasler, Primarina, Altaria, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732153634) · [file](replays/battle-gen9championsvgc2026regmd-2732153634.html) · [log](logs/battle-gen9championsvgc2026regmd-2732153634.log) |
| 1004 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | **Win** | 5 | 1381 → 1399 | 1354 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732154659) · [file](replays/battle-gen9championsvgc2026regmd-2732154659.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154659.log) |
| 1005 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | Loss | 5 | 1394 → 1380 | 1504 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Staraptor, Heatran, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732154675) · [file](replays/battle-gen9championsvgc2026regmd-2732154675.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154675.log) |
| 1006 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | **Win** | 8 | 1399 → 1420 | 1417 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732154692) · [file](replays/battle-gen9championsvgc2026regmd-2732154692.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154692.log) |
| 1007 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | Loss | 6 | 1420 → 1394 | 1305 | Ninetales-Alola, Staraptor, Kingambit, Ceruledge | Aerodactyl, Kingambit, Farigiraf, Sylveon | [file](replays/battle-gen9championsvgc2026regmd-2732154713-awyhpcl6ebiymlnituvlxsmlkr9l9cspw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154713-awyhpcl6ebiymlnituvlxsmlkr9l9cspw.log) |
| 1008 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | **Win** | 6 | 1399 → 1413 | 1270 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Incineroar, Sneasler, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732154810) · [file](replays/battle-gen9championsvgc2026regmd-2732154810.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154810.log) |
| 1009 | 2026-12-21 02:03 | 1.2 greedy | Stockvishy | Loss | 5 | 1413 → 1399 | 1528 | Glimmora, Kingambit, Staraptor, Ceruledge | Latias, Gengar, Floette-Eternal, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732154824) · [file](replays/battle-gen9championsvgc2026regmd-2732154824.html) · [log](logs/battle-gen9championsvgc2026regmd-2732154824.log) |
| 1010 | 2026-12-21 02:11 | 1.2 greedy | Stockvishy | **Win** | 7 | 1380 → 1400 | 1376 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732157416) · [file](replays/battle-gen9championsvgc2026regmd-2732157416.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157416.log) |
| 1011 | 2026-12-21 02:11 | 1.2 greedy | Stockvishy | **Win** | 4 | 1434 → 1450 | 1359 | Glimmora, Staraptor, Kingambit, Ceruledge | Charizard, Sneasler, Basculegion, Rillaboom | [file](replays/battle-gen9championsvgc2026regmd-2732157460-hbns5fsk9fat8ro43jailv0dkypjioepw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157460-hbns5fsk9fat8ro43jailv0dkypjioepw.log) |
| 1012 | 2026-12-21 02:12 | 1.2 greedy | Stockvishy | **Win** | 18 | 1463 → 1469 | 1177 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Heatran, Sneasler, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732157725) · [file](replays/battle-gen9championsvgc2026regmd-2732157725.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157725.log) |
| 1013 | 2026-12-21 02:12 | 1.2 greedy | Stockvishy | **Win** | 5 | 1400 → 1415 | 1305 | Raichu, Kingambit, Staraptor, Ceruledge | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732157822) · [file](replays/battle-gen9championsvgc2026regmd-2732157822.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157822.log) |
| 1014 | 2026-12-21 02:12 | 1.2 greedy | Stockvishy | **Win** | 6 | 1415 → 1434 | 1396 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732157841) · [file](replays/battle-gen9championsvgc2026regmd-2732157841.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157841.log) |
| 1015 | 2026-12-21 02:12 | 1.2 greedy | Stockvishy | Loss | 20 | 1505 → 1474 | 1302 | Ninetales-Alola, Kingambit, Glimmora, Staraptor | Rillaboom, Gengar, Hippowdon, Toxapex | [file](replays/battle-gen9championsvgc2026regmd-2732157858-hl6wghw7a67eh11ji827u94yyk49py7pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157858-hl6wghw7a67eh11ji827u94yyk49py7pw.log) |
| 1016 | 2026-12-21 02:13 | 1.2 greedy | Stockvishy | **Win** | 7 | 1485 → 1505 | 1483 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Raichu, Heatran, Rillaboom, Primarina | [file](replays/battle-gen9championsvgc2026regmd-2732157948-n24e4d3av0y76v9wtuml2vmyqwbvd3ppw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157948-n24e4d3av0y76v9wtuml2vmyqwbvd3ppw.log) |
| 1017 | 2026-12-21 02:13 | 1.2 greedy | Stockvishy | **Win** | 7 | 1469 → 1485 | 1395 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Raichu, Glimmora, Dondozo, Tatsugiri-Droopy | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732157985) · [file](replays/battle-gen9championsvgc2026regmd-2732157985.html) · [log](logs/battle-gen9championsvgc2026regmd-2732157985.log) |
| 1018 | 2026-12-21 02:13 | 1.2 greedy | Stockvishy | **Win** | 7 | 1450 → 1463 | 1328 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732158075) · [file](replays/battle-gen9championsvgc2026regmd-2732158075.html) · [log](logs/battle-gen9championsvgc2026regmd-2732158075.log) |
| 1019 | 2026-12-21 02:19 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1346 → 1326 | 1346 | Staraptor, Raichu, Ceruledge, Glimmora | Floette-Eternal, Sneasler, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732159996) · [file](replays/battle-gen9championsvgc2026regmd-2732159996.html) · [log](logs/battle-gen9championsvgc2026regmd-2732159996.log) |
| 1020 | 2026-12-21 02:19 | pilots greedy | Stockvish 1.0 | **Win** | 8 | 1306 → 1325 | 1285 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Rillaboom, Sneasler, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732160014) · [file](replays/battle-gen9championsvgc2026regmd-2732160014.html) · [log](logs/battle-gen9championsvgc2026regmd-2732160014.log) |
| 1021 | 2026-12-21 02:19 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1326 → 1306 | 1324 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Gholdengo, Milotic, Salamence, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732160034) · [file](replays/battle-gen9championsvgc2026regmd-2732160034.html) · [log](logs/battle-gen9championsvgc2026regmd-2732160034.log) |
| 1022 | 2026-12-21 02:25 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1331 → 1308 | 1279 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162105) · [file](replays/battle-gen9championsvgc2026regmd-2732162105.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162105.log) |
| 1023 | 2026-12-21 02:25 | pilots greedy | Stockvish 1.0 | Loss | 8 | 1347 → 1331 | 1409 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162126) · [file](replays/battle-gen9championsvgc2026regmd-2732162126.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162126.log) |
| 1024 | 2026-12-21 02:26 | pilots greedy | Stockvish 1.0 | **Win** | 5 | 1325 → 1347 | 1365 | Staraptor, Ninetales-Alola, Ceruledge | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162155) · [file](replays/battle-gen9championsvgc2026regmd-2732162155.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162155.log) |
| 1025 | 2026-12-21 02:26 | pilots greedy | Stockvish 1.0 | **Win** | 2 | 1308 → 1320 | 1170 | Staraptor, Ninetales-Alola | Tyranitar, Excadrill, Sinistcha | [file](replays/battle-gen9championsvgc2026regmd-2732162298-uuqrdc9dw8j7wabola9865s535cudalpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162298-uuqrdc9dw8j7wabola9865s535cudalpw.log) |
| 1026 | 2026-12-21 02:26 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1251 → 1237 | 1408 | Staraptor, Ninetales-Alola, Raichu, Glimmora | Regidrago, Sneasler, Heatran, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162313) · [file](replays/battle-gen9championsvgc2026regmd-2732162313.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162313.log) |
| 1027 | 2026-12-21 02:26 | 1.2 greedy | Stockvishy | **Win** | 5 | 1464 → 1483 | 1440 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162454) · [file](replays/battle-gen9championsvgc2026regmd-2732162454.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162454.log) |
| 1028 | 2026-12-21 02:26 | pilots greedy | Stockvish 1.0 | **Win** | 7 | 1300 → 1323 | 1273 | Staraptor, Raichu, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162456) · [file](replays/battle-gen9championsvgc2026regmd-2732162456.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162456.log) |
| 1029 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | Loss | 5 | 1320 → 1300 | 1328 | Staraptor, Glimmora, Ceruledge, Kingambit | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162485) · [file](replays/battle-gen9championsvgc2026regmd-2732162485.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162485.log) |
| 1030 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | Loss | 4 | 1281 → 1251 | 1205 | Staraptor, Kingambit, Glimmora, Ceruledge | Indeedee-F, Hatterene, Torkoal, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732162548-0kxub8td1ooguwhqvwr6rddbjlpq7oopw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162548-0kxub8td1ooguwhqvwr6rddbjlpq7oopw.log) |
| 1031 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | **Win** | 6 | 1188 → 1223 | 1333 | Staraptor, Glimmora, Ninetales-Alola, Kingambit | Volcarona, Hippowdon, Toxapex, Gengar | [file](replays/battle-gen9championsvgc2026regmd-2732162559-x82flixcyhvbtkon9h8sh0h7vlw4o2cpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162559-x82flixcyhvbtkon9h8sh0h7vlw4o2cpw.log) |
| 1032 | 2026-12-21 02:27 | 1.2 greedy | Stockvishy | **Win** | 8 | 1435 → 1459 | 1509 | Glimmora, Raichu, Ceruledge, Kingambit | Heatran, Floette-Eternal, Latias, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162566) · [file](replays/battle-gen9championsvgc2026regmd-2732162566.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162566.log) |
| 1033 | 2026-12-21 02:27 | 1.2 greedy | Stockvishy | Loss | 3 | 1483 → 1456 | 1348 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Raichu, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162621) · [file](replays/battle-gen9championsvgc2026regmd-2732162621.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162621.log) |
| 1034 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | Loss | 5 | 1323 → 1298 | 1225 | Staraptor, Ninetales-Alola, Kingambit, Glimmora | Rillaboom, Floette-Eternal, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162630) · [file](replays/battle-gen9championsvgc2026regmd-2732162630.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162630.log) |
| 1035 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | Loss | 5 | 1237 → 1219 | 1343 | Staraptor, Raichu, Kingambit, Glimmora | Farigiraf, Kingambit, Golurk | [file](replays/battle-gen9championsvgc2026regmd-2732162653-nhmuyrbsragrd0405tfbtprj1xf4yt3pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162653-nhmuyrbsragrd0405tfbtprj1xf4yt3pw.log) |
| 1036 | 2026-12-21 02:27 | 1.2 greedy | Stockvishy | **Win** | 7 | 1450 → 1463 | 1322 | Glimmora, Staraptor, Kingambit, Ceruledge | Sneasler, Heatran, Basculegion, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162760) · [file](replays/battle-gen9championsvgc2026regmd-2732162760.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162760.log) |
| 1037 | 2026-12-21 02:27 | pilots greedy | Stockvish 1.0 | Loss | 4 | 1298 → 1281 | 1421 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162789) · [file](replays/battle-gen9championsvgc2026regmd-2732162789.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162789.log) |
| 1038 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | Loss | 6 | 1456 → 1435 | 1440 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162845) · [file](replays/battle-gen9championsvgc2026regmd-2732162845.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162845.log) |
| 1039 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | Loss | 4 | 1459 → 1435 | 1396 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Kingambit, Primarina, Latios, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162952) · [file](replays/battle-gen9championsvgc2026regmd-2732162952.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162952.log) |
| 1040 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | **Win** | 3 | 1463 → 1490 | 1625 | Glimmora, Raichu, Ninetales-Alola, Kingambit | Excadrill, Staraptor, Tyranitar, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732162971) · [file](replays/battle-gen9championsvgc2026regmd-2732162971.html) · [log](logs/battle-gen9championsvgc2026regmd-2732162971.log) |
| 1041 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | **Win** | 4 | 1459 → 1477 | 1420 | Ninetales-Alola, Glimmora, Raichu | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163010) · [file](replays/battle-gen9championsvgc2026regmd-2732163010.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163010.log) |
| 1042 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | Loss | 6 | 1477 → 1450 | 1356 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Raichu, Heatran, Golisopod, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163064) · [file](replays/battle-gen9championsvgc2026regmd-2732163064.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163064.log) |
| 1043 | 2026-12-21 02:28 | 1.2 greedy | Stockvishy | **Win** | 6 | 1489 → 1505 | 1420 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Sneasler, Salamence, Heatran, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163087) · [file](replays/battle-gen9championsvgc2026regmd-2732163087.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163087.log) |
| 1044 | 2026-12-21 02:29 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1219 → 1188 | 1132 | Staraptor, Glimmora, Kingambit, Raichu | Glimmora, Froslass, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163288) · [file](replays/battle-gen9championsvgc2026regmd-2732163288.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163288.log) |
| 1045 | 2026-12-21 02:29 | 1.2 greedy | Stockvishy | Loss | 8 | 1477 | 1682 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Regidrago, Whimsicott, Heatran, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732163295.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163295.log) |
| 1046 | 2026-12-21 02:29 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1223 → 1192 | 1134 | Staraptor, Raichu, Ceruledge, Glimmora | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163301) · [file](replays/battle-gen9championsvgc2026regmd-2732163301.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163301.log) |
| 1047 | 2026-12-21 02:29 | 1.2 greedy | Stockvishy | **Win** | 7 | 1498 → 1518 | 1504 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Staraptor, Heatran, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163374) · [file](replays/battle-gen9championsvgc2026regmd-2732163374.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163374.log) |
| 1048 | 2026-12-21 02:29 | pilots greedy | Stockvish 1.0 | **Win** | 8 | 1170 → 1202 | 1268 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163405) · [file](replays/battle-gen9championsvgc2026regmd-2732163405.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163405.log) |
| 1049 | 2026-12-21 02:29 | 1.2 greedy | Stockvishy | Loss | 6 | 1490 → 1467 | 1439 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163441) · [file](replays/battle-gen9championsvgc2026regmd-2732163441.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163441.log) |
| 1050 | 2026-12-21 02:29 | 1.2 greedy | Stockvishy | **Win** | 7 | 1434 → 1461 | 1589 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Gholdengo, Tyranitar, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163453) · [file](replays/battle-gen9championsvgc2026regmd-2732163453.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163453.log) |
| 1051 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | **Win** | 5 | 1142 → 1170 | 1186 | Staraptor, Ninetales-Alola | Heatran, Sneasler, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163494) · [file](replays/battle-gen9championsvgc2026regmd-2732163494.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163494.log) |
| 1052 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1163 → 1142 | 1219 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Sneasler, Basculegion, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163515) · [file](replays/battle-gen9championsvgc2026regmd-2732163515.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163515.log) |
| 1053 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | Loss | 5 | 1202 → 1181 | 1261 | Staraptor, Kingambit, Ceruledge, Glimmora | Indeedee-F, Hatterene, Torkoal, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732163532-s0fbnmyhtlpxiljlivpdspqgnus8is3pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163532-s0fbnmyhtlpxiljlivpdspqgnus8is3pw.log) |
| 1054 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | **Win** | 7 | 1125 → 1158 | 1244 | Staraptor, Kingambit | Dondozo, Ninetales-Alola, Tatsugiri, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163550) · [file](replays/battle-gen9championsvgc2026regmd-2732163550.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163550.log) |
| 1055 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | Loss | 4 | 1192 → 1163 | 1138 | Staraptor, Kingambit, Ninetales-Alola, Ceruledge | Rillaboom, Floette-Eternal, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163600) · [file](replays/battle-gen9championsvgc2026regmd-2732163600.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163600.log) |
| 1056 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1158 → 1130 | 1120 | Staraptor, Glimmora, Raichu, Kingambit | Pawmot, Primarina, Farigiraf, Camerupt | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163664) · [file](replays/battle-gen9championsvgc2026regmd-2732163664.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163664.log) |
| 1057 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | Loss | 7 | 1181 → 1154 | 1150 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163707) · [file](replays/battle-gen9championsvgc2026regmd-2732163707.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163707.log) |
| 1058 | 2026-12-21 02:30 | 1.2 greedy | Stockvishy | **Win** | 7 | 1435 → 1456 | 1451 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Sneasler, Incineroar, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163711) · [file](replays/battle-gen9championsvgc2026regmd-2732163711.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163711.log) |
| 1059 | 2026-12-21 02:30 | pilots greedy | Stockvish 1.0 | **Win** | 9 | 1130 → 1166 | 1288 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163760) · [file](replays/battle-gen9championsvgc2026regmd-2732163760.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163760.log) |
| 1060 | 2026-12-21 02:30 | 1.2 greedy | Stockvishy | Loss | 6 | 1456 → 1434 | 1417 | Raichu, Staraptor, Glimmora, Ninetales-Alola | Raichu, Kommo-o, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163763) · [file](replays/battle-gen9championsvgc2026regmd-2732163763.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163763.log) |
| 1061 | 2026-12-21 02:31 | pilots greedy | Stockvish 1.0 | Loss | 5 | 1154 → 1125 | 1093 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Regieleki, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163923) · [file](replays/battle-gen9championsvgc2026regmd-2732163923.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163923.log) |
| 1062 | 2026-12-21 02:31 | 1.2 greedy | Stockvishy | **Win** | 7 | 1461 → 1489 | 1618 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Sneasler, Kingambit, Farigiraf, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163924) · [file](replays/battle-gen9championsvgc2026regmd-2732163924.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163924.log) |
| 1063 | 2026-12-21 02:31 | 1.2 greedy | Stockvishy | Loss | 6 | 1505 → 1480 | 1411 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Sneasler, Incineroar, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732163975) · [file](replays/battle-gen9championsvgc2026regmd-2732163975.html) · [log](logs/battle-gen9championsvgc2026regmd-2732163975.log) |
| 1064 | 2026-12-21 02:31 | 1.2 greedy | Stockvishy | Loss | 6 | 1566 → 1549 | 1551 | Glimmora, Raichu, Kingambit, Staraptor | Tyranitar, Excadrill, Milotic, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164089) · [file](replays/battle-gen9championsvgc2026regmd-2732164089.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164089.log) |
| 1065 | 2026-12-21 02:31 | 1.2 greedy | Stockvishy | **Win** | 3 | 1480 → 1498 | 1440 | Glimmora, Raichu | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164107) · [file](replays/battle-gen9championsvgc2026regmd-2732164107.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164107.log) |
| 1066 | 2026-12-21 02:32 | 1.2 greedy | Stockvishy | **Win** | 6 | 1518 → 1535 | 1458 | Ninetales-Alola, Raichu, Glimmora | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164196) · [file](replays/battle-gen9championsvgc2026regmd-2732164196.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164196.log) |
| 1067 | 2026-12-21 02:32 | 1.2 greedy | Stockvishy | Loss | 9 | 1535 → 1517 | 1571 | Raichu, Kingambit, Ninetales-Alola, Ceruledge | Pelipper, Indeedee-F, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164344) · [file](replays/battle-gen9championsvgc2026regmd-2732164344.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164344.log) |
| 1068 | 2026-12-21 02:32 | 1.2 greedy | Stockvishy | **Win** | 4 | 1573 → 1597 | 1600 | Glimmora, Staraptor, Ninetales-Alola, Kingambit | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164429) · [file](replays/battle-gen9championsvgc2026regmd-2732164429.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164429.log) |
| 1069 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1076 → 1063 | 1225 | Staraptor, Raichu, Glimmora, Ceruledge | Lucario, Rillaboom, Pelipper, Garchomp | [file](replays/battle-gen9championsvgc2026regmd-2732164482-iisrjqlyj961pinmwu354nc7g7msr6npw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164482-iisrjqlyj961pinmwu354nc7g7msr6npw.log) |
| 1070 | 2026-12-21 02:33 | 1.2 greedy | Stockvishy | **Win** | 8 | 1618 → 1630 | 1471 | Glimmora, Ceruledge, Staraptor, Kingambit | Heatran, Froslass, Regieleki, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164487) · [file](replays/battle-gen9championsvgc2026regmd-2732164487.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164487.log) |
| 1071 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | **Win** | 3 | 1063 → 1104 | 1193 | Staraptor, Ninetales-Alola | Aerodactyl, Kingambit, Sneasler, Garchomp | [file](replays/battle-gen9championsvgc2026regmd-2732164504-t2f8pbxynoo0jd9dsfqr0ei0me9klgapw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164504-t2f8pbxynoo0jd9dsfqr0ei0me9klgapw.log) |
| 1072 | 2026-12-21 02:33 | 1.2 greedy | Stockvishy | **Win** | 9 | 1540 → 1566 | 1641 | Ninetales-Alola, Kingambit, Raichu | Flamigo, Regidrago, Primarina, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164550) · [file](replays/battle-gen9championsvgc2026regmd-2732164550.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164550.log) |
| 1073 | 2026-12-21 02:33 | 1.2 greedy | Stockvishy | **Win** | 6 | 1630 → 1638 | 1382 | Ninetales-Alola, Ceruledge, Staraptor | Raichu, Heatran, Golisopod, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164561) · [file](replays/battle-gen9championsvgc2026regmd-2732164561.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164561.log) |
| 1074 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | Loss | 14 | 1148 → 1128 | 1216 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Heatran, Sneasler, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164569) · [file](replays/battle-gen9championsvgc2026regmd-2732164569.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164569.log) |
| 1075 | 2026-12-21 02:33 | 1.2 greedy | Stockvishy | **Win** | 7 | 1517 → 1540 | 1570 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Kingambit, Raichu, Farigiraf, Camerupt | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164581) · [file](replays/battle-gen9championsvgc2026regmd-2732164581.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164581.log) |
| 1076 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | Loss | 8 | 1166 → 1148 | 1259 | Staraptor, Ninetales-Alola, Kingambit, Glimmora | Incineroar, Rillaboom, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164587) · [file](replays/battle-gen9championsvgc2026regmd-2732164587.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164587.log) |
| 1077 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1104 → 1090 | 1272 | Staraptor, Kingambit, Glimmora, Ceruledge | Charizard, Sneasler, Regidrago, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164619) · [file](replays/battle-gen9championsvgc2026regmd-2732164619.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164619.log) |
| 1078 | 2026-12-21 02:33 | pilots greedy | Stockvish 1.0 | Loss | 4 | 1128 → 1100 | 1085 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164671) · [file](replays/battle-gen9championsvgc2026regmd-2732164671.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164671.log) |
| 1079 | 2026-12-21 02:33 | 1.2 greedy | Stockvishy | **Win** | 7 | 1549 → 1573 | 1620 | Ninetales-Alola, Kingambit, Staraptor, Ceruledge | Regidrago, Sneasler, Charizard, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164726) · [file](replays/battle-gen9championsvgc2026regmd-2732164726.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164726.log) |
| 1080 | 2026-12-21 02:34 | 1.2 greedy | Stockvishy | Loss | 7 | 1602 → 1583 | 1619 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164830) · [file](replays/battle-gen9championsvgc2026regmd-2732164830.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164830.log) |
| 1081 | 2026-12-21 02:34 | 1.2 greedy | Stockvishy | **Win** | 9 | 1597 → 1618 | 1615 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Raichu, Gholdengo, Basculegion, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164843) · [file](replays/battle-gen9championsvgc2026regmd-2732164843.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164843.log) |
| 1082 | 2026-12-21 02:34 | pilots greedy | Stockvish 1.0 | **Win** | 4 | 1104 → 1128 | 1089 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Indeedee-F, Latios, Armarouge, Zangoose | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164854) · [file](replays/battle-gen9championsvgc2026regmd-2732164854.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164854.log) |
| 1083 | 2026-12-21 02:34 | pilots greedy | Stockvish 1.0 | Loss | 11 | 1100 → 1076 | 1109 | Staraptor, Glimmora, Kingambit, Ceruledge | Incineroar, Floette-Eternal, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164899) · [file](replays/battle-gen9championsvgc2026regmd-2732164899.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164899.log) |
| 1084 | 2026-12-21 02:34 | pilots greedy | Stockvish 1.0 | **Win** | 7 | 1090 → 1114 | 1051 | Staraptor, Raichu, Glimmora, Kingambit | Rotom-Wash, Aurorus, Froslass, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732164978) · [file](replays/battle-gen9championsvgc2026regmd-2732164978.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164978.log) |
| 1085 | 2026-12-21 02:34 | 1.2 greedy | Stockvishy | Loss | 6 | 1597 | 1769 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Staraptor, Indeedee-F, Heatran, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732164991.html) · [log](logs/battle-gen9championsvgc2026regmd-2732164991.log) |
| 1086 | 2026-12-21 02:34 | 1.2 greedy | Stockvishy | Loss | 6 | 1638 → 1614 | 1570 | Kingambit, Staraptor, Ninetales-Alola, Glimmora | Politoed, Annihilape, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165073) · [file](replays/battle-gen9championsvgc2026regmd-2732165073.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165073.log) |
| 1087 | 2026-12-21 02:35 | 1.2 greedy | Stockvishy | **Win** | 8 | 1702 → 1710 | 1471 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Staraptor, Heatran, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165253) · [file](replays/battle-gen9championsvgc2026regmd-2732165253.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165253.log) |
| 1088 | 2026-12-21 02:35 | pilots greedy | Stockvish 1.0 | Loss | 6 | 1128 → 1104 | 1140 | Staraptor, Raichu, Ninetales-Alola, Glimmora | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165338) · [file](replays/battle-gen9championsvgc2026regmd-2732165338.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165338.log) |
| 1089 | 2026-12-21 02:35 | 1.2 greedy | Stockvishy | Loss | 6 | 1602 | 1777 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Kingambit, Heatran, Basculegion | [file](replays/battle-gen9championsvgc2026regmd-2732165437.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165437.log) |
| 1090 | 2026-12-21 02:35 | 1.2 greedy | Stockvishy | **Win** | 6 | 1583 → 1595 | 1434 | Ninetales-Alola, Ceruledge, Staraptor, Kingambit | Floette-Eternal, Sneasler, Incineroar, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165444) · [file](replays/battle-gen9championsvgc2026regmd-2732165444.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165444.log) |
| 1091 | 2026-12-21 02:36 | 1.2 greedy | Stockvishy | **Win** | 7 | 1595 → 1608 | 1472 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165450) · [file](replays/battle-gen9championsvgc2026regmd-2732165450.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165450.log) |
| 1092 | 2026-12-21 02:36 | 1.2 greedy | Stockvishy | **Win** | 5 | 1618 → 1638 | 1613 | Raichu, Kingambit, Ninetales-Alola, Staraptor | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165559) · [file](replays/battle-gen9championsvgc2026regmd-2732165559.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165559.log) |
| 1093 | 2026-12-21 02:36 | 1.2 greedy | Stockvishy | **Win** | 6 | 1598 → 1618 | 1605 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Sneasler, Kingambit, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165604) · [file](replays/battle-gen9championsvgc2026regmd-2732165604.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165604.log) |
| 1094 | 2026-12-21 02:36 | 1.2 greedy | Stockvishy | **Win** | 5 | 1655 → 1673 | 1627 | Ninetales-Alola, Raichu, Glimmora | Staraptor, Excadrill, Primarina, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165753) · [file](replays/battle-gen9championsvgc2026regmd-2732165753.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165753.log) |
| 1095 | 2026-12-21 02:37 | 1.2 greedy | Stockvishy | **Win** | 8 | 1638 → 1655 | 1585 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Kingambit, Raichu, Farigiraf, Camerupt | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165779) · [file](replays/battle-gen9championsvgc2026regmd-2732165779.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165779.log) |
| 1096 | 2026-12-21 02:37 | 1.2 greedy | Stockvishy | **Win** | 7 | 1618 | 1799 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Whimsicott, Heatran, Regidrago, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732165880.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165880.log) |
| 1097 | 2026-12-21 02:37 | 1.2 greedy | Stockvishy | **Win** | 7 | 1694 → 1707 | 1590 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Gholdengo, Tyranitar, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732165927) · [file](replays/battle-gen9championsvgc2026regmd-2732165927.html) · [log](logs/battle-gen9championsvgc2026regmd-2732165927.log) |
| 1098 | 2026-12-21 02:38 | 1.2 greedy | Stockvishy | Loss | 6 | 1655 | 1833 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Staraptor, Primarina, Regidrago, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732166093.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166093.log) |
| 1099 | 2026-12-21 02:38 | 1.2 greedy | Stockvishy | Loss | 5 | 1723 → 1694 | 1550 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Dondozo, Tatsugiri, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166204) · [file](replays/battle-gen9championsvgc2026regmd-2732166204.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166204.log) |
| 1100 | 2026-12-21 02:38 | 1.2 greedy | Stockvishy | **Win** | 7 | 1716 → 1728 | 1591 | Glimmora, Kingambit, Ninetales-Alola | Pelipper, Grimmsnarl, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166282) · [file](replays/battle-gen9championsvgc2026regmd-2732166282.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166282.log) |
| 1101 | 2026-12-21 02:38 | 1.2 greedy | Stockvishy | **Win** | 8 | 1695 → 1723 | 1843 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Charizard, Farigiraf, Primarina, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166292) · [file](replays/battle-gen9championsvgc2026regmd-2732166292.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166292.log) |
| 1102 | 2026-12-21 02:39 | 1.2 greedy | Stockvishy | Loss | 7 | 1723 | 1819 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Froslass, Basculegion, Heatran, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732166543.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166543.log) |
| 1103 | 2026-12-21 02:39 | 1.2 greedy | Stockvishy | **Win** | 6 | 1720 → 1732 | 1564 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166664) · [file](replays/battle-gen9championsvgc2026regmd-2732166664.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166664.log) |
| 1104 | 2026-12-21 02:39 | 1.2 greedy | Stockvishy | **Win** | 5 | 1707 → 1720 | 1574 | Glimmora, Staraptor, Ceruledge, Kingambit | Charizard, Basculegion, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166676) · [file](replays/battle-gen9championsvgc2026regmd-2732166676.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166676.log) |
| 1105 | 2026-12-21 02:40 | 1.2 greedy | Stockvishy | Loss | 6 | 1714 → 1688 | 1606 | Ninetales-Alola, Raichu, Staraptor, Kingambit | Staraptor, Excadrill, Primarina, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166904) · [file](replays/battle-gen9championsvgc2026regmd-2732166904.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166904.log) |
| 1106 | 2026-12-21 02:40 | 1.2 greedy | Stockvishy | **Win** | 4 | 1676 → 1694 | 1640 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Charizard, Talonflame, Regidrago, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732166928) · [file](replays/battle-gen9championsvgc2026regmd-2732166928.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166928.log) |
| 1107 | 2026-12-21 02:40 | 1.2 greedy | Stockvishy | Loss | 10 | 1716 | 1831 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Whimsicott, Heatran, Staraptor, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732166982.html) · [log](logs/battle-gen9championsvgc2026regmd-2732166982.log) |
| 1108 | 2026-12-21 02:40 | 1.2 greedy | Stockvishy | **Win** | 5 | 1688 → 1716 | 1841 | Ninetales-Alola, Staraptor, Kingambit | Gardevoir, Indeedee-F, Talonflame, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167079) · [file](replays/battle-gen9championsvgc2026regmd-2732167079.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167079.log) |
| 1109 | 2026-12-21 02:41 | 1.2 greedy | Stockvishy | Loss | 3 | 1730 → 1703 | 1575 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167089) · [file](replays/battle-gen9championsvgc2026regmd-2732167089.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167089.log) |
| 1110 | 2026-12-21 02:41 | 1.2 greedy | Stockvishy | **Win** | 7 | 1716 → 1730 | 1606 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Sneasler, Rillaboom, Dondozo, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167250) · [file](replays/battle-gen9championsvgc2026regmd-2732167250.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167250.log) |
| 1111 | 2026-12-21 02:41 | 1.2 greedy | Stockvishy | Loss | 7 | 1714 | 1834 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Froslass, Basculegion, Heatran, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732167377.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167377.log) |
| 1112 | 2026-12-21 02:41 | 1.2 greedy | Stockvishy | Loss | 7 | 1703 → 1676 | 1606 | Ninetales-Alola, Raichu, Staraptor, Ceruledge | Charizard, Sneasler, Indeedee-F, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167386) · [file](replays/battle-gen9championsvgc2026regmd-2732167386.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167386.log) |
| 1113 | 2026-12-21 02:42 | 1.2 greedy | Stockvishy | Loss | 7 | 1682 → 1673 | 1906 | Ninetales-Alola, Kingambit, Staraptor, Ceruledge | Regidrago, Metagross, Indeedee-F, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167482) · [file](replays/battle-gen9championsvgc2026regmd-2732167482.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167482.log) |
| 1114 | 2026-12-21 02:42 | 1.2 greedy | Stockvishy | Loss | 4 | 1688 → 1663 | 1595 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Staraptor, Gholdengo, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167560) · [file](replays/battle-gen9championsvgc2026regmd-2732167560.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167560.log) |
| 1115 | 2026-12-21 02:42 | 1.2 greedy | Stockvishy | **Win** | 8 | 1694 | 1846 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Whimsicott, Heatran, Regidrago, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732167680.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167680.log) |
| 1116 | 2026-12-21 02:42 | 1.2 greedy | Stockvishy | **Win** | 6 | 1673 → 1688 | 1564 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Kingambit, Raichu, Camerupt, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167692) · [file](replays/battle-gen9championsvgc2026regmd-2732167692.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167692.log) |
| 1117 | 2026-12-21 02:43 | 1.2 greedy | Stockvishy | Loss | 5 | 1703 → 1681 | 1662 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167900) · [file](replays/battle-gen9championsvgc2026regmd-2732167900.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167900.log) |
| 1118 | 2026-12-21 02:43 | 1.2 greedy | Stockvishy | **Win** | 4 | 1681 → 1697 | 1624 | Raichu, Kingambit, Staraptor | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167950) · [file](replays/battle-gen9championsvgc2026regmd-2732167950.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167950.log) |
| 1119 | 2026-12-21 02:43 | 1.2 greedy | Stockvishy | Loss | 4 | 1663 | 1794 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Staraptor, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732167968.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167968.log) |
| 1120 | 2026-12-21 02:43 | 1.2 greedy | Stockvishy | **Win** | 6 | 1690 → 1703 | 1571 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732167990) · [file](replays/battle-gen9championsvgc2026regmd-2732167990.html) · [log](logs/battle-gen9championsvgc2026regmd-2732167990.log) |
| 1121 | 2026-12-21 02:44 | 1.2 greedy | Stockvishy | Loss | 7 | 1703 | 1755 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Regidrago, Whimsicott, Heatran, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732168255.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168255.log) |
| 1122 | 2026-12-21 02:44 | 1.2 greedy | Stockvishy | **Win** | 5 | 1603 → 1623 | 1588 | Raichu, Kingambit, Staraptor | Tyranitar, Milotic, Excadrill, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168339) · [file](replays/battle-gen9championsvgc2026regmd-2732168339.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168339.log) |
| 1123 | 2026-12-21 02:45 | 1.2 greedy | Stockvishy | Loss | 4 | 1697 | 1787 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Froslass, Basculegion, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732168493.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168493.log) |
| 1124 | 2026-12-21 02:45 | 1.2 greedy | Stockvishy | Loss | 3 | 1665 → 1658 | 1927 | Ninetales-Alola, Raichu, Ceruledge, Staraptor | Regidrago, Charizard, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168500) · [file](replays/battle-gen9championsvgc2026regmd-2732168500.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168500.log) |
| 1125 | 2026-12-21 02:45 | 1.2 greedy | Stockvishy | Loss | 7 | 1658 → 1634 | 1594 | Glimmora, Ceruledge, Kingambit, Staraptor | Froslass, Heatran, Regieleki, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168544) · [file](replays/battle-gen9championsvgc2026regmd-2732168544.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168544.log) |
| 1126 | 2026-12-21 02:45 | 1.2 greedy | Stockvishy | **Win** | 7 | 1587 → 1607 | 1586 | Glimmora, Staraptor, Ninetales-Alola, Ceruledge | Pelipper, Archaludon, Swampert, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168695) · [file](replays/battle-gen9championsvgc2026regmd-2732168695.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168695.log) |
| 1127 | 2026-12-21 02:45 | 1.2 greedy | Stockvishy | Loss | 5 | 1623 → 1603 | 1618 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Raichu, Volcarona, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168707) · [file](replays/battle-gen9championsvgc2026regmd-2732168707.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168707.log) |
| 1128 | 2026-12-21 02:46 | 1.2 greedy | Stockvishy | Loss | 5 | 1623 | 1807 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Froslass, Basculegion, Heatran, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732168891.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168891.log) |
| 1129 | 2026-12-21 02:46 | 1.2 greedy | Stockvishy | Loss | 6 | 1620 → 1603 | 1672 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Sneasler, Incineroar, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168895) · [file](replays/battle-gen9championsvgc2026regmd-2732168895.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168895.log) |
| 1130 | 2026-12-21 02:46 | 1.2 greedy | Stockvishy | **Win** | 8 | 1623 → 1637 | 1509 | Kingambit, Staraptor, Ninetales-Alola, Glimmora | Politoed, Annihilape, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168932) · [file](replays/battle-gen9championsvgc2026regmd-2732168932.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168932.log) |
| 1131 | 2026-12-21 02:46 | 1.2 greedy | Stockvishy | Loss | 5 | 1641 → 1625 | 1710 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Staraptor, Excadrill, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732168966) · [file](replays/battle-gen9championsvgc2026regmd-2732168966.html) · [log](logs/battle-gen9championsvgc2026regmd-2732168966.log) |
| 1132 | 2026-12-21 02:46 | 1.2 greedy | Stockvishy | **Win** | 6 | 1624 → 1641 | 1575 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Floette-Eternal, Sneasler, Rillaboom, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169012) · [file](replays/battle-gen9championsvgc2026regmd-2732169012.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169012.log) |
| 1133 | 2026-12-21 02:47 | 1.2 greedy | Stockvishy | **Win** | 6 | 1603 → 1620 | 1583 | Raichu, Kingambit, Ninetales-Alola, Staraptor | Tyranitar, Milotic, Excadrill, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169123) · [file](replays/battle-gen9championsvgc2026regmd-2732169123.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169123.log) |
| 1134 | 2026-12-21 02:47 | 1.2 greedy | Stockvishy | Loss | 9 | 1641 | 1768 | Ninetales-Alola, Glimmora, Ceruledge, Raichu | Staraptor, Primarina, Heatran, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732169171.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169171.log) |
| 1135 | 2026-12-21 02:47 | 1.2 greedy | Stockvishy | Loss | 5 | 1613 → 1587 | 1510 | Glimmora, Staraptor, Ninetales-Alola, Ceruledge | Armarouge, Indeedee-F, Sneasler, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169361) · [file](replays/battle-gen9championsvgc2026regmd-2732169361.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169361.log) |
| 1136 | 2026-12-21 02:48 | 1.2 greedy | Stockvishy | **Win** | 5 | 1607 → 1620 | 1473 | Raichu, Staraptor, Ninetales-Alola, Glimmora | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169477) · [file](replays/battle-gen9championsvgc2026regmd-2732169477.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169477.log) |
| 1137 | 2026-12-21 02:48 | 1.2 greedy | Stockvishy | **Win** | 9 | 1559 → 1575 | 1549 | Glimmora, Kingambit, Ninetales-Alola, Raichu | Swampert, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169752) · [file](replays/battle-gen9championsvgc2026regmd-2732169752.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169752.log) |
| 1138 | 2026-12-21 02:49 | 1.2 greedy | Stockvishy | Loss | 6 | 1620 → 1603 | 1677 | Ninetales-Alola, Staraptor, Ceruledge, Glimmora | Blaziken, Farigiraf, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732169827) · [file](replays/battle-gen9championsvgc2026regmd-2732169827.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169827.log) |
| 1139 | 2026-12-21 02:49 | 1.2 greedy | Stockvishy | Loss | 6 | 1603 | 1743 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Regidrago, Whimsicott, Heatran, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732169915.html) · [log](logs/battle-gen9championsvgc2026regmd-2732169915.log) |
| 1140 | 2026-12-21 02:49 | 1.2 greedy | Stockvishy | Loss | 7 | 1589 → 1567 | 1556 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170004) · [file](replays/battle-gen9championsvgc2026regmd-2732170004.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170004.log) |
| 1141 | 2026-12-21 02:50 | 1.2 greedy | Stockvishy | Loss | 11 | 1567 → 1548 | 1589 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Regidrago, Sneasler, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170159) · [file](replays/battle-gen9championsvgc2026regmd-2732170159.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170159.log) |
| 1142 | 2026-12-21 02:50 | 1.2 greedy | Stockvishy | Loss | 11 | 1596 → 1570 | 1496 | Glimmora, Kingambit, Ninetales-Alola, Raichu | Swampert, Venusaur, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170206) · [file](replays/battle-gen9championsvgc2026regmd-2732170206.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170206.log) |
| 1143 | 2026-12-21 02:50 | 1.2 greedy | Stockvishy | **Win** | 4 | 1548 → 1559 | 1389 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Incineroar, Basculegion, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170356) · [file](replays/battle-gen9championsvgc2026regmd-2732170356.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170356.log) |
| 1144 | 2026-12-21 02:51 | 1.2 greedy | Stockvishy | **Win** | 7 | 1575 → 1596 | 1594 | Glimmora, Ceruledge, Kingambit, Staraptor | Froslass, Sneasler, Basculegion, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170546) · [file](replays/battle-gen9championsvgc2026regmd-2732170546.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170546.log) |
| 1145 | 2026-12-21 02:51 | 1.2 greedy | Stockvishy | Loss | 8 | 1573 → 1546 | 1443 | Ninetales-Alola, Kingambit, Ceruledge, Staraptor | Basculegion, Registeel, Floette-Eternal, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732170626) · [file](replays/battle-gen9championsvgc2026regmd-2732170626.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170626.log) |
| 1146 | 2026-12-21 02:51 | 1.2 greedy | Stockvishy | Loss | 9 | 1559 | 1725 | Glimmora, Ceruledge, Kingambit, Staraptor | Froslass, Basculegion, Kingambit, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732170788.html) · [log](logs/battle-gen9championsvgc2026regmd-2732170788.log) |
| 1147 | 2026-12-21 02:52 | 1.2 greedy | Stockvishy | **Win** | 12 | 1560 → 1573 | 1434 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171023) · [file](replays/battle-gen9championsvgc2026regmd-2732171023.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171023.log) |
| 1148 | 2026-12-21 02:53 | 1.2 greedy | Stockvishy | Loss | 6 | 1546 → 1528 | 1582 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Sneasler, Kingambit, Farigiraf, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171262) · [file](replays/battle-gen9championsvgc2026regmd-2732171262.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171262.log) |
| 1149 | 2026-12-21 02:53 | 1.2 greedy | Stockvishy | **Win** | 6 | 1573 | 1757 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Staraptor, Rillaboom, Heatran, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732171267.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171267.log) |
| 1150 | 2026-12-21 02:53 | 1.2 greedy | Stockvishy | **Win** | 5 | 1528 → 1552 | 1596 | Ninetales-Alola, Kingambit, Glimmora | Gengar, Regidrago, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171391) · [file](replays/battle-gen9championsvgc2026regmd-2732171391.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171391.log) |
| 1151 | 2026-12-21 02:53 | 1.2 greedy | Stockvishy | **Win** | 7 | 1583 → 1597 | 1483 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171407) · [file](replays/battle-gen9championsvgc2026regmd-2732171407.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171407.log) |
| 1152 | 2026-12-21 02:54 | 1.2 greedy | Stockvishy | Loss | 6 | 1650 → 1618 | 1399 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Staraptor, Heatran, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171516) · [file](replays/battle-gen9championsvgc2026regmd-2732171516.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171516.log) |
| 1153 | 2026-12-21 02:54 | 1.2 greedy | Stockvishy | **Win** | 6 | 1552 | 1749 | Ninetales-Alola, Kingambit, Ceruledge, Staraptor | Froslass, Basculegion, Heatran, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732171716.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171716.log) |
| 1154 | 2026-12-21 02:54 | 1.2 greedy | Stockvishy | **Win** | 4 | 1618 → 1631 | 1509 | Glimmora, Staraptor, Ninetales-Alola | Charizard, Swampert, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171778) · [file](replays/battle-gen9championsvgc2026regmd-2732171778.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171778.log) |
| 1155 | 2026-12-21 02:55 | 1.2 greedy | Stockvishy | Loss | 8 | 1627 → 1606 | 1603 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Sneasler, Kingambit, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732171901) · [file](replays/battle-gen9championsvgc2026regmd-2732171901.html) · [log](logs/battle-gen9championsvgc2026regmd-2732171901.log) |
| 1156 | 2026-12-21 02:55 | 1.2 greedy | Stockvishy | **Win** | 8 | 1681 → 1691 | 1490 | Ninetales-Alola, Kingambit, Staraptor, Ceruledge | Floette-Eternal, Registeel, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172059) · [file](replays/battle-gen9championsvgc2026regmd-2732172059.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172059.log) |
| 1157 | 2026-12-21 02:55 | 1.2 greedy | Stockvishy | **Win** | 6 | 1631 → 1657 | 1731 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Charizard, Farigiraf, Primarina, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172063) · [file](replays/battle-gen9championsvgc2026regmd-2732172063.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172063.log) |
| 1158 | 2026-12-21 02:55 | 1.2 greedy | Stockvishy | **Win** | 10 | 1606 | 1747 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Regidrago, Whimsicott, Heatran, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732172084.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172084.log) |
| 1159 | 2026-12-21 02:55 | 1.2 greedy | Stockvishy | **Win** | 6 | 1606 → 1618 | 1449 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Incineroar, Gengar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172101) · [file](replays/battle-gen9championsvgc2026regmd-2732172101.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172101.log) |
| 1160 | 2026-12-21 02:56 | 1.2 greedy | Stockvishy | Loss | 5 | 1618 | 1720 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Whimsicott, Heatran, Staraptor, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732172281.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172281.log) |
| 1161 | 2026-12-21 02:56 | 1.2 greedy | Stockvishy | Loss | 5 | 1671 → 1650 | 1651 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172421) · [file](replays/battle-gen9championsvgc2026regmd-2732172421.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172421.log) |
| 1162 | 2026-12-21 02:57 | 1.2 greedy | Stockvishy | Loss | 6 | 1618 → 1613 | 1973 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Regidrago, Charizard, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172645) · [file](replays/battle-gen9championsvgc2026regmd-2732172645.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172645.log) |
| 1163 | 2026-12-21 02:57 | 1.2 greedy | Stockvishy | Loss | 7 | 1622 → 1608 | 1724 | Ninetales-Alola, Staraptor, Glimmora, Kingambit | Staraptor, Excadrill, Dragapult, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172748) · [file](replays/battle-gen9championsvgc2026regmd-2732172748.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172748.log) |
| 1164 | 2026-12-21 02:57 | 1.2 greedy | Stockvishy | Loss | 7 | 1613 → 1595 | 1654 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Sneasler, Kingambit, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172811) · [file](replays/battle-gen9championsvgc2026regmd-2732172811.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172811.log) |
| 1165 | 2026-12-21 02:58 | 1.2 greedy | Stockvishy | **Win** | 4 | 1595 → 1622 | 1726 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Primarina, Indeedee-F, Sneasler, Armarouge | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172980) · [file](replays/battle-gen9championsvgc2026regmd-2732172980.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172980.log) |
| 1166 | 2026-12-21 02:58 | 1.2 greedy | Stockvishy | Loss | 5 | 1636 → 1609 | 1467 | Kingambit, Ceruledge, Ninetales-Alola, Glimmora | Swampert, Venusaur, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732172982) · [file](replays/battle-gen9championsvgc2026regmd-2732172982.html) · [log](logs/battle-gen9championsvgc2026regmd-2732172982.log) |
| 1167 | 2026-12-21 02:58 | 1.2 greedy | Stockvishy | **Win** | 5 | 1609 → 1636 | 1744 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Regidrago, Incineroar, Raichu, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173129) · [file](replays/battle-gen9championsvgc2026regmd-2732173129.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173129.log) |
| 1168 | 2026-12-21 02:59 | 1.2 greedy | Stockvishy | **Win** | 8 | 1608 → 1632 | 1682 | Ninetales-Alola, Ceruledge, Staraptor, Glimmora | Sneasler, Kingambit, Farigiraf, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173187) · [file](replays/battle-gen9championsvgc2026regmd-2732173187.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173187.log) |
| 1169 | 2026-12-21 02:59 | 1.2 greedy | Stockvishy | Loss | 9 | 1632 → 1609 | 1587 | Ninetales-Alola, Raichu, Glimmora, Staraptor | Salamence, Sneasler, Kingambit, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173220) · [file](replays/battle-gen9championsvgc2026regmd-2732173220.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173220.log) |
| 1170 | 2026-12-21 02:59 | 1.2 greedy | Stockvishy | Loss | 6 | 1609 → 1597 | 1744 | Ninetales-Alola, Glimmora, Kingambit, Ceruledge | Basculegion, Raichu, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173293) · [file](replays/battle-gen9championsvgc2026regmd-2732173293.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173293.log) |
| 1171 | 2026-12-21 02:59 | 1.2 greedy | Stockvishy | **Win** | 5 | 1626 → 1639 | 1501 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Excadrill, Staraptor, Milotic, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173327) · [file](replays/battle-gen9championsvgc2026regmd-2732173327.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173327.log) |
| 1172 | 2026-12-21 03:00 | 1.2 greedy | Stockvishy | **Win** | 8 | 1597 → 1626 | 1717 | Raichu, Kingambit, Glimmora, Ceruledge | Gholdengo, Raichu, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173511) · [file](replays/battle-gen9championsvgc2026regmd-2732173511.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173511.log) |
| 1173 | 2026-12-21 03:00 | 1.2 greedy | Stockvishy | **Win** | 7 | 1668 → 1679 | 1500 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Swampert, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173733) · [file](replays/battle-gen9championsvgc2026regmd-2732173733.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173733.log) |
| 1174 | 2026-12-21 03:01 | 1.2 greedy | Stockvishy | **Win** | 6 | 1639 → 1665 | 1762 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Metagross, Regidrago, Whimsicott, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732173808) · [file](replays/battle-gen9championsvgc2026regmd-2732173808.html) · [log](logs/battle-gen9championsvgc2026regmd-2732173808.log) |
| 1175 | 2026-12-21 03:01 | 1.2 greedy | Stockvishy | **Win** | 6 | 1694 → 1718 | 1760 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Salamence, Sneasler, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174028) · [file](replays/battle-gen9championsvgc2026regmd-2732174028.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174028.log) |
| 1176 | 2026-12-21 03:01 | 1.2 greedy | Stockvishy | Loss | 5 | 1704 → 1686 | 1724 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Archaludon, Sinistcha, Gholdengo, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174052) · [file](replays/battle-gen9championsvgc2026regmd-2732174052.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174052.log) |
| 1177 | 2026-12-21 03:01 | 1.2 greedy | Stockvishy | Loss | 5 | 1686 → 1668 | 1717 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill, Dragapult | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174077) · [file](replays/battle-gen9championsvgc2026regmd-2732174077.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174077.log) |
| 1178 | 2026-12-21 03:01 | 1.2 greedy | Stockvishy | **Win** | 5 | 1665 → 1688 | 1722 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Kingambit, Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174100) · [file](replays/battle-gen9championsvgc2026regmd-2732174100.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174100.log) |
| 1179 | 2026-12-21 03:02 | 1.2 greedy | Stockvishy | **Win** | 12 | 1688 → 1704 | 1624 | Ceruledge, Staraptor, Glimmora, Kingambit | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174184) · [file](replays/battle-gen9championsvgc2026regmd-2732174184.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174184.log) |
| 1180 | 2026-12-21 03:02 | 1.2 greedy | Stockvishy | Loss | 6 | 1718 → 1701 | 1734 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Raichu, Gholdengo, Whimsicott, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174346) · [file](replays/battle-gen9championsvgc2026regmd-2732174346.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174346.log) |
| 1181 | 2026-12-21 03:03 | 1.2 greedy | Stockvishy | **Win** | 7 | 1679 → 1694 | 1593 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Golisopod, Basculegion-F, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174463) · [file](replays/battle-gen9championsvgc2026regmd-2732174463.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174463.log) |
| 1182 | 2026-12-21 03:03 | 1.2 greedy | Stockvishy | **Win** | 8 | 1701 → 1725 | 1752 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Primarina, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174515) · [file](replays/battle-gen9championsvgc2026regmd-2732174515.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174515.log) |
| 1183 | 2026-12-21 03:03 | 1.2 greedy | Stockvishy | Loss | 8 | 1721 → 1693 | 1521 | Glimmora, Raichu, Staraptor, Ninetales-Alola | Pelipper, Grimmsnarl, Swampert, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174775) · [file](replays/battle-gen9championsvgc2026regmd-2732174775.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174775.log) |
| 1184 | 2026-12-21 03:04 | 1.2 greedy | Stockvishy | **Win** | 4 | 1725 → 1736 | 1567 | Ninetales-Alola, Glimmora, Staraptor | Sneasler, Kingambit, Archaludon, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174875) · [file](replays/battle-gen9championsvgc2026regmd-2732174875.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174875.log) |
| 1185 | 2026-12-21 03:04 | 1.2 greedy | Stockvishy | Loss | 6 | 1748 → 1729 | 1745 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Metagross, Sneasler, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732174927) · [file](replays/battle-gen9championsvgc2026regmd-2732174927.html) · [log](logs/battle-gen9championsvgc2026regmd-2732174927.log) |
| 1186 | 2026-12-21 03:04 | 1.2 greedy | Stockvishy | **Win** | 8 | 1736 → 1748 | 1584 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Regidrago, Sneasler, Kingambit, Ninetales-Alola | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175080) · [file](replays/battle-gen9championsvgc2026regmd-2732175080.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175080.log) |
| 1187 | 2026-12-21 03:05 | 1.2 greedy | Stockvishy | Loss | 4 | 1729 → 1721 | 1962 | Ninetales-Alola, Raichu, Kingambit, Ceruledge | Regidrago, Metagross, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175243) · [file](replays/battle-gen9championsvgc2026regmd-2732175243.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175243.log) |
| 1188 | 2026-12-21 03:05 | 1.2 greedy | Stockvishy | **Win** | 9 | 1631 → 1649 | 1542 | Glimmora, Raichu, Kingambit, Staraptor | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175251) · [file](replays/battle-gen9championsvgc2026regmd-2732175251.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175251.log) |
| 1189 | 2026-12-21 03:05 | 1.2 greedy | Stockvishy | Loss | 6 | 1673 → 1659 | 1781 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Archaludon, Sinistcha, Gholdengo, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175324) · [file](replays/battle-gen9championsvgc2026regmd-2732175324.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175324.log) |
| 1190 | 2026-12-21 03:06 | 1.2 greedy | Stockvishy | Loss | 9 | 1693 → 1673 | 1695 | Ninetales-Alola, Raichu, Glimmora, Kingambit | Charizard, Whimsicott, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175515) · [file](replays/battle-gen9championsvgc2026regmd-2732175515.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175515.log) |
| 1191 | 2026-12-21 03:06 | 1.2 greedy | Stockvishy | **Win** | 8 | 1649 → 1675 | 1759 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Kingambit, Sneasler, Charizard, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175540) · [file](replays/battle-gen9championsvgc2026regmd-2732175540.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175540.log) |
| 1192 | 2026-12-21 03:06 | 1.2 greedy | Stockvishy | Loss | 5 | 1647 → 1631 | 1716 | Ninetales-Alola, Raichu, Kingambit, Glimmora | Staraptor, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175561) · [file](replays/battle-gen9championsvgc2026regmd-2732175561.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175561.log) |
| 1193 | 2026-12-21 03:06 | 1.2 greedy | Stockvishy | Loss | 5 | 1649 → 1637 | 1777 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Heatran, Staraptor, Regidrago, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175719) · [file](replays/battle-gen9championsvgc2026regmd-2732175719.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175719.log) |
| 1194 | 2026-12-21 03:06 | 1.2 greedy | Stockvishy | **Win** | 5 | 1645 → 1662 | 1603 | Glimmora, Kingambit, Staraptor, Ninetales-Alola | Charizard, Swampert, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175750) · [file](replays/battle-gen9championsvgc2026regmd-2732175750.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175750.log) |
| 1195 | 2026-12-21 03:07 | 1.2 greedy | Stockvishy | Loss | 5 | 1659 → 1631 | 1512 | Ninetales-Alola, Ceruledge, Staraptor, Raichu | Golisopod, Basculegion-F, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175844) · [file](replays/battle-gen9championsvgc2026regmd-2732175844.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175844.log) |
| 1196 | 2026-12-21 03:07 | 1.2 greedy | Stockvishy | **Win** | 5 | 1637 → 1647 | 1453 | Ninetales-Alola, Raichu, Ceruledge | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732175980) · [file](replays/battle-gen9championsvgc2026regmd-2732175980.html) · [log](logs/battle-gen9championsvgc2026regmd-2732175980.log) |
| 1197 | 2026-12-21 03:08 | 1.2 greedy | Stockvishy | **Win** | 8 | 1622 → 1640 | 1576 | Glimmora, Kingambit, Ninetales-Alola, Raichu | Charizard, Venusaur, Archaludon, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176111) · [file](replays/battle-gen9championsvgc2026regmd-2732176111.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176111.log) |
| 1198 | 2026-12-21 03:08 | 1.2 greedy | Stockvishy | Loss | 8 | 1662 → 1649 | 1800 | Glimmora, Raichu, Ceruledge, Ninetales-Alola | Gengar, Raichu, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176126) · [file](replays/battle-gen9championsvgc2026regmd-2732176126.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176126.log) |
| 1199 | 2026-12-21 03:08 | 1.2 greedy | Stockvishy | **Win** | 4 | 1631 → 1645 | 1522 | Glimmora, Raichu, Ninetales-Alola | Pelipper, Indeedee-F, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176239) · [file](replays/battle-gen9championsvgc2026regmd-2732176239.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176239.log) |
| 1200 | 2026-12-21 03:08 | 1.2 greedy | Stockvishy | **Win** | 9 | 1641 → 1656 | 1577 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Tyranitar, Excadrill, Milotic, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176352) · [file](replays/battle-gen9championsvgc2026regmd-2732176352.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176352.log) |
| 1201 | 2026-12-21 03:08 | 1.2 greedy | Stockvishy | Loss | 5 | 1647 → 1636 | 1809 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Kingambit, Salamence, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176360) · [file](replays/battle-gen9championsvgc2026regmd-2732176360.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176360.log) |
| 1202 | 2026-12-21 03:09 | 1.2 greedy | Stockvishy | Loss | 8 | 1675 → 1647 | 1537 | Raichu, Ceruledge, Kingambit, Glimmora | Golisopod, Basculegion, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176523) · [file](replays/battle-gen9championsvgc2026regmd-2732176523.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176523.log) |
| 1203 | 2026-12-21 03:09 | 1.2 greedy | Stockvishy | Loss | 6 | 1636 → 1622 | 1740 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Primarina, Sneasler, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176620) · [file](replays/battle-gen9championsvgc2026regmd-2732176620.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176620.log) |
| 1204 | 2026-12-21 03:09 | 1.2 greedy | Stockvishy | Loss | 7 | 1652 → 1641 | 1797 | Ceruledge, Staraptor, Kingambit, Glimmora | Latias, Basculegion, Sneasler, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176708) · [file](replays/battle-gen9championsvgc2026regmd-2732176708.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176708.log) |
| 1205 | 2026-12-21 03:09 | 1.2 greedy | Stockvishy | Loss | 6 | 1656 → 1639 | 1716 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176783) · [file](replays/battle-gen9championsvgc2026regmd-2732176783.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176783.log) |
| 1206 | 2026-12-21 03:10 | 1.2 greedy | Stockvishy | **Win** | 6 | 1640 → 1652 | 1498 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Raichu, Kommo-o, Rillaboom, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732176938) · [file](replays/battle-gen9championsvgc2026regmd-2732176938.html) · [log](logs/battle-gen9championsvgc2026regmd-2732176938.log) |
| 1207 | 2026-12-21 03:11 | 1.2 greedy | Stockvishy | Loss | 5 | 1623 → 1598 | 1550 | Glimmora, Raichu, Kingambit, Ninetales-Alola | Excadrill, Milotic, Staraptor, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177163) · [file](replays/battle-gen9championsvgc2026regmd-2732177163.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177163.log) |
| 1208 | 2026-12-21 03:11 | 1.2 greedy | Stockvishy | Loss | 6 | 1639 → 1628 | 1824 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Basculegion, Whimsicott, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177169) · [file](replays/battle-gen9championsvgc2026regmd-2732177169.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177169.log) |
| 1209 | 2026-12-21 03:11 | 1.2 greedy | Stockvishy | **Win** | 7 | 1589 → 1606 | 1529 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Swampert, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177355) · [file](replays/battle-gen9championsvgc2026regmd-2732177355.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177355.log) |
| 1210 | 2026-12-21 03:12 | 1.2 greedy | Stockvishy | Loss | 3 | 1602 → 1593 | 1816 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Heatran, Staraptor, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177476) · [file](replays/battle-gen9championsvgc2026regmd-2732177476.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177476.log) |
| 1211 | 2026-12-21 03:12 | 1.2 greedy | Stockvishy | Loss | 8 | 1628 → 1602 | 1517 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Whimsicott, Glimmora, Metagross, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177522) · [file](replays/battle-gen9championsvgc2026regmd-2732177522.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177522.log) |
| 1212 | 2026-12-21 03:12 | 1.2 greedy | Stockvishy | **Win** | 10 | 1593 → 1623 | 1779 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Charizard, Farigiraf, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177560) · [file](replays/battle-gen9championsvgc2026regmd-2732177560.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177560.log) |
| 1213 | 2026-12-21 03:13 | 1.2 greedy | Stockvishy | **Win** | 6 | 1598 → 1613 | 1506 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Gengar, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177862) · [file](replays/battle-gen9championsvgc2026regmd-2732177862.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177862.log) |
| 1214 | 2026-12-21 03:13 | 1.2 greedy | Stockvishy | Loss | 7 | 1587 → 1563 | 1529 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732177988) · [file](replays/battle-gen9championsvgc2026regmd-2732177988.html) · [log](logs/battle-gen9championsvgc2026regmd-2732177988.log) |
| 1215 | 2026-12-21 03:13 | 1.2 greedy | Stockvishy | Loss | 4 | 1613 → 1589 | 1543 | Glimmora, Ceruledge, Ninetales-Alola, Raichu | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178037) · [file](replays/battle-gen9championsvgc2026regmd-2732178037.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178037.log) |
| 1216 | 2026-12-21 03:14 | 1.2 greedy | Stockvishy | **Win** | 10 | 1584 → 1599 | 1492 | Glimmora, Raichu, Ceruledge, Kingambit | Sneasler, Heatran, Basculegion, Regieleki | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178102) · [file](replays/battle-gen9championsvgc2026regmd-2732178102.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178102.log) |
| 1217 | 2026-12-21 03:14 | 1.2 greedy | Stockvishy | Loss | 8 | 1611 → 1599 | 1759 | Ninetales-Alola, Staraptor, Glimmora, Kingambit | Staraptor, Excadrill, Dragapult, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178187) · [file](replays/battle-gen9championsvgc2026regmd-2732178187.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178187.log) |
| 1218 | 2026-12-21 03:14 | 1.2 greedy | Stockvishy | Loss | 5 | 1597 → 1587 | 1836 | Raichu, Kingambit, Ceruledge, Glimmora | Gholdengo, Raichu, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178198) · [file](replays/battle-gen9championsvgc2026regmd-2732178198.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178198.log) |
| 1219 | 2026-12-21 03:14 | 1.2 greedy | Stockvishy | Loss | 8 | 1606 → 1583 | 1559 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Kingambit, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178265) · [file](replays/battle-gen9championsvgc2026regmd-2732178265.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178265.log) |
| 1220 | 2026-12-21 03:14 | 1.2 greedy | Stockvishy | **Win** | 4 | 1583 → 1597 | 1472 | Ninetales-Alola, Raichu | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178397) · [file](replays/battle-gen9championsvgc2026regmd-2732178397.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178397.log) |
| 1221 | 2026-12-21 03:15 | 1.2 greedy | Stockvishy | **Win** | 8 | 1620 → 1634 | 1531 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178452) · [file](replays/battle-gen9championsvgc2026regmd-2732178452.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178452.log) |
| 1222 | 2026-12-21 03:15 | 1.2 greedy | Stockvishy | **Win** | 8 | 1563 → 1584 | 1583 | Glimmora, Staraptor, Kingambit, Raichu | Golisopod, Basculegion, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178562) · [file](replays/battle-gen9championsvgc2026regmd-2732178562.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178562.log) |
| 1223 | 2026-12-21 03:15 | 1.2 greedy | Stockvishy | **Win** | 3 | 1619 → 1633 | 1537 | Raichu, Kingambit, Ninetales-Alola | Staraptor, Gholdengo, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178691) · [file](replays/battle-gen9championsvgc2026regmd-2732178691.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178691.log) |
| 1224 | 2026-12-21 03:15 | 1.2 greedy | Stockvishy | Loss | 4 | 1621 → 1611 | 1794 | Ninetales-Alola, Raichu, Ceruledge, Kingambit | Metagross, Sneasler, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178709) · [file](replays/battle-gen9championsvgc2026regmd-2732178709.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178709.log) |
| 1225 | 2026-12-21 03:16 | 1.2 greedy | Stockvishy | Loss | 8 | 1633 → 1621 | 1773 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Charizard, Farigiraf, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178775) · [file](replays/battle-gen9championsvgc2026regmd-2732178775.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178775.log) |
| 1226 | 2026-12-21 03:16 | 1.2 greedy | Stockvishy | **Win** | 4 | 1599 → 1619 | 1599 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Kingambit, Raichu, Camerupt, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732178841) · [file](replays/battle-gen9championsvgc2026regmd-2732178841.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178841.log) |
| 1227 | 2026-12-21 03:16 | 1.2 greedy | Stockvishy | Loss | 5 | 1619 | 1677 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Regidrago, Whimsicott, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732178959.html) · [log](logs/battle-gen9championsvgc2026regmd-2732178959.log) |
| 1228 | 2026-12-21 03:16 | 1.2 greedy | Stockvishy | **Win** | 4 | 1635 → 1646 | 1506 | Raichu, Kingambit, Ninetales-Alola | Tyranitar, Excadrill, Milotic, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179014) · [file](replays/battle-gen9championsvgc2026regmd-2732179014.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179014.log) |
| 1229 | 2026-12-21 03:16 | 1.2 greedy | Stockvishy | **Win** | 6 | 1599 → 1620 | 1611 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Kingambit, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179039) · [file](replays/battle-gen9championsvgc2026regmd-2732179039.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179039.log) |
| 1230 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | Loss | 4 | 1618 | 1719 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Staraptor, Primarina, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732179427.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179427.log) |
| 1231 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | **Win** | 9 | 1618 → 1635 | 1579 | Glimmora, Ceruledge, Kingambit, Staraptor | Froslass, Sneasler, Basculegion, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179441) · [file](replays/battle-gen9championsvgc2026regmd-2732179441.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179441.log) |
| 1232 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | Loss | 5 | 1646 → 1635 | 1768 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Gholdengo, Raichu, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179582) · [file](replays/battle-gen9championsvgc2026regmd-2732179582.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179582.log) |
| 1233 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | **Win** | 6 | 1649 → 1675 | 1751 | Ninetales-Alola, Staraptor, Glimmora, Kingambit | Staraptor, Excadrill, Dragapult, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179641) · [file](replays/battle-gen9championsvgc2026regmd-2732179641.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179641.log) |
| 1234 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | **Win** | 7 | 1631 → 1646 | 1550 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Sneasler, Kingambit, Farigiraf, Torkoal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179696) · [file](replays/battle-gen9championsvgc2026regmd-2732179696.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179696.log) |
| 1235 | 2026-12-21 03:18 | 1.2 greedy | Stockvishy | **Win** | 14 | 1631 | 1756 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Regidrago, Whimsicott, Heatran, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732179702.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179702.log) |
| 1236 | 2026-12-21 03:19 | 1.2 greedy | Stockvishy | **Win** | 6 | 1657 → 1668 | 1495 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Incineroar, Froslass, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179814) · [file](replays/battle-gen9championsvgc2026regmd-2732179814.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179814.log) |
| 1237 | 2026-12-21 03:19 | 1.2 greedy | Stockvishy | Loss | 4 | 1635 → 1622 | 1763 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Sneasler, Kingambit, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732179825) · [file](replays/battle-gen9championsvgc2026regmd-2732179825.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179825.log) |
| 1238 | 2026-12-21 03:19 | 1.2 greedy | Stockvishy | Loss | 5 | 1635 | 1745 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Staraptor, Primarina, Regidrago, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732179950.html) · [log](logs/battle-gen9championsvgc2026regmd-2732179950.log) |
| 1239 | 2026-12-21 03:20 | 1.2 greedy | Stockvishy | **Win** | 7 | 1627 → 1656 | 1818 | Ninetales-Alola, Glimmora, Kingambit, Raichu | Archaludon, Sinistcha, Staraptor, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180112) · [file](replays/battle-gen9championsvgc2026regmd-2732180112.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180112.log) |
| 1240 | 2026-12-21 03:20 | 1.2 greedy | Stockvishy | Loss | 6 | 1668 → 1641 | 1547 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180161) · [file](replays/battle-gen9championsvgc2026regmd-2732180161.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180161.log) |
| 1241 | 2026-12-21 03:20 | 1.2 greedy | Stockvishy | Loss | 6 | 1668 | 1736 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Staraptor, Primarina, Heatran, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732180206.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180206.log) |
| 1242 | 2026-12-21 03:21 | 1.2 greedy | Stockvishy | Loss | 11 | 1643 → 1628 | 1797 | Ninetales-Alola, Raichu, Kingambit, Staraptor | Raichu, Gholdengo, Whimsicott, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180454) · [file](replays/battle-gen9championsvgc2026regmd-2732180454.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180454.log) |
| 1243 | 2026-12-21 03:21 | 1.2 greedy | Stockvishy | Loss | 3 | 1627 | 1742 | Ninetales-Alola, Glimmora, Ceruledge, Staraptor | Whimsicott, Heatran, Regidrago, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732180462.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180462.log) |
| 1244 | 2026-12-21 03:21 | 1.2 greedy | Stockvishy | **Win** | 5 | 1642 → 1658 | 1576 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Heatran, Sneasler, Basculegion, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180543) · [file](replays/battle-gen9championsvgc2026regmd-2732180543.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180543.log) |
| 1245 | 2026-12-21 03:21 | 1.2 greedy | Stockvishy | Loss | 5 | 1660 → 1643 | 1707 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180668) · [file](replays/battle-gen9championsvgc2026regmd-2732180668.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180668.log) |
| 1246 | 2026-12-21 03:22 | 1.2 greedy | Stockvishy | **Win** | 7 | 1658 | 1791 | Raichu, Kingambit, Glimmora, Ninetales-Alola | Staraptor, Primarina, Heatran, Regidrago | [file](replays/battle-gen9championsvgc2026regmd-2732180745.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180745.log) |
| 1247 | 2026-12-21 03:22 | 1.2 greedy | Stockvishy | Loss | 8 | 1618 → 1605 | 1786 | Raichu, Ceruledge, Glimmora, Ninetales-Alola | Gengar, Raichu, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180759) · [file](replays/battle-gen9championsvgc2026regmd-2732180759.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180759.log) |
| 1248 | 2026-12-21 03:22 | 1.2 greedy | Stockvishy | Loss | 7 | 1686 → 1660 | 1600 | Glimmora, Staraptor, Ninetales-Alola, Kingambit | Pelipper, Indeedee-F, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180847) · [file](replays/battle-gen9championsvgc2026regmd-2732180847.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180847.log) |
| 1249 | 2026-12-21 03:22 | 1.2 greedy | Stockvishy | Loss | 6 | 1608 → 1595 | 1746 | Glimmora, Staraptor, Kingambit, Ceruledge | Sneasler, Kingambit, Archaludon, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732180938) · [file](replays/battle-gen9championsvgc2026regmd-2732180938.html) · [log](logs/battle-gen9championsvgc2026regmd-2732180938.log) |
| 1250 | 2026-12-21 03:22 | 1.2 greedy | Stockvishy | Loss | 12 | 1660 | 1801 | Ninetales-Alola, Kingambit, Glimmora, Staraptor | Froslass, Basculegion, Heatran, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732181033.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181033.log) |
| 1251 | 2026-12-21 03:23 | 1.2 greedy | Stockvishy | Loss | 11 | 1628 → 1608 | 1612 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Milotic, Staraptor, Raichu, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181062) · [file](replays/battle-gen9championsvgc2026regmd-2732181062.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181062.log) |
| 1252 | 2026-12-21 03:23 | 1.2 greedy | Stockvishy | **Win** | 10 | 1605 → 1634 | 1744 | Ceruledge, Staraptor, Kingambit | Latias, Basculegion, Kingambit, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181207) · [file](replays/battle-gen9championsvgc2026regmd-2732181207.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181207.log) |
| 1253 | 2026-12-21 03:23 | 1.2 greedy | Stockvishy | **Win** | 5 | 1595 → 1618 | 1649 | Ninetales-Alola, Ceruledge, Glimmora | Golisopod, Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181326) · [file](replays/battle-gen9championsvgc2026regmd-2732181326.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181326.log) |
| 1254 | 2026-12-21 03:24 | 1.2 greedy | Stockvishy | **Win** | 12 | 1561 → 1580 | 1543 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Floette-Eternal, Sneasler, Incineroar, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181485) · [file](replays/battle-gen9championsvgc2026regmd-2732181485.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181485.log) |
| 1255 | 2026-12-21 03:24 | 1.2 greedy | Stockvishy | Loss | 6 | 1634 → 1613 | 1613 | Kingambit, Staraptor, Ninetales-Alola, Glimmora | Politoed, Annihilape, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181538) · [file](replays/battle-gen9championsvgc2026regmd-2732181538.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181538.log) |
| 1256 | 2026-12-21 03:24 | 1.2 greedy | Stockvishy | Loss | 7 | 1602 → 1574 | 1448 | Raichu, Kingambit, Ceruledge, Glimmora | Sneasler, Froslass, Basculegion, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181547) · [file](replays/battle-gen9championsvgc2026regmd-2732181547.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181547.log) |
| 1257 | 2026-12-21 03:24 | 1.2 greedy | Stockvishy | Loss | 3 | 1574 → 1561 | 1765 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Heatran, Staraptor, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181659) · [file](replays/battle-gen9championsvgc2026regmd-2732181659.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181659.log) |
| 1258 | 2026-12-21 03:25 | 1.2 greedy | Stockvishy | **Win** | 6 | 1571 → 1599 | 1718 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Basculegion, Sneasler, Incineroar, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181728) · [file](replays/battle-gen9championsvgc2026regmd-2732181728.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181728.log) |
| 1259 | 2026-12-21 03:25 | 1.2 greedy | Stockvishy | **Win** | 6 | 1590 → 1602 | 1436 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Tyranitar, Staraptor, Gholdengo, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181737) · [file](replays/battle-gen9championsvgc2026regmd-2732181737.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181737.log) |
| 1260 | 2026-12-21 03:25 | 1.2 greedy | Stockvishy | Loss | 7 | 1580 → 1564 | 1660 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Kingambit, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732181845) · [file](replays/battle-gen9championsvgc2026regmd-2732181845.html) · [log](logs/battle-gen9championsvgc2026regmd-2732181845.log) |
| 1261 | 2026-12-21 03:26 | 1.2 greedy | Stockvishy | Loss | 4 | 1599 → 1585 | 1708 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Sneasler, Kingambit, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182063) · [file](replays/battle-gen9championsvgc2026regmd-2732182063.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182063.log) |
| 1262 | 2026-12-21 03:26 | 1.2 greedy | Stockvishy | **Win** | 8 | 1564 → 1590 | 1664 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Armarouge, Indeedee-F, Sneasler, Raichu | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182074) · [file](replays/battle-gen9championsvgc2026regmd-2732182074.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182074.log) |
| 1263 | 2026-12-21 03:26 | 1.2 greedy | Stockvishy | Loss | 7 | 1602 → 1572 | 1410 | Raichu, Ceruledge, Staraptor, Glimmora | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182191) · [file](replays/battle-gen9championsvgc2026regmd-2732182191.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182191.log) |
| 1264 | 2026-12-21 03:26 | 1.2 greedy | Stockvishy | Loss | 4 | 1585 → 1571 | 1688 | Ninetales-Alola, Raichu, Staraptor, Glimmora | Staraptor, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182203) · [file](replays/battle-gen9championsvgc2026regmd-2732182203.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182203.log) |
| 1265 | 2026-12-21 03:26 | 1.2 greedy | Stockvishy | **Win** | 6 | 1572 → 1599 | 1695 | Glimmora, Raichu, Kingambit, Staraptor | Grimmsnarl, Archaludon, Farigiraf, Charizard | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182288) · [file](replays/battle-gen9championsvgc2026regmd-2732182288.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182288.log) |
| 1266 | 2026-12-21 03:27 | 1.2 greedy | Stockvishy | **Win** | 8 | 1612 → 1635 | 1664 | Kingambit, Staraptor, Glimmora, Ceruledge | Politoed, Annihilape, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182498) · [file](replays/battle-gen9championsvgc2026regmd-2732182498.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182498.log) |
| 1267 | 2026-12-21 03:27 | 1.2 greedy | Stockvishy | **Win** | 7 | 1599 → 1612 | 1465 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182507) · [file](replays/battle-gen9championsvgc2026regmd-2732182507.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182507.log) |
| 1268 | 2026-12-21 03:28 | 1.2 greedy | Stockvishy | Loss | 5 | 1625 → 1597 | 1488 | Ninetales-Alola, Glimmora, Raichu, Kingambit | Ninetales-Alola, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732182869) · [file](replays/battle-gen9championsvgc2026regmd-2732182869.html) · [log](logs/battle-gen9championsvgc2026regmd-2732182869.log) |
| 1269 | 2026-12-21 03:35 | 1.2 greedy | Stockvishy | Loss | 4 | 1577 → 1564 | 1663 | Ninetales-Alola, Glimmora, Staraptor, Ceruledge | Latias, Kingambit, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185049) · [file](replays/battle-gen9championsvgc2026regmd-2732185049.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185049.log) |
| 1270 | 2026-12-21 03:35 | 1.2 greedy | Stockvishy | Loss | 4 | 1597 → 1577 | 1592 | Glimmora, Raichu, Ninetales-Alola, Ceruledge | Armarouge, Indeedee-F, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185074) · [file](replays/battle-gen9championsvgc2026regmd-2732185074.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185074.log) |
| 1271 | 2026-12-21 03:35 | 1.2 greedy | Stockvishy | Loss | 8 | 1564 → 1552 | 1685 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Basculegion, Whimsicott, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185100) · [file](replays/battle-gen9championsvgc2026regmd-2732185100.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185100.log) |
| 1272 | 2026-12-21 03:36 | 1.2 greedy | Stockvishy | Loss | 7 | 1582 → 1556 | 1469 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Tyranitar, Excadrill, Gholdengo, Staraptor | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185197) · [file](replays/battle-gen9championsvgc2026regmd-2732185197.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185197.log) |
| 1273 | 2026-12-21 03:36 | 1.2 greedy | Stockvishy | **Win** | 6 | 1556 → 1587 | 1704 | Glimmora, Ceruledge, Kingambit, Staraptor | Basculegion, Raichu, Rillaboom, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185392) · [file](replays/battle-gen9championsvgc2026regmd-2732185392.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185392.log) |
| 1274 | 2026-12-21 03:36 | 1.2 greedy | Stockvishy | **Win** | 6 | 1608 → 1620 | 1467 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Tatsugiri, Pawmot, Dondozo, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185511) · [file](replays/battle-gen9championsvgc2026regmd-2732185511.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185511.log) |
| 1275 | 2026-12-21 03:37 | 1.2 greedy | Stockvishy | Loss | 6 | 1620 → 1602 | 1662 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Excadrill, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185545) · [file](replays/battle-gen9championsvgc2026regmd-2732185545.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185545.log) |
| 1276 | 2026-12-21 03:37 | 1.2 greedy | Stockvishy | **Win** | 4 | 1564 | 1750 | Glimmora, Kingambit, Ceruledge, Staraptor | Heatran, Staraptor, Basculegion, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732185550.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185550.log) |
| 1277 | 2026-12-21 03:37 | 1.2 greedy | Stockvishy | **Win** | 11 | 1587 → 1608 | 1625 | Ninetales-Alola, Ceruledge, Kingambit, Staraptor | Kingambit, Sneasler, Incineroar, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185662) · [file](replays/battle-gen9championsvgc2026regmd-2732185662.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185662.log) |
| 1278 | 2026-12-21 03:37 | 1.2 greedy | Stockvishy | Loss | 7 | 1611 → 1596 | 1729 | Ninetales-Alola, Glimmora, Raichu, Ceruledge | Gholdengo, Raichu, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185705) · [file](replays/battle-gen9championsvgc2026regmd-2732185705.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185705.log) |
| 1279 | 2026-12-21 03:38 | 1.2 greedy | Stockvishy | **Win** | 6 | 1602 → 1611 | 1383 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Raichu, Kommo-o, Incineroar, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732185967) · [file](replays/battle-gen9championsvgc2026regmd-2732185967.html) · [log](logs/battle-gen9championsvgc2026regmd-2732185967.log) |
| 1280 | 2026-12-21 03:38 | 1.2 greedy | Stockvishy | **Win** | 4 | 1593 → 1610 | 1522 | Glimmora, Kingambit, Ninetales-Alola | Swampert, Pelipper, Archaludon, Venusaur | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186039) · [file](replays/battle-gen9championsvgc2026regmd-2732186039.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186039.log) |
| 1281 | 2026-12-21 03:38 | 1.2 greedy | Stockvishy | Loss | 9 | 1596 → 1575 | 1577 | Ninetales-Alola, Glimmora, Kingambit, Staraptor | Sneasler, Kingambit, Basculegion, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186123) · [file](replays/battle-gen9championsvgc2026regmd-2732186123.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186123.log) |
| 1282 | 2026-12-21 03:39 | 1.2 greedy | Stockvishy | **Win** | 7 | 1636 → 1649 | 1493 | Ninetales-Alola, Glimmora, Staraptor, Kingambit | Staraptor, Gholdengo, Tyranitar, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186170) · [file](replays/battle-gen9championsvgc2026regmd-2732186170.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186170.log) |
| 1283 | 2026-12-21 03:39 | 1.2 greedy | Stockvishy | **Win** | 14 | 1610 → 1636 | 1735 | Raichu, Kingambit, Ninetales-Alola, Glimmora | Swampert, Gholdengo, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186180) · [file](replays/battle-gen9championsvgc2026regmd-2732186180.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186180.log) |
| 1284 | 2026-12-21 03:39 | 1.2 greedy | Stockvishy | **Win** | 6 | 1575 → 1593 | 1547 | Glimmora, Ceruledge, Kingambit | Sneasler, Heatran, Froslass, Regice | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186210) · [file](replays/battle-gen9championsvgc2026regmd-2732186210.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186210.log) |
| 1285 | 2026-12-21 03:39 | 1.2 greedy | Stockvishy | Loss | 7 | 1618 → 1590 | 1462 | Ninetales-Alola, Raichu, Glimmora, Ceruledge | Sneasler, Regieleki, Regidrago, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732186298) · [file](replays/battle-gen9championsvgc2026regmd-2732186298.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186298.log) |
| 1286 | 2026-12-21 03:39 | 1.2 greedy | Stockvishy | Loss | 6 | 1649 → 1618 | 1425 | Ninetales-Alola, Raichu, Ceruledge, Glimmora | Raichu, Primarina, Rillaboom, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732186444-7m8imbho89x1v00f2ppb0syk9sfav73pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732186444-7m8imbho89x1v00f2ppb0syk9sfav73pw.log) |
| 1287 | 2026-12-21 03:42 | pilots greedy | Stockvishy | Loss | 8 | 1572 → 1557 | 1711 | Staraptor, Glimmora, Ceruledge, Kingambit | Gholdengo, Raichu, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187297) · [file](replays/battle-gen9championsvgc2026regmd-2732187297.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187297.log) |
| 1288 | 2026-12-21 03:42 | pilots greedy | Stockvishy | Loss | 5 | 1590 → 1570 | 1591 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Golisopod, Basculegion-F, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187331) · [file](replays/battle-gen9championsvgc2026regmd-2732187331.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187331.log) |
| 1289 | 2026-12-21 03:42 | pilots greedy | Stockvishy | **Win** | 7 | 1555 → 1572 | 1506 | Staraptor, Raichu, Kingambit, Ceruledge | Froslass, Basculegion, Heatran, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187344) · [file](replays/battle-gen9championsvgc2026regmd-2732187344.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187344.log) |
| 1290 | 2026-12-21 03:42 | pilots greedy | Stockvishy | Loss | 5 | 1570 → 1555 | 1683 | Staraptor, Ninetales-Alola, Kingambit, Ceruledge | Metagross, Sneasler, Indeedee-F, Regidrago | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187368) · [file](replays/battle-gen9championsvgc2026regmd-2732187368.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187368.log) |
| 1291 | 2026-12-21 03:43 | pilots greedy | Stockvishy | Loss | 6 | 1490 → 1473 | 1521 | Staraptor, Raichu, Ninetales-Alola, Glimmora | Charizard, Swampert, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187497) · [file](replays/battle-gen9championsvgc2026regmd-2732187497.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187497.log) |
| 1292 | 2026-12-21 03:43 | pilots greedy | Stockvishy | Loss | 6 | 1541 → 1526 | 1669 | Staraptor, Ninetales-Alola, Raichu, Glimmora | Archaludon, Gholdengo, Pelipper, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187662) · [file](replays/battle-gen9championsvgc2026regmd-2732187662.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187662.log) |
| 1293 | 2026-12-21 03:44 | pilots greedy | Stockvishy | **Win** | 7 | 1454 → 1481 | 1566 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Tyranitar, Excadrill, Gholdengo, Milotic | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187788) · [file](replays/battle-gen9championsvgc2026regmd-2732187788.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187788.log) |
| 1294 | 2026-12-21 03:44 | pilots greedy | Stockvishy | Loss | 5 | 1473 → 1454 | 1488 | Staraptor, Glimmora, Ninetales-Alola, Ceruledge | Raichu, Rillaboom, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732187832-662kpbl5pftbnw2n8prq1gb07o1wlb4pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187832-662kpbl5pftbnw2n8prq1gb07o1wlb4pw.log) |
| 1295 | 2026-12-21 03:44 | pilots greedy | Stockvishy | Loss | 5 | 1526 → 1513 | 1652 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Raichu, Gholdengo, Incineroar, Whimsicott | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187858) · [file](replays/battle-gen9championsvgc2026regmd-2732187858.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187858.log) |
| 1296 | 2026-12-21 03:44 | pilots greedy | Stockvishy | Loss | 4 | 1557 → 1541 | 1625 | Staraptor, Raichu, Kingambit, Glimmora | Whimsicott, Kingambit, Metagross, Glimmora | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732187925) · [file](replays/battle-gen9championsvgc2026regmd-2732187925.html) · [log](logs/battle-gen9championsvgc2026regmd-2732187925.log) |
| 1297 | 2026-12-21 03:45 | pilots greedy | Stockvishy | Loss | 8 | 1513 → 1490 | 1460 | Staraptor, Kingambit, Ceruledge, Glimmora | Froslass, Rillaboom, Sneasler, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188062) · [file](replays/battle-gen9championsvgc2026regmd-2732188062.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188062.log) |
| 1298 | 2026-12-21 03:47 | pilots greedy | Stockvishy | Loss | 5 | 1449 → 1443 | 1691 | Staraptor, Raichu, Glimmora, Ninetales-Alola | Sneasler, Kingambit, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188789) · [file](replays/battle-gen9championsvgc2026regmd-2732188789.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188789.log) |
| 1299 | 2026-12-21 03:47 | pilots greedy | Stockvishy | Loss | 7 | 1425 → 1413 | 1579 | Staraptor, Ninetales-Alola, Raichu, Kingambit | Excadrill, Staraptor, Tyranitar, Gholdengo | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188810) · [file](replays/battle-gen9championsvgc2026regmd-2732188810.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188810.log) |
| 1300 | 2026-12-21 03:47 | pilots greedy | Stockvishy | Loss | 6 | 1481 → 1467 | 1584 | Staraptor, Raichu, Kingambit, Glimmora | Whimsicott, Glimmora, Metagross, Kingambit | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188838) · [file](replays/battle-gen9championsvgc2026regmd-2732188838.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188838.log) |
| 1301 | 2026-12-21 03:47 | pilots greedy | Stockvishy | Loss | 5 | 1467 → 1449 | 1508 | Staraptor, Kingambit, Ceruledge, Glimmora | Froslass, Rillaboom, Sneasler, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188867) · [file](replays/battle-gen9championsvgc2026regmd-2732188867.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188867.log) |
| 1302 | 2026-12-21 03:47 | pilots greedy | Stockvishy | Loss | 4 | 1443 → 1425 | 1482 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Basculegion, Sneasler, Froslass, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732188912) · [file](replays/battle-gen9championsvgc2026regmd-2732188912.html) · [log](logs/battle-gen9championsvgc2026regmd-2732188912.log) |
| 1303 | 2026-12-21 03:50 | pilots greedy | Stockvishy | **Win** | 6 | 1373 → 1393 | 1365 | Staraptor, Ninetales-Alola, Glimmora | Rillaboom, Basculegion, Incineroar, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732189818) · [file](replays/battle-gen9championsvgc2026regmd-2732189818.html) · [log](logs/battle-gen9championsvgc2026regmd-2732189818.log) |
| 1304 | 2026-12-21 03:50 | pilots greedy | Stockvishy | Loss | 7 | 1413 → 1390 | 1356 | Staraptor, Glimmora, Ceruledge, Kingambit | Raichu, Kommo-o, Primarina, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732189858) · [file](replays/battle-gen9championsvgc2026regmd-2732189858.html) · [log](logs/battle-gen9championsvgc2026regmd-2732189858.log) |
| 1305 | 2026-12-21 03:50 | pilots greedy | Stockvishy | Loss | 5 | 1390 → 1373 | 1448 | Staraptor, Ninetales-Alola, Ceruledge, Glimmora | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732189903) · [file](replays/battle-gen9championsvgc2026regmd-2732189903.html) · [log](logs/battle-gen9championsvgc2026regmd-2732189903.log) |
| 1306 | 2026-12-21 03:50 | pilots greedy | Stockvishy | **Win** | 9 | 1412 → 1429 | 1361 | Staraptor, Raichu, Glimmora, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732189967) · [file](replays/battle-gen9championsvgc2026regmd-2732189967.html) · [log](logs/battle-gen9championsvgc2026regmd-2732189967.log) |
| 1307 | 2026-12-21 03:51 | pilots greedy | Stockvishy | Loss | 5 | 1378 → 1353 | 1282 | Staraptor, Ninetales-Alola, Ceruledge, Glimmora | Staraptor, Heatran, Primarina, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732189992) · [file](replays/battle-gen9championsvgc2026regmd-2732189992.html) · [log](logs/battle-gen9championsvgc2026regmd-2732189992.log) |
| 1308 | 2026-12-21 03:51 | pilots greedy | Stockvishy | Loss | 6 | 1393 → 1378 | 1486 | Staraptor, Ninetales-Alola, Kingambit, Raichu | Excadrill, Gholdengo, Staraptor, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190013) · [file](replays/battle-gen9championsvgc2026regmd-2732190013.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190013.log) |
| 1309 | 2026-12-21 03:51 | pilots greedy | Stockvishy | **Win** | 4 | 1396 → 1416 | 1392 | Staraptor, Ceruledge, Glimmora | Whimsicott, Sneasler, Indeedee, Heatran | [file](replays/battle-gen9championsvgc2026regmd-2732190135-cgg6jgvjy5crs6qd91dqyyqkc3ml5x7pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190135-cgg6jgvjy5crs6qd91dqyyqkc3ml5x7pw.log) |
| 1310 | 2026-12-21 03:51 | pilots greedy | Stockvishy | **Win** | 5 | 1380 → 1396 | 1320 | Staraptor, Ninetales-Alola | Rillaboom, Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190294) · [file](replays/battle-gen9championsvgc2026regmd-2732190294.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190294.log) |
| 1311 | 2026-12-21 03:52 | pilots greedy | Stockvishy | **Win** | 6 | 1353 → 1380 | 1477 | Staraptor, Ninetales-Alola, Glimmora | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190344) · [file](replays/battle-gen9championsvgc2026regmd-2732190344.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190344.log) |
| 1312 | 2026-12-21 03:52 | pilots greedy | Stockvishy | Loss | 6 | 1412 → 1395 | 1467 | Staraptor, Glimmora, Ceruledge, Kingambit | Salamence, Heatran, Rillaboom, Sneasler | [file](replays/battle-gen9championsvgc2026regmd-2732190445-ei06dnn9db5agyu7ote8yfh2k5u6kx6pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190445-ei06dnn9db5agyu7ote8yfh2k5u6kx6pw.log) |
| 1313 | 2026-12-21 03:52 | pilots greedy | Stockvishy | **Win** | 7 | 1416 → 1429 | 1292 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Incineroar, Rillaboom, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190483) · [file](replays/battle-gen9championsvgc2026regmd-2732190483.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190483.log) |
| 1314 | 2026-12-21 03:52 | pilots greedy | Stockvishy | Loss | 8 | 1429 → 1412 | 1481 | Staraptor, Ceruledge, Glimmora, Kingambit | Froslass, Rillaboom, Sneasler, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190546) · [file](replays/battle-gen9championsvgc2026regmd-2732190546.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190546.log) |
| 1315 | 2026-12-21 03:53 | pilots greedy | Stockvishy | Loss | 6 | 1445 → 1430 | 1543 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Tyranitar, Milotic, Sinistcha, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190783) · [file](replays/battle-gen9championsvgc2026regmd-2732190783.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190783.log) |
| 1316 | 2026-12-21 03:53 | pilots greedy | Stockvishy | Loss | 4 | 1429 → 1412 | 1488 | Staraptor, Raichu, Kingambit, Ceruledge | Sneasler, Heatran, Froslass | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732190870) · [file](replays/battle-gen9championsvgc2026regmd-2732190870.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190870.log) |
| 1317 | 2026-12-21 03:53 | pilots greedy | Stockvishy | **Win** | 5 | 1427 → 1445 | 1396 | Staraptor, Ceruledge, Kingambit, Glimmora | Indeedee, Froslass, Whimsicott, Staraptor | [file](replays/battle-gen9championsvgc2026regmd-2732190932-0r3j7aciibagd7yp2uil8wgm5k8086ppw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732190932-0r3j7aciibagd7yp2uil8wgm5k8086ppw.log) |
| 1318 | 2026-12-21 03:54 | pilots greedy | Stockvishy | **Win** | 6 | 1395 → 1410 | 1300 | Staraptor, Ninetales-Alola, Ceruledge, Glimmora | Incineroar, Sneasler, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191009) · [file](replays/battle-gen9championsvgc2026regmd-2732191009.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191009.log) |
| 1319 | 2026-12-21 03:54 | pilots greedy | Stockvishy | **Win** | 5 | 1452 → 1477 | 1558 | Staraptor, Raichu, Ninetales-Alola, Kingambit | Tyranitar, Staraptor, Gholdengo, Excadrill | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191018) · [file](replays/battle-gen9championsvgc2026regmd-2732191018.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191018.log) |
| 1320 | 2026-12-21 03:54 | pilots greedy | Stockvishy | **Win** | 9 | 1410 → 1427 | 1359 | Staraptor, Glimmora, Ceruledge, Kingambit | Raichu, Kommo-o, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191139) · [file](replays/battle-gen9championsvgc2026regmd-2732191139.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191139.log) |
| 1321 | 2026-12-21 03:55 | pilots greedy | Stockvishy | Loss | 9 | 1449 → 1421 | 1299 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191280) · [file](replays/battle-gen9championsvgc2026regmd-2732191280.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191280.log) |
| 1322 | 2026-12-21 03:55 | pilots greedy | Stockvishy | **Win** | 7 | 1430 → 1452 | 1469 | Staraptor, Ceruledge, Glimmora, Kingambit | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191391) · [file](replays/battle-gen9championsvgc2026regmd-2732191391.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191391.log) |
| 1323 | 2026-12-21 03:55 | pilots greedy | Stockvishy | Loss | 4 | 1397 → 1373 | 1333 | Staraptor, Kingambit, Glimmora, Ceruledge | Farigiraf, Typhlosion-Hisui, Starmie | [file](replays/battle-gen9championsvgc2026regmd-2732191403-ycyrjpet2pv4noowayoqllkug9cwciqpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191403-ycyrjpet2pv4noowayoqllkug9cwciqpw.log) |
| 1324 | 2026-12-21 03:55 | pilots greedy | Stockvishy | **Win** | 6 | 1203 → 1245 | 1517 | Staraptor, Kingambit | Froslass, Latias, Regieleki, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191426) · [file](replays/battle-gen9championsvgc2026regmd-2732191426.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191426.log) |
| 1325 | 2026-12-21 03:55 | pilots greedy | Stockvishy | Loss | 8 | 1477 → 1449 | 1336 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Incineroar, Basculegion, Floette-Eternal, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191488) · [file](replays/battle-gen9championsvgc2026regmd-2732191488.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191488.log) |
| 1326 | 2026-12-21 03:55 | pilots greedy | Stockvishy | Loss | 6 | 1410 → 1397 | 1550 | Staraptor, Ninetales-Alola, Raichu, Glimmora | Charizard, Swampert, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191511) · [file](replays/battle-gen9championsvgc2026regmd-2732191511.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191511.log) |
| 1327 | 2026-12-21 03:56 | pilots greedy | Stockvishy | Loss | 6 | 1421 → 1407 | 1538 | Staraptor, Ninetales-Alola, Kingambit, Ceruledge | Politoed, Annihilape, Golisopod, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191743) · [file](replays/battle-gen9championsvgc2026regmd-2732191743.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191743.log) |
| 1328 | 2026-12-21 03:56 | pilots greedy | Stockvishy | Loss | 6 | 1407 → 1385 | 1364 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191772) · [file](replays/battle-gen9championsvgc2026regmd-2732191772.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191772.log) |
| 1329 | 2026-12-21 03:56 | pilots greedy | Stockvishy | Loss | 3 | 1352 → 1330 | 1319 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Whimsicott, Terrakion, Metagross, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732191836) · [file](replays/battle-gen9championsvgc2026regmd-2732191836.html) · [log](logs/battle-gen9championsvgc2026regmd-2732191836.log) |
| 1330 | 2026-12-21 03:57 | pilots greedy | Stockvishy | **Win** | 6 | 1385 → 1410 | 1474 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Raichu, Heatran, Regidrago, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192002) · [file](replays/battle-gen9championsvgc2026regmd-2732192002.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192002.log) |
| 1331 | 2026-12-21 03:57 | pilots greedy | Stockvishy | Loss | 6 | 1315 → 1292 | 1260 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192062) · [file](replays/battle-gen9championsvgc2026regmd-2732192062.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192062.log) |
| 1332 | 2026-12-21 03:57 | pilots greedy | Stockvishy | Loss | 6 | 1270 → 1261 | 1538 | Staraptor, Raichu, Ninetales-Alola, Kingambit | Excadrill, Milotic, Sinistcha | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192107) · [file](replays/battle-gen9championsvgc2026regmd-2732192107.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192107.log) |
| 1333 | 2026-12-21 03:57 | pilots greedy | Stockvishy | Loss | 3 | 1330 → 1315 | 1425 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Camerupt, Farigiraf | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192146) · [file](replays/battle-gen9championsvgc2026regmd-2732192146.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192146.log) |
| 1334 | 2026-12-21 03:58 | pilots greedy | Stockvishy | Loss | 6 | 1373 → 1352 | 1355 | Staraptor, Glimmora, Ceruledge, Ninetales-Alola | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192222) · [file](replays/battle-gen9championsvgc2026regmd-2732192222.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192222.log) |
| 1335 | 2026-12-21 03:58 | pilots greedy | Stockvishy | **Win** | 6 | 1261 → 1290 | 1314 | Staraptor, Raichu, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192319) · [file](replays/battle-gen9championsvgc2026regmd-2732192319.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192319.log) |
| 1336 | 2026-12-21 03:58 | pilots greedy | Stockvishy | Loss | 8 | 1292 → 1270 | 1334 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Rillaboom, Basculegion, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192393) · [file](replays/battle-gen9championsvgc2026regmd-2732192393.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192393.log) |
| 1337 | 2026-12-21 03:58 | pilots greedy | Stockvishy | Loss | 9 | 1272 → 1248 | 1288 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192409) · [file](replays/battle-gen9championsvgc2026regmd-2732192409.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192409.log) |
| 1338 | 2026-12-21 03:59 | pilots greedy | Stockvishy | Loss | 5 | 1290 → 1272 | 1390 | Staraptor, Glimmora, Ceruledge, Ninetales-Alola | Raichu, Kommo-o, Incineroar, Primarina | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192695) · [file](replays/battle-gen9championsvgc2026regmd-2732192695.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192695.log) |
| 1339 | 2026-12-21 03:59 | pilots greedy | Stockvishy | Loss | 4 | 1248 → 1217 | 1161 | Staraptor, Raichu, Kingambit, Glimmora | Basculegion-F, Pelipper, Archaludon, Golisopod | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192758) · [file](replays/battle-gen9championsvgc2026regmd-2732192758.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192758.log) |
| 1340 | 2026-12-21 04:00 | pilots greedy | Stockvishy | Loss | 8 | 1199 → 1182 | 1314 | Staraptor, Ceruledge, Glimmora, Kingambit | Salamence, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192856) · [file](replays/battle-gen9championsvgc2026regmd-2732192856.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192856.log) |
| 1341 | 2026-12-21 04:00 | pilots greedy | Stockvishy | Loss | 5 | 1182 → 1159 | 1213 | Staraptor, Raichu, Kingambit, Glimmora | Froslass, Regice, Regieleki, Kingambit | [file](replays/battle-gen9championsvgc2026regmd-2732192886-3s6hhxyo29apevdew657jf8bo47jfbgpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192886-3s6hhxyo29apevdew657jf8bo47jfbgpw.log) |
| 1342 | 2026-12-21 04:00 | pilots greedy | Stockvishy | Loss | 5 | 1217 → 1199 | 1315 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732192925) · [file](replays/battle-gen9championsvgc2026regmd-2732192925.html) · [log](logs/battle-gen9championsvgc2026regmd-2732192925.log) |
| 1343 | 2026-12-21 04:00 | pilots greedy | Stockvishy | Loss | 7 | 1230 → 1203 | 1200 | Staraptor, Ninetales-Alola, Ceruledge, Glimmora | Scizor, Archaludon, Pelipper, Swampert | [file](replays/battle-gen9championsvgc2026regmd-2732193026-7ueu0soqhhd5cw4yv0p53cq2sqhm6g0pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193026-7ueu0soqhhd5cw4yv0p53cq2sqhm6g0pw.log) |
| 1344 | 2026-12-21 04:00 | pilots greedy | Stockvishy | **Win** | 4 | 1159 → 1181 | 1122 | Staraptor, Glimmora, Ceruledge | Sneasler, Whimsicott, Charizard, Indeedee-F | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193044) · [file](replays/battle-gen9championsvgc2026regmd-2732193044.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193044.log) |
| 1345 | 2026-12-21 04:01 | pilots greedy | Stockvishy | **Win** | 8 | 1181 → 1213 | 1279 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193288) · [file](replays/battle-gen9championsvgc2026regmd-2732193288.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193288.log) |
| 1346 | 2026-12-21 04:01 | pilots greedy | Stockvishy | Loss | 13 | 1224 → 1202 | 1268 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193318) · [file](replays/battle-gen9championsvgc2026regmd-2732193318.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193318.log) |
| 1347 | 2026-12-21 04:02 | pilots greedy | Stockvishy | Loss | 8 | 1216 → 1193 | 1244 | Staraptor, Glimmora, Kingambit, Ceruledge | Regice, Froslass, Rillaboom, Regirock | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193404) · [file](replays/battle-gen9championsvgc2026regmd-2732193404.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193404.log) |
| 1348 | 2026-12-21 04:02 | pilots greedy | Stockvishy | **Win** | 7 | 1213 → 1230 | 1100 | Staraptor, Raichu, Glimmora, Kingambit | Floette-Eternal, Incineroar, Sneasler, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193605) · [file](replays/battle-gen9championsvgc2026regmd-2732193605.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193605.log) |
| 1349 | 2026-12-21 04:02 | pilots greedy | Stockvishy | Loss | 7 | 1245 → 1224 | 1308 | Staraptor, Raichu, Ninetales-Alola, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193669) · [file](replays/battle-gen9championsvgc2026regmd-2732193669.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193669.log) |
| 1350 | 2026-12-21 04:03 | pilots greedy | Stockvishy | **Win** | 8 | 1202 → 1232 | 1273 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Charizard, Grimmsnarl, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193710) · [file](replays/battle-gen9championsvgc2026regmd-2732193710.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193710.log) |
| 1351 | 2026-12-21 04:03 | pilots greedy | Stockvishy | **Win** | 13 | 1202 → 1236 | 1316 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Rillaboom, Floette-Eternal, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732193861) · [file](replays/battle-gen9championsvgc2026regmd-2732193861.html) · [log](logs/battle-gen9championsvgc2026regmd-2732193861.log) |
| 1352 | 2026-12-21 04:04 | pilots greedy | Stockvishy | **Win** | 6 | 1232 → 1246 | 1066 | Staraptor, Ninetales-Alola, Kingambit, Ceruledge | Maushold, Staraptor, Excadrill, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194001) · [file](replays/battle-gen9championsvgc2026regmd-2732194001.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194001.log) |
| 1353 | 2026-12-21 04:04 | pilots greedy | Stockvishy | Loss | 13 | 1246 → 1216 | 1176 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Regieleki, Sneasler, Rillaboom, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194085) · [file](replays/battle-gen9championsvgc2026regmd-2732194085.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194085.log) |
| 1354 | 2026-12-21 04:04 | pilots greedy | Stockvishy | Loss | 8 | 1236 → 1216 | 1304 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194124) · [file](replays/battle-gen9championsvgc2026regmd-2732194124.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194124.log) |
| 1355 | 2026-12-21 04:05 | pilots greedy | Stockvishy | Loss | 6 | 1216 → 1202 | 1374 | Staraptor, Glimmora, Ceruledge, Kingambit | Raichu, Kommo-o, Primarina, Incineroar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194277) · [file](replays/battle-gen9championsvgc2026regmd-2732194277.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194277.log) |
| 1356 | 2026-12-21 04:05 | pilots greedy | Stockvishy | Loss | 6 | 1193 → 1171 | 1241 | Staraptor, Kingambit, Glimmora, Ceruledge | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194360) · [file](replays/battle-gen9championsvgc2026regmd-2732194360.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194360.log) |
| 1357 | 2026-12-21 04:05 | pilots greedy | Stockvishy | **Win** | 16 | 1113 → 1146 | 1224 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194384) · [file](replays/battle-gen9championsvgc2026regmd-2732194384.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194384.log) |
| 1358 | 2026-12-21 04:05 | pilots greedy | Stockvishy | Loss | 7 | 1171 → 1155 | 1302 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Incineroar, Rillaboom, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194478) · [file](replays/battle-gen9championsvgc2026regmd-2732194478.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194478.log) |
| 1359 | 2026-12-21 04:05 | pilots greedy | Stockvishy | Loss | 9 | 1128 → 1113 | 1271 | Staraptor, Raichu, Kingambit, Glimmora | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194489) · [file](replays/battle-gen9championsvgc2026regmd-2732194489.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194489.log) |
| 1360 | 2026-12-21 04:06 | pilots greedy | Stockvishy | Loss | 4 | 1166 → 1154 | 1362 | Staraptor, Kingambit, Glimmora, Ceruledge | Typhlosion-Hisui, Farigiraf, Starmie | [file](replays/battle-gen9championsvgc2026regmd-2732194690-dm8j3e3ss4g02ymdfnof9gnis5opptypw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194690-dm8j3e3ss4g02ymdfnof9gnis5opptypw.log) |
| 1361 | 2026-12-21 04:06 | pilots greedy | Stockvishy | Loss | 5 | 1155 → 1128 | 1123 | Staraptor, Raichu, Glimmora, Kingambit | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194701) · [file](replays/battle-gen9championsvgc2026regmd-2732194701.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194701.log) |
| 1362 | 2026-12-21 04:06 | pilots greedy | Stockvishy | **Win** | 2 | 1227 → 1245 | 1130 | Staraptor, Raichu | Lucario, Incineroar, Garchomp | [file](replays/battle-gen9championsvgc2026regmd-2732194806-9geri5d8pyh1d8y4l01lmle6f2903j6pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194806-9geri5d8pyh1d8y4l01lmle6f2903j6pw.log) |
| 1363 | 2026-12-21 04:07 | pilots greedy | Stockvishy | Loss | 5 | 1256 → 1217 | 1031 | Staraptor, Raichu, Glimmora, Ninetales-Alola | Sneasler, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732194968) · [file](replays/battle-gen9championsvgc2026regmd-2732194968.html) · [log](logs/battle-gen9championsvgc2026regmd-2732194968.log) |
| 1364 | 2026-12-21 04:07 | pilots greedy | Stockvishy | **Win** | 5 | 1146 → 1166 | 1080 | Staraptor, Glimmora, Ceruledge, Kingambit | Salamence, Arcanine-Hisui, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195006) · [file](replays/battle-gen9championsvgc2026regmd-2732195006.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195006.log) |
| 1365 | 2026-12-21 04:07 | pilots greedy | Stockvishy | Loss | 7 | 1179 → 1144 | 1034 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Incineroar, Charizard, Venusaur, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195068) · [file](replays/battle-gen9championsvgc2026regmd-2732195068.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195068.log) |
| 1366 | 2026-12-21 04:07 | pilots greedy | Stockvishy | **Win** | 8 | 1154 → 1179 | 1153 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Tyranitar, Excadrill, Gholdengo, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195097) · [file](replays/battle-gen9championsvgc2026regmd-2732195097.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195097.log) |
| 1367 | 2026-12-21 04:08 | pilots greedy | Stockvishy | **Win** | 2 | 1206 → 1227 | 1154 | Staraptor, Kingambit | Greninja, Armarouge, Indeedee-F, Heatran | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195245) · [file](replays/battle-gen9championsvgc2026regmd-2732195245.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195245.log) |
| 1368 | 2026-12-21 04:08 | pilots greedy | Stockvishy | **Win** | 8 | 1152 → 1188 | 1320 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195262) · [file](replays/battle-gen9championsvgc2026regmd-2732195262.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195262.log) |
| 1369 | 2026-12-21 04:08 | pilots greedy | Stockvishy | Loss | 10 | 1245 → 1221 | 1263 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195280) · [file](replays/battle-gen9championsvgc2026regmd-2732195280.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195280.log) |
| 1370 | 2026-12-21 04:08 | pilots greedy | Stockvishy | Loss | 5 | 1144 → 1121 | 1173 | Staraptor, Raichu, Kingambit, Glimmora | Basculegion-F, Pelipper, Archaludon | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195383) · [file](replays/battle-gen9championsvgc2026regmd-2732195383.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195383.log) |
| 1371 | 2026-12-21 04:09 | pilots greedy | Stockvishy | **Win** | 10 | 1121 → 1152 | 1204 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Froslass, Heatran, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195437) · [file](replays/battle-gen9championsvgc2026regmd-2732195437.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195437.log) |
| 1372 | 2026-12-21 04:09 | pilots greedy | Stockvishy | **Win** | 4 | 1188 → 1206 | 1091 | Staraptor, Raichu, Glimmora, Ceruledge | Salamence, Arcanine-Hisui, Rillaboom, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195512) · [file](replays/battle-gen9championsvgc2026regmd-2732195512.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195512.log) |
| 1373 | 2026-12-21 04:09 | pilots greedy | Stockvishy | Loss | 9 | 1151 → 1129 | 1190 | Staraptor, Ninetales-Alola, Glimmora, Raichu | Archaludon, Grimmsnarl, Pelipper, Swampert | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195653) · [file](replays/battle-gen9championsvgc2026regmd-2732195653.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195653.log) |
| 1374 | 2026-12-21 04:09 | pilots greedy | Stockvishy | Loss | 9 | 1181 → 1151 | 1109 | Staraptor, Raichu, Ninetales-Alola, Kingambit | Tyranitar, Orthworm, Sableye, Garchomp | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195700) · [file](replays/battle-gen9championsvgc2026regmd-2732195700.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195700.log) |
| 1375 | 2026-12-21 04:09 | pilots greedy | Stockvishy | **Win** | 6 | 1221 → 1256 | 1365 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Incineroar, Rillaboom, Floette-Eternal, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732195711) · [file](replays/battle-gen9championsvgc2026regmd-2732195711.html) · [log](logs/battle-gen9championsvgc2026regmd-2732195711.log) |
| 1376 | 2026-12-21 04:11 | pilots greedy | Stockvishy | Loss | 8 | 1198 → 1181 | 1315 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196088) · [file](replays/battle-gen9championsvgc2026regmd-2732196088.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196088.log) |
| 1377 | 2026-12-21 04:11 | pilots greedy | Stockvishy | Loss | 6 | 1217 → 1198 | 1300 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196104) · [file](replays/battle-gen9championsvgc2026regmd-2732196104.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196104.log) |
| 1378 | 2026-12-21 04:12 | pilots greedy | Stockvishy | Loss | 7 | 1123 → 1110 | 1313 | Staraptor, Ninetales-Alola, Glimmora, Ceruledge | Rillaboom, Sneasler, Incineroar, Floette-Eternal | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196388) · [file](replays/battle-gen9championsvgc2026regmd-2732196388.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196388.log) |
| 1379 | 2026-12-21 04:12 | pilots greedy | Stockvishy | **Win** | 7 | 1102 → 1127 | 1100 | Raichu, Staraptor, Kingambit, Glimmora | Archaludon, Sneasler, Pelipper, Salamence | [file](replays/battle-gen9championsvgc2026regmd-2732196449-ufgn8jwsrkk1qtx6a70yr8qcjq7r6f4pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196449-ufgn8jwsrkk1qtx6a70yr8qcjq7r6f4pw.log) |
| 1380 | 2026-12-21 04:12 | pilots greedy | Stockvishy | Loss | 5 | 1129 → 1112 | 1245 | Staraptor, Ninetales-Alola, Ceruledge, Kingambit | Regieleki, Sneasler, Heatran, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196458) · [file](replays/battle-gen9championsvgc2026regmd-2732196458.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196458.log) |
| 1381 | 2026-12-21 04:12 | pilots greedy | Stockvishy | **Win** | 6 | 1112 → 1147 | 1258 | Staraptor, Kingambit, Glimmora, Ceruledge | Gholdengo, Milotic, Rillaboom, Salamence | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196497) · [file](replays/battle-gen9championsvgc2026regmd-2732196497.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196497.log) |
| 1382 | 2026-12-21 04:12 | pilots greedy | Stockvishy | Loss | 4 | 1096 → 1075 | 1152 | Staraptor, Ninetales-Alola, Glimmora, Kingambit | Sneasler, Indeedee-F, Floette-Eternal, Armarouge | [file](replays/battle-gen9championsvgc2026regmd-2732196549-v74l25jefxk59vi57nwwbetnpi8jyd8pw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196549-v74l25jefxk59vi57nwwbetnpi8jyd8pw.log) |
| 1383 | 2026-12-21 04:13 | pilots greedy | Stockvishy | Loss | 6 | 1147 → 1123 | 1165 | Staraptor, Raichu, Glimmora, Kingambit | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196628) · [file](replays/battle-gen9championsvgc2026regmd-2732196628.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196628.log) |
| 1384 | 2026-12-21 04:13 | pilots greedy | Stockvishy | **Win** | 2 | 1130 → 1146 | 1000 | Staraptor, Kingambit | Ninetales-Alola, Heatran, Garchomp, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196748) · [file](replays/battle-gen9championsvgc2026regmd-2732196748.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196748.log) |
| 1385 | 2026-12-21 04:13 | pilots greedy | Stockvishy | **Win** | 5 | 1110 → 1130 | 1044 | Staraptor, Ninetales-Alola, Ceruledge | Floette-Eternal, Incineroar, Garchomp, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196826) · [file](replays/battle-gen9championsvgc2026regmd-2732196826.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196826.log) |
| 1386 | 2026-12-21 04:13 | pilots greedy | Stockvishy | Loss | 7 | 1136 → 1102 | 1000 | Staraptor, Kingambit, Ceruledge, Raichu | Staraptor, Maushold, Farigiraf, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732196866) · [file](replays/battle-gen9championsvgc2026regmd-2732196866.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196866.log) |
| 1387 | 2026-12-21 04:13 | pilots greedy | Stockvishy | **Win** | 5 | 1075 → 1102 | 1059 | Staraptor, Ninetales-Alola, Kingambit | Rillaboom, Farigiraf, Regidrago, Chandelure | [file](replays/battle-gen9championsvgc2026regmd-2732196885-u3jc11c82tdu6633y37lei7fd8mvx3opw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732196885-u3jc11c82tdu6633y37lei7fd8mvx3opw.log) |
| 1388 | 2026-12-21 04:14 | pilots greedy | Stockvishy | Loss | 8 | 1137 → 1115 | 1179 | Staraptor, Raichu, Kingambit, Ninetales-Alola | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197117) · [file](replays/battle-gen9championsvgc2026regmd-2732197117.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197117.log) |
| 1389 | 2026-12-21 04:14 | pilots greedy | Stockvishy | Loss | 5 | 1146 → 1119 | 1112 | Staraptor, Glimmora, Raichu, Ceruledge | Salamence, Arcanine-Hisui, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197141) · [file](replays/battle-gen9championsvgc2026regmd-2732197141.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197141.log) |
| 1390 | 2026-12-21 04:14 | pilots greedy | Stockvishy | Loss | 5 | 1119 → 1096 | 1151 | Staraptor, Raichu, Ceruledge, Glimmora | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197203) · [file](replays/battle-gen9championsvgc2026regmd-2732197203.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197203.log) |
| 1391 | 2026-12-21 04:15 | pilots greedy | Stockvishy | Loss | 6 | 1057 → 1038 | 1050 | Staraptor, Kingambit, Glimmora, Ninetales-Alola | Grimmsnarl, Trevenant, Heatran, Tatsugiri | [file](replays/battle-gen9championsvgc2026regmd-2732197334-kxst2fnc2xmc8a652t8g076abjkfx8hpw.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197334-kxst2fnc2xmc8a652t8g076abjkfx8hpw.log) |
| 1392 | 2026-12-21 04:15 | pilots greedy | Stockvishy | Loss | 6 | 1127 → 1105 | 1167 | Staraptor, Raichu, Glimmora, Ceruledge | Salamence, Arcanine-Hisui, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197412) · [file](replays/battle-gen9championsvgc2026regmd-2732197412.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197412.log) |
| 1393 | 2026-12-21 04:15 | pilots greedy | Stockvishy | Loss | 6 | 1105 → 1083 | 1146 | Staraptor, Raichu, Glimmora, Ninetales-Alola | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197421) · [file](replays/battle-gen9championsvgc2026regmd-2732197421.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197421.log) |
| 1394 | 2026-12-21 04:15 | pilots greedy | Stockvishy | **Win** | 4 | 1115 → 1136 | 1057 | Staraptor, Raichu, Kingambit | Absol, Indeedee-F, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197469) · [file](replays/battle-gen9championsvgc2026regmd-2732197469.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197469.log) |
| 1395 | 2026-12-21 04:16 | pilots greedy | Stockvishy | **Win** | 5 | 1083 → 1106 | 1020 | Staraptor, Ninetales-Alola, Kingambit | Excadrill, Gholdengo, Milotic, Tyranitar | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197536) · [file](replays/battle-gen9championsvgc2026regmd-2732197536.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197536.log) |
| 1396 | 2026-12-21 04:16 | pilots greedy | Stockvishy | **Win** | 4 | 1106 → 1137 | 1195 | Staraptor, Glimmora | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197607) · [file](replays/battle-gen9championsvgc2026regmd-2732197607.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197607.log) |
| 1397 | 2026-12-21 04:16 | pilots greedy | Stockvishy | **Win** | 3 | 1038 → 1083 | 1146 | Staraptor, Glimmora, Ceruledge, Kingambit | Talonflame, Tsareena, Lucario, Avalugg-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197719) · [file](replays/battle-gen9championsvgc2026regmd-2732197719.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197719.log) |
| 1398 | 2026-12-21 04:17 | pilots greedy | Stockvishy | Loss | 6 | 1102 → 1080 | 1147 | Staraptor, Raichu, Glimmora, Ceruledge | Salamence, Arcanine-Hisui, Sneasler, Rillaboom | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197819) · [file](replays/battle-gen9championsvgc2026regmd-2732197819.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197819.log) |
| 1399 | 2026-12-21 04:17 | pilots greedy | Stockvishy | **Win** | 6 | 1105 → 1126 | 1046 | Staraptor, Ninetales-Alola, Raichu, Kingambit | Incineroar, Blastoise, Maushold, Basculegion | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732197857) · [file](replays/battle-gen9championsvgc2026regmd-2732197857.html) · [log](logs/battle-gen9championsvgc2026regmd-2732197857.log) |
| 1400 | 2026-12-21 04:18 | pilots greedy | Stockvishy | Loss | 4 | 1080 → 1057 | 1062 | Staraptor, Kingambit, Glimmora, Ceruledge | Metagross, Regidrago, Sneasler | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732198176) · [file](replays/battle-gen9championsvgc2026regmd-2732198176.html) · [log](logs/battle-gen9championsvgc2026regmd-2732198176.log) |
| 1401 | 2026-12-21 04:18 | pilots greedy | Stockvishy | Loss | 7 | 1083 → 1068 | 1210 | Staraptor, Raichu, Glimmora, Kingambit | Charizard, Grimmsnarl, Archaludon, Pelipper | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732198323) · [file](replays/battle-gen9championsvgc2026regmd-2732198323.html) · [log](logs/battle-gen9championsvgc2026regmd-2732198323.log) |
| 1402 | 2026-12-21 04:19 | pilots greedy | Stockvishy | Loss | 3 | 1126 → 1101 | 1128 | Staraptor, Ninetales-Alola, Glimmora, Raichu | Gardevoir, Indeedee-F, Typhlosion-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732198477) · [file](replays/battle-gen9championsvgc2026regmd-2732198477.html) · [log](logs/battle-gen9championsvgc2026regmd-2732198477.log) |
| 1403 | 2026-12-21 04:19 | pilots greedy | Stockvishy | **Win** | 4 | 1068 → 1105 | 1154 | Staraptor, Raichu | Raichu, Rillaboom, Primarina, Arcanine-Hisui | [Showdown](https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2732198696) · [file](replays/battle-gen9championsvgc2026regmd-2732198696.html) · [log](logs/battle-gen9championsvgc2026regmd-2732198696.log) |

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

### 50. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Pelipper (fainted)

### 51. Win in 2 turns (2026-12-20)

Team preview: Mawile, Farigiraf, Gallade, Scrafty, Torkoal, Vileplume

- Gallade (fainted)
- Torkoal (fainted): Protect
- Farigiraf: Psychic

### 52. Win in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted): Weather Ball

### 53. Win in 4 turns (2026-12-20)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · → Blaziken-Mega
- Farigiraf (fainted): Psychic
- Kingambit (fainted): Defiant · Low Kick, Sucker Punch
- Latios (fainted)

### 54. Win in 9 turns (2026-12-20)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias (fainted): @ Latiasite · → Latias-Mega · Tailwind, Mist Ball
- Primarina (fainted): Calm Mind, Protect
- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power, Flash Cannon
- Incineroar (fainted): Intimidate · Fake Out

### 55. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): High Horsepower
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Make It Rain, Protect
- Milotic (fainted): Scald

### 56. Win in 4 turns (2026-12-20)

Team preview: Armarouge, Dondozo, Tatsugiri-Droopy, Indeedee-F, Froslass, Regieleki

- Armarouge (fainted)
- Indeedee-F: @ Psychic Seed · Trick Room
- Dondozo: Wave Crash, Body Press
- Tatsugiri-Droopy

### 57. Win in 5 turns (2026-12-20)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Close Combat
- Farigiraf (fainted): Thunderbolt
- Primarina (fainted): Dazzling Gleam, Hyper Voice
- Rillaboom (fainted): Fake Out, High Horsepower, Grassy Glide

### 58. Win in 6 turns (2026-12-20)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Sneasler (fainted): @ White Herb · Close Combat
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect
- Garchomp (fainted): Stomping Tantrum, Protect
- Regidrago (fainted): Earth Power

### 59. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Earth Power, Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted): Hyper Voice, Protect
- Rillaboom (fainted): Fake Out

### 60. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon: Stamina · Flash Cannon, Electro Shot
- Pelipper (fainted): @ Sitrus Berry

### 61. Loss in 5 turns (2026-12-20)

Team preview: Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon

- Kingambit (fainted): Defiant · Kowtow Cleave, Sucker Punch
- Sneasler: @ White Herb · Fake Out, Gunk Shot, Protect, Close Combat
- Basculegion: Aqua Jet

### 62. Loss in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill: High Horsepower
- Staraptor: Intimidate · Tailwind
- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Knock Off, Rock Slide, Protect
- Milotic: @ Sitrus Berry · Scald

### 63. Win in 11 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Regidrago (fainted): Earth Power, Protect
- Rillaboom (fainted): Fake Out
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Protect, Flash Cannon
- Basculegion (fainted): Last Respects

### 64. Win in 11 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Protect, Heat Wave, Earth Power
- Sneasler (fainted): Fake Out
- Rillaboom (fainted): Fake Out
- Primarina (fainted)

### 65. Win in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted)
- Regidrago (fainted): Protect
- Basculegion (fainted): Liquidation, Aqua Jet
- Staraptor (fainted): Intimidate

### 66. Win in 7 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Make It Rain, Protect
- Excadrill (fainted): @ Focus Sash · High Horsepower
- Milotic (fainted): Icy Wind

### 67. Loss in 8 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Gengar (fainted)
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Primarina: Hyper Voice, Calm Mind, Protect
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Parting Shot

### 68. Win in 7 turns (2026-12-20)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Rock Slide, Close Combat
- Farigiraf (fainted): Thunderbolt
- Primarina (fainted): Dazzling Gleam, Protect
- Rillaboom (fainted)

### 69. Win in 8 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Gholdengo (fainted): Nasty Plot, Protect, Make It Rain
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Staraptor (fainted): Intimidate

### 70. Loss in 5 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Regieleki, Sneasler

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Dazzling Gleam
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Rillaboom: Grassy Glide, High Horsepower
- Basculegion: Last Respects

### 71. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Kommo-o: Protect, Clangorous Soul, Clanging Scales, Aura Sphere

### 72. Loss in 6 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran (fainted): @ Shuca Berry · Flash Cannon, Heat Wave
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Kingambit: Defiant
- Basculegion: Wave Crash

### 73. Loss in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide
- Excadrill (fainted): Protect, High Horsepower
- Gholdengo (fainted): Make It Rain
- Staraptor: Intimidate · Close Combat

### 74. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Primarina (fainted): @ Grassy Seed · Hyper Voice, Moonblast, Calm Mind
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Helping Hand

### 75. Win in 5 turns (2026-12-20)

Team preview: Excadrill, Indeedee-F, Sneasler, Zoroark-Hisui, Gardevoir, Rotom-Heat

- Gardevoir (fainted): @ Gardevoirite · → Gardevoir-Mega · Expanding Force, Protect
- Indeedee-F (fainted): Follow Me
- Sneasler (fainted): @ Psychic Seed · Dire Claw
- Rotom-Heat (fainted): Electroweb

### 76. Loss in 6 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago
- Gholdengo: Make It Rain
- Raichu: @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Protect, Focus Blast
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz

### 77. Loss in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): High Horsepower
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Tyranitar: Rock Slide, Knock Off
- Sinistcha

### 78. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Protect
- Heatran (fainted): Heat Wave
- Gholdengo (fainted): Shadow Ball
- Rillaboom (fainted): Fake Out

### 79. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran: @ Shuca Berry · Flash Cannon, Earth Power
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Kingambit: Low Kick
- Basculegion: Aqua Jet

### 80. Win in 6 turns (2026-12-20)

Team preview: Archaludon, Grimmsnarl, Charizard, Basculegion, Farigiraf, Venusaur

- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot
- Archaludon (fainted): Stamina · Flash Cannon, Snarl
- Farigiraf (fainted)
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect

### 81. Loss in 9 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect
- Kommo-o (fainted): Aura Sphere, Clangorous Soul, Protect, Clanging Scales
- Rillaboom: Fake Out, Wood Hammer
- Primarina (fainted): @ Grassy Seed

### 82. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Primarina (fainted): @ Grassy Seed · Hyper Voice, Protect, Calm Mind
- Rillaboom (fainted): Grassy Glide
- Incineroar: Intimidate · Fake Out, Flare Blitz

### 83. Win in 5 turns (2026-12-20)

Team preview: Gengar, Charizard, Kingambit, Regidrago, Rillaboom, Sneasler

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Regidrago (fainted): Draco Meteor, Earth Power
- Sneasler (fainted): Fake Out, Gunk Shot
- Rillaboom (fainted): Fake Out

### 84. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast, Protect
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Flash Cannon
- Regidrago (fainted): Dragon Energy
- Basculegion (fainted)

### 85. Win in 7 turns (2026-12-20)

Team preview: Garchomp, Heatran, Rillaboom, Porygon-Z, Regieleki, Sneasler

- Heatran (fainted): @ Heatranite · → Heatran-Mega · Earth Power, Protect
- Regieleki (fainted): @ Focus Sash · Electroweb, Thunderbolt
- Sneasler (fainted): Fake Out, Dire Claw, Protect
- Garchomp (fainted): Dragon Claw, Stomping Tantrum, Protect

### 86. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): Flash Cannon, Earth Power, Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted)
- Rillaboom (fainted): Fake Out

### 87. Loss in 8 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Primarina (fainted): @ Grassy Seed · Hyper Voice, Moonblast, Calm Mind, Protect
- Rillaboom: Fake Out, Grassy Glide, Wood Hammer
- Incineroar: Intimidate · Fake Out, Flare Blitz

### 88. Win in 5 turns (2026-12-20)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega
- Farigiraf (fainted): Trick Room, Psychic
- Kingambit (fainted): Defiant · Kowtow Cleave, Iron Head, Low Kick
- Dragapult (fainted): Shadow Ball

### 89. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power
- Sneasler (fainted): Fake Out
- Rillaboom (fainted): Grassy Glide
- Primarina (fainted): Protect

### 90. Loss in 7 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: Intimidate · Close Combat
- Gholdengo: Make It Rain, Protect
- Excadrill (fainted): High Horsepower
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off, Protect

### 91. Win in 7 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted)
- Basculegion (fainted): Liquidation, Last Respects, Aqua Jet, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind, Brave Bird
- Regidrago (fainted): Draco Meteor

### 92. Win in 8 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Milotic (fainted): @ Sitrus Berry · Icy Wind, Scald, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Excadrill (fainted): @ Focus Sash · Iron Head
- Tyranitar (fainted): Rock Slide, Protect

### 93. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Make It Rain
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Rillaboom: Wood Hammer, High Horsepower, Grassy Glide
- Primarina: Protect, Hyper Voice

### 94. Win in 6 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon, Focus Blast
- Kommo-o (fainted): Protect, Clangorous Soul
- Rillaboom (fainted)
- Primarina (fainted): @ Grassy Seed

### 95. Win in 8 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago (fainted): Protect, Dragon Energy
- Gholdengo (fainted): Protect, Make It Rain
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Incineroar (fainted): Intimidate · Fake Out

### 96. Win in 9 turns (2026-12-20)

Team preview: Golisopod, Pelipper, Archaludon, Basculegion-F, Raichu, Sneasler

- Golisopod: @ Golisopite · → Golisopod-Mega · Sucker Punch, Protect, Iron Head
- Basculegion-F (fainted): @ Focus Sash · Protect, Muddy Water
- Pelipper (fainted): Helping Hand, Wide Guard
- Archaludon (fainted): Stamina · Snarl

### 97. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Shadow Ball, Make It Rain, Nasty Plot
- Raichu (fainted): Lightning Rod · Fake Out
- Rillaboom (fainted): Fake Out
- Primarina: Calm Mind, Hyper Voice, Moonblast

### 98. Loss in 6 turns (2026-12-20)

Team preview: Basculegion, Pelipper, Gardevoir, Golisopod, Archaludon, Indeedee-F

- Pelipper (fainted): @ Focus Sash · Muddy Water
- Archaludon: Stamina · Aura Sphere, Protect, Dragon Pulse
- Basculegion: Last Respects
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Iron Head, Sucker Punch

### 99. Win in 8 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Gholdengo (fainted): Make It Rain
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect
- Regidrago (fainted): Dragon Energy
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz

### 100. Loss in 3 turns (2026-12-20)

Team preview: Regidrago, Metagross, Kingambit, Dragonite, Whimsicott, Gengar

- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs, Bullet Punch
- Kingambit: Protect, Low Kick, Sucker Punch

### 101. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper: @ Sitrus Berry · Hurricane
- Grimmsnarl (fainted): Light Screen, Reflect
- Swampert: @ Swampertite · → Swampert-Mega · Wave Crash, High Horsepower, Ice Punch
- Archaludon: Stamina · Flash Cannon, Electro Shot

### 102. Win in 10 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Basculegion (fainted): Wave Crash, Last Respects
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect, Fake Out
- Floette-Eternal (fainted): Moonblast, Dazzling Gleam
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Throat Chop, Flare Blitz

### 103. Win in 8 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch, Protect
- Basculegion-F (fainted)
- Pelipper (fainted): Hurricane
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot

### 104. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo (fainted): Make It Rain, Shadow Ball, Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Rillaboom (fainted): Grassy Glide
- Primarina (fainted): Protect

### 105. Win in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Protect, High Horsepower, Ice Punch
- Archaludon (fainted): Stamina · Flash Cannon
- Pelipper (fainted): Weather Ball
- Grimmsnarl (fainted): Light Screen

### 106. Win in 6 turns (2026-12-20)

Team preview: Basculegion, Gardevoir, Indeedee-F, Heatran, Talonflame, Venusaur

- Gardevoir (fainted): @ Gardevoirite · Toxic Debris · → Gardevoir-Mega · Hyper Voice, Expanding Force
- Indeedee-F (fainted): Follow Me
- Talonflame (fainted): Tailwind, Brave Bird
- Heatran (fainted): Earth Power

### 107. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Primarina: @ Grassy Seed · Hyper Voice, Moonblast
- Rillaboom: Fake Out, Grassy Glide
- Incineroar: Intimidate

### 108. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Whimsicott, Basculegion, Garchomp, Kingambit, Sneasler

- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Garchomp (fainted): Rock Slide
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Scorching Sands, Weather Ball
- Basculegion: Flip Turn

### 109. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran (fainted): @ Shuca Berry · Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Kingambit: Defiant · Iron Head, Low Kick
- Basculegion: Wave Crash

### 110. Loss in 6 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Basculegion: Flip Turn, Aqua Jet
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Rillaboom (fainted): Fake Out

### 111. Loss in 8 turns (2026-12-20)

Team preview: Salamence, Raichu, Sylveon, Basculegion, Kingambit, Sneasler

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Protect, Encore, Zap Cannon
- Basculegion: Wave Crash
- Sneasler: @ Focus Sash · Fake Out, Close Combat, Protect
- Sylveon: Quick Attack, Detect, Hyper Voice

### 112. Loss in 6 turns (2026-12-20)

Team preview: Primarina, Sneasler, Armarouge, Salamence, Regidrago, Indeedee-F

- Indeedee-F (fainted): Psyshock, Follow Me
- Sneasler: @ Psychic Seed · Dire Claw, Throat Chop, Protect, Close Combat
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Primarina: Hyper Voice

### 113. Loss in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Basculegion: Flip Turn, Aqua Jet
- Whimsicott: @ Focus Sash · Tailwind, Moonblast, Protect
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Flash Cannon, Heat Wave, Protect, Earth Power
- Rillaboom: Grassy Glide

### 114. Loss in 4 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Dragon Dance, Rock Slide, Knock Off
- Staraptor: Intimidate
- Excadrill: High Horsepower, Rock Slide

### 115. Loss in 7 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch
- Basculegion-F (fainted): Muddy Water
- Pelipper: Hurricane
- Archaludon: Stamina · Protect, Electro Shot

### 116. Win in 6 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Basculegion (fainted): Wave Crash
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted)

### 117. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit: @ Chople Berry · Defiant · Low Kick, Kowtow Cleave, Sucker Punch
- Heatran (fainted)
- Basculegion: Last Respects

### 118. Loss in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Dragon Dance, Rock Slide, Knock Off
- Staraptor: Intimidate
- Excadrill (fainted): High Horsepower
- Gholdengo: Make It Rain

### 119. Win in 6 turns (2026-12-20)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Sneasler (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Shadow Ball, Protect, Sludge Bomb
- Garchomp (fainted): Stomping Tantrum
- Regidrago (fainted)

### 120. Loss in 4 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran: Flash Cannon, Earth Power, Heat Wave
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Basculegion: Aqua Jet

### 121. Win in 9 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Sneasler, Garchomp

- Floette-Eternal (fainted): Protect
- Garchomp (fainted): @ Garchompite Z · → Garchomp-Mega-Z · Earth Power
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Flare Blitz
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Dire Claw, Close Combat

### 122. Loss in 9 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo (fainted): Shadow Ball
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Rillaboom: Grassy Glide, Wood Hammer
- Primarina: Protect, Hyper Voice

### 123. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch, Wave Crash
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Flash Cannon, Snarl
- Venusaur: Sludge Bomb, Leaf Storm

### 124. Loss in 4 turns (2026-12-20)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Armarouge (fainted): Expanding Force
- Indeedee-F: Psyshock
- Raichu (fainted): @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Zap Cannon
- Sneasler: @ Psychic Seed · Rock Slide

### 125. Loss in 6 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass: @ Froslassite · → Froslass-Mega · Protect, Aurora Veil, Blizzard
- Kingambit: Defiant · Iron Head, Sucker Punch, Low Kick
- Heatran (fainted)
- Basculegion: Last Respects

### 126. Loss in 3 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Hyper Voice, Aqua Jet
- Indeedee-F (fainted): Follow Me
- Armarouge: @ Weakness Policy · Weak Armor · Expanding Force, Heat Wave

### 127. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o (fainted): Clangorous Soul, Aura Sphere
- Primarina: Calm Mind, Moonblast, Protect, Hyper Voice
- Incineroar: Intimidate · Fake Out, Parting Shot, Flare Blitz

### 128. Win in 8 turns (2026-12-20)

Team preview: Venusaur, Basculegion, Archaludon, Metagross, Grimmsnarl, Politoed

- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break
- Archaludon (fainted): Stamina · Electro Shot
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head
- Politoed (fainted): @ Sitrus Berry · Protect, Weather Ball

### 129. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran: @ Shuca Berry · Flash Cannon, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Kingambit: Low Kick, Sucker Punch
- Basculegion

### 130. Loss in 3 turns (2026-12-20)

Team preview: Sceptile, Jolteon, Tyranitar, Indeedee-F, Armarouge, Sneasler

- Indeedee-F (fainted): Follow Me
- Armarouge: @ Weakness Policy · Expanding Force
- Sneasler: @ Psychic Seed · Close Combat

### 131. Loss in 4 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Hyper Voice, Aqua Jet, Moonblast
- Indeedee-F (fainted): Follow Me
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Expanding Force, Heat Wave
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Double-Edge

### 132. Win in 6 turns (2026-12-20)

Team preview: Regidrago, Talonflame, Basculegion, Indeedee-F, Gardevoir, Garchomp

- Talonflame (fainted): Tailwind, Brave Bird
- Garchomp (fainted): Protect, Rock Slide
- Indeedee-F (fainted): Trick Room, Helping Hand, Follow Me
- Gardevoir (fainted): @ Gardevoirite · Snow Warning · → Gardevoir-Mega · Protect, Hyper Voice

### 133. Loss in 8 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon, Focus Blast
- Kommo-o (fainted): Protect, Clangorous Soul
- Gengar (fainted): Shadow Ball, Protect
- Primarina: Hyper Voice, Protect

### 134. Win in 10 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler (fainted)
- Kingambit (fainted): Kowtow Cleave, Iron Head, Protect, Sucker Punch
- Regidrago (fainted): Earth Power
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect, Shadow Ball

### 135. Win in 7 turns (2026-12-20)

Team preview: Gengar, Primarina, Tyranitar, Excadrill, Rillaboom, Volcarona

- Primarina (fainted): Protect, Moonblast
- Excadrill (fainted): High Horsepower, Protect
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Low Kick, Protect, Rock Slide
- Volcarona (fainted)

### 136. Loss in 7 turns (2026-12-20)

Team preview: Raichu, Staraptor, Primarina, Kingambit, Dragapult, Farigiraf

- Kingambit (fainted): Kowtow Cleave, Protect, Sucker Punch
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Fake Out
- Dragapult (fainted): Draco Meteor, Shadow Ball
- Primarina: Hydro Cannon, Hyper Voice

### 137. Loss in 4 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit: Defiant · Low Kick
- Heatran (fainted): Heat Wave
- Basculegion: Last Respects

### 138. Loss in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice
- Rillaboom: Fake Out, Wood Hammer, High Horsepower
- Heatran: Earth Power

### 139. Win in 9 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Flash Cannon, Earth Power, Protect, Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted): Protect
- Rillaboom (fainted): Grassy Glide, Fake Out

### 140. Win in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Sneasler (fainted): @ Grassy Seed · Rock Tomb, Close Combat, Dire Claw
- Rillaboom (fainted): High Horsepower
- Heatran (fainted)

### 141. Win in 4 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball
- Whimsicott (fainted): Tailwind, Moonblast
- Regidrago (fainted): Earth Power, Dragon Energy
- Indeedee-F (fainted): Psychic

### 142. Loss in 5 turns (2026-12-20)

Team preview: Rillaboom, Volcarona, Milotic, Raichu, Incineroar, Salamence

- Milotic (fainted): Coil, Hypnosis, Muddy Water
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Darkest Lariat

### 143. Win in 8 turns (2026-12-20)

Team preview: Registeel, Rillaboom, Sinistcha, Tyranitar, Metagross, Indeedee

- Registeel (fainted): @ Grassy Seed · Protect, Iron Defense
- Rillaboom (fainted): High Horsepower, Fake Out
- Indeedee (fainted): Expanding Force
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Bullet Punch, Steel Roller

### 144. Loss in 11 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran: @ Shuca Berry · Flash Cannon, Earth Power, Protect, Heat Wave
- Sneasler (fainted): @ White Herb · Fake Out
- Primarina (fainted): Hyper Voice, Moonblast, Protect
- Rillaboom (fainted)

### 145. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Light Screen, Parting Shot, Reflect
- Pelipper (fainted): @ Sitrus Berry
- Archaludon (fainted): Stamina · Electro Shot

### 146. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Kingambit (fainted): @ Chople Berry · Defiant · Low Kick, Iron Head, Sucker Punch
- Basculegion: Wave Crash
- Heatran

### 147. Win in 6 turns (2026-12-20)

Team preview: Primarina, Raichu, Incineroar, Farigiraf, Staraptor, Whimsicott

- Primarina (fainted): Protect, Substitute, Hyper Voice
- Whimsicott (fainted): Tailwind
- Raichu (fainted): Lightning Rod · Fake Out
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 148. Loss in 7 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Rillaboom (fainted): Fake Out, High Horsepower, Grassy Glide
- Primarina (fainted): Protect, Hyper Voice
- Arcanine-Hisui: Head Smash, Flare Blitz

### 149. Win in 3 turns (2026-12-20)

Team preview: Charizard, Rillaboom, Farigiraf, Basculegion, Whimsicott, Sneasler

- Farigiraf: Trick Room, Thunderbolt
- Rillaboom (fainted): Fake Out
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y

### 150. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Primarina (fainted): Protect, Hyper Voice
- Rillaboom (fainted): Fake Out

### 151. Win in 8 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): Flash Cannon, Earth Power, Heat Wave, Protect
- Rillaboom (fainted): High Horsepower, Fake Out, Wood Hammer, Grassy Glide
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Tailwind
- Sneasler (fainted)

### 152. Win in 9 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch, Protect
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot
- Archaludon (fainted): Stamina · Electro Shot, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry

### 153. Win in 10 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Protect, Zap Cannon, Fake Out
- Kommo-o (fainted): Protect, Clangorous Soul, Clanging Scales
- Rillaboom (fainted): Grassy Glide
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot, Helping Hand

### 154. Win in 5 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Arcanine-Hisui (fainted): @ Focus Sash · Flare Blitz
- Primarina (fainted): Hyper Voice

### 155. Loss in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: Intimidate
- Gholdengo: Make It Rain, Protect
- Excadrill: High Horsepower, Protect
- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off

### 156. Win in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Rillaboom (fainted): Grassy Glide
- Primarina (fainted): Hyper Voice

### 157. Loss in 4 turns (2026-12-20)

Team preview: Basculegion, Floette-Eternal, Kingambit, Rillaboom, Salamence, Sneasler

- Basculegion: Wave Crash
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler: @ White Herb · Close Combat

### 158. Loss in 7 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit (fainted): @ Chople Berry · Defiant · Low Kick, Iron Head, Sucker Punch
- Heatran: Flash Cannon, Protect, Heat Wave
- Basculegion: Wave Crash

### 159. Win in 9 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Make It Rain, Protect
- Excadrill (fainted): @ Focus Sash · Protect, High Horsepower
- Sinistcha (fainted): Matcha Gotcha, Protect

### 160. Loss in 4 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Kingambit (fainted): @ Chople Berry · Defiant · Low Kick, Sucker Punch
- Basculegion: Wave Crash

### 161. Win in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clanging Scales, Protect
- Gengar (fainted)
- Incineroar (fainted): Intimidate · Fake Out

### 162. Win in 7 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Flash Cannon
- Rillaboom (fainted): Wood Hammer, Fake Out, Grassy Glide
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird

### 163. Win in 4 turns (2026-12-20)

Team preview: Raichu, Staraptor, Primarina, Kingambit, Dragapult, Farigiraf

- Primarina (fainted): Moonblast
- Dragapult (fainted): Draco Meteor
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Zap Cannon
- Kingambit (fainted)

### 164. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Kommo-o: Clanging Scales
- Incineroar: Intimidate · Parting Shot, Flare Blitz
- Primarina: Hyper Voice

### 165. Loss in 9 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted): Weather Ball
- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head, Sucker Punch
- Archaludon (fainted): Stamina · Electro Shot

### 166. Loss in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Rock Slide
- Excadrill (fainted): Rock Slide, Iron Head, Protect
- Gholdengo
- Staraptor: Intimidate · Close Combat

### 167. Win in 7 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Shadow Ball
- Kingambit (fainted): Low Kick
- Basculegion (fainted): Wave Crash
- Heatran (fainted): Protect, Heat Wave

### 168. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran (fainted): @ Shuca Berry · Flash Cannon, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Kingambit: Sucker Punch
- Basculegion: Last Respects

### 169. Loss in 8 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran: @ Shuca Berry · Flash Cannon, Earth Power, Protect, Heat Wave
- Sneasler (fainted): Fake Out
- Primarina (fainted): Hyper Voice
- Rillaboom (fainted): Fake Out, Grassy Glide

### 170. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted)
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Excadrill (fainted)
- Gholdengo (fainted): Protect, Nasty Plot

### 171. Loss in 7 turns (2026-12-20)

Team preview: Raichu, Staraptor, Primarina, Kingambit, Dragapult, Farigiraf

- Kingambit: Kowtow Cleave, Sucker Punch
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast
- Dragapult (fainted): Shadow Ball, Will-O-Wisp
- Primarina: Moonblast

### 172. Win in 8 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Icy Wind, Protect, Shadow Ball
- Regidrago (fainted): Dragon Energy
- Kingambit (fainted): Iron Head, Protect, Sucker Punch

### 173. Win in 6 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Kingambit (fainted): @ Chople Berry · Defiant · Low Kick, Iron Head, Sucker Punch
- Heatran (fainted): Protect, Earth Power
- Basculegion (fainted): Flip Turn

### 174. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Kommo-o (fainted): Aura Sphere, Protect
- Primarina: @ Grassy Seed · Moonblast, Hyper Voice
- Rillaboom (fainted): Fake Out, Grassy Glide

### 175. Win in 10 turns (2026-12-20)

Team preview: Rillaboom, Volcarona, Milotic, Raichu, Incineroar, Salamence

- Milotic (fainted): Coil, Hypnosis, Muddy Water
- Incineroar (fainted): Intimidate · Fake Out
- Rillaboom (fainted): Fake Out
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon, Focus Blast

### 176. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice, Protect
- Rillaboom (fainted): Wood Hammer
- Heatran (fainted): Flash Cannon
- Sneasler (fainted): Fake Out, Gunk Shot

### 177. Win in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower
- Grimmsnarl (fainted): Light Screen, Parting Shot, Reflect
- Pelipper (fainted): Weather Ball
- Archaludon (fainted): Stamina · Dragon Pulse

### 178. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): Flash Cannon, Heat Wave, Protect
- Sneasler (fainted): Fake Out
- Primarina (fainted): Protect
- Rillaboom (fainted): Fake Out, High Horsepower

### 179. Win in 6 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast, Protect
- Indeedee-F (fainted)
- Regidrago (fainted)

### 180. Win in 9 turns (2026-12-20)

Team preview: Heatran, Raichu, Rillaboom, Salamence, Sylveon, Basculegion

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Sylveon (fainted): Hyper Voice
- Heatran (fainted): @ Shuca Berry
- Basculegion (fainted): Aqua Jet, Protect, Last Respects

### 181. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · High Horsepower, Protect, Ice Punch
- Archaludon (fainted): Stamina · Snarl, Flash Cannon
- Pelipper: Hurricane
- Grimmsnarl: Spirit Break, Light Screen

### 182. Loss in 7 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Make It Rain, Shadow Ball, Nasty Plot, Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast
- Heatran: Protect
- Rillaboom: Grassy Glide

### 183. Win in 4 turns (2026-12-20)

Team preview: Regidrago, Ninetales-Alola, Rillaboom, Gengar, Kingambit, Sneasler

- Regidrago (fainted): Dragon Energy
- Sneasler (fainted): Fake Out
- Gengar (fainted): @ Gengarite · → Gengar-Mega
- Rillaboom (fainted): High Horsepower, Grassy Glide

### 184. Win in 4 turns (2026-12-20)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Regidrago (fainted): Dragon Pulse
- Sneasler (fainted)
- Farigiraf (fainted): @ Sitrus Berry · Helping Hand
- Primarina (fainted): Protect

### 185. Win in 8 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Gholdengo (fainted): Make It Rain, Nasty Plot, Protect
- Incineroar (fainted): Intimidate · Fake Out
- Regidrago (fainted): Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y

### 186. Loss in 3 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Hyper Voice, Aqua Jet
- Indeedee-F (fainted): Follow Me
- Armarouge: @ Weakness Policy · Weak Armor · Expanding Force, Heat Wave

### 187. Win in 7 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Tailwind
- Glimmora (fainted): Sludge Bomb
- Kingambit (fainted): Defiant · Kowtow Cleave, Low Kick, Sucker Punch
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Protect

### 188. Win in 3 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Staraptor, Gholdengo, Regieleki, Grimmsnarl

- Excadrill: Protect, High Horsepower
- Regieleki
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide

### 189. Win in 5 turns (2026-12-20)

Team preview: Basculegion, Floette-Eternal, Incineroar, Raichu, Rillaboom, Volcarona

- Basculegion (fainted): Flip Turn
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Volcarona (fainted): Quiver Dance, Flamethrower
- Rillaboom (fainted): Fake Out, Grassy Glide

### 190. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Heat Wave, Flash Cannon
- Basculegion: Protect, Liquidation, Last Respects
- Staraptor (fainted): Intimidate
- Regidrago: Dragon Energy

### 191. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): High Horsepower, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Milotic (fainted): @ Sitrus Berry · Ice Beam, Scald
- Tyranitar (fainted): Protect

### 192. Loss in 8 turns (2026-12-20)

Team preview: Basculegion, Floette-Eternal, Kingambit, Rillaboom, Salamence, Sneasler

- Basculegion (fainted): Wave Crash
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Draining Kiss, Protect, Dazzling Gleam
- Kingambit: Kowtow Cleave, Sucker Punch, Protect
- Sneasler (fainted)

### 193. Loss in 6 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Hyper Voice, Moonblast
- Armarouge: @ Weakness Policy · Weak Armor · Heat Wave, Stored Power
- Indeedee-F (fainted)
- Sneasler: @ Psychic Seed · Dire Claw, Protect, Throat Chop

### 194. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Regieleki, Rillaboom, Heatran, Kingambit, Primarina

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil
- Kingambit (fainted): @ Chople Berry
- Heatran (fainted)
- Rillaboom: Wood Hammer, Grassy Glide

### 195. Loss in 5 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Make It Rain
- Raichu: @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Zap Cannon
- Primarina: Protect
- Rillaboom: Grassy Glide, High Horsepower

### 196. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch
- Pelipper (fainted): Hurricane, Weather Ball
- Archaludon (fainted): Stamina · Electro Shot
- Venusaur: Protect, Sludge Bomb, Leaf Storm

### 197. Win in 8 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird
- Heatran (fainted)
- Regidrago (fainted): Protect, Earth Power
- Basculegion (fainted): @ Focus Sash · Last Respects, Protect, Aqua Jet

### 198. Loss in 6 turns (2026-12-20)

Team preview: Basculegion, Charizard, Farigiraf, Regidrago, Rillaboom, Whimsicott

- Regidrago (fainted): Earth Power
- Whimsicott (fainted): @ Focus Sash · Tailwind
- Rillaboom: Low Kick, Wood Hammer, Grassy Glide
- Basculegion: Phantom Force, Last Respects, Aqua Jet

### 199. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Rillaboom (fainted): Fake Out, Grassy Glide
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Shadow Ball, Sludge Bomb
- Raichu (fainted): Fake Out
- Primarina: @ Grassy Seed · Moonblast

### 200. Loss in 6 turns (2026-12-20)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Rillaboom (fainted): Wood Hammer
- Farigiraf: @ Grassy Seed · Trick Room, Psychic
- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega · Heat Wave
- Kingambit: Sucker Punch, Kowtow Cleave

### 201. Win in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Heat Wave, Flash Cannon
- Basculegion (fainted): Liquidation, Protect
- Staraptor (fainted): Intimidate
- Regidrago (fainted): Protect

### 202. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect
- Gholdengo (fainted)
- Milotic (fainted)

### 203. Win in 7 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Regidrago (fainted)
- Garchomp (fainted): Protect, Stomping Tantrum
- Kingambit (fainted): Kowtow Cleave
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect

### 204. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler: @ White Herb · Close Combat, Gunk Shot
- Primarina

### 205. Loss in 5 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Tailwind, Close Combat
- Gholdengo: Nasty Plot, Shadow Ball
- Primarina (fainted)

### 206. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Kingambit (fainted): @ Chople Berry · Defiant · Low Kick, Iron Head, Sucker Punch
- Basculegion: Wave Crash
- Heatran: Flash Cannon

### 207. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Protect
- Sinistcha (fainted): Matcha Gotcha
- Gholdengo (fainted)
- Excadrill (fainted): Rock Slide

### 208. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Rillaboom (fainted): High Horsepower, Fake Out, Grassy Glide
- Heatran (fainted): Heat Wave

### 209. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · High Horsepower, Protect, Ice Punch
- Grimmsnarl: Light Screen, Parting Shot
- Archaludon
- Pelipper: @ Sitrus Berry · Tailwind, Hurricane

### 210. Loss in 6 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Kingambit
- Rillaboom: Fake Out, Grassy Glide, Wood Hammer

### 211. Win in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball
- Sneasler (fainted): Fake Out
- Rillaboom (fainted): Fake Out
- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power

### 212. Win in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Protect
- Staraptor (fainted): Intimidate · Brave Bird, Protect
- Kingambit (fainted)
- Heatran (fainted): Protect, Heat Wave

### 213. Loss in 6 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): @ Occa Berry · Moonblast, Protect
- Glimmora (fainted): Power Gem
- Metagross: @ Metagrossite · → Metagross-Mega · Protect, Psychic Fangs, Stomping Tantrum
- Garchomp (fainted): Stomping Tantrum

### 214. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Basculegion (fainted): Aqua Jet
- Whimsicott (fainted): Tailwind
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave
- Rillaboom (fainted): Grassy Glide

### 215. Win in 11 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide
- Excadrill (fainted): High Horsepower, Protect, Rock Slide
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Sinistcha (fainted): Protect, Strength Sap

### 216. Loss in 5 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott (fainted): @ Focus Sash · Tailwind
- Regidrago (fainted): Protect, Dragon Energy, Earth Power, Draco Meteor
- Basculegion (fainted): Flip Turn, Last Respects
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave

### 217. Win in 12 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Milotic (fainted): @ Sitrus Berry · Protect, Icy Wind, Ice Beam, Scald
- Gholdengo (fainted): Make It Rain
- Excadrill (fainted)
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind

### 218. Win in 13 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Heat Wave, Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Regidrago (fainted): Dragon Energy, Protect, Earth Power
- Basculegion (fainted): @ Focus Sash · Last Respects, Protect, Aqua Jet

### 219. Win in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Wave Crash, Ice Punch
- Pelipper (fainted): @ Sitrus Berry · Weather Ball
- Archaludon (fainted): Stamina
- Grimmsnarl (fainted): Reflect

### 220. Win in 4 turns (2026-12-20)

Team preview: Registeel, Grimmsnarl, Basculegion, Garchomp, Latias, Incineroar

- Registeel: @ Choice Specs · Amnesia, Body Press
- Grimmsnarl (fainted): Light Screen
- Garchomp (fainted): Earthquake
- Latias

### 221. Loss in 5 turns (2026-12-20)

Team preview: Kingambit, Regidrago, Metagross, Sinistcha-Masterpiece, Basculegion, Garchomp

- Regidrago (fainted): Dragon Energy
- Garchomp: Stomping Tantrum, Earthquake, Dragon Claw
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head
- Sinistcha-Masterpiece: Rage Powder

### 222. Loss in 7 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Pelipper (fainted): Tailwind, Hurricane, Weather Ball
- Basculegion-F (fainted): Ice Beam
- Archaludon: @ Sitrus Berry · Stamina · Electro Shot, Protect
- Garchomp (fainted): Stomping Tantrum

### 223. Loss in 7 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Regidrago: Protect, Dragon Energy, Earth Power
- Ninetales-Alola: Aurora Veil, Blizzard, Freeze-Dry
- Heatran (fainted): Flash Cannon

### 224. Win in 9 turns (2026-12-20)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Incineroar (fainted): Intimidate · Darkest Lariat
- Sneasler (fainted): @ White Herb · Protect, Close Combat, Gunk Shot, Throat Chop
- Farigiraf (fainted): Helping Hand
- Primarina (fainted): Hyper Voice, Protect

### 225. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Kingambit (fainted): Low Kick
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Basculegion: Last Respects
- Heatran (fainted): Heat Wave

### 226. Loss in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Regieleki, Sneasler

- Regieleki: Protect, Thunderbolt, Electroweb
- Sneasler (fainted): @ White Herb · Close Combat
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect, Moonblast
- Basculegion (fainted): Last Respects, Wave Crash

### 227. Loss in 5 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind, Brave Bird
- Gholdengo: Nasty Plot, Make It Rain, Shadow Ball, Protect
- Rillaboom: Grassy Glide, High Horsepower
- Primarina

### 228. Loss in 7 turns (2026-12-20)

Team preview: Heatran, Raichu, Rillaboom, Salamence, Primarina, Basculegion

- Heatran: Substitute, Heat Wave, Protect
- Rillaboom (fainted): Fake Out
- Basculegion: Aqua Jet, Protect, Last Respects
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice

### 229. Loss in 6 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird, Protect
- Whimsicott (fainted): Charm, Tailwind
- Gholdengo
- Regidrago: Draco Meteor, Dragon Energy

### 230. Win in 5 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Kingambit (fainted): Kowtow Cleave
- Garchomp (fainted): @ Choice Scarf · Stomping Tantrum
- Metagross (fainted): @ Metagrossite · → Metagross-Mega
- Glimmora (fainted): @ Focus Sash · Sludge Bomb

### 231. Win in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Calm Mind
- Basculegion (fainted): Last Respects
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted): Fake Out, Grassy Glide, High Horsepower

### 232. Win in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit (fainted): Defiant · Kowtow Cleave, Sucker Punch
- Basculegion (fainted): Wave Crash
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer

### 233. Loss in 9 turns (2026-12-20)

Team preview: Heatran, Raichu, Rillaboom, Salamence, Primarina, Basculegion

- Heatran (fainted): Substitute, Heat Wave, Earth Power
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast
- Basculegion (fainted): Aqua Jet, Protect
- Primarina: @ Sitrus Berry · Hyper Voice, Protect

### 234. Loss in 10 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo (fainted): Protect, Nasty Plot, Make It Rain
- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Primarina: Protect, Moonblast, Calm Mind

### 235. Win in 11 turns (2026-12-20)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): Protect, Rock Slide
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Archaludon (fainted): @ Sitrus Berry · Stamina · Aura Sphere, Dragon Pulse, Electro Shot
- Basculegion (fainted): Protect, Aqua Jet, Wave Crash

### 236. Win in 7 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Indeedee-F (fainted): Protect, Follow Me
- Runerigus (fainted): Protect
- Heatran (fainted): Heat Wave
- Primarina (fainted)

### 237. Win in 8 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Flash Cannon
- Basculegion (fainted): Liquidation
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat, Protect, Brave Bird
- Regidrago (fainted): Dragon Energy

### 238. Loss in 5 turns (2026-12-20)

Team preview: Weavile, Incineroar, Grimmsnarl, Staraptor, Sinistcha, Sylveon

- Weavile (fainted): Knock Off
- Incineroar (fainted): Intimidate · Flare Blitz, Throat Chop
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Sinistcha: Matcha Gotcha, Shadow Ball

### 239. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Primarina: @ Grassy Seed · Calm Mind, Moonblast, Hyper Voice
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Rillaboom

### 240. Loss in 4 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Aqua Jet
- Armarouge: @ Weakness Policy · Weak Armor · Heat Wave, Stored Power, Protect
- Indeedee-F: Psychic

### 241. Loss in 5 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott (fainted): Protect, Tailwind, Moonblast
- Regidrago (fainted): Protect, Dragon Energy
- Basculegion: Last Respects
- Rillaboom: Grassy Glide

### 242. Loss in 7 turns (2026-12-20)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Basculegion (fainted): Liquidation, Aqua Jet
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Parting Shot
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Sneasler: @ White Herb · Fake Out, Protect, Close Combat

### 243. Win in 11 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted)
- Excadrill (fainted): @ Focus Sash · Protect, High Horsepower, Rock Slide
- Gholdengo (fainted): Nasty Plot
- Sinistcha (fainted): Strength Sap, Matcha Gotcha, Protect

### 244. Win in 4 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Volcarona (fainted): Heat Wave
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Basculegion (fainted): Flip Turn, Aqua Jet
- Floette-Eternal (fainted): Moonblast

### 245. Loss in 4 turns (2026-12-20)

Team preview: Weavile, Incineroar, Grimmsnarl, Staraptor, Sinistcha, Sylveon

- Grimmsnarl: Parting Shot
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Incineroar (fainted): Intimidate · Throat Chop
- Sinistcha: Matcha Gotcha, Shadow Ball

### 246. Loss in 9 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · Wave Crash
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Wide Guard
- Grimmsnarl (fainted): Reflect, Parting Shot
- Archaludon: @ Assault Vest · Stamina · Electro Shot, Flash Cannon, Dragon Pulse

### 247. Win in 13 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Rillaboom (fainted): Wood Hammer
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Protect
- Basculegion (fainted): Aqua Jet
- Regidrago (fainted): Protect, Dragon Energy, Draco Meteor

### 248. Win in 11 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Aqua Jet, Hyper Voice
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Heat Wave, Stored Power
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Double-Edge, Earthquake, Protect
- Regidrago (fainted): Protect, Dragon Energy

### 249. Win in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Rillaboom (fainted): Fake Out, Grassy Glide
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Protect, Shadow Ball
- Raichu (fainted)
- Primarina (fainted): @ Grassy Seed · Protect

### 250. Loss in 8 turns (2026-12-20)

Team preview: Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon

- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Heat Wave, Protect, Psychic
- Kingambit: Sucker Punch
- Sylveon: Hyper Voice, Protect
- Sneasler (fainted): @ White Herb · Close Combat

### 251. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave, Protect
- Farigiraf (fainted)
- Whimsicott (fainted): @ Focus Sash · Encore, Tailwind, Moonblast
- Basculegion (fainted)

### 252. Win in 7 turns (2026-12-20)

Team preview: Regidrago, Metagross, Kingambit, Dragonite, Whimsicott, Gengar

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Protect, Iron Head
- Dragonite (fainted): Stomping Tantrum, Ice Spinner
- Regidrago (fainted): Protect
- Kingambit (fainted): @ Occa Berry · Low Kick, Protect, Sucker Punch

### 253. Win in 8 turns (2026-12-20)

Team preview: Golisopod, Sneasler, Archaludon, Tatsugiri, Dondozo, Regidrago

- Sneasler (fainted): Fake Out, Dire Claw
- Regidrago (fainted): Earth Power
- Dondozo (fainted): Protect, Order Up
- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Icy Wind

### 254. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Primarina (fainted): Moonblast, Hyper Voice
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Gengar: Perish Song, Sludge Bomb
- Rillaboom: Wood Hammer

### 255. Win in 10 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Knock Off
- Heatran (fainted): Protect, Earth Power, Heat Wave
- Indeedee-F (fainted): Protect, Follow Me
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect

### 256. Loss in 7 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Regidrago: Protect, Dragon Energy
- Rillaboom (fainted): Wood Hammer
- Heatran: @ Heatranite · → Heatran-Mega · Heat Wave, Protect
- Whimsicott: Protect, Moonblast

### 257. Loss in 6 turns (2026-12-20)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Farigiraf: Thunderbolt, Helping Hand
- Sneasler: @ Focus Sash · Rock Slide, Close Combat
- Torkoal (fainted): Weather Ball, Eruption
- Staraptor: Intimidate

### 258. Win in 7 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Ninetales-Alola (fainted): Aurora Veil, Freeze-Dry, Blizzard
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect
- Farigiraf (fainted): Psychic, Trick Room
- Regidrago (fainted): Dragon Energy, Protect

### 259. Loss in 7 turns (2026-12-20)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Annihilape (fainted): @ Sitrus Berry · Defiant · Bulk Up, Protect, Rage Fist
- Dragapult (fainted): Dragon Darts
- Golisopod: @ Golisopite · → Golisopod-Mega · Protect, Leech Life, Iron Head
- Archaludon: Stamina · Dragon Pulse

### 260. Win in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Primarina (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Raichu (fainted): Fake Out, Protect

### 261. Loss in 5 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Heatran: Protect, Heat Wave
- Indeedee-F (fainted): Follow Me
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird

### 262. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott (fainted)
- Regidrago (fainted): Protect, Dragon Energy
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave, Protect, Earth Power
- Rillaboom (fainted): Fake Out, Grassy Glide

### 263. Win in 7 turns (2026-12-20)

Team preview: Metagross, Latios, Regieleki, Incineroar, Primarina, Rillaboom

- Primarina (fainted): Hyper Voice, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide, High Horsepower
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Darkest Lariat
- Regieleki (fainted): Thunderbolt

### 264. Win in 8 turns (2026-12-20)

Team preview: Weavile, Incineroar, Grimmsnarl, Staraptor, Sinistcha, Sylveon

- Weavile (fainted): @ Focus Sash · Fake Out, Psycho Cut
- Sylveon (fainted)
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost, Brave Bird
- Grimmsnarl (fainted): Fake Out, Scary Face

### 265. Loss in 14 turns (2026-12-20)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Incineroar (fainted): Intimidate · Darkest Lariat, Flare Blitz
- Regidrago (fainted): Dragon Energy
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Farigiraf: @ Sitrus Berry · Psyshock, Trick Room, Protect

### 266. Loss in 5 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Heatran: @ Shuca Berry · Heat Wave, Earth Power
- Primarina (fainted): Protect, Moonblast
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat

### 267. Loss in 5 turns (2026-12-20)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Armarouge: Weak Armor · Expanding Force
- Sneasler: @ Psychic Seed · Dire Claw, Close Combat, Rock Slide, Protect
- Indeedee-F (fainted): Psyshock
- Kingambit

### 268. Loss in 7 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Parting Shot, Flare Blitz, Darkest Lariat
- Gholdengo: Protect

### 269. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran: @ Shuca Berry · Flash Cannon
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Protect, Close Combat
- Kingambit: Defiant · Low Kick, Kowtow Cleave, Iron Head

### 270. Loss in 9 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Moonblast, Protect, Tailwind
- Glimmora (fainted): @ Focus Sash · Power Gem
- Garchomp: Rock Slide, Stomping Tantrum
- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs, Protect, Stomping Tantrum, Bullet Punch

### 271. Loss in 8 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect
- Volcarona (fainted): Heat Wave, Protect, Quiver Dance, Struggle Bug
- Raichu: Fake Out, Focus Blast
- Basculegion: Last Respects

### 272. Loss in 6 turns (2026-12-20)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Camerupt: @ Cameruptite · → Camerupt-Mega · Heat Wave, Ancient Power
- Farigiraf: @ Grassy Seed · Psychic, Trick Room, Thunderbolt
- Rillaboom: Fake Out, U-turn

### 273. Win in 9 turns (2026-12-20)

Team preview: Froslass, Regieleki, Heatran, Kingambit, Rillaboom, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Protect, Aurora Veil
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Acrobatics, Dire Claw, Protect
- Kingambit (fainted): Defiant · Sucker Punch

### 274. Win in 5 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Rillaboom (fainted): Fake Out
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Zap Cannon
- Basculegion (fainted): Flip Turn, Last Respects
- Floette-Eternal (fainted): Protect

### 275. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch, Protect
- Pelipper: Hurricane, Weather Ball
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl: Reflect, Spirit Break

### 276. Loss in 4 turns (2026-12-20)

Team preview: Whimsicott, Staraptor, Regidrago, Gholdengo, Delphox, Tsareena

- Regidrago: Dragon Energy, Earth Power
- Gholdengo: Shadow Ball
- Tsareena (fainted): High Jump Kick

### 277. Win in 5 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Sneasler (fainted): @ White Herb · Close Combat
- Staraptor (fainted): Intimidate · Protect

### 278. Win in 6 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Basculegion (fainted): Liquidation, Protect
- Heatran (fainted): Power Gem
- Regidrago (fainted): Protect, Dragon Energy

### 279. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch
- Pelipper (fainted): @ Sitrus Berry · Hurricane
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon: Stamina · Snarl, Electro Shot

### 280. Loss in 7 turns (2026-12-20)

Team preview: Golisopod, Pelipper, Archaludon, Basculegion-F, Raichu, Sneasler

- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Sucker Punch, Iron Head
- Basculegion-F: Protect
- Pelipper: @ Damp Rock
- Archaludon: Stamina · Electro Shot, Protect

### 281. Win in 8 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): Intimidate
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide
- Milotic (fainted): @ Sitrus Berry · Protect, Icy Wind, Ice Beam

### 282. Win in 5 turns (2026-12-20)

Team preview: Kingambit, Incineroar, Latios, Primarina, Meganium, Salamence

- Primarina (fainted): Calm Mind, Protect, Moonblast
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Latios (fainted): Luster Purge
- Meganium (fainted): @ Meganiumite · → Meganium-Mega · Protect, Solar Beam

### 283. Win in 7 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Regidrago (fainted): Earth Power, Dragon Energy
- Incineroar (fainted): Intimidate · Fake Out
- Gholdengo (fainted): Shadow Ball, Nasty Plot, Make It Rain

### 284. Win in 6 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Staraptor (fainted): Intimidate · Brave Bird
- Sneasler (fainted): Gunk Shot, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide, High Horsepower
- Primarina (fainted): Protect

### 285. Loss in 5 turns (2026-12-20)

Team preview: Regidrago, Metagross, Kingambit, Dragonite, Whimsicott, Gengar

- Regidrago (fainted): Dragon Energy
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball
- Dragonite: Extreme Speed
- Kingambit: Kowtow Cleave

### 286. Loss in 5 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott (fainted): Tailwind, Moonblast
- Regidrago (fainted): Dragon Energy
- Rillaboom: Grassy Glide
- Basculegion: Wave Crash

### 287. Loss in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod: @ Golisopite · → Golisopod-Mega · Protect, Leech Life, Iron Head, Sucker Punch
- Basculegion-F (fainted): @ Focus Sash · Muddy Water
- Pelipper: Weather Ball
- Archaludon: Stamina · Electro Shot, Dragon Pulse

### 288. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Regidrago: Protect, Dragon Energy, Draco Meteor
- Heatran (fainted): Heat Wave
- Farigiraf

### 289. Loss in 9 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Ninetales-Alola: Aurora Veil, Blizzard
- Regidrago (fainted): Dragon Energy
- Farigiraf: Helping Hand
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird

### 290. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Talonflame, Regidrago, Gyarados, Rillaboom, Sneasler

- Rillaboom: U-turn, Wood Hammer, Fake Out
- Sneasler (fainted): @ Grassy Seed · Fake Out, Protect, Close Combat
- Talonflame (fainted): Protect, Brave Bird
- Regidrago (fainted)

### 291. Win in 9 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Primarina (fainted): Moonblast, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate
- Gengar (fainted): Sludge Bomb, Protect, Perish Song

### 292. Win in 5 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega
- Grimmsnarl (fainted): Reflect
- Archaludon (fainted): Stamina · Electro Shot, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 293. Win in 8 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Helping Hand, Psychic
- Regidrago (fainted): Protect, Dragon Energy, Earth Power
- Heatran (fainted): Earth Power
- Basculegion (fainted): Last Respects, Protect

### 294. Loss in 4 turns (2026-12-20)

Team preview: Charizard, Froslass, Whimsicott, Regidrago, Heatran, Rillaboom

- Regidrago (fainted): Protect, Dragon Energy
- Heatran: @ Air Balloon · Earth Power, Heat Wave, Protect
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 295. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Charizard, Kingambit, Regidrago, Rillaboom, Sneasler

- Regidrago: Dragon Energy
- Rillaboom (fainted): Fake Out, Grassy Glide
- Kingambit (fainted)
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Solar Beam

### 296. Loss in 8 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago (fainted): Protect, Dragon Energy, Earth Power
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Whimsicott (fainted): Tailwind, Light Screen, Moonblast
- Gholdengo: Shadow Ball, Make It Rain, Nasty Plot

### 297. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect
- Primarina (fainted): Protect
- Heatran (fainted): Protect, Earth Power
- Sneasler (fainted): Fake Out

### 298. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Swampert, Farigiraf, Rillaboom, Basculegion

- Archaludon (fainted): Stamina · Electro Shot, Protect
- Pelipper (fainted): Tailwind, Hurricane
- Farigiraf (fainted): @ Sitrus Berry
- Swampert: Protect

### 299. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Primarina: @ Grassy Seed · Calm Mind, Hyper Voice, Protect
- Rillaboom: Fake Out, Grassy Glide

### 300. Loss in 4 turns (2026-12-20)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Basculegion: Wave Crash
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Protect, Hyper Voice
- Kingambit (fainted)
- Sneasler: @ White Herb · Close Combat

### 301. Win in 5 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Moonblast
- Armarouge (fainted): Protect
- Regidrago (fainted): Dragon Energy
- Indeedee-F (fainted): Follow Me

### 302. Loss in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler: @ White Herb · Close Combat, Fake Out
- Heatran (fainted): Heat Wave, Earth Power
- Rillaboom (fainted): Grassy Glide

### 303. Loss in 6 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago (fainted): Dragon Energy, Protect, Earth Power
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Whimsicott: Tailwind, Light Screen
- Gholdengo

### 304. Win in 3 turns (2026-12-20)

Team preview: Kingambit, Indeedee-F, Sneasler, Armarouge, Raichu, Staraptor

- Armarouge (fainted): Protect, Armor Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Kingambit (fainted): @ Focus Sash · Iron Head
- Indeedee-F (fainted)

### 305. Win in 9 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Indeedee-F (fainted): Protect, Follow Me
- Runerigus (fainted): @ Sitrus Berry · Protect, Body Press
- Heatran (fainted): Heat Wave, Protect
- Primarina (fainted)

### 306. Loss in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast
- Volcarona: Heat Wave, Quiver Dance, Struggle Bug, Protect
- Basculegion (fainted): Wave Crash, Last Respects
- Raichu (fainted)

### 307. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Basculegion: Wave Crash
- Staraptor: Intimidate

### 308. Win in 5 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Sneasler, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Protect, Draining Kiss
- Incineroar (fainted): Intimidate
- Sneasler (fainted): @ White Herb · Dire Claw
- Rillaboom (fainted): Wood Hammer

### 309. Win in 7 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Moonblast, Hyper Voice
- Armarouge (fainted): Heat Wave, Protect
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Double-Edge
- Indeedee-F (fainted): Follow Me

### 310. Win in 7 turns (2026-12-20)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Indeedee-F (fainted): Trick Room, Follow Me, Helping Hand
- Sneasler (fainted): @ Psychic Seed
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird, Protect
- Armarouge (fainted): @ Focus Sash · Weak Armor · Expanding Force, Armor Cannon

### 311. Loss in 7 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Regidrago: Dragon Energy, Protect
- Ninetales-Alola: Hypnosis, Aurora Veil
- Heatran: Earth Power, Flash Cannon
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 312. Loss in 5 turns (2026-12-20)

Team preview: Sneasler, Sylveon, Venusaur, Indeedee-F, Regidrago, Charizard

- Indeedee-F
- Regidrago: Dragon Energy
- Sneasler (fainted): @ Psychic Seed
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Scorching Sands, Protect

### 313. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Swampert, Farigiraf, Rillaboom, Basculegion

- Archaludon (fainted): Stamina · Electro Shot
- Pelipper (fainted): Wide Guard, Weather Ball
- Farigiraf (fainted): @ Sitrus Berry · Helping Hand
- Basculegion (fainted): Wave Crash

### 314. Win in 6 turns (2026-12-20)

Team preview: Arcanine-Hisui, Milotic, Raichu, Staraptor, Gholdengo, Kingambit

- Arcanine-Hisui (fainted): Head Smash
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird
- Kingambit (fainted): Kowtow Cleave

### 315. Win in 2 turns (2026-12-20)

Team preview: Kingambit, Incineroar, Latios, Primarina, Meganium, Salamence

- Primarina (fainted): Calm Mind
- Kingambit (fainted)
- Salamence: Intimidate · Protect

### 316. Win in 7 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life
- Basculegion-F (fainted): @ Focus Sash · Protect, Muddy Water
- Pelipper (fainted)
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot, Dragon Pulse, Protect

### 317. Loss in 5 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina (fainted): Aqua Jet
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Heat Wave
- Regidrago: Dragon Energy, Draco Meteor
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Double-Edge, Tailwind

### 318. Win in 10 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago (fainted): Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost
- Whimsicott (fainted): Light Screen, Tailwind, Charm
- Gholdengo (fainted): Nasty Plot, Shadow Ball, Make It Rain, Protect

### 319. Loss in 10 turns (2026-12-20)

Team preview: Raichu, Staraptor, Primarina, Kingambit, Dragapult, Farigiraf

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Dragapult (fainted): Shadow Ball
- Staraptor (fainted): Intimidate · Tailwind, Brave Bird
- Primarina: Moonblast

### 320. Win in 7 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Primarina (fainted): Moonblast, Protect
- Gholdengo (fainted): Make It Rain, Shadow Ball
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect
- Rillaboom (fainted): Fake Out

### 321. Win in 5 turns (2026-12-20)

Team preview: Arcanine-Hisui, Milotic, Raichu, Staraptor, Gholdengo, Kingambit

- Raichu (fainted): Lightning Rod · Fake Out, Zap Cannon, Focus Blast
- Kingambit (fainted): Defiant · Swords Dance, Sucker Punch
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Gholdengo (fainted): Nasty Plot

### 322. Loss in 5 turns (2026-12-20)

Team preview: Kingambit, Regidrago, Metagross, Sinistcha-Masterpiece, Basculegion, Garchomp

- Regidrago (fainted): Dragon Energy
- Garchomp: Stomping Tantrum
- Kingambit
- Metagross

### 323. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Primarina, Incineroar, Rillaboom

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Protect, Fake Out, Zap Cannon
- Primarina: @ Grassy Seed · Calm Mind, Hyper Voice, Protect, Moonblast
- Rillaboom: Fake Out
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out

### 324. Loss in 5 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago: Dragon Energy
- Incineroar: Intimidate · Fake Out
- Raichu (fainted): @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Focus Blast
- Gholdengo: Make It Rain

### 325. Loss in 6 turns (2026-12-20)

Team preview: Regieleki, Basculegion, Rillaboom, Sneasler, Froslass, Heatran

- Regieleki: Protect, Thunderbolt, Volt Switch
- Basculegion: Aqua Jet
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball

### 326. Loss in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast
- Rillaboom: High Horsepower, Wood Hammer
- Basculegion: Last Respects
- Incineroar (fainted): Intimidate

### 327. Win in 9 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Make It Rain, Nasty Plot
- Milotic (fainted): @ Sitrus Berry · Icy Wind, Protect, Scald
- Excadrill (fainted): Iron Head, Protect

### 328. Win in 9 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Rillaboom (fainted): Fake Out, High Horsepower
- Gholdengo (fainted): Nasty Plot, Make It Rain, Protect
- Primarina (fainted): Protect, Hyper Voice
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect

### 329. Win in 8 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard, Protect, Shadow Ball
- Basculegion (fainted): Aqua Jet
- Kingambit (fainted): Low Kick, Sucker Punch
- Staraptor (fainted): Intimidate · Tailwind, Brave Bird

### 330. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Staraptor, Regidrago, Gholdengo, Delphox, Tsareena

- Regidrago (fainted): Dragon Energy
- Tsareena (fainted): @ Focus Sash · Power Whip, High Jump Kick
- Whimsicott (fainted): Moonblast, Tailwind
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect

### 331. Win in 8 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Rillaboom (fainted): Fake Out, U-turn
- Primarina (fainted): @ Grassy Seed · Calm Mind, Protect, Hyper Voice
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Kommo-o (fainted): @ Leftovers · Clanging Scales, Clangorous Soul, Protect

### 332. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Regieleki, Rillaboom, Heatran, Primarina, Basculegion

- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power
- Primarina: @ Focus Sash · Hyper Voice, Moonblast
- Rillaboom (fainted): Wood Hammer, Grassy Glide
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 333. Loss in 6 turns (2026-12-20)

Team preview: Sneasler, Regidrago, Whimsicott, Garchomp, Farigiraf, Charizard

- Sneasler: @ White Herb · Fake Out, Dire Claw, Close Combat
- Charizard: @ Charizardite Y · → Charizard-Mega-Y
- Garchomp (fainted): Dragon Claw
- Regidrago: Dragon Energy

### 334. Loss in 10 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect, Calm Mind
- Basculegion (fainted): Flip Turn, Wave Crash
- Incineroar: Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 335. Loss in 5 turns (2026-12-20)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Regidrago (fainted): Dragon Energy
- Sneasler (fainted): @ White Herb · Throat Chop, Close Combat
- Farigiraf (fainted): @ Sitrus Berry · Psyshock, Protect, Helping Hand
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 336. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Protect, Tailwind
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Garchomp (fainted): Stomping Tantrum
- Glimmora (fainted)

### 337. Loss in 5 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Whimsicott: Tailwind, Moonblast
- Regidrago (fainted): Protect, Dragon Energy
- Rillaboom (fainted): Wood Hammer
- Basculegion: Last Respects

### 338. Win in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Heatran (fainted): Protect
- Rillaboom (fainted): High Horsepower

### 339. Win in 12 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Heat Wave, Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Brave Bird
- Farigiraf (fainted): @ Sitrus Berry · Protect, Trick Room, Psychic
- Regidrago (fainted): Protect, Dragon Energy, Earth Power

### 340. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Protect
- Gholdengo (fainted): Shadow Ball
- Excadrill (fainted): @ Focus Sash · High Horsepower, Protect
- Staraptor (fainted): Intimidate

### 341. Loss in 8 turns (2026-12-20)

Team preview: Arcanine-Hisui, Milotic, Raichu, Staraptor, Gholdengo, Kingambit

- Arcanine-Hisui: @ Focus Sash · Flare Blitz, Protect
- Gholdengo (fainted): Make It Rain
- Kingambit (fainted): Kowtow Cleave, Protect
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird

### 342. Win in 6 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect
- Primarina (fainted)
- Rillaboom (fainted): Fake Out, Wood Hammer
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz

### 343. Win in 5 turns (2026-12-20)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Sneasler (fainted)
- Regidrago (fainted): Dragon Energy, Earth Power
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball
- Farigiraf (fainted): @ Sitrus Berry · Helping Hand

### 344. Win in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave, Flash Cannon
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic
- Regidrago (fainted): Dragon Energy, Protect
- Basculegion (fainted): Last Respects

### 345. Win in 6 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Salamence, Sneasler

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Fake Out, Parting Shot
- Salamence (fainted): Intimidate · Flamethrower
- Sneasler (fainted): @ White Herb · Protect, Dire Claw

### 346. Win in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Heat Wave
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect
- Regidrago (fainted): Protect

### 347. Win in 9 turns (2026-12-20)

Team preview: Kingambit, Regidrago, Metagross, Sinistcha-Masterpiece, Basculegion, Garchomp

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Psychic Fangs, Iron Head, Protect
- Basculegion (fainted): Wave Crash, Aqua Jet
- Garchomp (fainted): @ Sitrus Berry · Protect
- Kingambit (fainted): Defiant · Protect

### 348. Win in 8 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Staraptor (fainted): Intimidate · Tailwind
- Primarina (fainted): Hyper Voice
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Rillaboom (fainted): Grassy Glide

### 349. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper: Hurricane, Wide Guard, Tailwind
- Grimmsnarl: Parting Shot
- Swampert (fainted): @ Swampertite · → Swampert-Mega · Wave Crash, High Horsepower
- Archaludon: Stamina · Dragon Pulse, Flash Cannon

### 350. Win in 21 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Darkest Lariat, Parting Shot
- Regidrago (fainted): Dragon Energy
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Roost, Protect
- Gholdengo (fainted): Protect

### 351. Loss in 6 turns (2026-12-20)

Team preview: Delphox, Sneasler, Basculegion, Salamence, Kingambit, Garchomp

- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Psychic
- Kingambit (fainted): Defiant · Swords Dance, Sucker Punch, Protect
- Sneasler: @ White Herb · Fake Out, Dire Claw, Close Combat
- Basculegion: Aqua Jet

### 352. Win in 9 turns (2026-12-20)

Team preview: Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat, Gunk Shot
- Sylveon (fainted): Hyper Voice
- Basculegion (fainted): @ Focus Sash · Protect
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice

### 353. Loss in 5 turns (2026-12-20)

Team preview: Kingambit, Regidrago, Metagross, Sinistcha-Masterpiece, Basculegion, Garchomp

- Kingambit (fainted): Protect, Sucker Punch
- Garchomp (fainted): Earthquake, Stomping Tantrum
- Metagross: @ Metagrossite · → Metagross-Mega · Iron Head, Psychic Fangs
- Basculegion

### 354. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind, Protect, Brave Bird
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Primarina (fainted): Moonblast, Protect
- Rillaboom (fainted): Fake Out

### 355. Win in 7 turns (2026-12-20)

Team preview: Incineroar, Basculegion, Sneasler, Garchomp, Regidrago, Froslass

- Sneasler (fainted): @ White Herb · Close Combat, Gunk Shot
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Garchomp (fainted): Rock Slide, Stomping Tantrum, Poison Jab, Dragon Claw
- Regidrago (fainted): Protect

### 356. Win in 12 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted)
- Basculegion (fainted): Last Respects, Protect, Aqua Jet
- Farigiraf (fainted): @ Sitrus Berry · Psychic
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Brave Bird

### 357. Loss in 6 turns (2026-12-20)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Annihilape: @ Sitrus Berry · Defiant · Rage Fist, Bulk Up, Protect
- Dragapult (fainted): Dragon Darts, Protect
- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head

### 358. Win in 6 turns (2026-12-20)

Team preview: Froslass, Sneasler, Kingambit, Heatran, Basculegion, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect
- Kingambit (fainted): Sucker Punch
- Basculegion (fainted): Last Respects, Protect, Aqua Jet
- Sneasler (fainted)

### 359. Loss in 6 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Rillaboom: Grassy Glide
- Farigiraf: @ Sitrus Berry · Psychic, Protect, Trick Room
- Heatran: @ Heatranite · → Heatran-Mega · Heat Wave, Flash Cannon

### 360. Loss in 6 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): @ Occa Berry · Moonblast
- Glimmora (fainted): Power Gem
- Metagross: @ Metagrossite · → Metagross-Mega · Protect, Stomping Tantrum, Psychic Fangs
- Garchomp: Rock Slide

### 361. Loss in 6 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Earth Power, Flash Cannon
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat, Protect
- Basculegion (fainted): @ Focus Sash · Liquidation
- Regidrago (fainted): Draco Meteor

### 362. Loss in 8 turns (2026-12-20)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Indeedee-F (fainted): Trick Room, Follow Me
- Kingambit: Protect, Swords Dance, Kowtow Cleave, Sucker Punch
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Sneasler: Protect

### 363. Win in 9 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Protect, Fake Out
- Kommo-o (fainted): Clanging Scales
- Incineroar (fainted): Intimidate · Flare Blitz, Parting Shot
- Primarina (fainted): Protect, Moonblast

### 364. Win in 6 turns (2026-12-20)

Team preview: Farigiraf, Indeedee-F, Metagross, Regidrago, Sneasler, Torkoal

- Indeedee-F (fainted): Psychic, Follow Me
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Protect, Stomping Tantrum
- Farigiraf (fainted): @ Psychic Seed · Trick Room, Expanding Force
- Regidrago (fainted): Protect

### 365. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Wave Crash
- Pelipper (fainted): Hurricane
- Archaludon: Stamina · Electro Shot, Snarl
- Venusaur: Protect, Sludge Bomb

### 366. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran: Heat Wave
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Basculegion: Last Respects, Liquidation, Aqua Jet
- Regidrago: Protect, Dragon Energy

### 367. Win in 9 turns (2026-12-20)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Farigiraf (fainted): @ Sitrus Berry · Psychic, Thunderbolt
- Sneasler (fainted): Rock Slide
- Kingambit (fainted)
- Torkoal (fainted): Eruption

### 368. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo (fainted): Shadow Ball, Protect
- Heatran (fainted): @ Shuca Berry · Heat Wave
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird, Protect, Close Combat, Tailwind
- Primarina: Calm Mind, Hyper Voice, Moonblast

### 369. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran: Earth Power, Protect, Flash Cannon, Heat Wave
- Kingambit (fainted): Kowtow Cleave, Sucker Punch
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard

### 370. Loss in 6 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Roost, Brave Bird
- Whimsicott (fainted): Charm
- Gholdengo: Shadow Ball, Make It Rain, Protect
- Regidrago (fainted)

### 371. Loss in 8 turns (2026-12-20)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Indeedee-F (fainted): Trick Room, Follow Me
- Kingambit: Defiant · Protect, Kowtow Cleave, Sucker Punch
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird
- Raichu: Fake Out, Zap Cannon

### 372. Win in 10 turns (2026-12-20)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect, Perish Song, Shadow Ball, Sludge Bomb
- Incineroar (fainted): Intimidate · Fake Out
- Rillaboom (fainted): Fake Out
- Primarina (fainted): @ Grassy Seed · Protect, Hyper Voice, Calm Mind

### 373. Win in 8 turns (2026-12-20)

Team preview: Whimsicott, Regidrago, Indeedee-F, Sneasler, Charizard, Metagross

- Indeedee-F (fainted): Follow Me
- Regidrago (fainted): Dragon Energy, Protect
- Sneasler (fainted): @ Psychic Seed · Protect, Dire Claw
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Protect, Psychic Fangs

### 374. Loss in 7 turns (2026-12-20)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Roost, Brave Bird
- Gholdengo: Shadow Ball
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Whimsicott: Tailwind, Charm, Moonblast

### 375. Loss in 5 turns (2026-12-20)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Farigiraf (fainted): @ Sitrus Berry · Helping Hand, Trick Room, Psychic
- Kingambit (fainted): Defiant · Sucker Punch, Iron Head
- Torkoal: Eruption
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 376. Loss in 10 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Volcarona (fainted): Heat Wave, Quiver Dance, Struggle Bug
- Basculegion (fainted): Flip Turn, Last Respects
- Raichu: Fake Out, Protect, Focus Blast

### 377. Loss in 7 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Aqua Jet, Moonblast
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Heat Wave
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Double-Edge
- Indeedee-F: Follow Me

### 378. Loss in 14 turns (2026-12-20)

Team preview: Kingambit, Regidrago, Metagross, Sinistcha-Masterpiece, Basculegion, Garchomp

- Metagross (fainted): @ Metagrossite · → Metagross-Mega
- Sinistcha-Masterpiece (fainted): Matcha Gotcha, Rage Powder, Strength Sap
- Kingambit: Defiant · Protect, Iron Head, Low Kick, Sucker Punch
- Basculegion (fainted): Protect, Aqua Jet

### 379. Loss in 6 turns (2026-12-20)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Regidrago (fainted): Protect, Dragon Energy, Draco Meteor
- Whimsicott (fainted): Tailwind, Moonblast
- Basculegion: Wave Crash

### 380. Loss in 5 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Protect, High Horsepower, Wave Crash
- Archaludon: Stamina · Flash Cannon
- Pelipper
- Venusaur: Sleep Powder, Sludge Bomb

### 381. Loss in 11 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Knock Off
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Roost, Close Combat, Brave Bird
- Heatran (fainted): Heat Wave
- Indeedee-F (fainted): Psychic, Follow Me

### 382. Win in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Incineroar (fainted): Intimidate · Parting Shot
- Primarina (fainted): @ Grassy Seed · Moonblast, Protect
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 383. Loss in 4 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect
- Gholdengo: Make It Rain, Nasty Plot
- Tyranitar

### 384. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb, Shadow Ball
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Primarina: @ Grassy Seed · Moonblast, Hyper Voice, Protect, Calm Mind
- Rillaboom (fainted): Fake Out, U-turn, Wood Hammer

### 385. Win in 4 turns (2026-12-20)

Team preview: Regice, Froslass, Basculegion, Garchomp, Heatran, Primarina

- Heatran (fainted)
- Regice (fainted): Blizzard
- Primarina (fainted): @ Sitrus Berry
- Garchomp (fainted)

### 386. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Shadow Ball, Blizzard
- Primarina: Hyper Voice
- Heatran: Heat Wave

### 387. Loss in 10 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Kommo-o: Clanging Scales
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Parting Shot, Flare Blitz, Helping Hand
- Rillaboom (fainted): Wood Hammer, Fake Out, Grassy Glide

### 388. Loss in 7 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Aqua Jet, Hyper Voice, Moonblast
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Expanding Force, Stored Power
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Regidrago: Protect, Dragon Energy

### 389. Loss in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Rillaboom: High Horsepower

### 390. Loss in 6 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada: Triple Axel
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Brave Bird, Close Combat
- Indeedee-F (fainted): Psychic
- Heatran: Earth Power

### 391. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl: Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Weather Ball

### 392. Loss in 5 turns (2026-12-20)

Team preview: Spiritomb, Mawile, Annihilape, Maushold, Politoed, Archaludon

- Maushold (fainted): Follow Me
- Spiritomb: Trick Room, Pain Split, Foul Play, Destiny Bond
- Annihilape (fainted): Defiant · Stomping Tantrum
- Mawile: @ Mawilite · Intimidate · → Mawile-Mega · Iron Head, Play Rough

### 393. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Primarina: Calm Mind, Hyper Voice, Moonblast
- Rillaboom: Wood Hammer, Grassy Glide

### 394. Loss in 4 turns (2026-12-20)

Team preview: Salamence, Primarina, Rillaboom, Regidrago, Sneasler, Heatran

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Double-Edge, Protect
- Regidrago (fainted): Dragon Energy
- Rillaboom: Grassy Glide

### 395. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Sneasler: @ White Herb · Fake Out, Dire Claw, Close Combat, Protect
- Gengar: @ Gengarite · → Gengar-Mega · Sludge Bomb, Protect, Shadow Ball

### 396. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Rillaboom: Fake Out, Grassy Glide
- Heatran: Earth Power, Heat Wave

### 397. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Flash Cannon, Electro Shot
- Grimmsnarl (fainted): Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Pelipper: @ Sitrus Berry · Hurricane

### 398. Loss in 6 turns (2026-12-20)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic, Helping Hand
- Primarina (fainted): Protect, Dazzling Gleam, Hyper Voice
- Rillaboom: High Horsepower, Grassy Glide
- Kingambit: @ Chople Berry · Iron Head

### 399. Win in 6 turns (2026-12-20)

Team preview: Gengar, Snorlax, Incineroar, Scrafty, Kingambit, Rillaboom

- Kingambit (fainted): Protect, Sucker Punch
- Rillaboom (fainted): @ Eject Button · Fake Out
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Protect, Shadow Ball

### 400. Loss in 7 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect, Make It Rain
- Milotic (fainted): Scald, Ice Beam, Protect
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice
- Incineroar: @ Sitrus Berry · Intimidate · Darkest Lariat

### 401. Loss in 4 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Gengar: @ Gengarite · → Gengar-Mega · Protect, Icy Wind, Sludge Bomb, Shadow Ball
- Regidrago (fainted): Dragon Energy
- Kingambit: Kowtow Cleave

### 402. Win in 4 turns (2026-12-20)

Team preview: Gengar, Kingambit, Incineroar, Sneasler, Hippowdon, Rillaboom

- Sneasler (fainted): @ Grassy Seed · Protect, Rock Slide
- Hippowdon (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Rillaboom: Fake Out

### 403. Loss in 6 turns (2026-12-20)

Team preview: Altaria, Dragapult, Heatran, Archaludon, Rillaboom, Whimsicott

- Whimsicott (fainted): Tailwind, Encore
- Altaria: @ Altarianite · → Altaria-Mega · Hyper Voice, Fire Blast
- Archaludon (fainted): Dragon Pulse
- Rillaboom: Fake Out

### 404. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Whimsicott: Tailwind, Encore, Moonblast
- Regidrago (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Sneasler (fainted): @ White Herb · Dire Claw, Close Combat

### 405. Loss in 12 turns (2026-12-20)

Team preview: Registeel, Rillaboom, Talonflame, Raichu, Basculegion, Sylveon

- Sylveon (fainted): Calm Mind, Protect, Hyper Beam, Hyper Voice
- Talonflame (fainted): Quick Guard, Tailwind
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast
- Registeel: Iron Defense, Heavy Slam, Body Press, Protect

### 406. Loss in 6 turns (2026-12-20)

Team preview: Oranguru, Camerupt, Kangaskhan, Toxtricity-Low-Key, Farigiraf, Mawile

- Oranguru: Trick Room, Protect, Instruct, Psychic
- Kangaskhan (fainted): Fake Out
- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega · Eruption, Earth Power
- Toxtricity-Low-Key (fainted)

### 407. Loss in 3 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Garchomp (fainted): Stomping Tantrum
- Rillaboom: Grassy Glide
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 408. Win in 4 turns (2026-12-20)

Team preview: Chandelure, Whimsicott, Farigiraf, Regidrago, Rillaboom, Primarina

- Chandelure (fainted): @ Chandelurite · → Chandelure-Mega · Overheat
- Whimsicott (fainted): @ Focus Sash · Moonblast, Tailwind
- Regidrago (fainted)
- Primarina: Moonblast

### 409. Win in 4 turns (2026-12-20)

Team preview: Heatran, Samurott-Hisui, Zangoose, Whimsicott, Greninja, Ninetales-Alola

- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Greninja (fainted): Protect
- Ninetales-Alola (fainted)
- Zangoose (fainted)

### 410. Win in 13 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Sneasler (fainted)
- Heatran (fainted): Earth Power, Heat Wave, Protect
- Rillaboom (fainted): Wood Hammer, High Horsepower
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball

### 411. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Pelipper: Weather Ball

### 412. Loss in 6 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Rillaboom (fainted): Fake Out
- Milotic: Competitive · Scald, Protect, Ice Beam
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Incineroar (fainted): Intimidate · Fake Out

### 413. Loss in 6 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Dondozo (fainted): Protect, Order Up, Wave Crash
- Regidrago: Dragon Energy
- Tatsugiri-Stretchy (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Stretchy-Mega · Muddy Water
- Rillaboom: Fake Out

### 414. Win in 6 turns (2026-12-20)

Team preview: Sneasler, Alakazam, Indeedee-F, Whimsicott, Aerodactyl, Froslass

- Aerodactyl (fainted): @ Aerodactylite · → Aerodactyl-Mega · Dual Wingbeat
- Whimsicott (fainted): Tailwind, Encore, Endeavor
- Alakazam (fainted): Expanding Force
- Indeedee-F

### 415. Win in 9 turns (2026-12-20)

Team preview: Farfetch’d, Charizard, Espathra, Rillaboom, Incineroar, Basculegion

- Rillaboom (fainted): Fake Out, U-turn
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Ancient Power
- Farfetch’d (fainted)
- Basculegion (fainted): Last Respects, Protect, Aqua Jet

### 416. Loss in 16 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Flash Cannon, Electro Shot, Protect
- Grimmsnarl: Light Screen, Spirit Break
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Tailwind, Wide Guard
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 417. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Venusaur, Rhyperior, Farigiraf, Sylveon, Incineroar

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Ancient Power, Weather Ball
- Venusaur (fainted): @ Focus Sash · Sleep Powder, Sludge Bomb
- Sylveon: Hyper Voice, Detect
- Incineroar (fainted): @ Chople Berry · Intimidate · Darkest Lariat, Flare Blitz

### 418. Loss in 7 turns (2026-12-20)

Team preview: Oranguru, Camerupt, Kangaskhan, Toxtricity-Low-Key, Farigiraf, Mawile

- Farigiraf: @ Sitrus Berry · Trick Room, Helping Hand, Psychic
- Kangaskhan (fainted): Fake Out, Last Resort
- Camerupt: @ Cameruptite · → Camerupt-Mega · Eruption, Earth Power
- Toxtricity-Low-Key: Overdrive

### 419. Win in 5 turns (2026-12-20)

Team preview: Gengar, Garchomp, Weavile, Basculegion, Blaziken, Rillaboom

- Weavile (fainted): Pressure · Ice Spinner
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Shadow Ball, Destiny Bond, Sludge Bomb
- Garchomp (fainted): Earth Power, Dragon Pulse
- Blaziken (fainted): Close Combat

### 420. Win in 6 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Protect, Thunderbolt, Volt Switch
- Sneasler (fainted): @ Grassy Seed · Close Combat, Rock Tomb
- Rillaboom (fainted): Fake Out, Wood Hammer
- Garchomp (fainted)

### 421. Loss in 6 turns (2026-12-20)

Team preview: Excadrill, Gholdengo, Milotic, Sinistcha, Staraptor, Tyranitar

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Brave Bird
- Milotic (fainted): Icy Wind
- Sinistcha: Rage Powder, Trick Room, Matcha Gotcha
- Gholdengo

### 422. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Flash Cannon, Dragon Pulse, Protect

### 423. Win in 3 turns (2026-12-20)

Team preview: Gengar, Kingambit, Incineroar, Sneasler, Hippowdon, Rillaboom

- Sneasler (fainted): @ Grassy Seed · Rock Slide, Dire Claw
- Rillaboom (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega
- Hippowdon

### 424. Loss in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Protect, Make It Rain
- Milotic (fainted): Competitive · Scald, Protect, Ice Beam, Recover
- Incineroar (fainted): Intimidate · Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 425. Win in 6 turns (2026-12-20)

Team preview: Blastoise, Farigiraf, Vivillon, Incineroar, Sneasler, Kingambit

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Thunderbolt, Helping Hand
- Vivillon (fainted): @ Focus Sash · Sleep Powder, Rage Powder
- Sneasler (fainted): Fake Out
- Kingambit (fainted): Protect, Sucker Punch

### 426. Win in 3 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Sneasler (fainted): @ Grassy Seed · Dire Claw
- Rillaboom (fainted): Wood Hammer, High Horsepower

### 427. Win in 3 turns (2026-12-20)

Team preview: Froslass, Regieleki, Heatran, Rillaboom, Garchomp, Sylveon

- Regieleki (fainted): @ Focus Sash · Round, Protect
- Sylveon (fainted): Round
- Froslass (fainted): @ Froslassite · → Froslass-Mega

### 428. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Protect, Shadow Ball
- Rillaboom: Wood Hammer
- Heatran (fainted)
- Sneasler: @ Grassy Seed · Close Combat, Dire Claw

### 429. Loss in 5 turns (2026-12-20)

Team preview: Raichu, Primarina, Heatran, Rillaboom, Flamigo, Latias

- Flamigo (fainted): @ Focus Sash
- Primarina: @ Sitrus Berry · Moonblast, Hyper Voice
- Heatran (fainted): Heat Wave
- Latias: @ Latiasite · → Latias-Mega · Mist Ball

### 430. Loss in 9 turns (2026-12-20)

Team preview: Kangaskhan, Farigiraf, Torkoal, Sylveon, Dondozo, Tatsugiri

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Thunderbolt, Helping Hand
- Tatsugiri: @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Protect, Baton Pass, Draco Meteor, Muddy Water
- Sylveon (fainted): Hyper Voice
- Torkoal (fainted): Weather Ball

### 431. Loss in 11 turns (2026-12-20)

Team preview: Sneasler, Basculegion, Floette-Eternal, Archaludon, Pelipper, Incineroar

- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot, Fake Out
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect
- Pelipper: Tailwind
- Archaludon: Stamina · Protect, Dragon Pulse, Electro Shot

### 432. Win in 2 turns (2026-12-20)

Team preview: Garchomp, Heatran, Rillaboom, Porygon-Z, Regieleki, Sneasler

- Regieleki: @ Focus Sash · Thunderbolt, Volt Switch
- Heatran (fainted)
- Rillaboom: Grassy Glide

### 433. Win in 9 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina
- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Wide Guard

### 434. Loss in 7 turns (2026-12-20)

Team preview: Metagross, Whimsicott, Garchomp, Milotic, Rillaboom, Floette-Eternal

- Garchomp (fainted): Dragon Claw, Protect, Rock Slide
- Whimsicott (fainted): Tailwind, Encore
- Rillaboom: Wood Hammer, U-turn, Fake Out
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Dazzling Gleam

### 435. Win in 7 turns (2026-12-20)

Team preview: Rillaboom, Gengar, Incineroar, Swampert, Politoed, Archaludon

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Protect
- Incineroar (fainted): @ Chople Berry · Intimidate · Protect, Parting Shot, Fake Out
- Politoed: Weather Ball
- Swampert (fainted)

### 436. Loss in 4 turns (2026-12-20)

Team preview: Dragapult, Staraptor, Heatran, Sneasler, Ninetales-Alola, Raichu

- Dragapult (fainted): Draco Meteor
- Ninetales-Alola (fainted): Aurora Veil, Blizzard
- Raichu: @ Raichunite X · → Raichu-Mega-X · Volt Tackle

### 437. Win in 1 turns (2026-12-20)

Team preview: Garchomp, Heatran, Rillaboom, Porygon-Z, Regieleki, Sneasler

- Garchomp: Protect
- Porygon-Z (fainted)

### 438. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki: Volt Switch, Thunderbolt, Protect
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Blizzard
- Rillaboom: Fake Out, Wood Hammer, High Horsepower

### 439. Win in 7 turns (2026-12-20)

Team preview: Goodra-Hisui, Garchomp, Flamigo, Rillaboom, Glimmora, Incineroar

- Goodra-Hisui (fainted): Sap Sipper · Heavy Slam, Body Press, Dragon Cheer
- Rillaboom (fainted): Grassy Glide
- Flamigo (fainted): Protect, Brave Bird
- Garchomp (fainted): Rock Slide, Earthquake

### 440. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon: Stamina · Electro Shot
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Wide Guard

### 441. Loss in 8 turns (2026-12-20)

Team preview: Farigiraf, Golisopod, Hatterene, Abomasnow, Incineroar, Primarina

- Farigiraf (fainted): Trick Room, Twin Beam, Hyper Voice
- Incineroar: Intimidate · Fake Out, Darkest Lariat
- Hatterene (fainted): Protect, Dazzling Gleam
- Golisopod: @ Golisopite · → Golisopod-Mega · Drill Run, Sucker Punch

### 442. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Goodra-Hisui, Ninetales-Alola, Rillaboom, Farigiraf, Heatran

- Regieleki: Volt Switch
- Ninetales-Alola: Aurora Veil, Blizzard, Dazzling Gleam
- Heatran: Heat Wave, Ancient Power

### 443. Win in 8 turns (2026-12-20)

Team preview: Indeedee-F, Gardevoir, Abomasnow, Aromatisse, Rhyperior, Quaquaval

- Indeedee-F (fainted): @ Psychic Seed · Trick Room, Helping Hand, Follow Me
- Gardevoir (fainted): @ Gardevoirite · → Gardevoir-Mega · Shadow Ball
- Rhyperior (fainted): Ice Punch, High Horsepower, Protect, Crunch
- Aromatisse (fainted): @ Babiri Berry · Dazzling Gleam, Trick Room

### 444. Loss in 7 turns (2026-12-20)

Team preview: Garchomp, Heatran, Rillaboom, Porygon-Z, Regieleki, Sneasler

- Garchomp: @ Garchompite · → Garchomp-Mega · Protect, Stomping Tantrum, Draco Meteor
- Regieleki (fainted): Thunderbolt
- Rillaboom (fainted): Fake Out
- Sneasler: @ White Herb · Dire Claw, Close Combat, Coaching

### 445. Loss in 10 turns (2026-12-20)

Team preview: Sinistcha, Basculegion, Archaludon, Floette-Eternal, Pelipper, Incineroar

- Incineroar: Intimidate · Fake Out, Flare Blitz, Parting Shot
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect
- Pelipper: Tailwind, Weather Ball, Wide Guard
- Archaludon: Stamina · Protect, Electro Shot

### 446. Loss in 7 turns (2026-12-20)

Team preview: Regidrago, Indeedee-F, Sneasler, Whimsicott, Charizard, Basculegion

- Regidrago: Dragon Energy, Draco Meteor
- Whimsicott: Moonblast, Tailwind
- Indeedee-F (fainted): @ Sitrus Berry · Follow Me
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball

### 447. Loss in 9 turns (2026-12-20)

Team preview: Gengar, Kingambit, Incineroar, Sneasler, Hippowdon, Rillaboom

- Hippowdon (fainted): Yawn, Protect, High Horsepower
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Gengar: @ Gengarite · → Gengar-Mega · Protect, Perish Song
- Rillaboom (fainted): Fake Out

### 448. Win in 2 turns (2026-12-20)

Team preview: Regieleki, Aurorus, Porygon-Z, Raichu, Pincurchin, Grimmsnarl

- Pincurchin: Protect, Sucker Punch
- Regieleki (fainted): Protect, Rising Voltage

### 449. Win in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Wide Guard

### 450. Win in 4 turns (2026-12-20)

Team preview: Regieleki, Goodra-Hisui, Ninetales-Alola, Rillaboom, Farigiraf, Heatran

- Farigiraf (fainted)
- Heatran (fainted): Ancient Power
- Rillaboom (fainted): Fake Out
- Goodra-Hisui (fainted): Sap Sipper · Ice Beam

### 451. Win in 1 turns (2026-12-20)

Team preview: Latios, Floette-Eternal, Incineroar, Sneasler, Heatran, Rillaboom

- Latios (fainted)
- Rillaboom: @ Grassy Seed · Earth Power

### 452. Win in 0 turns (2026-12-20)

Team preview: Lucario, Rillaboom, Cinderace, Dragapult, Latias, Gliscor


### 453. Win in 4 turns (2026-12-20)

Team preview: Lucario, Mamoswine, Sneasler, Arcanine-Hisui, Sableye, Meganium

- Meganium (fainted): @ Meganiumite · → Meganium-Mega · Dazzling Gleam
- Sableye (fainted): Foul Play, Reflect
- Mamoswine (fainted)
- Sneasler (fainted): Fake Out

### 454. Loss in 5 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Make It Rain, Shadow Ball
- Milotic: Competitive · Scald
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 455. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Rillaboom: Wood Hammer
- Sneasler: @ Grassy Seed · Rock Tomb, Dire Claw

### 456. Win in 7 turns (2026-12-20)

Team preview: Latios, Annihilape, Raichu, Rillaboom, Ninetales-Alola, Heatran

- Latios (fainted): Tailwind
- Annihilape (fainted): Rage Fist
- Rillaboom (fainted): Fake Out, Grassy Glide
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave, Protect

### 457. Win in 11 turns (2026-12-20)

Team preview: Clefable, Heatran, Incineroar, Rillaboom, Latias, Floette-Eternal

- Heatran (fainted): @ Shuca Berry · Protect, Heat Wave
- Incineroar (fainted): Intimidate · Fake Out, Parting Shot
- Latias (fainted): Tailwind, Mist Ball
- Rillaboom (fainted): Fake Out, U-turn, High Horsepower, Wood Hammer

### 458. Win in 9 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Sneasler (fainted): @ Grassy Seed · Fake Out, Dire Claw
- Heatran (fainted): Protect, Earth Power
- Rillaboom (fainted): Fake Out
- Garchomp (fainted): Stomping Tantrum

### 459. Win in 7 turns (2026-12-20)

Team preview: Charizard, Whimsicott, Gholdengo, Sneasler, Rillaboom, Regidrago

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Rillaboom (fainted): Fake Out, High Horsepower
- Regidrago (fainted)
- Sneasler (fainted): Gunk Shot, Protect

### 460. Win in 7 turns (2026-12-20)

Team preview: Staraptor, Gholdengo, Incineroar, Rillaboom, Sinistcha, Palafin

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Gholdengo (fainted): Make It Rain, Shadow Ball, Nasty Plot
- Rillaboom (fainted): Fake Out, Wood Hammer
- Sinistcha (fainted): Rage Powder

### 461. Win in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 462. Win in 8 turns (2026-12-20)

Team preview: Ninetales-Alola, Annihilape, Lycanroc-Dusk, Skeledirge, Garchomp, Porygon-Z

- Garchomp (fainted): @ Garchompite Z · → Garchomp-Mega-Z · Protect, Draco Meteor, Power Gem
- Porygon-Z (fainted): Protect, Ice Beam
- Annihilape (fainted): Bulk Up
- Lycanroc-Dusk (fainted): Protect, Psychic Fangs

### 463. Loss in 4 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Gholdengo (fainted): Nasty Plot, Shadow Ball
- Arcanine-Hisui (fainted): @ Focus Sash · Flare Blitz, Head Smash
- Rillaboom: Grassy Glide

### 464. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot
- Rillaboom (fainted): Fake Out, Grassy Glide
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Draco Meteor
- Basculegion: @ Focus Sash · Last Respects, Aqua Jet, Liquidation

### 465. Win in 9 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot, Protect
- Pelipper (fainted): Hurricane, Weather Ball

### 466. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Heatran: Heat Wave
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Garchomp (fainted)
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 467. Win in 7 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega
- Milotic (fainted): Competitive
- Gholdengo (fainted): Make It Rain, Shadow Ball, Protect
- Excadrill (fainted): @ Focus Sash · Protect, Iron Head

### 468. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor
- Sneasler (fainted): @ White Herb · Close Combat, Fake Out
- Rillaboom (fainted)
- Basculegion: @ Focus Sash · Protect, Last Respects

### 469. Win in 6 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Whimsicott (fainted): Tailwind, Moonblast
- Regidrago (fainted): Dragon Energy
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Stomping Tantrum
- Indeedee-F (fainted): Psychic, Protect

### 470. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp: Rock Slide, Dragon Claw
- Rillaboom (fainted): Fake Out
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Sneasler: @ Grassy Seed · Close Combat

### 471. Loss in 4 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Kingambit (fainted): Defiant · Kowtow Cleave, Sucker Punch
- Garchomp: Rock Slide, Stomping Tantrum, Protect
- Regidrago: Dragon Energy

### 472. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Kingambit (fainted): @ Chople Berry · Defiant · Kowtow Cleave, Low Kick, Sucker Punch
- Sneasler: Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Basculegion: Last Respects, Wave Crash

### 473. Loss in 4 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp (fainted): Poison Jab
- Rillaboom: Fake Out, Wood Hammer, High Horsepower
- Regieleki: Volt Switch, Thunderbolt
- Sneasler (fainted): @ Grassy Seed · Fake Out

### 474. Win in 7 turns (2026-12-20)

Team preview: Gengar, Rillaboom, Blaziken, Kingambit, Ninetales-Alola, Regidrago

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Shadow Ball
- Regidrago (fainted): Dragon Energy, Draco Meteor
- Ninetales-Alola (fainted): Protect, Blizzard
- Rillaboom (fainted): Fake Out

### 475. Loss in 5 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper: Weather Ball
- Archaludon: Stamina · Snarl, Electro Shot

### 476. Loss in 4 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Rillaboom (fainted): Fake Out
- Basculegion: @ Focus Sash · Aqua Jet, Liquidation

### 477. Win in 3 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Garchomp, Basculegion, Sneasler

- Garchomp: @ Garchompite Z · → Garchomp-Mega-Z · Protect
- Rillaboom
- Incineroar: Intimidate · Parting Shot
- Basculegion (fainted)

### 478. Win in 9 turns (2026-12-20)

Team preview: Pelipper, Venusaur, Archaludon, Charizard, Swampert, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Venusaur (fainted): @ Focus Sash · Sleep Powder, Sludge Bomb
- Swampert (fainted): Ice Punch
- Grimmsnarl (fainted): Spirit Break, Reflect, Parting Shot

### 479. Loss in 5 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Tailwind
- Rillaboom (fainted): Wood Hammer
- Basculegion: @ Focus Sash · Last Respects
- Sneasler: @ White Herb · Fake Out, Dire Claw, Close Combat

### 480. Win in 7 turns (2026-12-20)

Team preview: Zangoose, Scovillain, Swalot, Farigiraf, Torkoal, Azumarill

- Swalot (fainted): @ Sitrus Berry · Ice Beam, Yawn, Protect, Gunk Shot
- Scovillain (fainted): @ Scovillainite · Moody · → Scovillain-Mega · Protect, Flamethrower, Rage Powder
- Farigiraf (fainted)
- Zangoose (fainted): Fake Out

### 481. Loss in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Rillaboom (fainted): Grassy Glide, Wood Hammer, High Horsepower
- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Darkest Lariat, Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Tailwind, Hyper Voice
- Gholdengo: Shadow Ball

### 482. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Arcanine-Hisui, Rillaboom, Sneasler, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard, Shadow Ball
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash
- Rillaboom (fainted): Fake Out, Grassy Glide
- Sneasler (fainted): @ Grassy Seed · Fake Out, Close Combat, Coaching

### 483. Loss in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Draco Meteor, Hyper Voice, Tailwind
- Rillaboom: Fake Out, High Horsepower
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat

### 484. Win in 7 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Heatran (fainted): Heat Wave
- Rillaboom (fainted): Wood Hammer
- Sneasler (fainted): @ Grassy Seed · Fake Out, Rock Tomb, Dire Claw

### 485. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break
- Pelipper (fainted)
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 486. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Grimmsnarl (fainted): Spirit Break, Parting Shot
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Weather Ball
- Archaludon (fainted): Stamina · Protect, Electro Shot

### 487. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse
- Pelipper (fainted): Weather Ball
- Basculegion-F (fainted): @ Focus Sash
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life

### 488. Win in 6 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain
- Milotic (fainted): Competitive · Protect, Scald, Ice Beam
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat, Parting Shot
- Salamence (fainted): Intimidate

### 489. Loss in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot, Fake Out
- Rillaboom (fainted): Wood Hammer
- Basculegion (fainted): Last Respects
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice

### 490. Win in 9 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): @ Gengarite · → Gengar-Mega
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Flare Blitz, Helping Hand
- Kommo-o (fainted): Protect, Aura Sphere
- Primarina (fainted): @ Grassy Seed · Calm Mind, Moonblast

### 491. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Rillaboom, Blaziken, Kingambit, Ninetales-Alola, Regidrago

- Rillaboom (fainted): Grassy Glide
- Blaziken: @ Blazikenite · Speed Boost · → Blaziken-Mega · Protect, Flare Blitz
- Kingambit (fainted): Swords Dance, Kowtow Cleave, Protect, Sucker Punch
- Ninetales-Alola (fainted)

### 492. Loss in 3 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Garchomp (fainted): Stomping Tantrum
- Rillaboom: Grassy Glide
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 493. Win in 6 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect, Make It Rain
- Milotic (fainted): Competitive · Ice Beam, Scald, Protect
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Rillaboom (fainted)

### 494. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Charizard, Kingambit, Regidrago, Rillaboom, Sneasler

- Regidrago: Dragon Energy
- Sneasler (fainted): @ White Herb · Gunk Shot
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Solar Beam
- Rillaboom (fainted): Fake Out, Grassy Glide

### 495. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball, Heat Wave
- Grimmsnarl (fainted): Reflect
- Archaludon: Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry

### 496. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard, Shadow Ball
- Sneasler: @ White Herb · Fake Out
- Rillaboom: Fake Out, High Horsepower

### 497. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect, Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon: Stamina · Electro Shot, Dragon Pulse
- Pelipper (fainted): @ Sitrus Berry · Wide Guard

### 498. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Pelipper: @ Sitrus Berry · Weather Ball
- Archaludon: Stamina · Dragon Pulse, Protect

### 499. Loss in 5 turns (2026-12-20)

Team preview: Altaria, Dragapult, Heatran, Archaludon, Rillaboom, Talonflame

- Archaludon (fainted): Flash Cannon, Dragon Pulse
- Heatran: @ Shuca Berry · Flash Cannon, Heat Wave, Earth Power
- Altaria: @ Altarianite · → Altaria-Mega · Hyper Voice

### 500. Win in 6 turns (2026-12-20)

Team preview: Chandelure, Weavile, Whimsicott, Mamoswine, Cobalion, Latias

- Weavile (fainted): @ Focus Sash · Knock Off
- Mamoswine (fainted): High Horsepower
- Chandelure (fainted): @ Chandelurite · → Chandelure-Mega · Protect, Heat Wave, Shadow Ball
- Latias (fainted): Draco Meteor

### 501. Loss in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice, Tailwind, Protect
- Milotic (fainted): Protect, Ice Beam, Scald
- Gholdengo (fainted): Protect, Thunderbolt

### 502. Loss in 9 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast
- Primarina: Calm Mind, Hyper Voice, Moonblast
- Arcanine-Hisui (fainted): Protect
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 503. Loss in 5 turns (2026-12-20)

Team preview: Archaludon, Pelipper, Swampert, Golisopod, Whimsicott, Basculegion

- Archaludon: Electro Shot, Protect, Dragon Pulse
- Basculegion
- Pelipper (fainted): Weather Ball, Protect
- Swampert: Wave Crash

### 504. Loss in 7 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Protect, Make It Rain
- Milotic: Scald, Protect, Ice Beam
- Incineroar: Intimidate · Flare Blitz, Darkest Lariat

### 505. Loss in 5 turns (2026-12-20)

Team preview: Basculegion, Kingambit, Whimsicott, Sneasler, Garchomp, Charizard

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Kingambit (fainted): @ Chople Berry · Defiant · Kowtow Cleave, Sucker Punch
- Sneasler (fainted)
- Basculegion: Last Respects

### 506. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Tailwind, Close Combat
- Gholdengo: Make It Rain, Shadow Ball, Protect
- Rillaboom (fainted): Fake Out
- Arcanine-Hisui: @ Focus Sash · Flare Blitz

### 507. Loss in 5 turns (2026-12-20)

Team preview: Indeedee-F, Gardevoir, Abomasnow, Aromatisse, Rhyperior, Krookodile

- Indeedee-F: @ Psychic Seed · Trick Room, Helping Hand, Psychic
- Krookodile (fainted): Intimidate · Protect, Gunk Shot
- Abomasnow: @ Abomasite · → Abomasnow-Mega · Earth Power, Blizzard

### 508. Loss in 6 turns (2026-12-20)

Team preview: Blaziken, Kingambit, Farigiraf, Primarina, Regieleki, Baxcalibur

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Twin Beam, Helping Hand
- Primarina: Protect, Moonblast, Hyper Voice
- Baxcalibur (fainted): Ice Shard
- Blaziken: Detect

### 509. Loss in 7 turns (2026-12-20)

Team preview: Sneasler, Basculegion, Floette-Eternal, Archaludon, Pelipper, Incineroar

- Sneasler (fainted): @ White Herb · Dire Claw
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Parting Shot
- Pelipper (fainted): Hurricane, Tailwind
- Archaludon: Stamina · Protect, Dragon Pulse

### 510. Win in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Heatran (fainted): Heat Wave
- Rillaboom (fainted): Fake Out, Grassy Glide
- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Garchomp (fainted): Poison Jab

### 511. Win in 6 turns (2026-12-20)

Team preview: Farigiraf, Golisopod, Hatterene, Abomasnow, Incineroar, Primarina

- Farigiraf (fainted): Trick Room, Hyper Voice
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head
- Abomasnow (fainted)

### 512. Loss in 5 turns (2026-12-20)

Team preview: Blaziken, Kingambit, Farigiraf, Primarina, Regieleki, Baxcalibur

- Kingambit: Defiant · Protect, Sucker Punch, Iron Head
- Blaziken (fainted)
- Regieleki (fainted): Thunderbolt
- Baxcalibur: High Horsepower

### 513. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Heatran: Heat Wave, Protect, Flash Cannon
- Rillaboom (fainted): Fake Out, Grassy Glide
- Kingambit (fainted): Sucker Punch
- Basculegion: Last Respects, Wave Crash

### 514. Loss in 6 turns (2026-12-20)

Team preview: Drampa, Sinistcha-Masterpiece, Incineroar, Grimmsnarl, Indeedee-F, Armarouge

- Drampa: @ Drampanite · Berserk · → Drampa-Mega · Calm Mind, Protect, Hyper Voice
- Incineroar: Intimidate · Fake Out, Flare Blitz
- Indeedee-F (fainted): @ Psychic Seed · Follow Me
- Armarouge: @ Weakness Policy · Weak Armor · Heat Wave

### 515. Win in 7 turns (2026-12-20)

Team preview: Altaria, Dragapult, Heatran, Archaludon, Sneasler, Talonflame

- Sneasler (fainted): Dire Claw
- Archaludon (fainted): @ Sitrus Berry · Stamina · Flash Cannon, Dragon Pulse
- Heatran (fainted)
- Altaria (fainted): @ Altarianite · → Altaria-Mega · Hyper Voice

### 516. Win in 8 turns (2026-12-20)

Team preview: Chandelure, Weavile, Whimsicott, Mamoswine, Cobalion, Latias

- Latias (fainted): Roar, Draco Meteor
- Chandelure (fainted): @ Chandelurite · → Chandelure-Mega · Protect, Heat Wave
- Cobalion (fainted): @ Occa Berry · Justified · Sacred Sword
- Mamoswine (fainted): High Horsepower, Avalanche

### 517. Win in 8 turns (2026-12-20)

Team preview: Gallade, Araquanid, Dragalge, Indeedee-F, Slowking-Galar, Golisopod

- Dragalge (fainted): @ Dragalgite · → Dragalge-Mega · Draco Meteor, Protect
- Indeedee-F (fainted): @ Colbur Berry · Trick Room, Follow Me
- Slowking-Galar (fainted)
- Araquanid (fainted): Liquidation, Leech Life

### 518. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Latias, Regieleki, Incineroar, Charizard, Rillaboom

- Rillaboom (fainted): Fake Out, Wood Hammer
- Regieleki (fainted): Thunderbolt
- Latias (fainted): @ Latiasite · → Latias-Mega · Mist Ball, Dragon Pulse
- Staraptor: Intimidate · Dual Wingbeat

### 519. Win in 2 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Whimsicott, Kingambit, Regidrago, Sneasler

- Regidrago (fainted)
- Sneasler: Fake Out, Close Combat
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega

### 520. Win in 5 turns (2026-12-20)

Team preview: Golurk, Farigiraf, Mawile, Regieleki, Krookodile, Zoroark-Hisui

- Golurk (fainted): Sludge Bomb, Close Combat
- Farigiraf (fainted): Confuse Ray
- Zoroark-Hisui (fainted)
- Mawile (fainted): @ Mawilite · Intimidate · → Mawile-Mega · Play Rough

### 521. Loss in 3 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Garchomp (fainted): Stomping Tantrum
- Rillaboom: Grassy Glide
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 522. Loss in 5 turns (2026-12-20)

Team preview: Metagross, Indeedee-F, Sneasler, Charizard, Regidrago, Whimsicott

- Indeedee-F (fainted): Helping Hand, Follow Me
- Regidrago (fainted): Dragon Energy, Draco Meteor
- Sneasler: @ Psychic Seed · Dire Claw
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball

### 523. Win in 8 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Gholdengo (fainted): Shadow Ball, Nasty Plot, Make It Rain
- Arcanine-Hisui (fainted): @ Focus Sash · Protect, Head Smash, Flare Blitz, Extreme Speed
- Rillaboom (fainted): Grassy Glide

### 524. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Protect, Electro Shot, Flash Cannon
- Grimmsnarl: Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Weather Ball

### 525. Loss in 6 turns (2026-12-20)

Team preview: Primarina, Garchomp, Farigiraf, Charizard, Camerupt, Basculegion

- Garchomp: Rock Slide
- Farigiraf (fainted)
- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega · Heat Wave, Earth Power
- Basculegion: Last Respects, Aqua Jet

### 526. Loss in 5 turns (2026-12-20)

Team preview: Clefable, Farigiraf, Eelektross, Incineroar, Sinistcha-Masterpiece, Greninja

- Greninja: @ Greninjite · → Greninja-Mega · Ice Beam
- Incineroar: Intimidate
- Farigiraf: Trick Room, Psychic, Helping Hand
- Clefable: Moonblast

### 527. Win in 5 turns (2026-12-20)

Team preview: Persian-Alola, Corviknight, Excadrill, Ninetales-Alola, Arcanine-Hisui, Alakazam

- Corviknight (fainted): @ Sitrus Berry
- Ninetales-Alola (fainted): Aurora Veil, Blizzard, Moonblast
- Arcanine-Hisui (fainted): @ Air Balloon · Extreme Speed, Wild Charge
- Excadrill (fainted): @ Excadrite · Mold Breaker · → Excadrill-Mega · Rock Slide

### 528. Loss in 10 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry · Wide Guard, Tailwind, Hurricane, Weather Ball

### 529. Win in 4 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Sneasler (fainted): Close Combat
- Heatran (fainted)
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Protect
- Rillaboom (fainted): Fake Out, High Horsepower

### 530. Win in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Rillaboom (fainted): Fake Out, Grassy Glide
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Sneasler (fainted): Protect, Close Combat

### 531. Loss in 5 turns (2026-12-20)

Team preview: Archaludon, Kingambit, Raichu, Garchomp, Basculegion, Staraptor

- Kingambit (fainted): @ Chople Berry · Sucker Punch
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Archaludon: Flash Cannon, Electro Shot
- Basculegion: Protect, Last Respects, Aqua Jet

### 532. Win in 7 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp (fainted): Stomping Tantrum
- Rillaboom (fainted): High Horsepower, Grassy Glide
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball, Protect
- Sneasler (fainted): @ Grassy Seed · Rock Tomb, Close Combat

### 533. Loss in 12 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Sneasler, Rillaboom, Basculegion, Garchomp

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Protect, Calm Mind, Dazzling Gleam
- Incineroar (fainted): Intimidate · Helping Hand
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): Coaching

### 534. Win in 2 turns (2026-12-20)

Team preview: Basculegion, Venusaur, Charizard, Gardevoir, Sneasler, Indeedee-F

- Gardevoir (fainted): @ Gardevoirite · Defiant · → Gardevoir-Mega · Hyper Voice
- Sneasler (fainted): Close Combat

### 535. Loss in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Incineroar: Intimidate · Fake Out, Parting Shot
- Rillaboom: Grassy Glide
- Basculegion: Liquidation, Last Respects

### 536. Loss in 17 turns (2026-12-20)

Team preview: Raichu, Regieleki, Incineroar, Farigiraf, Gogoat, Terrakion

- Raichu (fainted): @ Raichunite X · → Raichu-Mega-X · Fake Out, Drain Punch, Volt Tackle
- Regieleki (fainted): Rising Voltage, Protect
- Terrakion (fainted)
- Farigiraf: Psychic, Protect, Ally Switch

### 537. Loss in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper: Helping Hand
- Basculegion-F (fainted): @ Focus Sash · Ice Beam
- Archaludon (fainted): Stamina · Protect, Electro Shot, Dragon Pulse
- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch, Leech Life

### 538. Win in 0 turns (2026-12-20)

Team preview: Beedrill, Annihilape, Torkoal, Indeedee-F, Armarouge, Rhyperior


### 539. Win in 5 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head
- Whimsicott (fainted): @ Focus Sash · Tailwind
- Regidrago (fainted): Dragon Energy, Earth Power
- Indeedee-F (fainted): @ Rocky Helmet · Helping Hand, Protect

### 540. Win in 4 turns (2026-12-20)

Team preview: Farigiraf, Mawile, Pelipper, Archaludon, Swampert, Rillaboom

- Pelipper
- Swampert (fainted): @ Swampertite · → Swampert-Mega · Liquidation
- Farigiraf (fainted): Ally Switch
- Archaludon: Stamina · Draco Meteor, Protect

### 541. Loss in 5 turns (2026-12-20)

Team preview: Farigiraf, Golisopod, Spiritomb, Abomasnow, Incineroar, Primarina

- Farigiraf: Trick Room, Twin Beam, Hyper Voice
- Spiritomb (fainted): Pressure · Ally Switch, Will-O-Wisp
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Drill Run
- Primarina: Hyper Voice

### 542. Win in 0 turns (2026-12-20)

Team preview: Rillaboom, Jolteon, Cofagrigus, Heatran, Scizor, Starmie


### 543. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl: Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Weather Ball

### 544. Win in 5 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Incineroar (fainted): Intimidate · Flare Blitz
- Basculegion (fainted): Protect, Last Respects, Aqua Jet
- Rillaboom (fainted): Fake Out, Grassy Glide

### 545. Loss in 5 turns (2026-12-20)

Team preview: Primarina, Blaziken, Salamence, Kingambit, Rillaboom, Gengar

- Primarina: Moonblast, Hyper Voice
- Rillaboom (fainted): Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Body Slam, Tailwind
- Kingambit (fainted): Kowtow Cleave

### 546. Win in 6 turns (2026-12-20)

Team preview: Lucario, Mamoswine, Sneasler, Tyranitar, Indeedee-F, Meganium

- Meganium (fainted): @ Meganiumite · → Meganium-Mega
- Tyranitar (fainted): Rock Slide
- Sneasler (fainted): Fake Out
- Mamoswine (fainted): @ Focus Sash · Ice Shard, High Horsepower

### 547. Loss in 4 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Regidrago: Dragon Energy
- Whimsicott: Tailwind, Protect, Moonblast

### 548. Win in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Kingambit, Sneasler, Garchomp, Rillaboom, Incineroar

- Kingambit (fainted): @ Chople Berry · Kowtow Cleave, Protect, Iron Head
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast
- Sneasler (fainted): @ Focus Sash · Fake Out, Poison Jab, Close Combat
- Rillaboom (fainted): Fake Out

### 549. Win in 4 turns (2026-12-20)

Team preview: Regidrago, Floette-Eternal, Regieleki, Basculegion, Staraptor, Heatran

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Regieleki (fainted): Thunderbolt
- Heatran (fainted): Flash Cannon, Protect
- Basculegion (fainted): Last Respects

### 550. Win in 4 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): Substitute
- Sneasler (fainted): @ Grassy Seed · Rock Tomb

### 551. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect, Hurricane
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 552. Win in 9 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): Fake Out, Protect, Dire Claw, Close Combat
- Basculegion (fainted): Aqua Jet, Last Respects, Protect
- Rillaboom (fainted): @ Life Orb · Fake Out, Grassy Glide, Wood Hammer

### 553. Loss in 6 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Make It Rain, Shadow Ball
- Milotic (fainted)
- Incineroar (fainted): Intimidate · Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice

### 554. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast
- Gholdengo (fainted): Nasty Plot
- Arcanine-Hisui (fainted): Extreme Speed, Flare Blitz
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide, High Horsepower

### 555. Win in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Electro Shot, Flash Cannon

### 556. Win in 13 turns (2026-12-20)

Team preview: Scovillain, Zangoose, Kingambit, Dondozo, Tatsugiri, Sneasler

- Scovillain (fainted): @ Scovillainite · Moody · → Scovillain-Mega · Protect, Rage Powder, Leech Seed
- Kingambit (fainted): Defiant · Swords Dance, Sucker Punch
- Tatsugiri (fainted)
- Dondozo (fainted): Substitute, Protect, Wave Crash, Order Up

### 557. Win in 9 turns (2026-12-20)

Team preview: Raichu, Regieleki, Incineroar, Farigiraf, Gogoat, Terrakion

- Gogoat (fainted): Bulk Up, Horn Leech
- Incineroar (fainted): Intimidate · Fake Out
- Raichu (fainted): @ Raichunite X · → Raichu-Mega-X · Fake Out, Volt Tackle
- Regieleki (fainted): Rising Voltage, Protect

### 558. Win in 6 turns (2026-12-20)

Team preview: Charizard, Kingambit, Garchomp, Raichu, Sneasler, Whimsicott

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Whimsicott (fainted): Moonblast, Protect
- Sneasler (fainted): @ White Herb · Protect, Close Combat
- Garchomp (fainted): Stomping Tantrum

### 559. Loss in 4 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore, Helping Hand
- Regidrago (fainted): Dragon Energy
- Sneasler: Fake Out
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball

### 560. Win in 7 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Nasty Plot, Shadow Ball, Make It Rain, Protect
- Rillaboom (fainted): Grassy Glide
- Arcanine-Hisui (fainted): Extreme Speed

### 561. Loss in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Protect, Hurricane
- Grimmsnarl: Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon: Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry

### 562. Loss in 5 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs, Iron Head, Stomping Tantrum
- Whimsicott (fainted): @ Focus Sash · Protect, Tailwind
- Regidrago: Dragon Energy

### 563. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore, Helping Hand, Moonblast
- Regidrago (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Icy Wind, Protect, Shadow Ball
- Sneasler: @ White Herb · Fake Out, Close Combat

### 564. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 565. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki: Volt Switch, Thunderbolt, Protect
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Blizzard
- Rillaboom: Fake Out, Wood Hammer, High Horsepower

### 566. Loss in 9 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper (fainted)
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life
- Basculegion-F: Protect, Muddy Water, Ice Beam
- Archaludon: Stamina · Electro Shot, Dragon Pulse

### 567. Loss in 4 turns (2026-12-20)

Team preview: Farigiraf, Golisopod, Spiritomb, Abomasnow, Incineroar, Primarina

- Farigiraf (fainted): Trick Room, Twin Beam
- Incineroar: Intimidate · Fake Out, Flare Blitz, Close Combat
- Golisopod: @ Golisopite · → Golisopod-Mega · Drill Run

### 568. Loss in 6 turns (2026-12-20)

Team preview: Staraptor, Heatran, Rillaboom, Raichu, Farigiraf, Sylveon

- Sylveon (fainted): Hyper Voice
- Farigiraf: @ Sitrus Berry · Trick Room, Helping Hand, Psychic
- Heatran (fainted)
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon

### 569. Loss in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Sneasler: @ White Herb · Protect
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Rillaboom: Fake Out, Wood Hammer, High Horsepower
- Basculegion (fainted): Aqua Jet, Liquidation

### 570. Loss in 15 turns (2026-12-20)

Team preview: Heatran, Primarina, Rillaboom, Dragapult, Glimmora, Staraptor

- Heatran: Substitute, Magma Storm, Protect, Earth Power
- Dragapult (fainted)
- Rillaboom (fainted): Fake Out, Wood Hammer
- Glimmora (fainted): @ Glimmoranite · → Glimmora-Mega · Sludge Bomb, Spiky Shield, Power Gem

### 571. Loss in 29 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect
- Gholdengo (fainted): Nasty Plot, Make It Rain, Protect
- Primarina: Calm Mind, Hyper Voice, Moonblast, Protect
- Rillaboom (fainted): High Horsepower, Wood Hammer

### 572. Win in 4 turns (2026-12-20)

Team preview: Armarouge, Latios, Indeedee-F, Raichu, Conkeldurr, Primarina

- Armarouge (fainted): @ Weakness Policy · Weak Armor · Protect, Expanding Force
- Indeedee-F (fainted): @ Sitrus Berry · Psychic, Follow Me
- Latios: Flip Turn
- Conkeldurr (fainted): Drain Punch

### 573. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Latias, Regieleki, Incineroar, Charizard, Rillaboom

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Rillaboom (fainted): Fake Out, Grassy Glide
- Incineroar (fainted): Intimidate · Flare Blitz
- Latias (fainted): @ Haban Berry · Mist Ball

### 574. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): High Horsepower, Wood Hammer
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Draining Kiss, Protect, Moonblast
- Basculegion: Aqua Jet, Last Respects

### 575. Loss in 6 turns (2026-12-20)

Team preview: Typhlosion-Hisui, Whimsicott, Indeedee-F, Regidrago, Gardevoir, Incineroar

- Typhlosion-Hisui (fainted): Protect, Eruption
- Whimsicott (fainted): Tailwind
- Regidrago: Dragon Energy

### 576. Loss in 6 turns (2026-12-20)

Team preview: Sceptile, Jolteon, Primarina, Heatran, Froslass, Kingambit

- Jolteon: Discharge, Round, Volt Switch, Protect
- Primarina (fainted): Protect, Round
- Kingambit (fainted): Brick Break, Sucker Punch
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 577. Win in 5 turns (2026-12-20)

Team preview: Basculegion, Sneasler, Rillaboom, Salamence, Farigiraf, Heatran

- Rillaboom (fainted): Wood Hammer
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave
- Salamence (fainted): Intimidate · Protect, Hyper Voice
- Sneasler (fainted)

### 578. Win in 2 turns (2026-12-20)

Team preview: Zoroark-Hisui, Tsareena, Alakazam, Sylveon, Indeedee, Bastiodon

- Bastiodon: Swords Dance
- Tsareena (fainted)
- Zoroark-Hisui (fainted)
- Indeedee (fainted): Mystical Fire

### 579. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball
- Grimmsnarl (fainted): Reflect, Light Screen
- Pelipper: Weather Ball
- Archaludon: Stamina · Flash Cannon, Electro Shot

### 580. Loss in 7 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri, Meowscarada, Latias, Regieleki, Heatran

- Tatsugiri: @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Protect, Draco Meteor
- Regieleki: Safeguard, Volt Switch
- Dondozo (fainted): Order Up, Earthquake
- Meowscarada

### 581. Win in 3 turns (2026-12-20)

Team preview: Vileplume, Torkoal, Indeedee-F, Aerodactyl, Venusaur, Metagross

- Torkoal (fainted)
- Venusaur (fainted): Earth Power
- Vileplume (fainted): @ Focus Sash · Sleep Powder
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head, Psychic Fangs

### 582. Loss in 11 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Incineroar, Rillaboom, Basculegion, Salamence

- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Tailwind, Draco Meteor, Hyper Voice
- Rillaboom: Fake Out, Grassy Glide
- Basculegion: Aqua Jet

### 583. Win in 3 turns (2026-12-20)

Team preview: Altaria, Dragapult, Heatran, Archaludon, Sneasler, Talonflame

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Archaludon (fainted): @ Sitrus Berry · Stamina · Dragon Pulse
- Heatran (fainted)
- Dragapult (fainted): Shadow Ball

### 584. Win in 8 turns (2026-12-20)

Team preview: Ninetales-Alola, Baxcalibur, Gholdengo, Raichu, Incineroar, Garchomp

- Ninetales-Alola (fainted): Aurora Veil, Blizzard, Protect
- Garchomp (fainted): Protect, Earthquake
- Gholdengo (fainted): Make It Rain
- Baxcalibur (fainted): @ Baxcalibrite · → Baxcalibur-Mega · Protect, Glaive Rush

### 585. Win in 4 turns (2026-12-20)

Team preview: Clefable, Farigiraf, Camerupt, Incineroar, Sinistcha-Masterpiece, Greninja

- Farigiraf (fainted): Trick Room, Helping Hand
- Greninja (fainted): Ice Beam
- Camerupt: @ Cameruptite · → Camerupt-Mega · Heat Wave, Earth Power
- Incineroar: Intimidate · Fake Out

### 586. Loss in 11 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Protect, Electro Shot
- Grimmsnarl (fainted): Reflect, Light Screen
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Hurricane
- Pelipper (fainted): @ Sitrus Berry

### 587. Win in 7 turns (2026-12-20)

Team preview: Gengar, Espathra, Rillaboom, Politoed, Archaludon, Incineroar

- Espathra (fainted): Calm Mind
- Incineroar (fainted): @ Chople Berry · Intimidate · Fake Out, Flare Blitz
- Politoed: @ Sitrus Berry · Muddy Water, Psych Up
- Archaludon (fainted): Stamina

### 588. Win in 9 turns (2026-12-20)

Team preview: Whimsicott, Staraptor, Basculegion, Dragapult, Cinderace, Zangoose

- Whimsicott (fainted): @ Focus Sash · Protect, Tailwind
- Zangoose (fainted): Detect, Facade
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect
- Cinderace (fainted): Pyro Ball, Protect

### 589. Loss in 12 turns (2026-12-20)

Team preview: Scovillain, Zangoose, Kingambit, Dondozo, Tatsugiri, Sneasler

- Scovillain (fainted): @ Scovillainite · Moody · → Scovillain-Mega · Protect, Overheat, Rage Powder
- Zangoose (fainted): Fake Out
- Tatsugiri (fainted): Icy Wind
- Dondozo: Substitute, Protect, Wave Crash

### 590. Win in 4 turns (2026-12-20)

Team preview: Chandelure, Weavile, Whimsicott, Mamoswine, Cobalion, Latias

- Weavile (fainted): Fake Out, Icy Wind, Triple Axel
- Mamoswine (fainted): Ice Shard
- Whimsicott (fainted): Energy Ball, Tailwind
- Chandelure (fainted): @ Chandelurite · → Chandelure-Mega · Heat Wave

### 591. Win in 7 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): @ Life Orb · Protect, Make It Rain
- Milotic (fainted): Scald
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Protect, Hyper Voice

### 592. Win in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted)
- Grimmsnarl (fainted): Light Screen
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Tailwind
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 593. Win in 5 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Regidrago (fainted): Draco Meteor
- Flamigo (fainted): Brave Bird
- Dondozo (fainted): Order Up, Protect
- Tatsugiri-Stretchy (fainted)

### 594. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot, Protect
- Pelipper (fainted): Weather Ball
- Basculegion-F (fainted): Protect
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega

### 595. Win in 19 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect, Draco Meteor
- Sneasler (fainted): @ White Herb · Close Combat, Dire Claw, Fake Out, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot
- Basculegion (fainted): Liquidation, Last Respects, Protect

### 596. Win in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch
- Venusaur (fainted): Sleep Powder, Sludge Bomb, Protect
- Pelipper (fainted)
- Archaludon (fainted): Stamina

### 597. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect, Icy Wind, Sludge Bomb
- Regidrago (fainted)
- Kingambit: Defiant · Kowtow Cleave, Protect, Sucker Punch
- Garchomp: Dragon Claw

### 598. Loss in 7 turns (2026-12-20)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw, Close Combat
- Heatran (fainted): @ Shuca Berry · Earth Power, Flash Cannon, Protect
- Basculegion: Wave Crash, Aqua Jet
- Rillaboom: Fake Out, Grassy Glide

### 599. Win in 7 turns (2026-12-20)

Team preview: Raichu, Primarina, Heatran, Rillaboom, Flamigo, Latias

- Rillaboom (fainted): Wood Hammer
- Latias (fainted): @ Latiasite · → Latias-Mega · Calm Mind, Dragon Pulse, Protect
- Heatran (fainted)
- Flamigo (fainted): @ Focus Sash · Close Combat, Protect

### 600. Win in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 601. Win in 6 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted): Wide Guard, Hurricane
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega
- Archaludon (fainted): Stamina

### 602. Win in 5 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): Intimidate
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): Dire Claw
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast

### 603. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird, Protect, Close Combat
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Gunk Shot
- Rillaboom (fainted): Wood Hammer
- Primarina

### 604. Loss in 13 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Heat Wave, Protect
- Grimmsnarl (fainted): Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Flash Cannon, Snarl
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Wide Guard

### 605. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Hurricane, Protect, Weather Ball
- Grimmsnarl (fainted): Light Screen
- Pelipper: @ Sitrus Berry · Wide Guard, Weather Ball, Hurricane

### 606. Win in 10 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat
- Gholdengo (fainted): Nasty Plot, Shadow Ball
- Sinistcha (fainted): Matcha Gotcha, Protect, Strength Sap
- Excadrill (fainted): Protect

### 607. Win in 4 turns (2026-12-20)

Team preview: Gengar, Whimsicott, Garchomp, Regidrago, Kingambit, Sneasler

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Shadow Ball
- Kingambit (fainted): Protect, Kowtow Cleave
- Garchomp (fainted): Protect
- Regidrago (fainted)

### 608. Loss in 3 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Tatsugiri-Stretchy: @ Tatsugirinite · Special Order · → Tatsugiri-Stretchy-Mega · Muddy Water, Draco Meteor
- Regidrago (fainted): Dragon Energy
- Flamigo: Close Combat

### 609. Win in 7 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Basculegion (fainted): Last Respects, Aqua Jet
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat

### 610. Win in 5 turns (2026-12-20)

Team preview: Flamigo, Incineroar, Primarina, Farigiraf, Gengar, Regidrago

- Incineroar (fainted): Intimidate · Fake Out
- Regidrago (fainted): Dragon Energy, Earth Power
- Primarina (fainted): Dazzling Gleam
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Shadow Ball

### 611. Win in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch
- Pelipper (fainted): Hurricane
- Grimmsnarl (fainted): Light Screen, Spirit Break, Parting Shot
- Archaludon (fainted): Stamina · Snarl

### 612. Loss in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Make It Rain
- Milotic (fainted): Competitive · Protect, Scald, Ice Beam
- Incineroar: @ Sitrus Berry · Intimidate · Darkest Lariat, Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega

### 613. Win in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 614. Loss in 9 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Sneasler, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Draining Kiss
- Garchomp: Protect, Earth Power
- Incineroar: Intimidate · Fake Out, Flare Blitz, Snarl
- Sneasler (fainted): @ White Herb · Dire Claw, Close Combat

### 615. Win in 8 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted): Hurricane, Tailwind
- Venusaur (fainted): Sleep Powder, Sludge Bomb, Protect
- Archaludon (fainted): Stamina · Snarl
- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch, Protect

### 616. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 617. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt, Protect
- Garchomp (fainted): Stomping Tantrum, Rock Slide
- Rillaboom (fainted): Fake Out
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard

### 618. Win in 3 turns (2026-12-20)

Team preview: Heatran, Sneasler, Basculegion, Froslass, Regieleki, Rillaboom

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Basculegion (fainted): Wave Crash
- Sneasler

### 619. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Parting Shot, Light Screen, Spirit Break
- Archaludon (fainted): Stamina · Protect
- Pelipper (fainted)

### 620. Win in 2 turns (2026-12-20)

Team preview: Farigiraf, Tatsugiri, Kangaskhan, Sylveon, Torkoal, Dondozo

- Farigiraf: @ Sitrus Berry · Helping Hand
- Tatsugiri: @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Muddy Water

### 621. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): @ Focus Sash · High Horsepower, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Milotic (fainted): Scald, Ice Beam
- Tyranitar (fainted): Protect, Rock Slide

### 622. Loss in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Sneasler (fainted): @ White Herb · Fake Out, Protect
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor
- Milotic (fainted): Protect, Scald
- Gholdengo: Protect, Thunderbolt

### 623. Loss in 10 turns (2026-12-20)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Tailwind
- Basculegion: Wave Crash
- Kingambit: Kowtow Cleave, Sucker Punch, Protect
- Rillaboom: High Horsepower, Grassy Glide

### 624. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp (fainted): Rock Slide
- Rillaboom (fainted): Fake Out
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Sneasler: @ Grassy Seed · Rock Tomb

### 625. Win in 6 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Primarina (fainted): @ Grassy Seed · Moonblast, Protect
- Incineroar (fainted): Intimidate

### 626. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect
- Gholdengo (fainted): Nasty Plot
- Milotic (fainted): Competitive · Ice Beam, Scald
- Excadrill (fainted): @ Focus Sash · Protect, High Horsepower

### 627. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon (fainted): Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted)

### 628. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb
- Kommo-o: Aura Sphere, Clanging Scales, Protect
- Incineroar (fainted): Intimidate · Fake Out
- Primarina: @ Grassy Seed · Moonblast

### 629. Loss in 7 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect, Shadow Ball
- Sneasler (fainted): @ White Herb
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 630. Loss in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill: High Horsepower
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird
- Gholdengo (fainted): Shadow Ball
- Sinistcha: Matcha Gotcha, Rage Powder

### 631. Win in 1 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard
- Grimmsnarl

### 632. Loss in 7 turns (2026-12-20)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Primarina (fainted)
- Incineroar (fainted): Intimidate
- Sneasler: @ Grassy Seed · Dire Claw, Protect, Swords Dance

### 633. Win in 4 turns (2026-12-20)

Team preview: Spiritomb, Mawile, Annihilape, Maushold, Politoed, Archaludon

- Spiritomb: @ Roseli Berry · Foul Play, Trick Room, Pain Split
- Mawile (fainted): @ Mawilite · Intimidate · → Mawile-Mega · Iron Head, Protect
- Politoed (fainted): Ice Beam
- Annihilape (fainted)

### 634. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Regieleki, Rillaboom, Heatran, Kingambit, Primarina

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Heatran: @ Shuca Berry · Earth Power, Heat Wave
- Rillaboom: Grassy Glide
- Primarina

### 635. Loss in 4 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Dondozo (fainted): Wave Crash, Order Up
- Regidrago (fainted): Dragon Energy
- Tatsugiri-Stretchy: @ Tatsugirinite · Special Order · → Tatsugiri-Stretchy-Mega · Muddy Water, Draco Meteor
- Rillaboom: Wood Hammer

### 636. Loss in 4 turns (2026-12-20)

Team preview: Regidrago, Rillaboom, Sneasler, Gengar, Kingambit, Heatran

- Regidrago: Dragon Energy
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Sneasler: @ White Herb · Close Combat, Gunk Shot

### 637. Win in 4 turns (2026-12-20)

Team preview: Ninetales-Alola, Rillaboom, Basculegion, Staraptor, Volcarona, Raichu

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Volcarona (fainted): Heat Wave
- Staraptor (fainted): Intimidate
- Basculegion (fainted): Wave Crash

### 638. Win in 1 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard
- Grimmsnarl

### 639. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Light Screen, Parting Shot, Reflect
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot

### 640. Loss in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice
- Sneasler
- Heatran (fainted): Heat Wave, Flash Cannon
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 641. Loss in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp: Stomping Tantrum
- Sneasler (fainted): @ Grassy Seed · Close Combat, Dire Claw
- Rillaboom: Grassy Glide, High Horsepower
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball

### 642. Loss in 8 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Knock Off
- Sinistcha (fainted): Matcha Gotcha, Protect
- Gholdengo: Nasty Plot, Make It Rain, Shadow Ball
- Milotic: Protect

### 643. Win in 8 turns (2026-12-20)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Incineroar (fainted): Intimidate
- Primarina (fainted): Calm Mind
- Sneasler (fainted): @ Grassy Seed · Dire Claw, Protect
- Rillaboom (fainted): Wood Hammer

### 644. Loss in 8 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Primarina: Hyper Voice, Moonblast, Haze
- Heatran (fainted): Protect
- Sneasler: Protect

### 645. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o (fainted): Aura Sphere, Clangorous Soul, Clanging Scales
- Primarina: Moonblast
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out

### 646. Loss in 3 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Dondozo (fainted): Wave Crash
- Regidrago (fainted): Dragon Energy
- Rillaboom: Fake Out, Grassy Glide
- Tatsugiri-Stretchy (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Stretchy-Mega · Icy Wind

### 647. Win in 5 turns (2026-12-20)

Team preview: Altaria, Dragapult, Heatran, Archaludon, Sneasler, Whimsicott

- Sneasler (fainted): @ White Herb · Fake Out
- Archaludon (fainted): @ Sitrus Berry · Stamina · Dragon Pulse, Flash Cannon
- Heatran (fainted): @ Shuca Berry · Heat Wave
- Dragapult (fainted): Shadow Ball

### 648. Win in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted)
- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Hurricane
- Venusaur (fainted): Leaf Storm, Sludge Bomb

### 649. Win in 8 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Pelipper (fainted): @ Sitrus Berry
- Archaludon (fainted): Stamina · Electro Shot, Protect

### 650. Win in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Protect, High Horsepower
- Pelipper (fainted): @ Sitrus Berry · Weather Ball
- Venusaur (fainted): @ Focus Sash
- Archaludon (fainted): @ Assault Vest · Stamina · Flash Cannon

### 651. Win in 6 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Volt Switch, Protect, Thunderbolt
- Garchomp (fainted): Stomping Tantrum
- Froslass (fainted)
- Rillaboom (fainted): High Horsepower, Wood Hammer

### 652. Win in 5 turns (2026-12-20)

Team preview: Flamigo, Incineroar, Primarina, Farigiraf, Gengar, Regidrago

- Flamigo (fainted): @ Focus Sash · Protect
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz, Darkest Lariat
- Gengar (fainted): @ Gengarite · → Gengar-Mega
- Primarina (fainted)

### 653. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Protect, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball, Hurricane

### 654. Win in 9 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Fake Out, Protect
- Primarina (fainted): @ Grassy Seed · Moonblast
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot

### 655. Win in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Regieleki, Sneasler

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Moonblast
- Basculegion (fainted): Protect, Aqua Jet
- Rillaboom (fainted): Grassy Glide
- Sneasler (fainted): Gunk Shot, Protect

### 656. Loss in 9 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted)
- Archaludon: Stamina · Dragon Pulse, Flash Cannon, Electro Shot
- Venusaur (fainted)
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball

### 657. Win in 6 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp (fainted): Poison Jab
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Close Combat

### 658. Loss in 5 turns (2026-12-20)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit (fainted): Defiant · Kowtow Cleave
- Heatran: Flash Cannon, Earth Power
- Basculegion (fainted): Wave Crash

### 659. Loss in 6 turns (2026-12-20)

Team preview: Rillaboom, Blaziken, Kingambit, Sneasler, Primarina, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Protect
- Kingambit (fainted): Defiant · Sucker Punch
- Primarina (fainted): Calm Mind, Hyper Voice
- Sneasler: Close Combat

### 660. Win in 5 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Rillaboom (fainted): Wood Hammer, High Horsepower, Fake Out
- Sneasler (fainted): @ White Herb · Fake Out
- Heatran (fainted): Earth Power, Protect
- Staraptor (fainted): Intimidate

### 661. Loss in 8 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar: @ Gengarite · → Gengar-Mega · Protect, Shadow Ball
- Kommo-o: Aura Sphere, Protect, Clanging Scales
- Incineroar: @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Flare Blitz
- Raichu (fainted)

### 662. Loss in 10 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Blizzard
- Sneasler (fainted)
- Rillaboom (fainted): Wood Hammer
- Heatran: Flash Cannon, Heat Wave, Earth Power

### 663. Loss in 9 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird
- Gholdengo (fainted): Make It Rain, Nasty Plot
- Milotic (fainted): @ Sitrus Berry · Protect
- Excadrill: Protect

### 664. Loss in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen
- Archaludon: Electro Shot
- Pelipper: @ Sitrus Berry

### 665. Win in 6 turns (2026-12-20)

Team preview: Indeedee-F, Primarina, Incineroar, Gardevoir, Farigiraf, Conkeldurr

- Incineroar: Intimidate · Parting Shot, Throat Chop, Flare Blitz
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic Fangs
- Conkeldurr (fainted): Fire Punch
- Primarina: Hyper Voice

### 666. Loss in 6 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Heatran (fainted): Heat Wave, Protect, Earth Power
- Rillaboom (fainted): Fake Out
- Sneasler: @ Grassy Seed · Dire Claw, Close Combat

### 667. Loss in 7 turns (2026-12-20)

Team preview: Raichu, Camerupt, Incineroar, Rillaboom, Sylveon, Farigiraf

- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic, Helping Hand
- Incineroar: @ White Herb · Intimidate · Fake Out, Parting Shot
- Sylveon: Hyper Voice, Moonblast, Calm Mind
- Rillaboom: Fake Out, Grassy Glide

### 668. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl (fainted): Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 669. Win in 4 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind
- Gholdengo (fainted): Make It Rain
- Rillaboom (fainted): Wood Hammer
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash, Flare Blitz

### 670. Win in 12 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Dragon Dance, Rock Slide, Protect, Knock Off
- Gholdengo (fainted): Nasty Plot
- Sinistcha (fainted): Matcha Gotcha, Rage Powder, Strength Sap, Protect
- Staraptor (fainted): Intimidate · Protect

### 671. Win in 5 turns (2026-12-20)

Team preview: Rillaboom, Ceruledge, Garchomp, Lucario, Whimsicott, Greninja

- Garchomp (fainted): @ Choice Scarf · Earthquake, Stomping Tantrum
- Greninja (fainted): @ Greninjite · → Greninja-Mega · Protect
- Whimsicott (fainted): @ Focus Sash
- Ceruledge (fainted): @ Grassy Seed · Weak Armor · Protect, Bulk Up

### 672. Loss in 5 turns (2026-12-20)

Team preview: Raichu, Camerupt, Incineroar, Rillaboom, Sylveon, Farigiraf

- Farigiraf: @ Sitrus Berry · Trick Room, Psychic, Helping Hand
- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega
- Sylveon (fainted): Calm Mind, Hyper Voice
- Rillaboom: Wood Hammer, Grassy Glide

### 673. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Pelipper (fainted): Hurricane
- Archaludon (fainted): Stamina · Dragon Pulse

### 674. Win in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Garchomp (fainted): Dragon Claw
- Rillaboom (fainted)
- Sneasler (fainted): @ Grassy Seed · Close Combat, Fake Out
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard

### 675. Win in 5 turns (2026-12-20)

Team preview: Tatsugiri, Dondozo, Floette-Eternal, Incineroar, Glimmora, Rillaboom

- Glimmora (fainted): Earth Power
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Dazzling Gleam
- Dondozo (fainted): Wave Crash, Protect
- Tatsugiri

### 676. Win in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Electro Shot
- Grimmsnarl (fainted): Reflect, Light Screen
- Pelipper (fainted): @ Sitrus Berry · Hurricane
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y

### 677. Loss in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Brave Bird
- Gholdengo (fainted): Make It Rain, Protect, Nasty Plot
- Milotic (fainted): Icy Wind, Ice Beam
- Excadrill: Rock Slide

### 678. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Kingambit: Kowtow Cleave, Protect, Low Kick, Sucker Punch
- Sneasler (fainted): Poison Jab
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Basculegion (fainted): @ Sitrus Berry · Last Respects, Aqua Jet

### 679. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Kommo-o: Clangorous Soul, Clanging Scales, Aura Sphere, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Helping Hand
- Primarina: @ Grassy Seed · Calm Mind

### 680. Loss in 6 turns (2026-12-20)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Sylveon, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Double-Edge
- Kingambit (fainted): Kowtow Cleave
- Sylveon (fainted): Hyper Voice
- Basculegion: Last Respects, Protect

### 681. Loss in 12 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect
- Gholdengo (fainted): Nasty Plot, Protect
- Milotic: @ Sitrus Berry · Scald, Ice Beam, Icy Wind
- Excadrill (fainted): High Horsepower, Protect, Rock Slide

### 682. Win in 12 turns (2026-12-20)

Team preview: Dondozo, Tatsugiri-Stretchy, Regidrago, Heatran, Flamigo, Rillaboom

- Dondozo (fainted): Earthquake, Protect
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): Heat Wave, Flash Cannon, Protect
- Tatsugiri-Stretchy (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Stretchy-Mega

### 683. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom (fainted): High Horsepower
- Heatran (fainted): Heat Wave, Protect

### 684. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Kommo-o
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Helping Hand
- Primarina (fainted): Moonblast

### 685. Win in 6 turns (2026-12-20)

Team preview: Indeedee-F, Dragalge, Incineroar, Gardevoir, Farigiraf, Conkeldurr

- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Farigiraf: @ Choice Specs · Trick Room
- Conkeldurr: Drain Punch, Fire Punch
- Dragalge: Scald

### 686. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Heatran: Earth Power
- Rillaboom: Fake Out

### 687. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Shadow Ball, Blizzard
- Sneasler: @ White Herb · Fake Out, Close Combat

### 688. Loss in 11 turns (2026-12-20)

Team preview: Indeedee, Sneasler, Froslass, Whimsicott, Staraptor, Heatran

- Whimsicott (fainted): @ Focus Sash · Charm
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost, Brave Bird
- Heatran (fainted)
- Indeedee (fainted)

### 689. Loss in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Pelipper: Weather Ball
- Archaludon: Stamina · Dragon Pulse, Electro Shot

### 690. Win in 10 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball
- Grimmsnarl (fainted): Light Screen, Reflect, Spirit Break, Parting Shot
- Pelipper (fainted): @ Sitrus Berry
- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse

### 691. Win in 8 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect, Shadow Ball
- Milotic (fainted): Competitive · Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect

### 692. Win in 6 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Rillaboom (fainted)
- Garchomp (fainted): Stomping Tantrum
- Sneasler (fainted): @ Grassy Seed · Rock Tomb, Dire Claw

### 693. Loss in 9 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Pelipper (fainted): Hurricane, Weather Ball

### 694. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Rillaboom: Fake Out, Grassy Glide
- Heatran: Earth Power, Heat Wave

### 695. Loss in 8 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar: Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Rillaboom: Wood Hammer, Grassy Glide
- Primarina (fainted): @ Grassy Seed · Moonblast

### 696. Win in 5 turns (2026-12-20)

Team preview: Basculegion, Rillaboom, Salamence, Kingambit, Heatran, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Heatran (fainted): Magma Storm
- Basculegion (fainted): Last Respects

### 697. Loss in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Pelipper: @ Sitrus Berry · Weather Ball
- Archaludon: Stamina · Dragon Pulse, Electro Shot

### 698. Loss in 5 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Primarina: Hyper Voice, Protect, Moonblast
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom: Fake Out, Grassy Glide
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor

### 699. Win in 6 turns (2026-12-20)

Team preview: Indeedee, Sneasler, Froslass, Whimsicott, Staraptor, Heatran

- Whimsicott: @ Focus Sash · Tailwind, Encore, Moonblast
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Sneasler (fainted): @ Psychic Seed · Dire Claw, Rock Tomb
- Indeedee (fainted): Expanding Force

### 700. Loss in 10 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Heatran: Heat Wave, Protect, Earth Power, Flash Cannon
- Rillaboom (fainted): Fake Out, Grassy Glide, High Horsepower, Wood Hammer

### 701. Win in 9 turns (2026-12-20)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Sneasler (fainted): Fake Out, Dire Claw, Protect
- Rillaboom (fainted): Wood Hammer, Fake Out
- Basculegion (fainted): Protect
- Kingambit (fainted): Sucker Punch

### 702. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect, Spirit Break
- Pelipper (fainted)
- Archaludon: Stamina · Dragon Pulse, Electro Shot

### 703. Loss in 8 turns (2026-12-20)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Volcarona, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Tailwind
- Volcarona: @ Sitrus Berry · Struggle Bug, Rage Powder, Fiery Dance, Protect
- Kingambit (fainted): Kowtow Cleave

### 704. Loss in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler: @ White Herb · Close Combat, Fake Out
- Heatran (fainted)
- Rillaboom: High Horsepower, Grassy Glide

### 705. Win in 7 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted)

### 706. Loss in 9 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Grimmsnarl: Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Tailwind

### 707. Win in 5 turns (2026-12-20)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Volt Switch
- Garchomp (fainted): Stomping Tantrum
- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 708. Win in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb, Shadow Ball, Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Rillaboom (fainted)
- Kommo-o (fainted): Clangorous Soul, Clanging Scales, Protect

### 709. Win in 9 turns (2026-12-20)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect, Aurora Veil, Blizzard
- Sneasler (fainted): Dire Claw
- Kingambit (fainted): Swords Dance, Sucker Punch, Protect, Kowtow Cleave
- Basculegion (fainted): Last Respects, Liquidation, Protect

### 710. Loss in 9 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Grimmsnarl (fainted): Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Weather Ball
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball

### 711. Win in 6 turns (2026-12-20)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect, Shadow Ball
- Milotic (fainted): Scald, Ice Beam, Protect, Recover
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega
- Incineroar (fainted): Intimidate · Flare Blitz

### 712. Win in 7 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Flower Trick, Triple Axel
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat
- Heatran (fainted): Heat Wave
- Indeedee-F (fainted): Follow Me, Psychic

### 713. Loss in 4 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Whimsicott (fainted)
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Regidrago: Dragon Energy, Earth Power

### 714. Loss in 8 turns (2026-12-20)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Rock Slide
- Farigiraf (fainted): @ Sitrus Berry · Psychic
- Kingambit: Kowtow Cleave, Low Kick
- Rillaboom (fainted): Fake Out, Grassy Glide

### 715. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted): Light Screen
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Hurricane

### 716. Win in 7 turns (2026-12-20)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Close Combat, Rock Slide
- Archaludon (fainted): @ Sitrus Berry · Stamina · Dragon Pulse, Aura Sphere, Electro Shot
- Kingambit (fainted): Sucker Punch, Protect
- Basculegion (fainted): @ Focus Sash · Protect

### 717. Win in 5 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Psychic Fangs
- Whimsicott (fainted)
- Regidrago (fainted)
- Indeedee-F (fainted): Protect, Psychic

### 718. Win in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Protect
- Grimmsnarl (fainted)
- Pelipper (fainted): Weather Ball
- Archaludon (fainted)

### 719. Win in 9 turns (2026-12-20)

Team preview: Indeedee, Sneasler, Froslass, Whimsicott, Staraptor, Heatran

- Whimsicott (fainted): @ Focus Sash · Tailwind
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost
- Heatran (fainted): Heat Wave, Earth Power, Protect
- Sneasler (fainted): Rock Tomb

### 720. Win in 4 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted)

### 721. Win in 6 turns (2026-12-20)

Team preview: Ninetales-Alola, Rillaboom, Basculegion, Staraptor, Volcarona, Raichu

- Volcarona (fainted): Quiver Dance, Protect
- Ninetales-Alola: Blizzard
- Rillaboom (fainted): Fake Out, Grassy Glide
- Basculegion (fainted): Wave Crash

### 722. Win in 8 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Roost, Brave Bird
- Indeedee-F (fainted): Psychic
- Heatran (fainted): Heat Wave

### 723. Loss in 14 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted): @ Sitrus Berry · Hurricane, Weather Ball, Tailwind
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Swampert: @ Swampertite · → Swampert-Mega · Wave Crash, Ice Punch, Protect
- Archaludon: Stamina · Electro Shot, Snarl, Dragon Pulse, Flash Cannon

### 724. Win in 7 turns (2026-12-20)

Team preview: Raichu, Incineroar, Rillaboom, Floette-Eternal, Volcarona, Basculegion

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Volcarona (fainted): Quiver Dance, Protect, Struggle Bug
- Basculegion (fainted): Flip Turn
- Incineroar (fainted): Intimidate · Fake Out, Throat Chop

### 725. Loss in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Tailwind, Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out
- Rillaboom: High Horsepower
- Heatran: @ Shuca Berry · Protect, Earth Power, Heat Wave

### 726. Win in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song
- Incineroar (fainted): Intimidate · Parting Shot, Flare Blitz
- Raichu (fainted): Zap Cannon
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 727. Loss in 5 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Indeedee-F: Psychic, Follow Me
- Heatran

### 728. Win in 5 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Knock Off
- Milotic (fainted): @ Sitrus Berry · Competitive · Icy Wind, Scald
- Excadrill (fainted): Rock Slide, High Horsepower
- Gholdengo (fainted): Shadow Ball

### 729. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice
- Sneasler (fainted): Fake Out, Close Combat
- Rillaboom (fainted): Wood Hammer, Fake Out
- Heatran (fainted): Earth Power

### 730. Win in 12 turns (2026-12-20)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Incineroar (fainted): Intimidate · Parting Shot, Flare Blitz, Fake Out, Helping Hand
- Regidrago (fainted): Protect, Dragon Energy
- Whimsicott (fainted)

### 731. Loss in 5 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Flower Trick
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Brave Bird, Close Combat, Roost
- Heatran: Heat Wave, Earth Power

### 732. Win in 6 turns (2026-12-20)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): Iron Head, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Milotic (fainted): @ Sitrus Berry · Competitive · Ice Beam
- Tyranitar (fainted): Knock Off

### 733. Win in 5 turns (2026-12-20)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Basculegion (fainted): Protect, Aqua Jet
- Froslass (fainted): @ Froslassite · → Froslass-Mega
- Sneasler (fainted): Fake Out
- Kingambit (fainted): Swords Dance, Kowtow Cleave, Sucker Punch

### 734. Loss in 10 turns (2026-12-20)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Protect, Shadow Ball
- Primarina: Moonblast, Protect
- Heatran: Heat Wave, Protect
- Sneasler: @ White Herb · Fake Out, Close Combat

### 735. Loss in 8 turns (2026-12-20)

Team preview: Raichu, Sinistcha, Pelipper, Golisopod, Basculegion, Archaludon

- Archaludon: Stamina · Electro Shot, Snarl, Dragon Pulse
- Pelipper (fainted): Hurricane
- Sinistcha (fainted)
- Basculegion (fainted)

### 736. Loss in 4 turns (2026-12-20)

Team preview: Arcanine-Hisui, Milotic, Raichu, Staraptor, Gholdengo, Kingambit

- Arcanine-Hisui
- Gholdengo (fainted): Make It Rain
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Kingambit: Kowtow Cleave, Sucker Punch

### 737. Loss in 6 turns (2026-12-20)

Team preview: Primarina, Armarouge, Indeedee-F, Salamence, Sneasler, Regidrago

- Primarina: Moonblast, Hyper Voice, Aqua Jet
- Indeedee-F (fainted): Follow Me
- Armarouge: Protect
- Regidrago: Draco Meteor, Dragon Pulse, Dragon Energy

### 738. Loss in 4 turns (2026-12-20)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott: @ Occa Berry · Tailwind
- Glimmora (fainted): Earth Power
- Kingambit: Defiant · Sucker Punch, Kowtow Cleave
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 739. Loss in 6 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Brave Bird, Close Combat
- Indeedee-F (fainted): Psychic, Follow Me
- Heatran: Heat Wave

### 740. Win in 6 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice
- Sneasler (fainted)
- Rillaboom (fainted): Fake Out
- Heatran (fainted): @ Shuca Berry · Earth Power

### 741. Win in 5 turns (2026-12-20)

Team preview: Raichu, Staraptor, Primarina, Scizor, Dragapult, Farigiraf

- Scizor (fainted): Bug Bite
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Dragapult (fainted): @ Life Orb · Draco Meteor, Shadow Ball
- Primarina (fainted)

### 742. Win in 5 turns (2026-12-20)

Team preview: Raichu, Kingambit, Arcanine-Hisui, Sneasler, Froslass, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball
- Rillaboom: Fake Out, Wood Hammer
- Sneasler: @ Grassy Seed · Dire Claw
- Arcanine-Hisui (fainted): @ Focus Sash

### 743. Loss in 5 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper: Helping Hand
- Basculegion-F (fainted): @ Focus Sash · Muddy Water
- Archaludon (fainted): Stamina · Electro Shot
- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head, Sucker Punch

### 744. Loss in 6 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar: Sludge Bomb, Shadow Ball
- Primarina (fainted): @ Grassy Seed · Moonblast
- Incineroar: @ Sitrus Berry · Intimidate · Parting Shot, Fake Out
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect, Focus Blast

### 745. Win in 11 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Protect, Ice Punch
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Hurricane, Tailwind
- Archaludon (fainted): Stamina · Electro Shot
- Venusaur (fainted): Sludge Bomb, Protect

### 746. Win in 5 turns (2026-12-20)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Basculegion (fainted): Wave Crash
- Regidrago (fainted): Protect, Dragon Energy
- Whimsicott (fainted): Tailwind, Protect
- Gholdengo (fainted): Nasty Plot, Make It Rain

### 747. Win in 7 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave
- Sneasler (fainted): Protect, Fake Out
- Rillaboom (fainted)
- Primarina (fainted)

### 748. Loss in 7 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper (fainted): Weather Ball
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life
- Basculegion-F (fainted): @ Focus Sash · Muddy Water
- Archaludon: Stamina · Electro Shot, Dragon Pulse

### 749. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Electro Shot

### 750. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect, Focus Blast
- Primarina: @ Grassy Seed · Calm Mind, Moonblast, Hyper Voice
- Rillaboom (fainted): Grassy Glide
- Gengar (fainted): Shadow Ball

### 751. Win in 5 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Weather Ball, Wide Guard

### 752. Win in 7 turns (2026-12-20)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Volcarona, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Double-Edge
- Volcarona (fainted): Struggle Bug, Rage Powder
- Kingambit (fainted): Kowtow Cleave
- Basculegion (fainted): Aqua Jet

### 753. Loss in 7 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · Protect, High Horsepower, Ice Punch
- Pelipper (fainted)
- Archaludon: Stamina · Electro Shot, Snarl
- Venusaur (fainted): Sludge Bomb

### 754. Loss in 5 turns (2026-12-20)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Sneasler, Garchomp

- Incineroar: Intimidate · Parting Shot
- Basculegion: Wave Crash
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Draining Kiss

### 755. Loss in 8 turns (2026-12-20)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Regieleki (fainted): Thunderbolt, Protect, Volt Switch
- Rillaboom (fainted): Wood Hammer, Grassy Glide
- Sneasler: @ Grassy Seed · Gunk Shot, Close Combat

### 756. Loss in 4 turns (2026-12-20)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Heatran: Heat Wave
- Rillaboom: Fake Out

### 757. Loss in 7 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Kommo-o (fainted)
- Rillaboom: U-turn, Wood Hammer
- Primarina: @ Grassy Seed · Moonblast, Hyper Voice

### 758. Loss in 4 turns (2026-12-20)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Whimsicott (fainted): @ Focus Sash · Tailwind
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Solar Beam
- Regidrago: Earth Power

### 759. Win in 6 turns (2026-12-20)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Hurricane, Weather Ball

### 760. Win in 6 turns (2026-12-20)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Gholdengo (fainted): Make It Rain, Protect, Shadow Ball
- Rillaboom (fainted)
- Arcanine-Hisui (fainted): @ Focus Sash · Flare Blitz

### 761. Win in 8 turns (2026-12-20)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): Fake Out, Grassy Glide
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot
- Basculegion (fainted): @ Focus Sash · Last Respects, Aqua Jet

### 762. Loss in 6 turns (2026-12-20)

Team preview: Froslass, Garchomp, Basculegion, Archaludon, Registeel, Terrakion

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Terrakion (fainted): Close Combat, Rock Slide
- Garchomp: @ Sitrus Berry · Stomping Tantrum, Dragon Tail

### 763. Win in 7 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Indeedee-F (fainted): Protect, Follow Me
- Heatran (fainted): Heat Wave, Protect, Power Gem
- Runerigus (fainted): @ Sitrus Berry · Ally Switch, Body Press, Protect

### 764. Loss in 6 turns (2026-12-20)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Regidrago (fainted): Protect, Dragon Energy, Draco Meteor
- Whimsicott (fainted): Tailwind
- Basculegion: Last Respects

### 765. Loss in 6 turns (2026-12-20)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Protect, Wave Crash
- Pelipper: Tailwind, Hurricane
- Archaludon: Stamina · Electro Shot, Dragon Pulse, Snarl

### 766. Win in 10 turns (2026-12-20)

Team preview: Incineroar, Rillaboom, Sneasler, Floette-Eternal, Dondozo, Tatsugiri

- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Protect, Muddy Water
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat
- Dondozo (fainted): Earthquake, Protect
- Floette-Eternal (fainted)

### 767. Win in 6 turns (2026-12-20)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Indeedee-F (fainted): Protect, Psychic, Follow Me
- Heatran (fainted): Earth Power, Heat Wave
- Primarina (fainted): Hyper Voice
- Runerigus (fainted): Ally Switch

### 768. Loss in 5 turns (2026-12-20)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o (fainted): Clangorous Soul, Clanging Scales
- Primarina: Moonblast, Hyper Voice
- Gengar: Shadow Ball

### 769. Loss in 9 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper: Weather Ball
- Archaludon (fainted): Stamina · Snarl, Electro Shot
- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life

### 770. Win in 6 turns (2026-12-20)

Team preview: Basculegion, Rillaboom, Salamence, Kingambit, Heatran, Sneasler

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Heatran (fainted): Power Gem, Magma Storm
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice
- Basculegion (fainted): Wave Crash

### 771. Win in 7 turns (2026-12-20)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper (fainted): Helping Hand
- Basculegion-F (fainted): Muddy Water, Protect
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life, Sucker Punch
- Archaludon (fainted): @ Leftovers · Stamina · Electro Shot

### 772. Win in 7 turns (2026-12-20)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect
- Sneasler (fainted): Dire Claw
- Garchomp (fainted): Stomping Tantrum
- Kingambit (fainted): Protect, Kowtow Cleave

### 773. Win in 10 turns (2026-12-20)

Team preview: Sneasler, Primarina, Rillaboom, Regieleki, Heatran, Froslass

- Heatran (fainted): Heat Wave, Protect
- Rillaboom (fainted): Wood Hammer, Fake Out
- Primarina (fainted): Hyper Voice
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Protect

### 774. Win in 7 turns (2026-12-21)

Team preview: Dragapult, Sneasler, Rillaboom, Primarina, Farigiraf, Camerupt

- Sneasler (fainted): Fake Out, Close Combat
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic, Helping Hand
- Primarina (fainted): Hyper Voice, Moonblast
- Camerupt

### 775. Win in 5 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Protect, Shadow Ball
- Sneasler (fainted): @ White Herb · Fake Out
- Rillaboom (fainted): High Horsepower, Fake Out, Grassy Glide
- Heatran (fainted)

### 776. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch, Protect
- Grimmsnarl: Light Screen, Parting Shot
- Pelipper
- Archaludon: Flash Cannon, Electro Shot

### 777. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass: @ Froslassite · → Froslass-Mega · Protect, Blizzard, Shadow Ball
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Regieleki (fainted)
- Rillaboom: Fake Out, Wood Hammer

### 778. Win in 5 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): Fake Out
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): Heat Wave, Protect

### 779. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave, Flash Cannon
- Primarina: Protect, Aqua Jet, Moonblast
- Rillaboom (fainted): Fake Out, Grassy Glide

### 780. Loss in 8 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Primarina (fainted): @ Grassy Seed · Moonblast
- Kommo-o: Clangorous Soul, Protect, Clanging Scales
- Gengar: Sludge Bomb, Shadow Ball, Protect

### 781. Win in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): @ Focus Sash · Ice Beam, Muddy Water
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Snarl, Dragon Pulse
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Protect, Sucker Punch

### 782. Loss in 5 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Sneasler: Fake Out, Dire Claw
- Garchomp: Scale Shot, Stomping Tantrum

### 783. Win in 5 turns (2026-12-21)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler (fainted): Fake Out, Poison Jab, Rock Slide
- Kingambit (fainted): Defiant
- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Psychic
- Farigiraf (fainted)

### 784. Loss in 8 turns (2026-12-21)

Team preview: Ninetales-Alola, Rillaboom, Basculegion, Staraptor, Volcarona, Raichu

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Ninetales-Alola: Protect, Blizzard
- Basculegion: Aqua Jet, Last Respects

### 785. Win in 6 turns (2026-12-21)

Team preview: Gholdengo, Gardevoir, Sneasler, Salamence, Incineroar, Indeedee-F

- Gardevoir (fainted): @ Gardevoirite · → Gardevoir-Mega · Protect, Calm Mind
- Sneasler (fainted): @ Psychic Seed · Throat Chop
- Indeedee-F (fainted): Protect
- Incineroar: Intimidate · Flare Blitz, Parting Shot

### 786. Win in 3 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Dragapult, Heatran

- Regieleki (fainted): Volt Switch, Thunderbolt
- Heatran (fainted): @ Shuca Berry · Heat Wave
- Regidrago (fainted)
- Primarina (fainted)

### 787. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Blizzard
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom (fainted): Wood Hammer
- Heatran: Flash Cannon, Heat Wave, Earth Power

### 788. Loss in 8 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Kommo-o (fainted): Clanging Scales, Clangorous Soul, Protect
- Incineroar: @ Sitrus Berry · Intimidate · Helping Hand, Flare Blitz, Parting Shot
- Rillaboom: Wood Hammer

### 789. Win in 4 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted): Helping Hand, Weather Ball
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega
- Archaludon (fainted)

### 790. Win in 5 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect
- Kingambit (fainted): Defiant · Protect, Sucker Punch
- Rillaboom (fainted): Fake Out, Wood Hammer
- Garchomp (fainted)

### 791. Win in 3 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Dragapult, Heatran

- Sneasler (fainted)
- Dragapult (fainted): Shadow Ball
- Primarina (fainted)
- Regidrago (fainted): @ Choice Scarf

### 792. Loss in 5 turns (2026-12-21)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Heat Wave, Protect
- Kingambit: Sucker Punch, Kowtow Cleave
- Basculegion: Liquidation

### 793. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom: Wood Hammer, Grassy Glide
- Heatran: Flash Cannon, Heat Wave

### 794. Loss in 8 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Dragapult (fainted): Will-O-Wisp, Shadow Ball, Protect, Draco Meteor
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Protect, Fake Out
- Farigiraf: @ Grassy Seed · Psychic, Trick Room
- Rillaboom: Fake Out, U-turn, Grassy Glide

### 795. Loss in 5 turns (2026-12-21)

Team preview: Sylveon, Rillaboom, Gholdengo, Arcanine-Hisui, Staraptor, Raichu

- Gholdengo: Make It Rain, Shadow Ball
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Rillaboom: Fake Out

### 796. Win in 8 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): @ Shuca Berry · Heat Wave, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect, Blizzard, Shadow Ball
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat

### 797. Loss in 6 turns (2026-12-21)

Team preview: Regieleki, Froslass, Charizard, Dondozo, Tatsugiri, Garchomp

- Regieleki: Thunderbolt, Volt Switch
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball
- Dondozo (fainted): Order Up, Protect, Double-Edge, Wave Crash
- Tatsugiri

### 798. Win in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Dragon Pulse

### 799. Loss in 4 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Rillaboom: High Horsepower

### 800. Win in 6 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast, Protect
- Regidrago (fainted): Protect
- Indeedee-F (fainted): Helping Hand

### 801. Loss in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball, Perish Song, Sludge Bomb
- Kommo-o: Aura Sphere
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Raichu: Lightning Rod · Fake Out, Zap Cannon

### 802. Loss in 10 turns (2026-12-21)

Team preview: Archaludon, Grimmsnarl, Charizard, Basculegion, Farigiraf, Venusaur

- Venusaur (fainted): @ Venusaurite · → Venusaur-Mega · Giga Drain, Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic
- Archaludon: Stamina · Snarl, Dragon Pulse

### 803. Win in 4 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom (fainted): Wood Hammer, Grassy Glide
- Heatran (fainted)

### 804. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect, Hurricane, Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect
- Pelipper: @ Sitrus Berry · Wide Guard, Weather Ball
- Archaludon: Electro Shot

### 805. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard, Protect
- Sneasler (fainted)
- Rillaboom (fainted): Wood Hammer
- Heatran: Heat Wave, Earth Power

### 806. Win in 5 turns (2026-12-21)

Team preview: Flamigo, Incineroar, Primarina, Farigiraf, Gengar, Regidrago

- Flamigo: @ Focus Sash · Tailwind, Protect
- Incineroar (fainted): Intimidate · Darkest Lariat
- Primarina (fainted)
- Gengar (fainted): @ Gengarite · → Gengar-Mega

### 807. Loss in 3 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): @ Focus Sash · Ice Beam
- Pelipper: Hurricane, Weather Ball
- Archaludon: Stamina · Electro Shot

### 808. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler: @ White Herb · Close Combat, Gunk Shot
- Rillaboom: Fake Out

### 809. Loss in 8 turns (2026-12-21)

Team preview: Basculegion, Floette-Eternal, Incineroar, Raichu, Rillaboom, Volcarona

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect
- Volcarona: Heat Wave, Quiver Dance, Struggle Bug, Protect
- Rillaboom: U-turn
- Basculegion: Last Respects

### 810. Win in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect, Parting Shot, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Pelipper (fainted): @ Sitrus Berry · Wide Guard, Hurricane

### 811. Loss in 4 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor, Protect
- Rillaboom: Fake Out
- Incineroar (fainted): Intimidate · Fake Out
- Basculegion: @ Focus Sash · Last Respects

### 812. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Sneasler (fainted): Fake Out, Dire Claw
- Garchomp: @ Garchompite · → Garchomp-Mega · Stomping Tantrum, Scale Shot, Rock Slide
- Kingambit (fainted)
- Rillaboom: Fake Out

### 813. Win in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect, Parting Shot, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 814. Win in 6 turns (2026-12-21)

Team preview: Raichu, Heatran, Ninetales-Alola, Basculegion, Staraptor, Regidrago

- Raichu (fainted): Protect
- Heatran (fainted): Heat Wave
- Ninetales-Alola: Aurora Veil
- Basculegion

### 815. Win in 11 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Pelipper (fainted): @ Sitrus Berry · Tailwind, Hurricane, Weather Ball

### 816. Win in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Sneasler (fainted): @ Focus Sash · Fake Out
- Kingambit (fainted): Defiant · Kowtow Cleave
- Garchomp (fainted): @ Garchompite · → Garchomp-Mega · Scale Shot
- Rillaboom (fainted): Fake Out

### 817. Loss in 4 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Heat Wave
- Whimsicott (fainted): @ Focus Sash · Tailwind
- Regidrago: Draco Meteor, Dragon Energy

### 818. Win in 6 turns (2026-12-21)

Team preview: Sylveon, Raichu, Whimsicott, Metagross, Indeedee-F, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Metagross (fainted)
- Whimsicott: Moonblast, Encore
- Regidrago (fainted): Dragon Energy

### 819. Win in 9 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Sneasler (fainted): Fake Out, Dire Claw, Close Combat
- Garchomp (fainted): @ Garchompite · → Garchomp-Mega · Scale Shot, Rock Slide
- Kingambit (fainted): Protect, Sucker Punch, Kowtow Cleave
- Incineroar (fainted): Intimidate · Fake Out

### 820. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Whimsicott: Tailwind, Moonblast, Encore
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Heat Wave
- Indeedee-F: Psychic, Follow Me
- Regidrago: Dragon Energy

### 821. Loss in 4 turns (2026-12-21)

Team preview: Whimsicott, Staraptor, Regidrago, Gholdengo, Delphox, Tsareena

- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Heat Wave, Psychic
- Tsareena (fainted): Helping Hand
- Regidrago: Earth Power
- Gholdengo

### 822. Win in 6 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Stomping Tantrum
- Whimsicott (fainted): Moonblast, Protect
- Indeedee-F (fainted): Psychic
- Regidrago (fainted)

### 823. Win in 4 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Grimmsnarl, Raichu, Primarina

- Raichu (fainted): Lightning Rod · Volt Tackle
- Pelipper (fainted): Hurricane
- Archaludon (fainted): Stamina · Electro Shot

### 824. Win in 7 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Draco Meteor, Hyper Voice
- Sneasler (fainted): @ White Herb · Gunk Shot, Close Combat, Protect
- Heatran (fainted)
- Rillaboom (fainted): Wood Hammer

### 825. Loss in 6 turns (2026-12-21)

Team preview: Raichu, Staraptor, Primarina, Scizor, Dragapult, Farigiraf

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Dragapult: Will-O-Wisp, Draco Meteor, Shadow Ball
- Scizor (fainted): Bullet Punch
- Primarina: Moonblast

### 826. Loss in 4 turns (2026-12-21)

Team preview: Sylveon, Raichu, Whimsicott, Metagross, Indeedee-F, Regidrago

- Metagross: @ Metagrossite · → Metagross-Mega · Iron Head, Psychic Fangs
- Indeedee-F (fainted): Follow Me
- Whimsicott: @ Focus Sash · Tailwind, Moonblast

### 827. Win in 5 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Sneasler (fainted): @ Focus Sash · Fake Out, Close Combat
- Garchomp (fainted): @ Garchompite · → Garchomp-Mega
- Kingambit (fainted)
- Rillaboom (fainted): Fake Out

### 828. Loss in 7 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Dragapult (fainted): Draco Meteor, Will-O-Wisp, Shadow Ball
- Kingambit: @ Focus Sash · Sucker Punch, Kowtow Cleave, Low Kick
- Farigiraf: @ Grassy Seed · Trick Room, Psychic

### 829. Win in 6 turns (2026-12-21)

Team preview: Froslass, Regice, Basculegion, Sneasler, Heatran, Pawmot

- Heatran (fainted): Earth Power
- Regice (fainted): Ice Beam
- Pawmot (fainted)
- Sneasler (fainted): Gunk Shot

### 830. Win in 4 turns (2026-12-21)

Team preview: Flamigo, Incineroar, Primarina, Farigiraf, Gengar, Regidrago

- Flamigo (fainted): @ Focus Sash · Close Combat
- Incineroar (fainted): Intimidate · Darkest Lariat
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect
- Regidrago (fainted)

### 831. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Grimmsnarl: Light Screen, Reflect, Spirit Break
- Pelipper: @ Sitrus Berry · Weather Ball

### 832. Win in 4 turns (2026-12-21)

Team preview: Flamigo, Gengar, Primarina, Farigiraf, Regidrago, Incineroar

- Flamigo (fainted): @ Focus Sash
- Regidrago (fainted): Dragon Energy, Earth Power
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect
- Primarina (fainted): Hyper Voice

### 833. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Pelipper (fainted)
- Basculegion-F (fainted): Muddy Water, Ice Beam
- Archaludon: Stamina · Electro Shot, Dragon Pulse
- Golisopod: @ Golisopite · → Golisopod-Mega

### 834. Loss in 7 turns (2026-12-21)

Team preview: Raichu, Incineroar, Rillaboom, Floette-Eternal, Volcarona, Basculegion

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect
- Incineroar (fainted): Intimidate · Flare Blitz
- Basculegion (fainted): Wave Crash
- Rillaboom: Fake Out, Grassy Glide

### 835. Loss in 3 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran: Heat Wave
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 836. Win in 4 turns (2026-12-21)

Team preview: Flamigo, Incineroar, Primarina, Farigiraf, Gengar, Regidrago

- Flamigo (fainted): Close Combat
- Incineroar (fainted): Intimidate · Darkest Lariat
- Regidrago (fainted): Dragon Energy
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Shadow Ball

### 837. Win in 7 turns (2026-12-21)

Team preview: Dragapult, Glimmora, Scovillain, Dondozo, Tatsugiri-Droopy, Sylveon

- Glimmora (fainted)
- Dragapult (fainted): Draco Meteor
- Tatsugiri-Droopy (fainted): Muddy Water
- Dondozo (fainted): Protect, Order Up, Wave Crash

### 838. Loss in 4 turns (2026-12-21)

Team preview: Grimmsnarl, Farigiraf, Golisopod, Charizard, Archaludon, Politoed

- Grimmsnarl: Reflect, Parting Shot
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Archaludon: Stamina · Electro Shot, Snarl
- Politoed: Weather Ball

### 839. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Kingambit (fainted): @ Chople Berry · Kowtow Cleave
- Sneasler: @ White Herb · Close Combat, Dire Claw
- Rillaboom: Fake Out, Wood Hammer

### 840. Win in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl (fainted)
- Archaludon (fainted): Stamina · Protect, Dragon Pulse
- Pelipper (fainted)

### 841. Loss in 4 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross: @ Metagrossite · → Metagross-Mega · Iron Head, Psychic Fangs, Protect
- Indeedee-F: Psychic
- Sneasler (fainted): @ Psychic Seed · Dire Claw

### 842. Win in 6 turns (2026-12-21)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Kingambit (fainted): @ Chople Berry · Defiant · Kowtow Cleave, Sucker Punch
- Sneasler (fainted): @ White Herb · Close Combat, Dire Claw
- Heatran (fainted): Protect
- Rillaboom (fainted): Grassy Glide, Wood Hammer

### 843. Loss in 12 turns (2026-12-21)

Team preview: Glimmora, Maushold, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Glimmora (fainted): Power Gem
- Maushold (fainted): Super Fang, Feint
- Tatsugiri-Droopy: @ Tatsugirinite · Special Order · → Tatsugiri-Droopy-Mega · Protect, Muddy Water
- Dondozo (fainted): Order Up, Protect, Earthquake

### 844. Loss in 8 turns (2026-12-21)

Team preview: Espeon, Blaziken, Basculegion, Rillaboom, Whimsicott, Raichu

- Rillaboom (fainted): Fake Out, High Horsepower
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Basculegion: Flip Turn, Wave Crash, Aqua Jet
- Blaziken (fainted): Speed Boost · Flare Blitz

### 845. Win in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse
- Grimmsnarl (fainted): Reflect, Light Screen
- Pelipper (fainted)
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect

### 846. Win in 10 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Solar Beam, Weather Ball, Protect
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Regidrago (fainted): Dragon Energy, Earth Power
- Indeedee-F (fainted): Protect, Follow Me

### 847. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Volcarona, Sneasler

- Kingambit (fainted): Defiant · Swords Dance, Sucker Punch
- Sneasler (fainted): @ Focus Sash · Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Double-Edge
- Basculegion (fainted): Aqua Jet

### 848. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): @ Focus Sash · Protect, Muddy Water
- Pelipper (fainted): Hurricane, Weather Ball
- Archaludon: Stamina · Electro Shot, Protect
- Golisopod: @ Golisopite · → Golisopod-Mega · Sucker Punch

### 849. Win in 10 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Reflect, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Protect
- Pelipper (fainted): @ Sitrus Berry · Hurricane

### 850. Win in 5 turns (2026-12-21)

Team preview: Golisopod, Pelipper, Archaludon, Basculegion, Regieleki, Farigiraf

- Pelipper (fainted): Weather Ball
- Basculegion (fainted): Wave Crash
- Golisopod: @ Golisopite · → Golisopod-Mega · Sucker Punch, Leech Life
- Farigiraf: Psychic, Protect

### 851. Win in 4 turns (2026-12-21)

Team preview: Arcanine-Hisui, Gholdengo, Garchomp, Raichu, Rillaboom, Staraptor

- Gholdengo: Make It Rain, Nasty Plot
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Rillaboom
- Arcanine-Hisui (fainted)

### 852. Win in 8 turns (2026-12-21)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Flare Blitz
- Farigiraf (fainted): @ Sitrus Berry · Psychic
- Kingambit (fainted): Kowtow Cleave, Sucker Punch
- Rillaboom (fainted): Fake Out, Grassy Glide

### 853. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Electro Shot, Flash Cannon, Dragon Pulse
- Grimmsnarl (fainted): Reflect
- Pelipper: @ Sitrus Berry · Hurricane, Tailwind, Weather Ball

### 854. Win in 7 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): @ Shuca Berry · Flash Cannon

### 855. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb
- Raichu (fainted): Zap Cannon
- Kommo-o (fainted)
- Rillaboom: Wood Hammer

### 856. Loss in 6 turns (2026-12-21)

Team preview: Raichu, Sinistcha, Pelipper, Golisopod, Basculegion, Archaludon

- Basculegion (fainted)
- Pelipper (fainted): Helping Hand
- Archaludon: Stamina · Electro Shot
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head, Protect, Sucker Punch

### 857. Win in 6 turns (2026-12-21)

Team preview: Gengar, Charizard, Kingambit, Regidrago, Rillaboom, Sneasler

- Kingambit (fainted): Swords Dance, Sucker Punch
- Regidrago (fainted): Dragon Energy
- Rillaboom (fainted): Grassy Glide, Wood Hammer
- Sneasler (fainted): Protect, Close Combat

### 858. Loss in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl: Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Pelipper (fainted): @ Sitrus Berry

### 859. Loss in 9 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Milotic: Ice Beam, Scald
- Gholdengo (fainted): Nasty Plot
- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Dragon Dance, Knock Off, Protect
- Sinistcha: Protect, Matcha Gotcha, Strength Sap

### 860. Loss in 3 turns (2026-12-21)

Team preview: Whimsicott, Regidrago, Indeedee-F, Sneasler, Charizard, Metagross

- Indeedee-F (fainted): Helping Hand, Follow Me
- Regidrago: Dragon Energy
- Metagross: @ Metagrossite · → Metagross-Mega · Stomping Tantrum

### 861. Loss in 4 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Sneasler: @ White Herb · Protect, Dire Claw, Close Combat
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast
- Basculegion: Liquidation

### 862. Loss in 8 turns (2026-12-21)

Team preview: Farigiraf, Whimsicott, Gardevoir, Camerupt, Rhyperior, Regidrago

- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega
- Farigiraf: @ Sitrus Berry · Protect, Trick Room, Psychic, Bulldoze
- Regidrago (fainted): Protect, Dragon Energy, Earth Power
- Rhyperior: @ Weakness Policy · Rock Slide, High Horsepower, Heat Crash

### 863. Win in 8 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias (fainted): @ Latiasite · → Latias-Mega · Protect, Tailwind, Mist Ball
- Incineroar (fainted): Intimidate
- Primarina (fainted): Calm Mind, Hyper Voice, Moonblast, Protect
- Heatran (fainted): Heat Wave, Protect

### 864. Win in 3 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Dragapult, Heatran

- Regieleki (fainted): Volt Switch, Thunderbolt
- Dragapult (fainted): Shadow Ball
- Sneasler (fainted)
- Regidrago (fainted): Dragon Energy

### 865. Win in 5 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Gholdengo (fainted): Nasty Plot, Shadow Ball
- Arcanine-Hisui (fainted): @ Focus Sash
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 866. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore, Helping Hand, Moonblast
- Regidrago (fainted): Dragon Energy
- Sneasler: Protect, Close Combat
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball

### 867. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect, Weather Ball
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Archaludon: Stamina · Electro Shot, Dragon Pulse
- Pelipper: Tailwind

### 868. Win in 8 turns (2026-12-21)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Basculegion (fainted): Wave Crash, Last Respects
- Regidrago (fainted)
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Flare Blitz, Helping Hand

### 869. Loss in 6 turns (2026-12-21)

Team preview: Mamoswine, Whimsicott, Charizard, Sneasler, Indeedee-F, Kingambit

- Mamoswine: Protect, High Horsepower, Ice Shard
- Indeedee-F (fainted): Trick Room, Follow Me
- Kingambit: Iron Head, Kowtow Cleave

### 870. Win in 12 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Draco Meteor, Tailwind, Hyper Voice
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot
- Basculegion (fainted): Protect
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 871. Loss in 8 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Incineroar: @ Sitrus Berry · Intimidate · Parting Shot, Flare Blitz
- Sneasler: @ Grassy Seed · Protect, Dire Claw
- Heatran: Heat Wave, Earth Power
- Rillaboom (fainted): Wood Hammer

### 872. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Venusaur: Protect, Sludge Bomb
- Swampert (fainted)
- Archaludon: Stamina · Flash Cannon, Electro Shot

### 873. Loss in 9 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Make It Rain, Protect, Thunderbolt
- Milotic (fainted): Scald, Protect, Ice Beam
- Incineroar: Intimidate · Darkest Lariat, Flare Blitz, Parting Shot
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice

### 874. Loss in 8 turns (2026-12-21)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Flare Blitz
- Latios (fainted): Ice Beam
- Farigiraf (fainted): @ Sitrus Berry · Thunderbolt, Psychic
- Rillaboom (fainted): Fake Out, Grassy Glide

### 875. Win in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted)

### 876. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect, Electro Shot
- Grimmsnarl (fainted): Parting Shot, Reflect
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Wide Guard

### 877. Win in 6 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain
- Milotic (fainted): Competitive · Ice Beam, Protect
- Rillaboom (fainted): Grassy Glide
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice

### 878. Win in 12 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Rillaboom, Cobalion, Heatran, Raichu

- Regidrago (fainted): Dragon Energy
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast, Encore
- Cobalion (fainted): @ Grassy Seed · Body Press, Iron Defense, Protect
- Rillaboom (fainted): Grassy Glide

### 879. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Incineroar, Rillaboom, Kommo-o, Basculegion, Floette-Eternal

- Gengar: @ Gengarite · → Gengar-Mega · Sludge Bomb, Protect, Shadow Ball, Icy Wind
- Rillaboom (fainted): Fake Out, Grassy Glide
- Incineroar: Intimidate · Fake Out, Parting Shot
- Basculegion: Last Respects, Liquidation

### 880. Loss in 7 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias: @ Latiasite · → Latias-Mega · Protect, Draco Meteor, Tailwind, Mist Ball
- Incineroar (fainted): Intimidate · Parting Shot
- Sneasler (fainted): @ Grassy Seed · Dire Claw
- Rillaboom: Fake Out, High Horsepower

### 881. Win in 7 turns (2026-12-21)

Team preview: Espeon, Blaziken, Basculegion, Rillaboom, Whimsicott, Raichu

- Whimsicott (fainted): Tailwind, Moonblast
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Basculegion (fainted): Flip Turn, Aqua Jet
- Rillaboom: Fake Out, High Horsepower

### 882. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Rillaboom: High Horsepower
- Heatran

### 883. Win in 7 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect, Shadow Ball, Icy Wind
- Sneasler (fainted): Dire Claw, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide
- Regidrago (fainted)

### 884. Loss in 7 turns (2026-12-21)

Team preview: Whimsicott, Regidrago, Indeedee-F, Sneasler, Charizard, Metagross

- Indeedee-F: Follow Me, Psychic
- Regidrago: Dragon Energy, Draco Meteor, Earth Power

### 885. Win in 3 turns (2026-12-21)

Team preview: Garchomp, Sneasler, Registeel, Rillaboom, Floette-Eternal, Heatran

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega
- Heatran: Magma Storm, Earth Power
- Sneasler (fainted)
- Registeel

### 886. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Flash Cannon, Electro Shot, Dragon Pulse
- Pelipper (fainted)

### 887. Loss in 10 turns (2026-12-21)

Team preview: Glimmora, Maushold, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Glimmora: Mortal Spin, Venoshock
- Maushold (fainted): Super Fang, Follow Me
- Dondozo: Protect, Order Up, Body Press
- Tatsugiri-Droopy

### 888. Win in 6 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias (fainted): @ Latiasite · → Latias-Mega
- Rillaboom (fainted): Wood Hammer, High Horsepower, Fake Out
- Sneasler (fainted): @ Grassy Seed · Dire Claw
- Heatran (fainted)

### 889. Win in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Milotic, Gholdengo, Sinistcha

- Excadrill (fainted): High Horsepower
- Gholdengo (fainted)
- Tyranitar (fainted): Dragon Dance, Rock Slide
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect

### 890. Win in 6 turns (2026-12-21)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Kingambit (fainted): Defiant · Kowtow Cleave, Sucker Punch, Protect
- Sneasler (fainted): @ White Herb · Fake Out
- Rillaboom (fainted): Fake Out
- Heatran (fainted): @ Shuca Berry · Earth Power

### 891. Loss in 10 turns (2026-12-21)

Team preview: Archaludon, Grimmsnarl, Charizard, Basculegion, Farigiraf, Venusaur

- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon (fainted): Stamina · Aura Sphere, Dragon Pulse, Snarl, Flash Cannon
- Farigiraf (fainted): @ Sitrus Berry · Psychic
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Scorching Sands

### 892. Win in 5 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Sneasler (fainted): Fake Out, Close Combat
- Rillaboom (fainted): Fake Out, High Horsepower
- Heatran (fainted): Heat Wave

### 893. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Sneasler (fainted): @ White Herb · Dire Claw
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect, Draining Kiss
- Basculegion: Aqua Jet

### 894. Win in 9 turns (2026-12-21)

Team preview: Salamence, Metagross, Rillaboom, Heatran, Incineroar, Sinistcha

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Protect, Draco Meteor, Hyper Voice
- Incineroar (fainted): Intimidate · Parting Shot, Flare Blitz
- Rillaboom (fainted): Fake Out, High Horsepower
- Sinistcha (fainted): Rage Powder

### 895. Loss in 9 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor, Protect
- Sneasler
- Incineroar (fainted): Intimidate · Flare Blitz
- Rillaboom: Fake Out, Grassy Glide, Wood Hammer

### 896. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat, Protect
- Heatran (fainted)
- Rillaboom: Fake Out

### 897. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Volcarona, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Double-Edge
- Volcarona (fainted): @ Sitrus Berry · Fiery Dance, Rage Powder
- Basculegion (fainted): Last Respects, Aqua Jet
- Sneasler: Close Combat

### 898. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Heatran (fainted)
- Rillaboom (fainted): Fake Out, High Horsepower
- Sneasler: @ White Herb · Gunk Shot, Close Combat

### 899. Loss in 10 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Incineroar (fainted): Intimidate · Parting Shot, Fake Out
- Heatran (fainted): Heat Wave, Flash Cannon
- Rillaboom: Wood Hammer, Grassy Glide, High Horsepower
- Sneasler: @ Grassy Seed · Dire Claw, Protect, Close Combat

### 900. Win in 4 turns (2026-12-21)

Team preview: Sylveon, Raichu, Whimsicott, Metagross, Indeedee-F, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast
- Sylveon (fainted): Moonblast
- Regidrago (fainted): Dragon Pulse
- Whimsicott: @ Focus Sash · Moonblast

### 901. Win in 7 turns (2026-12-21)

Team preview: Reuniclus, Scrafty, Indeedee-F, Conkeldurr, Torkoal, Hatterene

- Indeedee-F (fainted): Follow Me, Helping Hand
- Reuniclus (fainted): Trick Room, Expanding Force
- Conkeldurr (fainted): Knock Off, Drain Punch, Mach Punch
- Torkoal (fainted): Eruption

### 902. Loss in 8 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect
- Milotic: Scald, Protect, Ice Beam, Recover
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Protect
- Incineroar: Intimidate · Darkest Lariat

### 903. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Heatran, Rillaboom, Kingambit, Basculegion, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat, Protect
- Rillaboom: Wood Hammer, Grassy Glide
- Heatran: @ Shuca Berry · Heat Wave

### 904. Win in 8 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Protect, Shadow Ball
- Kommo-o (fainted): Protect, Aura Sphere
- Raichu (fainted)
- Rillaboom (fainted): Fake Out, U-turn

### 905. Loss in 5 turns (2026-12-21)

Team preview: Raichu, Staraptor, Primarina, Scizor, Dragapult, Farigiraf

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Dragapult (fainted): Draco Meteor, Will-O-Wisp
- Scizor: Bug Bite
- Primarina: Moonblast

### 906. Win in 9 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias (fainted): @ Latiasite · → Latias-Mega · Protect, Tailwind, Mist Ball
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot, Throat Chop
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Dire Claw, Protect, Close Combat

### 907. Loss in 4 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Regieleki: Thunderbolt, Electroweb, Volt Switch
- Rillaboom

### 908. Win in 5 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect
- Rillaboom (fainted): Grassy Glide
- Regidrago (fainted)
- Garchomp (fainted): Protect, Stomping Tantrum

### 909. Win in 4 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Dragapult, Heatran

- Regidrago (fainted): Dragon Energy
- Primarina (fainted)
- Sneasler (fainted): Close Combat
- Dragapult (fainted): @ Life Orb · Shadow Ball, Draco Meteor

### 910. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect, Heat Wave
- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon: Stamina · Dragon Pulse

### 911. Win in 12 turns (2026-12-21)

Team preview: Latias, Rillaboom, Incineroar, Sneasler, Heatran, Primarina

- Latias (fainted): @ Latiasite · → Latias-Mega · Tailwind, Mist Ball, Draco Meteor
- Heatran (fainted): @ Shuca Berry · Protect, Earth Power, Heat Wave
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Primarina (fainted): @ Leftovers

### 912. Loss in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Tailwind
- Rillaboom (fainted): Wood Hammer
- Basculegion: Last Respects, Aqua Jet
- Sneasler: @ White Herb · Fake Out, Dire Claw, Close Combat

### 913. Win in 4 turns (2026-12-21)

Team preview: Goodra-Hisui, Sylveon, Regieleki, Basculegion, Rillaboom, Delphox

- Delphox (fainted): @ Delphoxite · → Delphox-Mega · Protect, Nasty Plot
- Sylveon (fainted): Protect
- Regieleki: Volt Switch
- Goodra-Hisui (fainted)

### 914. Win in 14 turns (2026-12-21)

Team preview: Raichu, Glimmora, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Glimmora (fainted): Power Gem
- Tatsugiri-Droopy
- Dondozo (fainted): Order Up, Protect, Wave Crash, Body Press

### 915. Win in 6 turns (2026-12-21)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit (fainted): @ Chople Berry · Low Kick, Sucker Punch
- Rillaboom (fainted): Grassy Glide
- Heatran (fainted): Heat Wave, Flash Cannon

### 916. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Whimsicott: Tailwind, Encore, Moonblast, Helping Hand
- Regidrago (fainted)
- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw, Close Combat
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball

### 917. Loss in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o: Clangorous Soul, Clanging Scales
- Primarina (fainted)
- Gengar

### 918. Win in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): Fake Out, Protect
- Basculegion (fainted): @ Focus Sash · Aqua Jet
- Incineroar (fainted): Intimidate · Flare Blitz

### 919. Win in 8 turns (2026-12-21)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Kingambit (fainted): Sucker Punch
- Rillaboom (fainted): Grassy Glide, Wood Hammer
- Basculegion (fainted)

### 920. Win in 6 turns (2026-12-21)

Team preview: Garchomp, Kingambit, Armarouge, Indeedee-F, Raichu, Sneasler

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kingambit (fainted): Swords Dance, Sucker Punch
- Armarouge (fainted): Expanding Force, Protect
- Indeedee-F (fainted): Trick Room, Hyper Voice

### 921. Win in 10 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Milotic, Gholdengo, Sinistcha

- Excadrill (fainted): Protect
- Gholdengo (fainted): Protect, Shadow Ball, Nasty Plot, Make It Rain
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind
- Sinistcha (fainted): Matcha Gotcha, Strength Sap, Protect

### 922. Win in 10 turns (2026-12-21)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken (fainted): @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect, Rock Slide
- Farigiraf (fainted): Trick Room, Thunderbolt, Helping Hand
- Kingambit (fainted): @ Chople Berry · Kowtow Cleave, Low Kick
- Rillaboom (fainted): High Horsepower, Wood Hammer

### 923. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil, Shadow Ball
- Basculegion: Wave Crash
- Staraptor: Intimidate · Protect
- Rillaboom

### 924. Loss in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Excadrill: Protect, Rock Slide, High Horsepower
- Tyranitar (fainted): Rock Slide, Protect, Dragon Dance
- Gholdengo: Shadow Ball, Nasty Plot, Make It Rain

### 925. Win in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): Fake Out, Dire Claw, Close Combat
- Rillaboom (fainted): Fake Out
- Basculegion (fainted): Last Respects

### 926. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy, Draco Meteor
- Whimsicott: @ Focus Sash · Moonblast, Tailwind, Encore
- Gardevoir: @ Gardevoirite · → Gardevoir-Mega · Expanding Force, Hyper Voice
- Staraptor: Intimidate

### 927. Win in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Dragon Dance, Protect
- Excadrill (fainted): Rock Slide, High Horsepower
- Milotic (fainted): @ Sitrus Berry · Competitive · Ice Beam
- Staraptor (fainted): Intimidate · Tailwind

### 928. Loss in 6 turns (2026-12-21)

Team preview: Incineroar, Rillaboom, Sneasler, Floette-Eternal, Dondozo, Tatsugiri

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Protect, Moonblast
- Incineroar: Intimidate · Fake Out, Flare Blitz, Darkest Lariat
- Rillaboom: Fake Out

### 929. Win in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Rillaboom (fainted): Fake Out, Grassy Glide, Wood Hammer
- Sneasler (fainted): Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz

### 930. Loss in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill: Rock Slide
- Staraptor: Intimidate · Protect, Tailwind
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off
- Milotic: Scald, Ice Beam

### 931. Loss in 7 turns (2026-12-21)

Team preview: Espeon, Blaziken, Basculegion, Rillaboom, Whimsicott, Raichu

- Espeon (fainted): @ Sitrus Berry · Imprison, Expanding Force, Parting Shot
- Basculegion (fainted): Wave Crash, Aqua Jet
- Blaziken: @ Blazikenite · Speed Boost · → Blaziken-Mega · Flare Blitz, Protect, Close Combat
- Rillaboom: Grassy Glide, High Horsepower

### 932. Loss in 4 turns (2026-12-21)

Team preview: Regieleki, Basculegion, Rillaboom, Sneasler, Froslass, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Basculegion (fainted): Wave Crash
- Sneasler (fainted): Fake Out
- Heatran: Earth Power, Heat Wave

### 933. Loss in 11 turns (2026-12-21)

Team preview: Sneasler, Metagross, Basculegion, Whimsicott, Regidrago, Incineroar

- Metagross: @ Metagrossite · → Metagross-Mega · Protect, Psychic Fangs
- Whimsicott (fainted): Protect, Encore, Tailwind, Moonblast
- Regidrago (fainted): Protect
- Incineroar: Intimidate · Flare Blitz

### 934. Win in 10 turns (2026-12-21)

Team preview: Raichu, Glimmora, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Glimmora (fainted): Mortal Spin, Venoshock
- Dondozo (fainted): Protect, Order Up
- Tatsugiri-Droopy (fainted): @ Focus Sash · Protect

### 935. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Sneasler: @ White Herb · Fake Out, Protect, Close Combat
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball, Sludge Bomb
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Regidrago (fainted)

### 936. Loss in 4 turns (2026-12-21)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit (fainted): Defiant · Low Kick, Sucker Punch
- Rillaboom: Wood Hammer

### 937. Loss in 6 turns (2026-12-21)

Team preview: Garchomp, Kingambit, Armarouge, Indeedee-F, Raichu, Sneasler

- Kingambit (fainted): Defiant · Swords Dance, Kowtow Cleave, Sucker Punch
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Indeedee-F (fainted): @ Sitrus Berry · Follow Me
- Armarouge: Expanding Force

### 938. Loss in 7 turns (2026-12-21)

Team preview: Heatran, Rillaboom, Froslass, Kingambit, Basculegion, Salamence

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil
- Kingambit: Defiant · Iron Head, Low Kick, Kowtow Cleave, Sucker Punch
- Basculegion: Wave Crash
- Rillaboom: Fake Out, Wood Hammer

### 939. Win in 11 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen
- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 940. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice
- Basculegion: Liquidation, Protect, Last Respects, Aqua Jet
- Rillaboom: Wood Hammer, Grassy Glide

### 941. Win in 4 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted)
- Pelipper (fainted): @ Sitrus Berry
- Archaludon (fainted): @ Leftovers · Stamina · Protect

### 942. Win in 4 turns (2026-12-21)

Team preview: Clefable, Azumarill, Indeedee-F, Charizard, Snorlax, Kommo-o

- Clefable: Protect
- Azumarill: @ Sitrus Berry
- Charizard (fainted): @ Charizardite X · → Charizard-Mega-X · Dragon Claw
- Indeedee-F (fainted): @ Psychic Seed

### 943. Loss in 4 turns (2026-12-21)

Team preview: Gengar, Sneasler, Garchomp, Rillaboom, Whimsicott, Regidrago

- Sneasler (fainted): Protect
- Gengar: @ Gengarite · → Gengar-Mega · Shadow Ball, Sludge Bomb, Icy Wind
- Regidrago: Dragon Energy

### 944. Loss in 8 turns (2026-12-21)

Team preview: Rillaboom, Hippowdon, Volcarona, Gengar, Toxapex, Incineroar

- Volcarona (fainted): Struggle Bug, Protect
- Incineroar: Intimidate · Parting Shot, Throat Chop
- Hippowdon (fainted): Sand Tomb, Protect, Yawn
- Gengar: @ Gengarite · → Gengar-Mega · Sludge Bomb

### 945. Win in 7 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect, Tailwind
- Milotic (fainted): Scald, Recover
- Gholdengo (fainted): Thunderbolt

### 946. Win in 5 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Gholdengo (fainted): Nasty Plot, Shadow Ball
- Rillaboom (fainted): High Horsepower
- Primarina (fainted): Moonblast

### 947. Loss in 5 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Regieleki, Sneasler

- Incineroar: Intimidate
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Dazzling Gleam
- Basculegion (fainted): Aqua Jet

### 948. Loss in 11 turns (2026-12-21)

Team preview: Raichu, Glimmora, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Glimmora (fainted): Earth Power, Venoshock
- Dondozo (fainted): Protect, Order Up
- Tatsugiri-Droopy: Draco Meteor, Protect, Dragon Pulse

### 949. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Rillaboom (fainted): Fake Out, Wood Hammer
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Parting Shot
- Basculegion: Last Respects, Aqua Jet

### 950. Win in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Pelipper (fainted)

### 951. Win in 7 turns (2026-12-21)

Team preview: Salamence, Metagross, Rillaboom, Heatran, Incineroar, Sinistcha

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Draco Meteor, Protect, Hyper Voice
- Incineroar (fainted): Intimidate · Parting Shot, Fake Out
- Rillaboom (fainted): Fake Out
- Sinistcha (fainted): Rage Powder

### 952. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Heatran (fainted): Earth Power
- Sneasler (fainted): Fake Out
- Rillaboom: Wood Hammer, Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect, Tailwind

### 953. Loss in 8 turns (2026-12-21)

Team preview: Garchomp, Kingambit, Armarouge, Indeedee-F, Raichu, Sneasler

- Sneasler (fainted): Protect, Dire Claw, Close Combat
- Kingambit (fainted): Defiant · Protect, Sucker Punch
- Indeedee-F: @ Sitrus Berry · Follow Me
- Garchomp: @ Garchompite Z · → Garchomp-Mega-Z · Dragon Pulse

### 954. Win in 5 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect
- Milotic (fainted)
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect

### 955. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice, Tailwind
- Sneasler (fainted): Gunk Shot
- Rillaboom: Fake Out, Grassy Glide
- Heatran (fainted): Protect

### 956. Win in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect
- Rillaboom (fainted): Wood Hammer
- Basculegion (fainted): Protect, Liquidation
- Sneasler (fainted): Protect

### 957. Win in 5 turns (2026-12-21)

Team preview: Basculegion, Dragapult, Incineroar, Rillaboom, Salamence, Sneasler

- Dragapult: U-turn
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler: Protect
- Incineroar (fainted): Intimidate

### 958. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler: @ White Herb · Close Combat, Fake Out
- Heatran: Heat Wave, Flash Cannon, Protect
- Rillaboom: Wood Hammer, Grassy Glide

### 959. Win in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Pelipper (fainted)

### 960. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Rillaboom: Fake Out, Grassy Glide, High Horsepower
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast
- Sneasler

### 961. Win in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Protect
- Grimmsnarl (fainted): Light Screen
- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Pelipper (fainted)

### 962. Win in 5 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Heatran (fainted): Earth Power, Protect
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Liquidation

### 963. Loss in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Kommo-o: Protect, Clangorous Soul, Clanging Scales
- Incineroar: Intimidate · Fake Out
- Rillaboom: Fake Out

### 964. Loss in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Rillaboom (fainted): Fake Out, Grassy Glide
- Basculegion (fainted): Aqua Jet, Liquidation
- Incineroar: Intimidate · Flare Blitz

### 965. Loss in 9 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo: Make It Rain, Shadow Ball, Protect
- Sneasler (fainted): @ White Herb · Close Combat
- Incineroar (fainted): Intimidate · Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice

### 966. Win in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted)
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Snarl, Protect
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head

### 967. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Protect
- Grimmsnarl: Light Screen, Spirit Break, Reflect
- Archaludon: Stamina · Electro Shot, Flash Cannon
- Pelipper: @ Sitrus Berry · Weather Ball, Hurricane

### 968. Win in 9 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom (fainted): High Horsepower, Wood Hammer
- Heatran (fainted): Flash Cannon, Protect, Earth Power

### 969. Win in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice, Draco Meteor
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot
- Rillaboom (fainted): Fake Out

### 970. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Flash Cannon, Electro Shot
- Pelipper: Weather Ball

### 971. Loss in 4 turns (2026-12-21)

Team preview: Garchomp, Kingambit, Armarouge, Indeedee-F, Raichu, Sneasler

- Kingambit (fainted): Kowtow Cleave, Sucker Punch
- Armarouge: Armor Cannon, Protect, Expanding Force
- Indeedee-F (fainted): @ Sitrus Berry · Follow Me
- Garchomp (fainted): @ Garchompite Z · → Garchomp-Mega-Z · Dragon Pulse

### 972. Win in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Grimmsnarl (fainted): Parting Shot, Light Screen
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 973. Win in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Kommo-o (fainted): Clangorous Soul, Clanging Scales
- Rillaboom (fainted): Fake Out, Grassy Glide, Wood Hammer

### 974. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Weather Ball, Protect
- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 975. Win in 8 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): Fake Out
- Regidrago (fainted): Dragon Energy, Dragon Pulse
- Rillaboom (fainted): Fake Out, High Horsepower
- Heatran (fainted): Earth Power, Protect

### 976. Loss in 10 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect
- Rillaboom: Wood Hammer
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Basculegion: Aqua Jet, Last Respects

### 977. Win in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Pelipper (fainted): @ Sitrus Berry · Weather Ball, Wide Guard, Hurricane
- Archaludon (fainted): Stamina · Electro Shot

### 978. Win in 9 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Fake Out
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Primarina (fainted): @ Grassy Seed · Moonblast, Protect, Hyper Voice
- Rillaboom (fainted): Fake Out

### 979. Loss in 4 turns (2026-12-21)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Indeedee-F (fainted): Psychic, Follow Me
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Heatran

### 980. Loss in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom: Grassy Glide
- Sneasler (fainted): @ White Herb · Fake Out, Protect, Close Combat
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice

### 981. Win in 12 turns (2026-12-21)

Team preview: Rillaboom, Hippowdon, Volcarona, Gengar, Toxapex, Incineroar

- Incineroar (fainted): @ Chople Berry · Intimidate · Fake Out, Protect, Parting Shot
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Protect
- Toxapex: @ Sitrus Berry · Baneful Bunker, Infestation, Toxic
- Rillaboom (fainted): Fake Out, Grassy Glide, Protect

### 982. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Gengar (fainted): Sludge Bomb
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect
- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz
- Rillaboom (fainted): Fake Out

### 983. Loss in 4 turns (2026-12-21)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Meowscarada (fainted): Triple Axel
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Indeedee-F
- Heatran: Heat Wave, Earth Power

### 984. Loss in 11 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): Fake Out, High Horsepower
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect, Draining Kiss
- Incineroar: @ Choice Specs · Intimidate · Fake Out
- Basculegion: Protect, Last Respects

### 985. Win in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot, Protect
- Grimmsnarl (fainted): Reflect
- Pelipper (fainted): @ Sitrus Berry · Hurricane
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 986. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo: Shadow Ball, Nasty Plot, Make It Rain
- Arcanine-Hisui (fainted): Flare Blitz, Protect
- Rillaboom: Fake Out

### 987. Loss in 5 turns (2026-12-21)

Team preview: Espeon, Blaziken, Basculegion, Rillaboom, Whimsicott, Raichu

- Espeon (fainted): Expanding Force
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Rillaboom: Fake Out, Grassy Glide
- Basculegion (fainted): Last Respects

### 988. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect, Weather Ball
- Grimmsnarl: Reflect, Light Screen
- Pelipper: Hurricane
- Archaludon: Stamina · Electro Shot

### 989. Win in 4 turns (2026-12-21)

Team preview: Rillaboom, Chandelure, Kingambit, Staraptor, Ninetales-Alola, Garchomp

- Ninetales-Alola (fainted): Blizzard
- Garchomp: @ Garchompite Z · → Garchomp-Mega-Z · Earth Power
- Chandelure (fainted): Heat Wave
- Kingambit (fainted): Defiant

### 990. Win in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted)
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted): @ Sitrus Berry · Wide Guard

### 991. Win in 11 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Kommo-o (fainted): Clangorous Soul, Protect, Aura Sphere
- Rillaboom (fainted): Fake Out, U-turn, Wood Hammer
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Flare Blitz

### 992. Loss in 7 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Focus Blast
- Rillaboom (fainted): High Horsepower, Grassy Glide, Wood Hammer
- Primarina (fainted): Hyper Voice
- Arcanine-Hisui: Flare Blitz, Extreme Speed

### 993. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Archaludon: Stamina · Dragon Pulse, Electro Shot
- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break
- Pelipper (fainted)
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave

### 994. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted): Light Screen, Reflect, Parting Shot
- Archaludon (fainted): Stamina · Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper (fainted)

### 995. Win in 9 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect, Focus Blast
- Kommo-o (fainted): Aura Sphere
- Gengar (fainted): Protect, Sludge Bomb
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz

### 996. Win in 7 turns (2026-12-21)

Team preview: Froslass, Sneasler, Regieleki, Heatran, Rillaboom, Latias

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Protect
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Heatran (fainted)
- Sneasler (fainted): @ Grassy Seed · Protect, Close Combat

### 997. Win in 5 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect
- Milotic (fainted)
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect

### 998. Win in 7 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Protect
- Regidrago (fainted): Dragon Energy
- Rillaboom (fainted): Fake Out, Grassy Glide
- Heatran (fainted): Protect

### 999. Win in 5 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Rillaboom (fainted): Grassy Glide, Wood Hammer
- Basculegion (fainted): @ Focus Sash · Protect
- Sneasler (fainted): @ White Herb · Close Combat

### 1000. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Metagross, Sneasler, Charizard, Venusaur

- Sneasler: Protect, Dire Claw, Rock Tomb, Close Combat
- Whimsicott (fainted): Protect, Tailwind, Moonblast
- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs

### 1001. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl: Light Screen, Reflect, Parting Shot
- Pelipper: @ Sitrus Berry · Weather Ball
- Archaludon: Stamina · Dragon Pulse, Flash Cannon

### 1002. Win in 7 turns (2026-12-21)

Team preview: Meowscarada, Indeedee-F, Runerigus, Heatran, Staraptor, Primarina

- Indeedee-F (fainted): Protect, Psychic
- Heatran (fainted): Heat Wave
- Primarina (fainted): Calm Mind
- Runerigus (fainted): @ Sitrus Berry · Body Press, Protect

### 1003. Win in 6 turns (2026-12-21)

Team preview: Heatran, Sneasler, Rillaboom, Altaria, Raichu, Primarina

- Sneasler (fainted): @ White Herb · Close Combat
- Primarina (fainted): Hyper Voice, Protect
- Altaria (fainted): Cloud Nine
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect

### 1004. Win in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clanging Scales
- Primarina (fainted): @ Grassy Seed
- Rillaboom (fainted): Fake Out, U-turn, Grassy Glide

### 1005. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Basculegion (fainted): Wave Crash
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Heatran (fainted): @ Shuca Berry · Flash Cannon, Protect
- Kingambit: Low Kick, Kowtow Cleave

### 1006. Win in 8 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Heatran (fainted): Flash Cannon, Earth Power
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Liquidation, Protect

### 1007. Loss in 6 turns (2026-12-21)

Team preview: Aerodactyl, Kingambit, Garchomp, Farigiraf, Charizard, Sylveon

- Aerodactyl: @ Aerodactylite · Unnerve · → Aerodactyl-Mega · Tailwind
- Kingambit: @ Focus Sash · Defiant · Iron Head, Low Kick, Sucker Punch
- Farigiraf: @ Sitrus Berry · Psychic, Helping Hand
- Sylveon: Hyper Voice

### 1008. Win in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Sneasler (fainted): @ White Herb · Dire Claw, Close Combat
- Basculegion (fainted): Protect, Aqua Jet
- Rillaboom (fainted): Fake Out, Grassy Glide

### 1009. Loss in 5 turns (2026-12-21)

Team preview: Gengar, Floette-Eternal, Latias, Heatran, Rillaboom, Basculegion

- Latias (fainted): Protect, Mist Ball
- Gengar (fainted): Psychic
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam, Moonblast
- Heatran: Heat Wave, Earth Power

### 1010. Win in 7 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Heatran (fainted): Flash Cannon, Earth Power, Protect
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Liquidation, Protect

### 1011. Win in 4 turns (2026-12-21)

Team preview: Basculegion, Incineroar, Floette-Eternal, Sneasler, Rillaboom, Charizard

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Scorching Sands
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Basculegion (fainted): Flip Turn, Last Respects
- Rillaboom (fainted): Fake Out

### 1012. Win in 18 turns (2026-12-21)

Team preview: Kangaskhan, Heatran, Rillaboom, Salamence, Sneasler, Primarina

- Heatran (fainted): @ Shuca Berry · Earth Power
- Sneasler (fainted): @ White Herb · Dire Claw, Close Combat
- Rillaboom (fainted): U-turn, Grassy Glide
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect, Draco Meteor, Tailwind

### 1013. Win in 5 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect
- Milotic (fainted): Protect
- Rillaboom (fainted): High Horsepower
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 1014. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clangorous Soul, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Primarina (fainted)

### 1015. Loss in 20 turns (2026-12-21)

Team preview: Rillaboom, Hippowdon, Volcarona, Gengar, Toxapex, Incineroar

- Rillaboom: Fake Out, Protect, U-turn, Grassy Glide
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Protect, Shadow Ball
- Hippowdon: Sand Tomb, Yawn, Protect, Slack Off
- Toxapex: @ Sitrus Berry · Toxic, Infestation, Baneful Bunker

### 1016. Win in 7 turns (2026-12-21)

Team preview: Salamence, Raichu, Primarina, Sneasler, Heatran, Rillaboom

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Fake Out
- Heatran (fainted): Earth Power, Protect
- Rillaboom (fainted): Grassy Glide, Wood Hammer
- Primarina: Hyper Voice

### 1017. Win in 7 turns (2026-12-21)

Team preview: Raichu, Glimmora, Talonflame, Dondozo, Tatsugiri-Droopy, Gholdengo

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast
- Glimmora: Earth Power
- Dondozo (fainted): Wave Crash, Protect, Order Up
- Tatsugiri-Droopy: @ Focus Sash

### 1018. Win in 7 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Heatran (fainted): Flash Cannon, Earth Power, Protect
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Liquidation

### 1019. Loss in 7 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Sneasler (fainted): @ Focus Sash · Fake Out, Close Combat
- Kingambit: Sucker Punch

### 1020. Win in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ White Herb · Protect, Dire Claw, Close Combat
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Basculegion (fainted): Protect

### 1021. Loss in 7 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain
- Milotic: Competitive · Ice Beam, Protect, Scald, Recover
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Rillaboom: Wood Hammer, High Horsepower

### 1022. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Flash Cannon, Electro Shot
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1023. Loss in 8 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect, Thunderbolt
- Milotic (fainted): Competitive · Ice Beam, Protect
- Rillaboom (fainted): Fake Out
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor

### 1024. Win in 5 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Heatran (fainted)
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): First Impression, Protect

### 1025. Win in 2 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Garchomp, Hippowdon, Sinistcha, Aerodactyl

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega
- Excadrill: Iron Head
- Sinistcha

### 1026. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Salamence, Heatran

- Regidrago (fainted): Draco Meteor
- Sneasler (fainted): @ White Herb · Gunk Shot
- Heatran (fainted): @ Shuca Berry · Earth Power, Protect
- Regieleki: Ancient Power

### 1027. Win in 5 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect, Thunderbolt
- Milotic (fainted)
- Rillaboom (fainted): High Horsepower, Grassy Glide
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect, Hyper Voice

### 1028. Win in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Pelipper (fainted)

### 1029. Loss in 5 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast, Zap Cannon
- Heatran (fainted): @ Shuca Berry · Earth Power
- Regidrago: Dragon Energy, Earth Power, Protect
- Golisopod: First Impression

### 1030. Loss in 4 turns (2026-12-21)

Team preview: Heatran, Indeedee-F, Hatterene, Torkoal, Drampa, Chesnaught

- Indeedee-F (fainted): @ Psychic Seed · Follow Me
- Hatterene: Trick Room, Dazzling Gleam, Expanding Force
- Torkoal: Eruption
- Heatran

### 1031. Win in 6 turns (2026-12-21)

Team preview: Rillaboom, Hippowdon, Volcarona, Gengar, Toxapex, Incineroar

- Volcarona (fainted)
- Hippowdon: Sand Tomb, Yawn, Protect
- Toxapex: @ Sitrus Berry · Baneful Bunker, Infestation
- Gengar (fainted)

### 1032. Win in 8 turns (2026-12-21)

Team preview: Gengar, Floette-Eternal, Latias, Heatran, Rillaboom, Basculegion

- Heatran (fainted): @ Shuca Berry · Earth Power, Protect
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Latias (fainted): @ Kasib Berry · Mist Ball, Tailwind, Protect
- Rillaboom (fainted)

### 1033. Loss in 3 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Focus Blast
- Heatran: Earth Power, Flash Cannon

### 1034. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom: High Horsepower
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Basculegion: Aqua Jet

### 1035. Loss in 5 turns (2026-12-21)

Team preview: Primarina, Farigiraf, Kingambit, Golurk, Incineroar, Charizard

- Farigiraf: Trick Room, Helping Hand, Psychic Fangs
- Kingambit: Defiant
- Golurk: Poltergeist, Headlong Rush

### 1036. Win in 7 turns (2026-12-21)

Team preview: Charizard, Heatran, Rillaboom, Scrafty, Basculegion, Sneasler

- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw
- Heatran (fainted): @ Shuca Berry · Earth Power, Protect
- Basculegion (fainted): Aqua Jet, Last Respects
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect

### 1037. Loss in 4 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain, Protect
- Milotic: Competitive · Ice Beam, Scald, Protect
- Rillaboom
- Salamence: Intimidate

### 1038. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Protect, Dazzling Gleam
- Sneasler (fainted): Fake Out, Dire Claw
- Garchomp: Stomping Tantrum

### 1039. Loss in 4 turns (2026-12-21)

Team preview: Kingambit, Incineroar, Latios, Primarina, Meganium, Salamence

- Kingambit (fainted): Defiant · Iron Head, Low Kick, Sucker Punch
- Primarina (fainted)
- Latios (fainted)
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 1040. Win in 3 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): Rock Slide, High Horsepower
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Tyranitar (fainted)
- Gholdengo (fainted): Make It Rain

### 1041. Win in 4 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Kommo-o (fainted): Clangorous Soul, Protect
- Rillaboom (fainted): Grassy Glide
- Primarina (fainted): @ Grassy Seed

### 1042. Loss in 6 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast, Zap Cannon
- Heatran: @ Shuca Berry · Flash Cannon, Earth Power
- Golisopod
- Regidrago: Earth Power, Protect

### 1043. Win in 6 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Salamence, Heatran

- Sneasler (fainted): Gunk Shot
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Heatran (fainted): @ Shuca Berry · Heat Wave
- Regidrago (fainted): Dragon Energy

### 1044. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Glimmora, Talonflame, Kommo-o, Kingambit, Rillaboom

- Glimmora (fainted): Earth Power
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Rillaboom: Fake Out, Grassy Glide, High Horsepower

### 1045. Loss in 8 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Heatran: Flash Cannon, Power Gem, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird

### 1046. Loss in 7 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water, Protect
- Pelipper (fainted)
- Archaludon: Stamina · Electro Shot, Snarl
- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life

### 1047. Win in 7 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Basculegion (fainted): Wave Crash
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Protect, Brave Bird
- Heatran (fainted): @ Shuca Berry · Earth Power, Heat Wave, Protect
- Kingambit (fainted): Defiant · Iron Head, Sucker Punch

### 1048. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse, Protect
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1049. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Protect, Dazzling Gleam
- Sneasler (fainted): Fake Out, Dire Claw
- Garchomp: Stomping Tantrum

### 1050. Win in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Gholdengo (fainted): Make It Rain
- Tyranitar (fainted): Protect
- Excadrill (fainted): @ Focus Sash · Rock Slide, High Horsepower

### 1051. Win in 5 turns (2026-12-21)

Team preview: Kangaskhan, Heatran, Rillaboom, Salamence, Sneasler, Primarina

- Heatran (fainted)
- Sneasler (fainted): @ White Herb · Close Combat
- Rillaboom (fainted): Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Protect

### 1052. Loss in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: Intimidate · Fake Out, Flare Blitz
- Sneasler: @ White Herb · Dire Claw, Protect
- Basculegion: Liquidation, Aqua Jet
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast, Calm Mind

### 1053. Loss in 5 turns (2026-12-21)

Team preview: Heatran, Indeedee-F, Hatterene, Torkoal, Drampa, Chesnaught

- Indeedee-F: @ Psychic Seed · Follow Me, Helping Hand, Psychic
- Hatterene (fainted): Trick Room, Dazzling Gleam
- Torkoal (fainted): Earth Power
- Heatran: Flash Cannon

### 1054. Win in 7 turns (2026-12-21)

Team preview: Dondozo, Tatsugiri, Incineroar, Raichu, Metagross, Ninetales-Alola

- Dondozo (fainted): Stomping Tantrum, Order Up
- Ninetales-Alola (fainted): Blizzard
- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega
- Raichu (fainted): @ Focus Sash · Fake Out

### 1055. Loss in 4 turns (2026-12-21)

Team preview: Heatran, Floette-Eternal, Sneasler, Basculegion, Latias, Rillaboom

- Rillaboom: Fake Out
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Heatran: Heat Wave, Earth Power

### 1056. Loss in 6 turns (2026-12-21)

Team preview: Camerupt, Primarina, Pawmot, Incineroar, Farigiraf, Gengar

- Pawmot (fainted): @ Focus Sash · Double Shock
- Primarina: Hyper Voice, Protect
- Farigiraf: Trick Room, Psychic, Ally Switch
- Camerupt: @ Cameruptite · → Camerupt-Mega · Eruption, Heat Wave, Earth Power

### 1057. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl: Reflect, Parting Shot, Light Screen
- Archaludon: Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper: Tailwind

### 1058. Win in 7 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Protect, Dazzling Gleam
- Sneasler (fainted): Fake Out, Dire Claw
- Incineroar (fainted): Intimidate · Fake Out
- Garchomp (fainted): Stomping Tantrum

### 1059. Win in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Protect, Dragon Pulse
- Pelipper (fainted)

### 1060. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Focus Blast, Zap Cannon
- Kommo-o (fainted): Clangorous Soul, Protect, Clanging Scales
- Primarina: @ Grassy Seed · Hyper Voice, Protect
- Rillaboom: Fake Out, Grassy Glide

### 1061. Loss in 5 turns (2026-12-21)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt, Volt Switch, Protect
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Heatran: Heat Wave, Earth Power
- Rillaboom (fainted)

### 1062. Win in 7 turns (2026-12-21)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler (fainted): @ Focus Sash · Rock Slide
- Kingambit (fainted): Defiant · Protect, Iron Head, Sucker Punch
- Farigiraf (fainted): @ Sitrus Berry
- Torkoal (fainted): Eruption, Earth Power

### 1063. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Protect, Dazzling Gleam, Draining Kiss
- Sneasler (fainted): Fake Out, Dire Claw
- Incineroar: Intimidate · Fake Out
- Garchomp (fainted): Stomping Tantrum

### 1064. Loss in 6 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off, Dragon Dance, Protect
- Excadrill: Rock Slide, High Horsepower
- Milotic: @ Sitrus Berry · Competitive · Scald
- Staraptor (fainted): Intimidate

### 1065. Win in 3 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Protect
- Milotic (fainted)
- Rillaboom (fainted)
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega

### 1066. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): Protect
- Kommo-o (fainted): Clanging Scales
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Shadow Ball, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Helping Hand

### 1067. Loss in 9 turns (2026-12-21)

Team preview: Basculegion, Pelipper, Gardevoir, Golisopod, Archaludon, Indeedee-F

- Pelipper: @ Focus Sash · Muddy Water, Hurricane
- Indeedee-F (fainted): Psychic
- Archaludon: Stamina · Aura Sphere, Electro Shot, Protect
- Basculegion

### 1068. Win in 4 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Protect
- Pelipper (fainted)
- Archaludon (fainted)
- Venusaur (fainted)

### 1069. Loss in 6 turns (2026-12-21)

Team preview: Lucario, Incineroar, Rillaboom, Pelipper, Garchomp, Kingambit

- Lucario: @ Lucarionite Z · → Lucario-Mega-Z · Calm Mind, Aura Sphere, Flash Cannon
- Rillaboom (fainted)
- Pelipper (fainted): @ Focus Sash · Tailwind, Hurricane
- Garchomp: Stomping Tantrum

### 1070. Win in 8 turns (2026-12-21)

Team preview: Froslass, Regieleki, Rillaboom, Heatran, Primarina, Basculegion

- Heatran (fainted): @ Shuca Berry · Earth Power, Protect
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Regieleki (fainted): Thunderbolt
- Basculegion (fainted): Aqua Jet

### 1071. Win in 3 turns (2026-12-21)

Team preview: Aerodactyl, Kingambit, Tsareena, Basculegion, Sneasler, Garchomp

- Aerodactyl (fainted): @ Aerodactylite · Unnerve · → Aerodactyl-Mega · Rock Slide, Dual Wingbeat
- Kingambit (fainted): @ Focus Sash · Defiant · Iron Head
- Sneasler (fainted)
- Garchomp (fainted)

### 1072. Win in 9 turns (2026-12-21)

Team preview: Flamigo, Gengar, Primarina, Farigiraf, Regidrago, Incineroar

- Flamigo (fainted): @ Focus Sash · Detect, Tailwind
- Regidrago (fainted): Dragon Energy
- Primarina (fainted): Moonblast
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect

### 1073. Win in 6 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast
- Heatran (fainted): Flash Cannon, Earth Power, Heat Wave
- Golisopod (fainted)
- Regidrago (fainted): Protect

### 1074. Loss in 14 turns (2026-12-21)

Team preview: Kangaskhan, Heatran, Rillaboom, Salamence, Sneasler, Primarina

- Heatran (fainted): @ Shuca Berry · Heat Wave, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw
- Rillaboom (fainted): Fake Out, Wood Hammer
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Protect, Draco Meteor

### 1075. Win in 7 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Kingambit (fainted): Defiant · Iron Head, Sucker Punch
- Raichu (fainted): Fake Out
- Farigiraf (fainted): Trick Room, Helping Hand, Psychic
- Camerupt (fainted): @ Cameruptite · → Camerupt-Mega · Heat Wave, Earth Power

### 1076. Loss in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted)
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Basculegion: Liquidation, Protect, Aqua Jet

### 1077. Loss in 6 turns (2026-12-21)

Team preview: Rillaboom, Sneasler, Regidrago, Whimsicott, Charizard, Metagross

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Scorching Sands
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot
- Regidrago: Protect, Dragon Energy
- Whimsicott (fainted): Tailwind

### 1078. Loss in 4 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon: Flash Cannon

### 1079. Win in 7 turns (2026-12-21)

Team preview: Gengar, Charizard, Kingambit, Regidrago, Rillaboom, Sneasler

- Regidrago (fainted): Dragon Energy
- Sneasler (fainted): Gunk Shot
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Rillaboom (fainted): Grassy Glide

### 1080. Loss in 7 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Protect
- Excadrill (fainted): Iron Head, Protect, High Horsepower
- Primarina: Hyper Voice, Moonblast

### 1081. Win in 9 turns (2026-12-21)

Team preview: Basculegion, Raichu, Gholdengo, Incineroar, Regidrago, Whimsicott

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Protect, Fake Out
- Gholdengo (fainted): Make It Rain
- Basculegion (fainted): Aqua Jet
- Regidrago (fainted): Protect

### 1082. Win in 4 turns (2026-12-21)

Team preview: Dondozo, Tatsugiri, Armarouge, Latios, Indeedee-F, Zangoose

- Indeedee-F
- Latios (fainted): @ Latiosite · → Latios-Mega · Flip Turn, Psych Up
- Armarouge (fainted): @ Weakness Policy · Weak Armor · Expanding Force, Armor Cannon
- Zangoose (fainted)

### 1083. Loss in 11 turns (2026-12-21)

Team preview: Salamence, Sneasler, Basculegion, Floette-Eternal, Rillaboom, Incineroar

- Incineroar: Intimidate · Parting Shot, Fake Out
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast
- Sneasler: @ White Herb · Fake Out, Protect, Close Combat, Dire Claw

### 1084. Win in 7 turns (2026-12-21)

Team preview: Froslass, Incineroar, Whimsicott, Rotom-Wash, Aurorus, Kingambit

- Rotom-Wash (fainted): Thunderbolt, Hydro Pump, Will-O-Wisp
- Aurorus (fainted): @ Chople Berry · Aurora Veil, Protect
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball
- Kingambit (fainted): Sucker Punch

### 1085. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat
- Indeedee-F: Trick Room, Psychic
- Heatran (fainted): Heat Wave
- Regidrago: Earth Power

### 1086. Loss in 6 turns (2026-12-21)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Politoed (fainted): Weather Ball
- Annihilape: @ Sitrus Berry · Defiant · Bulk Up, Drain Punch, Protect, Rage Fist
- Archaludon: Stamina · Flash Cannon
- Golisopod

### 1087. Win in 8 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Basculegion (fainted): Flip Turn, Last Respects
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Heatran (fainted): Heat Wave, Protect
- Kingambit (fainted): Defiant

### 1088. Loss in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted)
- Archaludon: Stamina · Electro Shot
- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch

### 1089. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind
- Kingambit (fainted): Defiant · Kowtow Cleave, Sucker Punch
- Heatran: Heat Wave, Flash Cannon
- Basculegion: Aqua Jet

### 1090. Win in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Sneasler, Incineroar, Rillaboom, Kingambit, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind
- Sneasler (fainted): Dire Claw
- Incineroar (fainted): Intimidate · Fake Out
- Garchomp (fainted): Stomping Tantrum, Protect

### 1091. Win in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): Protect, Focus Blast
- Kommo-o (fainted): Clanging Scales
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Shadow Ball, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out

### 1092. Win in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Shadow Ball
- Excadrill (fainted): Rock Slide, Protect
- Tyranitar (fainted)

### 1093. Win in 6 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): Protect
- Kingambit (fainted): Sucker Punch
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot
- Basculegion (fainted): Last Respects

### 1094. Win in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Excadrill (fainted): High Horsepower, Protect
- Primarina (fainted): Protect
- Dragapult (fainted): Phantom Force

### 1095. Win in 8 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Kingambit (fainted): Iron Head, Sucker Punch
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect
- Farigiraf (fainted)
- Camerupt (fainted): Protect, Heat Wave

### 1096. Win in 7 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Whimsicott (fainted): @ Focus Sash · Tailwind, Charm, Encore, Moonblast
- Heatran (fainted): Flash Cannon, Earth Power
- Regidrago (fainted): Draco Meteor
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Roost

### 1097. Win in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Gholdengo (fainted): Make It Rain
- Tyranitar (fainted): Protect
- Excadrill (fainted): Rock Slide, Protect

### 1098. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat, Protect
- Primarina (fainted): Hyper Voice
- Regidrago: Dragon Energy, Earth Power, Draco Meteor, Protect
- Heatran: Flash Cannon, Earth Power

### 1099. Loss in 5 turns (2026-12-21)

Team preview: Tatsugiri, Dondozo, Heatran, Regieleki, Rillaboom, Primarina

- Dondozo (fainted): Earthquake
- Tatsugiri: @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Muddy Water, Draco Meteor
- Regieleki: Thunderbolt

### 1100. Win in 7 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted): @ Sitrus Berry · Weather Ball
- Grimmsnarl (fainted): Parting Shot, Light Screen
- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch, Protect
- Archaludon (fainted): Stamina · Electro Shot, Flash Cannon

### 1101. Win in 8 turns (2026-12-21)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball, Heat Wave
- Farigiraf (fainted): Trick Room
- Primarina (fainted): Moonblast, Hyper Voice
- Regidrago (fainted): Earth Power

### 1102. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil
- Basculegion (fainted): Flip Turn, Aqua Jet
- Heatran (fainted): Flash Cannon
- Kingambit: Low Kick, Sucker Punch, Iron Head

### 1103. Win in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch
- Basculegion-F (fainted)
- Pelipper (fainted): Tailwind, Weather Ball
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot

### 1104. Win in 5 turns (2026-12-21)

Team preview: Charizard, Dragapult, Sneasler, Basculegion, Kingambit, Rillaboom

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Scorching Sands
- Basculegion (fainted): Flip Turn
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): Fake Out

### 1105. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Tailwind
- Excadrill: High Horsepower, Iron Head, Protect
- Primarina: Hyper Voice, Moonblast
- Dragapult (fainted)

### 1106. Win in 4 turns (2026-12-21)

Team preview: Charizard, Talonflame, Regidrago, Gyarados, Rillaboom, Sneasler

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Scorching Sands
- Talonflame (fainted): Flare Blitz, Brave Bird
- Regidrago (fainted): Dragon Energy
- Sneasler (fainted)

### 1107. Loss in 10 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore
- Heatran (fainted): Heat Wave
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird, Roost
- Regidrago (fainted): Protect, Earth Power, Draco Meteor

### 1108. Win in 5 turns (2026-12-21)

Team preview: Gardevoir, Basculegion, Regidrago, Indeedee-F, Pikachu, Talonflame

- Gardevoir (fainted): @ Gardevoirite · Snow Warning · → Gardevoir-Mega
- Indeedee-F (fainted): Follow Me
- Talonflame (fainted): Brave Bird
- Regidrago (fainted): Protect

### 1109. Loss in 3 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Gholdengo: Make It Rain, Shadow Ball

### 1110. Win in 7 turns (2026-12-21)

Team preview: Incineroar, Rillaboom, Sneasler, Floette-Eternal, Dondozo, Tatsugiri

- Sneasler (fainted): @ Grassy Seed · Dire Claw
- Rillaboom (fainted): Fake Out
- Dondozo (fainted): Wave Crash, Protect
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Dazzling Gleam

### 1111. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil
- Basculegion (fainted): Flip Turn
- Heatran: Protect, Heat Wave
- Kingambit: Iron Head

### 1112. Loss in 7 turns (2026-12-21)

Team preview: Whimsicott, Regidrago, Indeedee-F, Sneasler, Charizard, Metagross

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Scorching Sands, Heat Wave
- Sneasler (fainted): @ Psychic Seed · Close Combat, Dire Claw, Rock Tomb
- Indeedee-F (fainted): Psychic, Follow Me
- Whimsicott: @ Focus Sash · Tailwind, Moonblast

### 1113. Loss in 7 turns (2026-12-21)

Team preview: Heatran, Regidrago, Indeedee-F, Basculegion, Metagross, Registeel

- Regidrago: Dragon Energy
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head, Stomping Tantrum
- Indeedee-F (fainted): @ Psychic Seed · Protect, Psychic
- Basculegion: Protect, Last Respects, Aqua Jet

### 1114. Loss in 4 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Gholdengo: Make It Rain
- Excadrill

### 1115. Win in 8 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Whimsicott (fainted): Tailwind
- Heatran (fainted): Flash Cannon
- Regidrago (fainted): Protect, Draco Meteor, Dragon Energy
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 1116. Win in 6 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Kingambit (fainted): Iron Head, Sucker Punch
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect
- Camerupt (fainted): Earth Power, Protect
- Farigiraf (fainted): Trick Room, Thunderbolt

### 1117. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Excadrill: Iron Head, High Horsepower

### 1118. Win in 4 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Protect, Shadow Ball
- Excadrill (fainted): @ Focus Sash
- Tyranitar (fainted): Protect

### 1119. Loss in 4 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Basculegion: Wave Crash
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Kingambit: Defiant · Sucker Punch

### 1120. Win in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head
- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted)
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot

### 1121. Loss in 7 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy, Earth Power
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Heatran: Heat Wave, Flash Cannon, Earth Power
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird, Protect, Roost

### 1122. Win in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): Dragon Dance, Protect
- Milotic (fainted): Protect, Icy Wind
- Excadrill (fainted): @ Focus Sash
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat

### 1123. Loss in 4 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil, Shadow Ball
- Basculegion: Flip Turn
- Heatran: Protect, Heat Wave, Flash Cannon

### 1124. Loss in 3 turns (2026-12-21)

Team preview: Sneasler, Regidrago, Whimsicott, Garchomp, Farigiraf, Charizard

- Regidrago: Draco Meteor
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Scorching Sands, Weather Ball
- Garchomp

### 1125. Loss in 7 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass: @ Froslassite · → Froslass-Mega · Protect, Shadow Ball, Aurora Veil, Blizzard
- Heatran (fainted): @ Shuca Berry · Earth Power
- Regieleki (fainted): Thunderbolt
- Sneasler: Close Combat

### 1126. Win in 7 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted): Tailwind, Weather Ball, Wide Guard
- Archaludon (fainted): Stamina · Electro Shot
- Swampert (fainted): @ Swampertite · → Swampert-Mega · Ice Punch, High Horsepower, Wave Crash
- Charizard (fainted): Protect

### 1127. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Raichu, Kingambit, Basculegion, Volcarona, Sneasler

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Volcarona (fainted): Fiery Dance
- Basculegion: Flip Turn, Aqua Jet, Wave Crash
- Sneasler (fainted): @ Focus Sash · Close Combat

### 1128. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil, Shadow Ball
- Basculegion: Flip Turn
- Heatran (fainted)
- Kingambit: Sucker Punch, Low Kick

### 1129. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Garchomp, Basculegion, Sneasler

- Basculegion (fainted): Flip Turn, Aqua Jet
- Sneasler (fainted): Fake Out, Poison Jab
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Moonblast, Dazzling Gleam

### 1130. Win in 8 turns (2026-12-21)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Politoed (fainted): Weather Ball
- Annihilape (fainted): @ Sitrus Berry · Defiant · Bulk Up, Rage Fist
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Leech Life
- Archaludon (fainted): Stamina · Flash Cannon, Dragon Pulse

### 1131. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Tailwind
- Excadrill: @ Focus Sash · High Horsepower, Iron Head
- Primarina: Calm Mind, Hyper Voice

### 1132. Win in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Regieleki, Sneasler

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Dazzling Gleam, Moonblast
- Sneasler (fainted): @ White Herb · Fake Out, Gunk Shot, Protect, Close Combat
- Rillaboom (fainted)
- Basculegion (fainted): Protect

### 1133. Win in 6 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega
- Milotic (fainted): @ Sitrus Berry · Scald, Protect
- Excadrill (fainted): High Horsepower
- Staraptor (fainted): Intimidate · Protect

### 1134. Loss in 9 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Primarina (fainted): Hyper Voice
- Heatran: Heat Wave, Earth Power, Flash Cannon, Protect
- Regidrago: Dragon Energy, Protect, Draco Meteor

### 1135. Loss in 5 turns (2026-12-21)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Armarouge: Expanding Force, Protect, Armor Cannon
- Indeedee-F (fainted): Follow Me
- Sneasler (fainted): @ Psychic Seed · Rock Slide
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon

### 1136. Win in 5 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect, Zap Cannon
- Heatran (fainted): Earth Power
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Iron Head

### 1137. Win in 9 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Protect
- Grimmsnarl (fainted): Light Screen, Parting Shot
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Flash Cannon, Snarl

### 1138. Loss in 6 turns (2026-12-21)

Team preview: Blaziken, Latios, Rillaboom, Farigiraf, Primarina, Kingambit

- Blaziken: @ Blazikenite · Speed Boost · → Blaziken-Mega · Detect
- Farigiraf: Trick Room, Psychic
- Primarina: Hyper Voice, Dazzling Gleam, Protect

### 1139. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy, Earth Power, Draco Meteor
- Whimsicott: @ Focus Sash · Tailwind
- Heatran: Flash Cannon, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Brave Bird

### 1140. Loss in 7 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch, Protect
- Basculegion-F (fainted)
- Pelipper (fainted): Tailwind, Hurricane
- Archaludon: @ Sitrus Berry · Stamina · Electro Shot, Dragon Pulse

### 1141. Loss in 11 turns (2026-12-21)

Team preview: Regidrago, Ninetales-Alola, Rillaboom, Gengar, Kingambit, Sneasler

- Regidrago (fainted): Draco Meteor
- Sneasler (fainted): Protect, Gunk Shot, Fake Out
- Kingambit: Sucker Punch, Kowtow Cleave, Swords Dance
- Rillaboom (fainted): Fake Out, High Horsepower

### 1142. Loss in 11 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Wave Crash
- Venusaur: Leaf Storm, Protect, Sleep Powder, Sludge Bomb
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Snarl

### 1143. Win in 4 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): Intimidate · Fake Out
- Basculegion (fainted): Liquidation
- Sneasler (fainted): Dire Claw
- Rillaboom (fainted): Grassy Glide

### 1144. Win in 7 turns (2026-12-21)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Aurora Veil
- Sneasler (fainted): @ White Herb · Dire Claw, Fake Out
- Basculegion (fainted): Liquidation, Protect
- Kingambit (fainted): Defiant · Swords Dance, Kowtow Cleave, Sucker Punch

### 1145. Loss in 8 turns (2026-12-21)

Team preview: Incineroar, Salamence, Registeel, Rillaboom, Basculegion, Floette-Eternal

- Basculegion (fainted): Wave Crash
- Registeel: Body Press, Iron Defense
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect
- Incineroar: Intimidate · Fake Out, Darkest Lariat

### 1146. Loss in 9 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Blizzard
- Basculegion (fainted): Wave Crash
- Kingambit: Defiant · Iron Head, Sucker Punch, Kowtow Cleave, Low Kick
- Heatran (fainted): @ Shuca Berry · Earth Power, Heat Wave

### 1147. Win in 12 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): Protect, Zap Cannon
- Heatran (fainted): Flash Cannon, Earth Power, Protect
- Regidrago (fainted): Earth Power, Protect
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Protect

### 1148. Loss in 6 turns (2026-12-21)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler
- Kingambit: Defiant · Protect, Kowtow Cleave, Sucker Punch
- Farigiraf (fainted): @ Sitrus Berry
- Torkoal: Weather Ball, Earth Power

### 1149. Win in 6 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Rillaboom (fainted): Fake Out, Grassy Glide
- Heatran (fainted): Protect
- Regidrago (fainted): Dragon Energy, Protect

### 1150. Win in 5 turns (2026-12-21)

Team preview: Gengar, Incineroar, Rillaboom, Regidrago, Primarina, Kingambit

- Gengar (fainted): @ Gengarite · → Gengar-Mega
- Regidrago (fainted): Earth Power
- Primarina (fainted): Calm Mind, Protect
- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz

### 1151. Win in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): Protect, Fake Out
- Kommo-o (fainted): Clangorous Soul
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Sludge Bomb, Protect, Shadow Ball
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out

### 1152. Loss in 6 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Basculegion: Flip Turn
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Heatran (fainted): Earth Power, Heat Wave, Protect
- Kingambit (fainted): Defiant · Iron Head

### 1153. Win in 6 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Basculegion (fainted): Aqua Jet
- Heatran (fainted): Heat Wave
- Kingambit (fainted): Defiant · Kowtow Cleave

### 1154. Win in 4 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Swampert (fainted): Protect, High Horsepower, Wave Crash
- Pelipper (fainted)
- Archaludon (fainted): Stamina

### 1155. Loss in 8 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Dire Claw, Close Combat
- Kingambit (fainted): Defiant · Swords Dance, Kowtow Cleave, Sucker Punch
- Basculegion: Protect, Aqua Jet
- Archaludon: @ Sitrus Berry · Stamina · Aura Sphere, Dragon Pulse

### 1156. Win in 8 turns (2026-12-21)

Team preview: Incineroar, Salamence, Registeel, Rillaboom, Basculegion, Floette-Eternal

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast
- Registeel (fainted)
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Darkest Lariat, Flare Blitz, Fake Out, Protect
- Basculegion (fainted): Last Respects

### 1157. Win in 6 turns (2026-12-21)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psyshock, Protect
- Primarina (fainted): Moonblast
- Regidrago (fainted): Earth Power

### 1158. Win in 10 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy, Protect
- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore
- Heatran (fainted): Flash Cannon, Power Gem, Heat Wave
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost, Brave Bird

### 1159. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): Protect
- Kommo-o (fainted): Clangorous Soul, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Shadow Ball

### 1160. Loss in 5 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Heatran (fainted): Heat Wave, Earth Power
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Regidrago: Dragon Energy

### 1161. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life
- Basculegion-F (fainted)
- Pelipper (fainted): Hurricane, Weather Ball
- Archaludon: @ Sitrus Berry · Stamina · Electro Shot, Dragon Pulse

### 1162. Loss in 6 turns (2026-12-21)

Team preview: Sneasler, Regidrago, Whimsicott, Garchomp, Farigiraf, Charizard

- Regidrago (fainted): Draco Meteor
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Scorching Sands
- Sneasler (fainted): Close Combat, Dire Claw
- Garchomp: Stomping Tantrum, Poison Jab

### 1163. Loss in 7 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Excadrill (fainted): @ Focus Sash · Iron Head, High Horsepower, Protect
- Dragapult: Dragon Darts
- Primarina: Hyper Voice

### 1164. Loss in 7 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Close Combat, Dire Claw
- Kingambit: Defiant · Protect, Swords Dance, Sucker Punch
- Archaludon (fainted): @ Sitrus Berry · Stamina · Dragon Pulse
- Basculegion: Aqua Jet

### 1165. Win in 4 turns (2026-12-21)

Team preview: Primarina, Sneasler, Armarouge, Salamence, Regidrago, Indeedee-F

- Primarina (fainted): Hyper Voice
- Indeedee-F (fainted): Psyshock
- Sneasler (fainted): @ Psychic Seed · Dire Claw, Close Combat
- Armarouge (fainted)

### 1166. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert: @ Swampertite · → Swampert-Mega · High Horsepower
- Venusaur: Protect
- Pelipper
- Archaludon: Stamina · Flash Cannon, Snarl

### 1167. Win in 5 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Regidrago (fainted): Dragon Energy
- Incineroar (fainted): Intimidate
- Raichu (fainted): Lightning Rod
- Gholdengo (fainted): Make It Rain, Protect

### 1168. Win in 8 turns (2026-12-21)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler (fainted): Fake Out, Poison Jab, Rock Slide
- Kingambit (fainted): Sucker Punch, Protect
- Farigiraf (fainted): @ Sitrus Berry
- Torkoal (fainted): Earth Power, Weather Ball

### 1169. Loss in 9 turns (2026-12-21)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Sneasler (fainted): Protect, Fake Out, Poison Jab
- Kingambit (fainted): Kowtow Cleave, Protect, Sucker Punch
- Rillaboom (fainted): High Horsepower

### 1170. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Basculegion (fainted): Wave Crash, Aqua Jet
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Throat Chop
- Rillaboom: High Horsepower

### 1171. Win in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): @ Focus Sash · High Horsepower, Iron Head
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Milotic (fainted): @ Sitrus Berry · Scald
- Tyranitar (fainted): Knock Off, Protect

### 1172. Win in 8 turns (2026-12-21)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo (fainted): Protect, Make It Rain
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect
- Rillaboom (fainted): Fake Out, Grassy Glide
- Primarina (fainted): Hyper Voice, Calm Mind, Protect

### 1173. Win in 7 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Protect
- Grimmsnarl (fainted): Reflect, Parting Shot
- Archaludon (fainted): Stamina · Electro Shot, Dragon Pulse
- Pelipper (fainted)

### 1174. Win in 6 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Iron Head
- Regidrago (fainted): Draco Meteor, Protect
- Whimsicott (fainted): Encore
- Sneasler (fainted): Rock Tomb, Dire Claw

### 1175. Win in 6 turns (2026-12-21)

Team preview: Salamence, Heatran, Rillaboom, Sneasler, Basculegion, Floette-Eternal

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind
- Sneasler (fainted): Gunk Shot
- Basculegion (fainted): Last Respects, Aqua Jet
- Heatran (fainted): @ Shuca Berry · Earth Power, Heat Wave

### 1176. Loss in 5 turns (2026-12-21)

Team preview: Swampert, Pelipper, Archaludon, Sinistcha, Staraptor, Gholdengo

- Archaludon (fainted): Stamina · Draco Meteor, Flash Cannon
- Sinistcha (fainted): Matcha Gotcha, Rage Powder
- Gholdengo: Protect, Shadow Ball
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat

### 1177. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Excadrill: Iron Head, High Horsepower
- Dragapult: Phantom Force

### 1178. Win in 5 turns (2026-12-21)

Team preview: Basculegion, Floette-Eternal, Kingambit, Rillaboom, Salamence, Sneasler

- Kingambit (fainted): Defiant · Swords Dance, Sucker Punch
- Sneasler (fainted): @ White Herb · Protect, Close Combat, Dire Claw
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Basculegion (fainted): Last Respects

### 1179. Win in 12 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Sucker Punch, Leech Life, Iron Head
- Basculegion-F (fainted): Muddy Water
- Pelipper (fainted): Tailwind, Hurricane, Weather Ball
- Archaludon (fainted): @ Sitrus Berry · Stamina

### 1180. Loss in 6 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast
- Gholdengo: Make It Rain, Shadow Ball, Protect, Nasty Plot
- Whimsicott (fainted)
- Incineroar: Intimidate · Fake Out

### 1181. Win in 7 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Sucker Punch
- Basculegion-F (fainted): Muddy Water, Protect
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot
- Pelipper (fainted): Wide Guard

### 1182. Win in 8 turns (2026-12-21)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect
- Primarina (fainted)
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Helping Hand
- Rillaboom (fainted): Grassy Glide, Wood Hammer

### 1183. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Pelipper (fainted)
- Grimmsnarl: Light Screen, Parting Shot, Spirit Break
- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch
- Archaludon: Stamina · Flash Cannon, Snarl, Dragon Pulse

### 1184. Win in 4 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Close Combat, Rock Slide
- Kingambit (fainted): Defiant · Sucker Punch
- Archaludon (fainted)
- Basculegion (fainted)

### 1185. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs, Stomping Tantrum, Iron Head
- Sneasler: @ Psychic Seed · Close Combat, Dire Claw, Rock Tomb
- Indeedee-F (fainted): Follow Me
- Regidrago: Protect

### 1186. Win in 8 turns (2026-12-21)

Team preview: Regidrago, Ninetales-Alola, Rillaboom, Gengar, Kingambit, Sneasler

- Regidrago (fainted): Dragon Energy
- Sneasler (fainted)
- Kingambit (fainted): Swords Dance, Protect, Kowtow Cleave, Sucker Punch
- Ninetales-Alola (fainted): @ Focus Sash · Encore, Aurora Veil

### 1187. Loss in 4 turns (2026-12-21)

Team preview: Heatran, Regidrago, Indeedee-F, Basculegion, Metagross, Registeel

- Regidrago: Draco Meteor, Earth Power
- Metagross: @ Metagrossite · → Metagross-Mega · Iron Head, Stomping Tantrum
- Indeedee-F (fainted): @ Psychic Seed · Follow Me

### 1188. Win in 9 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): Intimidate · Protect
- Gholdengo (fainted): Make It Rain, Protect
- Excadrill (fainted): High Horsepower, Iron Head, Rock Slide, Protect
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Protect

### 1189. Loss in 6 turns (2026-12-21)

Team preview: Swampert, Pelipper, Archaludon, Sinistcha, Staraptor, Gholdengo

- Archaludon (fainted): Stamina · Draco Meteor
- Sinistcha (fainted): Protect, Matcha Gotcha, Rage Powder
- Gholdengo: Protect, Make It Rain, Shadow Ball
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind, Protect

### 1190. Loss in 9 turns (2026-12-21)

Team preview: Basculegion, Charizard, Farigiraf, Regidrago, Rillaboom, Whimsicott

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Weather Ball, Scorching Sands, Protect, Heat Wave
- Whimsicott: Protect, Tailwind, Moonblast, Encore
- Basculegion (fainted): Wave Crash

### 1191. Win in 8 turns (2026-12-21)

Team preview: Charizard, Kingambit, Whimsicott, Sneasler, Rillaboom, Latias

- Kingambit (fainted): Defiant · Iron Head, Sucker Punch
- Sneasler (fainted): Fake Out
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Scorching Sands
- Whimsicott (fainted): Tailwind, Protect, Encore

### 1192. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird
- Excadrill (fainted): High Horsepower, Protect, Iron Head

### 1193. Loss in 5 turns (2026-12-21)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran: Earth Power, Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Regidrago (fainted): Dragon Energy, Draco Meteor
- Basculegion: Liquidation

### 1194. Win in 5 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Swampert (fainted): Protect, High Horsepower
- Archaludon (fainted): Stamina · Flash Cannon
- Pelipper (fainted): Hurricane

### 1195. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod: @ Golisopite · → Golisopod-Mega · Iron Head, Sucker Punch, Protect
- Basculegion-F (fainted)
- Pelipper: Hurricane, Weather Ball

### 1196. Win in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect
- Kommo-o (fainted): Clangorous Soul
- Rillaboom (fainted): Fake Out, Grassy Glide
- Primarina (fainted): @ Grassy Seed

### 1197. Win in 8 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Venusaur (fainted): Leaf Storm, Sludge Bomb, Protect
- Archaludon (fainted): Stamina · Flash Cannon
- Swampert (fainted)

### 1198. Loss in 8 turns (2026-12-21)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Perish Song, Shadow Ball, Protect
- Raichu: Protect, Zap Cannon
- Incineroar: @ Sitrus Berry · Intimidate · Parting Shot, Flare Blitz
- Primarina: Protect, Hyper Voice

### 1199. Win in 4 turns (2026-12-21)

Team preview: Basculegion, Pelipper, Gardevoir, Golisopod, Archaludon, Indeedee-F

- Pelipper (fainted): @ Focus Sash
- Indeedee-F (fainted): @ Lum Berry · Psychic
- Basculegion (fainted): Wave Crash
- Archaludon (fainted): Electro Shot

### 1200. Win in 9 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off
- Excadrill (fainted)
- Milotic (fainted): @ Sitrus Berry · Scald, Protect
- Sinistcha (fainted): Matcha Gotcha, Protect, Strength Sap

### 1201. Loss in 5 turns (2026-12-21)

Team preview: Basculegion, Sneasler, Salamence, Kingambit, Primarina, Archaludon

- Sneasler: @ White Herb · Protect, Fake Out, Close Combat
- Kingambit (fainted): Defiant · Iron Head, Protect, Sucker Punch
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Basculegion

### 1202. Loss in 8 turns (2026-12-21)

Team preview: Golisopod, Raichu, Archaludon, Pelipper, Basculegion, Sneasler

- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Sucker Punch
- Basculegion: Wave Crash
- Pelipper (fainted): @ Focus Sash
- Archaludon (fainted): Stamina · Electro Shot, Protect, Dragon Pulse

### 1203. Loss in 6 turns (2026-12-21)

Team preview: Primarina, Sneasler, Armarouge, Salamence, Regidrago, Indeedee-F

- Primarina: Hyper Voice, Aqua Jet
- Sneasler: @ Psychic Seed · Protect, Dire Claw, Close Combat
- Indeedee-F (fainted): Follow Me
- Regidrago: Draco Meteor

### 1204. Loss in 7 turns (2026-12-21)

Team preview: Latias, Basculegion, Lycanroc-Dusk, Kingambit, Sneasler, Meganium

- Latias: @ Latiasite · → Latias-Mega · Tailwind
- Basculegion: Flip Turn, Wave Crash, Aqua Jet
- Sneasler (fainted): @ White Herb · Close Combat, Dire Claw, Protect
- Kingambit: Defiant · Kowtow Cleave

### 1205. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Excadrill: Iron Head, High Horsepower, Protect
- Primarina

### 1206. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clangorous Soul
- Rillaboom (fainted): Fake Out, Grassy Glide
- Primarina (fainted): @ Grassy Seed · Hyper Voice, Calm Mind

### 1207. Loss in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted)
- Milotic (fainted): @ Sitrus Berry · Scald, Icy Wind, Protect
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Brave Bird
- Tyranitar: Rock Slide

### 1208. Loss in 6 turns (2026-12-21)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Basculegion: Flip Turn, Aqua Jet
- Whimsicott: Protect, Tailwind, Moonblast
- Heatran (fainted): @ Heatranite · → Heatran-Mega · Heat Wave
- Rillaboom

### 1209. Win in 7 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower
- Grimmsnarl (fainted): Light Screen, Parting Shot, Spirit Break, Reflect
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Electro Shot, Snarl

### 1210. Loss in 3 turns (2026-12-21)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran: Flash Cannon, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Regidrago: Dragon Energy

### 1211. Loss in 8 turns (2026-12-21)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Tailwind, Protect, Moonblast
- Glimmora (fainted): @ Focus Sash · Sludge Bomb
- Metagross: @ Metagrossite · → Metagross-Mega · Psychic Fangs, Protect, Bullet Punch
- Kingambit: Defiant · Low Kick, Protect, Sucker Punch

### 1212. Win in 10 turns (2026-12-21)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psyshock, Protect
- Primarina (fainted): Hyper Voice
- Incineroar (fainted): Intimidate · Darkest Lariat

### 1213. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): Lightning Rod · Protect
- Kommo-o (fainted): Aura Sphere, Protect
- Gengar (fainted): @ Gengarite · → Gengar-Mega · Protect, Shadow Ball
- Incineroar (fainted): Intimidate · Flare Blitz, Helping Hand

### 1214. Loss in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat, Brave Bird
- Gholdengo: Make It Rain
- Excadrill: Iron Head, Protect
- Tyranitar

### 1215. Loss in 4 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod
- Basculegion-F: Muddy Water, Shadow Ball
- Pelipper
- Archaludon: Stamina

### 1216. Win in 10 turns (2026-12-21)

Team preview: Regieleki, Basculegion, Dragapult, Sneasler, Froslass, Heatran

- Sneasler (fainted): Close Combat, Protect
- Heatran (fainted): Earth Power, Protect
- Basculegion (fainted): Wave Crash
- Regieleki (fainted): @ Focus Sash · Electroweb, Protect, Thunderbolt, Volt Switch

### 1217. Loss in 8 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat, Protect
- Excadrill: Iron Head
- Dragapult: Phantom Force
- Primarina: Protect, Hyper Voice

### 1218. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Shadow Ball
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast, Zap Cannon
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Heatran: Earth Power

### 1219. Loss in 8 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler: @ White Herb · Protect, Dire Claw, Close Combat, Rock Slide
- Kingambit (fainted): Defiant · Swords Dance, Protect, Sucker Punch
- Basculegion (fainted): Wave Crash, Aqua Jet
- Archaludon

### 1220. Win in 4 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clangorous Soul
- Incineroar (fainted): Intimidate · Flare Blitz
- Primarina (fainted)

### 1221. Win in 8 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Gholdengo (fainted): Make It Rain, Nasty Plot, Protect
- Excadrill (fainted): High Horsepower, Protect
- Tyranitar (fainted): Protect

### 1222. Win in 8 turns (2026-12-21)

Team preview: Golisopod, Raichu, Archaludon, Pelipper, Basculegion, Sneasler

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head, Leech Life, Protect
- Basculegion (fainted): Flip Turn
- Pelipper (fainted): @ Focus Sash
- Archaludon (fainted): Stamina · Protect, Electro Shot

### 1223. Win in 3 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Gholdengo (fainted): Shadow Ball
- Excadrill (fainted): High Horsepower
- Tyranitar (fainted)

### 1224. Loss in 4 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross: @ Metagrossite · → Metagross-Mega · Stomping Tantrum
- Sneasler (fainted): @ Psychic Seed · Close Combat, Dire Claw
- Indeedee-F (fainted): Helping Hand, Follow Me
- Regidrago: Dragon Energy

### 1225. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Farigiraf, Incineroar, Primarina, Regidrago, Sneasler

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Weather Ball, Heat Wave
- Farigiraf: Trick Room, Psyshock
- Incineroar (fainted): Intimidate · Darkest Lariat, Flare Blitz
- Primarina: Hyper Voice

### 1226. Win in 4 turns (2026-12-21)

Team preview: Dragapult, Kingambit, Camerupt, Rillaboom, Farigiraf, Raichu

- Kingambit (fainted): Iron Head, Sucker Punch
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast
- Camerupt (fainted): Protect
- Farigiraf (fainted): Psychic

### 1227. Loss in 5 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago: Dragon Energy
- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast, Encore
- Heatran: Heat Wave, Earth Power, Power Gem

### 1228. Win in 4 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide
- Excadrill (fainted): Protect, High Horsepower
- Milotic (fainted): @ Sitrus Berry · Scald
- Sinistcha (fainted)

### 1229. Win in 6 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Close Combat
- Kingambit (fainted): Swords Dance, Protect, Sucker Punch
- Basculegion (fainted): Aqua Jet
- Archaludon (fainted): @ Sitrus Berry · Stamina · Dragon Pulse

### 1230. Loss in 4 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Primarina: Hyper Voice
- Heatran: Heat Wave

### 1231. Win in 9 turns (2026-12-21)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Aurora Veil
- Sneasler (fainted): Dire Claw
- Basculegion (fainted): Liquidation, Aqua Jet
- Kingambit (fainted): Defiant · Protect, Swords Dance, Sucker Punch, Kowtow Cleave

### 1232. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Make It Rain, Shadow Ball
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Rillaboom: Fake Out, Grassy Glide

### 1233. Win in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Close Combat
- Excadrill (fainted): Iron Head
- Dragapult (fainted): Phantom Force
- Primarina (fainted): Protect

### 1234. Win in 7 turns (2026-12-21)

Team preview: Farigiraf, Staraptor, Sneasler, Kingambit, Torkoal, Delphox

- Sneasler (fainted): @ Focus Sash · Rock Slide
- Kingambit (fainted): Defiant · Protect, Iron Head, Sucker Punch
- Farigiraf (fainted): @ Sitrus Berry
- Torkoal (fainted): Eruption, Earth Power

### 1235. Win in 14 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Regidrago (fainted): Dragon Energy, Protect, Earth Power
- Whimsicott (fainted): @ Focus Sash · Tailwind, Encore
- Heatran (fainted): Heat Wave, Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Roost

### 1236. Win in 6 turns (2026-12-21)

Team preview: Incineroar, Basculegion, Sneasler, Garchomp, Regidrago, Froslass

- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Aurora Veil
- Sneasler (fainted)
- Garchomp (fainted): Stomping Tantrum, Poison Jab

### 1237. Loss in 4 turns (2026-12-21)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Sneasler: Fake Out, Poison Jab, Close Combat
- Kingambit (fainted): @ Chople Berry · Defiant · Kowtow Cleave, Sucker Punch
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 1238. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind
- Primarina (fainted): Hyper Voice, Moonblast
- Regidrago (fainted): Dragon Energy, Earth Power, Draco Meteor
- Heatran: Flash Cannon

### 1239. Win in 7 turns (2026-12-21)

Team preview: Swampert, Pelipper, Archaludon, Sinistcha, Staraptor, Gholdengo

- Archaludon (fainted): Stamina · Flash Cannon, Draco Meteor
- Sinistcha (fainted): Trick Room, Matcha Gotcha, Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat
- Gholdengo (fainted)

### 1240. Loss in 6 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Protect, Iron Head
- Basculegion-F: Protect, Muddy Water
- Pelipper (fainted)
- Archaludon: Stamina · Aura Sphere, Electro Shot, Dragon Pulse

### 1241. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Primarina (fainted): Hyper Voice
- Heatran: Heat Wave, Flash Cannon
- Regidrago: Dragon Energy, Protect

### 1242. Loss in 11 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Raichu (fainted): Lightning Rod · Protect
- Gholdengo: Nasty Plot, Make It Rain
- Whimsicott (fainted): Light Screen, Tailwind, Moonblast
- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz

### 1243. Loss in 3 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Indeedee-F, Gardevoir, Heatran

- Whimsicott: Tailwind, Moonblast
- Heatran (fainted): Heat Wave
- Regidrago: Dragon Energy
- Staraptor: Intimidate

### 1244. Win in 5 turns (2026-12-21)

Team preview: Salamence, Rillaboom, Kingambit, Basculegion, Heatran, Sneasler

- Heatran (fainted): Heat Wave
- Sneasler (fainted): Fake Out
- Basculegion (fainted): @ Sitrus Berry · Aqua Jet, Wave Crash
- Rillaboom (fainted): High Horsepower

### 1245. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat
- Excadrill: Iron Head, High Horsepower

### 1246. Win in 7 turns (2026-12-21)

Team preview: Staraptor, Heatran, Rillaboom, Primarina, Regidrago, Farigiraf

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega
- Primarina (fainted): Hyper Voice
- Heatran (fainted): Protect
- Regidrago (fainted): Protect

### 1247. Loss in 8 turns (2026-12-21)

Team preview: Gengar, Kommo-o, Incineroar, Primarina, Rillaboom, Raichu

- Gengar (fainted): @ Gengarite · → Gengar-Mega · Sludge Bomb, Shadow Ball, Protect, Perish Song
- Raichu
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Parting Shot, Helping Hand, Flare Blitz
- Primarina (fainted)

### 1248. Loss in 7 turns (2026-12-21)

Team preview: Basculegion, Pelipper, Gardevoir, Golisopod, Archaludon, Indeedee-F

- Pelipper
- Indeedee-F (fainted): Psychic, Follow Me, Helping Hand
- Basculegion (fainted): Wave Crash
- Archaludon: Aura Sphere, Electro Shot

### 1249. Loss in 6 turns (2026-12-21)

Team preview: Basculegion, Sneasler, Salamence, Kingambit, Primarina, Archaludon

- Sneasler: @ White Herb · Fake Out, Protect
- Kingambit (fainted): Defiant · Iron Head
- Archaludon: Stamina · Draco Meteor, Snarl, Aura Sphere
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice

### 1250. Loss in 12 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Froslass: @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Blizzard
- Basculegion: Aqua Jet
- Heatran (fainted): @ Shuca Berry · Heat Wave, Earth Power
- Kingambit (fainted): Sucker Punch

### 1251. Loss in 11 turns (2026-12-21)

Team preview: Arcanine-Hisui, Milotic, Raichu, Staraptor, Gholdengo, Kingambit

- Milotic (fainted): @ Sitrus Berry · Hypnosis, Muddy Water, Ice Beam
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat, Tailwind
- Raichu (fainted): Focus Blast, Zap Cannon
- Arcanine-Hisui: Extreme Speed, Head Smash

### 1252. Win in 10 turns (2026-12-21)

Team preview: Latias, Basculegion, Lycanroc-Dusk, Kingambit, Sneasler, Meganium

- Latias (fainted): @ Latiasite · → Latias-Mega · Tailwind, Mist Ball, Protect, Draco Meteor
- Basculegion (fainted): Flip Turn
- Kingambit (fainted): Defiant · Sucker Punch, Kowtow Cleave
- Sneasler (fainted): Close Combat

### 1253. Win in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod (fainted): @ Golisopite · → Golisopod-Mega
- Basculegion-F (fainted): Muddy Water, Protect
- Pelipper (fainted)
- Archaludon (fainted): @ Sitrus Berry · Stamina · Electro Shot

### 1254. Win in 12 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Sneasler, Garchomp

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Calm Mind, Draining Kiss, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out
- Garchomp (fainted): Earth Power

### 1255. Loss in 6 turns (2026-12-21)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Politoed (fainted): Weather Ball
- Annihilape: @ Sitrus Berry · Defiant · Bulk Up, Drain Punch, Rage Fist
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Iron Head
- Archaludon

### 1256. Loss in 7 turns (2026-12-21)

Team preview: Regieleki, Basculegion, Rillaboom, Sneasler, Froslass, Heatran

- Sneasler: @ White Herb · Protect, Fake Out, Close Combat
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Basculegion: Aqua Jet
- Heatran (fainted): Protect

### 1257. Loss in 3 turns (2026-12-21)

Team preview: Heatran, Ninetales-Alola, Basculegion, Staraptor, Farigiraf, Regidrago

- Heatran (fainted): Flash Cannon
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Brave Bird
- Basculegion: Aqua Jet

### 1258. Win in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Garchomp, Basculegion, Sneasler

- Basculegion (fainted): Flip Turn
- Sneasler (fainted): @ White Herb · Fake Out, Poison Jab
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Fake Out, Throat Chop
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect

### 1259. Win in 6 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Protect
- Staraptor (fainted): Intimidate
- Gholdengo (fainted): Nasty Plot
- Excadrill (fainted): @ Focus Sash · Rock Slide, Protect

### 1260. Loss in 7 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Close Combat, Dire Claw
- Kingambit (fainted): Defiant · Swords Dance, Protect, Sucker Punch
- Basculegion (fainted): Wave Crash
- Archaludon: @ Sitrus Berry · Stamina · Dragon Pulse

### 1261. Loss in 4 turns (2026-12-21)

Team preview: Basculegion, Sneasler, Salamence, Kingambit, Primarina, Archaludon

- Sneasler: @ White Herb · Fake Out, Close Combat
- Kingambit (fainted): Defiant · Iron Head, Protect, Sucker Punch
- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 1262. Win in 8 turns (2026-12-21)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Armarouge (fainted): Expanding Force, Wide Guard, Armor Cannon
- Indeedee-F (fainted): Follow Me
- Sneasler (fainted): @ Psychic Seed · Rock Slide, Protect, Close Combat
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon

### 1263. Loss in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out
- Kommo-o (fainted): Protect, Clangorous Soul, Clanging Scales
- Incineroar: Intimidate · Fake Out, Helping Hand, Parting Shot, Flare Blitz
- Primarina (fainted): Hyper Voice

### 1264. Loss in 4 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Tailwind, Close Combat
- Excadrill: High Horsepower, Iron Head

### 1265. Win in 6 turns (2026-12-21)

Team preview: Archaludon, Grimmsnarl, Charizard, Basculegion, Farigiraf, Venusaur

- Grimmsnarl (fainted): Light Screen, Reflect
- Archaludon (fainted): Stamina · Flash Cannon, Snarl
- Farigiraf (fainted): @ Sitrus Berry · Psychic, Trick Room, Helping Hand
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Weather Ball

### 1266. Win in 8 turns (2026-12-21)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Politoed (fainted): Weather Ball
- Annihilape (fainted): @ Sitrus Berry · Defiant · Bulk Up
- Golisopod (fainted): @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head, Sucker Punch
- Archaludon (fainted): Stamina

### 1267. Win in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect
- Kommo-o (fainted): Clangorous Soul, Protect
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot
- Rillaboom (fainted): Fake Out

### 1268. Loss in 5 turns (2026-12-21)

Team preview: Heatran, Salamence, Rillaboom, Sneasler, Ninetales-Alola, Basculegion

- Ninetales-Alola: Aurora Veil, Blizzard
- Heatran: Earth Power, Magma Storm, Heat Wave
- Sneasler: @ White Herb · Close Combat

### 1269. Loss in 4 turns (2026-12-21)

Team preview: Latias, Basculegion, Lycanroc-Dusk, Kingambit, Sneasler, Meganium

- Latias (fainted): @ Latiasite · → Latias-Mega · Mist Ball
- Kingambit: Defiant · Iron Head, Sucker Punch, Kowtow Cleave
- Basculegion: Flip Turn

### 1270. Loss in 4 turns (2026-12-21)

Team preview: Armarouge, Staraptor, Indeedee-F, Kingambit, Raichu, Sneasler

- Armarouge: Expanding Force, Protect
- Indeedee-F (fainted): Follow Me
- Sneasler: @ Psychic Seed · Rock Slide, Dire Claw

### 1271. Loss in 8 turns (2026-12-21)

Team preview: Whimsicott, Regidrago, Heatran, Farigiraf, Rillaboom, Basculegion

- Basculegion: Wave Crash, Aqua Jet
- Whimsicott (fainted): @ Focus Sash · Tailwind, Protect, Moonblast, Encore
- Rillaboom (fainted): Fake Out, Grassy Glide
- Heatran: @ Heatranite · → Heatran-Mega · Heat Wave, Protect

### 1272. Loss in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Rock Slide, Knock Off
- Excadrill: Rock Slide, Iron Head, Protect
- Gholdengo: Nasty Plot, Make It Rain
- Staraptor: Intimidate

### 1273. Win in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Rillaboom, Basculegion, Volcarona, Raichu

- Basculegion (fainted): Flip Turn
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Rillaboom (fainted): Fake Out, High Horsepower, Wood Hammer
- Incineroar (fainted): Intimidate · Flare Blitz, Fake Out

### 1274. Win in 6 turns (2026-12-21)

Team preview: Gengar, Incineroar, Rillaboom, Dondozo, Tatsugiri, Pawmot

- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Muddy Water
- Pawmot (fainted): @ Focus Sash · Fake Out
- Dondozo (fainted): Earthquake, Wave Crash
- Incineroar (fainted): Intimidate · Fake Out, Protect

### 1275. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Sinistcha, Dragapult, Primarina

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird, Close Combat, Protect
- Excadrill: Iron Head, High Horsepower
- Primarina

### 1276. Win in 4 turns (2026-12-21)

Team preview: Froslass, Heatran, Rillaboom, Basculegion, Staraptor, Kingambit

- Heatran (fainted): Heat Wave, Earth Power
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind
- Basculegion (fainted): Wave Crash
- Kingambit (fainted)

### 1277. Win in 11 turns (2026-12-21)

Team preview: Basculegion, Kingambit, Froslass, Sneasler, Incineroar, Delphox

- Kingambit (fainted): Defiant · Kowtow Cleave, Protect, Swords Dance, Sucker Punch
- Sneasler (fainted): Dire Claw, Fake Out
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Parting Shot, Flare Blitz, Fake Out
- Basculegion (fainted): @ Focus Sash · Liquidation, Protect, Aqua Jet

### 1278. Loss in 7 turns (2026-12-21)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Make It Rain, Protect
- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast
- Heatran: Earth Power
- Rillaboom (fainted): Fake Out

### 1279. Win in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y
- Kommo-o (fainted): Clangorous Soul
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Parting Shot, Helping Hand
- Rillaboom (fainted): Wood Hammer, Grassy Glide

### 1280. Win in 4 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Swampert (fainted): @ Swampertite · → Swampert-Mega · High Horsepower, Ice Punch, Protect
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Flash Cannon
- Venusaur (fainted): Sludge Bomb

### 1281. Loss in 9 turns (2026-12-21)

Team preview: Sneasler, Archaludon, Basculegion, Salamence, Froslass, Kingambit

- Sneasler (fainted): @ White Herb · Protect, Dire Claw, Close Combat
- Kingambit (fainted): Sucker Punch
- Basculegion (fainted): Aqua Jet, Last Respects
- Archaludon: @ Sitrus Berry · Stamina · Dragon Pulse, Aura Sphere, Protect

### 1282. Win in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Tailwind
- Gholdengo (fainted): Make It Rain, Shadow Ball
- Tyranitar (fainted): Protect
- Excadrill (fainted): Rock Slide

### 1283. Win in 14 turns (2026-12-21)

Team preview: Swampert, Pelipper, Archaludon, Sinistcha, Staraptor, Gholdengo

- Swampert (fainted): @ Swampertite · → Swampert-Mega · Earthquake, Protect
- Gholdengo (fainted): Protect, Make It Rain
- Pelipper (fainted): @ Sitrus Berry · Tailwind, Weather Ball, Protect
- Archaludon (fainted): Stamina

### 1284. Win in 6 turns (2026-12-21)

Team preview: Froslass, Regice, Basculegion, Sneasler, Heatran, Pawmot

- Sneasler (fainted): Gunk Shot, Protect
- Heatran (fainted): @ Shuca Berry · Earth Power
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Protect, Aurora Veil
- Regice (fainted): Blizzard

### 1285. Loss in 7 turns (2026-12-21)

Team preview: Regidrago, Primarina, Sneasler, Regieleki, Salamence, Heatran

- Sneasler (fainted): @ White Herb · Close Combat, Protect
- Regieleki (fainted): Electroweb
- Regidrago: Dragon Energy
- Heatran: @ Shuca Berry · Earth Power, Power Gem

### 1286. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Raichu, Primarina, Sneasler, Heatran, Rillaboom

- Raichu: @ Raichunite Y · Lightning Rod · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Primarina
- Rillaboom (fainted): Fake Out, Wood Hammer, Grassy Glide
- Sneasler: @ Grassy Seed · Close Combat

### 1287. Loss in 8 turns (2026-12-21)

Team preview: Staraptor, Rillaboom, Primarina, Gholdengo, Raichu, Heatran

- Gholdengo: Shadow Ball, Protect
- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast, Protect
- Heatran: Earth Power, Heat Wave, Protect

### 1288. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Charizard, Garchomp

- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Iron Head
- Basculegion-F (fainted): Muddy Water, Ice Beam
- Archaludon: Stamina · Aura Sphere
- Pelipper

### 1289. Win in 7 turns (2026-12-21)

Team preview: Regieleki, Basculegion, Rillaboom, Sneasler, Froslass, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball, Protect
- Basculegion (fainted): Wave Crash
- Heatran (fainted): Earth Power
- Sneasler (fainted): Protect

### 1290. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Psychic Fangs, Iron Head, Stomping Tantrum
- Sneasler: @ Psychic Seed · Rock Tomb, Dire Claw
- Indeedee-F (fainted): Follow Me
- Regidrago: Dragon Energy, Earth Power

### 1291. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Swampert (fainted): Protect
- Archaludon (fainted): Stamina · Flash Cannon, Snarl
- Pelipper: Weather Ball

### 1292. Loss in 6 turns (2026-12-21)

Team preview: Swampert, Pelipper, Archaludon, Sinistcha, Staraptor, Gholdengo

- Archaludon: Stamina · Flash Cannon
- Gholdengo: Make It Rain, Shadow Ball
- Pelipper (fainted): @ Sitrus Berry
- Swampert: @ Swampertite · → Swampert-Mega · Ice Punch, Wave Crash

### 1293. Win in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega
- Excadrill (fainted): Protect
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Milotic (fainted): @ Sitrus Berry · Protect, Icy Wind

### 1294. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Raichu, Primarina, Sneasler, Heatran, Rillaboom

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon
- Rillaboom (fainted)
- Sneasler (fainted): @ Grassy Seed · Acrobatics, Gunk Shot

### 1295. Loss in 5 turns (2026-12-21)

Team preview: Regidrago, Whimsicott, Staraptor, Incineroar, Gholdengo, Raichu

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Gholdengo (fainted)
- Incineroar: @ Sitrus Berry · Intimidate · Darkest Lariat, Flare Blitz
- Whimsicott: Charm

### 1296. Loss in 4 turns (2026-12-21)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Moonblast, Tailwind
- Kingambit: Defiant · Low Kick
- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Stomping Tantrum, Psychic Fangs
- Glimmora: Sludge Bomb

### 1297. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Blizzard, Shadow Ball
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Heatran: @ Shuca Berry · Heat Wave, Earth Power

### 1298. Loss in 5 turns (2026-12-21)

Team preview: Basculegion, Sneasler, Salamence, Kingambit, Primarina, Archaludon

- Sneasler: @ White Herb · Fake Out, Gunk Shot, Close Combat
- Kingambit (fainted): Defiant · Sucker Punch
- Archaludon: Stamina · Aura Sphere

### 1299. Loss in 7 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): @ Focus Sash · High Horsepower
- Staraptor: Intimidate · Protect, Close Combat
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Protect, Knock Off
- Gholdengo (fainted): Make It Rain, Shadow Ball

### 1300. Loss in 6 turns (2026-12-21)

Team preview: Whimsicott, Glimmora, Kingambit, Garchomp, Charizard, Metagross

- Whimsicott (fainted): Tailwind
- Glimmora (fainted): Power Gem, Earth Power
- Metagross: @ Metagrossite · → Metagross-Mega · Stomping Tantrum, Bullet Punch
- Kingambit: Low Kick

### 1301. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard, Shadow Ball
- Rillaboom: Fake Out
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Heatran: Earth Power

### 1302. Loss in 4 turns (2026-12-21)

Team preview: Heatran, Sneasler, Salamence, Froslass, Basculegion, Rillaboom

- Basculegion
- Sneasler (fainted): @ White Herb · Dire Claw
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard
- Heatran: Substitute, Magma Storm

### 1303. Win in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): Fake Out, Grassy Glide
- Basculegion (fainted): Liquidation, Protect, Aqua Jet
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Sneasler (fainted): Protect

### 1304. Loss in 7 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon, Fake Out
- Kommo-o (fainted)
- Primarina: @ Grassy Seed · Hyper Voice, Moonblast
- Rillaboom (fainted): Fake Out

### 1305. Loss in 5 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Focus Blast, Zap Cannon
- Heatran (fainted): Heat Wave
- Regidrago (fainted): Earth Power
- Golisopod: Liquidation

### 1306. Win in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Flash Cannon, Protect
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1307. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Staraptor, Heatran, Rillaboom, Primarina, Sneasler

- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Tailwind, Brave Bird
- Heatran: Flash Cannon, Earth Power
- Primarina: Hyper Voice, Protect
- Sneasler

### 1308. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Tyranitar, Excadrill, Milotic, Gholdengo, Sinistcha

- Excadrill (fainted): @ Focus Sash · Protect
- Gholdengo (fainted): Nasty Plot, Make It Rain
- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Protect, Close Combat
- Tyranitar: Knock Off, Dragon Dance

### 1309. Win in 4 turns (2026-12-21)

Team preview: Indeedee, Sneasler, Froslass, Whimsicott, Staraptor, Heatran

- Whimsicott (fainted): @ Focus Sash · Tailwind, Moonblast
- Sneasler (fainted): Rock Tomb
- Indeedee (fainted): Expanding Force
- Heatran (fainted): Earth Power

### 1310. Win in 5 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom (fainted): Grassy Glide
- Sneasler (fainted): @ White Herb · Fake Out
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega
- Basculegion (fainted): Protect

### 1311. Win in 6 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Zap Cannon, Protect
- Heatran (fainted)
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): First Impression, Protect

### 1312. Loss in 6 turns (2026-12-21)

Team preview: Floette-Eternal, Salamence, Sneasler, Heatran, Basculegion, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice, Draco Meteor
- Heatran (fainted): Earth Power, Flash Cannon, Protect, Heat Wave
- Rillaboom: Fake Out, High Horsepower
- Sneasler: @ Grassy Seed · Close Combat

### 1313. Win in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted): Fake Out
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega
- Basculegion (fainted): Liquidation

### 1314. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Protect, Shadow Ball
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Acrobatics, Close Combat
- Heatran: Flash Cannon, Heat Wave, Earth Power

### 1315. Loss in 6 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar: @ Tyranitarite · → Tyranitar-Mega · Protect, Knock Off
- Milotic (fainted): @ Sitrus Berry · Competitive · Ice Beam, Scald
- Sinistcha: Protect
- Excadrill: High Horsepower

### 1316. Loss in 4 turns (2026-12-21)

Team preview: Froslass, Regice, Basculegion, Sneasler, Heatran, Pawmot

- Sneasler (fainted): @ White Herb · Fake Out, Close Combat
- Heatran
- Froslass: @ Froslassite · → Froslass-Mega · Blizzard, Shadow Ball

### 1317. Win in 5 turns (2026-12-21)

Team preview: Indeedee, Sneasler, Froslass, Whimsicott, Staraptor, Heatran

- Indeedee (fainted): Expanding Force
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Shadow Ball, Protect
- Whimsicott: @ Focus Sash · Moonblast
- Staraptor (fainted): Intimidate · Close Combat

### 1318. Win in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): Intimidate · Fake Out, Flare Blitz
- Sneasler (fainted): @ White Herb · Dire Claw, Fake Out, Protect
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega
- Basculegion (fainted): Liquidation

### 1319. Win in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Tyranitar (fainted): Dragon Dance
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect
- Gholdengo (fainted): Shadow Ball, Make It Rain
- Excadrill (fainted): Iron Head, High Horsepower

### 1320. Win in 9 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast
- Kommo-o (fainted)
- Primarina (fainted): Moonblast, Hyper Voice
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot

### 1321. Loss in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Flash Cannon, Electro Shot
- Pelipper: Hurricane

### 1322. Win in 7 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect
- Heatran (fainted): Earth Power, Protect, Heat Wave
- Regidrago (fainted): Earth Power, Protect, Dragon Pulse
- Golisopod (fainted): Protect

### 1323. Loss in 4 turns (2026-12-21)

Team preview: Altaria, Kingambit, Rillaboom, Farigiraf, Starmie, Typhlosion-Hisui

- Farigiraf: Helping Hand, Protect, Psychic
- Typhlosion-Hisui (fainted): Eruption
- Starmie: @ Starminite · → Starmie-Mega · Liquidation, Protect

### 1324. Win in 6 turns (2026-12-21)

Team preview: Froslass, Latias, Regieleki, Sneasler, Heatran, Rillaboom

- Froslass (fainted): Protect
- Latias (fainted): Dragon Pulse
- Regieleki: Protect
- Sneasler (fainted): Protect

### 1325. Loss in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: @ Sitrus Berry · Intimidate · Flare Blitz, Fake Out
- Basculegion: @ Focus Sash · Protect, Liquidation
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect
- Rillaboom (fainted): Grassy Glide

### 1326. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Swampert, Pelipper, Venusaur, Grimmsnarl, Archaludon

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Swampert: Protect, High Horsepower
- Archaludon (fainted): Stamina · Flash Cannon
- Pelipper: Weather Ball, Hurricane

### 1327. Loss in 6 turns (2026-12-21)

Team preview: Politoed, Golisopod, Archaludon, Annihilape, Rillaboom, Dragapult

- Politoed (fainted): Ice Beam
- Annihilape: @ Sitrus Berry · Defiant · Drain Punch, Rage Fist, Protect
- Golisopod: @ Golisopite · → Golisopod-Mega
- Archaludon

### 1328. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Rillaboom (fainted): Fake Out
- Basculegion: Liquidation, Last Respects
- Sneasler: Dire Claw

### 1329. Loss in 3 turns (2026-12-21)

Team preview: Whimsicott, Terrakion, Metagross, Indeedee-F, Regidrago, Rillaboom

- Whimsicott (fainted): @ Focus Sash · Beat Up
- Terrakion: Justified · Rock Slide, Close Combat
- Metagross: @ Metagrossite · → Metagross-Mega
- Indeedee-F (fainted)

### 1330. Win in 6 turns (2026-12-21)

Team preview: Raichu, Golisopod, Rillaboom, Heatran, Primarina, Regidrago

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Fake Out, Protect
- Heatran (fainted): Heat Wave
- Regidrago (fainted): Dragon Energy
- Golisopod (fainted): Liquidation, Protect

### 1331. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Flash Cannon, Electro Shot
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1332. Loss in 6 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Milotic, Sinistcha, Staraptor, Gholdengo

- Excadrill (fainted): @ Focus Sash · High Horsepower
- Milotic: @ Sitrus Berry · Competitive · Scald, Ice Beam
- Sinistcha: Protect, Rage Powder

### 1333. Loss in 3 turns (2026-12-21)

Team preview: Farigiraf, Whimsicott, Gardevoir, Camerupt, Rhyperior, Regidrago

- Camerupt: @ Cameruptite · → Camerupt-Mega · Protect, Eruption
- Farigiraf: Trick Room, Psychic

### 1334. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o (fainted): Clangorous Soul, Clanging Scales
- Incineroar: Intimidate · Flare Blitz
- Primarina: Hyper Voice, Calm Mind, Protect

### 1335. Win in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Flash Cannon, Protect
- Pelipper (fainted)

### 1336. Loss in 8 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Parting Shot
- Rillaboom (fainted): Fake Out
- Basculegion (fainted): Liquidation, Aqua Jet, Last Respects
- Sneasler: Fake Out, Dire Claw

### 1337. Loss in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Stamina · Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper: Tailwind

### 1338. Loss in 5 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon
- Kommo-o: Clangorous Soul, Protect, Clanging Scales, Aura Sphere
- Incineroar: Intimidate
- Primarina: Hyper Voice

### 1339. Loss in 4 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F (fainted): Muddy Water
- Pelipper
- Archaludon: Stamina · Electro Shot, Protect
- Golisopod: @ Golisopite · → Golisopod-Mega · Leech Life, Sucker Punch

### 1340. Loss in 8 turns (2026-12-21)

Team preview: Froslass, Salamence, Heatran, Rillaboom, Primarina, Sneasler

- Salamence: @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice, Draco Meteor
- Rillaboom
- Heatran: Protect, Earth Power, Heat Wave

### 1341. Loss in 5 turns (2026-12-21)

Team preview: Froslass, Regice, Primarina, Regieleki, Kingambit, Camerupt

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Blizzard
- Regice (fainted): @ Weakness Policy
- Regieleki (fainted): Electroweb
- Kingambit: Low Kick

### 1342. Loss in 5 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 1343. Loss in 7 turns (2026-12-21)

Team preview: Scizor, Whimsicott, Annihilape, Pelipper, Archaludon, Swampert

- Scizor: @ Scizorite · → Scizor-Mega · Bullet Punch, Protect
- Archaludon (fainted): Draco Meteor
- Pelipper (fainted): Weather Ball
- Swampert (fainted)

### 1344. Win in 4 turns (2026-12-21)

Team preview: Whimsicott, Sneasler, Charizard, Indeedee-F, Gardevoir, Ceruledge

- Sneasler: @ Air Balloon · Fake Out, Close Combat, Dire Claw
- Whimsicott (fainted): Tailwind
- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave
- Indeedee-F (fainted): @ Psychic Seed · Follow Me

### 1345. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Dragon Pulse
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1346. Loss in 13 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Flash Cannon, Dragon Pulse, Electro Shot, Protect
- Pelipper (fainted): @ Sitrus Berry · Weather Ball

### 1347. Loss in 8 turns (2026-12-21)

Team preview: Rillaboom, Regice, Regirock, Froslass, Cofagrigus, Incineroar

- Regice (fainted): Blizzard, Ancient Power
- Froslass (fainted): @ Froslassite · → Froslass-Mega · Aurora Veil, Protect
- Rillaboom (fainted): Fake Out
- Regirock: @ Grassy Seed · Iron Defense, Body Press, Rock Slide

### 1348. Win in 7 turns (2026-12-21)

Team preview: Garchomp, Sneasler, Floette-Eternal, Incineroar, Aerodactyl, Kingambit

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Protect, Dazzling Gleam
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Sneasler (fainted)
- Garchomp (fainted): Stomping Tantrum, Protect

### 1349. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Stamina · Flash Cannon, Electro Shot
- Pelipper: Weather Ball

### 1350. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Pelipper (fainted)
- Archaludon (fainted): Stamina · Flash Cannon, Protect

### 1351. Win in 13 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz, Fake Out, Parting Shot
- Rillaboom (fainted): Fake Out, Grassy Glide
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Sneasler (fainted): @ White Herb · Fake Out, Close Combat, Protect, Dire Claw

### 1352. Win in 6 turns (2026-12-21)

Team preview: Gholdengo, Excadrill, Tyranitar, Staraptor, Sinistcha, Maushold

- Maushold (fainted): @ White Herb · Protect
- Staraptor (fainted): @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Tailwind
- Excadrill (fainted): @ Focus Sash · Iron Head, Protect
- Tyranitar (fainted): Knock Off

### 1353. Loss in 13 turns (2026-12-21)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt
- Sneasler (fainted): @ Grassy Seed · Close Combat, Dire Claw
- Rillaboom (fainted)
- Heatran: Substitute, Earth Power

### 1354. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Protect, Electro Shot
- Pelipper: Weather Ball

### 1355. Loss in 6 turns (2026-12-21)

Team preview: Gengar, Raichu, Kommo-o, Rillaboom, Incineroar, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Zap Cannon
- Kommo-o (fainted)
- Primarina: Hyper Voice, Protect, Calm Mind
- Incineroar: Intimidate · Fake Out, Flare Blitz

### 1356. Loss in 6 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Make It Rain
- Milotic: Competitive · Protect, Scald
- Rillaboom (fainted): Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice

### 1357. Win in 16 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon (fainted): Stamina · Dragon Pulse, Flash Cannon
- Pelipper (fainted)

### 1358. Loss in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar: @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz, Parting Shot
- Rillaboom (fainted): High Horsepower
- Floette-Eternal: @ Floettite · Fairy Aura · → Floette-Mega · Draining Kiss, Protect
- Basculegion (fainted)

### 1359. Loss in 9 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Protect, Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 1360. Loss in 4 turns (2026-12-21)

Team preview: Altaria, Kingambit, Rillaboom, Farigiraf, Starmie, Typhlosion-Hisui

- Typhlosion-Hisui (fainted): Eruption
- Farigiraf: Helping Hand, Protect, Psychic
- Starmie: @ Starminite · → Starmie-Mega · Liquidation, Aqua Jet

### 1361. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast
- Rillaboom (fainted)
- Primarina: Moonblast, Hyper Voice
- Arcanine-Hisui: Flare Blitz

### 1362. Win in 2 turns (2026-12-21)

Team preview: Lucario, Primarina, Rillaboom, Incineroar, Regieleki, Garchomp

- Lucario (fainted): @ Lucarionite Z · → Lucario-Mega-Z · Protect, Aura Sphere
- Incineroar: Intimidate
- Garchomp: Dragon Claw

### 1363. Loss in 5 turns (2026-12-21)

Team preview: Hawlucha, Rillaboom, Sneasler, Pelipper, Archaludon, Heatran

- Sneasler (fainted): @ White Herb · Fake Out
- Archaludon: @ Chople Berry · Stamina · Dragon Pulse, Flash Cannon
- Pelipper: Tailwind, Weather Ball, Hurricane

### 1364. Win in 5 turns (2026-12-21)

Team preview: Salamence, Sneasler, Raichu, Arcanine-Hisui, Kingambit, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor, Hyper Voice
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash, Protect
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Rillaboom (fainted): High Horsepower

### 1365. Loss in 7 turns (2026-12-21)

Team preview: Venusaur, Charizard, Garchomp, Sinistcha, Toxapex, Incineroar

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out
- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Heat Wave, Protect
- Venusaur (fainted): Earth Power
- Garchomp (fainted): Rock Slide, Stomping Tantrum

### 1366. Win in 8 turns (2026-12-21)

Team preview: Tyranitar, Archaludon, Rillaboom, Salamence, Excadrill, Gholdengo

- Tyranitar (fainted): Rock Slide
- Excadrill (fainted): @ Focus Sash · Protect, High Horsepower
- Gholdengo (fainted): Make It Rain, Nasty Plot
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Heat Wave

### 1367. Win in 2 turns (2026-12-21)

Team preview: Greninja, Armarouge, Heatran, Indeedee-F, Drampa, Sinistcha

- Greninja (fainted): Flip Turn
- Armarouge (fainted)
- Indeedee-F (fainted): @ Psychic Seed · Psychic
- Heatran (fainted): @ Heatranite · → Heatran-Mega

### 1368. Win in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot, Spirit Break
- Archaludon (fainted): Stamina · Protect, Dragon Pulse
- Pelipper (fainted): Weather Ball

### 1369. Loss in 10 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Pelipper (fainted): @ Sitrus Berry

### 1370. Loss in 5 turns (2026-12-21)

Team preview: Pelipper, Archaludon, Golisopod, Basculegion-F, Raichu, Sneasler

- Basculegion-F: Muddy Water, Protect, Shadow Ball
- Pelipper
- Archaludon: Stamina · Electro Shot

### 1371. Win in 10 turns (2026-12-21)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Froslass (fainted): @ Froslassite · → Froslass-Mega · Blizzard
- Heatran (fainted): Heat Wave, Protect
- Rillaboom (fainted): Fake Out
- Sneasler (fainted): @ Grassy Seed · Close Combat

### 1372. Win in 4 turns (2026-12-21)

Team preview: Salamence, Sneasler, Raichu, Arcanine-Hisui, Kingambit, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash, Flare Blitz
- Rillaboom (fainted)
- Sneasler (fainted): @ Grassy Seed · Close Combat

### 1373. Loss in 9 turns (2026-12-21)

Team preview: Archaludon, Pelipper, Sinistcha, Swampert, Raichu, Grimmsnarl

- Archaludon (fainted): Stamina · Electro Shot, Protect
- Grimmsnarl (fainted): Reflect, Parting Shot, Light Screen
- Pelipper (fainted): @ Sitrus Berry
- Swampert: @ Swampertite · → Swampert-Mega · Wave Crash, Protect, High Horsepower

### 1374. Loss in 9 turns (2026-12-21)

Team preview: Tyranitar, Orthworm, Garchomp, Gholdengo, Sableye, Heatran

- Tyranitar (fainted): Rock Slide
- Orthworm (fainted): @ Sitrus Berry · Shed Tail, Body Press
- Sableye: Will-O-Wisp, Fake Out, Quash
- Garchomp: @ Garchompite · → Garchomp-Mega · Stomping Tantrum, Protect

### 1375. Win in 6 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Rillaboom (fainted): Fake Out
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast, Protect
- Basculegion (fainted): Liquidation

### 1376. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Spirit Break, Parting Shot
- Archaludon: Stamina · Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 1377. Loss in 6 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave, Weather Ball
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 1378. Loss in 7 turns (2026-12-21)

Team preview: Salamence, Incineroar, Rillaboom, Basculegion, Sneasler, Floette-Eternal

- Rillaboom: Grassy Glide, High Horsepower
- Sneasler (fainted): @ White Herb · Fake Out, Dire Claw, Protect, Close Combat
- Incineroar: Intimidate · Fake Out, Flare Blitz
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Moonblast

### 1379. Win in 7 turns (2026-12-21)

Team preview: Archaludon, Pelipper, Sneasler, Primarina, Salamence, Farigiraf

- Archaludon (fainted): Stamina · Dragon Pulse, Electro Shot
- Sneasler (fainted): @ White Herb · Fake Out
- Pelipper (fainted): @ Focus Sash
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Dragon Claw

### 1380. Loss in 5 turns (2026-12-21)

Team preview: Regieleki, Garchomp, Froslass, Sneasler, Rillaboom, Heatran

- Regieleki (fainted): Thunderbolt, Volt Switch, Protect
- Sneasler (fainted): @ Grassy Seed · Close Combat
- Heatran: Heat Wave, Earth Power
- Rillaboom (fainted)

### 1381. Win in 6 turns (2026-12-21)

Team preview: Gholdengo, Sneasler, Rillaboom, Incineroar, Salamence, Milotic

- Gholdengo (fainted): Shadow Ball
- Milotic (fainted): Competitive · Protect, Ice Beam, Scald
- Rillaboom (fainted): Fake Out
- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Draco Meteor

### 1382. Loss in 4 turns (2026-12-21)

Team preview: Tatsugiri, Indeedee-F, Dondozo, Armarouge, Floette-Eternal, Sneasler

- Sneasler (fainted): @ Psychic Seed · Dire Claw
- Indeedee-F (fainted): Follow Me
- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega · Dazzling Gleam
- Armarouge: @ Focus Sash · Expanding Force, Aura Sphere

### 1383. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Focus Blast, Zap Cannon
- Rillaboom (fainted)
- Primarina (fainted): Moonblast
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash

### 1384. Win in 2 turns (2026-12-21)

Team preview: Heatran, Rillaboom, Ninetales-Alola, Basculegion, Garchomp, Regieleki

- Ninetales-Alola (fainted): Aurora Veil
- Heatran (fainted): @ Heatranite · → Heatran-Mega
- Garchomp
- Rillaboom

### 1385. Win in 5 turns (2026-12-21)

Team preview: Floette-Eternal, Incineroar, Garchomp, Rillaboom, Sneasler, Basculegion

- Floette-Eternal (fainted): @ Floettite · Fairy Aura · → Floette-Mega
- Incineroar (fainted): @ Sitrus Berry · Intimidate · Flare Blitz
- Garchomp (fainted)
- Basculegion (fainted): Last Respects

### 1386. Loss in 7 turns (2026-12-21)

Team preview: Staraptor, Farigiraf, Porygon-Z, Maushold, Gholdengo, Basculegion

- Staraptor: @ Staraptite · Intimidate · → Staraptor-Mega · Close Combat, Protect, Brave Bird
- Maushold (fainted): @ Focus Sash · Protect, Population Bomb
- Farigiraf (fainted): @ Sitrus Berry · Psychic, Helping Hand
- Basculegion: Last Respects

### 1387. Win in 5 turns (2026-12-21)

Team preview: Rillaboom, Farigiraf, Chandelure, Primarina, Regidrago, Corviknight

- Rillaboom (fainted): Fake Out, Knock Off
- Farigiraf (fainted): @ Sitrus Berry · Trick Room, Psychic
- Regidrago (fainted): Protect, Dragon Energy, Earth Power
- Chandelure (fainted): @ Chandelurite · → Chandelure-Mega

### 1388. Loss in 8 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard (fainted): @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl: Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Dragon Pulse, Electro Shot, Flash Cannon
- Pelipper: @ Sitrus Berry

### 1389. Loss in 5 turns (2026-12-21)

Team preview: Salamence, Sneasler, Raichu, Arcanine-Hisui, Kingambit, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash
- Sneasler: @ Grassy Seed · Close Combat
- Rillaboom: Fake Out, High Horsepower

### 1390. Loss in 5 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu: @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast
- Rillaboom (fainted)
- Primarina (fainted): Hyper Voice
- Arcanine-Hisui

### 1391. Loss in 6 turns (2026-12-21)

Team preview: Heatran, Tatsugiri, Grimmsnarl, Starmie, Trevenant, Jolteon

- Grimmsnarl (fainted): Reflect, Spirit Break, Parting Shot
- Trevenant (fainted): @ Sitrus Berry · Trick Room, Poltergeist
- Heatran: @ Shuca Berry · Earth Power, Heat Wave, Flash Cannon
- Tatsugiri (fainted): @ Tatsugirinite · Special Order · → Tatsugiri-Curly-Mega · Muddy Water

### 1392. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Sneasler, Raichu, Arcanine-Hisui, Kingambit, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Hyper Voice, Draco Meteor, Tailwind
- Arcanine-Hisui (fainted): Head Smash, Extreme Speed
- Sneasler (fainted): Close Combat
- Rillaboom: High Horsepower, Grassy Glide

### 1393. Loss in 6 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Focus Blast
- Rillaboom (fainted)
- Primarina: Moonblast, Hyper Voice, Calm Mind
- Arcanine-Hisui (fainted): @ Focus Sash · Extreme Speed

### 1394. Win in 4 turns (2026-12-21)

Team preview: Absol, Archaludon, Pelipper, Indeedee-F, Armarouge, Golisopod

- Absol: @ Absolite Z · → Absol-Mega-Z · Shadow Claw
- Indeedee-F: Trick Room, Terrain Pulse
- Archaludon (fainted): Electro Shot
- Pelipper

### 1395. Win in 5 turns (2026-12-21)

Team preview: Tyranitar, Excadrill, Gholdengo, Milotic, Sinistcha, Staraptor

- Excadrill (fainted): @ Focus Sash
- Gholdengo (fainted): Make It Rain
- Milotic (fainted): @ Sitrus Berry · Scald, Protect
- Tyranitar (fainted): @ Tyranitarite · → Tyranitar-Mega · Protect

### 1396. Win in 4 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Protect, Focus Blast
- Rillaboom (fainted)
- Primarina (fainted)
- Arcanine-Hisui (fainted): @ Focus Sash · Head Smash, Extreme Speed

### 1397. Win in 3 turns (2026-12-21)

Team preview: Grumpig, Manectric, Avalugg-Hisui, Talonflame, Lucario, Tsareena

- Talonflame (fainted): Tailwind
- Tsareena (fainted): Triple Axel
- Lucario (fainted): @ Lucarionite Z · → Lucario-Mega-Z · Flash Cannon
- Avalugg-Hisui (fainted): @ Weakness Policy · Sturdy · Rock Slide, Wide Guard

### 1398. Loss in 6 turns (2026-12-21)

Team preview: Salamence, Sneasler, Raichu, Arcanine-Hisui, Kingambit, Rillaboom

- Salamence (fainted): @ Salamencite · Intimidate · → Salamence-Mega · Tailwind, Hyper Voice
- Arcanine-Hisui: Head Smash, Flare Blitz, Protect
- Sneasler (fainted): Close Combat
- Rillaboom: High Horsepower

### 1399. Win in 6 turns (2026-12-21)

Team preview: Blastoise, Maushold, Incineroar, Basculegion, Latias, Sneasler

- Incineroar (fainted): @ Sitrus Berry · Intimidate · Fake Out, Flare Blitz
- Blastoise (fainted): @ Blastoisinite · → Blastoise-Mega · Shell Smash, Water Spout
- Maushold (fainted): @ Chople Berry · Protect, Follow Me
- Basculegion (fainted): Last Respects

### 1400. Loss in 4 turns (2026-12-21)

Team preview: Charizard, Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott

- Metagross (fainted): @ Metagrossite · → Metagross-Mega · Psychic Fangs
- Regidrago: Dragon Energy, Earth Power
- Sneasler: Rock Tomb, Protect

### 1401. Loss in 7 turns (2026-12-21)

Team preview: Charizard, Garchomp, Gholdengo, Archaludon, Pelipper, Grimmsnarl

- Charizard: @ Charizardite Y · → Charizard-Mega-Y · Protect, Heat Wave
- Grimmsnarl (fainted): Reflect, Light Screen, Parting Shot
- Archaludon: Stamina · Flash Cannon, Dragon Pulse, Electro Shot
- Pelipper: @ Sitrus Berry · Weather Ball

### 1402. Loss in 3 turns (2026-12-21)

Team preview: Typhlosion-Hisui, Indeedee-F, Gardevoir, Samurott-Hisui, Baxcalibur, Virizion

- Gardevoir (fainted): @ Gardevoirite · Intimidate · → Gardevoir-Mega · Hyper Voice, Expanding Force
- Indeedee-F (fainted): @ Sitrus Berry · Follow Me, Heal Pulse
- Typhlosion-Hisui: Eruption

### 1403. Win in 4 turns (2026-12-21)

Team preview: Staraptor, Raichu, Arcanine-Hisui, Gholdengo, Rillaboom, Primarina

- Raichu (fainted): @ Raichunite Y · → Raichu-Mega-Y · Zap Cannon, Focus Blast
- Rillaboom (fainted)
- Primarina (fainted)
- Arcanine-Hisui (fainted)

## Version 1.2: play styles

The engine-backed play styles on the ladder with each of our teams: 503 games so far, aiming for about 250 per team × style pair (1500 per team). Each cell is wins-losses. A pair that loses 126 games before 250 is marked unviable and stops being played.

| Team | greedy | lookahead | minimax | aggressive | cautious | erratic | All |
|---|---|---|---|---|---|---|---|
| Mega Floette Goodstuff | 1-3 | 3-1 | 3-1 | 3-0 | 0-3 | 3-0 | 13-8 |
| Mega Froslass + Regieleki Aurora Veil | 1-2 | 3-1 | 3-0 | 2-2 | 2-1 | 2-0 | 13-6 |
| Mega Gardevoir + Indeedee Trick Room | 3-1 | 3-1 | 2-0 | 5-1 | 2-0 | 2-2 | 17-5 |
| Mega Raichu-Y + Mega Salamence Offense | 5-0 | 6-0 | 4-1 | 3-1 | 1-1 | 0-3 | 19-6 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 3-0 | 3-1 | 2-1 | 3-1 | 4-1 | 2-2 | 17-6 |
| Mega Salamence + Kingambit + Arcanine-Hisui | 5-1 | 1-1 | 2-1 | 0-3 | 0-2 | 0-4 | 8-12 |
| Mega Tyranitar Sand | 3-2 | 4-1 | 4-0 | 3-0 | 4-0 | 3-0 | 21-3 |
| Recommended S (ladder Snow) | 130-120 | 0-2 | 3-3 | 5-0 | 1-4 | 3-0 | 142-129 |
| Team A (run5 built-02) | 4-1 | 1-0 | 2-1 | 3-0 | 4-1 | 3-3 | 17-6 |
| Team A-Volcarona (run6 built-04) | 4-2 | 3-2 | 7-1 | 4-1 | 2-0 | 2-3 | 22-9 |
| Team B (run3 built-02) | 3-1 | 2-1 | 2-3 | 4-0 | 3-0 | 3-2 | 17-7 |
| **All** | 162-133 | 29-11 | 34-12 | 35-9 | 23-13 | 23-19 | **306-197** |

## Pilot campaign

The teambuilder's six play styles on the ladder with each of our teams: 518 games so far, aiming for about 250 per team × style pair (1500 per team). Each cell is wins-losses. A pair that loses 126 games before 250 is marked unviable and stops being played.

| Team | greedy | lookahead | aggressive | cautious | minimax | erratic | All |
|---|---|---|---|---|---|---|---|
| Charizard-Y + Kingambit Psychic Terrain Tailwind | 0-0 | 0-1 | 0-1 | 1-0 | 0-1 | 0-0 | 1-3 |
| Mega Floette Goodstuff | 1-3 | 0-4 | 1-4 | 1-5 | 1-3 | 3-5 | 7-24 |
| Mega Froslass + Regieleki Aurora Veil | 2-4 | 5-2 | 2-4 | 0-2 | 3-2 | 2-3 | 14-17 |
| Mega Gardevoir + Indeedee Trick Room | 1-3 | 2-4 | 3-4 | 1-2 | 2-3 | 2-4 | 11-20 |
| Mega Raichu-Y + Mega Salamence Offense | 3-5 | 3-5 | 3-4 | 0-4 | 1-4 | 2-3 | 12-25 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 0-3 | 2-2 | 0-5 | 0-4 | 4-5 | 2-3 | 8-22 |
| Mega Salamence + Kingambit + Arcanine-Hisui | 2-3 | 2-1 | 1-5 | 1-3 | 2-5 | 1-8 | 9-25 |
| Mega Tyranitar Sand | 4-6 | 4-1 | 0-4 | 1-4 | 2-2 | 5-4 | 16-21 |
| Recommended S (ladder Snow) | 57-103 | 1-4 | 2-3 | 1-5 | 2-3 | 2-5 | 65-123 |
| Team A (run5 built-02) | 1-4 | 1-3 | 2-5 | 2-4 | 3-6 | 0-1 | 9-23 |
| Team A-Volcarona (run6 built-04) | 5-2 | 3-0 | 5-1 | 2-4 | 1-4 | 2-3 | 18-14 |
| Team B (run3 built-02) | 2-4 | 0-7 | 1-5 | 1-3 | 0-4 | 1-3 | 5-26 |
| **All** | 78-140 | 23-34 | 20-45 | 11-40 | 21-42 | 22-42 | **175-343** |

## Our teams

The engine's games with each team (the pilot campaign has its own table above).

| Team | Record | Win rate |
|---|---|---|
| Recommended S (ladder Snow) | 267-211 | 56% |
| Team A-Volcarona (run6 built-04) | 29-20 | 59% |
| Mega Raichu-Y + Mega Salamence Offense | 27-16 | 63% |
| Mega Tyranitar Sand | 27-15 | 64% |
| Team A (run5 built-02) | 26-15 | 63% |
| Team B (run3 built-02) | 22-19 | 54% |
| Mega Gardevoir + Indeedee Trick Room | 24-15 | 62% |
| Mega Floette Goodstuff | 27-12 | 69% |
| Mega Salamence + Kingambit + Arcanine-Hisui | 16-21 | 43% |
| Mega Froslass + Regieleki Aurora Veil | 20-16 | 56% |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 17-6 | 74% |
| Charizard-Y + Kingambit Psychic Terrain Tailwind | 12-5 | 71% |

The rotation's pastes are in [`teams/showdown-teams.txt`](../teams/showdown-teams.txt). Team S:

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
