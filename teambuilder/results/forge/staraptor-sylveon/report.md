# Forge run: staraptor-sylveon

Seed team: `meta/ladder-hold/r26-basculeg-dragalge-kingambi.txt`. Search budget 40000 games; used 36768 in the search and 9472 in the finals.

## Adopted changes

| Round | Team | Confirm (fresh seed): win rate | vs incumbent |
|---|---|---|---|
| 0 | seed |  |  |
| 1 | Dragalge → Sneasler @ White Herb + Kingambit: Chople Berry → Black Glasses | 69.3 | +6.6 ± 2.6 |

## Rounds

Round 1: 65 singles from `df6d1351f1`. Confirm: incumbent 64.2; Dragalge → Sneasler @ White Herb + Kingambit: Chople Berry → Black Glasses 69.3 (+6.6 ± 2.6); Dragalge → Garchomp @ Life Orb 68.2 (+4.0 ± 2.6); Dragalge → Garchomp @ Life Orb + Primarina: Leftovers → Grassy Seed 66.4 (-1.9 ± 2.6). Adopted.

Round 2: 28 singles from `04c0349d97`. Confirm: incumbent 73.8; Sylveon: Shadow Ball → Yawn + Sneasler: White Herb → Grassy Seed 71.7 (-2.0 ± 2.6). Nothing adopted.

## Finals (fresh seeds, every team on the same games)

| Team | fit (940, search:20) | fit-strong (188, strong) | holdout-holdout-dec (380, search:20) | holdout-ladder-hold (380, search:20) | holdout-strong-ladder-hold (240, strong) | holdout-strong-ladder-gardevoir (240, strong) |
|---|---|---|---|---|---|---|
| seed | 66.7 ± 1.5 | 48.9 ± 3.6 | 64.7 ± 2.5 | 72.4 ± 2.3 | 62.1 ± 3.1 | 68.3 ± 3.0 |
| forge r1: Dragalge → Sneasler @ White Herb + Kingambit: Chople Berry → Black Glasses **(best)** | 69.6 ± 1.5 | 58.5 ± 3.6 | 65.3 ± 2.4 | 73.4 ± 2.3 | 52.9 ± 3.2 | 73.3 ± 2.9 |
| compare: garchomp-z-floette | 71.5 ± 1.5 | 51.6 ± 3.6 | 72.4 ± 2.3 | 55.3 ± 2.6 | 51.2 ± 3.2 | 12.1 ± 2.1 |
| compare: r35-basculeg-chandelu-kingambi | 71.5 ± 1.5 | 53.2 ± 3.6 | 66.1 ± 2.4 | 73.2 ± 2.3 | 60.4 ± 3.2 | 55.4 ± 3.2 |

Fit-list breakdown (search player): seed: gauntlet 67.9, holdout 60.2, holdout-official 79.2, holdout-extra 82.2, ladder-fit 56.1; forge r1: Dragalge → Sneasler @ White Herb + Kingambit: Chople Berry → Black Glasses: gauntlet 63.7, holdout 89.8, holdout-official 53.9, holdout-extra 79.5, ladder-fit 70.4; compare: garchomp-z-floette: gauntlet 74.2, holdout 65.9, holdout-official 75.3, holdout-extra 76.0, ladder-fit 68.0; compare: r35-basculeg-chandelu-kingambi: gauntlet 75.3, holdout 79.5, holdout-official 86.4, holdout-extra 72.6, ladder-fit 60.8

## Best team

```
Staraptor @ Staraptite
Ability: Intimidate
Level: 50
EVs: 29 HP / 1 Atk / 4 SpD / 32 Spe
Jolly Nature
- Close Combat
- Protect
- Brave Bird
- Tailwind

Sylveon @ Sitrus Berry
Ability: Pixilate
Level: 50
EVs: 9 HP / 22 Def / 20 SpA / 15 Spe
Modest Nature
- Hyper Voice
- Protect
- Quick Attack
- Shadow Ball

Basculegion @ Focus Sash
Ability: Adaptability
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Jolly Nature
- Aqua Jet
- Last Respects
- Protect
- Wave Crash

Sneasler @ White Herb
Ability: Unburden
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Adamant Nature
- Dire Claw
- Rock Slide
- Close Combat
- Protect

Kingambit @ Black Glasses
Ability: Defiant
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Sucker Punch
- Protect
- Brick Break
- Kowtow Cleave

Primarina @ Leftovers
Ability: Liquid Voice
Level: 50
EVs: 28 HP / 1 Def / 14 SpA / 23 Spe
Modest Nature
- Hyper Voice
- Moonblast
- Protect
- Calm Mind
```
