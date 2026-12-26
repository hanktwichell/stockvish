# Forge run: weather-dual

Seed team: `/tmp/claude-0/s/329895211844/scratchpad/wxf/weather-dual.txt`. Search budget 9000 games; used 8888 in the search and 2320 in the finals.

## Adopted changes

| Round | Team | Confirm (fresh seed): win rate | vs incumbent |
|---|---|---|---|
| 0 | seed |  |  |
| 1 | Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum + Charizard set: Charizardite Y, Heat Wave / Protect / Scorching Sands / Weather Ball | 52.9 | +4.9 ± 2.8 |

## Rounds

Round 1: 20 singles from `8c3bcb705e`. Confirm: incumbent 50.2; Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum + Charizard set: Charizardite Y, Heat Wave / Protect / Scorching Sands / Weather Ball 52.9 (+4.9 ± 2.8); Garchomp: Stomping Tantrum → Earthquake + Archaludon set: Assault Vest, Dragon Pulse / Electro Shot / Flash Cannon / Snarl 51.9 (+4.8 ± 2.8); Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum 55.0 (+3.4 ± 2.8). Adopted.

## Finals (fresh seeds, every team on the same games)

| Team | fit (400, search:20:hp=0.9:max:p=48:te=5) | fit-strong (200, strong) | holdout-holdout-dec (200, search:20:hp=0.9:max:p=48:te=5) | holdout-holdout-official (200, search:20:hp=0.9:max:p=48:te=5) | holdout-strong-holdout-official (160, strong) |
|---|---|---|---|---|---|
| seed **(best)** | 46.3 ± 2.5 | 49.5 ± 3.5 | 55.5 ± 3.5 | 63.5 ± 3.4 | 55.6 ± 3.9 |
| forge r1: Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum + Charizard set: Charizardite Y, Heat Wave / Protect / Scorching Sands / Weather Ball | 56.8 ± 2.5 | 49.0 ± 3.5 | 55.5 ± 3.5 | 45.0 ± 3.5 | 48.1 ± 4.0 |

Fit-list breakdown (search player): seed: ladder-field 46.3; forge r1: Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum + Charizard set: Charizardite Y, Heat Wave / Protect / Scorching Sands / Weather Ball: ladder-field 56.8

## Do the held-out lists agree?

- forge r1: Garchomp set: Choice Scarf, Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum + Charizard set: Charizardite Y, Heat Wave / Protect / Scorching Sands / Weather Ball: **no**, so it cannot be the best team (mean of the held-out sets -8.7 ± 2.8 vs the seed)

## Best team

```
Archaludon @ Leftovers
Ability: Stamina
Level: 50
EVs: 32 HP / 1 Def / 2 SpA / 20 SpD / 11 Spe
Calm Nature
- Protect
- Electro Shot
- Dragon Pulse
- Snarl

Charizard @ Charizardite Y
Ability: Blaze
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Modest Nature
- Weather Ball
- Heat Wave
- Solar Beam
- Protect

Farigiraf @ Sitrus Berry
Ability: Armor Tail
Level: 50
EVs: 29 HP / 14 Def / 23 SpD
Calm Nature
- Psychic
- Trick Room
- Protect
- Helping Hand

Garchomp @ Haban Berry
Ability: Rough Skin
Level: 50
EVs: 2 HP / 32 Atk / 32 Spe
Adamant Nature
- Stomping Tantrum
- Rock Slide
- Dragon Claw
- Protect

Golisopod @ Golisopite
Ability: Emergency Exit
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Protect
- Sucker Punch
- Leech Life
- Iron Head

Pelipper @ Focus Sash
Ability: Drizzle
Level: 50
EVs: 31 HP / 1 Def / 5 SpA / 18 SpD / 11 Spe
Modest Nature
- Hurricane
- Tailwind
- Weather Ball
- Wide Guard
```
