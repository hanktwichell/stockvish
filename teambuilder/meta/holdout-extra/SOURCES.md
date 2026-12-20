# Holdout set 3: more real top teams, official (Reg M-C) and online (Reg M-D) (fetched 2026-12-20)

All 12 files pass `node scripts/validate.mjs` (M-D dex). None is a near-duplicate (5+/6) of g01-g17, h01-h08, hx1, p01-p10 or each other; the largest overlap is 4/6 (listed in the last column).

**Sets.** Species, item, ability, nature and all 4 moves are copied exactly: from the player's open team list on vrpastes.com (raw JSON from `https://vrpaste-backend.vercel.app/api/paste/<id>`), or, for q10, from the Limitless team list (`https://play.limitlesstcg.com/api/tournaments/<id>/standings`). **Every spread is guessed**: neither source publishes Stat Points, and I found no player write-up with a spread (Victory Road's replica-team pages have no entries for these players). Spreads follow the usual 32/32/2 convention, shaped by nature, item and role. Each spread totals 66 with at most 32 in a stat.

**Records.** Victory Road official pages give the Swiss record; placement is the final standing after top cut. VR December Challenge #1 had 11 Swiss rounds and a top 10 cut. Maddo's Cup had 11 Bo3 Swiss rounds and a single-elimination bracket; the record shown is Limitless's overall record. Player counts are Masters only. Las Vegas lists only "Capacity 984 MA", hence ~984.

