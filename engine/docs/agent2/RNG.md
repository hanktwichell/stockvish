# Showdown's random numbers in Gen 9 Champions (Reg M-D)

What Showdown asks its PRNG for, from where, and what the differential-test RNG modes of `harness/difftest.js`
return, so that agent 1's simulator can mirror it. Showdown checkout `6b6a5c7`; line numbers are in its `.ts`
sources.

## The PRNG interface

`Battle` holds one `prng` (`sim/prng.ts`). Everything random goes through four methods:

| method | Showdown's definition |
|---|---|
| `random()` | a real in [0, 1) |
| `random(n)` | an integer in [0, n) (n floored) |
| `random(m, n)` | an integer in [m, n) (both floored) |
| `randomChance(num, den)` | `random(den) < num` |
| `sample(items)` | `items[random(items.length)]` (throws on an empty array) |
| `shuffle(items, start, end)` | Fisher-Yates on `items[start..end)`: for `i` from `start` to `end - 2`, swap `i` with `random(i, end)` |

`Battle.random`, `Battle.randomChance` and `Battle.sample` (`sim/battle.ts:357-368`) pass straight through
(`randomChance` first returns `battle.forceRandomChance` when a test has set it). `shuffle` is only called by
`Battle.speedSort` (`sim/battle.ts:471`) for runs of equal priority and speed. Nothing in this format calls
`random()` without arguments.

## The fixed modes

`harness/difftest.js` replaces `battle.prng` before the battle is created (the `prng` option of `new Battle`), so
every call above, team creation included, goes through it:

- `random()` = f, `random(n)` = floor(f·n), `random(m, n)` = m + floor(f·(n − m))
- `randomChance(num, den)` = `random(den) < num`, `sample(a)` = `a[random(a.length)]`
- `shuffle` = no-op (speed ties keep the order `speedSort` found them in). `--shuffle fy` keeps Showdown's
  Fisher-Yates driven by the fixed `random`, which is what `src/sim/mod.rs` `speed_sort` does today (it never asks
  `Rng::shuffles()`). The two agree at f = 0, where every `random(i, end)` is `i`.

With a fixed f every call is a function of its arguments alone. The order and the number of calls do not matter;
only which calls are made and with which ranges. That is why the tables below list ranges.

What the common calls give:

| call | f = 0 | f = 0.5 | f = 0.999 |
|---|---|---|---|
| damage roll: 100 − random(16) % | 100 | 92 | 85 |
| crit, stage 0: randomChance(1, 24) | true | false | false |
| crit, stage 1: randomChance(1, 8) | true | false | false |
| crit, stage 2: randomChance(1, 2) | true | false | false |
| accuracy 100: randomChance(100, 100) | true | true | true |
| accuracy 95 / 90 / 80 / 70 / 50 | hit / hit / hit / hit / hit | hit / hit / hit / hit / miss | miss / miss / miss / miss / miss |
| secondary 10% / 20% / 30% / 50% / 100%: random(100) < chance | yes / yes / yes / yes / yes | no / no / no / no / yes | no / no / no / no / yes |
| full paralysis (Champions): randomChance(1, 8) | true | false | false |
| sleep turns (Champions): sample([2, 3, 3]) | 2 | 3 | 3 |
| thaw (Champions): randomChance(1, 4) | true | false | false |
| confusion turns: random(2, 6) | 2 | 4 | 5 |
| confusion self-hit: randomChance(33, 100) | true | false | false |
| Protect after 1 success: randomChance(1, 3) | true | false | false |
| contact abilities (Flame Body, Static...): randomChance(3, 10) | true | false | false |
| 2-5 hit moves: sample(7×2, 7×3, 3×4, 3×5) | 2 | 3 | 5 |
| Outrage-style lock length: random(2, 4) | 2 | 3 | 3 |
| binding (Infestation...) turns: random(5, 7) | 5 | 6 | 6 |
| random foe of two: sample([a, b]) | first | second | second |
| missing gender: sample([M, F]) | M | F | F |
| Dire Claw (Champions): sample([psn, par, slp]) | psn | par | slp |
| queue insert among k = 2 / 3 ties: random(i, i + k) | i / i | i + 1 / i + 1 | i + 1 / i + 2 |

## Where the calls come from

Counted with `node harness/difftest.js --calls 300 --md`: every PRNG call in 300 games, grouped by the first
frame outside the PRNG, with the ranges asked for and the caller. Two runs: heuristic players with Showdown's
real PRNG on the 61 real teams (23,890 calls, 18 sites), and random-choice players at f = 0.5 on the generated
teams (31,449 calls, 21 sites; random players use more odd moves).

Heuristic players, real PRNG, `teams/real/`:

