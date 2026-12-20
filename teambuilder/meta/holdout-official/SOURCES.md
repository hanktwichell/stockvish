# Holdout set 2: real top-cut teams from official Play! Pokémon Champions events (fetched 2026-12-20)

**What official events exist.** Pokémon Champions has been the VGC game all 2027 season (since Sep 2026), so there are plenty of official events. The calendar used is https://victoryroad.pro/2027-season-calendar/. All 10 teams below come from official Play! Pokémon events in Nov–Dec 2026: one International, three Regionals and one Special Championship. Those events were played in **Regulation M-C**.

**Why the M-C teams are legal in M-D.** Victory Road's regulation page (https://victoryroad.pro/champions-regulations/) describes M-D as M-C plus additions:
- every Mega from M-C stays legal;
- four new Megas: Latias, Latios, Heatran and Tatsugiri;
- some Legendaries are added;
- eight items are added: Mirror Herb, Choice Band, Choice Specs, Adrenaline Orb, Weakness Policy, Assault Vest, Toxic Orb and Flame Orb.

Nothing is removed, so every M-C team list is legal in M-D. All 10 files also pass `node scripts/validate.mjs`, which uses the M-D dex. One consequence: these teams **cannot** carry any of the items new to M-D.

**The only official M-D event so far.** That is the Singapore Premier Ball League (12 Dec 2026, qualified players only, 64 Masters slots), won by Jude Lee with Mega Floette + Mega Garchomp. Its team lists were **not yet published** ("check out the top teams soon"), so it could not be used. The biggest M-D events with published teams are online: VR December Challenge #1 (280 players, finished) and VR December Challenge #2 (252 players, still running). See below.

**How exact the sets are.** Each set is copied from the player's official open team list (OTS), as Victory Road posts it on vrpastes.com. I pulled them as raw JSON from the vrpastes backend API.
- Species, item, ability, nature and all 4 moves are **exact**.
- OTS does not include Stat Points. No player in this set published a spread that I could find; I searched for Victory Road replica-team pages and Japanese/English team reports. So **every spread is guessed**: 32/32/2 shaped by nature and role, the same convention as the gauntlet and holdout files.
- Records are **Swiss** records as Victory Road shows them. Placement is the final standing after top cut.

**How player counts were set.** Counts are Masters-division numbers from each event page: "Attendance" for LAIC, Stuttgart and Buenos Aires. The Las Vegas page only shows "Capacity 984 MA"; Pokémon Zone lists the event at 984 players.

