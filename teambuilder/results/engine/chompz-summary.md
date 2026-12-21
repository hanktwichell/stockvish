# Garchomp-Z search (Dec 20–21, 2026)

**Goal:** the strongest Reg M-D team whose only Mega is Garchomp @ Garchompite Z. The owner asked for it on Dec 20.

**Result:** `teams/garchomp-z-offense.txt`, Mega Garchomp-Z Offense (Rillaboom / Lucario / Basculegion).
- **Against all 47 lists:** 62.3% ±1.6. This is the Engine at full search (search:20), 940 games.
- **On the held-out set:** 64.5% ±2.5 against `meta/holdout-dec`. These are 19 fresh December M-D top-8 lists that no candidate was built from and no swap was chosen on.
- **Rank:** 5th of our 11 teams in the Engine, behind Floette 70.2, Sand 68.7, Pereira 66.2 and Kingambit 64.9.
- **On the held-out set, beside our best teams:** in the same 380-game run, Pereira scored 67.4, Sand 66.1 and Floette 65.5. The Garchomp-Z team's build with the source's Lucario moves scored 63.2 there.

Every rating comes from `scripts/engine-rate.mjs`: the Engine simulator, closed team sheets, with the same player on both sides. ± is one standard error.

## How it was searched

**Round 0: starting points**
- The candidates were 45 unique real lists that ran Garchomp-Z with at least 8 games and at least 75% wins. They come from the 51 events in `meta/events/`, with full sets fetched from vrpastes and Limitless.
- Six of our own teams were also rebuilt around Garchomp-Z.
- In every candidate Garchomp-Z is the only Mega. A second Mega Stone was replaced by that Pokémon's most common other item.

| Run | Games, seed | Leaders |
|---|---|---|
| Screen (`chompz-r0-screen`) | 235 each, search:5, seed 11 | c06 Brown's Baltimore list 71.1; our Floette team with Floette on Fairy Feather 68.5; c14 Risoto's Frankfurt list 65.1; c43 Henry's VR Dec #1 winner 64.7 |
| Confirm (`chompz-r0-confirm`) | 470, search:20, seed 12 | Floette-Feather 61.1, c43 60.6, c06 59.6, c14 56.6 |
| Held-out (`chompz-r0-dec`) | 190, seed 13 | c06 70.0, c14 69.5, c43 64.2, Floette-Feather 57.4 |

**Round 1: single swaps on the two leading lines.** Each line got a screen of about 70 swaps at 94 games, then a confirm of the top six plus combinations at 470 games. Most screen gains disappeared in the confirm.

| Line | Confirmed change | Base → with change |
|---|---|---|
| c06 (`chompz-r1-confirm`) | Power Gem → Earth Power on Garchomp-Z | 59.6 → **63.6** |
| Floette (`chompz-r1b-confirm`) | Draco Meteor → Dragon Pulse on Garchomp-Z | 58.3 → **63.0** |

Also tried on the Floette line: Dragapult (62.3) or Volcarona (62.1) in place of Floette.

**Round 2: combinations, and the two leaders re-measured on a new seed** (`chompz-r2`, seed 41; held-out `chompz-r2-dec`, seed 42)

| Team | All 47 | Held-out |
|---|---|---|
| Floette line + Dragon Pulse ("b135") | 67.4 | 60.5 |
| c06 + Earth Power ("a130") | 61.3 | 61.1 |
| b135 + Dragapult | 62.8 | 62.6 |
| a130 + Dragon Pulse | 60.4 | 68.4 |

No combination beat its own line.

**Round 3: targeted swaps on b135** (`chompz-r3`, seed 51)
- The changes were Floette's item and Light of Ruin, Garchomp-Z's nature and coverage, and items for Sneasler, Basculegion and Rillaboom.
- Only Power Gem → Flamethrower looked better: 64.7 against b135's 63.0.
- At 940 games (`chompz-final`) it held up: 65.0 against 62.4, and 55.8 against 51.8 on the held-out set.

**The held-out check** (`holdout-dec-calibration`, 380 games, seed 63) changed the pick.

| Team | Held-out |
|---|---|
| Pereira | 67.4 |
| Sand | 66.1 |
| Floette (two Megas) | 65.5 |
| a130 | 63.2 |
| Floette line + Flamethrower | 50.3 |

- The Floette-line build is strong on the 47 lists but falls about 12 points on fresh December lists. Its worst lists are d16 (Volcarona / Cobalion) at 3 of 24, d12 at 3 of 24 and d06 at 12 of 26.
- The c06 line scores about the same on both sets, so it is the one kept.

