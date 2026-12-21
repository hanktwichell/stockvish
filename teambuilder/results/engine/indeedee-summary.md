# The ladder's Indeedee-F opponent (Dec 21, 2026)

**Question:** one repeat ladder opponent (Mega Charizard-Y, Mega Metagross, Life Orb Regidrago, Sneasler, Indeedee-F, Whimsicott) is 49-26 against our engine versions. Floette Goodstuff is 17-28 against it. How do our teams do against it, and is the new two-Mega team any better? Lists: `meta/ladder-indeedee/`.

> **Correction (Dec 21, 21:20 UTC): the ladder does not support this result.** In v1.3 the two-Mega team has met this exact six 6 times and is **1-5**. At a true 73% that happens less than 1% of the time. A variant with Primarina and Regieleki for Regidrago and Whimsicott went 5-1 for us. Against every team with Indeedee-F it is 19 points under its rating expectation (71 games, ±6). So the simulator reproduced Floette Goodstuff's record here, but its prediction for the new team looks wrong. The rebuild's spreads are guesses and both sides are our own engine, either of which could be the cause. Everything below is the simulator result as it was run.

**Answer (simulator only):** the two-Mega team (`garchomp-z-floette`) wins about 73% against it, where Floette Goodstuff wins about 40%. The gain needs Dragon Pulse on Garchomp-Z plus at least one of the other two changes. No single change is enough.

## The repro

The Engine session's settings: the engine at 200 ms on both sides with its v13 value net and human model:
```
VGC_EVAL_WEIGHTS=data/candidates/vnet_v13.json VGC_HUMAN=data/candidates/human_policy_v13f.json \
  player=search:200:hp=0.9:max:p=480:te=5
```
120 games per team against `i03-engine-rebuild`.

| Team | Win rate | Run |
|---|---|---|
| Floette Goodstuff | 39.2 ±4.5 (seed 1), 40.0 ±4.5 (seed 2) | `indeedee-repro`, `indeedee-ablation` |
| **Mega Floette + Mega Garchomp-Z (Dragapult)** | **76.7 ±3.9 (seed 1), 69.2 ±4.2 (seed 2)** | same |

The Engine session got 0.36 for Floette with the same settings, and Floette's ladder record against this player is 0.38.

## Which change does it (seeds 2 and 3, 120 games each)

| Floette Goodstuff plus | Win rate |
|---|---|
| nothing | 40.0 |
| Chople Berry only | 44.2 |
| Dragon Pulse only | 39.2 |
| Dragapult only | 21.7 |
| Dragon Pulse + Chople Berry | 55.0 |
| Dragon Pulse + Dragapult | 60.0 |
| Chople Berry + Dragapult | 28.3 |
| all three (the two-Mega team) | 69.2 (76.7 on seed 1) |

Dragon Pulse is needed: no version without it gets past 44%. Dragapult without Dragon Pulse makes the matchup worse; with it, Dragapult is worth the most. One likely reason is that the opponent's win condition is Regidrago, a Dragon type. In Floette Goodstuff's 28 ladder losses to this player, Regidrago fainted in only 5; in the 17 wins it fainted every time. Dragon Pulse takes no Sp. Atk drop, so Garchomp-Z can keep firing at Regidrago and Indeedee's Follow Me. Dragapult is a second fast Dragon attacker. This is a reading of the numbers, not something traced game by game.

## The weak player misses this

At search:20 on both sides (our usual rating player), Floette Goodstuff beats g14 with the ladder Sneasler 77% of the time (`indeedee-ours`), and at search:200 without the v13 nets 81% (`indeedee-s200`). The two-Mega team scores 69% and 73% in those runs. Only the stronger engine with the v13 nets reproduces the ladder result. The likely difference, from the Engine session: the opponent's Regidrago Protects on turn 1 while Indeedee comes in, then double-KOs both leads on turn 2. So a search:20 rating can miss a matchup that depends on a two-turn plan. A team the ladder will play should also be checked at the stronger setting.

## Follow-up: which slot Dragapult takes (seed 4, 120 games each)

The Engine session's reading of the ladder logs was that Dragapult alone hurts because it takes Basculegion's slot. Basculegion's Last Respects made 21 of Floette's 68 KOs in its 17 wins against this player. So the test keeps Basculegion and gives Dragapult another slot, each version with Dragon Pulse on Garchomp-Z:

| Dragapult replaces | Win rate |
|---|---|
| Sneasler | 75.0 ±4.0 |
| Basculegion | 70.0 ±4.2 (60.0 on seed 3) |
| Rillaboom | 56.7 ±4.5 |

Keeping Basculegion over Sneasler scores 5 points more, which is within noise: the Basculegion version itself moved 10 points between seeds. Dropping Rillaboom costs points. So this weakly supports the Last Respects reading and doesn't prove it. A Sneasler-for-Dragapult build would also need the full check on the 47 lists and holdout-dec before it could count as a team. Both Floette teams are frozen for the campaign, so nothing changes now.
