# Pokémon Champions — Reg M-D Doubles teams

_Season M-9 / Regulation M-D (2 Dec 2026 – 3 Mar 2027). Bring 6, pick 4, level 50, one Mega per battle, Species + Item Clause._

Pastes import directly into Pokémon Showdown's `[Gen 9 Champions] VGC 2026 Reg M-D`. The `EVs:` line holds **Stat Points** (max 32 per stat, 66 in total), which is how Showdown stores SP for Champions. Every spread was produced by `scripts/build-teams.mjs`, either from named benchmarks or by the meta-wide tuner (`tune` in `teams/specs.mjs`; see below). The benchmark log for each team, with exact damage rolls, is in `teams/<team>.benchmarks.md`.

## How these were chosen and tested

1. **Meta data.** Pikalytics Champions tournament usage for Reg M-D: 6,240 team lists, updated 16–17 Dec 2026. I pulled moves, items and abilities for the meta threats (`meta/threats.txt`, `meta/sets-extra.txt`), plus win rates and undefeated or top-cut team lists.
2. **Archetype selection by real results.** Every team is built on an archetype that has repeatedly won or gone undefeated in Reg M-D events. This is the strongest evidence available, because it comes from real games between real players.
3. **Spreads by calculation.** Champions has no public SP data. Sets with a defensive job get the *maximum-offense* allocation that still survives named meta attacks; every other set is tuned against all 47 distinct meta sets: it keeps every Speed relation (ties included), every OHKO and 2HKO (guaranteed OHKOs stay guaranteed), and puts the rest where it survives the most meta attacks. Both searches check every legal SP split against a damage calculator that mirrors Showdown's Champions formula, using worst-case max rolls with no crit.
4. **Simulated tournament** ([RESULTS.md](RESULTS.md)). A purpose-built doubles simulator ([SIMULATOR.md](SIMULATOR.md)) played each team against a **gauntlet of 17 real tournament lists**, under **six AI pilot styles** (greedy, lookahead, aggressive, cautious, minimax, erratic) in every combination:
   - the gauntlet includes the four most-used lists, the highest-win-rate lists, Trick Room, rain, sun and veil;
   - 87,696 games, 216 per pairing, split evenly over the 36 pilot pairings.
5. **Legality.** Every set is checked against the Champions learnsets, legal-item list and SP limits extracted from Showdown's `champions` mod (`npm run validate`).

