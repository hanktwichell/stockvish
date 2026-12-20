# Recommended teams (Reg M-D, December 2026)

**For the ladder, play S** (Dec 19): a team found among 8,981 Reg M-D ladder teams that scores higher than every
team the engine has built, against both the tournament teams and the ladder's. A, B and A-Volcarona were built by the engine's team builder (`teambuild`) against the 61 published Reg M-D tournament teams in `teams/real`
(Las Vegas Regional and online events, collected by agent 2; 103 teams since the 23 of Dec 16-17 and the 19 of the Dec 17
weeklies were added: against those 19, which none of the builds saw, B scores 85%, A 84% and A-Volcarona 79% over 400
games each with the quick player, no worse than team A's 78-79% against the earlier ones) and the ladder's usage, then checked with stronger
players and in Showdown's own simulator. The pastes are in `teams/recommended.txt` (A, B, A-Volcarona, S; all pass Showdown's validator
for `gen9championsvgc2026regmd`); the "EVs" are Champions' stat points.

## S: Ninetales-Alola / Glimmora / Mega Raichu Y / Kingambit / Ceruledge / Mega Staraptor (the ladder pick)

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

Not built by the engine: a ladder player's team from the Reg M-D Bo3 replays (`teams/ladder`), found when the engine
screened the 811 rated ladder teams against the tournament teams and then checked the best 24 at 1,000 games each.
The replays show no stat points, so the spreads are the engine's (each set's commonest spread in the priors; Raichu's
by hand). Bulkier spreads proposed by `spreadopt` were tried member by member and did no better (`docs/ENGINE.md`,
Dec 20); the bulky Raichu many ladder players run did six points worse. Snow (Blizzard always hits) with Never-Melt Ice Ninetales, Glimmora's Toxic Debris, Mega Raichu Y's Zap
Cannon behind Lightning Rod, and Defiant Kingambit and Intimidate Mega Staraptor with Tailwind.

It is the best team the engine has measured against the meta (search 20 ms on both sides, Dec 19):

| Against | S | A | A-Volcarona | B |
|---|---|---|---|---|
| The 103 tournament teams (600 games) | **84%** | 79% | 78% | 69% |
| The same, another 2,000 games | **82%** | 79% | | |
| 2,240 held-out ladder teams (600 games) | **86%** | 82% | 77% | 71% |
| The same, another seed (1,000 games) | **82%** | 79% | | |
| Team A, head to head (1,000 games) | **84%** | | | |
| A-Volcarona and run 9's best, head to head (600 games) | 38% | | | |

Team build run 10 (search player, the hall of fame off, the pool with the ladder sets, S among its starting teams)
kept S's core for all 12 generations and tried Aurora Veil, Light Clay, Choice Scarf, Regieleki for Raichu,
Whimsicott, Basculegion and Farigiraf; none of its best three beat S over 1,000 games (against the ladder teams
81.5% and 81% against S's 79% and 82% on two seeds; against the tournament teams 80-84% against S's 84.5%).

