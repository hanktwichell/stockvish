# Pokémon Champions — Reg M-D Doubles teams

_Season M-9 / Regulation M-D (2 Dec 2026 – 3 Mar 2027). Bring 6, pick 4, level 50, one Mega per battle, Species + Item Clause._

Pastes import directly into Pokémon Showdown's `[Gen 9 Champions] VGC 2026 Reg M-D`. The `EVs:` line holds **Stat Points** (max 32 per stat, 66 in total), which is how Showdown stores SP for Champions. Every spread was produced by `scripts/build-teams.mjs` from the benchmarks in `teams/specs.mjs`. The benchmark log for each team, with exact damage rolls, is in `teams/<team>.benchmarks.md`.

## How these were chosen and tested

1. **Meta data.** Pikalytics Champions tournament usage for Reg M-D: 6,240 team lists, updated 16–17 Dec 2026. I pulled moves, items and abilities for the meta threats (`meta/threats.txt`, `meta/sets-extra.txt`), plus win rates and undefeated or top-cut team lists.
2. **Archetype selection by real results.** Every team is built on an archetype that has repeatedly won or gone undefeated in Reg M-D events. This is the strongest evidence available, because it comes from real games between real players.
3. **Spreads by calculation.** Champions has no public SP data. Each spread is the *maximum-offense* allocation that still survives named meta attacks. The optimizer exhaustively checks every legal SP split and nature against a damage calculator that mirrors Showdown's Champions formula, using worst-case max rolls with no crit.
4. **Simulated tournament** ([RESULTS.md](RESULTS.md)). A purpose-built doubles simulator ([SIMULATOR.md](SIMULATOR.md)) played each team against a **gauntlet of 17 real tournament lists**, run under two different AI pilots:
   - the gauntlet includes the four most-used lists, the highest-win-rate lists, Trick Room, rain, sun and veil;
   - 162,000+ games in total, 100–300 games per pairing.
5. **Legality.** Every set is checked against the Champions learnsets, legal-item list and SP limits extracted from Showdown's `champions` mod (`npm run validate`).