| File | Core | Event | Prestige | Players (Masters) | Placement | Swiss record | Player (handle) | Source | Sets | Spread |
|---|---|---|---|---|---|---|---|---|---|---|
| p01-taoka-perish-rain-gengar-swampert.txt | Mega Gengar (Perish Song), Mega Swampert, Politoed (Perish), Archaludon, Incineroar, Rillaboom | 2027 Latin America International Championships, São Paulo, 20–22 Nov 2026 (M-C) | official (International) | 652 | 1st | 10-2 | Masahiro Taoka (しの) | https://vrpastes.com/lNqW18HG · https://victoryroad.pro/2027-laic/ | exact | guessed |
| p02-malaviya-delphox-chompz-sun-tr.txt | Mega Delphox, Mega Garchomp Z, Torkoal, Venusaur, Farigiraf (TR), Kingambit | 2027 Las Vegas Regional, 5–6 Dec 2026 (M-C) | official (Regional) | ~984 | 1st | 10-2 | Raghav Malaviya (ragi) | https://vrpastes.com/F5kRAPjF · https://victoryroad.pro/2027-las-vegas/ | exact | guessed |
| p03-kinugawa-ttar-salamence-sand.txt | Mega Tyranitar, Mega Salamence, Excadrill, Sneasler, Milotic, Sinistcha | LAIC (M-C) | official (International) | 652 | 3rd (top 4) | 10-2 | Yuma Kinugawa (スカーレット) | https://vrpastes.com/R21M7cNq · https://victoryroad.pro/2027-laic/ | exact | guessed |
| p04-pereira-raichu-staraptor-arcanine.txt | Mega Raichu Y, Mega Staraptor, Arcanine-Hisui, Gholdengo, Milotic, Rillaboom | LAIC (M-C) | official (International) | 652 | 4th (top 4) | 10-2 | Samuel Pereira (CSK) | https://vrpastes.com/257lMMUZ · https://victoryroad.pro/2027-laic/ | exact | guessed |
| p05-nunez-raichu-dragonite-sylveon.txt | Mega Raichu Y, Mega Dragonite, Sylveon (Quick Attack/Hyper Beam), Kingambit, Scarf Garchomp, Basculegion | LAIC (M-C) | official (International) | 652 | 7th (top 8) | 10-2 | Daniel Núñez (Danny) | https://vrpastes.com/VvrE3XM7 · https://victoryroad.pro/2027-laic/ | exact | guessed |
| p06-holdeman-froslass-milotic-chomp.txt | Mega Froslass, Incineroar, Sneasler, Milotic, Scarf Garchomp, Rillaboom | Las Vegas Regional (M-C) | official (Regional) | ~984 | 2nd | 10-2 | Ian Holdeman (Ian) | https://vrpastes.com/KjYwCyBR · https://victoryroad.pro/2027-las-vegas/ | exact | guessed |
| p07-pietrusinski-froslass-salamence-volcarona.txt | Mega Froslass, Mega Salamence, Volcarona, Kingambit, Basculegion, Sneasler | Las Vegas Regional (M-C) | official (Regional) | ~984 | 3rd (top 4) | 10-2 | Conner Pietrusinski (Conner) | https://vrpastes.com/B9IDSbZx · https://victoryroad.pro/2027-las-vegas/ | exact | guessed |
| p08-ugarte-zard-sylveon-chomp-tr.txt | Mega Charizard Y, Venusaur, Sylveon, Farigiraf (TR), Incineroar, Scarf Garchomp | Las Vegas Regional (M-C) | official (Regional) | ~984 | 4th (top 4) | 10-2 | Joseph Ugarte (JoeUX9) | https://vrpastes.com/P0zg3rZO · https://victoryroad.pro/2027-las-vegas/ | exact | guessed |
| p09-hojnielsen-zard-annihilape-primarina.txt | Mega Charizard Y, Venusaur, Annihilape, Primarina, Farigiraf (TR), Incineroar | 2027 Stuttgart Regional, 28–29 Nov 2026 (M-C) | official (Regional) | 982 | 2nd | 10-2 | Frederik Høj Nielsen (Hoej) | https://vrpastes.com/UuV912MJ · https://victoryroad.pro/2027-stuttgart/ | exact | guessed |
| p10-bustamante-raichu-baxcalibur-volcarona.txt | Mega Raichu Y, Mega Baxcalibur, Volcarona (Quiver Dance), Milotic, Incineroar, Rillaboom | 2027 Buenos Aires Special Championship, 14–15 Nov 2026 (M-C) | official (Special) | 128 | 1st | 8-1 | Ezequiel Bustamante (Eze) | https://vrpastes.com/CpaWVGgQ · https://victoryroad.pro/2027-buenos-aires/ | exact | guessed |

