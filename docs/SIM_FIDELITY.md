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
| batch 4 | 1 | 200 | 199 | 194 |
| batch 5 | 1 | 200 | 200 | 200 |
| batch 5 | 2 | 197 | 197 | 199 |
| batch 5 | 3 | 198 | 197 | 196 |
| batch 6 | 1 | 200 | 200 | 200 |
| batch 6 | 2 | 200 | 200 | 200 |
| batch 6 | 3 | 200 | 200 | 200 |
| batch 6 | 4 | 199 | 198 | 198 |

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

- Batch 4: Toxic's damage `floor(maxhp/16) * stage`; the Moonlight family, Shore Up, Jungle Healing, Lunar Blessing,
  Life Dew, Heal Pulse and Floral Healing amounts; screens also cut allies' hits; Struggle is typeless; Ally Switch's
  own success counter; Roost's grounding lasts through the Grassy Terrain heal, which skips semi-invulnerable
  Pokémon; side and field conditions end in Showdown's residual sub-order with faint checks between; Ghost Curse
  (volatile, a quarter per turn, random foe when aimed at the own side); partial traps last `random(5, 7)` turns
  (Grip Claw 8); Psych Up; Blaze / Torrent / Overgrow / Swarm; Rivalry (unset genders drawn as Showdown does);
  a move's own onTryHit runs in spreadMoveHit after accuracy and immunity (Psychic Fangs doesn't break screens on an
  immune target); Knock Off removes the item even when the user fainted on contact; Steel Roller clears the terrain;
  Unburden ends on switching out.
- Batch 5: Disable stops a move mid-charge; Clangorous Soul's cost (`maxhp * 33 / 100`, after the boosts); Baton
  Pass passes boosts and the copyable volatiles; Perish Song's per-Pokémon TryHit (Good as Gold, Soundproof,
  semi-invulnerable); Imprison stops a foe's move at BeforeMove; hits on a Substitute apply recoil and drain on the
  sub's damage (capped at its HP) and log its end. Speed: the residual handler list and `speed_sort`'s tie buffer are
  on the stack, `update_items` returns early for items it doesn't handle, and the `*_or_none` id lookups (a mutex
  and a hash map per call) are plain id fields now; instruction count per turn is back to the baseline's.
- Batch 6: Armor Tail / Queenly Majesty / Dazzling ignore 'all' moves but Perish Song, and check the target after
  redirection; weather chip damage is followed by an Update (Sitrus Berry); freeze thaws on a defrost move (user),
  a damaging Fire move and Scald-likes (target); Follow Me / Rage Powder / Lightning Rod / Storm Drain: the fastest
  holder (by action speed) wins, and the priority-1 moves beat the abilities; White Herb only on switch-ins, Mega
  Evolution, after each move and at residual (no Update); Helping Hand reaches a semi-invulnerable ally, and Fly /
  Dig / Dive let their usual moves through (Earthquake into Dig and Surf into Dive doubled); a move whose user
  fainted or left is skipped without the queue re-sort (Showdown's `runAction` returns early); Flash Fire makes the
  rest of the move unmissable (`move.accuracy = true`).

## Known remaining mismatches

See the per-step reports of the last run; categories are listed in the table history above.
