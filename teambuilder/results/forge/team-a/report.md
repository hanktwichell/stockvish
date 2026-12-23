# Forge run: team-a

Seed team: `team-a.txt`. Search budget 24000 games; used 19320 in the search and 5100 in the finals.

## Adopted changes

| Round | Team | Confirm (fresh seed): win rate | vs incumbent |
|---|---|---|---|
| 0 | seed |  |  |
| 1 | Sneasler set: White Herb, Close Combat / Dire Claw / Fake Out / Protect | 68.6 | +9.8 ± 2.2 |

## Rounds

Round 1: 43 singles from `c29461f9e1`. Confirm: incumbent 58.6; Sneasler set: White Herb, Close Combat / Dire Claw / Fake Out / Protect 68.6 (+9.8 ± 2.2); Sneasler: Rock Slide → Fake Out 68.9 (+9.1 ± 2.2); Sneasler: Rock Slide → Fake Out + Basculegion: Liquidation → Flip Turn 66.0 (+8.0 ± 2.2). Adopted.

## Finals (fresh seeds, every team on the same games)

| Team | fit (600, search:20:hp=0.9:max:p=48:te=5) | fit-strong (300, strong) | holdout-holdout-dec (200, search:20:hp=0.9:max:p=48:te=5) | holdout-holdout-official (200, search:20:hp=0.9:max:p=48:te=5) | holdout-strong-holdout-dec (200, strong) | holdout-strong-holdout-official (200, strong) |
|---|---|---|---|---|---|---|
| seed | 59.8 ± 2.0 | 67.3 ± 2.7 | 57.5 ± 3.5 | 50.0 ± 3.5 | 51.5 ± 3.5 | 45.5 ± 3.5 |
| forge r1: Sneasler set: White Herb, Close Combat / Dire Claw / Fake Out / Protect **(best)** | 63.8 ± 2.0 | 70.7 ± 2.6 | 62.5 ± 3.4 | 60.0 ± 3.5 | 64.5 ± 3.4 | 60.0 ± 3.5 |
| compare: team-a-volcarona | 58.2 ± 2.0 | 60.3 ± 2.8 | 54.5 ± 3.5 | 49.0 ± 3.5 | 56.0 ± 3.5 | 57.5 ± 3.5 |

Fit-list breakdown (search player): seed: ladder-field 59.8; forge r1: Sneasler set: White Herb, Close Combat / Dire Claw / Fake Out / Protect: ladder-field 63.8; compare: team-a-volcarona: ladder-field 58.2

## Do the held-out lists agree?

- forge r1: Sneasler set: White Herb, Close Combat / Dire Claw / Fake Out / Protect: yes (mean of the held-out sets +10.6 ± 2.3 vs the seed)

## Best team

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

Sneasler @ White Herb
Ability: Unburden
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Adamant Nature
- Close Combat
- Dire Claw
- Fake Out
- Protect
```
