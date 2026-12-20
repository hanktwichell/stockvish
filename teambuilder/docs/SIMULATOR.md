# Battle simulator

`src/battle.mjs` is a doubles battle simulator for Pokémon Champions Reg M-D, built
on this engine's damage calculator (`src/damage.mjs`, which follows Showdown's Gen 9
formula and modifier order). `src/ai.mjs` has the pilots that play it (six play styles), and
`scripts/tournament.mjs` runs round-robin tournaments in parallel worker threads.

It is a model written for this project, **not** a port of Pokémon Showdown.
Showdown's engine could not be built or run in this environment. Treat results as
evidence from a model, with the limits listed below.

## What is modeled

**Turn structure**
- Team preview: bring 6, pick 4, choose two leads and the planned Mega.
- One Mega Evolution per side. It happens before moves; the Mega's ability triggers on evolving.
- Switching (with Shadow Tag trapping), pivots (U-turn, Volt Switch, Flip Turn, Parting Shot) and replacements after a faint.
- Move order is decided dynamically each action: priority first, then current Speed.
  - Speed accounts for Tailwind, paralysis, Choice Scarf, weather speed abilities and Unburden.
  - Trick Room reverses the Speed order.
  - Speed ties are broken at random.
- Priority changes: Grassy Glide in Grassy Terrain, Prankster, Gale Wings at full HP, Triage.
- A 40-turn cap. If it is reached, the side with more remaining HP wins.

**Damage**
- Every hit goes through `calcDamage`: STAB, type chart, spread ×0.75, weather, terrain, crits (with crit stages), random rolls, burn.
- Items: Life Orb, Choice items, type boosters, Expert Belt, resist berries, Assault Vest.
- Abilities: -ate abilities, Adaptability, Tough Claws, Sheer Force, Sand Force, Supreme Overlord, Dragon's Maw, Transistor, Liquid Voice, and others.
- Screens, Aurora Veil, Helping Hand, Friend Guard and Fairy Aura. Brick Break, Psychic Fangs and Raging Bull shatter the target side's screens before they hit (not into a target immune to their type); the AI values a break by the screen turns it removes. Before Dec 18 2026 screens could not be broken, which flattered the veil lists.
- Variable-power moves: Last Respects, Rage Fist, Expanding Force (spread in Psychic Terrain), Body Press, Weather Ball.

**Protection and redirection**
- Protect and its variants, with the 1/3ⁿ success chance on repeated use, failing when used last.
- Wide Guard.
- Follow Me and Rage Powder (Grass-types ignore Rage Powder).
- Lightning Rod and Storm Drain.
- Psychic Terrain blocking priority moves into grounded targets.
- Armor Tail, Queenly Majesty and Dazzling.
- Prankster moves fail against Dark-types. Good as Gold blocks status moves.

**Field**
- Weather from abilities, Mega abilities and moves; lasts 5 turns, or 8 with the matching rock. Sand chip damage.
- Terrains: Grassy healing, Psychic, Electric and Misty status immunity; terrain seeds.
- Tailwind lasts 4 turns. Trick Room lasts 5 turns and toggles off if used again.
- Reflect, Light Screen and Aurora Veil (Veil only works in snow; Light Clay extends all three).

**On-hit and switch-in effects**
- Intimidate, plus the abilities and items that counter it: Defiant, Competitive, Guard Dog, Rattled, Clear Body, Inner Focus, White Herb, Mirror Herb, Adrenaline Orb.
- Focus Sash and Sturdy.
- Sitrus Berry, Leftovers, Rocky Helmet, Rough Skin and contact-status abilities.
- Weakness Policy, Stamina, Justified, Berserk, Cursed Body (disables the move).
- Knock Off item removal.

**Status (Champions rules)**
- Full paralysis 1/8 of the time.
- Sleep lasts 1–2 turns; the Pokémon wakes on its 2nd or 3rd move attempt.
- Freeze lasts at most 3 turns, with a 25% thaw chance each turn.
- Burn, poison and toxic damage. Type and terrain status immunities.