**How much to trust the simulation.** The simulator's win rates for the gauntlet lists do **not** correlate with those lists' real tournament win rates (Spearman ρ = −0.22, Pearson r = −0.30 over the pilot pool; between −0.20 and −0.31 for each style on its own, so no pilot style fixes it). There are three reasons:
- the high-WR lists were selected *for* their WR in small samples;
- real WR reflects pilots as much as teams;
- the AI pilots are weak at double weather, redirection and Trick Room. The Archaludon sun/rain list simulates last (#23) despite a 63% real WR. The Trick Room lists sit at #15, #20 and #22, even with the AI's dedicated Trick Room plan.

**Matchup numbers since matchup preparation.** All pilots now prepare each pairing like players reading an open team sheet: they solve the bring / lead game and vary their picks (see [SIMULATOR.md](SIMULATOR.md)).
- Before this, team preview made one predictable pick, and a fixed pick on one side often hard-countered the other side's. 10–13% of all pairings ended more lopsided than 90–10. Now under 1% do.
- Preparation also tries every legal pick as a best response, so a team is no longer judged by picks its own preview would never make (this is what made Raichu vs Froslass veil look like 8%).
- Many individual matchups moved by 20–40 points. Floette vs Mega Heatran Trick Room went from 7% to 50% / 65%. Matchup numbers from before this change were partly a preview lottery.

So read the simulation as a stress test under equal, mediocre piloting, not a forecast. It is most useful for:
- finding bad matchups;
- comparing variants of the *same* team (e.g. the Incineroar spread below);
- checking that a team holds up under every pilot style, not just on average.

Real tournament results stay the primary evidence.

The static matchup score from `npm run analyze` is a coverage/damage profile, **not** a win-rate predictor.

## Ranking

| # | Team | Real-world evidence | Simulation vs the 17-list gauntlet (all six pilot styles) |
|---|---|---|---|
| 1 | **Mega Floette Goodstuff** | Exact list 67-33 (67%, 19 players), incl. 9-1, 6-0, 5-0 runs; Kingambit/Mega Garchomp variant 68% | **62.3% — #1 of 23 overall**, and above the average team under every one of the six styles (+6 to +17 points). Closest matchup: Mega Heatran Trick Room (47%) |
| 2 | **Mega Salamence / Kingambit / Arcanine-H** *(new)* | Source list is the highest-WR list on Pikalytics: 52-17 (75.4%, 10 players) | 48.5% (#16), below its source list (52.8%, #8), which it edges head-to-head (52%). Weak to Froslass / Garchomp veil (29%) and Mega Heatran Trick Room (38%) |
| 3 | **Mega Raichu-Y / Mega Salamence** | The Primarina version went 12-0 and 7-0; the Basculegion version is 90-52 (63%). We now run Gholdengo over Primarina (see below) | 56.8% — #4 overall, above the average team under every style (+4 to +8). Weakest into Whimsicott / Floette / Zard Tailwind (43%) |
| 4 | **Mega Tyranitar Sand** | Exact list went 11-0, 5-0, 5-1 and 7-2 | 49.8% (#14): weak to Mega Salamence / Basculegion (31%), Mega Salamence / Arcanine (35%) and the most-used Zard / Whimsicott list (39%) |
| 5 | **Charizard-Y / Metagross Psychic Terrain** | Exact list 114-72 (61%, 33 players); 12-0, 11-0, 11-1 runs | 51.5% (#12), but 75% when the lookahead pilot plays it (+11 over the average team, the biggest gain from careful play among ours). It needs good sequencing; real players should do better than the pooled number. |
| 6 | **Mega Gardevoir Trick Room** *(new)* | Core of a 13-1 top-cut list (AdityaKS) | 41.6% (#21). Level with the original list (41.3%), which it narrowly loses to head-to-head (47%). Very weak to Whimsicott / Floette / Zard Tailwind (25%). **Experimental.** |

The ranking leans on real results first. Simulation supports Floette and Raichu as the top two of ours: they are the only two that beat the average team under all six pilot styles. Sun, Sand and Kingambit follow (49–52%), and Gardevoir Trick Room is last (42%).

**Change made because of the simulation:** Floette's Incineroar went from a pure-bulk benchmark spread (Impish 19 HP / 31 Def / 16 SpD) to **Adamant 32 HP / 32 Atk**.
- The bulky spread was the main drag on the team: 55% → 66% vs the gauntlet under the lookahead AI, and 66% → 68% under the greedy AI (measured before the Trick Room pilot update). Both AIs agree, and it is the best of four tested spreads.
- With 183 Atk, Flare Blitz OHKOs AV Rillaboom, Gholdengo and Mega Raichu-Y (100%) and Sneasler (88%). Throat Chop OHKOs Latios and Mega Gengar.
- Caveat: the spread was picked using this same gauntlet, so its final score is slightly optimistic.

**What the spread ablation shows.** The ablation in [RESULTS.md](RESULTS.md) copied every team with standard 2/32/32-style spreads.
- Under the pilot pool, our spreads gain +3.1 points against the gauntlet on average (Floette +9.8, mostly the Incineroar spread above; Kingambit −1.8). Head-to-head, ours beat naive 51% of the time.
- Treat the per-team numbers as fragile: they have moved by several points with every pilot version, and spread effects of a few points are within what a change of preparation seed moves (±2–3 points, see [SIMULATOR.md](SIMULATOR.md)).

**No more template spreads.** Earlier versions ran 19 sets on template spreads (2 / 32 / 32 or 32 / 32 / 2). They are now tuned against the whole meta (`src/tune.mjs`), with the result logged in each `teams/<team>.benchmarks.md`.
- **Most fast attackers keep 32 Speed / 32 attack**, and only the 2 spare points move. That is not laziness: every Speed point is a speed tie with the meta's own max-Speed sets (Sneasler, Mega Salamence and Mega Froslass at 189; Mega Raichu-Y and Mega Gengar at 200), and every attack point holds a KO.
- **Excadrill** needs only 19 Speed: 139 doubles to 278 in sand, one point above Regieleki. The freed points go to Def / SpD, so it survives the strongest attack of 26 of 46 meta sets instead of 22.
- **Gholdengo** (both teams) drops from 32 HP to a split: Raichu team 15 HP / 12 Def / 32 SpA / 7 SpD, Sand team 21 HP / 8 Def / 32 SpA / 3 SpD. Each still meets its benchmarks and gains a survival or two.
- **Mega Metagross** 4 HP / 30 Atk (+2 meta attacks survived, no KO lost), **Mega Gengar** 31 SpA / 3 SpD (+2), **Mega Charizard-Y** 1 HP / 1 Def (+1), **Whimsicott** 12 Def / 22 SpD instead of 32 HP (same survivals, more bulk).
- In the simulator the tuned teams were level with the template versions: mean −0.4 points over five A/B runs (3 greedy seeds, 2 pool seeds), every team within noise. The tuned spreads are kept because they are better on paper and cost nothing in simulation.

---

## 1. Mega Floette Goodstuff — `teams/floette-goodstuff.txt`

**Identity:** two Fake Outs (Incineroar, Rillaboom), Intimidate and Grassy Terrain give you board control. Inside that you choose a Mega per matchup:
- **Mega Floette** (Fairy Aura): bulky Calm Mind with a spread Dazzling Gleam.
- **Mega Garchomp-Z** (Dragon, Levitate, 223 Speed): fast special nuke.

Choice Scarf Basculegion closes games with Last Respects.

**Key numbers (from the calc):**
- Floette Dazzling Gleam (spread) **OHKOs** Mega Salamence, Mega Staraptor and Life Orb Garchomp; Moonblast OHKOs Sneasler, Regidrago and Mega Raichu-Y (and would OHKO Regieleki/Whimsicott but for their Focus Sash).
- Floette survives Sneasler Dire Claw (81–97%) and Grassy-Terrain Wood Hammer from AV Rillaboom (84–99%) with **no SpA sacrificed** (24 HP / 10 Def / 32 SpA).
- Sneasler (Grassy Seed → +1 Def, Unburden 378 Speed from turn 1) Close Combat **OHKOs** Shuca Heatran and Life Orb Kingambit.
- Adamant 32 HP / 32 Atk Incineroar: Flare Blitz OHKOs AV Rillaboom (108–129%), Gholdengo, Mega Raichu-Y and usually Sneasler (88%). It no longer survives Sneasler Close Combat (108–129%); Intimidate and Fake Out are what keep it safe.
- Jolly Scarf Basculegion needs only 24 Spe (201) to clear Mega Raichu-Y (200), Sneasler, Mega Froslass and Whimsicott. Last Respects at one faint OHKOs Mega Raichu-Y, and Wave Crash OHKOs Shuca Heatran.
- Mega Garchomp-Z Power Gem OHKOs Mega Charizard-Y; Draco Meteor OHKOs Regidrago; Earth Power OHKOs Mega Raichu-Y 75% of the time.

**Leads**
- *Default:* **Rillaboom + Sneasler**. Fake Out the bigger threat while Sneasler activates its Seed and Close Combats. Floette and Incineroar sit in the back.
- *Vs Trick Room (Farigiraf/Sinistcha):* **Incineroar + Sneasler**. Double-target the setter: Fake Out plus Close Combat or Dire Claw. Armor Tail blocks Fake Out, so into Farigiraf use Close Combat + Throat Chop.
- *Vs Charizard-Y / Heatran / Raichu-Y:* bring **Garchomp** as the Mega instead of Floette.

**Watch out for**
- **Mega Heatran / Farigiraf Trick Room (simulation: 47%, our closest matchup):** this was 7% / 9% while the AI made the same predictable preview pick every game. Their Helping Hand Wood Hammer from Rillaboom OHKOs Mega Floette on turn 1, Mega Staraptor's Brave Bird OHKOs Sneasler, and Grassy Glide OHKOs Basculegion.
  - **Bring Floette, Incineroar, Sneasler and Rillaboom; leave Garchomp and Basculegion home.**
  - **Lead Incineroar + Sneasler or Floette + Sneasler** (78–80% against the list's prepared mix of leads, lookahead AI, 40 games each). Intimidate blunts Rillaboom and Staraptor, and Sneasler's Close Combat goes into Farigiraf (Armor Tail blocks Fake Out).
  - Avoid leading Floette + Rillaboom with Sneasler + Basculegion behind, the AI's old default (28%).
- **Rain / Mega Golisopod (simulation: 51%, was 35% / 34%):** Pelipper's Tailwind and rain Weather Ball, plus Archaludon's one-turn Electro Shot in rain.
- **Mega Salamence / Arcanine / Kingambit (simulation: 54%):** lead Incineroar + Rillaboom for double Fake Out and Intimidate, and keep Floette's Dazzling Gleam for Salamence.
- **Kingambit:** LO Iron Head OHKOs Floette (118–141%). Don't Intimidate into Defiant; Sneasler CC OHKOs it.
- **Specs Gholdengo:** Make It Rain OHKOs Floette, and Good as Gold blocks Parting Shot. Incineroar's Flare Blitz OHKOs it (112–133%), or use Basculegion.
- **Sun:** Weather Ball beats Rillaboom. Garchomp-Z's Power Gem is the out.

---

## 2. Mega Salamence / Kingambit / Arcanine-Hisui — `teams/salamence-kingambit-arcanine.txt` *(new)*

**Where it comes from:** this is the highest-win-rate Reg M-D list on Pikalytics (52-17, 75.4% over 10 players). The sample is small, so its real WR is inflated by selection. In the six-pilot simulation it is mid-table (48.5%) and below the source list (52.8%), though it edges the source list head-to-head (52%). It does slightly worse than the average team under the search pilots (−5 lookahead, −4 minimax), so the pooled number is not hiding a team that needs careful play. Keep it as the second-choice Salamence build; the source list's own spreads may be the safer pick.

**Identity:**
- Two Megas: **Mega Salamence** (Aerilate Hyper Voice + Tailwind) and **Mega Raichu-Y** (No Guard Zap Cannon / Focus Blast).
- Fake Out from Sneasler, Raichu and Rillaboom.
- Two priority cleaners: **Kingambit** (Sucker Punch, Defiant) and **Arcanine-Hisui** (Extreme Speed, Rock Head Head Smash).

**Key numbers**
- Mega Salamence Hyper Voice (spread) OHKOs Whimsicott (100%) and Sneasler (94%).
- Arcanine-H Head Smash (no recoil with Rock Head) OHKOs Mega Charizard-Y, Mega Froslass, Mega Raichu-Y and Incineroar, and does 81–95% to Primarina.
- Kingambit (Adamant 32 HP / 32 Atk, Life Orb) survives Shuca Heatran's Heat Wave (73–87%) and LO Garchomp's Stomping Tantrum. Kowtow Cleave OHKOs Gholdengo, Mega Raichu-Y and Indeedee-F, and beats Mega Metagross 81% of the time. Sucker Punch OHKOs Mega Froslass.
- Rillaboom uses the same benchmark spread as the Floette team: it survives Heatran Heat Wave, Mega Salamence Hyper Voice and Sneasler Dire Claw.

**Leads**
- *Default:* **Sneasler + Salamence**. Fake Out plus Tailwind turn 1, then spread Hyper Voice.
- *Vs Trick Room:* **Sneasler + Kingambit**. Fake Out the setter and Kowtow Cleave or Sucker Punch it.
- *Vs Psychic Terrain:* lead Salamence (Flying, so it isn't grounded) and Arcanine. Your priority moves into grounded foes are blocked.

**Watch out for**
- **Trick Room** (simulation: Mega Heatran TR 38%; Mega Gardevoir / Gengar TR 51%). Shadow Tag traps your pair, and Trick Room turns your speed against you. Bring Kingambit and Rillaboom, and focus the setter on turn 1.
- **Froslass / Garchomp veil** (29%, the worst matchup) and Latios / Annihilape veil (35%): Froslass Blizzard is 4× on Salamence, and Close Combat OHKOs Kingambit.

---

## 3. Mega Raichu-Y / Mega Salamence Offense — `teams/raichu-salamence-offense.txt`

**Identity:** relentless pressure.
- Mega Raichu-Y has **No Guard**, so 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss.
- Mega Salamence's Aerilate Hyper Voice is a spread Flying STAB.
- Rillaboom and Raichu provide double Fake Out.
- Heatran (Shuca) and **Gholdengo** round out the core. Gholdengo replaced Primarina in Dec 2026 after simulation (below).

**Key numbers**
- Raichu-Y Zap Cannon **OHKOs** bulky Primarina and Scarf Basculegion; Focus Blast OHKOs LO Kingambit and does 76–90% to Shuca Heatran.
- Mega Salamence Hyper Voice (spread) OHKOs Sneasler 94% of the time; Draco Meteor OHKOs Regidrago.
- Heatran (32 HP / 32 SpA, 1 Spe to beat uninvested Heatran) survives Grassy High Horsepower (57–67% thanks to Shuca), Primarina Hyper Voice and Mega Garchomp-Z Earth Power. Earth Power OHKOs Mega Raichu-Y 94% of the time.
- Specs Gholdengo (Modest 15 HP / 12 Def / 32 SpA / 7 SpD) survives Shuca Heatran Heat Wave (76–92%), Mega Froslass Shadow Ball (85–99%) and Grassy High Horsepower (62–73%).
  - Spread Make It Rain OHKOs Mega Froslass even through Aurora Veil, and always OHKOs Mega Floette (101–119%).
  - It is immune to Fake Out, Close Combat and Dire Claw's poison, takes 20–24% from Blizzard, and Good as Gold blocks Encore, Parting Shot and status.
  - Kowtow Cleave OHKOs it.
- Lightning Rod Raichu redirects Electric moves until it Mega-evolves.

**Leads**
- *Default:* **Raichu + Rillaboom**. Fake Out the more threatening foe, Mega-evolve, Zap Cannon. Salamence (Tailwind) and Heatran in the back.
- *Vs Floette/Incineroar balance:* **Salamence + Raichu**. Double Intimidate, Tailwind, then Focus Blast/Zap Cannon.

**Watch out for:** Psychic Terrain teams (your Fake Outs are dead), Mega Froslass Blizzard (OHKOs Salamence), Kingambit (Kowtow Cleave OHKOs Gholdengo).

**The Froslass veil fix.** The Froslass / Regieleki / Sneasler veil list was this team's worst matchup in simulation (8% / 8%). Most of that was a simulator flaw: the AI only ever prepared Mega Salamence for this matchup. The true value of the bring / lead game was about 43%, a modest disadvantage. No single move or item swap fixed it reliably: Fake Out or Throat Chop on Sneasler, and Fire Blast or Heat Wave on Salamence, all moved it by noise only. **Gholdengo for Primarina** did:
- vs this list: 34% → 60% (greedy) and 48% → 65% (lookahead) on fresh seeds (56% in the six-pilot tournament);
- vs the whole gauntlet: 50% → 58% (greedy) and 59% → 60% (lookahead).

This departs from the exact 12-0 list, which ran Primarina; the original six is in the git history if you prefer the proven version.

---

## 4. Mega Tyranitar Sand — `teams/tyranitar-sand.txt`

**Identity:**
- Mega Tyranitar sets sand. Sand Rush Excadrill (Focus Sash) then moves at 278 Speed, just above Regieleki, and Mega Tyranitar can Dragon Dance.
- Sinistcha's Rage Powder and Hospitality and Mega Staraptor's Intimidate and Tailwind (Contrary Close Combat raises its defenses) cover the support side.
- Milotic's Competitive punishes the meta's Intimidate spam, and Specs Gholdengo hits from the back.
- Tyranitar can also win the weather war against Charizard-Y's sun and Froslass's snow: whichever weather is set last stays.

**Key numbers**
- Mega Tyranitar Knock Off OHKOs Mega Raichu-Y. After one Dragon Dance (134 Spe → 201) it outspeeds max-Speed Mega Raichu-Y, and in sand it takes only 57–67% from Primarina Moonblast.
- Excadrill High Horsepower OHKOs Mega Raichu-Y and does 82–97% to Shuca Heatran.
- Mega Staraptor Brave Bird OHKOs Sneasler and AV Rillaboom; Close Combat OHKOs Kingambit.
- Specs Make It Rain OHKOs Mega Floette and 2HKOs Primarina and Rillaboom (spread).
- Milotic (Bold 25 HP / 11 Def / 30 SpD) survives Grassy Glide and Mega Raichu-Y Zap Cannon. Sinistcha survives a single-target Heat Wave, Froslass Shadow Ball and Mega Salamence Hyper Voice.

**Leads**
- *Default:* **Tyranitar + Excadrill** (immediate sand, Protect + Rock Slide / High Horsepower).
- *Vs Fake Out-heavy:* **Sinistcha + Tyranitar**. Rage Powder lets Tyranitar Dragon Dance.

**Watch out for:** Sneasler and Mega Staraptor Close Combat (4× on Tyranitar), and Rillaboom Wood Hammer on Excadrill once the Sash is broken. In simulation the Mega Salamence lists (31% / 35%) and the most-used Zard / Whimsicott list (39%) are the bad matchups.

---

## 5. Charizard-Y / Metagross Psychic Terrain — `teams/sun-psyterrain-tailwind.txt`

**Identity:** Indeedee-F's Psychic Terrain makes **opposing Fake Out, Grassy Glide, Sucker Punch, Aqua Jet and Prankster moves fail against our grounded Pokémon**. That's Rillaboom (61% usage), Sneasler/Raichu/Incineroar Fake Out, Kingambit Sucker Punch and Basculegion Aqua Jet. Whimsicott sets Tailwind. Follow Me + Rocky Helmet absorb attacks. The Mega is Charizard-Y (sun) or Metagross (terrain-boosted Psychic Fangs), backed by Life Orb Regidrago.

**Key numbers**
- Mega Metagross Psychic Fangs in terrain OHKOs Sneasler with a huge margin (5–6×). Iron Head OHKOs Mega Floette.
- Mega Charizard-Y Heat Wave in sun OHKOs LO Kingambit (spread) and does 90–105% to AV Rillaboom. Weather Ball OHKOs Rillaboom and Mega Froslass and breaks Focus Sash on Whimsicott/Regieleki.
- Regidrago (32 SpA / 32 SpD / 2 Def — HP investment is inefficient on base-200 HP) survives Sneasler Close Combat (62–74%). Its spread Dragon Energy 2HKOs both AV Rillaboom and bulky Incineroar.
- Psychic Seed Sneasler: +1 SpD and Unburden in our terrain; Close Combat OHKOs Heatran.
- Indeedee-F (9 HP / 32 Def / 25 SpD Calm) survives Sneasler CC, Incineroar Throat Chop and sun Charizard Heat Wave.

**Leads**
- *Default:* **Indeedee-F + Whimsicott**. Tailwind plus Follow Me. Pivot into Charizard or Metagross with Regidrago.
- *Vs Rillaboom/Fake Out-heavy:* **Indeedee-F + Sneasler** (Seed activates immediately; their Fake Out does nothing to our grounded side).
- *Vs Trick Room:* Whimsicott + Sneasler; Encore the setter (without terrain up) or double into it.

**Caveats**
- Our own terrain also blocks **our** Prankster Encore and Fake Out into grounded foes. Use Encore before Indeedee comes in, or into Flying/Levitate targets.
- Charizard is Flying-type, so it isn't grounded: Fake Out still hits it.
- Kingambit's Kowtow Cleave OHKOs Indeedee-F no matter the spread. Keep Indeedee out of its line or Protect.

---

## 6. Mega Gardevoir Trick Room — `teams/gardevoir-trickroom.txt` *(new, experimental)*

**Where it comes from:** the core of AdityaKS's 13-1 top-cut list (Regidrago, Indeedee-F, Mega Gardevoir, Talonflame, Terrakion, Mega Gengar), rebuilt with Trick Room spreads.
- In simulation it is the weakest of ours: 41.6%. Like every Trick Room list it gains from careful play (+6 over the average team under the search pilots compared with the simple ones), but it is below average under all six styles.
- It is level with the original list (41.3%) and narrowly loses the head-to-head (47%).
- Its bad matchups are the Tailwind and Floette teams: Whimsicott / Floette / Zard (25%), Floette / Kingambit / Mega Garchomp (27%) and most-used Zard / Whimsicott (31%).
- Treat it as an option for players comfortable with Trick Room, not a proven pick.

**Identity:**
- Indeedee-F sets Psychic Terrain, which blocks Fake Out and other priority moves into our grounded Pokémon. It uses Follow Me, and either Indeedee or Gardevoir sets Trick Room.
- **Mega Gardevoir** (Quiet, 0 Spe) gets Pixilate on Hyper Voice. Expanding Force becomes a 120 BP spread move in terrain.
- Talonflame (Gale Wings Tailwind) and Mega Gengar (Shadow Tag) are the fast mode.

**Key numbers**
- Mega Gardevoir (28 HP / 30 Def / 8 SpA Quiet) survives Sneasler Dire Claw (84–99%) and Shuca Heatran Flash Cannon (68–82%).
  - Hyper Voice (spread) OHKOs LO Garchomp.
  - Terrain Expanding Force (spread) OHKOs Sneasler and Mega Raichu-Y.
- Indeedee-F (Sassy 9 HP / 32 Def / 25 SpD) survives LO Kingambit Iron Head, Sneasler Dire Claw and a single-target Heat Wave.
  - It does **not** survive Kowtow Cleave (142–169%).
  - It is in Wood Hammer KO range in Grassy Terrain (69% chance).

**Leads:** Indeedee-F + Gardevoir. Indeedee uses Follow Me while one of them sets Trick Room; the other carries Trick Room as a backup if the first setter is taunted or KO'd. Never click Trick Room with both in the same turn: the second use cancels the room. Into Tailwind teams, Talonflame + Terrakion.

## Meta notes for Reg M-D (from the data)

- **Rillaboom is on 61% of teams.** Grassy Glide priority plus Fake Out is the format's baseline. Psychic Terrain, Armor Tail (Farigiraf) and Flying/Fire Pokémon are the structural answers.
- **No Safety Goggles, Covert Cloak, Clear Amulet, Booster Energy or Loaded Dice exist in Champions**, and Amoonguss, Urshifu and Tornadus are not in the roster. Fake Out, Intimidate and Rage Powder are therefore much harder to play around than in Scarlet/Violet.
- **Champions mechanics changes:** full paralysis is 1/8 (not 1/4); sleep lasts at most 2 turns; freeze thaws by turn 3; Rock Slide is 95% accurate with a 20% flinch chance. That makes Zap Cannon paralysis and Rock Slide flinches less swingy than you may be used to.