**Lucario** (`chompz-lucario`, 940 games, seed 71; held-out 380 games, seed 72). In the source list Lucario was a Mega, so the round-0 conversion left it with Choice Scarf, Detect and Calm Mind. It got two proper sets:

| Lucario set | All 47 | Held-out |
|---|---|---|
| Source moves on Choice Scarf | 65.1 | 63.4 |
| Choice Scarf: Aura Sphere / Flash Cannon / Dark Pulse / Vacuum Wave | 62.3 | 64.5 |
| Focus Sash: Aura Sphere / Flash Cannon / Vacuum Wave / Detect | 61.2 | 63.2 |

- Pooled over every run, the source-moves build is 63.8 over 1880 games, and 62.8 held-out over 950 games.
- The proper Scarf set is level with it within noise. It was kept because Detect and Calm Mind can't be used under a Choice Scarf.

**Stopping:** after round 1, no change on the kept line gained more than noise. Round 2's combinations scored 56–60 against a130's 61.3 and 65.1, so the search stopped.

## The team

```
Sneasler @ Grassy Seed
Ability: Unburden
Level: 50
EVs: 32 Atk / 2 SpD / 32 Spe
Adamant Nature
- Close Combat
- Rock Tomb
- Protect
- Dire Claw

Garchomp @ Garchompite Z
Ability: Rough Skin
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Modest Nature
- Draco Meteor
- Flamethrower
- Earth Power
- Protect

Rillaboom @ Miracle Seed
Ability: Grassy Surge
Level: 50
EVs: 32 HP / 15 Atk / 19 SpD
Adamant Nature
- Fake Out
- Grassy Glide
- Wood Hammer
- High Horsepower

Lucario @ Choice Scarf
Ability: Inner Focus
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Aura Sphere
- Flash Cannon
- Dark Pulse
- Vacuum Wave

Incineroar @ Sitrus Berry
Ability: Intimidate
Level: 50
EVs: 32 HP / 2 Def / 32 SpD
Careful Nature
- Parting Shot
- Helping Hand
- Flare Blitz
- Fake Out

Basculegion @ Life Orb
Ability: Adaptability
Level: 50
EVs: 15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe
Adamant Nature
- Wave Crash
- Protect
- Aqua Jet
- Last Respects
```

Spreads are guessed, because the open team list publishes no Stat Points. Each is the species' most common ladder spread for its nature (`engine/data/usage.json`), except Lucario's.

---

# Two-Mega Garchomp-Z search (Dec 21, 2026)

**Goal:** the strongest team with Mega Garchomp-Z and a second Mega. The owner asked for it after the single-Mega result above.

**Result:** `teams/garchomp-z-floette.txt`, Mega Garchomp-Z / Mega Floette (Dragapult).

| | Single Mega: `garchomp-z-offense` | Two Megas: `garchomp-z-floette` |
|---|---|---|
| Engine, all 47 lists (search:20) | 62.3% ±1.6 (940 games) | **71.5% ±0.9** (2350 games, three seeds) |
| by set: gauntlet / online / official / extra | 62 / 59 / 57 / 69 | 76 / 65 / 68 / 73 |
| Held out: `meta/holdout-dec` (19 lists) | 64.5% (380 games) | **69.7%** (950 games, three runs) |
| Rank among our 12 teams (Engine) | 6th | **1st** |

For scale: Floette Goodstuff, the unchanged team the two-Mega search started from, pools to about 65.5% on the 47 lists (70.2, 67.4 and 62.2 in three runs) and about 67.4% held out.

## How it was searched

The method was the same as the single-Mega search: screen, confirm at 470 games or more on a fresh seed, then single swaps while a round still gains a point. Each confirm round was also checked on `meta/holdout-dec`, which no swap was chosen on.