| calls | method | site | arguments (count) | called from |
|---:|---|---|---|---|
| 5601 | shuffle | `sim/battle.ts:471 Battle.speedSort` | `(2, 4) of 4` 1759, `(1, 3) of 4` 1352, `(0, 2) of 4` 858, `(1, 3) of 3` 394, ... | `sim/battle.ts:483 Battle.eachEvent`, `sim/battle-queue.ts:426 BattleQueue.sort` |
| 4058 | randomChance | `sim/battle-actions.ts:1699 BattleActions.getDamage` (crit) | `(1, 24)` 4046, `(1, 8)` 12 | `sim/battle-actions.ts:1215 BattleActions.getSpreadDamage` |
| 4058 | random | `sim/battle.ts:2426 Battle.randomizer` (damage roll) | `(16)` 4058 | `data/mods/champions/scripts.ts:399 BattleActions.modifyDamage` |
| 4004 | sample | `data/mods/champions/scripts.ts:132 Battle.getRandomTarget` | two living foes | `data/mods/champions/scripts.ts:96 Battle.getTarget` |
| 3927 | randomChance | `sim/battle-actions.ts:804 BattleActions.hitStepAccuracy` | `(100, 100)` 3126, `(95, 100)` 336, `(90, 100)` 321, `(80, 100)` 66, ... | `sim/battle-actions.ts:669 BattleActions.trySpreadMoveHit` |
| 1614 | random | `sim/battle-actions.ts:1403 BattleActions.secondaries` | `(100)` 1614 | `data/mods/champions/scripts.ts:561 BattleActions.spreadMoveHit` |
| 416 | random | `sim/battle-actions.ts:1385 BattleActions.selfDrops` | `(100)` 416 | `data/mods/champions/scripts.ts:558 BattleActions.spreadMoveHit` |
| 130 | random | `sim/battle-queue.ts:406 BattleQueue.insertChoice` | `(1, 3)` 62, `(0, 2)` 54, `(2, 4)` 14 | `sim/battle-actions.ts:211 BattleActions.switchIn` |
| 25 | randomChance | `data/abilities.ts:3375` Poison Touch `onSourceDamagingHit` | `(3, 10)` 25 | `sim/battle.ts:921 Battle.runEvent` |
| 11 | randomChance | `data/abilities.ts:1320` Flame Body `onDamagingHit` | `(3, 10)` 11 | `sim/battle.ts:921 Battle.runEvent` |
| 11 | sample | `data/mods/champions/moves.ts:211` Dire Claw `onHit` | `[psn,par,slp]` 11 | `sim/battle.ts:658 Battle.singleEvent` |
| 11 | sample | `data/mods/champions/conditions.ts:23` sleep `onStart` | `[2,3,3]` 11 | `sim/battle.ts:658 Battle.singleEvent` |
| 9 | sample | `data/abilities.ts:5154` Trace `onUpdate` | the foes with a traceable ability | `sim/battle.ts:658 Battle.singleEvent` |
| 6 | randomChance | `data/mods/champions/conditions.ts:5` paralysis `onBeforeMove` | `(1, 8)` 6 | `sim/battle.ts:921 Battle.runEvent` |
| 4 | randomChance | `data/abilities.ts:788` Cursed Body `onDamagingHit` | `(3, 10)` 4 | `sim/battle.ts:921 Battle.runEvent` |
| 3 | random | `data/conditions.ts:227` partiallytrapped `durationCallback` | `(5, 7)` 3 | `sim/pokemon.ts:2030 Pokemon.addVolatile` |
| 1 | randomChance | `data/mods/champions/conditions.ts:49` freeze `onBeforeMove` | `(1, 4)` 1 | `sim/battle.ts:921 Battle.runEvent` |
| 1 | randomChance | `data/conditions.ts:456` stall (Protect) `onStallMove` | `(1, 3)` 1 | `sim/battle.ts:921 Battle.runEvent` |

Random players, f = 0.5, `teams/generated/`. These sites did not appear above:

| calls | method | site | arguments (count) | called from |
|---:|---|---|---|---|
| 96 | randomChance | `data/conditions.ts:456` stall (Protect) `onStallMove` | `(1, 3)` 96 | `sim/battle.ts:921 Battle.runEvent` |
| 60 | sample | `data/mods/champions/conditions.ts:23` sleep `onStart` | `[2,3,3]` 60 | `sim/battle.ts:658 Battle.singleEvent` |
| 21 | randomChance | `data/abilities.ts:788` Cursed Body `onDamagingHit` | `(3, 10)` 21 | `sim/battle.ts:921 Battle.runEvent` |
| 14 | sample | `sim/battle.ts:1602 Battle.getRandomSwitchable` | the bench Pokémon that can come in | `sim/battle-actions.ts:217 BattleActions.dragIn` (Roar, Whirlwind, Dragon Tail, Circle Throw, Red Card) |
| 12 | randomChance | `data/mods/champions/scripts.ts:681 BattleActions.hitStepMoveHitLoop` | `(90, 100)` 12 | per-hit accuracy of multi-accuracy moves (Triple Axel, Population Bomb) |
| 4 | sample | `data/mods/champions/scripts.ts:613 BattleActions.hitStepMoveHitLoop` | `[2,2,2,2,2,2,2,3,3,3,3,3,3,3,4,4,4,5,5,5]` 4 | 2-5 hit moves |
| 1 | randomChance | `data/moves.ts:343` Ally Switch `onRestart` | `(1, 3)` 1 | `sim/battle.ts:658 Battle.singleEvent` |
| 1 | sample | `data/mods/champions/scripts.ts:116 Battle.getRandomTarget` | the adjacent ally | `sim/battle-queue.ts:269 BattleQueue.resolveAction` |

The crit check also showed `(1, 2)` (stage 2) and the damage roll `(16)` from confusion self-hits
(`sim/battle-actions.ts:1918`).

### Calls that change nothing but still use a number

They matter only for a seeded game (they move the stream), not for the fixed modes:

- **Accuracy 100**: `randomChance(100, 100)` for every move whose accuracy is a number (most attacks); only
  `accuracy: true` moves skip it.
- **Secondaries**: `random(100)` for each `secondaries` entry and for `self` effects (`selfDrops`), even when the
  chance is 100 or absent.
- **The target of a spread move**: Champions' `getTarget` (`data/mods/champions/scripts.ts:60-96`) returns the chosen
  target only for single-target moves whose target is valid. Every spread move (Heat Wave, Rock Slide,
  Earthquake, Dazzling Gleam...) falls through to `getRandomTarget`. In doubles (`activePerHalf` is 2) that is
  `sample(pokemon.side.foes())`, the living foes excluding a commanding Tatsugiri. It picks the target the
  protocol names; the move still hits all its targets.

### Calls that change the outcome and are easy to miss

- **Retargeting**: a single-target move whose chosen foe has fainted (or is a commanding Tatsugiri) goes to
  `sample(foes)` over the living foes, so `foes[floor(f·len)]` in the fixed modes (the second foe at f ≥ 0.5 when
  both are alive). A move aimed at a fainted ally does not retarget. `randomNormal` moves (Outrage, Thrash, Petal
  Dance...) always sample.
- **Speed ties**: `speedSort` is a selection sort. For each position it collects the indexes of every remaining
  element that compares equal-best (in list order), moves them to the front in that order, then
  `shuffle(list, sorted, sorted + k)`. So the no-op mode keeps list order. The lists are: the action queue
  (`BattleQueue.sort`, in the order the actions were added); `eachEvent` over `getAllActive()` (p1a, p1b, p2a,
  p2b) for residuals and switch-in abilities; and `fieldEvent` / `findEventHandlers` handler lists. A switch-in
  (U-turn, a replacement after a faint) is put among the queued actions of equal priority and speed with
  `random(first, last + 1)` (`sim/battle-queue.ts:406`).
