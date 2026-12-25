# Teams from real matches between people (Dec 24)

The simulators play our teams with programs, and nearly all our ladder opponents are programs too. This is the evidence that involves only people: 18,609 matches between 3,498 players at 146 Limitless Reg M-D events, with both players' full teams (`meta/matches`, collected by `scripts/collect-matches.mjs`).

## The model

`scripts/match_model.py` predicts a match from who plays and what they brought: a skill for each player, a strength for each Pokémon and for the item it holds, a bonus for each pair of teammates, and who beats whom for each pair of opposing Pokémon. Everything is pulled toward zero unless many matches support it. Tested on events it had not seen (`match-model.py --test`):

| Model | Log loss (lower is better) | Right |
|---|---|---|
| Coin flip | 0.6931 | 50.0% |
| Players only | 0.6739 | 56.7% |
| + Pokémon | 0.6671 | 59.0% |
| + who beats whom | 0.6639 | 59.3% |
| + items and teammates | 0.6634 | 59.6% |

So the team adds about half as much as the players do, and most of a match stays unpredictable. A six's own win-loss record adds nothing once its members are known: it is mostly noise.

### Tested on new tournaments

After all of this was built, six more events were played (Dec 22 and 23, 872 matches). `match-model.py --unseen` predicts them from the first 140 events alone. Nothing in the model was chosen with them. It was right in 60.0% of the matches, with a log loss of 0.6577 against 0.6707 for the players only. With both players treated as unknown, the better team by the model won about as often as it should:

| The model gives the better team | Matches | Should win | Won |
|---|---|---|---|
| 50 to 54% | 289 | 52.0% | 49.5 ± 2.9% |
| 54 to 57% | 225 | 55.7% | 57.8 ± 3.3% |
| 57 to 62% | 203 | 59.6% | 59.6 ± 3.4% |
| 62% or more | 155 | 66.5% | 69.0 ± 3.7% |

The ratings below use all 146 events. None moved by more than 1.8 points. The tables of the model's parts above and of the search below are from the first 140.

## Rating a team

`scripts/match-model.py TEAM.txt` gives the expected win rate against the tournament field (`meta/tour-field`) for two players of equal skill. The full table is in [`results/matches/teams.md`](../results/matches/teams.md).

| Our team | People | |
|---|---|---|
| Salamence / Kingambit | 62.1 ± 2.5 | |
| Floette / Kingambit | 58.5 ± 1.8 | |
| Gardevoir | 53.9 ± 2.7 | |
| Team S (Snow) | 49.6 ± 2.7 | |
| Garchomp-Z / Floette | 49.0 ± 2.4 | |
| Team A | 48.7 ± 2.5 | our best on the ladder |
| Froslass / Staraptor | 43.5 ± 2.6 | near the top in the simulator |

An average tournament team scores about 44, because the field is made of top-8 lists.

Could one strong player be behind a rating? Nobody in the data has brought our Salamence / Kingambit six, and one player has 89 of the 122 wins by teams that share five of its Pokémon. Leaving that player out only moves it to 60.9, because the model had already put those wins down to the player. The table has this figure for every team.

## Building a team

`scripts/match-search.py` starts from the best teams people brought and makes the swaps the model likes best. The question is whether that is more than fitting noise, so `--check` builds with half the events and rates the result with the other half:

| | Rated by unseen events |
|---|---|
| Average real team | 43–44 |
| Best 25 real teams | 52 |
| After 1 swap | 54–55 |
| **After 2 swaps** | **56** |
| After 3 to 5 swaps | 55–56 |

Building with the events up to Dec 12 and rating with the later ones gives 43, 51.5, 53.6 and 53.9. So two swaps help and more do not. The search's own rating is about 5 to 8 points too high. Searching freely, without a real team to start from, only reached 51 to 54.

The eight results are in `meta/match-teams` (`scripts/match-teams.mjs` adds the sets people used most; the stat points are guesses). Nobody has brought any of them. They agree on a core: **Basculegion, Sneasler, Incineroar and Kingambit** with two of Mega Salamence, Mega Raichu Y and Mega Floette, or Mega Charizard Y and Mega Metagross with Regidrago or Venusaur.

Run again with the six new events ([`search-dec24.txt`](../results/matches/search-dec24.txt)), 8 of 12 starting teams end at the same two sixes as before: Mega Salamence, Basculegion, Incineroar, Kingambit and Sneasler with Mega Floette (6) or Mega Raichu Y (2). So the eight teams stay as they are. People are arriving at much the same core: Salamence, Kingambit, Basculegion and Sneasler were together on the winning team at three of the six bigger tournaments of Dec 20 to 23.