| File | Core | Event | Reg | Prestige | Players | Placement | Record | Player (handle) | Source | Sets | Spread | Max overlap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| q01-vasquez-delphox-floette-sinistcha | Mega Delphox, Mega Floette, Sinistcha (TR), Incineroar, Kingambit, Sneasler (Fake Out/Quick Guard) | 2027 Las Vegas Regional, 5–6 Dec 2026 | M-C | official (Regional) | ~984 | 5th (top 8) | 10-2 | Benny Vasquez (Benny) | https://vrpastes.com/YJw7Gobm · https://victoryroad.pro/2027-las-vegas/ | exact | guessed | g07 4/6 |
| q02-rauchwerk-froslass-raichu-armarouge | Mega Froslass (Aurora Veil), Mega Raichu Y, Armarouge, Indeedee-F (Sing), Sneasler (Psychic Seed), Milotic | Las Vegas Regional | M-C | official (Regional) | ~984 | 6th (top 8) | 10-2 | Ethan Rauchwerk (Ethan) | https://vrpastes.com/tJSiCvnR · https://victoryroad.pro/2027-las-vegas/ | exact | guessed | h08 4/6 |
| q03-ghisini-staraptor-glimmora-volcarona | Mega Staraptor, Mega Glimmora, Volcarona (Rage Powder), Kingambit, Dragapult (screens), Rillaboom | 2027 Stuttgart Regional, 28–29 Nov 2026 | M-C | official (Regional) | 982 | 6th (top 8) | 10-2 | Matteo Ghisini (Frost☆) | https://vrpastes.com/P4GwgJBj · https://victoryroad.pro/2027-stuttgart/ | exact | guessed | none ≥4 |
| q04-irwin-zard-dragapult-milotic | Mega Charizard Y, Dragapult, Milotic (Coil/Hypnosis), Incineroar, Sneasler, Rillaboom | Las Vegas Regional | M-C | official (Regional) | ~984 | 7th (top 8) | 10-2 | Thomas Irwin (Thomas) | https://vrpastes.com/1Do2Ew49 · https://victoryroad.pro/2027-las-vegas/ | exact | guessed | p06 4/6 |
| q05-grissmer-blastoise-gardevoir-tr | Mega Blastoise (Shell Smash/Water Spout), Mega Gardevoir, Armarouge, Indeedee-F (TR), Sneasler (Psychic Seed), Whimsicott (King's Rock Fling) | Las Vegas Regional | M-C | official (Regional) | ~984 | 9th (top 16) | 11-1 | Ben Grissmer (chef) | https://vrpastes.com/ej4CbNwR · https://victoryroad.pro/2027-las-vegas/ | exact | guessed | none ≥4 |
| q06-singh-zard-salamence-whimsicott | Mega Charizard Y, Mega Salamence (special), Whimsicott, Basculegion, Kingambit, Sneasler | Las Vegas Regional | M-C | official (Regional) | ~984 | 11th (top 16) | 11-1 | Shub Singh (Shub) | https://vrpastes.com/3grGCDs9 · https://victoryroad.pro/2027-las-vegas/ | exact | guessed | g09 4/6, p07 4/6 |
| q07-quiroga-zard-aerodactyl-sylveon | Mega Charizard Y, Mega Aerodactyl (Tailwind), Sylveon, Farigiraf (TR), Kingambit, Garchomp | 2027 Buenos Aires Special Championship, 14–15 Nov 2026 | M-C | official (Special) | 128 | 2nd (finalist) | 7-2 | Bruno Quiroga (Bruno) | https://vrpastes.com/fOaNTaGX · https://victoryroad.pro/2027-buenos-aires/ | exact | guessed | p08 4/6 |
| q08-minami-gengar-raichu-kommoo | Mega Gengar (Perish Song), Mega Raichu Y, Kommo-o (Clangorous Soul), Primarina (Grassy Seed, Calm Mind), Incineroar, Rillaboom | VR December Challenge #1, 12 Dec 2026 | M-D | online major (VR Circuit) | 280 | 2nd (finalist) | 9-2 | Shunsuke Minami | https://vrpastes.com/FdpCFchZ · https://circuit.victoryroad.pro/tournament/vr-dec26 | exact | guessed | g05 4/6 |
| q09-loseto-ttar-salamence-primarina | Mega Tyranitar (Dragon Dance), Mega Salamence (special, Tailwind), Excadrill, Primarina, Sneasler (Coaching), Rillaboom | VR December Challenge #1 | M-D | online major (VR Circuit) | 280 | 4th (top 4) | 9-2 | Ryan Loseto | https://vrpastes.com/JWxLBWZc · https://circuit.victoryroad.pro/tournament/vr-dec26 | exact | guessed | g04 4/6, p03 4/6 |
| q10-imstone-golisopod-zard-politoed | Mega Golisopod, Mega Charizard Y, Politoed (Choice Specs), Venusaur, Archaludon (AV), Farigiraf (TR + Rain Dance) | Maddo's Cup #14, 12 Dec 2026 (Limitless) | M-D | online major (100€ prize) | 282 | 5th (top 8) | 10-2 | imstone | https://play.limitlesstcg.com/tournament/6af9f938b2fccaf0272d3610/player/imstone/teamlist | exact | guessed | none ≥4 |
| q11-kimura-salamence-armarouge-psyterrain | Mega Salamence (physical), Armarouge (Weakness Policy, Stored Power), Indeedee-F, Sneasler (Psychic Seed), Regidrago (Dragon Fang), Primarina (AV) | VR December Challenge #1 | M-D | online major (VR Circuit) | 280 | 7th (top 10 cut) | 9-2 | Shohei Kimura | https://vrpastes.com/nSE6pcFj · https://circuit.victoryroad.pro/tournament/vr-dec26 | exact | guessed | none ≥4 |
| q12-kelsch-tatsugiri-mega-tr | Mega Tatsugiri (Storm Drain), Golurk, Arcanine (AV), Farigiraf (TR), Ninetales-Alola (no veil), Sneasler | VR December Challenge #1 | M-D | online major (VR Circuit) | 280 | 13th (missed top 10 cut) | 8-3 | Michael Kelsch | https://vrpastes.com/sRMxPJlE · https://circuit.victoryroad.pro/tournament/vr-dec26 | exact | guessed | none ≥4 |

M-D-only items in these sets: Weakness Policy and Assault Vest (q11); Choice Specs and Assault Vest (q10); Assault Vest (q08, q09, q12). The new M-D Mega in this set is Mega Tatsugiri (q12).

**Repeat results for the same six:**
- q01: Thiago Barbosa, 14th at LAIC (https://vrpastes.com/AGNF2A24).
- q03: Rob McNeilly, 23rd at Las Vegas.
- q05: Sebastian Ernst, 16th at Stuttgart; Zach Carlson, 26th at Las Vegas.
- q06: Yuya Tada, 21st at LAIC; Naoya Takasago, 14th, and Lorenzo Silvestrini, 32nd, at Stuttgart; Lee Jin Yang, 10th at Malaysia PBL. This is one of the most-played official archetypes.
- q07: Anton Glagow, 9th at Stuttgart (11-1, https://vrpastes.com/E1fFcb5w); Stefano Greppi, 29th at LAIC. Josiah Kim took 18th at VR Dec #1 (M-D) with Primarina and Rillaboom in place of Sylveon and Garchomp.
- q08: Chihiro Fujisaki was 5-3 at VR Dec #2 with the same paste.
- q09: Elias was 7-1 after 8 of 10 rounds at VR Dec #2, which is still running.

## Events checked
- **VR December Challenge #2** (M-D, 252 players): **not finished**. Re-fetched 2026-12-20: the page still says "Live · round 8/10" and was last updated 19 Dec 21:58 Madrid time, so I wrote nothing from it. Leaders after round 8, from https://circuit.victoryroad.pro/tournament/vr-dec26-2, all with vrpastes:
  - Katz, 8-0: Salamence-Mega/Basculegion/Primarina/Kingambit/Sneasler/Archaludon (https://vrpastes.com/eMTikqkV).
  - Heartbeat, 7-1: Salamence-Mega/Basculegion-F/Kingambit/Sneasler/Armarouge/Indeedee-F (https://vrpastes.com/lICcYJPz). 4/6 with q11.
  - Aapo, 7-1: Dragonite-Mega/Gengar-Mega/Basculegion/Kingambit/Sneasler/Rillaboom (https://vrpastes.com/eMetyzTc).
  - ストレリチア, 7-1: Froslass-Mega/Primarina/Kingambit/Sneasler/Dragapult/Rillaboom (https://vrpastes.com/tX7odMIA).
- **Singapore PBL** (M-D, 12 Dec): the page is unchanged since the last fetch. Winner Jude Lee is listed, but there are still **no team lists**. Not used.
- **Hong Kong PBL** (5 Dec, M-C, CTS Swiss): non-duplicate top teams are listed below. None was written up; they are smaller results than those chosen.
- **Malaysia PBL** (21 Nov 2026, M-C) and **Taiwan PBL** (7–8 Nov 2026, M-C) were newly checked; both have OTS on vrpastes (https://victoryroad.pro/2027-malaysia-pbl/, https://victoryroad.pro/2027-taiwan-pbl/).
  - Malaysia 1st, Sow Wei Harng: Raichu-Y/Salamence/Sneasler/Kingambit/Sylveon/Basculegion (https://vrpastes.com/b6GbMOxC). 4/6 with g06, g11, p05 and p07, so skipped.
  - Malaysia 2nd, Jamie Tan, is 5/6 with h05.
  - Taiwan 1st, Chiu Chih-Hung, is Camerupt TR with Sylveon: 5/6 with g05.
  - Taiwan 2nd is 5/6 with g17. Taiwan 4th, Wu Meng-Hang (Gengar/Vivillon/Politoed perish rain), is 5/6 with p01.
- **Limitless M-D events of 100+ players** (Dec 2026), top 16 checked: Maddo's Cup #14 (282), Friday Fight Night 84 (176) and 85 (168), Donuts GC Qualifier #1 (152), Covert Cloak Champions #1 (151), Sitrus-Series #85 (150), Torre Lotta Cup #5 (138). Their winners are mostly duplicates:
  - Maddo's 1st, adityaks, is g16 exactly.
  - FFN85 1st, LpZ (12-0), is g14 exactly.
  - FFN84 1st, trashstarqueen (Froslass/Latias-Mega/Eleki/Sneasler/Heatran/Rillaboom), is 5/6 with g03.
  - Donuts 1st, shishio_ax, is g11 exactly.
  - Covert Cloak 1st, lorcylovesyou (12-0), is g04 exactly.
  - Sitrus 1st, yamhvgc, is 5/6 with g02 and g03.

## Archetypes seen but not written up (non-duplicates; ranked roughly by result)
- Las Vegas:
  - 8th Devyn Powers: Swampert-Mega/Gengar-Mega/Pelipper/Grimmsnarl/Archaludon/Dragonite rain (https://vrpastes.com/AlLuPe7k). 4/6 with g13.
  - 13th Ian Larson: Gardevoir-Mega/Gengar-Mega/Arcanine-H/Sneasler/Milotic/Indeedee-F TR (https://vrpastes.com/YmFFt6L8).
  - 17th Swastek: Blastoise/Delphox/Maushold/Kommo-o/Indeedee.
  - 18th Davis: Abomasnow-Mega/Salamence/Kingambit/Sneasler/Armarouge/Indeedee.
  - 21st JJ Miller: Swampert/Staraptor/Gholdengo/Pelipper/Sinistcha/Archaludon.
  - 30th Martin: Zard-Y/Greninja-Mega/Venusaur/Armarouge/Indeedee.
- LAIC:
  - 10th Gabriel Agati: Gengar-Mega perish/Ninetales-Alola/Politoed/Incineroar/Sneasler/Rillaboom (https://vrpastes.com/t9AmzBxG). 4/6 with p01.
  - 13th Dorian Kang: Zard-Y/Venusaur-Mega/Grimmsnarl/Archaludon/Politoed/Runerigus. Same six 4th at HK PBL (Angel Cheang).
  - 24th Eskolin and 12th Mott (LV): Froslass-Mega/Dragonite-Mega/Basculegion/Kingambit/Sneasler + Incineroar or Rillaboom.
  - 32nd Deuel, also 5th at Buenos Aires: Ttar/Salamence/Gholdengo/Sneasler/Clefable/Excadrill.
- Stuttgart:
  - 8th Marcus Koh: Zard-Y/Salamence-Mega/Basculegion/Sneasler/Farigiraf/Mudsdale (https://vrpastes.com/vC44n2vH).
  - 15th and 29th: Delphox-Mega/Dragonite-Mega/Basculegion/Kingambit/Sneasler/Rillaboom.
  - 25th: Sceptile-Mega/Tyranitar-Mega/Rotom-W/Armarouge/Excadrill/Indeedee.
  - 27th: Dragonite-Mega/Floette-Mega/Arcanine.
- Buenos Aires:
  - 4th Diego Ferreira and 27th: Staraptor-Mega/Indeedee-F/Armarouge/Kingambit/Torkoal/Rillaboom.
  - 7th: Glimmora-Mega/Staraptor-Mega/Houndstone/Hippowdon.
  - 8th: Raichu-Y/Staraptor/Basculegion/Kingambit/Armarouge/Indeedee.
  - 24th: Glimmora-Mega/Salamence-Mega/Garchomp/Kingambit/Volcarona/Rillaboom (also 10th at Taiwan PBL).
- Hong Kong PBL:
  - 5th Wong Siu Wah (5-0): Camerupt-Mega/Blastoise-Mega/Armarouge/Indeedee-F/Sneasler/Rillaboom.
  - 9th: Ttar-Mega/Staraptor-Mega/Basculegion/Kingambit/Sylveon/Farigiraf.
  - 14th: Metagross-Mega/Goodra-H/Arcanine/Grimmsnarl/Politoed/Rillaboom.
- Taiwan PBL:
  - 5th Tai Hung-Yu (5-0): Gardevoir-Mega/Blastoise-Mega/Sneasler/Farigiraf/Sinistcha/Indeedee-F TR (https://vrpastes.com/KudZCp7m).
  - 7th: Gengar-Mega/Garchomp-Z/Incineroar/Kingambit/Hippowdon/Rillaboom.
  - 12th: Staraptor/Ttar/Sneasler/Excadrill/Armarouge/Indeedee.
  - 20th: Pyroar-Mega/Gardevoir-Mega.
  - 28th: Zard-Y/Meowstic-F-Mega.
- Malaysia PBL:
  - 5th: Raichu-Y/Salamence/Blaziken/Farigiraf/Whimsicott/Rillaboom.
  - 7th: Staraptor-Mega/Froslass-Mega/Armarouge/Glimmora.
- VR Dec #1 (M-D):
  - 6th Hayes: Zard-Y/Choice Band Basculegion/Whimsicott/Regidrago. 4/6 with g01, g09, g14 and h01.
  - 9th Schianchi: Raichu-Y/Staraptor/Primarina/Gholdengo/Rillaboom/Heatran.
  - 17th Leite: Raichu-Y/Staraptor/Farigiraf/Sylveon/Rillaboom/Heatran.
  - 21st Dovgan: Tatsugiri-Mega/Registeel/Raichu-Y/Incineroar/Mimikyu/Rillaboom.
  - 23rd Rasini: Blaziken-Mega/Dondozo/Tatsugiri-Mega TR.
  - 27th Kaiser: Staraptor/Glimmora/Dondozo/Tatsugiri.
- Maddo's Cup #14 (M-D):
  - 2nd paghy (11-3): Floette-Mega/Delphox-Mega/Sinistcha/Indeedee-F/Incineroar/Scarf Garchomp. 4/6 with q01.
  - 4th cima93: Raichu-Y/Volcarona/Cobalion/Ninetales-Alola veil.
  - 6th magic_rana: Gardevoir-Mega/Cobalion/Indeedee/Regidrago/Arcanine-H/Kingambit.
  - 8th scarybeppe: Palafin/Garchomp-Z/Flamigo.
- FFN84/85 (M-D):
  - eddielr24, 3rd FFN84: Tatsugiri-Mega/Dondozo/Froslass-Mega/Sneasler/Kingambit/Rillaboom.
  - tricki, 5th FFN85: Metagross-Mega/Heatran-Mega/Gallade/Regidrago/Whimsicott/Farigiraf.
  - hk50, 9th FFN85: Latias-Mega/Staraptor-Mega/Aegislash/Mamoswine.
  - jvapaixao, 11th FFN84: Latias-Mega/Staraptor-Mega/Sinistcha/Milotic.
- Sitrus #85 (M-D):
  - sopheon, 2nd: Typhlosion-H/Glimmora-Mega/Tsareena/Regidrago.
  - olymak, 5th: Salamence/Armarouge/Indeedee/Sylveon. Similar to q11.
- Torre Lotta #5 (M-D): evan_santos, 1st (10-3): Camerupt-Mega/Floette-Mega/Regieleki/Basculegion/Farigiraf/Rillaboom.
