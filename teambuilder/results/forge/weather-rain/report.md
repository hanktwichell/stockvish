# Forge run: weather-rain

Seed team: `/tmp/claude-0/s/329895211844/scratchpad/wxf/weather-rain.txt`. Search budget 9000 games; used 8960 in the search and 2320 in the finals.

## Adopted changes

| Round | Team | Confirm (fresh seed): win rate | vs incumbent |
|---|---|---|---|
| 0 | seed |  |  |
| 1 | Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Raichu: Feint → Protect | 59.6 | +5.1 ± 2.7 |

## Rounds

Round 1: 19 singles from `b5d77829b5`. Confirm: incumbent 54.0; Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Raichu: Feint → Protect 59.6 (+5.1 ± 2.7); Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Basculegion set: Choice Scarf, Aqua Jet / Flip Turn / Last Respects / Wave Crash 59.6 (+3.1 ± 2.7); Basculegion: Flip Turn → Protect + Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 56.7 (+0.1 ± 2.7). Adopted.

## Finals (fresh seeds, every team on the same games)

| Team | fit (400, search:20:hp=0.9:max:p=48:te=5) | fit-strong (200, strong) | holdout-holdout-dec (200, search:20:hp=0.9:max:p=48:te=5) | holdout-holdout-official (200, search:20:hp=0.9:max:p=48:te=5) | holdout-strong-holdout-official (160, strong) |
|---|---|---|---|---|---|
| seed | 56.0 ± 2.5 | 60.0 ± 3.5 | 54.5 ± 3.5 | 52.0 ± 3.5 | 45.6 ± 3.9 |
| forge r1: Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Raichu: Feint → Protect **(best)** | 59.8 ± 2.5 | 56.5 ± 3.5 | 56.5 ± 3.5 | 50.5 ± 3.5 | 48.1 ± 4.0 |

Fit-list breakdown (search player): seed: ladder-field 56.0; forge r1: Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Raichu: Feint → Protect: ladder-field 59.8

## Do the held-out lists agree?

- forge r1: Pelipper: Bold:31/0/0/0/25/10 → Modest:31/0/1/5/18/11 + Raichu: Feint → Protect: yes (mean of the held-out sets +1.0 ± 2.6 vs the seed)

## Best team

```
Archaludon @ Assault Vest
Ability: Stamina
Level: 50
EVs: 31 HP / 1 Def / 5 SpA / 29 SpD
Bold Nature
- Aura Sphere
- Dragon Pulse
- Electro Shot
- Snarl

Basculegion @ Choice Band
Ability: Swift Swim
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Jolly Nature
- Aqua Jet
- Flip Turn
- Last Respects
- Wave Crash

Farigiraf @ Sitrus Berry
Ability: Armor Tail
Level: 50
EVs: 29 HP / 14 Def / 23 SpD
Calm Nature
- Psychic
- Trick Room
- Protect
- Helping Hand

Golisopod @ Golisopite
Ability: Emergency Exit
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Protect
- Sucker Punch
- Leech Life
- Iron Head

Pelipper @ Damp Rock
Ability: Drizzle
Level: 50
EVs: 31 HP / 1 Def / 5 SpA / 18 SpD / 11 Spe
Modest Nature
- Weather Ball
- Hurricane
- Helping Hand
- Wide Guard

Raichu @ Raichunite X
Ability: Lightning Rod
Level: 50
EVs: 2 HP / 32 Atk / 32 Spe
Jolly Nature
- Volt Tackle
- Volt Switch
- Fake Out
- Protect
```