Its game plan against each tournament team: [`docs/plans/team-s.md`](plans/team-s.md) (76.6% over the 103, 40
games each; team A's plan had 71.3% over the first 61).

Its one bad matchup is the A-Volcarona family (Volcarona's Rage Powder and Flame Body, Farigiraf's Trick Room), on
2.7% of ladder teams. Use it on the ladder; against a field full of Volcarona / Trick Room teams, A-Volcarona.

## A: Kingambit / Farigiraf / Basculegion / Indeedee-F / Mega Dragonite / Sneasler

```
Kingambit @ Chople Berry
Ability: Defiant
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Kowtow Cleave
- Iron Head
- Sucker Punch
- Low Kick

Farigiraf @ Sitrus Berry
Ability: Armor Tail
Level: 50
EVs: 29 HP / 12 Def / 25 SpD
Sassy Nature
- Psychic
- Trick Room
- Helping Hand
- Protect

Basculegion @ Focus Sash
Ability: Adaptability
Level: 50
EVs: 15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe
Adamant Nature
- Aqua Jet
- Liquidation
- Last Respects
- Protect

Indeedee-F @ Rocky Helmet
Ability: Psychic Surge
Level: 50
EVs: 32 HP / 32 Def / 2 SpD
Relaxed Nature
- Follow Me
- Psychic
- Trick Room
- Helping Hand

Dragonite @ Dragoninite
Ability: Inner Focus
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Modest Nature
- Protect
- Dragon Pulse
- Tailwind
- Heat Wave

Sneasler @ Life Orb
Ability: Unburden
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Adamant Nature
- Dire Claw
- Rock Slide
- Close Combat
- Protect
```

Two Trick Room setters (Farigiraf, whose Armor Tail blocks priority, and Indeedee with Follow Me and Psychic
Terrain) beside Dragonite's Tailwind; Kingambit (Defiant, Sucker Punch, Chople Berry for Fighting moves),
Basculegion and Mega Dragonite hit hard under either. Found by run 5, which scored teams with a search player.

Its game plan against each real team (what to bring and lead, and how often it wins playing that way):
[`docs/plans/team-a.md`](plans/team-a.md).

## A-Volcarona: Volcarona / Farigiraf / Kingambit / Basculegion / Mega Dragonite / Sneasler

Run 6's best (`teams/recommended.txt`, third team): team A with Volcarona (Flame Body, Rocky Helmet: Rage Powder,
Quiver Dance, Struggle Bug, Protect) for Indeedee-F, and Sneasler on Psychic Seed with no terrain of its own, so its
Unburden fires off the opponent's Indeedee-F. Overall it ties team A (71.9% against 71.3% in the same 40-game
plans, 79% against 78% in the 600-game check), but its matchups differ: it beats the Indeedee-F / Armarouge /
Gardevoir teams team A loses (41st Las Vegas: 62% against 15%) and does worse against Kingambit / Garchomp teams
(27th Las Vegas: 20% against 92%). The ladder takes one team, so pick by the meta: A in general, A-Volcarona if
Psychic Terrain teams are what you meet most. Volcarona carries no Fire move on purpose: with Heat Wave for Struggle
Bug the team scored 73% against 78.5% on the same 600 games, and with Heat Wave and Giga Drain for Rage Powder 71%
(Dragonite already has Heat Wave; Struggle Bug's spread Sp. Atk drop and Rage Powder do more).

## B: Milotic / Indeedee-F / Mega Dragonite / Basculegion / Rillaboom / Sneasler

```
Milotic @ Sitrus Berry
Ability: Competitive
Level: 50
EVs: 32 HP / 21 Def / 11 SpA / 2 Spe
Modest Nature
- Ice Beam
- Scald
- Icy Wind
- Protect

Indeedee-F @ Rocky Helmet
Ability: Psychic Surge
Level: 50
EVs: 32 HP / 32 Def / 2 SpD
Relaxed Nature
- Follow Me
- Psychic
- Trick Room
- Helping Hand

Dragonite @ Dragoninite
Ability: Inner Focus
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Modest Nature
- Protect
- Dragon Pulse
- Tailwind
- Heat Wave

Basculegion @ Focus Sash
Ability: Adaptability
Level: 50
EVs: 15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe
Adamant Nature
- Aqua Jet
- Liquidation
- Last Respects
- Protect

Rillaboom @ Miracle Seed
Ability: Grassy Surge
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Fake Out
- Grassy Glide
- Wood Hammer
- U-turn

Sneasler @ Life Orb
Ability: Unburden
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Adamant Nature
- Dire Claw
- Rock Slide
- Close Combat
- Protect
```

The previous team A (run 3). Milotic's Icy Wind and Trick Room damage and Rillaboom's Fake Out in place of
Kingambit and Farigiraf. Its game plan: [`docs/plans/team-b.md`](plans/team-b.md). A variant with Incineroar for
Milotic (run 4, `teams/built/run4.txt` built-01) scored a little below it in every check.

## How they score

Win rate against the 61 real tournament teams (each team meets random real opponents, on both sides in turn).
Within one row the teams met the same opponents with the same seeds.

| Check | A | B | Run 1's best (Sylveon / Dragonite / Garchomp / Ceruledge / Volcarona / Gholdengo) |
|---|---|---|---|
| Our simulator, search 20 ms on both sides (240 games) | 75% | 60% | |
| Our simulator, search 20 ms on both sides (160 games, another seed) | | 72% | 58% |
| Showdown, the engine on both sides, open sheets, 200 ms (100 games) | 54% | 60% | 47% |
| Showdown, the engine on both sides, closed sheets, 200 ms (100 games) | 65% | 51% | 48% |
| The same, another seed (100 games) | 61% | 44% | |
| Showdown, the engine on both sides, all three runs above (300 games) | 60% | 52% | |
| Showdown, agent 2's heuristic player on both sides (400 games) | | 66% | 68% |
| Against agent 2's 100 usage-v2 teams (not in the build's gauntlet), quick (200 games) | | 83% | 75% |
| Our simulator, the value-network engine with the human prior (search 20 ms) on both sides (600 games, Dec 17) | 78% | 71% | |
| The same against the 61 teams, Dec 18 (600 games) | 76% (A-Volcarona 81%) | 68% | |
| The same against the 23 newer teams of Dec 16-17 (`online-2026-12b.txt`), sim with the Dec 18 fixes (600 games) | 83% (A-Volcarona 83%) | 71% | |

Against good play expect these teams to be modest favourites against the published tournament teams (55-65% in
Showdown with the engine on both sides), not crushing ones: the stronger the players, the smaller a team's edge.
The quick player that scored teams in runs 1-3 overrated them; runs 4 and 5 scored with a search player.

Run 6 (Dec 17: the value-network engine as the fitness player, 14 generations from runs 3-5) settled on team A
with Volcarona (Flame Body, Quiver Dance, Rage Powder or Chople Berry) in Indeedee-F's place; on the same 600 games
its best scored 79% against A's 78%, a tie, so A stays. Run 7, from random teams with the same fitness, found
A's core (Kingambit, Basculegion, Sneasler, Mega Dragonite) by itself, with Incineroar and Latias; its best scored
73% against A's 79% on the same games.

Variants tried and rejected: Sneasler on Psychic Seed (Unburden off Indeedee's terrain) instead of Life Orb, 64%
against 70% for team B on the same games (search 20 ms).

## Rebuilding

See "Team building" in `docs/ENGINE.md`. The builder starts from a pool of sets (`teams/pool/pool_real.txt`: top
usage sets with their likely items, heuristic sets for new Pokémon, and every real tournament set) and evolves
teams of six under Species and Item Clause; `teameval` and `teamplan` check the result.