## Moves and natures

Adding every set's moves and nature to the model helps about as much as items and teammates did (log loss 0.6625, z 3.8). `scripts/match-sets.py` uses that to look for sets that beat the most used one. For most Pokémon there is nothing to gain: a changed set was worth only 0.2 to 0.4 points on unseen events, against 0.9 by its own rating. The clearest are Jolly over Adamant on Basculegion, and Gunk Shot and Rock Tomb over Dire Claw and Fake Out on a White Herb Sneasler. The list is in [`results/matches/sets.md`](../results/matches/sets.md), and the eight teams use it.

## Does the simulator know this too?

`scripts/sim-vs-people.py` played the 550 matchups of the tournament field that people really played (10 games each, `search:20:hp=0.9` with the v1.3 net) and compared them with the 2,531 real matches, at equal skill. A coefficient of 1 is a perfect guide and 0 is no guide.

| | Coefficient |
|---|---|
| Simulator alone | 0.20 ± 0.05 |
| People model alone, fitted on other events | 0.93 ± 0.13 |
| Beside the people model: how strong the simulator thinks a team is | −0.06 ± 0.11 |
| Beside the people model: what the simulator thinks of this matchup | 0.21 ± 0.06 |

About half of the simulator's matchup differences are luck in 10 games, so the last figure would be near 0.4 with many games. The simulator tells us nothing about which team is strong that the matches don't tell better. It does know something extra about which matchups are good or bad. So for tournaments, **real matches choose the team and the simulator prepares its matchups**. For the ladder, where the opponents are programs, the simulator stays the better guide ([FORGE.md](FORGE.md)).

## Matchups of the best teams

`scripts/match-prep.py` combines the two for six teams, after about 590 simulated games each against the tournament field: [`results/matches/prep.md`](../results/matches/prep.md). Mega Raichu Y + Mega Salamence with the core is the best new team by both: 59% by the matches after the search's correction (63% before) and 66.5 ± 1.8% in the simulator. Our Salamence / Kingambit / Arcanine-Hisui team is level with it at 62% and 64%. Mega Charizard Y + Mega Metagross + Regidrago is the one they disagree on: 58% corrected against 42%.

Most of the six have trouble with Kingambit and Indeedee-F, and with rain or Archaludon teams. All do well against Rillaboom, Primarina and Heatran, which are most of the Froslass teams.

## The core that is taking over, and what beats it

Mega Salamence, Kingambit, Basculegion and Sneasler together went from 2 of 1,884 teams on Dec 2 to 5 to 14 of 520 on Dec 22 and 23 (2.7%). Teams with the four won 240 of 408 matches against the rest (58.8%), partly because good players bring them: at equal skill the model gives an average one 54.4% against recent top-8 teams. `scripts/match-core.py` looks for what stops it ([`results/matches/core.md`](../results/matches/core.md)):

- Nothing common beats it. Mega Metagross (20-21), Farigiraf (25-27) and Life Orb Regidrago (23-26) come closest. Rillaboom, Primarina and Heatran do worst.
- Of our own teams, Mega Salamence / Kingambit / Arcanine-Hisui does best against it (58%), and it is at 61.5% against the 48 top-8 lists of Dec 20 to 23. The match-built teams are at 53 to 57% and 56 to 62%, before taking off the 5 to 8 points the search flatters them by. Froslass, Sand and the other Raichu teams are at 45% or less against both.
- So **Mega Salamence / Kingambit / Arcanine-Hisui is our pick for a tournament now**.
- The model's best single change to it is Basculegion for Rillaboom (62.1 to between 63.7 and 64.8 against `meta/tour-field`, depending on its item; such swaps have held a bit over half of their gain on unseen events). The model can't separate the items, so we tested four versions in the simulator (`results/candidates/salamence-basculegion/`, `results/engine/salamence-basculegion.md`: 506 full-strength games each against `meta/tour-field`, seed 8821, Dec 25). **None beat the current team**, at 66.1 ± 2.0: Choice Scarf 64.3, Mystic Water 62.4, Assault Vest 61.1 and Choice Band 60.3, all ± 2.0. The model expected a gain of only 2 to 3 points and the two disagree on its direction, so Rillaboom stays.

## What this cannot tell

- Stat points are not in the data, and the team ratings above don't use moves. The model can't see that an item needs a partner either; the search has a rule for the terrain seeds.
- Players choose their teams. Skill is taken out as far as each player's other results show it, but a team that good players like still looks a little better than it is.
- Those events are online and mostly small. The field moves, and the ratings are only for the field in `meta/tour-field`.
