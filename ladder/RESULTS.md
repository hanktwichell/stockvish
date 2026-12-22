# Ladder results

Stockvish plays the Pokémon Showdown ladder as two bots, **Stockvish 1.0** and **Stockvishy**: [Gen 9 Champions] VGC 2026 Reg M-D, playing team S, the best team we have, or (from Stockvishy's second 1.1 run on) a rotation of all 11 of our teams, one dealt per game. Each plays up to three games at a time with closed team sheets (it declines open team sheets), the battle timer on, and each move sent 1-3 s after the request, or as soon as the engine decides when the move is obvious (the Version history says which engine played and when). Showdown never pairs two players from the same address, so the two bots do not meet each other. Written by `ladder/record.js` from the ladder client's game files.

**Record: 0-0** in 0 games (both bots).

- Stockvish 1.0: **0-0** in 0 games
- Stockvishy: **0-0** in 0 games

## Version history

Stockvish is the engine. It has two models: Dragonite (v1.x), which plays these games, and Tyranitar, a rebuild that hasn't played here yet. Each version is the engine build and settings that played; `ladder/versions.json` lists them.

| Version | Played (UTC) | Accounts | Engine | Record | What it was |
|---|---|---|---|---|---|
| **Pilot campaign** | 2026-12-20 19:46 – now | Stockvishy | `f34204f` | –<br>greedy: 0-0<br>lookahead: 0-0<br>aggressive: 0-0<br>cautious: 0-0<br>minimax: 0-0<br>erratic: 0-0 | The teambuilder's six play styles (teambuilder/src/ai.mjs, ported to Showdown as teambuilder/showdown/pilots.cjs), not the engine: one style and one of our 11 teams dealt per game from a shuffled deck of every team × style pair; rotation of all 11 of our teams (teams/showdown-teams.txt); Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent as soon as the style picks it. Goal: about 1,000 games per team, about 167 per team × style pair (11 teams × 6 styles, about 11,000 games). Engine versions pause on Stockvishy while it runs (Showdown allows one search per account). Its games are kept out of the engine versions' records. From v1.2's start the deck also deals v1.2's six engine-backed styles (11 teams × 12 styles). Styles refrozen at 7cbb24f from Stockvishy's next connection after 21:45 UTC: opponents' formes the styles don't know (e.g. Sinistcha-Masterpiece) now play as their base species instead of falling back to a random move. The choices themselves are unchanged. Refrozen at 3e88bd7 from 03:50 UTC Dec 21: an opponent's Mega Floette no longer breaks the opponent model (before, it made the style fall back to a random move). From Dec 21 (the owner): one combo at a time, 10 games at once, 250 games per combo; a combo that loses 126 games before 250 is marked unviable and dropped. |
| **Stockvish Dragonite v1.3** | 2026-12-21 07:12 – now | Stockvishy | `b91ef07` | –<br>arm greedy: 0-0<br>arm lookahead: 0-0<br>arm minimax: 0-0<br>arm aggressive: 0-0<br>arm cautious: 0-0<br>arm erratic: 0-0 | v1.2's six engine-backed play styles with the v1.3 models and an endgame search: the value net vnet_v13, a human model refit with our ladder opponents' choices (human_policy_v13f), and once 5 or fewer Pokémon are left in total, a lookahead to the battle's end (te=5). Memory of opponents carries over from v1.2 (kept local); every team: Mega Floette Goodstuff first, then Mega Floette + Mega Garchomp-Z (Dragapult), then the rest of the 11-team rotation in order, then the Mega Gengar / Incineroar Perish trap (teamfiles order in the ladder notes); Reg M-D only, one team × style combo at a time, up to 10 games at once, open team sheets declined, battle timer on, each move sent 1-3 s after the request, or as soon as decided when obvious. Frozen at b91ef07 (the ladder client carries v1.2's search watchdog and --team-block patches). The owner, 07:11 UTC Dec 21: v1.2 stops, v1.3 starts now; 200 games of every team × style combo, starting with Mega Floette Goodstuff; the two-Mega Garchomp-Z Floette team joins the circuit. A combo that loses 101 games before 200 is marked unviable and dropped. |
| **Stockvish Dragonite v1.2** | 2026-12-20 21:31 – 07:12 | Stockvishy, Stockvish 1.0 | `f732bc5` | –<br>arm greedy: 0-0<br>arm lookahead: 0-0<br>arm minimax: 0-0<br>arm aggressive: 0-0<br>arm cautious: 0-0<br>arm erratic: 0-0 | The six play styles backed by the engine: each runs the 2 s search (team preview 2.4 s) with the Reg M-D value network and human policy, an adaptive prior (ad) and a memory of opponents met before (sets, picks and leads by name; kept local), and picks from the search's result in its style's character. greedy is the 1.1 candidate plus memory and the adaptive prior; rotation of all 11 of our teams (teams/showdown-teams.txt), one team × style pair dealt per game from a shuffled deck; Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, or as soon as decided when obvious. Plays in one deck with the pilot campaign (the owner doubled it): 11 teams × 12 styles, the teambuilder's six and these six, dealt evenly, about 167 games per team × style pair each, about 22,000 games in all. From Dec 21 (the owner): one team × style combo at a time, 10 games at once, 250 games per combo, then the next combo; a combo that loses 126 games before 250 is marked unviable and dropped. Stopped at 07:12 UTC Dec 21 (the owner: go to v1.3 now; v1.2 may come back later). Its slate got to Team S greedy (250, 130-120), Team S lookahead (214 of 250) and the added Mega Gengar / Incineroar Perish trap greedy (unviable, 123-126). |
| **Stockvish Dragonite v1.1** | 2026-12-20 17:10 – now | Stockvishy | `1f312c4` | –<br>arm A: 0-0<br>arm B: 0-0 | A/B test, one arm drawn at random per game: A = eng:800:cts (the 1.0 player, the control); B = the candidate: 2 s search (team preview 2.4 s) with the Reg M-D value network (weather and terrain turns) and the Reg M-D human policy, playing the search's likeliest move (pick=max) instead of drawing from its mixed strategy; Team S for Stockvishy's first run; from its second run, a rotation of all 11 of our teams (teams/showdown-teams.txt), one dealt per game from a shuffled deck; Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request; from Stockvishy's second run, an obvious move (the only legal choice, a search at least 95% sure of one choice, or a decided game) is sent as soon as the engine decides. The plateau rule (switch after 100 games without a new high) was dropped on Dec 20. |
| **Stockvish Dragonite v1.0** | 2026-12-20 09:50 – 10:16 | Stockvish 1.0 | `43c08dd` | – | engine-cts:800: search with the value network and the human-habits prior, 0.8 s a decision; Team S (ladder Snow); Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request. First ladder run: two rounds, 39 games. Stopped to register the account as a bot. |

