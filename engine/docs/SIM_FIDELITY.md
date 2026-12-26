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
| batch 7 | 1-8 (each) | 200 | 200 | 200 |
| batch 7, 1000 games | 9 | 1000 | 1000 | 1000 |
| batch 7, 1000 games | 10 | 996 | 999 | 999 |
| batch 8 | 1-8 (each) | 200 | 200 | 200 |
| batch 8, 1000 games | 10 | 1000 | 1000 | 1000 |
| batch 8, 1000 games | 11 | 1000 | 1000 | 1000 |
| batch 9 | 1 | 200 | 200 | 200 |
| batch 10 | 2, 3 | 200 | 200 | 200 |
| batch 11 | 7 | 200 | 200 | 200 |
| batch 12 | 12 | 200 | 200 | 200 |
| batch 13 | 13, 14 | 200 | 200 | 200 |
| batch 14 | 15 | 200 | 200 | 200 |
| batch 15 | 16, 17 | 200 | 200 | 200 |
| batch 16 | 18 | 200 | 200 | 200 |
| batch 17 | 18 | 200 | 200 | 200 |
| batch 18 | 18 | 200 | 200 | 200 |
| batch 19 | 18 | 200 | 200 | 200 |
| batch 20 | 18 | 200 | 200 | 200 |
| batch 21 | 18 | 200 | 200 | 200 |
| batch 22 | 18 | 200 | 200 | 200 |
| batch 23 | 18 | 200 | 200 | 200 |
| batch 24 | 18 | 200 | 200 | 200 |
| batch 25 | 18 | 200 | 200 | 200 |
| batch 26 | 18 | 200 | 200 | 200 |
| batch 27 | 18 | 200 | 200 | 200 |
| batch 28 | 18 | 200 | 200 | 200 |
| batch 29 | 18 | 200 | 200 | 200 |
| batch 30 | 18 | 200 | 200 | 200 |
| batch 31 | 18 | 200 | 200 | 200 |
| batch 32 | 18 | 200 | 200 | 200 |
| batch 33 | 18 | 200 | 200 | 199 |
| batch 34 | 18 | 200 | 200 | 200 |
| batch 35 | 18 | 200 | 200 | 200 |
| batch 36 | 18 | 200 | 200 | 200 |
| batch 37 | 18 | 200 | 200 | 200 |
| batch 38 | 18 | 200 | 200 | 200 |
| batch 39 | 18 | 200 | 200 | 200 |
| batch 40 | 18 | 200 | 200 | 200 |
| batch 41 | 18 | 200 | 200 | 200 |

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

- Batch 7: Destiny Bond ends at the user's next move, and a second one in a row fails; Quash (the action moves to
  the back, order 201) and After You (to the front); Moxie and other KO boosts need a foe left after the faint;
  a slot that passes on a switch request keeps its switch flag and is asked again right after the switch action
  (U-turn beside an Emergency Exit); Champions' Eject Button ignores a U-turn-like switch flag and no longer cancels
  the attacker's switch (both switch); Psychic Noise on a Pokémon already heal-blocked keeps the old count
  (onRestart); redirectors tied on speed go by the older ability state (Showdown's compareRedirectOrder, no random
  tie-break: the Pokémon that switched in, Mega Evolved or changed ability first wins).

- Batch 8: a defrost move thaws its frozen user only once nothing else (flinch, paralysis...) stopped it (frz's
  onModifyMove); Berserk checks after the whole move (onAfterMoveSecondary, also under Sheer Force in Champions) and
  holds the holder's healing berry until then; a Poison type's Toxic hits a semi-invulnerable target; no Mega
  Evolution is offered with Struggle (Showdown's Struggle action drops it); a spread move's damage is worked out for
  every target before any is dealt (a Fairy Aura holder it knocks out still boosts it for the other target); breaking
  a protection (Phantom Force, Feint) ends the stall counter; the switch-in effects of a switch made beside a passing,
  still-flagged slot wait for that slot's switch (one SwitchIn event, as Showdown's queued runSwitch). Cost: about 67.7k
  instructions per random-play turn against the baseline's 65.7k (callgrind, `selfplay ... 1000 7`).

