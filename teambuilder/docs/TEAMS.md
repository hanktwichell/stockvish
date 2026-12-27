# Pokémon Champions — Reg M-D Doubles teams

_Season M-9 / Regulation M-D (2 Dec 2026 – 3 Mar 2027). Bring 6, pick 4, level 50, one Mega per battle, Species + Item Clause._

Pastes import directly into Pokémon Showdown's `[Gen 9 Champions] VGC 2026 Reg M-D`. The `EVs:` line holds **Stat Points** (max 32 per stat, 66 in total), which is how Showdown stores SP for Champions. Every spread was produced by `scripts/build-teams.mjs`, either from named benchmarks or by the meta-wide tuner (`tune` in `teams/specs.mjs`; see below). The benchmark log for each team, with exact damage rolls, is in `teams/<team>.benchmarks.md`.

## How these were chosen and tested

1. **Meta data.** Pikalytics Champions tournament usage for Reg M-D: 6,240 team lists, updated 16–17 Dec 2026. I pulled moves, items and abilities for the meta threats (`meta/threats.txt`, `meta/sets-extra.txt`), plus win rates and undefeated or top-cut team lists.
2. **Archetype selection by real results.** Every team is built on an archetype that has repeatedly won or gone undefeated in Reg M-D events. This is the strongest evidence available, because it comes from real games between real players.
3. **Spreads by calculation.** Champions has no public SP data. Sets with a defensive job get the *maximum-offense* allocation that still survives named meta attacks; every other set is tuned against all 47 distinct meta sets: it keeps every Speed relation (ties included), every OHKO and 2HKO (guaranteed OHKOs stay guaranteed), and puts the rest where it survives the most meta attacks. Both searches check every legal SP split against a damage calculator that mirrors Showdown's Champions formula, using worst-case max rolls with no crit. Then every set's spread was **tested in games**: a spread search in the simulator tried the classic spread shapes and natures for each set and kept the ones that won more (see the spread paragraph under the ranking).
4. **Simulated tournament** ([RESULTS.md](RESULTS.md)). A purpose-built doubles simulator ([SIMULATOR.md](SIMULATOR.md)) played each team against a **gauntlet of 17 real tournament lists**, under **six AI pilot styles** (greedy, lookahead, aggressive, cautious, minimax, erratic) in every combination:
   - the gauntlet includes the four most-used lists, the highest-win-rate lists, Trick Room, rain, sun and veil;
   - 87,696 games, 216 per pairing, split evenly over the 36 pilot pairings.
5. **Legality.** Every set is checked against the Champions learnsets, legal-item list and SP limits extracted from Showdown's `champions` mod (`npm run validate`).

