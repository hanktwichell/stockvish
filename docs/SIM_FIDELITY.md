# Simulator fidelity against Showdown

Measured with `tools/difftest.sh 200 SEED` (Showdown at the commit in `tools/extract_dex.js`'s run,
format `gen9championsvgc2026regmd`): number of the 200 random games identical to Showdown to the end, per fixed RNG
value f.

| version | seed | f=0 | f=0.5 | f=0.999 |
|---|---|---|---|---|
| baseline (78de053) | 1 | 146 | 127 | 106 |
| batch 1 | 1 | 150 | 140 | 140 |

## Fixed so far

- Batch 1: boosts as Showdown's `boost()` (fails with no foe left, Contrary/Simple, TryBoost blockers, Mirror Armor,
  Defiant/Competitive per stat lowered, Intimidate's blockers, Guard Dog, Rattled, Adrenaline Orb); Follow Me / Rage
  Powder / Lightning Rod / Storm Drain also catch moves aimed at an ally; Good as Gold blocks allies' status moves;
  `selfBoost` moves (Clanging Scales, Scale Shot); the leads' `activeTurns` counts turn 1 (Speed Boost); the switch-in
  field event in Showdown's order (priority, speed with Trick Room and tie shuffle, then hazards/ability/item);
  Toxic Spikes.

## Known remaining mismatches

See the per-step reports of the last run; categories are listed in the table history above.