Repeat results for the same six (supporting evidence):
- p02: Emilio Forbes, 2nd at LAIC (11-1), had the same six with the same items and moves (https://vrpastes.com/AqTAWWL5).
- p04: the same six took 8th at LAIC (Adam Cherfaoui), 15th at Las Vegas, 11th at Stuttgart, and 3rd at Buenos Aires (Pereira again).
- p07: Federico Camporesi took 9th at LAIC with the same six (https://vrpastes.com/l6UdvDVS).
- p09: Nikolaj Høj Nielsen took 12th at Stuttgart with the identical team (https://vrpastes.com/uOHLplnh).

## Closeness to the engine-built teams (noted, still included)
- p03 shares Tyranitar, Excadrill and Sneasler with **Tyranitar sand** (3/6), and 4/6 with h04. It is the Salamence/Sinistcha sand variant, not the Staraptor one.
- p04 shares Raichu, Staraptor and Gholdengo/Rillaboom with **Raichu/Salamence offense** (3/6), and Arcanine-H and Gholdengo/Rillaboom with **Salamence/Kingambit/Arcanine-H** (3/6).
- p06 shares 4/6 with **Floette goodstuff** (Incineroar, Sneasler, Garchomp, Rillaboom), and 4/6 with g07, g08 and h06.
- p08 shares 4/6 with h02 (Zard-Y sun + Farigiraf TR + Sylveon + Venusaur).
- The others have at most 3/6 in common with any gauntlet, holdout or engine team.

## Strong official finishers skipped as near-duplicates (5 or more of the same 6)
- LAIC: Nagatome (5th), dos Santos (18th), Yoshimura (19th) and Casado (15th) all ran Floette/Salamence/Incineroar/Basculegion/Sneasler/Rillaboom, 5/6 with g08. Markl (6th) matches g15 (5/6). Muthukumar (11th) matches g05. Feitosa (12th) and Navarro (27th) match g06. Fontvieille (17th) and Pio Pero (26th) are g17 exactly. Lima (23rd) and Akcoş (28th) are h04 exactly. Rios (31st) matches g09. Marco Silva (20th) matches g07.
- Las Vegas: Alvarez (10th) and Eckhart (36th) match g08. Baek (14th) and Joshi (46th) are g06 exactly. Brok (16th) and Almanza (33rd) are g17. Collins (19th), Pletcher, Mojica and Lintner (19th–29th) are Camerupt TR, matching g05. Lawson (38th) is g07 exactly. Hensley/Chua (25th/32nd) match g15.
- Stuttgart: Koen van Cann (**1st**) is Raichu-Y/Salamence/Kingambit/Arcanine-H/Sneasler/Rillaboom, which is g06 exactly. Guyader (3rd) is Dragonite-Mega/Floette/Basculegion/Incineroar/Sneasler/Rillaboom, 5/6 with g08. Ceribelli (5th) is h02 plus Incineroar, 5/6. Markl (13th) matches g15. Santiago Molina (17th) is g17.
- Hong Kong PBL (5 Dec, qualified-only, 60 Masters, CTS Swiss): winner Ng Shiu Chung is Zard-Y/Rhyperior/Incineroar/Farigiraf/Sylveon/Venusaur, 5/6 with h02. Fu Chi Yuen (2nd) is Camerupt TR, matching g05.
- Buenos Aires: Juan Pablo Cambón and Agustín Marinucci are Camerupt TR, matching g05.

## Strong M-D (current format) online results, not written up (official events ranked higher)
VR December Challenge #1 (M-D) ran on 12 Dec 2026 with 280 players, 11 Swiss rounds and a top 10 cut. Standings and team lists are at https://circuit.victoryroad.pro/tournament/vr-dec26.
- 1st Matthew Henry, Floette/Garchomp-Z/Basculegion/Incineroar/Sneasler/Rillaboom: g08 exactly, so skipped.
- 2nd Shunsuke Minami, 9-2: Mega Gengar (Perish Song) / Mega Raichu Y / Primarina / Incineroar / Kommo-o (Clangorous Soul) / Rillaboom. Not a duplicate. https://vrpastes.com/FdpCFchZ
- 3rd Camporesi: h04 exactly. 5th Markl: matches g15. 8th Cognetta: matches g11.
- 4th Ryan Loseto, 9-2: Mega Tyranitar / Mega Salamence / Primarina / Sneasler / Excadrill / Rillaboom. Not a duplicate; 4/6 with g04. https://vrpastes.com/JWxLBWZc
- 6th Eanna Hayes, 9-2: Zard-Y / Choice Band Basculegion / Incineroar / Sneasler / Whimsicott / Regidrago. 4/6 with g01, g09, g14 and h01.
- 7th Shohei Kimura, 9-2: Mega Salamence (physical) / Primarina (AV) / Sneasler (Psychic Seed) / Armarouge (Weakness Policy) / Indeedee-F / Regidrago (Dragon Fang). Uses M-D-only items. https://vrpastes.com/nSE6pcFj

VR December Challenge #2 (M-D, 252 players) was still running when fetched, so these records are not final:
- Katz, 8-0: Salamence / Basculegion / Primarina / Kingambit / Sneasler / Archaludon.
- Heartbeat, 7-1: Salamence / Basculegion-F / Kingambit / Sneasler / Armarouge / Indeedee-F (Psychic Seed).
- Aapo, 7-1: Mega Dragonite / Mega Gengar / Basculegion / Kingambit / Sneasler / Rillaboom.
