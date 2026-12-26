# Teams from real matches between people (Dec 25)

The simulators play our teams with programs, and nearly all our ladder opponents are programs too. This is the evidence that involves only people: 20,003 matches between 3,643 players at 150 Limitless Reg M-D events, with both players' full teams (`meta/matches`, collected by `scripts/collect-matches.mjs`).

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

**A second time on Dec 25.** Four more events, 1,394 matches, most of them from Shaymin's Xmas Showdown (422 players, the largest Reg M-D event so far). Predicted from the other 146 events, the model was right in 61.3%, with a log loss of 0.6539 against 0.6727 for the players only. Each part of it (Pokémon, who beats whom, items and teammates) helped again. The better team by the model won a little more often than it should: 58.6 ± 2.3% where it gives 50 to 54%, 56.0 ± 2.6% (54 to 57%), 64.1 ± 2.7% (57 to 62%) and 65.6 ± 3.0% (62% or more, expected 66.0%). Both checks are in [`results/matches/unseen.md`](../results/matches/unseen.md).

**The first time, on Dec 24.** After the model was built, six more events were played (Dec 22 and 23, 872 matches). `match-model.py --unseen` predicts them from the first 140 events alone. Nothing in the model was chosen with them. It was right in 60.0% of the matches, with a log loss of 0.6577 against 0.6707 for the players only. With both players treated as unknown, the better team by the model won about as often as it should:

| The model gives the better team | Matches | Should win | Won |
|---|---|---|---|
| 50 to 54% | 289 | 52.0% | 49.5 ± 2.9% |
| 54 to 57% | 225 | 55.7% | 57.8 ± 3.3% |
| 57 to 62% | 203 | 59.6% | 59.6 ± 3.4% |
| 62% or more | 155 | 66.5% | 69.0 ± 3.7% |

The ratings below use all 150 events. The last four moved none by more than 2.5 points. The tables of the model's parts above and of the search below are from the first 140.

## Rating a team

`scripts/match-model.py TEAM.txt` gives the expected win rate against the tournament field (`meta/tour-field`) for two players of equal skill. The full table is in [`results/matches/teams.md`](../results/matches/teams.md).

| Our team | People | |
|---|---|---|
| Salamence / Kingambit | 61.3 ± 2.8 | |
| Floette / Kingambit | 59.0 ± 1.7 | |
| Gardevoir | 53.9 ± 1.6 | |
| Team S (Snow) | 50.2 ± 2.9 | |
| Garchomp-Z / Floette | 49.3 ± 2.0 | |
| Team A | 48.9 ± 2.3 | our best on the ladder |
| Froslass / Staraptor | 43.1 ± 2.5 | near the top in the simulator |

An average tournament team scores about 44, because the field is made of top-8 lists.

Could one strong player be behind a rating? Nobody in the data has brought our Salamence / Kingambit six, and one player has 93 of the 148 wins by teams that share five of its Pokémon. Leaving that player out only moves it to 60.2, because the model had already put those wins down to the player. The table has this figure for every team.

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

Run again with the six new events ([`search-dec24.txt`](../results/matches/search-dec24.txt)), 8 of 12 starting teams end at the same two sixes as before: Mega Salamence, Basculegion, Incineroar, Kingambit and Sneasler with Mega Floette (6) or Mega Raichu Y (2). With the four events of Dec 25 ([`search-dec25.txt`](../results/matches/search-dec25.txt)) it is 8 of 12 again: with Mega Floette 5 times and with Mega Raichu Y 3 times. So the eight teams stay as they are. People are arriving at much the same core: Salamence, Kingambit, Basculegion and Sneasler were together on the winning team at three of the six bigger tournaments of Dec 20 to 23.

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

About half of the simulator's matchup differences are luck in 10 games, so the last figure would be near 0.4 with many games. The simulator tells us nothing about which team is strong that the matches don't tell better. It does know something extra about which matchups are good or bad. A newer engine with both sides bringing what people bring does no better (0.16 ± 0.05 alone, Dec 26). So for tournaments, **real matches choose the team and the simulator prepares its matchups**. For the ladder, where the opponents are programs, the simulator stays the better guide ([FORGE.md](FORGE.md)).

## Matchups of the best teams

`scripts/match-prep.py` combines the two for six teams, after about 590 simulated games each against the tournament field: [`results/matches/prep.md`](../results/matches/prep.md). Mega Raichu Y + Mega Salamence with the core is the best new team by both: 60% by the matches after the search's correction (64% before) and 66.5 ± 1.8% in the simulator. Our Salamence / Kingambit / Arcanine-Hisui team is level with it at 61% and 64%. Mega Charizard Y + Mega Metagross + Regidrago is the one they disagree on: 58% corrected against 42%.

Most of the six have trouble with Kingambit and Indeedee-F, and with rain or Archaludon teams. All do well against Rillaboom, Primarina and Heatran, which are most of the Froslass teams.

## The core that is taking over, and what beats it

Mega Salamence, Kingambit, Basculegion and Sneasler together went from 2 of 1,884 teams on Dec 2 to 5 to 55 of 2,086 on Dec 18 to 21 (2.6%), and 2.4% since. Teams with the four won 336 of 551 matches against the rest (61.0%), partly because good players bring them: at equal skill the model gives an average one 54.9% against recent top-8 teams. **At the largest event so far (Dec 21, 422 players) the 20 teams with them went 87-45 against the rest and came 1st and 4th.** `scripts/match-core.py` looks for what stops it ([`results/matches/core.md`](../results/matches/core.md)):

- Nothing common beats it. Mega Metagross (25-28), Life Orb Regidrago (29-34) and Indeedee-F (23-28) come closest.
- Of the teams we have built by hand, Mega Salamence / Kingambit / Arcanine-Hisui does best against it (57%), and it is at 60% against the 64 top-8 lists since Dec 20. The match-built teams are at 52 to 58% and 57 to 63%, before taking off the 5 to 8 points the search flatters them by. Froslass, Sand and the other Raichu teams are at 45% or less against both.
- So **Mega Salamence / Kingambit / Arcanine-Hisui is our pick for a tournament now**, with the stat spreads of `teams/salamence-kingambit-arcanine-spreads.txt` since Dec 25.
- The model's best single change to it is Basculegion for Rillaboom (62.1 to between 63.7 and 64.8 against `meta/tour-field`, depending on its item; such swaps have held a bit over half of their gain on unseen events). The model can't separate the items, so we tested four versions in the simulator (`results/candidates/salamence-basculegion/`, `results/engine/salamence-basculegion.md`: 506 full-strength games each against `meta/tour-field`, seed 8821, Dec 25). **None beat the current team**, at 66.1 ± 2.0: Choice Scarf 64.3, Mystic Water 62.4, Assault Vest 61.1 and Choice Band 60.3, all ± 2.0. The model expected a gain of only 2 to 3 points and the two disagree on its direction, so Rillaboom stays.

## What this cannot tell

- Stat points are not in the data, and the team ratings above don't use moves. The model can't see that an item needs a partner either; the search has a rule for the terrain seeds.
- Players choose their teams. Skill is taken out as far as each player's other results show it, but a team that good players like still looks a little better than it is.
- Those events are online and mostly small. The field moves, and the ratings are only for the field in `meta/tour-field`.