**Moves with special handling**
- Fake Out works only on the first turn out. Sucker Punch fails if the target isn't attacking.
- Charge moves: Solar Beam fires immediately in sun; Electro Shot fires immediately in rain.
- Recoil (none with Rock Head), drain, Choice lock, Encore, Taunt, Throat Chop, Trick, Substitute.
- Haze, Strength Sap, Life Dew and other healing moves, setup moves, stat-drop moves, secondary effects.
- Perish Song (Dec 2026): every Pokémon on the field without a count gets one (Soundproof is immune) and faints at the end of the third turn after; switching out clears it. With Shadow Tag (Mega Gengar) the foes cannot escape. The pilots value it by how many foes it traps against how many of ours cannot escape, switch out on the last count, Protect to stall trapped foes, and don't waste attacks on a trapped foe about to faint.
- Feint, Quick Guard, Hyper Beam and Glaive Rush (Dec 2026):
  - Feint lifts Protect, Wide Guard and Quick Guard from its target's side before it hits. The pilots value it a little more into a foe that may Protect.
  - Quick Guard blocks the foes' priority moves into its side for the turn, including Fake Out and Prankster moves. The pilots value it by the priority moves the foes have: Fake Out on a foe's first turn, priority attacks by how much they hurt, and Prankster moves.
  - Hyper Beam and other recharge moves cost the user its next turn if they hit.
  - Glaive Rush makes the user take double damage, and moves always hit it, until it moves again.
- Yawn, Beat Up, Ice Body and Coaching (Dec 2026): Yawn puts the target to sleep at the end of the next turn unless it switches out; Beat Up hits once per healthy party member (5 + base Attack / 10 each, averaged); Ice Body heals 1/16 in snow; the pilots value Coaching for a physical partner; Clangorous Soul costs a third of max HP. Beat Up's use on a Rage Fist partner is not modeled.

## What is not modeled (known gaps)

