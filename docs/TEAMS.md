# Recommended teams (Reg M-D, December 2026)

Built by the engine's team builder (`teambuild`) against the 61 published Reg M-D tournament teams in `teams/real`
(Las Vegas Regional and online events, collected by agent 2) and the ladder's usage, then checked with stronger
players and in Showdown's own simulator. The pastes are in `teams/recommended.txt` (both pass Showdown's validator
for `gen9championsvgc2026regmd`); the "EVs" are Champions' stat points.

## A: Milotic / Indeedee-F / Mega Dragonite / Basculegion / Rillaboom / Sneasler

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

Two speed modes: Dragonite's Tailwind for the fast attackers (Sneasler, Basculegion, Mega Dragonite), Indeedee's
Trick Room with Follow Me for Milotic and Rillaboom. Fake Out, Icy Wind and Follow Me buy the turns.

Its game plan against each real team (what to bring and lead, and how often it wins playing that way):
[`docs/plans/team-a.md`](plans/team-a.md).

## B: Incineroar in place of Milotic

The same core with Incineroar (Sitrus Berry, Intimidate, Impish 32 HP / 32 Def: Flare Blitz, Parting Shot, Fake
Out, Protect), Indeedee on Psychic Seed instead of Rocky Helmet and Rillaboom's same set. Slightly behind A in every
check; it trades Milotic's Trick Room damage and Icy Wind for Intimidate cycling.

## How they score

Win rate against the 61 real tournament teams (each team meets random real opponents, on both sides in turn):

| Check | A | B | Run 1's best (Sylveon / Dragonite / Garchomp / Ceruledge / Volcarona / Gholdengo) |
|---|---|---|---|
| Our simulator, quick player on both sides (200 games) | 81% | | 66% |
| Our simulator, search 20 ms on both sides (160 games) | 72% | 71% | 58% |
| Our simulator, search 200 ms on both sides (100 games) | 65% | | |
| Showdown, the engine on both sides, open sheets, 200 ms (100 games) | 60% | 56% | 47% |
| Showdown, the engine on both sides, closed sheets, 200 ms (100 games) | 51% | | 48% |
| Showdown, agent 2's heuristic player on both sides (400 games) | 66% | | 68% |
| Against agent 2's 100 usage-v2 teams (not in the build's gauntlet), quick (200 games) | 83% | | 75% |

The stronger the players, the smaller the edge: against good play expect the team to be a modest favourite
against the published tournament teams (55-65%), not a crushing one. The quick player that scores teams during the
build overrates them; run 4, which scored with a search player, did not find a better team than A.

Variants tried and rejected: Sneasler on Psychic Seed (Unburden off Indeedee's terrain) instead of Life Orb, 64%
against A's 70% on the same games (search 20 ms).

## Rebuilding

See "Team building" in `docs/ENGINE.md`. The builder starts from a pool of sets (`teams/pool/pool_real.txt`: top
usage sets with their likely items, heuristic sets for new Pokémon, and every real tournament set) and evolves
teams of six under Species and Item Clause; `teameval` and `teamplan` check the result.