**How much to trust the simulation.** The simulator's win rates for the gauntlet lists do **not** correlate with those lists' real tournament win rates (Spearman ρ = −0.22, Pearson r = −0.30 over the pilot pool; between −0.20 and −0.31 for each style on its own, so no pilot style fixes it). There are three reasons:
- the high-WR lists were selected *for* their WR in small samples;
- real WR reflects pilots as much as teams;
- the AI pilots are weak at double weather, redirection and Trick Room. The Archaludon sun/rain list simulates last (#23) despite a 63% real WR. The Trick Room lists sit at #16, #20 and #22, even with the AI's dedicated Trick Room plan.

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

## Weather teams for the ladder (Dec 24)

Four teams the owner asked for, one of each kind, picked from 34 candidates: the best real tournament lists and match-built teams, plus four rebuilt from ladder opponents. 30 played a quick test and the best 12 a full-strength one against the 50 teams we meet most (`../results/engine/weather-screen.md`, `weather-strong.md`). Team A scores 62.5 in the same games.

| Paste | Team | Full strength | Real matches between people |
|---|---|---|---|
| `../../teams/added/weather-rain.txt` | Archaludon, Basculegion, Farigiraf, Golisopod, Pelipper, Raichu | 57.0 ± 2.8 | 53.1 |
| `../../teams/added/weather-dual.txt` | Archaludon, Charizard, Farigiraf, Garchomp, Golisopod, Pelipper | 55.6 ± 2.8 | 51.0 |
| `../../teams/added/weather-charizard-sun.txt` | Charizard, Indeedee-F, Metagross, Regidrago, Sneasler, Whimsicott | 55.6 ± 3.0 | 54.6 |
| `../../teams/added/weather-torkoal-sun.txt` | Delphox, Farigiraf, Kingambit, Sneasler, Staraptor, Torkoal | 49.5 ± 2.9 | 45.7 |

- The last column is the match model's expected win rate against `meta/tour-field`. The Charizard six is the one with a long record there: 477-366 in real matches.
- **Charizard was the closest pick.** The version with Garchomp and Kingambit won 70% against our bots on the ladder, but that came from the games against v1.3 (110-22). Against v1.4 it won 66 of 116, just what the ratings expect. It rates 54.0 in the simulator and 47.6 by real matches.
- **Torkoal is weak on every measure**, and this is the best of eight Torkoal teams. Opponents with these six won 36% against our bots.
- The best teams of a large test are partly lucky, so expect a little less than these numbers. Spreads are guesses.

## On the real ladder (Dec 26)

**Team A with Fake Out and Team S with an engine's own spreads are our best teams on the ladder**, too close to separate (table below). In the rotation of six it was Team A itself: Kingambit / Farigiraf / Basculegion / Indeedee-F / Mega Dragonite / Sneasler. It went 149-50 in the final rotation on Dragonite v1.5, a performance rating of 1839 ± 29, after 1739 ± 37 in the qualifier. Team S (Snow) played cautious (1749 ± 26), the two-Mega Garchomp-Z team (1745 ± 26) and Team S played greedy (1748 ± 26) are level behind it. Five opponents played 69% of those games. Split by opposing team, Team A is 76-24 against the eight most common sixes and 73-26 (rated 1818) against the rest, the best of the six both times. The six in the rotation were picked for their qualifier results, so most have dropped since. Nearly all the opponents are other bots, so this says less about people or tournaments.

**A better Team A.** The forge changed one Pokémon: Sneasler with White Herb and Fake Out for Life Orb and Rock Slide (`../results/forge/team-a/best.txt`). On fresh games it gains 5.6 ± 1.7 points against the teams we meet on the ladder and 10.6 ± 2.3 on held-out tournament lists. On the ladder with Dragonite v1.8 it went 182-68 (Dec 24), a performance rating of 1972 ± 25, level with the best full round any of our bots has played. Team A then played the same number of games on the same engine: 178-73, 1846 ± 27. The Fake Out version is **126 ± 37 points better**, and the lead holds however the games are split:

| Games on Dragonite v1.8 | Team A with Fake Out | Team A |
|---|---|---|
| All | 182-68, 1972 ± 25 | 178-73, 1846 ± 27 |
| Opponents rated 1600 or more | 182-67, 1976 ± 25 | 134-66, 1861 ± 29 |
| Opponents both teams met | 174-66, 1972 ± 26 | 118-60, 1842 ± 30 |
| Opposing sixes both teams met | 136-44, 1987 ± 31 | 114-56, 1853 ± 31 |

Compare the ratings, not the win rates: Team A's account restarted at 1000, so its early opponents were weaker. The rounds were also played one after the other, not at the same time. Team A rated 1857 ± 24 on v1.7 too, so the newer engine made no visible difference for it. See [FORGE.md](FORGE.md).

**The ladder's ratings drift, so all ratings here are put on one level.** The ladder as a whole stood 20 ± 16 points above its level of Dec 21 to 24 from 00:00 UTC on Dec 25, 98 ± 17 from 06:00, 100 ± 18 from 12:00, 75 ± 24 from 18:00 and 125 ± 31 early on Dec 26. Ratings from different days don't compare without taking that out, so `scripts/ladder-board.mjs` does. It fits all games since Dec 21 together: one strength for each engine and team, one level for every six hours. The ladder team's check, against Dragonite v1.5 in the same hours (`../scripts/ladder/perfrel.py`), rests on the same idea.

**Corrected on Dec 26.** The first version compared the ratings of opponents met again. That fails when a weak bot joins: it meets those accounts only on their bad days, and once Metagross v0.1 started, the ladder seemed to fall 130 points while Dragonite v1.5 saw no such drop. The new fit moves full rounds from Dec 25 up by 10 to 70 points. Other reasonable versions of it (Dragonite v1.5's games only, a strength per pilot style, more or less movement allowed) agree on the rise but move single rounds: Team S on Tyranitar v1.9 lands between 1927 and 1984.

**With our other engines (250 games each).** The team and the engine both matter, and few engines have played the same teams, so read each row on its own:

| Engine | Team | Record | Rating |
|---|---|---|---|
| Dragonite v1.9 | New Team S (Basculegion, Regidrago) | 159-91 | 2118 ± 27 |
| Tyranitar v1.9 | Team S, Tyranitar's spreads | 176-75 | 1981 ± 31 |
| Dragonite v1.8 | Team A with Fake Out | 182-68 | 1972 ± 25 |
| Dragonite v1.8 | Team S, Dragonite's spreads | 165-86 | 1956 ± 30 |
| Tyranitar v1.8 | Mega Salamence / Kingambit / Arcanine-Hisui, Tyranitar's spreads (our tournament pick) | 162-90 | 1897 ± 28 |
| Tyranitar v1.8 | Team S, Tyranitar's spreads | 167-83 | 1877 ± 26 |
| Tyranitar v1.8 | Team S with Milotic, Tyranitar's spreads | 154-96 | 1855 ± 23 |
| Dragonite v1.8 | Team S | 155-96 | 1850 ± 28 |
| Dragonite v1.8 | Team A | 178-73 | 1846 ± 27 |
| Salamence v1.1 | Team S | 142-108 | 1804 ± 30 |
| Salamence v1.0 | Mega Salamence / Kingambit / Arcanine-Hisui | 150-100 | 1764 ± 27 |
| Salamence v1.0 | Mega Raichu-Y + Mega Staraptor | 139-111 | 1761 ± 23 |
| Salamence v1.1 | Team A with Fake Out | 129-122 | 1750 ± 27 |
| Salamence v1.0 | Mega Tyranitar Sand | 153-97 | 1715 ± 25 |
| Metagross v0.1 | Team S | 144-107 | 1680 ± 35 |
| Salamence v1.0 | Mega Gardevoir + Indeedee Trick Room | 135-115 | 1676 ± 24 |

**The new Team S is first (added Dec 27, fitted a day later than the other rows; on that fit the second row is 2002 ± 30). The three after it are level.** Team S on Tyranitar v1.9 is 9 ± 40 points ahead of Team A with Fake Out, and that one 16 ± 39 ahead of Team S with Dragonite's own spreads. The rounds were played on different days, so the drift adds to the doubt; games side by side would settle it. Dragonite's spreads gave Team S 106 ± 41 points on Dragonite v1.8.

**Basculegion's spread on Team A (15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe) stays.** It comes from usage data and looks made for a Choice Scarf, not our Focus Sash. Still, nothing else did better in 488 full-strength games each, with Team A Fake Out against the ladder field (`../results/engine/basculegion-sash.md`, seed 8801):

| Basculegion | Speed | Win rate |
|---|---|---|
| **Adamant 15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe (ours)** | 112 | 65.7 ± 2.0 |
| Jolly 2 HP / 32 Atk / 32 Spe | 143 | 65.2 ± 2.0 |
| Adamant 2 HP / 32 Atk / 32 Spe | 130 | 63.3 ± 2.0 |
| Adamant 32 HP / 32 Atk / 2 SpD | 98 | 61.7 ± 2.0 |

The first three are level within the noise.

**Arcanine-Hisui's spread on the Salamence team (32 HP / 32 Atk / 2 Def) stays.** Our tournament pick (`../teams/salamence-kingambit-arcanine.txt`) gives its Focus Sash Arcanine bulk instead of Speed. Two tests at full strength against the 50 top-8 lists (`../results/engine/arcanine-sash.md`, seed 8811, and `arcanine-sash-confirm.md`, seed 8812):

| Arcanine-Hisui | First, 506 games | Second, 990 games | Both |
|---|---|---|---|
| Adamant 2 HP / 32 Atk / 32 Spe | 62.6 ± 2.0 | 64.0 ± 1.4 | 63.5 ± 1.3 |
| **Adamant 32 HP / 32 Atk / 2 Def (ours)** | 59.5 ± 2.0 | 64.0 ± 1.4 | 62.5 ± 1.3 |
| Jolly 2 HP / 32 Atk / 32 Spe | 62.0 ± 2.0 | 62.4 ± 1.4 | 62.3 ± 1.3 |

The first test had the fast spreads about 3 points ahead; the second did not repeat it. All three are level within the noise. Real team lists can't settle it: none of our sources publish Stat Points for this Pokémon.

**What beats each team (Dec 25).** Every team on the web page now lists the opposing Pokémon it does worst and best against on the ladder, compared with our other teams. For our three main teams:

| Team | Look out for | Good against |
|---|---|---|
| Team A with Fake Out (456 games) | Incineroar 31-16 | Basculegion 136-55 |
| Mega Raichu-Y + Mega Salamence + Basculegion (242) | Floette 15-17, Garchomp 24-26, Charizard 37-35 | Sinistcha 24-3, Milotic 25-3, Excadrill 22-2 |
| Mega Salamence / Kingambit / Arcanine-Hisui (587) | Regidrago 59-96, Charizard 60-75, Incineroar 24-29 | Froslass 70-27, Latios 22-6 |

Team A with Fake Out is the most even: no Pokémon costs it more than about 6 points. Such differences are real when they are large. We compared the first and second half of each team's games (`scripts/weak-check.py`): matchups that looked 11 points worse than usual were 13 worse in the later games, and those that looked 6 worse were 5 worse. Below 5 points little of it held for the weak matchups, so the page leaves those out.

**Against people the order is different.** By 20,003 real matches at 150 online tournaments, and between two equally good players, Mega Salamence / Kingambit / Arcanine-Hisui (61 ± 3% against recent top-8 teams) and Mega Floette / Kingambit (59 ± 2%) are our best teams; Team A is at 49 ± 2%, and the Froslass teams are last (43% and 38%). Eight new teams built from those matches are in `../meta/match-teams`. See [PEOPLE.md](PEOPLE.md).

The [web page](../site/index.html) lists all 17 team and pilot-style pairs with their records and pastes. Pastes: `../teams/showdown-teams.txt` and `../teams/added/`. The ranking below is by tournament results and simulators, and the simulators have been a weak guide to our ladder results ([FORGE.md](FORGE.md)).

## Ranking

Three kinds of evidence, in order of weight: real tournament results, the Engine, and this simulator. There are two simulators:
- **This one** (`src/`), used for all the building and tuning.
- **The Engine** (`engine/`), a separate simulator written to match Pokémon Showdown game for game, with its own search-based player. Its list ratings track real tournament results and this simulator's do not (see below).

So the order is now set by the Engine, playing each team as it is today against all 47 lists in this project: the 17 gauntlet lists plus the three out-of-sample sets, 470 games per team, ±2 points (`results/engine/ours-all47.md`). One run of 470 games can swing by 4 points or more: Floette Goodstuff scored 70.2, 67.4 and 62.2 in three runs. The Garchomp-Z teams were rated over more games (940 and 2350). Since Dec 20, a change found by this simulator is kept only if the Engine also prefers it on lists neither version was tuned on. That check undid changes on two teams: Raichu and Kingambit (sections 2 and 3).

**Against the real ladder.** The Engine at full strength also played every team against the 25 opponents our ladder accounts meet most often, rebuilt from those games (`results/engine/ladder-repeat-summary.md`). The field is tight (40–55%). The top group, within noise of each other, is Kingambit 55.0, Vasquez 54.7, the two-Mega Garchomp-Z team 52.4, Sand 52.3, Quiroga 51.3 and Garchomp-Z Offense 51.0. Floette Goodstuff scores 46.4 and Pereira 44.0.

| # | Team | Real-world evidence | Engine: all 47 lists (gauntlet / online M-D / official / extra) | This simulator: gauntlet; out of sample (online / official / extra) |
|---|---|---|---|---|
| 1 | **Mega Floette + Mega Garchomp-Z (Dragapult)** (`garchomp-z-floette`) *(new Dec 21)* | No list with all six. It is Floette Goodstuff (row 2) with three changes found by an Engine search: Dragon Pulse on Garchomp-Z, Chople Berry on Incineroar, Dragapult for Basculegion | **71.5** (76 / 65 / 68 / 73) over 2350 games on three seeds; **69.7** on 19 fresh December lists the search never saw | **64.1%, #1**; 61.6 / 57.3 / 61.3. Slightly below Floette Goodstuff out of sample in this simulator |
| 2 | **Mega Floette Goodstuff** (`floette-goodstuff`) | Exact list 67-33 (67%, 19 players), incl. 9-1, 6-0, 5-0 runs; Kingambit/Mega Garchomp variant 68% | **70.2** (76 / 55 / 67 / 73) in this run; about 65.5 pooled over three runs, and 67.4 on the fresh December lists | 62.9% (#3); 63.8 / 59.2 / 64.1. Strong everywhere. Worst matchup: Rain / Mega Golisopod |
| 3 | **Mega Tyranitar Sand** (`tyranitar-sand`) *(rebuilt Dec 20)* | Ryan Loseto's list: 4th of 280 (9-2) at VR December Challenge #1, then 7-1 after eight rounds of #2; we changed two of the six | **68.7** (78 / **71** / 48 / 68); the old build 43 and 47 on the online M-D lists (two seeds) | 63.6% (#2); 58.1 / 58.2 / 57.6 |
| 4 | **Mega Raichu-Y / Mega Staraptor Tailwind (Pereira)** (`raichu-staraptor-tailwind`) *(new Dec 20)* | Samuel Pereira's list: 4th of 652 Masters at LAIC 2027 (10-2 Swiss); the same six also 8th at LAIC and 3rd at the Buenos Aires Special. Played as published | **66.2** (69 / 63 / 61 / 68), the best of seven strong real lists screened to replace Sun | 46.1% (#12); 51.0 / 50.1 / 46.7. This simulator pilots it badly, as it does the other real top lists |
| 5 | **Mega Salamence / Kingambit / Arcanine-H** (`salamence-kingambit-arcanine`) *(Raichu back, Dec 20)* | Source list is the highest-WR list on Pikalytics: 52-17 (75.4%, 10 players). We keep its Raichu and add Annihilape, Brick Break and bulkier Arcanine and Rillaboom | **64.9** (61 / **76** / 62 / 66); 68.8 against the source list's 65.5 on 30 unseen lists | 53.8% (#7); 58.9 / 58.8 / 59.3. This simulator pilots this list badly (it rates the 75%-in-tournaments source list at about 51%) |
| 6 | **Mega Garchomp-Z Offense** (`garchomp-z-offense`) *(new Dec 21)* | Built by an Engine search for the best team with Garchomp-Z as its only Mega. Base: William Brown's list, 28th of 1081 at the Baltimore Regional (10-3) | 62.3 (62 / 59 / 57 / 69); 64.5 on 19 fresh December lists the search never saw | 55.0% (#6); 53.8 / 50.4 / 52.2 |
| 7 | **Mega Raichu-Y / Mega Salamence** (`raichu-salamence-offense`) *(source list, Dec 20)* | The exact list went 12-0 and 7-0; the Basculegion version is 90-52 (63%) | 59.1 (61 / 56 / 57 / 61) | 50.4% (#9); 59.1 / 56.5 / 53.6 |
| 8 | **Mega Delphox / Mega Floette Balance (Vasquez)** (`delphox-floette-balance`) *(new Dec 20)* | Benny Vasquez's list: 5th of about 984 Masters at the Las Vegas Regional 2027 (10-2 Swiss); the same six also 14th at LAIC. Played as published | 58.9 (62 / 62 / 56 / 57) | 50.1% (#10); 53.3 / 54.3 / 49.1. Underrated here, like the other real top lists |
| 9 | **Mega Charizard-Y / Mega Aerodactyl (Quiroga)** (`zard-aerodactyl-hybrid`) *(new Dec 20)* | Bruno Quiroga's list: 2nd of 128 at the Buenos Aires Special 2027 (7-2 Swiss); the same six also 9th at Stuttgart (11-1) and 29th at LAIC. Played as published | 57.7 (60 / 51 / 60 / 58) | 49.2% (#11); 62.7 / 60.9 / 60.0 |
| 10 | **Mega Froslass / Regieleki Aurora Veil** (`froslass-eleki-veil`) | Built from the Pikalytics Froslass / Regieleki / Garchomp list (46.8% over 109 lists) | 50.0 (53 / 40 / 54 / 49) | 58.3% (#5); **66.5 / 68.8** / 61.3, our best out of sample in this simulator |
| 11 | **Mega Gardevoir Trick Room** (`gardevoir-trickroom`) *(rebuilt)* | Core of a 13-1 top-cut list (AdityaKS) | 51.1 (58 / 44 / 42 / 52) | 53.6% (#8); 50.7 / 56.1 / 54.9 |
| 12 | **Charizard-Y / Kingambit Psychic Terrain** (`sun-psyterrain-tailwind`) | Exact list (with Mega Metagross) 114-72 (61%, 33 players); 12-0, 11-0, 11-1 runs | 38.7 (45 / 41 / 27 / 36), the weakest of ours there, though above its source list (28–37) | 60.7% (#4); 63.8 / 60.3 / 56.6. The team the two simulators disagree on most; replaced as our Tailwind offense by Pereira's team (#4) |

Out-of-sample sets: 8 online Reg M-D lists / 10 official top cuts / 12 official top-16 and December online lists (`results/holdout*.md`). They were never used to build or tune any team, except that the Sand rebuild used the first set to rank its swaps (so its 58.1 there is optimistic).

**How far to trust this simulator.** The two simulators agree only loosely (correlation 0.38 over 68 team-and-list pairs, average gap 20 points; `results/engine-xcheck.md`). Real results decide between them. Each simulator's rating of the 15 gauntlet lists with known tournament records was compared with how those lists actually did. The Engine tracks reality (correlation 0.58, rank 0.54) and this simulator does not (−0.07, rank 0.04). The lists it gets most wrong are real top performers: Salamence / Arcanine (75% in tournaments), the two Mega Floette lists (67–68%), Mega Heatran Trick Room (64%) and Raichu / Regirock (61%). This simulator's AI pilots them badly (in game logs Raichu / Regirock never brings Regirock or Floette, and Mega Heatran Trick Room loses Farigiraf before the room goes up), so our teams beat them more easily here than they should. Pokémon and move data are not the cause: all 381 species and 523 moves match the Engine's Showdown data. What this means for the ranking:
- **Floette's lead is real:** first in both simulators, out of sample and in real results.
- **The two real lists this simulator underrates were the ones it damaged most.** Kingambit's and Raichu's source lists are both top performers that this simulator pilots badly. So it rated our swaps away from them (Specs Gholdengo, Dragon Pulse) as improvements, and the Engine showed they were not. Both teams are back near their sources, and they rank by the Engine.
- **Sun is the opposite case:** #2 here, last in the Engine (38.7%), with a real record of 61%. On Dec 20 it was replaced as our Tailwind offense by Pereira's LAIC top-4 team (section 8). Sun stays in the files and in this ranking at the bottom.
- Within our own teams (this simulator): Floette beats every other team (51–59%), and Sand beats Raichu, Sun and Gardevoir (53–58%).

**Spreads chosen by simulation (Dec 2026).** Calculation alone cannot say whether a Speed point is worth more than an HP point in a real game, so every set of every team was also put through a spread search in the simulator (`scripts/spread-search.mjs`, full tables in [RESULTS.md](RESULTS.md) and `results/spreads/`):
- **How:** each set tried the classic shapes, one set at a time:
  - max offense + Speed, with a Speed or an offense nature;
  - HP + offense;
  - full HP/Def, HP/SpD and split bulk, each with an offense or a bulk nature;
  - HP + Speed for support.

  Trick Room sets keep a minus-Speed nature. Each candidate played the 17 gauntlet lists under all six pilots, with the matchup preparation fixed and the same battle seeds, so candidates differ only by their spread. The best three per set were replayed on new seeds, and the changes a team adopted had to win a whole-team test on fresh seeds with normal preparation.
- **Floette's Incineroar** goes **fast**: Adamant 2 HP / 32 Atk / 32 Spe (112 Speed), so it outspeeds uninvested Rillaboom, Heatran, Primarina and Kingambit and wins those Fake Out wars. The standard bulky build (Careful 32 HP / 17 Def / 17 SpD) was the worst Incineroar tested: 55.4% against the strongest half of the gauntlet, against 60.4% for the old Adamant 32 HP / 32 Atk and **64.3%** for the fast build together with a bulky Sneasler (Adamant 32 HP / 32 Atk, which still reaches 280 Speed after Unburden).
- **Sneasler wants HP over Speed on all three teams that seed it** (Floette, Sand, Sun): Unburden doubles its uninvested 140 Speed to 280, which already outspeeds the meta.
- **Sand's Mega Staraptor** (earlier build) went bulky (Adamant 32 HP / 17 Def / 17 SpD): Contrary Close Combat raises its defenses, so bulk compounds, and it sets its own Tailwind. The rebuilt team no longer runs it.
- **Sun's four changes:**
  - **Charizard-Y** goes Modest 32 HP / 32 SpA. On a Tailwind team Speed points are wasted once Tailwind is up, and this was the biggest single gain (+3.3).
  - **Metagross** goes Adamant 32 HP / 32 Def.
  - **Whimsicott** goes Calm 32 HP / 17 / 17. Prankster Tailwind moves first anyway.
  - **Sneasler** goes Adamant 32 HP / 32 Atk.
- **Kingambit's Arcanine-H** goes Adamant 32 HP / 32 Atk (a small, consistent +1 to +2).
- **Kept:** every other set. No alternative beat Raichu's or Gardevoir's spreads by more than about 1 point, and the benchmark-built sets (Floette, Rillaboom, Basculegion, Gholdengo, Heatran, Regidrago) all held.

**What the spread ablation shows.** The ablation in [RESULTS.md](RESULTS.md) copied every team with standard 2/32/32-style spreads.
- Under the pilot pool, our spreads gain +4.6 points against the gauntlet on average: Floette +10.6, Sand +7.8 and Sun +6.5 (the teams whose spreads the simulation search changed most), Raichu +2.1, Gardevoir +1.1, Kingambit −0.6. Head-to-head, ours beat naive 53.5% of the time (51–56%).
- Treat the per-team numbers as fragile: they have moved by several points with every pilot version, and spread effects of a few points are within what a change of preparation seed moves (±2–3 points, see [SIMULATOR.md](SIMULATOR.md)).

**Tuned spreads (`src/tune.mjs`).** Sets without hand-written benchmarks are tuned against all 47 distinct meta sets (logged in each `teams/<team>.benchmarks.md`): keep every Speed relation and every OHKO / 2HKO, then move the rest into surviving more meta attacks. Most fast attackers keep 32 Speed / 32 attack, because every Speed point is a speed tie with the meta's own max-Speed sets and every attack point holds a KO. Where the spread search above found a better build in actual games, its result replaces the tuner's.

---

## 1. Mega Floette Goodstuff — `teams/floette-goodstuff.txt`

**Identity:** two Fake Outs (Incineroar, Rillaboom), Intimidate and Grassy Terrain give you board control. Inside that you choose a Mega per matchup:
- **Mega Floette** (Fairy Aura): bulky Calm Mind with a spread Dazzling Gleam.
- **Mega Garchomp-Z** (Dragon, Levitate, 223 Speed): fast special nuke.

Choice Scarf Basculegion closes games with Last Respects.

**Key numbers (from the calc):**
- Floette Dazzling Gleam (spread) **OHKOs** Mega Salamence, Mega Staraptor and Life Orb Garchomp; Moonblast OHKOs Sneasler, Regidrago and Mega Raichu-Y (and would OHKO Regieleki/Whimsicott but for their Focus Sash).
- Floette survives Sneasler Dire Claw (81–97%) and Grassy-Terrain Wood Hammer from AV Rillaboom (84–99%) with **no SpA sacrificed** (24 HP / 10 Def / 32 SpA).
- Sneasler (Adamant 32 HP / 32 Atk; Grassy Seed → +1 Def, Unburden 280 Speed from turn 1) Close Combat **OHKOs** Shuca Heatran and Life Orb Kingambit. It has no Speed investment: 280 after Unburden still outspeeds the whole meta, but without the seed it is slow (140), so lead it with Rillaboom.
- **Fast** Incineroar (Adamant 2 HP / 32 Atk / 32 Spe, 112 Speed): it outspeeds uninvested Rillaboom (105), Heatran, Primarina and Kingambit, so it wins the Fake Out war against them and Parting Shot lands before their attacks. Flare Blitz OHKOs AV Rillaboom (108–129%), Gholdengo, Mega Raichu-Y and usually Sneasler (88%). It does not survive Sneasler Close Combat; Intimidate and Fake Out are what keep it safe.
- Jolly Scarf Basculegion needs only 24 Spe (201) to clear Mega Raichu-Y (200), Sneasler, Mega Froslass and Whimsicott. Last Respects at one faint OHKOs Mega Raichu-Y, and Wave Crash OHKOs Shuca Heatran.
- Mega Garchomp-Z Power Gem OHKOs Mega Charizard-Y; Draco Meteor OHKOs Regidrago; Earth Power OHKOs Mega Raichu-Y 75% of the time.

**Leads**
- *Default:* **Rillaboom + Sneasler**. Fake Out the bigger threat while Sneasler activates its Seed and Close Combats. Floette and Incineroar sit in the back.
- *Vs Trick Room (Farigiraf/Sinistcha):* **Incineroar + Sneasler**. Double-target the setter: Fake Out plus Close Combat or Dire Claw. Armor Tail blocks Fake Out, so into Farigiraf use Close Combat + Throat Chop.
- *Vs Charizard-Y / Heatran / Raichu-Y:* bring **Garchomp** as the Mega instead of Floette.

**Watch out for**
- **Mega Heatran / Farigiraf Trick Room (simulation: 59%):** this was 7% / 9% while the AI made the same predictable preview pick every game. Their Helping Hand Wood Hammer from Rillaboom OHKOs Mega Floette on turn 1, Mega Staraptor's Brave Bird OHKOs Sneasler, and Grassy Glide OHKOs Basculegion.
  - **Bring Floette, Incineroar, Sneasler and Rillaboom; leave Garchomp and Basculegion home.**
  - **Lead Incineroar + Sneasler or Floette + Sneasler** (78–80% against the list's prepared mix of leads, lookahead AI, 40 games each). Intimidate blunts Rillaboom and Staraptor, and Sneasler's Close Combat goes into Farigiraf (Armor Tail blocks Fake Out).
  - Avoid leading Floette + Rillaboom with Sneasler + Basculegion behind, the AI's old default (28%).
- **Rain / Mega Golisopod (simulation: 43%, now the closest matchup):** Pelipper's Tailwind and rain Weather Ball, plus Archaludon's one-turn Electro Shot in rain.
- **Mega Salamence / Arcanine / Kingambit (simulation: 62%):** lead Incineroar + Rillaboom for double Fake Out and Intimidate, and keep Floette's Dazzling Gleam for Salamence.
- **Kingambit:** LO Iron Head OHKOs Floette (118–141%). Don't Intimidate into Defiant; Sneasler CC OHKOs it.
- **Specs Gholdengo:** Make It Rain OHKOs Floette, and Good as Gold blocks Parting Shot. Incineroar's Flare Blitz OHKOs it (112–133%), or use Basculegion.
- **Sun:** Weather Ball beats Rillaboom. Garchomp-Z's Power Gem is the out.

---

## 2. Mega Salamence / Kingambit / Arcanine-Hisui — `teams/salamence-kingambit-arcanine.txt` *(Raichu back in, Dec 20)*

**This is our tournament pick, and for a tournament use `teams/salamence-kingambit-arcanine-spreads.txt` (since Dec 25).** It has the same six Pokémon and moves with the stat spreads our Tyranitar engine uses. They won 5.5 ± 1.7 points more at full strength against 94 recent top-8 lists (66.0% and 68.1%, against 61.5% and 62.0%). See the end of [FORGE.md](FORGE.md). The older file stays as it is, because it is the one the ladder records and the tests below belong to.

| | Older file | Tournament pick |
|---|---|---|
| Mega Salamence | 2 HP / 32 SpA / 32 Spe Timid | the same |
| Annihilape | 2 HP / 32 Atk / 4 Def / 28 SpD Adamant | 32 HP / 2 Def / 32 SpD Careful |
| Mega Raichu-Y | 2 HP / 32 SpA / 32 Spe Timid | 27 HP / 7 SpD / 32 Spe Timid |
| Arcanine-Hisui | 32 HP / 32 Atk / 2 Def Adamant | 1 HP / 31 Atk / 3 SpD / 31 Spe Adamant |
| Kingambit | 32 HP / 32 Atk / 2 SpD Adamant | 32 HP / 31 Atk / 1 SpD / 2 Spe Adamant |
| Rillaboom | 29 HP / 32 Atk / 5 Def Adamant | 20 HP / 32 Atk / 14 SpD Adamant |

What changes in the numbers below: Raichu's Zap Cannon knocks out bulky Primarina in one hit only 69% of the time (it was 100%), Focus Blast needs three hits on specially bulky Incineroar (it was two), Sneasler's Dire Claw does up to 92% to Rillaboom (it was 83%), and Kingambit's Kowtow Cleave takes out Mega Metagross 69% of the time (it was 81%). Heat Wave and Hyper Voice hurt Rillaboom less. The other knock-outs and survivals listed still hold. The leads against Regidrago + Charizard were tested again with the new spreads; the others were tested with the older ones.

**Where it comes from:** the highest-win-rate Reg M-D list on Pikalytics (52-17, 75.4% over 10 players). The sample is small, so its real win rate is inflated by selection.

**What we changed, and what we put back.** The build here keeps four changes from the source list:
- **Annihilape over Sneasler.** It is immune to Fake Out and Extreme Speed, and its Defiant punishes Intimidate.
- **Brick Break over Iron Head** on Kingambit. It shatters Aurora Veil before it hits and hits opposing Kingambit.
- **Bulkier spreads** on Arcanine-H (Adamant 32 HP / 32 Atk) and Rillaboom.

This simulator had also swapped in **Specs Gholdengo for Mega Raichu-Y** and **Dragon Pulse for Draco Meteor**. The Engine undid both. It is the Showdown-accurate simulator whose ratings track real tournament results; this simulator's ratings do not.
- The old build against the source list:
  - on the 8 online M-D lists: 55.0% vs 75.6%;
  - on 22 unseen lists: 55.5% vs 57.7%.
- One change at a time on 30 unseen lists (`results/engine/kingambit-ablation.md`), from the source list's 60.7%:
  - Gholdengo: 54.3% (on the online M-D lists, 81% → 58%);
  - Dragon Pulse: 56.7%;
  - Annihilape: 68.0%;
  - Brick Break: 66.7%;
  - our Rillaboom: 65.7%;
  - our Arcanine: 64.7%.
- The final build, with those four changes and Raichu and Draco Meteor kept, on a fresh seed (`results/engine/kingambit-confirm.md`): **68.8%** against the source list's 65.5% and the old build's 54.5%. It is level with or ahead of the source on all three sets of lists.

**Identity:**
- **Mega Salamence:** Aerilate Hyper Voice, Draco Meteor and Tailwind.
- **Mega Raichu-Y:** No Guard Zap Cannon and Focus Blast, plus Fake Out.
- Fake Out from Raichu and Rillaboom. **Annihilape** (Defiant, Rage Fist, Bulk Up) is the bulky attacker.
- Two priority cleaners: **Kingambit** (Sucker Punch, Defiant) and **Arcanine-Hisui** (Extreme Speed, Rock Head Head Smash).
- Bring one Mega per game: Salamence for speed control, Raichu against bulky teams and Kingambit.

**Key numbers**
- Mega Salamence:
  - Hyper Voice (spread) OHKOs Whimsicott (100%) and Sneasler (94%).
  - Draco Meteor OHKOs bulky Life Orb Regidrago.
- Raichu-Y:
  - Zap Cannon OHKOs bulky Primarina and Scarf Basculegion.
  - Focus Blast OHKOs Life Orb Kingambit.
- Arcanine-H Head Smash (no recoil with Rock Head) OHKOs Mega Charizard-Y, Mega Froslass, Mega Raichu-Y and Incineroar, and does 81–95% to Primarina.
- Kingambit (Adamant 32 HP / 32 Atk, Life Orb):
  - It survives Shuca Heatran's Heat Wave (73–87%) and Life Orb Garchomp's Stomping Tantrum.
  - Kowtow Cleave OHKOs Gholdengo, Mega Raichu-Y and Indeedee-F, and beats Mega Metagross 81% of the time.
  - Sucker Punch OHKOs Mega Froslass.
- Rillaboom survives Heatran Heat Wave, Mega Salamence Hyper Voice and Sneasler Dire Claw.

**Leads**
- *Default:* **Rillaboom + Salamence**. Fake Out plus Tailwind on turn 1, then spread Hyper Voice. Nothing we tested beats it against teams in general: not three other fixed openings, not the engine choosing afresh for every opponent (1.9 ± 3.1 points behind it over 92 lists), and not a guide built from 10,000 games (1.7 ± 4.5 behind, [`results/leads`](../results/leads/README.md)). Use it unless you have a plan for the matchup, like the ones below.
- *Vs Trick Room:* **Raichu + Rillaboom**. Two Fake Outs on the setter, then Focus Blast or Zap Cannon. Kingambit is the back-up.
- *Vs Regidrago + Charizard, no Indeedee-F:* **Kingambit + Rillaboom** or **Kingambit + Raichu**, with **Salamence + Arcanine in the back**. They won 67% and 68% in the simulator, the default lead 50% (all ± 5 to 7, [`results/leads`](../results/leads/README.md)). With the new spreads Kingambit + Rillaboom won 73%, Kingambit + Raichu 65% and the default lead 59%, so **Kingambit + Rillaboom** is the first choice. Salamence does better coming in later than leading here.
- *Vs Psychic Terrain (Indeedee-F):* **Rillaboom + Salamence** or Salamence + Arcanine. Salamence is Flying, so the terrain doesn't affect it. Your priority moves into grounded foes are blocked. Against the two Indeedee-F lists we tested, the first won 76% and the second 66% (80 games each).

**Watch out for**
- **Regidrago with Charizard: the worst matchup.** On the ladder the team is 27-53 against teams with both, and 254-135 against teams with neither (Dec 25). The simulator shows the same weakness, less strongly. Real matches between people show a little of it: teams with Salamence and Kingambit win 55.5% against teams with either Pokémon and 60.5% against the rest. About 8% of tournament teams since Dec 15 have both. The leads above help; they don't fix it.
- **Trick Room.** Shadow Tag traps your pair, and Trick Room turns your speed against you. Focus the setter on turn 1.
- **Aurora Veil teams.** Froslass Blizzard is 4× on Salamence, and Close Combat OHKOs Kingambit. Brick Break the veil off. Sucker Punch and Head Smash both OHKO Mega Froslass.

---

## 3. Mega Raichu-Y / Mega Salamence Offense — `teams/raichu-salamence-offense.txt` *(back to its source list, Dec 20)*

**Identity:** relentless pressure.
- Mega Raichu-Y has **No Guard**, so 120 BP Zap Cannon (100% paralysis) and Focus Blast never miss.
- Mega Salamence's Aerilate Hyper Voice is a spread Flying STAB.
- Raichu, Sneasler and Rillaboom give three Fake Outs.
- Primarina (Liquid Voice Hyper Voice, a spread Water move) and Heatran (Shuca) round out the core.

**Why this is the exact source list again.** In this simulator our tuned build beat the source list. It had changed three members: Specs Gholdengo for Primarina, the Grassy Seed Sneasler for White Herb, and Dragon Pulse for Draco Meteor. The Engine says the opposite. The Engine is the Showdown-accurate simulator whose list ratings track real tournament results; this simulator's ratings don't. Results in the Engine:
- 22 lists neither team was tuned on: ours 41.1%, the source 64.5% (`results/engine/ours-vs-sources.md`);
- the 8 online M-D lists: ours 49.4%, the source 61.9% (`results/engine/md-online.md`);
- one change at a time, on 30 unseen lists (`results/engine/raichu-ablation.md`): source 65.3%. Each change on its own:
  - Gholdengo for Primarina: **54.3%**;
  - Dragon Pulse: **58.0%**;
  - Grassy Seed Sneasler: 64.0%;
  - our Raichu spread: 66.7%.

  The last two are within noise (±2.8).

So the team is now the list as published (12-0 and 7-0 runs). The Gholdengo swap had come from fixing the Froslass veil matchup in this simulator, and its gain did not carry over to the Engine.

**Key numbers**
- Raichu-Y Zap Cannon **OHKOs** bulky Primarina and Scarf Basculegion. Focus Blast OHKOs LO Kingambit and does 76–90% to Shuca Heatran.
- Mega Salamence:
  - Hyper Voice (spread) OHKOs Sneasler 94% of the time.
  - Draco Meteor OHKOs bulky Life Orb Regidrago (114–135%).
- Primarina:
  - Hyper Voice (spread, Water) does 78–94% to Incineroar and 59–70% to Shuca Heatran.
  - Moonblast 2HKOs bulky Kingambit (48–57%).
- Heatran (Modest 32 HP / 32 SpA) takes 57–67% from Grassy High Horsepower thanks to Shuca.
- Lightning Rod Raichu redirects Electric moves until it Mega-evolves.

**Leads**
- *Default:* **Raichu + Rillaboom**. Fake Out the bigger threat, Mega-evolve, then Zap Cannon. Salamence (Tailwind) and Heatran or Primarina wait in the back.
- *Vs Trick Room:* **Sneasler + Rillaboom**. Two Fake Outs stop the setter, then Close Combat.
- *Vs Floette/Incineroar balance:* **Salamence + Raichu**. Intimidate and Tailwind, then Focus Blast or Zap Cannon.

**Watch out for:**
- Psychic Terrain teams: your Fake Outs don't work.
- Mega Froslass Blizzard: it OHKOs Salamence.
- The Froslass / Regieleki veil list: still this team's hardest matchup in this simulator.

---

## 4. Mega Tyranitar Sand — `teams/tyranitar-sand.txt` *(rebuilt Dec 2026)*

**Source:** Ryan Loseto's list, 4th of 280 (9-2) at VR December Challenge #1 (Reg M-D, 12 Dec 2026); the same six were 7-1 after eight rounds of December Challenge #2. We keep Mega Tyranitar, Mega Salamence, Excadrill and Rillaboom, and run **Specs Gholdengo** over Primarina and the **Grassy Seed Sneasler** over White Herb Coaching. The source list has no published Stat Points, so those four spreads are guessed (standard 2 / 32 / 32 or 32 / 32 / 2).

**Identity:**
- Mega Tyranitar sets sand and can Dragon Dance; Sand Rush Excadrill (Focus Sash) then moves at double Speed.
- Special Mega Salamence (Aerilate Hyper Voice, Draco Meteor) brings Intimidate and Tailwind, so the slow Tyranitar is covered outside sand too.
- Rillaboom's Fake Out and Grassy Terrain fire Sneasler's Grassy Seed on turn 1: +1 Def, and Unburden doubles its Speed (140 → 280).
- Specs Gholdengo is immune to Fake Out and Close Combat and spreads Make It Rain into the Fairies and Froslass.

**Why it was rebuilt.** The previous build (Tyranitar, Excadrill, Gholdengo, Fake Out Sneasler, Life Orb Dragapult, Mega Staraptor) scored 63.2% against the 17-list gauntlet it was tuned on, but only 45.4% against eight newer online Reg M-D lists. It was overfit to the gauntlet. Two member searches, one from it and one from Loseto's list, ranked every single swap on the gauntlet plus those eight lists. The four best builds were then played against 22 lists neither search had used (official top cuts and top 16s, VR December Challenge and Maddo's Cup; 72 games × 3 seeds per pairing, pilot pool):

| Build | Gauntlet (17) | Online M-D lists (8) | Unseen (22) |
|---|---|---|---|
| **This build** | 63.1 | 60.2 | **59.7** |
| Old build (Staraptor / Dragapult / Fake Out Sneasler) | 63.2 | 45.4 | 58.1 |
| Old build + Mega Golisopod over Staraptor | 61.5 | 62.7 | 57.2 |
| … and Scarf Garchomp over Gholdengo | 61.5 | 65.1 | 58.2 |

On the unseen lists the builds are close (a 1.6-point lead), so the case for this one is that it is the only build at or near the top on every set. The source list is one of the 22 unseen lists; this build scores 58% against it. Details: `results/members/sand-from-q09.md`, `results/members/sand-from-current.md`, `results/candidates/sand-final2.md`.

**Checked in the Engine** (the Showdown-accurate simulator, `results/engine/sand-candidates.md` and `sand-online.md`; search player, 320–780 games per build):

| Build | Gauntlet (17) | Online M-D lists (8) | Official top cuts (10) | Top-16 / December (12) | All 47 |
|---|---|---|---|---|---|
| **This build** | 74.6 | **62.8** | 46.3 | 63.1 | 63.6 |
| Old build | 74.3 | 43.4 | 53.7 | 65.3 | 62.4 |
| Loseto's exact list | 65.8 | — | 51.6 | 56.8 | — |

The two builds are level overall. The old build does better against the official-event sets, which are mostly Reg M-C teams, and much worse against the current Reg M-D online field (43% vs 63%, a gap the Engine confirms independently of this simulator). We keep this build for M-D. The online lists helped pick its swaps, so some of that gap may be fit to them, but 19 points is far beyond what that explains.

**Key numbers**
- Mega Tyranitar Knock Off OHKOs Mega Raichu-Y in sand (113–134%).
- Excadrill High Horsepower does 89–106% to Shuca Heatran in sand.
- Mega Salamence Draco Meteor OHKOs Life Orb Garchomp (130–154%) and Life Orb Regidrago (114–135%); spread Hyper Voice does 35–42% to Regieleki.
- Specs Gholdengo spread Make It Rain OHKOs Mega Floette (108–126%) and Mega Froslass (173–205%).
- Grassy Seed Sneasler Close Combat (no Speed investment, 32 Atk) OHKOs Sitrus Incineroar (144–171%), Shuca Heatran in Grassy Terrain (109–128%) and Life Orb Kingambit.
- Danger: Life Orb Garchomp's spread Earthquake does 134–158% to Excadrill (Focus Sash holds only from full HP), and its Stomping Tantrum does 68–81% to Mega Tyranitar in sand.

**Leads**
- *Default:* **Tyranitar + Excadrill** for immediate sand, or **Rillaboom + Sneasler** to fire the seed with Fake Out support.
- *Vs Fake Out / Trick Room:* Rillaboom Fake Out back, Salamence Tailwind behind it.

**Watch out for:** Close Combat on Tyranitar (4×) and Excadrill (2×), spread Earthquake into Tyranitar and Excadrill together, and opposing weather setters (Charizard-Y, Mega Froslass, Pelipper): whichever weather is set last stays.

---

## 5. Charizard-Y / Kingambit Psychic Terrain — `teams/sun-psyterrain-tailwind.txt`

**Identity:** Indeedee-F's Psychic Terrain makes **opposing Fake Out, Grassy Glide, Sucker Punch, Aqua Jet and Prankster moves fail against our grounded Pokémon**. That's Rillaboom (61% usage), Sneasler/Raichu/Incineroar Fake Out, Kingambit Sucker Punch and Basculegion Aqua Jet. Whimsicott sets Tailwind. Follow Me + Rocky Helmet absorb attacks. The Mega is Charizard-Y (sun), backed by Sitrus Berry Regidrago and Black Glasses **Kingambit**, which replaced Mega Metagross in Dec 2026 (below).

**Key numbers**
- Black Glasses Kingambit (Adamant 32 HP / 32 Atk) Kowtow Cleave OHKOs Specs Gholdengo (106–127%) and never misses; Iron Head OHKOs Mega Floette 50% of the time and Mega Gardevoir 63%. It takes 23–27% from AV Rillaboom's Wood Hammer and 73–87% from Shuca Heatran's spread Heat Wave. Sneasler's Close Combat OHKOs it (4×).
- Mega Charizard-Y (Modest 32 HP / 32 SpA) Heat Wave in sun OHKOs LO Kingambit (spread) and AV Rillaboom 88% of the time. Weather Ball OHKOs Rillaboom and Mega Froslass and breaks Focus Sash on Whimsicott/Regieleki.
- Regidrago (Sitrus Berry; 32 SpA / 32 SpD / 2 Def — HP investment is inefficient on base-200 HP) survives Sneasler Close Combat (62–74%). Dragon Energy's power falls with its HP, so Sitrus beat Life Orb in testing (+3 against the strongest half on fresh seeds). Spread Dragon Energy at full HP does 56–66% to AV Rillaboom and 84–99% to fast Incineroar; a bulky Sitrus Incineroar takes 51–59%.
- Psychic Seed Sneasler (Adamant 32 HP / 32 Atk): +1 SpD and Unburden in our terrain (140 → 280 Speed); Close Combat OHKOs Shuca Heatran.
- Indeedee-F (9 HP / 32 Def / 25 SpD Calm) survives Sneasler CC, Incineroar Throat Chop and sun Charizard Heat Wave.

**Leads**
- *Default:* **Indeedee-F + Whimsicott**. Tailwind plus Follow Me. Pivot into Charizard, Regidrago or Kingambit.
- *Vs Rillaboom/Fake Out-heavy:* **Indeedee-F + Sneasler** (Seed activates immediately; their Fake Out does nothing to our grounded side).
- *Vs Trick Room:* Whimsicott + Sneasler; Encore the setter (without terrain up) or double into it.

**Against the strong lists (Dec 2026).** Sun was the team most padded by weak lists (45% against the strongest half of the gauntlet, 59% against the weakest).
- **What didn't help:**
  - Member swaps: a 180-team greedy screen, then the most promising under all six pilots. Rillaboom, Gholdengo or Primarina for Metagross; Gholdengo or Dragapult for Regidrago; Talonflame for Whimsicott; Incineroar or Gholdengo for Sneasler.
  - Move changes: Dazzling Gleam or Reflect on Indeedee; Light Screen, Fake Tears or Taunt on Whimsicott; Overheat or Scorching Sands on Charizard; Ice Punch, Bulldoze or Meteor Mash on Metagross; Coaching or Fake Out on Sneasler.

  Each scored 34–45% against the strongest half, against 43% for the list itself.
- **What did help: spreads.** Charizard, Metagross, Whimsicott and Sneasler all moved from Speed to bulk (see the spread paragraph above): 42.4% → 48.3% against the strongest half and 53.4% → 60.1% against the weakest in testing. In the full tournament it rose from 51.8% (#13) to 55.6% (#7), and from 45.1% to 52.0% against the strongest half.
- **Member search, second round (`scripts/member-search.mjs`): Kingambit for Metagross.** Against the strongest half 52.0% → 55.1%, then 49.4% → 51.8% on fresh seeds; against the weakest half 61.0% → 64.2% and 58.7% → 63.8%. It was the only swap positive in both tests: Annihilape, Floette, Ninetales-Alola or Primarina for Metagross and Rillaboom for Sneasler all scored within noise or lost on fresh seeds. Our own terrain blocks its Sucker Punch into grounded foes, so it is mostly a Kowtow Cleave / Iron Head attacker.
- After Kingambit and the Sitrus Regidrago it is 57.4% against the strongest half and 66.6% against the weakest (Dec 20 tournament), from 49.7% / 65.3%. Part of that is piloting: the search pilots do about 6 points better with it, relative to the field, than the simple ones, which lose Regidrago before Indeedee's terrain and Whimsicott's Tailwind take hold. Bring it only if you are comfortable sequencing Tailwind + Follow Me turns.

**Caveats**
- Our own terrain also blocks **our** Prankster Encore and Fake Out into grounded foes. Use Encore before Indeedee comes in, or into Flying/Levitate targets.
- Charizard is Flying-type, so it isn't grounded: Fake Out still hits it.
- Kingambit's Kowtow Cleave OHKOs Indeedee-F no matter the spread. Keep Indeedee out of its line or Protect.

---

## 6. Mega Gardevoir Trick Room — `teams/gardevoir-trickroom.txt` *(rebuilt Dec 2026)*

**Where it comes from:** the core of AdityaKS's 13-1 top-cut list (Regidrago, Indeedee-F, Mega Gardevoir, Mega Gengar), rebuilt with Trick Room spreads. The member search (`scripts/member-search.mjs`) replaced the source list's Terrakion and Talonflame:
- **Terrakion → Fake Out Sneasler** (the Sand team's set): against all 17 gauntlet lists 42.5% → 50.8%, against the strongest half 39.7% → 50.0%.
- **Talonflame → fast Intimidate Incineroar** (the Floette team's set): 52.5% → 55.9%, then 51.1% → 56.2% on fresh seeds. A bulky Careful Incineroar did worse (51.5%).
- Two Fake Outs plus Follow Me make the Trick Room turn much safer than the Tailwind mode the team rarely used.

**Identity:**
- Indeedee-F sets Psychic Terrain and uses Follow Me; either Indeedee or Gardevoir sets Trick Room. Psychic Terrain blocks enemy priority into our grounded Pokémon.
- **Mega Gardevoir** (Quiet, 0 Spe) gets Pixilate on Hyper Voice. Expanding Force becomes a 120 BP spread move in terrain.
- Incineroar (Intimidate, Parting Shot) and Sneasler (Fake Out, Unburden) protect the setter; Mega Gengar (Shadow Tag) is the fast mode.

**Key numbers**
- Mega Gardevoir (28 HP / 30 Def / 8 SpA Quiet) survives Sneasler Dire Claw (84–99%) and Shuca Heatran Flash Cannon (68–82%).
  - Hyper Voice (spread) OHKOs LO Garchomp.
  - Terrain Expanding Force (spread) OHKOs Sneasler and Mega Raichu-Y.
- Indeedee-F (Sassy 9 HP / 32 Def / 25 SpD) survives LO Kingambit Iron Head, Sneasler Dire Claw and a single-target Heat Wave.
  - It does **not** survive Kowtow Cleave (142–169%).
  - It is in Wood Hammer KO range in Grassy Terrain (69% chance).

**Leads:** Indeedee-F + Gardevoir, or Sneasler/Incineroar + a setter: Fake Out or Follow Me covers the turn Trick Room goes up. Never click Trick Room with two Pokémon in the same turn: the second use cancels the room. Into Tailwind teams, double Fake Out with Sneasler + Incineroar first.

## 7. Mega Froslass / Regieleki Aurora Veil — `teams/froslass-eleki-veil.txt` *(new Dec 2026)*

**Where it comes from:** the Pikalytics Froslass / Regieleki / Garchomp veil list (gauntlet g02, 46.8% over 109 lists), the strongest list in this simulator's out-of-sample tests. It was added as our own team with the source sets unchanged, so it could be tuned and compared like the others. **The source sets stay.** The member search here found that the Floette team's Grassy Seed Sneasler over Garchomp lifted it from 59.3% to 66.0% against the gauntlet (67.8% with Regidrago over Primarina). In the Engine (`results/engine/froslass-candidates.md`, 780 games per build over 39 lists) that swap gained 9 points on the gauntlet but lost 4–5 on both sets of lists nothing was tuned on (official top cuts 53.7 → 49.5, top-16 and December lists 56.4 → 51.7): overfit to the gauntlet. The two-swap builds did worse still.

**Identity:**
- Mega Froslass sets snow on entry (Snow Warning), so Aurora Veil goes up and Blizzard never misses.
- Regieleki (Focus Sash) Electrowebs for speed control and Volt Switches to bring Froslass back for another Veil.
- Life Orb Garchomp, Fake Out Rillaboom, Calm Mind Primarina and Shuca Heatran cover what Ice and Electric cannot.

**Key numbers**
- Mega Froslass spread Blizzard in snow OHKOs Mega Salamence (186–221%), does 92–109% to Mega Garchomp-Z and 65–77% to AV Rillaboom.
- Regieleki Thunderbolt OHKOs Pelipper (268–319%).
- Garchomp Stomping Tantrum does 90–109% to bulky Specs Gholdengo; Heatran Earth Power 62–73% to Kingambit.
- Danger: Life Orb Kingambit Sucker Punch OHKOs Mega Froslass even through Aurora Veil (108–127%), Specs Gholdengo's spread Make It Rain does too (115–137% through Veil), and Mega Floette's Moonblast does 146–173% to Regieleki (Focus Sash holds only from full HP).

**Numbers:** 60.3% against the gauntlet (#6 of 24), and the best of our teams against official top cuts (68.8%, #3 of 24, behind only its two source lists); Engine 50.6%.

**Leads:** Froslass + Regieleki (snow, Electroweb, Veil on turn 1 or 2), or Rillaboom + Froslass to Fake Out the biggest threat to the Veil turn.

---

## 8. Mega Raichu-Y / Mega Staraptor Tailwind (Pereira) — `teams/raichu-staraptor-tailwind.txt` *(new Dec 20)*

**Where it comes from:** Samuel Pereira's team at LAIC 2027, 4th of 652 Masters (10-2 Swiss). The same six also finished 8th at LAIC (Adam Cherfaoui) and 3rd at the Buenos Aires Special (Pereira again). It was a Reg M-C event, and every Pokémon, item and move is legal in M-D. We play it exactly as published. The open team list has no Stat Points, so the spreads are the usual guesses: max offense and Speed for the attackers, and bulk for Milotic and Rillaboom.

**Why it is here:** it replaces the Sun team as our Tailwind offense. Sun is #2 in this simulator but last in the Engine (38.7% against all 47 lists). The Engine screened seven strong real lists against those same 47 lists (`results/engine/sun-replacements.md`, 470 games each):

| List | Engine |
|---|---|
| This team (Pereira, LAIC top 4) | **66.2** |
| Raichu-Y / Regirock | 58.7 |
| Nunez's Raichu / Dragonite / Sylveon | 58.7 |
| Loseto's Tyranitar / Salamence / Primarina | 58.5 |
| Quiroga's Charizard / Aerodactyl / Sylveon | 56.6 |
| Braydenthe's Staraptor / Baxcalibur | 54.0 |
| Kinugawa's Tyranitar / Salamence Sand | 51.7 |
| Our Sun team | 39.1 |

It leads on every set of lists: gauntlet 68.9, online M-D 62.8, official 61.1 and extra 67.9. It is one of the ten official top-cut lists in the out-of-sample set, so on that set it also plays itself once.

**Identity:** Tailwind offense with two Megas to choose from.
- **Mega Staraptor:** Intimidate on entry, Tailwind, Close Combat and Brave Bird.
- **Mega Raichu-Y:** No Guard Zap Cannon and Focus Blast, and Fake Out.
- **Arcanine-Hisui:** Rock Head Head Smash and Extreme Speed.
- **Gholdengo:** Life Orb Nasty Plot.
- **Milotic:** Competitive punishes Intimidate. It has spread Muddy Water and Hypnosis.
- **Rillaboom:** Fake Out, Grassy Glide, Miracle Seed.

**Key numbers**
- Mega Staraptor:
  - Close Combat OHKOs Incineroar and bulky Life Orb Kingambit.
  - Brave Bird OHKOs bulky Assault Vest Rillaboom.
- Mega Raichu-Y Zap Cannon does 76–89% to Incineroar.
- Arcanine-H Head Smash OHKOs Mega Froslass.
- Gholdengo's spread Make It Rain OHKOs Mega Floette 56% of the time, before any Nasty Plot.
- Rillaboom's Wood Hammer in its own terrain OHKOs Mega Tyranitar.

**Leads**
- *Default:* **Staraptor + Rillaboom**. Fake Out plus Tailwind on turn 1, then Mega Staraptor attacks under Tailwind.
- *Vs Trick Room:* **Raichu + Rillaboom**. Two Fake Outs on the setter, then Focus Blast or Zap Cannon.

**Watch out for:** Baxcalibur's Glaive Rush OHKOs Mega Staraptor. Intimidate-heavy teams are less of a problem because Milotic's Competitive turns Intimidate into +2 SpA.

---

## 9. Mega Charizard-Y / Mega Aerodactyl Sun, Tailwind and Trick Room (Quiroga) — `teams/zard-aerodactyl-hybrid.txt` *(new Dec 20)*

**Where it comes from:** Bruno Quiroga's team at the Buenos Aires Special 2027, 2nd of 128 (7-2 Swiss). The same six also finished 9th at Stuttgart (Anton Glagow, 11-1) and 29th at LAIC. It was a Reg M-C event, and the whole team is legal in M-D. We play it exactly as published; the spreads are guesses.

**Why it is here:** the Engine played it against all 47 lists at full search (`results/engine/tr-confirm.md`): 57.7% (56.6% in an earlier screen at the same strength). In the same run our Gardevoir TR scored 52.3% and Froslass veil 48.7%. It also gives us the sun archetype in a stronger form than the Sun team.

**Identity:** two Megas and two speed modes.
- **Mega Charizard-Y:** Drought sun, with Heat Wave, Weather Ball and Solar Beam.
- **Mega Aerodactyl:** Tailwind, Rock Slide and Dual Wingbeat.
- **Farigiraf:** Armor Tail blocks priority. It sets Trick Room against faster teams and uses Helping Hand.
- **Sylveon, Kingambit and Garchomp:** the damage around them.

**Key numbers**
- Mega Charizard-Y's spread Heat Wave in sun does 99–117% to bulky Assault Vest Rillaboom, an OHKO 88% of the time.
- Fairy Feather Sylveon's spread Hyper Voice OHKOs Mega Garchomp-Z.
- Mega Aerodactyl's spread Rock Slide does 54–63% to bulky Incineroar.

---

## 10. Mega Delphox / Mega Floette Balance (Vasquez) — `teams/delphox-floette-balance.txt` *(new Dec 20)*

**Where it comes from:** Benny Vasquez's team at the Las Vegas Regional 2027, 5th of about 984 Masters (10-2 Swiss, top 8). The same six also finished 14th at LAIC (Thiago Barbosa). It was a Reg M-C event, and the whole team is legal in M-D. We play it exactly as published; the spreads are guesses.

**Why it is here:** in the same Engine run it scored 58.9% against all 47 lists (54.9% in the faster screen), and 62.2% against the online M-D lists.

**Identity:** balance with two Mega options.
- **Mega Delphox:** spread Fire damage.
- **Mega Floette:** Fairy damage (Moonblast, spread Dazzling Gleam) and Calm Mind.
- **Sinistcha (Colbur Berry):** support.
- **Incineroar:** Fake Out and Intimidate.
- **Kingambit and Focus Sash Sneasler:** the attackers.

**Key numbers**
- Mega Floette's Moonblast OHKOs Mega Raichu-Y and Sneasler, and its spread Dazzling Gleam OHKOs both Garchomp and Mega Garchomp-Z.
- Mega Delphox's spread Heat Wave does 59–71% to bulky Assault Vest Rillaboom.

---

## 11. Mega Garchomp-Z Offense (Rillaboom / Lucario / Basculegion) — `teams/garchomp-z-offense.txt` *(new Dec 21)*

**Where it comes from:** the owner asked for the best team built around Mega Garchomp-Z, with Garchomp-Z as its only Mega. The search started from 45 real Garchomp-Z lists (at least 8 games and 75% wins in `meta/events/`) and six of our own teams rebuilt around it. Every rating came from the Engine. The winner's base is William Brown's Baltimore Regional list (28th of 1081, 10-3). Its Lucario held Lucarionite Z there and is a plain Choice Scarf Lucario here. The spreads are guessed. The full search log is in `results/engine/chompz-summary.md`.

**Why it is here:** 62.3% against all 47 lists (940 games). It also scores 64.5% on 19 fresh December top-8 lists (`meta/holdout-dec`) that the search never saw; our best teams score 65–67% there. A Floette-based Garchomp-Z build scored more on the 47 (65%) but only about 53% on the fresh lists, so it was rejected as fitted to the 47.

**Identity:** fast special Dragon offense with Fake Out support.
- **Mega Garchomp-Z:** base 151 Speed and 141 Sp. Atk, pure Dragon with Levitate. It attacks with Draco Meteor, Flamethrower and Earth Power.
- **Rillaboom:** Fake Out and Grassy Glide.
- **Incineroar:** Intimidate, Fake Out and Parting Shot.
- **Unburden Sneasler (Grassy Seed):** fast Close Combat and Dire Claw.
- **Choice Scarf Lucario:** Aura Sphere and Flash Cannon.
- **Basculegion (Life Orb):** Last Respects late in the game.

**What the search changed and gained (all 47 lists)**
- Power Gem → Earth Power: 59.6 → 63.6. Earth Power hits the Steel types (Kingambit, Gholdengo, Heatran, Metagross) that resist Dragon.
- Lucario's set: no measurable gain, a tie within noise. The Engine rates the source's moves under Scarf (Detect, Calm Mind) the same as a proper set, and the proper set is kept. A Focus Sash set scored 61.2.
- Nothing else held up. About 140 single swaps were tried on this line and the Floette line: members, Garchomp-Z moves, nature and spread, and items. Screen gains shrank to noise in the 470-game confirm runs.

**Key numbers**
- Mega Garchomp-Z's Earth Power OHKOs Mega Raichu-Y. Its Draco Meteor OHKOs Sneasler 94% of the time and Mega Garchomp-Z every time.
- Its Earth Power does 66–77% to bulky Kingambit, and Lucario's Aura Sphere OHKOs it.
- Mega Floette walls Garchomp-Z (Draco Meteor does nothing). Lucario's Flash Cannon does 50–60% to it.

**Watch out for:** Mega Floette and other Fairies. Garchomp-Z has no answer to them beyond 24–28% from Earth Power or Flamethrower; Flash Cannon and Sneasler's Dire Claw are the plan.

---

## 12. Mega Floette + Mega Garchomp-Z (Dragapult) — `teams/garchomp-z-floette.txt` *(new Dec 21)*

**Where it comes from:** the owner asked for the best Garchomp-Z team with a second Mega as well. The search re-screened the real Garchomp-Z lists with their second Mega Stones kept, and our teams with a second Mega added. Every rating came from the Engine. Our Floette Goodstuff team, which already pairs Mega Floette with Mega Garchomp-Z, came out on top. Three rounds of single swaps then changed three things. Each change was confirmed over 470–940 games on fresh seeds and checked on the 19 fresh December lists (`meta/holdout-dec`). Floette Goodstuff itself is unchanged, because the ladder campaign is playing it. The full log is in `results/engine/chompz-summary.md`.

**Why it is here:** 71.5% against all 47 lists, pooled over 2350 games on three seeds; this is the highest of any of our teams. Floette Goodstuff pools to about 65.5% on the same lists. On the 19 fresh December lists it scores 69.7% (950 games), against 67.4% for Floette Goodstuff and 64.5% for the single-Mega Garchomp-Z team (section 11).

**Identity:** Floette Goodstuff with two Megas. The game picks which one mega-evolves.
- **Mega Floette (Fairy Aura):** Moonblast, Dazzling Gleam and Calm Mind.
- **Mega Garchomp-Z:** the fast Dragon attacker.
- **Incineroar and Rillaboom:** Fake Out, Intimidate, Parting Shot and Grassy Glide.
- **Unburden Sneasler:** Close Combat and Dire Claw.
- **Life Orb Dragapult:** a second fast attacker with Shadow Ball, Draco Meteor and Will-O-Wisp.

**What the search changed (all 47 lists; held-out lists in brackets)**
- **Garchomp-Z: Draco Meteor → Dragon Pulse.** This scored the same as the current list in the first screen (67.7 vs 67.4) but higher on the fresh lists (76.8 vs 73.2). It was kept after round 2, where the version with it beat the current list by 4 points (66.4 vs 62.2). Dragon Pulse does 95–114% to Mega Garchomp-Z and 98–116% to Mega Salamence with no Sp. Atk drop, so Garchomp-Z can fire it every turn.
- **Incineroar: Sitrus Berry → Chople Berry:** 65.1 → 70.0 (74.2 → 74.2). Sneasler's Close Combat goes from an OHKO (130–155%) to 65–77%, so Incineroar lives to Fake Out or Parting Shot again.
- **Basculegion → Life Orb Dragapult:** 68.7 → 70.6 with Chople in round 2, then 69.9 → 72.1 in round 3 (70.3 → 73.7). Talonflame was the runner-up (68.7 alone, 66.4 with Chople).
- **Nothing else held up in round 4.** A Modest nature, Flamethrower, a White Herb Sneasler, Light of Ruin, Focus Sash Dragapult, Dragon Pulse on Dragapult and a Miracle Seed Rillaboom all scored 64–71 against the unchanged team's 72.1.

**Key numbers**
- Dragapult's Shadow Ball OHKOs Mega Gengar and does 98–119% to Sinistcha and 85–101% to Gholdengo. Its Draco Meteor OHKOs Mega Raichu-Y, Mega Garchomp-Z and Mega Salamence.
- Dragon attacks do nothing to Mega Floette. Dragapult's Shadow Ball does 30–35% to it, so Sneasler's Dire Claw and Rillaboom carry that matchup.

**Against the ladder's Indeedee-F player** (Charizard-Y / Metagross / Life Orb Regidrago / Indeedee-F, 49-26 against our engines): about 73% in the simulator with the engine at full strength, against about 40% for Floette Goodstuff. **The ladder has not backed this up:** this team is 1-5 against that exact six so far. Six games is few, but a true 73% team would do that badly less than 1% of the time. Treat the 73% as wrong until more games say otherwise; see `results/engine/indeedee-summary.md`.

**Worst matchup on the ladder: Mega Gardevoir + Talonflame** (usually with Indeedee-F). This team is **1-14** when the opponent leads that pair, where the ratings predicted about 6 wins. Talonflame's Gale Wings Tailwind goes up first, then Hyper Voice hits both of our Pokémon. It always OHKOs Dragapult (125–149%) and Mega Garchomp-Z (102–121%).
- **Don't lead Dragapult + Garchomp into it.** Two Dragons are the reason this matchup is worse than it should be.
- **Rillaboom, Incineroar and Sneasler each survive a Hyper Voice** (36–43%, 52–62% and 52–61%), and Wood Hammer, Flare Blitz and Dire Claw each OHKO Gardevoir.
- **A plan with little testing so far:** Rillaboom + Sneasler. Fake Out flinches Talonflame before Tailwind, and Unburden Sneasler (280 Speed) outruns Gardevoir (167). Their answer is Protect on Gardevoir while Indeedee-F switches in for Talonflame, which blocks Fake Out; that happened in the one ladder game with this lead, and we lost it.
- **Part of this is the engine's play:** its team preview doesn't account for Tailwind, so it kept choosing the bad lead. In the Engine session's small test, Dragapult + Garchomp won 0 of 24 against this list and Rillaboom + Sneasler about 81% of 36.
- The rebuilt list is in `meta/ladder-gardevoir/`.

Across all opponents with Indeedee-F the team is 19 points below what the ratings predict (71 games, ±6). It is the worst of the opposing species we checked, so some of that is picking the extreme.

**Watch out for:** Fairies and Steel types. Kingambit takes only 21–39% from the Dragon attacks. Farigiraf is immune to Shadow Ball and takes 45–82% from them.

---

## Candidates, not ranked yet *(Dec 22)*

These have good Engine results but little or no ladder record as our own teams, so they are not in the ranking above. The Kingambit Floette team is in the ladder qualifier that started on Dec 22 (100 games); the Staraptor / Sylveon teams have not been played by us.

**Floette Goodstuff with Life Orb Kingambit for Mega Garchomp-Z** — `teams/forge-floette-kingambit.txt`. Built by the team-search tool ([FORGE.md](FORGE.md)). Only one member changes.

| Engine test | This team | Two-Mega Garchomp-Z (section 12) | Floette Goodstuff (section 1) |
|---|---|---|---|
| All 47 lists, 1,880 fresh games, ±1.1 | 68.9 | 69.2 | 63.6 |
| 25 ladder repeat opponents, full strength, 500 games, ±2.2 | 52.2 | 52.4 | 46.4 |
| Mega Gardevoir + Talonflame (ladder rebuild), full strength | **62.7** | 6.0 | 48.7 |
| Indeedee-F / Regidrago (ladder rebuild), full strength | 38.3 | 67.5 (the ladder does not back this) | 36.7 |

It matches the two-Mega team overall without that team's worst matchup. In one later run of 470 games it scored 68.7 against the two-Mega team's 74.7, so treat "level" as the most it has shown.

**Mega Froslass / Mega Staraptor / Heatran / Rillaboom / Basculegion / Kingambit** — `meta/top-cuts/t16-froslass-heatran-rillaboo.txt`. **First in the simulator, average on the ladder: its trial (Dec 22) went 57-43, performance rating 1669 ± 36, level with 10th of the 16 qualifier combos.** It won MetaVGC Arena 6 (Dec 5). It is the player's team, not ours; the stat points are filled in from usage because tournament lists don't show them.

It came out of a test of 50 real top-8 teams ([FORGE.md](FORGE.md), "Real top-cut teams as seeds"). At full strength, against 44 lists not used to pick it (424 games each, ±2.3):

| Team | Overall | Ladder opponents | December lists |
|---|---|---|---|
| **Froslass / Staraptor** (`t16`) | **65.3** | 61.4 | 70.2 |
| Salamence / Heatran / Sneasler / Kingambit / Rillaboom / Basculegion (`t09`, 3rd at MetaVGC Arena 7) | 63.0 | 55.5 | 72.3 |
| Staraptor / Sylveon, Chandelure | 57.1 | 55.5 | 59.0 |

On the ladder, opponents with the Froslass / Staraptor six have beaten our bot 37-26. The simulator overrated it: see "Does the simulator predict the ladder?" in [FORGE.md](FORGE.md).

**Mega Staraptor / Sylveon / Kingambit / Basculegion / Primarina** — `meta/ladder-hold/r35-*.txt` (Chandelure) and `r26-*.txt` (Dragalge). These are ladder opponents' teams, not ours. All their spreads are guesses and about a third of their items and moves come from usage data.
- **Engine:** 76.6 ± 2.0 and 74.7 ± 2.0 on all 47 lists, against 74.7 for the two-Mega team in the same run (`results/engine/ladder-seeds-confirm.md`). They were picked from a 94-game screen of 65 teams (52 rebuilt ladder teams and 13 of ours), then re-tested on a new seed.
- **Ladder, against our accounts:** the Dragalge version is 28-13, where the ratings predicted about 21 wins. The Chandelure version is 12-24, where they predicted about 14. So the ladder leans in favor of the first and says nothing special about the second.
- **First search for improvements (from the Dragalge version): nothing kept.** Its result, with Sneasler for Dragalge and Black Glasses on Kingambit, gained on the lists it practiced on and lost 9 points on unseen ladder teams at full strength. A second search, from the Chandelure version, also kept nothing: none of its 64 changes held up on fresh games. So both stay as the ladder players built them.

**All of these at full strength** (360 games each, ±2.6, `results/engine/next-seed-strong.md`). The lists are the 25 held-out ladder opponents and the 19 fresh December lists. The two Staraptor / Sylveon teams are themselves among the 25, so their mirror matches are left out here for every team.

| Team | Overall | Ladder opponents (23) | December lists (19) |
|---|---|---|---|
| Staraptor / Sylveon, Chandelure | **60.1** | 60.7 | 59.3 |
| Staraptor / Sylveon, Dragalge | **57.8** | 56.1 | 60.0 |
| Salamence / Kingambit / Arcanine | 55.2 | 54.1 | 56.7 |
| Two-Mega Garchomp-Z | 52.9 | 54.1 | 51.3 |
| Floette Goodstuff with Kingambit | 49.7 | 40.8 | 61.3 |

The Chandelure team leads the two-Mega team by about 7 ± 4 points. The Kingambit Floette team is good against tournament lists and poor against these ladder teams, so expect less from it on the ladder than its 68.9 suggests.

---

## Meta notes for Reg M-D (from the data)

- **Rillaboom is on 61% of teams.** Grassy Glide priority plus Fake Out is the format's baseline. Psychic Terrain, Armor Tail (Farigiraf) and Flying/Fire Pokémon are the structural answers.
- **No Safety Goggles, Covert Cloak, Clear Amulet, Booster Energy or Loaded Dice exist in Champions**, and Amoonguss, Urshifu and Tornadus are not in the roster. Fake Out, Intimidate and Rage Powder are therefore much harder to play around than in Scarlet/Violet.
- **Champions mechanics changes:** full paralysis is 1/8 (not 1/4); sleep lasts at most 2 turns; freeze thaws by turn 3; Rock Slide is 95% accurate with a 20% flinch chance. That makes Zap Cannon paralysis and Rock Slide flinches less swingy than you may be used to.
- **Perish trap doesn't work here (tested Dec 2026).** Mega Gengar (Shadow Tag) + Perish Song is the only trap in the roster. Our best shell for it scored about 53% (52% against the strongest half), below all six teams above, and it plays as well or better with Icy Wind in Perish Song's slot. Putting Perish Song on the Trick Room team's Gengar was neutral or worse. Mega Gengar is too frail into Fake Out, Darkest Lariat, Sneasler and Kingambit to sit through a three-turn count. Details: [results/perish/README.md](../results/perish/README.md).
- **Draco Meteor underperforms on Mega Salamence.** In the move searches every replacement for it screened positive on both Salamence teams, and Dragon Pulse won both whole-team tests: the −2 SpA costs the spread Hyper Voices that are Salamence's real job.