- Batch 9 (the 84 real teams of `teams/real/`, `difftrace TEAMFILE N SEED F` and `tools/difftest.js`): first run on
  the 23 Dec 16-17 teams 246/230/229 of 300 games identical, now 300/300/300 (seed 11), and 400/400/400 on all 84
  teams at seeds 101 and 202 (300/300/300 on `online-2026-12.txt` seed 21, on the Las Vegas teams and on
  `teams/recommended.txt`). Fixed: Facade's doubling (it never applied: the move has an onBasePower, not a power
  callback, and the power function returned early), Venoshock's likewise, and Lash Out's; Beat Up (one hit per
  healthy party member in side order, power 5 + base Attack / 10 of each, the set's species); Double Shock and Burn
  Up (fail without the type, the type becomes '???' after); Tri Attack's 20% burn / paralysis / freeze; Bug Bite and
  Pluck steal and eat the target's berry; Stone Axe and Ceaseless Edge set their hazard on the user's foes' side
  whoever was hit, also when the hit knocks the target out (onAfterHit); Leech Seed drains nothing when the seeder's
  slot is empty; Crush Grip / Wring Out / Hard Press's power formula (4096ths, rounded); Palafin's Zero to Hero;
  Moody; Pain Split; Beak Blast (its charge at priority 107 burns contact attackers); Slow Start.

- Batch 10, from a coverage fuzzer (`tools/fuzz_teams.py N SEED`: random legal teams weighted towards the moves,
  abilities and items no team file uses; `difftrace` now writes each Pokémon's gender, which Attract needs). On 200
  fuzzed games at seed 1, games identical to Showdown went from 35 / 18 / 7 (f = 0 / 0.5 / 0.999) to 141 / 127 / 112,
  with the real teams still at 300/300/300 (`teams/real/*.txt`, seeds 303 to 707) and the generated sample at
  200/200/200. Fixed: Simple (only reachable through Simple Beam) was missing from the dex and crashed the sim;
  Future Sight (its slot condition, the hit two turns later at residual order 3, also from a benched or fainted user,
  whose ability and item are then ignored); Round (the first other Round moves up and doubles); Upper Hand; Snore,
  Sleep Talk (a random usable move) and Rest; Copycat (the battle's last move, set at the end of each action); Soak,
  Corrosive Gas, Defog, Worry Seed curing sleep; Skill Swap / Role Play / Entrainment starting the new ability;
  Thief and Covet; Attract (Showdown's 50% before paralysis, gender, Oblivious / Aroma Veil); Flying Press; Final
  Gambit's faint order; Raging Bull's type per Tauros forme; Last Resort's condition; Dig / Dive under sandstorm;
  Focus Punch (its charge at priority 107, lost to a damaging hit, no flinch); Belch (selectable in Champions, fails
  without a berry eaten); Barb Barrage; Cud Chew; Parental Bond (Mega Kangaskhan: a second hit at a quarter, not for
  spread hits); Mirror Herb (copies foes' raises, used after the move, a switch-in, a Mega Evolution or at residual
  29); Imposter / Transform (species, stats, types, moves at 5 PP, boosts, crit volatiles, the copied ability's
  start, all undone on switching out); Power Split, Guard Split, Speed Swap, Power Swap, Guard Swap, Heart Swap and
  Power Trick (stored stats, recalculated on switching out); Payback (doubles unless the target will still move or
  just switched in); Stockpile's raises and their removal, Spit Up and Swallow; Acupressure.
- Batch 11, the fuzz again: 141 / 127 / 112 to 154 / 134 / 173 of 200 at seed 1, the real teams 300/300/300 at seeds
  808, 909 and 1010, the generated sample 200/200/200 at seed 7, and a new Outrage-lock team file
  (`teams/test/outrage_locks.txt`) 100/100/100 at seed 5. Fixed, among them some that real teams meet: an
  Outrage / Thrash / Raging Fury lock stopped by a flinch, paralysis, confusion or Protect now ends as Showdown's
  `lockedmove` does (at the end of that turn, confusing only on what was its last turn; it used to end at once with
  no confusion), Mega Eelektross's Eelevate gives Ground immunity like Levitate, Poison Touch is blocked by Shield
  Dust and Covert Cloak and still works from an attacker that Rocky Helmet just brought to 0 HP, a hit on a
  Substitute still rolls the move's secondaries and applies their self effects (Trailblaze's Speed), Shield Dust and
  Covert Cloak drop the other secondaries before they are rolled, and Yawn is blocked by Sweet Veil (also an ally's),
  Flower Veil, Insomnia, Vital Spirit, Purifying Salt, Leaf Guard in sun, Electric Terrain and Safeguard. And the
  rare ones: Counter, Mirror Coat, Metal Burst and Comeuppance (twice / 1.5 times the last hit, at its user's slot);
  one-hit KO moves (Sheer Cold, Horn Drill, Fissure, Guillotine: 30% (20% for a non-Ice Sheer Cold user), immune
  Ice types and higher levels, Sturdy, damage = max HP); Trick-or-Treat and Forest's Curse (a third type, cleared by
  any type change); Belly Drum as a +12 boost (Contrary, Simple and Mirror Herb see it); Opportunist; Harvest; Magnet
  Rise (removed by Smack Down); Fell Stinger; Aftermath (not under Damp); Ice Spinner clearing the terrain; Normal
  Gem; Block / Mean Look / Spider Web; Steel Beam's recoil and High Jump Kick's crash on a miss; Supersweet Syrup;
  Attract ending when its source leaves; Forecast; Pickpocket; Uproar (three turns, wakes and keeps everyone awake);
  Role Play / Entrainment / Worry Seed / Simple Beam failing on the abilities they can't copy or replace; a win by
  Future Sight's hit; Thief taking an item only when its user holds none (not just one Klutz or Magic Room hides).
- Batch 12, the fuzz again, now with each move's PP in the compared state: 184 / 173 / 175 of 200 at seed 1 (from
  154 / 134 / 173 without the PP check), the real teams 300/300/300 at seeds 1111 and 1212, the generated sample
  200/200/200 at seeds 11 and 12, the Outrage teams 100/100/100 at seeds 6 and 7. Fixed, among them some that real
  teams meet: Pressure was missing (one more PP for each foe with Pressure among the move's targets; foes for
  field moves and Spikes / Stealth Rock / Toxic Spikes / Imprison / Snatch, none for a foe-side move, none on a
  locked turn of Outrage, Uproar or a charge move; a move called by Sleep Talk or Copycat takes it from the caller),
  a move left at 0 PP after being chosen gives `cant nopp`, Ingrain traps its user, Safeguard also blocks an ally's
  status moves, Liquid Ooze and Big Root apply to every drain (moves, Strength Sap, Leech Seed), a non-Ghost's Curse
  takes no target in the request (and Heal Block keeps Pollen Puff off the ally). And the rare ones: Spite (4 PP);
  Recycle; Costar; Hunger Switch (Morpeko's forme each turn, Aura Wheel Dark when Hangry); Supercell Slam's crash;
  Color Change; Surge Surfer; Supreme Overlord; Screen Cleaner; Curious Medicine; Merciless; Stakeout; Long Reach;
  Stench; Innards Out; Mummy; Cheek Pouch.
- Batch 13, the fuzz again: 184 / 173 / 175 to 193 / 192 / 185 of 200 at seed 1, the real teams 300/300/300 at
  seeds 1313 and 1414, the generated sample 200/200/200 at seeds 13 and 14, the Outrage teams 100/100/100 at seed 8.
  Fixed, among them some that real teams meet: a move stopped before it runs (a confusion self-hit, paralysis,
  flinch) now gets the action's closing Update, so a Sitrus Berry eats at once (it waited for the next action); a
  Smack Down or Thousand Arrows hit pulls down a Pokémon in the air from Fly or Bounce and cancels its attack; Chilly
  Reception switches its user out (also when the snow is already up); No Retreat traps its user and fails when used
  again; Stomping Tantrum and Temper Flare don't double after a recharge turn (`cant recharge` leaves Showdown's
  moveThisTurnResult null). And the rare ones: the Metronome item's consecutive-use boost; Mimicry (the terrain's
  type, back to the species' with no terrain); Reflect Type; Transform as a move; Stuff Cheeks (eats the berry, +2
  Defense, unusable without a berry); Battle Bond (+1 Attack, Sp. Atk and Speed once, after a KO); Axe Kick's crash.
- Batch 14: 193 / 192 / 185 to 197 / 192 / 182 of 200 at fuzz seed 1 (the f=0.999 count falls as games run longer
  and meet rarer cases), the real teams 300/300/300 at seeds 1515, 1616 and 1717, the generated sample 200/200/200 at
  seed 15, the Outrage teams 100/100/100 at seed 9. Two came from the real teams: an Emergency Exit at the end of a
  turn while another Pokémon has fainted now asks for both switches in one request (Showdown's checkFainted joins
  them), and Trace copies only an ability it may take (not Commander, Trace, Illusion and the other `notrace` ones),
  picking among the foes that have one, and keeps looking on each Update while none does. The rest: Receiver;
  Healing Wish and Lunar Dance wait in the slot for the switch-in (and fail with nothing to switch in); Disguise takes
  a confusion self-hit; the Leppa Berry; Imprison, Torment, Heal Block, Aqua Ring, Dragon Cheer, Syrup Bomb, Ingrain
  and Tar Shot fail when already in place (Psychic Noise's Heal Block keeps its count).
- Batch 15: fuzz seed 1 from 197 / 192 / 182 to 200 / 200 / 197 of 200; the real teams 300/300/300 at seeds 1111,
  1212, 1818 and 1919, the generated sample 200/200/200 at seeds 16 and 17, the Outrage teams 100/100/100 at seed 10.
  Fixed: Charge lasts until the next Electric move (it ended each turn), and a missed one ends it too; the Metronome
  item's count is gone for good once a move is used while the item doesn't work (Magic Room); a grounded Flying type
  (Smack Down, Gravity) is hit by Ground moves; Gravity pulls down a Pokémon in Fly or Bounce and cancels the attack;
  Lightning Rod, Volt Absorb, Motor Drive, Storm Drain and Water Absorb take status moves of their type too (Eerie
  Impulse, Soak); Growth gives +2 in sun; Body Press under Wonder Room (Def with Sp. Def's boosts); Analytic ignores a
  Pokémon that fainted before its turn; Uproar wakes sleepers only when it hits; Endure still holds against a Future
  Sight landing at the end of the turn; Axe Kick's confusion lasts at least 3 turns; Toxic's counter rises under Magic
  Guard and Poison Heal; Sheer Force's Life Orb exemption needs the ability still there after the hit (Mummy); a
  Coaching aimed at its own slot after an Ally Switch has no target; Sticky Hold lets a fainted holder's item go
  (Thief, Pickpocket after a recoil KO), stops Knock Off and makes its holder immune to Trick. Added: Damp, Aroma
  Veil, Plus and Minus. The test driver now finds the original Pokémon by its set before its species (a Ditto
  transformed into a teammate's species was compared with it), and gives a target to a Struggle forced by Imprison's
  hidden disable (Showdown asks for one before it makes the Pokémon Struggle).
- Batch 16: a second coverage-fuzz seed (fuzz seed 2: 200 random sets of rarely played moves, abilities and items)
  from 187 / 183 / 189 to 200 / 200 / 200 of 200. Added: Symbiosis (also after a popped Air Balloon and a Fling),
  Conversion 2 (a random type, in type-chart order, that resists the target's last move as it was used), Lock-On (its
  user's moves at the target can't miss next turn, even into Fly or Dig), Tangled Feet, Cheek Pouch on every berry
  its holder eats (it ran only for Bug Bite), Magnetic Flux and Gear Up, Shed Tail, Tidy Up, Fickle Beam's double
  power, Shell Side Arm's physical / special choice, Cute Charm, Champions' Stalwart getting past a Substitute.
  Fixed: Insomnia, Vital Spirit, Limber, Water Veil, Immunity, Magma Armor and the other curing abilities clear their
  status on any Update (after Skill Swap, Trace, Receiver...), Own Tempo clears confusion and Oblivious Attract and
  Taunt; Mega Sol makes its holder's moves act in sun everywhere Showdown asks the move's weather (Weather Ball's
  power, Solar Beam, Thunder and Hurricane accuracy, Growth, Synthesis, Leaf Guard), not just Weather Ball's type and
  the damage modifier; Smack Down and Thousand Arrows only ground a Pokémon in the air (a grounded one could still use
  Magnet Rise after it); Substitute and Shed Tail end partial trapping; Skill Swap fails on abilities that can't be
  swapped (Hunger Switch...) and against Ability Shield; a charged two-turn move aimed at its user's own position
  after an Ally Switch goes at a random foe (it failed); confusion self-hits under Wonder Room use Sp. Def; Download
  under Wonder Room; Round's own check runs after the no-target check; an Iron Ball makes a Ground move neutral on a
  Flying type; a status move whose boosts fail still applies its status or volatile (Swagger whose confusion fails
  still counts); a Receiver that knocks out its own ally gets Moxie's boost from the ability it takes over; a
  fainted Pokémon whose action is still queued is sorted by its speed with only Tailwind (its item, ability and
  paralysis no longer count).
- Batch 17: a third coverage-fuzz seed (fuzz seed 3) brought to 200 / 200 / 200 of 200, with fuzz seeds
  1 and 2, the real teams at seeds 2020 and 2121, the Outrage teams and the generated sample at seed 18 still all
  identical. Added: Magician (steals from the hit targets in speed order after the move; Sticky Hold stops it),
  Jaw Lock (traps both while the other stays), Magic Powder, Electrify, Infernal Parade's double power on a statused
  target (Hex's too against Comatose). Fixed: Anger Point is a real +12 boost (Mirror Herb copies it); Mental Herb
  cures Attract; Rapid Spin and Mortal Spin end Leech Seed and partial trapping (not under Sheer Force); Moxie and
  Battle Bond count only foes still standing after the faint; a Ground move hits a Pokémon in Fly through No Guard or
  Lock-On (Showdown's isGrounded ignores Fly); Sticky Hold keeps the berry from Bug Bite and Pluck; Flower Veil stops
  only status from another Pokémon (not Rest, not Yawn's sleep); switching out resets the last move's result
  (Stomping Tantrum, Temper Flare); Helping Hand lasts until after Future Sight lands, so it boosts a Future Sight its
  holder lands that turn; an uproar goes on whichever move is chosen (also one Copycat called) and takes no PP; a
  second Minimize adds nothing, so Minimize at +6 evasion fails (Temper Flare doubles next turn); a multi-hit move
  called by Sleep Talk keeps hitting while its user sleeps; a Metronome item that comes in under Magic Room or Klutz
  never starts counting.
- Batch 18: a fourth coverage-fuzz seed (fuzz seed 4) from 198 / 196 / 197 to 200 / 200 / 200 of 200; fuzz seeds 1
  to 3, the real teams, the Outrage teams and the generated sample stay identical. Added: Illusion as far as the
  rules go (the disguise comes up on switching in when a Pokémon after it in the party stands, drops on a damaging
  hit; Transform and Imposter fail against or from a disguised Pokémon); Counter and Mirror Coat take their place in
  the queue as Showdown's beforeTurnMove action, and a move's extra actions are queued in Showdown's order (Focus
  Punch's charge, Mega Evolution, then the move), which matters to the selection sort's swaps in speed ties. Fixed:
  Anger Point acts in the Hit event, before the move's secondaries (Chilling Water's drop comes after the +6);
  Moxie and the other KO boosts check the user's foe side, also after knocking out an ally; a terrain set during the
  residual (Seed Sower hit by a Future Sight) neither heals nor counts down that turn; Counter and Mirror Coat fail
  when the Pokémon that hurt the user fainted in its slot (no random target); Mold Breaker's moves aren't drawn by
  Storm Drain or Lightning Rod; Thief and Covet don't steal after a Gem powered the move.
- Batch 19: a fifth coverage-fuzz seed (fuzz seed 5) from 199 / 199 / 197 to 200 / 200 / 200 of 200 (seed 4
  started with 9 mismatched games over the three runs, seed 5 with 5); seeds 1 to 4 and the regression set stay identical. Added: Octolock (Ghosts
  immune; traps while its source stays; -1 Def and Sp. Def each residual, ending silently once its source has left).
  Fixed: a partial trap outlives its source's switch-out until the residual ends it silently, so another binding move
  can't bind again meanwhile, and it ends too when its source came back in that turn (activeTurns 0); Big Root
  boosts Aqua Ring's and Ingrain's healing; Last Resort's own check runs when Sleep Talk calls it; Illuminate's moves
  ignore evasion.
- Batch 20: a sixth coverage-fuzz seed (fuzz seed 6) from 198 / 198 / 199 to 200 / 200 / 200 of 200. Added: Teatime
  (every active Pokémon holding a berry eats it, Unnerve or not); Minimize's double damage and sure hit for Body
  Slam, Heavy Slam, Heat Crash, Stomp, Flying Press, Dragon Rush, Steamroller and Supercell Slam. Fixed: a partial
  trap's source is kept apart from Block's and Mean Look's (a Block on a Pokémon bound by Fire Spin took over the
  bind's source, which ended the bind when the Blocker left); a status berry waits for the hit's Update, after the
  move's AfterHit (a Thief user burned by Flame Body still holds its Rawst Berry when Thief checks, so steals
  nothing), except Lum Berry, whose onAfterSetStatus eats it at once (a Covet user poisoned by Poison Point
  then has empty hands and steals); Magician checks the held item, not the item in effect (Magic Room).
- Batch 21: coverage-fuzz seeds 7 and 8 (7 from 200 / 200 / 198, 8 from 199 / 193 / 195) to 200 / 200 / 200.
  Added: Fairy Lock (no one can switch for two turns); Instruct (the target's last move again at once, at the
  target it last aimed at, through Showdown's checks for moves it can't repeat); a flung berry is eaten by the
  target. Fixed: who last hurt a Pokémon is forgotten at the end of a turn once that attacker has left the field
  (Showdown's attackedBy), so Comeuppance and Metal Burst pick a random foe again; the end-of-turn item handlers
  (Leftovers, Black Sludge, the orbs, White Herb, Mirror Herb) are collected from the held item and checked
  against Magic Room as they run, so an orb still acts the turn Magic Room ends; Heal Block stops Oran Berry and
  the pinch berries that heal a third.
- Batch 22: coverage-fuzz seeds 9 and 10 (9 from 198 / 199 / 196, 10 from 198 / 198 / 197) to 200 / 200 / 200.
  Added: Grav Apple's 1.5x power under Gravity; the moves with onAfterSubDamage (Ice Spinner, Steel Roller, Rapid
  Spin, Mortal Spin, Stone Axe, Ceaseless Edge) work on a substitute hit too. Fixed: Toxic Orb and Flame Orb name
  their holder as the source, so Corrosion poisons a Poison-type holder; a lock from Outrage or Petal Dance called
  by Copycat; Acrobatics checks the held item, not the item in effect; Mega Sol: while its user moves every
  weather check reads sun, so sand's Special Defense and snow's Defense boosts don't apply to its targets; Protean
  and Libero change the type for the move Copycat, Sleep Talk or Metronome calls, not for the caller; Red Card
  does nothing against a Future Sight whose user is benched or fainted; Innards Out adds the earlier hits of a
  multi-hit move; Champions drops Stuff Cheeks' disable, so it can be chosen without a berry (and fails).
  difftest's Imprison retry keeps the plain choice for a Pokémon whose request is Struggle.
- Batch 23: coverage-fuzz seeds 11 and 12 (12 from 199 / 200 / 195) to 200 / 200 / 200, and one game of seed 3
  that had started failing after batch 22. Added: Revival Blessing (a fainted Pokémon picked at the switch request
  comes back at half HP, and switches straight in if its slot is still empty); Pickup takes an item another active
  Pokémon used this turn; Doodle gives the target's ability to the user and its ally; Champions' noPPBoosts moves
  keep their listed PP. Fixed: Syrup Bomb lasts four turns, drops Speed three times and ends when its user leaves;
  Steel Beam's recoil on a substitute hit; Struggle's recoil on a substitute comes once, from the substitute;
  Upper Hand reads the target's priority after Prankster and the like; Focus Energy and Dragon Cheer exclude each
  other; Protean and Libero act on a two-turn move's charging turn; abilities Showdown marks notransform (Hunger
  Switch, Disguise, Protosynthesis...) do nothing on a transformed Pokémon; Unburden only counts an item lost while
  it holds Unburden, and forgets it when the ability goes; Healing Wish and Shed Tail failing for lack of a
  Pokémon to switch to count as failures for Stomping Tantrum; Endeavor's immunity is checked before accuracy and
  Normal Gem.
- Batch 24: coverage-fuzz seeds 13, 14 and 15 (13 from 198 / 200 / 200, 14 from 199 / 200 / 197, 15 from
  200 / 199 / 199) to 200 / 200 / 200. Added: Conversion. Fixed: Heatproof halves the attacker's Attack or Special
  Attack (as Thick Fat does), not the move's power; Poison Touch still poisons on the hit where Wandering Spirit
  swaps it away (Showdown collected the handler before the swap); at the end of a turn, when an Emergency Exit sends
  a Pokémon to the bench beside a fainted slot that had passed, the side is asked for that slot as well before any
  switch-in effect runs (hazards wait for both); a Future Sight hit doesn't become the last move Copycat copies;
  Burn Up and Double Shock failing without their type don't count as failures for Temper Flare and Stomping
  Tantrum; no item Update runs after a move that wins the battle (a Persim Berry stays uneaten after an Outrage
  ends in confusion). difftest.js: DIFF_CONTINUE=N runs Showdown N steps past the first difference, for its log.
- Batch 25: coverage-fuzz seeds 16 and 17 (16 from 200 / 200 / 199, 17 from 200 / 200 / 198) to 200 / 200 / 200.
  Fixed: a Shed Tail or Baton Pass that fails passes nothing to a later ordinary switch; Struggle's recoil and the
  Ghost-type Curse's cost are Showdown's directDamage (Magic Guard doesn't stop them, and Assurance doesn't count
  them as being hurt); a target dropped from the hit list (a substitute's, or an ally a Pollen Puff couldn't heal)
  gets no after-hit effects (Red Card, Eject Button, Color Change, Berserk), judged by the last hit.
- Batch 26: coverage-fuzz seeds 18 to 30 (18 to 20 first, then 21 to 30: 21 from 199 / 200 / 200, 22 from
  198 / 199 / 199, 23 from 200 / 200 / 199, 24 from 200 / 199 / 200, 25 from 198 / 200 / 200, 28 from
  197 / 199 / 200, 29 from 200 / 198 / 200, 30 from 200 / 200 / 199) to 200 / 200 / 200. Fixed: a rampage lock
  that didn't run this turn ends (confusing on its last turn) even when its user fell asleep; Binding Band's 1/6
  is fixed when the trap starts; Soak fails on a pure Water type only without an added type; Healing Wish and
  Lunar Dance waiting in a slot heal whoever Ally Switch moves into it; an Ally Switch user's end-of-move
  bookkeeping follows it to its new slot (its partner's rampage lock was ticking twice); Mold Breaker gets past
  Aroma Veil on Attract (Attract had a second, unbreakable check), and Aroma Veil blocks Cute Charm and Cursed
  Body silently; Telepathy logs its block; a Round moved up by a Mold Breaker user's Round ignores abilities too
  (Showdown copies the sourceEffect's ignoreAbility), and an Instructed Round isn't doubled again; Emergency Exit
  reacts to entry hazards on switching in (runSwitch's EmergencyExit, for the switch action and the first of a
  batch); a charge or rampage another move called (Copycat) is offered as the lone move and ordered by its own
  priority, not the chosen slot's; a Choice-locked Pokémon fails a called charge or rampage that isn't its locked
  move (choicelock's onBeforeMove, no PP); a Pollen Puff that can't heal its ally still breaks a Focus Punch;
  Heal Bell spares active allies with Soundproof or Good as Gold and fails when it cures nobody; a Mold Breaker
  move user ignores its target's ally's Sweet Veil, Pastel Veil and Flower Veil (Rest beside a Sweet Veil);
  Ripen remembers a resist berry eaten outside the damage step (Teatime, Fling, Bug Bite) and halves the next hit;
  Rocky Helmet (onDamagingHitOrder 2) comes before the unordered damaging-hit abilities, so Wandering Spirit can't
  hand its holder Klutz first; Misty Terrain doesn't stop Yawn (only its sleep), Electric Terrain does; when the
  last foe to damage a Pokémon leaves the field, Metal Burst and Comeuppance fall back to the last hit from a foe
  still there (Showdown's attackedBy forgets attackers no longer active at the turn's start); a flung White Herb
  clears the target's stat drops, and a flung Mental Herb its Attract, Taunt, Encore, Torment, Disable and Heal
  Block (the items' fling.effect). difftest.js:
  DIFF_EVAL="STEP:JS" prints a JavaScript expression evaluated on Showdown's battle before that step.
- Batch 27: coverage-fuzz seeds 31 to 50 (31 from 199 / 199 / 200, 33 from 200 / 198 / 200, 36 from
  200 / 200 / 199, 37 from 200 / 200 / 199, 38 from 200 / 199 / 199, 39 from 200 / 199 / 199, 42 from
  200 / 199 / 200, 43 from 199 / 200 / 199, 44 from 200 / 200 / 199, 46 from 200 / 199 / 199, 47 from
  200 / 200 / 199) to 200 / 200 / 200.
  Fixed: Skill Swap starts the target's new ability before the user's; a move Copycat or Sleep Talk calls keeps
  the caller's Prankster (and a Dark target's immunity to it, whatever the category); a user that fainted itself
  first (Self-Destruct, Explosion) loses its No Guard for the hits (Showdown skips the onAny handlers of a
  Pokémon at 0 HP), so a Dig ally is missed; a Future Sight that is set counts as a success for the Metronome
  item's streak (trySpreadMoveHit returns true for an onTry NOT_FAIL), and the hit uses that streak; No Retreat
  traps a Ghost too (the trapped volatile has no type immunity; only the trapping moves check), and Spirit
  Shackle doesn't trap a Ghost; Cursed Body can't disable a move out of PP (the last Bounce); Instruct on a
  Counter or Mirror Coat runs only the move's beforeTurnCallback (resolveAction's first action), not the move;
  Air Balloon pops when its holder's substitute takes a hit (onAfterSubDamage); Spicy Spray can't burn a Future
  Sight user that has left the field (setStatus needs an active Pokémon). Emergency Exit is checked on every
  target still standing after a move, the user too for a self-targeted one, from Showdown's hurtThisTurn (the HP
  after the last ordinary damage this turn) plus the move's damage: a Substitute's cost after a hit earlier in the
  turn sets it off. An active Future Sight user's Life Orb takes its tenth whatever the hit did; Eject Button and
  Cursed Body ignore a Future Sight hit; Syrup Bomb's end-of-turn drop has its user as the source (Defiant,
  Competitive); a Copycat-called Aura Wheel fails for anyone but Morpeko; a status gained during the end of turn
  (Spicy Spray against a Future Sight) does nothing until the next (Showdown collects the handlers first); and a
  fainted Pokémon left in its slot still has its ability, item and (with no replacement) status handlers in the
  end-of-turn sort, at its Speed when it fainted, which moves where speed ties land.
- Batch 28: coverage-fuzz seeds 51 to 75 (52 from 200 / 199 / 200, 53 from 200 / 200 / 199, 55 from
  199 / 200 / 200, 58 from 200 / 199 / 199, 60 from 199 / 200 / 199, 61 from 199 / 200 / 200, 63 from
  199 / 200 / 200, 65 from 200 / 199 / 198, 68 from 200 / 200 / 199, 69 from 199 / 200 / 200, 70 from
  200 / 200 / 199, 71 from 200 / 200 / 199, 72 from 200 / 199 / 200, 74 from 200 / 199 / 198, 75 from
  200 / 199 / 200) to 200 / 200 / 200.
  Fixed: Encore onto Focus Punch or Beak Blast adds the charge action before the move (queue.changeAction's
  priorityChargeMove); a move at a fainted foe with no foe left is still drawn by Storm Drain or Lightning Rod
  (getRandomTarget falls back to the first foe slot); Effect Spore is a powder (Grass, Overcoat, Safety Goggles);
  the Metronome item starts again when a Pokémon gets it back (Magic Room, then Trick). Snipe Shot ignores
  redirection, and Snipe Shot and any move of a Stalwart or Propeller Tail user follow the Pokémon first aimed at
  through an Ally Switch (Showdown's originalTarget, kept on the move action). A status move stopped by a
  Substitute logs '-fail' and still counts as a hit for 0 (the move didn't fail: Temper Flare and Stomping Tantrum
  aren't doubled next turn); a Moonlight, Morning Sun, Synthesis or Shore Up at full HP is NOT_FAIL, not a
  failure, for the same reason. A two-turn move called by another move (Copycat) keeps its first turn's target
  for the second; and the Leek raises Sirfetch'd's critical-hit stage as well as Farfetch'd's. A Memento a
  substitute stopped doesn't faint its user (selfdestruct 'ifHit' runs in runMoveEffects only). Topsy-Turvy on a
  target with no stat changes fails (a failure for Stomping Tantrum). Throat Chop also stops a sound move Sleep
  Talk calls (its onModifyMove). Grass Knot, Low Kick, Heat Crash and Heavy Slam ignore the target's Light Metal
  or Heavy Metal against Mold Breaker. An item a Pokémon gets (Trick, Switcheroo, Recycle, Thief, Covet,
  Symbiosis, Pickpocket, Magician, Pickup) runs its Start: a terrain seed is used at once in its terrain, and a
  White Herb is used up even under Magic Room (where its Use is suppressed, so the drops stay). A Normal Gem's
  boost is a volatile until the end of the turn: a Future Sight its user set lands with it that turn, and Thief
  and Magician take nothing meanwhile. And a hit that wins the game still runs the end of the hit loop (an
  Eject Button is used up).
- Batch 29: coverage-fuzz seeds 76 to 90 (76 from 200 / 199 / 198, 77 from 199 / 200 / 200, 79 from
  200 / 200 / 199, 80 from 200 / 200 / 199, 81 from 199 / 200 / 200, 82 from 199 / 200 / 200, 83 from
  198 / 199 / 200, 86 from 199 / 200 / 200, 88 from 200 / 200 / 199) to 200 / 200 / 200.
  Fixed: a Pokémon in the air or underground (Fly, Bounce, Dig, Dive, Phantom Force, Shadow Force) is out of the
  terrains' reach: Grassy Terrain doesn't halve Earthquake or Bulldoze against it, Misty Terrain doesn't halve
  Dragon moves or stop its status and confusion (Yawn's sleep among them), and Psychic Terrain doesn't stop
  priority moves at it. Electric and Misty Terrain treat a Levitate Pokémon as grounded against a Mold Breaker
  move (Showdown's isGrounded under suppressingAbility), so Electric Terrain stops a Mold Breaker Yawn at it.
  Sparkling Aria cures the burn of each Pokémon it hit (Shield Dust and Covert Cloak don't stop it; with more than
  one target it cures every one), unless its user fainted or has Sheer Force. A Pokémon at 0 HP has no onAny,
  onAlly or onFoe handlers (Showdown's allies() and foes() skip it), so a Misty Explosion or Self-Destruct user's
  Unaware no longer ignores its targets' stat changes. Friend Guard counts for a Future Sight whose user has left
  the field when the ally in its place has it. A flung item leaves before the target's own items react (a
  flung berry before Spicy Spray's status). Switching out clears usedItemThisTurn and the turn's raised and
  lowered flags, so a Pokémon that switches back in can use Pickup's item again. Stuff Cheeks under Magic Room
  still raises Defense and uses up the berry without eating it. Transform copies abilities that can't be
  suppressed, Disguise and Stance Change among them, though a transformed Pokémon's Stance Change never changes
  its form. A Perish Song made Water by Liquid Voice (or Electric by Galvanize) is absorbed by Water Absorb, Dry
  Skin, Storm Drain, Volt Absorb, Lightning Rod or Motor Drive (its onHitField runs TryHit for each Pokémon). And Cursed Body disables the move the Pokémon chose (Copycat), not the move
  Copycat called. The difftest no longer compares who is in or their stat changes once both games have ended
  with the same winner (Showdown runs Dragon Tail's drag-out after a Rocky Helmet KO has already won the game).

- Batch 30: coverage-fuzz seeds 91 to 115. Seeds 91 to 100 matched Showdown on their first run; 101 from
  199 / 200 / 200, 104 from 200 / 200 / 199, 105 from 200 / 199 / 200, 108 from 200 / 200 / 199, 109 from
  200 / 199 / 200, 110 from 200 / 200 / 199, 111 from 199 / 200 / 200, 113 from 200 / 199 / 200, 114 from
  199 / 200 / 200 and 115 from 200 / 199 / 200 to 200 / 200 / 200.
  Fixed: a two-turn move's charge turn is a null result, not a failure, so a Temper Flare after a Fly that Smack
  Down cancelled isn't doubled. mustrecharge lasts two ends of turn whether or not the Pokémon moves (a Tatsugiri
  that commanded right after Giga Impact acts freely once out). A Mold Breaker move ignores breakable abilities to
  its end, even after the user's ability changed during it (Role Play onto Intimidate: the target's ability doesn't
  answer that Intimidate). A Future Sight or Doom Desire landing doesn't set off its user's Protean. Disable fails
  on a move with no PP left. Syrup Bomb's end-of-turn drop still comes when its source fainted to the weather
  earlier in the same end of turn (the source is active until its faint is processed). An -ate ability's power
  boost needs the ability at each hit (Mummy after Double Hit's first hit). Piercing Drill's quarter damage is per
  target: only the one whose Protect it broke. And Moxie and the other KO abilities wait until every target's
  DamagingHit has run (a Wandering Spirit swap from another target of the same spread move comes first).

- Batch 31: coverage-fuzz seeds 116 to 140. Most matched Showdown on their first run; 120 from 200 / 199 / 200,
  123 from 200 / 199 / 200, 130 from 200 / 199 / 199, 135 from 199 / 199 / 200 and 136 from 200 / 199 / 199 to
  200 / 200 / 200.
  Fixed: only a called two-turn move (Copycat) picks its target on the charge turn; a chosen one with no target
  keeps location 0 and gets a random foe when it lands. Explosion into a Substitute leaves that target out of
  the after-hit effects (no Eject Button) even though the user fainted. White Herb's switch-in check is its
  onAnySwitchIn, not its onStart, so it doesn't run twice. Hustle, Snow's Ice-type Defense and Sandstorm's
  Rock-type Sp. Def modify the stat on its own (rounded) before the chained modifiers. Paralysis halves Speed
  after the other modifiers, rounding down. And Baton Pass passes Octolock, Magnet Rise, No Retreat, Taunt and
  Power Trick (the receiver swaps its own Attack and Defense), as Showdown copies every volatile without noCopy.

- Batch 32: coverage-fuzz seeds 141 to 155. 142 from 200 / 199 / 198, 145 from 200 / 199 / 199, 146, 148 and 149
  from 199 / 200 / 200, and 153 from 200 / 200 / 199 to 200 / 200 / 200.
  Fixed: Liquid Ooze hurts by the drain before Big Root's 1.3x (a chainModify, applied only at the end of
  TryHeal). Magic Bounce's onAllyTryHitSide checks the event's target (the first foe) for semi-invulnerability,
  not its own holder, so a Magic Bounce Pokémon underground from Dig still bounces Toxic Spikes. The BasePower
  modifiers chain in Showdown's priority order (Technician, Rivalry, the -ate abilities and Iron Fist, the
  ally abilities, Supreme Overlord and the 21s, the Auras, the 19s, Dry Skin, Muscle Band, the type items, the
  gem, Helping Hand, Charge, Punk Rock, terrain, then the move's own, Knock Off's among them), which changes the
  rounding (Black Glasses, Helping Hand and Knock Off). A Choice lock ends once the locked move is gone (a
  Choice Specs Ditto after Transform). Showdown counts a faint before the Faint event, so Supreme Overlord
  taken by Receiver counts the ally that just fainted (side.totalFainted). An item Pickpocket takes during
  AfterMoveSecondary doesn't answer that hit (a stolen Red Card). A Mold Breaker attacker's Levitate target is
  grounded for Grassy Terrain's halving of Bulldoze and Earthquake and Misty Terrain's of Dragon moves. And a
  Baton Pass with nobody to switch in fails (-fail; the next Stomping Tantrum doubles). Copycat and Sleep Talk
  take the called move's result as their own (Showdown's useMove keeps the inner moveThisTurnResult): a called
  Iron Tail that misses makes the next Temper Flare double (seed 138, exposed by the turn-order changes above).

- Batch 33: coverage-fuzz seeds 156 to 170. All matched Showdown on their first run but 164 (200 / 199 / 200, now
  200) and 158 (200 / 200 / 199: Showdown's Imprison quirk, under Known remaining mismatches).
  Fixed: Infiltrator gets through Safeguard only with a move (Showdown's effect.infiltrates): Toxic Spikes
  poisons nobody behind Safeguard even when the foe in front has Infiltrator.

- Batch 34: coverage-fuzz seeds 171 to 190. 180 from 200 / 200 / 199, 189 from 200 / 200 / 199 and 190 from
  199 / 200 / 200 to 200 / 200 / 200; 173 (200 / 199 / 200), 174 (199 / 199 / 200) and 175 (200 / 199 / 200)
  were missed at first and fixed in batch 35; the rest matched on their first run.
  Fixed: under Magic Room (or Klutz) Bug Bite and Pluck take the berry but the eater gets nothing from it (the
  berry's Eat is an item event, suppressed while the eater ignores items); a flung berry likewise. A berry flung at
  a Cud Chew Pokémon is eaten again at a later end of turn (its EatItem has no effect, so Cud Chew counts it). And
  a Metronome gained by Trick under Magic Room still starts its volatile (an item's Start isn't suppressed), so
  the holder's next move under Magic Room drops it until it switches out, even after the room ends.

- Batch 35: coverage-fuzz seeds 191 to 230, and the late 173 to 175. First runs: 191 (200 / 200 / 199), 192
  (200 / 200 / 199), 196 (199 / 200 / 200), 201 (199 / 200 / 200), 203 (200 / 199 / 200), 206 (196 / 200 / 200),
  209 (200 / 199 / 200) and 225 (200 / 199 / 198); all now 200. The full rerun of seeds 1 to 190 with these fixes
  also turned up seven games ending in a Destiny Bond double KO (now matched).
  Fixed: Quick Claw rolls after Stall and Lagging Tail, Quick Draw and Mycelium (Showdown's fractional priority
  order, and only while nothing has set it below 0). Destiny Bond takes its killer down during faint processing,
  after the hit's other effects (Covet steals first), and a faint it adds turns the win check on, so a Destiny
  Bond on both sides' last Pokémon is a win for the side whose Pokémon fainted last, not a tie. A second Gastro
  Acid fails. Teatime doesn't feed a Good as Gold Pokémon. The -ate abilities change Normal status moves too
  (Conversion 2's type). Dragon Darts aimed at its user's own position after an Ally Switch hits the user and then
  its ally (Showdown's smartTarget getTarget). A Mold Breaker move is still running during its user's AfterMove,
  so a Mirror Herb that copies a boost then ignores the holder's Contrary. Court Change swaps only its listed side
  conditions (not Wide Guard, Quick Guard, Mat Block or Crafty Shield) and fails when neither side has one (a
  failed Court Change doubles the next Temper Flare).

- Batch 36: coverage-fuzz seeds 231 to 270, and the batch-35 seeds' late failures. First runs: 212 (199 / 199 /
  200), 214 (200 / 200 / 199), 216 (200 / 199 / 200), 224 (200 / 200 / 199), 243 (200 / 200 / 199), 251
  (199 / 200 / 199) and 255 (199 / 200 / 200); all now 200. 211 (0.999), 262 (0.999) and 158 are the Imprison
  quirk below.
  Fixed: Round moved up by an instructed Round isn't doubled (the boost goes on the queued action, not on the
  Pokémon, so the Round already running stays at 60). Aroma Veil is breakable: a Mold Breaker attacker's move
  gets past its ally's Aroma Veil when Cursed Body disables it. The end-of-turn handlers are sorted as Showdown
  collects them (the field's conditions, each side's, then per Pokémon its status, volatiles, ability, item,
  slot conditions and the terrain's heal): a Future Sight or Wish waiting in a slot takes part in the selection
  sort and changes how a later speed tie comes out (two Whirlpools between a Ditto and the Pokémon it copied).
  Ripen's flag follows every berry its holder eats (a Lum Berry after a resist berry clears it). A future move
  aimed at its user's own position (after an Ally Switch) goes at that slot. An Emergency Exit on hazards during
  the end-of-turn replacements asks for another switch before the next turn. A status from a move's secondary
  effect waits for the hit's Update before a status berry cures it, so the attacker's Poison Touch still sees it
  (Lum Berry, eaten on AfterSetStatus, doesn't wait). Steel Beam made two hits by Parental Bond takes no recoil
  when it misses. Freeze, Disable, Throat Chop, Heal Block, Taunt, Imprison and Gravity stopping a move end its
  charge (MoveAborted): a Solar Beam imprisoned on its second turn leaves its user free to choose. Champions'
  No Retreat on a Pokémon already trapped keeps its volatile silently (its onStart returns nothing), so the next
  No Retreat fails. The berry Cud Chew brings back does nothing under Magic Room (the item's Eat is suppressed).
  Encore that changes the target's chosen move gives the new action a random target (resolveAction), which a
  Stalwart user then tracks.
  The rerun also turned up 247 (200 / 200 / 199), 251 (another game at 0.999) and 287 (199 / 200 / 200).
- Batch 37: coverage-fuzz seeds 271 to 310. First runs: 273 (200 / 200 / 199), 285 (200 / 200 / 199), 294
  (200 / 200 / 199) and 303 (199 / 200 / 199).
  Fixed: a terrain seed is used up even when its boost can't happen (already at +6: useItem consumes it first).
  A move Magic Bounce or Magic Coat sends back costs no extra PP for Pressure (useMove with a sourceEffect that
  has no PP). A switch action is followed by an Update before its switch-in effects run (the queued runSwitch):
  a Pokémon coming in below half HP eats its Sitrus Berry before Spikes hits it; Commander waits for the
  switch-in. Future Sights landing the same turn go in their slots' speed order, not position order. Protean
  changes a type Trick-or-Treat added (getTypes counts it): a Ghost-added Kecleon using a Normal move becomes plain
  Normal again.
  Seeds 311 to 330 (first runs): 311 (200 / 200 / 199) and 319 (200 / 200 / 199); now 200. Helping Hand (any move
  at an ally) aimed at a fainted ally's slot finds it in getTarget and fails only for want of targets, after
  TryMove, so the user's Metronome item restarts its count. Champions' Curse checks the Ghost type on hit (onHit),
  after Protean has made the user a Ghost: it then costs half its HP and curses a random foe, since it was aimed
  at the user itself.
- Batch 38: coverage-fuzz seeds 331 to 350. First runs: 333 (200 / 199 / 200), 334 (200 / 200 / 199), 340
  (200 / 200 / 197) and 349 (199 / 200 / 200); all now 200.
  Fixed: Pollen Puff at an ally fails at TryMove when its user is heal-blocked (Psychic Noise's Heal Block can
  come after the choice). Encore that changes the target's action to Counter or Mirror Coat runs their
  beforeTurnCallback (changeAction resolves the new action, its beforeTurnMove first), so a Mirror Coat forced
  this way still answers a special hit. A second Throat Chop doesn't restart the first's two turns (no
  onRestart). Electric and Psychic Terrain don't boost a semi-invulnerable attacker's move: a Future Sight
  landing while its user is underwater.
  Seeds 351 to 370: one game, 367 at 0.5. Scrappy's (and Mind's Eye's) ignoring of Ghost immunity is set on the
  move as it starts (onModifyMove): a Scrappy Double Hit whose user Mummy changes after the first hit still hits
  the Ghost a second time.
- Batch 39: coverage-fuzz seeds 371 to 400. First runs: 382, 386 and 389 (200 / 200 / 199 each).
  Fixed: a move called by Sleep Talk (or Copycat) decides the turn's result (useMove keeps the called move's):
  Sleep Talk's Flail at a Ghost counts as a failure, so the user's Metronome item starts its count again. A
  stat drop doesn't run the item Update (Showdown's boost doesn't): Weak Armor's drop no longer has an Oran Berry
  eaten before Knock Off takes it. A multiaccuracy move's later hits (Population Bomb) check accuracy as
  Showdown's hit loop does, apart from the first: the stages as doubles, accuracy and evasion apart, then
  ModifyAccuracy, whose modifiers runEvent applies only to a whole number (at +1 evasion 90 becomes 67.5, and
  Gravity doesn't count).
  Seeds 401 to 420 (12,000 games) found nothing new on their first run.
- Batch 40: coverage-fuzz seeds 421 to 460 (24,000 games). First runs: 426 and 456 (200 / 200 / 199 each).
  Fixed: Moxie and the other AfterFaint abilities see a Receiver's new ability when its ally falls in the same
  hit (Showdown runs AfterFaint once, after every faint of the batch: a Bulldoze that knocks out the Receiver's
  Moxie ally and a foe gives +2). Entry hazards act in the order they were set (Showdown sorts the tied SwitchIn
  handlers by effectOrder): Toxic Spikes set before Spikes poisons first, so a Lum Berry is eaten before Spikes
  knocks its holder out. AfterMoveSecondary's handlers (Eject Button, Red Card, Color Change, Berserk, Anger
  Shell, Pickpocket, a frozen target's thaw) are gathered from every target hit, a fainted one too, and sorted
  together as Showdown's runEvent does (priority, the holder's speed, status before ability before item, ties
  shuffled), instead of target by target: of two Eject Buttons in one spread move, the faster holder's goes.
  The 19 teams from the Dec 17 weeklies (1,800 games) and focused fuzz runs (FOCUS=...
  in tools/fuzz_teams.py: recharge moves, charge moves, Instruct, Illusion, Transform and ability swaps; 1,800
  games) matched on their first run; a hazard-focused run (Spikes, Red Card, Eject Button, U-turn and the
  like) found the Eject Button order.
- Batch 41: focused fuzz runs, 200 games x 3 per group, seeds 9001-9015 (`FOCUS=` in tools/fuzz_teams.py picks the
  named species, moves, abilities and items 400 times as often): recharge and charge moves, Illusion and ability
  swaps, KO boosts with spread moves, hazards and forced switches, weather and terrain, redirection and
  protection, items and item theft, status and volatiles, priority and speed order, damage modifiers, ally
  moves and dances, berries, form changers, Mega Evolutions (27,000 games). Fixed: a Stalwart user's charged
  Meteor Beam follows the Pokémon at the location it was charged against (originalTarget comes from
  lastMoveTargetLoc for a locked or charging move), also after an Ally Switch; Castform's Forecast re-checks
  the weather when Cloud Nine or Air Lock comes or goes (a Mega Altaria loses Cloud Nine), but one just
  switched in waits for its own start, after the hazards; Trick gives the target its new item before the user
  gets its own, so a White Herb used at once leaves nothing for the user's Symbiosis. The other mismatches were
  the Imprison quirk below (a status-move group with Imprison found five).
  The last binary of batches 40-41 matches on every game of seeds 1 to 460 (200 games at each of the three fixed
  RNG values) but the three Imprison-quirk games, and on the generated, real (103 teams), Outrage-lock and seed 1-2
  sets.

- Batch 42 (Dec 24, Random Doubles: six a side, levels, Sleep Clause Mod; 24,000 games on generated teams, then 9,000 of
  Reg M-D again, all identical): a partner's Yawn counts as the side's own sleep for Sleep Clause; only the first of a batch
  of switch-ins can Emergency Exit on hazards, by action speed; the user's Emergency Exit comes before its Berry; Unnerve
  waits until its holder's switch-in effects run; a fainted Pokémon's queued action is gone even if it is revived that turn;
  Stone Axe and Ceaseless Edge set their hazards even if Rocky Helmet knocks the user out; a flinch stays on a Pokémon that
  has already moved (an Instruct after it fails).

## Known remaining mismatches

Three show up in the 200-game coverage-fuzz runs of seeds 1 to 460 (seeds 158, 211 and 262 at 0.999, one game each; below); none in the other 200-game runs of seeds 1 to 8 or the 1000-game runs of seeds 9 to 11. Mechanics known to be missing or approximated, each too rare in
the random games to have shown a mismatch:

- Imprison on the last active Pokémon (seeds 158, 211 and 262): Showdown's request hides Imprison's disable from the side's last
  active Pokémon (getMoves with restrictData), so a Pokémon whose only move with PP left is imprisoned isn't
  offered Struggle, yet choosing that move is rejected (the validation's getMoves treats it as disabled). It has
  no legal move at all, and Showdown waits; the sim lets it Struggle. Not matched on purpose: it's Showdown's
  quirk, not a rule a player can use.
- From the coverage fuzz (rare or unplayed in the format, not yet fixed): Illusion's disguise beyond Transform
  (what the opponent is shown); recharge turns
  after Hyper Beam / Giga Impact in some orders; Frisk; Chilly Reception; Rising Voltage
  and Expanding Force corner cases; Counter called through another move (Showdown needs it chosen); a locked
  Electro Shot with no foe left (Showdown retargets it to the ally, where Lightning Rod can draw it; the sim fails
  it).
- Emergency Exit after hazard damage on a forced switch-in (Roar, Red Card: Showdown's dragIn runs no
  EmergencyExit check either) and on switch-ins after the first of a batch (Showdown checks only the action's own
  Pokémon) matches Showdown; at the end of a turn, an Emergency Exit from a replacement's hazard damage may not yet
  ask for its slot.
- An Instruct used by a Mold Breaker Pokémon doesn't pass ignoreAbility to the instructed move (Showdown does).
- Frisk only logs.
- A chosen switch by a Pokémon that fainted earlier in the turn, and Mega Evolution of a fainted Pokémon, follow
  the simple path, not Showdown's exact action skipping.
- Ties in Ally Switch and side-condition ordering aren't shuffled the way Showdown does.
- Moxie-like faint order with several Pokémon fainting at once is approximated by slot order.
