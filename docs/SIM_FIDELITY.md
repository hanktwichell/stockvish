# Simulator fidelity against Showdown

Measured with `tools/difftest.sh 200 SEED` (Showdown at the commit in `tools/extract_dex.js`'s run,
format `gen9championsvgc2026regmd`): number of the 200 random games identical to Showdown to the end, per fixed RNG
value f.

| version | seed | f=0 | f=0.5 | f=0.999 |
|---|---|---|---|---|
| baseline (78de053) | 1 | 146 | 127 | 106 |
| batch 1 | 1 | 150 | 140 | 140 |
| batch 2 | 1 | 182 | 165 | 161 |
| batch 3 | 1 | 196 | 172 | 172 |

## Fixed so far

- Batch 1: boosts as Showdown's `boost()` (fails with no foe left, Contrary/Simple, TryBoost blockers, Mirror Armor,
  Defiant/Competitive per stat lowered, Intimidate's blockers, Guard Dog, Rattled, Adrenaline Orb); Follow Me / Rage
  Powder / Lightning Rod / Storm Drain also catch moves aimed at an ally; Good as Gold blocks allies' status moves;
  `selfBoost` moves (Clanging Scales, Scale Shot); the leads' `activeTurns` counts turn 1 (Speed Boost); the switch-in
  field event in Showdown's order (priority, speed with Trick Room and tie shuffle, then hazards/ability/item);
  Toxic Spikes.
- Batch 2: residual handlers resolve faints after each one and sort by action speed (Trick Room); Air Balloon pops
  and Seed Sower / Sand Spit / Toxic Debris / Cursed Body fire even when the hit knocks the holder out; boosts check
  the foe side's unfainted Pokémon (self-drops on the last KO); Stance Change; Champions' hit loop (faints resolved
  before recoil with the win deferred, AfterMoveSecondary not suppressed by Sheer Force, Emergency Exit after
  damage, recoil, Life Orb and residual); Roar / Dragon Tail / Red Card drag at the end of the action (Showdown's
  forceSwitchFlag, random pick in `side.pokemon` order); Dragon Tail / Circle Throw; Life Orb and Shell Bell by the
  move's total damage; the win is checked after every action. Difftest tool: both sides' requests are read before
  either choice (the last choice runs the turn on).
- Batch 3: moves stopped by Protect-likes don't count as failed (Stomping Tantrum; Showdown's NOT_FAIL); secondaries
  roll for a target the hit knocked out (Ancient Power's self-boost); Flower Veil on boosts; Disguise (Mimikyu-Busted);
  move priority recomputed whenever the queue is re-sorted (Grassy Glide after the terrain changes); Follow Me / Rage
  Powder work without an ally; Ally Switch moves queued actions and `side.pokemon` with the Pokémon; Clear Smog;
  Glaive Rush's drawback ends at the user's next move; Perish Song's count ending skips the residual faint check;
  Magic Bounce / Magic Coat bounce the move (also side moves).

## Known remaining mismatches

See the per-step reports of the last run; categories are listed in the table history above.