- **Gender**: a set without a gender gets `sample(['M', 'F'])` when the Pokémon is created (`sim/pokemon.ts:361`),
  before team preview, unless the species has a fixed gender. `harness/difftest.js` gives every set a gender first
  (the species' own, else M) unless the spec says `keepGenders`; `--trace` keeps the teams as written, like
  `tools/difftest.js`.
- **Champions overrides** of the base game: paralysis 1/8 (`data/mods/champions/conditions.ts:5`), sleep
  `sample([2, 3, 3])` turns (line 23), freeze thaws after 3 turns or with 1/4 per turn (line 49), Dire Claw
  `sample(['psn', 'par', 'slp'])` (`data/mods/champions/moves.ts:211`), Healer 1/2 (`data/mods/champions/
  abilities.ts:191`). Champions also has its own copies of `getRandomTarget`, `modifyDamage` (the damage roll) and
  `hitStepMoveHitLoop` (multi-hit counts, per-hit accuracy) in `data/mods/champions/scripts.ts`, with the same calls
  as the base game.

## Every call site

From the sources; "seen" marks sites the two runs above reached. Base-game sites for things not legal in this
format (Dynamax, Z-moves, gen 2-3 Quick Claw rolls, Magnitude, Psywave...) are left out.

| site | what | call | seen |
|---|---|---|---|
| `sim/battle.ts:471` | speed ties in `speedSort` | `shuffle(list, i, i + k)` | yes |
| `sim/battle.ts:1602` | `getRandomSwitchable` (forced switch) | `sample(bench)` | yes |
| `sim/battle.ts:2426` | `randomizer`: damage × (100 − r) / 100 | `random(16)` | yes |
| `sim/battle-actions.ts:804` | accuracy | `randomChance(acc, 100)` | yes |
| `sim/battle-actions.ts:1385` | `selfDrops` | `random(100)` | yes |
| `sim/battle-actions.ts:1403` | `secondaries` | `random(100)` | yes |
| `sim/battle-actions.ts:1699` | crit: stages 0-3 → 1/24, 1/8, 1/2, 1/1 | `randomChance(1, [0, 24, 8, 2, 1][stage])` | yes |
| `sim/battle-actions.ts:1918` | confusion self-hit damage roll | `randomizer` → `random(16)` | yes |
| `sim/battle-queue.ts:406` | `insertChoice` among equal actions | `random(first, last + 1)` | yes |
| `sim/pokemon.ts:361` | gender of a set without one | `sample(['M', 'F'])` | (genders are set) |
| `sim/side.ts:365` | `randomFoe` | `sample(actives)` | no |
| `data/mods/champions/scripts.ts:116, 125, 132` | `getRandomTarget` (ally / adjacent foe / any foe) | `sample(...)` | yes (116, 132) |
| `data/mods/champions/scripts.ts:399` | `modifyDamage` → `randomizer` | `random(16)` | yes |
| `data/mods/champions/scripts.ts:613-624` | hit count: 2-5 hit moves `sample([2×7, 3×7, 4×3, 5×3])`, then Loaded Dice turns a 2 or 3 into `5 - random(2)`; other ranges `random(min, max + 1)`; Population Bomb with Loaded Dice `10 - random(7)` (Skill Link sets 5 before this, no call) | `sample` / `random` | yes (613) |
| `data/mods/champions/scripts.ts:681` | per-hit accuracy (Triple Axel, Population Bomb) | `randomChance(acc, 100)` | yes |
| `data/mods/champions/conditions.ts:5` | paralysis: can't move | `randomChance(1, 8)` | yes |
| `data/mods/champions/conditions.ts:23` | sleep length | `sample([2, 3, 3])` | yes |
| `data/mods/champions/conditions.ts:49` | freeze: thaw | `randomChance(1, 4)` | yes |
| `data/mods/champions/moves.ts:211` | Dire Claw status | `sample(['psn', 'par', 'slp'])` | yes |
| `data/mods/champions/abilities.ts:191` | Healer | `randomChance(1, 2)` | no |
| `data/conditions.ts:174` | confusion length | `random(2, 6)` (Axe Kick: `random(3, 6)`) | no |
| `data/conditions.ts:187` | confusion self-hit | `randomChance(33, 100)` | no |
| `data/conditions.ts:227` | binding length (Infestation, Whirlpool, Sand Tomb...) | `random(5, 7)` | yes |
| `data/conditions.ts:265` | Outrage-style lock length | `random(2, 4)` | no |
| `data/conditions.ts:305` | two-turn move target when none was chosen | `sample(foes)` | no |
| `data/conditions.ts:456` | Protect / Detect / Wide Guard... chain | `randomChance(1, counter)` | yes |
| `data/moves.ts:343` | Ally Switch chain | `randomChance(1, counter)` | yes |
| `data/moves.ts:155, 632, 745, 2842, 5234, 11811, 16240, 16895, 19864` | Acupressure, Assist, Attract, Conversion 2, Fickle Beam (3/10), Metronome, Shell Side Arm tie, Sleep Talk, Tri Attack | `sample` / `randomChance` | no |
| `data/abilities.ts:788, 801, 1164, 1320, 3347, 3375, 4549, 5106` | Cursed Body, Cute Charm, Effect Spore (`random(100)`), Flame Body, Poison Point, Poison Touch, Static, Toxic Chain (3/10 each) | `randomChance(3, 10)` | yes (788, 1320, 3375) |
| `data/abilities.ts:1526, 1805, 2714, 2725, 3271, 3738, 4191, 5154` | Forewarn, Harvest (1/2 outside sun), Moody, Pickup, Quick Draw (3/10), Shed Skin (33/100), Trace | `sample` / `randomChance` | yes (5154) |
| `data/abilities.ts:2482, 2951` | Magician, Neutralizing Gas end | `speedSort` | no |
| `data/items.ts:2273, 5019, 6038` | Focus Band (1/10), Quick Claw (1/5), Starf Berry | `randomChance` / `sample` | no |

Regenerate the counts after a Showdown update:
`node harness/difftest.js --calls 300 --md` (heuristic players, real PRNG) and
`node harness/difftest.js --calls 300 --players random --rng 0.5 --teams teams/generated --md`.
