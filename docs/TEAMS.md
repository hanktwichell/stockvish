# Pokémon Champions — Reg M-D Doubles teams

_Season M-9 / Regulation M-D (2 Dec 2026 – 3 Mar 2027). Bring 6, pick 4, level 50, one Mega per battle, Species + Item Clause._

Pastes import directly into Pokémon Showdown's `[Gen 9 Champions] VGC 2026 Reg M-D`. The `EVs:` line holds **Stat Points** (max 32 per stat, 66 in total), which is how Showdown stores SP for Champions. Every spread was produced by `scripts/build-teams.mjs` from the benchmarks in `teams/specs.mjs`. The benchmark log for each team, with exact damage rolls, is in `teams/<team>.benchmarks.md`.

## How these were chosen

1. **Meta data:** Pikalytics Champions tournament usage for Reg M-D: 6,240 team lists, updated 16 Dec 2026. I pulled moves, items and abilities for the top 25 threats (`meta/threats.txt`), plus win rates and recent undefeated / top-cut team lists.
2. **Archetype selection by results.** Each team below is built on an archetype that has repeatedly won or gone undefeated in Reg M-D events. Rows that match an archetype's exact six count as **the exact list**; otherwise the evidence is the archetype's core.
3. **Spreads by calculation.** Champions has no public SP data, so every defensive spread is the *maximum-offense* allocation that still survives named meta attacks. The optimizer exhaustively checks every legal SP split and nature against a damage calculator that mirrors Showdown's Champions formula. These are worst-case max rolls with no crit.
4. **Legality.** Every set is checked against the Champions learnsets, legal-item list and SP limits extracted from Showdown's `champions` mod (`npm run validate`).

The static matchup score from `npm run analyze` is a **coverage/damage profile, not a win-rate predictor**. The most-used meta team scores 73.4 on it while winning only 47.9%. Use it to compare variants of one team, not different archetypes.

## Ranking

| # | Team | Why it's here | Evidence |
|---|---|---|---|
| 1 | **Mega Floette Goodstuff** | Best results of any archetype with a real sample; flexible two-Mega build | Exact list 67-33 (67%, 19 players) incl. 9-1, 6-0, 5-0 runs; Kingambit/Mega Garchomp variant 68%; ~10 runs at 0–1 losses across the core |
| 2 | **Charizard-Y / Metagross Psychic Terrain** | Hard-counters the format's defining Pokémon (Rillaboom 61%, Fake Out everywhere) | Exact list 114-72 (61%, 33 players); 12-0, 11-0 and 11-1 runs with this core |
| 3 | **Mega Raichu-Y / Mega Salamence** | Highest raw pressure, the meta's best Mega at its best | This exact list (Primarina) went 12-0 and 7-0; the Basculegion version is 90-52 (63%, 23 players) |
| 4 | **Mega Tyranitar Sand** | Anti-meta pick: beats Rillaboom/Fake Out teams through sand speed and redirection | Exact list went 11-0, 5-0, 5-1 and 7-2 (no aggregate win rate published) |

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
- Jolly Scarf Basculegion needs only 24 Spe (201) to clear Mega Raichu-Y (200), Sneasler, Mega Froslass and Whimsicott. Last Respects at one faint OHKOs Mega Raichu-Y, and Wave Crash OHKOs Shuca Heatran.
- Mega Garchomp-Z Power Gem OHKOs Mega Charizard-Y; Draco Meteor OHKOs Regidrago; Earth Power OHKOs Mega Raichu-Y 75% of the time.

**Leads**
- *Default:* **Rillaboom + Sneasler**. Fake Out the bigger threat while Sneasler activates its Seed and Close Combats. Floette and Incineroar sit in the back.
- *Vs Trick Room (Farigiraf/Sinistcha):* **Incineroar + Sneasler**. Double-target the setter: Fake Out plus Close Combat or Dire Claw. Armor Tail blocks Fake Out, so into Farigiraf use Close Combat + Throat Chop.
- *Vs Charizard-Y / Heatran / Raichu-Y:* bring **Garchomp** as the Mega instead of Floette.

**Watch out for**
- **Kingambit:** LO Iron Head OHKOs Floette (118–141%). Don't Intimidate into Defiant; Sneasler CC OHKOs it.
- **Specs Gholdengo:** Make It Rain OHKOs Floette, and Good as Gold blocks Parting Shot. Answer it with Incineroar's Flare Blitz (81–97%) or Basculegion.
- **Sun:** Weather Ball beats Rillaboom. Garchomp-Z's Power Gem is the out.

---

## 2. Charizard-Y / Metagross Psychic Terrain — `teams/sun-psyterrain-tailwind.txt`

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

## 3. Mega Raichu-Y / Mega Salamence Offense — `teams/raichu-salamence-offense.txt`

**Identity:** relentless pressure.
- Mega Raichu-Y has **No Guard**, so 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss.
- Mega Salamence's Aerilate Hyper Voice is a spread Flying STAB.
- Rillaboom and Raichu provide double Fake Out.
- Heatran (Shuca) and Primarina round out the core.

**Key numbers**
- Raichu-Y Zap Cannon **OHKOs** bulky Primarina and Scarf Basculegion; Focus Blast OHKOs LO Kingambit and does 76–90% to Shuca Heatran.
- Mega Salamence Hyper Voice (spread) OHKOs Sneasler 94% of the time; Draco Meteor OHKOs Regidrago.
- Heatran (32 HP / 32 SpA, 1 Spe to beat uninvested Heatran) survives Grassy High Horsepower (57–67% thanks to Shuca), Primarina Hyper Voice and Mega Garchomp-Z Earth Power. Earth Power OHKOs Mega Raichu-Y 94% of the time.
- Primarina (22 HP / 17 Def / 27 SpA Sitrus) survives Sneasler Dire Claw, Regieleki Thunderbolt and Grassy Glide. Lightning Rod Raichu redirects Electric moves until it Mega-evolves.

**Leads**
- *Default:* **Raichu + Rillaboom**. Fake Out the more threatening foe, Mega-evolve, Zap Cannon. Salamence (Tailwind) and Heatran in the back.
- *Vs Floette/Incineroar balance:* **Salamence + Raichu**. Double Intimidate, Tailwind, then Focus Blast/Zap Cannon.

**Watch out for:** Psychic Terrain teams (your Fake Outs are dead), Mega Froslass Blizzard (OHKOs Salamence), Specs Gholdengo.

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

## Meta notes for Reg M-D (from the data)

- **Rillaboom is on 61% of teams.** Grassy Glide priority plus Fake Out is the format's baseline. Psychic Terrain, Armor Tail (Farigiraf) and Flying/Fire Pokémon are the structural answers.
- **No Safety Goggles, Covert Cloak, Clear Amulet, Booster Energy or Loaded Dice exist in Champions**, and Amoonguss, Urshifu and Tornadus are not in the roster. Fake Out, Intimidate and Rage Powder are therefore much harder to play around than in Scarlet/Violet.
- **Champions mechanics changes:** full paralysis is 1/8 (not 1/4); sleep lasts at most 2 turns; freeze thaws by turn 3; Rock Slide is 95% accurate with a 20% flinch chance. That makes Zap Cannon paralysis and Rock Slide flinches less swingy than you may be used to.