- **Missing moves and abilities used in the meta:** Commander (Dondozo and Tatsugiri), Ally Switch, Instruct. Gauntlet sets avoid these moves.
- **Missing abilities:** Trace before Mega Evolution, Emergency Exit, Illusion, Imposter, Disguise, Weak Armor, Toxic Debris, Unnerve, and several rarely used abilities.
- **Other gaps seen in tournament teams:** Fling (does nothing; King's Rock Whimsicott uses it to flinch), Psychic Noise's heal block, Beat Up into a Rage Fist partner. An ability that isn't modeled does nothing.
- **Accuracy and evasion:** accuracy is the move's base value plus No Guard and weather exceptions only. Accuracy and evasion stat stages are ignored.
- **Players:** hidden information is ignored. Both pilots can see the opponent's full sets, just as team preview plus open team lists does in practice. Neither pilot models what the opponent is thinking or reads them across turns.

## The pilots

Tournaments use a **pool of six play styles** (`PILOTS` in `src/ai.mjs`). Every pairing's games are split evenly over all 36 combinations of styles, and each combination is played from both sides of the board. Both teams draw from the same pool, so differences come from the teams. A team's rating is its win rate across the whole pool; [RESULTS.md](RESULTS.md) also shows its win rate when each style pilots it, so a team that only works when played one way stands out.

| Style | Built from | What it does differently |
|---|---|---|
| **greedy** | HeuristicAI | The plain heuristic below: best-scoring pair of actions, 8% exploration. |
| **lookahead** | SearchAI | Simulates each of its best 8 options against the opponent's 3 likeliest replies (below). |
| **aggressive** | HeuristicAI | Damage ×1.3, Protect ×0.35, other support ×0.75, setup ×1.4, switching −30; a bonus for both actives hitting one target that neither KOs alone. |
| **cautious** | HeuristicAI | Damage ×0.9, Protect ×1.6, support ×1.3, setup ×0.7, switching +15. |
| **minimax** | SearchAI | Same lookahead, but scores each option by its worst case over the opponent's 4 likeliest replies. |
| **erratic** | HeuristicAI | No fixed choice: samples from the top 8 action pairs with probability ∝ exp(score / 12), like an average ladder player who sees the good options but doesn't always pick the best. |

The style knobs (`style` option of HeuristicAI) are multipliers on the scores of damaging, Protect, support and setup moves, a bias added to switch scores, a focus-fire bonus and a sampling temperature. Team preview and matchup preparation are the same for every style. What each style actually does in the tournament (Protect and switch rates, double-targeting, game length, and its record against each other style) is in [RESULTS.md](RESULTS.md#the-pilots).

**HeuristicAI** (greedy, about 4 ms per game)

Team preview:
- Scores each Pokémon by its expected damage against the opposing six minus the damage it takes.
- Credits the weather or terrain setter for how much the field helps the rest of the team.
- Adds bonuses for support moves:
  - Fake Out, Follow Me and Rage Powder.
  - Tailwind and Trick Room, scaled by how many Speed matchups each one flips.
  - Aurora Veil when the team sets snow.
- Brings the top four and picks leads that set the field.

In battle, it scores every move, target and switch option with:
- expected damage, KO bonuses and accuracy;
- a penalty when the user is likely to be knocked out before it moves;
- Fake Out value;
- Protect, scaled by incoming damage;
- Tailwind and Trick Room, scaled by Speed matchups flipped;
- screens, scaled by incoming damage;
- redirection, setup, Encore, Trick and status moves.

It then picks the best pair of actions, with synergy terms (Helping Hand, overkill, Follow Me + Protect). 8% of the time it makes an exploratory choice.

**Matchup preparation** (all pilots, `src/prep.mjs`)

A single preview pick is predictable, and in a fixed pairing it can be met every game by the one opposing pick that beats it.

Example: Floette vs Mega Heatran Trick Room.
- With one fixed pick per side, Floette won 7% (lookahead) / 9% (greedy).
- Brute-forcing all 126 × 126 bring / lead / Mega combinations with the greedy pilot gave single cells of 0% and 100%.
- Solving that matrix as a game gives Floette about 58%.

The first number was decided at team preview by which fixed pick happened to counter the other, not by the teams.

So before each pairing, both teams prepare, as players do with open team sheets:
1. **Candidates.** Each side samples its own preview with extra noise, separately for each Mega it could use. The noise varies the four Pokémon brought but never the Mega choice: without this step the Raichu team only ever considered Mega Salamence against Mega Froslass, which hits Salamence 4× with Blizzard. It keeps the 4 most frequent choices of four (split across the Megas), each with all 6 lead pairs, giving 24 candidates. Leads must be enumerated: the preview's own lead choice barely varies.
2. **Matrix.** Every pair of candidates (24 × 24) is played twice with the greedy pilot, once from each side, and the zero-sum game is solved by multiplicative weights.
3. **Best response.** Each side then tries *every* legal pick (each four, each lead pair, each Mega) against the other side's equilibrium mix, adds its 4 best to its candidates, and the enlarged game is solved again. This catches picks the side's own preview would never make.
4. **Play.** At team preview in each game, each side samples its choice from its equilibrium mix.

Checked against the full 126 × 126 matrix (greedy pilot; prepared = realised win rate, 200 games for each of four preparation seeds):

| Matchup | One fixed pick | Prepared, steps 1–2 only | Prepared, all steps (mean of 4 seeds) | Full-matrix game value |
|---|---|---|---|---|
| Floette vs Mega Heatran TR (g10) | 9% | 53–67% | 58% (50–66) | 58% |
| Floette vs Mega Camerupt TR (g05) | 36% | 60–72% | 62% (59–71) | 70% |
| Floette vs Rain / Golisopod (g17) | 88% | 32–57% | 44% (37–53) | 44% |
| Raichu vs Froslass / Sneasler veil (g03) | 27% | 9–40% | 42% (36–48) | 43% |

The last row is why steps 1 and 3 exist. With steps 1–2 only (and candidates not split by Mega), Raichu's candidates all used Mega Salamence. The tournament's preparation seed for that pairing gave Raichu 9%, and both pilots reported 8%: both tournaments use the same preparation seed for a pairing, so their agreement was not independent evidence. A single pairing still moves by about ±6 points between preparation seeds. Preparation costs about 5 s per pairing.

Effect across the whole tournament of the first version (steps 1–2, 23 teams + ablation copies vs the 17-list gauntlet):

| | Without preparation | With preparation |
|---|---|---|
| Pairings more lopsided than 90–10 (lookahead / greedy) | 9.7% / 13.2% | 2.5% / 2.7% |
| Mean distance of a pairing from 50% | 20.3 / 23.3 points | 14.8 / 14.8 points |
| Agreement of the two pilots on team win rates (Pearson r) | 0.55 | 0.76 |
| Correlation with real win rates (Spearman, lookahead / greedy) | −0.02 / −0.18 | −0.14 / −0.21 |

The pilots now agree with each other much more, but still not with real results.

With the current version (Mega-split candidates and the best-response step), pairings more lopsided than 90–10 fall further, to 0.0% / 0.6%. Agreement between the two pilots is back down to r = 0.56, and correlation with real win rates is Spearman −0.24 / −0.26. Tournaments use it by default; pass `--prep 0` for the old single pick.

**Noise from preparation.** Because the prepared mix is re-solved for every pairing, even a 2-point spread change can move the mix, and with it a single matchup by up to 20 points. Testing spread changes on all six of our teams (template vs tuned, same seeds, 3 greedy-pilot seeds and 2 pool seeds of 1,224–2,720 games each), a team's whole-gauntlet win rate moved by ±2–3 points from seed to seed. Differences smaller than about 3 points between two versions of a team need several preparation seeds before they mean anything.

**Trick Room plan** (all pilots)

Team preview:
- Teams with a Trick Room setter get a second candidate plan, valued with the speed order reversed so slow Pokémon move first.
- The team uses that plan when it scores clearly better than the normal plan (by a margin of 15).
- On the plan, the team brings a setter and leads with it.

In battle, a side on the plan:
- sets the room on turn 1;
- covers the setter: the partner's Fake Out goes to whoever threatens the setter most, and Follow Me / Rage Powder get a bonus;
- never sets the room twice in one turn and never cancels its own room;
- doesn't switch the setter out before the room is up;
- favours Pokémon that are slower than the foes when switching in under its own room.

Opponents focus a setter whose room isn't up yet, and use Fake Out to stop it. Switching and replacement scores are speed-aware: under Trick Room the slower Pokémon is treated as moving first.

**SearchAI** (1-turn lookahead, about 35 ms per game; 2 turns when Trick Room is at stake)
- Takes the heuristic's best 8 action pairs.
- For each pair, simulates the coming turn twice against each of the opponent's 3 most likely replies (weights 0.5 / 0.3 / 0.2).
- Scores each resulting position by:
  - remaining Pokémon, weighted by HP and status;
  - boosts, Tailwind and screen turns, and Trick Room turns times how much the room favours each side;
  - whether the Mega is still unused.
- Picks the pair with the best 0.7 × expected + 0.3 × worst-case score.
- When Trick Room is up, or a side playing for it has a setter on the field, it simulates two turns: the candidate turn, then one turn of the heuristic policy for both sides. This is because the room only pays off on the turns after it goes up.
- In mirror matches on the gauntlet teams it beats the heuristic pilot about 66% of the time.

**Effect of the Trick Room plan** (measured before matchup preparation was added). Every pair of the 23 teams was played twice: once with team A on the new pilot and team B on the previous (committed) pilot, and once with the pilots swapped. Seeds were the same in both versions. The previous pilot playing both sides gives the baseline.

| | Trick Room teams | Other teams | All games |
|---|---|---|---|
| Greedy pilot, old → new | 38.1% → **56.3%** | 52.2% → 50.7% | 49.8% → 51.6% |
| Lookahead pilot, old → new | 40.2% → **44.2%** | 50.5% → 50.0% | 48.7% → 49.0% |

The four Trick Room teams are Camerupt, Mega Heatran, Gardevoir/Gengar and ours.
- With the greedy pilot the gain is large. Camerupt goes from 19% to 62% against the old pilot. Before the change, Trick Room teams set the room in 1–40% of games; now it's 43–87%.
- The lookahead pilot gains less. Its opponents also look ahead and focus the setter. A rule forcing it to always set the room made it worse (38.6%), so it decides case by case.
- Changes for the other teams are within noise.

## Validation and limits

`docs/RESULTS.md` compares simulated win rates of the gauntlet teams with their real
tournament win rates. Read that comparison with these points in mind:

- **Selection bias.** Real win rates on Pikalytics depend on the players as much as on the team. The high-WR lists in the gauntlet were picked *because* they had a high WR in small samples, so they are biased upwards. The most-used lists are piloted by many average players and sit near 47–48%.
- **Pilot skill.** All the simulated pilots are far weaker than good human players. They don't predict the opponent and they don't play around Protect. Teams that need precise sequencing (double weather, Shadow Tag and, to a lesser degree since the Trick Room plan was added, Trick Room) are likely to be under-rated. Straightforward spread-damage teams are likely to be over-rated.
- **Robustness check.** Results are reported for each pilot style as well as pooled. A team that does well under every style is more convincing than one that only does well under one.

Reproduce:

```bash
node scripts/build-gauntlet.mjs
node scripts/make-ablation.mjs
node scripts/tournament.mjs --pilots pool --games 216 --teams teams,results/ablation --ours-vs-ours 1 --out results/tournament-pool.json
node scripts/report.mjs
```