| Round | Games per team, seed | What was tested | Result (47 lists; held out) |
|---|---|---|---|
| 0 screen | 235, seed 81 | 52 teams: the real Garchomp-Z lists with their second stones kept, and our teams with a second Mega | Floette Goodstuff with Dragon Pulse 71.1, Floette Goodstuff as it is 65.5, Kingambit with Mega Raichu-Y 62.6, the single-Mega line with Earth Power 62.1 |
| 0 confirm | 470, seed 82; 190 held out | the top 6 | Dragon Pulse version 67.7 (76.8), as it is 67.4 (73.2), real list m28 58.1 (61.1), Kingambit with Raichu-Y 57.4 (65.3), single-Mega line 56.8 (63.7), real list m43 55.7 (54.2) |
| 1 screen | 94, seed 84 | 74 single swaps on the Dragon Pulse version: members, items, Garchomp-Z moves | Chople Berry 75.5, Glimmora 73.4, Power Gem → Flamethrower 72.3, Talonflame 70.2 |
| 1 confirm | 470, seed 85; 190 held out | the top 6 and the base | Dragapult for Basculegion 70.2 (65.3), Chople Berry 70.0 (74.2), Talonflame 68.7 (66.3), base 65.1 (74.2), Life Orb Basculegion 63.4, Glimmora 62.6 (60.5), Flamethrower 62.6 |
| 2 | 940, seed 87; 380 held out | combine the two winners | **Chople + Dragapult 70.6 (67.9)**, Chople alone 68.7 (68.7), the Dragon Pulse base 66.4 (64.7), Floette Goodstuff as it is 62.2 (66.1) |
| 3 | 940, seed 89; 380 held out | the two winners again, and Chople + Talonflame | **Chople + Dragapult 72.1 (73.7)**, Chople alone 69.9 (70.3), Chople + Talonflame 66.4 (67.6) |
| 4 | 470, seed 91; 190 held out | 7 more single swaps on the winner | the winner 72.1 (65.3). Modest nature 71.3 (68.4), Flamethrower 70.2 (65.3), White Herb Sneasler 69.8 (68.9), Light of Ruin 68.3 (65.3), Focus Sash Dragapult 67.9 (65.3), Dragon Pulse on Dragapult 64.9 (64.7), Miracle Seed Rillaboom 64.0 (59.5). None beat it on the 47, so the search stopped |

The pooled 71.5% combines rounds 2, 3 and 4 (2350 games). The held-out 69.7% combines the same three rounds (380 + 380 + 190 = 950 games).

Screens are noisy. The round-1 screen put Glimmora at 73.4; it confirmed at 62.6. Only the confirm rows count.

## What the three changes do

- **Garchomp-Z: Draco Meteor → Dragon Pulse.** Dragon Pulse does 95–114% to Mega Garchomp-Z and 98–116% to Mega Salamence, with no Sp. Atk drop. On Dec 20 the Engine rejected Dragon Pulse on the Kingambit team's Salamence. On this team it wins: +4.2 in round 2 (66.4 vs 62.2), and better held out in round 0.
- **Incineroar: Sitrus Berry → Chople Berry.** Sneasler's Close Combat goes from an OHKO (130–155%) to 65–77%. Mega Annihilape's Drain Punch goes from 81–98% to 41–49%.
- **Basculegion → Dragapult @ Life Orb** (Clear Body, Timid, Shadow Ball / Draco Meteor / Will-O-Wisp / Protect). Shadow Ball OHKOs Mega Gengar and does 98–119% to Sinistcha and 85–101% to Gholdengo. Draco Meteor OHKOs Mega Raichu-Y, Mega Garchomp-Z and Mega Salamence.

## The two teams

Single Mega, `teams/garchomp-z-offense.txt`: the paste is in the section above.

Two Megas, `teams/garchomp-z-floette.txt`:

```
Floette-Eternal @ Floettite
Ability: Flower Veil
Level: 50
EVs: 24 HP / 10 Def / 32 SpA
Modest Nature
- Dazzling Gleam
- Moonblast
- Calm Mind
- Protect

Incineroar @ Chople Berry
Ability: Intimidate
Level: 50
EVs: 2 HP / 32 Atk / 32 Spe
Adamant Nature
- Fake Out
- Flare Blitz
- Parting Shot
- Throat Chop

Rillaboom @ Assault Vest
Ability: Grassy Surge
Level: 50
EVs: 29 HP / 32 Atk / 5 Def
Adamant Nature
- Fake Out
- Grassy Glide
- Wood Hammer
- High Horsepower

Sneasler @ Grassy Seed
Ability: Unburden
Level: 50
EVs: 32 HP / 32 Atk / 2 SpD
Adamant Nature
- Close Combat
- Dire Claw
- Rock Slide
- Protect

Dragapult @ Life Orb
Ability: Clear Body
Level: 50
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Shadow Ball
- Draco Meteor
- Will-O-Wisp
- Protect

Garchomp @ Garchompite Z
Ability: Rough Skin
Level: 50
EVs: 1 Def / 32 SpA / 1 SpD / 32 Spe
Timid Nature
- Dragon Pulse
- Earth Power
- Power Gem
- Protect
```

All sets except the three changes are Floette Goodstuff's (`teams/floette-goodstuff.txt`). Floette Goodstuff stays unchanged while the ladder campaign plays it. The two-Mega team is the one to use once the campaign ends.