**How much to trust the simulation.** The simulator's win rates for the gauntlet lists do **not** correlate with those lists' real tournament win rates (Spearman ρ = −0.24 / −0.26, Pearson r = −0.18 / −0.38 for the lookahead / greedy pilots). There are three reasons:
- the high-WR lists were selected *for* their WR in small samples;
- real WR reflects pilots as much as teams;
- the AI pilots are weak at double weather, redirection and Trick Room. The Archaludon sun/rain list simulates last (#23) despite a 63% real WR. The Trick Room lists sit at #15, #21 and #22, even with the AI's dedicated Trick Room plan.

**Matchup numbers since matchup preparation.** Both pilots now prepare each pairing like players reading an open team sheet: they solve the bring / lead game and vary their picks (see [SIMULATOR.md](SIMULATOR.md)).
- Before this, team preview made one predictable pick, and a fixed pick on one side often hard-countered the other side's. 10–13% of all pairings ended more lopsided than 90–10. Now under 1% do.
- Preparation also tries every legal pick as a best response, so a team is no longer judged by picks its own preview would never make (this is what made Raichu vs Froslass veil look like 8%).
- Many individual matchups moved by 20–40 points. Floette vs Mega Heatran Trick Room went from 7% to 50% / 65%. Matchup numbers from before this change were partly a preview lottery.

So read the simulation as a stress test under equal, mediocre piloting, not a forecast. It is most useful for:
- finding bad matchups;
- comparing variants of the *same* team (e.g. the Incineroar spread below);
- checking that a team holds up under both pilots.

Real tournament results stay the primary evidence.

The static matchup score from `npm run analyze` is a coverage/damage profile, **not** a win-rate predictor.

## Ranking

| # | Team | Real-world evidence | Simulation vs the 17-list gauntlet (lookahead / greedy AI) |
|---|---|---|---|
| 1 | **Mega Floette Goodstuff** | Exact list 67-33 (67%, 19 players), incl. 9-1, 6-0, 5-0 runs; Kingambit/Mega Garchomp variant 68% | **56.5% / 65.3% — #1 of 23 overall**; one weak matchup, Mega Salamence / Arcanine (36% / 61%) |
| 2 | **Mega Salamence / Kingambit / Arcanine-H** *(new)* | Source list is the highest-WR list on Pikalytics: 52-17 (75.4%, 10 players) | 55.3% / 48.3% (#11); level with its source list (57.8% / 49.1%). Weak to Mega Heatran Trick Room (32% / 24%) |
| 3 | **Mega Raichu-Y / Mega Salamence** | The Primarina version went 12-0 and 7-0; the Basculegion version is 90-52 (63%). We now run Gholdengo over Primarina (see below) | 58.0% / 59.1% — #4 overall, the most consistent across the two pilots. Weak to Whimsicott / Floette / Zard Tailwind (31% / 69%) |
| 4 | **Mega Tyranitar Sand** | Exact list went 11-0, 5-0, 5-1 and 7-2 | 54.6% / 47.8% (#13): weak to Mega Salamence / Arcanine (33% / 32%) and the most-used Zard / Whimsicott list (35% / 39%) |
| 5 | **Charizard-Y / Metagross Psychic Terrain** | Exact list 114-72 (61%, 33 players); 12-0, 11-0, 11-1 runs | 58.3% / 47.1% (#9). Best of ours under the lookahead AI, weak under the greedy AI, which under-uses Follow Me and terrain. **Lower confidence.** |
| 6 | **Mega Gardevoir Trick Room** *(new)* | Core of a 13-1 top-cut list (AdityaKS) | 50.2% / 39.5% (#20). Level with the original list (47.2% / 35.9%). Very weak to Whimsicott / Floette / Zard Tailwind (14% / 12%). **Experimental.** |

The ranking leans on real results first. Simulation supports Floette and Raichu as the top two of ours (58–61% average), with Sun, Kingambit and Sand next (51–53%) and Gardevoir Trick Room last (45%).

**Change made because of the simulation:** Floette's Incineroar went from a pure-bulk benchmark spread (Impish 19 HP / 31 Def / 16 SpD) to **Adamant 32 HP / 32 Atk**.
- The bulky spread was the main drag on the team: 55% → 66% vs the gauntlet under the lookahead AI, and 66% → 68% under the greedy AI (measured before the Trick Room pilot update). Both AIs agree, and it is the best of four tested spreads.
- With 183 Atk, Flare Blitz OHKOs AV Rillaboom, Gholdengo and Mega Raichu-Y (100%) and Sneasler (88%). Throat Chop OHKOs Latios and Mega Gengar.
- Caveat: the spread was picked using this same gauntlet, so its final score is slightly optimistic.

**What the spread ablation shows.** The ablation in [RESULTS.md](RESULTS.md) copied every team with standard 2/32/32-style spreads.
- With the current pilots, the pooled gain from the benchmark-optimized spreads is +5.7 / +3.5 points against the gauntlet. It has been positive across the last three pilot versions, but the per-team numbers move a lot between versions (Sun: +0.1 / −2.6 last time, +13.3 / −0.3 now).
- Head-to-head, optimized beats naive only 48% / 51% of the time.
- Many sets are still template spreads (2 / 32 / 32 or 32 / 32 / 2), with no benchmark behind them; see below.

Treat the per-team numbers as fragile. With the first version of the pilots, the same ablation gave Floette +4.6 / +4.4, Kingambit ≈0 and Raichu −4.4 / −6.3, and pooled to no measurable difference. A 2,550-game re-run then put the two Raichu versions level. Spread effects of a few points are within what a change of opposing pilot can move.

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
- **Mega Heatran / Farigiraf Trick Room (simulation: 49% / 51%):** this was 7% / 9% while the AI made the same predictable preview pick every game. Their Helping Hand Wood Hammer from Rillaboom OHKOs Mega Floette on turn 1, Mega Staraptor's Brave Bird OHKOs Sneasler, and Grassy Glide OHKOs Basculegion.
  - **Bring Floette, Incineroar, Sneasler and Rillaboom; leave Garchomp and Basculegion home.**
  - **Lead Incineroar + Sneasler or Floette + Sneasler** (78–80% against the list's prepared mix of leads, lookahead AI, 40 games each). Intimidate blunts Rillaboom and Staraptor, and Sneasler's Close Combat goes into Farigiraf (Armor Tail blocks Fake Out).
  - Avoid leading Floette + Rillaboom with Sneasler + Basculegion behind, the AI's old default (28%).
- **Rain / Mega Golisopod (simulation: 51% / 53%, was 35% / 34%):** Pelipper's Tailwind and rain Weather Ball, plus Archaludon's one-turn Electro Shot in rain.
- **Mega Salamence / Arcanine / Kingambit (simulation: the worst matchup now, 36% / 61%):** lead Incineroar + Rillaboom for double Fake Out and Intimidate, and keep Floette's Dazzling Gleam for Salamence.
- **Kingambit:** LO Iron Head OHKOs Floette (118–141%). Don't Intimidate into Defiant; Sneasler CC OHKOs it.
- **Specs Gholdengo:** Make It Rain OHKOs Floette, and Good as Gold blocks Parting Shot. Incineroar's Flare Blitz OHKOs it (112–133%), or use Basculegion.
- **Sun:** Weather Ball beats Rillaboom. Garchomp-Z's Power Gem is the out.

---

## 2. Mega Salamence / Kingambit / Arcanine-Hisui — `teams/salamence-kingambit-arcanine.txt` *(new)*

**Where it comes from:** this is the highest-win-rate Reg M-D list on Pikalytics (52-17, 75.4% over 10 players). The sample is small, so its real WR is inflated by selection. But under both simulator pilots it is a top-tier team, and with our Kingambit and Rillaboom spreads it scores at least as well as the source list.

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
- **Trick Room** (simulation: Mega Heatran TR 32% / 24%, the worst matchup; Mega Gardevoir / Gengar TR 48% / 60%). Shadow Tag traps your pair, and Trick Room turns your speed against you. Bring Kingambit and Rillaboom, and focus the setter on turn 1.
- Froslass Blizzard (4× on Salamence) and Close Combat on Kingambit (OHKO).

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
- Specs Gholdengo (Modest 32 HP / 32 SpA / 2 SpD) survives Shuca Heatran Heat Wave (72–87%), Mega Froslass Shadow Ball (78–94%) and Grassy High Horsepower (63–74%).
  - Spread Make It Rain OHKOs Mega Froslass even through Aurora Veil (115–137%), and Mega Floette (101–119%).
  - It is immune to Fake Out, Close Combat and Dire Claw's poison, takes 20–24% from Blizzard, and Good as Gold blocks Encore, Parting Shot and status.
  - Kowtow Cleave OHKOs it (114–137%).
- Lightning Rod Raichu redirects Electric moves until it Mega-evolves.

**Leads**
- *Default:* **Raichu + Rillaboom**. Fake Out the more threatening foe, Mega-evolve, Zap Cannon. Salamence (Tailwind) and Heatran in the back.
- *Vs Floette/Incineroar balance:* **Salamence + Raichu**. Double Intimidate, Tailwind, then Focus Blast/Zap Cannon.

**Watch out for:** Psychic Terrain teams (your Fake Outs are dead), Mega Froslass Blizzard (OHKOs Salamence), Kingambit (Kowtow Cleave OHKOs Gholdengo).

**The Froslass veil fix.** The Froslass / Regieleki / Sneasler veil list was this team's worst matchup in simulation (8% / 8%). Most of that was a simulator flaw: the AI only ever prepared Mega Salamence for this matchup. The true value of the bring / lead game was about 43%, a modest disadvantage. No single move or item swap fixed it reliably: Fake Out or Throat Chop on Sneasler, and Fire Blast or Heat Wave on Salamence, all moved it by noise only. **Gholdengo for Primarina** did:
- vs this list: 34% → 60% (greedy) and 48% → 65% (lookahead) on fresh seeds (61% / 54% in the full tournament);
- vs the whole gauntlet: 50% → 58% (greedy) and 59% → 60% (lookahead).

This departs from the exact 12-0 list, which ran Primarina; the original six is in the git history if you prefer the proven version.

---

## 4. Mega Tyranitar Sand — `teams/tyranitar-sand.txt`

**Identity:**
- Mega Tyranitar sets sand. Sand Rush Excadrill (Focus Sash) then moves at 308 Speed, and Mega Tyranitar can Dragon Dance.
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

**Watch out for:** Sneasler and Mega Staraptor Close Combat (4× on Tyranitar), and Rillaboom Wood Hammer on Excadrill once the Sash is broken.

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
- In simulation it is the weakest of ours: 50.2% / 39.5%.
- It is level with the original list (47.2% / 35.9%) and splits the head-to-head (53% / 46%).
- Its bad matchups are the Tailwind teams: Whimsicott / Floette / Zard (14% / 12%) and most-used Zard / Whimsicott (33% / 26%).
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