Each game links to its replay on Showdown (uploaded at the end of the game), a replay file (download it and open it in a browser: Showdown's replay player, turn by turn) and its log (the battle protocol, every action in order). In the files here opponents' names are replaced with "Opponent"; the Showdown replays are as played.

## Games

No games yet.

## Stockvish Dragonite v1.3: play styles

The engine-backed play styles on the ladder with each of our teams: 0 games so far, aiming for about 200 per team × style pair (1200 per team). Each cell is wins-losses. A pair that loses 101 games before 200 is marked unviable and stops being played.

| Team | greedy | lookahead | minimax | aggressive | cautious | erratic | All |
|---|---|---|---|---|---|---|---|
| Mega Floette Goodstuff | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Floette + Mega Garchomp-Z (Dragapult) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Recommended S (ladder Snow) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Team A (run5 built-02) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Team B (run3 built-02) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Team A-Volcarona (run6 built-04) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Froslass + Regieleki Aurora Veil | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Gardevoir + Indeedee Trick Room | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Raichu-Y + Mega Salamence Offense | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Raichu-Y + Mega Staraptor Tailwind (Pereira) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Salamence + Kingambit + Arcanine-Hisui | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Tyranitar Sand | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| Mega Gengar + Incineroar Perish Trap (Taoka) | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 |
| **All** | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | 0-0 | **0-0** |

## Our teams

The engine's games with each team (the pilot campaign has its own table above).

| Team | Record | Win rate |
|---|---|---|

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
